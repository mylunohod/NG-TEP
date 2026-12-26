"""Audit rev.4 B09-B11: local pinned axe + actual DOM / keyboard + toolbar ranges."""
import functools,hashlib,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from visual781_browser import fixture,settle,Handler

ROOT=Path(os.environ.get('NG_UI_FIX_ROOT',Path(__file__).resolve().parents[1])).resolve()
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng-ui89audit'))
OUT.mkdir(parents=True,exist_ok=True)
AXE=ROOT/'tools/qa86/axe-core/axe.min.js'
# The checked-in test asset is intentionally omitted from the repository.
# A discovered CI shard may run before the existing QA86 install step.
# Bootstrap only this test dependency using the existing SRI-pinned installer;
# no runtime or publication permissions change.
if not AXE.is_file() and os.environ.get('GITHUB_ACTIONS')=='true':
 import subprocess,sys,tempfile
 with tempfile.TemporaryDirectory(prefix='ng-axe-qa-') as tmp:
  subprocess.run(['npm','pack','axe-core@4.10.3','--ignore-scripts','--pack-destination',tmp],check=True)
  subprocess.run([sys.executable,str(ROOT/'tools/qa86/install_axe.py'),str(Path(tmp)/'axe-core-4.10.3.tgz')],check=True)
MAN=json.loads((AXE.parent/'manifest.json').read_text())
assert MAN['version']=='4.10.3'
assert hashlib.sha256(AXE.read_bytes()).hexdigest()==MAN['files']['axe.min.js']
PRE=os.environ.get('NG_UI_FIX_EXPECT')=='before'
SIZES=[320,390,1024,1366]
MODES=['top','iso','facade','context3d','presentation']
REPORT={'axe':{},'structure':{},'bars':[],'transitions':[],'errors':[]}
MEASURE=r"""()=>{const group=document.querySelector('.c796switch'),buttons=[...group.querySelectorAll('button')],out=[];for(const e of buttons){
 const b=e.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(e);
 let hit=0,crossing=[];
 for(const a of r.getClientRects()){if(a.width<=0||a.height<=0)continue;
  hit=Math.max(hit,b.left-a.left,a.right-b.right,b.top-a.top,a.bottom-b.bottom,0);
  for(const other of buttons.filter(x=>x!==e)){const z=other.getBoundingClientRect();const dx=Math.min(z.right,a.right)-Math.max(z.left,a.left),dy=Math.min(z.bottom,a.bottom)-Math.max(z.top,a.top);
   if(dx>1&&dy>1)crossing.push(other.dataset.c796Action)}
 }
 out.push({action:e.dataset.c796Action,label:e.textContent,disabled:e.disabled,overflow:+hit.toFixed(2),crossing,rect:{x:b.x,width:b.width,y:b.y,height:b.height},padding:getComputedStyle(e).paddingInline});
}return out}"""
AXE_RUN="""async(selector)=>{const r=await axe.run(selector||document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));}"""
def axe(p,label,scope=None):
 p.add_script_tag(path=str(AXE)) if not p.evaluate('typeof axe!=="undefined"') else None
 assert p.evaluate('axe.version')=='4.10.3'
 REPORT['axe'][label]=p.evaluate(AXE_RUN,scope)
def measure(p,w,kind):
 p.set_viewport_size(dict(width=w,height=844))
 settle(p)
 o=p.evaluate(MEASURE)
 REPORT['bars'].append({'width':w,'mode':kind,'buttons':o})
 assert len(o)==6
 return o
