// 연구에서 나온 조건식 중 「확인 전」인 것 (v3.319). 첫 거래(2026-12-28) 전에 규칙을 잠금: 프로젝트 기준-135.md
// ① 밤 넘기기(단타, 시험 132): 걸린 날 종가에 사서 다음 날 시가에 팖
// ② 한방 1판 − 위험 30%(1년, 시험 134의 위험 점수): 잠긴 「한방 1판」과 같은 순서로 고르되 위험 상위 30%를 건너뜀
// ③ 반반 + 위험 신호에 팔기(1년, 시험 128·131): 잠긴 「반반」과 똑같이 사고, 달마다 첫 거래일에 위험 신호가 켜졌으면 다음 거래일 종가에 팖
import { rbFund, isFin, RB_AT } from "./rbfund.js";
import { assetDown, ceoOn } from "./rxfund.js";

const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const cut35 = x => Math.max(-0.35, Math.min(0.35, x)), r5 = x => Math.round(x * 1e5) / 1e5;
/* 값들의 백분위(0~1, 같은 값은 평균 순위). 없는 값은 null */
function pct(xs) {
  const ix = xs.map((x, i) => [x, i]).filter(p => p[0] != null && isFinite(p[0])).sort((a, b) => a[0] - b[0]), o = new Array(xs.length).fill(null), n = ix.length;
  for (let i = 0; i < n;) { let j = i; while (j < n && ix[j][0] === ix[i][0]) j++; for (let k = i; k < j; k++) o[ix[k][1]] = (i + 1 + j) / 2 / n; i = j; }
  return o;
}
const yAgo = d => { const x = new Date(Date.parse(d) - 365 * 864e5).toISOString(); return x.slice(2, 4) + x.slice(5, 7) + x.slice(8, 10); };

/* ---------- ① 밤 넘기기 ---------- */
/* 대상(20일 평균 거래대금 50억↑, 1,000원↑, 20일 모두 거래됨)이면 [오늘 등락, 거래대금 ÷ 어제까지 20일 평균, 20일 흔들림], 아니면 null */
export function ntRow(c, v, sn) {
  const L = c.length; if (L < 21 || sn[0] < 1000 || /리츠/.test(sn[4])) return null;
  for (let i = L - 20; i < L; i++) if (!(v[i] > 0)) return null;
  const val = i => (i === L - 1 ? sn[2] : (c[i] * v[i]) / 1e8), A = Array.from({ length: 21 }, (_, k) => val(L - 21 + k));
  if (mean(A.slice(1)) < 50) return null;
  const r = []; for (let i = L - 20; i < L; i++) r.push(Math.log1p(cut35(i === L - 1 && sn[6] != null ? sn[6] / 100 : c[i] / c[i - 1] - 1)));
  const m = mean(r), sd = Math.sqrt(r.reduce((a, x) => a + (x - m) * (x - m), 0) / 19);
  return [r5(Math.expm1(r[19])), r5(A[20] / mean(A.slice(0, 20))), r5(sd)];
}
/* 하룻밤 등락 = 시가 ÷ 전날 종가 − 1 (로그) */
export const night = (o, prev) => (o > 0 && prev > 0 ? r5(Math.log1p(cut35(o / prev - 1))) : 0);
/* N = { 종목: ntRow }, G = { 종목: [마지막 날, 최근 20밤] } → [종목, 이름, 최근 20밤의 합] 큰 순 10개 */
export function ntPick(N, G, snap) {
  const U = Object.keys(N).filter(c => snap[c] && G[c] && G[c][1] && G[c][1].length >= 20), on = U.map(c => G[c][1].slice(-20).reduce((a, x) => a + x, 0)), p = pct(on);
  return U.map((c, i) => ({ c, s: on[i], p: p[i], x: N[c] })).filter(o => o.p > 0.7 && o.x[0] >= 0.03 && o.x[0] <= 0.15 && o.x[1] > 1.5 && snap[o.c][2] >= 300 && o.x[2] < 0.05)
    .sort((a, b) => b.s - a.s).slice(0, 10).map(o => [o.c, snap[o.c][4], r5(o.s), null]);
}

