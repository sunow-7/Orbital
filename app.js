(() => {
 const $ = id => document.getElementById(id);
 /* v3.212: 입력창 아이콘 (Claude 방식 · 선 그림) */
 const ICO = {find:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg>', x:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', mic:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>', up:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>'};
 const K = {sch:'orbital_schedules_v1', memoOld:'orbital_memo_v1', memos:'orbital_memos_v2', mig:'orbital_memo_migrated_v2', done:'orbital_done_v1', srch:'orbital_searches_v1', eng:'orbital_engine_v1', alarm:'orbital_alarm_v1', chats:'orbital_chats_v2', recs:'orbital_recs_v3', recMig:'orbital_recs_migrated_v3', rem:'orbital_remind_v1', snd:'orbital_sound_v1', rint:'orbital_rint_v1', rcnt:'orbital_rcnt_v1', notif:'orbital_notif_v1', themes:'orbital_themes_v1', sources:'orbital_sources_v1', links:'orbital_links_v1', txt:'orbital_textcolor_v1', ui:'orbital_ui_v1', rev:'orbital_rev_v1', sync:'orbital_sync_v1', memoLock:'orbital_memolock_v1', memoEnc:'orbital_memos_enc_v1', memoBox:'orbital_memobox_v1', memoOpen:'orbital_memoopen_v1', mrecs:'orbital_mrecs_v1', mthemes:'orbital_mthemes_v1', mlinks:'orbital_mlinks_v1', msources:'orbital_msources_v1', mrev:'orbital_mrev_v1', bank:'orbital_exambank_v1', bused:'orbital_exambank_used_v1', path:'orbital_path_v1', study:'orbital_study_v1', schDel:'orbital_schdel_v1', studyL:'orbital_study_ml_v1'};
 /* v3.163: 메모 = 기록과 같은 화면, 데이터만 따로. K의 기록 칸 이름을 메모 칸 이름으로 바꿔 끼워 기록 코드를 그대로 씀 (K0 = 원래 이름) */
 const K0 = Object.assign({}, K), RSTORE = {recs: K0.recs, themes: K0.themes, links: K0.links, sources: K0.sources, rev: K0.rev}, MSTORE = {recs: K0.mrecs, themes: K0.mthemes, links: K0.mlinks, sources: K0.msources, rev: K0.mrev}, MKEYS = new Set(Object.values(MSTORE));
 const load = (k,f) => { if (MKEYS.has(k)) return memoLoadHook(k, f); try { const v = localStorage.getItem(k); return v === null ? f : JSON.parse(v); } catch(e) { return f; } };
 const save = (k,v) => { try { localStorage.setItem(k, JSON.stringify(v)); if (saveBad.delete(k) && !saveBad.size) saveWarn(false); return true; } catch(e) { saveBad.add(k); saveBadAt = Date.now(); saveWarn(true); return false; } };
 /* v3.342: 저장 공간이 꽉 차 저장하지 못하면 「등록했어요」 대신, 다시 저장될 때까지 지워지지 않는 경고를 띄움 */
 const saveBad = new Set(); let saveBadAt = 0;
 function saveWarn(on){ let w = document.getElementById('saveWarn'); if (!on){ if (w) w.remove(); return; } if (!w){ w = document.createElement('div'); w.id = 'saveWarn'; w.setAttribute('role', 'alert'); document.body.append(w); }
  w.textContent = '⚠ 이 기기의 저장 공간이 꽉 차서 방금 것을 저장하지 못했어요. 앱을 닫으면 사라져요. 필요 없는 기록을 지우면 다시 저장돼요.'; }
  /* 화면 테마(심플·물결·은하·태극)와 다크/화이트 모드 — html[data-theme][data-mode] 로 전체 색이 바뀐다 */
  const THEMES = [['simple','심플','linear-gradient(135deg,#2f8fe8,#35cfe0)'],['wave','물결','linear-gradient(135deg,#14a89a,#2fb7c9)'],['galaxy','은하','linear-gradient(135deg,#8b7ce8,#e0709a)'],['taegeuk','태극','linear-gradient(135deg,#38b6e8,#e8a23c)']];
  const THEME_BG = {light:{simple:'#f6faff',wave:'#f2fbfa',galaxy:'#f7f5fe',taegeuk:'#fafcfb'},dark:{simple:'#0d1524',wave:'#071b1d',galaxy:'#0a0a1f',taegeuk:'#10151d'}};
  const ui = (() => { const v = load(K.ui, {}) || {}; const o = {theme: THEMES.some(t => t[0] === v.theme) ? v.theme : 'simple', mode: v.mode === 'dark' ? 'dark' : 'light'};   /* 기본 테마: 심플 (저장된 선택이 있으면 그걸 따라요) */
   if (!load('orbital_look_v360', 0)){ o.theme = 'simple'; save(K.ui, o); save('orbital_look_v360', 1); }   /* v3.60: 처음 한 번만 심플로 맞춰요 (모드는 그대로, 설정에서 바꿀 수 있어요) */
   return o; })();
  function applyUI(){
   const de = document.documentElement;
   de.setAttribute('data-theme', ui.theme); de.setAttribute('data-mode', ui.mode);
   const mt = document.querySelector('meta[name="theme-color"]'); if (mt) mt.setAttribute('content', THEME_BG[ui.mode][ui.theme]);
   document.querySelectorAll('#cTheme .th-chip').forEach(b => { const on = b.dataset.t === ui.theme; b.classList.toggle('on', on); const ck = b.querySelector('.ck'); if (ck) ck.textContent = on ? '✓' : ''; });
   document.querySelectorAll('#cMode .th-chip').forEach(b => { const on = b.dataset.m === ui.mode; b.classList.toggle('on', on); const ck = b.querySelector('.ck'); if (ck) ck.textContent = on ? '✓' : ''; });
  }
  applyUI();
  /* 글자색: 본문(ink)·보조(muted)만 정하면 나머지 단계 색은 섞어서 만든다 (라이트/다크 각각 저장) */
  const HEX = /^#[0-9a-f]{6}$/i, TXT_DEF = {light:{ink:'#1e2d43',muted:'#7f95b3'}, dark:{ink:'#e8f0fe',muted:'#9db1cd'}};
 const mixHex = (a, b, t) => { const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = n(a), y = n(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const cleanTxt = v => {
   const one = (x, d) => x && HEX.test(x.ink) && HEX.test(x.muted) ? {ink: x.ink.toLowerCase(), muted: x.muted.toLowerCase()} : {ink: d.ink, muted: d.muted};
   if (v && v.light && v.dark) return {light: one(v.light, TXT_DEF.light), dark: one(v.dark, TXT_DEF.dark)};
   if (v && HEX.test(v.ink) && HEX.test(v.muted)) return {light: {ink: v.ink.toLowerCase(), muted: v.muted.toLowerCase()}, dark: {ink: TXT_DEF.dark.ink, muted: TXT_DEF.dark.muted}}; /* 옛 형식(라이트 전용) */
   return {light: {ink: TXT_DEF.light.ink, muted: TXT_DEF.light.muted}, dark: {ink: TXT_DEF.dark.ink, muted: TXT_DEF.dark.muted}};
  };
  let txtCol = cleanTxt(load(K.txt, null));
  function applyTxt(){
   const cur = txtCol[ui.mode], def = TXT_DEF[ui.mode], r = document.documentElement.style;
   const d = cur.ink === def.ink && cur.muted === def.muted;
   if (d){ ['--ink','--ink2','--muted','--muted2'].forEach(p => r.removeProperty(p)); return d; }
   r.setProperty('--ink', cur.ink); r.setProperty('--muted', cur.muted);
   r.setProperty('--ink2', mixHex(cur.ink, ui.mode === 'dark' ? '#0a1220' : '#ffffff', .22));
   r.setProperty('--muted2', mixHex(cur.muted, ui.mode === 'dark' ? '#0a1220' : '#ffffff', .25));
   return d;
  }
  applyTxt();
 const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
 const DAYS = ['일','월','화','수','목','금','토'];
 const pad = n => String(n).padStart(2,'0');
 const dkey = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
 const midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
 const addDays = (d,n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; };
 const sameDay = (a,b) => dkey(a) === dkey(b);
 const fmtT = t => { if (!t) return '종일'; const [h,m] = String(t).split(':').map(Number); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${pad(m || 0)}`; };
 const tmin = t => { if (!t) return 0; const [h,m] = String(t).split(':').map(Number); return (h||0)*60 + (m||0); };
 const AIP = {ai:'claude','ai-groq':'groq'};
 const NAMES = {ai:'바로질문 Claude', 'ai-groq':'바로질문 Groq', groq:'Groq', summary:'요약 정리', google:'구글', naver:'네이버', chatgpt:'ChatGPT', gemini:'Gemini', claude:'Claude', none:'기억 찾기'};
 const TAGCOL = ['#35a9f5','#39b5a8','#e58a25','#9b87e8','#e0709a','#6f9be0','#7fb048'];
 const tagColor = t => { let h = 0; for (const c of t) h = (h*31 + c.charCodeAt(0)) >>> 0; return TAGCOL[h % TAGCOL.length]; };
 function toast(msg, ms=2600){ if (Date.now() - saveBadAt < 800) return; const el = $('toast'); el.textContent = msg; el.style.display = 'block';
  /* 전체 화면 창(기록·퀴즈)이 열려 있으면 아래 입력줄·버튼을 가리지 않게 위쪽에 띄운다 */
  if (document.querySelector('.gov, .qz')){ el.style.top = '72px'; el.style.bottom = 'auto'; } else { el.style.top = ''; el.style.bottom = ''; } clearTimeout(toast.t); toast.t = setTimeout(() => el.style.display = 'none', ms); }

 const stripC = t => String(t || '').replace(/\{[rbgh]:([^{}\n]+)\}/g, '$1');
 /*MATH_START*/
 /* ---------- 수식: $...$ · $$...$$ · \(...\) · \[...\] 를 일반적인 수식 모양으로 (KaTeX / 못 불러오면 읽기 쉬운 글자) ---------- */
 const MATH_RE = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$(?!\s)([^$\n]*?[^\s$\\])\$(?![0-9])/g;
 const SUPM = {'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':'⁺','-':'⁻','−':'⁻','n':'ⁿ'};
 const GREEK = {alpha:'α',beta:'β',gamma:'γ',delta:'δ',epsilon:'ε',varepsilon:'ε',theta:'θ',lambda:'λ',mu:'μ',pi:'π',rho:'ρ',sigma:'σ',tau:'τ',phi:'φ',varphi:'φ',omega:'ω',psi:'ψ',eta:'η',kappa:'κ',nu:'ν',xi:'ξ',zeta:'ζ',chi:'χ',Delta:'Δ',Omega:'Ω',Phi:'Φ',Sigma:'Σ',Pi:'Π',Theta:'Θ',Lambda:'Λ'};
 const SYMB = {approx:'≈',times:'×',cdot:'·',div:'÷',pm:'±',mp:'∓',leq:'≤',le:'≤',geq:'≥',ge:'≥',neq:'≠',ne:'≠',infty:'∞',angle:'∠',circ:'°',degree:'°',rightarrow:'→',to:'→',leftarrow:'←',Rightarrow:'⇒',Leftrightarrow:'⇔',propto:'∝',partial:'∂',nabla:'∇',sum:'Σ',int:'∫',oint:'∮',ldots:'…',cdots:'…',dots:'…',therefore:'∴',because:'∵',equiv:'≡',sim:'∼',ll:'≪',gg:'≫',parallel:'∥',perp:'⊥'};
 function texPlain(t){
  let s = String(t);
  const wrap = x => { x = x.trim(); return /^[\w.,°·]+$/.test(x) ? x : '(' + x + ')'; };
  s = s.replace(/\^\s*\{?\s*\\(?:circ|degree)\s*\}?/g, '°');
  s = s.replace(/\\(?:left|right)(?![a-zA-Z])\s*(\\[{}]|[()\[\]|.])?/g, (m, d) => (d && d !== '.') ? d.replace('\\', '') : '');
  for (let k = 0; k < 6; k++){
   const b = s;
   s = s.replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (m, a, c) => wrap(a) + '/' + wrap(c));
   s = s.replace(/\\sqrt\s*\[([^\]]*)\]\s*\{([^{}]*)\}/g, (m, n, a) => n.trim() + '√' + wrap(a));
   s = s.replace(/\\sqrt\s*\{([^{}]*)\}/g, (m, a) => '√' + wrap(a));
   s = s.replace(/\\(?:text|mathrm|mathbf|mathit|textbf|operatorname|boldsymbol|bm|vec|hat|bar|overline|underline|dot)\s*\{([^{}]*)\}/g, '$1');
   s = s.replace(/\^\{([^{}]*)\}/g, (m, a) => /^[0-9+\-−n]+$/.test(a) ? [...a].map(c => SUPM[c] || c).join('') : '^(' + a + ')');
   s = s.replace(/_\{([^{}]*)\}/g, (m, a) => '_' + (/^\w+$/.test(a) ? a : '(' + a + ')'));
   if (s === b) break;
  }
  s = s.replace(/\^(-?[0-9n])/g, (m, a) => [...a].map(c => SUPM[c] || c).join(''));
  s = s.replace(/\\\\/g, ' ').replace(/\\(?:quad|qquad|,|;|:|!|\s)/g, ' ').replace(/\\([%$_#&])/g, '$1');
  s = s.replace(/\\([a-zA-Z]+)/g, (m, w) => GREEK[w] || SYMB[w] || w);
  return s.replace(/[{}]/g, '').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/\s+/g, ' ').trim();
 }
 function mathPlain(text){ return String(text == null ? '' : text).replace(MATH_RE, (m, a, b, c, d) => texPlain(a || b || c || d || '')); }
 /* $ 없이 맨몸으로 온 LaTeX 줄(\sqrt{3} \times 3E, 120^\circ, V_L …)도 읽기 좋게: 명령이 든 줄만 글자 수식으로 바꾸고 아래첨자는 작게 */
 const BARE_CMD = /\\[a-zA-Z]{2,}/;
 function bareFrag(text){
  if (!BARE_CMD.test(text)) return null; const frag = document.createDocumentFragment();
  text.split('\n').forEach((ln, i) => {
   if (i) frag.append('\n');
   if (!BARE_CMD.test(ln)){ frag.append(ln); return; }
   const lead = (ln.match(/^\s*/) || [''])[0], trail = (ln.match(/\s*$/) || [''])[0], out = texPlain(ln); frag.append(lead);
   let last = 0, m; const re = /_([A-Za-z0-9]{1,4})(?![A-Za-z0-9])/g;
   while ((m = re.exec(out))){ if (m.index > last) frag.append(out.slice(last, m.index)); const sb = document.createElement('sub'); sb.textContent = m[1]; frag.append(sb); last = m.index + m[0].length; }
   if (last < out.length) frag.append(out.slice(last)); frag.append(trail);
  });
  return frag;
 }
 function texHtml(tex, display){ tex = String(tex).replace(/(^|[^\\])%/g, '$1\\%');   /* v3.212: 수식 안의 맨 %는 KaTeX에서 주석이 되어 식이 깨짐(빨간 글자) → \% */
  try { if (window.katex) return window.katex.renderToString(tex, {displayMode: !!display, throwOnError: false, strict: 'ignore'}); } catch(e) {} return null; }
 function renderMath(root){
  if (!root) return root;
  const todo = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())){ const v = n.nodeValue; if (v.indexOf('$') < 0 && v.indexOf('\\') < 0) continue; const pe = n.parentNode; if (pe && pe.closest && pe.closest('pre,code,.katex,.mathtx,.mathblk')) continue; todo.push(n); }
  todo.forEach(nd => {
   const v = nd.nodeValue, re = new RegExp(MATH_RE.source, 'g'); let last = 0, m, frag = null;
   while ((m = re.exec(v))){
    const disp = m[1] !== undefined || m[2] !== undefined, tex = String(m[1] !== undefined ? m[1] : m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4]).trim();
    if (!tex) continue;
    if (!frag) frag = document.createDocumentFragment();
    if (m.index > last){ const seg = v.slice(last, m.index); frag.append(bareFrag(seg) || seg); }
    const html = texHtml(tex, disp), sp = document.createElement(disp ? 'div' : 'span');
    if (html) sp.innerHTML = html; else { sp.className = disp ? 'mathblk' : 'mathtx'; sp.textContent = texPlain(tex); }
    frag.append(sp); last = m.index + m[0].length;
   }
   if (frag){ if (last < v.length){ const seg = v.slice(last); frag.append(bareFrag(seg) || seg); } nd.parentNode.replaceChild(frag, nd); }
   else { const bf = bareFrag(v); if (bf) nd.parentNode.replaceChild(bf, nd); }
  });
  return root;
 }
 /*MATH_END*/
 /* KaTeX가 뒤늦게 도착하면 지금 화면의 수식을 다시 그린다 */
 window.__kxLoaded = () => { try { if (tab === 'gal' && !galEdit.size) renderGal(); else if (tab === 'mem') renderMem(); if ($('revBackdrop').style.display === 'flex') paintReview(); } catch(e) {} };
 const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
 const okDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(new Date(v + 'T00:00:00').getTime());
 const okIso = v => typeof v === 'string' && !Number.isNaN(new Date(v).getTime());
 const REPEATS = ['없음','매일','평일','매주','매월'], ENGS = ['summary','google','naver','chatgpt','gemini','claude','none','groq'];
 const nm = v => typeof v === 'string' ? v.replace(/[\[\]#*`"'“”‘’]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40) : '';
 const getDots = (tp, sb) => (tp && tp.dots && tp.dots[sb]) || [];
 const addDot = (tp, sb, d) => { if (!tp.dots) tp.dots = Object.create(null); const a = tp.dots[sb] || (tp.dots[sb] = []); if (!a.includes(d)) a.push(d); };
 /* 분류 8단계: 테마(t) › 주제(p) › 부제(s) › 소제(d) › 항목(e) › 세부항목(f) › 개념(g) 이고, 마지막 '연관'은 계층이 아니라 연결 표시(links)로 둔다 */
 const LVK = ['t','p','s','d','e','f','g'];
 const catPath = c => { const a = []; if (!c) return a; for (const k of LVK){ if (!c[k]) break; a.push(c[k]); } return a; };
 const pathCat = a => { const c = {}; LVK.forEach((k, i) => { c[k] = a[i] || ''; }); return c; };
 /* rest = 부제부터 내려오는 이름들: [부제] → 소제 목록, [부제,소제] → 항목 목록, … [부제,소제,항목,세부항목] → 개념 목록 */
 const kidsOf = (tp, rest) => rest.length === 1 ? getDots(tp, rest[0]) : ((tp && tp.deep && tp.deep[rest.join('\u0001')]) || []);
 const addKid = (tp, rest, name) => { if (rest.length === 1) return addDot(tp, rest[0], name); if (!tp.deep) tp.deep = Object.create(null); const k = rest.join('\u0001'); const a = tp.deep[k] || (tp.deep[k] = []); if (!a.includes(name)) a.push(name); };
 const cleanCat = c => { if (!isObj(c)) return null; const o = {}; let ok = true; LVK.forEach(k => { const v = ok ? nm(c[k]) : ''; if (!v) ok = false; o[k] = v; }); return o.t ? o : null; };
 const cleanThemes = a => { const out = []; (Array.isArray(a) ? a : []).forEach(th => { if (!isObj(th)) return; const name = nm(th.name); if (!name) return; let T = out.find(x => x.name === name); if (!T){ T = {name, topics: []}; out.push(T); }
  (Array.isArray(th.topics) ? th.topics : []).forEach(tp => { if (!isObj(tp)) return; const pn = nm(tp.name); if (!pn) return; let P = T.topics.find(x => x.name === pn); if (!P){ P = {name: pn, subs: [], dots: Object.create(null)}; T.topics.push(P); }
   (Array.isArray(tp.subs) ? tp.subs : []).forEach(x => { const sn = nm(x); if (sn && !P.subs.includes(sn)) P.subs.push(sn); });
   if (isObj(tp.dots)) Object.keys(tp.dots).forEach(k => { const sk = nm(k); if (!sk || !P.subs.includes(sk) || !Array.isArray(tp.dots[k])) return; tp.dots[k].slice(0, 60).forEach(x => { const dn = nm(x); if (dn) addDot(P, sk, dn); }); });
   if (isObj(tp.deep)) Object.keys(tp.deep).forEach(k => { const parts = k.split('\u0001').map(nm); if (parts.length < 2 || parts.length > 4 || parts.some(x => !x) || !P.subs.includes(parts[0]) || !Array.isArray(tp.deep[k])) return; tp.deep[k].slice(0, 60).forEach(x => { const dn = nm(x); if (dn) addKid(P, parts, dn); }); }); }); }); return out; };
 const REMS = ['-1','0','5','10','30','60','180','1440'], REM_LABEL = {'-1':'알림 없음','0':'정시','5':'5분 전','10':'10분 전','30':'30분 전','60':'1시간 전','180':'3시간 전','1440':'하루 전'};
 const cleanSchedules = a => (Array.isArray(a) ? a : []).filter(s => isObj(s) && okDate(s.date) && typeof s.title === 'string' && s.title.trim()).map(s => ({id: typeof s.id === 'string' && s.id ? s.id : uid(), title:s.title, date:s.date, time: /^([01]\d|2[0-3]):[0-5]\d$/.test(s.time || '') ? s.time : '', repeat: REPEATS.includes(s.repeat) ? s.repeat : '없음', repeatDays: Array.isArray(s.repeatDays) ? s.repeatDays.filter(d => DAYS.includes(d)) : [], remind: REMS.includes(String(s.remind)) ? String(s.remind) : '', rint: ['0','1','3','5','10','15'].includes(String(s.rint)) ? String(s.rint) : '', rcnt: ['1','2','3','5','10'].includes(String(s.rcnt)) ? String(s.rcnt) : '', up: okIso(s.up) ? s.up : ''}));
 const cleanMemos = a => (Array.isArray(a) ? a : []).filter(m => isObj(m) && typeof m.text === 'string' && m.text.trim()).map(m => ({id: typeof m.id === 'string' && m.id ? m.id : uid(), text:m.text, created: okIso(m.created) ? m.created : new Date().toISOString(), pinned: m.pinned === true, f: Array.isArray(m.f) ? m.f.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().slice(0, 30)).slice(0, 3) : [], up: okIso(m.up) ? m.up : ''}));
 const cleanSearches = a => (Array.isArray(a) ? a : []).filter(x => isObj(x) && typeof x.q === 'string' && x.q).map(x => ({q:x.q, engine: ENGS.includes(x.engine) ? x.engine : 'claude'})).slice(0, 8);
 const cleanChats = a => (Array.isArray(a) ? a : []).filter(c => isObj(c) && typeof c.id === 'string' && c.id).map(c => ({id:c.id, theme: nm(c.theme), title: typeof c.title === 'string' && c.title ? c.title : '새 대화', created: okIso(c.created) ? c.created : new Date().toISOString(), updated: okIso(c.updated) ? c.updated : new Date().toISOString(),
  msgs: (Array.isArray(c.msgs) ? c.msgs : []).filter(m => isObj(m) && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').map(m => { const r = {role:m.role, content:m.content}; if (typeof m.external === 'string') r.external = m.external; if (typeof m.keptId === 'string') r.keptId = m.keptId; const cc = cleanCat(m.cat); if (cc) r.cat = cc; return r; })}));
 const cleanRv = v => (isObj(v) && ['ok', 'warn', 'bad', 'split', 'unk'].includes(v.v)) ? {v: v.v, n: String(v.n || '').slice(0, 400), f: String(v.f || '').slice(0, 800), t: okIso(v.t) ? v.t : new Date().toISOString(), m: String(v.m || '').slice(0, 30), h: String(v.h || '').slice(0, 40), ack: v.ack === true} : undefined;
 let wkDq = null;   /* v3.294: 지금 풀고 있는 필기 문제(약점 노트 분류용) */
 const cleanWk = w => isObj(w) && typeof w.q === 'string' && w.q ? {q: w.q.slice(0, 300), a: String(w.a || '').slice(0, 200), alt: (Array.isArray(w.alt) ? w.alt : []).filter(x => typeof x === 'string').slice(0, 6).map(x => x.slice(0, 60)), box: Math.max(0, Math.min(8, w.box | 0)), due: /^\d{4}-\d\d-\d\d$/.test(w.due || '') ? w.due : '', st: Math.max(0, w.st | 0), n: Math.max(0, w.n | 0), ok: Math.max(0, w.ok | 0), gr: w.gr === true, ctx: String(w.ctx || '').slice(0, 1500), sel: String(w.sel || '').slice(0, 300), last: String(w.last || '').slice(0, 10)} : undefined;
 const cleanRecs = a => (Array.isArray(a) ? a : []).filter(r => isObj(r) && typeof r.q === 'string').map(r => ({id: typeof r.id === 'string' && r.id ? r.id : uid(), q: r.q.slice(0, 2000), a: typeof r.a === 'string' ? r.a.slice(0, 12000) : '', cat: cleanCat(r.cat), eng: (ENGS.includes(r.eng) || r.eng === 'summary') ? r.eng : 'none', created: okIso(r.created) ? r.created : new Date().toISOString(), updated: okIso(r.updated) ? r.updated : new Date().toISOString(), auto: r.auto === true, keptId: typeof r.keptId === 'string' ? r.keptId : '', src: typeof r.src === 'string' ? r.src.slice(0, 200) : '', rv: cleanRv(r.rv), im: typeof r.im === 'string' ? r.im.slice(0, 60) : '', wk: cleanWk(r.wk)}));
 /* 연관(연결): 기록(k:'r', id)이나 분류(k:'n', path)를 서로 잇는다. 계층과 따로 저장해서 어느 단계끼리든 이을 수 있다 */
 const endKey = e => e.k === 'r' ? 'r:' + e.id : 'n:' + e.path.join('\u0001');
 const cleanEnd = e => { if (!isObj(e)) return null; if (e.k === 'r' && typeof e.id === 'string' && e.id) return {k: 'r', id: e.id}; if (e.k === 'n' && Array.isArray(e.path) && e.path.length && e.path.length <= 7){ const p = e.path.map(nm); if (p.every(Boolean)) return {k: 'n', path: p}; } return null; };
 const cleanLinks = a => { const seen = new Set(), out = []; (Array.isArray(a) ? a : []).forEach(l => { if (!isObj(l)) return; const x = cleanEnd(l.a), y = cleanEnd(l.b); if (!x || !y) return; const kx = endKey(x), ky = endKey(y); if (kx === ky || seen.has(kx + '|' + ky) || seen.has(ky + '|' + kx)) return; seen.add(kx + '|' + ky); out.push({id: typeof l.id === 'string' && l.id ? l.id : uid(), a: x, b: y, created: okIso(l.created) ? l.created : new Date().toISOString(), ...(l.auto === true ? {auto: true} : {})}); }); return out; };
 let schedules = cleanSchedules(load(K.sch, [])), done = (v => isObj(v) ? v : {})(load(K.done, {})), memos = cleanMemos(load(K.memos, []));
 /* v3.342: 일정마다 고친 시각(up)과 지운 목록(schDel, 90일)을 남긴다. 두 기기를 합칠 때 나중에 고친 쪽이 남고, 지운 일정이 되살아나지 않게 */
 const schSig = s => JSON.stringify([s.title, s.date, s.time, s.repeat, s.repeatDays, s.remind, s.rint, s.rcnt]), schMap = () => new Map(schedules.map(s => [s.id, schSig(s)]));
 let schSnap = schMap();
 function saveSch(){
  const now = new Date(), iso = now.toISOString(), next = schMap(), gone = [...schSnap.keys()].filter(id => !next.has(id));
  schedules.forEach(s => { if (schSnap.get(s.id) !== next.get(s.id)) s.up = iso; });
  if (gone.length){ const d0 = load(K.schDel, {}), d = {}; if (isObj(d0)) Object.keys(d0).forEach(id => { if (now - d0[id] < 90 * 864e5) d[id] = d0[id]; }); gone.forEach(id => { d[id] = +now; }); save(K.schDel, d); }
  const ok = save(K.sch, schedules); if (ok) schSnap = next; return ok;
 }
 /* 백업에서 되살린 일정은 「지운 것」보다 나중으로 적어 다시 지워지지 않게 */
 const schBack = L => { const d = load(K.schDel, {}); return L.map(s => isObj(d) && isObj(s) && d[s.id] ? Object.assign({}, s, {up: new Date().toISOString()}) : s); };
 let alarmOn = load(K.alarm, false) === true, sel = midnight(new Date()), tab = 'sch';
 let chats = cleanChats(load(K.chats, [])), recs = cleanRecs(load(K.recs, []));
 const memTabOn = () => { try { return localStorage.getItem('orbital_memtab_v1') === '1'; } catch(e) { return false; } };
 function memTabPaint(){ const b = document.getElementById('tabMem'); if (b) b.hidden = !memTabOn(); }
 let galPickLv = -1, galMore = false; let dqOptOpen = false; const galActs = new Set();   /* v3.149: 고르기 목록이 열린 단계 · ⋯ 메뉴 */
 let themes = cleanThemes(load(K.themes, [])), galPath = [], galOpen = new Set(), galEdit = new Set(), galDraft = Object.create(null), catTarget = null, selMode = false, selSet = new Set(), selSig = '', kidMode = false, kidSet = new Set();
 let links = cleanLinks(load(K.links, []));
 /* 복습 상태(오늘의 기억): recId → {d:다음 복습일, i:간격(일), n:복습 횟수} + __day={d:오늘, n:오늘 복습한 수} */
 const cleanRev = v => { const o = isObj(v) ? v : {}, out = {}, DAY = '__day';
  Object.keys(o).forEach(k => { const s = o[k];
   if (k === DAY){ if (isObj(s) && typeof s.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.d)) out[k] = {d: s.d, n: Math.max(0, s.n | 0)}; return; }
   if (isObj(s) && typeof s.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.d) && (s.i | 0) >= 1 && (s.i | 0) <= 365) out[k] = {d: s.d, i: s.i | 0, n: Math.max(0, s.n | 0)};
  });
  return out; };
 let revSt = cleanRev(load(K.rev, {}));
 /* 구글 연동: Apps Script 웹 앱 URL + 마지막 연동 시각 */
 const cleanSync = v => { const o = isObj(v) ? v : {}; return {url: typeof o.url === 'string' && /^https:\/\//.test(o.url) ? o.url : '', last: okIso(o.last) ? o.last : ''}; };
 let syncCfg = cleanSync(load(K.sync, {}));
 let editingSch = null, editingMemo = null, activeTag = null, memoQuery = '', recallShift = 0, audioCtx = null, lastMin = '';

 if (!load(K.mig, false)) {
  const old = load(K.memoOld, '');
  if (typeof old === 'string' && old.trim()) memos.push({id:uid(), text:old.trim(), created:new Date().toISOString(), pinned:false});
  save(K.memos, memos); save(K.mig, true);
 }

 if (!load(K.recMig, false)) {
  const mg = [];
  chats.forEach(c => c.msgs.forEach((m, i) => { if (m.role !== 'assistant') return; const pv = c.msgs[i - 1]; const q = pv && pv.role === 'user' ? pv.content : ''; if (!q && !m.content) return;
   mg.push({id: uid(), q: q || '(질문 없음)', a: m.content || '', cat: m.cat || null, eng: ENGS.includes(m.external) ? m.external : 'claude', created: c.created, updated: c.updated, auto: false, keptId: m.keptId || ''}); }));
  if (mg.length){ recs = cleanRecs(recs.concat(mg)).sort((a, b) => new Date(b.updated) - new Date(a.updated)); save(K.recs, recs); }
  const lg = legacyRecs(load(K.srch, []), new Date().toISOString(), recs.concat(mg), false);
  if (lg.length){ recs = cleanRecs(recs.concat(lg)).sort((a, b) => new Date(b.updated) - new Date(a.updated)); save(K.recs, recs); }
  save(K.recMig, true);
 }


 /* 옛 검색 목록(orbital_searches_v1) -> 검색 기록. 답·시각을 보존하고 같은 질문은 하나로 합친다 */
 function legacyRecs(arr, stamp, existing, cl){
  const out=[], existingIds=new Set((existing||[]).map(r=>r&&r.id).filter(Boolean));
  const sameExact=(r,q,a,at)=>r&&typeof r.q==='string'&&r.q.trim()===q&&String(r.a||'')===a&&String(r.created||'')===String(at||'');
  (Array.isArray(arr)?arr:[]).forEach((x,i)=>{
   if(!x||typeof x.q!=='string'||!x.q.trim())return;
   const q=x.q.trim(), ans=typeof x.answer==='string'?x.answer:(typeof x.a==='string'?x.a:''), at=(typeof x.created==='string'&&!isNaN(new Date(x.created)))?x.created:stamp;
   const id=typeof x.id==='string'&&x.id?x.id:`legacy-${encodeURIComponent(q).slice(0,48)}-${new Date(at).getTime()}-${i}`;
   if(existingIds.has(id))return;
   // Only skip an exact same source record (same question, answer, and timestamp); repeated questions on different dates remain separate.
   if((existing||[]).some(r=>sameExact(r,q,ans,at))||out.some(r=>sameExact(r,q,ans,at)))return;
   const c=cl?classify(q,[]):{cat:null,auto:false};
   out.push({id,q:q.slice(0,2000),a:ans.slice(0,8000),cat:c.cat,eng:ENGS.includes(x.engine)?x.engine:'google',created:at,updated:at,auto:c.auto,keptId:''});
   existingIds.add(id);
  });
  return out;
 }

 /*PARSE_START*/
 function parseWhen(src, nowD){
  let s = ' ' + src + ' ', date = null, time = null, bareDay = false, amb = false, repeat = '없음', rdays = [], allday = false, cmd = false, warn = '', tail = '', show = null, bump = false;
  /* v3.220: 말로 넣을 때 붙는 부탁말(「일정으로 등록해 줘」)은 제목에서 빼고, 부탁이 있었다는 것만 기억 */
  { const C = /\s*(?:(?:일정|스케줄|캘린더)(?:으로|에다|에|을)?\s*)?(?:등록|저장|추가|기록|넣어|잡아|적어)\s*(?:해|좀)?\s*(?:줘|주세요|줄래|주라|놔\s*줘|둬)\s*[.!~]*\s*$|\s*(?:일정|스케줄)(?:으로|에)\s*(?:등록|저장|추가)(?:해)?\s*[.!~]*\s*$/; if (C.test(s)){ const r = s.replace(C, ' '); if (r.trim()){ s = r; cmd = true; } } }
  /* v3.220: 같은 시를 고쳐 말한 경우(「9시 … 오전 9시 반」)는 더 자세한 쪽만 남긴다 */
  { const T = /(오전|오후|아침|새벽|저녁|밤|낮)?\s*(\d{1,2})\s*시(?!간)\s*(?:(\d{1,2})\s*분|(반))?/g; const ms = [...s.matchAll(T)];
   if (ms.length > 1 && ms.every(m => m[2] === ms[0][2])){ const sc = m => (m[1] ? 2 : 0) + (m[3] || m[4] ? 1 : 0); let best = ms[0]; ms.forEach(m => { if (sc(m) >= sc(best)) best = m; });
    let out = '', last = 0; ms.forEach(m => { out += s.slice(last, m.index) + (m === best ? m[0] : ' '); last = m.index + m[0].length; }); s = out + s.slice(last); } }
  const take = (re, fn) => { const m = s.match(re); if (!m) return false; const before = s; s = s.replace(m[0], ' '); if (fn(m) === false) { s = before; return false; } return true; };
  const validYMD = (y, mo, d) => { const x = new Date(y, mo - 1, d); return mo >= 1 && mo <= 12 && d >= 1 && x.getFullYear() === y && x.getMonth() === mo - 1 && x.getDate() === d; };
  const t0 = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate());
  const idx = '일월화수목금토';
  /* v3.342: 한글 숫자(세 시, 열흘 뒤), 낼·내일모레 */
  { const H = {한:1,두:2,세:3,네:4,다섯:5,여섯:6,일곱:7,여덟:8,아홉:9,열:10,열한:11,열두:12}, HR = '열한|열두|다섯|여섯|일곱|여덟|아홉|한|두|세|네|열', D = {하루:1,이틀:2,사흘:3,나흘:4,닷새:5,엿새:6,이레:7,여드레:8,아흐레:9,열흘:10,보름:15,일주일:7};
   s = s.replace(new RegExp('(^|\\s|오전|오후|아침|새벽|저녁|밤|낮)(' + HR + ')\\s?시(?=\\s|반|에\\s|까지|부터|쯤)', 'g'), (_, a, h) => a + H[h] + '시')
    .replace(new RegExp('(\\s)(' + HR + ')\\s?(시간|달|주)(?=\\s*(?:반\\s*)?(?:뒤|후|있다가))', 'g'), (_, a, h, u) => a + H[h] + u)
    .replace(/(\d{1,2})\s*시간\s*반(?=\s*(?:뒤|후|있다가))/, '$1시간 30분 ')
    .replace(new RegExp('(\\s)(' + Object.keys(D).join('|') + ')(?=\\s*(?:뒤|후)(?:\\s|에))'), (_, a, d) => a + D[d] + '일')
    .replace(/내일\s?모레/, '모레').replace(/(\s)낼(?=\s)/, '$1내일'); }
  const add = (d,n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const p2 = n => String(n).padStart(2,'0');
  take(/매일/, () => repeat = '매일');
  take(/평일/, () => repeat = '평일');
  /* v3.342: 「매달 25일」「매월 말일」 — 그 날이 없는 달은 마지막 날. 시작일은 날짜가 그대로인 달로 잡고, 보여 주는 날(show)은 처음 돌아오는 날 */
  take(/매(?:월|달)(?:\s*(?:(\d{1,2})\s?일(?!\s*(?:뒤|후))|(말일|마지막\s?날)))?/, m => { repeat = '매월'; const n = m[2] ? 31 : +m[1]; if (!m[2] && !m[1]) return; if (n < 1 || n > 31) return false;
   const at = i => { const y = t0.getFullYear(), mo = t0.getMonth() + i, dim = new Date(y, mo + 1, 0).getDate(); return new Date(y, mo, Math.min(n, dim)); }; let i = at(0) >= t0 ? 0 : 1; show = at(i); while (at(i).getDate() !== n) i--; date = at(i); });
  const onDays = L => { rdays = L; for (let i = 0; i < 7; i++) if (L.includes(idx[add(t0, i).getDay()])){ date = add(t0, i); return; } };
  let weekly = take(/매주\s*((?:[월화수목금토일](?:요일)?\s*[,·과와\/]?\s*){2,})(?=\s|에|마다|은\s|는\s|\d|$)/, m => { const L = [...new Set(m[1].replace(/요일/g, '').match(/[월화수목금토일]/g))]; if (L.length < 2 || !/\s$/.test(m[1]) && /^[가-힣]/.test(s.slice(s.indexOf(m[0]) + m[0].length))) return false; repeat = '매주'; onDays(L); })
   || take(/매주\s*주말(?:마다)?|주말마다/, () => { repeat = '매주'; onDays(['토', '일']); }) || take(/([월화수목금토일])요일마다/, m => { repeat = '매주'; onDays([m[1]]); }) || take(/매주/, () => { repeat = '매주'; });
  take(/하루\s?종일|종일/, () => allday = true);
  /* v3.211: 「30분 뒤」「2시간 후」「3일 후」「2주 뒤」「다음달 5일」 */
  const nowMin = nowD.getHours() * 60 + nowD.getMinutes();
  const relMin = n => { const m = nowMin + n; date = add(t0, Math.floor(m / 1440)); time = p2(Math.floor(m % 1440 / 60)) + ':' + p2(m % 60); };
  take(/(\d{1,2})\s*시간\s*(?:(\d{1,2})\s*분\s*)?(?:뒤|후|있다가)/, m => relMin(+m[1] * 60 + (+m[2] || 0)));
  if (!time) take(/(\d{1,3})\s*분\s*(?:뒤|후|있다가)/, m => relMin(+m[1]));
  if (!date) take(/(\d{1,3})\s*일\s*(?:뒤|후)/, m => { date = add(t0, +m[1]); });
  if (!date) take(/(\d{1,2})\s*주\s*(?:일\s*)?(?:뒤|후)/, m => { date = add(t0, +m[1] * 7); });
  if (!date) take(/(\d{1,2})\s*(?:개월|달)\s*(?:뒤|후)/, m => { const y = t0.getFullYear(), mo = t0.getMonth() + +m[1]; date = new Date(y, mo, Math.min(t0.getDate(), new Date(y, mo + 1, 0).getDate())); });
  /* v3.342: 해를 적은 날짜, 여러 날(첫날만 넣고 끝나는 날은 제목에) */
  if (!date) take(/(\d{4}|내년|올해|작년)\s?년?\s?(\d{1,2})\s?월\s?(\d{1,2})\s?일/, m => { const y = {내년: 1, 올해: 0, 작년: -1}[m[1]], Y = y == null ? +m[1] : t0.getFullYear() + y; if (!validYMD(Y, +m[2], +m[3])) return false; date = new Date(Y, m[2] - 1, +m[3]); });
  if (!date) take(/(\d{4})[.\/]\s?(\d{1,2})[.\/]\s?(\d{1,2})\.?(?!\d)/, m => { if (!validYMD(+m[1], +m[2], +m[3])) return false; date = new Date(+m[1], m[2] - 1, +m[3]); });
  { const R = '\\s*(?:부터|~|-)\\s*(?:(\\d{1,2})(?:\\s?월\\s?|\\/))?(\\d{1,2})(?!\\d|\\s?시|:|\\/)\\s?일?\\s*(?:까지)?';
   const range = (mo, a, b) => { tail = ' (~' + (b[0] || mo) + '/' + b[1] + ')'; warn = '여러 날은 첫날에만 넣어요'; };
   if (!date) take(new RegExp('(\\d{1,2})(?:\\s?월\\s?(\\d{1,2})\\s?일|\\/(\\d{1,2}))' + R), m => { if (md([0, m[1], m[2] || m[3]]) === false) return false; range(m[1], 0, [m[4], m[5]]); });
   else take(/^(.*?)\s(?:부터|~)\s*(?:(\d{1,2})(?:\s?월\s?|\/))?(\d{1,2})\s?일\s*(?:까지)?/, m => { s = ' ' + m[1] + s.replace(m[0], ''); range(date.getMonth() + 1, 0, [m[2], m[3]]); }); }
  if (!date) take(/(다음|담|이번)\s?달\s*(\d{1,2})\s?일/, m => { const off = /이번/.test(m[1]) ? 0 : 1, y = t0.getFullYear(), mo = t0.getMonth() + off + 1, yy = y + Math.floor((mo - 1) / 12), mm = (mo - 1) % 12 + 1; if (!validYMD(yy, mm, +m[2])) return false; date = new Date(yy, mm - 1, +m[2]); });
  function md(m){ const mo = +m[1], dd = +m[2]; for (let y = t0.getFullYear(); y <= t0.getFullYear() + 8; y++){ if (validYMD(y, mo, dd)){ const c = new Date(y, mo - 1, dd); if (c >= t0){ date = c; return; } } } return false; }
  take(/(\d{4})-(\d{1,2})-(\d{1,2})/, m => { if (!validYMD(+m[1], +m[2], +m[3])) return false; date = new Date(+m[1], +m[2]-1, +m[3]); });
  if (!date) take(/(\d{4}\s?년\s?)?(\d{1,2})\s?월\s?(\d{1,2})\s?일/, m => m[1] ? false : md([0, m[2], m[3]]));
  if (!date) take(/(\d{1,2})\/(\d{1,2})(?!\d|\/|\s*(?:단원|학기|권|쪽|장|페이지|회|배|인분|컵|개|분량|정도))/, md);
  if (!date) take(/(오늘|내일|모레|글피|그저께|그제|어제)/, m => date = add(t0, {오늘:0, 내일:1, 모레:2, 글피:3, 어제:-1, 그제:-2, 그저께:-2}[m[1]]));
  if (!date) take(/(이번\s?주?|다음\s?주?|담주)\s?주말/, m => { date = add(t0, -((t0.getDay() + 6) % 7) + 5 + (/다음|담/.test(m[1]) ? 7 : 0)); if (date < t0) date = t0; });
  if (!date && !weekly) take(/(\s)(\d{1,2})\s?일(?=\s|에\s|까지)(?!\s*(?:뒤|후|간|동안|연속|치|챌린지|차))/, m => { const n = +m[2]; if (n < 1 || n > 31 || /월$/.test(m.input.slice(0, m.index))) return false; for (let i = 0; i < 12; i++) if (validYMD(t0.getFullYear() + Math.floor((t0.getMonth() + i) / 12), (t0.getMonth() + i) % 12 + 1, n)){ const c = new Date(t0.getFullYear(), t0.getMonth() + i, n); if (c >= t0){ date = c; return; } } return false; });
  if (!date) take(/(다다음\s?주|다음\s?주|담주|이번\s?주|지난\s?주)?\s*([일월화수목금토])요일(?=\s|에|까지|부터|날|은|는|\d|,)/, m => {
   const i = idx.indexOf(m[2]);
   if (weekly) rdays = [m[2]];
   const monday = add(t0, -((t0.getDay() + 6) % 7)), wi = (i + 6) % 7;   /* v3.211: 한 주는 월~일 (이번주 일요일 = 다가오는 일요일) */
   if (m[1] && /다다음|지난/.test(m[1])) date = add(monday, (/지난/.test(m[1]) ? -7 : 14) + wi);
   else if (m[1] && /다음|담/.test(m[1])) date = add(monday, 7 + wi);
   else if (m[1]) date = add(monday, wi);
   else { date = add(t0, (i - t0.getDay() + 7) % 7); bareDay = true; }
  });
  const mk = (mark, h) => { h = +h; mark = mark || '';
   if (/밤/.test(mark)) { if (h === 12) h = 0; else if (h < 12 && h >= 6) h += 12; }
   else if (/오후|저녁/.test(mark)) { if (h < 12) h += 12; }
   else if (/오전|아침|새벽/.test(mark)) { if (h === 12) h = 0; }
   else if (/낮/.test(mark)) { if (h < 6) h += 12; }
   else if (h >= 1 && h <= 6) h += 12;
   return h % 24; };
  take(/정오/, () => time = '12:00');
  take(/자정/, () => { time = '00:00'; bump = true; });
  if (!time && !take(/(오전|오후|아침|새벽|저녁|밤|낮)?\s*(\d{1,2}):(\d{2})/, m => { let h = +m[2]; const mi = +m[3]; if (h > 24 || mi > 59 || (h === 24 && mi > 0)) return false; if (m[1] || m[2].length === 1){ if (h === 24 || /밤/.test(m[1] || '') && (h === 12 || h < 6)) bump = true; h = mk(m[1], h); } else if (h === 24) bump = true; time = p2(h % 24) + ':' + p2(mi); }))
   if (!time) take(/(오전|오후|아침|새벽|저녁|밤|낮)?\s*(\d{1,2})\s*시(?!간)\s*(?:(\d{1,2})\s*분|(반))?/, m => { const raw = +m[2], mi = m[4] ? 30 : (m[3] ? +m[3] : 0); if (raw > 24 || mi > 59) return false; if (raw === 24 || /밤/.test(m[1] || '') && (raw === 12 || raw < 6)) bump = true; let h = mk(m[1], raw); if (!m[1] && raw >= 5 && raw <= 6 && /기상|일어나|출근|등교|조깅|산책/.test(src)) h = raw; if (!m[1] && raw >= 1 && raw <= 11) amb = true; time = p2(h) + ':' + p2(mi); });
  /* v3.342: 「오늘 자정」「내일 밤 12시」「오늘 밤 1시」는 그 날 밤이 지난 뒤, 달력으로는 다음 날 */
  if (bump && date && repeat === '없음') date = add(date, 1); else bump = false;
  if (time) take(/\s(?:부터|~|-)\s*((?:오전|오후|아침|새벽|저녁|밤|낮)?\s*\d{1,2}(?:\s?시(?:\s*(?:\d{1,2}\s?분|반))?|:\d{2}))\s*(?:까지)?/, m => { tail += ' (~' + m[1].trim() + ')'; });
  /* v3.211: 오늘(또는 오늘 요일)인데 이미 지난 시각이면 → 오전/오후가 안 정해진 시각은 12시간 뒤로, 그래도 지났고 요일만 말했으면 다음 주로 */
  if (date && time && repeat === '없음' && +date === +t0){ let tm = +time.slice(0, 2) * 60 + +time.slice(3);
   if (tm < nowMin && amb){ const alt = (tm + 720) % 1440; if (alt > nowMin && tm < 720){ tm = alt; time = p2(Math.floor(tm / 60)) + ':' + time.slice(3); } }
   if (tm < nowMin && bareDay) date = add(date, 7); }
  if (date) take(/(\s)([일월화수목금토])요일(?=\s)/, m => { if (idx[(show || date).getDay()] !== m[2]) warn = warn || '날짜와 요일이 서로 달라요'; return !warn; });
  let title = s.replace(/\s+/g, ' ').trim().replace(/^(에는|에서|에|까지)\s+/, '').replace(/\s+(에|까지)$/, '').trim(); if (title && tail) title += tail;
  /* v3.342: 알아듣지 못한 날짜 말이 제목에 남았으면 말없이 저장하지 않고 한 번 묻는다 */
  { const W = [[/음력/, '음력은 아직 바꾸지 못해요'], [/매년|해마다/, '「매년」은 아직 못 해서 한 번만 넣어요'], [/격주|\d\s?주마다|\d\s?일마다|매\s?분기/, '이 반복은 아직 못 해서 한 번만 넣어요'], [/\d{1,2}\s?월\s?\d{1,2}\s?일|\d{4}[.\/-]\d|\d{4}\s?년/, date ? '날짜가 더 적혀 있어요' : '달력에 없는 날짜예요'], [/(다음|이번|지난|담)\s?(주|달)|(내|작|올)년|한\s?달|주말/, date ? '' : '며칠인지 적어 주세요'], [/설날|추석|크리스마스|성탄절|어린이날|어버이날/, date ? '' : '며칠인지 적어 주세요'], [/(^|\s)\d{1,2}\.\d{1,2}(?=\s|$)/, date ? '' : '「1월 7일」처럼 적어 주세요'], [/(^|\s)[월화수목금토일]{2,}(?=\s*\d)/, date ? '' : '되풀이하려면 「매주」를 붙여 주세요'], [/\d\s?[가-힣]{0,2}\s?(뒤|후)(?=\s|에|$)/, date || time ? '' : '언제인지 적어 주세요'], [/\d{1,2}\s?시(?!간)(?:\s|$|\d|반)/, time ? '시각이 두 개예요' : '없는 시각이에요']];
   if (!warn) for (const [r, w] of W) if (w && r.test(title.replace(tail, ''))){ warn = w; break; }
   if (!warn && date && date < t0 && repeat === '없음') warn = '이미 지난 날짜예요'; if (!warn && bump) warn = '밤 12시가 지난 뒤라 다음 날로 넣어요'; }
  const hasWhen = !!(date || time || allday || repeat !== '없음');
  return {date, time, allday, repeat, rdays, title, hasWhen, cmd, warn, show};
 }
 /*PARSE_END*/

 const extractTags = text => [...new Set((text.match(/#[^\s#]+/g) || []).map(x => x.slice(1)))];
 const stripTags = text => { const r = text.replace(/#[^\s#]+/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); return r || text.trim(); };

 function occursOn(s, day){
  const base = new Date(`${s.date}T00:00:00`), target = new Date(`${dkey(day)}T00:00:00`);
  if (Number.isNaN(base.getTime()) || target < base) return false;
  const r = s.repeat || '없음';
  if (r === '없음') return s.date === dkey(day);
  if (r === '매일') return true;
  if (r === '평일') return ![0,6].includes(target.getDay());
  if (r === '매주') { const days = Array.isArray(s.repeatDays) && s.repeatDays.length ? s.repeatDays : [DAYS[base.getDay()]]; return days.includes(DAYS[target.getDay()]); }
  if (r === '매월') { const dim = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate(); return Math.min(base.getDate(), dim) === target.getDate(); }
  return false;
 }
 const itemsOn = day => schedules.filter(s => occursOn(s, day)).sort((a,b) => (a.time ? tmin(a.time) : -1) - (b.time ? tmin(b.time) : -1));
 const isDone = (s, day) => !!done[s.id + '|' + dkey(day)];
 /* 놓친 일정: 시간이 지났는데 완료하지 않은 것. 반복 일정은 '오늘 것'만 놓친 것으로 쳐요 */
 const isOneOff = s => !s.repeat || s.repeat === '없음';
 function isMissed(s, day, now){
  if (isDone(s, day)) return false;
  if (String(s.id).startsWith('lib-')) return false;   /* v3.258 도서관 휴무일은 알림용이라 놓친 일정이 아님 */
  const td = midnight(now);
  if (!isOneOff(s) && !sameDay(day, td)) return false;
  if (s.time) return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, tmin(s.time)) < now;
  return midnight(day) < td;
 }
 function missedList(now){
  const out = [], td = midnight(now);
  for (let i = 0; i <= 30; i++){ const day = addDays(td, -i); itemsOn(day).slice().reverse().forEach(s => { if (isMissed(s, day, now)) out.push({s, day}); }); }
  return out;
 }
 /* 놓친 일정을 오늘/내일로 연기. 반복 일정은 이번 회차만 넘기고(원본은 그대로) 새 일정을 따로 만든다 */
 function postponeMissed(s, day, off){
  const now = new Date(), target = addDays(midnight(now), off);
  let time = s.time || '', note = '';
  if (off === 0 && time && tmin(time) < now.getHours() * 60 + now.getMinutes()){ time = ''; note = ' (이미 지난 시각이라 종일로)'; }
  if (isOneOff(s)){ s.date = dkey(target); s.time = time; }
  else {
   done[s.id + '|' + dkey(day)] = true; save(K.done, done);
   schedules.push({id: uid(), title: s.title, date: dkey(target), time, repeat: '없음', repeatDays: [], remind: s.remind || '', rint: s.rint || '', rcnt: s.rcnt || ''});
  }
  saveSch(); refreshAll(); toast((off ? '내일' : '오늘') + '로 연기했어요' + note, 3600);
 }
 const relDate = d => { const t = midnight(new Date()), diff = Math.round((midnight(d) - t) / 86400000);
  const w = `(${DAYS[d.getDay()]})`; return diff === 0 ? '오늘' + w : diff === 1 ? '내일' + w : diff === 2 ? '모레' + w : diff === -1 ? '어제' + w : `${d.getFullYear() !== t.getFullYear() && Math.abs(diff) > 60 ? d.getFullYear() + '년 ' : ''}${d.getMonth()+1}/${d.getDate()}${w}`; };
 function ago(iso){
  const d = new Date(iso), now = new Date(), diffMin = Math.floor((now - d) / 60000);
  if (diffMin < 1) return '방금'; if (diffMin < 60) return diffMin + '분 전';
  const days = Math.round((midnight(now) - midnight(d)) / 86400000);
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (days === 0) return '오늘 ' + fmtT(hm); if (days === 1) return '어제 ' + fmtT(hm); if (days < 31) return days + '일 전';
  return `${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()}`;
 }

 /* ---------- 링 ---------- */
 /* v3.178: 기억의 점 설정(설정 › 🧠 기억의 점). 이 기기에만 저장 */
 const DOTS_DEF = {fade: 65, guide: 13, light: 0, gap: 100, hourR: 68, size: 100, subCol: 0};
 const DOTS_SET = [['fade', '지난 줄이 희미해지는 정도', 40, 95, 1, v => v + '% 남김'], ['guide', '줄 안내선 진하기', 0, 40, 1, v => v ? v + '%' : '끔'], ['light', '점 색 연하게', 0, 80, 5, v => v ? v + '%' : '원래 색'],
  ['gap', '줄 간격', 50, 200, 10, v => v + '%'], ['hourR', '시 링 크기(반지름)', 60, 80, 1, v => v + (v === 80 ? ' (예전 크기)' : '')], ['size', '점 크기', 50, 200, 10, v => v + '%']];
 let dotsCfg = Object.assign({}, DOTS_DEF, load('orbital_dots_v1', {}) || {});
 const SUB_COL = ['#3f8ef0', '#2bb3c0', '#7a6cf0', '#e0609a', '#f08a3f', '#4caf6a', '#8a96a8'];
 const lightCol = (c, p) => { const m = /^#([0-9a-f]{6})$/i.exec(String(c).trim()); if (!m || !p) return c; const n = parseInt(m[1], 16), f = p / 100, ch = sh => Math.round(((n >> sh) & 255) + (255 - ((n >> sh) & 255)) * f); return `rgb(${ch(16)},${ch(8)},${ch(0)})`; };
 let ringHits = [];
 /* v3.279: 🪐 원자 시계(atom.js). 이 기기에만 저장. on=0 이면 예전 링 시계 */
 const ATOM_DEF = {on: 1, line: 1, ray: 1, lap: 1, sway: 50, size: 80, dust: 20, text: 'spin', tgap: 8, flow: 100, jet: 5, turn: 20, dir: -1, bend: 100, puls: 70, beat: 5, v: 3};
 const ATOM_DIR = [[-1, '물뿌리개처럼'], [1, '시곗바늘처럼']];
 const ATOM_TEXT = [['spin', '전자 스핀 (돌면서 보임)'], ['glow', '은은한 깜빡임'], ['off', '글자 없이']];
 const ATOM_SET = [['lap', '구가 한 바퀴 도는 시간', .5, 10, .5, v => v + '분'], ['sway', '둥실거리는 정도', 0, 100, 10, v => v ? v + '%' : '멈춤'], ['size', '구 크기', 50, 100, 5, v => v + '%'], ['tgap', '구의 글자가 바뀌는 간격', 4, 20, 1, v => v + '초'], ['dust', '월·주·시 궤도 진하기 (별 먼지)', 0, 160, 10, v => v ? v + '%' : '끔'],
  ['flow', '기억의 선 진하기', 0, 150, 10, v => v ? v + '%' : '끔'], ['jet', '핵에서 끝까지 날아가는 시간', 0, 10, 1, v => v ? v + '초' : '0초 (뿜지 않음)'], ['turn', '기억의 선이 한 바퀴 도는 시간', 0, 20, 1, v => v ? v + '초' : '0초 (돌지 않음)'], ['bend', '선의 휘어짐', 0, 100, 5, v => v ? v + '%' : '곧은 선'],
  ['puls', '분사 각도 맥동', 0, 100, 10, v => v ? v + '%' : '끔'], ['beat', '좁아졌다 넓어지는 시간', 0, 20, 1, v => v ? v + '초' : '0초 (각도 그대로)']];
 let atomCfg = (() => { const o = load('orbital_atom_v1', {}) || {}; if (!(o.v >= 2)) delete o.size; if (!(o.v >= 3)) delete o.dust; return Object.assign({}, ATOM_DEF, o, {v: 3}); })();   /* v3.280: 구 크기 기준이 바뀌어 옛 값은 버림. v3.311: 기억의 선이 돋보이게 별 먼지는 새 기본값부터 */
 const atomOn = () => !!(window.ATOM && atomCfg.on);
 function atomPaint(){ document.documentElement.setAttribute('data-clock', atomOn() ? 'atom' : 'ring'); if (window.ATOM) ATOM.set({on: atomOn() && (stgAtClock() || !!orbSlot), cfg: atomCfg}); }
 /* v3.312: 설정 미리보기. 시계 그림을 하나 더 그리지 않고, 원자 시계·기억의 점 설정을 펼친 동안 그 안으로 옮겨 온다 */
 let orbSlot = null;
 function orbPreview(slot){ if (slot === orbSlot) return; orbSlot = slot; const w = $('orbWrap'), els = [$('atomCv'), $('ringSvg')]; if (slot) slot.append(...els); else w.prepend(...els); atomPaint(); }
 const stgAtClock = () => !$('orbWrap').classList.contains('stg-off');
 /* 일정과 기억의 점을 원자 시계의 자리(궤도 k: 0=시 24시간, 1=주 토요일부터, 2=월 1월부터 · f=한 바퀴 안의 자리)로 바꿔 넘긴다 */
 function renderAtom(){
  const now = new Date(), nowT = now.getTime(), td = midnight(now), items = [], wi = (now.getDay() + 1) % 7, H24 = 864e5;
  const put = (s, day) => { if (!s.time) return; const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, tmin(s.time)), t = at.getTime(), dn = isDone(s, day), ms = isMissed(s, day, now), td0 = sameDay(day, td), e = t - nowT, mf = tmin(s.time) / 1440;
   let k, f; if (td0 || (e >= 0 && e < H24)){ k = 0; f = mf; }
   else if (e < 7 * H24){ if (s.repeat === '매일' || s.repeat === '평일') return; k = 1; f = ((day.getDay() + 1) % 7 + mf) / 7; }
   else { k = 2; f = (day.getMonth() + (day.getDate() - 1 + mf) / new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate()) / 12; }
   items.push({k, f, t, s: dn ? 'done' : ms ? 'miss' : '', tip: (td0 ? '' : `${day.getMonth() + 1}/${day.getDate()} (${DAYS[day.getDay()]}) `) + fmtT(s.time) + ' ' + s.title + '  ' + (dn ? '✓ 완료' : ms ? '⚠ 놓침' : e < 0 ? '지남' : '예정')}); };
  for (let d = -wi; d <= 7; d++){ const day = addDays(td, d); itemsOn(day).forEach(s => { if (new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, tmin(s.time)).getTime() - nowT < 7 * H24) put(s, day); }); }
  schedules.forEach(s => { if (!isOneOff(s) || !s.time) return; const day = new Date(s.date + 'T00:00:00'), t = day.getTime() + tmin(s.time) * 6e4; if (t - nowT >= 7 * H24 && t - nowT < 340 * H24) put(s, day); });
  /* 기억의 점: 시 궤도 7줄(하루씩), 주 궤도 7줄(주), 월 궤도 7줄(전기기사 과목). 바깥 줄일수록 예전 */
  const mem = [[], [], []], th = ((curStore === 'rec' ? themes : (storeStash.rec ? storeStash.rec.themes : [])) || []).find(x => x.name === '전기기사'), subs = th ? th.topics.slice(0, 7).map(x => x.name) : [], wE = addDays(now, -wi).getTime() + 7 * H24, FADE = dotsCfg.fade / 100;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  /* 줄을 맞추면 바둑판처럼 보여서 별 먼지처럼 흩는다. 기록마다 정해진 만큼만 비켜나므로 볼 때마다 자리가 바뀌지는 않는다 */
  const rn = (s, n) => { let h = 2166136261 ^ n * 7919; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const gs = (s, n) => Math.sqrt(-2 * Math.log(1 - rn(s, n) * .97)) * Math.cos(2 * Math.PI * rn(s, n + 50));
  const dot = (i, k, f, t, r, tag) => { const z = r.id + '·' + i, q = rn(z, 5), g = dotsCfg.gap / 100;
   mem[i].push({k, f: (f + gs(z, 1) * [.009, .01, .017][i] + 1) % 1, w: t, o: (1.5 + k * 1.3 + gs(z, 2) * 5.5) * g, a: .9 * (.45 + .55 * rn(z, 3)) * (i === 2 ? 1 : Math.pow(FADE, k)) * (1 - dotsCfg.light / 130), r: (.45 + .85 * q * q) * dotsCfg.size / 100, c: i === 2 && dotsCfg.subCol ? rgb(SUB_COL[k]) : null, t: `🧠 ${tag}${String(r.q || '기록').replace(/\s+/g, ' ').slice(0, 30)}`}); };
  (realRecs() || []).forEach(r => { const t = new Date(r.created || r.updated || 0).getTime(); if (!Number.isFinite(t) || !t || t > nowT + 6e4) return; const d = new Date(t), mf = (d.getHours() * 60 + d.getMinutes()) / 1440;
   const kd = Math.round((td - midnight(d)) / H24); if (kd >= 0 && kd < 7) dot(0, kd, mf, t, r, kd ? `${kd}일 전 · ` : '');
   const kw = Math.floor((wE - t) / (7 * H24)); if (kw >= 0 && kw < 7) dot(1, kw, Math.min(.999, (t - (wE - (kw + 1) * 7 * H24)) / (7 * H24)), t, r, kw ? `${kw}주 전 · ` : '');
   if (th && nowT - t < 365 * H24 && r.cat && r.cat.t === th.name){ const k = subs.indexOf(r.cat.p); if (k >= 0) dot(2, k, (d.getMonth() + (d.getDate() - 1 + mf) / new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()) / 12, t, r, subs[k] + ' · '); } });
  mem.forEach((m, i) => { m.sort((a, b) => b.w - a.w); mem[i] = m.slice(0, 250); });
  /* 기억의 선: 금빛 갈래=기록, 은빛 갈래=복습하며 다시 떠올린 기억. 요즘 것일수록 크고 환하다. 방금 적은 것은 핵에서 새로 솟는다 */
  const rec = [[], []], rv = (curStore === 'rec' ? revSt : (storeStash.rec ? storeStash.rec.revSt : {})) || {}, num = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 1e9; return h; };
  const fly = (a, r, t, tag) => rec[a].push({h: num(r.id), w: t, u: Math.min(1, Math.log1p(Math.max(0, nowT - t) / H24) / Math.log(366)), fresh: nowT - t < 12e4, t: `${a ? '🔁 다시 떠올림' : '✨ 기록'} · ${tag}${String(r.q || '기록').replace(/\s+/g, ' ').slice(0, 30)}`});
  (realRecs() || []).forEach(r => { const t = new Date(r.created || r.updated || 0).getTime(); if (t && t <= nowT + 6e4) fly(0, r, t, ago(t) + ' · ');
   const s = rv[r.id]; if (s && s.d && s.n){ const b = new Date(s.d + 'T00:00:00'); b.setDate(b.getDate() - (s.i | 0)); const bt = b.getTime(); if (bt && bt <= nowT) fly(1, r, bt, (nowT - bt < H24 ? '오늘' : Math.floor((nowT - bt) / H24) + '일 전') + ' · '); } });
  rec.forEach((m, i) => { m.sort((a, b) => b.w - a.w); rec[i] = m.slice(0, 90); });
  ATOM.set({items, mem, rec, look: ui.mode});
 }
  function renderRing(){
   if (atomOn()){ ringHits = []; if ($('ringSvg').firstChild) $('ringSvg').innerHTML = ''; atomPaint(); renderAtom(); return; }
   const CVR = n => (getComputedStyle(document.documentElement).getPropertyValue(n) || '').trim();
   const now = new Date(), cx = 160, cy = 160, Y = now.getFullYear(), M = now.getMonth();
  const nowMin = now.getHours()*60 + now.getMinutes(), tf = nowMin / 1440;
  const wi = (now.getDay() + 1) % 7;                     /* 주 링은 토요일부터: 토=0 … 금=6 */
  const dim = new Date(Y, M+1, 0).getDate();
  const rings = [
    {r:+dotsCfg.hourR || 68,  frac:(nowMin % 720)/720, col:CVR('--ring0') || '#35a9f5', n:12},
    {r:103, frac:(wi + tf)/7, col:CVR('--ring1') || '#39d5e2', n:7},
    {r:126, frac:(M + (now.getDate()-1 + tf)/dim)/12, col:CVR('--ring2') || '#6fc3f0', n:12}
  ];
  const pt = (r,f,i = 0,off = 0) => { let rr; if (ui.theme === 'taegeuk'){ const SP = [[70,92],[92,114],[114,136]][i] || [r,r]; rr = SP[0] + (SP[1] - SP[0])*f + off; } else rr = r + off; const a = f*2*Math.PI - Math.PI/2; return [cx + rr*Math.cos(a), cy + rr*Math.sin(a)]; };
  const dots = [[],[],[]]; ringHits = [];
  const put = (i, f, at, s, day) => dots[i].push({f, past: at < now, done: isDone(s, day), miss: isMissed(s, day, now), lab: (i === 0 ? '' : `${day.getMonth() + 1}/${day.getDate()} `) + fmtT(s.time) + ' ' + s.title});
  const atTime = (day, s) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, tmin(s.time));
  const half = Math.floor(nowMin / 720);                 /* 0=오전, 1=오후 */
  itemsOn(now).forEach(s => { if (s.time && Math.floor(tmin(s.time) / 720) === half) put(0, (tmin(s.time) % 720)/720, atTime(now, s), s, now); });
  for (let d=0; d<7; d++){ const day = addDays(now, d - wi); itemsOn(day).forEach(s => { if (s.time) put(1, (d + tmin(s.time)/1440)/7, atTime(day, s), s, day); }); }
  if (schedules.some(x => !x.repeat || x.repeat === '없음')) for (let m=0; m<12; m++){ const dm = new Date(Y, m+1, 0).getDate();
   for (let d=1; d<=dm; d++){ const day = new Date(Y, m, d); schedules.forEach(s => { if ((!s.repeat || s.repeat === '없음') && s.time && s.date === dkey(day)) put(2, (m + (d-1 + tmin(s.time)/1440)/dm)/12, atTime(day, s), s, day); }); } }
  const LAB = [
   ['12','1','2','3','4','5','6','7','8','9','10','11'],
   ['토','일','월','화','수','목','금'],
   ['1','2','3','4','5','6','7','8','9','10','11','12']
  ];
  const LAB2 = [   /* 구의 뒷면 글자: 시=로마자, 주=영어 요일, 월=영어 */
   ['Ⅻ','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ','Ⅶ','Ⅷ','Ⅸ','Ⅹ','Ⅺ'],
   ['SAT','SUN','MON','TUE','WED','THU','FRI'],
   ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC']
  ];
  const curIdx = [Math.floor((nowMin % 720)/60), wi, M];
  let g = '<defs><filter id="cblur" filterUnits="userSpaceOnUse" x="-15" y="-15" width="350" height="350"><feGaussianBlur stdDeviation="2.4"/></filter></defs>';
   rings.forEach((R, i) => {
    const C = 2*Math.PI*R.r;
    /* 링의 가는 선과 눈금은 그리지 않아요: 지나온 꼬리와 지금 점, 다음 칸 글자로 보여 줘요 */
    /* 지나간 시간: 지금 자리에서 멀어질수록 점점 엷어지는 꼬리 */
    const SEG = 56; let glow = '';
    for (let k = 0; k < SEG; k++){
     const f0 = R.frac * k / SEG, f1 = R.frac * (k + 1) / SEG;
     const t = (k + .5) / SEG;   /* 1=지금 가까운 구간 … 0=가장 오래된 구간 */
     const w = .5 + 3.6 * Math.pow(t, 1.7), o = .08 + .9 * Math.pow(t, 2.1);
     const [x0,y0] = pt(R.r, f0, i), [x1,y1] = pt(R.r, f1, i);
     g += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${R.col}" stroke-opacity="${o.toFixed(2)}" stroke-width="${w.toFixed(2)}"/>`;
     if (t > .45) glow += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${R.col}" stroke-opacity="${(.5 * Math.pow((t - .45) / .55, 2.2)).toFixed(2)}" stroke-width="${(w * 2.8).toFixed(2)}" stroke-linecap="round"/>`;
     if (t > .8) g += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="#fff" stroke-opacity="${(.9 * (t - .9) / .1).toFixed(2)}" stroke-width="${(w * .45).toFixed(2)}" stroke-linecap="round"/>`;
    }
    g += `<g filter="url(#cblur)">${glow}</g>`;
    /* 혜성 부스러기: 지금 점 뒤로 흩어지는 입자 */
    for (let q = 0; q < 16; q++){ /* 꼬리 부스러기: 꼬리 축을 따라 나선형으로 빙글빙글 돈다 (rAF가 갱신) */
     const ff = R.frac - (.005 + q * .0036 + (Math.sin(q * 7.31 + i) * .5 + .5) * .003), [cx0, cy0] = pt(R.r, ff, i, 0), [cx1, cy1] = pt(R.r, ff, i, 1);
     g += `<circle class="g3d" data-x="${cx0.toFixed(2)}" data-y="${cy0.toFixed(2)}" data-nx="${(cx1 - cx0).toFixed(3)}" data-ny="${(cy1 - cy0).toFixed(3)}" data-a="${(2.2 + q * .55).toFixed(2)}" data-ph="${(q * .95 + i).toFixed(2)}" data-r="${Math.max(.6, 1.9 - q * .08).toFixed(2)}" data-o="${Math.max(.15, .85 - q * .028).toFixed(2)}" cx="${cx0.toFixed(1)}" cy="${cy0.toFixed(1)}" r="1.2" fill="${q < 5 ? '#fff' : R.col}"/>`; }
   { const keep = dots[i].filter(o => o.miss || o.done || o.past), fut = dots[i].filter(o => !o.miss && !o.past && !o.done); let nx = null; fut.forEach(o => { const dd = (o.f - R.frac + 1) % 1; if (!nx || dd < nx.dd) nx = Object.assign({}, o, {dd}); }); dots[i] = keep.concat(nx ? [nx] : []); }
   dots[i].forEach(o => { const [x,y] = pt(R.r, o.f, i); ringHits.push({x, y, t: o.lab + '  ' + (o.done ? '✓ 완료' : o.miss ? '⚠ 놓침' : o.past ? '지남' : '예정')}); if (o.miss) g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i===2?3.2:3.9}" fill="#fff" stroke="#ff6b4a" stroke-width="1.9"/>`; else if (o.past || o.done) g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.9" fill="${o.done ? (CVR('--dot-done') || '#b9c3d3') : (CVR('--dot-past') || '#9db9d6')}" fill-opacity=".5"/>`; else g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.5" fill="#ffa94d" fill-opacity=".11"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.7" fill="#ffa94d" fill-opacity=".95"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.05" fill="#fff" fill-opacity=".95"/>`; });
    { /* v3.177 기억의 점: 링마다 동심원 줄. 시 링 14줄(반나절, 바깥=이전), 주 링 7줄(주, 바깥=지난주), 월 링 7줄(전기기사 과목 순서). 시·주는 지난 줄일수록 희미 */
     const nowT = now.getTime(), FADE = dotsCfg.fade / 100, mem = [];
     const hS = new Date(now.getFullYear(), now.getMonth(), now.getDate(), half ? 12 : 0).getTime() + 432e5, wE = addDays(now, -wi).getTime() + 7 * 864e5;
     const th = i === 2 ? ((curStore === 'rec' ? themes : (storeStash.rec ? storeStash.rec.themes : [])) || []).find(x => x.name === '전기기사') : null, subs = th ? th.topics.slice(0, 7).map(x => x.name) : [];
     (realRecs() || []).forEach(r => { const t = new Date(r.created || r.updated || 0).getTime(); if (!Number.isFinite(t) || !t || t > nowT + 6e4) return;
      if (i === 0){ const k = Math.floor((hS - t) / 432e5); if (k >= 0 && k < 14){ const d = new Date(t); mem.push({t, r, k, f: ((d.getHours() * 60 + d.getMinutes()) % 720) / 720}); } }
      else if (i === 1){ const k = Math.floor((wE - t) / 6048e5); if (k >= 0 && k < 7) mem.push({t, r, k, f: Math.min(.999, (t - (wE - (k + 1) * 6048e5)) / 6048e5)}); }
      else if (th && nowT - t < 365 * 864e5 && r.cat && r.cat.t === th.name){ const k = subs.indexOf(r.cat.p); if (k >= 0){ const d = new Date(t), dm = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); mem.push({t, r, k, f: (d.getMonth() + (d.getDate() - 1 + (d.getHours() * 60 + d.getMinutes()) / 1440) / dm) / 12}); } } });
     const GAP = [1.5, 3, 2.5][i] * dotsCfg.gap / 100, NR = [14, 7, 7][i], op = k => i === 2 ? 1 : Math.pow(FADE, k), sz = (i === 0 ? .8 : 1) * dotsCfg.size / 100, dc = k => lightCol(i === 2 && dotsCfg.subCol ? SUB_COL[k] : R.col, dotsCfg.light);
     if (ui.theme !== 'taegeuk') if (dotsCfg.guide) for (let k = 1; k < NR; k++) g += `<circle cx="${cx}" cy="${cy}" r="${(R.r + GAP * k).toFixed(2)}" fill="none" stroke="${dc(k)}" stroke-opacity="${(dotsCfg.guide / 100 * op(k)).toFixed(3)}" stroke-width=".35"/>`;
     mem.sort((a, b) => b.k - a.k || a.t - b.t).slice(-400).forEach(o => { const [mx, my] = pt(R.r, o.f, i, GAP * o.k), a2 = op(o.k);
      { const tag = i === 2 ? subs[o.k] + ' · ' : o.k ? (i === 0 ? `반나절 ${o.k}번 전 · ` : `${o.k}주 전 · `) : ''; ringHits.push({x: mx, y: my, t: `🧠 ${tag}${String(o.r.q || '기록').replace(/\s+/g, ' ').slice(0, 30)}`}); }
      g += `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="${(2.1 * sz).toFixed(2)}" fill="${dc(o.k)}" fill-opacity="${(.14 * a2).toFixed(3)}"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="${(.9 * sz).toFixed(2)}" fill="${dc(o.k)}" fill-opacity="${(.95 * a2).toFixed(3)}"/>`; });
    }
    const [px,py] = pt(R.r, R.frac, i);
    g += `<defs><radialGradient id="chd${i}"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".22" stop-color="${R.col}" stop-opacity=".85"/><stop offset=".6" stop-color="${R.col}" stop-opacity=".22"/><stop offset="1" stop-color="${R.col}" stop-opacity="0"/></radialGradient></defs>`;
    g += `<circle class="live" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="22" fill="url(#chd${i})"/>`;
    g += `<circle class="live" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5.4" fill="#fff"/><circle class="live" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="8" fill="none" stroke="#fff" stroke-opacity=".58" stroke-width=".9"/>`;
  });
  /* 링 글자: 다음 칸 하나만. 시=12,1,2…11(오전/오후 12시간), 주=월~일, 월=JAN FEB … */
  rings.forEach((R, i) => {
   const k = (curIdx[i] + 1) % R.n, ch = LAB[i][k], f = (k + .5) / R.n;   /* 다음 칸 한 곳의 글자만, 링 위의 둥근 구 안에 */
   const [px0, py0] = pt(R.r, f, i), rad = i === 2 ? 13.5 : 11.5, fs = i === 2 ? 10 : 12, id = 'sph' + i;
   { /* 레이저 선: 지금 점에서 다음 구까지 링을 따라 */
    const rcN = Math.hypot(px0 - cx, py0 - cy), fN = f >= R.frac ? f : f + 1, f0 = R.frac + 8 / (2 * Math.PI * rcN), f1 = fN - (rad + 1) / (2 * Math.PI * rcN);
    if (f1 > f0){ let d = ''; const N = Math.max(6, Math.ceil((f1 - f0) * 90)); for (let q = 0; q <= N; q++){ const [lx, ly] = pt(R.r, f0 + (f1 - f0) * q / N, i); d += (q ? 'L' : 'M') + lx.toFixed(1) + ' ' + ly.toFixed(1); }
     g += `<path d="${d}" fill="none" stroke="${R.col}" stroke-opacity=".12" stroke-width="1" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${R.col}" stroke-opacity=".5" stroke-width=".3" stroke-linecap="round"/>`; }
   }
   const tc = (() => { const m = /^#([0-9a-f]{6})$/i.exec(R.col); if (!m) return '#fff'; const L = [0, 2, 4].map(o => { const c = parseInt(m[1].substr(o, 2), 16) / 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }); const lum = .2126 * L[0] + .7152 * L[1] + .0722 * L[2]; return (1.05 / (lum + .05)) >= 3.8 ? '#fff' : '#1a1f2b'; })();   /* 구 색이 밝으면 어두운 글자, 어두우면 흰 글자 */
   g += `<defs><radialGradient id="${id}" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset=".45" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient></defs>`;
   g += `<circle cx="${px0.toFixed(1)}" cy="${py0.toFixed(1)}" r="${(rad + 3.5).toFixed(1)}" fill="${R.col}" fill-opacity=".16"/>`;
   g += `<circle cx="${px0.toFixed(1)}" cy="${py0.toFixed(1)}" r="${rad}" fill="${R.col}"/><circle cx="${px0.toFixed(1)}" cy="${py0.toFixed(1)}" r="${rad}" fill="url(#${id})"/>`;
   /* 3D 회전 구: 경도선 3개 + 앞뒤 글자 2개가 구 표면을 따라 돈다 (rAF가 시간 기준으로 갱신, 다시 그려도 끊김 없음) */
   const cxs = px0.toFixed(1), cys = py0.toFixed(1), per = [13000, 17000, 21000][i];
   for (let m = 0; m < 3; m++) g += `<ellipse class="g3m" data-m="${m}" data-p="${per}" cx="${cxs}" cy="${cys}" rx="${rad}" ry="${rad}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".7"/>`;
   for (let m = 0; m < 4; m++) g += `<text class="g3t" data-m="${m}" data-p="${per}" data-cx="${cxs}" data-cy="${cys}" data-r="${rad * .72}" font-size="${m % 2 && LAB2[i][k].length > 2 ? Math.min(fs, 9) : fs}" font-weight="800" fill="${tc}" text-anchor="middle" y="${(fs * .36).toFixed(1)}" opacity="0">${m % 2 ? LAB2[i][k] : ch}</text>`;
  });
  if (!window.__o3){ window.__o3 = 1; const rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
   (function loop(){ const sv = document.getElementById('ringSvg'), now = rm ? 9e8 : Date.now();   /* 움직임 줄이기 설정이면 멈춘 자세로 고정 */
    if (sv){
     sv.querySelectorAll('.g3d').forEach(e => { const d = e.dataset, th = now / 4800 * 2 * Math.PI + +d.ph, sn = Math.sin(th), z = Math.cos(th);
      e.setAttribute('cx', (+d.x + +d.nx * d.a * sn).toFixed(2)); e.setAttribute('cy', (+d.y + +d.ny * d.a * sn).toFixed(2));
      e.setAttribute('r', (d.r * (.75 + .35 * z)).toFixed(2)); e.setAttribute('fill-opacity', (d.o * (.65 + .35 * z)).toFixed(2)); });
     sv.querySelectorAll('.g3m').forEach(e => { const th = (now % e.dataset.p) / e.dataset.p * 2 * Math.PI + e.dataset.m * Math.PI / 3; e.setAttribute('rx', Math.max(.4, Math.abs(Math.cos(th)) * e.getAttribute('ry')).toFixed(2)); });
     sv.querySelectorAll('.g3t').forEach(e => { const th = (now % e.dataset.p) / e.dataset.p * 2 * Math.PI + e.dataset.m * Math.PI / 2, c = Math.cos(th), r = +e.dataset.r;
      e.setAttribute('transform', `translate(${(+e.dataset.cx + r * Math.sin(th)).toFixed(2)} ${e.dataset.cy}) scale(${Math.max(.05, Math.abs(c)).toFixed(3)} 1)`); e.setAttribute('opacity', c > 0 ? Math.pow(c, .5).toFixed(2) : 0); });
    }
    requestAnimationFrame(loop); })();
  }
  /* 은하 링(맨 바깥, 예전 기억의 링 자리): 테마마다 항성군(별 무리). 처음엔 어두운 별, 그 테마에 기억이 생길 때마다 별에 불이 들어옴 */
  try {
   const gs = buildTree().kids, GM = 137;
   if (gs.length){
    const hs = str => { let h = 7; for (const c of str) h = (h*33 + c.charCodeAt(0)) >>> 0; return h; };
    const slotF = 1 / gs.length;
    /* 기억이 생긴 시점의 계절 위치: 월 링과 같은 각도 계산 (0=1월 시작, 1바퀴=1년) */
    const latestOf = n => { let t = 0; n.items.forEach(it => { const v = new Date(it.r.updated || it.r.created || 0).getTime(); if (Number.isFinite(v) && v > t) t = v; }); n.kids.forEach(x => { const v = latestOf(x); if (v > t) t = v; }); return t; };
    const yearFrac = t => { const d = new Date(t), dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), tf = (d.getHours() * 60 + d.getMinutes()) / 1440; return (d.getMonth() + (d.getDate() - 1 + tf) / dim) / 12; };
    gs.forEach((k, gi) => {
     const n = cntAll(k), col = k.name === '미분류' ? '#9aa6b8' : tagColor(k.name);
     /* 별 하나 = 주제 하나. 주제가 없는 테마(미분류 등)는 별 1개. 그 주제에 기억이 있으면 불이 켜지고, 많을수록 더 환해져요 */
     const subs = k.kids.length ? k.kids.slice().sort((x, y) => (x.name === '미분류') - (y.name === '미분류')).slice(0, 16).map(x => ({name: x.name, n: cntAll(x)})) : [{name: '', n}];
     const cap = subs.length, lt = latestOf(k);
     /* 테마의 가장 최근 기억이 생긴 달 자리 주변에 별들을 산포해 놓는다(월 링과 기억 링 사이). 기억이 없는 테마만 남는 자리에 흩어 둔다 */
     const jc = ((hs(k.name) % 9) - 4) * 0.0035;
     const fc = lt ? yearFrac(lt) + jc : (gi + 0.5) * slotF;
     const spanF = lt ? Math.min(.03, .006 + cap * .008) : Math.min(slotF * 0.8, 0.03 + cap * 0.022);
     const stars = subs.map((u, j) => { const h = hs(k.name + ':' + u.name + ':' + j), hf = (h % 1000) / 1000, hr = ((h >>> 10) % 100) / 100; return {f: fc + (hf - .5) * spanF, jr: hr * 16 - 8, sz: 1.4 + (h % 3) * 0.25 + (u.n > 0 ? Math.min(.8, Math.log2(u.n + 1) * 0.18) : 0), on: u.n > 0, name: u.name, n: u.n}; });
     const P = stars.map(x => { const a2 = x.f*2*Math.PI - Math.PI/2; return [cx + (GM + x.jr)*Math.cos(a2), cy + (GM + x.jr)*Math.sin(a2)]; });
     stars.forEach((x, j) => { const [px,py] = P[j]; ringHits.push({x: px, y: py, t: `🌌 ${k.name}${x.name ? ' › ' + x.name : ''} · 기록 ${x.n}개`});
      if (x.on) g += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(x.sz*2.2).toFixed(1)}" fill="${col}" fill-opacity=".13"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(x.sz*.78).toFixed(1)}" fill="${col}"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(x.sz*.28).toFixed(1)}" fill="#fff" fill-opacity=".85"/>`;
       else g += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="1.2" fill="${CVR('--star-dim') || '#aab6cf'}" fill-opacity=".5"/>`; });
    });
   }
  } catch(e) {}
  $('ringSvg').innerHTML = g;
 }

 /* ---------- 다음 일정 ---------- */
 let nextInfo = null;
 /* 마우스나 손가락이 점 가까이 가면 짧은 내용을 보여줘요 */
 (function(){
  const wrap = $('orbWrap'), svg = $('ringSvg'), tip = document.createElement('div'); tip.className = 'ring-tip'; tip.setAttribute('role', 'tooltip'); document.body.append(tip);
  let hideT = null;
  const hide = () => { tip.style.display = 'none'; clearTimeout(hideT); };
  function at(e){
   if (atomOn()){ const ps = ATOM.hit(e.clientX, e.clientY, e.pointerType === 'touch' ? 17 : 11); if (!ps.length) return hide(); return show(e, ps.map(p => p.t), ps[0].r ? 6000 : 2600); }
   const r = svg.getBoundingClientRect(); if (!r.width) return hide();
   const k = 350 / r.width, x = (e.clientX - r.left) * k - 15, y = (e.clientY - r.top) * k - 15, lim = (e.pointerType === 'touch' ? 17 : 11);
   let best = null, bd = 1e9; ringHits.forEach(h => { const d = Math.hypot(h.x - x, h.y - y); if (d < bd){ bd = d; best = h; } });
   if (!best || bd > lim) return hide();
   show(e, ringHits.filter(h => Math.hypot(h.x - best.x, h.y - best.y) < 6).map(h => h.t), 2600);
  }
  function show(e, ts, ms){
   const ls = [...new Set(ts)];
   tip.textContent = ls.slice(0, 4).join('\n') + (ls.length > 4 ? `\n외 ${ls.length - 4}개` : '');
   tip.style.display = 'block';
   const tw = tip.offsetWidth, th = tip.offsetHeight; let px = e.clientX - tw / 2, py = e.clientY - th - 18;
   if (py < 6) py = e.clientY + 22; px = Math.max(6, Math.min(innerWidth - tw - 6, px));
   tip.style.left = px + 'px'; tip.style.top = py + 'px';
   if (e.pointerType === 'touch'){ clearTimeout(hideT); hideT = setTimeout(hide, ms); }
  }
  wrap.addEventListener('pointermove', at); wrap.addEventListener('pointerdown', at);
  wrap.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') hide(); }); window.addEventListener('scroll', hide, {passive: true});
 })();
 function renderNext(){
  const now = new Date(); nextInfo = null;
  for (let d=0; d<=30 && !nextInfo; d++){
   const day = addDays(now, d);
   for (const s of itemsOn(day)) {
    if (!s.time || isDone(s, day)) continue;
    const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, tmin(s.time));
    if (at >= new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes())) { nextInfo = {s, day, at}; break; }
   }
  }
  const pill = $('nextPill');
  if (!nextInfo){ pill.textContent = '다음 일정이 없어요 · 아래에 적어 보세요'; try { gapCard(0); } catch(e) {} return; }
  const mins = Math.round((nextInfo.at - now) / 60000);
  const txt = mins < 1 ? '지금' : mins < 60 ? `${mins}분` : mins < 1440 ? `${Math.floor(mins/60)}시간 ${mins%60}분` : `${Math.floor(mins/1440)}일 ${Math.floor((mins%1440)/60)}시간`;
  pill.innerHTML = '';
  const b = document.createElement('b'); b.textContent = txt;
  pill.append('⏳ ', nextInfo.s.title + '까지 ', b);
  try { gapCard(mins); } catch(e) {}
 }
 /* v3.294 작은 비서: 다음 일정까지 빈 시간(15분~)에 맞춰 지금 할 공부를 권한다 · 「오늘은 그만」 누르면 그날은 숨김 */
 const GAP_OFF = 'orbital_gap_off_v1';
 function gapCard(mins){
  let el = $('gapCard'); const pill = $('nextPill');
  if (!el){ el = document.createElement('div'); el.id = 'gapCard'; el.className = 'gap-card'; el.hidden = true; pill.after(el); }
  const today = dkey(new Date()); let off = ''; try { off = localStorage.getItem(GAP_OFF) || ''; } catch(e) {}
  const hide = () => { el.hidden = true; el.dataset.sig = ''; };
  if (!nextInfo || memoMode() || curStore !== 'rec' || off === today || mins < 15 || dkey(nextInfo.day) !== today) return hide();
  const rows = [];
  try { const n = typeof wkDue === 'function' ? wkDue().length : 0; if (n) rows.push({ic: '📌', t: '약점 단답 ' + Math.min(n, 5) + '개', m: '2분', b: '풀기', p: 1, go: () => wkQuiz()}); } catch(e) {}
  try { const w = mpWeak(mpAll())[0]; if (w) rows.push({ic: '🎯', t: w.pn + ' 약한 곳 5문제', m: '5분', b: '풀기', p: !rows.length, go: () => { mpOpen(w.tn); mpTest(w.tn, [w.pn], false); }}); } catch(e) {}
  try { if (mins >= 25){ const l = stNextL(); if (l) rows.push({ic: '📚', t: '책 따라 · ' + l.t, m: '20분', b: '수업', p: !rows.length, go: () => stLesson(l)}); } } catch(e) {}
  if (!rows.length) return hide();
  const gap = mins < 60 ? mins + '분' : Math.floor(mins / 60) + '시간' + (mins % 60 ? ' ' + (mins % 60) + '분' : ''), sig = nextInfo.s.id + '|' + gap + '|' + rows.map(r => r.t).join(',');
  if (el.dataset.sig === sig && !el.hidden) return; el.dataset.sig = sig; el.innerHTML = ''; el.hidden = false;
  const h = document.createElement('div'); h.className = 'gap-h'; h.textContent = '💡 ' + nextInfo.s.title + ' 전 ' + gap + '이 비어 있어요'; el.append(h);
  rows.slice(0, 3).forEach(r => { const row = document.createElement('div'); row.className = 'gap-row'; const sp = document.createElement('span'); sp.textContent = r.ic + ' ' + r.t + ' · ' + r.m; const b = document.createElement('button'); b.type = 'button'; b.className = 'gap-btn' + (r.p ? ' on' : ''); b.textContent = r.b; b.onclick = e => { e.stopPropagation(); r.go(); }; row.append(sp, b); el.append(row); });
  const f = document.createElement('div'); f.className = 'gap-f'; f.append('일정 사이 빈 시간에 맞춰 골랐어요 · '); const x = document.createElement('button'); x.type = 'button'; x.className = 'gap-x'; x.textContent = '✕ 오늘은 그만'; x.onclick = e => { e.stopPropagation(); try { localStorage.setItem(GAP_OFF, today); } catch(err) {} hide(); }; f.append(x); el.append(f);
 }
 $('nextPill').addEventListener('click', () => { if (!nextInfo) { $('barInput').focus(); return; } sel = midnight(nextInfo.day); setTab('sch'); renderSchedule(); });

 /* ---------- v3.259 날씨 (Open-Meteo, 무료·열쇠 없음): 일정 보기에 광주 날씨 한 줄 + 일정 제목에 다른 지역 이름이 있으면 그곳 날씨 ----------
    예보는 어제~16일 뒤까지. 3시간마다 새로 받고 이 기기에만 보관(동기화 안 함). */
 const WX_HOME = '광주';
 const WX_PL = {'광주':[35.16,126.85],'서울':[37.57,126.98],'부산':[35.18,129.08],'대구':[35.87,128.6],'인천':[37.46,126.71],'대전':[36.35,127.38],'울산':[35.54,129.31],'세종':[36.48,127.29],
  '수원':[37.26,127.03],'성남':[37.42,127.13],'고양':[37.66,126.83],'용인':[37.24,127.18],'부천':[37.5,126.77],'안산':[37.32,126.83],'안양':[37.39,126.92],'화성':[37.2,126.83],'평택':[36.99,127.09],'의정부':[37.74,127.03],'파주':[37.76,126.78],'김포':[37.62,126.72],'남양주':[37.64,127.22],'가평':[37.83,127.51],'양평':[37.49,127.49],'이천':[37.27,127.44],
  '춘천':[37.88,127.73],'원주':[37.34,127.92],'강릉':[37.75,128.88],'속초':[38.21,128.59],'동해':[37.52,129.11],'삼척':[37.45,129.17],'평창':[37.37,128.39],'양양':[38.08,128.62],'홍천':[37.69,127.89],
  '청주':[36.64,127.49],'충주':[36.99,127.93],'제천':[37.13,128.19],'단양':[36.98,128.37],'천안':[36.81,127.15],'아산':[36.79,127],'공주':[36.45,127.12],'보령':[36.33,126.61],'서산':[36.78,126.45],'태안':[36.75,126.3],'논산':[36.19,127.1],'부여':[36.28,126.91],
  '전주':[35.82,127.15],'군산':[35.97,126.74],'익산':[35.95,126.96],'정읍':[35.57,126.86],'남원':[35.42,127.39],'김제':[35.8,126.88],'고창':[35.44,126.7],'부안':[35.73,126.73],'무주':[36.01,127.66],
  '목포':[34.81,126.39],'여수':[34.76,127.66],'순천':[34.95,127.49],'나주':[35.02,126.71],'광양':[34.94,127.7],'담양':[35.32,126.99],'곡성':[35.28,127.29],'구례':[35.2,127.46],'화순':[35.06,126.99],'장성':[35.3,126.78],'영광':[35.28,126.51],'함평':[35.07,126.52],'무안':[34.99,126.48],'영암':[34.8,126.7],'해남':[34.57,126.6],'완도':[34.31,126.76],'진도':[34.49,126.26],'강진':[34.64,126.77],'장흥':[34.68,126.91],'보성':[34.77,127.08],'고흥':[34.61,127.28],'신안':[34.83,126.35],
  '포항':[36.02,129.34],'경주':[35.86,129.22],'안동':[36.57,128.73],'구미':[36.12,128.34],'김천':[36.14,128.11],'영주':[36.81,128.62],'문경':[36.59,128.19],'상주':[36.41,128.16],'울진':[36.99,129.4],'울릉':[37.48,130.9],
  '창원':[35.23,128.68],'마산':[35.21,128.57],'진주':[35.18,128.11],'김해':[35.23,128.89],'양산':[35.34,129.04],'거제':[34.88,128.62],'통영':[34.85,128.43],'사천':[35,128.06],'남해':[34.84,127.89],'하동':[35.07,127.75],'거창':[35.69,127.91],'밀양':[35.5,128.75],
  '제주':[33.5,126.53],'서귀포':[33.25,126.56],
  '도쿄':[35.68,139.69],'오사카':[34.69,135.5],'후쿠오카':[33.59,130.4],'삿포로':[43.06,141.35],'교토':[35.01,135.77],'오키나와':[26.21,127.68],'베이징':[39.9,116.4],'상하이':[31.23,121.47],'타이베이':[25.03,121.57],'홍콩':[22.32,114.17],'방콕':[13.76,100.5],'다낭':[16.05,108.2],'하노이':[21.03,105.85],'싱가포르':[1.35,103.82],'괌':[13.44,144.79],'파리':[48.86,2.35],'런던':[51.51,-0.13],'뉴욕':[40.71,-74.01]};
 const WX_NAMES = Object.keys(WX_PL).sort((a, b) => b.length - a.length);
 const WX_KEY = 'orbital_weather_v1', WX_TTL = 3 * 3600e3;
 let wxData = (v => isObj(v) ? v : {})(load(WX_KEY, {})), wxBusy = false;
 /* 제목 속 지역 이름 찾기 (긴 이름 먼저: 서귀포 > 제주). '광주'는 기본이라 따로 표시 안 함 */
 const wxPlaceIn = t => WX_NAMES.find(n => String(t || '').includes(n)) || '';
 const WX_CODE = c => c === 0 ? ['☀️','맑음'] : c <= 2 ? ['🌤','구름 조금'] : c === 3 ? ['☁️','흐림'] : c <= 48 ? ['🌫','안개'] : c <= 57 ? ['🌦','이슬비'] : c <= 67 ? ['🌧','비'] : c <= 77 ? ['🌨','눈'] : c <= 82 ? ['🌧','소나기'] : c <= 86 ? ['🌨','눈'] : ['⛈','뇌우'];
 function wxGet(place, day){
  const p = wxData[place], k = dkey(day); if (!p || !p.d) return null;
  const i = p.d.time.indexOf(k); if (i < 0) return null;
  const c = p.d.weather_code[i], [ic, tx] = WX_CODE(c), pr = p.d.precipitation_probability_max ? p.d.precipitation_probability_max[i] : null;
  return {ic, tx, hi: Math.round(p.d.temperature_2m_max[i]), lo: Math.round(p.d.temperature_2m_min[i]), pr};
 }
 /* v3.279: 시계 위 한 줄의 지금 날씨와 온도 (2시간 넘은 값은 안 보여 줌) */
 function wxNowPaint(){ const el = $('atWx'), p = wxData[WX_HOME], n = p && p.n; el.textContent = n && Date.now() - p.at < 2 * 3600e3 && Number.isFinite(n.temperature_2m) ? `${WX_CODE(n.weather_code)[1]} ${Math.round(n.temperature_2m)}°` : ''; }
 const wxText = w => `${w.ic} ${w.tx} ${w.lo}°/${w.hi}°` + (w.pr != null && w.pr >= 20 ? ` · 비 올 확률 ${w.pr}%` : '');
 function wxEnsure(){
  if (wxBusy || !navigator.onLine) return;
  const want = new Set([WX_HOME]); schedules.forEach(s => { const n = wxPlaceIn(s.title); if (n) want.add(n); });
  const need = [...want].filter(n => !wxData[n] || Date.now() - (wxData[n].at || 0) > (n === WX_HOME ? 3600e3 : WX_TTL) || (n === WX_HOME && !wxData[n].n)).slice(0, 20); if (!need.length) return;
  wxBusy = true;
  const q = 'latitude=' + need.map(n => WX_PL[n][0]).join(',') + '&longitude=' + need.map(n => WX_PL[n][1]).join(',');
  fetch('https://api.open-meteo.com/v1/forecast?' + q + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&current=temperature_2m,weather_code&timezone=Asia%2FSeoul&past_days=1&forecast_days=16', {cache: 'no-store'})
   .then(r => r.ok ? r.json() : null).then(o => { if (!o) return; const arr = Array.isArray(o) ? o : [o];
    arr.forEach((x, i) => { if (x && x.daily && need[i]) wxData[need[i]] = {at: Date.now(), d: x.daily, n: x.current || {}}; });
    Object.keys(wxData).forEach(n => { if (!WX_PL[n] || Date.now() - (wxData[n].at || 0) > 7 * 86400e3) delete wxData[n]; });
    save(WX_KEY, wxData); wxNowPaint(); renderSchedule(); })
   .catch(() => {}).finally(() => { wxBusy = false; });
 }
 /* ---------- 일정 보기 ---------- */
 function renderSchedule(){
  const today = midnight(new Date()), td0 = today;
  const items = itemsOn(sel), nowD = new Date(), nowMin = nowD.getHours()*60 + nowD.getMinutes();
  $('dayTitle').textContent = `${sel.getMonth()+1}월 ${sel.getDate()}일 (${DAYS[sel.getDay()]})` + (sameDay(sel,today) ? ' · 오늘' : sameDay(sel,addDays(today,1)) ? ' · 내일' : sameDay(sel,addDays(today,-1)) ? ' · 어제' : '');
  const dn = items.filter(s => isDone(s, sel)).length;
  $('daySub').textContent = items.length ? `일정 ${items.length}개${dn ? ' · 완료 ' + dn : ''}` : '비어 있는 날';
  $('goToday').style.visibility = sameDay(sel, today) ? 'hidden' : 'visible';
  { const w = wxGet(WX_HOME, sel), el = $('dayWx'); if (el){ el.textContent = w ? `${WX_HOME} ${wxText(w)}` : ''; el.hidden = !w; } wxEnsure(); }
  const strip = $('strip'); strip.innerHTML = '';
  const start = addDays(sel, -((sel.getDay() + 6) % 7));   /* 주의 시작은 월요일 */
  for (let i=0; i<7; i++){
   const day = addDays(start, i), its = itemsOn(day);
   const c = document.createElement('button'); c.type = 'button';
   c.className = 'cell' + (sameDay(day, sel) ? ' sel' : '') + (sameDay(day, today) ? ' istoday' : '');
   const dw = document.createElement('span'); dw.className = 'dw'; dw.textContent = DAYS[day.getDay()];
   const dnum = document.createElement('span'); dnum.className = 'dn'; dnum.textContent = day.getDate();
   const dots = document.createElement('span'); dots.className = 'dots';
   its.slice(0,3).forEach(s => { const x = document.createElement('i'); const past = day < today || (sameDay(day, today) && s.time && tmin(s.time) < nowMin); if (isDone(s, day)) x.className = 'dn2'; else if (isMissed(s, day, nowD)) x.className = 'miss'; else if (past) x.className = 'past'; dots.append(x); });
   { const w = wxGet(WX_HOME, day); if (w){ const wi = document.createElement('span'); wi.className = 'cwx'; wi.textContent = w.ic; wi.title = wxText(w); c.append(dw, dnum, wi, dots); } else c.append(dw, dnum, dots); }
   c.onclick = () => { sel = day; renderSchedule(); updatePreview(); };
   strip.append(c);
  }
  const list = $('dayList'); list.innerHTML = '';
  if (!items.length){
   const e = document.createElement('div'); e.className = 'empty';
   e.innerHTML = '이 날은 아직 비어 있어요.<br>아래 입력창에 <b>“3시 치과”</b>처럼 적으면<br>이 날짜에 바로 등록돼요.';
   list.append(e);
  }
  items.forEach(s => {
   const isPast = sameDay(sel, today) ? (s.time && tmin(s.time) < nowMin) : sel < today;
   const miss = isMissed(s, sel, nowD), row = document.createElement('div'); row.className = 'entry' + (isDone(s, sel) ? ' done' : '') + (isPast ? ' passed' : '') + (miss ? ' missed' : '');
   const chk = document.createElement('button'); chk.type = 'button'; chk.className = 'chk'; chk.textContent = isDone(s, sel) ? '✓' : ''; chk.setAttribute('aria-label', '완료 표시');
   chk.onclick = () => { const key = s.id + '|' + dkey(sel); if (done[key]) delete done[key]; else done[key] = true; save(K.done, done); refreshAll(); };
   const t = document.createElement('div'); t.className = 'e-time' + (s.time ? '' : ' all'); t.textContent = fmtT(s.time);
   const body = document.createElement('button'); body.type = 'button'; body.className = 'e-body';
   const ti = document.createElement('div'); ti.className = 'e-title'; ti.textContent = s.title; body.append(ti);
   if (s.repeat && s.repeat !== '없음'){ const sub = document.createElement('div'); sub.className = 'e-sub'; sub.textContent = '↻ ' + (s.repeat === '매주' && s.repeatDays && s.repeatDays.length ? '매주 ' + wkSort(s.repeatDays).join('·') : s.repeat); body.append(sub); }
   { const pn = wxPlaceIn(s.title), w = pn && pn !== WX_HOME ? wxGet(pn, sel) : null; if (w){ const sw = document.createElement('div'); sw.className = 'e-sub wx'; sw.textContent = `${pn} ${wxText(w)}`; body.append(sw); } }
   if (miss){ const sub2 = document.createElement('div'); sub2.className = 'e-sub miss'; sub2.textContent = '⚠ 지남 · 아직 완료하지 않았어요'; body.append(sub2); }
   body.onclick = () => openEdit(s.id);
   row.append(chk, t, body); list.append(row);
  });
  /* 미완성 일정 창 */
  const ml = missedList(nowD).filter(x => !sameDay(x.day, sel)), mc = $('missedCard'), mbox = $('missedList'); mbox.innerHTML = ''; mc.hidden = !ml.length; $('missN').textContent = ml.length ? ml.length + '개' : '';
  ml.slice(0, 40).forEach(({s, day}) => {
   const row = document.createElement('div'); row.className = 'entry missed';
   const chk = document.createElement('button'); chk.type = 'button'; chk.className = 'chk'; chk.setAttribute('aria-label', '완료 표시');
   chk.onclick = () => { done[s.id + '|' + dkey(day)] = true; save(K.done, done); refreshAll(); toast('완료했어요'); };
   const t = document.createElement('div'); t.className = 'e-time'; const dd = document.createElement('span'); dd.className = 'mrow-date'; dd.textContent = sameDay(day, td0) ? '오늘' : `${day.getMonth() + 1}/${day.getDate()} (${DAYS[day.getDay()]})`; t.append(dd, document.createTextNode(fmtT(s.time)));
   const body = document.createElement('button'); body.type = 'button'; body.className = 'e-body'; const ti = document.createElement('div'); ti.className = 'e-title'; ti.textContent = s.title; body.append(ti);
   if (!isOneOff(s)){ const sb = document.createElement('div'); sb.className = 'e-sub'; sb.textContent = '↻ ' + s.repeat + ' · 오늘 것'; body.append(sb); }
   body.onclick = () => { sel = day; openEdit(s.id); };
   body.style.cssText = 'display:block;width:100%';
   const act = document.createElement('div'); act.className = 'e-act';
   const pb = (label, off) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => postponeMissed(s, day, off); act.append(b); };
    const lb = document.createElement('span'); lb.textContent = '연기'; act.append(lb); pb('오늘', 0); pb('내일', 1);
    const db = document.createElement('button'); db.type = 'button'; db.textContent = '삭제';
    db.onclick = () => { if (!confirm('이 일정을 삭제할까요?')) return; schedules = schedules.filter(x => x.id !== s.id); saveSch(); refreshAll(); toast('삭제했어요.'); };
    act.append(db);
   const mid = document.createElement('div'); mid.style.cssText = 'flex:1;min-width:0'; mid.append(body, act);
   row.append(chk, t, mid); mbox.append(row);
  });
  const todayCount = itemsOn(today).filter(s => !isDone(s, today)).length;
  $('cntSch').textContent = todayCount;
 }
 $('wkPrev').onclick = () => { sel = addDays(sel, -7); renderSchedule(); updatePreview(); };
 $('wkNext').onclick = () => { sel = addDays(sel, 7); renderSchedule(); updatePreview(); };
 $('goToday').onclick = () => { sel = midnight(new Date()); renderSchedule(); updatePreview(); };

 /* ---------- 일정 수정 ---------- */
 const WKO = ['월','화','수','목','금','토','일'], wkSort = a => WKO.filter(d => a.includes(d));
 $('mWk').innerHTML = WKO.map(d => `<label><input type="checkbox" class="mw" value="${d}">${d}</label>`).join('');
 const syncWk = () => { $('mWk').hidden = $('mRepeat').value !== '매주'; };
 $('mRepeat').addEventListener('change', syncWk);
 function openEdit(id){
  const s = schedules.find(x => x.id === id); if (!s) return; editingSch = id;
  $('mTitle').value = s.title; $('mDate').value = s.date; $('mTime').value = s.time || ''; $('mRepeat').value = s.repeat || '없음'; $('mRemind').value = REMS.includes(String(s.remind)) ? String(s.remind) : ''; $('mInt').value = ['0','1','3','5','10','15'].includes(String(s.rint)) ? String(s.rint) : ''; $('mCnt').value = ['1','2','3','5','10'].includes(String(s.rcnt)) ? String(s.rcnt) : '';
  document.querySelectorAll('.mw').forEach(el => el.checked = Array.isArray(s.repeatDays) && s.repeatDays.includes(el.value));
  syncWk(); $('mOff').hidden = alertsOn(); $('modalBackdrop').style.display = 'flex';
 }
 const closeEdit = () => { $('modalBackdrop').style.display = 'none'; editingSch = null; };
 $('mCancel').onclick = closeEdit;
 $('modalBackdrop').addEventListener('click', e => { if (e.target === $('modalBackdrop')) closeEdit(); });
 $('mDelete').onclick = () => { if (!confirm('이 일정을 삭제할까요?')) return; schedules = schedules.filter(x => x.id !== editingSch); saveSch(); closeEdit(); refreshAll(); toast('삭제했어요.'); };
 $('mSave').onclick = () => {
  const s = schedules.find(x => x.id === editingSch); if (!s) return;
  const title = $('mTitle').value.trim(), date = $('mDate').value, time = $('mTime').value, repeat = $('mRepeat').value;
  const days = [...document.querySelectorAll('.mw:checked')].map(el => el.value);
  if (!title || !date){ toast('내용과 날짜를 입력해 주세요.'); return; }
  if (repeat === '매주' && !days.length){ toast('반복할 요일을 선택해 주세요.'); return; }
  Object.assign(s, {title, date, time, repeat, repeatDays: repeat === '매주' ? days : [], remind: $('mRemind').value, rint: $('mInt').value, rcnt: $('mCnt').value});
  saveSch(); closeEdit(); refreshAll(); { const n = offNote(s); toast('저장했어요.' + (n ? ' ' + n : ''), n ? 6000 : undefined); }
 };

 /* ---------- 메모 보기 ---------- */
 function pickRecall(){
  const now = new Date(), old = memos.filter(m => now - new Date(m.created) > 2*86400000);
  if (!old.length) return null;
  const words = new Set(); [itemsOn(now), nextInfo ? [nextInfo.s] : []].flat().forEach(s => (s.title.match(/[가-힣A-Za-z0-9]{2,}/g) || []).forEach(w => words.add(w)));
  const related = old.filter(m => [...words].some(w => m.text.includes(w)));
  const pool = related.length ? related : old;
  const dayNo = Math.floor(midnight(now) / 86400000);
  return {m: pool[(dayNo + recallShift) % pool.length], related: related.length > 0, n: pool.length};
 }
 function renderRecall(){
  const box = $('recall'), r = pickRecall();
  if (!r){ box.hidden = true; return; }
  box.hidden = false; box.innerHTML = '';
  const lb = document.createElement('div'); lb.className = 'lb';
  const l1 = document.createElement('span'); l1.textContent = r.related ? '✦ 오늘 일정과 이어지는 기억' : '✦ 다시 만난 기억';
  const nb = document.createElement('button'); nb.type = 'button'; nb.textContent = r.n > 1 ? '다른 기억 ↻' : ''; nb.onclick = () => { recallShift++; renderRecall(); };
  lb.append(l1, nb);
  const tx = document.createElement('div'); tx.className = 'tx'; tx.textContent = stripTags(r.m.text);
  const md = document.createElement('div'); md.className = 'md'; md.textContent = ago(r.m.created);
  box.append(lb, tx, md);
 }
 /* ---------- v3.163: 메모 = 기록 탭과 똑같은 화면·기능, 데이터만 따로(비공개 저장소) ----------
    메모 탭을 열면 기록 화면을 그대로 쓰되 저장 칸(K.recs·themes·links·sources·rev)을 메모 칸으로 바꿔 끼워요.
    메모에서는 사용자가 그 메모의 🤖/🌐 버튼을 직접 누를 때만 그 질문 하나를 AI(Gemini·Groq, 🌐는 검색도)에 보내요(v3.174). 다른 메모·자동 전송은 없고, 검색 사이트·위키/유튜브·사진 AI로도 보내지 않으며, 오비탈 팝업·링에도 나오지 않아요.
    v3.284: 비밀번호 잠금은 없앴어요. 예전에 잠근 암호문은 버리지 않고 보관함(memoBox)에 옮겨 두고, 비밀번호를 한 번 넣으면 풀어서 합쳐요(푼 것은 memoOpen에 적어 다른 기기에서도 다시 안 물음). */
 var MEMO_ITER = 310000, curStore = 'rec', storeStash = Object.create(null), memoPath = [];
 /* v3.174: AI 답이 오는 사이 기록↔메모를 바꿔도 답이 원래 저장소의 그 기록에 들어가게 */
 function recIn(st, id){ const a = st === curStore ? recs : (storeStash[st] && storeStash[st].recs); return a ? a.find(x => x.id === id) : null; }
 function saveRecsIn(st){ if (st === curStore){ saveRecs(); return; } const o = storeStash[st]; if (o) save((st === 'memo' ? MSTORE : RSTORE).recs, o.recs); }
 function memoMode(){ return curStore === 'memo'; }
 function b64e(u8){ return btoa(String.fromCharCode(...new Uint8Array(u8))); }
 function b64d(s){ return Uint8Array.from(atob(s), c => c.charCodeAt(0)); }
 function rawLoad(k){ try { const v = localStorage.getItem(k); return v === null ? undefined : JSON.parse(v); } catch(e) { return undefined; } }
 function isEncBox(v){ return !!(v && typeof v === 'object' && !Array.isArray(v) && v.enc === 1 && v.iv && v.ct); }
 async function memoDerive(pw, saltB64, iter){ const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({name: 'PBKDF2', salt: b64d(saltB64), iterations: iter || MEMO_ITER, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']); }
 async function memoDec(key, box){ const pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv: b64d(box.iv)}, key, b64d(box.ct)); return JSON.parse(new TextDecoder().decode(pt)); }
 function memoLoadHook(k, f){ const raw = rawLoad(k); return raw === undefined || raw === null || isEncBox(raw) ? f : raw; }
 /* 잠긴 칸(암호문)을 보관함으로 옮김. D = {저장 칸 이름: 값} 을 고쳐서 돌려줌 */
 function memoBoxUp(D){
  const cfg = D[K0.memoLock], box = {}, open = D[K0.memoOpen] && typeof D[K0.memoOpen] === 'object' ? D[K0.memoOpen] : {};
  [...MKEYS, K0.memoEnc].forEach(k => { const v = D[k]; if (isEncBox(v) || (k === K0.memoEnc && v && v.iv && v.ct)) box[k] = v; if (k in box || k === K0.memoEnc) delete D[k]; });
  delete D[K0.memoLock];
  let L = Array.isArray(D[K0.memoBox]) ? D[K0.memoBox].slice() : [];
  if (Object.keys(box).length){ const id = Object.keys(box).sort().map(k => box[k].iv).join('.'); if (!L.some(x => x.id === id)) L.push({id, cfg: cfg && cfg.salt ? cfg : null, box, at: new Date().toISOString()}); }
  L = L.filter(x => x && x.id && !open[x.id]);
  if (L.length || D[K0.memoBox] !== undefined) D[K0.memoBox] = L;
  return D;
 }
 var memoSwept = false;
 (function memoSweep(){   /* 앱을 열 때: 이 기기에 잠긴 칸이 남아 있으면 보관함으로 */
  const D = {}; [...MKEYS, K0.memoEnc, K0.memoLock, K0.memoBox, K0.memoOpen].forEach(k => { const v = rawLoad(k); if (v !== undefined && v !== null) D[k] = v; });
  if (!(K0.memoLock in D) && !(K0.memoEnc in D) && ![...MKEYS].some(k => isEncBox(D[k]))) return;
  const had = Object.keys(D); memoBoxUp(D);
  try { if (D[K0.memoBox]) localStorage.setItem(K0.memoBox, JSON.stringify(D[K0.memoBox])); had.forEach(k => { if (!(k in D)) localStorage.removeItem(k); }); memoSwept = true; } catch(e) {}
 })();
 function memoBoxes(){ const L = rawLoad(K0.memoBox); return Array.isArray(L) ? L : []; }
 function realRecs(){ return curStore === 'rec' ? recs : (storeStash.rec ? storeStash.rec.recs : []); }
 function realLinks(){ return curStore === 'rec' ? links : (storeStash.rec ? storeStash.rec.links : []); }
 function memoCount(){ if (curStore === 'memo') return recs.length; if (storeStash.memo) return storeStash.memo.recs.length; const v = memoLoadHook(K0.mrecs, []); return (Array.isArray(v) ? v.length : 0) + (Array.isArray(memos) ? memos.length : 0); }
 /* 예전 메모(한 줄 메모)를 메모 기록으로 옮김: 첫 줄 = 질문, 나머지 = 답 */
 function memoMigrateLegacy(){
  const old = Array.isArray(memos) ? memos : [], now = new Date().toISOString();
  if (!old.length) return;
  const add = old.map(m => { const t = String(m.text || '').replace(/\[\[([rbgh])\|([\s\S]*?)\]\]/g, '{$1:$2}'), nl = t.indexOf('\n'), f = Array.isArray(m.f) ? m.f : [];
   return {id: m.id || uid(), q: ((nl < 0 ? t : t.slice(0, nl)).trim() || '메모').slice(0, 2000), a: nl < 0 ? '' : t.slice(nl + 1).trim(), cat: {t: f[0] || UNC, p: f[1] || UNC, s: f[2] || UNC}, eng: 'none', created: m.created || now, updated: m.up || m.created || now, auto: false, keptId: ''}; });
  const cl = cleanRecs(add); recs = cleanRecs(cl.concat(recs)); cl.forEach(r => { try { addToTaxonomy(r.cat); } catch(e) {} });
  save(K.recs, recs); save(K.themes, themes);
  memos = []; try { localStorage.setItem(K0.memos, '[]'); localStorage.removeItem(K0.memoEnc); } catch(e) {}
  toast('예전 메모 ' + cl.length + '개를 메모(기록 방식)로 옮겼어요', 4000);
 }
 function useStore(s){
  if (s === curStore) return;
  storeStash[curStore] = {recs, themes, links, revSt, galPath, galOpen, galEdit, galDraft, galPickLv, galMore};
  document.querySelectorAll('.gov, .catmgr').forEach(x => x.remove());
  Object.assign(K, s === 'memo' ? MSTORE : RSTORE);
  curStore = s; memSig = null; selSig = ''; selMode = false; selSet.clear();
  const st = storeStash[s];
  if (st){ recs = st.recs; themes = st.themes; links = st.links; revSt = st.revSt; galPath = st.galPath; galOpen = st.galOpen; galEdit = st.galEdit; galDraft = st.galDraft; galPickLv = st.galPickLv; galMore = st.galMore; }
  else {
   recs = cleanRecs(load(K.recs, [])); themes = cleanThemes(load(K.themes, [])); links = cleanLinks(load(K.links, [])); revSt = cleanRev(load(K.rev, {}));
   galPath = []; galOpen = new Set(); galEdit = new Set(); galDraft = Object.create(null); galPickLv = -1; galMore = false;
   if (s === 'memo') memoMigrateLegacy();
  }
  document.body.classList.toggle('memo-mode', s === 'memo');
 }
 /* 메모 화면에서는 바깥 검색 사이트·한꺼번에 AI 검토·사진 버튼을 지움(그 메모의 🤖/🌐 버튼은 둠, v3.174) · '📌 메모에도'(예전 방식)는 어디서든 지움 */
 new MutationObserver(() => {
  document.querySelectorAll('#viewGal button, .gov button').forEach(b => { const t = (b.textContent || '').trim();
   if (/^(📌 메모에도|✓ 메모에 있음)/.test(t) || (memoMode() && /^(↗|🔎 AI|📷)/.test(t))) b.remove(); });
  const pb = document.getElementById('photoBtn'); if (pb) pb.hidden = memoMode();
 }).observe(document.body, {childList: true, subtree: true});
 /* 보관함을 비밀번호로 풀어 지금 내용과 합침. 돌려주는 값: 푼 개수 */
 async function memoBoxOpen(pw){
  const L = memoBoxes(), opened = [], cfgs = L.map(x => x.cfg).filter(Boolean), get = {};
  for (const x of L) for (const c of x.cfg ? [x.cfg] : cfgs) try {
   const key = await memoDerive(pw, c.salt, c.iter); if (await memoDec(key, c.check) !== 'orbital-ok') continue;
   const d = {}; for (const k of Object.keys(x.box)) d[k] = await memoDec(key, x.box[k]);
   get[x.id] = d; opened.push(x.id); break;
  } catch(e) {}
  if (!opened.length) return 0;
  if (memoMode()) useStore('rec'); delete storeStash.memo;
  const T = x => +new Date(x.updated || x.created || 0) || 0, byId = (a, b) => { const m = new Map(); a.concat(b).forEach(x => { if (!x || !x.id) return; const o = m.get(x.id); if (!o || T(x) > T(o)) m.set(x.id, x); }); return [...m.values()]; };
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), arr = v => Array.isArray(v) ? v : [];
  opened.forEach(id => { const d = get[id];
   [MSTORE.recs, MSTORE.sources].forEach(k => { if (d[k]) put(k, byId(arr(rawLoad(k)), arr(d[k]))); });
   if (d[MSTORE.themes]) put(MSTORE.themes, cleanThemes(arr(rawLoad(MSTORE.themes)).concat(arr(d[MSTORE.themes]))));
   if (d[MSTORE.links]) put(MSTORE.links, cleanLinks(arr(rawLoad(MSTORE.links)).concat(arr(d[MSTORE.links]))));
   if (d[MSTORE.rev]) put(MSTORE.rev, Object.assign({}, d[MSTORE.rev], rawLoad(MSTORE.rev) || {}));
   if (d[K0.memoEnc]){ memos = cleanMemos(byId(arr(memos), arr(d[K0.memoEnc]))); put(K0.memos, memos); } });
  put(K0.memoOpen, Object.assign({}, rawLoad(K0.memoOpen) || {}, Object.fromEntries(opened.map(id => [id, 1]))));
  put(K0.memoBox, L.filter(x => !get[x.id]));
  return opened.length;
 }
 function memoPwField(ph){ const i = document.createElement('input'); i.type = 'password'; i.placeholder = ph; i.autocomplete = 'off'; i.style.cssText = 'width:100%;box-sizing:border-box;margin:6px 0;padding:10px 12px;border-radius:10px;border:1px solid var(--brd);background:var(--surf2);color:var(--ink);font:inherit'; return i; }
 function memoBoxCard(body){   /* 관심 맨 위: 예전에 잠근 내용이 남아 있을 때만 */
  if (!memoBoxes().length) return;
  const card = document.createElement('div'); card.className = 'empty memo-box'; card.style.cssText = 'text-align:left;padding:14px 16px;line-height:1.6';
  const h = document.createElement('b'); h.textContent = '🔓 예전에 잠근 내용이 있어요'; const p = document.createElement('div'); p.style.cssText = 'font-size:13px;color:var(--muted2);margin:4px 0 6px'; p.textContent = '비밀번호를 마지막으로 한 번만 넣으면 풀려요. 그 뒤로는 어느 기기에서도 묻지 않아요.';
  const pw = memoPwField('예전 비밀번호'), go = document.createElement('button'); go.type = 'button'; go.className = 'btn primary'; go.textContent = '풀기';
  const run = () => { if (!pw.value){ pw.focus(); return; } go.disabled = true; go.textContent = '푸는 중…'; memoBoxOpen(pw.value).then(n => { if (n){ toast(memoBoxes().length ? '🔓 풀었어요 · 남은 것은 다른 비밀번호로 잠겨 있어요' : '🔓 풀었어요 · 이제 비밀번호가 없어요', 4500); setTab('memo'); } else { go.disabled = false; go.textContent = '풀기'; toast('비밀번호가 맞지 않아요', 3500); pw.focus(); } }).catch(() => { go.disabled = false; go.textContent = '풀기'; toast('풀지 못했어요 · 잠긴 내용은 그대로 있어요', 4500); }); };
  go.onclick = run; pw.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); run(); } });
  card.append(h, p, pw, go); body.prepend(card);
 }
 function renderMemos(){
  { $('cntMemo').textContent = memoCount(); $('tagChips').innerHTML = ''; $('recall').hidden = true; $('memoList').innerHTML = ''; return; }
  $('cntMemo').textContent = memos.length;
  const counts = {}; memos.forEach(m => extractTags(m.text).forEach(t => counts[t] = (counts[t] || 0) + 1));
  if (activeTag && !counts[activeTag]) activeTag = null;
  const chips = $('tagChips'); chips.innerHTML = '';
  const mk = (label, val) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = label; b.setAttribute('aria-pressed', String(activeTag === val)); b.onclick = () => { activeTag = val; renderMemos(); }; chips.append(b); };
  mk(`전체 ${memos.length}`, null);
  Object.keys(counts).sort((a,b) => counts[b] - counts[a]).forEach(t => mk(`#${t} ${counts[t]}`, t));
  const q = memoQuery.trim().toLowerCase();
  activeTag = null; const flat = !!q;   /* 검색·태그로 거를 때는 모든 폴더에서 */
  const rows = memos.filter(m => (!activeTag || extractTags(m.text).includes(activeTag)) && (!q || m.text.toLowerCase().includes(q)) && (flat || memoPathEq(m.f || [], memoPath)))
   .sort((a,b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || new Date(b.created) - new Date(a.created));
  const list = $('memoList'); list.innerHTML = '';
  if (!flat) memoFolderNav(list);
  $('tagChips').hidden = true;
  if (!rows.length && flat){
   const e = document.createElement('div'); e.className = 'empty';
   e.textContent = '조건에 맞는 메모가 없어요.';
   list.append(e);
  }
  rows.forEach(m => {
   const card = document.createElement('div'); card.className = 'memo';
   const mh = document.createElement('div'); mh.className = 'mh';
   const a = document.createElement('span'); a.textContent = ago(m.created); const p = document.createElement('span'); p.textContent = m.pinned ? '★ 고정' : ''; mh.append(a, p);
   card.append(mh);
    if (editingMemo === m.id){
     const ed = document.createElement('div'); ed.className = 'medit'; ed.contentEditable = 'true'; ed.innerHTML = memoHTML(m.text); card.append(ed);
     const act = document.createElement('div'); act.className = 'm-act';
     const cbar = document.createElement('span'); cbar.className = 'm-cbar';
     const clb = document.createElement('span'); clb.className = 'lb'; clb.textContent = '선택한 글자에'; cbar.append(clb);
     const colSel = () => { const s = window.getSelection(); return !!s && s.rangeCount > 0 && !s.isCollapsed && ed.contains(s.anchorNode) && ed.contains(s.focusNode); };
     const applyCol = k => {
      if (!colSel()){ toast('색을 입힐 글자를 먼저 선택하세요.'); return; }
      try { document.execCommand('styleWithCSS', false, true); } catch(e) {}
      if (k === 'x') document.execCommand('removeFormat', false, null);
      else if (k === 'h') document.execCommand('hiliteColor', false, '#fff2a0');
      else document.execCommand('foreColor', false, {r:'#d93025', b:'#1a63d8', g:'#15803d'}[k]);
     };
     [['r','빨강','#d93025','#fff'], ['b','파랑','#1a63d8','#fff'], ['g','초록','#15803d','#fff'], ['h','형광펜','#fff2a0','#1e2d43'], ['x','✕ 색 빼기','#fff','#5c7ea6']].forEach(cl => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cbtn'; b.textContent = cl[1];
      b.style.background = cl[2]; b.style.color = cl[3]; if (cl[0] === 'x') b.style.borderColor = 'var(--brd2)';
      b.addEventListener('pointerdown', e => e.preventDefault());
      b.onclick = () => applyCol(cl[0]);
      cbar.append(b);
     });
     const sp = document.createElement('span'); sp.className = 'sp';
     const cn = document.createElement('button'); cn.type = 'button'; cn.className = 'btn'; cn.textContent = '취소'; cn.onclick = () => { editingMemo = null; renderMemos(); };
     const sv = document.createElement('button'); sv.type = 'button'; sv.className = 'btn primary'; sv.textContent = '저장';
     sv.onclick = () => {
      const plain = serializeRich(ed).replace(/\u00a0/g, ' ').trim();
      const bare = plain.replace(/\[\[[rbgh]\|/g, '').replace(/\]\]/g, '').trim();
      if (!bare){ toast('내용을 입력해 주세요.'); return; }
      if (plain.length > 4000){ toast('내용이 너무 길어요. (최대 4000자)'); return; }
      m.text = plain; editingMemo = null; save(K.memos, memos); refreshAll(); toast('저장했어요.');
     };
     act.append(cbar, sp, cn, sv); card.append(act);
     setTimeout(() => ed.focus(), 30);
    } else {
     const body = document.createElement('div'); body.className = 'mb'; body.innerHTML = memoHTML(m.text); body.style.cursor = 'pointer'; body.title = '눌러서 크게 보기'; body.onclick = () => memoOpen(m.id);
     if (flat && (m.f || []).length){ const fp = document.createElement('span'); fp.textContent = '📚 ' + m.f.join(' › '); fp.style.cssText = 'margin-left:6px'; a.after(fp); }
     const grp = document.createElement('span'); grp.className = 'm-grp';
     const mkMini = (txt, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'm-mini' + (cls ? ' ' + cls : ''); b.textContent = txt; b.onclick = fn; return b; };
     grp.append(
      mkMini(m.pinned ? '고정 해제' : '★ 고정', '', () => { m.pinned = !m.pinned; save(K.memos, memos); renderMemos(); }),
      mkMini('삭제', 'warn', () => { if (!confirm('이 메모를 삭제할까요?')) return; memos = memos.filter(x => x.id !== m.id); save(K.memos, memos); refreshAll(); toast('삭제했어요.'); }),
      mkMini('수정', '', () => { editingMemo = m.id; renderMemos(); })
     );
     mh.append(grp);
     card.append(body);
    const tg = extractTags(m.text);
    if (tg.length){ const mt = document.createElement('div'); mt.className = 'mt'; tg.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tag'; b.style.background = tagColor(t); b.textContent = '#' + t; b.onclick = () => { activeTag = t; renderMemos(); }; mt.append(b); }); card.append(mt); }
   }
   list.append(card);
  });
   renderRecall();
  }
  /* 메모 색: 저장은 항상 마커 텍스트([[r|…]])로, 화면에 뿌릴 때만 색 span 으로 바꾼다 */
  function memoHTML(t){
   const esc = String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
   return esc.replace(/\[\[([rbgh])\|([\s\S]*?)\]\]/g, (m0, k, v) => {
    if (k === 'h') return `<mark style="background:#fff2a0;color:#1e2d43;border-radius:3px;padding:0 2px">${v}</mark>`;
    const col = { r: '#d93025', b: '#1a63d8', g: '#15803d' }[k];
    return `<span style="color:${col};font-weight:600">${v}</span>`;
   });
  }
  function serializeRich(root){
   let out = '';
   root.childNodes.forEach(n => {
    if (n.nodeType === 3){ out += n.textContent; return; }
    if (n.nodeType !== 1) return;
    if (n.tagName === 'BR'){ out += '\n'; return; }
    const inner = serializeRich(n);
    if (!inner) return;
    if ((n.tagName === 'DIV' || n.tagName === 'P') && out !== '') out += '\n';
    const st = n.getAttribute('style') || '';
    const col = (st.match(/(?:^|;)\s*color:\s*([^;]+)/i) || [])[1] || '';
    const bg = (st.match(/background(?:-color)?:\s*([^;]+)/i) || [])[1] || '';
    if (n.tagName === 'MARK' || /#fff2a0/i.test(bg)) out += '[[h|' + inner + ']]';
    else if (/#d93025/i.test(col)) out += '[[r|' + inner + ']]';
    else if (/#1a63d8/i.test(col)) out += '[[b|' + inner + ']]';
    else if (/#15803d/i.test(col)) out += '[[g|' + inner + ']]';
    else out += inner;
   });
   return out;
  }
  /* v3.146: 메모 찾기 칸은 없앴어요 (기록 탭에 🔎 기록 찾기) */

 /* ---------- 사진 → 질문·답변 기록 (Apps Script 경유 · 무료 Gemini 티어) ---------- */
 /* API 키는 절대 이 파일에 없음: 구글 연동에 저장한 Apps Script 웹 앱(/exec)을 그대로 경유하고,
    키는 Apps Script의 [스크립트 속성]에만 저장돼요. 무료 티어는 하루 요청 한도가 있으니 실패하면 내일 다시. */
 const photoBtn = $('photoBtn'), photoInput = $('photoInput');
 photoBtn.addEventListener('click', () => { if (memoMode()){ toast('🔒 메모에서는 사진을 AI로 보내지 않아요', 3000); return; } photoInput.click(); });
 photoInput.addEventListener('change', () => {
  const f = photoInput.files && photoInput.files[0];
  photoInput.value = '';
  if (!f) return;
  const u = aiUrl();
  if (!u){ toast('⚙ 설정 → ☁️ 구글에 백업에 웹 앱 URL(/exec)을 먼저 저장해 주세요 · 사진 기록 기능이 그 주소를 함께 써요'); return; }
  photoBtn.disabled = true;
  toast('사진을 질문과 답변으로 바꾸는 중… · 최대 1분 정도 걸릴 수 있어요', 8000);
  const readDataUrl = new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
  const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  readDataUrl.then(loadImage).then(img => {
   /* 이미지 축소·품질: 요청이 너무 크면 모바일 네트워크에서 전송이 끊기므로(Failed to fetch), 작게 압축해 전송 */
   const scale = Math.min(1, 800 / Math.max(img.width || 1, img.height || 1));
   const c = document.createElement('canvas');
   c.width = Math.max(1, Math.round(img.width * scale)); c.height = Math.max(1, Math.round(img.height * scale));
   c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
   const b64 = c.toDataURL('image/jpeg', 0.7).split(',')[1];
   /* 전송: 일시적인 연결 끊김(Failed to fetch)에 대비해 최대 3번까지 자동 재시도 */
   const sendOnce = () => fetch(u, {method: 'POST', body: JSON.stringify({action: 'photoToRecord', image: b64})}).then(r => r.text().then(t => ({status: r.status, text: t})));
   let tries = 0;
   const sendRetry = () => sendOnce().catch(err => { tries++; if (tries < 3) return new Promise(res => setTimeout(res, 1500 * tries)).then(sendRetry); throw err; });
   return sendRetry();
  }).then(res => {
   photoBtn.disabled = false;
   let o = null; try { o = JSON.parse(res.text); } catch(pe) {}
   if (!o){ /* 서버가 JSON이 아닌 답(HTML 오류 페이지 등)을 준 경우: 원문을 보여줘서 원인을 알 수 있게 한다 */
    toast('실패 (' + res.status + ') · 서버 응답: ' + res.text.replace(/\s+/g, ' ').slice(0, 140), 12000); return; }
   const q = o && typeof o.question === 'string' ? o.question.trim() : '';
   const a = o && typeof o.answer === 'string' ? o.answer.trim() : '';
   const now = new Date().toISOString();
   if (q){
    /* 기존 기록 구조 그대로: q=질문, a=답변, cat=자동 분류, eng=gemini */
    const cc = classify(q, galPath), cat = canonCat(cc.cat);
    recs.unshift({id: uid(), q: q.slice(0, 2000), a: a.slice(0, 8000), cat, eng: 'gemini', created: now, updated: now, auto: cc.auto, keptId: ''});
    addToTaxonomy(cat); saveRecs(); setTab('gal'); renderGal(); renderRecent();
    toast('기록으로 저장했어요 · ' + catLabel(cat) + (cc.auto ? ' (자동 분류)' : ''), 5000);
   } else if (a){
    /* JSON 해석 실패 시: 사진 전체 설명을 답변으로만 저장 */
    const cc = classify('사진 기록', galPath), cat = canonCat(cc.cat);
    recs.unshift({id: uid(), q: '📷 사진 기록 · 질문 자동 생성 실패', a: a.slice(0, 8000), cat, eng: 'gemini', created: now, updated: now, auto: true, keptId: ''});
    addToTaxonomy(cat); saveRecs(); setTab('gal'); renderGal();
    toast('답변만 저장했어요 · 질문 만들기에 실패했어요 (다시 찍으면 개선될 수 있어요)', 6000);
   } else {
    toast(o && o.err ? '실패 · ' + o.err : '질문·답변을 만들지 못했어요 · 다시 시도해 주세요', 6000);
   }
  }).catch(err => {
   photoBtn.disabled = false;
   /* 데스크탑이면 F12 콘솔에서 요청·오류 전문을 볼 수 있게 기록 */
   try { console.error('[ORBITAL 사진기록] 전송 실패 · URL:', u, '· 오류:', err); } catch(le) {}
   const s = String(err || '');
   toast(s.indexOf('Failed to fetch') >= 0
    ? '전송 실패 · 브라우저가 응답을 읽지 못했어요 · ☁ 백업 버튼은 되나요? 백업은 되는데 이것만 실패면 웹앱이 아직 예전 버전으로 배포된 것 · 새 버전 배포 후 재시도, F12 콘솔에 상세 기록 있어요'
    : '전송 실패 · 인터넷 연결이나 URL을 확인해 주세요 (' + s + ')', 12000);
  });
 });

 /* ---------- 탭 ---------- */
  const TABS = {sch:'tabSch', memo:'tabMemo', gal:'tabGal', st:'tabSt', mem:'tabMem', lv:'tabLv'};
  /* v3.216: 기억 탭은 기본 숨김(사용자 요청) · ⚙ 설정 › 탭에서 다시 보이게 할 수 있음. 오늘의 기억 복습은 레벨 탭에 있음 */
  memTabPaint();
  /* v3.236: 탭을 바꾸면 페이지 길이가 갑자기 짧아져 브라우저가 스크롤을 끌어올림 → 위쪽 시계 창이 덜컥 움직였음. 바꾸는 순간의 화면 아래끝까지는 길이를 붙잡아 두고, 위로 올리는 만큼만 풀어 준다 */
 let tabHold = 0;
 const tabPad = () => { const c = getComputedStyle(document.body); return c.boxSizing === 'border-box' ? 0 : (parseFloat(c.paddingTop) || 0) + (parseFloat(c.paddingBottom) || 0); };
 function holdTabScroll(){ const v = Math.ceil(window.scrollY + window.innerHeight); tabHold = v; document.body.style.minHeight = Math.max(0, v - tabPad()) + 'px'; }
 window.addEventListener('scroll', () => { if (!tabHold) return; const v = Math.ceil(window.scrollY + window.innerHeight); if (v < tabHold){ tabHold = v; document.body.style.minHeight = Math.max(0, v - tabPad()) + 'px'; } if (window.scrollY < 4){ tabHold = 0; document.body.style.minHeight = ''; } }, {passive: true});
  function lvShow(){ try { return localStorage.getItem('orbital_lvshow_v1') === '1'; } catch(e) { return false; } }
  function lvShowSet(v){ try { localStorage.setItem('orbital_lvshow_v1', v ? '1' : '0'); } catch(e) {} }
  function lvVisible(){ return tab === 'st' && lvShow(); }
  function setTab(t){
   if (t !== tab || memoMode() !== (t === 'memo')) holdTabScroll();
   if (t === 'mem' && !memTabOn()) t = 'lv';
   if (t === 'lv'){ t = 'st'; lvShowSet(true); }   /* v3.244: 레벨은 공부 탭 안 「평가 자세히」로 합침 */
   const hl = t, before = curStore;
   if (t === 'memo'){ useStore('memo'); t = 'gal'; } else useStore('rec');
   if (galFind && (t !== 'gal' || before !== curStore)) setFind(false, true);
   tab = t; $('viewSch').hidden = t !== 'sch'; $('viewMemo').hidden = t !== 'memo'; $('viewGal').hidden = t !== 'gal'; $('viewMem').hidden = t !== 'mem'; $('viewLv').hidden = !(t === 'st' && lvShow()); $('viewSt').hidden = t !== 'st';
   Object.keys(TABS).forEach(k => $(TABS[k]).setAttribute('aria-selected', String(k === hl)));
   try { updGalCount(); } catch(e) {}
   if (t === 'memo') renderMemos(); else if (t === 'gal') renderGal(); else if (t === 'mem') renderMem(); else if (t === 'st'){ renderStudy(); if (lvShow()) renderLv(); } else renderSchedule();
   paintBar(); navSync();
  }
 $('tabSch').onclick = () => setTab('sch');
 $('tabMemo').onclick = () => setTab('memo');
 function galHome(){ if (galFind) setFind(false, true); $('barInput').value = ''; galPath = []; if (tab !== 'gal') setTab('gal'); else renderGal(); }
 $('addSch').onclick = () => { const i = $('barInput'); i.focus(); toast(`${sel.getMonth()+1}월 ${sel.getDate()}일 일정을 입력하세요`); };
 /* 좌우 밀기로 탭 이동 (v3.234 다시 정리)
    순서: 기록 → 공부 → 관심(메모) → (기억) → 일정 → 다시 기록 (v3.260) (둥글게 돎). 왼쪽으로 밀면 다음, 오른쪽으로 밀면 이전.
    밀기로 치지 않는 것: 입력칸·시계 자리(자기 밀기가 따로 있음)·옆으로 스크롤되는 것(칩 줄, 수식, 표, 그림 줄 등)·글자 고르는 중·천천히 끈 것(0.7초 넘게) */
 (function(){
  const order = ['gal','st','memo','mem','sch'], app = document.querySelector('.app'); let st = null;
  const hScroll = el => { for (; el && el !== app; el = el.parentElement){ if (el.scrollWidth > el.clientWidth + 4){ const ox = getComputedStyle(el).overflowX; if (ox === 'auto' || ox === 'scroll') return true; } } return false; };
  const curKey = () => memoMode() ? 'memo' : tab;   /* 메모는 기록 화면을 같이 써서 tab 값이 'gal' */
  app.addEventListener('touchstart', e => { const t = e.target; if (e.touches.length !== 1 || t.closest('input,textarea,select,[contenteditable],.clock-stage,.chips,.recent') || hScroll(t)){ st = null; return; } st = {x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now()}; }, {passive:true});
  app.addEventListener('touchmove', e => { if (st && e.touches.length !== 1) st = null; }, {passive:true});
  app.addEventListener('touchcancel', () => { st = null; }, {passive:true});
  app.addEventListener('touchend', e => { if (!st) return; const dx = e.changedTouches[0].clientX - st.x, dy = e.changedTouches[0].clientY - st.y, dt = Date.now() - st.t; st = null;
   if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * 0.5 || dt > 700) return;
   try { const sel = window.getSelection(); if (sel && String(sel).trim()) return; } catch(e) {}
   const od = order.filter(k => k !== 'mem' || memTabOn()), cur = od.indexOf(curKey()); if (cur < 0) return;
   const dir = dx < 0 ? 1 : -1, nx = od[(cur + dir + od.length) % od.length]; setTab(nx);
   const v = ['viewSch','viewMemo','viewGal','viewSt','viewLv','viewMem'].map(id => $(id)).find(x => x && !x.hidden);   /* v3.237: 시계 창(clkStage)도 section이라 그쪽이 흔들렸음 — 탭 화면만 고름 */ if (v){ v.classList.remove('sw-in-l', 'sw-in-r'); void v.offsetWidth; v.classList.add(dir > 0 ? 'sw-in-r' : 'sw-in-l'); setTimeout(() => v.classList.remove('sw-in-l', 'sw-in-r'), 400); }
  }, {passive:true});
 })();
 $('tabGal').onclick = () => {
  if (memoMode()){ setTab('gal'); return; }   /* v3.174: 메모 화면(속은 기록 화면)에서 기록 탭을 누르면 한 번에 기록으로 */
  galPickLv = -1;
  if (tab === 'gal'){ if (memQuery() || galPath.length > 1){ const t0 = galPath[0]; galHome(); if (t0 && !memQuery()){ galPath = [t0]; renderGal(); } return; } if (galPath.length){ galHome(); return; } setTab('gal'); return; }
  if (!galPath.length){ let lt = ''; try { lt = localStorage.getItem('orbital_gal_last') || ''; } catch(e) {} if (lt && themes.some(x => x.name === lt)) galPath = [lt]; }
  setTab('gal'); };
 $('tabMem').onclick = () => setTab('mem'); $('tabLv').onclick = () => setTab('lv'); $('tabSt').onclick = () => setTab('st');
 /* 뒤로가기: 탭을 옮기거나 분류로 들어가거나 찾기를 시작할 때마다 기록을 한 칸씩 남겨요. 뒤로 가면 바로 이전 화면으로 돌아와요 */
 let popping = false, curSig = '';
 const sigOf = () => (memoMode() ? 'memo' : tab) + '|' + (tab === 'gal' ? galPath.join('\u203a') + '|' + (memQuery() ? 'q' : '') : '');
 const stateOf = () => ({orb: 1, tab: memoMode() ? 'memo' : tab, path: tab === 'gal' ? galPath.slice() : [], q: tab === 'gal' && !!memQuery()});
 function navSync(){
  const now = sigOf(); if (now === curSig) return;
  const prev = curSig; curSig = now; if (popping) return;
  if (prev.endsWith('|q') && prev.slice(0, -1) === now){ try { history.back(); } catch(e) {} return; }   /* 찾기만 닫았으면 찾기 때 남긴 한 칸을 되돌려요 */
  if (winPushed && inWin()){ const on = !!winTop(); if (!on) winPushed = false; try { history.replaceState(on ? Object.assign(stateOf(), {win: 1}) : stateOf(), ''); } catch(e) {} return; }   /* 창을 닫으며 화면을 옮기면 창 때 남긴 한 칸을 그대로 씀 */
  try { history.pushState(stateOf(), ''); } catch(e) {}
 }
 /* v3.343 창(설정·일정 수정 등)이 열려 있을 때 뒤로가기는 그 창만 닫는다: 창이 열리면 한 칸을 남기고, 단추로 닫으면 그 칸을 되돌린다 */
 let winPushed = false, winBack = false;
 const inWin = () => { try { return !!(history.state && history.state.win); } catch(e) { return false; } };
 /* 맨 위에 떠 있는 창과 그것을 닫는 법. 창마다 있는 닫기를 그대로 써서 「그만둘까요?」 확인도 그대로 나온다 */
 function winTop(){
  const w = $('wkOv'); if (w && !w.hidden) return wkClose;
  const sp = $('stkPop'), sx = sp && sp.querySelector('.stk-x'); if (sx) return () => sx.click();
  if (document.querySelector('.qzov')) return () => document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
  const L = [...document.querySelectorAll('.modal-backdrop')].filter(x => x.style.display && x.style.display !== 'none').sort((a, b) => (+getComputedStyle(a).zIndex || 0) - (+getComputedStyle(b).zIndex || 0)), m = L[L.length - 1];
  return m ? () => m.click() : null;
 }
 function winSync(){
  if (winBack) return; const on = !!winTop();
  if (on && !winPushed){ winPushed = true; try { history.pushState(Object.assign(stateOf(), {win: 1}), ''); } catch(e) { winPushed = false; } }
  else if (!on && winPushed){ winPushed = false; if (inWin()){ winBack = true; try { history.back(); } catch(e) { winBack = false; } } }
 }
 { const mo = new MutationObserver(winSync); document.querySelectorAll('.modal-backdrop').forEach(x => mo.observe(x, {attributes: true, attributeFilter: ['style']}));
  const seen = new Set(), late = () => { ['wkOv', 'stkPop'].forEach(id => { const x = $(id); if (x && !seen.has(x)){ seen.add(x); mo.observe(x, {attributes: true, attributeFilter: ['hidden'], childList: true}); } }); winSync(); };
  new MutationObserver(late).observe(document.body, {childList: true}); }
 window.addEventListener('popstate', e => {
  if (winBack){ winBack = false; winSync(); return; }   /* 단추로 닫은 창의 한 칸을 되돌린 것: 화면은 그대로 */
  if (winPushed){ winPushed = false; const c = winTop(); if (c){ c(); try { history.replaceState(stateOf(), ''); } catch(e) {} winSync(); return; } }
  if (edPushed && document.querySelector('.gov')){ edPushed = false; closeEd(); }
  const st = e.state; if (!st || !st.orb) return;
  popping = true;
  try {
   { const want = st.tab === 'memo' ? 'memo' : 'rec'; useStore(want); }
   galPath = Array.isArray(st.path) ? st.path.slice() : [];
   if ((st.tab === 'gal' || st.tab === 'memo') && !st.q){ if (galFind) setFind(false, true); else if ($('engine').value === 'none' && $('barInput').value) $('barInput').value = ''; }
   setTab(TABS[st.tab] ? st.tab : 'sch');
  } finally { popping = false; }
  curSig = sigOf();
 });
 $('barInput').addEventListener('keydown', e => { if (e.key === 'Escape' && memQuery()){ galFindClear(); renderGal(); } });
 $('barFind').onclick = () => setFind(!galFind);
 $('barInput').addEventListener('keydown', e => { if (galFind && e.key === 'Enter' && !e.isComposing && e.keyCode !== 229){ e.preventDefault(); $('barInput').blur(); } }, true);

 /* ---------- 하단 한 줄 입력: 탭마다 하는 일이 정해져 있어요 (일정 / 메모 / 검색) ---------- */
 const PH = {sch:'예) 금요일 7시 운동', memo:'메모', gal:'질문을 입력하고 등록하세요', mem:'질문을 입력하고 등록하세요', lv:'', st:''};
 /* v3.290 날짜 없이 행사 이름만 적은 일정(「○○중학교 졸업식」) → 서버(worker/event.js)가 날짜를 찾음.
    「찾아서」라고 하면 언제나, 아니면 학교 행사가 들어 있거나 널리 알려진 행사 이름으로 끝날 때만. 달력에서 다른 날을 골라 둔 상태면 그 날에 그냥 등록 */
 let evSel = null;   /* 방금 찾아서 옮겨 간 날(사용자가 고른 날이 아님) */
 function evQuery(t){
  const ASK = /\s*(?:(?:날짜|일정|날)(?:를|을)?\s*)?(?:찾아서?|검색해서?|알아보고)(?:\s*(?:줘|주세요|봐|봐\s*줘))?\s*$|\s*언제(?:야|지|예요|인지)?\s*\??\s*$/;
  const asked = ASK.test(t), q = t.replace(ASK, '').replace(/\s*(?:날짜|일정)(?:를|을)?\s*$/, '').trim(); if (q.length < 4) return null;
  if (asked) return {q, title: q, asked};
  /* v3.291: 학교 행사는 문장 속에 있어도(「○○중학교 졸업식 참석, 점심 예약」) 그 부분으로 찾고 제목은 적은 그대로 */
  const m = q.match(/(?:[가-힣]{2}\s+)?[가-힣A-Za-z0-9]{2,}(?:초등학교|중학교|고등학교|여중|여고|초|중|고)\s+(?:[^\s,]+\s+)?(?:졸업식|종업식|입학식|개학식?|시업식|방학식?|여름\s?방학|겨울\s?방학|중간고사|기말고사|체육대회|운동회|축제|학예회)/);
  if (m) return {q: m[0].trim(), title: q, part: m[0].trim() !== q};
  return /\S\s?(?:축제|페스티벌|콘서트|박람회|마라톤(?:\s?대회)?|필기\s?시험|실기\s?시험|원서\s?접수|합격자\s?발표)$/.test(q) ? {q, title: q} : null;
 }
 function analyzeSch(t, now){
  const p = parseWhen(t, now);
  let d = p.date ? midnight(p.date) : midnight(sel);
  if (!p.date && p.time && sameDay(d, now) && tmin(p.time) < now.getHours()*60 + now.getMinutes()) d = addDays(d, 1);
  const find = ON_CF && !p.date && p.repeat === '없음' ? evQuery(p.title || t) : null, use = !!find && (find.asked || sameDay(sel, now) || (evSel && sameDay(sel, evSel)));
  return {kind:'schedule', title: use ? find.title : p.title || t, date: d, time: p.allday ? '' : (p.time || ''), repeat: p.repeat, repeatDays: p.repeat === '매주' ? p.rdays : [], find: use ? find.q : '', part: use && !!find.part, warn: use ? '' : p.warn, show: p.show, raw: t};
 }
 function analyze(raw){
  const t = raw.trim(); if (!t) return null; const now = new Date();
  if (tab === 'gal') return {kind:'search', q: t.replace(/^[?？]\s*/, '')};
  if (tab === 'memo'){ const p = parseWhen(t, now); return {kind:'memo', text:t, whenHint: !!(p.date || p.time)}; }
  if (tab === 'mem') return {kind:'memq', text:t};
  return analyzeSch(t, now);
 }
 function autoGrow(){ const t = $('barInput'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 168) + 'px'; $('barSend').classList.toggle('empty', !t.value.trim()); }
 let lastMQ = '';
 /* v3.148: 기록 찾기 = 아래 입력창 왼쪽 🔎 → 찾기 모드(초록) · 오른쪽 버튼은 하나(➤ 등록 / 🔎 찾기) · 찾기 모드에선 질문 등록 안 됨 */
 let galFind = false;
 const findOn = () => galFind || $('engine').value === 'none';
 const memQuery = () => (tab === 'gal' && findOn() ? $('barInput').value.trim() : '');
 function paintFind(){ const on = galFind && tab === 'gal';
  $('bar').classList.toggle('finding', on); $('barFind').innerHTML = on ? ICO.x : ICO.find; $('barFind').setAttribute('aria-label', on ? '찾기 닫기' : '기록 찾기'); $('barFind').title = on ? '찾기 닫기' : '기록 찾기';
  $('barSend').innerHTML = on ? ICO.find : ICO.up; $('barSend').setAttribute('aria-label', on ? '찾기' : '등록'); $('barInput').setAttribute('enterkeyhint', on ? 'search' : 'enter');
  if (on) $('barInput').placeholder = '🔎 기록에서 찾을 낱말 (질문·답변·분류)'; }
 function setFind(on, quiet){ galFind = !!on; $('barInput').value = ''; $('barInput').style.height = 'auto'; paintFind(); if (!galFind) $('barInput').placeholder = PH[tab];
  if (!quiet){ if (tab === 'gal') renderGal(); if (galFind) $('barInput').focus(); } }
 const galFindClear = () => { if (galFind) setFind(false, true); else if ($('engine').value === 'none') $('barInput').value = ''; };
 function memMatch(r, toks){ const h = (r.q + ' ' + stripC(r.a) + ' ' + (r.cat ? Object.values(r.cat).filter(v => typeof v === 'string').join(' ') : '')).toLowerCase(); return toks.every(t => h.includes(t)); }
 function updatePreview(){
  if (tab === 'gal' && memQuery() !== lastMQ){ renderGal(); return; }
  autoGrow();
  const pv = $('preview'), raw = $('barInput').value, a = analyze(raw); pv.innerHTML = '';
  if (memoMode() && tab === 'gal'){ pv.className = 'preview none'; pv.textContent = ''; return; }   /* v3.174: 메모는 입력 중 분류·검색 안내를 안 보여 줌 */
  if (!a){ pv.className = 'preview none'; pv.textContent = tab === 'sch' ? '시간과 내용을 적으면 일정으로 등록돼요' : tab === 'gal' ? (memoMode() ? '' : galPath.length ? '검색어를 쓰면 이 분류 안에서 자동으로 기록돼요' : '검색어를 쓰면 알맞은 분류에 자동으로 기록돼요') : ''; return; }
  pv.className = 'preview';
  const span = document.createElement('span');
  const act = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pv-act'; b.textContent = label; b.onclick = fn; pv.append(b); };
  if (a.kind === 'search' && findOn()){ const toks = a.q.toLowerCase().split(/\s+/).filter(Boolean), n = recs.filter(r => memMatch(r, toks)).length; span.textContent = `🔎 기록에서 찾는 중 · ${n}개`; pv.append(span); act('＋ 질문으로 기록', () => { doSearch(a.q); finishInput(); }); }
  else if (a.kind === 'search'){ const eng = $('engine').value; const c = classify(a.q, galPath); span.textContent = `🔎 ${NAMES[eng] || (eng === 'summary' ? '요약 정리' : eng)} · 분류 ▸ ${catLabel(c.cat)}`; pv.append(span); if (eng !== 'summary' && eng !== 'none' && !AIP[eng]) act('📋 질문 복사', () => copyQuestion(a.q)); }
  else if (a.kind === 'memq'){ const nl = a.text.indexOf('\n'), qq = (nl < 0 ? a.text : a.text.slice(0, nl)).trim(), c = classify(qq, []); span.textContent = '🧠 기억 · 질문으로 등록' + (nl < 0 ? ' (답은 나중에)' : ' · 둘째 줄부터는 답') + ' · 분류 ▸ ' + (catLabel(c.cat) || '자동'); pv.append(span); if (nl < 0) act('🤖 AI에게 답 맡기기', () => { saveMemQ(a.text, true); finishInput(); }); }
  else if (a.kind === 'schedule' && a.find){ span.textContent = `🔎 날짜를 찾아서 등록 · ${a.find}`; pv.append(span); act('📅 ' + relDate(a.date) + '로 등록', () => { saveSchedule(a); finishInput(); }); }
  else if (a.kind === 'schedule'){ span.textContent = `📅 일정 · ${relDate(a.show || a.date)} ${fmtT(a.time)}${a.repeat !== '없음' ? ' · ' + schRep(a) : ''} · ${a.title}` + (a.warn ? `\n⚠ ${a.warn}. 날짜를 확인해 주세요` : ''); pv.classList.toggle('warn', !!a.warn); pv.append(span); act('📝 메모로', () => { saveMemo(raw.trim()); finishInput(); }); }
  else { const tg = extractTags(a.text); span.textContent = '📝 메모' + (tg.length ? ' · ' + tg.map(x => '#' + x).join(' ') : ''); pv.append(span); if (a.whenHint) act('📅 일정으로', () => { if (addSchedule(analyzeSch(raw.trim(), new Date()))) finishInput(); }); }
 }
 function renderPathBar(){
  const box = $('pathBar'); box.innerHTML = ''; box.hidden = tab !== 'gal' || memoMode(); if (box.hidden) return;
  const l = document.createElement('span'); l.textContent = '📍 ' + (galPath.length ? galPath.join(' › ') : '전체 · 자동 분류'); box.append(l);
  if (galPath.length){ const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕ 자동으로'; x.onclick = () => { galPath = []; renderGal(); }; box.append(x); }
 }
 function paintBar(){ $('bottomBar').hidden = lvVisible() || tab === 'st'; $('engine').hidden = true; $('barFind').hidden = tab !== 'gal'; $('barInput').placeholder = memoMode() ? '메모 질문(제목)을 입력하고 등록하세요' : PH[tab]; paintFind(); renderPathBar(); renderRecent(); updatePreview(); requestAnimationFrame(syncBottomSpace); }
 $('barInput').addEventListener('input', updatePreview);
 $('barInput').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229 && matchMedia('(pointer:fine)').matches) { e.preventDefault(); go(); } });
 // 하단 입력 패널 높이만큼 본문 여백을 자동 확보해 마지막 카드가 가려지지 않게 합니다.
 function syncBottomSpace(){
  const bar = $('bottomBar');
  const h = Math.ceil(bar.getBoundingClientRect().height);
  document.body.style.paddingBottom = `calc(${h + 24}px + env(safe-area-inset-bottom))`;
  try { ytMiniPos(); } catch(e) {}
 }
 if ('ResizeObserver' in window){
  const barObserver = new ResizeObserver(syncBottomSpace);
  barObserver.observe($('bottomBar'));
 } else {
  window.addEventListener('resize', syncBottomSpace);
 }
 window.addEventListener('orientationchange', () => setTimeout(syncBottomSpace, 150));
 syncBottomSpace();
 /* v3.151: 휴대폰에서 ➤·🔎를 누르면 손가락이 닿는 순간 입력창이 포커스를 잃고 → 키보드가 내려가며 입력줄이 아래로 움직여
    정작 '누름'이 버튼을 빗나가던 문제. 손가락이 닿는 순간(pointerdown)에 바로 실행하고, 뒤따르는 진짜 click은 한 번 무시한다 */
 document.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || !e.isPrimary) return;
  const b = e.target && e.target.closest && e.target.closest('.send-btn, .find-btn'); if (!b || b.disabled || b.hidden) return;
  e.preventDefault(); b.__fast = Date.now(); b.click();
 }, true);
 document.addEventListener('click', e => {
  if (!e.isTrusted) return; const now = Date.now();
  document.querySelectorAll('.send-btn, .find-btn').forEach(b => { if (b.__fast && now - b.__fast < 900){ b.__fast = 0; e.preventDefault(); e.stopPropagation(); } });
 }, true);
 if (window.visualViewport){ const vv = window.visualViewport, fit = () => { const off = Math.max(0, window.innerHeight - vv.height - vv.offsetTop); const typing = document.activeElement === $('barInput'); $('bottomBar').style.transform = (typing && off > 120) ? `translateY(${-off}px)` : ''; }; vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); $('barInput').addEventListener('blur', fit); }
 $('barInput').addEventListener('focus', () => setTimeout(() => $('barInput').scrollIntoView({block:'nearest'}), 300));
 $('engine').value = 'summary';
 const ENGINES = {
  google: q => 'https://www.google.com/search?q=' + encodeURIComponent(q),
  naver: q => 'https://search.naver.com/search.naver?query=' + encodeURIComponent(q),
  chatgpt: q => 'https://chatgpt.com/?q=' + encodeURIComponent(q),
  claude: q => 'https://claude.ai/new?q=' + encodeURIComponent(q),
  gemini: q => 'https://gemini.google.com/app?prompt=' + encodeURIComponent(q)
 };
 function renderRecent(){
  const box = $('recent'); box.innerHTML = ''; const seen = new Set();
  if (tab === 'gal' && !memoMode()) recs.forEach(r => { if (seen.size >= 6 || seen.has(r.q)) return; seen.add(r.q);
   const b = document.createElement('button'); b.type = 'button'; b.textContent = r.q; b.onclick = () => { $('barInput').value = r.q; updatePreview(); $('barInput').focus(); }; box.append(b); });
  box.hidden = !seen.size;
 }
 function copyQuestion(q){
  try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(q).then(() => toast('질문을 복사했어요. 외부 앱 입력창을 길게 눌러 붙여넣으세요.', 4500)).catch(() => { $('barInput').value = q; $('barInput').focus(); $('barInput').select(); toast('자동 복사가 제한됐어요. 입력창의 질문을 길게 눌러 복사하세요.', 5000); }); return; } } catch(e) {}
  $('barInput').value = q; $('barInput').focus(); $('barInput').select(); toast('질문이 입력창에 남아 있어요. 길게 눌러 복사하세요.', 5000);
 }
 function fallbackCopyQuestion(q){
  // 권한이 제한된 로컬 HTML에서도 임시 입력영역으로 복사를 시도한다.
  const ta = document.createElement('textarea');
  ta.value = q; ta.setAttribute('readonly', '');
  ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.pointerEvents = 'none';
  document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, ta.value.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch(e) {}
  ta.remove();
  return ok;
 }
 function openSite(eng, q){
  if (memoMode()) return false;
  if (!ENGINES[eng]) return;
  // 질문은 기록에 저장하고 클립보드에 복사하되, ORBITAL 입력창에는 남기지 않는다.
  let copyPromise = null;
  try {
   if (navigator.clipboard && navigator.clipboard.writeText) {
    copyPromise = navigator.clipboard.writeText(q).then(() => {
     toast('질문을 복사했어요. 외부 앱 입력창에서 붙여넣기 하세요.', 4500);
     return true;
    }).catch(() => {
     const ok = fallbackCopyQuestion(q);
     toast(ok ? '질문을 복사했어요. 외부 앱에서 붙여넣기 하세요.' : '자동 복사가 제한됐을 수 있어요. 기록에서 질문을 다시 열어 복사할 수 있어요.', 5000);
     return ok;
    });
   } else {
    const ok = fallbackCopyQuestion(q);
    toast(ok ? '질문을 복사했어요. 외부 앱에서 붙여넣기 하세요.' : '자동 복사가 제한됐을 수 있어요. 기록에서 질문을 다시 열어 복사할 수 있어요.', 5000);
   }
  } catch(e) {
   const ok = fallbackCopyQuestion(q);
   toast(ok ? '질문을 복사했어요. 외부 앱에서 붙여넣기 하세요.' : '자동 복사가 제한됐을 수 있어요. 기록에서 질문을 다시 열어 복사할 수 있어요.', 5000);
  }
  return openExternal(ENGINES[eng](q), NAMES[eng] || '사이트');
 }
 /* 새 창 열기: Kiwi 같은 브라우저는 window.open을 팝업으로 막는 일이 있어서, 링크(<a target=_blank>)를 누르는 방식으로 열고,
    그래도 안 열린 듯하면(이 페이지가 가려지지 않으면) 직접 눌러 열 수 있는 링크를 띄움 */
 function openExternal(url, label){
  let ok = false;
  try { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove(); ok = true; } catch(e) {}
  if (!ok){ try { ok = !!window.open(url, '_blank', 'noopener'); } catch(e) {} }
  let hid = false; const onVis = () => { if (document.hidden) hid = true; }; document.addEventListener('visibilitychange', onVis); window.addEventListener('pagehide', onVis);
  setTimeout(() => { document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', onVis); if (!hid && !document.hidden) showOpenFallback(url, label); }, 1300);
  return true;
 }
 function showOpenFallback(url, label){
  let el = $('openFb'); if (!el){ el = document.createElement('div'); el.id = 'openFb'; el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(150px + env(safe-area-inset-bottom));z-index:9600;display:flex;align-items:center;gap:10px;padding:11px 14px;border-radius:16px;background:rgba(30,45,68,.96);color:#fff;font-size:13.5px;box-shadow:0 8px 24px rgba(0,0,0,.3)'; document.body.appendChild(el); }
  el.innerHTML = ''; const t = document.createElement('span'); t.style.flex = '1'; t.textContent = '새 창이 안 열렸다면'; const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = '↗ ' + (label || '사이트') + ' 열기'; a.style.cssText = 'background:linear-gradient(135deg,#2f9bee,#38c9ee);color:#fff;text-decoration:none;font-weight:700;padding:8px 14px;border-radius:999px;white-space:nowrap';
  const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', '닫기'); x.style.cssText = 'border:0;background:transparent;color:#cfe0f5;font-size:16px;padding:4px 6px'; const hide = () => { el.remove(); clearTimeout(el._t); }; x.onclick = hide; a.addEventListener('click', () => setTimeout(hide, 300));
  el.append(t, a, x); clearTimeout(el._t); el._t = setTimeout(hide, 15000);
 }
 /* v3.181: Cloudflare 주소(*.workers.dev)에서 열면 AI·사진·영상 요청은 같은 서버의 /api/gas 로 보냄(구글 스크립트 URL 불필요). 백업은 그대로 구글 URL 사용 */
 const ON_CF = /\.workers\.dev$/i.test(location.hostname);
 /* v3.285: 예비 주소(GitHub Pages)에는 서버가 없어 주식·자동 동기화가 안 됨 → 원래 주소를 열고 이 기기 내용을 넘겨 합침 */
 const CF_HOME = 'https://orbital.sunow.workers.dev', GH_HOME = 'https://sunow-7.github.io';
 var bringOn = false;
 function goHome(){
  const w = window.open(CF_HOME + '/?bring=1', '_blank'); if (!w){ location.href = CF_HOME; return; }
  toast('새로 열린 화면에서 ORBITAL 비밀번호를 넣으면 내용이 옮겨져요', 6000);
  if (bringOn) return; bringOn = true;
  window.addEventListener('message', e => { if (e.origin !== CF_HOME || !e.data || !e.source) return;
   if (e.data.t === 'orbital-ready') e.source.postMessage({t: 'orbital-bring', text: backupText()}, CF_HOME);
   if (e.data.t === 'orbital-done') toast('원래 주소로 옮겼어요 · 이제 그 주소로 쓰세요', 6000); });
 }
 function aiUrl(){ return ON_CF ? '/api/gas' : syncCfg.url; }
 /* ORBITAL 안에서 AI에게 바로 질문: 구글 연동의 Apps Script(askAI) → Gemini 답변을 받아 이 기록의 답변으로 저장 */
 /* v3.142~143: 바로질문을 전기기사 자격증 맞춤으로 · 빠른 답변(Gemini 생각 수준 low 요청) */
 const EXAM_RULE = '[역할] 당신은 한국 전기기사 자격증(필기·실기) 전문 강사입니다. 과목: 전기자기학, 전력공학, 전기기기, 회로이론 및 제어공학, 전기설비기술기준(KEC). 법규·설비 문제는 KEC 기준을 우선하고, 옛 기준과 다르면 함께 표시하세요. 경우가 나뉘면 경우별로 구분하되 군더더기는 빼고, 시험에 자주 나오는 함정을 놓치지 마세요. 뜻이 여러 분야에 걸친 용어(예: 수두·역률·접지)는 일반 상식·다른 분야(상수도·토목·일상 용어 등)의 뜻이 아니라 전기기사 시험의 어느 과목·단원(예: 전력공학 › 수력발전)에서 나오는지 먼저 정한 뒤 그 단원의 출제 관점으로 답하고, 정답 줄 끝에 (과목 › 단원)을 붙이세요.\n[먼저 판단] 질문이 전기·전기기사 시험과 관련이 없으면(예: 수학 난제, 역사, 일상, 코딩 등) 전기기사와 억지로 엮거나 "시험 범위가 아니다"라고 답하지 말고, 그 분야를 잘 아는 선생님으로서 질문 자체에 제대로 답하세요.\n\n[질문] ';
 /* AI 답변 표기 규칙: 수식을 한글로 풀어 쓰지 않고 기호($…$ LaTeX)로 */
 const FLOW_RULE = '\n\n[답변 형식 · 전기기사와 관련 없는 질문] 인사·서론 없이 마크다운 기호 ** 없이, 다음 순서로 쓰세요.\n요약: (한두 줄 결론)\n설명: (핵심 내용을 줄 앞에 - 를 붙여 3~6줄. 예시가 도움이 되면 짧은 예시 하나)\n더 알아두기: (관련 사실이나 흔한 오해 한 줄)\n이때 (과목 › 단원) 표시와 아래 전기기사 형식은 쓰지 마세요.\n\n[답변 형식 · 전기기사 관련 질문] 긴 문장·인사·서론 금지. 단답형으로, 아래 4부분만 이 순서로 쓰세요(마크다운 기호 ** 사용 금지).\n정답: (결론 한 줄. 시험에 나오는 핵심 수치는 빠짐없이 — 예: 직류/교류 값, 단위, 조건)\n핵심: (항목마다 한 줄, 줄 앞에 - . 공식·수치·구분(직류/교류, 종류별 값 등)을 단답으로. 공식은 $...$ LaTeX 수식으로 쓰고 값을 대입한 결과까지)\n연상: (단서) → (단계) → (단계) → (정답)\n암기팁: (외우기 쉬운 말 한 줄 — 두문자·말장난·비교 중 하나)';
 /* v3.154: 그림(도식)과 사진·영상 검색어 */
 const MEDIA_RULE = '\n\n[그림] 회로도·페이저도·파형·구조처럼 그림이 이해에 꼭 도움이 될 때만, 답 맨 끝에 ```svg 코드블록으로 간단한 도식을 하나 그리세요(viewBox="0 0 320 200", line·rect·circle·path·polyline·text만, 글자는 짧게, 색은 검정 위주, 2000자 이내). 필요 없으면 그리지 마세요.\n[검색어] 마지막 줄에 사진·영상 검색용 핵심어를 "검색어: (한국어 2~4단어)" 형식으로 꼭 쓰세요.';
 const MATH_RULE = '\n\n[표기 규칙] 수식·단위·수치는 한글로 풀어 쓰지 말고 기호로 쓰세요. 예: "8.854 곱하기 10의 마이너스 12제곱" 대신 $\\varepsilon_0 \\approx 8.854\\times10^{-12}\\,\\mathrm{F/m}$. 수식은 모두 $...$ 안에 LaTeX로 쓰고, $ 밖에서는 \\sqrt·\\times 같은 명령을 쓰지 않습니다.';
 const aiBusy = new Set();
 const pickProv = r => AIP[$('engine').value] || (r.eng === 'groq' ? 'groq' : 'claude');
 function askAI(rec, prov, forceSearch, userAsk){
  if (memoMode() && !userAsk){ toast('🔒 메모는 버튼을 직접 누를 때만 AI에 보내요', 3000); return false; }
  const st0 = curStore;
  const srchAsked = !!forceSearch || needSearch(rec.q);
  prov = forceSearch ? 'claude' : (prov || pickProv(rec));
  const u = aiUrl();
  if (!u){ toast('⚙ 설정 → ☁️ 구글에 백업에 웹 앱 URL(/exec)을 먼저 저장해 주세요 · 질문은 기록으로 남겨 뒀어요', 6000); return false; }
  if (aiBusy.has(rec.id)) return false;
  const id = rec.id, q = rec.q; aiBusy.add(id); if (tab === 'gal') renderGal();
  /* v3.152: 먼저 고른 AI가 7초 안에 답을 못 주면 다른 AI에게도 같이 묻고 먼저 온 답을 저장 */
  const handle = o => {
   const a = typeof o.answer === 'string' ? o.answer.trim() : '';
   const t = recIn(st0, id);
   if (!t){ toast('그 사이 기록이 지워져서 답변을 저장하지 못했어요'); return; }
   t.a = (a.slice(0, 7000) + srcText(o, srchAsked) + whoLine(o)).slice(0, 8000); t.eng = o.prov || prov; t.updated = new Date().toISOString(); if (st0 === curStore) galOpen.add(id); saveRecsIn(st0);
   toast('🤖 ' + (PROV_NAME[o.prov] || o.prov) + (o.model ? ' · ' + o.model : '') + ' 답변을 기록에 저장했어요', 4500);
  };
  aiRace(EXAM_RULE + q + FLOW_RULE + MATH_RULE + MEDIA_RULE, prov, {thinking: 'low', search: srchAsked, sq: String(q).slice(0, 300)}, !!userAsk).then(handle).catch(err => {
   try { console.error('[ORBITAL AI 질문] 전송 실패 · URL:', u, '· 오류:', err); } catch(le) {}
   const em = String((err && err.message) || err || '').slice(0, 120);
   if (em === 'TIMEOUT'){ toast('AI가 ' + Math.round((prov === 'claude' ? CLAUDE_MS : ANSWER_MS) / 1000) + '초 안에 답하지 못했어요 · 잠시 뒤 🤖 버튼으로 다시 시도해 주세요', 8000); return; }
   if (!/failed to fetch|networkerror|load failed|network request failed/i.test(em)){ toast('AI 실패 · ' + em, 8000); return; }
   const isNet = /failed to fetch|networkerror|load failed|network request failed/i.test(em);
   toast(isNet
    ? '구글 서버의 응답을 읽지 못했어요 (' + em + ') · 구글 스크립트 쪽 문제예요: 스크립트 편집기에서 testAskAI 실행 → 권한 허용 → [새 버전] 배포를 확인해 주세요'
    : '앱 내부 오류로 중단됐어요 (' + em + ') · 이 문구를 그대로 알려 주세요', 14000);
  }).finally(() => { aiBusy.delete(id); if (tab === 'gal') renderGal(); });
  return true;
 }
 function doSearch(q){
  let eng = memoMode() ? 'summary' : $('engine').value; const c = classify(q, galPath);
  if (!memoMode() && eng === 'summary' && !/^\s*https?:\/\/\S+\s*$/.test(q)) eng = 'ai';   /* v3.256: 기록에 질문을 넣으면 바로 AI가 답하고 저장(한 번에 끝) */
  const cat = canonCat(c.cat), now = new Date().toISOString();
  const rec = {id: uid(), q: q.slice(0, 2000), a: '', cat, eng: AIP[eng] || eng, created: now, updated: now, auto: c.auto, keptId: ''};
  { const yid = /^\s*https?:\/\/\S+\s*$/.test(q) && ytIdOf(q);   /* v3.174: 유튜브 주소만 넣으면 영상 기록으로(제목은 유튜브에서 받아 옴, AI 안 씀) */
   if (yid){ rec.q = '▶ 유튜브 영상'; rec.a = q.trim(); rec.eng = 'summary'; recs.unshift(rec); addToTaxonomy(cat); saveRecs(); galOpen.add(rec.id); renderGal(); renderRecent(); toast('▶ 영상을 저장했어요 · 제목을 불러오는 중…', 3000);
    const st0 = curStore, rid = rec.id;
    fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + yid)).then(r => r.json()).then(o => { const t = o && typeof o.title === 'string' ? o.title.trim().slice(0, 200) : ''; const cur = recIn(st0, rid); if (!t || !cur || cur.q !== '▶ 유튜브 영상') return; cur.q = t; cur.updated = new Date().toISOString(); saveRecsIn(st0); try { renderGal(); } catch(e) {} }).catch(() => {});
    return; } }
  recs.unshift(rec);
  addToTaxonomy(cat); saveRecs();
  if (AIP[eng]){ galOpen.add(rec.id); const started = askAI(rec, AIP[eng]); if (!started) galEdit.add(rec.id); renderGal(); renderRecent(); if (started) toast('🤖 AI에게 묻는 중… 답변이 오면 이 기록에 저장돼요 · ' + catLabel(cat) + (c.auto ? ' (자동 분류)' : ''), 5000); return; }
  const opened = eng === 'summary' || eng === 'none' ? false : openSite(eng, q);
  if (eng === 'summary') { galEdit.add(rec.id); galOpen.add(rec.id); }
  renderGal(); renderRecent();
  if (eng === 'summary') toast(memoMode() ? '📝 메모로 등록했어요 · 내용을 직접 쓰거나 🤖 AI에게 묻기를 누르세요' : '🧠 질문으로 등록했어요 · 답을 직접 쓰거나 위 🤖 AI에게 묻기를 누르세요', 4200);
  else toast('기록 · ' + catLabel(cat) + (c.auto ? ' (자동 분류)' : '') + (eng === 'none' ? '' : opened ? ` · ${NAMES[eng]}로 검색` : ' · 사이트가 열리지 않으면 ↗ 다시 검색'), 4200);
 }
 const schRep = a => a.repeat === '매주' && a.repeatDays.length ? '매주 ' + wkSort(a.repeatDays).join('·') : a.repeat === '매월' ? '매월 ' + (a.date.getDate() === 31 ? '마지막 날' : a.date.getDate() + '일') : a.repeat;
 function saveSchedule(a){
  schedules.push({id:uid(), title:a.title, date:dkey(a.date), time:a.time, repeat:a.repeat, repeatDays:a.repeatDays, remind:'', rint:'', rcnt:''}); if (!saveSch()) schedules.pop();
  const past = a.time && sameDay(a.date, new Date()) && tmin(a.time) < new Date().getHours() * 60 + new Date().getMinutes();
  let off = past ? '' : offNote({time: a.time}); try { const d = dkey(new Date()); if (off && localStorage.getItem('orbital_offnote') === d) off = ''; else if (off) localStorage.setItem('orbital_offnote', d); } catch(e) {}   /* 등록할 때는 하루 한 번만 */
  sel = a.show || a.date; setTab('sch'); toast(`일정 등록 · ${relDate(sel)} ${fmtT(a.time)}` + (a.repeat !== '없음' ? ' · ' + schRep(a) : '') + (past ? ' · ⚠ 이미 지난 시각이에요' : off ? ' · ' + off : ''), past ? 4500 : off ? 6000 : undefined);
 }
 /* v3.290 행사 날짜 찾기: 결과는 일정 화면 위 카드(#evCard)에. 확실하면 바로 등록하고 「되돌리기」, 아니면 물어봄 */
 let warnSeen = '';
 /* 날짜가 미심쩍으면(a.warn) 저장하지 않고 입력창에 남겨 두고, 같은 글로 한 번 더 누르면 그대로 저장. 저장했으면 true */
 function addSchedule(a){
  if (a.warn && warnSeen !== a.raw){ warnSeen = a.raw; if (tab !== 'sch') setTab('sch'); $('barInput').value = a.raw; updatePreview(); toast('⚠ ' + a.warn + ' · ' + relDate(a.show || a.date) + '가 맞으면 한 번 더 등록해 주세요', 6000); return false; }
  warnSeen = ''; if (a.find) evFind(a); else saveSchedule(a); return !saveBad.has(K.sch);
 }
 let evSeq = 0;
 function evCard(head, lines, btns){
  const c = $('evCard'); c.innerHTML = ''; c.hidden = !head; if (!head) return;
  const h = document.createElement('div'); h.className = 'ev-h'; const b = document.createElement('b'); b.textContent = head; const x = document.createElement('button'); x.type = 'button'; x.className = 'ev-x'; x.textContent = '✕'; x.setAttribute('aria-label', '닫기'); x.onclick = () => { evSeq++; evCard(''); }; h.append(b, x); c.append(h);
  (lines || []).filter(Boolean).forEach(t => { const d = document.createElement('div'); d.className = 'ev-l'; if (typeof t === 'string') d.textContent = t; else d.append(t); c.append(d); });
  if (btns && btns.length){ const r = document.createElement('div'); r.className = 'ev-b'; btns.forEach(([t, fn]) => { const m = document.createElement('button'); m.type = 'button'; m.className = 'm-mini'; m.textContent = t; m.onclick = fn; r.append(m); }); c.append(r); }
  requestAnimationFrame(() => c.scrollIntoView({block: 'center', behavior: 'smooth'}));
 }
 const evDay = s => { const d = new Date(s + 'T00:00:00'); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${DAYS[d.getDay()]})`; };
 function evFind(a, school){
  const my = ++evSeq, day0 = a.date; setTab('sch'); evCard('🔎 날짜를 찾고 있어요…', [a.find]);
  const manual = [['📅 ' + relDate(day0) + '로 등록', () => { evCard(''); saveSchedule(Object.assign({}, a, {date: day0})); refreshAll(); }], ['✏️ 날짜 직접 적기', () => { evCard(''); $('barInput').value = a.title + ' '; updatePreview(); $('barInput').focus(); }]];
  const pick = (o, label) => (o.schools || []).map(s => [label + s.name + ' · ' + (s.addr || '').split(' ').slice(0, 2).join(' '), () => evFind(a, s)]);
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 60000);
  fetch('/api/gas', {method: 'POST', body: JSON.stringify({action: 'findEvent', q: a.find, school}), signal: ac.signal}).then(r => r.json()).then(o => {
   if (my !== evSeq) return;
   if (!o || o.err) throw new Error((o && o.err) || '답이 비어 있어요');
   if (!o.found){ evCard(o.choose ? '🏫 어느 학교인가요?' : '🔎 날짜를 찾지 못했어요', [a.find, o.why], pick(o, '').concat(o.choose ? [] : manual)); return; }
   let src = null; if (o.src){ src = document.createElement(/^https?:/.test(o.src.uri || '') ? 'a' : 'span'); src.textContent = '출처: ' + o.src.title; if (src.tagName === 'A'){ src.href = o.src.uri; src.target = '_blank'; src.rel = 'noopener noreferrer'; } }
   const time = a.time || o.time || '', when = evDay(o.date) + (o.end ? ' ~ ' + evDay(o.end) : '') + (time ? ' ' + fmtT(time) : ''), info = [a.title + ' · ' + when, o.place, src, time ? '' : '시작 시각은 안 나와 있어서 종일로 넣어요'];
   const put = () => {
    const same = schedules.find(s => s.date === o.date && nkey(s.title) === nkey(a.title)); let id = same && same.id;
    if (!same){ saveSchedule(Object.assign({}, a, {date: new Date(o.date + 'T00:00:00'), time})); id = schedules[schedules.length - 1].id; } else { sel = new Date(o.date + 'T00:00:00'); }
    evSel = sel; refreshAll();
    const undo = () => { schedules = schedules.filter(s => s.id !== id); saveSch(); };
    evCard(same ? '📅 이미 등록돼 있어요' : '✅ 찾아서 등록했어요', info, (same ? [] : [['↩ 되돌리기', () => { undo(); evCard(''); refreshAll(); toast('등록을 되돌렸어요'); }]]).concat(!same && a.part ? [['📅 ' + relDate(day0) + '로 옮기기', () => { undo(); evCard(''); saveSchedule(Object.assign({}, a, {date: day0})); refreshAll(); }]] : []).concat((o.schools || []).length ? [['🏫 다른 학교예요', () => { if (!same) undo(); refreshAll(); evCard('🏫 어느 학교인가요?', [a.find], pick(o, '')); }]] : []));
   };
   if (o.sure) put(); else evCard('🤔 이 날짜가 맞나요?', info, [['✅ 이 날로 등록', put]].concat(manual));
  }).catch(e => { if (my === evSeq) evCard('⚠ 날짜를 찾지 못했어요', [a.find, e && e.name === 'AbortError' ? '너무 오래 걸려서 멈췄어요' : navigator.onLine === false ? '인터넷이 끊겨 있어요' : String((e && e.message) || e).slice(0, 160)], [['🔄 다시 찾기', () => evFind(a, school)]].concat(manual)); }).finally(() => clearTimeout(tm));
 }
 function saveMemo(text){
  memos.push({id:uid(), text, created:new Date().toISOString(), pinned:false, f: memoPath.slice()}); save(K.memos, memos);
  activeTag = null; memoQuery = ''; setTab('memo'); toast('메모로 저장했어요');
 }
 function finishInput(){ $('barInput').value = ''; refreshAll(); updatePreview(); }

 /* ---------- AI 검토: 저장된 기록(질문+답)이 사실·공식·수치 면에서 맞는지 AI에게 감수시킨다 ---------- */
 let rvFilter = '';   /* '' | ok | warn | bad | split | unk | none */
 const RV_CHIP = [['ok', '✅ 통과'], ['warn', '⚠ 확인 필요'], ['bad', '❌ 오류 의심'], ['split', '🤔 의견 갈림'], ['unk', '❔ 판단 불가'], ['none', '검토 전']];
 const rvKind = r => r.rv ? r.rv.v : 'none';
 const rvFlag = r => r && r.rv && !r.rv.ack && ['bad', 'warn', 'split'].includes(r.rv.v);
 const rvHash = r => { const a = String(r.a || ''), q = String(r.q || ''); let h = 0; for (let i = 0; i < a.length; i++) h = (h * 31 + a.charCodeAt(i)) | 0; return q.length + ':' + a.length + ':' + (h >>> 0).toString(36); };
 const RV_LAB = {ok: '✅ AI 검토 · 문제 없어 보여요', warn: '⚠ AI 검토 · 일부 확인이 필요해요', bad: '❌ AI 검토 · 틀린 내용이 있다고 봐요', split: '🤔 AI 검토 · AI끼리 의견이 갈렸어요', unk: '❔ AI 검토 · 판단하기 어려웠어요'};
 function rvBadge(r){
  const v = r.rv; if (!v) return null; const stale = v.h && v.h !== rvHash(r);
  const d = document.createElement('div'); d.className = 'rvb ' + v.v; const b = document.createElement('b'); b.textContent = RV_LAB[v.v] + (v.ack ? ' · 확인함' : '') + (stale ? ' · (내용이 바뀌어서 다시 검토가 필요해요)' : ''); d.append(b);
  if (v.n){ const n = document.createElement('div'); n.textContent = v.n; d.append(n); }
  if (v.f && v.v !== 'ok'){ const f = document.createElement('div'); f.className = 'rvf'; f.textContent = '💡 AI가 본 바른 내용: ' + v.f; renderMath(f); d.append(f); }
  const x = document.createElement('div'); x.className = 'rvx';
  const mk = (t, fn) => { const bb = document.createElement('button'); bb.type = 'button'; bb.className = 'm-mini'; bb.textContent = t; bb.onclick = e => { e.stopPropagation(); fn(); }; x.append(bb); };
  if (v.f && v.v !== 'ok') mk('답에 덧붙이기', () => { r.a = ((r.a || '') + '\n\n── AI 검토 의견 (확인 필요) ──\n' + v.f).slice(0, 8000); r.rv.ack = true; r.rv.h = rvHash(r); r.updated = new Date().toISOString(); saveRecs(); renderGal(); toast('답 끝에 덧붙였어요'); });
  if (!v.ack && v.v !== 'ok') mk('✓ 확인했어요', () => { r.rv.ack = true; saveRecs(); renderGal(); });
  mk('지우기', () => { delete r.rv; saveRecs(); renderGal(); });
  d.append(x); return d;
 }
 function rvPrompt(items){
  return '당신은 전기기사(전기·전자·전력) 학습 자료를 감수하는 엄격한 검토자입니다. 아래 [기록]은 학습자가 저장한 질문과 답이며, AI가 만든 것일 수 있습니다. 각 기록의 답이 사실·공식·수치·단위·결론 면에서 맞는지 검토하세요.\n\n[규칙]\n- 확실히 아는 것만 틀렸다고 하세요. 근거가 불확실하면 v를 "unk"로 하세요. 지어내지 마세요.\n- 문체·표현·형식은 평가하지 않습니다. 내용의 정확성만 봅니다.\n- v: "ok"(맞음) | "warn"(대체로 맞지만 부정확하거나 중요한 것이 빠짐) | "bad"(핵심 내용이 틀림) | "unk"(판단 불가)\n- n: 한 문장으로 이유 (ok면 짧게). f: 틀리거나 부정확할 때 바르게 고친 핵심 내용 (아니면 빈 문자열).\n- 설명·인사·코드블록 없이 JSON 배열만 출력: [{"i":번호,"v":"ok","n":"이유","f":""}]\n\n[기록]\n' + items.map((x, k) => '[' + (k + 1) + '] 질문: ' + x.q + '\n답: ' + x.a).join('\n\n');
 }
 function rvAsk(items, prov){
  const pr = rvPrompt(items);
  return aiAsk(pr, prov).then(r => { const arr = jsonArr(r.answer); if (!arr) throw new Error('AI 답을 읽지 못했어요'); const out = {}; arr.forEach(o => { const i = parseInt(o && o.i, 10), v = String(o && o.v || '').toLowerCase(); if (i >= 1 && i <= items.length && ['ok', 'warn', 'bad', 'unk'].includes(v)) out[i - 1] = {v, n: String(o.n || '').trim().slice(0, 300), f: String(o.f || '').trim().slice(0, 700)}; }); return out; });
 }
 let rvwStop = false, rvwRun = false, rvwList = [];
 function rvwCount(){ const again = $('rvwAgain').checked; const todo = rvwList.filter(r => (r.a || '').trim().length >= 8 && (again || !r.rv || (r.rv.h && r.rv.h !== rvHash(r)))); return todo; }
 const rvwTab = k => { const A = k !== 'B'; $('rvwPanA').hidden = !A; $('rvwPanB').hidden = A; $('rvwTabA').classList.toggle('on', A); $('rvwTabB').classList.toggle('on', !A); $('rvwTabA').setAttribute('aria-selected', String(A)); $('rvwTabB').setAttribute('aria-selected', String(!A)); };
 $('rvwTabA').onclick = () => rvwTab('A'); $('rvwTabB').onclick = () => rvwTab('B');
 function rvwInfo(){ const n = rvwCount().length; $('rvwInfo').innerHTML = '범위: <b>' + $('rvwInfo').dataset.label + '</b> · 기록 ' + rvwList.length + '개 중 검토할 것 <b>' + n + '개</b> (답이 비어 있는 것은 제외)'; $('rvwInfoA').textContent = '4개씩 묶어 AI에게 보내요 · 약 ' + Math.ceil(n / 4) + '번 요청' + ($('rvw2').checked ? ' (+의심 항목 재확인)' : '') + '.'; $('rvwGo').disabled = !n && !rvwRun; }
 function openRvw(getList, label){
  if (memoMode()){ toast('🔒 메모는 AI로 보내지 않아요', 3000); return; }
  if (!aiUrl()){ toast('⚙ 설정 → ☁️ 구글에 백업 URL을 먼저 저장해 주세요 (AI 검토에 필요해요)', 5000); return; }
  rvwList = getList(); $('rvwInfo').dataset.label = label; $('rvwProg').textContent = ''; $('rvwProgB').textContent = ''; rvwTab('A'); rvwInfo(); $('rvwBackdrop').style.display = 'flex';
 }
 const closeRvw = () => { if (rvwRun){ if (!confirm('검토를 멈추고 닫을까요? 지금까지 한 것은 저장돼 있어요.')) return; rvwStop = true; } $('rvwBackdrop').style.display = 'none'; try { renderGal(); } catch(e) {} };
 const RVX_INS = '당신은 전기기사(전기·전자·전력) 학습 자료를 감수하는 엄격한 검토자입니다. records의 각 항목(q=질문, a=답)이 사실·공식·수치·단위·결론 면에서 맞는지 검토하세요. 확실히 아는 것만 틀렸다고 하고, 불확실하면 "unk"로 하세요. 계산이 있으면 직접 다시 계산해 확인하세요. 문체·형식은 평가하지 마세요. 출력은 설명 없이 JSON 배열만: [{"id":"records의 id 그대로","v":"ok|warn|bad|unk","n":"한 문장 이유","f":"틀리거나 부정확할 때 바르게 고친 핵심 내용(아니면 빈 문자열)"}] — ok=맞음, warn=대체로 맞지만 부정확하거나 중요한 것이 빠짐, bad=핵심이 틀림, unk=판단 불가. 모든 항목에 대해 하나씩 답하세요.';
 function rvxBuild(){ const todo = rvwCount(); if (!todo.length) return null; return JSON.stringify({app: 'orbital', kind: 'record-review', instructions: RVX_INS, records: todo.map(r => ({id: r.id, q: stripC(r.q).slice(0, 500), a: stripC(r.a).slice(0, 2500)}))}, null, 1); }
 $('rvwOut').onclick = () => { const t = rvxBuild(); if (!t){ toast('검토할 기록이 없어요'); return; } const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], {type: 'application/json'})); a.download = 'orbital-검증용-' + dkey(new Date()) + '.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); toast('📤 검증용 파일을 저장했어요 · AI 채팅에 올려 주세요 (' + rvwCount().length + '개)', 5000); };
 $('rvwCopy').onclick = () => { const t = rvxBuild(); if (!t){ toast('검토할 기록이 없어요'); return; } const ok = () => toast('📋 복사했어요 · AI 채팅에 붙여넣으세요 (' + rvwCount().length + '개)', 4000); try { navigator.clipboard.writeText(t).then(ok, () => toast('복사가 막혔어요 · 파일로 받아 주세요', 4000)); } catch(e) { toast('복사가 막혔어요 · 파일로 받아 주세요', 4000); } };
 function rvxApply(text){
  const arr = jsonArr(text); if (!arr){ toast('JSON을 읽지 못했어요 · AI가 돌려준 배열 그대로 붙여넣어 주세요', 5000); return; }
  const cnt = {ok: 0, warn: 0, bad: 0, unk: 0}; let miss = 0;
  arr.forEach(o => { if (!o || typeof o !== 'object') return; const r = recs.find(x => x.id === String(o.id || '')), v = String(o.v || '').toLowerCase(); if (!r || !['ok', 'warn', 'bad', 'unk'].includes(v)){ miss++; return; }
   r.rv = {v, n: String(o.n || '').trim().slice(0, 400), f: String(o.f || '').trim().slice(0, 800), t: new Date().toISOString(), m: '외부 AI', h: rvHash(r)}; cnt[v]++; });
  const n = cnt.ok + cnt.warn + cnt.bad + cnt.unk; if (n) saveRecs(); rvwInfo();
  $('rvwProgB').innerHTML = (n ? '✓ ' + n + '개 등록' : '적용된 것이 없어요') + (n ? '<br>✅ ' + cnt.ok + ' · ⚠ ' + cnt.warn + ' · ❌ ' + cnt.bad + ' · ❔ ' + cnt.unk : '') + (miss ? '<br>맞는 기록을 못 찾은 항목 ' + miss + '개 (id가 바뀌었거나 형식이 달라요)' : '');
  try { renderGal(); } catch(e) {}
 }
 $('rvwIn').onclick = () => { const t = $('rvwPaste').value.trim(); if (!t){ toast('붙여넣을 내용이 없어요'); return; } rvxApply(t); $('rvwPaste').value = ''; };
 $('rvwFile').onchange = e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; const rd = new FileReader(); rd.onload = () => rvxApply(String(rd.result || '')); rd.readAsText(f, 'utf-8'); };
 $('rvwClose').onclick = closeRvw; $('rvwAgain').onchange = rvwInfo; $('rvw2').onchange = rvwInfo;
 $('rvwBackdrop').addEventListener('click', e => { if (e.target === $('rvwBackdrop')) closeRvw(); });
 $('rvwGo').onclick = async () => {
  if (rvwRun){ rvwStop = true; $('rvwGo').textContent = '멈추는 중…'; return; }
  const todo = rvwCount(); if (!todo.length) return; rvwRun = true; rvwStop = false; $('rvwGo').textContent = '■ 멈추기'; $('rvwGo').disabled = false;
  const A = $('rvwProv').value, B = A === 'gemini' ? 'groq' : 'gemini', two = $('rvw2').checked, cnt = {ok: 0, warn: 0, bad: 0, split: 0, unk: 0}; let done = 0, fails = 0;
  for (let i = 0; i < todo.length && !rvwStop; i += 4){
   const grp = todo.slice(i, i + 4), items = grp.map(r => ({q: stripC(r.q).slice(0, 400), a: stripC(r.a).slice(0, 1400)}));
   $('rvwProg').textContent = '🔎 검토 중… ' + done + ' / ' + todo.length + ' · 문제 의심 ' + (cnt.bad + cnt.warn + cnt.split) + '개';
   let ra = null; try { ra = await rvAsk(items, A); } catch(e){ if (e.message === 'NOURL') break; try { ra = await rvAsk(items, B); } catch(e2) { ra = null; } }
   if (!ra){ if (++fails >= 3){ $('rvwProg').textContent = '⚠ AI 응답이 계속 실패해서 멈췄어요 · 잠시 뒤 다시 눌러 이어서 하세요'; break; } continue; } fails = 0;
   const sus = grp.map((r, k) => k).filter(k => ra[k] && (ra[k].v === 'warn' || ra[k].v === 'bad')); let rb = {};
   if (two && sus.length){ try { rb = await rvAsk(sus.map(k => items[k]), B); const m = {}; Object.keys(rb).forEach(j => { m[sus[+j]] = rb[j]; }); rb = m; } catch(e) { rb = {}; } }
   grp.forEach((r, k) => {
    const a = ra[k]; if (!a) return; let v = a.v, n = a.n, f = a.f, mdl = A;
    if (sus.includes(k) && two){ const b = rb[k]; if (!b) n += ' (2차 확인은 못 했어요)'; else { mdl = A + '+' + B; if (b.v === 'ok'){ v = 'split'; n = A + ': ' + a.n + ' / ' + B + ': 문제 없다고 봐요'; } else if (b.v === 'unk'){ n += ' (' + B + '는 판단 불가)'; } else { if (b.v !== v) v = 'warn'; n = a.n + (b.n ? ' / ' + b.n : ''); f = a.f || b.f; } } }
    r.rv = {v, n: n.slice(0, 400), f: f.slice(0, 800), t: new Date().toISOString(), m: mdl, h: rvHash(r)}; cnt[v]++; done++;
   });
   saveRecs(); await new Promise(res => setTimeout(res, 700));
  }
  rvwRun = false; $('rvwGo').textContent = '▶ 자동 검토 시작'; rvwInfo();
  if (!$('rvwProg').textContent.startsWith('⚠')) $('rvwProg').innerHTML = (rvwStop ? '⏸ 멈췄어요' : '✓ 끝났어요') + ' · ' + done + '개 검토<br>✅ ' + cnt.ok + ' · ⚠ ' + cnt.warn + ' · ❌ ' + cnt.bad + ' · 🤔 ' + cnt.split + ' · ❔ ' + cnt.unk + '<br>닫은 뒤 “⚠ 검토 결과 보기”에서 걸린 것만 모아 볼 수 있어요';
  try { renderGal(); } catch(e) {}
 };
 /* 기억 탭 입력: 일정이 아니라 '질문'으로 바로 등록 (첫 줄=질문, 나머지=답). 답은 비워 두고 나중에 직접 쓰거나 AI에게 맡긴다 */
 /* v3.147: 등록한 질문의 답변 창을 바로 연다 (직접 쓰기 또는 🤖 AI에게 묻기) */
 function openRecEd(r){ const cp = catPath(r.cat); $('barInput').value = ''; galPath = cp.length ? cp : [UNC]; galOpen.add(r.id); galEdit.clear(); galEdit.add(r.id); galEditing.add(r.id); if (tab !== 'gal') setTab('gal'); else renderGal(); toast('🧠 질문으로 등록했어요 · 답을 직접 쓰거나 🤖 AI에게 묻기를 누르세요', 4000); }
 function saveMemQ(text, useAI, opt){
  opt = opt || {};
  const t = String(text || '').trim(); if (!t) return;
  const nl = t.indexOf('\n'), qT = (nl < 0 ? t : t.slice(0, nl)).trim().slice(0, 2000) || t.slice(0, 2000), aT = nl < 0 ? '' : t.slice(nl + 1).trim().slice(0, 8000);
  if (recs.some(r => r.q.trim().toLowerCase() === qT.toLowerCase())){ toast('이미 같은 질문이 있어요'); return; }
  const c = opt.cat ? {cat: opt.cat, auto: false} : classify(qT, []), cat = canonCat(c.cat), now = new Date().toISOString(), rec = {id: uid(), q: qT, a: aT, cat, eng: 'none', created: now, updated: now, auto: c.auto, keptId: ''};
  if (opt.linkTo){ links = cleanLinks(links.concat({id: uid(), a: {k: 'r', id: opt.linkTo}, b: {k: 'r', id: rec.id}, created: now})); saveLinks(); }
  recs.unshift(rec); addToTaxonomy(cat); saveRecs(); try { renderMem(); } catch(e) {} try { renderGal(); } catch(e) {}
  toast('🧠 질문으로 등록했어요' + (cat ? ' · ' + catLabel(cat) : '') + (aT || useAI || opt.quiet ? '' : ' · 답은 기록에서 채워 넣거나 AI에게 맡길 수 있어요'), 4500);
  if (!useAI) return rec;
  aiAnswer(qT).then(r => {
   const cur = recs.find(x => x.id === rec.id); if (!cur) return; cur.a = r.answer; cur.updated = new Date().toISOString(); saveRecs(); try { renderMem(); } catch(e) {} try { renderGal(); } catch(e) {} toast('🤖 AI가 답을 채웠어요', 3500);
  }).catch(e => toast(e.message === 'NOURL' ? '⚙ 설정에서 구글 연동 URL을 먼저 저장해 주세요' : '⚠ AI 답을 받지 못했어요 · 질문만 남겨 뒀어요', 5000));
  return rec;
 }
 function go(){
  const a = analyze($('barInput').value);
  if (!a){ $('barInput').focus(); return; }
  if (a.kind === 'search' && findOn()){ const toks = a.q.toLowerCase().split(/\s+/).filter(Boolean); toast(`🔎 기록에서 ${recs.filter(r => memMatch(r, toks)).length}개 찾았어요` + (galFind ? ' · 질문으로 돌아가려면 왼쪽 ✕' : '')); $('barInput').blur(); return; }
  if (a.kind === 'search') {
   doSearch(a.q);
   // 제출한 질문은 검색 기록에 보존하고, 입력창은 비워 다음 입력에 대비한다.
   finishInput();
   return;
  } else if (a.kind === 'memq'){ const nr = saveMemQ(a.text, false, {quiet: true}); if (nr && !nr.a){ finishInput(); openRecEd(nr); return; } } else if (a.kind === 'schedule'){ if (!addSchedule(a)) return; } else saveMemo(a.text);
  finishInput();
 }
 $('bar').addEventListener('submit', e => { e.preventDefault(); go(); });
 /* v3.218 말로 입력(🎤): 받아쓴 말을 입력창에 넣는다. 「(하이) 오비탈 …」로 시작하면 어느 탭에서든 바로 일정으로 저장 */
 const VOICE_CALL = /^\s*(?:하이|헤이|hi|hey)?[\s,]*(?:오비탈|오비털|오비틀|orbital)[\s,.!~]*/i;
 function voiceTake(said){
  const t = String(said || '').trim(); if (!t) return;
  if (VOICE_CALL.test(t)){
   const rest = t.replace(VOICE_CALL, '').trim();
   if (!rest){ toast('🎤 「하이 오비탈, 내일 3시 치과」처럼 이어서 말해 주세요', 4000); return; }
   if (addSchedule(analyzeSch(rest, new Date()))) finishInput(); return;
  }
  { const pw = parseWhen(t, new Date()); if (pw.cmd && pw.title && !$('barInput').value.trim()){ if (addSchedule(analyzeSch(t, new Date()))) finishInput(); return; } }   /* 「… 일정으로 등록해 줘」 → 바로 저장 */
  const inp = $('barInput'); inp.value = (inp.value.trim() ? inp.value.trim() + ' ' : '') + t; autoGrow(); try { updatePreview(); } catch(e) {}
 }
 (function(){
  const btn = $('barMic'); if (!btn) return; btn.innerHTML = ICO.mic;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; let rec = null, on = false, got = false;
  const paint = () => { btn.classList.toggle('on', on); btn.setAttribute('aria-label', on ? '듣는 중 · 누르면 멈춤' : '말로 입력'); };
  btn.onclick = () => {
   if (!SR){ toast('🎤 이 브라우저는 음성 받아쓰기를 지원하지 않아요 · 자판의 마이크(🎤)로 말해 주세요', 5000); return; }
   if (on){ try { rec.stop(); } catch(e) {} return; }
   try {
    rec = new SR(); rec.lang = 'ko-KR'; rec.interimResults = false; rec.maxAlternatives = 1; got = false;
    rec.onresult = e => { let s = ''; for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) s += e.results[i][0].transcript; if (s.trim()){ got = true; voiceTake(s); } };
    rec.onerror = e => { const c = e && e.error; if (c === 'not-allowed' || c === 'service-not-allowed') toast('🎤 마이크 권한이 꺼져 있어요 · 브라우저 주소창 옆 설정에서 마이크를 허용해 주세요', 5000); else if (c === 'no-speech') toast('🎤 말소리가 안 들렸어요'); else if (c !== 'aborted') toast('🎤 음성 인식이 안 됐어요 (' + c + ') · 자판의 마이크를 써 보세요', 4500); };
    rec.onend = () => { on = false; paint(); };
    rec.start(); on = true; paint(); toast('🎤 듣고 있어요…', 1500);
   } catch(e) { on = false; paint(); toast('🎤 음성 인식을 시작하지 못했어요 · 자판의 마이크를 써 보세요', 4500); }
  };
 })();
 $('core').addEventListener('click', () => { setTab('gal'); $('barInput').focus(); });
 $('core').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('core').click(); } });

 /* ---------- 검색 기록 · 자동 분류 (AI 없이, 이름을 견주어 분류) ---------- */
 const saveRecs = () => { recs = recs.slice(0, 3000); save(K.recs, recs); pruneRecLinks(); updGalCount(); };
 function updGalCount(){ try { mpBadge(); } catch(e) {} $('cntGal').textContent = realRecs().length; $('cntMemo').textContent = memoCount(); try { renderRing(); } catch(e) {} }
 const nkey = x => String(x || '').replace(/\s+/g, '').toLowerCase();
 const catLabel = c => c ? LVK.map(k => c[k]).filter(Boolean).join(' › ') : '';
 function canonCat(cat){
  if (!cat || !cat.t) return null;
  const th = themes.find(x => nkey(x.name) === nkey(cat.t)); const out = pathCat([]); out.t = th ? th.name : cat.t;
  if (cat.p){ const tp = th && th.topics.find(x => nkey(x.name) === nkey(cat.p)); out.p = tp ? tp.name : cat.p;
   if (cat.s){ const sb = tp && tp.subs.find(x => nkey(x) === nkey(cat.s)); out.s = sb || cat.s;
    const raw = [cat.d, cat.e, cat.f, cat.g], rest = [out.s];
    for (let i = 0; i < 4; i++){ if (!raw[i]) break; const hit = kidsOf(tp, rest).find(x => nkey(x) === nkey(raw[i])); const v = hit || raw[i]; out[LVK[3 + i]] = v; rest.push(v); } } }
  return out;
 }
 function addToTaxonomy(cat){
  if (!cat || !cat.t) return;
  let th = themes.find(x => x.name === cat.t); if (!th){ th = {name: cat.t, topics: []}; themes.push(th); }
  if (cat.p){ let tp = th.topics.find(x => x.name === cat.p); if (!tp){ tp = {name: cat.p, subs: [], dots: Object.create(null)}; th.topics.push(tp); } if (cat.s && !tp.subs.includes(cat.s)) tp.subs.push(cat.s); if (cat.s){ const a = catPath(cat).slice(2); for (let i = 2; i <= a.length; i++) addKid(tp, a.slice(0, i - 1), a[i - 1]); } }
  save(K.themes, themes); try { renderRing(); } catch(e) {}
 }
 function dedupeThemes(){
  const out = [];
  themes.forEach(th => { let T = out.find(x => x.name === th.name); if (!T){ T = {name: th.name, topics: []}; out.push(T); }
   th.topics.forEach(tp => { let P = T.topics.find(x => x.name === tp.name); if (!P){ P = {name: tp.name, subs: [], dots: Object.create(null)}; T.topics.push(P); } tp.subs.forEach(x => { if (!P.subs.includes(x)) P.subs.push(x); if (tp.dots && tp.dots[x]) tp.dots[x].forEach(d => addDot(P, x, d)); }); if (tp.deep) Object.keys(tp.deep).forEach(k => tp.deep[k].forEach(n => addKid(P, k.split('\u0001'), n))); }); });
  themes = out;
 }

 /* 자동 분류: 질문 속 말과 분류 이름(장·소제)을 견주어 가장 맞는 곳을 고른다. 애매하면 '미분류' */
 const UNC = '미분류';
 const dnorm = v => String(v || '').toLowerCase().replace(/[\s,·ㆍ・()（）Ⅰ-Ⅻⅰ-ⅻ~\-_/]/g, '');
 const stripCh = v => String(v || '').replace(/^제\s*\d+\s*[장편단원절]\s*/, '');
 /* 장 이름에 없는 대표어: 질문에 이 말이 있으면 그 장으로 분류 */
 const KW_RAW = {
  '송전선로':['송전','송전용량','선로 임피던스','가공전선','전선 굵기','경제적 전선'],
  '선로정수 및 코로나':['선로정수','인덕턴스','정전용량','코로나','페란티','연가'],
  '송전선로의 특성값 계산':['페란티','전압강하율','전압변동률','4단자정수','단거리','중거리','장거리','전력원선도','조상설비','전력용콘덴서','역률개선','역률 개선','진상','지상 무효'],
  '안정도':['안정도','동요','동기화력','가속','발전기 병렬'],
  '고장해석':['고장','단락','지락','대칭좌표','%임피던스','단락용량','차단용량','차단기','퍼센트'],
  '중성점 접지 방식':['중성점','접지방식','소호리액터','직접접지','비접지','피터슨'],
  '이상전압':['이상전압','피뢰기','서지','뇌','절연협조','가공지선','개폐서지','접지저항'],
  '유도장해':['유도장해','정전유도','전자유도','통신선','상호인덕턴스'],
  '배전선로':['배전','부하율','수용률','부등율','부등률','수용가','변압기 용량','역률 개선','역률개선','전력용콘덴서','콘덴서','전압강하','배전방식','플리커','저압','고압','수배전','변전','전력손실','불평형','단상3선식','승압','V결선','계통연계','스폿네트워크','네트워크'],
  '수력발전':['수력','댐','수차','펠톤','프란시스','카플란','양수','조압수조','낙차','유량'],
  '화력발전':['화력','보일러','터빈','랭킨','재열','재생사이클','열효율','복수기','연료','열사이클'],
  '원자력발전':['원자력','원자로','핵분열','감속재','제어봉','냉각재','경수로','중수로','핵연료'],
  '벡터의 해석':['벡터','발산','회전','스토크스','가우스 발산','기울기','그래디언트'],
  '진공중의 정전계':['쿨롱','전계의 세기','전기력선','가우스의 법칙','전위','전기쌍극자','전속밀도','정전계'],
  '진공중의 도체계':['정전용량','커패시터','콘덴서 직렬','정전에너지','도체','전위계수','용량계수'],
  '유전체':['유전체','유전율','분극','경계조건','전속밀도','굴절'],
  '전계의 특수해법과 전류':['영상법','전류밀도','옴의 법칙','저항률','도전율','접지저항','라플라스방정식','열전','제벡','펠티에'],
  '정자계':['비오사바르','암페어','자계의 세기','자속밀도','자기쌍극자','로렌츠','플레밍','앙페르'],
  '자성체와 자기회로':['자성체','자기회로','자화','히스테리시스','강자성','기자력','자기저항','투자율'],
  '전자유도 및 인덕턴스':['전자유도','렌츠','패러데이','인덕턴스','자기에너지','표피효과','상호인덕턴스','자기유도'],
  '전자장':['맥스웰','변위전류','포인팅','전자파','파동임피던스','평면파','고유임피던스'],
  '직류기':['직류기','직류발전기','직류전동기','전기자반작용','정류','브러시','계자','직권','분권','복권','속도제어'],
  '동기기':['동기기','동기발전기','동기전동기','동기임피던스','단락비','난조','V곡선','여자','발전기 병렬','전기자 반작용'],
  '변압기':['변압기','권수비','여자전류','철손','동손','퍼센트 저항','변압기 효율','결선','병렬운전','단권','3상 변압기','계기용'],
  '유도기':['유도전동기','유도기','슬립','토크','비례추이','권선형','농형','기동법','원선도','회전자계','속도제어'],
  '교류정류자기':['교류정류자','단상직권','반발전동기','단상 유도'],
  '정류기':['정류기','다이오드','사이리스터','SCR','인버터','컨버터','쵸퍼','정류회로','맥동률'],
  '직류회로':['키르히호프','중첩의 원리','테브난','노튼','밀만','휘트스톤','최대전력전달','전압분배','전류분배'],
  '정현파 교류':['실효값','평균값','파형률','파고율','정현파','위상','페이저'],
  '기본교류회로':['RLC','공진','임피던스','어드미턴스','리액턴스','직렬공진','병렬공진'],
  '교류전력':['유효전력','무효전력','피상전력','역률','복소전력','최대전력'],
  '상호유도회로':['상호유도','결합계수','이상변압기','가동결합','차동결합'],
  '일반선형회로망':['회로망','쌍대','이상전원','정전압원','정전류원','전압원 전류원'],
  '다상교류':['3상','Y결선','델타결선','△결선','선간전압','상전압','V결선','3상전력','평형3상','불평형3상','2전력계법'],
  '대칭좌표법':['대칭좌표','영상분','정상분','역상분','불평형률'],
  '비정현파':['비정현파','푸리에','고조파','왜형률','기본파'],
  '2단자망':['2단자','구동점','영점','극점','리액턴스함수','합성회로'],
  '4단자망':['4단자','ABCD','Z파라미터','Y파라미터','영상임피던스','H파라미터'],
  '분포정수회로':['분포정수','특성임피던스','전파정수','무손실선로','반사계수','정재파','위상속도'],
  '과도현상':['과도현상','시정수','RL회로','RC회로','RLC 과도','초기값','정상상태'],
  '라플라스 변환':['라플라스','역변환','부분분수','초기값 정리','최종값 정리','단위계단','임펄스'],
  '전달함수':['전달함수','극점 영점'],
  '블록선도와 신호흐름선도':['블록선도','신호흐름','메이슨','피드백','등가변환','가합점'],
  '자동제어계의 요소와 구성':['자동제어','제어계','피드백 제어','서보','프로세스제어','정치제어','추치제어','제어량','조작량'],
  '자동제어계의 시간영역 해석':['시간응답','과도응답','오버슈트','감쇠비','정상편차','위치편차','속도편차','제어계의 형','단위계단응답','지연시간','상승시간','2차계'],
  '주파수영역 해석':['보드선도','나이퀴스트','주파수응답','이득여유','위상여유','공진주파수','대역폭','벡터궤적'],
  '선형제어계통의 안정도':['루스','후르비츠','특성방정식','안정판별','가제어','임계안정'],
  '근궤적법':['근궤적','점근선','분리점','이탈점','실수축'],
  '상태공간 해석':['상태방정식','상태공간','상태천이','가제어성','가관측성','고유값'],
  '이산치 제어계통의 시간응답':['이산치','z변환','샘플러','샘플값','Z 변환'],
  '제어기기':['PID','비례제어','적분제어','미분제어','조절기','검출기','서보모터','제어기'],
  '시퀀스 제어':['시퀀스','릴레이','접점','논리회로','불대수','타임차트','유접점','무접점','PLC'],
  '총칙':['용어의 정의','저압','고압','특고압','전압의 구분','접지공사','통칙','안전율','절연내력'],
  '발전소·변전소·개폐소 또는 이에 준하는 곳의 시설':['발전소','변전소','개폐소','수소냉각','보호장치','계측장치','연료전지','태양전지','풍력'],
  '전선로':['전선로','지지물','철탑','경간','지선','가공전선','지중전선','특고압 가공','애자','이도','전력보안통신'],
  '옥내배선':['옥내배선','금속관','합성수지관','가요전선관','덕트','케이블트레이','분기회로','과전류차단기','누전차단기','전동기 보호','저압 옥내','전구선','콘센트','전기울타리','특수장소','폭발성','위험장소'],
  '전기철도':['전기철도','급전','귀선','전차선','레일','직류 급전','교류 급전']
};
 const KW = Object.create(null); Object.keys(KW_RAW).forEach(k => { KW[dnorm(stripCh(k))] = KW_RAW[k].map(dnorm).filter(w => w.length >= 2); });
 function nameScore(name, T){
  const base = stripCh(name), n = dnorm(base); if (!n) return 0;
  const kw = KW[n]; if (kw){ let k = 0; kw.forEach(w => { if (T.includes(w)) k = Math.max(k, 6 + w.length * 2); }); if (k && !(n.length >= 3 && T.includes(n))) return k; }
  if (n.length >= 3 && T.includes(n)) return 100 + n.length;
  let sc = 0; base.split(/[\s,·]+|및|와|과|의/).map(dnorm).filter(w => w.length >= 3).forEach(w => { if (T.includes(w)) sc += w.length * 3; });
  return sc;
 }
 function pickBest(items, T){ let best = null, bs = 0, tie = false;
  items.forEach(it => { const sc = it.score(T); if (sc > bs){ bs = sc; best = it.v; tie = false; } else if (sc === bs && sc > 0) tie = true; });
  return (bs >= 6 && !tie) ? best : null; }
 const dotsScore = (tp, sb, T) => getDots(tp, sb).reduce((m, d) => Math.max(m, nameScore(d, T)), 0);
 function classify(q, path){
  const T = dnorm(q); let t = path[0] || '', p = path[1] || '', s = path[2] || '', d = path[3] || '', auto = false;
  if (!t){
   const th = pickBest(themes.map(x => ({v: x, score: T2 => Math.max(nameScore(x.name, T2), ...x.topics.map(tp => Math.max(nameScore(tp.name, T2), ...tp.subs.map(sb => Math.max(nameScore(sb, T2), dotsScore(tp, sb, T2)))))) })), T);
   auto = true; if (!th) return {cat: {t: UNC, p: '', s: '', d: ''}, auto};
   t = th.name;
  }
  const TH = themes.find(x => x.name === t);
  if (!p){
   auto = true; const tp = TH && pickBest(TH.topics.map(x => ({v: x, score: T2 => Math.max(nameScore(x.name, T2), ...x.subs.map(sb => Math.max(nameScore(sb, T2), dotsScore(x, sb, T2)))) })), T);
   p = tp ? tp.name : UNC;
  }
  const TP = TH && TH.topics.find(x => x.name === p);
  if (!s){
   auto = true; const sb = TP && p !== UNC && pickBest(TP.subs.map(x => ({v: x, score: T2 => Math.max(nameScore(x, T2), dotsScore(TP, x, T2)) })), T);
   s = sb || UNC;
  }
  if (!d && s !== UNC && TP){ const dd = pickBest(getDots(TP, s).map(x => ({v: x, score: T2 => nameScore(x, T2)})), T); if (dd){ d = dd; auto = true; } }
  return {cat: Object.assign({t, p, s, d}, path[3] ? {e: path[4] || '', f: path[5] || '', g: path[6] || ''} : {e: '', f: '', g: ''}), auto};
 }
  /* v3.174: 유튜브 주소만 붙여도 영상 카드(눌러서 바로 재생) · 다른 주소도 눌러서 열리게 */
 var ytRL = null, ytRB = null;   /* v3.174: renderMd 중인 답의 유튜브 목록 · 링크 줄마다 재생 카드 */
 function ytIdOf(s){ const m = String(s || '').match(/(?:youtube\.com\/(?:watch\?(?:[^\s#]*?&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/); return m ? m[1] : ''; }
 function ytCard(id, title){
  const w = document.createElement('div'); w.className = 'ai-vids'; w.style.margin = '8px 0'; w.onclick = e => e.stopPropagation();
  const b = document.createElement('button'); b.type = 'button'; b.className = 'ai-vid'; const im = document.createElement('img'); im.src = 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg'; im.alt = ''; im.loading = 'lazy';
  const sp = document.createElement('span'); sp.textContent = title || '▶ 눌러서 재생'; const sm = document.createElement('small'); sm.textContent = '유튜브 영상 · 눌러서 여기서 재생'; sp.append(sm); b.append(im, sp);
  b.onclick = e => { e.stopPropagation(); const f = document.createElement('div'); f.className = 'ai-frame'; const ifr = document.createElement('iframe'); ifr.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1'; ifr.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; ifr.allowFullscreen = true; ifr.title = title || '영상'; f.append(ifr); b.replaceWith(f); };
  const a = document.createElement('a'); a.className = 'ai-yt'; a.href = 'https://www.youtube.com/watch?v=' + id; a.target = '_blank'; a.rel = 'noopener'; a.textContent = '↗ 유튜브 앱·사이트에서 열기'; a.onclick = e => e.stopPropagation();
  w.append(b, a); return w; }
  /* v3.183: 메모의 링크 옆에 「🧅 Tor」 — 안드로이드에서 Tor Browser 앱으로 그 주소를 넘김(우회는 Tor가 함, ORBITAL은 링크만 넘김) */
  function torLink(url){
   if (!memoMode() || !/Android/i.test(navigator.userAgent || '')) return null;
   const m = String(url).match(/^(https?):\/\/([^#]+)/i); if (!m) return null;
   const fb = 'https://play.google.com/store/apps/details?id=org.torproject.torbrowser';
   const t = document.createElement('a'); t.className = 'tor-open'; t.href = 'intent://' + m[2] + '#Intent;scheme=' + m[1].toLowerCase() + ';package=org.torproject.torbrowser;S.browser_fallback_url=' + encodeURIComponent(fb) + ';end';
   t.textContent = '🧅 Tor'; t.title = 'Tor Browser로 열기'; t.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 8px;border-radius:999px;font-size:12px;text-decoration:none;background:rgba(125,78,160,.16);color:#7d4ea0;white-space:nowrap';
   t.onclick = e => e.stopPropagation(); return t;
  }
  function inline(parent, s){
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\{[rbgh]:[^{}\n]+\}|https?:\/\/[^\s<>"]+)/g; let last = 0, m;
  while ((m = re.exec(s))){
   if (m.index > last) parent.append(s.slice(last, m.index));
   const tok = m[0];
   if (/^https?:/.test(tok)){ const a = document.createElement('a'); a.href = tok; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = tok.length > 60 ? tok.slice(0, 57) + '…' : tok; a.style.overflowWrap = 'anywhere'; a.onclick = e => e.stopPropagation(); parent.append(a); { const tl = torLink(tok); if (tl) parent.append(tl); } last = m.index + tok.length; continue; }
   const el = document.createElement(tok[0] === '*' ? 'b' : tok[0] === '{' ? 'span' : 'code');
   if (tok[0] === '{'){ el.className = 'c-' + tok[1]; el.textContent = tok.slice(3, -1); } else el.textContent = tok[0] === '*' ? tok.slice(2, -2) : tok.slice(1, -1);
   parent.append(el); last = m.index + tok.length;
  }
  if (last < s.length) parent.append(s.slice(last));
 }
 /* v3.154: AI가 그린 도식(```svg)을 안전하게 보여 주기 — 허용한 도형·속성만 남기고 스크립트·링크·외부 주소는 모두 버림 */
 const SVG_TAGS = new Set(['svg','g','line','rect','circle','ellipse','path','polyline','polygon','text','tspan','defs','marker','title']);
 const SVG_ATTRS = new Set(['viewBox','width','height','x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','d','points','fill','stroke','stroke-width','stroke-dasharray','stroke-linecap','stroke-linejoin','fill-opacity','stroke-opacity','opacity','font-size','font-weight','font-style','text-anchor','dominant-baseline','transform','id','marker-end','marker-start','marker-mid','refX','refY','markerWidth','markerHeight','orient','markerUnits','dx','dy']);
 function safeSvg(src){
  try {
   const m = String(src).match(/<svg[\s\S]*<\/svg>/i); if (!m) return null;
   const src2 = /<svg[^>]*\sxmlns=/i.test(m[0]) ? m[0] : m[0].replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
   const doc = new DOMParser().parseFromString(src2, 'image/svg+xml'), root = doc.documentElement;
   if (!root || root.nodeName.toLowerCase() !== 'svg' || doc.getElementsByTagName('parsererror').length) return null;
   const clean = node => {
    [...node.childNodes].forEach(ch => {
     if (ch.nodeType === 3) return;
     if (ch.nodeType !== 1 || !SVG_TAGS.has(ch.localName)){ ch.remove(); return; }
     [...ch.attributes].forEach(a => { const v = a.value; if (!SVG_ATTRS.has(a.name) || /javascript:|data:|expression|@import/i.test(v) || (/url\(/i.test(v) && !/^url\(#[\w-]+\)$/.test(v.trim()))) ch.removeAttribute(a.name); });
     clean(ch);
    });
   };
   [...root.attributes].forEach(a => { if (!SVG_ATTRS.has(a.name) && a.name !== 'xmlns') root.removeAttribute(a.name); });
   clean(root);
   if (!root.getAttribute('viewBox')){ const w = parseFloat(root.getAttribute('width')) || 320, h = parseFloat(root.getAttribute('height')) || 200; root.setAttribute('viewBox', '0 0 ' + w + ' ' + h); }
   root.removeAttribute('width'); root.removeAttribute('height');
   const out = document.importNode(root, true); out.setAttribute('role', 'img'); return out;
  } catch(e) { return null; }
 }
 /* v3.154: 답변 아래 관련 사진(위키미디어 · 무료, 키 없음)과 유튜브 영상(구글 스크립트 경유 · YOUTUBE_API_KEY) */
 const MEDIA_KEY = 'orbital_media_v1';
 const mediaKw = r => { if (isWrongRec(r)) return '';   /* v3.212: 틀린 문제(📝) 기록은 제목으로 영상을 찾으면 엉뚱한 것이 나와서 뺌 */
  const m = String(r.a || '').match(/^\s*검색어\s*[:：]\s*(.+)$/m); if (m) return m[1].replace(/[`*$]/g, '').trim().slice(0, 60);
  return String(r.q || '').replace(/\{[rbgh]:([^{}]*)\}/g, '$1').replace(/(이란|란|이 뭐야|이 무엇인가요|은 무엇인가요|는 무엇인가요|뭐야|무엇인가요|설명해 ?줘|알려 ?줘)?\s*[?？!.]*\s*$/, '').trim().slice(0, 60); };
 const mediaCache = () => { try { return JSON.parse(localStorage.getItem(MEDIA_KEY) || '{}'); } catch(e) { return {}; } };
 const mediaPut = (kw, v) => { try { const c = mediaCache(); c[kw] = Object.assign({t: Date.now()}, v); const ks = Object.keys(c).sort((a, b) => c[b].t - c[a].t); ks.slice(80).forEach(k => delete c[k]); localStorage.setItem(MEDIA_KEY, JSON.stringify(c)); } catch(e) {} };
 function wikiImages(kw){
  const g = (host, params) => fetch('https://' + host + '/w/api.php?' + new URLSearchParams(Object.assign({action: 'query', format: 'json', origin: '*'}, params))).then(r => r.json()).catch(() => null);
  return Promise.all([
   g('ko.wikipedia.org', {generator: 'search', gsrsearch: kw, gsrlimit: '3', prop: 'pageimages|info', piprop: 'thumbnail', pithumbsize: '360', inprop: 'url'}),
   g('commons.wikimedia.org', {generator: 'search', gsrsearch: kw, gsrnamespace: '6', gsrlimit: '8', prop: 'imageinfo', iiprop: 'url|mime', iiurlwidth: '360'})
  ]).then(([w, c]) => {
   const out = [];
   Object.values((w && w.query && w.query.pages) || {}).sort((a, b) => a.index - b.index).forEach(p => { if (p.thumbnail) out.push({src: p.thumbnail.source, href: p.fullurl, t: p.title}); });
   Object.values((c && c.query && c.query.pages) || {}).sort((a, b) => a.index - b.index).forEach(p => { const ii = p.imageinfo && p.imageinfo[0]; if (ii && /image\/(png|jpeg|svg\+xml|gif)/.test(ii.mime) && ii.thumburl) out.push({src: ii.thumburl, href: ii.descriptionurl, t: p.title.replace(/^File:|\.\w+$/g, '')}); });
   return out.slice(0, 5);
  });
 }
 function ytSearch(kw){
  const u = aiUrl(); if (!u) return Promise.resolve({nokey: true});
  return fetch(u, {method: 'POST', body: JSON.stringify({action: 'searchVideos', q: kw})}).then(r => r.text()).then(t => { let o = null; try { o = JSON.parse(t); } catch(e) {} if (o && Array.isArray(o.videos)) return {vids: o.videos.slice(0, 3)}; return {nokey: true}; }).catch(() => ({nokey: true}));
 }
 function addMedia(box, r){
  /* v3.174: 메모는 사용자가 AI 버튼을 눌러 받은 답일 때만, 답 속 숨은 '검색어:' 줄만 위키·유튜브에 보냄(질문 자체는 안 보냄) */
  let kw;
  if (memoMode()){ if (!(['claude', 'gemini', 'groq'].includes(r.eng) || /\(🤖 AI 답변|🌐 인터넷 검색으로 확인한 답/.test(r.a || ''))) return; const m = String(r.a || '').match(/^\s*검색어\s*[:：]\s*(.+)$/m); kw = m ? m[1].replace(/[`*$]/g, '').trim().slice(0, 60) : ''; }
  else kw = mediaKw(r);
  if (!kw) return;
  const wrap = document.createElement('div'); wrap.className = 'ai-media'; box.append(wrap);
  const ytLink = () => { const a = document.createElement('a'); a.className = 'ai-yt'; a.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(kw); a.target = '_blank'; a.rel = 'noopener'; a.textContent = '▶ 유튜브에서 "' + kw + '" 검색'; return a; };
  const paint = v => {
   if (!wrap.isConnected) return; wrap.innerHTML = '';
   if (v.imgs && v.imgs.length){ const h = document.createElement('h4'); h.textContent = '🖼 관련 사진 · 위키미디어'; const row = document.createElement('div'); row.className = 'ai-imgs';
    v.imgs.forEach(x => { const a = document.createElement('a'); a.href = x.href; a.target = '_blank'; a.rel = 'noopener'; a.title = x.t + ' (눌러서 출처·저작권 보기)'; const im = document.createElement('img'); im.src = x.src; im.alt = x.t; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.onerror = () => a.remove(); a.append(im); row.append(a); });
    wrap.append(h, row); }
   if (v.vids && v.vids.length){ const h = document.createElement('h4'); h.textContent = '▶ 관련 영상 · 유튜브'; const list = document.createElement('div'); list.className = 'ai-vids';
    v.vids.forEach(x => { if (!/^[\w-]{6,20}$/.test(x.id || '')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'ai-vid'; const im = document.createElement('img'); im.src = 'https://i.ytimg.com/vi/' + x.id + '/mqdefault.jpg'; im.alt = ''; im.loading = 'lazy'; const sp = document.createElement('span'); sp.textContent = x.title || ''; const sm = document.createElement('small'); sm.textContent = x.channel || ''; sp.append(sm); b.append(im, sp);
     b.onclick = () => { const f = document.createElement('div'); f.className = 'ai-frame'; const ifr = document.createElement('iframe'); ifr.src = 'https://www.youtube-nocookie.com/embed/' + x.id + '?autoplay=1&playsinline=1'; ifr.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; ifr.allowFullscreen = true; ifr.title = x.title || '영상'; f.append(ifr); b.replaceWith(f); };
     list.append(b); });
    wrap.append(h, list); }
   wrap.append(ytLink());
  };
  const c = mediaCache()[kw];
  if (c && Date.now() - c.t < 7 * 864e5 && (c.vids || []).length + (c.imgs || []).length){ setTimeout(() => paint(c), 0); return; }   /* v3.174: 저장해 둔 사진·영상은 화면에 붙은 뒤에 그림(전엔 붙기 전에 그려서 빈 칸이 됐음) */
  const ld = document.createElement('div'); ld.className = 'ai-yt'; ld.textContent = '🖼 관련 사진·영상 찾는 중…'; wrap.append(ld);
  Promise.all([wikiImages(kw).catch(() => []), ytSearch(kw)]).then(([imgs, yt]) => { const v = {imgs, vids: yt.vids || []}; if (imgs.length || v.vids.length) mediaPut(kw, v); paint(v); });
 }
 /* ---------- v3.174: 답 속 유튜브 목록(영상 주소·검색 주소) → 이어 듣기 플레이어(무작위·순서대로·한 번씩·여러 번·한 곡 반복) ----------
    검색 주소(results?search_query=)는 재생할 때 구글 스크립트의 searchVideos(YOUTUBE_API_KEY)로 첫 영상을 찾아 씀 · 찾은 결과는 이 기기에 저장해 한도를 아낌 */
 const YTM_K = 'orbital_ytmode_v1', YTR_K = 'orbital_ytres_v1';
 let ytQ = [], ytOrd = [], ytPos = -1, ytP = null, ytApi = null, ytErr = 0;
 const ytMode = () => { try { const o = JSON.parse(localStorage.getItem(YTM_K) || '{}') || {}; return {shuf: !!o.shuf, rep: ['once', 'all', 'one'].includes(o.rep) ? o.rep : 'all'}; } catch(e) { return {shuf: false, rep: 'all'}; } };
 const ytModeSet = o => { try { localStorage.setItem(YTM_K, JSON.stringify(Object.assign(ytMode(), o))); } catch(e) {} };
 const YT_REP = {once: '↪ 한 번씩', all: '🔁 여러 번', one: '🔂 한 곡 반복'};
 const ytClean = s => String(s || '').replace(/https?:\/\/\S+/g, '').replace(/\{[rbgh]:([^{}]*)\}/g, '$1').replace(/[*`]/g, '').replace(/^\s*(\d+[.)]|[-*•▶►]|🔗)\s*/, '').replace(/[\s:：|·\-–]+$/, '').trim();
 function ytLine(ln, prev){
  const v = ytIdOf(ln); let q = '';
  if (!v){ const m = String(ln || '').match(/youtube\.com\/results\?(?:[^\s#]*?&)?search_query=([^\s&#)]+)/); if (m){ try { q = decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch(e) { q = m[1].replace(/\+/g, ' '); } } }
  if (!v && !q) return null;
  const lb = ytClean(ln) || prev || '';
  return {v, q: q.trim(), t: (lb || q || '유튜브 영상').slice(0, 120), lb: !!lb, u: (String(ln).match(/https?:\/\/\S+/) || [''])[0]};
 }
 function ytItems(text){
  const out = []; let prev = '';
  String(text || '').split('\n').forEach(ln => { const it = ytLine(ln, prev); if (!it){ if (ln.trim()) prev = ytClean(ln); return; } prev = '';
   if (!out.some(x => (it.v && x.v === it.v) || (it.q && x.q === it.q))) out.push(it); });
  return out;
 }
 /* v3.175: 리만 가설 '관련 영상'과 같은 모양 — 진짜 썸네일·제목 카드, 누르면 목록 위 플레이어에서 재생 */
 function ytRow(it, k, list, box){
  const b = document.createElement('button'); b.type = 'button'; b.className = 'ai-vid ytr'; b.style.margin = '6px 0'; b.style.width = '100%';
  const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; const sp = document.createElement('span'); const sm = document.createElement('small'); b.append(im, sp);
  const row = {b, im, sp, sm, k, list, it}; ytRowFill(row);
  b.onclick = e => { e.stopPropagation(); const bx = box || (b.previousElementSibling && b.previousElementSibling.classList.contains('ytl-box') ? b.previousElementSibling : null) || (() => { const x = ytListBox(list); b.before(x); return x; })(); ytStart(list, k, bx); };
  if (box) (box._rows = box._rows || []).push(row);
  return b;
 }
 function ytRowFill(row){
  const it = row.it, n = row.list.length > 1 ? (row.k + 1) + '번' : '';
  if (it.v){ const u = 'https://i.ytimg.com/vi/' + it.v + '/mqdefault.jpg'; if (row.im.getAttribute('src') !== u) row.im.src = u; row.im.classList.remove('ytr-ph'); } else { row.im.removeAttribute('src'); row.im.classList.add('ytr-ph'); }
  row.sp.textContent = (it.lb || !it.rt) ? it.t : it.rt;
  row.sm.textContent = [n, it.ch || (it.v ? '' : (it.busy ? '영상 찾는 중…' : '눌러서 재생'))].filter(Boolean).join(' · ');
  row.sp.append(row.sm);
 }
 const ytRes = () => { try { return JSON.parse(localStorage.getItem(YTR_K) || '{}') || {}; } catch(e) { return {}; } };
 const ytResPut = (k, v) => { try { const m = ytRes(); m[k] = v; const ks = Object.keys(m); if (ks.length > 400) delete m[ks[0]]; localStorage.setItem(YTR_K, JSON.stringify(m)); } catch(e) {} };
 const ytResSet = (it, c) => { if (!c) return; if (typeof c === 'string'){ it.v = c; return; } if (c.v) it.v = c.v; if (c.t) it.rt = c.t; if (c.c) it.ch = c.c; };
 /* v3.176: 검색 주소는 가사·자막만 나오는 영상 말고 뮤직비디오·라이브 영상을 고름('MV'를 붙여 찾고, 제목으로 점수) */
 const YT_BAD = /歌詞|歌词|lyrics?|動態|动态|字幕|가사|karaoke|KTV|伴奏|cover|翻唱|小時|小时|hour|循環|循环|playlist|鋼琴|钢琴|piano|instrumental|拼音|pinyin|병음|audio/i;
 const YT_GOOD = /\bM\/?V\b|official|官方|music video|뮤직\s?비디오|\blive\b|現場|现场|演唱[會会]|라이브|무대|stage|performance/i;
 const ytMvQ = q => (YT_BAD.test(q) || YT_GOOD.test(q)) ? q : q + ' MV';
 function ytPickMv(vs){ let best = null, bs = -1e9; vs.forEach((x, i) => { const t = String(x && x.title || ''); const sc = (YT_GOOD.test(t) ? 3 : 0) - (YT_BAD.test(t) ? 5 : 0) - i * 0.1; if (x && x.id && sc > bs){ bs = sc; best = x; } }); return best; }
 function ytResolve(it){
  if (!it.v){ const c = ytRes()['mv:' + it.q]; if (c) ytResSet(it, c); }
  if (it.v) return Promise.resolve(it.v);
  const u = aiUrl(); if (!u) return Promise.reject(new Error('NOURL'));
  return fetch(u, {method: 'POST', body: JSON.stringify({action: 'searchVideos', q: ytMvQ(it.q)})}).then(r => r.text()).then(t => { let o = null; try { o = JSON.parse(t); } catch(e) {}
   const x = o && Array.isArray(o.videos) && ytPickMv(o.videos); const v = x && x.id; if (!v || !/^[\w-]{11}$/.test(v)){ const er = new Error(o && o.err ? 'QUOTA' : 'NOVID'); throw er; }
   const c = {v, t: String(x.title || '').slice(0, 200), c: String(x.channel || '').slice(0, 80)}; ytResSet(it, c); ytResPut('mv:' + it.q, c); return v; });
 }
 /* 영상 주소만 있는 줄은 유튜브 oEmbed로 제목·채널 이름을 가져옴(키 없음) */
 function ytInfo(it){
  if (!it.v || it.rt) return Promise.resolve();
  const c = ytRes()['id:' + it.v]; if (c){ ytResSet(it, c); return Promise.resolve(); }
  return fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + it.v)).then(r => r.json()).then(o => { const c = {t: String(o && o.title || '').slice(0, 200), c: String(o && o.author_name || '').slice(0, 80)}; if (c.t){ ytResSet(it, c); ytResPut('id:' + it.v, c); } }).catch(() => {});
 }
 /* 목록을 그린 뒤 검색 주소를 하나씩 실제 영상으로 바꿔 썸네일·제목을 채움(찾은 결과는 이 기기에 저장 → 다음부턴 바로) */
 function ytFill(box){
  const items = box._items || []; let i = 0, stopQ = false;
  const paint = it => (box._rows || []).forEach(r => { if (r.it === it) ytRowFill(r); });
  items.forEach(it => { if (!it.v){ const c = ytRes()['mv:' + it.q]; if (c) ytResSet(it, c); } if (!it.v || it.rt) return; const c = ytRes()['id:' + it.v]; if (c) ytResSet(it, c); });
  (box._rows || []).forEach(ytRowFill);
  const next = () => {
   if (!box.isConnected) return; if (i >= items.length) return; const it = items[i++];
   if (it.v){ if (it.rt) return next(); ytInfo(it).then(() => { paint(it); next(); }); return; }
   if (stopQ || !aiUrl()) return next();
   it.busy = true; paint(it);
   ytResolve(it).then(() => ytInfo(it)).catch(e => { if (e && e.message === 'QUOTA') stopQ = true; }).then(() => { it.busy = false; paint(it); ytPaint(); next(); });
  };
  setTimeout(() => { if (box.isConnected) next(); else setTimeout(() => { if (box.isConnected) next(); }, 1200); }, 60);
 }
 function ytApiLoad(){
  if (ytApi) return ytApi;
  ytApi = new Promise((res, rej) => { if (window.YT && window.YT.Player) return res(); const pv = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { try { if (pv) pv(); } catch(e) {} res(); };
   const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { ytApi = null; rej(new Error('API')); }; document.head.append(s); setTimeout(() => { if (!(window.YT && window.YT.Player)){ ytApi = null; rej(new Error('API')); } }, 15000); });
  return ytApi;
 }
 function ytMiniPos(){}   /* v3.175: 떠 있는 작은 플레이어 대신 목록 위 플레이어 */
 let ytBox = null;
 function ytPaint(msg){
  const bx = ytBox; if (!bx) return; const it = ytQ[ytOrd[ytPos]], md = ytMode();
  const t = bx.querySelector('.ytl-now'); if (t) t.textContent = msg || (it ? (ytQ.length > 1 ? (ytOrd[ytPos] + 1) + '/' + ytQ.length + ' · ' : '') + ((it.lb || !it.rt) ? it.t : it.rt) : '');
  bx.querySelectorAll('[data-a="shuf"]').forEach(b => b.textContent = md.shuf ? '🔀 무작위' : '➡ 순서대로');
  bx.querySelectorAll('[data-a="rep"]').forEach(b => b.textContent = YT_REP[md.rep]);
  const o = bx.querySelector('[data-a="open"]'); if (o && it) o.href = it.v ? 'https://www.youtube.com/watch?v=' + it.v : (it.u || 'https://www.youtube.com/results?search_query=' + encodeURIComponent(it.q));
  (bx._rows || []).forEach(r => r.b.classList.toggle('on', !!it && r.it === it));
 }
 const ytMiniPaint = ytPaint;
 function ytOrder(keep){
  const cur = ytOrd[ytPos], idx = ytQ.map((_, i) => i);
  if (ytMode().shuf){ for (let i = idx.length - 1; i > 0; i--){ const j = Math.random() * (i + 1) | 0; [idx[i], idx[j]] = [idx[j], idx[i]]; } }
  ytOrd = idx; if (keep && cur != null){ if (ytMode().shuf){ ytOrd = [cur].concat(idx.filter(x => x !== cur)); ytPos = 0; } else ytPos = cur; }
 }
 function ytStart(items, from, box){
  if (!items || !items.length || !box) return;
  if (ytBox && ytBox !== box) ytClose();
  ytBox = box; box.classList.add('play');
  ytQ = box._items || items; ytErr = 0; ytPos = -1; ytOrd = [];
  const f = Math.max(0, Math.min(ytQ.length - 1, from | 0)); ytOrd = [f]; ytPos = 0; ytOrder(true);
  ytPlayPos();
 }
 function ytPlayPos(){
  const it = ytQ[ytOrd[ytPos]], bx = ytBox; if (!it || !bx) return; ytPaint(it.v ? '' : '🔎 "' + it.t + '" 영상 찾는 중…');
  try { const pl = bx.querySelector('.ytl-pl'); const r = pl.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) pl.scrollIntoView({behavior: 'smooth', block: 'center'}); } catch(e) {}
  try { const a = $('muAudio'); if (a && !a.paused) a.pause(); } catch(e) {}
  const want = ytPos;
  ytResolve(it).then(v => ytApiLoad().then(() => {
   if (want !== ytPos || ytBox !== bx || !bx.isConnected) return;
   (bx._rows || []).forEach(r => { if (r.it === it) ytRowFill(r); });
   try { if (ytP && !(ytP.getIframe && bx.contains(ytP.getIframe()))){ ytP.destroy(); ytP = null; } } catch(e) { ytP = null; }
   if (ytP && ytP.loadVideoById){ ytP.loadVideoById(v); ytPaint(); return; }
   const fr = bx.querySelector('.ytl-fr'); fr.innerHTML = ''; const host = document.createElement('div'); fr.append(host);
   ytP = new YT.Player(host, {videoId: v, host: 'https://www.youtube-nocookie.com', playerVars: {autoplay: 1, playsinline: 1, rel: 0}, events: {
    onReady: e => { try { e.target.playVideo(); } catch(x) {} },
    onStateChange: e => { if (!ytBox || !ytBox.isConnected){ return; } if (e.data === 0) ytStep(1, true); else if (e.data === 1){ ytErr = 0; try { const a = $('muAudio'); if (a && !a.paused) a.pause(); } catch(x) {} } },
    onError: () => ytSkip('이 영상은 다른 앱에서 재생이 막혀 있어요') }});
   ytMiniPaint();
  })).catch(e => { if (e && e.message === 'API'){ ytMiniPaint('⚠ 유튜브 플레이어를 불러오지 못했어요 · 인터넷 연결 확인'); return; }
   if (e && e.message === 'NOURL'){ ytMiniPaint('⚙ 설정 → ☁️ 구글 연동 URL이 있어야 검색 주소를 재생할 수 있어요'); return; }
   ytSkip('"' + it.t + '" 영상을 찾지 못했어요'); });
 }
 function ytSkip(why){ ytErr++; toast('⚠ ' + why + ' · 다음 곡으로 넘어가요', 3000); if (ytErr >= ytQ.length){ ytMiniPaint('⚠ 재생할 수 있는 영상을 찾지 못했어요'); return; } setTimeout(() => ytStep(1, true, true), 900); }
 function ytStep(d, auto, skip){
  if (!ytQ.length) return; const md = ytMode();
  if (auto && !skip && md.rep === 'one'){ try { ytP.seekTo(0); ytP.playVideo(); } catch(e) {} return; }
  ytPos += d;
  if (ytPos >= ytOrd.length){ if (auto && md.rep === 'once' && !skip){ ytPos = ytOrd.length - 1; ytMiniPaint('✓ 목록을 다 들었어요'); return; } const last = ytOrd[ytOrd.length - 1]; ytOrder(false); if (md.shuf && ytOrd.length > 1 && ytOrd[0] === last){ ytOrd.push(ytOrd.shift()); } ytPos = 0; }
  if (ytPos < 0) ytPos = ytOrd.length - 1;
  ytPlayPos();
 }
 function ytClose(){ try { if (ytP) ytP.destroy(); } catch(e) {} ytP = null; ytQ = []; ytOrd = []; ytPos = -1; const bx = ytBox; ytBox = null; if (bx){ bx.classList.remove('play'); const fr = bx.querySelector('.ytl-fr'); if (fr) fr.innerHTML = ''; (bx._rows || []).forEach(r => r.b.classList.remove('on')); } }
 try { $('muAudio').addEventListener('play', () => { try { if (ytP && ytP.getPlayerState() === 1) ytP.pauseVideo(); } catch(e) {} }); } catch(e) {}
 function ytListBox(items){
  const w = document.createElement('div'); w.className = 'ytl-box'; w.onclick = e => e.stopPropagation(); w._items = items; w._rows = [];
  const mk = (par, t, fn, cls, a) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'm-mini' + (cls ? ' ' + cls : ''); if (a) b.dataset.a = a; b.textContent = t; b.onclick = e => { e.stopPropagation(); fn(b); }; par.append(b); return b; };
  const md = ytMode();
  if (items.length >= 2){
   const hd = document.createElement('div'); hd.className = 'ytl-hd'; const tt = document.createElement('b'); tt.textContent = '▶ 유튜브 목록 ' + items.length + '곡'; hd.append(tt);
   mk(hd, '▶ 전체 재생', () => ytStart(items, ytMode().shuf ? (Math.random() * items.length | 0) : 0, w), 'primary');
   mk(hd, md.shuf ? '🔀 무작위' : '➡ 순서대로', () => { const s = !ytMode().shuf; ytModeSet({shuf: s}); if (ytQ.length && ytBox === w) ytOrder(true); ytPaint(); w.querySelectorAll('[data-a="shuf"]').forEach(b => b.textContent = s ? '🔀 무작위' : '➡ 순서대로'); }, '', 'shuf');
   mk(hd, YT_REP[md.rep], () => { const r = ytMode().rep, n = r === 'once' ? 'all' : r === 'all' ? 'one' : 'once'; ytModeSet({rep: n}); toast(n === 'once' ? '↪ 목록을 한 번씩 듣고 멈춰요' : n === 'all' ? '🔁 목록을 계속 반복해요' : '🔂 지금 곡만 반복해요'); ytPaint(); w.querySelectorAll('[data-a="rep"]').forEach(b => b.textContent = YT_REP[n]); }, '', 'rep');
   w.append(hd);
  }
  const pl = document.createElement('div'); pl.className = 'ytl-pl';
  const fr = document.createElement('div'); fr.className = 'ai-frame ytl-fr';
  const ctl = document.createElement('div'); ctl.className = 'ytl-ctl'; const now = document.createElement('div'); now.className = 'ytl-now'; ctl.append(now);
  if (items.length >= 2){ mk(ctl, '⏮', () => ytStep(-1)); mk(ctl, '⏯', () => { try { if (ytP.getPlayerState() === 1) ytP.pauseVideo(); else ytP.playVideo(); } catch(x) {} }); mk(ctl, '⏭', () => ytStep(1)); }
  const o = document.createElement('a'); o.className = 'm-mini'; o.dataset.a = 'open'; o.target = '_blank'; o.rel = 'noopener'; o.textContent = '↗'; o.title = '유튜브 앱·사이트에서 열기'; o.onclick = e => e.stopPropagation(); ctl.append(o);
  mk(ctl, '✕', () => ytClose()).title = '닫기';
  pl.append(fr, ctl); w.append(pl);
  ytFill(w);
  return w;
 }
 function renderMd(el, text){
  const ytL = ytItems(text); ytRL = ytL; const ytB = ytL.length ? ytListBox(ytL) : null; ytRB = ytB;
  const t = String(text == null ? '' : text).replace(/\$\$([\s\S]+?)\$\$/g, (m, x) => '\n$$' + x.replace(/\s*\n\s*/g, ' ').trim() + '$$\n').replace(/\\\[([\s\S]+?)\\\]/g, (m, x) => '\n\\[' + x.replace(/\s*\n\s*/g, ' ').trim() + '\\]\n');
  renderMd0(el, t); renderMath(el); ytRL = null; ytRB = null;
  if (ytB) el.prepend(ytB);
 }
 function renderMd0(el, text){
  el.innerHTML = ''; const lines = text.split('\n'); let i = 0; const LI = /^\s*([-*•]|\d+[.)])\s+/; const YL = ytRL; let yPrev = '';
  while (i < lines.length){
   const ln = lines[i];
   if (YL && !/^```/.test(ln)){ const yi = ytLine(ln, yPrev); if (yi){ const k = Math.max(0, YL.findIndex(x => (yi.v && x.v === yi.v) || (yi.q && x.q === yi.q))); el.append(ytRow(YL[k] || yi, k, YL.length ? YL : [yi], YL[k] ? ytRB : null)); yPrev = ''; i++; continue; } if (ln.trim()) yPrev = ytClean(ln);
    if (ln.trim() && ln.length < 160 && i + 1 < lines.length && ytLine(lines[i + 1]) && !ytClean(lines[i + 1])){ i++; continue; } }   /* 제목 줄 + 다음 줄 주소 → 카드 하나로 */
   if (/^```/.test(ln)){ const isSvg = /^```\s*(svg|xml)/i.test(ln); const buf = []; i++; while (i < lines.length && !/^```/.test(lines[i])){ buf.push(lines[i]); i++; } i++;
    const code = buf.join('\n'); if (isSvg || /^\s*<svg[\s>]/i.test(code)){ const fig = safeSvg(code); if (fig){ const w = document.createElement('div'); w.className = 'ai-fig'; w.append(fig); el.append(w); } continue; }
    const pre = document.createElement('pre'); pre.textContent = code; el.append(pre); continue; }
   if (/^\s*검색어\s*[:：]/.test(ln)){ i++; continue; }
   { const sm = ln.match(/^\s*🔗\s*(.*?)\s*\|\s*(https?:\/\/\S+)\s*$/); if (sm){ const pp = document.createElement('p'), a = document.createElement('a'); a.href = sm[2]; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = '🔗 ' + (sm[1] || sm[2]); pp.style.cssText = 'margin:2px 0;font-size:13px'; pp.append(a); { const tl = torLink(sm[2]); if (tl) pp.append(tl); } el.append(pp); i++; continue; } }
   if (LI.test(ln)){ const list = document.createElement(/^\s*\d+[.)]/.test(ln) ? 'ol' : 'ul'); while (i < lines.length && LI.test(lines[i]) && !(YL && ytLine(lines[i]))){ yPrev = ytClean(lines[i]); const li = document.createElement('li'); inline(li, lines[i].replace(LI, '')); list.append(li); i++; } el.append(list); continue; }
   if (!ln.trim() || /^\s*[.·]\s*$/.test(ln)){ i++; continue; }
   const p = document.createElement('p'), h = ln.match(/^#{1,4}\s+(.*)/);
   if (h){ const b = document.createElement('b'); inline(b, h[1]); p.append(b); } else inline(p, ln);
   if (/^\s*(?:\*\*)?\s*정답/.test(ln)) p.className = 'md-ans';   /* v3.221 정답 줄은 진한 빨강 */
   el.append(p); i++;
  }
 }

 function fillDL(){
  const th = themes.find(x => nkey(x.name) === nkey($('catT').value)), tp = th && th.topics.find(x => nkey(x.name) === nkey($('catP').value));
  const sbn = tp && tp.subs.find(x => nkey(x) === nkey($('catS').value));
  const set = (id, arr) => { const el = $(id), k = arr.join('\u0001'); if (el.dataset.k === k) return; el.dataset.k = k; el.innerHTML = ''; arr.forEach(v => { const o = document.createElement('option'); o.value = v; el.append(o); }); };
  set('dlT', themes.map(x => x.name)); set('dlP', th ? th.topics.map(x => x.name) : []); set('dlS', tp ? tp.subs : []);
  let chain = sbn ? [sbn] : null;
  [['catD', 'dlD'], ['catE', 'dlE'], ['catF', 'dlF'], ['catG', 'dlG']].forEach(([inp, dl]) => {
   set(dl, chain ? kidsOf(tp, chain) : []);
   const hit = chain && kidsOf(tp, chain).find(x => nkey(x) === nkey($(inp).value)); chain = hit ? chain.concat(hit) : null;
  });
 }
 function openCat(r){ catTarget = r; const c = Array.isArray(r) ? {} : (r.cat || {}); $('catT').value = c.t === UNC ? '' : (c.t || galPath[0] || ''); $('catP').value = c.p === UNC ? '' : (c.p || ''); $('catS').value = c.s === UNC ? '' : (c.s || ''); $('catD').value = c.d || ''; $('catE').value = c.e || ''; $('catF').value = c.f || ''; $('catG').value = c.g || ''; fillDL(); $('catBackdrop').style.display = 'flex'; }
 const closeCat = () => { cbHide(); $('catBackdrop').style.display = 'none'; catTarget = null; };
 ['catT','catP','catS','catD','catE','catF'].forEach(id => $(id).addEventListener('input', fillDL));

 /* 분류 입력: 글자가 있어도 전체 목록이 뜨는 목록창 (기본 datalist는 입력값으로 걸러져 못 쓰던 문제) */
 const cbList = document.createElement('div'); cbList.className = 'cb-list'; document.body.append(cbList);
 let cbInp = null;
 const cbHide = () => { cbList.style.display = 'none'; cbInp = null; };
 const cbShow = inp => {
  const dl = $(inp.dataset.dl); if (!dl) return;
  const vals = [...dl.options].map(o => o.value); if (!vals.length){ cbHide(); return; }
  cbInp = inp; cbList.innerHTML = '';
  vals.forEach(v => { const d = document.createElement('div'); d.textContent = v; if (nkey(v) === nkey(inp.value)) d.className = 'on'; d.addEventListener('pointerdown', e => e.preventDefault());
   d.addEventListener('click', () => { inp.value = v; inp.dispatchEvent(new Event('input', {bubbles: true})); cbHide(); }); cbList.append(d); });
  const r = inp.getBoundingClientRect(), vh = window.innerHeight, below = vh - r.bottom - 8, h = Math.min(cbList.scrollHeight + 10, 260);
  cbList.style.display = 'block'; cbList.style.left = r.left + 'px'; cbList.style.width = r.width + 'px';
  if (below >= Math.min(h, 140) || below >= r.top) { cbList.style.top = (r.bottom + 4) + 'px'; cbList.style.bottom = 'auto'; cbList.style.maxHeight = Math.max(100, Math.min(260, below)) + 'px'; }
  else { cbList.style.bottom = (vh - r.top + 4) + 'px'; cbList.style.top = 'auto'; cbList.style.maxHeight = Math.max(100, Math.min(260, r.top - 8)) + 'px'; }
  const on = cbList.querySelector('.on'); if (on) cbList.scrollTop = Math.max(0, on.offsetTop - 40);
 };
 ['catT','catP','catS','catD','catE','catF','catG','tocT'].forEach(id => { const el = $(id); if (!el) return;
  el.dataset.dl = el.getAttribute('list'); el.removeAttribute('list');
  el.addEventListener('focus', () => { fillDL(); cbShow(el); });
  el.addEventListener('click', () => { fillDL(); cbShow(el); });
  el.addEventListener('input', () => { if (cbInp === el) cbShow(el); });
  el.addEventListener('blur', () => setTimeout(() => { if (cbInp === el) cbHide(); }, 120));
  el.addEventListener('keydown', e => { if (e.key === 'Escape' && cbInp){ e.stopPropagation(); cbHide(); } });
 });
 document.addEventListener('pointerdown', e => { if (cbInp && e.target !== cbInp && !cbList.contains(e.target)) cbHide(); });
 document.querySelectorAll('.modal').forEach(m => m.addEventListener('scroll', cbHide, {passive: true}));
 window.addEventListener('resize', cbHide);
 $('catCancel').onclick = closeCat;
 $('catBackdrop').addEventListener('click', e => { if (e.target === $('catBackdrop')) closeCat(); });
 $('catClear').onclick = () => { if (catTarget){ (Array.isArray(catTarget) ? catTarget : [catTarget]).forEach(x => { x.cat = null; x.auto = false; }); } saveRecs(); closeCat(); renderGal(); toast('분류를 지웠어요'); };
 $('catSave').onclick = () => {
  const t = nm($('catT').value), p = nm($('catP').value), sb = nm($('catS').value), dv = ['catD', 'catE', 'catF', 'catG'].map(id => nm($(id).value));
  if (!t){ toast('테마를 입력해 주세요'); return; }
  if (sb && !p){ toast('부제는 주제를 먼저 입력해 주세요'); return; }
  if (dv[0] && !sb){ toast('소제는 부제를 먼저 입력해 주세요'); return; }
  const ORD = ['', '항목은 소제를', '세부항목은 항목을', '개념은 세부항목을'];
  for (let i = 1; i < 4; i++) if (dv[i] && !dv[i - 1]){ toast(ORD[i] + ' 먼저 입력해 주세요'); return; }
  const cat = canonCat({t, p, s: sb, d: dv[0], e: dv[1], f: dv[2], g: dv[3]}); if (catTarget){ (Array.isArray(catTarget) ? catTarget : [catTarget]).forEach(x => { x.cat = cat; x.auto = false; }); if (Array.isArray(catTarget)){ selMode = false; selSet.clear(); } } addToTaxonomy(cat); saveRecs(); closeCat(); renderGal(); toast('분류했어요 · ' + catLabel(cat));
 };

 /* ---------- 목차 붙여넣기 → 주제/부제 ---------- */
 function parseToc(text, theme){
  const rows = [], SEP = /\s*(?:>|›|»|→|＞|\|)\s*/; let t = nm(theme || '');
  const lines = String(text || '').replace(/\r/g, '').split('\n').map(l => l.replace(/\t/g, '  ')).filter(l => !/^\s*```/.test(l));
  const items = [], CH = /^(제\s*\d+\s*[장편단원절]|\d+\s*장\s|chapter\s*\d+|ch\.?\s*\d+)/i;
  lines.forEach(raw => {
   const ind = (raw.match(/^\s*/)[0] || '').length;
   let l = raw.trim().replace(/^[-*•·▪▸●○■□▶▷]+\s*/, '').replace(/[.·…⋯‧∙ㆍ]{2,}\s*\d{0,4}\s*$/, '').replace(/\s{2,}\d{1,4}\s*$/, '').replace(/^0\d\s+/, '').replace(/^\d{1,2}[.)]\s+/, '').trim();
   if (CH.test(l)) l = l.replace(/(\S)\s+\d{1,4}$/, '$1');
   if (!l || /^\d+$/.test(l) || /출제\s*예상\s*문제/.test(l)) return;
   items.push({ind, l});
  });
  if (!items.length) return {t, rows};
  const base = Math.min(...items.map(x => x.ind)); let curP = '';
  items.forEach(({ind, l}) => {
   if (SEP.test(l) && /(>|›|»|→|＞|\|)/.test(l)){
    const parts = l.split(SEP).map(nm).filter(Boolean);
    if (parts.length >= 3){ if (!t) t = parts[0]; rows.push({p: parts[1], s: parts[2]}); curP = parts[1]; }
    else if (parts.length === 2){ rows.push({p: parts[0], s: parts[1]}); curP = parts[0]; }
    return;
   }
   const name = nm(l); if (!name) return;
   if (ind <= base && !(CH.test(name) && curP)){ curP = name; rows.push({p: name, s: ''}); }
   else if (curP) rows.push({p: curP, s: name});
   else { curP = name; rows.push({p: name, s: ''}); }
  });
  return {t, rows};
 }
 function tocSummary(){
  const r = parseToc($('tocTxt').value, $('tocT').value); const ps = new Set(r.rows.map(x => x.p)); const ss = r.rows.filter(x => x.s).length;
  $('tocPrev').textContent = r.rows.length ? `주제 ${ps.size}개 · 부제 ${ss}개를 찾았어요` : '';
  return r;
 }
 /* ---------- 질문 목록 가져오기 (예전에 한 질문을 한꺼번에 기억으로) ---------- */
 function parseQ(text){
  const lines = String(text || '').replace(/\r/g, '').split('\n'), clean = l => l.replace(/^\s*(?:\d+\s*[.)\]]|[-*•·▪●○▶▷])\s*/, '').trim();
  const qa = lines.some(l => /^\s*(Q|질문)\s*[:：]/i.test(l)), out = [];
  if (!qa){ lines.forEach(l => { const q = clean(l); if (q) out.push({q, a: ''}); }); return out; }
  let cur = null, inA = false;
  lines.forEach(l => {
   let m;
   if ((m = l.match(/^\s*(?:Q|질문)\s*[:：]\s*(.*)$/i))){ cur = {q: m[1].trim(), a: ''}; inA = false; out.push(cur); }
   else if ((m = l.match(/^\s*(?:A|답|답변)\s*[:：]\s*(.*)$/i)) && cur){ inA = true; cur.a = m[1]; }
   else if (cur && inA){ cur.a += '\n' + l; }
  });
  return out.map(x => ({q: x.q, a: x.a.trim()})).filter(x => x.q);
 }
 function qSummary(){
  const items = parseQ($('qTxt').value), have = new Set(recs.map(r => r.q.trim().toLowerCase()));
  const nw = items.filter(x => !have.has(x.q.toLowerCase())).length;
  $('qPrev').textContent = items.length ? `질문 ${items.length}개` + (items.length - nw ? ` · 이미 있는 ${items.length - nw}개는 건너뛰어요` : '') : '';
 }
 function openQ(){ $('qWhere').textContent = '📍 ' + (galPath.length ? galPath.join(' › ') + ' 안에 넣어요' : '전체 · 질문마다 자동 분류해요'); $('qTxt').value = ''; $('qPrev').textContent = ''; $('qEng').value = ENGS.includes($('engine').value) && $('engine').value !== 'none' ? $('engine').value : 'none'; $('qBackdrop').style.display = 'flex'; }
 const closeQ = () => { $('qBackdrop').style.display = 'none'; };
 $('qCancel').onclick = closeQ; $('qTxt').addEventListener('input', qSummary);
 $('qBackdrop').addEventListener('click', e => { if (e.target === $('qBackdrop')) closeQ(); });
 $('qSave').onclick = () => {
  const items = parseQ($('qTxt').value); if (!items.length){ toast('붙여넣은 질문이 없어요'); return; }
  const have = new Set(recs.map(r => r.q.trim().toLowerCase())), eng = $('qEng').value, base = Date.now(); let n = 0, un = 0;
  items.slice(0, 500).forEach((x, i) => {
   const key = x.q.toLowerCase(); if (have.has(key)) return; have.add(key);
   const c = classify(x.q, galPath), cat = canonCat(c.cat), at = new Date(base - (items.length - i) * 1000).toISOString();
   recs.unshift({id: uid(), q: x.q.slice(0, 2000), a: x.a.slice(0, 8000), cat, eng: ENGS.includes(eng) ? eng : 'none', created: at, updated: at, auto: c.auto, keptId: ''});
   addToTaxonomy(cat); n++; if (cat.t === UNC || cat.p === UNC || cat.s === UNC) un++;
  });
  recs.sort((a, b) => new Date(b.updated) - new Date(a.updated)); saveRecs(); closeQ(); renderGal();
  toast(`기록 ${n}개를 만들었어요` + (un ? ` · 미분류 ${un}개는 🏷로 이름을 붙여 주세요` : ''), 4500);
 };
 function openToc(){ fillDL(); $('tocT').value = galPath[0] || ''; $('tocTxt').value = ''; $('tocPrev').textContent = ''; $('tocBackdrop').style.display = 'flex'; }
 const closeToc = () => { $('tocBackdrop').style.display = 'none'; };
 $('tocCancel').onclick = closeToc; $('tocTxt').addEventListener('input', tocSummary); $('tocT').addEventListener('input', tocSummary);
 $('tocBackdrop').addEventListener('click', e => { if (e.target === $('tocBackdrop')) closeToc(); });
 $('tocSave').onclick = () => {
  const r = tocSummary(); const t = nm($('tocT').value) || r.t;
  if (!t){ toast('테마를 입력해 주세요 (예: 전기기사)'); return; }
  if (!r.rows.length){ toast('붙여넣은 목록에서 항목을 찾지 못했어요'); return; }
  const before = JSON.stringify(themes);
  r.rows.slice(0, 400).forEach(x => addToTaxonomy(canonCat({t, p: x.p, s: x.s})));
  const added = new Set(r.rows.map(x => x.p)).size; closeToc(); galPath = [canonCat({t}).t]; if (tab === 'gal') renderGal(); updGalCount();
  toast(`추가했어요 · 주제 ${added}개, 부제 ${r.rows.filter(x => x.s).length}개`, 3600);
 };

 /* ---------- 기억 (은하 › 항성 › 행성) ---------- */
 const GL = [{ico:'🌌', name:'테마', sub:'은하'}, {ico:'⭐', name:'주제', sub:'항성'}, {ico:'🪐', name:'부제', sub:'행성'}, {ico:'✦', name:'소제', sub:'별'}, {ico:'◈', name:'항목', sub:''}, {ico:'◇', name:'세부항목', sub:''}, {ico:'●', name:'개념', sub:''}];
 const mkNode = name => ({name, items: [], kids: [], map: Object.create(null)});
 const kid = (n, name) => n.map[name] || (n.map[name] = (n.kids.push(mkNode(name)), n.kids[n.kids.length - 1]));
 const cntAll = n => n.items.length + n.kids.reduce((a, k) => a + cntAll(k), 0);
 const itemsAll = n => [].concat(n.items, ...n.kids.map(itemsAll));
 function buildTree(){
  const root = mkNode('');
  themes.forEach(th => { const a = kid(root, th.name); th.topics.forEach(tp => { const b = kid(a, tp.name); tp.subs.forEach(x => { const c3 = kid(b, x);
   const grow = (n, rest) => { kidsOf(tp, rest).forEach(k => { const m = kid(n, k); if (rest.length < 4) grow(m, rest.concat(k)); }); }; grow(c3, [x]); }); }); });
  recs.forEach(r => {
   const cat = r.cat || {t: UNC, p: '', s: '', d: ''};
   let n = root; catPath(cat).forEach(v => { n = kid(n, v); });
   n.items.push({r});
  });
  return root;
 }
 const replaceIn = (arr, old, to) => { const a = arr.map(x => x === old ? to : x); return a.filter((x, i) => a.indexOf(x) === i); };
 /* 이름이 바뀐 소제 이하의 키(dots·deep)를 새 이름으로 옮긴다. prefix = 부제부터 바뀐 이름까지 */
 function rekeyDeep(tp, prefix, to){
  const pre = prefix.join('\u0001'), neu = prefix.slice(0, -1).concat(to).join('\u0001');
  if (prefix.length === 1 && tp.dots && tp.dots[prefix[0]]){ const l = tp.dots[to] || (tp.dots[to] = []); tp.dots[prefix[0]].forEach(x => { if (!l.includes(x)) l.push(x); }); delete tp.dots[prefix[0]]; }
  if (tp.deep) Object.keys(tp.deep).forEach(k => { if (k === pre || k.startsWith(pre + '\u0001')){ const nk = neu + k.slice(pre.length), l = tp.deep[nk] || (tp.deep[nk] = []); tp.deep[k].forEach(x => { if (!l.includes(x)) l.push(x); }); if (nk !== k) delete tp.deep[k]; } });
 }
 function renameNode(path, to){
  to = nm(to); const old = path[path.length - 1]; if (!to || to === old) return false;
  const d = path.length, pj = path.join('\u0001');
  if (d === 1){ const th = themes.find(x => x.name === old); if (th) th.name = to; }
  else {
   const th = themes.find(x => x.name === path[0]); const tp = th && th.topics.find(x => x.name === path[1]);
   if (d === 2){ if (tp) tp.name = to; }
   else if (tp){
    if (d === 3){ tp.subs = replaceIn(tp.subs, old, to); rekeyDeep(tp, [old], to); }
    else { const rest = path.slice(2, d - 1);
     if (rest.length === 1){ if (tp.dots && tp.dots[rest[0]]) tp.dots[rest[0]] = replaceIn(tp.dots[rest[0]], old, to); }
     else { const k = rest.join('\u0001'); if (tp.deep && tp.deep[k]) tp.deep[k] = replaceIn(tp.deep[k], old, to); }
     rekeyDeep(tp, path.slice(2, d), to); }
   }
  }
  recs.forEach(m => { if (m.cat && catPath(m.cat).slice(0, d).join('\u0001') === pj) m.cat[LVK[d - 1]] = to; });
  relinkPrefix(path, to);
  dedupeThemes(); save(K.themes, themes); saveRecs(); galPath = path.slice(0, -1).concat(to); return true;
 }
 function deleteNode(path){
  const d = path.length;
  if (d === 1) themes = themes.filter(x => x.name !== path[0]);
  else { const th = themes.find(x => x.name === path[0]); if (th){ if (d === 2) th.topics = th.topics.filter(x => x.name !== path[1]); else { const tp = th.topics.find(x => x.name === path[1]); if (tp){
   if (d === 3){ tp.subs = tp.subs.filter(x => x !== path[2]); if (tp.dots) delete tp.dots[path[2]]; }
   else { const rest = path.slice(2, d - 1);
    if (rest.length === 1){ if (tp.dots && tp.dots[rest[0]]) tp.dots[rest[0]] = tp.dots[rest[0]].filter(x => x !== path[d - 1]); }
    else { const k = rest.join('\u0001'); if (tp.deep && tp.deep[k]) tp.deep[k] = tp.deep[k].filter(x => x !== path[d - 1]); } }
   if (d >= 3 && tp.deep){ const pre = path.slice(2).join('\u0001'); Object.keys(tp.deep).forEach(k => { if (k === pre || k.startsWith(pre + '\u0001')) delete tp.deep[k]; }); }
  } } } }
  dropLinksPrefix(path);
  save(K.themes, themes); galPath = path.slice(0, -1); try { renderRing(); } catch(e) {}
 }
 /* ---------- v3.163: 분류 관리 — 루트·테마·주제 어느 단계든 만들기·이름 바꾸기·옮기기(합치기)·삭제를 한 곳에서 ---------- */
 function moveNode(path, parent){
  /* path(테마·주제·부제)를 parent 아래로 옮김. 같은 이름이 있으면 합침. 기록·연관도 함께 옮김 */
  const d = path.length, name = path[d - 1], to = parent.concat(name);
  if (d < 1 || d > 3 || parent.length !== d - 1 || to.join('\u0001') === path.join('\u0001')) return false;
  const findTh = n => themes.find(x => x.name === n), ensTh = n => findTh(n) || (themes.push({name: n, topics: []}), themes[themes.length - 1]);
  const ensTp = (th, n) => th.topics.find(x => x.name === n) || (th.topics.push({name: n, subs: [], dots: Object.create(null)}), th.topics[th.topics.length - 1]);
  const mergeSub = (src, s, dst) => { if (!dst.subs.includes(s)) dst.subs.push(s); if (src.dots && src.dots[s]) src.dots[s].forEach(x => addDot(dst, s, x)); if (src.deep) Object.keys(src.deep).forEach(k => { if (k === s || k.startsWith(s + '\u0001')){ dst.deep = dst.deep || Object.create(null); const l = dst.deep[k] || (dst.deep[k] = []); src.deep[k].forEach(x => { if (!l.includes(x)) l.push(x); }); } }); };
  const mergeTp = (src, dstTh) => { const dst = ensTp(dstTh, src.name); src.subs.forEach(s => mergeSub(src, s, dst)); };
  if (d === 2){ const thA = findTh(path[0]), tp = thA && thA.topics.find(x => x.name === name); const thB = ensTh(parent[0]); if (tp){ mergeTp(tp, thB); thA.topics = thA.topics.filter(x => x !== tp); } else ensTp(thB, name); }
  if (d === 3){ const thA = findTh(path[0]), tpA = thA && thA.topics.find(x => x.name === path[1]); const tpB = ensTp(ensTh(parent[0]), parent[1]);
   if (tpA){ mergeSub(tpA, name, tpB); tpA.subs = tpA.subs.filter(x => x !== name); if (tpA.dots) delete tpA.dots[name]; if (tpA.deep) Object.keys(tpA.deep).forEach(k => { if (k === name || k.startsWith(name + '\u0001')) delete tpA.deep[k]; }); } else if (!tpB.subs.includes(name)) tpB.subs.push(name); }
  const pj = path.join('\u0001');
  recs.forEach(r => { const cp = catPath(r.cat || {}); if (cp.length >= d && cp.slice(0, d).join('\u0001') === pj){ const np = to.concat(cp.slice(d)); r.cat = Object.assign(pathCat(np), {}); r.updated = r.updated || new Date().toISOString(); } });
  links.forEach(l => [l.a, l.b].forEach(e => { if (e.k === 'n' && e.path.length >= d && e.path.slice(0, d).join('\u0001') === pj) e.path = to.concat(e.path.slice(d)); }));
  links = cleanLinks(links); saveLinks(); dedupeThemes(); save(K.themes, themes); saveRecs(); return true;
 }
 function mergeTheme(from, into){
  if (!from || !into || from === into) return false;
  const thA = themes.find(x => x.name === from);
  (thA ? thA.topics.slice() : []).forEach(tp => moveNode([from, tp.name], [into]));
  /* 주제 없이 테마에만 있던 기록도 옮김 */
  recs.forEach(r => { if (r.cat && r.cat.t === from) r.cat.t = into; });
  links.forEach(l => [l.a, l.b].forEach(e => { if (e.k === 'n' && e.path[0] === from) e.path[0] = into; }));
  if (!themes.find(x => x.name === into)) themes.push({name: into, topics: []});
  themes = themes.filter(x => x.name !== from); links = cleanLinks(links); saveLinks(); dedupeThemes(); save(K.themes, themes); saveRecs(); return true;
 }
 function catManage(P){
  document.querySelectorAll('.catmgr').forEach(x => x.remove());
  const root = buildTree(); let node = root; P = (P || []).slice();
  for (let i = 0; i < P.length; i++){ const nx = node.map[P[i]]; if (!nx){ P = P.slice(0, i); break; } node = nx; }
  const d = P.length; if (d > 2) return catManage(P.slice(0, 2));
  /* v3.174: 관리 창은 따로 경로를 갖지 않고 위 고르기 줄(루트 › 테마 › 주제)과 늘 같은 곳을 보여 줌 */
  if (galPath.join('\u0001') !== P.join('\u0001')){ galPath = P.slice(); galPickLv = -1; renderGal(); }
  const LV = GL[d].name, who = memoMode() ? '메모' : '기록';
  const bd = document.createElement('div'); bd.className = 'catmgr'; bd.style.cssText = 'margin:2px 0 10px';   /* v3.174: 바닥 시트 대신 고르기 줄 바로 아래에 펼침 */
  const card = document.createElement('div'); card.style.cssText = 'width:100%;box-sizing:border-box;background:var(--surf);color:var(--ink);border:1px solid var(--brd);border-radius:16px;padding:12px 12px 14px;box-shadow:0 4px 16px rgba(0,0,0,.08)';
  const close = () => bd.remove();
  const h = document.createElement('div'); h.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:4px;font-weight:700;font-size:15px;margin-bottom:4px';
  const crumbBtn = (t, p) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'm-mini'; b.textContent = t; b.onclick = () => catManage(p); h.append(b); };
  h.append('⚙ ' + (d ? P[d - 1] + ' 안의 ' : '') + LV + ' 관리');
  const sub = document.createElement('div'); sub.style.cssText = 'font-size:12.5px;color:var(--muted2);margin:2px 2px 10px'; sub.textContent = '이름을 누르면 그 안으로 들어가요 · 삭제는 안에 ' + who + (who === '메모' ? '가' : '이') + ' 없을 때만 돼요';
  card.append(h, sub);
  const list = document.createElement('div'); list.style.cssText = 'display:flex;flex-direction:column;gap:6px';
  const kids = node.kids.filter(k => !(memoMode() && d >= 1 && k.name === UNC)).sort((a, b) => (a.name === UNC) - (b.name === UNC));   /* v3.174: 메모는 화면처럼 관리 창에서도 '미분류' 칸을 숨김 */
  if (!kids.length){ const e = document.createElement('div'); e.className = 'empty'; e.textContent = '아직 ' + LV + '가 없어요 · 아래 ＋ 버튼으로 만드세요'; list.append(e); }
  kids.forEach(k => {
   const row = document.createElement('div'); row.style.cssText = 'border:1px solid var(--brd);border-radius:12px;padding:8px 10px;display:flex;flex-direction:column;gap:6px;background:var(--surf)';
   const top = document.createElement('button'); top.type = 'button'; top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;border:0;background:transparent;color:inherit;font:inherit;text-align:left;padding:2px 0;cursor:pointer';
   const nb = document.createElement('b'); nb.textContent = (k.name === UNC ? '❔ ' : GL[d].ico + ' ') + k.name; const cn = document.createElement('small'); cn.style.color = 'var(--muted2)'; { const kn = memoMode() ? k.kids.filter(x => x.name !== UNC).length : k.kids.length; cn.textContent = '항목 ' + cntAll(k) + (kn ? ' · 하위 ' + kn : '') + ' ›'; }
   top.append(nb, cn); top.onclick = () => { if (d < 2) catManage(P.concat(k.name)); else { close(); galPath = P.concat(k.name); renderGal(); } };
   const acts = document.createElement('div'); acts.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap';
   const A = (t, fn, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'm-mini' + (cls ? ' ' + cls : ''); b.textContent = t; b.onclick = fn; acts.append(b); };
   A('📂 열기', () => { close(); galPath = P.concat(k.name); renderGal(); });
   A('✎ 이름', () => { const to = prompt('새 이름', k.name === UNC ? '' : k.name); if (to === null || !nm(to)) return; if (renameNode(P.concat(k.name), to)) toast('이름을 바꿨어요'); galPath = []; catManage(P); renderGal(); });
   A(d === 0 ? '⇢ 다른 테마에 합치기' : '↪ 옮기기', () => pickTarget(k.name));
   A('🗑 삭제', () => { if (cntAll(k) > 0){ toast('안에 ' + who + ' ' + cntAll(k) + '개가 있어요 · 먼저 옮기기로 다른 곳에 옮기면 지울 수 있어요', 4500); return; } if (!confirm('「' + k.name + '」 ' + LV + '를 삭제할까요?')) return; deleteNode(P.concat(k.name)); galPath = []; catManage(P); renderGal(); }, 'warn');
   row.append(top, acts); list.append(row);
  });
  card.append(list);
  const foot = document.createElement('div'); foot.style.cssText = 'display:flex;gap:8px;justify-content:space-between;margin-top:12px;flex-wrap:wrap';
  const F = (t, fn, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (cls ? ' ' + cls : ''); b.textContent = t; b.onclick = fn; foot.append(b); };
  if (d) F('↑ 위 단계', () => catManage(P.slice(0, -1)));
  F('＋ 새 ' + LV + ' 만들기', () => { const n = nm(prompt('새 ' + LV + ' 이름' + (d ? ' (' + P.join(' › ') + ' 안에)' : '')) || ''); if (!n) return; addToTaxonomy(canonCat(pathCat(P.concat(n)))); toast(GL[d].ico + ' ' + n + ' 을(를) 만들었어요'); catManage(P); renderGal(); }, 'primary');
  F('닫기', close);
  card.append(foot); bd.append(card);
  { const pk = $('galPick'); if (pk && pk.parentNode){ pk.parentNode.insertBefore(bd, pk.nextSibling); try { const tp = bd.getBoundingClientRect().top; if (tp < 0 || tp > innerHeight - 120) bd.scrollIntoView({block: 'start', behavior: 'smooth'}); } catch(e) {} } else document.body.append(bd); }
  function pickTarget(name){
   const src = P.concat(name), opts = [];
   if (d === 0) root.kids.forEach(t => { if (t.name !== name && t.name !== UNC) opts.push({label: '🌌 ' + t.name, go: () => mergeTheme(name, t.name), path: [t.name]}); });
   if (d === 1) root.kids.forEach(t => { if (t.name !== P[0] && t.name !== UNC) opts.push({label: '🌌 ' + t.name, go: () => moveNode(src, [t.name]), path: [t.name, name]}); });
   if (d === 2) root.kids.forEach(t => { if (t.name === UNC) return; t.kids.forEach(p => { if (p.name === UNC || (t.name === P[0] && p.name === P[1])) return; opts.push({label: '🌌 ' + t.name + ' › ⭐ ' + p.name, go: () => moveNode(src, [t.name, p.name]), path: [t.name, p.name, name]}); }); });
   const sh = document.createElement('div'); sh.className = 'gpick'; sh.style.cssText = 'margin:10px 0 0';
   const hh = document.createElement('div'); hh.className = 'gp-h'; hh.textContent = '「' + name + '」 ' + (d === 0 ? '을(를) 합칠 테마 고르기 · 안의 주제·' + who + '이 모두 그리로 가요' : '을(를) 옮길 곳 고르기'); sh.append(hh);
   if (!opts.length){ const e = document.createElement('button'); e.type = 'button'; e.textContent = '옮길 수 있는 곳이 없어요 · 먼저 ＋ 새로 만들기'; sh.append(e); }
   opts.forEach(o => { const b = document.createElement('button'); b.type = 'button'; const sp = document.createElement('span'); sp.textContent = o.label; b.append(sp); b.onclick = () => { if (!confirm('「' + name + '」 → ' + o.label.replace(/[🌌⭐] /g, '') + (d === 0 ? ' 에 합칠까요?' : ' 로 옮길까요?'))) return; if (o.go()){ toast(d === 0 ? '합쳤어요' : '옮겼어요'); galPath = o.path; close(); renderGal(); } }; sh.append(b); });
   const x = document.createElement('button'); x.type = 'button'; x.textContent = '취소'; x.onclick = () => sh.remove(); sh.append(x);
   card.querySelectorAll('.gpick').forEach(z => z.remove()); card.insertBefore(sh, foot); sh.scrollIntoView({block: 'nearest'});
  }
 }
 /* ---------- v3.174: 똑같은 기록(질문·답이 글자까지 같은 것) 찾아 합치기 — 사용자가 확인해야만 합침 ---------- */
 const dupNorm = v => stripTags(String(v || '')).replace(/\(🤖 AI 답변[^)]*\)/g, '').replace(/\s+/g, '').toLowerCase();
 function findDupes(){
  const g = new Map();
  recs.forEach(r => { if (!dupNorm(r.q)) return; const k = ((r.cat && r.cat.t) || '') + '\u0001' + dupNorm(r.q) + '\u0001' + dupNorm(r.a); if (!g.has(k)) g.set(k, []); g.get(k).push(r); });
  return [...g.values()].filter(x => x.length > 1);
 }
 function mergeDupes(){
  const groups = findDupes(); if (!groups.length){ toast('똑같은 기록이 없어요'); return 0; }
  const extra = groups.reduce((a, x) => a + x.length - 1, 0);
  if (!confirm('질문과 답이 글자까지 똑같은 기록이 ' + groups.length + '묶음 있어요 (남는 사본 ' + extra + '개).\n\n묶음마다 하나만 남기고 합칠까요?\n· 남는 것: 색 강조가 있거나 가장 최근에 고친 것\n· 연관·복습 기록은 남는 쪽으로 옮겨요\n· 내용이 조금이라도 다른 기록은 건드리지 않아요')) return 0;
  const drop = new Map();
  groups.forEach(gr => { const keep = gr.slice().sort((a, b) => (/\{[rbgh]:/.test(b.a || '') - /\{[rbgh]:/.test(a.a || '')) || (new Date(b.updated) - new Date(a.updated)))[0];
   gr.forEach(r => { if (r === keep) return; drop.set(r.id, keep.id);
    const sr = revSt[r.id], sk = revSt[keep.id]; if (sr && (!sk || (sr.n | 0) > (sk.n | 0))) revSt[keep.id] = sr; delete revSt[r.id];
    if (r.keptId && !keep.keptId) keep.keptId = r.keptId; }); });
  links.forEach(l => [l.a, l.b].forEach(e => { if (e.k === 'r' && drop.has(e.id)) e.id = drop.get(e.id); }));
  links = cleanLinks(links); recs = recs.filter(r => !drop.has(r.id));
  saveLinks(); saveRecs(); try { save(K.rev, revSt); } catch(e) {} memSig = null;
  toast('똑같은 사본 ' + drop.size + '개를 합쳤어요', 4500); return drop.size;
 }
 let selPool = [], selCnt = null;
 function updSel(){ if (selCnt) selCnt.textContent = `선택 ${selSet.size}개`; document.querySelectorAll('.selbar .need').forEach(b => { b.disabled = !selSet.size; b.style.opacity = selSet.size ? 1 : .45; }); }
 function selBar(pool){
  selPool = pool.map(x => x.r || x); const bar = document.createElement('div');
  if (!selMode){ bar.style.cssText = 'display:flex;justify-content:flex-end;padding:0 4px 6px'; const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.style.cssText = 'padding:6px 10px;font-size:13px'; b.textContent = '☑ 선택해서 한꺼번에 정리'; b.onclick = () => { selMode = true; selSet.clear(); renderGal(); }; if (selPool.length && galMore) bar.append(b); else bar.style.cssText = ''; return bar; }
  bar.className = 'selbar'; selCnt = document.createElement('b'); selCnt.style.cssText = 'font-size:13px;color:#2a7fc0;margin-right:4px'; bar.append(selCnt);
  const mk = (label, fn, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (cls ? ' ' + cls : ''); b.textContent = label; b.onclick = fn; bar.append(b); return b; };
  mk(`전체 선택 (${selPool.length})`, () => { selPool.forEach(r => selSet.add(r.id)); renderGal(); });
  mk('선택 해제', () => { selSet.clear(); renderGal(); }, 'need');
  mk('🏷 분류 지정', () => { const t = selPool.filter(r => selSet.has(r.id)); if (t.length) openCat(t); }, 'need');
  mk('🗑 삭제', () => { const n = selSet.size; if (!n) return; if (!confirm(`선택한 기록 ${n}개를 삭제할까요? 되돌릴 수 없어요.`)) return; recs = recs.filter(r => !selSet.has(r.id)); selSet.clear(); selMode = false; saveRecs(); renderGal(); toast(`${n}개를 삭제했어요`); }, 'danger need');
  mk('닫기', () => { selMode = false; selSet.clear(); renderGal(); });
  setTimeout(updSel, 0); return bar;
 }
 /* ---------- 연관(연결): 기록·분류를 어느 단계끼리든 잇는다 ---------- */
 function saveLinks(){ save(K.links, links); }
 function pruneRecLinks(){ const ids = new Set(recs.map(r => r.id)), n = links.length; links = links.filter(l => [l.a, l.b].every(e => e.k !== 'r' || ids.has(e.id))); if (links.length !== n) saveLinks(); }
 function relinkPrefix(path, to){ const d = path.length, pj = path.join('\u0001'); let hit = false;
  links.forEach(l => [l.a, l.b].forEach(e => { if (e.k === 'n' && e.path.length >= d && e.path.slice(0, d).join('\u0001') === pj){ e.path[d - 1] = to; hit = true; } }));
  if (hit){ links = cleanLinks(links); saveLinks(); } }
 function dropLinksPrefix(path){ const d = path.length, pj = path.join('\u0001'), n = links.length;
  links = links.filter(l => [l.a, l.b].every(e => !(e.k === 'n' && e.path.length >= d && e.path.slice(0, d).join('\u0001') === pj))); if (links.length !== n) saveLinks(); }
 function linksOf(end){ const k = endKey(end), out = []; links.forEach(l => { if (endKey(l.a) === k) out.push({l, other: l.b}); else if (endKey(l.b) === k) out.push({l, other: l.a}); }); return out; }
 function endText(e){ if (e.k === 'r'){ const r = recs.find(x => x.id === e.id); return r ? '💬 ' + (r.q || '(검색어 없음)').replace(/\s+/g, ' ').slice(0, 40) : '💬 (지워진 기록)'; } return '🏷 ' + e.path.join(' › '); }
 function linkBtnLabel(end){ const n = new Set(linksOf(end).map(x => endText(x.other))).size; return n ? `🔗 연관 ${n}` : '🔗 연결'; }
 function gotoEnd(e){
  let path, rid = '';
  if (e.k === 'r'){ const r = recs.find(x => x.id === e.id); if (!r){ toast('지워진 기록이에요'); return; } const cp = catPath(r.cat); path = cp.length ? cp : [UNC]; rid = r.id; }
  else path = e.path.slice();
  $('lnkBackdrop').style.display = 'none';
  $('barInput').value = ''; galPath = path; if (rid) galOpen.add(rid);
  if (tab !== 'gal') setTab('gal'); else renderGal();
  if (rid) setTimeout(() => { const el = document.querySelector('[data-rid="' + rid + '"]'); if (el){ el.scrollIntoView({block: 'center', behavior: 'smooth'}); el.classList.add('flash'); } }, 80);
 }
 const glkOpen = new Set();
 function linkRow(end){
  const ls = (() => { const seen = new Set(); return linksOf(end).filter(({other}) => { const t = endText(other); if (seen.has(t)) return false; seen.add(t); return true; }); })();   /* 같은 이름이 두 번 나오지 않게 */
  if (!ls.length) return null;
  const k = endKey(end), open = glkOpen.has(k);
  const row = document.createElement('div'); row.className = 'glk';
  if (!open){
   const tg = document.createElement('button'); tg.type = 'button'; tg.className = 'lk glk-tg'; tg.textContent = '🔗 연관 ' + ls.length + ' ▾';
   tg.onclick = glkToggle;
   row.append(tg); return row;
  }
  const i = document.createElement('i'); i.textContent = '🔗 연관'; row.append(i);
  ls.forEach(({other}) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'lk'; b.textContent = endText(other); b.onclick = () => gotoEnd(other); row.append(b); });
  const tg = document.createElement('button'); tg.type = 'button'; tg.className = 'lk glk-tg'; tg.textContent = '▴ 접기';
  tg.onclick = glkToggle;
  row.append(tg);
  return row;
  function glkToggle(){ glkOpen.has(k) ? glkOpen.delete(k) : glkOpen.add(k); const nw = linkRow(end); if (nw) row.replaceWith(nw); else row.remove(); }
 }
 let lnkFrom = null;
 function openLink(end){ lnkFrom = end; $('lnkFrom').textContent = endText(end); $('lnkQ').value = ''; renderLink(); $('lnkBackdrop').style.display = 'flex'; }
 function closeLink(){ $('lnkBackdrop').style.display = 'none'; lnkFrom = null; if (tab === 'gal') renderGal(); }
 function allNodes(){ const out = []; const walk = (n, p) => n.kids.forEach(k => { const q = p.concat(k.name); out.push({path: q, n: cntAll(k)}); walk(k, q); }); walk(buildTree(), []); return out; }
 function renderLink(){
  if (!lnkFrom) return;
  const cur = $('lnkCur'); cur.innerHTML = ''; const ls = linksOf(lnkFrom);
  if (!ls.length){ const e = document.createElement('div'); e.className = 'ghint'; e.textContent = '아직 연결된 곳이 없어요'; cur.append(e); }
  ls.forEach(({l, other}) => {
   const row = document.createElement('div'); row.className = 'lnk-row';
   const go = document.createElement('button'); go.type = 'button'; go.className = 'pick'; go.textContent = endText(other); go.onclick = () => gotoEnd(other);
   const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '연결 끊기'; x.onclick = () => { links = links.filter(y => y.id !== l.id); saveLinks(); renderLink(); toast('연결을 끊었어요'); };
   row.append(go, x); cur.append(row);
  });
  const res = $('lnkRes'); res.innerHTML = ''; const raw = $('lnkQ').value.trim(), toks = raw.toLowerCase().split(/\s+/).filter(Boolean), me = endKey(lnkFrom), linked = new Set(ls.map(x => endKey(x.other)));
  const cands = [];
  if (toks.length){
   allNodes().filter(x => { const h = nkey(x.path.join(' ')); return toks.every(t => h.includes(nkey(t))); }).sort((a, b) => a.path.length - b.path.length).slice(0, 14).forEach(x => cands.push({k: 'n', path: x.path}));
   recs.filter(r => memMatch(r, toks)).sort((a, b) => new Date(b.updated) - new Date(a.updated)).slice(0, 14).forEach(r => cands.push({k: 'r', id: r.id}));
  } else recs.slice().sort((a, b) => new Date(b.updated) - new Date(a.updated)).slice(0, 8).forEach(r => cands.push({k: 'r', id: r.id}));
  const shown = cands.filter(c => endKey(c) !== me);
  if (!toks.length){ const h = document.createElement('div'); h.className = 'ghint'; h.textContent = '분류 이름이나 질문 내용을 쓰면 찾아요 · 아래는 최근 기록'; res.append(h); }
  else if (!shown.length){ const h = document.createElement('div'); h.className = 'ghint'; h.textContent = '찾는 곳이 없어요'; res.append(h); }
  shown.forEach(c => {
   const row = document.createElement('div'); row.className = 'lnk-row'; const b = document.createElement('button'); b.type = 'button'; b.className = 'pick'; const on = linked.has(endKey(c));
   b.textContent = endText(c) + (on ? ' · ✓ 연결됨' : ''); b.disabled = on;
   b.onclick = () => { links = cleanLinks(links.concat({id: uid(), a: lnkFrom, b: c, created: new Date().toISOString()})); saveLinks(); renderLink(); toast('연결했어요 · ' + endText(c)); };
   row.append(b); res.append(row);
  });
 }
 $('lnkQ').addEventListener('input', renderLink);
 $('lnkClose').onclick = closeLink;
 $('lnkBackdrop').addEventListener('click', e => { if (e.target === $('lnkBackdrop')) closeLink(); });
 /* ---------- 기억 탭: 연결 엔진 + 자동 묶음 ---------- */
 let memSig = null;
 const recTerms = r => {
  const out = new Set(); const txt = stripTags((r.q || '') + ' ' + (r.a || '')).toLowerCase();
  (txt.match(/[a-z][a-z0-9+.#-]{1,}/g) || []).forEach(w => out.add(w));
  extractTags(r.q || '').forEach(t => out.add('tag:' + t));
  const c = r.cat || {}; if (c.s) out.add('sub:' + nkey(c.s)); if (c.p) out.add('top:' + nkey(c.p));
  return out;
 };
 const bigramsOf = s => { const t = stripTags(s || '').replace(/\s+/g, '').toLowerCase(), set = new Set();
  for (let i = 0; i < t.length - 1; i++){ const g = t.substr(i, 2); if (/[가-힣]/.test(g)) set.add(g); } return set; };
 const simOf = (x, y) => { let n = 0; x.forEach(g => { if (y.has(g)) n++; }); return n / Math.max(1, Math.min(x.size, y.size)); };
 /* v3.159: 자동 연관은 같은 테마(예: 수학끼리, 전기기사끼리)에서만 · 테마가 다른 기록끼리의 연관은 언제나 정리 */
 const recTheme = r => { const t = r && r.cat && r.cat.t; return t && t !== UNC ? t : ''; };
 function fixCrossLinks(){
  const th = new Map(recs.map(r => [r.id, recTheme(r)])), n = links.length;
  links = links.filter(l => !(l.a.k === 'r' && l.b.k === 'r' && th.get(l.a.id) && th.get(l.b.id) && th.get(l.a.id) !== th.get(l.b.id)));
  if (links.length !== n){ saveLinks(); memSig = ''; }
 }
 /* v3.160: 자동 연관 다시 짜기
    예전 문제 ① '미분류' 부제끼리 모두 이어짐 ② 짧은 질문이 긴 답변 속 흔한 낱말(정답·핵심·확인하세요…)과 겹쳐 아무 기록에나 붙음 ③ 한 기록에 연관이 수십 개.
    지금 규칙(같은 테마 안에서만):
     · 같은 주제 › 같은 부제(단원)  → 연관 후보 (미분류 제외)
     · 같은 주제 + 핵심어 2개 이상 겹침 → 후보
     · 주제가 달라도 핵심어가 많이(3개 이상, 겹침 비율 35% 이상) 겹치면 → 후보
     · 같은 #태그 → 후보
    핵심어 = 질문 + 답의 첫 줄(정답/요약)만. 기록의 15% 넘게 나오는 흔한 글자 조각은 뺌. 한 기록당 점수 높은 6개까지만. */
 const AUTO_MAX = 6;
 const recCore = r => { const a = stripTags(String(r.a || '')); const m = a.match(/^\s*(정답|요약)\s*[:：]\s*(.+)$/m);
  return stripTags(String(r.q || '')) + ' ' + (m ? m[2] : a.split('\n').find(l => l.trim() && !/^\s*(검색어|🔗|출처|🌐|⚠|```)/.test(l)) || '').replace(/\([^()]*›[^()]*\)/g, ' ').replace(/[$\\{}^_]/g, ' ').slice(0, 300); };
 const realCat = v => v && v !== UNC ? nkey(v) : '';
 function autoLinkPairs(){
  const N = recs.length, sets = recs.map(r => bigramsOf(recCore(r))), df = new Map();
  sets.forEach(st => st.forEach(g => df.set(g, (df.get(g) || 0) + 1)));
  const cap = Math.max(3, N * 0.15); sets.forEach(st => [...st].forEach(g => { if (df.get(g) > cap) st.delete(g); }));
  const info = recs.map(r => { const c = r.cat || {}; return {t: recTheme(r), p: realCat(c.p), s: realCat(c.s), tags: new Set(extractTags(r.q || ''))}; });
  const cand = recs.map(() => []);
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++){
   const A = info[i], B = info[j]; if (A.t !== B.t) continue;
   let inter = 0; sets[i].forEach(g => { if (sets[j].has(g)) inter++; }); const uni = sets[i].size + sets[j].size - inter, jac = uni ? inter / uni : 0;
   const sameP = A.p && A.p === B.p, sameS = sameP && A.s && A.s === B.s, tag = [...A.tags].some(t => B.tags.has(t));
   let sc = 0;
   if (sameS) sc = 1 + jac; else if (tag) sc = .9 + jac; else if (sameP && inter >= 2 && jac >= .15) sc = .5 + jac; else if (inter >= 3 && jac >= .35) sc = jac;
   if (sc > 0){ cand[i].push([j, sc]); cand[j].push([i, sc]); }
  }
  const ok = new Set();
  cand.forEach((list, i) => list.sort((x, y) => y[1] - x[1]).slice(0, AUTO_MAX).forEach(([j]) => ok.add(Math.min(i, j) + ':' + Math.max(i, j))));
  const pairs = new Set(); ok.forEach(k => { const [i, j] = k.split(':').map(Number); pairs.add(recs[i].id + '\u0001' + recs[j].id); pairs.add(recs[j].id + '\u0001' + recs[i].id); });
  return pairs;
 }
 function ensureAutoLinks(){
  if (memoMode()) return;   /* v3.174: 메모는 연관을 쓰지 않음 */
  try { fixCrossLinks(); } catch(e) {}
  const sig = recs.length + '|' + (recs.length ? recs[0].id + '|' + recs[recs.length - 1].id : '') + '|' + links.length;
  if (memSig === sig) return;
  const pairs = autoLinkPairs(), isRR = l => l.a.k === 'r' && l.b.k === 'r', key = l => l.a.id + '\u0001' + l.b.id;
  /* 예전 규칙으로 붙었던 기록끼리 연관(v3.160 전, 자동·수동 구분이 없던 것)은 새 규칙에 맞지 않으면 한 번 정리 · 자동 연관은 늘 새 규칙대로 */
  const once = !localStorage.getItem('orbital_link_rule_v2'), n0 = links.length;
  links = links.filter(l => !isRR(l) || pairs.has(key(l)) || (!l.auto && !once));
  if (once){ try { localStorage.setItem('orbital_link_rule_v2', String(n0 - links.length)); } catch(e) {} }
  const have = new Set(); links.forEach(l => { if (isRR(l)){ have.add(key(l)); have.add(l.b.id + '\u0001' + l.a.id); } });
  const now = new Date().toISOString(); let added = 0;
  pairs.forEach(k => { if (have.has(k)) return; const [x, y] = k.split('\u0001'); if (x > y) return; have.add(k); have.add(y + '\u0001' + x); links.push({id: uid(), a: {k: 'r', id: x}, b: {k: 'r', id: y}, created: now, auto: true}); added++; });
  if (added || links.length !== n0) saveLinks();
  memSig = recs.length + '|' + (recs.length ? recs[0].id + '|' + recs[recs.length - 1].id : '') + '|' + links.length;
 }

 /* ---------- 오늘의 기억: 대기열 + 자가 채점 + 간격 반복 ---------- */
 const REV_LADDER = [1, 3, 7, 14, 30, 60, 120, 180], REV_LIMIT = 5, REV_DAY = '__day';
 const saveRev = () => save(K.rev, revSt);
 function pruneRev(){ const ids = new Set(recs.map(r => r.id)); let ch = false; Object.keys(revSt).forEach(k => { if (k !== REV_DAY && !ids.has(k)){ delete revSt[k]; ch = true; } }); if (ch) saveRev(); }
 const revDstr = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
 const revToday = () => revDstr(new Date());
 const revAddDays = n => { const t = new Date(); t.setDate(t.getDate() + n); return revDstr(t); };
 const ivlLabel = d => ({1:'내일', 3:'사흘', 7:'일주일 뒤', 14:'2주 뒤', 30:'한 달 뒤', 60:'두 달 뒤', 120:'네 달 뒤', 180:'여섯 달 뒤'})[d] || d + '일 뒤';
 const revNextGood = s => { const ix = REV_LADDER.indexOf(s.i); return ix >= 0 ? REV_LADDER[Math.min(ix + 1, REV_LADDER.length - 1)] : Math.min((s.i || 1) * 2, 180); };
 /* v3.211: 처음 복습할 때 「애매해요」가 「기억났어요」(사흘)와 같지 않게 이틀 */
 const revMid = s => (s && (s.i | 0) > 1) ? 3 : 2;
 function dueQueue(){
  const today = revToday(), due = [], fresh = [];
  recs.forEach(r => { if (!String(r.a || '').trim() && !r.im) return;   /* v3.211: 답이 없는 기록(질문만 적은 것)은 복습에 안 나옴 */
   const s = revSt[r.id]; if (s){ if (s.d <= today) due.push(r); } else fresh.push(r); });
  const dm = new Map(); links.forEach(l => [l.a, l.b].forEach(e => { if (e && e.k === 'r') dm.set(e.id, (dm.get(e.id) || 0) + 1); }));   /* 연결 수를 한 번에 세어 둠(정렬이 빨라짐) */
  const deg = r => dm.get(r.id) || 0;
  due.sort((a, b) => revSt[a.id].d < revSt[b.id].d ? -1 : revSt[a.id].d > revSt[b.id].d ? 1 : deg(b) - deg(a));
  fresh.sort((a, b) => deg(b) - deg(a) || new Date(a.created) - new Date(b.created));
  /* v3.205: 한 단원만 줄줄이 나오지 않게 — 주제 › 부제별로 나눠 돌아가며 한 개씩 뽑는다. 단원 순서는 날마다 바뀌고 하루 동안은 그대로. */
  const hs = t => { let h = 2166136261; for (let i = 0; i < t.length; i++){ h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const spread = arr => { const g = new Map(); arr.forEach(r => { const c = r.cat || {}, k = (c.t || '') + '\u0001' + (c.p || '') + '\u0001' + (c.s || ''); if (!g.has(k)) g.set(k, []); g.get(k).push(r); });
   const ks = [...g.keys()].sort((a, b) => hs(today + a) - hs(today + b)), out = []; for (let i = 0; out.length < arr.length; i++) ks.forEach(k => { const l = g.get(k); if (i < l.length) out.push(l[i]); }); return out; };
  return spread(due).concat(spread(fresh));
 }
 let revQ = [], revIdx = 0, revShown = false;
 const gradedToday = () => { const d = revSt[REV_DAY]; return d && d.d === revToday() ? d.n : 0; };
 const revCap = () => { const d = revSt[REV_DAY]; return REV_LIMIT + (d && d.d === revToday() ? (d.x || 0) : 0); };
 function revMore(){ const d = revSt[REV_DAY] && revSt[REV_DAY].d === revToday() ? revSt[REV_DAY] : {d: revToday(), n: 0}; d.x = Math.max(d.x || 0, (d.n || 0) - REV_LIMIT) + REV_LIMIT; revSt[REV_DAY] = d; saveRev(); paintRev(); startReview(); }
 function paintRev(){
  const el = $('memRev'); if (!el) return;
  pruneRev();
  const q = dueQueue(), gr = gradedToday(), left = Math.max(0, Math.min(q.length, revCap() - gr));
  el.innerHTML = '';
  if (!q.length){ const e = document.createElement('div'); e.className = 'rev-done';
   e.innerHTML = '✓ 지금은 복습할 기억이 없어요<br>기록을 등록하면 오늘의 기억 대기열에 들어가요'; el.append(e); return; }
  if (!left){ const e = document.createElement('div'); e.className = 'rev-done';
   e.innerHTML = '🎉 오늘 ' + gr + '개 복습 완료! 여기까지가 오늘의 몫이에요<br><small style="color:var(--muted)">남은 ' + q.length + '개는 내일 만나요</small>';
   const more = document.createElement('button'); more.type = 'button'; more.className = 'btn'; more.style.cssText = 'display:block;margin:12px auto 0'; more.textContent = '더 복습하기 (+' + Math.min(REV_LIMIT, q.length) + '개)'; more.onclick = revMore; e.append(more); el.append(e); return; }
  const strip = document.createElement('div'); strip.className = 'rev-strip';
  const tx = document.createElement('div'); tx.className = 'rev-tx';
  tx.innerHTML = '<b>🧠 오늘의 기억</b><small>' + left + '개 남음' + (gr ? ' · ' + gr + '개 복습함' : '') + (q.length > left ? ' · 전체 ' + q.length + '개 대기' : '') + '</small>';
  const go = document.createElement('button'); go.type = 'button'; go.className = 'btn primary'; go.textContent = '복습 시작';
  go.onclick = startReview;
  strip.append(tx, go); el.append(strip);
 }
 function startReview(){
  revQ = dueQueue().slice(0, Math.max(0, revCap() - gradedToday()));   /* v3.205: 오늘 이미 몫보다 많이 했으면 0개(예전엔 음수가 되어 거의 전부가 나왔음) */ revIdx = 0; revShown = false;
  if (!revQ.length){ paintRev(); return; }
  $('revBackdrop').style.display = 'flex'; paintReview();
 }
 function closeReview(){ $('revBackdrop').style.display = 'none'; if (tab === 'mem') renderMem(); else if (lvVisible()) renderLv(); }
 function gradeCur(g){
  const r = revQ[revIdx]; if (!r) return;
  const s = revSt[r.id] || {i: 1, n: 0};
  const i = g === 0 ? 1 : g === 1 ? revMid(s) : revNextGood(s);
  revSt[r.id] = {d: revAddDays(i), i, n: (s.n || 0) + 1};
  const day = revSt[REV_DAY] && revSt[REV_DAY].d === revToday() ? revSt[REV_DAY] : {d: revToday(), n: 0};
  day.n++; revSt[REV_DAY] = day;
  saveRev();
  revIdx++; revShown = false; paintReview();
 }
 function paintReview(){
  const box = $('revBody'), r = revQ[revIdx];
  $('revPos').textContent = r ? (revIdx + 1) + ' / ' + revQ.length : '';
  box.innerHTML = '';
  if (!r){
   const fin = document.createElement('div'); fin.className = 'rev-final';
   fin.innerHTML = '🎉<br><b>오늘 복습 완료!</b><br><small>방금 ' + revQ.length + '개를 복습했어요 · 더 하고 싶으면 닫고 \'더 복습하기\'를 눌러요</small>';
   const cl = document.createElement('button'); cl.type = 'button'; cl.className = 'btn primary'; cl.style.cssText = 'display:block;margin:20px auto 0'; cl.textContent = '닫기';
   cl.onclick = closeReview;
   box.append(fin, cl); return;
  }
  if (r.cat && (r.cat.p || r.cat.s)){ const cat = document.createElement('div'); cat.className = 'rev-cat'; cat.textContent = [r.cat.p, r.cat.s].filter(Boolean).join(' › '); box.append(cat); }
  const qq = document.createElement('div'); qq.className = 'rev-q'; qq.textContent = stripTags(r.q || '(질문 없음)'); renderMath(qq);
  box.append(qq); if (r.im) box.append(imgEl(r.im));
  if (!revShown){
   const hint = document.createElement('button'); hint.type = 'button'; hint.className = 'rev-reveal'; hint.textContent = '답 보기 👀';
   hint.onclick = () => { revShown = true; paintReview(); };
   box.append(hint);
  } else {
   const aa = document.createElement('div'); aa.className = 'rev-a md'; renderMd(aa, stripTags(r.a || '(답 없음)'));
   const gr = document.createElement('div'); gr.className = 'rev-grade';
   const s = revSt[r.id] || {i: 1};
   const mk = (label, cls, g, ivl) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls;
    b.innerHTML = label + '<small>' + ivlLabel(ivl) + '</small>';
    b.onclick = () => gradeCur(g); gr.append(b); };
   mk('😊 기억났어요', 'good', 2, revNextGood(s)); mk('🤔 애매해요', 'mid', 1, revMid(s)); mk('😵 잊었어요', 'bad', 0, 1);
   box.append(aa, gr);
  }
 }
 $('revClose').onclick = closeReview;
 $('revBackdrop').addEventListener('click', e => { if (e.target === $('revBackdrop')) closeReview(); });
 /* ---------- 시계 자리 넘김: 시계 → 오늘의 기억 → 상식 퀴즈 → 틀린 문제 (3분 손 안 대면 시계로 · 앱을 열면 항상 시계) ---------- */
 /* v3.231: 성과·오늘의 기억·틀린 문제는 레벨 탭과 겹쳐서 시계 옆 화면에서 뺌(사용자 요청) */
 const STG = ['clock', 'mu', 'tv'], STG_PANE = {res: 'pvRes', rev: 'pvRev', tv: 'pvTv', wr: 'pvWr', mu: 'pvMu'}, STG_IDLE = 180000;
 let stgI = 0, stgLast = Date.now();
 const stgShuf = a => { for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
 const stgEl = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
 function stgHead(el, t, s){ const h = stgEl('div', 'stg-hd'); h.append(stgEl('span', '', t), stgEl('small', '', s || '')); el.append(h); }
 function stgBar(b, ...kids){ const bar = stgEl('div', 'zh-bar stg-bar'); kids.forEach(k => bar.append(k)); b.append(bar); return bar; }   /* 아래쪽 고정 버튼 줄(엄지로 누르기 쉽게) */
 function stgBody(el){ const b = stgEl('div', 'stg-body'); el.append(b); return b; }
 function stgGo(i, dir){
  i = (i + STG.length) % STG.length; const prev = stgI; stgI = i; stgLast = Date.now();
  $('orbWrap').classList.toggle('stg-off', i !== 0); $('clkStage').classList.toggle('stg-wide', i !== 0); atomPaint();
  Object.keys(STG_PANE).forEach(k => { const el = $(STG_PANE[k]), on = STG[i] === k; el.hidden = !on;
   if (on && prev !== i){ el.classList.toggle('from-l', dir < 0); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; } });
  document.querySelectorAll('#stgDots button').forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-current', j === i ? 'true' : 'false'); });
  if (STG[i] === 'tv' && prev !== i) gmRotate();
  stgPaint();
 }
 /* v3.222 ① 성과: 링을 밀면 테마 순서대로 — 예상 점수(평가 시험 기준), 주제별 막대, 강점·약점 */
 function pvRes(){
  const el = $('pvRes'); el.innerHTML = ''; stgHead(el, '🎯 성과', '테마 순서'); const b = stgBody(el);
  const list = mpThemeNames().map(mpTheme);
  if (!list.length){ b.append(stgEl('div', 'rev-done', '아직 테마가 없어요\n기록 탭에서 테마를 만들면 여기에 성과가 나와요')); return; }
  list.forEach(m => {
   const card = stgEl('div', 'stg-card res-card'), done = m.topics.filter(t => t.sc !== null), exam = /전기기사|기사|산업기사|기능사/.test(m.name);
   const avg = done.length ? Math.round(done.reduce((a, t) => a + t.sc, 0) / done.length) : null, low = done.filter(t => t.sc < 40);
   const hd = stgEl('div', 'res-hd'); hd.append(stgEl('b', '', m.name), stgEl('small', '', MP_LV[m.lv][0] + ' ' + MP_LV[m.lv][1])); card.append(hd);
   if (avg === null){ card.append(stgEl('div', 'res-none', m.topics.length ? '아직 평가를 안 봤어요 · 눌러서 진단을 시작해요' : '주제가 아직 없어요 · 기록 ' + m.all + '개')); }
   else {
    const big = stgEl('div', 'res-big'); big.append(stgEl('b', '', String(avg)), stgEl('span', '', '점 예상' + (exam ? ' · 합격선 60점' : '') + ' · 평가한 주제 ' + done.length + '/' + m.topics.length)); card.append(big);
    if (exam){ const ok = avg >= 60 && !low.length; card.append(stgEl('div', 'res-v ' + (ok ? 'ok' : 'no'), ok ? '합격권이에요' : (avg < 60 ? (60 - avg) + '점 모자라요' : '평균은 넘었어요') + (low.length ? ' · ' + low[0].name + ' 과락 위험' : ''))); }
    const g = stgEl('div', 'res-gauge'), gi = stgEl('i'); gi.style.width = avg + '%'; gi.className = avg >= 60 ? 'g' : avg >= 40 ? 'y' : 'r'; g.append(gi); if (exam) g.append(stgEl('u')); card.append(g);
    m.topics.forEach(t => { const row = stgEl('div', 'res-row'), bar = stgEl('div', 'res-bar'); row.append(stgEl('span', '', t.name));
     if (t.sc !== null){ const i = stgEl('i', t.sc >= 60 ? 'g' : t.sc >= 40 ? 'y' : 'r'); i.style.width = Math.max(3, t.sc) + '%'; bar.append(i); } if (exam) bar.append(stgEl('u'));
     row.append(bar, stgEl('b', t.sc === null ? 'na' : '', t.sc === null ? '–' : String(t.sc))); card.append(row); });
    const st = done.filter(t => t.sc >= 80).sort((x, y) => y.sc - x.sc).slice(0, 3), wk = done.filter(t => t.sc < 60).sort((x, y) => x.sc - y.sc).slice(0, 3);
    const sw = stgEl('div', 'res-sw'); sw.append(stgEl('div', 's', '💪 강점: ' + (st.length ? st.map(t => t.name).join(', ') : '아직 없어요')), stgEl('div', 'w', '📉 약점: ' + (wk.length ? wk.map(t => t.name).join(', ') : '없어요'))); card.append(sw);
   }
   card.onclick = () => { setTab('lv'); mpOpen(m.name); };
   b.append(card);
  });
  b.append(stgEl('div', 'res-note', '점수는 레벨 탭의 평가 시험 결과로 계산해요 · 「–」는 아직 평가 안 한 주제'));
 }
 function stgPaint(){ const k = STG[stgI]; try { if (k === 'res') pvRes(); else if (k === 'rev') pvRev(); else if (k === 'tv') pvTv(); else if (k === 'wr') pvWr(); else if (k === 'mu') pvMu(); } catch(e) { console.error(e); } }

 /* ② 오늘의 기억: 밀자마자 카드 · 누르면 답 · 잊었어요/애매해요/기억났어요 */
 let pvShown = false;
 function pvRev(){
  const el = $('pvRev'); el.innerHTML = ''; pruneRev();
  const q = dueQueue(), gr = gradedToday(), left = Math.max(0, Math.min(q.length, revCap() - gr));
  stgHead(el, '🧠 오늘의 기억', left ? left + '개 남음' + (gr ? ' · ' + gr + '개 함' : '') : '');
  const b = stgBody(el);
  if (!q.length){ const d = stgEl('div', 'rev-done'); d.innerHTML = '✓ 지금은 복습할 기억이 없어요<br>기록을 등록하면 오늘의 기억에 들어가요'; b.append(d); return; }
  if (!left){ const d = stgEl('div', 'rev-done'); d.innerHTML = '🎉 오늘 ' + gr + '개 복습 완료!<br><small style="color:var(--muted)">남은 ' + q.length + '개는 내일 만나요</small>';
   const more = stgEl('button', 'btn', '더 복습하기 (+' + Math.min(REV_LIMIT, q.length) + '개)'); more.type = 'button'; more.style.cssText = 'display:block;margin:12px auto 0';
   more.onclick = () => { const t = revSt[REV_DAY] && revSt[REV_DAY].d === revToday() ? revSt[REV_DAY] : {d: revToday(), n: 0}; t.x = Math.max(t.x || 0, (t.n || 0) - REV_LIMIT) + REV_LIMIT; revSt[REV_DAY] = t; saveRev(); if (tab === 'mem' || lvVisible()) paintRev(); pvRev(); };
   d.append(more); b.append(d); return; }
  const r = q[0], card = stgEl('div', 'stg-card fill');
  if (r.cat && (r.cat.p || r.cat.s)) card.append(stgEl('div', 'stg-cat', [r.cat.p, r.cat.s].filter(Boolean).join(' › ')));
  const qq = stgEl('div', 'stg-q', stripTags(r.q || '(질문 없음)')); renderMath(qq); card.append(qq); if (r.im) card.append(imgEl(r.im));
  if (!pvShown){ const show = () => { pvShown = true; pvRev(); }; card.classList.add('tap'); card.onclick = show; b.append(card); stgBar(b, gmBtn('답 보기 👀', 'btn primary zh-next', show)); return; }
  const aa = stgEl('div', 'stg-a md'); renderMd(aa, stripTags(r.a || '(답 없음)')); card.append(aa); b.append(card);
  const g0 = stgEl('div', 'rev-grade'), s = revSt[r.id] || {i: 1};
  const mk = (label, cls, g, ivl) => { const x = stgEl('button', cls); x.type = 'button'; x.innerHTML = label + '<small>' + ivlLabel(ivl) + '</small>'; x.onclick = () => pvGrade(r, g); g0.append(x); };
  mk('😊 기억났어요', 'good', 2, revNextGood(s)); mk('🤔 애매해요', 'mid', 1, revMid(s)); mk('😵 잊었어요', 'bad', 0, 1);
  stgBar(b, g0);
 }
 function pvGrade(r, g){
  const s = revSt[r.id] || {i: 1, n: 0}, i = g === 0 ? 1 : g === 1 ? revMid(s) : revNextGood(s);
  revSt[r.id] = {d: revAddDays(i), i, n: (s.n || 0) + 1};
  const day = revSt[REV_DAY] && revSt[REV_DAY].d === revToday() ? revSt[REV_DAY] : {d: revToday(), n: 0}; day.n++; revSt[REV_DAY] = day;
  saveRev(); pvShown = false; if (tab === 'mem' || lvVisible()) paintRev(); pvRev();
 }

 /* ③ 머리 식히기: 틀린 그림 찾기 · 짝 맞추기 · 숫자 순서 · 초성 퀴즈 · 중국어 한마디 · 스도쿠 · 지뢰찾기 · 호흡 1분 · 상식 퀴즈 · 단어 연상 (이 화면에 올 때마다 다음 게임 · 제목을 누르면 고르기) */
 const GM = [{k: 'spot', n: '🔍 틀린 그림 찾기'}, {k: 'pair', n: '🃏 짝 맞추기'}, {k: 'num', n: '🔢 숫자 순서'}, {k: 'cho', n: '🔤 초성 퀴즈'}, {k: 'zh', n: '🀄 중국어 한마디'}, {k: 'sdk', n: '🧮 스도쿠'}, {k: 'mine', n: '💣 지뢰찾기'}, {k: 'brth', n: '🌬 호흡 1분'}, {k: 'tv', n: '🧩 상식 퀴즈'}, {k: 'word', n: '🫧 단어 연상'}];
 const GM_KEY = 'orbital_games_v1';
 let gmSt = (() => { try { const o = JSON.parse(localStorage.getItem(GM_KEY) || 'null'); return o && typeof o === 'object' ? o : {}; } catch(e) { return {}; } })(), gmMenu = false, gmSubEl = null;
 const gmSave = () => { try { localStorage.setItem(GM_KEY, JSON.stringify(gmSt)); } catch(e) {} };
 const gmCur = () => GM[((gmSt.i | 0) % GM.length + GM.length) % GM.length];
 function gmRotate(){ gmSt.i = ((gmSt.i == null ? -1 : gmSt.i | 0) + 1) % GM.length; gmMenu = false; gmSave(); }
 const gmSub = t => { if (gmSubEl) gmSubEl.textContent = t || ''; };
 const gmBest = (k, v, lowerBetter = true) => { const b = gmSt.best || (gmSt.best = {}); const nb = b[k] == null || (lowerBetter ? v < b[k] : v > b[k]); if (nb){ b[k] = v; gmSave(); } return nb; };
 const gmSec = ms => (ms / 1000).toFixed(1) + '초';
 const gmBtn = (txt, cls, fn) => { const b = stgEl('button', cls || 'btn', txt); b.type = 'button'; b.onclick = e => { e.stopPropagation(); fn(); }; return b; };
 function pvTv(){
  const el = $('pvTv'); el.innerHTML = ''; const g = gmCur();
  const h = stgEl('div', 'stg-hd'), t = stgEl('button', 'gm-title', gmMenu ? '🎮 게임 고르기' : g.n + ' ▾'); t.type = 'button';
  t.onclick = () => { gmMenu = !gmMenu; pvTv(); };
  gmSubEl = stgEl('small', ''); h.append(t, gmSubEl); el.append(h);
  const b = stgBody(el);
  if (gmMenu){ const m = stgEl('div', 'gm-menu'); GM.forEach((x, i) => m.append(gmBtn(x.n, 'gm-pick' + (x === g ? ' on' : ''), () => { gmSt.i = i; gmMenu = false; gmSave(); pvTv(); }))); b.append(m); return; }
  ({spot: gmSpot, pair: gmPair, num: gmNum, cho: gmCho, zh: gmZh, sdk: gmSdk, mine: gmMine, brth: gmBrth, tv: gmTv, word: gmWord})[g.k](b);
 }

 /* 틀린 그림 찾기: 도형으로 그림을 만들고 아래 그림의 4군데를 바꾼다 */
 let gSp = null;
 const SP_COL = ['#e2574c', '#f2b134', '#3a9bdc', '#4caf7a', '#9b6fd6', '#ef7fb0'], SP_T = ['c', 'r', 't', 'd'], SP_W = 300, SP_H = 120;
 function spNew(){
  const sh = []; let tries = 0;
  while (sh.length < 9 && tries++ < 600){ const s = 9 + Math.random() * 8, x = 16 + Math.random() * (SP_W - 32), y = 16 + Math.random() * (SP_H - 32);
   if (sh.every(o => Math.hypot(o.x - x, o.y - y) > o.s + s + 10)) sh.push({t: SP_T[Math.random() * 4 | 0], x, y, s, c: SP_COL[Math.random() * SP_COL.length | 0], r: Math.random() * 40 - 20}); }
  const pick = stgShuf(sh.map((_, i) => i)).slice(0, 4), kinds = stgShuf(['col', 'size', 'gone', 'shape']), bot = sh.map(o => Object.assign({}, o));
  pick.forEach((ix, j) => { const o = bot[ix], k = kinds[j];
   if (k === 'col') o.c = SP_COL.filter(c => c !== o.c)[Math.random() * 5 | 0];
   else if (k === 'size') o.s = o.s > 12 ? o.s * 0.55 : o.s * 1.6;
   else if (k === 'gone') o.gone = true;
   else o.t = SP_T.filter(t => t !== o.t)[Math.random() * 3 | 0]; });
  gSp = {top: sh, bot, diff: pick, found: [], miss: 0, t0: Date.now(), end: 0};
 }
 function spShape(o){
  if (o.gone) return '';
  const {x, y, s, c, r} = o, tf = `transform="rotate(${r.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"`;
  if (o.t === 'c') return `<circle cx="${x}" cy="${y}" r="${s}" fill="${c}"/>`;
  if (o.t === 'r') return `<rect x="${x - s}" y="${y - s}" width="${2 * s}" height="${2 * s}" rx="3" fill="${c}" ${tf}/>`;
  if (o.t === 't') return `<polygon points="${x},${y - s * 1.15} ${x + s * 1.1},${y + s * 0.8} ${x - s * 1.1},${y + s * 0.8}" fill="${c}" ${tf}/>`;
  return `<polygon points="${x},${y - s * 1.2} ${x + s},${y} ${x},${y + s * 1.2} ${x - s},${y}" fill="${c}"/>`;
 }
 function gmSpot(b){
  if (!gSp) spNew();
  const mk = (arr) => { const w = stgEl('div', 'sp-pic'); w.innerHTML = `<svg viewBox="0 0 ${SP_W} ${SP_H}" preserveAspectRatio="xMidYMid meet"><rect width="${SP_W}" height="${SP_H}" rx="10" fill="var(--surf)"/>${arr.map(spShape).join('')}${gSp.found.map(ix => { const o = gSp.top[ix]; return `<circle cx="${o.x}" cy="${o.y}" r="${Math.max(o.s, gSp.bot[ix].s) + 7}" fill="none" stroke="#e2574c" stroke-width="2.5"/>`; }).join('')}</svg>`;
   const svg = w.firstChild;
   svg.addEventListener('click', e => { e.stopPropagation(); if (gSp.end) return; const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    const hit = gSp.diff.find(ix => { const o = gSp.top[ix]; return Math.hypot(o.x - p.x, o.y - p.y) < Math.max(o.s, gSp.bot[ix].s) + 10; });
    if (hit != null && !gSp.found.includes(hit)){ gSp.found.push(hit); if (gSp.found.length === gSp.diff.length){ gSp.end = Date.now(); gSp.best = gmBest('spot', gSp.end - gSp.t0); } }
    else if (hit == null){ gSp.miss++; svg.parentNode.classList.remove('shake'); void svg.parentNode.offsetWidth; svg.parentNode.classList.add('shake'); gmSub(gSp.found.length + ' / 4 찾음 · 빗나감 ' + gSp.miss); return; }
    pvTv(); });
   return w; };
  b.append(mk(gSp.top), mk(gSp.bot));
  if (gSp.end){ gmSub('🎉 ' + gmSec(gSp.end - gSp.t0) + (gSp.best ? ' · 최고 기록!' : '')); const r = stgEl('div', 'gm-row'); r.append(gmBtn('다음 판 ›', 'btn primary', () => { spNew(); pvTv(); })); b.append(r); }
  else gmSub(gSp.found.length + ' / 4 찾음' + (gSp.miss ? ' · 빗나감 ' + gSp.miss : ''));
 }

 /* 짝 맞추기: 16장 · 같은 그림 두 장 */
 let gPr = null;
 const PR_E = ['🍎', '🍋', '🍇', '🍉', '🍒', '🥝', '🍑', '🍍', '🌵', '🌙', '⭐', '🔥', '⚡', '🎈', '🐟', '🐢', '🌻', '🍄'];
 function prNew(){ const e = stgShuf(PR_E.slice()).slice(0, 8); gPr = {c: stgShuf(e.concat(e)).map(x => ({e: x, o: false, d: false})), f: -1, lock: false, n: 0, t0: 0, end: 0}; }
 function gmPair(b){
  if (!gPr) prNew();
  const g = stgEl('div', 'gm-grid g4');
  gPr.c.forEach((c, i) => { const x = stgEl('button', 'pr-card' + (c.o || c.d ? ' open' : '') + (c.d ? ' done' : ''), c.o || c.d ? c.e : ''); x.type = 'button';
   x.onclick = e => { e.stopPropagation(); if (gPr.lock || c.o || c.d || gPr.end) return; if (!gPr.t0) gPr.t0 = Date.now(); c.o = true;
    if (gPr.f < 0){ gPr.f = i; pvTv(); return; }
    const a = gPr.c[gPr.f]; gPr.n++; gPr.f = -1;
    if (a.e === c.e){ a.d = c.d = true; a.o = c.o = false; if (gPr.c.every(z => z.d)){ gPr.end = Date.now(); gPr.best = gmBest('pair', gPr.n); } pvTv(); }
    else { gPr.lock = true; pvTv(); setTimeout(() => { a.o = c.o = false; gPr.lock = false; if (STG[stgI] === 'tv' && gmCur().k === 'pair') pvTv(); }, 750); } };
   g.append(x); });
  b.append(g);
  if (gPr.end){ gmSub('🎉 ' + gPr.n + '번 · ' + gmSec(gPr.end - gPr.t0) + (gPr.best ? ' · 최고 기록!' : '')); const r = stgEl('div', 'gm-row'); r.append(gmBtn('다시 하기 ›', 'btn primary', () => { prNew(); pvTv(); })); b.append(r); }
  else gmSub(gPr.n + '번 뒤집음' + (gmSt.best && gmSt.best.pair ? ' · 최고 ' + gmSt.best.pair + '번' : ''));
 }

 /* 단어 연상 방울: 가운데 단어와 이어지는 방울만 터뜨리기 (v3.144) · 일반 / 전기기사 · 같은 묶음(g)끼리는 헷갈리지 않게 함정으로 쓰지 않는다 */
 const WA_SET = {
  gen: [
   ['바다', '기타', '파도 모래 갈매기 조개 등대 해수욕 소금 해변'],
   ['겨울', '계절', '눈사람 장갑 목도리 썰매 귤 난로 입김 고드름'],
   ['여름', '계절', '수박 선풍기 매미 장마 물놀이 빙수 모기 에어컨'],
   ['가을', '계절', '단풍 낙엽 추수 코스모스 밤송이 독서 은행잎 허수아비'],
   ['비', '계절', '우산 장화 무지개 천둥 우비 웅덩이 먹구름 빗소리'],
   ['설날', '계절', '떡국 세배 세뱃돈 한복 윷놀이 차례 복주머니 귀성길'],
   ['나무', '계절', '뿌리 가지 나뭇잎 열매 나이테 그늘 숲 껍질'],
   ['농장', '계절', '트랙터 젖소 닭 울타리 비료 농부 밭 헛간'],
   ['병원', '장소', '의사 간호사 주사 처방전 청진기 구급차 진료 입원'],
   ['학교', '장소', '선생님 칠판 교과서 급식 운동장 방학 시험 숙제'],
   ['도서관', '장소', '책 사서 열람실 대출 책장 반납 공부 조용히'],
   ['커피', '기타', '원두 카페인 라떼 바리스타 아메리카노 머그잔 에스프레소 카페'],
   ['축구', '활동', '골키퍼 페널티킥 월드컵 심판 코너킥 오프사이드 유니폼 슈팅'],
   ['운동', '활동', '땀 근육 헬스장 달리기 스트레칭 줄넘기 체력 운동화'],
   ['음악', '활동', '악보 피아노 기타 가수 리듬 콘서트 멜로디 박자'],
   ['영화', '활동', '극장 팝콘 배우 감독 자막 예고편 매표소 스크린'],
   ['여행', '활동', '여권 캐리어 비행기 호텔 지도 관광 기념품 휴가'],
   ['요리', '활동', '냄비 도마 레시피 양념 프라이팬 앞치마 국자 식칼'],
   ['생일', '기타', '케이크 촛불 선물 미역국 축하 파티 고깔모자 생일카드'],
   ['결혼', '기타', '신부 신랑 반지 부케 웨딩드레스 주례 청첩장 신혼여행'],
   ['우주', '기타', '행성 로켓 우주인 은하수 블랙홀 별 달 망원경'],
   ['경찰', '기타', '순찰차 수갑 사이렌 신고 파출소 제복 112 수사'],
   ['소방관', '기타', '소방차 호스 사다리 화재 119 방화복 구조 소화기'],
   ['시계', '기타', '바늘 초침 알람 태엽 손목 숫자판 째깍 시간'],
   ['컴퓨터', '기타', '키보드 마우스 모니터 인터넷 프로그램 파일 메모리 바이러스']
  ],
  ek: [
   ['변압기', '기기', '철손|동손|권수비|무부하시험|단락시험|절연유|콘서베이터|부흐홀츠 계전기'],
   ['동기발전기', '기기', '동기속도|전기자반작용|단락비|동기리액턴스|계자|병렬운전|난조|제동권선'],
   ['유도전동기', '기기', '슬립|회전자계|농형|권선형|2차 저항|비례추이|Y-Δ 기동|원선도'],
   ['직류기', '기기', '정류자|브러시|전기자|보극|보상권선|역기전력|타여자|직권'],
   ['송전선로', '전력', '코로나|페란티 현상|연가|복도체|이도|가공지선|4단자 정수|충전전류'],
   ['보호계전기', '전력', '과전류 계전기|거리 계전기|비율차동 계전기|방향 계전기|지락 계전기|한시특성|순시|변류기(CT)'],
   ['수력발전', '전력', '취수구|제수문|스크린|침사지|조압수조|수압관|수차|방수로'],
   ['화력발전', '전력', '보일러|과열기|재열기|절탄기|복수기|랭킨 사이클|터빈|공기예열기'],
   ['원자력발전', '전력', '감속재|제어봉|냉각재|핵분열|경수로|증식비|반사체|차폐재'],
   ['피뢰기', '전력', '제한전압|속류|방전개시전압|산화아연|이상전압|서지|직렬갭|절연협조'],
   ['차단기', '전력', '아크|소호|진공차단기|SF6 가스|공기차단기|유입차단기|차단용량|재폐로'],
   ['역률 개선', '전력', '전력용 콘덴서|진상|지상|무효전력|직렬 리액터|방전코일|cosθ|손실 감소'],
   ['고장계산', '전력', '단락전류|%임피던스|지락전류|영상분|정상분|역상분|차단용량|대칭좌표법'],
   ['배전', '전력', '수지식|루프식|네트워크 방식|저압 뱅킹|단상 3선식|부하율|수용률|부등률'],
   ['정전계', '자기학', '쿨롱의 법칙|전계|전위|가우스 법칙|유전율|정전용량|전기력선|전속밀도'],
   ['자계', '자기학', '비오-사바르|앙페르 법칙|투자율|자속밀도|자기회로|히스테리시스|인덕턴스|패러데이 법칙'],
   ['라플라스 변환', '회로', '전달함수|최종값 정리|초기값 정리|단위계단|임펄스|s평면|부분분수|역변환'],
   ['제어계 안정도', '회로', '루스-허위츠|나이퀴스트|이득 여유|위상 여유|근궤적|보드 선도|특성방정식|폐루프 극'],
   ['3상 회로', '회로', '선간전압|상전압|Y결선|Δ결선|√3|2전력계법|대칭 3상|평형 부하'],
   ['과도현상', '회로', '시정수|RL 회로|RC 회로|충전|방전|과도전류|감쇠|정상상태'],
   ['접지', '설비', '접지저항|등전위본딩|접지극|보호도체|TN 계통|TT 계통|IT 계통|접지도체']
  ]
 };
 const waList = s => s.includes('|') ? s.split('|') : s.split(' ');
 const waNs = s => s.replace(/[\s()·\-]/g, '');
 const waShare = (a, b, n) => { a = waNs(a); b = waNs(b); for (let i = 0; i + n <= a.length; i++) if (b.includes(a.slice(i, i + n))) return true; return false; };
 let gWa = null;
 function waNew(){
  const st = gmSt.wa || (gmSt.wa = {}), mode = st.mode === 'ek' ? 'ek' : 'gen', sets = WA_SET[mode], recent = Array.isArray(st.recent) ? st.recent : [];
  const pool = sets.filter(x => !recent.includes(x[0])), s = (pool.length ? pool : sets)[Math.random() * (pool.length || sets.length) | 0];
  const [main, grp] = s, all = waList(s[2]), ans = stgShuf(all.slice()).slice(0, 4);
  const bad = stgShuf(sets.filter(x => x[1] !== grp).flatMap(x => waList(x[2]).map(w => [w, x[0]])))
   .filter(([w]) => !all.includes(w) && !waShare(w, main, 2) && !all.some(a => waShare(w, a, 3)));
  const dec = []; bad.forEach(d => { if (dec.length < 4 && !dec.some(o => o[0] === d[0] || o[1] === d[1])) dec.push(d); });
  const slots = stgShuf([[17, 16], [50, 14], [83, 16], [15, 50], [85, 50], [17, 84], [50, 86], [83, 84]]);
  const items = stgShuf(ans.map(w => ({w, ok: true})).concat(dec.map(([w, from]) => ({w, ok: false, from})))).map((o, i) => Object.assign(o, {
   x: slots[i][0] + (Math.random() * 4 - 2), y: slots[i][1] + (Math.random() * 4 - 2), du: (3 + Math.random() * 2.5).toFixed(2), de: (-Math.random() * 4).toFixed(2), st: ''}));
  st.recent = recent.concat(main).slice(-Math.min(8, sets.length - 1)); gmSave();
  gWa = {mode, main, rest: all.filter(w => !ans.includes(w)), items, need: ans.length, got: 0, miss: 0, t0: 0, end: 0, msg: ''};
 }
 function gmWord(b){
  const st = gmSt.wa || (gmSt.wa = {}); if (!gWa || gWa.mode !== (st.mode === 'ek' ? 'ek' : 'gen')) waNew();
  const W = gWa, f = stgEl('div', 'wa-field' + (W.end ? ' end' : ''));
  const mc = stgEl('div', 'wa-main', W.main); if (W.end) mc.classList.add('done');
  f.append(mc);
  const sub = () => gmSub(W.end ? '🎉 ' + gmSec(W.end - W.t0) + ' · 실수 ' + W.miss + (W.best ? ' · 최고 기록!' : '') : W.msg || (W.got + ' / ' + W.need + ' 터뜨림' + (W.miss ? ' · 실수 ' + W.miss : '')));
  W.items.forEach(o => {
   const p = stgEl('div', 'wa-pos'); p.style.left = o.x + '%'; p.style.top = o.y + '%';
   const bb = stgEl('button', 'wa-b' + (o.st ? ' ' + (o.st === 'pop' ? 'popped' : o.st) : '') + (W.end && !o.st && !o.ok ? ' gone' : ''), o.w); bb.type = 'button';
   bb.style.animationDuration = o.du + 's'; bb.style.animationDelay = o.de + 's';
   bb.onclick = e => { e.stopPropagation(); if (W.end || o.st) return; if (!W.t0) W.t0 = Date.now();
    if (o.ok){ o.st = 'pop'; W.got++; W.msg = ''; bb.className = 'wa-b pop';
     if (W.got >= W.need){ W.end = Date.now(); W.best = gmBest('wa-' + W.mode, W.end - W.t0); const d = gmSt.wa; if (d.d !== revToday()){ d.d = revToday(); d.n = 0; } d.n = (d.n || 0) + 1; gmSave(); setTimeout(() => { if (STG[stgI] === 'tv' && gmCur().k === 'word') pvTv(); }, 380); }
    } else { o.st = 'no'; W.miss++; W.msg = '「' + o.w + '」는 「' + o.from + '」 쪽 단어예요'; bb.className = 'wa-b no'; }
    sub(); };
   p.append(bb); f.append(p); });
  if (W.end) f.append(stgEl('div', 'wa-rest', (W.rest.length ? '다른 연상어 · ' + W.rest.join(' · ') : '') + (st.n ? (W.rest.length ? '\n' : '') + '오늘 ' + st.n + '단어 완료' : '')));
  b.append(f); sub();
  const r = stgEl('div', 'gm-row wa-row');
  const setMode = m => { st.mode = m; st.recent = []; gmSave(); waNew(); pvTv(); };
  r.append(gmBtn('일반', 'btn' + (W.mode === 'gen' ? ' on' : ''), () => { if (W.mode !== 'gen') setMode('gen'); }),
   gmBtn('⚡ 전기기사', 'btn' + (W.mode === 'ek' ? ' on' : ''), () => { if (W.mode !== 'ek') setMode('ek'); }),
   gmBtn(W.end ? '다음 단어 ›' : '건너뛰기 ›', 'btn' + (W.end ? ' primary' : ''), () => { waNew(); pvTv(); }));
  b.append(r);

 }

 /* 숫자 순서: 1~25를 순서대로 */
 let gNm = null;
 function nmNew(){ gNm = {v: stgShuf(Array.from({length: 25}, (_, i) => i + 1)), next: 1, t0: 0, end: 0, bad: -1}; }
 function gmNum(b){
  if (!gNm) nmNew();
  const g = stgEl('div', 'gm-grid g5');
  gNm.v.forEach((v, i) => { const x = stgEl('button', 'nm-cell' + (v < gNm.next ? ' done' : '') + (i === gNm.bad ? ' shake' : ''), String(v)); x.type = 'button';
   x.onclick = e => { e.stopPropagation(); if (gNm.end) return;
    if (v === gNm.next){ if (!gNm.t0) gNm.t0 = Date.now(); gNm.next++; gNm.bad = -1; if (gNm.next > 25){ gNm.end = Date.now(); gNm.best = gmBest('num', gNm.end - gNm.t0); } }
    else if (v > gNm.next) gNm.bad = i; pvTv(); };
   g.append(x); });
  b.append(g);
  if (gNm.end){ gmSub('🎉 ' + gmSec(gNm.end - gNm.t0) + (gNm.best ? ' · 최고 기록!' : '')); const r = stgEl('div', 'gm-row'); r.append(gmBtn('다시 하기 ›', 'btn primary', () => { nmNew(); pvTv(); })); b.append(r); }
  else gmSub('다음: ' + gNm.next + (gmSt.best && gmSt.best.num ? ' · 최고 ' + gmSec(gmSt.best.num) : ''));
 }

 /* 초성 퀴즈: 초성과 분야를 보고 4개 중 고르기 (보기끼리 초성이 겹치지 않게) */
 const CHO_W = {"동물": ["호랑이", "고양이", "강아지", "코끼리", "기린", "원숭이", "다람쥐", "토끼", "거북이", "펭귄", "사슴", "여우", "늑대", "하마", "낙타", "판다", "캥거루", "고슴도치", "너구리", "두더지", "앵무새", "독수리", "부엉이", "까치", "참새", "오리", "고래", "상어", "돌고래", "문어", "오징어", "거미", "나비", "잠자리", "개구리", "악어", "코뿔소", "얼룩말", "사자"], "과일·채소": ["사과", "바나나", "포도", "딸기", "수박", "참외", "복숭아", "자두", "귤", "레몬", "망고", "키위", "체리", "파인애플", "감자", "고구마", "당근", "양파", "오이", "호박", "배추", "상추", "시금치", "브로콜리", "토마토", "옥수수", "마늘", "생강", "버섯", "가지", "블루베리", "석류", "무화과", "아보카도"], "음식": ["김치찌개", "된장찌개", "비빔밥", "불고기", "떡볶이", "김밥", "라면", "냉면", "칼국수", "짜장면", "짬뽕", "탕수육", "삼겹살", "치킨", "피자", "햄버거", "순대", "만두", "잡채", "갈비찜", "미역국", "떡국", "삼계탕", "부대찌개", "감자탕", "돈가스", "초밥", "우동", "파전", "호떡", "붕어빵", "팥빙수"], "나라": ["대한민국", "일본", "중국", "미국", "캐나다", "멕시코", "브라질", "아르헨티나", "영국", "프랑스", "독일", "이탈리아", "스페인", "포르투갈", "네덜란드", "스위스", "러시아", "인도", "베트남", "태국", "필리핀", "호주", "이집트", "튀르키예", "그리스", "노르웨이", "스웨덴", "핀란드", "몽골", "칠레"], "직업": ["의사", "간호사", "선생님", "경찰관", "소방관", "요리사", "기자", "변호사", "판사", "과학자", "화가", "가수", "배우", "작가", "농부", "어부", "목수", "미용사", "약사", "은행원", "운전기사", "비행기조종사", "우주비행사", "전기기사", "엔지니어", "회계사", "사진작가", "디자이너", "군인", "수의사"], "스포츠": ["축구", "야구", "농구", "배구", "탁구", "테니스", "골프", "수영", "마라톤", "태권도", "유도", "씨름", "스키", "스케이트", "볼링", "당구", "양궁", "펜싱", "복싱", "레슬링", "사이클", "배드민턴", "핸드볼", "럭비", "승마", "체조", "컬링", "서핑", "등산", "줄넘기"], "전기": ["변압기", "발전기", "전동기", "차단기", "콘덴서", "저항", "전압", "전류", "전력", "주파수", "역률", "접지", "절연", "누전", "단락", "정류기", "인버터", "계전기", "피뢰기", "애자", "전선", "케이블", "배전반", "분전반", "송전선", "변전소", "축전지", "태양광", "풍력", "원자력", "임피던스", "리액턴스", "퓨즈", "콘센트", "멀티탭"], "생활용품": ["냉장고", "세탁기", "청소기", "전자레인지", "텔레비전", "선풍기", "에어컨", "다리미", "드라이기", "전기밥솥", "컴퓨터", "노트북", "휴대폰", "이어폰", "충전기", "리모컨", "우산", "가방", "지갑", "안경", "시계", "거울", "칫솔", "치약", "수건", "베개", "이불", "의자", "책상", "달력"], "자연": ["무지개", "번개", "천둥", "태풍", "장마", "소나기", "눈사람", "고드름", "폭포", "바다", "호수", "계곡", "사막", "화산", "지진", "은하수", "별똥별", "보름달", "해돋이", "노을", "안개", "서리", "이슬", "단풍", "벚꽃", "해바라기", "민들레", "진달래", "개나리", "소나무"]};
 const CHO_L = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
 const choOf = w => Array.from(w).map(gCh => { const c = gCh.charCodeAt(0) - 0xAC00; return c >= 0 && c < 11172 ? CHO_L[Math.floor(c / 588)] : gCh; }).join('');
 let gCh = null;
 function choNew(){
  const cats = Object.keys(CHO_W), cat = cats[Math.random() * cats.length | 0], words = CHO_W[cat], w = words[Math.random() * words.length | 0], cw = choOf(w);
  const pool = stgShuf(Object.values(CHO_W).flat().filter(x => x !== w && choOf(x) !== cw)), same = pool.filter(x => words.includes(x) && x.length === w.length), near = pool.filter(x => x.length === w.length);
  const wrong = []; [same, near, pool].forEach(a => a.forEach(x => { if (wrong.length < 3 && !wrong.includes(x)) wrong.push(x); }));
  const c = stgShuf(wrong.concat(w)); gCh = {cat, w, cw, c, a: c.indexOf(w), pick: -1};
 }
 function gmCho(b){   /* 보기 없이: 직접 적어서 맞히기 · 💡 첫 글자 힌트 · 정답 보기 */
  if (!gCh) choNew(); if (!gmSt.cho || gmSt.cho.d !== revToday()){ gmSt.cho = {d: revToday(), ok: 0, n: 0}; gmSave(); }
  const C = gCh, done = C.res === 'ok' || C.res === 'show', card = stgEl('div', 'stg-card');
  card.append(stgEl('div', 'stg-cat', C.cat + ' · ' + C.w.length + '글자'), stgEl('div', 'cho-big', done ? C.w : C.hint ? C.w[0] + C.cw.slice(1) : C.cw));
  if (!done){
   const f = stgEl('form', 'cho-form'), inp = stgEl('input', 'cho-in'); inp.type = 'text'; inp.placeholder = '정답을 적어요'; inp.autocomplete = 'off'; inp.enterKeyHint = 'done'; inp.value = C.typed || '';
   inp.oninput = () => { C.typed = inp.value; C.res = ''; const m = card.querySelector('.cho-msg'); if (m) m.textContent = ''; };
   const go = stgEl('button', 'btn primary', '확인'); go.type = 'submit'; f.append(inp, go);
   f.onsubmit = e => { e.preventDefault(); const v = inp.value.replace(/\s+/g, ''); if (!v) return;
    if (v === C.w.replace(/\s+/g, '')){ if (!C.counted){ C.counted = true; gmSt.cho.n++; gmSt.cho.ok++; gmSave(); } C.res = 'ok'; pvTv(); }
    else { C.res = 'no'; C.tries = (C.tries || 0) + 1; const m = card.querySelector('.cho-msg'); if (m) m.textContent = '❌ 아니에요' + (choOf(v) === C.cw ? ' · 초성은 맞아요' : '') + ' (' + C.tries + '번)'; inp.select(); } };
   card.append(f, stgEl('div', 'cho-msg', ''));
   const r = stgEl('div', 'gm-row');
   r.append(gmBtn('💡 첫 글자', 'btn' + (C.hint ? ' on' : ''), () => { C.hint = true; C.typed = inp.value; pvTv(); }),
    gmBtn('정답 보기', 'btn', () => { if (!C.counted){ C.counted = true; gmSt.cho.n++; gmSave(); } C.res = 'show'; pvTv(); }));
   card.append(r);
  } else {
   card.classList.add('tap'); card.append(stgEl('div', 'stg-tip big', C.res === 'ok' ? '⭕ 정답이에요' : '정답은 「' + C.w + '」'));
   card.onclick = () => { choNew(); pvTv(); };
  }
  card.classList.add('fill'); b.append(card);
  if (done) stgBar(b, gmBtn('다음 문제 ›', 'btn primary zh-next', () => { choNew(); pvTv(); }));
  gmSub(gmSt.cho.n ? '오늘 ' + gmSt.cho.ok + ' / ' + gmSt.cho.n + ' 맞음' : '');
 }

 /* 중국어 한마디: 같은 틀에 단어만 바꾼 문장 3개를 연달아 · 한국어 → 중국어(병음·한글 발음·🔊) → 번체자 → 한자 부수 풀이 */
 let gZh = null, zhVoice = null;
 function zhPickVoice(){ try { const vs = speechSynthesis.getVoices(); zhVoice = vs.find(v => /^zh[-_]CN/i.test(v.lang)) || vs.find(v => /^(zh|cmn)/i.test(v.lang)) || null; } catch(e) {} }
 if ('speechSynthesis' in window){ zhPickVoice(); try { speechSynthesis.addEventListener('voiceschanged', zhPickVoice); } catch(e) {} }
 function zhSay(text){
  if (!('speechSynthesis' in window)){ toast('이 브라우저는 소리 읽기를 지원하지 않아요'); return; }
  try { speechSynthesis.cancel(); } catch(e) {}
  if (!zhVoice) zhPickVoice();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; if (zhVoice) u.voice = zhVoice; u.rate = gmSt.zhSlow ? 0.55 : 0.85;
  u.onerror = e => { if (e && e.error !== 'interrupted' && e.error !== 'canceled') toast('🔇 소리를 내지 못했어요 · 폰 설정 → 텍스트 음성 변환(TTS)에 중국어를 설치해 주세요', 4500); };
  speechSynthesis.speak(u);
  if (!zhVoice && !zhSay.warned){ zhSay.warned = true; setTimeout(() => { zhPickVoice(); if (!zhVoice) toast('소리가 안 나면 폰 설정 → 텍스트 음성 변환에서 중국어 음성을 설치해 주세요', 4500); }, 1200); }
 }
 function zhNext(){
  const o = gmSt.zh || (gmSt.zh = {});
  if (!Array.isArray(o.o) || o.o.length !== ZH.length || !(o.i < o.o.length)){ o.o = stgShuf(ZH.map((_, i) => i)); o.i = 0; }
  gZh = {g: o.o[o.i++], j: 0, step: 0}; gmSave();
 }
 function zhDiff(a, b){   /* b에서 a와 다른 글자 위치(가장 긴 공통 부분열 기준) */
  const A = Array.from(a), B = Array.from(b), n = A.length, m = B.length, L = Array.from({length: n + 1}, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const keep = new Set(); let i = 0, j = 0; while (i < n && j < m){ if (A[i] === B[j]){ keep.add(j); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  return B.map((c, k) => !keep.has(k) && /[一-鿿]/.test(c));
 }
 function zhRich(cls, text, base){ const d = stgEl('div', cls); if (!base){ d.textContent = text; return d; }
  const mk = zhDiff(base, text); Array.from(text).forEach((c, k) => { if (mk[k]){ d.append(stgEl('mark', 'zh-new', c)); } else d.append(document.createTextNode(c)); }); return d; }
 function zhAdvance(){
  if (gZh.step < 3){ gZh.step++; pvTv(); if (gZh.step === 1) zhSay(ZH[gZh.g][1][gZh.j][1]);
   if (gZh.step === 3){ const bd = $('pvTv').querySelector('.stg-body'); if (bd) setTimeout(() => { const ss = bd.querySelectorAll('.zh-sec'), s = ss[ss.length - 1]; if (s) bd.scrollTo({top: s.offsetTop - 8, behavior: 'smooth'}); }, 30); }
   return; }
  const grp = ZH[gZh.g][1]; if (gZh.j < grp.length - 1){ gZh.j++; gZh.step = 0; } else zhNext(); pvTv();
 }
 function gmZh(b){
  if (!gZh || !ZH[gZh.g]) zhNext();
  const [cat, grp] = ZH[gZh.g], [ko, simp, py, kp, trad] = grp[gZh.j], base = gZh.j ? grp[0] : null, st = gZh.step;
  const card = stgEl('div', 'stg-card tap zh');
  const top = stgEl('div', 'stg-cat'); top.textContent = (cat ? cat + ' · ' : '') + (grp.length > 1 ? '바꿔 말하기 ' + (gZh.j + 1) + '/' + grp.length : '관용 표현');
  card.append(top, stgEl('div', 'zh-ko', ko));
  if (base && st === 0) card.append(stgEl('div', 'zh-base', '앞 문장: ' + base[0]));
  if (st >= 1){ const h = stgEl('div', 'stg-cat zh-sec', '중국어 (간체)' + (base ? ' · 바뀐 곳은 노란색' : ''));
   card.append(h, zhRich('zh-big', simp, base && base[1]), stgEl('div', 'zh-py', py), stgEl('div', 'zh-kp', '🗣 ' + kp)); }
  if (st >= 2){ card.append(stgEl('div', 'stg-cat zh-sec', '번체자'), zhRich('zh-big trad', trad, base && base[4])); }
  if (st >= 3){ card.append(stgEl('div', 'stg-cat zh-sec', '한자 풀이 · 부수  ((소리) = 음을 나타내는 부분)'));
   const seen = new Set();
   Array.from(trad).forEach(c => { const d = ZH_CH[c]; if (!d || seen.has(c)) return; seen.add(c);
    const row = stgEl('div', 'zh-ch'), big = stgEl('div', 'zh-c', c), tx = stgEl('div', 'zh-tx');
    tx.append(stgEl('b', '', d[0]), stgEl('span', 'zh-rad', '부수 ' + d[1]), stgEl('div', '', d[2])); row.append(big, tx); card.append(row); }); }
  card.onclick = e => { if (e.target.closest('button')) return; zhAdvance(); };
  b.append(card);
  /* 아래쪽 고정 버튼: 엄지로 누르기 쉽게 */
  const bar = stgEl('div', 'zh-bar');
  const nextLbl = st < 3 ? ['중국어 보기', '번체자 보기', '한자 풀이 보기'][st] : (gZh.j < grp.length - 1 ? '다음 바꿔 말하기' : '다음 한마디');
  bar.append(gmBtn('🔊', 'btn zh-say', () => zhSay(simp)), gmBtn(gmSt.zhSlow ? '🐢 느리게' : '🐇 보통', 'btn zh-spd' + (gmSt.zhSlow ? ' on' : ''), () => { gmSt.zhSlow = !gmSt.zhSlow; gmSave(); pvTv(); zhSay(simp); }), gmBtn(nextLbl + ' ›', 'btn primary zh-next', zhAdvance));
  b.append(bar);
  gmSub('단계 ' + (st + 1) + '/4');
 }

 /* 스도쿠: 초보자 4×4 · 중급자 6×6 · 고수 9×9 · 초고수 9×9(힌트 적게) · 답이 하나뿐인 문제만 */
 const SD_LV = [{n: '초보자', d: '4×4', s: 4, keep: 6}, {n: '중급자', d: '6×6', s: 6, keep: 14}, {n: '고수', d: '9×9', s: 9, keep: 34}, {n: '초고수', d: '9×9 힌트 적게', s: 9, keep: 25}];
 let gSd = null;
 function sdCount(g, n, br, bc, lim){   /* 답 개수 세기(lim개까지) */
  const a = g.slice(); let cnt = 0;
  const ok = (i, v) => { const r = Math.floor(i / n), c = i % n, R = r - r % br, C = c - c % bc;
   for (let k = 0; k < n; k++) if (a[r * n + k] === v || a[k * n + c] === v) return false;
   for (let y = R; y < R + br; y++) for (let x = C; x < C + bc; x++) if (a[y * n + x] === v) return false; return true; };
  const go = () => { let best = -1, bc0 = null;
   for (let i = 0; i < n * n; i++) if (!a[i]){ const cs = []; for (let v = 1; v <= n; v++) if (ok(i, v)) cs.push(v); if (!cs.length) return; if (!bc0 || cs.length < bc0.length){ best = i; bc0 = cs; if (cs.length === 1) break; } }
   if (best < 0){ cnt++; return; }
   for (const v of bc0){ a[best] = v; go(); a[best] = 0; if (cnt >= lim) return; } };
  go(); return cnt;
 }
 function sdNew(lv){
  const L = SD_LV[lv] || SD_LV[0], n = L.s, br = n === 4 ? 2 : n === 6 ? 2 : 3, bc = n === 4 ? 2 : 3, nb = n / br, ns = n / bc;
  const rows = stgShuf(Array.from({length: nb}, (_, i) => i)).flatMap(B => stgShuf(Array.from({length: br}, (_, i) => B * br + i)));
  const cols = stgShuf(Array.from({length: ns}, (_, i) => i)).flatMap(S => stgShuf(Array.from({length: bc}, (_, i) => S * bc + i)));
  const nums = stgShuf(Array.from({length: n}, (_, i) => i + 1));
  const base = (r, c) => (bc * (r % br) + Math.floor(r / br) + c) % n;
  const sol = rows.map(r => cols.map(c => nums[base(r, c)])).flat(), g = sol.slice();
  let left = n * n; const t0 = Date.now();
  for (const i of stgShuf(Array.from({length: n * n}, (_, i) => i))){
   if (left <= L.keep || Date.now() - t0 > 1500) break;
   const v = g[i]; g[i] = 0; if (sdCount(g, n, br, bc, 2) === 1) left--; else g[i] = v;
  }
  gSd = {lv, n, br, bc, g, fix: g.map((v, i) => v ? i : -1).filter(i => i >= 0), sel: -1, t0: Date.now(), end: 0};
 }
 function sdBad(){
  const {n, br, bc, g} = gSd, bad = new Set();
  const chk = idx => { const m = {}; idx.forEach(i => { const v = g[i]; if (v){ (m[v] = m[v] || []).push(i); } }); Object.values(m).forEach(a => { if (a.length > 1) a.forEach(i => bad.add(i)); }); };
  for (let r = 0; r < n; r++) chk(Array.from({length: n}, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) chk(Array.from({length: n}, (_, r) => r * n + c));
  for (let R = 0; R < n; R += br) for (let C = 0; C < n; C += bc){ const a = []; for (let r = R; r < R + br; r++) for (let c = C; c < C + bc; c++) a.push(r * n + c); chk(a); }
  return bad;
 }
 let gmLvOpen = false;
 function gmLv(b, levels, cur, onPick, onNew){   /* 제목 줄 오른쪽 '난이도 ▾' · 누르면 난이도·새 판 고르기. 고르기 화면이면 true */
  const hd = $('pvTv').querySelector('.stg-hd'), bt = gmBtn(levels[cur].n + ' ▾', 'gm-lvb' + (gmLvOpen ? ' on' : ''), () => { gmLvOpen = !gmLvOpen; pvTv(); });
  if (hd && gmSubEl) hd.insertBefore(bt, gmSubEl);
  if (!gmLvOpen) return false;
  const m = stgEl('div', 'gm-menu');
  levels.forEach((L, i) => m.append(gmBtn(L.n + (L.d ? ' · ' + L.d : ''), 'gm-pick' + (i === cur ? ' on' : ''), () => { gmLvOpen = false; onPick(i); pvTv(); })));
  m.append(gmBtn('🔄 새 판', 'gm-pick', () => { gmLvOpen = false; onNew(); pvTv(); }));
  b.append(m); return true;
 }
 function gmSdk(b){
  if (!gSd) sdNew(gmSt.sdl | 0);
  const {n, br, bc} = gSd, bad = sdBad(), g = stgEl('div', 'gm-grid sd' + n), selV = gSd.sel >= 0 ? gSd.g[gSd.sel] : 0;
  if (gmLv(b, SD_LV, gSd.lv, i => { gmSt.sdl = i; gmSave(); sdNew(i); }, () => sdNew(gSd.lv))){ gmSub(''); return; }
  { const hd = $('pvTv').querySelector('.stg-hd'), lvb = hd && hd.querySelector('.gm-lvb');   /* v3.145: 새 판 버튼을 밖으로 (입력한 칸이 있으면 두 번 눌러야 바뀜) */
   if (lvb) lvb.after(gmBtn('🔄', 'gm-lvb gm-new', () => { const t = Date.now(); if ((gSd.sure && t - gSd.sure < 3000) || gSd.end || !gSd.g.some((v, i) => v && !gSd.fix.includes(i))){ gmLvOpen = false; sdNew(gSd.lv); pvTv(); toast('🧮 새 판이에요', 1500); } else { gSd.sure = t; toast('한 번 더 누르면 새 판으로 바꿔요 · 지금 판은 사라져요', 2500); } })); }
  gSd.g.forEach((v, i) => { const r = Math.floor(i / n), c = i % n, fx = gSd.fix.includes(i);
   const x = stgEl('button', 'sd-cell' + (fx ? ' fix' : '') + (i === gSd.sel ? ' sel' : '') + (selV && v === selV && i !== gSd.sel ? ' same' : '') + (bad.has(i) ? ' bad' : '') + (c % bc === bc - 1 && c < n - 1 ? ' br' : '') + (r % br === br - 1 && r < n - 1 ? ' bb' : ''), v ? String(v) : ''); x.type = 'button';
   x.onclick = e => { e.stopPropagation(); if (gSd.end) return; gSd.sel = gSd.sel === i ? -1 : i; pvTv(); };
   g.append(x); });
  b.append(g);
  if (!gSd.end){ const pad = stgEl('div', 'gm-row sd-pad' + (n === 9 ? ' n9' : ''));
   for (let k = 1; k <= n; k++) pad.append(gmBtn(String(k), 'btn', () => { if (gSd.sel < 0 || gSd.end || gSd.fix.includes(gSd.sel)) return; gSd.g[gSd.sel] = k;
    if (gSd.g.every(v => v) && !sdBad().size){ gSd.end = Date.now(); gSd.sel = -1; gSd.best = gmBest('sdk' + gSd.lv, gSd.end - gSd.t0); } pvTv(); }));
   pad.append(gmBtn('⌫', 'btn', () => { if (gSd.sel >= 0 && !gSd.end && !gSd.fix.includes(gSd.sel)){ gSd.g[gSd.sel] = 0; pvTv(); } }));
   b.append(pad); }
  else { const r = stgEl('div', 'gm-row'); r.append(gmBtn('새 판 ›', 'btn primary', () => { sdNew(gSd.lv); pvTv(); })); b.append(r); }
  const bt = gmSt.best && gmSt.best['sdk' + gSd.lv];
  gmSub(gSd.end ? '🎉 ' + gmSec(gSd.end - gSd.t0) + (gSd.best ? ' · 최고!' : '') : (bt ? '최고 ' + gmSec(bt) : ''));
 }

 /* 지뢰찾기: 누르면 열기 · 꾹 누르거나(PC는 오른쪽 클릭) 🚩 모드에서 누르면 깃발 · 첫 칸은 항상 안전 */
 const MN_LV = [{n: '초급', d: '8×8 · 💣10', w: 8, m: 10}, {n: '중급', d: '9×9 · 💣15', w: 9, m: 15}, {n: '고급', d: '10×10 · 💣22', w: 10, m: 22}];
 let gMn = null;
 function mnNew(lv){ const L = MN_LV[lv] || MN_LV[0]; gMn = {lv, w: L.w, m: L.m, mine: null, open: new Array(L.w * L.w).fill(0), flag: new Array(L.w * L.w).fill(0), flagMode: false, t0: 0, end: 0, lose: -1}; }
 const mnNb = (i, w) => { const r = Math.floor(i / w), c = i % w, o = []; for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) if ((y !== r || x !== c) && y >= 0 && x >= 0 && y < w && x < w) o.push(y * w + x); return o; };
 function mnOpen(i){
  const G = gMn, w = G.w;
  if (!G.mine){ const safe = new Set([i].concat(mnNb(i, w))); G.mine = new Array(w * w).fill(0); stgShuf(Array.from({length: w * w}, (_, k) => k).filter(k => !safe.has(k))).slice(0, G.m).forEach(k => { G.mine[k] = 1; }); G.t0 = Date.now(); }
  if (G.open[i] || G.flag[i]) return;
  if (G.mine[i]){ G.end = Date.now(); G.lose = i; return; }
  const st = [i];
  while (st.length){ const k = st.pop(); if (G.open[k] || G.flag[k]) continue; G.open[k] = 1; if (!mnNb(k, w).some(j => G.mine[j])) mnNb(k, w).forEach(j => { if (!G.open[j] && !G.mine[j]) st.push(j); }); }
  if (G.open.filter(Boolean).length === w * w - G.m){ G.end = Date.now(); G.best = gmBest('mine' + G.lv, G.end - G.t0); }
 }
 function mnChord(i){   /* 열린 숫자 칸을 누르면 깃발 수가 맞을 때 주변을 한꺼번에 연다 */
  const G = gMn, nb = mnNb(i, G.w), num = nb.filter(j => G.mine[j]).length;
  if (num && nb.filter(j => G.flag[j]).length === num) nb.forEach(j => { if (!G.end && !G.open[j] && !G.flag[j]) mnOpen(j); });
 }
 function gmMine(b){
  if (!gMn) mnNew(gmSt.mnl | 0);
  const G = gMn, w = G.w, g = stgEl('div', 'gm-grid mn'); g.style.gridTemplateColumns = 'repeat(' + w + ',1fr)';
  if (gmLv(b, MN_LV, G.lv, i => { gmSt.mnl = i; gmSave(); mnNew(i); }, () => mnNew(G.lv))){ gmSub(''); return; }
  const lost = G.end && G.lose >= 0;
  for (let i = 0; i < w * w; i++){
   const o = G.open[i], num = G.mine && o ? mnNb(i, w).filter(j => G.mine[j]).length : 0, isM = G.mine && G.mine[i];
   const x = stgEl('button', 'mn-cell' + (o ? ' o' : '') + (i === G.lose ? ' boom' : '') + (num ? ' n' + num : ''), o ? (num || '') : G.flag[i] ? (lost && !isM ? '❌' : '🚩') : lost && isM ? '💣' : ''); x.type = 'button';
   let lp = 0, longed = false;
   const flag = () => { if (G.end || o) return; G.flag[i] = G.flag[i] ? 0 : 1; if (navigator.vibrate) try { navigator.vibrate(25); } catch(e) {} pvTv(); };
   x.addEventListener('touchstart', () => { longed = false; clearTimeout(lp); lp = setTimeout(() => { longed = true; flag(); }, 420); }, {passive: true});
   ['touchend', 'touchmove', 'touchcancel'].forEach(ev => x.addEventListener(ev, () => clearTimeout(lp), {passive: true}));
   x.addEventListener('contextmenu', e => { e.preventDefault(); if (!longed) flag(); });
   x.onclick = e => { e.stopPropagation(); if (longed){ longed = false; return; } if (G.end) return;
    if (o){ mnChord(i); pvTv(); return; }
    if (G.flagMode){ flag(); return; } if (G.flag[i]) return; mnOpen(i); pvTv(); };
   g.append(x); }
  b.append(g);
  const left = G.m - G.flag.filter(Boolean).length, bt = gmSt.best && gmSt.best['mine' + G.lv], row = stgEl('div', 'gm-row mn-row');
  if (G.end) row.append(gmBtn('새 판 ›', 'btn primary', () => { mnNew(G.lv); pvTv(); }));
  else row.append(gmBtn('⛏ 열기', 'btn' + (G.flagMode ? '' : ' on'), () => { G.flagMode = false; pvTv(); }), gmBtn('🚩 깃발', 'btn' + (G.flagMode ? ' on' : ''), () => { G.flagMode = true; pvTv(); }));
  b.append(row);
  gmSub(G.end ? (lost ? '💥 펑!' : '🎉 ' + gmSec(G.end - G.t0) + (G.best ? ' · 최고!' : '')) : '💣 ' + left + (bt ? ' · 최고 ' + gmSec(bt) : ''));
 }

 /* 호흡 1분: 4초 들이쉬고 · 4초 멈추고 · 6초 내쉬기 × 4번 */
 let gBz = {on: false, t0: 0, tm: 0, done: false};
 const BZ = [['들이쉬어요', 4000, 1], ['잠깐 멈춰요', 4000, 1], ['천천히 내쉬어요', 6000, 0.45]], BZ_CYC = 14000, BZ_N = 4;
 function bzStop(){ clearInterval(gBz.tm); gBz.tm = 0; gBz.on = false; }
 function gmBrth(b){
  const w = stgEl('div', 'bz-wrap'), o = stgEl('div', 'bz-orb'), lab = stgEl('div', 'bz-lab'), cnt = stgEl('div', 'bz-cnt');
  w.append(o, lab, cnt); b.append(w);
  const row = stgEl('div', 'gm-row');
  if (!gBz.on){ lab.textContent = gBz.done ? '😌 잘했어요' : '편하게 앉아요'; cnt.textContent = gBz.done ? '1분 호흡 끝' : '링을 따라 숨 쉬어요 · 1분'; o.style.transform = 'scale(.45)';
   row.append(gmBtn(gBz.done ? '한 번 더' : '시작', 'btn primary', () => { gBz = {on: true, t0: Date.now(), tm: 0, done: false, ph: -1}; pvTv(); })); b.append(row); gmSub(''); return; }
  row.append(gmBtn('그만', 'btn', () => { bzStop(); pvTv(); })); b.append(row);
  const tick = () => {
   if (!o.isConnected || STG[stgI] !== 'tv' || gmCur().k !== 'brth'){ bzStop(); return; }
   stgLast = Date.now();
   const t = Date.now() - gBz.t0; if (t >= BZ_CYC * BZ_N){ bzStop(); gBz.done = true; pvTv(); return; }
   let u = t % BZ_CYC, ph = 0; while (u >= BZ[ph][1]){ u -= BZ[ph][1]; ph++; }
   const key = Math.floor(t / BZ_CYC) * 3 + ph;
   if (gBz.ph !== key){ gBz.ph = key; o.style.transition = 'transform ' + BZ[ph][1] + 'ms ease-in-out'; o.style.transform = 'scale(' + BZ[ph][2] + ')'; lab.textContent = BZ[ph][0]; }
   cnt.textContent = Math.ceil((BZ[ph][1] - u) / 1000) + '';
   gmSub((Math.floor(t / BZ_CYC) + 1) + ' / ' + BZ_N + '번');
  };
  o.style.transition = 'none'; o.style.transform = 'scale(.45)'; gBz.ph = -1; void o.offsetWidth;
  clearInterval(gBz.tm); gBz.tm = setInterval(tick, 200); tick();
 }

 /* 상식 퀴즈: 앱 안의 문제 · 한 번 나온 문제는 다른 문제를 다 볼 때까지 다시 안 나옴 */
 const TV_KEY = 'orbital_trivia_v1';
 let tvSt = (() => { try { const o = JSON.parse(localStorage.getItem(TV_KEY) || 'null'); return o && typeof o === 'object' ? o : {}; } catch(e) { return {}; } })(), tvCur = null;
 const tvSave = () => { try { localStorage.setItem(TV_KEY, JSON.stringify(tvSt)); } catch(e) {} };
 function tvNext(){
  if (!Array.isArray(tvSt.o) || tvSt.o.length !== TRIVIA.length || !(tvSt.i < tvSt.o.length)){ tvSt.o = stgShuf(TRIVIA.map((_, i) => i)); tvSt.i = 0; }
  const p = TRIVIA[tvSt.o[tvSt.i++]].split('|'); tvSave();
  const c = stgShuf(p.slice(2)); tvCur = {cat: p[0], q: p[1], c, a: c.indexOf(p[2]), pick: -1};
 }
 function gmTv(b){
  if (tvSt.d !== revToday()){ tvSt.d = revToday(); tvSt.ok = 0; tvSt.n = 0; tvSave(); }
  if (!tvCur) tvNext();
  gmSub(tvSt.n ? '오늘 ' + tvSt.ok + ' / ' + tvSt.n + ' 맞음' : '');
  const card = stgEl('div', 'stg-card'), done = tvCur.pick >= 0;
  card.append(stgEl('div', 'stg-cat', tvCur.cat), stgEl('div', 'stg-q', tvCur.q));
  const g = stgEl('div', 'stg-ch');
  tvCur.c.forEach((x, i) => { const bt = stgEl('button', '', (i + 1) + '. ' + x); bt.type = 'button';
   if (done){ if (i === tvCur.a) bt.classList.add('ok'); else if (i === tvCur.pick) bt.classList.add('no'); }
   bt.onclick = e => { if (tvCur.pick >= 0) return; e.stopPropagation(); tvCur.pick = i; tvSt.n = (tvSt.n || 0) + 1; if (i === tvCur.a) tvSt.ok = (tvSt.ok || 0) + 1; tvSave(); pvTv(); };
   g.append(bt); });
  card.append(g);
  if (done){ card.classList.add('tap'); card.append(stgEl('div', 'stg-tip big', tvCur.pick === tvCur.a ? '⭕ 정답이에요' : '❌ 정답은 ' + (tvCur.a + 1) + '번'));
   card.onclick = () => { tvNext(); pvTv(); }; }
  card.classList.add('fill'); b.append(card);
  if (done) stgBar(b, gmBtn('다음 문제 ›', 'btn primary zh-next', () => { tvNext(); pvTv(); }));
 }

 /* ④ 틀린 문제: 퀴즈에서 틀려 기록에 저장된 📝 문제를 무작위로 · 누르면 정답, 한 번 더 누르면 다음 문제 */
 let wrL = [], wrI = 0, wrShown = false;
 const isWrongRec = r => !!r && typeof r.q === 'string' && r.q.startsWith('📝 ');
 function pvWr(){
  const el = $('pvWr'); el.innerHTML = '';
  const all = recs.filter(isWrongRec); let r = null;
  for (let guard = 0; guard < 2 * all.length + 2; guard++){
   if (wrI >= wrL.length){ wrL = stgShuf(all.map(x => x.id)); wrI = 0; if (!wrL.length) break; }
   r = recs.find(x => x.id === wrL[wrI]); if (isWrongRec(r)) break; r = null; wrI++;
  }
  stgHead(el, '📝 틀린 문제', r ? (wrI + 1) + ' / ' + wrL.length : '');
  const b = stgBody(el);
  if (!r){ const d = stgEl('div', 'rev-done'); d.innerHTML = '✓ 아직 틀린 문제가 없어요<br>문제를 풀다 틀리면 여기에 나와요'; b.append(d); return; }
  const txt = stripTags(r.a || ''), m = txt.search(/(^|\n)정답:/), pre = m >= 0 ? txt.slice(0, m).replace(/^\(.*그림.*\)\s*$/gm, '').trim() : '', ans = m >= 0 ? txt.slice(m).trim() : txt;
  const card = stgEl('div', 'stg-card tap');
  if (r.cat && (r.cat.p || r.cat.s)) card.append(stgEl('div', 'stg-cat', [r.cat.p, r.cat.s].filter(Boolean).join(' › ')));
  const qq = stgEl('div', 'stg-q', stripTags(r.q.replace(/^📝\s*/, ''))); renderMath(qq); card.append(qq);
  if (r.im) card.append(imgEl(r.im));
  if (pre){ const c = stgEl('div', 'stg-chs', pre); renderMath(c); card.append(c); }
  if (wrShown){ const aa = stgEl('div', 'stg-a md'); renderMd(aa, ans || '(정답 없음)'); card.append(aa); }
  const step = () => { if (!wrShown) wrShown = true; else { wrShown = false; wrI++; } pvWr(); };
  card.classList.add('fill'); card.onclick = e => { if (e.target.closest('a')) return; step(); };
  b.append(card);
  stgBar(b, gmBtn(wrShown ? '다음 문제 ›' : '정답 보기 👀', 'btn primary zh-next', step));
 }

 /* ⑤ 음악: 받아 둔 음악 파일을 이 기기에 저장(IndexedDB)해 듣기 · 다른 화면·앱으로 가도 계속 재생 */
 const MU_DB = 'orbital_music', MU_K = 'orbital_music_v1';
 let muDb = null, muList = [], muReady = false, muDel = '', muUrl = '';
 let muSt = (() => { try { const o = JSON.parse(localStorage.getItem(MU_K) || 'null'); return o && typeof o === 'object' ? o : {}; } catch(e) { return {}; } })();
 const muSave = () => { try { localStorage.setItem(MU_K, JSON.stringify({rep: muSt.rep || 'all', shuf: !!muSt.shuf, cur: muSt.cur || ''})); } catch(e) {} };
 const muAu = () => $('muAudio');
 function muOpen(){
  if (muDb) return Promise.resolve(muDb);
  return new Promise((res, rej) => { const rq = indexedDB.open(MU_DB, 1);
   rq.onupgradeneeded = () => { const d = rq.result; if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', {keyPath: 'id'}); if (!d.objectStoreNames.contains('blob')) d.createObjectStore('blob', {keyPath: 'id'}); };
   rq.onsuccess = () => { muDb = rq.result; res(muDb); }; rq.onerror = () => rej(rq.error); });
 }
 const muTx = (stores, mode, fn) => muOpen().then(d => new Promise((res, rej) => { const t = d.transaction(stores, mode); let out; t.oncomplete = () => res(out); t.onerror = t.onabort = () => rej(t.error); out = fn(t); }));
 function muLoad(){
  return muTx(['meta'], 'readonly', t => { const rq = t.objectStore('meta').getAll(); rq.onsuccess = () => { muList = (rq.result || []).sort((a, b) => a.added - b.added || (a.name < b.name ? -1 : 1)); }; })
   .then(() => { muReady = true; }).catch(e => { muReady = true; console.error(e); });
 }
 const muName = f => String(f.name || '음악').replace(/\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|webm|mp4|m4v|3gp|mov)$/i, '');
 const muMB = n => (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + 'MB';
 const muTime = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
 async function muAdd(files){
  const fs = Array.from(files || []).filter(f => /^(audio|video)\//.test(f.type) || /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|mp4|m4v|webm|3gp|mov)$/i.test(f.name)); if (!fs.length){ toast('음악·동영상 파일이 없어요'); return; }
  let n = 0, fail = 0;
  for (const f of fs){
   if (muList.some(m => m.name === muName(f) && m.size === f.size)) continue;
   const id = uid(), meta = {id, name: muName(f), size: f.size, added: Date.now() + n};
   try { await muTx(['meta', 'blob'], 'readwrite', t => { t.objectStore('blob').put({id, blob: f}); t.objectStore('meta').put(meta); }); muList.push(meta); n++; }
   catch(e) { fail++; console.error(e); }
   if (STG[stgI] === 'mu') { const s = document.querySelector('#pvMu .stg-hd small'); if (s) s.textContent = '넣는 중 ' + (n + fail) + ' / ' + fs.length; }
  }
  toast(fail ? '⚠ ' + n + '곡 넣음 · ' + fail + '곡은 저장 공간이 모자라 못 넣었어요' : '🎵 ' + n + '곡을 넣었어요'); if (STG[stgI] === 'mu') pvMu();
 }
 async function muPlay(id){
  const m = muList.find(x => x.id === id); if (!m) return;
  try {
   const rec = await muTx(['blob'], 'readonly', t => { const rq = t.objectStore('blob').get(id); return new Promise(r => { rq.onsuccess = () => r(rq.result); }); }).then(p => p);
   if (!rec || !rec.blob){ toast('⚠ 이 곡 파일을 찾지 못했어요'); return; }
   if (muUrl) URL.revokeObjectURL(muUrl); muUrl = URL.createObjectURL(rec.blob);
   const a = muAu(); a.src = muUrl; muSt.cur = id; muSave();
   await a.play().catch(e => { toast(e && e.name === 'NotSupportedError' ? '⚠ 이 파일은 소리를 꺼낼 수 없는 형식이에요' : '▶ 다시 한 번 눌러 주세요'); });
   if ('mediaSession' in navigator){ try { navigator.mediaSession.metadata = new MediaMetadata({title: m.name, artist: 'ORBITAL'}); } catch(e) {} }
  } catch(e) { console.error(e); toast('⚠ 재생하지 못했어요'); }
  if (STG[stgI] === 'mu') pvMu();
 }
 function muStep(d, auto){
  if (!muList.length) return; const a = muAu();
  if (auto && muSt.rep === 'one'){ a.currentTime = 0; a.play().catch(() => {}); return; }
  let i = muList.findIndex(x => x.id === muSt.cur);
  if (muSt.shuf && muList.length > 1){ let j; do { j = Math.random() * muList.length | 0; } while (j === i); i = j; }
  else { i += d; if (i >= muList.length){ if (auto && muSt.rep === 'off'){ if (STG[stgI] === 'mu') pvMu(); return; } i = 0; } if (i < 0) i = muList.length - 1; }
  muPlay(muList[i].id);
 }
 function muToggle(){ const a = muAu(); if (!a.src){ const id = muList.some(x => x.id === muSt.cur) ? muSt.cur : (muList[0] || {}).id; if (id) muPlay(id); return; } if (a.paused) a.play().catch(() => {}); else a.pause(); }
 async function muRemove(id){
  try { await muTx(['meta', 'blob'], 'readwrite', t => { t.objectStore('meta').delete(id); t.objectStore('blob').delete(id); }); } catch(e) { console.error(e); }
  muList = muList.filter(x => x.id !== id); muDel = '';
  if (muSt.cur === id){ const a = muAu(); a.pause(); a.removeAttribute('src'); a.load(); if (muUrl){ URL.revokeObjectURL(muUrl); muUrl = ''; } muSt.cur = ''; muSave(); }
  pvMu();
 }
 function muProg(){
  const a = muAu(), sk = $('muSeek'); if (!sk) return;
  if (!sk.dataset.drag){ sk.max = a.duration && isFinite(a.duration) ? a.duration : 0; sk.value = a.currentTime || 0; }
  const t = $('muT'); if (t) t.textContent = muTime(a.currentTime) + ' / ' + muTime(a.duration);
 }
 function pvMu(){
  const el = $('pvMu'); el.innerHTML = ''; const a = muAu();
  const tot = muList.reduce((s, m) => s + (m.size || 0), 0);
  stgHead(el, '🎵 음악', muList.length ? muList.length + '곡 · ' + muMB(tot) : '');
  const b = stgBody(el);
  if (!muReady){ b.append(stgEl('div', 'rev-done', '불러오는 중…')); muLoad().then(() => { if (STG[stgI] === 'mu') pvMu(); }); return; }
  const fi = stgEl('input'); fi.type = 'file'; fi.accept = 'audio/*,video/*,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac,.mp4,.m4v,.webm,.3gp,.mov'; fi.multiple = true; fi.style.display = 'none';
  fi.onchange = () => { const f = Array.from(fi.files || []); fi.value = ''; muAdd(f); };
  const add = gmBtn('＋ 음악 넣기', 'btn' + (muList.length ? '' : ' primary'), () => fi.click());
  if (!muList.length){ const d = stgEl('div', 'rev-done'); d.innerHTML = '🎧 아직 넣은 음악이 없어요<br><small style="color:var(--muted)">받아 둔 mp3·m4a·mp4 파일을 골라 넣으면<br>이 기기에 저장돼서 언제든 들을 수 있어요</small>'; const r = stgEl('div', 'gm-row'); r.append(add, fi); d.append(r); b.append(d); return; }
  const cur = muList.find(x => x.id === muSt.cur), np = stgEl('div', 'mu-now');
  np.append(stgEl('div', 'mu-title', cur ? cur.name : '눌러서 재생해요'));
  const sk = stgEl('input', 'mu-seek'); sk.type = 'range'; sk.id = 'muSeek'; sk.min = 0; sk.step = 0.1; sk.max = 0; sk.value = 0;
  sk.oninput = () => { sk.dataset.drag = '1'; const t = $('muT'); if (t) t.textContent = muTime(+sk.value) + ' / ' + muTime(a.duration); };
  sk.onchange = () => { delete sk.dataset.drag; if (a.src) a.currentTime = +sk.value; };
  np.append(sk, stgEl('div', 'mu-t', '')); np.lastChild.id = 'muT';
  const ctl = stgEl('div', 'mu-ctl'), rep = muSt.rep || 'all';
  ctl.append(gmBtn('🔀', 'mu-b' + (muSt.shuf ? ' on' : ''), () => { muSt.shuf = !muSt.shuf; muSave(); pvMu(); }),
   gmBtn('⏮', 'mu-b', () => { if (a.currentTime > 3){ a.currentTime = 0; } else muStep(-1); }),
   gmBtn(a.src && !a.paused ? '⏸' : '▶', 'mu-b play', muToggle),
   gmBtn('⏭', 'mu-b', () => muStep(1)),
   gmBtn(rep === 'one' ? '🔂' : '🔁', 'mu-b' + (rep !== 'off' ? ' on' : ''), () => { muSt.rep = rep === 'all' ? 'one' : rep === 'one' ? 'off' : 'all'; muSave(); pvMu(); toast(muSt.rep === 'all' ? '🔁 전체 반복' : muSt.rep === 'one' ? '🔂 한 곡 반복' : '반복 안 함'); }));
  np.append(ctl); b.append(np);
  const ls = stgEl('div', 'mu-list');
  muList.forEach(m => { const row = stgEl('div', 'mu-row' + (m.id === muSt.cur ? ' on' : ''));
   const nmv = stgEl('div', 'mu-nm', (m.id === muSt.cur && a.src && !a.paused ? '♪ ' : '') + m.name); nmv.onclick = () => muPlay(m.id);
   const del = gmBtn(muDel === m.id ? '삭제' : '✕', 'mu-x' + (muDel === m.id ? ' sure' : ''), () => { if (muDel === m.id) muRemove(m.id); else { muDel = m.id; pvMu(); } });
   row.append(nmv, stgEl('small', '', muMB(m.size || 0)), del); ls.append(row); });
  b.append(ls);
  const r = stgEl('div', 'gm-row'); r.append(add, fi); b.append(r);
  muProg();
 }
 (function(){
  const a = muAu();
  a.addEventListener('timeupdate', () => { if (STG[stgI] === 'mu') muProg(); });
  a.addEventListener('loadedmetadata', () => { if (STG[stgI] === 'mu') muProg(); });
  ['play', 'pause'].forEach(ev => a.addEventListener(ev, () => { if ('mediaSession' in navigator) try { navigator.mediaSession.playbackState = a.paused ? 'paused' : 'playing'; } catch(e) {} if (STG[stgI] === 'mu') pvMu(); }));
  a.addEventListener('ended', () => muStep(1, true));
  if ('mediaSession' in navigator){ const ms = navigator.mediaSession, set = (k, f) => { try { ms.setActionHandler(k, f); } catch(e) {} };
   set('play', () => a.play().catch(() => {})); set('pause', () => a.pause()); set('nexttrack', () => muStep(1)); set('previoustrack', () => muStep(-1)); }
 })();

 /* 밀기 · 점 누르기 · 3분 지나면 시계로 */
 (function(){
  const st0 = $('clkStage'); let sx = null, blockAt = 0;
  const begin = (x, y) => { sx = {x, y}; stgLast = Date.now(); };
  const end = (x, y) => { if (!sx) return; const dx = x - sx.x, dy = y - sx.y; sx = null;
   if (Math.abs(dx) < 50 || Math.abs(dy) > Math.abs(dx) * 0.6) return; blockAt = Date.now(); stgGo(stgI + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); };
  st0.addEventListener('touchstart', e => { if (e.touches.length !== 1 || e.target.closest('input[type=range]')){ sx = null; return; } begin(e.touches[0].clientX, e.touches[0].clientY); }, {passive: true});
  st0.addEventListener('touchend', e => end(e.changedTouches[0].clientX, e.changedTouches[0].clientY), {passive: true});
  st0.addEventListener('touchcancel', () => { sx = null; }, {passive: true});
  st0.addEventListener('mousedown', e => { if (e.button === 0 && !e.target.closest('input[type=range]')) begin(e.clientX, e.clientY); });
  window.addEventListener('mouseup', e => end(e.clientX, e.clientY));
  st0.addEventListener('click', e => { if (Date.now() - blockAt < 400){ e.stopPropagation(); e.preventDefault(); } }, true);
  ['pointerdown', 'keydown', 'wheel', 'scroll'].forEach(ev => st0.addEventListener(ev, () => { stgLast = Date.now(); }, {passive: true, capture: true}));
  $('stgDots').addEventListener('click', e => { const bt = e.target.closest('button'); if (!bt) return; const j = +bt.dataset.i; if (j !== stgI) stgGo(j, j < stgI ? -1 : 1); });
  const idle = () => { if (stgI && Date.now() - stgLast > STG_IDLE) stgGo(0, -1); };
  setInterval(idle, 10000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') idle(); });
 })();
 /* ---------- 기억 묶음 → AI(Claude, 안 되면 Gemini·Groq)에게 전기기사 4지선다 문제 받기 ---------- */
 function aiAsk(question, prov, extra, opt){
  if (memoMode() && !(opt && opt.memoOk)) return Promise.reject(new Error('메모는 버튼을 직접 누를 때만 AI에 보내요'));
  const u = aiUrl(); if (!u) return Promise.reject(new Error('NOURL'));
  /* v3.152: 시간 제한을 호출마다 정할 수 있게(답변은 짧게, 문제 만들기는 길게) · 시간 초과는 재시도하지 않음(예전엔 70초×3번을 기다린 뒤에야 Groq로 넘어갔음) */
  opt = opt || {}; const ms = opt.timeout || (prov === 'claude' ? 120000 : 70000), outer = opt.signal;
  const once = () => { const ac = typeof AbortController === 'function' ? new AbortController() : null, tm = ac ? setTimeout(() => ac.abort(), ms) : 0; const off = () => ac && ac.abort(); if (outer){ if (outer.aborted) off(); else outer.addEventListener('abort', off); } return fetch(u, {method: 'POST', body: JSON.stringify(Object.assign({action: 'askAI', question, provider: prov}, extra || {})), signal: ac ? ac.signal : undefined}).catch(e => { if (e && e.name === 'AbortError') throw new Error(outer && outer.aborted ? 'CANCEL' : 'TIMEOUT'); throw e; }).finally(() => { clearTimeout(tm); if (outer) outer.removeEventListener('abort', off); }); };
  const once0 = () => once().catch(e => { if (e && e.name === 'TypeError' && /fetch|network|load failed/i.test(String(e.message))) throw new Error(navigator.onLine === false ? '인터넷이 끊겨 있어요 · 연결되면 다시 해 주세요' : '서버에 닿지 못했어요 · 인터넷 연결을 확인해 주세요'); throw e; }).then(r => r.text())   /* v3.211: 「Failed to fetch」 대신 한국어 */.then(t => { let o = null; try { o = JSON.parse(t); } catch(e) {} if (!o) throw new Error('서버 응답을 읽지 못했어요: ' + t.replace(/\s+/g, ' ').slice(0, 90)); const a = typeof o.answer === 'string' ? o.answer.trim() : ''; if (!a) throw new Error(o.err || 'AI가 답을 주지 않았어요'); return {answer: a, model: o.model || prov, prov: o.prov || prov, fbErr: o.fallbackErr || '', sources: Array.isArray(o.sources) ? o.sources : [], searched: !!o.searched, searchErr: o.searchErr || ''}; });
  let tries = 0; const go = () => once0().catch(e => { if (/서버 응답|답을 주지|한도|quota|429|TIMEOUT|CANCEL/i.test(String(e.message))) throw e; tries++; if (tries < (opt.tries || 3)) return new Promise(r => setTimeout(r, 1500 * tries)).then(go); throw e; });
  return go();
 }
 /* v3.152: 빠른 답 받기 — 먼저 고른 AI(보통 Gemini)에게 묻고, HEDGE_MS 안에 답이 없으면 다른 AI(Groq)에게도 같이 물어 먼저 온 답을 씀.
    먼저 고른 AI가 바로 실패하면 기다리지 않고 곧장 다른 AI로. 이긴 쪽이 정해지면 남은 요청은 끊음. */
 const HEDGE_MS = 7000, ANSWER_MS = 35000, SEARCH_MS = 50000, CLAUDE_HEDGE_MS = 20000, CLAUDE_MS = 60000;   /* v3.187: Claude가 먼저 답함 · 길게 쓰므로 20초 기다린 뒤에야 Groq도 부름 */
 /* v3.155: 최신 정보가 필요한 질문이면 구글 검색(Gemini 그라운딩)으로 답하게 — 전기기사 질문은 그대로 빠르게 */
 const needSearch = q => /최신|최근|요즘|현재|지금|올해|작년|내년|오늘|어제|이번 ?(주|달)|뉴스|소식|발표|출시|근황|20[2-3]\d|증명(되|됐|이 ?되)|해결(되|됐)|누가 이겼|우승|선거|대통령|가격|시세|환율|주가|순위|몇 위|검색해|찾아 ?봐/.test(String(q || ''));
 /* v3.156: 검색을 했는지 답변 아래에 늘 표시 — 🌐 검색함(출처) / ⚠ 검색 못 함(이유) */
 /* v3.174: 출처 주소를 짧게 — %EC%95… 같은 인코딩을 한글로 풀고, 그래도 길면 ?·# 뒤를 뺌(링크는 그대로 열림) */
 function shortUrl(u){ let x = String(u || '').trim(); try { x = decodeURI(x); } catch(e) {} x = x.replace(/\s/g, '%20');
  if (x.length > 110) x = x.replace(/[?#].*$/, ''); return x; }
 const shortSrcLines = t => String(t || '').replace(/^(\s*🔗[^\n]*?\|\s*)(https?:\/\/\S+)\s*$/gm, (m, a, u) => a + shortUrl(u));
 const srcText = (r, asked) => { r = r || {}; const ss = r.sources || [];
  if (r.searched) return '\n\n🌐 인터넷 검색으로 확인한 답이에요 · ' + String(r.model || '') + ' (' + new Date().toLocaleDateString('ko-KR') + ')' + (ss.length ? '\n출처:\n' + ss.slice(0, 5).map(x => '🔗 ' + String(x.title || '출처').replace(/[|\n]/g, ' ').slice(0, 80) + ' | ' + shortUrl(x.uri)).join('\n') : '');
  if (asked) return '\n\n⚠ 구글 검색을 하지 못해 검색 없이 쓴 답이에요 · ' + (r.searchErr ? String(r.searchErr).slice(0, 400) : r.prov === 'groq' ? 'Claude·Gemini가 실패해서 Groq가 답함' : '구글 스크립트가 아직 v3.42 이전 버전이에요 → [배포 관리]에서 새 버전으로 배포했는지 확인해 주세요');
  return ''; };
 function aiRace(pr, first, extra, memoOk){
  const other = first === 'groq' ? 'gemini' : 'groq', ac = typeof AbortController === 'function' ? new AbortController() : null;
  return new Promise((res, rej) => {
   let done = false, started2 = false, fails = 0, lastErr = null, hedge = 0;
   const win = r => { if (done) return; done = true; clearTimeout(hedge); if (ac) ac.abort(); res(r); };
   const lose = e => { if (done) return; if (e && e.message === 'NOURL'){ done = true; clearTimeout(hedge); return rej(e); } lastErr = e; fails++; if (!started2) start2(); else if (fails >= 2){ done = true; rej(lastErr); } };
   const srch = !!(extra && extra.search), cl = first === 'claude', opt = {timeout: srch ? SEARCH_MS + (cl ? 20000 : 0) : cl ? CLAUDE_MS : ANSWER_MS, tries: srch ? 1 : 2, signal: ac ? ac.signal : undefined, memoOk: !!memoOk};
   const start2 = () => { if (started2) return; started2 = true; clearTimeout(hedge); aiAsk(pr, other, extra, opt).then(win, lose); };
   aiAsk(pr, first, extra, opt).then(win, lose);
   if (!srch) hedge = setTimeout(start2, cl ? CLAUDE_HEDGE_MS : HEDGE_MS);   /* 검색 답변은 Gemini만 할 수 있어 기다림 · 실패하면 그때 Groq */
  });
 }
 /* v3.147: 질문에 AI 답을 받는 길을 하나로 — 바로질문(🤖 AI 답변)과 같은 지시문(전기기사 맞춤·답변 형식·수식 규칙) · 빠른 답(생각 low) · Gemini 안 되면 Groq */
 const AI_TAIL = '\n\n(🤖 AI 답변 · 틀릴 수 있으니 확인하세요)';
 /* v3.189: 답변 끝에 누가 답했는지 한 줄 — Claude가 실패해서 다른 AI가 답했으면 그 이유도 */
 const PROV_NAME = {claude: 'Claude', gemini: 'Gemini', groq: 'Groq'};
 const whoLine = r => { r = r || {}; const n = PROV_NAME[r.prov] || r.prov || 'AI', m = String(r.model || '').split(' + ')[0];
  return '\n\n🤖 답한 AI: ' + n + (m && m !== r.prov ? ' (' + m + ')' : '') + (r.fbErr && r.prov !== 'claude' ? '\n⚠ Claude가 답하지 못해 ' + n + '가 대신 답했어요 · ' + String(r.fbErr).slice(0, 200) : ''); };
 function aiAnswer(q, ctx, force, memoOk){
  const pr = EXAM_RULE + String(q || '').slice(0, 2000) + (ctx ? '\n\n[참고 · 보던 내용] ' + String(ctx).slice(0, 600) : '') + FLOW_RULE + MATH_RULE + MEDIA_RULE, ex = {thinking: 'low', search: !!force || needSearch(q), sq: String(q || '').slice(0, 300)};
  return aiRace(pr, 'claude', ex, memoOk)
   .then(r => ({answer: (String(r.answer || '').trim().slice(0, 7000) + srcText(r, ex.search) + whoLine(r) + AI_TAIL).slice(0, 8000), model: r.model, prov: r.prov}));
 }
 const aiErr = e => e && e.message === 'NOURL' ? '⚙ 설정 → ☁️ 구글에 백업 URL을 먼저 저장해 주세요' : '⚠ AI 답을 받지 못했어요 · ' + String(e && e.message || e).slice(0, 60);
 /* loose(v3.208, 레벨 탭 평가용): 답이 중간에 잘렸어도 온전한 문제만 건지고, 정답 내용·해설 숫자가 글자 그대로 안 맞아도 정답 번호가 있으면 살린다 */
 function quizObjs(t){ const out = []; let d = 0, st = -1, inS = false, esc = false; for (let i = 0; i < t.length; i++){ const ch = t[i]; if (inS){ if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inS = false; continue; } if (ch === '"') inS = true; else if (ch === '{'){ if (!d) st = i; d++; } else if (ch === '}' && d){ d--; if (!d && st >= 0){ const v0 = t.slice(st, i + 1).replace(/[\u0000-\u001f]+/g, ' '); for (const v of [v0, v0.replace(/\\(?!["\\\/bfnrtu])/g, '\\\\')]){ try { out.push(JSON.parse(v)); break; } catch(e) {} } st = -1; } } } return out; }
 /* v3.248: AI가 내는 법규·설비 문제는 현행 KEC 조항 근거가 있어야만 쓴다 */
 const KEC_RULE = '\n\n[법규·설비(KEC) 문제 규칙 — 반드시 지키세요]\n- 전기설비기술기준·이격거리·지표상 높이·접지·전선로 시설처럼 규정 값을 묻는 문제는 현행 한국전기설비규정(KEC, 2021년 시행과 그 뒤 개정)의 값만 씁니다. 옛 판단기준 값은 쓰지 않습니다.\n- 이런 문제의 풀이(e)는 반드시 「근거: KEC 333.32」처럼 KEC 조항 번호로 시작합니다.\n- 규정에 없는 계산식(예: 이격거리 = 0.5 × 선간전압)을 지어내지 않습니다. 규정 표에 적힌 값 그대로 씁니다.\n- 조항 번호나 값이 확실하지 않으면 그 문제는 내지 말고, 같은 주제의 이론·계산 문제로 바꿉니다.';
 const kecNeed = q => /KEC|기술\s*기준|판단\s*기준|전기설비\s*규정|이격\s*거리|지표상\s*높이|시설하여야|규정에\s*(따라|의한|따른|의하면)/.test(String(q || ''));
 const kecCite = e => /KEC\s*\d{3}(\.\d+)*/.test(String(e || ''));
 function parseQuiz(text, loose){
  let t = String(text || '').replace(/```(?:json)?/gi, ''); const a = t.indexOf('['), z = t.lastIndexOf(']'); if (!loose && (a < 0 || z <= a)) return [];
  if (a >= 0 && z > a) t = t.slice(a, z + 1); let arr = null;
  for (const v0 of [t, t.replace(/[\u0000-\u001f]+/g, ' '), t.replace(/[\u0000-\u001f]+/g, ' ').replace(/,\s*([}\]])/g, '$1')]){ let ok0 = false; for (const v of [v0, v0.replace(/\\(?!["\\\/bfnrtu])/g, '\\\\')]){ try { arr = JSON.parse(v); ok0 = true; break; } catch(e) {} } if (ok0) break; }
  if (!Array.isArray(arr) && loose){ const os = quizObjs(String(text || '')); if (os.length) arr = os; }
  if (!Array.isArray(arr)) return []; arr = fixAll(arr);
  const nz = x => String(x == null ? '' : x).toLowerCase().replace(/[\s,]+/g, '').replace(/^(?:[①②③④⑤]|[\(\[]?[1-5](?:[\)\]]|\.(?!\d)))/, ''), nums = x => String(x).replace(/,/g, '').match(/\d+(?:\.\d+)?/g) || [];
  return arr.map(o => { if (!o || typeof o !== 'object') return null;
   const c0 = (o.c || o.choices || []).map(x => String(x).replace(/^\s*(?:[①②③④⑤]\s*|\(?[1-5][\.\)]\s+)/, '').trim()).filter(Boolean), c = c0.filter((x, i) => c0.findIndex(y => nz(y) === nz(x)) === i);
   if (c.length < 4) return null;   /* 보기가 4개 미만이거나 겹치면 버림 */
   const q = String(o.q || o.question || '').trim(), e = String(o.e || o.explain || o.explanation || '').trim(); let an = parseInt(o.a != null ? o.a : o.answer, 10);
   const t = nz(o.t != null ? o.t : o.ans);
   if (t){   /* 정답 보기 '내용'이 실제 보기에 있어야 하고, 번호와 어긋나면 내용을 믿음 */
    const hit = c.map((x, i) => nz(x) === t ? i : -1).filter(i => i >= 0); if (hit.length !== 1){ if (!loose) return null; } else an = hit[0] + 1;
    const tn = hit.length === 1 ? nums(c[an - 1]) : [], en = new Set(nums(e)); if (!loose && tn.length && e && !tn.every(n => en.has(n))) return null;   /* 해설의 계산 결과와 정답 보기가 다르면 버림 */
   }
   if (!q || !(an >= 1 && an <= c.length)) return null;
   if (/(선택지|보기)[에엔가는중]*\s*[^.。\n]{0,15}(없|존재하지)|가장\s*가까운|근사(한|값인)\s*보기/.test(String(e || ''))) return null;
   if (kecNeed(q) && !kecCite(e)) return null;   /* v3.248: 법규·설비 문제는 풀이에 KEC 조항 번호가 있어야 씀(지어낸 공식 막기) */   /* v3.241: 「정답이 보기에 없어 가장 가까운 것」처럼 잘못 만든 문제는 버림 */
   return {q, c, a: an, e, y: String(o.y || o.year || '').trim().slice(0, 20)}; }).filter(Boolean); }
 /* ---------- 오늘의 전기기사 필기 문제: 내 기억이 쌓인 챕터의 기출문제를 하루 한 세트 ---------- */
 const DQ_KEY = 'orbital_dailyquiz_v1', DQ_NK = 'orbital_dailyquiz_n', DQ_VER = 3, dqKey = c => c.p + '\u0001' + c.s;
 const dqN = () => { try { const n = parseInt(localStorage.getItem(DQ_NK), 10); return [3, 5, 10].includes(n) ? n : 5; } catch(e) { return 5; } };
 const DQ_SK = 'orbital_dailyquiz_subj';
 const dqSubjects = () => { const a = []; dqChapters().forEach(c => { if (!a.includes(c.p)) a.push(c.p); }); return a; };
 const dqSubj = () => { try { const v = JSON.parse(localStorage.getItem(DQ_SK) || '[]'); const all = dqSubjects(); return Array.isArray(v) ? v.filter(x => all.includes(x)) : []; } catch(e) { return []; } };   /* 비어 있으면 전체 */
 const dqChN = () => Math.min(3, dqN()), dqPer = () => Math.ceil(dqN() / dqChN()) + 1;   /* 챕터 수와 챕터당 요청 문제 수(걸러질 것 대비 +1) */
 let dq = (() => { try { const o = JSON.parse(localStorage.getItem(DQ_KEY) || 'null'); return o && typeof o === 'object' ? o : {}; } catch(e) { return {}; } })();
 const dqSave = () => { try { localStorage.setItem(DQ_KEY, JSON.stringify(dq)); } catch(e) {} };
 const dqToday = () => dq.v === DQ_VER && dq.day === revToday() && Array.isArray(dq.qs) && dq.qs.length ? dq : null;
 /* 다음 세트 미리 불러오기: 문제를 다 풀면 뒤에서 미리 받아 두고, 과목·문제 수를 바꾸거나 '문제 풀기'를 눌렀을 때 아직 없으면 창을 띄우지 않고 받은 뒤 알려 준다 */
 const DQN_KEY = 'orbital_dailyquiz_next_v1', dqPre = {busy: false, gen: 0, notify: false, err: '', sig: ''}; let dqHook = null, dqDeb = 0;
 const DQ_SRC = 'orbital_dailyquiz_src';
 const dqSrc = () => { try { const v = localStorage.getItem(DQ_SRC); return v === 'ai' || v === 'only' ? v : 'real'; } catch(e) { return 'real'; } };
 let BANK = [], bankReady = false, bankWhere = ''; const IMGSET = new Set();   /* BANK: 문제 글자(메모리 복사본) · IMGSET: 이 기기에 그림이 있는 문제 id */
 const dqBank = () => BANK;
 /* v3.215: 원본 그림이 잘린 기출(보기 ①②가 빠짐) — 2,900문제 그림을 검사해 찾은 것. 풀 수 없으니 내지 않는다. */
 const DQ_BADIMG = new Set(['2017년 8월 26일 85번']);
 const dqUsable = b => !!b && !b.bad && !b.old && Array.isArray(b.c) && b.c.length >= 4 && (!b.im || (IMGSET.has(b.id) && !DQ_BADIMG.has(String(b.y || '').trim())));
 function dqDropMissing(){   /* 오늘 세트에서 '아직 안 푼' 그림 문제 중 이 기기에 그림이 없는 것을 뺀다 */
  if (!dq || !Array.isArray(dq.qs) || !Array.isArray(dq.picks)) return 0; let n = 0;
  for (let i = dq.qs.length - 1; i >= 0; i--){ const q = dq.qs[i]; if (q && q.im && q.bid && !IMGSET.has(q.bid) && (dq.picks[i] === null || dq.picks[i] === undefined)){ dq.qs.splice(i, 1); dq.picks.splice(i, 1); n++; } }
  if (n) dqSave(); return n; }
 const DQ_KD = 'orbital_dailyquiz_kind';
 const dqKind = () => { try { const v = localStorage.getItem(DQ_KD); return v === '전기기사' || v === '산업기사' ? v : ''; } catch(e) { return ''; } };
 const dqSig = () => dqN() + '|' + dqSrc() + '|' + dqKind() + '|' + dqBank().length + '/' + IMGSET.size + '|' + scSig() + '|' + dqSubj().slice().sort().join(',');
 function shuf(a){ a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
 const texFix = x => typeof x === 'string' ? x.replace(/\u000c/g, '\\f').replace(/\u0008/g, '\\b').replace(/\t(?=[a-zA-Z])/g, '\\t').replace(/\r(?=ight)/g, '\\r').replace(/\n(?=(?:abla|eq|u)(?![a-zA-Z]))/g, '\\n') : x;
 const fixAll = v => typeof v === 'string' ? texFix(v) : Array.isArray(v) ? v.map(fixAll) : (v && typeof v === 'object') ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fixAll(x)])) : v;
 function dqBankPick(k){
  const bank = dqBank(), sel = dqSubj(), used = new Set(load(K.bused, []) || []);
  const rc = x => /회로|제어/.test(x), subOk = b => !sel.length || (b.p ? sel.includes(b.p) : (b.sp && rc(b.sp)) ? sel.some(rc) : !b.sp);
  const kd = dqKind(), wide = sel.length && !sel.some(sbOpen), ok0 = bank.filter(b => dqUsable(b) && (!kd || b.k === kd) && subOk(b)), ok = wide ? ok0 : ok0.filter(scBank);   /* v3.329: 책에서 지나온 범위만. 안 간 과목을 일부러 골랐으면 그대로 */
  const order = shuf(ok.filter(b => !used.has(b.id))).concat(shuf(ok.filter(b => used.has(b.id)))), seenQ = new Set(), pick = [];
  for (const b of order){ const key = b.im ? b.id : nz0(b.q); if (seenQ.has(key)) continue; seenQ.add(key); pick.push(b); if (pick.length >= k) break; }
  return pick.map(b => ({q: b.q, c: b.c.slice(), a: b.a, e: b.e || '', y: (b.y || '') + (b.kv ? ' · KEC판' : ''), real: true, im: !!b.im, kd: b.k || '', bid: b.id, ch: {p: b.p || '', s: b.s || ''}}));
 }
 const dqNextGet = () => { try { if (!bankReady) return null; const o = JSON.parse(localStorage.getItem(DQN_KEY) || 'null'); return o && o.v === DQ_VER && o.sig === dqSig() && Array.isArray(o.qs) && o.qs.length && !o.qs.some(x => x && x.im && !IMGSET.has(x.bid)) ? o : null; } catch(e) { return null; } };
 const dqNextClear = () => { try { localStorage.removeItem(DQN_KEY); } catch(e) {} };
 const dqBusy = () => dqPre.busy && dqPre.sig === dqSig();
 function dqAfter(){ try { paintDaily(); if (dqHook) dqHook(); } catch(e) {} }
 function dqBuild(){
  const NQ = dqN(), real = dqSrc() !== 'ai' ? dqBankPick(NQ) : [], need = NQ - real.length;
  const done = (ai, model) => { const qs = shuf(real.concat(ai)), chs = []; qs.forEach(x => { const c = x.ch || {}, p = c.p || '', sb = c.s || ''; if (!chs.some(y => y.p === p && y.s === sb)) chs.push({p, s: sb}); }); return {chs, qs, model: model || (real.length ? '실제 기출' : '')}; };
  if (dqSrc() === 'only'){ if (!real.length){ const bk = dqBank(); return Promise.reject(new Error(!bk.length ? 'NOBANK' : bk.some(b => b && b.im && !IMGSET.has(b.id)) ? 'NOIMG' : 'NOMATCH')); } return Promise.resolve(done([], '실제 기출')); }
  if (need <= 0) return Promise.resolve(done([], '실제 기출'));
  const chs = dqPick(Math.min(dqChN(), need)), per = chs.length ? Math.ceil(need / chs.length) + 1 : 0;
  if (!chs.length){ if (real.length) return Promise.resolve(done([], '실제 기출')); return Promise.reject(new Error('NOCH')); }
  const one = (ch, list) => aiAsk(dqPrompt(ch, per), list[0]).then(r => { const q = parseQuiz(r.answer); if (q.length < 2) throw new Error(q.length ? '검증을 통과한 문제가 너무 적어요' : '문제 형식을 읽지 못했어요'); return {q: q.map(x => Object.assign(x, {ch: {p: ch.p, s: ch.s}})), model: r.model}; }).catch(e => { if (e.message === 'NOURL' || list.length < 2) throw e; return one(ch, list.slice(1)); });
  return Promise.all(chs.map(ch => one(ch, ['claude', 'groq']).catch(e => ({err: e})))).then(rs => {
   const ok = rs.filter(r => r && r.q), bad = rs.find(r => r && r.err);
   if (!ok.length){ if (real.length >= Math.min(3, NQ)) return done([], '실제 기출'); throw (bad && bad.err) || new Error('문제를 받지 못했어요'); }
   const out = [], seen = new Set(real.map(x => nz0(x.q))); for (let k = 0; out.length < need; k++){ let any = false; ok.forEach(r => { const x = r.q[k]; if (!x) return; any = true; const key = nz0(x.q); if (out.length < need && !seen.has(key)){ seen.add(key); out.push(x); } }); if (!any) break; }
   if (out.length + real.length < Math.min(3, NQ)) throw new Error('쓸 수 있는 문제가 ' + (out.length + real.length) + '개뿐이에요');
   return done(out, ok[0].model);
  });
 }
 function dqPrefetch(notify){
  if (memoMode()) return;   /* 메모 화면에서는 기록용 오늘의 문제를 만들지 않음 */
  const sig = dqSig(); if (notify) dqPre.notify = true; if (!bankReady) return;
  if (dqNextGet()){ const nt = dqPre.notify; dqPre.notify = false; dqAfter(); if (nt) toast('📝 문제가 준비됐어요 · 오늘의 전기기사 필기에서 시작하세요', 7000); return; }
  if (dqPre.busy && dqPre.sig === sig){ dqAfter(); return; }
  const my = ++dqPre.gen; dqPre.busy = true; dqPre.err = ''; dqPre.sig = sig; dqAfter();
  dqBuild().then(r => {
   if (my !== dqPre.gen) return;
   try { localStorage.setItem(DQN_KEY, JSON.stringify({v: DQ_VER, sig, chs: r.chs, qs: r.qs, model: r.model, made: Date.now()})); } catch(e) { dqPre.err = '저장 공간에 접근할 수 없어요'; }
   dqPre.busy = false; const nt = dqPre.notify; dqPre.notify = false; dqAfter();
   if (nt) toast(dqPre.err ? '문제를 저장하지 못했어요 · ' + dqPre.err : '📝 문제가 준비됐어요 · 오늘의 전기기사 필기에서 시작하세요', 7000);
  }).catch(e => {
   if (my !== dqPre.gen) return;
   if (/^메모는 버튼/.test(String(e && e.message))){ dqPre.busy = false; dqPre.err = ''; dqPre.notify = false; dqAfter(); return; }   /* v3.230: 받는 도중 메모 탭으로 옮겨 간 것뿐 — 오류로 띄우지 않고 다음에 다시 받음 */
   dqPre.busy = false; dqPre.err = e.message === 'NOURL' ? '⚙ 설정 → ☁️ 구글에 백업 URL을 먼저 저장해 주세요' : e.message === 'NOBANK' ? '실제 기출이 0개예요 · 📥 기출 가져오기로 JSON 3개를 다시 넣어 주세요' : e.message === 'NOIMG' ? '그림 문제의 그림이 이 기기에 없어요 · 📥 기출 가져오기에서 JSON을 다시 고르면 채워져요' : e.message === 'NOMATCH' ? '고른 과목·종류에 맞는 실제 기출이 없어요 · 과목이나 기사/산업기사 선택을 바꿔 보세요' : e.message === 'NOCH' ? '전기기사 분류가 아직 없어요' : String(e.message).slice(0, 90);
   const nt = dqPre.notify; dqPre.notify = false; dqAfter(); if (nt) toast('문제를 불러오지 못했어요 · ' + dqPre.err, 7000);
  });
 }
 function dqApplyNext(){ const nx = dqNextGet(); if (!nx) return false; dq = {v: DQ_VER, day: revToday(), chs: nx.chs, qs: nx.qs, picks: nx.qs.map(() => null), model: nx.model, lastCh: nx.chs.map(dqKey)}; dqSave(); dqNextClear();
  try { const ids = nx.qs.filter(x => x.bid).map(x => x.bid); if (ids.length){ const bid = new Set(dqBank().map(b => b.id)), u = (load(K.bused, []) || []).filter(x => bid.has(x)); ids.forEach(id => { if (!u.includes(id)) u.push(id); }); save(K.bused, u); } } catch(e) {}
  return true; }
 function dqGoNext(){
  if (dqApplyNext()){ paintDaily(); openDaily(); return; }
  if (dqBusy()) dqPre.notify = true; else dqPrefetch(true);
  toast('🤖 문제를 불러오는 중이에요 · 준비되면 알려드릴게요', 4500);
 }
 function dqLater(){ clearTimeout(dqDeb); dqDeb = setTimeout(() => { if (!dqNextGet()) dqPrefetch(true); else dqAfter(); }, 1200); }
 /* ---------- 실제 기출 문제은행: 내가 가진 기출 원문을 넣어 두면, 문제 풀기에 '📜 실제 기출'로 섞여 나온다 (AI 문제와 표시로 구분) ---------- */
 /* v3.223 테마 화면: AI 연결 주소 + 주제/부제 「채우기 → 고르기 → 등록」 */
 let gf = {key: '', busy: false, list: null};
 function gfBox(depth){
  const tn = galPath[0], pn = depth === 2 ? galPath[1] : '', key = tn + '\u0001' + pn, what = depth === 1 ? '주제' : '부제';
  if (gf.key !== key) gf = {key, busy: false, list: null};
  const box = document.createElement('div'); box.className = 'gf-box';
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  if (depth === 1){
   const row = mk('div', 'gf-row'), inp = mk('input', 'gf-url'), cur = String(mpOf(tn).ai || '');
   inp.type = 'url'; inp.placeholder = '🔗 AI 연결 주소 (이 테마의 클로드 프로젝트 주소)'; inp.value = cur; inp.autocomplete = 'off'; inp.setAttribute('aria-label', 'AI 연결 주소');
   inp.onchange = () => { const v = inp.value.trim(); if (v && !/^https:\/\/\S+$/.test(v)){ toast('https:// 로 시작하는 주소를 넣어 주세요'); return; } mpOf(tn).ai = v; mpSave(); toast(v ? '🔗 AI 연결 주소를 저장했어요' : 'AI 연결 주소를 지웠어요'); renderGal(); };
   row.append(inp);
   if (/^https:\/\//.test(cur)){ const a = mk('a', 'btn gf-open', '열기 ↗'); a.href = cur; a.target = '_blank'; a.rel = 'noopener noreferrer'; row.append(a); }
   box.append(row);
  }
  const bar = mk('div', 'gf-row');
  const fill = mk('button', 'btn', gf.busy ? '⏳ ' + what + ' 찾는 중…' : (gf.list ? '🔄 다시 채우기' : '✨ ' + what + ' 채우기')); fill.type = 'button'; fill.disabled = gf.busy; fill.onclick = () => gfFill(depth);
  bar.append(fill);
  if (gf.list && gf.list.length){ const n = gf.list.filter(x => x.on).length;
   const reg = mk('button', 'btn primary', '등록하기 (' + n + '개)'); reg.type = 'button'; reg.disabled = !n; reg.onclick = () => gfReg(depth); bar.append(reg);
   const all = mk('button', 'btn', n === gf.list.length ? '모두 빼기' : '모두 고르기'); all.type = 'button'; all.onclick = () => { const v = n !== gf.list.length; gf.list.forEach(x => x.on = v); renderGal(); }; bar.append(all); }
  box.append(bar);
  if (gf.list){
   if (!gf.list.length) box.append(mk('div', 'gf-tip', '더 넣을 ' + what + '가 없대요.'));
   else { box.append(mk('div', 'gf-tip', '넣을 것만 남기고 눌러서 빼세요 · 배우는 순서대로예요'));
    const ul = mk('div', 'gf-list'); gf.list.forEach((x, i) => { const c = mk('button', 'gf-it' + (x.on ? ' on' : ''), (x.on ? '✓ ' : '') + (i + 1) + '. ' + x.n); c.type = 'button'; c.onclick = () => { x.on = !x.on; renderGal(); }; ul.append(c); }); box.append(ul); }
  }
  return box;
 }
 function gfFill(depth){
  const tn = galPath[0], pn = depth === 2 ? galPath[1] : '', key = gf.key, th = themes.find(x => x.name === tn), tp = th && pn ? th.topics.find(x => x.name === pn) : null;
  const have = depth === 1 ? (th ? th.topics.map(x => x.name) : []) : (tp ? tp.subs.slice() : []);
  const pr = depth === 1
   ? '「' + tn + '」을(를) 기초부터 마스터까지 공부하려는 사람을 위해, 꼭 배워야 할 주제(큰 단원)를 배우는 순서대로 8~12개 정하세요. 시험·자격증이라면 실제 시험 과목을 주제로 씁니다. 이름은 짧은 한국어 명사구(2~14자)로, 번호는 붙이지 않습니다.'
   : '「' + tn + '」의 주제 「' + pn + '」을(를) 기초부터 차례로 공부하도록, 그 안의 부제(작은 단원)를 배우는 순서대로 6~12개 정하세요. 이름은 짧은 한국어 명사구(2~16자)로, 번호는 붙이지 않습니다.' + (th ? '\n[같은 테마의 다른 주제 — 겹치지 않게]\n' + th.topics.filter(x => x.name !== pn).map(x => '- ' + x.name).join('\n') : '');
  gf.busy = true; renderGal();
  mpAsk(pr + (have.length ? '\n\n[이미 있는 것 — 다시 넣지 말 것]\n' + have.map(n => '- ' + n).join('\n') : '') + '\n\n답은 설명 없이 JSON 배열 하나만: ["이름", "이름", ...]')
   .then(a => { if (gf.key !== key) return; const seen = new Set(have.map(nkey)); const out = []; a.forEach(x => { const n = String(x || '').replace(/^\s*\d+[.)]\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 30); if (!n || n === UNC || seen.has(nkey(n))) return; seen.add(nkey(n)); out.push({n, on: true}); }); gf.list = out.slice(0, 15); })
   .catch(mpFail).finally(() => { if (gf.key === key) gf.busy = false; if (tab === 'gal') renderGal(); });
 }
 function gfReg(depth){
  const tn = galPath[0], pn = depth === 2 ? galPath[1] : '', pick = (gf.list || []).filter(x => x.on).map(x => x.n); if (!pick.length) return;
  pick.forEach(n => addToTaxonomy(depth === 1 ? {t: tn, p: n} : {t: tn, p: pn, s: n}));
  if (depth === 1){ const o = mpOf(tn); if (!o.order.length){ const th = themes.find(x => x.name === tn); if (th) o.order = th.topics.map(x => x.name); mpSave(); } }
  gf.list = null; toast('✅ ' + (depth === 1 ? '주제 ' : '부제 ') + pick.length + '개를 등록했어요'); refreshAll(); if (tab === 'gal') renderGal();
 }
 function jsonArr(text){
  let t = String(text || '').replace(/```(?:json)?/gi, ''); const a = t.indexOf('['), z = t.lastIndexOf(']'); if (a < 0 || z <= a) return null; t = t.slice(a, z + 1);
  for (const v0 of [t, t.replace(/[\u0000-\u001f]+/g, ' ').replace(/,\s*([}\]])/g, '$1')]) for (const v of [v0, v0.replace(/\\(?!["\\\/bfnrtu])/g, '\\\\')]){ try { const r = JSON.parse(v); if (Array.isArray(r)) return fixAll(r); } catch(e) {} }
  return null;
 }
 /* 학원 복원 PDF를 텍스트로 뽑은 파일: 문제N. / ①②③④ / 쪽 아래 '2025년 제 1 회 전기기사 필기 복원 문제' 머리말 → AI 없이 바로 읽는다 */
 const EX_SUBJ = [/자기/, /전력/, /기기/, /회로|제어/, /설비|기준/];
 function parseExamText(raw){
  const lines = String(raw).split(/\r?\n/).map(x => x.replace(/\s+$/, '')), blocks = []; let cur = null, label = '', pend = [];
  const FOOT = /^\s*(\d{4})\s*년\s*제?\s*(\d)\s*회\s*(전기기사|산업기사|전기공사기사|전기공사산업기사)\s*필기/;
  lines.forEach(ln => {
   const t = ln.trim(); if (!t) return;
   if (/^\d{2}년\s*전기기사,\s*산업기사\s*CBT복원/.test(t) || /^해\s*동\s*전\s*기\s*학\s*원/.test(t) || /^[가-힣](\s[가-힣]){2,}$/.test(t)) return;
   const f = FOOT.exec(t); if (f){ label = {y: f[1] + '년 ' + f[2] + '회 ' + f[3], k: f[3]}; pend.forEach(b => { b.lab = label; }); pend = []; return; }
   const m = /^문제\s*(\d+)\s*[\.\)]\s*(.*)$/.exec(t);
   if (m){ cur = {n: +m[1], stem: [m[2]], ch: [], lab: null}; blocks.push(cur); pend.push(cur); return; }
   if (!cur) return;
   if (/^[①②③④⑤]/.test(t) || cur.ch.length) cur.ch.push(t); else cur.stem.push(t);
  });
  if (label) pend.forEach(b => { b.lab = label; });   /* 마지막 쪽들은 머리말이 없어 앞 시험 것으로 본다 */
  const out = [], sk = {fig: 0, lost: 0, bad: 0, nolab: 0}; const seen = new Set();
  blocks.forEach(b => {
   const stem = b.stem.join(' ').replace(/\s+/g, ' ').trim(), parts = b.ch.join(' ').split(/[①②③④⑤]/).slice(1).map(x => x.replace(/\s+/g, ' ').trim());
   if (!b.lab){ sk.nolab++; return; }
   if (/[\ue000-\uf8ff\ufffd]/.test(stem + b.ch.join(''))){ sk.lost++; return; }
   if (parts.length < 4 || parts.length > 5 || parts.some(x => !x || /^[^\p{L}\p{N}]*$/u.test(x))){ sk.lost++; return; }
   if (new Set(parts).size < parts.length){ sk.lost++; return; }
   const all = stem + ' ' + parts.join(' ');
   if (/그림|아래의?\s*표|다음\s*표|표이다|도면|파형|회로도|벡터도|특성\s*곡선/.test(all)){ sk.fig++; return; }
   if (/(^|[\s(,])\[[^\]]*\]/.test(stem) || /^(인|이|가|의|을|를|은|는|에서|일|라|이라)\s/.test(stem) || /(을|를|이|가|은|는|의|와|과)\s+(라|이라)\s*(하|할|한)/.test(stem) || /각각\s+(이라|라|,|이고)/.test(stem) || /\s[,，]\s*[,，]/.test(stem) || /[,(]\s*[,)]\s/.test(stem.replace(/\(\s*\)/g, ''))){ sk.lost++; return; }
   const key = nz0(stem); if (seen.has(key)){ sk.bad++; return; } seen.add(key);
   const sbj = EX_SUBJ[Math.min(4, Math.floor((b.n - 1) / 20))], pn = dqSubjects().find(x => sbj.test(x)) || '';
   out.push({q: stem, c: parts, a: 0, e: '', y: b.lab.y + ' ' + b.n + '번', p: pn, s: '', k: b.lab.k, loc: true});
  });
  return {out, sk, total: blocks.length};
 }
 const SUBJ_KEYS = ['자기', '전력', '기기', '회로', '제어', '설비', '기준'];
 function subjOf(name){ name = String(name || ''); const subs = dqSubjects(); if (subs.includes(name)) return name; if (/회로/.test(name) && /제어/.test(name)) return ''; const k = SUBJ_KEYS.find(x => name.includes(x)); return k ? (subs.find(x => x.includes(k)) || '') : ''; }
 const looksExamText = raw => (String(raw).match(/^\s*문제\s*\d+\s*[\.\)]/gm) || []).length >= 3 && /[①②③④]/.test(raw);
 /* ---------- 이미지 문제: 수식·그림이 있는 기출은 글자로 옮기지 않고 원문 그림 그대로 저장 (IndexedDB) ---------- */
const IMG_DB = 'orbital_img_v1'; let imgDbP = null;
 const bkTick = () => new Promise(r => setTimeout(r, 0));
 const imgDb = () => imgDbP || (imgDbP = new Promise((res, rej) => { try {
   let opened = false; const rq = indexedDB.open(IMG_DB, 2);
   rq.onupgradeneeded = () => { const db = rq.result; if (!db.objectStoreNames.contains('q')) db.createObjectStore('q'); if (!db.objectStoreNames.contains('b')) db.createObjectStore('b'); };
   rq.onsuccess = () => { opened = true; const db = rq.result; db.onversionchange = () => { try { db.close(); } catch(e) {} imgDbP = null; }; db.onclose = () => { imgDbP = null; }; res(db); };
   rq.onerror = () => rej(rq.error || new Error('indexedDB open'));
   rq.onblocked = () => { setTimeout(() => { if (!opened) rej(Object.assign(new Error('indexedDB blocked'), {name: 'BlockedError'})); }, 10000); };   /* 다른 ORBITAL 탭(옛 버전)이 저장소를 잡고 있으면 그 탭이 닫힐 때까지 잠깐 기다림 */
  } catch(e) { rej(e); } }).catch(e => { imgDbP = null; throw e; }));
 /* 저장소 연결이 중간에 끊겼으면(백그라운드 복귀 등) 한 번 다시 열어서 재시도 */
 const dbRun = fn => imgDb().then(fn).catch(e => { if (/InvalidState|closing|closed/i.test(String(e && e.name) + String(e && e.message))){ imgDbP = null; return imgDb().then(fn); } throw e; });
 /* 저장 실패 원인을 사람이 읽을 말로 */
 function storErr(e){ const n = String(e && e.name || ''), m = String(e && e.message || e || ''), tag = ' (' + (n || m).slice(0, 40) + ')';
  if (n === 'QuotaExceededError' || /quota/i.test(n + m)) return '기기 저장 공간이 부족해요 · 사진·다운로드·안 쓰는 앱을 정리해 공간을 만든 뒤 다시 시도해 주세요' + tag;
  if (n === 'BlockedError' || /blocked/i.test(m)) return '다른 탭에서 ORBITAL이 열려 있어 저장소를 쓸 수 없어요 · 브라우저의 다른 ORBITAL 탭(옛 버전 포함)을 모두 닫고 이 탭을 새로고침한 뒤 다시 시도해 주세요' + tag;
  if (/InvalidState|closing|closed/i.test(n + m)) return '저장소 연결이 끊겼어요 · 이 탭을 새로고침한 뒤 다시 시도해 주세요' + tag;
  if (/SecurityError|NotAllowed|denied/i.test(n + m)) return '브라우저가 저장을 막고 있어요 · 시크릿(사생활 보호) 모드라면 일반 창에서 열어 주세요' + tag;
  if (/indexedDB|UnknownError|backing store/i.test(n + m)) return '이 브라우저에서 저장소(IndexedDB)를 열지 못했어요 · 탭을 새로고침하거나 브라우저를 완전히 껐다 켜 보세요. 계속되면 시크릿 모드·사이트 데이터 설정을 확인해 주세요' + tag;
  return '저장 중 오류 · ' + (m || n || '알 수 없음').slice(0, 60) + tag; }
 const errTxt = e => e && e.friendly ? e.friendly : storErr(e);
 const imgPutMany = pairs => dbRun(db => new Promise((res, rej) => { const tx = db.transaction('q', 'readwrite'), st = tx.objectStore('q'); pairs.forEach(p => st.put(p[1], p[0])); tx.oncomplete = () => { pairs.forEach(p => IMGSET.add(p[0])); res(); }; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('abort')); }));
 const imgPut = (id, url) => imgPutMany([[id, url]]);
 const imgGet = id => dbRun(db => new Promise(res => { const rq = db.transaction('q').objectStore('q').get(id); rq.onsuccess = () => res(rq.result || null); rq.onerror = () => res(null); })).catch(() => null);
 const imgDel = ids => !ids.length ? Promise.resolve() : dbRun(db => new Promise(res => { const tx = db.transaction('q', 'readwrite'), st = tx.objectStore('q'); ids.forEach(x => st.delete(x)); const fin = () => { ids.forEach(x => IMGSET.delete(x)); res(); }; tx.oncomplete = fin; tx.onerror = fin; tx.onabort = fin; })).catch(() => {});
 const imgClr = () => dbRun(db => new Promise(res => { const tx = db.transaction('q', 'readwrite'); tx.objectStore('q').clear(); const fin = () => { IMGSET.clear(); res(); }; tx.oncomplete = fin; tx.onerror = fin; tx.onabort = fin; })).catch(() => { IMGSET.clear(); });
 const imgKeys = () => dbRun(db => new Promise(res => { try { const st = db.transaction('q').objectStore('q');
   if (st.getAllKeys){ const rq = st.getAllKeys(); rq.onsuccess = () => res(rq.result || []); rq.onerror = () => res([]); }
   else { const out = [], rq = st.openCursor(); rq.onsuccess = () => { const c = rq.result; if (c){ out.push(c.key); c.continue(); } else res(out); }; rq.onerror = () => res(out); } } catch(e) { res([]); } })).catch(() => []);
 /* 문제 글자는 localStorage(약 5MB 한도)가 아니라 IndexedDB에 둔다 — 기출 JSON 3개(글자)가 5MB를 넘기 때문. 읽기는 메모리 복사본(BANK)으로 바로 */
 const bankIdbGet = () => dbRun(db => new Promise((res, rej) => { const rq = db.transaction('b').objectStore('b').get('all'); rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); }));
 const bankIdbPut = arr => dbRun(db => new Promise((res, rej) => { const tx = db.transaction('b', 'readwrite'); tx.objectStore('b').put(arr, 'all'); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('abort')); }));
 let bankChain = Promise.resolve();
 function bankPersist(){
  const run = () => bankIdbPut(BANK).then(() => { bankWhere = 'idb'; try { localStorage.removeItem(K.bank); } catch(e) {} return {ok: true}; })
   .catch(e => { try { localStorage.setItem(K.bank, JSON.stringify(BANK)); bankWhere = 'ls'; return {ok: true, fallback: true}; } catch(e2) { return {ok: false, err: storErr(e2 && e2.name === 'QuotaExceededError' ? e2 : e)}; } });
  const p = bankChain.then(run, run); bankChain = p.then(() => {}, () => {}); return p;
 }
 const bankSet = arr => { BANK = Array.isArray(arr) ? arr : []; return bankPersist(); };
 const bankSave = arr => bankSet(arr).then(r => { if (!r.ok) toast('⚠ 문제은행을 저장하지 못했어요 · ' + r.err, 7000); return r.ok; });
 const bankAdd = items => bankSave(BANK.concat(items));
 async function bankInit(){
  let arr = null, src = '';
  try { const v = await bankIdbGet(); if (Array.isArray(v)){ arr = v; src = 'idb'; } } catch(e) {}
  if (!arr){ const ls = load(K.bank, null); if (Array.isArray(ls)){ arr = ls; src = 'ls'; } }   /* 예전 버전이 localStorage에 둔 문제은행 → IndexedDB로 옮김 */
  BANK = arr || []; bankWhere = src;
  if (src === 'ls' && BANK.length) await bankPersist();
  (await imgKeys()).forEach(k => IMGSET.add(k)); bankReady = true;
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch(e) {}
  dqAfter(); dqLater();
 }
 /* 기출 JSON 가져오기: 파일마다 원인을 알려 주고, 이미 글자만 있는 그림 문제는 그림만 채워 넣는다 */
 const readText = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error || new Error('read')); r.readAsText(f, 'utf-8'); });
 async function bankImportFiles(jf){
  const st = {nI: 0, nT: 0, dup: 0, bad: 0, fixed: 0, back: 0}, errs = [], pv = $('bankPrev'); pv.style.color = ''; pv.style.whiteSpace = 'pre-wrap';
  for (let fi = 0; fi < jf.length; fi++){
   const nm = jf[fi].name || ('파일 ' + (fi + 1)), tag = '📥 ' + (fi + 1) + '/' + jf.length + ' · ';
   pv.textContent = tag + '읽는 중… (' + Math.round((jf[fi].size || 0) / 1048576 * 10) / 10 + 'MB)'; await bkTick();
   let txt = ''; try { txt = await readText(jf[fi]); } catch(er) { st.bad++; errs.push(nm + ' · 파일을 읽지 못했어요 (메모리가 부족하면 다른 앱을 닫고 한 파일씩 넣어 보세요)'); continue; }
   let arr = null; try { arr = JSON.parse(txt); } catch(er) { st.bad++; errs.push(nm + ' · JSON이 깨졌어요' + (txt.length < 2000 ? ' (비었거나 일부만 내려받아졌어요)' : ' (끝까지 내려받아지지 않았을 수 있어요 · 파일을 다시 받아 주세요)')); continue; }
   txt = '';
   if (!Array.isArray(arr)){ st.bad++; errs.push(nm + ' · 문제 목록(JSON 배열)이 아니에요'); continue; }
   st.fixed += bankRepair(arr);
   const byKey = new Map(); dqBank().forEach(b => { const key = (b.k || '') + '|' + (b.y || ''); (byKey.get(key) || byKey.set(key, []).get(key)).push(b); });
   const hasImg = o => typeof o.img === 'string' && /^data:image\//.test(o.img), back = [], fresh = [], rest = [];
   arr.forEach(o => { if (!o || typeof o !== 'object') return;
    const ex = o.y ? byKey.get(String(o.k || '') + '|' + String(o.y || '')) : null;
    if (ex && ex.length){ const need = hasImg(o) ? ex.findIndex(b => b.im && !IMGSET.has(b.id)) : -1; if (need >= 0){ back.push([ex[need].id, o.img]); ex.splice(need, 1); } else st.dup++; return; }
    if (!o.img) rest.push(o); else if (hasImg(o)) fresh.push(o); });
   try {
    for (let s = 0; s < back.length; s += 12){ pv.textContent = tag + nm.slice(0, 20) + ' · 이 기기에 없던 그림 채우는 중 ' + Math.min(s + 12, back.length) + '/' + back.length; await imgPutMany(back.slice(s, s + 12)); st.back += Math.min(12, back.length - s); await bkTick(); }
    if (fresh.length) st.nI += await bankAddImg(fresh.map(o => ({url: o.img, y: o.y, a: parseInt(o.a, 10), k: o.k, p: o.p, e: o.e, c: o.c})), (d, t) => { pv.textContent = tag + nm.slice(0, 20) + ' · 그림 저장 중 ' + d + '/' + t; });
    if (rest.length){ const c = bankClean(rest, '', true); if (c.out.length){ const r = await bankAdd2(c.out); st.nT += c.out.length; } }
   } catch(er) { errs.push(nm + ' · ' + errTxt(er)); st.bad++; break; }   /* 저장소 문제는 다음 파일에서도 같으므로 멈춘다 */
   bankInfo(); await bkTick();
  }
  bankInfo(); dqAfter(); dqLater();
  const tot = st.nI + st.nT;
  pv.textContent = errs.length ? '⚠ 다 넣지 못했어요\n' + errs.join('\n') : '';
  if (errs.length) pv.style.color = '#c2410c';
  toast((errs.length ? '⚠ ' : '📜 ') + '실제 기출 ' + tot + '문제를 넣었어요 (그림 ' + st.nI + ' · 글자 ' + st.nT + ')' + (st.back ? ' · 이 기기에 없던 그림 ' + st.back + '개 채움' : '') + (st.fixed ? ' · 깨진 보기 ' + st.fixed + '개 고침' : '') + (st.dup ? ' · 이미 있는 ' + st.dup + '개 제외' : '') + (errs.length ? ' · ' + errs[0].slice(0, 90) : ''), errs.length ? 12000 : 8000);
 }
 const bankAdd2 = async items => { const r = await bankSet(BANK.concat(items)); if (!r.ok) throw Object.assign(new Error(r.err), {friendly: r.err}); return r; };
 function imgEl(id){ const im = document.createElement('img'); im.className = 'qz-img'; im.alt = '기출 문제 원문'; im.draggable = false; imgGet(id).then(u => { if (u) im.src = u; else { const m = document.createElement('div'); m.className = 'qz-imgmiss'; m.textContent = '⚠ 이 기기에는 문제 그림이 없어요 · 📥 기출 가져오기에서 다시 넣어 주세요'; if (im.parentNode) im.replaceWith(m); } }); return im; }
 function imgShrink(file){   /* 가로 1000px 이하 JPEG로 줄이고, 정답 표시용 빨간색은 검정으로 바꿔 정답이 미리 보이지 않게 한다 */
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = () => rej(new Error('파일을 읽지 못했어요')); fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('이미지를 읽지 못했어요')); im.onload = () => {
   const W = Math.min(1000, im.naturalWidth), c = document.createElement('canvas'); c.width = W; c.height = Math.max(1, Math.round(im.naturalHeight * W / im.naturalWidth)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
   try { const d = g.getImageData(0, 0, c.width, c.height), px = d.data; for (let i = 0; i < px.length; i += 4){ const r = px[i], gg = px[i + 1], b = px[i + 2]; if (r > 140 && r - gg > 60 && r - b > 60){ px[i] = px[i + 1] = px[i + 2] = 40; } } g.putImageData(d, 0, 0); } catch(e) {}
   res(c.toDataURL('image/jpeg', .8)); }; im.src = fr.result; }; fr.readAsDataURL(file); });
 }
 const kindOf = t => /산업/.test(t) ? '전기산업기사'.replace('전기', '') : /기사/.test(t) ? '전기기사' : '';
async function bankAddImg(list, onProg){   /* list: [{url, y, a, k, p, s, e, c, n}] */
  const have = dqBank(), cur = have.length, items = [], ids = []; let i = 0;
  try {
   for (let s = 0; s < list.length; s += 12){
    const part = list.slice(s, s + 12), pairs = part.map(o => [uid(), o.url]);
    await imgPutMany(pairs); pairs.forEach(p => ids.push(p[0])); if (onProg) onProg(Math.min(s + 12, list.length), list.length); await bkTick();
    part.forEach((o, j) => { const id = pairs[j][0]; i++;
     const y = String(o.y || '').slice(0, 30), k = o.k || kindOf(y);
     items.push({id, k, q: ('📜 ' + (y || '이미지 기출') + (o.n ? ' ' + o.n + '번' : ' · 이미지 ' + (cur + i))).slice(0, 80), c: (Array.isArray(o.c) && o.c.length === 4 && o.c.every(x => String(x).trim())) ? o.c.map(x => String(x).slice(0, 400)) : ['', '', '', ''], a: (o.a >= 1 && o.a <= 4) ? o.a : 0, e: String(o.e || '').slice(0, 1500), y, p: subjOf(o.p), sp: String(o.p || '').slice(0, 30), s: '', im: 1, created: new Date().toISOString()});
    });
   }
   const r = await bankSet(have.concat(items)); if (!r.ok) throw Object.assign(new Error(r.err), {friendly: r.err});
  } catch(er) { await imgDel(ids); BANK = have; throw er; }
  return items.length;
 }
 /* 이미 들어간 글자 문제의 보기가 깨졌을 때(예: 2.0 → 0) 같은 시험·번호의 새 보기로 고친다 */
 function bankRepair(arr){
  const bk = dqBank(), map = new Map(bk.map(b => [(b.k || '') + '|' + (b.y || ''), b])); let n = 0;
  (Array.isArray(arr) ? arr : []).forEach(o => { if (!o || typeof o !== 'object' || !Array.isArray(o.c) || o.c.length < 4) return; const b = map.get(String(o.k || '') + '|' + String(o.y || '')); if (!b || !Array.isArray(b.c)) return;
   if (b.im){ if (o.img && o.c.length === 4 && o.c.every(x => String(x).trim()) && b.c.every(x => !String(x).trim())){ b.c = o.c.map(x => String(x).slice(0, 400)); n++; } return; }
   const nc = o.c.map(x => String(x).replace(/^\s*(?:[①②③④⑤]\s*|\(?[1-5][\.\)]\s+)/, '').trim().slice(0, 400)); if (nc.length >= 4 && nc.some(x => !x) === false && (nc.length !== b.c.length || nc.some((x, i) => x !== b.c[i]))){ b.c = nc; n++; } });
  if (n) bankSave(bk); return n; }
 function bankClean(arr, defY, noDedupe){
  const out = [], seen = new Set(dqBank().map(x => nz0(x.q))), chaps = dqChapters(); let skip = 0, dup = 0;
  (Array.isArray(arr) ? arr : []).forEach(o => {
   if (!o || typeof o !== 'object') return;
   const q = String(o.q || o.question || '').trim(), c = (o.c || o.choices || []).map(x => String(x).replace(/^\s*(?:[①②③④⑤]\s*|\(?[1-5][\.\)]\s+)/, '').trim()).filter(Boolean).slice(0, 5), an = parseInt(o.a != null ? o.a : o.answer, 10);
   if (!q || c.length < 4) return;
   if (!(an >= 1 && an <= c.length) && !o.loc){ skip++; return; }
   const key = nz0(q); if (!noDedupe){ if (seen.has(key)){ dup++; return; } seen.add(key); }
   const p = chaps.some(x => x.p === o.p) ? o.p : subjOf(o.p), sb = p && chaps.some(x => x.p === p && x.s === o.s) ? o.s : '';
   out.push({id: uid(), sp: String(o.sp || o.p || '').slice(0, 30), k: String(o.k || '').slice(0, 10), q: q.slice(0, 1500), c: c.map(x => x.slice(0, 400)), a: (an >= 1 && an <= c.length) ? an : 0, e: String(o.e || o.explain || '').trim().slice(0, 1500), y: String(o.y || defY || '').trim().slice(0, 30), p, s: sb, created: new Date().toISOString()});
  });
  return {out, skip, dup};
 }
 function bankPrompt(raw){
  const by = {}; dqChapters().forEach(c => { (by[c.p] = by[c.p] || []).push(c.s); });
  const list = Object.keys(by).map(p => p + ': ' + by[p].join(' | ')).join('\n');
  return `아래는 전기기사 필기 과년도 기출문제 원문입니다. 문제를 원문 그대로 JSON으로 옮기기만 하세요. 문제·보기·정답을 고치거나 새로 만들지 마세요.\n\n[출력 규칙]\n- 설명·인사·코드블록 없이 JSON 배열만 출력합니다.\n- 각 원소: {"q":"문제","c":["보기1","보기2","보기3","보기4"],"a":정답번호(1~4),"e":"해설(원문에 있을 때만, 없으면 빈 문자열)","y":"출제 연도·회차(원문에 적힌 것만, 없으면 빈 문자열)","p":"과목","s":"장"}\n- 정답이 원문에 없으면 a를 0으로 둡니다. 추측해서 채우지 마세요.\n- 보기 앞의 번호(①, 1.)는 지웁니다. 수식은 원문 표기를 살려서 쓰세요.\n- p, s는 아래 분류 목록에서 가장 알맞은 한 곳을 글자 그대로 고르고, 애매하면 둘 다 빈 문자열로 둡니다.\n\n[분류 목록: 과목: 장]\n${list}\n\n[원문]\n${raw}`;
 }
function bankInfo(){ const bk = dqBank(), n = bk.length, ni = bk.filter(x => x && x.im).length, miss = bk.filter(x => x && x.im && !IMGSET.has(x.id)).length;
  $('bankInfo').innerHTML = '지금 문제은행에 <b>실제 기출 ' + n + '문제</b>가 있어요' + (ni ? ' (그림 문제 ' + ni + '개 포함)' : '') + '.' + (miss ? '<br><span style="color:#c2410c">⚠ 그림 문제 ' + miss + '개는 이 기기에 그림이 없어 출제에서 빠져요 · 아래 📄에서 기출 JSON을 다시 고르면 그림만 채워져요.</span>' : '') + '<br>수식·그림이 많은 문제는 <b>🖼 사진·캡처</b>로 넣으면 원문 그대로 풀 수 있어요.<br>복사한 기출 원문(문제·보기·정답)을 붙여넣으면 AI가 <b>옮겨 적기만</b> 하고, 새로 만들지 않아요. <b>해동전기학원식 복원 PDF 텍스트</b>(문제1. ① ② ③ ④)는 AI 없이 바로 읽고, 전기기사·산업기사를 나눠 저장해요(정답은 풀면서 등록). 연도·회차는 원문에 있는 것만 표시돼요. 문제 만들기 요청을 받은 JSON 배열을 그대로 붙여넣어도 돼요.<br><small style="color:var(--muted2)">문제 글자와 그림은 이 기기 안(IndexedDB)에 저장돼요 · 기기마다 따로이므로 폰에서도 기출 JSON을 한 번 가져와야 해요 <span id="bankStor"></span></small>';
  try { if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(e => { const el = $('bankStor'); if (el && e && e.quota){ const mb = x => x >= 1073741824 ? (x / 1073741824).toFixed(1) + 'GB' : Math.round(x / 1048576) + 'MB'; el.textContent = '· 저장 공간 ' + mb(e.usage || 0) + ' 사용 / 여유 약 ' + mb(Math.max(0, e.quota - (e.usage || 0))); } }).catch(() => {}); } catch(er) {} }
 function openBank(){ bankInfo(); try { kecPaint(); } catch(e) {} $('bankTxt').value = ''; $('bankPrev').textContent = ''; $('bankBackdrop').style.display = 'flex'; }
 const closeBank = () => { $('bankBackdrop').style.display = 'none'; };
 /* ---------- v3.248 ⚖️ 옛 기준 기출 → KEC판: 2020년 이전(옛 판단기준 시절) 전기설비기술기준 기출을 현행 KEC 기준 문제로 다시 쓴다.
    원문은 b.orig에 남겨 「되돌리기」로 복구. KEC에서 없어진 내용·조항이 불확실한 문제·그림 문제는 b.old=1로 출제에서만 뺀다. 문제은행은 기기마다 따로라 기기마다 한 번씩 돌린다. ---------- */
 const kecYr = b => { const m = String(b.y || '').match(/(20\d\d)/); return m ? +m[1] : 0; };
 const kecIsLaw = b => /설비|기술\s*기준|판단\s*기준|KEC/i.test(String(b.p || '') + ' ' + String(b.sp || ''));
 const kecTodo = () => BANK.filter(b => b && kecIsLaw(b) && !b.kv && !b.old && kecYr(b) < 2021);
 const kecPrompt = grp => '아래는 전기기사·전기산업기사 필기 「전기설비기술기준」 과목의 옛 기출(2020년 이전 · 옛 판단기준 시절)입니다. 문제마다 현행 한국전기설비규정(KEC, 2021년 시행과 그 뒤 개정) 기준 문제로 바꿔 주세요.\n\n[규칙]\n'
  + '- 묻는 내용이 KEC에도 있으면 문제와 보기는 되도록 원문 그대로 두고, KEC로 바뀐 값·용어·조항만 고칩니다(예: 판단기준 제○조 → KEC 조항, 제1종·제3종 접지 → 현행 접지 방식). 정답은 KEC 값으로 다시 정합니다.\n'
  + '- 바꾼 뒤에도 정답은 보기 4개 가운데 꼭 하나뿐이어야 합니다. 정답 값이 보기에 없으면 보기를 고칩니다.\n'
  + '- 풀이(e)는 반드시 「근거: KEC 333.32」처럼 KEC 조항 번호로 시작하고 2~3문장으로 씁니다. 옛 기준과 정답이 달라졌으면 끝에 「옛 기준: (옛 값)」을 붙입니다.\n'
  + '- KEC에서 아예 없어진 내용이라 바꿀 수 없거나(예: 제1~3종 접지 구분 자체를 묻는 문제), 조항 번호나 값이 확실하지 않으면 {"n":번호,"skip":true}만 씁니다. 지어내지 마세요.\n'
  + '- 규정에 없는 계산식(예: 이격거리 = 0.5 × 선간전압)을 만들지 않습니다. 규정 표의 값 그대로 씁니다.\n'
  + '- 설명·인사·코드블록 없이 JSON 배열만, 문제마다 하나씩 출력합니다.\n'
  + '- 각 원소: {"n":문제번호,"q":"문제","c":["보기1","보기2","보기3","보기4"],"t":"정답 보기의 글(보기 그대로)","a":정답번호(1~4),"e":"근거: KEC …"}\n\n[옛 기출]\n'
  + grp.map((b, i) => (i + 1) + '번' + (b.y ? ' (' + b.y + ')' : '') + '\n' + b.q + '\n' + b.c.map((c, k) => (k + 1) + '. ' + c).join('\n') + (b.a >= 1 ? '\n옛 정답: ' + b.a + '번' : '')).join('\n\n');
 function kecParse(text, grp){
  const t = String(text || '').replace(/```(?:json)?/gi, ''), a = t.indexOf('['), z = t.lastIndexOf(']'); if (a < 0 || z <= a) return null;
  let arr = null; const s = t.slice(a, z + 1); try { arr = JSON.parse(s); } catch(e) { try { arr = JSON.parse(s.replace(/\\(?!["\\\/bfnrtu])/g, '\\\\')); } catch(e2) { return null; } }
  if (!Array.isArray(arr)) return null; const out = grp.map(() => null);
  arr.forEach((o, k) => { if (!o || typeof o !== 'object') return; const n = parseInt(o.n, 10), j = n >= 1 && n <= grp.length ? n - 1 : k; if (j >= grp.length || out[j]) return;
   if (o.skip === true){ out[j] = {skip: true}; return; }
   const v = parseQuiz(JSON.stringify([o]))[0]; if (!v || v.c.length !== 4 || !kecCite(v.e)) return;
   out[j] = {q: v.q.slice(0, 1500), c: v.c.map(x => x.slice(0, 400)), a: v.a, e: v.e.slice(0, 1500)}; });
  return out;
 }
 let kecRun = null;
 async function kecConvert(onProg){
  if (kecRun) return null; kecRun = {stop: false};
  const todo = kecTodo(), tot = todo.length; let done = 0, conv = 0, gone = 0, err = null;
  todo.forEach(b => { if (b.im || !String(b.q || '').trim() || !Array.isArray(b.c) || b.c.length < 4){ b.old = 1; gone++; done++; } });
  const txt = todo.filter(b => !b.old);
  try {
   if (gone) await bankSave(BANK);
   for (let i = 0; i < txt.length && !kecRun.stop; i += 5){
    const grp = txt.slice(i, i + 5); if (onProg) onProg(done, tot, conv, gone);
    let arr = null;
    try { const r = await aiAsk(kecPrompt(grp), 'claude', {}, {timeout: 180000, tries: 2}); arr = kecParse(r.answer, grp); }
    catch(e) { if (/NOURL|한도|quota|429|인터넷|서버에 닿지/i.test(String(e && e.message))){ err = e; break; } }
    grp.forEach((b, j) => { const x = arr && arr[j]; done++;
     if (x && x.skip){ b.old = 1; gone++; }
     else if (x){ if (!b.orig) b.orig = {q: b.q, c: b.c, a: b.a, e: b.e || ''}; Object.assign(b, x); b.kv = 1; delete b.kf; conv++; }
     else { b.kf = (b.kf | 0) + 1; if (b.kf >= 3){ b.old = 1; gone++; } } });
    await bankSave(BANK);
   }
  } finally { const stopped = kecRun && kecRun.stop; kecRun = null; dqNextClear(); if (onProg) onProg(done, tot, conv, gone, true, stopped); }
  if (err) throw err; return {conv, gone, left: kecTodo().length};
 }
 function kecUndo(){ BANK.forEach(b => { if (!b) return; if (b.orig){ Object.assign(b, b.orig); delete b.orig; } delete b.kv; delete b.old; delete b.kf; }); dqNextClear(); return bankSave(BANK); }
 /* v3.248 ⚠ 이상해요(신고): 기출이면 다시 안 나오게 b.bad=1, 신고 내용은 이 기기에 남김 */
 const QR_KEY = 'orbital_qreport_v1';
 /* v3.248: KEC 규칙 전에 미리 받아 둔 AI 평가 문제는 한 번 버린다 */
 try { if (!localStorage.getItem('orbital_kec248')){ localStorage.removeItem('orbital_path_pre_v1'); dqNextClear(); localStorage.setItem('orbital_kec248', '1'); } } catch(e) {}
 function qReport(q, src){
  try { const a = JSON.parse(localStorage.getItem(QR_KEY) || '[]'), l = Array.isArray(a) ? a : []; l.unshift({q: String(q.q || '').slice(0, 200), c: (q.c || []).slice(0, 5).map(x => String(x).slice(0, 80)), a: q.a, src, bid: q.bid || '', at: Date.now()}); localStorage.setItem(QR_KEY, JSON.stringify(l.slice(0, 300))); } catch(e) {}
  if (q.bid){ const it = BANK.find(x => x && x.id === q.bid); if (it){ it.bad = 1; bankSave(BANK); dqNextClear(); } }
 }
 function kecPaint(){
  const el = $('kecBox'); if (!el) return; el.innerHTML = '';
  const law = BANK.filter(b => b && kecIsLaw(b)), todo = kecTodo().length, kv = BANK.filter(b => b && b.kv).length, old = BANK.filter(b => b && b.old).length, bad = BANK.filter(b => b && b.bad).length;
  const p = document.createElement('div'); p.innerHTML = '⚖️ <b>KEC판으로 바꾸기</b> · 기술기준 기출 ' + law.length + '개 중 옛 기준 남음 <b>' + todo + '</b> · KEC판 ' + kv + ' · 출제에서 뺌 ' + old + (bad ? ' · ⚠ 이상해요로 뺌 ' + bad : '');
  const pg = document.createElement('div'); pg.id = 'kecProg'; pg.style.cssText = 'color:#2a7fc0;margin:4px 0';
  const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px';
  const mk = (t, f, pr) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (pr ? ' primary' : ''); b.style.cssText = 'padding:6px 10px;font-size:13px'; b.textContent = t; b.onclick = f; row.append(b); return b; };
  const prog = (d, t, c, g, end, st) => { const x = $('kecProg'); if (x) x.textContent = end ? (st ? '⏸ 멈췄어요 · ' : '✅ 끝났어요 · ') + 'KEC판 ' + c + ' · 뺌 ' + g + (d < t ? ' · 남은 ' + (t - d) + '개는 다시 누르면 이어서 해요' : '') : '🤖 바꾸는 중 ' + d + ' / ' + t + ' · KEC판 ' + c + ' · 뺌 ' + g + ' (화면을 켜 두세요)'; if (end) setTimeout(kecPaint, 2500); };
  if (kecRun) mk('⏸ 멈추기', () => { if (kecRun) kecRun.stop = true; });
  else if (todo) mk('🔄 옛 기준 ' + todo + '개 KEC판으로 바꾸기', () => { if (!confirm('옛 기준 기술기준 기출 ' + todo + '개를 AI가 현행 KEC 기준으로 다시 써요.\n· 5문제씩 Claude에게 보내요 (약 ' + Math.ceil(todo / 5) + '번 요청)\n· KEC에서 없어졌거나 확실하지 않은 문제, 그림 문제는 출제에서 빼요\n· 원문은 남겨 두어 되돌릴 수 있어요\n시작할까요?')) return; kecConvert(prog).catch(e => toast('⚠ 멈췄어요 · ' + errTxt(e), 6000)); kecPaint(); }, true);
  if (!kecRun && (kv || old || bad)) mk('↩ 원문으로 되돌리기', () => { if (!confirm('KEC판으로 바꾼 문제를 원문으로 되돌리고, 뺀 문제도 다시 넣을까요?' + (bad ? '\n(⚠ 이상해요로 뺀 ' + bad + '개도 다시 넣어요)' : ''))) return; BANK.forEach(b => { if (b) delete b.bad; }); kecUndo().then(() => { toast('↩ 원문으로 되돌렸어요'); kecPaint(); }); });
  el.append(p, pg, row);
  const sm = document.createElement('small'); sm.style.cssText = 'display:block;margin-top:6px;color:var(--muted)'; sm.textContent = 'AI가 고친 문제는 해설 첫 줄에 「근거: KEC 조항」이 붙어요. 이상하면 풀 때 ⚠ 이상해요를 눌러 빼 주세요. 문제은행은 기기마다 따로라 폰·PC에서 각각 한 번씩 눌러야 해요.'; el.append(sm);
 }
 $('bankImgs').onchange = async e => {
  const fs = [...(e.target.files || [])].filter(f => /^image\//.test(f.type)); e.target.value = ''; if (!fs.length) return;
  const y = $('bankY').value.trim(); const out = []; let bad = 0;
  for (let i = 0; i < fs.length; i++){ $('bankPrev').textContent = '🖼 사진을 줄이는 중… ' + (i + 1) + ' / ' + fs.length; try { out.push({url: await imgShrink(fs[i]), y}); } catch(er) { bad++; } }
  try { const n = await bankAddImg(out); bankInfo(); dqAfter(); dqLater(); $('bankPrev').textContent = ''; toast('🖼 이미지 문제 ' + n + '개를 넣었어요' + (bad ? ' · 못 읽은 ' + bad + '장' : '') + ' · 풀면서 정답을 한 번 눌러 등록하세요 · 빨간색 정답 표시는 검정으로 바꿔서 저장했어요', 8000); }
  catch(er) { $('bankPrev').textContent = ''; toast('⚠ 이미지를 저장하지 못했어요 · ' + errTxt(er), 7000); }
 };
 $('bankFile').onchange = e => { const f = e.target.files && e.target.files[0]; if (!f) return;
  const jf = [...e.target.files].filter(x => /\.json$/i.test(x.name) || x.type === 'application/json');
  if (jf.length){ e.target.value = ''; bankImportFiles(jf); return; }
  const rd = new FileReader(); rd.onload = () => { $('bankTxt').value = String(rd.result || ''); $('bankPrev').textContent = f.name + ' · ' + Math.round(String(rd.result).length / 1000) + 'k자 · 아래 "넣기"를 누르세요'; }; rd.readAsText(f, 'utf-8'); e.target.value = ''; };
 $('bankCancel').onclick = closeBank; $('bankBackdrop').addEventListener('click', e => { if (e.target === $('bankBackdrop')) closeBank(); });
 $('bankClear').onclick = () => { const n = dqBank().length; if (!n){ toast('지울 문제가 없어요'); return; } if (!confirm('실제 기출 ' + n + '문제를 모두 지울까요? 되돌릴 수 없어요.')) return; imgClr(); save(K.bused, []); bankSave([]).then(() => { bankInfo(); dqAfter(); dqLater(); toast('문제은행을 비웠어요'); }); };
 $('bankGo').onclick = () => {
  const raw = $('bankTxt').value.trim(), defY = $('bankY').value.trim(); if (!raw){ toast('기출 원문이나 JSON을 붙여넣어 주세요'); return; }
  const finish = arr => { const r = bankClean(arr, defY); if (!r.out.length){ toast('넣을 문제가 없어요' + (r.skip ? ' · 정답이 없는 ' + r.skip + '개는 제외' : '') + (r.dup ? ' · 이미 있는 ' + r.dup + '개' : ''), 5000); return; }
   bankAdd(r.out).then(ok => { if (!ok) return; bankInfo(); $('bankTxt').value = ''; dqAfter(); dqLater();
   toast('📜 실제 기출 ' + r.out.length + '문제를 넣었어요' + (r.skip ? ' · 정답 없는 ' + r.skip + '개 제외' : '') + (r.dup ? ' · 중복 ' + r.dup + '개 제외' : '') + ' · 처음엔 한두 문제를 원문과 대조해 보세요', 7000); }); };
  if (looksExamText(raw)){
   const r = parseExamText(raw); if (!r.out.length){ toast('읽을 수 있는 문제가 없었어요 · ' + (r.total ? '문제 ' + r.total + '개 중 수식·그림이 깨진 것뿐이에요' : '형식을 확인해 주세요'), 6000); return; }
   const fx = bankRepair(r.out); const c = bankClean(r.out, defY); if (!c.out.length){ bankInfo(); toast('새로 넣을 문제가 없어요 · 이미 있는 ' + c.dup + '개' + (fx ? ' · 깨진 보기 ' + fx + '개 고침' : ''), 5000); return; }
   bankAdd(c.out).then(ok => { if (!ok) return; bankInfo(); $('bankTxt').value = ''; dqAfter(); dqLater();
   const kg = c.out.filter(x => x.k === '전기기사').length, ks = c.out.filter(x => x.k === '산업기사').length;
   $('bankPrev').textContent = '넣음 ' + c.out.length + '개 (기사 ' + kg + ' · 산업 ' + ks + ') / 제외: 그림·표 ' + r.sk.fig + ' · 수식 깨짐 ' + r.sk.lost + ' · 중복 ' + (r.sk.bad + c.dup);
   toast('📜 실제 기출 ' + c.out.length + '문제를 넣었어요 · 정답은 풀면서 한 번만 눌러 등록하면 돼요', 8000); }); return; }
  let j = null; try { j = JSON.parse(raw.replace(/^```(?:json)?/i, '').replace(/```\s*$/, '').trim()); } catch(e) {}
  if (Array.isArray(j) && j.length && typeof j[0] === 'object'){ finish(fixAll(j)); return; }
  if (!aiUrl()){ toast('⚙ 설정 → ☁️ 구글에 백업 URL을 먼저 저장해 주세요 (AI가 원문을 문제 형태로 옮겨 적어요)', 5500); return; }
  if (raw.length > 12000){ toast('한 번에 12,000자까지만 돼요 · 나눠서 넣어 주세요', 4000); return; }
  const btnGo = $('bankGo'); btnGo.disabled = true; $('bankPrev').textContent = '🤖 원문을 문제 형태로 옮기는 중… 20~40초';
  const p = bankPrompt(raw);
  aiAsk(p, 'claude').catch(e => { if (e.message === 'NOURL') throw e; return aiAsk(p, 'groq'); }).then(r => { const arr = jsonArr(r.answer); if (!arr) throw new Error('AI 답을 문제 형식으로 읽지 못했어요 · 원문을 더 짧게 나눠 다시 시도해 보세요'); finish(arr); })
   .catch(e => toast(e.message === 'NOURL' ? '⚙ 설정 → ☁️ 구글에 백업 URL을 먼저 저장해 주세요' : '옮기지 못했어요 · ' + String(e.message).slice(0, 120), 7000))
   .finally(() => { btnGo.disabled = false; $('bankPrev').textContent = ''; });
 };
 function dqChapters(){
  const th = themes.find(x => x.name === '전기기사'), out = []; if (!th) return out;
  th.topics.forEach(tp => { if (/과년도|출제문제|기출|모의/.test(tp.name)) return; (tp.subs || []).forEach(sb => { if (/해설\s*및\s*정답|^\d{4}년|\d회/.test(sb)) return; out.push({p: tp.name, s: sb, n: 0}); }); });
  recs.forEach(r => { const c = r.cat; if (!c || c.t !== '전기기사') return; const x = out.find(o => o.p === c.p && o.s === c.s); if (x) x.n++; });
  return out;
 }
 function dqPick(k){   /* 기억(기록)이 많이 쌓인 챕터일수록 잘 뽑히고, 어제 푼 챕터는 피하고, 과목이 겹치지 않게 골고루 */
  const sel = dqSubj(), all0 = dqChapters().filter(c => !sel.length || sel.includes(c.p)), all1 = all0.filter(c => scOk(c.p, c.s)), all = all1.length ? all1 : all0; if (!all.length) return [];
  const last = new Set(dq.lastCh || []); let pool = all.filter(c => !last.has(dqKey(c))); if (pool.length < k) pool = all; k = Math.min(k, pool.length);
  const out = [];
  while (out.length < k && pool.length){
   const w = pool.map(c => (c.n * 3 + 1) / (out.some(o => o.p === c.p) ? 6 : 1)), tot = w.reduce((a, b) => a + b, 0); let x = Math.random() * tot, i = 0; while (i < pool.length - 1 && x >= w[i]){ x -= w[i]; i++; }
   out.push(pool[i]); pool = pool.filter((_, j) => j !== i);
  }
  return out;
 }
 function dqPrompt(ch, per){
  const th = themes.find(x => x.name === '전기기사'), tp = th && th.topics.find(t => t.name === ch.p), dots = tp && tp.dots && Array.isArray(tp.dots[ch.s]) ? tp.dots[ch.s].slice(0, 16) : [];
  const mine = recs.filter(r => r.cat && r.cat.t === '전기기사' && r.cat.p === ch.p && r.cat.s === ch.s).slice(0, 8).map(r => stripTags(r.q || '').replace(/\s+/g, ' ').slice(0, 70));
  return `당신은 전기기사 필기시험 문제은행에 정통한 전문가입니다. 아래 범위에서 실제로 출제된 과년도 기출문제를 떠올려 4지선다 ${per || dqPer()}문제를 내 주세요.\n\n[범위] 전기기사 › ${ch.p} › ${ch.s}${dots.length ? '\n소제: ' + dots.join(', ') : ''}${mine.length ? '\n제가 공부하며 기록한 질문(이 개념들이 겹치는 기출을 우선): ' + mine.join(' / ') : ''}\n\n[출력 규칙 - 반드시 지키세요]\n- 설명·인사·코드블록 없이 JSON 배열만 출력합니다.\n- 각 원소(키 순서 그대로): {"q":"문제","c":["보기1","보기2","보기3","보기4"],"e":"풀이·해설 2~4문장(계산 문제는 식과 결과값)","t":"정답 보기의 내용(보기 문자열 그대로)","a":정답번호(1~4),"y":"출제 연도·회차"}\n- 실제 기출을 가능한 원문에 가깝게 씁니다. 연도·회차(예: "2019년 2회")는 확실할 때만 y에 쓰고, 확실하지 않으면 y를 ""로 둡니다. 기억이 불확실하면 기출 경향·난이도에 맞춘 유사 문제로 만들고 y는 ""로 둡니다.\n- 풀이(e)를 먼저 끝까지 계산·검산한 뒤, 그 결과와 똑같은 보기가 반드시 4개 보기 안에 있게 하고 그 보기를 t와 a로 씁니다. 풀이 결과가 보기에 없으면 보기를 고쳐 쓰세요. 보기 앞에 번호(①, 1.)는 붙이지 않습니다.\n- 소제를 고르게 다루고, 이론(개념)·계산·KEC 법규 유형을 섞고, 정답 번호를 골고루 둡니다. 최신 KEC로 바뀐 내용이면 해설에 짧게 밝힙니다.` + KEC_RULE;
 }
 const nz0 = t => String(t || '').replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 40);
 /* ---------- 공학계산기: 사칙·거듭제곱·삼각/로그·복소수(j)·극형식(A∠θ) ---------- */
 const cxE = m => Object.assign(new Error(m), {calc: 1});
 const cx = (r, i) => ({r, i: i || 0});
 const cxAdd = (a, b) => cx(a.r + b.r, a.i + b.i), cxSub = (a, b) => cx(a.r - b.r, a.i - b.i), cxMul = (a, b) => cx(a.r * b.r - a.i * b.i, a.r * b.i + a.i * b.r);
 const cxDiv = (a, b) => { const d = b.r * b.r + b.i * b.i; if (!d) throw cxE('0으로 나눌 수 없어요'); return cx((a.r * b.r + a.i * b.i) / d, (a.i * b.r - a.r * b.i) / d); };
 const cxAbs = a => Math.hypot(a.r, a.i), cxArg = a => Math.atan2(a.i, a.r), cxReal = a => Math.abs(a.i) <= 1e-12 * Math.max(1, Math.abs(a.r));
 const cxExp = a => { const e = Math.exp(a.r); return cx(e * Math.cos(a.i), e * Math.sin(a.i)); };
 const cxLn = a => { if (!a.r && !a.i) throw cxE('0의 로그는 없어요'); return cx(Math.log(cxAbs(a)), cxArg(a)); };
 const cxPow = (a, b) => {
  if (cxReal(b) && Number.isInteger(b.r)){ if (cxReal(a)){ const v = Math.pow(a.r, b.r); if (!isFinite(v)) throw cxE('계산할 수 없어요'); return cx(v); } const m = Math.pow(cxAbs(a), b.r), t = cxArg(a) * b.r; return cx(m * Math.cos(t), m * Math.sin(t)); }
  if (cxReal(a) && cxReal(b) && a.r >= 0) return cx(Math.pow(a.r, b.r));
  if (!a.r && !a.i) return cx(0); return cxExp(cxMul(b, cxLn(a)));
 };
 const cxSqrt = a => cxReal(a) && a.r >= 0 ? cx(Math.sqrt(a.r)) : cxPow(a, cx(.5));
 const CX_OPS = {add: cxAdd, sub: cxSub, mul: cxMul, div: cxDiv, pow: cxPow};
 /* vars: {이름: 값} — 풀이 노트의 방정식에서 미지수 자리 · op: 유리식으로 계산할 때 RF_OPS */
 function calcEval(src, deg, ans, vars, op){
  op = op || CX_OPS; const neg = v => v.n ? op.mul(cx(-1), v) : cx(-v.r, -v.i);
  const A = deg ? Math.PI / 180 : 1, snap = v => Math.abs(v) < 1e-15 ? 0 : v, re = a => { if (a.n) throw Object.assign(cxE('식을 풀 수 없어요'), {nonRat: 1}); if (!cxReal(a)) throw cxE('복소수에는 쓸 수 없어요'); return a.r; };
  const FN = {sin: a => cx(snap(Math.sin(re(a) * A))), cos: a => cx(snap(Math.cos(re(a) * A))), tan: a => { const v = Math.tan(re(a) * A); if (Math.abs(v) > 1e14) throw cxE('tan이 정의되지 않아요'); return cx(snap(v)); },
   asin: a => { const x = re(a); if (Math.abs(x) > 1) throw cxE('−1~1 사이만 가능해요'); return cx(Math.asin(x) / A); }, acos: a => { const x = re(a); if (Math.abs(x) > 1) throw cxE('−1~1 사이만 가능해요'); return cx(Math.acos(x) / A); }, atan: a => cx(Math.atan(re(a)) / A),
   sqrt: cxSqrt, exp: cxExp, ln: cxLn, log: a => { const l = cxLn(a); return cx(l.r / Math.LN10, l.i / Math.LN10); }, abs: a => cx(cxAbs(a)), arg: a => cx(cxArg(a) / A), conj: a => cx(a.r, -a.i)};
  const CONST = {pi: () => cx(Math.PI), j: () => cx(0, 1), i: () => cx(0, 1), ans: () => ans || cx(0)};
  const s = String(src).replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/π/g, ' pi ').replace(/√/g, ' sqrt ').replace(/∠/g, ' ∠ ').replace(/°/g, '');
  const T = []; let k = 0;
  while (k < s.length){
   const ch = s[k]; if (/\s/.test(ch)){ k++; continue; }
   let m = s.slice(k).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/); if (m){ T.push({t: 'n', v: parseFloat(m[0])}); k += m[0].length; continue; }
   m = s.slice(k).match(/^[a-zA-Z_]+/); if (m){ T.push({t: 'a', v: m[0].toLowerCase()}); k += m[0].length; continue; }
   if ('+-*/^()∠'.includes(ch)){ T.push({t: 'o', v: ch}); k++; continue; }
   throw cxE('쓸 수 없는 글자예요: ' + ch);
  }
  let p = 0; const peek = () => T[p], isO = v => T[p] && T[p].t === 'o' && T[p].v === v;
  const startsAtom = () => T[p] && (T[p].t === 'n' || T[p].t === 'a' || (T[p].t === 'o' && T[p].v === '('));
  function atom(){
   const t = T[p]; if (!t) throw cxE('수식이 끝나지 않았어요');
   if (t.t === 'n'){ p++; return cx(t.v); }
   if (t.t === 'o' && t.v === '('){ p++; const v = expr(); if (!isO(')')) throw cxE('괄호를 닫아 주세요'); p++; return v; }
   if (t.t === 'a'){ p++; if (FN[t.v] && isO('(')){ p++; const v = expr(); if (!isO(')')) throw cxE('괄호를 닫아 주세요'); p++; if (v.n) throw Object.assign(cxE('식을 풀 수 없어요'), {nonRat: 1, fn: t.v}); return FN[t.v](v); } if (vars && vars[t.v]) return vars[t.v]; if (CONST[t.v]) return CONST[t.v](); throw cxE('모르는 이름이에요: ' + t.v); }
   throw cxE('수식을 확인해 주세요');
  }
  function signedPow(){ if (isO('-')){ p++; const v = signedPow(); return neg(v); } if (isO('+')){ p++; return signedPow(); } return power(); }
  function power(){ const b = atom(); if (isO('^')){ p++; return op.pow(b, signedPow()); } return b; }
  function polar(){ let v = power(); while (isO('∠')){ p++; const th = re(signedPow()) * A; v = op.mul(v, cx(snap(Math.cos(th)), snap(Math.sin(th)))); } return v; }
  function unary(){ if (isO('-')){ p++; const v = unary(); return neg(v); } if (isO('+')){ p++; return unary(); } return polar(); }
  function term(){ let v = unary(); for (;;){ if (isO('*')){ p++; v = op.mul(v, unary()); } else if (isO('/')){ p++; v = op.div(v, unary()); } else if (startsAtom()) v = op.mul(v, polar()); else return v; } }
  function expr(){ let v = term(); for (;;){ if (isO('+')){ p++; v = op.add(v, term()); } else if (isO('-')){ p++; v = op.sub(v, term()); } else return v; } }
  const v = expr(); if (p < T.length) throw cxE(isO(')') ? '여는 괄호가 없어요' : '수식을 확인해 주세요');
  if (v.n) return v;
  if (!isFinite(v.r) || !isFinite(v.i)) throw cxE('계산할 수 없어요');
  const sc = Math.max(Math.abs(v.r), Math.abs(v.i)); return cx(Math.abs(v.r) < 1e-12 * sc ? 0 : v.r, Math.abs(v.i) < 1e-12 * sc ? 0 : v.i);
 }
 const calcFmt = x => { if (x === 0) return '0'; const a = Math.abs(x); if (a >= 1e10 || a < 1e-6) return x.toExponential(6).replace(/\.?0+e/, 'e').replace('e+', 'E').replace('e', 'E'); return String(Number(x.toPrecision(10))); };
 function calcRun(src, deg, ans){   /* → {main, polar, val} */
  let v; try { v = calcEval(src, deg, ans); } catch(e){ throw e && e.calc ? e : cxE('수식을 확인해 주세요'); }
  if (!v.i) return {main: calcFmt(v.r), polar: '', val: v};
  const main = v.r ? calcFmt(v.r) + (v.i < 0 ? ' − j' : ' + j') + calcFmt(Math.abs(v.i)) : (v.i < 0 ? '−j' : 'j') + calcFmt(Math.abs(v.i));
  const th = cxArg(v) / (deg ? Math.PI / 180 : 1), ang = Math.abs(th) < 1e-12 ? 0 : th;
  return {main, polar: calcFmt(cxAbs(v)) + ' ∠ ' + calcFmt(Number(ang.toPrecision(10))) + (deg ? '°' : ' rad'), val: v};
 }

 let calcAns = cx(0);
 /* ---------- 🧩 풀이 노트의 방정식 (v3.292, 사용자 요청: 2*x=4 → x = 2) ----------
    식을 x의 유리식(다항식/다항식)으로 계산해 분자의 근을 구함 · cos(θ)=0.8, 2^x=8처럼 유리식이 아니면 부호가 바뀌는 곳을 찾아 좁힘 */
 const pAdd = (a, b, k) => { const o = []; for (let i = 0; i < Math.max(a.length, b.length); i++){ const x = a[i] || cx(0), y = b[i] || cx(0), f = (u, v) => { const t = u + k * v; return Math.abs(t) <= 1e-13 * (Math.abs(u) + Math.abs(v)) ? 0 : t; }; o.push(cx(f(x.r, y.r), f(x.i, y.i))); } while (o.length > 1 && !o[o.length - 1].r && !o[o.length - 1].i) o.pop(); return o; };
 const pMul = (a, b) => { let o = [cx(0)]; a.forEach((x, i) => { o = pAdd(o, Array(i).fill(cx(0)).concat(b.map(y => cxMul(x, y))), 1); }); return o; };
 const pVal = (p, x) => p.reduceRight((v, c) => cxAdd(cxMul(v, x), c), cx(0));
 const rfUp = a => a.n ? a : {n: [a], d: [cx(1)]}, rfLow = a => a.n.length === 1 && a.d.length === 1 ? cxDiv(a.n[0], a.d[0]) : a;
 const rfOp = (plain, f) => (a, b) => !a.n && !b.n ? plain(a, b) : rfLow(f(rfUp(a), rfUp(b)));
 const RF_OPS = {
  add: rfOp(cxAdd, (a, b) => ({n: pAdd(pMul(a.n, b.d), pMul(b.n, a.d), 1), d: pMul(a.d, b.d)})),
  sub: rfOp(cxSub, (a, b) => ({n: pAdd(pMul(a.n, b.d), pMul(b.n, a.d), -1), d: pMul(a.d, b.d)})),
  mul: rfOp(cxMul, (a, b) => ({n: pMul(a.n, b.n), d: pMul(a.d, b.d)})),
  div: rfOp(cxDiv, (a, b) => { if (b.n.length === 1 && !cxAbs(b.n[0])) throw cxE('0으로 나눌 수 없어요'); return {n: pMul(a.n, b.d), d: pMul(a.d, b.n)}; }),
  pow: (a, b) => { if (!a.n && !b.n) return cxPow(a, b); if (b.n || !cxReal(b) || !Number.isInteger(b.r) || Math.abs(b.r) > 8) throw Object.assign(cxE('식을 풀 수 없어요'), {nonRat: 1});
   let v = cx(1); for (let i = 0; i < Math.abs(b.r); i++) v = RF_OPS.mul(v, a); return b.r < 0 ? RF_OPS.div(cx(1), v) : v; }
 };
 function pRoots(p){
  p = p.slice(); const out = []; while (p.length > 1 && !cxAbs(p[0])){ if (!out.length) out.push(cx(0)); p.shift(); }
  const n = p.length - 1; if (n < 1) return out;
  if (n === 1) return out.concat(cxDiv(cx(-p[0].r, -p[0].i), p[1]));
  if (n === 2){
   const [c, b, a] = p, bb = cxMul(b, b), ac = cxMul(cx(4), cxMul(a, c)); let D = cxSub(bb, ac); if (cxAbs(D) <= 1e-13 * (cxAbs(bb) + cxAbs(ac))) D = cx(0);
   if (!cxAbs(D)) return out.concat(cxDiv(cx(-b.r, -b.i), cxMul(cx(2), a)));
   const s = cxReal(D) ? (D.r >= 0 ? cx(Math.sqrt(D.r)) : cx(0, Math.sqrt(-D.r))) : cxSqrt(D), u = cxAdd(b, s), v = cxSub(b, s), q = cxMul(cx(-.5), cxAbs(u) >= cxAbs(v) ? u : v);   /* 비슷한 수끼리 빼지 않는 쪽 */
   return out.concat(cxDiv(q, a), cxDiv(c, q));
  }
  /* 3차 이상: 모든 근을 함께 좁힘(Durand–Kerner) → 붙어 있는 근은 하나로 */
  const sc = Math.pow(cxAbs(p[0]) / cxAbs(p[n]), 1 / n), m = p.map((c, i) => cxDiv(cxMul(c, cx(Math.pow(sc, i - n))), p[n]));
  let z = Array.from({length: n}, (_, i) => cxPow(cx(.4, .9), cx(i)));
  for (let k = 0; k < 400; k++){ let mv = 0; z = z.map((x, i) => { let d = cx(1); z.forEach((y, j) => { if (j !== i) d = cxMul(d, cxSub(x, y)); }); if (!cxAbs(d)) return cxAdd(x, cx(1e-6, 1e-6)); const e = cxDiv(pVal(m, x), d); mv = Math.max(mv, cxAbs(e)); return cxSub(x, e); }); if (mv < 1e-15) break; }
  const gs = []; z.forEach(x => { const g = gs.find(y => cxAbs(cxSub(y[0], x)) < 1e-3); if (g) g.push(x); else gs.push([x]); });
  return out.concat(gs.map(g => { const t = g.reduce((a, b) => cxAdd(a, b)), r = t.r / g.length, i = t.i / g.length, e = (g.length > 1 ? 1e-6 : 1e-10) * Math.hypot(r, i); return cx((Math.abs(r) < e ? 0 : r) * sc, (Math.abs(i) < e ? 0 : i) * sc); }));
 }
 const NOTE_FN = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sqrt', 'exp', 'ln', 'log', 'abs', 'arg', 'conj'];
 /* 식에서 글자(미지수) 찾기 → {t: 글자를 zq0, zq1…로 바꾼 식, names} · I(전류)와 i는 미지수, 허수는 j만 */
 function noteVars(src){
  const names = []; let t = '', k = 0;
  while (k < src.length){
   const rest = src.slice(k); let m = rest.match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/); if (m){ t += m[0]; k += m[0].length; continue; }
   m = rest.match(/^[A-Za-z\u0370-\u03ff]+/); if (!m){ t += src[k++]; continue; }
   const w = m[0], lw = w.toLowerCase(); if (['pi', 'π', 'j', 'ans'].includes(lw) || (NOTE_FN.includes(lw) && /^\s*\(/.test(rest.slice(w.length)))){ t += w; k += w.length; continue; }
   const sub = rest.slice(w.length).match(/^(?:_\{?[A-Za-z0-9]+\}?|\d+)/), nm = w + (sub ? sub[0].replace(/[_{}]/g, '') : ''); k += w.length + (sub ? sub[0].length : 0);
   if (!names.includes(nm)) names.push(nm); t += '(' + ZQ[Math.min(names.indexOf(nm), 9)] + ')';
  }
  return {t, names};
 }
 const ZQ = 'abcdefghij'.split('').map(c => 'zq' + c);
 const f4 = x => calcFmt(Number(x.toPrecision(4))).replace(/-/g, '−');   /* 노트의 답은 유효숫자 4자리 */
 const f4p = v => v.i ? f4(cxAbs(v)) + '∠' + f4(cxArg(v) * 180 / Math.PI) + '°' : f4(v.r);
 const f4c = v => !v.i ? f4(v.r) : (v.r ? f4(v.r) + (v.i < 0 ? ' − ' : ' + ') : v.i < 0 ? '−' : '') + 'j' + (Math.abs(Math.abs(v.i) - 1) < 1e-9 ? '' : f4(Math.abs(v.i)));
 /* 유리식이 아닌 방정식: 실수 범위에서 찾기. 삼각함수 속 미지수는 0~360°만 */
 function noteScan(L, R, trig){
  const F = x => { try { const v = {zqa: cx(x)}, a = calcEval(L, true, null, v), b = calcEval(R, true, null, v); return a.i || b.i ? NaN : a.r - b.r; } catch(e) { return NaN; } };
  const xs = []; if (trig) for (let i = 0; i <= 360; i++) xs.push(i); else { for (let k = 240; k >= -240; k--) xs.push(-Math.pow(10, k / 20)); xs.push(0); for (let k = -240; k <= 240; k++) xs.push(Math.pow(10, k / 20)); }
  const fs = xs.map(F), out = [];
  xs.forEach((x, i) => {
   if (fs[i] === 0){ if (fs[i - 1] !== 0 && fs[i + 1] !== 0) out.push(x); return; }
   if (!i || !(fs[i - 1] * fs[i] < 0)) return;
   let a = xs[i - 1], b = x, fa = fs[i - 1]; for (let k = 0; k < 100; k++){ const m = (a + b) / 2, fm = F(m); if (!(fm * fa <= 0)){ a = m; fa = fm; } else b = m; }
   if (Math.abs(F(b)) <= 1e-6 * Math.max(Math.abs(fs[i - 1]), Math.abs(fs[i]))) out.push(b);   /* tan처럼 끊어지며 부호만 바뀌는 곳은 뺌 */
  });
  return out.filter(x => !trig || x < 360);
 }
 /* 노트 한 줄 → {out: 답 칸에 쓸 글, eq: 방정식·글자식(누르면 노트에서 고침), info: 답이 아닌 안내} */
 function noteCalc(ex){
  const parts = String(ex).replace(/Ω/g, '').replace(/\s*=\s*$/, '').split('='); if (parts.length > 2) throw cxE('=는 한 줄에 하나만 써 주세요');
  const {t, names} = noteVars(parts.join('=')), [L, R] = t.split('=');
  if (R === undefined){ if (names.length) return {out: '=가 있으면 풀어요', eq: true, info: true}; return {out: '= ' + f4p(calcRun(L, true, calcAns).val), eq: false}; }
  if (!names.length){ const a = calcRun(L, true, calcAns).val, b = calcRun(R, true, calcAns).val; return cxAbs(cxSub(a, b)) <= 1e-3 * Math.max(cxAbs(a), cxAbs(b)) ? {out: '✓ 맞아요', eq: true} : {out: '✕ 왼쪽은 ' + f4p(a), eq: true}; }
  if (names.length > 1){ calcEval(L, true, calcAns, Object.fromEntries(ZQ.map(z => [z, cx(1.7)]))); calcEval(R, true, calcAns, Object.fromEntries(ZQ.map(z => [z, cx(1.7)]))); return {out: '모르는 글자 ' + names.length + '개', eq: true, info: true}; }
  const nm = names[0], lone = v => v.trim() === '(zqa)', has = v => v.includes('zqa');
  if (lone(L) && !has(R)) return {out: '= ' + f4p(calcRun(R, true, calcAns).val), eq: true};   /* Γ = (150−50)/(150+50) */
  let N = null, trig = false; const vars = {zqa: {n: [cx(0), cx(1)], d: [cx(1)]}};
  try { N = rfUp(RF_OPS.sub(calcEval(L, true, calcAns, vars, RF_OPS), calcEval(R, true, calcAns, vars, RF_OPS))); } catch(e) { if (!e.nonRat) throw e; trig = ['sin', 'cos', 'tan'].includes(e.fn); }
  let rs;
  if (N){
   if (N.n.length === 1) return {out: cxAbs(N.n[0]) ? '답이 없어요' : nm + '는 아무 값이나', eq: true};
   if (N.n.length > 13) throw cxE('차수가 너무 높아요');
   rs = pRoots(N.n).filter(x => cxAbs(pVal(N.d, x)) > 1e-9 * N.d.reduce((a, c, i) => a + cxAbs(c) * Math.pow(cxAbs(x), i), 0));   /* 분모가 0이 되는 근은 뺌 */
   if (!rs.length) return {out: '답이 없어요', eq: true};
   if (rs.length === 1) return {out: nm + ' = ' + f4p(rs[0]), eq: true};
  } else { rs = noteScan(L, R, trig).map(x => cx(x)); if (!rs.length) throw cxE('답을 찾지 못했어요'); }
  rs.sort((a, b) => a.r - b.r || b.i - a.i);
  if (rs.length === 2 && cxAbs(cxAdd(rs[0], rs[1])) <= 1e-9 * cxAbs(rs[0])) return {out: nm + ' = ±' + f4c(rs[0].i ? rs.find(x => x.i > 0) : rs[1]), eq: true};
  return {out: nm + ' = ' + rs.slice(0, 6).map(f4c).join(', ') + (rs.length > 6 ? ' …' : '') + (trig ? ' (0~360°)' : ''), eq: true};
 }
 /* 공학계산기 패널 만들기 — 필기 문제 창과 레벨 탭 평가 창이 같이 쓴다. o.toMemo(글): 「📋 메모에」 버튼(없으면 안 보임), o.onToggle(열림): 열고 닫을 때 */
 function calcPanel(o){
  o = o || {};
  const cb = document.createElement('button'); cb.type = 'button'; cb.className = 'qz-cb'; cb.textContent = '🧮 계산기';
  const calc = document.createElement('div'); calc.className = 'qz-calc'; calc.hidden = true;
  const cd = document.createElement('input'); cd.className = 'cd'; cd.type = 'text'; cd.setAttribute('inputmode', 'none'); cd.autocomplete = 'off'; cd.spellcheck = false; cd.placeholder = '수식  예) 0.8×√(40×90)   100∠30';
  const cr = document.createElement('div'); cr.className = 'cr'; const ck = document.createElement('div'); ck.className = 'ck';
  const chd = document.createElement('div'); chd.className = 'chd'; { const t = document.createElement('span'); t.textContent = '🧮 계산기'; const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕ 닫기'; x.onclick = () => { cb.click(); }; chd.append(t, x); }
  calc.append(chd, cd, cr, ck);
  let calcDeg = (() => { try { return localStorage.getItem('orbital_calc_deg') !== 'rad'; } catch(e) { return true; } })(), calcFresh = false, calcLast = null;
  const showRes = (r, err) => { cr.innerHTML = ''; calcLast = r || null; if (err){ const e = document.createElement('span'); e.className = 'err'; e.textContent = '⚠ ' + err; cr.append(e); return; } if (!r) return;
   if (r.polar){ const sm = document.createElement('small'); sm.textContent = r.polar; cr.append(sm); } const m = document.createElement('span'); m.textContent = '= ' + r.main; cr.append(m);
   if (o.toMemo){ const tm = document.createElement('button'); tm.type = 'button'; tm.className = 'tomemo'; tm.textContent = '📋 메모에'; tm.onclick = () => o.toMemo(r.main + (r.polar ? ' (' + r.polar + ')' : '')); cr.append(tm); } };
  const upd = () => { const v = cd.value.trim(); if (!v){ showRes(null); return; } try { showRes(calcRun(v, calcDeg, calcAns)); } catch(e) { showRes(null); } };
  /* v3.233: 커서 위치를 직접 기억 — 입력칸을 누르지 않은 채 버튼만 누르면 일부 휴대폰(삼성 인터넷)에서 selectionStart가 늘 0이라 글자가 거꾸로 쌓였음 */
  let car = null; const carSet = () => { try { car = document.activeElement === cd ? cd.selectionStart : car; } catch(e) {} };
  ['click', 'keyup', 'select'].forEach(ev => cd.addEventListener(ev, carSet));
  const carGet = () => { const L = cd.value.length; return car == null || car > L ? L : car; };
  const ins = (t, isOp) => { if (calcFresh){ cd.value = isOp ? 'Ans' : ''; calcFresh = false; car = null; } const a = carGet(); cd.value = cd.value.slice(0, a) + t + cd.value.slice(a); car = a + t.length; try { cd.setSelectionRange(car, car); } catch(e) {} upd(); };
  const back = () => { calcFresh = false; const a = carGet(); if (a > 0){ const m = cd.value.slice(0, a).match(/(?:[a-z]+\(|√\(|Ans)$/), n = m ? m[0].length : 1; cd.value = cd.value.slice(0, a - n) + cd.value.slice(a); car = a - n; try { cd.setSelectionRange(car, car); } catch(e) {} } upd(); };
  const eq = () => { const v = cd.value.trim(); if (!v) return; try { const r = calcRun(v, calcDeg, calcAns); calcAns = r.val; calcFresh = true; showRes(r); } catch(e) { showRes(null, e.message); } };
  const KEYS = [['deg', 'fn'], ['sin(', 'fn'], ['cos(', 'fn'], ['tan(', 'fn'], ['(', 'op'], [')', 'op'],
   ['asin(', 'fn'], ['acos(', 'fn'], ['atan(', 'fn'], ['√(', 'fn', '√'], ['^2', 'op', 'x²', 1], ['^', 'op', '^', 1],
   ['log(', 'fn'], ['ln(', 'fn'], ['exp(', 'fn', 'eˣ'], ['π', 'fn'], ['j', 'fn'], ['∠', 'op', '∠', 1],
   ['7'], ['8'], ['9'], ['÷', 'op', '÷', 1], ['bs', 'op', '⌫'], ['ac', 'op', 'AC'],
   ['4'], ['5'], ['6'], ['×', 'op', '×', 1], ['E', 'fn', 'EE'], ['Ans', 'fn'],
   ['1'], ['2'], ['3'], ['−', 'op', '−', 1], ['^(-1)', 'fn', '1/x', 1], ['abs(', 'fn', 'abs'],
   ['0'], ['.'], ['-', 'fn', '(−)'], ['+', 'op', '+', 1], ['=', 'eq', '=']];
  KEYS.forEach(([k, cls, lab, isOp]) => { const b = document.createElement('button'); b.type = 'button'; if (cls) b.className = cls; b.textContent = lab || k;
   if (k === 'deg'){ const paint = () => { b.textContent = calcDeg ? 'DEG' : 'RAD'; }; paint(); b.onclick = () => { calcDeg = !calcDeg; try { localStorage.setItem('orbital_calc_deg', calcDeg ? 'deg' : 'rad'); } catch(e) {} paint(); upd(); }; }
   else if (k === 'bs') b.onclick = back; else if (k === 'ac') b.onclick = () => { cd.value = ''; calcFresh = false; car = null; showRes(null); }; else if (k === '=') b.onclick = eq; else b.onclick = () => ins(k, !!isOp);
   ck.append(b); });
  cd.addEventListener('input', () => { calcFresh = false; upd(); }); cd.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); eq(); } });
  /* v3.275: 계산기를 다시 켤 때는 빈 칸에서 시작(사용자 요청) — 켜 둔 채 문제를 넘기면 쓰던 식은 그대로 */
  const clear = () => { cd.value = ''; calcFresh = false; car = null; showRes(null); };
  cb.onclick = () => { calc.hidden = !calc.hidden; cb.classList.toggle('on', !calc.hidden); if (!calc.hidden){ clear(); upd(); } if (o.onToggle) o.onToggle(!calc.hidden); };
  /* 창을 새로 열 때: 닫고 비움 */
  const reset = () => { clear(); if (!calc.hidden){ calc.hidden = true; cb.classList.remove('on'); if (o.onToggle) o.onToggle(false); } };
  /* v3.276: 풀이 노트의 답을 누르면 식을 계산기로 — 꺼져 있으면 켜고(빈 칸) 식을 넣음 */
  const setExpr = t => { if (calc.hidden) cb.click(); cd.value = t; calcFresh = false; car = null; upd(); try { calc.scrollIntoView({block: 'nearest', behavior: 'smooth'}); } catch(e) {} };
  return {btn: cb, panel: calc, reset, setExpr};
 }
 /* ---------- ✍ 풀이 노트 (v3.276, 사용자 요청): S펜으로 쓰면 펜을 뗀 1초 뒤 AI가 줄마다 글씨를 읽고(/api/gas readMath), 계산은 calcRun이 함 ----------
    손바닥 막기: 펜을 한 번 쓰면 그 뒤로 손가락은 무시 · 줄 나누기: 획을 위아래 간격으로 묶음(위아래로 쓴 분수도 한 줄) · 창을 닫으면 지움 */
 function notePanel(o){
  o = o || {};
  const nb = document.createElement('button'); nb.type = 'button'; nb.className = 'qz-cb'; nb.textContent = '✍ 노트';
  const box = document.createElement('div'); box.className = 'qz-note'; box.hidden = true;
  const hd = document.createElement('div'); hd.className = 'nh'; const tt = document.createElement('span'); tt.textContent = '✍ 풀이 노트';
  const mk = (t, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = fn; return b; };
  const pad = document.createElement('div'); pad.className = 'npad'; const cv = document.createElement('canvas'); const lay = document.createElement('div'); lay.className = 'nlay'; pad.append(cv, lay);
  const tip = document.createElement('div'); tip.className = 'ntip'; tip.textContent = '펜을 떼면 1초 뒤에 AI가 읽은 식으로 바꿔 답과 함께 보여 줘요 · 2x=4처럼 쓰면 x를 구해요 · 식이 틀렸으면 눌러서 고치세요 · 되돌리기를 누르면 손글씨가 다시 보여요';
  let strokes = [], cur = null, penSeen = false, W = 0, H = 0, dpr = 1, timer = 0, gen = 0, res = {};   /* res[서명] = {st:'wait'|'ok'|'err', ex, out} */
  const g = cv.getContext('2d');
  const size = () => { const w = pad.clientWidth || 320; dpr = Math.min(2, window.devicePixelRatio || 1); W = w; H = 300; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; draw(); };
  const line = (c, s) => { c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#1a3f8a'; c.beginPath(); s.p.forEach((q, i) => { c.lineWidth = 1.2 + 2.2 * (q[2] || .5); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); if (s.p.length === 1) c.lineTo(s.p[0][0] + .1, s.p[0][1]); c.stroke(); };
  function draw(){ g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); const h = strokes.length && Object.keys(res).length ? hidden() : null; strokes.forEach(s => { if (!h || !h.has(s.id)) line(g, s); }); if (cur) line(g, cur); }
  const bb = s => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; s.p.forEach(q => { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); }); return [a, b, c, d]; };
  /* 획을 줄로 묶기: 위아래 범위가 겹치거나 14px 안이면 같은 줄 */
  function groups(){
   const it = strokes.map((s, i) => ({i, b: bb(s)})).sort((x, y) => x.b[1] - y.b[1]), out = [];
   it.forEach(x => { const L = out[out.length - 1]; if (L && x.b[1] <= L.b[3] + 14){ L.ids.push(x.i); L.b = [Math.min(L.b[0], x.b[0]), Math.min(L.b[1], x.b[1]), Math.max(L.b[2], x.b[2]), Math.max(L.b[3], x.b[3])]; } else out.push({ids: [x.i], b: x.b.slice()}); });
   out.forEach(L => { L.sig = L.ids.map(i => strokes[i].id).sort((a, b) => a - b).join(','); }); return out;
  }
  /* v3.277: 읽은 줄은 손글씨를 감추고 AI가 이해한 식을 반듯하게 써서 답과 함께 보여 줌(사용자 요청 — 삐뚤빼뚤한 글씨를 AI가 맞게 읽었는지 확인) · 누르면 계산기로 고침 */
  const pretty = ex => String(ex).replace(/sqrt\(/g, '√(').replace(/√\((\d+(?:\.\d+)?|pi)\)/g, '√$1').replace(/\bpi\b/g, 'π').replace(/(\d)[eE]\+?(-?\d+)/g, '$1×10^$2').replace(/\*/g, ' × ').replace(/\//g, ' ÷ ').replace(/([0-9A-Za-z\u0370-\u03ff)])\s*-\s*/g, '$1 − ').replace(/([=(^])\s*-/g, '$1−').replace(/\+/g, ' + ').replace(/\s*=\s*/g, ' = ').replace(/∠\s*-/g, '∠−').replace(/\^\(?(-?\d+)\)?/g, (m, d) => d.replace(/-/g, '⁻').replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])).replace(/\s+/g, ' ').trim();
  const hidden = () => { const h = new Set(); groups().forEach(L => { const r = res[L.sig]; if (r && r.st === 'ok') L.ids.forEach(i => h.add(strokes[i].id)); }); return h; };
  function paintRes(){
   lay.innerHTML = ''; groups().forEach(L => { const r = res[L.sig]; if (!r) return;
    const b = document.createElement('button'); b.type = 'button'; const top = Math.max(2, (L.b[1] + L.b[3]) / 2 - 16);
    if (r.st === 'ok'){ b.className = 'ntyped'; const e = document.createElement('span'); e.textContent = pretty(r.ex); const a = document.createElement('b'); a.textContent = r.out; if (r.info) a.className = 'info'; b.append(e, a); b.style.top = top + 'px'; b.style.left = Math.max(4, Math.min(L.b[0], W - 160)) + 'px'; b.title = '눌러서 고치기'; }
    else { b.className = 'nres' + (r.st === 'wait' ? ' wait' : ' bad'); b.textContent = r.st === 'wait' ? '✍ 읽는 중…' : r.ex ? '⚠ ' + pretty(r.ex) : '⚠ 못 읽음';
     const right = Math.min(W - 8, L.b[2] + 10); b.style.top = top + 'px'; if (right + 130 < W) b.style.left = right + 'px'; else { b.style.right = '6px'; b.classList.add('over'); } }
    if (r.ex) b.onclick = () => { if (!r.eq && o.toCalc) o.toCalc(r.ex); else edit(L, r.ex, top); };
    lay.append(b); if (r.st === 'ok'){ if (b.scrollWidth > W - 8) b.classList.add('small'); b.style.left = Math.max(4, Math.min(L.b[0], W - 4 - b.offsetWidth)) + 'px'; } });
   draw();
  }
  const solve = ex => { try { return Object.assign({st: 'ok', ex}, noteCalc(ex)); } catch(e) { return {st: 'err', ex, eq: /[=A-Za-z]/.test(ex)}; } };
  /* v3.292: 방정식은 계산기로 보낼 수 없으니 그 자리에서 고침 */
  function edit(L, ex, top){
   const i = document.createElement('input'); i.type = 'text'; i.className = 'nedit'; i.value = ex; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('autocapitalize', 'off'); i.setAttribute('enterkeyhint', 'done'); i.setAttribute('aria-label', '식 고치기'); i.style.top = top + 'px';
   let done = false; const fin = ok => { if (done) return; done = true; const v = i.value.trim(); if (ok && v && v !== ex) res[L.sig] = solve(v); paintRes(); };
   i.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); fin(true); } else if (e.key === 'Escape'){ e.stopPropagation(); fin(false); } }); i.addEventListener('blur', () => fin(true));
   lay.append(i); i.focus();
  }
  /* 바뀐 줄만 그림으로 잘라 한 번에 보냄 */
  function read(){
   const u = aiUrl(), gs = groups().filter(L => !res[L.sig] || res[L.sig].st === 'wait'); if (!gs.length){ paintRes(); return; }
   if (!u){ gs.forEach(L => { res[L.sig] = {st: 'err', ex: ''}; }); paintRes(); toast('AI 주소가 없어요 · ⚙ 설정을 확인해 주세요', 3500); return; }
   const my = ++gen, imgs = gs.map(L => { const pd = 10, w = Math.max(20, L.b[2] - L.b[0] + pd * 2), h = Math.max(20, L.b[3] - L.b[1] + pd * 2), k = Math.min(1.5, 900 / w), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, k, (pd - L.b[0]) * k, (pd - L.b[1]) * k); L.ids.forEach(i => line(x, strokes[i])); return c.toDataURL('image/jpeg', .8).split(',')[1]; });
   gs.forEach(L => { res[L.sig] = {st: 'wait'}; }); paintRes();
   fetch(u, {method: 'POST', body: JSON.stringify({action: 'readMath', images: imgs})}).then(r => r.json()).then(d => {
    if (my !== gen) return; if (!d || d.err || !Array.isArray(d.lines)) throw new Error((d && d.err) || '');
    gs.forEach((L, i) => { const ex = String(d.lines[i] || '').trim(); if (!ex){ res[L.sig] = {st: 'err', ex: ''}; return; } res[L.sig] = solve(ex); });
    paintRes();
   }).catch(e => { if (my !== gen) return; gs.forEach(L => { delete res[L.sig]; }); paintRes(); toast('글씨를 읽지 못했어요' + (e && e.message ? ' · ' + e.message : '') + ' · 한 획 더 쓰면 다시 읽어요', 4000); });
  }
  const later = () => { clearTimeout(timer); timer = setTimeout(read, 1000); };
  let sid = 0; const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e.pointerType === 'pen' ? (e.pressure || .5) : .5]; };
  cv.addEventListener('pointerdown', e => { if (e.pointerType === 'pen') penSeen = true; else if (penSeen && e.pointerType === 'touch') return;   /* 펜을 쓴 뒤로는 손가락·손바닥 무시 */
   e.preventDefault(); clearTimeout(timer); try { cv.setPointerCapture(e.pointerId); } catch(x) {} cur = {id: ++sid, pid: e.pointerId, p: [pt(e)]}; draw(); });
  cv.addEventListener('pointermove', e => { if (!cur || e.pointerId !== cur.pid) return; e.preventDefault(); (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(x => cur.p.push(pt(x))); draw(); });
  const up = e => { if (!cur || e.pointerId !== cur.pid) return; strokes.push(cur); cur = null; draw(); paintRes(); later(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const clear = () => { strokes = []; cur = null; res = {}; gen++; clearTimeout(timer); draw(); paintRes(); };
  hd.append(tt, mk('↶ 되돌리기', () => { strokes.pop(); gen++; draw(); paintRes(); if (strokes.length) later(); }), mk('🗑 지우기', clear), mk('✕', () => nb.click()));
  box.append(hd, pad, tip);
  nb.onclick = () => { box.hidden = !box.hidden; nb.classList.toggle('on', !box.hidden); if (!box.hidden){ size(); try { box.scrollIntoView({block: 'nearest', behavior: 'smooth'}); } catch(e) {} } if (o.onToggle) o.onToggle(!box.hidden); };
  const reset = () => { clear(); penSeen = false; if (!box.hidden){ box.hidden = true; nb.classList.remove('on'); if (o.onToggle) o.onToggle(false); } };
  return {btn: nb, panel: box, reset};
 }
 /* 틀린 문제는 답을 고르는 순간 기록(검색·질문 기록)에 자동 저장 · 상세 설명이 오면 같은 기록에 덧붙임 */
 function dqRecBody(w){ const det = dq.detail && dq.detail[nz0(w.q)]; return ((w.im ? (w.c.some(x => x) ? w.c.map((x, i) => `${i + 1}. ${x}`).join('\n') + '\n(문제 원문 그림은 이 기록의 그림을 보세요)' : '(원문은 그림 문제예요 · 이 기록의 그림을 보세요)') : w.c.map((x, i) => `${i + 1}. ${x}`).join('\n')) + `\n\n정답: ${w.a}번` + (w.c[w.a - 1] ? ` (${w.c[w.a - 1]})` : '') + (w.e ? '\n\n' + w.e : '') + ((dq.notes && dq.notes[nz0(w.q)] || []).length ? '\n\n✍ 내 메모: ' + dq.notes[nz0(w.q)].join('\n✍ ') : '') + (det ? '\n\n── 상세 설명 ──\n' + det : '') + (w.real ? '\n\n(📜 실제 기출' + (w.y ? ' · ' + w.y : '') + ')' : '\n\n(🤖 AI 생성 문제 · 정답·수치 미검증)')).slice(0, 8000); }
 function dqSaveWrong(w){
  if (!dq.recIds) dq.recIds = {}; const k = nz0(w.q); if (dq.recIds[k] && recs.some(r => r.id === dq.recIds[k])) return false;
  const qt = ('📝 ' + w.q).slice(0, 2000); if (recs.some(r => r.q === qt)) return false;   /* 같은 문제가 이미 기록에 있으면 중복 저장 안 함 */
  const now = new Date().toISOString(), ch = w.ch || (dq.chs && dq.chs[0]) || {}, id = uid();
  recs.unshift({id, q: qt, a: dqRecBody(w), cat: {t: '전기기사', p: ch.p || '', s: ch.s || ''}, eng: 'gemini', created: now, updated: now, auto: false, keptId: '', im: w.im ? w.bid : ''});
  dq.recIds[k] = id; dqSave(); saveRecs(); return true;
 }
 /* 문제를 풀면서 적은 기억 메모: 그 문제의 기록(없으면 새로)에 붙임 */
 function dqAddNote(w, text){
  if (!dq.notes) dq.notes = {}; if (!dq.recIds) dq.recIds = {}; const k = nz0(w.q), now = new Date().toISOString(); (dq.notes[k] = dq.notes[k] || []).push(text.slice(0, 1000)); dqSave();
  const id = dq.recIds[k], mine = id && recs.find(x => x.id === id);
  const top = r => { r.updated = now; r.created = now; recs = [r].concat(recs.filter(x => x !== r)); saveRecs(); if (typeof renderGal === 'function') try { renderGal(); } catch(e) {} if (tab === 'mem') try { renderMem(); } catch(e) {} };
  if (mine){ mine.a = dqRecBody(w); top(mine); return; }
  const qt = ('📝 ' + w.q).slice(0, 2000), ex = recs.find(r => r.q === qt);
  if (ex){ ex.a = ((ex.a || '') + '\n\n✍ 내 메모: ' + text).slice(0, 8000); top(ex); return; }
  const ch = w.ch || (dq.chs && dq.chs[0]) || {}, nid = uid();
  recs.unshift({id: nid, q: qt, a: dqRecBody(w), cat: {t: '전기기사', p: ch.p || '', s: ch.s || ''}, eng: 'gemini', created: now, updated: now, auto: false, keptId: ''}); dq.recIds[k] = nid; dqSave(); top(recs[0]);
 }
 function dqSyncDetail(w){ const id = dq.recIds && dq.recIds[nz0(w.q)], r = id && recs.find(x => x.id === id); if (!r) return; r.a = dqRecBody(w); r.updated = new Date().toISOString(); saveRecs(); }
 function paintDaily(){
  const el = $('memQz'); if (!el) return; el.innerHTML = '';
  if (!themes.some(x => x.name === '전기기사' && x.topics.length)) return;
  const t = dqToday(), ready = !!dqNextGet(), busy = dqBusy();
  const nxTxt = ready ? '✓ 다음 문제 준비됨' : busy ? '⏳ 문제 불러오는 중' : dqPre.err ? '⚠ ' + dqPre.err : '';
  const strip = document.createElement('div'); strip.className = 'rev-strip';
  const tx = document.createElement('div'); tx.className = 'rev-tx'; tx.innerHTML = '<b>📝 오늘의 전기기사 필기</b><small></small>'; const sm = tx.querySelector('small');
  const mkBtn = (label, fn, pri) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (pri ? ' primary' : ''); b.textContent = label; b.onclick = fn; return b; };
  const act = document.createElement('div'); act.style.cssText = 'display:flex;flex-direction:column;gap:6px;align-items:stretch;flex:none';
  let fin = false;
  if (!t){
   fin = true; sm.textContent = '기출 ' + dqN() + '문제 · ' + (dqSubj().join(', ') || '여러 챕터를 골고루 섞어요') + (nxTxt ? ' · ' + nxTxt : '');
   act.append(mkBtn(busy && !ready ? '⏳ 준비 중…' : '문제 풀기', () => openDaily(), true));
  } else {
   const n = t.qs.length, done = t.picks.filter(x => x !== null && x !== undefined).length, ok = t.picks.filter((x, i) => x === t.qs[i].a - 1).length, over = !!t.stopped || done >= n; fin = over;
   sm.textContent = ((t.chs || []).map(c => c.s.replace(/^제\d+장\s*/, '')).join(' · ').slice(0, 40) || '') + ' · ' + (over ? ok + '/' + done + ' 정답' : done + '/' + n + ' 풀이') + (over && nxTxt ? ' · ' + nxTxt : '');
   act.append(mkBtn(over ? '결과 보기' : (done ? '이어 풀기' : '문제 풀기'), () => openDaily(), !over));
   if (over) act.append(mkBtn(ready ? '다음 세트 ▶' : busy ? '⏳ 준비 중…' : '다음 세트', () => dqGoNext(), ready));
  }
  strip.append(tx, act);
  /* v3.213: 레벨 탭 정리 — 풀던 세트가 없으면 큰 카드 대신 「➕ 더 풀기」 한 줄(평가 · 기출 · ⚙) */
  let compact = false;
  if (fin) try {   /* 처음 불릴 때 레벨 코드(mpEl 등)가 아직 준비 전이면 예전 카드 그대로 */
   const mc = mpEl('div', 'mp-ms lv-more'), row = mpEl('div', 'lv-chips'); mc.append(mpEl('b', '', '➕ 더 풀기'));
   const pb = mpBtn('chip', '⏰ 평가 5문제', () => mpRand('')); pb.disabled = !!mpBusy || !mpHas();
   const qb = mpBtn('chip', t ? (ready ? '📝 기출 다음 세트' : busy ? '📝 기출 ⏳' : '📝 기출 다음 세트') : (busy && !ready ? '📝 기출 ⏳' : '📝 기출 ' + dqN() + '문제'), () => t ? dqGoNext() : openDaily());
   const sb = mpBtn('chip' + (dqOptOpen ? ' on' : ''), '⚙', () => { dqOptOpen = !dqOptOpen; paintDaily(); }); sb.setAttribute('aria-label', '기출 문제 설정'); sb.title = '기출 문제 설정';
   row.append(pb, qb, sb); if (t) row.append(mpBtn('chip', '결과', () => openDaily()));
   mc.append(row); if (nxTxt && !ready) mc.append(mpEl('small', '', '기출 · ' + nxTxt)); el.append(mc);
   compact = true;
   if (dqOptOpen) el.append(mpEl('div', 'dq-tg', '기출 설정 · ' + dqN() + '문제 · ' + ({real: '기출 우선', only: '실제 기출만', ai: 'AI 문제만'})[dqSrc()] + ' · ' + (dqSubj().length ? '과목 ' + dqSubj().length + '개' : '전체 과목')));
  } catch(e) { el.querySelectorAll('.lv-more').forEach(x => x.remove()); }
  if (!compact) el.append(strip);
  const elTop = el; if (fin && !compact){ const tg = document.createElement('button'); tg.type = 'button'; tg.className = 'dq-tg'; tg.textContent = '⚙ 문제 설정 · ' + dqN() + '문제 · ' + ({real: '기출 우선', only: '실제 기출만', ai: 'AI 문제만'})[dqSrc()] + ' · ' + (dqSubj().length ? '과목 ' + dqSubj().length + '개' : '전체 과목') + (dqOptOpen ? ' ▴' : ' ▾'); tg.onclick = () => { dqOptOpen = !dqOptOpen; paintDaily(); }; elTop.append(tg); }
  if (fin && dqOptOpen){ const el = document.createElement('div'); el.className = 'dq-opt'; elTop.append(el);   /* 다음 세트의 문제 수: 3 · 5 · 10 — 바꾸면 뒤에서 새로 불러와요 */
   const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:6px;margin:-4px 2px 10px;font-size:12px;color:var(--muted)'; row.append(document.createTextNode(t ? '다음 세트 문제 수' : '문제 수'));
   [3, 5, 10].forEach(n => { const b = document.createElement('button'); b.type = 'button'; b.className = 'm-mini'; b.textContent = n + '문제'; if (n === dqN()){ b.style.cssText = 'border-color:#3aa0f0;color:#2a7fc0;font-weight:700'; } b.onclick = () => { if (n === dqN()) return; try { localStorage.setItem(DQ_NK, String(n)); } catch(e) {} paintDaily(); dqLater(); }; row.append(b); });
   el.append(row);
   { const r3 = document.createElement('div'); r3.style.cssText = 'display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin:-4px 2px 10px;font-size:12px;color:var(--muted)'; r3.append(document.createTextNode('출처')); const bn = dqBank().filter(dqUsable).length, miss = dqBank().filter(x => x && x.im && !IMGSET.has(x.id)).length;
    [['real', '📜 기출 우선 (' + bn + ')'], ['only', '📜 실제 기출만'], ['ai', '🤖 AI 문제만']].forEach(([v, lb]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'm-mini'; b.textContent = lb; if (v === dqSrc()) b.style.cssText = 'border-color:#3aa0f0;color:#2a7fc0;font-weight:700'; b.onclick = () => { if (v === dqSrc()) return; try { localStorage.setItem(DQ_SRC, v); } catch(e) {} paintDaily(); dqLater(); }; r3.append(b); });
    if (dqSrc() !== 'ai') [['', '전체'], ['전기기사', '기사'], ['산업기사', '산업기사']].forEach(([v, lb]) => { const n = v ? dqBank().filter(x => dqUsable(x) && x.k === v).length : bn; const b = document.createElement('button'); b.type = 'button'; b.className = 'm-mini'; b.textContent = lb + ' ' + n; if (v === dqKind()) b.style.cssText = 'border-color:#15803d;color:#15803d;font-weight:700'; b.onclick = () => { if (v === dqKind()) return; try { if (v) localStorage.setItem(DQ_KD, v); else localStorage.removeItem(DQ_KD); } catch(e) {} paintDaily(); dqLater(); }; r3.append(b); });
    const ib = document.createElement('button'); ib.type = 'button'; ib.className = 'm-mini'; ib.textContent = '📥 기출 가져오기'; ib.onclick = openBank; r3.append(ib); el.append(r3);
    if (bankReady && miss && dqSrc() !== 'ai'){ const h = document.createElement('div'); h.className = 'ghint'; h.style.cssText = 'margin:-4px 2px 10px;color:#a8741a'; h.textContent = '🖼 그림 문제 ' + miss + '개는 이 기기에 그림이 없어 빼고 출제해요 · 📥 기출 가져오기에서 JSON을 다시 고르면 그림이 채워져요'; el.append(h); }
    if (bankReady && dqSrc() === 'only' && !bn){ const h = document.createElement('div'); h.className = 'ghint'; h.style.cssText = 'margin:-4px 2px 10px;color:#c2410c'; h.textContent = dqBank().length ? '⚠ 쓸 수 있는 실제 기출이 0개예요 · 그림 문제의 그림이 이 기기에 없어요 · 📥로 기출 JSON 3개를 가져오세요' : '⚠ 저장된 실제 기출이 0개예요 · 📥로 기출 JSON 3개를 다시 가져오세요'; el.append(h); }
    if (bankReady && dqSrc() === 'real' && !bn){ const h = document.createElement('div'); h.className = 'ghint'; h.style.cssText = 'margin:-4px 2px 10px'; h.textContent = '실제 기출이 아직 없어서 지금은 AI 문제로 채워져요 · 📥로 내 기출 원문을 넣어 보세요'; el.append(h); } }
   const subs = dqSubjects();
   if (subs.length > 1){
    const r2 = document.createElement('div'); r2.style.cssText = 'display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin:-4px 2px 10px;font-size:12px;color:var(--muted)'; r2.append(document.createTextNode('과목'));
    const cur = dqSubj(), setSel = a => { try { localStorage.setItem(DQ_SK, JSON.stringify(a)); } catch(e) {} paintDaily(); dqLater(); };
    const chip = (label, on, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'm-mini'; b.textContent = label; if (on) b.style.cssText = 'border-color:#3aa0f0;color:#2a7fc0;font-weight:700'; b.onclick = fn; r2.append(b); };
    chip('전체', !cur.length, () => setSel([]));
    subs.forEach(sb => chip(sb, cur.includes(sb), () => { const a = cur.includes(sb) ? cur.filter(x => x !== sb) : cur.concat(sb); setSel(a.length === subs.length ? [] : a); }));
    el.append(r2);
   }
  }
 }
 function openDaily(){
  if (!bankReady){ toast('문제은행을 불러오는 중이에요 · 잠시 뒤 다시 눌러 주세요', 3500); return; }
  { const dr = dqDropMissing(); if (dr){ paintDaily(); if (!dq.qs.length){ toast('🖼 이 기기에 그림이 없는 문제 ' + dr + '개를 빼고 새 문제를 불러와요', 4500); dqGoNext(); return; } toast('🖼 이 기기에 그림이 없는 문제 ' + dr + '개는 빼고 풀어요', 4000); } }
  if (!dqToday()){ dqGoNext(); return; }
  document.querySelectorAll('.qzov').forEach(x => x.remove()); document.documentElement.classList.remove('qz-lock');
  const ov = document.createElement('div'); ov.className = 'qzov';
  const top = document.createElement('div'); top.className = 'qz-top'; const tt = document.createElement('b'); tt.textContent = '📝 오늘의 전기기사 필기'; const pg = document.createElement('small'); top.append(tt, pg);
  const note = document.createElement('div'); note.className = 'qz-note';
  const body = document.createElement('div'); body.className = 'qz-body'; const bar = document.createElement('div'); bar.className = 'qz-bar';
  /* 공학계산기 패널 */
  const {btn: cb, panel: calc, setExpr: calcSet} = calcPanel({toMemo: t => { mi.value += (mi.value && !/\s$/.test(mi.value) ? ' ' : '') + t; mi.dispatchEvent(new Event('input')); flash('메모 칸에 넣었어요'); }, onToggle: on => ov.classList.toggle('calc-on', on)});
  const {btn: nbt, panel: npn} = notePanel({toCalc: t => { if (calc.hidden) cb.click(); calcSet(t); }, onToggle: on => ov.classList.toggle('note-on', on)});
  top.append(nbt, cb); const placeCalc = () => {};
  /* 문제 풀면서 기억 메모 (앱 하단 입력창과 같은 모양) */
  const flashEl = document.createElement('div'); flashEl.className = 'qz-flash'; let flashT = 0; const flash = t => { flashEl.textContent = t; clearTimeout(flashT); flashT = setTimeout(() => { flashEl.textContent = ''; }, 2600); };
  const memo = document.createElement('form'); memo.className = 'chat-wrap qz-memo'; memo.hidden = true; let curQ = null;
  const mi = document.createElement('textarea'); mi.className = 'chat-input'; mi.rows = 1; mi.placeholder = '질문을 입력하고 등록하세요'; mi.setAttribute('enterkeyhint', 'enter'); mi.setAttribute('aria-label', '기억 메모');
  const mb = document.createElement('button'); mb.type = 'submit'; mb.className = 'send-btn empty'; mb.innerHTML = ICO.up; mb.setAttribute('aria-label', '등록');
  memo.append(mi, mb);
  mi.addEventListener('input', () => { mi.style.height = 'auto'; mi.style.height = Math.min(mi.scrollHeight, 120) + 'px'; mb.classList.toggle('empty', !mi.value.trim()); });
  mi.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229 && matchMedia('(pointer:fine)').matches){ e.preventDefault(); memo.requestSubmit ? memo.requestSubmit() : mb.click(); } });
  /* 적은 내용은 바로 '질문'으로 등록한다 (첫 줄=질문, 나머지 줄이 있으면 답). 답은 나중에 직접 쓰거나 AI에게 맡길 수 있다 */
  const ansEl = document.createElement('div'); ansEl.className = 'qz-ans'; let ansT = 0;
  const hideAns = () => { clearTimeout(ansT); ansEl.style.display = 'none'; ansEl.innerHTML = ''; };
  /* 등록한 질문과 답을 아래에 잠깐 보여 준다: 스크롤·글자 선택 가능, 만지지 않으면 45초 뒤 사라짐 */
  const showAns = rec => { if (!rec || !rec.a) return; ansEl.innerHTML = ''; const h = document.createElement('div'); h.className = 'qz-ans-h'; const t = document.createElement('span'); t.textContent = '🧠 ' + rec.q; const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', '닫기'); x.onclick = hideAns; h.append(t, x);
   const bd = document.createElement('div'); bd.className = 'qz-ans-b'; try { renderMd(bd, rec.a); } catch(e) { bd.textContent = rec.a; } const bar0 = document.createElement('div'); bar0.className = 'qz-ans-t'; ansEl.append(h, bd, bar0); ansEl.style.display = 'block';
   const arm = () => { clearTimeout(ansT); ansT = setTimeout(hideAns, 45000); bar0.style.transition = 'none'; bar0.style.transform = 'scaleX(1)'; void bar0.offsetWidth; bar0.style.transition = 'transform 45s linear'; bar0.style.transform = 'scaleX(0)'; };
   ['touchstart', 'pointerdown', 'scroll', 'wheel'].forEach(ev => bd.addEventListener(ev, arm, {passive: true})); arm(); };
  const actEl = document.createElement('div'); actEl.className = 'qz-act'; actEl.style.cssText = 'display:none;gap:8px;padding:0 14px 6px;flex-wrap:wrap'; let ansRec = null, actT = 0;
  const memoReset = () => { ansRec = null; mi.placeholder = '질문을 입력하고 등록하세요'; };
  const showAct = (rec, ctx) => {
   actEl.innerHTML = ''; actEl.style.display = 'flex'; clearTimeout(actT); actT = setTimeout(() => { if (ansRec === rec) return; actEl.style.display = 'none'; }, 90000);
   { const lab = document.createElement('div'); lab.style.cssText = 'flex:1 0 100%;font-size:12.5px;line-height:1.5;color:var(--tx-2);overflow-wrap:anywhere'; lab.textContent = '🧠 등록한 질문: ' + rec.q.slice(0, 90) + (rec.q.length > 90 ? '…' : ''); actEl.append(lab); }
   const mk = (t, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'm-mini'; b.textContent = t; b.onclick = fn; actEl.append(b); return b; };
   const wb = mk('✍ 답 직접 쓰기', () => { ansRec = rec; clearTimeout(actT); mi.placeholder = '“' + rec.q.slice(0, 24) + (rec.q.length > 24 ? '…' : '') + '”의 답을 적어 등록하세요'; wb.textContent = '✍ 답 쓰는 중 · 누르면 취소'; wb.onclick = () => { memoReset(); wb.textContent = '✍ 답 직접 쓰기'; actEl.style.display = 'none'; }; mi.focus(); });
   const ab = mk('🤖 AI에게 묻기', () => {
    ab.disabled = true; ab.textContent = '🤖 답을 쓰는 중…'; clearTimeout(actT);
    aiAnswer(rec.q, ctx ? '풀던 문제: ' + ctx.q + ' / 보기: ' + (ctx.c || []).map((x, i) => (i + 1) + '. ' + x).join(' / ') : '').then(r => {
     const cur = recs.find(x => x.id === rec.id); if (!cur) return; cur.a = r.answer; cur.updated = new Date().toISOString(); saveRecs(); if (tab === 'mem') try { renderMem(); } catch(e) {} try { renderGal(); } catch(e) {}
     actEl.style.display = 'none'; flash('🤖 AI가 답을 채웠어요 · 기록에서도 볼 수 있어요'); showAns(cur);
    }).catch(e => { ab.disabled = false; ab.textContent = '🤖 AI에게 묻기'; flash(e.message === 'NOURL' ? '⚙ 설정에서 구글 연동 URL을 먼저 저장해 주세요' : '⚠ AI 답을 받지 못했어요 · ' + String(e.message).slice(0, 40)); });
   });
  };
  memo.addEventListener('submit', e => {
   e.preventDefault(); const t = mi.value.trim(); if (!t || !curQ) return;
   const now = new Date().toISOString();
   if (ansRec){ const cur = recs.find(x => x.id === ansRec.id); if (cur){ cur.a = (cur.a ? cur.a + '\n\n' : '') + t.slice(0, 4000); cur.updated = now; saveRecs(); if (tab === 'mem') try { renderMem(); } catch(e) {} try { renderGal(); } catch(e) {} } actEl.style.display = 'none'; memoReset(); mi.value = ''; mi.style.height = 'auto'; mb.classList.add('empty'); flash('✍ 답을 채웠어요'); if (cur) showAns(cur); return; }
   const nl = t.indexOf('\n'), qT = (nl < 0 ? t : t.slice(0, nl)).trim().slice(0, 2000), aT = nl < 0 ? '' : t.slice(nl + 1).trim().slice(0, 8000), ch = curQ.ch || (dq.chs && dq.chs[0]) || {};
   const rec = {id: uid(), q: qT || t.slice(0, 2000), a: aT, cat: {t: '전기기사', p: ch.p || '', s: ch.s || ''}, eng: 'none', created: now, updated: now, auto: false, keptId: ''};
   recs.unshift(rec); saveRecs(); if (tab === 'mem') try { renderMem(); } catch(e) {} try { renderGal(); } catch(e) {}
   mi.value = ''; mi.style.height = 'auto'; mb.classList.add('empty'); flash('✍ 질문으로 등록했어요' + (ch.s ? ' · ' + ch.s : ''));
   if (!aT) showAct(rec, curQ); else showAns(rec);
  });
  ov.append(top, note, body, bar, flashEl, actEl, ansEl, memo, npn, calc); document.body.append(ov);
  const fitVV = () => { if (!ov.isConnected){ if (window.visualViewport){ visualViewport.removeEventListener('resize', fitVV); visualViewport.removeEventListener('scroll', fitVV); } return; }
   const vv = window.visualViewport, kb = vv && (window.innerHeight - vv.height) > 140;   /* 키보드가 올라온 경우만 */
   if (kb){ ov.style.top = vv.offsetTop + 'px'; ov.style.bottom = 'auto'; ov.style.height = vv.height + 'px'; } else { ov.style.top = ov.style.bottom = ov.style.height = ''; } try { placeCalc(); } catch(e) {} };
  if (window.visualViewport){ visualViewport.addEventListener('resize', fitVV); visualViewport.addEventListener('scroll', fitVV); } fitVV();
  document.documentElement.classList.add('qz-lock');
  ov.addEventListener('touchmove', e => { if (!e.target.closest || !e.target.closest('.qz-body, .chat-input, .qz-ans-b')) e.preventDefault(); }, {passive: false});
  const close = () => { dqHook = null; ov.remove(); document.documentElement.classList.remove('qz-lock'); document.removeEventListener('keydown', onKey); paintDaily(); }, onKey = e => { if (e.key === 'Escape') close(); }; document.addEventListener('keydown', onKey);
  const btn = (t, fn, pri) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (pri) b.className = 'pri'; b.onclick = fn; bar.append(b); return b; };
  function show(){
   dqHook = null; body.innerHTML = ''; bar.innerHTML = ''; memo.hidden = true; curQ = null; hideAns();
   const qs = dq.qs, idx0 = dq.picks.findIndex(x => x === null || x === undefined), idx = (idx0 < 0 || dq.stopped) ? qs.length : idx0;
   { const nR = qs.filter(x => x.real).length; note.textContent = '범위: ' + dq.chs.map(c => c.s).filter(Boolean).join(' · ') + ' · ' + (nR === qs.length ? '📜 실제 기출 문제예요' : nR ? '📜 실제 기출 ' + nR + '개 + 🤖 AI 문제 ' + (qs.length - nR) + '개 · 표시를 확인하세요' : '🤖 AI가 만든 문제라 정답·수치가 틀릴 수 있어요'); }
   if (idx >= qs.length){
    pg.textContent = ''; const ans0 = dq.picks.filter(x => x !== null && x !== undefined).length, wrong = qs.filter((q, i) => dq.picks[i] !== null && dq.picks[i] !== undefined && dq.picks[i] !== q.a - 1), ok = ans0 - wrong.length;
    memo.hidden = false; curQ = (wrong.length ? wrong[0] : qs[qs.length - 1]) || {q: '', c: [], ch: (dq.chs && dq.chs[0]) || {}};
    const m = document.createElement('div'); m.className = 'qz-msg'; m.innerHTML = `<b style="font-size:20px">${ok} / ${ans0} 정답</b><br>${wrong.length ? '틀린 문제 ' + wrong.length + '개는 기록에 저장했어요 · 오늘의 기억 복습에서 다시 볼 수 있어요' : '모두 맞혔어요 👏'}`; body.append(m);
    if (wrong.length){
     const CIR = ['①', '②', '③', '④', '⑤'], boxes = {}, wi = []; qs.forEach((q, i) => { const pk = dq.picks[i]; if (pk !== null && pk !== undefined && pk !== q.a - 1) wi.push(i); });
     const hd2 = document.createElement('div'); hd2.className = 'qz-note'; hd2.style.cssText = 'margin:4px 2px 10px'; hd2.textContent = '틀린 문제 ' + wi.length + '개 · 상세 설명 (설명은 AI가 써요) · 아래 입력창에 모르는 것을 적을 수 있어요 (문제 카드를 누르면 그 문제 기준)'; body.append(hd2);
     wi.forEach(i => { const q = qs[i], pk = dq.picks[i], card = document.createElement('div'); card.className = 'qz-wr';
      const h = document.createElement('h4'); h.textContent = (i + 1) + '번' + (q.ch && q.ch.s ? ' · ' + q.ch.s : '') + (q.real ? ' · 📜 실제 기출' + (q.y ? ' ' + q.y : '') : ' · 🤖 AI 문제'); const wq = document.createElement('div'); wq.className = 'wq'; wq.textContent = q.q; renderMath(wq); if (q.im) wq.append(imgEl(q.bid));
      const mine = document.createElement('div'); mine.className = 'wa no'; mine.textContent = pk < 0 ? '🤷 모르겠음' : '❌ 내 선택 ' + (CIR[pk] || '') + ' ' + (q.c[pk] || ''); renderMath(mine); const ans = document.createElement('div'); ans.className = 'wa ok'; ans.textContent = '⭕ 정답 ' + CIR[q.a - 1] + ' ' + q.c[q.a - 1]; renderMath(ans);
      const wd = document.createElement('div'); wd.className = 'wd'; boxes[i] = wd; card.append(h, wq, mine, ans, wd); body.append(card);
      card.addEventListener('click', ev => { if (ev.target.closest && ev.target.closest('button')) return; const sl = window.getSelection && window.getSelection(); if (sl && String(sl).length) return; curQ = q; body.querySelectorAll('.qz-wr').forEach(x => { x.style.outline = ''; }); card.style.outline = '2px solid #3aa0f0'; flash('📝 ' + (i + 1) + '번 문제 기준으로 메모해요'); }); });
     const put = (i, text) => { const wd = boxes[i]; if (!wd || !wd.isConnected) return; try { renderMd(wd, text); } catch(e) { wd.textContent = text; } };
     const waiting = i => { const wd = boxes[i]; if (wd && wd.isConnected) wd.textContent = '🤖 상세 설명을 만드는 중이에요…'; };
     const fail = (idxs, why) => idxs.forEach(i => { const wd = boxes[i]; if (!wd || !wd.isConnected) return; wd.textContent = '상세 설명을 받지 못했어요' + (why ? ' (' + why + ')' : '') + '\n'; const b = document.createElement('button'); b.type = 'button'; b.textContent = '🔄 다시 받기'; b.onclick = () => load(idxs); wd.append(b); wd.style.whiteSpace = 'pre-wrap'; });
     function load(idxs){
      const todo = idxs.filter(i => !(dq.detail && dq.detail[nz0(qs[i].q)])); idxs.forEach(i => { const c = dq.detail && dq.detail[nz0(qs[i].q)]; if (c) put(i, c); else waiting(i); });
      for (let k = 0; k < todo.length; k += 4){
       const grp = todo.slice(k, k + 4), list = grp.map(i => { const q = qs[i], pk = dq.picks[i]; return `${i + 1}번 [${(q.ch && q.ch.s) || ''}]\n문제: ${q.q}\n보기: ` + q.c.map((x, j) => `${CIR[j]} ${x}`).join(' / ') + `\n표시된 정답: ${CIR[q.a - 1]} ${q.c[q.a - 1]}\n내가 고른 답: ${pk < 0 ? '모르겠음(몰라서 고르지 않음 — 처음부터 쉽게 설명)' : (CIR[pk] || '?') + ' ' + (q.c[pk] || '')}` + (q.e ? `\n짧은 해설: ${q.e}` : ''); }).join('\n\n');
       const prompt = `당신은 전기기사 필기 전문 강사입니다. 아래는 제가 틀린 문제입니다. 문제마다 한국어로 상세하게 가르쳐 주세요.\n\n[문제마다 이 형식으로]\n### N번\n**핵심 개념**: 이 문제가 묻는 개념·공식\n**풀이**: 단계별로. 계산 문제는 식 → 대입 → 결과\n**내 답이 틀린 이유**: 내가 고른 보기가 왜 틀렸는지\n**다른 보기**: 나머지 보기의 오답 포인트를 한 줄씩\n**기억 팁**: 헷갈리지 않게 외우는 요령\n\n[규칙]\n- 각 문제는 반드시 '### N번'으로 시작합니다(N은 아래 문제 번호 그대로). 인사말·서론은 쓰지 않습니다.\n- 수식은 반드시 $...$ 안에 LaTeX로 씁니다(예: $\\sqrt{3}\\times E$, $V_L=\\sqrt{3}V_P$). $ 밖에는 \\sqrt·\\times 같은 명령을 쓰지 않습니다. 설명은 짧은 문장·줄바꿈으로 나눠 씁니다.\n- 표시된 정답을 기준으로 설명하되, 정답이 계산·이론과 어긋나 보이면 '⚠ 확인 필요'라고 짧게 밝혀 주세요.\n\n[틀린 문제]\n${list}`;
       const ask = pv => aiAsk(prompt, pv).catch(e => { if (e.message === 'NOURL' || pv === 'groq') throw e; return ask('groq'); });
       ask('claude').then(r => {
        const parts = r.answer.split(/^\s*#{2,4}\s*(\d+)\s*번[^\n]*$/m), got = {};
        for (let j = 1; j < parts.length; j += 2){ const n = parseInt(parts[j], 10) - 1, t = (parts[j + 1] || '').trim(); if (grp.includes(n) && t) got[n] = t; }
        if (!Object.keys(got).length && grp.length === 1) got[grp[0]] = r.answer.trim();
        if (!dq.detail) dq.detail = {};
        grp.forEach(i => { if (got[i]){ dq.detail[nz0(qs[i].q)] = got[i]; put(i, got[i]); dqSyncDetail(qs[i]); } }); dqSave();
        const miss = grp.filter(i => !got[i]); if (miss.length) fail(miss, '형식을 읽지 못함');
       }).catch(e => fail(grp, e.message === 'NOURL' ? '구글 연동 URL 없음' : String(e.message).slice(0, 60)));
      }
     }
     load(wi);
    }
    if (wrong.length && wrong.map(dqSaveWrong).some(Boolean) && tab === 'gal') renderGal();
    dqPrefetch(false);   /* 다 풀었으니 다음 세트를 뒤에서 미리 받아 둔다 */
    const nb = btn('🔄 한 세트 더', () => {
     if (dqApplyNext()){ paintDaily(); show(); return; }
     if (dqBusy()) dqPre.notify = true; else dqPrefetch(true);
     close(); toast('🤖 문제를 불러오는 중이에요 · 준비되면 알려드릴게요', 4500);
    }, true);
    const paintNb = () => { if (!nb.isConnected){ if (dqHook === paintNb) dqHook = null; return; } nb.textContent = dqNextGet() ? '▶ 다음 세트 시작' : dqBusy() ? '⏳ 다음 문제 준비 중…' : dqPre.err ? '🔄 다시 불러오기' : '🔄 한 세트 더'; };
    dqHook = paintNb; paintNb(); btn('닫기', close); return;
   }
   const q = qs[idx]; pg.textContent = (idx + 1) + ' / ' + qs.length; curQ = q; wkDq = q; memo.hidden = false;
   const skipQ = () => { if (!confirm('이 문제는 이상해서 빼고 넘어갈까요?\n점수에 들어가지 않아요.' + (q.bid ? '\n이 기출은 다음부터 나오지 않아요.' : ''))) return; qReport(q, 'dq'); { const rid = dq.recIds && dq.recIds[nz0(q.q)]; if (rid && !(dq.notes && (dq.notes[nz0(q.q)] || []).length)){ recs = recs.filter(r => r.id !== rid); delete dq.recIds[nz0(q.q)]; saveRecs(); } } dq.qs.splice(idx, 1); dq.picks.splice(idx, 1); dqSave(); paintDaily(); if (!dq.qs.length){ close(); dqGoNext(); } else show(); };
   const stopNow = () => { dq.stopped = true; dqSave(); paintDaily(); show(); };
   const bd = document.createElement('div'); bd.className = 'qz-badge'; bd.textContent = (q.real ? '📜 실제 기출' + (q.y ? ' · ' + q.y : '') : '🤖 AI 문제' + (q.y ? ' · AI가 떠올린 ' + q.y + ' (불확실)' : ' · 기출 유형')) + (q.ch && q.ch.s ? ' · ' + q.ch.s : ''); bd.style.cssText = q.real ? 'border-color:#15803d;color:#15803d' : 'border-color:#d9a13c;color:#a8741a'; body.append(bd);
   const qe = document.createElement('div'); qe.className = 'qz-q'; qe.textContent = q.im ? (q.c.some(x => x) ? '(문제 원문 그림)' : '(문제 원문 그림 · 보기는 그림에서 확인하고 번호를 고르세요)') : q.q; if (q.im) qe.style.cssText = 'font-size:12.5px;color:var(--muted);font-weight:400'; renderMath(qe); body.append(qe); if (q.im) body.append(imgEl(q.bid));
   const cs = q.c.map((t, i) => { const b = document.createElement('div'); b.setAttribute('role', 'button'); b.tabIndex = 0; b.className = 'qz-c'; b.textContent = ['①', '②', '③', '④', '⑤'][i] + ' ' + t; renderMath(b); body.append(b); return b; });
   { const b = document.createElement('div'); b.setAttribute('role', 'button'); b.tabIndex = 0; b.className = 'qz-c qz-idk'; b.textContent = '🤷 모르겠음'; body.append(b); cs.push(b); }   /* v3.294: 찍지 않게 「모르겠음」 (pick −1, 틀린 것으로 침) */
   cs.forEach((b, i0) => { const i = i0 >= q.c.length ? -1 : i0; b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); b.click(); } }); b.onclick = () => {
    if (dq.picks[idx] !== null && dq.picks[idx] !== undefined) return; { const sl = window.getSelection && window.getSelection(); if (sl && String(sl).length && sl.anchorNode && b.contains(sl.anchorNode)) return; }   /* 글자를 드래그해 고르는 중이면 답으로 치지 않는다 */
    dq.picks[idx] = i; dqSave(); paintDaily(); if (idx + 1 >= qs.length) dqPrefetch(false); const noAns = !(q.a >= 1);
    cs.forEach(x => { x.setAttribute('aria-disabled', 'true'); x.tabIndex = -1; });
    const ex = document.createElement('div'); ex.className = 'qz-ex';
    const nextBar = () => { bar.innerHTML = ''; btn('⚠ 이상해요', skipQ); if (idx + 1 < qs.length) btn('🏁 여기까지', stopNow); btn(idx + 1 >= qs.length ? '결과 보기' : '다음 문제 ▶', show, true); };
    if (noAns){
     ex.textContent = '📜 이 실제 기출은 정답이 아직 등록되지 않았어요.\n원문 PDF에서 빨간색으로 표시된 정답 번호를 눌러 주세요. 한 번 등록하면 다음부터 자동으로 채점돼요.';
     const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;margin-top:10px;flex-wrap:wrap';
     q.c.forEach((_, n) => { const rb = document.createElement('button'); rb.type = 'button'; rb.className = 'btn'; rb.textContent = ['①', '②', '③', '④', '⑤'][n] + ' 정답'; rb.onclick = () => {
      q.a = n + 1; const bk = dqBank(), it = bk.find(x => x.id === q.bid); if (it){ it.a = q.a; bankSave(bk); } dqSave();
      cs.forEach((x, j) => { if (j === q.a - 1) x.classList.add('ok'); }); if (i !== q.a - 1){ b.classList.add('no'); dqSaveWrong(q); }
      ex.textContent = (i === q.a - 1 ? '⭕ 정답이에요' : '❌ 정답은 ' + q.a + '번이에요\n\n📥 틀린 문제는 기록에 저장했어요') + '\n\n(정답은 직접 등록한 값이에요)'; paintDaily(); }; row.append(rb); });
     ex.append(row); body.append(ex); ex.scrollIntoView({block: 'nearest', behavior: 'smooth'}); nextBar(); return;
    }
    const wrongNow = i !== q.a - 1; if (wrongNow) dqSaveWrong(q);
    cs.forEach((x, j) => { if (j === q.a - 1) x.classList.add('ok'); });
    if (i !== q.a - 1) b.classList.add('no'); ex.textContent = (i === q.a - 1 ? '⭕ 정답이에요' : (i < 0 ? '🤷 모르겠음 · 정답은 ' : '❌ 정답은 ') + q.a + '번이에요') + (q.e ? '\n\n' + q.e : '') + (wrongNow ? '\n\n📥 틀린 문제는 기록에 저장했어요' : ''); renderMath(ex); body.append(ex); ex.scrollIntoView({block: 'nearest', behavior: 'smooth'});
    bar.innerHTML = ''; btn('⚠ 이상해요', skipQ); if (idx + 1 < qs.length) btn('🏁 여기까지', stopNow); btn(idx + 1 >= qs.length ? '결과 보기' : '다음 문제 ▶', show, true);
   }; });
   btn('⚠ 이상해요', skipQ); if (idx > 0) btn('🏁 여기까지', stopNow); btn('닫기', close);
  }
  show();
 }
 function renderMem(){
  ensureAutoLinks(); pruneRecLinks(); paintRev(); paintDaily();
  const adj = new Map(); recs.forEach(r => adj.set(r.id, []));
  /* v3.204: 묶음은 '확실한 연결'로만 만든다 — 직접 이은 것, 또는 같은 주제 › 같은 부제끼리의 자동 연관.
     예전엔 낱말이 조금 겹친 자동 연관까지 타고 넘어가 주제가 다른 기록 수백 개가 한 묶음(제목은 그중 가장 많은 부제)으로 뭉쳤다. 약한 자동 연관은 기록의 「연관」에는 그대로 남는다. */
  const catOf = new Map(recs.map(r => { const c = r.cat || {}; return [r.id, recTheme(r) + '\u0001' + realCat(c.p) + '\u0001' + realCat(c.s)]; }));
  const recById = new Map(recs.map(r => [r.id, r]));
  links.forEach(l => { if (l.a.k === 'r' && l.b.k === 'r'){ const A = adj.get(l.a.id), B = adj.get(l.b.id); if (A && B && (!l.auto || (catOf.get(l.a.id) === catOf.get(l.b.id) && realCat((recById.get(l.a.id).cat || {}).p)))){ A.push(l.b.id); B.push(l.a.id); } } });
  const seen = new Set(), comps = [];
  recs.forEach(r => {
   if (seen.has(r.id) || !adj.get(r.id).length) return;
   const comp = [], stack = [r.id]; seen.add(r.id);
   while (stack.length){ const id = stack.pop(); const rr = recById.get(id); if (rr) comp.push(rr); (adj.get(id) || []).forEach(nb => { if (!seen.has(nb)){ seen.add(nb); stack.push(nb); } }); }
   comp.sort((a, b) => new Date(b.updated || b.created) - new Date(a.updated || a.created));
   comps.push(comp);
  });
  comps.sort((a, b) => b.length - a.length);
  $('cntMem').textContent = comps.length;
  $('memN').textContent = comps.length ? comps.length + '개 묶음' : '';
  const sug = $('memSug'); sug.innerHTML = '';
  /* v3.204: 「이어 붙이기」 제안은 뺐어요(사용자 요청) */
  const list = $('memList'); list.innerHTML = '';
  { const dg = findDupes(); if (dg.length){ const n = dg.reduce((a, x) => a + x.length - 1, 0); const bn = document.createElement('div'); bn.className = 'empty'; bn.style.cssText = 'text-align:left;padding:12px 14px;margin-bottom:10px';
   bn.innerHTML = '⚠ <b>똑같은 기록이 두 번 이상 들어 있어요</b> · ' + dg.length + '묶음, 사본 ' + n + '개<br><small>같은 목록·백업을 두 번 가져오면 이렇게 돼요. 합치기를 누르면 확인한 뒤 하나만 남겨요.</small><br>';
   const b = document.createElement('button'); b.type = 'button'; b.className = 'btn primary'; b.style.marginTop = '8px'; b.textContent = '🧹 똑같은 기록 합치기'; b.onclick = () => { if (mergeDupes()) renderMem(); }; bn.append(b); list.append(bn); } }
  if (!comps.length){ const e = document.createElement('div'); e.className = 'empty';
   e.innerHTML = '아직 연결된 묶음이 없어요.<br>기록 화면에서 <b>🔗 연결</b>로 기록끼리 이어 보거나,<br>같은 분류·비슷한 질문의 기록이 쌓이면 자동으로 묶여요.'; list.append(e); return; }
  comps.forEach(comp => {
   const card = document.createElement('div'); card.className = 'memcard';
   const cnt = {}; comp.forEach(r => { const c = r.cat || {}, k = [c.p, c.s].filter(v => v && v !== UNC).join(' › '); if (k) cnt[k] = (cnt[k] || 0) + 1; });
   const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
   const lk = Math.round(comp.reduce((a, r) => a + adj.get(r.id).length, 0) / 2);
   const hd = document.createElement('div'); hd.className = 'mem-hd';
   const bt = document.createElement('b'); bt.textContent = top || '개념 묶음';
   const sm = document.createElement('small'); sm.textContent = '기록 ' + comp.length + '개 · 연결 ' + lk;
   hd.append(bt, sm); card.append(hd);
   comp.forEach(r => {
    const row = document.createElement('div'); row.className = 'memrow';
    const q = document.createElement('div'); q.className = 'mq'; q.textContent = mathPlain(stripTags(r.q || '(질문 없음)'));
    q.onclick = () => gotoEnd({k: 'r', id: r.id});
    const a = document.createElement('div'); a.className = 'ma'; a.textContent = mathPlain(stripTags(r.a || '')).slice(0, 220);
    row.append(q, a); card.append(row);
   });
   list.append(card);
  });
  const alone = recs.filter(r => !seen.has(r.id)).slice(0, 10);
  if (alone.length){
   const hd = document.createElement('div'); hd.className = 'mem-hd'; hd.style.margin = '14px 0 4px';
   hd.innerHTML = '<b style="font-size:13px">아직 혼자인 기록</b> <small>🔗 연결로 이어 주면 묶음이 돼요</small>';
   list.append(hd);
   alone.forEach(r => { const row = document.createElement('div'); row.className = 'suggrow';
    const tx = document.createElement('span'); tx.style.cssText = 'flex:1;min-width:0;font-size:12.5px;color:var(--tx-2)';
    tx.textContent = '· ' + stripTags(r.q || '').slice(0, 44); row.append(tx); list.append(row); });
  }
 }
 const galEditing = new Set(); let edPushed = false;
 let galAnsFor = null;   /* 기록 창에서 '답 직접 쓰기' 중인 질문 {rid: 지금 보는 기록, nid: 답을 쓸 새 질문} */
 const edStack = [];   /* '새 창으로 이동'해 온 질문 길: 뒤로 가기를 누르면 바로 앞 질문 창으로 돌아간다 */
 function closeEd(){
  let prev = edStack.pop(); while (prev && !recs.some(x => x.id === prev.id)) prev = edStack.pop();
  galEdit.clear(); galEditing.clear(); document.querySelectorAll('.gov').forEach(x => x.remove());
  if (prev){ galEdit.add(prev.id); if (prev.editing) galEditing.add(prev.id); }
  renderGal();
 }
 function backEd(){ if (edPushed){ try { history.back(); return; } catch(e) {} edPushed = false; } closeEd(); }
 function galItem(r){
  const open = false, d = document.createElement('div'); d.className = 'gi' + (selMode && selSet.has(r.id) ? ' picked' : '');
  if (selMode){
   const lb = document.createElement('label'); lb.className = 'gsel'; const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = selSet.has(r.id);
   cb.onchange = () => { if (cb.checked) selSet.add(r.id); else selSet.delete(r.id); d.classList.toggle('picked', cb.checked); updSel(); };
   lb.append(cb, document.createTextNode(' 선택')); d.append(lb);
  }
  const q = document.createElement('div'); q.className = 'gq'; q.textContent = r.q || '(검색어 없음)'; renderMath(q); d.append(q);
  const openEd = () => { if (selMode || aiBusy.has(r.id)) return; const sl = window.getSelection && window.getSelection(); if (sl && String(sl).length) return; galEdit.add(r.id); renderGal(); };
  q.style.cursor = 'pointer'; q.onclick = openEd;
  if (r.im) d.append(imgEl(r.im));
  { const vb = rvBadge(r); if (vb) d.append(vb); }
  if (galEdit.has(r.id)){
   const ta = document.createElement('textarea'); ta.className = 'gta'; ta.value = galDraft[r.id] !== undefined ? galDraft[r.id] : shortSrcLines(r.a || ''); ta.maxLength = 8000; ta.placeholder = r.eng === 'summary' ? '내 답변이나 요약을 직접 작성하세요. 질문과 함께 검색 기록에 저장됩니다.' : '다른 사이트에서 복사한 결과나 내 메모를 붙여넣으세요';
   document.querySelectorAll('.gov').forEach(x => { if (x.dataset.rid === r.id) x.remove(); });
   const ov = document.createElement('div'); ov.className = 'gov'; ov.dataset.rid = r.id;
   { const hint = document.createElement('div'); hint.className = 'ghint'; hint.textContent = '📖 열어서 보는 중이에요'; d.append(hint); }
   const fitVV = () => { if (!ov.isConnected){ if (window.visualViewport) visualViewport.removeEventListener('resize', fitVV); return; } const vv = window.visualViewport; if (vv){ ov.style.height = vv.height + 'px'; ov.style.top = vv.offsetTop + 'px'; } };
   if (window.visualViewport){ visualViewport.addEventListener('resize', fitVV); visualViewport.addEventListener('scroll', fitVV); }
   const ctb = document.createElement('div'); ctb.className = 'ctb'; ctb.hidden = true; let csel = [0, 0]; ta.addEventListener('input', () => { galDraft[r.id] = ta.value; });
   const clab = document.createElement('span'); clab.textContent = '선택한 글자에'; ctb.append(clab);
   const updSelC = () => { if (document.activeElement === ta) csel = [ta.selectionStart, ta.selectionEnd]; ctb.hidden = csel[0] === csel[1]; };
   const onSelC = () => { if (!ta.isConnected) document.removeEventListener('selectionchange', onSelC); else updSelC(); };
   document.addEventListener('selectionchange', onSelC);
   ['select', 'keyup', 'mouseup', 'touchend', 'input'].forEach(ev => ta.addEventListener(ev, () => setTimeout(updSelC, 0)));
   const applyC = k => {
    let [a, z] = csel; if (a === z) return; const v = ta.value, pre = v.slice(0, a).match(/\{[rbgh]:$/);
    if (pre && v[z] === '}' && !/[{}]/.test(v.slice(a, z))){ a -= pre[0].length; z++; }
    const seg = v.slice(a, z).replace(/\{[rbgh]:([^{}\n]*)\}/g, '$1');
    if (/[{}]/.test(seg)){ toast('{ } 가 들어 있는 부분에는 색을 입힐 수 없어요'); return; }
    const out = k === 'x' ? seg : seg.split('\n').map(l => l.trim() ? `{${k}:${l}}` : l).join('\n');
    ta.value = v.slice(0, a) + out + v.slice(z); galDraft[r.id] = ta.value; csel = [a, a + out.length]; ta.focus(); ta.setSelectionRange(csel[0], csel[1]);
   };
   [['r', '빨강', '#d93025', '#fff'], ['b', '파랑', '#1a63d8', '#fff'], ['g', '초록', '#15803d', '#fff'], ['h', '형광펜', '#fff2a0', '#1e2d43'], ['x', '✕ 색 빼기', '#fff', '#5c7ea6']].forEach(([k, n, bg, fg]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.style.cssText = `background:${bg};color:${fg}`;
    b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') e.preventDefault(); }); b.onclick = () => applyC(k); ctb.append(b);
   });
   const row = document.createElement('div'); row.className = 'ghead';
   const qIn = document.createElement('input'); qIn.type = 'text'; qIn.className = 'gqin'; qIn.value = r.q || ''; qIn.maxLength = 2000; qIn.placeholder = '질문 · 검색어';
   const rv = document.createElement('div'); rv.className = 'grv';
   { const h = document.createElement('div'); h.className = 'grq'; h.textContent = r.q || ''; renderMath(h); rv.append(h); if (r.im) rv.append(imgEl(r.im));
     if (r.a){ const ab = document.createElement('div'); ab.className = 'ga'; renderMd(ab, r.a); rv.append(ab); try { addMedia(rv, r); } catch(e) {} } else { const e = document.createElement('div'); e.className = 'ghint'; e.textContent = aiBusy.has(r.id) ? '🤖 AI가 답변을 만드는 중이에요… 잠시만요' : '아직 답변이 없어요 · 수정을 눌러 붙여넣거나 적어 두세요'; rv.append(e); } }
   const cwrap = document.createElement('div'); cwrap.append(ctb); cwrap.style.flex = 'none';
   const btn = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = fn; row.append(b); return b; };
   const setMode = ed => {
    row.innerHTML = ''; rv.hidden = ed; qIn.hidden = !ed; ta.hidden = !ed; cwrap.hidden = !ed;
    if (ed){
     galEditing.add(r.id);
     { const ai = btn('🤖', () => {
        const qT = (qIn.value.trim() || r.q || '').slice(0, 2000); if (!qT){ toast('질문을 먼저 적어 주세요'); return; }
        if (!aiUrl()){ toast('⚙ 설정 → ☁️ 구글에 백업 URL을 먼저 저장해 주세요', 5000); return; }
        ai.disabled = true; ai.textContent = '⏳ AI가 답을 쓰는 중…'; const rid = r.id, t0 = Date.now();
        const tick = setInterval(() => { if (!ai.isConnected) return clearInterval(tick); ai.textContent = '⏳ AI가 답을 쓰는 중… ' + Math.round((Date.now() - t0) / 1000) + '초'; }, 1000);
        const st0 = curStore; aiAnswer(qT, '', false, true).then(res => {
         const ans = res.answer, cur = recIn(st0, rid); if (!cur) return;
         if (st0 === curStore && ta.isConnected && galEditing.has(rid)){ ta.value = ans; ta.dispatchEvent(new Event('input')); toast('🤖 기존 답을 지우고 새 AI 답을 채웠어요 · 확인하고 저장을 눌러 주세요', 4500); }
         else { cur.a = ans; if (qT !== cur.q) cur.q = qT; cur.updated = new Date().toISOString(); saveRecsIn(st0); try { renderGal(); } catch(e) {} toast('🤖 AI가 답을 채웠어요', 3500); }
        }).catch(e => toast(aiErr(e), 6000))
         .finally(() => { clearInterval(tick); if (ai.isConnected){ ai.disabled = false; ai.textContent = '🤖 AI에게 묻기'; } });
       }); ai.textContent = '🤖 AI에게 묻기'; ai.title = '이 질문의 답을 AI에게 새로 물어 아래 칸을 바꿔요 · 확인하고 저장'; ai.setAttribute('aria-label', 'AI에게 묻기'); }
     { const sb = btn('🌐 검색해서 묻기', () => {
        const qT = (qIn.value.trim() || r.q || '').slice(0, 2000); if (!qT){ toast('질문을 먼저 적어 주세요'); return; }
        if (!aiUrl()){ toast('⚙ 설정 → ☁️ 구글에 백업 URL을 먼저 저장해 주세요', 5000); return; }
        sb.disabled = true; const rid = r.id, t0 = Date.now(); sb.textContent = '⏳ 검색 중…';
        const tick = setInterval(() => { if (!sb.isConnected) return clearInterval(tick); sb.textContent = '⏳ 검색 중… ' + Math.round((Date.now() - t0) / 1000) + '초'; }, 1000);
        const st0 = curStore; aiAnswer(qT, '', true, true).then(res => {
         const ans = res.answer, cur = recIn(st0, rid); if (!cur) return;
         if (st0 === curStore && ta.isConnected && galEditing.has(rid)){ ta.value = ans; ta.dispatchEvent(new Event('input')); toast('🌐 검색한 답을 채웠어요 · 확인하고 저장을 눌러 주세요', 4500); }
         else { cur.a = ans; if (qT !== cur.q) cur.q = qT; cur.updated = new Date().toISOString(); saveRecsIn(st0); try { renderGal(); } catch(e) {} toast('🌐 검색한 답을 저장했어요', 3500); }
        }).catch(e => toast(aiErr(e), 6000))
         .finally(() => { clearInterval(tick); if (sb.isConnected){ sb.disabled = false; sb.textContent = '🌐 검색해서 묻기'; } });
       }); sb.title = '구글 검색으로 최신 정보를 찾아 답해요 · 지금 칸의 내용을 바꿔요'; }
     btn('저장', () => { delete galDraft[r.id]; r.a = ta.value.trim(); { const nq = qIn.value.trim(); if (nq) r.q = nq; } r.updated = new Date().toISOString(); galEditing.delete(r.id); saveRecs(); toast('저장했어요'); if (!r.a){ backEd(); return; } renderGal(); });
     btn('취소', () => { delete galDraft[r.id]; galEditing.delete(r.id); if (!r.a){ backEd(); return; } renderGal(); });
     setTimeout(() => ta.focus(), 30);
    } else {
     galEditing.delete(r.id);
     { const ab = btn(aiBusy.has(r.id) ? '⏳ 답변 중' : '🤖 AI 답변', () => {
        if (aiBusy.has(r.id)) return;
        if (r.a && !confirm('지금 답변을 AI의 새 답변으로 바꿀까요?')) return;
        if (askAI(r, undefined, false, true)){ ab.disabled = true; ab.textContent = '⏳ 답변 중'; }
       }); ab.title = '이 질문의 답을 AI에게 맡겨요'; ab.setAttribute('aria-label', 'AI에게 답 받기'); }
     if (!aiBusy.has(r.id)){ const sb = btn('🌐 검색 답변', () => {
        if (aiBusy.has(r.id)) return;
        if (r.a && !confirm('구글 검색으로 최신 정보를 찾아 답변을 새로 받을까요?\n지금 답변은 바뀌어요.')) return;
        if (askAI(r, 'claude', true, true)){ sb.disabled = true; sb.textContent = '⏳ 검색 중'; toast('🌐 구글 검색으로 최신 정보를 찾는 중… 10~30초 걸려요', 5000); }
       }); sb.title = '구글 검색으로 최신 정보를 찾아 답해요 (출처 링크 포함)'; }
     btn('수정', () => setMode(true));
     { const db = btn('🗑 삭제', () => { if (!confirm('이 기록을 삭제할까요?\n되돌릴 수 없어요.')) return; recs = recs.filter(x => x.id !== r.id); delete galDraft[r.id]; galEdit.delete(r.id); galEditing.delete(r.id); saveRecs(); toast('삭제했어요'); backEd(); }); db.classList.add('gdel'); }
     btn('닫기', backEd);
    }
   };
   const mf = document.createElement('form'); mf.className = 'chat-wrap gmemo'; mf.style.cssText = 'flex:none;width:100%;box-sizing:border-box;margin:0';
   const mi = document.createElement('textarea'); mi.className = 'chat-input'; mi.rows = 1; mi.placeholder = '질문을 입력하고 등록하세요'; mi.setAttribute('enterkeyhint', 'enter'); mi.setAttribute('aria-label', '기억 메모');
   const mb = document.createElement('button'); mb.type = 'submit'; mb.className = 'send-btn empty'; mb.innerHTML = ICO.up; mb.setAttribute('aria-label', '등록'); mf.append(mi, mb);
   mi.addEventListener('input', () => { mi.style.height = 'auto'; mi.style.height = Math.min(mi.scrollHeight, 120) + 'px'; mb.classList.toggle('empty', !mi.value.trim()); });
   const act = document.createElement('div'); act.style.cssText = 'display:none;flex:none;gap:8px;padding:6px 2px 4px;flex-wrap:wrap'; let actT = 0, ansRec = null;
   const live = () => [...document.querySelectorAll('.gov')].find(x => x.dataset.rid === r.id);
   const goNew = nr => { galAnsFor = null; edStack.push({id: r.id, editing: galEditing.has(r.id)}); document.querySelectorAll('.gov').forEach(x => { if (x.dataset.rid === r.id) x.remove(); });
    galEdit.delete(r.id); galEditing.delete(r.id); galEdit.add(nr.id); galEditing.add(nr.id); renderGal(); };
   const ansReset = () => { ansRec = null; galAnsFor = null; mi.placeholder = '질문을 입력하고 등록하세요'; };
   /* ➤로 질문만 등록했을 때: 필기시험 창처럼 입력줄 위에 고르기 줄을 띄운다.
      mode: 'done' 끝난 표시 · 'ai' 바로 AI에게 맡김 · 'ans' 아래 입력줄로 답 직접 쓰기 */
   const showAct = (nr, mode) => {
    act.innerHTML = ''; act.style.display = 'flex'; clearTimeout(actT); actT = setTimeout(() => { if (ansRec) return; act.style.display = 'none'; }, 90000);
    const lab = document.createElement('div'); lab.style.cssText = 'flex:1 0 100%;font-size:12.5px;line-height:1.5;color:var(--tx-2);overflow-wrap:anywhere'; lab.textContent = '🧠 등록한 질문: ' + nr.q.slice(0, 90) + (nr.q.length > 90 ? '…' : ''); act.append(lab);
    const mk = (t, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'm-mini'; b.textContent = t; b.onclick = fn; act.append(b); return b; };
    const closeB = () => mk('닫기', () => { clearTimeout(actT); ansReset(); act.style.display = 'none'; });
    if (mode === 'done'){ lab.textContent = '✓ 답을 채웠어요 · ' + nr.q.slice(0, 60); mk('📖 새 창에서 보기', () => { clearTimeout(actT); act.style.display = 'none'; goNew(nr); }); closeB(); return; }
    const wb = mk('✍ 답 직접 쓰기', () => {
     ansRec = nr; galAnsFor = {rid: r.id, nid: nr.id}; clearTimeout(actT);
     mi.placeholder = '“' + nr.q.slice(0, 24) + (nr.q.length > 24 ? '…' : '') + '”의 답을 적어 ➤로 등록하세요';
     wb.textContent = '✍ 답 쓰는 중 · 누르면 취소'; wb.onclick = () => { ansReset(); wb.textContent = '✍ 답 직접 쓰기'; act.style.display = 'none'; }; mi.focus(); });
    const ab = mk('🤖 AI에게 묻기', () => {
     if (!aiUrl()){ toast('⚙ 설정 → ☁️ 구글에 백업 URL을 먼저 저장해 주세요', 5000); return; }
     ansReset(); ab.disabled = true; ab.textContent = '🤖 답을 쓰는 중…'; clearTimeout(actT);
     aiAnswer(nr.q, r.q).then(res => {
      const cur = recs.find(x => x.id === nr.id); if (!cur) return; cur.a = res.answer; cur.updated = new Date().toISOString(); saveRecs(); try { renderMem(); } catch(e) {} try { renderGal(); } catch(e) {}
      toast('🤖 AI가 답을 채웠어요', 3500); { const o = live(); if (o && o.__showAct) o.__showAct(nr, 'done'); }
     }).catch(e => { if (ab.isConnected){ ab.disabled = false; ab.textContent = '🤖 AI에게 묻기'; } toast(e.message === 'NOURL' ? '⚙ 설정 → ☁️ 구글에 백업 URL을 먼저 저장해 주세요' : '⚠ AI 답을 받지 못했어요 · ' + String(e.message).slice(0, 60), 6000); });
    });
    mk('📝 새 창에서 쓰기', () => { clearTimeout(actT); act.style.display = 'none'; goNew(nr); });
    closeB();
    if (mode === 'ans') wb.click(); else if (mode === 'ai') ab.click();
   };
   const regMemo = useAI => { const t = mi.value.trim(); if (!t) return;
    if (ansRec){   /* 답 직접 쓰기 중: 이 입력은 등록한 질문의 답이 된다 */
     if (useAI){ toast('답을 쓰는 중이에요 · ➤로 등록하세요'); return; }
     const nid = ansRec.id, cur = recs.find(x => x.id === nid); ansReset(); mi.value = ''; mi.style.height = 'auto'; mb.classList.add('empty');
     if (cur){ cur.a = (cur.a ? cur.a + '\n\n' : '') + t.slice(0, 4000); cur.updated = new Date().toISOString(); saveRecs(); try { renderMem(); } catch(e) {} try { renderGal(); } catch(e) {} toast('✍ 답을 채웠어요', 3000); const o = live(); if (o && o.__showAct) o.__showAct(cur, 'done'); }
     return; }
    const nr = saveMemQ(t, false, {cat: r.cat, linkTo: r.id, quiet: true});
    if (nr){ mi.value = ''; mi.style.height = 'auto'; mb.classList.add('empty'); toast('🧠 이 기록과 이어 붙여 질문으로 등록했어요', 3000);
     if (!nr.a) goNew(nr);   /* v3.147: 새 질문의 답변 창으로 이동 (직접 쓰기 또는 🤖 AI에게 묻기 · 뒤로 가면 보던 기록) */ } };
   mf.addEventListener('submit', e => { e.preventDefault(); regMemo(false); });
   mi.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229 && matchMedia('(pointer:fine)').matches){ e.preventDefault(); regMemo(false); } });
   ov.__showAct = showAct; ov.append(row, rv, qIn, ta, cwrap, act, mf); document.body.append(ov); fitVV();
   if (galAnsFor && galAnsFor.rid === r.id){ const n0 = recs.find(x => x.id === galAnsFor.nid); if (n0) showAct(n0, 'ans'); else galAnsFor = null; }
   if (!edPushed){ edPushed = true; try { history.pushState(Object.assign(stateOf(), {ed: 1}), ''); } catch(e) { edPushed = false; } }
   setMode(galEditing.has(r.id) || !r.a);
  } else if (r.a){
   const a = document.createElement('div'); a.className = 'ga' + (open ? '' : ' clamp'); if (open) renderMd(a, r.a); else inline(a, mathPlain(r.a.replace(/https?:\/\/(?:www\.|m\.|music\.)?(?:youtube\.com|youtu\.be)\S*/g, ' ').replace(/```[\s\S]*?(```|$)/g, ' ').replace(/^\s*검색어\s*[:：].*$/m, '')).replace(/\s+/g, ' ').slice(0, 200).replace(/\{[rbgh]:[^{}]*$/, '')); a.style.cursor = 'pointer'; a.onclick = openEd; d.append(a);
   if (!open){ const yl = ytItems(r.a); if (yl.length){ const bx = ytListBox(yl); d.append(bx); if (yl.length === 1) d.append(ytRow(yl[0], 0, yl, bx)); } }   /* v3.175: 접힌 카드에도 같은 목록 상자(목록 위 플레이어) */
  } else { const h = document.createElement('div'); h.className = 'ghint'; h.textContent = aiBusy.has(r.id) ? '🤖 AI가 답변을 만드는 중이에요… 잠시만요' : '눌러서 결과를 붙여넣거나 적어 두세요 · 나중에 다시 볼 수 있어요'; h.style.cursor = 'pointer'; h.onclick = openEd; d.append(h); }
  const mt = document.createElement('div'); mt.className = 'gm'; { const ms = document.createElement('span'); { const cp = catPath(r.cat); let i = 0; while (i < cp.length && i < galPath.length && cp[i] === galPath[i]) i++; if (i === 0 && cp.length > 1) i = 1; const rest = cp.slice(i).filter(x => x && x !== UNC), tp = (rest.length > 2 ? [rest[0], rest[rest.length - 1]] : rest).join(' › ');   /* v3.256: 카드에 어느 주제의 기록인지 */
     ms.textContent = tp ? '📂 ' + tp + ' · ' + ago(r.updated) : ago(r.updated) + ' · ' + (NAMES[r.eng] || ''); if (tp) ms.className = 'gm-tp'; } const mo = document.createElement('button'); mo.type = 'button'; mo.className = 'gm-more'; mo.textContent = '⋯'; mo.setAttribute('aria-label', '이 기록의 버튼 보기'); mo.onclick = e => { e.stopPropagation(); if (galActs.has(r.id)) galActs.delete(r.id); else galActs.add(r.id); d.classList.toggle('acts', galActs.has(r.id)); }; mt.append(ms, mo); if (galActs.has(r.id) || selMode) d.classList.add('acts'); } d.append(mt);   /* v3.192: 카드의 버튼 줄은 ⋯를 눌러야 보임 */
  const cr = document.createElement('div'); cr.className = 'gc';
  const need = !r.cat || r.cat.t === UNC || r.cat.p === UNC || r.cat.s === UNC;
  const chip = document.createElement('button'); chip.type = 'button'; chip.className = 'chipc' + (need ? ' need' : r.auto ? '' : ' sure');
  chip.textContent = need ? '🏷 이름 붙이기 · ' + (r.cat ? catLabel(r.cat) : '미분류') : '🏷 ' + catLabel(r.cat) + (r.auto ? ' · 자동' : ''); chip.onclick = () => openCat(r); cr.append(chip);
  if (r.auto && !need){ const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'ok'; ok.textContent = '✓ 맞아요'; ok.onclick = () => { r.auto = false; saveRecs(); renderGal(); }; cr.append(ok); }
  d.dataset.rid = r.id;
  if (!memoMode()){ d.append(cr); const lr = linkRow({k: 'r', id: r.id}); if (lr) d.append(lr); }
  const gb = document.createElement('div'); gb.className = 'gb';
  const bt = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = fn; gb.append(b); };
  if (!galEdit.has(r.id)) bt(aiBusy.has(r.id) ? '⏳ 답변 받는 중' : ('🤖 ' + (NAMES[pickProv(r)] || 'AI') + ' · ' + (r.a ? '다시 답변' : '답변 받기')), () => { if (aiBusy.has(r.id)) return; if (r.a && !confirm('지금 답변을 AI의 새 답변으로 바꿀까요?')) return; askAI(r, undefined, false, true); });
  if (ENGINES[r.eng]) bt('↗ 다시 검색', () => { if (!openSite(r.eng, r.q)) toast('사이트가 열리지 않았어요 · 팝업 차단을 확인해 주세요'); });
  const kept = !!(r.keptId && memos.some(x => x.id === r.keptId));
  bt(kept ? '✓ 메모에 있음 · 빼기' : '📌 메모에도', () => {
   if (kept){ memos = memos.filter(x => x.id !== r.keptId); r.keptId = ''; toast('메모에서 뺐어요'); }
   else { const ctag = r.cat ? ' ' + [r.cat.t, r.cat.p].filter(Boolean).filter(x => x !== UNC).map(x => '#' + x.replace(/\s+/g, '_')).join(' ') : ''; const id = uid();
    memos.push({id, text: `Q. ${r.q}${r.a ? '\n\n' + stripC(r.a).slice(0, 3000) : ''}\n\n#검색${ctag}`, created: new Date().toISOString(), pinned: false}); r.keptId = id; toast('메모에 남겼어요'); }
   save(K.memos, memos); saveRecs(); $('cntMemo').textContent = memos.length; renderGal();
  });
  if (!memoMode()) bt(linkBtnLabel({k: 'r', id: r.id}), () => openLink({k: 'r', id: r.id}));
  if (r.src && (Array.isArray(load(K.sources, [])) ? load(K.sources, []) : []).some(x => x && x.id === r.src)) bt('📄 원문', () => openSrc(r.src));
  bt('🗑', () => { if (!confirm('이 기록을 삭제할까요?')) return; recs = recs.filter(x => x.id !== r.id); saveRecs(); renderGal(); });
  d.append(gb); return d;
 }
 /* 행성(부제) 둘레를 수놓은 별(소제): 어두운 점 → 기억이 담기면 불이 들어옴 */
 function orbitSvg(dots, col, big){
  const N = dots.length, S = big ? 260 : 64, C = S / 2, R1 = big ? 100 : 26, R2 = big ? 62 : 16, pr = big ? 20 : 6, dr = big ? 8.5 : 2.4;
  const outerN = N <= 14 ? N : Math.ceil(N / 2), innerN = N - outerN;
  const pos = i => { const out = i < outerN, j = out ? i : i - outerN, cnt = out ? outerN : innerN, a = (-90 + 360 * (j + (out ? 0 : 0.5)) / cnt) * Math.PI / 180, r = out ? R1 : R2; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
  let g = `<svg viewBox="0 0 ${S} ${S}" ${big ? 'class="orb big"' : 'class="orb"'} aria-hidden="${big ? 'false' : 'true'}">`;
  g += `<circle cx="${C}" cy="${C}" r="${R1}" fill="none" stroke="#dfe6f2" stroke-width=".8" stroke-dasharray="1 4"/>`; if (innerN) g += `<circle cx="${C}" cy="${C}" r="${R2}" fill="none" stroke="#e6ecf6" stroke-width=".8" stroke-dasharray="1 4"/>`;
  const P = dots.map((_, i) => pos(i));
  for (let i = 0; i < N - 1; i++){ if ((i < outerN) !== (i + 1 < outerN)) continue; const both = dots[i].n > 0 && dots[i + 1].n > 0; g += `<line x1="${P[i][0].toFixed(1)}" y1="${P[i][1].toFixed(1)}" x2="${P[i + 1][0].toFixed(1)}" y2="${P[i + 1][1].toFixed(1)}" stroke="${both ? col : '#cfd8e8'}" stroke-opacity="${both ? .7 : .55}" stroke-width="${big ? .9 : .6}"/>`; }
  g += `<circle cx="${C}" cy="${C}" r="${pr * 1.9}" fill="${col}" fill-opacity=".12"/><circle cx="${C}" cy="${C}" r="${pr}" fill="${col}" fill-opacity=".85"/><circle cx="${C - pr * .3}" cy="${C - pr * .3}" r="${pr * .35}" fill="#fff" fill-opacity=".55"/>`;
  dots.forEach((d, i) => { const [x, y] = P[i], on = d.n > 0;
   g += `<g ${big ? `data-i="${i}" style="cursor:pointer"` : ''}>` + (big ? `<title>${String(d.name).replace(/[<&]/g, '')}</title><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${dr + 6}" fill="transparent"/>` : '');
   if (on) g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(dr * 2.2).toFixed(1)}" fill="${col}" fill-opacity=".28"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${dr}" fill="${col}"/>`;
   else g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${dr}" fill="#b4bfd5" fill-opacity=".85"/>`;
   if (big) g += `<text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">${i + 1}</text>`;
   g += '</g>'; });
  return g + '</svg>';
 }
 /* 하위 분류(소제·항목…) 칩: 평소엔 눌러서 들어가고, '여러 개 삭제' 모드에선 체크해서 한꺼번에 지운다 */
 function kidChips(dn, path, col, node, body){
  const ch = document.createElement('div'); ch.className = 'dchips';
  const label = (d, i) => (kidMode ? (kidSet.has(d.name) ? '☑ ' : '☐ ') : '') + `${i + 1}. ${d.name}` + (d.n ? ` · ${d.n}` : '');
  dn.forEach((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dchip' + (d.n ? ' on' : ''); if (d.n) b.style.cssText = `border-color:${col};color:var(--ink)`; b.textContent = label(d, i);
   b.onclick = () => { if (!kidMode){ galPath = path.concat(d.name); renderGal(); return; } if (kidSet.has(d.name)) kidSet.delete(d.name); else kidSet.add(d.name); b.textContent = label(d, i); b.style.outline = kidSet.has(d.name) ? '2px solid var(--focus)' : ''; updKid(); };
   if (kidMode && kidSet.has(d.name)) b.style.outline = '2px solid var(--focus)';
   ch.append(b); });
  body.append(ch);
  if (!kidMode) return;
  const bar = document.createElement('div'); bar.className = 'selbar'; const cnt = document.createElement('b'); cnt.style.cssText = 'font-size:13px;color:#2a7fc0;margin-right:4px'; bar.append(cnt);
  const mk = (t, fn, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (cls ? ' ' + cls : ''); b.textContent = t; b.onclick = fn; bar.append(b); return b; };
  mk('전체 선택', () => { dn.forEach(d => kidSet.add(d.name)); renderGal(); });
  mk('선택 해제', () => { kidSet.clear(); renderGal(); });
  const del = mk('🗑 선택 삭제', () => {
   const names = dn.map(d => d.name).filter(n => kidSet.has(n)); if (!names.length) return;
   const empty = names.filter(n => cntAll(node.map[n]) === 0), full = names.length - empty.length;
   if (!empty.length){ toast('선택한 것에 기록이 들어 있어서 지울 수 없어요 · 기록의 분류를 먼저 바꾸거나 삭제해 주세요', 4200); return; }
   if (!confirm(`선택한 ${names.length}개 중 비어 있는 ${empty.length}개를 삭제할까요?` + (full ? `\n기록이 들어 있는 ${full}개는 그대로 둬요.` : '') + '\n되돌릴 수 없어요.')) return;
   empty.forEach(n => deleteNode(path.concat(n))); galPath = path.slice(); kidSet.clear(); kidMode = false; renderGal();
   toast(`${empty.length}개를 삭제했어요` + (full ? ` · 기록이 있는 ${full}개는 남겼어요` : ''), 3800);
  }, 'danger');
  mk('닫기', () => { kidMode = false; kidSet.clear(); renderGal(); });
  bar.style.position = 'static'; body.append(bar);
  function updKid(){ cnt.textContent = `선택 ${kidSet.size}개`; del.disabled = !kidSet.size; del.style.opacity = kidSet.size ? 1 : .45; }
  updKid();
 }
 const STK_RX = /종목|주식/;
 const MEMO_ROOT_HIDE = new Set(['주식']);   /* 메모에서 루트 최근 목록에 안 보이게 할 테마 이름 */
 function renderGal(){
  document.querySelectorAll('.gov').forEach(x => { if (!galEdit.has(x.dataset.rid)) x.remove(); });
  const root = buildTree(); let node = root; const path = [];
  for (const name of galPath){ const nx = node.map[name]; if (!nx) break; node = nx; path.push(name); }
  galPath = path; const depth = path.length; { const sg = path.join('\u0001') + '|' + memQuery(); if (sg !== selSig){ selSig = sg; selMode = false; selSet.clear(); kidMode = false; kidSet.clear(); } } lastMQ = memQuery(); renderPathBar(); updatePreview();
  /* v3.149: 위쪽을 '고르기 줄' 한 줄로 — [테마 ▾] › [주제 ▾] › … 누르면 같은 단계 목록이 펼쳐짐 · 가끔 쓰는 기능은 ⋯ 안에 */
  if (path[0] && !memoMode()) try { localStorage.setItem('orbital_gal_last', path[0]); } catch(e) {}
  const crumb = $('galCrumb'); crumb.innerHTML = '';
  const nodeAt = p => { let n = root; for (const x of p){ n = n.map[x]; if (!n) return null; } return n; };
  const sel = (label, lv, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'gsel' + (cls ? ' ' + cls : '') + (galPickLv === lv ? ' open' : ''); b.textContent = label + ' ▾';
   b.onclick = () => { document.querySelectorAll('.catmgr').forEach(x => x.remove()); galPickLv = galPickLv === lv ? -1 : lv; renderGal(); }; crumb.append(b); };
  { const rb = document.createElement('button'); rb.type = 'button'; rb.className = 'gsel'; rb.textContent = '🗂 루트'; rb.title = '테마 만들기·이름 바꾸기·합치기·삭제'; rb.onclick = () => { const o = document.querySelector('.catmgr'); if (o){ o.remove(); return; } galPickLv = -1; renderGal(); catManage([]); }; crumb.append(rb); const sp = document.createElement('i'); sp.textContent = '›'; crumb.append(sp); }
  path.forEach((n, i) => { if (i){ const sp = document.createElement('i'); sp.textContent = '›'; crumb.append(sp); } sel((i ? '' : '📚 ') + n, i); });
  if (depth < 7 && node.kids.length){ if (depth){ const sp = document.createElement('i'); sp.textContent = '›'; crumb.append(sp); } sel((depth ? '' : '📚 ') + GL[depth].name + ' 고르기', depth, depth ? 'next' : ''); }
  else if (!depth) sel('📚 테마', 0, 'next');
  { const hd = crumb.parentNode; let mb = hd.querySelector('.gmore'); if (!mb){ mb = document.createElement('button'); mb.type = 'button'; mb.className = 'gmore'; mb.textContent = '⋯'; mb.setAttribute('aria-label', '더 보기 · 추가·가져오기·검토·사진'); hd.append(mb); }
   mb.classList.toggle('on', galMore); mb.onclick = () => { galMore = !galMore; galPickLv = -1; renderGal(); }; $('galMore').classList.toggle('on', galMore); }
  { const pk = $('galPick'); pk.innerHTML = ''; const lvOK = galPickLv >= 0 && galPickLv <= depth; pk.hidden = !lvOK;
   if (lvOK){ const parent = nodeAt(path.slice(0, galPickLv)) || root, cur = path[galPickLv];
    const hh = document.createElement('div'); hh.className = 'gp-h'; hh.textContent = (galPickLv ? path.slice(0, galPickLv).join(' › ') + ' · ' : '') + GL[galPickLv].name + ' 고르기'; pk.append(hh);
    const opt = (label, meta, on, fn) => { const b = document.createElement('button'); b.type = 'button'; if (on) b.className = 'on'; const s = document.createElement('span'); s.textContent = label; const m = document.createElement('small'); m.textContent = meta; b.append(s, m); b.onclick = fn; pk.append(b); };
    parent.kids.slice().sort((a, b) => (a.name === UNC) - (b.name === UNC)).forEach(k => opt((k.name === cur ? '✓ ' : '') + k.name, cntAll(k) + (k.kids.length ? ' · 하위 ' + k.kids.length : ''), k.name === cur, () => { const L = galPickLv; galPickLv = -1; galPath = path.slice(0, L).concat(k.name); renderGal(); }));
    if (galPickLv < 3){ const L = galPickLv; opt('⚙ ' + GL[L].name + ' 관리 · 만들기·이름·옮기기·삭제', '', false, () => { galPickLv = -1; renderGal(); catManage(path.slice(0, L)); }); }
    if (galPickLv > 0) { const L = galPickLv; opt('↑ ' + (path[L - 1] || '') + ' 전체 보기', '', false, () => { galPickLv = -1; galPath = path.slice(0, L); renderGal(); }); }
    else opt('🏠 모든 테마 한눈에', '', false, () => { galPickLv = -1; galPath = []; renderGal(); });
   } }
  const tools = $('galTools'); tools.innerHTML = '';
  const tb = (label, fn, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (cls ? ' ' + cls : ''); b.textContent = label; b.onclick = fn; tools.append(b); };
  if (depth < 7) tb(`＋ ${GL[depth].name} 추가`, () => {
   const name = nm(prompt(`새 ${GL[depth].name} 이름`) || ''); if (!name) return;
   addToTaxonomy(canonCat(pathCat(path.concat(name)))); renderGal();
  });
  if (depth >= 1 && depth < 3 && node.kids.length) tb('⚙ ' + GL[depth].name + ' 관리', () => catManage(path.slice()));
  if (depth < 2 && !memoMode()) tb('📥 목차 붙여넣기', openToc);
  if (depth >= 3 && depth < 7 && node.kids.length && !lastMQ) tb(kidMode ? '☑ 여러 개 삭제 중…' : `☑ ${GL[depth].name} 여러 개 삭제`, () => { kidMode = !kidMode; kidSet.clear(); renderGal(); });
  { const dn = findDupes().reduce((a, x) => a + x.length - 1, 0); if (dn) tb('🧹 똑같은 기록 합치기 (' + dn + ')', () => { if (mergeDupes()) renderGal(); }); }
  if (!memoMode()) tb('📥 질문 목록 가져오기', openQ);
  tb('🔎 AI 검토', () => openRvw(() => itemsAll(node).map(x => x.r), depth ? path.join(' › ') : '전체'));
  if (depth >= 1){
   if (!memoMode()){ const ne = {k: 'n', path: path.slice()}; tb(linkBtnLabel(ne), () => openLink(ne)); }
   tb('✎ 이름 바꾸기', () => { const to = prompt('새 이름', path[depth - 1]); if (to === null) return; if (renameNode(path, to)) toast('이름을 바꿨어요'); renderGal(); });
   tb('🗑 이 분류 삭제', () => { if (cntAll(node) > 0){ toast('항목이 들어 있어서 지울 수 없어요 · 항목의 분류를 바꾸거나 삭제해 주세요', 3800); return; } if (!confirm('이 분류를 삭제할까요?')) return; deleteNode(path); renderGal(); }, 'danger');
  }
  { const rare = [...tools.children].filter(b => !/^(＋|🧹)/.test(b.textContent));   /* v3.256: 자주 안 쓰는 도구는 「도구 더 보기」 안으로 */
   if (rare.length > 1){ const dt = document.createElement('details'); dt.className = 'gtool-more'; const sm = document.createElement('summary'); sm.textContent = '🛠 도구 더 보기 (' + rare.length + ')'; const bx = document.createElement('div'); bx.className = 'gal-tools'; rare.forEach(b => bx.append(b)); dt.append(sm, bx); tools.append(dt); } }
  const body = $('galBody'); body.innerHTML = '';
  if (memoMode() && !depth && !memQuery()){   /* v3.284: 주식 폴더가 없는 기기에서도 리그로 바로 */
   if (ON_CF && !node.kids.some(k => STK_RX.test(k.name))){ const b = document.createElement('button'); b.type = 'button'; b.className = 'btn stk-go'; b.textContent = '📈 주식 · 조건식 리그 열기'; b.onclick = () => { addToTaxonomy(canonCat(pathCat(['주식']))); galPath = ['주식']; renderGal(); }; body.prepend(b); }
   if (!ON_CF){ const b = document.createElement('button'); b.type = 'button'; b.className = 'btn stk-go'; b.innerHTML = '📈 주식은 원래 주소에서 열려요<small>누르면 이 기기의 내용도 함께 옮겨요</small>'; b.onclick = goHome; body.prepend(b); }
   memoBoxCard(body);
  }
  if (ON_CF && memoMode() && path.length && window.EVT && EVT.RX.test(path[0])) EVT.mount(body, toast);   /* v3.305: 관심 › 이벤트별주가 (evt.js) */
  stkMount(body, path);   /* v3.261: 관심 › 종목선별 조건식 대결 */
  lastMQ = memQuery(); navSync();
  /* v3.186: 메모의 특정 테마(MEMO_ROOT_HIDE)는 맨 위(루트)의 최근 목록·검색에 안 나오고, 그 테마 폴더에 들어가야만 보임 */
  const vis = list => depth === 0 && memoMode() ? list.filter(it => !MEMO_ROOT_HIDE.has((it.r.cat && it.r.cat.t) || '')) : list;
  if (!lastMQ){
   const scope = itemsAll(node).map(x => x.r), cnt = {}; scope.forEach(r => { const k = rvKind(r); cnt[k] = (cnt[k] || 0) + 1; });
   if (scope.length && (galMore || rvFilter) && (scope.length > cnt.none || rvFilter)){
    const bar = document.createElement('div'); bar.className = 'rv-chips'; bar.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin:0 16px 10px';
    const mk = (key, label, n) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = label + ' ' + n; b.setAttribute('aria-pressed', String(rvFilter === key)); b.onclick = () => { rvFilter = (rvFilter === key) ? '' : key; renderGal(); }; bar.append(b); };
    mk('', '전체', scope.length); RV_CHIP.forEach(([k, l]) => { if (cnt[k] || rvFilter === k) mk(k, l, cnt[k] || 0); });
    body.append(bar);
   }
  }
  if (depth >= 1 && !lastMQ){ const lr = linkRow({k: 'n', path: path.slice()}); if (lr) body.append(lr); }
  if (lastMQ){
   const toks = lastMQ.toLowerCase().split(/\s+/).filter(Boolean), hit = vis(itemsAll(node)).filter(it => memMatch(it.r, toks)).sort((a, b) => new Date(b.r.updated) - new Date(a.r.updated));
   const h = document.createElement('div'); h.className = 'gal-lv'; h.textContent = `🔎 “${lastMQ}” ` + (depth ? path.join(' › ') + ' 안에서 ' : '기록에서 ') + `${hit.length}개`; const xb = document.createElement('button'); xb.type = 'button'; xb.className = 'pv-act'; xb.textContent = '✕ 찾기 닫기'; xb.onclick = () => { galFindClear(); renderGal(); }; h.append(xb); body.append(h);
   if (!hit.length){ const e = document.createElement('div'); e.className = 'empty'; e.textContent = '찾는 기록이 없어요 · 낱말을 줄이거나 다른 말로 찾아보세요'; body.append(e); }
   body.append(selBar(hit));
   hit.slice(0, 100).forEach(it => body.append(galItem(it.r)));
   return;
  }
  if (rvFilter){
   const hit = vis(itemsAll(node)).map(x => x.r).filter(r => rvKind(r) === rvFilter).sort((x, y) => new Date(y.updated) - new Date(x.updated));
   const lab = (RV_CHIP.find(c => c[0] === rvFilter) || [0, ''])[1];
   const h = document.createElement('div'); h.className = 'gal-lv'; h.textContent = (depth ? path.join(' › ') + ' · ' : '') + lab + ' ' + hit.length + '개'; body.append(h);
   if (!hit.length){ const e = document.createElement('div'); e.className = 'empty'; e.textContent = '해당하는 기록이 없어요'; body.append(e); }
   else body.append(selBar(hit.map(r => ({r}))));
   hit.slice(0, 100).forEach(r => body.append(galItem(r))); return;
  }
  if (!memoMode() && (depth === 1 || depth === 2) && galPath[0] !== UNC && galPath[depth - 1] !== UNC && (galMore || gf.busy || (gf.list && gf.key === galPath[0] + '\u0001' + (depth === 2 ? galPath[1] : '')) || !node.kids.length)) try {   /* v3.256: 연결 주소·채우기는 ⋯를 열었을 때나 아직 비었을 때만 */ body.append(gfBox(depth)); } catch(e) { console.error(e); }
  const gKids = memoMode() && depth >= 1 ? node.kids.filter(k => k.name !== UNC) : node.kids;   /* v3.174: 메모는 '미분류' 칸을 안 보여 줌(그 안 메모는 아래 목록에 그대로 나옴) */
  if (depth < 3 && !(memoMode() && depth >= 1 && !gKids.length)){
   const lv = document.createElement('div'); lv.className = 'gal-lv'; lv.textContent = `${GL[depth].ico} ${GL[depth].name}`; body.append(lv);
   if (!gKids.length){ const e = document.createElement('div'); e.className = 'empty'; e.innerHTML = depth === 0 && memoMode() ? '아직 메모가 없어요.<br>🗂 루트에서 테마를 만들고, 아래 입력창에 메모 제목을 쓰고 ➤를 누르세요.' : depth === 0 ? '아직 기록이 없어요.<br>아래 입력창에 검색어를 쓰면 <b>테마 › 주제 › 부제</b>로 자동 정리돼요.<br>위 ＋ 버튼으로 직접 만들 수도 있어요.' : `하위 ${GL[depth].name}가 없어요.`; body.append(e); }
   else {
    const grid = document.createElement('div'); grid.className = 'gal-grid';
    const ks = gKids.slice().sort((a, b) => (a.name === '미분류') - (b.name === '미분류'));
    ks.forEach(k => { const c = document.createElement('button'); c.type = 'button'; c.className = 'gcard'; const bb = document.createElement('b'); bb.textContent = k.name; const sp = document.createElement('span');
     const lit = depth === 2 ? k.kids.filter(x => cntAll(x) > 0).length : 0;
     sp.textContent = `항목 ${cntAll(k)}` + (k.kids.length ? (depth === 2 ? ` · 소제 ${lit}/${k.kids.length}` : ` · 하위 ${k.kids.length}`) : '');
     if (depth === 2 && k.kids.length){ c.classList.add('orbcard'); const tx = document.createElement('div'); tx.className = 'tx'; tx.append(bb, sp); const ob = document.createElement('div'); ob.className = 'ob'; ob.innerHTML = orbitSvg(k.kids.map(x => ({name: x.name, n: cntAll(x)})), tagColor(path[0] + k.name), false); c.append(tx, ob); } else c.append(bb, sp);
     c.onclick = () => { galPath = path.concat(k.name); renderGal(); }; grid.append(c); });
    body.append(grid);
   }
  }
  if (depth === 3){
   const dn = node.kids.map(x => ({name: x.name, n: cntAll(x)})), col = tagColor(path[0] + path[2]);
   const lv = document.createElement('div'); lv.className = 'gal-lv'; lv.textContent = dn.length ? `✦ 소제 · 불이 켜진 소제 ${dn.filter(x => x.n > 0).length}/${dn.length}` : '✦ 소제'; body.append(lv);
   if (!dn.length){ const e = document.createElement('div'); e.className = 'empty'; e.innerHTML = '아직 소제가 없어요.<br>위 ＋ 버튼으로 만들거나, 기록의 🏷에서 지정하면 생겨요.'; body.append(e); }
   else {
    const row = document.createElement('div'); row.className = 'orbrow'; body.append(row);
    const wrap = document.createElement('div'); wrap.className = 'orbwrap'; wrap.innerHTML = orbitSvg(dn, col, true); row.append(wrap);
    wrap.querySelectorAll('[data-i]').forEach(el => { el.onclick = () => { galPath = path.concat(dn[+el.dataset.i].name); renderGal(); }; });
    kidChips(dn, path, col, node, row);
   }
  }
  if (depth >= 4 && depth < 7){
   const dn = node.kids.map(x => ({name: x.name, n: cntAll(x)})), col = tagColor(path[0] + path[2]);
   const lv = document.createElement('div'); lv.className = 'gal-lv'; lv.textContent = dn.length ? `${GL[depth].ico} ${GL[depth].name} ${dn.length}개 · 기록이 담긴 ${GL[depth].name} ${dn.filter(x => x.n > 0).length}개` : `${GL[depth].ico} ${GL[depth].name}`; body.append(lv);
   if (!dn.length){ const e = document.createElement('div'); e.className = 'empty'; e.innerHTML = `아직 ${GL[depth].name}이(가) 없어요.<br>위 ＋ 버튼으로 만들거나, 기록의 🏷에서 지정하면 생겨요.`; body.append(e); }
   else {
    kidChips(dn, path, col, node, body);
   }
  }
  {
   const all = vis(itemsAll(node)).sort((a, b) => new Date(b.r.updated) - new Date(a.r.updated)).slice(0, depth === 0 ? 30 : 200);
   const h = document.createElement('div'); h.className = 'gal-lv'; h.textContent = depth === 0 ? `🕘 최근 질문·검색 ${all.length}개` + (cntAll(node) > all.length ? ` (전체 ${cntAll(node)}개)` : '') : `📝 검색·질문 기록 ${cntAll(node)}개`; if (!memoMode()) body.append(h);
   if (!all.length && depth > 0){ const e = document.createElement('div'); e.className = 'empty'; e.textContent = memoMode() ? '아직 여기에 메모가 없어요 · 아래 입력창에 메모 제목을 쓰고 ➤를 누르면 여기에 저장돼요' : '아직 이 분류에 담긴 기록이 없어요 · 아래 입력창에 검색어를 쓰면 여기에 쌓여요'; body.append(e); }
   body.append(selBar(vis(itemsAll(node))));
   all.forEach(it => body.append(galItem(it.r)));
  }
 }
 function openCfg(){ if (memoMode()) setTab('gal'); $('cRem').value = defRem(); $('cInt').value = String(rIntOf()); $('cCnt').value = String(rCntOf()); $('cSnd').checked = sndOn(); $('cFloat').checked = floatOn(); $('cMemTab').checked = memTabOn(); fillPackSel(); paintTxt(); $('cRestoreBox').hidden = true; paintSync(); try { paintPushSet(); } catch(e) {} $('cfgBackdrop').style.display = 'flex'; orbPreview(orbOpenSlot()); try { $('cfgBackdrop').querySelector('.modal').scrollTop = 0; } catch(e) {} }
 const closeCfg = () => { $('cfgBackdrop').style.display = 'none'; orbPreview(null); };
 const orbOpenSlot = last => { const d = last && last.open ? last : ['cAtom', 'cDots'].map($).find(x => x.open); return d ? d.querySelector('.orb-prev') : null; };
 ['cAtom', 'cDots'].forEach(id => $(id).addEventListener('toggle', () => { if ($('cfgBackdrop').style.display === 'flex') orbPreview(orbOpenSlot($(id))); }));
 $('cfgBtn').onclick = openCfg; $('cCancel').onclick = closeCfg;
 $('cfgBackdrop').addEventListener('click', e => { if (e.target === $('cfgBackdrop')) closeCfg(); });
 $('cRem').addEventListener('change', () => { save(K.rem, $('cRem').value); toast('기본 알림: ' + REM_LABEL[$('cRem').value]); });
 $('cInt').addEventListener('change', () => { save(K.rint, $('cInt').value); toast(Number($('cInt').value) ? `${$('cInt').value}분마다 ${rCntOf()}번 다시 울려요` : '다시 울리지 않아요'); });
 $('cCnt').addEventListener('change', () => { save(K.rcnt, $('cCnt').value); });
 $('cSnd').addEventListener('change', () => { save(K.snd, $('cSnd').checked); });
 $('cBank').onclick = () => { closeCfg(); openBank(); };
 /* v3.224 클로드 대화 자동 기록: 서버 받은 기록함(/api/inbox)에서 가져와 조용히 기록에 넣는다 */
 $('cMcp').onclick = () => { fetch('/api/inbox/link', {cache: 'no-store'}).then(r => r.json()).then(o => { if (!o || !o.url) throw 0; const done = () => toast('🔗 연결 주소를 복사했어요 · claude.ai 커넥터에 붙여 넣으세요', 4500);
  (navigator.clipboard ? navigator.clipboard.writeText(o.url).then(done) : Promise.reject()).catch(() => { prompt('이 주소를 복사하세요', o.url); }); }).catch(() => toast('연결 주소를 받지 못했어요 · 잠시 뒤 다시 눌러 주세요')); };
 function inboxApply(items){
  if (memoMode() || !items.length) return -1;
  const p = normUpdate(JSON.stringify({app: 'orbital', type: 'incremental-update', version: 1, records: items}));
  if (p.err) return -1;
  const raw = new Map(items.map(x => [x.id, x.cat || {}])), ids = new Set(recs.map(r => r.id)), add = [];
  p.records.forEach(r => { if (ids.has(r.id)) return; const c = raw.get(r.id) || {};
   if (r.cat && r.cat.p === UNC && c.p) r.cat = Object.assign({}, r.cat, {p: String(c.p), s: c.s ? String(c.s) : ''});   /* 클로드가 새로 정한 주제·부제는 그대로 */
   else if (r.cat && r.cat.s === UNC && c.s) r.cat = Object.assign({}, r.cat, {s: String(c.s)});
   r.auto = false; add.push(r); ids.add(r.id); });
  if (add.length){ recs = add.concat(recs).sort((a, b) => new Date(b.updated) - new Date(a.updated)); add.forEach(r => addToTaxonomy(r.cat)); saveRecs(); refreshAll(); if (tab === 'gal') renderGal(); toast('🤖 클로드 대화에서 ' + add.length + '개가 기록됐어요', 3500); }
  return add.length;
 }
 /* v3.290 클로드 대화에서 넣은 일정 (orbital_add_schedule). 받은 id를 그대로 써서 두 기기가 함께 받아도 하나로 */
 function inboxSch(list){
  const add = cleanSchedules(list).filter(s => !schedules.some(x => x.id === s.id || (x.date === s.date && nkey(x.title) === nkey(s.title)))); if (!add.length) return;
  schedules.push(...add); saveSch(); refreshAll(); toast('📅 클로드가 일정을 넣었어요 · ' + add.map(s => s.title).join(', '), 4000);
 }
 /* v3.326 클로드가 보낸 고침: 질문이 「✏ 고침: 」으로 시작하면 새 기록을 만들지 않고, 그 질문의 답만 바꾼다. 고치기 전 답을 서버에 먼저 남긴 뒤에만 바꾸고, 딱 하나로 정해지지 않으면 손대지 않는다 */
 const FIX_RX = /^✏\s*고침:\s*/;
 async function inboxFix(list){
  if (memoMode() || !list.length) return [];
  const post = b => fetch('/api/inbox', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(b)}).then(r => r.ok ? r.json() : null);
  const find = q => { const k = nkey(q); if (k.length < 4) return null; const same = recs.filter(r => nkey(r.q) === k), h = same.length ? same : recs.filter(r => nkey(r.q).startsWith(k)); return h.length === 1 ? h[0] : null; };
  const jobs = list.map(x => ({x, q: x.q.replace(FIX_RX, ''), r: find(x.q.replace(FIX_RX, ''))})), hit = jobs.filter(j => j.r && !galEditing.has(j.r.id)), miss = jobs.filter(j => !j.r);
  let n = 0;
  if (hit.length){
   const o = await post({old: hit.map(j => ({fix: j.x.id, id: j.r.id, q: j.r.q, a: j.r.a}))}); if (!o || !o.ok || o.kept !== hit.length || memoMode()) return [];
   hit.forEach(j => { const r = recs.find(y => y.id === j.r.id); if (!r || galEditing.has(r.id)) { j.skip = true; return; } r.a = String(j.x.a || '').slice(0, 12000); r.updated = new Date().toISOString(); delete galDraft[r.id]; n++; });
   if (n){ saveRecs(); refreshAll(); if (tab === 'gal') renderGal(); }
  }
  toast([n ? '✏ 클로드가 기록의 답 ' + n + '개를 고쳤어요' : '', miss.length ? '고칠 기록을 못 찾은 것 ' + miss.length + '개: ' + miss.map(j => j.q.slice(0, 20)).join(', ') : ''].filter(Boolean).join(' · ') || '고칠 것이 없어요', 6000);
  return hit.filter(j => !j.skip).concat(miss).map(j => j.x.id);
 }
 function inboxPull(){
  if (inboxPull.busy || document.visibilityState !== 'visible') return; inboxPull.busy = true;
  fetch('/api/inbox', {cache: 'no-store'}).then(r => r.ok ? r.json() : null).then(async o => {
   if (!o || !o.ok) return; const ack = [];
   if (Array.isArray(o.schedules) && o.schedules.length){ inboxSch(o.schedules); ack.push(...o.schedules.map(x => x.id)); }
   if (Array.isArray(o.items) && o.items.length && inboxApply(o.items) >= 0) ack.push(...o.items.map(x => x.id));
   if (Array.isArray(o.fixes) && o.fixes.length) ack.push(...await inboxFix(o.fixes));
   if (ack.length) return fetch('/api/inbox', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ack})});
  }).catch(() => {}).finally(() => { inboxPull.busy = false; });
 }
 setTimeout(inboxPull, 2500); setInterval(inboxPull, 120000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(inboxPull, 800); });
 $('cMemTab').addEventListener('change', () => { try { localStorage.setItem('orbital_memtab_v1', $('cMemTab').checked ? '1' : '0'); } catch(e) {} memTabPaint(); if (!memTabOn() && tab === 'mem') setTab('lv'); });
 $('cFloat').addEventListener('change', () => { try { localStorage.setItem('orbital_float_on', $('cFloat').checked ? '1' : '0'); } catch(e) {} if (!$('cFloat').checked){ const fm = $('floatMsg'); if (fm) fm.classList.remove('on'); } });
 { /* v3.178: 🧠 기억의 점 설정 — 움직이면 바로 시계에 반영, 이 기기에 저장 */
  const body = $('cDotsBody'), saveD = () => { save('orbital_dots_v1', dotsCfg); renderRing(); }, DOTS_ATOM = {fade: '오래된 점이 희미해지는 정도', gap: '점이 퍼진 정도'};   /* 원자 시계에는 줄 안내선·시 링 크기가 없다 */
  const paint = () => { const at = atomOn(); body.innerHTML = DOTS_SET.filter(x => !at || !['guide', 'hourR'].includes(x[0])).map(x => at && DOTS_ATOM[x[0]] ? [x[0], DOTS_ATOM[x[0]], ...x.slice(2)] : x).map(([k, lab, mn, mx, st]) => `<label class="dset"><span>${lab}</span><b id="dv_${k}"></b><input type="range" id="ds_${k}" min="${mn}" max="${mx}" step="${st}"></label>`).join('') + '<label class="cfg-chk"><input type="checkbox" id="ds_subCol"><span>월 링 줄을 과목별 색으로</span></label>';
   DOTS_SET.forEach(([k, , , , , fm]) => { const el = $('ds_' + k); if (!el) return; el.value = dotsCfg[k]; $('dv_' + k).textContent = fm(+dotsCfg[k]); el.addEventListener('input', () => { dotsCfg[k] = +el.value; $('dv_' + k).textContent = fm(dotsCfg[k]); saveD(); }); });
   $('ds_subCol').checked = !!dotsCfg.subCol; $('ds_subCol').addEventListener('change', () => { dotsCfg.subCol = $('ds_subCol').checked ? 1 : 0; saveD(); }); };
  paint(); $('cDotsReset').addEventListener('click', () => { dotsCfg = Object.assign({}, DOTS_DEF); saveD(); paint(); toast('기억의 점: 기본값'); }); $('cAtomOn').addEventListener('change', () => setTimeout(paint));
 }
 { /* v3.279: 🪐 원자 시계 설정 */
  const body = $('cAtomBody'), saveA = () => { save('orbital_atom_v1', atomCfg); renderRing(); atomPaint(); };
  const paint = () => { body.innerHTML = '<label class="cfg-chk"><input type="checkbox" id="asLine"><span>궤도 보이기 (끄면 구와 기억만 남음)</span></label><label class="cfg-chk"><input type="checkbox" id="asRay"><span>기억의 선 보이기 (핵에서 뿜어져 나오는 것)</span></label>' + ATOM_SET.map(([k, lab, mn, mx, st]) => `<label class="dset"><span>${lab}</span><b id="av_${k}"></b><input type="range" id="as_${k}" min="${mn}" max="${mx}" step="${st}"></label>`).join('') + `<label class="dset"><span>구의 글자</span><b></b><select id="asText">${ATOM_TEXT.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label><label class="dset"><span>기억의 선이 도는 방향</span><b></b><select id="asDir">${ATOM_DIR.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;
   $('asDir').value = atomCfg.dir; $('asDir').addEventListener('change', () => { atomCfg.dir = +$('asDir').value; saveA(); });
   $('asText').value = atomCfg.text; $('as_tgap').disabled = atomCfg.text === 'off';
   $('asText').addEventListener('change', () => { atomCfg.text = $('asText').value; $('as_tgap').disabled = atomCfg.text === 'off'; saveA(); });
   $('cAtomOn').checked = !!atomCfg.on; body.hidden = !atomCfg.on;
   $('asLine').checked = !!atomCfg.line; $('asLine').addEventListener('change', () => { atomCfg.line = $('asLine').checked ? 1 : 0; $('as_dust').disabled = !atomCfg.line; saveA(); }); $('as_dust').disabled = !atomCfg.line;
   const rayOff = () => ['as_flow', 'as_jet', 'as_turn', 'as_bend', 'as_puls', 'as_beat', 'asDir'].forEach(k => { $(k).disabled = !atomCfg.ray; });
   $('asRay').checked = !!atomCfg.ray; $('asRay').addEventListener('change', () => { atomCfg.ray = $('asRay').checked ? 1 : 0; rayOff(); saveA(); }); rayOff();
   ATOM_SET.forEach(([k, , , , , fm]) => { const el = $('as_' + k); el.value = atomCfg[k]; $('av_' + k).textContent = fm(+atomCfg[k]); el.addEventListener('input', () => { atomCfg[k] = +el.value; $('av_' + k).textContent = fm(atomCfg[k]); saveA(); }); }); };
  $('cAtomOn').addEventListener('change', () => { atomCfg.on = $('cAtomOn').checked ? 1 : 0; body.hidden = !atomCfg.on; saveA(); });
  $('cAtomReset').addEventListener('click', () => { atomCfg = Object.assign({}, ATOM_DEF); saveA(); paint(); toast('원자 시계: 기본값'); });
  paint(); if (window.ATOM) ATOM.mount($('atomCv')); atomPaint();
 }
  const txtPres = () => ui.mode === 'dark'
   ? [['기본', TXT_DEF.dark.ink, TXT_DEF.dark.muted], ['순백', '#ffffff', '#aebfd8'], ['하늘', '#cfe4ff', '#8fa8cf'], ['연보라', '#ddd2ff', '#a89fd0'], ['연둣', '#cfeeda', '#8fc4ae'], ['살구', '#f4ddc4', '#c0a58a']]
   : [['기본', TXT_DEF.light.ink, TXT_DEF.light.muted], ['진한 검정', '#0f172a', '#5b6b80'], ['남색', '#1b2a5a', '#6b78a8'], ['짙은 녹색', '#17352b', '#5f8577'], ['갈색', '#3b2a1e', '#8f7a68'], ['보라', '#2e2250', '#8a7db5']];
  function paintTxt(){
   $('cInk').value = txtCol[ui.mode].ink; $('cMuted').value = txtCol[ui.mode].muted;
   const sw = $('cTxtSw'); sw.innerHTML = '';
   txtPres().forEach(([n, i, m]) => { const b = document.createElement('button'); b.type = 'button'; const d = document.createElement('i'); d.style.background = i; b.append(d, document.createTextNode(n)); b.onclick = () => setTxt(i, m); sw.append(b); });
  }
  function setTxt(i, m){ txtCol[ui.mode] = {ink: i, muted: m}; txtCol = cleanTxt(txtCol); if (applyTxt()) { try { localStorage.removeItem(K.txt); } catch(e) {} } else save(K.txt, txtCol); paintTxt(); }
  $('cInk').addEventListener('input', () => setTxt($('cInk').value, txtCol[ui.mode].muted));
  $('cMuted').addEventListener('input', () => setTxt(txtCol[ui.mode].ink, $('cMuted').value));
  $('cTxtReset').onclick = () => { setTxt(TXT_DEF[ui.mode].ink, TXT_DEF[ui.mode].muted); toast('글자색을 기본으로 되돌렸어요'); };
 const BK = ['memoLock','memoEnc','memoBox','memoOpen','mrecs','mthemes','mlinks','msources','mrev','sch','memos','done','recs','eng','alarm','themes','rem','snd','notif','rint','rcnt','sources','links','txt','rev','path','study','studyL','schDel'], BKI = BK.concat(['srch','chats']);
 $('cExport').onclick = () => {
  const data = {}; BK.forEach(k => { const v = rawLoad(K0[k]); if (v !== undefined) data[K0[k]] = v; });
  const blob = new Blob([JSON.stringify({app:'orbital', version:2, exported:new Date().toISOString(), data})], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `orbital-backup-${dkey(new Date())}.json`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); toast('백업 파일을 저장했어요');
 };
 const backupText = () => { const data = {}; BK.forEach(k => { const v = rawLoad(K0[k]); if (v !== undefined) data[K0[k]] = v; }); return JSON.stringify({app:'orbital', version:2, exported:new Date().toISOString(), data}); };
 $('cCopy').onclick = () => { const t = backupText(); const ok = () => toast('백업을 복사했어요 · 메모장 등에 붙여넣어 보관하세요'); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, () => { $('cPasteBox').hidden = false; $('cPaste').value = t; $('cPaste').select(); toast('아래 내용을 길게 눌러 복사하세요'); }); else { $('cPasteBox').hidden = false; $('cPaste').value = t; $('cPaste').select(); toast('아래 내용을 길게 눌러 복사하세요'); } };
 $('cPasteBtn').onclick = () => { $('cPasteBox').hidden = !$('cPasteBox').hidden; if (!$('cPasteBox').hidden) $('cPaste').focus(); };
 function applyBackup(text){
  let o=null;try{o=JSON.parse(text);}catch(e){}
  if(!o||o.app!=='orbital'||!o.data||typeof o.data!=='object'||Array.isArray(o.data)){toast('ORBITAL 백업 내용이 아니에요 · .json 백업 파일이나 복사한 내용을 선택해 주세요');return false;}
  const D=o.data, ok=new Set(BKI.map(k=>K0[k]));
  const arrayKeys=[K.sch,K.memos,K.recs,K.srch,K.chats,K.themes,K.sources,K.links,K.bank];
  if(arrayKeys.some(key=>D[key]!==undefined&&!Array.isArray(D[key]))||(D[K.done]!==undefined&&!isObj(D[K.done]))){toast('백업 안에 형식이 맞지 않는 항목이 있어요 · 아무것도 변경하지 않았어요',4000);return false;}
  const changes=[];let n=0,conv=0;
  Object.keys(D).forEach(key=>{if(ok.has(key)){changes.push([key,D[key]]);n++;}});
  if(Array.isArray(D[K.themes])){const idx=changes.findIndex(x=>x[0]===K.themes);if(idx>=0)changes[idx][1]=cleanThemes(D[K.themes]);}
  if(Array.isArray(D[K.links])){const idx=changes.findIndex(x=>x[0]===K.links);if(idx>=0)changes[idx][1]=cleanLinks(D[K.links]);}
  const old=Array.isArray(D[K.srch])?D[K.srch]:[];
  if(old.length){const existing=Array.isArray(D[K.recs])?D[K.recs]:[],stamp=okIso(o.exported)?o.exported:new Date().toISOString(),converted=legacyRecs(old,stamp,existing,true);conv=converted.length;const next=cleanRecs(existing.concat(converted)),idx=changes.findIndex(x=>x[0]===K.recs);if(idx>=0)changes[idx][1]=next;else changes.push([K.recs,next]);}
  if(D[K.chats]!==undefined&&D[K.recs]===undefined)changes.push([K.recMig,false]);
  if(Array.isArray(D[K.sch])){const idx=changes.findIndex(x=>x[0]===K.sch);if(idx>=0)changes[idx][1]=schBack(D[K.sch]);}
  /* 확인 창: '저장 칸 종류 수'(항상 비슷한 값) 대신 실제 개수를 현재와 견줘서 보여줌 */
  const cnt=v=>Array.isArray(v)?v.length:isObj(v)?Object.keys(v).filter(k=>k!=='__day').length:0, ROWS=[['sch','일정'],['memos','메모'],['recs','기록'],['themes','테마'],['links','연결'],['sources','원문'],['rev','복습 기록']];
  const lines=[], less=[]; ROWS.forEach(([k,lb])=>{ if(D[K[k]]===undefined)return; const a=cnt(load(K[k],undefined)), b=cnt(D[K[k]]); lines.push(`· ${lb}: 현재 ${a}개 → 백업 ${b}개`); if(b<a)less.push(`${lb} ${a}→${b}`); });
  const when=okIso(o.exported)?new Date(o.exported).toLocaleString('ko-KR'):'';
  if(!confirm(`백업 내용으로 바꿀까요?${when?`\n백업 시각: ${when}`:''}\n\n${lines.join('\n')||'· (개수를 셀 항목이 없어요)'}${conv?`\n· 이전 형식 기록 변환: ${conv}건`:''}${less.length?`\n\n⚠ 백업이 현재보다 적은 항목이 있어요 (${less.join(', ')}). 이대로 하면 현재 쪽 내용이 줄어요. 두 기기 내용을 모두 살리려면 '합쳐서 불러오기'를 쓰세요.`:''}\n\n같은 이름의 현재 항목은 백업 내용으로 덮어씁니다. 백업에 없는 항목은 유지돼요. 진행 전 현재 데이터를 자동으로 보존하고 저장 결과를 확인합니다.`))return false;
  const previous=changes.map(([key])=>[key,localStorage.getItem(key)]);
  try{changes.forEach(([key,value])=>localStorage.setItem(key,JSON.stringify(value)));changes.forEach(([key,value])=>{const check=JSON.parse(localStorage.getItem(key));if(check===null||check===undefined)throw new Error('verify');});}
  catch(e){previous.forEach(([key,value])=>{try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}catch(_){}});toast('저장 중 문제가 생겨 변경을 취소했어요 · 기존 데이터는 복구를 시도했어요',4500);return false;}
  if(Array.isArray(D[K.themes]))themes=cleanThemes(D[K.themes]);
  toast(n+'개 항목을 불러왔어요'+(conv?` · 기록 ${conv}개 포함`:''));setTimeout(()=>location.reload(),700);return true;
 }

 /* 합쳐서 불러오기: 두 기기의 기억을 하나로. 지운 항목은 합칠 때 되살아날 수 있어요 */
 function mergeBackup(text){
  let o = null; try { o = JSON.parse(text); } catch(e) {}
  if (!o || o.app !== 'orbital' || !o.data || typeof o.data !== 'object' || Array.isArray(o.data)){
   toast('ORBITAL 백업 내용이 아니에요 · .json 백업 파일이나 복사한 내용을 선택해 주세요'); return false;
  }
  const D=o.data;
  const schIn=schBack(cleanSchedules(D[K.sch])), memIn=cleanMemos(D[K.memos]), recIn=cleanRecs(D[K.recs]), lnkIn=cleanLinks(D[K.links]);
  const srcIn=Array.isArray(D[K.sources])?D[K.sources].filter(x=>x&&typeof x==='object'&&typeof x.id==='string'):[];
  if ((D[K.sch]!==undefined && !Array.isArray(D[K.sch])) || (D[K.memos]!==undefined && !Array.isArray(D[K.memos])) || (D[K.recs]!==undefined && !Array.isArray(D[K.recs])) || (D[K.sources]!==undefined && !Array.isArray(D[K.sources]))){
   toast('백업 안에 형식이 맞지 않는 항목이 있어요 · 아무것도 변경하지 않았어요',4000); return false;
  }
  const sch=cleanSchedules(load(K.sch,[])), memos=cleanMemos(load(K.memos,[])), recs=cleanRecs(load(K.recs,[]));
  const sources=Array.isArray(load(K.sources,[]))?load(K.sources,[]):[];
  const sid=new Set(sch.map(x=>x.id)), mid=new Set(memos.map(x=>x.id)), rid=new Set(recs.map(x=>x.id)), srcid=new Set(sources.map(x=>x&&x.id));
  const st={sch:0,memo:0,rec:0,source:0,upd:0,link:0};
  schIn.forEach(x=>{if(!sid.has(x.id)){sch.push(x);sid.add(x.id);st.sch++;}});
  memIn.forEach(x=>{if(!mid.has(x.id)){memos.push(x);mid.add(x.id);st.memo++;}});
  /* 같은 id의 기록이 이미 있어도, 백업 쪽이 더 나중에 수정됐거나(또는 색 강조가 더 들어 있으면) 백업 내용으로 갱신한다 */
  const rIdx=new Map(recs.map((x,i)=>[x.id,i])), hasC=v=>/\{[rbgh]:/.test(v||'');
  recIn.forEach(x=>{
   if(!rid.has(x.id)){recs.push(x);rid.add(x.id);rIdx.set(x.id,recs.length-1);st.rec++;return;}
   const i=rIdx.get(x.id); if(i===undefined)return; const cur=recs[i], u=new Date(x.updated), l=new Date(cur.updated);
   if(u>l||(+u===+l&&x.a!==cur.a&&hasC(x.a)&&!hasC(cur.a))){recs[i]=x;st.upd++;}
  });
  srcIn.forEach(x=>{if(!srcid.has(x.id)){sources.push(x);srcid.add(x.id);st.source++;}});
  const lnkCur=cleanLinks(load(K.links,[])), lnkAll=cleanLinks(lnkCur.concat(lnkIn)); st.link=lnkAll.length-lnkCur.length;
  // Legacy search records are migrated conservatively; same wording alone is not a reason to discard a study session.
  const legacy=Array.isArray(D[K.srch])?D[K.srch]:[];
  const migrated=legacyRecs(legacy,okIso(o.exported)?o.exported:new Date().toISOString(),recs,false);
  migrated.forEach(x=>{if(!rid.has(x.id)){recs.push(x);rid.add(x.id);st.rec++;}});
  const done=Object.assign({},isObj(D[K.done])?D[K.done]:{},load(K.done,{}));
  const themeData=cleanThemes(load(K.themes,[]).concat(Array.isArray(D[K.themes])?D[K.themes]:[]));
  recs.sort((a,b)=>new Date(b.updated)-new Date(a.updated));
  /* v3.109: 문제은행은 백업에 넣지 않아요 (그림은 기기마다 따로 저장되므로 글자만 옮겨지면 그림 없는 문제가 생겨요) */
  const changes=[[K.sch,sch],[K.memos,memos],[K.recs,recs],[K.sources,sources],[K.done,done],[K.themes,themeData],[K.links,lnkAll]];
  if (D[K.eng]!==undefined) changes.push([K.eng,D[K.eng]]);
  if (D[K.txt]!==undefined&&D[K.txt]!==null) changes.push([K.txt,cleanTxt(D[K.txt])]);
  ['alarm','rem','snd','notif','rint','rcnt'].forEach(k=>{if(D[K[k]]!==undefined)changes.push([K[k],D[K[k]]]);});
  if (!confirm(`백업을 기존 기록에 합칠까요?\n\n추가 예정: 일정 ${st.sch}건 · 메모 ${st.memo}건 · 기록 ${st.rec}건 · 원문 대화 ${st.source}건 · 연결 ${st.link}건\n백업 쪽이 더 최신이라 내용(색 강조 포함)을 갱신할 검색 기록 ${st.upd}건\n\n같은 질문이라는 이유만으로 기록을 합치거나 삭제하지 않습니다. 기존 데이터는 유지됩니다.`)) return false;
  const previous=changes.map(([key])=>[key,localStorage.getItem(key)]);
  try{
   changes.forEach(([key,value])=>localStorage.setItem(key,JSON.stringify(value)));
   changes.forEach(([key,value])=>{const check=JSON.parse(localStorage.getItem(key)); if(check===null||check===undefined)throw new Error('verify');});
  }catch(e){
   previous.forEach(([key,value])=>{try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}catch(_){}});
   toast('저장 중 문제가 생겨 변경을 취소했어요 · 기존 데이터는 복구를 시도했어요',4500);return false;
  }
  toast(`병합 완료 · 일정 +${st.sch} · 메모 +${st.memo} · 기록 +${st.rec} · 갱신 ${st.upd} · 원문 +${st.source} · 연결 +${st.link}`,5000);
  setTimeout(()=>location.reload(),1000); return true;
 }
 /* ---------- 새 대화 업데이트 JSON (v3.23: 여러 파일 · 분류 자동 정렬 · 시각 보정) ---------- */
 const strip2 = v => dnorm(stripCh(v));
 /* AI가 적어 온 분류를 기존 테마›주제›부제(장) 이름에 맞춘다. 맞출 수 없으면 가까운 곳 → 그래도 없으면 미분류 */
 function fitCat(cat, q){
  const c = cleanCat(cat);
  if (!c) return classify(q, []).cat;
  const th = themes.find(x => nkey(x.name) === nkey(c.t));
  if (!th) return canonCat(c);                       /* 새 테마는 그대로 새로 만든다 */
  const hint = [q, c.p, c.s, c.d].filter(Boolean).join(' ');
  let tp = c.p && th.topics.find(x => nkey(x.name) === nkey(c.p));
  if (!tp){ const g = classify(hint, [th.name]).cat; tp = th.topics.find(x => x.name === g.p); }
  if (!tp) return {t: th.name, p: UNC, s: UNC, d: ''};
  let sb = c.s && (tp.subs.find(x => nkey(x) === nkey(c.s)) || tp.subs.find(x => strip2(x) === strip2(c.s)));
  if (!sb){ const g = classify(hint, [th.name, tp.name]).cat; sb = tp.subs.includes(g.s) ? g.s : ''; }
  if (!sb) return {t: th.name, p: tp.name, s: UNC, d: ''};
  const dd = c.d ? (getDots(tp, sb).find(x => nkey(x) === nkey(c.d)) || c.d) : '';
  const out = {t: th.name, p: tp.name, s: sb, d: dd, e: '', f: '', g: ''}; let rest = dd ? [sb, dd] : null;
  ['e', 'f', 'g'].forEach(k => { const v = c[k]; if (!v || !rest){ rest = null; return; } const hit = kidsOf(tp, rest).find(x => nkey(x) === nkey(v)) || v; out[k] = hit; rest = rest.concat(hit); });
  return out;
 }
 /* 업데이트 JSON 한 개를 검사하고 정리한다. 기존 데이터는 건드리지 않는다 */
 function normUpdate(text){
  let o = null; try { o = JSON.parse(text); } catch(e) {}
  if (!o || typeof o !== 'object' || Array.isArray(o)) return {err: 'JSON을 읽을 수 없어요'};
  if (o.type === 'theme-pack' || (o.document && !o.type)) return {err: 'AI에게 주는 안내 파일이에요 · AI가 만들어 준 업데이트 JSON을 선택하세요'};
  if (o.app !== 'orbital' || o.type !== 'incremental-update' || o.version !== 1 || (!Array.isArray(o.records) && !Array.isArray(o.sources))) return {err: '업데이트 JSON 형식이 아니에요'};
  const rawR = Array.isArray(o.records) ? o.records : [], rawS = Array.isArray(o.sources) ? o.sources : (isObj(o.source) ? [o.source] : []);
  if (rawR.some(r => !isObj(r) || typeof r.q !== 'string' || !r.q.trim() || (r.a !== undefined && typeof r.a !== 'string')) || rawS.some(r => !isObj(r) || (r.content !== undefined && typeof r.content !== 'string'))) return {err: '형식이 맞지 않는 기록이 들어 있어요'};
  const now = new Date(), nowIso = now.toISOString(), tzo = now.getTimezoneOffset() * 60000;
  let tfix = 0;
  /* 미래 시각 보정: 현지 시각에 Z를 잘못 붙인 경우(예: 한국 10:03 → 10:03Z)를 되돌리고, 그래도 미래면 지금으로 */
  const fixT = v => { if (!okIso(v)) return v; const t = new Date(v); if (t <= now) return v; tfix++; const b = new Date(t.getTime() + tzo); return b <= now ? b.toISOString() : nowIso; };
  const srcs = rawS.map(r => ({id: typeof r.id === 'string' && r.id.trim() ? r.id : `src-${uid()}`, title: typeof r.title === 'string' ? r.title.slice(0, 200) : '가져온 대화', provider: typeof r.provider === 'string' ? r.provider.slice(0, 60) : (typeof o.sourceName === 'string' ? o.sourceName.slice(0, 60) : '외부 AI'), created: okIso(r.created) ? fixT(r.created) : (okIso(o.createdAt) ? fixT(o.createdAt) : nowIso), content: typeof r.content === 'string' ? r.content.slice(0, 200000) : ''}));
  const only = srcs.length === 1 ? srcs[0].id : '';
  let fit = 0, unc = 0;
  const recs2 = cleanRecs(rawR.map(r => Object.assign({}, r, {created: fixT(r.created), updated: fixT(r.updated), src: typeof r.src === 'string' ? r.src : only}))).map((r, i) => {
   const before = canonCat(cleanCat(rawR[i].cat)) || {t: '', p: '', s: '', d: ''}, c = fitCat(rawR[i].cat, r.q);
   if (c.t !== before.t || c.p !== before.p || c.s !== before.s) fit++;
   if (c.p === UNC || c.s === UNC || c.t === UNC) unc++;
   return Object.assign(r, {cat: c, auto: true});
  });
  return {records: recs2, sources: srcs, fit, unc, tfix};
 }
 function applyUpdates(items){
  const cur = cleanRecs(load(K.recs, [])), ids = new Set(cur.map(r => r.id));
  const curS = Array.isArray(load(K.sources, [])) ? load(K.sources, []) : [], sids = new Set(curS.map(r => r && r.id));
  const addR = [], addS = [], errs = []; let dupR = 0, dupS = 0, fit = 0, unc = 0, tfix = 0, ok = 0;
  items.forEach(it => {
   const p = normUpdate(it.text); if (p.err){ errs.push(`✕ ${it.name} — ${p.err}`); return; }
   ok++; fit += p.fit; unc += p.unc; tfix += p.tfix;
   p.records.forEach(r => { if (ids.has(r.id)){ dupR++; return; } ids.add(r.id); addR.push(r); });
   p.sources.forEach(r => { if (sids.has(r.id)){ dupS++; return; } sids.add(r.id); addS.push(r); });
  });
  if (!addR.length && !addS.length){ toast(errs.length ? errs.join('\n') : '새로 추가할 기록이 없어요 · 이미 가져온 파일이에요', 5000); return false; }
  const msg = `업데이트 내용을 확인해 주세요.\n\n파일 ${ok}개 확인${errs.length ? ' · 읽지 못한 파일 ' + errs.length + '개' : ''}\n새 기록 ${addR.length}건 · 이미 있는 ${dupR}건\n새 원문 ${addS.length}건 · 이미 있는 ${dupS}건\n분류를 기존 장 이름에 맞춘 기록 ${fit}건 · 미분류 ${unc}건${tfix ? '\n시각을 보정한 항목 ' + tfix + '건' : ''}${errs.length ? '\n\n' + errs.join('\n') : ''}\n\n기존 데이터는 삭제하지 않습니다. 반영할까요?`;
  if (!confirm(msg)) return false;
  const nextR = cur.concat(addR).sort((a, b) => new Date(b.updated) - new Date(a.updated)), nextS = curS.concat(addS), changes = [[K.recs, nextR], [K.sources, nextS]], previous = changes.map(([key]) => [key, localStorage.getItem(key)]);
  try { changes.forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value))); changes.forEach(([key, value]) => { const check = JSON.parse(localStorage.getItem(key)); if (!Array.isArray(check) || check.length !== value.length) throw new Error('verify'); }); }
  catch(e){ previous.forEach(([key, value]) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch(_) {} }); toast('저장 중 문제가 생겨 변경을 취소했어요 · 기존 데이터는 복구를 시도했어요', 4500); return false; }
  addR.forEach(r => addToTaxonomy(r.cat));
  toast(`업데이트 완료 · 기록 +${addR.length} · 원문 +${addS.length}` + (unc ? ` · 미분류 ${unc}건은 🏷로 이름을 붙여 주세요` : ''), 5000); setTimeout(() => location.reload(), 1100); return true;
 }
 $('cUpdate').onclick = () => $('cFileUpdate').click();
 $('cFileUpdate').addEventListener('change', () => {
  const fs = [...$('cFileUpdate').files]; if (!fs.length) return;
  Promise.all(fs.map(f => new Promise(res => { const rd = new FileReader(); rd.onload = () => res({name: f.name, text: String(rd.result)}); rd.onerror = () => res({name: f.name, text: ''}); rd.readAsText(f); })))
   .then(items => { applyUpdates(items); $('cFileUpdate').value = ''; });
 });

 /* ---------- 테마별 정리 패키지: AI에게 첨부하는 안내 파일 (ORBITAL에 가져오는 파일이 아님) ---------- */
 const SLUGS = {'전기기사': 'ek'};
 const slugOf = n => SLUGS[n] || (/^[A-Za-z0-9_-]+$/.test(n) ? n.toLowerCase() : 't' +[...n].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36));
 function buildPack(themeName){
  const now = new Date(), ymd = dkey(now).replace(/-/g, ''), th = themeName ? themes.find(x => x.name === themeName) : null, slug = th ? slugOf(th.name) : 'etc';
  const rules = [
   '이 파일은 AI에게 첨부하는 안내서예요. 이 파일 자체를 ORBITAL에 가져오지 마세요. AI가 만든 별도의 업데이트 JSON만 가져옵니다.',
   '새로 나눈 대화에서 ' + (th ? `“${th.name}” 테마에 해당하는 질문·답변만` : '테마를 가리지 않고 질문·답변을') + ' 골라 records에 넣으세요. 대화 속 질문 하나가 records 한 건입니다.',
   th ? `cat.t는 반드시 “${th.name}” 그대로 쓰세요.` : 'cat.t는 themes 목록 중 가장 알맞은 이름을 그대로 쓰세요. 맞는 테마가 없으면 “미분류”를 쓰고 p, s, d는 빈 문자열로 두세요.',
   th ? 'cat.p(주제)와 cat.s(부제)는 taxonomy에 있는 이름을 글자 하나도 바꾸지 말고 그대로 쓰세요. 새 이름을 만들지 마세요. 맞는 것이 없으면 가장 가까운 p를 쓰고 s는 “미분류”로 두세요.' : 'themes 목록에 없는 새 테마를 만들지 마세요. 필요하면 사용자가 나중에 정리합니다.',
   th ? 'cat.d(소제)는 그 부제의 dots 중 맞는 것이 있으면 그 이름을, 없으면 짧은 새 이름을 쓰세요. 확실하지 않으면 빈 문자열로 두세요.' : 'cat.d, cat.e, cat.f, cat.g는 빈 문자열로 두세요.',
   ...(th ? ['소제 아래로 더 내려갈 때만 cat.e(항목), cat.f(세부항목), cat.g(개념)을 쓰세요. 위 단계가 비어 있으면 아래 단계도 비워 두세요. 각 부제의 deep에서 키는 위 단계 이름을 “ > ”로 이은 경로이고, 값은 그 아래 단계 이름 목록입니다(예: 소제 이름이 키이면 값은 항목들). 맞는 이름이 있으면 그대로, 없으면 짧은 새 이름을 쓰고, 확실하지 않으면 빈 문자열로 두세요.'] : []),
   'q는 사용자가 실제로 한 질문 그대로, a는 답변의 핵심을 원문 표현 위주로(수식과 결론은 유지, 1500자 이내) 적으세요.',
   'created와 updated는 그 대화가 실제로 이루어진 시각입니다. ISO 8601 UTC(끝에 Z)로 쓰세요. 한국 시각(KST)을 알면 9시간을 빼서 Z로 바꾸세요. 모르면 createdAt과 같게 두세요. 미래 시각은 쓰지 마세요.',
   `id는 “${slug}-<AI이름 소문자>-${ymd}-001”처럼 001부터 번호를 붙이고, 같은 파일 안에서 겹치지 않게 하세요.`,
   'sources는 빈 배열로 두세요. 사용자가 원문 보관을 따로 요청한 경우에만 대화 원문을 그대로 넣습니다.',
   '같은 질문이 다른 날짜·다른 맥락에서 반복되면 각각 별도 기록으로 남기세요. 이전 내용이 틀렸다면 기존 기록을 고치지 말고 정정하는 새 기록으로 남기세요.',
   '메모는 사용자가 직접 쓴 것만 메모입니다. AI의 답변을 메모로 분류하지 마세요. eng는 이 AI의 이름(gemini, chatgpt, claude 중 하나)으로, auto는 true로 두세요.',
   '최종 결과는 유효한 UTF-8 JSON 하나만 내세요. 앞뒤 설명문과 주석을 넣지 마세요. 파일을 만들 수 있으면 orbital-update-' + slug + '-' + ymd + '-<AI이름>.json 으로, 만들 수 없으면 코드 블록 하나에 JSON만 담아 주세요.'
  ];
  const pack = {document: 'ORBITAL 테마 정리 패키지', app: 'orbital', type: 'theme-pack', version: 1, generatedAt: now.toISOString(), theme: th ? th.name : '(테마 미정 · 전체)', purpose: '이 파일을 AI에게 첨부하고 “이번 주에 나눈 대화를 이 안내서의 규칙대로 업데이트 JSON으로 만들어 줘”라고 요청하세요.', rules};
  pack.output_template = {app: 'orbital', type: 'incremental-update', version: 1, sourceName: '<AI 이름>', createdAt: '<지금 시각, ISO 8601 UTC>', records: [{id: `${slug}-<ai>-${ymd}-001`, q: '<질문>', a: '<답변 핵심>', cat: {t: th ? th.name : '<테마>', p: '<주제>', s: '<부제>', d: '<소제 또는 빈 문자열>', e: '', f: '', g: ''}, eng: '<gemini|chatgpt|claude>', created: '<ISO 8601 UTC>', updated: '<ISO 8601 UTC>', auto: true, keptId: ''}], sources: []};
  if (th) pack.taxonomy = {t: th.name, topics: th.topics.map(tp => ({p: tp.name, subs: tp.subs.map(sb => { const o = {s: sb, dots: getDots(tp, sb).slice()}, dp = {}; if (tp.deep) Object.keys(tp.deep).forEach(k => { const q = k.split('\u0001'); if (q[0] === sb && q.length >= 2) dp[q.slice(1).join(' > ')] = tp.deep[k].slice(); }); if (Object.keys(dp).length) o.deep = dp; return o; })}))};
  else pack.themes = themes.map(x => x.name).filter(n => n !== UNC);
  return {pack, slug, ymd};
 }
 function fillPackSel(){
  const el = $('cPackT'), keep = el.value; el.innerHTML = '';
  themes.filter(x => x.name !== UNC).forEach(x => { const o = document.createElement('option'); o.value = x.name; o.textContent = '🌌 ' + x.name; el.append(o); });
  const o = document.createElement('option'); o.value = ''; o.textContent = '그 밖의 대화 (테마를 모를 때 · 가벼운 안내서)'; el.append(o);
  if (keep && [...el.options].some(x => x.value === keep)) el.value = keep; else if (el.options.length > 1) el.selectedIndex = 0;
 }
 $('cPack').onclick = () => {
  const {pack, slug, ymd} = buildPack($('cPackT').value);
  const blob = new Blob([JSON.stringify(pack, null, 2)], {type: 'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `orbital-pack-${slug}-${ymd}.json`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  toast(`정리 패키지를 저장했어요 · ${pack.theme} · AI에게 첨부하세요`, 4500);
 };
 $('cRestore').onclick = () => { $('cRestoreBox').hidden = !$('cRestoreBox').hidden; };
 function openSrc(id){
  const s = (Array.isArray(load(K.sources, [])) ? load(K.sources, []) : []).find(x => x && x.id === id); if (!s){ toast('보관된 원문이 없어요'); return; }
  $('srcTitle').textContent = s.title || '원문 대화'; $('srcMeta').textContent = `${s.provider || ''} · ${ago(s.created)}`; $('srcBody').textContent = s.content || '(내용 없음)'; $('srcBackdrop').style.display = 'flex';
 }
 const closeSrc = () => { $('srcBackdrop').style.display = 'none'; };
 $('srcClose').onclick = closeSrc; $('srcBackdrop').addEventListener('click', e => { if (e.target === $('srcBackdrop')) closeSrc(); });
 $('cMerge').onclick = () => $('cFileM').click();
 $('cFileM').addEventListener('change', () => {
  const f = $('cFileM').files[0]; if (!f) return;
  const rd = new FileReader(); rd.onload = () => { mergeBackup(String(rd.result)); $('cFileM').value = ''; }; rd.onerror = () => toast('파일을 읽지 못했어요 · 백업 복사/붙여넣기를 써 보세요'); rd.readAsText(f);
 });
 $('cPasteMerge').onclick = () => { const t = $('cPaste').value.trim(); if (!t){ toast('붙여넣을 내용이 없어요'); return; } mergeBackup(t); };
 $('cImport').onclick = () => $('cFile').click();
 $('cFile').addEventListener('change', () => {
  const f = $('cFile').files[0]; if (!f) return;
  const rd = new FileReader(); rd.onload = () => { applyBackup(String(rd.result)); $('cFile').value = ''; }; rd.onerror = () => toast('파일을 읽지 못했어요 · 백업 복사/붙여넣기를 써 보세요'); rd.readAsText(f);
 });
 $('cPasteGo').onclick = () => { const t = $('cPaste').value.trim(); if (!t){ toast('붙여넣을 내용이 없어요'); return; } applyBackup(t); };
 /* ---------- 구글 연동: Apps Script 웹 앱 경유로 드라이브에 백업 ---------- */
 function paintSync(){
  if (!$('gUrl').value && syncCfg.url) $('gUrl').value = syncCfg.url;
  if (ON_CF){ const c = typeof CS !== 'undefined' && CS ? CS.st() : {}; $('gSyncInfo').textContent = '자동 동기화 켜짐 · 버전 ' + (c.rev || 0) + (c.dirty ? ' · 올릴 변경 있음' : '') + (c.last ? ' · 마지막 맞춤: ' + new Date(c.last).toLocaleString() : ''); return; }
  $('gSyncInfo').textContent = syncCfg.url ? (syncCfg.last ? '마지막 연동: ' + new Date(syncCfg.last).toLocaleString() : 'URL 저장됨 · 아직 연동 전') : 'URL을 저장하면 버튼이 동작해요';
 }
 function gUrlOk(){
  if (ON_CF) return '/api/backup';
  const u = ($('gUrl').value || '').trim();
  if (!/^https:\/\/script\.google\.com\//.test(u)){ toast('웹 앱 URL(끝이 /exec)을 먼저 넣고 저장해 주세요'); return ''; }
  return u;
 }
 function gSaveUrl(){
  const u = ($('gUrl').value || '').trim();
  if (!/^https:\/\//.test(u)){ toast('https:// 로 시작하는 URL을 넣어주세요'); return; }
  syncCfg = cleanSync({url: u, last: syncCfg.last}); save(K.sync, syncCfg); paintSync(); toast('URL을 저장했어요');
 }
 function gTest(){
  const u = gUrlOk(); if (!u) return;
  toast('구글에 연결해 보는 중…');
  fetch(u).then(r => r.json()).then(o => { if (o && (o.app === 'orbital' || o.empty)) toast(o.empty ? '연결 좋아요 · 구글에 백업이 아직 없어요' : '연결 좋아요 · 구글에 백업이 있어요'); else throw new Error('bad'); }).catch(() => toast('연결 실패 · 배포 권한(모든 사용자)과 URL을 확인해 주세요'));
 }
 function gUpNow(){
  const u = gUrlOk(); if (!u) return;
  toast('구글에 올리고 있어요…');
  fetch(u, {method: 'POST', body: backupText()}).then(r => r.json()).then(o => {
   if (o && o.ok){ syncCfg.last = o.at || new Date().toISOString(); save(K.sync, syncCfg); paintSync(); toast('구글 백업 완료 ☁️'); }
   else throw new Error('bad');
  }).catch(() => toast('업로드 실패 · 스크립트를 다시 배포했는지 확인해 주세요'));
 }
 function gDlNow(){
  const u = gUrlOk(); if (!u) return;
  toast('구글에서 가져오는 중…');
  fetch(u).then(r => r.json()).then(o => {
   if (!o || o.app !== 'orbital' || o.empty){ toast('구글에 백업이 아직 없어요 · 먼저 올려주세요'); return; }
   const when = okIso(o.exported) ? new Date(o.exported).toLocaleString() : '시각 미상';
   if (!confirm('구글 백업(' + when + ')을 불러옵니다.\n이 기기의 현재 내용이 백업 내용으로 바뀌어요. 계속할까요?')) return;
   applyBackup(JSON.stringify(o));
   syncCfg.last = new Date().toISOString(); save(K.sync, syncCfg); paintSync();
  }).catch(() => toast('불러오기 실패 · URL과 배포 권한을 확인해 주세요'));
 }
 $('gLink').onclick = gSaveUrl;
 $('gTest').onclick = gTest;
 $('gUp').onclick = gUpNow;
 $('gDl').onclick = gDlNow;
 /* v3.182: Cloudflare 백업 — 구글 백업 한 번 가져오기(이관), 날짜별 이전 백업에서 복원 */
 function gFromGoogle(){
  const u = ($('gUrl').value || syncCfg.url || '').trim();
  if (!/^https:\/\/script\.google\.com\//.test(u)){ toast('아래 칸에 예전 구글 웹 앱 URL(끝이 /exec)을 넣어 주세요', 5000); $('gUrl').focus(); return; }
  toast('구글에서 가져오는 중…');
  fetch(u).then(r => r.json()).then(o => {
   if (!o || o.app !== 'orbital' || o.empty){ toast('구글에 백업이 없어요 · 예전 주소에서 먼저 ☁️ 구글에 백업을 눌러 주세요', 6000); return; }
   if (applyBackup(JSON.stringify(o)) !== false) toast('가져왔어요 · 자동으로 서버에 올라가요', 5000);
  }).catch(() => toast('구글에서 가져오지 못했어요 · URL을 확인해 주세요'));
 }
 function gHistory(){
  fetch('/api/backup/list').then(r => r.json()).then(o => {
   const it = (o && o.items) || [];
   if (!it.length){ toast('저장된 이전 백업이 없어요'); return; }
   const rows = it.slice(0, 15).map((x, i) => (i + 1) + ') ' + new Date(x.at).toLocaleString('ko-KR') + ' · ' + Math.max(1, Math.round((x.size || 0) / 1024)) + 'KB');
   const pick = parseInt(prompt('어느 백업으로 되돌릴까요? 번호를 입력하세요\n\n' + rows.join('\n')) || '', 10);
   if (!(pick >= 1 && pick <= rows.length)) return;
   return fetch('/api/backup/get?at=' + encodeURIComponent(it[pick - 1].at)).then(r => r.text()).then(t => applyBackup(t));
  }).catch(() => toast('이전 백업 목록을 불러오지 못했어요'));
 }
 /* ---------- v3.183: 실시간 동기화 (Cloudflare 주소에서만) ----------
    - 이 기기에서 바뀌면 4초 뒤 서버에 올림(버전 번호 base를 같이 보내, 그 사이 다른 기기가 바꿨으면 거절됨)
    - 앱을 열 때·화면으로 돌아올 때·30초마다 서버 버전을 확인해 더 새것이면 받아서 화면을 다시 그림
    - 양쪽이 동시에 바뀌었으면(충돌) 같은 id끼리 더 나중에 고친 쪽을 남기고 합친 뒤 올림 (지운 일정은 schDel 로 막음. 그 밖의 지운 항목은 되살아날 수 있음)
    - 처음 연결하는 기기에 데이터가 있으면 덮어쓰지 않고 합침 */
 const CS = (() => {
  if (!ON_CF) return null;
  const SK = 'orbital_cfsync_v1', KEYS = new Set(BK.map(k => K0[k]));
  const rd = () => { try { return JSON.parse(localStorage.getItem(SK)) || {}; } catch(e) { return {}; } };
  let st = Object.assign({rev: 0, dirty: false, init: false, dev: '', last: ''}, rd());
  if (!st.dev) st.dev = (/Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'phone-' : 'pc-') + Math.random().toString(36).slice(2, 7);
  const _set = Storage.prototype.setItem, _rm = Storage.prototype.removeItem;
  let mute = 0, timer = 0, busy = false, seq = 0;
  const persist = () => { mute++; try { _set.call(localStorage, SK, JSON.stringify(st)); } catch(e) {} mute--; };
  const touched = k => { if (mute || !KEYS.has(k)) return; seq++; if (!st.dirty){ st.dirty = true; persist(); } clearTimeout(timer); timer = setTimeout(push, 4000); };
  Storage.prototype.setItem = function(k, v){ const r = _set.call(this, k, v); if (this === localStorage) touched(k); return r; };
  Storage.prototype.removeItem = function(k){ const r = _rm.call(this, k); if (this === localStorage) touched(k); return r; };
  const writeAll = data => { mute++; try { Object.keys(data).forEach(k => { if (KEYS.has(k)) _set.call(localStorage, k, JSON.stringify(data[k])); }); } finally { mute--; } };
  const localData = () => JSON.parse(backupText()).data;
  const hasData = d => ['sch', 'memos', 'recs', 'mrecs', 'mthemes', 'memoBox'].some(k => Array.isArray(d[K0[k]]) && d[K0[k]].length);
  const stamp = x => { if (!x || typeof x !== 'object') return 0; const v = x.updated || x.up || x.edited || x.at || x.created || x.ts || 0; const t = typeof v === 'number' ? v : Date.parse(v); return isNaN(t) ? 0 : t; };
  /* 합치기: 배열(id 있는 항목)은 id별로 더 나중 것, 객체는 키별로(이 기기 우선), 나머지는 이 기기 값 */
  /* v3.210: 레벨 탭 기록(평가 점수·하루 두 번 평가·미션 연속일)도 기기끼리 맞춘다. 충돌하면 주제별로 더 많이·나중에 본 쪽, 통과는 한쪽이라도 했으면 통과. */
  function mergePath(a, b){
   const O = x => x && typeof x === 'object' && !Array.isArray(x), mx = (x, y) => (x || '') >= (y || '') ? (x || y) : y, out = {};
   new Set(Object.keys(a).concat(Object.keys(b))).forEach(k => {
    const x = a[k], y = b[k]; if (!O(x) || !O(y)){ out[k] = O(x) ? x : y; return; }
    if (k === '\u0001day'){
     const late = (x.last || '') >= (y.last || '') ? x : y, d = Object.assign({}, y, x);
     d.t = mx(x.t, y.t); d.last = late.last; d.n = (x.last || '') === (y.last || '') ? Math.max(x.n | 0, y.n | 0) : late.n; d.best = Math.max(x.best | 0, y.best | 0, d.n | 0);
     const sx = O(x.sl) ? x.sl : null, sy = O(y.sl) ? y.sl : null; d.sl = sx && sy ? (sx.d === sy.d ? Object.assign({}, sy, sx) : (sx.d > sy.d ? sx : sy)) : (sx || sy || undefined);
     const cx = O(x.tc) ? x.tc : null, cy = O(y.tc) ? y.tc : null; d.tc = cx && cy ? (cx.d === cy.d ? {d: cx.d, n: Math.max(cx.n | 0, cy.n | 0)} : (cx.d > cy.d ? cx : cy)) : (cx || cy || undefined);
     d.nf = mx(x.nf, y.nf); if (d.sl === undefined) delete d.sl; if (d.tc === undefined) delete d.tc; out[k] = d; return;
    }
    const t = Object.assign({}, y, x); t.order = Array.isArray(x.order) && x.order.length ? x.order : (Array.isArray(y.order) ? y.order : []); t.gaps = Object.assign({}, O(y.gaps) ? y.gaps : {}, O(x.gaps) ? x.gaps : {});
    const tx = O(x.tests) ? x.tests : {}, ty = O(y.tests) ? y.tests : {}; t.tests = {};
    new Set(Object.keys(tx).concat(Object.keys(ty))).forEach(pn => { const p = tx[pn], q = ty[pn]; if (!O(p) || !O(q)){ t.tests[pn] = O(p) ? p : q; return; }
     const w = (p.n | 0) !== (q.n | 0) ? ((p.n | 0) > (q.n | 0) ? p : q) : ((p.d || '') >= (q.d || '') ? p : q); t.tests[pn] = Object.assign({}, w, {pass: !!(p.pass || q.pass), best: Math.max(p.best | 0, q.best | 0), kind: p.kind === 'test' && p.pass ? 'test' : q.kind === 'test' && q.pass ? 'test' : w.kind}); });
    out[k] = t;
   });
   return out;
  }
  /* v3.226: 공부 탭 상태 — 수업·문제마다 나중에 푼 쪽, 과외 계획은 나중에 짠 쪽 */
  function mergeStudy(a, b){
   const o = Object.assign({}, b, a), pick = (x, y) => { const r = Object.assign({}, y || {}); Object.keys(x || {}).forEach(k => { const p = x[k], q = r[k]; r[k] = !q || ((p && p.at) || 0) >= ((q && q.at) || 0) ? p : q; }); return r; };
   o.les = pick(a.les, b.les); o.q = pick(a.q, b.q); o.done = Object.assign({}, b.done || {}, a.done || {});
   o.tutor = ((a.tutor && a.tutor.at) || 0) >= ((b.tutor && b.tutor.at) || 0) ? (a.tutor || b.tutor || null) : b.tutor;
   o.mcs = pick(a.mcs, b.mcs); o.qp = pick(a.qp, b.qp); delete o.ml;
   o.rvw = pick(a.rvw, b.rvw); o.bk = ((a.bk && a.bk.at) || 0) >= ((b.bk && b.bk.at) || 0) ? (a.bk || b.bk) : b.bk; if (!o.bk) delete o.bk; return o;   /* v3.329: 책 위치는 나중에 고른 쪽, 복습 자리는 나중에 푼 쪽 */
  }
  const uniq = (k, a, b) => k === K0.themes || k === K0.mthemes ? cleanThemes(a.concat(b)) : k === K0.links || k === K0.mlinks ? cleanLinks(a.concat(b)) : null;   /* v3.284: 폴더·연결은 id가 없어 한쪽 것만 남던 것을 양쪽 다 합침 */
  function merge(mine, theirs){
   memoBoxUp(mine); memoBoxUp(theirs);
   const out = Object.assign({}, theirs);
   Object.keys(mine).forEach(k => {
    const a = mine[k], b = theirs[k];
    if (k === K0.path && a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)){ out[k] = mergePath(a, b); return; }
    if (k === K0.studyL && a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)){ const o = Object.assign({}, b); Object.keys(a).forEach(x => { if (!o[x] || ((a[x] && a[x].at) || 0) >= ((o[x] && o[x].at) || 0)) o[x] = a[x]; }); out[k] = o; return; }
    if (k === K0.study && a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)){ out[k] = mergeStudy(a, b); return; }
    if (k === K0.schDel && a && b){ const o = Object.assign({}, b); Object.keys(a).forEach(x => { o[x] = Math.max(+a[x] || 0, +o[x] || 0); }); out[k] = o; return; }
    if (Array.isArray(a) && Array.isArray(b)){ const u = uniq(k, a, b); if (u){ out[k] = u; return; } }
    if (Array.isArray(a) && Array.isArray(b) && a.concat(b).every(x => x && typeof x === 'object' && typeof x.id === 'string')){
     const m = new Map(); b.forEach(x => m.set(x.id, x)); a.forEach(x => { const o = m.get(x.id); if (!o || stamp(x) >= stamp(o)) m.set(x.id, x); });
     out[k] = [...m.values()];
    } else if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) out[k] = Object.assign({}, b, a);
    else out[k] = a;
   });
   { const del = out[K0.schDel]; if (del && typeof del === 'object' && Array.isArray(out[K0.sch])) out[K0.sch] = out[K0.sch].filter(s => !(s && del[s.id] >= stamp(s))); }   /* v3.342: 지운 뒤에 다시 고치지 않은 일정은 뺀다 */
   return memoBoxUp(out);
  }
  const info = t => { st.last = new Date().toISOString(); persist(); if (t) toast(t, 3500); paintSync(); };
  const editing = () => { const e = document.activeElement; return !!(e && /^(INPUT|TEXTAREA)$/.test(e.tagName) && e.value && e.type !== 'range') || [...document.querySelectorAll('.modal-backdrop')].some(m => m.style.display && m.style.display !== 'none' && !(m.id === 'mpBackdrop' && mpMode === 'today')); };
  const reload = msg => { try { sessionStorage.setItem('orbital_cfsync_msg', msg); const v = $('barInput').value; if (v.trim()) sessionStorage.setItem('orbital_bar_keep', JSON.stringify([memoMode() ? 'memo' : tab, v])); } catch(e) {} location.reload(); };
  async function getDoc(){ const r = await fetch('/api/sync/doc', {cache: 'no-store'}); const o = await r.json(); return {rev: parseInt(r.headers.get('X-Rev') || o.rev || '0', 10) || 0, doc: o}; }
  async function push(){
   if (busy){ clearTimeout(timer); timer = setTimeout(push, 2000); return; }
   if (!st.dirty) return;
   busy = true; const mySeq = seq;
   try {
    const r = await fetch('/api/sync?base=' + st.rev + '&dev=' + encodeURIComponent(st.dev), {method: 'POST', body: backupText()});
    if (r.status === 401) return;
    const o = await r.json();
    if (o.ok){ st.rev = o.rev; if (seq === mySeq) st.dirty = false; info(''); }
    else if (o.conflict){ busy = false; if (editing()){ clearTimeout(timer); timer = setTimeout(push, 8000); return; } await resolve(); return; }   /* v3.342: 글을 쓰는 중이면 다 쓴 뒤에 합침 */
    else if (o.err) toast('☁️ 동기화 실패 · ' + o.err, 5000);
   } catch(e) { /* 오프라인: 다음 확인 때 다시 */ }
   finally { busy = false; }
   if (st.dirty && seq !== mySeq){ clearTimeout(timer); timer = setTimeout(push, 4000); }
  }
  async function resolve(){
   if (busy) return; busy = true;
   try {
    const {rev, doc} = await getDoc();
    if (doc && doc.data) writeAll(merge(localData(), doc.data));
    st.rev = rev; st.dirty = true; st.init = true; persist();
   } catch(e) { busy = false; return; }
   busy = false; await push();
   reload('☁️ 다른 기기의 변경과 합쳤어요');
  }
  async function check(force){
   if (busy || (!force && document.visibilityState !== 'visible')) return;
   let srv; try { const r = await fetch('/api/sync', {cache: 'no-store'}); if (r.status === 401) return; srv = await r.json(); } catch(e) { return; }
   if (!srv || srv.err || typeof srv.rev !== 'number') return;
   if (!st.init){ /* 이 기기를 처음 연결 */
    if (srv.rev === 0){ st.init = true; st.dirty = true; persist(); return push(); }
    if (hasData(localData())) return resolve();
    st.init = true; persist();
   }
   if (srv.rev > st.rev){
    if (editing() && !force) return; /* 입력 중이면 다음 확인 때 */
    if (st.dirty) return resolve();
    busy = true;
    try { const {rev, doc} = await getDoc(); if (doc && doc.data){ const L = localData(), D = doc.data, only = {}; [K0.memoBox, K0.memoOpen, K0.schDel].forEach(k => { if (L[k] !== undefined) only[k] = L[k]; }); writeAll(merge(only, D)); st.rev = rev; persist(); busy = false; return reload('☁️ 다른 기기에서 바뀐 내용을 받았어요'); } }
    catch(e) {} busy = false;
   } else if (st.dirty) push();
   else if (srv.rev < st.rev){ st.rev = srv.rev; st.dirty = true; persist(); push(); } /* 서버가 되돌려진 경우 */
  }
  persist(); if (memoSwept) touched(K0.memoBox);
  try { const b = JSON.parse(sessionStorage.getItem('orbital_bar_keep') || 'null'); if (b){ sessionStorage.removeItem('orbital_bar_keep'); setTimeout(() => { if (!$('barInput').value){ setTab(b[0]); $('barInput').value = b[1]; updatePreview(); } }, 300); }   /* 다시 열려도 쓰던 글은 남김 */
   const m = sessionStorage.getItem('orbital_cfsync_msg'); if (m){ sessionStorage.removeItem('orbital_cfsync_msg'); setTimeout(() => info(m), 600); } } catch(e) {}
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); else if (st.dirty){ clearTimeout(timer); push(); } });
  window.addEventListener('online', () => check());
  window.addEventListener('pagehide', () => { if (st.dirty) try { navigator.sendBeacon && fetch('/api/sync?base=' + st.rev + '&dev=' + encodeURIComponent(st.dev), {method: 'POST', body: backupText(), keepalive: true}); } catch(e) {} });
  setInterval(() => check(), 30000);
  setTimeout(() => check(true), 800);
  /* 예비 주소에서 넘어온 내용 합치기 (이 주소에 있는 내용은 그대로 두고 더함) */
  async function bring(text){
   let o = null; try { o = JSON.parse(text); } catch(e) {}
   if (!o || o.app !== 'orbital' || !isObj(o.data)) throw new Error('내용을 읽지 못했어요');
   for (let i = 0; i < 40 && (busy || !st.init); i++) await new Promise(r => setTimeout(r, 500));
   if (busy || !st.init) throw new Error('서버에 연결되지 않았어요');
   if (!confirm('예비 주소에 있던 내용을 여기로 옮길까요?\n\n기록 ' + (Array.isArray(o.data[K0.recs]) ? o.data[K0.recs].length : 0) + '개 · 여기 있는 내용은 지워지지 않고 합쳐져요.')) return false;
   writeAll(merge(localData(), o.data)); seq++; st.dirty = true; persist(); await push(); return true;
  }
  if (/[?&]bring=1/.test(location.search) && window.opener) setTimeout(() => {   /* 첫 동기화(새로고침될 수 있음) 뒤에 */
   let got = false;
   window.addEventListener('message', e => { if (e.origin !== GH_HOME || !e.data || e.data.t !== 'orbital-bring' || got) return; got = true;
    bring(String(e.data.text || '')).then(ok => { if (ok) e.source.postMessage({t: 'orbital-done'}, GH_HOME); try { sessionStorage.setItem('orbital_cfsync_msg', ok ? '📦 예비 주소의 내용을 옮겼어요' : '옮기지 않았어요'); } catch(x) {} location.replace('/'); }).catch(x => { got = false; toast('⚠ 옮기지 못했어요 · ' + String(x && x.message || x).slice(0, 60), 6000); }); });
   window.opener.postMessage({t: 'orbital-ready'}, GH_HOME);
  }, 3500);
  return {st: () => st, now: () => (st.dirty ? push() : check(true)), pull: async () => { const {rev, doc} = await getDoc(); if (!doc || !doc.data){ toast('서버에 아직 내용이 없어요'); return; } if (applyBackup(JSON.stringify(doc)) !== false){ st.rev = rev; st.dirty = false; persist(); } }};
 })();
 if (ON_CF){
  $('gFromG').onclick = gFromGoogle; $('gHist').onclick = gHistory;
  $('gCfRow').style.display = 'flex'; $('gTitle').textContent = '① ☁️ 자동 동기화 (Cloudflare)';
  $('gDesc').textContent = '이 기기에서 바꾼 내용은 몇 초 안에 서버에 올라가고, 다른 기기는 열 때·돌아올 때 자동으로 받아요. 1시간마다 사본을 남겨 최근 30개까지 되돌릴 수 있어요.';
  $('gUp').textContent = '🔄 지금 동기화'; $('gDl').textContent = '⬇ 서버 내용으로 덮어쓰기';
  $('gUp').onclick = () => { toast('동기화하는 중…'); CS.now(); };
  $('gDl').onclick = () => CS.pull();
  $('gUrlLbl').firstChild.textContent = '예전 구글 웹 앱 URL (가져오기용)';
  $('gLink').style.display = $('gTest').style.display = 'none';
 }
 $('cReset').onclick = () => {
  if (!confirm('일정·메모·기록·원문을 모두 지울까요? 되돌릴 수 없어요. (먼저 백업을 권해요)')) return;
  if ((prompt('정말 지우려면 아래 칸에 “삭제”라고 입력하세요') || '').trim() !== '삭제'){ toast('취소했어요 · 아무것도 지우지 않았어요'); return; }
  Object.values(K).forEach(key => { try { localStorage.removeItem(key); } catch(e) {} });
  location.reload();
 };

 /* ---------- 알람 ---------- */
 const defRem = () => { const v = String(load(K.rem, '0')); return REMS.includes(v) ? v : '0'; };
 const remOf = s => (REMS.includes(String(s.remind)) ? String(s.remind) : defRem());
 const rIntOf = () => { const v = String(load(K.rint, '5')); return ['0','1','3','5','10','15'].includes(v) ? Number(v) : 5; };
 const rCntOf = () => { const v = String(load(K.rcnt, '3')); return ['1','2','3','5','10'].includes(v) ? Number(v) : 3; };
 const rIntS = s => (['0','1','3','5','10','15'].includes(String(s.rint)) ? String(s.rint) : String(rIntOf()));
 const rCntS = s => (['1','2','3','5','10'].includes(String(s.rcnt)) ? String(s.rcnt) : String(rCntOf()));
 const sndOn = () => load(K.snd, true) !== false;
 const floatOn = () => { try { return localStorage.getItem('orbital_float_on') !== '0'; } catch(e) { return true; } };
 function fireNote(title, body){
  try { if ('Notification' in window && Notification.permission === 'granted' && load(K.notif, false) === true) new Notification(title, {body, tag: 'orbital'}); } catch(e) {}
 }
 const PUSH_K = 'orbital_push_v1', pushOk = () => ON_CF && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
 const pushOn = () => { try { return localStorage.getItem(PUSH_K) === '1'; } catch(e) { return false; } };
 /* v3.343 알림은 하나로 켜고 끈다: 위쪽 종과 설정 › 알림의 단추가 같은 일을 한다. 앱을 연 동안의 소리(alarmOn)와 닫아도 오는 알림(푸시)을 함께 */
 const alertsOn = () => alarmOn || pushOn();
 function paintAlarm(){ const on = alertsOn(); $('alarmBtn').textContent = on ? '🔔' : '🔕'; $('alarmBtn').classList.toggle('on', on); try { paintPushSet(); } catch(e) {} const n = $('mOff'); if (n) n.hidden = on; }
 async function alertsEnable(){
  alarmOn = true; save(K.alarm, true); paintAlarm(); beep();
  if (pushOk()) await pushEnable();
  else { let p = ''; try { if ('Notification' in window) p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission; } catch(e) {} if (p) save(K.notif, p === 'granted'); toast('🔔 알림을 켰어요 · 이 브라우저에서는 앱을 열어 둔 동안만 울려요', 5000); }
  paintAlarm();
 }
 async function alertsDisable(){ alarmOn = false; save(K.alarm, false); if (pushOn()) await pushDisable(); toast('🔕 알림을 껐어요'); paintAlarm(); }
 /* 꺼져 있는데 알림이 붙은 일정을 저장하면 말해 준다 */
 const offNote = s => s.time && Number(remOf(s)) >= 0 && !alertsOn() ? '알림이 꺼져 있어 울리지 않아요. 위쪽 🔕를 누르면 켜져요' : '';
 function beep(){
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
   [0, .35, .7].forEach(t => { const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination); const s = audioCtx.currentTime + t; g.gain.setValueAtTime(.18, s); g.gain.exponentialRampToValueAtTime(.001, s + .25); o.start(s); o.stop(s + .26); });
  } catch(e) {}
 }
  $('alarmBtn').addEventListener('click', () => { if (alertsOn()) alertsDisable(); else alertsEnable(); }); $('mOnBtn').onclick = () => alertsEnable();

  /* 다크/화이트 모드 · 화면 테마 선택 */
  (function(){
    const themeRow = $('cTheme'), modeRow = $('cMode');
    THEMES.forEach(([id, name, dot]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'th-chip'; b.dataset.t = id; const i = document.createElement('i'); i.style.background = dot; const s = document.createElement('span'); s.textContent = name; const ck = document.createElement('span'); ck.className = 'ck'; b.append(i, s, ck); b.addEventListener('click', () => setTheme(id)); themeRow.append(b); });
    [['light','화이트','#eef4fc'],['dark','다크','#1b2436']].forEach(([m, name, dot]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'th-chip'; b.dataset.m = m; const i = document.createElement('i'); i.style.background = dot; const s = document.createElement('span'); s.textContent = name; const ck = document.createElement('span'); ck.className = 'ck'; b.append(i, s, ck); b.addEventListener('click', () => setMode(m)); modeRow.append(b); });
    applyUI();
    function setTheme(id){ if (ui.theme === id) return; ui.theme = id; save(K.ui, ui); applyUI(); renderRing(); toast('테마: ' + THEMES.find(t => t[0] === id)[1]); }
    function setMode(m){ if (ui.mode === m) return; ui.mode = m; save(K.ui, ui); applyUI(); applyTxt(); paintTxt(); renderRing(); toast(m === 'dark' ? '다크 모드' : '화이트 모드'); }
   })();

 /* ---------- 시계 ---------- */
 function refreshAll(){ try { if (typeof pushSchSync === 'function') pushSchSync(); } catch(e) {} renderRing(); renderNext(); renderSchedule(); if (!$('viewMemo').hidden && editingMemo === null) renderMemos(); else $('cntMemo').textContent = memoCount(); if (!$('viewMem').hidden) renderMem(); }
 function tick(){
  const d = new Date(), hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  $('dateText').textContent = `${d.getMonth()+1}월 ${d.getDate()}일 (${DAYS[d.getDay()]})`; $('ampmText').textContent = d.getHours() < 12 ? '오전' : '오후'; $('clockText').textContent = `${d.getHours() % 12 || 12}:${pad(d.getMinutes())}`; $('secText').textContent = pad(d.getSeconds());
  if (hm !== lastMin){
   lastMin = hm; $('atDt').textContent = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} (${DAYS[d.getDay()]})`; $('atAp').textContent = d.getHours() < 12 ? 'AM' : 'PM'; $('atTm').textContent = $('clockText').textContent; refreshAll(); wxNowPaint();
   if (alarmOn){
    const nowM = Math.floor(d.getTime() / 60000), hits = [];
    [addDays(d, -1), d, addDays(d, 1)].forEach(day => itemsOn(day).forEach(s => {
     if (!s.time || isDone(s, day)) return; const rm = Number(remOf(s)); if (rm < 0) return;
     const ri = Number(rIntS(s)), rc = ri ? Number(rCntS(s)) : 0;
     const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, tmin(s.time)).getTime();
     for (let k = 0; k <= rc; k++){ if (Math.floor((start - rm * 60000 + k * ri * 60000) / 60000) === nowM){ hits.push({s, rm, k, rc}); break; } }
    }));
    if (hits.length){
     if (sndOn()) beep();
     const msg = hits.map(h => (h.k ? `다시 알림 ${h.k}/${h.rc} · ` : h.rm ? REM_LABEL[String(h.rm)] + ' · ' : '') + fmtT(h.s.time) + ' ' + h.s.title).join(' / ');
     toast('⏰ ' + msg, 9000); if (!pushOn() || hits.every(h => h.k)) fireNote('ORBITAL 일정', msg);   /* 첫 알림은 푸시가 보내므로 두 번 뜨지 않게 */
    }
   }
  }
 }
 /* ---------- 처음 한 번: 전기기사 5주완성(제1·2권) 목차를 전기기사 은하에 넣어 둠 ---------- */
 const SEED_EK = `전기자기학
  제1장 벡터의 해석
  제2장 진공중의 정전계(Ⅰ)
  제2장 진공중의 정전계(Ⅱ)
  제3장 진공중의 도체계
  제4장 유전체
  제5장 전계의 특수해법과 전류
  제6장 정자계(Ⅰ)
  제6장 정자계(Ⅱ)
  제7장 자성체와 자기회로
  제8장 전자유도 및 인덕턴스(Ⅰ)
  제8장 전자유도 및 인덕턴스(Ⅱ)
  제9장 전자장
전력공학
  제1장 송전선로
  제2장 선로정수 및 코로나
  제3장 송전선로의 특성값 계산
  제4장 안정도
  제5장 고장해석
  제6장 중성점 접지 방식
  제7장 이상전압
  제8장 유도장해
  제9장 배전선로
  제10장 수력발전
  제11장 화력발전
  제12장 원자력발전
전기기기
  제1장 직류기(Ⅰ)
  제1장 직류기(Ⅱ)
  제2장 동기기
  제3장 변압기
  제4장 유도기
  제5장 교류정류자기
  제6장 정류기
회로이론
  제1장 직류회로
  제2장 정현파 교류
  제3장 기본교류회로
  제4장 교류전력
  제5장 상호유도회로
  제6장 일반선형회로망
  제7장 다상교류
  제8장 대칭좌표법
  제9장 비정현파
  제10장 2단자망
  제11장 4단자망
  제12장 분포정수회로
  제13장 과도현상
  제14장 라플라스 변환
  제15장 전달함수
  제16장 블록선도와 신호흐름선도
제어공학
  제1장 자동제어계의 요소와 구성
  제2장 라플라스 변환
  제3장 전달함수
  제4장 블록선도와 신호흐름선도
  제5장 자동제어계의 시간영역 해석
  제6장 주파수영역 해석
  제7장 선형제어계통의 안정도
  제8장 근궤적법
  제9장 상태공간 해석
  제10장 이산치 제어계통의 시간응답
  제11장 제어기기
  제12장 시퀀스 제어
전기설비기술기준 및 판단기준
  제1장 총칙
  제2장 발전소·변전소·개폐소 또는 이에 준하는 곳의 시설
  제3장 전선로
  제4장 옥내배선
  제5장 전기철도
과년도출제문제(2012~2016)
  2012년 해설 및 정답
  2013년 해설 및 정답
  2014년 해설 및 정답
  2015년 해설 및 정답
  2016년 해설 및 정답`;
 try {
  if (localStorage.getItem('orbital_seed_ek_v1') === null){
   const r = parseToc(SEED_EK, '전기기사');
   r.rows.forEach(x => addToTaxonomy(canonCat({t: '전기기사', p: x.p, s: x.s})));
   localStorage.setItem('orbital_seed_ek_v1', '1');
  }
 } catch(e) {}
 /* ---------- 처음 한 번: 출제기준 소제(별)을 장(행성) 둘레에 넣어 둠 ---------- */
 try {
  if (localStorage.getItem('orbital_seed_ek2_v1') === null){
   let th = themes.find(x => x.name === '전기기사'); if (!th){ th = {name: '전기기사', topics: []}; themes.push(th); }
   SEED_DOTS.forEach(([pn, sn, ds]) => { let tp = th.topics.find(x => x.name === nm(pn)); if (!tp){ tp = {name: nm(pn), subs: [], dots: Object.create(null)}; th.topics.push(tp); }
    const sb = nm(sn); if (!tp.subs.includes(sb)) tp.subs.push(sb); ds.forEach(d => addDot(tp, sb, nm(d))); });
   save(K.themes, themes); localStorage.setItem('orbital_seed_ek2_v1', '1');
  }
 } catch(e) {}
 pruneRev(); paintAlarm(); paintBar(); renderSchedule(); renderMemos(); updGalCount(); tick(); setInterval(tick, 1000);
 /* 오늘의 미완성 일정·기록을 한 번에 하나씩 무작위로 띄움 (읽을 시간 확보) */
 (function floatLoop(){
  const el = $('floatMsg'), CORN = [{left:'-2px',top:'6px'}, {right:'-2px',top:'6px'}, {left:'-2px',bottom:'6px'}, {right:'-2px',bottom:'6px'}], clean = t => String(t || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  let last = '', lastC = -1;
  const txt = h => { const d = new DOMParser().parseFromString(String(h || '').replace(/<(br|\/p|\/div|\/li)[^>]*>/gi, '\n'), 'text/html').body;
   /* v3.159: $ 없이 온 맨몸 LaTeX(\frac 등)도 글자 수식으로 · 그림 코드·검색어·출처 줄은 빼고 */
   const t0 = d.textContent.replace(/```[\s\S]*?(```|$)/g, ' ').replace(/^\s*(검색어\s*[:：]|🔗|출처|🌐|⚠|\(🤖 AI 답변).*$/gm, '');
   /* v3.162: 마크다운 기호(###, **, * 목록, > 인용, 표 |)도 빼고 글자만 */
   const md = l => l.replace(/^\s*#{1,6}\s*/, '').replace(/^\s*>\s?/, '').replace(/^\s*([*\-•+]|\d+[.)])\s+/, '· ').replace(/\*\*|__|~~|`/g, '').replace(/(^|\s)\*(\S[^*]*?)\*(?=\s|$)/g, '$1$2').replace(/^\s*\|?\s*:?-{2,}.*$/, '').replace(/\s*\|\s*/g, ' · ').replace(/\{[rbgh]:([^{}]*)\}/g, '$1');
   return mathPlain(t0).split('\n').map(l => md(BARE_CMD.test(l) ? texPlain(l) : l)).filter(l => l.trim()).join(' ').replace(/\s+/g, ' ').replace(/^· /, '').trim(); };
  const pool = () => { const now = new Date(), sch = [], rec = [];
   /* v3.159: 팝업은 기록·기억만 (일정·메모는 띄우지 않음 — 메모는 개인 내용) */
   const memIds = new Set(); try { realLinks().forEach(l => { if (l.a.k === 'r' && l.b.k === 'r'){ memIds.add(l.a.id); memIds.add(l.b.id); } }); } catch(e) {}
   (realRecs() || []).forEach(r => { const q = txt(r.q), an = txt(r.a); if (!q && !an) return; /* v3.188: 그림 기출은 팝업에도 원문 그림을 보여 주고, 「이미지 416」·「그림을 보세요」 같은 글자는 뺀다 */
    const q2 = r.im ? q.replace(/\s*·\s*이미지\s*\d+/g, '') : q, an2 = r.im ? an.replace(/\((문제 )?원문[^()]*그림[^()]*\)/g, '').replace(/\s+/g, ' ').trim() : an;
    if (r.wk && !r.wk.gr){ const wq = txt(r.wk.q); for (let k = 0; k < 3; k++) rec.push({id: r.id, tag: '📌 약점 · 눌러서 답하기', q: wq.slice(0, 70), a: '', t: 'wk' + wq, rec: 1, im: '', wk: 1}); return; }   /* v3.294: 약점은 답을 가린 질문으로 더 자주 */
    rec.push({id: r.id, tag: (memIds.has(r.id) ? '기억 · ' : '기록 · ') + ((r.cat && r.cat.t) || '미분류'), q: q2.slice(0, 60), a: an2.slice(0, 110) + (an2.length > 110 ? '…' : ''), t: q + an, rec: 1, im: r.im || ''}); });
   return rec; };
  const next = () => {
   if (!floatOn()){ el.classList.remove('on'); setTimeout(next, 2500); return; }
   if (document.hidden){ setTimeout(next, 2000); return; }
   const p = pool(); if (!p.length){ setTimeout(next, 6000); return; }
   let it = p[Math.floor(Math.random() * p.length)]; if (p.length > 1 && it.t === last) it = p[(p.indexOf(it) + 1) % p.length]; last = it.t;
   let c; do { c = Math.floor(Math.random() * 4); } while (c === lastC); lastC = c;
   el.style.left = el.style.right = el.style.top = el.style.bottom = 'auto'; Object.assign(el.style, CORN[c]);
   el.innerHTML = ''; el.classList.toggle('rec', !!it.rec); el.classList.toggle('img', !!it.im); el.dataset.rid = it.rec ? it.id : ''; el.dataset.wk = it.wk ? '1' : ''; const sm = document.createElement('small'); sm.textContent = it.tag; el.appendChild(sm);
   if (it.rec){ const q = document.createElement('b'); q.textContent = 'Q. ' + it.q; el.appendChild(q); if (it.im){ const im = imgEl(it.im); im.classList.add('fm-img'); el.appendChild(im); } if (it.a){ const an = document.createElement('span'); an.textContent = 'A. ' + it.a; an.style.cssText = 'display:block;margin-top:3px;font-weight:500;opacity:.85'; el.appendChild(an); } } else el.appendChild(document.createTextNode(it.t));
   requestAnimationFrame(() => el.classList.add('on'));
   const show = Math.min(14000, 4500 + (it.im ? 4000 : 0) + (it.rec ? (it.q.length + it.a.length) * 110 : it.t.length * 150));
   setTimeout(() => { el.classList.remove('on'); setTimeout(next, 1800 + Math.random() * 2200); }, show);
  };
  el.addEventListener('click', e => {
   const rid = el.dataset.rid; if (!rid || !el.classList.contains('on')) return; e.stopPropagation(); e.preventDefault();
   if (el.dataset.wk === '1' && !memoMode()){ el.classList.remove('on'); try { wkQuiz([rid]); } catch(err) {} return; }
   if (memoMode()) setTab('gal');
   const r = recs.find(x => x.id === rid); if (!r){ toast('지워진 기록이에요'); return; }
   const cp = catPath(r.cat); $('barInput').value = ''; galPath = cp.length ? cp : [UNC]; galOpen.add(r.id); galEdit.add(r.id);
   el.classList.remove('on');
   if (tab !== 'gal') setTab('gal'); else renderGal();
  });
  setTimeout(next, 2500);
 })();

 /* ---------- 🧭 마스터의 길 (v3.190~): 테마마다 입문→기초→응용→심화→마스터 · 주제를 기초부터 순서대로 · 빠진 기초 찾기
    v3.191: 주제 평가 시험(80점 통과해야 다음 주제) · 진단 · 약한 곳 · 오늘의 미션(복습 + 평가)과 연속 공부일 · 안 했으면 앱 열 때 알림 ---------- */
 const MP_KEY = K0.path, MP_LV = [['🌱', '입문'], ['🌿', '기초'], ['🌳', '응용'], ['🔥', '심화'], ['👑', '마스터']], MP_CUT = [.1, .3, .55, .8], MP_NEED = 8, MP_OK = 80, MP_REVN = 5, MP_DAYK = '\u0001day', MP_SLOTS = [{k: 'am', h: 6, m: 30, n: '오전 6:30'}, {k: 'pm', h: 16, m: 30, n: '오후 4:30'}];
 let mpSt = (() => { try { const o = JSON.parse(localStorage.getItem(MP_KEY) || '{}'); return isObj(o) ? o : {}; } catch(e) { return {}; } })();
 const mpSave = () => { try { localStorage.setItem(MP_KEY, JSON.stringify(mpSt)); } catch(e) {} };
 const mpOf = t => { let o = mpSt[t]; if (!isObj(o)){ o = mpSt[t] = {}; } if (!Array.isArray(o.order)) o.order = []; if (!isObj(o.gaps)) o.gaps = {}; if (!isObj(o.tests)) o.tests = {}; return o; };
 /* 기억이 굳은 정도: 아직 복습 전 0.15 · 복습 간격이 길수록 1에 가까움 */
 const mpStr = r => { const s = revSt[r.id]; if (!s) return .15; const i = s.i | 0; return i >= 60 ? 1 : i >= 30 ? .85 : i >= 14 ? .7 : i >= 7 ? .5 : i >= 3 ? .35 : .25; };
 const mpLvOf = p => { let i = 0; while (i < MP_CUT.length && p >= MP_CUT[i]) i++; return i; };
 const mpLvTxt = lv => MP_LV[lv][0] + ' ' + MP_LV[lv][1] + ' · ' + (lv + 1) + '단계';
 function mpTheme(tn){
  const th = themes.find(x => x.name === tn), by = new Map(); if (th) th.topics.forEach(tp => by.set(tp.name, []));
  let loose = 0, all = 0; const o = mpOf(tn);
  realRecs().forEach(r => { const c = r.cat; if (!c || c.t !== tn) return; all++; if (!c.p || c.p === UNC){ loose++; return; } if (!by.has(c.p)) by.set(c.p, []); by.get(c.p).push(r); });
  const saved = o.order.filter(n => by.has(n)), names = saved.concat([...by.keys()].filter(n => !saved.includes(n)));
  /* 주제 점수 = 기억(복습으로 굳은 정도) 절반 + 평가 시험 점수 절반 · 통과는 시험 80점 이상일 때만 */
  const topics = names.map(n => { const rs = by.get(n), mem = Math.min(1, rs.reduce((a, r) => a + mpStr(r), 0) / MP_NEED), t = isObj(o.tests[n]) ? o.tests[n] : null, sc = t && Number.isFinite(t.last) ? t.last : null;
   return {name: n, recs: rs, mem, test: t, sc, score: mem * .5 + (sc === null ? 0 : sc / 100) * .5, pass: !!(t && t.pass), strong: rs.filter(r => mpStr(r) >= .7).length}; });
  const prog = topics.length ? topics.reduce((a, t) => a + t.score, 0) / topics.length : Math.min(.29, all * .15 / MP_NEED);
  const lv = mpLvOf(prog), lo = lv ? MP_CUT[lv - 1] : 0, hi = lv < MP_CUT.length ? MP_CUT[lv] : 1;
  return {name: tn, topics, prog, lv, all, loose, passed: topics.filter(t => t.pass).length, cur: topics.find(t => !t.pass) || null, span: (prog - lo) / (hi - lo || 1)};
 }
 const mpThemeAllNames = () => { const a = themes.map(x => x.name); realRecs().forEach(r => { const t = r.cat && r.cat.t; if (t && t !== UNC && !a.includes(t)) a.push(t); }); return a.filter(n => n !== UNC); };
 /* v3.225 마스터의 길에 넣을 테마 고르기: 한 번도 안 골랐으면 모든 테마, 고른 적 있으면 on 인 테마만 */
 const mpPickSet = () => mpThemeAllNames().some(n => isObj(mpSt[n]) && typeof mpSt[n].on === 'boolean');
 const mpThemeNames = () => { const a = mpThemeAllNames(); return mpPickSet() ? a.filter(n => isObj(mpSt[n]) && mpSt[n].on === true) : a; };
 function mpPickToggle(tn){ const all = mpThemeAllNames(), set = mpPickSet(); all.forEach(n => { const o = mpOf(n); if (!set) o.on = true; }); const o = mpOf(tn); o.on = !o.on; mpSave(); try { mpPrefetch(); } catch(e) {} try { pushQSync(); } catch(e) {} mpRefresh(); try { if (STG[stgI] === 'res') pvRes(); } catch(e) {} }
 function mpPickBox(){
  const all = mpThemeAllNames(), on = new Set(mpThemeNames()), d = mpEl('details', 'mp-pick'); d.open = mpPickBox.open || !on.size; d.addEventListener('toggle', () => { mpPickBox.open = d.open; });
  d.append(mpEl('summary', '', '🎯 마스터의 길 테마 · ' + on.size + '/' + all.length + ' 고름'));
  const w = mpEl('div', 'mp-pick-l'); all.forEach(n => { const b = mpBtn('gf-it' + (on.has(n) ? ' on' : ''), (on.has(n) ? '✓ ' : '') + n, () => mpPickToggle(n)); w.append(b); });
  d.append(w, mpEl('small', '', '고른 테마만 평가·미션·하루 두 번 평가·알림·성과에 나와요. 기록은 그대로 있어요.')); return d;
 }
 const mpAll = () => mpThemeNames().map(mpTheme).sort((a, b) => b.prog - a.prog || b.all - a.all);
 /* 약한 곳: 평가 점수가 낮은 주제부터 (평가를 본 주제만) */
 const mpWeak = list => { const a = []; list.forEach(m => m.topics.forEach(t => { if (t.sc !== null && t.sc < MP_OK && (m.name !== ST_TN || sbOpen(t.name))) a.push({tn: m.name, pn: t.name, sc: t.sc, miss: (t.test && Array.isArray(t.test.miss)) ? t.test.miss : []}); })); return a.sort((x, y) => x.sc - y.sc); };
 /* 오늘의 미션: ① 복습(밀린 것이 있으면 5개까지) ② 평가 1번 · 둘 다 하면 연속 공부일이 이어짐 */
 const mpDay = () => { let d = mpSt[MP_DAYK]; if (!isObj(d)) d = mpSt[MP_DAYK] = {}; return d; };
 function mpMission(){
  const d = mpDay(), today = revToday(), g = gradedToday(), due = dueQueue().length, need = Math.min(MP_REVN, g + due);
  const rev = g >= need, test = d.t === today, has = mpThemeNames().some(n => mpTheme(n).topics.length > 0);
  if (rev && test && d.last !== today){ d.n = d.last === revAddDays(-1) ? (d.n | 0) + 1 : 1; d.last = today; d.best = Math.max(d.best | 0, d.n); mpSave(); toast('🔥 오늘의 미션 완료 · ' + d.n + '일 연속!', 5000); }
  const streak = d.last === today || d.last === revAddDays(-1) ? (d.n | 0) : 0;
  return {rev, test, g, need, has, done: d.last === today, streak, broke: !!d.last && !streak};
 }
 const mpEl = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
 const mpBtn = (cls, txt, fn) => { const b = mpEl('button', cls, txt); b.type = 'button'; b.onclick = fn; return b; };
 const mpBar = p => { const o = mpEl('div', 'mp-bar'), i = mpEl('i'); i.style.width = Math.round(Math.max(.02, Math.min(1, p)) * 100) + '%'; o.append(i); return o; };
 function mpRow(m, onTap){
  const b = mpBtn('mp-row', undefined, onTap);
  const h = mpEl('div', 'mp-rh'); h.append(mpEl('b', '', m.name), mpEl('span', 'mp-lv', mpLvTxt(m.lv)));
  const sub = !m.all ? '아직 기록이 없어요 · 눌러서 시작하기' : !m.topics.length ? '기록 ' + m.all + '개 · 주제를 나누면 길이 생겨요' : '주제 ' + m.topics.length + '개 중 ' + m.passed + '개 통과' + (m.lv < 4 ? ' · 다음 단계까지 ' + Math.max(1, Math.round((1 - m.span) * 100)) + '% 남음' : ' · 끝까지 왔어요 🎉');
  b.append(h, mpBar(m.prog), mpEl('small', '', sub)); return b;
 }
 /* 오늘 평가할 곳: 약한 곳이 있으면 가장 약한 주제, 없으면 가장 앞선 테마의 「지금 여기」 */
 function mpTarget(list){ const w = mpWeak(list)[0]; if (w) return {tn: w.tn, pn: w.pn}; const m = list.find(x => x.cur) || list.find(x => x.topics.length); return m ? {tn: m.name, pn: (m.cur || m.topics[0]).name} : null; }
 /* 하루 두 번 평가(오전 6:30 · 오후 4:30): 시간이 지났는데 아직 안 푼 칸이 '풀 차례' */
 function mpSlots(){ const d = mpDay(), today = revToday(); if (!isObj(d.sl) || d.sl.d !== today) d.sl = {d: today}; const now = new Date(), mins = now.getHours() * 60 + now.getMinutes(); return MP_SLOTS.map(x => ({k: x.k, n: x.n, sc: Number.isFinite(d.sl[x.k]) ? d.sl[x.k] : null, open: mins >= x.h * 60 + x.m})); }
 const mpDue = () => { const a = mpSlots().filter(x => x.open && x.sc === null); return a.length ? a[a.length - 1] : null; };
 const mpHas = () => mpThemeNames().some(n => mpTheme(n).topics.length > 0);
 function mpOverall(){ const l = mpAll().filter(m => m.topics.length), prog = l.length ? l.reduce((a, m) => a + m.prog, 0) / l.length : 0; return {prog, lv: mpLvOf(prog), n: l.length}; }
 function mpBadge(){ const e = $('cntLv'); if (!e) return; const o = mpOverall(); e.textContent = MP_LV[o.lv][0] + (o.lv + 1); const due = !!mpDue() && mpHas(); $('tabLv').classList.toggle('due', due); }
 /* 무작위 5문제: 주제가 있는 테마 가운데 하나를 고르고(주제가 많을수록 자주), 그 안에서 주제를 섞어 5문제 */
 function mpRand(slot){
  if (mpBusy) return; if (!mpHas()){ toast('먼저 기록에 테마와 주제를 만들어 주세요', 4000); return; }
  const c = mpRandTake(); if (c){ mpStartQuiz(c.tn, 'rand', slot || '', c.qs); setTimeout(mpPrefetch, 1500); return; }   /* 미리 받아 둔 문제로 바로 시작 */
  const iq = mpInstant(); if (iq){ mpStartQuiz(iq.tn, 'rand', slot || '', iq.qs); toast('⚡ 새 문제가 아직 준비 안 돼서 ' + iq.src + '로 바로 시작해요', 4500); setTimeout(mpPrefetch, 1500); return; }   /* v3.209: 기다리지 않게 */
  if (mpPreP && mpPreP.kind === 'rand'){ mpBusy = 'test'; mpRefresh(); mpPreP.p.then(() => { mpBusy = ''; if (mpRandQ().length) mpRand(slot); else { const pl = mpRandPlan(); if (pl) mpTest(pl.tn, pl.plan, 'rand', slot || ''); else mpRefresh(); } }); return; }
  const pl = mpRandPlan(); if (pl) mpTest(pl.tn, pl.plan, 'rand', slot || '');
 }
 function mpSlotBox(){
  const box = mpEl('div', 'mp-ms'), hd = mpEl('div', 'mp-rh'); hd.append(mpEl('b', '', '⏰ 하루 두 번 평가'), mpEl('span', 'mp-sub', '무작위 5문제')); box.append(hd);
  mpSlots().forEach(x => { const r = mpEl('div', 'mp-ml' + (x.sc !== null ? ' ok' : '')); r.append(mpEl('span', '', (x.sc !== null ? '✅ ' : x.open ? '🔔 ' : '⬜ ') + x.n + (x.sc !== null ? ' · ' + x.sc + '점' : x.open ? ' · 풀 차례예요' : ' · 아직 시간 전')));
   if (x.sc === null){ const b = mpBtn('chip' + (x.open ? ' on' : ''), x.open ? '지금 풀기' : '미리 풀기', () => mpRand(x.k)); b.disabled = !!mpBusy; r.append(b); } box.append(r); });
  { const d = mpDay(), n = Math.max(isObj(d.tc) && d.tc.d === revToday() ? d.tc.n | 0 : 0, d.t === revToday() ? 1 : 0), rq = mpRandQ().length, ready = rq > 0, r = mpEl('div', 'mp-ml'); r.append(mpEl('span', '', '➕ 더 풀기 · 오늘 평가 ' + n + '번' + (ready ? ' · ⚡ ' + rq + '세트 준비됨' : mpPreP && mpPreP.kind === 'rand' ? ' · 문제 받는 중…' : '')));
   const b = mpBtn('chip', '5문제 더', () => mpRand('')); b.disabled = !!mpBusy; r.append(b); box.append(r); }
  return box;
 }
 function mpMissionBox(list){
  const ms = mpMission(), box = mpEl('div', 'mp-ms' + (ms.done ? ' ok' : ''));
  const hd = mpEl('div', 'mp-rh'); hd.append(mpEl('b', '', ms.done ? '✅ 오늘의 미션 완료' : '📌 오늘의 미션'), mpEl('span', 'mp-fire', ms.streak ? '🔥 ' + ms.streak + '일 연속' : ms.broke ? '💧 연속이 끊겼어요' : '🔥 0일'));
  box.append(hd);
  const line = (ok, txt, btn, fn, more, fn2) => { const r = mpEl('div', 'mp-ml' + (ok ? ' ok' : '')); r.append(mpEl('span', '', (ok ? '✅ ' : '⬜ ') + txt)); if (!ok && fn) r.append(mpBtn('chip', btn, fn)); else if (ok && fn2){ const b = mpBtn('chip', more, fn2); b.disabled = !!mpBusy; r.append(b); } box.append(r); };
  /* v3.207: 미션을 끝낸 뒤에도 계속 — 복습은 5개씩 더, 평가는 5문제씩 더 */
  const left = dueQueue().length, tcn = (() => { const d = mpDay(); return isObj(d.tc) && d.tc.d === revToday() ? d.tc.n | 0 : 0; })();
  line(ms.rev, ms.need ? '복습 ' + (ms.rev ? ms.g + '개 함' : Math.min(ms.g, ms.need) + ' / ' + ms.need + '개') : '복습할 것이 없어요', '시작', () => { mpClose(); startReview(); }, '5개 더', left ? () => { mpClose(); if (Math.max(0, revCap() - gradedToday()) > 0) startReview(); else revMore(); } : null);
  line(ms.test, ms.test ? '평가 ' + Math.max(1, tcn) + '번 함' : '평가 1번 이상', '5문제 풀기', () => mpRand(''), '5문제 더', () => mpRand(''));
  return box;
 }
 function mpWeakBox(list, n){
  const w = mpWeak(list); if (!w.length) return null; const wb = mpEl('div', 'mp-weak'); wb.append(mpEl('b', '', '📉 약한 곳 · 이야기와 동영상으로 다시 배워요'));
  w.slice(0, n).forEach(x => { const r = mpEl('div', 'mp-wr'); r.append(mpEl('span', 'mp-wt', x.tn + ' › ' + x.pn + ' · ' + x.sc + '점')); const a = mpEl('span', 'mp-act'), b1 = mpBtn('chip on', '📖 재밌게 배우기', () => mpStory(x.tn, x.pn)), b2 = mpBtn('chip', '📝 재시험', () => mpTest(x.tn, [x.pn], false)), b3 = mpBtn('chip', '🎬 동영상', () => mpVideo(x.tn, x.pn)); b1.disabled = b2.disabled = !!mpBusy; a.append(b1, b3, b2); r.append(a); wb.append(r); });
  return wb;
 }
 /* v3.213: 「지금 할 일」 — 문제 푸는 버튼을 큰 버튼 하나로(차례 된 평가 → 남은 복습 → 오늘 평가 → 다음 평가 미리 → 더 풀기) */
 function mpTodayBox(){
  const ms = mpMission(), sl = mpSlots(), due = mpDue(), left = dueQueue().length, nx = sl.find(x => x.sc === null && !x.open), box = mpEl('div', 'mp-ms lv-cta lv-now');
  const rev = () => { mpClose(); if (Math.max(0, revCap() - gradedToday()) > 0) startReview(); else revMore(); };
  let lb, sub, fn, isRev = false;
  if (due){ lb = '⏰ 평가 5문제 풀기'; sub = due.n + ' 평가 차례예요 · 무작위 5문제'; fn = () => mpRand(due.k); }
  else if (!ms.rev && left){ lb = '🧠 복습 시작'; sub = '복습이 ' + Math.max(1, ms.need - Math.min(ms.g, ms.need)) + '개 남았어요'; fn = rev; isRev = true; }
  else if (!ms.test){ lb = '⏰ 평가 5문제 풀기'; sub = '오늘 평가를 아직 안 봤어요 · 무작위 5문제'; fn = () => mpRand(''); }
  else if (nx){ lb = '⏰ 평가 5문제 미리 풀기'; sub = '다음 평가는 ' + nx.n + ' · 미리 풀어도 돼요'; fn = () => mpRand(nx.k); }
  else { lb = '⏰ 평가 5문제 더 풀기'; sub = '오늘 할 일을 다 했어요 🎉'; fn = () => mpRand(''); }
  box.append(mpEl('b', '', '▶ 지금 할 일'), mpEl('small', '', sub));
  const go = mpBtn('btn primary mp-wide lv-go', mpBusy && !isRev ? '🤖 문제 준비 중…' : lb, fn); if (!isRev) go.disabled = !!mpBusy; box.append(go);
  box.append(mpEl('div', 'lv-slots', '평가 · ' + sl.map(x => x.n + ' ' + (x.sc !== null ? '✅ ' + x.sc + '점' : x.open ? '🔔 차례' : '⬜')).join(' · ')));
  const hd = mpEl('div', 'mp-ml'); hd.append(mpEl('span', '', (ms.done ? '✅ 오늘의 미션 완료' : '📌 오늘의 미션')), mpEl('span', 'mp-fire', ms.streak ? '🔥 ' + ms.streak + '일 연속' : ms.broke ? '💧 연속이 끊겼어요' : '🔥 0일')); box.append(hd);
  { const r = mpEl('div', 'mp-ml' + (ms.test ? ' ok' : '')), tcn = (() => { const d = mpDay(); return isObj(d.tc) && d.tc.d === revToday() ? d.tc.n | 0 : 0; })(); r.append(mpEl('span', '', ms.test ? '✅ 평가 ' + Math.max(1, tcn) + '번 함' : '⬜ 평가 1번 이상')); box.append(r); }
  { const r = mpEl('div', 'mp-ml' + (ms.rev ? ' ok' : '')); r.append(mpEl('span', '', ms.need ? (ms.rev ? '✅ 복습 ' + ms.g + '개 함' : '⬜ 복습 ' + Math.min(ms.g, ms.need) + ' / ' + ms.need + '개') : '✅ 복습할 것이 없어요'));
   if (!isRev && left) r.append(mpBtn('chip' + (ms.rev ? '' : ' on'), ms.rev ? '5개 더' : '복습하기', rev)); box.append(r); }
  return box;
 }
 let mpWeakAll = false;
 function mpWeakList(list){
  const w = mpWeak(list); if (!w.length) return null; const one = new Set(w.map(x => x.tn)).size === 1, wb = mpEl('div', 'mp-weak lv-weak');
  wb.append(mpEl('b', '', '📉 약한 곳'), mpEl('small', '', '점수 낮은 순 · 📖 이야기 · 🎬 동영상 · 📝 재시험'));
  (mpWeakAll ? w : w.slice(0, 3)).forEach(x => { const r = mpEl('div', 'lv-wr'); r.append(mpEl('span', 'lv-wn', (one ? '' : x.tn + ' › ') + x.pn + ' · ' + x.sc + '점'));
   const a = mpEl('span', 'lv-wa'), ic = (t, lab, fn) => { const b = mpBtn('chip lv-ic', t, fn); b.setAttribute('aria-label', lab); b.title = lab; b.disabled = !!mpBusy; a.append(b); };
   ic('📖', '재밌게 배우기', () => mpStory(x.tn, x.pn)); ic('🎬', '동영상', () => mpVideo(x.tn, x.pn)); ic('📝', '재시험', () => mpTest(x.tn, [x.pn], false)); r.append(a); wb.append(r); });
  if (w.length > 3){ const m = mpBtn('chip lv-more', mpWeakAll ? '접기 ▴' : (w.length - 3) + '곳 더 보기 ▾', () => { mpWeakAll = !mpWeakAll; renderLv(); }); wb.append(m); }
  return wb;
 }
 /* 레벨 탭: 내 수준 → (처음이면) 진단 → 지금 할 일 → 더 풀기(기출) → 약한 곳 → 테마별 길 */
 /* v3.230: 레벨 탭을 목적대로 단순하게 — ① 지금 실력(점수·합격선·강약점) ② 오늘 할 일 한 장(버튼 하나) ③ 주제별 점수 ④ 접어 둔 것(더 풀기·진단·약한 곳, 테마 고르기). 푸시 켜기는 ⚙ 설정 › 알림 */
 let lvMoreOpen = false;
 const lvExam = n => /전기기사|기사|산업기사|기능사/.test(n);
 function lvScoreCard(m, ms){
  const c = mpEl('div', 'lv-card lv-sc'), done = m.topics.filter(t => t.sc !== null), exam = lvExam(m.name), avg = done.length ? Math.round(done.reduce((a, t) => a + t.sc, 0) / done.length) : null;
  c.append(mpEl('p', 'lv-h2', m.name + ' · 지금 실력' + (avg === null ? '' : ' (평가 ' + done.length + '/' + m.topics.length + '주제 기준)')));
  const foot = MP_LV[m.lv][0] + ' ' + MP_LV[m.lv][1] + ' ' + (m.lv + 1) + '단계 · 🔥 ' + ms.streak + '일 연속';
  if (avg === null){
   c.append(mpEl('div', 'lv-none', m.topics.length ? '아직 평가를 안 봤어요. 진단을 한 번 보면 점수와 약한 곳이 나와요.' : '주제가 아직 없어요 · 기록 탭에서 주제를 나누면 평가할 수 있어요'));
   if (m.topics.length){ const b = mpBtn('btn primary mp-wide', mpBusy ? '🤖 문제 준비 중…' : '🩺 ' + m.name + ' 진단 시작 · 주제마다 2문제', () => mpDiag(m.name)); b.disabled = !!mpBusy; c.append(b); }
   c.append(mpEl('div', 'lv-lg', foot)); return c;
  }
  const big = mpEl('div', 'lv-big'), low = done.filter(t => t.sc < 40);
  big.append(mpEl('b', '', avg + '점'), mpEl('span', '', exam ? (avg >= 60 && !low.length ? '합격권이에요' : avg >= 60 ? '평균은 넘었지만 ' + low[0].name + ' 과락 위험' : '합격선 60점까지 ' + (60 - avg) + '점') : MP_LV[m.lv][1] + ' 단계')); c.append(big);
  const bar = mpEl('div', 'lv-bar'), bi = mpEl('i'); bi.style.width = Math.max(2, avg) + '%'; bar.append(bi); if (exam) bar.append(mpEl('u')); c.append(bar);
  const lg = mpEl('div', 'lv-lg'); lg.append(mpEl('span', '', foot), mpEl('span', '', exam ? '합격 60 · 과락 40' : '')); c.append(lg);
  const st = done.filter(t => t.sc >= 60).sort((x, y) => y.sc - x.sc).slice(0, 2), wk = done.filter(t => t.sc < 60).sort((x, y) => x.sc - y.sc).slice(0, 2);
  const sw = mpEl('div', 'lv-sw'), g = mpEl('div', 'g'), r = mpEl('div', 'r');
  g.append(mpEl('small', '', '강점'), document.createTextNode(st.length ? st.map(t => t.name + ' ' + t.sc).join(' · ') : '아직 없어요'));
  r.append(mpEl('small', '', '약점'), document.createTextNode(wk.length ? wk.map(t => t.name + ' ' + t.sc).join(' · ') : '없어요 👍'));
  sw.append(g, r); c.append(sw); return c;
 }
 function lvTodayCard(){
  const ms = mpMission(), due = mpDue(), sl = mpSlots(), nx = sl.find(x => x.sc === null && !x.open), left = dueQueue().length;
  let sd = 0; try { sd = stDue().length; } catch(e) {}
  const rev = () => { if (Math.max(0, revCap() - gradedToday()) > 0) startReview(); else revMore(); };
  const rows = [];
  rows.push({ok: ms.test && !due, t: '평가 5문제', em: due ? due.n + ' 차례' : sl.map(x => x.n + (x.sc !== null ? ' ✓' : '')).join(' · '), fn: () => mpRand(due ? due.k : '')});
  if (ms.need) rows.push({ok: ms.rev, t: '기록 복습 ' + ms.need + '개', em: ms.rev ? '' : Math.min(ms.g, ms.need) + ' / ' + ms.need, fn: rev});
  if (sd) rows.push({ok: false, t: '수업 복습 ' + sd + '개', em: '잊기 전에', fn: () => stReview()});
  const c = mpEl('div', 'lv-card'), hd = mpEl('div', 'lv-hd'), nd = rows.filter(x => x.ok).length;
  hd.append(mpEl('p', 'lv-h2', '오늘 할 일 · ' + nd + ' / ' + rows.length), mpEl('span', 'mp-fire', ms.done ? '✅ 미션 완료' : '')); c.append(hd);
  rows.forEach(x => { const b = mpBtn('lv-row' + (x.ok ? ' ok' : ''), undefined, x.fn); b.append(mpEl('span', 'lv-ck', x.ok ? '✓' : ''), mpEl('span', 'lv-rt', x.t)); if (x.em) b.append(mpEl('em', '', x.em)); c.append(b); });
  const nxt = rows.find(x => !x.ok);
  let lb, fn, busyOk = false;
  if (nxt){ lb = '▶ 이어서 하기 · ' + nxt.t.replace(/ · .*$/, ''); fn = nxt.fn; busyOk = nxt.fn !== rows[0].fn; }
  else if (nx){ lb = '▶ 다음 평가 미리 풀기 · ' + nx.n; fn = () => mpRand(nx.k); }
  else { lb = '▶ 평가 5문제 더 풀기'; fn = () => mpRand(''); }
  if (!busyOk && mpBusy) lb = '🤖 문제 준비 중…';
  const go = mpBtn('btn primary mp-wide lv-go', lb, fn); if (!busyOk) go.disabled = !!mpBusy; c.append(go);
  if (!nxt) c.append(mpEl('div', 'lv-lg', '오늘 할 일을 다 했어요 🎉 · 더 하면 실력이 더 정확해져요'));
  return c;
 }
 function lvTopicCard(m){
  const c = mpEl('div', 'lv-card'), hd = mpEl('div', 'lv-hd'), exam = lvExam(m.name);
  hd.append(mpEl('p', 'lv-h2', (mpThemeNames().length > 1 ? m.name + ' · ' : '') + '주제별 점수 · 누르면 그 주제 시험'), mpBtn('lv-link', '전체 길 ›', () => mpOpen(m.name))); c.append(hd);
  m.topics.forEach(t => { const r = mpBtn('lv-tp', undefined, () => mpTest(m.name, [t.name], false)), bar = mpEl('div', 'lv-bar sm'); r.disabled = !!mpBusy;
   if (t.sc !== null){ const i = mpEl('i'); i.style.width = Math.max(2, t.sc) + '%'; bar.append(i); } if (exam) bar.append(mpEl('u'));
   r.append(mpEl('span', 'n', t.name), bar, mpEl('b', t.sc === null ? 'na' : t.sc < 40 ? 'lo' : '', t.sc === null ? '–' : String(t.sc))); c.append(r); });
  return c;
 }
 function renderLv(){
  const body = $('lvBody'), lst = $('lvList'); if (!body) return; const qz = $('memQz'); if (qz) $('lvStudy').append(qz); body.innerHTML = ''; lst.innerHTML = ''; mpBadge(); $('lvStudy').hidden = true; try { paintPushSet(); } catch(e) {}
  if (memoMode()){ body.append(mpEl('div', 'rev-done', '메모를 보는 중에는 레벨을 쉬어요')); return; }
  try { paintRev(); paintDaily(); } catch(e) {}
  const list = mpAll(), ms = mpMission();
  if (!list.length){ body.append(mpEl('div', 'rev-done', mpPickSet() ? '아래 「마스터의 길 테마 고르기」에서 테마를 골라 주세요.' : '아직 테마가 없어요. 기록 탭에서 테마와 주제를 만들고 질문을 쌓으면 여기서 수준을 평가해 드려요.')); if (mpThemeAllNames().length) lst.append(mpPickBox()); return; }
  if (mpBusy === 'test' || mpBusy === 'story') body.append(mpEl('div', 'rev-done', mpBusy === 'story' ? '🤖 이야기를 쓰는 중이에요… 10~30초쯤 걸려요' : '🤖 문제를 만드는 중이에요… 10~30초쯤 걸려요'));
  list.forEach(m => body.append(lvScoreCard(m, ms)));
  try { const c = wkLvCard(); if (c) body.append(c); } catch(e) {}
  if (list.some(m => m.topics.length)){ body.append(lvTodayCard()); list.filter(m => m.topics.length).forEach(m => body.append(lvTopicCard(m))); }
  /* 접어 둔 것: 더 풀기(기출·평가) · 진단 · 약한 곳 다시 배우기 */
  const more = mpEl('details', 'lv-fold'); more.open = lvMoreOpen; more.addEventListener('toggle', () => { lvMoreOpen = more.open; });
  more.append(mpEl('summary', '', '더 풀기 · 진단 · 약한 곳 다시 배우기'));
  { const ch = mpEl('div', 'lv-chips'), b1 = mpBtn('chip', '⏰ 평가 5문제', () => mpRand('')); b1.disabled = !!mpBusy; ch.append(b1);
   list.filter(m => m.topics.length).forEach(m => { const b = mpBtn('chip', '🩺 ' + m.name + ' 진단', () => mpDiag(m.name)); b.disabled = !!mpBusy; ch.append(b); }); more.append(ch); }
  if (qz) more.append(qz);
  { const wb = mpWeakList(list); if (wb) more.append(wb); }
  lst.append(more);
  if (mpThemeAllNames().length > 1 || mpPickSet()) lst.append(mpPickBox());
 }
 function paintPushSet(){ const el = $('cPush'); if (!el) return; el.innerHTML = ''; const pb = pushBox(); if (pb) el.append(pb); }
 const mpDiag = tn => { const m = mpTheme(tn), tp = m.topics.filter(t => tn !== ST_TN || (sbOpen(t.name) && !mpPast(t.name))).sort((a, b) => (a.sc !== null) - (b.sc !== null)).slice(0, 6).map(t => t.name), plan = []; tp.forEach(n => plan.push(n, n)); mpTest(tn, plan, 'diag'); };
 let mpCur = '', mpBusy = '', mpMode = 'theme', mpQz = null, mpTxt = null;
 const mpShown = () => $('mpBackdrop').style.display === 'flex';
 const mpRefresh = () => { if (mpShown()) mpPaint(); if (lvVisible()) try { renderLv(); } catch(e) {} else mpBadge(); };
 function mpClose(){ if (mpMode === 'test' && mpQz && !mpQz.end && mpQz.i + (mpQz.pick ? 1 : 0) > 0 && !confirm('시험을 그만둘까요? 지금까지 푼 것은 점수에 남지 않아요.')) return; $('mpBackdrop').style.display = 'none'; if (mpCalc) mpCalc.reset(); if (mpNote) mpNote.reset(); if (mpVid){ mpVid = null; try { $('mpBody').innerHTML = ''; } catch(e) {} }   /* 재생 중인 동영상을 멈춤 */
  mpCur = ''; mpQz = null; mpTxt = null; mpMode = 'theme'; if (lvVisible()) try { renderLv(); } catch(e) {} else mpBadge(); if (tab === 'st') try { renderStudy(); } catch(e) {} }
 function mpOpen(tn){ mpCur = tn; mpMode = 'theme'; $('mpBackdrop').style.display = 'flex'; mpPaint(); try { $('mpBackdrop').querySelector('.modal').scrollTop = 0; } catch(e) {} }
 function mpOpenToday(){ mpCur = ''; mpMode = 'today'; $('mpBackdrop').style.display = 'flex'; mpPaint(); }
 function mpGo(tn, pn){ mpClose(); galPath = pn ? [tn, pn] : [tn]; galPickLv = -1; if (tab !== 'gal') setTab('gal'); else renderGal(); }
 const mpAsk = pr => aiRace(pr, 'claude', {thinking: 'low'}, false).then(r => { const a = jsonArr(r.answer); if (!a) throw new Error('AI 답을 읽지 못했어요'); return a; });
 const mpFail = e => { const m = String((e && e.message) || e || ''); toast(m === 'NOURL' ? '⚙ 설정에서 AI 연결을 먼저 해 주세요' : m === 'TIMEOUT' ? 'AI가 제때 답하지 못했어요 · 잠시 뒤 다시 눌러 주세요' : 'AI 실패 · ' + m.slice(0, 100), 5000); };
 function mpOrder(tn){
  const m = mpTheme(tn); if (m.topics.length < 2 || mpBusy) return; mpBusy = 'order'; mpPaint();
  const names = m.topics.map(t => t.name);
  mpAsk('「' + tn + '」을(를) 처음 배우는 사람이 기초부터 차례로 익히도록, 아래 주제들을 배우는 순서대로 다시 늘어놓으세요. 먼저 알아야 뒤 주제가 이해되는 것을 앞에 둡니다. 주제 이름은 한 글자도 바꾸지 말고, 빼거나 더하지도 마세요.\n\n[주제]\n' + names.map(n => '- ' + n).join('\n') + '\n\n답은 설명 없이 JSON 배열 하나만: ["주제", "주제", ...]')
   .then(a => { const got = a.map(x => String(x || '').trim()).filter((x, i, s) => names.includes(x) && s.indexOf(x) === i); if (got.length < Math.ceil(names.length / 2)) throw new Error('AI가 주제 이름을 바꿔 버렸어요 · 다시 눌러 주세요'); mpOf(tn).order = got.concat(names.filter(n => !got.includes(n))); mpOf(tn).at = revToday(); mpSave(); toast('🧭 기초부터 순서를 세웠어요'); })
   .catch(mpFail).finally(() => { mpBusy = ''; mpRefresh(); });
 }
 function mpGaps(tn, pn){
  if (mpBusy) return; const m = mpTheme(tn), t = m.topics.find(x => x.name === pn); if (!t) return; mpBusy = 'gap'; mpPaint();
  const have = t.recs.slice(0, 40).map(r => '- ' + String(r.q || '').replace(/\s+/g, ' ').slice(0, 80)).join('\n'), miss = (t.test && Array.isArray(t.test.miss) ? t.test.miss : []).map(x => '- ' + x).join('\n');
  mpAsk('「' + tn + ' › ' + pn + '」을(를) 기초부터 탄탄히 익히려는 사람입니다. 아래는 이미 공부해 기록한 질문입니다. 이 주제에서 꼭 알아야 하는데 아직 빠져 있는 기초 질문 3개를, 쉬운 것부터 한국어 한 문장 질문으로 만드세요. 이미 있는 질문과 겹치지 않게 하세요.' + (miss ? ' 최근 시험에서 틀린 문제와 이어지는 기초를 먼저 고르세요.' : '') + '\n\n[이미 있는 질문]\n' + (have || '(아직 없음)') + (miss ? '\n\n[최근 시험에서 틀린 문제]\n' + miss : '') + '\n\n답은 설명 없이 JSON 배열 하나만: ["질문", "질문", "질문"]')
   .then(a => { const qs = a.map(x => String(x || '').replace(/\s+/g, ' ').trim().slice(0, 200)).filter(Boolean).slice(0, 4); if (!qs.length) throw new Error('AI가 질문을 만들지 못했어요'); mpOf(tn).gaps[pn] = qs; mpSave(); })
   .catch(mpFail).finally(() => { mpBusy = ''; mpRefresh(); });
 }
 function mpAddQ(tn, pn, q){
  if (memoMode()){ toast('기록 탭에서 눌러 주세요'); return; }
  const now = new Date().toISOString(), cat = canonCat(pathCat([tn, pn])), rec = {id: uid(), q: q.slice(0, 2000), a: '', cat, eng: 'claude', created: now, updated: now, auto: false, keptId: ''};
  recs.unshift(rec); addToTaxonomy(cat); saveRecs();
  const g = mpOf(tn).gaps[pn]; if (Array.isArray(g)){ mpOf(tn).gaps[pn] = g.filter(x => x !== q); mpSave(); }
  const ok = askAI(rec, 'claude'); toast(ok ? '🤖 질문을 기록에 넣고 AI에게 묻는 중이에요' : '질문을 기록에 넣었어요', 3500); mpPaint();
 }
 /* 평가 시험: 주제 하나(5문제) 또는 진단(주제마다 2문제, 문제 앞에 [주제]를 붙여 받아 주제별로 채점) */
 /* 평가 문제 만들기 — kind: false(주제 시험 5문제) · 'diag'(진단, 주제마다 2문제) · 'rand'(하루 두 번 무작위 5문제). plan = 문제마다 낼 주제 이름 */
 /* v3.207: 문제 받기(mpQuizFetch)와 풀기 시작(mpStartQuiz)을 나눔 — 미리 받아 둔 문제는 기다림 없이 바로 시작한다 */
 /* v3.212: 문제은행(📥 기출) 가운데 글로 된 문제를 주제에 맞춰 쓴다. 「과년도·기출」 주제는 어느 과목 기출이든, 그 밖엔 과목 이름이 같거나 포함될 때(예: 「회로이론 및 제어공학」 → 회로이론/제어공학). */
 const mpPast = n => /과년도|기출/.test(String(n || ''));
 /* v3.247: 풀이가 없는 기출 — 풀고 나면 AI가 풀이(원리 → 정답 까닭 → 보기마다 왜 틀렸는지)를 만들어 보여 줌. 한 번 만든 풀이는 이 기기에 저장해 다시 묻지 않음 */
 const BKX_KEY = 'orbital_bkexp_v1';
 const bkxAll = () => { try { const o = JSON.parse(localStorage.getItem(BKX_KEY) || '{}'); return isObj(o) ? o : {}; } catch(e) { return {}; } };
 const bkxKey = q => 'q' + [...String(q.q || '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7).toString(36);
 const bkxNeed = e => !String(e || '').replace(/^출처:.*$/gm, '').trim();
 const bkxBusy = {};
 function bkExplain(q){ /* q: {q, c[], a(1부터), bid?} → Promise<풀이 글> */
  const key = (q.bid ? 'b' + q.bid + ((BANK.find(x => x && x.id === q.bid) || {}).kv ? 'k' : '') : bkxKey(q)) + '.2', have = bkxAll()[key]; if (have) return Promise.resolve(have.t);
  if (bkxBusy[key]) return bkxBusy[key];
  const pr = '전기기사 필기 기출 문제의 풀이를 써 주세요. 학생은 기초가 약하고, 외우기보다 원리로 따져 보는 것을 좋아합니다.\n\n문제: ' + q.q + '\n' + q.c.map((c, i) => (i + 1) + '. ' + c).join('\n') + '\n정답: ' + q.a + '번\n\n'
   + '다음 형식 그대로, 쉬운 말로, 마크다운·LaTeX 없이 일반 글자로(예: V = I × R, √3) 쓰세요. 정답은 바꾸지 마세요.\n'
   + '법규·설비 문제면 💡 원리 첫머리에 근거가 되는 현행 KEC 조항 번호를 쓰고, 규정에 없는 계산식은 만들지 마세요. 옛 판단기준 시절 문제라 지금 KEC 값과 다르면 끝에 「⚠ 현행 KEC로는 …」 한 줄을 붙이세요.\n'
   + '보기는 화면에서 순서가 섞이니 번호(1번, ①)로 가리키지 말고 보기 글로 가리키세요.\n'
   + '💡 원리: 이 문제가 묻는 원리를 왜 그런지까지 2~3문장\n✅ 정답 「' + q.c[q.a - 1] + '」: 정답인 까닭(계산 문제면 풀이 순서를 줄마다 한 단계씩)\n'
   + q.c.map((c, i) => i + 1 === q.a ? '' : '❌ 「' + c + '」: 이걸 고르게 되는 흔한 생각과 틀린 까닭 한 문장\n').join('')
   + '🔗 기억 고리: 외우지 않아도 다시 떠올릴 수 있게 원리로 잇는 한 줄';
  const p = aiRace(pr, 'claude', {thinking: 'low'}, false).then(r => { let t = String(r && r.answer || '').replace(/\*\*/g, '').replace(/^#+\s*/gm, '').replace(/\\\\?(times)\b/g, '×').replace(/\\\\?cdot\b/g, '·').trim();
    if (t.length < 20) throw new Error('풀이가 비었어요');
    const all = bkxAll(); all[key] = {t: t.slice(0, 2000), at: Date.now()}; const ks = Object.keys(all).sort((x, y) => all[y].at - all[x].at); ks.slice(500).forEach(k => { delete all[k]; });
    try { localStorage.setItem(BKX_KEY, JSON.stringify(all)); } catch(e) {} return all[key].t; })
   .finally(() => { delete bkxBusy[key]; });
  bkxBusy[key] = p; return p; }
 function mpBankPool(m){
  const out = []; if (!bankReady) return out; const names = m.topics.map(t => t.name), past = names.filter(mpPast), ctl = /nyquist|bode|routh|hurwitz|라우스|루스|후르비츠|오버 ?슈트|과도 ?응답|전달함수|안정도|근궤적|보드 ?선도|나이퀴스트|상태 ?방정식|블록 ?선도|신호 ?흐름|피드백|궤환|제어|시퀀스|논리 ?회로|z ?변환|특성 ?방정식|이득 ?여유|위상 ?여유|편차/i;
  try { dqBank().forEach(b => { if (!dqUsable(b) || b.im || !b.q || !mpQOk(b.q) || (m.name === ST_TN && !scBank(b))) return; const an = parseInt(b.a, 10); if (!(an >= 1 && an <= b.c.length) || b.c.some(x => !String(x).trim())) return;
   const bps = [b.p, b.sp].map(x => nkey(String(x || ''))).filter(Boolean); let hit = names.filter(n => !mpPast(n) && bps.some(bp => nkey(n) === bp || bp.includes(nkey(n))));   /* 과목은 p(앱 주제와 맞춘 것)나 sp(파일에 적힌 과목)에 있음 */
   if (hit.length > 1){ const isC = ctl.test(b.q), h2 = hit.filter(n => /제어/.test(n) === isC); if (h2.length) hit = h2; }
   const q = {q: String(b.q), c: b.c.slice(0, 5).map(String), a: an, bid: b.id, e: [String(b.e || '').trim(), b.y ? '출처: ' + b.y + ' 기출' + (b.kv ? ' (현행 KEC로 고친 문제)' : '') : ''].filter(Boolean).join('\n')};
   if (hit.length) out.push(Object.assign({pn: hit[0]}, q)); past.forEach(pn => out.push(Object.assign({pn, past: true}, q))); }); } catch(e) {}
  return out;
 }
 function mpQuizFetch(tn, plan, kind, only){
  const m0 = mpTheme(tn); plan = plan.filter(n => m0.topics.some(t => t.name === n)); if (!plan.length) return Promise.reject(new Error('주제가 없어요'));
  if (!kind) plan = [plan[0], plan[0], plan[0], plan[0], plan[0]];
  /* 「과년도·기출」 주제는 AI가 낼 내용이 없어 글 없는 문제가 나오곤 했음 → 문제은행의 실제 기출로 채운다(없을 때만 AI) */
  const pastN = plan.filter(mpPast).length;
  if (pastN){ const pool = shuf(mpBankPool(m0).filter(x => x.past)), got = [], seen = new Set(); plan.forEach(pn => { if (!mpPast(pn)) return; const x = pool.find(y => y.pn === pn && !seen.has(nkey(y.q))); if (x){ seen.add(nkey(x.q)); got.push({q: x.q, c: x.c, a: x.a, e: x.e, pn}); } });
   if (got.length === pastN){ const rest = plan.filter(n => !mpPast(n)); if (!rest.length) return Promise.resolve(got); return mpQuizAI(tn, rest, kind, Math.max(0, (kind === 'diag' ? 2 : 3) - got.length)).then(qs => shuf(qs.concat(got))); } }
  /* v3.329: 전기기사 평가는 셋이 실제 기출(지나온 범위, 최근에 안 낸 유형), 나머지가 AI 문제 */
  if (tn === ST_TN && !only){ const k = Math.ceil(plan.length * .6), old = askAll(), pool = shuf(mpBankPool(m0).filter(x => !x.past && !askLike(x.q, old))), got = [], rest = [];
   plan.forEach(pn => { const x = got.length < k && pool.find(y => y.pn === pn && !got.some(z => z.q === y.q) && !askLike(y.q, got)); if (x) got.push({q: x.q, c: x.c, a: x.a, e: x.e, pn, bid: x.bid}); else rest.push(pn); });
   if (got.length) return (rest.length ? mpQuizAI(tn, rest, kind || 'test', Math.max(0, (kind === 'diag' ? 2 : 3) - got.length)) : Promise.resolve([])).then(qs => shuf(qs.concat(got))); }
  return mpQuizAI(tn, plan, kind, kind === 'diag' ? 2 : 3, only);
 }
 function mpQuizAI(tn, plan, kind, need, only){
  const m = mpTheme(tn), th = themes.find(x => x.name === tn);
  const uniq = plan.filter((x, i) => plan.indexOf(x) === i), tps = uniq.map(n => m.topics.find(t => t.name === n));
  const mine = t => shuf(t.recs.filter(r => tn !== ST_TN || (only ? only.includes(r.cat.s) : scRec(r)))).slice(0, 10).map(r => stripTags(String(r.q || '')).replace(/^[📝📖]\s*/u, '').replace(/\s+/g, ' ').slice(0, 70)).join(' / ');
  const book = tn === ST_TN, okS = (p, s) => only ? only.includes(s) : scOk(p, s), inS = (p, q) => !book || okS(p, chOf({p, q, c: []}));   /* v3.329: 책에서 지나온 장 안에서만 */
  const subs = n => { const tp = th && th.topics.find(x => x.name === n), a = !tp ? [] : book ? sbCh(n).map(x => x.s).filter(s => okS(n, s)) : tp.subs.slice(0, 14); return a.length ? ' [범위: ' + a.join(', ') + ']' : tp && tp.subs.length ? ' [범위: ' + tp.subs.slice(0, 14).join(', ') + ']' : ''; };
  const scope = tps.map(t => '- ' + t.name + subs(t.name) + (mine(t) ? ' (내가 공부한 것: ' + mine(t) + ')' : '') + (t.test && Array.isArray(t.test.miss) && t.test.miss.some(q => inS(t.name, q)) ? ' (전에 틀린 문제: ' + t.test.miss.filter(q => inS(t.name, q)).slice(0, 3).join(' / ') + ')' : '')).join('\n'), n = plan.length;
  const old = askAll().filter(x => uniq.includes(x.p)).slice(0, 25);
  const pr = '당신은 「' + tn + '」 분야를 가르치는 꼼꼼한 선생님입니다. 제 이해도를 정확히 평가할 4지선다 ' + n + '문제를 내 주세요. 지금 제 수준은 5단계(입문·기초·응용·심화·마스터) 가운데 「' + MP_LV[m.lv][1] + '」입니다. 이 수준에서 한 걸음 더 나아가야 풀 수 있는 난이도로 맞추세요.\n\n[주제와 참고]\n' + scope + '\n\n[문제마다 낼 주제 — 이 순서 그대로]\n' + plan.map((x, i) => (i + 1) + '번: ' + x).join('\n') + '\n\n[규칙]\n- 각 문제의 q는 반드시 "[주제 이름] "으로 시작합니다(주제 이름은 위와 글자 그대로).\n- 같은 주제가 여러 번이면 쉬운 개념 확인 → 이해 → 응용 순서로 다르게 냅니다. 범위 안에서 그때그때 다른 내용을 고르고, 전에 틀린 문제와 같은 개념을 다른 모양으로 한 번은 다시 묻습니다.\n' + (book ? '- 주제 옆 [범위]에 적힌 장에서만 냅니다. 아직 배우지 않은 장의 내용이 있어야 풀 수 있는 문제는 내지 않습니다.\n' : '') + '- 문제마다 묻는 각도를 다르게 합니다: ' + ANG.slice(0, 5).map((a, i) => (i + 1) + ') ' + a).join(' · ') + '. 공식에 숫자만 넣는 문제는 많아야 1개입니다.\n' + (old.length ? '- 아래는 최근에 이미 낸 문제입니다. 이것과 같은 유형(숫자나 낱말만 바꾼 것)은 내지 않습니다: ' + old.map(x => x.q.slice(0, 60)).join(' / ') + '\n' : '') + '- 외운 문장을 그대로 묻지 말고, 이해했는지 드러나는 문제를 냅니다. 오답 보기는 흔히 헷갈리는 것으로 만듭니다.\n- 설명·인사·코드블록 없이 JSON 배열만 출력합니다.\n- 각 원소(키 순서 그대로): {"q":"[주제 이름] 문제 글 전체","c":["보기1","보기2","보기3","보기4"],"e":"풀이·해설 2~3문장","t":"정답 보기의 내용(보기 문자열 그대로)","a":정답번호(1~4)}\n- q에는 문제를 푸는 데 필요한 조건·수치·물음을 빠짐없이 적습니다. "회로이론 문제"처럼 제목만 적으면 안 됩니다. 그림이 있어야 풀 수 있는 문제는 내지 않습니다. 주제 이름이 "과년도"·"기출"처럼 내용이 아닌 모음이면, 「' + tn + '」 시험에 실제로 나오는 유형의 문제를 조건·수치까지 갖춰 냅니다.\n- 풀이(e)를 먼저 끝까지 확인한 뒤 정답을 정합니다. 정답은 하나뿐이어야 합니다. 정답 번호는 문제마다 골고루 섞습니다.\n- 수식은 $...$ 안에 LaTeX로 씁니다.' + KEC_RULE;
  /* v3.208: 주제 이름표가 조금 달라도(괄호·띄어쓰기·줄임) 가장 비슷한 주제로 맞추고, 엄격히 걸러서 모자라면 느슨하게 다시 읽고, 그래도 모자라면 한 번 더 받아 온다 */
  const sk = x => nkey(String(x).replace(/\([^)]*\)/g, ''));
  const topicOf = (tag, i) => { const k = sk(tag); let hit = tps.find(t => nkey(t.name) === nkey(tag)) || tps.find(t => sk(t.name) === k) || (k.length >= 2 ? tps.find(t => sk(t.name).includes(k) || k.includes(sk(t.name))) : null);
   if (!hit){ const bg = bigramsOf(tag); let best = 0; tps.forEach(t => { const v = simOf(bg, bigramsOf(t.name)); if (v > best){ best = v; hit = t; } }); if (best < .5) hit = null; }
   return hit ? hit.name : (plan[Math.min(i, plan.length - 1)] || uniq[0]); };
  const read = (ans, loose) => parseQuiz(ans, loose).map((q, i) => { let pn = uniq.length === 1 ? uniq[0] : '', text = q.q; const mm = text.match(/^\s*\[([^\]]+)\]\s*/); if (mm){ if (!pn) pn = topicOf(mm[1], i); text = text.slice(mm[0].length); } if (!pn) pn = plan[Math.min(i, plan.length - 1)] || uniq[0]; return mpQOk(text) ? {q: text.trim(), c: q.c, a: q.a, e: q.e, pn} : null; }).filter(Boolean);
  const once = () => aiRace(pr + (book && typeof stDirHint === 'function' ? uniq.map(stDirHint).join('') : ''), 'claude', {}, false).then(r => { let qs = read(r.answer, false); if (qs.length < Math.max(need, n - 1)){ const l = read(r.answer, true); if (l.length > qs.length) qs = l; } const fr = qs.filter((q, i) => !askLike(q.q, old.concat(qs.slice(0, i)))); return (fr.length >= need ? fr : qs).slice(0, n); });
  return once().then(qs => qs.length >= need ? qs : once()).then(qs => { if (qs.length < need) throw new Error('쓸 수 있는 문제가 너무 적게 왔어요 · 다시 눌러 주세요'); return qs; });
 }
 function mpStartQuiz(tn, kind, slot, qs){ askAdd(qs); if (mpCalc) mpCalc.reset(); if (mpNote) mpNote.reset(); mpQz = {tn, diag: !!kind, kind: kind || 'test', slot: slot || '', qs, i: 0, pick: 0, right: [], end: false}; mpMode = 'test'; mpCur = tn; $('mpBackdrop').style.display = 'flex'; mpRefresh(); try { $('mpBackdrop').querySelector('.modal').scrollTop = 0; } catch(e) {} }
 /* 미리 받아 둔 문제: {rand: {tn, qs, at}, weak: {tn, pn, qs, at}} — 하루 지나면 버림 */
 const MP_PRE = 'orbital_path_pre_v1'; let mpPreP = null;
 const mpPreAll = () => { try { const o = JSON.parse(localStorage.getItem(MP_PRE) || '{}'); return isObj(o) ? o : {}; } catch(e) { return {}; } };
 const mpPreGet = k => { const x = mpPreAll()[k]; return mpSetOk(x) ? x : null; };
 const mpPreSet = (k, v) => { try { const o = mpPreAll(); if (v) o[k] = v; else delete o[k]; localStorage.setItem(MP_PRE, JSON.stringify(o)); } catch(e) {} };
 /* v3.209: 무작위 평가는 세 세트까지 쌓아 둔다(연달아 풀어도 기다리지 않게) */
 const MP_RQN = 3;
 /* v3.209: 문제 글이 빠진 것(예: 「회로이론 문제」만 온 것)은 못 푸니 버린다 */
 const mpQOk = t => { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t.length < 12) return false; let u = t; themes.forEach(th => { u = u.split(th.name).join(' '); th.topics.forEach(tp => { u = u.split(tp.name).join(' '); }); });   /* 테마·주제 이름을 빼고도 물음이 남아야 함(「과년도출제문제(2012~2016) 문제」 같은 것 거름) */
  return u.replace(/\[[^\]]*\]|\([^)]*\)|문제|[\s.:·›>\-]/g, '').length >= 8; };
 const mpSetOk = x => { if (!(isObj(x) && Array.isArray(x.qs) && x.qs.length >= 3 && Date.now() - x.at < 864e5) || (x.tn === ST_TN && x.sg !== scSig())) return false; const th = themes.find(t => t.name === x.tn); return !!th && x.qs.every(q => mpQOk(q.q) && th.topics.some(t => t.name === q.pn)); };
 const mpRandQ = () => { const o = mpPreAll(); return (Array.isArray(o.rq) ? o.rq : []).concat(isObj(o.rand) ? [o.rand] : []).filter(mpSetOk); };
 const mpRandSave = q => { try { const o = mpPreAll(); delete o.rand; o.rq = q.slice(0, MP_RQN); localStorage.setItem(MP_PRE, JSON.stringify(o)); } catch(e) {} };
 const mpRandTake = () => { const q = mpRandQ(), x = q.shift(); if (x) mpRandSave(q); return x || null; };
 const mpRandPut = v => { const q = mpRandQ(); q.push(v); mpRandSave(q); };
 /* 준비된 AI 문제가 하나도 없을 때 바로 쓸 문제: 내가 틀렸던 문제(📝 기록) + 문제은행의 실제 기출(그림 없는 것). 한 테마에서 5개. */
 function mpInstant(){
  if (curStore !== 'rec') return null; let best = null;
  mpAll().filter(m => m.topics.length).forEach(m => {
   const tname = new Map(m.topics.map(t => [nkey(t.name), t.name])), wrong = [], bank = [];
   recs.forEach(r => { if (!isWrongRec(r) || !scRec(r) || !r.cat || r.cat.t !== m.name || !tname.has(nkey(r.cat.p || ''))) return; const a = String(r.a || ''), mm = a.match(/^정답\s*[:：]\s*(\d)번/m); if (!mm) return;
    const c = []; a.slice(0, mm.index).split('\n').forEach(l => { const x = l.match(/^\s*(\d)\.\s+(.+)$/); if (x && +x[1] === c.length + 1) c.push(x[2].trim()); }); const an = +mm[1]; if (c.length < 4 || !(an >= 1 && an <= c.length) || !mpQOk(r.q.replace(/^📝\s*/, ''))) return;
    const e = a.slice(mm.index).split('\n').slice(1).join('\n').trim(); wrong.push({q: r.q.replace(/^📝\s*/, ''), c, a: an, e, pn: tname.get(nkey(r.cat.p)), im: r.im || ''}); });
   mpBankPool(m).forEach(x => bank.push({q: x.q, c: x.c, a: x.a, e: x.e, pn: x.pn}));
   const tot = wrong.length + bank.length; if (tot >= 3 && (!best || tot > best.tot)) best = {tot, tn: m.name, wrong, bank};
  });
  if (!best) return null;
  const w = shuf(best.wrong).slice(0, best.bank.length >= 3 ? 2 : 5), seen = new Set(w.map(x => nkey(x.q))), qs = w.slice();
  shuf(best.bank).sort((x, y) => (mpPast(x.pn) ? 1 : 0) - (mpPast(y.pn) ? 1 : 0)).forEach(b => { if (qs.length < 5 && !seen.has(nkey(b.q))){ seen.add(nkey(b.q)); qs.push(b); } });   /* 같은 문제가 과목과 「과년도」 양쪽에 있으면 과목 쪽으로 */
  if (qs.length < 3) return null;
  return {tn: best.tn, qs: shuf(qs), src: best.bank.length && w.length ? '기출과 틀렸던 문제' : best.bank.length ? '기출 문제' : '틀렸던 문제'};
 }
 function mpRandPlan(){ const list = mpAll().filter(m => m.topics.length); if (!list.length) return null; const bag = []; list.forEach(m => { for (let i = 0; i < Math.min(6, m.topics.length); i++) bag.push(m); });
  const m = bag[Math.floor(Math.random() * bag.length)], tp0 = m.topics.map(t => t.name), tp1 = m.name === ST_TN ? tp0.filter(n => !mpPast(n) && SB_ORD.includes(n) && sbOpen(n)) : tp0, tp = shuf(tp1.length ? tp1 : tp0), plan = []; for (let i = 0; i < 5; i++) plan.push(tp[i % tp.length]); return {tn: m.name, plan}; }
 /* 뒤에서 조용히: 다음 무작위 5문제 → 가장 약한 주제의 재시험 5문제 → 약한 곳 동영상. 실패해도 알리지 않고 다음 기회에 다시. */
 function mpPrefetch(){
  if (mpPreP || mpBusy || memoMode() || curStore !== 'rec' || !mpHas() || document.hidden) return;
  try { if (localStorage.getItem('orbital_test') === '1') return; } catch(e) {}
  let job = null;
  if (mpRandQ().length < MP_RQN){ const pl = mpRandPlan(); if (pl) job = {kind: 'rand', run: () => mpQuizFetch(pl.tn, pl.plan, 'rand').then(qs => mpRandPut({tn: pl.tn, qs, at: Date.now(), sg: scSig()}))}; }
  if (!job){ const w = mpWeak(mpAll())[0], c = mpPreGet('weak'); if (w && !(c && c.tn === w.tn && c.pn === w.pn)) job = {kind: 'weak', tn: w.tn, pn: w.pn, run: () => mpQuizFetch(w.tn, [w.pn, w.pn, w.pn, w.pn, w.pn], false).then(qs => mpPreSet('weak', {tn: w.tn, pn: w.pn, qs, at: Date.now(), sg: scSig()}))}; }
  if (!job){ const w = mpWeak(mpAll()).slice(0, 4).find(x => !mpVidGet(x.tn, x.pn)); if (w) job = {kind: 'vid', run: () => mpVidFetch(w.tn, w.pn)}; }
  if (!job) return;
  const fail = Date.now(); if (mpPrefetch.bad && fail - mpPrefetch.bad < 120000) return;   /* 방금 실패했으면 2분 쉼 */
  mpPreP = {kind: job.kind, tn: job.tn, pn: job.pn, p: job.run().then(() => { mpPrefetch.bad = 0; }, () => { mpPrefetch.bad = Date.now(); }).then(() => { mpPreP = null; if (lvVisible() && !mpBusy) try { renderLv(); } catch(e) {} setTimeout(mpPrefetch, 1500); })};
 }
 function mpTest(tn, plan, kind, slot, only){
  if (!only) stRvPend = null;
  if (mpBusy) return; if (memoMode()){ toast('기록 탭에서 눌러 주세요'); return; }
  { const m0 = mpTheme(tn); plan = plan.filter(n => m0.topics.some(t => t.name === n)); if (!plan.length) return; }
  if (!kind && plan.length === 1){ const c = mpPreGet('weak'); if (c && c.tn === tn && c.pn === plan[0]){ mpPreSet('weak', null); mpStartQuiz(tn, false, slot, c.qs); setTimeout(mpPrefetch, 3000); return; } }
  const wait = !kind && plan.length === 1 && mpPreP && mpPreP.kind === 'weak' && mpPreP.tn === tn && mpPreP.pn === plan[0] ? mpPreP.p.then(() => { const c = mpPreGet('weak'); if (c && c.tn === tn && c.pn === plan[0]){ mpPreSet('weak', null); return c.qs; } return mpQuizFetch(tn, plan, kind); }) : mpQuizFetch(tn, plan, kind, only);
  mpBusy = 'test'; mpRefresh();
  wait.then(qs => { mpBusy = ''; mpStartQuiz(tn, kind, slot, qs); }).catch(mpFail).finally(() => { mpBusy = ''; mpRefresh(); setTimeout(mpPrefetch, 3000); });
 }
 /* v3.207: 약한 곳 동영상 — 「테마 주제 강의」로 유튜브를 찾아 이 기기에 7일 저장(뒤에서 미리 찾아 둠) */
 const MP_VID = 'orbital_path_vid_v1'; let mpVid = null;
 const mpVidAll = () => { try { const o = JSON.parse(localStorage.getItem(MP_VID) || '{}'); return isObj(o) ? o : {}; } catch(e) { return {}; } };
 const mpVidKw = (tn, pn) => (tn + ' ' + pn).replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50) + ' 강의';
 const mpVidGet = (tn, pn) => { const c = mpVidAll()[tn + '\u0001' + pn]; return isObj(c) && Date.now() - c.t < 7 * 864e5 && Array.isArray(c.vids) ? c : null; };
 function mpVidFetch(tn, pn){ return ytSearch(mpVidKw(tn, pn)).then(v => { const vids = (v && v.vids || []).filter(x => /^[\w-]{6,20}$/.test(x.id || '')).map(x => ({id: x.id, title: String(x.title || '').slice(0, 120), channel: String(x.channel || '').slice(0, 60)}));
   if (v && v.nokey && !vids.length) throw new Error('nokey'); const o = mpVidAll(); Object.keys(o).forEach(k => { if (Date.now() - o[k].t > 7 * 864e5) delete o[k]; }); o[tn + '\u0001' + pn] = {t: Date.now(), vids}; try { localStorage.setItem(MP_VID, JSON.stringify(o)); } catch(e) {} return vids; }); }
 function mpVideo(tn, pn){
  const c = mpVidGet(tn, pn); mpVid = {tn, pn, vids: c ? c.vids : null, err: false}; mpMode = 'vid'; mpCur = tn; $('mpBackdrop').style.display = 'flex'; mpPaint();
  if (!c) mpVidFetch(tn, pn).then(vids => { if (mpVid && mpVid.tn === tn && mpVid.pn === pn){ mpVid.vids = vids; if (mpMode === 'vid') mpPaint(); } }, () => { if (mpVid && mpVid.tn === tn && mpVid.pn === pn){ mpVid.vids = []; mpVid.err = true; if (mpMode === 'vid') mpPaint(); } });
 }
 function mpPaintVid(body){
  const x = mpVid, kw = mpVidKw(x.tn, x.pn); body.append(mpEl('small', 'mp-pos', '🎬 ' + x.tn + ' › ' + x.pn), mpEl('b', 'mp-title', '약한 곳 동영상'));
  if (!x.vids) body.append(mpEl('div', 'rev-done', '🎬 동영상을 찾는 중이에요…'));
  else if (!x.vids.length) body.append(mpEl('p', 'mp-note', x.err ? '지금은 동영상을 불러오지 못했어요. 아래에서 유튜브로 바로 찾아볼 수 있어요.' : '알맞은 동영상을 찾지 못했어요. 아래에서 유튜브로 찾아보세요.'));
  else { const list = mpEl('div', 'ai-vids'); x.vids.forEach(v => { const b = mpEl('button', 'ai-vid'); b.type = 'button'; const im = document.createElement('img'); im.src = 'https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg'; im.alt = ''; im.loading = 'lazy'; const sp = mpEl('span', '', v.title), sm = mpEl('small', '', v.channel); sp.append(sm); b.append(im, sp);
    b.onclick = () => { const f = mpEl('div', 'ai-frame'), ifr = document.createElement('iframe'); ifr.src = 'https://www.youtube-nocookie.com/embed/' + v.id + '?autoplay=1&playsinline=1'; ifr.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; ifr.allowFullscreen = true; ifr.title = v.title || '영상'; f.append(ifr); b.replaceWith(f); };
    list.append(b); }); body.append(list); }
  { const a = mpEl('a', 'ai-yt', '▶ 유튜브에서 "' + kw + '" 더 찾기'); a.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(kw); a.target = '_blank'; a.rel = 'noopener'; a.style.cssText = 'display:block;margin:10px 0'; body.append(a); }
  body.append(mpBtn('btn primary mp-wide', '📖 이야기로도 배우기', () => { mpVid = null; mpMode = 'theme'; mpStory(x.tn, x.pn); }), mpBtn('btn mp-wide', '📝 이 주제 시험 보기', () => { mpVid = null; mpMode = 'theme'; mpTest(x.tn, [x.pn], false); }), mpBtn('btn mp-wide', '닫기', mpClose));
 }
 /* 약한 곳을 재밌는 이야기로: 틀린 문제를 바탕으로 비유·이야기 설명을 받아 보여 주고, 기록(📖)으로 남겨 복습에 나오게 한다 */
 function mpStory(tn, pn){
  if (mpBusy) return; if (memoMode()){ toast('기록 탭에서 눌러 주세요'); return; }
  const m = mpTheme(tn), t = m.topics.find(x => x.name === pn); if (!t) return; const miss = t.test && Array.isArray(t.test.miss) ? t.test.miss : [];
  mpBusy = 'story'; mpRefresh();
  const pr = '저는 「' + tn + ' › ' + pn + '」이(가) 약합니다. 지금 수준은 「' + MP_LV[m.lv][1] + '」입니다.' + (miss.length ? ' 최근 시험에서 아래 문제를 틀렸습니다.\n' + miss.map(x => '- ' + x).join('\n') : '') + '\n\n이 내용을 제가 재미있게 읽고 오래 기억하도록 설명해 주세요.\n1) 먼저 일상에서 겪을 법한 짧은 이야기(등장인물과 상황이 있는 5~8문장)로 핵심 원리를 보여 주세요. 억지 농담 말고, 장면이 그려지게.\n2) "## 이야기 속 원리" 아래에 이야기의 무엇이 실제 개념의 무엇인지 짝지어 3~4줄로 정리하세요.\n3) "## 틀린 문제 다시 보기" 아래에 제가 헷갈린 점이 무엇이었을지 짚고 바르게 푸는 길을 짧게 알려 주세요' + (miss.length ? '' : '(틀린 문제가 없으니 흔히 헷갈리는 점 2가지)') + '.\n4) 마지막 줄에 "한 줄 기억: ..."으로 외울 한 문장을 주세요.\n\n쉬운 한국어로, 전체 700자 안팎. 수식은 $...$ 안에 LaTeX로 씁니다.' + KEC_RULE;
  aiRace(pr, 'claude', {thinking: 'low'}, false).then(r => {
   const text = String(r.answer || '').trim().slice(0, 7000); if (!text) throw new Error('AI가 답을 주지 않았어요');
   if (curStore === 'rec'){ const now = new Date().toISOString(), cat = canonCat(pathCat([tn, pn])), qt = '📖 ' + pn + ' 이야기로 배우기 (' + revToday() + ')', old = recs.find(x => x.q === qt); if (old){ old.a = text; old.updated = now; } else recs.unshift({id: uid(), q: qt, a: text, cat, eng: r.prov || 'claude', created: now, updated: now, auto: false, keptId: ''}); saveRecs(); }
   mpTxt = {tn, pn, text}; mpMode = 'story'; mpCur = tn; $('mpBackdrop').style.display = 'flex';
  }).catch(mpFail).finally(() => { mpBusy = ''; mpRefresh(); try { $('mpBackdrop').querySelector('.modal').scrollTop = 0; } catch(e) {} });
 }
 function mpWrongRec(tn, w){
  const qt = ('📝 ' + w.q).slice(0, 2000); if (recs.some(r => r.q === qt)) return;
  const now = new Date().toISOString(), cat = canonCat(pathCat([tn, w.pn]));
  recs.unshift({id: uid(), q: qt, a: w.c.map((x, i) => (i + 1) + '. ' + x).join('\n') + '\n\n정답: ' + w.a + '번 (' + w.c[w.a - 1] + ')' + (w.e ? '\n\n' + w.e : ''), cat, eng: 'claude', created: now, updated: now, auto: false, keptId: ''});
 }
 function mpFinish(){
  const z = mpQz, o = mpOf(z.tn), today = revToday(), by = new Map(); z.end = true;
  z.qs.forEach((q, i) => { if (!by.has(q.pn)) by.set(q.pn, {n: 0, ok: 0, miss: []}); const b = by.get(q.pn); b.n++; if (z.right[i]) b.ok++; else { b.miss.push(q.q.replace(/\s+/g, ' ').slice(0, 90)); if (curStore === 'rec') mpWrongRec(z.tn, q); } });
  z.res = []; if (stRvPend && z.tn === ST_TN){ const v = stRvPend; stRvPend = null; stRvDone(v.p, v.i, v.cur, Math.round(z.right.filter(Boolean).length / z.qs.length * 100)); }
  by.forEach((b, pn) => { const sc = Math.round(b.ok / b.n * 100), old = isObj(o.tests[pn]) ? o.tests[pn] : {}, pass = z.diag ? !!old.pass : (sc >= MP_OK || !!old.pass), kd = z.kind === 'test' ? 'test' : (old.kind === 'test' && old.pass ? 'test' : 'diag');
   /* 주제 시험(5문제)은 점수 그대로 · 진단·무작위는 문제 수가 적어 예전 점수와 섞어 반영(한두 문제로 점수가 널뛰지 않게) */
   const w = z.kind === 'test' ? 1 : Math.min(.6, b.n / 5), base = Number.isFinite(old.last) ? old.last : (z.kind === 'diag' || sc >= MP_OK ? sc : 50), mix = Math.round(base * (1 - w) + sc * w);
   o.tests[pn] = {last: mix, best: Math.max(old.best | 0, mix), d: today, n: (old.n | 0) + 1, pass, kind: kd, miss: b.miss.length ? b.miss.slice(0, 5) : (sc >= MP_OK ? [] : (Array.isArray(old.miss) ? old.miss : []))}; z.res.push({pn, sc, ok: b.ok, n: b.n, newPass: !z.diag && sc >= MP_OK && !old.pass}); });
  mpDay().t = today; { const d = mpDay(); d.tc = isObj(d.tc) && d.tc.d === today ? {d: today, n: (d.tc.n | 0) + 1} : {d: today, n: 1}; } if (z.slot){ mpSlots(); mpDay().sl[z.slot] = Math.round(z.right.filter(Boolean).length / z.qs.length * 100); } mpSave(); if (curStore === 'rec' && z.right.some(x => !x)) saveRecs(); mpMission(); mpBadge(); try { pushQSync(); } catch(e) {} try { stAutoTutor(); } catch(e) {}
 }
 let mpCalc = null, mpNote = null;
 function mpPaintTest(body){
  const z = mpQz;
  if (z.end){
   const tot = z.right.filter(Boolean).length, pct = Math.round(tot / z.qs.length * 100);
   body.append(mpEl('b', 'mp-title', z.kind === 'rand' ? '⏰ 오늘의 평가 결과' : z.diag ? '🩺 진단 결과' : '📝 시험 결과'), mpEl('div', 'mp-score' + (pct >= MP_OK ? ' ok' : ''), pct + '점'), mpEl('p', 'mp-note', z.qs.length + '문제 중 ' + tot + '개 맞음' + (z.diag ? ' · 주제별 점수를 보고 약한 곳부터 공부하세요' : pct >= MP_OK ? ' · 통과! 다음 주제가 열렸어요 🎉' : ' · ' + MP_OK + '점 이상이어야 통과예요')));
   z.res.slice().sort((a, b) => a.sc - b.sc).forEach(r => { const row = mpEl('div', 'mp-res'); row.append(mpEl('span', '', r.pn), mpEl('b', r.sc >= MP_OK ? 'ok' : 'bad', r.sc + '점 (' + r.ok + '/' + r.n + ')')); body.append(row); });
   if (tot < z.qs.length) body.append(mpEl('p', 'mp-note', '틀린 ' + (z.qs.length - tot) + '문제는 기록에 📝로 넣었어요. 「오늘의 기억」 복습에 나와요.'));
   { const bad = z.res.filter(r => r.sc < MP_OK).sort((a, b) => a.sc - b.sc)[0]; if (bad) body.append(mpBtn('btn primary mp-wide', '📖 ' + bad.pn + ' · 재밌는 이야기로 배우기', () => { const tn = z.tn; mpQz = null; mpMode = 'theme'; mpStory(tn, bad.pn); })); }
   if (z.kind === 'rand') body.append(mpBtn('btn mp-wide', '➕ 5문제 더 풀기' + (mpRandQ().length ? ' (준비됨)' : ''), () => { mpQz = null; mpMode = 'theme'; mpRand(''); }));
   body.append(mpBtn('btn mp-wide', '확인', () => { const tn = z.tn, back = z.kind === 'rand'; mpQz = null; mpMode = 'theme'; mpCur = tn; if (back) mpClose(); else mpPaint(); })); return;
  }
  const q = z.qs[z.i]; body.append(mpEl('small', 'mp-pos', (z.kind === 'rand' ? '⏰ ' + z.tn + ' › ' + q.pn : z.diag ? '🩺 진단 · ' + q.pn : '📝 ' + q.pn) + ' · ' + (z.i + 1) + ' / ' + z.qs.length));
  if (!mpCalc) mpCalc = calcPanel({onToggle: on => { $('mpBody').classList.toggle('calc-on', on); if (on) try { $('mpBackdrop').querySelector('.modal').scrollTop = 0; } catch(e) {} }});   /* 계산기는 문제 바로 아래 · 켜면 보기를 작게 접어 한 화면에(사용자 요청) */
  if (!mpNote) mpNote = notePanel({toCalc: t => mpCalc.setExpr(t)});
  { const row = mpEl('div', 'mp-calcrow'); row.append(body.lastChild, mpNote.btn, mpCalc.btn); body.append(row); }
  const qw = mpEl('div', 'mp-qw'), qe = mpEl('div', 'mp-qq', q.q); qw.append(qe); body.append(qw); if (!q.im && /^📜/.test(q.q)){ const r0 = recs.find(r => r.im && r.q && r.q.replace(/^📝\s*/, '') === q.q); if (r0) q.im = r0.im; }   /* 미리 받아 둔 문제엔 그림 표시가 없을 수 있음 */
  if (q.im) qw.append(imgEl(q.im));   /* v3.249: 그림 기출(틀렸던 문제)은 원문 그림을 함께 */
  body.append(mpNote.panel, mpCalc.panel);
  const cw = mpEl('div', 'mp-chs' + (q.c.every(c => String(c).replace(/\\[a-zA-Z]+|[${}\\]/g, '').length <= 14) ? ' short' : '')); body.append(cw);
  q.c.forEach((c, i) => { const b = mpBtn('mp-ch', (i + 1) + '. ' + c, () => { if (z.pick) return; z.pick = i + 1; z.right[z.i] = z.pick === q.a; mpPaint(); }); if (z.pick){ b.disabled = true; if (i + 1 === q.a) b.classList.add('ok'); else if (i + 1 === z.pick) b.classList.add('bad'); } cw.append(b); });
  { const b = mpBtn('mp-ch mp-idk', '🤷 모르겠음', () => { if (z.pick) return; z.pick = -1; z.right[z.i] = false; mpPaint(); }); if (z.pick){ b.disabled = true; if (z.pick === -1) b.classList.add('bad'); } cw.append(b); }   /* v3.294: 찍지 않게 「모르겠음」 (틀린 것으로 쳐서 📝 기록·복습에 남음) */
  if (z.pick){
   const ex = mpEl('div', 'mp-exp', (z.right[z.i] ? '⭕ 맞았어요' : (z.pick === -1 ? '🤷 모르겠음 · 정답은 ' : '❌ 틀렸어요 · 정답 ') + q.a + '번' + (z.pick === -1 ? '이에요 · 약한 곳으로 기억해 둘게요' : '')) + (q.e ? '\n' + q.e : '')); body.append(ex);
   if (bkxNeed(q.e) && !q.im){ const ai = mpEl('div', 'mp-exp mp-ai', q.ex || '🤖 풀이를 만드는 중이에요… 10초쯤'); body.append(ai);
    if (!q.ex) bkExplain(q).then(t => { q.ex = t; if (z.qs[z.i] === q && ai.isConnected) ai.textContent = t; }, e => { if (ai.isConnected){ ai.textContent = '풀이를 못 만들었어요 · '; ai.append(mpBtn('btn', '다시 시도', () => mpPaint())); } }); }
   body.append(mpBtn('btn primary mp-wide', z.i + 1 < z.qs.length ? '다음 문제' : '결과 보기', () => { if (z.i + 1 < z.qs.length){ z.i++; z.pick = 0; } else mpFinish(); mpPaint(); try { $('mpBackdrop').querySelector('.modal').scrollTop = 0; } catch(e) {} }));
  }
  body.append(mpBtn('btn mp-wide', '⚠ 이 문제가 이상해요 · 빼기', () => { if (!confirm('이 문제는 이상해서 빼고 넘어갈까요?\n점수에 들어가지 않고 틀린 문제로도 저장하지 않아요.' + (q.bid ? '\n이 기출은 다음부터 나오지 않아요.' : ''))) return;   /* v3.248 */
   qReport(q, 'mp'); z.qs.splice(z.i, 1); z.right.splice(z.i, 1); z.pick = 0;
   if (!z.qs.length){ mpQz = null; mpMode = 'theme'; toast('문제를 뺐어요'); mpPaint(); return; } if (z.i >= z.qs.length) mpFinish(); mpPaint(); }));
  try { renderMath(body); } catch(e) {}
  if (z.pick && body.classList.contains('calc-on')) try { const nb = [...body.querySelectorAll('.mp-wide')][0]; if (nb) nb.scrollIntoView({block: 'nearest'}); } catch(e) {}   /* 계산기를 켠 채 답을 고르면 풀이와 「다음 문제」가 보이게 */
 }
 function mpPaint(){
  const body = $('mpBody'); body.innerHTML = '';
  if (mpMode === 'test' && mpQz){ mpPaintTest(body); return; }
  if (mpMode === 'vid' && mpVid){ mpPaintVid(body); return; }
  if (mpMode === 'story' && mpTxt){ const x = mpTxt; body.append(mpEl('small', 'mp-pos', '📖 ' + x.tn + ' › ' + x.pn)); const d = mpEl('div', 'mp-story'); try { renderMd(d, x.text); } catch(e) { d.textContent = x.text; } body.append(d, mpEl('p', 'mp-note', '이 이야기는 기록에 📖로 넣어 뒀어요. 복습에도 나와요.')); if (x.src) body.append(mpBtn('btn mp-wide', '📄 내가 적어 둔 기록 보기', () => mpShowRec(x.src))); { const canT = x.tn && x.pn && mpTheme(x.tn).topics.some(t => t.name === x.pn), les = mpLesFor(x); if (canT || les){   /* v3.294: 읽고 나서 바로 공부로 */
    const box = mpEl('div', 'mp-go'); box.append(mpEl('b', '', '읽었으면 바로 확인해 볼까요?')); const row = mpEl('div', 'mp-go-row');
    if (canT) row.append(mpBtn('btn primary', '🎯 5문제 풀기', () => { mpTxt = null; mpMode = 'theme'; mpTest(x.tn, [x.pn], false); }));
    if (les) row.append(mpBtn('btn', '📚 수업 보기', () => { mpClose(); stLesson(les); }));
    box.append(row, mpEl('small', '', '틀리면 내일 아침 브리핑과 다음 알림에 다시 나와요')); body.append(box); } } body.append(mpBtn('btn mp-wide', '닫기', mpClose)); return; }
  if (mpMode === 'today'){
   const list = mpAll(), due = mpDue(); body.append(mpEl('b', 'mp-title', due ? '⏰ 평가 시간이에요' : '오늘의 공부'), mpEl('p', 'mp-note', due ? due.n + ' 평가 · 무작위 5문제로 이해도를 봐요. 2~3분이면 돼요.' : '하루 두 번 평가와 복습으로 실력을 쌓아요.'));
   if (mpBusy === 'test') body.append(mpEl('div', 'rev-done', '🤖 문제를 만드는 중이에요… 10~30초쯤 걸려요'));
   if (due){ const b = mpBtn('btn primary mp-wide', '지금 5문제 풀기', () => mpRand(due.k)); b.disabled = !!mpBusy; body.append(b); }
   body.append(mpSlotBox(), mpMissionBox(list));
   body.append(mpBtn('btn mp-wide', due ? '나중에 하기' : '닫기', mpClose)); return;
  }
  const tn = mpCur; if (!tn) return; const m = mpTheme(tn), o = mpOf(tn);
  const hd = mpEl('div', 'mp-rh'); hd.append(mpEl('b', 'mp-title', tn), mpEl('span', 'mp-lv', mpLvTxt(m.lv)));
  const steps = mpEl('div', 'mp-steps'); MP_LV.forEach((l, i) => { if (i) steps.append(mpEl('i', '', '→')); steps.append(mpEl('span', i === m.lv ? 'on' : '', l[0] + ' ' + l[1])); });
  body.append(hd, steps, mpBar(m.prog));
  if (!m.topics.length){
   body.append(mpEl('div', 'rev-done', m.all ? '이 테마는 아직 주제가 없어요. 기록을 주제로 나누면 기초부터 가는 길이 생겨요.' : '아직 기록이 없어요. 이 테마에서 질문을 하나 해 보세요.'));
   body.append(mpBtn('btn primary', '📚 ' + tn + ' 열기', () => mpGo(tn))); return;
  }
  if (mpBusy === 'test' || mpBusy === 'story') body.append(mpEl('div', 'rev-done', mpBusy === 'story' ? '🤖 이야기를 쓰는 중이에요… 10~30초쯤 걸려요' : '🤖 시험 문제를 만드는 중이에요… 10~30초쯤 걸려요'));
  const cur = m.cur, tl = mpEl('div', 'mp-tl'); let locked = false;
  m.topics.forEach((t, i) => {
   const isCur = cur && t.name === cur.name, lock = locked; if (isCur) locked = true;
   const row = mpEl('div', 'mp-node' + (t.pass ? ' done' : isCur ? ' now' : ' later'));
   const dot = mpEl('span', 'mp-dot', t.pass ? '✓' : isCur ? '▶' : lock ? '🔒' : String(i + 1)), tx = mpEl('span', 'mp-tx');
   const stale = t.pass && t.test && t.test.d && t.test.d < revAddDays(-30);
   tx.append(mpEl('b', '', (i + 1) + '. ' + t.name + (isCur ? ' ← 지금 여기' : '')), mpEl('small', '', (t.recs.length ? '기록 ' + t.recs.length + '개 · 오래 기억 중 ' + t.strong + '개' : '아직 기록이 없어요') + ' · ' + (t.sc === null ? '평가 안 봄' : (t.test.kind === 'diag' ? '진단 ' : '시험 ') + t.sc + '점' + (t.pass ? ' 통과' : '')) + (stale ? ' · 한 달 지남, 다시 평가' : '')));
   if (lock) tx.append(mpEl('small', '', '앞 주제 시험을 통과하면 열려요'));
   else { const act = mpEl('span', 'mp-act'); act.append(mpBtn('chip', '📝 ' + (t.sc === null ? '시험 보기' : t.pass ? '다시 시험' : '재시험'), () => mpTest(tn, [t.name], false)), mpBtn('chip', '📚 공부하기', () => mpGo(tn, t.name))); act.querySelectorAll('button').forEach(b => { b.disabled = !!mpBusy; }); tx.append(act); }
   row.append(dot, tx); tl.append(row);
  });
  body.append(tl);
  { const row = mpEl('div', 'mp-two'), db = mpBtn('btn', mpBusy === 'test' ? '🤖 준비 중…' : '🩺 전체 진단 (약한 곳 찾기)', () => mpDiag(tn)); db.disabled = !!mpBusy; row.append(db);
   if (m.topics.length >= 2){ const b = mpBtn('btn', mpBusy === 'order' ? '🤖 세우는 중…' : o.order.length ? '🔄 순서 다시 세우기' : '🤖 기초부터 순서 세우기', () => mpOrder(tn)); b.disabled = !!mpBusy; row.append(b); }
   body.append(row); }
  const wk = mpWeak([m]);
  if (wk.length){ const wb = mpEl('div', 'mp-weak'); wb.append(mpEl('b', '', '📉 약한 곳')); wk.slice(0, 4).forEach(x => { wb.append(mpEl('div', 'mp-wt', x.pn + ' · ' + x.sc + '점')); x.miss.slice(0, 3).forEach(q => wb.append(mpEl('small', '', '✗ ' + q))); const sb = mpBtn('chip on', '📖 재밌게 배우기', () => mpStory(tn, x.pn)); sb.disabled = !!mpBusy; sb.style.marginTop = '6px'; wb.append(sb); }); try { renderMath(wb); } catch(e) {} body.append(wb); }
  const gt = (wk[0] && m.topics.find(t => t.name === wk[0].pn)) || cur || m.topics[m.topics.length - 1];
  if (gt){
   const gb = mpEl('div', 'mp-gap'), qs = Array.isArray(o.gaps[gt.name]) ? o.gaps[gt.name] : [];
   gb.append(mpEl('b', '', '🤖 빠진 기초 · ' + gt.name));
   if (qs.length){ gb.append(mpEl('small', '', '누르면 바로 질문하고 기록에 넣어요')); qs.forEach(q => gb.append(mpBtn('mp-q', '＋ ' + q, () => mpAddQ(tn, gt.name, q)))); }
   const fb = mpBtn('btn', mpBusy === 'gap' ? '🤖 찾는 중…' : qs.length ? '🔄 다른 질문 찾기' : '🔍 내 기록에 없는 기초 찾기', () => mpGaps(tn, gt.name)); fb.disabled = !!mpBusy; gb.append(fb);
   body.append(gb);
  }
  body.append(mpEl('p', 'mp-note', '주제는 시험 ' + MP_OK + '점 이상이면 통과해요. 단계는 시험 점수와 「오늘의 기억」 복습으로 오래 기억한 정도를 반반 봐요.'));
 }
 $('mpClose').onclick = mpClose; $('mpBackdrop').addEventListener('click', e => { if (e.target === $('mpBackdrop')) mpClose(); });
 /* 강제성·알림: 평가 시간(오전 6:30 · 오후 4:30)이 되면 소리·시스템 알림·창으로 알려 준다. 앱을 닫아 둔 사이 지났으면 다음에 열 때 바로 알려 준다 */
 /* v3.198: 웹 푸시 — 브라우저를 내려 두거나 꺼도 서버가 정해진 시각에 휴대폰 알림을 보낸다 (sw.js · worker/push.js) */
 const pushSet = v => { try { if (v) localStorage.setItem(PUSH_K, '1'); else localStorage.removeItem(PUSH_K); } catch(e) {} };
 const pushPost = (path, body) => fetch(path, {method: 'POST', body: JSON.stringify(body || {})}).then(r => r.json());
 const b64uBytes = t => { const b = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
 let pushBusy = false;
 async function pushEnable(){
  if (pushBusy) return; if (!pushOk()){ toast('이 브라우저에서는 앱을 닫은 동안의 알림을 쓸 수 없어요', 5000); return; }
  pushBusy = true; try {
   const perm = await Notification.requestPermission(); if (perm !== 'granted'){ toast('휴대폰이 알림을 막고 있어서 앱을 열어 둔 동안만 울려요 · 브라우저 설정 → 사이트 및 다운로드 → 알림에서 이 사이트를 허용해 주세요', 8000); return; }
   save(K.notif, true);
   const reg = await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready;
   const k = await fetch('/api/push/key').then(r => r.json()); if (!k || !k.key) throw new Error((k && k.err) || '서버 열쇠를 받지 못했어요');
   let sub = await reg.pushManager.getSubscription();
   if (sub){ const cur = sub.options && sub.options.applicationServerKey ? btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : ''; if (cur !== k.key){ try { await sub.unsubscribe(); } catch(e) {} sub = null; } }
   if (!sub) sub = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64uBytes(k.key)});
   const r = await pushPost('/api/push/sub', {endpoint: sub.endpoint}); if (!r || !r.ok) throw new Error((r && r.err) || '서버에 등록하지 못했어요');
   pushSet(true); try { pushQSync(); } catch(e) {} toast('🔔 알림을 켰어요 · 앱을 닫아도 일정과 공부 알림이 와요', 6000);
  } catch(e) { toast('앱을 닫은 동안의 알림은 켜지 못했어요 · ' + String((e && e.message) || e).slice(0, 100), 8000); }
  finally { pushBusy = false; paintAlarm(); if (lvVisible()) renderLv(); }
 }
 async function pushDisable(){
  try { const reg = await navigator.serviceWorker.getRegistration('/sw.js') || await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription(); if (sub){ try { await pushPost('/api/push/unsub', {endpoint: sub.endpoint}); } catch(e) {} await sub.unsubscribe(); } } catch(e) {}
  pushSet(false); if (lvVisible()) renderLv();
 }
 function pushTest(){ try { navigator.serviceWorker.getRegistration().then(r => r && r.update(), () => {}); } catch(e) {} toast('🤖 알림에 실을 이야기를 쓰는 중이에요… 10~30초 뒤에 와요', 8000); pushPost('/api/push/test').then(r => toast(r && r.sent ? '시험 알림을 보냈어요 (기기 ' + r.sent + '대)' + (r.storyErr ? ' · 이야기는 못 써서 문제로 보냈어요: ' + String(r.storyErr).slice(0, 60) : r.stock ? ' · 📈 ' + r.stock : r.stockErr ? ' · 주가는 빼고 썼어요(' + String(r.stockErr).slice(0, 40) + ')' : '') : '보내지 못했어요 · ' + ((r && (r.err || (r.errs || []).join(' / '))) || '등록된 기기가 없어요'), 7000)).catch(e => toast('보내지 못했어요 · ' + String(e && e.message || e).slice(0, 80), 6000)); }
 /* 켜 둔 기기는 앱을 열 때마다 구독이 살아 있는지 보고 서버에 다시 알려 둔다(주소가 바뀌었을 수 있음) */
 if (pushOk() && pushOn()) setTimeout(async () => { try { const reg = await navigator.serviceWorker.register('/sw.js'); try { reg.update(); } catch(e) {} const sub = await reg.pushManager.getSubscription(); if (!sub || Notification.permission !== 'granted'){ pushSet(false); paintAlarm(); return; } await pushPost('/api/push/sub', {endpoint: sub.endpoint}); } catch(e) {} }, 4000);
 /* v3.200: 알림에 실을 「약한 곳 문제」 목록을 서버에 올려 둔다 — 점수 낮은 주제의 틀린 문제(📝) 먼저, 그다음 그 주제의 다른 기록, 약한 곳이 아직 없으면 지금 배우는 주제 */
 /* v3.292 작은 비서: 일정·오늘 공부 요약을 서버에 올려 둔다 → 앱을 닫아 둬도 서버가 일정 직전 알림·06:30 아침 브리핑을 보낸다 (worker/push.js) */
 let pushSchSig = '', pushSchDay = '';
 function pushSchSync(){
  if (!ON_CF) return;
  const t0 = addDays(midnight(new Date()), -1), y = dkey(t0);
  const sch = schedules.filter(x => (x.repeat && x.repeat !== '없음') || x.date >= y).slice(0, 600).map(x => ({id: x.id, title: x.title, date: x.date, time: x.time || '', repeat: x.repeat || '없음', repeatDays: x.repeatDays || [], remind: x.remind || ''}));
  const dn = Object.keys(done).filter(k => done[k] && k.slice(-10) >= y);
  const brief = {les: [], due: 0, dd: ''};
  try { const l = stNextL(), t = (l ? l.t : sbNm(stBook().s) + ' 기출') + ' (책 따라)'; for (let i = 0; i < 7; i++) brief.les.push({d: stAdd(i), t}); brief.due = stDue().length; brief.dd = stToday(); } catch(e) {}
  try { brief.wk = recs.filter(r => r.wk && !r.wk.gr && (!r.wk.due || r.wk.due <= dkey(addDays(new Date(), 1)))).length; } catch(e) {}
  const body = {sch, done: dn, rem: defRem(), brief}, sig = JSON.stringify(body), today = dkey(new Date());
  if (sig === pushSchSig && pushSchDay === today) return; pushSchSig = sig; pushSchDay = today;
  pushPost('/api/push/sch', body).catch(() => { pushSchSig = ''; });
 }
 setTimeout(() => { try { pushSchSync(); } catch(e) {} }, 4000);
 let pushQSig = '';
 function pushQSync(){
  if (!pushOk() || !pushOn() || curStore !== 'rec') return;
  const list = mpAll(), weak = mpWeak(list), items = [], seen = new Set();
  const add = (r, pn) => { if (items.length >= 40 || seen.has(r.id) || !r.a || /^📖/.test(r.q)) return; seen.add(r.id); items.push({id: r.id, q: stripTags(String(r.q || '')).replace(/^📝\s*/, '').replace(/\$+/g, '').replace(/\s+/g, ' ').trim().slice(0, 200), pn, tn: (r.cat && r.cat.t) || '', a: String(r.a || '').replace(/\(🤖 AI 답변[^)]*\)/g, '').replace(/\s+/g, ' ').trim().slice(0, 500)}); };
  const of = (tn, pn) => recs.filter(r => r.cat && r.cat.t === tn && r.cat.p === pn && scRec(r));
  recs.filter(r => r.wk && !r.wk.gr && scRec(r)).sort((a, b) => (a.wk.due || '') < (b.wk.due || '') ? -1 : 1).slice(0, 15).forEach(r => { if (items.length >= 40 || seen.has(r.id)) return; seen.add(r.id); items.push({id: r.id, q: String(r.wk.q).replace(/\$+/g, '').slice(0, 200), pn: (r.cat && (r.cat.s || r.cat.p)) || '약점', tn: (r.cat && r.cat.t) || '', a: (String(r.wk.a || '') + ' · ' + String(r.a || '').replace(/\n*📌 약점 노트.*$/m, '')).replace(/\s+/g, ' ').slice(0, 500)}); });   /* v3.294: 약점 노트 먼저 */
  weak.forEach(w => shuf(of(w.tn, w.pn).filter(isWrongRec)).slice(0, 8).forEach(r => add(r, w.pn)));
  weak.forEach(w => shuf(of(w.tn, w.pn).filter(r => !isWrongRec(r))).slice(0, 5).forEach(r => add(r, w.pn)));
  if (items.length < 10) list.forEach(m => { if (m.cur) shuf(m.cur.recs).slice(0, 10).forEach(r => add(r, m.cur.name)); });
  const sig = 'v2|' + items.map(x => x.id).sort().join(','); if (sig === pushQSig) return; pushQSig = sig;
  pushPost('/api/push/q', {items}).catch(() => { pushQSig = ''; });
 }
 function mpShowRec(id){
  const r = realRecs().find(x => x.id === id); if (!r){ toast('그 기록을 이 기기에서 찾지 못했어요 · 동기화 뒤 다시 눌러 주세요', 5000); return; }
  if (mpShown()) mpClose(); if (memoMode()) setTab('gal');
  const cp = catPath(r.cat); $('barInput').value = ''; galPath = cp.length ? cp : [UNC]; galOpen.add(r.id); galEdit.add(r.id);
  if (tab !== 'gal') setTab('gal'); else renderGal();
 }
 /* v3.201: 알림의 「이야기」를 서버에서 받아 보여 주고, 그 주제의 기록(📖)으로 남긴다 */
 /* v3.294: 이야기·주제에 맞는 공부 탭 수업 (부제가 같으면 그것, 아니면 그 과목에서 아직 80점을 못 넘긴 첫 수업) */
 function mpLesFor(x){ try { const src = x.src && realRecs().find(r => r.id === x.src), s0 = src && src.cat ? src.cat.s : '', p0 = (src && src.cat && src.cat.p) || x.pn, L = stLs().filter(l => !l.tu && !l.mc && l.p);
  return (s0 && L.find(l => l.p === p0 && l.s === s0)) || L.find(l => l.s === x.pn) || L.find(l => l.p === p0 && !(stS.les[l.id] && stS.les[l.id].best >= 80)) || L.find(l => l.p === p0) || null; } catch(e) { return null; } }
 function mpShowStory(sid){
  fetch('/api/push/story?id=' + encodeURIComponent(sid)).then(r => r.json()).then(o => {
   const st = o && o.story; if (!st || !st.body){ toast((o && o.err) || '이야기를 받지 못했어요', 5000); return; }
   const src = realRecs().find(x => x.id === st.id), cat = src && src.cat && src.cat.t ? src.cat : (st.tn && st.pn ? canonCat(pathCat([st.tn, st.pn])) : null), tn = (cat && cat.t) || st.tn || '', pn = (cat && cat.p) || st.pn || '';
   const text = '## ' + st.title + '\n\n' + st.body;
   if (curStore === 'rec' && cat){ const qt = ('📖 ' + st.title).slice(0, 2000); if (!recs.some(x => x.q === qt)){ const now = new Date().toISOString(); recs.unshift({id: uid(), q: qt, a: st.body.slice(0, 8000), cat: {t: cat.t, p: cat.p || '', s: cat.s || '', d: '', e: '', f: '', g: ''}, eng: 'claude', created: now, updated: now, auto: false, keptId: ''}); saveRecs(); } }
   mpTxt = {tn, pn, text, src: st.id && src ? st.id : ''}; mpMode = 'story'; mpCur = tn; $('mpBackdrop').style.display = 'flex'; mpPaint(); try { $('mpBackdrop').querySelector('.modal').scrollTop = 0; } catch(e) {}
  }).catch(() => toast('이야기를 받지 못했어요 · 인터넷 연결을 확인해 주세요', 5000));
 }
 try { if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { const d = e.data; if (!d || !d.orb) return; if (d.s) mpShowStory(String(d.s)); else if (d.q) mpShowRec(String(d.q)); else if (d.lv) setTab('lv'); else if (d.sch){ if (mpShown()) mpClose(); setTab('sch'); } }); } catch(e) {}
 try { const sp = new URLSearchParams(location.search), q0 = sp.get('q'), lv0 = sp.get('lv'), s0 = sp.get('s'), sc0 = sp.get('sch'); if (q0 || lv0 || s0 || sc0){ setTimeout(() => { try { history.replaceState(history.state, '', location.pathname); } catch(e) {} if (s0) mpShowStory(s0); else if (q0) mpShowRec(q0); else if (sc0) setTab('sch'); else setTab('lv'); }, 1200); } } catch(e) {}
 setTimeout(() => { try { pushQSync(); } catch(e) {} }, 7000);
 function pushBox(){
  const push = pushOk() && pushOn(), on = alertsOn(), box = mpEl('div', 'mp-ml lv-push');
  box.append(mpEl('span', '', push ? '🔔 켜짐 · 앱을 닫아도 일정과 매시간 공부 이야기가 와요' : on ? '🔔 켜짐 · 앱을 열어 둔 동안만 울려요' : '🔕 꺼짐 · 일정 알림이 울리지 않아요'));
  const a = mpEl('span', 'mp-act'); if (!on) a.append(mpBtn('chip on', '알림 켜기', alertsEnable)); else { if (push) a.append(mpBtn('chip', '시험', pushTest)); else if (pushOk()) a.append(mpBtn('chip on', '앱을 닫아도 받기', alertsEnable)); a.append(mpBtn('chip', '끄기', alertsDisable)); } box.append(a); return box;
 }
 /* v3.197: 매시 정각(오전 7시~밤 11시)에 지금 할 일을 한 줄로 알려 준다 (앱이 열려 있을 때 · 화면 알림 + 시스템 알림) */
 function mpHourly(){
  const now = new Date(), h = now.getHours(); if (h < 7 || h > 23 || now.getMinutes() > 4 || memoMode() || !mpHas()) return;
  const d = mpDay(), key = revToday() + '|' + h; if (d.hr === key) return; d.hr = key; mpSave();
  const list = mpAll(), ms = mpMission(), due = mpDue(), w = mpWeak(list)[0], hh = (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + '시';
  const msg = due ? '평가 5문제를 풀 차례예요 (' + due.n + ')' : !ms.rev ? '복습이 ' + (ms.need - Math.min(ms.g, ms.need)) + '개 남았어요' : !ms.test ? '오늘 평가를 아직 안 봤어요' : w ? '약한 곳 「' + w.pn + '」을 이야기로 다시 배워 볼까요?' : '오늘 할 일을 다 했어요 · 🔥 ' + ms.streak + '일 연속';
  toast('🕐 ' + hh + ' · ' + msg, 8000); if (!pushOn()) fireNote('ORBITAL ' + hh, msg);
 }
 function mpTick(first){
  try { mpHourly(); } catch(e) {}
  try { if (!first) mpPrefetch(); else setTimeout(mpPrefetch, 1200); } catch(e) {}
  try { mpBadge(); const due = mpDue(); if (!due || !mpHas()) return; const d = mpDay(), key = revToday() + '|' + due.k, isNew = d.nf !== key;
   if (!isNew && !first) return; if (isNew){ d.nf = key; mpSave(); try { beep(); } catch(e) {} if (!pushOn()) fireNote('ORBITAL 평가 시간', due.n + ' · 무작위 5문제를 풀 차례예요'); }
   if (lvVisible()) renderLv();
   try { if (localStorage.getItem('orbital_test') === '1') return; } catch(e) {}   /* 자동 점검(tests/) 중에는 창을 띄우지 않음 */
   if (memoMode() || document.querySelector('.gov,.qzov') || [...document.querySelectorAll('.modal-backdrop')].some(x => x.style.display && x.style.display !== 'none')){ toast('⏰ 평가 시간이에요 · 레벨 탭에서 5문제를 풀어 주세요', 6000); return; }
   mpOpenToday();
  } catch(e) {}
 }
 /* v3.215: 글 없는 📝 기록(문제 글 없이 보기·정답만 남은 것) 지우기 — 사용자가 지워 달라고 함(2026-12-18). 다른 기기에서 되살아나도 열 때마다 다시 지운다. 기록(rec) 쪽에서만. */
 function mpDropEmptyWrong(){
  try { if (curStore !== 'rec' || memoMode()) return; const bad = recs.filter(r => isWrongRec(r) && /^\s*1\.\s/.test(String(r.a || '')) && /^정답\s*[:：]\s*\d번/m.test(String(r.a || '')) && !mpQOk(r.q.replace(/^📝\s*/, '')));
   if (!bad.length) return; const ids = new Set(bad.map(r => r.id)); recs = recs.filter(r => !ids.has(r.id)); saveRecs(); try { pruneRev(); } catch(e) {} memSig = null;
   toast('🧹 문제 글이 없는 📝 기록 ' + bad.length + '개를 지웠어요', 5000); try { if (tab === 'gal') renderGal(); else if (tab === 'mem') renderMem(); else if (lvVisible()) renderLv(); } catch(e) {}
  } catch(e) {}
 }
 setTimeout(mpDropEmptyWrong, 4000);
 setTimeout(() => mpTick(true), 2500); setInterval(() => mpTick(false), 30000);
 document.addEventListener('visibilitychange', () => { if (!document.hidden) mpTick(false); });


 /* ===== v3.226: 공부 탭 — 기본 과정(4주 전기기사 필기 · study.js) + 과외 과정(레벨·기록을 지켜보고 짬) =====
    기록 = 혼자 하는 공부, 레벨 = 지금 내 수준 파악, 공부 = 레벨과 기록을 보고 이끄는 과정(사용자 정의 2026-12-19).
    상태 orbital_study_v1 (동기화됨): les{id:{best,last,tries,at}}, q{'d1-0':{box,due,ok,n,wrong,at}}, done{세션키:1}, tutor{at,sum,ss[]}
    문제 간격: 맞히면 1·2·4·7·15·30일 뒤, 틀리거나 모르겠음이면 다음 날. 틀린 문제는 📝 기록으로도 남아 레벨·복습·푸시에서 다시 나온다. */
 const ST_TN = '전기기사', ST_IV = [1, 2, 4, 7, 15, 30], ST_M = '①②③④';
 const stEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
 let stS = load(K.study, {}); if (!isObj(stS)) stS = {};
 let stML = load(K.studyL, {}); if (!isObj(stML)) stML = {};   /* v3.244: AI가 만든 수업은 따로 저장(문제를 풀 때마다 큰 덩어리를 다시 올리지 않게) */
 if (isObj(stS.ml) && Object.keys(stS.ml).length){ Object.assign(stML, stS.ml); delete stS.ml; save(K.studyL, stML); save(K.study, stS); }
 /* ===== v3.329: 책을 따라가기 (사용자 12/28 「책과 오비탈의 진도를 맞춰야」「아직 복습을 안한 뒷 부분까지 나오니까 자꾸 막히게 되」) =====
    stS.bk {p, s, at} = 책에서 지금 보는 장(고르지 않았으면 study.js STUDY_BOOK) · stS.rvw {과목: {i, at}} = 책에서 지나온 과목의 복습이 어느 장까지 열렸는지
    문제는 scOk(과목, 장)이 참인 곳에서만 낸다: 지금 과목은 책 위치까지, 지나온 과목은 열린 장까지, 책에서 아직 안 간 과목은 안 냄(지우지 않고 쉬게 둠) */
 const SB_ORD = typeof STUDY_BOOK_ORDER !== 'undefined' ? STUDY_BOOK_ORDER : [];
 const SB_L = (() => { const c = typeof STUDY_COURSES !== 'undefined' && STUDY_COURSES.c26, a = [], seen = new Set(); if (c) c.days.forEach(d => { if (d[2] && !seen.has(d[1] + d[2])){ seen.add(d[1] + d[2]); a.push({p: d[1], s: d[2]}); } }); return SB_ORD.flatMap(p => a.filter(x => x.p === p)); })();
 const sbCh = p => SB_L.filter(x => x.p === p), sbNm = s => String(s || '').replace(/^(제\s*\d+\s*장|기준\s*·)\s*/, '');
 const stBook = () => isObj(stS.bk) && SB_L.some(x => x.p === stS.bk.p && x.s === stS.bk.s) ? stS.bk : Object.assign({at: 0}, typeof STUDY_BOOK !== 'undefined' ? STUDY_BOOK : SB_L[0] || {p: '', s: ''});
 const stBookSet = (p, s) => { stS.bk = {p, s, at: Date.now()}; stSave(); try { dqNextClear(); } catch(e) {} renderStudy(); try { pushQSync(); } catch(e) {} };
 const sbIdx = (p, s) => sbCh(p).findIndex(x => x.s === s);
 const sbTried = (p, s) => stLs().some(l => l.p === p && l.s === s && stS.les[l.id]);
 /* 지나온 과목: 앞 장부터 차례로 연다. 앱에서 이미 배운 장의 바로 다음 장이 첫 자리 */
 function sbFront(p){ const ch = sbCh(p), o = isObj(stS.rvw) && isObj(stS.rvw[p]) ? stS.rvw[p].i | 0 : 0; let m = -1; ch.forEach((x, i) => { if (sbTried(p, x.s)) m = i; }); return Math.max(o, m + 1); }
 const sbOpen = p => { const k = SB_ORD.indexOf(p); return k < 0 || k <= SB_ORD.indexOf(stBook().p); };
 /* v3.330: 지나온 과목에서 맨 먼저 볼 원리(study.js STUDY_FOCUS). 그 장은 미리 열고, 묻는 문제를 다 맞힐 때까지 복습·기출의 맨 앞에 세운다 */
 const stFq = typeof STUDY_FOCUS !== 'undefined' ? STUDY_FOCUS : null, fqAt = () => stRvAt('@' + stFq.id);
 const fqPast = () => !!stFq && SB_ORD.indexOf(stFq.p) >= 0 && SB_ORD.indexOf(stFq.p) < SB_ORD.indexOf(stBook().p);
 const fqLeft = () => fqPast() ? stFq.qs.map((_, i) => stFq.id + '-' + i).filter(id => !(stS.q[id] && stS.q[id].ok)) : [];
 function scOk(p, s){ try { const k = SB_ORD.indexOf(p); if (k < 0) return true; const b = stBook(), bk = SB_ORD.indexOf(b.p); if (k > bk) return false; if (k < bk && stFq && p === stFq.p && s === stFq.s) return true; const i = sbIdx(p, s);
   return k < bk ? (i < 0 ? sbFront(p) >= sbCh(p).length : i <= sbFront(p)) : i >= 0 && i <= sbIdx(b.p, b.s); } catch(e) { return true; } }
 const scRec = r => !r || !r.cat || r.cat.t !== ST_TN || scOk(r.cat.p, r.cat.s);
 const scSig = () => { try { const b = stBook(); return b.p + b.s; } catch(e) { return ''; } };
 /* 문제은행 문제의 과목과 장: 장이 안 적힌 문제는 글(문제·보기·풀이)로 짐작, 모르면 '' */
 const sbSubj = b => SB_ORD.includes(b.p) ? b.p : SB_ORD.find(p => nkey(b.sp) === nkey(p)) || '', chMemo = new Map();
 function chOf(b){ const p = sbSubj(b); if (!p) return ''; if (b.s) return b.s; if (b.id && chMemo.has(b.id)) return chMemo.get(b.id); let best = 0, out = '';
  try { const T = dnorm((b.im ? '' : b.q) + ' ' + (b.c || []).join(' ') + ' ' + (b.e || '')); sbCh(p).forEach(x => { const v = nameScore(x.s, T); if (v > best){ best = v; out = x.s; } }); } catch(e) {} if (b.id) chMemo.set(b.id, out); return out; }
 const scBank = b => { const p = sbSubj(b); return !!p && scOk(p, chOf(b)); };
 /* 최근에 낸 문제의 꼴(숫자를 뺀 글) — 숫자나 말만 바꾼 같은 유형을 거르고, AI에게도 알려 준다 */
 const ASK_K = 'orbital_asked_v1', askAll = () => { try { const a = JSON.parse(localStorage.getItem(ASK_K) || '[]'); return Array.isArray(a) ? a : []; } catch(e) { return []; } };
 const askSk = q => bigramsOf(String(q || '').replace(/\[[^\]]*\]/g, '').replace(/[\d.,]+/g, ''));
 const askLike = (q, list, cut) => { const a = askSk(q); return a.size > 5 && list.some(x => { const b = askSk(x.q || x); return b.size > 5 && simOf(a, b) >= (cut || .85) && Math.min(a.size, b.size) / Math.max(a.size, b.size) > .5; }); };
 const askAdd = qs => { try { const a = qs.map(q => ({q: String(q.q || '').replace(/\s+/g, ' ').slice(0, 90), p: q.pn || q.p || ''})).filter(x => x.q); localStorage.setItem(ASK_K, JSON.stringify(a.concat(askAll().filter(x => !a.some(y => y.q === x.q))).slice(0, 200))); } catch(e) {} };
 const ANG = ['원인 묻기: 왜 그렇게 되는지', '거꾸로 구하기: 결과를 주고 조건이나 값을 찾기', '조건 바꾸기: 하나가 바뀌면 처음과 나중이 어떻게 달라지는지', '틀린 풀이 찾기: 누군가의 풀이나 설명에서 잘못된 곳 고르기', '견주기: 비슷한 두 가지를 구별하거나 상황에 맞는 것 고르기'];
 const stFix = () => { ['les', 'q', 'done', 'bx', 'qp'].forEach(k => { if (!isObj(stS[k])) stS[k] = {}; }); if (!isObj(stS.tutor)) stS.tutor = null; };
 stFix();
 const stSave = () => { stFix(); save(K.study, stS); };
 const stLs = () => (typeof STUDY_LESSONS !== 'undefined' && Array.isArray(STUDY_LESSONS)) ? STUDY_LESSONS : [];
 const stPlan = () => (typeof STUDY_PLAN !== 'undefined' && Array.isArray(STUDY_PLAN)) ? STUDY_PLAN : [];
 const stRvL = id => { if (stFq && id === stFq.id) return Object.assign({rv: 1, o: stFq.p, sc: [], sum: []}, stFq); const m = /^rv(\d+)_(\d+)$/.exec(id), p = m && SB_ORD[+m[1]], x = p && sbCh(p)[+m[2]]; return x ? {id, rv: 1, p, s: x.s, t: sbNm(x.s), o: p, sc: [], sum: [], qs: []} : undefined; };   /* v3.329: 수업 없이 기출로만 도는 장 */
 const stById = id => stLs().find(l => l.id === id) || stRvL(String(id)) || (String(id).startsWith('lc-') ? stLec(id) : String(id).startsWith('tv') ? stTvList().find(l => l.id === id) : /^m\d+-\d+$/.test(id) ? stMcLesson(id) : undefined);
 const stYmd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
 const stToday = () => stYmd(new Date());
 const stAdd = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return stYmd(d); };
 const stStart = () => { const a = typeof STUDY_START !== 'undefined' ? STUDY_START : [2026, 11, 21]; return new Date(a[0], a[1], a[2]); };
 const stDayNo = () => { const t = new Date(); t.setHours(0, 0, 0, 0); return Math.floor((t - stStart()) / 864e5) + 1; };
 const stDate = n => { const d = stStart(); d.setDate(d.getDate() + n - 1); return (d.getMonth() + 1) + '/' + d.getDate(); };
 const stQ = id => { if (id.startsWith('bk:')) return stBk(id); const i = id.lastIndexOf('-'), l = stById(id.slice(0, i)); return l ? {l, i: +id.slice(i + 1), x: l.qs[+id.slice(i + 1)]} : null; };
 /* v3.238: 같은 문제만 나와 답을 외우게 되던 것(사용자 2026-12-20) — ① 계산 문제는 풀 때마다 숫자를 새로(study.js STUDY_GEN) ② 수업마다 그 단원 기출을 문제은행에서 새로 3개(최근에 안 본 것부터).
    기출 문제 id = 'bk:수업id:문제은행id' — 틀리면 수업 문제처럼 다음 날 「잊기 전에 다시 풀기」에 나옴 */
 function stBk(id){ const m = /^bk:([^:]+):(.+)$/.exec(id); if (!m) return null; const l = stById(m[1]), b = l && dqBank().find(x => x && x.id === m[2]); if (!b) return null; const a = (b.a | 0) - 1, e = String(b.e || '').trim();
  const blank = b.im && !b.c.some(c => String(c).trim());
  return {l, i: -1, bk: 1, x: {im: b.im ? b.id : '', q: b.im ? '그림의 문제를 풀어 보세요.' : b.q, c: blank ? ['①', '②', '③', '④'] : b.c.slice(0, 4), a, y: b.y || '', s: null, bid: b.id, ne: !e && !b.im, w: b.c.slice(0, 4).map((_, k) => k === a ? (e || '기출 정답이에요.') : '이 보기는 정답이 아니에요.' + (e ? '' : ' 정답 보기를 확인하세요.'))}}; }
 function stBkOkIm(b){ return stBkOk(b) || !!(b && b.im && dqUsable(b) && (b.a | 0) >= 1 && (b.a | 0) <= 4); }   /* v3.329: 그림으로 된 기출도 씀(전엔 글자 기출만 써서 같은 문제가 자주 나옴) */
 function stBkOk(b){ return b && !b.bad && !b.old && !b.im && Array.isArray(b.c) && b.c.length === 4 && b.c.every(c => String(c).trim()) && (b.a | 0) >= 1 && (b.a | 0) <= 4 && String(b.q || '').trim().length > 5; }
 function stBkPick(l, k){
  if (!l.p) return []; const bx = isObj(stS.bx) ? stS.bx : {};
  const pool = dqBank().filter(b => stBkOkIm(b) && sbSubj(b) === l.p && (!l.s || chOf(b) === l.s) && scOkOr(l, b)), out = [];
  stShuf(pool).sort((x, y) => (bx[x.id] || 0) - (bx[y.id] || 0)).forEach(b => { if (out.length < k && (b.im || !askLike(b.q, out.filter(x => !x.im)))) out.push(b); });
  return out.map(b => 'bk:' + l.id + ':' + b.id); }
 const scOkOr = (l, b) => !!l.s || scBank(b);   /* 장이 정해진 수업은 그 장에서, 과목 총정리는 지나온 범위에서 */
 /* 계산 문제는 숫자를 새로 만든 문제로 바꿔서 보여 줌(보기가 겹치면 원래 문제) */
 /* v3.329: 한 번 푼 문제를 다시 낼 때는 숫자만 바꾸지 않고 ① AI가 미리 만든 다른 각도의 문제 ② (맞혔던 문제면) 같은 장의 실제 기출 ③ 둘 다 없을 때만 숫자를 바꾼 문제.
    고른 것은 v(o 원래 · a 다른 각도 · b:은행id)로 남겨, 풀다 나갔다 와도 같은 문제가 나온다 */
 const ALT_K = 'orbital_study_alt_v1', altAll = () => { try { const o = JSON.parse(localStorage.getItem(ALT_K) || '{}'); return isObj(o) ? o : {}; } catch(e) { return {}; } };
 const altSave = o => { try { const ks = Object.keys(o).sort((x, y) => (o[y].at || 0) - (o[x].at || 0)); ks.slice(120).forEach(k => { delete o[k]; }); localStorage.setItem(ALT_K, JSON.stringify(o)); } catch(e) {} };
 function stMake(id, v){ const g = stQ(id); if (!g || !g.x || g.bk) return g; const r = stS.q[id], bx = isObj(stS.bx) ? stS.bx : (stS.bx = {});
  if ((!v || v === 'a') && r && r.n){ const all = altAll(), a = all[id]; if (a && a.x && (!a.u || a.u === stToday() || v)){ a.u = stToday(); altSave(all); return {l: g.l, i: g.i, alt: 1, v: 'a', x: Object.assign({s: g.x.s}, a.x)}; } }
  if (!v && r && r.n && r.ok && g.l.p && g.l.s && !g.l.tu) v = (stBkPick(g.l, 1)[0] || '').split(':')[2] ? 'b:' + stBkPick(g.l, 1)[0].split(':')[2] : '';
  if (v && v.startsWith('b:')){ const b = stBk('bk:' + g.l.id + ':' + v.slice(2)); if (b){ bx[v.slice(2)] = Date.now(); return {l: g.l, i: g.i, alt: 2, v, x: Object.assign({}, b.x, {s: g.x.s})}; } }
  const gen = typeof STUDY_GEN !== 'undefined' && STUDY_GEN[id]; if (!gen) return g;
  try { const w = gen(); if (w && w.q && Array.isArray(w.c) && w.c.length === 4 && new Set(w.c).size === 4 && Array.isArray(w.w) && w.w.length === 4) return {l: g.l, i: g.i, gen: 1, x: Object.assign({}, g.x, {q: w.q, c: w.c, w: w.w, a: 0})}; } catch(e) {}
  return g; }
 /* 곧 다시 나올 문제의 「다른 각도」를 뒤에서 미리 만들어 둔다(한 번에 5개, 실패하면 5분 쉼) */
 let altBusy = 0, altBad = 0;
 function stAltFill(){ try { if (altBusy || memoMode() || curStore !== 'rec' || document.hidden || Date.now() - altBad < 3e5 || localStorage.getItem('orbital_test') === '1') return; } catch(e) { return; }
  const all = altAll(), t = stToday(), soon = stAdd(1), ids = Object.keys(stS.q).filter(id => { const r = stS.q[id], a = all[id]; if (!r || !r.n || !r.due || r.due > soon || id.startsWith('bk:') || (a && (!a.u || a.u === t))) return false; const g = stQ(id); return g && g.x && scOk(g.l.p, g.l.s); }).sort((a, b) => (stS.q[a].ok ? 1 : 0) - (stS.q[b].ok ? 1 : 0)).slice(0, 5);
  if (!ids.length) return; altBusy = 1;
  stAi('전기기사 필기 학생이 이미 푼 문제들입니다. 문제마다 「같은 원리를 다른 각도로」 묻는 새 4지선다를 하나씩 만드세요. 숫자나 낱말만 바꾼 문제는 안 됩니다. 묻는 꼴이 달라야 합니다. 외워서 고르는 것이 아니라 원리로 따져서 풀게 하세요. 원래 문제의 범위를 넘는 새 내용은 넣지 마세요. 그림 없이 글만으로 풀 수 있어야 합니다.\n' + ST_QRULE + (typeof stDirHint === 'function' ? stDirHint(stQ(ids[0]).l.p) : '') + '답을 정하기 전에 끝까지 계산해 검산하세요. 법규 문제는 현행 KEC만 쓰세요.\n\n'
   + ids.map((id, i) => { const g = stQ(id), x = g.x, r = stS.q[id]; return '[' + i + '] (' + g.l.p + ' › ' + g.l.s + ') 새 각도: ' + ANG[(r.n + i) % 4] + '\n원래 문제: ' + x.q + '\n정답: ' + x.c[x.a] + (all[id] && all[id].x ? '\n지난번에 바꿔 낸 문제(이것과도 달라야 함): ' + all[id].x.q : '') + (!r.ok && r.pk >= 0 && x.c[r.pk] ? '\n학생이 고른 오답: ' + x.c[r.pk] : ''); }).join('\n')
   + '\n\nJSON만 답하세요: {"qs":[{"i":문제번호,"q":"새 문제","c":["보기4개"],"w":["보기마다 한 문장: 정답이면 풀이, 오답이면 그걸 고르는 까닭"],"a":정답번호0~3}]}', j => Array.isArray(j.qs) && j.qs.length)
  .then(j => { const o = []; j.qs.forEach(q => { const id = ids[q && q.i]; if (!id || /그림/.test(String(q.q)) || !stCleanQs([q], 1).length) return; const x0 = stQ(id); if (!x0 || !x0.x || askLike(q.q, [x0.x.q])) return; o.push({id, x: {q: String(q.q).slice(0, 600), c: q.c.map(String), a: q.a | 0, w: q.w.map(String)}}); });
   if (!o.length) throw new Error('쓸 문제가 없음');
   /* 정답을 알려 주지 않고 다시 풀게 해서, 답이 같은 문제만 쓴다(AI 계산 문제에 틀린 정답이 있었음) */
   return stAi('아래 4지선다 문제를 하나씩 차근차근 풀고 답만 고르세요. 정답이 보기에 없거나 둘 이상이면 a를 -1로 하세요.\n' + o.map((z, i) => '[' + i + '] ' + z.x.q + '\n' + z.x.c.map((c, k) => k + ') ' + c).join('\n')).join('\n') + '\nJSON만 답하세요: {"r":[{"i":문제번호,"s":"짧은 풀이","a":보기번호0~3}]}', j2 => Array.isArray(j2.r)).then(j2 => { const all2 = altAll(); let n = 0; o.forEach((z, i) => { if (j2.r.some(v => v && v.i === i && v.a === z.x.a)){ all2[z.id] = {at: Date.now(), x: z.x}; n++; } }); if (n) altSave(all2); else altBad = Date.now(); }); })
  .catch(() => { altBad = Date.now(); }).finally(() => { altBusy = 0; }); }
 setTimeout(stAltFill, 9000);
 function stMark(id, ok, k, alt){ const r = isObj(stS.q[id]) ? stS.q[id] : {box: 0, n: 0, wrong: 0}; r.n = (r.n | 0) + 1; r.at = Date.now(); r.ok = ok; delete r.pt; if (!ok && typeof k === 'number'){ if (alt && k >= 0){ delete r.pk; r.pt = String(alt.c[k]).slice(0, 120); } else r.pk = k; }   /* v3.240: 고른 보기(−1 = 모르겠음) → 과외에서 「무엇을 잘못 알았는지」 찾는 데 씀 */
  if (ok){ r.box = Math.min((r.box | 0) + 1, ST_IV.length - 1); r.due = stAdd(ST_IV[r.box]); } else { r.box = 0; r.wrong = (r.wrong | 0) + 1; r.due = stAdd(r.wrong >= 3 ? 3 : 1); } stS.q[id] = r; stSave(); }
 function stMem(l){ const t = stToday(); let s = 0, n = 0; l.qs.forEach((_, i) => { const r = stS.q[l.id + '-' + i]; if (!r) return; n++; s += r.ok ? (r.due > t ? 1 : .5) : 0; }); return n ? Math.round(s / l.qs.length * 100) : null; }
 function stDue(){ const t = stToday(); return Object.keys(stS.q).filter(id => { const r = stS.q[id]; if (!r || !r.due || r.due > t) return false; const g = stQ(id); return g && g.x && scOk(g.l.p, g.l.s); }).sort((a, b) => stS.q[a].due < stS.q[b].due ? -1 : 1); }
 function stOverall(){ const a = stLs().map(stMem).filter(v => v !== null); return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null; }
 function stBadge(){ const e = $('cntSt'); if (!e) return; const d = (isObj(stS.rd) && stS.rd.d === stToday() && stS.rd.n >= 2) ? 0 : stDueToday().length; e.textContent = d ? '🧠' + d : '📚'; $('tabSt').classList.toggle('due', d > 0); }
 /* 틀린 수업 문제 → 📝 기록(그 주제›부제)으로. 같은 문제가 이미 있으면 안 만듦 */
 function stSaveWrong(l, x, sid){
  if (curStore !== 'rec' || !l.p) return; const qt = ('📝 ' + (x.im ? '그림 기출 · ' + (x.y || x.im) : x.q)).slice(0, 2000); if (recs.some(r => r.q === qt || (sid && r.stq === sid))) return;
  const now = new Date().toISOString(), a = '📚 보기\n' + x.c.map((c, k) => (k + 1) + '. ' + c).join('\n') + '\n\n정답: ' + (x.a + 1) + '번 (' + x.c[x.a] + ')\n\n' + x.w[x.a] + '\n\n(📚 공부 탭 ' + stDl(l) + ' 수업 · ' + l.t + ')';
  recs.unshift({id: uid(), q: qt, a, cat: {t: ST_TN, p: l.p, s: l.s || ''}, eng: 'study', created: now, updated: now, auto: false, keptId: '', ...(sid ? {stq: sid} : {}), ...(x.im ? {im: x.im} : {})}); saveRecs();
 }

 /* ---- 관찰: 레벨 + 기록 + 공부 결과를 한 번에 요약 (AI 없이) ---- */
 function stObserve(){
  const o = {lines: [], weak: [], fresh: [], hot: [], wrongN: 0, low: [], often: []};
  let m = null; try { if (mpThemeAllNames().includes(ST_TN)) m = mpTheme(ST_TN); } catch(e) {}
  if (m && m.topics.length){
   o.lvName = MP_LV[m.lv][1]; o.prog = Math.round(m.prog * 100);
   o.weak = mpWeak([m]).slice(0, 4); o.fresh = m.topics.filter(t => t.sc === null).map(t => t.name);
   o.lines.push('레벨: ' + o.lvName + ' (' + o.prog + '%) · 주제 ' + m.topics.length + '개 중 ' + m.passed + '개 통과' + (o.fresh.length ? ' · 시험 안 본 주제 ' + o.fresh.length + '개' : ''));
   if (o.weak.length) o.lines.push('약한 주제: ' + o.weak.map(w => w.pn + ' ' + w.sc + '점').join(', '));
  } else o.lines.push('레벨: 아직 전기기사 시험 기록이 없어요');
  const wk = Date.now() - 7 * 864e5, cnt = new Map(); let n7 = 0;
  realRecs().forEach(r => { if (!r.cat || r.cat.t !== ST_TN) return; const t = Date.parse(r.created || ''); if (!(t > wk)) return; n7++; if (isWrongRec(r)) o.wrongN++; const k = (r.cat.p || '분류 안 됨') + (r.cat.s ? ' › ' + r.cat.s : ''); cnt.set(k, (cnt.get(k) || 0) + 1); });
  o.hot = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  o.lines.push('최근 7일 기록 ' + n7 + '개' + (o.wrongN ? ' (틀린 문제 📝 ' + o.wrongN + '개)' : '') + (o.hot.length ? ' · 많이 물은 곳: ' + o.hot.map(h => h[0] + ' ' + h[1] + '개').join(', ') : ''));
  o.low = stLs().filter(l => stS.les[l.id] && stS.les[l.id].best < 80); o.often = Object.keys(stS.q).filter(id => (stS.q[id].wrong | 0) >= 2 && stQ(id)).slice(0, 5);
  const ov = stOverall(); o.lines.push('공부 탭 기억: ' + (ov === null ? '아직 푼 수업이 없어요' : ov + '%') + (o.low.length ? ' · 80점 못 넘은 수업 ' + o.low.map(l => l.day + '일째').join(', ') : '') + (stDue().length ? ' · 잊을 때 된 문제 ' + stDue().length + '개' : ''));
  return o;
 }
 let stBusy = false;
 /* ---- v3.328: 하루 한 번 점검 (사용자 2026-12-28) ----
    ① 지난 점검 뒤 새로 틀린 문제(수업·기출·평가)와 강의에서 빗나간 예상을 모아 ② 어떤 원리를 모르는지 AI가 짚고 ③ 그 원리의 움직이는 강의(lec.js)를 고르고 ④ 다음 질문의 방향(ask)을 정한다.
    전에는 만들어 둔 영상을 다 보지 않으면 사흘을 기다렸고, 문제를 다 푼 순간에만 돌았고, 기출에서 틀린 것은 빠져 있었다.
    stS.tutor = {v:2, at, by, sum, n, ss:[{title, p, s, why, ask, lec, m?, ev:[문제 글], at0}]} · stS.chk = 마지막으로 살펴본 때 */
 const stLecDone = s => !!(s && s.lec && (stS.done['lc-' + s.lec] || 0) >= (s.at0 || 1)) || !!(s && !s.lec && stS.done['pr-' + s.title]);
 function stDirHint(p){ const tu = stS.tutor; if (!tu || tu.v !== 2 || !Array.isArray(tu.ss)) return ''; const a = tu.ss.filter(s => s.ask && (!p || s.p === p || String(s.p || '').includes(p) || (s.p && String(p).includes(s.p)))).slice(0, 3);
  return a.length ? '\n[오늘 점검에서 정한 질문 방향 — 이 원리를 확인하는 문제를 섞되, 숫자만 바꾼 같은 문제는 내지 마세요]\n' + a.map(s => '- ' + s.title + ': ' + s.ask).join('\n') + '\n' : ''; }
 function stFresh(since){ const ms = stMisses(), a = ms.st.filter(m => !m.ok && m.at > since).concat(ms.rec.filter(m => m.at > since).map(m => Object.assign({ev: 1}, m)));
  Object.keys(isObj(stS.pr) ? stS.pr : {}).forEach(k => { const x = stS.pr[k]; if (x && !x.ok && x.at > since) a.push({p: x.p, s: x.s, q: '(강의에서 예상) ' + x.q, pick: x.pick, ans: x.ans, wrong: 1, at: x.at}); });
  const inSc = m => { try { return !m.im && (typeof scOk !== 'function' || !m.p || !m.s || scOk(m.p, m.s)); } catch(e) { return true; } };   /* 책에서 아직 안 간 곳은 빼기 */
  return a.filter(inSc).sort((x, y) => (y.wrong || 1) - (x.wrong || 1) || y.at - x.at); }
 /* AI가 못 짚을 때: 틀린 문제의 글로 강의를 고름 */
 const ST_ASK = {serC: '채우기 전, 채우는 중, 다 찬 뒤를 비교하게 묻기', line: '부하를 켜기 전과 후의 전류와 전압을 비교하게 묻기', rl: '켠 순간과 충분히 지난 뒤의 값을 먼저 쓰게 묻기', eff: '부하가 변할 때 어느 손실이 변하는지 묻기', zeta: 'ζ 가 커지거나 작아지면 어떻게 되는지 묻기', coil: '감은 수나 전류를 바꾸면 무엇이 변하는지 묻기'};
 function stRuleSs(ms){ const by = new Map(); ms.forEach(m => { const l = typeof LEC !== 'undefined' ? LEC.match(m.q + ' ' + m.ans) : null, k = l ? l.id : 'x' + (m.p || '') + '›' + (m.s || ''); if (!l && !m.p) return; if (!by.has(k)) by.set(k, {l, a: []}); by.get(k).a.push(m); });
  return [...by.values()].sort((x, y) => (y.l ? 100 : 0) - (x.l ? 100 : 0) || y.a.length - x.a.length).slice(0, 3).map(({l, a}) => ({title: l ? l.about : (a[0].s || a[0].p), p: l ? l.p : a[0].p, s: l ? l.s : a[0].s, why: '최근 이 원리가 나오는 문제에서 ' + a.length + '번 막혔어요.', ask: l ? ST_ASK[l.id] : '왜 그런지 까닭을 묻기', lec: l ? l.id : '', ev: a.slice(0, 4).map(m => m.q.slice(0, 90))})); }
 function stLecAi(s){ if (typeof LEC === 'undefined') return Promise.resolve(null);
  const pr = '전기기사 필기 학생에게 원리 하나를 「움직이는 회로 그림」으로 강의합니다. 원리: 「' + s.title + '」 / 학생이 모르는 점: ' + s.why + '\n'
   + '그림의 움직임과 숫자는 앱이 회로를 직접 풀어 계산합니다. 당신은 회로의 연결과 값, 그리고 말만 정하세요. 틀린 문제의 해설이 아니라, 스위치를 켜기 전 → 켠 순간 → 중간 → 끝에 무엇이 어떻게 변하고 왜 그런지를 말하세요.\n'
   + '회로 net: {"n":{"마디":[x,y]},"e":[["마디1","마디2","종류","이름",값]]} · x는 0~4, y는 0(위)~2(아래), 마디마다 자리가 달라야 함 · 종류 V 전원(마디1이 +) R L C S 스위치(이름 "", 값 0, t=0 에 닫힘) W 전선(이름 "", 값 0) · 이름은 R1, C1, L1, E1 처럼 · 값은 기본 단위(V, Ω, H, F) 숫자. 스위치는 꼭 하나, 닫힌 고리가 되게.\n'
   + '보기: {"n":{"a":[0,0],"b":[2,0],"c":[4,0],"d":[4,2],"g":[0,2]},"e":[["a","g","V","E1",10],["a","b","S","",0],["b","c","R","R1",1000],["c","d","C","C1",0.00001],["d","g","W","",0]]}\n'
   + 'T: 거의 다 변할 때까지의 시간(초, 시정수의 5배쯤). plot: 그래프로 볼 것 2개, "I:R1"(전류) "V:C1"(전압) "Q:C1"(전하).\n'
   + '장면 sc 6~8개: at 은 "before" "start" "mid" "end" 순서로. 자막 s 는 쉬운 우리말 2문장. 전압·전류·전하의 숫자는 직접 쓰지 말고 {V:C1} {I:R1} {Q:C1} 자리만 쓰세요(앱이 그때의 값으로 채움). 둘째 장면은 ask 로 예상을 묻고, 보기 3개와 정답 번호를 주세요.\n'
   + '확인 문제 qs 2개. ' + ST_QRULE + 'JSON만: {"t":"강의 제목","T":초,"plot":["I:R1","V:C1"],"net":{…},"sc":[{"at":"before","t":"장면 제목","s":"자막"},{"at":"before","t":"먼저 예상해 보세요","s":"질문","ask":{"c":["보기3개"],"a":0}},…],"sum":["기억할 한 줄",…3],"qs":[{"q":"문제","c":["보기4개"],"a":0,"w":["보기마다 한 문장"]}]}';
  const ok = j => isObj(j.net) && LEC.fromAi('t', j); return stAi(pr, ok).then(j => { const m = {}; ['t', 'T', 'plot', 'net', 'sc', 'sum', 'qs'].forEach(k => { m[k] = j[k]; }); return JSON.stringify(m).length < 9000 ? m : null; }, () => null); }
 function stTutor(quiet){
  if (stBusy) return; if (memoMode()){ if (!quiet) toast('기록 화면에서 해 주세요'); return; }
  const o = stObserve(), tu0 = stS.tutor && stS.tutor.v === 2 ? stS.tutor : null, now = Date.now(), ms = stFresh(quiet && tu0 ? tu0.at : now - 14 * 864e5).slice(0, 16);
  stS.chk = now; if (!ms.length){ stSave(); renderStudy(); if (!quiet) toast('최근 2주 동안 새로 틀린 문제가 없어요'); return; }
  const lecs = typeof LEC !== 'undefined' ? LEC.all : [];
  const pr = '당신은 전기기사 필기 과외 선생님입니다. 학생은 외운 것은 금방 잊지만 추론은 좋아합니다. 회로를 앞에서 뒤로 차례로 흐르는 것으로 보거나, 「직렬이라 같다」를 켜기 전과 후에도 같다고 넓혀 쓰는 일이 있었습니다.\n\n[관찰]\n' + o.lines.map(x => '- ' + x).join('\n')
   + '\n\n[지난 점검 뒤 틀린 문제]\n' + ms.map((m, i) => (i + 1) + ') [' + (m.p || '?') + (m.s ? ' › ' + m.s : '') + '] ' + String(m.q).slice(0, 150) + (m.pick ? ' → 고른 답: ' + m.pick : '') + (m.ans ? ' / 정답: ' + m.ans : '') + (m.wrong > 1 ? ' / ' + m.wrong + '번 틀림' : '')).join('\n')
   + '\n\n[준비된 움직이는 강의]\n' + lecs.map(l => '- ' + l.id + ': ' + l.about).join('\n')
   + '\n\n할 일: 틀린 문제들 밑에 깔린, 학생이 이해하지 못한 원리를 1~3개 찾으세요. 외울 사실 하나를 몰라서 틀린 것과 문제 자체가 잘못된 것(정답이 틀림, 값이 빠짐)은 빼세요. 근거가 약하면 하나만 골라도 됩니다. 원리마다 그것을 확인할 다음 질문의 방향을 정하세요(숫자만 바꾸지 말고 묻는 각도를 바꾸기: 전과 후 비교, 까닭 묻기, 거꾸로 구하기, 조건 바꾸기).\n'
   + 'lec 에는 그 원리를 그대로 가르치는 강의의 id 만 넣고, 꼭 맞는 것이 없으면 빈칸으로 두세요. circuit 은 빈칸일 때, 스위치를 켜고 R·L·C 회로가 변하는 모습으로 가르칠 수 있는 원리면 true.\n'
   + 'JSON만: {"sum":"지금 막힌 원리를 쉬운 말로 한두 문장","ss":[{"title":"원리 이름(짧게)","p":"과목(위에 나온 이름 그대로)","s":"단원(위에 나온 이름 그대로)","why":"무엇을 어떻게 잘못 알고 있는지 한 문장","ask":"다음 질문의 방향 한 문장","lec":"강의 id 또는 빈칸","circuit":false,"ev":[근거 문제 번호]}]}';
  stBusy = true; renderStudy();
  const done = (by, sum, ss) => { ss.forEach(s => { s.at0 = now; });
   const old = tu0 ? tu0.ss.filter(s => !stLecDone(s) && !ss.some(x => (x.lec && x.lec === s.lec) || x.title === s.title)) : [];
   stS.tutor = {v: 2, at: now, by, sum: String(sum || '').slice(0, 300), n: ms.length, ss: ss.concat(old).slice(0, 4)}; stSave(); };
  stAi(pr, j => Array.isArray(j.ss)).then(j => {
   const ss = j.ss.filter(s => s && s.title && s.why).slice(0, 3).map(s => { const l = lecs.find(x => x.id === s.lec); return {title: String(s.title).slice(0, 60), p: String(s.p || (l ? l.p : '')).slice(0, 60), s: String(s.s || (l ? l.s : '')).slice(0, 60), why: String(s.why).slice(0, 200), ask: String(s.ask || '').slice(0, 120), lec: l ? l.id : '', cir: !l && s.circuit === true,
     ev: (Array.isArray(s.ev) ? s.ev : []).map(n => ms[n - 1]).filter(Boolean).slice(0, 4).map(m => String(m.q).slice(0, 90))}; }).filter(s => s.ev.length);
   if (!ss.length) throw new Error('원리를 못 짚음');
   return Promise.all(ss.map((s, i) => s.cir ? stLecAi(s).then(m => { if (m){ s.lec = 'ai' + now.toString(36) + i; s.m = m; } }) : null)).then(() => { ss.forEach(s => { delete s.cir; }); done(j._prov || 'ai', j.sum, ss); toast('🧭 오늘 점검을 마쳤어요 · 막힌 원리 ' + ss.length + '개'); });
  }).catch(() => { const ss = stRuleSs(ms); if (ss.length){ done('rule', '틀린 문제를 원리별로 모아 봤어요.', ss); if (!quiet) toast('AI가 늦어서 틀린 문제의 원리로 바로 골랐어요', 4500); } else stSave(); })
  .finally(() => { stBusy = false; renderStudy(); });
 }

 /* ---- v3.240: 과외 = 「이해 못 한 원리」를 찾아 그 원리만 짧은 영상(그림+음성 장면)으로 ----
    근거: 공부 탭에서 틀리거나 모르겠음을 고른 문제(고른 보기와 그 보기를 고르는 까닭) + 레벨 시험에서 틀린 📝 기록.
    비슷한 문제끼리 묶어 「무엇을 잘못 알고 있는지」 한 가지 원리로 짚고, 장면 3~5개 + 확인 문제 2개를 만든다.
    그림은 AI가 SVG를 직접 쓰지 않고 정해진 틀(fig)만 고름 → 안전하게 그림. */
 const stDl = l => l && l.rv ? '📖 ' + l.p : l && l.tu ? '🎬 보강' : l && l.mc ? l.cn + ' · ' + (l.wk ? l.wk + '주차 ' : '') + l.day + '일째' : (l ? '기초과정 · ' + (l.wk ? l.wk + '주차 ' : '') + l.day + '일째' : '');   /* v3.252: 어느 과정 몇 주차인지 늘 보이게 */
 const stWrapT = (t, n, max = 3) => { const w = String(t || '').split(/\s+/), o = []; let c = '';
  w.forEach(x => { if ((c + ' ' + x).trim().length > n && c){ o.push(c); c = x; } else c = (c + ' ' + x).trim(); }); if (c) o.push(c);
  return o.slice(0, max).map((x, i, a) => i === max - 1 && o.length > max ? x.slice(0, n - 1) + '…' : x); };
 /* v3.246: 회로 그림 — AI가 마디(격자 자리)와 소자만 알려 주면 앱이 그린다. {k:'ckt', n:{이름:[x,y]}, e:[[마디1,마디2,종류,값]]} */
 const ST_CKT_T = {R: 1, L: 1, C: 1, V: 1, I: 1, W: 1, S: 1, Z: 1};
 function stCktOk(f){ if (!isObj(f) || f.k !== 'ckt' || !isObj(f.n) || !Array.isArray(f.e)) return false; const ks = Object.keys(f.n);
  if (ks.length < 2 || ks.length > 14 || f.e.length < 2 || f.e.length > 18) return false;
  if (!ks.every(k => Array.isArray(f.n[k]) && f.n[k].length >= 2 && isFinite(+f.n[k][0]) && isFinite(+f.n[k][1]))) return false;
  const pos = new Set(ks.map(k => (+f.n[k][0]) + ',' + (+f.n[k][1]))); if (pos.size !== ks.length) return false;
  return f.e.every(e => Array.isArray(e) && e.length >= 3 && e[0] !== e[1] && f.n[e[0]] && f.n[e[1]] && ST_CKT_T[String(e[2]).toUpperCase()]); }
 function stCkt(f){ const H = STUDY_H; if (!stCktOk(f)) return '';
  const ks = Object.keys(f.n), xs = ks.map(k => +f.n[k][0]), ys = ks.map(k => +f.n[k][1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const P = {}, deg = {}; ks.forEach(k => { P[k] = [x1 > x0 ? 88 + (+f.n[k][0] - x0) / (x1 - x0) * 224 : 200, y1 > y0 ? 40 + (+f.n[k][1] - y0) / (y1 - y0) * 140 : 112]; deg[k] = 0; });
  const ln = (a, b, c, d) => '<line x1="' + a.toFixed(1) + '" y1="' + b.toFixed(1) + '" x2="' + c.toFixed(1) + '" y2="' + d.toFixed(1) + '" stroke="' + H.I + '" stroke-width="2.2" stroke-linecap="round"/>';
  let h = '';
  f.e.forEach(e => { const a = P[e[0]], b = P[e[1]], ty = String(e[2]).toUpperCase(), lb = String(e[3] == null ? '' : e[3]).slice(0, 14); deg[e[0]]++; deg[e[1]]++;
   const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
   if (ty === 'W' || len < 40){ h += ln(a[0], a[1], b[0], b[1]); return; }
   const hw = ty === 'C' ? 4 : ty === 'V' || ty === 'I' ? 15 : 22;
   h += ln(a[0], a[1], mx - ux * hw, my - uy * hw) + ln(mx + ux * hw, my + uy * hw, b[0], b[1]);
   let g = '';
   if (ty === 'R'){ let d = 'M-22,0'; for (let i = 0; i < 6; i++) d += ' L' + (-22 + 44 / 6 * (i + .5)).toFixed(1) + ',' + (i % 2 ? 7 : -7); g = '<path d="' + d + ' L22,0" fill="none" stroke="' + H.A + '" stroke-width="2.4" stroke-linejoin="round"/>'; }
   else if (ty === 'L'){ let d = 'M-22,0'; for (let i = 0; i < 4; i++) d += ' a5.5,7 0 0 1 11,0'; g = '<path d="' + d + '" fill="none" stroke="' + H.A + '" stroke-width="2.4"/>'; }
   else if (ty === 'C') g = '<path d="M-4,-13 V13 M4,-13 V13" stroke="' + H.A + '" stroke-width="3" fill="none"/>';
   else if (ty === 'Z') g = '<rect x="-22" y="-9" width="44" height="18" rx="3" fill="none" stroke="' + H.A + '" stroke-width="2.4"/>';
   else if (ty === 'S') g = '<circle cx="-12" cy="0" r="2.6" fill="' + H.I + '"/><circle cx="12" cy="0" r="2.6" fill="' + H.I + '"/><path d="M-22,0 H-12 M12,0 H22 M-12,0 L10,-12" stroke="' + H.I + '" stroke-width="2.2" fill="none"/>';
   else if (ty === 'I') g = '<circle r="15" fill="none" stroke="' + H.P + '" stroke-width="2.4"/><path d="M-8,0 H6 M2,-4 L8,0 L2,4" stroke="' + H.P + '" stroke-width="2.2" fill="none"/>';
   else g = '<circle r="15" fill="none" stroke="' + H.P + '" stroke-width="2.4"/>';
   h += '<g transform="translate(' + mx.toFixed(1) + ',' + my.toFixed(1) + ') rotate(' + (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1) + ')">' + g + '</g>';
   if (ty === 'V'){ const px = mx - ux * 7, py = my - uy * 7, qx = mx + ux * 7, qy = my + uy * 7;   /* 첫 마디 쪽이 + */
    h += '<path d="M' + (px - 4).toFixed(1) + ',' + py.toFixed(1) + ' h8 M' + px.toFixed(1) + ',' + (py - 4).toFixed(1) + ' v8 M' + (qx - 4).toFixed(1) + ',' + qy.toFixed(1) + ' h8" stroke="' + H.P + '" stroke-width="2" fill="none"/>'; }
   if (lb){ const vert = Math.abs(uy) > Math.abs(ux) * 1.2, off = ty === 'V' || ty === 'I' ? 21 : 15;
    h += vert ? H.txt(mx + (mx < 100 ? -off : off), my + 5, stEsc(lb), 14, H.I, 800, mx < 100 ? 'end' : 'start') : H.txt(mx, my - off, stEsc(lb), 14, H.I, 800); } });
  ks.forEach(k => { const p = P[k]; if (deg[k] >= 3 || !/^_/.test(k)) h += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.2" fill="' + H.I + '"/>';
   if (!/^_/.test(k) && k.length <= 3) h += H.txt(p[0] + (p[0] < 200 ? -7 : 7), p[1] + (p[1] < 112 ? -22 : 30), stEsc(k), 13, H.S, 800, 'middle'); });
  return h; }
 function stFig(f){ const H = typeof STUDY_H !== 'undefined' ? STUDY_H : null; if (!H || !isObj(f)) return '';
  const E = x => stEsc(String(x == null ? '' : x)), L = (a, n) => (Array.isArray(a) ? a : []).slice(0, n), fade = i => ' style="animation:stin .6s ease both;animation-delay:' + (i * .9).toFixed(1) + 's"';
  const k = f.k;
  if (k === 'ckt'){ const c = stCkt(f); if (c) return c; }
  if (k === 'vs'){ let h = '<line x1="200" y1="20" x2="200" y2="210" stroke="' + H.S + '" stroke-dasharray="4 4"/>' + H.txt(100, 32, '✗ 헷갈린 생각', 16, H.N, 900) + H.txt(300, 32, '✓ 맞는 원리', 16, H.G, 900);
   [[f.l, 100, H.I, 0], [f.r, 300, H.A, 1]].forEach(([arr, x, c, side]) => { let y = 66; L(arr, 3).forEach((t, i) => { const ls = stWrapT(t, 11, 3); h += '<g' + fade(i + side * 3) + '>' + ls.map((s, j) => H.txt(x, y + j * 19, E(s), 15, c, side ? 800 : 500)).join('') + '</g>'; y += ls.length * 19 + 14; }); });
   return h; }
  if (k === 'flow'){ const it = L(f.items, 4), n = Math.max(it.length, 1), gap = 22, w = (380 - gap * (n - 1)) / n; let h = '';
   it.forEach((t, i) => { const x = 10 + i * (w + gap), ls = stWrapT(t, Math.max(4, Math.floor(w / 15)), 3);
    h += '<g' + fade(i) + '><rect x="' + x.toFixed(1) + '" y="70" width="' + w.toFixed(1) + '" height="84" rx="10" fill="none" stroke="' + (i === n - 1 ? H.A : H.I) + '" stroke-width="2.5"/>' + ls.map((s, j) => H.txt(x + w / 2, 112 - (ls.length - 1) * 9 + j * 19, E(s), 15, i === n - 1 ? H.A : H.I, 800)).join('') + (i < n - 1 ? H.arrow(x + w + 2, 112, x + w + gap - 2, 112, H.S, 2) : '') + '</g>'; });
   return h + (f.note ? H.txt(200, 196, E(String(f.note).slice(0, 30)), 14, H.S, 500) : ''); }
  if (k === 'steps'){ return L(f.items, 4).map((t, i) => '<g' + fade(i) + '><circle cx="34" cy="' + (44 + i * 48) + '" r="14" fill="' + H.A + '"/>' + H.txt(34, 49 + i * 48, String(i + 1), 15, '#fff', 900) + stWrapT(t, 22, 2).map((s, j, a) => H.txt(60, 50 + i * 48 - (a.length - 1) * 9 + j * 18, E(s), 16, H.I, 700, 'start')).join('') + '</g>').join(''); }
  if (k === 'bars'){ const it = L(f.items, 5).map(x => [String((x || [])[0] || ''), Math.abs(+((x || [])[1]) || 0)]), mx = Math.max(...it.map(x => x[1]), 1e-9), gap = 190 / Math.max(it.length, 1);
   return it.map(([nm, v], i) => { const y = 24 + i * gap, w = Math.max(4, 250 * v / mx); return '<g' + fade(i) + '>' + H.txt(80, y + gap / 2 + 5, E(nm.slice(0, 8)), 15, H.I, 800, 'end') + '<rect x="90" y="' + (y + gap / 2 - 12).toFixed(1) + '" width="' + w.toFixed(1) + '" height="24" rx="5" fill="' + H.A + '" opacity=".85"/>' + H.txt(96 + w, y + gap / 2 + 5, E(String((f.items[i] || [])[1])), 14, H.S, 700, 'start') + '</g>'; }).join('')
    + (f.note ? H.txt(200, 216, E(String(f.note).slice(0, 30)), 13, H.S, 500) : ''); }
  /* eq (기본): 큰 식 + 풀어 쓴 줄 */
  const big = String(f.big || f.t || '').slice(0, 26), sub = L(f.sub, 3);
  return '<g' + fade(0) + '>' + H.txt(200, 86, E(big), big.length > 16 ? 22 : 28, H.A, 900) + '</g>' + sub.map((t, i) => '<g' + fade(i + 1) + '>' + H.txt(200, 132 + i * 28, E(String(t).slice(0, 28)), 16, i ? H.S : H.I, 700) + '</g>').join(''); }
 /* v3.328: 움직이는 원리 강의(lec.js) → 수업 창이 읽는 모양. id 'lc-serC'(미리 만든 것) · 'lc-ai…'(AI가 회로를 고르고 앱이 계산) */
 function stLec(id){ const k = String(id).slice(3); let l = typeof LEC !== 'undefined' ? LEC.by(k) : null, ai = null;
  if (!l && typeof LEC !== 'undefined'){ const s = stS.tutor && Array.isArray(stS.tutor.ss) ? stS.tutor.ss.find(x => x.lec === k) : null; if (s && isObj(s.m)){ ai = LEC.fromAi(k, s.m); if (ai) l = Object.assign(ai, {p: s.p, s: s.s || '', o: s.why, qs: stCleanQs(s.m.qs, 3)}); } }
  return l ? Object.assign({}, l, {id, tu: 1, lec: l, day: 0, wk: 0, g: null}) : undefined; }
 /* 틀린 흔적 모으기 */
 function stMisses(){
  const out = [];
  Object.keys(stS.q).forEach(id => { const r = stS.q[id]; if (!r || !(r.wrong > 0 || r.ok === false) || id.startsWith('tv')) return; const g = stQ(id); if (!g || !g.x) return; const x = g.x;
   out.push({id, lid: g.l.id, day: g.l.day, p: g.l.p || '', s: g.l.s || '', sc: x.s, im: x.im, q: x.q, ans: x.c[x.a], pick: r.pt ? r.pt : r.pk == null ? '' : r.pk < 0 ? '모르겠음' : x.c[r.pk], why: r.pk >= 0 && x.w && !g.bk ? x.w[r.pk] : '', wrong: r.wrong | 0, ok: !!r.ok, at: r.at || 0}); });
  out.sort((a, b) => (b.ok ? 0 : 1) - (a.ok ? 0 : 1) || b.wrong - a.wrong || b.at - a.at);
  const wk = Date.now() - 14 * 864e5, recW = [];
  try { realRecs().forEach(r => { if (!r.cat || r.cat.t !== ST_TN || !isWrongRec(r) || r.eng === 'study') return; const t = Date.parse(r.updated || r.created || ''); if (!(t > wk)) return;
   recW.push({at: t, p: r.cat.p || '', s: r.cat.s || '', q: r.q.slice(2, 180).trim(), ans: (String(r.a || '').match(/정답[^\n]*/) || [''])[0].slice(0, 80)}); }); } catch(e) {}
  return {st: out, rec: recW};
 }
 /* 과외 영상 → 수업 창이 읽는 모양으로 */
 function stTvList(){ const tu = stS.tutor; if (!tu || !Array.isArray(tu.ss)) return [];
  return tu.ss.map((s, i) => { const v = s.v; if (!isObj(v) || !Array.isArray(v.sc) || !v.sc.length) return null;
   const sc = v.sc.map(c => { if (c && c.ref){ const l0 = stLs().find(l => l.id === c.ref), o = l0 && l0.sc[c.i]; return o ? {t: '📺 ' + o.t, s: o.s, g: o.g} : null; }
    return c && c.t ? {t: String(c.t), s: String(c.s || ''), v: String(c.v || ''), g: () => stFig(c.fig)} : null; }).filter(Boolean);
   const qs = (Array.isArray(v.qs) ? v.qs : []).filter(q => q && q.q && Array.isArray(q.c) && q.c.length === 4 && q.a >= 0 && q.a < 4).map(q => ({q: String(q.q), a: q.a | 0, c: q.c.map(String), fig: q.fig, w: (Array.isArray(q.w) && q.w.length === 4 ? q.w : q.c.map(() => '')).map(String)}));
   return sc.length ? {id: 'tv' + tu.at.toString(36) + '_' + i, tu: 1, day: 0, wk: 0, p: s.p || '', s: s.s || '', t: s.title, o: s.why || '', sc, sum: (Array.isArray(v.sum) ? v.sum : []).map(String).slice(0, 4), qs} : null; }).filter(Boolean); }
 /* ---- v3.242: 마스터 과정(12주 마스터·6개월 마스터) ----
    stS.mc = {id:'c8'|'c12', start:'YYYY-MM-DD', at} (하나만 진행) · stS.ml = {수업id: {at, sc:[{t,s,fig}], sum, qs}} 처음 열 때 AI가 기사 기출 수준으로 만듦(동기화).
    수업 id 'm8-15'(과정-일). 7일째마다 주간 점검(그 주 수업 문제+그 장 기출), 'MOCK'은 실제 기출로 실전 모의고사. */
 const stCs = () => typeof STUDY_COURSES !== 'undefined' && isObj(STUDY_COURSES) ? STUDY_COURSES : {};
 /* v3.243: 과정마다 따로 시작(12주와 6개월을 같이 해도 됨) · stS.mcs = {c12: {start, at}, c26: {...}} (start 빈칸 = 그만둠) */
 const stMcOn = cid => { const m = isObj(stS.mcs) ? stS.mcs[cid] : null; return m && m.start && stCs()[cid] ? m : null; };
 function stMcDays(cid){ const c = stCs()[cid]; if (!c) return []; const out = [];
  c.w.forEach((wn, w) => { for (let j = 0; j < 7; j++){ const day = w * 7 + j + 1;
   if (j === 6){ out.push({day, w: w + 1, kind: 'chk', t: (w + 1) + '주차 점검'}); continue; }
   const d = c.days[w * 6 + j]; if (!d) continue; out.push({day, w: w + 1, kind: d[1] === 'MOCK' ? 'mock' : 'les', t: d[1] === 'MOCK' ? '실전 모의고사' : d[0], p: d[1] === 'MOCK' ? '' : d[1], s: d[2] || ''}); } });
  return out; }
 const stMcStart = cid => { const m = stMcOn(cid); if (!m) return null; const a = String(m.start).split('-').map(Number); return new Date(a[0], a[1] - 1, a[2]); };
 const stMcDayNo = cid => { const s = stMcStart(cid); if (!s) return 0; const t = new Date(); t.setHours(0, 0, 0, 0); return Math.floor((t - s) / 864e5) + 1; };
 const stMcDate = (cid, n) => { const d = stMcStart(cid); if (!d) return ''; d.setDate(d.getDate() + n - 1); return (d.getMonth() + 1) + '/' + d.getDate(); };
 const stMcId = (cid, day) => 'm' + cid.slice(1) + '-' + day;
 function stMcLesson(id){ const m = /^m(\d+)-(\d+)$/.exec(id); if (!m) return undefined; const cid = 'c' + m[1], c = stCs()[cid]; if (!c) return undefined;
  const d = stMcDays(cid).find(x => x.day === +m[2]); if (!d) return undefined; const g = stML[id] || null;
  const base = {id, mc: cid, cn: c.n, day: d.day, wk: d.w, kind: d.kind, p: d.p || '', s: d.s || '', t: d.t, o: (d.p ? d.p + (d.s ? ' › ' + d.s : ' · 과목 총정리') : c.n), sc: [], sum: [], qs: []};
  if (!g || !Array.isArray(g.sc)) return base;
  base.sc = g.sc.map(c => ({t: String(c.t), s: String(c.s || ''), v: String(c.v || ''), g: () => stFig(c.fig)})); base.sum = (g.sum || []).map(String);
  base.qs = (g.qs || []).filter(q => q && q.q && Array.isArray(q.c) && q.c.length === 4 && q.a >= 0 && q.a < 4).map(q => ({q: String(q.q), a: q.a | 0, c: q.c.map(String), s: q.s >= 0 && q.s < base.sc.length ? q.s | 0 : null, fig: q.fig, w: (Array.isArray(q.w) && q.w.length === 4 ? q.w : q.c.map(() => '')).map(String)}));
  return base; }
 const stMcHas = id => { const g = stML[id]; return !!(g && Array.isArray(g.sc) && g.sc.length); };
 const stMcBusy = new Set();
 /* v3.245: AI 답(JSON)을 튼튼하게 읽기 — 수식의 \ 때문에 깨지거나, 길어서 중간에 잘린 답도 살려 읽음.
    큰 수업을 한 번에 받으면 20초를 넘겨 짧게 답하는 예비 AI(2000토큰)가 대신 답하고 잘려서 「AI 답을 읽지 못했어요」가 났음 → 작은 조각으로 나눠 동시에 받음 */
 function stParse(text){ let t = String(text || '').replace(/```(?:json)?/gi, '');
  t = t.replace(/\\+times\b/g, '×').replace(/\\+cdot\b/g, '·').replace(/\\+div\b/g, '÷').replace(/\\+(theta|tau|text|frac|beta|rho|nabla|right|rightarrow|bar|vec|sqrt|pi|omega|epsilon|varepsilon|mu|phi|alpha|lambda|sigma|Omega|Delta)\b/g, '$1'); const a = t.indexOf('{'); if (a < 0) return null; const z = t.lastIndexOf('}');
  const full = z > a ? t.slice(a, z + 1) : '', fix = v => v.replace(/[\u0000-\u001f]+/g, ' ').replace(/,\s*([}\]])/g, '$1');
  for (const v0 of full ? [full, fix(full)] : []) for (const v of [v0, v0.replace(/\\(?!["\\\/bfnrtu])/g, '\\\\')]){ try { const r = JSON.parse(v); if (isObj(r)) return r; } catch(e) {} }
  /* 잘린 답: "키":[ {…}, {…}, {…잘림  → 온전한 {…}만 모음 */
  const out = {}; t = fix(t.slice(a)); const re = /"(\w+)"\s*:\s*\[/g; let m;
  while ((m = re.exec(t))){ const arr = []; let i = m.index + m[0].length, depth = 0, st = -1, str = false, esc = false;
   for (; i < t.length; i++){ const c = t[i]; if (str){ if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') str = false; continue; }
    if (c === '"'){ if (depth === 0 && st < 0){ const e = t.indexOf('"', i + 1); if (e < 0) break; try { arr.push(JSON.parse(t.slice(i, e + 1))); } catch(er) {} i = e; continue; } str = true; }
    else if (c === '{'){ if (depth === 0) st = i; depth++; } else if (c === '}'){ depth--; if (depth === 0 && st >= 0){ const s0 = t.slice(st, i + 1); for (const v of [s0, s0.replace(/\\(?!["\\\/bfnrtu])/g, '\\\\')]){ try { arr.push(JSON.parse(v)); break; } catch(er) {} } st = -1; } }
    else if (c === ']' && depth === 0) break; }
   if (arr.length && !out[m[1]]) out[m[1]] = arr; re.lastIndex = Math.max(re.lastIndex, i); }
  return Object.keys(out).length ? out : null; }
 const stAi = (pr, need) => { const once = () => aiRace(pr, 'claude', {thinking: 'low'}, false).then(r => { const j = stParse(r.answer); if (!j || (need && !need(j))) throw new Error('AI 답을 읽지 못했어요'); j._prov = r.prov; return j; }); return once().catch(() => once()); };
 const ST_FIGRULE = '그림 fig 는 다음 중 하나만: {"k":"eq","big":"큰 식(26자 안)","sub":["풀어 쓴 줄",…최대3]} | {"k":"vs","l":["헷갈리는 생각",…최대3],"r":["맞는 원리",…최대3]} | {"k":"flow","items":["단계",…2~4],"note":"짧은 메모"} | {"k":"steps","items":["순서",…최대4]} | {"k":"bars","items":[["이름",숫자],…최대5],"note":"짧은 메모"}'
  + ' | 회로 그림 {"k":"ckt","n":{"마디이름":[x,y],…},"e":[["마디1","마디2","종류","값"],…]} — 자리 x는 0~4, y는 0~2(아래로 갈수록 큼)의 격자, 마디마다 자리가 달라야 함. 종류: R 저항, L 코일, C 콘덴서, V 전압원(마디1 쪽이 +), I 전류원(마디1→마디2 방향), S 스위치, Z 임피던스, W 그냥 전선. 병렬 가지는 위 전선의 마디와 아래 전선의 마디를 따로 두고 세로로 이으세요. 이름을 "_1"처럼 밑줄로 시작하면 이름은 안 그립니다. 보기: 전원 10 V 에 2 Ω 직렬, 그 뒤 3 Ω 과 6 Ω 병렬 → {"k":"ckt","n":{"a":[0,0],"b":[2,0],"_1":[4,0],"_2":[0,2],"c":[2,2],"_3":[4,2]},"e":[["a","_2","V","10 V"],["a","b","R","2 Ω"],["b","c","R","3 Ω"],["b","_1","W",""],["_1","_3","R","6 Ω"],["_2","c","W",""],["c","_3","W",""]]}\n';
 const ST_QFIG = 'fig 를 넣지 않은 문제에는 「그림처럼」「그림과 같은」 같은 말을 쓰지 마세요. ' + '회로를 보고 푸는 문제(저항 연결, 브리지, 전원이 있는 회로, R·L·C 회로 등)는 문제마다 "fig" 에 회로 그림(ckt)을 꼭 넣고 문제 글은 「그림과 같은 회로에서」로 시작하세요. 그림의 연결과 값은 문제 글과 똑같아야 합니다. 「그림 없이 설명합니다」 같은 말은 쓰지 마세요. 회로가 필요 없는 문제는 fig 를 빼세요.\n';
 const ST_QRULE = '계산 문제는 풀이에 필요한 값(전압, 저항, 용량, 시간 등)을 모두 문제 글에 숫자와 단위로 쓰세요. 회로 그림에도 소자마다 값 라벨을 넣으세요. ' + '정답은 반드시 보기 안에 정확히 있어야 하고, 보기 4개는 서로 달라야 합니다. 오답 보기는 학생이 흔히 하는 실수에서 나오게. 수식은 LaTeX(\\\\ 기호) 없이 일반 글자로(예: V = I × R, √3, ε₀).\n';
 const stCleanSc = a => (Array.isArray(a) ? a : []).slice(0, 9).filter(c => c && c.t && c.s).map(c => ({t: String(c.t).slice(0, 40), s: String(c.s).slice(0, 400), v: String(c.v || '').slice(0, 600), fig: isObj(c.fig) && JSON.stringify(c.fig).length < 1800 && (c.fig.k !== 'ckt' || stCktOk(c.fig)) ? c.fig : {k: 'eq', big: String(c.t).slice(0, 26)}}));
 const stCleanQs = (a, n) => (Array.isArray(a) ? a : []).filter(q => q && q.q && Array.isArray(q.c) && q.c.length === 4 && new Set(q.c.map(String)).size === 4 && q.a >= 0 && q.a < 4 && Array.isArray(q.w) && q.w.length === 4
   && !/(선택지|보기)[에엔가는중]*\s*[^.。\n]{0,15}(없|존재하지)|가장\s*가까운/.test(String(q.w[q.a]))).slice(0, n)
   .filter(q => !stNoVals({q: q.q, c: (q.c || []).map(String), fig: q.fig}))
   .map(q => { const o = {q: String(q.q).slice(0, 400), c: q.c.map(x => String(x).slice(0, 80)), a: q.a | 0, w: q.w.map(x => String(x).slice(0, 300))}; if (stCktOk(q.fig) && JSON.stringify(q.fig).length < 1800) o.fig = q.fig; return o; });
 function stMcGen(cid, day){ const id = stMcId(cid, day), l = stMcLesson(id); if (!l || l.kind !== 'les') return Promise.reject(new Error('수업 날이 아니에요'));
  if (stMcHas(id)) return Promise.resolve(id); if (stMcBusy.has(id)) return Promise.reject(new Error('만드는 중이에요'));
  const c = stCs()[cid], ov = stOverall(), ms = stMisses().st.filter(m => m.p === l.p).slice(0, 4);
  const head = '당신은 전기기사 필기 전문 강사입니다. 「' + c.n + '」 과정 ' + day + '일째 수업을 만드세요.\n과목: ' + l.p + ' / 단원: ' + (l.s || '과목 전체(시험에 가장 많이 나오는 것 위주 총정리)') + ' / 주제: ' + l.t + '\n'
   + (c.lv ? '수준: ' + c.lv + '\n' : '') + '학생: 기초는 들었지만 외운 것은 금방 잊고(기억 ' + (ov === null ? '측정 전' : ov + '%') + '), 스스로 추론해 보는 것을 좋아합니다. 쉬운 말로 원리부터, 그러나 내용은 실제 전기기사 필기 기출 수준까지 깊게.\n'
   + (ms.length ? '최근 이 과목에서 틀린 것: ' + ms.map(m => m.q.slice(0, 50) + ' → ' + (m.pick || '?')).join(' / ') + '\n' : '');
  const pSc = head + '이번에는 [수업 장면]만 만드세요. 장면 6개: 원리(왜 그런지 먼저 묻고 답하기) → 공식이 나오는 까닭 → 자주 나오는 계산 → 헷갈리는 함정 → 기출 유형 정리 순서. 장면 자막(s)은 화면에 보일 짧은 글 2~3문장으로, 수식과 비율은 말로 풀지 말고 기호로 쓰세요(예: 변의 비 1 : √3 : 2, sin 30° = 1/2, τ = L/R, 10⁻³). 소리로 읽을 말(v)은 따로, 기호를 우리말로 읽어 쓰세요(예: 일 대 루트 삼 대 이, 사인 삼십 도는 이분의 일). 공식과 수치는 정확하게. 수식은 LaTeX 없이 일반 글자로. 회로를 다루는 장면은 fig 를 회로 그림(ckt)으로 그려 보여 주세요.\n' + ST_FIGRULE
   + 'JSON만 답하세요: {"sc":[{"t":"장면 제목","s":"화면 자막(수식은 기호)","v":"소리로 읽을 말","fig":{…}}],"sum":["시험 직전에 볼 한 줄",…5]}';
  const pQ = (kind) => head + '이번에는 [문제 4개]만 만드세요. ' + kind + ' 전기기사 필기 기출에 나올 수준과 형식. ' + ST_QRULE + ST_QFIG + ST_FIGRULE.slice(ST_FIGRULE.indexOf('회로 그림 {'))
   + 'JSON만 답하세요: {"qs":[{"q":"문제","fig":{회로 문제일 때만},"c":["보기4개"],"a":정답번호0~3,"w":["보기마다 한 문장: 오답이면 그걸 고르는 까닭, 정답이면 풀이"]}]}';
  stMcBusy.add(id); renderStudy();
  const soft = p => p.then(v => v, () => null);
  return Promise.all([stAi(pSc, j => Array.isArray(j.sc) && j.sc.length >= 3), soft(stAi(pQ('계산 문제 위주(숫자를 넣어 푸는 문제 3개 이상).'), j => Array.isArray(j.qs) && j.qs.length)), soft(stAi(pQ('개념·원리 추론·헷갈리는 함정 위주(외워서가 아니라 원리로 따져 푸는 문제).'), j => Array.isArray(j.qs) && j.qs.length))]).then(([a, b, c2]) => {
   const sc = stCleanSc(a.sc), seen = new Set(), qs = stCleanQs((b ? b.qs : []).concat(c2 ? c2.qs : []), 10).filter(q => { const k = q.q.replace(/\s+/g, ''); if (seen.has(k)) return false; seen.add(k); return true; });
   if (sc.length < 3) throw new Error('AI 답을 읽지 못했어요'); if (qs.length < 3) throw new Error('쓸 만한 문제가 적게 왔어요 · 다시 눌러 주세요');
   stML[id] = {at: Date.now(), fv: 1, sc, sum: (Array.isArray(a.sum) ? a.sum : []).slice(0, 6).map(x => String(x).slice(0, 100)), qs};
   const ks = Object.keys(stML).sort((x, y) => (stML[y].at || 0) - (stML[x].at || 0)); ks.slice(170).forEach(k => { delete stML[k]; }); save(K.studyL, stML);
   stSave(); return id;
  }).finally(() => { stMcBusy.delete(id); renderStudy(); });
 }
 /* v3.246: 그림 없이 만들어 둔 수업 — 문제 글을 보고 회로 그림만 덧붙임(문제·기록은 그대로) */
 const stFillBusy = new Set();
 const stQFigHtml = f => stCktOk(f) ? '<svg class="st-qfig" viewBox="0 0 400 225" role="img" aria-label="회로 그림">' + stCkt(f) + '</svg>' : '';
 function stFigFill(id){ const m = stML[id]; if (!m || m.fv || stFillBusy.has(id) || memoMode()) return;
  const need = m.qs.map((q, i) => [q, i]).filter(([q]) => !q.fig && /회로|브리지|직렬|병렬|전원|단자|마디|가지|스위치|R\s?\d|[LC]\s?=|Ω/.test(q.q));
  if (!need.length){ m.fv = 1; save(K.studyL, stML); return; }
  stFillBusy.add(id);
  stAi('전기기사 문제에 붙일 회로 그림을 만드세요. 아래 문제 가운데 회로를 보고 푸는 문제만 골라, 문제 글의 연결과 값 그대로 회로 그림을 주세요. 회로가 아닌 문제(용어, 단순 공식 계산)는 빼세요.\n'
   + ST_FIGRULE.slice(ST_FIGRULE.indexOf('회로 그림 {')) + '\n' + need.map(([q, i]) => '[' + i + '] ' + q.q).join('\n')
   + '\nJSON만 답하세요: {"figs":[{"i":문제번호,"fig":{"k":"ckt",…}}]}', j => Array.isArray(j.figs))
  .then(j => { const cur = stML[id]; if (!cur) return; j.figs.forEach(x => { const q = x && cur.qs[x.i]; if (q && !q.fig && stCktOk(x.fig) && JSON.stringify(x.fig).length < 1800){ q.fig = x.fig;
     const el = document.querySelector('#stQs .st-q[data-id="' + id + '-' + x.i + '"] > p'); if (el && !el.parentNode.querySelector('.st-qfig')) el.insertAdjacentHTML('afterend', stQFigHtml(q.fig)); } });
   cur.fv = 1; save(K.studyL, stML); }).catch(() => {}).finally(() => stFillBusy.delete(id)); }
 /* 수업 열기: 없으면 만들고 열기 + 다음 수업을 미리 만들어 둠(기다리지 않게) */
 function stMcOpen(cid, day){ if (!stMcOn(cid) && stCs()[cid]){ const t = new Date(); if (!isObj(stS.mcs)) stS.mcs = {}; stS.mcs[cid] = {start: t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(), at: Date.now()}; stSave(); toast(stCs()[cid].n + '을 시작했어요'); }
  const m = stMcOn(cid); if (!m) return; const id = stMcId(cid, day), d = stMcDays(cid).find(x => x.day === day); if (!d) return;
  if (d.kind === 'chk') return stMcCheck(cid, d.w); if (d.kind === 'mock') return stMcMock(cid, day);
  const go = () => { const l = stMcLesson(id); if (l && l.sc.length){ stLesson(l, true); stFigFill(id); } const nx = stMcDays(cid).find(x => x.day > day && x.kind === 'les'); if (nx && !stMcHas(stMcId(cid, nx.day))) stMcGen(cid, nx.day).catch(() => {}); };
  if (stMcHas(id)) return go();
  toast('🤖 ' + day + '일째 수업을 만드는 중… 20~40초', 3500);
  stMcGen(cid, day).then(() => { if (tab === 'st') go(); else toast('📚 ' + day + '일째 수업이 준비됐어요'); }).catch(e => toast('수업을 못 만들었어요 · ' + (e && e.message || ''), 4500)); }
 function stMcCheck(cid, w){ const m = {id: cid}; stStopV(); stV.l = null;
  const ls = stMcDays(m.id).filter(x => x.w === w && x.kind === 'les').map(x => stMcLesson(stMcId(m.id, x.day))).filter(l => l && l.qs.length);
  if (!ls.length){ toast('이번 주 수업을 먼저 열어 보세요', 3500); return; }
  const pool = stShuf(ls.flatMap(l => stShuf(l.qs.map((_, i) => l.id + '-' + i)).slice(0, 2))).concat(ls.flatMap(l => stBkPick(l, 1))).slice(0, 15), key = 'mw' + m.id + '-' + w;
  stOpenModal('<h2 class="st-lt">📝 ' + stCs()[m.id].n + ' ' + w + '주차 점검</h2><p class="st-lo">이번 주 수업 ' + ls.length + '개에서 섞은 문제 + 같은 단원 기출 · 목표 70점</p><div id="stQs"></div><div class="st-res" id="stRes"></div>');
  stQKey = key; stQuiz(pool, false, p => { const r = isObj(stS.les[key]) ? stS.les[key] : {best: 0, tries: 0}; r.last = p; r.best = Math.max(r.best | 0, p); r.tries = (r.tries | 0) + 1; r.at = Date.now(); stS.les[key] = r; stSave(); return '<b>' + p + '점</b>' + (p >= 70 ? '이번 주 통과!' : '70점 아래예요. 📺 버튼으로 약한 수업부터 다시 보세요.'); }); }
 /* 실전 모의고사: 실제 기출에서 과목마다 5문제(그림 없는 문제) */
 function stMcMock(cid, day){ const m = {id: cid}; stStopV(); stV.l = null; const id = stMcId(m.id, day), bx = isObj(stS.bx) ? stS.bx : {};
  const subj = [['전기자기학', /전기자기/], ['전력공학', /전력공학/], ['전기기기', /전기기기/], ['회로이론 및 제어공학', /회로|제어/], ['전기설비기술기준', /설비|기술기준|KEC/]];
  const pool = dqBank().filter(b => stBkOkIm(b) && scBank(b)), ids = [];
  subj.forEach(([, re]) => { stShuf(pool.filter(b => re.test(String(b.p || '') + ' ' + String(b.sp || '')))).sort((x, y) => (bx[x.id] || 0) - (bx[y.id] || 0)).slice(0, 5).forEach(b => ids.push('bk:' + id + ':' + b.id)); });
  let src = '실제 기출에서 과목마다 5문제 · 책에서 지나온 범위만';
  if (ids.length < 10){   /* v3.244: 이 기기에 기출이 없으면 멈추지 않고, 이 과정 수업 문제에서 과목마다 5문제로 대신 */
   ids.length = 0; const by = new Map(); stMcDays(cid).filter(x => x.kind === 'les' && scOk(x.p, x.s)).forEach(x => { const l = stMcLesson(stMcId(cid, x.day)); if (!l || !l.qs.length) return; if (!by.has(l.p)) by.set(l.p, []); l.qs.forEach((_, i) => by.get(l.p).push(l.id + '-' + i)); });
   by.forEach(a => stShuf(a).slice(0, 5).forEach(x => ids.push(x))); src = '이 기기에 실제 기출이 없어서 수업 문제에서 과목마다 5문제 (⚙ 설정 › 📥 실제 기출 가져오기를 하면 기출로 나와요)';
   if (ids.length < 5){ toast('모의고사로 낼 문제가 아직 없어요 · 수업을 먼저 들어 주세요', 4500); return; } }
  stOpenModal('<h2 class="st-lt">🏁 실전 모의고사 · ' + day + '일째</h2><p class="st-lo">' + src + ' · 과목 40점 아래면 과락, 평균 60점이면 합격선</p><div id="stQs"></div><div class="st-res" id="stRes"></div>');
  stQKey = id; stQuiz(ids, false, p => { const r = isObj(stS.les[id]) ? stS.les[id] : {best: 0, tries: 0}; r.last = p; r.best = Math.max(r.best | 0, p); r.tries = (r.tries | 0) + 1; r.at = Date.now(); stS.les[id] = r; stSave(); return '<b>' + p + '점</b>' + (p >= 60 ? '합격선을 넘었어요!' : '60점 아래예요. 틀린 문제는 📝 기록과 복습에 남아요.'); }); }
 /* ---- 공부 탭 화면 ---- */
 /* ---- v3.244: 오늘 이어서(한 줄 대기열) · 복습 밀림 막기 · 못 넘어도 다음으로 · 평가 → 보강 자동 ----
    대기열 순서: 복습(대표 문제) → 보강 영상 → 어제까지 못 넘은 수업 다시 → (오늘 수업을 하나 했으면 평가) → 새 수업 → 평가 */
 const ST_OK = 80, ST_REVN = 12;
 /* 복습: 틀린 문제 먼저, 그다음 수업마다 대표 2문제. 대표를 다 맞히면 그 수업의 나머지 밀린 문제는 묻지 않고 다음 간격으로 넘김 */
 function stDueToday(){ const all = stDue(), out = [], per = new Map(), lid = id => { const g = stQ(id); return g && g.l ? g.l.id : '?'; };
  all.filter(id => stS.q[id] && stS.q[id].ok === false).forEach(id => { if (out.length < ST_REVN){ out.push(id); per.set(lid(id), (per.get(lid(id)) || 0) + 1); } });
  all.forEach(id => { if (out.length >= ST_REVN || out.includes(id)) return; const k = lid(id); if ((per.get(k) || 0) >= 2) return; per.set(k, (per.get(k) || 0) + 1); out.push(id); });
  return out; }
 function stReviewSettle(ids){ const t = stToday(), by = new Map(); ids.forEach(id => { const g = stQ(id); if (!g || !g.l) return; if (!by.has(g.l.id)) by.set(g.l.id, []); by.get(g.l.id).push(id); });
  let moved = 0; by.forEach((reps, k) => { if (!reps.every(id => stS.q[id] && stS.q[id].ok)) return;
   Object.keys(stS.q).forEach((id, n) => { const r = stS.q[id]; if (!r || reps.includes(id) || !r.due || r.due > t || r.ok === false) return; const g = stQ(id); if (!g || !g.l || g.l.id !== k) return;
    r.box = Math.min((r.box | 0) + 1, ST_IV.length - 1); r.due = stAdd(ST_IV[r.box] + (n % 3)); moved++; }); });
  if (moved) stSave(); return moved; }
 const stDay0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
 function stActive(){ const out = stLs().map(l => ({l, key: l.id})); Object.keys(stCs()).forEach(cid => { if (!stMcOn(cid)) return; stMcDays(cid).forEach(x => { if (x.kind === 'les') out.push({cid, day: x.day, key: stMcId(cid, x.day), t: x.t}); }); }); return out; }
 /* v3.329: 책의 지금 장에서 아직 안 본 기초 수업. 책보다 앞서 나가지 않고, 책 위치를 다시 고르면 그 장의 수업이 다시 나온다 */
 function stNextL(){ const b = stBook(); return stLs().find(l => l.p === b.p && l.s === b.s && !(stS.les[l.id] && (stS.les[l.id].at || 0) >= (b.at || 0))) || null; }
 const stRvAt = k => isObj(stS.rvw) && isObj(stS.rvw[k]) ? stS.rvw[k].at || 0 : 0;
 const stRvIdx = p => { const n = sbCh(p).length, f = sbFront(p); return f < n ? f : (stS.rvw && stS.rvw[p] ? stS.rvw[p].n | 0 : 0) % n; };   /* 끝 장까지 열렸으면 처음부터 다시 돈다 */
 /* 한 장의 기출 묶음: 그 장 5문제 + 앞 장들에서 3문제. 지나온 과목은 60점이면 다음 장이 열린다. 기출이 모자라면 수업 문제, 그것도 없으면 그 장에서만 AI 문제 */
 function stRvDone(p, i, cur, sc){ if (!isObj(stS.rvw)) stS.rvw = {}; const k = cur ? '@' + p + sbCh(p)[i].s : p, o = isObj(stS.rvw[k]) ? stS.rvw[k] : {}, f = cur ? 0 : sbFront(p), up = !cur && sc >= 60;
  stS.rvw[k] = {i: up && i === f ? f + 1 : Math.max(o.i | 0, cur ? 0 : f), n: (o.n | 0) + 1, at: Date.now(), sc}; stSave(); return up && i === f && sbCh(p)[i + 1] ? ' 다음 복습에 「' + sbNm(sbCh(p)[i + 1].s) + '」까지 열려요.' : !cur && !up ? ' 이 장을 한 번 더 하고 다음 장으로 가요.' : ''; }
 let stRvPend = null;
 function stRvOpen(p, i, cur){ const x = sbCh(p)[i]; if (!x) return; const mk = n => stById('rv' + SB_ORD.indexOf(p) + '_' + n); let ids = stBkPick(mk(i), 5);
  const own = stLs().filter(l => l.p === p && l.s === x.s); if (ids.length < 5 && !cur) ids = ids.concat(stShuf(own.flatMap(l => l.qs.map((_, n) => l.id + '-' + n))).slice(0, 5 - ids.length));
  if (ids.length < 3){ stRvPend = {p, i, cur}; mpTest(ST_TN, [p, p, p, p, p], 'rand', '', [x.s]); return; }
  let back = []; for (let n = 0; n < i; n++) back = back.concat(stBkPick(mk(n), 2)); ids = ids.concat(stShuf(back).slice(0, 3));
  stStopV(); stV.l = null; stOpenModal('<h2 class="st-lt">📖 ' + stEsc(p + ' · ' + sbNm(x.s)) + '</h2><p class="st-lo">' + (cur ? '책에서 보는 장의 기출 ' : '복습·기출 ') + ids.length + '문제' + (cur ? '' : ' (이 장 위주, 앞 장 조금) · 60점이면 다음 장이 열려요') + '</p>' + (own.length ? '<button class="chip st-rvl" data-les="' + own[0].id + '">📺 먼저 수업으로 떠올리기</button>' : '') + '<div id="stQs"></div><div class="st-res" id="stRes"></div>');
  const lb = $('stM').querySelector('.st-rvl'); if (lb) lb.onclick = () => stLesson(stById(lb.dataset.les), true);
  stQKey = 'rv' + SB_ORD.indexOf(p) + '_' + i; stQuiz(ids, false, sc => '<b>' + sc + '점</b>' + (sc >= 60 ? '잘 기억하고 있어요.' : '틀린 문제는 내일 다시 나와요.') + stRvDone(p, i, cur, sc)); }
 function stFqOpen(){ let ids = fqLeft().slice(0, 5); ids = ids.concat(stBkPick(stRvL('rv' + SB_ORD.indexOf(stFq.p) + '_' + sbIdx(stFq.p, stFq.s)), Math.max(2, 5 - ids.length)));
  stStopV(); stV.l = null; stOpenModal('<h2 class="st-lt">📖 ' + stEsc(stFq.p + ' · ' + stFq.t) + '</h2><p class="st-lo">계산보다 뜻을 묻는 문제예요. 다 맞힐 때까지 전기자기학 복습의 맨 앞에 나와요.</p><div id="stQs"></div><div class="st-res" id="stRes"></div>');
  stQKey = stFq.id; stQuiz(ids, false, sc => { if (!isObj(stS.rvw)) stS.rvw = {}; const k = '@' + stFq.id, n = fqLeft().length; stS.rvw[k] = {i: 0, n: ((stS.rvw[k] || {}).n | 0) + 1, at: Date.now(), sc}; stSave();
   return '<b>' + sc + '점</b>' + (n ? '구분 문제가 ' + n + '개 남았어요. 다음 복습에 이어서 나와요.' : '전위와 전하를 잘 구분했어요. 다음 복습은 「' + stEsc(sbNm(sbCh(stFq.p)[stRvIdx(stFq.p)].s)) + '」이에요.'); }); }
 function stQueue(){ const q = [], t0 = stDay0();
  const due = stDueToday(), rd = isObj(stS.rd) && stS.rd.d === stToday() ? stS.rd.n | 0 : 0; if (due.length && rd < 2) q.push({k: 'rev', lb: '복습 ' + due.length + '문제', run: () => stReview()});   /* 복습은 하루 두 번(최대 24문제)까지만 줄에 세움 */
  /* v3.255: 보강 영상은 「오늘 이어서」 줄에 세우지 않음(사용자 요청) — 보충보강 칸에서 따로 연다 */
  const tu = null; if (tu && Array.isArray(tu.ss)){ const i = tu.ss.findIndex((s, i) => s.v && s.v.sc && !stS.done[tu.at + '-' + i]); if (i >= 0){ const id = 'tv' + tu.at.toString(36) + '_' + i; q.push({k: 'tv', lb: '보강 영상 · ' + tu.ss[i].title, run: () => { const l = stById(id); if (l) stLesson(l, true); }}); } }
  const bk = stBook(), nb = stNextL(), didToday = Object.keys(stS.les).some(k => (stS.les[k].at || 0) >= t0 && !/^(w|mw)/.test(k));
  const act = stActive().map(a => { const l = a.l || stMcLesson(a.key); return Object.assign(a, {p: l && l.p, s: l && l.s}); }), again = act.filter(a => { const r = stS.les[a.key]; return r && r.best < ST_OK && (r.at || 0) < t0 && scOk(a.p, a.s); }).sort((a, b) => ((b.p === bk.p) - (a.p === bk.p)) || (stS.les[a.key].at || 0) - (stS.les[b.key].at || 0))[0];
  if (again) q.push({k: 'again', ps: again.l || null, lb: '다시 풀기 · ' + (again.l ? stDl(again.l) + ' ' + again.l.t : again.t), run: () => again.l ? stLesson(again.l, true) : stMcOpen(again.cid, again.day)});
  /* v3.329: 책의 지금 장이 맨 앞(오늘 수업을 하나 했으면 복습 뒤). 지나온 과목은 수업 대신 「복습·기출」로 앞 장부터 하루 한 묶음씩 */
  const les = nb ? {k: 'les', ps: nb, lb: '수업 · ' + nb.t, run: () => stLesson(nb, true)} : stRvAt('@' + bk.p + bk.s) < t0 ? {k: 'cur', lb: '기출 · ' + sbNm(bk.s), run: () => stRvOpen(bk.p, sbIdx(bk.p, bk.s), true)} : null;
  if (les){ if (didToday) q.push(les); else q.unshift(les); }
  const fq = fqLeft().length > 0, fqd = fqPast() && fqAt() >= t0; if (fq && !fqd) q.push({k: 'rvw', lb: '복습·기출 ' + stFq.p + ' · ' + stFq.t, run: stFqOpen});
  SB_ORD.slice(0, Math.max(0, SB_ORD.indexOf(bk.p))).filter(p => stRvAt(p) < t0 && !(stFq && p === stFq.p && (fq || fqd))).sort((a, b) => stRvAt(a) - stRvAt(b)).forEach(p => { const i = stRvIdx(p); q.push({k: 'rvw', lb: '복습·기출 ' + p + ' · ' + sbNm(sbCh(p)[i].s), run: () => stRvOpen(p, i)}); });
  let ev = null; try { if (mpAll().some(m => m.topics.length) && !mpBusy){ const ms = mpMission(), d = mpDue(); if (!ms.test || d) ev = {k: 'ev', lb: '평가 5문제', run: () => { mpRand(d ? d.k : ''); }}; } } catch(e) {}
  const fl = stFocusL();
  /* v3.274: 사용자 요청 — 「오늘 이어서」는 기초과정만 쭉. 중급·고급은 사용자가 과정 줄에서 직접 연다 */
  if (false && fl && stS.les[fl.id]) stFocusLeft(fl).forEach(x => q.push({k: 'mc', ps: Object.assign({t: fl.t}, x), lb: stCs()[x.cid].n + ' · ' + x.w + '주차 ' + x.day + '일째 · ' + fl.t, run: () => stMcOpen(x.cid, x.day)}));
  if (false) Object.keys(stCs()).forEach(cid => { if (!stMcOn(cid)) return; const x = stMcDays(cid).find(x => !stS.les[x.kind === 'chk' ? 'mw' + cid + '-' + x.w : stMcId(cid, x.day)]); if (x) q.push({k: 'mc', ps: x.kind === 'les' ? x : null, lb: stCs()[cid].n + ' · ' + (x.w ? x.w + '주차 ' : '') + x.day + '일째 · ' + x.t, run: () => stMcOpen(cid, x.day)}); });
  if (ev) q.push(ev);
  return q; }
 /* v3.328: 하루 한 번, 앱을 열거나 문제를 다 풀었을 때 지난 점검 뒤에 틀린 것을 살핀다 (영상을 다 봤는지는 따지지 않음) */
 function stAutoTutor(){ try { if (stBusy || memoMode() || curStore !== 'rec') return; if ((stS.tutor && stS.tutor.v === 2 && stS.tutor.at >= stDay0()) || (stS.chk || 0) >= stDay0() && !stFresh(stS.tutor && stS.tutor.v === 2 ? stS.tutor.at : stS.chk).length) return; stTutor(true); } catch(e) {} }
 { const t = ms => setTimeout(() => { try { if (localStorage.getItem('orbital_test') === '1') return; } catch(e) {} if (!document.hidden) stAutoTutor(); }, ms); t(25000);   /* 다른 기기에서 이미 점검했을 수 있어 동기화를 먼저 기다림 */
  document.addEventListener('visibilitychange', () => { if (!document.hidden) t(12000); }); }
 /* v3.243: 공부 탭 = 기억 머리말 + 복습 + 과정(4주·12주·6개월, 접고 펼침) + 과외(펼침). 「오늘 1일째」 카드는 없앰(하루에 여러 날을 공부하기도 해서) */
 const ST_FOLD = 'orbital_study_fold_v1'; let stFold = (() => { try { return JSON.parse(localStorage.getItem(ST_FOLD) || '{}') || {}; } catch(e) { return {}; } })();
 const stFoldOpen = (k, def) => k in stFold ? !!stFold[k] : def;
 /* v3.253: 기초·중급·고급 — 같은 주제(과목 + 장)가 과정마다 몇 주차 몇 번째인지 */
 const ST_LVN = {c4: ['🌱', '기초과정', '4주']};
 const stLvOf = cid => ST_LVN[cid] || (stCs()[cid] ? [stCs()[cid].ic || '🏔', stCs()[cid].n, stCs()[cid].len || ''] : ['', cid, '']);
 const stChKey = (p, s) => p + '|' + ((String(s || '').match(/제\s*\d+\s*장/) || [String(s || '')])[0]).replace(/\s/g, '');
 function stPos(cid, p, s){ if (!p || !s) return null;
  const items = cid === 'c4' ? stLs().map(l => ({day: l.day, w: l.wk, p: l.p, s: l.s, at: 'data-open="' + l.id + '"', key: l.id}))
   : stMcDays(cid).filter(x => x.kind === 'les').map(x => ({day: x.day, w: x.w, p: x.p, s: x.s, at: 'data-mopen="' + cid + ':' + x.day + '"', key: stMcId(cid, x.day)}));
  let m = items.filter(x => x.p === p && x.s === s); if (!m.length) m = items.filter(x => x.p === p && x.s && stChKey(x.p, x.s) === stChKey(p, s)); if (!m.length) return null;
  const passed = x => stS.les[x.key] && stS.les[x.key].best >= ST_OK, x = m.find(y => !passed(y)) || m[0];
  return Object.assign({dw: (x.day - 1) % 7 + 1, n: m.length, ok: m.filter(passed).length}, x); }
 const stPosTxt = x => x.w + '주차, ' + x.dw + '/7';
 /* v3.256: 세 과정이 같은 주제를 따라가게 — 가장 최근에 푼 기초 수업의 짝(중급·고급)이 아직 남았으면 그 주제, 아니면 다음 기초 수업 */
 function stFocusL(){ const b = stBook(); return stLs().find(l => l.p === b.p && l.s === b.s) || {id: '', p: b.p, s: b.s, t: sbNm(b.s)}; }
 function stFocusLeft(l){ return Object.keys(stCs()).filter(cid => stMcOn(cid)).map(cid => { const x = stPosNew(cid, l.p, l.s); return x ? Object.assign({cid}, x) : null; }).filter(Boolean); }
 function stPosNew(cid, p, s){ const x = stPos(cid, p, s); if (!x) return null; if (!stS.les[x.key]) return x;
  const all = stMcDays(cid).filter(y => y.kind === 'les' && y.p === p && (y.s === s || stChKey(y.p, y.s) === stChKey(p, s))).find(y => !stS.les[stMcId(cid, y.day)]);
  return all ? Object.assign({}, x, {day: all.day, w: all.w, dw: (all.day - 1) % 7 + 1, at: 'data-mopen="' + cid + ':' + all.day + '"', key: stMcId(cid, all.day)}) : null; }
 const stFocus = q => { const f = stFocusL(); if (f) return {p: f.p, s: f.s, t: f.t}; const z = (q || stQueue()).find(z => z.ps && z.ps.p && z.ps.s); return z ? {p: z.ps.p, s: z.ps.s, t: z.ps.t} : null; };
 function stFoldHtml(k, def, head, sub, body){ return '<details class="st-sec st-fold" data-fold="' + k + '"' + (stFoldOpen(k, def) ? ' open' : '') + '><summary><span class="st-hd"><b>' + head + '</b><small>' + sub + '</small></span></summary>' + body + '</details>'; }
 let stFx = null;   /* 지금 공부하는 주제(오늘 이어서 줄에서) */
 const stPosHtml = x => '<span class="st-pos">' + stPosTxt(x) + (x.n > 1 ? ' <em>(' + x.ok + '/' + x.n + ' 통과)</em>' : '') + '</span><button class="chip st-pgo" ' + x.at + '>▶</button>';
 function st4Html(){
  const n = stDayNo(), plan = stPlan(), tn = Math.min(Math.max(n, 1), 28), passed = stLs().filter(l => stS.les[l.id] && stS.les[l.id].best >= 80).length;
  const nx = stNextL();
  let h = '<div class="st-prog"><i style="width:' + Math.round(passed / Math.max(stLs().length, 1) * 100) + '%"></i></div>'
   + (nx ? '<button class="btn primary st-wide" data-open="' + nx.id + '">▶ 책 따라 · ' + stEsc(nx.t) + '</button>' : '<p class="st-lo">책에서 보는 장의 수업을 봤어요. 책이 넘어가면 위에서 「다음 장」을 눌러 주세요.</p>');
  [[1, '수학 기초와 회로'], [2, '전기자기학 처음부터'], [3, '전기기기와 전력공학'], [4, 'KEC 암기와 실전']].forEach(([w, nm]) => {
   h += '<details class="st-wk"' + ((stFx && stPos('c4', stFx.p, stFx.s) ? stPos('c4', stFx.p, stFx.s).w : Math.ceil(tn / 7)) === w ? ' open' : '') + '><summary>' + w + '주차 · ' + nm + '</summary>';
   for (let d = (w - 1) * 7 + 1; d <= w * 7; d++) (stLs().some(x => x.day === d) ? stLs().filter(x => x.day === d) : [null]).forEach(l => { const p = l ? [d, l.t, l.p, l.s] : plan.find(x => x[0] === d), r = l && stS.les[l.id], wr = stS.les['w' + w], m = l ? stMem(l) : null;
    let chip = '<span class="st-c">' + (l ? '시작 전' : d % 7 === 0 ? (wr ? wr.last + '점' : '점검') : '준비 중') + '</span>';
    if (r) chip = r.best >= 80 ? (m !== null && m < 70 ? '<span class="st-c fade">잊는 중 ' + m + '%</span>' : '<span class="st-c pass">통과 ' + r.best + '</span>') : '<span class="st-c fail">다시 ' + r.last + '</span>';
    const attr = l ? ' data-open="' + l.id + '"' : (d % 7 === 0 && d < 22 && stLs().some(x => x.wk === w)) ? ' data-week="' + w + '"' : (p && p[2]) ? ' data-test="' + stEsc(p[2]) + '"' : '';
    h += '<button class="st-row' + (l && nx && l.id === nx.id ? ' now' : '') + (l || attr ? '' : ' soon') + '"' + attr + '><span class="st-d">' + d + '일</span><span class="st-t">' + stEsc(p ? p[1] : '') + (p && p[3] ? '<small>' + stEsc(p[2] + ' › ' + p[3]) + '</small>' : '') + (m !== null ? '<i class="st-m"><i style="width:' + m + '%"></i></i>' : '') + '</span>' + chip + '</button>'; });
   h += '</details>'; });
  const ps = stFx && stPos('c4', stFx.p, stFx.s);
  return stFoldHtml('c4', false, '🌱 기초과정 <i class="st-len">4주</i>', ps ? stPosHtml(ps) : '통과 ' + passed + '/' + stLs().length, h); }
 function stMcHtml(cid){
  const c = stCs()[cid], m = stMcOn(cid); if (!c) return '';
  const days = stMcDays(cid), tot = days.length, nles = days.filter(x => x.kind === 'les').length, nmock = days.filter(x => x.kind === 'mock').length;
  const ps = stFx && stPos(cid, stFx.p, stFx.s), hd = (c.ic || '🏔') + ' ' + stEsc(c.n) + (c.len ? ' <i class="st-len">' + c.len + '</i>' : '');
  if (!m) return stFoldHtml(cid, false, hd, ps ? stPosHtml(ps) : '시작 전 · ' + (tot / 7) + '주', '<p class="st-lo">' + stEsc(c.d) + ' · 수업 ' + nles + '개 · 주간 점검 ' + c.w.length + '번 · 모의고사 ' + nmock + '번. 수업은 처음 열 때 기사 기출 수준으로 만들어지고, 다음 수업은 미리 준비돼요.</p><button class="btn primary st-wide" data-mcstart="' + cid + '">오늘 시작</button>');
  const n = stMcDayNo(cid), tn = Math.min(Math.max(n, 1), tot), key = x => x.kind === 'chk' ? 'mw' + cid + '-' + x.w : stMcId(cid, x.day), pass = x => x.kind === 'les' ? 80 : x.kind === 'mock' ? 60 : 70;
  const ok = x => { const r = stS.les[key(x)]; return r && r.best >= pass(x); }, done = days.filter(ok).length; let nx = days.find(x => !stS.les[key(x)]);
  let h = '<div class="st-prog"><i style="width:' + Math.round(done / tot * 100) + '%"></i></div>';
  { let fp = null, ft = ''; [stFx].concat(stLs().filter(l => !stS.les[l.id])).some(f => { if (!f) return false; fp = stPosNew(cid, f.p, f.s); ft = f.t || ''; return !!fp; });   /* 지금 주제 → 남은 기초 수업 순서로, 이 과정에서 아직 안 푼 짝 */
   if (fp){ const d0 = days.find(y => y.day === fp.day); if (d0) nx = Object.assign({}, d0, {t: ft ? ft + ' · ' + d0.t : d0.t}); } }
  if (nx){ const busy = stMcBusy.has(stMcId(cid, nx.day)); h += '<button class="btn primary st-wide" data-mopen="' + cid + ':' + nx.day + '"' + (busy ? ' disabled' : '') + '>' + (busy ? '🤖 수업 만드는 중… 15~30초' : '▶ 이어서 · ' + nx.w + '주차 ' + nx.day + '일째 ' + stEsc(nx.t)) + '</button>'; }
  const ow = nx ? nx.w : Math.ceil(tn / 7);
  c.w.forEach((wn, wi) => { const w = wi + 1;
   h += '<details class="st-wk"' + (ow === w ? ' open' : '') + '><summary>' + w + '주차 · ' + stEsc(wn) + '</summary>';
   days.filter(x => x.w === w).forEach(x => { const id = stMcId(cid, x.day), r = stS.les[key(x)];
    const chip = r ? (r.best >= pass(x) ? '<span class="st-c pass">통과 ' + r.best + '</span>' : '<span class="st-c fail">다시 ' + r.last + '</span>') : '<span class="st-c">' + (x.kind === 'chk' ? '점검' : x.kind === 'mock' ? '모의' : stMcHas(id) ? '준비됨' : stMcBusy.has(id) ? '만드는 중' : '시작 전') + '</span>';
    h += '<button class="st-row' + (x.day === tn && n >= 1 ? ' now' : '') + '" data-mopen="' + cid + ':' + x.day + '"><span class="st-d">' + x.day + '일<small>' + stMcDate(cid, x.day) + '</small></span><span class="st-t">' + stEsc(x.t) + (x.p ? '<small>' + stEsc(x.p + (x.s ? ' › ' + x.s : '')) + '</small>' : '') + '</span>' + chip + '</button>'; });
   h += '</details>'; });
  h += '<button class="chip st-mcstop" data-mcstop="' + cid + '">이 과정 그만두기</button>';
  return stFoldHtml(cid, false, hd, ps ? stPosHtml(ps) : '통과 ' + done + '/' + tot, h); }
 /* v3.329: 책은 지금 — 장이 넘어가면 「다음 장」 한 번, 과목을 건너뛰면 목록에서 고르기. 최근 기록이 뒤 장에 쌓이면 옮길지 물어봄 */
 function stBookHint(){ const b = stBook(), i0 = SB_L.findIndex(x => x.p === b.p && x.s === b.s), from = Math.max(b.at || 0, Date.now() - 4 * 864e5), n = new Map();
  realRecs().forEach(r => { if (!r.cat || r.cat.t !== ST_TN || r.eng === 'study' || /^[📝📖]/u.test(r.q || '') || !(Date.parse(r.created || '') > from)) return; const i = SB_L.findIndex(x => x.p === r.cat.p && x.s === r.cat.s); if (i > i0) n.set(i, (n.get(i) || 0) + 1); });
  const t = [...n.entries()].filter(x => x[1] >= 3).sort((a, b) => b[1] - a[1])[0]; return t ? Object.assign({n: t[1]}, SB_L[t[0]]) : null; }
 function stBookHtml(){ const b = stBook(), i = SB_L.findIndex(x => x.p === b.p && x.s === b.s), nx = SB_L[i + 1], hint = stBookHint(), past = SB_ORD.slice(0, Math.max(0, SB_ORD.indexOf(b.p)));
  return '<div class="st-book"><div class="st-bk1"><span><small>📖 책은 지금</small><b>' + stEsc(sbNm(b.s)) + '</b><small>' + stEsc(b.p + ' · ' + b.s.replace(sbNm(b.s), '').replace(/·\s*$/, '').trim()) + '</small></span>' + (nx ? '<button class="btn" data-book="' + (i + 1) + '">다음 장 ▶</button>' : '') + '</div>'
   + '<select class="st-bksel" aria-label="책 위치 바꾸기"><option value="">책 위치 바꾸기</option>' + SB_ORD.map(p => '<optgroup label="' + stEsc(p) + '">' + SB_L.map((x, k) => x.p === p ? '<option value="' + k + '"' + (k === i ? ' disabled' : '') + '>' + stEsc(x.s) + (k === i ? ' (지금)' : '') + '</option>' : '').join('') + '</optgroup>').join('') + '</select>'
   + (hint ? '<p class="st-bkh">최근 기록 ' + hint.n + '개가 「' + stEsc(sbNm(hint.s)) + '」이에요. 책도 거기인가요? <button class="chip on" data-book="' + SB_L.findIndex(x => x.p === hint.p && x.s === hint.s) + '">옮기기</button></p>' : '')
   + (past.length ? '<p class="st-bkp">' + (fqLeft().length ? '전기자기학 복습은 「' + stEsc(stFq.t) + '」부터예요. ' : '') + '복습·기출은 ' + past.map(p => { const f = sbFront(p), ch = sbCh(p); return stEsc(p) + ' ' + (f >= ch.length ? '모든 장' : '「' + stEsc(sbNm(ch[f].s)) + '」까지'); }).join(', ') + ' 나와요. 그 뒤와 책에서 안 간 과목은 아직 안 나와요.</p>' : '') + '</div>'; }
 function renderStudy(){
  const v = $('stBody'); if (!v) return; stBadge();
  if (memoMode()){ v.innerHTML = '<div class="rev-done">메모를 보는 중에는 공부를 쉬어요</div>'; return; }
  if (isObj(stS.mc) && stS.mc.id && !isObj(stS.mcs)){ stS.mcs = {[stS.mc.id]: {start: stS.mc.start, at: stS.mc.at}}; stSave(); }   /* v3.242 한 과정 → 여러 과정 */
  const ov = stOverall(), due = stDue();
  const q = stQueue(); let lvl = ''; try { const m = mpThemeAllNames().includes(ST_TN) ? mpTheme(ST_TN) : null, dn = m ? m.topics.filter(t => t.sc !== null) : []; if (dn.length){ const avg = Math.round(dn.reduce((a, t) => a + t.sc, 0) / dn.length), wk = dn.slice().sort((a, b) => a.sc - b.sc)[0]; lvl = '평가 ' + avg + '점 · 합격선 60' + (wk && wk.sc < 60 ? ' · 약점 ' + wk.name + ' ' + wk.sc : ''); } else if (m && m.topics.length) lvl = '아직 평가 전 · 진단을 보면 점수가 나와요'; } catch(e) {}
  let h = '<div class="st-hero"><div class="st-h1"><b>전기기사 필기</b><small>' + (lvl ? stEsc(lvl) : '단원마다 80점이 목표') + '</small></div>'
   + '<div class="st-gauge" style="--p:' + (ov === null ? 0 : Math.max(0, Math.min(100, ov))) + '" aria-label="기억 수준"><b>' + (ov === null ? '–' : ov + '%') + '</b><small>기억</small></div></div>';
  h += q.length ? '<button class="btn primary st-big st-go" data-qgo="1">▶ ' + stEsc(q[0].ps && q[0].ps.t ? q[0].ps.t + (q[0].k === 'again' ? ' · 다시 풀기' : '') + (q[0].k === 'mc' && q[0].ps.cid && stCs()[q[0].ps.cid] ? ' · ' + stCs()[q[0].ps.cid].n : '') : q[0].lb) + '</button>' + (q.length > 1 ? '<p class="st-next">다음: ' + q.slice(1, 4).map(x => stEsc(x.lb.replace(/ · .*$/, ''))).join(' → ') + '</p>' : '') : '<p class="st-lo">오늘 할 일을 다 했어요 🎉</p>';
  stFx = stFocus(q); h += stBookHtml();
  h += st4Html() + Object.keys(stCs()).map(stMcHtml).join('');
  /* 과외 과정 (펼친 채로) */
  const o = stObserve(), tu = stS.tutor; let t = '<ul class="st-obs">' + o.lines.map(x => '<li>' + stEsc(x) + '</li>').join('') + '</ul>';
  const dm = v => { const d = new Date(v), p = n => String(n).padStart(2, '0'); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); };
  if (tu && tu.v === 2 && Array.isArray(tu.ss)){
   t += '<p class="st-sum"><b>🧭 ' + dm(tu.at) + ' 점검</b> · 틀린 문제 ' + tu.n + '개를 봤어요' + (stS.chk > tu.at + 6e4 ? ' <small>(' + dm(stS.chk) + ' 에 다시 보니 새로 틀린 것 없음)</small>' : '') + '<br>' + stEsc(tu.sum) + '</p>'; let tOk = '', nOk = 0;
   tu.ss.forEach(s => { const l = s.lec ? stLec('lc-' + s.lec) : null, ok = stLecDone(s), c = '<div class="st-ss' + (ok ? ' ok' : '') + '"><div class="st-rh"><b>' + stEsc(s.title) + '</b>' + (ok ? '<span class="st-c pass">확인함</span>' : '') + '</div><small>' + stEsc(s.why) + '</small>'
     + (l ? '<button class="btn primary st-tv" data-open="lc-' + stEsc(s.lec) + '">▶ ' + stEsc(l.t) + '</button>' : '<p class="st-ask">이 원리는 움직이는 강의가 아직 없어요</p>')
     + (s.ask ? '<p class="st-ask">❓ 다음 질문은: ' + stEsc(s.ask) + '</p>' : '')
     + (s.ev && s.ev.length ? '<details class="st-wk"><summary>근거가 된 문제 ' + s.ev.length + '개</summary><ul>' + s.ev.map(x => '<li>' + stEsc(x) + '</li>').join('') + '</ul></details>' : '')
     + '<div class="st-acts">' + (!l && s.p ? '<button class="chip" data-story="' + stEsc(s.p) + '">📖 이야기</button>' : '') + (l ? '' : '<button class="chip" data-prdone="' + stEsc(s.title) + '">✅ 알겠어요</button>') + '</div></div>'; if (ok){ tOk += c; nOk++; } else t += c; });
   if (nOk === tu.ss.length) t += '<p class="st-lo">🎉 짚은 원리를 모두 확인했어요. 내일 다시 살펴볼게요.</p>';
   if (tOk) t += '<details class="st-wk st-okfold"><summary>✅ 확인한 원리 ' + nOk + '개</summary>' + tOk + '</details>';
  } else t += '<p class="st-lo">' + (stS.chk ? dm(stS.chk) + ' 점검: 새로 틀린 문제가 없어요.' : '하루에 한 번, 틀린 문제를 보고 어떤 원리에서 막혔는지 짚어 드려요.') + '</p>';
  if (typeof LEC !== 'undefined') t += '<details class="st-wk"><summary>🎬 움직이는 원리 강의 모두 보기 ' + LEC.all.length + '개</summary>' + LEC.all.map(l => '<button class="st-row lec-row" data-open="lc-' + l.id + '"><span class="st-d">▶</span><span class="st-t">' + stEsc(l.t) + '<small>' + stEsc(l.o) + '</small></span>' + (stS.les['lc-' + l.id] ? '<span class="st-c">' + stS.les['lc-' + l.id].last + '점</span>' : '') + '</button>').join('') + '</details>';
  t += '<button class="btn st-wide" data-tutor="1"' + (stBusy ? ' disabled' : '') + '>' + (stBusy ? '🧭 막힌 원리를 찾는 중… 20~40초' : '🧭 지금 다시 점검하기 · 최근 2주') + '</button>';
  h += stFoldHtml('tutor', true, '🧑‍🏫 보충보강', '모르는 원리를 움직이는 그림으로', t);
  h += '<button class="btn st-wide st-lvt" data-lvtoggle="1">📊 평가 자세히 · 주제별 점수와 진단 ' + (lvShow() ? '▴ 접기' : '▾ 펼치기') + '</button>';
  h += '<p class="st-note">세 번 틀린 문제만 📝 기록 탭에 남아요. 보충보강은 하루 한 번 저절로 점검해요.</p>';
  v.innerHTML = h; setTimeout(stAltFill, 1500);
  try { const c = wkLvCard(); if (c){ c.classList.add('st-wkc'); const go = v.querySelector('.st-go, .st-big'); if (go) go.after(c); else v.prepend(c); } } catch(e) {}   /* v3.294: 약점 단답 퀴즈를 공부 탭 맨 위에도 */
 }
 $('stBody').addEventListener('toggle', e => { const d = e.target; if (!d.dataset || !d.dataset.fold) return; stFold[d.dataset.fold] = d.open ? 1 : 0; try { localStorage.setItem(ST_FOLD, JSON.stringify(stFold)); } catch(er) {} }, true);
 $('stBody').addEventListener('change', e => { if (!e.target.classList.contains('st-bksel') || e.target.value === '') return; const x = SB_L[+e.target.value]; if (x){ stBookSet(x.p, x.s); toast('📖 책 위치를 「' + sbNm(x.s) + '」로 옮겼어요'); } });
 $('stBody').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; if (b.closest('summary')) e.preventDefault();
  if (d.book){ const x = SB_L[+d.book]; if (x){ stBookSet(x.p, x.s); toast('📖 책 위치를 「' + sbNm(x.s) + '」로 옮겼어요'); } }
  else if (d.open){ const l = stById(d.open); if (l) stLesson(l); }
  else if (d.week) stWeek(+d.week);
  else if (d.rev) stReview();
  else if (d.tutor) stTutor();
  else if (d.prdone){ stS.done['pr-' + d.prdone] = Date.now(); stSave(); renderStudy(); }
  else if (d.qgo){ const z = stQueue()[0]; if (z) z.run(); }
  else if (d.lvtoggle){ lvShowSet(!lvShow()); setTab('st'); if (lvShow()) $('viewLv').scrollIntoView({behavior: 'smooth'}); }
  else if (d.mopen){ const [c, dd] = d.mopen.split(':'); stMcOpen(c, +dd); }
  else if (d.mcstart){ const t = new Date(), c = d.mcstart; if (!isObj(stS.mcs)) stS.mcs = {}; stS.mcs[c] = {start: t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(), at: Date.now()}; stFold[c] = 1; try { localStorage.setItem(ST_FOLD, JSON.stringify(stFold)); } catch(er) {} stSave(); renderStudy(); toast('🏔 ' + stCs()[c].n + ' 시작! 1일째 수업을 준비할게요'); stMcGen(c, 1).catch(() => {}); }
  else if (d.mcstop){ if (confirm('「' + stCs()[d.mcstop].n + '」을 그만둘까요? 푼 기록과 만든 수업은 남아요. 다시 시작하면 그날이 1일째가 돼요.')){ if (!isObj(stS.mcs)) stS.mcs = {}; stS.mcs[d.mcstop] = {start: '', at: Date.now()}; stSave(); renderStudy(); } }
  else if (d.go) setTab(d.go);
  else if (d.done){ if (stS.done[d.done]) delete stS.done[d.done]; else stS.done[d.done] = 1; stSave(); renderStudy(); }
  else if (d.test || d.story){ const pn = d.test || d.story; let m = null; try { m = mpTheme(ST_TN); } catch(e) {}
   if (!m || !m.topics.some(t => t.name === pn)){ toast('기록 탭 전기기사 테마에 「' + pn + '」 주제가 없어요', 4000); return; }
   setTab('lv'); if (d.test) mpTest(ST_TN, [pn], false); else mpStory(ST_TN, pn); }
 });

 /* ---- 수업 창 (장면 + 음성 + 요약 + 따라 풀기) ---- */
 const stV = {cur: 0, playing: false, voice: true, timer: null, l: null, ended: false};
 const stSyn = window.speechSynthesis;
 let stCalc = null, stNote = null;
 function stStopV(){ clearTimeout(stV.timer); stGen++; try { stSyn && stSyn.cancel(); } catch(e) {} stV.playing = false; }
 function stOpenModal(html){ $('stM').innerHTML = html + '<div id="stCalcBox" class="st-dock"></div>';   /* v3.228: 계산기는 창 아래에 늘 떠 있게(스크롤해도 보임) */ $('stBackdrop').style.display = 'flex'; try { $('stBackdrop').querySelector('.modal').scrollTop = 0; } catch(e) {}
  if (!stCalc) stCalc = calcPanel({onToggle: on => { $('stM').classList.toggle('calc-on', on); }}); else stCalc.reset();
  if (!stNote) stNote = notePanel({toCalc: t => stCalc.setExpr(t), onToggle: on => { $('stM').classList.toggle('note-on', on); }}); else stNote.reset();   /* v3.233: 계산기가 열리면 아래 여백을 늘려 가려진 보기까지 올려 볼 수 있게 */ const cw = $('stCalcBox'); if (cw){ const br = document.createElement('div'); br.className = 'st-dbtn'; br.append(stNote.btn, stCalc.btn); cw.append(stNote.panel, stCalc.panel, br); } }
 function stCloseModal(){ stStopV(); $('stBackdrop').style.display = 'none'; $('stM').innerHTML = ''; if (tab === 'st') renderStudy(); else stBadge(); }
 $('stClose').onclick = stCloseModal;
 $('stBackdrop').addEventListener('click', e => { if (e.target === $('stBackdrop')) stCloseModal(); });
 $('stM').addEventListener('click', e => { const b = e.target.closest('.st-lvc'); if (!b || b.classList.contains('on')) return; const d = b.dataset; stCloseModal();   /* v3.253: 같은 주제를 다른 과정에서 */
  if (d.open){ const l = stById(d.open); if (l) stLesson(l, true); } else if (d.mopen){ const [c, dd] = d.mopen.split(':'); stMcOpen(c, +dd); } });
 function stLesson(l, auto){
  stStopV(); Object.assign(stV, {cur: 0, l, ended: false, pick: {}});
  const nx = null, bks = l.tu ? [] : stBkPick(l, 3), stBkN = bks.length;
  const own = l.mc || (l.tu ? '' : 'c4'), lvl = l.tu ? '' : ['c4'].concat(Object.keys(stCs())).map(cid => { const x = stPos(cid, l.p, l.s), v = stLvOf(cid); if (!x) return ''; return '<button class="chip st-lvc' + (cid === own ? ' on' : '') + '" ' + x.at + '>' + v[0] + ' ' + v[1].replace('과정', '') + ' ' + stPosTxt(x) + '</button>'; }).join('');
  const ctl = '<div class="st-ctl' + (l.lec ? ' lec' : '') + '"><button class="btn primary" id="stPlay">▶ 재생</button><button class="btn" id="stPrev">◀ 이전</button><button class="btn" id="stNext">다음 ▶</button><button class="btn" id="stVoice">' + (stV.voice ? '🔊 음성' : '🔇 무음') + '</button></div>';
  stOpenModal((lvl ? '<div class="st-lvrow">' + lvl + '</div>' : '<p class="st-crs">' + (l.lec ? '🎬 원리 강의' + (l.m || !LEC.by(String(l.id).slice(3)) ? ' · 말은 AI, 움직임과 숫자는 앱이 계산' : '') : l.tu ? '🎬 보충보강 영상' : stLvOf(own)[0] + ' ' + stDl(l)) + '</p>') + '<h2 class="st-lt">' + stEsc(l.t) + '</h2><p class="st-lo">' + stEsc(l.o) + ' · 소리를 켜고 ▶</p>'
   + '<div class="st-screen"><svg class="st-svg' + (l.lec ? ' lec' : '') + '" id="stSvg" viewBox="0 0 400 225" role="img" aria-label="수업 장면 그림"></svg>' + (l.lec ? '<label class="lec-x" id="lecX"><span></span><input type="range" min="0" max="1000" aria-label="직접 밀어 보기"></label>' + ctl : '') + '<div class="st-cap"><b id="stCt"></b><p id="stCp"></p><div class="lec-ask" id="lecAsk"></div></div><div class="st-bar" id="stBar">' + l.sc.map(() => '<i></i>').join('') + '</div></div>'
   + (l.lec ? '' : ctl)
   + '<h3 class="st-h3">' + (l.lec ? '가져갈 것' : '이것만 알면 80점') + '</h3><ol class="st-sumlist">' + l.sum.map(s => '<li>' + stEsc(s) + '</li>').join('') + '</ol>'
   + '<h3 class="st-h3">따라 풀기 ' + (l.qs.length + stBkN) + '문제</h3>' + (stBkN ? '<p class="st-lo">수업 문제 ' + l.qs.length + '개(다시 풀 때는 다른 각도로) + 이 단원 기출 ' + stBkN + '개(풀 때마다 새로)</p>' : '') + '<div id="stQs"></div><div class="st-res" id="stRes"></div>');
  stShow(0); if (auto || l.lec) setTimeout(() => { try { if ($('stPlay') && !stV.playing) $('stPlay').click(); } catch(e) {} }, 60);
  $('stPlay').onclick = () => { if (stV.playing){ stStopV(); $('stPlay').textContent = '▶ 재생'; return; } if (stV.ended){ stV.pick = {}; stShow(0); } else if (l.lec) stShow(stV.cur); stV.ended = false; stV.playing = true; $('stPlay').textContent = '⏸ 멈춤'; stSpeak(); };
  $('stPrev').onclick = () => { stShow(stV.cur - 1); stV.playing ? stSpeak() : stStopV(); };
  $('stNext').onclick = () => { stShow(stV.cur + 1); stV.playing ? stSpeak() : stStopV(); };
  $('stVoice').onclick = e => { stV.voice = !stV.voice; e.target.textContent = stV.voice ? '🔊 음성' : '🔇 무음'; if (stV.playing) stSpeak(); };
  stQKey = l.id; stQuiz(stShuf(l.qs.map((_, i) => l.id + '-' + i)).concat(bks), true, p => { const r = isObj(stS.les[l.id]) ? stS.les[l.id] : {best: 0, tries: 0}; r.last = p; r.best = Math.max(r.best | 0, p); r.tries = (r.tries | 0) + 1; r.at = Date.now(); stS.les[l.id] = r; if (l.lec){ if (p >= 60) stS.done[l.id] = Date.now(); } else if (l.tu && stS.tutor){ const ti = +String(l.id).split('_').pop(); stS.done[stS.tutor.at + '-' + ti] = 1; } stSave();
   if (l.lec) return '<b>' + p + '점</b>' + (p >= 60 ? '이 원리를 확인했어요. 며칠 뒤 복습에서 다른 때 다시 물어볼게요.' : '틀린 문제의 📺 단추로 그 장면을 다시 움직여 보세요. 내일 다시 물어볼게요.');
   return p >= 80 ? '<b>' + p + '점 · 통과!</b>레벨 탭 「' + stEsc(l.s) + '」 주제 시험도 보면 확실해요.' + (nx ? ' 다음은 ' + nx.day + '일째 「' + stEsc(nx.t) + '」.' : '') : '<b>' + p + '점 · 80점 아래</b>📺 버튼으로 틀린 문제의 장면을 다시 보세요. 다음 수업으로 넘어가도 돼요. 이 수업은 내일 「다시 풀기」로 한 번 더 나와요.'; });
 }
 function stShow(i){ const l = stV.l; if (!l || !$('stSvg')) return; stV.cur = Math.max(0, Math.min(l.sc.length - 1, i)); const s = l.sc[stV.cur];
  if (l.lec) stLecShow(l, s); else $('stSvg').innerHTML = s.g(); $('stCt').textContent = (stV.cur + 1) + '. ' + s.t; $('stCp').textContent = s.s; if (l.lec) stLecAsk(l, s); [...$('stBar').children].forEach((b, k) => b.classList.toggle('on', k <= stV.cur)); }
 /* 움직이는 강의: 그림은 lec.js 가 그리고, 여기서는 예상 고르기와 밀어 보기만 */
 function stLecShow(l, s){ LEC.show($('stSvg'), $('lecX'), l.lec, s, (s.s || '').length + (s.t || '').length); LEC.onDrag(() => { if (stV.playing){ stStopV(); if ($('stPlay')) $('stPlay').textContent = '▶ 재생'; } }); }
 function stLecAsk(l, s){ const b = $('lecAsk'); if (!b) return; b.innerHTML = ''; const i = stV.cur;
  if (s.res){ let k = i - 1; while (k >= 0 && !l.sc[k].ask) k--; const pk = k >= 0 ? stV.pick[k] : undefined; if (pk !== undefined){ const q = l.sc[k].ask, d = document.createElement('p'); d.className = 'lec-r ' + (pk === q.a ? 'ok' : 'no'); d.textContent = (pk === q.a ? '✔ 예상이 맞았어요 · ' : '예상은 「' + q.c[pk] + '」, 실제는 ') + '「' + q.c[q.a] + '」'; b.append(d); } }
  if (!s.ask) return; s.ask.c.forEach((c, n) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = ST_M[n] + ' ' + c; if (stV.pick[i] === n) x.className = 'on'; b.append(x);
   x.onclick = () => { if (stV.l !== l || stV.cur !== i) return; stV.pick[i] = n; if (!isObj(stS.pr)) stS.pr = {}; stS.pr[l.id + '-' + i] = {ok: n === s.ask.a, at: Date.now(), p: l.p, s: l.s || '', q: s.s.slice(0, 120), pick: c, ans: s.ask.c[s.ask.a]}; stSave(); [...b.children].forEach(e => e.classList.toggle('on', e === x));
    stV.ended = false; stV.playing = true; if ($('stPlay')) $('stPlay').textContent = '⏸ 멈춤'; clearTimeout(stV.timer); const g = ++stGen; try { stSyn && stSyn.cancel(); } catch(e) {} stV.timer = setTimeout(() => { if (g === stGen && stV.l === l){ stShow(i + 1); stSpeak(); } }, 650); }; }); }
 function stAfter(){ if (!stV.playing || !$('stSvg')) return;
  if (stV.l.lec){ const s = stV.l.sc[stV.cur]; if (s.ask && stV.pick[stV.cur] === undefined) return;   /* 고를 때까지 기다림 */ const w = LEC.left(); if (w > 0){ const g = stGen; stV.timer = setTimeout(() => { if (g === stGen) stAfter(); }, w + 350); return; } }
  if (stV.cur < stV.l.sc.length - 1){ stShow(stV.cur + 1); stSpeak(); } else { stV.playing = false; stV.ended = true; if ($('stPlay')) $('stPlay').textContent = '▶ 처음부터'; } }
 /* v3.229: 음성이 중간에 끊기고 다음 장면으로 넘어가던 문제 — ① 멈추거나 넘길 때 cancel()이 이전 문장의 onend를 불러 장면이 하나 더 넘어감 → 세대 번호로 무시
    ② 안드로이드 음성은 긴 글을 중간에 끊는 일이 있음 → 문장 단위로 나눠 차례로 읽고, 끝 신호가 안 오면 길이만큼 기다렸다가 다음 문장 */
 /* v3.251: 자막은 기호(√3, sin 30° = 1/2)로 보이고, 소리는 우리말로 읽음 */
 const ST_SUP = {'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁻':'-'};
 const ST_UN = {'kV': '킬로볼트', 'mA': '밀리암페어', 'ms': '밀리초', 'μF': '마이크로패럿', 'μC': '마이크로쿨롱', 'mH': '밀리헨리', 'kW': '킬로와트', 'V': '볼트', 'A': '암페어', 'W': '와트', 'H': '헨리', 'F': '패럿', 'C': '쿨롱'};
 function stSay(t){ return String(t || '')
  .replace(/(\d)\s*(kV|mA|ms|μF|μC|mH|kW|V|A|W|H|F|C)(?![A-Za-z₀-₉0-9])/g, (m, d, u) => d + ' ' + ST_UN[u]).replace(/[₀-₉]/g, c => ' ' + '₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).replace(/%\s?Z/g, '퍼센트 제트').replace(/([가-힣])²/g, '$1 제곱').replace(/\+ (?=[가를])/g, '플러스').replace(/½/g, '2분의 1').replace(/ζ/g, '제타').replace(/ωn/g, '오메가 엔')
  .replace(/([0-9a-zA-Z)])([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (m, b, e) => { const n = [...e].map(c => ST_SUP[c]).join(''); return n === '2' ? b + ' 제곱' : n === '3' ? b + ' 세제곱' : b + '의 ' + n.replace('-', '마이너스 ') + '승'; })
  .replace(/(\d+(?:\.\d+)?|√\d+)\s*\/\s*(\d+(?:\.\d+)?|√\d+)/g, '$2 분의 $1')
  .replace(/([A-Za-z0-9])\s*\/\s*([A-Za-z])/g, '$1 나누기 $2')
  .replace(/√\s*/g, '루트 ').replace(/\bsin\s*/gi, '사인 ').replace(/\bcos\s*/gi, '코사인 ').replace(/\btan\s*/gi, '탄젠트 ')
  .replace(/°/g, '도').replace(/×/g, ' 곱하기 ').replace(/÷/g, ' 나누기 ').replace(/\s:\s/g, ' 대 ').replace(/\s=\s/g, ' 는 ').replace(/→/g, ', 그래서 ')
  .replace(/π/g, '파이').replace(/ε₀|ε0/g, '엡실론 영').replace(/ε/g, '엡실론').replace(/μ/g, '마이크로 ').replace(/τ/g, '타우').replace(/ω/g, '오메가').replace(/θ/g, '세타').replace(/Ω/g, '옴').replace(/∞/g, '무한대').replace(/≒|≈/g, ' 약 '); }
 let stGen = 0;
 const stParts = t => String(t).split(/(?<=[.?!])\s+/).map(x => x.trim()).filter(Boolean);
 function stSpeak(){ clearTimeout(stV.timer); const gen = ++stGen; try { stSyn && stSyn.cancel(); } catch(e) {} const s = stV.l.sc[stV.cur];
  if (!(stV.voice && stSyn)){ stV.timer = setTimeout(() => { if (gen === stGen) stAfter(); }, s.s.length * 110 + 1500); return; }
  const parts = stParts(stSay(s.t).replace(/([^.?!])$/, '$1.') + ' ' + (s.v || stSay(s.s))), vo = (() => { try { return stSyn.getVoices().find(x => /ko/i.test(x.lang)); } catch(e) { return null; } })();
  const say = i => { if (gen !== stGen || !stV.playing) return; if (i >= parts.length){ stV.timer = setTimeout(() => { if (gen === stGen) stAfter(); }, 700); return; }
   let done = false; const next = () => { if (done) return; done = true; clearTimeout(stV.timer); if (gen === stGen) say(i + 1); };
   try { const u = new SpeechSynthesisUtterance(parts[i]); u.lang = 'ko-KR'; if (vo) u.voice = vo; u.onend = next; u.onerror = e => { if (e && /interrupted|canceled/.test(e.error)) return; clearTimeout(stV.timer); stV.timer = setTimeout(next, parts[i].length * 110); }; stSyn.speak(u); } catch(e) { next(); return; }
   stV.timer = setTimeout(next, parts[i].length * 260 + 4000); };   /* 끝 신호가 안 와도 멈추지 않게 */
  say(0); }
 /* 문제: 보기는 매번 섞고 ⑤ 모르겠음을 둠 · 틀리면 「왜 그걸 골랐는지」부터 */
 function stShuf(a){ a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
 /* v3.250: 문제 글이 「그림처럼」이라고 하는데 그림이 없을 때 — 문제 글로 회로 그림을 만들어 붙임(기기에 저장) */
 const QF_KEY = 'orbital_qfig_v1', qfBusy = {};
 /* v3.251: 보기는 숫자(계산 문제)인데 문제 글과 그림 어디에도 숫자가 없으면 풀 수 없는 문제 */
 const stFigNums = f => isObj(f) && Array.isArray(f.e) ? f.e.map(e => String((e || [])[3] || '')).join(' ') : '';
 const stNoVals = x => !!x && Array.isArray(x.c) && x.c.filter(c => /\d/.test(String(c))).length >= 3 && !/\d/.test(String(x.q || '')) && !/\d/.test(stFigNums(x.fig));
 const qfAll = () => { try { const o = JSON.parse(localStorage.getItem(QF_KEY) || '{}'); return isObj(o) ? o : {}; } catch(e) { return {}; } };
 const stQNeedFig = x => x && !x.im && ((!x.fig && /그림|회로도/.test(String(x.q || ''))) || stNoVals(x));
 function stQFig(x){ const key = bkxKey(x) + (stNoVals(x) ? 'v' : ''), have = qfAll()[key]; if (have) return Promise.resolve(have); if (qfBusy[key]) return qfBusy[key];
  const nv = stNoVals(x), fr = ST_FIGRULE.slice(ST_FIGRULE.indexOf('회로 그림 {'));
  const pr = nv ? '아래 전기기사 문제는 풀이에 필요한 값(전압, 저항, 용량 등)이 빠져 있어 풀 수 없습니다. 정답이 정확히 「' + x.c[x.a] + '」가 되도록 값을 정해서 문제 글을 고치세요. 값은 모두 문제 글에 숫자와 단위로 쓰고, 보기와 정답은 바꾸지 마세요. 고친 뒤 직접 계산해서 정답이 맞는지 확인하세요.\n'
     + '회로를 보고 푸는 문제면 그림도 주세요(소자마다 값 라벨을 꼭 넣기, 예: "E = 10 V", "R = 2 Ω", "C = 5 μF").\n' + fr + '\n문제: ' + x.q + '\n보기: ' + x.c.join(' / ') + '\n정답: ' + x.c[x.a]
     + '\nJSON만: {"q":"값을 넣어 고친 문제","fig":{"k":"ckt",…} 또는 회로가 아니면 빼기}  값을 정할 수 없으면: {"none":1}'
   : '전기기사 문제에 붙일 그림을 만드세요. 문제 글에 나온 연결과 값을 그대로 회로 그림으로 그리고, 소자마다 글에 나온 값을 라벨로 넣으세요(예: "R = 2 Ω"). 글에 없는 값은 지어내지 마세요.\n'
     + fr + '\n문제: ' + x.q + '\n보기: ' + x.c.join(' / ') + '\n회로로 그릴 수 있으면 JSON만: {"fig":{"k":"ckt",…}}  회로가 아니면: {"none":1}';
  const p = stAi(pr, j => isObj(j.fig) || j.none || (nv && j.q))
   .then(j => { const f = stCktOk(j.fig) && JSON.stringify(j.fig).length < 1800 ? j.fig : null, q = nv && j.q && /\d/.test(String(j.q)) ? String(j.q).slice(0, 400) : '';
    const all = qfAll(); all[key] = {f, q, bad: nv && !q, at: Date.now()};
    const ks = Object.keys(all).sort((a, b) => all[b].at - all[a].at); ks.slice(300).forEach(k => { delete all[k]; }); try { localStorage.setItem(QF_KEY, JSON.stringify(all)); } catch(e) {} return all[key]; })
   .finally(() => { delete qfBusy[key]; });
  qfBusy[key] = p; return p; }
 function stQFigFill(box, xs){ Object.keys(xs).forEach(id => { const x = xs[id] && xs[id].x; if (!stQNeedFig(x)) return; const el = box.querySelector('.st-q[data-id="' + id + '"] > p'); if (!el) return;
   const ph = document.createElement('div'); ph.className = 'st-qfig-wait'; ph.textContent = '🖼 그림을 그리는 중…'; el.after(ph);
   if (stNoVals(x)) ph.textContent = '🛠 값이 빠진 문제라 값을 채우는 중…';
   stQFig(x).then(r => { r = r || {};
    if (r.q && r.q !== x.q){ const old = stEsc(x.q); x.q = r.q; el.innerHTML = el.innerHTML.replace(old, stEsc(r.q)); }
    const f = r.f;
    if (f){ x.fig = f; el.parentNode.querySelectorAll('.st-qfig').forEach(n => n.remove()); ph.outerHTML = stQFigHtml(f); }
    else if (r.bad || stNoVals(x)) ph.textContent = '⚠ 이 문제는 풀이에 필요한 값이 빠져 있어요. 점수에 넣지 않으려면 ⑤ 모르겠음을 누르고 넘어가세요.';
    else ph.remove(); }, () => { ph.textContent = stNoVals(x) ? '⚠ 이 문제는 값이 빠져 있어요 · ⑤ 모르겠음을 누르고 넘어가세요' : '그림을 못 그렸어요 · 글의 값으로 풀어 보세요'; }); }); }
 /* v3.296: 풀다가 끊겨도(창을 닫거나 앱이 꺼져도) 푼 문제는 그때그때 저장하고, 다음에 같은 수업·복습을 열면 풀던 곳부터 이어서 (stS.qp, 하루 보관) */
 let stQKey = '';
 function stQuiz(ids, inLesson, onEnd){
  const box = $('stQs'); let right = 0, done = 0, idk = 0; const xs = {}, qk = stQKey; stQKey = '';
  stFix(); const sv = qk && isObj(stS.qp[qk]) && Array.isArray(stS.qp[qk].ids) && Date.now() - (stS.qp[qk].at || 0) < 864e5 && isObj(stS.qp[qk].a) && Object.keys(stS.qp[qk].a).length ? stS.qp[qk] : null;
  if (sv && sv.ids.every(id => { const g = stQ(id); return g && g.x; })) ids = sv.ids.slice();
  else if (qk) delete stS.qp[qk];
  ids = ids.filter(id => { const g = stMake(id, sv && isObj(sv.v) ? sv.v[id] || 'o' : ''); if (!g || !g.x) return false; xs[id] = g; return true; });
  const prog = qk ? (stS.qp[qk] = sv && sv.ids.length === ids.length ? sv : {ids: ids.slice(), a: {}, v: Object.fromEntries(ids.filter(id => xs[id].v).map(id => [id, xs[id].v])), at: Date.now()}) : null;
  askAdd(ids.filter(id => !xs[id].x.im).map(id => ({q: xs[id].x.q, p: xs[id].l.p})));
  box.innerHTML = ids.map((id, n) => { const g = xs[id], x = g.x, ord = x.im ? x.c.map((_, k) => k) : stShuf(x.c.map((_, k) => k));   /* 그림 기출은 그림 속 번호와 맞게 순서 그대로 */
   if (g.bk){ const bx = isObj(stS.bx) ? stS.bx : (stS.bx = {}); bx[id.split(':')[2]] = Date.now(); }
   return '<div class="st-q" data-id="' + id + '"><p>' + (inLesson ? '' : '<small>' + stDl(g.l) + ' · ' + stEsc(g.l.t) + '</small>') + (g.bk ? '<small>📖 기출' + (x.y ? ' · ' + stEsc(x.y) : '') + '</small>' : g.alt === 2 ? '<small>📖 같은 장의 기출로 바꿔 냈어요' + (x.y ? ' · ' + stEsc(x.y) : '') + '</small>' : g.alt ? '<small>🔄 같은 원리, 다른 각도</small>' : g.gen ? '<small>🔢 숫자가 매번 바뀌는 문제</small>' : '') + (n + 1) + '. ' + stEsc(x.q) + '</p>' + (x.fig ? stQFigHtml(x.fig) : '') + (x.im ? '<div class="st-qim" data-im="' + stEsc(x.im) + '"></div>' : '') + '<div class="st-ch">' + ord.map((k, m) => '<button data-k="' + k + '" data-m="' + m + '">' + ST_M[m] + (x.c[k] === ST_M[k] ? '' : ' ' + stEsc(x.c[k])) + '</button>').join('') + '<button class="idk" data-k="-1">⑤ 모르겠음</button></div><div class="st-why"></div>'
    + (inLesson ? (x.s == null ? '' : '<button class="chip st-see" data-sc="' + x.s + '">📺 이 그림 다시 보기 (장면 ' + (x.s + 1) + ')</button>') : (L => L ? '<button class="chip st-see" data-les="' + L.id + '">📺 ' + (g.l.rv ? stEsc(L.t) : stDl(L)) + ' 수업 다시 보기</button>' : '')(g.l.rv ? stLs().find(z => z.p === g.l.p && z.s === g.l.s) : g.l)) + '</div>'; }).join('');
  box.querySelectorAll('.st-qim').forEach(e => { e.append(imgEl(e.dataset.im)); });
  try { stQFigFill(box, xs); } catch(e) {}
  if (ids.some(id => xs[id].bk)) stSave();
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return;
   if (b.dataset.sc){ stShow(+b.dataset.sc); const sc = document.querySelector('.st-screen'); if (sc) sc.scrollIntoView({behavior: 'smooth'}); return; }
   if (b.dataset.les){ const l = stById(b.dataset.les); if (l) stLesson(l); return; }
   answer(b, false); };
  const answer = (b, replay) => {
   const el = b.closest('.st-q'); if (!el || el.classList.contains('done')) return; el.classList.add('done');
   const id = el.dataset.id, g = xs[id], x = g.x, k = +b.dataset.k, ok = k === x.a, rb = el.querySelector('button[data-k="' + x.a + '"]'); rb.classList.add('right'); const rm = ST_M[+rb.dataset.m]; let h;
   if (ok){ right++; h = '<b>정답이에요 ✔</b>' + stEsc(x.w[k]); }
   else if (k < 0){ idk++; b.classList.add('wrong'); h = '<b>찍지 않은 게 잘한 거예요</b>정답은 ' + rm + '. ' + stEsc(x.w[x.a]) + '<br>그림을 다시 보고 오세요. 내일 다시 물어볼게요.'; }
   else if (g.bk || g.alt === 2){ b.classList.add('wrong'); h = '<b>' + ST_M[+b.dataset.m] + '번은 틀렸어요 · 정답 ' + rm + '</b>' + stEsc(x.w[x.a]); }
   else { b.classList.add('wrong'); h = '<b>' + ST_M[+b.dataset.m] + '번을 고른 이유는 아마</b>' + stEsc(x.w[k]) + '<br><br><b>정답 ' + rm + '</b>' + stEsc(x.w[x.a]); }
   el.querySelector('.st-why').innerHTML = h;
   if ((g.bk || g.alt === 2) && x.ne && !replay){ const ai = document.createElement('div'); ai.className = 'st-ai'; ai.textContent = '🤖 풀이를 만드는 중이에요… 10초쯤'; el.querySelector('.st-why').append(ai);
    bkExplain({q: x.q, c: x.c, a: x.a + 1, bid: x.bid}).then(t => { ai.textContent = t; }, () => { ai.textContent = '풀이를 못 만들었어요. 다음에 이 문제가 다시 나오면 또 만들어 볼게요.'; }); }
   if (!replay){ stMark(id, ok, k, g.alt ? x : null); if (!ok && (stS.q[id].wrong | 0) >= 3) stSaveWrong(g.l, x, g.gen ? id : ''); if (prog){ prog.a[id] = k; prog.at = Date.now(); } stSave(); } done++;
   if (done === ids.length){ if (qk) delete stS.qp[qk]; stSave(); const p = Math.round(right / ids.length * 100), r = $('stRes'); r.innerHTML = onEnd(p) + (idk ? '<br><small>모르겠음 ' + idk + '개는 내일 다시 나와요.</small>' : ''); r.classList.add('on');
    try { stAutoTutor(); const nq = stQueue()[0]; if (nq){ const nb = document.createElement('button'); nb.className = 'btn primary st-wide'; nb.id = 'stGoNext'; nb.textContent = '다음 ▶ ' + nq.lb; nb.onclick = () => { stCloseModal(); nq.run(); }; r.append(nb); } } catch(e) {}
    { const cb = document.createElement('button'); cb.className = 'btn st-wide st-close'; cb.textContent = '닫기'; cb.onclick = stCloseModal; r.append(cb); }   /* v3.298: 다 푼 자리에서 바로 닫기 (맨 위까지 올리지 않게) */
    r.scrollIntoView({behavior: 'smooth', block: 'center'}); } };
  if (sv && prog === sv){ let n = 0; ids.forEach(id => { const k = sv.a[id]; if (k === undefined) return; const b = box.querySelector('.st-q[data-id="' + id + '"] button[data-k="' + k + '"]'); if (b){ answer(b, true); n++; } });
   if (n && done < ids.length){ const nt = document.createElement('p'); nt.className = 'st-resume'; nt.textContent = '↩ 지난번에 ' + n + '문제까지 풀었어요 · 이어서 풀면 돼요'; box.prepend(nt); const nx = [...box.querySelectorAll('.st-q')].find(e => !e.classList.contains('done')); if (nx) setTimeout(() => { try { nx.scrollIntoView({behavior: 'smooth', block: 'center'}); } catch(e) {} }, 400); } }
 }
 function stReview(){ stStopV(); const ids = stDueToday(); stV.l = null;
  stOpenModal('<h2 class="st-lt">🧠 잊기 전에 다시 풀기</h2><p class="st-lo">' + (ids.length ? '틀렸던 문제와 수업마다 대표 문제 ' + ids.length + '개 · 대표를 다 맞히면 그 수업의 나머지는 뒤로 미뤄요' : '지금은 다시 풀 문제가 없어요') + '</p><div id="stQs"></div><div class="st-res" id="stRes"></div>');
  if (ids.length){ stQKey = 'rev'; } if (ids.length) stQuiz(ids, false, p => { const mv = stReviewSettle(ids); stS.rd = {d: stToday(), n: (isObj(stS.rd) && stS.rd.d === stToday() ? stS.rd.n | 0 : 0) + 1}; stSave(); return '<b>' + p + '점</b>' + (p >= 80 ? '잘 기억하고 있어요.' : '틀린 문제는 내일 다시 나와요.') + (mv ? ' 대표 문제를 맞혀서 ' + mv + '문제는 다음 간격으로 미뤘어요.' : ''); }); }
 function stWeek(w){ stStopV(); stV.l = null; const pool = stShuf(stLs().filter(l => l.wk === w).flatMap(l => l.qs.map((_, i) => l.id + '-' + i))).slice(0, 12);
  stOpenModal('<h2 class="st-lt">📝 ' + w + '주차 점검</h2><p class="st-lo">이번 주 수업에서 섞은 ' + pool.length + '문제 · 목표 70점</p><div id="stQs"></div><div class="st-res" id="stRes"></div>');
  stQKey = 'w' + w; stQuiz(pool, false, p => { const r = isObj(stS.les['w' + w]) ? stS.les['w' + w] : {best: 0, tries: 0}; r.last = p; r.best = Math.max(r.best | 0, p); r.tries = (r.tries | 0) + 1; stS.les['w' + w] = r; stSave(); return '<b>' + p + '점</b>' + (p >= 70 ? '이번 주 통과!' : '70점 아래예요. 📺 버튼으로 약한 수업부터 다시 보세요.'); }); }
 addEventListener('storage', e => { if (e.key === K.studyL){ stML = load(K.studyL, {}); if (!isObj(stML)) stML = {}; }
  if (e.key === K.study){ stS = load(K.study, {}); if (!isObj(stS)) stS = {}; stFix(); if (tab === 'st') renderStudy(); else stBadge(); } });
 stBadge();

 /* v3.239: 「10Ω」가 휴대폰 글꼴에서 「100」처럼 보임 → 화면의 Ω(옴)를 세리프 글꼴·색으로 따로 그려 0과 구별 */
 (function(){ const skip = 'svg,textarea,input,[contenteditable],pre,code,.katex,.ohm';
  const wrap = root => { if (!root || !(root.nodeType === 3 ? root.nodeValue : root.textContent || '').includes('Ω')) return;
   const list = []; if (root.nodeType === 3) list.push(root); else { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.nodeValue.indexOf('Ω') >= 0) list.push(n); }
   list.forEach(n => { const pe = n.parentElement; if (!pe || pe.closest(skip)) return; const f = document.createDocumentFragment();
    n.nodeValue.split(/(Ω)/).forEach(x => { if (!x) return; if (x === 'Ω'){ const sp = document.createElement('span'); sp.className = 'ohm'; sp.textContent = 'Ω'; f.appendChild(sp); } else f.appendChild(document.createTextNode(x)); });
    n.replaceWith(f); }); };
  try { new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(wrap))).observe(document.body, {childList: true, subtree: true}); wrap(document.body); } catch(e) {}
 })();
 try { history.replaceState(stateOf(), ''); } catch(e) {} curSig = sigOf();
 try { bankInit(); } catch(e) {}
 /* v3.258 도서관 휴무일(학생독립운동기념회관 도서관, lib.jge.go.kr/student): 정기휴관 매월 첫째·셋째 월요일, 법정공휴일은 학습실만 개방,
    설·추석 당일과 앞뒤 하루는 휴관, 11/3 개관기념일 휴관. 2026-12는 도서관 달력 그대로, 2027은 위 규칙으로 계산(도서관이 아직 안 올림).
    하루 종일 일정(시간 없음)으로 한 번만 넣는다. id가 lib- 로 시작하고, 지난 날이어도 「놓친 일정」으로 치지 않는다. 지우면 다시 안 생김. */
 setTimeout(() => { try {
  const FLAG = 'orbital_libhol_v1'; if (localStorage.getItem(FLAG)) return;
  const C = '📚 도서관 휴관', S = '📚 도서관 학습실만 개방', L = [['2026-12-21', C], ['2026-12-25', S + ' · 성탄절']];
  const Y = 2027, ex = {};
  [['01-01','신정'],['02-09','설 대체공휴일'],['05-01','노동절'],['05-05','어린이날'],['05-13','부처님오신날'],['06-06','현충일'],['08-15','광복절'],['10-03','개천절'],['10-09','한글날'],['10-11','한글날 대체공휴일'],['12-25','성탄절'],['12-27','성탄절 대체공휴일']].forEach(([d, n]) => ex[Y + '-' + d] = S + ' · ' + n);
  [['02-06','설 연휴'],['02-07','설날'],['02-08','설 연휴'],['09-14','추석 연휴'],['09-15','추석'],['09-16','추석 연휴'],['11-03','개관기념일']].forEach(([d, n]) => ex[Y + '-' + d] = C + ' · ' + n);
  for (let m = 0; m < 12; m++){ let k = 0; for (let d = 1; d <= 31; d++){ const t = new Date(Y, m, d); if (t.getMonth() !== m) break; if (t.getDay() === 1 && ++k % 2 === 1 && k <= 3) ex[dkey(t)] = C + ' · 정기휴관(' + (k === 1 ? '첫째' : '셋째') + ' 월요일)'; } }
  Object.keys(ex).sort().forEach(d => L.push([d, ex[d]]));
  const have = new Set(schedules.map(x => x.id)); let n = 0;
  L.forEach(([d, t]) => { const id = 'lib-' + d; if (have.has(id)) return; schedules.push({id, title: t, date: d, time: '', repeat: '없음', repeatDays: [], remind: '', rint: '', rcnt: ''}); n++; });
  if (n){ saveSch(); refreshAll(); toast('📚 도서관 휴무일 ' + n + '개를 일정에 넣었어요', 4000); }
  localStorage.setItem(FLAG, '1');
 } catch(e) {} }, 3500);
 /* v3.262: 관심 › 종목선별 · 조건식 리그 — 단타 스윙·장타(약 1년)에서 연구 조건식을 가상 돈으로 겨룸.
    서버(worker/stock.js)가 장 마감 뒤 코스피·코스닥 전체에 돌리고 채점. 고치면 새 버전(성적 새로). 테마 이름에 「종목」·「주식」이 든 관심 폴더 맨 위에 (Cloudflare 주소에서만). */
 let stkSt = null, stkAt = 0, stkOpen = '', stkInf = null, stkInfC = {};
 let stkSec = localStorage.getItem('orbital_stk_sec') || 'f';
 const stkE = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
 const stkPct = x => x == null ? '–' : (x > 0 ? '+' : '') + x + '%', stkCls = x => x == null ? '' : x > 0 ? 'up' : x < 0 ? 'dn' : '';
 function stkMount(body, path){
  if (!ON_CF || !memoMode() || !path.length || !STK_RX.test(path[0])) return;
  let el = document.getElementById('stkCard');
  if (!el){ el = document.createElement('div'); el.id = 'stkCard'; el.className = 'stk'; el.addEventListener('click', stkClick); }
  body.prepend(el); stkPaint();
  if (Date.now() - stkAt > 60000) stkApi('', null).catch(() => {});
 }
 async function stkApi(p, body){
  const r = await fetch('/api/stock' + (p ? '/' + p : ''), body ? {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)} : {cache: 'no-store'});
  const o = await r.json().catch(() => null);
  if (!o || o.ok === false || o.err) throw new Error((o && (o.error || o.err)) || '서버 응답 ' + r.status);
  if (o.st){ stkSt = o.st; stkAt = Date.now(); stkPaint(); }
  return o;
 }
 /* v3.320 (사용자 「단타, 장타 두개만 남기자」「다른 사족은 필요없어」): 두 칸과 연구 조건식(res)·산 종목·성적만 보임.
    AI 예측·기준·추천은 서버에 기록이 남아 있고 화면에서만 뺌 */
 const STK_TAB = [['f', '갈림길'], ['i', '투자']];   /* v3.332 (사용자 「단기, 중기는 한 곳으로 모으고, 투자로」): 단타 스윙(d)·장타(y1)는 서버에서 그대로, 화면에서만 「투자」 한 칸 */
 const stkIn = s => s.sec === 'd' || s.sec === 'y1';
 function stkRow(S, s){
  const c = s.sc || {}, open = stkOpen === s.id;
  let r = '<div class="stk-set me' + (open ? ' open' : '') + '"><div class="stk-sr" data-k="open" data-v="' + stkE(s.id) + '"><span class="stk-tg me">' + (s.sec === 'd' ? '하룻밤' : '1년쯤') + (/확인 전/.test(s.tip || '') ? ' · 확인 전' : '') + '</span><b>' + stkE(s.nm) + '</b>'
   + '<span class="stk-sn">' + (c.n ? '판 것 ' + c.n + '건 <em class="' + stkCls(c.avg) + '">' + stkPct(c.avg) + '</em> ' : '') + stkHoldTag(s) + '</span></div>' + (s.say ? '<p class="stk-tip">' + stkE(s.say) + '</p>' : '');
  if (!open) return r + '</div>';
  const own = (S.open || []).filter(t => t.sid === s.id).reverse(), old = (S.closed || []).filter(t => t.sid === s.id).slice(0, 15), hit = s.hit;
  r += '<div class="stk-sd">';
  if (hit && hit.list && hit.list.length) r += '<div class="stk-hit"><b>' + S.hitDay.slice(5) + ' 고른 종목 ' + hit.n + '</b><br>' + hit.list.map(x => '<a class="stk-nm" data-k="info" data-v="' + stkE(s.id + '-' + x[0] + '-' + S.hitDay) + '" data-c="' + x[0] + '">' + stkE(x[1]) + '</a>' + (window.REL ? REL.tag(x[0]) : '')).join(' · ') + '</div>';
  if (own.length) r += '<p class="stk-h2">산 종목 ' + own.length + '</p>' + stkOpT(own) + '<p class="stk-note" id="stkLvN">' + stkE(stkLvNote) + '</p>';
  if (old.length) r += '<p class="stk-h2">판 종목 (최근 ' + old.length + ')</p><table class="stk-t"><tr><th>종목</th><th>수익</th><th>코스피</th><th>판 날</th></tr>'
   + old.map(t => '<tr data-k="info" data-v="' + stkE(t.id) + '" data-c="' + t.c + '"><td>' + stkE(t.n) + '</td><td class="' + stkCls(t.r) + '">' + stkPct(t.r) + '</td><td>' + stkPct(t.ir) + '</td><td>' + (t.xd || '').slice(5) + '</td></tr>').join('') + '</table>';
  return r + '<p class="stk-h2">조건</p><div class="stk-chips">' + (s.labs || []).map(l => '<span>' + stkE(l) + '</span>').join('') + '</div>' + '<p class="stk-note">' + stkE(s.rule || '📅 중간에 팔지 않고 240거래일(약 1년) 뒤 종가에 팔아요') + '</p></div></div>';
 }
 function stkPaint(){
  const el = document.getElementById('stkCard'); if (!el) return;
  const S = stkSt; let h = '<div class="stk-h"><b>종목선별</b></div>';
  if (!STK_TAB.some(x => x[0] === stkSec)) stkSec = 'f';
  h += '<div class="stk-lg l2">' + STK_TAB.map(([k, nm]) => '<button data-k="sec" data-v="' + k + '" class="' + (k === stkSec ? 'on' : '') + '"><b>' + nm + '</b></button>').join('') + '</div>';
  if (stkSec === 'f'){ el.innerHTML = h + (window.REL ? REL.box() : ''); return; }   /* 갈림길 (rel.js): 예측이 맞는지 보는 곳 */
  if (!S){ el.innerHTML = h + '<p class="stk-note">불러오는 중… (서버에 연결되지 않으면 Cloudflare 주소에서 열어 주세요)</p>'; return; }
  h += (window.PF ? PF.box(toast) : '')   /* v3.325: 인생 포트폴리오에서 온 것 (pf.js). 기록은 따로 */
   + (window.FUT ? FUT.box('watch', toast) + FUT.box('cands', toast) : '')   /* v3.322: 이벤트별주가에서 넘어온 후보 (fut.js). 조건식 기록과 따로 */
   + '<p class="stk-h2">조건식</p>' + (S.sets || []).filter(s => stkIn(s) && s.res && s.on).sort((a, b) => (a.sec !== 'd') - (b.sec !== 'd')).map(s => stkRow(S, s)).join('');
  el.innerHTML = h; setTimeout(stkLive, 50);
  let pop = document.getElementById('stkPop');
  if (!pop){ pop = document.createElement('div'); pop.id = 'stkPop'; pop.addEventListener('click', stkClick); document.body.appendChild(pop); }
  const st = pop.firstElementChild && pop.querySelector('.stk-pc'), top = st ? st.scrollTop : 0;
  pop.innerHTML = stkInfoHtml(); const nt = pop.querySelector('.stk-pc'); if (nt && st) nt.scrollTop = top;
 }
 /* v3.351: 「지금」 = 공식 종가(하루 늦음), 그날 저녁에 PC가 임시 종가를 보냈으면 그것 */
 const stkLv = {}, stkLx = {}, stkTry = {}; let stkLvBusy = false, stkLvNote = '';
 const stkKst = () => { const d = new Date(Date.now() + 9 * 3600e3); return {day: d.toISOString().slice(0, 10), m: d.getUTCHours() * 60 + d.getUTCMinutes(), w: d.getUTCDay()}; };
 const stkWon = x => { const a = Math.abs(x), g = x > 0 ? '+' : x < 0 ? '−' : ''; return g + (a >= 1e8 ? (a / 1e8).toFixed(2) + '억' : a >= 1e4 ? (Math.round(a / 1e3) / 10).toLocaleString('ko-KR') + '만' : Math.round(a).toLocaleString('ko-KR')) + '원'; };
 /* 서버에 더 물어볼 것: 「다음 시가」 거래는 오늘 시가, 막 산 거래는 폭(살 돈 계산용) */
 function stkLk(t){ if (t.st === 'wait') return t.b === 'open' && t.sd < stkKst().day ? t.c + '.' + t.sd + '.o' : ''; return t.ep && !t.aw && t.ed ? t.c + '.' + t.ed + (t.b === 'open' ? '.x' : '.y') : ''; }
 function stkPos(t){   // v3.282: 산 값 · 지금 · 이득/손실(%와 1억 계좌 기준 금액)
  const x = stkLx[stkLk(t)], q = stkLv[t.c], ep = t.ep || (x && x[0]) || null, p = q ? q[0] : t.ep && t.now != null ? Math.round(t.ep * (1 + t.now / 100)) : null;
  const r = ep && p != null ? (p / ep - 1) * 100 : null, aw = t.aw || (x && x[1]), am = t.am && !t.aw && aw && t.r1 ? Math.min(t.am, t.r1 / aw) : t.am || 0;
  return {ep, p, r, am, w: r == null || !am ? null : am * r / 100, est: !t.ep && !!ep};
 }
 const STK_LC = {
  e: (t, o) => o.ep ? o.ep.toLocaleString('ko-KR') + (o.est ? '<small>오늘 시가</small>' : '') : t.b === 'open' ? '다음 시가' : '종가에 삼',
  p: (t, o) => o.p == null ? '–' : o.p.toLocaleString('ko-KR'),
  g: (t, o) => o.r == null ? '–' : '<b class="' + stkCls(Math.round(o.r * 10)) + '">' + (o.w == null ? '돈 부족' : stkWon(o.w)) + '</b><small class="' + stkCls(Math.round(o.r * 10)) + '">' + stkPct(Math.round(o.r * 10) / 10) + '</small>'
 };
 /* v3.288: 아직 안 판 종목의 지금 오르내림(평균). 끝난 거래의 성적과 섞이지 않게 점선 칸에 따로 */
 function stkHoldIn(sid, c){
  const L = (stkSt.open || []).filter(t => t.sid === sid), R = L.map(stkPos).map(o => o.r).filter(x => x != null), cut = L.length < (c.open || 0);   // cut: 목록이 잘렸으면 서버가 낸 평균
  const n = cut ? c.hn || 0 : R.length, r = cut ? c.hr : R.length ? R.reduce((a, b) => a + b, 0) / R.length : null;
  if (r == null) return '보유 ' + c.open + '개 · 시세 전';
  const q = Math.round(r * 100) / 100; return '보유 ' + n + '개 <em class="' + stkCls(q) + '">' + stkPct(q) + '</em>';
 }
 const stkHoldTag = s => s.sc && s.sc.open ? '<span class="stk-hd" data-hs="' + stkE(s.id) + '">' + stkHoldIn(s.id, s.sc) + '</span>' : '';
 const stkLtd = (t, k) => '<td class="stk-lv" data-lv="' + stkE(t.id) + '" data-lk="' + k + '">' + STK_LC[k](t, stkPos(t)) + '</td>';
 /* 조건식을 펼치면 나오는, 아직 안 판 종목 표 */
 const stkOpT = L => '<table class="stk-t"><tr><th>종목</th><th>산 값</th><th>지금</th><th>이득·손실</th><th>파는 날</th></tr>'
  + L.map(t => '<tr data-k="info" data-v="' + stkE(t.id) + '" data-c="' + t.c + '"><td>' + stkE(t.n) + (window.REL ? REL.tag(t.c) : '') + '<small class="stk-bd">' + (t.ed || t.sd || '').slice(5) + (t.ed ? ' 삼' : ' 걸림') + '</small></td>' + stkLtd(t, 'e') + stkLtd(t, 'p') + stkLtd(t, 'g') + '<td>' + (t.xo ? '다음 날 시가' : t.ex ? '🚨 다음 거래일<small class="stk-bd">' + stkE(t.ex) + '</small>' : t.left ? t.left + '일 뒤' : '오늘') + '</td></tr>').join('') + '</table>';
 const stkOp = () => { const ids = new Set((stkSec === 'i' ? stkSt.sets || [] : []).filter(stkIn).map(s => s.id)); return (stkSt.open || []).filter(t => ids.has(t.sid)); };
 function stkLvPaint(){
  const el = document.getElementById('stkCard'); if (!el || !stkSt) return;
  el.querySelectorAll('[data-lv]').forEach(td => { const t = stkTr(td.dataset.lv); if (t) td.innerHTML = STK_LC[td.dataset.lk](t, stkPos(t)); });
  el.querySelectorAll('[data-hs]').forEach(e => { const s = (stkSt.sets || []).find(x => x.id === e.dataset.hs); if (s && s.sc) e.innerHTML = stkHoldIn(s.id, s.sc); });
  const n = document.getElementById('stkLvN'); if (n) n.textContent = stkLvNote;
 }
 async function stkLive(){
  const el = document.getElementById('stkCard'); if (document.hidden || stkLvBusy || !stkSt || !el || !el.offsetParent) return;
  const gap = 6e5, now = Date.now(), op = stkOp();
  const old = (c, ms) => now - (stkTry[c] || 0) > ms, all = [...new Set(op.slice(-150).map(t => t.c))];
  const due = all.filter(c => old(c, stkLv[c] ? gap : 55e3)).sort((a, b) => (stkTry[a] || 0) - (stkTry[b] || 0)), ks = [...new Set(op.map(stkLk).filter(x => x && !stkLx[x] && old(x, 55e3)))];
  if (!due.length && !ks.length) return;
  const c1 = due.slice(0, 30), k1 = ks.slice(0, 15); c1.concat(k1).forEach(c => { stkTry[c] = now; });
  stkLvBusy = true;
  try {
   const r = await fetch('/api/stock/live?c=' + c1.join(',') + '&k=' + k1.join(','), {cache: 'no-store'}), o = await r.json(); if (!o || !o.q || c1.length && !Object.keys(o.q).length) throw 0;
   Object.assign(stkLv, o.q); Object.assign(stkLx, o.x || {});
   const L = all.map(c => stkLv[c]).filter(Boolean), day = d => Number(d.slice(5, 7)) + '월 ' + Number(d.slice(8)) + '일', off = L.filter(v => !v[3])[0], pc = L.filter(v => v[3])[0], m = L.filter(v => !v[3]).length;
   if (pc) stkLvNote = '「지금」은 ' + day(pc[1]) + ' 3시 30분 종가예요. PC가 보낸 임시 값이고, 다음 거래일 저녁에 공식 값으로 바뀌어요.' + (m && off ? ' ' + m + '개는 PC 값이 없어 ' + day(off[1]) + ' 종가예요.' : '');
   else if (off) stkLvNote = '「지금」은 ' + day(off[1]) + ' 공식 종가예요. 공식 값은 하루 늦게 들어와요. (출처: 금융위원회, 공공데이터포털)';
  } catch(e) { if (!Object.keys(stkLv).length) stkLvNote = '⚠ 최근 종가를 못 불러왔어요. 조금 뒤 다시 받아요'; }
  stkLvBusy = false; stkLvPaint(); if (due.length > 30 || ks.length > 15) setTimeout(stkLive, 1500);
 }
 setInterval(stkLive, 60e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(stkLive, 300); });
 const stkTr = id => [...(stkSt.open || []), ...(stkSt.closed || [])].find(t => t.id === id);
 function stkInfoHtml(){
  const I = stkInf; if (!I) return '';
  const t = stkTr(I.id), D = stkInfC[I.c], set = t && (stkSt.sets || []).find(s => s.id === t.sid);
  let h = '<div class="stk-pop" data-k="infoX"><div class="stk-pc" data-k="noop"><div class="stk-ph"><div><b>' + stkE((t && t.n) || (D && D.nm) || I.c) + '</b>' + (set ? '<span class="stk-tg ' + set.who + '">' + stkE(set.nm) + '</span>' : '') + '<small>' + (t ? t.sd + ' 걸림' + (t.ep ? ' · 산 값 ' + t.ep.toLocaleString('ko-KR') : '') + (t.st === 'closed' ? ' · 수익 ' + stkPct(t.r) : t.now != null ? ' · 지금 ' + stkPct(t.now) : '') : '') + (D && D.r5 != null ? ' · 5일 ' + stkPct(D.r5) : '') + '</small></div><button class="stk-x" data-k="infoX">✕</button></div>' + '<div class="evt">' + (window.REL ? REL.line(I.c) : '') + '</div>';
  if (!D) h += '<p class="stk-note">' + (I.err ? '⚠ ' + stkE(I.err) : '뉴스·공시·재무 불러오는 중…') + '</p>';
  else {
   if (D.flags.length) h += '<div class="stk-flag">' + D.flags.map(f => '⚠ <b>' + stkE(f.k) + '</b> ' + stkE(f.t)).join('<br>') + '</div>';
   h += '<p class="stk-h2">📰 최근 뉴스</p>' + (D.news.length ? D.news.map(n => '<div class="stk-li">' + (n.u ? '<a href="' + stkE(n.u) + '" target="_blank" rel="noopener">' + stkE(n.t) + '</a>' : stkE(n.t)) + ' <small>· ' + stkE(n.o) + ' ' + stkE(n.d) + '</small></div>').join('') : '<p class="stk-note">최근 뉴스 없음</p>');
   h += '<p class="stk-h2">📑 공시</p>' + (D.dis.length ? D.dis.map(n => '<div class="stk-li">' + stkE(n.t) + ' <small>· ' + stkE(n.d) + '</small></div>').join('') : '<p class="stk-note">최근 공시 없음</p>');
   if (D.fin && D.fin.rows.length) h += '<p class="stk-h2">🧾 재무 (연간, 억원·%)</p><table class="stk-t"><tr><th></th>' + D.fin.cols.map(c => '<th>' + stkE(c) + '</th>').join('') + '</tr>' + D.fin.rows.map(r => '<tr><td>' + stkE(r.nm) + '</td>' + r.v.map(v => '<td class="' + (/^-\d/.test(v) ? 'dn' : '') + '">' + stkE(v) + '</td>').join('') + '</tr>').join('') + '</table>';
   if (D.peers && D.peers.length) h += '<details class="stk-fold"><summary>👥 같은 업종 오늘 (참고 · 네이버 업종 기준)</summary><div class="stk-chips" style="margin-top:6px">' + D.peers.map(p => '<span>' + stkE(p.n) + ' <b class="' + stkCls(p.r) + '">' + stkPct(p.r) + '</b></span>').join('') + '</div></details>';
  }
  return h + '</div></div>';
 }
 async function stkInfoLoad(c){
  if (stkInfC[c]) return;
  try { const r = await fetch('/api/stock/info?c=' + c, {cache: 'no-store'}); const o = await r.json(); if (!o.ok) throw new Error(o.error || '불러오지 못했어요'); stkInfC[c] = o; }
  catch(e){ if (stkInf && stkInf.c === c) stkInf.err = String(e.message || e).slice(0, 60); }
  stkPaint();
 }
 function stkClick(e){
  if (e.target.closest('a[href]')) return;
  const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k, v = b.dataset.v;
  if (k === 'info'){ stkInf = {id: v, c: b.dataset.c}; stkPaint(); stkInfoLoad(b.dataset.c); }
  else if (k === 'infoX'){ stkInf = null; stkPaint(); }
  else if (k === 'sec'){ stkSec = v; localStorage.setItem('orbital_stk_sec', v); stkOpen = ''; stkPaint(); }
  else if (k === 'open'){ stkOpen = stkOpen === v ? '' : v; stkPaint(); }
 }
 /* ---------- v3.294 약점 노트: 문제를 풀다 모르는 문장을 골라 「🤖 AI에게 묻기」 → 답을 보여 주고 약점으로 기억 → 1·3·7·14일 뒤 단답 퀴즈로 다시 묻는다.
    3번 연달아 맞히면 졸업(처음 막혔던 문제를 한 번 더 보여 줌). 기록(r.wk)에 함께 저장되어 동기화·기억 팝업·매시 푸시·아침 브리핑에도 쓰인다. ---------- */
 const WK_IV = [1, 3, 7, 14], WK_GRAD = 3, WK_DAY = 5, WK_DK = 'orbital_wk_day_v1';
 const wkToday = () => dkey(new Date()), wkAdd = n => dkey(addDays(new Date(), n));
 const wkAll = () => realRecs().filter(r => r.wk && !r.wk.gr);
 const wkDue = () => wkAll().filter(r => scRec(r) && (!r.wk.due || r.wk.due <= wkToday())).sort((a, b) => (a.wk.due || '') < (b.wk.due || '') ? -1 : 1);
 const wkDayN = () => { try { const o = JSON.parse(localStorage.getItem(WK_DK) || 'null'); return o && o.d === wkToday() ? o.n | 0 : 0; } catch(e) { return 0; } };
 const wkDayInc = () => { try { localStorage.setItem(WK_DK, JSON.stringify({d: wkToday(), n: wkDayN() + 1})); } catch(e) {} };
 const wkNorm = s => String(s || '').toLowerCase().replace(/\$|\\[a-z]+|[\s·.,()「」'"`~!?:;\[\]{}]/g, '').replace(/ε0|ε_0/g, 'ε₀');
 const wkEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
 const wkMd = (el, t) => { try { renderMd(el, t); } catch(e) { el.textContent = t; } try { renderMath(el); } catch(e) {} };
 /* 지금 보고 있는 화면에서 분류(테마›주제›부제)를 짐작 */
 function wkCat(n){
  try { if (n.closest('.qzov') && wkDq){ const ch = wkDq.ch || {}; return {t: '전기기사', p: ch.p || '', s: ch.s || ''}; } } catch(e) {}
  try { if (n.closest('#mpBackdrop')){ if (mpQz && mpQz.qs && mpQz.qs[mpQz.i]) return {t: mpQz.tn || '', p: mpQz.qs[mpQz.i].pn || '', s: ''}; if (mpTxt) return {t: mpTxt.tn || '', p: mpTxt.pn || '', s: ''}; } } catch(e) {}
  try { if (n.closest('#stBackdrop')){ const qe = n.closest('.st-q'), g = qe && qe.dataset.id ? stQ(qe.dataset.id) : null, l = (g && g.l) || stV.l; if (l) return {t: ST_TN, p: l.p || '', s: l.s || ''}; return {t: ST_TN, p: '', s: ''}; } } catch(e) {}
  try { const ri = n.closest('[data-rid]'), r = ri && recs.find(x => x.id === ri.dataset.rid); if (r && r.cat) return {t: r.cat.t || '', p: r.cat.p || '', s: r.cat.s || ''}; } catch(e) {}
  try { if (typeof galPath !== 'undefined' && galPath.length && galPath[0] !== UNC) return {t: galPath[0] || '', p: galPath[1] || '', s: galPath[2] || ''}; } catch(e) {}
  return {t: themes.some(x => x.name === '전기기사') ? '전기기사' : '', p: '', s: ''};
 }
 function wkCtx(n){
  const box = n.closest('.qz-wr, .st-q, .gcard, [data-rid]') || n.closest('.qzov, .modal, #stM') || n;
  return String(box.innerText || box.textContent || '').replace(/🤖 AI에게 묻기/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1400);
 }
 /* 글자를 고르면 「🤖 AI에게 묻기」 단추를 고른 곳 아래에 띄운다 */
 const wkChip = document.createElement('button'); wkChip.type = 'button'; wkChip.className = 'wk-chip'; wkChip.textContent = '🤖 AI에게 묻기'; wkChip.hidden = true; document.body.append(wkChip);
 let wkSel = null, wkT = 0;
 function wkSelNow(){
  const s = window.getSelection && window.getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return null;
  const t = String(s).replace(/\s+/g, ' ').trim(); if (t.length < 2 || t.length > 300) return null;
  const a = s.anchorNode, n = a && (a.nodeType === 1 ? a : a.parentElement); if (!n || n.closest('input, textarea, [contenteditable="true"], .wk-ov, .bottom-chat')) return null;
  if (!n.closest('.qzov, #mpBackdrop, #stBackdrop, #viewGal, .gov')) return null;
  return {t, n, rc: s.getRangeAt(0).getBoundingClientRect()};
 }
 document.addEventListener('selectionchange', () => { clearTimeout(wkT); wkT = setTimeout(() => {
  if (memoMode()){ wkChip.hidden = true; return; }
  const x = wkSelNow(); if (!x){ if (!wkChip.matches(':active')) { wkChip.hidden = true; wkSel = null; } return; }
  wkSel = x; const vh = window.innerHeight, top = x.rc.bottom + 12 + 44 < vh ? x.rc.bottom + 12 : Math.max(8, x.rc.top - 54);
  wkChip.style.top = top + 'px'; wkChip.style.left = Math.max(8, Math.min(window.innerWidth - 160, x.rc.left)) + 'px'; wkChip.hidden = false;
 }, 220); });
 wkChip.addEventListener('pointerdown', e => e.preventDefault());
 wkChip.addEventListener('click', () => { const x = wkSel; wkChip.hidden = true; wkSel = null; if (!x) return; try { window.getSelection().removeAllRanges(); } catch(e) {} wkAsk(x.t, wkCtx(x.n), wkCat(x.n)); });
 /* 위에 뜨는 창 (문제 창 위에 겹쳐 뜬다) */
 function wkOv(){ let o = $('wkOv'); if (!o){ o = document.createElement('div'); o.id = 'wkOv'; o.className = 'wk-ov'; o.innerHTML = '<div class="wk-box" role="dialog" aria-modal="true"></div>'; o.addEventListener('click', e => { if (e.target === o) wkClose(); }); document.body.append(o); } o.hidden = false; const b = o.firstChild; b.innerHTML = ''; b.scrollTop = 0; return b; }
 function wkClose(){ const o = $('wkOv'); if (o) o.hidden = true; try { if (lvVisible()) renderLv(); } catch(e) {} try { wkFloatHint(); } catch(e) {} }
 const wkB = (cls, t, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'wk-btn ' + cls; b.textContent = t; b.onclick = fn; return b; };
 const wkPrompt = (sel, ctx, more, prev) => '[역할] 당신은 한국 전기기사 필기 공부를 돕는 선생님입니다. 배우는 사람은 외우기보다 추론을 좋아하고, 배운 것을 잘 잊어버립니다.\n\n[지금 보던 문제·화면]\n' + (ctx || '(없음)') + '\n\n[모르는 부분] 「' + sel + '」' + (prev ? '\n\n[앞서 한 설명]\n' + prev.slice(0, 1500) + '\n\n[더 묻는 것] ' + more : '') +
  '\n\n[쓸 것]\n1) 먼저 "왜 그럴까?"를 한 문장으로 던지고, 짧게 추론으로 이끈 뒤 답을 알려 주세요. 5~9문장, 쉬운 한국어. 수식은 $...$ 안에 LaTeX로. 문제의 정답 번호를 그냥 말하지 말고 원리를 설명하세요.\n2) 맨 끝에 아래 세 줄을 꼭 붙이세요(앞에 다른 글자 없이):\n단답질문: 이 내용을 다음에 다시 물을 한 줄 질문. 답이 한두 낱말이나 짧은 식이 되게, 되도록 "왜/무엇이" 추론형으로\n단답정답: 한두 낱말 또는 짧은 식\n같은답: 뜻이 같은 다른 답들을 쉼표로 (없으면 비움)';
 const wkAI = (pr, ms) => aiAsk(pr, 'claude', undefined, {timeout: ms || 60000}).catch(e => { if (e.message === 'NOURL') throw e; return aiAsk(pr, 'groq', undefined, {timeout: ms || 60000}); });
 function wkParse(t){
  let s = String(t || ''); const g = re => { const m = re.exec(s); return m ? m[1].replace(/\*\*/g, '').trim() : ''; };
  const q = g(/^\s*[*#>\-\s]*단답\s*질문\s*[:：]\s*(.+)$/m), a = g(/^\s*[*#>\-\s]*단답\s*정답\s*[:：]\s*(.+)$/m), alt = g(/^\s*[*#>\-\s]*같은\s*답\s*[:：]\s*(.*)$/m);
  s = s.replace(/^\s*[*#>\-\s]*(단답\s*질문|단답\s*정답|같은\s*답)\s*[:：].*$/gm, '').trim();
  return {body: s, q: q.slice(0, 200), a: a.slice(0, 80), alt: alt ? alt.split(/[,，、]/).map(x => x.trim()).filter(Boolean).slice(0, 6) : []};
 }
 function wkSave(sel, ctx, cat, p){
  if (curStore !== 'rec') return null; const now = new Date().toISOString(), qt = ('📌 ' + sel).slice(0, 2000);
  const wk = {q: p.q || '「' + sel.slice(0, 60) + '」은(는) 무엇일까요?', a: p.a, alt: p.alt, box: 0, due: wkAdd(1), st: 0, n: 0, ok: 0, gr: false, ctx: ctx.slice(0, 1500), sel: sel.slice(0, 300), last: ''};
  const a = p.body + '\n\n📌 약점 노트 · 다시 물을 질문: ' + wk.q + (wk.a ? ' → ' + wk.a : '');
  let r = recs.find(x => x.q === qt);
  if (r){ Object.assign(r, {a, wk, updated: now}); recs = [r].concat(recs.filter(x => x !== r)); }
  else { r = {id: uid(), q: qt, a, cat: {t: cat.t || '', p: cat.p || '', s: cat.s || '', d: '', e: '', f: '', g: ''}, eng: 'claude', created: now, updated: now, auto: false, keptId: '', wk}; recs.unshift(r); }
  saveRecs(); try { pushQSig = ''; pushQSync(); } catch(e) {} try { pushSchSig = ''; pushSchSync(); } catch(e) {}
  return r;
 }
 function wkAsk(sel, ctx, cat){
  const b = wkOv(), head = document.createElement('small'); head.className = 'wk-pos'; head.textContent = '🤖 「' + sel.slice(0, 50) + (sel.length > 50 ? '…' : '') + '」'; b.append(head);
  const ans = document.createElement('div'); ans.className = 'wk-ans'; ans.textContent = '🤖 생각하는 중이에요… 10~20초쯤'; b.append(ans);
  const foot = document.createElement('div'); foot.className = 'wk-row'; foot.append(wkB('', '닫기', wkClose)); b.append(foot);
  wkAI(wkPrompt(sel, ctx)).then(r => {
   if (!ans.isConnected) return; const p = wkParse(r.answer); wkMd(ans, p.body || '(답이 비어 있어요)');
   const rec = wkSave(sel, ctx, cat, p);
   const nb = document.createElement('div'); nb.className = 'wk-note';
   nb.innerHTML = '<b>📌 약점 노트에 넣었어요</b><div class="wk-sub">내일 단답형으로 다시 물어볼게요 · 맞힐수록 3일 → 7일 → 14일로 띄엄띄엄, 3번 연달아 맞히면 졸업</div><div class="wk-next">내일 나올 질문: <b></b></div>';
   nb.querySelector('.wk-next b').textContent = (rec && rec.wk.q) || p.q || '(질문을 못 만들었어요)'; try { renderMath(nb); } catch(e) {}
   if (!rec) nb.innerHTML = '<b>메모를 보는 중이라 약점 노트에는 넣지 않았어요</b>';
   foot.before(nb); foot.innerHTML = '';
   try { if (rec){ const c = rec.cat || {}, same = realRecs().filter(r => r.wk && r.cat && r.cat.t === c.t && r.cat.p === c.p && (!c.s || r.cat.s === c.s)).length, nm0 = c.s || c.p;   /* v3.295: 같은 주제를 3번 넘게 물으면 기초 수업 권하기 */
    if (same >= 3 && nm0){ const les = mpLesFor({tn: c.t, pn: c.p, src: rec.id}); const tip = document.createElement('div'); tip.className = 'wk-note wk-tip'; tip.innerHTML = '<b></b><div class="wk-sub">같은 곳에서 여러 번 막히면 기초부터 한 번 보는 게 빨라요</div>'; tip.firstChild.textContent = '🧱 「' + nm0 + '」에서 ' + same + '번째 물어봤어요 · 기초 수업 다시 볼까요?';
     if (les){ const r0 = document.createElement('div'); r0.className = 'wk-row'; r0.append(wkB('primary', '📚 ' + (les.day ? les.day + '일째 ' : '') + les.t, () => { wkClose(); try { if (mpShown()) mpClose(); } catch(e) {} try { if ($('stBackdrop').style.display === 'flex') stCloseModal(); } catch(e) {} stLesson(les); })); tip.append(r0); }
     nb.after(tip); } } } catch(e) {}
   foot.append(wkB('primary', '문제로 돌아가기', wkClose), wkB('', '더 묻기', () => {
    if (b.querySelector('.wk-more')) return; const f = document.createElement('form'); f.className = 'wk-more'; f.innerHTML = '<input type="text" placeholder="더 궁금한 것을 적어 주세요" maxlength="300"><button type="submit" class="wk-btn primary">보내기</button>';
    f.onsubmit = ev => { ev.preventDefault(); const v = f.querySelector('input').value.trim(); if (!v) return; const add = document.createElement('div'); add.className = 'wk-ans'; add.textContent = '🤖 생각하는 중이에요…'; f.before(add); f.querySelector('input').value = '';
     wkAI(wkPrompt(sel, ctx, v, p.body)).then(r2 => { const p2 = wkParse(r2.answer); wkMd(add, '**Q. ' + v + '**\n\n' + p2.body); if (rec){ rec.a = (rec.a + '\n\n---\nQ. ' + v + '\n' + p2.body).slice(0, 12000); rec.updated = new Date().toISOString(); saveRecs(); } }, e => { add.textContent = '답을 받지 못했어요 · ' + String(e.message || e).slice(0, 80); }); };
    foot.before(f); f.querySelector('input').focus(); }));
  }, e => { if (!ans.isConnected) return; ans.textContent = '답을 받지 못했어요 · ' + (e.message === 'NOURL' ? 'AI 연결 주소가 없어요' : String(e.message || e).slice(0, 100)); foot.prepend(wkB('primary', '다시 묻기', () => wkAsk(sel, ctx, cat))); });
 }
 /* 단답 퀴즈: 오늘 다시 물을 약점을 하나씩 (하루 5개, 더 풀기 가능) */
 function wkQuiz(only){
  let list = only ? realRecs().filter(r => r.wk && !r.wk.gr && only.includes(r.id)) : wkDue(); const cap = only ? list.length : Math.max(0, WK_DAY - wkDayN());
  if (!only && list.length && !cap) list = list.slice(0, WK_DAY); else list = list.slice(0, cap || list.length);
  if (!list.length){ toast(wkAll().length ? '📌 오늘 다시 물을 약점은 다 풀었어요' : '📌 아직 약점 노트가 비어 있어요 · 문제를 풀다 모르는 글자를 길게 눌러 골라 보세요', 5000); return; }
  let i = 0;
  const one = () => {
   const r = list[i]; if (!r){ wkClose(); toast('📌 약점 단답 퀴즈를 마쳤어요', 3500); return; }
   const w = r.wk, b = wkOv(); const head = document.createElement('small'); head.className = 'wk-pos'; head.textContent = '📌 약점 단답 퀴즈 · ' + (i + 1) + ' / ' + list.length; b.append(head);
   const qq = document.createElement('div'); qq.className = 'wk-q'; qq.textContent = w.q; try { renderMath(qq); } catch(e) {} b.append(qq);
   const src = document.createElement('div'); src.className = 'wk-sub'; const d0 = new Date(r.created); src.textContent = (d0.getMonth() + 1) + '/' + d0.getDate() + ' ' + ((r.cat && (r.cat.s || r.cat.p)) || '문제') + '를 풀다 물어본 것'; b.append(src);
   const f = document.createElement('form'); f.className = 'wk-ansf'; f.innerHTML = '<input type="text" placeholder="한두 낱말로 적어 보세요" maxlength="120" autocomplete="off">'; b.append(f);
   const row = document.createElement('div'); row.className = 'wk-row'; b.append(row);
   const st = document.createElement('div'); st.className = 'wk-sub'; st.textContent = w.st ? '맞힘 ' + w.st + '번 연속 · ' + (WK_GRAD - w.st) + '번 더 맞히면 약점에서 졸업 🎓' : '3번 연달아 맞히면 약점에서 졸업 🎓'; b.append(st);
   const inp = f.querySelector('input'); setTimeout(() => { try { inp.focus(); } catch(e) {} }, 80);
   const mark = ok => {
    const now = new Date().toISOString(); w.n++; w.last = wkToday(); wkDayInc();
    if (ok){ w.ok++; w.st++; w.box = Math.min(w.box + 1, WK_IV.length - 1); w.due = wkAdd(WK_IV[w.box]); if (w.st >= WK_GRAD && !w.ctx) w.gr = true; }   /* v3.295: 처음 막혔던 문제가 있으면 그 문제를 다시 보고 나서 졸업 */
    else { w.st = 0; w.box = 0; w.due = wkAdd(1); }
    r.updated = now; saveRecs(); try { pushQSig = ''; pushQSync(); } catch(e) {}
   };
   const show = (ok, mine) => {
    f.remove(); row.innerHTML = ''; st.remove(); mark(ok);
    const res = document.createElement('div'); res.className = 'wk-res ' + (ok ? 'ok' : 'no');
    res.textContent = (ok ? '⭕ 맞았어요' : mine ? '❌ 아쉬워요' : '🤷 괜찮아요, 다시 볼게요') + (mine ? ' · 내 답: ' + mine : '') + '\n정답: ' + (w.a || '(아래 설명)') + '\n' + (w.gr ? '🎓 3번 연달아 맞혀서 약점에서 졸업했어요!' : ok && w.st >= WK_GRAD ? '3번 연달아 맞혔어요! 졸업 전에 처음 막혔던 문제를 한 번 더 볼게요' : ok ? '다음은 ' + WK_IV[w.box] + '일 뒤에 물어볼게요' : '내일 다시 물어볼게요'); try { renderMath(res); } catch(e) {} b.append(res);
    const det = document.createElement('details'); det.className = 'wk-det'; det.innerHTML = '<summary>설명 다시 보기</summary><div></div>'; wkMd(det.lastChild, String(r.a || '').replace(/\n*📌 약점 노트 · 다시 물을 질문:.*$/m, '')); b.append(det);
    if (ok && !w.gr && w.st >= WK_GRAD && w.ctx){ const g = document.createElement('div'); g.className = 'wk-note'; g.innerHTML = '<b>🧩 처음 막혔던 문제예요 · 이제 풀 수 있나요?</b><div class="wk-ctx"></div><div class="wk-row"></div>'; g.children[1].textContent = w.ctx.slice(0, 900); try { renderMath(g); } catch(e) {}
     g.lastChild.append(wkB('primary', '✔ 이제 풀 수 있어요 · 졸업', () => { w.gr = true; r.updated = new Date().toISOString(); saveRecs(); g.lastChild.innerHTML = '🎓 약점에서 졸업했어요!'; }), wkB('', '아직 헷갈려요', () => { w.st = 1; w.box = 0; w.due = wkAdd(3); r.updated = new Date().toISOString(); saveRecs(); g.lastChild.innerHTML = '괜찮아요 · 3일 뒤에 다시 물어볼게요'; })); b.append(g); }
    const r2 = document.createElement('div'); r2.className = 'wk-row'; r2.append(wkB('primary', i + 1 < list.length ? '다음 ▶' : '마치기', () => { i++; one(); })); if (!ok && mine) r2.append(wkB('', '맞은 걸로 치기', () => { w.st = Math.max(0, w.st); w.box = 0; mark(true); w.n--; toast('맞은 걸로 고쳤어요'); i++; one(); })); b.append(r2);
   };
   const check = () => {
    const v = inp.value.trim(); if (!v){ inp.focus(); return; }
    const nv = wkNorm(v), cands = [w.a].concat(w.alt || []).map(wkNorm).filter(Boolean);
    if (cands.some(c => c === nv || (nv.length >= 2 && (c.includes(nv) || nv.includes(c))))) { show(true, v); return; }
    if (!cands.length){ show(false, v); return; }
    row.innerHTML = ''; const wait = document.createElement('div'); wait.className = 'wk-sub'; wait.textContent = '🤖 뜻이 맞는지 보는 중이에요…'; row.append(wait); inp.disabled = true;
    wkAI('전기기사 공부 단답 퀴즈를 채점해 주세요. 낱말이 달라도 뜻이 맞으면 맞음입니다.\n질문: ' + w.q + '\n정답: ' + w.a + (w.alt && w.alt.length ? '\n같은 답: ' + w.alt.join(', ') : '') + '\n학생 답: ' + v + '\n\n「맞음」 또는 「틀림」 한 낱말만 쓰세요.', 20000)
     .then(x => show(/맞음/.test(String(x.answer)) && !/틀림/.test(String(x.answer)), v), () => { row.innerHTML = ''; wait.remove(); const res = document.createElement('div'); res.className = 'wk-res'; res.textContent = '정답: ' + w.a + '\n내 답과 뜻이 같나요?'; b.insertBefore(res, row); row.append(wkB('primary', '⭕ 맞았어요', () => { res.remove(); show(true, v); }), wkB('', '❌ 틀렸어요', () => { res.remove(); show(false, v); })); });
   };
   f.onsubmit = ev => { ev.preventDefault(); check(); };
   row.append(wkB('primary', '확인', check), wkB('', '🤷 모르겠음', () => show(false, '')));
  };
  one();
 }
 /* 레벨 탭 카드 */
 function wkLvCard(){
  const all = wkAll(); if (!all.length) return null; const due = wkDue().length, done = wkDayN();
  const c = mpEl('div', 'mp-ml lv-wk'); c.append(mpEl('span', '', '📌 약점 단답 퀴즈 · ' + (due ? '오늘 ' + Math.min(due, Math.max(WK_DAY - done, 0) || due) + '개' : '오늘 몫 끝') + ' · 노트 ' + all.length + '개'));
  const a = mpEl('span', 'mp-act'); a.append(mpBtn('chip on', due ? '풀기' : '더 풀기', () => due ? wkQuiz() : wkQuiz(all.slice(0, 5).map(r => r.id)))); c.append(a); return c;
 }
 function wkFloatHint(){}
 window.addEventListener('keydown', e => { if (e.key === 'Escape'){ const o = $('wkOv'); if (o && !o.hidden) wkClose(); } });
})();
