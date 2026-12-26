"""Presentation 0.83 uses only synthetic data and bundled Three.js; fallback and import gate."""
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
        page.locator('[data-c796-action=quarter]').click();page.locator('[data-c796-action=demo]').click();page.locator('[data-c796-variant="2"]').wait_for(timeout=30000)
        return page.evaluate('JSON.stringify(state)')
    p=b.new_page(viewport={'width':1366,'height':930});core=boot(p)
    def action(k):return p.locator(f'[data-p820-action="{k}"]')
    def c796(k):return p.locator(f'[data-c796-action="{k}"]')
    c796('presentation').click();p.locator('.p820').wait_for()
    assert '0.88' in p.locator('.p820-eyebrow').inner_text() and 'Ранняя альфа' in p.locator('.p820-header').inner_text()
    assert p.locator('[data-p820-variant]').count()==3
    assert '2800' in p.locator('[data-p820-metric=gfa] b').inner_text().replace('\u00a0','').replace('\u202f','').replace(' ','')
    assert 'условные деревья' in p.locator('[data-p820-source]').inner_text()
    p.locator('[data-p820-select]').select_option('building-0');assert '4 эт.' in p.locator('[data-p820-detail]').inner_text()
    p.locator('[data-p820-variant="1"]').click();assert p.locator('[data-p820-variant="1"]').get_attribute('aria-pressed')=='true'
    p.locator('[data-p820-variant="0"]').click()
    capability=p.evaluate('()=>{const x=document.createElement("canvas"),g=x.getContext("webgl2");if(g)g.getExtension("WEBGL_lose_context")?.loseContext();return !!g}')
    if capability:
        p.wait_for_function('document.querySelector("[data-p820-mode]")?.textContent.includes("Three.js")',timeout=20000)
        assert p.locator('[data-p820-canvas]').is_visible()
        p.locator('[data-p820-preset]').select_option('light')
        p.locator('[data-p820-camera=top]').click();assert p.locator('[data-p820-camera=top]').get_attribute('aria-pressed')=='true'
        p.locator('[data-p820-camera=street]').click();assert p.locator('[data-p820-camera=street]').get_attribute('aria-pressed')=='true'
        p.locator('.p820').screenshot(path=str(OUT/'presentation082-street.png'),animations='disabled')
        p.locator('[data-p820-camera=perspective]').click();p.locator('[data-p820-preset]').select_option('architecture')
        p.locator('.p820').screenshot(path=str(OUT/'presentation811-day.png'),animations='disabled')
        before=p.locator('[data-p820-canvas]').evaluate('c=>c.toDataURL()');p.locator('[data-p820-theme=evening]').click()
        assert p.locator('[data-p820-theme=evening]').get_attribute('aria-pressed')=='true'
        assert before!=p.locator('[data-p820-canvas]').evaluate('c=>c.toDataURL()')
        p.locator('.p820').screenshot(path=str(OUT/'presentation811-evening.png'),animations='disabled')
        with p.expect_download() as e:action('png').click()
        png=Path(e.value.path()).read_bytes();assert png[:8]==b'\x89PNG\r\n\x1a\n' and len(png)>1000
        action('auto').click();assert action('auto').get_attribute('aria-pressed')=='true';action('auto').click()
        assert action('auto').get_attribute('aria-pressed')=='false'
        action('border').click();assert action('border').get_attribute('aria-pressed')=='false';action('border').click()
    else:p.wait_for_function('document.querySelector("[data-p820-mode]")?.textContent.includes("SVG")')
    # Both fullscreen paths (native or local focused view) expose an explicit return control.
    action('fullscreen').click();p.wait_for_function('document.querySelector("[data-p820-action=fullscreen]")?.getAttribute("aria-pressed")==="true"')
    action('fullscreen').click();p.wait_for_function('document.querySelector("[data-p820-action=fullscreen]")?.getAttribute("aria-pressed")==="false"')
    p.set_viewport_size({'width':390,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
    assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3')
    p.locator('.p820').screenshot(path=str(OUT/'presentation811-mobile.png'),animations='disabled')
    p.set_viewport_size({'width':1366,'height':930})
    # The optional local model viewer has its own lifecycle; calculation metrics cannot be shown alongside its unrelated geometry.
    if p.evaluate('!!window.LocalModel811UI?.mount'):
        assert action('import').is_visible();action('import').click();assert p.locator('[data-p820-local-host]').is_visible()
        assert not p.locator('.p820-metrics').is_visible()
        action('import').click();assert p.locator('.p820-metrics').is_visible() and not p.locator('[data-p820-local-host]').is_visible()
    else:assert not action('import').is_visible()
    action('close').click();assert p.locator('[data-c796-svg]').is_visible()
    assert p.evaluate('JSON.stringify(state)')==core
    # Public demo gate must hide model import even if the private module exists.
    p.evaluate('()=>{const m=document.createElement("meta");m.name="ng-public-demo";m.content="true";document.head.append(m)}')
    c796('presentation').click();assert not action('import').is_visible();action('close').click()
    # Independent WebGL denial must not crash or hide the valid presentation metrics.
    f=b.new_page(viewport={'width':900,'height':720})
    f.add_init_script('(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /^webgl/.test(k)?null:original.call(this,k,...a)}})()')
    core2=boot(f);f.locator('[data-c796-action=presentation]').click();f.wait_for_function('document.querySelector("[data-p820-status]")?.textContent.includes("WebGL недоступен")')
    assert f.locator('[data-p820-fallback] svg').is_visible() and f.locator('[data-p820-metric=gfa]').is_visible()
    assert f.locator('[data-p820-fallback] [data-p820-presentation-svg]').is_visible()
    assert f.locator('[data-p820-fallback] .f798opening').count()>0
    f.locator('[data-p820-preset]').select_option('model')
    assert f.locator('[data-p820-fallback] .f798opening').count()==0
    f.locator('[data-p820-preset]').select_option('architecture')
    assert f.locator('[data-p820-fallback] .f798opening').count()>0
    assert not f.locator('[data-p820-camera=street]').is_visible()
    f.locator('.p820').screenshot(path=str(OUT/'presentation082-svg.png'),animations='disabled')
    assert not f.locator('[data-p820-theme=evening]').is_visible() and not f.locator('[data-p820-action=png]').is_visible()
    f.locator('[data-p820-action=close]').click();assert f.evaluate('JSON.stringify(state)')==core2
    assert not external,external
    assert not errors,errors
    b.close();print(f'PASS 0.83 presentation, genuine TEP, selection/variants, fullscreen, mobile, import privacy, fallback, no requests (WebGL available={capability})')
finally:
 server.shutdown();server.server_close()
