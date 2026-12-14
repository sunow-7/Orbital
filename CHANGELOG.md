# ORBITAL 변경 기록

## cf-2 (2026-12-14)
- 비밀번호 잠금 추가: 로그인한 기기만 앱을 열 수 있음 (90일 유지, /logout 으로 로그아웃)
- 비밀번호는 Cloudflare 비밀값 APP_PASSWORD 에만 보관 (저장소에 없음). 바꾸면 모든 기기 로그아웃
- 비밀번호가 등록되지 않으면 앱을 열지 않고 안내 화면만 표시
- /api/health 는 잠금 없이 상태(lock: on/not-set) 표시
- 앱(index.html v3.179)은 변경 없음

## cf-1 (2026-12-14)
- Cloudflare Workers 배포 구조 추가 (wrangler.jsonc, worker/index.js)
- 배포 전 빠른 점검(scripts/check.mjs): 버전 표기, 스크립트 문법, API 키 유출 검사
