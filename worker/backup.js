// ORBITAL 백업 — 구글 드라이브 대신 Cloudflare KV(BACKUP)에 저장.
// 요청 형식은 예전 구글 스크립트와 같다: GET = 최신 백업, POST = 백업 저장({ok, at}).
// 저장할 때마다 날짜별 사본을 남기고, 최근 KEEP개만 보관한다.
const LATEST = "latest";
const KEEP = 30;
const MAX_BYTES = 20 * 1024 * 1024; // KV 한 칸 한도(25MB)보다 여유 있게

export async function handleBackup(request, env, url) {
  if (!env.BACKUP) return { err: "백업 저장소(BACKUP)가 연결되지 않았어요" };
  const sub = url.pathname.replace(/^\/api\/backup\/?/, "");

  if (request.method === "GET" && sub === "") {
    const v = await env.BACKUP.get(LATEST);
    return v ? raw(v) : { app: "orbital", empty: true };
  }

  if (request.method === "GET" && sub === "list") {
    const out = [];
    let cursor;
    do {
      const r = await env.BACKUP.list({ prefix: "h:", cursor });
      r.keys.forEach(k => out.push({ at: k.name.slice(2), size: (k.metadata && k.metadata.size) || 0, counts: (k.metadata && k.metadata.counts) || null }));
      cursor = r.list_complete ? null : r.cursor;
    } while (cursor);
    out.sort((a, b) => (a.at < b.at ? 1 : -1));
    return { items: out };
  }

  if (request.method === "GET" && sub === "get") {
    const at = url.searchParams.get("at") || "";
    const v = await env.BACKUP.get("h:" + at);
    return v ? raw(v) : { err: "그 시각의 백업이 없어요" };
  }

  if (request.method === "POST" && sub === "") {
    const body = await request.text();
    if (body.length > MAX_BYTES) return { err: "백업이 너무 커요 (" + Math.round(body.length / 1048576) + "MB)" };
    let o = null;
    try { o = JSON.parse(body); } catch { return { err: "요청을 읽지 못했어요 (JSON 아님)" }; }
    if (!o || o.app !== "orbital" || !o.data || typeof o.data !== "object") return { err: "not an ORBITAL backup" };
    const at = new Date().toISOString();
    const counts = {};
    for (const [k, v] of Object.entries(o.data)) if (Array.isArray(v)) counts[k] = v.length;
    await env.BACKUP.put("h:" + at, body, { metadata: { size: body.length, counts } });
    await env.BACKUP.put(LATEST, body);
    // 오래된 사본 정리
    const r = await env.BACKUP.list({ prefix: "h:" });
    const names = r.keys.map(k => k.name).sort();
    for (const n of names.slice(0, Math.max(0, names.length - KEEP))) await env.BACKUP.delete(n);
    return { ok: true, at, kept: Math.min(names.length, KEEP) };
  }

  return { err: "지원하지 않는 백업 요청" };
}

// 이미 JSON 문자열인 백업을 그대로 돌려줌 (다시 파싱하지 않음)
function raw(text) {
  return new Response(text, { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}
