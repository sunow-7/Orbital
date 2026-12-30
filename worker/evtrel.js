// ORBITAL 종목선별 › 「갈림길」 (/api/evt/r): 이벤트가 일어나면 주가가 이치대로 움직이는지 본다. 지금은 이벤트 하나, 주식이 풀리는 날. 2026-12-29에 미리 적은 답 옆에 실제 등락을 적는다
// - 구입 = 12월 29일 종가에 샀다고 침, 마감 = 풀리는 날 종가, 현재 = 가장 최근 종가. 진짜 돈이 아님. 12월 29일 값이 없으면 다른 날 값으로 채우지 않는다
// - 자료는 포트폴리오 프로젝트가 공시에서 모은 59줄(51곳). 미리 적은 답은 고치지 않는다. 날짜는 공시에 적힌 예정이라 바뀔 수 있음
// - 「비슷한 회사」를 고르는 법이 자료에 없으므로 맞음·틀림을 매기지 않는다. 실제 등락과 시장(그 종목의 코스피·코스닥)과의 차이만 적는다. 「평균만」은 회사별로 보지 않고 묶음 평균만
// - 시세는 evt.js 와 같은 공공데이터포털(다음 영업일 오후에 나오는 종가). KV evt:r(시세)·evt:w(사람이 적은 「왜」)·evt:k(키움에서 받은 임시 구입 값)만 씀. 리그·미래·포트폴리오의 기록과 채점은 건드리지 않음
import { OURS, MONTH, FIN } from "./evtrel60.js";
import { VAL, CHK } from "./evtval.js";
import { WORD } from "./evtword.js";
import { api, IXP, STP, ixRows, iso, flt, ymd, dayOf, addDay, cut, hm } from "./evt.js";

