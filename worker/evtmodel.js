// ORBITAL 이벤트별주가 — 기대 곡선 수식. 상수와 판 번호만 바꿔 끼운다
// y(t) = A·(t/τ)·e^(1−t/τ) + K·(1 − e^(−t/T))   t = 거래일(첫날 종가 1), y = 전날 종가에서 코스피를 뺀 %p
//   앞(임펄스) = 감정: A만큼 솟았다 식음, τ = 꼭대기까지 걸리는 날 / 뒤(스텝) = 실제 가치: K에 머묾
// 안 본 이벤트에서 「아무 변화 없음(y = 0)」을 이기기 전에는 ok = 0 으로 두고, 앱은 곡선을 그리지 않는다. 새 판은 앞 판을 이겨야 바꾼다
// 12/25 첫 수식: 안 본 178건에서 평균 오차 11.72%p, y = 0 은 11.69%p라 불합격. 다음 판은 A와 K에 종목마다의 U(앞 60일 하루 초과 수익 표준편차 × √20)를 곱해야 할 수 있음
export const NAMES = ["환희", "시큰둥", "공포"];
export const MODEL = { v: 0, ok: 0, by: {} };   // by["전쟁"] = { p: [30, 40, 30], c: [[A, tau, K, T], …] }
// 종류별 유효기간(거래일, 1~60). 재는 중이라 비워 둔다. 채우면 그 뒤에 적는 이벤트부터 그 날에도 채점한다 (이미 적은 것은 그대로)
export const LIFE = {};   // LIFE["큰 계약"] = 5
export const life = (ty, M = LIFE) => (M[ty] >= 1 && M[ty] <= 60 ? Math.round(M[ty]) : null);
export const y = ([A, tau, K, T], t) => A * (t / tau) * Math.exp(1 - t / tau) + K * (1 - Math.exp(-t / T));
export function curves(ty, M = MODEL) {
  const m = M.ok && M.by[ty]; if (!m) return null;
  return NAMES.map((nm, i) => ({ nm, p: m.p[i], y: Array.from({ length: 61 }, (_, t) => Math.round(y(m.c[i], t) * 10) / 10) }));
}
