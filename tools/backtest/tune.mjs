import fs from 'fs';
const m = await import('/home/user/orbital/worker/stock.js');
const kv=JSON.parse(fs.readFileSync('/tmp/stk/kv.json','utf8')); const snap=JSON.parse(kv['stk:snap']).s;
const COST=0.3, CAP=10, r2=x=>Math.round(x*100)/100;
const K=JSON.parse(fs.readFileSync('/tmp/bt/data/_KS11.json')); const KD=K.map(r=>r[0]);
const KMA={}; K.forEach((r,i)=>{ if(i>=19){ let s=0; for(let j=i-19;j<=i;j++) s+=K[j][4]; KMA[r[0]] = r[4] > s/20; } });
const ST=[]; for (const c of Object.keys(snap)) { const f='/tmp/bt/data/'+c+'.json'; if(!fs.existsSync(f)) continue; const R=JSON.parse(fs.readFileSync(f)); if(R.length<80) continue;
  const last=R[R.length-1], sh = snap[c][3]*1e8/(last[6]||snap[c][0]);
  ST.push({c, n:snap[c][4], d:R.map(r=>r[0]), o:R.map(r=>r[1]), h:R.map(r=>r[2]), l:R.map(r=>r[3]), cl:R.map(r=>r[4]), v:R.map(r=>r[5]), raw:R.map(r=>r[6]), sh, at:Object.fromEntries(R.map((r,i)=>[r[0],i]))}); }
const base=m.SEED.find(s=>s.nm.startsWith('2단계')); const HOLD=10, RU={sl:5,tp:5};
function run(conds, mf){ conds=m.fixSet({nm:'x',conds}).conds; const tr=[], busy={};
  for (let di=70; di<KD.length; di++){ const D=KD[di]; if (mf && !KMA[D]) continue; const hits=[];
    for (const s of ST){ const i=s.at[D]; if(i==null||i<60) continue; const val=s.raw[i]*s.v[i]/1e8; if(val<10) continue;
      const a=i-69<0?0:i-69, X={c:s.cl.slice(a,i+1), v:s.v.slice(a,i+1), sn:{val, cap:s.sh*s.raw[i]/1e8}, o:s.o[i], hi:s.h[i], f:null};
      if(conds.every(cd=>m.test(cd,X))) hits.push([s,i,val]); }
    hits.sort((a,b)=>b[2]-a[2]); let t=0;
    for (const [s,i] of hits){ if(t>=CAP) break; if((busy[s.c]||'')>D) continue; const end=i+HOLD; if(end>s.cl.length-1) continue; const ep=s.cl[i];
      let rr=null; for (let j=i+1;j<=end;j++){ const o=(s.o[j]/ep-1)*100,h=(s.h[j]/ep-1)*100,l=(s.l[j]/ep-1)*100;
        if(o<=-RU.sl){rr=o;break} if(l<=-RU.sl){rr=-RU.sl;break} if(o>=RU.tp){rr=o;break} if(h>=RU.tp){rr=RU.tp;break} }
      const r=(s.cl[end]/ep-1)*100; tr.push({sd:D, r:r-COST, rr:(rr??r)-COST}); busy[s.c]=s.d[end]; t++; } }
  return tr; }
const st=(tr,k)=>{ const rs=tr.map(t=>t[k]); const w=rs.filter(x=>x>0); return {n:rs.length, avg:rs.length?r2(rs.reduce((a,b)=>a+b,0)/rs.length):null, win:rs.length?Math.round(w.length/rs.length*100):null}; };
const split=KD[KD.length-245];
const C=base.conds; const rep=(k,f)=>C.map(c=>c.k===k?f({...c}):c);
const V=[
 ['원래 그대로', C, false],
 ['+ 시장 필터', C, true],
 ['+ 시장 필터, 5일 등락 0% 이하(더 조용함)', rep('chg',c=>({...c,max:0})), true],
 ['+ 시장 필터, 5일 등락 −5~+5%', rep('chg',c=>({...c,min:-5,max:5})), true],
 ['+ 시장 필터, 20일 안 거래대금 500억', rep('valIn',c=>({...c,min:500})), true],
 ['+ 시장 필터, 밴드폭 조건 빼기', C.filter(c=>c.k!=='bwLow'), true],
 ['+ 시장 필터, 이격도 5/20일 100~103%', rep('gap',c=>({...c,max:103})), true],
 ['+ 시장 필터, 오늘 양봉 더하기', [...C,{k:'yang'}], true],
];
const out=[];
for (const [nm,conds,mf] of V){ const tr=run(conds,mf); const A=tr.filter(t=>t.sd<split), Bt=tr.filter(t=>t.sd>=split);
  const row={nm, conds:m.fixSet({nm:'x',conds}).conds.map(m.condLabel), mf, train:{hold:st(A,'r'), rule:st(A,'rr')}, test:{hold:st(Bt,'r'), rule:st(Bt,'rr')}};
  out.push(row); console.log(nm, JSON.stringify(row.train), '| test', JSON.stringify(row.test)); }
fs.writeFileSync('/tmp/bt/tune.json', JSON.stringify({split, variants:out}));
