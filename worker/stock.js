// ORBITAL 종목선별 · 조건식 대결 (v3.261)
// 내 조건식 vs AI 조건식을 같은 종목 범위(코스피 시총 상위 200 + 코스닥 상위 100, ETF·우선주·스팩·리츠 제외)에 매일 돌리고,
// 「다음 날 시가에 사서 5거래일째 종가에 판다, 비용 0.3% 뺌」 규칙으로 채점한다. 같은 기간 코스피와도 비교.
// - 시세: 네이버 증권 모바일 API (순위 목록 3번 + 지수 1번 + 종목별 하루 시세). 한 번 돌 때 바깥 요청은 40번 이하.
// - 장 마감 뒤(한국 16:00~17:50, 10분마다 cron) 여러 번 나눠 돌며 시세를 모으고, 다 모이면 그날 조건식을 돌린다.
// - KV BACKUP: "stk:h"(시세 기록) · "stk:s"(대결 상태). 화면은 GET /api/stock 으로 상태만 받는다.
import { plainAsk } from "./ai.js";

export const STOCK_CRON = "*/10 7-8 * * *";
const NAVER = "https://m.stock.naver.com/api";
const BUDGET = 40, ROWS = 60, HOLD = 5, COST = 0.003, CAP_DAY = 10, GOAL = 50;
const UA = { "User-Agent": "Mozilla/5.0", Accept: "application/json" };

/* ---------- 시간 ---------- */
function kst() { const d = new Date(Date.now() + 9 * 3600e3); return { date: d.toISOString().slice(0, 10), hm: d.getUTCHours() * 60 + d.getUTCMinutes(), dow: d.getUTCDay() }; }
const num = s => { const n = Number(String(s == null ? "" : s).replace(/,/g, "")); return isFinite(n) ? n : null; };

