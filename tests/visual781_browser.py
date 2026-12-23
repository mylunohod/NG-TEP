"""Synthetic visual QA for 0.78.x, with reviewable PNG artifacts and optional approved baselines.
No personal state, external service, snapshot update or baseline auto-approval.
"""
import base64
import functools
import http.server
import json
import os
import threading
from datetime import datetime, timezone
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng-visual781'))
# A small but useful matrix; alignment771 already sweeps all routes.
VIEWS=[(1366,930),(768,925),(390,844),(320,740)]
FIXTURE='Учебный ЖК — проверка длинного наименования и значений'
MAX_DIFFERENT=.005

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass

def launch(pw):
    options={'headless':True,'args':['--no-sandbox']}
    if os.environ.get('CHROME_EXECUTABLE'):options['executable_path']=os.environ['CHROME_EXECUTABLE']
    return pw.chromium.launch(**options)

def fixture(browser,port):
    p=browser.new_page(viewport={'width':1366,'height':930},device_scale_factor=1,locale='ru-RU',timezone_id='Europe/Moscow',color_scheme='light',reduced_motion='reduce')
    p.clock.set_fixed_time(datetime(2026,12,1,9,0,tzinfo=timezone.utc))
    p.on('dialog',lambda d:d.accept())
    p.goto(f'http://127.0.0.1:{port}/')
    p.wait_for_function('window.Studio && window.Focus77 && window.Focus77Engine')
    p.evaluate("Studio.setWorkView('legacy')")
    p.evaluate("Studio.go('wizard')")
    p.locator('#area27').fill('12000')
    p.locator('#name27').fill(FIXTURE)
    p.locator('#form27 button[type=submit]').click()
    p.locator('#focus77Root [data-focus77-mode=short]').click()
    p.locator('#focus77Short .f77steps > button[data-focus77-step=tep]').click()
    p.locator('#focus77Short button[data-act=q55case2]:enabled').click()
    p.locator('#focus77Short .f77steps > button[data-focus77-step=plot]').click()
    return p

def settle(p):
    p.evaluate("""async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));window.scrollTo(0,0)}""")

