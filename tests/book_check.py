# 책 따라가기 점검: 책 위치의 수업이 맨 앞, 지나온 범위에서만 문제, 앞 장부터 열기, 다시 만나면 다른 각도, 지난 기록 그대로
# 먼저: bash tests/serve_local.sh
import asyncio, json, os, sys, re
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__)); from common import device, CHROME, H
OUT = '/tmp/orbital-shots'; os.makedirs(OUT, exist_ok=True)
E, W, M, C = '전기자기학', '전력공학', '전기기기', '회로이론'
CH = {(E, '제2장 진공중의 정전계(Ⅰ)'): '전계', (E, '제2장 진공중의 정전계(Ⅱ)'): '전위', (E, '제3장 진공중의 도체계'): '도체', (E, '제9장 전자장'): '전자파', (W, '제1장 송전선로'): '송전', (W, '제12장 원자력발전'): '원자로',
      (M, '제1장 직류기(Ⅰ)'): '직류기', (M, '제3장 변압기'): '변압기', (C, '제2장 정현파 교류'): '정현파'}
WD = ['까닭을 바르게 말한 것은', '알맞은 재료를 고르면', '손실이 줄어드는 경우는', '단위로 쓰이지 않는 것은', '잘못 설명한 사람은', '먼저 확인할 순서는', '크기가 달라지는 조건은', '서로 견준 결과로 맞는 것은']
BANK = [{'id': f'b{i}_{n}', 'k': '전기기사', 'q': f'〈{p}|{s}〉 {k}에서 {w}?', 'c': ['가답', '나답', '다답', '라답'], 'a': n % 4 + 1, 'e': '풀이', 'y': f'201{n}년 1회', 'p': p, 's': s} for i, ((p, s), k) in enumerate(CH.items()) for n, w in enumerate(WD)]
BANK.append({'id': 'im1', 'k': '전기기사', 'q': '📜 2018년 · 이미지 1', 'c': ['', '', '', ''], 'a': 3, 'e': '도체 전위', 'y': '2018년 1회 3번', 'p': E, 's': '제2장 진공중의 정전계(Ⅱ)', 'im': 1})
async def main():
    res = []
    def check(n, c): res.append(bool(c)); print('✔' if c else '✖', n)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox']); pg = await device(b, '폰'); pg.set_default_timeout(6000)
        st = {'les': {k: {'best': 90, 'last': 90, 'tries': 1, 'at': 1797900000000} for k in ['d1', 'd2', 'd3', 'd8']}, 'done': {}, 'bx': {x['id']: 1 for x in BANK if x['s'].endswith('(Ⅱ)') and x['id'] != 'im1'}, 'qp': {},
              'q': {k: {'box': 1, 'n': 1, 'wrong': 0, 'ok': True, 'due': '2026-12-20', 'at': 1797900000000} for k in ['d2-0', 'd2-1', 'd3-0', 'd8-0', 'd8-1', 'd8-6']}}
        st['q']['d8-1'].update(ok=False, box=0, wrong=1, pk=1)
        FQ = {f'fq-{n}': {'box': 5, 'n': 1, 'wrong': 0, 'ok': True, 'due': '2099-01-01', 'at': 1797900000000} for n in range(8)}   # 아래 순서 점검은 구분 문제를 다 맞힌 뒤의 상태로
        th = [{'name': '전기기사', 'topics': [{'name': x, 'subs': [s for (q, s) in CH if q == x]} for x in (E, W, M, C)]}]
        await pg.evaluate("""([st, bank, th]) => new Promise(ok => { localStorage.setItem('orbital_study_v1', JSON.stringify(st)); localStorage.setItem('orbital_themes_v1', JSON.stringify(th));
          const rq = indexedDB.open('orbital_img_v1', 2); rq.onsuccess = () => { const t = rq.result.transaction(['q', 'b'], 'readwrite'); t.objectStore('q').put('data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="200"><rect width="600" height="200" fill="#fff"/><text x="20" y="90" font-size="28">그림 기출 시험용</text></svg>'), 'im1'); t.oncomplete = () => { rq.result.close(); localStorage.setItem('orbital_exambank_v1', JSON.stringify(bank)); ok(); }; } })""", [st, BANK, th])
        await pg.evaluate("new Promise(ok => { const rq = indexedDB.open('orbital_img_v1'); rq.onsuccess = () => { const t = rq.result.transaction('b', 'readwrite'); t.objectStore('b').clear(); t.oncomplete = () => { rq.result.close(); ok(); } } })")
        await pg.reload(); await pg.wait_for_timeout(3500); await pg.click('#tabSt'); await pg.wait_for_timeout(800)
        ls = lambda: pg.evaluate("JSON.parse(localStorage.getItem('orbital_study_v1'))")
        tx = lambda s: pg.inner_text(s)
        shut = lambda: pg.click('#stClose')
        qs = lambda: pg.eval_on_selector_all('#stQs .st-q', 'a => a.map(e => ({id: e.dataset.id, t: e.innerText, im: !!e.querySelector(".st-qim img")}))')
        async def solve(right=True):
            for q in await qs():
                i = q['id']; e = pg.locator(f'#stQs .st-q[data-id="{i}"]')
                if i.startswith('bk:'):
                    a = next(x['a'] for x in BANK if x['id'] == i.split(':')[2]) - 1
                    await e.locator(f'button[data-k="{a if right else (a + 1) % 4}"]').click()
                else: await e.locator(f'button[data-k="{0 if right else 1}"]').click()
            await pg.wait_for_timeout(300)
        go = await tx('#stBody .st-go'); nx = await tx('#stBody .st-next')
        check('맨 앞이 책의 직류기: ' + go, '직류기' in go and '정전용량' not in go)
        check('책 카드에 지금 장', '직류기(Ⅰ)' in await tx('.st-book')); print('   ', nx)
        await pg.screenshot(path=OUT + '/book1.png')
        await pg.click('.st-go'); await pg.wait_for_timeout(700)
        check('직류기 수업이 열림', '구조와 기전력' in await tx('#stM .st-lt')); await pg.screenshot(path=OUT + '/book2.png')
        a = await qs(); check('수업 문제 7 + 같은 장 기출 3', len(a) == 10 and all('직류기(Ⅰ)' in q['t'] for q in a if q['id'].startswith('bk:')))
        await pg.click('#stPlay'); await solve(); await shut(); await pg.wait_for_timeout(300)
        go = await tx('#stBody .st-go'); check('수업 뒤에는 복습이 앞: ' + go, '복습' in go)
        await pg.click('.st-go'); await pg.wait_for_timeout(500); a = await qs(); ids = [q['id'] for q in a]
        check('복습은 지나온 범위만(회로이론 쉼): ' + ' '.join(ids), ids and all(i.startswith('d8') for i in ids))
        check('맞혔던 문제는 같은 장 기출로 바뀜', any('기출로 바꿔' in q['t'] for q in a))
        check('회로이론 복습 기록은 그대로', (await ls())['q']['d2-0'] == st['q']['d2-0'])
        await shut()
        async def rv():
            await pg.evaluate("s => { const o = JSON.parse(localStorage.getItem('orbital_study_v1')); o.rd = {d: s, n: 2}; o.les.d8.best = 90; localStorage.setItem('orbital_study_v1', JSON.stringify(o)); }", await pg.evaluate("(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })()"))
            await pg.reload(); await pg.wait_for_timeout(3000); await pg.click('#tabSt'); await pg.wait_for_timeout(500)
        # 맨 앞 원리(전위와 전하): 다 맞힐 때까지 이틀에 나눠 나오고, 하루에 한 묶음
        await rv(); got = []
        for day in range(2):
            await pg.click('.st-go') if '구분' in await tx('#stBody .st-go') else await pg.evaluate("0")
            if not await pg.locator('#stQs .st-q').count():   # 책의 장 기출이 먼저면 그것부터
                await pg.click('.st-go'); await pg.wait_for_timeout(500); await solve(); await shut(); await pg.wait_for_timeout(300); await pg.click('.st-go')
            await pg.wait_for_timeout(500); a = await qs(); got.append([q['id'] for q in a]); await pg.screenshot(path=OUT + f'/fq{day}.png'); await solve(); print('   ', (await tx('#stRes')).replace('\n', ' ')[:110]); await shut(); await pg.wait_for_timeout(300)
            go = await tx('#stBody .st-go'); check('구분 묶음은 하루 한 번, 다음은 다른 것: ' + go, E not in go)
            await pg.evaluate("() => { const o = JSON.parse(localStorage.getItem('orbital_study_v1')); o.rvw['@fq'].at -= 864e5; localStorage.setItem('orbital_study_v1', JSON.stringify(o)); }"); await pg.reload(); await pg.wait_for_timeout(3000); await pg.click('#tabSt'); await pg.wait_for_timeout(500)
        f = [i for g in got for i in g if i.startswith('fq')]; check('구분 문제 8개가 겹치지 않고: ' + str(got), len(f) == 8 == len(set(f)))
        await pg.evaluate("q => { const o = JSON.parse(localStorage.getItem('orbital_study_v1')); Object.assign(o.q, q); o.rvw = {}; localStorage.setItem('orbital_study_v1', JSON.stringify(o)); }", FQ)
        await rv(); seen = {}
        for _ in range(4):
            go = await tx('#stBody .st-go')
            if '기출' not in go: break
            await pg.click('.st-go'); await pg.wait_for_timeout(600); a = await qs(); seen[go] = a
            if '정전계' in go: await pg.screenshot(path=OUT + '/book3.png', full_page=False)
            await solve('송전' not in go); r = await tx('#stRes'); print('   ', go, len(a), '|', r.replace('\n', ' ')[:90]); await shut(); await pg.wait_for_timeout(300)
        ks = ' '.join(seen); check('책의 장, 전자기학, 전력공학 기출이 차례로', '직류기' in ks and E in ks and W in ks)
        def chs(k): return {m for g, a in seen.items() if k in g for q in a for m in re.findall(r'〈(.+?)〉', q['t'])}
        check('전자기학은 2장까지만: ' + str(chs(E)), chs(E) and all('제2장' in x for x in chs(E)))
        check('전력공학은 1장만: ' + str(chs(W)), chs(W) == {W + '|제1장 송전선로'})
        check('그림 기출도 나옴', any(q['im'] for a in seen.values() for q in a))
        o = (await ls())['rvw']; print('   ', {k: (v['i'], v['sc']) for k, v in o.items()})
        check('60점 넘으면 다음 장, 못 넘으면 그대로', o[E]['i'] == 3 and o[W]['i'] == 0)
        # 다른 각도
        await pg.reload(); await pg.wait_for_timeout(3000); calls = []
        def ai(route):
            t = route.request.post_data or ''; calls.append(t)
            if '하나씩 차근차근' in t: j = {'r': [{'i': n, 's': '', 'a': 1 if n else 3} for n in range(9)]}
            else: j = {'qs': [{'i': n, 'q': f'누군가의 풀이에서 {w} 잘못된 줄을 고르시오', 'c': ['첫째 줄', '둘째 줄', '셋째 줄', '넷째 줄'], 'w': ['가', '나', '다', '라'], 'a': 1} for n, w in enumerate(['거리와 힘', '전하 부호', '세기 비교', '면적 계산', '끝점 판단'])]}
            return route.fulfill(json={'ok': True, 'answer': json.dumps(j, ensure_ascii=False), 'text': json.dumps(j, ensure_ascii=False), 'model': 'x'})
        await pg.route('**/api/gas*', ai)
        await pg.evaluate("localStorage.removeItem('orbital_test')"); await pg.click('#tabSt'); await pg.wait_for_timeout(9000)
        alt = await pg.evaluate("JSON.parse(localStorage.getItem('orbital_study_alt_v1') || '{}')"); print('    AI 부름', len(calls), '남은 것', list(alt))
        check('다른 각도 문제를 만들고, 다시 푼 답이 다른 것은 버림', len(alt) >= 1 and len(calls) >= 2 and all(v['x']['a'] == 1 for v in alt.values()))
        check('AI에게 책 밖 문제는 안 보냄', calls and not any('회로이론 ›' in c for c in calls))
        # 평가 5문제: 기출 셋은 지나온 범위, AI에게 주는 범위도 지나온 장만
        await pg.evaluate("localStorage.setItem('orbital_test', '1'); document.getElementById('mpBackdrop').style.display = 'none'; localStorage.removeItem('orbital_path_pre_v1')"); calls.clear()
        await pg.evaluate("document.querySelector('#stBody [data-lvtoggle]').click()"); await pg.wait_for_timeout(500)
        bt = pg.locator('#viewLv button', has_text='평가'); print('    ', [t for t in await bt.all_inner_texts()][:6]); await bt.first.click(); await pg.wait_for_timeout(2500)
        pre = await pg.evaluate("JSON.parse(localStorage.getItem('orbital_asked_v1') || '[]')"); last = [x['q'] for x in pre[:5]]; print('    ', last)
        pr = ' '.join(json.loads(c).get('prompt', c) if c.startswith('{') else c for c in calls); rng = re.findall(r'\[범위: ([^\]]*)', pr)
        check('평가 문제는 지나온 범위', any('〈' in q for q in last) and not any('회로이론' in q or '변압기' in q or '전자파' in q or '원자로' in q for q in last))
        check('AI에게 준 범위도 지나온 장만: ' + str(rng[:3]), not re.search('변압기|전자장|원자력|정현파', ' '.join(rng)))
        await pg.evaluate("document.getElementById('mpBackdrop').style.display = 'none'")
        # 책 위치 바꾸기
        await pg.evaluate("localStorage.setItem('orbital_test', '1')"); await pg.evaluate("document.getElementById('mpBackdrop').style.display = 'none'"); before = await ls()
        await pg.click('.st-book .btn'); await pg.wait_for_timeout(400); go = await tx('#stBody .st-go')
        check('「다음 장」 한 번이면 직류기(Ⅱ)', '직류기(Ⅱ)' in await tx('.st-bk1')); print('   ', go, '|', await tx('#stBody .st-next'))
        await pg.select_option('.st-bksel', label='제3장 변압기'); await pg.wait_for_timeout(400); check('목록에서 변압기', '변압기' in await tx('.st-bk1'))
        after = await ls(); check('점수와 복습 날짜는 그대로', before['les'] == after['les'] and before['q'] == after['q'])
        await pg.reload(); await pg.wait_for_timeout(2500); await pg.click('#tabSt'); await pg.wait_for_timeout(500); check('다시 열어도 변압기', '변압기' in await tx('.st-bk1'))
        for k in ['d15a', 'd15b', 'd16a', 'd16b', 'd17a', 'd17b']:
            await pg.evaluate("k => { document.querySelectorAll('#stBody details').forEach(d => d.open = true); document.querySelector('#stBody [data-open=\"' + k + '\"]').click(); }", k); await pg.wait_for_timeout(200)
            for n in range(7):
                await pg.locator('#stSvg').screenshot(path=f'{OUT}/les_{k}_{n}.png'); await pg.click('#stNext'); await pg.wait_for_timeout(60)
            await shut()
        check('페이지 오류 없음', not pg.errs); print(pg.errs); await b.close()
    print(sum(res), '/', len(res)); sys.exit(0 if all(res) else 1)
asyncio.run(main())
