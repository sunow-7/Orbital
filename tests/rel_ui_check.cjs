// 「풀리는 날」 화면 점검. 먼저: node tests/rel_check.mjs /tmp/rel.json && bash tests/serve_local.sh   (캡처: /tmp/rel_*.png)
const { chromium } = require('playwright'), fs = require('fs'), V = JSON.parse(fs.readFileSync('/tmp/rel.json'));
(async () => {
 let bad = 0; const ok = (n, c, x) => { console.log((c ? '✔ ' : '✖ ') + n + (c ? '' : ' → ' + JSON.stringify(x))); if (!c) bad++; };
 const b = await chromium.launch(), ctx = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2}), pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
 await ctx.addInitScript(() => { try { localStorage.setItem('orbital_test', '1'); } catch(e) {} });
 const H = 'http://127.0.0.1:8787', clock = async d => { await ctx.addInitScript(t => { const D = Date, k = t - D.now(); window.Date = class extends D { constructor(...a){ a.length ? super(...a) : super(D.now() + k); } static now(){ return D.now() + k; } }; }, Date.parse(d + '+09:00')); };
 await pg.goto(H + '/login'); await pg.fill('input[type=password]', 'test-pass-1234'); await pg.click('button'); await pg.waitForLoadState('load'); await pg.waitForTimeout(1000);
 await pg.evaluate(() => localStorage.setItem('orbital_mthemes_v1', JSON.stringify([{name: '종목선별', topics: []}])));
 const C = pg.locator('#relCard'), enter = async () => { await pg.reload(); await pg.waitForTimeout(1200); await pg.click('#tabMemo'); await pg.waitForTimeout(900); await pg.addStyleTag({content: '#toast,#bottomBar{display:none!important}'}); };
 const wide = () => pg.evaluate(() => Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll('#relCard *, #stkCard *')].map(e => Math.ceil(e.getBoundingClientRect().right))));
 await clock('2026-12-29T20:00:00'); await enter(); let t = await C.innerText(); ok('실제 서버: 접힌 한 줄', /내일 3곳이 풀려요\. 「더 내림」으로 적은 곳: 아이티아이즈/.test(t) && !t.includes('날짜별로'), t); await pg.screenshot({path: '/tmp/rel_closed.png'});
 await C.locator('[data-r=open]').click(); t = await C.innerText(); ok('펼치면 더 9줄, 모두 59줄, 해석', /적은 9줄/.test(t) && /모두 59줄/.test(t) && t.includes('지금 주식의 20.8%만큼 새 주식이 풀려요. 비슷한 회사보다 그날 뚜렷이 더 내릴') && t.includes('살 종목 목록이 아니고'), t.slice(0, 400));
 ok('첫 날만 펼쳐짐', await C.locator('details[open]').count() === 1); ok('옆으로 안 넘침', await wide() <= 390, await wide()); await pg.addStyleTag({content: 'nav,header{position:static!important}'}); await C.screenshot({path: '/tmp/rel_open.png'});
 await C.locator('details').evaluateAll(L => L.forEach(x => { x.open = true; })); ok('줄 수가 맞음', await C.locator('details .evt-w').count() === 59, await C.locator('details .evt-w').count()); ok('다 펼쳐도 안 넘침', await wide() <= 390);
 /* 지난 뒤 */
 const q = JSON.parse(JSON.stringify(V)); await pg.route('**/api/evt/r', r => r.fulfill({json: q})); await clock('2026-12-31T17:00:00'); await enter(); await C.locator('[data-r=open]').click(); t = await C.innerText();
 ok('지난 날: 실제 등락과 시장 차이, 맞음·틀림은 없음', t.includes('실제로는 그날 −4.2%, 코스닥 −0.5%. 시장보다 3.7%p 낮았어요.') && t.includes('지난 날') && t.includes('「더 내림」 9건 중 1건이 지났고') && !/맞았|틀렸/.test(t), t.slice(-900));
 await C.locator('summary', {hasText: '12월 30일'}).click(); t = await C.innerText(); ok('거래가 없던 날', t.includes('12월 30일에는 거래가 없었어요')); await C.screenshot({path: '/tmp/rel_past.png'});
 /* 종목선별 표시: 포트폴리오에서 온 것·미래의 후보·조건식의 산 종목이 목록에 있을 때 */
 await pg.unroute('**/api/evt/r'); await pg.route('**/api/evt/r', r => r.fulfill({json: {...q, rows: [...q.rows, {d: '2027-01-05', c: '010120', n: 'LS ELECTRIC', k: '유상증자', a: '더', p: '9.3', w: '<img src=x onerror=window.bad=1>', res: null}]}}));
 const st = await pg.evaluate(() => fetch('/api/stock').then(r => r.json())), sid = (st.st || st).sets.find(s => s.sec === 'd' && s.res && s.on).id;
 await pg.route('**/api/stock', async r => { const o = await (await r.fetch()).json(), S = o.st || o; S.open = [{id: 'x1', sid, c: '027040', n: '서울전자통신', st: 'open', sd: '2026-12-29', ed: '2026-12-29', ep: 2560, now: 0, left: 1}, {id: 'x2', sid, c: '005930', n: '삼성전자', st: 'open', sd: '2026-12-29', ed: '2026-12-29', ep: 100, now: 0, left: 1}]; await r.fulfill({json: o}); });
 await enter(); await pg.getByText('종목선별', {exact: true}).first().click(); await pg.waitForTimeout(1500); const K = pg.locator('#stkCard'); await K.locator('[data-k=open]').first().click(); t = await K.innerText();
 ok('산 종목: 목록에 있는 것만 표시', /서울전자통신 ?20일 뒤 풀림/.test(t) && !/삼성전자 ?\d+일/.test(t), t); await K.screenshot({path: '/tmp/rel_stk.png'});
 await K.locator('tr[data-c="027040"]').click(); await pg.waitForTimeout(500); ok('종목 창에 한 줄 설명', (await pg.locator('#stkPop').innerText()).includes('지금 주식의 14.6%만큼 새 주식이 풀려요')); await pg.locator('#stkPop .stk-x').click();
 await K.locator('[data-k=sec][data-v=y1]').click(); await pg.waitForTimeout(500); await K.locator('[data-p=open]').first().click(); t = await K.innerText(); ok('살 후보: 사기 전에 표시와 설명', /5일 뒤 풀림/.test(t) && t.includes('1월 5일(5일 뒤)에 지금 주식의 9.3%만큼'), t); ok('종목선별도 안 넘침', await wide() <= 390, await wide()); await K.screenshot({path: '/tmp/rel_cand.png'});
 await pg.evaluate(() => { document.documentElement.dataset.mode = 'dark'; }); await K.screenshot({path: '/tmp/rel_dark.png'});
 ok('글자는 글자로, 페이지 오류 없음', !errs.length && !await pg.evaluate(() => !!window.bad), errs); await b.close(); process.exit(bad ? 1 : 0);
})();
