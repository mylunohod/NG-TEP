"""Actual browser DOM XML parser and intake gate (synthetic only)."""
import functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
XML='''<extract_about_property_land><details_statement><group_top_requisites>
<date_formation>2026-01-01</date_formation><registration_number>TEST-1</registration_number>
</group_top_requisites></details_statement><land_record><object><common_data>
<cad_number>69:40:0000000:53</cad_number></common_data></object><params><area><value>14000</value></area>
</params><address_location><address><readable_address>г. Тверь, ул. Учебная, д. 1</readable_address>
</address></address_location></land_record></extract_about_property_land>'''
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
def main():
 srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 try:
  with sync_playwright() as pw:
   op={'headless':True,'args':['--no-sandbox']}
   if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
   browser=pw.chromium.launch(**op);p=browser.new_page(viewport={'width':1366,'height':930})
   p.goto(f'http://127.0.0.1:{srv.server_port}/');p.wait_for_function('window.Egrn47 && window.Intake781 && window.Studio')
   out=p.evaluate('''async x=>{
    const f=s=>new File([s],'ЕГРН учебный.xml',{type:'application/xml'}),project={opt:{region:'tver',scope:'shared'}};
    const d=await Intake781.readFile(f(x),project);
    const cases=[
      '<!DOCTYPE x [<!ENTITY ext SYSTEM "file:///etc/passwd">]>'+x,
      '<?xml-stylesheet href="https://attacker.invalid"?>'+x,
      x.replace('<extract_about_property_land>','<extract_about_property_land xmlns="urn:unknown">'),
      x.replace('<params>','<params xmlns="urn:unknown">'),
      x.replace('<cad_number>','<cad_number>69:40:0000000:54</cad_number><cad_number>')
    ];let rejected=0;for(const c of cases){try{await Intake781.readFile(f(c),project)}catch{rejected++}}
    const wrong=await Intake781.readFile(f(x.replace('г. Тверь','Калининский район')),project);
    const missing=await Intake781.readFile(f(x.replace('<value>14000</value>','')),project);
    const future=await Intake781.readFile(f(x.replace('2026-01-01','2099-01-01')),project);
    return {pass:!d.verification86.block,withoutGeometry:d.card.area===null,hash:/XML SHA256 [a-f0-9]{64}/.test(d.name),rejected,wrong:wrong.verification86.block,missing:missing.verification86.block,future:future.verification86.block}
   }''',XML)
   assert out=={'pass':True,'withoutGeometry':True,'hash':True,'rejected':5,'wrong':True,'missing':True,'future':True},out
   p.evaluate("Studio.setWorkView('legacy')");p.evaluate('Studio.go("wizard")')
   p.locator('#area27').fill('14000');p.locator('#s27cad').evaluate('e=>e.closest("details").open=true');p.locator('#s27cad').fill('69:40:0000000:53');p.locator('#form27 button[type=submit]').click()
   p.locator('#intake781Home').wait_for(state='attached')
   if not p.locator('#intake781Home').evaluate('e=>e.open'):p.locator('#intake781Home > summary').click()
   assert p.locator('#i86DoubleLabel').is_hidden()
   before=p.evaluate('JSON.stringify(state)')
   p.locator('#i781Files').set_input_files({'name':'ЕГРН учебный.xml','mimeType':'application/xml','buffer':XML.encode()})
   p.locator('#i781Docs [data-i781-doc]').wait_for()
   assert 'после ручной сверки' in p.locator('#i781Docs').inner_text()
   assert p.evaluate('JSON.stringify(state)')==before
   browser.close();print('PASS intake86 XML: known profile + SHA, no geometry, 5 malicious structures rejected, wrong municipality/missing/future blocked, explicit browser review')
 finally:srv.shutdown();srv.server_close()
if __name__=='__main__':main()
