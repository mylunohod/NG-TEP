"""Synthetic only: independent zone overlays, selection, proposed source validation and all views."""
import functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
    op={'headless':True,'args':['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}
    if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
    b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1366,'height':930});errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    origin=f'http://127.0.0.1:{server.server_port}/'
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((origin,'data:','blob:')) else r.abort())
    p.goto(origin);p.wait_for_function('window.Studio && window.Concept796 && window.ZoneVisual82')
    q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
    p.locator('[data-act="go-concept796"]').click();p.locator('[data-c796-root]').wait_for();p.locator('[data-act=pro]').click()
    p.locator('[data-c796-action=demo]').click();p.locator('[data-c796-variant="2"]').wait_for()
    panel=p.locator('[data-c796-selection] .z82panel');panel.wait_for()
    core=p.evaluate('JSON.stringify(state)');metrics=p.locator('[data-c796-metrics]').inner_text()
    svg=p.locator('[data-c796-canvas] [data-c796-svg]');assert svg.locator('[data-c796-object="zone:zone-0"]').count()==1
    panel.locator('[data-z82-select]').select_option('zone:zone-0');assert 'Учебный' in panel.locator('.z82detail').inner_text() 
    panel.locator('summary').click();panel.locator('[data-z82-action=apply]').click();assert panel.locator('[data-z82-error]').inner_text()
    panel.locator('[data-z82-action=example]').click();panel.locator('[data-z82-action=apply]').click()
    assert svg.locator('[data-c796-object="zone:proposed-szz"]').count()==1
    assert 'Не установлена юридически' in panel.locator('.z82detail').inner_text()
    existing=p.locator('[data-c796-layer=zones]');proposed=p.locator('[data-c796-layer=proposedZones]')
    existing.uncheck();assert svg.locator('[data-c796-object="zone:zone-0"]').count()==0 and svg.locator('[data-c796-object="zone:proposed-szz"]').count()==1
    proposed.uncheck();assert svg.locator('[data-c796-object="zone:proposed-szz"]').count()==0
    existing.check();proposed.check()
    verified=p.locator('[data-c796-layer=verifiedZones]');check=p.locator('[data-c796-layer=checkZones]')
    verified.uncheck();assert svg.locator('[data-c796-object="zone:zone-0"]').count()==1 # demo is explicitly unverified
    check.uncheck();assert svg.locator('[data-c796-object="zone:zone-0"]').count()==0 and svg.locator('[data-c796-zone-outline="zone-0"]').count()==0
    assert svg.locator('[data-c796-object="zone:proposed-szz"]').count()==1
    verified.check();assert svg.locator('[data-c796-object="zone:zone-0"]').count()==0
    check.check();assert svg.locator('[data-c796-object="zone:zone-0"]').count()==1
    assert svg.locator('[data-c796-zone-outline="zone-0"]').get_attribute('pointer-events')=='none'
    p.locator('[data-c796-action=iso]').click();assert svg.locator('[data-c796-object="zone:proposed-szz"]').count()==1
    p.locator('[data-c796-action=presentation]').click();p.locator('[data-p820-tab=analysis]').click();pp=p.locator('[data-p820-zones] .z82panel');pp.wait_for()
    pp.locator('[data-z82-select]').select_option('zone:proposed-szz');assert 'Не установлена юридически' in pp.locator('.z82detail').inner_text()
    p.locator('[data-p820-action=proposedZones]').click();assert p.locator('[data-p820-action=proposedZones]').get_attribute('aria-pressed')=='false'
    p.locator('[data-p820-action=proposedZones]').click()
    p.locator('[data-p820-action=close]').click();p.locator('[data-c796-action=context3d]').click()
    cp=p.locator('[data-ctx-zones] .z82panel');cp.wait_for();cp.locator('[data-z82-select]').select_option('zone:proposed-szz');assert 'Не установлена юридически' in cp.locator('.z82detail').inner_text()
    p.locator('[data-c796-action=top]').click();assert svg.locator('[data-c796-object="zone:proposed-szz"]').count()==1
    assert p.locator('[data-c796-metrics]').inner_text()==metrics and p.evaluate('JSON.stringify(state)')==core
    for w in [390,768,1366]:
        p.set_viewport_size({'width':w,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
    panel.locator('summary').click();panel.locator('[data-z82-action=clear]').click();assert svg.locator('[data-c796-object="zone:proposed-szz"]').count()==0
    assert not errors,errors
    b.close();print('PASS zonevisual82: real app flow, synthetic-only, cards, independent visibility, proposed validation and no TEP mutation')
finally:
    server.shutdown();server.server_close()
