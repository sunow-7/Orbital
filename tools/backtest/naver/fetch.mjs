import fs from 'fs';
const snap=JSON.parse(JSON.parse(fs.readFileSync('/tmp/stk/kv.json','utf8'))['stk:snap']).s;
let codes=Object.keys(snap).filter(c=>fs.existsSync('/tmp/bt/data/'+c+'.json')).sort();
// 고르게 400개 (거래대금 순으로 섞이지 않게 코드 순 간격 추출)
const step=codes.length/400; codes=Array.from({length:400},(_,i)=>codes[Math.floor(i*step)]);
fs.writeFileSync('/tmp/nv/codes.json',JSON.stringify(codes));
const num=x=>+String(x??'').replace(/,/g,'');
let q=[...codes], ok=0;
async function one(c){
  const out=[];
  for(let p=1;p<=17;p++){
    let a=null; for(let t=0;t<3&&!a;t++){ try{ const r=await fetch('https://m.stock.naver.com/api/stock/'+c+'/price?pageSize=60&page='+p,{headers:{'User-Agent':'Mozilla/5.0'}}); if(r.ok) a=await r.json(); }catch{} }
    if(!a||!a.length) break;
    for(const x of a) out.push([x.localTradedAt.slice(0,10),num(x.openPrice),num(x.highPrice),num(x.lowPrice),num(x.closePrice),num(x.accumulatedTradingVolume),num(x.closePrice)]);
    if(out[out.length-1][0]<'2023-03-01') break;
  }
  out.sort((a,b)=>a[0]<b[0]?-1:1); fs.writeFileSync('/tmp/nv/data/'+c+'.json',JSON.stringify(out)); ok++;
}
await Promise.all(Array.from({length:8},async()=>{ while(q.length) await one(q.shift()); }));
console.log('done',ok);