class Quiet(Handler):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT/'dist')))
threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROME_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  p=fixture(b,srv.server_port)
  p.on('pageerror',lambda e:REPORT['errors'].append(str(e)))
  for st in ['plot','tep','net']:
   nav=p.locator('#focus77Short .f77steps [data-focus77-step='+st+']')
   nav.focus();nav.press('Enter')
   assert nav.get_attribute('aria-current')=='step'
   assert p.evaluate('document.activeElement?.dataset.focus77Step')==st
   settle(p);axe(p,'short-'+st,'#focus77Root')
   if not PRE:
    for c in p.locator('#focus77Root .f77dot').all():
     assert c.get_attribute('aria-hidden')=='true'
     assert c.evaluate('(e)=>e.nextElementSibling?.classList.contains("f77sr") && e.nextElementSibling.textContent.trim().length>0')
  p.locator('#focus77Root').screenshot(path=str(OUT/'short-net.png'))
  p.close()
  p=b.new_page(viewport=dict(width=1366,height=844),locale='ru-RU',timezone_id='Europe/Moscow')
  p.on('pageerror',lambda e:REPORT['errors'].append(str(e)))
  external=[]
  def route(r):
   if r.request.url.startswith((f'http://127.0.0.1:{srv.server_port}/','data:','blob:')):r.continue_()
   else:external.append(r.request.url.split('?')[0]);r.abort()
  p.route('**/*',route)
  p.goto(f'http://127.0.0.1:{srv.server_port}/')
  q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
  p.locator('#work79Report').wait_for()
  axe(p,'home-manager')
  p.locator('#ng27 button[data-act=pro]').first.click();p.evaluate('Studio.go("home")');settle(p)
  assert p.evaluate('Studio.isEngineer()')
  axe(p,'home-engineer')
  REPORT['structure']['directSmall']=p.locator('.w792supportMetrics>div>small').count()
  REPORT['structure']['inDd']=p.locator('.w792supportMetrics>div>dd>small').count()
  p.locator('.w792supportMetrics').screenshot(path=str(OUT/'support.png'))
  if not PRE:
   for c in p.locator('.w79dot').all():
    assert c.get_attribute('aria-hidden')=='true'
    assert c.evaluate('(e)=>e.nextElementSibling?.classList.contains("w79sr") && e.nextElementSibling.textContent.trim().length>0')
  for pg in ['gipeng','reports','economic']:
   p.evaluate('k=>Studio.go(k)',pg);settle(p);axe(p,'engineer-'+pg)
   if pg=='gipeng' and not PRE:
    p.set_viewport_size(dict(width=320,height=844));settle(p)
    for selector in ['.p60scroll:visible','#rsoData>.scroll:visible']:
     region=p.locator(selector).first
     assert region.get_attribute('tabindex')=='0' and region.get_attribute('aria-label')
     region.focus();assert region.evaluate('(e)=>document.activeElement===e')
     # The smallest supported viewport must not make tab focus useless.
     if region.evaluate('e=>e.scrollWidth>e.clientWidth+2'):
      region.evaluate('e=>e.scrollLeft=0');region.press('ArrowRight')
      p.wait_for_function('e=>e.scrollLeft>0',arg=region.element_handle())
     REPORT.setdefault('keyboardScroll',[]).append(selector)
    p.set_viewport_size(dict(width=1366,height=844));settle(p)
  p.evaluate('Studio.go("concept796")')
  action=lambda k:p.locator('[data-c796-action="'+k+'"]')
  for w in SIZES:
   o=measure(p,w,'disabled')
   assert all(x['disabled'] for x in o)
  p.set_viewport_size(dict(width=1366,height=844))
  axe(p,'engineer-concept')
  action('demo').click();p.locator('[data-c796-variant="2"]').wait_for()
  # Each view selected once at each width, actual DOM / Range after render;
  # unavailable 3D render environments can use existing fallback UI.
  for w in SIZES:
   for m in MODES:
    p.set_viewport_size(dict(width=w,height=844))
    action(m).click()
    settle(p)
    o=measure(p,w,m)
    assert action(m).get_attribute('aria-pressed')=='true',m
    assert action(m).is_enabled()
    REPORT['transitions'].append([w,m,'active'])
    if m in ['top','presentation']:
     p.locator('.c796bar').screenshot(path=str(OUT/f'bar-{w}-{m}.png'))
   action('solar').click();settle(p)
   assert p.locator('dialog[open]').count()+p.locator('[role=dialog]:visible').count()>0, 'solar dialog'
   REPORT['transitions'].append([w,'solar','opened'])
   p.keyboard.press('Escape');settle(p)
  REPORT['externalAttempts']=external
  b.close()
finally:
 srv.shutdown();srv.server_close()
 (OUT/'ui89audit.json').write_text(json.dumps(REPORT,ensure_ascii=False,indent=2))
violations=[(k,[x['id'] for x in v]) for k,v in REPORT['axe'].items() if v]
overflows=[(r['width'],r['mode'],x['action'],x['overflow']) for r in REPORT['bars'] for x in r['buttons'] if x['overflow']>1 or x['crossing']]
if PRE:
 assert any('aria-prohibited-attr' in v for _,v in violations),violations
 assert 'definition-list' in [x['id'] for x in REPORT['axe']['home-engineer']]
 assert REPORT['structure']['directSmall']>0
 assert any(w==320 and k=='presentation' for w,m,k,v in overflows),overflows
 print('REPRO B09/B10/B11:',violations,REPORT['structure'],overflows)
else:
 assert not violations,violations
 assert len(REPORT.get('keyboardScroll',[]))==2,REPORT.get('keyboardScroll')
 assert REPORT['structure']['directSmall']==0 and REPORT['structure']['inDd']>0,REPORT['structure']
 assert not overflows,overflows
 assert not REPORT['errors'],REPORT['errors']
 print('PASS B09/B10/B11: pinned axe 4.10.3 all tested screens, 320/390/1024/1366 all view states/labels, keyboard stage focus preserved.')
