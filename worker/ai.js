// ORBITAL AI 서버 — 구글 Apps Script v3.45의 askAI · searchVideos · photoToRecord · photoToSentence 를 그대로 옮김.
// 키는 Cloudflare 비밀값: ANTHROPIC_API_KEY(Claude, 먼저 답함), GEMINI_API_KEY, GROQ_API_KEY, (선택) TAVILY_API_KEY, YOUTUBE_API_KEY
// 백업(드라이브)은 아직 구글 스크립트가 맡는다.

/* 빠른 답변용(앱의 질문 답변) — 앞에서부터 시도 */
const GEMINI_FAST = [
  { model: "gemini-3.5-flash-lite", thinking: { thinkingLevel: "minimal" } },
  { model: "gemini-3.6-flash", thinking: { thinkingLevel: "minimal" } },
  { model: "gemini-3.1-flash-lite", thinking: { thinkingLevel: "minimal" } },
];
/* 구글 검색(그라운딩) 답변용 */
const GEMINI_SEARCH = [
  { model: "gemini-3.6-flash", thinking: { thinkingLevel: "low" } },
  { model: "gemini-3.5-flash-lite", thinking: { thinkingLevel: "low" } },
  { model: "gemini-3.1-flash-lite", thinking: { thinkingLevel: "low" } },
];
/* 긴 답변용(문제 만들기·검토 등) */
const GEMINI_FULL = GEMINI_SEARCH;
const GROQ_FAST = [
  { model: "openai/gpt-oss-120b", extra: { reasoning_effort: "low" } },
  { model: "llama-3.3-70b-versatile", extra: {} },
];
const GROQ_FULL = [
  { model: "openai/gpt-oss-120b", extra: { reasoning_effort: "medium" } },
  { model: "llama-3.3-70b-versatile", extra: {} },
];
const FAST_MAX_TOKENS = 2000, FULL_MAX_TOKENS = 8192;
/* Claude(먼저 답함) — 안 되면 Gemini로 */
const CLAUDE_MODEL = "claude-opus-5-5";
const CLAUDE_FAST = { effort: "low", maxTokens: 8000 }, CLAUDE_FULL = { effort: "medium", maxTokens: 16000 };

import { findEvent } from "./event.js";

export async function handleGas(request, env) {
  let obj = null;
  try { obj = JSON.parse(await request.text()); } catch { return { err: "요청을 읽지 못했어요 (JSON 아님)" }; }
  try {
    switch (obj && obj.action) {
      case "askAI": return await askAI(obj, env);
      case "searchVideos": return await searchVideos(obj, env);
      case "photoToRecord": return await photoToRecord(obj, env);
      case "photoToSentence": return await photoToSentence(obj, env);
      case "findEvent": return await findEvent(obj, o => askAI(o, env));
      case "readMath": return await readMath(obj, env);
      default: return { err: "이 서버는 AI 요청만 받아요 (백업은 ⚙ 설정의 구글 백업 URL로)" };
    }
  } catch (e) {
    return { err: String((e && e.message) || e).slice(0, 200) };
  }
}

const seoulDate = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);

