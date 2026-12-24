"""Synthetic-only local GLB/HTML import: known data block, Three/Draco, cleanup, no outbound requests or state changes."""
import base64, functools, http.server, json, os, struct, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path.startswith('/__localmodel811'):
   public='?public' in self.path
   html='''<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'''+('<meta name="ng-public-demo" content="true">' if public else '')+'''<link rel="stylesheet" href="/localmodel811.css"><main id="test"></main><script src="/localmodel811-engine.js"></script><script src="/localmodel811-ui.js"></script><script>window.testProject={site:'synthetic',x:123};window.__importBreach=0;window.viewerApi=LocalModel811UI.mount(document.querySelector('#test'),{allowImport:true});</script>'''
   data=html.encode();self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
  super().do_GET()

def glb(compressed=False,external=False):
 # Self-authored one-triangle model; Draco bytes were generated with the
 # official draco3d@1.5.7 encoder from vertices (0,0,0),(1,0,0),(0,1,0).
 raw=base64.b64decode('RFJBQ08CAgEBAAAAAwEAAQAAAQf/AREB/wAAAQAJAwAAAgEBAQADA1UVrSoDBHCBMRAAAAAA/wMAAAAAAAAAAAAAAAAAAAAAgD8K') if compressed else struct.pack('<9f',0,0,0,1,0,0,0,1,0)
 j={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0}],'meshes':[{'primitives':[{'attributes':{'POSITION':0}}]}],'buffers':[{'byteLength':len(raw)}],'bufferViews':[{'buffer':0,'byteOffset':0,'byteLength':len(raw)}],'accessors':[{'componentType':5126,'count':3,'type':'VEC3','min':[0,0,0],'max':[1,1,0]}]}
 if external:j['buffers'][0]['uri']='https://example.invalid/blocked.bin'
 if compressed:
  j['extensionsUsed']=['KHR_draco_mesh_compression'];j['extensionsRequired']=list(j['extensionsUsed']);j['accessors'].append({'componentType':5123,'count':3,'type':'SCALAR'});j['meshes'][0]['primitives'][0].update({'indices':1,'extensions':{'KHR_draco_mesh_compression':{'bufferView':0,'attributes':{'POSITION':0}}}})
 else:j['accessors'][0]['bufferView']=0
 s=json.dumps(j,separators=(',',':')).encode();s+=b' '*(-len(s)%4);raw+=b'\0'*(-len(raw)%4)
 return struct.pack('<III',0x46546c67,2,28+len(s)+len(raw))+struct.pack('<II',len(s),0x4e4f534a)+s+struct.pack('<II',len(raw),0x004e4942)+raw

server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  op={'headless':True,'args':['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}
  if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
  b=pw.chromium.launch(**op);origin=f'http://127.0.0.1:{server.server_port}/';external=[];errors=[];p=b.new_page(viewport={'width':1366,'height':930})
  def route(r):
   if r.request.url.startswith((origin,'data:','blob:')):return r.continue_()
   external.append(r.request.url);return r.abort()
  p.route('**/*',route);p.on('pageerror',lambda e:errors.append(str(e)));p.goto(origin+'__localmodel811');p.wait_for_function('Boolean(window.viewerApi && window.LocalModel811UI)')
  core=p.evaluate('JSON.stringify(testProject)');storage=p.evaluate('JSON.stringify(Object.keys(localStorage))')
  capable=p.evaluate('()=>{const c=document.createElement("canvas");const gl=c.getContext("webgl2");if(gl)gl.getExtension("WEBGL_lose_context")?.loseContext();return !!gl}')
  inp=p.locator('[data-lm811-file]');status=p.locator('[data-lm811-status]');canvas=p.locator('.lm811canvas');panel=p.locator('[data-lm811-panel]')
  def upload(name,data):inp.set_input_files({'name':name,'mimeType':'text/html' if name.endswith('.html') else 'model/gltf-binary','buffer':data})
  assert not panel.is_visible()
  upload('blocked.glb',glb(external=True));p.wait_for_function("document.querySelector('[data-lm811-status]').textContent.includes('URI')");assert not canvas.count() and not external
  upload('triangle.glb',glb());p.wait_for_function("(()=>{const s=document.querySelector('[data-lm811-status]').textContent;return s.includes('Модель открыта локально')||s.includes('WebGL 2 недоступен')})()",timeout=70000)
  if capable:
   assert 'Модель открыта локально' in status.inner_text(),status.inner_text()
   assert canvas.is_visible();p.locator('[data-lm811-action=top]').click();p.locator('[data-lm811-action=night]').click();assert p.locator('[data-lm811-action=night]').get_attribute('aria-pressed')=='true';p.locator('[data-lm811-action=spin]').click();assert p.locator('[data-lm811-action=spin]').get_attribute('aria-pressed')=='true';p.locator('[data-lm811-action=spin]').click()
   p.set_viewport_size({'width':390,'height':850});assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3');p.set_viewport_size({'width':1366,'height':930})
  else:assert 'WebGL 2 недоступен' in status.inner_text()
  p.locator('[data-lm811-action=close]').click();assert not canvas.count() and not panel.is_visible()
  # The previously supplied HTML remains inert: external script/images, unrelated
  # d-tep and an inline script never run. Only the known embedded GLB is read.
  b64=base64.b64encode(glb(compressed=True)).decode();html=f'<script>window.__importBreach=99</script><img src="https://example.invalid/never.png"><script src="https://example.invalid/never.js"></script><script id="d-tep" type="application/json">INVALID</script><script id="d-glb" type="text/plain">{b64}</script>'.encode();upload('sample.html',html)
  p.wait_for_function("(()=>{const s=document.querySelector('[data-lm811-status]').textContent;return s.includes('Модель открыта локально')||s.includes('WebGL 2 недоступен')})()",timeout=70000)
  if capable:assert 'Модель открыта локально' in status.inner_text() and canvas.is_visible(),status.inner_text()
  else:assert 'WebGL 2 недоступен' in status.inner_text()
  assert 'Draco' in p.locator('.lm811meta').inner_text();assert p.evaluate('window.__importBreach')==0;assert p.evaluate('JSON.stringify(testProject)')==core and p.evaluate('JSON.stringify(Object.keys(localStorage))')==storage
  p.evaluate('window.viewerApi.destroy()');assert not p.locator('[data-localmodel811]').count() and not canvas.count()
  p.goto(origin+'__localmodel811?public');p.wait_for_function('Boolean(window.viewerApi)');assert not p.locator('[data-lm811-file]').count();assert 'открытой демоверсии' in p.locator('.lm811note').inner_text();assert not external,external;assert not errors,errors
  b.close();print(f'PASS local GLB/HTML importer, Draco, inert HTML, public gate, teardown, no state changes, no external requests (WebGL={capable})')
finally:
 server.shutdown();server.server_close()
