import json, os, numpy as np, pandas as pd
R = pd.DataFrame(json.load(open('/tmp/flt/sig.json')), columns=['nm','lg','d','code','val','rh','rt'])
sd = []
for c in R.code.unique():
    p = f'/tmp/nv/all/{c}.json'
    if not os.path.exists(p): continue
    a = pd.DataFrame(json.load(open(p))); s = pd.Series(a[4].astype(float).values, index=a[0].astype(str))
    x = (s.pct_change().rolling(20).std() * 100).rename('sd').reset_index(); x.columns = ['d', 'sd']; x['code'] = c; sd.append(x)
R = R.merge(pd.concat(sd), on=['d', 'code'], how='left')
pick = lambda df: df.sort_values('val', ascending=False).groupby(['nm', 'd']).head(10)
A, B, X = pick(R), pick(R[~(R.sd > 7)]), pick(R)[lambda d: d.sd > 7]
f = lambda g: dict(n=len(g), avg=round(g.rt.mean(), 2), win=round((g.rt > 0).mean() * 100, 1), worst5=round(g.rt.quantile(.05), 1), h1=round(g[g.d < '2025-07'].rt.mean(), 2), h2=round(g[g.d >= '2025-07'].rt.mean(), 2))
out = {'σ 없음': int(R.sd.isna().sum()), '원래': f(A), '7% 초과 빼기': f(B), '뺀 것(7% 초과)': f(X), '남은 것(7% 이하)': f(A[A.sd <= 7]), '조건식별 뺀 비율%': (A.sd > 7).groupby(A.nm).mean().mul(100).round(1).to_dict()}
print(json.dumps(out, ensure_ascii=False, indent=1)); json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'res.json'), 'w'), ensure_ascii=False, indent=1)
