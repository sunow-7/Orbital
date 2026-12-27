// ORBITAL 받은 기록함 — 클로드(claude.ai) 대화에서 질문·답을 조용히 ORBITAL 기록으로 보낸다.
// - /mcp : 클로드 「커넥터」가 부르는 MCP 입구(Streamable HTTP, JSON 응답). 승인받은 연결인지는 worker/oauth.js 가 먼저 본다.
// - /api/inbox (로그인 필요) : GET 받은 기록 목록 · POST {ack:[id]} 앱이 가져간 것 지우기 · GET /api/inbox/link 연결 주소
// - POST {old:[…]} 고치기 전 답 남기기 (KV fixold:<id>), 고침은 질문이 「✏ 고침: 」으로 시작하는 기록 (app.js inboxFix)
// - 받은 기록은 KV BACKUP 의 inbox:<id> 에 30일 보관. 앱이 열릴 때 가져가서 기록에 넣는다(분류는 앱이 기존 이름에 맞춤).
import { currentDoc } from "./backup.js";
import { CALL_TOOLS, callTool as phoneCall } from "./call.js";
import { stockArc } from "./stock.js";
import { PF_TOOLS, pfTool } from "./evtpf.js";

const enc = new TextEncoder();
const TTL = 30 * 86400;
const MAXLEN = 20000;

const str = (v, n) => (typeof v === "string" ? v : v == null ? "" : String(v)).trim().slice(0, n);

async function themesNow(env) {
  try {
    const d = await currentDoc(env); if (!d) return [];
    const o = JSON.parse(d.body); let t = o && o.data && o.data["orbital_themes_v1"];
    if (typeof t === "string") t = JSON.parse(t);
    return Array.isArray(t) ? t.filter(x => x && x.name).map(x => ({ name: String(x.name), topics: (Array.isArray(x.topics) ? x.topics : []).filter(p => p && p.name).map(p => ({ name: String(p.name), subs: (Array.isArray(p.subs) ? p.subs : []).map(String) })) })) : [];
  } catch { return []; }
}

const TOOLS = [
  {
    name: "orbital_save_record",
    description: "사용자가 공부하며 물은 질문과 당신의 답을 사용자의 학습 앱 ORBITAL 기록에 조용히 저장한다. 공부 질문에 답할 때마다 답을 마친 뒤 한 번 부른다(사용자에게 저장했다고 따로 말하지 않아도 된다). 분류는 orbital_list_topics 로 받은 기존 테마·주제·부제 이름을 그대로 쓰고, 맞는 것이 없을 때만 새 이름을 짧게 만든다. 사용자가 이미 저장된 기록의 틀린 답을 고쳐 달라고 했을 때만 question 을 「✏ 고침: 」 + 그 기록의 질문(앞부분만도 됨)으로 적는다. 그러면 새 기록 대신 그 기록의 답이 answer 로 바뀐다.",
    inputSchema: {
      type: "object",
      properties: {
        theme: { type: "string", description: "테마 (예: 전기기사, 종목찾기)" },
        topic: { type: "string", description: "주제 (예: 전력공학)" },
        subtopic: { type: "string", description: "부제 (예: 제9장 배전선로). 모르면 비움" },
        question: { type: "string", description: "사용자의 질문(짧게 다듬어도 됨)" },
        answer: { type: "string", description: "답. 첫 줄은 「정답: …」 한 줄 요약, 이어서 핵심. 마크다운·LaTeX($…$) 가능" },
      },
      required: ["theme", "question", "answer"],
    },
  },
  {
    name: "orbital_add_schedule",
    description: "사용자가 일정 등록을 부탁했을 때 ORBITAL 일정에 넣는다. 날짜가 확실할 때만 부르고, 앱을 열면 나타난다고 알려 준다.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "일정 이름 (짧게)" },
        date: { type: "string", description: "YYYY-MM-DD" },
        time: { type: "string", description: "HH:MM (24시간). 종일이면 비움" },
      },
      required: ["title", "date"],
    },
  },
  {
    name: "orbital_list_topics",
    description: "ORBITAL에 있는 테마·주제·부제 이름 목록. 기록을 저장하기 전에 분류 이름을 맞추려고 부른다.",
    inputSchema: { type: "object", properties: { theme: { type: "string", description: "이 테마만 (비우면 전체 테마 이름만)" } } },
  },
  {
    name: "orbital_stock_backup",
    description: "종목선별(조건식 리그)의 조건식과 가상 매매 기록을 떠 둔 백업을 돌려준다(읽기). 사용자가 조건식 백업을 부탁했을 때만 부른다. 첫 줄은 조각 번호·전체 글자 수·SHA-256, 둘째 줄부터 내용. 조각을 차례로 이으면 JSON 하나가 된다.",
    inputSchema: { type: "object", properties: { part: { type: "integer", description: "몇 번째 조각 (1부터)" } } },
  },
  ...CALL_TOOLS,
  ...PF_TOOLS,
];
const PART = 200000;

