// ORBITAL 웹 푸시 — 앱(브라우저)이 꺼져 있어도 정해진 시각에 휴대폰 알림을 보낸다.
// - 내용 없는 푸시(신호만)를 보내고, 문구는 기기의 sw.js 가 시각을 보고 만든다 → 본문 암호화가 필요 없다.
// - VAPID 키는 처음 쓸 때 한 번 만들어 KV(BACKUP)의 push:vapid 에 둔다(저장소에는 없음). 구독 주소는 push:subs.
// - 시각은 wrangler.jsonc 의 triggers.crons (UTC) : 5분마다 한 번 → pushCron 이 한국 시각을 보고 고른다 (매시 정각 07~23시, 06:30 아침 브리핑, 16:30 평가 시간, 일정 직전 알림)
import { plainAsk } from "./ai.js";

const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /^web\.push\.apple\.com$/, /\.push\.apple\.com$/];
const MAX_SUBS = 10;

async function vapid(env) {
  let k = await env.BACKUP.get("push:vapid", "json");
  if (!k || !k.jwk || !k.pub) {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    k = { jwk: await crypto.subtle.exportKey("jwk", kp.privateKey), pub: b64u(await crypto.subtle.exportKey("raw", kp.publicKey)) };
    await env.BACKUP.put("push:vapid", JSON.stringify(k));
  }
  return k;
}
const subsOf = async env => { const a = await env.BACKUP.get("push:subs", "json"); return Array.isArray(a) ? a.filter(x => x && typeof x.endpoint === "string") : []; };
const okEndpoint = ep => { try { const u = new URL(ep); return u.protocol === "https:" && HOSTS.some(re => re.test(u.hostname)); } catch { return false; } };

