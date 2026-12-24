import numpy as np, scipy.signal as ss, time, sys, os
from onset import *
def refine_onset(x,times,half=.03):
    sos=ss.butter(4,[2500,10000],'band',fs=sr,output='sos'); e=np.abs(ss.sosfiltfilt(sos,x))
    n=int(.0015*sr); c=np.cumsum(np.r_[0,e])
    out=[]
    for t in times:
        i0=int(t*sr); js=np.arange(i0-int(half*sr),i0+int(half*sr),4); js=js[(js>8*n)&(js<len(x)-8*n)]
        after=(c[js+6*n]-c[js])/(6*n); before=(c[js-n//2]-c[js-n//2-6*n])/(6*n)
        s=np.log((after+1e-5)/(before+1e-5))+ .15*np.log(after+1e-5) -.5*((js-i0)/(.015*sr))**2
        out.append(js[s.argmax()]/sr)
    return np.array(out)
class Model:
    def __init__(s,x,ev,L):                       # ev: list of (key,sample,gain); L: dict key->len
        s.x=x.astype(np.float32); s.ev=ev; s.L=L; s.keys=list(L)
    def fwd(s,h):
        y=np.zeros(len(s.x),np.float32)
        for k,n,g in s.ev:
            m=min(len(h[k]),len(y)-n); y[n:n+m]+=g*h[k][:m]
        return y
    def adj(s,y):
        h={k:np.zeros(s.L[k],np.float32) for k in s.keys}
        for k,n,g in s.ev:
            m=min(s.L[k],len(y)-n); h[k][:m]+=g*y[n:n+m]
        return h
    def solve(s,h=None,it=12,lam=1.0,ramp=2.5):
        dot=lambda a,b:sum(float(np.dot(a[k],b[k])) for k in a)
        reg={k:np.float32(lam)*(1+ramp*np.linspace(0,1,s.L[k],dtype=np.float32)**2*4) for k in s.keys}
        h=h or {k:np.zeros(s.L[k],np.float32) for k in s.keys}
        A=lambda v:{k:a+reg[k]*v[k] for k,a in s.adj(s.fwd(v)).items()}
        b=s.adj(s.x); Ah=A(h); r={k:b[k]-Ah[k] for k in h}; p={k:v.copy() for k,v in r.items()}; rs=dot(r,r)
        for i in range(it):
            Ap=A(p); a=rs/dot(p,Ap)
            for k in h: h[k]+=np.float32(a)*p[k]; r[k]-=np.float32(a)*Ap[k]
            rn=dot(r,r); 
            for k in h: p[k]=r[k]+np.float32(rn/rs)*p[k]
            rs=rn
        return h
def retime(M,h,band,maxlag,win=.35,gain=True):
    sos=ss.butter(3,band,'band',fs=sr,output='sos'); f=lambda v:ss.sosfilt(sos,v)
    res=M.x-M.fwd(h); R=f(res).astype(np.float32); H={k:f(np.r_[v[:int(win*sr)],np.zeros(200)]).astype(np.float32) for k,v in h.items()}
    ev=[];mv=[];cc=[]
    for k,n,g in M.ev:
        T=H[k]; lo=max(0,n-maxlag); seg=R[lo:n+len(T)+maxlag].copy(); a=n-lo
        m=min(len(T),len(seg)-a); seg[a:a+m]+=g*T[:m]
        c=ss.correlate(seg,T,'valid',method='fft') if len(seg)>=len(T) else np.zeros(1)
        lag=int(c.argmax()); 
        gg=float(c[lag]/np.dot(T,T)); rho=c[lag]/np.sqrt(np.dot(T,T)*np.dot(seg[lag:lag+len(T)],seg[lag:lag+len(T)])+1e-12)
        ev.append([k,lo+lag,np.clip(gg,.3,2.) if gain else 1.]); mv.append(lag-a); cc.append(rho)
    for k in M.keys:                              # normalise gains per key
        q=[e for e in ev if e[0]==k]; m=np.mean([e[2] for e in q]); 
        for e in q: e[2]/=m
    M.ev=[tuple(e) for e in ev]; return np.array(mv),np.array(cc)
def report(M,h,tag):
    r=M.x-M.fwd(h); o=[]
    for lo,hi in [(120,400),(400,900),(900,1800),(1800,3500),(3500,7000)]:
        sos=ss.butter(4,[lo,hi],'band',fs=sr,output='sos'); o.append('%d-%d %.1f'%(lo,hi,10*np.log10(np.var(ss.sosfilt(sos,r))/np.var(ss.sosfilt(sos,M.x)))))
    print(tag,'residual dB:',' | '.join(o),flush=True)
