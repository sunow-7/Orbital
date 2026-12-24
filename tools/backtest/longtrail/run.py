import json, glob, os, numpy as np, pandas as pd
O = []
for f in glob.glob('/tmp/nv/all/*.json'):
    R = [r for r in json.load(open(f)) if r[4] and r[1] and r[2] and r[3]]
    if len(R) < 160: continue
    d = np.array([r[0] for r in R]); o, h, l, c, v, raw = (np.array([float(r[i]) for r in R]) for i in range(1, 7)); m = np.array([x[:7] for x in d])
    tr = np.maximum(h[1:], c[:-1]) - np.minimum(l[1:], c[:-1]); atr = np.r_[np.nan, pd.Series(tr).rolling(14).mean().values]
    for i in np.flatnonzero(m[1:] != m[:-1]) + 1:
        if i < 20 or raw[i] * v[i] < 1e9 or not atr[i] > 0: continue
        for H in (120, 240):
            if i + H >= len(c): continue
            s = slice(i + 1, i + H + 1); pk = np.maximum.accumulate(np.r_[c[i], h[s]])[:-1]
            row = [m[i], H, c[i + H] / c[i] - 1]
            for k in (2, 2 * (H / 20) ** .5):
                w = min(.95, max(.01, k * atr[i] / c[i])); st = pk * (1 - w); hit = np.flatnonzero(l[s] <= st)
                j = hit[0] if len(hit) else -1; row += [(min(o[s][j], st[j]) if j >= 0 else c[i + H]) / c[i] - 1, (j + 1) if j >= 0 else H]
            O.append(row)
D = pd.DataFrame(O, columns=['m', 'H', 'hold', 'a2', 'a2d', 'sq', 'sqd']); print(len(D), D.m.min(), D.m.max()); out = {}
for H, g in D.groupby('H'):
    for k, n in (('hold', '들고 있기'), ('a2', 'ATR×2'), ('sq', '√t 폭')):
        x = g[k] - .003; q = x.groupby(g.m).mean()
        out[f'{H}일 {n}'] = dict(평균=round(q.mean() * 100, 1), 가운데=round(x.median() * 100, 1), 손해=round((x < 0).mean() * 100), 큰손해=round((x < -.3).mean() * 100, 1), 두배=round((x > 1).mean() * 100, 1), 보유일=H if k == 'hold' else int(g[k + 'd'].median()), 달=len(q), 건=len(x), 앞=round(q[q.index < '2024-07'].mean() * 100, 1), 뒤=round(q[q.index >= '2024-07'].mean() * 100, 1))
for k, z in out.items(): print(k, z)
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'res.json'), 'w'), ensure_ascii=False, indent=1)
