import fs from 'fs';
const m = await import('/home/user/orbital/worker/stock.js');
const kv=JSON.parse(fs.readFileSync('/tmp/stk/kv.json','utf8')); const snap=JSON.parse(kv['stk:snap']).s;
const COST=0.3, CAP=10;
const K=JSON.parse(fs.readFileSync('/tmp/bt/data/_KS11.json')); const KD=K.map(r=>r[0]); const KI=Object.fromEntries(KD.map((d,i)=>[d,i]));
const ST=[]; for (const c of Object.keys(snap)) { const f='/tmp/bt/data/'+c+'.json'; if(!fs.existsSync(f)) continue; const R=JSON.parse(fs.readFileSync(f)); if(R.length<80) continue;
  const last=R[R.length-1], sh = snap[c][3]*1e8/ (last[6]||snap[c][0]);
  ST.push({c, n:snap[c][4], d:R.map(r=>r[0]), o:R.map(r=>r[1]), h:R.map(r=>r[2]), l:R.map(r=>r[3]), cl:R.map(r=>r[4]), v:R.map(r=>r[5]), raw:R.map(r=>r[6]), sh, at:Object.fromEntries(R.map((r,i)=>[r[0],i]))}); }
console.log('stocks',ST.length,'days',KD.length, KD[0], KD[KD.length-1]);
const SETS=m.SEED.filter(s=>!s.conds.some(c=>c.k==='pbr'||c.k==='res')).map(s=>({...s, conds:m.fixSet(s).conds, ru:m.ruleOf(s), hold:m.SECS[s.sec].hold}));
const start=70; const trades=SETS.map(()=>[]); const busy=SETS.map(()=>({}));
for (let di=start; di<KD.length; di++){
  const D=KD[di]; const hits=SETS.map(()=>[]);
  for (const s of ST){ const i=s.at[D]; if(i==null||i<60) continue;
    const a=i-69<0?0:i-69, X={c:s.cl.slice(a,i+1), v:s.v.slice(a,i+1), sn:{val:s.raw[i]*s.v[i]/1e8, cap:s.sh*s.raw[i]/1e8}, o:s.o[i], hi:s.h[i], f:null};
    if (X.sn.val < 10) continue; // 거래대금 10억 미만은 어느 조건식에도 안 걸림 (모두 val ≥ 100억 이상 조건) — 속도용
    SETS.forEach((S,k)=>{ if(S.conds.every(cd=>m.test(cd,X))) hits[k].push([s,i,X.sn.val]); }); }
  SETS.forEach((S,k)=>{ hits[k].sort((a,b)=>b[2]-a[2]); let taken=0; for (const [s,i] of hits[k]){ if(taken>=CAP) break; if((busy[k][s.c]||'')>D) continue;
      const ep=s.cl[i], end=Math.min(i+S.hold, s.cl.length-1); if (end<=i) continue; const done = i+S.hold <= s.cl.length-1;
      let rr=null, xr=null; const {sl,tp}=S.ru;
      for (let j=i+1;j<=end;j++){ const o=(s.o[j]/ep-1)*100, h=(s.h[j]/ep-1)*100, l=(s.l[j]/ep-1)*100;
        if(sl!=null&&o<=-sl){rr=o;xr=j;break} if(sl!=null&&l<=-sl){rr=-sl;xr=j;break} if(tp!=null&&o>=tp){rr=o;xr=j;break} if(tp!=null&&h>=tp){rr=tp;xr=j;break} }
      const r=(s.cl[end]/ep-1)*100; if(rr==null){rr=r;xr=end}
      trades[k].push({c:s.c,n:s.n,sd:D,i,ep,end,xr,done,r:r-COST,rr:rr-COST,s}); busy[k][s.c]=s.d[end]; taken++; } });
  if (di%100===0) console.log(D, trades.map(t=>t.length).join(','));
}
// 결과
const testFrom = KD[KD.length-245]; const r2=x=>Math.round(x*100)/100;
function curve(tr, key, from, to){ // 열린 종목에 똑같이 나눠 담았다고 친 날마다 수익
  const days=KD.filter(d=>d>=from&&d<=to); const eq=[1]; let pk=1, mdd=0;
  for (let q=1;q<days.length;q++){ const D=days[q]; const rs=[];
    for (const t of tr){ const s=t.s, j=s.at[D]; if(j==null) continue; const ex= key==='rr'?t.xr:t.end; if(j<=t.i||j>ex) continue;
      let pr = (s.cl[j]/s.cl[j-1]-1)*100; if (key==='rr' && j===t.xr && t.xr<t.end || key==='rr' && j===t.xr) { const exitP = t.ep*(1+(t.rr+COST)/100); pr=(exitP/s.cl[j-1]-1)*100; }
      if (j===ex) pr-=COST; rs.push(pr); }
    const dr = rs.length? rs.reduce((a,b)=>a+b,0)/rs.length/100 : 0; const e=eq[eq.length-1]*(1+dr); eq.push(e); pk=Math.max(pk,e); mdd=Math.min(mdd,e/pk-1); }
  return {days, eq, mdd:r2(mdd*100), ret:r2((eq[eq.length-1]-1)*100)}; }
