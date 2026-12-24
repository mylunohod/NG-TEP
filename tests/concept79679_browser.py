"""Synthetic integrated Concept workspace test. No proprietary fixtures or external traffic."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng796'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        op={'headless':True,'args':['--no-sandbox']}
        if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
        b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1366,'height':930},accept_downloads=True);errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((f'http://127.0.0.1:{server.server_port}/','data:','blob:')) else r.abort())
        p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Studio && window.Concept796 && window.Concept796UI')
        assert p.evaluate('NGRelease.version')=='0.79.7'
        # Actual visible quick entry, then dashboard action.
        q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
        p.locator('[data-act="go-concept796"]').click();p.locator('[data-c796-root]').wait_for()
        core=p.evaluate('JSON.stringify(state)')
        assert not p.evaluate('Studio.isEngineer()')
        def btn(k):return p.locator(f'[data-c796-action="{k}"]')
        def scene():return p.locator('[data-c796-svg]')
        btn('build').click();p.wait_for_function("document.querySelector('[data-c796-action=build]')?.disabled===false")
        assert p.locator('[data-c796-variant]').count()==0
        btn('demo').click();p.locator('[data-c796-variant="2"]').wait_for()
        assert p.locator('[data-c796-variant]').count()==3
        assert p.locator('[data-c796-metrics]').inner_text().find('720')>=0
        assert 'Нет исходной ставки / нужна сверка' in p.locator('[data-c796-metrics]').inner_text()
        assert p.evaluate('JSON.stringify(state)')==core
        def markup():return scene().evaluate('e=>e.outerHTML')
        def viewport():return scene().get_attribute('viewBox')
        def snap():return scene().evaluate("e=>Array.from(e.querySelectorAll('[data-c796-object]')).map(x=>x.getAttribute('d')||x.outerHTML).join('|')")
        btn('fit').click();old=viewport();btn('plus').click();assert viewport()!=old;btn('fit').click();assert viewport()==old
        old2=snap();p.locator('[data-c796-variant="2"]').click();assert snap()!=old2
        btn('iso').click();iso=snap();assert iso and iso!=old2
        btn('rotate').click();assert snap()!=iso
        btn('top').click();obj=p.locator('[data-c796-object="building-0"]')
        assert obj.count()>0
        p.locator('[data-c796-layer="building"]').uncheck();assert obj.count()==0
        p.locator('[data-c796-layer="building"]').check();assert obj.count()>0
        p.locator('[data-c796-select]').select_option('building-0')
        assert 'Корпус 1' in p.locator('[data-c796-selection]').inner_text()
        btn('expand').click();assert btn('expand').get_attribute('aria-expanded')=='true'
        assert p.locator('.c796expanded').is_visible()
        assert p.locator('[data-c796-canvas]').bounding_box()['height']>390
        p.locator('[data-c796-svg]').press('Escape');assert btn('expand').get_attribute('aria-expanded')=='false'
        # Real downloads from rendered geometry.
        with p.expect_download() as e:btn('json').click()
        d=e.value;data=json.loads(Path(d.path()).read_text())
        assert data['demo'] and len(data['scenes'])==3 and 'НЕ утверждённые' in data['status']
        assert all(not any(m['id']=='budget:housing' and m['value'] is not None for m in s['metrics']) for s in data['scenes'])
        with p.expect_download() as e:btn('svg').click()
        svg=Path(e.value.path()).read_text();assert '<svg' in svg and 'Предварительный' in svg
        # Responsive actual opened canvases, not only blank forms.
        for w in [320,390,600,768,1024,1366,1920]:
            p.set_viewport_size({'width':w,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
            assert scene().bounding_box()['width']>0,w
            if w in [390,1366]:p.locator('[data-c796-root]').screenshot(path=str(OUT/f'concept796-plan-{w}.png'),animations='disabled')
        p.set_viewport_size({'width':1366,'height':930});btn('iso').click();p.locator('[data-c796-canvas]').screenshot(path=str(OUT/'concept796-isometric.png'),animations='disabled')
        assert p.evaluate('JSON.stringify(state)')==core
        # Navigate away and restore session draft without mutating original state.
        before=snap();p.evaluate("Studio.go('plot')");p.evaluate("Studio.go('concept796')")
        p.locator('[data-c796-variant="2"]').wait_for();assert snap()==before
        assert p.evaluate('JSON.stringify(state)')==core
        # Engineer has access to validated building edits; failure cannot alter geometry.
        p.locator('[data-act="pro"]').click();p.locator('[data-c796-root]').wait_for();btn('demo').click();p.locator('[data-c796-variant="2"]').wait_for()
        p.locator('[data-c796-select]').select_option('building-0')
        p.get_by_text('Сдвиг выбранного корпуса',exact=True).click()
        before=snap();p.locator('[data-c796-edit="dx"]').fill('100000');btn('edit').click();assert snap()==before
        assert not errors,errors
        b.close();print('PASS 0.79.7 integrated workspace: manager and engineer, 3 variants, 2D/2.5D, rotation, zoom, layers, selection, JSON/SVG export, invalid edit, 7 widths, project immutable')
finally:
    server.shutdown();server.server_close()
