# 전체 점검: 휴대폰·PC 크기에서 모든 탭과 설정 창을 열어 보고, 페이지 오류가 없는지 확인 + 화면 캡처(/tmp/orbital-shots)
# 먼저: bash tests/serve_local.sh
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__)); from common import device, CHROME, H
OUT = '/tmp/orbital-shots'; os.makedirs(OUT, exist_ok=True)
TABS = [('tabSch', '일정'), ('tabMemo', '메모'), ('tabGal', '기록'), ('tabSt', '공부'), ('tabLv', '레벨')]  # 기억 탭은 v3.216부터 기본 숨김
async def main():
    bad = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        for label, w, h in [('phone', 390, 844), ('pc', 1280, 900)]:
            pg = await device(b, label, w, h)
            ver = (await pg.text_content('#cfgBackdrop h3 small') or '').strip()
            for tid, name in TABS:
                await pg.click('#' + tid); await pg.wait_for_timeout(600)
                await pg.screenshot(path=f'{OUT}/{label}_{tid}.png')
            await pg.click('#cfgBtn'); await pg.wait_for_timeout(600)
            shown = await pg.evaluate("getComputedStyle(document.getElementById('cfgBackdrop')).display")
            await pg.screenshot(path=f'{OUT}/{label}_settings.png')
            health = await pg.evaluate("fetch('/api/health').then(r=>r.json())")
            ok = not pg.errs and shown != 'none' and health.get('ok')
            bad += 0 if ok else 1
            print(('✔' if ok else '✖'), label, ver, '| 탭', len(TABS), '| 설정창', shown, '| worker', health.get('worker'), '| 오류', pg.errs or '없음')
        await b.close()
    print('캡처:', OUT); sys.exit(1 if bad else 0)
asyncio.run(main())
