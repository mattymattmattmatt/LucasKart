import json,re
EX='/root/work/ex/';S=json.load(open(EX+'strings.json'));T=[json.load(open(f'{EX}ground/t{c}.json')) for c in range(16)]
def a(s):
    s=str(s)
    for k,v in {'’':"'",'‘':"'",'“':'"','”':'"','…':'...','–':'-','—':'-','•':'-','é':'e'}.items():s=s.replace(k,v)
    s=re.sub(r'\s+/\s+',' / ',s); assert all(32<=ord(c)<127 for c in s),s
    return json.dumps(s)
h=lambda c:'0x'+c[1:7].upper()
o=['#include "lk.h"']
N=(S['names']+['Bessica','Bessie'])[:18]; print(S['names'],len(S['paint']),len(S['hues']),len(S['powers']))
o.append('const char*const NAMES[18]={'+','.join(a(n) for n in S['names'][:18])+'};')
o.append('const uint32_t PAINT[18]={'+','.join(h(c) for c in S['paint'][:18])+'};')
o.append('const uint32_t HUES[25]={'+','.join(h(c) for c in S['hues'][:25])+'};')
o.append('const char*const POWERS[25][2]={'+',\n'.join('{'+a(p[0])+','+a(p[1])+'}' for p in S['powers'][:25])+'};')
o.append('const char*const COURSE[16][5]={'+',\n'.join('{'+','.join(a(x) for x in (t['name'],t['title'],t['act'][0],t['act'][1],t.get('desc') or 'Family garden'))+'}' for t in T)+'};')
o.append('const uint32_t COURSE_COL[16]={'+','.join(h(t['act'][2]) for t in T)+'};')
o.append('const float LANEW[16]={'+','.join(str(t['laneW']) for t in T)+'};')
o.append('const float HOOPL[16][3]={'+','.join('{'+','.join(str(x) for x in t['festival'][5])+'}' for t in T)+'};')
sec0=['SUNSET STRAIGHT','NORFOLK BEND','CABIN ROW','THE JETTY','DUNE RUN','PINE SPRINGS']
o.append('const char*const SECTORS[16][6]={'+',\n'.join('{'+','.join(a(x) for x in (t['sectors'] or sec0))+'}' for t in T)+'};')
lm=[[[3,65],[4,64],[3,64]],[[1,66],[5,66],[3,66]],[[1,67],[2,66],[5,64]],[[1,64],[4,65],[3,64]],[[1,66],[2,75],[3,66]],[[1,65],[3,64],[2,65]],[[1,69],[3,65],[2,69]],[[3,68],[2,64],[4,65]],[[1,66],[2,66],[5,66]],[[1,59],[3,68],[4,59]],[[1,70],[2,70],[4,70]],[[1,71],[4,65],[5,71]],[[2,72],[1,66],[3,72]],[[1,73],[3,63],[4,73]],[[1,63],[3,73],[4,63]],[[4,74],[1,66],[4,74]]]
o.append('const int8_t LANDMARK[16][3][2]='+json.dumps(lm).replace('[','{').replace(']','}')+';')
rows=[]
for c in range(3):
    r=[]
    for i in range(15):
        ch=S['chapters'][c][i];e=S['episodes'][c][i]; assert len(e)==7,(c,i,len(e))
        r.append('{%d,%d,%s,{%s},%s,%s,%s}'%(ch[0],ch[1],a(e[0]),','.join(a(x) for x in e[1:5]),a(e[5]),a(e[6]),a(S['radio'][c][i])))
    rows.append('{'+',\n'.join(r)+'}')
o.append('const Chapter CH[3][15]={'+',\n'.join(rows)+'};')
o.append('const char*const TOURN[3]={'+','.join(a(x) for x in S['tourNames'])+'};const uint8_t DRV[3]={6,1,16};')
o.append('const char*const FINISH[8]={'+','.join(a(f[0]) for f in S['finishes'])+'};const uint8_t FCOST[8]={0,3,7,12,18,25,33,40};')
o.append('const uint32_t FCOL[8][2]={'+','.join('{'+h(f[1])+','+h(f[2])+'}' for f in S['finishes'])+'};')
m=[]
for t in T:
    P=t['path'];L=len(P);m.append('{'+','.join('{%d,%d}'%(round((P[i*L//64][0]-1024)/8),round((P[i*L//64][1]-1024)/8)) for i in range(64))+'}')
o.append('const int8_t ROUTE[16][64][2]={'+',\n'.join(m)+'};')
open('/home/claude/lk64/src/data.c','w').write('\n'.join(o)+'\n')
