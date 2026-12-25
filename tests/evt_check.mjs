// 이벤트별주가 서버 점검 (worker/evt.js): 가짜 저장소·AI·시세·시계로 적기 → 잠그기 → 채점까지. 서버 없이 바로: node tests/evt_check.mjs [화면 점검용 자료를 쓸 파일]
import { writeFileSync } from "node:fs";
import { handleEvt, evtCron, plan, pull, fixTiers, svcKey, evtHealth, back, alike } from "../worker/evt.js";
const r1 = x => Math.round(x * 10) / 10; let bad = 0; const ok = (n, c, x) => { console.log((c ? "✔ " : "✖ ") + n + (c ? "" : " → " + JSON.stringify(x))); if (!c) bad++; };
let now = 0; const T = s => { now = Date.parse(s + "+09:00"); }; Date.now = () => now;
const KV = {}, env = { BACKUP: { get: async k => KV[k] ?? null, put: async (k, v) => { KV[k] = v; } }, ANTHROPIC_API_KEY: "x", TAVILY_API_KEY: "x" };
KV["stk:snap"] = JSON.stringify({ s: { "111111": [0, 0, 0, 0, "가나전자"], "222222": [0, 0, 0, 0, "다라부품"], "333333": [0, 0, 0, 0, "마바소재"] } }); const snap0 = KV["stk:snap"];
let ai = {}, calls = 0, fail = "", up = 0.01, flat = 0;
const rnd = (c, d) => { let h = 7; for (const x of c + d) h = (h * 31 + x.charCodeAt(0)) >>> 0; h ^= h >>> 13; h = Math.imul(h, 1274126177) >>> 0; h ^= h >>> 16; let g = (Math.floor(Date.parse(d) / 864e5 / 25) * 2654435761 + [...c].reduce((a, x) => a * 33 + x.charCodeAt(0), 5)) >>> 0; g ^= g >>> 15; return ((h >>> 0) % 1000 / 1000 - .5) * 5 + ((g >>> 0) % 100 / 100 - .5) * 1.6; };   // 흉내 낸 등락률(%)
const days = []; for (let t = Date.parse("2020-01-02"); t < Date.parse("2027-08-01"); t += 864e5) { const w = new Date(t).getUTCDay(); if (w && w < 6) days.push(new Date(t).toISOString().slice(0, 10)); }
globalThis.fetch = async (u, o) => {
  u = new URL(String(u)); const J = (x, s = 200) => new Response(JSON.stringify(x), { status: s });
  if (u.host === "api.anthropic.com") return J({ content: [{ type: "text", text: "답이에요 " + JSON.stringify(ai) }], model: "mock" });
  if (u.host === "api.tavily.com") return J({ results: [{ title: "기사", url: "https://example.com/a", content: "본문" }] });
  calls++; if (fail) return J({ OpenAPI_ServiceResponse: { cmmMsgHeader: { returnReasonCode: fail } } });
  const q = u.searchParams, ix = u.pathname.includes("Index"), c = q.get("likeSrtnCd"), last = new Date(now - 864e5 + 9 * 3600e3).toISOString().slice(0, 10);   // 어제 것까지만 나옴
  const L = days.filter(d => d <= last && d.replace(/-/g, "") >= q.get("beginBasDt") && d.replace(/-/g, "") < (q.get("endBasDt") || "9")).reverse().slice((+q.get("pageNo") - 1) * +q.get("numOfRows"), +q.get("pageNo") * +q.get("numOfRows"));
  const it = L.map(d => ({ basDt: d.replace(/-/g, ""), srtnCd: c, itmsNm: c === "222222" ? "다른회사" : (JSON.parse(snap0).s[c] || [])[4] || "이름" + c, idxNm: "코스피", fltRt: ix ? "0" : c === "111111" && d >= "2026-12-28" ? String(up * 100) : ["222222", "333333"].includes(c) || c === "111111" && d >= "2026-12-28" || flat ? "0" : String(rnd(c, d)), trqu: String(1000 + Math.round(Math.abs(rnd(d, c)) * 3000)) }));
  return J({ response: { header: { resultCode: "00" }, body: { items: { item: it } } } });
};
const call = async (p, b) => handleEvt({ method: b ? "POST" : "GET", json: async () => b }, env, new URL("https://x/api/evt" + (p ? "/" + p : "")));
const A = (d, x = {}) => ({ t: "시험 이벤트", ty: "큰 계약", si: "S", d, rep: false, why: "까닭", wrong: "틀림", t1: [{ n: "가나전자", c: "999999", w: "계약", ok: true }, { n: "없는회사", c: "111111", w: "", ok: true }], t2: [{ n: "다라부품", c: "", w: "부품", ok: false }], t3: [{ n: "마바소재", c: "333333", w: "재료" }], ...x });

