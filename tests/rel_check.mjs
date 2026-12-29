// 「갈림길」 서버 점검 (worker/evtrel.js): 가짜 저장소·시세·시계로 받기 → 그날의 실제 등락 → 평균. node tests/rel_check.mjs [화면 점검용 자료 파일]
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { handleEvt } from "../worker/evt.js";
import { OURS, PG, PRED, FIN } from "../worker/evtrel60.js";
import { ROWS, forkOf, buyOf, relCron, relHealth, relPut, relPath, ours } from "../worker/evtrel.js";
const asked = []; let nav = null; let bad = 0, now = 0, calls = 0, down = ""; const ok = (n, c, x) => { console.log((c ? "✔ " : "✖ ") + n + (c ? "" : " → " + JSON.stringify(x))); if (!c) bad++; };
const T = s => { now = Date.parse(s + "+09:00"); }; Date.now = () => now;
const off = ["2026-12-25", "2026-12-31", "2027-01-01", "2027-01-08"], days = []; for (let t = Date.parse("2026-09-21"); t < Date.parse("2027-03-01"); t += 864e5) { const d = new Date(t).toISOString().slice(0, 10), w = new Date(t).getUTCDay(); if (w && w < 6 && !off.includes(d)) days.push(d); }
const KV = {}, env = { DATA_GO_KR_KEY: "k", BACKUP: { get: async k => KV[k] ?? null, put: async (k, v) => { KV[k] = v; } } };
globalThis.fetch = async u => { u = new URL(String(u)); calls++; if (u.hostname === "polling.finance.naver.com") { asked.push(u.pathname); return nav ? new Response(JSON.stringify(nav)) : new Response("", { status: 403 }); } const q = u.searchParams, ix = u.pathname.includes("Index"), c = q.get("likeSrtnCd"), last = new Date(now - 864e5 + 9 * 3600e3).toISOString().slice(0, 10); if (c && c === down) throw new Error("끊김");
  const L = days.filter(d => d <= last).map(d => ({ basDt: d.replace(/-/g, ""), srtnCd: c, itmsNm: (ROWS.find(r => r[1] === c) || [])[2], mrktCtg: c === "010130" ? "KOSPI" : "KOSDAQ", idxNm: q.get("idxNm"), fltRt: ix ? (q.get("idxNm") === "코스피" ? "1" : "-.5") : c === "372800" && d === "2026-12-30" ? "-4.2" : "0", clpr: "1000", trqu: (c === "123840" && d === "2026-12-30") || (c === "051780" && d === "2026-12-29") ? "0" : "9" }));
  return new Response(JSON.stringify({ response: { header: { resultCode: "00" }, body: { items: { item: L } } } })); };
const view = () => handleEvt({ method: "GET" }, env, new URL("https://x/api/evt/r")), row = (V, c, d) => V.rows.find(r => r.c === c && (!d || r.d === d));
const spin = async n => { let k = 0; for (let i = 0; i < n; i++) { k += await relCron(env, now); now += 3e5; } return k; };
ok("59줄 51곳, 답의 수", ROWS.length === 59 && new Set(ROWS.map(r => r[1])).size === 51 && ["더", "비슷", "평균만", "모름"].map(a => ROWS.filter(r => r[4] === a).length).join() === "9,36,13,1");
ok("미리 적은 답은 그대로", createHash("sha256").update(JSON.stringify(ROWS)).digest("hex").slice(0, 16) === "7f4efb632d38475c", createHash("sha256").update(JSON.stringify(ROWS)).digest("hex").slice(0, 16));
ok("종목번호는 글자 섞인 여섯 자리", ROWS.every(r => /^[0-9A-Z]{6}$/.test(r[1])) && ROWS.some(r => r[1] === "0017J0") && ROWS.some(r => r[1] === "000490"));
{ const A = [0, 1, 2, 3, 4].map(i => ROWS.filter(r => forkOf(r) === i)); ok("갈림길 다섯, 한 갈림길에 미리 적은 답은 하나", A.map(a => a.length).join() === "9,4,32,13,1" && A[1].map(r => r[2]).join() === "아이씨티케이,파인테크닉스,미트박스,엔알비" && A.map(a => [...new Set(a.map(r => r[4]))].join("+")).join() === "더,비슷,비슷,평균만,모름", A.map(a => a.length)); }
T("2026-12-29T19:30:00"); let V = await view(); ok("시세가 없어도 목록은 나옴", V.ok && V.rows.length === 59 && !V.rows.some(r => r.res));
down = "226330"; let n = await spin(6), h = await relHealth(env); ok("처음 받기는 한 번에 24번 넘게 부르지 않고, 하나가 끊겨도 나머지는 받음", n <= 4 && calls <= n * 23 && h.px >= 50, [n, calls, h]);
down = ""; T("2026-12-29T20:30:00"); await spin(3); h = await relHealth(env); ok("끊긴 종목은 다시 받음", h.px === 51 && !h.err && !h.bad.length, h);
calls = 0; await spin(6); ok("받을 것이 없으면 부르지 않음", calls === 0, calls);
// 키움에서 받은 임시 값 (지어낸 시험 값)
{ const put = (closes, d = "2026-12-29") => relPut(env, { closes_date: d, closes }, now).catch(e => "✖" + e.message); V = await view(); const px = c => V.q[c].px, n = c => ROWS.find(r => r[1] === c)[2];
  const m = await put([{ name: n("372800"), price: px("372800") + 7 }, { name: n("083470"), price: px("083470"), time: "15:14" }, { name: n("000490"), halted: true }, { name: "없는회사", price: 5 }, { name: n("010130"), price: px("010130") * 2 }]), z = await put([{ name: n("372800"), price: 1 }], "2026-12-28"), s = await put(JSON.stringify([{ name: n("000490"), halted: true }])); ok("글자로 온 표도 읽음", /1곳/.test(s), s);
  V = await view(); ok("키움 임시 값: 이름으로 넣고, 틀린 이름·30% 넘게 벗어난 값·다른 날은 안 받음", /3곳/.test(m) && /없는회사/.test(m) && /30%/.test(m) && z[0] === "✖" && V.q["372800"].b.t === 1 && V.q["372800"].b.p === px("372800") + 7 && V.q["372800"].r === undefined && V.q["083470"].b.h === "15:14" && V.q["000490"].b.halt === 1 && !V.q["010130"].b, [m, z, V.q["372800"], V.q["000490"]]); if (process.argv[2]) writeFileSync(process.argv[2].replace(".json", "_tmp.json"), JSON.stringify(V)); }
