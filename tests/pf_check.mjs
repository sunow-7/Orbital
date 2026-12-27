// 「인생 포트폴리오에서 온 것」 서버 점검 (worker/evtpf.js): 가짜 저장소·시세·시계로 받기 → 사기 → 규칙대로 팔기. node tests/pf_check.mjs [화면 점검용 자료 파일]
import { writeFileSync } from "node:fs";
import { handleEvt, evtCron } from "../worker/evt.js";
import { sim, addMonths, pfTool } from "../worker/evtpf.js";
let bad = 0, now = 0; const ok = (n, c, x) => { console.log((c ? "✔ " : "✖ ") + n + (c ? "" : " → " + JSON.stringify(x))); if (!c) bad++; };
const T = s => { now = Date.parse(s + "+09:00"); }; Date.now = () => now;
const days = []; for (let t = Date.parse("2026-11-02"); t < Date.parse("2027-09-01"); t += 864e5) { const w = new Date(t).getUTCDay(); if (w && w < 6) days.push(new Date(t).toISOString().slice(0, 10)); }
const i0 = days.indexOf("2027-01-05"), D = i => days[i0 + i];
/* 규칙만: 산 날 종가 10,000원, 그 뒤 하루 등락률 R(없으면 0). [등락률, 거래량] 꼴이면 거래량도 */
const one = (R, w, n = 90, px = 10000, k = "a") => { const s = [[D(0), px, 0, 9]]; for (let i = 1; i < n; i++) { const x = R[i], [r, v] = Array.isArray(x) ? x : [x || 0, 9]; s.push([D(i), 0, r, v]); } return sim({ ev: [], ix: days.slice(i0, i0 + n).map(d => [d, 0]), q: { "111111": { s } }, w: [{ id: "w", e: "e", k, c: "111111", b: Date.parse(D(0) + "T10:00:00+09:00"), ...w }] }); };
const up = Object.fromEntries([...Array(89)].map((_, i) => [i + 1, 0.001])), sl = r => r.T[0].sell.map(s => [days.indexOf(s.d) - i0, s.k, s.why, Math.round(s.p)]), J = JSON.stringify;
let r = one({ 1: 0.1, 2: -0.21 }); ok("최고 종가에서 20% 내리면 다음 거래일 종가에 모두", J(sl(r)) === J([[3, 50, "최고 종가에서 20% 내림", 8690]]), sl(r));
ok("50만 원에 50주, 비용 0.3%", r.T[0].q0 === 50 && Math.round(r.cash) === 1e7 - 5e5 * 1.003 + 50 * 8690, r.cash);
r = one({ 1: -0.1, 2: -0.12 }); ok("한 번도 오르지 않고 내려도 팖", sl(r)[0][0] === 3, sl(r));
r = one({ 1: 0.28, 2: 0.2, 3: 0.01 }); ok("50% 오르면 절반, 나머지는 새 최고 없이 20거래일이면", sl(r)[0][0] === 3 && sl(r)[0][1] === 25 && sl(r)[1][0] === 24 && sl(r)[1][1] === 25 && /20거래일/.test(sl(r)[1][2]), sl(r));
r = one({}); ok("오르지 않으면 20거래일째 저녁에 판단, 21일째에 팖", sl(r)[0][0] === 21, sl(r));
r = one(up); ok("계속 올라도 3개월이면 팖", r.T[0].sell[0].why === "산 날부터 3개월" && r.T[0].sell[0].d > "2027-04-05" && r.T[0].sell[0].d <= "2027-04-06", sl(r));
r = one({ 1: -0.25, 2: -0.299, 3: [0, 0], 4: -0.1 }); ok("하한가·거래정지면 못 판 날로 적고 팔 수 있던 첫 종가로", J(r.T[0].miss) === J([D(2), D(3)]) && sl(r)[0][0] === 4 && sl(r)[0][3] === Math.round(10000 * 0.75 * 0.701 * 0.9), [r.T[0].miss, sl(r)]);
r = one(up, { out: D(15) }); ok("투표일 두 달 전 날짜까지 팔림", r.T[0].sell[0].d <= D(15) && /투표/.test(r.T[0].sell[0].why), sl(r));
r = one(up, { g: Date.parse(D(5) + "T20:00:00+09:00") }); ok("이유가 사라지면 다음 거래일", sl(r)[0][0] === 6, sl(r));
r = one({}, { b: Date.parse(D(0) + "T10:00:00+09:00") }, 5, 600000); ok("한 주가 한도보다 비싸면 안 삼", r.T[0].st === "no", r.T[0]);
r = one({ 1: 0.7, 2: 0.5, 3: 0 }, {}, 10, 10000, "r"); ok("실적 이벤트는 저절로 안 팔고, 30% 넘으면 주가 바뀔 때 20%로", r.T[0].sell.length === 1 && /20%로/.test(r.T[0].sell[0].why) && Math.abs(r.T[0].q * r.T[0].a / r.total - 0.2) < 0.01, [sl(r), r.total]);
{ const S4 = [1, 2, 3, 4].map(j => [String(j).repeat(6), { s: days.slice(i0, i0 + 20).map((d, i) => [d, i ? 0 : 10000, i === 1 || i === 2 ? -0.28 : 0, 9]) }]), W = S4.map(([c], j) => ({ id: "w" + j, e: "e" + j, k: "r", c, b: Date.parse(D(0) + "T10:00:00+09:00") })), late = { id: "z", e: "z", k: "r", c: "555555", b: Date.parse(D(3) + "T10:00:00+09:00") };
  r = sim({ ev: [], ix: days.slice(i0, i0 + 20).map(d => [d, 0]), q: Object.fromEntries([...S4, ["555555", { s: days.slice(i0, i0 + 20).map(d => [d, 10000, 0, 9]) }]]), w: [...W, late] });
  ok("전체 돈이 15% 줄면 새로 안 사고, 30% 줄면 실적은 주말 확인 뒤 모두 팖", r.T[4].st === "no" && r.T.slice(0, 4).every(t => t.st === "off" && /30%/.test(t.sell[0].why)) && r.total < 7e6, [r.total, r.T.map(t => [t.st, t.sell])]); }
