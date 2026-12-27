// ORBITAL 커넥터 로그인 (OAuth 2.1 + PKCE) — 주소(/mcp)를 알아도 앱 비밀번호로 승인하지 않으면 못 들어온다.
// - 클로드가 /mcp 를 열쇠 없이 부르면 401 → /.well-known/* 로 로그인 위치를 찾음 → /oauth/register → /oauth/authorize(비밀번호) → /oauth/token
// - 승인 결과는 클로드 주소(CALLBACKS)로만 돌려보낸다. 등록 내용은 저장하지 않는다.
// - 열쇠는 무작위 값이고 D1 oauth 에는 해시만 둔다. 접속 열쇠 1시간, 갱신 열쇠 180일(쓸 때마다 새것으로).
// - APP_PASSWORD 를 바꾸면 모든 연결이 끊긴다(pw 지문이 달라짐).
// 비밀번호 틀린 횟수 제한(tryAllowed)도 여기: /login · /phone/pair · /oauth/authorize 가 함께 쓴다.
const CALLBACKS = ["https://claude.ai/api/mcp/auth_callback", "https://claude.com/api/mcp/auth_callback"];
const CODE_MS = 5 * 60000, ACCESS_MS = 3600000, REFRESH_MS = 180 * 86400000;
const GRACE_MS = 2 * 60000;        // 갱신 답을 못 받은 클로드가 같은 열쇠로 다시 물어도 봐주는 시간
const TRY_MS = 15 * 60000, TRY_IP = 10, TRY_ALL = 200;
const enc = new TextEncoder();

const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const hash = async s => b64(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)));
async function pwMark(env) {
  const key = await crypto.subtle.importKey("raw", enc.encode("orbital-conn:" + env.APP_PASSWORD), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64(await crypto.subtle.sign("HMAC", key, enc.encode("v1")));
}

let ready = null;
function tables(env) {
  if (!ready) ready = (async () => {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS oauth (h TEXT PRIMARY KEY, kind TEXT NOT NULL, grp TEXT NOT NULL, client TEXT NOT NULL, redirect TEXT, chal TEXT, pw TEXT NOT NULL, exp INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0)").run();
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS tries (ip TEXT NOT NULL, at INTEGER NOT NULL)").run();
  })().catch(e => { ready = null; throw e; });
  return ready;
}

/* ---------- 비밀번호 시도 제한 ---------- */
function who(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "local";
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.split("::"), a = head ? head.split(":") : [], b = tail ? tail.split(":") : [];   // IPv6 는 한 집이 /64 를 통째로 쓴다
  const full = tail === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b];
  return full.slice(0, 4).map(x => x.replace(/^0+(?=.)/, "").toLowerCase()).join(":");
}
/* 시도를 먼저 적고 센다(동시에 여러 번 보내도 새지 않게). false 면 비밀번호를 보지도 않고 거절 */
export async function tryAllowed(request, env) {
  if (!env.DB) return true;
  await tables(env);
  const now = Date.now(), from = now - TRY_MS, ip = who(request);
  await env.DB.prepare("DELETE FROM tries WHERE at <= ?").bind(from).run();
  const r = await env.DB.prepare("INSERT INTO tries (ip, at) SELECT ?1, ?2 WHERE (SELECT COUNT(*) FROM tries WHERE ip = ?1 AND at > ?3) < ?4 AND (SELECT COUNT(*) FROM tries WHERE at > ?3) < ?5")
    .bind(ip, now, from, TRY_IP, TRY_ALL).run();
  return !!(r.meta && r.meta.changes === 1);
}
export async function tryPassed(request, env) {
  if (env.DB) await env.DB.prepare("DELETE FROM tries WHERE ip = ?").bind(who(request)).run();
}
export const TRY_MSG = "비밀번호를 여러 번 틀렸어요. 15분 뒤에 다시 해 주세요.";