T("2026-12-30T16:00:00"); await spin(6); V = await view(); ok("공식 종가가 들어오면 그 값으로, 다르면 키움 값을 함께", V.q["372800"].b.p === 1000 && V.q["372800"].b.k === 1007 && !V.q["372800"].b.t && !V.q["083470"].b.k && !V.q["083470"].b.t && (await relHealth(env)).diff.join() === "372800", V.q["372800"]); ok("그날 종가가 나오기 전에는 비워 둠", !V.rows.some(r => r.res)); ok("산 값은 12월 29일 종가, 거래가 없던 곳은 안 산 것", V.q["372800"].b.p === 1000 && V.q["372800"].r === 0 && V.q["051780"].b.no === 1 && V.q["051780"].r == null, [V.q["372800"], V.q["051780"]]);
ok("12월 29일 값이 없으면 채우지 않음", buyOf({ to: "2026-12-28", s: [["2026-12-28", 5, 0, 9]] }) === null && buyOf({ to: "2026-12-30", s: [["2026-12-28", 5, 0, 9], ["2026-12-30", 5, 0, 9]] }).no === 1);
T("2026-12-31T16:00:00"); await spin(6); V = await view(); const a = row(V, "372800").res;
ok("그날의 등락과 코스닥과의 차이", a.r === -4.2 && a.ir === -0.5 && a.x === -3.7 && a.mk === "코스닥" && a.p === 1000 && a.v === -4.2 && V.q["372800"].r === -4.2 && V.forks[0].have === 8 && V.forks[0].r === -0.5, [a, V.forks[0]]);
ok("거래가 없던 날은 지어내지 않음", row(V, "123840", "2026-12-30").res.no === 1 && V.forks[0].done === 1 && V.forks[0].x === -3.7 && V.forks[2].done === 0 && V.forks[2].out.length === 1, V.forks);
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ ...V, today: "2026-12-31" }));
{ const post = b => handleEvt({ method: "POST", json: async () => b }, env, new URL("https://x/api/evt/r")), r0 = KV["evt:r"], x = await post({ fork: 1, why: "이르다" }), y = await post({ fork: 0, why: " 까닭 " }), z = await view();
  ok("왜: 결과가 나온 갈림길에만, 시세 기록은 그대로", x.ok === false && y.forks[0].why.t === "까닭" && z.forks[0].why.at === "2026-12-31" && !z.forks[1].why && KV["evt:r"] === r0 && (await post({ fork: 9, why: "a" })).ok === false, [x, z.forks[0].why]); await post({ fork: 0, why: "" }); ok("왜: 비우면 지워짐", !(await view()).forks[0].why); }
