#!/usr/bin/env python3
"""Half-size scenery and skies for the three and four player views, where everything is drawn at half scale anyway.
One 2 KB texture load per picture instead of two to four, and a cleaner result than shrinking on the console."""
import glob,os,struct,sys
import numpy as np
from PIL import Image
FS=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','filesystem')
def rgba(pal,px):
    c=pal[px].astype(np.float32);return np.stack([(c.astype(int)>>11&31)*255/31,(c.astype(int)>>6&31)*255/31,(c.astype(int)>>1&31)*255/31,(c.astype(int)&1)*1.0],-1)
def shrink(a,w,h):  # area average, colour weighted by coverage
    H,W=a.shape[:2];p=a.copy();p[...,:3]*=p[...,3:4]
    def ax(m,n,axis):
        L=m.shape[axis];out=[]
        for i in range(n):
            lo,hi=i*L/n,(i+1)*L/n;k0,k1=int(lo),int(np.ceil(hi-1e-9));wt=np.array([min(hi,k+1)-max(lo,k) for k in range(k0,k1)],np.float32)/(hi-lo)
            out.append(np.tensordot(wt,np.take(m,range(k0,k1),axis),(0,axis)))
        return np.stack(out,axis)
    p=ax(ax(p,h,0),w,1);al=p[...,3:4];p[...,:3]=np.where(al>0,p[...,:3]/np.maximum(al,1e-6),0);return p
def quant(rgb,n):
    im=Image.fromarray(np.clip(rgb+.5,0,255).astype(np.uint8).reshape(1,-1,3));q=im.quantize(n,method=Image.MEDIANCUT,dither=0)
    pl=np.array(q.getpalette()[:n*3]+[0]*(n*3-len(q.getpalette()[:n*3])),int).reshape(-1,3);return pl,np.array(q).reshape(-1)
def c16(p):return ((p[:,0]*31+127)//255<<11)|((p[:,1]*31+127)//255<<6)|((p[:,2]*31+127)//255<<1)|1
for f in sorted(glob.glob(FS+'/bb/*.bb')):
    n=os.path.basename(f)[:-3];d=open(f,'rb').read();w,h,fr,ch=struct.unpack('>4H',d[:8])
    if n in('post','goal'):open(f'{FS}/bb/h/{n}.bb','wb').write(d);continue  # already small
    if w!=64 or n.startswith(('face','gantry','gear')) or n.endswith(('_frame','_span')):continue
    pal=np.frombuffer(d,'>u2',256,32);st=(w*h+15)&~15;w2,h2=32,min(63,(h+1)//2);fs=[]
    for k in range(fr):fs.append(shrink(rgba(pal,np.frombuffer(d,np.uint8,w*h,544+k*st).reshape(h,w)),w2,h2))
    a=np.stack(fs);on=a[...,3]>=.45;pl,ix=quant(a[on][:,:3],255);px=np.zeros(on.shape,np.uint8);px[on]=ix+1
    out=struct.pack('>4H',w2,h2,fr,64)+d[8:32]+np.concatenate([[0],c16(pl)]).astype('>u2').tobytes();s2=(w2*h2+15)&~15
    for k in range(fr):out+=px[k].tobytes().ljust(s2,b'\0')
    open(f'{FS}/bb/h/{n}.bb','wb').write(out)
for f in glob.glob(FS+'/sky/[0-9]*.ci8'):
    d=open(f,'rb').read();w,h=struct.unpack('>2H',d[:4]);assert (w,h)==(1024,96),(f,w,h)
    pal=np.frombuffer(d,'>u2',256,16);a=shrink(rgba(pal,np.frombuffer(d,np.uint8,w*h,528).reshape(h,w)),512,48);pl,ix=quant(a[...,:3].reshape(-1,3),256)
    open(f'{FS}/sky/h{os.path.basename(f)}','wb').write(struct.pack('>2H',512,48)+d[4:16]+c16(pl).astype('>u2').tobytes()+ix.astype(np.uint8).tobytes())
