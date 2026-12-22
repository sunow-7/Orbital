import fs from 'fs';
const kv=JSON.parse(fs.readFileSync('/tmp/stk/kv.json','utf8')); const snap=JSON.parse(kv['stk:snap']).s;
const out={};
for (const h of [1,5,10]) { let sum=0,n=0,w=0; let sumT=0,nT=0;
  for (const c of Object.keys(snap)) { const f='/tmp/bt/data/'+c+'.json'; if(!fs.existsSync(f)) continue; const R=JSON.parse(fs.readFileSync(f));
    for (let i=70;i+h<R.length;i+=1){ const val=R[i][6]*R[i][5]/1e8; if(val<100) continue; const r=(R[i+h][4]/R[i][4]-1)*100-0.3; sum+=r;n++; if(r>0)w++; if(R[i][0]>='2025-12-22'){sumT+=r;nT++;} } }
  out[h]={avg:+(sum/n).toFixed(2), win:Math.round(w/n*100), n, recent:+(sumT/nT).toFixed(2)}; }
console.log(JSON.stringify(out)); fs.writeFileSync('/tmp/bt/base.json',JSON.stringify(out));
