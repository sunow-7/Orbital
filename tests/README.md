# 점검 방법
| 언제 | 무엇 | 명령 |
|---|---|---|
| 매번 (자동) | 빠른 점검: 파일 연결·버전 꼬리표·문법·API 키 | `node scripts/check.mjs` (Cloudflare 배포 때 자동 실행) |
| 화면 구조·공통 요소 변경, 묶음 배포 전 | 전체 점검: 폰·PC 크기로 모든 탭·설정 창, 오류·캡처 | `bash tests/serve_local.sh && python3 tests/full_check.py` |
| 동기화·백업·worker 변경 | 동기화 점검: 두 기기 흉내 | `bash tests/serve_local.sh && python3 tests/sync_check.py` |
| 관심 탭 폴더·예전 잠금·주식 리그 입구 변경 | 관심 탭 점검 | `bash tests/serve_local.sh && python3 tests/memo_check.py` |
| 일정 입력·행사 날짜 찾기(worker/event.js) 변경 | 행사 찾기 점검 | `bash tests/serve_local.sh && python3 tests/event_check.py` |
| 전화 연결(worker/call.js) 변경 | 전화 연결 점검 | `bash tests/serve_local.sh && python3 tests/call_check.py` |
| 클로드가 보낸 고침(inboxFix, worker/inbox.js) 변경 | 고침 점검: 그 기록만 바뀌고 예전 답이 남는지 | `bash tests/serve_local.sh && python3 tests/fix_check.py` |
| 커넥터 로그인(worker/oauth.js) 변경 | 커넥터 로그인 점검: 정상 연결과 뚫기 시도 | `bash tests/serve_local.sh && python3 tests/oauth_check.py` |
| 단타·장타 시세(worker/stock.js, stockpub.js, pc.js) 변경 | 며칠을 돌려 보기: 시세 채우기·사고팔기·1년 시세·PC 임시 종가 | `node tests/stk_check.mjs` |
| 이벤트별주가(evt.js, worker/evt.js) 변경 | 이벤트 점검: 적기·잠그기·채점, 화면 | `node tests/evt_check.mjs /tmp/evv/` (폴더를 먼저 만들 것) 뒤 `bash tests/serve_local.sh && python3 tests/evt_ui_check.py` |
| 「미래」·종목선별 후보(fut.js, worker/evtfut.js) 변경 | 예측·지켜보기·가상 매입·채점, 화면 | `node tests/fut_check.mjs /tmp/fut.json` 뒤 `bash tests/serve_local.sh && python3 tests/fut_ui_check.py` |
| 「갈림길」(rel.js, worker/evtrel.js) 변경 | 시세 받기·갈림길 나누기·구입과 마감·평균, 화면. 종목선별 두 칸 | `node tests/rel_check.mjs /tmp/rel.json` 뒤 `bash tests/serve_local.sh && NODE_PATH=$(npm root -g) node tests/rel_ui_check.cjs` |
| 「인생 포트폴리오에서 온 것」(pf.js, worker/evtpf.js) 변경 | 받기·사기·규칙대로 팔기·정지선, 화면 | `node tests/pf_check.mjs /tmp/pf.json` 뒤 `bash tests/serve_local.sh && python3 tests/pf_ui_check.py` |
| 공부 탭의 책 위치·문제 고르기(stBook, scOk, stQueue, stMake) 변경 | 책 따라가기 점검 | `bash tests/serve_local.sh && python3 tests/book_check.py` |
| 움직이는 원리 강의·보충보강(lec.js, stTutor) 변경 | 회로 풀이·장면·AI 거르기, 화면 | `node tests/lec_check.mjs` 뒤 `bash tests/serve_local.sh && node tests/lec_ui_check.cjs` |
| 일정 글 알아듣기(parseWhen) 변경 | 적은 말마다 날짜·시각·반복, 되묻기 | `node tests/when_check.mjs` |
| 일정 알림(worker/push.js) 변경 | 시각, 놓친 알림, 옮긴 일정, 전송 실패 | `node tests/push_check.mjs` |
| 일정 저장·동기화 합치기(saveSch, CS) 변경 | 두 기기에서 고치기·지우기, 쓰던 글, 저장 공간 참 | `bash tests/serve_local.sh && NODE_PATH=$(npm root -g) node tests/sch_ui_check.cjs` |
| 창 열고 닫기·뒤로가기(winSync), 알림 켜기(alertsOn) 변경 | 뒤로는 창만 닫힘, 켜는 단추 하나, 꺼짐 안내 | `bash tests/serve_local.sh && NODE_PATH=$(npm root -g) node tests/back_ui_check.cjs && NODE_PATH=$(npm root -g) node tests/alarm_ui_check.cjs` |
| 예비 주소에서 원래 주소로 옮기기 변경 | 옮기기 점검 | `bash tests/serve_local.sh && python3 tests/bring_check.py` |

필요: Node(npx), Python + playwright, Chrome(`CHROME` 환경변수로 경로 지정 가능).
- 풀이 노트·공학계산기 변경: `node tests/note_check.mjs` (서버 없이 바로 실행)
