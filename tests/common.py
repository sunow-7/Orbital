import asyncio, os
H = 'http://127.0.0.1:8787'; PW = 'test-pass-1234'
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
async def device(browser, name, w=390, h=844):
    """로그인한 기기 하나. pg.errs 에 페이지 오류가 쌓인다."""
    ctx = await browser.new_context(viewport={'width': w, 'height': h}); await ctx.add_init_script("try{localStorage.setItem('orbital_test','1')}catch(e){}"); pg = await ctx.new_page()
    pg.errs = []; pg.name = name
    pg.on('pageerror', lambda e: pg.errs.append(str(e)[:200]))
    pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
    await pg.goto(H + '/login'); await pg.fill('input[type=password]', PW); await pg.click('button')
    await pg.wait_for_load_state('load'); await pg.wait_for_timeout(1500)
    return pg
