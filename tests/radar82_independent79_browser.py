"""Independent synthetic Radar UI/transfer acceptance; all external requests denied.

Uses the actual app and visible controls. No official endpoints or real cadastre queried.
"""
import functools, http.server, json, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(os.environ.get('RADAR_APP_ROOT',Path(__file__).resolve().parents[1]))/'dist'
NOW='2026-12-24T15:00:00Z'
BASE={'source':'municipal','sourceId':'QA-001','sourceUrl':'https://radar-fixture-a.gov.ru/notice/900001','sourceDate':'2020-12-21','region':'vladimir','regionCode':'33','municipality':'Владимир','title':'Синтетический контроль ЗУ','type':'krt','status':'unknown','cad':'33:99:999999999999:999999999999','areaM2':25123.5,'areaBasis':'parcel','price':11000000,'pricePurpose':'krt_right','obligations':'Синтетическое обязательство, не реальные условия'}
OTHER={**BASE,'sourceId':'QA-002','title':'Только синтетическая публикация','publicationOnly':True,'areaBasis':'territory','areaM2':80000,'cad':None}
BAD={**BASE,'sourceId':'QA-003','title':'<img src=x onerror=globalThis.radarAuditPwned=1>','sourceUrl':'javascript:globalThis.radarAuditPwned=2','cad':None,'areaM2':None}

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass

def main():
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
    threading.Thread(target=server.serve_forever,daemon=True).start(); origin=f'http://127.0.0.1:{server.server_port}/'
    try:
      with sync_playwright() as pw:
        opts={'headless':True,'args':['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}
        if os.environ.get('CHROME_EXECUTABLE'):opts['executable_path']=os.environ['CHROME_EXECUTABLE']
        b=pw.chromium.launch(**opts);errors=[];external=[];radar_requests=[]
        def route(r):
            target=r.request.url
            if target.startswith((origin,'data:','blob:')):
                if '/api/radar' in target:
                    radar_requests.append((r.request.method,target))
                    # No private server for this synthetic static Site; explicit offline response.
                    return r.fulfill(status=503,content_type='application/json',body='{"error":"synthetic offline"}')
                return r.continue_()
            external.append(target);return r.abort()
        p=b.new_page(viewport={'width':1366,'height':930})
        p.route('**/*',route);p.on('pageerror',lambda e: errors.append(str(e)))
        dialogs=[];accept=[True]
        def answer(d):dialogs.append(d.message);d.accept() if accept[0] else d.dismiss()
        p.on('dialog',answer);p.goto(origin);p.wait_for_function('!!window.Studio && !!window.RadarEngine && !!window.Work79')
        # Seed existing project via real quick form, so cancel must protect it.
        q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
        before=p.evaluate('JSON.stringify(state)');assert p.evaluate('state.shared.land')==12000
        # Use visible workspace navigation if exposed, otherwise route directly for isolation check.
        nav=p.locator('#ng27 [data-act="go-radar"]:visible').first
        if not nav.count():
            p.locator('#ng27 [data-act=go-plot]:visible').first.click()
        p.locator('#ng27 [data-act=go-radar]:visible').first.click()
        root=p.locator('[data-r82]');root.wait_for();snap=lambda:p.evaluate('JSON.stringify(state)')
        assert snap()==before
        f=p.locator('[data-r82-file]');f.set_input_files({'name':'radar-qa.json','mimeType':'application/json','buffer':json.dumps([BASE,OTHER,BAD],ensure_ascii=False).encode()})
        p.get_by_text(BASE['title'],exact=True).first.wait_for();assert snap()==before
        assert p.evaluate('globalThis.radarAuditPwned == null');assert not p.locator('[data-r82] a[href^="javascript:"]').count()
        # Importing and reviewing do not change the active project.
        card=p.locator('[data-r82-key]').filter(has_text=BASE['title']).first
        card.click();assert snap()==before
        transfer=p.locator('[data-r82-action=transfer]');confirm=p.locator('[data-r82-confirm]')
        assert transfer.is_disabled();confirm.check();assert transfer.is_enabled()
        # Existing project explicit cancel must preserve current project; then accept.
        accept[0]=False;transfer.click();assert snap()==before;assert dialogs
        accept[0]=True
        # UI may rerender after cancel; regain explicit confirmation if needed.
        if not confirm.is_checked():confirm.check()
        transfer.click();p.wait_for_function('state.shared.land===25123.5')
        assert p.evaluate('state.opt.region')=='vladimir';assert p.evaluate('state.planning.site.cad')==BASE['cad']
        # КРТ status is not a legal regime, price/geometry are not inserted into TEP/economics.
        assert p.evaluate('state.opt.vMode')=='ordinary'
        assert p.evaluate('JSON.stringify(state.econ77||state.economy75||{})').find('11000000')<0
        assert p.evaluate('JSON.stringify(state.planning.site)').find('11000000')<0
        assert p.evaluate('state.radar82.record.price')==11000000
        assert p.evaluate('state.radar82.record.geometry') is None
        assert p.evaluate('state.radar82.record.obligations')==BASE['obligations']
        private_cache=p.evaluate("localStorage.getItem('ngtep-radar82-local-v1')")
        assert private_cache and BASE['title'] in private_cache
        p.reload();p.wait_for_function('!!window.Studio && state.shared.land===25123.5');assert p.evaluate('state.radar82.record.obligations')==BASE['obligations']
        # Public mode from fresh browser context: synthetic only, no radar network, no import/transfer.
        d=b.new_page(viewport={'width':390,'height':844});d.route('**/*',route)
        d.add_init_script('document.addEventListener("DOMContentLoaded",()=>{const m=document.createElement("meta");m.name="ng-public-demo";m.content="true";document.head.append(m)},true)')
        d.add_init_script('localStorage.setItem("ngtep-radar82-local-v1",'+json.dumps(private_cache)+')')
        d.on('pageerror',lambda e:errors.append(str(e)));d.goto(origin);d.wait_for_function('!!window.Studio && !!window.RadarEngine')
        # No private records in fresh public context; use route API for public isolation (UI path tested above).
        n=len(radar_requests);public_before=d.evaluate('JSON.stringify(state)');d.evaluate("Studio.go('radar')");d.locator('[data-r82]').wait_for()
        assert 'Учеб' in d.locator('[data-r82]').inner_text();assert BASE['title'] not in d.locator('[data-r82]').inner_text()
        assert not d.locator('[data-r82-file]:visible').count();assert not d.locator('[data-r82-action=refresh]:visible').count();assert not d.locator('[data-r82-action=check]:visible').count()
        assert not d.locator('[data-r82-action=transfer]:visible').count()
        for width in [320,390,768,1024,1440,1920]:
            d.set_viewport_size({'width':width,'height':900});d.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert d.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),width
        assert len(radar_requests)==n,radar_requests;assert d.evaluate('JSON.stringify(state)')==public_before
        assert d.evaluate("localStorage.getItem('ngtep-radar82-local-v1')")==private_cache
        assert not external,external;assert not errors,errors
        b.close();print('PASS independent Radar UI: import, XSS, project invariance, explicit cancel/transfer, separate ordinary norm & price, public synthetic gate, 6 widths')
    finally:server.shutdown();server.server_close()
if __name__=='__main__':main()
