// ORBITAL 종목선별 › 「인생 포트폴리오에서 온 것」 (/api/evt/p) — 선오 님의 다른 프로젝트가 정한 이벤트 판단을 받아 규칙대로 가상으로만 사고판다
// - 받는 길: 클로드 커넥터 도구 orbital_portfolio_put (넣기) · orbital_portfolio_get (성적 되돌려 읽기). 사는 것은 앱에서 누를 때만
// - 관심 이벤트(공포·기대·정치) → 단타 스윙 칸, 「관심 이벤트 규칙」대로 저절로 팖. 실적 이벤트 → 장타 칸, 「주식 규칙」의 한도 안에서 받은 팔 조건을 보고 직접 팖
// - 파는 규칙은 날마다의 종가에서 처음부터 다시 계산한다(sim). 저녁 종가로 판단하고 다음 거래일 종가에 팖. 하한가·거래정지면 못 판 날로 적고 다음 종가로
// - KV pf:s 만 쓴다. 조건식 리그(stk:*)와 「미래」(evt:f)의 기록·채점과는 따로
import { relPut, dailyPut } from "./evtrel.js";
import { api, plan, names, IXP, STP, ixRows, iso, flt, ymd, dayOf, addDay, isDay, cut, hm } from "./evt.js";

const KEY = "pf:s", GO = "들어갈 만함", VERDICT = [GO, "지켜보기", "너무 이름", "늦음"];
export const RULE = { won: 1e7, cost: 0.003, a: { one: 5e5, all: 1e6 }, r: { one: 2e6, ev: 4e6 }, up: 1.5, down: 0.8, still: 20, months: 3, block: 0.85, stop: 0.7, fat: 0.3, trim: 0.2, lim: 0.295 };

/* ---------- 처음 넣어 둔 것: 2026-12-27 「이벤트 지도」의 상위 10개 판단. 회사는 그쪽에 없어서 ORBITAL이 찾은 것(by o) ---------- */
const AT = Date.parse("2026-12-27T17:32:00+09:00"), ev = (id, t, v, k, att, x) => ({ id, t, v, k, att, at: AT, s: [], ...x });
const co = (n, c, w, url) => ({ n, c, w, url, by: "o" });
const SEED = [
  ev("p1", "낡은 전력망 교체와 변압기 부족", GO, "r", "모름", { why: "투자가 빨라지는데 1년 주가는 매출보다 앞서가지 않음",
    m: "전력 회사 7곳의 하루 거래대금이 12월(23일까지)에 11월의 1.5배예요. 「열광」인 보안은 2.9배였어요.",
    s: [co("효성중공업", "298040", "중공업 부문이 1~9월 매출의 67%", "https://www.smarttoday.co.kr/ko-kr/articles/114842"), co("LS ELECTRIC", "010120", "전력 부문이 3분기 매출의 69%", "https://news.bizwatch.co.kr/article/industry/2026/10/21/0034/"), co("HD현대일렉트릭", "267260", "전력·배전기기가 3분기 매출의 74%", "https://news.bizwatch.co.kr/article/industry/2026/10/27/0026")] }),
  ev("p2", "데이터센터 증가와 전기 부족", "지켜보기", "r", "모름"), ev("p3", "유럽의 군비 늘리기", "지켜보기", "r", "식음"), ev("p4", "비만·당뇨 증가와 비만약 보급", "지켜보기", "r", "모름"),
  ev("p5", "자율주행(택시, 화물차)", "너무 이름", "", "모름"), ev("p6", "고도화된 해킹(나라가 뒤에 있는 해킹 포함)", "늦음", "r", "열광"), ev("p7", "공장 자동화와 사람이 없는 공장", "지켜보기", "r", "식음"),
  ev("p8", "낡은 수도관과 하수관(땅 꺼짐 포함)", "지켜보기", "r", "모름"), ev("p9", "폭염", "지켜보기", "", "모름"), ev("p10", "치매 환자 증가와 새 치료제·진단", "너무 이름", "r", "모름"),
];
async function load(env) { const t = await env.BACKUP.get(KEY); return t ? JSON.parse(t) : { v: 1, ev: structuredClone(SEED), w: [], q: {}, ix: [] }; }   // 읽지 못하면 오류로 멈춘다 (빈 것으로 덮어쓰지 않게)
const save = (env, F) => env.BACKUP.put(KEY, JSON.stringify(F));

