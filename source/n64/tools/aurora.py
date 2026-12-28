"""Southern Lights: the secret circuit. A figure of eight in the sky above Adelaide at night. Builds the road, ground, sky, art and map."""
import sys,os,struct,json;sys.path.insert(0,'/home/claude/lk64/tools');sys.path.insert(0,'/home/claude/lk64/tools/battle')
from common import *
import cairocffi as cairo
from scipy.ndimage import gaussian_filter,gaussian_filter1d
C=16;rng=np.random.RandomState(11)
# ---------- path: a bent figure of eight, one unit per sample. s=0 on the long straight
t=np.linspace(0,2*np.pi,40000,endpoint=False)
X=1024+500*np.sin(2*t+.10)+16*np.sin(4*t+.9)+95*np.sin(t+.4);Y=1024+850*np.cos(t+.05)+26*np.sin(3*t+.4)
P0=np.stack([X,Y],1);d=np.hypot(*(np.roll(P0,-1,0)-P0).T);cs=np.concatenate([[0],np.cumsum(d)]);L=int(round(cs[-1]))
def res(off):
    s=(np.arange(L)*cs[-1]/L+off)%cs[-1];return np.stack([np.interp(s,cs,np.append(P0[:,k],P0[0,k])) for k in(0,1)],1)
P=res(0);T=np.roll(P,-1,0)-np.roll(P,1,0);an=np.unwrap(np.arctan2(T[:,1],T[:,0]));cur=np.gradient(gaussian_filter1d(np.append(an,an[-1]),6))[:L]
w_=np.convolve(np.abs(np.tile(cur,3)),np.ones(430)/430,'same')[L:2*L]
Q=P[::20];D=np.hypot(Q[:,None,0]-Q[None,:,0],Q[:,None,1]-Q[None,:,1]);n=len(D);ii,jj=np.mgrid[0:n,0:n];D[np.minimum(abs(ii-jj),n-abs(ii-jj))<22]=1e9;q_=np.unravel_index(np.argmin(D),D.shape)
for c_ in q_:w_[np.minimum(abs(np.arange(L)-c_*20),L-abs(np.arange(L)-c_*20))<520]=9 # keep the grid away from the crossing
i=int(np.argmin(w_));P=res(i+40);T=np.roll(P,-1,0)-np.roll(P,1,0);an=np.arctan2(T[:,1],T[:,0])
un=np.unwrap(an);cur=np.gradient(un);print('L',L,'min radius %.0f'%(1/np.abs(cur[5:-5]).max()))
D=np.hypot(P[::20,None,0]-P[None,::20,0],P[::20,None,1]-P[None,::20,1]);n=len(D);ii,jj=np.mgrid[0:n,0:n];sep=np.minimum(abs(ii-jj),n-abs(ii-jj));D[sep<22]=1e9;a=np.unravel_index(np.argmin(D),D.shape);sx=[a[0]*20,a[1]*20];print('crossing at',sx,'gap %.0f'%D.min())
s_=np.arange(L);ph=2*np.pi*(min(sx)-L*.25)/L;H=178+72*np.sin(2*np.pi*s_/L-ph)+17*np.sin(6*np.pi*s_/L+.8)+7*np.sin(10*np.pi*s_/L);print('heights %.0f..%.0f at crossing %.0f / %.0f grade %.2f'%(H.min(),H.max(),H[sx[0]],H[sx[1]],abs(np.gradient(H)).max()))
# banked corners
bank=gaussian_filter1d(np.clip(cur*26,-.13,.13),60,mode='wrap')*-1
def at(s,x):
    s=np.asarray(s,float)%L;i=s.astype(int)%L;j=(i+1)%L;u=s-np.floor(s);c=np.cos(an);sn=np.sin(an);px=P[i,0]*(1-u)+P[j,0]*u;py=P[i,1]*(1-u)+P[j,1]*u
    dx=c[i]*(1-u)+c[j]*u;dy=sn[i]*(1-u)+sn[j]*u;return px-dy*x,py+dx*x,H[i]*(1-u)+H[j]*u,bank[i]*(1-u)+bank[j]*u
hue=[(64,255,190),(70,225,255),(110,130,255),(205,95,255),(255,90,190),(255,170,110),(140,255,150)]
def grad(u):
    u=(u%1)*len(hue);i=int(u);f=u-i;f=f*f*(3-2*f);return np.array(hue[i%len(hue)])*(1-f)+np.array(hue[(i+1)%len(hue)])*f
