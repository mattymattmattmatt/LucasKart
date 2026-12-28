import numpy as np, struct, os, json, cv2
from PIL import Image
EX='/root/work/ex/'; SRC='/root/src/lk/LucasKart-v2.7-source/'
OUT='/home/claude/lk64/filesystem/'
def rgba16(c):
    c=np.asarray(c,np.float32); r=np.clip(np.round(c[...,0]*31/255),0,31).astype(np.uint16);g=np.clip(np.round(c[...,1]*31/255),0,31).astype(np.uint16);b=np.clip(np.round(c[...,2]*31/255),0,31).astype(np.uint16)
    return (r<<11|g<<6|b<<1|1).astype('>u2')
def kmeans(px,k,it=8,seed=1,sample=60000):
    px=np.asarray(px,np.float32); rng=np.random.RandomState(seed)
    if len(px)==0: return np.zeros((1,px.shape[1] if px.ndim>1 else 3),np.float32)
    s=px if len(px)<=sample else px[rng.choice(len(px),sample,replace=False)]
    u=np.unique(np.round(s/4).astype(np.int32),axis=0)
    if len(u)<=k:
        # few colours: average each cluster
        return (u*4).astype(np.float32)
    cv2.setRNGSeed(seed)
    _,_,c=cv2.kmeans(s,k,None,(cv2.TERM_CRITERIA_EPS+cv2.TERM_CRITERIA_MAX_ITER,it,0.5),1,cv2.KMEANS_PP_CENTERS)
    return c
def assign(px,c,chunk=65536):
    px=np.asarray(px,np.float32);out=np.empty(len(px),np.int32);cc=(c*c).sum(1)
    for i in range(0,len(px),chunk):
        p=px[i:i+chunk]; out[i:i+chunk]=np.argmin(cc-2*p@c.T,1)
    return out
def premul_resize(im,size):
    """high quality RGBA resize with premultiplied alpha"""
    a=np.asarray(im.convert('RGBA'),np.float32)/255; a[...,:3]*=a[...,3:]
    h,w=a.shape[:2]; W,H=size
    inter=cv2.INTER_AREA if (W<w and H<h) else cv2.INTER_CUBIC
    r=cv2.resize(a,(W,H),interpolation=inter); al=np.clip(r[...,3:],1e-4,1); r[...,:3]=np.clip(r[...,:3]/al,0,1); r[...,3]=np.clip(r[...,3],0,1)
    return (r*255+.5).astype(np.uint8)
def ci8(frames,thr=110,k=255):
    """list of HxWx4 -> (palette 256 >u2, list of index arrays). index0 transparent"""
    mask=[f[...,3]>=thr for f in frames]; px=np.concatenate([f[...,:3][m] for f,m in zip(frames,mask)]) if any(m.any() for m in mask) else np.zeros((1,3))
    c=kmeans(px,k); pal=np.zeros(256,'>u2'); pal[1:1+len(c)]=rgba16(c); out=[]
    for f,m in zip(frames,mask):
        ix=np.zeros(m.shape,np.uint8)
        if m.any(): ix[m]=assign(f[...,:3][m],c)+1
        out.append(ix)
    return pal,out
def write_bb(path,ims,ext,w=64,n=2,thr=110,crop=True):
    """ims: list of PIL RGBA same size; ext=(x0,x1,y0,y1) world units of full image (x right, y up). 
    Writes: u16 w,h,frames,chunkH; f32 x0,x1,y0,y1; pal; frames"""
    ims=[i.convert('RGBA') for i in ims]; W0,H0=ims[0].size
    al=np.max([np.asarray(i)[...,3] for i in ims],0)>=thr
    if crop and al.any():
        ys=np.where(al.any(1))[0];xs=np.where(al.any(0))[0];bx=(max(0,xs[0]-1),max(0,ys[0]-1),min(W0,xs[-1]+2),min(H0,ys[-1]+2))
    else: bx=(0,0,W0,H0)
    x0,x1,y0,y1=ext;sx=(x1-x0)/W0;sy=(y1-y0)/H0
    e=(x0+bx[0]*sx,x0+bx[2]*sx,y1-bx[3]*sy,y1-bx[1]*sy)
    ch=2048//w; h=(ch-1)*n+1
    fr=[premul_resize(i.crop(bx),(w,h)) for i in ims]
    pal,ix=ci8(fr,thr)
    os.makedirs(os.path.dirname(path),exist_ok=True)
    with open(path,'wb') as f:
        f.write(struct.pack('>4H4f',w,h,len(ix),ch,*e)); f.write(b'\0'*8); f.write(pal.tobytes())
        for i in ix:
            b=i.tobytes(); f.write(b); f.write(b'\0'*((-len(b))%16))
    return e
def write_ci8(path,im,k=255,dither=False):
    im=im.convert('RGB');a=np.asarray(im,np.float32);h,w=a.shape[:2];c=kmeans(a.reshape(-1,3),k,10)
    if dither:
        bay=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]],np.float32)/16-.47
        a=np.clip(a+np.tile(bay,(h//4+1,w//4+1))[:h,:w,None]*9,0,255)
    ix=assign(a.reshape(-1,3),c).astype(np.uint8); pal=np.zeros(256,'>u2');pal[:len(c)]=rgba16(c)
    with open(path,'wb') as f: f.write(struct.pack('>4H',w,h,0,0)+b'\0'*8);f.write(pal.tobytes());f.write(ix.tobytes())