ok("이치는 넷만, 참고는 5줄", V.forks.map(f => f.y ? 1 : 0).join() === "1,1,1,1,0" && V.rows.filter(r => r.ref).map(r => r.n + r.k + r.d.slice(5)).join() === "MSDI유상증자01-06,하이딥전환사채01-07,대성하이텍전환주식01-08,마음AI전환주식01-18,MSDI유상증자01-26", V.rows.filter(r => r.ref));
{ const get = () => handleEvt({ method: "GET" }, env, new URL("https://x/api/evt/r/now")), k0 = JSON.stringify(KV), v0 = JSON.stringify(await view()), z = (c, p, h) => ({ itemCode: c, closePriceRaw: p, localTradedAt: "2026-12-31T17:32:10+09:00", tradeStopType: { name: h ? "HALTED" : "TRADING" } });
  const a1 = await get(); nav = { datas: [z("372800", "1100"), z("0017J0", "2305"), z("000490", "3790", 1)] }; const a2 = await get(), a3 = await get();
  ok("지금 가격: 51곳을 한 번에, 1분 안에는 다시 안 물음, 막히면 실패로", a1.ok === false && a2.ok && a2.t === "2026-12-31T17:32" && a2.q["372800"].p === 1100 && a2.q["0017J0"].p === 2305 && a2.q["000490"].h === 1 && !a2.q["000490"].p && a3 === a2 && asked.length === 2 && asked[1].split(",").length === 51, [a1, a2, asked.length]);
  ok("지금 가격은 저장하지도 채점에 섞지도 않음", JSON.stringify(KV) === k0 && JSON.stringify(await view()) === v0); }
{ const g = (n, d) => handleEvt({ method: "GET" }, env, new URL("https://x/api/evt/r/g?i=" + ROWS.findIndex(r => r[2] === n && (!d || r[0] === d)))), a = await g("아이티아이즈"), b = await g("뷰티스킨"), h = await handleEvt({ method: "GET" }, env, new URL("https://x/api/evt/r/g?i=99"));
  ok("그래프: 풀린 곳은 전날 = 0, 앞 60일과 뒤의 실제", a.gap === 1 && a.pre.length === 60 && a.pre[59] === 0 && a.post.join() === "-3.7" && a.vol.length === 61 && a.g === "p" && a.a.n === 599, [a.gap, a.pre.length, a.post, a.vol.length]);
  ok("그래프: 안 풀린 곳은 남은 거래일(12/30 → 1/5, 이틀 쉼)만큼 비움", b.gap === 2 && b.pre.length === 59 && !b.post.length && b.pre[58] === 0 && h.ok === false, [b.gap, b.pre.length, b.to]);
  ok("포트폴리오 확정 값: 59줄, 선이 없는 것은 여섯, 묶음마다 띠와 두 선, 앞의 22:20판도 남음", Object.keys(FIN.r).length === 59 && FIN.g.length === 11 && ROWS.every(r => (FIN.r[r[0] + " " + r[1] + " " + r[3]] || [])[1]) && FIN.g.every(g => g[2].length === 13 && g[3].length === 13 && g[3].every((l, k) => l[2] >= g[2][k][1] && l[2] <= g[2][k][2])) && ROWS.filter((r, i) => !relPath({ q: {}, ix: {} }, i).e).map(r => r[2]).join() === "신테카바이오,아이티아이즈,뷰티스킨,MSDI,이엠앤아이,엑셀세라퓨틱스" && createHash("sha256").update(JSON.stringify([PG, PRED])).digest("hex").slice(0, 16) === "4d92e77f0c9aada1");
  ok("12/30에 새 주식이 없는 신테카바이오는 결과로 세지 않음, 처음 적은 줄은 그대로", row(V, "226330").res === null && row(V, "226330").d === "2026-12-30" && V.forks[2].out.map(o => o.n).join() === "신테카바이오" && row(V, "123010", "2027-01-06").fix.skip === 1 && V.forks[0].out.map(o => o.n + o.d).join() === "MSDI2027-01-06" && !row(V, "123010", "2027-01-11").fix && !row(V, "123010", "2027-01-26").fix && row(V, "372800").p === "20.8" && row(V, "372800").fix.p === "2.1");
  ok("그래프: 자료가 없어도 멈추지 않음", ROWS.every((r, i) => relPath({ q: {}, ix: {} }, i).ok));
  ok("오비탈 예측: 모든 줄에 30건 넘는 사례, 잠근 그대로", ROWS.every(r => OURS[ours(r)] && OURS[ours(r)].n >= 30) && createHash("sha256").update(JSON.stringify(OURS)).digest("hex").slice(0, 16) === "93c9b22dd651dd23");
  if (process.argv[2]) writeFileSync(process.argv[2].replace(".json", "_g.json"), JSON.stringify({ a: { ...a, e: (await g("지슨")).e }, b: { ...b, e: (await g("인산가")).e }, c: b, d: await g("신테카바이오") })); }
T("2027-01-04T14:00:00"); calls = 0; await relCron(env, now); ok("다른 시세를 받는 때는 비켜 감", calls === 0);
T("2027-01-12T16:00:00"); await spin(6); V = await view(); ok("코스피 종목은 코스피와, 쉬는 날이면 다음 거래일", row(V, "010130").res.ir === 1 && row(V, "010130").res.mk === "코스피" && row(V, "129920").res.d === "2027-01-11", [row(V, "010130"), row(V, "129920")]);

for (const d of ["19", "22", "27"]) { T("2027-01-" + d + "T16:00:00"); await spin(6); } T("2027-02-02T16:00:00"); await spin(6); V = await view(); ok("끝까지 가면 모두 적힘", V.rows.every(r => r.res || r.fix?.skip), V.rows.filter(r => !r.res)); calls = 0; T("2027-05-15T16:00:00"); await spin(3); ok("끝나면 더 받지 않음", calls === 0, calls);
ok("KV 는 evt:r·evt:k·evt:w 만 씀", Object.keys(KV).join() === "evt:r,evt:k,evt:w", Object.keys(KV));
process.exit(bad ? 1 : 0);
