# 「미래」와 종목선별 후보 화면 점검. 먼저: node tests/fut_check.mjs /tmp/fut.json && bash tests/serve_local.sh   (캡처: /tmp/fut_*.png)
import asyncio, json, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__)); from common import H, PW, CHROME
V = json.load(open('/tmp/fut.json'))
async def main():
    res = []
    def check(n, c): res.append(bool(c)); print('✔' if c else '✖', n)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        await ctx.add_init_script("try{localStorage.setItem('orbital_test','1')}catch(e){}"); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(H + '/login'); await pg.fill('input[type=password]', PW); await pg.click('button'); await pg.wait_for_load_state('load'); await pg.wait_for_timeout(1200)
        await pg.evaluate("localStorage.setItem('orbital_mthemes_v1', JSON.stringify([{name:'이벤트별주가',topics:[]},{name:'종목선별',topics:[]}]))")
        async def enter(name):
            await pg.reload(); await pg.wait_for_timeout(1200); await pg.click('#tabMemo'); await pg.wait_for_timeout(400); await pg.get_by_text(name, exact=True).first.click(); await pg.wait_for_timeout(1300); await pg.add_style_tag(content='#toast,#bottomBar{display:none!important}')
        async def shot(n, box):
            await pg.wait_for_timeout(250); w = await pg.evaluate("s=>[document.documentElement.scrollWidth, ...[...document.querySelectorAll(s+' *')].filter(e=>!e.closest('svg')).map(e=>Math.ceil(e.getBoundingClientRect().right))].reduce((a,b)=>Math.max(a,b))", box)
            small = await pg.evaluate("s=>[...document.querySelectorAll(s+' [data-f]')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<40).map(b=>b.innerText+b.getBoundingClientRect().height)", box)
            check(f'{n}: 옆으로 안 넘침, 단추 크기', w <= 390 and not small); (w > 390 or small) and print(w, small); await pg.locator(box).screenshot(path=f'/tmp/fut_{n}.png')
        E, S = '#evtCard', '#stkCard'; C, K = pg.locator(E), pg.locator(S)
        await enter('이벤트별주가'); t = await C.inner_text(); check('실제 서버: 첫 장이 미래, 단기부터', '미래는 어떻게 될까' in t and '나라의 전력 계획' in t and '65%' in t and '주가가 오를 확률이 아니에요' in t)
        await pg.click(E + ' [data-f=h][data-v="2"]'); check('장기로 바꾸기', '반도체 변압기' in await C.inner_text())
        await pg.locator(E + ' [data-f=watch]').first.click(); await pg.wait_for_timeout(700); check('지켜보기가 저장됨', '보는 중' in await C.inner_text())
        await enter('종목선별'); check('단기 칸에는 없음', '이벤트에서 온 후보' not in await K.inner_text()); await pg.click(S + ' [data-k=sec][data-v=y1]'); check('장타 칸에 넘어옴', '이벤트에서 온 후보' in await K.inner_text() and '효성중공업' in await K.inner_text())
        await pg.locator(S + ' [data-f=open]').first.click(); await pg.locator(S + ' [data-f=buy]').click(); await pg.wait_for_timeout(700); check('가상 매입이 저장됨', '종가에 삼' in await K.inner_text())
        await pg.route('**/api/evt/f', lambda r: r.fulfill(json=V))
        await enter('이벤트별주가'); await shot('p0', E); await pg.click(E + ' [data-f=h][data-v="1"]'); await shot('p1', E); await pg.click(E + ' [data-f=h][data-v="2"]'); await shot('p2', E); await pg.click(E + ' .evt-nav [data-v=chk]'); await shot('chk', E)
        t = await C.inner_text(); check('점검: 둘을 따로', '미래를 맞혔나' in t and '주가로 벌었나' in t)
        await enter('종목선별'); await pg.click(S + ' [data-k=sec][data-v=y1]'); L = pg.locator(S + ' [data-f=open]'); check('장타 칸에 중기·장기 셋', await L.count() == 3); await shot('s0', S)
        await pg.locator(S + ' [data-f=open]', has_text='LS').click(); await shot('s1', S); t = await K.inner_text(); check('살 때: 확인된 것과 안 된 것을 가름', '확인된 것' in t and '아직 확인 안 된 것' in t and '언제 샀는지를 기록' in t)
        await pg.locator(S + ' [data-f=open]', has_text='뉴로메카').click(); check('위험에 걸리면 알림', '피하는 쪽이 나았어요' in await K.inner_text()); await pg.locator(S + ' [data-f=open]', has_text='HD건설기계').click(); await shot('s2', S)
        x = json.loads(json.dumps(V)); x['f'][0]['t'] = x['f'][0]['s'][0]['n'] = '<img src=x onerror=window.bad=1>'; V.clear(); V.update(x); await enter('이벤트별주가'); check('글자는 글자로', '<img' in await C.inner_text() and not await pg.evaluate('!!window.bad'))
        await pg.evaluate("document.documentElement.dataset.mode='dark'"); await shot('dark', E)
        check('페이지 오류 없음', not errs); print(errs[:3]); await b.close()
    sys.exit(0 if all(res) else 1)
asyncio.run(main())
