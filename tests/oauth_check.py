"""커넥터 로그인 점검: 정상 연결과 뚫기 시도.
사용: bash tests/serve_local.sh && python3 tests/oauth_check.py  (마지막에 비밀번호 제한을 걸어 두므로 다른 점검보다 나중에)"""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from orbauth import *
bad = 0
def ok(what, cond, got=""):
    global bad
    bad += not cond; print(("✔ " if cond else "✖ ") + what + ("" if cond else f" → {got}"))
LIST = json.dumps({"jsonrpc": "2.0", "id": 1, "method": "tools/list"}).encode()
def mcp(tok=None, path="/mcp", body=LIST): return http(path, body, {"Content-Type": "application/json", **({"Authorization": "Bearer " + tok} if tok else {})})

s, h, t = mcp(); ok("열쇠 없이 401", s == 401 and "tools" not in t, (s, t))
meta = h["WWW-Authenticate"].split('resource_metadata="')[1].rstrip('"')
r = json.loads(http(meta.replace(B, ""))[2]); ok("로그인 위치 안내", r["resource"] == B + "/mcp" and r["authorization_servers"] == [B], r)
a = json.loads(http("/.well-known/oauth-authorization-server")[2]); ok("S256·등록 안내", a["code_challenge_methods_supported"] == ["S256"] and a["registration_endpoint"] == B + "/oauth/register", a)
ok("GET 도 401", http("/mcp")[0] == 401); ok("가짜 열쇠 401", mcp("x" * 43)[0] == 401)
ok("예전 열쇠 주소는 404", mcp(path="/mcp/" + "a" * 32)[0] == 404)
for m in ("initialize", "tools/call"): ok(f"열쇠 없이 {m} 거절", mcp(body=json.dumps([{"jsonrpc": "2.0", "id": 1, "method": m, "params": {"name": "orbital_call_cancel"}}]).encode())[0] == 401)

ok("다른 사이트로는 등록 거절", register("https://evil.example/cb")[0] == 400)
v, ch = pkce(); c = register()[1]["client_id"]
s, h, t = http("/oauth/authorize?" + urllib.parse.urlencode(ask(c, ch, state='"><script>x</script>')))
ok("승인 화면", s == 200 and "연결 허락" in t and "<script>" not in t and h["X-Frame-Options"] == "DENY", s)
for w, m in [("다른 사이트로 보내기", {"redirect_uri": "https://evil.example/cb"}), ("비슷한 주소", {"redirect_uri": CB + ".evil.example"}), ("PKCE plain", {"code_challenge_method": "plain"}), ("다른 서버용", {"resource": "https://evil.example/mcp"})]:
    s, h, t = form("/oauth/authorize", {**ask(c, ch, **m), "password": PW}); ok(w + " 거절", s == 400 and not h["Location"], s)
s, h, t = form("/oauth/authorize", {**ask(c, ch), "password": "no"}); ok("틀린 비밀번호 거절", s == 401 and not h["Location"], s)

q, loc = code(c, ch); ok("클로드로 돌려보냄", loc.startswith(CB + "?") and q["state"] == "st&1", loc)
A = dict(grant_type="authorization_code", client_id=c, redirect_uri=CB)
ok("틀린 verifier 거절", token(**A, code=q["code"], code_verifier="z" * 50)[0] == 400)
q, _ = code(c, ch); ok("다른 클라이언트 거절", token(**{**A, "client_id": "other"}, code=q["code"], code_verifier=v)[0] == 400)
k = connect(); T = k["access_token"]
s, _, t = mcp(T); ok("승인 뒤 도구 6개", s == 200 and len(json.loads(t)["result"]["tools"]) == 6, (s, t[:200]))
ok("갱신 열쇠로는 도구 못 씀", mcp(k["refresh_token"])[0] == 401); ok("접속 열쇠로 앱 화면·동기화 못 봄", http("/api/sync/doc", None, {"Authorization": "Bearer " + T})[0] == 401)
R = dict(grant_type="refresh_token", client_id=k["client"])
s, n = token(**R, refresh_token=k["refresh_token"]); ok("갱신", s == 200 and mcp(n["access_token"])[0] == 200 and n["refresh_token"] != k["refresh_token"], n)
ok("바로 다시 갱신해도 됨(답을 못 받았을 때)", token(**R, refresh_token=k["refresh_token"])[0] == 200)
ok("다른 클라이언트의 갱신 거절", token(grant_type="refresh_token", client_id="other", refresh_token=n["refresh_token"])[0] == 400)
ok("승인 번호 두 번 쓰면 거절", token(grant_type="authorization_code", client_id=k["client"], redirect_uri=CB, code=k["code"], code_verifier=k["verifier"])[0] == 400)
ok("그리고 그 연결은 끊김", mcp(n["access_token"])[0] == 401)

with ThreadPoolExecutor(25) as ex: st = list(ex.map(lambda i: form("/login", {"password": f"no{i}"})[0], range(25)))
ok("동시에 25번 틀려도 10번만 확인", st.count(401) == 10 and st.count(429) == 15, st)
ok("막힌 동안 맞는 비밀번호도 기다림(세 입구 모두)", form("/login", {"password": PW})[0] == 429 and form("/oauth/authorize", {**ask(c, ch), "password": PW})[0] == 429 and http("/phone/pair", json.dumps({"password": PW}).encode())[0] == 429)
print("모두 통과" if not bad else f"{bad}개 실패"); sys.exit(1 if bad else 0)
