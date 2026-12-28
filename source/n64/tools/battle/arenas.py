"""Builds the four battle arenas: ground heights, textures, walls, ramps, scenery, crates and mini-maps.
World units are the same as the race tracks. The play area is 0..1024 each way, x to the east, y to the south."""
import sys,os,struct;sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))));sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,cv2
from scipy.ndimage import zoom
import mats
from mats import hx,quant16,pack,rgba16
FS=mats.FS;SC=2;O=-256.;E=1280.;N=int((E-O)*SC);NT=24;TS=64;NG=NT*4+1
g_=(np.arange(N,dtype=np.float32)+.5)/SC+O;X,Y=np.meshgrid(g_,g_)
def gf(a,s):return cv2.GaussianBlur(a,(0,0),s*SC)
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def box(x0,y0,x1,y1,r=0):
    qx=abs(X-(x0+x1)/2)-(x1-x0)/2+r;qy=abs(Y-(y0+y1)/2)-(y1-y0)/2+r
    return np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r
def circ(cx,cy,r,ry=None):
    if ry is None:return np.hypot(X-cx,Y-cy)-r
    return (np.hypot((X-cx)/r,(Y-cy)/ry)-1)*min(r,ry)
def m(d,s=.8):return np.clip(.5-d/s,0,1)
def noise(seed,scale,oct=3):
    r=np.random.default_rng(seed);o=np.zeros((N,N),np.float32);a=1.;t=0
    for k in range(oct):
        n=max(4,int((E-O)/scale)+4);q=cv2.resize(r.random((n,n)).astype(np.float32),(N,N),interpolation=cv2.INTER_CUBIC);o+=a*q;t+=a;a*=.5;scale/=2.1
    return o/t-.5
def mix(C,col,w):
    if isinstance(col,str):col=hx(col)
    w=w[...,None].astype(np.float32);C*=1-w;C+=np.asarray(col,np.float32)*w
