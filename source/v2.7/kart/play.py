"""Owner-only game preview. Expose only the finished builds."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import copyfileobj
import gzip
root=Path(__file__).resolve().parent
game=gzip.compress((root/'LucasKart.html').read_bytes(),compresslevel=2)
class Preview(BaseHTTPRequestHandler):
    def serve(self,body):
        path=self.path.partition('?')[0]
        if path not in ('/','/LucasKart.html','/LucasKart-TV.apk'):
            return self.send_error(404)
        apk=path.endswith('.apk')
        file=root/('LucasKart-TV.apk' if apk else 'LucasKart.html')
        zipped=not apk and 'gzip' in self.headers.get('Accept-Encoding','')
        self.send_response(200)
        self.send_header('Content-Type','application/vnd.android.package-archive' if apk else 'text/html; charset=utf-8')
        self.send_header('Cache-Control','no-cache')
        self.send_header('Vary','Accept-Encoding')
        if path!='/':
            self.send_header('Content-Disposition','attachment; filename="'+file.name+'"')
        if zipped:
            self.send_header('Content-Encoding','gzip')
        self.send_header('Content-Length',str(len(game) if zipped else file.stat().st_size))
        self.end_headers()
        if body:
            if zipped:
                self.wfile.write(game)
            else:
                with file.open('rb') as data:
                    copyfileobj(data,self.wfile)
    def do_HEAD(self):
        self.serve(False)
    def do_GET(self):
        self.serve(True)
if __name__=='__main__':
    ThreadingHTTPServer(('0.0.0.0',3000),Preview).serve_forever()
