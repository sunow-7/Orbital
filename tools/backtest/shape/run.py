import json, os, glob, numpy as np, pandas as pd
F = []
for f in glob.glob('/tmp/nv/all/*.json'):
    R = [r for r in json.load(open(f)) if r[0] >= '2023-06-01' and r[4] and r[1]]
    if len(R) < 140: continue
    a = pd.DataFrame(R, columns=['d', 'o', 'h', 'l', 'c', 'v', 'raw']); o, h, l, c, v = (a[k].astype(float) for k in 'ohlcv')
    r = c.pct_change(); s = r.rolling(20).std(); m5, m20, m60 = (c.rolling(n).mean() for n in (5, 20, 60)); va = v.shift(1).rolling(20).mean()
    body, rng, pc = c - o, (h - l).replace(0, np.nan), c.shift(1); hi = lambda n, k=1: h.shift(k).rolling(n).max(); lo = lambda n, k=1: l.shift(k).rolling(n).min()
    x = pd.DataFrame({'d': a.d, 'val': a.raw * v / 1e8, 'raw': a.raw, 'f5': c.shift(-5) / c - 1, 'f20': c.shift(-20) / c - 1})
    P = {}
    P['장대양봉 + 거래량 3배'] = (r >= .1) & (v >= 3 * va) & (body > 0)
    P['장대음봉 + 거래량 3배'] = (r <= -.1) & (v >= 3 * va) & (body < 0)
    P['상한가 (29%↑)'] = r >= .29
    P['망치형 (20일 저점 근처)'] = ((np.minimum(o, c) - l) >= 2 * body.abs()) & ((h - np.maximum(o, c)) <= .3 * body.abs() + .05 * rng) & (l <= lo(20)) & (rng / c > .02)
    P['유성형 (20일 고점 근처)'] = ((h - np.maximum(o, c)) >= 2 * body.abs()) & ((np.minimum(o, c) - l) <= .3 * body.abs() + .05 * rng) & (h >= hi(20)) & (rng / c > .02)
    up1, dn1 = (body / o > .01), (body / o < -.01)
    P['적삼병 (양봉 3개)'] = up1 & up1.shift(1, fill_value=False) & up1.shift(2, fill_value=False) & (c > pc) & (pc > c.shift(2))
    P['흑삼병 (음봉 3개)'] = dn1 & dn1.shift(1, fill_value=False) & dn1.shift(2, fill_value=False) & (c < pc) & (pc < c.shift(2))
    P['상승 장악형 (하락 뒤)'] = (body > 0) & (body.shift(1) < 0) & (c >= o.shift(1)) & (o <= pc) & (pc / c.shift(10) < .93)
    P['하락 장악형 (상승 뒤)'] = (body < 0) & (body.shift(1) > 0) & (c <= o.shift(1)) & (o >= pc) & (pc / c.shift(10) > 1.07)
    P['골든크로스 (5일선↑20일선)'] = (m5 > m20) & (m5.shift(1) <= m20.shift(1))
    P['데드크로스 (5일선↓20일선)'] = (m5 < m20) & (m5.shift(1) >= m20.shift(1))
    P['골든크로스 (20일선↑60일선)'] = (m20 > m60) & (m20.shift(1) <= m60.shift(1))
    P['데드크로스 (20일선↓60일선)'] = (m20 < m60) & (m20.shift(1) >= m60.shift(1))
    P['60일 신고가 돌파 + 거래량 2배'] = (c > hi(60)) & (pc <= hi(60, 2)) & (v >= 2 * va)
    P['60일 신저가 이탈'] = (c < lo(60)) & (pc >= lo(60, 2))
    box = (hi(20) / lo(20) < 1.12)
    P['좁은 박스 위로 돌파'] = box & (c > hi(20)); P['좁은 박스 아래로 이탈'] = box & (c < lo(20))
    # 두 바닥/두 봉우리: 앞 저점(11~40일 전)과 최근 저점(1~10일)이 3% 안, 사이 봉우리가 8% 이상 높고, 오늘 그 봉우리를 넘음
    L1, L2, M = l.shift(11).rolling(30).min(), l.shift(1).rolling(10).min(), h.shift(6).rolling(20).max()
    P['쌍바닥 완성 (W)'] = ((L1 / L2 - 1).abs() < .03) & (M / L2 > 1.08) & (c > M) & (pc <= M)
    H1, H2, N = h.shift(11).rolling(30).max(), h.shift(1).rolling(10).max(), l.shift(6).rolling(20).min()
    P['쌍봉 완성 (M)'] = ((H1 / H2 - 1).abs() < .03) & (N / H2 < .92) & (c < N) & (pc >= N)
    # 머리어깨: 토막 고점 3개 가운데가 5% 이상 높고 양 어깨 차이 5% 안, 목선 이탈
    A, B, C = h.shift(21).rolling(10).max(), h.shift(11).rolling(10).max(), h.shift(1).rolling(10).max(); nk = l.shift(1).rolling(25).min()
    P['머리어깨 목선 이탈'] = (B > 1.05 * A) & (B > 1.05 * C) & ((A / C - 1).abs() < .05) & (c < nk) & (pc >= nk.shift(1))
    for i, (k, q) in enumerate(P.items()): x['p%d' % i] = q.fillna(False).values
    seg = 0
    for j in range(5):
        g = c.shift(4 * (4 - j)) / c.shift(4 * (5 - j)) - 1; seg = seg * 3 + np.where(g > s, 2, np.where(g < -s, 0, 1))   # 0.5·σ·√4 = σ
    x['seg'] = np.where(s.notna(), seg, -1); F.append(x[(x.d >= '2024-01-02') & (x.val >= 10) & (x.raw >= 1000)])
