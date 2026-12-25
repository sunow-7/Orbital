# 딱 한 번 확인: goodbuy/run.py와 같은 계산, 892종목, 120일 하나만
import json,os,io,contextlib
HERE=os.path.dirname(os.path.abspath(__file__));exec(open(HERE+'/common.py').read())
s=open(HERE+'/../insider/run.py').read().split("def nw(")[0].replace("W='/tmp/w/'","W='/tmp/w2/'")
import shutil;assert len(glob.glob('/tmp/w2/dc/*.json'))==892
for f in glob.glob('/tmp/w2/pl/*.json'):shutil.copy(f,'/tmp/w2/px/')
A_=dict(W=W);exec(s,A_);ev=A_['ev'];U0=A_['U0'];print(A_['st'])
g2=open(HERE+'/../goodbuy/run.py').read();g2="buy=ev"+g2.split("\nbuy=ev")[1].split("go('60일")[0].replace("if L==60","if L==120")
exec(g2);go('120일(한 번 확인)',120)
json.dump(S,open(HERE+'/res40.json','w'),ensure_ascii=False,indent=1)
