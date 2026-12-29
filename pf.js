/* ORBITAL 종목선별 › 「인생 포트폴리오에서 온 것」 (v3.325~): 다른 프로젝트에서 받은 이벤트 판단을 규칙대로 가상으로만 사고판다.
   서버는 worker/evtpf.js. app.js(종목선별)가 PF.box('d' 단타 스윙 | 'y1' 장타)를 끼워 넣고, 바뀌면 그 자리만 다시 그린다. */
window.PF = (() => {
 let D = null, at = 0, err = '', busy = '', open = null, sure = '', say = () => {}, loading = false;
 const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
 const day = d => (d.slice(0, 4) === D.today.slice(0, 4) ? '' : d.slice(0, 4) + '년 ') + +d.slice(5, 7) + '월 ' + +d.slice(8, 10) + '일', kst = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
 const pc = v => v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%', cls = v => v > 0 ? 'up' : v < 0 ? 'dn' : '', B = v => '<b class="' + cls(v) + '">' + pc(v) + '</b>', won = v => Math.round(v).toLocaleString('ko-KR') + '원', man = v => (v > 0 ? '+' : v < 0 ? '−' : '') + (Math.abs(v) / 1e4).toFixed(1) + '만 원';
 const btn = (k, v, t, c) => '<button type="button" class="btn' + (c ? ' ' + c : '') + '" data-p="' + k + '" data-v="' + E(v) + '"' + (busy ? ' disabled' : '') + '>' + t + '</button>';
 const RT = c => window.REL ? REL.tag(c) : '', RL = c => window.REL ? REL.line(c) : '';   // 풀리는 날 (rel.js)
 const kv = L => L.filter(x => x[1]).map(([a, b]) => '<div class="evt-kv"><span>' + a + '</span><span>' + b + '</span></div>').join('');
 const box1 = (id, tag, nm, sn, tip, body, c) => { const on = open === id; return '<div class="stk-set me' + (on ? ' open' : '') + '"><button type="button" class="stk-sr fut-r" data-p="open" data-v="' + E(id) + '" aria-expanded="' + on + '"><span class="stk-tg ' + (c || 'me') + '">' + E(tag) + '</span><b>' + E(nm) + '</b><span class="stk-sn">' + sn + '</span></button><p class="stk-tip fut-t">' + tip + '</p>' + (on ? '<div class="stk-sd evt fut-s">' + body() + '</div>' : '') + '</div>'; };
 /* 아직 사지 않은 이벤트 */
 function event(e){
  const S = e.s.filter(s => s.no !== '이미 샀어요'), ok = S.filter(s => !s.no), first = ok.length ? '' : (S[0] || {}).no || ''; if (e.s.length && !S.length) return '';   // 모두 샀으면 위의 산 것만
  const tip = ok.length ? '살 수 있는 후보가 ' + ok.length + '곳이에요. 사도 가상 매매로만 기록해요.' : !e.s.length ? '아직 받은 종목이 없어요.' : E(first) + (/사지 않아요$/.test(first) ? '.' : '. 지금은 사지 않아요.');
  return box1(e.id, e.v, e.t, ok.length ? '후보 ' + ok.length : '사기 전 확인', tip, () => '<div class="evt-nt"><p><b>인생 포트폴리오의 판단</b></p>' + kv([['판단', E(e.v) + ' <small>' + day(kst(e.at)) + '에 받음</small>'], ['까닭', E(e.why)], ['관심 단계', E(e.att) + (e.ab ? ' <small>' + E(e.ab) + '</small>' : '')], ['사고파는 법', e.k === 'a' ? '관심 이벤트 규칙대로 저절로 팔아요' : e.k === 'r' ? '팔 조건을 보고 직접 팔아요' : '']]) + '</div>'
   + (e.m ? '<p class="evt-rd">' + E(e.m) + ' <span class="evt-s">ORBITAL이 셈</span></p>' : '') + S.map(s => cand(e, s)).join('') + '<p class="evt-s">' + (e.k === 'a' ? '한 종목 50만 원, 관심 이벤트를 모두 합쳐 100만 원까지예요.' : '한 종목 200만 원, 한 테마 400만 원까지예요.') + ' 회사 이름은 가상 매매 후보이고 추천이 아니에요.</p>');
 }
 function cand(e, s){
  return '<div class="evt-w fut-c"><div class="evt-b"><span><b class="nm s">' + E(s.n) + '</b> <span class="evt-t g">' + (s.by === 'o' ? 'ORBITAL이 찾음' : '받음') + '</span>' + RT(s.c) + '</span>' + (s.no ? '' : btn('buy', e.id + ':' + s.c, '가상으로 사기', 'primary')) + '</div>' + (s.w ? '<p>' + (s.url ? '<a href="' + E(s.url) + '" target="_blank" rel="noopener">' + E(s.w) + '</a>' : E(s.w)) + '</p>' : '')
   + kv([['최근 값', s.px ? won(s.px) + ' <small>' + day(s.to) + ' 종가</small>' : ''], ['최근 20거래일', s.r20 == null ? '' : B(s.r20) + (s.r20 >= 20 ? ' <small>이미 많이 올랐어요</small>' : s.r20 <= -20 ? ' <small>많이 내렸어요</small>' : '')], ['팔 조건', E(s.ex)], ['아직 못 사는 까닭', E(s.no)]]) + RL(s.c) + '</div>';
 }
 /* 산 것 */
 const R = () => D.rule;
 function held(w){
  if (w.st === 'wait') return box1(w.id, '사는 중', w.n, '종가에 삼', RT(w.c) + E(w.et) + '<br>다음에 나오는 종가로 사요. 시세는 하루 늦게 들어와요.', () => '<div class="stk-btns">' + btn('stop', w.id, '그만두기') + '</div>');
  const from = (w.a / w.hi - 1) * 100, say1 = w.pend ? E(w.pend) + '. 다음 거래일 종가에 팔아요.' : w.k === 'a' ? '최고 종가에서 ' + (from > -0.05 ? '내려오지 않았어요' : Math.abs(from).toFixed(1) + '% 내려왔어요') + '. 아직 팔 때가 아니에요.' : w.r > w.ir ? '코스피보다 나아요.' : '코스피보다 못해요.';
  const sold = w.sell.map(s => [day(s.d) + '에 팜', s.k + '주, ' + won(s.p) + ' <small>' + E(s.why) + '</small>']);
  return box1(w.id, w.k === 'a' ? '관심' : '실적', w.n, '가상 매입 <em class="' + cls(w.r) + '">' + pc(w.r) + '</em>', RT(w.c) + E(w.et) + '<br>' + say1, () => RL(w.c) + (w.k === 'a'
    ? '<div class="evt-nt"><p><b>파는 선</b> <span class="evt-s">먼저 닿는 것</span></p>' + kv([['절반 팔기', w.half ? '이미 팔았어요' : w.q0 < 2 ? '한 주뿐이라 나눌 수 없어요' : '종가 ' + won(w.p0 * R().up) + ' <small>산 값에서 50% 오름</small>'], ['모두 팔기', '종가 ' + won(w.hi * R().down) + ' <small>최고 종가에서 20% 내림</small>'], ['새 최고 없음', R().still + '거래일 중 <b>' + w.n2 + '일째</b>'], ['늦어도', day(w.out && w.out < w.m3 ? w.out : w.m3) + ' <small>' + (w.out && w.out < w.m3 ? '투표일 두 달 전' : '산 날부터 3개월') + '</small>']]) + '</div>'
    : '<div class="evt-nt"><p><b>팔 조건</b></p><p>' + E(w.ex) + '</p></div>')
   + kv([['산 값', won(w.p0) + ' <small>' + day(w.bd) + ' 종가, ' + w.q0 + '주</small>'], ['지금', won(w.a) + ' <small>' + day(w.to) + ' 종가, ' + w.q + '주</small>'], ['이득·손실', '<b class="' + cls(w.won) + '">' + man(w.won) + '</b> <small>비용 0.3% 뺌</small>'], ['코스피', pc(w.ir)], ...sold, ['못 판 날', w.miss.map(day).join(', ')]])
   + (w.k === 'a' ? (w.g ? '' : '<div class="stk-btns">' + (sure === w.id ? btn('gone', w.id, '정말 모두 팔기', 'danger') : btn('ask', w.id, '사는 이유가 사라졌어요')) + '</div>') + '<p class="evt-s">저녁 종가로 판단하고 다음 거래일 종가에 팔아요. 하한가로 못 팔면 그대로 적고, 팔 수 있던 첫 종가로 계산해요.</p>' : w.x ? '' : '<div class="stk-btns">' + btn('sell', w.id, '가상으로 팔기') + '</div>'));
 }
 function done(w){
  if (w.st === 'no') return box1(w.id, '안 삼', w.n, '', E(w.why), () => '<p class="evt-s">' + E(w.et) + '</p>', 'ref');
  return box1(w.id, '끝남', w.n, '<em class="' + cls(w.r) + '">' + pc(w.r) + '</em>', '코스피 ' + pc(w.ir) + ', ' + (w.r > w.ir ? '시장보다 나았어요' : '시장보다 못했어요'), () => '<p class="evt-s">' + E(w.et) + '</p>' + kv([['산 값', won(w.p0) + ' <small>' + day(w.bd) + ', ' + w.q0 + '주</small>'], ...w.sell.map(s => [day(s.d) + '에 팜', s.k + '주, ' + won(s.p) + ' <small>' + E(s.why) + '</small>']), ['이득·손실', '<b class="' + cls(w.won) + '">' + man(w.won) + '</b>'], ['못 판 날', w.miss.map(day).join(', ')]]), 'ref');
 }
 function page(sec){
  const k = sec === 'd' ? 'a' : 'r', L = D.w.filter(w => w.k === k), on = L.filter(w => w.st === 'on' || w.st === 'wait'), off = L.filter(w => w.st === 'off' || w.st === 'no').reverse(), live = D.ev.filter(e => e.k === k && e.v === D.go && !e.gone), n = f => D.ev.filter(f).length;
  let h = '<p class="stk-h2">인생 포트폴리오에서 온 것</p>' + on.map(held).join('') + live.map(event).join('');
  if (!on.length && !live.length) h += '<div class="stk-set"><div class="stk-sr"><span class="stk-tg ref">없음</span><b>지금 살 ' + (k === 'a' ? '관심' : '실적') + ' 이벤트가 없어요</b></div><p class="stk-tip fut-t">' + (k === 'a' ? '받은 이벤트 ' + D.ev.length + '개는 실적 ' + n(e => e.k === 'r') + '개, 관심 ' + n(e => e.k === 'a') + '개, 종류를 모르는 것 ' + n(e => !e.k) + '개예요. 공포·기대·정치로 오르는 이벤트가 「' + E(D.go) + '」이 되면 여기에 나와요.' : '「' + E(D.go) + '」이 된 이벤트가 오면 여기에 나와요.') + '</p></div>';
  if (k === 'r'){ const c = ['지켜보기', '너무 이름', '늦음'].map(v => [v, n(e => e.v === v)]).filter(x => x[1]); if (c.length) h += '<p class="stk-note">나머지는 ' + c.map(x => x[0] + ' ' + x[1]).join(', ') + '개라 여기에 넣지 않았어요.</p>'; }
  if (D.w.some(w => w.bd)) h += '<p class="stk-note">가상 돈 1,000만 원이 지금 ' + won(D.total) + '이에요. ' + (D.block ? '가장 많았을 때보다 15% 넘게 줄어 새로 사기를 멈췄어요.' : '새로 사기를 멈추는 선은 ' + won(D.peak * R().block) + '이에요.') + '</p>';
  return h + off.slice(0, 15).map(done).join('') + (D.log ? '<p class="stk-note">⚠ ' + E(D.log) + '</p>' : '');
 }
 const html = s => D ? page(s) : err ? '<p class="stk-note">⚠ ' + E(err) + ' ' + btn('re', '', '다시') + '</p>' : '';
 const draw = () => document.querySelectorAll('[data-pf]').forEach(x => { x.innerHTML = html(x.dataset.pf); });
 async function api(p, body){ const r = await fetch('/api/evt/p' + (p ? '/' + p : ''), body ? {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)} : {cache: 'no-store'}), o = await r.json().catch(() => null); if (!o || !o.ok) throw new Error((o && o.error) || '서버 응답 ' + r.status); D = o; at = Date.now(); err = ''; }
 const get = () => { if (loading) return; loading = true; api('').catch(e => { err = String(e.message || e); at = Date.now(); }).then(() => { loading = false; draw(); }); };
 async function run(k, body, msg){ if (busy) return; busy = k; draw(); try { await api(k, body); sure = ''; say(msg, 4000); } catch(e) { say('⚠ ' + String(e && e.message || e).slice(0, 140), 5000); } busy = ''; draw(); }
 const box = (s, toast) => { if (toast) say = toast; if (Date.now() - at > 60000 && !busy) get(); return '<div data-pf="' + s + '">' + html(s) + '</div>'; };
 document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-p]'); if (!b || b.disabled || !b.closest('[data-pf]')) return; const k = b.dataset.p, v = b.dataset.v;
  if (k === 'open'){ open = open === v ? null : v; sure = ''; draw(); } else if (k === 'ask'){ sure = v; draw(); } else if (k === 're'){ err = ''; at = 0; draw(); get(); }
  else if (k === 'buy'){ const [id, c] = v.split(':'); run(k, {id, c}, '다음에 나오는 종가로 가상 매입해요'); }
  else if (k === 'stop') run(k, {id: v}, '사지 않기로 했어요'); else if (k === 'sell') run(k, {id: v}, '다음에 나오는 종가로 가상 매도해요'); else if (k === 'gone') run(k, {id: v}, '다음 거래일 종가에 모두 팔아요');
 });
 return {box};
})();
