/* ORBITAL 원자 시계 (v3.280): 월·주·시는 별 먼지 궤도, 분·초·밀리초는 가는 금속 띠. 예약은 진주, 다음 예약은 환한 빛.
   app.js 의 renderRing()이 set()으로 일정·기억의 점을 넘겨주고, 화면에 보일 때만 초당 30번쯤 그린다. */
window.ATOM=(()=>{
const CX=160,CY=160,TAU=Math.PI*2,DEG=Math.PI/180,VX=-14,VY=10,VW=348,VH=312,TAIL=.96;   /* V*: 화면에 담는 범위 */
const still=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const CFG={line:1,ray:1,lap:1,sway:50,size:80,dust:100,text:'spin',tgap:8,flow:100,jet:5,turn:20,dir:-1,bend:100,puls:70,beat:5};
let cv=null,c=null,W=1,NOW=0,items=[],mem=[[],[],[]],look='light',on=false,seen=true,thin=1,spots=[],lap=.38,tp=0,cost=0,cn=0;
/* 궤도: 시 < 주 < 월. phi=기울기 */
const ORB=[{k:'hour',rx:104,ry:62,phi:90},{k:'week',rx:124,ry:68,phi:30},{k:'month',rx:141,ry:74,phi:150}],MIN={rx:61,ry:51,phi:0},SEC={rx:29.5,ry:29.5,phi:0},MS={rx:16,ry:16,phi:0};
const PH=[0,.875,.125,.625,.4],run=i=>(lap+PH[i])%1;   /* 서로 부딪히지 않는 출발 간격 [시,주,월,분,초] */
/* 공중에 떠서 아주 천천히 기울고 숨 쉰다 */
const LIVE={on:still?0:1,ax:0,ay:0,bob:0,br:1,t:0},MOOD={a:.5,v:0};
function live(dt){MOOD.a+=(CFG.sway/100-MOOD.a)*(1-Math.exp(-dt*1.6));MOOD.v+=dt*.36;const V=MOOD.v,w=(p,h=0)=>Math.sin(V/p*TAU+h),a=LIVE.on*DEG*MOOD.a;LIVE.t=V;LIVE.ax=a*10*w(9);LIVE.ay=a*15*w(13,2);LIVE.bob=LIVE.on*MOOD.a*5*w(6.5,.5);LIVE.br=1+LIVE.on*MOOD.a*.018*w(4.2)}
function float(q,R){const [x,y,z]=q,cy=Math.cos(LIVE.ay),sy=Math.sin(LIVE.ay),cx=Math.cos(LIVE.ax),sx=Math.sin(LIVE.ax),x1=x*cy+z*sy,z1=z*cy-x*sy,y1=y*cx-z1*sx,z2=z1*cx+y*sx,k=LIVE.on?LIVE.br*720/(720-z2):1;return {x:CX+x1*k,y:CY+y1*k+LIVE.bob,z:z2/R}}
/* 궤도 위의 자리: f=0 은 맨 위, 시계 방향. off=바깥으로 떨어진 거리. z>0 이면 앞쪽 */
function at(o,f,off=0){const p=(o.phi+(o.k?LIVE.on*MOOD.a*4*Math.sin(LIVE.t/(o.k==='hour'?7.3:o.k==='week'?8.9:10.7)*TAU+o.phi):0))*DEG,C=Math.cos(p),S=Math.sin(p),a=Math.atan2(-o.ry*C,-o.rx*S)+f*TAU,u=(o.rx+off)*Math.cos(a),v=(o.ry+off)*Math.sin(a);
 return float([u*C-v*S,u*S+v*C,Math.sqrt(Math.max(0,o.rx**2-o.ry**2))*Math.sin(a)],o.rx)}
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const NUC = Array.from({length: 14}, (_, i) => { const y = 1 - 2 * (i + .5) / 14, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [r * Math.cos(a), y, r * Math.sin(a), i % 2]; });
/* 보석 색: [깊은 색, 본색, 속빛] */
const GEM={month:[[4,62,46],[14,122,88],[96,214,168]],week:[[122,70,8],[205,142,34],[255,222,130]],hour:[[52,24,98],[112,70,176],[196,160,248]],min:[[10,34,96],[30,82,176],[122,178,255]],sec:[[92,6,26],[178,26,54],[255,128,138]],ms:[[120,130,150],[206,214,228],[255,255,255]]};
const mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),css=(a,o=1)=>`rgba(${Math.round(a[0])},${Math.round(a[1])},${Math.round(a[2])},${o})`;
let gold,gold2,bg,LIT;
function setLook(m){look=m;const d=m==='dark';gold=d?[196,164,104]:[172,140,78];gold2=d?[255,238,200]:[236,214,164];bg=d?[13,21,36]:[246,250,255];LIT=d?[[255,250,236],[255,196,84]]:[[255,214,120],[246,158,20]]}
setLook('light');
const RING=[{o:ORB[0],g:'hour',i:0,r:11.8,w:2.1},{o:ORB[1],g:'week',i:1,r:13.6,w:2.1},{o:ORB[2],g:'month',i:2,r:15.5,w:2.1},{o:MIN,g:'min',i:3,r:10.2,w:1.7},{o:SEC,g:'sec',i:4,r:8.8,w:1.4},{o:MS,g:'ms',i:-1,r:5.5,w:.9}];
/* 별 먼지: 간격·크기·밝기가 제각각이고 궤도를 따라 아주 천천히 흐른다. 구가 지나간 자리는 물들었다가 흩어진다 */
const gs=()=>{let v=0;for(let k=0;k<4;k++)v+=rnd();return (v-2)*1.2};
const DUST=Object.fromEntries([['hour',620],['week',720],['month',820]].map(([k,n])=>{const kn=Array.from({length:9},()=>[rnd(),.012+.03*rnd()]);return [k,Array.from({length:n},()=>{const c=kn[Math.floor(rnd()*9)],inK=rnd()<.24;return {f:((inK?c[0]+gs()*c[1]:rnd())+1)%1,o:gs()*(rnd()<.14?5.5:1.5),r:.22+.62*rnd()**4,a:.25+.75*rnd()**1.5,v:.0006+.0012*rnd(),p:rnd()*TAU,q:.25+.5*rnd()}})]}));
const spot=(o,m,s)=>(m.f+(still?0:s*m.v))%1;
/* 자리 계산은 궤도마다 160곳만 하고 그 사이는 이어서 쓴다(휴대폰 부담 줄이기) */
const TN=160,table=o=>Array.from({length:TN+1},(_,k)=>{const a=at(o,k/TN),e=at(o,k/TN,4);return [a.x,a.y,a.z,(e.x-a.x)/4,(e.y-a.y)/4]});
const look2=(T,x,o)=>{const q=x*TN,i=Math.min(TN-1,Math.floor(q)),t=q-i,a=T[i],e=T[i+1],m=j=>a[j]+(e[j]-a[j])*t;return {x:m(0)+m(3)*o,y:m(1)+m(4)*o,z:m(2)}};
function dust(R,f,list){const T=table(R.o);const dk=look==='dark',K=CFG.dust/100,s=still?0:NOW,G=GEM[R.g];
 for(let j=0;j<DUST[R.o.k].length;j+=thin){const m=DUST[R.o.k][j],x=spot(R.o,m,s),u=(f-x+2)%1,lit=(1-u)**2.4,wide=.3+.7*Math.min(1,u/.45),p=look2(T,x,m.o*wide),near=.5+.5*p.z,end=u>.8?.12+.88*((1-u)/.2)**1.5*.4:1,tw=.8+.2*Math.sin(s*m.q+m.p);
  const col=mixc(dk?gold2:gold,G[dk?2:1],Math.min(1,lit*1.2)),al=Math.min(1,m.a*((dk?.5:.72)+.6*lit)*K*end*tw*(.45+.55*near)),rd=m.r*(1+.45*lit)*(1+.3*p.z*(LIVE.on?1:0));if(al<.035)continue;
  list.push({z:p.z*R.o.rx,d:()=>{c.fillStyle=css(col,al);if(rd<.42){c.fillRect(p.x-rd*.9,p.y-rd*.9,rd*1.8,rd*1.8);return}c.beginPath();c.arc(p.x,p.y,rd,0,TAU);c.fill()}})}
 /* 궤도를 따라 깔린 아주 옅은 안개 */
 const H=60,Q=Array.from({length:H+1},(_,k)=>at(R.o,f-.86*k/H));for(let k=0;k<H;k++){const a=Q[k],e=Q[k+1],u=k/H,z=(a.z+e.z)/2,cl=mixc(G[1],gold,Math.min(1,u*2.2)),v=(dk?.1:.11)*K*(1-u)**.5*(.5+.5*(.5+.5*z));list.push({z:z*R.o.rx-2,d:()=>{c.lineCap='butt';for(const w of [5,2]){c.strokeStyle=css(cl,v);c.lineWidth=w;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(e.x,e.y);c.stroke()}}})}
 /* 구 바로 뒤의 옅은 김: 먼지가 갓 물든 느낌 */
 for(let k=1;k<=16;k++){const p=at(R.o,f-k*.007),v=1-k/17;list.push({z:p.z*R.o.rx-1,d:()=>{const w=5.5,q=c.createRadialGradient(p.x,p.y,0,p.x,p.y,w);q.addColorStop(0,css(G[1],(dk?.13:.09)*v*K));q.addColorStop(1,css(G[1],0));c.fillStyle=q;c.fillRect(p.x-w,p.y-w,2*w,2*w)}})}
 return at(R.o,f)}
/* 분·초·밀리초: 구 쪽은 보석 색, 뒤로 갈수록 금빛인 가는 띠. 마지막 1/5은 사라진다 */
function wire(R,f,list){if(!CFG.line)return at(R.o,f);if(R.o.k)return dust(R,f,list);const N=72,P=Array.from({length:N+1},(_,k)=>at(R.o,f-TAIL*k/N));
 for(let k=0;k<N;k++){const a=P[k],b=P[k+1],u=(k+.5)/N,z=(a.z+b.z)/2,ang=Math.atan2(b.y-a.y,b.x-a.x),shine=.5+.5*Math.sin(ang*2+LIVE.t*.35+R.i),near=.5+.5*z;
  let col=mixc(GEM[R.g][1],mixc(gold,gold2,shine*.75),Math.min(1,u/.42)**.8);col=mixc(bg,col,.62+.38*near);
  const w=(.55+R.w*(1-u)**1.25)*(1+.35*z*(LIVE.on?1:0)),fade=u>.76?((1-u)/.24)**1.3:1;list.push({z:z*R.o.rx,d:()=>{c.lineCap=fade<1?'butt':'round';c.strokeStyle=css(col,fade);c.lineWidth=w;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()}});
  if(w>1.1&&fade===1&&near>.35)list.push({z:z*R.o.rx+15,d:()=>{c.lineCap='round';c.strokeStyle=css(mixc(col,[255,255,255],.25+.5*shine*near));c.lineWidth=w*.28;c.beginPath();c.moveTo(a.x-w*.16,a.y-w*.2);c.lineTo(b.x-w*.16,b.y-w*.2);c.stroke()}})}
 return P[0]}
/* 보석에 새긴 글자: 앞면=값(12), 뒷면=단위(월). 투명한 판에 써 두고, 세로로 잘라 구의 둥근 면에 감는다 */
const FACE="Georgia,'Noto Serif KR','Nanum Myeongjo','Apple SD Gothic Neo',serif",TEX=new Map(),TS=128;
function tex(t,g){const k=t+g;let e=TEX.get(k);if(e)return e;e=document.createElement('canvas');e.width=e.height=TS;const x=e.getContext('2d'),wk=g==='week',ko=/[가-힣]/.test(t),fs=t.length>1?(ko?50:78):(ko?72:84);x.textAlign='center';x.textBaseline='alphabetic';x.font=`${ko?600:500} ${fs}px ${FACE}`;
 const m=x.measureText(t),y=TS/2+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,q=x.createLinearGradient(0,TS*.25,0,TS*.78);
 if(wk){q.addColorStop(0,'#5a3205');q.addColorStop(1,'#3a1e02')}else{q.addColorStop(0,'#fffaf0');q.addColorStop(.55,'#ffeecb');q.addColorStop(1,'#eccb8a')}
 x.fillStyle=wk?'rgba(255,236,180,.55)':'rgba(0,0,0,.45)';x.fillText(t,TS/2,y+2.6);x.fillStyle=q;x.fillText(t,TS/2,y);TEX.set(k,e);if(TEX.size>260)TEX.delete(TEX.keys().next().value);return e}
/* 반듯한 판(구·면마다 하나)에 감아 그린 뒤 통째로 옮겨, 기울어도 줄이 생기지 않게 한다. 느린 기기에서는 판을 thin번에 한 번만 새로 그린다 */
const PLATE=new Map();let fno=0;
function plate(k){let e=PLATE.get(k);if(!e){const s=document.createElement('canvas');s.width=s.height=TS;e={s,x:s.getContext('2d'),t:'',n:PLATE.size,f:-9};PLATE.set(k,e)}return e}
function wrap(key,t,g,x,y,r,rot,al){const e=plate(key+g);if(e.t!==t||fno-e.f>thin||(fno+e.n)%thin===0){const im=tex(t,g),sx=e.x,N=r>14?64:32,W2=TS/N,lon=k=>Math.asin(Math.max(-1,Math.min(1,k)))-rot;e.t=t;e.f=fno;sx.clearRect(0,0,TS,TS);
  for(let i=0;i<N;i++){const a=-1+2*i/N,u0=lon(a)/2+.5,u1=lon(a+2/N)/2+.5;if(u1<=0||u0>=1)continue;const s0=Math.max(0,u0)*TS,s1=Math.min(1,u1)*TS;if(s1-s0<.02)continue;sx.globalAlpha=Math.min(1,.15+1.05*Math.sqrt(1-(a+1/N)**2));sx.drawImage(im,s0,0,s1-s0,TS,i*W2,0,W2,TS)}}
 c.globalAlpha=al;c.imageSmoothingQuality='high';c.drawImage(e.s,x-r,y-r,2*r,2*r);c.globalAlpha=1}
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(t*(t*6-15)+10)};
let WORD={};
function words(d){const p=n=>String(n);WORD={month:[p(d.getMonth()+1),'월'],week:['일월화수목금토'[d.getDay()],'요일'],hour:[p(d.getHours()%12||12),'시'],min:[p(d.getMinutes()),'분'],sec:[p(d.getSeconds()),'초']}}
const TOFF={month:0,week:.17,hour:.37,min:.58,sec:.79};
/* 전자의 스핀: 기운 축이 팽이처럼 천천히 원을 그리고(세차), 이웃한 구끼리 도는 방향이 반대 */
const SPINUP={month:1,week:0,hour:1,min:0,sec:1};
const axis3=g=>{const t=still?0:NOW/9*TAU*(SPINUP[g]?1:-1),p=t+TOFF[g]*TAU,q=.36;return [Math.sin(q)*Math.cos(p),-Math.cos(q),Math.sin(q)*Math.sin(p)]};
function letter(x,y,r,g){const w=WORD[g];if(!w||CFG.text==='off'||r<5.5)return;const u=still?.3:(NOW/CFG.tgap+TOFF[g])%1;
 if(CFG.text==='spin'){const A=axis3(g),dir=SPINUP[g]?1:-1,h=u*TAU,rot=still?0:dir*(h-.3*Math.sin(h)-.31*Math.sin(2*h));c.save();c.translate(x,y);c.rotate(Math.atan2(A[0],-A[1]));
  /* 자오선: 글자가 없는 옆면에 새긴 가는 금선. 도는 것이 보인다 */
  for(const o of [-1.9,-1.57,-1.24,1.24,1.57,1.9]){const l=rot+o,k=Math.cos(l);if(k<=.04)continue;c.strokeStyle=css(gold2,.5*k**.6*(Math.abs(Math.abs(o)-1.57)<.01?1:.55));c.lineWidth=Math.max(.35,r*.045);c.beginPath();c.ellipse(0,0,Math.abs(Math.sin(l))*r,r*.99,0,Math.sin(l)>0?-TAU/4:TAU/4,Math.sin(l)>0?TAU/4:TAU*.75);c.stroke()}
  [[0,w[0]],[Math.PI,w[1]]].forEach(([o,t],i)=>{let a=(rot-o)%TAU;if(a>Math.PI)a-=TAU;if(a<-Math.PI)a+=TAU;if(Math.abs(a)<2.5)wrap(i,t,g,0,0,r,a,1)});c.restore()}
 else{const f=(a,b)=>ease((u-a)/.09)*(1-ease((u-b+.09)/.09)),v=still?1:f(0,.62),n=still?0:f(.7,.93);if(v>.01)wrap(0,w[0],g,x,y,r,0,v);if(n>.01)wrap(1,w[1],g,x,y,r,0,n)}}
