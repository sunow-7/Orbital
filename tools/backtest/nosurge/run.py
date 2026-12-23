import json, os, numpy as np, pandas as pd
R = pd.DataFrame(json.load(open('/tmp/flt/sig.json')), columns=['nm', 'lg', 'd', 'code', 'val', 'rh', 'rt']); F = []
for k in R.code.unique():
    p = f'/tmp/nv/all/{k}.json'
    if not os.path.exists(p): continue
    a = pd.DataFrame([r for r in json.load(open(p)) if r[4] and r[0] >= '2023-09-01'], columns=['d', 'o', 'h', 'l', 'c', 'v', 'raw']); o, c, v = (a[x].astype(float) for x in 'ocv')
    r = c.pct_change(); s = r.rolling(20).std(); g = [c.shift(4 * j) / c.shift(4 * j + 4) - 1 for j in range(5)]
    F.append(pd.DataFrame({'d': a.d, 'code': k, 's': s * 100, 'up': r >= .29, 'big': (r >= .1) & (c > o) & (v >= 3 * v.shift(1).rolling(20).mean()), 'q': (g[0] > s) & np.logical_and.reduce([x.abs() <= s for x in g[1:]])}))
R = R.merge(pd.concat(F), on=['d', 'code'], how='left'); R = R[R.s <= 7]; R['su'] = (R.up | R.big | R.q).astype(bool)
pick = lambda z: z.sort_values('val', ascending=False).groupby(['nm', 'd']).head(10)
V = {'그대로': pick(R), '빼기': pick(R[~R.su]), '급등만': pick(R[R.su])}
def st(z):
    a, b = z[z.d < '2025-07'], z[z.d >= '2025-07']; f = lambda x: round(float(x), 2) if len(z) else None
    return dict(n=len(z), avg=f(z.rt.mean()), win=f((z.rt > 0).mean() * 100), h1=f(a.rt.mean()), h2=f(b.rt.mean()), n1=len(a), n2=len(b), hold=f(z.rh.mean()), med=f(z.rt.median()), top=f((z.rt >= 20).mean() * 100), aw=f(z.rt[z.rt > 0].mean()), al=f(z.rt[z.rt <= 0].mean()))
out = {'합계': {k: st(z) for k, z in V.items()}}
for nm in R.nm.unique(): out[nm] = {k: st(z[z.nm == nm]) for k, z in V.items()}
x = (V['급등만'].groupby('d').rt.mean() - V['빼기'].groupby('d').rt.mean()).dropna(); e = (x - x.mean()).values; n = len(e); w = (e @ e) / n + 2 * sum((1 - j / 11) * (e[j:] @ e[:-j]) / n for j in range(1, 11))
out['급등만−빼기 날마다'] = dict(diff=round(x.mean(), 2), t=round(x.mean() / (w / n) ** .5, 2), days=n); out['모양별'] = {k: st(R[R[k] == True]) for k in ('up', 'big', 'q')}
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'res.json'), 'w'), ensure_ascii=False, indent=1)
for k, z in out.items():
    print(k); [print('   ', i, j) for i, j in z.items()]
