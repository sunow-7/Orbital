// ORBITAL 웹 푸시 — 앱(브라우저)이 꺼져 있어도 정해진 시각에 휴대폰 알림을 보낸다.
// - 내용 없는 푸시(신호만)를 보내고, 문구는 기기의 sw.js 가 시각을 보고 만든다 → 본문 암호화가 필요 없다.
// - VAPID 키는 처음 쓸 때 한 번 만들어 KV(BACKUP)의 push:vapid 에 둔다(저장소에는 없음). 구독 주소는 push:subs.
// - 시각은 wrangler.jsonc 의 triggers.crons (UTC) : 매시 정각 07~23시(한국), 평가 시간 06:30 · 16:30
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
    return items.length ? { item: items[Math.floor(Math.random() * items.length)], count: items.length } : { item: null, count: 0 };
  }
  if (path === "/api/push/q" && request.method === "POST") {
    let o = null;
    try { o = JSON.parse(await request.text()); } catch {}
    const txt = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
    const items = (o && Array.isArray(o.items) ? o.items : []).slice(0, 60).map(x => ({ id: txt(x && x.id, 80), q: txt(x && x.q, 220), pn: txt(x && x.pn, 40) })).filter(x => x.id && x.q);
    await env.BACKUP.put("push:q", JSON.stringify({ items, at: new Date().toISOString() }));
    return { ok: true, count: items.length };
  }
  if (path === "/api/push/key" && request.method === "GET") return { key: (await vapid(env)).pub, count: (await subsOf(env)).length };
  if (request.method !== "POST") return { err: "POST 만 받아요" };
  if (path === "/api/push/test") return await sendAll(env);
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

export async function pushCron(env) {
  if (!env.BACKUP) return;
  try { await sendAll(env); } catch {}
}
