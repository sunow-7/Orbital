/* ORBITAL 관심 › 이벤트별주가 (v3.305): 종목 → 이벤트 → 1·2·3차, 그리고 PDCA (계획·지켜보기·채점·배운 점).
   서버는 worker/evt.js. app.js 의 renderGal()이 EVT.mount(목록 자리, 알림 함수)를 부른다. */
window.EVT = (() => {
 let D = null, at = 0, tab = 'main', code = '', eid = '', from = '', busy = '', err = '', txt = '', edit = '', etxt = '', del = '', el = null, say = () => {};
 const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
 const sg = v => v == null ? '–' : (Math.round(v) > 0 ? '+' : Math.round(v) < 0 ? '−' : '') + Math.abs(Math.round(v)), pp = v => v == null ? '–' : sg(v) + '%p';
 const cls = v => v == null ? '' : Math.round(v) > 0 ? 'up' : Math.round(v) < 0 ? 'dn' : '', md = d => (+d.slice(5, 7)) + '월 ' + (+d.slice(8, 10)) + '일';
 const CELL = ['올랐음', '이미 올라 있었음', '반응 없음'], avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
 const nOf = e => e.px && e.px.n != null ? e.px.n : e.snap ? e.snap.n : null;   /* 이벤트 뒤 며칠째 */
 const xOf = (e, c) => { const s = e.px && e.px.s; if (s) return s[c] ? s[c][s[c].length - 1] : null; return e.snap && e.snap.v[c] != null ? e.snap.v[c] : null; };
 const tOf = (e, i) => { if (e.px && e.px.L) return e.px.L[i] ? e.px.L[i][e.px.L[i].length - 1] : null; return avg(e.tiers[i].map(x => xOf(e, x.c)).filter(v => v != null)); };
 const pathOf = (e, c) => c ? (e.px && e.px.s && e.px.s[c]) || null : (e.px && e.px.L && e.px.L[0]) || null;
 const live = e => !e.res, ty = e => D.types[e.ty];

 /* 예상 그래프: 띠 = 비슷한 이벤트의 절반이 들어간 범위, 굵은 선 = 가운데 값, 주황 = 실제 */
 function graph(band, n, v, path, h){
  if (!band || band.length < 2) return '';
  h = h || 158; const R = [[-1, 0, 0, 0]].concat(band), ys = R.flatMap(r => [r[1], r[3]]).concat(path || [], v == null ? [] : [v]), hi = Math.max(...ys) + 8, lo = Math.min(...ys) - 6, last = R[R.length - 1][0];
  const X = d => 34 + (d + 1) / (last + 1) * 275, Y = y => 10 + (hi - y) / (hi - lo) * (h - 34), P = L => L.map(([a, b]) => X(a).toFixed(1) + ',' + Y(b).toFixed(1)).join(' '), st = [10, 20, 50, 100, 200].find(s => (hi - lo) / s <= 6) || 500;
  let o = '<svg class="evt-g" viewBox="0 0 334 ' + h + '" role="img" aria-label="비슷한 이벤트의 예상 띠' + (v == null ? '' : '. 실제 ' + n + '일째 ' + pp(v)) + '">';
  for (let y = Math.ceil(lo / st) * st; y < hi; y += st) o += '<line class="' + (y ? 'g' : 'z') + '" x1="34" x2="309" y1="' + Y(y).toFixed(1) + '" y2="' + Y(y).toFixed(1) + '"/><text x="29" y="' + (Y(y) + 4).toFixed(1) + '" text-anchor="end">' + sg(y) + '</text>';
  o += '<polygon class="b" points="' + P(R.map(r => [r[0], r[3]])) + ' ' + P(R.slice().reverse().map(r => [r[0], r[1]])) + '"/><polyline class="m" points="' + P(R.map(r => [r[0], r[2]])) + '"/>' + band.map(r => '<circle class="d" cx="' + X(r[0]).toFixed(1) + '" cy="' + Y(r[2]).toFixed(1) + '" r="3.5"/>').join('');
  if (path && path.length) o += '<polyline class="p" points="' + P([[-1, 0]].concat(path.map((y, i) => [i, y]))) + '"/>';
  if (v != null && n != null){ const x = X(Math.min(n, last)), right = x > 240; o += '<circle class="n" cx="' + x.toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="5.5"/><text class="nt" x="' + (x + (right ? -10 : 10)).toFixed(1) + '" y="' + (Y(v) + (v >= 0 ? -7 : 16)).toFixed(1) + '" text-anchor="' + (right ? 'end' : 'start') + '">실제 ' + sg(v) + '</text>'; }
  return o + [[0, '이벤트', 'middle'], [20, '20일', 'middle'], [60, '60일 뒤', 'end']].filter(x => x[0] <= last).map(([d, t, a]) => '<text x="' + X(d).toFixed(1) + '" y="' + (h - 4) + '" text-anchor="' + a + '">' + t + '</text>').join('') + '</svg>';
 }
 const bandAt = (b, n) => { const R = [[-1, 0, 0, 0]].concat(b || []); for (let i = 1; i < R.length; i++) if (n <= R[i][0]){ const k = (n - R[i - 1][0]) / (R[i][0] - R[i - 1][0]); return [1, 3].map(j => R[i - 1][j] + (R[i][j] - R[i - 1][j]) * k); } return null; };
 const tag = (t, c) => '<span class="evt-t' + (c ? ' ' + c : '') + '">' + t + '</span>', dayTag = e => { const n = nOf(e); return !e.lk ? tag('아직 안 잠금', 'o') : n == null ? tag(e.d > D.today ? md(e.d) + ' 시작' : '시세 기다리는 중', 'g') : e.res ? tag(CELL[e.res.cell], 'g') : tag('20일 중 ' + n + '일째', 'o'); };
 const btn = (k, v, t, c, bt) => '<button type="button" class="btn' + (c ? ' ' + c : '') + '" data-k="' + k + '" data-v="' + E(v) + '"' + (busy ? ' disabled' : '') + '>' + (bt && busy === k ? bt : t) + '</button>';
 const nav = () => '<div class="evt-nav">' + [['main', '종목'], ['P', 'P 계획'], ['D', 'D 지켜보기'], ['C', 'C 채점'], ['A', 'A 배운 점']].map(([k, t]) => '<button type="button" data-k="tab" data-v="' + k + '"' + (tab === k ? ' aria-current="page"' : '') + '>' + t + '</button>').join('') + '</div>';
 const back = (k, v, t) => '<button type="button" class="evt-back" data-k="' + k + '" data-v="' + E(v) + '">‹ ' + E(t) + '</button>';

 function pgMain(){
  const L = D.ev.filter(live).map(e => ({e, s: e.tiers[0].find(x => x.ok) || e.tiers[0][0]})).sort((a, b) => b.e.p - a.e.p || b.e.at - a.e.at).slice(0, 4), top = L.filter(x => x.e.p >= D.strong).length;
  return '<h3 class="evt-h">' + (!L.length ? '지켜보는 이벤트가 없어요' : top ? '확률이 높은 종목 ' + top + '개' : '오늘은 뚜렷한 종목이 없어요') + '</h3><p class="evt-s">' + (L.length ? '아무 날에 사도 ' + D.base + '%는 올라요. ' + (top ? D.strong + '%를 넘은 이벤트의 대표 종목이에요.' : D.strong + '%를 넘는 종목이 나오면 여기에 먼저 나와요. 지금 높은 순서로 보여 드려요.') : '「P 계획」에서 들은 소식을 한 줄 적어 보세요.') + '</p>'
   + L.map(({e, s}) => { const T = ty(e), n = nOf(e), v = xOf(e, s.c);
     return '<button type="button" class="evt-c evt-card" data-k="stock" data-v="' + s.c + '"><span class="evt-b"><b class="nm">' + E(s.n) + '</b><b class="pc">' + e.p + '%</b></span><span class="evt-b evt-s"><span>' + E(e.t) + '</span><span class="nw">오를 확률</span></span>' + graph(T.band, n, v, pathOf(e, s.c)) + '<span class="evt-tg">' + tag(E(T.nm)) + tag('비슷한 이벤트 ' + e.m + '건 중 ' + e.k + '건 오름', 'g') + dayTag(e) + '</span><span class="evt-s">' + E(s.w) + '</span></button>'; }).join('')
   + (L.length ? '<p class="evt-s">굵은 선은 비슷한 이벤트의 가운데 값, 옅은 띠는 절반이 들어간 범위예요. 모두 코스피를 뺀 값(%p)이고, 1차 종목 평균의 띠라 한 종목은 이보다 더 흔들려요.</p>' : '');
 }
 function pgStock(){
  const evs = D.ev.filter(e => e.tiers.flat().some(x => x.c === code)).sort((a, b) => a.d < b.d ? 1 : -1), past = D.past.filter(p => p.s.some(s => s[0] === code)).sort((a, b) => a.d < b.d ? 1 : -1), x = evs.length ? evs[0].tiers.flat().find(x => x.c === code) : null, nm = x ? x.n : code;
  const cur = evs.find(e => live(e) && e.tiers[0].some(x => x.c === code)), fin = past.map(p => p.s.find(s => s[0] === code)[2]).concat(evs.filter(e => e.res && !e.back && e.px && e.px.s && e.px.s[code] && e.px.s[code].length > 20).map(e => e.px.s[code][20])), up = fin.filter(v => v >= 5).length;
  return back('tab', 'main', '종목') + '<h3 class="evt-h">' + E(nm) + ' <small>' + code + '</small></h3><p class="evt-s">이 회사를 움직일 만했던 이벤트 ' + (evs.length + past.length) + '건</p>'
   + (cur ? '<div class="evt-c"><h4>지금 예상</h4><div class="evt-b"><b class="big">' + cur.p + '%</b><span class="evt-s r">아무 날 ' + D.base + '%<br>' + E(ty(cur).nm) + ' ' + cur.m + '건 기준</span></div>' + graph(ty(cur).band, nOf(cur), xOf(cur, code), pathOf(cur, code)) + '</div>' : '')
   + '<div class="evt-c"><h4>있었던 이벤트</h4><p class="evt-s">20일 뒤 코스피보다 얼마나 앞섰나</p>'
   + evs.map(e => { const s = e.px && e.px.s && e.px.s[code], v = s && s.length > 20 ? s[20] : xOf(e, code), i = e.tiers.findIndex(T => T.some(x => x.c === code)); return '<button type="button" class="evt-w evt-b" data-k="ev" data-v="' + e.id + '"><span><span class="evt-s">' + e.d.replace(/-/g, '.') + ' · ' + (i + 1) + '차</span><br><b>' + E(e.t) + '</b><br>' + dayTag(e) + '</span><b class="v ' + cls(v) + '">' + pp(v) + ' ›</b></button>'; }).join('')
   + past.map(p => { const v = p.s.find(s => s[0] === code)[2]; return '<div class="evt-w evt-b"><span><span class="evt-s">' + p.d.replace(/-/g, '.') + ' · 1차</span><br><b>' + E(p.t) + '</b><br>' + tag(E(D.types[p.ty].nm)) + '</span><b class="v ' + cls(v) + '">' + pp(v) + '</b></div>'; }).join('') + '</div>'
   + (fin.length ? '<div class="evt-c"><h4>이 종목은 어떤 편인가</h4><p>끝난 ' + fin.length + '건 중 ' + up + '건에서 5%p 넘게 앞섰어요.</p>' + (fin.length < 10 ? '<p class="evt-s">건수가 적어 확률에는 넣지 않아요.</p>' : '') + '</div>' : '');
 }
 function pgEv(){
  const e = D.ev.find(x => x.id === eid); if (!e){ tab = 'main'; return pgMain(); }
  const T = ty(e), SUB = ['이벤트에 바로 닿는 곳', '1차에 부품·장비를 대는 곳', '2차에 재료를 대는 곳. 근거가 약해 참고만'], n = nOf(e);
  return (from ? back('stock', from, '종목') : back('tab', tab === 'ev' ? 'main' : tab, '뒤로')) + '<h3 class="evt-h">' + E(e.t) + '</h3><p class="evt-tg">' + tag(E(T.nm)) + tag(e.si === 'I' ? '임펄스' : '스텝') + dayTag(e) + (e.rep ? tag('되풀이된 소식', 'o') : '') + (e.back ? tag('뒤늦게 적음, 성적에 안 셈', 'g') : '') + '</p>'
   + '<div class="evt-c"><h4>1차의 예상 그래프</h4><div class="evt-b"><b class="big">' + e.p + '%</b><span class="evt-s r">오를 확률<br>아무 날 ' + D.base + '%</span></div>' + graph(T.band, n, tOf(e, 0), pathOf(e), 180) + '<p class="evt-s">' + (n == null ? '이벤트가 시작되고 시세가 나오면 주황 선이 그려져요. ' : '주황은 1차 평균이에요. ') + '비슷한 이벤트 ' + e.m + '건으로 만든 띠예요.' + (e.snap && !e.px ? ' 시세는 12월 24일 종가까지예요.' : '') + '</p></div>'
   + (e.why ? '<div class="evt-c"><h4>왜 움직이나</h4><p>' + E(e.why) + '</p>' + (e.wrong ? '<p class="evt-s">' + E(e.wrong) + '</p>' : '') + '</div>' : '')
   + e.tiers.map((L, i) => { const a = tOf(e, i); return '<div class="evt-c"><div class="evt-b"><h4>' + (i + 1) + '차</h4>' + (n == null ? '' : '<b class="v ' + cls(a) + '">' + pp(a) + '</b>') + '</div><p class="evt-s">' + SUB[i] + '</p>' + (L.length ? L.map(x => { const v = xOf(e, x.c); return '<button type="button" class="evt-w evt-b" data-k="stock" data-v="' + x.c + '"><span><b>' + E(x.n) + '</b> ' + tag(x.ok ? '확인' : '추론', x.ok ? '' : 'g') + '<br><span class="evt-s">' + E(x.w) + (x.bad ? ' · 번호가 「' + E(x.bad) + '」의 것이라 확인이 필요해요' : '') + '</span></span>' + (n == null ? '<b class="v">›</b>' : '<b class="v ' + cls(v) + '">' + pp(v) + '</b>') + '</button>'; }).join('') : '<p class="evt-w">뚜렷한 곳을 찾지 못했어요.</p>') + '</div>'; }).join('')
   + [2, 3].map(i => { const B = D['t' + i]; return B.b ? '<div class="evt-c"><h4>' + i + '차의 예상 그래프</h4>' + graph(B.b, n, tOf(e, i - 1), e.px && e.px.L && e.px.L[i - 1]) + '<p class="evt-s">새로 채점한 ' + B.n + '건으로 만들었어요. 종류는 아직 나누지 않았어요.</p></div>' : ''; }).join('')
   + (!D.t2.b || !D.t3.b ? '<div class="evt-c"><h4>2차·3차의 예상 그래프</h4><p>채점한 이벤트가 ' + D.t2.need + '건 모이면 그려요. 지금 2차 ' + D.t2.n + '건, 3차 ' + D.t3.n + '건이에요.</p><p class="evt-s">과거에는 1차가 뛸 때 2차도 앞뒤 5일 안에 뛴 비율이 39%, 아무 종목은 25%였어요(2024~26년).</p></div>' : '')
   + (T.buy.n ? '<div class="evt-c"><h4>첫날 종가에 샀다면</h4><p>20일 뒤 ' + T.buy.n + '건 중 ' + T.buy.w + '건이 코스피를 이겼고, 가운데 값은 ' + (T.buy.md > 0 ? '+' : T.buy.md < 0 ? '−' : '') + Math.abs(T.buy.md) + '%p예요.</p><p class="evt-s">' + E(T.nm) + ' 이벤트의 기록이에요. 사고파는 신호로 쓰기에는 건수가 적어요.</p></div>' : '')
   + (e.src && e.src.length ? '<div class="evt-c"><h4>AI가 읽은 글</h4>' + e.src.map(s => '<p class="evt-w">' + (s.u ? '<a href="' + E(s.u) + '" target="_blank" rel="noopener">' + E(s.t || s.u) + '</a>' : E(s.t)) + '</p>').join('') + '</div>' : '')
   + '<div class="evt-c">' + (!e.lk ? lockBox(e) : '') + (del === e.id ? '<p><b>이 이벤트를 지울까요?</b> 되돌릴 수 없어요.' + (e.lk && !e.back ? ' 채점표에 「지운 예측」으로 세어 남겨요.' : '') + '</p><div class="stk-btns">' + btn('delX', '', '그대로 두기') + btn('drop', e.id, '지우기', 'danger') + '</div>' : '<div class="stk-btns">' + btn('del', e.id, '🗑 지우기') + '</div>') + '</div>';
 }
 const lockBox = e => (edit === e.id ? '<label class="evt-s" for="evEd">어떻게 고칠까요?</label><textarea id="evEd" rows="2" placeholder="예) 2차에서 ○○은 빼 줘">' + E(etxt) + '</textarea><div class="stk-btns">' + btn('edX', '', '취소') + btn('edit', e.id, '고치기', 'primary', '🤖 고치는 중…') + '</div>' : '<div class="stk-btns">' + btn('edO', e.id, '고치기') + btn('lock', e.id, '이대로 잠그기', 'primary', '잠그는 중…') + '</div><p class="evt-s">잠근 뒤에는 못 고쳐요. 안 눌러도 ' + whenLock(e) + ' 저절로 잠겨요.</p>');
 const whenLock = e => { const t = new Date(e.due + 9 * 3600e3), m = t.getUTCHours() * 60 + t.getUTCMinutes(); return (t.getUTCMonth() + 1) + '월 ' + t.getUTCDate() + '일 ' + (m < 720 ? '아침 8시에' : '오후 3시 20분에'); };
 function pgP(){
  const W = D.ev.filter(e => !e.lk);
  return '<h3 class="evt-h">이벤트와 확률 적기</h3><p class="evt-s">한 줄만 적으면 AI가 나머지를 채워요</p><div class="evt-c"><label class="evt-s" for="evTx">들은 소식</label><div class="evt-in"><input id="evTx" maxlength="200" placeholder="예) 구리 광산이 멈췄다" value="' + E(txt) + '">' + btn('add', '', '올리기', 'primary', '🤖 찾는 중…') + '</div>' + (busy === 'add' ? '<p class="evt-s">AI가 소식을 찾아 읽고 회사를 고르고 있어요. 1분쯤 걸려요.</p>' : '') + '</div>'
   + W.map(e => '<div class="evt-c"><h4>' + E(e.t) + '</h4>' + [['종류', E(ty(e).nm) + ', ' + (e.si === 'I' ? '임펄스' : '스텝')], ['첫날', md(e.d)], ['1차', e.tiers[0].map(x => E(x.n)).join(', ')], ['오를 확률', e.p + '% <small>(' + e.m + '건 중 ' + e.k + '건)</small>'], ['틀린 것으로 보는 때', '20일 뒤 +5%p에 못 미침']].map(([a, b]) => '<div class="evt-w evt-b"><span class="evt-s nw">' + a + '</span><b class="r">' + b + '</b></div>').join('') + (e.miss && e.miss.length ? '<p class="evt-s">상장사 목록에서 못 찾아 뺀 이름: ' + E(e.miss.join(', ')) + '</p>' : '') + '<div class="stk-btns">' + btn('ev', e.id, '1·2·3차 보기') + '</div>' + lockBox(e) + '</div>').join('')
   + '<div class="evt-c"><h4>AI가 새 이벤트 찾기</h4>' + (D.cand.length ? D.cand.map(c => '<div class="evt-w"><b>' + E(c.t) + '</b><br><span class="evt-s">' + E(c.w) + '</span><div class="stk-btns">' + btn('nocand', c.t, '빼기') + btn('addc', c.t, '기록에 넣기', 'primary', '🤖 찾는 중…') + '</div></div>').join('') : '<p class="evt-s">지금 올라온 후보가 없어요.</p>') + '<div class="stk-btns">' + btn('find', '', '지금 한 번 찾기', '', '🤖 찾는 중…') + '</div><label class="evt-sw"><input type="checkbox" id="evAuto"' + (D.auto ? ' checked' : '') + '> <span>평일 아침 7시 반마다 찾기<br><small>켜면 AI 비용이 하루 0.1달러쯤 들어요 (어림)</small></span></label></div>'
   + '<div class="evt-c"><h4>확률은 이렇게 정해요</h4><p class="evt-f">(오른 수 + 10 × 0.27) ÷ (건수 + 10)</p><p class="evt-s">건수가 적은 종류가 우연히 1등을 하지 않게, 아무 날 확률 27% 쪽으로 당긴 값이에요. 건수가 늘수록 실제 비율에 가까워져요.</p></div>';
 }
 function pgD(){
  const L = D.ev.filter(e => e.lk && (live(e) || (nOf(e) || 0) < 60)).sort((a, b) => a.d < b.d ? 1 : -1);
  return '<h3 class="evt-h">예상대로 가고 있나</h3><p class="evt-s">1차 평균에서 코스피를 뺀 값' + (D.upto ? ' · ' + md(D.upto) + ' 종가까지' : '') + '</p>'
   + (!D.key ? '<div class="evt-c evt-warn"><b>시세 인증키를 기다리고 있어요</b><p>공공데이터포털 인증키를 넣으면 장날마다 저절로 바뀌고 채점돼요. 그 전에는 적고 잠그는 것까지만 돼요.</p></div>' : D.log ? '<div class="evt-c evt-warn"><b>시세를 못 받았어요</b><p>' + E(D.log) + '</p></div>' : '')
   + (L.length ? L.map(e => { const n = nOf(e), v = tOf(e, 0), b = n == null || v == null ? null : bandAt(ty(e).band, n), out = b && (v > b[1] ? '예상 띠보다 위' : v < b[0] ? '예상 띠보다 아래. 추론이 틀렸을 수 있어요' : '');
     return '<button type="button" class="evt-c evt-card" data-k="ev" data-v="' + e.id + '"><span class="evt-b"><b class="nm s">' + E(e.t) + '</b><b class="v ' + cls(v) + '">' + pp(v) + '</b></span><span class="evt-s">' + E(ty(e).nm) + ' · 오를 확률 ' + e.p + '%</span>' + (n == null ? '' : graph(ty(e).band, n, v, pathOf(e), 140)) + '<span class="evt-tg">' + dayTag(e) + (b ? tag(out || '예상 띠 안', out ? 'o' : '') : '') + '</span></button>'; }).join('') : '<div class="evt-c"><p>지켜보는 이벤트가 없어요.</p></div>')
   + (D.key ? '<div class="stk-btns">' + btn('tick', '', '🔄 시세 지금 받기', '', '⏳ 받는 중…') + '</div><p class="evt-s">시세는 다음 영업일 오후 1시 뒤에 나와요. 자료: 금융위원회(공공데이터포털)</p>' : '');
 }
 function pgC(){
  const F = D.ev.filter(e => e.res).sort((a, b) => a.d < b.d ? 1 : -1), B = (nm, sub, p, c) => '<div class="evt-r"><span>' + nm + '<br><small>' + sub + '</small></span><i class="evt-bar"><i style="width:' + p + '%"></i><u style="left:' + D.base + '%"></u></i><b>' + p + '%</b></div>';
  return '<h3 class="evt-h">20거래일 뒤 채점</h3><div class="evt-c"><div class="evt-2"><div><span class="evt-s">채점한 이벤트</span><b class="big">' + D.done + '<small> / ' + D.goal + '건</small></b></div><div><span class="evt-s">' + (D.done ? '오른 비율' : '이겨야 할 기준') + '</span><b class="big">' + (D.done ? Math.round(D.hit / D.done * 100) : D.base) + '%</b></div></div><p class="evt-s">' + (D.done ? '적어 둔 확률의 평균은 ' + D.exp + '%, 아무 날은 ' + D.base + '%예요. ' : '') + D.goal + '건쯤 모여야 실력인지 운인지 가를 수 있어요.' + (D.drop ? ' 잠근 뒤 지운 예측 ' + D.drop + '건.' : '') + ' 뒤늦게 적은 것은 세지 않아요.</p></div>'
   + (F.length ? '<div class="evt-c"><h4>끝난 이벤트</h4>' + F.map(e => { const L = e.px && e.px.L && e.px.L[0]; return '<button type="button" class="evt-w evt-b" data-k="ev" data-v="' + e.id + '"><span><b>' + E(e.t) + '</b><br><span class="evt-s">확률 ' + e.p + '%' + (L ? ' · 1일 ' + sg(L[1]) + ' · 5일 ' + sg(L[5]) : '') + (e.res.q60 != null ? ' · 60일 ' + sg(e.res.q60) : '') + '</span><br>' + tag(CELL[e.res.cell], e.res.cell ? 'g' : '') + (e.back ? tag('안 셈', 'g') : '') + '</span><b class="v ' + cls(e.res.q20) + '">' + pp(e.res.q20) + '</b></button>'; }).join('') + '</div>' : '')
   + '<div class="evt-c"><h4>종류별 오를 확률</h4><p class="evt-s">과거 125건과 새로 채점한 이벤트. 세로줄은 아무 날 ' + D.base + '%</p>' + D.types.slice().sort((a, b) => b.p - a.p).map(t => B(E(t.nm), t.m + '건 중 ' + t.k + '건', t.p)).join('') + '</div>';
 }
 function pgA(){
  const mx = Math.max(...D.cells), F = D.ev.filter(e => e.res).sort((a, b) => a.d < b.d ? 1 : -1);
  return '<h3 class="evt-h">배운 점</h3><p class="evt-s">틀린 이유를 적고 다음 확률을 고쳐요</p><div class="evt-c"><h4>지금까지 ' + D.tot + '건은 어떻게 됐나</h4>' + ['뒤에 올랐음', '이미 올라 있었음', '반응이 없었음'].map((t, i) => '<div class="evt-r c' + i + '"><span>' + t + '</span><i class="evt-bar"><i style="width:' + Math.round(D.cells[i] / mx * 100) + '%"></i></i><b>' + D.cells[i] + '건</b></div>').join('') + '</div>'
   + '<div class="evt-c"><h4>이벤트마다 배운 점</h4>' + (F.length ? F.map(e => '<div class="evt-w"><b>' + E(e.t) + '</b> ' + tag(CELL[e.res.cell], e.res.cell ? 'g' : '') + '<textarea rows="2" data-note="' + e.id + '" aria-label="' + E(e.t) + '에서 배운 점" placeholder="' + (e.res.cell === 0 ? '무엇을 잘 봤나요?' : e.res.cell === 1 ? '이미 오른 것을 알 수 있었던 단서는?' : '왜 반응이 없었을까요?') + '">' + E(e.note || '') + '</textarea></div>').join('') : '<p class="evt-s">채점이 끝난 이벤트가 생기면 여기에 적을 자리가 나와요. 종류별 확률은 채점할 때마다 저절로 고쳐져요.</p>') + '</div>'
   + '<div class="evt-c"><h4>고칠 때 지키는 것</h4><p class="evt-w">한 번에 하나만 고쳐요. 여럿을 고치면 무엇이 도움이 됐는지 몰라요.</p><p class="evt-w">이미 끝난 채점은 다시 매기지 않아요.</p></div>';
 }
 function paint(){
  if (!el) return; const f = document.activeElement, fid = f && el.contains(f) ? f.id : '', pos = fid && f.selectionStart != null ? f.selectionStart : null;
  if (!D){ el.innerHTML = '<p class="evt-s">' + (err ? '⚠ ' + E(err) : '불러오는 중…') + '</p>' + (err ? '<div class="stk-btns">' + btn('re', '', '다시 불러오기') + '</div>' : ''); return; }
  el.innerHTML = (code || eid ? '' : nav()) + (eid ? pgEv() : code ? pgStock() : ({main: pgMain, P: pgP, D: pgD, C: pgC, A: pgA}[tab] || pgMain)());
  if (fid){ const x = document.getElementById(fid); if (x){ x.focus({preventScroll: true}); if (pos != null) try { x.setSelectionRange(pos, pos); } catch(e) {} } }
 }
 async function api(p, body){
  const r = await fetch('/api/evt' + (p ? '/' + p : ''), body ? {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)} : {cache: 'no-store'}), o = await r.json().catch(() => null);
  if (!o || !o.ok) throw new Error((o && o.error) || '서버 응답 ' + r.status); D = o; at = Date.now(); err = ''; return o;
 }
 async function run(k, p, body, fn){ if (busy) return; busy = k; paint(); try { const o = await api(p, body); if (fn) fn(o); } catch(e) { say('⚠ ' + String(e && e.message || e).slice(0, 120), 5000); } busy = ''; paint(); }
 const top = () => { paint(); if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({block: 'start'}); };
 const open = o => { txt = ''; tab = 'P'; const e = D.ev.find(x => x.id === o.id); if (e && e.lk){ eid = e.id; code = from = ''; say('지난 이벤트라 성적에는 세지 않아요', 4000); } else say('예측을 적었어요. 확인하고 잠가 주세요', 3500); };
 function click(ev){
  const b = ev.target.closest('[data-k]'); if (!b || !el.contains(b) || b.disabled) return; const k = b.dataset.k, v = b.dataset.v;
  if (k === 'tab'){ tab = v; code = eid = from = del = edit = ''; top(); }
  else if (k === 'stock'){ code = v; eid = from = ''; top(); }
  else if (k === 'ev'){ from = code; eid = v; code = ''; del = ''; top(); }
  else if (k === 'add'){ if (!txt.trim()) return say('들은 소식을 한 줄 적어 주세요'); run('add', 'add', {text: txt.trim()}, open); }
  else if (k === 'addc') run('addc', 'add', {text: v}, open);
  else if (k === 'nocand') run(k, 'nocand', {t: v});
  else if (k === 'find') run(k, 'find', {}, o => say(o.cand.length ? '후보 ' + o.cand.length + '개를 찾았어요' : '새 이벤트를 찾지 못했어요'));
  else if (k === 'edO'){ edit = v; etxt = ''; paint(); }
  else if (k === 'edX'){ edit = ''; paint(); }
  else if (k === 'edit'){ if (!etxt.trim()) return say('어떻게 고칠지 적어 주세요'); run(k, 'edit', {id: v, text: etxt.trim()}, () => { edit = etxt = ''; }); }
  else if (k === 'lock') run(k, 'lock', {id: v}, () => { edit = ''; say('🔒 잠갔어요. 20거래일 뒤 채점해요'); });
  else if (k === 'del'){ del = v; paint(); }
  else if (k === 'delX'){ del = ''; paint(); }
  else if (k === 'drop') run(k, 'drop', {id: v}, () => { eid = del = ''; });
  else if (k === 'tick') run(k, 'tick', {}, () => say('시세를 받았어요'));
  else if (k === 're'){ err = ''; get(); }
 }
 const get = () => { paint(); return api('').then(paint, e => { err = String(e.message || e); if (D) say('⚠ ' + err); else paint(); }); };
 function mount(body, toast){
  say = toast || say;
  if (!el){ el = document.createElement('div'); el.id = 'evtCard'; el.className = 'stk evt'; el.addEventListener('click', click);
   el.addEventListener('input', e => { if (e.target.id === 'evTx') txt = e.target.value; else if (e.target.id === 'evEd') etxt = e.target.value; });
   el.addEventListener('change', e => { const t = e.target; if (t.id === 'evAuto') run('auto', 'auto', {on: t.checked}); else if (t.dataset.note) api('note', {id: t.dataset.note, note: t.value}).then(() => say('저장했어요'), x => say('⚠ ' + x.message)); });
   el.addEventListener('keydown', e => { if (e.target.id === 'evTx' && e.key === 'Enter' && !e.isComposing){ e.preventDefault(); const b = el.querySelector('[data-k=add]'); if (b) b.click(); } }); }
  body.prepend(el); if (Date.now() - at > 60000 && !busy) get(); else paint();
 }
 return {mount, RX: /이벤트\s*별\s*주가/};
})();
