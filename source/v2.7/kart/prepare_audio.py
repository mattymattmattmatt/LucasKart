"""Prepare the private ElevenLabs takes for offline play. Requires numpy and ffmpeg."""
from pathlib import Path
import numpy as np
import subprocess as sp
import json, os, sys
os.chdir(Path(__file__).resolve().parent)
dest=Path('mix')
dest.mkdir(exist_ok=True)
rate=24000
radio='--radio' in sys.argv
manifest='radio-cues.json' if radio else 'audio-cues.json'
for i,(title,kind,params) in enumerate(json.loads(Path(manifest).read_text()),28 if radio else 0):
    src=Path('audio-takes')/(f'{i:02}-'+title.replace(' ','-')+'.mp3')
    music=kind=='music'
    channels=2 if music else 1
    fmt=['-ar',str(rate),'-ac',str(channels),'-f','f32le']
    cmd=['ffmpeg','-loglevel','error','-y']
    x=np.frombuffer(sp.check_output(cmd+['-i',str(src),*fmt,'-']),dtype='<f4').reshape(-1,channels).copy()
    expected=params['music_length_ms']/1000 if music else params['duration_seconds']
    assert len(x)>rate*expected*.88 and np.max(abs(x))>.005,src
    if i==21:
        from punt import shape
        sp.run(cmd+[*fmt,"-i","-","-b:a","80k",str(dest/"21.mp3")],input=shape(x).tobytes(),check=True)
        continue
    x-=x.mean(axis=0)
    if music:
        # Match rhythmic accents near opposite ends to choose a repeat point.
        step=rate//100
        energy=np.sqrt(np.mean(x[:len(x)//step*step].reshape(-1,step*2)**2,axis=1))
        pulse=np.maximum(0,np.diff(np.log(energy+.025)))
        scores=[]
        for offset in range(0,250,10):
            a=pulse[offset:offset+225]
            for tail in range(len(pulse)-650,len(pulse)-225):
                b=pulse[tail:tail+225]
                scores.append((np.dot(a,b)/(.001+np.linalg.norm(a)*np.linalg.norm(b))-.0002*(len(pulse)-tail+offset),offset,tail))
        _,start,end=max(scores)
        x=x[start*step:(end+32)*step]
        fade=32*step
    elif params['loop']:
        fade=rate//10
    else:
        fade=0
        onset=np.where(np.max(abs(x),axis=1)>np.max(abs(x))*.055)[0][0]
        x=x[max(0,onset-rate//100):]
        tail=min(480,len(x))
        x[-tail:]*=np.linspace(1,0,tail)[:,None]
    if fade:
        curve=np.linspace(0,np.pi/2,fade)[:,None]
        x[:fade]=np.cos(curve)*x[-fade:]+np.sin(curve)*x[:fade]
        x=x[:-fade]
    # Normalise active audio and soften transient peaks.
    level=np.sqrt(np.mean(x*x))
    x=np.tanh(x*((.15 if music else .20)/level))*.96
    sp.run(cmd+[*fmt,'-i','-','-b:a','64k' if music else '56k',str(dest/f'{i:02}.mp3')],input=x.astype('<f4').tobytes(),check=True)
    print(title,round(len(x)/rate,2),round(float(level),3))
