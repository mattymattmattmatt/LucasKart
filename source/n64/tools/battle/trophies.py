"""Gold, silver and bronze cups: eight views each, 64 x 64."""
import numpy as np
from PIL import Image
from items import draw,FS
from common import write_bb
COL=((.86,.50,.26),(.72,.78,.88),(1.0,.72,.14));A=(-.5,.5,0,1.)
for k,c in enumerate(COL):
    v=[draw(7,(.10,2*np.pi*i/8/1+.25,0),c,zoom=1.0,c=(0,-.04)) for i in range(8)]
    write_bb(f'{FS}/bb/trophy{k+1}.bb',v,A,w=64,n=2,crop=False)
S=Image.new('RGB',(8*96,3*96),(14,24,60))
for k,c in enumerate(COL):
    for i in range(8):
        m=draw(7,(.10,2*np.pi*i/8+.25,0),c,zoom=1.0,c=(0,-.04)).resize((92,92),Image.LANCZOS);S.paste(m,(i*96,k*96),m)
S.save('/tmp/tro.png')
