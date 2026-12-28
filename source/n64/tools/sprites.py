import sys; sys.path.insert(0,'/home/claude/lk64/tools')
from common import *
I=lambda n:Image.open(EX+'img/'+n+'.png').convert('RGBA'); U=lambda n:Image.open(EX+'ui/'+n+'.png').convert('RGBA'); S=lambda n:Image.open(EX+'show/'+n+'.png').convert('RGBA')
os.makedirs(OUT+'bb',exist_ok=True); os.makedirs(OUT+'sky',exist_ok=True); os.makedirs(OUT+'pic',exist_ok=True)
def prop(name,im,n=2,w=64,thr=110):
    a=im.width/im.height; write_bb(f'{OUT}bb/{name}.bb',[im],(-a/2,a/2,0,1),w,n,thr)
big=['pine','gum','palm','wheel','crane','tower','beacon','villa','lemon','slide','house']
kinds=['pine','bush','gum','palm','apple','vine','hut','shade','stall','rail','lamp','wheel','crane','tower','boat','house','penguin','berry','kite','crate','hoop','flower','footy','beacon','turn','kennel','washing','shed','pickets','tennis','kibble','pool','slide','lemon','villa','wheelie','bounce']
for k in kinds: prop(k,I(k),4 if k in big else 2)
im=U('post');write_bb(OUT+'bb/post.bb',[im],(-6/26,6/26,-2/26,28/26),32,1)
im=U('goal');write_bb(OUT+'bb/goal.bb',[im],(-5/150,5/150,-1/150,151/150),32,2)
# HUD / item icons, 32x32
def icon(name,ims,w=32,n=1,ext=(-.5,.5,-.5,.5),thr=110):
    q=[]
    for i in ims:
        s=max(i.size);c=Image.new('RGBA',(s,s));c.paste(i,((s-i.width)//2,(s-i.height)//2));q.append(c)
    # chunk height for w=32 is 64 so a 32x32 icon is written as a plain 32x32 frame
    fr=[premul_resize(i,(w,w)) for i in q];pal,ix=ci8(fr,thr)
    with open(f'{OUT}bb/{name}.bb','wb') as f:
        f.write(struct.pack('>4H4f',w,w,len(ix),2048//w,*ext)+b'\0'*8+pal.tobytes())
        for i in ix:f.write(i.tobytes())
for k in range(25): icon(f'gear{k}',[I(f'gear{k}')])
icon('gear23b',[I('tennis')]); icon('coin',[I(f'coin{i}') for i in range(8)]); icon('punt',[I(f'punt{i}') for i in range(8)]); icon('punr',[I(f'punr{i}') for i in range(8)])
d=[]
for i in range(4):
    a=I(f'disc{i}');d.append(a)
icon('disc',d)
write_bb(OUT+'bb/hoopg.bb',[I(f'hoop{i}') for i in range(4)],(-20,20,-5,35),64,2,90)
write_bb(OUT+'bb/pick.bb',[I(f'pick{i}') for i in range(4)],(-18,18,-8,28),64,2,150)
# faces: normal + blink
sets=json.load(open(EX+'sets.json'))
for k in range(len(sets)):
    write_bb(f'{OUT}bb/face{k}.bb',[I(f'face{k}'),I(f'blink{k}')],(-.5,.5,0,1),64,2,120,crop=False)
# attractions per course
import glob
for c in range(16):
    for ty,ext,n,w in [('target',(-65,65,-6,106),4,64),('side',(-65,65,-6,106),2,64),('wheel',(-75,75,-6,144),4,64),('tram',(-65,65,-6,106),2,64),('jet',(-85,85,-6,106),2,64)]:
        fs=sorted(glob.glob(f'{EX}show/{c}_{ty}_*.png'))
        if fs: write_bb(f'{OUT}bb/s{c}_{ty}.bb',[Image.open(f) for f in fs],ext,w,n if ty!='target' or c in(1,5,6) else 2,100)
    # arches: split into left/right halves so each half is 64 texels wide
    for ty,ext in [('frame',(-85,85,-6,106)),('span',(-100,100,-8,112))]:
        f=f'{EX}show/{c}_{ty}_0.png'
        if not os.path.exists(f) or (ty=='frame' and c in(2,7)) or (ty=='span' and c==14): continue
        ims=[Image.open(f'{EX}show/{c}_{ty}_{j}.png').convert('RGBA') for j in range(2)]
        al=np.asarray(ims[0])[...,3]>100; ys=np.where(al.any(1))[0]; xs=np.where(al.any(0))[0]
        x0=min(xs[0],ims[0].width-1-xs[-1]);b=(x0,ys[0],ims[0].width-x0,ys[-1]+1); sx=(ext[1]-ext[0])/ims[0].width
        half=[]
        for q in ims:
            q=q.crop(b);m=q.width//2;half+=[q.crop((0,0,m+1,q.height)),q.crop((m-1,0,q.width,q.height))]
        e=(ext[0]+b[0]*sx,ext[0]+b[2]*sx,ext[3]-b[3]*sx,ext[3]-b[1]*sx)
        write_bb(f'{OUT}bb/s{c}_{ty}.bb',half,e,64,2,100,crop=False)
for n in('day','night'):
    q=I(f'gantry_{n}');m=q.width//2
    write_bb(f'{OUT}bb/gantry_{n}.bb',[q.crop((0,0,m+1,q.height)),q.crop((m-1,0,q.width,q.height))],(-85,85,-3,77),64,3,110,crop=False)
# skies: wrapping 1024x96 bands
pan=Image.open(SRC+'kart/panorama.webp').convert('RGB');bands=[0,160,308,445,579,724]
for j in range(5):
    b=pan.crop((0,bands[j]+2,2172,bands[j+1]-2)); W=1024+56;b=b.resize((W,96),Image.LANCZOS);a=np.asarray(b,np.float32)
    o=a[:,:1024].copy();f=np.linspace(0,1,56)[None,:,None];o[:,:56]=a[:,1024:1080]*(1-f)+a[:,:56]*f
    write_ci8(f'{OUT}sky/{j}.ci8',Image.fromarray(o.astype(np.uint8)),dither=True)
st=I('stadium').resize((2048,64),Image.LANCZOS); write_ci8(OUT+'sky/stadium.ci8',Image.fromarray(np.concatenate([np.asarray(st.convert('RGB'))[:,i*32:i*32+32] for i in range(64)],0)))
# postcards
for i in range(16):
    sh=Image.open(SRC+f'kart/{"coast" if i<8 else "city"}.webp').convert('RGB');cw,ch=sh.width/4,sh.height/2
    x=(i%4)*cw;y=(i%8//4)*ch;w=cw-6;h=w*3/4;top=y+ch*.54-h/2
    write_ci8(f'{OUT}pic/{i}.ci8',sh.crop((int(x+3),int(top),int(x+3+w),int(top+h))).resize((160,120),Image.LANCZOS),dither=False)
def full(name,im,dither=True): write_ci8(f'{OUT}pic/{name}.ci8',im.resize((320,240),Image.LANCZOS),dither=dither)
gd=Image.open(SRC+'kart/gridDusk.webp').convert('RGB');full('title',gd.crop((210,0,1462,941)))
p=U('paddock').convert('RGB');full('paddock',p.crop((160,0,1120,720)))
full('hill',Image.open(SRC+'kart/hillEnd.webp').convert('RGB').crop((210,0,1462,941)))
# title pieces -> png for mksprite
os.makedirs('/home/claude/lk64/assets',exist_ok=True)
def out(n,im,size):Image.fromarray(premul_resize(im,size)).save(f'/home/claude/lk64/assets/{n}.png')
mq=I('marquee');out('logo',mq,(240,71));out('logos',mq,(112,33))
for id in(6,1):
    ims=[I(f'cover{id}_{f}') for f in range(4)]
    for f in range(2):out(f'cover{id}_{f}',ims[f],(136,101))
out('cover16',I('cover16'),(124,111))
for n in('gold','cyan','white'):out('btn_'+n,U('btn_'+n),(140,34))
for i in range(4):out(f'light{i}',U(f'light{i}'),(134,42))
# soft particles
y,x=np.mgrid[0:32,0:32];r=np.hypot(x-15.5,y-15.5)/15.5
g=np.clip(1-r,0,1);g=(g**1.6*255).astype(np.uint8);Image.fromarray(g).save('/home/claude/lk64/assets/glow.i8.png')
s=np.clip((1-r)*2.2,0,1);Image.fromarray((s*255).astype(np.uint8)).save('/home/claude/lk64/assets/shadow.i8.png')
print('sprites ok')
# footy players: rows Lu, Harry, Bessica. columns stand, run, kick, cheer / ready, run, spoil, jump
for nm,sh in(('kicker','setShot'),('field','fielders')):
    im=Image.open(SRC+f'kart/{sh}.webp').convert('RGBA');W=im.width/4;H=im.height/3
    for r in range(3):
        fr=[im.crop((int(c*W)+4,int(r*H)+3,int(c*W)+4+int(W)-8,int(r*H)+3+int(H)-6)) for c in range(4)];a=fr[0].width/fr[0].height
        write_bb(f'{OUT}bb/{nm}{r}.bb',fr,(-a/2,a/2,0,1),64,3,110,crop=False)
print('players ok')

import cairocffi as cairo
for c in range(16):
    P=json.load(open(f'{EX}ground/t{c}.json'))['path'];K=4;su=cairo.ImageSurface(cairo.FORMAT_ARGB32,64*K,64*K);x=cairo.Context(su);x.set_line_join(cairo.LINE_JOIN_ROUND)
    for w,col in((5.6,(0,0,0,1)),(2.3,(1,1,1,1))):
        for i in range(0,len(P),16):x.line_to((32+(P[i][0]-1024)/2048*70)*K,(32+(P[i][1]-1024)/2048*70)*K)
        x.close_path();x.set_line_width(w*K);x.set_source_rgba(*col);x.stroke()
    a=np.ndarray((64*K,64*K,4),np.uint8,su.get_data()).astype(np.float32);a=cv2.resize(a,(64,64),interpolation=cv2.INTER_AREA);al=a[...,3];lum=np.where(al>1,a[...,0]/np.maximum(al,1),0)
    (np.clip(np.round(lum*15),0,15).astype(np.uint8)<<4|np.clip(np.round(al/255*15*np.where(lum<.3,.8,1)),0,15).astype(np.uint8)).tofile(f'{OUT}track/{c}.map')
print('maps ok')
