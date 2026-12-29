// 알림 켜기 하나로, 꺼져 있을 때 저장 안내 점검. 먼저: bash tests/serve_local.sh
const {chromium}=require('playwright');const H='http://127.0.0.1:8787';(async()=>{let bad=0;const ok=(n,c,x)=>{console.log((c?'✔ ':'✖ ')+n+(c?'':' → '+JSON.stringify(x)));if(!c)bad++};
const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'ko-KR',timezoneId:'Asia/Seoul',permissions:['notifications']}),p=await c.newPage(),errs=[];p.setDefaultTimeout(6000);p.on('pageerror',e=>errs.push(String(e)));
await c.addInitScript(()=>{try{localStorage.setItem('orbital_test','1')}catch(e){}});
await p.goto(H+'/login');await p.fill('input[type=password]','test-pass-1234');await p.click('button');await p.waitForLoadState('load');await p.waitForTimeout(2500);
const toast=()=>p.locator('#toast').innerText(),bell=()=>p.locator('#alarmBtn').innerText();
await p.click('#tabSch');await p.fill('#barInput','내일 15:00 치과');await p.click('#barSend');await p.waitForTimeout(400);ok('꺼짐: 등록할 때 말함',/울리지 않아요/.test(await toast()),await toast());
await p.fill('#barInput','내일 16:00 은행');await p.click('#barSend');await p.waitForTimeout(400);ok('두 번째는 말하지 않음',!/울리지/.test(await toast()),await toast());
await p.locator('.e-body',{hasText:'치과'}).first().evaluate(e=>e.click());await p.waitForTimeout(400);ok('수정 창에 꺼짐 표시',await p.locator('#mOff').isVisible());await p.selectOption('#mRemind','30');await p.screenshot({path:'/tmp/al1.png'});
await p.click('#mSave');await p.waitForTimeout(300);ok('저장할 때 말함',/저장했어요.*울리지 않아요/.test(await toast()),await toast());
await p.click('#cfgBtn');await p.locator('summary',{hasText:'알림'}).first().click();await p.waitForTimeout(300);let t=await p.locator('#cPush').innerText();ok('설정에 켜는 단추 하나',/꺼짐/.test(t)&&await p.locator('#cPush button').count()===1&&!await p.locator('#cNotif').count(),t);await p.locator('#cPush').scrollIntoViewIfNeeded();await p.screenshot({path:'/tmp/al2.png'});
await p.locator('#cPush button').click();await p.waitForTimeout(3500);t=await p.locator('#cPush').innerText();ok('켜면 종도 켜짐',await bell()==='🔔'&&/켜짐/.test(t),[await bell(),t]);console.log('설정:',t.replace(/\n/g,' | '),'/ 토스트:',await toast());
await p.screenshot({path:'/tmp/al3.png'});await p.locator('#cPush button',{hasText:'끄기'}).click();await p.waitForTimeout(600);ok('끄면 둘 다 꺼짐',await bell()==='🔕'&&/꺼짐/.test(await p.locator('#cPush').innerText()),await bell());
await p.evaluate(()=>history.back());await p.waitForTimeout(500);await p.locator('.e-body',{hasText:'치과'}).first().evaluate(e=>e.click());await p.waitForTimeout(300);await p.click('#mOnBtn');await p.waitForTimeout(3000);ok('수정 창에서 켜면 표시가 사라짐',!await p.locator('#mOff').isVisible()&&await bell()==='🔔');await p.click('#mSave');await p.waitForTimeout(300);ok('켜져 있으면 조용히 저장',await toast()==='저장했어요.',await toast());
await p.reload();await p.waitForTimeout(1500);ok('다시 열어도 켜짐',await bell()==='🔔');await p.click('#alarmBtn');await p.waitForTimeout(600);ok('종을 누르면 꺼짐',await bell()==='🔕');
/* 푸시 등록이 되는 휴대폰을 흉내 */
await p.evaluate(()=>localStorage.setItem('orbital_push_v1','1'));await p.reload();await p.waitForTimeout(1200);ok('푸시만 켜져 있던 기기도 켜짐으로 보임',await bell()==='🔔');
ok('오류 없음',!errs.length,errs);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(String(e).slice(0,500));process.exit(1)})
