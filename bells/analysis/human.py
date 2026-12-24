import numpy as np
from trans import *; 
from dec import refine_onset
def ana(G,nm):
    G=G[2:]; R,K=G.shape; hand=(np.arange(R)%2==0)   # first row of a pull is handstroke (check gaps)
    # fit each row a line through its blows
    p=np.arange(K); E=[];per=[];st=[]
    for r in range(R): c=np.polyfit(p,G[r],1); E.append(G[r]-np.polyval(c,p)); per.append(c[0]); st.append(c[1])
    E=np.array(E)*1000; per=np.array(per); st=np.array(st); gap=(st[1:]-(st[:-1]+per[:-1]*(K-1)))/per[:-1]
    print(nm,R,'rows; lead gap in beats, even->odd %.2f odd->even %.2f'%(np.median(gap[::2]),np.median(gap[1::2])))
    print('  each bell mean error ms',np.round(E.mean(0)).astype(int),' SD about own mean',np.round(E.std(0)).astype(int),' overall SD %.0f ms'%np.sqrt((E.std(0)**2).mean()))
    d=np.diff(st); pair=(d[:-1]+d[1:])/2; print('  row time mean %.2f s; whole-pull pace varies SD %.1f%%, range %.0f%% to %+.0f%%'%(d.mean(),100*pair.std()/pair.mean(),100*(pair.min()/pair.mean()-1),100*(pair.max()/pair.mean()-1)))
G=np.load('b_strikes.npy'); x=load('b'); ana(np.stack([refine_onset(x,G[:,j]) for j in range(10)],1),'back ten')
x=load('a'); order=[3,4,5,6,7,8]; T,E,bb=evid(x,order); S,B=viterbi(T,E,bb,order,gap=.31,sg=.07,lead=.45,sl=.15); o=decode(T,S,B,order,162.5); t=np.array([q[1] for q in o]); M=t[:len(t)//6*6].reshape(-1,6); M=np.stack([refine_onset(x,M[:,j]) for j in range(6)],1); ana(M,'six')