/* ---------- 🤖 AI 질문 ---------- */
export async function askAI(obj, env) {
  const q0 = String(obj.question || "").trim();
  if (!q0) return { err: "질문이 비어 있어요" };
  const today = seoulDate();
  const fast = obj.thinking === "low" || obj.fast === true;
  let searchErr = "";
  if (obj.search === true) {
    const rule = "[오늘 날짜] " + today + " (한국 시간)\n[검색 지시] 아래 최신 정보를 확인한 뒤 답하세요. 알고 있던 내용과 검색 결과가 다르면 검색 결과를 따르고, " +
      "아직 확정되지 않은 일(검증 중·주장 단계·발표 예정)은 그렇다고 분명히 구분해 쓰세요. 날짜가 중요한 사실에는 날짜를 함께 쓰세요.\n\n";
    const errs = [];
    /* ① Tavily: 검색 결과를 받아 AI가 읽고 답함 */
    const sq = String(obj.sq || (q0.match(/\[질문\]\s*([\s\S]*?)(\n\n\[|$)/) || [])[1] || q0).trim().slice(0, 300);
    const tv = await tavilySearch(sq, env);
    if (!tv.err) {
      const ctx = tv.results.map((x, i) => "[" + (i + 1) + "] " + x.title + " (" + (x.date || "날짜 없음") + ")\n" + x.content).join("\n\n");
      const qt = rule + "[검색 결과 · Tavily]\n" + ctx + "\n\n위 검색 결과를 근거로 답하세요.\n\n" + q0;
      const sources = tv.results.slice(0, 5).map(x => ({ title: x.title, uri: x.url }));
      let p = "claude", r = await claudeAsk(env, qt, true);
      if (r.err) { errs.push(r.err); p = "gemini"; r = await geminiAsk(env, [{ text: qt }], GEMINI_FAST, FAST_MAX_TOKENS, null); }
      if (r.err) { errs.push(r.err); p = "groq"; r = await groqAsk(env, qt, true); }
      if (!r.err) return { answer: r.text, model: r.model + " + Tavily 검색", prov: p, ms: r.ms, sources, searched: true, fallbackErr: errs.join(" / ") };
      errs.push(r.err);
    } else errs.push(tv.err);
    /* ② Groq 웹 검색 */
    const g = await groqSearch(env, rule + q0);
    if (!g.err) return { answer: g.text, model: g.model + " + 웹 검색", prov: "groq", fallbackErr: errs.join(" / "), ms: g.ms, sources: g.sources || [], searched: true };
    errs.push(g.err);
    /* ③ Gemini 구글 검색(무료 키는 막혀 있는 경우가 많음) */
    const r = await geminiAsk(env, [{ text: rule + q0 }], GEMINI_SEARCH, FAST_MAX_TOKENS + 1000, null, [{ google_search: {} }]);
    if (!r.err) return { answer: r.text, model: r.model + " + 구글 검색", prov: "gemini", fallbackErr: errs.join(" / "), ms: r.ms, sources: r.sources || [], searched: true };
    errs.push(r.err);
    searchErr = "검색 실패: " + errs.join(" / ");
  }
  const q = "[오늘 날짜] " + today + ' (한국 시간) · 이 날짜 이후의 일은 모를 수 있으니, 최근 소식이 중요한 질문이면 "최신 정보는 🌐 검색해서 답변으로 확인하세요"라고 한 줄 덧붙이세요.\n\n' + q0;
  let prov = obj.provider === "groq" ? "groq" : obj.provider === "claude" ? "claude" : "gemini";
  const gem = () => geminiAsk(env, [{ text: q }], fast ? GEMINI_FAST : GEMINI_FULL, fast ? FAST_MAX_TOKENS : FULL_MAX_TOKENS, null);
  let r, fallbackErr = "";
  if (prov === "groq") r = await groqAsk(env, q, fast);
  else if (prov === "claude") {
    r = await claudeAsk(env, q, fast);
    if (r.err) { fallbackErr = r.err; prov = "gemini"; r = await gem(); if (r.err) r.err = fallbackErr + " / " + r.err; }
  } else r = await gem();
  if (r.err) return r;
  return { answer: r.text, model: r.model, prov, ms: r.ms, searched: false, searchErr, fallbackErr };
}

/* Claude 호출 (Messages API). 생각은 끌 수 없어 effort로 빠르기를 정함. 거절(refusal)되면 서버가 다른 모델로 이어 답함(fallbacks). */
async function claudeAsk(env, q, fast) {
  const key = env.ANTHROPIC_API_KEY;
  if (!key) return { err: "ANTHROPIC_API_KEY 비밀값이 없어요 (Cloudflare 설정)" };
  const c = fast ? CLAUDE_FAST : CLAUDE_FULL, t0 = Date.now();
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-beta": "server-side-fallback-2026-07-01" },
    body: JSON.stringify({ model: CLAUDE_MODEL, max_tokens: c.maxTokens, output_config: { effort: c.effort }, fallbacks: "default", messages: [{ role: "user", content: q }] }),
  });
  const out = await readJson(res);
  if (res.status !== 200) {
    const msg = String((out && out.error && out.error.message) || "").slice(0, 90);
    return { err: "Claude " + res.status + (res.status === 429 ? " 한도 초과" : res.status === 401 ? " (키 확인)" : "") + (msg ? ": " + msg : "") };
  }
  if (out && out.stop_reason === "refusal") return { err: "Claude가 답을 거절했어요" };
  const text = ((out && out.content) || []).filter(b => b && b.type === "text").map(b => b.text || "").join("").trim();
  if (!text) return { err: "Claude: 빈 답 (" + ((out && out.stop_reason) || "이유 없음") + ")" };
  return { text, model: (out && out.model) || CLAUDE_MODEL, ms: Date.now() - t0 };
}

