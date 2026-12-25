# 38번째 run.py의 가격 부분을 그대로 써서 892종목의 「나쁜 것 빼기」 통과표(base)를 만듦
W='/tmp/w2/';import json,glob,os,re,warnings,numpy as np,pandas as pd;warnings.simplefilter('ignore')
_s=open('/home/user/orbital/tools/backtest/badsell/run.py').read()
exec("C={};V={}\n"+_s.split("C={};V={}\n")[1].split("late=np.array")[0])
