// ORBITAL 서버(Worker)
// - 비밀번호 잠금: 로그인한 기기만 앱 화면을 볼 수 있다.
//   비밀번호는 Cloudflare 비밀값 APP_PASSWORD 에만 있고, 저장소에는 없다.
//   APP_PASSWORD 를 바꾸면 모든 기기의 로그인이 풀린다.
// - /api/health 는 잠금 없이 상태만 알려 준다(데이터 없음).
// - /api/gas : 바로질문·사진 기록·유튜브 검색 (worker/ai.js, 예전 구글 스크립트와 같은 요청 형식)
//   findEvent : 행사 이름으로 날짜 찾기 (worker/event.js)
// - /api/backup : 백업 저장·불러오기, /api/backup/list · /api/backup/get?at= : 날짜별 사본 (worker/backup.js)
// - /api/sync : 실시간 동기화 (버전 번호 비교, worker/backup.js)
// - /mcp : 클로드 커넥터 입구(비밀번호로 승인한 연결만, worker/oauth.js), /api/inbox : 받은 기록함 (worker/inbox.js)
// - /phone/* : 「말로 전화」 앱 입구(로그인 대신 휴대폰 열쇠), 클로드가 부탁한 전화를 받아 감 (worker/call.js)
// - /api/stock/* : 종목선별 조건식 대결 (worker/stock.js, 장 마감 뒤 cron)
// - /api/pc : 사용자의 PC가 그날 종가를 보내는 곳 (worker/pc.js, 로그인 대신 전용 열쇠)
// - /api/evt/* : 이벤트별주가 — 이벤트 기록·확률·채점 (worker/evt.js), /api/evt/f 미래·후보·가상 매입 (worker/evtfut.js), /api/evt/p 인생 포트폴리오에서 온 것 (worker/evtpf.js), /api/evt/r 갈림길 (worker/evtrel.js)
// - /api/push/* : 웹 푸시 구독·시험 발송, scheduled() : 정해진 시각에 푸시 (worker/push.js, 시각은 wrangler.jsonc crons)
import { handleGas } from "./ai.js";
import { handleBackup, handleSync } from "./backup.js";
import { handlePush, pushCron } from "./push.js";
import { handleMcp, handleInbox } from "./inbox.js";
import { handleOauth, connectorOk, needLogin, tryAllowed, tryPassed, TRY_MSG } from "./oauth.js";
import { handlePhone } from "./call.js";
import { handlePc } from "./pc.js";
import { handleEvt, evtCron, evtHealth } from "./evt.js";
import { handleStock, stockCron, stockHealth, STOCK_CRON } from "./stock.js";

