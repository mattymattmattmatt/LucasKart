# Bud, the tuxedo cat: a jointed signed-distance model, posed for each frame of
# the gallop and pounce, ray-cast at every heading in the kart painter's own
# projection and inked like the rest of the gear. f forward, s right, u up.
import numpy as np,sys,math
from numba import njit,prange
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt
FUR,WHITE,EYE,NOSE,COLLAR,BELL,MOUTH,WHISK=range(8)
tau=math.tau;HS=1.24
def lerp(a,b,t):return a+(b-a)*t
def ease(t):t=min(1,max(0,t));return t*t*(3-2*t)
def rot(v,a):return np.array([v[0]*math.cos(a)-v[2]*math.sin(a),v[1],v[0]*math.sin(a)+v[2]*math.cos(a)])   # pitch: nose up
V=lambda *a:np.array(a,float)
def ik(a,b,l1,l2,bend):
    # Two bones from a to b; the joint folds towards `bend` along the body.
    d=b-a;L=np.linalg.norm(d);m=min(L,(l1+l2)*.995)
    if L>1e-6:d=d/L
    x=(l1*l1-l2*l2+m*m)/(2*m);h=math.sqrt(max(0,l1*l1-x*x))
    n=V(-d[2],0,d[0]);n=n/(np.linalg.norm(n)+1e-9)
    if n[0]*bend<0:n=-n
    return a+d*x+n*h,a+d*m
class Pose:pass
def build(pelvis,chest,arch,hinds,fores,head,headPitch,tail,mouth=0,headYaw=0,ear=0,fluff=1.,squint=0,reach=1.):
    """hinds/fores: [(foot xyz, foot pitch)] left then right. Returns arrays for the ray caster."""
    q=Pose();caps=[];legs=[]
    mid=(pelvis+chest)/2+V(0,0,arch)
    q.spine=np.array([pelvis,mid,chest])
    caps+= [(pelvis+V(-.5,0,-.1),pelvis+V(.7,0,.05),2.45,2.5),(pelvis+V(.6,0,0),mid+V(0,0,.25),2.4,1.95),(mid+V(0,0,.25),chest+V(-.8,0,0),1.95,2.7),(chest+V(-.8,0,0),chest+V(.7,0,-.25),2.7,2.55)]
    neck0=chest+V(.9,0,.7);caps+=[(neck0,lerp(neck0,head,.78),2.2,1.95)]
    q.neck=(neck0,head)
    for k,(foot,tilt) in enumerate(hinds):
        side=-1 if k==0 else 1
        hip=pelvis+V(.1,1.55*side,-.35)
        hock=foot+V(-math.cos(tilt),0,math.sin(tilt))*3.0+V(0,0,.55)
        d=hock-hip;L=np.linalg.norm(d)
        if L>8.05:hock=hip+d*8.05/L
        knee,hock=ik(hip,hock,4.0,4.1,1)
        if knee[2]>hip[2]-.1:knee[2]=hip[2]-.1;knee[0]+=.5
        toe=foot+V(.75,0,.52)
        legs.append([(hip,knee,1.95,1.15),(knee,hock,1.12,.62),(hock,foot+V(-.1,0,.62),.66,.66),(foot+V(-.15,0,.62),toe,.72,.70)])
    for k,(foot,tilt) in enumerate(fores):
        side=-1 if k==0 else 1
        sh=chest+V(.3,1.45*side,-.9)
        wrist=foot+V(-math.cos(tilt),0,math.sin(tilt))*1.15+V(0,0,.55)
        d=wrist-sh;L=np.linalg.norm(d);far=reach*7.7
        if L>far:wrist=sh+d*far/L
        elbow,wrist=ik(sh,wrist,3.8*reach,4.0*reach,-1);foot=wrist+(foot-wrist)*(1 if L<=far else 1.5/max(1.5,np.linalg.norm(foot-wrist)))
        toe=foot+V(.8,0,.52)
        legs.append([(sh,elbow,1.55,.98),(elbow,wrist,.95,.68),(wrist,foot+V(-.1,0,.6),.68,.68),(foot+V(-.1,0,.6),toe,.74,.72)])
    q.paws=np.array([f for f,_ in hinds+fores])
    pts=[pelvis+V(-2.2,0,.9)];ang=[]
    n=len(tail)
    for i,(a,y) in enumerate(tail):
        pts.append(pts[-1]+V(-math.cos(a)*math.cos(y),math.sin(y),math.sin(a)*math.cos(y))*(10.6/n))
    tc=[]
    for i in range(n):
        ra=lerp(.98,.74,i/n)*fluff;rb=lerp(.98,.74,(i+1)/n)*fluff
        if i==n-1:rb*=.8
        tc.append((pts[i],pts[i+1],ra,rb))
    f=lambda L:np.array([[*a,*b,ra,rb] for a,b,ra,rb in L],float)
    q.body=f(caps);q.legs=np.array([f(l) for l in legs]);q.tail=f(tc)
    q.head=np.array([*head,headPitch,headYaw,mouth,ear,squint],float)
    allp=np.vstack([q.body[:,:3],q.body[:,3:6],q.legs.reshape(-1,8)[:,:3],q.legs.reshape(-1,8)[:,3:6],q.tail[:,3:6],[head]])
    q.lo=allp.min(0)-5.6;q.hi=allp.max(0)+5.6
    return q
