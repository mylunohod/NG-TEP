"""Scenario sizing and compact presentation from the synthetic quick form."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng811'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
    op={'headless':True,'args':['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}
    if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
    b=pw.chromium.launch(**op);origin=f'http://127.0.0.1:{server.server_port}/';external=[];errors=[]
    def route(r):
        if r.request.url.startswith((origin,'data:','blob:')):return r.continue_()
        external.append(r.request.url);return r.abort()
    def boot(page):
        page.route('**/*',route);page.on('pageerror',lambda e:errors.append(str(e)));page.goto(origin);page.wait_for_function('!!window.Studio && !!window.Quarter800 && !!window.Presentation820UI')
        q=page.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
        page.locator('[data-act="go-concept796"]').click();page.locator('[data-c796-root]').wait_for()
    p=b.new_page(viewport={'width':1366,'height':930})
    p.set_default_timeout(12000)
    boot(p)
    def btn(key):return p.locator(f'[data-c796-action="{key}"]')
    def field(key):return p.locator(f'[data-c796-input="{key}"]')
    before=p.evaluate('JSON.stringify(state)')
    if not btn('sizeScenario').is_visible():btn('parameters').click()
    field('width').fill('15')
    field('count').fill('4')
    field('depth').fill('10')
    btn('sizeScenario').click()
    assert float(field('depth').input_value())!=10 and not field('confirmed').is_checked()
    btn('quarter').click()
    btn('demo').click()
    p.locator('[data-c796-variant="2"]').wait_for()
    btn('presentation').click()
    toggle=p.locator('[data-p820-action=compact]')
    toggle.click()
    assert not p.locator('.p820-metrics').is_visible()
    for width in [1366,390]:
        p.set_viewport_size({'width':width,'height':930})
        p.locator('.p820').screenshot(path=str(OUT/f'compact-{width}.png'))
        assert p.locator('.p820').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    toggle.click()
    assert p.locator('.p820-metrics').is_visible()
    assert before==p.evaluate('JSON.stringify(state)') and not errors and not external,(errors,external)
    b.close()
    print('PASS scenario sizing, compact view, immutable state')
finally:
 server.shutdown()