# ---------- road, painted straight along its length
nR=int(round(L/37.5));cl=L/nR;W=128;R=16*nR;xs=np.linspace(-84,84,W);img=np.zeros((R,W,3),np.float32);S=np.arange(R)*cl/16
G=np.stack([grad(u) for u in S/L*2]);noise_=gaussian_filter(rng.randn(R,W),(9,5),mode='wrap');noise_/=noise_.std();fine=rng.rand(R,W)
wave=.5+.5*np.sin(S[:,None]*2*np.pi/ (L/round(L/300))+xs[None]*.045+1.3*noise_);base=np.array([17,16,50],np.float32)
img[:]=base+G[:,None]*(.10+.17*wave[...,None])+noise_[...,None]*3.5
st=(fine>.9935)&(np.abs(xs)<58);img[st]=np.array([235,240,255]);
ax=np.abs(xs)[None].repeat(R,0);SS=S[:,None].repeat(W,1)
lane=(ax<1.7)&((SS%46)<24);img[lane]=[245,250,255];side=(np.abs(ax-29)<1.0)&((SS%92)<14);img[side]=img[side]*.4+G[:,None].repeat(W,1)[side]*.6
edge=np.clip(1-np.abs(ax-58)/3.2,0,1)[...,None];img=img*(1-edge)+(G[:,None]*.55+255*.45)*edge
glow=np.exp(-np.clip(58-ax,0,99)/9)[...,None]*(ax<58)[...,None];img+=G[:,None]*glow*.42
k=(ax>61.5)&(ax<=69);ch=((SS//9.375).astype(int)&1)==0;img[k&ch]=(G[:,None].repeat(W,1)*.9+20)[k&ch];img[k&~ch]=[248,248,255]
o=ax>69;lat=((SS+xs[None]*1.0)%18<2.4)|((SS-xs[None]*1.0)%18<2.4);img[o]=[22,20,58];img[o&lat]=(G[:,None].repeat(W,1)*.5+15)[o&lat]
# chequered start line, and the Southern Cross further on
sl=(SS<17)&(ax<58);c2=(((xs[None].repeat(R,0)+84)//8.4).astype(int)+(SS//5.7).astype(int))&1;img[sl]=np.where(c2[...,None],[250,250,255],[14,14,34])[sl]
for sx_,x_,r in((300,2,11),(420,-6,10),(352,-32,10),(368,30,9),(388,14,5)):
    dx=xs[None]-x_;dy=SS-sx_;a2=np.arctan2(dy,dx);rr=np.hypot(dx,dy);m=rr<r*(.62+.38*np.cos(7*a2));img[m]=[255,255,255];g=np.exp(-(rr/(r*1.5))**2)[...,None];img+=g*np.array([90,120,170])*.5
f=open(f'{OUT}track/{C}.road','wb')
for k in range(nR):
    t_=np.clip(img[k*16:(k+1)*16],0,255);pal=kmeans(t_.reshape(-1,3),16,8,sample=4096);bay=np.tile(np.array([[0,2],[3,1]],np.float32)/4-.37,(8,64))[...,None]*7
    ix=assign((t_+bay).reshape(-1,3),pal).reshape(16,128);half=cv2.resize(t_,(64,8),interpolation=cv2.INTER_AREA);ih=assign(half.reshape(-1,3),pal).reshape(8,64)
    q=np.zeros(16,'>u2');q[:len(pal)]=rgba16(pal);f.write(q.tobytes())
    for a_ in(ix,ih):a_=a_.astype(np.uint8);f.write((a_[:,0::2]<<4|a_[:,1::2]).tobytes())
f.close()
# ---------- the ground far below: the gulf, the coast and Adelaide's street lights, 4 units a pixel
N0=512;yy,xx=np.mgrid[0:N0,0:N0].astype(np.float32);coast=175+34*np.sin(yy/71)+15*np.sin(yy/23+1)+7*np.sin(yy/11);land=xx>coast
g=np.zeros((N0,N0,3),np.float32);w=gaussian_filter(rng.randn(N0,N0),(1.2,4));w/=w.std();g[:]=[7,12,40];g+=w[...,None]*np.array([1.6,3,7]);sheen=np.exp(-((xx-coast+46)/40)**2);g+=(sheen*(.5+.5*np.clip(w,-1,2)))[...,None]*np.array([10,46,44])
n2=gaussian_filter(rng.randn(N0,N0),20);n2/=n2.std();ld=np.stack([13+3*n2,15+3*n2,38+4*n2],-1);g[land]=ld[land]
lit=np.zeros((N0,N0),np.float32);ang=.13;u=xx*np.cos(ang)+yy*np.sin(ang);v=-xx*np.sin(ang)+yy*np.cos(ang)
dens=np.clip(1.1-np.hypot(xx-330,yy-250)/230+.35*n2,0,1);minor=((u%14<1)&(v%3<1.6))|((v%14<1)&(u%3<1.6));major=(u%56<1.6)|(v%56<1.6);lit+=minor*(rng.rand(N0,N0)<dens*.85)*.62;lit+=major*(rng.rand(N0,N0)<.35+.6*dens)*.95
cbd=(np.abs(u-352)<30)&(np.abs(v-210)<30);lit+=cbd*(rng.rand(N0,N0)<.34)*1.0;lit*=land;park=(np.maximum(np.abs(u-352),np.abs(v-210))>31)&(np.maximum(np.abs(u-352),np.abs(v-210))<43);lit*=np.where(park,.12,1)
esp=np.abs(xx-coast-3)<1;lit+=esp*(rng.rand(N0,N0)<.7)
col=np.stack([255*np.ones_like(lit),188+30*np.sin(xx*.9),92+50*np.cos(yy*1.3)],-1);g+=gaussian_filter(lit,(2.2,2.2))[...,None]*np.array([120,74,26]);g=np.where((lit>.3)[...,None],g*.25+col*np.clip(lit,0,1)[...,None]*.95,g)
f=open(f'{OUT}track/{C}.terr','wb')
for ty in range(16):
    for tx in range(16):
        t_=np.clip(g[ty*32:(ty+1)*32,tx*32:(tx+1)*32],0,255);pal=kmeans(t_.reshape(-1,3),16,8,sample=2048);ix=assign(t_.reshape(-1,3),pal).reshape(32,32).astype(np.uint8);q=np.zeros(16,'>u2');q[:len(pal)]=rgba16(pal);f.write(q.tobytes()+(ix[:,0::2]<<4|ix[:,1::2]).tobytes())
e=rgba16(np.linspace(.9,1.1,16)[:,None]*np.array([[9,13,40]]));f.write(e.tobytes()+bytes([0x88])*512);f.close()
# ---------- sky: aurora australis over the hills
Wd,Hd=1024,96;S2=2;W2,H2=Wd*S2,Hd*S2;y,x=np.mgrid[0:H2,0:W2].astype(np.float32);v=y/H2;sky=(np.array([10,12,44])*(1-v)[...,None]+np.array([24,40,84])*v[...,None]);
mw=np.exp(-((y-(60+46*np.sin(x/W2*2*np.pi+2)))/26)**2);cld=gaussian_filter(rng.randn(H2,W2),(5,11),mode=('nearest','wrap'));cld/=cld.std();sky+=(mw*(.55+.32*cld).clip(0,1.4))[...,None]*np.array([46,40,72])
def ray(sc,seed):r=np.random.RandomState(seed).randn(W2);r=gaussian_filter1d(r,sc,mode='wrap');return r/r.std()
for k,(yb,amp,hh,c1,c2,pw) in enumerate(((150,16,118,(60,255,170),(190,70,235),1.0),(128,22,100,(80,250,210),(235,70,190),.62),(160,9,70,(120,255,140),(70,150,255),.55))):
    th=2*np.pi*x/W2;b=yb+amp*np.sin(th*(2+k)+k*1.7)+amp*.55*np.sin(th*(5+2*k)+k)+3*ray(18,k)[None];h_=hh*(.75+.25*ray(30,k+9)[None]);u=(b-y)/h_;I=np.where(u>0,np.exp(-u*2.5)*(1-np.exp(-u*16)),np.exp(u*22)*.0)
    I=I*(.72+.20*ray(2.2,k+20)[None]+.16*ray(7,k+30)[None]).clip(.12,1.6)*(.52+.48*np.sin(th*(1+k%2)+k*2.1+.8))*pw*1.35;m=np.clip(u*1.5,0,1)[...,None];sky+=gaussian_filter(I,(1.2,.8),mode=('nearest','wrap'))[...,None]*(np.array(c1)*(1-m)+np.array(c2)*m)
for i in range(620):
    sx_,sy_=rng.randint(W2),rng.randint(int(H2*.86));b=rng.rand()**3*210+60;z=1 if b<200 else 2;sky[sy_:sy_+z+1,sx_:sx_+z+1]+=b*np.array([.94,.97,1.05])*(.6 if z==1 else .9)
for sx_,sy_,b in((620,40,3),(604,92,3),(578,60,3),(640,66,3),(612,76,2),(500,96,3),(466,104,3)):sky[sy_-b//2:sy_+b//2+1,sx_-b//2:sx_+b//2+1]=255;sky[sy_,sx_-4:sx_+5]+=90;sky[sy_-4:sy_+5,sx_]+=90
hl=H2-15-7*np.sin(x[0]/W2*2*np.pi*3+1)-5*np.sin(x[0]/W2*2*np.pi*7)-2.5*ray(6,77);gl=np.exp(-((H2-12-y)/16)**2)*(.5+.5*np.sin(x/W2*2*np.pi+.4));sky+=gl[...,None]*np.array([120,66,60])
for i in range(W2):sky[int(hl[i]):,i]=[9,13,36]
for i in range(900):
    sx_=int(rng.randn()*260+700)%W2;yy_=int(hl[sx_]+2+rng.rand()*(H2-hl[sx_]-3));sky[yy_,sx_:sx_+2]=[255,196,110]
sk=cv2.resize(np.clip(sky,0,255).astype(np.float32),(Wd,Hd),interpolation=cv2.INTER_AREA);pal=kmeans(sk.reshape(-1,3),256,14,sample=60000);bay=(np.tile(np.array([[0,2],[3,1]],np.float32)/4-.37,(Hd//2,Wd//2))[...,None])*5;ix=assign((sk+bay).reshape(-1,3),pal).astype(np.uint8)
q=np.zeros(256,'>u2');q[:len(pal)]=rgba16(pal);old=open(f'{OUT}sky/4.ci8','rb').read();open(f'{OUT}sky/5.ci8','wb').write(struct.pack('>2H',Wd,Hd)+old[4:16]+q.tobytes()+ix.tobytes())
Image.fromarray(np.clip(sk,0,255).astype(np.uint8)).save('/tmp/aur_sky.png');Image.fromarray(np.clip(g,0,255).astype(np.uint8)).save('/tmp/aur_gnd.png');Image.fromarray(np.clip(np.rot90(img[:1000]),0,255).astype(np.uint8)).save('/tmp/aur_road.png')
# ---------- sprites
from items import draw
from common import write_bb
A=(-.5,.5,0,1.)
kinds={'starg':[draw(8,(.1,.25,.05),(1.,.76,.2),zoom=1.0)],'starc':[draw(8,(.1,-.3,-.1),(.42,1.,.82),zoom=1.0)],'planetp':[draw(9,(.2,.3,0),(.95,.42,.62),zoom=1.12)],'planetb':[draw(9,(.2,-.5,0),(.32,.62,1.),zoom=1.12)],'moon':[draw(10,(0,.12,-.2),(1,1,1),zoom=.98)]}
for n,v in kinds.items():write_bb(f'{OUT}bb/{n}.bb',v,A,64,2)
fr=[]
for k in range(4): # star gate: a ring of eight little stars turning
    m=Image.new('RGBA',(512,512),(0,0,0,0));c_=((1.,.76,.2),(.42,1.,.82),(1,.5,.8),(.5,.75,1.))
    for j in range(8):
        a_=2*np.pi*(j+k/4*1.0)/8;s1=draw(8,(.1,.2,a_*.5),c_[(j)%4],zoom=1.0,S=128);m.alpha_composite(s1,(int(256+188*np.cos(a_)-64),int(256+188*np.sin(a_)-64)))
    fr.append(m)
write_bb(f'{OUT}bb/s{C}_target.bb',fr,(-26,26,-1,51),64,2,crop=False)
# ---------- the track file
K=list(kinds);sc=[];TP=P[::8];TH=H[::8]
def free(xw,yw,h,rad):
    dd=np.hypot(TP[:,0]-xw,TP[:,1]-yw);return not np.any((dd<rad+92)&(np.abs(TH-h)<110+rad))
for s in range(0,L,46):
    for sd in(-1,1):
        if rng.rand()<.25:continue
        k=rng.choice(5,p=[.36,.36,.10,.12,.06]);big=k>1;x_=sd*(rng.uniform(150,260) if big else rng.uniform(104,150));sz=rng.uniform(70,120) if big else rng.uniform(17,30);xw,yw,h,_=at(s,x_);z=h+(rng.uniform(-30,70) if big else rng.uniform(-6,30))
        if -700<xw<2750 and -700<yw<2750 and free(xw,yw,z,sz*.5):sc.append((float(xw),float(z),float(yw),float(sz),int(k),int(sd<0)))
sc.sort(key=lambda q:q[4]);print(len(sc),'floating things')
f9=L/4979.;lists=[[(542,30),(1511,-30),(2679,30),(3800,30)],[(300,-30),(1167,-25),(1878,32),(2400,-28),(3300,25),(4012,-13),(4623,0)],[],[]]
co=[]
for s0,x0,x1,n in((150,0,34,5),(980,-34,-10,5),(1720,20,-20,5),(2500,-30,30,5),(3560,0,-34,5),(4300,30,0,5)):co+=[(s0+27*i,x0+(x1-x0)*i/(n-1)) for i in range(n)]
lists=[[(s*f9,x) for s,x in q] for q in lists];lists[2]=[(s*f9,x) for s,x in co];lists[3]=[(2863*f9,-26),(3017*f9,0),(3171*f9,26)]
boxes=[(s*f9,x) for s in(820,2150,3420) for x in(-38,0,38)];shows=[(s*f9,0.,2,j) for j,s in enumerate((1330,2060,3680,4450))]+[(s*f9,0.,0,j) for j,s in enumerate(range(3020,3020+45*7,45))]
frames=0;shows=[q for q in shows if q[2]==2];zones=[]
nP=int(round(L/4));ds=L/nP;sp=np.arange(nP)*ds;x0,y0,h0,b0=at(sp,0.);a0=np.interp(sp,np.arange(L+1),np.append(un,un[0]+2*np.pi*round((un[-1]-un[0])/(2*np.pi))))
rv=[];cols=np.array([-84,-76,-26,26,76,84.])
for r in range(nR*2+1):
    X_,Y_,Z,b=at(np.full(6,r*cl/2),cols);Z=Z+b*cols;Z[[0,5]]-=5
    for i in range(6):rv.append(struct.pack('>hhhBB',int(round(X_[i]*8)),int(round(Z[i]*8)),int(round(Y_[i]*8)),235 if i in(0,5) else 255,0))
N=57;org=-768.;step=64.;f=open(f'{OUT}track/{C}.trk','wb')
f.write(struct.pack('>4sfIfIfIIIIIff',b'LKT1',L,nP,ds,nR,cl,1,5,0x101A44FF,0x0B0E30FF,N,step,org));f.write(struct.pack('>12I',*[len(q) for q in lists],0,len(shows),0,len(boxes),len(sc),len(K),0,0));f.write(struct.pack('>ff',24.,.15))
for i in range(nP):f.write(struct.pack('>5f',x0[i],y0[i],(a0[i]+np.pi)%(2*np.pi)-np.pi,h0[i],b0[i]))
for q in lists:
    for o in q:f.write(struct.pack('>2f',*o))
for s,sd,t_,j in shows:f.write(struct.pack('>ffii',s,sd,t_,j))
for o in boxes:f.write(struct.pack('>2f',*o))
for o in sc:f.write(struct.pack('>4fhh',*o))
for k in K:f.write(k.encode().ljust(12,b'\0'))
f.write(b''.join(rv));f.write(struct.pack('>hBB',0,255,0)*(N*N));f.close()
# ---------- minimap and route
K_=4;su=cairo.ImageSurface(cairo.FORMAT_ARGB32,64*K_,64*K_);x=cairo.Context(su);x.set_line_join(cairo.LINE_JOIN_ROUND)
for w_,c_ in((5.6,(0,0,0,1)),(2.3,(1,1,1,1))):
    for i in range(0,L,16):x.line_to((32+(P[i,0]-1024)/2048*70)*K_,(32+(P[i,1]-1024)/2048*70)*K_)
    x.close_path();x.set_line_width(w_*K_);x.set_source_rgba(*c_);x.stroke()
a=np.ndarray((64*K_,64*K_,4),np.uint8,su.get_data()).astype(np.float32);a=cv2.resize(a,(64,64),interpolation=cv2.INTER_AREA);al=a[...,3];lum=np.where(al>1,a[...,0]/np.maximum(al,1),0)
(np.clip(np.round(lum*15),0,15).astype(np.uint8)<<4|np.clip(np.round(al/255*15*np.where(lum<.3,.8,1)),0,15).astype(np.uint8)).tofile(f'{OUT}track/{C}.map')
import re
row='/*R16*/{'+','.join('{%d,%d}'%(round((P[i*L//64][0]-1024)/8),round((P[i*L//64][1]-1024)/8)) for i in range(64))+'}';p='/home/claude/lk64/src/data.c';s=open(p).read();s=re.sub(r'/\*R16\*/\{\{.*?\}\}',lambda m:row,s,count=1,flags=re.S);open(p,'w').write(s)
