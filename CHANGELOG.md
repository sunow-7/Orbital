# ORBITAL 변경 기록

## 파일 구조 (v3.180~)
- index.html : 화면 뼈대(HTML)
- style.css  : 모양
- data.js    : 큰 고정 데이터(중국어 회화 ZH, 상식퀴즈 TRIVIA, 기억 점 SEED_DOTS)
- app.js     : 기능
- worker/index.js : 서버(비밀번호 잠금, 이후 바로질문·동기화)
- 새 버전: index.html의 화면 버전(vX.Y)과 ?v= 꼬리표를 함께 올린다 (빠른 점검이 확인)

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
