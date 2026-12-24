"""Public synthetic UI: same scoped finish, both modes, visual-only, responsive."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng-facade82'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
    op={'headless':True,'args':['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}
    if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
    b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1366,'height':930},accept_downloads=True);errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    origin=f'http://127.0.0.1:{server.server_port}/'
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((origin,'data:','blob:')) else r.abort())
    p.goto(origin);p.wait_for_function('window.Studio && window.Concept796 && window.Presentation820UI')
    q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
    p.locator('[data-act="go-concept796"]').click();p.locator('[data-c796-root]').wait_for()
    def btn(k):return p.locator(f'[data-c796-action="{k}"]').filter(visible=True)
    def material(panel,k):return panel.locator(f'[data-f798-material="{k}"]')
    def input_color(panel):return panel.locator('[data-f798-style=color]')
    def action(panel,k):return panel.locator(f'[data-c796-action="{k}"]')
    def variant(i):return p.locator(f'[data-c796-variant="{i}"]')
    def svg():return p.locator('[data-c796-canvas] [data-c796-svg]')
    core=p.evaluate('JSON.stringify(state)')
    btn('demo').click();variant(2).wait_for();btn('facade').click()
    metrics=p.locator('[data-c796-metrics]').inner_text()
    panel=p.locator('[data-f798-panel]');before=svg().evaluate('e=>e.outerHTML')
    assert panel.locator('[data-f798-material]').count()==6
    material(panel,'mixbrick').click();assert material(panel,'mixbrick').get_attribute('aria-pressed')=='true'
    sw=panel.locator('[data-f798-swatch]').nth(2);value=sw.get_attribute('data-f798-swatch');sw.click()
    assert input_color(panel).input_value()==value
    assert svg().evaluate('e=>e.outerHTML')==before
    action(panel,'facadeCancel').click();assert material(panel,'brick').get_attribute('aria-pressed')=='true'
    material(panel,'mixbrick').focus();material(panel,'mixbrick').press('Enter');input_color(panel).fill('#aa3377')
    action(panel,'facadeApply').click();assert '#aa3377' in svg().evaluate('e=>e.outerHTML')
    assert material(panel,'mixbrick').get_attribute('aria-pressed')=='true'
    btn('presentation').click();p.locator('[data-p820-tab=facade]').click();present=p.locator('[data-p820-facade]');present.wait_for()
    assert material(present,'mixbrick').get_attribute('aria-pressed')=='true'
    assert input_color(present).input_value()=='#aa3377'
    presentation_metrics=p.locator('[data-p820-metrics]').inner_text()
    # Ensure asynchronous WebGL startup has completed before applying the next draft.
    p.wait_for_function('!document.querySelector("[data-p820-status]").textContent.startsWith("Подготавливаем")',timeout=30000)
    mode=p.locator('[data-p820-mode]').inner_text();webgl='Three.js' in mode
    canvas=p.locator('[data-p820-canvas]')
    before3d=canvas.evaluate('e=>e.toDataURL()') if webgl else p.locator('[data-p820-fallback]').inner_html()
    material(present,'panel').click();input_color(present).fill('#aa3377');action(present,'facadeApply').click()
    assert material(present,'panel').get_attribute('aria-pressed')=='true'
    after3d=canvas.evaluate('e=>e.toDataURL()') if webgl else p.locator('[data-p820-fallback]').inner_html()
    assert before3d!=after3d,"material type did not affect visible output at same color"
    assert p.locator('[data-p820-preset]').input_value()=='current'
    p.locator('[data-p820-variant="1"]').click();assert input_color(present).input_value()!='#aa3377'
    p.locator('[data-p820-variant="0"]').click();assert input_color(present).input_value()=='#aa3377'
    assert p.locator('[data-p820-metrics]').inner_text()==presentation_metrics
    for w in [390,768,1366]:
        p.set_viewport_size({'width':w,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
        assert material(present,'panel').is_visible()
        p.locator('.p820').screenshot(path=str(OUT/f'facade82-presentation-{w}.png'),animations='disabled')
    p.set_viewport_size({'width':1366,'height':930});p.locator('[data-p820-action=close]').click();btn('facade').click()
    assert material(panel,'panel').get_attribute('aria-pressed')=='true'
    assert input_color(panel).input_value()=='#aa3377'
    assert p.locator('[data-c796-metrics]').inner_text()==metrics
    assert p.evaluate('JSON.stringify(state)')==core
    # Export authentic variant-specific presentation settings but nothing about quantitative facade engineering.
    with p.expect_download() as e:btn('share').click()
    data=json.loads(Path(e.value.path()).read_text())
    rule=data['scenes'][0]['facadeVisual']['rules'][-1]
    assert rule['patch']['material']=='panel' and rule['patch']['color']=='#aa3377'
    assert p.evaluate('''() => {let e=document.querySelector('[data-f798-material=panel]'),cs=getComputedStyle(e);const rgb=x=>x.match(/\\d+/g).slice(0,3).map(Number);const lum=a=>a.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);const a=lum(rgb(cs.color)),b=lum(rgb(cs.backgroundColor));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;}''')
    for w in [320,390,768,1366]:
        p.set_viewport_size({'width':w,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
    assert not errors,errors
    b.close();print('PASS facade finish: cards/swatches/custom color, keyboard, apply/cancel, two-way variant state, geometry+TEP unchanged, same-color material visual change, public network gate, responsive/contrast, '+mode)
finally:
    server.shutdown();server.server_close()
