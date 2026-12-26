"""Offline, synthetic browser regression and evidence capture; does not certify calculations."""
import argparse, functools, hashlib, http.server, json, os, platform, threading
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
HERE=Path(__file__).resolve().parent
EV=HERE.name=='qa30'
ROOT=HERE.parent if EV else HERE.parents[1]
AXE=HERE/'axe-core'/'axe.min.js'
SHA='880970c081707360e64f34cea25ff91892f5bc95675b0776925b9709dd8a68bb'
WIDTHS=[1366,1024,390]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
def hashfile(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out',required=True,type=Path)
    parser.add_argument('--baseline',type=Path,help='Human-reviewed baseline evidence directory; exact hash comparison in matching environment')
    parser.add_argument('--strict-accessibility',action='store_true')
    parser.add_argument('--swiftshader',action='store_true',help='Require actual WebGL path using test-only software rendering; not GPU performance')
    args=parser.parse_args();out=args.out.resolve()
    if args.baseline and args.baseline.resolve()==out:parser.error('Separate evidence output from reviewed baseline')
    out.mkdir(parents=True,exist_ok=True)
    records={'project':'ev32' if EV else 'ng88','fixture':'synthetic only','status':'not-run','runs':[],'blocked_external_hosts':[],'visual_baseline':'capture-only (requires human review)','accessibility':'not-run'}
    errors=[];blocked=set();report=out/'report.json'
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT/'dist')))
    threading.Thread(target=server.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{server.server_port}'
    def route(r):
        url=r.request.url
        if url.startswith((origin+'/','data:','blob:')):r.continue_()
        else:
            blocked.add(urlparse(url).hostname or '(non-http)');r.abort()
    axe_available=AXE.is_file()
    def a11y(page,label):
        if not axe_available:return {'screen':label,'status':'not-run: local axe unavailable'}
        page.add_script_tag(path=str(AXE))
        assert page.evaluate('axe.version')=='4.10.3'
        res=page.evaluate("""async()=>{const r=await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return Object.fromEntries(['passes','violations','incomplete','inapplicable'].map(k=>[k,r[k].map(x=>({id:x.id,impact:x.impact,nodes:x.nodes.length,targets:x.nodes.map(n=>n.target)}))]));}""")
        return {'screen':label,'status':'findings' if res['violations'] else 'no detected violations (not compliance)',**res}
    def capture(p,screen,render=None,scene_selector=None):
        for w in WIDTHS:
            p.set_viewport_size({'width':w,'height':930})
            p.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
            sizes=p.evaluate('()=>({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth})')
            scope=p.locator('.p820').first
            scoped=scope.evaluate('e=>Math.max(0,e.scrollWidth-e.clientWidth)') if scope.count() and scope.is_visible() else None
            png=f'{screen}-{w}.png';p.screenshot(path=str(out/png),animations='disabled',caret='hide',scale='css')
            extra={}
            if scene_selector:
                scene=p.locator(scene_selector).first
                assert scene.is_visible(), 'scene not visible'
                area=scene.bounding_box();assert area and area['width']>1 and area['height']>1
                shot=f'{screen}-{w}-scene.png';scene.screenshot(path=str(out/shot),animations='disabled',caret='hide',scale='css')
                extra={'scene_screenshot':shot,'scene_sha256':hashfile(out/shot),'scene_bounds':area}
            records['runs'].append({**extra,'screen':screen,'width':w,'document':sizes,'overflow':sizes['scroll']-sizes['client'],'scoped_overflow':scoped,'screenshot':png,'sha256':hashfile(out/png),'render':render})
    def svg_check(p,sel):
        svg=p.locator(sel).first;svg.wait_for()
        result=svg.evaluate("""s=>({box:s.viewBox.baseVal.width>0&&s.viewBox.baseVal.height>0,geometry:s.querySelectorAll('path,rect,line,polygon,polyline,circle,ellipse').length,bad:[...s.querySelectorAll('path,rect,line,polygon,polyline,circle,ellipse')].some(n=>[...n.attributes].some(a=>['d','x','y','width','height','points','cx','cy','r','transform'].includes(a.name)&&/NaN|Infinity/.test(a.value)))})""")
        assert result['box'] and result['geometry']>0 and not result['bad'],result
    def ev(p):
        p.goto(origin+'/index.html');p.wait_for_selector('#planCanvas .plan-editor-svg');assert 'альфа' in p.title().lower()
        p.click('#registryBtn');p.click('#registryTemplates');p.select_option('#l14Preset','medium')
        p.fill('#l14Name','QA Synthetic');p.uncheck('#l14Seed');p.click('#l14TemplateForm button[type=submit]')
        p.check('#l14TemplateConfirm');p.click('#l14Create')
        key='evrazia-planogram-v12-private'
        active=lambda:p.evaluate("key=>{let r=JSON.parse(localStorage.getItem(key));return r.variants.find(x=>x.id===r.currentId).state}",key)
        assert not active()['items'];capture(p,'empty-plan');records['accessibility_checks'].append(a11y(p,'empty-plan'))
        p.evaluate("""key=>{const r=JSON.parse(localStorage.getItem(key)),v=r.variants.find(x=>x.id===r.currentId),M=PlanModel,L=PlanLayout14;let s=v.state;for(const [x,y] of [[3500,3500],[5430,3500],[8000,9000],[12000,6000]])s=M.placeEquipment(s,'EQ-KUP-125',x,y);s=L.setLocks(M,s,[s.items[0].id],'locked');v.state=s;localStorage.setItem(key,JSON.stringify(r));}""",key)
        p.set_viewport_size({'width':1366,'height':930});p.reload();p.wait_for_selector('#planCanvas .plan-editor-svg');before=active()
        assert len(before['items'])==4;svg_check(p,'#planCanvas .plan-editor-svg')
        capture(p,'plan-2d','SVG geometry','#planCanvas .plan-editor-svg');p.set_viewport_size({'width':1366,'height':930})
        p.locator('[data-walk22-mode=overview]').click();p.locator('#walk22Panel').wait_for()
        canvas=p.locator('#walk22Viewport canvas').first;canvas.wait_for(timeout=30000)
        badge=p.locator('#walk22RenderBadge').inner_text();assert badge.strip()
        if args.swiftshader:assert 'WebGL' in badge, badge
        assert canvas.evaluate('c=>c.width>1&&c.height>1')
        capture(p,'plan-3d',badge,'#walk22Viewport canvas');records['accessibility_checks'].append(a11y(p,'plan-3d'))
        p.set_viewport_size({'width':1366,'height':930});p.locator('[data-walk22-mode="2d"]').click()
        assert active()==before,'view changed synthetic model'
    def ng(p):
        p.goto(origin+'/');assert 'альфа' in p.title().lower();p.wait_for_function('window.Studio&&window.Quarter800&&window.Concept796UI&&window.Concept85')
        q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver')
        q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
        p.locator('[data-act=go-concept796]').click();p.locator('[data-c796-root]').wait_for()
        btn=lambda k:p.locator(f'[data-c796-action="{k}"]')
        btn('quarter').click();btn('demo').click();p.locator('[data-c796-variant="0"]').wait_for()
        before=p.evaluate('JSON.stringify(state)')
        controls=p.locator('[data-q800-controls]');controls.locator('[data-q800-input=searchModes]').select_option('compare')
        btn('build').click();p.locator('[data-c796-variant="2"]').wait_for(timeout=30000)
        btn('c85-build').click();panel=p.locator('[data-c85-panel] .c85panel');panel.wait_for()
        panel.locator('.c85table summary').click()
        with p.expect_download() as e:btn('c85-export').click()
        z=json.loads(Path(e.value.path()).read_text())
        assert z['preliminary'] and z['demo'] and len(z['scenarios'])==3
        assert all(t['quantities']['sales'] is None and t['cost']['fullCost'] is None for t in z['scenarios'])
        assert all(all(r['value'] is None for r in t['engineering'] if r['id'].startswith('rso:')) for t in z['scenarios'])
        svg_check(p,'svg[data-c796-svg]');capture(p,'concept-passport','SVG geometry','svg[data-c796-svg]');records['accessibility_checks'].append(a11y(p,'concept-passport'))
        p.set_viewport_size({'width':1366,'height':930});btn('presentation').click();p.locator('.p820').wait_for()
        p.wait_for_function('document.querySelector("[data-p820-canvas]")?.hidden===false || !!document.querySelector("[data-p820-fallback] svg")')
        canvas=p.locator('[data-p820-canvas]')
        if args.swiftshader:canvas.wait_for(state='visible',timeout=30000)
        render=p.locator('[data-p820-mode]').inner_text()
        if canvas.is_visible():assert canvas.evaluate('c=>c.width>1&&c.height>1')
        else:svg_check(p,'[data-p820-fallback] svg')
        capture(p,'concept-presentation',render,'[data-p820-canvas]' if canvas.is_visible() else '[data-p820-fallback] svg');records['accessibility_checks'].append(a11y(p,'concept-presentation'))
        assert p.evaluate('JSON.stringify(state)')==before
    try:
        if axe_available and hashfile(AXE)!=SHA:raise RuntimeError('axe asset checksum mismatch')
        if args.strict_accessibility and not axe_available:raise RuntimeError('strict accessibility requires local axe asset')
        records['accessibility_checks']=[]
        with sync_playwright() as pw:
            opt={'headless':True,'args':['--no-sandbox']}
            if args.swiftshader:opt['args']+=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
            if os.environ.get('CHROME_EXECUTABLE'):opt['executable_path']=os.environ['CHROME_EXECUTABLE']
            b=pw.chromium.launch(**opt)
            records['environment']={'browser':b.version,'platform':platform.platform(),'locale':'ru-RU','widths':WIDTHS,'height':930,'device_scale':1,'renderer_requested':'SwiftShader' if args.swiftshader else 'default'}
            ctx=b.new_context(viewport={'width':1366,'height':930},accept_downloads=True,locale='ru-RU',timezone_id='UTC',device_scale_factor=1,reduced_motion='reduce',service_workers='block')
            ctx.route('**/*',route);p=ctx.new_page();p.on('pageerror',lambda e:errors.append(type(e).__name__))
            if axe_available:
                t=ctx.new_page();t.set_content('<html lang="ru"><head><title>QA</title></head><body><main><button></button></main></body></html>')
                test=a11y(t,'detector-self-test');assert any(x['id']=='button-name' for x in test['violations']);t.close()
                records['axe_self_test']='detected missing accessible button name'
            (ev if EV else ng)(p)
            b.close()
        records['accessibility']='findings' if any(r['status']=='findings' for r in records['accessibility_checks']) else ('checked selected screens only' if axe_available else 'not-run')
        assert not errors,'JavaScript exceptions encountered'
        assert all(x['overflow']<=3 and (x['scoped_overflow'] is None or x['scoped_overflow']<=3) for x in records['runs']),'document horizontal overflow'
        if args.strict_accessibility:assert not any(r['status']=='findings' for r in records['accessibility_checks']),'axe violations'
        if args.baseline:
            reviewed=json.loads((args.baseline/'report.json').read_text())
            assert reviewed.get('human_reviewed') is True,'baseline requires explicit human_reviewed=true'
            assert reviewed['environment']==records['environment'],'baseline environment mismatch'
            old={x['screenshot']:x['sha256'] for x in reviewed['runs']}
            assert all(old.get(x['screenshot'])==x['sha256']==hashfile(args.baseline/x['screenshot']) for x in records['runs']),'baseline visual change'
            old_scenes={x.get('scene_screenshot'):x.get('scene_sha256') for x in reviewed['runs'] if x.get('scene_screenshot')}
            assert all(old_scenes.get(x['scene_screenshot'])==x['scene_sha256']==hashfile(args.baseline/x['scene_screenshot']) for x in records['runs'] if x.get('scene_screenshot')),'baseline scene visual change'
            records['visual_baseline']='exact screenshot and scene hash match'
        records['status']='functional checks passed; see accessibility and baseline separately'
    except Exception as e:
        records['status']='failed';records['failure']=type(e).__name__+': '+str(e).splitlines()[0][:300];raise
    finally:
        records['blocked_external_hosts']=sorted(blocked);records['page_exception_count']=len(errors)
        report.write_text(json.dumps(records,indent=2,ensure_ascii=False)+'\n')
        server.shutdown();server.server_close()
if __name__=='__main__':main()
