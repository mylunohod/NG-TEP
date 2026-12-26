"""Optional synthetic integration: actual PDF.js + private server/pdfplumber.
Requires playwright/reportlab/pdfplumber, never contacts external services."""
import sys,os,threading,tempfile,ssl,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT));import server
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
def main():
 with tempfile.TemporaryDirectory() as td:
  src=Path(td)/'ГПЗУ учебный.pdf'
  pdfmetrics.registerFont(TTFont('Test','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
  c=canvas.Canvas(str(src),pagesize=(595,842));c.setFont('Test',10)
  for i,t in enumerate(['Градостроительный план земельного участка','ГПЗУ № РФ-69-3-17-3-01-2026-0927','Городской округ: Тверь','Кадастровый номер земельного участка: 69:40:0000000:53','Площадь земельного участка: 14000 м²','Дата выдачи 01.01.2026']):
   c.drawString(35,810-i*17,t)
  c.save()
  cfg=server.Config('smoke','synthetic_test_password_123','https://example.invalid','',td)
  srv=server.create_server(cfg,port=0,bind='127.0.0.1',norm_sources=[],radar_auto=False)
  assert srv.pdf86_available
  cfg.origin=f'https://127.0.0.1:{srv.server_port}'
  cert=Path(td)/'cert.pem';key=Path(td)/'key.pem'
  subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-keyout',str(key),'-out',str(cert),'-days','1','-nodes','-subj','/CN=localhost'],check=True,capture_output=True)
  ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);ctx.load_cert_chain(cert,key);srv.socket=ctx.wrap_socket(srv.socket,server_side=True)
  threading.Thread(target=srv.serve_forever,daemon=True).start()
  try:
   with sync_playwright() as pw:
    op={'headless':True,'args':['--no-sandbox']}
    if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
    browser=pw.chromium.launch(**op)
    p=browser.new_page(ignore_https_errors=True,viewport={'width':1366,'height':930},http_credentials={'username':'smoke','password':'synthetic_test_password_123'})
    seen=[]
    def route(r):
     seen.append(r.request.url)
     r.continue_()
    p.route('**/api/intake86/pdf',route)
    p.on("dialog",lambda d:d.accept())
    p.goto(cfg.origin+'/');p.wait_for_function('window.Intake781 && window.Studio')
    p.evaluate("Studio.setWorkView('legacy')");p.evaluate('Studio.go("wizard")')
    p.locator('#area27').fill('14000');p.locator('#s27cad').evaluate('e=>e.closest("details").open=true');p.locator('#s27cad').fill('69:40:0000000:53');p.locator('#form27 button[type=submit]').click()
    p.locator('#intake781Home').wait_for(state='attached')
    if not p.locator('#intake781Home').evaluate('e=>e.open'):p.locator('#intake781Home > summary').click()
    assert p.locator('#i86DoubleLabel').is_visible() and not p.locator('#i86DoublePdf').is_checked()
    p.locator('#i86DoublePdf').check()
    before=p.evaluate('JSON.stringify(state)')
    p.locator('#i781Files').set_input_files(str(src))
    p.locator('#i781Docs [data-i781-doc]').wait_for(timeout=40000)
    p.wait_for_function('!document.querySelector("#i781Files").disabled')
    out=p.locator('#i781Docs').inner_text()
    assert len(seen)==1,seen
    assert 'кандидаты, КН, муниципалитет и страницы совпадают' in out,out
    assert p.evaluate('JSON.stringify(state)')==before
    assert 'PDF SHA256' in out
    # Deliberate user confirmation is the only mutation in opted-in mode.
    p.locator('[data-i792-all]').click();p.locator('[data-i792-apply]').click()
    assert p.evaluate('JSON.stringify(state)')!=before
    assert p.evaluate("state.gip.land.provenance.gpzu.sources[0].file.includes('PDF SHA256')")
    assert p.evaluate("!state.gip.land.provenance.gpzu.autoRead")
    browser.close();print('PASS actual browser PDF.js + server pdfplumber; explicit opt-in, hash, matched candidates, no auto-transfer')
  finally:srv.shutdown();srv.server_close()
if __name__=='__main__':main()