ok("확률: 3건 중 3건 45%, 60건 중 36건 56%, 0건 29%", pull(3, 3) === 45 && pull(36, 60) === 56 && pull(0, 0) === 29, [pull(3, 3), pull(36, 60), pull(0, 0)]);
ok("인증키는 두 꼴 모두, 빈칸이 있어도 같게 읽음", ["a+b/c==", " a+b/c==\n", "a%2Bb%2Fc%3D%3D", " a%2Bb%2Fc%3D%3D "].every(k => svcKey(k) === "a%2Bb%2Fc%3D%3D"));
T("2026-12-28T15:19:00"); const p1 = plan("2026-12-28", now); T("2026-12-28T15:20:00"); const p2 = plan("2026-12-28", now);
ok("15:20 뒤에 들은 오늘 소식은 다음 날이 첫날", p1.d === "2026-12-28" && !p1.back && p2.d === "2026-12-29" && !p2.back && plan("2026-12-24", now).back === 1, [p1, p2]);
const F = fixTiers(A("x"), { has: true, by: { "가나전자": "111111" }, nm: { "111111": "가나전자" } }); ok("종목번호는 상장 목록으로 바로잡고 모르는 이름은 뺌", F.tiers[0].length === 1 && F.tiers[0][0].c === "111111" && F.miss.includes("없는회사"), F);
{ const ix = [["a", .1], ["b", 0], ["c", -.1], ["d", 0]], v = back(ix, 3, 3, { b: .1, c: 0 }); ok("이벤트 전 곡선: 전날이 0, 거꾸로 풀어 감", v.length === 3 && v[2] === 0 && v[1] === r1((1 - 1 / .9) * 100) && v[0] === r1((1 / 1.1 - 1 / .9) * 100), v); }
{ const p = Array.from({ length: 60 }, (_, i) => Math.sin(i / 9) * 20), H = { s: { "1|2021-01-01": [...p.map(x => x * 1.2), ...Array(61).fill(-50)], "2|2021-02-01": [...p.map(x => -x), ...Array(61).fill(99)], "3|2021-03-01": [...p.map(x => x * 5), ...Array(61).fill(99)] } }; const z = alike(p, H, () => false); ok("닮은 과거: 모양과 크기가 닮은 것만, 뒤 결과는 안 봄", z.length === 1 && z[0].c === "1", z); }

T("2026-12-28T09:00:00"); let v = await call(""); ok("첫 화면: 뒤늦게 넣은 두 건, 열쇠 없음, 아침 찾기 꺼짐", v.ok && v.ev.length === 2 && v.ev.every(e => e.back) && !v.key && !v.auto && !KV["evt:s"], v); if (process.argv[2]) writeFileSync(process.argv[2] + "0.json", JSON.stringify(v));
ok("확률은 과거 363건 기준, 다시 확인한 세 종류 표시", v.tot === 363 && v.base === 29 && v.types[0].p === 35 && v.types[2].p === 35 && v.types[6].p === 29 && v.types.filter(t => t.chk).length === 3, v.types.map(t => [t.p, t.k, t.m]));
ai = A("2026-12-28"); v = await call("add", { text: "가나전자 큰 계약" }); const id = v.id; let e = v.ev.find(x => x.id === id);
ok("적으면 1·2·3차와 확률이 채워지고 아직 안 잠김", v.ok && e && !e.lk && e.p === 35 && e.tiers.map(x => x.length).join() === "1,1,1" && e.src.length === 1, v); ok("AI가 갈래 글을 빠뜨리면 기본 글", e.br[0] === "좋은 소식이 이어지면", e.br);
ai = A("2026-12-28", { t: "고친 이벤트" }); v = await call("edit", { id, text: "이름 바꿔" }); ok("잠그기 전에는 고칠 수 있음", v.ok && v.ev.find(x => x.id === id).t === "고친 이벤트", v); if (process.argv[2]) writeFileSync(process.argv[2] + "1.json", JSON.stringify(v));
T("2026-12-28T15:25:00"); v = await call(""); ok("15:20이 지나면 저절로 잠김", v.ev.find(x => x.id === id).lk === Date.parse("2026-12-28T15:20:00+09:00"), v.ev[2]);
ok("잠근 뒤에는 못 고침", (await call("edit", { id, text: "또" })).ok === false);
ai = A("2026-12-20", { t: "지난 일" }); v = await call("add", { text: "지난 일" }); const old = v.id; ok("지난 이벤트는 뒤늦게로 표시", v.ev.find(x => x.id === old).back === 1);
ai = "없음"; ok("AI 답을 못 읽으면 기록하지 않음", (await call("add", { text: "x" })).ok === false && JSON.parse(KV["evt:s"]).ev.length === 4);
calls = 0; await evtCron(env, now); ok("열쇠가 없으면 시세를 안 부름", calls === 0);

