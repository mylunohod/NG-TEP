"""Radar acceptance via Studio entry and explicit source checks. Synthetic fixtures only."""
import functools
import http.server
import json
import os
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
RECORD={"title":"Учебная карточка QA","source":"manual","sourceId":"Q-1","sourceUrl":"https://synthetic.gov.ru/qa","sourceDate":"2026-12-24","region":"vladimir","regionCode":"33","municipality":"Владимир","cad":"33:99:999999:999999","areaM2":10000,"areaBasis":"parcel","status":"auction_open","type":"krt","price":15000000,"pricePurpose":"krt_right","obligations":"Тестовый текст, не реальная сделка","geometry":{"type":"Polygon","coordinates":[[[1,1],[1.1,1],[1.1,1.1],[1,1.1],[1,1]]]},"geometryCrs":"EPSG:4326","geometryEvidence":"Учебный контур"}
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_GET(self):
        if self.path=='/demo':
            b=(ROOT/'index.html').read_text().replace('<head>','<head><meta name="ng-public-demo" content="true">',1).encode()
            self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
        else: return super().do_GET()
def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            op={'headless':True,'args':['--no-sandbox']}
            if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
            b=pw.chromium.launch(**op)
            p=b.new_page(viewport={'width':1366,'height':930})
            errors=[];requests=[];dialogs=[];allow=[False];p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('request',lambda r:requests.append(r.url))
            p.on('dialog',lambda d:(dialogs.append(d.message),d.accept() if allow[0] else d.dismiss()))
            base=f'http://127.0.0.1:{srv.server_port}'
            p.route('**/api/session',lambda r:r.fulfill(json={'radar82':True,'radarAuto':True,'session':'synthetic-session'}))
            partial={'schema':'ng-radar-v1','records':[{**RECORD,'sourceId':'Q-2','title':'Ранний учебный сигнал','publicationOnly':True,'cad':None,'areaM2':None}],'sourceStatus':{'state':'partial','checkedAt':'2026-12-24T17:00:00Z','details':[{'id':'qa','label':'QA','state':'manual','message':'Учебный результат'}]}}
            p.route('**/api/radar',lambda r:r.fulfill(json=partial))
            def check(r):
                assert r.request.method=='POST' and r.request.post_data=='{}'
                assert r.request.headers.get('x-tep-session')=='synthetic-session'
                r.fulfill(json=partial)
            p.route('**/api/radar/check',check)
            def open_radar():
                p.locator('[data-act=go-plot]').first.click()
                p.locator('[data-act=go-radar]').first.click()
                p.locator('[data-r82]').wait_for()
            p.goto(base+'/');p.wait_for_function('window.Studio && window.RadarUI');open_radar()
            original=p.evaluate('JSON.stringify(state)')
            assert not any('/api/radar' in r for r in requests)
            p.locator('[data-r82-file]').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps([RECORD]).encode()})
            p.locator('[data-r82-key]').first.wait_for()
            assert p.evaluate('JSON.stringify(state)')==original
            assert p.locator('[data-r82-mapkey]').count()==0
            allow[0]=True;p.locator('[data-r82-action=confirm-geometry]').click()
            assert p.locator('[data-r82-mapkey]').count()==1
            allow[0]=False
            p.locator('[data-r82-action=refresh]').click()
            p.get_by_text('Серверные записи обработаны.',exact=False).wait_for()
            assert p.locator('[data-r82-key]').count()==2
            p.locator('[data-r82-action=check]').click();p.get_by_text('Серверные записи обработаны.',exact=False).wait_for()
            p.locator('[data-r82-key]').filter(has_text=RECORD['title']).click()
            p.locator('[data-r82-action=pick]').click()
            with p.expect_download() as selected:
                p.locator('[data-r82-action=exportPicked]').click()
            subset=json.loads(Path(selected.value.path()).read_text())
            assert len(subset['records'])==len(subset['history'])==1
            assert subset['records'][0]['title']==RECORD['title']
            assert p.evaluate('JSON.stringify(state)')==original
            p.locator('[data-r82-confirm]').check()
            # Existing current project replacement must remain a separate confirmation.
            p.evaluate("state.opt.name='Предыдущий проект'")
            prior=p.evaluate('JSON.stringify(state)')
            p.locator('[data-r82-action=transfer]').click()
            assert p.evaluate('JSON.stringify(state)')==prior
            allow[0]=True;p.locator('[data-r82-confirm]').check();p.locator('[data-r82-action=transfer]').click()
            p.wait_for_function("state.radar82?.record?.cad==='33:99:999999:999999'")
            assert p.evaluate('state.shared.land')==10000
            assert p.evaluate('state.opt.vMode')=='ordinary'
            assert p.evaluate("state.radar82.record.price===15000000")
            assert p.locator('.r82context').count()==1
            open_radar()
            for w in (1366,1024,390):
                p.set_viewport_size({'width':w,'height':900})
                assert p.locator('[data-r82]').evaluate('(e)=>e.scrollWidth<=e.clientWidth+2'),w
            assert not errors,errors
            demo=b.new_page(viewport={'width':390,'height':844});net=[]
            demo.on('request',lambda r:net.append(r.url));demo.goto(base+'/demo');demo.wait_for_function('window.Studio && window.RadarUI')
            demo.locator('[data-act=go-plot]').first.click();demo.locator('[data-act=go-radar]').first.click();demo.locator('[data-r82]').wait_for()
            assert demo.locator('[data-r82-demo]').is_visible() and not demo.locator('[data-r82-private]').first.is_visible()
            assert demo.locator('[data-r82-action=transfer]').count()==0
            assert not any('/api/radar' in r for r in net)
            assert demo.locator('[data-r82]').evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
            b.close();print('Radar UI acceptance passed')
    finally:srv.shutdown()
if __name__=='__main__':main()
