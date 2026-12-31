// 종목선별(단타·장타)의 시세 점검: node tests/stk_check.mjs [실제 시세 폴더]
// 가짜 공공데이터포털로 며칠을 돌려 본다: 시세 기록 새로 채우기 → 거래일 돌리기 → 사고팔기 → 1년 시세 → PC가 보낸 임시 종가
import { readFileSync, readdirSync } from "node:fs";
import { createHash, webcrypto } from "node:crypto";
if (!globalThis.crypto) globalThis.crypto = webcrypto;
const { stockStep, handleStock, stockHealth, pcCodes } = await import("../worker/stock.js"), { handlePc } = await import("../worker/pc.js"), { yrPack } = await import("../worker/stockrb.js"), { adjust } = await import("../worker/stockpub.js"), { default: W } = await import("../worker/index.js");
let bad = 0; const ok = (t, c, x = "") => { console.log((c ? "✔ " : "✖ ") + t + (c ? "" : "  " + x)); if (!c) bad++; };

/* 자료: { 날: [[종목, 날, 시가, 고가, 저가, 종가, 전일대비, 거래량, 거래대금, 시총]] } */
const dir = process.argv[2], DAY = {}, IX = {}; let NM = {}; const iso = d => String(d).replace(/^(\d{4})(\d\d)(\d\d)$/, "$1-$2-$3");
if (dir) { for (const f of readdirSync(dir + "/d")) DAY[iso(f.slice(0, 8))] = JSON.parse(readFileSync(dir + "/d/" + f, "utf8")); NM = JSON.parse(readFileSync(dir + "/nm.json", "utf8")); for (const [d, v] of Object.entries(JSON.parse(readFileSync(dir + "/ix.json", "utf8")))) IX[iso(d)] = v; }
else {
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, days = []; for (let t = Date.parse("2025-08-01"); t <= Date.parse("2026-12-29"); t += 864e5) if (new Date(t).getUTCDay() % 6) days.push(new Date(t).toISOString().slice(0, 10));
  const { CORP } = await import("../worker/corp.js"), codes = [...CORP.keys()].slice(0, 2300), p = {}; codes.forEach((c, i) => { NM[c] = ["회사" + i, i % 3 ? "KOSDAQ" : "KOSPI"]; p[c] = 2000 + Math.floor(rnd() * 50000); });
  days.forEach((d, k) => { IX[d] = 4000 + k; DAY[d] = codes.map((c, i) => { let b = p[c]; if (i === 5 && k === days.length - 3) b = Math.round(b / 5); const o = Math.round(b * (1 + (rnd() - 0.48) * 0.03)), q = Math.max(100, Math.round(o * (1 + (rnd() - 0.5) * 0.06 + (rnd() > 0.97 ? 0.06 : 0)))), v = Math.floor(2e5 + rnd() * (rnd() > 0.9 ? 4e6 : 1e6)); p[c] = q; return [c, 0, o, Math.max(o, q), Math.min(o, q), q, q - b, v, v * q, q * 2e7]; }); });
}
const DS = Object.keys(DAY).sort(), at = d => DS.indexOf(d), START = DS[DS.length - 7];

