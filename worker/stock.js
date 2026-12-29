// ORBITAL 종목선별 · 조건식 리그 (v3.262)
// 사용자의 영웅문 조건식 7개를 기본으로 ORBITAL 안에서 돌리고, AI 조건식과 보유 기간별 4개 리그(단타·1주·2주·1달 스윙)에서 겨룬다.
// 조건 고치기는 ORBITAL에서만 (고치면 새 버전, 성적은 새로 시작. 옛 버전은 성적과 함께 꺼서 남김).
// - 범위: 코스피·코스닥 전체 (ETF·ETN·스팩·우선주·거래정지 제외. 영웅문의 관리·투자경고 등 다른 제외 목록은 받을 자료가 없어 못 뺌)
// - 채점: 사는 때는 조건식마다 정함(걸린 날 종가 / 다음 날 시가), 리그의 보유 기간(1·5·10·20거래일) 뒤 종가에 판다. 비용 0.3% 뺌. 같은 기간 코스피와 비교
// - 시세: 네이버 증권 모바일 API. 한 번 돌 때 바깥 요청 40번 이하, 처리할 묶음(shard)도 몇 개만 (CPU 아끼기)
// - 평일 장 마감 뒤(한국 15:32·35·38 종가 받기, 16:00~23:55 5분마다 cron) 여러 번 나눠 돈다: ① 순위 목록(오늘 시세) ② 가상 거래 산 값·판 값
//   ③ 묶음별 시세 기록 잇기 + 조건 검사 ④ 시가·재무가 필요한 조건은 후보만 따로 확인 ⑤ 조건식마다 걸린 종목으로 가상 거래
// - KV BACKUP: stk:s(상태) · stk:u(종목 수) · stk:snap(오늘 시세) · stk:h:<n>(묶음별 시세 기록) · stk:f(재무 캐시)
import { plainAsk } from "./ai.js";
import { mlFeat, mlScore, ML_INFO } from "./stockml.js";
import { ROE_Y, BOND, roeOf } from "./evtroe.js";
import { RB_AT, RB_END } from "./rbfund.js";
import { rbRow, yrPack, rbPick, rbNews, rbSay, RB_SETS } from "./stockrb.js";
import { offAi } from "./stockoff.js";
import { ntRow, night, ntPick, riskMap, rxNews, sellRank, sellNews, RX_SETS } from "./stockrx.js";

export const STOCK_CRON = "*/5 7-14 * * *", STOCK_CLOSE = "32,35,38 6 * * *";   // 뒤는 한국 15:32~: 대체거래소가 다시 여는 15:40 전에 정규장 종가를 받아 둠
const NAVER = "https://m.stock.naver.com/api";
const BUDGET = 40, SHARD_RUN = 4, SH = 40, ROWS = 60, KEEP = 70, COST = 0.003, CAP_DAY = 10, GOAL = 50;
export const SECS = { d: { nm: "단타", hold: 1 }, w1: { nm: "1주스윙", hold: 5 }, w2: { nm: "2주스윙", hold: 10 }, m1: { nm: "1달스윙", hold: 20 },
  m6: { nm: "6개월", hold: 120, long: 1 }, y1: { nm: "1년", hold: 240, long: 1 }, y2: { nm: "2년", hold: 480, long: 1 } };
/* v3.299 긴 리그: 트레일링 없이 끝까지 보유 (ATR×2는 가운데 8일 만에 팔려서, tools/backtest/longtrail). 폭 20%로 두면 계좌의 5%씩 사게 됨 */
const LONG_W = 0.2, MARKS = [20, 60, 120, 240], isLong = k => !!(SECS[k] && SECS[k].long), longX = k => (isLong(k) ? { aw: LONG_W } : {});
const secOf = s => (SECS[s] ? s : "w1");
// 파는 규칙 기본값 (사용자 12/22: 「2.5%, 5%, 10%」 + 손절은 같은 폭, 단타는 1주와 같게): 손절·익절 ±2.5(단타·1주) ±5(2주) ±10(1달). 조건식마다 바꿀 수 있음
const RULE0 = { d: 2.5, w1: 2.5, w2: 5, m1: 10 };
export const ruleOf = s => { const d = RULE0[secOf(s.sec)] ?? null; return { sl: s.sl !== undefined ? s.sl : d, tp: s.tp !== undefined ? s.tp : d }; };
const UA = { "User-Agent": "Mozilla/5.0", Accept: "application/json" };