/* ---------- ② 위험 점수: 시험 134의 식(크기·흔들림의 그날 순위 + 나쁜 신호 일곱 갈래의 개수)을 2022년까지 산 것으로 맞춘 계수 ---------- */
const B = [-5.27112, 2.64298, 0.53843, -1.94453, 1.06892, 0.67652, 0.46221], CUT = 0.7;
const Z = (m, v, n) => B[0] + B[1] * m + B[2] * v + B[3] * m * m + B[4] * v * v + B[5] * m * v + B[6] * n;
/* R = { 종목: rbRow } → 종목마다 { 위험 순위, 새 공시를 넣어 다시 셈하는 함수 } */
export function riskMap(R, snap, today) {
  const U = Object.keys(R).filter(c => R[c] && snap[c] && !isFin(c) && R[c][1] >= 3 && snap[c][2] > 0 && snap[c][3] > 0), cut = yAgo(today);
  const m = pct(U.map(c => snap[c][3])), v = pct(U.map(c => R[c][0])), hot = pct(U.map(c => R[c][1] / snap[c][3])), F = U.map(rbFund), pb = pct(U.map((c, i) => (F[i] && F[i].eq > 0 ? snap[c][3] / F[i].eq : null)));
  const M = new Map(), S = [];
  U.forEach((c, i) => {
    const f = F[i]; if (!f || f.eq == null) return;
    const base = (f.op != null && f.op < 0 ? 1 : 0) + (hot[i] > 0.9 ? 1 : 0) + (pb[i] > 0.9 ? 1 : 0) + (assetDown(c) ? 1 : 0), old = { iss: f.iss.some(d => d > cut), own: f.own > cut || ceoOn(c) > cut, dis: f.bad > cut };
    const at = x => Z(m[i], v[i], base + (old.iss || x.iss ? 1 : 0) + (old.own || x.own ? 1 : 0) + (old.dis || x.dis ? 1 : 0));
    M.set(c, at); S.push(at({}));
  });
  S.sort((a, b) => a - b); const lim = S.length ? S[Math.min(S.length - 1, Math.floor(S.length * CUT))] : -Infinity;
  return { n: S.length, risky: (c, x) => { const f = M.get(c); return !f || f(x || {}) >= lim; } };   // 점수를 못 내는 회사도 건너뜀
}
const FIX = /정정|철회|취소|자회사|종속회사/;
/* 표를 뽑은 날 뒤에 새로 나온 공시 (오늘 것은 다음 거래일부터) */
export function rxNews(L, today) {
  const o = {};
  for (const x of L) { const t = String(x.title || ""), d = String(x.datetime || "").slice(0, 10); if (d < RB_AT || d >= today || FIX.test(t)) continue;
    if (/(전환사채권|신주인수권부사채|교환사채).*발행결정|유상증자결정/.test(t)) o.iss = 1;
    if (/최대주주.*변경/.test(t) && !/담보|해제/.test(t) || /대표이사.*변경/.test(t) && !/예고/.test(t)) o.own = 1;
    if (/불성실공시법인.*지정/.test(t) && !/예고|미지정|매매거래/.test(t)) o.dis = 1; }
  return o;
}

/* ---------- ③ 위험 신호: 흔들림 + 시총 점수가 그날 대상의 위 20% (계수는 시험 131에서 잠근 것) ---------- */
export function sellRank(R, snap) {
  const U = Object.keys(R).filter(c => { const f = R[c] && snap[c] && !isFin(c) && rbFund(c); return f && f.eq != null && f.ni != null && f.rev != null && R[c][1] >= 10 && snap[c][0] >= 1000 && snap[c][3] > 0; });
  const v = pct(U.map(c => R[c][0])), m = pct(U.map(c => snap[c][3])), p = pct(U.map((c, i) => { const a = v[i] - 0.5, b = m[i] - 0.5; return -1.87492 + 2.10942 * a + 0.1953 * b + 0.22201 * (2 * a) ** 2; }));
  return new Map(U.map((c, i) => [c, p[i]]));
}
/* from(포함)~today(뺌) 사이에 나온 네 공시 */
export function sellNews(L, from, today) {
  for (const x of L) { const t = String(x.title || ""), d = String(x.datetime || "").slice(0, 10); if (d < from || d >= today || FIX.test(t)) continue;
    const k = /유상증자결정/.test(t) ? "유상증자" : /(전환사채권|신주인수권부사채|교환사채).*발행결정/.test(t) ? "전환사채" : /최대주주.*변경/.test(t) && !/담보|해제/.test(t) ? "최대주주 변경" : /무상증자결정/.test(t) ? "무상증자" : "";
    if (k) return k + " 공시 (" + d.slice(5).replace("-", "/") + ")"; }
  return "";
}

