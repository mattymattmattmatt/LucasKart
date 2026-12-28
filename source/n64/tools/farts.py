#!/usr/bin/env python3
"""Six farts for the Farts cheat, made from scratch: a train of irregular pressure pulses through a few loose resonances."""
import os,subprocess,sys,tempfile
import numpy as np
from scipy.signal import lfilter,butter,sosfilt
from scipy.io import wavfile
R=22050;OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','filesystem','snd')
def fart(seed,dur,pitch,rough,flap,res,wet,env):
    g=np.random.default_rng(seed);n=int(dur*R);out=np.zeros(n+R//4);t=0.0;i=0
    while t<dur:
        u=t/dur;f=np.interp(u,np.linspace(0,1,len(pitch)),pitch)*(1+rough*g.normal())
        amp=np.interp(u,np.linspace(0,1,len(env)),env)*(1-.55*rough*3*g.random())
        if flap and np.sin(2*np.pi*flap*t+g.normal()*.5)<-.35:amp*=.12   # the flutter
        P=max(12,int(R/max(f,25)));w=int(P*g.uniform(.45,.7));p=np.sin(np.pi*np.arange(w)/w)**.6*np.linspace(1,.25,w)
        p+=wet*g.normal(size=w)*np.linspace(.8,.1,w);k=int(t*R);e=min(len(out),k+w);out[k:e]+=amp*p[:e-k];t+=P/R;i+=1
    x=out-np.convolve(out,np.ones(200)/200,'same');y=.55*x
    for f,q,a in res:
        w=2*np.pi*f/R;r=np.exp(-w/(2*q));y+=a*lfilter([1-r],[1,-2*r*np.cos(w),r*r],x)*3
    y=sosfilt(butter(2,[60,5200],'band',fs=R,output='sos'),y);y=np.tanh(1.8*y/np.percentile(abs(y),99.3))
    y[:60]*=np.linspace(0,1,60);y[-600:]*=np.linspace(1,0,600);z=np.nonzero(abs(y)>.02)[0][-1];y=y[:min(len(y),z+400)];y[-200:]*=np.linspace(1,0,200)
    return (y/abs(y).max()*30000).astype(np.int16)
S=[ # length, pitch, roughness, flutter, resonances (Hz,Q,level), wetness, loudness
 (1,.42,[120,135,105],.05,0,[(310,4,.9),(780,5,.5)],.10,[.6,1,.9,.5]),              # the classic
 (2,1.15,[95,110,88,102,70],.10,13,[(260,3,1),(620,4,.6),(1300,5,.3)],.16,[.5,1,.9,1,.6,.8,.3]), # long and flappy
 (3,.24,[210,290],.04,0,[(520,5,.9),(1200,6,.5)],.06,[1,.9,.4]),                       # squeaker
 (4,.75,[150,190,260,330],.05,0,[(480,4,.8),(1100,6,.6)],.08,[.6,.9,1,.7,.2]),         # the question
 (5,.85,[62,75,58,66],.16,9,[(180,3,1),(420,4,.7),(900,4,.4)],.30,[.8,1,.7,1,.5]),     # the rumbler
 (6,.62,[170,120,140,85],.13,21,[(350,4,.9),(840,5,.6)],.22,[1,.3,1,.25,.9,.2,.6])]    # stutter
d=tempfile.mkdtemp()
for i,a in enumerate(S):
    x=fart(*a);f=f'{d}/{130+i}.wav';wavfile.write(f,R,x);print(130+i,len(x)/R)
    subprocess.run([os.environ.get('N64_INST','/opt/libdragon')+'/bin/audioconv64','-o',OUT,'--wav-mono','--wav-compress','1','--wav-loop','false',f],check=True)
print(d)
