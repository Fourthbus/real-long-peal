import numpy as np, scipy.signal as ss, sys
from onset import *
HOP=110; FR=sr/HOP
def evid(x,bells,n=2048):
    out={}
    F,T,Z=ss.stft(x,sr,nperseg=n,noverlap=n-HOP,window='hann',boundary='zeros',padded=False)
    A=np.abs(Z); L=np.log(A+2e-5)
    Tb,bb=flux(x,2500,9000); bb=np.interp(T,Tb,bb); bb/=np.percentile(bb,98)
    def rise(v,k=9): d=np.zeros_like(v); d[k:-k]=v[2*k:]-v[:-2*k]; return np.maximum(0,d)
    for b in bells:
        N=NOM[b]; e=0
        for r,wt in ((1,1.),(1.503,.8),(2.078,.7),(2.68,.4)):
            i=np.abs(F-N*r).argmin(); e=e+wt*rise(L[i-1:i+2].max(0))
        out[b]=e/np.percentile(e,98)
    return T,out,bb
def viterbi(T,E,bb,order,gap=.235,sg=.055,lead=.33,sl=.11,w=1.2,wb=.8):
    K=len(order); n=len(T); lags=np.arange(int(.07*FR),int(.75*FR)); lt=lags/FR
    S=np.full((K,n+1),-1e9); B=np.zeros((K,n+1),int)
    ev=np.stack([np.minimum(E[b],1.6)*w+np.minimum(bb,1.6)*wb for b in order])
    lp=np.stack([-.5*((lt-(lead if k==0 else gap))/(sl if k==0 else sg))**2 for k in range(K)])
    L=len(lags)
    P=np.roll(np.arange(K),1)
    for t in range(n):
        lo=t-lags
        if lo[0]<0: c=np.full(K,-1e9); a=np.zeros(K,int)
        else:
            m=lo>=0; q=S[P][:,lo[m]]+lp[:,m]; a=q.argmax(1); c=q[np.arange(K),a]
        start=np.where(np.arange(K)==0,0-2.*(t/FR>1.5)*1e3,-1e9)
        s=np.maximum(c,start); S[:,t]=ev[:,t]+s; B[:,t]=np.where(c>=start,lags[a],0)
    return S[:,:n],B
def decode(T,S,B,order,tend):
    m=(T<tend)&(T>tend-3); k,t=np.unravel_index(np.where(m,S,-1e9).argmax(),S.shape); out=[]
    while True:
        out.append((order[k],T[t])); l=B[k,t]
        if l==0: break
        t-=l; k=(k-1)%len(order)
    return out[::-1]
if __name__=='__main__':
    x=load('b'); order=list(range(3,13)); T,E,bb=evid(x,order); S,B=viterbi(T,E,bb,order); o=decode(T,S,B,order,153)
    t=np.array([q[1] for q in o]); rows=len(o)/10; print(len(o),rows,o[0],o[-1])
    M=t[:len(t)//10*10].reshape(-1,10); np.set_printoptions(linewidth=200,suppress=True)
    print(np.round(M[:12],2)); print(np.round(M[-4:],2)); print('row len',np.round(np.diff(M[:,0]),2))
    g=np.diff(t); print('gap',np.median(g)); np.save('b_strikes.npy',M)
