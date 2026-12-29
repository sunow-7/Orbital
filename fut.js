/* ORBITAL 이벤트별주가 › 미래 (v3.322~): 미래 예측 → 단기·중기·장기 → 종목 후보 → 관심 › 종목선별에서 지켜보다가 가상으로 삼 → 채점.
   서버는 worker/evtfut.js. evt.js(미래·점검 장)와 app.js(종목선별)가 FUT.box(자리 이름)를 끼워 넣고, 바뀌면 그 자리만 다시 그린다. */
window.FUT = (() => {
 let D = null, at = 0, err = '', busy = '', txt = '', h = null, open = '', del = '', say = () => {}, loading = false;
 const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
 const HN = ['단기', '중기', '장기'], HS = ['석 달 안', '1년쯤까지', '그 뒤'], day = d => (d.slice(0, 4) === D.today.slice(0, 4) ? '' : d.slice(0, 4) + '년 ') + +d.slice(5, 7) + '월 ' + +d.slice(8, 10) + '일';
 const pc = v => v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%', cls = v => v == null ? '' : v > 0 ? 'up' : v < 0 ? 'dn' : '', B = v => '<b class="' + cls(v) + '">' + pc(v) + '</b>';
 const tag = (t, c) => '<span class="evt-t' + (c ? ' ' + c : '') + '">' + t + '</span>';
 const btn = (k, v, t, c, bt) => '<button type="button" class="btn' + (c ? ' ' + c : '') + '" data-f="' + k + '" data-v="' + E(v) + '"' + (busy ? ' disabled' : '') + '>' + (bt && busy === k ? bt : t) + '</button>';
 const RT = c => window.REL ? REL.tag(c) : '', RL = c => window.REL ? REL.line(c) : '';   // 풀리는 날 (rel.js)
 const kv = L => L.filter(x => x[1]).map(([a, b]) => '<div class="evt-kv"><span>' + a + '</span><span>' + b + '</span></div>').join('');
 const net = r => Math.round((r - D.cost) * 10) / 10;   // 사고판 비용을 뺀 값. 판 뒤의 평균과 같은 잣대
 const mine = c => D.w.find(w => w.c === c && !w.e);
 /* 후보 하나: 개발 단계, 회사에서 차지하는 몫, 나온 날부터의 값 */
 const steps = n => '<span class="fut-st" role="img" aria-label="개발 단계 ' + (n + 1) + '/5 ' + D.stage[n] + '">' + D.stage.map((_, i) => '<i class="' + (i <= n ? 'on' : '') + '"></i>').join('') + '</span> ' + D.stage[n];
 function cand(f, s){
  const w = mine(s.c), l = s.l;
  return '<div class="evt-w fut-c"><div class="evt-b"><span><b class="nm s">' + E(s.n) + '</b> ' + tag(s.k + '차', 'g') + ' ' + tag(s.ok ? '확인' : '추론', s.ok ? '' : 'g') + RT(s.c) + '</span>' + (f.out ? '' : w ? btn('see', w.h, '✓ 보는 중') : btn('watch', f.id + ':' + s.c, '지켜보기')) + '</div><p>' + E(s.w) + '</p>'
   + kv([['개발 단계', s.st == null ? '' : steps(s.st)], ['회사에서의 몫', E(s.sh)], [f.out ? '결과까지' : '나온 날부터', l ? B(l.r) + ' · 코스피 ' + pc(l.ir) : '']]) + '</div>';
 }
 function card(f){
  const L = f.s.map(s => s.l).filter(Boolean), up = L.filter(l => l.r > l.ir).length;
  return '<div class="evt-c"><h4>' + E(f.t) + '</h4><div class="evt-b fut-p"><span class="evt-s">' + (f.out ? '일어날 확률로 적었던 값' : '이 미래가 올 확률') + '<br>AI가 어림한 값</span><b class="pc">' + f.p + '%</b></div>'
   + kv([['맞는 조건', E(f.q)], ['확인하는 날', day(f.by) + '까지'], ['모자랄 것', '<b>' + E(f.lack) + '</b>'], ['근거', E(f.why)]])
   + (f.out ? '<p class="evt-rd"><b>' + (f.out.y ? '미래를 맞혔어요.' : '미래는 틀렸어요.') + '</b></p>' : f.due ? '<p class="evt-wn">확인하는 날이 지났어요. 조건이 이루어졌는지 골라 주세요.</p>' : '')
   + '<p class="evt-rd">' + (L.length ? '후보 ' + L.length + '곳 중 ' + up + '곳이 나온 날부터 코스피를 앞서요. ' : '') + E(f.wrong) + '</p>' + f.s.map(s => cand(f, s)).join('')
   + '<details' + (del === f.id || f.due ? ' open' : '') + '><summary>출처와 채점</summary>' + f.src.map(z => '<p><a href="' + E(z.u) + '" target="_blank" rel="noopener">' + E(z.t || z.u) + '</a></p>').join('') + '<div class="stk-btns">' + (f.out ? btn('out', f.id + ':x', '채점 되돌리기') : btn('out', f.id + ':1', '일어났어요') + (f.due ? btn('out', f.id + ':0', '안 일어났어요') : ''))
   + (del === f.id ? btn('drop', f.id, '정말 지우기', 'danger') : btn('del', f.id, '지우기')) + '</div>' + (del === f.id ? '<p class="evt-s">되돌릴 수 없고, 점검에 「지운 예측」으로 남아요.</p>' : '') + '</details></div>';
 }
 function page(){
  const n = [0, 1, 2].map(i => D.f.filter(f => f.h === i).length); if (h == null) h = Math.max(0, n.findIndex(x => x));
  const L = D.f.filter(f => f.h === h).sort((a, b) => !!a.out - !!b.out || (a.by < b.by ? -1 : 1));
  return '<h3 class="evt-h">미래는 어떻게 될까</h3><p class="evt-s">미래를 먼저 적고, 그때 모자랄 것을 만드는 회사를 찾아요</p><div class="evt-c"><label class="evt-s" for="futTx">이벤트에서 미래 예측하기</label><div class="evt-in"><input id="futTx" maxlength="200" placeholder="예) 정년을 65세로 올리는 법" value="' + E(txt) + '">' + btn('add', '', '예측', 'primary', '🤖 찾는 중…') + '</div>' + (busy === 'add' ? '<p class="evt-s">자료를 찾아 읽고 있어요. 1분쯤 걸려요.</p>' : '') + '</div>'
   + '<div class="stk-lg l3 fut-h">' + HN.map((t, i) => '<button type="button" data-f="h" data-v="' + i + '" class="' + (i === h ? 'on' : '') + '" aria-pressed="' + (i === h) + '"><b>' + t + ' ' + n[i] + '</b><small>' + HS[i] + '</small></button>').join('') + '</div>'
   + (L.length ? L.map(card).join('') : '<div class="evt-c"><p>이 기간에 적은 미래가 없어요.</p></div>')
   + '<p class="evt-s">확률은 그 일이 일어날 확률이지 주가가 오를 확률이 아니에요. 남들도 같은 확률로 보면 맞아도 벌기 어려워요.</p><p class="evt-s">종목은 후보일 뿐이에요. 과거의 큰 뉴스만으로는 이익이 더 늘 회사를 고르지 못했어요(맞은 비율 49~54%, 50%면 모르는 것과 같음). 실제 수주가 나왔는지 확인해 주세요.</p>' + (D.log ? '<p class="evt-s">⚠ ' + E(D.log) + '</p>' : '');
 }
 /* 종목선별 › 투자: 지켜보기로 넘어온 후보(watch)와, 아직 지켜보지 않은 「미래」 후보(cands) */
 function sure(w){
  const q = D.q[w.c] || {}, r = q.roe;
  return '<div class="evt-nt"><p><b>확인된 것</b></p>' + kv([['위험 상위 30%', q.rd ? (q.rk ? '<b class="dn">걸림</b>' : '<b>아님</b>') + ' <small>' + day(q.rd) + ' 기준. 걸린 회사를 빼면 1년 안에 반 토막 난 비율이 줄었어요</small>' : '아직 못 잼'], ['국채 금리 선', r ? (r.d != null && r.d >= 0 ? '<b>위</b>' : '<b class="dn">아래</b>') + ' <small>회사가 버티는지를 가른 선이에요</small>' : '자료 없음']])
   + '<p><b>아직 확인 안 된 것</b> <span class="evt-s">참고만</span></p>' + kv([['실제 수주', '<a href="https://dart.fss.or.kr" target="_blank" rel="noopener">전자공시</a>에서 공급계약이 나왔는지 직접 확인'], ['1년 최고에서', q.hn >= 200 ? pc(q.hi) : ''], ['20일 평균에서', q.ma == null ? '' : pc(q.ma)], ['최근 20거래일', q.r20 == null ? '' : pc(q.r20)]]) + '</div>'
   + '<p class="evt-rd">' + (q.rd && q.rk ? '위험 상위 30%에 들어서, 과거라면 피하는 쪽이 나았어요.' : r && !(r.d >= 0) ? '버는 힘이 국채 금리보다 약한 회사예요.' : q.rd ? '확인된 위험에는 걸리지 않았어요.' : '위험은 아직 재지 못했어요.') + ' 살 때를 맞히는 규칙은 아직 찾지 못해서, 언제 샀는지를 기록해 나중에 견줘요.</p>';
 }
 function row(w){
  const on = open === w.id, t = w.t, s = w.see;
  return '<div class="stk-set me' + (on ? ' open' : '') + '"><button type="button" class="stk-sr fut-r" data-f="open" data-v="' + w.id + '" aria-expanded="' + on + '"><span class="stk-tg me">' + HN[w.h] + '</span><b>' + E(w.n) + '</b><span class="stk-sn">' + (w.b ? t ? '가상 매입 <em class="' + cls(net(t.r)) + '">' + pc(net(t.r)) + '</em>' : '종가에 삼' : s ? '지켜본 뒤 <em class="' + cls(s.r) + '">' + pc(s.r) + '</em>' : '지켜보기 시작') + '</span></button>'
   + '<p class="stk-tip fut-t">' + RT(w.c) + E(w.ft) + ' · ' + day(w.by) + '까지 확인' + (w.b && t ? '<br>코스피 ' + pc(t.ir) + ', ' + (net(t.r) > t.ir ? '시장보다 나아요' : '시장보다 못해요') + ' (비용 ' + D.cost + '% 뺌)' : '') + '</p>'
   + (on ? '<div class="stk-sd evt fut-s">' + RL(w.c) + (w.b ? kv([['산 값', t ? t.p.toLocaleString('ko-KR') + '원 <small>' + day(t.a) + ' 종가</small>' : '다음 종가를 기다려요'], ['지금', t ? t.now.toLocaleString('ko-KR') + '원 <small>' + day(t.b) + ' 종가</small>' : ''], ['1,000만 원이면', t ? B(net(t.r)) + ' ' + (net(t.r) > 0 ? '+' : '') + Math.round(D.won * net(t.r) / 1e6).toLocaleString('ko-KR') + '만 원' : ''], ['기다린 효과', t && s ? '지켜본 날보다 ' + (s.r === 0 ? '같은 값에' : Math.abs(s.r).toFixed(1) + '% ' + (s.r < 0 ? '싸게' : '비싸게')) + ' 삼' : '']]) + '<div class="stk-btns">' + btn('sell', w.id, '가상으로 팔기') + '</div>' : sure(w) + '<div class="stk-btns">' + btn('buy', w.id, '가상으로 사기', 'primary') + btn('stop', w.id, '그만 보기') + '</div>') + '</div>' : '') + '</div>';
 }
 let cOpen = false;
 function cands(){
  const F = D.f.filter(f => !f.out && f.s.length), N = [...new Map(F.flatMap(f => f.s).map(s => [s.c, s.n])).values()]; if (!N.length) return '';
  return '<p class="stk-h2">미래 후보 ' + N.length + '곳</p><div class="stk-set' + (cOpen ? ' open' : '') + '"><button type="button" class="stk-sr fut-r" data-f="cands" data-v="" aria-expanded="' + cOpen + '"><span class="stk-tg ref">후보</span><b>' + E(N.join(', ')) + '</b></button><p class="stk-tip fut-t">「지켜보기」를 누르면 여기서 가상으로 사고팔 수 있어요</p>'
   + (cOpen ? '<div class="stk-sd evt fut-s">' + F.sort((a, b) => a.by < b.by ? -1 : 1).map(f => '<p class="evt-rd"><b>' + E(f.t) + '</b> <span class="evt-s">' + day(f.by) + '까지 확인</span></p>' + f.s.map(s => cand(f, s)).join('')).join('') + '</div>' : '') + '</div>';
 }
 function watch(){
  const L = D.w.filter(w => !w.e); if (!L.length) return '';
  return '<p class="stk-h2">이벤트에서 온 후보</p>' + L.sort((a, b) => !!b.b - !!a.b || a.at - b.at).map(row).join('');
 }
 /* 점검: 미래를 맞혔나 / 주가로 벌었나 */
 function score(){
  const S = D.sc, g = S.g, c = (a, b, t) => '<div><b>' + g[a][b] + '곳</b>' + t + '</div>';
  return '<div class="evt-c fut-sc"><h4>미래를 맞혔나</h4><b class="big">' + (S.n ? S.n + '개 중 ' + S.k + '개' : '아직 없음') + '</b><p class="evt-s">확인하는 날이 지난 것만 세요.' + (S.early ? ' 먼저 일어난 ' + S.early + '개는 그날이 오면 세요.' : '') + ' ' + (S.n ? '확률이 빗나간 정도 ' + S.br + '. 모두 50%로 적었을 때는 0.25이고 낮을수록 좋아요.' : '기다리는 미래 ' + S.wait + '개' + (S.next ? '. 가장 빠른 확인은 ' + day(S.next) + '까지예요' : '') + '.') + (D.drop ? ' 지운 예측 ' + D.drop + '개.' : '') + '</p>'
   + '<h4>주가로 벌었나</h4><div class="fut-x"><span></span><span>벌었음</span><span>잃었음</span><span>미래 맞음</span>' + c(0, 0, '예측대로') + c(0, 1, '이미 주가에 있었나') + '<span>미래 틀림</span>' + c(1, 0, '운') + c(1, 1, '예측이 틀림') + '</div><p class="evt-s">' + (S.m ? '결과가 난 후보 ' + S.m + '곳 중 코스피를 이긴 곳은 ' + S.ko + '곳이에요. ' : '') + '사지 않은 후보도 모두 세요. 나온 날 종가부터 결과가 난 날까지, 비용 ' + D.cost + '%를 뺐어요.</p>'
   + '<h4>가상으로 사고판 것</h4><p>' + (S.sold ? S.sold + '건 중 ' + S.win + '건이 이익, 평균 ' + pc(S.avg) + ' (코스피 ' + pc(S.iavg) + ')' : '아직 판 것이 없어요.') + '</p>' + (S.wn ? '<p class="evt-rd">지켜보다 산 ' + S.wn + '건은 지켜본 날보다 평균 ' + Math.abs(S.wait1).toFixed(1) + '% ' + (S.wait1 < 0 ? '싸게' : '비싸게') + ' 샀어요.</p>' : '') + '</div>';
 }
 const html = n => { if (!D) return n === 'watch' || n === 'cands' ? '' : '<p class="evt-s">' + (err ? '⚠ ' + E(err) + ' ' + btn('re', '', '다시') : '불러오는 중…') + '</p>'; return n === 'page' ? page() : n === 'score' ? score() : n === 'cands' ? cands() : watch(); };
 function draw(){ document.querySelectorAll('[data-fut]').forEach(x => { const f = document.activeElement, keep = f && f.id === 'futTx' && x.contains(f), pos = keep ? f.selectionStart : 0; x.innerHTML = html(x.dataset.fut); if (keep){ const y = document.getElementById('futTx'); if (y){ y.focus({preventScroll: true}); y.setSelectionRange(pos, pos); } } }); }
 async function api(p, body){ const r = await fetch('/api/evt/f' + (p ? '/' + p : ''), body ? {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)} : {cache: 'no-store'}), o = await r.json().catch(() => null); if (!o || !o.ok) throw new Error((o && o.error) || '서버 응답 ' + r.status); D = o; at = Date.now(); err = ''; return o; }
 const get = () => { if (loading) return; loading = true; api('').catch(e => { err = String(e.message || e); }).then(() => { loading = false; draw(); }); };
 async function run(k, p, body, fn){ if (busy) return; busy = k; draw(); try { const o = await api(p, body); if (fn) fn(o); } catch(e) { say('⚠ ' + String(e && e.message || e).slice(0, 140), 5000); } busy = ''; draw(); }
 const box = (n, toast) => { if (toast) say = toast; if (Date.now() - at > 60000 && !busy) get(); return '<div data-fut="' + n + '">' + html(n) + '</div>'; };
 const add = (text, ev, done) => run('add', 'add', {text, ev}, o => { txt = ''; const f = o.f.find(x => x.id === o.id); if (f) h = f.h; say('🔮 ' + HN[h] + ' 미래로 적었어요', 4000); if (done) done(); });
 document.addEventListener('input', e => { if (e.target.id === 'futTx') txt = e.target.value; });
 document.addEventListener('keydown', e => { if (e.target.id === 'futTx' && e.key === 'Enter' && !e.isComposing){ e.preventDefault(); const b = document.querySelector('[data-f=add]'); if (b) b.click(); } });
 document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-f]'); if (!b || b.disabled || !b.closest('[data-fut]')) return; const k = b.dataset.f, v = b.dataset.v;
  if (k === 'h'){ h = +v; draw(); } else if (k === 'cands'){ cOpen = !cOpen; draw(); } else if (k === 'open'){ open = open === v ? '' : v; draw(); } else if (k === 'del'){ del = v; draw(); } else if (k === 're'){ err = ''; at = 0; draw(); get(); }
  else if (k === 'see') say('관심 › 종목선별의 「투자」에 있어요', 4000);
  else if (k === 'add'){ if (!txt.trim()) return say('이벤트를 한 줄 적어 주세요'); add(txt.trim()); }
  else if (k === 'watch'){ const [id, c] = v.split(':'); run(k, k, {id, c}, () => say('관심 › 종목선별의 「투자」에 넣었어요', 4000)); }
  else if (k === 'out'){ const [id, y] = v.split(':'); run(k, k, {id, y: y === 'x' ? null : +y}, () => say(y === 'x' ? '채점을 되돌렸어요' : '채점했어요')); }
  else if (k === 'buy') run(k, k, {id: v}, () => say('다음에 나오는 종가로 가상 매입해요', 4000)); else if (k === 'sell') run(k, k, {id: v}, () => { open = ''; say('다음에 나오는 종가로 가상 매도해요', 4000); });
  else if (k === 'stop') run(k, k, {id: v}, () => { open = ''; }); else if (k === 'drop') run(k, k, {id: v}, () => { del = ''; });
 });
 return {box, add, busy: () => busy};
})();
