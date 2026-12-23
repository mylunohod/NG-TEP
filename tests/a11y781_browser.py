"""Targeted accessibility smoke plus optional *local, hash-verified* axe-core.
Not a WCAG certification. External scripts and CDNs are not used in test.
"""
import functools
import hashlib
import http.server
import json
import os
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from visual781_browser import ROOT, OUT, Handler, launch, fixture, settle

# Text contrast only, compositing solid ancestor backgrounds. Gradients,
# images, opacity groups, icons, focus borders and partially transparent
# overlays require manual audit; they are recorded as not measured.
CONTRAST=r"""selector=>{
 const root=document.querySelector(selector);if(!root)return {error:'missing root'};
 const visible=e=>e&&e.getClientRects().length&&e.getBoundingClientRect().width>2&&e.getBoundingClientRect().height>2&&getComputedStyle(e).visibility==='visible';
 const color=s=>{let m=/^rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[, /]+([\d.]+))?\s*\)$/.exec(s);return m?[+m[1],+m[2],+m[3],m[4]==null?1:+m[4]]:null;};
 const blend=(a,b)=>{let o=a[3]+b[3]*(1-a[3]);return o===0?[0,0,0,0]:[0,1,2].map(i=>(a[i]*a[3]+b[i]*b[3]*(1-a[3]))/o).concat(o)};
 const L=a=>a.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 function fgBg(e){
  let bg=[0,0,0,0],cur=e;while(cur){let cs=getComputedStyle(cur);if(cs.backgroundImage!=='none'||+cs.opacity!==1)return null;
    const c=color(cs.backgroundColor);if(!c)return null;bg=blend(bg,c);if(bg[3]>.999)break;cur=cur.parentElement;}
  bg=blend(bg,[255,255,255,1]);const f=color(getComputedStyle(e).color);return f?[blend(f,bg),bg]:null;
 }
 const out={failed:[],notMeasured:[],checked:0},walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
 while((n=walker.nextNode())){
  let e=n.parentElement;if(!n.textContent.trim()||!visible(e)||e.closest('[aria-hidden=true]')||e.closest('button:disabled,select:disabled,input:disabled'))continue;
  const label=n.textContent.trim().slice(0,80),pair=fgBg(e);
  if(!pair){out.notMeasured.push(label);continue}
  let l=pair.map(L).sort((a,b)=>b-a),ratio=(l[0]+.05)/(l[1]+.05),s=getComputedStyle(e);
  const large=parseFloat(s.fontSize)>=24||parseFloat(s.fontSize)>=18.667&&parseFloat(s.fontWeight)>=700;
  out.checked++;if(ratio+1e-6<(large?3:4.5))out.failed.push({label,ratio:ratio.toFixed(2),required:large?3:4.5});
 }
 return out;
}"""
CONTROL=r"""selector=>{
 const root=document.querySelector(selector),out={count:0,unnamed:[],tabExcluded:[]};
 if(!root)return out;
 for(const e of root.querySelectorAll('button,input,textarea,select,summary')){
  const r=e.getBoundingClientRect();if(!e.getClientRects().length||r.width<=2||r.height<=2||getComputedStyle(e).visibility!=='visible'||e.disabled||e.type==='hidden')continue;
  const referenced=(e.getAttribute('aria-labelledby')||'').split(/\s+/).filter(Boolean).map(id=>document.getElementById(id)?.textContent||'').join(' ').trim();
  const labels=[...(e.labels||[])].map(l=>l.textContent.trim()).join(' ');
  const name=referenced||e.getAttribute('aria-label')||labels||(/BUTTON|SUMMARY/.test(e.tagName)?e.textContent.trim():null)||e.getAttribute('title');
  out.count++;if(!name?.trim())out.unnamed.push({tag:e.tagName,id:e.id,name:e.name});
  if(e.tabIndex<0)out.tabExcluded.push({tag:e.tagName,id:e.id,name:e.name});
 }
 return out;
}"""

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    errors=[];report={'checks':{},'axe':'not run (no verified local asset)'}
    try:
        with sync_playwright() as pw:
            b=launch(pw);p=fixture(b,srv.server_port)
            p.on('pageerror',lambda e:errors.append(str(e)))
            # Keyboard operation through actual UI and preserved focus after re-render.
            nav=p.locator('#focus77Short .f77steps [data-focus77-step=tep]')
            nav.focus();nav.press('Enter')
            assert nav.get_attribute('aria-current')=='step'
            assert p.evaluate("document.activeElement?.dataset.focus77Step")=='tep','Focus lost during stage navigation'
            purpose=p.get_by_role('combobox',name='Цель проверки')
            assert purpose.count()==1
            assert p.locator('#focus77Short .f77steps [aria-current=step]').count()==1
            assert p.get_by_role('group',name='Представление рабочего стола').count()==1
            assert p.locator('#focus77Root [data-focus77-mode=short]').get_attribute('aria-pressed')=='true'
            for stage in ['plot','tep','net']:
                p.locator('#focus77Short .f77steps [data-focus77-step='+stage+']').click();settle(p)
                scope='#focus77Root';c=p.evaluate(CONTROL,scope);ratio=p.evaluate(CONTRAST,scope)
                report['checks']['short-'+stage]={'controls':c,'contrast':ratio}
                if not c['count'] or c['unnamed'] or c['tabExcluded']:errors.append(stage+' controls '+str(c))
                if not ratio.get('checked') or ratio['failed']:errors.append(stage+' contrast '+str(ratio))
            # Axe checks actual visible content, but only with explicit verified local input.
            # No implicit npm/CDN install, no arbitrary scripts in production.
            axe_path=os.environ.get('NG_AXE_LOCAL')
            if axe_path:
                expected=os.environ.get('NG_AXE_SHA256','').lower()
                version=os.environ.get('NG_AXE_VERSION','')
                raw=Path(axe_path).read_bytes()
                assert len(expected)==64 and hashlib.sha256(raw).hexdigest()==expected,'Unverified axe-core asset'
                assert version,'Exact approved axe-core version required'
                p.add_script_tag(path=axe_path)
                assert p.evaluate('axe.version')==version,'axe-core version mismatch'
                result=p.evaluate("""async()=>await axe.run('#focus77Root',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})""")
                report['axe']={'version':version,'sha256':expected,'violations':result['violations'],'incomplete':result['incomplete']}
                if result['violations']:errors.append('axe-core short mode WCAG-tagged violations: '+str([x['id'] for x in result['violations']]))
            p.locator('#focus77Root [data-focus77-mode=full]').click()
            p.locator('button[data-act=pro]').first.click()
            p.evaluate("Studio.go('economic')")
            p.locator('.k78-enable').check();settle(p)
            c=p.evaluate(CONTROL,'#krt78Host');ratio=p.evaluate(CONTRAST,'#krt78Host')
            report['checks']['engineer-KRT']={'controls':c,'contrast':ratio}
            if not c['count'] or c['unnamed'] or c['tabExcluded']:errors.append('KRT controls '+str(c))
            if not ratio.get('checked') or ratio['failed']:errors.append('KRT contrast '+str(ratio))
            b.close()
    finally:
        report['errors']=errors
        (OUT/'a11y.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
        srv.shutdown();srv.server_close()
    if errors:raise AssertionError('\n'.join(errors))
    print('PASS a11y781: keyboard stage navigation, accessible labels, solid text contrast; optional axe:',bool(os.environ.get('NG_AXE_LOCAL')))

if __name__=='__main__':main()
