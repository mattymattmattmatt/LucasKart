# Bud's whole sheet, as the game stores it: python3 bud_sheet.py out.png
# Prints the cell table that `bud` in index.html uses.
import os,json,multiprocessing as mp
os.environ.setdefault('NUMBA_NUM_THREADS','1')
from poses import *
HEAD=[0,9,19,30,43,58,75,92,112,134,157,180]   # degrees; 0 is seen from behind
def cell(job):
    kind,h,i,px=job;w,hh=int(232/5.5*px),int(176/5.5*px)
    q=gallop(i/10) if kind=='g' else pounce(i)
    return job,np.array(frame(q,math.radians(HEAD[h]),w,hh,px,3,ox=w/px/2,oy=hh/px*.80,ground=kind=='g'))
def trim(cells):
    al=np.max([c[...,3] for c in cells],0)>3;ys=np.where(al.any(1))[0];xs=np.where(al.any(0))[0];H,W=al.shape
    return int(max(0,xs[0]-1)),int(max(0,ys[0]-1)),int(min(W,xs[-1]+2)),int(min(H,ys[-1]+2)),W,H
if __name__=='__main__':
    small=[(k,h,i,5.5) for h in range(12) for k,n in(('g',10),('p',7)) for i in range(n)]
    large=[('p',h,i,10.) for h,ids in((0,(0,1,2,3)),(1,(0,1,2,3)),(2,(0,1,2,3)),(9,(1,4,5,6))) for i in ids]
    with mp.Pool() as pool:C=dict(pool.imap_unordered(cell,small+large,chunksize=4))
    # Seventeen frames a heading. Short rows share a shelf.
    rows={}
    for h in range(12):
        cells=[C[j] for j in small if j[1]==h];rows[h]=(cells,trim(cells))
    size=lambda h:(rows[h][1][2]-rows[h][1][0],rows[h][1][3]-rows[h][1][1])
    W=max(size(h)[0] for h in rows)*17;shelves=[];place={}
    for h in sorted(rows,key=lambda h:-size(h)[0]):
        w,hh=size(h);best=None
        for s in shelves:
            if s['x']+w*17<=W and (best is None or abs(s['h']-hh)<abs(best['h']-hh)):best=s
        if best is None:best={'x':0,'h':0,'m':[]};shelves.append(best)
        best['m'].append((h,best['x']));best['x']+=w*17;best['h']=max(best['h'],hh)
    y=0
    for s in shelves:
        for h,x in s['m']:place[h]=(x,y)
        y+=s['h']
    strips=[];cells=[]
    for h,(cs,b) in rows.items():
        w,hh=size(h);X,Y=place[h]
        strips+=[(X+j*w,Y,Image.fromarray(c).crop(b[:4])) for j,c in enumerate(cs)]
        cells.append([w,hh,X,Y,round(b[4]/2-b[0],1),round(b[5]*.80-b[1],1)])
    # The leap and the scuffle again, nearly twice as sharp, for close-ups.
    x=top=0;close={}
    for h in(0,1,2,9):
        js=[j for j in large if j[1]==h];cs=[C[j] for j in js];b=trim(cs);w,hh=b[2]-b[0],b[3]-b[1]
        close[h]=[w,hh,x,y,round(b[4]/2-b[0],1),round(b[5]*.80-b[1],1),[10+j[2] for j in js]]
        for c in cs:strips.append((x,y,Image.fromarray(c).crop(b[:4])));x+=w
        top=max(top,hh)
    sheet=Image.new('RGBA',(max(W,x),y+top),(0,0,0,0))
    for X,Y,im in strips:sheet.paste(im,(X,Y))
    sheet.save(sys.argv[1]);print(sheet.size);print('cells',json.dumps(cells));print('close',json.dumps(close))
