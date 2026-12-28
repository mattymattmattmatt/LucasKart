"""Fetch LucasKart's new ElevenLabs recordings. Run explicitly to spend credits."""
import argparse
import json
import os
import re
import urllib.error
import urllib.request
from pathlib import Path
from audio_worker import NoRedirect

root = Path(__file__).resolve().parent
jobs = dict(enumerate(json.loads((root / 'radio-cues.json').read_text()), 28))
jobs.update(enumerate(json.loads((root / 'stadium-cues.json').read_text()), 84))
out = root / 'audio-takes'

def target(i):
    return out / (f'{i:02}-' + jobs[i][0].replace(' ', '-') + '.mp3')

def fetch(i, client, key):
    title, kind, payload = jobs[i]
    dest = target(i)
    if dest.exists():
        return
    endpoint = {'music': 'music/stream', 'sound-generation': 'sound-generation'}[kind]
    print('Generating', i, title, flush=True)
    req = urllib.request.Request(
        'https://api.elevenlabs.io/v1/' + endpoint + '?output_format=mp3_44100_128',
        data=json.dumps(payload).encode(),
        headers={'xi-api-key':key, 'Content-Type':'application/json'})
    try:
        with client.open(req, timeout=300) as response:
            audio = response.read()
    except urllib.error.HTTPError as error:
        try:
            status = json.load(error)['detail']['status']
            if not re.fullmatch('[a-z_]{1,60}',status): status = 'request_failed'
        except (TypeError, ValueError, KeyError):
            status = 'request_failed'
        raise SystemExit(f'{title} HTTP {error.code} {status}. No automatic retry.') from None
    except Exception as error:
        raise SystemExit(f'{title} interrupted ({type(error).__name__}). Check generation history before retrying.') from None
    if len(audio)<512 or not (audio.startswith(b'ID3') or audio[:1]==b'\xff'):
        raise SystemExit(f'{title} returned an unexpected format.')
    tmp = dest.with_suffix('.part')
    tmp.write_bytes(audio)
    tmp.replace(dest)
    print('Saved', i, title, len(audio), flush=True)

if __name__=='__main__':
    arg = argparse.ArgumentParser(description=__doc__)
    arg.add_argument('--generate',action='store_true',help='Spend credits on missing takes')
    arg.add_argument('--only',nargs='+',type=int,choices=list(jobs))
    args=arg.parse_args()
    selected=args.only or [28,40]+[i for i in jobs if i not in (28,40)]
    missing=[i for i in selected if not target(i).is_file()]
    print(len(missing),'missing of',len(selected))
    if args.generate and missing:
        key=os.getenv('ELEVENLABS_API_KEY')
        if not key: raise SystemExit('ELEVENLABS_API_KEY is not connected.')
        out.mkdir(mode=0o700,exist_ok=True)
        client=urllib.request.build_opener(NoRedirect)
        for i in missing:
            fetch(i,client,key)