class Arena:
    def __init__(s,id,name):s.id=id;s.name=name;s.shapes=[];s.walls=[];s.scen=[];s.crates=[];s.mesh=[];s.water=-999.;s.wq=[];s.indoor=0;s.surf=np.zeros((128,128),np.uint8);s.rr=20;s.b=(0,0,1024,1024);s.C=np.zeros((N,N,3),np.float32);s.H=np.zeros((N,N),np.float32);s.amb=.56;s.skyoff=0.
    def shape(s,x0,y0,x1,y1,top,mt,ms,bot=None,tb=None,axis=0,zu=None,tint=0xffffff,fit=1):
        """a block, or a wedge when tb is given: top height runs from `top` to `tb` along axis 1 (x) or 2 (y)"""
        s.shapes.append(dict(x0=x0,y0=y0,x1=x1,y1=y1,ta=top,tb=top if tb is None else tb,axis=axis,mt=mats.N[mt],ms=mats.N[ms],zb=-60. if bot is None else bot,zu=-999. if zu is None else zu,tint=tint,fit=fit))
    def at(s,x,y):return float(s.H[int(np.clip((y-O)*SC,0,N-1)),int(np.clip((x-O)*SC,0,N-1))])
    def top_at(s,x,y):
        h=s.at(x,y)
        for q in s.shapes:
            if q['x0']<=x<=q['x1'] and q['y0']<=y<=q['y1']:
                t=q['ta'] if q['axis']==0 else q['ta']+(q['tb']-q['ta'])*((x-q['x0'])/(q['x1']-q['x0']) if q['axis']==1 else (y-q['y0'])/(q['y1']-q['y0']));h=max(h,t)
        return h
    def tree(s,kind,x,y,h,rad=0,z=None,shadow=1,flip=0):s.scen.append((kind,x,y,h,rad,z,shadow,flip))
    def setsurf(s,mask,v):  # mask at full resolution
        a=cv2.resize(mask[int(-O*SC):int((1024-O)*SC),int(-O*SC):int((1024-O)*SC)].astype(np.float32),(128,128),interpolation=cv2.INTER_AREA)>.5;s.surf[a]=v
    def perimeter(s,face,top,h=24,seg=64):
        x0,y0,x1,y1=s.b;r=s.rr;pts=[]
        def line(ax,ay,bx,by):
            n=max(1,int(round(np.hypot(bx-ax,by-ay)/seg)))
            for i in range(n):pts.append((ax+(bx-ax)*i/n,ay+(by-ay)*i/n))
        def arc(cx,cy,a0,n):
            for i in range(n):a=a0+np.pi/2*i/n;pts.append((cx+r*np.cos(a),cy+r*np.sin(a)))
        k=max(2,int(r/18));line(x0+r,y0,x1-r,y0);arc(x1-r,y0+r,-np.pi/2,k);line(x1,y0+r,x1,y1-r);arc(x1-r,y1-r,0,k);line(x1-r,y1,x0+r,y1);arc(x0+r,y1-r,np.pi/2,k);line(x0,y1-r,x0,y0+r);arc(x0+r,y0+r,np.pi,k)
        # coping follows the ground and never steps by much between neighbours
        g=[max(s.at(*p),s.at(p[0]*.985+512*.015,p[1]*.985+512*.015)) for p in pts];n=len(pts);t=[max(g[(i+d)%n] for d in(-1,0,1))+h for i in range(n)]
        for _ in range(3):t=[max(t[i],(t[i-1]+t[(i+1)%n])/2-6) for i in range(n)]
        for i in range(n):
            j=(i+1)%n;a,b=pts[i],pts[j];lo=min(s.at((a[0]+(b[0]-a[0])*k/8)*.992+512*.008,(a[1]+(b[1]-a[1])*k/8)*.992+512*.008) for k in range(9))-8;s.walls.append((a[0],a[1],b[0],b[1],min(s.at(*a)-8,lo),min(s.at(*b)-8,lo),t[i],t[j],mats.N[face],mats.N[top]))
    def quad(s,p,col):  # four corners in order; a triangle repeats its last corner
        n=np.cross(np.subtract(p[1],p[0]),np.subtract(p[2],p[0]));n=n/(np.linalg.norm(n)+1e-9);L=np.array([-.45,-.40,.80]);k=.62+.42*max(0,abs(float(n@L)))
        c=np.clip(hx(col)*k,0,255).astype(int)
        for q in p:s.mesh.append((q[0],q[2],q[1],*c))
    def tri(s,p,col):s.quad((*p,p[2]),col)
    def finish(s):
        # ---- height grid. Flat tiles become two triangles, gentle ones eight, curved ones thirty-two
        gx=O+np.arange(NG)*16.;ii=np.clip(((gx-O)*SC).astype(int),0,N-1);Hs=cv2.blur(s.H,(3,3));Hg=Hs[np.ix_(ii,ii)].astype(np.float64);L=np.zeros((NT,NT),np.uint8)
        def bil(c,n):
            t=np.linspace(0,1,n);a=c[0,0]*(1-t)+c[0,-1]*t;b=c[-1,0]*(1-t)+c[-1,-1]*t;return a[None]*(1-t[:,None])+b[None]*t[:,None]
        for ty in range(NT):
            for tx in range(NT):
                c=Hg[ty*4:ty*4+5,tx*4:tx*4+5];e0=abs(c-bil(c,5)).max();c2=np.zeros((5,5))
                for j in(0,2):
                    for i in(0,2):c2[j:j+3,i:i+3]=bil(c[j:j+3:2,i:i+3:2],3)
                tw=abs(c[0,0]+c[-1,-1]-c[0,-1]-c[-1,0]);L[ty,tx]=0 if e0<.35 and tw<.8 else 1 if abs(c-c2).max()<.45 else 2
        for ty in range(NT):
            for tx in range(NT):
                if L[ty,tx]==1:
                    a=Hg[ty*4:ty*4+5,tx*4:tx*4+5]
                    for q in(a[0],a[4],a[:,0],a[:,4]):q[1]=(q[0]+q[2])/2;q[3]=(q[2]+q[4])/2
        for ty in range(NT):
            for tx in range(NT):
                if L[ty,tx]==0:
                    a=Hg[ty*4:ty*4+5,tx*4:tx*4+5];a[:]=bil(a.copy(),5)
        # ---- lighting is baked from the finished shape of the ground plus every block on it
        G=cv2.resize(Hg.astype(np.float32),(NG*32,NG*32),interpolation=cv2.INTER_LINEAR)[16:16+N,16:16+N];T=G.copy();ins=np.zeros((N,N),bool)
        for q in s.shapes:
            a=[int((v-O)*SC) for v in(q['x0'],q['x1'],q['y0'],q['y1'])];sl=(slice(a[2],a[3]),slice(a[0],a[1]));u=(X[sl]-q['x0'])/(q['x1']-q['x0']) if q['axis']==1 else (Y[sl]-q['y0'])/(q['y1']-q['y0']);t=q['ta']+(q['tb']-q['ta'])*(u if q['axis'] else 0);ins[sl]|=t>T[sl];T[sl]=np.maximum(T[sl],t)
        x0,y0,x1,y1=s.b;out=box(x0,y0,x1,y1,s.rr)
        for w in s.walls:pass
        W=m(out-14)*(1-m(out));T=np.where(W>.5,np.maximum(T,G+22),T);C=s.C
        gy,gx_=np.gradient(gf(G,1.),1/SC);n=1/np.sqrt(1+gx_*gx_+gy*gy);Lv=(-.42,-.40,.81);d=(-gx_*Lv[0]-gy*Lv[1]+Lv[2])*n;C*=(s.amb+(1-s.amb)*np.clip(d/.81,0,1.5))[...,None]
        sh=np.zeros((N,N),np.float32);Tl=cv2.resize(T,(N//2,N//2),interpolation=cv2.INTER_AREA);Gl=cv2.resize(G,(N//2,N//2),interpolation=cv2.INTER_AREA);sl=np.zeros_like(Gl)
        for k in range(1,56):
            dx,dy=int(round(k*.72)),int(round(k*.69));q=np.roll(np.roll(Tl,dx,1),dy,0)-Gl-k*1.1;sl=np.maximum(sl,q)
        sh=cv2.resize(sl,(N,N),interpolation=cv2.INTER_LINEAR);C*=(1-(.34 if not s.indoor else .12)*np.clip(gf(np.clip(sh/2.2,0,1),.9),0,1))[...,None]
        ao=np.clip((gf(T,7)-G)/16,0,1);C*=(1-.42*ao)[...,None]
        tt=mats.M[s.walls[0][9]];st=cv2.resize(np.tile(tt,(6,6,1)),(6*32*SC,6*32*SC),interpolation=cv2.INTER_CUBIC);reps=N//st.shape[0]+1;mix(C,np.tile(st,(reps,reps,1))[:N,:N],W*.92)
        for kind,x,y,h,rad,z,shd,fl in s.scen:  # soft shade under trees and umbrellas
            if not shd:continue
            r=h*(.32 if kind in('pine','palm') else .42)*.8;k=np.clip(1-np.hypot((X-x-h*.10)/r,(Y-y-h*.09)/(r*.8)),0,1);C*=(1-.42*ss(0,.55,k))[...,None]
        C+=(noise(90+s.id,2.2,1)*15)[...,None];C=np.clip(C,0,255);s.lit=C
        # ---- tiles: one texel per world unit inside the walls, a quarter of that beyond them, each with its own 16 colours
        hi=cv2.resize(C,(NT*TS,NT*TS),interpolation=cv2.INTER_AREA);bl=cv2.GaussianBlur(hi,(0,0),.8);hi=np.clip(hi+(hi-bl)*.55,0,255);lo=cv2.resize(C,(NT*32,NT*32),interpolation=cv2.INTER_AREA);far_=cv2.resize(C,(NT*16,NT*16),interpolation=cv2.INTER_AREA);til=b''
        for ty in range(4,20):
            for tx in range(4,20):
                t2=lo[ty*32:ty*32+32,tx*32:tx*32+32];t=hi[ty*64:ty*64+64,tx*64:tx*64+64];q,ix,c=quant16(t,8.);b=(np.tile(mats.BAY,(8,8))[...,None]*8);p=(t2+b).reshape(-1,3);i2=np.argmin((c*c).sum(1)-2*p@c.T,1).reshape(32,32).astype(np.uint8);til+=q.tobytes()+pack(ix)+pack(i2)
        for ty in range(12):
            for tx in range(12):
                if 2<=tx<10 and 2<=ty<10:continue
                q,ix,c=quant16(far_[ty*32:ty*32+32,tx*32:tx*32+32],8.,7);til+=q.tobytes()+pack(ix)
        open(f'{FS}/arena/{s.id}.til','wb').write(til)
        # ---- mini-map
        mp=C.copy()
        for q in s.shapes:
            a=[int((v-O)*SC) for v in(q['x0'],q['x1'],q['y0'],q['y1'])];mt=mats.M[q['mt']].mean((0,1))*np.array([(q['tint']>>16&255),(q['tint']>>8&255),q['tint']&255])/255;mp[a[2]:a[3],a[0]:a[1]]=np.clip(mt*1.02,0,255)
        mp[(out>0)&(out<14)]=mats.M[s.walls[0][9]].mean((0,1));mp[out>=14]*=.45;a0,a1=int((-32-O)*SC),int((1056-O)*SC);mm=cv2.resize(mp[a0:a1,a0:a1],(64,64),interpolation=cv2.INTER_AREA);s.map=mm
        pc=cv2.resize(mp[a0:a1,a0:a1],(256,256),interpolation=cv2.INTER_AREA);pc=cv2.resize(mp[a0:a1,a0:a1],(760,760),interpolation=cv2.INTER_AREA);cv2.imwrite(f'/tmp/arena{s.id}.png',pc[...,::-1].astype(np.uint8))
        def ci(a):
            cv2.setRNGSeed(2);p=a.reshape(-1,3).astype(np.float32);_,_,c=cv2.kmeans(p,250,None,(3,12,.4),1,cv2.KMEANS_PP_CENTERS);ix=np.concatenate([np.argmin((c*c).sum(1)-2*p[i:i+4096]@c.T,1) for i in range(0,len(p),4096)]).astype(np.uint8);q=np.zeros(256,'>u2');q[:250]=rgba16(c);return q,ix
        q,ix=ci(mm);mapb=q.tobytes()+ix.tobytes()
        # ---- sky colours
        raw=open(f'{FS}/sky/{s.horizon}.ci8','rb').read();pl=np.frombuffer(raw[16:528],'>u2').astype(int);px=np.frombuffer(raw[528:],np.uint8).reshape(96,1024);rgb=np.stack([(pl>>11&31),(pl>>6&31),(pl>>1&31)],1)*255/31;edge=C[out>200].mean(0);hz=rgb[px[80:92]].mean((0,1))
        fog=np.array(s.fog) if hasattr(s,'fog') else np.clip(hz*.7+edge*.3,0,255);top=np.array(s.top) if hasattr(s,'top') else rgb[px[0:2]].mean((0,1))
        far=[C[(X<O+40)].mean(0),C[(X>E-40)].mean(0),C[(Y<O+40)].mean(0),C[(Y>E-40)].mean(0)]
        P=lambda c:int(c[0])<<24|int(c[1])<<16|int(c[2])<<8|255
        kinds=[];sc=[]
        for kind,x,y,h,rad,z,shd,fl in s.scen:
            if kind not in kinds:kinds.append(kind)
            sc.append((x,(s.top_at(x,y) if z is None else z)-.5,y,h,kinds.index(kind),fl,rad))
        sc.sort(key=lambda q:q[4])
        hd=struct.pack('>4s4IfI5f4I',b'LKA1',s.horizon,s.indoor,P(fog),P(top),s.skyoff,0,s.water,*s.b,*[P(c) for c in far])[:]+struct.pack('>f',s.rr)+struct.pack('>8I',len(s.shapes),len(s.walls),len(s.mesh),len(sc),len(kinds),len(s.crates),len(s.wq),0);F=b''
        def sec(b):
            nonlocal F;F+=b;F+=b'\0'*((-len(F))%16)
        sec(hd);sec(np.round(Hg*8).astype('>i2').tobytes());sec(L.tobytes());sec(s.surf.tobytes())
        sec(b''.join(struct.pack('>8f4BI',q['x0'],q['y0'],q['x1'],q['y1'],q['zb'],q['zu'],q['ta'],q['tb'],q['axis'],q['mt'],q['ms'],q['fit'],q['tint']<<8|255) for q in s.shapes))
        sec(b''.join(struct.pack('>8f4B',*w[:8],w[8],w[9],0,0) for w in s.walls));sec(b''.join(struct.pack('>3h4Bh',int(round(v[0]*8)),int(round(v[1]*8)),int(round(v[2]*8)),v[3],v[4],v[5],255,0) for v in s.mesh))
        sec(b''.join(struct.pack('>4fhhf',*v[:4],v[4],v[5],v[6]) for v in sc));sec(b''.join(k.encode().ljust(12,b'\0') for k in kinds))
        sec(b''.join(struct.pack('>3f',x,y,s.top_at(x,y)) for x,y in s.crates));sec(b''.join(struct.pack('>3f',*v) for v in s.spawn));sec(b''.join(struct.pack('>4h',*v) for v in s.wq));sec(mapb)
        open(f'{FS}/arena/{s.id}.arn','wb').write(F)
        print(s.id,s.name,'levels',np.bincount(L.ravel(),minlength=3),'inner',np.bincount(L[4:20,4:20].ravel(),minlength=3),'shapes',len(s.shapes),'walls',len(s.walls),'mesh',len(s.mesh)//4,'scen',len(sc),'H %.0f..%.0f'%(Hg.min(),Hg.max()),'arn',len(F),'til',len(til),flush=True)
def spawns(l):return [(x,y,np.arctan2(512-y,512-x)) for x,y in l]
# ================================================================ 1  Henley Square
def henley():
    s=Arena(0,'Henley Square');C=s.C;n1,n2,n3=noise(1,60),noise(2,12),noise(3,300);s.horizon=0;s.skyoff=.30
    shore=118+26*np.sin(Y/96)+12*np.sin(Y/41+1)
    H=-20-9*ss(330,shore+20,X)-9*ss(shore+30,-60,X)+n1*2.4
    for cx,cy,rx,ry,h in((236,220,74,62,27),(236,812,74,62,27),(232,412,46,40,13),(232,616,46,40,13)):
        d=np.hypot((X-cx)/rx,(Y-cy)/ry);H+=h*np.clip(1-d*d,0,1)**1.4
    C[:]=hx('ecd29b');C+=(n1*24+n2*22+3*np.sin(X/3.1+n1*20+np.sin(Y/29)*3))[...,None]
    for cx,cy,rx,ry,h in((236,220,74,62,27),(236,812,74,62,27)):mix(C,'f6e2b2',np.clip(1-np.hypot((X-cx)/rx,(Y-cy)/ry)**2,0,1)*.55)
    r=np.random.default_rng(4)
    for k in range(420):  # shells, pebbles and tufts
        x,y=r.uniform(130,340),r.uniform(0,1024);q=r.uniform(.5,1.3);a=[int((v-O)*SC) for v in(x,y)];cv2.circle(C,tuple(a),int(q*2),[float(v) for v in hx(['fff6e2','c9a06a','f2b8a0','b98f58'][k%4])],-1,cv2.LINE_AA)
    for yy in(170,470,700):  # tyre tracks in the sand
        for dx in(-6,6):mix(C,'d0ad72',m(abs(Y-yy-dx-22*np.sin(X/55+yy))-1.7)*ss(130,160,X)*.55)
    mix(C,'c6a268',ss(52,6,X-shore)*.85);sea=m(X-shore,3);deep=ss(0,-330,X-shore)[...,None];sc=hx('66d6d2')*(1-deep)+hx('1a74a6')*deep+(np.sin((X-shore)/9+n1*9)*7+n2*10)[...,None];mix(C,sc,sea*.94)
    for o,a in((0,1.),(-22,.75),(-60,.5),(-104,.35)):mix(C,'ffffff',np.exp(-((X-shore-o+n1*16)/3.0)**2)*a*np.clip(.68+n2*2,0,1))
    # the square: patterned paving, bands that echo the waves, a compass by the jetty
    sq=m(400-X);H=np.where(X>404,0,H);pv=hx('dccfbc')+((np.floor(X/16)+np.floor(Y/16))%2*9)[...,None]+(n1*12+n2*8)[...,None];jn=np.minimum(X%16,Y%16)<.7;pv=pv-(jn*22)[...,None];band=(np.sin((X+Y*.35+n3*220)/17)>.55)[...,None];pv=pv+band*np.array([-34,-22,-4]);mix(C,pv,sq)
    d=circ(520,512,58);mix(C,'2f9fb4',m(d));mix(C,'f8f2e2',m(abs(d)-2)+m(abs(d+10)-1));a=np.arctan2(Y-512,X-520);rr=np.hypot(X-520,Y-512);st=rr<(16+28*abs(np.cos(a*4))**6);mix(C,'fff4d6',st*1.);st=rr<(10+30*abs(np.cos(a*2))**14);mix(C,'f05a3a',st*1.)
    # lawn: a low rise
    d=box(608,304,896,720,50);H+=13*ss(4,-44,d);gr=hx('74b44c')+(((X//32)%2)*13-6)[...,None]+(n1*28+n2*36)[...,None];mix(C,gr,m(d));mix(C,'f6f0e2',m(abs(d)-3.4));mix(C,'c9bda6',m(abs(d-4.4)-.6))
    for cx,cy in((680,512),(824,512)):mix(C,'ffe27a',m(abs(circ(cx,cy,30))-1.6)*.0)
    # road and footpath behind the square
    rd=ss(1086,1092,X);mix(C,(hx('8d8e95')+(n2*18)[...,None]),rd*ss(1168,1162,X));mix(C,'fff6e0',(m(abs(X-1127)-1.6)*((Y%44)<24)).astype(np.float32));gg=hx('7fb457')+(n1*30+n2*34)[...,None];mix(C,gg,ss(1172,1178,X))
    s.H=H.astype(np.float32);s.water=-26.5;s.wq=[(x,y,128,0) for x in range(-256,192,128) for y in range(-256,1280,128)]
    s.setsurf((X<shore+4)&(X<400),2);s.setsurf((X>=shore+4)&(X<340),1)
    for y in range(0,1024,256):
        for k in range(3):s.shape(344+k*20,y,364+k*20+(2 if k<2 else 0),y+256,-15+k*5,'step','stepside',bot=-32)
    s.shape(404-.0,0,408,256,0,'step','stepside',bot=-26)
    s.shapes.pop()
    for y in(120,320,704,904):s.shape(288,y-46,410,y+46,-21,'ramp','rampside',bot=-32,tb=.6,axis=1)
    s.shape(160,476,410,548,.4,'deck','deckside',bot=-40);s.shape(88,476,160,548,15,'chevron','deckside',bot=-40,tb=.4,axis=1)
    s.shape(640,144,864,208,22,'stage','stageside',bot=-4);s.shape(704,208,800,272,22,'ramp','rampside',bot=-4,tb=0,axis=2)
    s.shape(916,136,984,204,38,'deck','wfence',bot=-4)      # lifeguard deck: needs the shoe, or a run across the stage
    for q in((504,152,532,280),(504,744,532,872),(568,820,696,848),(808,820,936,848),(956,424,984,600)):s.shape(*q,20,'planter','planterside',bot=-4)
    s.perimeter('wsand','pteal')
    for x,y,h in((1070,60,210),(1064,300,190),(1072,560,215),(1064,800,195),(1072,1010,210),(1068,-140,200),(1070,1180,200)):s.tree('pine',x,y,h)
    for x,y in((1236,120),(1236,560),(1236,980)):s.tree('hut',x,y,130,shadow=0)
    for x,y in((1240,340),(1240,780)):s.tree('villa',x,y,170,shadow=0)
    for x,y in((470,-40),(640,-50),(820,-40),(980,-50),(470,1064),(640,1074),(820,1064),(980,1074)):s.tree('palm',x,y,150+(x%7)*4)
    for x,y in((470,60),(470,964),(930,300),(930,760)):s.tree('palm',x,y,138,6)
    for x,y in((180,330),(296,418),(180,700),(296,606),(150,150),(150,880)):s.tree('shade',x,y,52,5)
    for x,y in((752,420),(752,604)):s.tree('shade',x,y,56,5)
    for x,y in((586,250),(586,774)):s.tree('lamp',x,y,60,6)
    for x,y in((900,52),(900,972)):s.tree('stall',x,y,64,22)
    s.tree('kite',236,150,54,z=66,shadow=0);s.tree('kite',250,900,50,z=74,shadow=0,flip=1);s.tree('boat',-190,250,86,z=-28,shadow=0);s.tree('boat',-200,900,70,z=-28,shadow=0,flip=1)
    s.crates=[(236,220),(236,812),(560,390),(560,634),(752,512),(752,176),(870,900),(300,512),(950,170),(590,930),(180,560),(948,660)];s.spawn=spawns([(590,110),(925,360),(770,900),(280,360)]);return s
# ================================================================ 2  City Skate
def skate():
    s=Arena(1,'City Skate');C=s.C;H=s.H;n1,n2=noise(11,70),noise(12,10);s.horizon=1;s.skyoff=.1;s.amb=.46
    C[:]=hx('7fb055');C+=(n1*40+n2*34)[...,None];ins=m(box(-14,-14,1038,1038,20));con=hx('c9c7c2')+(n1*15+n2*14)[...,None];jn=np.minimum(X%64,Y%64);con=con-(m(jn-.8)*26)[...,None]+(m(abs(jn-1.8)-.4)*9)[...,None];mix(C,con,ins)
    for k,(x0,y0,x1,y1,c) in enumerate(((560,470,760,560,'f4b740'),(120,440,250,520,'3fb7b0'),(720,860,940,990,'e58aa6'))):  # painted graphics
        d=circ((x0+x1)/2,(y0+y1)/2,(x1-x0)/2,(y1-y0)/2);mix(C,c,m(d)*.55);mix(C,'fffaf0',m(abs(d)-2)*.9);mix(C,'fffaf0',m(abs(d+14)-1.2)*.7)
    # tiled plaza
    pal=np.array([hx(c) for c in('ef6a4c','f4b740','3fb7b0','f3ead6','e58aa6','5a7fc4')]);tx=np.floor((X+Y*.5)/40).astype(int);ty=np.floor((Y-X*.28)/40).astype(int);q=pal[(tx*7+ty*13+(tx*ty)%5)%6].astype(np.float32);fx,fy=((X+Y*.5)/40)%1,((Y-X*.28)/40)%1;q=q*(1-.16*(np.minimum(np.minimum(fx,1-fx),np.minimum(fy,1-fy))<.03))[...,None]+(n2*14)[...,None];pz=box(384,84,944,432,28);mix(C,q,m(pz)*.90);mix(C,'faf6ec',m(abs(pz)-3.4))
    # the big bowl: a deep end, a shallow end and the run between them, plus a small bowl on its own
    def bowl(cx,cy,r,d):k=np.hypot(X-cx,Y-cy)/r;return -d*(1-ss(.46,1.,k))
    b=np.minimum(bowl(320,704,192,70),bowl(608,784,164,42));t=np.clip((X-320)/288,0,1);ch=-42*(1-ss(.35,1,abs(Y-(704+80*t))/116))*ss(300,360,X)*ss(650,590,X);b=np.minimum(b,ch);b3=bowl(208,240,122,34);H+=b+b3
    bc=hx('b6dcec')+(n1*14+n2*9)[...,None]+b[...,None]*np.array([1.25,.80,.36]);mix(C,bc,np.clip(-b/3,0,1));b3c=hx('a6dcc6')+(n2*10)[...,None]+b3[...,None]*np.array([1.5,.9,.9]);mix(C,b3c,np.clip(-b3/3,0,1))
    for bb in(b,b3):
        mix(C,'f05a3a',np.clip(np.exp(-((bb+1.5)/1.1)**2)*(bb<-.15)*1.5,0,1));mix(C,'fff8ec',np.exp(-((bb+3.9)/.7)**2)*.9*(bb<-.2))
        for lv in(-14,-28,-42,-56):mix(C,'eefaff',np.exp(-((bb-lv)/.8)**2)*.45)
    d=np.hypot(X-320,Y-704);a=np.arctan2(Y-704,X-320);mix(C,'fff4d8',m(abs(d-34)-1.6)*.8);st=d<(12+20*abs(np.cos(a*2.5))**5);mix(C,'ffd34e',st*.95)
    # the cradle: the deep end's far wall curls up into a wave
    ang=abs(((a-np.pi*.92+np.pi)%(2*np.pi))-np.pi);w=ss(1.10,.60,ang);rim=np.exp(-((d-222)/30)**2);cr=54*w*rim;H+=cr;mix(C,(hx('86c9e2')+(cr[...,None]-20)*np.array([1.3,1.0,.5])),np.clip(cr/9,0,1));mix(C,'f05a3a',ss(41,45,cr));mix(C,'fffaf0',np.exp(-((cr-30)/1.3)**2)*.6*w)
    # pyramid on the plaza
    dd=np.maximum(abs(X-688),abs(Y-240));p=44*np.clip((112-dd)/80,0,1);H[:]=np.maximum(H,np.where(dd<112,p,H));w=m(dd-112);mix(C,hx('dedad2')+(n1*10+n2*10)[...,None],w);rg=np.minimum(abs(abs(X-688)-abs(Y-240)),99);mix(C,'b8b3a9',m(rg-1.)*w*(dd>32));mix(C,'ffd34e',m(dd-32));mix(C,'f45c3c',m(abs(dd-32)-2.4)+m(abs(dd-112)-2.));st=np.hypot(X-688,Y-240)<(9+15*abs(np.cos(np.arctan2(Y-240,X-688)*2.5))**4);mix(C,'fffaf0',st*1.)
    # quarter pipes along the north and east walls
    qp=np.zeros((N,N),np.float32)
    for d,al in((Y,X),(1024-X,Y)):
        q=np.clip(1-np.maximum(d,0)/80,0,1);q=1-np.sqrt(np.clip(1-q*q,0,1));lim=ss(300,340,al)*ss(950,1000,al) if d is Y else ss(60,110,al)*ss(960,910,al)
        if d is Y:lim=ss(290,340,X)
        qp=np.maximum(qp,54*q*lim);w=np.clip(lim*3-.4,0,1)*(d<78)*ins;mix(C,hx('abd4e6')+(n1*12+n2*9)[...,None],w*.95);mix(C,'f05a3a',np.exp(-((d-78)/1.7)**2)*np.clip(lim*3-.4,0,1)*ins);[mix(C,'eefaff',np.exp(-((d-l)/1.)**2)*.6*np.clip(lim*3-.4,0,1)*ins) for l in(18,34,52)]
    H+=qp;H[:]=np.where(box(0,0,1024,1024)>0,np.maximum(0,H*0),H);H[:]=np.where((Y<0)&(X>300)&(X<1040),50*ss(290,340,X),H);H[:]=np.where((X>1024)&(Y>-10)&(Y<950),50*ss(60,110,Y)*ss(960,910,Y),H);H[:]=np.where(Y<-34,H*ss(-150,-40,Y),H);H[:]=np.where(X>1058,H*ss(1180,1064,X),H)
    w=(1-ins);gg=hx('7fb055')+(n1*40+n2*36)[...,None];mix(C,gg,w)
    s.shape(832,128,896,352,0,'ramp','rampside',bot=-4,tb=36,axis=1);s.shape(896,128,960-16,352,36,'ramp','rampside',bot=-4,tb=6,axis=1)
    s.shape(416,152,496,328,0,'conc','concside',bot=-4,tb=30,axis=1);s.shape(496,152,548,328,30,'kteal','kteals',bot=-4)
    for q,c in(((768,480,928,504),'kred'),((872,600,896,760),'kteal'),((400,472,520,496),'kyel'),((744,900,904,924),'kblu'),((60,430,84,540),'kred'),((150,930,290,954),'kyel')):s.shape(*q,19,c,c+'s',bot=-4)
    s.shape(944,944,1008,1008,40,'kyel','wconc',bot=-4)    # high box in the corner: shoe only
    s.perimeter('wconc','pdark')
    for x,y,h in((-90,80,200),(-110,330,220),(-95,600,190),(-110,860,215),(90,-90,205),(240,-110,190),(1130,1010,200),(-100,1100,205),(200,1110,200),(460,1100,215),(720,1120,190),(960,1100,210),(-130,-120,210),(1190,200,205),(1200,560,215),(1190,860,200)):s.tree('pine',x,y,h)
    for i,x in enumerate(range(-200,1300,150)):s.tree('tower',x,-232,[250,310,270,340][i%4],shadow=0)
    for i,y in enumerate(range(-90,1250,190)):s.tree('tower',1262,y,[290,250,330][i%3],shadow=0)
    for x,y in((-60,210),(-64,740),(-60,470),(330,1072),(590,1076),(840,1070)):s.tree('bush',x,y,62)
    for x,y in((-34,-34),(-34,1058),(1058,1058)):s.tree('lamp',x,y,120)
    for x,y in((40,640),(560,980),(300,60)):s.tree('lamp',x,y,64,6)
    s.crates=[(688,240),(320,704),(608,784),(208,240),(980,560),(600,440),(522,240),(700,600),(110,900),(976,976),(440,60),(820,680)];s.spawn=spawns([(470,390),(960,430),(780,820),(90,340)]);return s
# ================================================================ 3  Bonython Park
def park():
    s=Arena(2,'Bonython Park');C=s.C;n1,n2,n3=noise(21,70),noise(22,10),noise(23,230,2);s.horizon=1;s.skyoff=.45;s.amb=.46
    mow=(np.floor((X+Y)*.7071/40)%2)*12;C[:]=hx('70b248');C+=(n1*42+n2*46+mow)[...,None]*np.array([1,1.05,.6]);H=n3*30
    r=np.random.default_rng(6)
    for k in range(900):  # daisies and clover
        x,y=r.uniform(-240,1270,2);cv2.circle(C,tuple(int((v-O)*SC) for v in(x,y)),int(1+k%2),[float(v) for v in hx(['fffdf0','ffe27a','f7c6de'][k%3])],-1,cv2.LINE_AA)
    # the pond is a shallow dish: grass banks slope down to the water the whole way round, so any side is a way out
    pd=circ(512,520,206,158)+n1*14;H=H*ss(0,90,pd);H=H-15*(1-ss(-52,58,pd))
    for cx,cy,rr,h in((205,250,128,60),(830,235,118,56),(200,800,124,58),(830,810,132,62)):
        d=np.hypot(X-cx,Y-cy)/rr;H+=h*np.clip(1-d*d,0,1)**1.25;mix(C,'a4d264',np.clip(1-d*d*1.6,0,1)*.5)
    pa=np.minimum(abs(np.hypot(X-512,(Y-520)*1.12)-292+n1*16)-19,np.minimum(abs(Y-520+14*np.sin(X/80))-18+np.where(abs(X-512)<292,99,0),abs(X-512+14*np.sin(Y/70))-18+np.where((abs(Y-520)<262),99,0)));w=m(pa,2)*m(box(-14,-14,1038,1038));mix(C,hx('e2cd9f')+(n2*40+n1*12)[...,None],w);mix(C,'b2935e',m(abs(pa)-1.2)*.7*m(box(-14,-14,1038,1038)))
    bank=np.exp(-((pd-10)/16)**2);mix(C,'c9b57e',np.exp(-((pd+16)/13)**2)*.85);mix(C,'5a9a3e',np.exp(-((pd-16)/9)**2)*.45)
    wt=m(pd+24,5);sc=hx('4db4cb')+(np.sin(Y/6+n1*14)*7+n1*20)[...,None]-(ss(-30,-120,pd)*np.array([30,24,8])[:,None,None]).transpose(1,2,0);mix(C,sc,wt);mix(C,'eefcff',np.exp(-((pd+25+n2*6)/2.)**2)*.75);mix(C,'dff6fb',np.exp(-((pd+38+n2*9)/1.5)**2)*.4)
    for cx,cy,rr in((370,470,9),(384,488,6),(640,590,9),(628,606,6),(404,610,7),(650,452,7)):  # lily pads
        mix(C,'5fae4a',m(circ(cx,cy,rr)));mix(C,'3f8a38',m(abs(circ(cx,cy,rr))-.7));mix(C,'ff9fc8',m(circ(cx+2,cy-1,rr*.34)))
    for cx,cy,rr,c in((830,392,34,'ef6a4c'),(902,352,24,'f4b740'),(196,650,34,'3fb7b0'),(130,690,24,'e58aa6')):mix(C,hx(c)+(n2*20)[...,None],m(circ(cx,cy,rr)));mix(C,'fff8e8',m(abs(circ(cx,cy,rr))-2)+m(abs(circ(cx,cy,rr*.6))-1.1))
    riv=m(Y+190+16*np.sin(X/140),4);mix(C,hx('3f93a8')+(np.sin(Y/4+n1*9)*7)[...,None],riv);H=np.where(riv>.5,-6,H)
    s.H=H.astype(np.float32);s.water=-9.;s.wq=[(x,y,128,0) for x in range(256,768,128) for y in range(328,712,128)]
    s.setsurf(pd<-20,2)
    # footbridge: ramps at both ends, and room to drive through underneath the middle
    s.shape(480,336,544,440,-.5,'deck','deckside',bot=-22,tb=26,axis=2);s.shape(480,440,544,600,26,'deck','deckside',bot=20,zu=20);s.shape(480,600,544,704,26,'deck','deckside',bot=-22,tb=-.5,axis=2)
    for y in(440,592):
        for x in(480,536):s.shape(x,y,x+8,y+8,20,'plain','deckside',bot=-22)
    for q in((88,470,212,494),(88,546,212,570),(812,470,936,494),(812,546,936,570),(330,112,354,232),(670,112,694,232),(330,816,354,936),(670,816,694,936)):s.shape(*q,s.at((q[0]+q[2])/2,(q[1]+q[3])/2)+23,'hedge','hedgeside',bot=s.at((q[0]+q[2])/2,(q[1]+q[3])/2)-12)
    # secret garden: hedges all round, so only a basketball shoe gets you in
    x0,y0,x1,y1=440,20,584,104;b=s.at(512,60);mix(C,'e2cd9f',m(box(x0+14,y0+14,x1-14,y1-14))*.0)
    for q in((x0,y0,x1,y0+18),(x0,y1-18,x1,y1),(x0,y0+18,x0+18,y1-18),(x1-18,y0+18,x1,y1-18)):s.shape(*q,b+25,'planter','hedgeside',bot=b-10)
    s.perimeter('wfence','pgreen')
    def tent(cx,cy,R,wall,peak,z):
        n=16;P=[(cx+R*np.cos(2*np.pi*i/n),cy+R*np.sin(2*np.pi*i/n)) for i in range(n+1)]
        for i in range(n):
            c=['e23b3b','fff1d2'][i%2];a,b=P[i],P[i+1];md=lambda p,k:(cx+(p[0]-cx)*k,cy+(p[1]-cy)*k);a2,b2=md(a,.42),md(b,.42);h2=wall+(peak-wall)*.42
            s.quad(((*a,z),(*b,z),(*b,z+wall),(*a,z+wall)),c);s.quad(((*a,z+wall),(*b,z+wall),(*b2,z+h2),(*a2,z+h2)),c);s.tri(((*a2,z+h2),(*b2,z+h2),(cx,cy,z+peak)),c)
            s.quad(((*md(a,1.03),z+wall-7),(*md(b,1.03),z+wall-7),(*md(b,1.03),z+wall+2),(*md(a,1.03),z+wall+2)),['f4b740','2f6fd0'][i%2])
        s.tri(((cx,cy,z+peak+26),(cx,cy,z+peak+12),(cx+22,cy,z+peak+19)),'f4b740');s.quad(((cx-1,cy,z+peak-4),(cx+1,cy,z+peak-4),(cx+1,cy,z+peak+26),(cx-1,cy,z+peak+26)),'e8e2d0')
    tent(770,-128,104,46,142,0);tent(560,-120,60,32,92,0)
    for x,y,h in((-90,60,220),(-120,300,200),(-90,560,225),(-120,820,205),(1115,60,205),(1140,310,225),(1110,560,200),(1135,820,220),(90,-90,215),(320,-80,190),(980,-90,215),(-80,1100,210),(180,1120,200),(420,1100,215),(700,1110,195),(940,1120,215),(1190,1090,205),(1200,-80,200),(-190,170,210),(-200,690,215),(1230,690,205)):s.tree('pine',x,y,h)
    for x,y,h in((110,116,140),(920,108,140),(104,922,140),(922,926,140)):s.tree('pine',x,y,h,7)
    for x,y in((286,396),(738,644)):s.tree('flower',x,y,50,10)
    for x,y in((738,396),(286,644)):s.tree('bush',x,y,50,10)
    for x,y in((-50,180),(1080,700),(-60,690),(560,1070)):s.tree('flower',x,y,60)
    for x,y in((-60,430),(1080,440),(300,1076),(820,1074)):s.tree('bush',x,y,62)
    s.tree('hut',200,-70,110);s.tree('boat',60,-226,80,z=-8,shadow=0);s.tree('boat',1060,-230,80,z=-8,shadow=0,flip=1);s.tree('kite',850,170,54,z=120,shadow=0);s.tree('stall',1090,186,66)
    s.crates=[(205,250),(830,235),(200,800),(830,810),(512,520),(512,62),(512,900),(150,520),(874,520),(340,540),(684,500),(512,250)];s.spawn=spawns([(400,220),(960,400),(640,880),(70,650)]);return s
# ================================================================ 4  Ice Arena
def ice():
    s=Arena(3,'Ice Arena');C=s.C;H=s.H;n1,n2,n3=noise(31,60),noise(32,8),noise(33,26);s.horizon=4;s.indoor=1;s.amb=.72;s.rr=120;s.b=(0,128,1024,896);s.fog=(40,52,92);s.top=(18,24,48)
    y0,y1=128,896;C[:]=hx('303a62');C+=(n1*12+n2*8)[...,None];mix(C,'3c4878',m(np.minimum(X%64,Y%64)-1.));rk=box(0,y0,1024,y1,120);w=m(rk);ic=hx('d6ecf8')+(n1*18+n2*7)[...,None]
    mix(C,ic,w);r=np.random.default_rng(9);sk=np.zeros((N,N),np.float32)
    for k in range(260):  # skate marks
        x,y=r.uniform(0,1024),r.uniform(y0,y1);a=r.uniform(0,6.28);b=a+r.uniform(-1.6,1.6);L=r.uniform(40,150);p=[]
        for t in np.linspace(0,1,14):p.append([int((x-O)*SC*16),int((y-O)*SC*16)]);q=a+(b-a)*t;x+=np.cos(q)*L/14;y+=np.sin(q)*L/14
        cv2.polylines(sk,[np.array(p,np.int32)],False,float(r.uniform(.35,.95)),1 if k%3 else 2,cv2.LINE_AA,4)
    mix(C,'ffffff',sk*w*.75);gl=np.exp(-((Y-X*.35-230)/70)**2)+.7*np.exp(-((Y-X*.35-560)/50)**2);mix(C,'ffffff',gl*w*.35);red,blu='e0392f','2f6fd0';cy=512
    ln=lambda d,c=red:mix(C,c,m(d)*w*.85)
    ln(abs(X-400)-5);[mix(C,'f6fbff',m(np.hypot(X-400,(Y%24)-12)-2.6)*w)];ln(abs(X-240)-7,blu);ln(abs(X-560)-7,blu);ln(abs(circ(400,cy,90))-3,blu);ln(circ(400,cy,8),blu);ln(abs(X-56)-2.4)
    for x,y in((140,320),(140,704),(648,320),(648,704)):
        ln(abs(circ(x,y,66))-2.4);ln(circ(x,y,8))
        for sx in(-1,1):
            for sy in(-1,1):ln(np.minimum(np.maximum(abs(X-x-sx*16)-6,abs(Y-y-sy*9)-1.4),np.maximum(abs(X-x-sx*11)-1.4,abs(Y-y-sy*14)-6)))
    d=np.maximum(circ(56,cy,42),56-X);mix(C,'8fd0f2',m(d)*w*.8);ln(np.maximum(abs(circ(56,cy,42))-2,55-X))
    # the snow hill at the east end: normal grip, with a ledge to launch from
    k=np.clip((X-720)/192,0,1);sn=62*k*k*(3-2*k);H+=np.where(X>704,sn+n3*7*k*ss(0,-40,rk),0)*(rk<60);H*=ss(60,20,rk);sw=m(706-X+n3*30,4)*w;mix(C,hx('f8fcff')+(n3*20+n2*20)[...,None],sw)
    for y in(320,704):
        d=abs(Y-y-12*np.sin(X/46))-20;mix(C,'cde2f3',m(d,8)*sw*.75)
        for dd in(-9,9):mix(C,'a9cbe6',m(abs(Y-y-12*np.sin(X/46)-dd)-1.4)*sw*.6)
    for x,y in((790,210),(960,610),(880,790),(770,840),(985,420)):d=circ(x,y,16,11);mix(C,'ffffff',m(d,6)*sw);mix(C,'b5d2ea',m(abs(circ(x+4,y+4,17,12))-2,3)*sw*.6)
    mix(C,'f6f9fd',m(abs(rk-7)-7)*0)
    s.setsurf((rk<0)&(X<712+n3*20),3);s.setsurf((rk<0)&(X>=712+n3*20),4)
    s.shape(752,448,880,576,62,'snow','snowside',bot=-4);s.shape(736,448,752,576,58,'chevron','snowside',bot=-4,tb=62,axis=1);s.shapes[-1]['ta']=62;s.shapes[-1]['tb']=62;s.shapes[-1]['axis']=0
    for q,c in(((296,240,400,264),'padb'),((400,760,504,784),'padb'),((208,468,232,556),'padr'),((560,412,584,476),'padr'),((560,548,584,612),'padr')):s.shape(*q,20,c,c+'s',bot=-4)
    # penalty box: boards all round, two crates inside, shoe only
    for q in((40,792,152,804),(40,848,152,860),(40,804,52,848),(140,804,152,848)):s.shape(*q,24,'padb','wrink',bot=-4)
    # the ice resurfacer, parked with its lights on
    s.shape(290,664,350,704,28,'plain','plain',bot=7,tint=0xf4b740);s.shape(326,667,349,701,42,'plain','plain',bot=28,tint=0xfff4dc);s.shape(278,661,290,707,15,'plain','plain',bot=2,tint=0x5a86c8);s.shape(294,662,346,706,8,'plain','plain',bot=0,tint=0x2a3350);s.shape(300,668,322,700,33,'plain','plain',bot=28,tint=0xd8963a)
    s.perimeter('wrink','pice',h=25)
    # crowd stands on all four sides
    for i in range(6):
        x=-256+i*256;s.shape(x,-160,x+256,72,150,'crowd','dark',bot=0,tb=26,axis=2,fit=0);s.shape(x,952,x+256,1184,26,'crowd','dark',bot=0,tb=150,axis=2,fit=0)
    for i in range(3):
        y=72+i*293.33;s.shape(-300,y,-76,y+293.33,150,'crowd','dark',bot=0,tb=26,axis=1,fit=0);s.shape(1100,y,1324,y+293.33,26,'crowd','dark',bot=0,tb=150,axis=1,fit=0)
    for x,y in((180,420),(470,330),(640,560),(350,836)):s.tree('penguin',x,y,34,8)
    for x,y,h in((965,236,120),(985,330,100),(985,694,104),(962,800,122)):s.tree('pine',x,y,h,7)
    s.crates=[(400,512),(140,320),(140,704),(648,320),(648,704),(816,512),(950,512),(480,210),(560,850),(68,826),(124,826),(930,250)];s.spawn=spawns([(260,190),(640,200),(600,810),(120,560)]);return s
if __name__=='__main__':
    print('materials',mats.write());ks=sys.argv[1:] or['henley','skate','park','ice']
    for k in ks:globals()[k]().finish()
