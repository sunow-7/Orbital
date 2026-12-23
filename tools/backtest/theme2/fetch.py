# 네이버 업종 79개의 종목 → /tmp/ind/ind.json {종목: 업종 이름}
import json, urllib.request as u, concurrent.futures as f
def g(x): return json.load(u.urlopen(u.Request('https://m.stock.naver.com/api/stocks/' + x, headers={'User-Agent': 'Mozilla/5.0'}), timeout=15))
G = g('industry?page=1&pageSize=100')['groups']
def one(q):
    out, p = [], 1
    while True:
        s = g(f"industry/{q['no']}?page={p}&pageSize=100")['stocks']; out += [x['itemCode'] for x in s]
        if len(s) < 100: return q['name'], out
        p += 1
with f.ThreadPoolExecutor(6) as ex: R = list(ex.map(one, G))
M = {c: n for n, L in R for c in L}
json.dump(M, open('/tmp/ind/ind.json', 'w'), ensure_ascii=False); print(len(G), len(M), sorted(((len(L), n) for n, L in R), reverse=True)[:8])