/* 가짜 바깥: 그날 시세는 다음 거래일 13시 뒤에만 */
let drop = 11, NOW = 0, calls = 0, most = 0, naver = [], news = {}; const RD = Date;
globalThis.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(NOW); } static now() { return NOW; } };
const seen = d => { const i = at(d), nx = DS[i + 1] || "2026-12-30"; return NOW >= RD.parse(nx + "T13:00:00+09:00"); }, ymd = d => d.replace(/-/g, "");
const rec = x => ({ basDt: "", srtnCd: x[0], itmsNm: NM[x[0]][0], mrktCtg: NM[x[0]][1], mkp: x[2], hipr: x[3], lopr: x[4], clpr: x[5], vs: x[6], fltRt: String(Math.round(x[6] / (x[5] - x[6]) * 1e4) / 100), trqu: x[7], trPrc: x[8], mrktTotAmt: x[9] });
const by = {}; for (const d of DS) for (const x of DAY[d]) (by[x[0]] = by[x[0]] || []).push([d, x]);
const J = o => new Response(JSON.stringify(o));
globalThis.fetch = async u => {
  u = new URL(String(u)); calls++; if (/data.go.kr/.test(u.hostname) && (drop = (drop * 48271) % 2147483647) % 100 < 15) throw new Error("연결 끊김"); const q = u.searchParams;
  if (/naver/.test(u.hostname)) { naver.push(u.pathname); if (/disclosure/.test(u.pathname)) return J([]); return new Response("", { status: 403 }); }
  if (u.hostname === "ecos.bok.or.kr") return J({ StatisticSearch: { row: [{ TIME: u.pathname.split("/").at(-2), DATA_VALUE: "3.6" }] } });
  if (u.hostname === "opendart.fss.or.kr") return J(news[q.get("corp_code")] || { status: "013" });
  if (u.hostname !== "apis.data.go.kr") throw new Error("모르는 곳 " + u.hostname);
  const n = Number(q.get("numOfRows")), pg = Number(q.get("pageNo")); let L;
  if (/Index/.test(u.pathname)) L = DS.filter(d => seen(d) && ymd(d) >= q.get("beginBasDt") && ymd(d) < q.get("endBasDt")).map(d => ({ basDt: ymd(d), idxNm: "코스피", mkp: IX[d] - 1, clpr: IX[d], fltRt: "0" })).reverse();
  else if (q.get("basDt")) { const d = iso(q.get("basDt")); L = DAY[d] && seen(d) ? DAY[d].map(x => ({ ...rec(x), basDt: ymd(d) })) : []; }
  else L = (by[q.get("likeSrtnCd")] || []).filter(([d]) => seen(d) && ymd(d) >= q.get("beginBasDt") && ymd(d) < q.get("endBasDt")).map(([d, x]) => ({ ...rec(x), basDt: ymd(d) })).reverse();
  return J({ response: { header: { resultCode: "00" }, body: { items: { item: L.slice((pg - 1) * n, pg * n) } } } });
};
const KV = {}, PK = "k".repeat(32), env = { DATA_GO_KR_KEY: "k", OPENDART_KEY: "d", PC_KEY: PK, WAIT: 0, APP_PASSWORD: "x", BACKUP: { get: async k => KV[k] ?? null, put: async (k, v) => { KV[k] = v; }, delete: async k => { delete KV[k]; } } }, G = k => JSON.parse(KV[k] || "null");

/* 처음 상태: START 까지는 예전 방식으로 돌려 둠 */
NOW = RD.parse(DS[at(START) + 1] + "T10:00:00+09:00"); await stockStep(env, true); { const S = G("stk:s") || {}; const k = await import("../worker/stockrb.js"), z = await import("../worker/stockrx.js"); S.ver = 2; S.sets = [...k.RB_SETS, ...z.RX_SETS].map(s => ({ ...s, sec: s.sec || "y1", conds: [], miss: [], buy: "close", v: 1, on: true, since: START })); S.tr = []; S.idx = { [START]: [IX[START], IX[START]] }; S.hit = { d: START, by: {} }; S.day = { d: START, ph: "done" }; S.log = []; S.clr1 = { at: START, n: 0, tr: 0 }; delete S.pub; delete S.sd; delete S.y1; for (const f of ["seeded", "ml1", "fix1", "long1", "long1b", "long2", "long3", "nobig1", "roe1", "rb1", "off1", "rx1"]) S[f] = true; for (const k of Object.keys(KV)) delete KV[k]; KV["stk:s"] = JSON.stringify(S); naver.length = 0; }
const evening = async d => { NOW = RD.parse(d + "T16:00:00+09:00"); const out = []; for (; NOW < RD.parse(d + "T23:56:00+09:00"); NOW += 3e5) { calls = 0; const r = await stockStep(env, false); most = Math.max(most, calls); if (r.msg !== "쉬는 차례") out.push(r.msg); } return out; };

