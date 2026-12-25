# 이벤트별주가 화면 점검. 먼저: node tests/evt_check.mjs /tmp/evv/ && bash tests/serve_local.sh   (캡처: /tmp/evt_*.png)
import asyncio, json, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__)); from common import H, PW, CHROME
V = [json.load(open(f'/tmp/evv/{i}.json')) for i in range(4)]
async def main():
    res = []
    def check(n, c): res.append(bool(c)); print('✔' if c else '✖', n)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        await ctx.add_init_script("try{localStorage.setItem('orbital_test','1')}catch(e){}"); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(H + '/login'); await pg.fill('input[type=password]', PW); await pg.click('button'); await pg.wait_for_load_state('load'); await pg.wait_for_timeout(1200)
        await pg.evaluate("localStorage.setItem('orbital_mthemes_v1', JSON.stringify([{name:'이벤트별주가',topics:[]},{name:'종목선별',topics:[]}]))")
        C = pg.locator('#evtCard')
        async def enter(name='이벤트별주가'):
            await pg.reload(); await pg.wait_for_timeout(1200); await pg.click('#tabMemo'); await pg.wait_for_timeout(400); await pg.get_by_text(name, exact=True).first.click(); await pg.wait_for_timeout(900); await pg.add_style_tag(content='#toast,#bottomBar{visibility:hidden!important}')
        async def shot(n):
            await pg.wait_for_timeout(200); w = await pg.evaluate("[document.documentElement.scrollWidth, ...[...document.querySelectorAll('#evtCard *')].filter(e=>!e.closest('svg')).map(e=>Math.ceil(e.getBoundingClientRect().right))].reduce((a,b)=>Math.max(a,b),0)")
            small = await pg.evaluate("[...document.querySelectorAll('#evtCard button')].filter(b=>b.getBoundingClientRect().height<40).map(b=>b.innerText)")
            check(f'{n}: 옆으로 안 넘침, 단추 크기', w <= 390 and not small); (w > 390 or small) and print(w, small); await C.screenshot(path=f'/tmp/evt_{n}.png')
        tab = lambda t: pg.click(f'#evtCard .evt-nav [data-v={t}]')
        await enter(); check('실제 서버로 첫 장이 열림', '오늘은 뚜렷한 종목이 없어요' in await C.inner_text() and await C.locator('svg').count() == 2); await pg.screenshot(path='/tmp/evt_whole.png'); await shot('1')
        await C.locator('.evt-card').first.click(); await shot('2'); check('둘째 장에 이벤트들', '있었던 이벤트' in await C.inner_text())
        await C.locator('button.evt-w').first.click(); await shot('3'); t3 = await C.inner_text(); check('셋째 장에 1·2·3차', all(f'{i}차' in t3 for i in (1, 2, 3)))
        await C.locator('.evt-back').click(); check('뒤로 가면 종목 장', '있었던 이벤트' in await C.inner_text()); await C.locator('.evt-back').click()
        for t in 'PDCA': await tab(t); await shot(t)
        await enter('종목선별'); check('종목선별 폴더에는 안 나옴', await C.count() == 0 and await pg.locator('#stkCard').count() == 1)
        k = [0]; await pg.route('**/api/evt**', lambda r: r.fulfill(json=V[k[0]]))
        k[0] = 1; await enter(); check('40% 넘으면 맨 위로', '확률이 높은 종목 1개' in await C.inner_text()); await shot('m1'); await tab('P'); await pg.click('[data-k=edO]'); await pg.fill('#evEd', '다라부품은 빼 줘'); await shot('mP')
        k[0] = 2; await enter(); await tab('D'); await shot('mD'); k[0] = 3; await enter(); await tab('C'); await shot('mC'); await tab('A'); await shot('mA')
        k[0] = 1; await enter(); await pg.evaluate("document.documentElement.dataset.mode='dark'"); await shot('dark'); await tab('C'); await shot('darkC')
        x = json.loads(json.dumps(V[1])); x['ev'][-1]['t'] = '<img src=x onerror=window.bad=1>'; V[1] = x; k[0] = 1; await enter(); check('적은 글자가 그대로 글자로 나옴', await pg.evaluate("!window.bad") and '<img' in await C.inner_text())
        check('페이지 오류 없음', not errs); print(errs[:3]); await b.close()
    sys.exit(0 if all(res) else 1)
asyncio.run(main())