/* 짧은 글 한 편(푸시 알림의 제목·이야기 등): Claude → Gemini → Groq 순서로 한 번씩 */
export async function plainAsk(env, q) {
  const errs = [];
  for (const f of [() => claudeAsk(env, q, true), () => geminiAsk(env, [{ text: q }], GEMINI_FAST, FAST_MAX_TOKENS, null), () => groqAsk(env, q, true)]) {
    try { const r = await f(); if (r && !r.err && r.text) return r; errs.push((r && r.err) || "빈 답"); } catch (e) { errs.push(String((e && e.message) || e).slice(0, 80)); }
  }
  return { err: errs.join(" / ") };
}

async function readJson(res) { try { return await res.json(); } catch { return null; } }

/* Gemini 호출: 후보 모델을 앞에서부터. 모델이 없거나(404) 설정이 안 맞으면(400) 다음 모델로. 한도(429)는 바로 알림. */
async function geminiAsk(env, parts, list, maxTokens, mime, tools) {
  const key = env.GEMINI_API_KEY;
  if (!key) return { err: "GEMINI_API_KEY 비밀값이 없어요 (Cloudflare 설정)" };
  const errs = [];
  for (let i = 0; i < list.length; i++) {
    const c = list[i], t0 = Date.now();
    const gen = { temperature: 0.4, maxOutputTokens: maxTokens, thinkingConfig: c.thinking };
    if (mime) gen.responseMimeType = mime;
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + c.model + ":generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(Object.assign({ contents: [{ role: "user", parts }], generationConfig: gen }, tools ? { tools } : {})),
    });
    const out = await readJson(res);
    if (res.status === 429) {
      errs.push(c.model + " 무료 한도 초과(429)");
      if (tools && i < list.length - 1) continue;
      return { err: "Gemini 무료 한도를 넘었어요 (429) · " + errs[errs.length - 1] };
    }
    if (res.status === 200) {
      const cand = out && out.candidates && out.candidates[0];
      const text = cand && cand.content && cand.content.parts ? cand.content.parts.filter(p => !p.thought).map(p => p.text || "").join("").trim() : "";
      if (text) {
        const gm = cand.groundingMetadata || {}, seen = {};
        const sources = (gm.groundingChunks || []).map(ch => ch.web).filter(w => w && w.uri && !seen[w.uri] && (seen[w.uri] = 1)).slice(0, 5).map(w => ({ title: w.title || w.domain || "", uri: w.uri }));
        return { text, model: c.model, ms: Date.now() - t0, sources };
      }
      errs.push(c.model + ": 빈 답 (" + ((cand && cand.finishReason) || "이유 없음") + ")");
      continue;
    }
    const msg = String((out && out.error && out.error.message) || "").slice(0, 70);
    errs.push(c.model + " " + res.status + (msg ? ": " + msg : ""));
    if (res.status >= 500 && i === list.length - 1) break;
  }
  return { err: "Gemini 호출 실패 · " + errs.join(" / ") };
}

const groqKey = env => env.GROQ_API_KEY || env.GROQ_KEY || "";

async function groqAsk(env, q, fast) {
  const key = groqKey(env);
  if (!key) return { err: "GROQ_API_KEY 비밀값이 없어요 (Cloudflare 설정)" };
  let last = "";
  for (const c of fast ? GROQ_FAST : GROQ_FULL) {
    const t0 = Date.now();
    const body = Object.assign({ model: c.model, messages: [{ role: "user", content: q }], temperature: 0.4, max_completion_tokens: fast ? FAST_MAX_TOKENS : FULL_MAX_TOKENS }, c.extra);
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify(body),
    });
    if (res.status === 429) return { err: "Groq 무료 한도를 넘었어요 (429)" };
    const out = await readJson(res);
    if (res.status === 200) {
      const m = out && out.choices && out.choices[0] && out.choices[0].message;
      const text = m ? String(m.content || "").trim() : "";
      if (text) return { text, model: c.model, ms: Date.now() - t0 };
      last = c.model + ": 빈 답";
      continue;
    }
    const msg = String((out && out.error && out.error.message) || "").slice(0, 120);
    last = c.model + " " + res.status + (msg ? ": " + msg : "");
  }
  return { err: "Groq 호출 실패 · " + last };
}

