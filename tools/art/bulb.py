# Nina's bulb: brass screw base, stem, support wires and a coiled filament
# seen through a glass envelope. Lit and unlit, any orientation.
import numpy as np,math,sys
from numba import njit,prange
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt
@njit(cache=True,fastmath=True)
def sm(a,b,x):
    t=min(1.,max(0.,(x-a)/(b-a)));return t*t*(3-2*t)
@njit(cache=True,fastmath=True)
def rad(z):
    if z>.42:return math.sqrt(max(0.,1.-(z-.75)**2)) if z<1.75 else 0.
    t=min(1.,max(0.,(.42-z)/1.02));return .944-(.944-.43)*(t*t*(3-2*t))-.0*t
@njit(cache=True,fastmath=True)
def glass(x,y,z):
    q=math.hypot(x,y)
    if z>.55:return math.sqrt(q*q+(z-.75)**2)-1.
    return max(q-rad(z),-.62-z)*.80
@njit(cache=True,fastmath=True)
def seg(x,y,z,a,b,c,d,e,f,r):
    ux=d-a;uy=e-b;uz=f-c;t=((x-a)*ux+(y-b)*uy+(z-c)*uz)/(ux*ux+uy*uy+uz*uz);t=min(1.,max(0.,t))
    return math.sqrt((x-a-t*ux)**2+(y-b-t*uy)**2+(z-c-t*uz)**2)-r
@njit(cache=True,fastmath=True)
def solid(x,y,z):
    q=math.hypot(x,y);a=math.atan2(y,x)
    # threaded brass: a helix rolled round the barrel
    th=.052*math.cos(tau4(z,a));d=max(q-.425-th,max(z+.52,-1.18-z))*.75;m=0
    e=max(q-.47,abs(z+.55)-.055)
    if e<d:d=e;m=0
    w=min(1.,max(0.,(-1.18-z)/.16));e=max(q-(.37-.20*w),max(z+1.17,-1.36-z))*.8
    if e<d:d=e;m=1
    e=math.sqrt(q*q*1.+((z+1.36)*1.6)**2)-.15
    if e*.7<d:d=e*.7;m=0
    return d,m
@njit(cache=True,fastmath=True)
def tau4(z,a):return z*2*math.pi/.205+a
@njit(cache=True,fastmath=True)
def wire(x,y,z,broken):
    q=math.hypot(x,y)
    d=max(q-.13+.03*z,max(z-.12,-.6-z));m=2                       # glass stem
    e=seg(x,y,z,.05,0.,.05,.44,0.,.66,.030)
    if e<d:d=e;m=3
    e=seg(x,y,z,-.05,0.,.05,-.44,0.,.66,.030)
    if e<d:d=e;m=3
    # coil between the posts, arched, five turns
    u=x/.44
    if abs(x)<.52:
        cz=.66+.24*(1-u*u);cy=0.
        if broken and abs(u-.12)<.16:return d,m
        if broken:cz-=.10*sm(.45,.0,abs(u-.12))
        ph=u*5*math.pi;oy=.115*math.cos(ph);oz=.115*math.sin(ph)
        e=(math.hypot(y-cy-oy,z-cz-oz)-.046)*.42
        e=max(e,(abs(x)-.46)*.6)
        if e<d:d=e;m=4
    return d,m