names = list(P); D = pd.concat(F, ignore_index=True); D = D[D.seg >= 0]; print(len(D), D.d.min(), D.d.max(), D.d.nunique())
R = []
for H in (5, 20):
    Q = D.dropna(subset=['f%d' % H]).copy(); Q['u'] = (Q['f%d' % H] > 0).astype(float); Q['ex'] = Q.u - Q.groupby('d').u.transform('mean')
    Q['xr'] = (Q['f%d' % H] - Q.groupby('d')['f%d' % H].transform('mean')) * 100
    def st(nm, z):
        o = {'nm': nm, 'H': H}
        for t, w in (('a', z[z.d < '2025-07']), ('b', z[z.d >= '2025-07'])):
            y = w.groupby('d').ex.mean(); e = (y - y.mean()).values; n = len(e)
            v = (e @ e) / n + 2 * sum((1 - j / (H + 1)) * (e[j:] @ e[:-j]) / n for j in range(1, H + 1)) if n > H + 5 else 0
            o.update({t + 'n': len(w), t + 'd': n, t + 'up': round(w.u.mean() * 100, 1), t + 'ex': round(w.ex.mean() * 100, 1), t + 'xr': round(w.xr.mean(), 2), t + 't': round(y.mean() / (v / n) ** .5, 1) if v > 0 else 0})
        return o
    R.append(st('전체', Q))
    for i, k in enumerate(names): R.append(st(k, Q[Q['p%d' % i]]))
    for s_, z in Q.groupby('seg'): R.append(st('모양 ' + ''.join('↘→↗'[int(s_) // 3 ** (4 - j) % 3] for j in range(5)), z))
R = pd.DataFrame(R); json.dump(R.to_dict('records'), open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'res.json'), 'w'), ensure_ascii=False)
pd.set_option('display.width', 220, 'display.max_rows', 400, 'display.unicode.east_asian_width', True)
print(R[~R.nm.str.startswith('모양')].to_string(index=False))
g = R[(R.nm != '전체') & (R.an >= 200) & (R.bn >= 200) & (R.ad >= 60) & (R.bd >= 60)]; print('셀 수 있는 것', len(g))
for t in 'ab': print(t, '오른 비율 최저/최고', g[t + 'up'].min(), g[t + 'up'].max())
print('무조건', len(g[((g.aup >= 90) & (g.bup >= 90)) | ((g.aup <= 10) & (g.bup <= 10))]))
c1 = g[g.aex.abs() >= 5]; print('앞에서 ±5%p', len(c1), '뒤에서도 같은 방향', (np.sign(c1.aex) == np.sign(c1.bex)).sum()); k = c1[(np.sign(c1.aex) == np.sign(c1.bex)) & (c1.bex.abs() >= 5)]; print(k.to_string(index=False)); print('통과', (k.bt.abs() >= 2).sum())
print('앞뒤 상관', round(g.aex.corr(g.bex), 2)); print(c1.sort_values('aex').to_string(index=False)[:3500])