/* Tavily 검색 — 무료 키(TAVILY_API_KEY). 검색 1번 = 1크레딧(basic) */
async function tavilySearch(q, env) {
  const key = env.TAVILY_API_KEY;
  if (!key) return { err: "Tavily 키 없음(TAVILY_API_KEY)" };
  if (!q) return { err: "Tavily: 검색어 없음" };
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
    body: JSON.stringify({ query: q, search_depth: "basic", max_results: 6, topic: "general", include_answer: false }),
  });
  const out = await readJson(res);
  if (res.status !== 200) {
    const d = out && (out.detail && (out.detail.error || out.detail) || out.error);
    const msg = d ? String(typeof d === "string" ? d : JSON.stringify(d)).slice(0, 90) : "";
    return { err: "Tavily " + res.status + (msg ? ": " + msg : "") + (res.status === 401 ? " (키 확인)" : res.status === 432 || res.status === 429 ? " (무료 한도 초과)" : "") };
  }
  const results = ((out && out.results) || []).filter(x => x && x.url).map(x => ({ title: String(x.title || x.url).slice(0, 120), url: x.url, content: String(x.content || "").slice(0, 700), date: x.published_date || "" }));
  if (!results.length) return { err: "Tavily: 검색 결과 없음" };
  return { results };
}

/* Groq 웹 검색(gpt-oss browser_search) — Gemini 구글 검색이 막혔을 때 대신 */
async function groqSearch(env, q) {
  const key = groqKey(env);
  if (!key) return { err: "Groq 검색: GROQ_API_KEY 없음" };
  const t0 = Date.now();
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
    body: JSON.stringify({ model: "openai/gpt-oss-120b", messages: [{ role: "user", content: q }], tools: [{ type: "browser_search" }], tool_choice: "required", reasoning_effort: "low", temperature: 0.6, max_completion_tokens: 4000 }),
  });
  const out = await readJson(res);
  if (res.status !== 200) {
    const msg = String((out && out.error && out.error.message) || "").slice(0, 90);
    return { err: "Groq 검색 " + res.status + (msg ? ": " + msg : "") };
  }
  const m = (out && out.choices && out.choices[0] && out.choices[0].message) || {};
  const text = String(m.content || "").replace(/【[^】]*】/g, "").trim();
  if (!text) return { err: "Groq 검색: 빈 답" };
  const sources = [], seen = {};
  (m.executed_tools || []).forEach(t => {
    const sr = t && t.search_results; const arr = (sr && (sr.results || sr)) || [];
    (Array.isArray(arr) ? arr : []).forEach(x => { const u = x && (x.url || x.link); if (u && !seen[u] && sources.length < 5) { seen[u] = 1; sources.push({ title: x.title || u, uri: u }); } });
  });
  return { text, model: "openai/gpt-oss-120b", ms: Date.now() - t0, sources };
}

/* ---------- ▶ 유튜브 영상 검색 (같은 검색어는 6시간 저장) ---------- */
async function searchVideos(obj, env) {
  const q = String(obj.q || "").trim().slice(0, 80);
  if (!q) return { err: "검색어가 비어 있어요" };
  const key = env.YOUTUBE_API_KEY;
  if (!key) return { err: "NOKEY" };
  const cache = caches.default;
  const ck = new Request("https://orbital-cache.internal/yt?q=" + encodeURIComponent(q));
  const hit = await cache.match(ck);
  if (hit) return await hit.json();
  const url = "https://www.googleapis.com/youtube/v3/search?" + new URLSearchParams({
    part: "snippet", type: "video", maxResults: "3", videoEmbeddable: "true", safeSearch: "strict",
    relevanceLanguage: "ko", regionCode: "KR", q, key,
  });
  const res = await fetch(url);
  const out = await readJson(res);
  if (res.status !== 200) {
    const msg = String((out && out.error && out.error.message) || "").slice(0, 120);
    return { err: "YouTube " + res.status + (msg ? ": " + msg : "") };
  }
  const videos = ((out && out.items) || []).filter(it => it.id && it.id.videoId).map(it => ({
    id: it.id.videoId,
    title: decodeHtml((it.snippet && it.snippet.title) || ""),
    channel: decodeHtml((it.snippet && it.snippet.channelTitle) || ""),
  }));
  const r = { videos };
  try { await cache.put(ck, new Response(JSON.stringify(r), { headers: { "Content-Type": "application/json", "Cache-Control": "max-age=21600" } })); } catch {}
  return r;
}
const decodeHtml = s => String(s).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

