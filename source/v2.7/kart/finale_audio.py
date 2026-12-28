"""Build one-shot stadium cues from the original local ElevenLabs takes."""
import numpy as np, subprocess as sp
from scipy.signal import butter,sosfilt,fftconvolve
from pathlib import Path
R=32000
rng=np.random.default_rng(7)
def read(i):
 p=next(Path('audio-takes').glob(str(i)+'-*'))
 x=np.frombuffer(sp.check_output(['ffmpeg','-loglevel','error','-i',str(p),'-ac','1','-ar',str(R),'-f','f32le','-']),'<f4')
 return x/np.max(abs(x))
def noise(t,lo,hi):
 x=sosfilt(butter(2,[lo,hi],fs=R,btype='bandpass',output='sos'),rng.standard_normal(len(t)))
 return x/x.std()
def space(x,level):
 t=np.arange(R*2)/R
 ir=noise(t,150,4700)*np.exp(-t*4.1)*(t>.082)
 ir/=np.linalg.norm(ir)
 for dt,a in [(0.115,.6),(.184,.33),(.26,.22),(.414,.17)]: ir[int(R*dt)]+=a
 return x+fftconvolve(x,ir)[:len(x)]*level
def save(i,channels):
 s=np.stack(channels,axis=1)
 s[-5000:]*=np.linspace(1,0,5000)[:,None]
 s=np.tanh(s)*.93
 sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(R),'-i','-','-b:a','112k',f'mix/{i}.mp3'],input=s.astype('<f4').tobytes(),check=True)
t=np.arange(2*R)/R
raw=read(21);raw=raw[max(0,np.argmax(abs(raw)>.15)-100):]
contact=np.pad(raw,(0,len(t)-len(raw)))
punch=np.sin(2*np.pi*(52*t+2.25*(1-np.exp(-t*43))))*np.exp(-t*14)
air=noise(t,370,3700)*.069*np.exp(-((t-.31)/.23)**2)
save(25,[space(contact*1.72+punch*1.4,.24)+np.roll(air,j*132) for j in range(2)])
t=np.arange(4*R)/R
crowd=read(23)
rise=np.minimum(1,t*7)*np.exp(-t*.64)
save(26,[space((crowd[j*R:j*R+len(t)]*3+crowd[(3-j)*R:(3-j)*R+len(t)]*1.7+noise(t,200,700)*.082)*rise,.31) for j in range(2)])
slap=noise(t,740,6800)*np.exp(-t*46)+np.sin(2*np.pi*(148*t+1.28*(1-np.exp(-t*90))))*np.exp(-t*24)
save(27,[space(slap,.36) for j in range(2)])
