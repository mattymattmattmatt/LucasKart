"""Shape the original boot recording into one close drop-punt strike."""
import numpy as np
from scipy.signal import butter,sosfilt
import subprocess as sp
from pathlib import Path

rate=24000
def shape(x):
    t=np.arange(round(.62*rate))/rate
    # Keep only the first contact. The original also had a second bounce.
    hit=np.interp(.405+t* .86,np.arange(len(x))/rate,x.ravel(),right=0)
    hit*=np.clip((.124-t)/.045,0,1)
    def band(x,lo,hi):
        return sosfilt(butter(2,[lo,hi],fs=rate,btype='bandpass',output='sos'),x)
    hide=band(hit,280,5400)
    u=np.maximum(0,t-.012)
    p=2*np.pi*(76*u+2.1*(1-np.exp(-41*u)))
    # The shell rings briefly above the fundamental on small TV speakers.
    body=(np.sin(p)+.51*np.sin(1.97*p)+.21*np.sin(3.33*p))*np.exp(-16*u)
    air=band(np.random.default_rng(7).normal(size=len(t)),390,1950)
    tail=air*np.minimum(1,u*12)*np.exp(-5*u)*(.64+.36*np.cos(2*np.pi*(14*u-5*u*u)))
    y=np.tanh(.62*hide+1.42*body+.44*tail)
    return (.94*y*np.clip(t*650,0,1)*np.clip((.62-t)*20,0,1)).astype('f4')
if __name__=='__main__':
    folder=Path(__file__).resolve().parent
    cmd=['ffmpeg','-loglevel','error','-y']
    fmt=['-ar',str(rate),'-ac','1','-f','f32le']
    raw=sp.check_output(cmd+['-i',str(folder/'audio-takes/21-Footy.mp3'),*fmt,'-'])
    sp.run(cmd+[*fmt,'-i','-','-b:a','80k',str(folder/'mix/21.mp3')],input=shape(np.frombuffer(raw,'f4')).tobytes(),check=True)
