import sys; sys.path.insert(0,'/home/claude/lk64/tools')
from common import *
from scipy.spatial import cKDTree
from multiprocessing import Pool
os.makedirs(OUT+'track',exist_ok=True)
NM=.90
#  land amplitude, wavelength, distant hills, causeway(water), scroll
CFG={0:(26,1150,30,0),1:(50,1050,110,0),2:(14,1200,25,0),3:(24,900,0,1),4:(36,1100,80,0),5:(34,760,20,0),6:(10,1000,0,1),7:(12,1200,0,0),8:(28,1000,70,0),
     9:(9,1300,0,0),10:(12,1200,0,0),11:(16,1100,0,0),12:(30,950,0,1),13:(16,1200,40,0),14:(0,1000,0,0),15:(22,900,50,0)}
def smooth(t): t=np.clip(t,0,1);return t*t*(3-2*t)
def build(c):
    cv2.setNumThreads(1)
    d=json.load(open(f'{EX}ground/t{c}.json')); L=d['L']; P=np.array(d['path'],np.float64); assert len(P)==L
    g=np.asarray(Image.open(f'{EX}ground/g{c}.png').convert('RGB')).astype(np.float32)
    A,lam,far,water=CFG[c]; ph=c*1.7
    def wave(x,y):
        k=2*np.pi/lam
        return .5*np.sin(k*x+ph)*np.cos(k*.83*y+ph*2)+.35*np.sin(k*.71*(x+y)+ph*3)+.15*np.cos(k*1.5*(x-.6*y)+ph)
    tree=cKDTree(P[::2,:2]); Pi=np.arange(0,L,2)
    base=wave(P[:,0],P[:,1]).min() if A else 0
    def Hs(x,y): # smooth height
        x=np.asarray(x,np.float64);y=np.asarray(y,np.float64)
        if water:
            dd,ii=tree.query(np.stack([x.ravel(),y.ravel()],1)); s=Pi[ii]
            hr=9+A*(wave(P[s,0],P[s,1])-base); return (hr*(1-smooth((dd-96)/120))).reshape(x.shape)
        h=A*wave(x,y)
        o=np.maximum.reduce([-x-60,x-2108,-y-60,y-2108,np.zeros_like(x)])
        return h*(1-smooth(o/700)*.6)+far*smooth(o/620)
    dirx=np.cos(P[:,2]);diry=np.sin(P[:,2])
    def pos(s,x):
        s=np.mod(s,L);i=np.floor(s).astype(int)%L;j=(i+1)%L;u=s-np.floor(s)
        px=P[i,0]*(1-u)+P[j,0]*u;py=P[i,1]*(1-u)+P[j,1]*u;dx=dirx[i]*(1-u)+dirx[j]*u;dy=diry[i]*(1-u)+diry[j]*u
        return px-dy*x,py+dx*x
    gb=cv2.GaussianBlur(g,(0,0),1.0)
    def samp(img,x,y): return cv2.remap(img,np.asarray(x,np.float32),np.asarray(y,np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    # ---- road strip
    nR=int(round(L/37.5)); cl=L/nR; road=open(f'{OUT}track/{c}.road','wb'); HW=84.0
    prev=np.zeros((0,3))
    for k in range(nR):
        ss=np.linspace(k*cl,(k+1)*cl,16); xs=np.linspace(-HW,HW,128); acc=0
        for o in (-.33,0,.33):
            S,X=np.meshgrid(ss+o*cl/15,xs,indexing='ij'); acc=acc+samp(gb,*pos(S,X))
        t=np.clip(acc/3/NM,0,255); pal=kmeans(t.reshape(-1,3),16,8,sample=4096)
        bay=np.tile(np.array([[0,2],[3,1]],np.float32)/4-.37,(8,64))[...,None]*7
        ix=assign((t+bay).reshape(-1,3),pal).reshape(16,128)
        half=cv2.resize(t,(64,8),interpolation=cv2.INTER_AREA); ih=assign(half.reshape(-1,3),pal).reshape(8,64)
        q=np.zeros(16,'>u2');q[:len(pal)]=rgba16(pal); road.write(q.tobytes())
        for a in(ix,ih): a=a.astype(np.uint8); road.write((a[:,0::2]<<4|a[:,1::2]).tobytes())
    road.close()
    # ---- terrain tiles
    land=np.array([int(d['land'][i:i+2],16) for i in(1,3,5)],np.float32)
    edge=np.concatenate([g[:24].reshape(-1,3),g[-24:].reshape(-1,3)]).mean(0)
    ax=np.linspace(0,128,32); terr=open(f'{OUT}track/{c}.terr','wb'); gt=cv2.GaussianBlur(g,(0,0),2.2)
    for ty in range(16):
        for tx in range(16):
            X,Y=np.meshgrid(tx*128+ax,ty*128+ax); t=samp(gt,X,Y)
            dd,ii=tree.query(np.stack([X.ravel(),Y.ravel()],1),distance_upper_bound=88); m=np.isfinite(dd)
            if m.any() and c!=14:
                s=Pi[ii[m]];rx=X.ravel()[m]-P[s,0];ry=Y.ravel()[m]-P[s,1];sg=np.where(-diry[s]*rx+dirx[s]*ry>=0,1,-1)
                xx,yy=pos(s.astype(float),sg*93.); f=t.reshape(-1,3);f[m]=samp(gt,xx[None],yy[None])[0]
            t=np.clip(t/NM,0,255); pal=kmeans(t.reshape(-1,3),16,6,sample=2048); ix=assign(t.reshape(-1,3),pal).reshape(32,32).astype(np.uint8)
            q=np.zeros(16,'>u2');q[:len(pal)]=rgba16(pal);terr.write(q.tobytes()+(ix[:,0::2]<<4|ix[:,1::2]).tobytes())
    e=np.zeros(16,'>u2');v=np.clip(edge/NM*np.linspace(.97,1.03,16)[:,None],0,255);e[:]=rgba16(v)
    rn=np.random.RandomState(c).randint(0,16,(32,32)).astype(np.float32);rn=cv2.GaussianBlur(rn,(0,0),2,borderType=cv2.BORDER_WRAP) if 0 else rn*0+8
    rn=rn.astype(np.uint8);terr.write(e.tobytes()+(rn[:,0::2]<<4|rn[:,1::2]).tobytes());terr.close()
    # ---- height grid -768..2816 step 64
    N=57;org=-768.;step=64.; gx=org+np.arange(N)*step; X,Y=np.meshgrid(gx,gx); H=Hs(X,Y)
    dd,_=tree.query(np.stack([X.ravel(),Y.ravel()],1)); dd=dd.reshape(N,N); low=0 if c==99 else 4.5*(1-smooth((dd-92)/64)); HG=H-low
    gy_,gx_=np.gradient(H,step); lx,ly=np.cos(.41),np.sin(.41); shade=np.clip(.93-(gx_*lx+gy_*ly)*1.5,.55,1) if not water else np.full_like(H,.97)
    def grid(x,y):
        u=np.clip((x-org)/step,0,N-1.001);v=np.clip((y-org)/step,0,N-1.001);i=int(u);j=int(v);u-=i;v-=j
        return (HG[j,i]*(1-u)+HG[j,i+1]*u)*(1-v)+(HG[j+1,i]*(1-u)+HG[j+1,i+1]*u)*v
    # ---- path samples
    nP=int(round(L/4));ds=L/nP; s=np.arange(nP)*ds; x0,y0=pos(s,0.); hc=Hs(x0,y0)
    a=np.interp(s,np.arange(L+1),np.unwrap(np.append(P[:,2],P[0,2]))); xr,yr=pos(s,60.);xl,yl=pos(s,-60.); sl=(Hs(xr,yr)-Hs(xl,yl))/120
    if water: sl*=0
    # ---- road vertices
    cols=np.array([-84,-76,-26,26,76,84.]); rv=[]
    for r in range(nR*2+1):
        ss=r*cl/2; X,Y=pos(np.full(6,ss),cols); hh=np.interp(ss%L,np.append(s,L),np.append(hc,hc[0]));sk=np.interp(ss%L,np.append(s,L),np.append(sl,sl[0]))
        Z=hh+sk*cols; Z[[0,5]]-=6; q=np.interp(ss%L,np.append(s,L),np.append(np.array([shade[int(np.clip((yy-org)/step,0,N-1))][int(np.clip((xx-org)/step,0,N-1))] for xx,yy in zip(x0,y0)]),.93))
        for i in range(6): rv.append(struct.pack('>hhhBB',int(round(X[i]*8)),int(round(Z[i]*8)),int(round(Y[i]*8)),int(255*min(1,q*(.86 if i in(0,5) else 1))),0))
    # ---- scenery
    kinds=[];sc=[]
    for o in d['scenery']:
        k=o['kind']
        if k=='arch':continue
        if k.startswith('tower'):k='house' if k=='tower2' else 'tower'
        if o['h']<8 or not(-700<o['x']<2750 and -700<o['y']<2750):continue
        if k not in kinds:kinds.append(k)
        sc.append((o['x'],grid(o['x'],o['y']),o['y'],o['h'],kinds.index(k),1 if o['turn']<0 else 0))
    sc.sort(key=lambda q:q[4])
    # fog/haze from the painted horizon
    raw=open(f'{OUT}sky/{d["horizon"]}.ci8','rb').read();pal=np.frombuffer(raw[16:528],'>u2').astype(int);px=np.frombuffer(raw[528:],np.uint8).reshape(96,1024)
    rgb=np.stack([(pal>>11&31),(pal>>6&31),(pal>>1&31)],1)*255/31; hz=rgb[px[78:90]].mean((0,1)); fog=np.clip(hz*.72+edge*.28,0,255).astype(int)
    if c==14: fog=np.array([28,74,66])
    top=rgb[px[0:2]].mean((0,1)).astype(int)
    typ={'frame':0,'side':1,'target':2,'jet':3,'tram':4,'wheel':5}
    f=open(f'{OUT}track/{c}.trk','wb')
    lists=[d['ramps'],d['pads'],d['coins'],d['hoops']]
    f.write(struct.pack('>4sfIfIfIIIIIff',b'LKT1',L,nP,ds,nR,cl,int(d['night']),d['horizon'],fog[0]<<24|fog[1]<<16|fog[2]<<8|255,top[0]<<24|top[1]<<16|top[2]<<8|255,N,step,org))
    f.write(struct.pack('>12I',*[len(q) for q in lists],len(d['spans']) if c!=14 else 0,len(d['shows']),len(d['zones']),len(d['boxes']),len(sc),len(kinds),water,0))
    f.write(struct.pack('>ff',float(d['laneW']),d['skyoff']/2048.))
    for i in range(nP): f.write(struct.pack('>5f',x0[i],y0[i],(a[i]+np.pi)%(2*np.pi)-np.pi,hc[i],sl[i]))
    for q in lists:
        for o in q:f.write(struct.pack('>2f',o['s'],o['x']))
    if c!=14:
        for o in d['spans']:f.write(struct.pack('>2f',o['s'],o['j']))
    for o in d['shows']:f.write(struct.pack('>ffii',o['s'],o['side'],typ[o['type']],o['j']))
    for o in d['zones']:f.write(struct.pack('>2f',o['s'],o['r']))
    for o in d['boxes']:f.write(struct.pack('>2f',o['s'],o['x']))
    for o in sc:f.write(struct.pack('>4fhh',*o))
    for k in kinds:f.write(k.encode().ljust(12,b'\0'))
    f.write(b''.join(rv))
    for j in range(N):
        for i in range(N):f.write(struct.pack('>hBB',int(round(HG[j,i]*8)),int(shade[j,i]*255),0))
    f.close(); mx=np.abs(np.diff(hc)).max()/ds
    return f'{c} {d["name"]} L={L} road={nR} scen={len(sc)} kinds={len(kinds)} boxes={len(d["boxes"])} h={hc.min():.0f}..{hc.max():.0f} grade={mx:.2f}'
def noise():
    r=np.random.RandomState(5); bay=[]
    def wrapblur(a,sx,sy): return cv2.GaussianBlur(np.tile(a,(3,3)).astype(np.float32),(0,0),sigmaX=sx,sigmaY=sy)[32:64,32:64]
    a=wrapblur(r.rand(32,32),.6,.6); b=wrapblur(r.rand(32,32),2.2,2.2); gr=a*.7/a.std()*.5+b/b.std()*.6
    a2=r.rand(32,32); as_=wrapblur(a2,.45,.9); as_=as_/as_.std()
    with open(OUT+'track/noise.bin','wb') as f:
        q=np.zeros(16,'>u2');v=np.linspace(NM-.17,1.0,16)*255;f.write(rgba16(np.stack([v]*3,1)).tobytes())
        for n in(gr,as_):
            n=(n-n.mean())/n.std();ix=np.clip(np.round(8+n*3.3),0,15).astype(np.uint8);f.write((ix[:,0::2]<<4|ix[:,1::2]).tobytes())
if __name__=='__main__':
    noise()
    with Pool(2) as p:
        for r in p.imap(build,range(16)):print(r,flush=True)
