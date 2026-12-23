import json, os, numpy as np, pandas as pd
I = json.load(open('/tmp/ind/ind.json'))
R = pd.DataFrame(json.load(open('/tmp/flt/sig.json')), columns=['nm', 'lg', 'd', 'code', 'val', 'rh', 'rt'])
R['ind'] = R.code.map(I)
S1 = R[R.nm.str.startswith('1단계')]; S2 = R[R.nm.str.startswith('2단계')].copy()
sd = []
for c in S2.code.unique():
    p = f'/tmp/nv/all/{c}.json'
    if not os.path.exists(p): continue
    a = pd.DataFrame(json.load(open(p))); s = pd.Series(a[4].astype(float).values, index=a[0].astype(str).values)
    x = (s.pct_change().rolling(20).std() * 100).reset_index(); x.columns = ['d', 'sd']; x['code'] = c; sd.append(x)
S2 = S2.merge(pd.concat(sd), on=['d', 'code'], how='left'); miss = S2.sd.isna().mean(); S2 = S2[S2.sd <= 7]
n = S1[S1.ind.notna() & (S1.ind != '기타')].groupby(['d', 'ind']).code.nunique().rename('hot').reset_index()
S2 = S2.merge(n, on=['d', 'ind'], how='left'); S2['hot'] = S2.hot.fillna(0)
pick = lambda q: q.sort_values('val', ascending=False).groupby('d').head(10)
def st(q):
    a, b = q[q.d < '2025-07'], q[q.d >= '2025-07']
    return dict(n=len(q), days=q.d.nunique(), avg=round(q.rt.mean(), 2), med=round(q.rt.median(), 2), win=round((q.rt > 0).mean() * 100, 1), h1=round(a.rt.mean(), 2), h2=round(b.rt.mean(), 2), hold=round(q.rh.mean(), 2))
out = {'σ 없음 비율': round(miss, 3), '업종 없음/기타 비율': round((S2.ind.isna() | (S2.ind == '기타')).mean(), 3), '1 2단계 전체': st(pick(S2))}
for k, m in (('A 2종목 이상', 2), ('B 1종목 이상', 1)):
    q, c = pick(S2[S2.hot >= m]), S2[S2.hot < m]; c = pick(c[c.d.isin(q.d.unique())])
    x = (q.groupby('d').rt.mean() - c.groupby('d').rt.mean()).dropna(); L = 10; e = x - x.mean()   # 10일 겹침: 뉴이-웨스트
    v = (e @ e) / len(e) + 2 * sum((1 - j / (L + 1)) * (e.values[j:] @ e.values[:-j]) / len(e) for j in range(1, L + 1))
    h = x.index < '2025-07'
    out[k] = dict(뜬업종=st(q), 같은날_다른업종=st(c), 하루차이=round(x.mean(), 2), t=round(x.mean() / (v / len(e)) ** .5, 2), 차이_앞=round(x[h].mean(), 2), 차이_뒤=round(x[~h].mean(), 2))
print(json.dumps(out, ensure_ascii=False, indent=1)); json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'res.json'), 'w'), ensure_ascii=False, indent=1)