const KEY = "evt:r", WHY = "evt:w", KIW = "evt:k", DAY = "evt:d", DAYP = "evt:dp", FROM = "2026-09-21", PER = 21, BUY = "2026-12-29", END = "2027-05-14", MK = { KOSPI: "코스피", KOSDAQ: "코스닥" };
// [첫날, 종목번호(글자가 섞일 수 있음), 회사, 종류, 미리 적은 답, 풀리는 양(%), 까닭·누구 것]
export const ROWS = [
  ["2026-12-30", "123840", "뉴온", "유상증자", "비슷", "39.0", "팔면 손해, 최대주주"],
  ["2026-12-30", "226330", "신테카바이오", "유상증자", "비슷", "6.7", "팔면 손해"],
  ["2026-12-30", "372800", "아이티아이즈", "유상증자", "더", "20.8", "이득 있음, 묶이지 않음, 양 20% 이상"],
  ["2027-01-04", "051780", "큐로홀딩스", "유상증자", "비슷", "11.1", "팔면 손해, 최대주주 쪽"],
  ["2027-01-05", "406820", "뷰티스킨", "유상증자", "더", "9.3", "이득 있음, 묶이지 않음, 양은 작음"],
  ["2027-01-05", "900270", "헝셩그룹", "유상증자", "비슷", "29.8", "팔면 손해, 대부분 최대주주 쪽"],
  ["2027-01-06", "0017J0", "세미티에스", "전환사채", "비슷", "2.13", "이득 10% 이하"],
  ["2027-01-06", "123010", "MSDI", "유상증자", "더", "4.3", "이득 있음, 묶이지 않음(참고)"],
  ["2027-01-06", "290660", "다이나믹솔루션", "유상증자", "비슷", "16.3", "팔면 손해"],
  ["2027-01-06", "331380", "포커스에이아이", "유상증자", "비슷", "3.2", "팔면 손해"],
  ["2027-01-06", "357880", "SKAI", "유상증자", "비슷", "30.0", "팔면 손해, 최대주주"],
  ["2027-01-06", "417860", "오브젠", "유상증자", "비슷", "4.0", "팔면 손해"],
  ["2027-01-07", "365590", "하이딥", "유상증자", "비슷", "12.8", "이득이 거의 없음"],
  ["2027-01-07", "365590", "하이딥", "전환사채", "비슷", "1.99", "팔면 큰 손해(참고)"],
  ["2027-01-08", "085660", "차바이오텍", "유상증자", "비슷", "3.1", "팔면 손해, 사업 협력"],
  ["2027-01-08", "129920", "대성하이텍", "전환주식", "더", "2.23", "이득이 큼(우선주라 참고)"],
  ["2027-01-08", "357880", "SKAI", "전환사채", "비슷", "3.92", "팔면 손해"],
  ["2027-01-11", "010130", "고려아연", "유상증자", "비슷", "11.4", "팔면 손해, 지배력이 뚜렷"],
  ["2027-01-11", "123010", "MSDI", "전환사채", "더", "4.51", "이득 40%, 투자조합"],
  ["2027-01-11", "317240", "TS트릴리온", "유상증자", "비슷", "44.5", "팔면 손해"],
  ["2027-01-11", "317530", "에피소드컴퍼니", "유상증자", "비슷", "22.6", "팔면 손해"],
  ["2027-01-11", "446840", "지슨", "유상증자", "더", "10.5", "이득 있음, 묶이지 않음"],
  ["2027-01-13", "091810", "트리니티항공", "유상증자", "비슷", "23.4", "팔면 손해, 최대주주"],
  ["2027-01-13", "377030", "비트맥스", "유상증자", "비슷", "12.6", "팔면 손해, 최대주주 쪽"],
  ["2027-01-14", "023960", "에쓰씨엔지니어링", "전환사채", "비슷", "32.29", "이득이 거의 없고, 바꾸면 최대주주가 될 수 있음"],
  ["2027-01-14", "294630", "서남", "유상증자", "비슷", "9.2", "팔면 손해"],
  ["2027-01-15", "277410", "인산가", "유상증자", "더", "12.8", "이득 있음, 묶이지 않음"],
  ["2027-01-15", "456010", "아이씨티케이", "유상증자", "비슷", "3.4", "이득은 두 배지만 팔지 않기로 약속"],
  ["2027-01-18", "000490", "대동", "유상증자", "비슷", "8.1", "팔면 손해, 최대주주"],
  ["2027-01-18", "083470", "이엠앤아이", "유상증자", "모름", "17.2", "1월 13일에 5% 보고를 보고 정함"],
  ["2027-01-18", "106240", "파인테크닉스", "유상증자", "비슷", "21.2", "이득은 있으나 최대주주이고 장 밖 계약"],
  ["2027-01-18", "123840", "뉴온", "유상증자", "비슷", "23.2", "팔면 손해, 최대주주"],
  ["2027-01-18", "138360", "앤로보틱스", "유상증자", "더", "65.0", "이득 56%"],
  ["2027-01-18", "317530", "에피소드컴퍼니", "유상증자", "비슷", "15.9", "팔면 손해, 경영 참여"],
  ["2027-01-18", "373110", "엑셀세라퓨틱스", "유상증자", "비슷", "17.4", "팔면 손해"],
  ["2027-01-18", "377480", "마음AI", "전환주식", "비슷", "2.36", "팔면 손해(우선주라 참고)"],
  ["2027-01-20", "027040", "서울전자통신", "유상증자", "더", "14.6", "이득 91%, 묶이지 않음"],
  ["2027-01-20", "180400", "DXVX", "유상증자", "비슷", "100.0", "팔면 손해, 최대주주"],
  ["2027-01-20", "331380", "포커스에이아이", "유상증자", "비슷", "7.7", "팔면 손해"],
  ["2027-01-21", "214680", "디알텍", "유상증자", "비슷", "9.2", "팔면 손해"],
  ["2027-01-22", "246690", "TS인베스트먼트", "유상증자", "비슷", "7.7", "팔면 손해"],
  ["2027-01-25", "317530", "에피소드컴퍼니", "유상증자", "비슷", "16.7", "팔면 손해"],
  ["2027-01-26", "123010", "MSDI", "유상증자", "비슷", "2.2", "팔면 손해(참고)"],
  ["2027-01-28", "453860", "에이에스텍", "유상증자", "비슷", "13.9", "팔면 손해, 경영 참여"],
  ["2027-01-04", "0039P0", "매드업", "상장 보호예수", "평균만", "5.3", "벤처투자 등"],
  ["2027-01-04", "468670", "브릴스", "상장 보호예수", "평균만", "13.5", "벤처투자·은행"],
  ["2027-01-11", "0091L0", "엔키화이트햇", "상장 보호예수", "평균만", "10.2", "벤처투자·증권사"],
  ["2027-01-18", "0012G0", "다비오", "상장 보호예수", "평균만", "11.1", "벤처투자"],
  ["2027-01-18", "471800", "에이엘로봇", "상장 보호예수", "평균만", "5.8", "벤처투자"],
  ["2027-01-20", "271160", "하나에어로", "상장 보호예수", "평균만", "10.0", "사모투자·벤처투자"],
  ["2027-01-21", "480200", "인터엑스", "상장 보호예수", "평균만", "11.0", "벤처투자·은행 등"],
  ["2027-01-22", "0013Y0", "엠에스바이오", "상장 보호예수", "평균만", "22.9", "벤처투자·개인"],
  ["2027-01-22", "273940", "데스틴파워", "상장 보호예수", "평균만", "10.4", "벤처투자·은행 등"],
  ["2027-01-25", "0015M0", "디티에스", "상장 보호예수", "평균만", "7.7", "대부분 투자회사 한 곳"],
  ["2027-01-25", "0158J0", "제논", "상장 보호예수", "평균만", "10.9", "사모투자·벤처투자"],
  ["2027-01-25", "498150", "엠비디", "상장 보호예수", "평균만", "8.7", "벤처투자"],
  ["2027-01-25", "475460", "미트박스", "상장 보호예수", "비슷", "20.8", "최대주주"],
  ["2027-01-28", "475230", "엔알비", "상장 보호예수", "비슷", "15.0", "최대주주"],
  ["2027-01-29", "0053F0", "티앤이코리아", "상장 보호예수", "평균만", "10.6", "벤처투자"]
];
async function load(env) { const t = await env.BACKUP.get(KEY); return t ? JSON.parse(t) : { v: 1, q: {}, ix: {} }; }   // 읽지 못하면 오류로 멈춘다 (빈 것으로 덮어쓰지 않게)
const save = (env, F) => env.BACKUP.put(KEY, JSON.stringify(F));

