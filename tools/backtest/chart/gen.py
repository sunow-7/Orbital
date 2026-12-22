import json, os, random, numpy as np
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
snap=json.loads(json.load(open('/tmp/stk/kv.json'))['stk:snap'])['s']
random.seed(7); pool={1:[],0:[]}
for c in snap:
    f=next((d+c+'.json' for d in ['/tmp/nv/all/','/tmp/nv/data/'] if os.path.exists(d+c+'.json')),None)
    if not f: continue
    R=[r for r in json.load(open(f)) if r[1] and r[2] and r[3] and r[4]]
    for i in range(60,len(R)-5):
        d=R[i][0]
        if not ('2026-07-01'<=d<='2026-12-10'): continue
        if R[i][4]<1000 or R[i][4]*R[i][5]/1e8<10: continue
        pool[int(R[i+5][4]>R[i][4])].append((c,i,f))
print({k:len(v) for k,v in pool.items()})
S=random.sample(pool[1],100)+random.sample(pool[0],100); random.shuffle(S)
key=[]
def draw(ax,R,i):
    W=R[i-59:i+1]; o=np.array([r[1] for r in W],float); h=np.array([r[2] for r in W],float); l=np.array([r[3] for r in W],float); c=np.array([r[4] for r in W],float); v=np.array([r[5] for r in W],float)
    for k in range(60):
        col='#d33' if c[k]>=o[k] else '#26c'
        ax.vlines(k,l[k],h[k],color=col,lw=0.7); ax.add_patch(plt.Rectangle((k-0.35,min(o[k],c[k])),0.7,max(abs(c[k]-o[k]),(h.max()-l.min())*0.002),color=col))
    lo,hi=l.min(),h.max(); ax.set_ylim(lo-(hi-lo)*0.32,hi+(hi-lo)*0.03); ax.set_xlim(-1,60)
    vb=v/v.max()*(hi-lo)*0.27; ax.bar(range(60),vb,bottom=lo-(hi-lo)*0.32,color='#999',width=0.7)
    ax.set_xticks([]); ax.set_yticks([])
for g in range(50):
    fig,axs=plt.subplots(2,2,figsize=(8,5.6),dpi=80)
    for q,ax in enumerate(axs.flat):
        c,i,f=S[g*4+q]; R=[r for r in json.load(open(f)) if r[1] and r[2] and r[3] and r[4]]
        draw(ax,R,i); ax.set_title('%d%s'%(g+1,'ABCD'[q]),fontsize=11,loc='left')
        key.append({'id':'%d%s'%(g+1,'ABCD'[q]),'up':int(R[i+5][4]>R[i][4]),'r':round((R[i+5][4]/R[i][4]-1)*100,2),'c':c,'d':R[i][0]})
    fig.tight_layout(); fig.savefig('/tmp/chart/img/%02d.png'%(g+1)); plt.close(fig)
json.dump(key,open('/tmp/chart/.key.json','w')); print('ok')
