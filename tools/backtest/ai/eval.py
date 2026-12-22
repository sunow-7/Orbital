import pandas as pd, numpy as np, json
T=pd.read_parquet('/tmp/ai/pred.parquet').dropna(subset=['fwd'])
C=0.3
def strat(col, asc=False):
    r=[]
    for d,g in T.groupby('d'):
        s=g.sort_values(col,ascending=asc).head(10); r.append((d,(s.fwd.mean()*100)-C,(g.fwd.mean()*100)-C))
    return pd.DataFrame(r,columns=['d','r','b'])
res={}
mid=sorted(T.d.unique())[len(T.d.unique())//2]
for nm,col,asc in [('머신러닝 상위 10','gb',False),('유사 차트 상위 10','knn',False),('최근 5일 많이 오른 10','r5',False),('최근 5일 많이 내린 10','r5',True)]:
    s=strat(col,asc); a=s[s.d<mid]; b=s[s.d>=mid]
    res[nm]={'avg':round(s.r.mean(),2),'base':round(s.b.mean(),2),'h1':round(a.r.mean()-a.b.mean(),2),'h2':round(b.r.mean()-b.b.mean(),2),'win':int(round((s.r>0).mean()*100)),'days':len(s)}
res['적중률']={'머신러닝':round(((T.gb>0.5)==(T.ex>0)).mean()*100,1),'유사 차트':round(((T.knn>0)==(T.ex>0)).mean()*100,1)}
# 순위 상관 (하루마다 예측과 결과 순위 상관 평균)
ic=lambda c: round(T.groupby('d').apply(lambda g: g[c].rank().corr(g.ex.rank())).mean(),4)
res['순위상관']={'머신러닝':ic('gb'),'유사 차트':ic('knn')}
# 10분위
T['dec']=T.groupby('d').gb.transform(lambda s: pd.qcut(s.rank(method='first'),10,labels=False))
res['10분위']=[round(x,2) for x in (T.groupby('dec').fwd.mean()*100-C).tolist()]
res['mid']=mid; res['from']=T.d.min(); res['to']=T.d.max()
print(json.dumps(res,ensure_ascii=False,indent=0)); json.dump(res,open('/tmp/ai/res.json','w'),ensure_ascii=False)
