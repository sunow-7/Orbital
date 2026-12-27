# 「인생 포트폴리오에서 온 것」 화면 점검. 먼저: node tests/pf_check.mjs /tmp/pf.json && bash tests/serve_local.sh   (캡처: /tmp/pf_*.png)
import asyncio, json, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__)); from common import H, PW, CHROME
V = json.load(open('/tmp/pf.json')); F = json.load(open('/tmp/pf.json.first'))
async def main():
    res = []
    def check(n, c): res.append(bool(c)); print('✔' if c else '✖', n)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        await ctx.add_init_script("try{localStorage.setItem('orbital_test','1')}catch(e){}"); pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(H + '/login'); await pg.fill('input[type=password]', PW); await pg.click('button'); await pg.wait_for_load_state('load'); await pg.wait_for_timeout(1200)
        await pg.evaluate("localStorage.setItem('orbital_mthemes_v1', JSON.stringify([{name:'종목선별',topics:[]}]))")
        S = '#stkCard'; K = pg.locator(S)
        async def enter(sec):
            await pg.reload(); await pg.wait_for_timeout(1200); await pg.click('#tabMemo'); await pg.wait_for_timeout(400); await pg.get_by_text('종목선별', exact=True).first.click(); await pg.wait_for_timeout(1500); await pg.add_style_tag(content='#toast,#bottomBar{display:none!important}'); await pg.click(f'{S} [data-k=sec][data-v={sec}]'); await pg.wait_for_timeout(300)
        async def shot(n):
            await pg.wait_for_timeout(250); w = await pg.evaluate("s=>[document.documentElement.scrollWidth, ...[...document.querySelectorAll(s+' *')].map(e=>Math.ceil(e.getBoundingClientRect().right))].reduce((a,b)=>Math.max(a,b))", S)
            small = await pg.evaluate("s=>[...document.querySelectorAll(s+' [data-p]')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<40).map(b=>b.innerText+b.getBoundingClientRect().height)", S)
            check(f'{n}: 옆으로 안 넘침, 단추 크기', w <= 390 and not small); (w > 390 or small) and print(w, small); await K.screenshot(path=f'/tmp/pf_{n}.png')
        await enter('d'); t = await K.inner_text(); check('실제 서버: 단타는 없음, 조건식은 그대로', '지금 살 관심 이벤트가 없어요' in t and '실적 8개, 관심 0개, 종류를 모르는 것 2개' in t and '밤 넘기기' in t); await shot('d0')
        await pg.click(S + ' [data-k=sec][data-v=y1]'); t = await K.inner_text(); check('실제 서버: 장타에 전력망, 조건식 그대로', '낡은 전력망' in t and '지켜보기 6, 너무 이름 2, 늦음 1' in t and '한방 1판' in t)
        await pg.locator(S + ' [data-p=open]').first.click(); t = await K.inner_text(); check('사기 단추 없음, 까닭 보임', '가상으로 사기' not in t and '관심 단계를 먼저 확인' in t and '추천이 아니에요' in t)
        await pg.route('**/api/evt/p', lambda r: r.fulfill(json=F)); await enter('y1'); await pg.locator(S + ' [data-p=open]').first.click(); await shot('y0')
        await pg.unroute('**/api/evt/p'); await pg.route('**/api/evt/p', lambda r: r.fulfill(json=V))
        await enter('d'); await pg.locator(S + ' [data-p=open]').first.click(); t = await K.inner_text(); check('산 것: 파는 선', '파는 선' in t and '최고 종가에서 20% 내림' in t and '50% 오름' in t and '가상 돈 1,000만 원이' in t); await shot('d1')
        await pg.click(S + ' [data-p=ask]'); check('한 번 더 묻기', '정말 모두 팔기' in await K.inner_text())
        await enter('y1'); await pg.locator(S + ' [data-p=open]').first.click(); check('실적: 팔 조건과 팔기', '팔 조건' in await K.inner_text() and '가상으로 팔기' in await K.inner_text()); await shot('y1')
        x = json.loads(json.dumps(V)); x['w'][0]['n'] = x['ev'][0]['t'] = '<img src=x onerror=window.bad=1>'; V.clear(); V.update(x); await enter('y1'); check('글자는 글자로', '<img' in await K.inner_text() and not await pg.evaluate('!!window.bad'))
        await pg.evaluate("document.documentElement.dataset.mode='dark'"); await shot('dark')
        check('페이지 오류 없음', not errs); print(errs[:3]); await b.close()
    sys.exit(0 if all(res) else 1)
asyncio.run(main())
