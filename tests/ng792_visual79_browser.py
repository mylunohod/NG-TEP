"""Independent visual + control inventory on the actual HTML, no live external services.
Usage: python ng792-visual-browser.py TARGET [OUTPUT]
Read-only layout findings are candidates, never counted as defects without review.
"""
import argparse, collections, functools, http.server, importlib.util, json, os, re, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
WIDTHS=[320,390,600,768,920,1024,1149,1366,1576,1920]
SHOT_WIDTHS={320,1366,1920}
EXPLICIT_ROUTES=['home','plot','eng','reports','ready53','history50','registry','portfolio','wizard']
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
def load_visual(target):
    path=target/'tests/global79_visual_browser.py'
    spec=importlib.util.spec_from_file_location('global79_reuse',path)
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    return mod
EXTRA=r"""()=>{ 
 const V=e=>e instanceof HTMLElement&&e.isConnected&&e.getClientRects().length&&e.getBoundingClientRect().width>.5&&e.getBoundingClientRect().height>.5&&!e.closest('[hidden]')&&getComputedStyle(e).visibility==='visible'&&[...function*(x){for(let n=x.parentElement;n;n=n.parentElement)yield n;}(e)].every(n=>!n.matches('details:not([open])')||n.querySelector(':scope>summary')?.contains(e));
 const rect=e=>{const r=e.getBoundingClientRect();return Object.fromEntries(['left','top','right','bottom','width','height'].map(k=>[k,Math.round(r[k]*10)/10]))};
 const style=e=>{const s=getComputedStyle(e),m=getComputedStyle(e,'::marker'),a=getComputedStyle(e,'::after'),b=getComputedStyle(e,'::before');return {fontFamily:s.fontFamily,fontSize:s.fontSize,lineHeight:s.lineHeight,padding:[s.paddingTop,s.paddingRight,s.paddingBottom,s.paddingLeft],gap:s.gap,borderRadius:s.borderRadius,marker:[m.fontSize,m.content],after:[a.width,a.height,a.borderTopWidth,a.borderRightWidth,a.content],before:[b.width,b.height,b.borderTopWidth,b.borderRightWidth,b.content]}};
 const key=e=>e.id?'#'+e.id:[...e.attributes].filter(x=>x.name.startsWith('data-')).map(x=>x.name+'='+x.value).slice(0,3).join('|')||e.name||e.tagName+'.'+[...e.classList].slice(0,2).join('.');
 const label=e=>(e.getAttribute('aria-label')||e.innerText||e.title||e.labels?.[0]?.innerText||e.getAttribute('placeholder')||'').trim().replace(/\s+/g,' ').slice(0,180);
 const root=[...document.querySelectorAll('body>main,#page27')].filter(V).at(-1)||document.body;
 const controls=[...root.querySelectorAll('button,a,summary,input,select,textarea,[role=button]')].filter(V).map(e=>({key:key(e),type:e.tagName.toLowerCase(),label:label(e),disabled:!!e.disabled,box:rect(e),style:style(e),required:e.required||e.getAttribute('aria-required')==='true',scrollWidth:e.scrollWidth,clientWidth:e.clientWidth}));
 const balances=[...root.querySelectorAll('[id*=balance i],[class*=balance i], [data-work79-balance]')].filter(V).filter(e=>!/^(input|button|td|span|label)$/i.test(e.tagName)).slice(0,30).map(e=>({key:key(e),label:label(e),box:rect(e),scroll:e.scrollWidth,client:e.clientWidth,overflow:getComputedStyle(e).overflowX,children:[...e.children].filter(V).map(x=>({key:key(x),box:rect(x)})).slice(0,15)}));
 const quick=[...document.querySelectorAll('#work79QuickForm label,#work79QuickForm button')].filter(V).map(e=>({name:e.querySelector('input,select')?.name||key(e),text:label(e),box:rect(e),style:style(e),control:e.querySelector('input,select')?rect(e.querySelector('input,select')):null}));
 return {controls,balances,quick,bodyWidth:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth};
}"""
def main():
    parser=argparse.ArgumentParser();parser.add_argument('target',type=Path,nargs='?',default=Path(__file__).resolve().parents[1]);parser.add_argument('out',type=Path,nargs='?',default=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng792-visual'))/'ng792-visual');args=parser.parse_args()
    target=args.target.resolve();root=target/'dist';out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
    old=load_visual(target)
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=srv.serve_forever,daemon=True).start()
    errors=[];hard=[];scenes=[];inventory={};screens=[]
    try:
        with sync_playwright() as pw:
            opts={'headless':True,'args':['--no-sandbox']}
            if os.environ.get('CHROME_EXECUTABLE'):opts['executable_path']=os.environ['CHROME_EXECUTABLE']
            b=pw.chromium.launch(**opts);p=b.new_page(viewport={'width':1920,'height':1000})
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('dialog',lambda d:d.accept())
            # No third-party URL reaches the real network during this synthetic test.
            p.route('**/*',lambda route:route.continue_() if route.request.url.startswith(f'http://127.0.0.1:{srv.server_port}/') or route.request.url.startswith(('data:','blob:')) else route.abort())
            p.goto(f'http://127.0.0.1:{srv.server_port}/');p.wait_for_function('window.Studio && window.Role69 && window.Work79')
            ver=p.evaluate('NGRelease.version')
            def audit(role,route,width,phase):
                p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
                before=p.evaluate('JSON.stringify(state)');rec=p.evaluate(old.MEASURE);ex=p.evaluate(EXTRA);after=p.evaluate('JSON.stringify(state)')
                tag=f'{role}-{route}-{width}-{phase}';rec.update(role=role,route=route,width=width,phase=phase,extra=ex)
                if before!=after:hard.append(tag+': read-only mutation')
                if not rec.get('root') or not rec['checked']['elements']:hard.append(tag+': missing page')
                if ex['bodyWidth']>ex['viewport']+3:hard.append(tag+': horizontal page overflow')
                if p.locator('.w792startSteps').is_visible():
                    if p.locator('.w792startSteps > li').count()!=3:hard.append(tag+': expected 3 start steps')
                    # Equal control height and containment independent of line-wrapped labels.
                    ctr=[x['control'] for x in ex['quick'] if x['control']]
                    for c in ctr:
                        if c['left']<-3 or c['right']>ex['viewport']+3:hard.append(tag+': quick field outside viewport')
                    if len(ctr)>1 and max(c['height'] for c in ctr)-min(c['height'] for c in ctr)>2:hard.append(tag+': quick fields height mismatch')
                if p.locator('.w792resultFirst').is_visible():
                    # Block order must hold in both desktop columns and narrow layouts.
                    order=p.evaluate("""()=>{let a=document.querySelector('.w792resultFirst'),b=document.querySelector('.w792scenarioSection'),c=document.querySelector('.w792detailRow');return !!(a&&b&&c&&a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING&&b.compareDocumentPosition(c)&Node.DOCUMENT_POSITION_FOLLOWING)}""")
                    if not order:hard.append(tag+': result/scenarios/details order')
                if role=='engineer' and p.locator('.w792resultFirst').is_visible() and p.locator('.tabs27 button').count()!=4:hard.append(tag+': engineering main tabs not four')
                suspects=[]
                for c in ex['controls']:
                    orig=(role,route,c['key'],c['label']);inventory.setdefault(orig,{**c,'role':role,'route':route,'width':width})
                    if not c['label'] and c['type'] in ('button','a','summary'):suspects.append({'type':'unnamed control','control':c})
                    if c['type'] in ('button','summary') and c['scrollWidth']>c['clientWidth']+3 and c['clientWidth']>8:suspects.append({'type':'horizontal hit/control overflow','control':c})
                for balance in ex['balances']:
                    if balance['scroll']>balance['client']+3 and balance['overflow']=='visible':suspects.append({'type':'uncontained territory balance overflow','balance':balance})
                rec['extra_candidates']=suspects[:30];scenes.append(rec)
                if width in SHOT_WIDTHS:
                    name=re.sub(r'[^\w.-]','_',tag)+'.png';p.evaluate('window.scrollTo(0,0)');p.screenshot(path=str(out/name),animations='disabled');screens.append(name)
            # Entry audit across all sizes; no manually generated project yet.
            q=p.locator('#work79QuickForm');q.wait_for()
            for width in WIDTHS:p.set_viewport_size({'width':width,'height':950});audit('manager','new-project',width,'entry')
            p.set_viewport_size({'width':1920,'height':1080})
            # Use normal production route and visible fields; no model mutation in measurement.
            q.locator('[name=region]').select_option('tver')
            q.locator('[name=area]').fill('13997')
            if q.locator('[name=cad]').count():q.locator('[name=cad]').fill('69:99:9999999:10')
            if q.locator('[name=zone]').count():
                z=q.locator('[name=zone]')
                if z.evaluate('(e)=>e.tagName')=='SELECT':
                    candidates=z.locator('option').all_text_contents()
                    for option in candidates:
                        if 'Ж5' in option:z.select_option(label=option);break
                else:z.fill('Ж5')
            q.locator('button[type=submit]').click();p.locator('#work79Network').wait_for()
            if p.locator('[data-work792-intake-open]').count():
                snap=p.evaluate('JSON.stringify(state)')
                p.locator('[data-work792-intake-open]').click()
                assert p.locator('#work792IntakeWrap').get_attribute('open') is not None
                p.wait_for_function("document.querySelector('[data-work792-intake-open]').getAttribute('aria-expanded')==='true'")
                p.locator('#work792IntakeWrap > summary').click()
                p.wait_for_function("!document.querySelector('#work792IntakeWrap').open")
                assert p.evaluate('JSON.stringify(state)')==snap
                print('PASS 0.79.2 actual document disclosure open/close; no model mutation')
            # Synthetic long values in model to stress layout, never actual private data.
            p.evaluate("""()=>{state.opt.name='Контрольный многофункциональный жилой комплекс с исключительно длинным названием в целях проверки оформления';if(state.gip?.land){state.gip.land.address='Учебный адрес — очень длинное описание местоположения контрольного объекта';} }""")
            def sweep(role,routes):
                for width in WIDTHS:
                    p.set_viewport_size({'width':width,'height':950})
                    for route in routes:
                        p.evaluate("mode=>Studio.setWorkView(mode)", 'main' if route=='home:new' else 'legacy')
                        p.evaluate('route=>Studio.go(route)',route.split(':')[0])
                        should=role=='engineer';actual=p.evaluate("document.body.classList.contains('pro27')")
                        if actual!=should:hard.append(f'{role}-{route}-{width}: wrong role')
                        audit(role,route,width,'closed')
                        selectors=old.EXPAND.get(route,[])
                        if route=='home:new' and should:selectors=['#work79Network .w79netDetails>details:first-of-type']
                        for sel in selectors:p.evaluate("s=>{for(const d of document.querySelectorAll(s))if(d instanceof HTMLDetailsElement)d.open=true}",sel)
                        if selectors:audit(role,route,width,'expanded')
            sweep('manager',['home:new',*EXPLICIT_ROUTES])
            p.locator('button[data-act=pro]').first.click()
            routes=list(dict.fromkeys(['home:new','home',*p.evaluate('Object.values(Role69.engineeringRoutes).flat()')]))
            sweep('engineer',routes)
            b.close()
    except Exception as e:
        hard.append(f'Browser audition interrupted: {type(e).__name__}: {e}')
    finally:
        srv.shutdown();srv.server_close()
        hard.extend('JS exception: '+e for e in dict.fromkeys(errors))
        summary={'version':locals().get('ver'),'widths':WIDTHS,'scenes':len(scenes),'unique_controls':len(inventory),'screenshots':screens,'hard_errors':hard,'findings':dict(collections.Counter(f['type'] for s in scenes for f in s.get('extra_candidates',[]))),'route_measurements':scenes,'control_inventory':list(inventory.values())}
        (out/'ng792-visual.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8')
        print(json.dumps({k:v for k,v in summary.items() if k not in ('route_measurements','control_inventory','screenshots')},ensure_ascii=False))
        if hard:raise SystemExit(1)
if __name__=='__main__':main()
