"""Browser UI check for validated 0.81.1 edits plus local Three.js/fallback (synthetic only)."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng810'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
    op={'headless':True,'args':['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}
    if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
    b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1366,'height':930},accept_downloads=True);errors=[];external=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    origin=f'http://127.0.0.1:{server.server_port}/'
    def route(r):
        if r.request.url.startswith((origin,'data:','blob:')):return r.continue_()
        external.append(r.request.url);return r.abort()
    p.route('**/*',route);p.goto(origin);p.wait_for_function("() => Boolean(window.Studio && window.Quarter810Renderer && typeof window.Quarter800?.edit === 'function')")
    q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
    p.locator('[data-act="go-concept796"]').click();p.locator('[data-c796-root]').wait_for()
    def btn(k):return p.locator(f'[data-c796-action="{k}"]')
    def inp(k):return p.locator(f'[data-q810-edit="{k}"]')
    def section():return p.locator('[data-c796-svg] [data-c796-object="building-0"] polygon').first
    def export():
        with p.expect_download() as e:btn('share').click()
        return json.loads(Path(e.value.path()).read_text())
    def floors(data):return next(o['floors'] for o in data['scenes'][0]['objects'] if o.get('kind')=='building')
    core=p.evaluate('JSON.stringify(state)')
    btn('quarter').click();btn('demo').click();p.locator('[data-c796-variant="2"]').wait_for(timeout=30000)
    p.locator('[data-c796-select]').select_option('building-0')
    before=section().get_attribute('points');a=export();assert floors(a)==4
    assert btn('q810-undo').is_disabled()
    planSvg=p.locator('[data-c796-svg]')
    planSvg.press('r')
    assert section().get_attribute('points')!=before
    planSvg.press('Control+z')
    assert section().get_attribute('points')==before
    planSvg.press('Shift+ArrowRight')
    assert section().get_attribute('points')!=before
    planSvg.press('Control+z')
    assert section().get_attribute('points')==before
    planSvg.press('m')
    assert btn('q810-drag').get_attribute('aria-pressed')=='true'
    planSvg.press('Escape')
    assert btn('q810-drag').get_attribute('aria-pressed')=='false'
    p.locator('[data-c796-select]').select_option('building-0')
    before=section().get_attribute('points')
    inp('dx').fill('1');inp('floors').fill('5');btn('q810-apply').click()
    assert section().get_attribute('points')!=before
    assert floors(export())==5 and not btn('q810-undo').is_disabled()
    assert 'пересчитаны' in p.locator('[data-c796-status]').inner_text()
    edited=section().get_attribute('points')
    inp('dx').fill('100000');btn('q810-apply').click()
    assert section().get_attribute('points')==edited and floors(export())==5
    assert 'отклонено' in p.locator('[data-c796-status]').inner_text()
    btn('q810-undo').click();assert section().get_attribute('points')==before and floors(export())==4
    btn('q810-redo').click();assert section().get_attribute('points')==edited and floors(export())==5
    # Mouse drag mode is explicit; choose a legal small displacement against the same
    # deterministic demo fixture independently, then verify the visible edits commit.
    btn('q810-drag').click();assert btn('q810-drag').get_attribute('aria-pressed')=='true';section().scroll_into_view_if_needed()
    px=p.evaluate("""()=>{const svg=document.querySelector('[data-c796-svg]'),host=document.querySelector('[data-c796-canvas]'),rect=host.getBoundingClientRect(),v=svg.viewBox.baseVal,scale=Math.max(v.width/rect.width,v.height/rect.height);const p=Quarter800.build({},Quarter800.demoInput,{demo:true}),edited=Quarter800.edit(p,0,0,{dx:1,floors:5},{});for(const n of [-6,-8,-10,-15,6,8,10,15])try{Quarter800.edit(edited,0,0,{dx:Math.round(n*scale*100)/100,dy:0},{});return n}catch(_){}return 0;}""")
    assert px
    box=section().bounding_box();sx=round(box['x']+box['width']/2);sy=round(box['y']+box['height']/2)
    p.mouse.move(sx,sy);p.mouse.down();p.mouse.move(sx+px,sy,steps=6);p.mouse.up()
    assert not p.locator('[data-q810-ghost]').count()
    assert section().get_attribute('points')!=edited and floors(export())==5
    btn('q810-drag').click();assert btn('q810-drag').get_attribute('aria-pressed')=='false'
    btn('context3d').click();canvas=p.locator('.ctx799viewport canvas');assert canvas.is_visible();assert not btn('q810-drag').is_visible()
    capable=p.evaluate('()=>{const c=document.createElement("canvas");const gl=c.getContext("webgl2");if(gl)gl.getExtension("WEBGL_lose_context")?.loseContext();return !!gl}')
    if capable:
        p.wait_for_function('document.querySelector("[data-ctx-engine]")?.textContent.includes("WebGL")',timeout=20000)
        assert p.evaluate('async()=> (await Quarter810Renderer.load()).REVISION')=='180'
        assert p.locator('[data-ctx-project]').is_visible();before3=canvas.evaluate('e=>e.toDataURL()')
        p.locator('[data-ctx-project]').click();assert p.locator('[data-ctx-project]').get_attribute('aria-pressed')=='true'
        assert before3!=canvas.evaluate('e=>e.toDataURL()')
        p.locator('[data-ctx-camera=right]').click()
        p.locator('[data-ctx-shadow]').click();assert p.locator('[data-ctx-shadow]').get_attribute('aria-pressed')=='true'
        for width in [390,1366]:
            p.set_viewport_size({'width':width,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),width
            p.locator('[data-c796-root]').screenshot(path=str(OUT/f'quarter810-webgl-{width}.png'),animations='disabled')
        p.locator('[data-ctx-fallback]').click();assert 'Canvas' in p.locator('[data-ctx-engine]').inner_text()
    else:
        p.wait_for_function('document.querySelector("[data-ctx-engine]")?.textContent.includes("Canvas")')
    # Scene remains editable after switching back from the new renderer/fallback.
    btn('top').click();assert floors(export())==5;assert p.evaluate('JSON.stringify(state)')==core
    assert not external,external
    assert not errors,errors
    b.close();print(f'PASS 0.81.1 real quarter edit/reject/history/drag/export, local Three.js and Canvas fallback (WebGL available={capable}), project unchanged, no external requests')
finally:
 server.shutdown();server.server_close()
