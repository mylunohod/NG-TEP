"""Quarter workflow through the same user entry point; no external calls or actual project data."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng800'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        op={'headless':True,'args':['--no-sandbox']}
        if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
        b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1366,'height':930},accept_downloads=True);errors=[];external=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('dialog',lambda d:d.accept() if d.type=='confirm' else d.dismiss())
        def route(r):
            if r.request.url.startswith((f'http://127.0.0.1:{server.server_port}/','data:','blob:')):return r.continue_()
            external.append(r.request.url);return r.abort()
        p.route('**/*',route);p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Studio && window.Concept796 && window.Quarter800 && window.Quarter800UI')
        q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
        p.locator('[data-act="go-concept796"]').click();p.locator('[data-c796-root]').wait_for()
        def btn(k):return p.locator(f'[data-c796-action="{k}"]')
        def inp(k):return p.locator(f'[data-q800-input="{k}"]')
        def svg():return p.locator('[data-c796-svg]')
        core=p.evaluate('JSON.stringify(state)')
        assert not p.evaluate('Studio.isEngineer()')
        btn('quarter').click();assert btn('quarter').get_attribute('aria-pressed')=='true';assert not p.locator('[data-q800-advanced]').evaluate('e=>e.open')
        btn('demo').click();p.locator('[data-c796-variant="2"]').wait_for(timeout=30000)
        assert p.locator('[data-q800-result]').is_visible() and '4 / 6 эт.' in p.locator('[data-q800-result]').inner_text()
        assert 'Въезды, выезды и пожарный доступ не подтверждены' in p.locator('[data-q800-result]').inner_text()
        assert p.locator('.q800detail').count()==0
        assert svg().locator('[data-c796-object=yard]').count()==1
        assert any('6 эт.' in t for t in svg().locator('.c796buildingLabel').all_text_contents())
        # The select paths explicitly trigger build; every preview is an actual calculated candidate.
        for typ in ['towers','sections','perimeter']:
            inp('quarterType').select_option(typ);btn('build').click();p.locator('[data-c796-variant="2"]').wait_for(timeout=30000)
            assert p.locator('[data-c796-svg] [data-c796-object=yard]').count()==1
            assert p.locator('[data-q800-result]').is_visible()
        btn('iso').click();assert svg().locator('.c796buildingLabel').count()==3
        btn('context3d').click();canvas=p.locator('.ctx799viewport canvas');assert canvas.is_visible()
        before=canvas.evaluate('e=>e.toDataURL()');p.locator('[data-ctx-camera=right]').click();assert before!=canvas.evaluate('e=>e.toDataURL()')
        assert 'Учебное синтетическое' in p.locator('[data-ctx-caption]').inner_text()
        for w in [320,390,768,1366]:
            p.set_viewport_size({'width':w,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
            assert canvas.bounding_box()['width']>0
            if w in [390,1366]:p.locator('[data-c796-root]').screenshot(path=str(OUT/f'quarter800-3d-{w}.png'),animations='disabled')
        p.set_viewport_size({'width':1366,'height':930});btn('top').click();assert svg().locator('[data-c796-object=yard]').count()==1
        with p.expect_download() as e:btn('share').click()
        data=json.loads(Path(e.value.path()).read_text())
        assert data['kind']=='ng-tep-quarter-discussion' and data['scenes'][0]['quarter']
        assert data['scenes'][0]['floorRange']==[4,6] and not data['scenes'][0].get('source')
        with p.expect_download() as e:btn('svg').click()
        assert 'ПРЕДВАРИТЕЛЬНЫЙ ЭСКИЗ' in Path(e.value.path()).read_text()
        assert p.evaluate('JSON.stringify(state)')==core
        # Both views survive switching roles; quarter uses its own validated editor.
        p.locator('[data-act="pro"]').click();p.locator('[data-c796-root]').wait_for()
        if btn('quarter').get_attribute('aria-pressed')!='true':btn('quarter').click()
        btn('demo').click();p.locator('[data-c796-variant="2"]').wait_for(timeout=30000)
        assert p.locator('.q800detail').count()==1;p.locator('.q800detail summary').click();assert p.locator('.q800detail .q800table tbody tr').count()==3 and p.locator('.q800norm .q800table tbody tr').count()==5
        p.locator('[data-c796-select]').select_option('building-0');assert p.locator('[data-c796-edit]').count()==0;assert btn('q810-apply').is_visible()
        btn('ordinary').click();btn('demo').click();p.locator('[data-c796-variant="2"]').wait_for(timeout=30000)
        assert not p.locator('[data-q800-result]').is_visible();assert not svg().locator('[data-c796-object=yard]').count()
        btn('iso').click();assert svg().locator('.f798opening').count()>0
        assert not errors,errors
        assert not [x for x in external if '/api/interpreter' in x]
        b.close();print('PASS quarter manager/engineer, typologies, mixed floors, actual courtyard, perspective, four widths, source-safe export, original mode, no request, project immutable')
finally:
    server.shutdown();server.server_close()
