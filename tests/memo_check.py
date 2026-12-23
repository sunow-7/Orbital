# 관심 탭 점검: 폴더 합치기 · 예전 잠금(암호문) 풀기 · 주식 리그 바로 열기
# 먼저: bash tests/serve_local.sh  (빈 저장소에서 시작해야 함)
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__)); from common import device, CHROME
MR, MT = 'orbital_mrecs_v1', 'orbital_mthemes_v1'
LOCK = '''async ([pw, recs, themes]) => { const E = new TextEncoder(), b = u => btoa(String.fromCharCode(...new Uint8Array(u))), salt = crypto.getRandomValues(new Uint8Array(16));
 const base = await crypto.subtle.importKey('raw', E.encode(pw), 'PBKDF2', false, ['deriveKey']), key = await crypto.subtle.deriveKey({name:'PBKDF2', salt, iterations:1000, hash:'SHA-256'}, base, {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
 const enc = async o => { const iv = crypto.getRandomValues(new Uint8Array(12)); return {iv: b(iv), ct: b(await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, E.encode(JSON.stringify(o))))}; };
 const S = (k, v) => localStorage.setItem(k, JSON.stringify(v));
 S('orbital_mrecs_v1', {enc:1, ...await enc(recs)}); S('orbital_mthemes_v1', {enc:1, ...await enc(themes)}); S('orbital_memolock_v1', {v:1, salt: b(salt), iter:1000, check: await enc('orbital-ok')}); }'''
rec = lambda i, t, p='': {'id': i, 'q': i, 'a': '', 'cat': {'t': t, 'p': p, 's': ''}, 'eng': 'none', 'updated': '2026-12-10T00:00:00.000Z', 'created': '2026-12-10T00:00:00.000Z'}
get = lambda pg, k: pg.evaluate("k => JSON.parse(localStorage.getItem(k) || 'null')", k)
async def names(pg): return sorted(t['name'] for t in (await get(pg, MT) or []))
async def poke(pg): await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
async def sync(*ps):
    for _ in range(3):
        for p in ps: await poke(p)
        await ps[0].wait_for_timeout(5000)
async def main():
    res = []
    def check(n, c): res.append(bool(c)); print('✔' if c else '✖', n)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        A, B = await asyncio.gather(device(b, 'PC'), device(b, '폰'))
        await A.wait_for_timeout(2000)
        add = "([k, n]) => { const a = JSON.parse(localStorage.getItem(k) || '[]'); a.push({name: n, topics: []}); localStorage.setItem(k, JSON.stringify(a)); }"
        await asyncio.gather(A.evaluate(add, [MT, '주식']), B.evaluate(add, [MT, '음악'])); await A.wait_for_timeout(5000); await sync(A, B)
        check('두 기기에서 만든 폴더가 모두 남음', await names(A) == await names(B) == ['음악', '주식'])
        # 폰이 예전 방식으로 잠겨 있는 상태
        await B.evaluate(LOCK, ['old-pass-1', [rec('m1', '수학')], [{'name': '수학', 'topics': []}]]); await B.reload(); await B.wait_for_timeout(1500)
        await B.click('#tabMemo'); await B.wait_for_timeout(500)
        check('잠긴 기기도 비밀번호 없이 관심이 열리고 카드가 보임', await B.locator('.memo-box').count() == 1 and await B.locator('.stk-go').count() + await B.get_by_text('주식', exact=True).count() > 0)
        await B.wait_for_timeout(4500); await sync(A, B)
        await A.click('#tabMemo'); await A.wait_for_timeout(500)
        check('암호문이 다른 기기에도 보관됨', len(await get(A, 'orbital_memobox_v1') or []) == 1 and await get(A, 'orbital_memolock_v1') is None)
        await B.click('#tabSch'); await B.click('#tabMemo'); await B.fill('.memo-box input', 'wrong'); await B.click('.memo-box button'); await B.wait_for_timeout(1500)
        check('틀린 비밀번호면 그대로', len(await get(B, 'orbital_memobox_v1')) == 1)
        await B.fill('.memo-box input', 'old-pass-1'); await B.click('.memo-box button'); await B.wait_for_timeout(2000)
        check('풀면 내용이 합쳐지고 카드가 사라짐', [x['id'] for x in await get(B, MR)] == ['m1'] and '수학' in await names(B) and await B.locator('.memo-box').count() == 0)
        await B.wait_for_timeout(4500); await sync(A, B); await A.click('#tabMemo'); await A.wait_for_timeout(500)
        check('다른 기기에서도 다시 안 물음', [x['id'] for x in await get(A, MR) or []] == ['m1'] and '수학' in await names(A) and await A.locator('.memo-box').count() == 0)
        # 주식 폴더가 없는 기기
        await A.evaluate("k => localStorage.setItem(k, JSON.stringify([{name:'수학',topics:[]}]))", MT); await A.reload(); await A.wait_for_timeout(1500); await A.click('#tabMemo'); await A.wait_for_timeout(400)
        await A.screenshot(path='/tmp/memo_root.png'); await A.click('.stk-go'); await A.wait_for_timeout(1500)
        check('주식 폴더가 없어도 리그가 바로 열림', await A.locator('#stkCard').count() == 1 and '조건식 리그' in await A.inner_text('#stkCard'))
        check('잠금 버튼 없음', await A.locator('.glock').count() == 0)
        check('페이지 오류 없음', not A.errs and not B.errs); print(A.errs, B.errs)
        await b.close()
    sys.exit(0 if all(res) else 1)
asyncio.run(main())
