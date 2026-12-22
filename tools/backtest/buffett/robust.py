# 야후 값 오류(한 달 +300% 넘음 / -90% 밑)에 결과가 기대는지 확인: 그 종목을 통째로 빼고 다시
import re,io,contextlib
src=open('test.py').read()
bad="_b=(RET.loc['2023-05':]>3).any()|(RET.loc['2023-05':]<-.9).any();print('뺀 종목',int(_b.sum()),[names[s] for s in _b[_b].index][:50]);P=P.loc[:,~_b];RET=P.pct_change(fill_method=None)\n"
src=src.replace("print('종목',P.shape[1]",bad+"print('종목',P.shape[1]",1).replace("json.dump({n:[[m","0 and json.dump({n:[[m").replace("open(D+'/curve.json','w')","None")
src+="""
for n in (20,50): 
    for c in 'BQ':
        x=hold(top(c,n));print(c,n,{k:round(v,2) for k,v in stat(x,base).items()})
for y in Y: u=U[y];ids=top('Q')(u);e=min(f'{y+1}-04',last);p=P.loc[f'{y}-04':e,ids].ffill();g=(p.iloc[-1]/p.iloc[0]-1).sort_values(ascending=False);print(y,'Q 많이 오른 5개',{names[s]:round(v*100) for s,v in g[:5].items()},'중앙값',round(g.median()*100))
for y in Y: u=U[y];ids=top('B')(u);e=min(f'{y+1}-04',last);p=P.loc[f'{y}-04':e,ids].ffill();g=(p.iloc[-1]/p.iloc[0]-1).sort_values(ascending=False);print(y,'B 많이 오른 3개',{names[s]:round(v*100) for s,v in g[:3].items()},'중앙값',round(g.median()*100))
"""
exec(src)
