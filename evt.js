/* ORBITAL 관심 › 이벤트별주가 (v3.305): 종목(갈래 그래프) · 이벤트(적기·내용) · 점검(지켜보기·채점) · 개선(배운 점·확률).
   서버는 worker/evt.js. app.js 의 renderGal()이 EVT.mount(목록 자리, 알림 함수)를 부른다. */
window.EVT = (() => {
 let D = null, at = 0, tab = 'main', code = '', eid = '', hist = [], busy = '', err = '', txt = '', edit = '', etxt = '', del = '', el = null, say = () => {};
 const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
 const sg = v => v == null ? '–' : (Math.round(v) > 0 ? '+' : Math.round(v) < 0 ? '−' : '') + Math.abs(Math.round(v)), pp = v => v == null ? '–' : sg(v) + '%p';
 const cls = v => v == null ? '' : Math.round(v) > 0 ? 'up' : Math.round(v) < 0 ? 'dn' : '', md = d => (+d.slice(5, 7)) + '월 ' + (+d.slice(8, 10)) + '일';
 const CELL = ['올랐음', '이미 올라 있었음', '반응 없음'], avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
 const nOf = e => e.px && e.px.n != null ? e.px.n : e.snap ? e.snap.n : null;   /* 이벤트 뒤 며칠째 */
 const xOf = (e, c) => { const s = e.px && e.px.s; if (s) return s[c] ? s[c][s[c].length - 1] : null; return e.snap && e.snap.v[c] != null ? e.snap.v[c] : null; };
 const tOf = (e, i) => { if (e.px && e.px.L) return e.px.L[i] ? e.px.L[i][e.px.L[i].length - 1] : null; return avg(e.tiers[i].map(x => xOf(e, x.c)).filter(v => v != null)); };
 const pathOf = (e, c) => c ? (e.px && e.px.s && e.px.s[c]) || null : (e.px && e.px.L && e.px.L[0]) || null;
 const live = e => !e.res, ty = e => D.types[e.ty];

 /* 예상 그래프: 띠 = 비슷한 이벤트의 절반이 들어간 범위, 가·나·다 = 뒤에 일어날 일에 따라 갈라지는 길(지금 값에서 이어 그림), 진한 선 = 실제.
    갈래를 안 그릴 때(채점이 끝났거나 2차·3차)는 가운데 값을 한 줄로 */
 const NM = ['가', '나', '다'];
 /* 갈래 하나의 길: 지금 실제 값(n0일째 v0)에 과거 모양의 「남은 만큼」을 더해 잇는다. 이미 지나온 만큼은 뺀다 */
 const at0 = (L, d) => { for (let i = 1; i < L.length; i++) if (d <= L[i][0]) return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * (d - L[i - 1][0]) / (L[i][0] - L[i - 1][0]); return L[L.length - 1][1]; };
 const way = (b, n, v) => { const n0 = n == null || v == null ? -1 : n, v0 = n0 < 0 ? 0 : v, L = [[-1, 0]].concat(b.path), z = at0(L, n0); return [[n0, v0]].concat(L.filter(q => q[0] > n0).map(q => [q[0], v0 + q[1] - z])); };
 /* 가로: 이벤트 전 60일부터 뒤 60일(전날 종가 = 0). pre = 이벤트 전 실제, vol = 거래량 */
 const PRE = 60;
 function graph(o){
  const {band, br, n, v, path, on, pre, vol} = o; if (!band || band.length < 2) return '';
  const wide = pre && pre.length > 5, h = o.h || (wide ? 250 : 170), x0 = wide ? -PRE : -1, R = [[-1, 0, 0, 0]].concat(band), last = R[R.length - 1][0], vh = vol && vol.length ? 30 : 0, bot = h - 22 - vh;
  const B = br ? br.map((b, i) => ({i, L: way(b, n, v)})).filter(b => on == null || b.i === on) : [], P0 = (pre || []).map((y, i) => [i - pre.length, y]), A = P0.concat((path || []).map((y, i) => [i, y]));
  const ys = R.flatMap(r => [r[1], r[3]]).concat(A.map(q => q[1]), v == null ? [] : [v], B.flatMap(b => b.L.map(q => q[1]))); let hi = Math.max(...ys), lo = Math.min(...ys); const span = hi - lo;
  hi += 7; lo -= 6;
  const X = d => 34 + (d - x0) / (last - x0) * 272, Y = y => 10 + (hi - y) / (hi - lo) * (bot - 14), YC = y => Math.max(10, Math.min(bot - 4, Y(y))), P = L => L.map(([a, b]) => X(a).toFixed(1) + ',' + Y(b).toFixed(1)).join(' '), st = [10, 20, 50, 100, 200, 500].find(s => (hi - lo) / s <= 6) || 1000, id = 'evc' + (++gid);
  const tx = (x, y, t, a, c) => '<text' + (c ? ' class="' + c + '"' : '') + ' x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (a || 'middle') + '">' + t + '</text>';
  let s = '<svg class="evt-g" viewBox="0 0 334 ' + h + '" role="img" aria-label="' + (wide ? '이벤트 앞뒤 60일 주가' : '예상 그래프') + (B.length ? '. 60일 뒤 ' + B.map(b => NM[b.i] + ' ' + pp(b.L[b.L.length - 1][1])).join(', ') : '') + (v == null ? '' : '. 실제 ' + n + '일째 ' + pp(v)) + '"><clipPath id="' + id + '"><rect x="34" y="8" width="273" height="' + (bot - 10) + '"/></clipPath>';
  for (let y = Math.ceil(lo / st) * st; y < hi; y += st) s += '<line class="' + (y ? 'g' : 'z') + '" x1="34" x2="306" y1="' + Y(y).toFixed(1) + '" y2="' + Y(y).toFixed(1) + '"/>' + tx(29, Y(y) + 4, sg(y), 'end');
  if (wide) s += '<line class="ev0" x1="' + X(0).toFixed(1) + '" x2="' + X(0).toFixed(1) + '" y1="8" y2="' + (h - 20) + '"/>';
  s += '<polygon class="b" points="' + P(R.map(r => [r[0], r[3]])) + ' ' + P(R.slice().reverse().map(r => [r[0], r[1]])) + '"/>';
  if (!br) s += '<polyline class="m" points="' + P(R.map(r => [r[0], r[2]])) + '"/>';
  s += B.map(b => '<polyline class="k k' + b.i + '" points="' + P(b.L) + '"/>').join('');
  /* 오른쪽 끝 이름: 가·나·다. 서로 겹치면 벌린다 */
  const E1 = B.map(b => ({c: 'kd k' + b.i, t: NM[b.i], y: YC(b.L[b.L.length - 1][1])})).sort((a, b) => a.y - b.y); for (let i = 1; i < E1.length; i++) E1[i].y = Math.max(E1[i].y, E1[i - 1].y + 16.5);
  for (let i = E1.length - 1, m = bot - 4; i >= 0; i--, m -= 16.5) E1[i].y = Math.min(E1[i].y, m);
  s += E1.map(e => '<circle class="' + e.c + '" cx="321" cy="' + e.y.toFixed(1) + '" r="8"/>' + tx(321, e.y + 4, e.t, '', 'kt')).join('');
  if (vh){ const w = 272 / (last - x0) * .7; s += vol.map((q, i) => { const d = i - P0.length, k = A.findIndex(z => z[0] === d), up = k > 0 && A[k][1] >= A[k - 1][1], g = q / 100 * (vh - 4); return '<rect class="' + (up ? 'vu' : 'vd') + '" x="' + (X(d) - w / 2).toFixed(1) + '" y="' + (h - 21 - g).toFixed(1) + '" width="' + w.toFixed(2) + '" height="' + g.toFixed(1) + '"/>'; }).join('') + tx(29, h - 24, '거래량', 'end', 'vt'); }
  if (A.length) s += '<polyline class="p" points="' + P(P0.length ? A : [[-1, 0]].concat(A)) + '"/>';
  if (v != null && n != null){ const x = X(Math.min(n, last)), right = x > 240 || wide && x > 180 && !B.length, top = Y(v) > 26 && v >= 0 || Y(v) > bot - 22; s += '<circle class="n" cx="' + x.toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="4.5"/>' + tx(x + (right ? -9 : -4), Y(v) + (top ? -10 : 19), '실제 ' + sg(v), right ? 'end' : 'start', 'nt'); }
  return s + (wide ? [[-60, '60일 전', 'start'], [-30, '30일 전'], [0, '이벤트'], [20, '20일'], [60, '60일 뒤', 'end']] : [[0, '이벤트'], [20, '20일'], [60, '60일 뒤', 'end']]).filter(x => x[0] <= last).map(([d, t, a]) => tx(X(d), h - 5, t, a)).join('') + '</svg>';
 }
 let gid = 0;
 const badge = i => '<i class="evt-bd k' + i + '">' + NM[i] + '</i>';
 const fork = e => live(e) && !(nOf(e) >= 20);   /* 20일이 지나면 갈래 대신 결과 */
 const preOf = (e, c) => { const h = e.px && e.px.h; return h ? (c ? h.v[c] : h.a) || null : null; };
  const evG = (e, c, h) => { const T = ty(e), q = e.px && e.px.h && c ? e.px.h.q[c] : null; return graph({band: T.band, br: fork(e) ? T.br : null, on: e.hap ? e.hap.b : null, n: nOf(e), v: c ? xOf(e, c) : tOf(e, 0), path: pathOf(e, c), pre: preOf(e, c), vol: q, h}); };
 /* 그래프 아래: 이벤트 전에 이미 올랐나 */
 const curveSvg = L => { const all = L.flatMap(c => c.y), lo = Math.min(0, ...all), hi = Math.max(5, ...all), X = t => 8 + t * 4.9, Y = v => 12 + (hi - v) / (hi - lo) * 116; return '<svg class="evt-g" viewBox="0 0 320 150" role="img" aria-label="기대 곡선">' + '<line x1="8" x2="302" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="currentColor" opacity=".35"/>' + L.map((c, i) => '<polyline class="k k' + i + '" fill="none" points="' + c.y.map((v, t) => X(t).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ') + '"/>').join('') + [20, 60].map(t => '<text x="' + (X(t) - 8) + '" y="146" font-size="11" fill="currentColor" opacity=".7">' + t + '일</text>').join('') + '</svg>'; };
 // 기대 곡선 자리: 수식(worker/evtmodel.js)이 합격하기 전에는 그리지 않는다
 // 지금까지의 꼭대기: 며칠째에 가장 높았고 그 뒤 얼마나 내려왔나
 const peakT = e => { const L = e.px && e.px.L && e.px.L[0]; if (!L || L.length < 2) return ''; let k = 0; L.forEach((v, i) => { if (v > L[k]) k = i; }); const v = L[L.length - 1]; return L[k] <= 0 ? '첫날부터 한 번도 코스피를 앞서지 못했어요' : (k ? k + '일째' : '첫날') + ' 종가가 가장 높았어요 (' + pp(L[k]) + ')' + (k === L.length - 1 ? '. 지금이 꼭대기예요' : ', 지금은 ' + pp(v)); };
 const expect = T => '<div class="evt-c"><h4>기대 곡선</h4>' + (T.cur ? curveSvg(T.cur) + T.cur.map((c, i) => '<div class="evt-w evt-b"><span><i class="evt-dot k' + i + '"></i>' + E(c.nm) + '</span><b class="v">' + c.p + '%</b></div>').join('') + '<p class="evt-s">수식 ' + D.model.v + '판이 그린 곡선이에요. 채점할 때마다 편차를 재서 고쳐요.</p>' : '<p>환희, 시큰둥, 공포 세 곡선을 그릴 수식을 찾고 있어요. 첫 수식은 시험에서 떨어졌어요.</p><p class="evt-s">안 본 이벤트에서도 맞는 것이 확인되면 여기에 그려요.</p>') + '</div>';
 function preTxt(e, c){
  const a = preOf(e, c); if (!a || a.length < 40) return ''; const m = Math.max(...a), t = a.length - a.lastIndexOf(m), all = -a[0];
  return '<p class="evt-pre"><b>이벤트 전 ' + a.length + '일</b> ' + (all >= 1 ? '동안 <b class="up">' + Math.round(all) + '%p 올라</b> 있었어요' : all <= -1 ? '동안 <b class="dn">' + Math.round(-all) + '%p 내려와</b> 있었어요' : '제자리였어요') + (m >= 5 && t > 3 && t < a.length - 2 ? '. ' + t + '일 전 꼭대기보다 <b class="dn">' + Math.round(m) + '%p 낮은</b> 자리였어요' : '') + '.</p>';
 }
  const guess = T => T.chk ? '' : tag('높게 잡혔을 수 있음', 'o');
 /* 갈래 설명: 무슨 일이 일어나면 · 확률 · 근거 건수. full = 이벤트 장(단추 있음) */
 function forks(e, full, c){
  if (!fork(e)) return ''; const T = ty(e), bp = e.bp && e.bp.length === 3 ? e.bp : T.bp, br = e.br || ['좋은 소식이 이어지면', '새 소식이 없으면', '소식이 뒤집히면'];
  const nv = c ? xOf(e, c) : tOf(e, 0), dir = (g, v) => { const d = g - (v || 0), now = v == null ? '' : '지금보다 '; return d >= 2.5 ? '<b class="up">' + now + '▲ 올라</b>' : d <= -2.5 ? '<b class="dn">' + now + '▼ 떨어져</b>' : '<b>' + now + '비슷하게</b>'; };
  return '<span class="evt-ks">' + (e.hap ? '' : '<span class="evt-b evt-s"><span>뒤에 이런 일이 일어나면</span><span class="nw">이 길로 갈 확률</span></span><span class="evt-sum">' + bp.map((p, i) => '<i class="k' + i + '" style="flex:' + p + '">' + NM[i] + '</i>').join('') + '</span><span class="evt-s r" style="display:block">셋을 더하면 100%</span>') + [0, 1, 2].filter(i => full || !e.hap || e.hap.b === i).map(i => { const b = T.br[i], q = (b.path.find(x => x[0] === 20) || [])[1], on = e.hap && e.hap.b === i, g = (way(b, nOf(e), nv).find(x => x[0] === 20) || [])[1];
   return '<span class="evt-k' + (e.hap && !on ? ' off' : '') + '"><i class="k' + i + '">' + NM[i] + '</i><span><b>' + E(br[i]) + '</b>' + (on ? ' ' + tag('일어남', 'o') : '') + '<br><span class="evt-s">' + dir(g, nv) + ' 20일째 <b>' + pp(g) + '</b><br>과거 ' + b.m + '건 중 ' + b.c + '건, 첫날부터 20일은 ' + pp(q) + (b.lend ? ' (수가 적어 모든 종류 ' + b.lend + '건의 모양)' : '') + '</span>' + (full && !e.hap ? '<br>' + btn('hap', e.id + ':' + i, '이 일이 일어났어요', 'evt-hp') : '') + '</span><b class="v">' + (on ? '' : bp[i] + '%') + '</b></span>'; }).join('') + '</span>';
 }
 const bandAt = (b, n) => { const R = [[-1, 0, 0, 0]].concat(b || []); for (let i = 1; i < R.length; i++) if (n <= R[i][0]){ const k = (n - R[i - 1][0]) / (R[i][0] - R[i - 1][0]); return [1, 3].map(j => R[i - 1][j] + (R[i][j] - R[i - 1][j]) * k); } return null; };
 const tag = (t, c) => '<span class="evt-t' + (c ? ' ' + c : '') + '">' + t + '</span>', dayTag = e => { const n = nOf(e); return !e.lk ? tag('아직 안 잠금', 'o') : n == null ? tag(e.d > D.today ? md(e.d) + ' 시작' : '시세 기다리는 중', 'g') : e.res ? tag(CELL[e.res.cell], 'g') : tag('20일 중 ' + n + '일째', 'o'); };
 const btn = (k, v, t, c, bt) => '<button type="button" class="btn' + (c ? ' ' + c : '') + '" data-k="' + k + '" data-v="' + E(v) + '"' + (busy ? ' disabled' : '') + '>' + (bt && busy === k ? bt : t) + '</button>';
 const nav = () => '<div class="evt-nav">' + [['main', '종목'], ['ev', '이벤트'], ['chk', '점검'], ['fix', '개선']].map(([k, t]) => '<button type="button" data-k="tab" data-v="' + k + '"' + (tab === k ? ' aria-current="page"' : '') + '>' + t + '</button>').join('') + '</div>';
 const nameOf = c => { const x = D.ev.flatMap(e => e.tiers.flat()).find(x => x.c === c); return x ? x.n : c; };
 const back = () => { const p = hist[hist.length - 1]; return p ? '<button type="button" class="evt-back" data-k="back" data-v="">‹ ' + E(p.eid ? '앞 이벤트' : p.code ? nameOf(p.code) : {main: '종목', ev: '이벤트 목록', chk: '점검', fix: '개선'}[p.tab]) + '</button>' : ''; };

 /* 1. 종목: 이벤트마다 대표 종목 하나, 확률이 높은 순서로 */
 function pgMain(){
  const L = D.ev.filter(live).map(e => ({e, s: e.tiers[0].find(x => x.ok) || e.tiers[0][0]})).sort((a, b) => b.e.p - a.e.p || b.e.at - a.e.at).filter((x, i, A) => A.findIndex(y => y.s.c === x.s.c) === i).slice(0, 4), top = L.filter(x => x.e.p >= D.strong && ty(x.e).chk).length;
  return '<h3 class="evt-h">' + (!L.length ? '지켜보는 이벤트가 없어요' : top ? '확률이 높은 종목 ' + top + '개' : '오늘은 뚜렷한 종목이 없어요') + '</h3><p class="evt-s">' + (L.length ? '아무 날에 사도 ' + D.base + '%는 20일 뒤 코스피를 5%p 넘게 앞서요. ' + (top ? D.strong + '%를 넘은 이벤트의 대표 종목이에요.' : D.strong + '%를 넘는 종목이 나오면 여기에 먼저 나와요. 지금 높은 순서로 보여 드려요.') : '「이벤트」에서 들은 소식을 한 줄 적어 보세요.') + '</p>'
   + L.map(({e, s}) => { const go = ' data-k="ev" data-v="' + e.id + '" data-c="' + s.c + '"'; return '<div class="evt-c evt-card"' + go + '><span class="evt-b"><b class="nm">' + E(s.n) + '</b><span class="nw"><span class="evt-s">아무 날 ' + D.base + '%</span> <b class="pc">' + e.p + '%</b></span></span><span class="evt-b evt-s"><span>' + E(e.t) + '</span><span class="r nw">5%p 넘게 앞설 확률' + (fork(e) && !e.hap ? '<br>= ' + badge(0) + ' 길로 갈 확률' : '') + '</span></span>' + evG(e, s.c) + preTxt(e, s.c) + (e.hap && fork(e) ? '<span class="evt-s">뒤따를 일이 정해져 그 갈래만 남겼어요</span>' : '') + forks(e, false, s.c) + '<span class="evt-tg">' + dayTag(e) + guess(ty(e)) + '</span><div class="stk-btns"><button type="button" class="btn"' + go + '>이벤트 내용 보기 ›</button></div></div>'; }).join('')
   + (L.length ? '<p class="evt-s">진한 선은 실제 주가를 하루씩 이은 것이고, 이벤트 전날을 0으로 맞췄어요. 옅은 띠는 비슷한 이벤트의 절반이 들어간 범위예요. 모두 코스피를 뺀 값(%p)이에요.<br>갈래는 지금 실제 값에 과거 모양의 남은 만큼을 이어 그려요. 그래서 과거의 20일 값과 달라요.<br>갈래의 확률과 모양은 과거 기록이고, 「무슨 일이 일어나면」은 AI의 추측이에요. 확률은 적은 날에 잠근 값이라 그 뒤 주가는 넣지 않았어요.</p>' : '');
 }
 const evRow = (e, c) => { const s = c && e.px && e.px.s && e.px.s[c], v = c ? (s && s.length > 20 ? s[20] : xOf(e, c)) : e.res ? e.res.q20 : tOf(e, 0), i = c ? e.tiers.findIndex(T => T.some(x => x.c === c)) : 0; return '<button type="button" class="evt-w evt-b" data-k="ev" data-v="' + e.id + '" data-c="' + E(c || '') + '"><span><span class="evt-s">' + e.d.replace(/-/g, '.') + ' · ' + (c ? (i + 1) + '차' : E(ty(e).nm)) + '</span><br><b>' + E(e.t) + '</b><br>' + dayTag(e) + '</span><b class="v ' + cls(v) + '">' + (v == null ? '' : pp(v) + ' ') + '›</b></button>'; };
 /* 한 종목에 있었던 이벤트. skip = 지금 보고 있는 이벤트 */
 function stockEvs(c, skip){
  const evs = D.ev.filter(e => e.id !== skip && e.tiers.flat().some(x => x.c === c)).sort((a, b) => a.d < b.d ? 1 : -1), past = D.past.filter(p => p.s.some(s => s[0] === c)).sort((a, b) => a.d < b.d ? 1 : -1);
  const fin = past.map(p => p.s.find(s => s[0] === c)[2]).concat(D.ev.filter(e => e.res && !e.back && e.px && e.px.s && e.px.s[c] && e.px.s[c].length > 20).map(e => e.px.s[c][20])), up = fin.filter(v => v >= 5).length;
  return '<div class="evt-c"><h4>' + E(nameOf(c)) + '에 있었던 ' + (skip ? '다른 ' : '') + '이벤트</h4><p class="evt-s">20일 뒤 코스피보다 얼마나 앞섰나' + (fin.length ? '. 끝난 ' + fin.length + '건 중 ' + up + '건이 5%p 넘게 앞섰어요' : '') + '</p>' + evs.map(e => evRow(e, c)).join('')
   + past.map(p => { const v = p.s.find(s => s[0] === c)[2]; return '<div class="evt-w evt-b"><span><span class="evt-s">' + p.d.replace(/-/g, '.') + ' · 1차</span><br><b>' + E(p.t) + '</b><br>' + tag(E(D.types[p.ty].nm)) + '</span><b class="v ' + cls(v) + '">' + pp(v) + '</b></div>'; }).join('') + (evs.length + past.length ? '' : '<p class="evt-w">기록해 둔 다른 이벤트가 없어요.</p>') + '</div>';
 }
 const pgStock = () => back() + '<h3 class="evt-h">' + E(nameOf(code)) + ' <small>' + code + '</small></h3>' + stockEvs(code, '');

 /* 2. 이벤트: 적기·잠그기·목록, 누르면 내용 */
 /* 뉴스 추리기: 1순위 · 2순위 · 넘어가도 좋음 */
 const kst = t => new Date(t + 9 * 3600e3).toISOString(), wh = t => { const s = kst(t); return +s.slice(5, 7) + '/' + +s.slice(8, 10) + ' ' + s.slice(11, 16); };
 const link = z => '<a href="' + E(z.u) + '" target="_blank" rel="noopener">' + E(z.t) + '</a> <small>' + E(z.s) + '</small>';
 const lifeT = T => T.life ? T.life.sw + '거래일쯤 <small>과거 같은 종류, 이 소식의 예측은 아님</small>' : '재는 중', jdT = d => d === 1 ? '첫날 종가' : d + '거래일째 종가';
 const firstOf = c => c.first ? (c.dd ? md(kst(c.first).slice(0, 10)) : wh(c.first)) : '확인 못 함';
 function pick(c){
  const T = D.types[c.ty], on = c.ev && D.ev.some(e => e.id === c.ev);
  return '<div class="evt-w evt-pk"><b class="nm s">' + E(c.t) + '</b><span class="evt-tg">' + tag(E(T.nm)) + tag(c.si === 'I' ? '임펄스' : '스텝') + tag(c.c === '한국' ? '국내' : '해외 소식', 'g') + (c.fresh ? tag('다음 장 열리기 전') : '') + (c.late ? tag('사흘 넘은 소식', 'o') : '') + (c.pre === '높음' ? tag('이미 오른 뒤일 수 있음', 'o') : '') + '</span><p>' + E(c.w) + '</p>'
   + [['처음 나온 때', firstOf(c) + (c.first ? ' <small>찾은 것 중</small>' : '')], ['1차 후보', E(c.t1.join(', '))], ['회사에 견준 크기', E(c.big || '모름')], ['정해진 날', c.on ? md(c.on) : ''], ['보통 흔들린 기간', lifeT(T)], ['채점일', c.jd ? jdT(c.jd) : ''], ['기대 곡선', T.cur ? T.cur.map(x => E(x.nm) + ' ' + x.p + '%').join(' · ') : '맞는 수식을 찾는 중'], ['과거 같은 종류', T.p + '% <small>아무 날 ' + D.base + '%</small>'], ['조심할 점', E(c.con)]].filter(x => x[1]).map(([a, b]) => '<div class="evt-kv"><span>' + a + '</span><span>' + b + '</span></div>').join('')
   + (c.src.some(z => z.rel) ? '<div class="evt-lk"><b>🔗 같은 곳을 가리키는 뉴스</b>' + c.src.filter(z => z.rel).map(z => '<p>' + (z.p ? wh(z.p).split(' ')[0] + ' ' : '') + link(z) + '</p>').join('') + '</div>' : '') + '<details><summary>뉴스 원문</summary>' + c.src.filter(z => !z.rel).map(z => '<p>' + link(z) + '</p>').join('') + '</details>'
   + '<div class="stk-btns">' + (on ? btn('ev', c.ev, '✓ 적은 이벤트 보기') : btn('addp', c.id, '이벤트로 적기', c.rk === 1 ? 'primary' : '', '🤖 찾는 중…')) + '</div></div>';
 }
 function pgNews(){
  const N = D.news, G = N.got, done = N.rk[0].m + N.rk[1].m;
  return '<ol class="evt-st"><li>뉴스</li><li>추리기</li><li>기대 곡선</li><li>채점</li><li>수식 고침</li></ol><div class="evt-c"><h4>뉴스에서 추린 후보</h4><p class="evt-s">' + (N.at ? wh(N.at) + '에 제목 ' + N.n + '개를 읽고 추렸어요' : '아직 추리지 않았어요') + (G && G.n ? ' · 그 뒤 새 제목 ' + G.n + '개' : '') + '</p>'
   + '<div class="stk-btns">' + btn('news', '', N.at ? '다시 추리기' : '지금 추리기', N.at ? '' : 'primary', '🤖 추리는 중…') + '</div>' + (busy === 'news' ? '<p class="evt-s">새 뉴스를 찾아 읽고 있어요. 1분쯤 걸려요.</p>' : '')
   + (N.err ? '<p class="evt-s">⚠ ' + E(N.err) + '</p>' : '')
   + (N.at ? [1, 2].map(k => { const L = N.list.filter(c => c.rk === k); return '<div class="evt-rk r' + k + '"><b>' + k + '순위 후보</b></div>' + (L.length ? L.map(pick).join('') : '<p class="evt-s evt-w">' + (k === 1 ? '이번에는 1순위로 올릴 만한 소식이 없어요.' : '없어요.') + '</p>'); }).join('')
     + (N.skip && N.skip.length ? '<div class="evt-rk"><b>넘어가도 좋음</b></div>' + N.skip.map(c => '<div class="evt-w"><b>' + E(c.t) + '</b><br><span class="evt-s">' + E(c.w) + ' · ' + firstOf(c) + '</span><br><span class="evt-s">' + c.src.map(link).join('') + '</span></div>').join('') : '') : '')
   + '<p class="evt-w evt-s">순위는 AI의 추측이에요. ' + (done ? '점검에서 순위별 성적을 볼 수 있어요.' : '맞은 비율은 아직 몰라요. 적지 않은 후보까지 20거래일 뒤 채점해서 점검에 보여 드려요.') + '</p>'
   + (G && G.it.length ? '<details><summary>방금 들어온 제목</summary>' + G.it.map(z => '<p>' + (z.p ? wh(z.p) + ' ' : z.d ? md(kst(z.d).slice(0, 10)) + ' ' : '') + link(z) + '</p>').join('') + '</details>' : '') + (G && G.er.length ? '<p class="evt-s">지금 못 받는 곳: ' + E(G.er.join(', ')) + '</p>' : '')
   + '<label class="evt-sw"><input type="checkbox" id="evAuto"' + (D.auto ? ' checked' : '') + '> <span>평일 아침 7시에 저절로 추리기<br><small>AI 비용은 한 번에 0.1달러쯤이에요 (어림)</small></span></label></div>';
 }
 const rank = () => { const R = D.news.rk; return R[0].n + R[1].n ? '<div class="evt-c"><h4>뉴스 순위가 맞았나</h4>' + R.map((x, i) => '<div class="evt-w evt-b"><span>' + (i + 1) + '순위 후보<br><span class="evt-s">추린 것 ' + x.n + '개 · 채점 ' + x.m + '개</span></span><b class="v">' + (x.m ? x.k + '개 오름<br><small>가운데 ' + (x.md > 0 ? '+' : x.md < 0 ? '−' : '') + Math.abs(x.md) + '%p</small>' : '아직 없음') + '</b></div>').join('') + '<p class="evt-s">추린 날부터 20거래일 뒤, 1차 후보 평균이 코스피를 5%p 넘게 앞서면 오름이에요. 아무 날은 ' + D.base + '%예요. 1순위가 2순위보다 나아야 순위가 쓸모 있어요.</p></div>' : ''; };
 function pgList(){
  const W = D.ev.filter(e => !e.lk), L = D.ev.filter(e => e.lk).sort((a, b) => a.d < b.d ? 1 : -1);
  return '<h3 class="evt-h">이벤트</h3><p class="evt-s">뉴스에서 고르거나, 들은 소식을 직접 적어요</p>' + pgNews() + '<div class="evt-c"><label class="evt-s" for="evTx">들은 소식 직접 적기</label><div class="evt-in"><input id="evTx" maxlength="200" placeholder="예) 구리 광산이 멈췄다" value="' + E(txt) + '">' + btn('add', '', '올리기', 'primary', '🤖 찾는 중…') + '</div><p class="evt-s">' + (busy === 'add' ? 'AI가 소식을 찾아 읽고 회사를 고르고 있어요. 1분쯤 걸려요.' : '이미 적은 이벤트에 뒤따른 소식이면 그 갈래에 저절로 이어 줘요.') + '</p></div>'
   + W.map(e => '<div class="evt-c"><h4>' + E(e.t) + '</h4>' + [['종류', E(ty(e).nm) + ', ' + (e.si === 'I' ? '임펄스' : '스텝')], ['첫날', md(e.d)], ['1차', e.tiers[0].map(x => E(x.n)).join(', ')], ['오를 확률', e.p + '% <small>(' + e.m + '건 중 ' + e.k + '건)</small>'], ['틀린 것으로 보는 때', '20일 뒤 +5%p에 못 미침']].map(([a, b]) => '<div class="evt-w evt-b"><span class="evt-s nw">' + a + '</span><b class="r">' + b + '</b></div>').join('') + (e.miss && e.miss.length ? '<p class="evt-s">상장사 목록에서 못 찾아 뺀 이름: ' + E(e.miss.join(', ')) + '</p>' : '') + '<div class="stk-btns">' + btn('ev', e.id, '내용과 1·2·3차 보기') + '</div>' + lockBox(e) + '</div>').join('')
   + (L.length ? '<div class="evt-c"><h4>적어 둔 이벤트</h4>' + L.map(e => evRow(e)).join('') + '</div>' : '');
 }
 function pgEv(){
  const e = D.ev.find(x => x.id === eid); if (!e){ eid = ''; return pgList(); }
  const T = ty(e), SUB = ['이벤트에 바로 닿는 곳', '1차에 부품·장비를 대는 곳', '2차에 재료를 대는 곳. 근거가 약해 참고만'], n = nOf(e);
  return back() + '<h3 class="evt-h">' + E(e.t) + '</h3>' + (code ? '<p class="evt-s">' + E(nameOf(code)) + (e.tiers.flat().some(x => x.c === code) ? '를 고른 이벤트예요'.replace('를', josa(nameOf(code))) : '') + '</p>' : '') + '<p class="evt-tg">' + tag(E(T.nm)) + tag(e.si === 'I' ? '임펄스' : '스텝') + dayTag(e) + guess(T) + (e.rk ? tag('뉴스 ' + e.rk + '순위') : '') + (e.rep ? tag('되풀이된 소식', 'o') : '') + (e.back ? tag('뒤늦게 적음, 성적에 안 셈', 'g') : '') + '</p>'
   + '<div class="evt-c"><h4>어떤 이벤트인가</h4>' + [['첫날', e.d.replace(/-/g, '.')], ['보통 흔들린 기간', lifeT(T), 1], ['채점일', e.jd ? jdT(e.jd) + (e.px && e.px.qh != null ? ': ' + pp(e.px.qh) : '') : ''], ['왜 움직이나', e.why], ['틀리는 때', e.wrong]].filter(x => x[1]).map(([a, b, h]) => '<div class="evt-w"><span class="evt-s">' + a + '</span><br>' + (h ? b : E(b)) + '</div>').join('') + (e.src && e.src.length ? '<div class="evt-w"><span class="evt-s">AI가 읽은 글</span>' + e.src.map(s => '<br>' + (s.u ? '<a href="' + E(s.u) + '" target="_blank" rel="noopener">' + E(s.t || s.u) + '</a>' : E(s.t))).join('') + '</div>' : '') + '</div>'
   + '<div class="evt-c"><h4>1차의 예상 그래프</h4><div class="evt-b"><b class="big">' + e.p + '%</b><span class="evt-s r">코스피를 5%p 넘게 앞설 확률' + (fork(e) && !e.hap ? '<br>= ' + badge(0) + ' 길로 갈 확률' : '') + '<br>아무 날 ' + D.base + '%</span></div>' + evG(e, '') + preTxt(e, '') + (peakT(e) ? '<p class="evt-s">⛰ ' + peakT(e) + '</p>' : '') + '<p class="evt-s">' + (n == null ? '이벤트가 시작되고 시세가 나오면 진한 선이 그려져요. ' : '진한 선과 점은 1차 평균이에요. ') + '띠는 비슷한 이벤트 ' + e.m + '건으로 만들었어요.' + (e.snap && !(e.px && e.px.s) ? ' 시세는 12월 24일 종가까지예요.' : '') + (T.chk ? '' : ' 이 종류는 기억에 남은 뉴스로만 세어서 확률이 높게 잡혔을 수 있어요.') + '</p>' + '</div>'
   + expect(T)
   + (fork(e) ? '<div class="evt-c"><h4>갈라지는 세 길</h4>' + forks(e, true) + (e.hap ? '<p class="evt-s">' + (e.hap.t ? '「' + E(e.hap.t) + '」 소식이 이어져 ' : '') + NM[e.hap.b] + ' 갈래만 그래프에 남겼어요. 처음 적은 확률과 채점은 그대로예요.</p><div class="stk-btns">' + btn('hap', e.id + ':x', '되돌리기') + '</div>' : '<p class="evt-s">「무슨 일이 일어나면」은 AI의 추측이고, 확률과 모양은 과거 기록이에요. 그래프는 지금 실제 값에 과거 모양의 남은 만큼을 이어 그려서 과거의 20일 값과 달라요.</p>') + '</div>' : '')
   + e.tiers.map((L, i) => { const a = tOf(e, i); return '<div class="evt-c"><div class="evt-b"><h4>' + (i + 1) + '차</h4>' + (n == null ? '' : '<b class="v ' + cls(a) + '">' + pp(a) + '</b>') + '</div><p class="evt-s">' + SUB[i] + '</p>' + (L.length ? L.map(x => { const v = xOf(e, x.c); return '<button type="button" class="evt-w evt-b" data-k="stock" data-v="' + x.c + '"><span><b>' + E(x.n) + '</b> ' + tag(x.ok ? '확인' : '추론', x.ok ? '' : 'g') + '<br><span class="evt-s">' + E(x.w) + (x.bad ? ' · 번호가 「' + E(x.bad) + '」의 것이라 확인이 필요해요' : '') + '</span></span>' + (n == null ? '<b class="v">›</b>' : '<b class="v ' + cls(v) + '">' + pp(v) + '</b>') + '</button>'; }).join('') : '<p class="evt-w">뚜렷한 곳을 찾지 못했어요.</p>') + '</div>'; }).join('')
   + [2, 3].map(i => { const B = D['t' + i]; return B.b ? '<div class="evt-c"><h4>' + i + '차의 예상 그래프</h4>' + graph({band: B.b, n, v: tOf(e, i - 1), path: e.px && e.px.L && e.px.L[i - 1]}) + '<p class="evt-s">새로 채점한 ' + B.n + '건으로 만들었어요. 종류는 아직 나누지 않았어요.</p></div>' : ''; }).join('')
   + (!D.t2.b || !D.t3.b ? '<div class="evt-c"><h4>2차·3차의 예상 그래프</h4><p>채점한 이벤트가 ' + D.t2.need + '건 모이면 그려요. 지금 2차 ' + D.t2.n + '건, 3차 ' + D.t3.n + '건이에요.</p><p class="evt-s">과거에는 1차가 뛸 때 2차도 앞뒤 5일 안에 뛴 비율이 39%, 아무 종목은 25%였어요(2024~26년).</p></div>' : '')
   + (T.buy.n ? '<div class="evt-c"><h4>첫날 종가에 샀다면</h4><p>20일 뒤 ' + T.buy.n + '건 중 ' + T.buy.w + '건이 코스피를 이겼고, 가운데 값은 ' + (T.buy.md > 0 ? '+' : T.buy.md < 0 ? '−' : '') + Math.abs(T.buy.md) + '%p예요.</p><p class="evt-s">' + E(T.nm) + ' 이벤트의 기록이에요. 사고파는 신호로 쓰기에는 건수가 적어요.</p></div>' : '')
   + (code ? stockEvs(code, e.id) : '')
   + '<div class="evt-c">' + (!e.lk ? lockBox(e) : '') + (del === e.id ? '<p><b>이 이벤트를 지울까요?</b> 되돌릴 수 없어요.' + (e.lk && !e.back ? ' 채점표에 「지운 예측」으로 세어 남겨요.' : '') + '</p><div class="stk-btns">' + btn('delX', '', '그대로 두기') + btn('drop', e.id, '지우기', 'danger') + '</div>' : '<div class="stk-btns">' + btn('del', e.id, '🗑 지우기') + '</div>') + '</div>';
 }
 const josa = s => { const c = String(s).charCodeAt(String(s).length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? '을' : '를'; };
 const lockBox = e => (edit === e.id ? '<label class="evt-s" for="evEd">어떻게 고칠까요?</label><textarea id="evEd" rows="2" placeholder="예) 2차에서 ○○은 빼 줘">' + E(etxt) + '</textarea><div class="stk-btns">' + btn('edX', '', '취소') + btn('edit', e.id, '고치기', 'primary', '🤖 고치는 중…') + '</div>' : '<div class="stk-btns">' + btn('edO', e.id, '고치기') + btn('lock', e.id, '이대로 잠그기', 'primary', '잠그는 중…') + '</div><p class="evt-s">잠근 뒤에는 못 고쳐요. 안 눌러도 ' + whenLock(e) + ' 저절로 잠겨요.</p>');
 const whenLock = e => { const t = new Date(e.due + 9 * 3600e3), m = t.getUTCHours() * 60 + t.getUTCMinutes(); return (t.getUTCMonth() + 1) + '월 ' + t.getUTCDate() + '일 ' + (m < 720 ? '아침 8시에' : '오후 3시 20분에'); };
 /* 3. 점검: 지켜보기 + 20거래일 뒤 채점 */
 function watch(){
  const L = D.ev.filter(e => e.lk && live(e)).sort((a, b) => a.d < b.d ? 1 : -1);
  return '<h3 class="evt-h sm">예상대로 가고 있나</h3><p class="evt-s">1차 평균에서 코스피를 뺀 값' + (D.upto ? ' · ' + md(D.upto) + ' 종가까지' : '') + '</p>'
   + (!D.key ? '<div class="evt-c evt-warn"><b>시세 인증키를 기다리고 있어요</b><p>공공데이터포털 인증키를 넣으면 장날마다 저절로 바뀌고 채점돼요. 그 전에는 적고 잠그는 것까지만 돼요.</p></div>' : D.log ? '<div class="evt-c evt-warn"><b>시세를 못 받았어요</b><p>' + E(D.log) + '</p></div>' : '')
   + (L.length ? L.map(e => { const n = nOf(e), v = tOf(e, 0), b = n == null || v == null ? null : bandAt(ty(e).band, n), out = b && (v > b[1] ? '예상 띠보다 위' : v < b[0] ? '예상 띠보다 아래. 추론이 틀렸을 수 있어요' : '');
     return '<button type="button" class="evt-c evt-card" data-k="ev" data-v="' + e.id + '"><span class="evt-b"><b class="nm s">' + E(e.t) + '</b><b class="v ' + cls(v) + '">' + pp(v) + '</b></span><span class="evt-s">' + E(ty(e).nm) + ' · 오를 확률 ' + e.p + '%</span>' + (n == null ? '' : evG(e, '', 220)) + (peakT(e) ? '<span class="evt-s">⛰ ' + peakT(e) + '</span>' : '') + '<span class="evt-tg">' + dayTag(e) + (b ? tag(out || '예상 띠 안', out ? 'o' : '') : '') + (e.hap && live(e) ? tag(NM[e.hap.b] + ' 갈래로 감') : '') + '</span></button>'; }).join('') : '<div class="evt-c"><p>지켜보는 이벤트가 없어요.</p></div>')
   + (D.key ? '<div class="stk-btns">' + btn('tick', '', '🔄 시세 지금 받기', '', '⏳ 받는 중…') + '</div><p class="evt-s">시세는 다음 영업일 오후 1시 뒤에 나와요. 자료: 금융위원회(공공데이터포털)</p>' : '');
 }
 const share = () => D.types.slice().sort((a, b) => b.p - a.p);
 function pgChk(){
  const F = D.ev.filter(e => e.res).sort((a, b) => a.d < b.d ? 1 : -1);
  return '<h3 class="evt-h">점검</h3><div class="evt-c"><div class="evt-2"><div><span class="evt-s">채점한 이벤트</span><b class="big">' + D.done + '<small> / ' + D.goal + '건</small></b></div><div><span class="evt-s">' + (D.done ? '오른 비율' : '이겨야 할 기준') + '</span><b class="big">' + (D.done ? Math.round(D.hit / D.done * 100) : D.base) + '%</b></div></div><p class="evt-s">' + (D.done ? '적어 둔 확률의 평균은 ' + D.exp + '%, 아무 날은 ' + D.base + '%예요. ' : '') + D.goal + '건쯤 모여야 실력인지 운인지 가를 수 있어요.' + (D.drop ? ' 잠근 뒤 지운 예측 ' + D.drop + '건.' : '') + ' 뒤늦게 적은 것은 세지 않아요.</p>'
   + '<div class="evt-w evt-b"><span>갈래가 맞았나<br><span class="evt-s">뒤따른 일이 일어난 뒤 정말 그 길로 갔는지</span></span><b class="v">' + (D.br.n ? D.br.n + '건 중 ' + D.br.k + '건' : '아직 없음') + '</b></div><div class="evt-w evt-b"><span>종류마다 정한 날의 성적<br><span class="evt-s">큰 계약은 첫날, 정책은 5거래일째처럼 미리 정한 날에 코스피를 앞섰는지</span></span><b class="v">' + (D.jd.n ? D.jd.n + '건 중 ' + D.jd.k + '건' : '아직 없음') + '</b></div></div>' + rank() + watch()
   + (F.length ? '<div class="evt-c"><h4>채점이 끝난 이벤트</h4>' + F.map(e => { const L = e.px && e.px.L && e.px.L[0]; return '<button type="button" class="evt-w evt-b" data-k="ev" data-v="' + e.id + '" data-c=""><span><b>' + E(e.t) + '</b><br><span class="evt-s">확률 ' + e.p + '%' + (L ? ' · 1일 ' + sg(L[1]) + ' · 5일 ' + sg(L[5]) : '') + (e.res.q60 != null ? ' · 60일 ' + sg(e.res.q60) : '') + '</span><br>' + tag(CELL[e.res.cell], e.res.cell ? 'g' : '') + (e.back ? ' ' + tag('안 셈', 'g') : '') + '</span><b class="v ' + cls(e.res.q20) + '">' + pp(e.res.q20) + '</b></button>'; }).join('') + '</div>' : '');
 }
 /* 4. 개선: 틀린 이유 + 다음 확률 */
 function pgFix(){
  const mx = Math.max(...D.cells), F = D.ev.filter(e => e.res).sort((a, b) => a.d < b.d ? 1 : -1);
  return '<h3 class="evt-h">개선</h3><p class="evt-s">틀린 이유를 적고 다음 확률을 고쳐요</p><div class="evt-c"><h4>지금까지 ' + D.tot + '건은 어떻게 됐나</h4>' + ['뒤에 올랐음', '이미 올라 있었음', '반응이 없었음'].map((t, i) => '<div class="evt-r c' + i + '"><span>' + t + '</span><i class="evt-bar"><i style="width:' + Math.round(D.cells[i] / mx * 100) + '%"></i></i><b>' + D.cells[i] + '건</b></div>').join('') + '</div>'
   + '<div class="evt-c"><h4>이벤트마다 배운 점</h4>' + (F.length ? F.map(e => '<div class="evt-w"><b>' + E(e.t) + '</b> ' + tag(CELL[e.res.cell], e.res.cell ? 'g' : '') + '<textarea rows="2" data-note="' + e.id + '" aria-label="' + E(e.t) + '에서 배운 점" placeholder="' + (e.res.cell === 0 ? '무엇을 잘 봤나요?' : e.res.cell === 1 ? '이미 오른 것을 알 수 있었던 단서는?' : '왜 반응이 없었을까요?') + '">' + E(e.note || '') + '</textarea></div>').join('') : '<p class="evt-s">채점이 끝난 이벤트가 생기면 여기에 적을 자리가 나와요. 종류별 확률은 채점할 때마다 저절로 고쳐져요.</p>') + '</div>'
   + '<div class="evt-c"><h4>다음에 쓸 확률</h4><p class="evt-s">과거 363건과 새로 채점한 이벤트로 채점할 때마다 고쳐요. 세로줄은 아무 날 ' + D.base + '%예요. ★ 붙은 종류는 목록을 먼저 굳히고 다시 센 것이고, 나머지는 높게 잡혔을 수 있어요.</p>' + share().map(t => '<div class="evt-r"><span>' + E(t.nm) + (t.chk ? ' ★' : '') + '<br><small>' + t.m + '건 중 ' + t.k + '건</small></span><i class="evt-bar"><i style="width:' + t.p + '%"></i><u style="left:' + D.base + '%"></u></i><b>' + t.p + '%</b></div>').join('') + '<p class="evt-f">(오른 수 + 10 × 0.' + D.base + ') ÷ (건수 + 10)</p><p class="evt-s">건수가 적은 종류가 우연히 1등을 하지 않게, 아무 날 확률 ' + D.base + '% 쪽으로 당긴 값이에요.</p></div>'
   + '<div class="evt-c"><h4>고칠 때 지키는 것</h4><p class="evt-w">한 번에 하나만 고쳐요. 여럿을 고치면 무엇이 도움이 됐는지 몰라요.</p><p class="evt-w">이미 끝난 채점은 다시 매기지 않아요.</p></div>';
 }
 function paint(){
  if (!el) return; const f = document.activeElement, fid = f && el.contains(f) ? f.id : '', pos = fid && f.selectionStart != null ? f.selectionStart : null;
  if (!D){ el.innerHTML = '<p class="evt-s">' + (err ? '⚠ ' + E(err) : '불러오는 중…') + '</p>' + (err ? '<div class="stk-btns">' + btn('re', '', '다시 불러오기') + '</div>' : ''); return; }
  el.innerHTML = nav() + (tab === 'ev' ? (eid ? pgEv : code ? pgStock : pgList) : ({chk: pgChk, fix: pgFix}[tab] || pgMain))();
  if (fid){ const x = document.getElementById(fid); if (x){ x.focus({preventScroll: true}); if (pos != null) try { x.setSelectionRange(pos, pos); } catch(e) {} } }
 }
 async function api(p, body){
  const r = await fetch('/api/evt' + (p ? '/' + p : ''), body ? {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)} : {cache: 'no-store'}), o = await r.json().catch(() => null);
  if (!o || !o.ok) throw new Error((o && o.error) || '서버 응답 ' + r.status); D = o; at = Date.now(); err = ''; return o;
 }
 async function run(k, p, body, fn){ if (busy) return; busy = k; paint(); try { const o = await api(p, body); if (fn) fn(o); } catch(e) { say('⚠ ' + String(e && e.message || e).slice(0, 120), 5000); } busy = ''; paint(); }
 const top = () => { paint(); if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({block: 'start'}); };
 const go = (t, c, id) => { hist.push({tab, code, eid}); if (hist.length > 20) hist.shift(); tab = t; code = c; eid = id; del = edit = ''; };
 const open = o => { txt = ''; const e = D.ev.find(x => x.id === o.id), k = D.ev.find(x => x.hap && x.hap.by === o.id); go('ev', '', e && e.lk ? e.id : ''); if (k) say('🔗 「' + k.t + '」의 ' + NM[k.hap.b] + ' 갈래에 이었어요', 4500); else if (e && e.lk) say('지난 이벤트라 성적에는 세지 않아요', 4000); else say('예측을 적었어요. 확인하고 잠가 주세요', 3500); };
 function click(ev){
  const b = ev.target.closest('[data-k]'); if (!b || !el.contains(b) || b.disabled) return; const k = b.dataset.k, v = b.dataset.v;
  if (k === 'tab'){ tab = v; code = eid = del = edit = ''; hist = []; top(); }
  else if (k === 'back'){ const p = hist.pop(); if (p) ({tab, code, eid} = p); del = ''; top(); }
  else if (k === 'stock'){ go('ev', v, ''); top(); }
  else if (k === 'ev'){ go('ev', b.dataset.c || '', v); top(); }
  else if (k === 'hap'){ const [id, i] = v.split(':'); run(k, 'hap', {id, b: i === 'x' ? null : +i}, () => say(i === 'x' ? '세 갈래를 다시 보여 드려요' : NM[i] + ' 갈래만 남겼어요')); }
  else if (k === 'add'){ if (!txt.trim()) return say('들은 소식을 한 줄 적어 주세요'); run('add', 'add', {text: txt.trim()}, open); }
  else if (k === 'addp') run('addp', 'add', {pk: v}, open);
  else if (k === 'news') run(k, 'news', {}, o => { const L = o.news.list; say(L.length ? '후보 ' + L.length + '개를 추렸어요' : '올릴 만한 소식이 없어요'); });
  else if (k === 'edO'){ edit = v; etxt = ''; paint(); }
  else if (k === 'edX'){ edit = ''; paint(); }
  else if (k === 'edit'){ if (!etxt.trim()) return say('어떻게 고칠지 적어 주세요'); run(k, 'edit', {id: v, text: etxt.trim()}, () => { edit = etxt = ''; }); }
  else if (k === 'lock') run(k, 'lock', {id: v}, () => { edit = ''; say('🔒 잠갔어요. 20거래일 뒤 채점해요'); });
  else if (k === 'del'){ del = v; paint(); }
  else if (k === 'delX'){ del = ''; paint(); }
  else if (k === 'drop') run(k, 'drop', {id: v}, () => { eid = code = del = ''; hist = []; });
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