/* ---------- 갈림길 ---------- */
// 이름은 포트폴리오가 붙임(v3.335~). 자료의 「종류」와 「까닭·누구 것」 글자만으로 나누고(남는 것이 10% 이하인가를 먼저, 남을 때만 쥘 까닭을 봄), 한 갈림길에는 미리 적은 답이 한 가지만 있다 (점검 tests/rel_check.mjs)
// y = 시험하는 이치(포트폴리오가 확인한 문구). 아직 정하지 않은 묶음에는 지어내지 않는다
// 미리 적은 자료가 틀렸던 줄 (12월 29일 밤, 첫 결과 전에 포트폴리오가 찾음, 12월 30일 0시 23분에 공시 원문으로 확인). ROWS 는 그대로 두고 바뀐 것만 여기에: p = 실제로 나온 양 %, skip = 그날 나올 새 주식이 없어 결과로 세지 않음
const FIX = {
  "2026-12-30 372800 유상증자": { p: "2.1" },
  "2027-01-05 406820 유상증자": { p: "3.3" },
  "2026-12-30 226330 유상증자": { skip: 1, m: "새 주식의 상장이 2027년 2월 17일로 미뤄졌어요.", s: "그 뒤 6개월 동안 묶여요." },
  "2027-01-06 123010 유상증자": { skip: 1, m: "새 주식의 상장이 2027년 1월 28일로 미뤄졌어요.", s: "「팔아도 이익 없음」에 있는 1월 26일 줄과 같은 증자예요." },
  "2027-01-18 083470 유상증자": { skip: 1, m: "새 주식의 상장이 2027년 2월 12일과 16일로 미뤄졌어요.", s: "그래서 1월 18일 등락은 결과로 세지 않아요. 2월에 처음 팔 수 있는 날은 다시 확인한 뒤 적어요.", l: "이날 나올 새 주식 없음 (상장 2월 12일·16일로 미뤄짐)" },
};
export const FORKS = [
  { t: "팔면 이익 → 비슷한 회사보다 더 내릴 것으로 봄", y: "사람은 이득을 좇는다", w: "받은 값보다 지금 주가가 높고, 팔지 않겠다는 약속은 자료에 없어요.", no: "내릴 것으로 적은 곳이에요. 살 종목이라는 뜻이 아니에요.", say: "비슷한 회사보다 그날 더 내린다" },
  { t: "최대주주 몫·안 팔기로 약속 → 보통 날과 비슷할 것으로 봄", y: "지배력이나 약속이 돈을 이긴다", w: "최대주주이거나 안 팔기로 약속해서, 쥐고 있을 까닭이 있어요.", say: "보통 날과 비슷하다" },
  { t: "팔아도 이익 없음 → 보통 날과 비슷할 것으로 봄", y: "이득이 없으면 팔지 않는다", w: "받은 값보다 싸거나 남는 것이 10% 이하예요. 최대주주여도 여기에 넣어요.", say: "보통 날과 비슷하다" },
  { t: "벤처투자 몫이 풀림 → 비슷한 회사보다 평균 2% 더 내릴 것으로 봄", y: "약속은 정한 날에 일을 일으킨다", w: "상장할 때 묶어 둔 벤처투자 등의 몫이에요.", say: "13곳 평균으로 2%쯤 더 내린다", no: "그래프의 −1.6%p는 과거 261건의 가운데 값이고, 2%는 평균이에요.",
    // 받은 CSV에는 「평균만」이라고만 있었다. 포트폴리오가 12월 29일에 적은 답인데 보낼 때 빠졌다고 해서 그날 밤(첫 결과가 나오기 전) 덧붙임. ROWS 는 그대로
    add: "과거가 그대로라면 열 번 중 여덟 번은 −4.1~0.0% 사이예요. 회사 하나하나는 맞고 틀림을 말할 수 없어요. 포트폴리오가 12월 29일에 적은 답이고, 그날 밤에 받아 덧붙였어요." },
  { t: "이엠앤아이 유상증자 → 2월로 미뤄짐", w: "새 주식 상장이 2월 12일과 16일로 미뤄졌어요. 1월 18일에 풀리는 새 주식은 없어요. 처음 적은 날짜는 1월 18일, 답은 「모름」이었어요.", say: "모름" },
];
export const forkOf = ([, , , k, , , w]) => /1월 13일/.test(w) ? 4 : /팔면 (큰 )?손해|거의 없|10% 이하/.test(w) ? 2 : /최대주주|경영 참여|지배력|약속|사업 협력/.test(w) ? 1 : k === "상장 보호예수" ? 3 : /이득/.test(w) ? 0 : 4;