function gem(x,y,r,g){const [d,m,l]=GEM[g];let q=c.createRadialGradient(x,y,r*.6,x,y,r*2.6);q.addColorStop(0,css(m,look==='dark'?.34:.2));q.addColorStop(1,css(m,0));c.fillStyle=q;c.beginPath();c.arc(x,y,r*2.6,0,TAU);c.fill();
 q=c.createRadialGradient(x-r*.2,y-r*.3,r*.1,x,y,r);q.addColorStop(0,css(m));q.addColorStop(.65,css(mixc(m,d,.55)));q.addColorStop(1,css(d));c.fillStyle=q;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
 q=c.createRadialGradient(x+r*.28,y+r*.42,0,x+r*.2,y+r*.35,r*.75);q.addColorStop(0,css(l,.95));q.addColorStop(.5,css(l,.28));q.addColorStop(1,css(l,0));c.save();c.clip();c.fillStyle=q;c.fillRect(x-r,y-r,2*r,2*r);if(WORD[g])letter(x,y,r,g);
 q=c.createLinearGradient(x,y-r,x,y);q.addColorStop(0,WORD[g]&&CFG.text!=='off'?'rgba(255,255,255,.42)':'rgba(255,255,255,.6)');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.beginPath();c.ellipse(x-r*.08,y-r*.5,r*.62,r*.36,-.2,0,TAU);c.fill();c.restore();
 c.fillStyle='rgba(255,255,255,.95)';c.beginPath();WORD[g]&&CFG.text!=='off'?c.arc(x-r*.46,y-r*.68,r*.075,0,TAU):c.arc(x-r*.34,y-r*.44,r*.12,0,TAU);c.fill();c.strokeStyle=css(gold2,.85);c.lineWidth=Math.max(.45,r*.07);c.beginPath();c.arc(x,y,r,0,TAU);c.stroke()}