function stat(tr,key){ const rs=tr.filter(t=>t.done||key==='rr'&&t.xr<t.end).map(t=>t[key]); const w=rs.filter(x=>x>0), l=rs.filter(x=>x<=0); const av=a=>a.reduce((x,y)=>x+y,0)/(a.length||1);
  return {n:rs.length, win:rs.length?Math.round(w.length/rs.length*100):null, avg:rs.length?r2(av(rs)):null, pf: w.length&&l.length? r2(av(w)/-av(l)):null}; }
const kret=(from,to)=>{ const a=KI[KD.find(d=>d>=from)], b=KI[[...KD].reverse().find(d=>d<=to)]; return r2((K[b][4]/K[a][4]-1)*100); };
const P=[['앞 기간', KD[start], KD[KD.length-246]], ['최근 1년 (확인용)', testFrom, KD[KD.length-1]], ['전체', KD[start], KD[KD.length-1]]];
const out={from:KD[start], to:KD[KD.length-1], testFrom, stocks:ST.length, kospi:P.map(([nm,f,t])=>({nm,ret:kret(f,t)})), sets:[]};
SETS.forEach((S,k)=>{ const per=P.map(([nm,f,t])=>{ const tr=trades[k].filter(x=>x.sd>=f&&x.sd<=t); const cA=curve(tr,'r',f,t), cB=curve(tr,'rr',f,t);
   return {nm, hold:stat(tr,'r'), rule:stat(tr,'rr'), retA:cA.ret, mddA:cA.mdd, retB:cB.ret, mddB:cB.mdd, kospi:kret(f,t), perDay: r2(tr.length/ (KD.filter(d=>d>=f&&d<=t).length)) }; });
  const cAll=curve(trades[k],'r',KD[start],KD[KD.length-1]), cR=curve(trades[k],'rr',KD[start],KD[KD.length-1]);
  const step=5; out.sets.push({nm:S.nm, sec:m.SECS[S.sec].nm, hold:S.hold, sl:S.ru.sl, tp:S.ru.tp, per, curve:{d:cAll.days.filter((_,i)=>i%step===0), a:cAll.eq.filter((_,i)=>i%step===0).map(x=>r2(x*100)), b:cR.eq.filter((_,i)=>i%step===0).map(x=>r2(x*100))},
    best: [...trades[k]].filter(t=>t.done).sort((a,b)=>b.r-a.r).slice(0,3).map(t=>[t.n,t.sd,r2(t.r)]), worst:[...trades[k]].filter(t=>t.done).sort((a,b)=>a.r-b.r).slice(0,3).map(t=>[t.n,t.sd,r2(t.r)]) }); });
const kc=KD.slice(start); const k0=K[start][4]; out.kcurve={d:kc.filter((_,i)=>i%5===0), v:K.slice(start).filter((_,i)=>i%5===0).map(r=>r2(r[4]/k0*100))};
fs.writeFileSync('/tmp/bt/result.json', JSON.stringify(out));
for (const s of out.sets){ console.log('\n'+s.nm, s.sec, '±'+s.tp); for (const p of s.per) console.log(' ',p.nm, '건',p.hold.n,'하루',p.perDay,'| 끝까지 avg',p.hold.avg,'win',p.hold.win,'pf',p.hold.pf,'곡선',p.retA,'mdd',p.mddA,'| 규칙 avg',p.rule.avg,'win',p.rule.win,'pf',p.rule.pf,'곡선',p.retB,'mdd',p.mddB,'| 코스피',p.kospi); }