/* ---------- 구입·마감·현재 ---------- */
// 등락률을 이어 곱해 액면분할에도 맞음
const since = (q, d) => { let a = 1; for (const r of q.s) if (r[0] > BUY && r[0] <= d) a *= 1 + r[2]; return r1((a - 1) * 100); };
export function buyOf(q) { if (!q || !q.s || !(q.to >= BUY)) return null; const x = q.s.find(r => r[0] === BUY); return x && x[3] > 0 ? { p: x[1] } : { no: 1 }; }
// 공식 종가가 들어오기 전에는 사용자의 키움에서 받은 3시 반 종가를 임시로 보인다. 공식 값이 들어오면 그것을 쓰고, 다르면 키움 값(k)을 함께 돌려준다
const buyNow = (q, k) => { const b = buyOf(q); if (!k) return b; if (!b) return k.halt ? { no: 1, halt: 1 } : { p: k.p, t: 1, ...(k.h ? { h: k.h } : {}) }; return b.no ? { ...b, ...(k.halt ? { halt: 1 } : {}) } : { ...b, ...(k.p && k.p !== b.p ? { k: k.p } : {}) }; };
/* 커넥터 도구 orbital_portfolio_put 의 closes: 값은 KV에만 둔다(키움 자료는 개인 용도, 저장소는 공개). 이름으로 찾고, 전날 공식 종가에서 상·하한가(30%)를 벗어나면 받지 않는다 */
export async function relPut(env, a, now = Date.now()) {
  if (a.closes_date !== BUY) throw new Error("closes_date 는 " + BUY + " 만 받아요"); let c = a.closes; for (let i = 0; i < 3 && typeof c === "string"; i++) try { c = JSON.parse(c); } catch { break; } a = { ...a, closes: c };   // 도구 모양을 예전 것으로 기억한 쪽은 글자로 보낸다
  if (!Array.isArray(a.closes) || !a.closes.length) throw new Error("closes 를 표로 읽지 못했어요 (" + (Array.isArray(a.closes) ? "빈 표" : typeof a.closes) + ": " + cut(typeof a.closes === "string" ? a.closes : JSON.stringify(a.closes), 80) + ")");
  const F = await load(env), t = await env.BACKUP.get(KIW), K = t ? JSON.parse(t) : { p: {} }, bad = [], nm = s => String(s || "").replace(/\s/g, "").toUpperCase(); let n = 0;
  for (const x of a.closes.slice(0, 80)) {
    const r = ROWS.find(y => nm(y[2]) === nm(x && x.name)), who = cut(x && x.name, 30) || "이름 없음"; if (!r) { bad.push(who + ": 갈림길에 없는 이름"); continue; }
    if (x.halted === true) { K.p[r[1]] = { halt: 1 }; n++; continue; }
    const q = F.q[r[1]], y = q && q.s ? q.s.filter(z => z[0] < BUY).pop() : null; if (!Number.isInteger(x.price) || x.price <= 0) { bad.push(who + ": 가격이 숫자가 아님"); continue; }
    if (!y) { bad.push(who + ": 견줄 전날 종가가 없음"); continue; } if (Math.abs(x.price / y[1] - 1) > 0.301) { bad.push(who + ": 전날 종가에서 30% 넘게 벗어남"); continue; }
    K.p[r[1]] = { p: x.price, ...(/^\d{1,2}:\d{2}$/.test(x.time || "") ? { h: x.time } : {}) }; n++;
  }
  if (!n) throw new Error("넣은 것이 없어요. " + bad.join(" / ")); K.at = now; await env.BACKUP.put(KIW, JSON.stringify(K));
  return "갈림길 구입 칸에 " + n + "곳을 임시로 넣었어요." + (bad.length ? "\n넣지 못한 것: " + bad.join(" / ") : "");
}
/* 커넥터 도구 orbital_portfolio_put 의 branch_daily: 평일 저녁마다 새로 셈한 점수표와 움직인 까닭 (포트폴리오의 갈림길매일_*.json 꼴 그대로). KV에 가장 새 것 하나만.
   나눠 보내면 같은 만든_시각끼리 evt:dp 에 모으고, 51곳이 다 모이고 꼴이 맞을 때만 evt:d 를 바꾼다 (날짜가 다른 값이 섞이지 않게). branch_test 면 검사만 하고 아무것도 두지 않는다 */
