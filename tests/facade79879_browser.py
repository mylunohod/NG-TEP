"""Synthetic full user flow: visual-only facade changes, role separation, exports, viewport checks."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng798'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        op={'headless':True,'args':['--no-sandbox']}
        if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
        b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1366,'height':930},accept_downloads=True);errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('dialog',lambda d:d.accept() if d.type=='confirm' else d.dismiss())
        p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((f'http://127.0.0.1:{server.server_port}/','data:','blob:')) else r.abort())
        p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Studio && window.Concept796 && window.Facade798 && window.Facade798UI')
        q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
        p.locator('[data-act="go-concept796"]').click();p.locator('[data-c796-root]').wait_for()
        def btn(k):return p.locator(f'[data-c796-action="{k}"]')
        def ch(k):return p.locator(f'[data-f798-choice="{k}"]')
        def style(k):return p.locator(f'[data-f798-style="{k}"]')
        def svg():return p.locator('[data-c796-svg]')
        def markup():return svg().evaluate('e=>e.outerHTML')
        core=p.evaluate('JSON.stringify(state)')
        assert not p.evaluate('Studio.isEngineer()')
        btn('demo').click();p.locator('[data-c796-variant="2"]').wait_for()
        metrics=p.locator('[data-c796-metrics]').inner_text()
        btn('iso').click();assert svg().locator('.f798opening').count()>0
        assert ch('floor').count()==0
        assert not p.locator('[data-c796-target-compare]').is_visible()
        btn('facade').click();before=markup();assert 'УСЛОВНЫЙ ВИЗУАЛЬНЫЙ ФАСАД' in before
        style('material').select_option('plaster');style('color').fill('#f0bca8');style('pattern').select_option('lodgias');style('entrance').uncheck()
        btn('facadeApply').click();after=markup();assert after!=before and '#f0bca8' in after
        assert svg().locator('.f798lodge').count()>0 and svg().locator('.f798entry').count()==0
        ch('previewFace').select_option('1');assert 'сторона B' in markup() and '#f0bca8' in markup()
        ch('previewFace').select_option('0')
        assert p.locator('[data-c796-metrics]').inner_text()==metrics
        assert p.evaluate('JSON.stringify(state)')==core
        with p.expect_download() as e:btn('share').click()
        data=json.loads(Path(e.value.path()).read_text())
        assert 'facadeVisual' in data['scenes'][0] and '#f0bca8' in json.dumps(data['scenes'][0]['facadeVisual'])
        with p.expect_download() as e:btn('svg').click()
        vector=Path(e.value.path()).read_text()
        assert 'УСЛОВНЫЙ ВИЗУАЛЬНЫЙ ФАСАД' in vector and '#f0bca8' in vector and 'data-c796-svg' not in vector
        p.locator('[data-c796-variant="1"]').click();assert '#f0bca8' not in markup()
        p.locator('[data-c796-variant="0"]').click();assert '#f0bca8' in markup()
        btn('expand').click();assert btn('expand').get_attribute('aria-expanded')=='true';svg().press('Escape');assert btn('expand').get_attribute('aria-expanded')=='false'
        for w in [320,390,768,1366,1920]:
            p.set_viewport_size({'width':w,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
            assert svg().bounding_box()['width']>0
            if w in [390,1366]:p.locator('[data-c796-root]').screenshot(path=str(OUT/f'facade798-{w}.png'),animations='disabled')
        p.set_viewport_size({'width':1366,'height':930});btn('facadeReset').click();assert '#f0bca8' not in markup()
        btn('top').click();assert 'УСЛОВНЫЙ ВИЗУАЛЬНЫЙ ФАСАД' not in markup()
        p.locator('[data-act="pro"]').click();p.locator('[data-c796-root]').wait_for()
        btn('demo').click();p.locator('[data-c796-variant="2"]').wait_for();btn('facade').click()
        p.locator('.f798advanced summary').click();ch('face').select_option('0');ch('floor').select_option('2');ch('section').select_option('0')
        style('material').select_option('panel');style('color').fill('#29a9b9');btn('facadeApply').click()
        assert '#29a9b9' in markup();ch('previewFace').select_option('1');assert '#29a9b9' not in markup()
        assert not errors,errors
        b.close();print('PASS facade: material, colour, openings, entrance, face/floor/section, role, immutable project, preserved variant, reset, exports, five viewport widths')
finally:
    server.shutdown();server.server_close()
