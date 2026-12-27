# 클로드가 보낸 고침 점검: 그 기록의 답만 바뀜, 예전 답 남기기, 못 찾거나 둘이면 그대로, 남기기에 실패하면 안 바꿈
# 먼저: bash tests/serve_local.sh
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__)); from common import device, CHROME
from orbauth import connect
async def main():
    res = []
    def check(n, c): res.append(bool(c)); print('✔' if c else '✖', n)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox']); pg = await device(b, '폰'); tok = connect()['access_token']
        async def send(q, a):
            r = await pg.evaluate("([t, a]) => fetch('/mcp', {method: 'POST', headers: {Authorization: 'Bearer ' + t}, body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'tools/call', params: {name: 'orbital_save_record', arguments: a}})}).then(r => r.json())", [tok, {'theme': '시험', 'topic': '가', 'question': q, 'answer': a}])
            assert not r['result'].get('isError'), r
        async def pull(): await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(3000)
        got = lambda: pg.evaluate("Object.fromEntries(JSON.parse(localStorage.getItem('orbital_recs_v3')).filter(r => r.cat && r.cat.t === '시험').map(r => [r.q, r.a]))")
        left = lambda: pg.evaluate("fetch('/api/inbox').then(r => r.json()).then(o => o.items.length * 100 + o.fixes.length)")
        base = {'시험선이란?': '옛답1', '긴 문제가 하나 있다. 값은?': '옛답2', '같은 앞부분 하나': '옛답3', '같은 앞부분 둘': '옛답4', '매설 시험선이란?': '옛답5'}
        for q, a in base.items(): await send(q, a)
        await pull(); check('보통 기록은 예전처럼 들어옴', await got() == base)
        olds = []; pg.on('request', lambda r: olds.append(r.post_data_json) if r.url.endswith('/api/inbox') and r.method == 'POST' else None)
        await pg.route('**/api/inbox', lambda r: r.fulfill(status=500) if r.request.method == 'POST' else r.continue_())
        await send('✏ 고침: 시험선이란?', '새답1'); await pull()
        check('예전 답을 못 남기면 바꾸지 않고 기다림', await got() == base and await left() == 1)
        await pg.unroute('**/api/inbox'); olds.clear()
        await send('✏ 고침: 긴 문제가 하나 있다', '새답2'); await send('✏ 고침: 같은 앞부분', '틀림'); await send('✏ 고침: 없는 기록이에요', '틀림'); await pull()
        want = dict(base, **{'시험선이란?': '새답1', '긴 문제가 하나 있다. 값은?': '새답2'})
        check('그 기록만 바뀌고 새 기록은 안 생김', await got() == want)
        kept = [x['a'] for o in olds if 'old' in o for x in o['old']]
        check('바꾸기 전에 예전 답을 남김', sorted(kept) == ['옛답1', '옛답2'] and 'old' in olds[0]); check('받은 것은 비워짐', await left() == 0)
        await pg.reload(); await pg.wait_for_timeout(4000); check('다시 열어도 그대로', await got() == want)
        check('페이지 오류 없음', not pg.errs); print(pg.errs, await got() if not all(res) else ''); await b.close()
    print(sum(res), '/', len(res)); sys.exit(0 if all(res) else 1)
asyncio.run(main())