/* 화면 글: 규칙과, 늘 보이는 풀이 */
export const RX_SETS = [
  { id: "nt1", ml: "nt", who: "me", sec: "d", nm: "밤 넘기기", hyp: "큰돈이 붙으며 적당히 오른, 밤사이에 잘 오르던 종목은 하룻밤 더 오른다",
    lab: ["오늘 +3~15%", "거래대금이 20일 평균의 1.5배 넘음", "거래대금 300억↑", "최근 20밤에 오른 폭이 위 30%", "하루 흔들림 5% 아래", "20일 평균 거래대금 50억↑", "주가 1,000원↑", "밤에 잘 오르던 순 10개"],
    rule: "🌙 걸린 날 종가에 사서 다음 거래일 시가에 팔아요. 공식 시세가 하루 늦어, 판 값은 그다음 거래일 저녁에 적혀요",
    tip: "🧪 확인 전 · 과거에는 한 번에 평균 +0.16%(2020~23년), +0.22%(2024~26년) 남았어요. 열 번 중 다섯 번쯤 올랐고, 비용이 0.3%가 아니라 0.5%면 남는 게 없어요. 같은 자료를 보고 정리한 조건이라 새 주가로 다시 재는 거예요.",
    note: "🔒 2027년 6월 30일까지 규칙을 고치지 않고 그 뒤 한 번 채점해요. 목록의 앞에 있을수록 밤에 잘 오르던 종목이에요." },
  { id: "lrx1", ml: "rbr", who: "me", sec: "y1", nm: "한방 1판 − 위험 30%", hyp: "「묵직한 한방」 후보에서 무너질 위험이 큰 회사만 빼면 크게 잃는 일이 준다",
    lab: ["「한방 1판」과 같은 다섯 가지 점수", "위험 점수가 높은 30%는 건너뜀", "위험 점수 = 흔들림·크기 + 나쁜 신호 일곱 가지", "금융·부동산 제외", "점수 높은 순 10개"],
    rule: "📅 중간에 팔지 않고 240거래일(약 1년) 뒤 종가에 팔아요",
    tip: "🧪 확인 전 · 다른 조건식 일곱 개에서 이렇게 빼 보니, 여섯 달 뒤 30% 넘게 잃은 종목이 100개 중 12개에서 9개로 줄었어요(2018~23년). 「한방 1판」에 붙여 본 적은 없어서, 원래 것과 나란히 재요.",
    note: "🔒 2029-01-02에 채점할 때까지 규칙을 고치지 않아요. 나쁜 신호 일곱 가지: 주식·사채를 새로 찍음, 주인·대표가 바뀜, 공시 약속을 어김, 본업 적자, 거래 과열, 자산에 비해 비쌈, 자산이 줄어듦." },
  { id: "lrx2", ml: "rbx", who: "me", sec: "y1", nm: "반반 + 위험 신호에 팔기", hyp: "똑같이 사더라도 위험 신호가 켜진 회사를 먼저 팔면 반토막을 덜 맞는다",
    lab: ["사는 것은 「반반」과 같음", "달마다 첫 거래일에 살핌", "흔들림·크기 점수가 위 20%면 팖", "유상증자·전환사채·최대주주 변경·무상증자 공시가 나오면 팖", "판 종목은 다시 안 삼"],
    rule: "🚨 달마다 첫 거래일에 위험 신호를 살펴, 켜졌으면 다음 거래일 종가에 팔아요. 안 켜지면 240거래일(약 1년) 뒤 종가에 팔아요",
    tip: "🧪 확인 전 · 과거(2018~22년에 산 것)에는 1년 뒤 반토막 난 종목이 100개 중 3개에서 2개로 줄었고, 대신 평균 수익이 0.6%p 낮아졌어요. 결과를 보고 합친 규칙이라 「반반」과 나란히 새로 재요.",
    note: "🔒 2029-01-02에 채점할 때까지 규칙을 고치지 않아요. 「반반」과 똑같이 사기 때문에 둘의 차이가 곧 「위험 신호에 팔기」의 효과예요." },
];
