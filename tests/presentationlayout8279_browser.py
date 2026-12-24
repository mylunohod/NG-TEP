"""Desktop stage must not disappear during facade scrolling; actual swatch colors, mobile stack."""
import functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng-p820-layout'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
    op={'headless':True,'args':['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}
    if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
    b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':2048,'height':1075});errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    origin=f'http://127.0.0.1:{server.server_port}/'
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((origin,'data:','blob:')) else r.abort())
    p.goto(origin);p.wait_for_function('window.Studio && window.Concept796 && window.PlanAnalytics82')
    q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
    p.locator('[data-act="go-concept796"]').click();p.locator('[data-c796-root]').wait_for()
    p.locator('[data-c796-action=demo]').click();p.locator('[data-c796-variant="2"]').wait_for()
    core=p.evaluate('JSON.stringify(state)')
    p.locator('[data-c796-action=solar]').click()
    solar=p.locator('.solar82-dialog')
    solar.wait_for()
    solar.locator('[data-solar-date]').fill('2026-06-21')
    solar.locator('[data-solar-step]').select_option('30')
    solar.locator('[data-solar-run]').click()
    solar.get_by_text('Готово. Только геометрические показатели выбранной схемы.').wait_for(timeout=30000)
    solar.locator('[data-solar-close]').click()
    assert p.evaluate('JSON.stringify(state)')==core

    p.locator('[data-c796-action=presentation]').click();p.locator('[data-p820-tab=facade]').click()
    face=p.locator('[data-p820-facade]');face.wait_for()
    p.wait_for_function('!document.querySelector("[data-p820-status]").textContent.startsWith("Подготавливаем")',timeout=30000)
    sw=face.locator('[data-f798-swatch]').first
    def rgb(h):return 'rgb('+', '.join(str(int(h[i:i+2],16)) for i in [1,3,5])+')'
    assert sw.evaluate('e=>getComputedStyle(e).backgroundColor')==rgb(sw.get_attribute('data-f798-swatch'))
    stage=p.locator('.p820-stage');scroller=p.locator('.p820-sidebar-scroll')
    for w,h in [(2048,1075),(1366,768)]:
        p.set_viewport_size({'width':w,'height':h});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        stage.scroll_into_view_if_needed();before=stage.bounding_box()
        assert p.locator('.p820-metrics').bounding_box()['width']>=280
        assert scroller.evaluate('e=>e.scrollHeight>e.clientHeight'),(w,h)
        scroller.evaluate('e=>{e.scrollTop=e.scrollHeight}');after=stage.bounding_box()
        assert abs(before['y']-after['y'])<=2 and abs(before['height']-after['height'])<=2,(before,after)
        assert scroller.evaluate('e=>e.scrollTop>0')
        assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
        assert face.locator('[data-c796-action=facadeApply]').is_visible()
        p.locator('.p820-content').screenshot(path=str(OUT/f'facade-layout-{w}.png'),animations='disabled')
    p.locator('[data-p820-tab=analysis]').click();an=p.locator('[data-p820-analytics] .a82panel');an.wait_for()
    an.locator('[data-a82-select]').select_option('building-0');assert 'Квартирография корпуса' in an.inner_text() and 'Не определено' in an.inner_text()
    an.locator('[data-a82-select]').select_option('road');assert 'Площадь геометрии объекта' in an.inner_text()
    check=p.locator('[data-p820-layer=green]');check.uncheck();assert not check.is_checked();check.check()
    p.set_viewport_size({'width':390,'height':844});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
    assert p.evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth+3')
    assert p.locator('[data-p820-action=sceneTop]').is_visible();p.locator('[data-p820-tab=facade]').click()
    assert face.locator('[data-f798-material=brick]').is_visible()
    p.locator('[data-p820-action=sceneTop]').click();p.locator('.p820').screenshot(path=str(OUT/'facade-layout-mobile.png'),animations='disabled')
    assert p.evaluate('JSON.stringify(state)')==core
    assert not errors,errors
    b.close();print('PASS presentation desktop independent sidebar scrolling, actual swatch fill, tabs, object analytics and mobile stack')
finally:
    server.shutdown();server.server_close()
