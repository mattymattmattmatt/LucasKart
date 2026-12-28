# Unpack the pictures and sounds the web game carries: python3 export.py outdir
import sys,json,base64,pathlib
root=pathlib.Path(__file__).resolve().parents[2];out=pathlib.Path(sys.argv[1])
def table(name):
    s=(root/name).read_text(encoding='utf-8');return json.loads(s[s.index('{'):s.rindex('}')+1])
for folder,file in(('art','art.js'),('sound','sound.js')):
    d=out/folder;d.mkdir(parents=True,exist_ok=True)
    for key,v in table(file).items():
        head,_,body=v.rpartition(',');kind='webp' if 'webp' in head else 'png' if 'png' in head else 'jpg' if 'jpeg' in head else 'mp3'
        (d/f'{key}.{kind}').write_bytes(base64.b64decode(body))
    print(d,len(list(d.iterdir())),'files')
