// 움직이는 원리 강의(lec.js) 점검: 회로 풀이가 손으로 푼 식과 맞는지, 장면 그림에 빈 값이 없는지, AI 강의 거르기. 서버 없이 실행: node tests/lec_check.mjs
import { readFileSync } from "node:fs";
const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");
globalThis.requestAnimationFrame = () => 0; globalThis.cancelAnimationFrame = () => 0;
const { LEC, STUDY_LESSONS } = new Function(read("study.js") + read("lec.js") + ";return {LEC, STUDY_LESSONS}")();
let bad = 0; const ok = (n, c, x = "") => { console.log((c ? "✔ " : "✖ ") + n, c ? "" : x); if (!c) bad++; }, near = (a, b, e = .004) => Math.abs(a - b) <= Math.abs(b) * e + 1e-9;
// 직렬 커패시터: Q = V·Ceq(1 − e^(−t/RCeq))
{ const E = [{id: "V", a: "p", b: "g", k: "V", v: 7}, {id: "S", a: "p", b: "a", k: "S"}, {id: "R", a: "a", b: "b", k: "R", v: 1000}, {id: "C1", a: "b", b: "c", k: "C", v: 1e-6}, {id: "C2", a: "c", b: "d", k: "C", v: 2e-6}, {id: "C3", a: "d", b: "g", k: "C", v: 4e-6}], D = LEC.solve(E, 5e-3), tau = 1000 * 4e-6 / 7;
  ok("켠 순간 전류 7 mA", near(D.at(0, "R").i, 7e-3)); ok("켜기 전 모두 0", D.at(-1, "R").i === 0 && D.at(-1, "C1").v === 0);
  for (const t of [.3e-3, 1e-3, 2e-3]) { const q = 4e-6 * (1 - Math.exp(-t / tau)); ok(`t=${t}: 전하가 식과 같고 셋이 같음`, ["C1", "C2", "C3"].every(c => near(D.at(t, c).q, q)), D.at(t, "C1").q + " " + q); }
  ok("끝 전압 4·2·1 V", near(D.at(5e-3, "C1").v, 4) && near(D.at(5e-3, "C2").v, 2) && near(D.at(5e-3, "C3").v, 1)); }
{ const E = [{id: "V", a: "p", b: "g", k: "V", v: 100}, {id: "S", a: "p", b: "a", k: "S"}, {id: "R", a: "a", b: "b", k: "R", v: 10}, {id: "L", a: "b", b: "g", k: "L", v: 2}], D = LEC.solve(E, 1.4);
  ok("RL 켠 순간 전류 0, 코일 100 V", D.at(0, "R").i < 1e-3 && near(D.at(0, "L").v, 100)); ok("RL 시정수에 63.2%", near(D.at(.2, "R").i, 6.3212)); }
{ const D = LEC.solve([{id: "V", a: "p", b: "g", k: "V", v: 10}, {id: "S", a: "p", b: "a", k: "S"}, {id: "R", a: "a", b: "b", k: "R", v: 1}, {id: "L", a: "b", b: "c", k: "L", v: 1}, {id: "C", a: "c", b: "g", k: "C", v: .25}], 6), a = .5, w = Math.sqrt(4 - .25);   // RLC 출렁임
  for (const t of [1, 1.6, 3]) ok(`RLC t=${t}`, near(D.at(t, "C").v, 10 * (1 - Math.exp(-a * t) * (Math.cos(w * t) + a / w * Math.sin(w * t))), .01)); }
for (const l of LEC.all) { let e = ""; for (const s of l.sc) { const a = l.acts[s.act]; if (!a) { e = "그림 없음 " + s.t; break; } for (const x of [s.x0, (s.x0 + s.x1) / 2, s.x1, a.lo, a.hi]) { const h = a.draw(x, () => 5, s); if (/NaN|undefined|Infinity/.test(h)) e = s.t + " " + x; } if (s.res && !l.sc.slice(0, l.sc.indexOf(s)).some(z => z.ask)) e = "예상 없는 결과 " + s.t; }
  l.qs.forEach(q => { if (q.c.length !== 4 || q.w.length !== 4 || new Set(q.c).size !== 4 || !(q.s < l.sc.length)) e = "문제 " + q.q; }); ok("강의 " + l.id + ": 장면 " + l.sc.length + ", 문제 " + l.qs.length, !e, e); }
for (const [t, x] of [["직렬 콘덴서의 내압은?", "serC"], ["RL 직렬회로의 시정수", "rl"], ["토로이드의 인덕턴스", "coil"], ["3상 단락전류를 구하라", "line"], ["변압기의 최대 효율 조건", "eff"], ["오버슈트가 16%", "zeta"], ["피뢰기의 정격전압", ""]]) ok("고르기: " + t, (LEC.match(t)?.id || "") === x);
const M = () => ({t: "RC", T: .05, plot: ["I:R1", "V:C1"], net: {n: {a: [0, 0], b: [2, 0], c: [4, 0], d: [4, 2], g: [0, 2]}, e: [["a", "g", "V", "E1", 10], ["a", "b", "S", "", 0], ["b", "c", "R", "R1", 1000], ["c", "d", "C", "C1", 1e-5], ["d", "g", "W", "", 0]]}, sc: ["before", "start", "mid", "end"].map(at => ({at, t: at, s: "전압은 {V:C1}, 전류는 {I:R1}"})), sum: ["끝 {V:C1}"]});
{ const l = LEC.fromAi("x", M()); ok("AI 강의: 숫자는 앱이 채움", l && l.sc[0].s === "전압은 0 V, 전류는 0 A" && l.sc[1].s === "전압은 0 V, 전류는 10 mA" && l.sc[2].s.startsWith("전압은 6.32 V"), l && JSON.stringify(l.sc.map(s => s.s)));
  let m = M(); m.sc[2].s = "전압은 5 V 예요"; ok("AI 강의: 직접 쓴 숫자는 버림", !LEC.fromAi("x", m)); m = M(); m.sc[3].s = "{V:C9}"; ok("AI 강의: 없는 부품은 버림", !LEC.fromAi("x", m)); m = M(); m.net.e.splice(4, 1); m.net.e[3][1] = "c"; ok("AI 강의: 이상한 회로는 버림", !LEC.fromAi("x", m)); m = M(); m.net.e[1][2] = "W"; ok("AI 강의: 스위치 없으면 버림", !LEC.fromAi("x", m)); }
process.exit(bad ? 1 : 0);
