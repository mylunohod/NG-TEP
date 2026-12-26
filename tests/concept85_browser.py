"""Actual UI entry; confirm detached preliminary passport, comparison and local exports."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ngconcept85'));OUT.mkdir(parents=True,exist_ok=True)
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
        p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Studio&&window.Concept85&&window.Quarter800&&window.Concept796UI')
        q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
        p.locator('[data-act=go-concept796]').click();p.locator('[data-c796-root]').wait_for()
        def btn(k):return p.locator(f'[data-c796-action="{k}"]')
        btn('quarter').click();btn('demo').click();p.locator('[data-c796-variant="0"]').wait_for(timeout=40000)
        before=p.evaluate('JSON.stringify(state)')
        assert btn('c85-build').is_visible()
        assert p.locator('.c85panel').count()==0
        btn('c85-build').click();panel=p.locator('.c85panel');panel.wait_for()
        assert 'Вариант 1' in panel.inner_text()
        panel.locator('.c85table summary').click()
        assert 'Вода · жилая часть' in panel.inner_text()
        assert 'Полная стоимость проекта' in panel.inner_text()
        with p.expect_download() as e:btn('c85-export').click()
        data=json.loads(Path(e.value.path()).read_text())
        assert data['selected']==0 and data['demo'] and data['preliminary']
        assert all(s['cost']['fullCost'] is None and s['quantities']['sales'] is None for s in data['scenarios'])
        assert all(r['value'] is None for s in data['scenarios'] for r in s['engineering'] if r['id'].startswith('rso:'))
        assert all(next(r for r in s['engineering'] if r['id']=='water')['value']>=0 for s in data['scenarios'])
        p.locator('[data-c796-variant="1"]').click()
        assert 'Вариант 2' in panel.inner_text()
        with p.expect_download() as e:btn('c85-print').click()
        html=Path(e.value.path()).read_text()
        assert 'Вариант 2' in html and 'Сохранить в PDF' in html and 'Полная стоимость проекта' in html
        assert p.evaluate('JSON.stringify(state)')==before
        for w in [390,768,1366]:
            p.set_viewport_size({'width':w,'height':930})
            p.locator('.c85table').evaluate('(el)=>el.open=true')
            p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
            if w in [390,1366]:panel.screenshot(path=str(OUT/f'concept85-{w}.png'),animations='disabled')
        # Rebuild invalidates the previously confirmed snapshot.
        p.locator('[data-q800-input=floorsLow]').fill('3')
        p.locator('[data-q800-input=floorsLow]').blur()
        assert p.locator('.c85panel').count()==0 or not p.locator('.c85panel').is_visible()
        assert not errs,errs
        b.close();print('PASS concept85 browser: explicit confirmation, selected variant, engineering comparison, JSON and print HTML, unmodified project, responsive, invalidation')
finally:
    server.shutdown();server.server_close()
