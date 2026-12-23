"""Browser-to-real HTTPS server and mock Zemelya API: no billable query."""
import json, os, ssl, subprocess, sys, tempfile, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server
from test_geo781 import CAD, OTHER, mock, KEY
from server77_browser import wait_for, USER, PASSWORD

def main():
 with tempfile.TemporaryDirectory() as td:
  cert=Path(td)/'cert.pem';key=Path(td)/'key.pem'
  subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-keyout',str(key),'-out',str(cert)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,check=True)
  cfg=server.Config(USER,PASSWORD,'https://localhost',KEY,data=td)
  calls=[];pending=threading.Event();release=threading.Event()
  def base(cad,key):
   calls.append(('base',cad))
   return mock(cad)
  def extended(cad,key,fields,radius):
   calls.append(('extended',cad,fields,radius))
   if len(calls)==3:
    pending.set();release.wait(8)
   return mock(cad)
  srv=server.create_server(cfg,port=0,bind='127.0.0.1',lookup=base);srv.lookup_context=extended
  cfg.origin=f'https://localhost:{srv.server_port}'
  ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);ctx.load_cert_chain(cert,key)
  srv.socket=ctx.wrap_socket(srv.socket,server_side=True)
  threading.Thread(target=srv.serve_forever,daemon=True).start()
  try:
   with sync_playwright() as pw:
    args={'headless':True,'args':['--no-sandbox']}
    if os.environ.get('CHROME_EXECUTABLE'):args['executable_path']=os.environ['CHROME_EXECUTABLE']
    elif Path('/usr/bin/chromium').exists():args['executable_path']='/usr/bin/chromium'
    b=pw.chromium.launch(**args)
    c=b.new_context(ignore_https_errors=True,http_credentials={'username':USER,'password':PASSWORD},viewport={'width':1500,'height':1000})
    p=c.new_page();p.on('dialog',lambda d:d.accept())
    p.goto(cfg.origin+'/');wait_for(p,'window.Studio && window.Geo781')
    p.evaluate("Studio.setWorkView('legacy')")
    p.evaluate('Studio.go("wizard")');p.locator('#area27').fill('8000');p.locator('#form27 button[type=submit]').click()
    p.locator('button[data-act=pro]').first.click()
    p.evaluate("""(cad)=>{state.opt.region='tver';state.gip=state.gip||{};state.gip.land=state.gip.land||{};state.gip.land.cad=cad;if(state.decision35?.land?.main)state.decision35.land.main.cad=cad;if(state.planning?.site){state.planning.site.cad=cad;state.planning.site.demo=false;}Studio.go('map30')}""",CAD)
    p.locator('#m30Query').fill(CAD)
    wait_for(p,'!document.querySelector("#m30Online").disabled')
    snap=p.evaluate('JSON.stringify(state)')
    p.locator('#m30Online').click()
    panel=p.locator('.geo781')
    panel.wait_for(state='visible')
    panel.locator('summary').click()
    assert calls==[('base',CAD)]
    panel.locator('[data-g781request]').click()
    wait_for(p,'document.querySelector("[data-g781status]").textContent.includes("Получено")')
    assert len(calls)==2 and p.evaluate('JSON.stringify(state)')==snap
    panel.locator('[data-g781save]').click()
    assert 'сохранён локально' in panel.locator('[data-g781status]').inner_text()
    panel.locator('[data-g781read]').click()
    assert 'Открыт справочный снимок' in panel.locator('[data-g781status]').inner_text()
    assert len(calls)==2 and p.evaluate('JSON.stringify(state)')==snap
    # Change current query, no paid requests or old writes permitted.
    panel.locator('[data-g781request]').click()
    assert pending.wait(5)
    p.locator('#m30Query').fill(OTHER)
    release.set()
    panel.wait_for(state='detached')
    p.wait_for_timeout(300)
    assert len(calls)==3 and p.evaluate('JSON.stringify(state)')==snap
    # Previous reference snapshot remains the only explicitly stored one.
    assert p.evaluate("(cad)=>localStorage.getItem('ng-context781:'+cad)",OTHER) is None
    c.close();b.close()
   print('PASS geo781 browser (real HTTPS, mock selected fields, explicit save/load, stale query, state untouched)')
  finally:srv.shutdown();srv.server_close()
if __name__=='__main__':main()