ok("달 더하기: 11월 30일 + 3개월", addMonths("2026-11-30", 3) === "2027-02-28" && addMonths("2026-12-31", 3) === "2027-03-31");
/* 서버 전체 */
const KV = { "stk:snap": JSON.stringify({ s: { "298040": [0, 0, 0, 0, "효성중공업"], "010120": [0, 0, 0, 0, "LS ELECTRIC"], "222222": [0, 0, 0, 0, "가나다제약"], "333333": [0, 0, 0, 0, "라마소재"], "444444": [0, 0, 0, 0, "바사정치"] } }), "evt:f": JSON.stringify({ v: 1, f: [], w: [], q: {}, ix: [] }) }, env = { BACKUP: { get: async k => KV[k] || null, put: async (k, v) => { KV[k] = v; } }, DATA_GO_KR_KEY: "k" };
globalThis.fetch = async u => { u = new URL(String(u)); if (u.host !== "apis.data.go.kr") return new Response("<rss></rss>"); const q = u.searchParams, ix = u.pathname.includes("Index"), c = q.get("likeSrtnCd"), last = new Date(now - 864e5 + 9 * 3600e3).toISOString().slice(0, 10);
  return new Response(JSON.stringify({ response: { header: { resultCode: "00" }, body: { items: { item: days.filter(d => d <= last && d.replace(/-/g, "") >= q.get("beginBasDt")).map(d => ({ basDt: d.replace(/-/g, ""), srtnCd: c, itmsNm: "x", idxNm: q.get("idxNm"), fltRt: ix ? "0.1" : "1", clpr: c === "298040" ? "2210000" : "10000", trqu: "5", lstgStCnt: "1" })) } } } })); };
