"""Wall, ramp and ledge textures for the battle arenas (drawn large, then shrunk)."""
import numpy as np,cv2,struct,os
FS=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','filesystem')
def hx(h):return np.array([int(h[i:i+2],16) for i in(0,2,4)],np.float32)
def nz(seed,s,W,H):
    r=np.random.default_rng(seed).random((H,W)).astype(np.float32);k=np.tile(r,(3,3));k=cv2.GaussianBlur(k,(0,0),s);k=k[H:2*H,W:2*W];return (k-k.mean())/(k.std()+1e-6)
K=8
def canvas(w=32,h=32):
    v,u=np.mgrid[0:h*K,0:w*K].astype(np.float32);return (u+.5)/K,(v+.5)/K
def fill(u,c):return np.ones(u.shape+(3,),np.float32)*hx(c)
def m(d,s=.35):return np.clip(.5-d/s,0,1)[...,None]
def put(C,col,w):return C*(1-w)+hx(col)*w
M=[];N={}
def add(name,C):
    N[name]=len(M);h,w=C.shape[:2];M.append(cv2.resize(np.clip(C,0,255),(w//K,h//K),interpolation=cv2.INTER_AREA))
u,v=canvas();n1,n2,n3=nz(1,3,256,256)[...,None],nz(2,12,256,256)[...,None],nz(3,30,256,256)[...,None]
gr=cv2.GaussianBlur(np.tile(np.random.default_rng(4).random((256,256)).astype(np.float32),(1,3)),(0,0),sigmaX=22,sigmaY=1.2)[:,256:512];gr=((gr-gr.mean())/gr.std())[...,None]
def planks(c,wd=8,gap='4a3018',edge=True):
    C=fill(u,c);i=np.floor(v/wd);C=C*(1+.09*np.sin(i*2.7+1)[...,None])+gr*7+n2*4;f=v%wd;C=put(C,gap,m(np.minimum(f,wd-f)-.45));C=C+20*m(abs(f-1.1)-.35)
    for uu in(2.5,18.5):C=put(C,'5b4634',m(np.hypot(u-uu,f-wd/2)-.62))
    return C
add('deck',planks('b98d5d'))
C=planks('8a623c',10.7);C=put(C,'e9dcc2',m(1.4-0*u-v+.0) if 0 else m(v-2.2));add('deckside',C*np.linspace(1.05,.62,256)[:,None,None])
def stripes(a,b,edge='fff8e6',e=2.6,per=16,sl=0):
    k=((u+sl*abs(v-16))%(per*2));C=fill(u,a);C=put(C,b,m(abs(k-per)-per/2) if 0 else (k<per)[...,None].astype(np.float32));C=C+n1*3+n2*5
    return put(C,edge,np.maximum(m(v-e),m(32-e-v))) if e else C
add('ramp',stripes('f0a53a','e08a26'));add('chevron',stripes('ff5a3c','fff2da','fff8e6',2.2,16,1.0))
C=fill(u,'b3772c')+gr*8+n2*5;C=put(C,'ffe9bd',m(v-2.4));C=put(C,'7d4f1c',m(abs(v-3.2)-.4));add('rampside',C*np.linspace(1.06,.7,256)[:,None,None])
C=fill(u,'c4c2bd')+n1*5+n2*7;C=put(C,'8d8b88',m(np.minimum(u%32,32-u%32)-.35));add('conc',C)
C=fill(u,'aaa8a6')+n1*5+n2*8;C=put(C,'f05a3a',m(v-2.6));C=put(C,'6c6a6a',m(abs(v-3.4)-.4));C=put(C,'8a8886',m(np.minimum(u%16,16-u%16)-.3)*.7);add('concside',C*np.linspace(1.05,.72,256)[:,None,None])
C=fill(u,'d2c4aa')+n1*4+n2*6;C=put(C,'fff6e0',m(v-4));C=put(C,'a5957a',m(abs(v-4.6)-.4));C=put(C,'b3a389',m(np.minimum(u%16,16-u%16)-.3));add('step',C)
C=fill(u,'b5a488')+n1*4+n2*6;C=put(C,'fff3d8',m(v-6));add('stepside',C*np.linspace(1.05,.7,256)[:,None,None])
def leaves(seed,base='3f7d34',hi='8cc455',lo='234f24',num=620):
    r=np.random.default_rng(seed);im=np.zeros((256,256,3),np.float32);im[:]=hx(lo)
    for k in range(num):
        t=k/num;c=(hx(lo)*(1-t)+hx(base)*t) if t<.6 else hx(base)*(1-(t-.6)*2.2)+hx(hi)*(t-.6)*2.2;c=c*(.88+.24*r.random());x,y=r.random(2)*256;a=r.random()*180;L=int(9+r.random()*7)
        for ox in(-256,0,256):
            for oy in(-256,0,256):cv2.ellipse(im,(int(x+ox),int(y+oy)),(L,int(L*.5)),a,0,360,[float(q) for q in c],-1,cv2.LINE_AA)
    return im
hd=leaves(3);add('hedge',hd);add('hedgeside',leaves(4)*np.linspace(1.12,.62,256)[:,None,None])
C=hd.copy()
r=np.random.default_rng(8)
for k in range(26):
    x,y=r.integers(0,256),r.integers(56,200);c=[hx('ff8fc0'),hx('ffe06a'),hx('ffffff')][k%3];cv2.circle(C,(int(x),int(y)),8,[float(q) for q in c],-1,cv2.LINE_AA);cv2.circle(C,(int(x),int(y)),3,(250,190,60),-1,cv2.LINE_AA)
C=put(C,'f4ead6',np.maximum(m(v-4.6),m(32-4.6-v)));C=put(C,'b7a68a',np.maximum(m(abs(v-5)-.4),m(abs(v-27)-.4)));add('planter',C)
C=fill(u,'e8dcc4')+n1*3+n2*5;C=put(C,'fffaf0',m(v-4));C=put(C,'b5a68c',m(abs(v-4.6)-.5));C=put(C,'40b2c4',m(abs(v-14)-2.2));C=put(C,'c9b99c',m(np.minimum(u%32,32-u%32)-.4));add('planterside',C*np.linspace(1.04,.72,256)[:,None,None])
for nme,c in(('kred','f05a3a'),('kteal','3fb7b0'),('kyel','f4b740'),('kblu','5a7fc4')):
    C=fill(u,c)+n1*4+n2*8;C=C+16*m(abs(v-16)-7);C=put(C,'fffaf0',np.maximum(m(v-3),m(29-v)));add(nme,C)
    C=fill(u,c)*.82+n2*7;C=put(C,'fffaf0',m(v-2.6));k=(u%32);C=put(C,'fff4dc',m(abs(v-16)-1.3)*.8);add(nme+'s',C*np.linspace(1.08,.66,256)[:,None,None])
for nme,a,b in(('pteal','40b2c4','fff6e6'),('pdark','384058','f2f0ea'),('pgreen','74b04c','fffaec'),('pice','e23c32','f8fbff')):
    k=((u+v)%32)/32;C=fill(u,a);C=put(C,b,(k<.5)[...,None].astype(np.float32))+n1*3;C=C*np.clip(1.08-abs(v-16)/60,0,2)[...,None];add(nme,C)
C=fill(u,'e2ceac')+n1*4+n2*7;br=((np.floor(v/8)%2)*8);C=put(C,'b99f78',np.maximum(m(np.minimum(v%8,8-v%8)-.3),m(np.minimum((u+br)%16,16-(u+br)%16)-.3))*.75);C=put(C,'fff8e8',m(v-3));add('wsand',C*np.linspace(1.05,.66,256)[:,None,None])
C=fill(u,'8b8f9c')+n1*5+n2*8;C=put(C,'5c6070',m(np.minimum(u%32,32-u%32)-.4));C=put(C,'f05a3a',m(abs(v-6)-1.4));C=put(C,'e9e9e6',m(v-2.6));add('wconc',C*np.linspace(1.05,.66,256)[:,None,None])
C=fill(u,'9c6a3c')+gr*8;C=C*.0+fill(u,'c99b63')+gr*7+n2*4;C=put(C,'7a5228',np.maximum(m(np.minimum(u%8,8-u%8)-.45),0));C=put(C,'fff8e8',m(v-3.4));C=put(C,'fff8e8',m(abs(v-20)-1.6));add('wfence',C*np.linspace(1.05,.66,256)[:,None,None])
C=fill(u,'f2f7fc')+n2*3;C=put(C,'2f6fd0',m(v-3));C=put(C,'ffd34e',m(27-v));C=put(C,'b9c7d8',m(np.minimum(u%32,32-u%32)-.5));C=put(C,'c9d6e4',m(abs(v-14)-.5));add('wrink',C*np.linspace(1.02,.84,256)[:,None,None])
for nme,c in(('padb','2f6fd0'),('padr','e0392f')):
    C=fill(u,c)+n2*5+22*m(np.hypot((u%16-8)/1.0,(v-16)/1.4)-5.5,4);C=put(C,'ffffff',np.maximum(m(v-3.2),m(28.8-v)));add(nme,C);C=fill(u,c)*.85+n2*5;C=put(C,'ffffff',m(v-3));C=put(C,'1b2440',m(np.minimum(u%16,16-u%16)-.45)*.6);add(nme+'s',C*np.linspace(1.08,.66,256)[:,None,None])
C=fill(u,'f6fbff')+n2*4+n3*5;add('snow',C)
C=fill(u,'a8cfee')+n1*4+n2*8;br=((np.floor(v/10.67)%2)*10);C=put(C,'e9f6ff',np.maximum(m(np.minimum(v%10.667,10.667-v%10.667)-.6),m(np.minimum((u+br)%21.33,21.33-(u+br)%21.33)-.6)));C=put(C,'ffffff',m(v-4-.9*np.sin(u*.59)));add('snowside',C*np.linspace(1.03,.78,256)[:,None,None])
add('plain',fill(u,'ffffff')+n2*3-14*m(np.minimum(np.minimum(u,32-u),np.minimum(v,32-v))-1.2))
C=planks('b5653a',8,'5a2c18');add('stage',C)
C=fill(u,'27356e')+n2*4
for k in range(-1,3):
    x0=k*16;tri=np.maximum(abs(u-(x0+8))*.95+(v-4)*.62-7.5,3-v);cc=['ff5a3c','ffd34e','3fb7b0'][k%2];C=put(C,cc,m(tri))
C=put(C,'fff4d8',m(v-3));add('stageside',C*np.linspace(1.05,.7,256)[:,None,None])
# crowd: rows of little people, seats between them
U,V=canvas(64,64);C=np.ones(U.shape+(3,),np.float32)*hx('2c3868');r=np.random.default_rng(12);sk=['f0b88e','e2a077','c98a5e','8c5a3a','f6cba6'];sh=['e0392f','f4b740','2f6fd0','f6f2e6','3fb7b0','e58aa6','7c4fd0','60b85a','20294c'];ha=['3a2418','6b4022','d9a441','1c1412','a9a9ad','8a3a1c']
for row in range(5):
    y0=row*12.8+1;C=put(C,'1b2446',m(abs(V-(y0+11.9))-.9))
    for s in range(7):
        x0=(s+.5)*64/7+(row%2)*4.2;b=r.random()
        if b<.12:continue
        for ox in(-64,0,64):
            X=U-(x0+ox)-(r.random()-.5)*0;C=put(C,sh[(s*5+row*7+s*row)%9],m(np.maximum(abs(X)-3.3+np.clip(y0+6.5-V,0,2)*.5,np.maximum(y0+5.4-V,V-(y0+11.6)))))
            C=put(C,sk[(s*3+row)%5],m(np.hypot(X,V-(y0+3.7))-2.25));C=put(C,ha[(s+row*4)%6],m(np.maximum(np.hypot(X,V-(y0+3.2))-2.5,V-(y0+3.0))))
            if (s*7+row*3)%5==0:C=put(C,sh[(s+row*2)%9],m(np.maximum(abs(X+3.4)-.75,abs(V-(y0+3.6))-2.6)))
add('crowd',C)
u,v=U,V=canvas()
C=fill(u,'39456f')+0;C=put(C,'566394',m(np.minimum(v%16,16-v%16)-.6));C=put(C,'2a3458',m(np.minimum(u%16,16-u%16)-.4));add('dark',C)
def rgba16(c):
    c=np.clip(np.round(c*31/255),0,31).astype(np.uint16);return (c[...,0]<<11|c[...,1]<<6|c[...,2]<<1|1).astype('>u2')
BAY=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]],np.float32)/16-.47
def quant16(t,dith=9.,it=12):
    h,w=t.shape[:2];cv2.setRNGSeed(1);px=t.reshape(-1,3).astype(np.float32)
    if len(np.unique(np.round(px/3),axis=0))<=16:
        c=np.unique(np.round(px/3),axis=0)*3
    else:_,_,c=cv2.kmeans(px,16,None,(cv2.TERM_CRITERIA_EPS+cv2.TERM_CRITERIA_MAX_ITER,it,.4),1,cv2.KMEANS_PP_CENTERS)
    d=(np.tile(BAY,(h//4+1,w//4+1))[:h,:w,None]*dith);p=(t+d).reshape(-1,3);ix=np.argmin((c*c).sum(1)-2*p@c.T,1).reshape(h,w).astype(np.uint8);q=np.zeros(16,'>u2');q[:len(c)]=rgba16(c);return q,ix,c.astype(np.float32)
def pack(ix):return (ix[:,0::2]<<4|ix[:,1::2]).astype(np.uint8).tobytes()
def wave():  # tileable ripple highlights for the moving water surface
    r=np.random.default_rng(21);y,x=np.mgrid[0:128,0:128]/128*2*np.pi;p=r.random((9,2))*128;d=np.full((128,128),9e9)
    Y,X=np.mgrid[0:128,0:128];X=X+7*np.sin(y*2)+4*np.sin(x*3+1);Y=Y+7*np.sin(x*2+2)+4*np.sin(y*3);D=[]
    for a,b in p:
        dx=abs(X-a)%128;dy=abs(Y-b)%128;D.append(np.hypot(np.minimum(dx,128-dx),np.minimum(dy,128-dy)))
    D=np.sort(np.array(D),0);e=np.exp(-((D[1]-D[0])/5.5)**1.4);a=cv2.resize(e.astype(np.float32),(32,32),interpolation=cv2.INTER_AREA);ix=np.clip(np.round(a/a.max()*15),0,15).astype(np.uint8);open(FS+'/arena/wave.bin','wb').write(pack(ix))
def write():
    wave()
    os.makedirs(FS+'/arena',exist_ok=True);o=struct.pack('>4I',len(M),0,0,0);t=b'';b=b'';off=16+len(M)*8;off=(off+15)&~15;base=off
    for a in M:
        q,ix,_=quant16(a,6.);t+=struct.pack('>IHH',base+len(b),a.shape[1],a.shape[0]);b+=q.tobytes()+pack(ix)
    open(FS+'/arena/mat.bin','wb').write((o+t).ljust(base,b'\0')+b);return len(b)
if __name__=='__main__':
    print(write(),N);S=np.zeros((4*140,9*140,3),np.float32)+90
    for i,a in enumerate(M):
        z=cv2.resize(np.clip(a,0,255),(132,132),interpolation=cv2.INTER_NEAREST);y,x=i//9*140,i%9*140
        if y+132<=S.shape[0]:S[y:y+132,x:x+132]=z
    cv2.imwrite('/tmp/mats.png',S[...,::-1])
