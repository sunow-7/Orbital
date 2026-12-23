# 행사 날짜 찾기 점검: 이름만 적은 일정 → 찾아서 등록·되돌리기·학교 고르기·못 찾음 (서버 답은 흉내), 클로드가 넣은 일정 받기
# 먼저: bash tests/serve_local.sh
import asyncio, json, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__)); from common import device, CHROME, H
S = lambda c, n, a: {'office': 'F10', 'code': c, 'name': n, 'addr': a}
A1, A2 = S('1000001', '광주가나중학교', '광주광역시 서구 가나로 1'), S('1000002', '가나중학교', '대전광역시 중구 가나로 2')
SRC = {'title': '나이스 학사일정 「졸업식」', 'uri': ''}
async def main():
    res = []; asked = []
    def check(n, c): res.append(bool(c)); print('✔' if c else '✖', n)
    async def gas(route):
        o = json.loads(route.request.post_data or '{}')
        if o.get('action') != 'findEvent': return await route.fulfill(json={'err': 'x'})
        asked.append(o); q = o['q']
        if '없는' in q: r = {'found': False, 'why': '학사일정에 아직 올라오지 않았어요'}
        elif '축제' in q: r = {'found': True, 'sure': False, 'date': '2099-05-02', 'time': '10:00', 'place': '가나공원', 'src': {'title': '축제 안내', 'uri': 'https://example.com/'}}
        elif '오류' in q: r = {'err': '나이스 응답 500'}
        else:
            s = A2 if (o.get('school') or {}).get('code') == A2['code'] else A1
            r = {'found': True, 'sure': True, 'date': '2099-01-09' if s is A2 else '2099-01-07', 'place': s['name'] + ' · ' + s['addr'], 'school': s, 'schools': [A1 if s is A2 else A2], 'src': SRC}
        await route.fulfill(json=r)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox']); pg = await device(b, '폰'); pg.set_default_timeout(6000)
        await pg.route('**/api/gas', gas); await pg.click('#tabSch')
        sch = lambda: pg.evaluate("JSON.parse(localStorage.getItem('orbital_schedules_v1') || '[]').filter(s => !s.id.startsWith('lib-')).map(s => [s.title, s.date, s.time])")
        async def put(t): await pg.fill('#barInput', t); await pg.wait_for_timeout(150); pv = await pg.inner_text('#preview'); await pg.click('#barSend'); await pg.wait_for_timeout(500); return pv
        today = lambda: pg.evaluate("document.getElementById('goToday').click()")
        card = lambda: pg.inner_text('#evCard')
        btn = lambda t: pg.locator('#evCard button', has_text=t).first.click()
        pv = await put('가나중학교 졸업식'); await pg.wait_for_timeout(700); await pg.screenshot(path='/tmp/ev1.png')
        check('이름만 적으면 찾아서 등록', '찾아서 등록' in pv and ['가나중학교 졸업식', '2099-01-07', ''] in await sch() and '가나로 1' in await card())
        await btn('다른 학교'); await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/ev2.png'); await btn('가나중학교'); await pg.wait_for_timeout(500)
        check('다른 학교로 바꾸면 하나만 남음', await sch() == [['가나중학교 졸업식', '2099-01-09', '']])
        await btn('되돌리기'); await pg.wait_for_timeout(200); check('되돌리기', await sch() == [] and await pg.locator('#evCard').is_hidden())
        await today()
        await put('가나중 졸업식 10시 등록해줘'); check('시각을 적으면 함께 등록', await sch() == [['가나중 졸업식', '2099-01-07', '10:00']]); await btn('되돌리기'); await today()
        await put('가나중학교 졸업식'); await put('나다중학교 졸업식'); check('찾은 날로 옮겨 간 뒤에도 이어서 찾음', len(asked) >= 5 and asked[-1]['q'] == '나다중학교 졸업식'); await btn('되돌리기')
        await pg.evaluate("document.querySelectorAll('#dayList .e-body')[0].click()"); await pg.click('#mDelete'); await today()
        await put('가나 축제'); check('확실하지 않으면 먼저 물어봄', await sch() == [] and '맞나요' in await card()); await btn('이 날로'); await pg.wait_for_timeout(200)
        check('누르면 등록', await sch() == [['가나 축제', '2099-05-02', '10:00']]); await btn('되돌리기'); await today()
        await put('없는중학교 졸업식'); check('못 찾으면 등록하지 않고 알림', await sch() == [] and '아직 올라오지' in await card())
        await put('오류중학교 졸업식'); check('오류 이유와 다시 찾기', '500' in await card() and '다시 찾기' in await card()); await btn('📅'); await pg.wait_for_timeout(200)
        check('그냥 오늘로 등록', [x[0] for x in await sch()] == ['오류중학교 졸업식'])
        n = len(asked)
        for t in ['내일 가나중학교 졸업식', '3시 치과', '매주 월요일 운동', '하고 싶은 일 정리', '엄마 생일', '시 축제 준비']: await put(t); await today()
        check('보통 일정은 찾지 않고 바로 등록', len(asked) == n and len(await sch()) == 7)
        await put('가나중학교 졸업식 참석, 점심 예약(식당)'); check('문장 속 학교 행사도 찾고 제목은 그대로', asked[-1]['q'] == '가나중학교 졸업식' and ['가나중학교 졸업식 참석, 점심 예약(식당)', '2099-01-07', ''] in await sch())
        await btn('옮기기'); await pg.wait_for_timeout(200); check('할 일이면 오늘로 옮김', [x for x in await sch() if '점심' in x[0]][0][1] != '2099-01-07' and len(await sch()) == 8)
        await put('가나중학교 졸업식에 맞춰 식당 예약'); check('맞춰 예약도 찾음', asked[-1]['q'] == '가나중학교 졸업식'); await btn('되돌리기'); await today(); n = len(asked)
        await put('할머니 댁 김장 날짜 찾아서 등록해줘'); check('「찾아서」라고 하면 찾음', len(asked) == n + 1 and asked[-1]['q'] == '할머니 댁 김장')
        # 클로드가 넣은 일정
        link = (await pg.evaluate("fetch('/api/inbox/link').then(r => r.json())"))['url']; path = '/mcp/' + link.split('/mcp/')[1]
        call = lambda a: pg.evaluate("([u, a]) => fetch(u, {method: 'POST', body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'tools/call', params: {name: 'orbital_add_schedule', arguments: a}})}).then(r => r.json()).then(o => o.result)", [path, a])
        r1 = await call({'title': '치과 검진', 'date': '2099-03-03', 'time': '09:30'}); r2 = await call({'title': 'x', 'date': '2099-02-30'})
        await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(2500)
        left = await pg.evaluate("fetch('/api/inbox').then(r => r.json())")
        check('클로드가 넣은 일정이 앱에 나타남', ['치과 검진', '2099-03-03', '09:30'] in await sch() and not r1.get('isError') and left['schedules'] == [])
        check('없는 날짜는 거절', r2.get('isError')); check('페이지 오류 없음', not pg.errs); print(pg.errs, await sch() if not all(res) else '')
        await b.close()
    sys.exit(0 if all(res) else 1)
asyncio.run(main())