function core(ms){const b=(ms%1000)/1000,k=LIVE.on*MOOD.a,R=7*(1+k*(.1*Math.exp(-b*9)+.06*Math.exp(-(((b-.28)/.07)**2)))),o=float([0,0,0],1),t=still?.6:ms/11000*TAU,q=c.createRadialGradient(o.x,o.y,0,o.x,o.y,R*2.6);q.addColorStop(0,css(gold2,.6));q.addColorStop(1,css(gold2,0));c.fillStyle=q;c.beginPath();c.arc(o.x,o.y,R*2.6,0,TAU);c.fill();
 NUC.map(([x,y,z,n])=>[x*Math.cos(t)+z*Math.sin(t),y,z*Math.cos(t)-x*Math.sin(t),n]).sort((a,b)=>a[2]-b[2]).forEach(([x,y,z,n])=>{const X=o.x+x*R*.62,Y=o.y+y*R*.62,r=R*(.45+.05*z),A=n?[[250,251,253],[176,184,198],[84,92,110]]:[[255,244,212],[206,166,92],[108,76,28]],q=c.createRadialGradient(X-r*.35,Y-r*.4,0,X,Y,r);q.addColorStop(0,css(A[0]));q.addColorStop(.5,css(A[1]));q.addColorStop(1,css(A[2]));c.fillStyle=q;c.beginPath();c.arc(X,Y,r,0,TAU);c.fill()})}
