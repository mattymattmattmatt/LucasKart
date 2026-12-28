from bud import *
# ---- gallop ----  p runs once per stride: hind feet push, stretch, fore feet
# land, gather. A planted paw travels straight back along the ground.
def foot(p,t0,dur,front,back,lift,side,tuck=0):
    u=(p-t0)%1
    if u<dur:
        k=u/dur;return V(lerp(front,back,k),side,0),lerp(.35,1.75,k)
    k=(u-dur)/(1-dur);e=ease(min(1,k*1.18))
    z=lift*math.sin(math.pi*min(1,k*1.02))**.9
    return V(lerp(back,front,e)+tuck*math.sin(math.pi*k),side,max(0,z)),lerp(1.9,.05,ease(min(1,k*1.15)))+.55*math.sin(math.pi*k)*(k<.9)
def gallop(p):
    flex=math.cos(tau*(p-.84));bob=math.cos(tau*2*(p-.34)-.3)*.22
    air=max(0,math.sin(tau*(p-.20)/.46*.5)) if .20<p<.43 else 0
    gath=max(0,math.sin(math.pi*(p-.72)/.27)) if .72<p<.99 else 0
    lift=.75*air+.95*gath
    L=8.9-2.3*flex
    root=6.9+lift-.25*max(0,-flex)
    pelvis=V(-L/2-.3*flex,0,root+.55-.25*flex+bob*.4);chest=V(L/2-.2*flex,0,root+.35+.35*math.sin(tau*(p-.62)))
    arch=.62*max(0,flex)-.12+.35*min(0,flex)
    H=[foot(p,.98,.22,1.8,-9.8,3.2,-1.6),foot(p,.045,.22,2.4,-9.2,3.2,1.6)]
    F=[foot(p,.44,.20,10.2,-.6,3.3,-1.35),foot(p,.51,.20,10.8,0.,3.3,1.35)]
    for L_ in(H,F):
        for i,(v,t) in enumerate(L_):
            if v[2]>0:L_[i]=(v+V(0,0,lift*.75),t)
    head=chest+V(5.1-.3*flex,0,1.75+.32*math.sin(tau*(p-.45)))
    n=7;tail=[]
    for i in range(n):
        k=i/(n-1);tail.append((.30+.62*k+.55*math.sin(tau*(p-.15*i)+.3)*(.3+.7*k)+.75*k*k,1.0*math.sin(tau*(p-.10*i)+.8)*(.30+.70*k)))
    return build(pelvis,chest,arch,H,F,head,-.08-.05*flex,tail,ear=.62)
# ---- pounce ---- crouch, spring, reach, pounce down, land it, then two scuffles
def pounce(i):
    T=lambda base,curl,w=0:[(base+curl*k/6,w*math.sin(k*.9)) for k in range(7)]
    lvl=lambda f,s,u,t:(V(f,s,u),t)
    if i==0:
        pelvis=V(-3.6,0,4.5);chest=V(4.2,0,4.15)
        return build(pelvis,chest,.35,[lvl(-1.6,-1.8,0,.35),lvl(-1.2,1.8,0,.35)],[lvl(5.2,-1.5,0,.5),lvl(6.2,1.5,0,.5)],chest+V(4.7,0,1.3),.02,T(.15,1.2,.3),ear=.62)
    if i==1:
        pelvis=V(-3.4,0,5.9);chest=V(3.9,0,10.2)
        return build(pelvis,chest,.1,[lvl(-7.0,-1.6,0,1.6),lvl(-6.4,1.6,0,1.6)],[lvl(11.5,-4.0,12.0,-.9),lvl(12.2,4.0,13.0,-.9)],chest+V(3.7,0,2.9),.30,T(-.55,1.5,.2),mouth=.5,ear=.35,reach=1.12)
    if i==2:
        pelvis=V(-4.6,0,6.6);chest=V(4.6,0,9.0)
        return build(pelvis,chest,-.15,[lvl(-11.2,-1.7,2.6,2.1),lvl(-10.4,1.7,2.0,2.1)],[lvl(13.6,-4.6,10.6,-.7),lvl(14.2,4.6,11.6,-.7)],chest+V(4.2,0,2.3),.12,T(.25,.9,.3),mouth=.9,ear=.4,reach=1.18)
    if i==3:
        pelvis=V(-3.9,0,8.9);chest=V(4.2,0,7.8)
        return build(pelvis,chest,.5,[lvl(-7.4,-2.0,4.2,1.6),lvl(-6.6,2.0,3.7,1.6)],[lvl(12.4,-4.4,4.6,-.1),lvl(13.0,4.4,5.6,-.1)],chest+V(4.3,0,1.7),-.22,T(.95,1.1,.3),mouth=1.,ear=.55,reach=1.15)
    if i==4:
        pelvis=V(-3.0,0,7.0);chest=V(3.4,0,5.4)
        return build(pelvis,chest,.9,[lvl(-2.6,-2.0,1.2,.6),lvl(-2.0,2.0,.8,.6)],[lvl(8.4,-3.6,0,.4),lvl(9.0,3.6,0,.4)],chest+V(4.2,0,1.9),-.18,T(1.1,.9,.2),mouth=.8,ear=.7,fluff=1.3)
    k=1 if i==5 else -1
    pelvis=V(-2.7,0,5.3);chest=V(2.9,.35*k,7.2)
    F=[lvl(8.0,-2.8,1.6,.3),lvl(10.2,4.4,11.6,-1.)] if i==5 else [lvl(10.2,-4.4,11.6,-1.),lvl(8.0,2.8,1.6,.3)]
    return build(pelvis,chest,.7,[lvl(-2.0,-2.2,0,.5),lvl(-1.5,2.2,0,.5)],F,chest+V(3.7,.3*k,2.3),-.05,T(1.15,.5,.55*k),mouth=.8,ear=.8,fluff=1.5,headYaw=-.18*k,reach=1.15)
if __name__=='__main__':
    kind=sys.argv[1];out=sys.argv[2];ths=[float(x) for x in sys.argv[3].split(',')];ids=[int(x) for x in sys.argv[4].split(',')];px=float(sys.argv[5]) if len(sys.argv)>5 else 6.
    w=int(40*px);h=int(29*px);sheet=Image.new('RGBA',(w*len(ids),h*len(ths)),(96,120,150,255))
    for r,th in enumerate(ths):
        for c,i in enumerate(ids):
            q=gallop(i/10) if kind=='g' else pounce(i)
            sheet.alpha_composite(frame(q,math.radians(th),w,h,px,2,ground=kind=='g'),(c*w,r*h))
    sheet.convert('RGB').save(out)
