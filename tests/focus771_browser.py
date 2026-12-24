"""Opt-in short mode: 3 steps/statuses, same source state, full view recoverable."""
import functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass

def main():
 srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 try:
  with sync_playwright() as pw:
   op={'headless':True,'args':['--no-sandbox']}
   if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
   b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1366,'height':930})
   errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept())
   p.goto(f'http://127.0.0.1:{srv.server_port}/')
   p.wait_for_function('window.Studio && window.Focus77 && window.Focus77Engine')
   p.evaluate("Studio.setWorkView('legacy')")
   assert p.evaluate('NGRelease.version')=='0.79.4'
   p.evaluate('Studio.go("wizard")');p.locator('#area27').fill('12000')
   p.locator('#form27 button[type=submit]').click()
   p.locator('#focus77Root').wait_for()
   host=p.locator('#focus77Root')
   assert host.locator('[data-focus77-mode=full]').get_attribute('aria-pressed')=='true'
   assert p.locator('#d35').is_visible()
   snap=p.evaluate('JSON.stringify(state)')
   host.locator('[data-focus77-mode=short]').click()
   assert host.locator('#focus77Short').is_visible()
   assert not p.locator('#d35').is_visible()
   assert p.locator('#d35').count()==1
   assert host.locator('.f77steps > button').count()==3
   assert host.locator('#focus77Issues > li').count()<=3
   assert set(host.locator('[data-focus77-status]').evaluate_all('els=>els.map(x=>x.dataset.focus77Status)'))<= {'red','yellow','green'}
   assert '12000' in ''.join(host.inner_text().split())
   assert p.evaluate('JSON.stringify(state)')==snap
   for step in ('tep','net','plot'):
    host.locator('.f77steps [data-focus77-step='+step+']').click()
    assert host.locator('.f77steps [data-focus77-step='+step+']').get_attribute('aria-current')=='step'
    assert host.locator('#focus77Issues > li').count()<=3
    assert p.evaluate('JSON.stringify(state)')==snap
   host.locator('#focus77Intent').select_option('confirmed')
   assert host.locator('[data-focus77-status=red]').count()>0
   assert p.evaluate('JSON.stringify(state)')==snap
   host.locator('#focus77Intent').select_option('quick')
   host.locator('.f77steps [data-focus77-step=tep]').click()
   # Real scenario selection uses the existing shared Quick55 action.
   candidates=host.locator('button[data-act^=q55case]:enabled')
   assert candidates.count()>0, 'No available scenario action'
   candidates.first.click()
   assert p.locator('#focus77Short').is_visible()
   assert p.locator('#focus77Short .f77chosen').count()==1
   snap=p.evaluate('JSON.stringify(state)')
   host.locator('[data-focus77-mode=full]').click()
   assert p.locator('#d35').is_visible() and p.locator('#focus77Short').count()==0
   assert p.evaluate('JSON.stringify(state)')==snap
   host.locator('[data-focus77-mode=short]').click()
   p.evaluate('Studio.go("wizard")')
   assert p.locator('#focus77Field-area').is_visible()
   assert p.locator('#focus77Field-area [data-focus77-status=yellow]').count()==1
   assert not p.locator('#area27').get_attribute('required')
   p.locator('#area27').fill('')
   assert p.locator('#focus77Field-area [data-focus77-status=red]').count()==1
   p.locator('#area27').fill('12000')
   assert p.locator('#focus77Field-area [data-focus77-status=yellow]').count()==1
   assert p.evaluate('JSON.stringify(state)')==snap
   assert p.locator('#form27 summary').filter(has_text='Дополнительно · зоны').is_visible()
   # Full mode and GIP are both reachable without mutating project.
   p.evaluate('Studio.go("home")')
   p.locator('button[data-act=pro]').first.click()
   p.evaluate('Studio.go("home")')
   assert p.locator('body').evaluate('e=>e.classList.contains("pro27")')
   assert p.locator('#focus77Short').is_visible()
   p.set_viewport_size({'width':390,'height':844})
   assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+3')
   p.locator('#focus77Root [data-focus77-mode=full]').click()
   assert p.locator('#focus77Short').count()==0
   assert p.evaluate('JSON.stringify(state)')==snap
   assert not errors,errors
   b.close();print('PASS focus771: optional short/full, 3 statuses and steps, actual Quick55 action, wizard live highlights, role switch, no project mutation, 390px')
 finally:srv.shutdown();srv.server_close()
if __name__=='__main__':main()
