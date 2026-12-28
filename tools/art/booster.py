# Archie's booster: a signed-distance model, ray-cast at every kart heading in
# the kart painter's own projection, then inked. Units are kart units (72 box).
import numpy as np,sys,math
from numba import njit,prange
from PIL import Image
# materials
SHELL,LIME,CHROME,DARK,COPPER,HOT,FIN,BAND,SCOOP,CORE=range(10)
@njit(cache=True,fastmath=True)
def smooth(a,b,x):
    t=min(1.,max(0.,(x-a)/(b-a)));return t*t*(3-2*t)
@njit(cache=True,fastmath=True)
def prof(f):
    # Outer radius of the main body along its length. Nose at +20, tail at -10.
    if f>8.:
        t=min(1.,(f-8.)/12.5);return 6.0*(1-t**1.85)**.62+.0
    if f>-7.:return 6.0
    if f>-11.:return 6.0-1.5*((-7.-f)/4.)**1.3
    return 4.5
@njit(cache=True,fastmath=True)
def bell(f):
    t=(-11.-f)/8.;return 3.7+2.95*min(1.,max(0.,t))**.72
@njit(cache=True,fastmath=True)
def cone(p,q,r0,r1,f0,f1):
    # capped cylinder/cone around the axis; p axial, q radial
    t=min(1.,max(0.,(p-f0)/(f1-f0)));r=r0+(r1-r0)*t
    dr=q-r;da=max(f0-p,p-f1)
    if dr>0 and da>0:return math.hypot(dr,da)
    return max(dr,da)
@njit(cache=True,fastmath=True)
def box3(x,y,z,a,b,c,r):
    dx=abs(x)-a+r;dy=abs(y)-b+r;dz=abs(z)-c+r
    o=math.sqrt(max(dx,0)**2+max(dy,0)**2+max(dz,0)**2);return o+min(max(dx,max(dy,dz)),0.)-r
@njit(cache=True,fastmath=True)
def field(f,s,u):
    # f forward, s outboard, u up. Returns distance and material.
    q=math.hypot(s,u);best=1e9;m=0
    # main shell and nose
    d=max(q-prof(f),max(f-20.2,-10.5-f))*.8
    if d<best:best=d;m=SHELL
    # chrome spike
    d=cone(f,q,.95,.12,19.2,23.4)
    if d<best:best=d;m=CHROME
    # clamp bands
    for b in (4.6,-4.4):
        d=max(abs(q-6.05)-.42,abs(f-b)-.85)
        if d<best:best=d;m=BAND
    # neck and gimbal ring
    d=cone(f,q,4.1,4.1,-12.4,-10.)
    if d<best:best=d;m=DARK
    # flared nozzle with petals, hollow
    if f<-9.:
        a=math.atan2(u,s);pet=abs(((a*9/math.pi)%2.)-1.)
        R=bell(f)+.16*pet-.16;d=max(abs(q-R)-.34,max(f+11.,-19.2-f))*.8
        if d<best:best=d;m=COPPER
        d=max(q-R+.05,max(f+11.2,-13.4-f))
        if d<best:best=d;m=HOT
    # twin vernier thrusters tucked beneath
    for g in (-1.,1.):
        su=s-g*3.7;uu=u+6.9;qq=math.hypot(su,uu)
        d=cone(f,qq,1.75,1.55,-12.,1.5)
        if d<best:best=d;m=DARK
        e=math.sqrt(qq*qq+(f-1.5)**2)-1.6
        if e<best:best=e;m=LIME
        t=min(1.,max(0.,(-12.-f)/3.6));d=max(abs(qq-1.35-1.05*t)-.24,max(f+12.,-15.6-f))
        if d<best:best=d;m=COPPER
        d=max(qq-1.3-.9*t,max(f+12.2,-13.2-f))
        if d<best:best=d;m=CORE
    # ram scoop on top
    w=u-5.6;l=f-1.5;d=box3(l,s,w-.7,4.6,1.75-.06*(l-4),1.5-.17*(4.6-l)*.5,.7)
    if d<best:best=d;m=SCOOP
    hole=box3(l-4.6,s,w-.95,1.6,1.15,.62,.3)
    if best==d:
        best=max(d,-hole)
        if -hole>d:m=DARK
    # three swept fins: outboard, up, inboard-low kept clear for the mount
    for k in (0,1):
        a=(.30,1.95)[k];ca=math.cos(a);sa=math.sin(a)
        r=s*ca+u*sa;w=-s*sa+u*ca
        lead=-1.2-(r-5.)*1.25;trail=-11.8-(r-5.)*.95;tip=10.9
        d=max(max(max(f-lead,trail-f)*.62,r-tip),max(4.-r,abs(w)-.42+.02*(r-5.)))
        if d<best:best=d;m=FIN
    # pylon to the kart
    d=box3(f+.2,s+8.4,u+2.6,4.6,3.6,1.05,.5)
    if d<best:best=d;m=DARK
    d=box3(f+.2,s+6.1,u+2.4,1.1,1.3,2.,.4)
    if d<best:best=d;m=CHROME
    return best,m
