"""Tokyo-III preview inside the Wander Plan checkout."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import urllib.parse,mimetypes
ROOT=Path(__file__).resolve().parent;WEB=ROOT/'web'
SHARED=ROOT.parent/'web_viewer'
class Handler(SimpleHTTPRequestHandler):
 def do_HEAD(self):self.do_GET()
 def do_GET(self):
  path=urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
  routes={'/tokyo3':'tokyo3.html','/tokyo3/':'tokyo3.html','/':'index.html','/tokyo':'tokyotower.html','/otaru':'otaru.html'}
  rel=routes.get(path,path.lstrip('/'))
  roots=[WEB,SHARED]
  for root in roots:
   p=(root/rel).resolve()
   if p.is_relative_to(root.resolve()) and p.is_file():
    self.send_blob(p.read_bytes(),mimetypes.guess_type(str(p))[0] or 'application/octet-stream');return
  self.send_error(404)
 def send_blob(self,data,kind):
  self.send_response(200);self.send_header('Content-Type',kind);self.send_header('Content-Length',str(len(data)));self.send_header('Cache-Control','no-store');self.end_headers()
  if self.command!='HEAD':self.wfile.write(data)
 def log_message(self,fmt,*args):
  if args and str(args[1]) not in ['200','304']:print(fmt%args,flush=True)
if __name__=='__main__':
 import argparse
 ap=argparse.ArgumentParser();ap.add_argument('--port',type=int,default=8780);ap.add_argument('--web-root',default='web');a=ap.parse_args()
 WEB=(ROOT/a.web_root).resolve()
 if not WEB.is_relative_to(ROOT) or not WEB.is_dir():raise SystemExit('Web root must be an existing directory in this workspace')
 print(f'Local Tokyo-III overlay: http://127.0.0.1:{a.port}/tokyo3',flush=True)
 ThreadingHTTPServer(('127.0.0.1',a.port),Handler).serve_forever()
