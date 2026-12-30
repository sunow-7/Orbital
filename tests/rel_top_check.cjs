// 갈림길 종목을 누르면 이름이 제자리에 있고 아래로 펼쳐지는지. 먼저: bash tests/serve_local.sh
const { chromium } = require('playwright');
(async () => {
 const b = await chromium.launch(), ctx = await b.newContext({viewport: {width: 390, height: 700}, hasTouch: true, isMobile: true}), pg = await ctx.newPage();
 await ctx.addInitScript(() => { try { localStorage.setItem('orbital_test', '1'); } catch(e) {} });
 const H = 'http://127.0.0.1:8787'; await pg.goto(H + '/login'); await pg.fill('input[type=password]', 'test-pass-1234'); await pg.click('button'); await pg.waitForLoadState('load'); await pg.waitForTimeout(1000);
 await pg.evaluate(() => localStorage.setItem('orbital_mthemes_v1', JSON.stringify([{name: '종목선별', topics: []}]))); await pg.reload(); await pg.waitForTimeout(1200); await pg.click('#tabMemo'); await pg.waitForTimeout(700); await pg.getByText('종목선별', {exact: true}).first().click(); await pg.waitForTimeout(1200);
 const C = pg.locator('#stkCard'); await C.locator('[data-k=sec][data-v=f]').click(); await pg.waitForTimeout(800); for (const i of [2,3]) await C.locator('[data-r="' + i + '"]').click();
 const G = await C.locator('.rel-t .n').evaluateAll(L => L.map(x => x.parentNode.dataset.g)); console.log('rows', G.length);
 const top = g => C.locator('tr[data-g="' + g + '"] .n').evaluate(x => Math.round(x.getBoundingClientRect().top)); let bad = 0;
 const go = async (n, g, scroll) => { if (scroll) await C.locator('tr[data-g="' + g + '"] .n').evaluate(x => x.scrollIntoView({block: 'center'})); await pg.waitForTimeout(300); const a = await top(g); await C.locator('tr[data-g="' + g + '"] .n button').evaluate(x => x.click()); await pg.waitForTimeout(60); const m = await top(g); await pg.waitForTimeout(1500); const z = await top(g); if (Math.abs(z - a) > 2 || Math.abs(m - a) > 2) bad++; console.log(n, a, '→', m, '→', z); };
 await go('첫 종목', G[8], 1); await go('아래 종목(위에 것이 닫힘)', G[10], 1); await go('위 종목', G[5], 1); await go('다시 눌러 닫기', G[5]); await go('마지막 종목', G[G.length - 1], 1); await go('그 위', G[G.length - 2], 1); await go('첫 줄', G[0], 1);
 { const h = C.locator('.rel-h[data-r="3"]'); await h.evaluate(x => x.scrollIntoView({block: 'center'})); const y = () => h.evaluate(x => Math.round(x.getBoundingClientRect().top)), a = await y(); await h.evaluate(x => x.click()); await pg.waitForTimeout(400); const z = await y(); if (Math.abs(z - a) > 2) bad++; console.log('묶음 접기', a, '→', z); }
 await b.close(); process.exit(bad ? 1 : 0);
})();
