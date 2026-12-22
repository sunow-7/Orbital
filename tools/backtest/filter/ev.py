import json, pandas as pd, numpy as np
R=pd.DataFrame(json.load(open('sig.json')),columns=['nm','lg','d','code','val','rh','rt'])
S=pd.read_parquet('score.parquet'); R=R.merge(S,on=['d','code'],how='left')
print('missing score', R.g.isna().mean().round(3))
def pick(df):  # 하루 10개, 거래대금 큰 순
    return df.sort_values('val',ascending=False).groupby(['nm','d']).head(10)
V={'A 원래대로':pick(R), 'B 많이 흔들리는 종목 빼기':pick(R[R.vp<=0.7]), 'C AI 점수로 거르기':pick(R[R.gp>=0.5])}
half=lambda df: (df[df.d<'2025-07'], df[df.d>='2025-07'])
out={'sets':{}, 'all':{}}
n0=len(V['A 원래대로'])
for k,df in V.items():
    a,b=half(df)
    out['all'][k]={'n':len(df),'keep':round(len(df)/n0*100),'avg':round(df.rt.mean(),2),'win':round((df.rt>0).mean()*100,1),'h1':round(a.rt.mean(),2),'h2':round(b.rt.mean(),2),'hold':round(df.rh.mean(),2),'hwin':round((df.rh>0).mean()*100,1)}
    for nm,g in df.groupby('nm'):
        out['sets'].setdefault(nm,{'lg':g.lg.iloc[0]})[k]={'n':len(g),'avg':round(g.rt.mean(),2),'win':round((g.rt>0).mean()*100,1)}
print(json.dumps(out,ensure_ascii=False,indent=1)); json.dump(out,open('res.json','w'),ensure_ascii=False)