@njit(cache=True,parallel=True,fastmath=True)
def cast(M,W,H,s,lit,img,al,ids):
    # M rows: right, up, toward-viewer in object space
    for j in prange(H):
        for i in range(W):
            X=(i+.5-W/2)/s;Y=-(j+.5-H/2)/s+.18
            ox=M[0,0]*X+M[1,0]*Y+M[2,0]*4;oy=M[0,1]*X+M[1,1]*Y+M[2,1]*4;oz=M[0,2]*X+M[1,2]*Y+M[2,2]*4+.0
            dx=-M[2,0];dy=-M[2,1];dz=-M[2,2]
            t=0.;ts=-1.;ms=-1
            for n in range(110):
                d,m=solid(ox+dx*t,oy+dy*t,oz+dz*t)
                if d<.003:ts=t;ms=m;break
                t+=d*.8
                if t>8:break
            t=0.;tg=-1.
            for n in range(110):
                d=glass(ox+dx*t,oy+dy*t,oz+dz*t)
                if d<.003:tg=t;break
                t+=d*.9
                if t>8:break
            if tg>=0 and (ts<0 or tg<ts):
                # looking into the envelope
                x=ox+dx*tg;y=oy+dy*tg;z=oz+dz*tg;e=.004
                nx=glass(x+e,y,z)-glass(x-e,y,z);ny=glass(x,y+e,z)-glass(x,y-e,z);nz=glass(x,y,z+e)-glass(x,y,z-e)
                l=math.sqrt(nx*nx+ny*ny+nz*nz)+1e-9;nx/=l;ny/=l;nz/=l
                vx=nx*M[0,0]+ny*M[0,1]+nz*M[0,2];vy=nx*M[1,0]+ny*M[1,1]+nz*M[1,2];vz=nx*M[2,0]+ny*M[2,1]+nz*M[2,2]
                rim=1-max(0.,vz)
                tw=-1.;mw=-1;t=tg;near=9.
                for n in range(150):
                    d,m=wire(ox+dx*t,oy+dy*t,oz+dz*t,not lit)
                    if m==4 and d<near:near=d
                    if d<.004:tw=t;mw=m;break
                    t+=max(.004,d*.8)
                    if t>tg+2.4:break
                    if ts>=0 and t>ts:break
                # distance on screen from the filament centre drives the glow
                cx=M[0,2]*.80;cy=M[1,2]*.80;D=math.hypot(X-cx,(Y-cy)*1.)
                if lit:
                    c0=math.exp(-(D/.62)**2);r=1.;g=.80+.18*c0-.27*rim**2.4;b=.17+.60*c0-.14*rim
                    r-=.10*rim**4
                    h=math.exp(-near/.055)*.75;r+=h*.1;g+=h*(.98-g);b+=h*(.80-b)
                    a=1.
                else:
                    k=.5+.5*vy;r=.36+.22*k-.10*rim;g=.41+.23*k-.10*rim;b=.53+.24*k-.08*rim;a=.93
                if mw>=0:
                    if mw==4:
                        if lit:r,g,b=1.,1.,.93
                        else:r,g,b=.20,.18,.24
                    elif mw==3:
                        if lit:r,g,b=.70,.33,.09
                        else:r,g,b=.24,.24,.32
                    else:
                        if lit:r,g,b=.98,.76,.30
                        else:r,g,b=.50,.55,.66
                # studio window and a bounced crescent
                sx=vx*-.52+vy*.62+vz*.587
                w=sm(.935,.957,sx);w*=1-.85*sm(.028,.0,abs(vx+.50+.22*(vy-.6)))
                r+=w*(1-r)*.92;g+=w*(1-g)*.92;b+=w*(1-b)*.92
                bx=vx*.62+vy*-.44+vz*.10;w=sm(.70,.80,bx)*sm(1.02,.9,rim)*.55
                r+=w*(1-r);g+=w*((.95 if lit else .8)-g);b+=w*((.62 if lit else .95)-b)
                img[j,i,0]=r*a;img[j,i,1]=g*a;img[j,i,2]=b*a;al[j,i]=a;ids[j,i]=10+(mw if mw>=0 else 0)*(1 if mw!=2 else 0)
            elif ts>=0:
                x=ox+dx*ts;y=oy+dy*ts;z=oz+dz*ts;e=.004
                nx=solid(x+e,y,z)[0]-solid(x-e,y,z)[0];ny=solid(x,y+e,z)[0]-solid(x,y-e,z)[0];nz=solid(x,y,z+e)[0]-solid(x,y,z-e)[0]
                l=math.sqrt(nx*nx+ny*ny+nz*nz)+1e-9;nx/=l;ny/=l;nz/=l
                vx=nx*M[0,0]+ny*M[0,1]+nz*M[0,2];vy=nx*M[1,0]+ny*M[1,1]+nz*M[1,2];vz=nx*M[2,0]+ny*M[2,1]+nz*M[2,2]
                k=.5+.5*(vx*-.40+vy*.66+vz*.63)
                if ms==0:
                    r=.42+.62*k;g=.27+.56*k;b=.10+.34*k
                    sp=sm(.90,.97,k);r+=sp*.4;g+=sp*.45;b+=sp*.6
                    q=math.hypot(x,y);groove=sm(.415,.385,q) if z<-.6 else 0.;r*=1-.5*groove;g*=1-.55*groove;b*=1-.4*groove
                    if lit:                                         # lamplight on the collar
                        w=sm(-.95,-.45,z)*.35;r+=w*.6;g+=w*.35
                    else:r=r*.8;g=g*.84;b=b*1.2
                else:r=.10+.26*k;g=.10+.26*k;b=.16+.34*k
                img[j,i,0]=r;img[j,i,1]=g;img[j,i,2]=b;al[j,i]=1.;ids[j,i]=ms
            else:ids[j,i]=-1
def rot(axis_tilt,phi,spin,elev,roll=0.):
    # object axis tilted by axis_tilt toward compass phi, spun about itself, seen from elev above
    ca,sa=math.cos(spin),math.sin(spin);A=np.array([[ca,-sa,0],[sa,ca,0],[0,0,1.]])
    c,s=math.cos(axis_tilt),math.sin(axis_tilt);cp,sp=math.cos(phi),math.sin(phi)
    Z=np.array([[cp,-sp,0],[sp,cp,0],[0,0,1.]]);T=Z@np.array([[c,0,s],[0,1,0],[-s,0,c]])@Z.T
    R=T@A                                             # object -> world (z up, x right, y away)
    ce,se=math.cos(elev),math.sin(elev)
    V=np.array([[1.,0,0],[0,se,ce],[0,-ce,se]])       # rows right, up, toward viewer in world
    r=math.radians(roll);Q=np.array([[math.cos(r),math.sin(r),0],[-math.sin(r),math.cos(r),0],[0,0,1.]])
    return Q@V@R
