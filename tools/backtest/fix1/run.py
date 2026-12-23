import json, os, pandas as pd
P = pd.read_parquet('/tmp/flt/panel.parquet', columns=['d', 'code', 'vol20']); P = P[P.d >= '2024-01-02']
q = P.groupby('d').vol20.quantile(.7) * 100; X = round(q.median(), 1); print('X', X, 'σ70 범위', q.quantile([.05, .95]).round(1).tolist())
R = pd.DataFrame(json.load(open('/tmp/flt/sig.json')), columns=['nm', 'lg', 'd', 'code', 'val', 'rh', 'rt']).merge(P, on=['d', 'code'], how='left')
R['s'] = R.vol20 * 100
pick = lambda z: z.sort_values('val', ascending=False).groupby('d').head(10)
def st(z):
    a, b = z[z.d < '2025-07'], z[z.d >= '2025-07']; w, l = z.rt[z.rt > 0], z.rt[z.rt <= 0]
    return dict(n=len(z), avg=round(z.rt.mean(), 2), med=round(z.rt.median(), 2), win=round((z.rt > 0).mean() * 100, 1), h1=round(a.rt.mean(), 2), h2=round(b.rt.mean(), 2), 이익평균=round(w.mean(), 1), 손실평균=round(l.mean(), 1))
out = {'X': X}
for nm, g in R.groupby('nm'):
    a, b = pick(g[g.s <= 7]), pick(g[g.s <= X]); x = (b.groupby('d').rt.mean() - a.groupby('d').rt.mean()).dropna(); e = (x - x.mean()).values
    v = (e @ e) / len(e) + 2 * sum((1 - j / 11) * (e[j:] @ e[:-j]) / len(e) for j in range(1, 11))
    out[nm] = dict(지금=st(a), 개선=st(b), t=round(x.mean() / (v / len(e)) ** .5, 2) if v > 0 else None)
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'res.json'), 'w'), ensure_ascii=False, indent=1)
for k, v in out.items(): print(k, v)
