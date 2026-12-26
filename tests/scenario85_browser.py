"""Public UI entry: independent 0.85 preliminary passport and scenario comparison."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ngscenario85'));OUT.mkdir(parents=True,exist_ok=True)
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
        p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Studio&&window.Quarter800&&window.Concept796UI&&window.Concept85')
        q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
        p.locator('[data-act=go-concept796]').click();p.locator('[data-c796-root]').wait_for()
        def btn(k):return p.locator(f'[data-c796-action="{k}"]')
        btn('quarter').click();btn('demo').click();p.locator('[data-c796-variant="0"]').wait_for(timeout=30000)
        before=p.evaluate('JSON.stringify(state)')
        controls=p.locator('[data-q800-controls]')
        controls.locator('[data-q800-input=searchModes]').select_option('compare')
        btn('build').click();p.locator('[data-c796-variant="2"]').wait_for(timeout=30000)
        btn('c85-build').click()
        panel=p.locator('[data-c85-panel] .c85panel')
        assert panel.is_visible()
        assert 'Паспорт концепции · Вариант 1' in panel.inner_text()
        panel.locator('.c85table summary').click()
        assert 'Вариант 1 (выбран)' in panel.inner_text()
        assert 'Полная стоимость проекта' in panel.inner_text()
        with p.expect_download() as e:btn('c85-export').click()
        z=json.loads(Path(e.value.path()).read_text())
        assert z['preliminary'] and z['demo'] and z['selected']==0
        assert len(z['scenarios'])==3
        assert all(t['quantities']['sales'] is None and t['cost']['fullCost'] is None for t in z['scenarios'])
        assert all(all(r['value'] is None for r in t['engineering'] if r['id'].startswith('rso:')) for t in z['scenarios'])
        assert len({t['quantities']['gfa'] for t in z['scenarios']})>=2
        p.locator('[data-c796-variant="1"]').click()
        assert 'Паспорт концепции · Вариант 2' in panel.inner_text()
        with p.expect_download() as e:btn('c85-print').click()
        content=Path(e.value.path()).read_text()
        assert 'Предварительный паспорт концепции' in content and 'Вариант 2' in content
        assert 'Вариант 2 (выбран)' in content
        assert 'Полная стоимость проекта' in content
        with p.expect_download() as e:btn('c85-export').click()
        z2=json.loads(Path(e.value.path()).read_text())
        assert z2['selected']==1 and z2['scenarios']==z['scenarios']
        assert p.evaluate('JSON.stringify(state)')==before
        for w in [390,768,1366]:
            p.set_viewport_size({'width':w,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
            if w in [390,1366]:p.locator('[data-c796-root]').screenshot(path=str(OUT/f'scenario85-{w}.png'),animations='disabled')
        assert not errs,errs
        b.close();print('PASS scenario85 browser: real preliminary passport flow, variant selection, print/JSON, immutable project, responsive widths')
finally:
    server.shutdown();server.server_close()
