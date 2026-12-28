# Joint quantisation: one index map per driver, eight paint schemes as palettes.
import sys; sys.path.insert(0,'/home/claude/lk64/tools')
from common import *
from multiprocessing import Pool
sets=json.load(open(EX+'sets.json'))
def work(k):
    cv2.setNumThreads(1)
    ims=[np.asarray(Image.open(f'{EX}kart/k{k}_{f}.png').convert('RGBA')) for f in range(8)]
    m=ims[0][...,3]>=120
    px=np.concatenate([i[...,:3][m] for i in ims],1).astype(np.float32); w=np.ones(24,np.float32);w[:3]=2.2; pw=px*w
    c=kmeans(pw,255,14,sample=45000)
    ix=np.zeros(m.shape,np.uint8); lab=assign(pw,c); ix[m]=lab+1
    # true centroid colours per scheme
    cnt=np.maximum(np.bincount(lab,minlength=len(c)),1); pals=np.zeros((8,256),'>u2')
    cen=np.stack([np.bincount(lab,px[:,d],len(c))/cnt for d in range(24)],1)
    for f in range(8): pals[f,1:1+len(c)]=rgba16(cen[:,f*3:f*3+3])
    os.makedirs(OUT+'kart',exist_ok=True)
    fr=[ix[p*64:p*64+64,q*64:q*64+64] for p in range(3) for q in range(48)]
    with open(f'{OUT}kart/{k}.bin','wb') as f:
        for a in fr: f.write(a.tobytes())
    open(f'{OUT}kart/{k}.pal','wb').write(pals.tobytes())
    if k in(0,6): 
        P=np.zeros((8*64,16*64,3),np.uint8)
        for f in range(8):
            q=pals[f].astype(np.int32);rgb=np.stack([(q>>11&31)*8,(q>>6&31)*8,(q>>1&31)*8],1).astype(np.uint8);rgb[0]=(80,110,80)
            for j in range(16):P[f*64:f*64+64,j*64:j*64+64]=rgb[fr[j*3]]
        Image.fromarray(P).save(f'/root/work/shots/kpal{k}.png')
    return k
if __name__=='__main__':
    with Pool(2) as p: print(p.map(work,range(26)))