env.DATA_GO_KR_KEY = "a+b/c=="; T("2027-01-03T17:00:00"); fail = "30"; await evtCron(env, now); ok("처음에는 휴일에도 받아 보고 오류를 남김", /등록되지/.test((await evtHealth(env)).err), KV["evt:s"].slice(-200)); T("2027-01-04T13:30:00"); v = await call("tick", {}); ok("열쇠 오류를 쉬운 말로", !v.ok && /등록되지/.test(v.error), v); fail = "";
await evtCron(env, now); v = await call(""); e = v.ev.find(x => x.id === id); ok("평일 13:30에 시세를 받아 경로를 그림", e.px && e.px.n === 4 && e.px.s["111111"].length === 5 && e.px.s["111111"][0] === 1 && e.px.h.v["111111"].length === 60 && e.px.h.v["111111"][59] === 0 && e.px.h.q["111111"].length === 65 && !e.res && v.upto === "2027-01-01", [e.px, v.upto, v.log]);
ok("시세 자료의 이름이 다르면 알림", e.tiers[1][0].bad === "다른회사" && !e.tiers[0][0].bad, e.tiers); if (process.argv[2]) writeFileSync(process.argv[2] + "2.json", JSON.stringify(v));
calls = 0; now += 3e5; await evtCron(env, now); await evtCron(env, now + 3e5); ok("다 받은 날은 다시 안 부름", calls === 0, calls);
{ const t0 = now; T("2027-01-04T17:20:00"); let i = 0, mx = 0; do { calls = 0; await evtCron(env, now + i * 3e5); mx = Math.max(mx, calls); } while (++i < 60 && !(await call("")).hist?.ok); v = await call(""); const H = JSON.parse(KV["evt:h"]);
  ok("과거 곡선을 20개씩 모두 채움", v.hist.ok && v.hist.n === v.hist.of && v.hist.n > 300 && mx <= 25 && Object.values(H.s).every(x => x.length === 121 && x[59] === 0), [i, mx, v.hist]); calls = 0; await evtCron(env, now + 9e6); ok("다 채우면 더 안 부름", calls === 0, calls);
  const m = v.ev.find(x => x.id === "s1").sim; ok("닮은 과거가 이벤트마다 붙음", m && Object.values(m).every(L => L.length <= 3 && L.every(z => z.v.length === 121 && z.n && z.t && z.r >= 70)), m && Object.keys(m)); if (process.argv[2]) writeFileSync(process.argv[2] + "4.json", JSON.stringify(v)); console.log("  과거", v.hist.n, "크기", KV["evt:h"].length, KV["evt:m"].length, "횟수", i); now = t0; }
