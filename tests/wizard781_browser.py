"""Regression for visually displaced title/region/area controls in a new project."""
import functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_): pass

def main():
 srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 try:
  with sync_playwright() as pw:
   op={'headless':True,'args':['--no-sandbox']}
   if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
   browser=pw.chromium.launch(**op);p=browser.new_page(viewport={'width':1476,'height':942})
   errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept())
   p.goto(f'http://127.0.0.1:{srv.server_port}/');p.wait_for_function('window.Studio && window.Focus77')
   p.evaluate("Studio.setWorkView('legacy')")
   p.evaluate('Studio.go("home")')
   p.locator('#focus77Root [data-focus77-mode=short]').click()
   p.locator('#ng27 button[data-act=new]').first.click()
   p.locator('#focus77Field-area').wait_for()
   for role in ('boss','pro'):
    if role=='pro':
     p.locator('#ng27 button[data-act=pro]').first.click()
    for w,h in [(1920,1080),(1476,942),(1366,930),(1149,700),(1024,800),(768,925),(390,844),(320,740)]:
     p.set_viewport_size({'width':w,'height':h})
     for step in (0,1,2) if role=='pro' else (0,):
      if step!=0 or role=='pro':p.locator(f'#page27 .steps27 button[data-act=step{step}]').click()
      p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
      v=p.evaluate('''()=>{
       const f=document.querySelector('#form27'),grid=f.querySelector(':scope > .grid27');
       const rows=[...grid.children].filter(x=>x.matches('label')).map(e=>{
        const i=e.querySelector('input,select'),r=e.getBoundingClientRect(),q=i.getBoundingClientRect(),badge=e.querySelector('.f77fieldState');
        const b=badge?.getBoundingClientRect();return {id:i.id,top:r.top,left:r.left,control:q.top,bottom:q.bottom,badge:b?.top??null,controlWidth:q.width}
       });
       const overlap=[];for(const label of f.querySelectorAll('label')){
        if(!label.getClientRects().length)continue;const i=label.querySelector('input:not([type=file]),select');if(!i||!i.getClientRects().length)continue;
        const r=label.getBoundingClientRect(),q=i.getBoundingClientRect();if(q.left<r.left-2||q.right>r.right+2||q.top<r.top-2||q.bottom>r.bottom+2)overlap.push(i.id)
       }
       return {rows,overlap,width:document.documentElement.scrollWidth,client:document.documentElement.clientWidth}
      }''')
      assert len(v['rows'])==3,(role,w,step,v)
      # Exact user defect: neighboring controls with a status must not lift
      # above a plain input. At narrow widths compare only the same grid row.
      items=v['rows'];
      for i,x in enumerate(items):
       assert x['controlWidth']>40,(role,w,step,x)
       assert x['badge'] is None or x['badge']>=x['bottom']-1,(role,w,step,x)
       for y in items[i+1:]:
        if abs(x['top']-y['top'])<=2:
         # On realistic widths the three one-line captions fit; narrow rows
         # may wrap labels, but control tops must remain aligned at desktop.
         if w>=1149:assert abs(x['control']-y['control'])<=2,(role,w,step,x,y)
      assert not v['overlap'],(role,w,step,v)
      assert v['width']<=v['client']+3,(role,w,step,v)
      if w in (1476,1149) and step==0 and os.environ.get('NG_VISUAL_OUT'):
       out=Path(os.environ['NG_VISUAL_OUT']);out.mkdir(parents=True,exist_ok=True)
       p.screenshot(path=str(out/f'wizard-{role}-{w}.png'),animations='disabled',caret='hide')
   assert not errors,errors
   browser.close();print('PASS wizard781: exact user alignment defect, 8 widths, manager and engineer form stages, no control clipping')
 finally:srv.shutdown();srv.server_close()
if __name__=='__main__':main()