export async function vapidAuth(k, endpoint, subject, nowSec) {
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: nowSec + 12 * 3600, sub: subject })));
  const key = await crypto.subtle.importKey("jwk", k.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(head + "." + body));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${k.pub}`;
}

async function sendAll(env) {
  const subs = await subsOf(env);
  if (!subs.length) return { sent: 0, total: 0 };
  const k = await vapid(env), now = Math.floor(Date.now() / 1000), keep = [], errs = [];
  let sent = 0;
  for (const s of subs) {
    try {
      const r = await fetch(s.endpoint, { method: "POST", headers: { TTL: "1800", Urgency: "high", Authorization: await vapidAuth(k, s.endpoint, s.origin || "https://orbital.invalid", now) } });
      if (r.status === 404 || r.status === 410) continue; // 기기에서 구독이 사라짐 → 목록에서 뺀다
      keep.push(s);
      if (r.ok) sent++; else errs.push(r.status + " " + (await r.text()).slice(0, 80));
    } catch (e) { keep.push(s); errs.push(String((e && e.message) || e).slice(0, 80)); }
  }
  if (keep.length !== subs.length) await env.BACKUP.put("push:subs", JSON.stringify(keep));
  return { sent, total: subs.length, errs };
}

export async function handlePush(request, env, url) {
  if (!env.BACKUP) return { err: "저장소(BACKUP)가 연결되지 않았어요" };
  const path = url.pathname;
  // 알림에 실을 「약한 곳 문제」: 앱이 목록(push:q)을 올려 두고, 기기의 sw.js 가 알림을 띄울 때 하나씩 받아 간다
  if (path === "/api/push/next" && request.method === "GET") {
    const q = await env.BACKUP.get("push:q", "json"), items = q && Array.isArray(q.items) ? q.items : [];
    // 방금(50분 안에) 써 둔 이야기가 있으면 그 제목을, 없으면 문제 하나를 그대로
    const ms = await env.BACKUP.get("push:msgs", "json"), msgs = (Array.isArray(ms) ? ms : []).filter(m => m && Date.now() - Date.parse(m.at || 0) < 4 * 60000).map(m => ({ id: m.id, title: m.title, body: m.body, data: m.data || {} }));
    const hr = new Date(Date.now() + KST), tick = hr.getUTCMinutes() < 4 && hr.getUTCHours() >= 7;   // 정각 알림이면 이야기도 함께
    if (msgs.length && !tick) return { msgs, count: items.length };
    const cur = await env.BACKUP.get("push:cur", "json");
    if (cur && cur.sid && cur.title && Date.now() - Date.parse(cur.at || 0) < 50 * 60000) return { msgs, story: { sid: cur.sid, title: cur.title, pn: cur.pn || "" }, count: items.length };
    const it = items.length ? items[Math.floor(Math.random() * items.length)] : null;
    return { msgs, item: it ? { id: it.id, q: it.q, pn: it.pn } : null, count: items.length };
  }
  if (path === "/api/push/story" && request.method === "GET") {
    const sid = String(url.searchParams.get("id") || "").replace(/[^a-z0-9]/gi, "").slice(0, 24);
    const st = sid ? await env.BACKUP.get("push:s:" + sid, "json") : null;
    return st ? { story: st } : { err: "이야기를 찾지 못했어요 (사흘이 지나면 지워져요)" };
  }
  if (path === "/api/push/q" && request.method === "POST") {
    let o = null;
    try { o = JSON.parse(await request.text()); } catch {}
    const txt = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
    const items = (o && Array.isArray(o.items) ? o.items : []).slice(0, 60).map(x => ({ id: txt(x && x.id, 80), q: txt(x && x.q, 220), pn: txt(x && x.pn, 40), tn: txt(x && x.tn, 40), a: txt(x && x.a, 600) })).filter(x => x.id && x.q);
    await env.BACKUP.put("push:q", JSON.stringify({ items, at: new Date().toISOString() }));
    return { ok: true, count: items.length };
  }
  // v3.292: 앱이 일정·오늘 공부 요약을 올려 둔다 → cron 이 앱을 닫아 둬도 일정 직전 알림·아침 브리핑을 보낸다
  if (path === "/api/push/sch" && request.method === "POST") {
    let o = null;
    try { o = JSON.parse(await request.text()); } catch {}
    const txt = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n), okD = v => /^\d{4}-\d\d-\d\d$/.test(v || "");
    const sch = (o && Array.isArray(o.sch) ? o.sch : []).slice(0, 600).map(x => ({ id: txt(x && x.id, 60), title: txt(x && x.title, 120), date: x && okD(x.date) ? x.date : "", time: /^([01]\d|2[0-3]):[0-5]\d$/.test((x && x.time) || "") ? x.time : "", repeat: txt(x && x.repeat, 4) || "없음", repeatDays: Array.isArray(x && x.repeatDays) ? x.repeatDays.filter(d => DAYS.includes(d)) : [], remind: txt(x && x.remind, 5) })).filter(x => x.id && x.title && x.date);
    const done = (o && Array.isArray(o.done) ? o.done : []).slice(0, 2000).map(x => txt(x, 80)).filter(Boolean);
    const b = o && o.brief && typeof o.brief === "object" ? o.brief : {}, brief = { les: (Array.isArray(b.les) ? b.les : []).slice(0, 14).filter(x => x && okD(x.d)).map(x => ({ d: x.d, t: txt(x.t, 60) })), due: Math.max(0, Math.min(999, b.due | 0)), dd: okD(b.dd) ? b.dd : "", wk: Math.max(0, Math.min(999, b.wk | 0)) };
    await env.BACKUP.put("push:sch", JSON.stringify({ sch, done, rem: txt(o && o.rem, 5) || "0", brief, at: new Date().toISOString() }));
    return { ok: true, count: sch.length };
  }
  if (path === "/api/push/key" && request.method === "GET") return { key: (await vapid(env)).pub, count: (await subsOf(env)).length };
  if (request.method !== "POST") return { err: "POST 만 받아요" };
  if (path === "/api/push/test") { const st = await makeStory(env); return Object.assign(await sendAll(env), { story: st.title || "", storyErr: st.err || "", stock: st.stock || "", stockErr: st.stockErr || "" }); }
  let o = null;
  try { o = JSON.parse(await request.text()); } catch {}
  const ep = o && typeof o.endpoint === "string" ? o.endpoint.slice(0, 1000) : "";
  if (!okEndpoint(ep)) return { err: "알림 주소가 올바르지 않아요" };
  let subs = (await subsOf(env)).filter(x => x.endpoint !== ep);
  if (path === "/api/push/sub") subs = subs.concat({ endpoint: ep, origin: url.origin, at: new Date().toISOString() }).slice(-MAX_SUBS);
  else if (path !== "/api/push/unsub") return { err: "not found" };
  await env.BACKUP.put("push:subs", JSON.stringify(subs));
  return { ok: true, count: subs.length };
}

/* 매시 알림에 실을 글: 약한 곳 문제 하나를 골라 AI가 「눈길 끄는 제목 + 재미난 이야기」로 쓴다. 실패하면 알림은 문제 그대로 나간다 */
/* v3.202: 알림 제목에 실을 「실제 주가」 — 주제와 관련된 상장사의 최근 1주(5거래일) 등락률을 방금 받아 온 값으로만 쓴다.
   회사·종목 코드·설명은 아래 표에 적힌 것만 쓰고(AI가 지어내지 않게), 값을 못 받으면 주가 이야기는 아예 넣지 않는다. */
const STK = {
  hde: { n: "HD현대일렉트릭", c: "267260", w: "변압기·차단기 같은 전력기기를 만드는 회사" },
  hyo: { n: "효성중공업", c: "298040", w: "변압기·차단기·전동기를 만드는 회사" },
  lse: { n: "LS ELECTRIC", c: "010120", w: "차단기·배전반·인버터 같은 전력기기를 만드는 회사" },
  ilj: { n: "일진전기", c: "103590", w: "변압기와 전선을 만드는 회사" },
  doo: { n: "두산에너빌리티", c: "034020", w: "발전소에 들어가는 터빈·발전기와 원자력 설비를 만드는 회사" },
  kps: { n: "한전KPS", c: "051600", w: "발전소 설비를 정비하는 회사" },
  kep: { n: "한국전력", c: "015760", w: "우리나라 송전·배전망을 운영하고 전기를 파는 회사" },
  ls: { n: "LS", c: "006260", w: "전선 회사 LS전선을 자회사로 둔 지주회사" },
  tae: { n: "대한전선", c: "001440", w: "전력 케이블을 만드는 회사" },
  lge: { n: "LG에너지솔루션", c: "373220", w: "이차전지(배터리)를 만드는 회사" },
  sdi: { n: "삼성SDI", c: "006400", w: "이차전지(배터리)를 만드는 회사" },
  hwa: { n: "한화솔루션", c: "009830", w: "태양전지 셀·모듈을 만드는 회사" },
  csw: { n: "씨에스윈드", c: "112610", w: "풍력 발전기 타워를 만드는 회사" },
  sam: { n: "삼성전자", c: "005930", w: "반도체를 만드는 회사" },
  hyn: { n: "SK하이닉스", c: "000660", w: "반도체를 만드는 회사" },
};
const STK_MAP = [
  [/변압기|변전|차단기|배전반|수변전|단로기|개폐기/, ["hde", "hyo", "lse", "ilj"]],
  [/태양광|태양전지/, ["hwa"]],
  [/풍력/, ["csw"]],
  [/축전지|이차전지|2차전지|배터리|ESS/i, ["lge", "sdi"]],
  [/반도체|다이오드|트랜지스터|사이리스터|SCR|IGBT/i, ["sam", "hyn"]],
  [/전동기|유도기|직류기|인버터|모터/, ["lse", "hyo"]],
  [/발전기|동기기|터빈|원자력|화력|수력|발전소/, ["doo", "kps"]],
  [/송전|배전|전력공학|전력계통|선로|케이블|전선|지중|코로나|애자/, ["ls", "tae", "kep"]],
  [/전기설비|KEC|접지|전기요금|수용률|부하율|전력/i, ["kep", "lse"]],
];
function stockPick(it) {
  const pn = String(it.pn || ""), all = pn + " " + String(it.q || "");
  for (const [re, ks] of STK_MAP) if (re.test(all)) return ks.slice().sort(() => Math.random() - 0.5);
  if (/전기|전력|회로|제어/.test(String(it.tn || "") + " " + pn)) return ["kep", "lse", "hde"].sort(() => Math.random() - 0.5);
  return [];
}
const pctOf = (now, old) => (now > 0 && old > 0 ? Math.round((now / old - 1) * 1000) / 10 : null);
async function weekYahoo(code) {
  const r = await fetch("https://query1.finance.yahoo.com/v8/finance/chart/" + code + ".KS?range=1mo&interval=1d", { headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" } });
  if (!r.ok) return null;
  const j = await r.json(), x = j && j.chart && j.chart.result && j.chart.result[0];
  const ts = x && x.timestamp, cl = x && x.indicators && x.indicators.quote && x.indicators.quote[0] && x.indicators.quote[0].close;
  if (!Array.isArray(ts) || !Array.isArray(cl)) return null;
  const d = []; for (let i = 0; i < ts.length; i++) if (typeof cl[i] === "number" && cl[i] > 0) d.push([ts[i] * 1000, cl[i]]);
  if (d.length < 6) return null;
  const p = pctOf(d[d.length - 1][1], d[d.length - 6][1]);
  return p == null ? null : { pct: p, at: d[d.length - 1][0], src: "yahoo" };
}
async function weekNaver(code) {
  const r = await fetch("https://m.stock.naver.com/api/stock/" + code + "/price?pageSize=10&page=1", { headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" } });
  if (!r.ok) return null;
  const j = await r.json(); if (!Array.isArray(j)) return null;
  const d = j.map(x => [Date.parse(String((x && x.localTradedAt) || "").slice(0, 10) + "T15:30:00+09:00"), Number(String((x && x.closePrice) || "").replace(/,/g, ""))]).filter(x => x[0] > 0 && x[1] > 0).sort((a, b) => a[0] - b[0]);
  if (d.length < 6) return null;
  const p = pctOf(d[d.length - 1][1], d[d.length - 6][1]);
  return p == null ? null : { pct: p, at: d[d.length - 1][0], src: "naver" };
}
export async function stockFor(it, now) {
  const ks = stockPick(it).slice(0, 2); let why = ks.length ? "" : "관련 회사 없음";
  for (const k of ks) {
    for (const f of [weekYahoo, weekNaver]) {
      try {
        const w = await f(STK[k].c);
        if (!w) { why = "값을 못 읽음"; continue; }
        if (now - w.at > 6 * 86400000 || w.at - now > 86400000 || Math.abs(w.pct) > 60) { why = "값이 오래됐거나 이상함"; continue; } // 오래된 값·말이 안 되는 값은 버린다
        const k9 = new Date(w.at + 9 * 3600000);
        return { n: STK[k].n, w: STK[k].w, pct: w.pct, txt: (w.pct > 0 ? "+" : "") + w.pct.toFixed(1) + "%", day: (k9.getUTCMonth() + 1) + "월 " + k9.getUTCDate() + "일", src: w.src };
      } catch (e) { why = String((e && e.message) || e).slice(0, 60); }
    }
  }
  return { err: why };
}

async function makeStory(env) {
  try {
    const q = await env.BACKUP.get("push:q", "json"), items = q && Array.isArray(q.items) ? q.items : [];
    if (!items.length) return { err: "문제 목록이 비어 있어요" };
    const last = await env.BACKUP.get("push:cur", "json"), pool = items.length > 1 && last ? items.filter(x => x.id !== last.id) : items;
    const it = pool[Math.floor(Math.random() * pool.length)];
    const sk0 = await stockFor(it, Date.now()), sk = sk0 && !sk0.err ? sk0 : null;
    const pr = "저는 「" + (it.tn ? it.tn + " › " : "") + it.pn + "」을(를) 공부하는데 아래 내용이 약합니다. 휴대폰 알림으로 받아 읽을 글을 써 주세요.\n\n[내가 적어 둔 질문] " + it.q + (it.a ? "\n[내가 적어 둔 답(참고, 틀렸으면 바로잡기)] " + it.a : "") +
      (sk ? "\n\n[방금 받아 온 실제 주가 — 이 값만 쓸 수 있음]\n- 회사: " + sk.n + " (" + sk.w + ")\n- 최근 1주(5거래일) 등락률: " + sk.txt + " (" + sk.day + " 기준)" : "") + "\n\n[쓸 것]\n1) title: 알림에 뜰 제목. 스포츠신문·유튜브 제목처럼 눈길을 확 끄는 한 줄(26자 이내). 궁금해서 누르고 싶게. 이 개념의 핵심 낱말이 들어가야 합니다. 예: \"동기발전기로 핸드폰 충전하기, 될까?\"\n2) body: 그 제목에서 이어지는 재미난 이야기 한 편(550~750자). 장면이 그려지는 일상·상상 속 이야기로 시작해 자연스럽게 개념 설명으로 넘어가고, 마지막 줄은 \"한 줄 기억: ...\"으로 끝냅니다. 중간 제목은 \"## \"로 한두 개만.\n\n[지킬 것]\n- 개념·공식·수치는 정확해야 합니다. 질문의 오타는 바로잡아 씁니다.\n- 제목은 과장된 말투여도 좋지만 거짓 정보는 안 됩니다. 실제 회사·주가·사건·인물을 지어내지 마세요. 지어낸 설정이면 상상임이 드러나게 씁니다.\n" + (sk ? "- 제목에는 위 회사 이름과 등락률(" + sk.txt + ")을 넣어 돈 이야기로 눈길을 끕니다(제목 30자 이내). 예: \"" + sk.n + " 1주 " + sk.txt + ", 그 속의 " + it.pn + "\". 본문 첫머리에서 이 회사가 이 개념과 어떻게 이어지는지 한두 문장으로 잇고 개념 설명으로 넘어갑니다.\n- 주가 숫자는 위 값 하나만, 그대로 씁니다. 다른 회사·다른 숫자·주가가 움직인 까닭·앞으로의 전망은 쓰지 않습니다. \"사라\"·\"마지막 기회\" 같은 투자 권유도 쓰지 않습니다.\n" : "- 주가·회사 이야기는 쓰지 않습니다.\n") + "- 쉬운 한국어. 수식은 꼭 필요할 때만 $...$ 안에 LaTeX로.\n- 설명·코드블록 없이 JSON 하나만 출력: {\"title\":\"...\",\"body\":\"...\"}";
    const r = await plainAsk(env, pr);
    if (r.err) return { err: r.err };
    let t = String(r.text).replace(/```(?:json)?/gi, "").trim(), o = null;
    const a = t.indexOf("{"), z = t.lastIndexOf("}");
    if (a >= 0 && z > a) { const cut = t.slice(a, z + 1); for (const v of [cut, cut.replace(/\\(?![\"\\\/bfnrtu])/g, "\\\\")]) { try { o = JSON.parse(v); break; } catch {} } }
    const title = o && typeof o.title === "string" ? o.title.replace(/\s+/g, " ").trim().slice(0, 60) : "", tex = x => x.replace(/\u000c/g, "\\f").replace(/\u0008/g, "\\b").replace(/\t(?=[a-zA-Z])/g, "\\t").replace(/\r(?=ight)/g, "\\r"), /* JSON 안의 \frac·\beta·\theta·\right 가 제어 문자로 읽힌 것을 되돌림 */
      body = o && typeof o.body === "string" ? tex(o.body).trim().slice(0, 4000) : "";
    if (!title || body.length < 80) return { err: "AI 답을 읽지 못했어요" };
    let ttl = title, bod = body;
    if (!sk && /주가|주식|폭등|급등|상한가|시가총액/.test(title)) return { err: "주가를 지어낸 제목이라 버렸어요" };
    if (sk) { // 제목의 % 숫자가 받아 온 값과 다르면 제목을 정해진 꼴로 바꾸고, 본문 끝에 기준일과 안내를 코드로 붙인다
      const ps = (ttl.match(/\d+(?:\.\d+)?\s*%/g) || []).map(x => parseFloat(x));
      if (ps.some(x => Math.abs(x - Math.abs(sk.pct)) > 0.05) || ((ps.length || /주가|주식|폭등|급등|상한가/.test(ttl)) && !ttl.includes(sk.n))) ttl = sk.n + " 1주 " + sk.txt + ", 그 속의 " + it.pn;
      bod += "\n\n📈 " + sk.n + " 최근 1주 " + sk.txt + " (" + sk.day + " 종가 기준, 투자 권유가 아니에요)";
    }
    const sid = Date.now().toString(36), st = { sid, title: ttl, body: bod, pn: it.pn, tn: it.tn || "", id: it.id, at: new Date().toISOString(), model: r.model || "" };
    await env.BACKUP.put("push:s:" + sid, JSON.stringify(st), { expirationTtl: 3 * 86400 });
    await env.BACKUP.put("push:cur", JSON.stringify(st));
    return { title: ttl, stock: sk ? sk.n + " 1주 " + sk.txt : "", stockErr: sk ? "" : (sk0 && sk0.err) || "" };
  } catch (e) { return { err: String((e && e.message) || e).slice(0, 120) }; }
}

/* v3.292 · 작은 비서: 앱이 올려 둔 일정(push:sch)을 보고 앱을 닫아 둬도 「일정 직전」 푸시를 보내고, 06:30 에는 아침 브리핑을 보낸다.
   cron 은 5분마다 한 번 돌고, 한국 시각을 보고 할 일을 고른다: 매 정각 07~23시 = 약한 곳 이야기, 06:30 = 아침 브리핑, 16:30 = 평가 시간.
   알릴 글은 push:msgs 에 잠깐(4분) 두고, 기기의 sw.js 가 /api/push/next 로 받아 띄운다(푸시 자체는 내용 없는 신호). */
const KST = 9 * 3600000, DAYS = ["일", "월", "화", "수", "목", "금", "토"], REM_LABEL = { "0": "지금", "5": "5분 전", "10": "10분 전", "30": "30분 전", "60": "1시간 전", "180": "3시간 전", "1440": "하루 전" };
const p2 = n => String(n).padStart(2, "0");
const kDate = ms => { const d = new Date(ms + KST); return d.getUTCFullYear() + "-" + p2(d.getUTCMonth() + 1) + "-" + p2(d.getUTCDate()); };   // 한국 날짜
const dayMs = ymd => Date.parse(ymd + "T00:00:00Z") - KST;   // 한국 그날 0시의 실제 시각
const tMin = t => { const m = /^(\d\d):(\d\d)$/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : -1; };
export function occurs(s, ymd) {   // app.js occursOn 과 같은 규칙
  if (!s || !/^\d{4}-\d\d-\d\d$/.test(s.date || "") || ymd < s.date) return false;
  const r = s.repeat || "없음", w = new Date(ymd + "T00:00:00Z").getUTCDay(), b = new Date(s.date + "T00:00:00Z");
  if (r === "없음") return s.date === ymd;
  if (r === "매일") return true;
  if (r === "평일") return w !== 0 && w !== 6;
  if (r === "매주") { const ds = Array.isArray(s.repeatDays) && s.repeatDays.length ? s.repeatDays : [DAYS[b.getUTCDay()]]; return ds.includes(DAYS[w]); }
  if (r === "매월") { const t = new Date(ymd + "T00:00:00Z"), dim = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); return Math.min(b.getUTCDate(), dim) === t.getUTCDate(); }
  return false;
}
const fmtT = t => { const m = tMin(t); if (m < 0) return "종일"; const h = Math.floor(m / 60); return (h < 12 ? "오전 " : "오후 ") + (h % 12 || 12) + ":" + p2(m % 60); };
const dayItems = (o, ymd) => (o.sch || []).filter(s => occurs(s, ymd) && !(o.done || []).includes(s.id + "|" + ymd)).sort((a, b) => tMin(a.time) - tMin(b.time));

// 지금(now)부터 5분 안에 울려야 할 일정 알림 — 늦지 않게, 최대 5분 일찍 보낸다. 한 번 빠졌거나 보내지 못한 것은 15분 안이면 다시 (보낸 것은 push:sent 가 막음)
export function dueReminders(o, now) {
  const out = [], rem0 = String(o.rem == null ? "0" : o.rem);
  for (const ymd of [kDate(now - 86400000), kDate(now), kDate(now + 86400000), kDate(now + 2 * 86400000)]) {
    for (const s of dayItems(o, ymd)) {
      const m = tMin(s.time); if (m < 0) continue;
      const rm = s.remind === "" || s.remind == null ? rem0 : String(s.remind); if (!(rm in REM_LABEL)) continue;
      const start = dayMs(ymd) + m * 60000, fire = start - +rm * 60000;
      if (fire >= now - 15 * 60000 && fire < now + 5 * 60000) out.push({ key: s.id + "|" + ymd + "|" + s.time + "|" + rm, old: s.id + "|" + ymd + "|" + rm, s, ymd, rm, start });
    }
  }
  return out;
}
const dLabel = (ymd, now) => ymd === kDate(now) ? "오늘" : ymd === kDate(now + 86400000) ? "내일" : (+ymd.slice(5, 7)) + "/" + (+ymd.slice(8)) + "(" + DAYS[new Date(ymd + "T00:00:00Z").getUTCDay()] + ")";
export function reminderMsg(h, now) {
  const left = Math.round((h.start - now) / 60000);
  const when = left < 0 ? -left + "분 지남" : left < 1 ? "지금" : left < 60 ? left + "분 뒤" : left < 1440 ? Math.floor(left / 60) + "시간" + (left % 60 ? " " + (left % 60) + "분" : "") + " 뒤" : "내일";
  return { id: "s" + h.key.replace(/[^a-z0-9]/gi, "").slice(-20) + h.rm, title: "⏰ " + when + " · " + h.s.title.slice(0, 40), body: dLabel(h.ymd, now) + " " + fmtT(h.s.time) + " " + h.s.title.slice(0, 80) + "\n(눌러서 일정 보기)", data: { sch: 1 } };
}
// 아침 브리핑: 오늘 일정 + 오늘 수업 + 복습 + 약한 곳 (AI 없이 앱이 올려 둔 값으로만)
export function briefMsg(o, q, now) {
  const t = kDate(now), it = dayItems(o || {}, t), L = [], b = (o && o.brief) || {};
  if (it.length) L.push("📅 일정 " + it.length + "개: " + it.slice(0, 3).map(s => (tMin(s.time) < 0 ? "종일 " : fmtT(s.time).replace(/^오[전후] /, "") + " ") + s.title.slice(0, 20)).join(" · ") + (it.length > 3 ? " 외 " + (it.length - 3) + "개" : ""));
  else L.push("📅 오늘 일정은 없어요 · 공부하기 좋은 날");
  const les = Array.isArray(b.les) ? b.les.find(x => x && x.d === t) : null;
  if (les && les.t) L.push("📚 오늘 수업: " + String(les.t).slice(0, 40));
  if (b.due > 0 && b.dd === t) L.push("🧠 복습할 문제 " + b.due + "개");
  if (b.wk > 0) L.push("📌 약점 단답 " + b.wk + "개");
  const items = q && Array.isArray(q.items) ? q.items : [], cnt = {};
  items.forEach(x => { if (x.pn) cnt[x.pn] = (cnt[x.pn] || 0) + 1; });
  const weak = Object.keys(cnt).sort((a, c) => cnt[c] - cnt[a]).slice(0, 2);
  if (weak.length) L.push("🎯 약한 곳: " + weak.join(", "));
  const d = new Date(now + KST);
  return { id: "b" + t.replace(/-/g, ""), title: "☀️ 오늘의 ORBITAL · " + (d.getUTCMonth() + 1) + "/" + d.getUTCDate() + "(" + DAYS[d.getUTCDay()] + ")", body: L.join("\n") + "\n(눌러서 아침 5문제 풀기)", data: { lv: 1 } };
}
async function putMsgs(env, list, now) {
  const old = (await env.BACKUP.get("push:msgs", "json")) || [];
  const ids = new Set(list.map(m => m.id)), keep = (Array.isArray(old) ? old : []).filter(m => m && !ids.has(m.id) && now - Date.parse(m.at || 0) < 10 * 60000);
  const at = new Date(now).toISOString();
  await env.BACKUP.put("push:msgs", JSON.stringify(keep.concat(list.map(m => Object.assign({ at }, m))).slice(-12)));
}

export async function pushCron(env, cron, when) {
  if (!env.BACKUP) return;
  try { if (!(await subsOf(env)).length) return; } catch {}
  const now = Math.floor((typeof when === "number" ? when : Date.now()) / 60000) * 60000, k = new Date(now + KST), h = k.getUTCHours(), m = k.getUTCMinutes();
  const hourly = m === 0 && h >= 7 && h <= 23, brief = h === 6 && m === 30, quiz = h === 16 && m === 30, msgs = [];
  let o = null, fresh = null;
  try { o = await env.BACKUP.get("push:sch", "json"); } catch {}
  try {   // 일정 직전 알림 (같은 알림을 두 번 보내지 않게 push:sent 에 적어 둔다, 사흘 보관)
    const due = o ? dueReminders(o, now) : [];
    if (due.length) {
      const sent = (await env.BACKUP.get("push:sent", "json")) || {}, had = {};
      Object.keys(sent).forEach(x => { if (now - sent[x] < 3 * 86400000) had[x] = sent[x]; });
      due.forEach(d => { if (!had[d.key] && !(now - had[d.old] < 25 * 60000)) { had[d.key] = now; msgs.push(reminderMsg(d, now)); } });   // d.old: cf-70 까지의 열쇠
      if (msgs.length) fresh = had;
    }
  } catch {}
  if (brief) { try { msgs.push(briefMsg(o, await env.BACKUP.get("push:q", "json"), now)); } catch {} }
  if (!msgs.length && !hourly && !quiz) return;   // 이번 5분에는 보낼 것이 없다
  if (msgs.length) await putMsgs(env, msgs, now);
  if (hourly) await makeStory(env);   // 매시: 약한 곳 이야기
  try { const r = await sendAll(env); if (fresh && r.sent) await env.BACKUP.put("push:sent", JSON.stringify(fresh)); } catch {}   // 한 대라도 받은 뒤에만 「보냄」으로 적음
}
