/* ORBITAL 종목선별 › 「갈림길」 (v3.332~): 이벤트가 일어나면 주가가 이치대로 움직이는지 본다. 갈림길마다 예측과 실제, 종목마다 구입·마감·현재. 서버는 worker/evtrel.js.
   app.js(종목선별)가 REL.box 로 끼워 넣고, 투자 칸(app.js·pf.js·fut.js)은 REL.tag·REL.line 으로 그 회사에 「○일 뒤 풀림」을 붙인다. */
window.REL = (() => {
 let D = null, at = 0, err = '', loading = false, ed = -1, txt = '', msg = '', N = null, nerr = '', nat = 0, nbusy = false, gi = -1, dt = false; const G = {}; const open = new Set([0]);
 const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
 const now = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), gap = d => Math.round((Date.parse(d) - Date.parse(now())) / 864e5);
 const day = d => +d.slice(5, 7) + '월 ' + +d.slice(8, 10) + '일', left = n => n === 0 ? '오늘' : n === 1 ? '내일' : n + '일 뒤';
 const pc = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%', cls = v => v > 0 ? 'up' : v < 0 ? 'dn' : '';
 const lock = x => x.k === '상장 보호예수';
 const amt = x => (x.fix && x.fix.p) || x.p;
 const much = x => lock(x) ? '묶여 있던 주식이 풀려, 상장된 주식의 ' + E(x.p) + '%를 팔 수 있게 돼요.' : x.y && x.y.s ? '1년 동안 묶여 있던 주식이 풀려, 지금 주식의 ' + E(x.y.s) + '%를 팔 수 있게 돼요. 이미 상장된 주식이라 주식 수는 늘지 않아요.' : '지금 주식의 ' + E(amt(x)) + '%만큼 새 주식이 풀려요.';
 /* 1년 묶였던 증자(이미 상장)와 새로 나오는 주식을 나눠 적는다 */
 const kind = x => lock(x) ? '보호예수 ' + E(x.p) + '%' : x.y && x.y.s ? '1년 묶인 증자 · 지금 주식의 ' + E(x.y.s) + '%' : (x.k === '유상증자' ? '새 증자' : '새 전환 주식') + (x.fix && x.fix.skip ? '' : ' ' + E(amt(x)) + '%');
 const SAY = {더: '비슷한 회사보다 그날 더 내릴 것으로 적어 두었어요.', 비슷: '보통 날과 다르지 않을 것으로 적어 두었어요.', 평균만: '회사 하나로는 알기 어려워 묶음의 평균으로만 봐요.', 모름: '모름으로 적어 두었어요.'};
 const vs = v => v === 0 ? '시장과 똑같이 움직였어요' : '시장보다 ' + Math.abs(v).toFixed(1) + '%p ' + (v < 0 ? '낮았어요' : '높았어요');
 const won = v => v.toLocaleString('ko-KR'), sm = v => v == null ? '' : '<small class="' + cls(v) + '">' + pc(v) + '</small>', wait = t => '<td class="w">' + t + '</td>';
 /* 현재: 지금 가격(N)이 있으면 그것, 없으면 최근 종가. 보는 용도라 구입·마감·그날 실제에는 섞지 않는다 */
 function cur(c){
  const q = D.q[c] || {}, b = q.b, l = N && N.q[c]; if (l && l.h) return {h: 1}; if (l){ const a = b && b.p ? q.a || b.p : 0, r = a ? Math.round((l.p / a - 1) * 1000) / 10 : null; return {p: l.p, r: q.px && (l.p / q.px > 1.75 || l.p / q.px < 0.45) ? null : r}; }
  return !b ? null : b.halt && (!q.v || q.to < D.buy) ? {h: 1} : b.t ? {p: b.p, r: 0} : {p: q.px, r: q.r, no: !q.v};
 }
 const nowTd = z => !z ? wait('기다림') : z.h ? wait('거래정지') : '<td>' + won(z.p) + sm(z.r) + (z.no ? '<small>거래 없음</small>' : '') + '</td>';
 /* 거래정지된 곳은 마지막 종가로 함께 센다: 내린 종목이 멈췄다고 평균이 좋아 보이면 안 된다 */
 const avg = L => { let h = 0; const R = [...new Set(L.map(x => x.c))].map(c => { const z = cur(c), q = D.q[c] || {}; if (z && z.h && q.r != null){ h++; return q.r; } return z && z.r != null ? z.r : null; }).filter(v => v != null); return R.length ? '산 것으로 친 ' + R.length + '곳은 지금 평균 ' + pc(Math.round(R.reduce((a, v) => a + v, 0) / R.length * 10) / 10) + '예요.' + (h ? ' 거래정지 ' + h + '곳은 마지막 종가로 셌어요.' : '') + ' 시장의 움직임과 비용은 빼지 않은 값이에요.' : '산 값은 ' + day(D.buy) + ' 종가가 들어오면 정해져요.'; };
 const ses = (t, d) => t < (d === '2027-01-04' ? '10:00' : '09:00') ? '장 시작 전' : t <= '15:30' ? '정규장' : '애프터마켓';
 const when = () => N ? '「현재」는 ' + day(N.t) + ' ' + N.t.slice(11) + ' ' + ses(N.t.slice(11), N.t.slice(0, 10)) + ' 가격이에요(네이버). 화면을 열어 둔 동안 1분마다 바뀌어요.' : nerr ? '⚠ 지금 가격을 받지 못해서 「현재」는 최근 종가예요.' : '';
 /* 종목을 누르면: 첫날 앞뒤 60거래일. 오비탈 예측·실제는 시장을 뺀 값, 포트폴리오 예측은 비슷한 회사와의 차이. 전날 종가 = 0 */
 const p1 = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%', pp = v => p1(v) + 'p';
 const at60 = (L, d) => { for (let k = 1; k < L.length; k++) if (d <= L[k][0]) return Math.round((L[k - 1][1] + (L[k][1] - L[k - 1][1]) * (d - L[k - 1][0]) / (L[k][0] - L[k - 1][0])) * 10) / 10; return null; };
 function chart(x, i){
  const g = G[i], no = x.fix && x.fix.skip; if (!g) return '<p class="evt-s">그래프를 불러오는 중…</p>'; if (g.err) return '<p class="evt-s">⚠ 그래프를 불러오지 못했어요. 종목을 다시 눌러 주세요.</p>';
  const A = no ? null : g.a, e = no ? null : g.e, y = x.y || {}, Y = y.g == null ? [] : D.word.g[y.g], ix = g.mk || '시장', su = t => '<small class="w">(' + t + ')</small>', pre = g.pre, N1 = g.post.length, v = N1 ? g.post[N1 - 1] : null, a = A ? A.b.map(q => [q[0], q[2]]) : [[-1, 0]], n0 = e ? [[-1, 0]].concat(e.line.map(q => [q[0], q[1]])) : null, b = e ? e.same ? n0 : [[-1, 0]].concat(e.line.map(q => [q[0], q[2]])) : null, T = [0, 20, 60];
  const O = T.map(t => A ? at60([[-1, 0]].concat(a), t) : null), P = T.map(t => e && y.m !== 4 ? at60([[-1, 0]].concat(e.line.map(q => [q[0], q[2]])), t) : null), P0 = T.map(t => n0 ? at60(n0, t) : null), R = T.map(t => t < N1 ? g.post[t] : null), td = (v, n) => '<td' + (v == null ? ' class="w">' + n : '><b class="' + cls(v) + '">' + pp(v) + '</b>') + '</td>', last = R.filter(v => v != null).length - 1;
  const off = v => '<td class="w">' + (v == null ? '–' : Math.abs(v).toFixed(1)) + '</td>', d = L => L.map((v, k) => v == null || R[k] == null ? null : R[k] - v);
  let s = (window.EVT && window.EVT.graph ? window.EVT.graph({band: A && A.b, pre, path: g.post, n: N1 ? N1 - 1 : null, v, vol: g.vol, gap: g.gap, wide: 1, ev: no ? '처음 적은 날' : '풀리는 날', p2: e && e.same ? null : b, p0: n0, b2: e && e.band}) : '')
   + '<p class="rel-lg">' + (A ? '<span><i class="a"></i>오비탈 예측</span>' : '') + (e && !e.same ? '<span><i class="b"></i>포트폴리오 예측</span>' : '') + (e ? '<span><i class="g"></i>보통 날' + (e.same ? '(포트폴리오)' : '') + '</span>' : '') + '<span><i class="c"></i>실제</span><span><i class="d"></i>주황 점: 지금' + (N1 ? '(실제의 마지막 날)' : '') + '</span></p>'
   + '<p class="rel-lg rel-bd">' + (A ? '<span><i class="ba"></i>파란 그물: 오비탈 폭 (과거 ' + A.n.toLocaleString('ko-KR') + '건)</span>' : '') + (e && e.band ? '<span><i class="bb"></i>보라 그물: 포트폴리오 폭 (과거 ' + e.n + '건' + (Y[2] && Y[2] !== e.n ? ', 60일까지는 ' + Y[2] + '건' : '') + (e.n < 30 ? ', 적어서 덜 확실해요' : '') + ')</span>' : '') + '</p>'
   + (A || e ? '<p class="evt-s">그물은 과거 비슷한 회사 열 곳 중 여덟 곳이 든 폭이에요.</p>' : '')
   + (no ? '' : '<table class="rel-t rel-3"><tr><th></th><th>그날</th><th>20일째</th><th>60일째</th></tr><tr><td class="n">오비탈' + su(ix + ' 지수를 뺀 값') + '</td>' + O.map(v => td(v, '없음')).join('') + '</tr>'
    + (y.m === 4 ? '<tr><td class="n">보통 날과 같다고 봄(포트폴리오)' + su('비슷한 회사를 뺀 값') + '</td>' + P0.map(v => td(v, '–')).join('') + '</tr>' : '<tr><td class="n">' + (e ? '풀리는 날(포트폴리오)' : '포트폴리오') + su('비슷한 회사를 뺀 값') + '</td>' + P.map(v => td(v, '모름')).join('') + '</tr>' + (e ? '<tr><td class="n">보통 날' + su('비슷한 회사를 뺀 값') + '</td>' + P0.map(v => td(v, '–')).join('') + '</tr>' : ''))
    + '<tr><td class="n">실제' + su(ix + ' 지수를 뺀 값') + '</td>' + R.map(v => td(v, '아직')).join('') + '</tr>' + (last >= 0 ? '<tr><td class="n">오비탈과 차이</td>' + d(O).map(off).join('') + '</tr>' : '') + '</table>') + '<p class="evt-rd">';
  if (no) s += '이날은 새 주식이 없어 예측을 보이지 않아요.';
  else {
   if (last >= 0) s += ['그날 하루', '20일째', '60일째'][last] + '에 실제는 ' + vs(R[last]) + '.' + (e ? ' 포트폴리오는 비슷한 회사와 견준 값이라 이 「실제」와 바로 견줄 수 없어요.' : '');   /* 잣대가 달라 어느 예측이 가까웠는지 말하지 않는다 */
   else s += A ? '오비탈은 풀리는 날 하루에 시장보다 ' + pp(O[0]) + '로, 60일째에 ' + pp(O[2]) + '로 봐요.' : '비슷한 사례가 모자라 오비탈 예측은 없어요.';
   s += !e ? ' 포트폴리오는 모름이에요.' : ' 포트폴리오는 ' + (y.m === 4 ? '팔지 않기로 한 약속이 있어 보통 날과 같다고 봐요.' : (y.m === 0 ? '보통 날과 거의 같다고 봐요.' : y.m === 1 ? '과거 사례가 ' + e.n + '건뿐이라 아직 모른다고 봐요.' : '보통 날과 차이가 보인다고 봐요' + (y.m === 2 ? ' (근거는 약해요).' : '.')) + ' ' + often(e) + '.') + (y.m === 2 && Math.abs(P[0] - P0[0]) < .3 ? ' 가운데 값은 보통 날과 비슷하지만, 크게 내린 일은 더 잦았어요(' + e.n + '건 가운데 ' + Y[1] + '건).' : '');
  }
  if (x.res && !x.res.no) s += ' 그날 주가는 ' + pc(x.res.r) + ', 시장은 ' + pc(x.res.ir) + '여서 실제는 ' + pc(x.res.x) + 'p예요.' + (x.res.v == null ? '' : ' 구입 값에서 마감까지는 ' + pc(x.res.v) + '예요.');
  return s + '</p>' + (x.fix ? '<p class="evt-s"><b>' + (no ? E(x.fix.m) + '</b> ' + E(x.fix.s) + ' 처음 적은 날짜는 ' + day(x.d) + ', 답은 「' + ({더: '더 내린다', 모름: '모름'}[x.a] || '보통 날과 비슷하다') + (x.a === '모름' ? '」이었어요.' : '」였어요.') : '실제로 나온 새 주식은 ' + E(x.fix.p) + '%예요.</b> 처음 적은 ' + E(x.p) + '%는 계획한 양이었어요. 처음 적은 답은 「더 내린다」예요. 오비탈 예측은 양을 쓰지 않아 그대로예요.') + ' 공시 원문으로 확인했어요.</p>' : '') + '<p class="evt-s">' + (no ? '검은 선은 ' + ix + ' 지수를 뺀 실제 값이에요.' : '<b>오를지 내릴지를 맞힌 규칙은 아직 없어요.</b>') + (e && e.w ? ' 포트폴리오 값은 근거가 약해요.' : '') + (x.a === '더' && e && e.same ? ' 먼저 적은 답은 「더 내린다」인데, 둘 다 그대로 두었어요.' : '') + (N1 ? '' : no ? ' ' : ' 아직 풀리지 않아서 ' + (g.to ? day(g.to) + ' 종가를' : '지금 종가를') + ' 0으로 놓았어요.') + '</p>'
   + (no ? '' : '<details' + (dt ? ' open' : '') + '><summary>그래프 읽는 법 ▾</summary>' + (A ? '<p class="evt-s">파란 그물은 과거 ' + (g.g[0] === 'm' ? '상장한 지 ' + g.g.slice(1) + '개월 된 회사 ' : (g.g === 'p' ? '유상증자 ' : '전환사채 ')) + A.n.toLocaleString('ko-KR') + '건에서 열 곳 중 여덟 곳이 있던 범위이고, 파란 선은 가운데 값이에요.' + (g.g[0] === 'm' ? ' 그날 실제로 풀린 양은 자료가 없어요.' : g.lend ? ' 전환주식은 자료가 없어서 전환사채를 빌렸어요.' : '') + ' 같은 때 보통 회사도 60일째에 ' + pp(A.o[2]) + '였어요. 포트폴리오 값을 보기 전인 12월 29일 밤에 정했어요.</p>' : '')
   + (e ? '<p class="evt-s">포트폴리오 예측은 과거 ' + e.n + '건(' + E(Y[0] || '') + ')에서 나왔어요. 같은 묶음의 회사는 값이 같아요. 회색 선은 같은 회사들의 보통 날이고, ' + (y.m === 4 ? '보라 그물은 비슷한 회사들의 보통 날에 열 곳 중 여덟 곳이 있던 범위예요.' : '보라 그물은 풀리는 날 뒤에 열 곳 중 여덟 곳이 있던 범위예요(보통 날의 범위가 아니에요).') + ' 크게 내린다는 것은 비슷한 회사보다 3% 넘게 더 내리는 것이에요.</p>' + (Y[3] != null && y.m !== 4 ? '<p class="evt-s">과거 ' + Y[2] + '건의 실제 60일째 가운데 값은 ' + pp(Y[3]) + '였어요(보통 날 ' + pp(P0[2]) + '). ' + (Y[2] < 30 ? '건수가 적어' : '풀린 탓인지 확인되지 않아') + ' 예측에는 넣지 않았어요.</p>' : '') : '')
   + '<p class="evt-s">세 선 모두 풀리는 날 전날 종가가 0이에요.</p></details>');
 }
 function tap(i){
  gi = gi === i ? -1 : i; draw('tr.rel-r[data-g="' + i + '"]:not(.rel-o)'); if (gi < 0 || (G[i] && !G[i].err && Date.now() - G[i].at < 6e5)) return; if (G[i] && G[i].err) delete G[i];
  fetch('/api/evt/r/g?i=' + i, {cache: 'no-store'}).then(r => r.json()).then(o => { if (!o || !o.ok) throw new Error('x'); o.at = Date.now(); G[i] = o; }).catch(() => { if (!G[i]) G[i] = {err: 1}; }).then(() => { if (ed < 0) draw(); });
 }
 /* 점수표와 점검 (포트폴리오). 목록에는 적정가격 한 줄만, 나머지는 종목을 눌렀을 때 */
 /* 매일 저녁 자료(daily)가 있으면 점수표를 그것으로. 없으면 12월 30일에 받은 것 그대로 */
 const Y = c => ((D.daily || {}).c || {})[c], V = c => { const a = ((D.val || {}).c || {})[c], z = Y(c); if (!z) return a; const p = pxOf(c), can = p && z.b != null && z.e > 0, G = z.g || [], hit = p ? G.filter(g => g[2] && (g[0] == null || p > g[0]) && (g[1] == null || p <= g[1])).map(g => g[2]) : [];
  return {d: 1, s: z.s, r: z.r, bz: a && a.bz, w: G.length && p ? hit : z.w ? [z.w] : [], wl: G.length && p, yl: can, ...(z.hi ? {lo: z.lo, hi: z.hi, y: can ? Math.max(0, Math.round((p - z.b) / z.e * 10) / 10) : z.y == null ? null : z.y} : {no: z.no || '받은 값이 없음', ns: /적자/.test(z.no || '') ? '적자' : a && a.ns !== '적자' && a.ns || '셈하지 않음'})}; }, K = c => ((D.chk || {}).c || {})[c];
 const pxOf = c => { const z = cur(c); return z && (z.p || (z.h && (D.q[c] || {}).px)) || 0; }, T = c => { const z = Y(c); return z ? {e: z.e > 0 ? z.e : 0} : ((D.word || {}).c || {})[c] || {}; };
 const fair = c => { const v = V(c), p = pxOf(c), e = T(c).e; if (!v || !v.hi || !p) return ''; const n = q => Math.max(1, Math.round(Math.abs(p / q - 1) * 100)).toLocaleString('ko-KR') + '% '; return (p > v.hi ? '윗선보다 ' + n(v.hi) + '높아요' : p < v.lo ? '아랫선보다 ' + n(v.lo) + '낮아요' : '두 선 사이예요') + (e ? ' · 이익으로는 ' + won(+(p / e).toFixed(1)) + '년치' : ''); };
 /* 적자 회사의 조심: 지금 값으로 배수를 다시 셈. 값이 없으면 그 문장만 뺀다 */
 const loss = c => { const o = T(c), p = pxOf(c), t = o.t; return !t ? '' : !/\{x\}/.test(t) ? t : !p ? t.replace(/ ?지금 값은[^.]*\{x\}배예요\./, '') : t.replace('{x}배예요.', (p / o.b).toFixed(1) + '배예요.' + (p < o.b ? ' 싸 보여도 안전하다는 뜻이 아니에요.' : '')); };
 const short = c => { const v = V(c), f = fair(c), k = K(c); return (v ? '<br><span class="rel-v">적정가격 ' + (v.hi ? (f || won(v.lo) + '~' + won(v.hi) + '원') + (v.bz ? ' (본업은 적자)' : v.s === '약함' ? ' (근거 약함)' : '') : '모름: ' + E(v.ns)) + '</span>' : '') + (k ? '<br><span class="rel-v">' + day(D.chk.d) + ' 예측 있음</span>' : ''); };
 const li = (k, v) => v ? '<span>' + k + '</span><b>' + v + '</b>' : '';
 /* 자료(evtval.js)의 「남은 돈」은 화면에서만 「주당 잔존가(BPS)」로 (12/30 사용자가 정한 말). 원본은 그대로 */
 const bps = t => E(String(t).replace(/(한 주에 )?남은 돈/g, '주당 잔존가(BPS)'));
 /* 무엇으로 셈했는지: 지금 가격이면 그 시각, 못 받았으면 종가의 날짜 */
 const how = (c, on) => on && N && N.q[c] && N.q[c].p ? '현재가로 셈함, ' + day(N.t) + ' ' + N.t.slice(11, 16) : day(on && (D.q[c] || {}).to || D.daily.d) + ' 종가로 셈함';
 /* 매일 자료의 적자 회사: 배수는 글에 없어서 지금 값으로 셈해 붙인다. 근거가 약하면 붙이지 않는다 */
 const times = (v, c) => { const z = Y(c), p = pxOf(c); return v.ns === '적자' && v.s !== '약함' && p && z.b > 0 && !v.w.some(t => /\d배/.test(t)) ? '지금 값은 주당 잔존가(BPS)의 ' + (p / z.b).toFixed(1) + '배예요.' + (p < z.b ? ' 싸 보여도 안전하다는 뜻이 아니에요.' : '') : ''; };
 const tell = (v, c) => { const m = times(v, c), t = v.w.map(bps).join(' · '); return t || m ? t + (t && m ? (/[.!?]$/.test(t) ? ' ' : '. ') : '') + m + ' <span class="w">(' + how(c, v.wl || m) + ')</span>' : ''; };
 const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) + '%';
 /* 움직인 까닭: 앞 거래일의 움직임이라 날짜와 함께만 */
 const moved = z => z && z.md && (z.mt || z.mr != null) ? '<div class="rel-p">' + li(day(z.md) + ' 움직임', z.mr == null ? '' : sg(z.mr) + (z.mx == null ? '' : ' <span class="w">비슷한 회사의 가운데 값 ' + sg(z.mx) + '</span>')) + li(day(z.md) + ' 까닭', z.mt ? E(z.mt) + (z.ms ? '. <span class="w">이 때문에 움직였는지: ' + E(z.ms) + '</span>' : '') + (z.mu ? ' <a href="' + E(z.mu) + '" target="_blank" rel="noopener noreferrer">근거 보기</a>' : '') : '') + '</div>' : '';
 function info(c){
  const k0 = c, v = V(c), k = K(c), f = fair(c); let s = '';
  if (v) s += '<div class="rel-p">' + li('적정가격', v.hi ? won(v.lo) + '~' + won(v.hi) + '원' + (f ? '. 지금은 ' + f : '') : '모름. ' + bps(v.no)) + li('기대 햇수', v.hi ? (v.y == null ? '모름' : v.y + '년' + (v.d ? ' <span class="w">(' + how(c, v.yl) + ')</span>' : '')) + (v.y !== 0 ? '' : ' (' + (v.d ? '셈한 가격이' : '12월 28일 값이') + ' 주당 잔존가(BPS)보다 낮아서예요. 이익이 많다는 뜻이 아니에요)') : '') + li('조심', v.hi ? v.d ? tell(v, c) : (T(k0).w || v.w).map(bps).join(' · ') : v.d ? tell(v, c) : v.ns === '적자' ? E(loss(k0) || '') || v.w.map(bps).join(' · ') : '') + li('근거', v.s === '약함' || v.d && v.r ? E(v.s || '') + (v.r ? (v.s ? '. ' : '') + bps(v.r) : '') : '') + '</div>'
   + (v.hi ? '<p class="evt-s">적정가격은 주당 잔존가(BPS)에 이익 5년치(아랫선)~10년치(윗선)를 더한 값이에요. 앞으로 오를 값이라는 뜻이 아니에요. 기대 햇수는 그때 값이 이익 몇 년치를 미리 쳐준 것인지예요.</p>' : '')
   + '<p class="evt-s">' + (v.d ? '자료는 ' + day(D.daily.d) + ' 종가까지예요. 조심표시가 없거나 약해도 안전하다는 뜻이 아니에요.' : v.hi ? '기대 햇수와 조심은 ' + day(D.val.px) + ' 종가로 셈해서 지금과 다를 수 있어요. 조심표시가 약해도 안전하다는 뜻이 아니에요.' : v.ns === '적자' ? '9월 말까지 공시된 숫자로 셈했어요.' : '이 회사는 셈하지 않았어요.') + (v.ns && v.ns !== '적자' ? '' : ' 주당 잔존가(BPS)는 회사가 가진 것에서 빚을 뺀 값을 주식 수로 나눈 것이에요.') + '</p>';
  const dz = Y(c), dup = dz && dz.md && dz.mt && dz.md === D.chk.at; s += moved(dz);
  if (k){
   const N3 = ['더 오름', '비슷', '더 내림'], o = [0, 1, 2].sort((a, b) => k.g[b] - k.g[a]), gp = k.g[o[0]] - k.g[o[1]], hm = String(k.gt).slice(11, 16), C = D.chk;
   s += '<div class="rel-p">' + (dup ? '' : li(day(C.at) + ' 까닭', E(k.t) + '. <span class="w">이 때문에 움직였는지: ' + E(k.s) + '</span>' + (/^https:\/\//.test(k.u || '') ? ' <a href="' + E(k.u) + '" target="_blank" rel="noopener noreferrer">근거 보기</a>' : ''))) + li(day(C.d) + ' 예측', N3.map((n, i) => n + ' ' + k.g[i] + '%').join(' · ')) + '</div>'
    + '<p class="evt-s">' + (gp < 10 ? '「' + N3[o[0]] + '」을 가장 크게 보았지만 둘째인 「' + N3[o[1]] + '」과 ' + gp + '%p 차이뿐이라, 방향을 안다는 뜻이 아니에요.' : '「' + N3[o[0]] + '」을 가장 크게 보았어요. 다른 결과가 나오면 틀린 것이에요.') + ' 풀리는 날 예측과는 다른 것이에요.</p>'
    + '<details data-k="1"><summary>이 예측을 재는 법 ▾</summary><p class="evt-s">' + E(C.v) + '이에요. 포트폴리오가 ' + day(String(k.gt).slice(0, 10)) + ' ' + E(hm) + '에 정했고 고치지 않아요.</p></details>';
  }
  return s;
 }
 /* 포트폴리오의 한 줄: 보통 날과 이날, 비슷한 회사보다 3% 넘게 더 내린 비율 */
 const often = e => '크게 내린 일: 보통 날 100번 중 ' + Math.round(e.a) + '번 → 이날 ' + Math.round(e.b) + '번';
 const said = x => { const e = x.e, m = x.y ? x.y.m : null, w = (D.word || {m: []}).m[m]; if (x.fix && x.fix.l) return x.fix.l; if (!e) return '포트폴리오 예측 모름'; const u = e.u ? ' · 확정 전(계획 물량)' : '';
  return (m === 4 ? '보통 날과 같다고 봄 (크게 내린 일: 100번 중 ' + Math.round(e.a) + '번)' : m != null ? often(e) + (m === 3 ? '' : ' (' + (m === 2 ? '근거 약함' : w) + ')') : e.t.replace(' · 계획 물량', '')) + u; };
 const say = x => '<tr class="rel-r rel-o" data-g="' + D.rows.indexOf(x) + '"><td colspan="5">' + E(said(x)) + short(x.c) + '</td></tr>';
 function row(x){
  const q = D.q[x.c] || {}, b = q.b, r = x.res, has = b && b.p;
  const i = D.rows.indexOf(x), on = gi === i; return '<tr class="rel-r" data-g="' + i + '"><td class="n"><button type="button" aria-expanded="' + on + '">' + E(x.n) + '</button>' + (x.ref ? ' <span class="evt-t">참고</span>' : '') + '<small>' + kind(x) + '</small></td>'
   + (has ? '<td>' + won(b.p) + (b.t ? '<small class="w">' + (b.h ? E(b.h) + ' 값' : '임시') + '</small>' : b.k ? '<small>키움 ' + won(b.k) + '</small>' : '') + '</td>' : wait(!b ? '기다림' : b.halt ? '거래정지' : '거래 없음'))
   + (!r ? wait(day(x.d) + (x.fix && x.fix.skip ? '<small>새 주식 없음</small>' : gap(x.d) <= 0 ? '<small>기다림</small>' : '')) : r.no ? wait('거래 없음<small>' + day(r.d) + '</small>') : '<td>' + won(r.p) + '<small>' + day(r.d) + '</small></td>')
   + nowTd(cur(x.c))
   + (r && !r.no ? '<td class="o"><b class="' + cls(r.x) + '">' + pc(r.x) + 'p</b></td>' : wait('–')) + '</tr>' + say(x) + (on ? '<tr><td class="rel-g" colspan="5"><div>' + info(x.c) + chart(x, i) + '</div></td></tr>' : '');
 }
 /* 예측은 「비슷한 회사」와 견준 것이라, 시장과의 차이만 적고 맞음·틀림은 매기지 않는다 */
 const real = f => !f.done ? '아직 마감한 곳이 없어요.' : f.done + '건이 지났고, ' + (f.done > 1 ? '평균은 ' : '') + '그날 ' + vs(f.x) + '.';
 /* 왜: 결과가 나온 뒤에만 적는다 */
 const why = (f, i) => !f.done ? '<b class="w">결과가 나온 뒤 적어요.</b>' : ed === i ? '<div><textarea class="rel-w" maxlength="500" rows="3" aria-label="왜 그랬는지" placeholder="왜 그랬는지 적어 주세요">' + E(txt) + '</textarea>' + (msg ? '<p class="evt-s">⚠ ' + E(msg) + '</p>' : '') + '<div class="stk-btns"><button type="button" class="btn" data-w="save">저장</button><button type="button" class="btn" data-w="none">모름</button><button type="button" class="btn" data-w="x">닫기</button></div></div>'
  : '<div><b>' + (f.why ? E(f.why.t) + '</b> <small>' + day(f.why.at) + '</small>' : '아직 안 적었어요.</b>') + ' <button type="button" class="rel-ed" data-w="' + i + '">' + (f.why ? '고치기' : '적기') + '</button></div>';
 function put(s){
  if (loading) return; loading = true; fetch('/api/evt/r', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({fork: ed, why: s})}).then(async r => { const o = await r.json().catch(() => null); if (!o || !o.ok) throw new Error((o && o.error) || '서버 응답 ' + r.status); D = o; ed = -1; msg = ''; }).catch(e => { msg = '저장하지 못했어요. ' + String(e.message || e).slice(0, 100); }).then(() => { loading = false; draw(); });
 }
 /* 예측이 「모름」으로 바뀐 종목은 묶음의 예측과 섞이지 않게 표 아래쪽에 따로 */
 const unk = x => !!(x.fix && x.fix.p);
 const rowsOf = L => { const U = L.filter(unk); return L.filter(x => !unk(x)).map(row).join('') + (U.length ? '<tr class="rel-u"><td colspan="5"><b>지금은 모름 ' + U.length + '곳</b><small>처음에는 더 내린다고 적었지만, 실제로 나온 새 주식이 적어서 지금은 모름이에요. 위 「실제」 평균에는 들어 있어요.</small></td></tr>' + U.map(row).join('') : ''); };
 function fork(f, i){
  const on = open.has(i), L = D.rows.filter(x => x.f === i).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  return '<div class="evt-c rel-f"><button type="button" class="rel-h" data-r="' + i + '" aria-expanded="' + on + '"><b>' + E(f.t) + '</b><span class="evt-s nw">' + f.n + '건 ' + (on ? '▴' : '▾') + '</span><span class="evt-s rel-n">' + E(f.w) + '</span></button><div class="rel-p">' + (f.y ? '<span>이치</span><b>' + E(f.y) + '</b>' : '') + '<span>예측</span><b>' + E(f.say) + '</b><span>실제</span><b>' + real(f) + '</b><span>왜</span>' + why(f, i) + '</div>' + (f.no ? '<p class="evt-s rel-a">' + E(f.no) + '</p>' : '') + (f.add ? '<p class="evt-s rel-a">' + E(f.add) + '</p>' : '') + (f.out && f.out.length ? '<p class="evt-s rel-a">' + f.out.map(o => E(o.n) + '의 ' + day(o.d) + ' 줄').join(', ') + '은 그날 나올 새 주식이 없어서 「실제」 평균에서 뺐어요.</p>' : '')
   + (on ? '<p class="evt-s">구입은 ' + day(D.buy) + ' 종가에 샀다고 친 값, 마감은 풀리는 날 종가, 현재는 지금 값이에요. 진짜 돈이 아니에요.</p><table class="rel-t"><tr><th>종목</th><th>구입</th><th>마감</th><th>현재</th><th>그날<br>실제</th></tr>' + rowsOf(L) + '</table><p class="evt-s">종목을 누르면 앞뒤 60일 그래프가 나와요.</p>' + (z => z.length ? '<p class="evt-s">' + avg(z) + '</p>' : '')(L.filter(x => !(x.fix && x.fix.skip))) : '') + '</div>';
 }
 /* 구입 값의 출처: 공식 종가 전에는 키움 값(임시), 들어온 뒤 다른 곳이 있으면 알림 */
 function kiw(){
  const Q = Object.keys(D.q), t = Q.filter(c => (D.q[c].b || {}).t).length, d = Q.filter(c => (D.q[c].b || {}).k), nm = c => (D.rows.find(x => x.c === c) || {}).n;
  return (t ? '<p class="evt-s">「임시」 ' + t + '곳의 구입 값은 키움에서 받은 3시 반 종가예요. 공식 종가가 들어오면 그 값으로 바뀌어요.</p>' : '') + (d.length ? '<p class="evt-s">⚠ 공식 종가가 키움 값과 다른 곳: ' + d.map(c => E(nm(c))).join(', ') + '. 공식 값으로 바꿨어요.</p>' : '');
 }
 function page(){
  if (!D) return '<p class="evt-s rel-0">' + (err ? '⚠ ' + E(err) + '</p><div class="stk-btns"><button type="button" class="btn" data-r="re">다시 불러오기</button></div>' : '불러오는 중…</p>');
  return '<p class="evt-rd rel-0">이벤트가 일어나면 주가가 이치대로 움직이는지 봐요.</p><div class="rel-e"><b>이벤트 1 · 유상증자·전환사채·보호예수 해제</b><span>' + new Set(D.rows.map(x => x.c)).size + '곳 ' + D.rows.length + '건</span></div>' + (when() ? '<p class="evt-s">' + when() + '</p>' : '') + (D.daily ? '<p class="evt-s">점수표는 ' + day(D.daily.d) + ' 종가까지의 자료예요' + (D.daily.t ? '(' + day(D.daily.t.slice(0, 10)) + ' ' + E(D.daily.t.slice(11, 16)) + '에 셈함)' : '') + '.</p>' : '') + kiw() + D.forks.map(fork).join('')
   + '<p class="evt-s rel-0">구입은 ' + day(D.buy) + ' 종가, 마감은 풀리는 날 종가' + (D.upto >= D.buy && !N ? ', 현재는 ' + day(D.upto) + ' 종가' : '') + '예요. 진짜 돈이 아니에요. 종가는 다음 영업일 오후에 들어와요.</p>'
   + '<p class="evt-s">「그날 실제」는 풀리는 날 하루 동안 움직인 값에서 시장을 뺀 것이에요. 빼기면 시장보다 낮았다는 뜻이에요.</p><p class="evt-s">「크게 내린 일」은 과거 비슷한 사례에서 비슷한 회사보다 3% 넘게 더 내린 일이에요. 보통 날은 같은 회사들에서 주식이 풀리지 않은 날이에요. 이 회사가 내릴 확률이 아니에요. 「모름」과 「보통 날과 거의 같음」은 안전하다는 뜻이 아니에요. 포트폴리오가 12월 30일 새벽에 정한 값이에요.</p><p class="evt-s">예측은 비슷한 회사와 견준 것인데 실제는 코스피·코스닥과 견주어서, 맞음·틀림은 매기지 않아요. 「보통 날과 비슷하다」는 맞기 쉬운 예측이라, 「팔면 이익」과 「팔아도 이익 없음」의 차이를 봐야 해요.</p><p class="evt-s">「참고」 5건은 포트폴리오의 판정에서 빠져요. 여기 「실제」 평균에는 들어 있어요. 다만 그날 새 주식이 없는 세 줄(신테카바이오 12월 30일, MSDI 1월 6일, 이엠앤아이 1월 18일)은 빼요.</p><p class="evt-s">예측은 12월 29일에 적었고 고치지 않아요. 갈림길 이름은 포트폴리오가 붙였어요. 날짜는 공시에 적힌 예정이라 바뀔 수 있어요.</p>' + (D.val && D.val.px ? '<p class="evt-s">적정가격은 살 종목을 고른 것이 아니에요. ' + (D.daily ? '포트폴리오가 평일 저녁마다 새로 셈해요.' : '포트폴리오가 ' + day(D.val.at.slice(0, 10)) + '에 최근 네 분기 이익으로 셈했고, 1월에 새로 나올 주식은 아직 넣지 않았어요.') + ' 출처: 종가는 공공데이터포털(금융위원회 주식시세정보), 재무는 금융감독원 OpenDART예요.</p>' : '') + (D.log ? '<p class="evt-s">⚠ ' + E(D.log) + '</p>' : '');
 }
 function draw(hold){
  /* 다시 그려도 누른 줄(없으면 화면에 보이는 첫 줄)이 제자리에 있게: 위쪽에 펼쳐진 것이 닫히면 그만큼 화면이 밀리기 때문 */
  const root = [...document.querySelectorAll('[data-rb]')].find(x => x.offsetParent), q = 'tr.rel-r[data-g]:not(.rel-o), .rel-h[data-r]', key = x => x.dataset.g ? 'tr.rel-r[data-g="' + x.dataset.g + '"]:not(.rel-o)' : '.rel-h[data-r="' + x.dataset.r + '"]', k = root && (hold || (a => a && key(a))([...root.querySelectorAll(q)].find(x => x.getBoundingClientRect().top >= 0))), y = () => { const x = k && root.querySelector(k); return x ? x.getBoundingClientRect().top : null; }, y0 = y();
  document.querySelectorAll('[data-rb]').forEach(x => { x.innerHTML = page(); }); document.querySelectorAll('[data-rt]').forEach(x => { x.innerHTML = tagIn(x.dataset.rt); }); document.querySelectorAll('[data-rl]').forEach(x => { x.innerHTML = lineIn(x.dataset.rl); });
  const y1 = y(); if (y0 !== null && y1 !== null && Math.abs(y1 - y0) > 1){ let p = root.parentElement; while (p && !(/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight)) p = p.parentElement; (p && p !== document.body ? p : document.scrollingElement).scrollTop += y1 - y0; }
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
 const next = c => D ? D.rows.filter(x => x.c === c && gap(x.d) >= 0 && !(x.fix && x.fix.skip)).sort((a, b) => a.d < b.d ? -1 : 1) : [];
 const tagIn = c => { const L = next(c); return L.length ? ' <span class="evt-t o">' + left(gap(L[0].d)) + ' 풀림</span>' : ''; };
 const lineIn = c => { const L = next(c), x = L[0]; return x ? '<p class="evt-wn">📅 ' + day(x.d) + '(' + left(gap(x.d)) + ')에 ' + much(x) + ' ' + (x.fix ? '처음에는 양을 ' + E(x.p) + '%로 보고 더 내릴 것으로 적었지만, 실제 양이 적어 지금은 모름이에요.' : SAY[x.a] + (x.y && x.y.m === 1 || !x.e ? ' 과거 사례가 적어 지금은 모름이에요.' : '')) + (L.length > 1 ? ' 그 뒤로 ' + (L.length - 1) + '번 더 있어요.' : '') + '</p>' : ''; };
 const tag = c => { fresh(); return '<span data-rt="' + E(c) + '">' + tagIn(c) + '</span>'; }, line = c => { fresh(); return '<div data-rl="' + E(c) + '">' + lineIn(c) + '</div>'; };
 const box = () => { fresh(); setTimeout(live, 50); return '<div class="evt rel-b" data-rb="1">' + page() + '</div>'; };
 document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('.rel-g details:not([data-k])')) dt = e.target.open; }, true);
 document.addEventListener('input', e => { if (e.target.matches && e.target.matches('.rel-w')) txt = e.target.value; });
 document.addEventListener('click', e => {
  const gt = e.target.closest && e.target.closest('[data-rb] tr[data-g]'); if (gt) return tap(+gt.dataset.g);
  const w = e.target.closest && e.target.closest('[data-rb] [data-w]'); if (w){ const k = w.dataset.w; if (k === 'save') put(txt); else if (k === 'none') put('모름'); else { ed = k === 'x' ? -1 : +k; msg = ''; txt = ed >= 0 && D.forks[ed].why ? D.forks[ed].why.t : ''; draw(); } return; }
  const b = e.target.closest && e.target.closest('[data-rb] [data-r]'); if (!b) return; const k = b.dataset.r; if (k === 're'){ err = ''; get(); } else open.has(+k) ? open.delete(+k) : open.add(+k); draw(k === 're' ? '' : '.rel-h[data-r="' + k + '"]'); });
 return {box, tag, line};
})();
