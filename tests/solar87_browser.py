"""Browser actual entry: validate time shadow preview, provenance, source unchanged, responsive."""
import functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ngsolar87'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        op={'headless':True,'args':['--no-sandbox']}
        if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
        b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1366,'height':930});errs=[]
        p.on('pageerror',lambda e:errs.append(str(e)))
        p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((f'http://127.0.0.1:{server.server_port}/','data:','blob:')) else r.abort())
        p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Studio&&window.Solar82&&window.Solar82UI&&window.Quarter800&&window.Concept796UI')
        q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
        p.locator('[data-act=go-concept796]').click();p.locator('[data-c796-root]').wait_for()
        def btn(k):return p.locator(f'[data-c796-action="{k}"]')
        btn('quarter').click();btn('demo').click();p.locator('[data-c796-variant="0"]').wait_for(timeout=40000)
        before=p.evaluate('JSON.stringify(state)')
        btn('solar').click();d=p.locator('.solar82-dialog');d.wait_for()
        assert 'Не нормативная инсоляция' in d.inner_text()
        d.locator('[data-solar-date]').fill('2026-03-20')
        d.locator('[data-solar-run]').click()
        output=d.locator('[data-solar-output]');r=output.locator('.solar87-snapshot');r.wait_for(timeout=20000)
        assert '12:00' in r.inner_text() and 'Солнце над горизонтом' in r.inner_text()
        path=r.locator('svg g path').get_attribute('d');assert path and len(path)>10
        slider=r.locator('[data-solar-snapshot]');slider.fill('0')
        assert '00:00' in r.inner_text() and 'Солнце под горизонтом' in r.inner_text()
        assert r.locator('svg g path').count()==0
        slider.fill('540');am=r.locator('svg g path').get_attribute('d')
        slider.fill('900');pm=r.locator('svg g path').get_attribute('d');assert am!=pm and '15:00' in r.inner_text()
        for w in [390,768,1366]:
            p.set_viewport_size({'width':w,'height':930})
            assert d.evaluate('(el)=>el.scrollWidth <= el.clientWidth+3'),w
            assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
            if w in [390,1366]:r.screenshot(path=str(OUT/f'solar87-shadow-{w}.png'),animations='disabled')
        d.locator('[data-solar-date]').fill('2026-06-21');assert output.locator('.solar87-snapshot').count()==0
        assert p.evaluate('JSON.stringify(state)')==before
        d.locator('[data-solar-close]').click();d.wait_for(state='detached',timeout=5000);assert d.count()==0
        assert not errs,errs
        b.close();print('PASS solar87 browser: actual concept entry, noon/night/morning-afternoon, responsive, source unchanged and stale clear')
finally:
    server.shutdown();server.server_close()
