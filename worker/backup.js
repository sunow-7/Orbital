// ORBITAL 동기화·백업 저장소
// - 버전 번호(rev)와 현재 본문 위치는 D1(DB)에: 항상 최신 값을 읽으므로 두 기기가 엇갈리지 않는다.
// - 본문(JSON)은 KV(BACKUP)에: 저장할 때마다 새 이름(doc:무작위)으로 넣고, D1이 가리키는 것만 쓴다.
// - 날짜별 사본(h:시각)은 1시간에 한 번만 남기고 최근 KEEP개 보관 → 🕘 이전 백업
//
// /api/sync            GET  → {rev, at, device}
// /api/sync/doc        GET  → 현재 본문 (헤더 X-Rev)
// /api/sync?base=N     POST → base가 서버 rev와 같을 때만 저장 {ok, rev} / 다르면 {conflict, rev}
// /api/backup          GET  → 현재 본문, POST → 무조건 저장 (예전 백업 버튼 호환)
// /api/backup/list, /api/backup/get?at=  → 날짜별 사본
const KEEP = 30;
const HIST_EVERY_MS = 60 * 60 * 1000;
const MAX_BYTES = 20 * 1024 * 1024;

let ready = false;
async function meta(env) {
  if (!ready) {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS sync (id INTEGER PRIMARY KEY CHECK (id = 1), rev INTEGER NOT NULL, doc_key TEXT, at TEXT, size INTEGER, device TEXT, hist_at TEXT)").run();
    await env.DB.prepare("INSERT OR IGNORE INTO sync (id, rev) VALUES (1, 0)").run();
    ready = true;
  }
  const row = await env.DB.prepare("SELECT rev, doc_key, at, size, device, hist_at FROM sync WHERE id = 1").first();
  // cf-4 때 수동 백업으로 올린 'latest'가 있으면 첫 버전으로 옮겨 온다
  if (row && row.rev === 0) {
    const old = await env.BACKUP.get("latest");
    if (old) {
      const r = await save(env, old, 0, "이전 백업", true);
      if (r.ok) { await env.BACKUP.delete("latest"); return meta(env); }
    }
  }
  return row;
}

async function save(env, body, base, device, force) {
  const key = "doc:" + crypto.randomUUID();
  const at = new Date().toISOString();
  await env.BACKUP.put(key, body);
  const cur = await env.DB.prepare("SELECT rev, doc_key, hist_at FROM sync WHERE id = 1").first();
  const want = force ? cur.rev : base;
  const res = await env.DB.prepare("UPDATE sync SET rev = rev + 1, doc_key = ?, at = ?, size = ?, device = ? WHERE id = 1 AND rev = ?")
    .bind(key, at, body.length, device || "", want).run();
  if (!res.meta || res.meta.changes !== 1) {
    await env.BACKUP.delete(key); // 진 쪽 본문은 버린다
    return { conflict: true, rev: (await env.DB.prepare("SELECT rev FROM sync WHERE id = 1").first()).rev };
  }
  if (cur.doc_key) await env.BACKUP.delete(cur.doc_key);
  // 1시간에 한 번 날짜별 사본
  if (!cur.hist_at || Date.now() - Date.parse(cur.hist_at) >= HIST_EVERY_MS) {
    await env.BACKUP.put("h:" + at, body, { metadata: { size: body.length } });
    await env.DB.prepare("UPDATE sync SET hist_at = ? WHERE id = 1").bind(at).run();
    const r = await env.BACKUP.list({ prefix: "h:" });
    const names = r.keys.map(k => k.name).sort();
    for (const n of names.slice(0, Math.max(0, names.length - KEEP))) await env.BACKUP.delete(n);
  }
  return { ok: true, rev: want + 1, at };
}

function checkBody(body) {
  if (body.length > MAX_BYTES) return "백업이 너무 커요 (" + Math.round(body.length / 1048576) + "MB)";
  let o = null;
  try { o = JSON.parse(body); } catch { return "요청을 읽지 못했어요 (JSON 아님)"; }
  if (!o || o.app !== "orbital" || !o.data || typeof o.data !== "object") return "not an ORBITAL backup";
  return "";
}

export async function currentDoc(env) {
  const m = await meta(env);
  if (!m || !m.doc_key) return null;
  const body = await env.BACKUP.get(m.doc_key);
  return body ? { body, rev: m.rev } : null;
}

export async function handleSync(request, env, url) {
  if (!env.BACKUP || !env.DB) return { err: "동기화 저장소(BACKUP·DB)가 연결되지 않았어요" };
  const sub = url.pathname.replace(/^\/api\/sync\/?/, "");
  if (request.method === "GET" && sub === "") {
    const m = await meta(env);
    return { rev: m.rev, at: m.at || "", device: m.device || "", size: m.size || 0 };
  }
  if (request.method === "GET" && sub === "doc") {
    const d = await currentDoc(env);
    if (!d) return { app: "orbital", empty: true, rev: 0 };
    return raw(d.body, d.rev);
  }
  if (request.method === "POST" && sub === "") {
    await meta(env);
    const body = await request.text();
    const bad = checkBody(body);
    if (bad) return { err: bad };
    const base = parseInt(url.searchParams.get("base") || "", 10);
    if (!(base >= 0)) return { err: "base 없음" };
    return save(env, body, base, (url.searchParams.get("dev") || "").slice(0, 40), false);
  }
  return { err: "지원하지 않는 동기화 요청" };
}

export async function handleBackup(request, env, url) {
  if (!env.BACKUP || !env.DB) return { err: "백업 저장소(BACKUP·DB)가 연결되지 않았어요" };
  const sub = url.pathname.replace(/^\/api\/backup\/?/, "");

  if (request.method === "GET" && sub === "") {
    const d = await currentDoc(env);
    return d ? raw(d.body, d.rev) : { app: "orbital", empty: true };
  }
  if (request.method === "GET" && sub === "list") {
    const out = [];
    let cursor;
    do {
      const r = await env.BACKUP.list({ prefix: "h:", cursor });
      r.keys.forEach(k => out.push({ at: k.name.slice(2), size: (k.metadata && k.metadata.size) || 0 }));
      cursor = r.list_complete ? null : r.cursor;
    } while (cursor);
    out.sort((a, b) => (a.at < b.at ? 1 : -1));
    return { items: out };
  }
  if (request.method === "GET" && sub === "get") {
    const v = await env.BACKUP.get("h:" + (url.searchParams.get("at") || ""));
    return v ? raw(v) : { err: "그 시각의 백업이 없어요" };
  }
  if (request.method === "POST" && sub === "") {
    await meta(env);
    const body = await request.text();
    const bad = checkBody(body);
    if (bad) return { err: bad };
    return save(env, body, 0, "수동 백업", true);
  }
  return { err: "지원하지 않는 백업 요청" };
}

function raw(text, rev) {
  const h = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
  if (rev !== undefined) h["X-Rev"] = String(rev);
  return new Response(text, { headers: h });
}