def frame(M,n=160,lit=True,fill=.30,ink=.020,ss=4):
    W=n*ss;s=W*fill;img=np.zeros((W,W,3));al=np.zeros((W,W));ids=np.full((W,W),-1,np.int32)
    cast(M,W,W,s,lit,img,al,ids)
    a=al>0;out=np.clip(ink*2.0*s-edt(~a)+.5,0,1)*(~a)
    # fine ink between glass, brass and tip, and round the filament
    seam=np.zeros_like(a)
    for ax in (0,1):
        for d in (1,-1):
            o=np.roll(ids,d,ax);seam|=a&(o>=0)&(o!=ids)&((ids<10)!=(o<10)|((ids<10)&(o<10)))
    k=np.clip(ink*.8*s-edt(~seam)+.5,0,1)*a
    coil=ids==14;halo=np.clip(.030*s-edt(~coil)+.5,0,1)*(~coil)*(ids>=10)
    edge=np.array([.135,.095,.13]);hot=np.array([.86,.34,.05]) if lit else np.array([.16,.15,.22])
    C=np.clip(img,0,1);C=C*(1-halo[...,None]*.92)+hot*halo[...,None]*.92*al[...,None]
    C=C*(1-k[...,None])+edge*k[...,None];A=np.maximum(np.maximum(al,k),out);C=C+edge*out[...,None]
    dn=lambda x:x.reshape(n,ss,n,ss,-1).mean((1,3))
    A2=dn(A)[...,0];C2=dn(C);C2=np.where(A2[...,None]>1e-4,C2/np.maximum(A2,1e-4)[...,None],0)
    return Image.fromarray((np.dstack([C2,A2])*255+.5).clip(0,255).astype(np.uint8),'RGBA')
def rocket():
    # Rocket Ride: the booster itself, climbing on a painted flame
    from booster import frame as boost
    n=1500;im=Image.new('RGBA',(n,n),(0,0,0,0));yy,xx=np.mgrid[0:n,0:n].astype(float)
    # plume in booster axes, then everything is turned together
    b=boost(10*math.tau/48,300,300,6.1,3).resize((900,900),Image.LANCZOS)
    a=np.radians(15.);ox,oy=n/2-272,n/2+36;ux,uy=-.985,.17
    u=(xx-ox)*ux+(yy-oy)*uy;v=-(xx-ox)*uy+(yy-oy)*ux
    out=np.zeros((n,n,4))
    for L,w,c in ((300,104,(1.,.36,.06)),(262,86,(1.,.62,.10)),(212,64,(1.,.88,.28)),(150,40,(1.,.99,.86))):
        t=np.clip(u/L,0,1);wave=1+.13*np.sin(t*11+L)*t
        W=w*(1-t**1.55)*(.86+.30*np.sin(t*3.1))*wave;m=np.clip(W-np.abs(v)+.5,0,1)*(u>-22)*(u<L)
        if L==300:
            ink=np.clip(W+13-np.abs(v)+.5,0,1)*(u>-22)*(u<L+18);out[...,:3]=np.array([.135,.095,.13]);out[...,3]=ink
        out[...,:3]=out[...,:3]*(1-m[...,None])+np.array(c)*m[...,None];out[...,3]=np.maximum(out[...,3],m)
    im=Image.fromarray((out*255).clip(0,255).astype(np.uint8),'RGBA')
    im.alpha_composite(b,((n-900)//2+62,(n-900)//2));im=im.rotate(33,Image.BICUBIC,center=(n/2,n/2))
    box=im.getbbox();im=im.crop(box);k=250/max(im.size);im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
    q=Image.new('RGBA',(256,256),(0,0,0,0));q.paste(im,((256-im.width)//2,(256-im.height)//2));return q
def sheet():
    S=Image.new('RGBA',(1152,480),(0,0,0,0))
    for i in range(12):
        p=i*math.tau/12;S.paste(frame(rot(.44,p,p*1.,.36),160),(i%4*160,i//4*160))
    S.paste(frame(rot(.0,0,.18,.10,-24),256,True,.298),(640,0))
    S.paste(frame(rot(.0,0,.18,.10,14),224,False,.292),(656,256))
    S.paste(rocket(),(896,0))
    return S
if __name__=='__main__':
    S=sheet();S.save('bulb.png');S.save('bulb.webp',quality=90,alpha_quality=94,method=6)
    b=Image.new('RGBA',S.size,(66,88,128,255));b.alpha_composite(S);b.save('bulbv.png')