const WORKER_VERSION = "cf-77";
/* 지금 배포된 화면 버전 (v3.320): 잠금 안에 있는 index.html 에서 번호만 꺼내, 배포가 끝났는지 밖에서 확인할 수 있게 */
const appVersion = async (request, env) => { try { return ((await (await env.ASSETS.fetch(new URL("/", request.url))).text()).match(/\?v=(\d+\.\d+)/) || [])[1] || ""; } catch { return ""; } };
const COOKIE = "orb_s";
const SESSION_DAYS = 90;
const enc = new TextEncoder();

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/health") {
      return json({ ok: true, worker: WORKER_VERSION, lock: env.APP_PASSWORD ? "on" : "not-set",
        keys: { gemini: !!env.GEMINI_API_KEY, groq: !!(env.GROQ_API_KEY || env.GROQ_KEY), tavily: !!env.TAVILY_API_KEY, youtube: !!env.YOUTUBE_API_KEY }, backup: !!env.BACKUP, db: !!env.DB, evt: await evtHealth(env), stk: await stockHealth(env), app: await appVersion(request, env), time: new Date().toISOString() });
    }

    if (!env.APP_PASSWORD) {
      return page("잠금 비밀번호가 아직 등록되지 않았습니다.<br>Cloudflare → orbital → 설정 → 변수 및 비밀에서 <b>APP_PASSWORD</b>를 등록해 주세요.", 503);
    }

    if (path === "/login") {
      if (request.method === "POST") return login(request, env, url);
      return page(loginForm(url.searchParams.get("next"), ""));
    }
    if (path === "/logout") {
      return redirect("/login", `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
    }

    const oa = await handleOauth(request, env, url, { page, esc, sameText });
    if (oa) return oa;
    if (path === "/mcp" || path === "/mcp/") return (await connectorOk(request, env)) ? handleMcp(request, env) : needLogin(url);
    if (path.startsWith("/mcp/")) return json({ error: "not found" }, 404);   // 예전 열쇠 주소(cf-55 까지)는 닫음

    if (path.startsWith("/phone/")) return handlePhone(request, env, url, sameText);

    if (path === "/api/pc") { const r = await handlePc(request, env, sameText); return json(r.o, r.status); }   // PC가 그날 종가를 보내는 곳 (전용 열쇠)

    if (!(await validSession(request, env))) {
      if (path.startsWith("/api/")) return json({ ok: false, error: "login required" }, 401);
      const next = path + url.search;
      return redirect("/login" + (next !== "/" ? "?next=" + encodeURIComponent(next) : ""));
    }

    if (path === "/api/gas" && request.method === "POST") return json(await handleGas(request, env));
    if (path === "/api/sync" || path.startsWith("/api/sync/")) {
      const r = await handleSync(request, env, url);
      return r instanceof Response ? r : json(r);
    }
    if (path === "/api/backup" || path.startsWith("/api/backup/")) {
      const r = await handleBackup(request, env, url);
      return r instanceof Response ? r : json(r);
    }
    if (path === "/api/inbox" || path.startsWith("/api/inbox/")) return json(await handleInbox(request, env, url));
    if (path.startsWith("/api/push/")) return json(await handlePush(request, env, url));
    if (path === "/api/stock" || path.startsWith("/api/stock/")) return json(await handleStock(request, env, url));
    if (path === "/api/evt" || path.startsWith("/api/evt/")) return json(await handleEvt(request, env, url));
    if (path.startsWith("/api/")) return json({ ok: false, error: "not found" }, 404);

    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    out.headers.set("Cache-Control", "private, no-cache");
    return out;
  },
  async scheduled(event, env, ctx) {
    if (event.cron === STOCK_CRON) ctx.waitUntil(stockCron(env));   // 종목선별 대결 (저녁 5분마다)
    else { ctx.waitUntil(pushCron(env, event.cron, event.scheduledTime)); ctx.waitUntil(evtCron(env)); }   // evtCron: 이벤트별주가 (평일 13:30~ 시세, 뉴스 제목은 5분마다, 켜 두면 07:00 추리기)
  },
};

async function login(request, env, url) {
  let pw = "", next = "/";
  try {
    const form = await request.formData();
    pw = String(form.get("password") || "");
    next = String(form.get("next") || "/");
  } catch {}
  if (!next.startsWith("/") || next.startsWith("//")) next = "/";

  if (!(await tryAllowed(request, env))) return page(loginForm(next, TRY_MSG), 429);
  if (!(await sameText(pw, env.APP_PASSWORD))) {
    await new Promise(r => setTimeout(r, 1200)); // 연속 대입 늦추기
    return page(loginForm(next, "비밀번호가 맞지 않습니다."), 401);
  }
  await tryPassed(request, env);
  const exp = Date.now() + SESSION_DAYS * 86400000;
  const token = `${exp}.${await sign(String(exp), env.APP_PASSWORD)}`;
  return redirect(next, `${COOKIE}=${token}; Path=/; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`);
}

async function validSession(request, env) {
  const m = (request.headers.get("Cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return false;
  const [exp, sig] = m[1].split(".");
  if (!exp || !sig || !(Number(exp) > Date.now())) return false;
  return sameText(sig, await sign(exp, env.APP_PASSWORD));
}

async function sign(data, secret) {
  const key = await crypto.subtle.importKey("raw", enc.encode("orbital-session:" + secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
  return btoa(String.fromCharCode(...mac)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// 길이·내용과 상관없이 같은 시간에 비교
async function sameText(a, b) {
  const [ha, hb] = await Promise.all([a, b].map(s => crypto.subtle.digest("SHA-256", enc.encode(String(s)))));
  const x = new Uint8Array(ha), y = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}

function redirect(location, cookie) {
  const h = { Location: location, "Cache-Control": "no-store" };
  if (cookie) h["Set-Cookie"] = cookie;
  return new Response(null, { status: 303, headers: h });
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function loginForm(next, err) {
  return `<form method="post" action="/login" autocomplete="on">
  <input type="hidden" name="next" value="${esc(next || "/")}">
  <input type="text" name="username" value="orbital" autocomplete="username" hidden>
  <input type="password" name="password" placeholder="비밀번호" autocomplete="current-password" autofocus required>
  <button type="submit">열기</button>
  ${err ? `<p class="err">${err}</p>` : ""}
</form>`;
}

function page(inner, status = 200) {
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>ORBITAL</title>
<style>
  html,body{height:100%;margin:0}
  body{display:flex;align-items:center;justify-content:center;background:#0f1115;color:#e8e8ea;
       font-family:-apple-system,"Malgun Gothic","Apple SD Gothic Neo",sans-serif}
  .box{width:min(320px,86vw);text-align:center}
  h1{font-weight:300;letter-spacing:.35em;font-size:22px;margin:0 0 6px}
  .sub{color:#8b8f98;font-size:12px;margin-bottom:28px}
  input[type=password]{width:100%;box-sizing:border-box;padding:14px;border-radius:12px;border:1px solid #2a2e37;
       background:#171a21;color:#fff;font-size:16px;text-align:center;outline:none}
  input[type=password]:focus{border-color:#5b8def}
  button{width:100%;margin-top:12px;padding:13px;border:0;border-radius:12px;background:#5b8def;color:#fff;font-size:16px}
  .err{color:#ff7a7a;font-size:13px;margin-top:14px}
  p{line-height:1.6;font-size:14px}
</style></head><body><div class="box"><h1>ORBITAL</h1>
<div class="sub">시간은 흐르지 않는다. 추억으로 기억될 뿐</div>${inner}</div></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