const call = (p, b) => handleEvt({ method: b ? "POST" : "GET", json: async () => b }, env, new URL("https://x/api/evt/p" + (p ? "/" + p : ""))), put = events => pfTool(env, "orbital_portfolio_put", { events }, now);
T("2026-12-27T18:30:00"); let V = await call(""), e = V.ev[0]; const g0 = V;
ok("처음: 10개, 들어갈 만함 하나, 회사는 ORBITAL이 찾음, 못 삼", V.ev.length === 10 && V.ev.filter(x => x.v === V.go).length === 1 && e.s.every(s => s.by === "o" && /관심 단계/.test(s.no)), V.ev);
ok("관심 단계가 모름이면 사기 거절", (await call("buy", { id: "p1", c: "010120" })).ok === false);
T("2026-12-28T15:35:00"); await evtCron(env, now); V = await call(""); ok("후보 시세를 받음", V.ev[0].s.every(s => s.px && s.r20 === 22), [V.ev[0].s, V.log]);
if (process.argv[2]) writeFileSync(process.argv[2] + ".first", JSON.stringify(V));
let m = await put([{ event: "낡은 전력망 교체", attention: "차분함", attention_basis: "거래대금 1.1배", stocks: [{ name: "LS ELECTRIC", code: "010120", exit: "북미 수주가 두 분기 줄면", what: "전력 69%", url: "javascript:alert(1)" }, { name: "없는회사", code: "999999" }, { name: "효성중공업", code: "010120" }] }]);
V = await call(""); e = V.ev[0]; ok("받기: 줄인 이름도 같은 이벤트, 틀린 회사는 빼고 알림", V.ev.length === 10 && e.att === "차분함" && e.s.filter(s => s.by === "p").length === 1 && /999999/.test(m) && e.s.length === 3 && !e.s[0].url, [m, e]);
ok("판단이 바뀐 기록이 남음", e.h && e.h[0][1] === "모름"); ok("팔 조건이 없는 종목은 못 삼", /팔 조건/.test(e.s.find(s => s.c === "267260").no), e.s); ok("팔 조건이 있으면 살 수 있음", e.s[0].no === "", e.s[0]);
await put([{ event: "낡은 전력망 교체", stocks: [{ name: "LS ELECTRIC", code: "010120", exit: "북미 수주가 두 분기 줄면" }, { name: "효성중공업", code: "298040", exit: "x" }] }]); V = await call(""); ok("한 주가 200만 원을 넘으면 못 삼", /넘어요/.test(V.ev[0].s.find(s => s.c === "298040").no), V.ev[0].s);
await put([{ event: "새 감염병", verdict: "들어갈 만함", kind: "관심", attention: "눈뜸", stocks: [{ name: "가나다제약", code: "222222", safe: true }, { name: "라마소재", code: "333333" }] }, { event: "선거", verdict: "들어갈 만함", kind: "관심", attention: "열광 (거래대금)", stocks: [{ name: "바사정치", code: "444444", safe: true, sell_by: "2027-02-05" }] }]);
T("2026-12-28T15:50:00"); await evtCron(env, now); V = await call(""); const A = V.ev[10], P = V.ev[11];
ok("새 관심 이벤트: 안전 확인된 것만", A.s[0].no === "" && /관리종목/.test(A.s[1].no) && /열광/.test(P.s[0].no), [A, P]);
T("2026-12-29T10:00:00"); await call("buy", { id: "p1", c: "010120" }); V = await call("buy", { id: A.id, c: "222222" }); ok("사기", V.w.length === 2 && V.w.every(w => w.st === "wait"), V); ok("같은 종목 두 번 안 됨", (await call("buy", { id: "p1", c: "010120" })).ok === false);
T("2027-01-08T15:20:00"); await evtCron(env, now); await (T("2027-01-08T15:35:00"), evtCron(env, now)); V = await call(""); let [x, y] = V.w;
ok("산 값은 누른 날 종가, 한도까지", x.bd === "2026-12-29" && x.q0 === 200 && y.q0 === 50 && x.ir === 0.7 && x.r === 6.9 && V.upto === "2027-01-07", [x, y, V.upto, V.log]);
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(V));
ok("관심은 직접 못 팔고, 실적은 직접 팖", (await call("sell", { id: y.id })).ok === false && (await call("sell", { id: x.id })).ok === true);
await put([{ event: "새 감염병", gone: true }]); T("2027-01-13T15:35:00"); await evtCron(env, now); V = await call("");
ok("이유가 사라지면 저절로, 팔기도 반영", V.w.every(w => w.st === "off") && V.w[0].sell[0].d === "2027-01-11" && V.w[1].sell[0].d === "2027-01-11", V.w.map(w => w.sell));
const g = JSON.parse(await pfTool(env, "orbital_portfolio_get", {}, now)); ok("성적 되돌려 읽기", g.가상매매.length === 2 && g.전체돈 === V.total && V.total > 1e7, g);
let threw = 0; try { await put([{ event: "x", verdict: "아무거나" }]); } catch { threw = 1; } ok("모르는 판단은 거절", threw);
ok("다른 자리는 쓰지 않음", !Object.keys(KV).some(k => k.startsWith("stk:") && k !== "stk:snap"), Object.keys(KV));
process.exit(bad ? 1 : 0);