const T1 = DS[at(START) + 1], T2 = DS[at(START) + 2], T3 = DS[at(START) + 3];
let m = await evening(T1), S = G("stk:s");
ok("첫날 저녁: 시세 기록을 공식 값으로 새로 채움", S.pub === START, JSON.stringify([S.sd, m.slice(-2), S.log]));
{ let n = 0, e = 0; for (let k = 0; k < 40; k++) for (const [c, r] of Object.entries(G("stk:h:" + k))) { n++; const L = adjust(by[c].filter(x => x[0] <= START).slice(-70).map(([d, x]) => ({ d, o: x[2] || null, p: x[5], v: x[7], b: x[5] - x[6] }))); if (JSON.stringify(L.map(x => [x.d, x.o, x.c, x.v])) !== JSON.stringify(r)) e++; } ok("  종목 기록 " + n + "개가 원자료와 같음", n > 2000 && !e, e + "개 다름"); }
ok("  만들던 조각은 지워짐", !Object.keys(KV).some(k => /^stk:pd/.test(k)));
ok("첫날 저녁: 1년 시세도 만듦", S.y1 && S.y1.d === START, JSON.stringify(S.y1) + m.at(-1));
if (S.y1) { const Y = G("stk:y1").r; let e = 0, n = 0, w = 0; for (const c of Object.keys(by)) { if (!NM[c] || NM[c][1] === "KONEX") continue; const L = adjust(by[c].filter(x => x[0] <= START && x[0] >= DS[at(START) - 244]).map(([d, x]) => ({ d, p: x[5], v: x[7], b: x[5] - x[6] }))).map(x => x.c).reverse(), y = by[c].some(x => x[0] === START) && L.length ? yrPack(L) : null; if (!y || !Y[c]) { if (y) e++; continue; } n++; const q = y.reduce((a, v, i) => Math.max(a, v == null ? (Y[c][i] == null ? 0 : 1) : Math.abs(Y[c][i] / v - 1)), 0); if (q > 1e-3) e++; w = Math.max(w, q); } ok("  1년 요약 " + n + "종목이 예전 셈과 같음 (0.1% 안)", n > 1500 && !e, e + "개 다름, 최대 " + w); }

m = await evening(T2); S = G("stk:s");
ok("둘째 날 저녁: 전날(" + T1 + ")을 돌림", S.hit.d === T1 && S.day.ph === "done", JSON.stringify([S.hit.d, S.day.ph, S.log, m.slice(-3)]));
const sn = G("stk:snap"); ok("  시세 " + Object.keys(sn.s).length + "종목, 종가가 원자료와 같음", sn.d === T1 && DAY[T1].every(x => !sn.s[x[0]] || sn.s[x[0]][0] === x[5]));
const nt = S.tr.filter(t => t.sid === "nt1"), rb = S.tr.filter(t => t.sec === "y1"); console.log("  산 것: 밤 넘기기 " + nt.length + ", 장타 " + rb.length);
ok("  산 날과 산 값은 그 거래일의 종가", S.tr.length > 0 && S.tr.every(t => t.ed === T1 && t.ep === DAY[T1].find(x => x[0] === t.c)[5]));
if (nt.length) { const c = nt[0].c, L = adjust(by[c].filter(x => x[0] <= T1).slice(-21).map(([d, x]) => ({ d, o: x[2] || null, p: x[5], v: x[7], b: x[5] - x[6] }))), s = L.slice(1).reduce((a, x, i) => a + Math.log(x.o / L[i].c), 0), g = G("stk:rb").g[c][1].reduce((a, x) => a + x, 0); ok("  20밤의 합이 직접 셈한 것과 같음", Math.abs(s - g) < 0.001, s + " " + g); }