@njit(cache=True,fastmath=True)
def cap(x,y,z,c):
    ax=x-c[0];ay=y-c[1];az=z-c[2];bx=c[3]-c[0];by=c[4]-c[1];bz=c[5]-c[2]
    t=(ax*bx+ay*by+az*bz)/(bx*bx+by*by+bz*bz+1e-9);t=0. if t<0 else 1. if t>1 else t
    return math.sqrt((ax-bx*t)**2+(ay-by*t)**2+(az-bz*t)**2)-(c[6]+(c[7]-c[6])*t)
@njit(cache=True,fastmath=True)
def smin(a,b,k):
    h=k-abs(a-b)
    return min(a,b)-(h*h/(4*k) if h>0 else 0.)
@njit(cache=True,fastmath=True)
def ell(x,y,z,a,b,c):
    k0=math.sqrt((x/a)**2+(y/b)**2+(z/c)**2);k1=math.sqrt((x/a/a)**2+(y/b/b)**2+(z/c/c)**2)+1e-9
    return k0*(k0-1)/k1
@njit(cache=True,fastmath=True)
def toHead(f,s,u,H):
    x=(f-H[0])/HS;y=(s-H[1])/HS;z=(u-H[2])/HS
    c=math.cos(H[4]);n=math.sin(H[4]);x,y=x*c+y*n,-x*n+y*c
    c=math.cos(H[3]);n=math.sin(H[3]);x,z=x*c+z*n,-x*n+z*c
    return x,y,z
@njit(cache=True,fastmath=True)
def earD(x,y,z,lay):
    # a rounded, cupped triangle standing on the crown
    a=abs(y);px=x+.35;py=a-1.75;pz=z-1.75
    c=math.cos(lay);n=math.sin(lay);px,pz=px*c+pz*n,-px*n+pz*c
    py-=.36*pz                                   # splay outwards
    t=pz/2.78
    w=1.66*(1-max(0.,t))**.92 if t<1 else 0.
    d=max(max(abs(py)-w,abs(px)-.52*(1-.55*max(0.,min(1.,t)))),max(-pz-1.,pz-2.86))
    if t>-.1 and px>0:d=max(d,-(math.sqrt((py/ max(.25,w*.72))**2)-1)*.0-9.)   # cup is painted, not cut
    return d*.72-.17*(1-.75*min(1.,max(0.,t))),px,py,pz,w