/* ---------- 조건 (조건식 = 가설 한 줄 + 조건 1~6개) ---------- */
const OPS = { ">": (a, b) => a > b, "<": (a, b) => a < b, ">=": (a, b) => a >= b, "<=": (a, b) => a <= b };
const opOf = o => (OPS[o] ? o : ">=");
const cl = (x, lo, hi, d) => { const n = Number(x); return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const opK = o => ({ ">": "위", "<": "아래", ">=": "이상", "<=": "이하" }[o]);
export const PALETTE = [
  'ma: 종가가 N일 이동평균 위/아래 {"k":"ma","n":20,"op":">"}',
  'maX: A일선이 B일선 위/아래 {"k":"maX","a":5,"b":20,"op":">"}',
  'vr: 오늘 거래량이 직전 N일 평균의 X배 이상/이하 {"k":"vr","n":20,"x":1.5,"op":">="}',
  'vs: 최근 D일 안에 거래량이 그 전 N일 평균의 X배 이상 터진 날이 있음 {"k":"vs","d":10,"n":20,"x":3}',
  'nh: 종가가 N일 최고 종가의 P% 이상 {"k":"nh","n":60,"p":97}',
  'chg: N일 등락률(%)이 MIN~MAX 사이 (n=1이면 오늘) {"k":"chg","n":1,"min":-3,"max":8}',
  'val: 오늘 거래대금이 MIN억 이상 {"k":"val","min":50}',
  'cap: 시가총액이 MIN~MAX억 사이 {"k":"cap","min":3000,"max":100000}',
  'rsi: N일 RSI가 X 이상/이하 {"k":"rsi","n":14,"x":30,"op":"<="}',
  'px: 주가가 MIN~MAX원 사이 {"k":"px","min":1000,"max":200000}',
  'dn / up: 최근 N일 연속 하락 / 상승 {"k":"dn","n":3}',
];
function fixCond(c) {
  if (!c || typeof c !== "object") return null;
  const k = String(c.k || "");
  if (k === "ma") return { k, n: cl(c.n, 2, 60, 20), op: c.op === "<" ? "<" : ">" };
  if (k === "maX") { const a = cl(c.a, 2, 59, 5), b = cl(c.b, 3, 60, 20); return a < b ? { k, a, b, op: c.op === "<" ? "<" : ">" } : null; }
  if (k === "vr") return { k, n: cl(c.n, 3, 55, 20), x: cl(c.x, 0.1, 50, 1.5), op: opOf(c.op) };
  if (k === "vs") { const d = cl(c.d, 1, 20, 10), n = cl(c.n, 3, 40, 20); return { k, d, n: Math.min(n, ROWS - 1 - d), x: cl(c.x, 1.2, 50, 3) }; }
  if (k === "nh") return { k, n: cl(c.n, 5, 60, 60), p: cl(c.p, 50, 100, 97) };
  if (k === "chg") return { k, n: cl(c.n, 1, 55, 1), min: cl(c.min, -100, 1000, -100), max: cl(c.max, -100, 1000, 1000) };
  if (k === "val") return { k, min: cl(c.min, 0, 1e6, 30) };
  if (k === "cap") return { k, min: cl(c.min, 0, 1e8, 0), max: cl(c.max, 0, 1e8, 1e8) };
  if (k === "rsi") return { k, n: cl(c.n, 5, 30, 14), x: cl(c.x, 1, 99, 30), op: opOf(c.op) };
  if (k === "px") return { k, min: cl(c.min, 0, 1e8, 0), max: cl(c.max, 0, 1e8, 1e8) };
  if (k === "dn" || k === "up") return { k, n: cl(c.n, 2, 10, 3) };
  return null;
}
const won = x => (x >= 10000 ? Math.round(x / 1000) / 10 + "조" : Math.round(x).toLocaleString("ko-KR") + "억");
export function condLabel(c) {
  switch (c.k) {
    case "ma": return "종가가 " + c.n + "일선 " + opK(c.op);
    case "maX": return c.a + "일선이 " + c.b + "일선 " + opK(c.op);
    case "vr": return "거래량이 " + c.n + "일 평균의 " + c.x + "배 " + opK(c.op);
    case "vs": return "최근 " + c.d + "일 중 거래량 " + c.x + "배↑ 터진 날";
    case "nh": return "종가 ≥ " + c.n + "일 최고가의 " + c.p + "%";
    case "chg": return (c.n === 1 ? "오늘" : c.n + "일") + " 등락 " + (c.min > -100 ? c.min + "%" : "") + "~" + (c.max < 1000 ? c.max + "%" : "");
    case "val": return "거래대금 " + won(c.min) + "↑";
    case "cap": return "시총 " + (c.min ? won(c.min) : "") + "~" + (c.max < 1e8 ? won(c.max) : "");
    case "rsi": return "RSI" + c.n + " " + c.x + " " + opK(c.op);
    case "px": return "주가 " + (c.min ? c.min.toLocaleString("ko-KR") : "") + "~" + (c.max < 1e8 ? c.max.toLocaleString("ko-KR") : "") + "원";
    case "dn": return c.n + "일 연속 하락";
    case "up": return c.n + "일 연속 상승";
  }
  return "?";
}
function fixSet(o) {
  if (!o || typeof o !== "object") return null;
  const conds = (Array.isArray(o.conds) ? o.conds : []).map(fixCond).filter(Boolean).slice(0, 6);
  if (!conds.length) return null;
  return { nm: String(o.nm || "조건식").slice(0, 30), hyp: String(o.hyp || "").slice(0, 120), conds, miss: (Array.isArray(o.miss) ? o.miss : []).map(x => String(x).slice(0, 80)).slice(0, 5), txt: String(o.txt || "").slice(0, 600) };
}
const labeled = s => s && Object.assign({}, s, { labs: s.conds.map(condLabel) });

/* ---------- 계산 ---------- */
const avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const sma = (c, n) => avg(c.slice(-n));
function rsi(c, n) {
  let g = 0, l = 0; const s = c.slice(-(n + 1));
  for (let i = 1; i < s.length; i++) { const d = s[i] - s[i - 1]; if (d > 0) g += d; else l -= d; }
  return l === 0 ? 100 : 100 - 100 / (1 + g / l);
}
function test(cd, c, v, sn) {
  const L = c.length, last = c[L - 1];
  switch (cd.k) {
    case "ma": return L >= cd.n && OPS[cd.op](last, sma(c, cd.n));
    case "maX": return L >= cd.b && OPS[cd.op](sma(c, cd.a), sma(c, cd.b));
    case "vr": { if (L < cd.n + 1) return false; const a = avg(v.slice(-cd.n - 1, -1)); return a > 0 && OPS[cd.op](v[L - 1] / a, cd.x); }
    case "vs": { for (let i = L - cd.d; i < L; i++) { if (i - cd.n < 0) continue; const a = avg(v.slice(i - cd.n, i)); if (a > 0 && v[i] >= cd.x * a) return true; } return false; }
    case "nh": return L >= cd.n && last >= (cd.p / 100) * Math.max(...c.slice(-cd.n));
    case "chg": { if (L < cd.n + 1) return false; const p = (last / c[L - 1 - cd.n] - 1) * 100; return p >= cd.min && p <= cd.max; }
    case "val": return sn.val >= cd.min;
    case "cap": return sn.cap >= cd.min && sn.cap <= cd.max;
    case "rsi": return L > cd.n && OPS[cd.op](rsi(c, cd.n), cd.x);
    case "px": return last >= cd.min && last <= cd.max;
    case "dn": case "up": { if (L < cd.n + 1) return false; for (let i = L - cd.n; i < L; i++) { if (cd.k === "dn" ? !(c[i] < c[i - 1]) : !(c[i] > c[i - 1])) return false; } return true; }
  }
  return false;
}

/* ---------- 저장 ---------- */
async function getJ(env, k, d) { try { const t = await env.BACKUP.get(k); return t ? JSON.parse(t) : d; } catch { return d; } }
const putJ = (env, k, v) => env.BACKUP.put(k, JSON.stringify(v));
const blankH = () => ({ u: [], uAt: "", s: {}, r: {}, idx: {}, listed: "" });
const blankS = () => ({ me: null, ai: null, m: null, past: [], ev: "", prog: null, rv: null, log: [] });

/* ---------- 네이버 시세 ---------- */
async function nget(ctx, url) {
  if (ctx.used >= BUDGET) throw new Error("budget");
  ctx.used++;
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error("naver " + r.status);
  return r.json();
}
const BAD = /스팩|리츠|우$|우B$|우C$|\(전환\)/;
async function loadList(ctx) {
  const out = [];
  for (const [mk, pg] of [["KOSPI", 1], ["KOSPI", 2], ["KOSDAQ", 1]]) {
    const o = await nget(ctx, NAVER + "/stocks/marketValue/" + mk + "?page=" + pg + "&pageSize=100");
    for (const s of (o && o.stocks) || []) {
      if (s.stockEndType !== "stock" || BAD.test(s.stockName || "")) continue;
      if (s.tradeStopType && s.tradeStopType.name && s.tradeStopType.name !== "TRADING") continue;
      out.push({ c: s.itemCode, n: s.stockName, m: mk === "KOSPI" ? "P" : "Q", d: String(s.localTradedAt || "").slice(0, 10),
        close: num(s.closePrice), vol: num(s.accumulatedTradingVolume), val: (num(s.accumulatedTradingValue) || 0) / 100, cap: num(s.marketValue) || 0, chg: num(s.fluctuationsRatio) });
    }
  }
  return out;
}
async function rowsOf(ctx, code, n) {
  const a = await nget(ctx, NAVER + "/stock/" + code + "/price?pageSize=" + (n || ROWS) + "&page=1");
  return (Array.isArray(a) ? a : []).map(x => ({ d: String(x.localTradedAt || "").slice(0, 10), o: num(x.openPrice), c: num(x.closePrice), v: num(x.accumulatedTradingVolume) || 0 }))
    .filter(x => x.d && x.c).sort((a, b) => (a.d < b.d ? -1 : 1));
}

/* 거래일 달력 = 코스피 지수에 값이 있는 날 */
const tdays = H => Object.keys(H.idx).sort();
function nthDay(H, from, k) { const t = tdays(H), i = t.indexOf(from); return i >= 0 && t[i + k - 1] ? t[i + k - 1] : null; }

/* ---------- 한 번 돌기 ---------- */
export async function stockStep(env, manual) {
  if (!env.BACKUP) return { err: "KV 없음" };
  const now = kst(), ctx = { used: 0 }, H = await getJ(env, "stk:h", blankH()), S = Object.assign(blankS(), await getJ(env, "stk:s", {}));
  const closed = now.hm >= 15 * 60 + 45, wk = now.dow >= 1 && now.dow <= 5;
  const note = t => { S.log.unshift(now.date + " " + String(Math.floor(now.hm / 60)).padStart(2, "0") + ":" + String(now.hm % 60).padStart(2, "0") + " " + t); S.log = S.log.slice(0, 12); };
  let msg = "";
  try {
    /* ① 오늘 순위 목록 + 지수 (하루 한 번, 장 마감 뒤) */
    if ((wk && closed && H.listed !== now.date) || !H.u.length) {
      const L = await loadList(ctx);
      const ix = await nget(ctx, NAVER + "/index/KOSPI/price?pageSize=20&page=1");
      for (const x of Array.isArray(ix) ? ix : []) { const d = String(x.localTradedAt || "").slice(0, 10); if (d && (d < now.date || closed)) H.idx[d] = [num(x.openPrice), num(x.closePrice)]; }
      for (const k of Object.keys(H.idx).sort().slice(0, -200)) delete H.idx[k];
      H.u = L.map(x => [x.c, x.n, x.m]); H.uAt = now.date;
      const open = L.length && L[0].d === now.date;
      const pd = Object.keys(H.idx).filter(d => d < now.date).sort().pop() || "";
      if (closed && wk) {
        H.listed = now.date;
        if (open) {
          H.s = {};
          for (const x of L) {
            H.s[x.c] = { val: x.val, cap: x.cap };
            const r = H.r[x.c];
            if (r && r.length && r[r.length - 1][0] === pd) { r.push([now.date, x.close, x.vol]); if (r.length > ROWS + 5) r.splice(0, r.length - ROWS - 5); }
          }
          msg += "오늘 시세 " + L.length + "종목 · ";
        } else msg += "오늘은 장이 쉬는 날 · ";
      }
    }
    const today = H.listed === now.date && H.idx[now.date] ? now.date : null;   // 오늘 장이 열렸고 마감 시세를 받았으면

    /* ② 대결 거래: 산 값(다음 날 시가) · 판 값(5거래일째 종가) */
    const m = S.m;
    if (m) {
      for (const t of m.tr) {
        if (t.st === "closed" || ctx.used >= BUDGET) continue;
        const need = t.st === "wait" ? tdays(H).find(d => d > t.sd) : t.xd || nthDay(H, t.ed, HOLD);
        if (!need || (need === now.date && !closed)) continue;
        const rows = await rowsOf(ctx, t.c, 20);
        if (t.st === "wait") { const e = rows.find(x => x.d > t.sd && x.o); if (!e) continue; t.ed = e.d; t.ep = e.o; t.st = "open"; }
        const xd = nthDay(H, t.ed, HOLD); t.xd = xd || "";
        const lastRow = rows[rows.length - 1];
        if (xd && lastRow && lastRow.d >= xd && (xd < now.date || closed)) {
          const x = rows.filter(r => r.d <= xd).pop(); if (!x) continue;
          t.xp = x.c; t.r = Math.round((x.c / t.ep - 1 - COST) * 10000) / 100;
          const i0 = H.idx[t.ed], i1 = H.idx[xd]; t.ir = i0 && i1 && i0[0] ? Math.round((i1[1] / i0[0] - 1) * 10000) / 100 : null;
          t.st = "closed";
        } else if (lastRow) t.now = Math.round((lastRow.c / t.ep - 1) * 10000) / 100;
      }
    }

    /* ③ 시세 기록이 모자라거나 끊긴 종목 채우기 (처음엔 300종목이라 여러 번에 나눠서) */
    const prevDay = (() => { const t = tdays(H).filter(d => d < now.date); return t[t.length - 1] || ""; })();
    const want = H.u.map(u => u[0]).filter(c => { const r = H.r[c]; if (!r || r.length < ROWS) return true; const ld = r[r.length - 1][0]; return today ? ld < today : ld < prevDay; });
    for (const c of want) {
      if (ctx.used >= BUDGET) break;
      const rows = (await rowsOf(ctx, c, ROWS)).filter(x => x.d < now.date || (closed && today));
      if (rows.length) H.r[c] = rows.map(x => [x.d, x.c, x.v]);
    }
    const inU = new Set(H.u.map(u => u[0]));
    for (const c of Object.keys(H.r)) if (!inU.has(c) && !(m && m.tr.some(t => t.c === c && t.st !== "closed"))) delete H.r[c];
    const ready = H.u.filter(u => { const r = H.r[u[0]]; return r && r.length >= ROWS - 5 && (!today || r[r.length - 1][0] === today); }).length;
    S.prog = { ready, total: H.u.length, at: now.date };

    /* ④ 대결 시작 (두 조건식이 다 있으면) */
    if (!S.m && S.me && S.ai) { S.m = { id: Date.now().toString(36), start: now.date, me: S.me, ai: S.ai, tr: [], hit: null, full: false, done: false }; S.me = S.ai = null; note("새 판 시작"); }

    /* ⑤ 오늘 조건식 돌리기 (시세가 거의 다 모였을 때, 하루 한 번) */
    const M = S.m;
    if (M && !M.done && today && S.ev !== today && ready >= H.u.length * 0.95) {
      const hit = { d: today, me: [], ai: [], meN: 0, aiN: 0 };
      const busy = w => new Set(M.tr.filter(t => t.w === w && t.st !== "closed").map(t => t.c));
      for (const w of ["me", "ai"]) {
        const set = M[w], bz = busy(w), got = [];
        for (const [c, n] of H.u) {
          const r = H.r[c]; if (!r || r[r.length - 1][0] !== today) continue;
          const cs = r.map(x => x[1]), vs = r.map(x => x[2]), sn = H.s[c] || { val: 0, cap: 0 };
          if (set.conds.every(cd => test(cd, cs, vs, sn))) got.push([c, n, sn.val]);
        }
        got.sort((a, b) => b[2] - a[2]);
        hit[w + "N"] = got.length; hit[w] = got.slice(0, CAP_DAY).map(x => [x[0], x[1]]);
        if (!M.full) for (const [c, n] of hit[w]) if (!bz.has(c)) M.tr.push({ w, c, n, sd: today, st: "wait" });
      }
      M.hit = hit; S.ev = today;
      note("조건식 돌림 · 나 " + hit.meN + "종목, AI " + hit.aiN + "종목");
    }
    if (M) {
      const done = M.tr.filter(t => t.st === "closed").length;
      if (done >= GOAL) M.full = true;
      if (M.full && !M.tr.some(t => t.st !== "closed")) M.done = true;
    }
    msg += "요청 " + ctx.used + "번 · 시세 " + ready + "/" + H.u.length;
  } catch (e) {
    msg += "멈춤: " + String((e && e.message) || e).slice(0, 80);
    if (!/budget/.test(msg)) note(msg);
  }
  await putJ(env, "stk:h", H);
  await putJ(env, "stk:s", S);
  return { ok: true, msg, manual: !!manual };
}

export async function stockCron(env) { try { await stockStep(env, false); } catch {} }

/* ---------- 화면에 줄 상태 ---------- */
function score(M) {
  const side = w => { const c = M.tr.filter(t => t.w === w && t.st === "closed"), ir = c.filter(t => t.ir != null);
    return { n: c.length, win: c.filter(t => t.r > 0).length, avg: c.length ? Math.round(avg(c.map(t => t.r)) * 100) / 100 : null, idx: ir.length ? Math.round(avg(ir.map(t => t.ir)) * 100) / 100 : null,
      open: M.tr.filter(t => t.w === w && t.st !== "closed").length }; };
  return { me: side("me"), ai: side("ai") };
}
function view(S) {
  const M = S.m && Object.assign({}, S.m, { me: labeled(S.m.me), ai: labeled(S.m.ai) });
  if (M) { M.sc = score(S.m); M.tr = S.m.tr.slice(-80); }
  return { me: labeled(S.me), ai: labeled(S.ai), m: M, past: S.past.slice(0, 10), prog: S.prog, rv: S.rv, log: S.log.slice(0, 6), ev: S.ev, rules: { hold: HOLD, cost: COST * 100, goal: GOAL, cap: CAP_DAY, uni: "코스피 시총 상위 200 + 코스닥 상위 100 (ETF·우선주·스팩·리츠 제외)" } };
}

/* ---------- AI ---------- */
function jsonOut(t) { const s = String(t || ""), a = s.indexOf("{"), b = s.lastIndexOf("}"); if (a < 0 || b <= a) return null; try { return JSON.parse(s.slice(a, b + 1)); } catch { return null; } }
const PAL = "쓸 수 있는 조건(이것만):\n- " + PALETTE.join("\n- ");
async function parseMine(env, text) {
  const q = "다음은 한국 주식 종목을 고르는 사람의 조건식이에요. 아래 조건 목록만 써서 JSON으로 옮겨 주세요. 목록으로 못 옮기는 조건은 miss에 한국어로 짧게 적고 빼세요. 숫자는 사람이 쓴 값을 그대로, 안 쓴 값은 흔한 값으로.\n"
    + PAL + "\n\n조건식:\n" + String(text).slice(0, 600)
    + '\n\n출력은 JSON 하나만: {"nm":"짧은 이름(15자 이내)","hyp":"이 조건식이 기대는 가설 한 문장","conds":[...],"miss":["..."]}';
  const r = await plainAsk(env, q);
  if (r.err) return { err: r.err };
  const s = fixSet(Object.assign(jsonOut(r.text) || {}, { txt: text }));
  return s ? { ok: true, cs: labeled(s) } : { err: "조건식을 읽지 못했어요. 조금 더 구체적으로 적어 주세요." };
}
async function makeAi(env, mine) {
  const q = "한국 주식(코스피 시총 상위 200, 코스닥 상위 100)에서 '다음 날 시가에 사서 5거래일째 종가에 판다'는 규칙으로 코스피보다 나은 성과를 노리는 조건식을 하나 만들어 주세요.\n"
    + "규칙: 가설 한 문장 + 조건 3~5개. 하루 결과가 대략 3~15종목이 되도록. 거래대금 조건(val)을 꼭 넣고 30억 이상. 사람이 읽고 이해할 수 있는 단순한 조건만.\n"
    + (mine ? "상대(사람)의 조건식과는 다른 가설로 겨뤄야 해요. 상대: " + mine.nm + " — " + mine.hyp + " / " + mine.conds.map(condLabel).join(", ") + "\n" : "")
    + PAL + '\n\n출력은 JSON 하나만: {"nm":"짧은 이름(15자 이내)","hyp":"가설 한 문장","conds":[...]}';
  const r = await plainAsk(env, q);
  if (r.err) return { err: r.err };
  const s = fixSet(jsonOut(r.text));
  return s ? { ok: true, cs: labeled(s) } : { err: "AI 조건식을 만들지 못했어요. 다시 눌러 주세요." };
}
async function review(env, S) {
  const M = S.m; if (!M) return { err: "진행 중인 판이 없어요" };
  const sc = score(M), c = M.tr.filter(t => t.st === "closed");
  if (c.length < 3) return { err: "끝난 거래가 3건 이상 쌓이면 복기할 수 있어요" };
  const line = w => (w === "me" ? "사람" : "AI") + " 조건식 「" + M[w].nm + "」(가설: " + M[w].hyp + "; 조건: " + M[w].conds.map(condLabel).join(", ") + ") — " + sc[w].n + "건, 수익 " + sc[w].win + "건, 평균 " + sc[w].avg + "%, 같은 기간 코스피 평균 " + sc[w].idx + "%";
  const q = "주식 조건식 대결의 중간 성적이에요. 사람이 배울 수 있게 한국어 3문장 이내로 복기해 주세요. 운일 가능성(건수가 적음)도 솔직히 말하고, 마지막 문장은 사람 조건식에 붙일 만한 개선 조건 하나를 제안하되 '다음 판(v2) 후보'라고 표시하세요. 숫자는 아래 값만 쓰세요.\n"
    + line("me") + "\n" + line("ai") + "\n거래(최근 30건): " + c.slice(-30).map(t => (t.w === "me" ? "나" : "AI") + " " + t.n + " " + t.r + "% (지수 " + t.ir + "%)").join(", ");
  const r = await plainAsk(env, q);
  if (r.err) return { err: r.err };
  S.rv = { at: new Date().toISOString(), text: String(r.text).trim().slice(0, 700), n: c.length };
  return { ok: true };
}

/* ---------- /api/stock ---------- */
export async function handleStock(request, env, url) {
  if (!env.BACKUP) return { ok: false, error: "KV 없음" };
  const p = url.pathname.replace(/^\/api\/stock\/?/, "");
  if (request.method === "GET") return { ok: true, st: view(Object.assign(blankS(), await getJ(env, "stk:s", {}))) };
  let b = {}; try { b = await request.json(); } catch {}
  if (p === "run") { const r = await stockStep(env, true); return Object.assign(r, { st: view(Object.assign(blankS(), await getJ(env, "stk:s", {}))) }); }
  const S = Object.assign(blankS(), await getJ(env, "stk:s", {}));
  if (p === "parse") return parseMine(env, String(b.text || ""));
  if (p === "ai") return makeAi(env, S.m ? S.m.me : S.me);
  if (p === "set") {
    if (S.m && !S.m.done) return { ok: false, error: "판이 진행 중이라 조건식을 바꿀 수 없어요 (고치면 다음 판 v2)" };
    if (S.m && S.m.done) { S.past.unshift(summary(S.m)); S.m = null; }
    const who = b.who === "ai" ? "ai" : "me", s = fixSet(b.cs);
    if (!s) return { ok: false, error: "조건식이 비어 있어요" };
    S[who] = s;
    if (S.me && S.ai) { S.m = { id: Date.now().toString(36), start: kst().date, me: S.me, ai: S.ai, tr: [], hit: null, full: false, done: false }; S.me = S.ai = null; }
    await putJ(env, "stk:s", S);
    return { ok: true, st: view(S) };
  }
  if (p === "review") { const r = await review(env, S); if (r.ok) await putJ(env, "stk:s", S); return r.ok ? { ok: true, st: view(S) } : { ok: false, error: r.err }; }
  if (p === "end") {
    if (S.m) { S.past.unshift(summary(S.m, true)); S.past = S.past.slice(0, 20); S.m = null; S.rv = null; }
    await putJ(env, "stk:s", S);
    return { ok: true, st: view(S) };
  }
  return { ok: false, error: "not found" };
}
function summary(M, early) {
  const sc = score(M), a = sc.me.avg, b = sc.ai.avg;
  return { id: M.id, start: M.start, end: kst().date, me: M.me.nm, ai: M.ai.nm, sc, early: !!early, win: a == null || b == null ? "" : a > b ? "me" : b > a ? "ai" : "draw" };
}
