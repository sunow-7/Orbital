// 「갈림길」 화면 점검. 먼저: node tests/rel_check.mjs /tmp/rel.json && bash tests/serve_local.sh   (캡처: /tmp/rel_*.png)
const { chromium } = require('playwright'), fs = require('fs'), V = JSON.parse(fs.readFileSync('/tmp/rel.json'));
(async () => {
 let bad = 0; const ok = (n, c, x) => { console.log((c ? '✔ ' : '✖ ') + n + (c ? '' : ' → ' + JSON.stringify(x))); if (!c) bad++; };
 const b = await chromium.launch(), ctx = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2}), pg = await ctx.newPage(), errs = []; pg.setDefaultTimeout(8000); pg.on('pageerror', e => errs.push(String(e)));
 await ctx.addInitScript(() => { try { localStorage.setItem('orbital_test', '1'); } catch(e) {} });
 const H = 'http://127.0.0.1:8787', clock = async d => { await ctx.addInitScript(t => { const D = Date, k = t - D.now(); window.Date = class extends D { constructor(...a){ a.length ? super(...a) : super(D.now() + k); } static now(){ return D.now() + k; } }; }, Date.parse(d + '+09:00')); };
 await pg.goto(H + '/login'); await pg.fill('input[type=password]', 'test-pass-1234'); await pg.click('button'); await pg.waitForLoadState('load'); await pg.waitForTimeout(1000);
 await pg.evaluate(() => localStorage.setItem('orbital_mthemes_v1', JSON.stringify([{name: '종목선별', topics: []}])));
 const C = pg.locator('#stkCard'), enter = async (tab, list) => { await pg.reload(); await pg.waitForTimeout(1200); await pg.click('#tabMemo'); await pg.waitForTimeout(700); if (list) return; await pg.addStyleTag({content: '#toast,#bottomBar{display:none!important}'}); await pg.getByText('종목선별', {exact: true}).first().click(); await pg.waitForTimeout(1200); await C.locator('[data-k=sec][data-v=' + tab + ']').click(); await pg.waitForTimeout(300); };
 const wide = () => pg.evaluate(() => Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll('#stkCard *')].map(e => Math.ceil(e.getBoundingClientRect().right))));
 await clock('2026-12-29T20:00:00'); await enter('', 1); let t = await pg.locator('#galBody').innerText(); ok('관심 첫 화면에 「풀리는 날」이 없음', !/풀리는 날|풀려요/.test(t) && t.includes('종목선별'), t);
 await enter('f'); t = await C.innerText(); ok('실제 서버: 갈림길 다섯, 예측, 아직 실제 없음', ['팔면 돈이 남는다', '붙잡는 것이 있다', '팔아도 남지 않는다', '투자회사의 묶음이 풀린다', '아직 정하지 않았다', '비슷한 회사보다 그날 더 내린다', '51곳 59건'].every(x => t.includes(x)) && t.split('아직 마감한 곳이 없어요').length === 6, t);
 ok('값이 없으면 지어내지 않음', !/\d%p|[+−]\d/.test(t.replace('−4.1~0.0%', '')) && /기다림\s+12월 30일\s+기다림/.test(t), t.slice(0, 500)); ok('옆으로 안 넘침', await wide() <= 390, await wide()); await C.screenshot({path: '/tmp/rel_wait.png'});
 for (const i of [1, 2, 3, 4]) await C.locator('[data-r="' + i + '"]').click(); ok('다 펼치면 59줄', await C.locator('.rel-t .n').count() === 59, await C.locator('.rel-t .n').count()); ok('다 펼쳐도 안 넘침', await wide() <= 390, await wide());
 /* 지난 뒤 */
 const q = JSON.parse(JSON.stringify(V)); await pg.route('**/api/evt/r', r => r.fulfill({json: q})); await clock('2026-12-31T17:00:00'); await enter('f'); t = await C.innerText();
 ok('예측 옆에 실제, 구입·마감·현재', t.includes('1건이 지났고, 그날 시장보다 3.7%p 낮았어요.') && /아이티아이즈\s+유상증자 20\.8%\s+그날 시장보다 −3\.7%p\s+1,000\s+1,000\s+−4\.2%\s+12월 30일\s+1,000\s+−4\.2%\s+−4\.2%\s+시장\s+−0\.5%/.test(t) && t.includes('산 것으로 친 8곳은 지금 평균 −0.5%') && !/맞았|틀렸/.test(t), t.slice(0, 900));
 await C.locator('[data-r="2"]').click(); t = await C.innerText(); ok('거래가 없던 날과 못 산 곳', /뉴온[^]*?거래 없음\s+12월 30일/.test(t) && /큐로홀딩스\s+유상증자 11\.1%\s+거래 없음/.test(t), t.slice(0, 1800)); await C.screenshot({path: '/tmp/rel_past.png'});
 /* 비싼 주식과 큰 등락도 한 화면에 */
 const big = JSON.parse(JSON.stringify(q)); for (const c in big.q) Object.assign(big.q[c], {px: 1086000, r: -12.3, b: {p: 1186000}}); big.rows.forEach(x => { x.res = {d: x.d, p: 1086000, v: -12.3, r: -12.3, ir: -10.5, x: -11.8, mk: '코스닥'}; });
 await pg.unroute('**/api/evt/r'); await pg.route('**/api/evt/r', r => r.fulfill({json: big})); await enter('f'); ok('비싼 주식도 안 넘침', await wide() <= 390 && await pg.evaluate(() => [...document.querySelectorAll('.rel-t')].every(t => t.getBoundingClientRect().right <= t.parentElement.getBoundingClientRect().right - 8)), await wide()); await C.locator('.rel-f').first().screenshot({path: '/tmp/rel_big.png'});
 /* 종목선별 표시: 포트폴리오에서 온 것·미래의 후보·조건식의 산 종목이 목록에 있을 때 */
 await pg.unroute('**/api/evt/r'); await pg.route('**/api/evt/r', r => r.fulfill({json: {...q, rows: [...q.rows, {d: '2027-01-05', c: '010120', n: 'LS ELECTRIC', k: '유상증자', a: '더', p: '9.3', w: '<img src=x onerror=window.bad=1>', res: null}]}}));
 const st = await pg.evaluate(() => fetch('/api/stock').then(r => r.json())), sid = (st.st || st).sets.find(s => s.sec === 'd' && s.res && s.on).id;
 await pg.route('**/api/stock', async r => { const o = await (await r.fetch()).json(), S = o.st || o; S.open = [{id: 'x1', sid, c: '027040', n: '서울전자통신', st: 'open', sd: '2026-12-29', ed: '2026-12-29', ep: 2560, now: 0, left: 1}, {id: 'x2', sid, c: '005930', n: '삼성전자', st: 'open', sd: '2026-12-29', ed: '2026-12-29', ep: 100, now: 0, left: 1}]; await r.fulfill({json: o}); });
 await enter('i'); const K = C; t = await K.innerText(); ok('투자 한 칸에 모두', ['포트폴리오에서 온 것', '낡은 전력망', '미래 후보 8곳', '밤 넘기기', '한방 1판', '하룻밤', '1년쯤'].every(x => t.includes(x)), t); await K.locator('[data-k=open]').first().click(); t = await K.innerText();
 ok('산 종목: 목록에 있는 것만 표시', /서울전자통신 ?20일 뒤 풀림/.test(t) && !/삼성전자 ?\d+일/.test(t), t); await K.screenshot({path: '/tmp/rel_stk.png'});
 await K.locator('tr[data-c="027040"]').click(); await pg.waitForTimeout(500); ok('종목 창에 한 줄 설명', (await pg.locator('#stkPop').innerText()).includes('지금 주식의 14.6%만큼 새 주식이 풀려요')); await pg.locator('#stkPop .stk-x').click();
 await K.locator('[data-p=open]').first().click(); t = await K.innerText(); ok('살 후보: 사기 전에 표시와 설명', /5일 뒤 풀림/.test(t) && t.includes('1월 5일(5일 뒤)에 지금 주식의 9.3%만큼'), t); ok('종목선별도 안 넘침', await wide() <= 390, await wide()); await K.screenshot({path: '/tmp/rel_cand.png'});
 await K.locator('[data-f=cands]').click(); ok('미래 후보를 펼치면 지켜보기', await K.locator('[data-f=watch]').count() === 13 && await wide() <= 390, [await K.locator('[data-f=watch]').count(), await wide()]); await K.locator('[data-f=watch]').first().click(); await pg.waitForTimeout(700); ok('지켜보면 같은 칸에 나옴', (await K.innerText()).includes('이벤트에서 온 후보')); await K.locator('[data-f=cands]').click();
 await K.locator('[data-k=sec][data-v=f]').click(); await pg.evaluate(() => { document.documentElement.dataset.mode = 'dark'; }); await K.screenshot({path: '/tmp/rel_dark.png'});
 ok('글자는 글자로, 페이지 오류 없음', !errs.length && !await pg.evaluate(() => !!window.bad), errs); await b.close(); process.exit(bad ? 1 : 0);
})();
