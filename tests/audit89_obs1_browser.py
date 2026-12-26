import functools,http.server,os,threading,sys,json,time
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
# Two wholly synthetic audit fixtures, no real GПЗУ or account material.
F=Path(os.environ.get('AUDIT_INPUT_DIR',str(Path(__file__).resolve().parent/'fixtures/audit89'))).resolve()
if len(sys.argv)==1:
 import subprocess
 for angle in ('0','90'):subprocess.run([sys.executable,__file__,angle],check=True)
 raise SystemExit(0)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=s.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROME_EXECUTABLE'),args=['--no-sandbox'])
  p=b.new_page(viewport={'width':1366,'height':930});origin=f'http://127.0.0.1:{s.server_port}/'
  p.route('**/*',lambda r:r.continue_() if r.request.method=='GET' and r.request.url.startswith((origin,'data:','blob:')) else r.abort())
  p.goto(origin);q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=cad]').fill('69:40:0000000:987');q.locator('[data-work79-documents]').click()
  p.evaluate("""()=>{window.__ocrAudit=[];const original=NGOCR.recognize;NGOCR.recognize=async(...args)=>{const r=await original(...args);__ocrAudit.push({page:args[1],...r});return r}}""")
  before=p.evaluate('JSON.stringify(state)');rot=int(sys.argv[1]);p.locator('#i781Files').set_input_files(F/f'ГПЗУ_scan{rot}.pdf');p.locator('[data-i781-ocr]').wait_for(timeout=30000);p.locator('[data-i781-ocr]').click()
  p.wait_for_function('()=>document.querySelector("#doc23Status")?.innerText.includes("Обработка завершена")',timeout=180000)
  rows=p.evaluate('LandDocUI.rows()'); assert any(r['key']=='cad' and r['value']=='69:40:0000000:987' for r in rows); assert any(r['key']=='land' and r['value']==12345 and r['ocr'] and r['reviewOnly'] and not r.get('blockedReason') for r in rows); assert any(r['key']=='gpzu' and '2026-02-01' in r['value'] for r in rows); assert p.locator('#doc23Rows input:checked').count()==0; assert before==p.evaluate('JSON.stringify(state)')
  print(json.dumps(dict(raw=p.evaluate('__ocrAudit'),rows=p.evaluate('LandDocUI.rows()'),selected=p.locator('#doc23Rows input:checked').count(),unchanged=before==p.evaluate('JSON.stringify(state)')),ensure_ascii=False),flush=True)
  b.close()
finally:s.shutdown()