@njit(cache=True,fastmath=True)
def field(f,s,u,body,legs,tail,H,full):
    d=1e9
    for i in range(body.shape[0]):d=smin(d,cap(f,s,u,body[i]),1.5) if i else cap(f,s,u,body[i])
    x,y,z=toHead(f,s,u,H);a=abs(y)
    r=math.sqrt(x*x+y*y+z*z)
    if r<8.5:
        h=ell(x,y,z,3.25,3.55,3.05)
        h=smin(h,ell(x-.9,a-1.75,z+1.05,1.85,1.75,1.55),.9)          # cheeks
        h=smin(h,ell(x-2.75,a-.62,z+1.05,1.25,.98,.88),.45)          # muzzle pads
        h=smin(h,ell(x-2.35,y,z+1.95-.5*0,1.15,1.0,.75)+H[5]*0,.4)        # chin
        h=smin(h,ell(x-2.4,y,z-.05,1.6,.78,.85),.6)                  # bridge of the nose
        e,_,_,_,_=earD(x,y,z,H[6]);h=smin(h,e,.35)
        h=max(h,-(ell(x-2.95,a-1.42,z-.42,.9,1.02,.95)))*1.           # eye sockets
        d=smin(d,h*HS,1.0)
    else:d=min(d,(r-5.2)*HS)
    m=FUR
    for k in range(4):
        L=legs[k];e=cap(f,s,u,L[0])
        for i in range(1,4):e=smin(e,cap(f,s,u,L[i]),.42)
        d=smin(d,e,.75)
    e=1e9
    for i in range(tail.shape[0]):e=min(e,cap(f,s,u,tail[i]))
    d=smin(d,e,.8)
    # collar and bell sit on the neck
    if r<8.5:
        e=ell(x-1.95,a-1.40,z-.40,1.02,1.0,.98)*HS
        if e<d:d=e;m=EYE
        e=ell(x-4.02,y,z+.42,.36,.56,.38)*HS
        if e<d:d=e;m=NOSE
        if H[5]>0:
            e=ell(x-3.2,y,z+1.95,.95,.72*H[5]+.05,.62*H[5]+.05)*HS
            if e<d+.12:d=min(d,e);m=MOUTH
    nx=body[4];ax=f-nx[0];ay=s-nx[1];az=u-nx[2];bx=H[0]-nx[0];by=H[1]-nx[1];bz=H[2]-nx[2];l=math.sqrt(bx*bx+by*by+bz*bz);bx/=l;by/=l;bz/=l
    t=ax*bx+ay*by+az*bz;q=math.sqrt(max(0.,ax*ax+ay*ay+az*az-t*t));w=t-.30*l
    e=max(abs(q-2.36)-.34,abs(w)-.44)-.06
    if e<d:d=e;m=COLLAR
    # bell: under the collar, on the throat side
    gx=nx[0]+bx*.30*l+bz*2.75;gz=nx[2]+bz*.30*l-bx*2.75
    e=math.sqrt((f-gx)**2+(s-nx[1])**2+(u-gz)**2)-.80
    if e<d:d=e;m=BELL
    return d,m
@njit(cache=True,fastmath=True)
def smooth(a,b,x):
    t=min(1.,max(0.,(x-a)/(b-a)));return t*t*(3-2*t)
@njit(cache=True,fastmath=True)
def hash2(a,b):
    v=math.sin(a*127.1+b*311.7)*43758.5453;return v-math.floor(v)
@njit(cache=True,fastmath=True)
def noise(a,b):
    i=math.floor(a);j=math.floor(b);x=a-i;y=b-j;x=x*x*(3-2*x);y=y*y*(3-2*y)
    return (hash2(i,j)*(1-x)+hash2(i+1,j)*x)*(1-y)+(hash2(i,j+1)*(1-x)+hash2(i+1,j+1)*x)*y
@njit(cache=True,fastmath=True)
def isWhite(f,s,u,body,legs,H,spine,rag):
    # muzzle, narrow blaze, bib, belly, and four paws
    x,y,z=toHead(f,s,u,H);a=abs(y);r=math.sqrt(x*x+y*y+z*z)
    if r<5.6 and x>.2:
        w=1-((a/2.1)**2+((z+1.60)/1.58)**2)                 # muzzle and chin
        if w>.02+rag*.03:return True
        if z>-.9 and z<1.95 and a<.62*(1.95-z)/2.6+.05+rag*.03 and x>1.2:return True
    if r<4.6:
        if z<-1.75 and x>-1.5+rag*.2:return True
    # bib on the front of the chest, running back along the belly
    c=spine[2];dx=f-(c[0]+1.5);dz=u-(c[2]-1.5)
    if (dx/3.6)**2+(s/3.0)**2+(dz/3.1)**2<1+rag*.20 and u<c[2]+1.4:return True
    for k in range(4):
        L=legs[k][3];h=1.55 if k>1 else 2.15
        px=f-(L[0]+L[3])/2;py=s-L[1];pz=u-(L[2]+L[5])/2
        if px*px+py*py+pz*pz<(h+rag*.22)**2 and abs(py)<1.2:return True
    return False
