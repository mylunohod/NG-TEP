"""Check supplemental programme through the engineering land view; no project writes."""
import functools, http.server, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass

def main():
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 try:
  with sync_playwright() as pw:
   opts={'headless':True,'args':['--no-sandbox']}
   if os.environ.get('CHROME_EXECUTABLE'):opts['executable_path']=os.environ['CHROME_EXECUTABLE']
   b=pw.chromium.launch(**opts);p=b.new_page(viewport={'width':1500,'height':1000})
   p.on('dialog',lambda d:d.accept())
   p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Studio && window.Program76')
   p.evaluate("Studio.setWorkView('legacy')")
   p.evaluate('Studio.go("wizard")');p.locator('#area27').fill('12000');p.locator('#form27 button[type=submit]').click()
   p.evaluate('Studio.go("plot")');assert p.locator('#program76').count()==0
   p.locator('button[data-act=pro]').first.click();p.evaluate('Studio.go("plot")')
   p.locator('#program76 summary').click();snap=p.evaluate('JSON.stringify(state)')
   for k,v in [('housing','8000'),('social','2000'),('public','1000'),('other','1000'),('dooOn','20'),('dooOff','50'),('vri','100'),('socialFee','200'),('feeBasis','Учебное основание')]:
    p.locator(f'#program76 [name="{k}"]').fill(v)
   assert '12\u00a0000' in p.locator('#program76 .program76out').inner_text() or '12\u202f000' in p.locator('#program76 .program76out').inner_text()
   assert '300' in p.locator('#program76 .program76out').inner_text()
   assert p.evaluate('JSON.stringify(state)')==snap
   with p.expect_download() as dl:p.locator('#program76 .program76download').click()
   assert dl.value.suggested_filename.endswith('.csv')
   assert p.evaluate('JSON.stringify(state)')==snap
   p.evaluate('Studio.go("home");Studio.go("plot")')
   assert p.locator('#program76 [name="housing"]').input_value()==''
   b.close();print('PASS browser program76: engineering view only, live draft, CSV, project unchanged, no stale draft')
 finally:server.shutdown()

if __name__=='__main__':main()