T("2027-01-09T13:30:00"); await evtCron(env, now); ok("주말에는 안 부름", calls === 0);
T("2027-01-26T13:30:00"); await evtCron(env, now); v = await call(""); e = v.ev.find(x => x.id === id); const q20 = Math.round((1.01 ** 21 - 1) * 1000) / 10;
ok("20거래일째 채점: 첫날 포함 21일 이어 곱함", e.res && e.res.q20 === q20 && e.res.cell === 0 && e.res.q60 == null, [e.res, q20]);
ok("새 채점이 성적과 종류 확률에 들어가고 뒤늦게 적은 것은 안 셈", v.done === 1 && v.hit === 1 && v.tot === 364 && v.types[0].m === 208 && v.types[0].p === pull(v.types[0].k, 208) && e.p === 35, [v.done, v.tot, v.types[0]]); if (process.argv[2]) writeFileSync(process.argv[2] + "3.json", JSON.stringify(v));
up = 0; flat = 0; T("2027-04-15T13:30:00"); for (let i = 0; i < 6; i++) await evtCron(env, now + i * 3e5); v = await call(""); e = v.ev.find(x => x.id === id); ok("60일 값은 채우고 20일 채점은 안 바뀜", e.res.q20 === q20 && e.res.q60 != null && e.px.n === 60, e.res);
ok("모든 이벤트의 시세가 5분마다 나눠 채워짐", v.ev.every(x => x.px && x.px.n === 60), v.ev.map(x => [x.id, x.px && x.px.n]));
v = await call("note", { id, note: "배운 점" }); ok("배운 점 저장", v.ev.find(x => x.id === id).note === "배운 점");
v = await call("drop", { id }); ok("잠근 예측을 지우면 수를 남김", v.drop === 1 && !v.ev.some(x => x.id === id));
ai = { list: [{ t: "새 소식", w: "이유" }] }; T("2027-04-16T07:30:00"); await evtCron(env, now); ok("아침 찾기는 끄면 안 돎", !(await call("")).cand.length);
await call("auto", { on: true }); await evtCron(env, now); ok("켜면 후보만 올림", (await call("")).cand.length === 1);
ok("갈래 확률은 더해서 100, 첫 갈래는 오를 확률과 같음", v.types.every(t => t.bp.reduce((x, y) => x + y) === 100 && t.bp[0] === t.p && t.br.every(b => b.path.length === 3)), v.types.map(t => t.bp));
ok("같은 종류가 10건 못 되면 모든 종류에서 빌린 것을 밝힘", v.types.every(t => t.br.every(b => b.c >= 10 ? !b.lend : b.lend > 20)), v.types.map(t => t.br.map(b => b.c)));
ai = A("2027-04-16", { t: "계약 시작", br: ["더 오르면", "그대로면", "내리면"] }); v = await call("add", { text: "계약" }); const b1 = v.id; ok("갈래 글이 저장됨", v.ev.find(x => x.id === b1).br[2] === "내리면");
ai = A("2027-04-16", { t: "뒤따른 소식", link: { id: b1, b: 0 } }); v = await call("add", { text: "뒤따른 소식" }); const b2 = v.id; let h = v.ev.find(x => x.id === b1); ok("뒤따른 소식이면 그 갈래에 이어지고 처음 확률은 그대로", h.hap && h.hap.b === 0 && h.hap.by === b2 && h.p === h.bp[0], h);
v = await call("drop", { id: b2 }); ok("뒤따른 소식을 지우면 이음도 풀림", !v.ev.find(x => x.id === b1).hap);
v = await call("hap", { id: b1, b: 2 }); ok("손으로도 고를 수 있음", v.ev.find(x => x.id === b1).hap.b === 2); v = await call("hap", { id: b1, b: null }); ok("되돌리기", !v.ev.find(x => x.id === b1).hap);
await call("hap", { id: b1, b: 1 }); T("2027-05-20T13:30:00"); for (let i = 0; i < 4; i++) await evtCron(env, now + i * 3e5); v = await call(""); h = v.ev.find(x => x.id === b1); ok("채점하면 갈래가 맞았는지 셈, 채점 뒤에는 못 바꿈", h.res && v.br.n === 1 && v.br.k === 1 && !(await call("hap", { id: b1, b: 0 })).ok, [h.res, v.br]);
ok("리그 자료는 그대로", KV["stk:snap"] === snap0 && Object.keys(KV).join() === "stk:snap,evt:s,evt:h,evt:m", Object.keys(KV));
KV["evt:s"] = "{깨짐"; const br = await call("auto", { on: false }); ok("저장본을 못 읽으면 덮어쓰지 않음", !br.ok && KV["evt:s"] === "{깨짐");
console.log(bad ? "✖ " + bad + "건 실패" : "✔ 모두 통과"); process.exit(bad ? 1 : 0);
