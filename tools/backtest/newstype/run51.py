# 51번째: 규칙으로 새로 모은 이벤트를 원래 125건과 따로 채점. python3 run51.py
import run,sys
from run import *
from scipy.stats import fisher_exact
GAP=20;PCT={}
def theme(ty,cs):
    if ty=='큰 계약':return cs
    if '017800' in cs:return '한반도'
    if '267270' in cs:return '러우'
    if '013810' in cs:return '북한'
    if '024060' in cs:return '중동전쟁'
def day(d):return int(np.searchsorted(D,pd.Timestamp(d)))
def contracts():
    R=[]
    for f in glob.glob(W+'doc/*.json'):
        try:c,d,t=json.load(open(f))[:3]
        except Exception:continue
        h=t[:60]
        if '공급계약' not in h or '정정' in h or '자회사' in h or c not in col or not '2014-08-01'<=d[:10]<='2026-11-24':continue
        m=re.search(r'(?:계약금액 총액\(원\)|계약금액\(원\)|확정 계약금액)\|([\d,]{5,})',t);r=re.search(r'매출액 ?대비\(%\)\|([\d.,]+)',t)
        if not m or not r:continue
        a=int(m[1].replace(',',''))
        if a>=1e12 and float(r[1].replace(',',''))>=10:
            x=pd.Timestamp(d[:10])+pd.Timedelta(days=int(d[11:16]>'15:30'))
            R.append(['큰 계약',str(x.date()),'S',f'{U[c][0]} {a/1e12:.1f}조 원',c,c]);PCT[str(x.date()),R[-1][3]]=float(r[1].replace(',',''))
    return sorted(R,key=lambda r:r[1])
if __name__=='__main__':
    old=[l.strip().split('|') for l in open(HERE+'/news.txt') if l[0]!='#'];used={}
    for ty,d,_,_,cs in old:
        for k in(cs.split() if ty=='큰 계약' else [theme(ty,cs)]):used.setdefault((ty,k),[]).append(day(d))
    new=[l.strip().split('|') for l in open(HERE+'/news51.txt') if l[0]!='#']+contracts();keep=[];drop=0
    for r in sorted(new,key=lambda r:r[1]):
        u=used.setdefault((r[0],r[5]),[]);t=day(r[1])
        if any(abs(t-x)<GAP for x in u):drop+=1;continue
        u.append(t);keep.append(r)
    print('모은 것',len(new),'겹쳐 뺀 것',drop,'남은 것',len(keep))
    open('/tmp/rm/keep51.txt','w').write('\n'.join('|'.join(r[:5]) for r in keep)+'\n');th={(r[1],r[3]):r[5] for r in keep}
    if 'list' in sys.argv:print(open('/tmp/rm/keep51.txt').read());sys.exit()
    O=news();real=open
    run.open=lambda p,*a:real('/tmp/rm/keep51.txt' if str(p).endswith('news.txt') else p,*a)
    N=news();N['갈래']=[('계약 매출 50% 이상' if PCT[r.날,r.뉴스]>=50 else '계약 매출 50% 미만') if r.종류=='큰 계약' else th[(r.날,r.뉴스)] for r in N.itertuples()]
    S={}
    for ty in('휴전·화해','전쟁','큰 계약','셋 모두'):
        o,n=[x[x.칸!='아직'] if ty=='셋 모두' else x[(x.종류==ty)&(x.칸!='아직')] for x in(O[O.종류.isin(N.종류)],N)]
        a,b=(o.칸=='뒤').sum(),(n.칸=='뒤').sum()
        S[ty+' 원래']=tab(o);S[ty+' 새로']=tab(n);S[ty+' 합침']=tab(pd.concat([o,n]));print(ty,'피셔 p',round(fisher_exact([[a,len(o)-a],[b,len(n)-b]])[1],3))
    for k,g in N.groupby('갈래'):S['새로: '+k]=tab(g)
    S=pd.DataFrame(S).T;pd.set_option('display.width',260);pd.set_option('display.max_columns',40);pd.set_option('display.max_rows',300)
    print(S.to_string());print(N[N.종류!='큰 계약'][['첫거래일','뉴스','앞','첫날','뒤','살수있는뒤','칸','갈래']].to_string())
    N.drop(columns=['bs']).to_json(HERE+'/news51.json',orient='records',force_ascii=False,indent=0);S.to_json(HERE+'/sum51.json',orient='index',force_ascii=False,indent=0)