/* ---------- 열쇠 ---------- */
const put = (env, kind, raw, g, ms, extra = {}) => hash(raw).then(h => env.DB.prepare("INSERT INTO oauth (h, kind, grp, client, redirect, chal, pw, exp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
  .bind(h, kind, g.grp, g.client, extra.redirect || null, extra.chal || null, g.pw, Date.now() + ms).run());

/* /mcp 로 온 요청이 승인받은 연결인지 */
export async function connectorOk(request, env) {
  const m = (request.headers.get("Authorization") || "").match(/^Bearer\s+([\w-]{20,200})$/i);
  if (!m || !env.DB) return false;
  await tables(env);
  return !!(await env.DB.prepare("SELECT 1 AS ok FROM oauth WHERE h = ? AND kind = 'access' AND pw = ? AND exp > ?").bind(await hash(m[1]), await pwMark(env), Date.now()).first());
}
export function needLogin(url) {
  return json({ error: "login required" }, 401, { "WWW-Authenticate": `Bearer resource_metadata="${url.origin}/.well-known/oauth-protected-resource/mcp"` });
}

async function issue(env, g) {
  const access = random(), refresh = random();
  await put(env, "access", access, g, ACCESS_MS);
  await put(env, "refresh", refresh, g, REFRESH_MS);
  await env.DB.prepare("DELETE FROM oauth WHERE exp <= ?").bind(Date.now()).run();
  return json({ access_token: access, token_type: "Bearer", expires_in: ACCESS_MS / 1000, refresh_token: refresh });
}
const drop = (env, grp) => env.DB.prepare("DELETE FROM oauth WHERE grp = ?").bind(grp).run();

async function token(request, env, url) {
  let f; try { f = new URLSearchParams(await request.text()); } catch { return bad("invalid_request"); }
  const res = f.get("resource"); if (res && !sameResource(res, url)) return bad("invalid_target");
  const now = Date.now(), pw = await pwMark(env), client = f.get("client_id") || "", type = f.get("grant_type");
  if (type === "authorization_code") {
    const h = await hash(f.get("code") || "");
    const c = await env.DB.prepare("UPDATE oauth SET used = ? WHERE h = ? AND kind = 'code' AND used = 0 AND pw = ? AND exp > ? RETURNING grp, client, redirect, chal").bind(now, h, pw, now).first();
    if (!c) {   // 이미 쓴 승인 번호가 다시 오면 새어 나간 것으로 보고 그 연결을 끊는다
      const old = await env.DB.prepare("SELECT grp FROM oauth WHERE h = ? AND kind = 'code' AND used > 0").bind(h).first();
      if (old) await drop(env, old.grp);
      return bad("invalid_grant");
    }
    if (c.client !== client || c.redirect !== f.get("redirect_uri") || c.chal !== await hash(f.get("code_verifier") || "")) return bad("invalid_grant");
    return issue(env, { grp: c.grp, client, pw });
  }
  if (type === "refresh_token") {
    const h = await hash(f.get("refresh_token") || "");
    const r = await env.DB.prepare("SELECT grp, client, used FROM oauth WHERE h = ? AND kind = 'refresh' AND pw = ? AND exp > ?").bind(h, pw, now).first();
    if (!r || r.client !== client) return bad("invalid_grant");
    if (r.used && now - r.used > GRACE_MS) { await drop(env, r.grp); return bad("invalid_grant"); }
    await env.DB.prepare("UPDATE oauth SET used = ? WHERE h = ? AND used = 0").bind(now, h).run();
    return issue(env, { grp: r.grp, client, pw });
  }
  return bad("unsupported_grant_type");
}

/* ---------- 입구 ---------- */
const sameResource = (r, url) => String(r).replace(/\/+$/, "") === url.origin + "/mcp";

function askError(q, url) {
  if (!CALLBACKS.includes(q.redirect_uri)) return "클로드가 아닌 곳으로 보내려는 요청이라 막았어요.";
  if (q.response_type !== "code" || !q.client_id || q.client_id.length > 300 || q.code_challenge_method !== "S256" || !/^[\w-]{43}$/.test(q.code_challenge) || (q.resource && !sameResource(q.resource, url))) return "연결 요청이 올바르지 않아요. 클로드에서 다시 연결해 주세요.";
  return "";
}
const FIELDS = ["response_type", "client_id", "redirect_uri", "state", "code_challenge", "code_challenge_method", "resource"];

async function authorize(request, env, url, ui) {
  const post = request.method === "POST";
  let src = url.searchParams; if (post) { try { src = new URLSearchParams(await request.text()); } catch { src = new URLSearchParams(); } }
  const q = Object.fromEntries(FIELDS.map(k => [k, src.get(k) || ""]));
  const show = (msg, status) => {
    const r = ui.page(`<p>클로드가 ORBITAL에 연결하려고 해요.<br>허락하면 기록·일정 추가, 주식 백업 읽기, 전화 걸기를 할 수 있어요.</p>
<form method="post" action="/oauth/authorize" autocomplete="on">${FIELDS.map(k => `<input type="hidden" name="${k}" value="${ui.esc(q[k])}">`).join("")}
  <input type="text" name="username" value="orbital" autocomplete="username" hidden>
  <input type="password" name="password" placeholder="ORBITAL 비밀번호" autocomplete="current-password" autofocus required>
  <button type="submit">연결 허락</button>${msg ? `<p class="err">${msg}</p>` : ""}</form>
<p class="sub">내가 방금 클로드에서 연결을 누른 게 아니라면 창을 닫으세요.<br>돌아갈 곳: ${ui.esc(new URL(q.redirect_uri).host)}</p>`, status);
    return guard(r);
  };
  const err = askError(q, url); if (err) return guard(ui.page(`<p class="err">${err}</p>`, 400));
  if (!post) return show("", 200);
  if (!(await tryAllowed(request, env))) return show(TRY_MSG, 429);
  if (!(await ui.sameText(src.get("password") || "", env.APP_PASSWORD))) { await new Promise(r => setTimeout(r, 1200)); return show("비밀번호가 맞지 않습니다.", 401); }
  await tryPassed(request, env);
  const code = random();
  await put(env, "code", code, { grp: crypto.randomUUID(), client: q.client_id, pw: await pwMark(env) }, CODE_MS, { redirect: q.redirect_uri, chal: q.code_challenge });
  const to = new URL(q.redirect_uri); to.searchParams.set("code", code); if (q.state) to.searchParams.set("state", q.state);
  return new Response(null, { status: 303, headers: { Location: to.href, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
/* 다른 사이트가 이 화면을 몰래 끼워 넣지 못하게 */
function guard(r) { r.headers.set("X-Frame-Options", "DENY"); r.headers.set("Content-Security-Policy", "frame-ancestors 'none'"); r.headers.set("Referrer-Policy", "no-referrer"); return r; }

async function register(request) {
  let b = null; try { b = await request.json(); } catch {}
  const uris = b && Array.isArray(b.redirect_uris) ? b.redirect_uris : [];
  if (!uris.length || !uris.every(u => CALLBACKS.includes(u))) return bad("invalid_redirect_uri");
  return json({ client_id: "claude-" + crypto.randomUUID(), client_id_issued_at: Math.floor(Date.now() / 1000), redirect_uris: uris, token_endpoint_auth_method: "none", grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], client_name: "Claude" }, 201);
}

/* 이 파일이 맡는 주소면 답을, 아니면 null 을 돌려준다. ui = { page, esc, sameText } */
export async function handleOauth(request, env, url, ui) {
  const p = url.pathname, o = url.origin, get = request.method === "GET", post = request.method === "POST";
  if (get && /^\/\.well-known\/oauth-protected-resource(\/mcp)?$/.test(p)) return json({ resource: o + "/mcp", authorization_servers: [o], bearer_methods_supported: ["header"], resource_name: "ORBITAL" });
  if (get && p === "/.well-known/oauth-authorization-server") return json({ issuer: o, authorization_endpoint: o + "/oauth/authorize", token_endpoint: o + "/oauth/token", registration_endpoint: o + "/oauth/register",
    response_types_supported: ["code"], grant_types_supported: ["authorization_code", "refresh_token"], code_challenge_methods_supported: ["S256"], token_endpoint_auth_methods_supported: ["none"] });
  if (!p.startsWith("/oauth/") && !p.startsWith("/.well-known/")) return null;
  if (post && p === "/oauth/register") return register(request);
  if (!env.DB) return json({ error: "server_error" }, 500);
  await tables(env);
  if ((get || post) && p === "/oauth/authorize") return authorize(request, env, url, ui);
  if (post && p === "/oauth/token") return token(request, env, url);
  return json({ error: "not found" }, 404);
}

function json(o, status = 200, more = {}) { return new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...more } }); }
function bad(error) { return json({ error }, 400); }