/* ---------- 📷 사진 → 질문·답변 기록 ---------- */
async function photoToRecord(obj, env) {
  if (!obj.image || String(obj.image).length < 50) return { err: "사진 데이터가 비어 있어요." };
  const prompt = "이 사진을 보고 공부 기록을 만들어 주세요. 사진에 문제나 글이 있으면 그 핵심을 질문 하나로 만들고, 그 질문의 답을 간결하게 쓰세요. " +
    "전기기사 관련이면 정답·핵심·암기팁 순서로, 아니면 요약·설명 순서로 답하세요. 수식은 $...$ LaTeX로 쓰세요. " +
    '반드시 JSON 하나만 출력: {"question": "...", "answer": "..."}';
  const r = await geminiAsk(env, [{ text: prompt }, { inline_data: { mime_type: "image/jpeg", data: obj.image } }], GEMINI_FAST.slice(1).concat(GEMINI_FAST[0]), 2000, "application/json");
  if (r.err) return r;
  let o = null; try { o = JSON.parse(r.text.replace(/^```(?:json)?\s*|\s*```$/g, "")); } catch {}
  if (o && (o.question || o.answer)) return { question: String(o.question || ""), answer: String(o.answer || ""), model: r.model };
  return { answer: r.text, model: r.model };
}

/* ---------- ✍ 풀이 노트: 손글씨 수식 줄 그림 → 계산기 식 (계산은 앱이 함) ---------- */
async function readMath(obj, env) {
  const imgs = (Array.isArray(obj.images) ? obj.images : []).filter(x => typeof x === "string" && x.length > 50).slice(0, 12);
  if (!imgs.length) return { err: "글씨 그림이 비어 있어요." };
  const prompt = "그림 " + imgs.length + "장은 각각 손으로 쓴 수식이나 방정식 한 줄이에요(전기기사 계산). 그림마다 쓴 그대로 식 하나로 옮겨 주세요. 풀거나 계산하지 마세요.\n" +
    "규칙: 숫자, 글자(미지수), + - * / ^ ( ) = 를 쓰고, 제곱근은 sqrt( ), 원주율은 pi, 허수는 j, 극형식 각도는 ∠(도 단위, 예 100∠30), 함수는 sin( ) cos( ) tan( ) asin acos atan log ln exp abs 뒤에 꼭 괄호. " +
    "분수(위아래로 쓴 것)는 (분자)/(분모)로, 위첨자는 ^로(x² → x^2). 곱셈 기호 ×·*는 *로. " +
    "'='와 미지수는 빼지 말고 그대로(예: 2x=4 → 2*x=4, Γ=(150-50)/(150+50) → 그대로). 글자끼리 곱한 것은 사이에 *를 넣고(IR → I*R), 아래첨자는 붙여 쓰기(R₁ → R1). " +
    "글자 x와 곱하기 ×를 구별: 두 수 사이에 있으면 곱하기, 연산 기호나 = 옆에 있거나 숫자 뒤에서 끝나면 미지수 x. " +
    "끝에 아무것도 없이 붙은 '='와, 다 구한 수 뒤에 붙은 단위(Ω, V, A, W 등)는 빼요. 단위 앞 접두어 k M m μ는 e3 e6 e-3 e-6으로. 수식이 아니거나 읽을 수 없으면 빈 문자열.\n" +
    '반드시 JSON 하나만 출력: {"lines": ["식1", "식2", ...]} (그림 순서대로, 개수 같게)';
  const parts = [{ text: prompt }];
  imgs.forEach((b, i) => { parts.push({ text: "그림 " + (i + 1) }); parts.push({ inline_data: { mime_type: "image/jpeg", data: b } }); });
  const r = await geminiAsk(env, parts, GEMINI_FAST, 600, "application/json");
  if (r.err) return r;
  let o = null; try { o = JSON.parse(r.text.replace(/^```(?:json)?\s*|\s*```$/g, "")); } catch {}
  const lines = o && Array.isArray(o.lines) ? o.lines.map(x => String(x || "").slice(0, 200)) : null;
  if (!lines) return { err: "글씨를 읽지 못했어요" };
  return { lines, model: r.model };
}

/* ---------- 📷 사진 → 한 문장 ---------- */
async function photoToSentence(obj, env) {
  if (!obj.image || String(obj.image).length < 50) return { err: "사진 데이터가 비어 있어요." };
  const r = await geminiAsk(env, [
    { text: "이 사진을 한국어 한 문장으로 묘사해서 일기 기록처럼 만들어줘. 사진에 글자(책 페이지, 영수증, 게시판 등)가 뚜렷하면 그 내용을 짧게 요약해 포함해줘. 설명 없이 문장 하나만 출력해." },
    { inline_data: { mime_type: "image/jpeg", data: obj.image } },
  ], GEMINI_FAST, 300, null);
  if (r.err) return r;
  return { sentence: r.text };
}
