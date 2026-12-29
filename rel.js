/* ORBITAL 관심 › 「풀리는 날」 (v3.331~): 새 주식·묶인 주식이 풀리는 날의 목록, 미리 적은 답, 지난 뒤의 실제 등락. 서버는 worker/evtrel.js.
   app.js(관심 첫 화면)가 REL.mount 로 끼워 넣고, 종목선별(app.js·pf.js·fut.js)은 REL.tag·REL.line 으로 그 회사에 「○일 뒤 풀림」을 붙인다. */
window.REL = (() => {
 let D = null, at = 0, err = '', loading = false, el = null, open = false, drawn = '';
 const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
 const now = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), gap = d => Math.round((Date.parse(d) - Date.parse(now())) / 864e5);
 const day = d => +d.slice(5, 7) + '월 ' + +d.slice(8, 10) + '일', wd = d => '일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()], left = n => n === 0 ? '오늘' : n === 1 ? '내일' : n + '일 뒤';
 const pc = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%', cls = v => v > 0 ? 'up' : v < 0 ? 'dn' : '', B = v => '<b class="' + cls(v) + '">' + pc(v) + '</b>';
 const TG = {더: ['더 내림', ' o'], 비슷: ['비슷', ' g'], 평균만: ['평균만', ' g'], 모름: ['아직 모름', '']};
 const lock = x => x.k === '상장 보호예수';
 const much = x => lock(x) ? '묶여 있던 주식이 풀려, 상장된 주식의 ' + E(x.p) + '%를 팔 수 있게 돼요.' : '지금 주식의 ' + E(x.p) + '%만큼 새 주식이 풀려요.';
 const SAY = {더: '비슷한 회사보다 그날 뚜렷이 더 내릴 것으로 적어 두었어요.', 비슷: '보통 날과 다르지 않을 것으로 적어 두었어요.', 평균만: '회사 하나로는 알기 어려워 묶음의 평균으로만 봐요.', 모름: '1월 13일에 5% 보고를 보고 정하기로 했어요.'};
 const vs = v => v === 0 ? '시장과 똑같이 움직였어요' : '시장보다 ' + Math.abs(v).toFixed(1) + '%p ' + (v < 0 ? '낮았어요' : '높았어요');
 /* 그날의 실제 등락. 비슷한 회사와 견준 것이 아니라서 맞음·틀림은 매기지 않는다 */
 function res(x){
  const r = x.res; if (!r) return gap(x.d) > 0 ? '' : '<p class="evt-s">실제 등락은 다음 영업일 오후에 적어요.</p>';
  if (r.no) return '<p class="evt-rd">' + day(r.d) + '에는 거래가 없었어요.</p>';
  return '<p class="evt-rd">실제로는 ' + (r.d === x.d ? '그날' : day(r.d) + '에') + ' ' + B(r.r) + ', ' + r.mk + ' ' + pc(r.ir) + '. ' + vs(r.x) + '.</p>';
 }
 function row(x, dated){
  const q = D.q[x.c], t = TG[x.a] || [x.a, ' g'];
  return '<div class="evt-w"><div class="evt-b"><span><b class="nm s">' + E(x.n) + '</b> <span class="evt-t' + t[1] + '">' + E(t[0]) + '</span></span>' + (dated ? '<span class="evt-s nw">' + day(x.d) + (gap(x.d) < 0 ? '' : ' · ' + left(gap(x.d))) + '</span>' : '') + '</div><p>' + much(x) + ' ' + SAY[x.a] + '</p>' + res(x)
   + '<p class="evt-s">' + E(x.k) + ' · ' + (lock(x) ? '가진 곳: ' : '') + E(x.w) + (q ? '<br>' + (q.v ? '' : '거래 없음, ') + q.px.toLocaleString('ko-KR') + '원 (' + day(q.to) + ' 종가)' : '') + '</p></div>';
 }
 const group = (d, L, op) => '<details class="rel-d"' + (op ? ' open' : '') + '><summary><b>' + day(d) + ' (' + wd(d) + ')</b><span class="evt-s">' + (gap(d) < 0 ? '지남' : left(gap(d))) + ' · ' + L.length + '줄' + (L.some(x => x.a === '더') ? ' · 더 내림 ' + L.filter(x => x.a === '더').length : '') + '</span></summary>' + L.map(x => row(x)).join('') + '</details>';
 const days = L => [...new Set(L.map(x => x.d))].sort().map(d => [d, L.filter(x => x.d === d)]);
 function head(){
  if (!D) return err ? '⚠ ' + E(err) : '불러오는 중…';
  const N = days(D.rows.filter(x => gap(x.d) >= 0))[0]; if (!N) return '적어 둔 날이 모두 지났어요. 실제 등락을 볼 수 있어요.';
  const co = new Set(N[1].map(x => x.c)).size, k = N[1].filter(x => x.a === '더').map(x => x.n); return left(gap(N[0])) + ' ' + co + '곳이 풀려요. ' + (k.length ? '「더 내림」으로 적은 곳: ' + E(k.join(', ')) : '「더 내림」으로 적은 곳은 없어요.');
 }
 function page(){
  const M = D.rows.filter(x => x.a === '더').sort((a, b) => (gap(a.d) < 0) - (gap(b.d) < 0) || (a.d < b.d ? -1 : 1)), up = days(D.rows.filter(x => gap(x.d) >= 0)), old = days(D.rows.filter(x => gap(x.d) < 0)).reverse(), S = D.sum.filter(s => s.n);
  return '<p class="evt-s">팔 수 있는 주식이 늘어나는 날이에요. 살 종목 목록이 아니고, 풀린다고 늘 내리지도 않아요.</p>'
   + '<h4>「더 내림」으로 적은 ' + M.length + '줄</h4>' + M.map(x => row(x, 1)).join('')
   + '<h4>날짜별로 모두 ' + D.rows.length + '줄</h4>' + up.map(([d, L], i) => group(d, L, !i)).join('') + (old.length ? '<h4>지난 날</h4>' + old.map(([d, L]) => group(d, L)).join('') : '')
   + '<h4>적어 둔 답과 실제</h4>' + (S.length ? S.map(s => '<p class="evt-w">「' + (TG[s.a] || [s.a])[0] + '」 ' + s.all + '건 중 ' + s.n + '건이 지났고, 평균은 ' + vs(s.x) + '.</p>').join('') : '<p class="evt-s">첫 날이 지나면 여기에 평균을 적어요.</p>')
   + '<p class="evt-s">2026년 12월 29일에 적은 답이고 고치지 않아요. 답은 「비슷한 회사」와 견주는 것인데 여기서는 코스피·코스닥과만 견줄 수 있어서, 맞음·틀림은 매기지 않아요.</p><p class="evt-s">「평균만」을 회사 하나씩 보지 않는 까닭은, 과거에 3% 넘게 더 내린 회사가 39%뿐이었기 때문이에요.</p><p class="evt-s">날짜는 공시에 적힌 예정이라 바뀔 수 있어요. 시세는 금융위원회(공공데이터포털)의 지난 종가예요.</p>' + (D.log ? '<p class="evt-s">⚠ ' + E(D.log) + '</p>' : '');
 }
 function draw(){
  if (el){ el.innerHTML = '<div class="evt-c rel-c"><button type="button" class="rel-h" data-r="open" aria-expanded="' + open + '"><b>📅 풀리는 날</b><span class="evt-s">' + (open ? '접기' : '펼치기') + '</span><span class="rel-n">' + head() + '</span></button>' + (open ? D ? page() : err ? '<div class="stk-btns"><button type="button" class="btn" data-r="re">다시 불러오기</button></div>' : '' : '') + '</div>'; drawn = now(); }
  document.querySelectorAll('[data-rt]').forEach(x => { x.innerHTML = tagIn(x.dataset.rt); }); document.querySelectorAll('[data-rl]').forEach(x => { x.innerHTML = lineIn(x.dataset.rl); });
 }
 const get = () => { if (loading) return; loading = true; at = Date.now(); fetch('/api/evt/r', {cache: 'no-store'}).then(async r => { const o = await r.json().catch(() => null); if (!o || !o.ok) throw new Error((o && o.error) || '서버 응답 ' + r.status); D = o; err = ''; }).catch(e => { err = String(e.message || e).slice(0, 120); }).then(() => { loading = false; draw(); }); };
 const fresh = () => { if (Date.now() - at > 6e5) get(); };
 /* 종목선별에 붙이는 표시: 다가오는 날만 (지난 것은 표시하지 않음) */
 const next = c => D ? D.rows.filter(x => x.c === c && gap(x.d) >= 0).sort((a, b) => a.d < b.d ? -1 : 1) : [];
 const tagIn = c => { const L = next(c); return L.length ? ' <span class="evt-t o">' + left(gap(L[0].d)) + ' 풀림</span>' : ''; };
 const lineIn = c => { const L = next(c), x = L[0]; return x ? '<p class="evt-wn">📅 ' + day(x.d) + '(' + left(gap(x.d)) + ')에 ' + much(x) + ' ' + SAY[x.a] + (L.length > 1 ? ' 그 뒤로 ' + (L.length - 1) + '번 더 있어요.' : '') + '</p>' : ''; };
 const tag = c => { fresh(); return '<span data-rt="' + E(c) + '">' + tagIn(c) + '</span>'; }, line = c => { fresh(); return '<div data-rl="' + E(c) + '">' + lineIn(c) + '</div>'; };
 function mount(body){
  if (!el){ el = document.createElement('div'); el.id = 'relCard'; el.className = 'stk evt'; el.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; if (b.dataset.r === 'open') open = !open; else { err = ''; get(); } draw(); }); }
  body.prepend(el); if (drawn !== now()) draw(); fresh();
 }
 return {mount, tag, line};
})();
