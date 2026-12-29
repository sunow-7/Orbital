/* ORBITAL 종목선별 › 「갈림길」 (v3.332~): 이벤트가 일어나면 주가가 이치대로 움직이는지 본다. 갈림길마다 예측과 실제, 종목마다 구입·마감·현재. 서버는 worker/evtrel.js.
   app.js(종목선별)가 REL.box 로 끼워 넣고, 투자 칸(app.js·pf.js·fut.js)은 REL.tag·REL.line 으로 그 회사에 「○일 뒤 풀림」을 붙인다. */
window.REL = (() => {
 let D = null, at = 0, err = '', loading = false, ed = -1, txt = '', msg = '', N = null, nerr = '', nat = 0, nbusy = false; const open = new Set([0]);
 const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
 const now = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), gap = d => Math.round((Date.parse(d) - Date.parse(now())) / 864e5);
 const day = d => +d.slice(5, 7) + '월 ' + +d.slice(8, 10) + '일', left = n => n === 0 ? '오늘' : n === 1 ? '내일' : n + '일 뒤';
 const pc = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%', cls = v => v > 0 ? 'up' : v < 0 ? 'dn' : '';
 const lock = x => x.k === '상장 보호예수';
 const much = x => lock(x) ? '묶여 있던 주식이 풀려, 상장된 주식의 ' + E(x.p) + '%를 팔 수 있게 돼요.' : '지금 주식의 ' + E(x.p) + '%만큼 새 주식이 풀려요.';
 const SAY = {더: '비슷한 회사보다 그날 뚜렷이 더 내릴 것으로 적어 두었어요.', 비슷: '보통 날과 다르지 않을 것으로 적어 두었어요.', 평균만: '회사 하나로는 알기 어려워 묶음의 평균으로만 봐요.', 모름: '1월 13일에 5% 보고를 보고 정하기로 했어요.'};
 const vs = v => v === 0 ? '시장과 똑같이 움직였어요' : '시장보다 ' + Math.abs(v).toFixed(1) + '%p ' + (v < 0 ? '낮았어요' : '높았어요');
 const won = v => v.toLocaleString('ko-KR'), sm = v => v == null ? '' : '<small class="' + cls(v) + '">' + pc(v) + '</small>', wait = t => '<td class="w">' + t + '</td>';
 /* 현재: 지금 가격(N)이 있으면 그것, 없으면 최근 종가. 보는 용도라 구입·마감·그날 하루·실제에는 섞지 않는다 */
 function cur(c){
  const q = D.q[c] || {}, b = q.b, l = N && N.q[c]; if (l && l.h) return {h: 1}; if (l){ const a = b && b.p ? q.a || b.p : 0, r = a ? Math.round((l.p / a - 1) * 1000) / 10 : null; return {p: l.p, r: q.px && (l.p / q.px > 1.75 || l.p / q.px < 0.45) ? null : r}; }
  return !b ? null : b.halt && (!q.v || q.to < D.buy) ? {h: 1} : b.t ? {p: b.p, r: 0} : {p: q.px, r: q.r, no: !q.v};
 }
 const nowTd = z => !z ? wait('기다림') : z.h ? wait('거래정지') : '<td>' + won(z.p) + sm(z.r) + (z.no ? '<small>거래 없음</small>' : '') + '</td>';
 const avg = L => { const R = [...new Set(L.map(x => x.c))].map(c => cur(c)).filter(z => z && z.r != null).map(z => z.r); return R.length ? '산 것으로 친 ' + R.length + '곳은 지금 평균 ' + pc(Math.round(R.reduce((s, v) => s + v, 0) / R.length * 10) / 10) + '예요.' : '산 값은 ' + day(D.buy) + ' 종가가 들어오면 정해져요.'; };
 const ses = t => t < '09:00' ? '장 시작 전' : t <= '15:30' ? '정규장' : '애프터마켓';
 const when = () => N ? '「현재」는 ' + day(N.t) + ' ' + N.t.slice(11) + ' ' + ses(N.t.slice(11)) + ' 가격이에요(네이버). 화면을 열어 둔 동안 1분마다 바뀌어요.' : nerr ? '⚠ 지금 가격을 받지 못해서 「현재」는 최근 종가예요.' : '';
 function row(x){
  const q = D.q[x.c] || {}, b = q.b, r = x.res, has = b && b.p;
  return '<tr><td class="n">' + E(x.n) + (x.ref ? ' <span class="evt-t">참고</span>' : '') + '<small>' + E(x.k.replace('상장 ', '')) + ' ' + E(x.p) + '%' + (r && !r.no ? '<br>그날 시장보다 <b class="' + cls(r.x) + '">' + pc(r.x) + 'p</b>' : '') + '</small></td>'
   + (has ? '<td>' + won(b.p) + (b.t ? '<small class="w">' + (b.h ? E(b.h) + ' 값' : '임시') + '</small>' : b.k ? '<small>키움 ' + won(b.k) + '</small>' : '') + '</td>' : wait(!b ? '기다림' : b.halt ? '거래정지' : '거래 없음'))
   + (!r ? wait(day(x.d) + (gap(x.d) <= 0 ? '<small>기다림</small>' : '')) : r.no ? wait('거래 없음<small>' + day(r.d) + '</small>') : '<td>' + won(r.p) + sm(r.v) + '<small>' + day(r.d) + '</small></td>')
   + nowTd(cur(x.c))
   + (r && !r.no ? '<td class="o"><b class="' + cls(r.r) + '">' + pc(r.r) + '</b><small>시장<br>' + pc(r.ir) + '</small></td>' : wait('–')) + '</tr>';
 }
 /* 예측은 「비슷한 회사」와 견준 것이라, 시장과의 차이만 적고 맞음·틀림은 매기지 않는다 */
 const real = f => !f.done ? '아직 마감한 곳이 없어요.' : f.done + '건이 지났고, ' + (f.done > 1 ? '평균은 ' : '') + '그날 ' + vs(f.x) + '.';
 /* 왜: 결과가 나온 뒤에만 적는다 */
 const why = (f, i) => !f.done ? '<b class="w">결과가 나온 뒤 적어요.</b>' : ed === i ? '<div><textarea class="rel-w" maxlength="500" rows="3" aria-label="왜 그랬는지" placeholder="왜 그랬는지 적어 주세요">' + E(txt) + '</textarea>' + (msg ? '<p class="evt-s">⚠ ' + E(msg) + '</p>' : '') + '<div class="stk-btns"><button type="button" class="btn" data-w="save">저장</button><button type="button" class="btn" data-w="none">모름</button><button type="button" class="btn" data-w="x">닫기</button></div></div>'
  : '<div><b>' + (f.why ? E(f.why.t) + '</b> <small>' + day(f.why.at) + '</small>' : '아직 안 적었어요.</b>') + ' <button type="button" class="rel-ed" data-w="' + i + '">' + (f.why ? '고치기' : '적기') + '</button></div>';
 function put(s){
  if (loading) return; loading = true; fetch('/api/evt/r', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({fork: ed, why: s})}).then(async r => { const o = await r.json().catch(() => null); if (!o || !o.ok) throw new Error((o && o.error) || '서버 응답 ' + r.status); D = o; ed = -1; msg = ''; }).catch(e => { msg = '저장하지 못했어요. ' + String(e.message || e).slice(0, 100); }).then(() => { loading = false; draw(); });
 }
 function fork(f, i){
  const on = open.has(i), L = D.rows.filter(x => x.f === i).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  return '<div class="evt-c rel-f"><button type="button" class="rel-h" data-r="' + i + '" aria-expanded="' + on + '"><b>' + E(f.t) + '</b><span class="evt-s nw">' + f.n + '건 ' + (on ? '▴' : '▾') + '</span><span class="evt-s rel-n">' + E(f.w) + '</span></button><div class="rel-p">' + (f.y ? '<span>이치</span><b>' + E(f.y) + '</b>' : '') + '<span>예측</span><b>' + E(f.say) + '</b><span>실제</span><b>' + real(f) + '</b><span>왜</span>' + why(f, i) + '</div>' + (f.no ? '<p class="evt-s rel-a">' + E(f.no) + '</p>' : '') + (f.add ? '<p class="evt-s rel-a">' + E(f.add) + '</p>' : '')
   + (on ? '<table class="rel-t"><tr><th>종목</th><th>구입</th><th>마감</th><th>현재</th><th>그날<br>하루</th></tr>' + L.map(row).join('') + '</table><p class="evt-s">' + avg(L) + '</p>' : '') + '</div>';
 }
 /* 구입 값의 출처: 공식 종가 전에는 키움 값(임시), 들어온 뒤 다른 곳이 있으면 알림 */
 function kiw(){
  const Q = Object.keys(D.q), t = Q.filter(c => (D.q[c].b || {}).t).length, d = Q.filter(c => (D.q[c].b || {}).k), nm = c => (D.rows.find(x => x.c === c) || {}).n;
  return (t ? '<p class="evt-s">「임시」 ' + t + '곳의 구입 값은 키움에서 받은 3시 반 종가예요. 공식 종가가 들어오면 그 값으로 바뀌어요.</p>' : '') + (d.length ? '<p class="evt-s">⚠ 공식 종가가 키움 값과 다른 곳: ' + d.map(c => E(nm(c))).join(', ') + '. 공식 값으로 바꿨어요.</p>' : '');
 }
 function page(){
  if (!D) return '<p class="evt-s rel-0">' + (err ? '⚠ ' + E(err) + '</p><div class="stk-btns"><button type="button" class="btn" data-r="re">다시 불러오기</button></div>' : '불러오는 중…</p>');
  return '<p class="evt-rd rel-0">이벤트가 일어나면 주가가 이치대로 움직이는지 봐요.</p><div class="rel-e"><b>이벤트 1 · 유상증자·전환사채·보호예수 해제</b><span>' + new Set(D.rows.map(x => x.c)).size + '곳 ' + D.rows.length + '건</span></div>' + (when() ? '<p class="evt-s">' + when() + '</p>' : '') + kiw() + D.forks.map(fork).join('')
   + '<p class="evt-s rel-0">구입은 ' + day(D.buy) + ' 종가, 마감은 풀리는 날 종가' + (D.upto >= D.buy && !N ? ', 현재는 ' + day(D.upto) + ' 종가' : '') + '예요. 진짜 돈이 아니에요. 종가는 다음 영업일 오후에 들어와요.</p>'
   + '<p class="evt-s">「그날 하루」는 전날 종가에서 풀리는 날 종가까지예요. 「실제」는 이 하루 값에서 시장을 뺀 평균이에요.</p><p class="evt-s">예측은 비슷한 회사와 견준 것인데 실제는 코스피·코스닥과 견주어서, 맞음·틀림은 매기지 않아요. 「보통 날과 비슷하다」는 맞기 쉬운 예측이라, 「이익 보고 팔기」와 「팔아도 이익 없음」의 차이를 봐야 해요.</p><p class="evt-s">「참고」 5건은 포트폴리오의 판정에서 빠져요. 여기 「실제」 평균에는 들어 있어요.</p><p class="evt-s">예측은 12월 29일에 적었고 고치지 않아요. 갈림길 이름은 포트폴리오가 붙였어요. 날짜는 공시에 적힌 예정이라 바뀔 수 있어요.</p>' + (D.log ? '<p class="evt-s">⚠ ' + E(D.log) + '</p>' : '');
 }
 function draw(){
  document.querySelectorAll('[data-rb]').forEach(x => { x.innerHTML = page(); }); document.querySelectorAll('[data-rt]').forEach(x => { x.innerHTML = tagIn(x.dataset.rt); }); document.querySelectorAll('[data-rl]').forEach(x => { x.innerHTML = lineIn(x.dataset.rl); });
 }
 const get = () => { if (loading) return; loading = true; at = Date.now(); fetch('/api/evt/r', {cache: 'no-store'}).then(async r => { const o = await r.json().catch(() => null); if (!o || !o.ok) throw new Error((o && o.error) || '서버 응답 ' + r.status); D = o; err = ''; live(); }).catch(e => { err = String(e.message || e).slice(0, 120); }).then(() => { loading = false; draw(); }); };
 const fresh = () => { if (Date.now() - at > 6e5) get(); };
 /* 지금 가격: 갈림길이 눈앞에 있을 때만, 장이 열리는 평일 8시~20시에는 1분마다, 그 밖에는 한 번만. 못 받으면 5분 쉰다 */
 const seen = () => !document.hidden && [...document.querySelectorAll('[data-rb]')].some(x => x.offsetParent);
 function live(){
  if (!D || nbusy || !seen()) return; const k = new Date(Date.now() + 9 * 3600e3), m = k.getUTCHours() * 60 + k.getUTCMinutes(), on = k.getUTCDay() % 6 && m >= 480 && m <= 1202, gone = Date.now() - nat;
  if (gone < (nerr ? 3e5 : on ? 58e3 : 36e5)) return; nbusy = true; nat = Date.now();
  fetch('/api/evt/r/now', {cache: 'no-store'}).then(r => r.json()).then(o => { if (!o || !o.ok) throw new Error('x'); N = o; nerr = ''; }).catch(() => { N = null; nerr = '1'; }).then(() => { nbusy = false; if (ed < 0) draw(); });
 }
 setInterval(live, 15000); document.addEventListener('visibilitychange', live);
 /* 종목선별에 붙이는 표시: 다가오는 날만 (지난 것은 표시하지 않음) */
 const next = c => D ? D.rows.filter(x => x.c === c && gap(x.d) >= 0).sort((a, b) => a.d < b.d ? -1 : 1) : [];
 const tagIn = c => { const L = next(c); return L.length ? ' <span class="evt-t o">' + left(gap(L[0].d)) + ' 풀림</span>' : ''; };
 const lineIn = c => { const L = next(c), x = L[0]; return x ? '<p class="evt-wn">📅 ' + day(x.d) + '(' + left(gap(x.d)) + ')에 ' + much(x) + ' ' + SAY[x.a] + (L.length > 1 ? ' 그 뒤로 ' + (L.length - 1) + '번 더 있어요.' : '') + '</p>' : ''; };
 const tag = c => { fresh(); return '<span data-rt="' + E(c) + '">' + tagIn(c) + '</span>'; }, line = c => { fresh(); return '<div data-rl="' + E(c) + '">' + lineIn(c) + '</div>'; };
 const box = () => { fresh(); setTimeout(live, 50); return '<div class="evt rel-b" data-rb="1">' + page() + '</div>'; };
 document.addEventListener('input', e => { if (e.target.matches && e.target.matches('.rel-w')) txt = e.target.value; });
 document.addEventListener('click', e => {
  const w = e.target.closest && e.target.closest('[data-rb] [data-w]'); if (w){ const k = w.dataset.w; if (k === 'save') put(txt); else if (k === 'none') put('모름'); else { ed = k === 'x' ? -1 : +k; msg = ''; txt = ed >= 0 && D.forks[ed].why ? D.forks[ed].why.t : ''; draw(); } return; }
  const b = e.target.closest && e.target.closest('[data-rb] [data-r]'); if (!b) return; const k = b.dataset.r; if (k === 're'){ err = ''; get(); } else open.has(+k) ? open.delete(+k) : open.add(+k); draw(); });
 return {box, tag, line};
})();
