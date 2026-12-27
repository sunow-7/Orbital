"""커넥터 로그인 흉내: 클로드처럼 등록 → 비밀번호로 승인 → 열쇠 받기. 다른 점검이 함께 쓴다."""
import base64, hashlib, json, secrets, urllib.error, urllib.parse, urllib.request
B = "http://127.0.0.1:8787"; PW = "test-pass-1234"; CB = "https://claude.ai/api/mcp/auth_callback"
class No(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a): return None
op = urllib.request.build_opener(No)
def http(path, data=None, headers=None, method=None):
    try: r = op.open(urllib.request.Request(B + path, data, headers or {}, method=method), timeout=45)
    except urllib.error.HTTPError as e: r = e
    return r.status, r.headers, r.read().decode()
def form(path, d, h=None): return http(path, urllib.parse.urlencode(d).encode(), {"Content-Type": "application/x-www-form-urlencoded", **(h or {})})
def pkce():
    v = secrets.token_urlsafe(48); return v, base64.urlsafe_b64encode(hashlib.sha256(v.encode()).digest()).decode().rstrip("=")
def ask(client, chal, **more): return {"response_type": "code", "client_id": client, "redirect_uri": CB, "state": "st&1", "code_challenge": chal, "code_challenge_method": "S256", "resource": B + "/mcp", **more}
def register(uri=CB):
    s, _, t = http("/oauth/register", json.dumps({"redirect_uris": [uri]}).encode(), {"Content-Type": "application/json"}); return s, json.loads(t)
def code(client, chal):
    s, h, t = form("/oauth/authorize", {**ask(client, chal), "password": PW}); assert s == 303, (s, t[-300:])
    return dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(h["Location"]).query)), h["Location"]
def token(**d):
    s, _, t = form("/oauth/token", d); return s, json.loads(t)
def connect():
    c = register()[1]["client_id"]; v, ch = pkce(); q, _ = code(c, ch)
    s, t = token(grant_type="authorization_code", code=q["code"], client_id=c, redirect_uri=CB, code_verifier=v); assert s == 200, t
    return {"client": c, "code": q["code"], "verifier": v, **t}