@njit(cache=True,parallel=True,fastmath=True)
def cast(th,w,h,px,ss,P,ox,oy,body,legs,tail,H,spine,lo,hi,img,mat,nor,dep,shade,ground):
    W=w*ss;Hh=h*ss;si=math.sin(th);co=math.cos(th);C=math.sqrt(1-P*P)
    vf=-co*C;vs=si*C;vu=P
    for j in prange(Hh):
        for i in range(W):
            X=(i+.5)/ss/px-ox;Y=(j+.5)/ss/px-oy
            f0=X*si;s0=X*co;u0=-Y/C                       # keep heights honest: u projects at full scale below
            u0=-Y
            # slab test against the pose bounds
            t0=-60.;t1=60.
            for (o,v,a,b) in ((f0,vf,lo[0],hi[0]),(s0,vs,lo[1],hi[1]),(u0,vu,lo[2],hi[2])):
                if abs(v)<1e-6:
                    if o<a or o>b:t0=1.;t1=0.
                else:
                    p=(a-o)/v;q=(b-o)/v
                    if p>q:p,q=q,p
                    t0=max(t0,p);t1=min(t1,q)
            hit=-1;t=t1;f=s=u=0.
            if t0<=t1:
                for n in range(110):
                    f=f0+vf*t;s=s0+vs*t;u=u0+vu*t
                    d,m=field(f,s,u,body,legs,tail,H,True)
                    if d<.014:hit=m;break
                    t-=d*.80
                    if t<t0:break
            if hit<0:
                mat[j,i]=-1;dep[j,i]=-99.
                if ground:
                    # ground plane under this pixel: how close is the cat above it?
                    tg=-u0/vu;gf=f0+vf*tg;gs=s0+vs*tg;v=0.
                    if lo[0]-3<gf<hi[0]+3 and lo[1]-3<gs<hi[1]+3:
                        for (z,reach,amt) in ((.35,.9,.62),(2.2,2.3,.34),(5.,3.6,.30)):
                            d,_=field(gf,gs,z,body,legs,tail,H,True);v=max(v,amt*(1-smooth(-.4,reach,d)))
                    shade[j,i]=v
                continue
            e=.035
            a1,_=field(f+e,s,u,body,legs,tail,H,True);a2,_=field(f-e,s,u,body,legs,tail,H,True)
            b1,_=field(f,s+e,u,body,legs,tail,H,True);b2,_=field(f,s-e,u,body,legs,tail,H,True)
            c1,_=field(f,s,u+e,body,legs,tail,H,True);c2,_=field(f,s,u-e,body,legs,tail,H,True)
            nx=a1-a2;ny=b1-b2;nz=c1-c2;l=math.sqrt(nx*nx+ny*ny+nz*nz)+1e-9;nx/=l;ny/=l;nz/=l
            sx=ny*co+nx*si;sz=nx*vf+ny*vs+nz*vu
            # fur grain: short strokes combed back along the body
            comb=noise(f*1.1+u*.6,(s*2.6+u*2.2)*1.7);fine=noise(f*2.4+s,(u*3.1-s*2.7)*1.9)
            rag=(comb-.5)*1.5+(fine-.5)*.9
            r=g=b=0.;gloss=.5
            x,y,z=toHead(f,s,u,H)
            if hit==FUR and isWhite(f,s,u,body,legs,H,spine,rag):hit=WHITE
            if hit==FUR:
                r,g,b=.105,.100,.128
                q=.86+.34*comb;r*=q;g*=q;b*=q
                # pink inside the ears
                if z>1.6:
                    e2,px_,py_,pz_,w_=earD(x,y,z,H[6])
                    if e2<.2 and px_>.05 and pz_>-.1 and pz_<2.0 and abs(py_)<w_*.62-.05:r,g,b=.86,.50,.52
            elif hit==WHITE:
                q=.93+.09*comb;r,g,b=.97*q,.955*q,.93*q
            elif hit==EYE:
                ex=x-1.95;ey=abs(y)-1.40;ez=z-.40;gloss=1.5
                # look forward and a touch outwards
                l2=math.sqrt(ex*ex+ey*ey+ez*ez)+1e-9;ey/=l2;ez/=l2
                ey-=.10;ez-=.02;q=math.hypot(ey,ez)
                r,g,b=.70,.86,.24
                if ez<-.12:r,g,b=.88,.90,.34
                if q>.62:r,g,b=.30,.48,.12
                if (ey/.27)**2+(ez/.50)**2<1:r,g,b=.03,.03,.05
                if H[7]>0 and ez>.72-H[7]:r,g,b=.10,.10,.14
            elif hit==NOSE:r,g,b=.95,.50,.52
            elif hit==COLLAR:r,g,b=.24,.42,1.
            elif hit==BELL:r,g,b=1.,.78,.20;gloss=1.4
            elif hit==MOUTH:r,g,b=.62,.13,.18
            o1,_=field(f+nx*1.0,s+ny*1.0,u+nz*1.0,body,legs,tail,H,True);o2,_=field(f+nx*2.4,s+ny*2.4,u+nz*2.4,body,legs,tail,H,True)
            ao=min(1.,max(.30,.34+.40*o1+.30*o2/2.4))
            k=.60*nz+.18*sx+.22*sz;k=.5+.5*k
            k=.55*k+.45*(smooth(.40,.52,k)*.42+smooth(.66,.76,k)*.40+.18)
            lit=(.36+.86*k)*(ao if hit!=EYE else .6+.4*ao)
            cr=r*lit;cg=g*lit;cb=b*lit
            if hit==WHITE:
                sh=1-k;cr-=.10*sh;cg-=.05*sh;cb+=.03*sh
            fill=(1-k)*.10;cr+=fill*.30;cg+=fill*.34;cb+=fill*.62
            hx=max(0.,nz*.78+sz*.34+sx*.40)
            spec=smooth(.965,.985,hx)*.5*gloss if hit in(BELL,EYE) else 0.
            if hit==EYE:
                ex=x-1.95;ey=y-(1.40 if y>0 else -1.40);ez=z-.40
                if (ey-.26*0-.30)**2+(ez-.36)**2<.052 and ex>0:cr=cg=cb=1.;spec=0.
            sheen=0.
            if hit==FUR:
                # a cool bloom along the back so black fur still has form
                sheen=smooth(.55,.98,hx)*(.15+.22*comb*comb)+max(0.,1-abs(sz))**2.6*(.10+.22*max(0.,nz))
                tl=9.
                for tk in range(tail.shape[0]):tl=min(tl,cap(f,s,u,tail[tk]))
                if tl<.12:sheen=sheen*1.35+.10+max(0.,1-abs(sz))**1.5*.30
            rim=max(0.,1-sz)**3*.10*(.3+.7*max(0.,nz)) if hit==WHITE else 0.
            cr+=spec+sheen*.74+rim;cg+=spec+sheen*.80+rim;cb+=spec+sheen*1.0+rim
            img[j,i,0]=cr;img[j,i,1]=cg;img[j,i,2]=cb
            mat[j,i]=hit;dep[j,i]=t;nor[j,i,0]=sx;nor[j,i,1]=nz;nor[j,i,2]=sz
