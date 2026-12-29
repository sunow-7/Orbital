// 일정 알림(worker/push.js pushCron) 점검: node tests/push_check.mjs   (저장소·보내기·시계는 흉내)
import { pushCron } from "../worker/push.js";
let bad = 0; const ok = (n, c, x) => { console.log((c ? "✔ " : "✖ ") + n + (c ? "" : " → " + JSON.stringify(x))); if (!c) bad++; };
const T = s => Date.parse(s + "+09:00"), kv = {}, env = { BACKUP: { get: async (k, t) => k in kv ? (t === "json" ? JSON.parse(kv[k]) : kv[k]) : null, put: async (k, v) => { kv[k] = v; } } };
let status = 201; globalThis.fetch = async () => new Response(status === 201 ? null : "x", { status });
const reset = () => { delete kv["push:sent"]; delete kv["push:msgs"]; status = 201; kv["push:subs"] = JSON.stringify([{ endpoint: "https://fcm.googleapis.com/fcm/send/x", origin: "https://o.example" }]); };
const sch = L => { kv["push:sch"] = JSON.stringify({ sch: L.map((x, i) => ({ id: "id" + i, title: "t" + i, repeat: "없음", repeatDays: [], remind: "", ...x })), done: [], rem: "0", brief: {} }); };
const run = async (from, to, at = {}) => { const out = []; for (let t = T(from); t <= T(to); t += 3e5) { const hm = new Date(t + 324e5).toISOString().slice(11, 16); if (at[hm] === "skip") continue; status = at[hm] || 201; kv["push:msgs"] = "[]"; await pushCron(env, "*/5 * * * *", t); if (status === 201) for (const m of JSON.parse(kv["push:msgs"])) if (!/^☀/.test(m.title)) out.push(hm + " " + m.title); } return out; };
const D = "2026-12-29T"; let r;
reset(); sch([{ date: "2026-12-29", time: "15:03" }]); r = await run(D + "14:40", D + "15:30"); ok("제때 한 번", r.length === 1 && r[0].startsWith("15:00 ⏰ 3분 뒤"), r);
reset(); r = await run(D + "14:40", D + "15:30", { "15:00": "skip" }); ok("한 번 빠지면 다음 번에", r.length === 1 && r[0].startsWith("15:05 ⏰ 2분 지남"), r);
reset(); r = await run(D + "14:40", D + "15:30", { "15:00": 500 }); ok("보내지 못하면 다시", r.length === 1 && r[0].startsWith("15:05"), r);
reset(); r = await run(D + "15:20", D + "15:40"); ok("15분이 넘으면 안 보냄", r.length === 0, r);
reset(); sch([{ date: "2026-12-29", time: "10:00" }]); r = await run(D + "09:50", D + "10:20"); sch([{ date: "2026-12-29", time: "14:00" }]); const r2 = await run(D + "13:50", D + "14:20"); ok("같은 날 뒤로 옮기면 다시 알림", r.length === 1 && r2.length === 1, [r, r2]);
reset(); kv["push:sent"] = JSON.stringify({ "id0|2026-12-29|0": T(D + "13:55") }); r = await run(D + "14:00", D + "14:20"); ok("예전 열쇠로 방금 보낸 것은 다시 안 보냄", r.length === 0, r);
reset(); sch([{ date: "2026-12-30", time: "00:10", remind: "30" }]); r = await run(D + "23:30", "2026-12-30T00:20"); ok("자정을 넘는 알림", r.length === 1 && r[0].startsWith("23:40 ⏰ 30분 뒤"), r);
console.log(bad ? "✖ " + bad + "건 실패" : "✔ 모두 통과"); process.exit(bad ? 1 : 0);
