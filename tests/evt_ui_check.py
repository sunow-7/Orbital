# 이벤트별주가 화면 점검. 먼저: node tests/evt_check.mjs /tmp/evv/ && bash tests/serve_local.sh   (캡처: /tmp/evt_*.png)
import asyncio, json, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__)); from common import H, PW, CHROME
V = [json.load(open(f'/tmp/evv/{i}.json')) for i in range(6)]
# 흉내 낸 지수는 0%라 시장 z가 없다: 화면을 보려고 넣는다
for e in V[4]['ev']:
    z = (e.get('px') or {}).get('z')
    if z: z['k'] = {'k': {'1': .4, '5': 1.2, '20': .3}}; z['r']['k'] = [((i * 7) % 11 - 5) / 3 for i in range(20)]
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
            if name == '이벤트별주가': await pg.click('#evtCard .evt-nav [data-v=main]'); await pg.wait_for_timeout(200)   # 첫 장은 「미래」(fut_ui_check.py)
        async def shot(n):
            await pg.wait_for_timeout(200); w = await pg.evaluate("[document.documentElement.scrollWidth, ...[...document.querySelectorAll('#evtCard *')].filter(e=>!e.closest('svg')).map(e=>Math.ceil(e.getBoundingClientRect().right))].reduce((a,b)=>Math.max(a,b),0)")
            small = await pg.evaluate("[...document.querySelectorAll('#evtCard button')].filter(b=>b.getBoundingClientRect().height<40).map(b=>b.innerText)")
            check(f'{n}: 옆으로 안 넘침, 단추 크기', w <= 390 and not small); (w > 390 or small) and print(w, small); await C.screenshot(path=f'/tmp/evt_{n}.png')
        tab = lambda t: pg.click(f'#evtCard .evt-nav [data-v={t}]')
        card = lambda: C.locator('.evt-card .evt-gr .btn').first; await enter(); check('실제 서버로 첫 장이 열림', '위냐, 아래냐' in await C.inner_text() and await C.locator('.evt-card').count() == 2 and 'z는 시세를 다시 받으면' in await C.inner_text()); await shot('1')
        t = await C.inner_text(); check('기준과 척도에 주석', all(x in t for x in ('국채보다 잘 버는 회사예요', '평소 흔들리던 폭의 몇 배', '둘 다 오를 종목을 알려 주지는 않아요')) and '물가' not in t and 'PER' not in t and await C.locator('.evt-nt details').count() == 2); await C.locator('.evt-nt summary').nth(1).click(); await C.locator('.evt-nt summary').nth(0).click(); t = await C.inner_text(); check('누르면 식·경계값·출처·한계', all(x in t for x in ('ln(끝 종가', '±2.62', '103번째 시험', '매수 신호가 아니에요', '오를지, 비싼지는 말해 주지 않아요'))); await shot('note')
        await card().click(); await shot('2'); t = await C.inner_text(); check('종목을 누르면 이벤트 내용으로', all(x in t for x in ('어떤 이벤트인가', '왜 움직이나', '1차', '2차', '3차', 'HD건설기계에 있었던 다른 이벤트')) and await C.locator('.evt-nav [aria-current]').inner_text() == '이벤트')
        t = await C.inner_text(); check('종목 화면: 기준은 국채 금리, 척도는 z', '국채 10년' in t and '척도: HD건설기계' in t and await C.locator('.evt-rs .me').count() == 1 and '영업이익률' not in t and 'PER' not in t and '물가' not in t)
        await C.locator('.evt-old summary').click(); await C.locator('.evt-hp').first.click(); await pg.wait_for_timeout(700); check('일어난 갈래만 남음', await C.locator('polyline.k').count() == 1 and '되돌리기' in await C.inner_text()); await shot('2h')
        await C.locator('.evt-back').click(); check('뒤로 가면 종목 장', '위냐, 아래냐' in await C.inner_text())
        await card().click(); await C.get_by_text('되돌리기').click(); await pg.wait_for_timeout(700); check('되돌리면 다시 셋', await C.locator('polyline.k').count() == 3)
        await C.locator('button.evt-w[data-k=stock]').nth(1).click(); check('종목의 이벤트들', '전진건설로봇에 있었던 이벤트' in await C.inner_text()); await C.locator('.evt-back').click(); await C.locator('.evt-back').click(); check('뒤로 두 번이면 종목 장', '위냐, 아래냐' in await C.inner_text() and await C.locator('.evt-card').count() == 2)
        for t in ('ev', 'chk', 'fix'): await tab(t); await shot(t)
        await enter('종목선별'); check('종목선별 폴더에는 안 나옴', await C.count() == 0 and await pg.locator('#stkCard').count() == 1)
        k = [0]; await pg.route('**/api/evt**', lambda r: r.continue_() if '/api/evt/f' in r.request.url else r.fulfill(json=V[k[0]]))
        k[0] = 1; await enter(); check('시작 전 이벤트는 빈 선', '시세가 나오면' in await C.inner_text()); await shot('m1'); await tab('ev'); sd = []; pg.on('request', lambda r: sd.append(r.post_data) if r.url.endswith('/api/evt/side') else None); await C.locator('.evt-sd .u').first.click(); await pg.wait_for_timeout(300); check('위를 고르면 저장을 부름', sd and json.loads(sd[0])['side'] == 'u'); await pg.click('[data-k=edO]'); await pg.fill('#evEd', '다라부품은 빼 줘'); await shot('mev')
        k[0] = 2; await enter(); await shot('m2'); await tab('chk'); await shot('mchk'); k[0] = 3; await enter(); await tab('chk'); await shot('mchk3'); await tab('fix'); await shot('mfix')
        k[0] = 4; await enter(); await shot('g1'); await C.locator('.evt-card:has(rect) .evt-gr .btn').first.click(); await shot('g2')
        check('실제 선은 위 빨강·아래 파랑, 1·5·20거래일의 z와 괄호', await C.locator('.evt-l polyline.po').count() == 2 and await C.locator('.evt-l path.bx').count() == 3 and await C.locator('.evt-z3 > div').count() == 3 and await C.locator('.evt-rd').count() > 1 and await C.locator('.evt-tr polyline').count() == 2 and '일이 시장과 같은 쪽' in await C.inner_text() and '닮은' not in await C.inner_text())
        check('기대 곡선 자리: 합격 전에는 안 그림', '수식을 찾고 있어요' in await C.inner_text()); m = json.loads(json.dumps(V[4])); m['model'] = {'v': 1, 'ok': 1}; [t.update(cur=[{'nm': a, 'p': p, 'y': [k * n / 60 for n in range(61)]} for a, p, k in (('환희', 30, 20), ('시큰둥', 40, 0), ('공포', 30, -15))]) for t in m['types']]; V.append(m); k[0] = len(V) - 1; await enter(); await C.locator('.evt-card:has(rect) .evt-gr .btn').first.click(); check('합격하면 세 곡선을 그림', '환희' in await C.inner_text() and '수식 1판' in await C.inner_text()); await shot('model'); k[0] = 4; await enter()
        await tab('chk'); await shot('g3')
        await enter(); await pg.evaluate("document.documentElement.dataset.mode='dark'"); await shot('dark')
        k[0] = 1
        x = json.loads(json.dumps(V[1])); x['ev'][-1]['t'] = x['ev'][-1]['br'][0] = '<img src=x onerror=window.bad=1>'; V[1] = x; await enter(); check('적은 글자가 그대로 글자로 나옴', await pg.evaluate("!window.bad") and '<img' in await C.inner_text())
        n = json.loads(json.dumps(V[5])); n['news']['list'][0]['t'] = '<img src=x onerror=window.bad=1>'; V.append(n); k[0] = len(V) - 1; await enter(); await tab('ev'); t = await C.inner_text(); await shot('news')
        check('뉴스 후보: 1순위·2순위·넘어가도 좋음, 글자는 글자로', all(x in t for x in ('1순위 후보', '2순위 후보', '넘어가도 좋음', '처음 나온 때', '순위는 AI의 추측')) and '<img' in t and not await pg.evaluate("!!window.bad"))
        rq = []; pg.on('request', lambda r: rq.append(r.post_data) if r.method == 'POST' and '/api/evt/add' in r.url else None); await C.locator('[data-k=addp]').first.click(); await pg.wait_for_timeout(400); check('누르면 그 후보로 이벤트를 적음', rq and json.loads(rq[0]) == {'pk': n['news']['list'][0]['id']})
        check('페이지 오류 없음', not errs); print(errs[:3]); await b.close()
    sys.exit(0 if all(res) else 1)
asyncio.run(main())
