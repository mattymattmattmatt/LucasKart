"""Master the new ElevenLabs foley for offline play, including three drop punts.
Run after radio_batch.py --generate. Source IDs are in stadium-cues.json.
Only finished effects are shipped. All layers below are recorded takes.
"""
from pathlib import Path
from functools import lru_cache
import numpy as np
from scipy.signal import butter, sosfilt
import subprocess as sp
import os

os.chdir(Path(__file__).resolve().parent)
R=32000
cmd=['ffmpeg','-v','error','-y']
fmt=['-ar',str(R),'-ac','1','-f','f32le']

@lru_cache(None)
def source(i):
    src=next(Path('audio-takes').glob(f'{i:02}-*.mp3'))
    return np.frombuffer(sp.check_output(cmd+['-i',str(src),*fmt,'-']),'<f4').astype(float)

def unit(a):
    return a/max(1e-6,abs(a).max())

def layer(i,start=0,rate=1,lo=49,hi=10300,d=.36,delay=0):
    a=source(i)
    t=np.arange(round(R*d))/R-delay
    x=np.interp((start+t*rate)*R,np.arange(len(a)),a,left=0,right=0)
    x[t<0]=0
    x=sosfilt(butter(2,[lo,hi],btype='band',fs=R,output='sos'),x)
    return unit(x)*np.clip(t/.001,0,1)*np.clip((d-delay-t)/min(.068,.28*d),0,1)

def write(slot,x,drive=1,loop=False):
    x=unit(x)
    if not loop:
        active=np.flatnonzero(abs(x)>.04)
        x=x[max(0,active[0]-int(.005*R)):active[-1]+int(.16*R)]
        n=min(int(.062*R),len(x)//5)
        x[-n:]*=np.linspace(1,0,n)
    else:
        n=int(.20*R)
        a=np.arange(n)*np.pi/(2*n)
        x[:n]=x[:n]*np.sin(a)+x[-n:]*np.cos(a)
        x=x[:-n]
    y=.89*unit(np.tanh(x*drive))
    assert np.isfinite(y).all() and np.max(abs(y))>.5
    sp.run(cmd+[*fmt,'-i','-','-b:a','96k',f'mix/{slot:02}.mp3'],input=y.astype('<f4').tobytes(),check=True)

def punt(slot,speed,skin,tone):
    # The contact in 114 is 116 ms into the take. Keep the boot and
    # leather transients close, with a short trail of ball resonance.
    strike=layer(114,.111,speed,70,6800)
    body=layer(85,0,1.58*speed,57,410,delay=.004)
    shell=layer(tone,0,1.56*speed,123,800,delay=.005)
    hide=layer(skin,0,.92*speed,235,5200,delay=.007)
    wood=layer(114,.112,1.17*speed,190,1300,delay=.003)
    write(slot,strike+.55*body+.45*shell+.27*hide+.46*wood,1.5)

if __name__=='__main__':
    punt(84,.95,90,86)
    punt(85,.88,92,91)
    punt(86,1.06,91,86)
    # Grass, run-up and ball flight.
    write(87,layer(116,.48,.89,85,4800,.11)+.24*layer(93,.29,.9,110,4600,.11),1.25)
    write(88,layer(94,0,.74,480,6000,.45),1.3)
    write(89,layer(119,lo=90,hi=3700,d=3.4),1.5,True)
    write(90,layer(90)+.52*layer(90,rate=1.13,lo=260)+.14*layer(86,delay=.007),1.35)
    write(91,layer(91,rate=1.25)+.72*layer(92,rate=.93,lo=210,delay=.004),1.24)
    write(92,layer(92,d=1.27,rate=.89)*.63+layer(115,d=1.27,delay=.014,rate=.87),1.14)
    for i in [95,96,97,100,101,102,103,104,105,106,107,108,109,110,111,*range(120,130)]:
        loop=i in [103,104]
        x=layer(i,lo=95 if i!=104 else 65,hi=6800 if i in (103,107,109) else 11000,d=len(source(i))/R)
        if i==124:x=layer(i,d=.155,lo=90)
        if loop:x=sosfilt(butter(2,[85,6600],btype='band',fs=R,output='sos'),source(i))
        write(i,x,1.45 if i in (95,96,97,103,104) else 1.12,loop)
    write(98,layer(117,.944,.8,78,1850,.19)+.16*layer(91,0,1.17,190,2450,.19),1.3)
    write(99,layer(117,.942,1.12,d=.14)+.38*layer(99,0,1.8,120,1200,.14),1.3)
