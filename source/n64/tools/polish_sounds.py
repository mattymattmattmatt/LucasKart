"""Synthesised extras: trick whoosh, horns, studio sting, trophy and results sounds. Writes assets/polish_sounds/*.wav, then filesystem/snd/*.wav64"""
import numpy as np,os,subprocess,wave
R=22050;O='/home/claude/lk64/assets/polish_sounds/';os.makedirs(O,exist_ok=True);rng=np.random.RandomState(7)
t=lambda d:np.arange(int(R*d))/R
def env(n,a,d,k=1):x=np.arange(n)/R;return np.clip(x/a,0,1)*np.exp(-np.maximum(0,x-a)/d*k)
def lp(x,f):
    y=np.zeros_like(x);s=0.;a=1-np.exp(-2*np.pi*np.asarray(f)/R);a=np.broadcast_to(a,x.shape)
    for i in range(len(x)):s+=a[i]*(x[i]-s);y[i]=s
    return y
def bp(x,lo,hi):return lp(x,hi)-lp(x,lo)
def bell(f,d,mod=2.76,ix=1.2):x=t(d);return np.sin(2*np.pi*f*x+ix*np.exp(-x/ (d*.25))*np.sin(2*np.pi*f*mod*x))*np.exp(-x/(d*.32))
def add(a,b,at):i=int(at*R);n=max(len(a),i+len(b));o=np.zeros(n);o[:len(a)]+=a;o[i:i+len(b)]+=b;return o
def rev(x,mix=.25,d=.5):
    n=int(R*d);h=rng.randn(n)*np.exp(-np.arange(n)/(n*.22));h=lp(h,5000);h/=np.sqrt((h**2).sum());w=np.convolve(x,h);o=np.zeros(len(w));o[:len(x)]=x;return o+w*mix
def save(i,x,pk=.86):
    x=np.asarray(x);x=x/np.abs(x).max()*pk;n=int(.012*R);x[-n:]*=np.linspace(1,0,n);p=f'{O}{i}.wav'
    with wave.open(p,'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((x*32767).astype('<i2').tobytes())
    subprocess.run(['/opt/libdragon/bin/audioconv64','-o','/home/claude/lk64/filesystem/snd','--wav-mono','--wav-resample','22050','--wav-compress','1',p],check=True,stdout=subprocess.DEVNULL)
    print(i,round(len(x)/R,2),'s')
# 160 trick: a spinning whoosh with a sparkle on top
x=t(.5);w=rng.randn(len(x));f=500+3800*np.sin(np.pi*x/.5)**2;s=bp(w,f*.5,f)*np.sin(np.pi*x/.5)**1.2*(.7+.3*np.sin(2*np.pi*9*x));s/=np.abs(s).max()
for i,n in enumerate((1319,1568,2093,2637)):s=add(s,.34*bell(n,.3),.05+.055*i)
save(160,rev(s,.18,.3))
# 161-166 horns
def brass(f,d,h=14,br=.75,vib=0):
    x=t(d);p=2*np.pi*np.cumsum(np.broadcast_to(f,x.shape)*(1+vib*np.sin(2*np.pi*5.5*x)))/R;return sum(br**k*np.sin(p*k+k*.3) for k in range(1,h))*np.clip(x/.012,0,1)*np.clip((d-x)/.03,0,1)
g=np.zeros(1);g=add(g,brass(392,.13)+brass(494,.13),0);g=add(g,brass(392,.24)+brass(494,.24),.19);save(161,g)                 # beep beep
x=t(.95);f=np.where(x<.42,150+290*np.clip(x/.30,0,1)**1.6,450-250*np.clip((x-.42)/.5,0,1));save(162,np.tanh(2.2*brass(f,.95,18,.8))*np.where(np.abs(x-.44)<.02,.25,1))   # ah-oo-gah
save(163,np.tanh(1.6*(brass(155,.62,20,.86)+brass(196,.62,20,.86)+brass(233,.62,20,.86))))                                    # truck
b=np.zeros(1)
for i in range(9):b=add(b,(.9 if i%2 else 1)*bell(2350 if i%2 else 2480,.34,1.52,1.4),i*.048)
save(164,b)                                                                                                                   # bike bell
g=np.zeros(1)
for a,d,f0 in((0,.15,400),(.2,.24,430)):
    x=t(d);v=brass(f0*(1+.16*np.sin(np.pi*x/d)),d,16,.9);v=bp(v*(1+.7*np.sign(np.sin(2*np.pi*62*x))),500,2400);g=add(g,v/np.abs(v).max(),a)
save(165,g)                                                                                                                   # goose
g=np.zeros(1)
for i,(n,at,d) in enumerate(((262,0,.1),(262,.12,.1),(262,.24,.1),(349,.36,.26),(440,.66,.34))):g=add(g,brass(n,d,12,.72)+.5*brass(n*1.5,d,8,.6),at)
save(166,g)                                                                                                                   # five-note car horn
# 167 studio sting: low boom, rising shimmer, warm chord
x=t(2.6);boom=np.sin(2*np.pi*np.cumsum(46+70*np.exp(-x/.07))/R)*np.exp(-x/.7);sh=bp(rng.randn(len(x)),2500,7000)*np.clip(x/.5,0,1)*np.exp(-np.maximum(0,x-.5)/.5)*.35
s=boom+sh
for i,n in enumerate((147,220,294,370,440,587)):s=s+.17*brass(n,2.6,9,.55,.003)*np.clip(x/.35,0,1)*np.exp(-np.maximum(0,x-.7)/.75)
for i,n in enumerate((1175,1480,1760,2349,2960)):s=add(s,.2*bell(n,.9),.42+.07*i)
save(167,rev(s,.35,.9))
# 168 points ticking up, 169 trophy shine, 170 star pop for medals, 171 cup reveal roll
save(168,add(bell(1760,.07,1.4,.6),.5*bell(2637,.06,1.4,.4),.004),.6)
s=np.zeros(1)
for i,n in enumerate((784,988,1175,1568,1976,2349,3136)):s=add(s,.7*bell(n,.8,2.0,.7),.045*i)
save(169,rev(s,.35,.8))
x=t(1.15);roll=bp(rng.randn(len(x)),140,2600)*(.62+.38*np.sin(2*np.pi*17*x)**2)*np.linspace(.35,1,len(x));cr=t(.8);c=bp(rng.randn(len(cr)),2500,9000)*np.exp(-cr/.22);save(171,add(roll/np.abs(roll).max()*.7,c/np.abs(c).max(),1.12))
