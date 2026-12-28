import numpy as np,scipy.io.wavfile as W,scipy.signal as S,subprocess,os
D='/root/work/elz/';ID=['pop',136,137,138,139,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155]
R=22050
def rms(x):return np.sqrt((x*x).mean()+1e-12)
def put(n,x):W.write(f'{D}f/{n}.wav',R,np.clip(x*32767,-32768,32767).astype(np.int16))
for k,n in enumerate(ID,-1):  # the balloon pop came as its own file
    r,a=W.read(f'{D}w/pop.wav' if n=='pop' else f'{D}w/{k:02d}.wav');n=140 if n=='pop' else n;a=a/32768.;pk=abs(a).max()
    if n in(146,154):
        # loops: keep the length exact, only level them
        x=a-a.mean();x=x/max(rms(x)*5.2,abs(x).max())
        j=int(.03*R);t=np.linspace(0,1,j);x=np.concatenate([x[:j]*t+x[-j:]*(1-t),x[j:-j]])
    else:
        w=int(.004*R);env=np.sqrt(np.convolve(a*a,np.ones(w)/w,'same'));on=np.where(env>env.max()*.035)[0];x=a[max(0,on[0]-40):min(len(a),on[-1]+500)];x=x-x.mean()
        g=1/abs(x).max();q=x*g;dr=1.5
        while rms(np.tanh(q*dr)/np.tanh(dr))<.16 and dr<7:dr+=.25
        x=np.tanh(q*dr)/np.tanh(dr)*.94;f=min(len(x)//4,600);x[-f:]*=np.linspace(1,0,f)
    put(n,x);print(n,'raw peak %.2f'%pk,'%.2fs rms %.2f'%(len(x)/R,rms(x)))
