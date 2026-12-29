// 일정 저장·동기화 점검 (두 기기 흉내). 먼저 bash tests/serve_local.sh
const { chromium } = require('playwright'), H = process.env.H || 'http://127.0.0.1:8787', SK = 'orbital_schedules_v1', RK = 'orbital_recs_v3';
(async () => {
 let bad = 0; const ok = (n, c, x) => { console.log((c ? '✔ ' : '✖ ') + n + (c ? '' : ' → ' + JSON.stringify(x))); if (!c) bad++; }, W = ms => new Promise(r => setTimeout(r, ms));
 const b = await chromium.launch();
 const dev = async () => { const c = await b.newContext({viewport: {width: 390, height: 844}, timezoneId: 'Asia/Seoul', locale: 'ko-KR'}); await c.addInitScript(() => { try { localStorage.setItem('orbital_test', '1'); } catch(e) {} }); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('dialog', d => d.accept()); p.setDefaultTimeout(8000);
  await p.goto(H + '/login'); await p.fill('input[type=password]', 'test-pass-1234'); await p.click('button'); await p.waitForLoadState('load'); await W(1500); p.c = c; return p; };
 const get = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k) || '[]'), k), poke = p => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
 const settle = async (...P) => { for (let i = 0; i < 3; i++) for (const p of P){ await poke(p); await W(1800); } }, tm = Date.now().toString(36), list = async p => (await get(p, SK)).filter(x => x.title.includes(tm)).map(x => x.title.slice(0, 1) + x.time).sort().join();
 const add = async (p, t) => { await p.click('#tabSch'); await p.fill('#barInput', t); await p.click('#barSend'); await W(300); };
 const edit = async (p, t, time) => { await p.evaluate(() => document.getElementById('goToday').click()); await p.click('#tabSch'); await p.locator('.e-body', {hasText: t}).first().click(); if (time){ await p.fill('#mTime', time); await p.click('#mSave'); } else await p.click('#mDelete'); await W(300); };
 const A = await dev(), B = await dev(); await settle(A, B);
 await add(A, '오늘 23:10 가' + tm); await add(A, '오늘 23:20 나' + tm); await W(4500); await settle(A, B); ok('두 기기에 같은 일정', await list(A) === '가23:10,나23:20' && await list(B) === await list(A), [await list(A), await list(B)]);
 await B.c.setOffline(true); await add(B, '오늘 23:30 다' + tm); await edit(A, '가' + tm, '23:40'); await edit(A, '나' + tm); await W(5000);
 await B.c.setOffline(false); await W(3000); await settle(A, B); const w = '가23:40,다23:30'; ok('끊겼던 기기가 돌아와도 고친 값이 남고 지운 것은 안 살아남', await list(A) === w && await list(B) === w, [await list(A), await list(B)]);
 /* 쓰는 중에 다른 기기의 변경 */
 await B.route('**/api/sync?base*', r => r.abort()); await add(B, '오늘 23:50 라' + tm); await edit(A, '가' + tm, '23:45'); await W(5000); await B.unroute('**/api/sync?base*');
 await B.click('#barInput'); await B.fill('#barInput', '쓰던 글'); await B.evaluate(() => { window.mk = 1; }); await poke(B); await W(2500); ok('쓰는 중에는 다시 열리지 않음', await B.inputValue('#barInput') === '쓰던 글' && await B.evaluate(() => window.mk) === 1);
 await B.evaluate(() => document.activeElement.blur()); await poke(B); await W(4000); ok('합쳐서 다시 열려도 쓰던 글이 남음', await B.evaluate(() => window.mk) !== 1 && await B.inputValue('#barInput') === '쓰던 글', await B.inputValue('#barInput')); await B.fill('#barInput', ''); await settle(A, B); ok('합친 뒤 두 기기가 같음', await list(A) === '가23:45,다23:30,라23:50' && await list(B) === await list(A), [await list(A), await list(B)]);
 /* 미심쩍은 날짜는 한 번 묻기 */
 const n0 = (await get(A, SK)).length; await add(A, '매년 3월 5일 생일' + tm); ok('모르는 말은 바로 저장하지 않음', (await get(A, SK)).length === n0 && (await A.inputValue('#barInput')).includes('생일') && /날짜를 확인/.test(await A.locator('#preview').innerText())); await A.screenshot({path: '/tmp/sch_warn.png'});
 await A.click('#barSend'); await W(300); ok('한 번 더 누르면 저장', (await get(A, SK)).length === n0 + 1); await add(A, '매달 25일 월세' + tm); const m = (await get(A, SK)).find(x => x.title === '월세' + tm); ok('매달 25일', m && m.repeat === '매월' && m.date.slice(8) === '25', m);
 /* 저장 공간이 참 */
 await W(5000); await A.evaluate(() => { let n = 0; for (const z of [200000, 5000, 100, 1]) try { for (;;) localStorage.setItem('fill' + n++, 'x'.repeat(z)); } catch(e) {} }); await add(A, '내일 오후 3시 치과' + tm);
 ok('저장하지 못하면 경고가 남고 등록했다고 하지 않음', await A.locator('#saveWarn').count() === 1 && !(await A.locator('#toast').innerText()).includes('일정 등록 · 내일') && !(await get(A, SK)).some(x => x.title.startsWith('치과')) && (await A.inputValue('#barInput')).includes('치과'), await A.locator('#toast').innerText()); await A.screenshot({path: '/tmp/sch_full.png'});
 await A.evaluate(() => Object.keys(localStorage).filter(k => /^fill\d/.test(k)).forEach(k => localStorage.removeItem(k))); await A.click('#barSend'); await W(400); ok('자리가 나면 저장되고 경고가 사라짐', await A.locator('#saveWarn').count() === 0 && (await get(A, SK)).some(x => x.title === '치과' + tm));
 /* 답에 섞인 코드 */
 await A.evaluate(([k, t]) => { const L = JSON.parse(localStorage.getItem(k) || '[]'); L.push({id: 'x' + t, q: '질문', a: '답 <img src=x onerror="window.pwn=1">', cat: {t: '전기', p: '회로', s: '일장'}, eng: 'claude', created: new Date().toISOString(), updated: new Date().toISOString()}); localStorage.setItem(k, JSON.stringify(L)); }, [RK, tm]); await A.reload(); await W(3500); await A.click('#tabGal'); await W(1500); ok('기록 답의 코드는 실행되지 않음', !(await A.evaluate(() => window.pwn)));
 ok('화면 오류 없음', !A.errs.length && !B.errs.length, [A.errs, B.errs]); await b.close(); console.log(bad ? '✖ ' + bad + '건 실패' : '✔ 모두 통과'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