def frame(q,th,w=240,h=170,px=6.,ss=3,ink=.36,P=.25,ox=None,oy=None,ground=True,crease=.9):
    W,Hh=w*ss,h*ss;ox=w/px/2 if ox is None else ox;oy=h/px*.74 if oy is None else oy
    img=np.zeros((Hh,W,3));mat=np.full((Hh,W),-1,np.int32);nor=np.zeros((Hh,W,3));dep=np.full((Hh,W),-99.);shade=np.zeros((Hh,W))
    cast(th,w,h,px,ss,P,ox,oy,q.body,q.legs,q.tail,q.head,q.spine,q.lo,q.hi,img,mat,nor,dep,shade,ground)
    a=mat>=0;r=ink*px*ss
    outer=np.clip(r-edt(~a)+.5,0,1)*(~a) if a.any() else a*1.
    dz=np.zeros_like(dep)
    for ax in (0,1):
        n=np.roll(dep,1,ax);dz=np.maximum(dz,np.where(a&np.roll(a,1,ax),np.abs(n-dep),0))
    seam=np.zeros_like(a)
    for ax in (0,1):
        n=np.roll(mat,1,ax);seam|=(n!=mat)&a&(n>=0)&~(((n==FUR)&(mat==WHITE))|((n==WHITE)&(mat==FUR)))
    step=(dz>crease)&a&(edt(a)>.35*px*ss)
    line=np.clip(.17*px*ss-edt(~step)+.5,0,1)*a if step.any() else 0*dep
    thin=np.clip(.10*px*ss-edt(~seam)+.5,0,1)*a*.85 if seam.any() else 0*dep
    k=np.maximum(line,thin)[...,None];edge=np.array([.075,.062,.105])
    col=np.clip(img,0,1)*(1-k)+edge*k
    col=np.where(a[...,None],col,edge);al=np.maximum(a.astype(float),outer)
    sd=shade*(1-al);tot=al+sd;pre=col*al[...,None]+np.array([.02,.04,.10])*sd[...,None]
    down=lambda x:x.reshape(h,ss,w,ss,-1).mean((1,3))
    A=down(tot)[...,0];C=down(pre);C=np.where(A[...,None]>1e-4,C/np.maximum(A,1e-4)[...,None],0)
    return Image.fromarray((np.dstack([C,A])*255+.5).clip(0,255).astype(np.uint8),'RGBA')
