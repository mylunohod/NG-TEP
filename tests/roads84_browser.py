"""Public UI entry: independent expanded road-network workflow; no external data."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ngroads84'));OUT.mkdir(parents=True,exist_ok=True)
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
        controls=p.locator('[data-q800-controls]');mode=controls.locator('[data-q800-input=networkMode]')
        assert mode.is_visible(), 'Network mode not visible'
        mode.select_option('expanded')
        controls.locator('[data-q800-input=secondaryWidth]').fill('8')
        controls.locator('[data-q800-input=secondaryWidth]').dispatch_event('change')
        controls.locator('[data-q800-input=secondaryDepth]').fill('18')
        controls.locator('[data-q800-input=secondaryDepth]').dispatch_event('change')
        assert p.locator('[data-c796-variant]').count()==0
        btn('build').click();p.locator('[data-c796-variant="0"]').wait_for(timeout=30000)
        assert p.locator('[data-c796-variant]').count()>=2
        compare=p.locator('[data-c796-compare]');compare.evaluate('(el)=>el.parentElement.open=true')
        assert 'Тип компоновки' in compare.inner_text()
        assert 'Этажность корпусов' in compare.inner_text()
        p.locator('[data-c796-variant="1"]').click()
        assert 'Вариант 2 (выбран)' in compare.inner_text()
        assert p.locator('svg .c796buildingLabel').count()==3
        btn('iso').click();assert p.locator('svg .c796buildingLabel').count()==3
        with p.expect_download() as e:btn('share').click()
        data=json.loads(Path(e.value.path()).read_text())
        assert len(data['scenes'])>=2
        for scene in data['scenes']:
            assert len([o for o in scene['objects'] if o['kind']=='road'])>=2
            buildings=[o for o in scene['objects'] if o['kind']=='building']
            assert round(sum(x['footprint'] for x in buildings),6)==544
            assert round(sum(x['gross'] for x in buildings),6)==2464
            assert not scene.get('source') and all(m['id']!='budget:housing' for m in scene['metrics'])
        assert p.evaluate('JSON.stringify(state)')==before
        for w in [390,768,1366]:
            p.set_viewport_size({'width':w,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
            if w in [390,1366]:p.locator('[data-c796-root]').screenshot(path=str(OUT/f'roads84-{w}.png'),animations='disabled')
        assert not errs,errs
        b.close();print('PASS roads84 browser: real UI entry, expanded mode, mixed actual dimensions and export, immutable project, responsive widths')
finally:
    server.shutdown();server.server_close()