export async function dailyPut(env, a, now = Date.now()) {
  let o = a.branch_daily; for (let i = 0; i < 3 && typeof o === "string"; i++) try { o = JSON.parse(o); } catch { break; }
  if (!o || typeof o !== "object" || !Array.isArray(o["회사"]) || !o["회사"].length) throw new Error("branch_daily 를 읽지 못했거나 「회사」 표가 비었어요");
  const isD = d => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d, d = String(o["종가_기준일"] || ""), t = String(o["만든_시각"] || o["셈한_시각"] || "").slice(0, 25), bad = [], odd = new Set(), c = {}, all = new Map(ROWS.map(r => [r[1], r[2]]));
  if (!isD(d) || d > dayOf(now) || d <= VAL.px) throw new Error("종가_기준일이 틀려요 (" + cut(d, 20) + "). " + VAL.px + " 뒤이고 오늘까지여야 해요"); if (!t) throw new Error("만든_시각이 있어야 해요 (나눠 보낸 것을 모으는 데 써요)");
  const P = await daily(env); if (P && d < P.d) throw new Error("이미 " + P.d + " 자료가 있어요. 더 옛날 자료는 넣지 않아요");
  const num = v => v == null || v === "" ? null : typeof v === "number" || (typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v)) ? (isFinite(Number(v)) ? Number(v) : NaN) : NaN;
  /* 되풀이되는 글은 맨 위 「글」 {번호: 글} 에 두고 번호로 쓸 수 있다. 묶음마다 그 묶음에서 쓴 번호가 있어야 한다 */
  const TX = o["글"] ?? {}; if (typeof TX !== "object" || Array.isArray(TX)) throw new Error('「글」은 {"1": "글", "2": "글"} 꼴이어야 해요'); let lost = "";
  const say = (v, n) => { if (!/^\d{1,3}$/.test(String(v ?? "").trim())) return cut(v, n); const g = Object.hasOwn(TX, String(v).trim()) ? cut(TX[String(v).trim()], n) : ""; if (!g) lost = String(v).trim(); return g; };
  const N = { 적정가격_아랫선_원: "lo", 적정가격_윗선_원: "hi", 기대햇수: "y", 주당잔존가_BPS_원: "b", 주당이익_원: "e", 하루_등락_퍼센트: "mr", 비슷한회사_가운데_퍼센트: "mx" }, S = { 조심표시: ["w", 300], 값이_없는_까닭: ["no", 200], 근거의_세기: ["s", 20], 참고: ["r", 300], 까닭: ["mt", 400], 까닭의_확실함: ["ms", 20] }, REST = ["코드", "이름", "구간", "이익을_가져온_기간", "종가_기준일", "움직인_날", "근거_링크", "셈한_시각"];
  for (const x of o["회사"].slice(0, 120)) {
    const k = String((x && x["코드"]) || "").trim(), who = all.get(k); if (!who) { bad.push(cut(k, 10) + ": 갈림길에 없는 코드"); continue; } if (c[k]) { bad.push(who + ": 두 번 나옴"); continue; }
    for (const y in x) if (!N[y] && !S[y] && !REST.includes(y)) odd.add(cut(y, 30));
    if (x["이름"] && String(x["이름"]).replace(/\s/g, "") !== who.replace(/\s/g, "")) { bad.push(who + ": 코드와 이름이 다름"); continue; } if (x["종가_기준일"] && x["종가_기준일"] !== d) { bad.push(who + ": 종가_기준일이 맨 위와 다름"); continue; }
    const z = {}; let no = ""; lost = ""; for (const y in N) { const v = num(x[y]); if (Number.isNaN(v)) no = y; else if (v != null) z[N[y]] = v; } for (const y in S) { const v = say(x[y], S[y][1]); if (v) z[S[y][0]] = v; } if (no) { bad.push(who + ": " + no + " 가 숫자가 아님"); continue; }
    if ((z.lo == null) !== (z.hi == null) || z.lo > z.hi) { bad.push(who + ": 적정가격 두 선이 틀림"); continue; }
    const G = x["구간"] == null || x["구간"] === "" ? [] : x["구간"]; if (!Array.isArray(G) || G.length > 12) { bad.push(who + ": 구간이 표가 아니거나 12줄을 넘음"); continue; }
    z.g = G.map(v => [num(v && v["초과_원"]), num(v && v["이하_원"]), say(v && v["조심표시"], 300)]); if (lost) { bad.push(who + ": 「글」에 " + lost + "번이 없음"); continue; } if (z.g.some(v => Number.isNaN(v[0]) || Number.isNaN(v[1]) || (v[0] != null && v[1] != null && v[0] >= v[1]))) { bad.push(who + ": 구간의 값이 틀림"); continue; }
    const m = String(x["움직인_날"] || ""); if (m && !isD(m)) { bad.push(who + ": 움직인_날이 날짜가 아님"); continue; } if (m) z.md = m; if (/^https:\/\/\S+$/.test(x["근거_링크"] || "")) z.mu = String(x["근거_링크"]).slice(0, 400); c[k] = z;
  }
  if (bad.length) throw new Error("이번에 보낸 것은 넣지 않았어요. 앞의 자료가 그대로 있어요. " + bad.slice(0, 20).join(" / "));
  const key = d + " " + t, sum = q => "주당잔존가 합계 " + r1(Object.values(q).reduce((n, z) => n + (z.b || 0), 0)) + ", 주당이익 합계 " + r1(Object.values(q).reduce((n, z) => n + (z.e || 0), 0)), left = q => [...all].filter(([k]) => !q[k]).map(x => x[1]), tail = odd.size ? "\n쓰지 않은 칸: " + [...odd].slice(0, 12).join(", ") : "";
  if (a.branch_test) { const m = left(c); return "시험이라 아무것도 저장하지 않았어요. 받은 " + Object.keys(c).length + "곳은 꼴이 맞아요. " + sum(c) + "." + (m.length ? " 이번에 없는 곳 " + m.length + ": " + m.join(", ") : " 51곳이 다 있어요.") + tail; }
  let q = c; if (left(c).length) { const T = await env.BACKUP.get(DAYP), W = T ? JSON.parse(T) : null; if (W && W.key === key) q = { ...W.c, ...c }; }
  const m = left(q); if (m.length) { await env.BACKUP.put(DAYP, JSON.stringify({ key, c: q })); return "모으는 중이에요: 51곳 중 " + (51 - m.length) + "곳. 화면은 아직 앞의 자료예요. 같은 종가_기준일과 만든_시각으로 남은 " + m.length + "곳을 보내 주세요: " + m.join(", ") + tail; }
  await env.BACKUP.put(DAY, JSON.stringify({ d, t: /^\d{4}-\d\d-\d\d[ T]\d\d:\d\d/.test(t) ? t.slice(0, 16).replace("T", " ") : "", at: now, c: q }));
  return "갈림길 점수표를 " + d + " 종가 기준으로 바꿨어요 (51곳). " + sum(q) + "." + tail;
}
export const daily = async env => { try { const t = await env.BACKUP.get(DAY); return t ? JSON.parse(t) : null; } catch { return null; } };   // 못 읽으면 앞의 점수표로
/* ---------- 그날의 실제 등락 ---------- */
// 풀리는 날이 쉬는 날이면 다음 거래일. 지수가 나온 날인데 종목 값이 없거나 거래량이 0이면 거래가 없던 것으로 적는다
export function result(F, d, c) {
  const q = F.q[c]; if (!q || !q.s) return null; const ix = F.ix[q.mk] || [], x = ix.find(r => r[0] >= d); if (!x) return null;
  const y = q.s.find(r => r[0] === x[0]); if (!y) return q.to > x[0] ? { d: x[0], no: 1 } : null; if (!(y[3] > 0)) return { d: x[0], no: 1 };
  const b = buyOf(q); return { d: x[0], p: y[1], ...(b && b.p ? { v: since(q, x[0]) } : {}), r: r1(y[2] * 100), ir: r1(x[1] * 100), x: r1((y[2] - x[1]) * 100), mk: MK[q.mk] };
}
const r1 = v => Math.round(v * 10) / 10;