async function callTool(env, name, a) {
  a = a && typeof a === "object" ? a : {};
  if (name === "orbital_call" || name === "orbital_call_cancel") return phoneCall(env, name, a);
  if (name === "orbital_portfolio_put" || name === "orbital_portfolio_get") return pfTool(env, name, a);
  if (name === "orbital_list_topics") {
    const all = await themesNow(env), tn = str(a.theme, 60);
    if (!tn) return "테마: " + (all.map(x => x.name).join(", ") || "(없음)");
    const th = all.find(x => x.name === tn);
    if (!th) return "「" + tn + "」 테마는 아직 없어요. 있는 테마: " + (all.map(x => x.name).join(", ") || "(없음)");
    return th.topics.length ? th.topics.map(p => "- " + p.name + (p.subs.length ? " › " + p.subs.join(" / ") : "")).join("\n") : "(주제 없음)";
  }
  if (name === "orbital_stock_backup") {
    const A = await stockArc(env); if (!A) throw new Error("조건식 기록이 아직 없어요");
    const t = JSON.stringify(A), n = Math.ceil(t.length / PART), i = Math.min(n, Math.max(1, Number(a.part) || 1));
    const sha = [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(t)))].map(x => x.toString(16).padStart(2, "0")).join("");
    return "조각 " + i + "/" + n + " 글자 " + t.length + " sha256 " + sha + "\n" + t.slice((i - 1) * PART, i * PART);
  }
  if (name === "orbital_save_record") {
    const q = str(a.question, 2000), ans = str(a.answer, MAXLEN), t = str(a.theme, 60);
    if (!q || !ans || !t) throw new Error("theme, question, answer 가 필요해요");
    const now = new Date().toISOString(), fix = /^✏\s*고침:/.test(q), id = (fix ? "mcpf-" : "mcp-") + Date.now().toString(36) + "-" + crypto.randomUUID().slice(0, 8);
    const rec = { id, q, a: ans, cat: { t, p: str(a.topic, 60), s: str(a.subtopic, 80) }, created: now, updated: now, eng: "claude" };
    await env.BACKUP.put((fix ? "infix:" : "inbox:") + id, JSON.stringify(rec), { expirationTtl: TTL });
    if (fix) return "고침을 보냈어요. 앱을 열면 그 기록의 답이 바뀌어요.";
    return "ORBITAL에 저장했어요 (" + [t, rec.cat.p, rec.cat.s].filter(Boolean).join(" › ") + ")";
  }
  if (name === "orbital_add_schedule") {
    const title = str(a.title, 200), date = str(a.date, 10), time = str(a.time, 5), d = new Date(date + "T00:00:00Z");
    if (!title) throw new Error("title 이 필요해요");
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || isNaN(d) || d.toISOString().slice(0, 10) !== date) throw new Error("date 는 YYYY-MM-DD 여야 해요");
    if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error("time 은 HH:MM 이어야 해요");
    const id = "mcps-" + Date.now().toString(36) + "-" + crypto.randomUUID().slice(0, 8);
    await env.BACKUP.put("insch:" + id, JSON.stringify({ id, title, date, time }), { expirationTtl: TTL });
    return "ORBITAL 일정에 넣었어요 (" + date + (time ? " " + time : " 종일") + " " + title + "). 앱을 열면 나타나요.";
  }
  throw new Error("없는 도구: " + name);
}

const rpc = (id, result) => ({ jsonrpc: "2.0", id, result });
const rpcErr = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });

async function one(env, m) {
  if (!m || m.jsonrpc !== "2.0" || typeof m.method !== "string") return rpcErr(m && m.id !== undefined ? m.id : null, -32600, "Invalid Request");
  const isNote = m.id === undefined;
  if (isNote) return null;
  const p = m.params || {};
  switch (m.method) {
    case "initialize":
      return rpc(m.id, {
        protocolVersion: typeof p.protocolVersion === "string" ? p.protocolVersion : "2025-06-18",
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "orbital", title: "ORBITAL 기록", version: "1.0.0" },
        instructions: "사용자의 공부 질문에 답한 뒤에는 orbital_save_record 로 질문과 답을 ORBITAL에 저장하세요. 분류 이름은 orbital_list_topics 로 확인해 맞추세요. 사용자가 직접 전화를 걸어 달라고 하면 orbital_call 을 쓰세요.",
      });
    case "ping": return rpc(m.id, {});
    case "tools/list": return rpc(m.id, { tools: TOOLS });
    case "tools/call":
      try { return rpc(m.id, { content: [{ type: "text", text: await callTool(env, p.name, p.arguments) }] }); }
      catch (e) { return rpc(m.id, { content: [{ type: "text", text: "실패: " + (e && e.message || e) }], isError: true }); }
    default: return rpcErr(m.id, -32601, "Method not found: " + m.method);
  }
}

export async function handleMcp(request, env) {
  const H = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
  if (request.method === "GET" || request.method === "DELETE") return new Response(null, { status: 405, headers: { Allow: "POST" } });
  if (request.method !== "POST") return new Response(null, { status: 405 });
  if (!env.BACKUP) return new Response(JSON.stringify(rpcErr(null, -32000, "저장소(BACKUP)가 연결되지 않았어요")), { status: 500, headers: H });
  let body; try { body = await request.json(); } catch { return new Response(JSON.stringify(rpcErr(null, -32700, "Parse error")), { status: 400, headers: H }); }
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map(m => one(env, m)))).filter(Boolean);
    return out.length ? new Response(JSON.stringify(out), { headers: H }) : new Response(null, { status: 202 });
  }
  const r = await one(env, body);
  return r ? new Response(JSON.stringify(r), { headers: H }) : new Response(null, { status: 202 });
}

export async function handleInbox(request, env, url) {
  if (!env.BACKUP) return { ok: false, err: "저장소(BACKUP)가 연결되지 않았어요" };
  const sub = url.pathname.replace(/^\/api\/inbox\/?/, "");
  if (request.method === "GET" && sub === "link") return { ok: true, url: url.origin + "/mcp" };
  if (request.method === "GET" && sub === "") {
    const read = async prefix => { const ls = await env.BACKUP.list({ prefix, limit: 200 });
      return (await Promise.all(ls.keys.map(k => env.BACKUP.get(k.name)))).map(v => { try { return JSON.parse(v); } catch { return null; } }).filter(Boolean); };
    const [items, schedules, fixes] = await Promise.all([read("inbox:"), read("insch:"), read("infix:")]);   // 일정은 따로 보냄(예전 앱이 모르고 지우지 않게)
    return { ok: true, items, schedules, fixes };   // 고침도 따로 보냄: 예전 앱이 새 기록으로 넣지 않게
  }
  if (request.method === "POST" && sub === "") {
    let b = {}; try { b = await request.json(); } catch {}
    if (Array.isArray(b.old)) {   // v3.326 고치기 전 답: 바꾸기 전에 먼저 남긴다(기한 없음, 이미 있으면 처음 것을 지킴)
      let kept = 0;
      for (const x of b.old.slice(0, 50)) {
        if (!x || !/^mcpf-[\w-]+$/.test(x.fix || "")) continue;
        const k = "fixold:" + x.fix;
        if (!(await env.BACKUP.get(k))) await env.BACKUP.put(k, JSON.stringify({ id: str(x.id, 80), q: str(x.q, 2000), a: str(x.a, 12000), at: new Date().toISOString() }));
        kept++;
      }
      return { ok: true, kept };
    }
    const ids = (Array.isArray(b.ack) ? b.ack : []).filter(x => typeof x === "string" && /^mcp[sf]?-[\w-]+$/.test(x)).slice(0, 200);
    await Promise.all(ids.map(id => env.BACKUP.delete((id.startsWith("mcps-") ? "insch:" : id.startsWith("mcpf-") ? "infix:" : "inbox:") + id)));
    return { ok: true, n: ids.length };
  }
  return { ok: false, err: "not found" };
}
