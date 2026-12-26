"""Public UI entry, synthetic quarter optimization, exact read-only scenario comparison."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ngheight'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        op={'headless':True,'args':['--no-sandbox']}
        if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
        b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1366,'height':930},accept_downloads=True);errs=[]
        p.on('pageerror',lambda e:errs.append(str(e)))
        p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((f'http://127.0.0.1:{server.server_port}/','data:','blob:')) else r.abort())
        p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Studio&&window.Quarter800&&window.Concept796UI')
        q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
        p.locator('[data-act=go-concept796]').click();p.locator('[data-c796-root]').wait_for()
        def btn(k):return p.locator(f'[data-c796-action="{k}"]')
        btn('quarter').click();btn('demo').click();p.locator('[data-c796-variant="0"]').wait_for(timeout=30000)
        before=p.evaluate('JSON.stringify(state)')
        controls=p.locator('[data-q800-controls]');mode=controls.locator('[data-q800-input=searchModes]')
        assert mode.is_visible()
        assert mode.input_value()=='fixed'
        mode.select_option('compare')
        assert p.locator('[data-c796-variant]').count()==0
        btn('build').click();p.locator('[data-c796-variant="2"]').wait_for(timeout=30000)
        compare=p.locator('[data-c796-compare]');compare.evaluate('(el)=>el.parentElement.open=true')
        assert 'Тип компоновки' in compare.inner_text()
        assert 'Этажность корпусов' in compare.inner_text()
        assert 'Баланс целей' in compare.inner_text()
        details=p.locator('[data-q800-result]')
        assert 'Предварительно' in details.inner_text()
        p.locator('[data-c796-variant="1"]').click()
        assert 'Вариант 2 (выбран)' in compare.inner_text()
        assert p.locator('svg .c796buildingLabel').count()==3
        btn('iso').click();assert p.locator('svg .c796buildingLabel').count()==3
        with p.expect_download() as e:btn('share').click()
        data=json.loads(Path(e.value.path()).read_text())
        assert len(data['scenes'])==3
        assert len({tuple(o['floors'] for o in s['objects'] if o['kind']=='building') for s in data['scenes']})>1
        assert len({s['quarterType'] for s in data['scenes']})>1
        assert all(not s.get('source') and all(m['id']!='budget:housing' for m in s['metrics']) for s in data['scenes'])
        assert p.evaluate('JSON.stringify(state)')==before
        for w in [390,768,1366]:
            p.set_viewport_size({'width':w,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
            if w in [390,1366]:p.locator('[data-c796-root]').screenshot(path=str(OUT/f'height83-{w}.png'),animations='disabled')
        assert not errs,errs
        b.close();print('PASS height83 browser: real UI entry, visible comparison mode, distinct geometry/elevations, safe export, immutable project, responsive widths')
finally:
    server.shutdown();server.server_close()
