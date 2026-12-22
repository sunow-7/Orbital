import numpy as np, pandas as pd, json
P=pd.read_parquet('/tmp/flt/panel.parquet')[['d','code','ex','vol20','lval']]
S=pd.read_parquet('/tmp/flt/score.parquet')[['d','code','g']]
E=pd.read_parquet('/tmp/ent/pe.parquet')
X=P.merge(S,on=['d','code']).merge(E,on=['d','code']).dropna(subset=['ex','g','pe','vol20','lval'])
def resid(g):
    A=np.c_[np.ones(len(g)),g.vol20,g.lval]; b=np.linalg.lstsq(A,g.pe,rcond=None)[0]; return g.pe-A@b
X['per']=X.groupby('d',group_keys=False).apply(resid)
for col in ['per','pe']: X['t_'+col]=X.groupby('d')[col].transform(lambda s: pd.qcut(s.rank(method='first'),3,labels=False))
mid=sorted(X.d.unique())[len(X.d.unique())//2]
def ic(df): return df.groupby('d').apply(lambda g: g.g.rank().corr(g.ex.rank())).mean()
def top(df): return df.groupby('d').apply(lambda g: g.sort_values('g',ascending=False).head(10).ex.mean()).mean()*100
res={}
for col in ['per','pe']:
    for t,nm in [(0,'낮음'),(1,'가운데'),(2,'높음')]:
        g=X[X['t_'+col]==t]
        res[f'{col}_{nm}']={'ic':round(ic(g),4),'ic1':round(ic(g[g.d<mid]),4),'ic2':round(ic(g[g.d>=mid]),4),'top10':round(top(g),2),'vol':round(g.vol20.mean(),4),'n':len(g)}
res['all']={'ic':round(ic(X),4)}; res['mid']=mid; res['rows']=len(X)
print(json.dumps(res,ensure_ascii=False,indent=0)); json.dump(res,open('/tmp/ent/res.json','w'),ensure_ascii=False)
