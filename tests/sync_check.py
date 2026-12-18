# 동기화 점검: 기기 두 개(PC·폰)를 흉내 내 추가·동시수정·수정 반영·처음 연결 기기 보존을 확인
# 먼저: bash tests/serve_local.sh  (서버를 새로 띄운 직후에 실행 — 빈 저장소에서 시작해야 함)
import asyncio, os, sys, time
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__)); from common import device, CHROME, H, PW
RK = 'orbital_recs_v3'
T = lambda s: time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime(time.time() + s))
rec = lambda i, t: {'id': i, 'q': i, 'a': '', 'updated': t, 'created': t}
async def ids(pg): return sorted(x['id'] for x in await pg.evaluate(f"JSON.parse(localStorage.getItem('{RK}')||'[]')"))
async def add(pg, r): await pg.evaluate("([k,r]) => { const a = JSON.parse(localStorage.getItem(k)||'[]'); a.push(r); localStorage.setItem(k, JSON.stringify(a)); }", [RK, r])
async def poke(pg): await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
async def main():
    res = []
    def check(name, cond): res.append(cond); print(('✔' if cond else '✖'), name)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        A = await device(b, 'PC'); await A.evaluate("k => localStorage.setItem(k, '[]')", RK); await A.wait_for_timeout(6000)
        await add(A, rec('a1', T(0))); await A.wait_for_timeout(5500)
        B = await device(b, '폰'); await B.wait_for_timeout(5000)
        check('PC 추가 → 폰 처음 열기에 반영', await ids(B) == ['a1'])
        await add(B, rec('b1', T(1))); await B.wait_for_timeout(5500); await poke(A); await A.wait_for_timeout(4000)
        check('폰 추가 → PC 복귀 시 반영', await ids(A) == ['a1', 'b1'])
        await add(A, rec('a2', T(2))); await add(B, rec('b2', T(2))); await A.wait_for_timeout(9000)
        for _ in range(2): await poke(A); await poke(B); await A.wait_for_timeout(5500)
        want = ['a1', 'a2', 'b1', 'b2']
        check('동시 추가 → 양쪽 모두 합쳐짐', await ids(A) == want and await ids(B) == want)
        await B.evaluate("([k,t]) => { const a = JSON.parse(localStorage.getItem(k)); const x = a.find(x=>x.id==='a1'); x.a='수정됨'; x.updated=t; localStorage.setItem(k, JSON.stringify(a)); }", [RK, T(30)])
        await B.wait_for_timeout(5500); await poke(A); await A.wait_for_timeout(4000)
        check('폰에서 수정 → PC에 수정본', await A.evaluate("k => JSON.parse(localStorage.getItem(k)).find(x=>x.id==='a1').a", RK) == '수정됨')
        ctx = await b.new_context(); await ctx.add_init_script("try{localStorage.setItem('orbital_test','1')}catch(e){}"); C = await ctx.new_page(); C.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await C.goto(H + '/login'); await C.evaluate("k => localStorage.setItem(k, JSON.stringify([{id:'c1',q:'c1',a:'',updated:'2026-01-01T00:00:00.000Z'}]))", RK)
        await C.fill('input[type=password]', PW); await C.click('button'); await C.wait_for_load_state('load'); await C.wait_for_timeout(9000)
        check('데이터 있는 새 기기 → 덮어쓰지 않고 합침', 'c1' in await ids(C) and 'a1' in await ids(C))
        check('페이지 오류 없음', not A.errs and not B.errs)
        await b.close()
    sys.exit(0 if all(res) else 1)
asyncio.run(main())
