// 1억 가상 계좌로 파는 방식 비교 (네이버 시세). node sim.mjs [all|sample]
import fs from 'fs';
const m = await import('/home/user/orbital/worker/stock.js');
const kv=JSON.parse(fs.readFileSync('/tmp/stk/kv.json','utf8')); const snap=JSON.parse(kv['stk:snap']).s;
const COST=0.003, CAP=10, START=1e8, RISK=0.01, MAXW=0.10;
const K=JSON.parse(fs.readFileSync('/tmp/bt/data/_KS11.json')).filter(r=>r[0]<='2026-12-18'); const KD=K.map(r=>r[0]);
const codes = process.argv[2]==='sample' ? JSON.parse(fs.readFileSync('/tmp/nv/codes.json')) : Object.keys(snap);
const ST=[];
for (const c of codes){ const f=['/tmp/nv/all/','/tmp/nv/data/'].map(d=>d+c+'.json').find(fs.existsSync); if(!f) continue;
  const R=JSON.parse(fs.readFileSync(f)).filter(r=>r[0]>='2022-12-01'&&r[0]<='2026-12-18'&&r[4]&&r[1]&&r[2]&&r[3]); if(R.length<80) continue;
  const last=R[R.length-1], sh=snap[c][3]*1e8/(last[6]||snap[c][0]);
  ST.push({c,n:snap[c][4],d:R.map(r=>r[0]),o:R.map(r=>r[1]),h:R.map(r=>r[2]),l:R.map(r=>r[3]),cl:R.map(r=>r[4]),v:R.map(r=>r[5]),raw:R.map(r=>r[6]),sh,at:Object.fromEntries(R.map((r,i)=>[r[0],i]))}); }
console.log('stocks',ST.length);
const SETS=m.SEED.filter(s=>!s.conds.some(c=>c.k==='pbr'||c.k==='res')).map(s=>({...s,conds:m.fixSet(s).conds,ru:m.ruleOf(s),hold:m.SECS[s.sec].hold}));
const start=70, sig=SETS.map(()=>({}));
for (let di=start; di<KD.length; di++){ const D=KD[di]; const hits=SETS.map(()=>[]);
  for (const s of ST){ const i=s.at[D]; if(i==null||i<60) continue;
    const a=Math.max(0,i-69), X={c:s.cl.slice(a,i+1),v:s.v.slice(a,i+1),sn:{val:s.raw[i]*s.v[i]/1e8,cap:s.sh*s.raw[i]/1e8},o:s.o[i],hi:s.h[i],f:null};
    if (X.sn.val<10) continue; SETS.forEach((S,k)=>{ if(S.conds.every(cd=>m.test(cd,X))) hits[k].push([s,i,X.sn.val]); }); }
  SETS.forEach((S,k)=>{ hits[k].sort((p,q)=>q[2]-p[2]); sig[k][D]=hits[k].slice(0,CAP); }); }
const atr=(s,i)=>{ let t=0; for(let j=i-13;j<=i;j++) t+=Math.max(s.h[j]-s.l[j],Math.abs(s.h[j]-s.cl[j-1]),Math.abs(s.l[j]-s.cl[j-1])); return t/14/s.cl[i]; };
// 파는 방식: 한 종목 거래의 (나가는 날 j, 나가는 값) 계산
function exitOf(rule,S,s,i,w){ const ep=s.cl[i], end=Math.min(i+S.hold,s.cl.length-1); let pk=ep, pc=ep;
  for (let j=i+1;j<=end;j++){ const o=s.o[j],h=s.h[j],l=s.l[j],c=s.cl[j];
    if (rule==='fix'){ const sl=ep*(1-w), tp=ep*(1+S.ru.tp/100); if(o<=sl) return [j,o]; if(l<=sl) return [j,sl]; if(o>=tp) return [j,o]; if(h>=tp) return [j,tp]; }
    else if (rule==='trail'||rule==='atr'){ const st=pk*(1-w); if(o<=st) return [j,o]; if(l<=st) return [j,st]; pk=Math.max(pk,h); }
    else if (rule==='atrc'){ if(c<=pc*(1-w)) return [j,c]; pc=Math.max(pc,c); }
  } return [end,s.cl[end]]; }
