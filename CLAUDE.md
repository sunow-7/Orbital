# ORBITAL 작업 규칙 (새 대화에서 이어 작업할 때 먼저 읽기)

## 배포 구조
- 실제 주소: https://orbital.sunow.workers.dev (비밀번호 잠금, Cloudflare Workers)
- 이 저장소 main 에 push 하면 Cloudflare가 `npm run build`(= scripts/check.mjs 빠른 점검) 후 자동 배포한다. 점검 실패 시 배포 안 됨.
- GitHub Pages(sunow-7.github.io/Orbital)도 같은 파일로 동작하는 예비 주소. AI·백업은 구글 Apps Script를 씀.

## 파일
- index.html(뼈대) · style.css(모양) · data.js(큰 고정 데이터) · atom.js(원자 시계 그림) · app.js(기능)
- worker/index.js(로그인 잠금·라우팅) · worker/ai.js(바로질문 /api/gas) · worker/backup.js(실시간 동기화 /api/sync, 백업 /api/backup)
- worker/push.js(웹 푸시 /api/push, 정해진 시각 발송 — 시각은 wrangler.jsonc 의 crons, UTC) · sw.js(기기에서 알림 띄움)
- worker/call.js(전화 연결 /phone, 도구 orbital_call — 받는 쪽은 안드로이드 앱 「말로 전화」 kr.sunow.voicecall)
- worker/oauth.js(클로드 커넥터 /mcp 로그인: 앱 비밀번호로 승인, 비밀번호 시도 제한 — D1 oauth·tries)
- evt.js · worker/evt.js · worker/evtdata.js · worker/evtnews.js(뉴스 받기) · worker/evtmodel.js(기대 곡선 수식 자리)(관심 › 「이벤트별주가」 /api/evt, KV evt:s·evt:h·evt:n 만 씀 — 시세는 공공데이터포털, 과거 363건은 evtdata.js)
- fut.js · worker/evtfut.js(이벤트별주가 › 「미래」 /api/evt/f, KV evt:f 만 씀 — 미래 예측 → 단기·중기·장기 후보 → 종목선별에서 지켜보기·가상 매입 → 채점. 리그 자료 stk:* 는 읽기만)
- pf.js · worker/evtpf.js(종목선별 › 「인생 포트폴리오에서 온 것」 /api/evt/p, KV pf:s 만 씀 — 커넥터 도구 orbital_portfolio_put 으로 받은 판단을 규칙대로 가상 매매. 점검 tests/pf_check.mjs)
- rel.js · worker/evtrel.js · worker/evtval.js(점수표·점검, 포트폴리오가 준 값) · worker/evtword.js(화면의 쉬운 말과 수, 문구넣기.py 로 만듦) · worker/evtrel60.js(예측 크기, 포트폴리오가 준 값, 잠금 — 고치지 않음)(종목선별 › 「갈림길」: 예측과 실제, 구입·마감·현재. 투자 칸의 「○일 뒤 풀림」 /api/evt/r, KV evt:r, 「왜」 evt:w, 키움 임시 구입 값 evt:k, 매일 저녁 점수표 evt:d(모으는 중 evt:dp) 만 씀(키움 가격은 저장소에 넣지 않음) — 미리 적은 답 59줄은 고치지 않음. 점검 tests/rel_check.mjs)
- worker/stock.js(단타·장타 조건식) · worker/stockpub.js(그 시세: 공공데이터포털 공식 종가, 하루 늦음. 저녁마다 아직 안 돌린 거래일을 돌림. 공시는 OPENDART_KEY 가 있으면 OpenDART, 없으면 네이버) · worker/corp.js(회사 번호표) · worker/pc.js(/api/pc: 사용자의 PC가 그날 3시 30분 종가를 보냄, 비밀값 PC_KEY, KV stk:pc 하루치만. 화면의 「지금」에만 씀. 키움 값은 저장소에 넣지 않음). 점검 tests/stk_check.mjs
- lec.js(보충보강의 움직이는 원리 강의: 회로 풀이 solve, 강의 6개, AI 강의 거르기 fromAi. 점검은 node tests/lec_check.mjs)
- 저장소: KV `BACKUP`(본문), D1 `DB`(버전 번호). 비밀값: APP_PASSWORD, GEMINI_API_KEY, GROQ_API_KEY, TAVILY_API_KEY, YOUTUBE_API_KEY, DATA_GO_KR_KEY, OPENDART_KEY, PC_KEY (대시보드에서 「비밀」로만 등록, 저장소에 절대 넣지 않음 — 공개 저장소)

## 수정할 때
1. 먼저 `git pull` (다른 대화에서 올린 변경이 있을 수 있음).
2. 필요한 파일의 필요한 부분만 읽고 고친다 (토큰 절약: app.js 전체를 읽지 말 것, grep으로 위치 찾기).
3. 버전 올리기: index.html의 화면 버전 `vX.Y`와 `?v=` 꼬리표를 모두 같이 올린다. Worker를 바꾸면 worker/index.js 의 WORKER_VERSION(cf-N)도.
4. CHANGELOG.md 맨 위에 한두 줄 기록.
5. 점검 (자세한 내용 tests/README.md):
   - 매번: `node scripts/check.mjs`
   - 화면 구조·공통 요소 변경, 여러 건 묶음 배포 전: `bash tests/serve_local.sh && python3 tests/full_check.py`
   - 동기화·백업·worker 변경: `bash tests/serve_local.sh && python3 tests/sync_check.py`
6. commit 후 `git push origin main` → 1~2분 뒤 배포. 사용자에게 확인할 버전 번호를 알려 준다.

## 사용자 선호
- 휴대폰으로 주로 사용. 수정 요청은 채팅으로만 하고 파일 업로드·다운로드는 하지 않음.
- 디자인 변경은 시안을 먼저 보여 주고 「적용」이라고 하면 반영.
- 답변·화면 문구는 한국어, 쉬운 말.