function beacon(x,y,r,p,s){const R=r*9*p;let q=c.createRadialGradient(x,y,0,x,y,R);q.addColorStop(0,css(LIT[0],.95*p));q.addColorStop(.14,css(mixc(LIT[0],LIT[1],.45),.7*p));q.addColorStop(.4,css(LIT[1],.24*p));q.addColorStop(1,css(LIT[1],0));c.fillStyle=q;c.beginPath();c.arc(x,y,R,0,TAU);c.fill();
 for(let k=0;k<8;k++){const a=k*TAU/8+.2+(still?0:s*.02),l=R*(k%2?.55:.98)*(still?1:.95+.05*Math.sin(s*.7+k*1.9)),w=r*.2,X=Math.cos(a),Y=Math.sin(a),g=c.createLinearGradient(x,y,x+X*l,y+Y*l);g.addColorStop(0,css(LIT[0],.95*p));g.addColorStop(.35,css(LIT[1],.5*p));g.addColorStop(1,css(LIT[1],0));c.fillStyle=g;c.beginPath();c.moveTo(x-Y*w,y+X*w);c.lineTo(x+X*l,y+Y*l);c.lineTo(x+Y*w,y-X*w);c.fill()}}
/* 예약: 앱이 준 자리(k=궤도, f=0~1)에 진주를 놓는다 */
function pearls(now,s,L){let nx=null;for(const v of items)if(!v.s&&v.t>now-3e5&&(!nx||v.t<nx.t))nx=v;
 items.forEach(v=>{const k=v.k,f=v.f,p=at(ORB[k],f),near=LIVE.on?1+.22*p.z:1,g=v.t-now,isN=v===nx,past=!v.s&&g<-3e5;
  spots.push({x:p.x,y:p.y,t:v.tip,big:isN,r:1});const gap=(run(k)-f+1)%1,spark=still?0:Math.max(0,1-gap/.035);
  const per=g>36e5?6:g>6e5?4:g>0?2.4:2,beat=still?0:Math.max(0,Math.sin(s/per*TAU))**2;
  /* 다음 예약의 빛: 예약이 가까울수록, 구가 다가올수록 환하다. 빛은 구가 오는 쪽 궤도를 따라 번진다 */
  const ahead=(f-run(k)+1)%1,close=Math.max(0,1-ahead/.3),pow=isN?(g>108e5?.72:g>36e5?.82:g>6e5?.92:1)*(.72+.28*close)*(still?1:.95+.05*Math.sin(s*.8)):0;
  if(isN){const len=.12+.12*close,o=ORB[k],ts=still?0:NOW;for(const m of DUST[o.k]){const x=spot(o,m,ts),e=(f-x+1)%1;if(e>len)continue;const u=1-e/len,a=at(o,x,m.o*(.25+.6*(1-u)));L.push({z:a.z*o.rx+20,d:()=>{const A=u*pow*(.4+.6*m.a),h=m.r*(1.1+u);c.fillStyle=css(LIT[1],A*.2);c.beginPath();c.arc(a.x,a.y,h*3.2,0,TAU);c.fill();c.fillStyle=css(mixc(LIT[1],look==='dark'?[255,255,255]:[214,120,0],u*.6),Math.min(1,.15+A));c.beginPath();c.arc(a.x,a.y,h,0,TAU);c.fill()}})}}
  L.push({z:p.z*ORB[k].rx+34,d:()=>{const x=p.x,y=p.y;
   if(v.s==='done'||past){c.fillStyle=css(gold,.55);c.beginPath();c.arc(x,y,2*near,0,TAU);c.fill();return}
   if(v.s==='miss'){c.fillStyle=css(bg);c.strokeStyle='#c4384b';c.lineWidth=1.5;c.beginPath();c.arc(x,y,3.5*near,0,TAU);c.fill();c.stroke();return}
   const r=(isN?6.4+beat*(g>36e5?.5:1.1):3.4)*near;
   if(isN&&g<=0)for(let q=0;q<3;q++){const u=still?q/3+.2:(s/5+q/3)%1;c.strokeStyle=css(gold2.map((e,j)=>look==='dark'?e:gold[j]),(1-u)*.8);c.lineWidth=1.4;c.beginPath();c.arc(x,y,r+u*46,0,TAU);c.stroke()}
   if(isN)beacon(x,y,r,pow,s);
   let q=c.createRadialGradient(x,y,r*.7,x,y,r*(isN?3.4:2.2));q.addColorStop(0,css(gold2,isN?.75:.4));q.addColorStop(1,css(gold2,0));c.fillStyle=q;c.beginPath();c.arc(x,y,r*3.4,0,TAU);c.fill();
   q=c.createRadialGradient(x-r*.35,y-r*.4,0,x,y,r*1.05);q.addColorStop(0,'#fff');q.addColorStop(.55,'#f4eee2');q.addColorStop(1,'#b9ab93');c.fillStyle=q;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.strokeStyle=css(gold);c.lineWidth=isN?1.5:1;c.stroke();
   if(isN&&g>0&&g<=36e5){c.strokeStyle=css(gold,.25);c.lineWidth=1.8;c.beginPath();c.arc(x,y,r+4,0,TAU);c.stroke();c.strokeStyle=css(g<=6e5?[196,56,75]:gold);c.lineCap='round';c.beginPath();c.arc(x,y,r+4,-TAU/4,-TAU/4+TAU*g/36e5);c.stroke()}
   if(spark>0){c.strokeStyle=css(look==='dark'?[255,255,255]:gold,spark);c.lineWidth=.9;c.lineCap='round';const a=r*(1.5+2.2*spark);c.beginPath();c.moveTo(x-a,y);c.lineTo(x+a,y);c.moveTo(x,y-a);c.lineTo(x,y+a);c.stroke()}}})})}