const RULES=[['hold','기간 끝까지'],['fix','익절·손절 고정'],['trail','트레일링 고정 %'],['atr','트레일링 종목별 폭(ATR×2)'],['atrc','종목별 폭 + 종가로만 판단']];
function run(k,rule,from,to){ const S=SETS[k]; let cash=START; const pos=[]; const days=KD.filter(d=>d>=from&&d<=to); let pk=START, mdd=0, mddW=0; const tr=[]; const eqs=[];
  for (const D of days){
    for (let q=pos.length-1;q>=0;q--){ const p=pos[q]; if(p.xd===D){ const val=p.sh*p.xp*(1-COST); cash+=val; tr.push(val/(p.sh*p.ep)-1); pos.splice(q,1);} }
    let eq=cash+pos.reduce((a,p)=>{ const j=p.s.at[D]; return a+p.sh*(j!=null?p.s.cl[j]:p.ep); },0);
    for (const [s,i] of (sig[k][D]||[])){ if(pos.some(p=>p.s===s)) continue; if(i+1>s.cl.length-1) continue;
      const w = rule==='atr'||rule==='atrc' ? Math.max(0.01,2*atr(s,i)) : (S.ru.sl/100);
      const amt=Math.min(eq*RISK/w, eq*MAXW, cash); if(amt<eq*0.005) continue;
      const [xj,xp]= rule==='hold' ? [Math.min(i+S.hold,s.cl.length-1), s.cl[Math.min(i+S.hold,s.cl.length-1)]] : exitOf(rule,S,s,i,w);
      const sh=amt/s.cl[i]; cash-=amt; pos.push({s,sh,ep:s.cl[i],xd:s.d[xj],xp}); }
    eq=cash+pos.reduce((a,p)=>{ const j=p.s.at[D]; return a+p.sh*(j!=null?p.s.cl[j]:p.ep); },0);
    pk=Math.max(pk,eq); if(eq/pk-1<mdd){mdd=eq/pk-1; mddW=pk-eq;} eqs.push(Math.round(eq/1e4)); }
  const last=eqs[eqs.length-1]*1e4, av=tr.length?tr.reduce((a,b)=>a+b,0)/tr.length:0;
  return {end:Math.round(last), ret:+((last/START-1)*100).toFixed(1), mdd:+(mdd*100).toFixed(1), mddW:Math.round(mddW), n:tr.length, win:tr.length?Math.round(tr.filter(x=>x>0).length/tr.length*100):0, avg:+(av*100).toFixed(2), eq:eqs.filter((_,i)=>i%5===0)}; }
const from=KD[start], to=KD[KD.length-1], rec=KD[KD.length-245];
const k0=K.find(r=>r[0]>=from)[4], kEnd=K[K.length-1][4], kr0=K.find(r=>r[0]>=rec)[4];
let kp=0,km=0; for(const r of K.filter(r=>r[0]>=from)){ kp=Math.max(kp,r[4]); km=Math.min(km,r[4]/kp-1); }
const out={from,to,rec,stocks:ST.length,kospi:{ret:+((kEnd/k0-1)*100).toFixed(1),rec:+((kEnd/kr0-1)*100).toFixed(1),mdd:+(km*100).toFixed(1),eq:K.filter(r=>r[0]>=from).filter((_,i)=>i%5===0).map(r=>Math.round(r[4]/k0*1e4))},d:KD.filter(d=>d>=from).filter((_,i)=>i%5===0),sets:[]};
SETS.forEach((S,k)=>{ const o={nm:S.nm,sec:m.SECS[S.sec].nm,w:S.ru.sl,rules:{}}; for(const [r,nm] of RULES){ const a=run(k,r,from,to), b=run(k,r,rec,to); o.rules[r]={nm,...a,recRet:b.ret}; }
  out.sets.push(o); console.log(S.nm, Object.values(o.rules).map(x=>x.nm.slice(0,6)+' '+x.ret+'% mdd'+x.mdd+' n'+x.n+' avg'+x.avg+' 최근'+x.recRet).join(' | ')); });
console.log('KOSPI',out.kospi.ret,out.kospi.mdd,out.kospi.rec);
fs.writeFileSync('/tmp/sim2/out_'+(process.argv[2]||'all')+'.json',JSON.stringify(out));
