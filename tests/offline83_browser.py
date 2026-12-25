"""Browser acceptance for static/offline-first core. Runs real controls with all
third-party requests blocked; no real parcel or RSO service. This does not claim
that external maps or document provider services work when offline."""
import functools
import http.server
import json
import os
from pathlib import Path
import threading
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng-offline83'))
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    errors=[];blocked=[];bad=[]
    origin=f'http://127.0.0.1:{srv.server_port}'
    try:
        with sync_playwright() as pw:
            op={'headless':True,'args':['--no-sandbox','--disable-webgl']}
            if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
            b=pw.chromium.launch(**op)
            ctx=b.new_context(viewport={'width':1366,'height':930},locale='ru-RU',timezone_id='Europe/Moscow',reduced_motion='reduce')
            def intercept(route):
                u=urlparse(route.request.url)
                if u.scheme in ('data','blob') or (u.scheme,u.hostname,u.port)==('http','127.0.0.1',srv.server_port):
                    route.continue_()
                else:
                    blocked.append(f'{u.scheme}://{u.netloc}{u.path}')
                    route.abort('blockedbyclient')
            ctx.route('**/*',intercept)
            p=ctx.new_page()
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('dialog',lambda d:d.accept())
            p.on('response',lambda r:bad.append([r.status,r.url]) if r.status>=400 and r.url.startswith(origin) else None)
            p.goto(origin+'/')
            p.wait_for_function('window.Studio && window.Work79Engine && window.NGRelease')
            form=p.locator('#work79QuickForm')
            form.locator('[name=region]').select_option('tver')
            form.locator('[name=area]').fill('12000')
            form.locator('button[type=submit]').click()
            p.wait_for_function('Number(state.shared.land)===12000')
            p.locator('#work79 .w79scenario[data-work79-selected=true]').wait_for()
            p.locator('#work79Network [data-work79-network]').first.wait_for()
            ids=set(p.locator('#work79Network [data-work79-network]').evaluate_all('els=>els.map(x=>x.dataset.work79Network)'))
            assert ids=={'power','water','sewer','heat','rain','fire','gas','tel'},ids
            expected=p.evaluate("Work79Engine.assess(state,{mode:'manager'}).metrics.map(x=>[x.id,x.value])")
            for width in (1920,1366,390):
                p.set_viewport_size({'width':width,'height':930 if width>=1000 else 844})
                p.evaluate("async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}")
                assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),width
                assert p.locator('#work79').is_visible()
                p.screenshot(path=str(OUT/f'offline83-manager-{width}.png'))
            p.set_viewport_size({'width':1366,'height':930})
            # Keyboard activated actual role toggle. It does not change calculation results.
            toggle=p.locator('#ng27 button[data-act=pro]')
            toggle.focus();toggle.press('Enter')
            p.wait_for_function('Studio.isEngineer()')
            eq=p.evaluate("Work79Engine.assess(state,{mode:'engineer'}).metrics.map(x=>[x.id,x.value])")
            a=dict(expected);c=dict(eq)
            for k in ('apartments','area','population','kz','kpd'):
                assert k in a and k in c and c[k]==a[k],(k,a.get(k),c.get(k))
            p.screenshot(path=str(OUT/'offline83-engineer.png'))
            # No-WebGL is an explicit test condition; no false claim of WebGL rendering.
            p.locator('#ng27 button[data-act=boss]').click();p.wait_for_function('!Studio.isEngineer()')
            assert p.evaluate("Work79Engine.assess(state,{mode:'manager'}).metrics.map(x=>[x.id,x.value])")==expected
            p.reload();p.wait_for_function('Number(state.shared.land)===12000')
            assert p.evaluate("Work79Engine.assess(state,{mode:'manager'}).metrics.map(x=>[x.id,x.value])")==expected
            assert not errors,errors
            # Explicitly no remote traffic after a simple synthetic project (maps not activated).
            assert not blocked,blocked
            # Local static backend probes can legitimately be absent on static hosting.
            unexpected=[x for x in bad if not urlparse(x[1]).path.startswith(('/api/','/healthz','/favicon.ico'))]
            assert not unexpected,unexpected
            b.close()
    finally:
        srv.shutdown();srv.server_close()
        (OUT/'offline83.json').write_text(json.dumps({'pageErrors':errors,'blockedThirdParty':blocked,'localHTTPFailures':bad},ensure_ascii=False,indent=2))
    print('PASS offline83: third-party requests blocked, 8 networks, keyboard role parity, 1920/1366/390 widths, reload, WebGL-disabled core')
if __name__=='__main__':main()
