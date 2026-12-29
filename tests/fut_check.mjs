// 이벤트별주가 「미래」 서버 점검 (worker/evtfut.js): 가짜 저장소·AI·시세·시계로 예측 → 지켜보기 → 가상 매입 → 채점. node tests/fut_check.mjs [화면 점검용 자료 파일]
import { writeFileSync } from "node:fs";
import { handleEvt, evtCron } from "../worker/evt.js";
import { span } from "../worker/evtfut.js";
let bad = 0, now = 0, calls = 0, fail = 0, ai = {}; const ok = (n, c, x) => { console.log((c ? "✔ " : "✖ ") + n + (c ? "" : " → " + JSON.stringify(x))); if (!c) bad++; };
const T = s => { now = Date.parse(s + "+09:00"); }; Date.now = () => now;
const KV = { "stk:snap": JSON.stringify({ s: { "111111": [0, 0, 0, 0, "가나전자"] } }), "evt:s": "" }, env = { BACKUP: { get: async k => KV[k] || null, put: async (k, v) => { KV[k] = v; } }, DATA_GO_KR_KEY: "k", ANTHROPIC_API_KEY: "x", TAVILY_API_KEY: "x" };
const days = []; for (let t = Date.parse("2025-06-02"); t < Date.parse("2027-08-01"); t += 864e5) { const w = new Date(t).getUTCDay(); if (w && w < 6) days.push(new Date(t).toISOString().slice(0, 10)); }
globalThis.fetch = async u => {
  u = new URL(String(u)); const J = x => new Response(JSON.stringify(x));
  if (u.host === "api.anthropic.com") return J({ content: [{ type: "text", text: JSON.stringify(ai) }], model: "m" });
  if (u.host === "api.tavily.com") return J({ results: [{ title: "기사", url: "https://example.com/a", content: "본문" }] });
  if (u.host !== "apis.data.go.kr") return new Response("<rss></rss>");
  calls++; if (fail) return new Response("Forbidden", { status: 403 });
  const q = u.searchParams, ix = u.pathname.includes("Index"), c = q.get("likeSrtnCd"), last = new Date(now - 864e5 + 9 * 3600e3).toISOString().slice(0, 10);
  const L = days.filter(d => d <= last && d.replace(/-/g, "") >= q.get("beginBasDt")).reverse();   // 종목은 2026-12-29부터 하루 1%씩, 지수는 0.1%씩
  return J({ response: { header: { resultCode: "00" }, body: { items: { item: L.map(d => ({ basDt: d.replace(/-/g, ""), srtnCd: c, itmsNm: "이름", idxNm: q.get("idxNm"), fltRt: d < "2026-12-29" ? "0" : ix ? "0.1" : c === "255220" ? "-1" : "1", clpr: "10000", trqu: "1", lstgStCnt: "1" })) } } } });
};
const call = (p, b) => handleEvt({ method: b ? "POST" : "GET", json: async () => b }, env, new URL("https://x/api/evt/f" + (p ? "/" + p : "")));
ok("기간 나누기: 석 달 안·1년쯤·그 뒤", span("2026-12-27", "2027-03-31") === 0 && span("2026-12-27", "2028-01-31") === 1 && span("2026-12-27", "2028-12-31") === 2);
T("2026-12-27T01:00:00"); let V = await call("");
ok("처음 미래 여섯: 단기 1·중기 3·장기 2", V.ok && [0, 1, 2].map(h => V.f.filter(f => f.h === h).length).join() === "1,3,2", V.f && V.f.map(f => f.h));
ok("모든 미래에 확인하는 날·조건·확률·출처·후보", V.f.every(f => f.q && f.by && f.p > 0 && f.p < 100 && f.src.length && f.s.length && f.lack));
ok("시세 전에는 값이 비어 있음", V.f.every(f => f.s.every(s => s.l === null)));
let r = await call("watch", { id: "f4", c: "010120" }); ok("지켜보기", r.w.length === 1 && r.w[0].h === 1 && !r.w[0].b, r);
ok("같은 종목은 한 번만", (await call("watch", { id: "f1", c: "010120" })).ok === false);
const W = r.w[0].id; T("2026-12-28T15:10:00"); await evtCron(env, now); V = await call("");
ok("시세를 받음 (후보 7곳 + 지수)", V.upto === "2026-12-25" && Object.values(V.q).filter(q => q.to).length === new Set(V.f.flatMap(f => f.s.map(s => s.c))).size, V.q);
ok("위험 자료가 없으면 비움", Object.values(V.q).every(q => q.rd === undefined));
const f0 = KV["evt:f"]; T("2026-12-28T15:25:00"); await evtCron(env, now); ok("같은 날 후보 시세는 다시 안 받음", KV["evt:f"] === f0);   // 이때는 「풀리는 날」(evt:r)이 시세를 받는다
T("2026-12-29T15:19:00"); r = await call("buy", { id: W }); ok("가상 매입", r.w[0].b === now && r.w[0].t === null, r);
ok("산 날에는 못 팜", (await call("sell", { id: W })).ok === false); ok("산 종목은 그만 보기 안 됨", (await call("stop", { id: W })).ok === false);
T("2027-01-05T15:10:00"); await evtCron(env, now); V = await call(""); let t = V.w[0].t;
ok("산 값은 누른 날 종가, 그 뒤 오름만 셈", t.a === "2026-12-29" && t.b === "2027-01-04" && t.r === 4.1 && t.ir === 0.4, t);
ok("기다린 효과 = 나온 날 종가에서 산 날까지", V.w[0].see.a === "2026-12-28" && V.w[0].see.b === "2026-12-29" && V.w[0].see.r === 1, V.w[0].see);
r = await call("sell", { id: W }); T("2027-01-06T15:10:00"); await evtCron(env, now); V = await call(""); ok("판 날에서 멈추고 성적에 셈", V.sc.sold === 1 && V.sc.win === 1 && V.w[0].t.end === 1 && V.w[0].t.b === "2027-01-05", [V.sc, V.w[0].t]);
ok("확인하는 날 전에는 틀림으로 못 매김", (await call("out", { id: "f2", y: 0 })).ok === false);
await call("out", { id: "f2", y: 1 }); T("2027-01-08T15:10:00"); await evtCron(env, now); V = await call("");
ok("확인하는 날 전에 일어난 것은 아직 안 셈", V.sc.n === 0 && V.sc.early === 1 && V.sc.m === 0, V.sc);
{ const k = now; T("2032-01-05T10:00:00"); V = await call(""); T(new Date(k + 324e5).toISOString().slice(0, 19)); }
ok("미래와 주가를 따로 채점: 맞은 미래의 후보 셋 중 둘 이익, 하나 손해", V.sc.n === 1 && V.sc.k === 1 && V.sc.g[0].join() === "2,1" && V.sc.m === 3 && Math.abs(V.sc.br - 0.7225) < 0.001, V.sc);
r = await call("out", { id: "f2", y: null }); ok("하루가 지나면 채점을 못 되돌림", r.ok === false);
T("2027-04-01T10:00:00"); V = await call(""); ok("확인하는 날이 지나면 묻기", V.f.find(f => f.id === "f1").due === 1 && !V.f.find(f => f.id === "f4").due); r = await call("out", { id: "f1", y: 0 }); ok("그 뒤에는 틀림으로 매김", r.ok && r.sc.k === 0 && r.sc.n === 1 && r.sc.early === 1);
ai = { t: "정년이 늘어난다", q: "정년 65세 법이 본회의 통과", by: "2027-12-31", p: 50, lack: "일손", why: "까닭", wrong: "틀림", s: [{ n: "가나전자", c: "999999", k: 2, w: "로봇", ok: true, st: 7, sh: "" }, { n: "없는회사", c: "111111" }] };
r = await call("add", { text: "정년 연장", ev: "e1" }); let f = r.f && r.f.find(x => x.id === r.id); ok("AI가 적은 미래: 이름으로 번호를 고치고, 없는 회사와 이상한 단계는 뺌", f && f.s.length === 1 && f.s[0].c === "111111" && f.s[0].st === undefined && f.s[0].k === 2 && f.h === 0 + 1, r);
for (const [n, x] of [["지난 날", { by: "2027-01-01" }], ["확률 0", { p: 0 }], ["회사 없음", { s: [] }]]) { const k = ai; ai = { ...ai, ...x }; ok("AI 답 거르기: " + n, (await call("add", { text: "x" })).ok === false); ai = k; }
r = await call("drop", { id: f.id }); ok("지우면 지운 예측으로 셈", r.drop === 1 && !r.f.some(x => x.id === f.id));
fail = 1; T("2027-04-02T15:10:00"); await evtCron(env, now); V = await call(""); ok("시세를 못 받아도 앞의 값은 그대로", !!V.log && V.w[0].t.r != null, V.log); fail = 0;
ok("다른 기록은 건드리지 않음", !("evt:f" in {}) && KV["stk:snap"].includes("가나전자") && Object.keys(KV).every(k => ["stk:snap", "evt:s", "evt:f", "evt:h", "evt:n", "evt:r"].includes(k)), Object.keys(KV));
if (process.argv[2]) { T("2027-01-05T15:10:00"); KV["evt:f"] = ""; T("2026-12-27T01:00:00"); await call("watch", { id: "f4", c: "010120" }); await call("watch", { id: "f1", c: "298040" }); await call("watch", { id: "f6", c: "348340" }); await call("watch", { id: "f2", c: "267270" });
  T("2026-12-29T10:00:00"); let v = await call(""); await call("buy", { id: v.w[3].id }); T("2027-01-05T15:10:00"); await evtCron(env, now); const F = JSON.parse(KV["evt:f"]); Object.assign(F.q["010120"], { rk: 0, rd: "2027-01-05" }); Object.assign(F.q["348340"], { rk: 1, rd: "2027-01-05" }); KV["evt:f"] = JSON.stringify(F);
  writeFileSync(process.argv[2], JSON.stringify(await call(""))); }
console.log(bad ? "✖ " + bad + "건 실패" : "✔ 모두 통과"); process.exit(bad ? 1 : 0);
