import os,json
HERE=os.path.dirname(os.path.abspath(__file__));__file__=HERE+'/../badsell/run.py'
exec(open(__file__).read().split("late=np.array")[0]);HERE=os.path.dirname(HERE)+'/goodbuy'
buy=ev[(ev.k=='buy')&~ev.inst][['c','dt']].values.tolist();g=np.random.default_rng(39);S={}
def go(nm,L):
    X=flag(buy,L);df=[];dd=[];T=[];cn=[];rnd=np.zeros(5000);K=[]
    for d in ms:
        k=base[d];x=fw.loc[d][k];h=X.loc[d][k];K+=x.tolist();
        if not h.any():continue
        m=x.mean();df.append(x[h].mean()-m);dd.append(d);cn.append(int(h.sum()));T+=[(d,c,v,v-m,v-x.median()) for c,v in x[h].items()]
        rnd+=x.values[g.random((5000,len(x))).argpartition(cn[-1]-1,1)[:,:cn[-1]]].mean(1)-m
    df=np.array(df);l=np.array([d.year>=2020 for d in dd]);T=pd.DataFrame(T,columns='d c v a m'.split());K=np.array(K);ks=max(1,len(T)//100)
    G=[z.a.values for _,z in T.groupby('c')];b=[np.concatenate([G[i] for i in g.integers(0,len(G),len(G))]).mean() for _ in range(4000)]
    s=dict(달=len(df),달마다=np.mean(cn),건=len(T),종목=T.c.nunique(),차이=df.mean()*100,t=nw(df),앞=df[~l].mean()*100,뒤=df[l].mean()*100,한건차이=T.a.mean()*100,오름=(T.v>0).mean()*100,전체오름=(K>0).mean()*100,중앙=T.v.median()*100,전체중앙=np.median(K)*100,한건평균=T.v.mean()*100,전체한건평균=K.mean()*100,달이김=(T.m>0).mean()*100,위1퍼뺌=np.sort(T.a)[:-ks].mean()*100,운확률=(rnd/len(df)>=df.mean()).mean()*100,종목범위lo=np.percentile(b,2.5)*100,hi=np.percentile(b,97.5)*100)
    s={k:round(float(v),2) for k,v in s.items()};s['통과']=bool(s['차이']>0 and s['앞']>0 and s['뒤']>0 and s['t']>=2 and s['오름']>s['전체오름'] and s['중앙']>s['전체중앙'] and s['운확률']<=5);S[nm]=s;print(nm,s)
    if L==60:
        q=T.groupby('c').a.agg(['size','sum']).sort_values('sum');print([(U0[c][0],int(x['size']),round(x['sum'],1)) for c,x in list(q.tail(5).iterrows())+list(q.head(5).iterrows())])
        print((T.groupby(T.d.dt.year).a.mean()*100).round(1).to_dict())
def nw(x,L=12):
    e=x-x.mean();s=e@e/len(e)+2*sum((1-l/(L+1))*(e[l:]@e[:-l])/len(e) for l in range(1,L+1));return x.mean()/np.sqrt(s/len(e))
go('60일(주 시험)',60);go('20일',20);go('120일',120);go('240일',240)
json.dump(S,open(HERE+'/res39.json','w'),ensure_ascii=False,indent=1)
