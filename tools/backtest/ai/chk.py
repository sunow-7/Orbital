import pandas as pd, numpy as np
P=pd.read_parquet('/tmp/ai/panel.parquet')[['d','code','r1','r5','r20','vol20','lval','raw','rsi','ma20']]
T=pd.read_parquet('/tmp/ai/pred.parquet').dropna(subset=['fwd']).merge(P,on=['d','code'],suffixes=('','_p'))
top=T.sort_values('gb',ascending=False).groupby('d').head(10)
print('picks n',len(top)); print(top[['r1','r5_p','r20','vol20','lval','raw','rsi','ma20']].describe().loc[['mean','50%']].round(3))
print('all'); print(T[['r1','r5_p','r20','vol20','lval','raw','rsi','ma20']].describe().loc[['mean','50%']].round(3))
print('limit-up share', (top.r1>=0.29).mean(), 'limit-down', (top.r1<=-0.29).mean())
# excluding r1 >= 0.25
t2=top[top.r1<0.25]; print('avg excl near-limit', round(t2.fwd.mean()*100-0.3,2))
# median trade
print('median', round(top.fwd.median()*100-0.3,2), 'trim 1%', round(top.fwd.clip(top.fwd.quantile(.01),top.fwd.quantile(.99)).mean()*100-0.3,2))
print(top.groupby(top.d.str[:4]).fwd.mean().mul(100).sub(0.3).round(2))
