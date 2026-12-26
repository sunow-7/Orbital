/* ORBITAL 관심 › 이벤트별주가 (v3.305~): 종목(기준선 위·아래) · 이벤트(적기·내용) · 점검(지켜보기·채점) · 개선(배운 점·확률).
   서버는 worker/evt.js. app.js 의 renderGal()이 EVT.mount(목록 자리, 알림 함수)를 부른다. */
window.EVT = (() => {
 let D = null, at = 0, tab = 'main', code = '', eid = '', hist = [], busy = '', mode = 'cpi', err = '', txt = '', edit = '', etxt = '', del = '', el = null, say = () => {};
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
 const tag = (t, c) => '<span class="evt-t' + (c ? ' ' + c : '') + '">' + t + '</span>', dayTag = e => { const n = nOf(e); return !e.lk ? tag('아직 안 잠금', 'o') : n == null ? tag(e.d > D.today ? md(e.d) + ' 시작' : '시세 기다리는 중', 'g') : e.res ? tag(CELL[e.res.cell], 'g') : tag((n + 1) + '거래일째', 'o'); };
 const btn = (k, v, t, c, bt) => '<button type="button" class="btn' + (c ? ' ' + c : '') + '" data-k="' + k + '" data-v="' + E(v) + '"' + (busy ? ' disabled' : '') + '>' + (bt && busy === k ? bt : t) + '</button>';
 const nav = () => '<div class="evt-nav">' + [['main', '종목'], ['ev', '이벤트'], ['chk', '점검'], ['fix', '개선']].map(([k, t]) => '<button type="button" data-k="tab" data-v="' + k + '"' + (tab === k ? ' aria-current="page"' : '') + '>' + t + '</button>').join('') + '</div>';
 const nameOf = c => { const x = D.ev.flatMap(e => e.tiers.flat()).find(x => x.c === c); return x ? x.n : c; };
 const back = () => { const p = hist[hist.length - 1]; return p ? '<button type="button" class="evt-back" data-k="back" data-v="">‹ ' + E(p.eid ? '앞 이벤트' : p.code ? nameOf(p.code) : {main: '종목', ev: '이벤트 목록', chk: '점검', fix: '개선'}[p.tab]) + '</button>' : ''; };

 /* 기준선: 곧은 선 하나를 긋고 위냐 아래냐만 본다. cpi = 물가만큼 오른 값, mkt = 코스피와 똑같이 움직인 값. 그리는 선은 모두 실제 값 */
 const hasW = e => !!(e.px && e.px.w && e.px.w.L.length), M = e => mode !== 'mkt' && hasW(e), sideC = v => v > 0 ? 'up' : 'dn', above = v => v > 0 ? '선 위' : '선 아래';
 const lv = (e, v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(Math.abs(v) < 10 ? 1 : 0) + (M(e) ? '%' : '%p'), jd = e => e.jd || (ty(e).life || {}).jd || 5, jdN = d => d === 1 ? '첫날' : d + '일째';
 const post = (e, c) => (M(e) ? (c ? e.px.w.s[c] : e.px.w.L) : pathOf(e, c)) || null, lastOf = (e, c) => { const L = post(e, c); return L && L.length ? L[L.length - 1] : c ? xOf(e, c) : tOf(e, 0); };
 const seg = three => '<div class="evt-seg' + (three ? ' three' : '') + '">' + [['cpi', '물가선'], ['mkt', '시장 뺀 선']].concat(three ? [['per', 'PER선']] : []).map(([k, t]) => '<button type="button" data-k="mode" data-v="' + k + '" aria-pressed="' + (mode === k || (!three && mode === 'per' && k === 'cpi')) + '">' + t + '</button>').join('') + '</div><p class="evt-s">' + (three && mode === 'per' ? '곧은 선은 <b>PER ' + D.roe.line + '배</b>예요. 국채 금리 ' + D.roe.b.r + '%를 뒤집은 값(1 ÷ 금리)이라 금리가 바뀌면 함께 움직여요. 선 위는 주가에 앞날의 <b>기대가 얹힌 값</b>, 아래는 지금 이익만으로도 국채보다 더 버는 값이에요. 오를 종목을 알려 주는 선은 아니에요.' : mode !== 'mkt' ? '곧은 선은 <b>물가만큼만 오른 값</b>이에요. ' + (+D.cpi.m.slice(5)) + '월에 발표된 물가(1년에 ' + D.cpi.r + '%)를 날마다 나눠 뺐어요.' : '곧은 선은 <b>코스피와 똑같이 움직인 값</b>이에요. 시장이 다 같이 오르내린 몫을 뺐어요.') + '</p>';
 const need = e => mode !== 'mkt' && !hasW(e) && nOf(e) != null ? '<p class="evt-s">물가선 값은 시세를 다시 받으면 나와요. 지금은 시장 뺀 선으로 보여 드려요.</p>' : '';
 function over(e){   /* 한 이벤트의 1차 종목들이 선 위·아래 어디에 있나 */
  const A = e.tiers[0].map(z => ({z, v: lastOf(e, z.c)})).filter(a => a.v != null).sort((a, b) => b.v - a.v), mx = Math.max(8, ...A.map(a => Math.abs(a.v))), w = 340 / A.length; if (!A.length) return '';
  return '<svg class="evt-l" viewBox="0 0 340 226" role="img" aria-label="' + A.map(a => E(a.z.n) + ' ' + above(a.v) + ' ' + lv(e, a.v)).join(', ') + '">' + A.map((a, j) => { const x = w * (j + .5), c = sideC(a.v), y = 105 - a.v / mx * 68, n = a.z.n, L = n.length > 5 ? [n.slice(0, 4), n.length > 9 ? n.slice(4, 8) + '…' : n.slice(4)] : [n], X = x.toFixed(1); return '<rect class="' + c + '" x="' + (x - 15).toFixed(1) + '" width="30" rx="5" y="' + Math.min(105, y).toFixed(1) + '" height="' + Math.max(2, Math.abs(y - 105)).toFixed(1) + '"/><text class="b ' + c + '" text-anchor="middle" x="' + X + '" y="' + (a.v > 0 ? y - 6 : y + 15).toFixed(1) + '">' + lv(e, a.v) + '</text>' + L.map((t, q) => '<text class="i" text-anchor="middle" x="' + X + '" y="' + (204 + q * 15) + '">' + E(t) + '</text>').join(''); }).join('') + '<line class="ln" x1="0" x2="340" y1="105" y2="105"/></svg>';
 }
 function line(e, c){   /* 날마다의 실제 값. 아직 오지 않은 날은 빗금으로 비워 둔다 */
  const po = post(e, c); if (!po || !po.length) return '';
  const pr = ((M(e) ? (c ? e.px.w.v[c] : null) : preOf(e, c)) || []).slice(-40), q = pr.length, y = pr.concat(po), n = y.length, T = q + Math.max(20, po.length), hi = Math.max(6, ...y) * 1.12, lo = Math.min(-6, ...y) * 1.12, X = i => 6 + (i + 1) * (328 / (T + 1)), Y = v => 14 + (hi - v) / (hi - lo) * 190, P = y.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)), z = Y(0).toFixed(1), x0 = X(q - 1), now = X(n - 1), v = y[n - 1], J = jd(e), jx = X(q + J - 1), id = 'evl' + (++gid), D0 = [x0.toFixed(1) + ',' + z].concat(P.slice(q)), area = 'M' + D0.join('L') + 'L' + now.toFixed(1) + ',' + z + 'Z';
  const half = (k, y0, h) => '<clipPath id="' + id + k + '"><rect y="' + y0 + '" width="340" height="' + h + '"/></clipPath>', two = f => f('u', 'up') + f('d', 'dn');
  return '<svg class="evt-l" viewBox="0 0 340 246" role="img" aria-label="이벤트 뒤 ' + po.length + '거래일째 ' + above(v) + ' ' + lv(e, v) + '"><defs>' + half('u', 0, z) + half('d', z, 300) + '<pattern id="' + id + 'h" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line y2="7" class="ht"/></pattern></defs>'
   + (n < T ? '<rect x="' + now.toFixed(1) + '" y="14" width="' + (X(T - 1) - now).toFixed(1) + '" height="190" fill="url(#' + id + 'h)"/>' : '') + two((k, c) => '<path class="ar ' + c + '" d="' + area + '" clip-path="url(#' + id + k + ')"/>') + (q > 1 ? '<polyline class="pr" points="' + P.slice(0, q).join(' ') + '"/>' : '') + '<line class="ln" x1="0" x2="340" y1="' + z + '" y2="' + z + '"/>' + two((k, c) => '<polyline class="po ' + c + '" points="' + D0.join(' ') + '" clip-path="url(#' + id + k + ')"/>')
   + '<line class="ds" x1="' + x0.toFixed(1) + '" x2="' + x0.toFixed(1) + '" y1="14" y2="214"/><line class="ds" x1="' + jx.toFixed(1) + '" x2="' + jx.toFixed(1) + '" y1="14" y2="214"/><circle class="' + sideC(v) + '" cx="' + now.toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="4.5"/><text class="b i" x="' + (q > 1 ? 4 : 336) + '"' + (q > 1 ? '' : ' text-anchor="end"') + ' y="' + (z - 6) + '">' + (M(e) ? '물가선' : '시장 뺀 선') + '</text>'
   + (q > 1 ? '<text x="4" y="228">' + q + '일 전</text>' : '') + '<text text-anchor="' + (q > 1 ? 'end' : 'start') + '" x="' + (q > 1 ? x0 + 4 : 4).toFixed(1) + '" y="228">이벤트</text><text class="b" text-anchor="' + (jx > 280 ? 'end' : 'middle') + '" x="' + (jx > 280 ? jx + 6 : jx + 14).toFixed(1) + '" y="242">채점 ' + jdN(J) + '</text><text text-anchor="end" x="336" y="228">' + (T - q) + '일째</text></svg>';
 }
 const days = (e, c) => { const L = post(e, c); if (!L || !L.length) return ''; return '<h4>' + L.length + '거래일 중 ' + L.filter(v => v > 0).length + '일이 선 위</h4><div class="evt-dd">' + L.map((v, i) => '<i class="' + sideC(v) + '" title="' + (i + 1) + '일째 ' + lv(e, v) + '">' + (v > 0 ? '▲' : '▼') + '</i>').join('') + '</div>'; };
 const pickS = s => s === 'u' ? '<b class="up">▲ 위</b>' : '<b class="dn">▼ 아래</b>';
 /* 위냐 아래냐 고르기 (잠그기 전), 잠근 뒤에는 고른 쪽과 결과 */
 function sideBox(e){
  const J = jd(e), L = hasW(e) ? e.px.w.L : [], r = L[J - 1];
  if (!e.lk) return '<div class="evt-sd"><p><b>1차 평균은 ' + jdN(J) + ' 종가에 물가선 위일까요, 아래일까요?</b></p><div>' + [['u', '▲ 위'], ['d', '▼ 아래']].map(([k, t]) => '<button type="button" class="' + k + '" data-k="side" data-v="' + e.id + ':' + k + '" aria-pressed="' + (e.side === k) + '"' + (busy ? ' disabled' : '') + '>' + t + '</button>').join('') + '</div></div>';
  return '<div class="evt-w evt-b"><span class="evt-s">내 예측</span><span class="r">' + (e.side ? pickS(e.side) : '고르지 않음') + '</span></div><div class="evt-w evt-b"><span class="evt-s">1차 평균, ' + jdN(J) + ' 채점</span><span class="r">' + (r == null ? '아직' : pickS(r > 0 ? 'u' : 'd') + ' ' + (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toFixed(1) + '%' + (e.side ? (r > 0) === (e.side === 'u') ? ' · 맞음' : ' · 틀림' : '')) + '</span></div>';
 }
 /* PER 선: 값에 기대가 얼마나 얹혔나. 회사 기준의 「넘은 선」 수에도, 위·아래 채점에도 넣지 않는다. 시험 86: 흑자 회사 전체에서는 통과, 세 선을 다 넘은 회사 안에서는 불합격. 시험 87: 미국에서는 불합격 */
 const perX = c => (D.roe && D.roe.s[c] && D.roe.s[c].per) || {why: 'na'}, bae = v => v >= 1000 ? '1000배↑' : v.toFixed(v < 100 ? 1 : 0) + '배', chgT = v => Math.abs(v) + '% ' + (v > 0 ? '늘어서' : '줄어서');
 const WHY = {loss: '적자라 잴 수 없음', sh: '주식 수가 크게 바뀜', px: '시세 기다리는 중', na: '자료 없음'};
 const perT = c => { const p = perX(c); return '<span class="evt-ro no">PER ' + (p.v ? bae(p.v) + ' · 선 ' + (p.v > D.roe.line ? '위' : '아래') : WHY[p.why]) + '</span>'; };
 function perOver(e){   /* 막대 길이는 선의 몇 배인가 (두 배와 절반이 같은 길이) */
  const l = D.roe.line, A = e.tiers[0].map(z => ({z, p: perX(z.c)})).sort((a, b) => (b.p.v || 0) - (a.p.v || 0)), h = v => Math.log(v / l), mx = Math.max(Math.log(3), ...A.filter(a => a.p.v).map(a => Math.abs(h(a.p.v)))), w = 340 / A.length;
  return '<svg class="evt-l evt-pe" viewBox="0 0 340 226" role="img" aria-label="' + A.map(a => E(a.z.n) + ' ' + (a.p.v ? 'PER ' + bae(a.p.v) + (a.p.v > l ? ' 선 위' : ' 선 아래') : WHY[a.p.why])).join(', ') + '">' + A.map((a, j) => { const x = w * (j + .5), X = x.toFixed(1), n = a.z.n, L = n.length > 5 ? [n.slice(0, 4), n.length > 9 ? n.slice(4, 8) + '…' : n.slice(4)] : [n], up = a.p.v > l, y = a.p.v ? 105 - h(a.p.v) / mx * 68 : 105, c = up ? 'hi' : 'lo';
    return (a.p.v ? '<rect class="' + c + '" x="' + (x - 15).toFixed(1) + '" width="30" rx="5" y="' + Math.min(105, y).toFixed(1) + '" height="' + Math.max(2, Math.abs(y - 105)).toFixed(1) + '"/><text class="b i" text-anchor="middle" x="' + X + '" y="' + (up ? y - 6 : y + 15).toFixed(1) + '">' + bae(a.p.v) + '</text>' : '<text text-anchor="middle" x="' + X + '" y="124">잴 수</text><text text-anchor="middle" x="' + X + '" y="139">없음</text>') + L.map((t, q) => '<text class="i" text-anchor="middle" x="' + X + '" y="' + (204 + q * 15) + '">' + E(t) + '</text>').join(''); }).join('') + '<line class="ln" x1="0" x2="340" y1="105" y2="105"/></svg>';
 }
 function perCard(c){
  if (!D.roe) return ''; const p = perX(c), l = D.roe.line, h = '<div class="evt-c"><h4>주가에 기대가 얼마나 얹혔나</h4><p class="evt-s"><b>기대를 재는 선 · PER선</b></p>', end = '<p class="evt-s">선은 국채 10년 금리 ' + D.roe.b.r + '%를 뒤집은 ' + l + '배예요. 회사가 버티는지를 보는 세 선과 묻는 것이 달라서 넘은 선의 수에 넣지 않아요.</p><p class="evt-s">과거 흑자 회사에서는 선 위 38%, 아래 15%가 도태됐고, 적자 회사는 55%였어요(2023→26년, 회사 전체 이익으로 셈). 하지만 <b>세 선을 다 넘은 회사끼리는 이 선이 뚜렷이 가르지 못했어요.</b> 한국의 2020~2026년에서 본 것이고, 미국에서는 같지 않았어요. 값에 얹힌 기대를 읽는 데만 써요.</p></div>';
  if (!p.v) return h + '<p>' + (p.why === 'loss' ? '지난해 적자라 PER을 잴 수 없어요.' : p.why === 'sh' ? '주식 수가 ' + D.roe.y + '년 말보다 ' + chgT(p.chg) + ' 지난해 이익으로는 PER을 잴 수 없어요. 합병이나 증자, 감자가 있었는지 확인해 보세요.' : p.why === 'px' ? '시세를 받으면 나와요.' : 'PER을 셀 자료가 없어요.') + '</p>' + end;
  const lo = Math.log(5), hi = Math.log(200), X = v => 10 + (Math.min(hi, Math.max(lo, Math.log(v))) - lo) / (hi - lo) * 320, x = X(p.v), k = X(l), y = 100 / p.v, g = Math.abs(y - D.roe.b.r);
  return h + '<div class="evt-b"><b class="big">' + bae(p.v) + '</b><b>선 ' + (p.v > l ? '위' : '아래') + '</b></div><svg class="evt-l evt-pe" viewBox="0 0 340 74" role="img" aria-label="PER ' + bae(p.v) + ', 선 ' + l + '배"><line class="tr" x1="10" x2="330" y1="34" y2="34"/><line class="sp ' + (p.v > l ? 'hi' : 'lo') + '" x1="' + k.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="34" y2="34"/><line class="ln" x1="' + k.toFixed(1) + '" x2="' + k.toFixed(1) + '" y1="16" y2="52"/><circle class="' + (p.v > l ? 'hi' : 'lo') + '" cx="' + x.toFixed(1) + '" cy="34" r="8"/><text class="b i" text-anchor="middle" x="' + k.toFixed(1) + '" y="11">' + l + '배</text><text x="4" y="70">5배</text><text text-anchor="end" x="336" y="70">200배</text></svg>'
   + '<p>지금 이익은 주가의 1년 ' + y.toFixed(1) + '%예요. 국채보다 ' + g.toFixed(1) + '%p ' + (y < D.roe.b.r ? '적어요. 앞으로 이익이 늘 거라는 기대가 값에 얹혀 있다는 뜻이에요.' : '많아요. 싼 값일 수도, 이익이 줄 거라고 시장이 미리 본 것일 수도 있어요.') + '</p><p class="evt-s">' + md(p.d) + ' 종가를 ' + D.roe.y + '년 한 주당 이익으로 나눴어요. 한 해만 크게 벌거나 못 벌었으면 흔들려요.</p>' + end;
 }
 /* 회사 기준: ROE가 국채 10년 금리 위냐 아래냐. 주가 선이나 위·아래 채점과 섞지 않는다 */
 const roeV = x => x.r == null ? '자본잠식' : (x.r < 0 ? '−' : '') + Math.abs(x.r).toFixed(1) + '%', roeUp = x => x.d != null && x.d >= 0, p1 = v => (v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%';
 const okLoss = x => x.loss == null ? null : !x.loss.length, okOm = x => x.om == null || x.md == null ? null : x.om >= x.md, mark = v => v == null ? '자료 없음' : v ? '○' : '✕';
 const roeT = c => { const x = D.roe && D.roe.s[c]; if (!x) return '<span class="evt-ro no">재무 자료 없음</span>'; const u = roeUp(x); return (x.has ? '<span class="evt-ro' + (u ? ' ok' : '') + '">ROE ' + roeV(x) + ' · 금리 ' + (u ? '위' : '아래') + '</span>' : '<span class="evt-ro no">ROE 자료 없음</span>') + '<span class="evt-ro no">3년 흑자 ' + mark(okLoss(x)) + ' · 업종 이익률 ' + mark(okOm(x)) + '</span>' + perT(c); };
 function roeCard(c){
  const Q = D.roe, x = Q && Q.s[c]; if (!Q) return ''; const h = '<div class="evt-c"><h4>회사는 버틸 힘이 있나</h4>'; if (!x) return h + '<p class="evt-s">이 회사의 ' + Q.y + '년 재무 자료가 없어요. 새로 상장했거나 아직 모으지 못한 곳이에요.</p></div>';
  const N = ['−20 아래', '−20부터', '−10부터', '0부터', '5부터', '10부터'], g = Math.abs(x.d), st = (ok, t) => '<b class="evt-ro' + (ok == null ? ' no' : ok ? ' ok' : '') + '">' + (ok == null ? '자료 없음' : t) + '</b>';
  const two = (nm, ok, t, txt, r) => '<div class="evt-w"><div class="evt-b"><b>' + nm + '</b>' + st(ok, t) + '</div>' + (ok == null ? '' : '<p class="evt-s">' + txt + '</p>') + '<p class="evt-s">도태된 비율은 못 넘은 회사 ' + r[0] + '%, 넘은 회사 ' + r[1] + '%였어요.</p></div>';
  return h + (x.per && Math.abs(x.per.chg || 0) > 30 ? '<p class="evt-wn">주식 수가 ' + Q.y + '년 말보다 ' + chgT(x.per.chg) + ' 지금과 다른 회사일 수 있어요. 합병했다면 아래 값은 합병 전의 것이에요.</p>' : '') + '<p class="evt-s"><b>으뜸 기준 · 국채선</b></p>' + (x.has ? '<div class="evt-b"><span><b class="big">' + roeV(x) + '</b><br><span class="evt-s">ROE (자기 돈으로 1년에 번 비율)</span></span><span class="evt-s r">' + st(roeUp(x), '국채 금리 ' + (roeUp(x) ? '위' : '아래')) + '<br>국채 10년 ' + Q.b.r + '%</span></div>'
   + '<p>' + (x.d == null ? '빚이 가진 것보다 많아 자기 돈이 남아 있지 않아요.' : g < 1 ? '선에 거의 걸쳐 있어요. 차이가 ' + g.toFixed(1) + '%p뿐이라 다음 해에 바뀔 수 있어요.' : '나라에 빌려주고 받는 이자보다 ' + g.toFixed(1) + '%p ' + (x.d > 0 ? '더' : '덜') + ' 벌었어요.') + '</p>'
   + '<h4>같은 칸에 있던 회사 가운데 도태된 비율</h4><div class="evt-rs" role="img" aria-label="' + N.map((t, i) => t + '%p ' + Q.fail[i][0] + '%' + (i === x.k ? ' (이 회사)' : '')).join(', ') + '">' + N.map((t, i) => '<div class="' + (i === x.k ? 'me ' : '') + (i > 2 ? 'ok' : '') + '"><b>' + Q.fail[i][0] + '%</b><i style="height:' + Q.fail[i][0] + 'px"></i><small>' + t + '</small></div>').join('') + '</div><p class="evt-s">가운데 굵은 선이 국채 금리이고, 칸은 거기서 떨어진 거리(%p)예요. 이 칸은 2020→23년에는 ' + Q.fail[x.k][1] + '%였어요.</p>' : '<p class="evt-s">ROE를 셀 자료가 없어요.</p>')
   + '<h4>함께 보는 두 선</h4>'
   + two('3년 동안 영업적자 없음', okLoss(x), okLoss(x) ? '○ 넘음' : '✕ 못 넘음', okLoss(x) ? (Q.y - 2) + '년부터 ' + Q.y + '년까지 모두 영업흑자예요.' : (x.loss || []).join('년, ') + '년에 영업적자였어요. 경기를 타는 회사도 한 해 적자면 못 넘어요.', Q.two.loss)
   + two('영업이익률이 업종 가운데 이상', okOm(x), okOm(x) ? '○ 넘음' : '✕ 못 넘음', okOm(x) == null ? '' : '이 회사 ' + p1(x.om) + ', ' + E(x.sec) + ' 가운데 값 ' + p1(x.md) + (Math.abs(x.om - x.md) < .5 ? '. 거의 같아서 쉽게 바뀔 수 있어요.' : '예요.') + (x.sn < 10 ? ' 견줄 회사가 ' + x.sn + '곳뿐이라 흔들리기 쉬워요.' : ''), Q.two.om)
   + (() => { const A = [x.has ? roeUp(x) : null, okLoss(x), okOm(x)], n = A.filter(Boolean).length; return A.includes(null) || x.u ? '' : '<div class="evt-w evt-b"><b>세 선 가운데 ' + n + '개 넘음</b><span class="evt-s r">이런 회사의 도태율<br>' + Q.sum[n][0] + '% (2020→23년 ' + Q.sum[n][1] + '%)</span></div>'; })()
   + '<p class="evt-s">도태는 3년 안에 부실로 상장폐지됐거나 3년 뒤 영업적자인 것이에요(2023→26년). 세 선은 모두 이익을 재서 서로 닮았고, 넘은 수로 센 값은 선을 정한 뒤에 센 것이에요.' + (x.u ? ' 이 회사는 금융·부동산 회사이거나 매출이 100억 원보다 적거나 해서 이 비율을 셀 때 들어가지 않은 종류예요.' : '') + '</p><p class="evt-s">' + Q.y + '년 사업보고서와 ' + md(Q.b.d) + ' 국채 금리로 쟀어요. <b>이벤트 뒤 주가를 맞히는 선이 아니라서</b> 위·아래 채점에는 넣지 않아요. 과거 이벤트의 1차 414건에서 20일째에 물가선 위였던 비율은 ROE가 금리 위인 회사 49%, 아래인 회사 53%로 뚜렷한 차이가 없었어요.</p></div>';
 }
 /* 1. 종목: 이벤트마다 1차 종목이 선 위냐 아래냐 */
 function pgMain(){
  const L = D.ev.filter(live).sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 8);
  return '<h3 class="evt-h">위냐, 아래냐</h3>' + (L.length ? (D.roe ? '<details class="evt-c evt-old evt-two"><summary>선 읽는 법 (국채선이 으뜸)</summary><p><b>으뜸 기준 · 국채선</b><br>회사의 ROE가 국채 10년 금리(' + D.roe.b.r + '%)를 넘나. 종목 이름 아래 첫 줄이에요.</p><p><b>함께 보는 두 선</b><br>3년 동안 영업적자가 없었나, 영업이익률이 같은 업종의 가운데 이상인가. ○는 넘음, ✕는 못 넘음이에요.</p><p><b>보조선 · 물가선</b><br>이벤트 뒤 주가가 물가만큼 올랐나. 막대그래프의 곧은 선이에요.</p><p><b>기대를 재는 선 · PER선</b><br>주가에 기대가 얼마나 얹혔나. 국채 금리를 뒤집은 PER ' + D.roe.line + '배예요.</p></details>' : '') + seg(!!D.roe) + (D.upto ? '<p class="evt-s">' + md(D.upto) + ' 종가까지의 실제 값이에요.</p>' : '') : '<p class="evt-s">지켜보는 이벤트가 없어요. 「이벤트」에서 뉴스를 고르거나 들은 소식을 적어 보세요.</p>')
   + L.map(e => { const n = nOf(e); return '<div class="evt-c evt-card"><h4>' + E(e.t) + '</h4><p class="evt-s">' + md(e.d) + (n == null ? ' 시작' : ' 뒤 ' + (n + 1) + '거래일째') + ' · ' + E(ty(e).nm) + (e.side ? ' · 내 예측 ' + pickS(e.side) : '') + '</p>' + (n == null ? '<svg class="evt-l" viewBox="0 0 340 60" role="img" aria-label="아직 시작 전"><line class="ln" x1="0" x2="340" y1="30" y2="30"/><text x="4" y="22" class="b i">물가선</text></svg><p class="evt-s">시세가 나오면 여기에 위인지 아래인지 보여요.</p>' : mode === 'per' && D.roe ? perOver(e) : over(e) + need(e)) + '<div class="evt-gr">' + e.tiers[0].map(x => '<button type="button" class="btn" data-k="ev" data-v="' + e.id + '" data-c="' + x.c + '"><b>' + E(x.n) + ' ›</b>' + roeT(x.c) + '</button>').join('') + '</div></div>'; }).join('');
 }
 const evRow = (e, c) => { const s = c && e.px && e.px.s && e.px.s[c], v = c ? (s && s.length > 20 ? s[20] : xOf(e, c)) : e.res ? e.res.q20 : tOf(e, 0), i = c ? e.tiers.findIndex(T => T.some(x => x.c === c)) : 0; return '<button type="button" class="evt-w evt-b" data-k="ev" data-v="' + e.id + '" data-c="' + E(c || '') + '"><span><span class="evt-s">' + e.d.replace(/-/g, '.') + ' · ' + (c ? (i + 1) + '차' : E(ty(e).nm)) + '</span><br><b>' + E(e.t) + '</b><br>' + dayTag(e) + '</span><b class="v ' + cls(v) + '">' + (v == null ? '' : pp(v) + ' ') + '›</b></button>'; };
 /* 한 종목에 있었던 이벤트. skip = 지금 보고 있는 이벤트 */
 function stockEvs(c, skip){
  const evs = D.ev.filter(e => e.id !== skip && e.tiers.flat().some(x => x.c === c)).sort((a, b) => a.d < b.d ? 1 : -1), past = D.past.filter(p => p.s.some(s => s[0] === c)).sort((a, b) => a.d < b.d ? 1 : -1);
  const fin = past.map(p => p.s.find(s => s[0] === c)[2]).concat(D.ev.filter(e => e.res && !e.back && e.px && e.px.s && e.px.s[c] && e.px.s[c].length > 20).map(e => e.px.s[c][20])), up = fin.filter(v => v >= 5).length;
  return '<div class="evt-c"><h4>' + E(nameOf(c)) + '에 있었던 ' + (skip ? '다른 ' : '') + '이벤트</h4><p class="evt-s">20일 뒤 코스피보다 얼마나 앞섰나' + (fin.length ? '. 끝난 ' + fin.length + '건 중 ' + up + '건이 5%p 넘게 앞섰어요' : '') + '</p>' + evs.map(e => evRow(e, c)).join('')
   + past.map(p => { const v = p.s.find(s => s[0] === c)[2]; return '<div class="evt-w evt-b"><span><span class="evt-s">' + p.d.replace(/-/g, '.') + ' · 1차</span><br><b>' + E(p.t) + '</b><br>' + tag(E(D.types[p.ty].nm)) + '</span><b class="v ' + cls(v) + '">' + pp(v) + '</b></div>'; }).join('') + (evs.length + past.length ? '' : '<p class="evt-w">기록해 둔 다른 이벤트가 없어요.</p>') + '</div>';
 }
 const pgStock = () => back() + '<h3 class="evt-h">' + E(nameOf(code)) + ' <small>' + code + '</small></h3>' + roeCard(code) + perCard(code) + stockEvs(code, '');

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
   + W.map(e => '<div class="evt-c"><h4>' + E(e.t) + '</h4>' + [['종류', E(ty(e).nm) + ', ' + (e.si === 'I' ? '임펄스' : '스텝')], ['첫날', md(e.d)], ['1차', e.tiers[0].map(x => E(x.n)).join(', ')], ['오를 확률', e.p + '% <small>(' + e.m + '건 중 ' + e.k + '건)</small>'], ['틀린 것으로 보는 때', '20일 뒤 +5%p에 못 미침']].map(([a, b]) => '<div class="evt-w evt-b"><span class="evt-s nw">' + a + '</span><b class="r">' + b + '</b></div>').join('') + (e.miss && e.miss.length ? '<p class="evt-s">상장사 목록에서 못 찾아 뺀 이름: ' + E(e.miss.join(', ')) + '</p>' : '') + sideBox(e) + '<div class="stk-btns">' + btn('ev', e.id, '내용과 1·2·3차 보기') + '</div>' + lockBox(e) + '</div>').join('')
   + (L.length ? '<div class="evt-c"><h4>적어 둔 이벤트</h4>' + L.map(e => evRow(e)).join('') + '</div>' : '');
 }
 function pgEv(){
  const e = D.ev.find(x => x.id === eid); if (!e){ eid = ''; return pgList(); }
  const T = ty(e), SUB = ['이벤트에 바로 닿는 곳', '1차에 부품·장비를 대는 곳', '2차에 재료를 대는 곳. 근거가 약해 참고만'], n = nOf(e);
  return back() + '<h3 class="evt-h">' + E(e.t) + '</h3>' + (code ? '<p class="evt-s">' + E(nameOf(code)) + (e.tiers.flat().some(x => x.c === code) ? '를 고른 이벤트예요'.replace('를', josa(nameOf(code))) : '') + '</p>' : '') + '<p class="evt-tg">' + tag(E(T.nm)) + tag(e.si === 'I' ? '임펄스' : '스텝') + dayTag(e) + guess(T) + (e.rk ? tag('뉴스 ' + e.rk + '순위') : '') + (e.rep ? tag('되풀이된 소식', 'o') : '') + (e.back ? tag('뒤늦게 적음, 성적에 안 셈', 'g') : '') + '</p>'
   + '<div class="evt-c"><h4>어떤 이벤트인가</h4>' + [['첫날', e.d.replace(/-/g, '.')], ['보통 흔들린 기간', lifeT(T), 1], ['채점일', e.jd ? jdT(e.jd) + (e.px && e.px.qh != null ? ': ' + pp(e.px.qh) : '') : ''], ['왜 움직이나', e.why], ['틀리는 때', e.wrong]].filter(x => x[1]).map(([a, b, h]) => '<div class="evt-w"><span class="evt-s">' + a + '</span><br>' + (h ? b : E(b)) + '</div>').join('') + (e.src && e.src.length ? '<div class="evt-w"><span class="evt-s">AI가 읽은 글</span>' + e.src.map(s => '<br>' + (s.u ? '<a href="' + E(s.u) + '" target="_blank" rel="noopener">' + E(s.t || s.u) + '</a>' : E(s.t))).join('') + '</div>' : '') + '</div>'
   + (n == null ? '<div class="evt-c">' + sideBox(e) + (e.lk ? '' : '<p class="evt-s">고른 뒤 아래에서 잠가 주세요. 안 잠가도 때가 되면 저절로 잠겨요.</p>') + '</div>' : (cd => { const v = lastOf(e, cd); return seg() + '<div class="evt-c"><div class="evt-b"><h4>' + (cd ? E(nameOf(cd)) : '1차 평균') + '</h4>' + (v == null ? '' : '<b class="evt-ab ' + sideC(v) + '">' + (v > 0 ? '▲ ' : '▼ ') + above(v) + '</b>') + '</div>' + (v == null ? '' : '<p class="evt-s r"><b class="' + sideC(v) + '">' + lv(e, v) + '</b></p>') + line(e, cd) + need(e) + '<p class="evt-s">색이 있는 선은 이벤트 뒤의 실제 값이고, 빗금은 아직 오지 않은 날이에요.</p>' + days(e, cd) + sideBox(e) + '</div>'; })(e.tiers[0].some(x => x.c === code) ? code : ''))
   + (code && e.tiers.flat().some(x => x.c === code) ? roeCard(code) + perCard(code) : '')
   + '<details class="evt-c evt-old"><summary>과거 비슷한 이벤트의 범위와 확률</summary><div class="evt-b"><b class="big">' + e.p + '%</b><span class="evt-s r">20일 뒤 코스피를 5%p 넘게 앞설 확률<br>아무 날 ' + D.base + '%</span></div>' + evG(e, '') + preTxt(e, '') + '<p class="evt-s">띠는 비슷한 이벤트 ' + e.m + '건으로 만들었고, 점선은 과거 모양을 이은 것이라 예측이 아니에요.' + (T.chk ? '' : ' 이 종류는 기억에 남은 뉴스로만 세어서 확률이 높게 잡혔을 수 있어요.') + '</p></details>'
   + expect(T)
   + (fork(e) ? '<div class="evt-c"><h4>갈라지는 세 길</h4>' + forks(e, true) + (e.hap ? '<p class="evt-s">' + (e.hap.t ? '「' + E(e.hap.t) + '」 소식이 이어져 ' : '') + NM[e.hap.b] + ' 갈래만 그래프에 남겼어요. 처음 적은 확률과 채점은 그대로예요.</p><div class="stk-btns">' + btn('hap', e.id + ':x', '되돌리기') + '</div>' : '<p class="evt-s">「무슨 일이 일어나면」은 AI의 추측이고, 확률과 모양은 과거 기록이에요. 그래프는 지금 실제 값에 과거 모양의 남은 만큼을 이어 그려서 과거의 20일 값과 달라요.</p>') + '</div>' : '')
   + e.tiers.map((L, i) => { const a = tOf(e, i); return '<div class="evt-c"><div class="evt-b"><h4>' + (i + 1) + '차</h4>' + (n == null ? '' : '<b class="v ' + cls(a) + '">' + pp(a) + '</b>') + '</div><p class="evt-s">' + SUB[i] + '</p>' + (L.length ? L.map(x => { const v = xOf(e, x.c); return '<button type="button" class="evt-w evt-b" data-k="stock" data-v="' + x.c + '"><span><b>' + E(x.n) + '</b> ' + tag(x.ok ? '확인' : '추론', x.ok ? '' : 'g') + '<br><span class="evt-s">' + E(x.w) + (x.bad ? ' · 번호가 「' + E(x.bad) + '」의 것이라 확인이 필요해요' : '') + '</span><br>' + roeT(x.c) + '</span>' + (n == null ? '<b class="v">›</b>' : '<b class="v ' + cls(v) + '">' + pp(v) + '</b>') + '</button>'; }).join('') : '<p class="evt-w">뚜렷한 곳을 찾지 못했어요.</p>') + '</div>'; }).join('')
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
     return '<button type="button" class="evt-c evt-card" data-k="ev" data-v="' + e.id + '"><span class="evt-b"><b class="nm s">' + E(e.t) + '</b><b class="v ' + cls(v) + '">' + pp(v) + '</b></span><span class="evt-s">' + E(ty(e).nm) + ' · 오를 확률 ' + e.p + '%</span>' + (n == null ? '' : line(e, '') + need(e)) + (peakT(e) ? '<span class="evt-s">⛰ ' + peakT(e) + '</span>' : '') + '<span class="evt-tg">' + dayTag(e) + (b ? tag(out || '예상 띠 안', out ? 'o' : '') : '') + (e.hap && live(e) ? tag(NM[e.hap.b] + ' 갈래로 감') : '') + '</span></button>'; }).join('') : '<div class="evt-c"><p>지켜보는 이벤트가 없어요.</p></div>')
   + (D.key ? '<div class="stk-btns">' + btn('tick', '', '🔄 시세 지금 받기', '', '⏳ 받는 중…') + '</div><p class="evt-s">시세는 다음 영업일 오후 1시 뒤에 나와요. 자료: 금융위원회(공공데이터포털)</p>' : '');
 }
 const share = () => D.types.slice().sort((a, b) => b.p - a.p);
 const sideCard = () => { const S = D.side; return '<div class="evt-c"><h4>위·아래를 맞혔나</h4><b class="big">' + (S.n ? S.n + '건 중 ' + S.k + '건' : '아직 없음') + '</b><p class="evt-s">' + (S.n ? '한쪽만 찍었을 때 더 잘 맞는 쪽은 ' + S.base + '건이에요. 이것보다 많아야 실력이에요.' : '예측을 잠그고 채점일이 지나면 세요. 한쪽만 계속 찍었을 때보다 많이 맞아야 실력이에요.') + (S.wait ? ' 기다리는 예측 ' + S.wait + '건.' : '') + '</p><h4>과거에는 얼마나 물가선 위였나</h4>' + D.up.r.map(([d, a, b]) => '<div class="evt-r"><span>' + jdN(d) + '<br><small>아무 날 ' + b + '%</small></span><i class="evt-bar"><i style="width:' + a + '%"></i><u style="left:' + b + '%"></u></i><b>' + a + '%</b></div>').join('') + '<p class="evt-s">이벤트 ' + D.up.n + '건(2020~2026)의 1차 평균이에요. 세로줄은 같은 종목의 아무 날이에요. 첫날 오른 것은 소식이 나온 그날의 반응이라 듣고 나서 살 수 있었던 값은 아니에요.</p></div>'; };
 function pgChk(){
  const F = D.ev.filter(e => e.res).sort((a, b) => a.d < b.d ? 1 : -1);
  return '<h3 class="evt-h">점검</h3>' + sideCard() + '<div class="evt-c"><h4>5%p 넘게 올랐나</h4><div class="evt-2"><div><span class="evt-s">채점한 이벤트</span><b class="big">' + D.done + '<small> / ' + D.goal + '건</small></b></div><div><span class="evt-s">' + (D.done ? '오른 비율' : '이겨야 할 기준') + '</span><b class="big">' + (D.done ? Math.round(D.hit / D.done * 100) : D.base) + '%</b></div></div><p class="evt-s">' + (D.done ? '적어 둔 확률의 평균은 ' + D.exp + '%, 아무 날은 ' + D.base + '%예요. ' : '') + D.goal + '건쯤 모여야 실력인지 운인지 가를 수 있어요.' + (D.drop ? ' 잠근 뒤 지운 예측 ' + D.drop + '건.' : '') + ' 뒤늦게 적은 것은 세지 않아요.</p>'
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
  else if (k === 'mode'){ mode = v; paint(); }
  else if (k === 'side'){ const [id, side] = v.split(':'); run(k, 'side', {id, side}, () => say(side === 'u' ? '▲ 위로 적었어요' : '▼ 아래로 적었어요')); }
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