/* ---------- 시세 ---------- */
// 그래프(풀린 뒤 60거래일)와 「현재」 값을 위해 END 까지 모든 종목을 받는다
const old = q => !q || (q.s && q.f !== FROM);   // 한 번도 못 받았거나, 받은 첫날(FROM)이 바뀌어 다시 받아야 함
export const need = (F, today) => [...new Set(ROWS.filter(([, c]) => old(F.q[c]) || today <= END).map(x => x[1]))];
export async function relPull(env, now) {
  const F0 = await load(env), today = dayOf(now), due = need(F0, today).filter(c => old(F0.q[c]) || dayOf((F0.q[c] || {}).ck || 0) !== today).slice(0, PER); if (!due.length) return { ok: true };
  const ctx = { n: 0 }, win = { beginBasDt: ymd(FROM), endBasDt: ymd(addDay(today, 1)), numOfRows: "200" }; let err = "";
  const ix = {}; for (const m in MK) { ix[m] = ixRows(await api(env, ctx, IXP, { idxNm: MK[m], ...win }), MK[m]); if (!ix[m].length) return { err: "지수시세: 받은 값이 없어요" }; }
  const got = [], todo = due.slice();   // 한꺼번에 많이 부르면 연결이 끊기므로 셋씩
  await Promise.all([0, 1, 2].map(async () => { for (let c; (c = todo.shift());) try { got.push([c, (await api(env, ctx, STP, { likeSrtnCd: c, ...win })).filter(x => String(x.srtnCd).trim().endsWith(c)).sort((a, b) => (a.basDt < b.basDt ? -1 : 1))]); } catch (e) { err = cut(e.message, 120); } }));
  const F = await load(env); F.ix = ix;
  for (const [c, L] of got) { const z = L[L.length - 1]; F.q[c] = !z ? { ...(F.q[c] || {}), ck: now, f: FROM } : { ck: now, f: FROM, nm: cut(z.itmsNm, 40), mk: String(z.mrktCtg).trim(), px: Number(z.clpr) || 0, to: iso(z.basDt), v: Number(z.trqu) || 0, s: L.map(x => [iso(x.basDt), Number(x.clpr) || 0, flt(x.fltRt), Number(x.trqu) || 0]) }; }
  F.log = err; F.tr = now; F.nil = got.length ? 0 : 1; F.upto = Object.values(F.q).map(q => q.to || "").sort().pop() || ""; await save(env, F); return err ? { err } : { ok: true };
}
// 평일 15~18시에 하루 한 번씩, 처음 받는 종목은 아무 때나 (이벤트별주가가 시세를 받는 13:30~15:00 과 15분마다의 첫 5분은 비켜 감). 하나도 못 받았으면 13분 쉰다. 돌았으면 1
export async function relCron(env, now) {
  if (!env.DATA_GO_KR_KEY) return 0; const m = hm(now), wd = new Date(now + 9 * 3600e3).getUTCDay(), today = dayOf(now); if ((m >= 810 && m < 900) || m % 15 < 5) return 0;
  const F = await load(env), day = wd > 0 && wd < 6 && m >= 900 && m < 1080;
  if (!need(F, today).some(c => old(F.q[c]) || (day && dayOf(F.q[c].ck || 0) !== today)) || (F.nil && F.tr && now - F.tr < 8e5)) return 0;
  const r = await relPull(env, now).catch(e => ({ err: cut(e.message, 120) })); if (r.err) { const T = await load(env); T.log = r.err; if (!T.tr || T.tr < now) { T.tr = now; T.nil = 1; } await save(env, T); } return 1;
}

