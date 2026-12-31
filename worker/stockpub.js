// 종목선별(단타·장타)의 시세 받기 (cf-77). 네이버 대신 공공데이터포털의 금융위원회 주식시세·지수시세를 쓴다
// - 그날 종가는 다음 영업일 오후에 나온다. 그래서 저녁마다 「아직 안 돌린 거래일」을 그날의 시세로 돌린다 (사고파는 날과 값은 그대로 그 거래일의 것)
// - 원자료는 수정주가가 아니다: 기준가(종가 − 전일 대비)가 전날 종가와 다르면 분할·증자로 보고 앞의 값을 그 비율로 고친다
// - 공시 제목은 비밀값 OPENDART_KEY 가 있으면 금융감독원 OpenDART, 없으면 예전처럼 네이버. 국채 금리는 한국은행 ECOS
import { api, ymd, iso, addDay, IXP, STP } from "./evt.js";
import { CORP } from "./corp.js";

const N = x => { const v = Number(String(x ?? "").trim()); return isFinite(v) ? v : 0; }, r2 = x => Math.round(x * 100) / 100, PAGE = 1000;
const MKT = { KOSPI: "P", KOSDAQ: "Q" };
/* 한 줄 → 쓰기 쉬운 꼴. b = 기준가. 그날 거래가 없으면 시가·고가·저가는 0으로 온다 */
export const row = x => ({ d: iso(x.basDt), c: String(x.srtnCd).trim().slice(-6), nm: String(x.itmsNm || "").trim(), mk: MKT[String(x.mrktCtg).trim()] || "", p: N(x.clpr), o: N(x.mkp) || null, hi: N(x.hipr) || null, lo: N(x.lopr) || null,
  v: N(x.trqu), val: N(x.trPrc) / 1e8, cap: N(x.mrktTotAmt) / 1e8, r: N(x.fltRt), b: N(x.clpr) - N(x.vs) });
/* 바깥 요청 (한 바퀴 예산 안에서). 포털이 연결을 자주 끊어서 끊기면 두 번까지 다시 묻는다. 열쇠·횟수 문제는 다시 묻지 않음 */
async function ask(env, ctx, path, p) {
  for (let k = 0; ; k++) {
    if (ctx.used >= ctx.max) throw new Error("budget"); ctx.used++;
    try { return await api(env, { n: 0 }, path, p); } catch (e) { if (k >= 2 || /인증키|활용신청|횟수/.test(e.message)) throw e; await new Promise(r => setTimeout(r, env.WAIT ?? 700 * (k + 1))); }
  }
}

/* 코스피 지수가 있는 날 = 거래일. from(포함)~to(포함) → [[날, 시가, 종가]] 오래된 날부터 */
export async function pubDays(env, ctx, from, to, n = 100) {
  return (await ask(env, ctx, IXP, { idxNm: "코스피", beginBasDt: ymd(from), endBasDt: ymd(addDay(to, 1)), numOfRows: String(n) })).filter(x => String(x.idxNm).trim() === "코스피").map(x => [iso(x.basDt), N(x.mkp), N(x.clpr)]).filter(x => x[2] > 0 && x[0] >= from && x[0] <= to).sort((a, b) => (a[0] < b[0] ? -1 : 1));
}
/* 하루치 코스피·코스닥 전 종목 (요청 3~4번). 아직 안 나온 날은 빈 목록, 중간에 빠진 쪽이 있으면 오류 */
export async function pubAll(env, ctx, d) {
  const page = n => ask(env, ctx, STP, { basDt: ymd(d), numOfRows: String(PAGE), pageNo: String(n) }), L = await Promise.all([1, 2, 3].map(page));
  while (L[L.length - 1].length === PAGE && L.length < 6) L.push(await page(L.length + 1));
  if (!L.some(a => a.length)) return [];
  const full = L.flat(), m = new Map(full.map(x => [String(x.srtnCd).trim(), x])); let end = L.findIndex(a => a.length < PAGE);
  if (m.size < 2000 || (end >= 0 && L.slice(end + 1).some(a => a.length))) throw new Error("공식 시세가 덜 왔어요 (" + m.size + "종목)");
  return [...m.values()].map(row).filter(x => x.d === d && x.mk && x.p > 0);
}
/* 앞의 값을 지금 기준으로: L 오래된 날부터 [{ p, b, o, hi, lo, v }] */
export function adjust(L) {
  let f = 1; const out = new Array(L.length);
  for (let i = L.length - 1; i >= 0; i--) {
    const x = L[i], a = z => (z ? (f === 1 ? z : r2(z * f)) : null); out[i] = { d: x.d, o: a(x.o), hi: a(x.hi) || a(x.p), lo: a(x.lo) || a(x.p), c: a(x.p), v: f === 1 ? x.v : Math.round(x.v / f) };
    const q = L[i - 1]; if (q && x.b > 0 && q.p > 0 && x.b !== q.p) f *= x.b / q.p;
  }
  return out;
}
/* 종목 하나의 최근 n거래일(또는 from부터), to(포함)까지 */
export async function pubRows(env, ctx, code, to, n, from) {
  const a = await ask(env, ctx, STP, { likeSrtnCd: code, beginBasDt: ymd(from || addDay(to, -Math.ceil(n * 1.5) - 14)), endBasDt: ymd(addDay(to, 1)), numOfRows: "500" });
  const L = adjust(a.map(row).filter(x => x.c === code && x.p > 0 && x.d <= to).sort((x, y) => (x.d < y.d ? -1 : 1))); return from ? L : L.slice(-n);
}

