import numpy as np, scipy.signal as ss, scipy.io.wavfile as w
sr=44100
NOM={1:1771,2:1578,3:1476,4:1324,5:1175,6:1101,7:989,8:880.5,9:785.5,10:737,11:661,12:587.5}
def load(f): return w.read(f+'.wav')[1]/32768.
def flux(x,lo,hi,n=512,hop=110):
    F,T,Z=ss.stft(x,sr,nperseg=n,noverlap=n-hop,window='hann',boundary=None,padded=False)
    A=np.log(np.abs(Z[(F>=lo)&(F<hi)])+1e-5); d=np.maximum(0,A[:,3:]-A[:,:-3]).mean(0); return T[3:]-1.5*hop/sr,d
if __name__=='__main__':
    for f in 'ba':
        x=load(f); T,d=flux(x,2500,9000)
        d=d-ss.medfilt(d,201)
        pk,_=ss.find_peaks(d,height=np.percentile(d,97)*.6,distance=int(.09*sr/110))
        t=T[pk]; print(f,len(t),np.round(t[:45],3)); print(np.round(np.percentile(np.diff(t),[5,25,50,75,95]),3), np.round(t[-25:],2))