/* ---------- 지금 가격 (보는 용도) ---------- */
// 사용자가 갈림길을 열어 둔 동안에만 51곳을 한 번에 묻는다(1분에 한 번까지). 어디에도 저장하지 않고, 구입·마감·그날 하루·실제에는 쓰지 않는다. 막히면 우회하지 않고 화면이 최근 종가로 돌아간다
let LIVE = null;
export async function relNow(now) {
  if (LIVE && now >= LIVE.at && now - LIVE.at < 5e4) return LIVE;
  try {
    const r = await fetch("https://polling.finance.naver.com/api/realtime/domestic/stock/" + [...new Set(ROWS.map(x => x[1]))].join(","), { headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" }, cf: { cacheTtlByStatus: { "200-299": 50 } }, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error("응답 " + r.status);
    const o = await r.json(), q = {}; let t = ""; for (const x of (o && o.datas) || []) { const p = Number(x.closePriceRaw), d = String(x.localTradedAt || "").slice(0, 16), h = x.tradeStopType && x.tradeStopType.name === "HALTED"; if (!(p > 0) || !d) continue; q[x.itemCode] = h ? { h: 1 } : { p }; if (!h && d > t) t = d; }
    if (!t) throw new Error("받은 값이 없어요"); return (LIVE = { ok: true, at: now, t, q });
  } catch (e) { return { ok: false, error: cut(e.message, 80) }; }
}

/* ---------- 화면에 보낼 것 ---------- */
// 액면분할 등으로 주가의 단위가 바뀌었으면, 지금 가격과 견줄 산 값(a)을 새 단위로
const split = (q, p) => { let a = 1; for (const r of q.s) if (r[0] > BUY) a *= 1 + r[2]; const f = q.px / (p * a); return Math.abs(f - 1) > 0.03 ? { a: p * f } : {}; };
export function relView(F, now, W = {}, K = {}) {
  const kp = K.p || {};
  const L = ROWS.map(x => { const [d, c, n, k, a, p, w] = x; return { d, c, n, k, a, p, w, f: forkOf(x), ref: /참고/.test(w) ? 1 : 0, e: fin(x), ...(WORD.r[pk(x)] ? { y: WORD.r[pk(x)] } : {}), ...(z => z ? { fix: z } : {})(FIX[pk(x)]), res: FIX[pk(x)]?.skip ? null : result(F, d, c) }; });
  // 갈림길마다의 평균: 같은 회사가 같은 날 두 줄이면 한 번만, 산 것(have)은 회사마다 한 번만 센다
  const mean = R => R.length ? r1(R.reduce((s, v) => s + v, 0) / R.length) : null, Q = Object.fromEntries(Object.entries(F.q).filter(([, q]) => q.px).map(([c, q]) => { const b = buyNow(q, kp[c]); return [c, { px: q.px, to: q.to, v: q.v ? 1 : 0, b, ...(b && b.p && !b.t ? { r: since(q, q.to), ...split(q, b.p) } : {}) }]; }));
  const forks = FORKS.map((f, i) => { const A = L.filter(x => x.f === i), R = A.filter(x => x.res && !x.res.no), have = [...new Set(A.filter(x => !x.fix?.skip).map(x => x.c))].filter(c => Q[c] && Q[c].r != null); return { ...f, why: W[i] || null, n: A.length, out: A.filter(x => x.fix?.skip).map(x => ({ n: x.n, d: x.d })), done: R.length, x: mean([...new Map(R.map(x => [x.d + x.c, x.res.x])).values()]), have: have.length, r: mean(have.map(c => Q[c].r)) }; });
  return { ok: true, today: dayOf(now), upto: F.upto || "", log: F.log || "", buy: BUY, end: END, rows: L, forks, q: Q, val: VAL, chk: CHK, word: { m: WORD.m, g: WORD.g, c: WORD.c } };
}
export async function relHealth(env) { try { const F = await load(env), kt = await env.BACKUP.get(KIW), V = relView(F, Date.now(), {}, kt ? JSON.parse(kt) : {}), L = V.rows, B = Object.entries(V.q).filter(([, q]) => q.b); return { tmp: B.filter(([, q]) => q.b.t).length, off: B.filter(([, q]) => q.b.p && !q.b.t).length, diff: B.filter(([, q]) => q.b.k).map(x => x[0]), n: L.length, px: Object.values(F.q).filter(q => q.px).length, done: L.filter(x => x.res).length, old: B.filter(([c]) => F.q[c].f !== FROM).length, bad: ROWS.filter(([, c, n]) => F.q[c] && F.q[c].nm && F.q[c].nm.replace(/\s/g, "") !== n.replace(/\s/g, "")).map(x => x[1]), upto: F.upto || "", day: (await daily(env) || {}).d || "", err: F.log || "" }; } catch { return null; } }
/* ---------- 종목 그래프: 첫날 앞 60거래일의 실제, 뒤 60거래일의 오비탈 예측·포트폴리오 예측·실제 ---------- */
// 실제와 오비탈의 잣대: 전날 종가부터의 주가 변화 − 그 종목 시장 지수의 변화(%p). 아직 안 풀렸으면 가장 최근 종가를 0으로 놓고, 첫날까지 남은 거래일(gap)만큼 비운다
const HOL = ["2026-12-31", "2027-01-01"], open = d => { const w = new Date(d).getUTCDay(); return w > 0 && w < 6 && !HOL.includes(d); }, pk = ([d, c, , k]) => d + " " + c + " " + k;
const fin = (x, all) => { const z = FIN.r[pk(x)], G = z && FIN.g[z[0]]; return z && (G || !all) ? { t: z[1], same: z[2], w: z[3], a: z[4], b: z[5], u: z[6], ...(all ? { g: G[0], n: G[1], band: G[2], line: G[3] } : {}) } : null; };
export const ours = ([, c, , k]) => (k === "상장 보호예수" ? "m" + MONTH[c] : k === "유상증자" ? "p" : "c");
export function relPath(F, i) {
  const x = ROWS[i]; if (!x) return { ok: false, error: "없는 줄이에요." }; const [d, c, , k] = x, g = ours(x), q = F.q[c], ix = Object.fromEntries((q && F.ix[q.mk]) || []);
  const out = { ok: true, i, g, lend: k === "전환주식" ? 1 : 0, a: OURS[g] || null, e: fin(x, 1), mk: q ? MK[q.mk] : "" }, S = q && q.s ? q.s.filter(r => ix[r[0]] != null) : []; if (!S.length) return { ...out, pre: [], post: [], vol: [], gap: 1, to: "" };
  let a = 1, m = 1; const W = S.map(r => (a *= 1 + r[2])), M = S.map(r => (m *= 1 + ix[r[0]])), j = S.findIndex(r => r[0] >= d), last = S.length - 1; let gap = 1; if (j < 0) { gap = 0; for (let e = addDay(S[last][0], 1); ; e = addDay(e, 1)) if (open(e)) { gap++; if (e >= d) break; } }
  const b = j < 0 ? last : Math.max(0, j - 1), p0 = Math.max(0, b - (60 - gap)), to = j < 0 ? last : Math.min(last, j + 60), mx = Math.max(1, ...S.slice(p0, to + 1).map(r => r[3])), at = n => r1((W[n] / W[b] - M[n] / M[b]) * 100) + 0, L = (s, e) => Array.from({ length: e - s + 1 }, (_, n) => at(s + n));
  return { ...out, gap, to: S[last][0], pre: L(p0, b), post: j < 0 ? [] : L(j, to), vol: S.slice(p0, to + 1).map(r => Math.round(r[3] / mx * 100)) };
}
export const handlePath = async (env, i) => relPath(await load(env), i);
/* 「왜」: 결과가 나온 갈림길에만, 사람이 적은 까닭을 남긴다. 시세를 받는 일과 겹쳐 지워지지 않게 따로 둔다. 빈 글이면 지움 */
export async function handleRel(env, now, b) {
  const F = await load(env), t = await env.BACKUP.get(WHY), W = t ? JSON.parse(t) : {}, kt = await env.BACKUP.get(KIW), K = kt ? JSON.parse(kt) : {}, Z = await daily(env), out = () => ({ ...relView(F, now, W, K), ...(Z ? { daily: { d: Z.d, t: Z.t, c: Z.c } } : {}) }); if (!b) return out();
  const i = b.fork, s = String(b.why ?? "").trim().slice(0, 500); if (!Number.isInteger(i) || !FORKS[i]) return { ok: false, error: "없는 갈림길이에요." };
  if (!relView(F, now).forks[i].done) return { ok: false, error: "결과가 나온 뒤에 적을 수 있어요." };
  if (s) W[i] = { t: s, at: dayOf(now) }; else delete W[i]; await env.BACKUP.put(WHY, JSON.stringify(W)); return out();
}
