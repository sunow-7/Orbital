# ORBITAL 변경 기록

## 파일 구조 (v3.180~)
- index.html : 화면 뼈대(HTML)
- style.css  : 모양
- data.js    : 큰 고정 데이터(중국어 회화 ZH, 상식퀴즈 TRIVIA, 기억 점 SEED_DOTS)
- app.js     : 기능
- worker/index.js : 서버(비밀번호 잠금, 이후 바로질문·동기화)
- 새 버전: index.html의 화면 버전(vX.Y)과 ?v= 꼬리표를 함께 올린다 (빠른 점검이 확인)

## v3.189 · cf-7 (2026-12-18)
- AI 답변 끝에 「🤖 답한 AI: Claude (모델)」 한 줄 · Claude가 실패해 Gemini·Groq가 대신 답하면 그 이유도 표시

## v3.188 (2026-12-18)
- 시계 팝업: 그림 기출 기록·기억은 문제 원문 그림을 팝업에도 보여 줌 (「· 이미지 N」, 「그림을 보세요」 글자는 뺌, 조금 더 오래 띄움)

## v3.187 · cf-6 (2026-12-18)
- 바로질문·검색 답변·문제 만들기·틀린 문제 해설: Claude(claude-opus-5-5)가 먼저 답함 → 안 되면 Gemini → Groq. Claude는 20초 기다린 뒤에야 Groq도 같이 부름
- Cloudflare 비밀값 ANTHROPIC_API_KEY 필요 (없으면 예전처럼 Gemini가 답함)

## v3.186 (2026-12-14)
- 메모: 「주식」 테마의 메모는 맨 위 최근 목록·검색에 안 나오고, 주식 폴더에 들어가야만 보임 (app.js MEMO_ROOT_HIDE)

## v3.185 (2026-12-14)
- 메모 잠금 비밀번호: 최소 길이 8자 → 2자 (안내 문구 「8자 이상」은 그대로 둠)

## v3.184 · cf-5 (2026-12-14)
- 실시간 동기화: 바뀐 내용은 4초 뒤 자동으로 서버에, 다른 기기는 열 때·돌아올 때·30초마다 받아서 다시 그림
- 버전 번호(D1 DB)로 엇갈림 감지 → 같은 id는 더 나중에 고친 쪽을 남기고 합침 (충돌 때 지운 항목은 되살아날 수 있음)
- 처음 연결하는 기기에 데이터가 있으면 덮어쓰지 않고 합침
- 입력 중이거나 창이 열려 있으면 새로고침을 미룸
- 날짜별 사본은 1시간에 1번, 최근 30개 (KV 무료 한도 절약)
- 설정 ①: 🔄 지금 동기화 / ⬇ 서버 내용으로 덮어쓰기 / ⇩ 구글 백업 가져오기 / 🕘 이전 백업
- 구글 백업 가져오기 후 자동으로 서버에 올라감 (예전엔 설정 창이 닫혀 백업을 따로 눌러야 했음)
- D1 데이터베이스(orbital)는 배포할 때 자동 생성

## v3.183 (2026-12-14)
- 메모 탭: 링크 옆에 「🧅 Tor」 버튼 (안드로이드에서만). 누르면 그 주소를 Tor Browser 앱으로 엶 · 앱이 없으면 Play 스토어로
- 우회 접속은 Tor Browser가 하고 ORBITAL 서버는 거치지 않음

## v3.182 · cf-4 (2026-12-14)
- 백업을 Cloudflare KV(BACKUP)로: /api/backup (GET 최신·POST 저장), 저장할 때마다 사본, 최근 30개 보관
- 설정 ①: Cloudflare 주소에서는 「☁️ 백업 / ⬇ 불러오기 / ⇩ 구글 백업 가져오기(이관) / 🕘 이전 백업」
- GitHub Pages 주소에서는 예전처럼 구글 드라이브 백업
- KV 저장소는 배포할 때 자동으로 만들어짐 (wrangler.jsonc kv_namespaces, id 없음)

## v3.181 · cf-3 (2026-12-14)
- 바로질문·사진 기록·유튜브 검색을 Cloudflare 서버(/api/gas, worker/ai.js)로 옮김 (구글 스크립트 v3.45와 같은 모델·순서·지시문)
- 앱: *.workers.dev 에서 열면 AI 요청은 /api/gas 로, 그 밖의 주소(GitHub Pages)에서는 예전처럼 구글 스크립트 URL로 (aiUrl())
- 백업은 아직 구글 스크립트 그대로
- 필요한 비밀값: GEMINI_API_KEY, GROQ_API_KEY, (선택) TAVILY_API_KEY, YOUTUBE_API_KEY · /api/health 의 keys 에서 등록 여부 확인

## v3.180 (2026-12-14)
- index.html(840KB)을 style.css / data.js / app.js 로 나눔. 기능·화면 변경 없음
- 빠른 점검 확장: 연결 파일 존재·버전 꼬리표 일치·각 파일 문법·API 키 검사

## cf-2 (2026-12-14)
- 비밀번호 잠금 추가: 로그인한 기기만 앱을 열 수 있음 (90일 유지, /logout 으로 로그아웃)
- 비밀번호는 Cloudflare 비밀값 APP_PASSWORD 에만 보관 (저장소에 없음). 바꾸면 모든 기기 로그아웃
- 비밀번호가 등록되지 않으면 앱을 열지 않고 안내 화면만 표시
- /api/health 는 잠금 없이 상태(lock: on/not-set) 표시
- 앱(index.html v3.179)은 변경 없음

## cf-1 (2026-12-14)
- Cloudflare Workers 배포 구조 추가 (wrangler.jsonc, worker/index.js)
- 배포 전 빠른 점검(scripts/check.mjs): 버전 표기, 스크립트 문법, API 키 유출 검사
