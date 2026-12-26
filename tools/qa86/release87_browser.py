"""0.87 synthetic geometry search -> scenario comparison -> solar snapshot, original project unchanged."""
import argparse,functools,http.server,json,os,threading,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]/'dist'
def audit_axe(page,screen):
 asset=Path(__file__).resolve().parent/'axe-core'/'axe.min.js'
 if not asset.exists():return {'screen':screen,'status':'not-run'}
 assert hashlib.sha256(asset.read_bytes()).hexdigest()=='880970c081707360e64f34cea25ff91892f5bc95675b0776925b9709dd8a68bb'
 page.add_script_tag(path=str(asset))
 out=page.evaluate("async()=>{const r=await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return Object.fromEntries(['passes','violations','incomplete','inapplicable'].map(k=>[k,r[k].map(x=>({id:x.id,impact:x.impact,nodes:x.nodes.length,targets:x.nodes.map(n=>n.target)}))]))}")
 return {'screen':screen,**out}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--out',type=Path,required=True);a=ap.parse_args();a.out.mkdir(parents=True,exist_ok=True)
 s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=s.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{s.server_port}'
 errors=[];blocked=[];evidence={'status':'incomplete-or-failed'}
 try:
  with sync_playwright() as pw:
   op={'headless':True,'args':['--no-sandbox']}
   if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
   b=pw.chromium.launch(**op);ctx=b.new_context(viewport={'width':1366,'height':930},accept_downloads=True,service_workers='block',locale='ru-RU');p=ctx.new_page()
   p.on('pageerror',lambda _:errors.append('pageerror'))
   def guard(r):
    if r.request.url.startswith((origin+'/','data:','blob:')):r.continue_()
    else:blocked.append('external');r.abort()
   ctx.route('**/*',guard);p.goto(origin+'/');p.wait_for_function('window.Studio&&window.Quarter800&&window.Concept85')
   q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
   p.locator('[data-act=go-concept796]').click();p.locator('[data-c796-root]').wait_for()
   btn=lambda k:p.locator(f'[data-c796-action="{k}"]')
   inp=lambda k:p.locator(f'[data-q800-input="{k}"]')
   btn('quarter').click();btn('demo').click();p.locator('[data-c796-variant="0"]').wait_for()
   core=p.evaluate('JSON.stringify(state)')
   inp('floorsLow').fill('5');inp('floorsHigh').fill('5');inp('searchModes').select_option('compare');btn('build').click()
   p.locator('[data-c796-variant="2"]').wait_for(timeout=90000)
   btn('c85-build').click();comp=p.locator('[data-c87-comparison]');comp.wait_for()
   def export():
    with p.expect_download() as e:btn('c85-export').click()
    return json.loads(Path(e.value.path()).read_text())
   def assert_snapshot(z):
    assert z['demo'] and z['preliminary'] and len(z['scenarios'])==3
    assert z['comparison']['base']==z['selected']
    for scenario in z['scenarios']:
     assert scenario['quantities']['sales'] is None and scenario['cost']['fullCost'] is None
     assert all(r['value'] is None for r in scenario['engineering'] if r['id'].startswith('rso:'))
     assert scenario['geometry']['status'] in ['unknown','checked','conflict']
     assert scenario['goals']['deficit']>=0 and scenario['goals']['unknown']>=0
    for row in z['comparison']['rows']:
     values=row['values'];base=values[z['selected']]['value']
     for v in values:
      if v['value'] is None or base is None:assert v['delta'] is None
      else:assert abs(v['delta']-(v['value']-base))<1e-6
   z=export();assert_snapshot(z)
   # 0.89 revision 2 manager view keeps comparison collapsed by default.
   assert comp.is_visible() and comp.get_attribute('open') is None
   comp.locator('summary').click()
   assert comp.get_attribute('open') is not None
   assert comp.locator('[data-c87-row=sales]').count()==3
   assert comp.locator('[data-c87-row=sales] [data-c87-delta]').count()==0
   p.locator('[data-c796-variant="1"]').click();z2=export();assert_snapshot(z2)
   assert z2['selected']==1 and z2['scenarios']==z['scenarios']
   # Selecting another variant may remount the compact disclosure.
   assert comp.is_visible()
   if comp.get_attribute('open') is None:comp.locator('summary').click()
   assert comp.get_attribute('open') is not None
   assert 'выбранного варианта №2' in comp.inner_text()
   assert comp.locator('[data-c87-delta]').count()>0
   assert comp.locator('[data-c87-delta]').evaluate_all("els=>els.every(e=>getComputedStyle(e).display==='block')"), 'delta must be a separate line'
   for width in [1366,1024,390]:
    p.set_viewport_size({'width':width,'height':930});p.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
    assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),width
    comp.screenshot(path=str(a.out/f'comparison-{width}.png'),animations='disabled')
    legend=p.locator('.c796layers');evidence.setdefault('legend',[]).append({'width':width,'styles':legend.locator('label').evaluate_all("els=>els.map(e=>({label:e.textContent,wordBreak:getComputedStyle(e).wordBreak,overflowWrap:getComputedStyle(e).overflowWrap}))")})
    legend.screenshot(path=str(a.out/f'legend-{width}.png'),animations='disabled')
   evidence['axe']=[audit_axe(p,'comparison')];p.set_viewport_size({'width':1366,'height':930})
   with p.expect_download() as e:btn('share').click()
   geometry=json.loads(Path(e.value.path()).read_text());assert geometry['demo'] and 'Предварительный' in geometry['status']
   assert all(x['floorRange']==[5,5] for x in geometry['scenes'])
   assert len({x['quarterType'] for x in geometry['scenes']})>=2
   evidence['typologies']=sorted({x['quarterType'] for x in geometry['scenes']})
   # Change view to engineer and recalculate detached demonstration, not production input.
   assert p.evaluate('JSON.stringify(state)')==core
   p.locator('[data-act=pro]').click();p.locator('[data-c796-root]').wait_for()
   if btn('quarter').get_attribute('aria-pressed')!='true':btn('quarter').click()
   btn('demo').click();p.locator('[data-c796-variant="0"]').wait_for(timeout=60000)
   core2=p.evaluate('JSON.stringify(state)')
   btn('solar').click();dialog=p.locator('.solar82-dialog');dialog.wait_for()
   dialog.locator('[data-solar-date]').fill('2026-03-20');dialog.locator('[data-solar-run]').click()
   slider=dialog.locator('[data-solar-snapshot]');slider.wait_for(timeout=120000)
   shadow=dialog.locator('[data-solar-shadow]')
   cards=dialog.locator('.solar82-cards').inner_text()
   def move(minutes):
    slider.evaluate('(e,x)=>{e.value=x;e.dispatchEvent(new Event("input",{bubbles:true}))}',minutes)
    return shadow.inner_text(),shadow.locator('svg').inner_html()
   night,_=move(0);assert 'под горизонтом' in night
   morning,am=move(540);afternoon,pm=move(900);assert am!=pm and 'над горизонтом' in morning and 'над горизонтом' in afternoon
   noon,_=move(720);assert 'над горизонтом' in noon
   assert dialog.locator('.solar82-cards').inner_text()==cards
   assert 'не' in dialog.inner_text().lower() and ('норматив' in dialog.inner_text().lower() or 'санитар' in dialog.inner_text().lower())
   for width in [1366,1024,390]:
    p.set_viewport_size({'width':width,'height':930});p.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
    assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),width
    assert dialog.evaluate('e=>e.scrollWidth<=e.clientWidth+3'),width
    shadow.screenshot(path=str(a.out/f'solar-{width}.png'),animations='disabled')
   evidence['axe'].append(audit_axe(p,'solar'));dialog.locator('[data-solar-date]').fill('2026-03-21');assert not slider.count()
   dialog.locator('[data-solar-close]').click()
   assert p.evaluate('JSON.stringify(state)')==core2
   assert not errors and not blocked
   evidence.update({'variants':len(z['scenarios']),'comparison_rows':len(z['comparison']['rows']),'unknown_sales_cost_rso_preserved':True,'source_unchanged':True,'delta_on_separate_line':True,'solar_shadow_distinct':True,'night_light_false':True,'daily_values_unchanged':True,'page_errors':len(errors),'external_requests':len(blocked)})
   evidence['status']='functional-pass';b.close();print('PASS 0.87 browser: fixed-floor geometry options, selected comparison/deltas, unknown costs/sales/RSO, solar interactive time, stale invalidation, no source changes or network')
 finally:
  (a.out/'release87-report.json').write_text(json.dumps(evidence,ensure_ascii=False,indent=2));s.shutdown();s.server_close()
if __name__=='__main__':main()
