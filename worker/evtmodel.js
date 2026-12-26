// ORBITAL 이벤트별주가 — 기대 곡선 수식. 상수와 판 번호만 바꿔 끼운다
// y(t) = A·(t/τ)·e^(1−t/τ) + K·(1 − e^(−t/T))   t = 거래일(첫날 종가 1), y = 전날 종가에서 코스피를 뺀 %p
//   앞(임펄스) = 감정: A만큼 솟았다 식음, τ = 꼭대기까지 걸리는 날 / 뒤(스텝) = 실제 가치: K에 머묾
// 안 본 이벤트에서 「아무 변화 없음(y = 0)」을 이기기 전에는 ok = 0 으로 두고, 앱은 곡선을 그리지 않는다. 새 판은 앞 판을 이겨야 바꾼다
// 12/25 첫 수식: 안 본 178건에서 평균 오차 11.72%p, y = 0 은 11.69%p라 불합격. 다음 판은 A와 K에 종목마다의 U(앞 60일 하루 초과 수익 표준편차 × √20)를 곱해야 할 수 있음
export const NAMES = ["환희", "시큰둥", "공포"];
export const MODEL = { v: 0, ok: 0, by: {} };   // by["전쟁"] = { p: [30, 40, 30], c: [[A, tau, K, T], …] }
// 종류별 유효기간 (53번째 시험, 12/25). 첫날 종가를 1거래일째로 센다
// sw = 과거 같은 종류가 보통 흔들린 기간. 소식 하나가 며칠 갈지를 맞히는 시험은 떨어졌으므로 예측처럼 적지 않는다
// jd = 미리 정한 채점일(1·5·20 가운데 하나. 53번째 시험은 21거래일째로 쟀지만 z가 20거래일까지만 맞아서 12/26부터 하루 당김). 적을 때 이벤트에 함께 잠그고, 이미 적은 이벤트는 그대로 둔다
export const LIFE = { "큰 계약": { sw: 2, jd: 1 }, "신기술": { sw: 6, jd: 20 }, "전쟁": { sw: 6, jd: 1 }, "정책·지원금": { sw: 3, jd: 5 }, "질병·날씨": { sw: 11, jd: 1 }, "유력 인물": { sw: 6, jd: 20 }, "휴전·화해": { sw: 3, jd: 5 }, "공급 부족": { sw: 4, jd: 1 }, "통제·규제": { sw: 6, jd: 5 } };
export const life = (ty, M = LIFE) => M[ty] || null;
// 물가선: v3.309~v3.313 에 위·아래를 고른 이벤트를 처음 정한 방식으로 채점할 때만 쓴다. 화면의 기준은 국채 금리, 척도는 z
export const CPI = { r: 2.7 };
export const cpiAt = (t, r = CPI.r) => Math.pow(1 + r / 100, t / 245);
// 척도 z 1판 (103번째 시험, 12/26 잠금. 고치지 않고, 바꿀 때는 2판을 만들어 겨룬다)
// z = (ln(끝 종가 ÷ 출발 종가) − 금리 × T/250) ÷ (σ × √T). 출발 = 이벤트 전날 종가, σ = 출발일까지 하루 로그수익률 20개의 제곱 평균의 제곱근
// T = 1·5·20거래일만. 크기가 ZCUT 를 넘으면 스무 번에 한 번쯤인 드문 움직임. 오를지, 비싼지를 말하지 않는다
export const ZT = [1, 5, 20], ZCUT = { 1: 2.261, 5: 2.521, 20: 2.617 };
// pre: 출발일까지의 하루 등락률(오래된 것부터 20개 넘게), post: 그 뒤. rate = 연 %
export function zOf(pre, post, rate) {
  const g = pre.slice(-20).map(x => Math.log(1 + x)); if (g.length < 20) return null;
  const sd = Math.sqrt(g.reduce((a, x) => a + x * x, 0) / 20); if (!(sd > 1e-4)) return null;
  const m = {}, L = []; let c = 0;
  post.slice(0, 20).forEach((x, i) => { const T = i + 1; c += Math.log(1 + x); const d = c - rate / 100 * T / 250; L.push(Math.round((Math.exp(d) - 1) * 1000) / 10); if (ZCUT[T]) m[T] = Math.round(d / (sd * Math.sqrt(T)) * 1000) / 1000; });
  return { sd: Math.round(sd * 1e4) / 100, m, L };   // m = 1·5·20거래일의 z, L = 날마다 이자만큼 오른 값에서 몇 % 떨어졌나 (0 = 국채 금리)
}
// 과거 이벤트 264건(2020~2026), 1차 종목 z의 평균이 0보다 컸던 비율(%)과 같은 종목의 아무 날, 드문 움직임이었던 종목의 비율: [거래일, 이벤트, 아무 날, 드묾]
export const UP = { n: 264, r: [[1, 68, 48, 20], [5, 58, 49, 12], [20, 52, 51, 7]] };
export const y = ([A, tau, K, T], t) => A * (t / tau) * Math.exp(1 - t / tau) + K * (1 - Math.exp(-t / T));
export function curves(ty, M = MODEL) {
  const m = M.ok && M.by[ty]; if (!m) return null;
  return NAMES.map((nm, i) => ({ nm, p: m.p[i], y: Array.from({ length: 61 }, (_, t) => Math.round(y(m.c[i], t) * 10) / 10) }));
}