/* PC 임시 종가: T2 저녁에 T2 종가를 보냄 */
NOW = RD.parse(T2 + "T18:10:00+09:00"); const pc = (b, k = PK, me = "POST") => W.fetch(new Request("https://x/api/pc", { method: me, headers: { Authorization: "Bearer " + k }, ...(me === "POST" ? { body: typeof b === "string" ? b : JSON.stringify(b) } : {}) }), env).then(async r => [r.status, await r.json()]);
const [w0, want] = await pc({ want: true }); ok("PC가 받을 종목 번호를 줌", w0 === 200 && want.codes.length === new Set(S.tr.map(t => t.c)).size, JSON.stringify(want).slice(0, 200)); ok("  번호 말고는 아무것도 안 줌", Object.keys(want).join() === "ok,codes");
ok("틀린 열쇠는 막음", (await pc({ want: true }, "z".repeat(32)))[0] === 401 && (await pc("", PK, "GET"))[0] === 405); ok("열쇠가 없으면 닫혀 있음", (await handlePc(new Request("https://x/api/pc"), { ...env, PC_KEY: "" }, async () => true)).status === 503);
const cl = (c, d) => { const x = DAY[d].find(x => x[0] === c); return x && x[5]; }, QQ = want.codes.map(c => [c, cl(c, T2), "15:30"]).filter(x => x[1]);
ok("어제 날짜·깨진 글은 안 받음", (await pc({ d: T1, q: QQ }))[0] === 400 && (await pc("{"))[0] === 400);
{ const t = NOW; NOW = RD.parse(T2 + "T14:00:00+09:00"); ok("장중에는 안 받음", (await pc({ d: T2, q: QQ }))[0] === 400); NOW = t; }
const sent = await pc({ d: T2, q: [...QQ, ["999999", 100, "15:30"], [QQ[0][0], -5, "15:30"]] }); ok("오늘 종가를 받음 (안 산 종목·이상한 값은 버림)", sent[1].n === QQ.length, JSON.stringify(sent));
{ const c = QQ[0][0], r = await handleStock(new Request("https://x/api/stock/live"), env, new URL("https://x/api/stock/live?c=" + c)); ok("「지금」은 PC의 임시 값", r.q[c][0] === cl(c, T2) && r.q[c][1] === T2 && r.q[c][3] === 1, JSON.stringify(r)); }
ok("잠금 없이 보이는 상태에 값·종목이 없음", !JSON.stringify(await stockHealth(env)).match(new RegExp(QQ.map(x => x[0]).join("|"))));

m = await evening(T3); S = G("stk:s"); const cn = S.tr.filter(t => t.sid === "nt1" && t.st === "closed");
ok("셋째 날 저녁: " + T2 + "을 돌림", S.hit.d === T2 && S.day.ph === "done", JSON.stringify([S.hit.d, S.day, S.log]).slice(0, 600));
ok("  밤 넘기기는 다음 거래일 시가에 팖 (" + cn.length + "건)", !nt.length || cn.length === nt.length && cn.every(t => t.xd === T2 && t.xp === DAY[T2].find(x => x[0] === t.c)[2]), JSON.stringify(cn[0]));
ok("  PC 값이 공식 종가와 같았는지 셈", S.pcv && S.pcv.n === QQ.filter(x => G("stk:snap").s[x[0]]).length && S.pcv.bad === 0, JSON.stringify(S.pcv));
{ const c = QQ[0][0], r = await handleStock(new Request("https://x/api/stock/live"), env, new URL("https://x/api/stock/live?c=" + c)); ok("「지금」이 공식 종가로 돌아옴", r.q[c][3] === 0 && r.q[c][1] === T2); }
/* 며칠 쉬었다 켜도 빠진 날을 차례로 돌림 */
const Z = DS[at(START) + 5]; m = await evening(Z); S = G("stk:s"); ok("못 돌린 날을 하루씩 따라잡음", S.hit.d === DS[at(Z) - 1] && Object.keys(S.idx).length === at(Z) - at(START), S.hit.d + " " + JSON.stringify(S.log));
if (!dir) { const c = Object.keys(NM)[5]; let r; for (let k = 0; k < 40; k++) r = r || G("stk:h:" + k)[c]; const L = adjust(by[c].filter(x => x[0] <= S.hit.d).slice(-70).map(([d, x]) => ({ d, o: x[2], p: x[5], v: x[7], b: x[5] - x[6] }))); ok("액면분할한 종목은 앞의 값을 고침", L.every((x, i) => Math.abs(x.c / r[i][2] - 1) < 0.001) && r.length === L.length); }
ok("한 바퀴의 바깥 요청이 40번을 넘지 않음 (가장 많을 때 " + most + ")", most <= 40);
ok("네이버에 묻지 않음", !naver.length, [...new Set(naver)].slice(0, 5).join());
{ delete env.OPENDART_KEY; await evening(DS[at(Z) + 1]); ok("공시 열쇠가 없으면 공시만 네이버", naver.length > 0 && naver.every(p => /disclosure/.test(p))); }
console.log("산 것 표본", JSON.stringify(S.tr.slice(0, 2)), "\n기록", S.log.slice(0, 4).join(" | "), "\nKV 가장 큰 것", Object.entries(KV).map(([k, v]) => [k, Math.round(v.length / 1024)]).sort((a, b) => b[1] - a[1]).slice(0, 4).join(" · "));
console.log(bad ? "✖ " + bad + "가지 틀림" : "✔ 모두 통과"); process.exit(bad ? 1 : 0);