/* ---------- 규칙 계산 ---------- */
const dOf = t => plan(dayOf(t), t).d;   // 누른 때 → 첫 거래일 후보 (15:20 전이면 그날)
export function addMonths(d, n) { const [y, m, x] = d.split("-").map(Number), k = new Date(Date.UTC(y, m - 1 + n, 1)), last = new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth() + 1, 0)).getUTCDate(); k.setUTCDate(Math.min(x, last)); return k.toISOString().slice(0, 10); }
const week = d => Math.floor((Date.parse(d) / 864e5 + 3) / 7);   // 월요일에 바뀌는 주 번호
// F.ix 의 거래일을 하루씩 지나며 산 것 모두와 전체 돈을 계산한다. 값은 등락률을 이어 곱해 액면분할에도 맞음
export function sim(F) {
  const T = F.w.map(w => ({ w, st: "wait", q: 0, sell: [], miss: [] })), R = {}; for (const c in F.q) R[c] = new Map((F.q[c].s || []).map(r => [r[0], r]));
  let cash = RULE.won, total = cash, peak = cash, prev = ""; const used = f => T.reduce((a, t) => a + (t.st === "on" && f(t) ? t.q * t.p0 : 0), 0);
  for (const [d] of F.ix) {
    const wk = prev && week(prev) !== week(d), stop = total <= peak * RULE.stop, block = total <= peak * RULE.block;   // 어제 저녁까지의 전체 돈으로 판단
    for (const t of T) {
      const { w } = t, r = R[w.c] && R[w.c].get(d), go = r && r[3] > 0;
      if (t.st === "wait") {
        if (d < dOf(w.b)) continue;
        if (block) { t.st = "no"; t.why = "전체 돈이 새로 사기 중지선에 닿아 사지 않았어요"; continue; }
        if (!go || r[2] >= RULE.lim) continue;   // 거래가 없거나 상한가면 살 수 없다
        const L = RULE[w.k], room = w.k === "a" ? L.all - used(x => x.w.k === "a") : L.ev - used(x => x.w.k === "r" && x.w.e === w.e), q = Math.floor(Math.min(L.one, room, cash / (1 + RULE.cost)) / r[1]);
        if (q < 1) { t.st = "no"; t.why = "한 주 값이 살 수 있는 돈보다 비싸서 사지 않았어요"; continue; }
        Object.assign(t, { st: "on", q, q0: q, p0: r[1], bd: d, a: r[1], hi: r[1], hd: d, n: 0 }); cash -= q * r[1] * (1 + RULE.cost); continue;
      }
      if (t.st !== "on") continue;
      if (w.x && d >= dOf(w.x)) t.pend = { k: t.q, why: "직접 팔기" };
      if (stop && (w.k === "a" || wk)) t.pend = { k: t.q, why: "전체 돈이 30% 줄어 모두 팔기" };
      else if (wk && w.k === "r" && !t.pend && t.q * t.a > total * RULE.fat) { const k = t.q - Math.floor(total * RULE.trim / t.a); if (k > 0) t.pend = { k, why: "전체 돈의 30%를 넘어 20%로 줄이기" }; }
      if (r) t.a *= 1 + r[2];
      if (t.pend) {
        if (go && r[2] > -RULE.lim) { const { k, why } = t.pend; t.sell.push({ d, p: t.a, k, why }); cash += k * t.a; t.q -= k; if (t.pend.half) t.half = 1; delete t.pend; if (!t.q) { t.st = "off"; t.ed = d; continue; } }
        else t.miss.push(d);
      }
      if (t.a > t.hi) { t.hi = t.a; t.hd = d; t.n = 0; } else t.n++;
      if (w.k !== "a" || (t.pend && t.pend.k === t.q)) continue;
      const all = w.g && dayOf(w.g) <= d ? "사는 이유가 사라짐" : t.a <= t.hi * RULE.down ? "최고 종가에서 20% 내림" : t.n >= RULE.still ? "20거래일 동안 새 최고 종가가 없음" : d >= addMonths(t.bd, RULE.months) ? "산 날부터 3개월" : w.out && addDay(d, 4) >= w.out ? "투표일 두 달 전" : "";
      if (all) t.pend = { k: t.q, why: all }; else if (!t.half && !t.pend && t.a >= t.p0 * RULE.up && t.q0 > 1) t.pend = { k: Math.floor(t.q0 / 2), why: "산 값에서 50% 오름", half: 1 };
    }
    total = cash + T.reduce((a, t) => a + (t.st === "on" ? t.q * t.a : 0), 0); peak = Math.max(peak, total); prev = d;
  }
  return { T, cash, total, peak, d: prev };
}
const ixr = (F, a, b) => { let x = 1; for (const [d, r] of F.ix) if (d > a && d <= b) x *= 1 + r; return x - 1; }, pc = x => Math.round(x * 1000) / 10;
function trade(F, t, d) {
  const { w } = t, o = { id: w.id, e: w.e, et: w.et, k: w.k, c: w.c, n: w.n, ex: w.ex || "", out: w.out || "", b: w.b, st: t.st, ...(t.why ? { why: t.why } : {}), ...(w.x ? { x: 1 } : {}), ...(w.g ? { g: 1 } : {}) }; if (!t.bd) return o;
  const got = t.sell.reduce((a, s) => a + s.k * s.p, 0) + t.q * t.a, won = got - t.q0 * t.p0 * (1 + RULE.cost), z = t.ed || d;
  return { ...o, bd: t.bd, p0: t.p0, q0: t.q0, q: t.q, a: Math.round(t.a), hi: Math.round(t.hi), hd: t.hd, n2: t.n, r: pc(won / (t.q0 * t.p0)), won: Math.round(won), ir: pc(ixr(F, t.bd, z)), to: z, half: t.half || 0, m3: addMonths(t.bd, RULE.months), miss: t.miss, sell: t.sell.map(s => ({ ...s, p: Math.round(s.p) })), ...(t.pend ? { pend: t.pend.why } : {}) };
}
// 지금 살 수 없는 까닭. 빈 글이면 살 수 있음
export function whyNot(F, S, e, s, now) {
  const L = RULE[e.k], live = S.T.filter(t => t.st === "on" || t.st === "wait"), px = (F.q[s.c] || {}).px;
  if (e.gone) return "사는 이유가 사라진 이벤트예요"; if (e.v !== GO) return "판단이 「" + e.v + "」예요"; if (!L) return "실적 이벤트인지 관심 이벤트인지 아직 몰라요";
  if (e.att === "모름") return "관심 단계를 먼저 확인해야 해요"; if (e.att === "열광") return "관심이 「열광」이라 새로 사지 않아요";
  if (e.k === "a" && !s.safe) return "관리종목·투자위험·자본잠식이 아닌지 먼저 확인해야 해요"; if (e.k === "r" && !s.ex) return "팔 조건을 먼저 받아야 해요";
  if (s.out && addDay(dayOf(now), 4) >= s.out) return "투표일 두 달 전이라 사지 않아요"; if (live.some(t => t.w.c === s.c)) return "이미 샀어요";
  if (S.total <= S.peak * RULE.block) return "전체 돈이 15% 줄어 새로 사기를 멈췄어요";
  const amt = t => t.st === "on" ? t.q * t.p0 : RULE[t.w.k].one, sum = live.filter(t => t.w.k === e.k && (e.k === "a" || t.w.e === e.id)).reduce((a, t) => a + amt(t), 0), room = Math.min(L.one, (L.all || L.ev) - sum);
  if (room <= 0) return e.k === "a" ? "관심 이벤트 한도 100만 원을 다 썼어요" : "한 테마 한도 400만 원을 다 썼어요";
  if (!px) return "시세를 기다리고 있어요"; return px > room ? "한 주가 " + px.toLocaleString("ko-KR") + "원이라 살 수 있는 " + room / 1e4 + "만 원을 넘어요" : "";
}

