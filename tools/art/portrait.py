from poses import *
from PIL import ImageDraw,ImageFilter
def hero():
    pelvis=V(-3.4,0,3.4);chest=V(2.0,0,8.2)
    T=[(-1.2,0) for k in range(7)]
    return build(pelvis,chest,0,[(V(-1.5,-2.4,0),.4),(V(-1.5,2.4,0),.4)],[(V(4.0,-1.3,0),1.),(V(4.0,1.3,0),1.)],chest+V(2.6,0,5.0),.02,T,mouth=0,ear=.02,squint=.07)
def whisk(im,q,th,w,h,px,ox,oy,P=.12,sc=3):
    # fine white whiskers and brows, drawn over the render in its projection
    C=math.sqrt(1-P*P);si,co=math.sin(th),math.cos(th);H=q.head
    def scr(x,y,z):
        x,y,z=x*HS,y*HS,z*HS;c,n=math.cos(H[3]),math.sin(H[3]);x,z=x*c-z*n,x*n+z*c
        f,s,u=H[0]+x,H[1]+y,H[2]+z;return ((s*co+f*si+ox)*px*sc,(P/C*(s*si-f*co)-u+oy)*px*sc)
    lay=Image.new('RGBA',(w*sc,h*sc),(0,0,0,0));d=ImageDraw.Draw(lay)
    for side in(-1,1):
        for j,(z0,z1,l) in enumerate([(-.75,-.1,5.0),(-1.05,-1.2,5.5),(-1.4,-2.4,4.9)]):
            pts=[scr(2.9-1.7*t*t,side*(1.35+l*t),z0+(z1-z0)*t-.5*t*(1-t)) for t in np.linspace(0,1,16)]
            for col,wd in(((25,18,36,150),.17),((255,255,255,255),.10)):
                for a in range(15):d.line([pts[a],pts[a+1]],fill=col,width=max(1,int(wd*px*sc*(1-.6*a/15))),joint='curve')
        for y0 in(.62,.95,1.25):
            x,y=scr(3.75,side*y0,-1.25+.25*(y0-.62));r=.10*px*sc;d.ellipse((x-r,y-r,x+r,y+r),fill=(60,48,66,220))
    def stroke(P_,wd,col):
        a=[scr(*p) for p in P_]
        for i in range(len(a)-1):d.line([a[i],a[i+1]],fill=col,width=int(wd*px*sc))
        for p in (a[0],a[-1]):
            r=wd*px*sc/2;d.ellipse((p[0]-r,p[1]-r,p[0]+r,p[1]+r),fill=col)
    dark=(66,40,52,255);stroke([(4.05,0,-.75),(4.02,0,-1.02),(3.9,0,-1.42)],.13,dark)
    for side in(-1,1):stroke([(3.92-.30*t**2,side*1.12*t,-1.42-.62*math.sin(math.pi*t*.62)+.16*t) for t in np.linspace(0,1,18)],.13,dark)
    im.alpha_composite(lay.resize((w,h),Image.LANCZOS));return im
def badge(cat,n=256,sc=4):
    # a gold medallion in Matty's blue; the cat leans out over the rim
    N=n*sc;yy,xx=np.mgrid[0:N,0:N].astype(float)/sc;cx,cy=n/2,n*.545;R=n*.415;r=np.hypot(xx-cx,yy-cy);a=np.arctan2(yy-cy,xx-cx)
    img=np.zeros((N,N,4));lit=.5-.5*np.cos(a+.9)*0-.5*np.sin(a+.6)
    aa=lambda e:np.clip(e*sc+.5,0,1)[...,None]
    def lay(mask,col):
        img[...,:3]=img[...,:3]*(1-mask)+col*mask;img[...,3:]=np.maximum(img[...,3:],mask)
    V3=lambda *c:np.array(c)/255
    lay(aa(R-r),V3(34,22,40)*np.ones((N,N,3)))
    g=(.55+.5*lit)[...,None];band=np.clip(1-abs(r-(R-n*.030))/(n*.026),0,1)[...,None]
    lay(aa(R-n*.012-r),np.clip(V3(214,140,32)*g*1.0+V3(255,226,130)*band*(.25+.65*lit[...,None]),0,1))
    lay(aa(R-n*.058-r),V3(34,22,40)*np.ones((N,N,3)))
    q=np.clip(np.hypot(xx-cx+n*.04,yy-cy+n*.10)/R,0,1)[...,None];rays=(.5+.5*np.sign(np.sin(a*9+.4)))[...,None]*.10*np.clip(q*1.3,0,1)
    lay(aa(R-n*.068-r),np.clip(V3(150,200,255)*(1-q)+V3(38,62,170)*q+rays,0,1))
    B=Image.fromarray((img*255).clip(0,255).astype(np.uint8),'RGBA')
    big=cat.resize((N,N),Image.LANCZOS);c=np.array(big).astype(float)
    # below the middle he stays inside the ring; above it, ears and whiskers are free
    inside=np.clip((R-n*.066-r)*sc+.5,0,1);free=np.clip((cy+n*.12-yy)*sc/6,0,1);c[...,3]*=np.maximum(inside,free)
    B.alpha_composite(Image.fromarray(c.astype(np.uint8),'RGBA'));return B.resize((n,n),Image.LANCZOS)
if __name__=='__main__':
    q=hero();th=math.radians(154);px=18.6;w=h=288;ox=7.75-math.sin(th)*q.head[0];oy=q.head[2]+7.2
    im=frame(q,th,w,h,px,3,ink=.26,P=.12,ox=ox,oy=oy,ground=False,crease=2.2);im=whisk(im,q,th,w,h,px,ox,oy);badge(im).save(sys.argv[1])
