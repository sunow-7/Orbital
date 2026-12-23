# 예비 주소(GitHub Pages) → 원래 주소로 내용 옮기기 점검. 두 주소를 로컬 서버로 흉내 냄 (바깥에 접속하지 않음)
# 먼저: bash tests/serve_local.sh  (빈 저장소에서 시작해야 함)
import asyncio, json, mimetypes, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__)); from common import device, CHROME, H, PW
GH, CF, ROOT = 'https://sunow-7.github.io', 'https://orbital.sunow.workers.dev', os.path.join(os.path.dirname(__file__), '..')
rec = lambda i: {'id': i, 'q': i, 'a': '', 'updated': '2026-12-10T00:00:00.000Z', 'created': '2026-12-10T00:00:00.000Z'}
async def main():
    res = []
    def check(n, c): res.append(bool(c)); print('✔' if c else '✖', n)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        A = await device(b, 'PC'); await A.evaluate("r => { localStorage.setItem('orbital_recs_v3', JSON.stringify([r])); localStorage.setItem('orbital_mthemes_v1', JSON.stringify([{name:'주식', topics:[]}])); }", rec('pc1')); await A.wait_for_timeout(6000)
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}); await ctx.add_init_script("try{localStorage.setItem('orbital_test','1')}catch(e){}")
        async def gh(r):
            f = r.request.url.split('?')[0][len(GH + '/Orbital/'):] or 'index.html'; q = os.path.join(ROOT, f)
            await (r.fulfill(path=q, content_type=mimetypes.guess_type(q)[0] or 'text/plain') if os.path.isfile(q) else r.fulfill(status=404))
        async def cf(r):
            x = r.request; hd = {k: v for k, v in (await x.all_headers()).items() if not k.startswith(':') and k not in ('host', 'origin', 'referer')}
            o = await ctx.request.fetch(H + x.url[len(CF):], method=x.method, headers=hd, data=x.post_data_buffer, max_redirects=0)
            if o.status in (301, 302, 303): # 가로챈 응답으로는 쿠키·이동을 직접 흉내
                sc = o.headers.get('set-cookie', '')
                if sc: n, v = sc.split(';')[0].split('=', 1); await ctx.add_cookies([{'name': n, 'value': v, 'url': CF}])
                return await r.fulfill(status=200, content_type='text/html', body='<script>location.replace(%s)</script>' % json.dumps(o.headers['location'].replace(H, '')))
            await r.fulfill(response=o)
        await ctx.route(GH + '/**', gh); await ctx.route(CF + '/**', cf)
        P = await ctx.new_page(); errs = []; P.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await P.goto(GH + '/Orbital/'); await P.evaluate("r => { localStorage.setItem('orbital_recs_v3', JSON.stringify([r])); localStorage.setItem('orbital_mthemes_v1', JSON.stringify([{name:'수학', topics:[]},{name:'음악', topics:[]}])); }", rec('ph1')); await P.reload(); await P.wait_for_timeout(1500)
        await P.click('#tabMemo'); await P.wait_for_timeout(500); await P.locator('.stk-go').scroll_into_view_if_needed(); await P.screenshot(path='/tmp/bring.png')
        check('예비 주소: 원래 주소로 가는 버튼이 보임', '원래 주소' in await P.inner_text('.stk-go'))
        async with ctx.expect_page() as w: await P.click('.stk-go')
        N = await w.value; msgs = []; N.on('pageerror', lambda e: errs.append(str(e)[:200]))
        N.on('dialog', lambda d: (msgs.append(d.message), asyncio.ensure_future(d.accept())))
        await N.wait_for_selector('input[type=password]'); await N.fill('input[type=password]', PW); await N.click('button'); await N.wait_for_timeout(16000)
        g = lambda pg, k, f: pg.evaluate("([k,f]) => (JSON.parse(localStorage.getItem(k)||'[]')).map(x=>x[f]).sort()", [k, f])
        check('물어본 뒤 옮김', any('옮길까요' in m for m in msgs)); print(msgs, N.url)
        check('기록이 합쳐짐', {'pc1', 'ph1'} <= set(await g(N, 'orbital_recs_v3', 'id')))
        check('폴더가 합쳐짐', await g(N, 'orbital_mthemes_v1', 'name') == ['수학', '음악', '주식'])
        await N.click('#tabMemo'); await N.wait_for_timeout(500); await N.locator('#galBody').get_by_text('주식', exact=True).first.click(); await N.wait_for_timeout(1500)
        check('원래 주소에서 리그가 열림', '조건식 리그' in await N.inner_text('#stkCard'))
        await A.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await A.wait_for_timeout(5000)
        check('PC에도 폰 기록이 옴', {'pc1', 'ph1'} <= set(await g(A, 'orbital_recs_v3', 'id')))
        check('페이지 오류 없음', not errs); print(errs); await b.close()
    sys.exit(0 if all(res) else 1)
asyncio.run(main())