# Range, not guesses about pixel width. Only active metrics/steps/native buttons
# and status badge text in the short workspace; broad exterior geometry already
# covered by alignment771. Tiny superscripts and actual clipped text of
# deliberate horizontally scrollable tables excluded from these assertions.
MEASURE=r"""(rootSelector)=>{
 const root=document.querySelector(rootSelector);
 if(!root)return {error:'missing root'};
 const box=e=>e.getBoundingClientRect();
 const shown=e=>e?.getClientRects().length&&box(e).width>2&&box(e).height>2&&getComputedStyle(e).visibility==='visible';
 // A screen-reader-only label has a Range but a one-pixel clipped element;
 // measure rendered text only, not accessible text intentionally clipped away.
 const eps=2;
 const out={overlap:[],clipped:[],fonts:[],split:[],targets:0,scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth};
 const group=[...root.querySelectorAll('.f77metric,.f77steps > button,.f77switch > button,.f77metric strong,[data-focus77-status],#focus77Issues > li')].filter(shown);
 out.targets=group.length;
 const nearest=e=>e.closest('.f77metric,.f77steps > button,.f77switch > button,#focus77Issues > li')||e;
 const seen=new Set(),fragments=[];
 for(const component of group){
   const walker=document.createTreeWalker(component,NodeFilter.SHOW_TEXT);let n;
   while((n=walker.nextNode())){
     if(seen.has(n))continue;seen.add(n);
     const el=n.parentElement;if(!shown(el)||el.closest('sup,[aria-hidden=true]'))continue;
     const s=getComputedStyle(el),t=n.textContent;
     if(!t.trim())continue;
     const range=document.createRange();range.selectNodeContents(n);
     const owner=nearest(el);const b=box(owner);
     const label=t.trim().slice(0,90);
     for(const r of range.getClientRects()){
       if(r.width<=2||r.height<=5)continue;
       if(r.left<b.left-eps||r.right>b.right+eps||r.top<b.top-eps||r.bottom>b.bottom+eps){
        // Native controls, metric label/value, and status outside their own card
        // are errors, unless the text explicitly has a tooltip/ellipsis.
        if(!(s.textOverflow==='ellipsis'&&el.title))out.clipped.push({label,owner:owner.className,rect:[r.left,r.right,r.top,r.bottom],ownerRect:[b.left,b.right,b.top,b.bottom]});
       }
       if(r.bottom<0||r.top>innerHeight)continue;
       fragments.push({r,label,n,el,owner});
     }
     if(/Интенсивный|Не проверено/.test(t)){
       for(const word of ['Интенсивный','проверено']){
         const i=t.indexOf(word);if(i<0)continue;
         const ys=[];
         for(let j=i;j<i+word.length;j++){let rr=document.createRange();rr.setStart(n,j);rr.setEnd(n,j+1);let k=rr.getBoundingClientRect();if(k.width>0)ys.push(k.top)}
         if(ys.length===word.length&&Math.max(...ys)-Math.min(...ys)>1)out.split.push({label,word});
       }
     }
     if(!/NG Manrope|NG Noto Sans/.test(s.fontFamily))out.fonts.push({label,family:s.fontFamily});
   }
 }
 for(let i=0;i<fragments.length;i++)for(let j=i+1;j<fragments.length;j++){
  const a=fragments[i],b=fragments[j];
  if(a.n===b.n||a.el===b.el||a.el.closest('sup')||b.el.closest('sup'))continue;
  const x=Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left),y=Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top);
  if(x>4&&y>4&&x*y>Math.min(a.r.width*a.r.height,b.r.width*b.r.height)*.2)
    out.overlap.push({first:a.label,second:b.label,intersection:[x,y]});
 }
 return out;
}"""
DIFF=r"""async({a,b})=>{
 const image=s=>new Promise((resolve,reject)=>{let i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src='data:image/png;base64,'+s;});
 const [x,y]=await Promise.all([image(a),image(b)]);
 if(x.width!==y.width||x.height!==y.height)return {mismatch:true};
 const canvas=document.createElement('canvas');canvas.width=x.width;canvas.height=x.height;const c=canvas.getContext('2d',{willReadFrequently:true});
 c.drawImage(x,0,0);const first=c.getImageData(0,0,x.width,x.height).data;c.clearRect(0,0,x.width,x.height);c.drawImage(y,0,0);const second=c.getImageData(0,0,x.width,x.height).data;
 let count=0;for(let i=0;i<first.length;i+=4){if(Math.max(...[0,1,2,3].map(k=>Math.abs(first[i+k]-second[i+k])))>20)count++}
 return {ratio:count/(x.width*x.height),changed:count,total:x.width*x.height};
}"""

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    errors=[];manifest={'fixture':FIXTURE,'shots':{}}
    baseline=os.environ.get('NG_VISUAL_BASELINE')
    if baseline:
        baseline=Path(baseline)
        assert baseline.resolve()!=OUT.resolve(),'Baseline and output must be separate'
        approved=json.loads((baseline/'manifest.json').read_text())
    try:
        with sync_playwright() as pw:
            b=launch(pw);p=fixture(b,srv.server_port)
            p.on('pageerror',lambda e:errors.append(str(e)))
            manifest['browser']=b.version
            manifest['release']=p.evaluate('NGRelease.version')
            if baseline:assert approved['browser']==b.version,'Baseline browser differs; review before replacing'
            # Validate the detector against deliberate overlap in a detached test section.
            p.evaluate("""()=>{let e=document.createElement('section');e.id='qa781self';e.style.cssText='position:fixed;left:40px;top:40px;width:200px;height:80px;z-index:10000';e.innerHTML='<div class="f77metric" style="position:relative;width:200px;height:80px"><span style="position:absolute;left:10px;top:12px">Первое слово</span><span style="position:absolute;left:10px;top:12px">Второе слово</span></div>';document.body.append(e)}""")
            assert p.evaluate(MEASURE,'#qa781self')['overlap'],'Detector failed on controlled overlap'
            p.evaluate("document.getElementById('qa781self').remove()")
            for w,h in VIEWS:
                p.set_viewport_size({'width':w,'height':h})
                for stage in ['plot','tep','net']:
                    p.locator('#focus77Short .f77steps > button[data-focus77-step='+stage+']').click()
                    settle(p)
                    name=f'manager-short-{stage}-{w}.png'
                    metrics=p.evaluate(MEASURE,'#focus77Short')
                    if not metrics.get('targets'):
                        errors.append(name+' no visible QA targets')
                    if metrics.get('overlap') or metrics.get('clipped') or metrics.get('split') or metrics.get('fonts'):
                        errors.append(name+' '+json.dumps(metrics,ensure_ascii=False))
                    if metrics.get('scrollWidth',0)>w+3:errors.append(name+' document overflow')
                    image=p.screenshot(path=str(OUT/name),animations='disabled',caret='hide')
                    manifest['shots'][name]=metrics
                    if baseline:
                        raw=(baseline/name).read_bytes()
                        diff=p.evaluate(DIFF,{'a':base64.b64encode(raw).decode(),'b':base64.b64encode(image).decode()})
                        manifest['shots'][name]['pixelDiff']=diff
                        if diff.get('mismatch') or diff.get('ratio',0)>MAX_DIFFERENT:errors.append(name+' baseline diff '+str(diff))
            # Full engineer views are captured for inspection, not automatically
            # judged by the short-mode selector contract.
            p.locator('#focus77Root [data-focus77-mode=full]').click()
            p.locator('button[data-act=pro]').first.click()
            for w,h in [(1366,930),(390,844)]:
                p.set_viewport_size({'width':w,'height':h})
                for route in ['ready53','economic','reports']:
                    p.evaluate('k=>Studio.go(k)',route);settle(p)
                    if route=='economic' and p.locator('.k78-enable').is_visible():p.locator('.k78-enable').check();settle(p)
                    name=f'engineer-full-{route}-{w}.png'
                    image=p.screenshot(path=str(OUT/name),animations='disabled',caret='hide')
                    manifest['shots'][name]={}
                    if baseline:
                        raw=(baseline/name).read_bytes()
                        diff=p.evaluate(DIFF,{'a':base64.b64encode(raw).decode(),'b':base64.b64encode(image).decode()})
                        manifest['shots'][name]['pixelDiff']=diff
                        if diff.get('mismatch') or diff.get('ratio',0)>MAX_DIFFERENT:errors.append(name+' baseline diff '+str(diff))
            b.close()
    finally:
        manifest['errors']=errors
        (OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
        srv.shutdown();srv.server_close()
    if errors:raise AssertionError('\n'.join(errors))
    print('PASS visual781 geometry/screenshot capture:',len(manifest['shots']),'PNG; approved pixel comparison:',bool(baseline))

if __name__=='__main__':main()
