"""Synthetic end-to-end: opt-in adaptive programs, true geometry, exports and per-variant state."""
import functools, http.server, json, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ngconcept88'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        opt={'headless':True,'args':['--no-sandbox']}
        if os.environ.get('CHROME_EXECUTABLE'):opt['executable_path']=os.environ['CHROME_EXECUTABLE']
        b=pw.chromium.launch(**opt);p=b.new_page(viewport={'width':1366,'height':930},accept_downloads=True);errors=[];external=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        origin=f'http://127.0.0.1:{server.server_port}/'
        def guard(r):
            if r.request.url.startswith((origin,'data:','blob:')):r.continue_()
            else:external.append(r.request.url);r.abort()
        p.route('**/*',guard);p.goto(origin);p.wait_for_function('window.Quarter800&&window.Concept796UI')
        q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
        p.locator('[data-act=go-concept796]').click();p.locator('[data-c796-root]').wait_for()
        def btn(k):return p.locator(f'[data-c796-action="{k}"]')
        btn('quarter').click();btn('demo').click();p.locator('[data-c796-variant="0"]').wait_for(timeout=30000)
        state=p.evaluate('JSON.stringify(state)')
        controls=p.locator('[data-q800-controls]')
        controls.locator('[data-q800-input=searchModes]').select_option('adaptive')
        controls.locator('[data-q800-input=adaptCountMin]').fill('2')
        controls.locator('[data-q800-input=adaptWidth]').fill('12')
        controls.locator('[data-q800-input=adaptDepth]').fill('22')
        btn('build').click();p.locator('[data-c796-variant="2"]').wait_for(timeout=30000)
        assert 'Адаптивный поиск' in p.locator('[data-c796-status]').inner_text()
        def exported():
            with p.expect_download() as e:btn('json').click()
            return json.loads(Path(e.value.path()).read_text())
        z=exported();scenes=z['scenes'];assert len(scenes)==3
        assert len({s['adaptive']['program']['count'] for s in scenes})>=2
        assert len({(s['adaptive']['program']['width'],s['adaptive']['program']['depth']) for s in scenes})>=2
        for i,s in enumerate(scenes):
            assert s['index']==i and s['variantCount']==3 and s['normativeStatus']=='preliminary'
            assert s['adaptive']['tested']==6 and s['adaptive']['generated']==6
            assert s['adaptive']['program']['count']==len([o for o in s['objects'] if o['kind']=='building'])
            assert all(4<=o['floors']<=6 for o in s['objects'] if o['kind']=='building')
            assert next(m['value'] for m in s['metrics'] if m['id']=='sales') is None
        p.locator('[data-c796-variant="1"]').click()
        assert 'Программ проверено 6 из 6' in p.locator('[data-q800-result]').inner_text()
        assert p.evaluate('JSON.stringify(state)')==state
        assert [(s['objects'],s['metrics'],s['adaptive']) for s in exported()['scenes']]==[(s['objects'],s['metrics'],s['adaptive']) for s in scenes]
        # Open actual selectable SVG building, use existing floor edit and undo.
        canvas=p.locator('[data-c796-canvas]')
        canvas.locator('[data-c796-object="building-0"]').click()
        old=scenes[1]['objects'];old_floor=next(o['floors'] for o in old if o['kind']=='building')
        ed=p.locator('[data-q810-edit=floors]');ed.wait_for();ed.fill(str(5 if old_floor!=5 else 4));btn('q810-apply').click()
        p.wait_for_function("document.querySelector('[data-c796-status]').textContent.includes('Черновик изменён')")
        changed=exported()['scenes'];assert changed[0]['objects']==scenes[0]['objects'] and changed[1]['objects']!=old
        btn('q810-undo').click();p.wait_for_function("document.querySelector('[data-c796-status]').textContent.includes('отменено')")
        assert exported()['scenes'][1]['objects']==old
        for w in [390,768,1366]:
            p.set_viewport_size({'width':w,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
            if w in [390,1366]:p.locator('[data-q800-result]').screenshot(path=str(OUT/f'adaptive88-summary-{w}.png'),animations='disabled')
        assert p.evaluate('JSON.stringify(state)')==state
        assert not errors,errors
        assert not external,external
        b.close();print('PASS concept88 browser: adaptive count/size/range, distinct programs, data export and floor edit/undo, immutable project, responsive, no external traffic')
finally:
    server.shutdown();server.server_close()
