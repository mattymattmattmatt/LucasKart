"""Draws the battle items, balloons and balaclava views, and writes them as game billboards."""
import sys,ctypes,os;sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import numpy as np
from PIL import Image,ImageDraw
L=ctypes.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sdf.so'));F=ctypes.c_float
def draw(o,a=(0,0,0),col=(1,1,1),zoom=1.08,c=(0,0),S=384):
    b=np.zeros((S,S,4),np.uint8);L.render(o,F(a[0]),F(a[1]),F(a[2]),*[F(v) for v in col],F(zoom),F(c[0]),F(c[1]),S,S,b.ctypes.data_as(ctypes.c_void_p));return Image.fromarray(b,'RGBA')
def ball(k):return draw(0,(.35+k*np.pi/4,.5,.2),zoom=1.0)
def soap():return draw(1,(-.72,-.45,.0),zoom=.98,c=(0,.16))
def choc():return draw(2,(.18,.42,.42),zoom=1.16)
def can():return draw(3,(-.38,.12,-.22),zoom=1.02)
def shoe():return draw(4,(-.26,-.38,-.05),zoom=1.03,c=(0,-.04))
def mask(y=0.35,x=-.06):return draw(5,(x,y,0),zoom=1.02,c=(0,-.06))
BC=[(1.0,.76,.12),(.10,.80,.98),(.25,.86,.42),(1.0,.42,.76)]
def balloon(i):
    im=draw(6,(0,.0,.0),BC[i],zoom=1.0,c=(0,-.05));return im

FS=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','filesystem')
CHIN=[31,28,27,28,28,27,28,29,29,26,29,28,26,27,28,28,24,28,27,27,28,28,29,28,28,27]
def frame(s,f): return np.fromfile(f'{FS}/kart/{s}.bin',np.uint8,4096,offset=f*4096).reshape(64,64)
def head(s,f):
    """where the head is in one kart picture: centre x, top row, width, height"""
    d=frame(s,f)>0;top=int(np.where(d[:,6:58].sum(1)>=3)[0][0]);rows=d[top+2:top+11]
    a,b=[],[]
    for r in rows:
        k=np.where(r[4:60])[0]+4
        # the head is the run of pixels nearest the middle, so a spoiler or mirror on the same row is ignored
        if not len(k):continue
        g=np.split(k,np.where(np.diff(k)>1)[0]+1);g=max(g,key=len);a.append(g[0]);b.append(g[-1])
    x0,x1=np.percentile(a,25),np.percentile(b,75);h=CHIN[s]-top;w=min(max(x1-x0+1,h*.78),h*1.12);return (x0+x1+1)/2,top,w,h
def maskbox(cx,top,w,h,v=0):  # picture rectangle that puts the knitted head over the real one
    a=2*np.pi*v/48;W=w*1.52+1+abs(np.sin(a))*1.5;cx+=np.sin(a)*w*.10;return cx-W/2,top-1.8,cx+W/2,top+h*1.27+.5
def small(im,w,h):return im.convert('RGBa').resize((w,h),Image.LANCZOS).convert('RGBA')
def write32(path,ims,ext):  # one 32 x 32 texture per frame
    from common import ci8
    fr=[np.asarray(small(i,32,32)) for i in ims];pal,ix=ci8(fr,110)
    import struct
    open(path,'wb').write(struct.pack('>4H4f',32,32,len(ix),32,*ext)+b'\0'*8+pal.tobytes()+b''.join(i.tobytes() for i in ix))
if __name__=='__main__':
    from common import write_bb
    A=(-.5,.5,-.5,.5);O=FS+'/bb/'
    B=[ball(k) for k in range(8)]
    for n,im in(('bi0',B[0]),('bi2',soap()),('bi3',choc()),('bi4',can()),('bi5',shoe()),('bi6',mask())):write32(O+n+'.bb',[im],A)
    write_bb(O+'bball.bb',B,A,w=64,n=2,crop=False);write_bb(O+'bsoap.bb',[soap()],A,w=64,n=2)
    bl=[]
    for i in range(4):
        c=Image.new('RGBA',(256,512),(0,0,0,0));D=ImageDraw.Draw(c);D.line([(128,250),(122,320),(133,390),(128,505)],fill=(250,250,255,255),width=11,joint='curve');m=balloon(i).resize((256,256),Image.LANCZOS);c.alpha_composite(m,(0,4));bl.append(c)
    write_bb(O+'bloon.bb',bl,(-4.4,4.4,0,17.6),w=32,n=1,crop=False)
    M=[mask(np.pi*2*k/16,-.12) for k in range(16)];write32(O+'bmask.bb',M,A)
    q=bytearray()
    for s in range(26):
        for f in range(144):
            cx,t,w,h=head(s,f);x0,y0,x1,y1=maskbox(cx,t,w,h,f%48);q+=bytes(int(np.clip(round(v*4)+16,0,255)) for v in(x0,y0,x1,y1))
    open(FS+'/kart/heads.bin','wb').write(bytes(q));print(len(q))
    S=Image.new('RGB',(13*132,8*132),(70,90,120))
    for s in range(26):
        for j,v in enumerate((0,12,18,24)):
            d=frame(s,v);p=np.fromfile(f'{FS}/kart/{s}.pal','>u2')[:256].astype(int)[d];im=Image.fromarray(np.stack([(p>>11&31)*255//31,(p>>6&31)*255//31,(p>>1&31)*255//31,(d>0)*255],-1).astype(np.uint8),'RGBA').resize((128,128),Image.NEAREST)
            x0,y0,x1,y1=maskbox(*head(s,v),v);m=small(M[round((v-24)/3)%16],32,32).resize((int((x1-x0)*2),int((y1-y0)*2)),Image.BILINEAR);im.alpha_composite(m,(max(0,int(x0*2)),max(0,int(y0*2))));S.paste(im,(s%13*132,(s//13*4+j)*132),im)
    S.save('/tmp/masks.png')