@njit(cache=True,fastmath=True)
def paintcol(f,s,u,m):
    q=math.hypot(s,u);a=math.atan2(u,s);r=g=b=0.
    if m==SHELL:
        r,g,b=.15,.20,.36                                   # midnight steel
        # hot-rod flames licking back from the nose
        w=a+.35;lick=11.6-6.2*abs(math.sin(w*2.5+.5))**.8-3.6*abs(math.sin(w*1.25+1.1))
        if f>13.2:r,g,b=.50,.86,.16
        elif f>lick:
            t=smooth(lick,13.5,f);r,g,b=1.*(1-t)+.50*t,.86*(1-t)+.86*t,.18
            if f<lick+.75:r,g,b=1.,.97,.78
        if abs(f-.4)<.16 or abs(f+8.6)<.16:r*=.35;g*=.35;b*=.35      # panel lines
        if -8.4<f<-6.1:
            r,g,b=(.98,.80,.16) if ((f*.9+a*2.2)%2.)<1. else (.13,.13,.17)   # hazard ring
        # heat louvres on the flank
        if -3.2<f<.0 and abs(abs(math.sin(a))-.0)<.42:
            if (f*1.9%1.)<.42:r,g,b=.05,.05,.09
        # rivets
        if abs(f-6.4)<.34:
            k=(a*7/math.pi)%1.-.5
            if abs(k)<.13:r,g,b=.86,.90,.96
    elif m==LIME:r,g,b=.50,.86,.16
    elif m==CHROME:r,g,b=.86,.91,.98
    elif m==BAND:
        r,g,b=.80,.84,.92
        if abs(((a*5/math.pi)%1.)-.5)<.10:r,g,b=.28,.30,.40
    elif m==DARK:r,g,b=.22,.23,.33
    elif m==COPPER:
        t=min(1.,max(0.,(-11.-f)/8.));                       # heat-tinted titanium
        if t<.35:k=t/.35;r,g,b=.86-.22*k,.60-.16*k,.34+.42*k
        elif t<.7:k=(t-.35)/.35;r,g,b=.64-.30*k,.44+.18*k,.76+.12*k
        else:k=(t-.7)/.3;r,g,b=.34+.62*k,.62+.12*k,.88-.56*k
    elif m==HOT or m==CORE:
        k=1-min(1.,q/4.2) if m==HOT else .6;r,g,b=1.,.55+.42*k,.12+.7*k
    elif m==FIN:
        r,g,b=.46,.82,.15
        if q>9.7:r,g,b=1.,.86,.20
        elif q>9.2:r,g,b=.13,.15,.22
    elif m==SCOOP:r,g,b=.46,.82,.15
    return r,g,b