/* ---------- 1년 시세 요약을 하루치씩 거꾸로 훑어 만들기 (stockrb.js 의 yrPack 과 같은 값) ----------
   종목마다 q = [다음(더 옛) 날의 수정 종가, 지난 날 수, 50~199일 전의 최고, 200·205·…·240일 전 9개, 200~239일 전 5일씩의 최고 8개] */
export const YR = 245;
export function yrAdd(R, L) {
  for (const x of L) {
    const q = (R[x.c] = R[x.c] || [null, 0, 0, ...Array(17).fill(null)]), a = q[0] == null ? x.p : q[0], n = q[1]++;
    if (n >= 50 && n < 200) q[2] = Math.max(q[2], a);
    if (n >= 200 && n <= 240 && n % 5 === 0) q[3 + (n - 200) / 5] = a;
    if (n >= 200 && n < 240) { const i = 12 + Math.floor((n - 200) / 5); q[i] = Math.max(q[i] || 0, a); }
    q[0] = x.b > 0 ? (x.b === x.p ? a : r2(x.b * (a / x.p) * 1e4) / 1e4) : a;
  }
}
export const yrOut = R => Object.fromEntries(Object.entries(R).filter(([, q]) => q[1] >= 120).map(([c, q]) => [c, q.slice(2)]));

/* ---------- 공시 제목 ---------- */
export const hasDart = env => !!String(env.OPENDART_KEY || "").trim();
/* from~to 의 공시 [{ title, datetime }]. 회사 번호를 모르는 새 종목은 빈 목록 */
export async function dart(env, ctx, code, from, to) {
  const corp = CORP.get(code); if (!corp) return []; const out = [];
  for (let p = 1; p <= 3; p++) {
    if (ctx.used >= ctx.max) throw new Error("budget"); ctx.used++;
    const r = await fetch((env.DART_API || "https://opendart.fss.or.kr/api/") + "list.json?" + new URLSearchParams({ crtfc_key: String(env.OPENDART_KEY).trim(), corp_code: corp, bgn_de: ymd(from), end_de: ymd(to), page_no: String(p), page_count: "100" }), { signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error("공시 " + r.status); const o = await r.json(); if (o.status === "013") break; if (o.status !== "000") throw new Error("공시 응답 " + o.status);
    for (const x of o.list || []) out.push({ title: String(x.report_nm || "").trim(), datetime: iso(x.rcept_dt) });
    if (p >= Number(o.total_page || 1)) break;
  }
  return out;
}
/* ---------- 국채 10년 금리(%): 그날까지의 마지막 값 ---------- */
export async function bond10(env, ctx, d) {
  if (ctx.used >= ctx.max) throw new Error("budget"); ctx.used++;
  const r = await fetch((env.ECOS_API || "https://ecos.bok.or.kr/api/") + "StatisticSearch/sample/json/kr/1/10/817Y002/D/" + ymd(addDay(d, -11)) + "/" + ymd(d) + "/010210000", { signal: AbortSignal.timeout(12000) });
  const o = await r.json(), L = ((o.StatisticSearch || {}).row || []).filter(x => iso(x.TIME) <= d).sort((a, b) => (a.TIME < b.TIME ? -1 : 1)), v = L.length ? N(L[L.length - 1].DATA_VALUE) : 0;
  return v > 0 && v < 20 ? v : null;
}
