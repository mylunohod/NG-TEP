"""Independent 0.78.1 acceptance path: short/full UI, actual import, source/status
distinction, one real calculation kernel, purposeful navigation, no hidden writes.
Synthetic project fixtures only. No external API or paid calls.
"""
import base64
import functools
import http.server
import json
import os
import threading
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
            b=pw.chromium.launch(**op)
            p=b.new_page(viewport={'width':1366,'height':930})
            errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('dialog',lambda d:d.accept())
            p.goto(f'http://127.0.0.1:{srv.server_port}/')
            p.wait_for_function('window.Studio && window.Focus77 && window.Focus77Engine')
            p.evaluate("Studio.setWorkView('legacy')")
            assert p.evaluate('NGRelease.version')=='0.79.5'
            host=lambda:p.locator('#focus77Root')
            short=lambda:host().locator('#focus77Short')
            snap=lambda:p.evaluate('JSON.stringify(state)')
            active=lambda:p.evaluate('document.body.classList.contains("pro27")')
            def view_short():
                host().wait_for()
                if host().locator('[data-focus77-mode=short]').get_attribute('aria-pressed')!='true':
                    host().locator('[data-focus77-mode=short]').click()
                short().wait_for(state='visible')
                assert not short().locator('[role=alert]').count()
                assert short().locator('.f77steps > button').count()==3
                assert short().locator('#focus77Issues > li').count()<=3
                assert set(short().locator('[data-focus77-status]').evaluate_all('els=>els.map(x=>x.dataset.focus77Status)')) <= {'red','yellow','green'}
            def step(k):
                short().locator('.f77steps [data-focus77-step='+k+']').click()
                assert short().locator('.f77steps [data-focus77-step='+k+']').get_attribute('aria-current')=='step'
            def metric(k):
                # Newly added stable audit id; accept presentation-specific
                # metric hook as a compatibility alias only (not text guesses).
                return short().locator('.f77metric[data-focus77-id="'+k+'"],.f77metric[data-focus77-metric="'+k+'"]').first
            def number_text(node):
                return ''.join(node.inner_text().split()).replace(',','.')
            def no_mutation(before):
                assert snap()==before,'UI presentation mutated the project'
            def new_wizard():
                if not p.locator('#form27').is_visible():
                    p.locator('#ng27 button[data-act=new]').first.click()
                p.locator('#form27').wait_for()
            def upload(records,name='synthetic.json'):
                new_wizard()
                if name.endswith('.xlsx'):
                    raw=p.evaluate("""records=>{const data=NGExcel.write({'Полные данные':NGSnapshot.rows(records)});return data.arrayBuffer().then(a=>{const u=new Uint8Array(a);let s='';for(let i=0;i<u.length;i+=16000)s+=String.fromCharCode(...u.subarray(i,i+16000));return btoa(s)})}""",records)
                    payload=base64.b64decode(raw);mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                else:
                    payload=p.evaluate('r=>JSON.stringify(NGSnapshot.pack(r))',records).encode();mime='application/json'
                p.locator('#import27').first.set_input_files({'name':name,'mimeType':mime,'buffer':payload})
                target=records[0]['snapshot']['opt']['name']
                p.wait_for_function('n=>state.opt.name===n',arg=target)
                host().wait_for()
            # Exact manager path: opt-in short, start a new plot; only area
            # and default region needed. Empty area visibly requests data;
            # filling does not change calculation until actual submit.
            assert not active()
            p.evaluate("Studio.go('home')")
            view_short();initial=snap()
            new_wizard()
            assert p.locator('#focus77Field-area [data-focus77-status=red]').count()==1
            p.locator('#area27').fill('12000')
            assert p.locator('#focus77Field-area [data-focus77-status=yellow]').count()==1
            p.locator('#name27').fill('Учебный ЖК — очень длинное название для проверки без потери данных')
            # Avoid forcing unnecessary manual optional fields.
            assert not p.locator('#s27cad').is_visible()
            assert not p.locator('#s27zone').is_visible()
            no_mutation(initial)
            p.locator('#form27 button[type=submit]').click()
            view_short()
            assert not active()
            assert host().locator('#focus77Intent').input_value()=='quick'
            before=snap()
            step('plot');assert '12000' in number_text(short())
            no_mutation(before)
            # Ready scenario selected via real button, not direct state mutation.
            step('tep')
            choices=short().locator('button[data-act=q55case2]:enabled')
            assert choices.count()==1,'Intensive scenario unavailable'
            core_before=p.evaluate('JSON.stringify([state.shared,state.houses])')
            choices.click()
            assert p.evaluate('Quick55.assess(state).index')==2
            assert p.evaluate('JSON.stringify([state.shared,state.houses])')==core_before
            assert metric('apartments').is_visible()
            assert metric('gfa').is_visible()
            assert metric('kz').is_visible()
            assert metric('kpd').is_visible()
            for k in ('need:parking','need:green','need:kids','need:sport','need:school','need:doo'):
                assert metric(k).is_visible(),k
            expected=p.evaluate('Quick55.assess(state).selected.q')
            assert str(expected) in number_text(metric('apartments'))
            # Screenshot regression: the chosen value «Интенсивный» must
            # never wrap as «Интенсивн / ый». Detect actual line fragments
            # using per-character browser Range geometry (not font guessing).
            for w,h in [(1920,1080),(1476,942),(1366,930),(1024,800),(768,925),(390,844),(320,740)]:
                p.set_viewport_size({'width':w,'height':h})
                p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
                measured=p.evaluate('''()=>{
                  const root=document.querySelector('#focus77Short'), walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),out=[];
                  const word='Интенсивный';let n;
                  while((n=walker.nextNode())){
                    const i=n.textContent.indexOf(word),e=n.parentElement;if(i<0||!e?.getClientRects().length||getComputedStyle(e).visibility==='hidden')continue;
                    const rects=[];for(let j=i;j<i+word.length;j++){let range=document.createRange();range.setStart(n,j);range.setEnd(n,j+1);let r=range.getBoundingClientRect();if(r.width>0&&r.height>0)rects.push({top:r.top,left:r.left,right:r.right})}
                    if(rects.length===word.length)out.push({label:e.textContent.trim().slice(0,90),spread:Math.max(...rects.map(r=>r.top))-Math.min(...rects.map(r=>r.top)),left:Math.min(...rects.map(r=>r.left)),right:Math.max(...rects.map(r=>r.right))})
                  }
                  return out
                }''')
                assert measured,('selected scenario wording disappeared',w)
                for r in measured:
                    assert r['spread']<=1,('word split inside selected scenario',w,r)
                    assert 0<=r['left']<=r['right']<=w+3,('selected scenario clipped or overflowing',w,r)
                assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
            before=snap()
            step('net')
            # All eight directions visibly present even when some have no
            # derived value. Missing never claims a confirmed zero.
            main_metrics=short().locator('.f77group .f77metric')
            assert main_metrics.count()==8,main_metrics.all_text_contents()
            titles=' '.join(main_metrics.all_text_contents()).lower()
            for term in ('электро','водоснаб','сток','тепло','ливнев','пожар','газ','связ'):
                assert term in titles,term
            assert short().locator('.f77group [data-focus77-status=green]').count()==0
            no_mutation(before)
            # PDF button uses actual report handler. Observe generated report
            # without opening modal printing in the CI host.
            p.evaluate('''()=>{
              window.__prints78=0;window.__trace78={clicks:[],models:0,html:0,paper:0,exceptions:[]};
              window.print=()=>{window.__prints78++};
              document.addEventListener('click',e=>{const el=e.target.closest('button[data-act]');if(el)window.__trace78.clicks.push({action:el.dataset.act,target:e.target.tagName})},true);
              function trace(obj,key,tag){
                const prior=obj[key];
                obj[key]=function(...args){
                  window.__trace78[tag]++;
                  try{return prior.apply(this,args)}catch(e){window.__trace78.exceptions.push(tag+': '+e.message);throw e}
                };
              }
              trace(Decision35,'models','models');trace(Passport64,'html','html');trace(Studio,'paper','paper');
            }''')
            button=short().locator('button[data-act=passport64]:visible')
            assert button.count()==1
            button.click()
            report=p.evaluate('''()=>{
              const el=document.querySelector('#printReport'),trace=window.__trace78;
              return {prints:window.__prints78,trace,owner:el?.dataset.printOwner,
               sheets:[...el?.querySelectorAll('.p64sheet h1')||[]].map(n=>n.textContent),
               text:el?.textContent?.slice(0,600)||''}
            }''')
            if report['prints']!=1:
                # Diagnose the actual click chain without generating a fallback
                # report or incrementing the print counter. The test still fails.
                report['directReadOnlyHtmlDiagnostic']=p.evaluate('''()=>{
                  try{const x=Passport64.html(state,Decision35.models(state).current);return {length:x.length,starts:x.slice(0,180)}}
                  catch(e){return {error:e.message,stack:e.stack}}
                }''')
            assert report['prints']==1,{'report':report,'pageErrors':errors}
            assert report['trace']['paper']==1 and report['trace']['html']==1,report
            assert report['owner']=='studio',report
            assert report['sheets']==['Паспорт земельного участка','Инженерные сети и риски'],report
            assert '12000м²' in ''.join(report['text'].split()),report
            assert 'Интенсивный' in report['text'],report
            no_mutation(before)
            # Full view contains same scenario, no duplicate project and no
            # hidden input overwritten by a presentation transition.
            host().locator('[data-focus77-mode=full]').click()
            assert p.locator('#d35').is_visible() and p.locator('#focus77Short').count()==0
            no_mutation(before);view_short()
            # Confirmed intent cannot magically change unknowns into green,
            # and remaining required actions are separately reachable.
            short().locator('#focus77Intent').select_option('confirmed');step('plot')
            assert short().locator('[data-focus77-status=red]').count()>0
            expected_remaining=p.evaluate("""()=>{const r=Focus77Engine.assess(state,{intent:'confirmed',stage:'plot'}).current;return r.items.filter(x=>x.status!=='green'&&!r.issues.some(i=>i.id===x.id)).map(x=>x.id)}""")
            if expected_remaining:
                remaining=short().locator('#focus77Remaining');assert remaining.count()==1
                remaining.locator('summary').click()
                assert remaining.inner_text().strip()
                actual_remaining=set(remaining.locator('[data-focus77-id]').evaluate_all('els=>els.map(x=>x.dataset.focus77Id)'))
                assert set(expected_remaining)<=actual_remaining,(expected_remaining,actual_remaining)
            no_mutation(before)
            # The primary missing-document action must reach the actual
            # document module, not merely switch a heading/role.
            primary=short().locator('.f77next[data-act=go-gipland]')
            assert primary.count()==1
            primary.click()
            assert active() and p.locator('[data-module=gipland]').is_visible()
            no_mutation(before)
            p.evaluate("Studio.go('home')");view_short()
            # Explicit engineer request navigates to the actual section.
            step('tep')
            jump=short().locator('button[data-act=pro-go-calc]:visible').first
            assert jump.count()==1
            jump.click();assert active()
            assert p.locator('[data-module=calc]:visible').count()>0
            no_mutation(before)
            p.evaluate("Studio.go('home')");view_short();assert active()
            no_mutation(before)
            # Switch manager back, keep UI mode separate from engineering data.
            p.locator('#ng27 button[data-act=boss]').click();assert not active()
            p.evaluate("Studio.go('home')");view_short();no_mutation(before)
            # Actual JSON import: synthetic verified-format baseline, one new
            # project with real-like known facts, no personal case data.
            record=p.evaluate("""()=>{const r=JSON.parse(JSON.stringify(window.Pilot36.records[0]));r.snapshot.opt.name='Учебная ведомость ТЭП 0.78.1';r.snapshot.stage27='B';r.snapshot.shared.land=8000;r.snapshot.houses[0].area=8640;r.snapshot.houses[0].apartments=144;r.snapshot.houses[0].gfa=12000;r.snapshot.houses[0].footprint=1600;r.snapshot.houses[0].population=300;r.snapshot.houses[0].floors=9;r.snapshot.houses[0].commercial=0;r.snapshot.shared.green=2400;return r}""")
            upload([record])
            view_short()
            # Previous project used confirmed: real replacement must reset
            # goal to actual/project and stage to the new project's start.
            assert short().locator('#focus77Intent').input_value()=='project'
            assert short().locator('.f77steps [aria-current=step]').get_attribute('data-focus77-step')=='plot'
            step('tep')
            assert metric('apartments').is_visible() and '144' in number_text(metric('apartments'))
            assert '8640' in number_text(metric('area'))
            assert '20' in number_text(metric('kz'))
            assert '1.5' in number_text(metric('kpd'))
            assert metric('commercial').is_visible() and '0' in number_text(metric('commercial'))
            assert metric('commercial').locator('[data-focus77-status=green]').count()==0
            assert short().locator('button[data-act^=q55case]').count()==0
            before=snap()
            # Source-aware view and responsive layout, including long labels.
            for w,h in [(1920,1080),(1476,942),(1366,930),(1024,800),(768,925),(390,844),(320,740)]:
                p.set_viewport_size({'width':w,'height':h})
                for k in ('plot','tep','net'):
                    step(k)
                    assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),(w,k)
                    assert short().locator('#focus77Issues > li').count()<=3
                    no_mutation(before)
            # Malformed import must leave current project untouched.
            new_wizard()
            p.locator('#import27').first.set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{"schema":"bad","records":[]}'})
            p.wait_for_function("document.querySelector('#msg27')?.textContent.length>0")
            no_mutation(before)
            # Real Excel import through the established full-snapshot workbook.
            record['snapshot']['opt']['name']='Учебный Excel проект 0.78.1'
            record['snapshot']['houses'][0]['apartments']=151
            upload([record],'synthetic.xlsx')
            view_short();step('tep')
            assert '151' in number_text(metric('apartments'))
            assert short().locator('#focus77Intent').input_value()=='project'
            # Direct architect mode without optional GFA/footprint/etc:
            # collapse must not make those fields mandatory or fabricate zero.
            p.set_viewport_size({'width':1366,'height':930})
            new_wizard()
            p.locator('button[data-act=step1]').click()
            p.locator('#area27').fill('7014')
            p.locator('#h27apartments').fill('100')
            p.locator('#h27area').fill('6000')
            assert p.locator('#focus77Field-housing').is_visible()
            assert p.locator('#focus77Field-housing [data-focus77-status=yellow]').count()==1
            assert not p.locator('#h27gfa').is_visible()
            p.locator('#form27 button[type=submit]').click()
            view_short();step('tep')
            assert '100' in number_text(metric('apartments'))
            assert '6000' in number_text(metric('area'))
            assert p.evaluate("state.houses[0].gfa==null||state.houses[0].gfa===''"),'hidden GFA fabricated a value'
            # Broad follow-up on every visible route at the screenshot
            # resolution and responsive boundaries. Calculations aren't
            # changed by this sweep; deliberate inner scrolling is allowed,
            # but page-level overflow is never considered a pass.
            sweep=[]
            manager_routes=['home','plot','eng','reports','ready53','history50','registry','portfolio','wizard']
            engineer_routes=p.evaluate("Object.values(Role69.engineeringRoutes).flat()")
            engineer_routes=list(dict.fromkeys(['home',*engineer_routes]))
            for role,routes in [('boss',manager_routes),('pro',engineer_routes)]:
                p.locator('#ng27 button[data-act='+role+']').first.click()
                for w,h in [(1920,1080),(1476,942),(1366,930),(1024,800),(390,844),(320,740)]:
                    p.set_viewport_size({'width':w,'height':h})
                    for route in routes:
                        p.evaluate('k=>Studio.go(k)',route)
                        p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
                        measurement=p.evaluate('''()=>{
                          const page=document.getElementById('page27'),main=document.querySelector('body>main');
                          const x=page.getBoundingClientRect().width>0?page:main;
                          const r=x.getBoundingClientRect();return [document.documentElement.clientWidth,document.documentElement.scrollWidth,r.left,r.right,r.width]
                        }''')
                        viewport,scroll,left,right,width=measurement
                        if scroll>viewport+3 or left< -3 or right>viewport+3 or width<=0:
                            sweep.append((role,w,route,measurement))
            assert not sweep,sweep
            assert not errors,errors
            b.close();print('PASS focus78 independent: minimum inputs, all essential TEP and 8 networks, scenario continuity, full/short/role, confirmed remaining actions, report entry, JSON and Excel import, malformed data, 390–1920 CSS px, immutable presentation')
    finally:
        srv.shutdown();srv.server_close()

if __name__=='__main__':main()