@njit(cache=True,parallel=True,fastmath=True)
def cast(th,w,h,px,ss,img,mat,nor,dep):
    W=w*ss;H=h*ss;si=math.sin(th);co=math.cos(th);P=.36;C=math.sqrt(1-P*P)
    # screen x = s*co+f*si ; screen y(down) = -u + P*(s*si - f*co) ; toward camera t
    # View ray (from camera into scene) in (f,s,u):
    # directions: right=(si,co,0); down image axis combines; toward viewer v=(-co*C, si*C, P)
    vf=-co*C;vs=si*C;vu=P
    for j in prange(H):
        for i in range(W):
            X=(i+.5)/ss/px-w/px/2;Y=(j+.5)/ss/px-h/px/2
            # base point on plane u chosen so that screen coords match with ground depth 0
            f0=X*si;s0=X*co;u0=-Y
            t=34.;hit=-1;d=0.
            for n in range(120):
                f=f0+vf*t;s=s0+vs*t;u=u0+vu*t
                # correct vertical so height scale is one like the kart painter
                uu=u
                d,m=field(f,s,uu)
                if d<.012:hit=m;break
                t-=d*.86
                if t<-34.:break
            if hit<0:mat[j,i]=-1;dep[j,i]=-99.;continue
            e=.03
            a1,_=field(f+e,s,uu);a2,_=field(f-e,s,uu);b1,_=field(f,s+e,uu);b2,_=field(f,s-e,uu);c1,_=field(f,s,uu+e);c2,_=field(f,s,uu-e)
            nx=a1-a2;ny=b1-b2;nz=c1-c2;l=math.sqrt(nx*nx+ny*ny+nz*nz)+1e-9;nx/=l;ny/=l;nz/=l
            r,g,b=paintcol(f,s,uu,hit)
            # screen-space normal
            sx=ny*co+nx*si;sz=nx*vf+ny*vs+nz*vu;sy=nz*C+P*(-nx*-co-ny*si)*1.
            # occlusion
            o1,_=field(f+nx*1.2,s+ny*1.2,uu+nz*1.2);o2,_=field(f+nx*2.8,s+ny*2.8,uu+nz*2.8)
            ao=min(1.,max(.25,.30+.42*o1/1.2+.32*o2/2.8))
            if hit==HOT or hit==CORE:
                img[j,i,0]=r;img[j,i,1]=g;img[j,i,2]=b
            else:
                # painterly ramp: warm key from above, cool fill below, soft bands
                k=.60*nz+.16*sz+.20*sy;k=.5+.5*k
                k=.55*k+.45*(smooth(.40,.50,k)*.42+smooth(.66,.74,k)*.40+.18)
                lit=.34+.92*k;lit*=ao
                cr=r*lit;cg=g*lit;cb=b*lit
                fill=(1-k)*.16;cr+=fill*.30;cg+=fill*.34;cb+=fill*.75
                warm=k*k*.05;cr+=warm;cg+=warm*.84;cb+=warm*.42
                gloss=1.
                if hit==DARK:gloss=.35
                elif hit==COPPER:gloss=.8
                # sky band and highlight
                hx=0.;hy=.80;hz=.60;sp=max(0.,(nz*hy+sz*hz)/1.16)
                spec=smooth(.972,.986,sp)*.72*gloss+max(0.,sp)**10*.16*gloss
                if hit==CHROME or hit==BAND:
                    sky=smooth(.12,.32,nz);cr=cr*(.34+.72*sky);cg=cg*(.38+.70*sky);cb=cb*(.50+.60*sky)
                rim=(1-max(0.,sz))**3*.17*(.35+.65*max(0.,nz))
                cr+=spec+rim*.45;cg+=spec+rim*.62;cb+=spec+rim*.92
                # furnace light spilling onto the inside of the bell
                if hit==COPPER and (nx*0+ny*s+nz*uu)<0:
                    q=1-min(1.,max(0.,(-12.-f)/7.5));cr=.55+.55*q;cg=.16+.52*q;cb=.05+.22*q
                img[j,i,0]=cr;img[j,i,1]=cg;img[j,i,2]=cb
            mat[j,i]=hit;dep[j,i]=t;nor[j,i,0]=sx;nor[j,i,1]=nz;nor[j,i,2]=sz
def frame(th,w=330,h=250,px=6.,ss=3,ink=.62):
    W,H=w*ss,h*ss
    img=np.zeros((H,W,3));mat=np.full((H,W),-1,np.int32);nor=np.zeros((H,W,3));dep=np.full((H,W),-99.)
    cast(th,w,h,px,ss,img,mat,nor,dep)
    a=(mat>=0)
    # ink: outer silhouette plus finer lines at depth steps and material seams
    r=ink*px*ss
    from scipy.ndimage import distance_transform_edt as edt
    out=edt(~a);outer=np.clip(r-out+.5,0,1)*(~a)
    dz=np.zeros_like(dep);
    for ax in (0,1):
        d=np.abs(np.roll(dep,1,ax)-dep);dz=np.maximum(dz,np.where(a&np.roll(a,1,ax),d,0))
    seam=np.zeros_like(a)
    for ax in (0,1):
        n=np.roll(mat,1,ax);seam|=(n!=mat)&a&(n>=0)&~((n==HOT)|(mat==HOT)|(n==CORE)|(mat==CORE))
    fire=(mat==HOT)|(mat==CORE);near=edt(~fire)<1.5*px*ss if fire.any() else np.zeros_like(a)
    step=(dz>1.15)&~near&~fire&(edt(a)>.5*px*ss)
    line=np.clip(.30*px*ss-edt(~step)+.5,0,1)*a;thin=np.clip(.15*px*ss-edt(~seam)+.5,0,1)*a*.8
    k=np.maximum(line,thin)[...,None]
    edge=np.array([.125,.10,.155])
    col=np.clip(img,0,1)*(1-k)+edge*k
    col=np.where(a[...,None],col,edge);al=np.maximum(a.astype(float),outer)
    pre=col*al[...,None]
    def down(x):return x.reshape(h,ss,w,ss,-1).mean((1,3))
    A=down(al)[...,0];C=down(pre);C=np.where(A[...,None]>1e-4,C/np.maximum(A,1e-4)[...,None],0)
    return Image.fromarray((np.dstack([C,A])*255+.5).clip(0,255).astype(np.uint8),'RGBA')
if __name__=='__main__':
    out=sys.argv[1];n=[int(x) for x in sys.argv[2].split(',')]
    W=330;H=250;cols=min(4,len(n));sheet=Image.new('RGBA',(W*cols,H*math.ceil(len(n)/cols)),(98,112,140,255))
    for i,v in enumerate(n):
        im=frame(v*math.tau/48);sheet.alpha_composite(im,(i%cols*W,i//cols*H))
    sheet.save(out)