/* 기억의 선: 핵에서 S자 두 갈래로 뿜어져 나오는 빛 알갱이. 위 갈래=기록, 아래 갈래=다시 떠올린 기억.
   잔 알갱이는 바깥으로 천천히 흐르고, 진짜 기록(REC)은 나이만큼 떨어진 자리에 머문다(핵 가까이=요즘) */
const REC=[[],[]];
/* 핵을 가운데 둔 원판 위의 자리. 원판째 돌리므로 여기서는 돌지 않는다.
   선 하나는 고르게 휘는 호: bend 0=곧은 선, 100=반 바퀴 넘게 말림. 안쪽 선일수록 조금 더 휘고, 선마다 떠나는 방향이 달라 부채처럼 퍼진다 */
const SQ=.86;
function curve(k){const v=(k-.88)/.38,T=Math.max(.001,CFG.bend/100*2.9*(1-.22*v)),R=154-28*CFG.bend/100,h0=-.1-T*.12-v*(.36-.12*CFG.bend/100);return [h0,T,R/(2*Math.sin(Math.min(T,Math.PI)/2)),Math.cos(h0),Math.sin(h0)]}
/* 원판의 자리를 바로 화면 자리로 바꾼다(AF=돌림·눕힘·기우뚱) */
let AF=[1,0,0,1,0,0];
/* 정해진 길이 없다: 알갱이마다 빠르기가 다르고, 핵에서 다시 솟을 때마다 길(LANE)과 흩어짐을 새로 뽑는다 */
const hash=(a,b)=>{let h=Math.imul(a+1,374761393)^Math.imul(b+7,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296};
const LANE=Array.from({length:1024},()=>({f:gs()*.72,x:gs()*2,y:gs()*2,w:0}));
const GRAIN=Array.from({length:3400},(_,i)=>({s:i%2,b:rnd(),v:.72+.6*rnd(),e:.58+.46*Math.sqrt(rnd()),r:.26+.42*rnd()**3,a:.4+.6*rnd()**1.2}));
/* 지금 몇 번째 비행의 어디쯤인지 → 화면 자리(FX,FY). 한 장에 수천 번 부르므로 새 객체를 만들지 않는다 */
let FX=0,FY=0;
function flight(id,s,b,v,e){const T=FLY*v+b,n=Math.floor(T),u=T-n,l=LANE[hash(id,n%1e6)*1024|0],g=Math.min(1,u*5),t=Math.min(63.99,fly(u)*e*60),i=t|0,f=t-i,m=s?-1:1,
  h=TURN[0]+TURN[1]*t/60,d=l.w*t,x=m*(MID[i*2]*(1-f)+MID[i*2+2]*f+Math.cos(h)*d),y=m*(MID[i*2+1]*(1-f)+MID[i*2+3]*f+Math.sin(h)*d);
 FX=AF[4]+x*AF[0]+y*AF[2]+l.x*g;FY=AF[5]+x*AF[1]+y*AF[3]+l.y*g;return u}
/* 분사: 갈래의 가운데 길(MID)에서 옆으로, 날아간 거리에 비례해 벌어진다(l.w). 그래서 선이 휘어도 끝이 모이지 않는다.
   맥동은 벌어지는 각도만 통째로 여닫고, 뿜는 양과 빠르기는 건드리지 않는다 */
const MID=new Float32Array(130),HALF=14*Math.PI/180;let TURN=[0,0];
function middle(){const h=HALF*(1+CFG.puls/100*.85*Math.sin(BP*TAU));LANE.forEach(l=>l.w=Math.tan(l.f*h)*154/60)}
let bent=-1,rot=0,FLY=100,BP=0;   /* FLY=지금까지 날아간 횟수, BP=맥동 횟수. 빠르기를 바꿔도 점이 튀지 않게 쌓아 간다 */
const fly=u=>.7*u+.3*(1-(1-u)**2);
function stream(){const F=CFG.flow/100,dk=look==='dark',B=Array.from({length:14},()=>[]);
 if(bent!==CFG.bend){bent=CFG.bend;const q=TURN=curve(.88);for(let i=0;i<65;i++){const h=q[0]+q[1]*i/60;MID[i*2]=q[2]*(q[3]-Math.cos(h));MID[i*2+1]=-q[2]*(Math.sin(h)-q[4])}}
 middle();
 /* 돌아도 구별되게: 기록 갈래는 금빛, 기억 갈래는 은빛 */
 const HOT=dk?[[255,240,204],[238,245,255]]:[[156,104,22],[66,88,126]],FAR=dk?[[224,186,118],[158,182,220]]:[[196,150,74],[132,150,182]];
 for(let j=0;j<GRAIN.length;j+=thin){const m=GRAIN[j],u=flight(j,m.s,m.b,m.v,m.e),al=m.a*F*Math.min(1,.6+u*4)*(1-u)**.8*(dk?1.25:1.2);if(al<.05)continue;const i=m.s*7+Math.min(6,Math.floor(al*6.2)),h=m.r*(.62+.38*Math.min(1,u*3.5))*(1+.4*u);
  B[i].push(FX,FY,h)}
 for(let i=0;i<14;i++){const t=(i%7+.6)/7,a=i>6?1:0;c.fillStyle=c.strokeStyle=css(mixc(FAR[a],HOT[a],Math.min(1,t*1.5)),Math.min(1,t));let M=B[i];for(let j=0;j<M.length;j+=3){const h=M[j+2];c.fillRect(M[j]-h,M[j+1]-h,2*h,2*h)}}
 /* 핵 둘레의 옅은 빛무리 */
 {const x=AF[4],y=AF[5],g=c.createRadialGradient(x,y,0,x,y,20);g.addColorStop(0,css(dk?[255,244,214]:[246,190,84],.5*F));g.addColorStop(.4,css(dk?[255,244,214]:[246,190,84],.16*F));g.addColorStop(1,css(dk?[255,244,214]:[246,190,84],0));c.fillStyle=g;c.fillRect(x-20,y-20,40,40)}
 /* 기록도 멈추지 않고 저마다 다른 길로 솟는다. 요즘 기록일수록 크고 환하다. 새 기록은 첫 비행 동안 더 빛난다 */
 RSP=[];
 REC.forEach((M,a)=>M.forEach((m,j)=>{if(m.b===undefined){m.v=m.born?1:.75+.5*hash(m.h,-3);m.b=m.born?1-FLY%1:hash(m.h,-5)}const u=flight(m.h*2+a,a,m.b,m.v,1),p={x:FX,y:FY};let g=0;if(m.born){const t=FLY-m.p0;if(t<1)g=1-t;else m.born=0}
  const nw=1-m.u,al=Math.min(1,F*(.45+.55*nw)*Math.min(1,.3+u*8)*Math.min(1,(1-u)*3.2)*(1+g));if(al<.03)return;const h=.75+.6*nw+g*1.7,cl=dk?(a?[190,214,255]:[255,216,128]):(a?[58,88,150]:[190,112,8]);
  if(al>.2)RSP.push({x:p.x,y:p.y,t:m.t});
  c.fillStyle=css(cl,al*.16);if(al>.35){c.beginPath();c.arc(p.x,p.y,h*(2.3+2*g),0,TAU);c.fill()}c.fillStyle=css(mixc(cl,dk?[255,255,255]:a?[20,40,90]:[120,60,0],.35),al);c.beginPath();c.arc(p.x,p.y,h,0,TAU);c.fill()}))}
let RSP=[];
/* 돌린 뒤 살짝 눕힌 원판을 원자의 기우뚱에 맞춰 바로 그린다 */
function streamDisc(dt){if(!CFG.ray||CFG.flow<=0||CFG.jet<=0)return;if(!still){FLY+=dt/CFG.jet;if(CFG.beat>0)BP=(BP+dt/CFG.beat)%1;if(CFG.turn>0)rot=(rot+CFG.dir*dt/CFG.turn*TAU)%TAU}
 const o=float([0,0,0],100),e=(x,y)=>{const C=Math.cos(rot),S=Math.sin(rot),p=float([x*C-y*S,(x*S+y*C)*SQ,0],100);return [p.x-o.x,p.y-o.y]},[a1,a2]=e(1,0),[b1,b2]=e(0,1);
 AF=[a1,a2,b1,b2,o.x,o.y];c.save();if(look==='dark')c.globalCompositeOperation='lighter';stream();c.restore();spots.push(...RSP)}
function frame(t){fno++;const d=new Date(),dt=tp?Math.min(.2,(t-tp)/1000):0,s=still?0:t/1000;tp=t;NOW=s;if(!still)lap=(lap+dt/(CFG.lap*60))%1;live(still?0:dt);
 c.setTransform(W,0,0,W,-VX*W,-VY*W);c.clearRect(VX,VY,VW,VH);spots=[];
 c.save();c.translate(CX+LIVE.ay*40,313);c.scale(1,.06);let q=c.createRadialGradient(0,0,0,0,0,96+LIVE.bob*2.4);q.addColorStop(0,look==='dark'?css(gold,.2):'rgba(40,48,70,.2)');q.addColorStop(1,look==='dark'?css(gold,0):'rgba(40,48,70,0)');c.fillStyle=q;c.fillRect(-130,-130,260,260);c.restore();
 streamDisc(dt);const L=[];
 mem.forEach((M,i)=>{if(!M.length)return;const o=ORB[i],T=table(o),b=GEM[o.k][look==='dark'?2:1];M.forEach((m,j)=>{const p=look2(T,m.f,m.o),a=m.a*(.75+.25*Math.sin(s*.4+j*2.1));spots.push({x:p.x,y:p.y,t:m.t});L.push({z:p.z*o.rx,d:()=>{c.fillStyle=css(m.c||b,a);c.beginPath();c.arc(p.x,p.y,m.r,0,TAU);c.fill()}})})});
 RING.forEach(R=>{const p=wire(R,R.i<0?(still?.3:d.getMilliseconds()/1000):run(R.i),L);L.push({z:p.z*R.o.rx+28,d:()=>gem(p.x,p.y,R.r*(R.i<0?.42:CFG.size/100)*(1+(LIVE.on?.12:0)*p.z),R.g)})});
 words(d);const now=d.getTime();pearls(now,s,L);L.push({z:0,d:()=>core(still?600:now%11e6)});L.sort((a,b)=>a.z-b.z).forEach(e=>e.d())}
/* 화면에 보일 때만 그린다. 그리기가 무거운 기기에서는 먼지를 반으로 줄인다 */
const ready=()=>on&&seen&&!document.hidden&&W>0;
let raf=0,last=0;
function loop(t){raf=0;if(!ready()){tp=0;return}if(t-last>=(CFG.ray&&CFG.turn>0&&CFG.turn<8&&CFG.flow>0&&CFG.jet>0&&thin===1?15:30)){last=t;const a=performance.now();frame(t);cost+=performance.now()-a;if(++cn===45){if(cost/cn>13&&thin<3)thin++;cost=cn=0}}raf=requestAnimationFrame(loop)}
function kick(){if(!ready())return;if(still)frame(performance.now());else if(!raf)raf=requestAnimationFrame(loop)}
function fit(){const w=cv.clientWidth,r=Math.min(2.5,window.devicePixelRatio||1);if(!w)return;const n=Math.round(w*r);if(cv.width!==n){cv.width=n;cv.height=Math.round(n*VH/VW)}W=cv.width/VW;kick()}
document.addEventListener('visibilitychange',kick);
return {ORB,
 mount(el){cv=el;c=cv.getContext('2d');new ResizeObserver(fit).observe(cv);if(window.IntersectionObserver)new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;kick()}).observe(cv);fit()},
 set(o){if(o.rec)o.rec.forEach((M,a)=>{const old=new Map(REC[a].map(m=>[m.h,m]));REC[a]=M.map(m=>{const q=old.get(m.h);if(q)return Object.assign(q,m);return m.fresh?Object.assign({born:1,p0:FLY},m):m})});if(o.items)items=o.items;if(o.mem)mem=o.mem;if(o.cfg)Object.assign(CFG,o.cfg);if(o.look&&o.look!==look)setLook(o.look);if('on' in o)on=o.on;kick()},
 /* 화면 좌표 → 가까운 점들 */
 hit(x,y,lim){const b=cv.getBoundingClientRect();if(!b.width)return [];const k=VW/b.width,X=(x-b.left)*k+VX,Y=(y-b.top)*k+VY,m=lim*k;
  const near=spots.map(p=>({p,d:Math.hypot(p.x-X,p.y-Y)-(p.r?5:0)})).filter(e=>e.d<m).sort((a,b)=>a.d-b.d);if(!near.length)return [];const f=near[0].p;return near.filter(e=>Math.hypot(e.p.x-f.x,e.p.y-f.y)<5).map(e=>e.p)}};
})();
