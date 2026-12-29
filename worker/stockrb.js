// 1년 리그 「뜯어고침 1판」「한방 1판」「반반」 고르기 (v3.316, 시험 112·113·115번째). 규칙은 첫 거래 전에 잠금 — 채점(2029-01-02) 전에는 고치지 않는다
// 공통: 오늘·20일 평균 거래대금 10억, 1,000원 이상, 60거래일 넘은 보통주, 금융·부동산 제외. 대주가능 큰 회사도 넣음
import { rbFund, isFin, RB_AT } from "./rbfund.js";

const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
/* 종목 하나의 시세 요약: [60일 흔들림, 20일 평균 거래대금(억), 5일 등락, 최근 기록의 최고 종가] */
export function rbRow(c, v, sn) {
  const L = c.length, r = [], q = (x, k) => Math.round(x * k) / k;
  for (let i = Math.max(1, L - 60); i < L; i++) { const x = c[i] / c[i - 1] - 1; if (Math.abs(x) <= 0.35) r.push(x); }   // ±35%를 넘으면 분할로 봄
  if (r.length < 40) return null;
  const m = mean(r), sd = Math.sqrt(r.reduce((a, x) => a + (x - m) * (x - m), 0) / (r.length - 1));
  const val = c.slice(-20).map((x, i, a) => (i === a.length - 1 && sn[2] ? sn[2] : (x * v[L - a.length + i]) / 1e8));
  return [q(sd, 1e5), q(mean(val), 100), q(c[L - 1] / c[L - 6] - 1, 1e5), Math.max(...c), L >= 60 ? 1 : 0];
}
/* 1년치 종가(최근 것부터)를 줄여 담기: [50~199일 전의 최고, 200·205·…·240일 전 종가 9개, 200~239일 전을 5일씩 묶은 최고 8개]. 짧은 종목은 있는 데까지 */
export function yrPack(c) {
  if (c.length < 120) return null;
  return [Math.max(...c.slice(50, 200)), ...Array.from({ length: 9 }, (_, i) => c[200 + i * 5] ?? null), ...Array.from({ length: 8 }, (_, i) => { const x = c.slice(200 + i * 5, 205 + i * 5); return x.length ? Math.max(...x) : null; })];
}
/* y = yrPack 값, n = 그 뒤로 지난 거래일 수, hi = 최근 60~70일의 최고 → [1년 최고 종가, 240거래일 전 종가] */
function yrNow(y, n, last, hi) {
  if (!y) return [null, null];
  const at = Math.min(8, Math.max(0, Math.round((40 - n) / 5)));
  return [Math.max(last, hi, y[0], ...y.slice(10, 10 + at).filter(x => x != null)), y[1 + at]];
}
/* 값들의 백분위(0~1, 같은 값은 평균 순위) */
function pct(xs) {
  const ix = xs.map((x, i) => [x, i]).filter(p => p[0] != null && isFinite(p[0])).sort((a, b) => a[0] - b[0]), o = new Array(xs.length).fill(null), n = ix.length;
  for (let i = 0; i < n;) { let j = i; while (j < n && ix[j][0] === ix[i][0]) j++; for (let k = i; k < j; k++) o[ix[k][1]] = (i + 1 + j) / 2 / n; i = j; }
  return o;
}
const fifth = p => (p == null ? -1 : Math.min(4, Math.floor(p * 5 - 1e-9)));   // 다섯 등분 (0이 가장 작은 쪽)
const yAgo = d => { const x = new Date(Date.parse(d) - 365 * 864e5).toISOString(); return x.slice(2, 4) + x.slice(5, 7) + x.slice(8, 10); };

/* R = { 종목: rbRow }, Y = { 종목: yrPack }, n = Y를 만든 뒤 지난 거래일, snap = 오늘 시세, k10 = 국채 10년(%)
   → a: 뜯어고침 조건을 넘은 [종목, 이름, 거래대금] 거래대금 큰 순 (새 공시는 아직 안 봄) · b: 한방 [종목, 이름, 점수, 거래대금] 점수 큰 순 */