/* ---------- 시세 (evt.js 와 같은 공공데이터포털, 전날 종가까지) ---------- */
const codesOf = F => [...new Set(F.w.filter(w => !w.end).map(w => w.c).concat(F.ev.filter(e => e.v === GO && !e.gone).flatMap(e => e.s.map(s => s.c))))];
export async function pfPull(env, now) {
  const F0 = await load(env), today = dayOf(now), due = codesOf(F0).filter(c => dayOf((F0.q[c] || {}).ck || 0) !== today).slice(0, 24); if (!due.length) return { ok: true };
  const open = F0.w.filter(w => !w.end).map(w => dayOf(w.b)).sort()[0], from = [addDay(today, -60), open || today].sort()[0], ctx = { n: 0 }, win = { beginBasDt: ymd(from), endBasDt: ymd(addDay(today, 1)), numOfRows: "500" }; let err = "";
  const ix = ixRows(await api(env, ctx, IXP, { idxNm: "코스피", ...win })); if (!ix.length) return { err: "지수시세: 받은 값이 없어요" };
  const got = await Promise.all(due.map(c => api(env, ctx, STP, { likeSrtnCd: c, ...win }).then(a => [c, a.filter(x => String(x.srtnCd).trim().endsWith(c)).map(x => [iso(x.basDt), Number(x.clpr) || 0, flt(x.fltRt), Number(x.trqu) || 0]).sort((x, y) => (x[0] < y[0] ? -1 : 1))], e => { err = String(e.message); return null; })));
  const F = await load(env), keep = F.w.map(w => dayOf(w.b)).sort()[0] || today, join = (old, add) => [...new Map((old || []).concat(add).filter(r => r[0] >= keep).map(r => [r[0], r])).values()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  for (const g of got) { if (!g) continue; const [c, L] = g, n = L.length, q = F.q[c] || {}; F.q[c] = { ...q, ck: now, s: F.w.some(w => w.c === c) ? join(q.s, L) : [], ...(n ? { px: L[n - 1][1], to: L[n - 1][0], r20: n > 20 ? pc(L.slice(-20).reduce((a, r) => a * (1 + r[2]), 1) - 1) : null } : {}) }; }
  // 한 종목이라도 못 받은 날은 달력을 늘리지 않는다: 빠진 등락률로 규칙을 판단하지 않게. 종목 시세는 겹쳐 받으니 다음 번에 이어진다
  const last = Object.values(F.q).map(q => q.to || "").sort().pop() || "";   // 지수만 먼저 나온 날은 기다린다
  if (!err && last) { F.ix = join(F.ix, ix.filter(r => r[0] <= last)); F.upto = last; const S = sim(F); S.T.forEach(t => { if (t.st === "off" || t.st === "no") t.w.end = 1; }); }
  F.log = err; F.tr = now; await save(env, F); return err ? { err } : { ok: true };
}
// 평일 15~18시에 하루 한 번(다른 시세와 엇갈리게 5분 뒤), 새 후보나 새로 산 것은 아무 때나. 돌았으면 1
export async function pfCron(env, now) {
  if (!env.DATA_GO_KR_KEY) return 0; const m = hm(now), wd = new Date(now + 9 * 3600e3).getUTCDay(), k = m % 15; if (k < 5 || k >= 10) return 0;
  const F = await load(env), day = wd > 0 && wd < 6 && m >= 900 && m < 1080, today = dayOf(now);
  if (!codesOf(F).some(c => !F.q[c] || (day && dayOf(F.q[c].ck || 0) !== today)) || (F.tr && now - F.tr < 8e5)) return 0;
  const r = await pfPull(env, now).catch(e => ({ err: cut(e.message, 120) })); if (r.err) { const T = await load(env); T.log = r.err; T.tr = now; await save(env, T); } return 1;
}

/* ---------- 화면 ---------- */
export function pfView(F, now) {
  const S = sim(F), w = S.T.map(t => trade(F, t, S.d)), E = F.ev.map(e => ({ ...e, s: e.s.map(s => { const q = F.q[s.c] || {}; return { ...s, px: q.px || null, to: q.to || "", r20: q.r20 == null ? null : q.r20, no: whyNot(F, S, e, s, now) }; }) }));
  return { ok: true, today: dayOf(now), upto: F.upto || "", log: F.log || "", rule: RULE, go: GO, ev: E, w, total: Math.round(S.total), peak: Math.round(S.peak), block: S.total <= S.peak * RULE.block ? 1 : 0 };
}
export async function pfHealth(env) { try { const F = await load(env); return { ev: F.ev.length, w: F.w.length, put: F.put || 0, px: Object.values(F.q).filter(q => q.px).length, upto: F.upto || "", err: F.log || "" }; } catch { return null; } }
export async function handlePf(p, b, env, now) {
  const F = await load(env), no = error => ({ ok: false, error }); if (!p) return pfView(F, now);
  if (p === "buy") {
    const e = F.ev.find(x => x.id === b.id), s = e && e.s.find(x => x.c === b.c); if (!s) return no("종목을 찾지 못했어요");
    const r = whyNot(F, sim(F), e, s, now); if (r) return no(r);
    F.w.push({ id: "b" + now.toString(36) + s.c, e: e.id, et: e.t, k: e.k, c: s.c, n: s.n, b: now, att: e.att, ...(s.ex ? { ex: s.ex } : {}), ...(s.out ? { out: s.out } : {}) }); if (F.q[s.c]) F.q[s.c].ck = 0;
  } else {
    const w = F.w.find(x => x.id === b.id), t = w && sim(F).T.find(x => x.w === w); if (!w || t.st === "off" || t.st === "no") return no("산 종목을 찾지 못했어요");
    if (p === "stop") { if (t.st !== "wait" || dOf(now) !== dOf(w.b)) return no("이미 산 값이 정해졌어요"); F.w = F.w.filter(x => x !== w); }
    else if (p === "sell") { if (w.k !== "r") return no("관심 이벤트는 규칙대로만 팔아요"); if (w.x) return no("이미 팔기로 했어요"); if (dOf(now) <= dOf(w.b)) return no("산 날의 종가가 나온 뒤에 팔 수 있어요"); w.x = now; }
    else if (p === "gone") { if (w.k !== "a") return no("실적 이벤트는 직접 팔아 주세요"); if (w.g) return no("이미 눌렀어요"); w.g = now; }
    else return no("없는 요청");
  }
  await save(env, F); return pfView(F, now);
}

/* ---------- 커넥터 도구 ---------- */
const str = (d, x) => ({ type: "string", description: d, ...x });
export const PF_TOOLS = [
  { name: "orbital_portfolio_put",
    description: "사용자의 주식 프로젝트(내 인생 포트폴리오)가 정한 이벤트 판단을 ORBITAL 종목선별의 가상 매매 칸에 넣는다. 사용자가 결과를 ORBITAL로 보내라고 했을 때 부른다. 사지는 않는다(사는 것은 사용자가 앱에서 누름). 이름이 같은 이벤트는 새 값으로 바뀌고, 보내지 않은 이벤트와 칸은 그대로 남는다. 확인하지 못한 것은 비우고 지어내지 않는다. 갈림길의 구입 칸에 키움에서 받은 종가를 넣을 때는 closes 와 closes_date 만 보낸다. 갈림길 점수표를 매일 새로 고칠 때는 branch_daily 만 보낸다.",
    inputSchema: { type: "object", properties: { closes_date: str("closes 의 날짜 YYYY-MM-DD"), closes: { type: "array", maxItems: 80, description: "갈림길 구입 칸의 임시 종가(정규장 15:30)", items: { type: "object", required: ["name"], properties: { name: str("회사 이름"), price: { type: "integer", description: "종가(원)" }, time: str("15:30 거래가 없어 그 전 값이면 그 시각 HH:MM"), halted: { type: "boolean", description: "거래정지라 가격이 없으면 true" } } } }, branch_test: { type: "boolean", description: "true 면 branch_daily 를 검사만 하고 저장하지 않는다" }, branch_daily: { type: "object", description: "갈림길매일_*.json 의 내용 그대로. 길면 회사를 나눠 여러 번 보낸다(맨 위 종가_기준일·만든_시각은 똑같이). 51곳이 다 모여야 화면이 바뀐다. 키움에서 받은 값이나 거기서 셈한 값은 넣지 않는다", required: ["만든_시각", "종가_기준일", "회사"], properties: { 만든_시각: str("YYYY-MM-DD HH:MM"), 종가_기준일: str("YYYY-MM-DD"), 글: { type: "object", description: "없어도 됨. 되풀이되는 글을 {번호: 글} 로 두고 조심표시·참고·값이_없는_까닭에 그 번호를 쓴다. 나눠 보낼 때는 묶음마다 그 묶음에서 쓴 번호를 함께 보낸다" }, 회사: { type: "array", maxItems: 80, description: "코드, 이름, 적정가격_아랫선_원, 적정가격_윗선_원, 기대햇수, 조심표시, 값이_없는_까닭, 근거의_세기, 주당잔존가_BPS_원, 주당이익_원, 구간[{초과_원, 이하_원, 조심표시}], 참고, 움직인_날, 하루_등락_퍼센트, 비슷한회사_가운데_퍼센트, 까닭, 까닭의_확실함, 근거_링크", items: { type: "object", required: ["코드"], properties: { 코드: str("종목번호 6자리(글자가 섞일 수 있음)") } } } } }, events: { type: "array", maxItems: 30, items: { type: "object", required: ["event"], properties: {
      event: str("이벤트 이름. 이미 있는 이벤트면 orbital_portfolio_get 이 돌려준 이름 그대로"), verdict: str("진입 판단", { enum: VERDICT }), why: str("판단한 까닭 한 줄"), kind: str("실적: 매출이 늘어 오름, 관심: 공포·기대·정치로 오름", { enum: ["실적", "관심", "모름"] }),
      attention: str("관심 단계. 숫자로 확인하지 못했으면 모름"), attention_basis: str("그 단계로 본 기준 숫자 한 줄"), gone: { type: "boolean", description: "사는 이유가 사라졌으면 true (관심 이벤트로 산 것은 다음 거래일에 모두 팖)" },
      stocks: { type: "array", maxItems: 5, description: "보내면 이 이벤트의 받은 종목을 모두 바꾼다", items: { type: "object", required: ["name", "code"], properties: { name: str("한국 상장사의 정확한 이름"), code: str("종목번호 6자리"), what: str("무엇을 만들고 매출에서 몇 %인지 한 줄"), url: str("근거 링크"), exit: str("팔 조건 한 줄 (실적 이벤트는 있어야 살 수 있음)"), safe: { type: "boolean", description: "관리종목·투자위험 종목·자본잠식이 아님을 확인했으면 true" }, sell_by: str("정치인 테마주만: 모두 파는 마지막 거래일 YYYY-MM-DD") } } } } } } } } },
  { name: "orbital_portfolio_get", description: "ORBITAL에 들어 있는 이벤트 판단과 그 이벤트로 가상 매매한 결과(산 날·산 값·판 날·판 값·코스피와의 차이·전체 돈)를 읽는다.", inputSchema: { type: "object", properties: {} } },
];
const norm = t => cut(t, 60).replace(/[\s·,()「」]/g, ""), same = (a, b) => { a = norm(a); b = norm(b); return a === b || (Math.min(a.length, b.length) >= 5 && (a.startsWith(b) || b.startsWith(a))); };   // 줄여 적은 이름도 같은 이벤트로 본다
export async function pfTool(env, name, a, now = Date.now()) {
  if (name === "orbital_portfolio_get") { const V = pfView(await load(env), now); return JSON.stringify({ 시세: V.upto, 전체돈: V.total, 최고: V.peak, 이벤트: V.ev.map(e => ({ event: e.t, verdict: e.v, kind: e.k === "a" ? "관심" : e.k === "r" ? "실적" : "모름", attention: e.att, attention_basis: e.ab || "", 받은때: dayOf(e.at), stocks: e.s.map(s => ({ name: s.n, code: s.c, what: s.w || "", exit: s.ex || "", 찾은곳: s.by === "o" ? "ORBITAL" : "인생 포트폴리오", 못사는까닭: s.no })) })), 가상매매: V.w }); }
  if (a.branch_daily) return dailyPut(env, a, now);
  if (a.closes) return relPut(env, a, now);
  if (!Array.isArray(a.events) || !a.events.length) throw new Error("events 가 비어 있어요");
  const F = await load(env), N = await names(env), bad = [], done = [];
  for (const x of a.events.slice(0, 30)) {
    const t = cut(x && x.event, 60); if (!t) { bad.push("이름 없는 이벤트"); continue; }
    if (x.verdict != null && !VERDICT.includes(x.verdict)) { bad.push(t + ": 모르는 판단 " + cut(x.verdict, 20)); continue; }
    let e = F.ev.find(y => norm(y.t) === norm(t)) || F.ev.find(y => same(y.t, t)); if (!e) { if (!x.verdict) { bad.push(t + ": 새 이벤트에는 verdict 가 있어야 해요"); continue; } if (F.ev.length >= 60) { bad.push(t + ": 이벤트가 60개를 넘어요"); continue; } e = { id: "p" + now.toString(36) + F.ev.length, t, v: x.verdict, k: "", att: "모름", s: [] }; F.ev.push(e); }
    const old = [e.v, e.att, e.at]; if (x.verdict) e.v = x.verdict; if (x.why != null) e.why = cut(x.why, 160); if (["실적", "관심", "모름"].includes(x.kind)) e.k = { 실적: "r", 관심: "a", 모름: "" }[x.kind];
    if (x.attention != null) { const z = cut(x.attention, 40); e.att = /열광/.test(z) ? "열광" : !z || /모름/.test(z) ? "모름" : z.slice(0, 20); if (x.attention_basis == null) delete e.ab; } if (x.attention_basis != null) e.ab = cut(x.attention_basis, 160);
    if (x.gone === true) { e.gone = 1; F.w.forEach(w => { if (w.e === e.id && w.k === "a" && !w.g) w.g = now; }); } else if (x.gone === false) delete e.gone;
    if (Array.isArray(x.stocks)) {
      const L = []; for (const s of x.stocks.slice(0, 5)) {
        const n = cut(s && s.name, 30), c = String((s && s.code) || "").trim(), real = N.nm[c];
        if (!/^\d{6}$/.test(c) || (N.has && (!real || real.replace(/\s/g, "").toUpperCase() !== n.replace(/\s/g, "").toUpperCase()))) { bad.push(t + ": " + (n || "?") + " " + c + " 이름과 번호가 상장 목록과 달라요" + (real ? " (" + c + "는 " + real + ")" : "")); continue; }
        if (s.sell_by && !isDay(s.sell_by)) { bad.push(t + ": " + n + " sell_by 날짜 꼴이 틀려요"); continue; }
        if (!L.some(y => y.c === c)) L.push({ n: real || n, c, w: cut(s.what, 80), by: "p", ...(/^https:\/\/\S+$/.test(s.url || "") ? { url: String(s.url).slice(0, 400) } : {}), ...(cut(s.exit, 160) ? { ex: cut(s.exit, 160) } : {}), ...(s.safe === true ? { safe: 1 } : {}), ...(s.sell_by ? { out: s.sell_by } : {}) });
      }
      if (L.length || !x.stocks.length) e.s = L.concat(e.s.filter(s => s.by === "o" && !L.some(y => y.c === s.c)));   // 모두 틀렸으면 전에 받은 종목을 지우지 않는다
    }
    if (old[2] && (old[0] !== e.v || old[1] !== e.att)) e.h = (e.h || []).concat([old]).slice(-10); e.at = now; done.push(t);
  }
  if (done.length) { F.put = now; await save(env, F); }
  if (!done.length) throw new Error("넣은 것이 없어요. " + bad.join(" / "));
  return "ORBITAL에 넣었어요: " + done.join(", ") + (bad.length ? "\n넣지 못한 것: " + bad.join(" / ") : "") + "\n사는 것은 선오 님이 앱에서 눌러야 해요.";
}
