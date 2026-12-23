"""Browser-to-server persistence test over test-only TLS; synthetic credentials/data."""
import os
from pathlib import Path
import ssl
import subprocess
import sys
import tempfile
import threading
import time
from playwright.sync_api import sync_playwright
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server

USER="browser"
PASSWORD="synthetic_browser_password_123"

def wait_for(page,expression,timeout=20):
 # Direct CDP evaluation of read-only test predicates; do not weaken the
 # server CSP by adding 'unsafe-eval' or enabling bypass_csp.
 deadline=time.monotonic()+timeout
 while time.monotonic()<deadline:
  try:
   if page.evaluate("Boolean("+expression+")"):return
  except Exception:
   pass
  time.sleep(0.1)
 raise AssertionError("Browser predicate not met: "+expression+"; "+page.locator("body").inner_text()[-1600:])

def main():
 with tempfile.TemporaryDirectory() as td:
  cert=Path(td)/'cert.pem';key=Path(td)/'key.pem'
  subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-keyout',str(key),'-out',str(cert)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,check=True)
  cfg=server.Config(USER,PASSWORD,'https://localhost',data=td)
  srv=server.create_server(cfg,port=0,bind='127.0.0.1')
  cfg.origin=f'https://localhost:{srv.server_port}'
  ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);ctx.load_cert_chain(cert,key)
  srv.socket=ctx.wrap_socket(srv.socket,server_side=True)
  worker=threading.Thread(target=srv.serve_forever,daemon=True);worker.start()
  try:
   with sync_playwright() as pw:
    args={'headless':True,'args':['--no-sandbox']}
    if os.environ.get('CHROME_EXECUTABLE'):args['executable_path']=os.environ['CHROME_EXECUTABLE']
    elif Path('/usr/bin/chromium').exists():args['executable_path']='/usr/bin/chromium'
    b=pw.chromium.launch(**args)
    def fresh(area):
     c=b.new_context(ignore_https_errors=True,http_credentials={'username':USER,'password':PASSWORD},viewport={'width':1500,'height':1000})
     p=c.new_page();p.on('dialog',lambda d:d.accept())
     p.goto(cfg.origin+'/');wait_for(p,'window.Studio && window.Server77')
     p.evaluate("Studio.setWorkView('legacy')")
     p.evaluate('Studio.go("wizard")');p.locator('#area27').fill(str(area));p.locator('#form27 button[type=submit]').click()
     p.locator('button[data-act=pro]').first.click();return c,p
    def open_panel(p):
     p.evaluate('Studio.go("reports")');panel=p.locator('#server77Host')
     panel.locator('summary').first.click();panel.locator('[data-s77=create]').wait_for()
     wait_for(p,'!document.querySelector("#server77Host [data-s77=create]").disabled')
     return panel
    c1,p1=fresh(8000);a=open_panel(p1)
    a.locator('[data-s77=create]').click()
    wait_for(p1,'document.querySelector("#server77Host .server77Status").textContent.includes("№1")')
    # Distinct browser context starts with a different local project.
    c2,p2=fresh(6000);b2=open_panel(p2)
    b2.locator('[data-s77=open]').first.click()
    wait_for(p2,'Number(state.shared.land)===8000')
    b2=open_panel(p2)
    p2.evaluate('state.shared.land=8100');b2.locator('[data-s77=save]').click()
    wait_for(p2,'document.querySelector("#server77Host .server77Status").textContent.includes("№2")')
    # First context retains revision #1, stale update must fail.
    p1.evaluate('state.shared.land=8200');a.locator('[data-s77=save]').click()
    wait_for(p1,'document.querySelector("#server77Host .server77Status").textContent.includes("уже изменён")')
    assert p1.evaluate('Number(state.shared.land)')==8200
    assert p2.evaluate('Number(state.shared.land)')==8100
    b2.locator('[data-s77=history]').first.click()
    b2.locator('[data-s77=restore]').first.wait_for()
    b2.locator('[data-s77=restore]').first.click()
    wait_for(p2,'document.querySelector("#server77Host .server77Status").textContent.includes("№3")')
    assert p2.evaluate('Number(state.shared.land)')==8100
    b2.locator('[data-s77=open]').first.click();wait_for(p2,'Number(state.shared.land)===8000')
    # Real browser -> test server -> mocked point provider. No billable query.
    cfg.api_token="synthetic_only_point77"
    hits=[]
    def point(lat,lon,key):
     hits.append((lat,lon))
     if len(hits)>1:return None
     return {"area_number":"69:99:9999999:991","data":{"area_data":{"cad_num":"69:99:9999999:991","specified_area":1000},"area_geometry":{"type":"Polygon","coordinates":[[[35.2495,56.2495],[35.2505,56.2495],[35.2505,56.2505],[35.2495,56.2505],[35.2495,56.2495]]]}}}
    srv.lookup_point=point
    p2.evaluate('Studio.go("map30")')
    p2.locator('#point77Panel summary').click()
    wait_for(p2,'!document.querySelector("#point77Find").disabled')
    snap=p2.evaluate("JSON.stringify(state)")
    p2.locator('#point77Lat').fill('56.25');p2.locator('#point77Lon').fill('35.25')
    assert hits==[]
    p2.locator('#point77Find').click()
    wait_for(p2,'document.querySelector("#m30Preview").textContent.includes("69:99:9999999:991")')
    assert hits==[(56.25,35.25)]
    assert p2.evaluate("JSON.stringify(state)")==snap
    p2.locator('#point77Find').click()
    wait_for(p2,'document.querySelector("#point77Status").textContent.includes("не найден")')
    assert len(hits)==2 and p2.evaluate("JSON.stringify(state)")==snap
    c1.close();c2.close();b.close()
    print('PASS server77 browser: actual HTTPS, cross-device snapshot, stale CAS conflict, no local mutation, restore history, confirmed point / 204 without mutation')
  finally:
   srv.shutdown();srv.server_close();worker.join()

if __name__=='__main__':main()