export function rbPick(R, Y, n, snap, k10, today) {
  const all = Object.keys(R).filter(c => R[c] && snap[c] && !isFin(c)), cut = yAgo(today);
  const yr = all.map(c => yrNow(Y[c], n, snap[c][0], R[c][3]));
  const pv = pct(all.map(c => R[c][0])), pm = pct(all.map((c, i) => (yr[i][1] ? snap[c][0] / yr[i][1] - 1 : null)));
  const U = [];
  all.forEach((c, i) => {
    const s = snap[c], r = R[c], f = rbFund(c); if (!(r[4] && s[2] >= 10 && r[1] >= 10 && s[0] >= 1000)) return;
    const o = { c, nm: s[4], val: s[2], cap: s[3], hi: yr[i][0] ? s[0] / yr[i][0] : null, f }; U.push(o);
    if (!f || !(f.eq > 0) || !(s[3] > 0)) return;
    const bad = f.fl > 0 || (f.own && f.own > cut) || new Set(f.iss.filter(d => d > cut)).size >= 2 || (f.bad && f.bad > cut) || s[3] < 300 || pv[i] > 0.8 || (pm[i] != null && pm[i] <= 0.2);
    o.a = !bad && (f.ni / f.eq) * 100 >= k10 && r[0] <= 0.0334 && r[1] / s[3] <= 0.0179 && f.ni > 0 && s[3] / f.ni <= 22.4 && f.rev / s[3] >= 0.65 && r[2] <= 0.05;
  });
  const Q = g => pct(U.map(g)).map(fifth), F = g => o => (o.f ? g(o.f) : null);
  const q = [[Q(F(f => (f.debt == null || !f.eq ? null : f.debt / f.eq))), 4], [Q(F(f => f.dop)), 4], [Q(o => o.hi), 4], [Q(o => o.cap), 3], [Q(F(f => (f.op == null || !(f.rev > 0) ? null : f.op / f.rev))), 2]];
  U.forEach((o, i) => { o.s = q.reduce((a, [x, k]) => a + (x[i] === k ? 1 : 0), 0); });
  const ord = [...U].sort((x, y) => y.s - x.s || y.val - x.val).map(o => [o.c, o.nm, o.s, o.val]);   // 한방 순서 전체 (v3.319, 「한방 1판 − 위험 30%」가 씀)
  return { n: U.length, all: ord, a: U.filter(o => o.a).sort((x, y) => y.val - x.val).map(o => [o.c, o.nm, o.val]), b: ord.slice(0, 10) };
}
/* 표를 뽑은 날 뒤에 새로 나온 공시로 「나쁜 점수」가 생겼나. L = [{ title, datetime }] */
export function rbNews(c, L, today) {
  const cut = yAgo(today), f = rbFund(c) || { iss: [] }, iss = new Set(f.iss.filter(d => d > cut));
  for (const x of L) {
    const t = String(x.title || ""), d = String(x.datetime || "").slice(2, 10).replace(/-/g, "");
    if (String(x.datetime || "").slice(0, 10) < RB_AT || d <= cut || String(x.datetime).slice(0, 10) >= today || t.includes("정정")) continue;   // 그날 공시는 다음 거래일부터 (시험과 같게)
    if (/최대주주.*변경/.test(t) && !/담보|해제|취소/.test(t)) return "최대주주 변경";
    if (/불성실공시법인.*지정/.test(t) && !/예고|미지정|매매거래정지/.test(t)) return "불성실공시 지정";
    if (/(전환사채권|신주인수권부사채).*발행결정|유상증자결정/.test(t) && !/종속|자회사|첨부/.test(t)) iss.add(d);
  }
  return iss.size >= 2 ? "잦은 주식·사채 발행" : "";
}
/* 화면 글: 규칙과, 늘 보이는 풀이 */
export const RB_SETS = [
  { id: "lrb1", ml: "rb1", who: "me", nm: "뜯어고침 1판", hyp: "국채보다 잘 벌고, 나쁜 신호가 없고, 조용하고, 비싸지 않은 회사를 1년 들면 크게 잃을 일이 적어 더 자주 이긴다",
    lab: ["ROE ≥ 국채 10년 금리", "나쁜 기업 점수 0점", "60일 흔들림 3.34% 이하", "20일 평균 거래대금 10억↑", "거래대금이 시총의 1.79% 이하", "PER 22.4 이하", "매출 ≥ 시총의 0.65배", "5일 등락 5% 이하", "대주가능 큰 회사도 넣음", "금융·부동산 제외", "거래대금 큰 순 10개"],
    tip: "🧪 시험 중 · 과거에는 열 번 사면 네 번에서 여섯 번 올랐어요. 평균은 코스피와 비슷하거나 낮아서, 「자주 이기지만 크게는 못 버는」 쪽이에요. 대주가능 큰 회사도 넣어요." },
  { id: "lrb2", ml: "rb2", who: "me", nm: "한방 1판", hyp: "크게 오른 종목이 사기 전에 보였던 다섯 가지를 많이 가진 회사가 「묵직한 한방」이 된다",
    lab: ["다섯 가지에 1점씩, 점수 높은 순 10개", "영업이익이 크게 늚 (위 1/5)", "1년 최고가에 가까움 (위 1/5)", "부채비율 높음 (위 1/5)", "시총 중간보다 조금 큼 (4번째 1/5)", "영업이익률 중간 (3번째 1/5)", "20일 평균 거래대금 10억↑", "대주가능 큰 회사도 넣음", "금융·부동산 제외"],
    tip: "🧪 시험 중 · 과거에는 열 번 사면 서너 번에서 다섯 번 올랐고, 2020년 뒤 번 돈의 87%를 열 종목이 만들었어요. 「몇 종목의 한방에 기대는」 쪽이에요. 대주가능 큰 회사도 넣어요." },
  { id: "lrbh", ml: "rbh", who: "ref", nm: "반반 (뜯어고침 5 + 한방 5)", hyp: "덜 잃는 쪽과 크게 버는 쪽을 섞으면 코스피를 이긴다",
    lab: ["뜯어고침 1판의 위 5개", "한방 1판의 위 5개"],
    tip: "🧪 시험 중 · 1년 평균이 2016~19년 +7.1%(코스피 +3.2%), 2020~23년 3월 +32.1%(+4.1%), 그 뒤 +37.9%(+47.4%)로, 세 번 중 두 번 코스피를 이겼어요. 아직 단서예요. 2029-01-02에 한 번 채점해요." },
];
/* 지금 성적의 풀이 한 줄. T = 그 조건식의 거래, hi = 거래마다 같은 날 산 코스피의 수익(%) */
export function rbSay(n, avg, kp, closed) {
  if (!n) return "📖 아직 산 종목이 없어요. 장이 열린 날 마감 뒤에 골라요.";
  const p = x => (x > 0 ? "+" : "") + x.toFixed(1) + "%", d = avg - kp;
  return "📖 " + (closed ? "1년을 채운 " : "들고 있는 ") + n + "개 평균 " + p(avg) + (closed ? "" : "(비용 0.3% 뺌)") + ", 같은 날 코스피를 샀다면 " + p(kp) + " → " + (Math.abs(d) < 0.5 ? "코스피와 비슷해요." : d > 0 ? "코스피보다 앞서요." : "코스피보다 뒤져요.") + (closed ? "" : " 1년이 안 지나 아직 성적은 아니에요.");
}
