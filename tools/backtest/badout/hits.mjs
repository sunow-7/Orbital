// 34번째 1단계: 32번째와 같은 장기 조건식 5개에 걸린 종목 뽑기. 자료: /tmp/ylong/d(야후 일봉 2006~) /tmp/mkt/cli_on.json(그때 발표된 판의 신호 + 코스피)
import fs from 'fs';
const m=await import('/home/user/orbital/worker/stock.js'), DIR='/home/user/orbital/tools/backtest/';
const snap=JSON.parse(JSON.parse(fs.readFileSync('/tmp/stk/kv.json','utf8'))['stk:snap']).s, CL=JSON.parse(fs.readFileSync('/tmp/mkt/cli_on.json')), KD=Object.keys(CL), ON=KD.map(d=>CL[d][0]), KS=KD.map(d=>CL[d][1]), DX=Object.fromEntries(KD.map((d,i)=>[d,i]));
const H=240,COST=.003, Q=JSON.parse(fs.readFileSync(DIR+'longleague/new12.json')), pick=n=>Q.find(s=>s.nm.startsWith(n)), g1=pick('개선 1차');
const SETS=[g1,{...g1,nm:'2단계_테마순환',conds:g1.conds.filter(c=>c.k!=='sd')},pick('상승추세_눌림'),pick('추세눌림_3일'),pick('장기추세_60')].map(s=>({nm:s.nm,conds:m.fixSet(s).conds}));
const CD=[]; const hit=SETS.map(()=>KD.map(()=>[])), P=[], UN=KD.map(()=>[]); let used=0; // UN = 그날 거래대금 30억 이상 아무 종목
for(const c of Object.keys(snap)){ const f='/tmp/ylong/d/'+c+'.json'; if(!fs.existsSync(f)) continue; const R=JSON.parse(fs.readFileSync(f)).filter(r=>r[4]>0&&r[1]>0); if(R.length<320) continue; used++;
  const cl=R.map(r=>r[4]),v=R.map(r=>r[5]),sh=snap[c][3]*1e8/snap[c][0], px=new Float64Array(KD.length).fill(NaN); const at=new Int32Array(KD.length).fill(-1);
  R.forEach((r,i)=>{const d=DX[r[0]]; if(d!=null){px[d]=cl[i];at[d]=i;}}); let last=NaN; for(let d=0;d<px.length;d++){ if(px[d]===px[d]) last=px[d]; else px[d]=last; } const id=P.push(px)-1; CD.push(c);
  for(let d=0;d<KD.length;d++){ const i=at[d]; if(i<69) continue; const val=cl[i]*v[i]/1e8; if(val<30||!v[i]) continue; UN[d].push(id);
    let a=0,b=0,bad=0; for(let j=i-19;j<=i;j++){const r=cl[j]/cl[j-1]-1; a+=r;b+=r*r; if(Math.abs(r)>.35) bad=1;} a/=20; if(bad||Math.sqrt(Math.max(0,b/20-a*a))*100>7) continue;
    const X={c:cl.slice(i-69,i+1),v:v.slice(i-69,i+1),sn:{val,cap:sh*cl[i]/1e8},o:R[i][1],hi:R[i][2],f:null}; SETS.forEach((S,k)=>{ if(S.conds.every(cd=>m.test(cd,X))) hit[k][d].push([id,val]); }); } }
console.log('종목',used,'날',KD.length,'켜짐',(ON.reduce((a,b)=>a+b)/ON.length*100).toFixed(0)+'%');
fs.writeFileSync('/tmp/sec/hits34.json',JSON.stringify({nm:SETS.map(s=>s.nm),cd:CD,kd:KD,hit}));