/* ---------- 시간 ---------- */
function kst() { const d = new Date(Date.now() + 9 * 3600e3); return { date: d.toISOString().slice(0, 10), hm: d.getUTCHours() * 60 + d.getUTCMinutes(), dow: d.getUTCDay() }; }
const num = s => { const t = String(s == null ? "" : s).replace(/[,%배원\s]/g, ""); const n = Number(t); return t !== "" && isFinite(n) ? n : null; };
const shardOf = c => { let h = 0; for (const ch of String(c)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % SH; };

/* ---------- 조건 ---------- */
const OPS = { ">": (a, b) => a > b, "<": (a, b) => a < b, ">=": (a, b) => a >= b, "<=": (a, b) => a <= b };
const opOf = o => (OPS[o] ? o : ">=");
const cl = (x, lo, hi, d) => { const n = Number(x); return x !== undefined && x !== null && x !== "" && isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const opK = o => ({ ">": "위", "<": "아래", ">=": "이상", "<=": "이하" }[o]);
const LAZY = new Set(["yang", "top", "pbr", "res", "roe"]);   // 후보만 따로 확인하는 조건 (시가·재무)
export const PALETTE = [
  'px: 주가 MIN~MAX원 {"k":"px","min":2000,"max":50000}',
  'gap: 이평 이격도 — A일선(A=1이면 종가)이 B일선의 MIN~MAX% {"k":"gap","a":1,"b":5,"min":100,"max":103}',
  'ma: 종가가 N일선 위/아래 {"k":"ma","n":20,"op":">"} (op: > < >= <=)',
  'arr: 이평 정배열 A일선 > B일선 > C일선 {"k":"arr","a":5,"b":20,"c":60}',
  'maX: A일선이 B일선 위/아래 {"k":"maX","a":5,"b":20,"op":">"}',
  'rise / fall: 오늘 종가가 어제보다 높음 / 낮음 {"k":"rise"}',
  'yang: 오늘 양봉 (시가 ≤ 종가) {"k":"yang"}',
  'top: 막판에 꺾이지 않음 — 종가가 오늘 고가의 P% 이상 (윗꼬리 짧음) {"k":"top","p":98}',
  'chg: N일 전 종가 대비 오늘 등락률(%) MIN~MAX (n=1이면 오늘 등락) {"k":"chg","n":5,"min":20}',
  'val: 오늘 거래대금 MIN억 이상 {"k":"val","min":100}',
  'valIn: 최근 D일 안에 거래대금 MIN억 이상인 날이 하루 이상 {"k":"valIn","d":20,"min":300}',
  'vr: 오늘 거래량이 직전 N일 평균(N=1이면 어제)의 X배 이상/이하 {"k":"vr","n":1,"x":1.5,"op":">="}',
  'vs: 최근 D일 안에 거래량이 그 전 N일 평균의 X배 이상 터진 날이 있음 {"k":"vs","d":10,"n":20,"x":3}',
  'turn: 최근 D일 안에 거래량 회전율 MIN% 이상인 날이 하루 이상 {"k":"turn","d":5,"min":5}',
  'nh: 종가가 N일 최고 종가의 P% 이상 {"k":"nh","n":60,"p":97}',
  'bbUp: 종가가 볼린저 밴드(N, M) 상한선 이상 {"k":"bbUp","n":20,"m":2}',
  'bwLow: 볼린저 밴드폭(N, M)이 최근 D봉 최저보다 MAX% 이하로 넓음 (밴드가 좁게 모임) {"k":"bwLow","n":20,"m":2,"d":10,"max":100}',
  'sdUp: N일 표준편차가 어제보다 커짐 {"k":"sdUp","n":20}',
  'sd: 최근 20일 하루 등락률의 표준편차(하루 흔들림 σ)가 MAX% 이하 {"k":"sd","max":4.2}',
  'rsi: N일 RSI X 이상/이하 {"k":"rsi","n":14,"x":30,"op":"<="}',
  'dn / up: 최근 N일 연속 하락 / 상승 {"k":"dn","n":3}',
  'cap: 시가총액 MIN~MAX억 {"k":"cap","min":1000,"max":100000}',
  'nobig: 대주가능종목 제외 — 코스피200·코스닥150에 드는 큰 회사를 뺌 {"k":"nobig"}',
  'roe: 기준 — ROE(순이익 ÷ 자기자본, 최근 결산)가 국채 10년 금리 이상 {"k":"roe"}',
  'pbr: PBR MIN~MAX배 {"k":"pbr","min":0.2,"max":0.8}',
  'res: 유보율 MIN% 이상 (최근 결산) {"k":"res","min":500}',
];
function fixCond(c) {
  if (!c || typeof c !== "object") return null;
  const k = String(c.k || "");
  const rng = (lo, hi) => ({ min: cl(c.min, lo, hi, lo), max: cl(c.max, lo, hi, hi) });
  switch (k) {
    case "px": return { k, ...rng(0, 1e8) };
    case "gap": { const a = cl(c.a, 1, 59, 1), b = cl(c.b, 2, 60, 5); return a < b ? { k, a, b, ...rng(0, 1000) } : null; }
    case "ma": return { k, n: cl(c.n, 2, 60, 20), op: opOf(c.op) };
    case "arr": { const a = cl(c.a, 2, 58, 5), b = cl(c.b, 3, 59, 20), x = cl(c.c, 4, 60, 60); return a < b && b < x ? { k, a, b, c: x } : null; }
    case "maX": { const a = cl(c.a, 2, 59, 5), b = cl(c.b, 3, 60, 20); return a < b ? { k, a, b, op: c.op === "<" ? "<" : ">" } : null; }
    case "rise": case "fall": case "yang": return { k };
    case "top": return { k, p: cl(c.p, 80, 100, 98) };
    case "chg": return { k, n: cl(c.n, 1, 55, 1), ...rng(-100, 10000) };
    case "val": return { k, min: cl(c.min, 0, 1e7, 30) };
    case "valIn": return { k, d: cl(c.d, 1, 55, 5), min: cl(c.min, 0, 1e7, 100) };
    case "vr": return { k, n: cl(c.n, 1, 55, 20), x: cl(c.x, 0.05, 100, 1.5), op: opOf(c.op) };
    case "vs": { const d = cl(c.d, 1, 20, 10), n = cl(c.n, 3, 40, 20); return { k, d, n: Math.min(n, ROWS - 1 - d), x: cl(c.x, 1.1, 100, 3) }; }
    case "turn": return { k, d: cl(c.d, 1, 55, 5), min: cl(c.min, 0.01, 1000, 5) };
    case "nh": return { k, n: cl(c.n, 5, 60, 60), p: cl(c.p, 50, 100, 97) };
    case "bbUp": return { k, n: cl(c.n, 5, 40, 20), m: cl(c.m, 0.5, 4, 2) };
    case "bwLow": { const n = cl(c.n, 5, 30, 20); return { k, n, m: cl(c.m, 0.5, 4, 2), d: Math.min(cl(c.d, 2, 30, 10), ROWS - n), max: cl(c.max, 0, 10000, 100) }; }
    case "sdUp": return { k, n: cl(c.n, 5, 40, 20) };
    case "sd": return { k, max: cl(c.max, 0.5, 20, 4.2) };
    case "nobad": case "nobig": case "roe": return { k };
    case "rsi": return { k, n: cl(c.n, 5, 30, 14), x: cl(c.x, 1, 99, 30), op: opOf(c.op) };
    case "dn": case "up": return { k, n: cl(c.n, 2, 10, 3) };
    case "cap": return { k, ...rng(0, 1e8) };
    case "pbr": return { k, ...rng(0, 1000) };
    case "res": return { k, min: cl(c.min, 0, 1e6, 500) };
  }
  return null;
}
const won = x => (x >= 10000 ? Math.round(x / 1000) / 10 + "조" : Math.round(x).toLocaleString("ko-KR") + "억");
const kr = x => Number(x).toLocaleString("ko-KR");
const ml = n => (n === 1 ? "종가" : n + "일선");
const rg = (a, b, u, lo, hi) => (a > lo ? a + u : "") + "~" + (b < hi ? b + u : "");
export function condLabel(c) {
  switch (c.k) {
    case "px": return "주가 " + (c.min ? kr(c.min) : "") + "~" + (c.max < 1e8 ? kr(c.max) : "") + "원";
    case "gap": return ml(c.a) + "가 " + c.b + "일선의 " + c.min + "~" + c.max + "%";
    case "ma": return "종가가 " + c.n + "일선 " + opK(c.op);
    case "arr": return "정배열 " + c.a + ">" + c.b + ">" + c.c;
    case "maX": return c.a + "일선이 " + c.b + "일선 " + opK(c.op);
    case "rise": return "오늘 상승";
    case "fall": return "오늘 하락";
    case "yang": return "오늘 양봉";
    case "top": return "막판 안 꺾임 (종가 ≥ 고가의 " + c.p + "%)";
    case "chg": return (c.n === 1 ? "오늘" : c.n + "일") + " 등락 " + rg(c.min, c.max, "%", -100, 10000);
    case "val": return "거래대금 " + won(c.min) + "↑";
    case "valIn": return c.d + "일 안 거래대금 " + won(c.min) + "↑ 하루";
    case "vr": return "거래량이 " + (c.n === 1 ? "어제" : c.n + "일 평균") + "의 " + Math.round(c.x * 100) + "% " + opK(c.op);
    case "vs": return "최근 " + c.d + "일 중 거래량 " + c.x + "배↑ 터진 날";
    case "turn": return c.d + "일 안 회전율 " + c.min + "%↑ 하루";
    case "nh": return "종가 ≥ " + c.n + "일 최고가의 " + c.p + "%";
    case "bbUp": return "볼린저(" + c.n + "," + c.m + ") 상단 돌파";
    case "bwLow": return "밴드폭이 " + c.d + "봉 최저의 +" + c.max + "% 안";
    case "sdUp": return c.n + "일 표준편차 커짐";
    case "sd": return "하루 흔들림 σ " + c.max + "% 이하";
    case "nobad": return "나쁜 것 빼기 (1년 내내 많이 흔들림 · 1년 하락 · 3년 하락, 각각 나쁜 쪽 30%)";
    case "nobig": return "대주가능종목 제외 (코스피200 · 코스닥 시총 150위)";
    case "roe": return "기준: ROE ≥ 국채 10년 금리";
    case "rsi": return "RSI" + c.n + " " + c.x + " " + opK(c.op);
    case "dn": return c.n + "일 연속 하락";
    case "up": return c.n + "일 연속 상승";
    case "cap": return "시총 " + (c.min ? won(c.min) : "") + "~" + (c.max < 1e8 ? won(c.max) : "");
    case "pbr": return "PBR " + rg(c.min, c.max, "배", 0, 1000);
    case "res": return "유보율 " + kr(c.min) + "%↑";
  }
  return "?";
}

/* ---------- 영웅문 조건식 7개 (2026-12-22 사용자가 보여 준 설정 그대로). 리그(sec)는 이름·성격으로 처음에 나눈 것 — 화면에서 옮길 수 있음 ---------- */
export const SEED = [
  { sec: "w1", nm: "1주스윙2.5%완성", hyp: "정배열 종목이 이평선 가까이 쉬다가 다시 오르는 날, 손바뀜과 거래대금이 받쳐 주면 1주 안에 2.5% 오른다",
    conds: [{ k: "px", min: 2000, max: 50000 }, { k: "gap", a: 5, b: 20, min: 95, max: 105 }, { k: "rise" }, { k: "arr", a: 5, b: 20, c: 60 }, { k: "val", min: 100 }, { k: "gap", a: 1, b: 5, min: 100, max: 103 }, { k: "turn", d: 5, min: 5 }] },
  { sec: "w2", nm: "폭발직전_보물주발견", hyp: "정배열 종목이 이평선이 모이고 밴드폭이 좁아진 상태에서 오르면 곧 크게 터진다",
    conds: [{ k: "px", min: 2000, max: 50000 }, { k: "ma", n: 5, op: ">" }, { k: "ma", n: 20, op: ">" }, { k: "ma", n: 60, op: ">" }, { k: "gap", a: 5, b: 20, min: 97, max: 103 }, { k: "rise" }, { k: "arr", a: 5, b: 20, c: 60 }, { k: "val", min: 100 }, { k: "bwLow", n: 20, m: 2, d: 10, max: 100 }, { k: "valIn", d: 20, min: 300 }] },
  { sec: "d", nm: "블랙숄즈풍_+10%이상주도", hyp: "변동성이 커지며 밴드 위로 뚫고 오르는 종목은 그 힘이 바로 이어진다",
    conds: [{ k: "chg", n: 9, min: 15 }, { k: "valIn", d: 9, min: 300 }, { k: "sdUp", n: 20 }, { k: "bbUp", n: 20, m: 2 }, { k: "val", min: 100 }, { k: "gap", a: 1, b: 5, min: 100, max: 105 }] },
  { sec: "w1", nm: "눌림목_3시스윙", hyp: "정배열 종목이 5일선까지 눌렸다가 거래량이 줄며 오르면(파는 사람이 적음) 며칠 더 오른다",
    conds: [{ k: "px", min: 1000, max: 100000 }, { k: "gap", a: 5, b: 20, min: 100, max: 105 }, { k: "ma", n: 20, op: ">" }, { k: "val", min: 100 }, { k: "valIn", d: 5, min: 500 }, { k: "gap", a: 1, b: 5, min: 98, max: 102 }, { k: "arr", a: 5, b: 20, c: 60 }, { k: "vr", n: 1, x: 0.6, op: "<=" }, { k: "chg", n: 1, min: 2, max: 8 }] },
  { sec: "m1", nm: "G(0)_바닥권안정주", hyp: "재무가 튼튼하고 싼 회사가 바닥에서 60일선을 회복하고 거래량이 붙은 양봉이 나오면 오를 차례다",
    conds: [{ k: "res", min: 500 }, { k: "pbr", min: 0.2, max: 0.8 }, { k: "gap", a: 1, b: 20, min: 98, max: 103 }, { k: "vr", n: 1, x: 1.5, op: ">=" }, { k: "yang" }, { k: "val", min: 200 }, { k: "ma", n: 60, op: ">=" }] },
  { sec: "d", nm: "1단계_주도테마_대장주포착", hyp: "5일에 20% 넘게 오르며 큰돈이 들어온 종목이 그 테마의 대장주다",
    conds: [{ k: "chg", n: 5, min: 20 }, { k: "valIn", d: 5, min: 500 }] },
  { sec: "w2", nm: "2단계_테마순환_2등주바닥매수", hyp: "한 달 안에 큰돈이 들어왔지만 지금은 조용한 정배열 종목은 순환매로 다시 오른다",
    conds: [{ k: "chg", n: 5, max: 5 }, { k: "valIn", d: 20, min: 300 }, { k: "gap", a: 5, b: 20, min: 100, max: 105 }, { k: "arr", a: 5, b: 20, c: 60 }, { k: "bwLow", n: 20, m: 2, d: 5, max: 35 }] },
];

/* 점검 100번째(상장폐지 포함, 그때 공시된 재무): 「2년 승률 82%」는 2024년 뒤 상승장에서만 나온 값이라 두 시기를 함께 적음 */
const G0_HYP = "재무가 튼튼하고 싼 회사가 바닥에서 돌아설 때 사서 오래 들면 「묵직한 한방」이 나온다. 과거 2년 승률: 2024년 뒤에 사면 80%, 2020~23년에 사면 38%. 대주가능종목을 빼면 42%, 25%";
const ROE_TIP = "🧪 시험 중 · 과거(2020-04~2026-12)에 1억이 보통 2.3억이 됐어요. 같은 기간 코스피는 3.1억이라, 코스피보다 낫다는 증거는 아직 없어요. 2029-01-02에 한 번 채점해요. 하루에 여러 종목이 걸리면 거래대금 큰 순서로 10개까지 사요.";
export function fixSet(o) {
  if (!o || typeof o !== "object") return null;
  const conds = (Array.isArray(o.conds) ? o.conds : []).map(fixCond).filter(Boolean).slice(0, 12);
  if (!conds.length) return null;
  return { buy: o.buy === "open" ? "open" : "close", nm: String(o.nm || "조건식").slice(0, 40), hyp: String(o.hyp || "").slice(0, 160), conds, miss: (Array.isArray(o.miss) ? o.miss : []).map(x => String(x).slice(0, 80)).slice(0, 5) };
}
/* v3.278: 같은 리그에서 조건·사는 때가 완전히 같으면 중복. 숫자만 다른 비슷한 조건식은 막지 않고 다른 부분을 보여 줌 */
const sameKey = s => (s.buy || "close") + "|" + [...new Set(s.conds.map(c => JSON.stringify(c)))].sort().join("|");
const condKey = s => [...new Set(s.conds.map(c => JSON.stringify(c)))].sort().join("|");
const dupOf = (s, sets, sec) => sets.find(x => !x.ml && x.id !== s.id && secOf(x.sec) === secOf(sec) && sameKey(x) === sameKey(s));
const condId = c => [c.k, ...({ gap: [c.a, c.b], ma: [c.n], maX: [c.a, c.b], vr: [c.n], chg: [c.n] }[c.k] || [])].join(",");
export function nearOf(s, sets, sec) {
  let best = null;
  const A = new Map(s.conds.map(c => [condId(c), condLabel(c)]));
  for (const o of sets) {
    if (o.ml || o.id === s.id || secOf(o.sec) !== secOf(sec)) continue;
    const B = new Map(o.conds.map(c => [condId(c), condLabel(c)])), all = new Set([...A.keys(), ...B.keys()]), both = [...A.keys()].filter(k => B.has(k)).length;
    if (both < 2 || both / all.size < 0.6) continue;
    const df = [...all].filter(k => A.get(k) !== B.get(k)).map(k => [A.get(k) || "", B.get(k) || ""]), sc = both / all.size - df.length / 100;
    if ((s.buy || "close") !== (o.buy || "close")) { const t = b => (b === "open" ? "다음 날 시가에 삼" : "걸린 날 종가에 삼"); df.push([t(s.buy), t(o.buy)]); }
    if (!best || sc > best.sc) best = { sc, nm: o.nm, on: !!o.on, df };
  }
  return best && { nm: best.nm, on: best.on, df: best.df };
}
const labeled = s => s && Object.assign({}, s, { labs: s.conds.map(condLabel) });

/* ---------- 계산 ---------- */
const avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const smaAt = (c, n, e) => avg(c.slice(e - n, e));              // e = 끝 위치(포함 안 함)
function sdAt(c, n, e) { const s = c.slice(e - n, e), m = avg(s); return Math.sqrt(avg(s.map(x => (x - m) * (x - m)))); }
function rsi(c, n) { let g = 0, l = 0; const s = c.slice(-(n + 1)); for (let i = 1; i < s.length; i++) { const d = s[i] - s[i - 1]; if (d > 0) g += d; else l -= d; } return l === 0 ? 100 : 100 - 100 / (1 + g / l); }
// X: {c 종가[], v 거래량[], sn 오늘(val 억, cap 억), o 오늘 시가, f 재무}
export function test(cd, X) {
  const c = X.c, v = X.v, L = c.length, last = c[L - 1], sn = X.sn;
  const ma = n => (n === 1 ? last : smaAt(c, n, L));
  const valOf = i => (i === L - 1 && sn.val ? sn.val : (c[i] * v[i]) / 1e8);
  switch (cd.k) {
    case "px": return last >= cd.min && last <= cd.max;
    case "gap": { if (L < cd.b) return false; const p = (ma(cd.a) / ma(cd.b)) * 100; return p >= cd.min && p <= cd.max; }
    case "ma": return L >= cd.n && OPS[cd.op](last, ma(cd.n));
    case "arr": return L >= cd.c && ma(cd.a) > ma(cd.b) && ma(cd.b) > ma(cd.c);
    case "maX": return L >= cd.b && OPS[cd.op](ma(cd.a), ma(cd.b));
    case "rise": return L >= 2 && last > c[L - 2];
    case "fall": return L >= 2 && last < c[L - 2];
    case "chg": { if (L < cd.n + 1) return false; const p = (last / c[L - 1 - cd.n] - 1) * 100; return p >= cd.min && p <= cd.max; }
    case "val": return (sn.val || 0) >= cd.min;
    case "valIn": { for (let i = Math.max(0, L - cd.d); i < L; i++) if (valOf(i) >= cd.min) return true; return false; }
    case "vr": { if (L < cd.n + 1) return false; const a = avg(v.slice(L - 1 - cd.n, L - 1)); return a > 0 && OPS[cd.op](v[L - 1] / a, cd.x); }
    case "vs": { for (let i = L - cd.d; i < L; i++) { if (i - cd.n < 0) continue; const a = avg(v.slice(i - cd.n, i)); if (a > 0 && v[i] >= cd.x * a) return true; } return false; }
    case "turn": { if (!sn.cap || !last) return false; const sh = (sn.cap * 1e8) / last; for (let i = Math.max(0, L - cd.d); i < L; i++) if ((v[i] / sh) * 100 >= cd.min) return true; return false; }
    case "nh": return L >= cd.n && last >= (cd.p / 100) * Math.max(...c.slice(-cd.n));
    case "bbUp": return L >= cd.n && last >= smaAt(c, cd.n, L) + cd.m * sdAt(c, cd.n, L);
    case "bwLow": {
      if (L < cd.n + cd.d - 1) return false;
      const bw = e => { const m = smaAt(c, cd.n, e); return m ? (2 * cd.m * sdAt(c, cd.n, e)) / m : 0; };
      const now = bw(L); let lo = Infinity; for (let e = L - cd.d + 1; e <= L; e++) lo = Math.min(lo, bw(e));
      return lo > 0 && (now / lo - 1) * 100 <= cd.max + 1e-9;
    }
    case "sdUp": return L > cd.n && sdAt(c, cd.n, L) > sdAt(c, cd.n, L - 1);
    case "nobad": return !!X.nb;
    case "nobig": return X.big === false;
    case "roe": return X.roe != null && X.k10 > 0 && X.roe >= X.k10;
    case "sd": { const x = sdOf(c); return x != null && x <= cd.max; }
    case "rsi": return L > cd.n && OPS[cd.op](rsi(c, cd.n), cd.x);
    case "dn": case "up": { if (L < cd.n + 1) return false; for (let i = L - cd.n; i < L; i++) { if (cd.k === "dn" ? !(c[i] < c[i - 1]) : !(c[i] > c[i - 1])) return false; } return true; }
    case "cap": return (sn.cap || 0) >= cd.min && (sn.cap || 0) <= cd.max;
    case "yang": return X.o != null && X.o <= last;
    case "top": return X.hi != null && last >= (cd.p / 100) * X.hi;
    case "pbr": return !!X.f && X.f.pbr != null && X.f.pbr >= cd.min && X.f.pbr <= cd.max;
    case "res": return !!X.f && X.f.res != null && X.f.res >= cd.min;
  }
  return false;
}

/* ---------- 저장 ---------- */
async function getJ(env, k, d) { try { const t = await env.BACKUP.get(k); return t ? JSON.parse(t) : d; } catch { return d; } }
const putJ = (env, k, v) => env.BACKUP.put(k, JSON.stringify(v));
function blankS() { return { ver: 2, sets: [], tr: [], hit: null, day: null, idx: {}, prog: null, rv: null, log: [], seeded: false }; }
async function loadS(env) {
  let S = await getJ(env, "stk:s", null);
  if (!S || S.ver !== 2) S = blankS();
  if (!S.seeded) { const t = kst().date; SEED.forEach((s, i) => S.sets.push(Object.assign(fixSet(s), { id: "u" + (i + 1), who: "me", sec: s.sec, v: 1, on: true, since: t }))); S.seeded = true; }
  S.sets.forEach(s => { if (/^6\(0\)_바닥권/.test(s.nm)) s.nm = s.nm.replace(/^6\(0\)/, "G(0)"); });   // v3.272: 이름 바로잡기 (G(0) = 2차 시스템 전달함수에서 따온 이름)
  if (!S.ml1) {  // v3.269: 1주 스윙에 「AI 예측」(머신러닝) 선수와 비교용 기준 선수
    const t = kst().date, x = { conds: [], miss: [], sec: "w1", buy: "close", v: 1, on: true, since: t };
    S.sets.push(Object.assign({ id: "aml", who: "ai", ml: "gb", nm: "AI 예측 (머신러닝)", hyp: "가격·거래량 특징 12개로 「5거래일 뒤 그날 평균보다 나을」 가능성이 가장 높은 10종목 (" + ML_INFO.from.slice(0, 7) + "~" + ML_INFO.to.slice(0, 7) + " 시세로 학습, 고정)" }, x),
      Object.assign({ id: "rlv", who: "ref", ml: "lv", nm: "기준: 변동성 낮은 10", hyp: "최근 20일 하루 등락이 가장 잔잔한 10종목. AI 예측이 이것보다 나아야 모델이 보탠 게 있다는 뜻" }, x));
    S.ml1 = true;
  }
  if (!S.fix1) {   // v3.287: 「개선 1차」 = 지금 켜 둔 2단계(고친 게 있으면 그것) + 하루 흔들림 σ 4.2% 이하. 원래 것은 그대로 두고 나란히 (tools/backtest/fix1)
    const o = S.sets.find(x => x.who === "me" && x.on && /^2단계_테마순환/.test(x.nm)) || Object.assign({}, SEED[6]);
    const n = fixSet({ buy: o.buy, nm: "개선 1차_2단계_테마순환", hyp: "2단계와 같지만 많이 흔들리는 종목을 뺀다. 덜 흔들리면 틀렸을 때 덜 잃는다", conds: [{ k: "sd", max: 4.2 }, ...o.conds.filter(c => c.k !== "sd").slice(0, 11)] });
    S.sets.push(Object.assign(n, { id: "f1", who: "me", sec: secOf(o.sec), v: 1, on: true, since: kst().date })); S.fix1 = true;
  }
  const up = [{ k: "maX", a: 20, b: 60, op: ">" }, { k: "ma", n: 60, op: ">" }, { k: "dn", n: 3 }, { k: "gap", a: 1, b: 20, min: 96, max: 101 }, { k: "rsi", n: 14, x: 42, op: "<=" }, { k: "val", min: 50 }, { k: "cap", min: 1500, max: 100000 }];
  if (!S.long1) {   // v3.299: 6개월·1년·2년 리그의 첫 선수 = 2년 전 시험에서 오래 들고 있을 때 승률이 높았던 넷 (tools/backtest/longleague)
    const t = kst().date, f = (id, rx) => S.sets.find(x => x.id === id && !x.ml) || S.sets.find(x => x.on && !x.ml && rx.test(x.nm)), g = S.sets.find(x => x.who === "me" && x.on && /^G\(0\)/.test(x.nm)) || SEED[4], fx = f("f1", /^개선 1차/);
    const L = [["g", "me", "G(0)_바닥권안정주", "재무가 튼튼하고 싼 회사가 바닥에서 돌아설 때 사서 오래 들고 있으면 「묵직한 한방」이 나온다", g.conds],
      ["f", "me", "개선 1차_2단계_테마순환", "큰돈이 들어왔다가 조용해진, 덜 흔들리는 정배열 종목은 오래 들고 있을수록 이긴다", fx ? fx.conds : [{ k: "sd", max: 4.2 }, ...SEED[6].conds]],
      ["u", "ai", "상승추세_눌림반등", "오르는 추세의 종목이 사흘 내려 20일선까지 눌렸을 때 사면, 추세가 이어지는 동안 오래 이긴다", up]];
    for (const k of Object.keys(SECS).filter(isLong)) {
      for (const [i, who, nm, hyp, conds] of L) S.sets.push(Object.assign(fixSet({ nm, hyp, buy: "close", conds: JSON.parse(JSON.stringify(conds)) }), { id: "l" + i + k, who, sec: k, v: 1, on: true, since: t }));
      S.sets.push({ id: "lb" + k, who: "ai", ml: "big", sec: k, nm: "큰 회사 10", hyp: "이익을 내는 가장 큰 회사 10곳은 오래 들고 있으면 이긴다 (은행·보험·증권 빼고, 달마다 첫 장날에 다시 골라 없는 것만 삼)", conds: [], miss: [], buy: "close", v: 1, on: true, since: t });
    }
    S.long1 = true;
  }
  if (!S.long1b) {   // v3.300: 같은 이름의 단타 조건식(20일선의 90~97%)이 잘못 들어가 있었음 → 시험에서 이긴 것(96~101%)으로. 산 종목이 있으면 그대로 둠
    for (const k of Object.keys(SECS).filter(isLong)) { const s = S.sets.find(x => x.id === "lu" + k); if (s && !S.tr.some(t => t.sid === s.id)) s.conds = fixSet({ conds: JSON.parse(JSON.stringify(up)) }).conds; }
    S.long1b = true;
  }
  if (!S.long2) {   // v3.301: 2년 전 시험(27번째)에서 오래 들고 있을 때 승률이 높았던 AI 조건식을 긴 리그에 추가
    const cs = [{ k: "maX", a: 20, b: 60, op: ">" }, { k: "dn", n: 3 }, { k: "gap", a: 1, b: 20, min: 96, max: 101 }, { k: "rsi", n: 14, x: 45, op: "<=" }, { k: "val", min: 50 }, { k: "cap", min: 3000, max: 100000000 }];
    for (const k of Object.keys(SECS).filter(isLong)) S.sets.push(Object.assign(fixSet({ nm: "추세눌림_3일반등", hyp: "시총 3,000억이 넘는 오르는 종목이 사흘 내려 20일선까지 눌렸을 때 사면, 짧게 팔 때보다 오래 들 때 이긴다", buy: "close", conds: JSON.parse(JSON.stringify(cs)) }), { id: "lp" + k, who: "ai", sec: k, v: 1, on: true, since: kst().date }));
    S.long2 = true;
  }
  if (!S.long3) {   // v3.302: 긴 리그에 「나쁜 것 빼기」를 붙인 조건식을 나란히 (tools/backtest/longpick·badout). 원래 것은 그대로
    const own = (id, d) => { const s = S.sets.find(x => x.id === id + "m6"); return s ? s.conds : d; };
    const L = [["g", "me", "빼기_G(0)_바닥권안정주", "튼튼하고 싼 회사라도 오래 무너진 종목은 빼야 「묵직한 한방」이 나온다", own("lg", SEED[4].conds)],
      ["f", "me", "빼기_개선 1차_테마순환", "큰돈이 들어왔다가 조용해진 종목 중 1년·3년 동안 무너지지 않은 것만 사면 덜 잃는다", own("lf", [{ k: "sd", max: 4.2 }, ...SEED[6].conds])],
      ["p", "ai", "빼기_추세눌림_3일반등", "오르다 사흘 눌린 큰 종목 중 오래 무너졌거나 많이 흔들리는 것을 빼면 더 자주 이긴다", own("lp", [{ k: "maX", a: 20, b: 60, op: ">" }, { k: "dn", n: 3 }, { k: "gap", a: 1, b: 20, min: 96, max: 101 }, { k: "rsi", n: 14, x: 45, op: "<=" }, { k: "val", min: 50 }, { k: "cap", min: 3000 }])],
      ["t", "ai", "빼기_장기추세_60선마름", "60일선이 오르는 종목이 거래가 마르며 60일선에 닿았을 때, 나쁜 것만 빼면 1년 뒤 더 자주 이긴다", [{ k: "maX", a: 59, b: 60, op: ">" }, { k: "gap", a: 1, b: 60, min: 98, max: 103 }, { k: "vr", n: 20, x: 0.7, op: "<=" }, { k: "rsi", n: 14, x: 45, op: "<=" }, { k: "val", min: 30 }, { k: "cap", min: 3000, max: 300000 }]]];
    for (const k of Object.keys(SECS).filter(isLong)) for (const [i, who, nm, hyp, conds] of L)
      S.sets.push(Object.assign(fixSet({ nm, hyp, buy: "close", conds: [{ k: "nobad" }, ...JSON.parse(JSON.stringify(conds)).slice(0, 11)] }), { id: "ln" + i + k, who, sec: k, v: 1, on: true, since: kst().date }));
    S.long3 = true;
  }
  if (!S.nobig1) {   // v3.313: 사용자의 영웅문 조건식에 일부러 켜 둔 「대주가능종목 제외」가 빠져 있었음 → 내 조건식 모두에 넣음. 산 종목이 있으면 고치기와 같이 새 버전(옛 버전은 꺼서 성적과 함께 남김)
    const t = kst().date;
    for (const s of S.sets.filter(x => x.who === "me" && x.on && !x.ml && x.conds.length < 12 && !x.conds.some(c => c.k === "nobig"))) {
      const conds = [...s.conds, { k: "nobig" }];
      if (!S.tr.some(x => x.sid === s.id)) { s.conds = conds; continue; }
      const id0 = s.id.replace(/v\d+$/, ""); let v = (s.v || 1) + 1; while (S.sets.some(x => x.id === id0 + "v" + v)) v++;
      s.on = false; s.until = t;
      S.sets.push(Object.assign({}, s, { nm: String(s.nm).replace(/ v\d+$/, "") + " v" + v, id: id0 + "v" + v, conds, v, on: true, since: t, from: s.id, until: undefined }));
    }
    for (const s of S.sets) if (s.on && isLong(s.sec) && /^G\(0\)/.test(s.nm)) s.hyp = G0_HYP;
    S.nobig1 = true;
  }
  if (!S.roe1) {   // v3.315: 1년 리그에 「개선 1차 + 기준」을 나란히 (사용자 12/26 「적용」). 원래 「개선 1차」는 그대로. 채점은 2029-01-02 한 번 (시험 109번째, 합격선은 첫 거래 전에 잠금)
    const o = S.sets.find(x => x.who === "me" && x.on && !x.ml && x.sec === "y1" && /^개선 1차/.test(x.nm)), cs = o ? o.conds : [{ k: "sd", max: 4.2 }, ...SEED[6].conds, { k: "nobig" }];
    S.sets.splice(o ? S.sets.indexOf(o) + 1 : S.sets.length, 0, Object.assign(fixSet({ nm: "개선 1차 + 기준(국채 금리)", hyp: "덜 흔들리는 2단계 종목 중 국채 이자보다 잘 버는 회사(ROE ≥ 국채 10년)만 1년 들면 더 자주 이긴다", buy: "close", conds: [...JSON.parse(JSON.stringify(cs)).filter(c => c.k !== "roe").slice(0, 11), { k: "roe" }] }),
      { id: "lry1", who: "me", sec: "y1", v: 1, on: true, since: kst().date, tip: ROE_TIP }));
    S.roe1 = true;
  }
  if (!S.rb1) {   // v3.316: 1년 리그에 새로 지은 조건식 둘과 반반 (사용자 12/26 「응」). 다른 조건식은 그대로. 규칙·풀이는 stockrb.js, 합격선은 시험 115번째(첫 거래 전에 잠금)
    const i = S.sets.findIndex(x => x.id === "lry1");
    S.sets.splice(i >= 0 ? i + 1 : S.sets.length, 0, ...RB_SETS.map(({ id, ml, who, nm, hyp }) => ({ id, ml, who, nm, hyp, sec: "y1", conds: [], miss: [], buy: "close", v: 1, on: true, since: kst().date })));
    S.rb1 = true;
  }
  if (!S.off1) { offAi(S, kst().date, isLong, condKey); S.off1 = true; }   // v3.317: 과거로 재 보니 손해인 짧은 AI 조건식과 1년·2년의 상승추세_눌림반등 끄기 (시험 121번째, 사용자 12/26 「응」). 6개월 리그는 그대로
  if (!S.rx1) {   // v3.319: 연구에서 나온 「확인 전」 조건식 셋 (사용자 12/26 「연구 결과에서 나온 것만 올려 줘」)
    for (const { id, ml, who, sec, nm, hyp } of RX_SETS) { const i = S.sets.findIndex(x => x.id === "lrbh"); S.sets.splice(sec === "y1" && i >= 0 ? i + (id === "lrx2" ? 2 : 1) : S.sets.length, 0, { id, ml, who, nm, hyp, sec, conds: [], miss: [], buy: "close", v: 1, on: true, since: kst().date }); }
    S.rx1 = true;
  }
  return S;
}

/* ---------- 네이버 ---------- */
async function nget(ctx, url) {
  if (ctx.used >= BUDGET) throw new Error("budget");
  ctx.used++;
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error("naver " + r.status);
  return r.json();
}
const BAD = /스팩|우$|우B$|우C$|\(전환\)/;
async function rowsOf(ctx, code, n) {
  const a = await nget(ctx, NAVER + "/stock/" + code + "/price?pageSize=" + (n || ROWS) + "&page=1");
  const rows = (Array.isArray(a) ? a : []).map(x => ({ d: String(x.localTradedAt || "").slice(0, 10), o: num(x.openPrice), hi: num(x.highPrice), lo: num(x.lowPrice), c: num(x.closePrice), v: num(x.accumulatedTradingVolume) || 0, df: num(x.compareToPreviousClosePrice) }))
    .filter(x => x.d && x.c).sort((a, b) => (a.d < b.d ? -1 : 1));
  /* v3.282: 2026-09 중순부터 네이버 일별 종가는 대체거래소(저녁 8시까지) 값. 정규장 종가 = 다음 날 값 − 다음 날의 전일 대비 (야후 종가와 맞춰 확인) */
  for (const x of rows) { if (!(x.o > 0)) x.o = null; if (!(x.hi > 0)) x.hi = Math.max(x.c, x.o || 0); if (!(x.lo > 0)) x.lo = x.o ? Math.min(x.c, x.o) : x.c; }   // v3.288: 네이버가 시가·저가를 0으로 주는 날이 있음 (한국피아이엠 12/23) → 없는 값으로
  const raw = rows.map(x => x.c);
  for (let i = 0; i < rows.length - 1; i++) { const p = rows[i + 1].df == null ? null : raw[i + 1] - rows[i + 1].df; if (rows[i].d >= "2026-09-01" && p > 0 && Math.abs(p / raw[i] - 1) < 0.15) rows[i].c = p; }
  return rows;
}
/* ---------- 위험한 종목 거르기 (v3.283): 하루 흔들림 σ(20일) · 대주주 매도 · 수사. 뉴스 제목으로 봄 (Naver 뉴스 최근 40개) ---------- */
const SDMAX = 7, NEWS_SELL = 45, NEWS_LAW = 180;   // σ 7%는 「시험 중」: 2023-04 뒤에는 −1.1%p였지만 안 본 2020-04~2023-03에는 −0.17%p뿐(점검 100번째). 거른 종목을 따로 채점해 판정. 며칠 전 뉴스까지 볼지
const R_SELL = /블록딜|시간외\s?대량|오버행|(지분|주식|구주|물량)[^,…·]{0,12}(매각|처분|현금화|매도|팔)|(매각|처분)[^,…·]{0,6}(지분|주식)|보호예수\s?(해제|풀)|락업\s?해제|교환사채/;
const R_LAW = /압수\s?수색|검찰|경찰|금감원.{0,8}(조사|고발|제재)|구속|기소|분식|횡령|배임|주가\s?조작|시세\s?조종|부풀리기|허위\s?공시|매출\s?의혹|미공개\s?정보/;
const R_CLEAR = /무혐의|무죄|불기소|혐의\s?없/;
function sdOf(c) {   // 최근 20일 하루 등락의 표준편차(%)
  if (c.length < 21) return null;
  const r = []; for (let i = c.length - 20; i < c.length; i++) r.push(c[i] / c[i - 1] - 1);
  const m = r.reduce((a, x) => a + x, 0) / 20; return Math.round(Math.sqrt(r.reduce((a, x) => a + (x - m) * (x - m), 0) / 19) * 1000) / 10;
}
/* 뉴스 한 건이 걸리는 이유. 이름이 제목에 없으면 「자회사 지분 매각」류만 봄 (다른 회사 이야기를 함께 실은 기사 때문) */
export function newsRisk(title, name, days) {
  const t = String(title || "");
  if (days < 0 || R_CLEAR.test(t)) return "";
  const nm = t.includes(name);
  if (days <= NEWS_LAW && nm && R_LAW.test(t)) return "수사·의혹";
  if (days <= NEWS_SELL && R_SELL.test(t) && (nm || /자회사[^,…·]{0,6}지분/.test(t))) return "대주주·큰 물량 매도";
  return "";
}
async function riskOf(ctx, code, name, today) {   // 요청 2번. 그날 장 마감(15:30)까지 나온 기사만
  if (ctx.used >= BUDGET - 2) throw new Error("budget");
  const cut = today.replace(/-/g, "") + "1530";
  try {
    const ps = await Promise.all([1, 2].map(p => nget(ctx, NAVER + "/news/stock/" + code + "?pageSize=20&page=" + p)));
    for (const g of ps.flat()) for (const i of (g && g.items) || []) {
      const d = String(i.datetime || ""); if (d.length < 8 || d > cut) continue;
      const t = String(i.titleFull || i.title || "").replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
      const why = newsRisk(t, name, (Date.parse(today) - Date.parse(d.slice(0, 4) + "-" + d.slice(4, 6) + "-" + d.slice(6, 8))) / 864e5);
      if (why) return why + ": " + t.slice(0, 60) + " (" + d.slice(4, 6) + "/" + d.slice(6, 8) + ")";
    }
    return "";
  } catch (e) { if (/budget/.test(String(e))) throw e; return null; }   // null = 뉴스를 못 받음 → 거르지 않음
}
async function fundOf(ctx, F, code, today) {
  const f = F[code];
  if (f && f.at && (Date.parse(today) - Date.parse(f.at)) / 864e5 < 7) return f;
  const out = { at: today, pbr: null, res: null };
  try { const o = await nget(ctx, NAVER + "/stock/" + code + "/integration"); const p = ((o && o.totalInfos) || []).find(x => x.code === "pbr"); out.pbr = p ? num(p.value) : null; } catch (e) { if (/budget/.test(e.message)) throw e; }
  try {
    const o = await nget(ctx, NAVER + "/stock/" + code + "/finance/annual"); const fi = (o && o.financeInfo) || {};
    const row = (fi.rowList || []).find(r => r.title === "유보율"), keys = (fi.trTitleList || []).filter(t => t.isConsensus !== "Y").map(t => t.key);
    if (row && row.columns) for (const k of keys.reverse()) { const val = row.columns[k] && num(row.columns[k].value); if (val != null) { out.res = val; break; } }
  } catch (e) { if (/budget/.test(e.message)) throw e; }
  F[code] = out; return out;
}

/* 기준 (v3.315): ROE = 순이익 ÷ 자기자본, 사업보고서에서 뽑아 둔 evtroe.js(시험과 같은 셈). 자본잠식이면 -999. 거기 없거나 새 사업보고서가 나올 때(다다음 해 4월)가 지나도 새로 뽑지 않았으면 네이버의 최근 결산 ROE */
async function roeFor(ctx, F, code, today) {
  const x = today < (ROE_Y + 2) + "-04-01" ? roeOf(code) : null;
  if (x) return x.r == null ? -999 : x.r;
  const key = "roe:" + code, f = F[key]; if (f && (Date.parse(today) - Date.parse(f.at)) / 864e5 < 7) return f.v;
  let v = null;
  try {
    const o = await nget(ctx, NAVER + "/stock/" + code + "/finance/annual"), fi = (o && o.financeInfo) || {}, row = (fi.rowList || []).find(r => r.title === "ROE");
    const k = (fi.trTitleList || []).filter(t => t.isConsensus !== "Y").map(t => t.key).pop(); if (row && row.columns && row.columns[k]) v = num(row.columns[k].value);
  } catch (e) { if (/budget/.test(e.message)) throw e; return null; }
  F[key] = { at: today, v }; return v;
}
/* 국채 10년 금리(%): 하루 한 번 네이버. 못 받으면 지난 값, 그것도 없으면 evtroe.js 에 적어 둔 값 */
async function k10Of(ctx, F, today) {
  const f = F["k10:"]; if (f && f.at === today) return f.v;
  try { const o = await nget(ctx, "https://api.stock.naver.com/marketindex/bond/KR10YT%3DRR"), v = num(o && o.closePrice); if (v > 0 && v < 20) { F["k10:"] = { at: today, v }; return v; } } catch (e) { if (/budget/.test(e.message)) throw e; }
  return f ? f.v : BOND.r;
}

/* v3.299: 산 날의 줄 하나만 받기 (off = 그 뒤로 지난 거래일 수). 값은 지금 기준으로 고쳐진 값이라 분할이 있어도 맞음 */
async function rowAt(ctx, code, d, off) {
  for (const pg of [Math.floor(off / ROWS) + 1, Math.floor(off / ROWS)]) {
    if (pg < 1) continue;
    const a = await nget(ctx, NAVER + "/stock/" + code + "/price?pageSize=" + ROWS + "&page=" + pg), x = (Array.isArray(a) ? a : []).find(y => String(y.localTradedAt || "").slice(0, 10) === d);
    if (x) return { d, o: num(x.openPrice), c: num(x.closePrice) };
  }
  return null;
}
/* ---------- 나쁜 것 빼기 (v3.302, tools/backtest/longpick·badout) ----------
   거래대금(20일 평균) 10억·1,000원 이상, 240거래일 넘은 종목을 달마다 한 번 줄 세워 ①240일 하루 흔들림 큰 쪽 ②12개월 수익(최근 1달 뺌) 낮은 쪽 ③3년 수익 낮은 쪽
   30%에 하나라도 들면 나쁜 것. 종목마다 요청 6번이라 장 마감 일이 끝난 뒤 남는 몫으로 하루 이틀에 걸쳐 만듦. 새 목록이 다 될 때까지는 지난달 목록을 씀
   KV stk:lt = { m 달, ok { 종목: 1 } } · stk:ltw = 만드는 중인 것 */
export function badStat(c, c3) {   // c = 최근 것부터 종가 241개 이상, c3 = 720거래일 전 종가(없으면 null)
  if (c.length < 241) return null;
  const r = []; for (let i = 0; i < 240; i++) { const x = c[i] / c[i + 1] - 1; r.push(Math.abs(x) > 0.35 ? 0 : x); }   // ±35%를 넘으면 분할·자료 오류로 봄
  const m = avg(r), sd = Math.sqrt(r.reduce((a, x) => a + (x - m) * (x - m), 0) / 239), r5 = x => Math.round(x * 1e5) / 1e5;
  return [r5(sd), r5(r.slice(20).reduce((a, x) => a * (1 + x), 1) - 1), c3 ? r5(c[0] / c3 - 1) : null];
}
export function badCut(R) {   // R = { 종목: [σ, 12달, 3년] } → 남길 종목
  const ks = Object.keys(R), bad = new Set();
  [1, -1, -1].forEach((sg, j) => { const L = ks.filter(k => R[k][j] != null).sort((a, b) => sg * (R[a][j] - R[b][j])); L.forEach((k, i) => { if ((i + 1) / L.length >= 0.7) bad.add(k); }); });
  return Object.fromEntries(ks.filter(k => !bad.has(k)).map(k => [k, 1]));
}
async function badStep(env, ctx, S, now, note) {
  const mon = now.date.slice(0, 7); if ((S.lt && S.lt.m === mon) || ctx.used > BUDGET - 12 || !S.sets.some(s => s.on && (s.conds || []).some(c => c.k === "nobad"))) return "";
  let W = await getJ(env, "stk:ltw", null);
  if (!W || W.m !== mon) {
    const snap = await getJ(env, "stk:snap", { s: {} });
    W = { m: mon, i: 0, e: 0, L: Object.keys(snap.s).filter(c => snap.s[c][2] >= 5 && snap.s[c][0] >= 1000).sort(), r: {} };
    if (W.L.length < 300) return "";
  }
  const page = async (c, p) => { const a = await nget(ctx, NAVER + "/stock/" + c + "/price?pageSize=60&page=" + p); return (Array.isArray(a) ? a : []).map(x => [num(x.closePrice), num(x.accumulatedTradingVolume) || 0]).filter(x => x[0]); };
  while (W.i < W.L.length && ctx.used <= BUDGET - 6) {
    const c = W.L[W.i];
    try {
      const a = await page(c, 1);
      if (a.length >= 60 && avg(a.slice(0, 20).map(x => x[0] * x[1] / 1e8)) >= 10) {
        const q = await Promise.all([2, 3, 4, 5, 13].map(p => page(c, p))), st = badStat([a, ...q.slice(0, 4)].flat().map(x => x[0]), q[4].length ? q[4][0][0] : null);
        if (st) W.r[c] = st;
      }
      W.i++; W.e = 0;
    } catch { if (++W.e >= 3) { W.i++; W.e = 0; } else break; }   // 못 받으면 다음 바퀴에 다시, 세 번 안 되면 건너뜀(그 종목은 사지 않음)
  }
  if (W.i >= W.L.length) {
    const n = Object.keys(W.r).length;
    if (n < 300) { W = { m: "" }; note("나쁜 것 목록을 못 만듦 (받은 종목 " + n + "개) → 처음부터 다시"); }
    else { const ok = badCut(W.r); await putJ(env, "stk:lt", { m: mon, ok }); S.lt = { m: mon, at: now.date, n, ok: Object.keys(ok).length }; W = { m: mon }; note("나쁜 것 목록 만듦 · " + n + "종목 중 " + S.lt.ok + "종목 남김"); }
  }
  await putJ(env, "stk:ltw", W);
  return W.L ? "나쁜 것 목록 " + W.i + "/" + W.L.length + " · " : "";
}
/* ---------- 1년 시세 요약 (v3.316, 새 조건식용) ----------
   달마다 한 번, 종목마다 요청 1번으로 1년치 종가를 받아 최고가와 1년 전 값만 남김. 장 마감 일이 끝난 뒤나 쉬는 날에 남는 몫으로 만들고, 다 될 때까지 지난 것을 씀
   KV stk:y1 = { m 달, d 마지막 거래일, r { 종목: yrPack } } · stk:y1w = 만드는 중인 것 */
async function yrStep(env, ctx, S, now, note) {
  const mon = now.date.slice(0, 7); if ((S.y1 && S.y1.m === mon) || ctx.used > BUDGET - 6 || !S.sets.some(s => s.on && /^rb/.test(s.ml || ""))) return "";
  let W = await getJ(env, "stk:y1w", null);
  if (!W || W.m !== mon || !W.L) {
    const snap = await getJ(env, "stk:snap", { d: "", s: {} });
    W = { m: mon, d: snap.d, i: 0, e: 0, L: Object.keys(snap.s).sort(), r: {} }; if (!W.d || W.L.length < 1000) return "";
  }
  const z = W.d.replace(/-/g, "");
  const from = new Date(Date.parse(W.d) - 375 * 864e5).toISOString().slice(0, 10).replace(/-/g, "");
  while (W.i < W.L.length && ctx.used < BUDGET - 1) {
    const cs = W.L.slice(W.i, W.i + Math.min(6, BUDGET - 1 - ctx.used));
    try {
      const got = await Promise.all(cs.map(c => nget(ctx, "https://api.stock.naver.com/chart/domestic/item/" + c + "/day?startDateTime=" + from + "0000&endDateTime=" + z + "0000")));
      got.forEach((o, i) => { const p = yrPack((Array.isArray(o) ? o : []).filter(x => String(x.localDate) <= z).sort((x, y) => (x.localDate < y.localDate ? 1 : -1)).map(x => num(x.closePrice)).filter(x => x > 0)); if (p) W.r[cs[i]] = p; });
      W.i += cs.length; W.e = 0;
    } catch { if (++W.e >= 3) { W.i += cs.length; W.e = 0; } else break; }   // 못 받으면 다음 바퀴에 다시, 세 번 안 되면 건너뜀
  }
  const n = W.i, tot = W.L.length;
  if (n >= tot) {
    const k = Object.keys(W.r).length;
    if (k < tot * 0.8) { W = { m: "" }; note("1년 시세를 못 만듦 (받은 종목 " + k + "개) → 처음부터 다시"); }
    else { await putJ(env, "stk:y1", { m: mon, d: W.d, r: W.r }); S.y1 = { m: mon, d: W.d, n: k }; W = { m: mon }; note("1년 시세 만듦 · " + k + "종목"); }
  }
  await putJ(env, "stk:y1w", W);
  return "1년 시세 " + n + "/" + tot + " · ";
}
/* 새 조건식 고르기: 그날 한 번. 뜯어고침은 표를 뽑은 날 뒤의 공시를 거래대금 큰 순으로 확인하며 10개를 채움 (요청 1~3번씩) */
async function rbStep(env, ctx, S, D, snap, now, note) {
  const on = S.sets.filter(s => s.on && /^rb/.test(s.ml || "")); if (!on.length) return;
  if (now.date >= RB_END) { note("새 조건식: 새 사업보고서 표로 바꿀 때까지 새로 사지 않음"); return; }
  const Y = await getJ(env, "stk:y1", null); if (!Y) { note("새 조건식: 1년 시세를 아직 못 만들어 오늘은 고르지 않음"); return; }
  const RB = await getJ(env, "stk:rb", {}); if (RB.d !== now.date || RB.k !== SH) throw new Error("budget: 시세 요약 저장을 기다리는 중");
  const F = await getJ(env, "stk:f", {}), k10 = await k10Of(ctx, F, now.date);
  const P = rbPick(RB.r, Y.r, tdays(S).filter(d => d > Y.d).length, snap.s, k10, now.date), ok = []; D.dis = D.dis || {};
  for (const x of P.a) {
    if (ok.length >= CAP_DAY) break;
    if (D.dis[x[0]] === undefined) {
      if (ctx.used > BUDGET - 4) throw new Error("budget");
      let L = [], bad = null;
      try { for (let p = 1; p <= 3; p++) { const o = await nget(ctx, NAVER + "/stock/" + x[0] + "/disclosure?pageSize=50&page=" + p); if (!Array.isArray(o)) break; L = L.concat(o); if (o.length < 50 || String(o[o.length - 1].datetime).slice(0, 10) < RB_AT) break; } bad = rbNews(x[0], L, now.date); }
      catch (e) { if (/budget/.test(String(e))) throw e; }   // 공시를 못 받으면 표에 있는 것만으로 봄
      D.dis[x[0]] = bad || "";
    }
    if (!D.dis[x[0]]) ok.push(x);
  }
  const b = P.b.map(x => [x[0], x[1], x[2] * 1e6 + x[3], null]), half = new Map([...ok.slice(0, 5), ...b.slice(0, 5)].map((x, i) => [x[0], [x[0], x[1], 100 - i, null]]));
  const by = { rb1: ok.map(x => [x[0], x[1], x[2], null]), rb2: b, rbh: [...half.values()], rbx: [...half.values()], rbr: [] };
  if (on.some(s => s.ml === "rbr")) {   // 한방 1판 − 위험 30%: 같은 순서로 내려가며 위험한 회사를 건너뜀. 표를 뽑은 날 뒤의 공시는 살 후보만 확인
    const K = riskMap(RB.r, snap.s, now.date); D.nw = D.nw || {};
    for (const x of P.all) {
      if (by.rbr.length >= CAP_DAY) break; if (K.risky(x[0])) continue;
      if (D.nw[x[0]] === undefined) { if (ctx.used > BUDGET - 4) throw new Error("budget"); D.nw[x[0]] = rxNews(await disOf(ctx, x[0], RB_AT), now.date); }
      if (!K.risky(x[0], D.nw[x[0]])) by.rbr.push([x[0], x[1], x[2] * 1e6 + x[3], null]);
    }
  }
  for (const s of on) D.acc[s.id] = by[s.ml].map(x => x.slice());
}
/* 공시 목록 (from 날짜까지, 요청 1~3번). 못 받으면 빈 목록 */
async function disOf(ctx, c, from) {
  let L = [];
  try { for (let p = 1; p <= 3; p++) { const o = await nget(ctx, NAVER + "/stock/" + c + "/disclosure?pageSize=50&page=" + p); if (!Array.isArray(o)) break; L = L.concat(o); if (o.length < 50 || String(o[o.length - 1].datetime).slice(0, 10) < from) break; } }
  catch (e) { if (/budget/.test(String(e))) throw e; }
  return L;
}
/* 밤 넘기기 (v3.319): 대상 종목의 최근 20밤을 잇고(시가는 100종목씩 한 번에) 고름. 어제까지의 기록이 없는 종목만 하나씩 받음 — 첫날은 500종목쯤이라 한 시간 남짓
   KV stk:nt = { d 날, r { 종목: [마지막 날, 밤 등락 20개] }, e { 종목: 못 받은 횟수 } } */
async function ntStep(env, ctx, S, D, snap, now, saves, note) {
  const on = S.sets.filter(s => s.on && s.ml === "nt"); if (!on.length) return;
  const RB = await getJ(env, "stk:rb", {}); if (RB.d !== now.date || RB.k !== SH) throw new Error("budget: 시세 요약 저장을 기다리는 중");
  const G = await getJ(env, "stk:nt", { r: {} }), U = Object.keys(RB.n || {}).filter(c => snap.s[c]), prev = tdays(S).filter(d => d < now.date).pop() || ""; if (G.d !== now.date) { G.d = now.date; G.e = {}; }
  const at = c => (G.r[c] ? G.r[c][0] : ""), save = () => saves.push(putJ(env, "stk:nt", G));
  try {
    const add = U.filter(c => at(c) === prev && G.r[c][1]);
    for (let i = 0; i < add.length; i += 100) {
      const o = await nget(ctx, "https://polling.finance.naver.com/api/realtime/domestic/stock/" + add.slice(i, i + 100).join(","));
      for (const x of (o && o.datas) || []) { const g = G.r[x.itemCode], c = num(x.closePrice), d = num(x.compareToPreviousClosePrice); if (!g || g[0] !== prev || c == null || d == null || String(x.localTradedAt || "").slice(0, 10) !== now.date) continue; G.r[x.itemCode] = [now.date, [...g[1], night(num(x.openPrice), c - d)].slice(-20)]; }
    }
    const todo = U.filter(c => at(c) !== now.date && (G.e[c] || 0) < 3);
    for (let i = 0; i < todo.length; i += 5) {
      if (ctx.used > BUDGET - 6) throw new Error("budget: 밤 등락 받는 중 " + (U.length - todo.length + i) + "/" + U.length);
      await Promise.all(todo.slice(i, i + 5).map(async c => {
        try { const a = await rowsOf(ctx, c, 22); if (a.length < 21 || a[a.length - 1].d !== now.date) throw new Error("짧음"); G.r[c] = [now.date, a.slice(-20).map((x, k, z) => night(x.o, a[a.length - z.length + k - 1].c))]; }
        catch (e) { if (/budget/.test(String(e))) throw e; G.e[c] = (G.e[c] || 0) + 1; }
      }));
    }
    if (U.some(c => at(c) !== now.date && (G.e[c] || 0) < 3)) throw new Error("budget: 밤 등락을 다시 받는 중");
  } catch (e) { save(); throw e; }
  for (const c of Object.keys(G.r)) if (at(c) !== now.date) delete G.r[c];
  save(); const got = U.filter(c => at(c) === now.date).length;
  if (got < U.length * 0.9) { note("밤 넘기기: 시가를 " + got + "/" + U.length + "종목만 받아 오늘은 고르지 않음"); return; }
  const L = ntPick(RB.n, G.r, snap.s); for (const s of on) D.acc[s.id] = L.map(x => x.slice());
}
/* 반반 + 위험 신호에 팔기 (v3.319): 달마다 첫 거래일 저녁에 살펴, 신호가 켜졌으면 보유 기간을 다음 거래일까지로 줄임 */
async function rxSell(env, ctx, S, D, snap, now, note) {
  const on = new Set(S.sets.filter(s => s.ml === "rbx").map(s => s.id)), ds = tdays(S), i = ds.indexOf(now.date); if (!on.size || i < 1 || ds[i - 1].slice(0, 7) === now.date.slice(0, 7)) return;
  const T = S.tr.filter(t => on.has(t.sid) && t.st === "open" && t.ed < now.date && !t.ex); if (!T.length) return;
  const RB = await getJ(env, "stk:rb", {}); if (RB.d !== now.date || RB.k !== SH) throw new Error("budget: 시세 요약 저장을 기다리는 중");
  const K = sellRank(RB.r, snap.s), first = ds.find(d => d.slice(0, 7) === ds[i - 1].slice(0, 7)); D.xs = D.xs || {}; let n = 0;
  for (const t of T) {
    if (D.xs[t.c] === undefined) {
      if (K.get(t.c) > 0.8) D.xs[t.c] = "흔들림·크기 위험이 위 20%";
      else { if (ctx.used > BUDGET - 4) throw new Error("budget: 위험 신호 살피는 중"); const from = t.ed > first ? t.ed : first; D.xs[t.c] = sellNews(await disOf(ctx, t.c, from), from, now.date); }
    }
  }
  for (const t of T) if (D.xs[t.c]) { t.ex = D.xs[t.c]; t.h = Math.min(t.h, i - ds.indexOf(t.ed) + 1); n++; }
  note("위험 신호 살핌 · " + T.length + "종목 중 " + n + "종목을 다음 거래일 종가에 팖");
}
/* 작년 영업이익·순이익이 모두 플러스인가 (큰 회사 선수용) */
const FIN_NM = /금융|은행|뱅크|지주$|생명$|화재|손해보험|해상$|증권|카드$|보험|인프라|리츠/;
async function profitOf(ctx, code) {
  try {
    const o = await nget(ctx, NAVER + "/stock/" + code + "/finance/annual"), fi = (o && o.financeInfo) || {}, k = (fi.trTitleList || []).filter(t => t.isConsensus !== "Y").map(t => t.key).pop();
    const v = nm => { const r = (fi.rowList || []).find(x => x.title === nm); return r && r.columns && r.columns[k] ? num(r.columns[k].value) : null; };
    return v("영업이익") > 0 && v("당기순이익") > 0;
  } catch (e) { if (/budget/.test(e.message)) throw e; return false; }
}

/* 대주가능종목 어림 (v3.313): 키움 기준 = 코스피200·코스닥150 가운데 증권사가 빌려줄 수 있는 종목. 코스피200은 네이버 편입종목(7일마다),
   코스닥150은 명단을 주는 곳이 없어 그날 코스닥 시총 150위로 대신함. 코스피200을 한 번도 못 받았으면 코스피도 시총 200위로 */
export function bigSet(snap, k200) {
  const top = (m, n) => Object.entries(snap.s).filter(([, v]) => v[5] === m).sort((a, b) => b[1][3] - a[1][3]).slice(0, n).map(x => x[0]);
  return new Set([...(k200 && k200.length >= 190 ? k200 : top("P", 200)), ...top("Q", 150)]);
}
async function k200Of(ctx, env, today) {
  const W = await getJ(env, "stk:k200", null);
  if (W && (Date.parse(today) - Date.parse(W.d)) / 864e5 < 7) return W.l;
  try {
    const l = new Set();
    for (let p = 1; p <= 4; p++) for (const x of await nget(ctx, NAVER + "/index/KPI200/enrollStocks?page=" + p + "&pageSize=50")) l.add(x.itemCode);
    if (l.size >= 190) { await putJ(env, "stk:k200", { d: today, l: [...l] }); return [...l]; }
  } catch {}
  return W ? W.l : null;   // 못 받으면 지난 명단
}

/* 거래일 달력 = 코스피 지수에 값이 있는 날 */
const tdays = S => Object.keys(S.idx).sort();
function nthDay(S, from, k) { const t = tdays(S), i = t.indexOf(from); return i >= 0 && t[i + k - 1] ? t[i + k - 1] : null; }

/* ---------- 한 번 돌기 ---------- */
export async function stockStep(env, manual) {
  if (!env.BACKUP) return { err: "KV 없음" };
  const now = kst(), ctx = { used: 0 }, S = await loadS(env);
  const before = JSON.stringify(S);   // 바뀐 게 없으면 저장하지 않음 (KV 쓰기 아끼기: 무료는 하루 1,000번)
  const closed = now.hm >= 15 * 60 + 45 || (now.hm >= 15 * 60 + 32 && now.hm < 15 * 60 + 40), wk = now.dow >= 1 && now.dow <= 5;
  const note = t => { S.log.unshift(now.date + " " + String(Math.floor(now.hm / 60)).padStart(2, "0") + ":" + String(now.hm % 60).padStart(2, "0") + " " + t); S.log = S.log.slice(0, 15); };
  let msg = "", shardsDone = 0, SN = null;
  /* 오늘 시세 목록. 방금 저장한 것이 아직 안 보이면(옛 날짜) 이번 바퀴는 쉬고 5분 뒤 다시 */
  const snapNow = async () => { if (!SN) { const x = await getJ(env, "stk:snap", { d: "", s: {} }); if (x.d !== now.date) throw new Error("budget: 오늘 시세 저장을 기다리는 중"); SN = x; } return SN; };
  const saves = [];
  try {
    if (!S.day || S.day.d !== now.date) S.day = { d: now.date, ph: "wait", mk: "KOSPI", pg: 1, k: 0, acc: {}, cand: [], tot: 0 };
    const D = S.day;
    if (D.ph === "wait" && wk && closed) D.ph = "list";
    if (D.ph === "wait") msg += "장 마감 뒤(평일 15:32~)에 돌아요 · ";

    /* ① 순위 목록 = 오늘 시세 (여러 번에 나눠 받음) */
    if (D.ph === "list") {
      const first = D.pg === 1 && D.mk === "KOSPI";
      const snap = first ? { d: now.date, s: {} } : await getJ(env, "stk:snap", { d: now.date, s: {} });
      if (first) {
        const old = await getJ(env, "stk:snap", null); if (old && old.d && old.d !== now.date) saves.push(putJ(env, "stk:snapP", old));
        const ix = await nget(ctx, NAVER + "/index/KOSPI/price?pageSize=30&page=1");
        for (const x of Array.isArray(ix) ? ix : []) { const d = String(x.localTradedAt || "").slice(0, 10); if (d) S.idx[d] = [num(x.openPrice), num(x.closePrice)]; }
        for (const k of Object.keys(S.idx).sort().slice(0, -760)) delete S.idx[k];   // 2년(480거래일) 보유를 세려면 길게
        if (!S.idx[now.date]) { D.ph = "rest"; note("오늘은 장이 쉬는 날"); }
      }
      while (D.ph === "list" && ctx.used < BUDGET - 2) {
        const o = await nget(ctx, NAVER + "/stocks/marketValue/" + D.mk + "?page=" + D.pg + "&pageSize=100");
        const st = (o && o.stocks) || [];
        for (const s of st) {
          if (s.stockEndType !== "stock" || BAD.test(s.stockName || "")) continue;
          if (s.tradeStopType && s.tradeStopType.name && s.tradeStopType.name !== "TRADING") continue;
          if (String(s.localTradedAt || "").slice(0, 10) !== now.date) continue;
          snap.s[s.itemCode] = [num(s.closePrice), num(s.accumulatedTradingVolume) || 0, (num(s.accumulatedTradingValue) || 0) / 100, num(s.marketValue) || 0, s.stockName, D.mk === "KOSPI" ? "P" : "Q", num(s.fluctuationsRatio)];
        }
        const total = (o && o.totalCount) || 0;
        if (!st.length || D.pg * 100 >= total) { if (D.mk === "KOSPI") { D.mk = "KOSDAQ"; D.pg = 1; } else { D.ph = "shard"; D.k = 0; } }
        else D.pg++;
      }
      if (D.ph !== "rest") { saves.push(putJ(env, "stk:snap", snap)); if (D.ph === "shard") SN = snap; }
      if (D.ph === "shard") { D.tot = Object.keys(snap.s).length; saves.push(putJ(env, "stk:u", { at: now.date, n: D.tot })); msg += "오늘 시세 " + D.tot + "종목 · "; }
    }

    /* ② 가상 거래: 산 값(걸린 날 종가, 만들 때 넣음) · 판 값(보유 기간 뒤 종가). 옛 대기 거래(wait)는 걸린 날 종가로 바꿈 */
    const rc = {}; let P = null, pDirty = false;
    const rowsC = async (code, n) => {   // 오늘 줄의 종가·거래량은 정규장 값(순위 목록)으로
      if (rc[code]) return rc[code];
      const rows = await rowsOf(ctx, code, n), z = rows[rows.length - 1];
      if (z && z.d === now.date && closed && !/^(wait|list|rest)$/.test(D.ph)) { const sn = (await snapNow()).s[code]; if (sn) { z.c = sn[0]; z.v = sn[1]; } }
      return (rc[code] = rows);
    };
    for (const t of [...S.tr.filter(t => t.w !== "blk"), ...S.tr.filter(t => t.w === "blk")]) {   // 거른 종목(blk)은 맨 나중에
      if (t.st === "closed" || ctx.used >= BUDGET - 4) continue;
      if (isLong(t.sec) && t.st === "open" && t.sp && t.spc !== now.date) {   // 액면분할·무상증자로 값이 바뀐 듯한 종목: 산 날의 값을 지금 기준으로 다시 받음
        t.spc = now.date; const e = await rowAt(ctx, t.c, t.ed, tdays(S).filter(d => d > t.ed).length); if (e && (t.b === "open" ? e.o : e.c)) { t.ep = t.b === "open" ? e.o : e.c; delete t.sp; }
      }
      if (t.st === "open" && t.aw == null && t.awc !== now.date) {   // v3.270: 산 날의 ATR(14일) × 2 = 트레일링 폭
        t.awc = now.date; const rows = await rowsC(t.c, 60), aw = atrW(rows, t.ed, t.b === "open"); if (aw != null) t.aw = aw;
      }
      const h = t.h || 5;
      const op = t.b === "open", need = t.st === "wait" ? (op ? tdays(S).find(d => d > t.sd) : t.sd) : t.xd || nthDay(S, t.ed, op ? h : h + 1);
      if (!need || need > now.date || (need === now.date && (!closed || D.ph === "wait" || D.ph === "list"))) continue;
      if (t.chk === now.date) continue;
      const rows = await rowsC(t.c, 60); t.chk = now.date; if (t.aw == null) { const aw = atrW(rows, t.ed || t.sd, op); if (aw != null) t.aw = aw; } if (!P) P = await getJ(env, "stk:p", {});
      if (t.st === "wait") { const e = op ? rows.find(x => x.d > t.sd && x.o) : t.man ? rows.find(x => x.d >= t.sd) : rows.find(x => x.d === t.sd); if (!e) continue; t.ed = e.d; t.ep = op ? e.o : e.c; t.st = "open"; }
      if (!op && t.ed < now.date) { const e = rows.find(x => x.d === t.ed); if (e) t.ep = e.c; }   // v3.286: 산 값을 정규장 종가로 (저녁에 받은 값에는 대체거래소 거래가 섞일 수 있음)
      const xd = nthDay(S, t.ed, op ? h : h + 1); t.xd = xd || "";
      const lastRow = rows[rows.length - 1];
      if (xd && lastRow && (lastRow.d >= xd || isLong(t.sec)) && (xd < now.date || closed)) {   // 긴 리그는 거래가 멈춘 종목도 마지막 값으로 끝냄
        const x = t.xo ? rows.find(r => r.d >= xd && r.o) : rows.filter(r => r.d <= xd).pop(); if (!x) continue; if (t.xo) t.xd = x.d;
        if (isLong(t.sec)) { const e = await rowAt(ctx, t.c, t.ed, tdays(S).filter(d => d > t.ed).length), v = e && (op ? e.o : e.c); if (v) t.ep = v; }
        t.xp = t.xo ? x.o : x.c; t.r = Math.round((t.xp / t.ep - 1 - COST) * 10000) / 100;   // xo = 밤 넘기기: 다음 거래일 시가에 팖
        const i0 = S.idx[t.ed], i1 = S.idx[t.xd]; t.ir = i0 && i1 && i0[op ? 0 : 1] ? Math.round((i1[t.xo ? 0 : 1] / i0[op ? 0 : 1] - 1) * 10000) / 100 : null;
        t.st = "closed"; delete t.now;
        const pc = x => (x == null ? null : Math.round((x / t.ep - 1) * 1000) / 10);
        if (!isLong(t.sec) && !t.xo) P[t.id || t.sid + "-" + t.c + "-" + t.sd] = rows.filter(r => (op ? r.d >= t.ed : r.d > t.ed) && r.d <= xd).map(r => [pc(r.o), pc(r.hi), pc(r.lo), pc(r.c)]); pDirty = true;
      } else if (lastRow) t.now = Math.round((lastRow.c / t.ep - 1) * 10000) / 100;
    }

    if (pDirty) saves.push(putJ(env, "stk:p", P));

    /* ③ 묶음별: 시세 기록 잇기(끊긴 종목은 다시 받기) + 조건 검사 */
    if (D.ph === "shard") {
      const snap = await snapNow();
      const old = tdays(S).filter(d => d < now.date).pop() === "2026-12-22" ? await getJ(env, "stk:snapP", null) : null;   // 첫날 기록은 대체거래소 거래량이 섞여 있어 그날 목록 값으로 바로잡음
      const seen = new Set(), on = S.sets.filter(s => { if (!s.on) return false; if (s.ml) return true; const k = condKey(s); if (seen.has(k)) return false; seen.add(k); return true; });   // 조건이 같은 조건식(긴 리그)은 한 번만 검사
      const LT = on.some(s => (s.conds || []).some(cd => cd.k === "nobad")) ? ((await getJ(env, "stk:lt", null)) || {}).ok || {} : {};
      const BG = on.some(s => (s.conds || []).some(cd => cd.k === "nobig")) ? bigSet(snap, await k200Of(ctx, env, now.date)) : null;
      const prevDay = tdays(S).filter(d => d < now.date).pop() || "";
      let RB = null;   // 새 조건식용 시세 요약: 묶음마다 이어 적음
      if (on.some(s => /^(rb|nt)/.test(s.ml || ""))) { RB = D.k ? await getJ(env, "stk:rb", {}) : { d: now.date, k: 0, r: {}, n: {} }; if (RB.d !== now.date || RB.k !== D.k) throw new Error("budget: 시세 요약 저장을 기다리는 중"); RB.n = RB.n || {}; }
      while (D.k < SH && shardsDone < SHARD_RUN && ctx.used < BUDGET) {
        const key = "stk:h:" + D.k, H = await getJ(env, key, {});
        const codes = Object.keys(snap.s).filter(c => shardOf(c) === D.k);
        let stop = false;
        for (const c of codes) {
          const sn = snap.s[c]; let r = H[c];
          if (r && r.length && r[r.length - 1][0] === now.date) continue;
          if (old && old.d === prevDay && old.s[c] && r && r.length && r[r.length - 1][0] === prevDay) { r[r.length - 1][2] = old.s[c][0]; r[r.length - 1][3] = old.s[c][1]; }
          if (r && r.length && r[r.length - 1][0] === prevDay) { r.push([now.date, null, sn[0], sn[1]]); if (r.length > KEEP) r.splice(0, r.length - KEEP); continue; }
          if (ctx.used >= BUDGET) { stop = true; break; }
          const rows = await rowsOf(ctx, c, ROWS); H[c] = r = rows.map(x => [x.d, x.o, x.c, x.v]);
          const z = r[r.length - 1]; if (z && z[0] === now.date) { z[2] = sn[0]; z[3] = sn[1]; }
        }
        for (const c of Object.keys(H)) if (!snap.s[c]) { const r = H[c]; if (!r.length || r[r.length - 1][0] < prevDay) delete H[c]; }
        saves.push(putJ(env, key, H));
        if (stop) break;
        const mls = on.filter(s => s.ml === "gb" || s.ml === "lv");
        for (const c of codes) {
          const r = H[c]; if (!r || r.length < 30 || r[r.length - 1][0] !== now.date) continue;
          const sn = snap.s[c], X = { c: r.map(x => x[2]), v: r.map(x => x[3]), sn: { val: sn[2], cap: sn[3] }, o: null, f: null, nb: LT[c], big: BG ? BG.has(c) : null };
          if (RB) { const q = rbRow(X.c, X.v, sn), z = ntRow(X.c, X.v, sn); if (q) RB.r[c] = q; if (z) RB.n[c] = z; }
          if (mls.length && sn[2] >= 10 && sn[0] >= 1000) {   // 머신러닝·기준 선수: 거래대금 10억·주가 1,000원 이상만, 상위 10개만 들고 감
            const f = mlFeat(X.c.slice(-61), X.v.slice(-61), sn[2]);
            if (f) for (const s of mls) { const a = (D.acc[s.id] = D.acc[s.id] || []); a.push([c, sn[4], s.ml === "gb" ? Math.round(mlScore(f) * 1e5) / 1e5 : -Math.round(f[8] * 1e5) / 1e5]); a.sort((p, q) => q[2] - p[2]); a.length = Math.min(a.length, CAP_DAY); }
          }
          for (const s of on) {
            if (s.ml) continue;
            if (!s.conds.every(cd => LAZY.has(cd.k) || test(cd, X))) continue;
            if (s.conds.some(cd => LAZY.has(cd.k))) D.cand.push([s.id, c, sdOf(X.c)]);
            else (D.acc[s.id] = D.acc[s.id] || []).push([c, sn[4], sn[2], sdOf(X.c)]);
          }
        }
        D.k++; shardsDone++; if (RB) RB.k = D.k;
      }
      if (RB && shardsDone) saves.push(putJ(env, "stk:rb", RB));
      if (D.k >= SH) D.ph = "lazy";
      msg += "묶음 " + D.k + "/" + SH + " · ";
    }

    /* ④ 시가·재무가 필요한 조건: 후보만 따로 확인 */
    if (D.ph === "lazy") {
      const snap = await snapNow(), F = await getJ(env, "stk:f", {});
      while (D.cand.length && ctx.used < BUDGET - 2) {
        const [sid, c, sd] = D.cand[0], s = S.sets.find(x => x.id === sid), sn = snap.s[c];
        if (s && sn) {
          const lazy = s.conds.filter(cd => LAZY.has(cd.k)), X = { c: [sn[0]], v: [sn[1]], sn: { val: sn[2], cap: sn[3] }, o: null, f: null };
          if (lazy.some(cd => cd.k === "yang" || cd.k === "top")) { const rows = await rowsC(c, 2); const t = rows.find(x => x.d === now.date); X.o = t ? t.o : null; X.hi = t ? t.hi : null; }
          if (lazy.some(cd => cd.k === "pbr" || cd.k === "res")) X.f = await fundOf(ctx, F, c, now.date);
          if (lazy.some(cd => cd.k === "roe")) { X.k10 = await k10Of(ctx, F, now.date); X.roe = await roeFor(ctx, F, c, now.date); }
          if (lazy.every(cd => test(cd, X))) (D.acc[sid] = D.acc[sid] || []).push([c, sn[4], sn[2], sd]);
        }
        D.cand.shift();
      }
      saves.push(putJ(env, "stk:f", F));
      if (!D.cand.length) D.ph = "risk";
    }

    /* ④-2 위험한 종목 거르기: 거래대금 큰 순으로 보며, 통과한 종목이 하루 한도(10개)를 채울 때까지 (비교용 선수는 그대로) */
    if (D.ph === "risk" && !D.ntd) {   // 밤 넘기기가 막혀도 잠긴 1년 조건식은 그날 안에 돌게: 다섯 번 틀리거나 22시 30분이 지나면 건너뜀
      try { if (now.hm < 22 * 60 + 30) await ntStep(env, ctx, S, D, await snapNow(), now, saves, note); else note("밤 넘기기: 시간이 모자라 오늘은 고르지 않음"); D.ntd = 1; }
      catch (e) { if (/budget/.test(String(e)) || (D.nte = (D.nte || 0) + 1) < 5) throw e; note("밤 넘기기: 시가를 받지 못해 오늘은 고르지 않음"); D.ntd = 1; }
    }
    if (D.ph === "risk" && !D.xsd) { await rxSell(env, ctx, S, D, await snapNow(), now, note); D.xsd = 1; }
    if (D.ph === "risk" && !D.rbd) { await rbStep(env, ctx, S, D, await snapNow(), now, note); D.rbd = 1; }
    if (D.ph === "risk") {
      D.rk = D.rk || {}; D.blk = {};
      { const one = {}; for (const s of S.sets) if (s.on && !s.ml) { const k = condKey(s); if (one[k]) { if (D.acc[one[k]]) D.acc[s.id] = D.acc[one[k]].map(x => x.slice()); } else one[k] = s.id; } }
      const bigs = S.sets.filter(x => x.on && x.ml === "big" && x.pm !== now.date.slice(0, 7));   // 큰 회사: 달마다 첫 장날
      if (bigs.length) {
        const snap = await snapNow(), L = Object.entries(snap.s).filter(([, v]) => !FIN_NM.test(v[4]) && v[2] >= 10).sort((a, b) => b[1][3] - a[1][3]).slice(0, 30), ok = []; D.big = D.big || {};
        for (const [c, v] of L) { if (ok.length >= CAP_DAY) break; if (D.big[c] === undefined) D.big[c] = await profitOf(ctx, c); if (D.big[c]) ok.push([c, v[4], v[3], null]); }
        for (const s of bigs) D.acc[s.id] = ok.map(x => x.slice());
      }
      for (const s of S.sets.filter(x => x.on && !x.ml)) {
        const got = (D.acc[s.id] || []).sort((a, b) => b[2] - a[2]), bad = []; let ok = 0;
        for (const x of got) {
          if (ok >= CAP_DAY) break;
          let why = x[3] > SDMAX ? "하루 흔들림 σ " + x[3] + "% (시험 중)" : "";
          if (!why) { if (D.rk[x[0]] === undefined) D.rk[x[0]] = await riskOf(ctx, x[0], x[1], now.date); why = D.rk[x[0]] || ""; }
          if (why) bad.push([x[0], x[1], why]); else ok++;
        }
        D.blk[s.id] = bad;
      }
      D.ph = "fin";
    }

    /* 12/23 종가도 저녁 값이라 한 번 더 훑음 (v3.286) */
    if (now.date >= "2026-12-24" && !(S.fx && S.fx.v)) S.fx = { k: 0, c: "", v: 1 };
    /* ⑤ 조건식마다 걸린 종목 → 가상 거래 */
    if (D.ph === "fin") {
      const snap = await snapNow();
      const hit = { d: now.date, by: {} };
      for (const s of S.sets.filter(x => x.on)) {
        const bl = (D.blk && D.blk[s.id]) || [], bs = new Set(bl.map(x => x[0]));
        const got = (D.acc[s.id] || []).filter(x => !bs.has(x[0]) && (s.ml || !(x[3] > SDMAX))).sort((a, b) => b[2] - a[2]);
        hit.by[s.id] = { n: got.length, list: got.slice(0, CAP_DAY).map(x => [x[0], x[1]]) };
        if (bl.length) hit.by[s.id].bl = bl.slice(0, 20);
        if (s.ml === "big" && got.length) s.pm = now.date.slice(0, 7);
        if (!isLong(s.sec)) for (const [c, n, why] of bl.slice(0, CAP_DAY)) {   // 거른 종목도 샀다고 치고 따로 채점 (거르기가 맞았는지 확인용, 성적·계좌에는 안 들어감)
          const id = "x:" + s.id, sn = snap.s[c]; if (!sn || S.tr.some(t => t.sid === id && t.c === c && t.st !== "closed")) continue;
          const op = s.buy === "open"; S.tr.push(Object.assign({ sid: id, w: "blk", sec: secOf(s.sec), h: SECS[secOf(s.sec)].hold, b: op ? "open" : "close", c, n, sd: now.date, st: "wait", why }, op ? {} : { ed: now.date, ep: sn[0], st: "open" }));
        }
        const busy = new Set(S.tr.filter(t => t.sid === s.id && t.st !== "closed").map(t => t.c));
        for (const [c, n] of hit.by[s.id].list) if (!busy.has(c) && !(s.ml === "rbx" && S.tr.some(t => t.sid === s.id && t.c === c && t.ex))) { const sn = snap.s[c], b = s.buy === "open" ? "open" : "close", T = { sid: s.id, w: s.who, sec: secOf(s.sec), h: SECS[secOf(s.sec)].hold, b, c, n, sd: now.date, st: "wait", ...longX(s.sec), ...(s.ml === "nt" ? { xo: 1 } : {}) }; if (b === "close" && sn) Object.assign(T, { ed: now.date, ep: sn[0], st: "open" }); S.tr.push(T); }
      }
      const days = tdays(S), iN = S.idx[now.date];
      for (const t of S.tr) if (isLong(t.sec) && t.st === "open" && t.ep && t.now != null && snap.s[t.c]) { const q = snap.s[t.c][0] / t.ep / (1 + t.now / 100); if (q < 0.69 || q > 1.31) t.sp = 1; }   // 하루 ±30%를 넘는 변화 = 분할 등
      for (const t of S.tr) if (t.st === "open" && t.ep && t.ed <= now.date && snap.s[t.c] && !t.sp) t.now = Math.round((snap.s[t.c][0] / t.ep - 1) * 10000) / 100;   // v3.281: 진행 중 거래의 「지금」을 날마다 그날 종가로 (전에는 파는 날에만 채워졌음)
      for (const t of S.tr) if (isLong(t.sec) && t.st === "open" && t.now != null && !t.sp && iN) {   // 중간 점검: 산 뒤 1·3·6·12개월의 수익과 코스피
        const n = days.length - 1 - days.indexOf(t.ed), i0 = S.idx[t.ed], b0 = i0 && i0[t.b === "open" ? 0 : 1]; if (!b0 || days.indexOf(t.ed) < 0) continue;
        for (const k of MARKS) if (k < t.h && n >= k && n < k + 5 && !(t.mk && t.mk[k])) (t.mk = t.mk || {})[k] = [t.now, Math.round((iN[1] / b0 - 1) * 10000) / 100];
      }
      S.hit = hit; D.ph = "done"; D.acc = {}; delete D.rk; delete D.blk; delete D.big; delete D.dis; delete D.rbd; delete D.ntd; delete D.nte; delete D.xsd; delete D.xs; delete D.nw; if (!S.rf) S.rf = now.date;
      note("조건식 돌림 · " + S.sets.filter(x => x.on).map(s => s.nm.slice(0, 8) + " " + hit.by[s.id].n).join(", "));
    }
    /* v3.289: 12/23에 판 거래는 저녁 값(대체거래소 섞임)으로 채점돼 있어, 정규장 종가로 한 번만 다시 채점 */
    else if (D.ph === "done" && now.date > "2026-12-23" && S.tr.some(redo)) {
      const PP = await getJ(env, "stk:p", {});
      for (const t of S.tr.filter(redo)) {
        if (ctx.used >= BUDGET - 2) break;
        const rows = await rowsOf(ctx, t.c, 60), op = t.b === "open", e = rows.find(x => x.d === t.ed), x = rows.find(y => y.d === t.xd); t.fx = 1;
        if (!e || !x || !(op ? e.o : e.c)) continue;
        t.ep = op ? e.o : e.c; t.xp = x.c; t.r = Math.round((x.c / t.ep - 1 - COST) * 10000) / 100;
        const pc = v => (v == null ? null : Math.round((v / t.ep - 1) * 1000) / 10), aw = atrW(rows, t.ed, op); if (aw != null) t.aw = aw;
        PP[t.id || t.sid + "-" + t.c + "-" + t.sd] = rows.filter(r => (op ? r.d >= t.ed : r.d > t.ed) && r.d <= t.xd).map(r => [pc(r.o), pc(r.hi), pc(r.lo), pc(r.c)]);
      }
      saves.push(putJ(env, "stk:p", PP)); if (!S.tr.some(redo)) note("12/23에 판 거래를 정규장 종가로 다시 채점함");
    }
    /* ⑥ v3.282: 쌓아 둔 지난 종가를 정규장 값으로 한 번 바로잡기 (그날 일이 끝난 뒤 남는 몫으로, 하루 이틀 걸림) */
    else if (D.ph === "done" && (S.fx = S.fx || { k: 0, c: "" }).k < SH) {
      const key = "stk:h:" + S.fx.k, H = await getJ(env, key, {}), L = Object.keys(H).sort().filter(c => c > S.fx.c); let ch = false;
      for (const c of L) {
        if (ctx.used >= BUDGET - 2) break;
        const m = new Map((await rowsOf(ctx, c, ROWS)).slice(0, -1).map(x => [x.d, x])); S.fx.c = c;
        for (const r of H[c]) { const x = m.get(r[0]); if (x && r[0] < now.date && r[2] !== x.c) { r[2] = x.c; ch = true; } }
      }
      if (ch) saves.push(putJ(env, key, H));
      if (!L.length || S.fx.c === L[L.length - 1]) { S.fx = { k: S.fx.k + 1, c: "", v: S.fx.v }; if (S.fx.k >= SH) note("지난 종가를 정규장 값으로 모두 바로잡음"); }
    }
    if (/^(done|rest|wait)$/.test(D.ph)) msg += await clearOwn(env, S, note);
    if (/^(done|rest)$/.test(D.ph) || (D.ph === "wait" && !wk)) { msg += await badStep(env, ctx, S, now, note); msg += await yrStep(env, ctx, S, now, note); }
    S.tr = S.tr.filter(t => t.st !== "closed" || !t.xd || (Date.parse(now.date) - Date.parse(t.xd)) / 864e5 < (isLong(t.sec) ? 1500 : 400));
    S.prog = { ph: D.ph, k: D.k, sh: SH, tot: D.tot, at: now.date, mk: D.mk, pg: D.pg };
    msg += "요청 " + ctx.used + "번 · 단계 " + D.ph;
  } catch (e) {
    msg += "멈춤: " + String((e && e.message) || e).slice(0, 80);
    if (!/budget/.test(msg)) note(msg);
  }
  await Promise.all(saves);
  if (JSON.stringify(S) !== before) await putJ(env, "stk:s", S);
  return { ok: true, msg, manual: !!manual };
}
function redo(t) { return t.st === "closed" && !t.fx && t.xd && t.xd <= "2026-12-23"; }
/* 잠금 없이 보이는 상태(/api/health): 진행 숫자만, 종목·성적은 없음 */
export async function stockHealth(env) {
  try { const S = await getJ(env, "stk:s", {}), W = await getJ(env, "stk:y1w", {}), D = S.day || {}; return { d: D.d, ph: D.ph, sets: (S.sets || []).length, y1: S.y1 ? S.y1.d : W.L ? W.i + "/" + W.L.length : "", clr: S.clr1 ? S.clr1.at : "" }; } catch (e) { return { err: String(e && e.message || e).slice(0, 80) }; }
}
export async function stockCron(env) { try { await stockStep(env, false); } catch {} }

/* ---------- 보관 (v3.318): 조건식과 매매 기록을 그대로 떠 둠. 지우기 전에 되살릴 수 있게. KV stk:arc = { at, s: stk:s 원문, p: stk:p 원문 } ---------- */
export const ARC = "stk:arc";
export async function stockArc(env) {
  const old = await getJ(env, ARC, null); if (old && old.s) return old;
  const [s, p] = await Promise.all([env.BACKUP.get("stk:s"), env.BACKUP.get("stk:p")]); if (!s) return null;
  const A = { at: new Date().toISOString(), s, p: p || "{}" }; await putJ(env, ARC, A); return A;
}

/* 선호 님·AI가 만든 조건식 지우기 (v3.319, 사용자 12/26 「내가 만든 조건식과 AI가 만든 조건식을 지워줘」). 한 번만.
   먼저 stk:arcdel 에 통째로 떠 두고, 다음 바퀴에 다시 읽어 지울 것이 하나도 빠짐없이 똑같이 들어 있을 때만 지움. 연구 조건식(ml rb·nt)·AI 예측·기준·추천은 그대로 */
export const isOwn = s => (s.who === "me" || s.who === "ai") && (!s.ml || s.ml === "big");
const tidOf = t => t.id || t.sid + "-" + t.c + "-" + t.sd;
export async function clearOwn(env, S, note) {
  if (S.clr1) return "";
  const V = S.sets.filter(isOwn), ids = new Set(V.flatMap(s => [s.id, "x:" + s.id])), T = S.tr.filter(t => ids.has(t.sid)), P = await getJ(env, "stk:p", {}), pk = T.map(tidOf).filter(k => P[k]);
  const A = await getJ(env, "stk:arcdel", null); let ok = false;
  try {
    const s0 = JSON.parse(A.s), p0 = JSON.parse(A.p), J = JSON.stringify, a = new Map(s0.sets.map(x => [x.id, J(x)])), b = new Set(s0.tr.map(x => J(x)));
    ok = V.every(x => a.get(x.id) === J(x)) && T.every(x => b.has(J(x))) && pk.every(k => J(p0[k]) === J(P[k]));
  } catch {}
  if (!ok) { await putJ(env, "stk:arcdel", { at: new Date().toISOString(), s: JSON.stringify(S), p: JSON.stringify(P) }); return "지우기 전 백업을 만듦 · "; }
  S.sets = S.sets.filter(s => !isOwn(s)); S.tr = S.tr.filter(t => !ids.has(t.sid)); if (S.hit && S.hit.by) for (const k of ids) delete S.hit.by[k]; S.rv = null;
  if (pk.length) { for (const k of pk) delete P[k]; await putJ(env, "stk:p", P); }
  S.clr1 = { at: kst().date, n: V.length, tr: T.length }; note("조건식 " + V.length + "개와 거래 " + T.length + "건을 백업하고 지움");
  return "조건식 " + V.length + "개 지움 · ";
}

/* ---------- 장중 시세 (v3.281): 화면 표시만, 사고파는 판단은 그대로 종가로 ---------- */
const LIVE = new Map();   // 종목 → { at, v }. 45초 안에는 다시 묻지 않음
async function liveOf(codes, keys) {
  /* keys: "종목.날짜.o" = 그 날짜 다음 장날 시가에 사는 거래, ".x"/".y" = 그날 시가/종가에 이미 산 거래 → [산 값, 폭, 산 날] */
  const kl = [...new Set(keys.filter(k => /^[0-9A-Z]{6}\.\d{4}-\d\d-\d\d\.[oxy]$/.test(k)))].slice(0, 15), x = {}, rc = {};
  const list = [...new Set(codes.filter(c => /^[0-9A-Z]{6}$/.test(c)))].slice(0, 30), q = {}, todo = [];
  for (const c of list) { const h = LIVE.get(c); if (h && Date.now() - h.at < 45e3) q[c] = h.v; else todo.push(c); }
  await Promise.all([0, 1, 2, 3, 4].map(async () => {
    for (let c; (c = todo.shift());) try {
      const r = await fetch(NAVER + "/stock/" + c + "/basic", { headers: UA, signal: AbortSignal.timeout(6000) }); if (!r.ok) continue;
      const o = await r.json(), p = num(o.closePrice), at = String(o.localTradedAt || ""); if (!p) continue;
      q[c] = [p, at.slice(0, 10), at.slice(11, 16), o.marketStatus === "OPEN" ? 1 : 0]; LIVE.set(c, { at: Date.now(), v: q[c] });
    } catch {}
  }));
  const ks = kl.slice();
  await Promise.all([0, 1, 2, 3, 4].map(async () => {
    for (let k; (k = ks.shift());) try {
      const [c, d, m] = k.split("."), rows = await (rc[c] || (rc[c] = rowsOf({ used: 0 }, c, 60)));
      const e = m === "o" ? rows.find(r => r.d > d && r.o) : rows.find(r => r.d === d); if (!e) continue;
      x[k] = [m === "y" ? e.c : e.o, atrW(rows, e.d, m !== "y"), e.d];
    } catch {}
  }));
  return { ok: true, q, x };
}
// 파는 날까지 남은 거래일 (아직 안 산 거래는 보유 기간 전체)
function leftOf(S, t) { const h = t.h || 5; if (!t.ed) return h; const n = tdays(S).filter(d => d >= t.ed).length; return Math.max(0, (t.b === "open" ? h : h + 1) - n); }

/* ---------- 화면에 줄 상태 ---------- */
// 규칙대로 판 수익: 매일 시가·고가·저가로 손절/익절 확인. 하루에 둘 다 닿으면 손절로 침 (순서를 모르므로 보수적으로)
/* 트레일링 폭: 산 날(시가에 사면 그 전날)까지 14일 ATR의 2배 ÷ 그날 종가. 1%~50% */
function atrW(rows, ed, op) {
  let i = rows.findIndex(r => r.d === ed); if (op) i--; if (i < 14) return null;
  let t = 0; for (let j = i - 13; j <= i; j++) { const r = rows[j], pc = rows[j - 1].c; if (r.hi == null || r.lo == null) return null; t += Math.max(r.hi - r.lo, Math.abs(r.hi - pc), Math.abs(r.lo - pc)); }
  return Math.round(Math.min(0.5, Math.max(0.01, 2 * t / 14 / rows[i].c)) * 10000) / 10000;
}
/* 종목별 폭 트레일링: 전날까지의 최고가에서 폭만큼 내려오면 팖 (시가가 선 아래면 시가에). path = 날마다 [시가,고가,저가,종가] % */
function ruleT(pp, aw, raw) {
  if (!Array.isArray(pp) || !pp.length || !aw) return raw;
  let pk = 0; const ok = x => x != null && x > -99;   // −100%는 시세가 0으로 온 날 (진짜 값이 아님)
  for (const [o, h, l] of pp) {
    const st = ((1 + pk / 100) * (1 - aw) - 1) * 100;
    if (ok(o) && o <= st) return Math.round((o - COST * 100) * 100) / 100;
    if (ok(l) && l <= st) return Math.round((st - COST * 100) * 100) / 100;
    if (h != null) pk = Math.max(pk, h);
  }
  return raw;
}
/* 1억 가상 계좌: 걸린 순서대로, 폭만큼 떨어지면 계좌의 1%를 잃는 만큼 삼(한 종목 최대 10%, 현금 안에서). 0.5%도 못 사면 건너뜀 */
function acct(S, s, trs) {
  const T = trs.filter(t => t.ep).sort((a, b) => (a.sd < b.sd ? -1 : a.sd > b.sd ? 1 : 0));
  let cash = 1e8, pk = 1e8, mdd = 0, mddW = 0, skip = 0; const op = [];
  const eqNow = () => cash + op.reduce((a, p) => a + p.amt, 0);
  const rel = upto => { for (let q = op.length - 1; q >= 0; q--) if (op[q].xd && op[q].xd <= upto) { cash += op[q].amt * (1 + op[q].rr / 100); op.splice(q, 1); }
    const e = eqNow(); if (e > pk) pk = e; if (e / pk - 1 < mdd) { mdd = e / pk - 1; mddW = pk - e; } };
  for (const t of T) {
    rel(t.sd); const e = eqNow(), w = t.aw || 0.05, amt = Math.min(e * 0.01 / w, e * 0.1, cash);
    if (amt < e * 0.005) { skip++; t.am = 0; continue; }
    t.am = Math.round(amt); if (!t.aw) t.r1 = Math.round(e * 0.01);   // v3.282: 화면의 이득·손실 금액용
    cash -= amt; op.push({ amt, xd: t.st === "closed" ? t.xd : "", rr: t.st === "closed" ? (t.rr ?? t.r) : 0, now: t.now || 0 });
  }
  rel("9999");
  { const e = eqNow(); let left = cash;   // 아직 안 산 거래: 오늘 산다면 얼마를 살지 (화면 표시만, 잔고에는 안 넣음)
    for (const t of trs) if (t.st === "wait" && !t.ep) { const amt = Math.min(e * 0.1, t.aw ? e * 0.01 / t.aw : e, left); t.am = amt < e * 0.005 ? 0 : Math.round(amt); if (!t.aw) t.r1 = Math.round(e * 0.01); left -= t.am; } }
  const bal = cash + op.reduce((a, p) => a + p.amt * (1 + p.now / 100), 0);
  const ds = Object.keys(S.idx).sort(), d0 = ds.find(d => d >= (s.since || "")), d1 = ds[ds.length - 1];
  const k = d0 && d1 && d0 < d1 ? Math.round(1e8 * S.idx[d1][1] / S.idx[d0][1]) : null;
  return { bal: Math.round(bal), ret: Math.round((bal / 1e8 - 1) * 1000) / 10, mdd: Math.round(mdd * 1000) / 10, mddW: Math.round(mddW), skip, open: op.length, k };
}
function ruleR(pp, sl, tp, raw) {
  if (!Array.isArray(pp) || !pp.length || (sl == null && tp == null)) return raw;
  for (const [o, h, l] of pp) {
    if (sl != null && o != null && o <= -sl) return Math.round((o - COST * 100) * 100) / 100;
    if (sl != null && l != null && l <= -sl) return Math.round((-sl - COST * 100) * 100) / 100;
    if (tp != null && o != null && o >= tp) return Math.round((o - COST * 100) * 100) / 100;
    if (tp != null && h != null && h >= tp) return Math.round((tp - COST * 100) * 100) / 100;
  }
  return raw;
}
function scoreOf(tr, rk) {
  const c = tr.filter(t => t.st === "closed"), ir = c.filter(t => t.ir != null), R = t => (rk ? t[rk] ?? t.r : t.r);
  const r2 = x => Math.round(x * 100) / 100, rs = c.map(R), w = rs.filter(x => x > 0), l = rs.filter(x => x <= 0);
  let eq = 0, pk = 0, mdd = 0; [...c].sort((a, b) => (a.xd < b.xd ? -1 : 1)).forEach(t => { eq += R(t); pk = Math.max(pk, eq); mdd = Math.min(mdd, eq - pk); });
  const hold = tr.filter(t => t.st === "open" && t.now != null);   // 들고 있는 것의 평가 수익률 (그날 종가 기준, 비용 빼기 전)
  return { hn: hold.length, hr: hold.length ? r2(avg(hold.map(t => t.now))) : null, n: c.length, win: w.length, avg: c.length ? r2(avg(rs)) : null, idx: ir.length ? r2(avg(ir.map(t => t.ir))) : null, open: tr.filter(t => t.st !== "closed").length,
    aw: w.length ? r2(avg(w)) : null, al: l.length ? r2(avg(l)) : null, pf: w.length && l.length && avg(l) < 0 ? r2(avg(w) / -avg(l)) : null, mdd: c.length ? r2(mdd) : null };
}
/* 긴 리그: 지금까지(안 판 것)의 코스피 비교 + 중간 점검 */
function longView(S, k) {
  const ds = tdays(S), iN = S.idx[ds[ds.length - 1]], r2 = x => Math.round(x * 100) / 100, T = S.tr.filter(t => t.sec === k && (t.w === "me" || t.w === "ai"));
  const op = T.filter(t => t.st === "open" && t.now != null && S.idx[t.ed] && S.idx[t.ed][t.b === "open" ? 0 : 1]), first = T.filter(t => t.ed).map(t => t.ed).sort()[0] || "";
  return { long: 1, hi: op.length && iN ? r2(avg(op.map(t => (iN[1] / S.idx[t.ed][t.b === "open" ? 0 : 1] - 1) * 100))) : null, first, gone: first ? ds.filter(d => d > first).length : 0,
    marks: [...MARKS.filter(m => m < SECS[k].hold), SECS[k].hold].map(m => {
      const V = w => T.filter(t => (!w || t.w === w)).map(t => (m === SECS[k].hold ? (t.st === "closed" && !t.ex ? [t.r, t.ir] : null) : t.mk && t.mk[m])).filter(Boolean), a = V("me"), b = V("ai"), c = V().filter(x => x[1] != null);
      return { m, me: a.length ? r2(avg(a.map(x => x[0]))) : null, mn: a.length, ai: b.length ? r2(avg(b.map(x => x[0]))) : null, an: b.length, ix: c.length ? r2(avg(c.map(x => x[1]))) : null };
    }) };
}
function ntSay(done, open) {
  const o = open ? " 지금 " + open + "종목을 들고 있고 다음 거래일 시가에 팔아요." : "";
  if (!done.length) return "📖 아직 끝난 거래가 없어요. 장이 열린 날 저녁에 골라요." + o;
  const a = avg(done.map(t => t.r)), k = avg(done.map(t => t.ir)), w = done.filter(t => t.r > 0).length, m = done.filter(t => t.r > t.ir).length, p = x => (x > 0 ? "+" : "") + x.toFixed(2) + "%";
  return "📖 하룻밤씩 " + done.length + "번 사고팔아 평균 " + p(a) + "(비용 뺌), 같은 밤 코스피는 " + p(k) + " → " + (a > 0 ? "비용을 내고도 남고 있어요." : "비용을 못 이기고 있어요.") + " 올랐나 " + Math.round(w / done.length * 100) + "% · 시장보다 나았나 " + Math.round(m / done.length * 100) + "%." + (done.length < 100 ? " 100번이 안 돼 아직 운일 수 있어요." : "") + o;
}
/* 새 조건식의 규칙·풀이 (늘 보이게) */
function rbView(S, s, mine) {
  const o = RB_SETS.find(x => x.ml === s.ml) || RX_SETS.find(x => x.ml === s.ml); if (!o) return {};
  const ds = tdays(S), iN = S.idx[ds[ds.length - 1]], done = mine.filter(t => t.st === "closed" && t.r != null && t.ir != null), op = mine.filter(t => t.st === "open" && t.now != null && S.idx[t.ed]);
  const say = done.length ? rbSay(done.length, avg(done.map(t => t.r)), avg(done.map(t => t.ir)), true) : rbSay(op.length, avg(op.map(t => t.now - COST * 100)), avg(op.map(t => (iN[1] / S.idx[t.ed][1] - 1) * 100)), false);
  if (s.ml === "rbx") {   // 먼저 판 것은 1년 성적이 아니므로 따로 적음
    const E = done.filter(t => t.ex), Y = done.filter(t => !t.ex), f = x => (x > 0 ? "+" : "") + x.toFixed(1) + "%";
    return { labs: o.lab, tip: o.tip, rule: o.rule, note: o.note, res: 1, say: (Y.length ? rbSay(Y.length, avg(Y.map(t => t.r)), avg(Y.map(t => t.ir)), true) : rbSay(op.length, avg(op.map(t => t.now - COST * 100)), avg(op.map(t => (iN[1] / S.idx[t.ed][1] - 1) * 100)), false))
      + (E.length ? " 위험 신호로 먼저 판 " + E.length + "개는 평균 " + f(avg(E.map(t => t.r))) + "(같은 동안 코스피 " + f(avg(E.map(t => t.ir))) + ")에 팔았어요." : "") };
  }
  if (s.ml === "nt") return { labs: o.lab, tip: o.tip, rule: o.rule, note: o.note, res: 1, say: ntSay(done, op.length) };
  return { labs: o.lab, tip: o.tip, rule: o.rule, note: o.note, res: 1, say: (kst().date >= RB_END ? "⚠️ 새 사업보고서 표로 바꿀 때까지 새로 사지 않아요. " : "") + say };
}
function view(S, P) {
  P = P || {};
  S.tr.forEach(t => { if (!t.id) t.id = t.sid + "-" + t.c + "-" + t.sd; });
  const sets = S.sets.map(s => { const ru = ruleOf(s), mine = S.tr.filter(t => t.sid === s.id); mine.forEach(t => { if (t.st === "closed") t.rr = t.xo ? t.r : ruleT(P[t.id], t.aw || 0.05, t.r); }); return Object.assign(labeled(s), rbView(S, s, mine), { near: s.ml ? null : nearOf(s, S.sets, s.sec), sl: ru.sl, tp: ru.tp, ac: acct(S, s, mine), scR: s.ml === "nt" ? null : scoreOf(mine, "rr"), sc: scoreOf(mine), hit: S.hit && S.hit.by[s.id] ? S.hit.by[s.id] : null }); });
  const secs = Object.keys(SECS).map(k => ({ k, nm: SECS[k].nm, hold: SECS[k].hold, ...(isLong(k) ? longView(S, k) : {}), meR: scoreOf(S.tr.filter(t => t.sec === k && t.w === "me"), "rr"), aiR: scoreOf(S.tr.filter(t => t.sec === k && t.w === "ai"), "rr"), sel: { y: scoreOf(S.tr.filter(t => t.sec === k && t.pk === "y")), n: scoreOf(S.tr.filter(t => t.sec === k && t.pk === "n")), all: scoreOf(S.tr.filter(t => t.sec === k && t.pk)) }, me: scoreOf(S.tr.filter(t => t.sec === k && t.w === "me")), ai: scoreOf(S.tr.filter(t => t.sec === k && t.w === "ai")),
    rm: scoreOf(S.tr.filter(t => t.sec === k && t.w === "rec")), ra: scoreOf(S.tr.filter(t => t.sec === k && t.w === "recai")),
    blk: scoreOf(S.tr.filter(t => t.sec === k && t.w === "blk")), blkS: scoreOf(S.tr.filter(t => t.sec === k && t.w === "blk" && /^하루 흔들림/.test(t.why || ""))), kept: scoreOf(S.tr.filter(t => t.sec === k && S.rf && t.sd >= S.rf && (t.w === "me" || t.w === "ai") && !/^(aml|rlv)/.test(t.sid))),
    rgap: (() => { const m = S.tr.filter(t => t.sec === k && t.w === "rec"), sd = m.map(t => t.sd).sort().pop(); return sd ? m.filter(t => t.sd === sd).length - S.tr.filter(t => t.sec === k && t.w === "recai" && t.sd === sd).length : 0; })() }));
  return { sets, secs, hitDay: S.hit ? S.hit.d : "", open: Object.keys(SECS).flatMap(k => S.tr.filter(t => t.sec === k && t.st !== "closed" && t.w !== "blk").slice(-500)).map(t => Object.assign({}, t, { left: leftOf(S, t) })), closed: S.tr.filter(t => t.st === "closed" && t.w !== "blk").slice(-40).reverse(),
    prog: S.prog, rv: S.rv, log: S.log.slice(0, 8), rules: { cost: COST * 100, goal: GOAL, cap: CAP_DAY, uni: "코스피·코스닥 전체 (ETF·ETN·스팩·우선주·거래정지 제외)" } };
}

/* ---------- AI ---------- */
function jsonOut(t) { const s = String(t || ""), a = s.indexOf("{"), b = s.lastIndexOf("}"); if (a < 0 || b <= a) return null; try { return JSON.parse(s.slice(a, b + 1)); } catch { return null; } }
const PAL = "쓸 수 있는 조건(이것만, JSON 모양 그대로):\n- " + PALETTE.join("\n- ");
const setLine = s => s.nm + " — 가설: " + s.hyp + " / 조건: " + s.conds.map(condLabel).join(", ");
async function parseText(env, text, base) {
  const q = (base ? "다음 주식 조건식을 사람의 요청대로 고쳐 주세요. 요청에 없는 조건은 그대로 두세요.\n지금 조건식(JSON): " + JSON.stringify({ nm: base.nm, hyp: base.hyp, buy: base.buy || "close", conds: base.conds }) + "\n요청: " : "다음은 한국 주식 종목을 고르는 사람의 조건식이에요. JSON으로 옮겨 주세요.\n조건식: ")
    + String(text).slice(0, 800) + "\n\n아래 목록의 조건만 쓰세요. 목록으로 못 옮기는 조건은 miss에 한국어로 짧게 적고 빼세요.\n" + PAL
    + '\n\n출력은 JSON 하나만: {"nm":"이름","hyp":"가설 한 문장","buy":"close","conds":[...],"miss":["..."]}' + "\n(buy: 사는 때. 사람이 다음 날 아침·장 초반·시가에 산다고 하면 \"open\", 아니면 \"close\"(걸린 날 종가). 고칠 때 말이 없으면 지금 값 유지)";
  const r = await plainAsk(env, q);
  if (r.err) return { err: r.err };
  const s = fixSet(jsonOut(r.text));
  return s ? { ok: true, cs: labeled(s) } : { err: "조건식을 읽지 못했어요. 조금 더 구체적으로 적어 주세요." };
}
async function makeAi(env, S, sec) {
  const sc = SECS[secOf(sec)], mine = S.sets.filter(s => s.who === "me" && s.on && secOf(s.sec) === secOf(sec)), made = S.sets.filter(s => s.who === "ai" && !s.ml && secOf(s.sec) === secOf(sec)).slice(-8);
  const q = "한국 주식(코스피·코스닥 전체)의 「" + sc.nm + "」 리그에 낼 조건식을 하나 만들어 주세요. 규칙: 장 마감 뒤 조건에 걸린 종목을 사는데, 사는 때는 조건식이 정한다 — buy close=걸린 날 종가, open=다음 날 시가. 약 " + sc.hold + "거래일 보유 뒤 종가에 판다(비용 0.3%). 같은 기간 코스피보다 나은 성과가 목표.\n"
    + "조건식 규칙: 가설 한 문장 + 조건 3~7개. 하루 결과가 대략 3~15종목이 되도록. 거래대금 조건(val)은 꼭 넣고 30억 이상. 보유 기간 " + sc.hold + "일에 맞는 가설로. 사람이 읽고 이해할 수 있는 조건만.\n"
    + (mine.length ? "같은 리그의 상대(사람) 조건식과는 다른 가설로 겨뤄야 해요:\n" + mine.map(setLine).join("\n") + "\n" : "")
    + (made.length ? "아래는 이미 만든 AI 조건식이에요. 조건이 이것들과 완전히 똑같은 조건식은 내지 마세요:\n" + made.map(setLine).join("\n") + "\n" : "")
    + PAL + '\n\n출력은 JSON 하나만: {"nm":"짧은 이름(15자 이내)","hyp":"가설 한 문장","buy":"close 또는 open","conds":[...]}';
  let dup = null;
  for (let i = 0; i < 2; i++) {   // 이미 있는 것과 완전히 같으면 한 번 더 시킴
    const r = await plainAsk(env, q + (dup ? "\n\n방금 낸 조건식은 이미 있는 「" + dup.nm + "」과 조건이 똑같아요. 다른 조건식을 내 주세요." : ""));
    if (r.err) return { err: r.err };
    const s = fixSet(jsonOut(r.text));
    if (!s) return { err: "AI 조건식을 만들지 못했어요. 다시 눌러 주세요." };
    dup = dupOf(s, S.sets, sec);
    if (!dup) return { ok: true, cs: Object.assign(labeled(s), { near: nearOf(s, S.sets, sec) }) };
  }
  return { err: "이미 있는 「" + dup.nm + "」과 똑같은 조건식만 나왔어요. 다시 눌러 주세요." };
}
async function review(env, S) {
  const c = S.tr.filter(t => t.st === "closed");
  if (c.length < 3) return { err: "끝난 거래가 3건 이상 쌓이면 복기할 수 있어요" };
  const lines = S.sets.filter(s => s.on).map(s => { const sc = scoreOf(S.tr.filter(t => t.sid === s.id)); return "[" + SECS[secOf(s.sec)].nm + "] " + (s.who === "me" ? "(사람) " : s.who === "ref" ? "(기준) " : "(AI) ") + setLine(s) + " → " + sc.n + "건, 수익 " + sc.win + "건, 평균 " + sc.avg + "%, 같은 기간 코스피 " + sc.idx + "%"; });
  const q = "주식 조건식 리그(보유 기간별: 단타 1일, 1주스윙 5일, 2주스윙 10일, 1달스윙 20일, 6개월 120일, 1년 240일, 2년 480일)의 중간 성적이에요. 사람이 배울 수 있게 한국어 5문장 이내로 복기해 주세요. 리그마다 사람과 AI 중 누가 앞서는지, 건수가 적으면 운일 수 있다는 것도 솔직히 말하고, 마지막 문장은 사람 조건식 하나에 붙일 만한 개선 조건 하나를 '다음 버전 후보'로 제안하세요. 숫자는 아래 값만 쓰세요.\n"
    + lines.join("\n") + "\n최근 거래: " + c.slice(-30).map(t => { const s = S.sets.find(x => x.id === t.sid); return (s ? s.nm.slice(0, 8) : "?") + " " + t.n + " " + t.r + "% (지수 " + t.ir + "%)"; }).join(", ");
  const r = await plainAsk(env, q);
  if (r.err) return { err: r.err };
  S.rv = { at: new Date().toISOString(), text: String(r.text).trim().slice(0, 1000), n: c.length };
  return { ok: true };
}

/* ---------- /api/stock ---------- */
export async function handleStock(request, env, url) {
  if (!env.BACKUP) return { ok: false, error: "KV 없음" };
  const p = url.pathname.replace(/^\/api\/stock\/?/, "");
  if (request.method === "GET" && p === "info") return stockInfo(String(url.searchParams.get("c") || ""));
  if (request.method === "GET" && p === "live") return liveOf(String(url.searchParams.get("c") || "").split(","), String(url.searchParams.get("k") || "").split(","));
  if (request.method === "GET") return { ok: true, st: view(await loadS(env), await getJ(env, "stk:p", {})) };
  let b = {}; try { b = await request.json(); } catch {}
  if (p === "run") { const r = await stockStep(env, true); return Object.assign(r, { st: view(await loadS(env), await getJ(env, "stk:p", {})) }); }
  const S = await loadS(env), save = async () => { await putJ(env, "stk:s", S); return { ok: true, st: view(S, await getJ(env, "stk:p", {})) }; };
  const find = id => S.sets.find(s => s.id === id);
  if (p === "rec") {   // v3.271: 추천 종목 직접 넣기 → 리그의 「추천 종목」 선수, 넣은 날(장 마감 뒤면 다음 장날) 종가에 삼
    const sec = secOf(b.sec), qs = String(b.q || "").split(/[,\n/·]+/).map(x => x.trim()).filter(Boolean).slice(0, 20);
    if (!qs.length) return { ok: false, error: "종목 이름이나 번호를 적어 주세요" };
    const snap = await getJ(env, "stk:snap", { s: {} }), ctx = { used: 0 }, add = [], miss = [];
    const names = Object.entries(snap.s || {}).map(([c, v]) => [c, v[4]]);
    let set = S.sets.find(x => x.id === "rec" + sec);
    if (!set) { set = { id: "rec" + sec, who: "rec", ml: "rec", sec, nm: "📌 내 추천", hyp: "직접 넣은 추천 종목. 넣은 날 종가에 사서 조건식과 똑같이 채점하고, 같은 날 같은 수만큼 고른 AI 추천과 겨뤄요", conds: [], miss: [], buy: "close", v: 1, on: true, since: kst().date }; S.sets.push(set); }
    set.on = true;
    const now = kst(), sd = now.hm >= 15 * 60 + 30 ? (() => { const d = new Date(Date.parse(now.date) + 864e5); while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); })() : now.date;
    for (const q of qs) {
      let hit = /^\d{6}$/.test(q) ? names.find(x => x[0] === q) : names.find(x => x[1] === q) || (names.filter(x => x[1].includes(q)).length === 1 ? names.find(x => x[1].includes(q)) : null);
      if (!hit && ctx.used < 10) {
        try { const o = await nget(ctx, "https://m.stock.naver.com/front-api/search/autoComplete?query=" + encodeURIComponent(q) + "&target=stock");
          const it = ((o && o.result && o.result.items) || []).find(x => x.nationCode === "KOR" && x.category === "stock" && !x.isEtf); if (it) hit = [it.code, it.name]; } catch {}
      }
      if (!hit) { miss.push(q); continue; }
      if (S.tr.some(t => t.sid === set.id && t.c === hit[0] && t.st !== "closed")) { miss.push(hit[1] + "(이미 있음)"); continue; }
      S.tr.push({ sid: set.id, w: "rec", sec, h: SECS[sec].hold, b: "close", c: hit[0], n: hit[1], sd, st: "wait", man: 1, ...longX(sec), why: String(b.why || "").slice(0, 60) });
      add.push(hit[1]);
    }
    if (!add.length) return { ok: false, error: "못 찾았어요: " + miss.join(", ") };
    const r = await save(); return Object.assign(r, { add, miss, sd });
  }
  if (p === "recAi") {  // AI 추천: 내 추천과 같은 날, 같은 수만큼 (같은 사고파는 규칙). AI는 내 추천을 보지 않음
    const sec = secOf(b.sec), mine = S.tr.filter(t => t.w === "rec" && t.sec === sec), sd = mine.map(t => t.sd).sort().pop();
    if (!sd) return { ok: false, error: "먼저 내 추천 종목을 넣어 주세요" };
    const n = mine.filter(t => t.sd === sd).length - S.tr.filter(t => t.w === "recai" && t.sec === sec && t.sd === sd).length;
    if (n <= 0) return save();
    const snap = await getJ(env, "stk:snap", null);
    if (!snap || !snap.s || !Object.keys(snap.s).length) return { ok: false, error: "AI 추천은 장 마감 뒤 첫 시세를 받은 다음부터 할 수 있어요" };
    const cand = Object.entries(snap.s).filter(([, v]) => v[2] >= 30 && v[0] >= 1000).sort((a, b) => b[1][2] - a[1][2]).slice(0, 120);
    const sc = SECS[sec];
    const q = "한국 주식 「" + sc.nm + "」 리그예요. 규칙: " + sd + " 종가에 사서, " + (sc.long ? "" : "산 뒤 최고가에서 그 종목의 하루 평균 움직임 2배만큼 내려오면 팔고, 아니면 ") + sc.hold + "거래일 뒤 종가에 팔아요(비용 0.3%).\n"
      + "아래는 " + snap.d + " 기준 거래대금 상위 종목이에요 (코드|이름|시장|종가|등락률%|거래대금억|시총억). 이 중에서 앞으로 " + sc.hold + "거래일 동안 가장 나을 것 같은 종목을 정확히 " + n + "개 고르세요.\n"
      + "모르는 최근 뉴스나 숫자를 지어내지 말고, 업종·규모·오늘 움직임 같은 아는 근거로 판단하세요.\n"
      + cand.map(([c, v]) => [c, v[4], v[5] === "P" ? "코스피" : "코스닥", v[0], v[6] ?? "", Math.round(v[2]), Math.round(v[3])].join("|")).join("\n")
      + '\n\n출력은 JSON 하나만: {"picks":[{"code":"6자리","why":"한 줄 이유"}]}';
    const r = await plainAsk(env, q);
    if (r.err) return { ok: false, error: "AI가 답하지 못했어요: " + r.err };
    const o = jsonOut(r.text), ok = new Map(cand), got = [];
    let set = S.sets.find(x => x.id === "rai" + sec);
    if (!set) { set = { id: "rai" + sec, who: "recai", ml: "rec", sec, nm: "🤖 AI 추천", hyp: "내 추천과 같은 날 같은 수만큼, 거래대금 상위 종목 중에서 AI가 고른 종목. 내 추천은 보지 않아요", conds: [], miss: [], buy: "close", v: 1, on: true, since: kst().date }; S.sets.push(set); }
    for (const p2 of ((o && o.picks) || [])) {
      const c = String(p2.code || "").padStart(6, "0"), v = ok.get(c);
      if (!v || got.includes(c) || got.length >= n) continue;
      S.tr.push({ sid: set.id, w: "recai", sec, h: sc.hold, b: "close", c, n: v[4], sd, st: "wait", man: 1, ...longX(sec), why: String(p2.why || "").slice(0, 80) }); got.push(c);
    }
    if (!got.length) return { ok: false, error: "AI 추천을 읽지 못했어요. 다시 눌러 주세요" };
    const rr = await save(); return Object.assign(rr, { ai: got.map(c => ok.get(c)[4]) });
  }
  if (p === "parse") return parseText(env, String(b.text || ""), b.id ? find(b.id) : null);
  if (p === "ai") return makeAi(env, S, b.sec);
  if (p === "add") {   // 새 조건식 (내 것 / AI 것)
    const s = fixSet(b.cs); if (!s) return { ok: false, error: "조건식이 비어 있어요" };
    const dup = dupOf(s, S.sets, b.sec); if (dup) return { ok: false, error: "조건이 똑같은 「" + dup.nm + "」이 이미 있어요" + (dup.on ? "" : " (꺼 둔 조건식)") };
    const who = b.who === "ai" ? "ai" : "me", nm0 = s.nm; for (let i = 2; S.sets.some(x => x.nm === s.nm); i++) s.nm = nm0 + " (" + i + ")";   // 같은 이름이 있으면 (2)를 붙여 구분
    const id = (who === "ai" ? "a" : "u") + Date.now().toString(36);
    S.sets.push(Object.assign(s, { id, who, sec: secOf(b.sec), v: 1, on: true, since: kst().date })); return save();
  }
  if (p === "edit") {  // 고치면 새 버전: 옛 버전은 꺼서 성적과 함께 남기고, 새 버전은 성적 0부터
    const old = find(b.id), s = fixSet(b.cs); if (!old || !s) return { ok: false, error: "고칠 조건식을 찾지 못했어요" };
    if (old.ml) return { ok: false, error: "AI 예측·기준 선수는 고치지 않아요 (그대로 검증)" };
    old.on = false; old.until = kst().date;
    const v = (old.v || 1) + 1, base = String(old.nm).replace(/ v\d+$/, "");
    S.sets.push(Object.assign(s, { nm: base + " v" + v, id: old.id.replace(/v\d+$/, "") + "v" + v, who: old.who, sec: secOf(b.sec || old.sec), v, on: true, since: kst().date, from: old.id })); return save();
  }
  if (p === "move") {  // 리그 옮기기: 보유 기간이 달라지므로 새 버전처럼 성적을 새로
    const old = find(b.id); if (!old || old.ml || !SECS[b.sec] || old.sec === b.sec) return { ok: false, error: "옮길 수 없어요" };
    if (!S.tr.some(t => t.sid === old.id)) { old.sec = b.sec; return save(); }
    old.on = false; old.until = kst().date;
    const v = (old.v || 1) + 1, base = String(old.nm).replace(/ v\d+$/, "");
    S.sets.push({ buy: old.buy, nm: base + " v" + v, hyp: old.hyp, conds: old.conds, miss: [], id: old.id.replace(/v\d+$/, "") + "v" + v, who: old.who, sec: b.sec, v, on: true, since: kst().date, from: old.id }); return save();
  }
  if (p === "buy") {   // 사는 때 바꾸기: 규칙이 바뀌므로 거래가 있으면 새 버전
    const old = find(b.id), buy = b.buy === "open" ? "open" : "close"; if (!old || old.ml || (old.buy || "close") === buy) return { ok: false, error: "바꿀 수 없어요" };
    if (!S.tr.some(t => t.sid === old.id)) { old.buy = buy; return save(); }
    old.on = false; old.until = kst().date;
    const v = (old.v || 1) + 1, base = String(old.nm).replace(/ v\d+$/, "");
    S.sets.push({ buy, nm: base + " v" + v, hyp: old.hyp, conds: old.conds, miss: [], id: old.id.replace(/v\d+$/, "") + "v" + v, who: old.who, sec: old.sec, v, on: true, since: kst().date, from: old.id }); return save();
  }
  if (p === "rule") {   // 파는 규칙(손절·익절 %): 같은 거래로 「규칙 없이」와 나란히 다시 계산하므로 새 버전 아님. null = 없음
    const s = find(b.id); if (!s) return { ok: false, error: "없음" };
    const pick = x => (x === null || x === "" ? null : cl(x, 0.5, 50, null));
    if ("sl" in b) s.sl = pick(b.sl); if ("tp" in b) s.tp = pick(b.tp); return save();
  }
  if (p === "toggle") { const s = find(b.id); if (!s) return { ok: false, error: "없음" }; s.on = !s.on; if (!s.on) s.until = kst().date; else { delete s.until; delete s.why; } return save(); }
  if (p === "del") {   // v3.278: 조건식 삭제 — 그 조건식의 가상 거래도 함께 지움 (AI 예측·기준·추천 선수는 끄기만)
    const s = find(b.id); if (!s) return { ok: false, error: "이미 지워진 조건식이에요" };
    if (s.ml) return { ok: false, error: "비교용 선수는 지우지 않고 끄기만 해요" };
    const xs = "x:" + s.id, ids = new Set(S.tr.filter(t => t.sid === s.id || t.sid === xs).map(t => t.id || t.sid + "-" + t.c + "-" + t.sd));
    S.sets = S.sets.filter(x => x !== s); S.tr = S.tr.filter(t => t.sid !== s.id && t.sid !== xs); if (S.hit && S.hit.by) delete S.hit.by[s.id];
    const P = await getJ(env, "stk:p", {}); let ch = false; for (const k of Object.keys(P)) if (ids.has(k)) { delete P[k]; ch = true; }
    if (ch) await putJ(env, "stk:p", P);
    return save();
  }
  if (p === "pick") {   // ② 선별: 고른다(y) / 뺀다(n) + 뺀 이유. 조건식 성적은 그대로, 고른 것·뺀 것은 따로 채점
    const t = S.tr.find(x => (x.id || x.sid + "-" + x.c + "-" + x.sd) === b.id); if (!t) return { ok: false, error: "거래를 찾지 못했어요" }; if (t.w === "blk") return { ok: false, error: "거른 종목은 고르거나 뺄 수 없어요" };
    if (b.pk === "y" || b.pk === "n") { t.pk = b.pk; t.why = b.pk === "n" ? String(b.why || "").slice(0, 20) : ""; } else { delete t.pk; delete t.why; }
    return save();
  }
  if (p === "review") { const r = await review(env, S); return r.ok ? save() : { ok: false, error: r.err }; }
  return { ok: false, error: "not found" };
}

/* ---------- ② 선별 카드: 뉴스 3 · 공시 3 · 재무 + 위험 신호 (요청 3번) ---------- */
const RISKY = /투자경고|투자위험|투자주의|관리종목|거래정지|불성실공시|상장폐지|감사의견|횡령|배임|유상증자|전환사채|CB 발행|자본잠식/;
async function stockInfo(code) {
  if (!/^\d{6}$/.test(code)) return { ok: false, error: "종목 코드가 이상해요" };
  const ctx = { used: 0 }, out = { ok: true, code, news: [], dis: [], fin: null, flags: [] };
  const safe = async f => { try { return await f(); } catch { return null; } };
  const [nw, ds, fa, ig, pr] = await Promise.all([
    safe(() => nget(ctx, NAVER + "/news/stock/" + code + "?pageSize=3&page=1")),
    safe(() => nget(ctx, NAVER + "/stock/" + code + "/disclosure?pageSize=3&page=1")),
    safe(() => nget(ctx, NAVER + "/stock/" + code + "/finance/annual")),
    safe(() => nget(ctx, NAVER + "/stock/" + code + "/integration")),
    safe(() => rowsOf(ctx, code, 6)),
  ]);
  for (const g of Array.isArray(nw) ? nw : []) for (const i of g.items || []) if (out.news.length < 3) {
    const d = String(i.datetime || "");
    out.news.push({ t: String(i.title || "").replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&"), o: i.officeName || "", d: d.slice(4, 6) + "/" + d.slice(6, 8) + " " + d.slice(8, 10) + ":" + d.slice(10, 12), u: i.officeId && i.articleId ? "https://n.news.naver.com/article/" + i.officeId + "/" + i.articleId : "" });
  }
  for (const x of Array.isArray(ds) ? ds : []) out.dis.push({ t: String(x.title || "").replace(/^\(주\)\S+\s*/, ""), d: String(x.datetime || "").slice(5, 10).replace("-", "/") });
  const fi = fa && fa.financeInfo;
  if (fi && fi.rowList) {
    const cols = (fi.trTitleList || []).map(t => ({ k: t.key, nm: t.title.slice(0, 4) + (t.isConsensus === "Y" ? " 예상" : ""), est: t.isConsensus === "Y" }));
    const want = ["매출액", "영업이익", "당기순이익", "부채비율", "ROE", "PER", "PBR"];
    const rows = want.map(w => { const r = fi.rowList.find(x => x.title === w); return r ? { nm: w, v: cols.map(c => (r.columns[c.k] && r.columns[c.k].value) || "-") } : null; }).filter(Boolean);
    out.fin = { cols: cols.map(c => c.nm), rows };
    const real = cols.map((c, i) => (c.est ? -1 : i)).filter(i => i >= 0), li = real[real.length - 1];
    const val = nm => { const r = rows.find(x => x.nm === nm); return r && li != null ? num(r.v[li]) : null; };
    const op = val("영업이익"), debt = val("부채비율");
    if (op != null && op < 0) out.flags.push({ k: "적자·부채", t: "최근 결산 영업적자 (" + op + "억)" });
    if (debt != null && debt > 200) out.flags.push({ k: "적자·부채", t: "부채비율 " + debt + "% (200% 넘음)" });
  }
  if (Array.isArray(pr) && pr.length >= 6) { const r5 = Math.round((pr[pr.length - 1].c / pr[0].c - 1) * 1000) / 10; out.r5 = r5; if (r5 >= 30) out.flags.push({ k: "이미 급등", t: "5일 동안 +" + r5 + "%" }); }
  const risky = out.dis.filter(x => RISKY.test(x.t));
  if (risky.length) out.flags.push({ k: "위험 공시", t: risky[0].t });
  if (ig) {
    out.nm = ig.stockName || "";
    const ti = k => { const x = (ig.totalInfos || []).find(v => v.code === k); return x ? x.value : ""; };
    const ic = (ig.industryCompareInfo || []).slice(0, 5).map(p => ({ n: p.stockName, r: num(p.fluctuationsRatio) }));
    out.peers = ic;
  }
  return out;
}
