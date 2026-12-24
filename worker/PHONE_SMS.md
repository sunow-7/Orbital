# 「말로 전화」 앱에 문자 보내기 붙이기

서버 쪽(worker/call.js, 도구 orbital_sms)은 되어 있다. 앱(kr.sunow.voicecall)은 아래만 고치면 된다. 앱 소스는 이 저장소에 없다.

1. 권한: AndroidManifest 에 `android.permission.SEND_SMS` 추가, 앱 화면에서 허용받기. 허용됐을 때만 2번처럼 물어본다.
2. 대기: `GET /phone/next?sms=1`. `sms=1` 없이 물으면 문자 요청은 오지 않는다.
3. 받는 값: `call: { rid, name, number, kind, typ, body }`. `typ` 이 `call` 이면 지금처럼 전화, `sms` 면 문자. **`sms` 를 전화로 걸면 안 된다.** 모르는 `typ` 은 버린다.
4. 문자 순서 (전화와 같음)
   - 연락처에서 번호 찾기. 여럿이면 `ack {state:"ask", msg:"후보들"}`, 없으면 `ack {state:"fail", msg:"이유"}`.
   - `ack {state:"soon", msg:"상대 이름"}` 뒤 소리로 「○○에게 문자 보낼게요」, 몇 초 기다리며 취소 받기. 취소면 `ack {state:"cancel"}`.
   - 보내기 직전 `ack {state:"calling"}`. 답의 `go` 가 `true` 일 때만 보낸다. 통신 실패도 보내지 않는다. 요청은 만든 지 30초가 지나면 무효.
5. 보내기: `SmsManager.divideMessage` + `sendMultipartTextMessage` (한글 70자가 넘으면 나뉨). `sentIntent` 결과를 보고 「보냈어요」 / 「못 보냈어요」 를 소리로 알린다. 실패해도 저절로 다시 보내지 않는다.
