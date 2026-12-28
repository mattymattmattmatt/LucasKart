"""Owner-only Cloud preview. Credentials are confined to one batch."""
import time, json, threading, urllib.request, urllib.error, urllib.parse, re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

root = Path(__file__).resolve().parent
jobs = json.loads((root/'audio-cues.json').read_text())
out = root/'audio-takes'
lock = threading.Lock()
stop = threading.Event()
running = False
detail = 'Ready to start'

def target(i):
    return out / (f'{i:02}-' + jobs[i][0].replace(' ', '-') + '.mp3')

def total():
    return sum(target(i).is_file() for i in range(len(jobs)))

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None

def connection():
    # Empty request without credentials. Only an API rejection confirms reachability.
    try:
        req=urllib.request.Request("https://api.elevenlabs.io/v1/music",data=b"{}",headers={"Content-Type":"application/json"})
        with urllib.request.build_opener(NoRedirect).open(req, timeout=12):
            return "unexpected response"
    except urllib.error.HTTPError as ex:
        return "ready" if ex.code in (401,422) else f"HTTP {ex.code}"
    except Exception as ex:
        return type(getattr(ex, "reason", ex)).__name__

def recover(client, key, payload):
    # Match only the exact requested prompt. History read permission is optional.
    query=urllib.parse.urlencode({'search':payload['prompt'][:45],'page_size':10})
    headers={'xi-api-key':key}
    try:
        req=urllib.request.Request('https://api.elevenlabs.io/v1/history?'+query,headers=headers)
        with client.open(req,timeout=20) as response:
            items=json.load(response).get('history',[])
        for item in items:
            ident=item.get('history_item_id','')
            if item.get('text')!=payload['prompt'] or not re.fullmatch(r'[a-zA-Z0-9_-]+',ident):
                continue
            req=urllib.request.Request('https://api.elevenlabs.io/v1/history/'+ident+'/audio',headers=headers)
            with client.open(req,timeout=60) as response:
                return response.read()
    except urllib.error.HTTPError as error:
        if error.code not in (401,403):
            raise
    return None

def render(key):
    global running, detail
    title = 'Setup'
    try:
        out.mkdir(mode=0o700, exist_ok=True)
        client = urllib.request.build_opener(NoRedirect)
        for i, (title, endpoint, payload) in enumerate(jobs):
            dest = target(i)
            if dest.exists():
                continue
            if stop.is_set():
                detail = 'Stopped. Finished audio saved.'
                return
            audio = None
            if i==0:
                detail='Checking for a matching Encounter Bay take'
                audio=recover(client,key,payload)
            if audio is None:
                if stop.is_set():
                    detail='Stopped before generation.'
                    return
                detail = 'Generating ' + title
                path = 'music/stream' if endpoint=='music' else endpoint
                req = urllib.request.Request('https://api.elevenlabs.io/v1/'+path+'?output_format=mp3_44100_128',
                    data=json.dumps(payload).encode(), headers={'xi-api-key':key,'Content-Type':'application/json'})
                with client.open(req, timeout=300) as response:
                    audio = response.read()
            if len(audio)<512 or not (audio.startswith(b'ID3') or audio[:1]==b'\xff'):
                detail=f'{title} returned an unexpected audio format. Stopped without retrying.'
                return
            tmp = dest.with_suffix('.part')
            tmp.write_bytes(audio)
            tmp.replace(dest)
        detail = 'Full pack saved. Ready for integration.'
    except urllib.error.HTTPError as error:
        detail = f'{detail} stopped (HTTP {error.code}). ' + ('Check key permissions and credit limit.' if error.code in (401,403) else 'Stopped without automatic retries.')
    except Exception as ex:
        detail = f'{title} stopped ({type(getattr(ex,"reason",ex)).__name__}). No automatic retry.'
    finally:
        with lock:
            running = False

class Page(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def reply(self,body=b'',status=200,mime='application/json'):
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Cache-Control','no-store')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path=self.path.partition('?')[0]
        if path=='/':
            self.reply((root/'LucasKart-Audio.html').read_bytes(),mime='text/html; charset=utf-8')
        elif path=='/progress':
            n=total()
            self.reply(json.dumps(dict(done=n,running=running,network=status,detail='Saved to workspace' if n==len(jobs) else detail)).encode())
        else:
            self.reply(status=404)

    def do_POST(self):
        global running
        if status!='ready':
            return self.reply(status=503)
        if self.headers.get('X-LucasKart')!='audio' or self.headers.get('Content-Type')!='application/json':
            return self.reply(status=403)
        if self.path=='/stop':
            stop.set()
            return self.reply(status=204)
        try:
            length=int(self.headers['Content-Length'])
            if not 0<length<1024 or self.path!='/start':
                raise ValueError()
            key=json.loads(self.rfile.read(length))['key']
            if not isinstance(key,str) or not key.isascii() or not key.isprintable() or len(key)<10:
                raise ValueError()
        except (ValueError,KeyError,TypeError):
            return self.reply(status=400)
        with lock:
            if running or total()==len(jobs):
                return self.reply(status=409)
            stop.clear()
            running=True
            threading.Thread(target=render,args=(key,),daemon=True).start()
        self.reply(status=202)

if __name__=='__main__':
    status='checking'
    def probe():
        global status,detail
        # On cloud wake the listener can become available before networking.
        while True:
            result=connection()
            if result=="ready":
                detail="Ready to start"
                status=result
                return
            detail="Waiting for network ("+result+"). Retrying without your key."
            time.sleep(12)
    threading.Thread(target=probe,daemon=True).start()
    ThreadingHTTPServer(('0.0.0.0',3000),Page).serve_forever()
