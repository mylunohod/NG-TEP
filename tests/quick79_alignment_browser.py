"""Regression: three primary controls align in fresh/new-draft quick form, not just results."""
import functools, http.server, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
WIDTHS=[1920,1576,1476,1366,1149,1024,920,768,600,390,320]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass

def inspect(p,width,tag):
    p.set_viewport_size({'width':width,'height':920})
    p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
    g=p.evaluate('''()=>{const f=document.querySelector('#work79QuickForm');const r=e=>{const x=e.getBoundingClientRect();return {left:x.left,right:x.right,top:x.top,bottom:x.bottom,width:x.width,height:x.height}};const labels=[...f.querySelectorAll(':scope>label')];const range=document.createRange();return {view:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,form:r(f),gap:parseFloat(getComputedStyle(f).columnGap),columns:getComputedStyle(f).gridTemplateColumns.split(' ').map(parseFloat),fields:labels.map(x=>{range.selectNode(x.firstChild);return {label:r(x),text:r(range),control:r(x.querySelector('input,select')),justify:getComputedStyle(x).justifyContent}}),actions:r(f.querySelector('.w79quickActions')),button:r(f.querySelector('button[type=submit]'))}}''')
    assert g['scroll']<=g['view']+2,(width,tag,g)
    form=g['form'];track=g['columns'];gap=g['gap'];fs=g['fields'];assert len(fs)==3 and len(track) in (1,2,3),g
    for i,x in enumerate(fs):
        c=i%len(track); row=i//len(track);l=x['label'];v=x['control'];t=x['text'];expected=form['left']+sum(track[:c])+gap*c
        assert abs(l['left']-expected)<=1.5 and abs(l['width']-track[c])<=1.5,(width,tag,i,'track',g)
        assert abs(v['left']-l['left'])<=1 and abs(v['right']-l['right'])<=1,(width,tag,i,'control not full width',g)
        assert abs(t['left']-l['left'])<=1.5 and t['right']<=l['right']+2,(width,tag,i,'label alignment',g)
        assert abs(v['height']-44)<=1.5,(width,tag,'height',g)
        first=fs[row*len(track)];assert abs(v['bottom']-first['control']['bottom'])<=1 and abs(t['top']-first['text']['top'])<=1.5,(width,tag,'row alignment',g)
    assert abs(g['actions']['left']-form['left'])<=1 and abs(g['button']['left']-form['left'])<=1,(width,tag,'actions',g)
    if width in (1576,390) and os.environ.get('NG_VISUAL_OUT'):
        out=Path(os.environ['NG_VISUAL_OUT']);out.mkdir(parents=True,exist_ok=True);p.locator('#work79').screenshot(path=str(out/f'quick79-{tag}-{width}.png'))
    print(f'PASS quick79 {tag} {width}px · {len(track)} columns · full-width controls and aligned labels',flush=True)

def main():
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=s.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            op={'headless':True,'args':['--no-sandbox']}
            if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
            b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1576,'height':920});errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.on('dialog',lambda d:d.accept())
            p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function('window.Work79 && window.Studio')
            form=p.locator('#work79QuickForm');form.wait_for();before=p.evaluate('JSON.stringify(state)');assert form.locator('[name=region]').input_value()==''
            for w in WIDTHS:inspect(p,w,'fresh-manager')
            assert p.evaluate('JSON.stringify(state)')==before
            p.set_viewport_size({'width':1576,'height':920});form.locator('[name=region]').select_option('tver');form.locator('[name=area]').fill('12000');form.locator('button[type=submit]').click();p.locator('#work79Network').wait_for();before=p.evaluate('JSON.stringify(state)')
            for role,act in [('manager',None),('engineer','pro')]:
                if act:p.locator('#ng27 button[data-act='+act+']').click()
                p.locator('#ng27 button[data-act=new]').first.click();form.wait_for();assert form.locator('[name=region]').input_value()==''
                for w in WIDTHS:inspect(p,w,'draft-'+role)
                p.locator('[data-work79-cancel]').click();p.locator('#work79Network').wait_for();assert p.evaluate('JSON.stringify(state)')==before
            assert not errs,errs;b.close();print('PASS quick79: 33 form/width/role checks; no changes to project data')
    finally:s.shutdown();s.server_close()
if __name__=='__main__':main()
