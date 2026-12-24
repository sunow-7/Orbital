"""전화 연결 점검: 클로드 쪽(/mcp)과 휴대폰 쪽(/phone)을 흉내 낸다. 실제 전화는 걸지 않는다.
사용: bash tests/serve_local.sh && python3 tests/call_check.py"""
import json, threading, time, urllib.request, urllib.error, http.cookiejar, urllib.parse
B = "http://127.0.0.1:8787"; PW = "test-pass-1234"; bad = 0
def ok(what, cond, got=""):
    global bad
    bad += not cond
    print(("✔ " if cond else "✖ ") + what + ("" if cond else f" → {got}"))
def req(path, body=None, tok=None):
    h = {"Content-Type": "application/json"}
    if tok: h["Authorization"] = "Bearer " + tok
    r = urllib.request.Request(B + path, None if body is None else json.dumps(body).encode(), h)
    try:
        with urllib.request.urlopen(r, timeout=45) as x: return x.status, json.load(x)
    except urllib.error.HTTPError as e:
        try: return e.code, json.load(e)
        except Exception: return e.code, {}
# 로컬은 http라 Secure 쿠키를 손으로 붙인다
class No(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a): return None
try: urllib.request.build_opener(No).open(B + "/login", urllib.parse.urlencode({"password": PW}).encode()); ck = ""
except urllib.error.HTTPError as e: ck = e.headers["Set-Cookie"].split(";")[0]
link = json.load(urllib.request.urlopen(urllib.request.Request(B + "/api/inbox/link", headers={"Cookie": ck})))["url"]
M = "/mcp/" + link.split("/mcp/")[1]
def tool(name, /, **a):
    r = req(M, {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": name, "arguments": a}})[1]["result"]
    return ("실패|" if r.get("isError") else "") + r["content"][0]["text"]
def bg(f):
    out = []; t = threading.Thread(target=lambda: out.append(f())); t.start(); return lambda: (t.join(), out[0])[1]

names = [t["name"] for t in req(M, {"jsonrpc": "2.0", "id": 1, "method": "tools/list"})[1]["result"]["tools"]]
ok("도구 6개", names == ["orbital_save_record", "orbital_add_schedule", "orbital_list_topics", "orbital_call", "orbital_sms", "orbital_call_cancel"], names)
ok("틀린 비밀번호 거절", req("/phone/pair", {"password": "x"})[0] == 401)
ok("열쇠 없이 거절", req("/phone/next")[0] == 401 and req("/phone/next", tok="abc")[0] == 401)
T = req("/phone/pair", {"password": PW})[1]["token"]
ok("열쇠가 클로드 열쇠와 다름", T not in M and M[5:] not in T)
ok("클로드 열쇠로 휴대폰 입구 거절", req("/phone/next", tok=M[5:])[0] == 401)
r = tool("orbital_call", name="엄마"); ok("앱이 꺼져 있으면 바로 실패", "대기 중이 아니" in r, r)
for n, w in [("119", "긴급"), ("060-123-4567", "유료"), ("0012025550123", "국제"), ("abc", "형식")]:
    r = tool("orbital_call", name="x", number=n); ok(f"{n} 거절", r.startswith("실패") and w in r, r)

p = bg(lambda: req("/phone/next", tok=T)[1]); time.sleep(2)
t0 = time.time(); c = bg(lambda: tool("orbital_call", name="도경종합철물", number="062-471-7823"))
q = p()["call"]; took = time.time() - t0
ok(f"휴대폰이 요청을 받음 ({took:.1f}초)", q and q["number"] == "0624717823" and q["name"] == "도경종합철물", q)
ok("걸기 전 상태 go", req("/phone/state?rid=" + q["rid"], tok=T)[1]["go"])
ok("곧 걸기 알림", req("/phone/ack", {"rid": q["rid"], "state": "soon", "msg": "도경종합철물"}, T)[1]["go"])
r = c(); ok("클로드에게 답", "곧 전화" in r and "도경종합철물" in r, r)
ok("발신 직전 확인 go", req("/phone/ack", {"rid": q["rid"], "state": "calling"}, T)[1]["go"])
ok("같은 요청으로 두 번 못 검", not req("/phone/ack", {"rid": q["rid"], "state": "calling"}, T)[1]["go"])
r = tool("orbital_call_cancel"); ok("걸린 뒤 취소는 없음", "멈출 전화가 없" in r, r)

def take(**a):
    p = bg(lambda: req("/phone/next", tok=T)[1]); time.sleep(1.2); c = bg(lambda: tool("orbital_call", **a)); return p()["call"], c
q, c = take(name="김 과장"); req("/phone/ack", {"rid": q["rid"], "state": "ask", "msg": "김철수 과장, 김영희 과장"}, T)
r = c(); ok("여러 명이면 되묻기", "되물어" in r and "김영희" in r, r)
q, c = take(name="엄마"); req("/phone/ack", {"rid": q["rid"], "state": "soon", "msg": "엄마"}, T); c()
r = tool("orbital_call_cancel"); ok("3초 안 취소", "멈췄어요" in r, r)
ok("취소 뒤 휴대폰은 안 검", not req("/phone/state?rid=" + q["rid"], tok=T)[1]["go"] and not req("/phone/ack", {"rid": q["rid"], "state": "calling"}, T)[1]["go"])
q, c = take(name="아빠"); r = c()
ok("휴대폰이 답 없으면 버림", "답하지 않아" in r and not req("/phone/ack", {"rid": q["rid"], "state": "calling"}, T)[1]["go"], r)
t0 = time.time(); r = req("/phone/next", tok=T)[1]; ok(f"빈 대기 {time.time()-t0:.0f}초 뒤 빈 답", r["call"] is None and 23 < time.time() - t0 < 32, r)
# 문자
r = tool("orbital_sms", name="엄마", text="가는 중"); ok("옛 앱이면 문자 거절", r.startswith("실패") and "새 버전" in r, r)
def nxt(q="?sms=1"): return req("/phone/next" + q, tok=T)[1]
def take_sms(**a):
    p = bg(nxt); time.sleep(1.2); c = bg(lambda: tool("orbital_sms", **a)); return p()["call"], c
q, c = take_sms(name="엄마", text="10분 뒤 도착해요\n먼저 드세요")
ok("문자 요청을 받음", q and q["typ"] == "sms" and q["body"] == "10분 뒤 도착해요\n먼저 드세요", q)
req("/phone/ack", {"rid": q["rid"], "state": "soon", "msg": "엄마"}, T); r = c(); ok("곧 보낸다고 답", "곧 문자" in r, r)
ok("보내기 직전 확인 go", req("/phone/ack", {"rid": q["rid"], "state": "calling"}, T)[1]["go"])
ok("두 번 못 보냄", not req("/phone/ack", {"rid": q["rid"], "state": "calling"}, T)[1]["go"])
q, c = take_sms(name="엄마", text="취소할 문자"); req("/phone/ack", {"rid": q["rid"], "state": "soon"}, T); c()
r = tool("orbital_call_cancel"); ok("문자 취소", "문자는 보내지 않" in r and not req("/phone/ack", {"rid": q["rid"], "state": "calling"}, T)[1]["go"], r)
r = tool("orbital_sms", name="엄마", text=" "); ok("빈 내용 거절", r.startswith("실패"), r)
r = tool("orbital_sms", name="엄마", text="가" * 501); ok("긴 내용 거절", r.startswith("실패") and "너무 길" in r, r)
r = tool("orbital_sms", name="x", number="119", text="a"); ok("긴급 번호 문자 거절", r.startswith("실패"), r)
# 새 앱이 방금 물어본 뒤 옛 앱이 물어보는 경우: 문자 요청은 옛 앱에 가면 안 된다
p = bg(lambda: nxt("")); time.sleep(1.5); r = tool("orbital_sms", name="엄마", text="a"); ok("옛 앱에는 문자가 안 감", r.startswith("실패") and p()["call"] is None, r)
q, c = take(name="아빠"); ok("전화는 옛 앱에도 그대로", q and q["typ"] == "call" and q["body"] == "", q); req("/phone/ack", {"rid": q["rid"], "state": "fail", "msg": "끝"}, T); c()
print("✔ 전화·문자 점검 통과" if not bad else f"✖ 실패 {bad}개"); raise SystemExit(bad > 0)
