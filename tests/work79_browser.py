"""Independent 0.79 dashboard acceptance, through visible application actions.

Only synthetic fixtures; no live cadastral/RSO service or private records.
Time is measured in automated browser on synthetic input, NOT user testing.
"""
import functools
import http.server
import json
import math
import os
import re
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]/'dist'
NETS=['power','water','sewer','heat','rain','fire','gas','tel']
ESSENTIAL=['apartments','area','population','floors','kz','kpd','need:parking','need:green','need:kids','need:sport','need:school','need:doo']
WIDTHS=[(1476,942),(1366,930),(1024,800),(390,844)]

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass


def close(x,y):
    if x is None or y is None:
        assert x is None and y is None,(x,y)
    else:
        assert math.isclose(x,y,rel_tol=1e-10,abs_tol=1e-8),(x,y)


def rendered(text, expected, label):
    """Check the visible number itself; missing and explicit zero differ."""
    text=text.strip()
    if expected is None:
        assert text in ('—','–','н/д','Нет данных','Не проверено','Не определено') or text.startswith('Нет данных'),(label,text,expected)
        return
    m=re.match(r"^([+-]?[\d\s\u00a0\u202f]+(?:[.,]\d+)?)",text)
    assert m,(label,text,expected)
    numeric=float(''.join(m.group(1).split()).replace(',','.'))
    assert abs(numeric-expected)<=0.011,(label,text,expected,numeric)


def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            op={'headless':True,'args':['--no-sandbox']}
            if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
            b=pw.chromium.launch(**op)
            p=b.new_page(viewport={'width':1476,'height':942})
            errors=[];requests=[];dialogs=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('request',lambda r:requests.append(r.url))
            def answer(d):
                dialogs.append(d.message)
                d.accept()
            p.on('dialog',answer)
            p.goto(f'http://127.0.0.1:{srv.server_port}/')
            p.wait_for_function('window.Studio && window.Work79 && window.Work79Engine')
            assert p.evaluate('NGRelease.version')=='0.81.1'
            root=lambda:p.locator('#work79')
            snap=lambda:p.evaluate('JSON.stringify(state)')
            active=lambda:p.evaluate('document.body.classList.contains("pro27")')
            def dashboard():
                root().wait_for(state='visible')
                assert not root().locator('[role=alert]').count(),root().inner_text()[:250]
            def model():
                return p.evaluate("Work79Engine.assess(state,{mode:Studio.isEngineer()?'engineer':'manager'})")
            def metric(k):
                return root().locator('[data-work79-metric="'+k+'"]').first
            def number(k,expected,require_visible=True):
                el=metric(k)
                assert el.count()==1,k
                if not el.is_visible():
                    if require_visible:
                        raise AssertionError('Required metric is not visible: '+k)
                    # Optional actual data may be in an explicit collapsed
                    # section. Open the actual summary, not a hidden DOM read.
                    enclosing=el.locator('xpath=ancestor::details[1]')
                    assert enclosing.count()==1,k
                    enclosing.locator('summary').first.click()
                rendered(el.locator('[data-work79-value]').inner_text(),expected,k)
            def network_values(w):
                rows=root().locator('#work79Network [data-work79-network]')
                assert rows.count()==8,rows.count()
                assert set(rows.evaluate_all('els=>els.map(x=>x.dataset.work79Network)'))==set(NETS)
                for n in w['networks']:
                    row=root().locator('[data-work79-network="'+n['id']+'"]')
                    assert row.is_visible(),n['id']
                    for attr,key in [('demand','demand'),('request','requested')]:
                        rendered(row.locator('[data-work79-'+attr+']').inner_text(),n[key],n['id']+' '+key)
                    assert row.locator('[data-work79-tu]').count()==0
                    receipt=row.locator('[data-work79-tu-receipt]')
                    assert receipt.get_attribute('data-work79-tu-receipt')==n['tuReceipt']
                    assert receipt.inner_text()=={'received':'ТУ получены','missing':'ТУ не получены','review':'ТУ: требуется сверка','na':'ТУ не требуются'}[n['tuReceipt']]
            def issues(w):
                shown=root().locator('#work79Issues > li')
                assert shown.count()<=3
                shown_ids=shown.evaluate_all('els=>els.map(x=>x.dataset.work79Issue)')
                assert shown_ids==[x['id'] for x in w['issues']],(shown_ids,w['issues'])
                if w['remainingIssues']:
                    remaining=root().locator('#work79Remaining')
                    assert remaining.count()==1
                    if not remaining.locator('ol').is_visible():remaining.locator('summary').click()
                    actual=remaining.locator('[data-work79-issue]').evaluate_all('els=>els.map(x=>x.dataset.work79Issue)')
                    assert actual==[x['id'] for x in w['remainingIssues']]
            def parity(w):
                # Compare the new read-only projection against original 0.78.1
                # Focus77 presentation and shared Quick55/Model calculations.
                baseline=p.evaluate("intent=>Focus77Engine.assess(state,{intent})",w['intent'])
                stage=next(s for s in baseline['stages'] if s['id']=='tep')
                old={x['id']:x for x in [*stage['items'],*stage['outputs'],*stage['optional']]}
                actual={x['id']:x for x in w['metrics']}
                for k,v in actual.items():
                    if k in old:assert v.get('value')==old[k].get('value'),(k,v,old[k])
                for k in ESSENTIAL:
                    assert k in actual,k
                    number(k,actual[k].get('value'))
                network_values(w);issues(w)
            def no_mutation(before):
                assert snap()==before,'Presentation changed input state'
            def map_unavailable():
                block=root().locator('#work79Map')
                assert block.get_attribute('data-work79-map')=='unavailable'
                assert block.locator('svg').count()==0,'Invented parcel geometry'
            def legacy():
                root().locator('[data-work79-legacy]').click()
                p.locator('#focus77Root').wait_for()
                assert not root().is_visible()
            def main_view():
                p.locator('[data-work79-main]:visible').first.click()
                dashboard()
            def upload(records,name):
                # Genuine legacy new-project and standard JSON importer.
                p.locator('#ng27 button[data-act=new]').first.click()
                p.locator('#form27').wait_for()
                data=p.evaluate('r=>JSON.stringify(NGSnapshot.pack(r))',records).encode()
                p.locator('#import27').first.set_input_files({'name':name,'mimeType':'application/json','buffer':data})
                p.wait_for_function('n=>state.opt.name===n',arg=records[0]['snapshot']['opt']['name'])
                p.locator('[data-work79-main]:visible').first.wait_for()
                main_view()
            def record(fixture):
                return {'variant':'Синтетический контроль','source':'Искусственные данные','snapshot':fixture}
            dashboard();assert not active()
            # New user, one blank project -> first conditional result.
            # Count deliberate active UI actions only; automatic validation,
            # rendering and waits are separate. No input by direct JS.
            initial=snap()
            form=root().locator('#work79QuickForm');assert form.is_visible()
            assert form.locator('[name=area]').input_value()==''
            assert form.locator('[name=cad]').input_value()==''
            assert form.locator('[name=region]').input_value()==''
            assert root().locator('.w792startSteps > li').count()==3
            form.locator('[name=area]').fill('12000');form.locator('button[type=submit]').click()
            assert not form.locator('[name=region]').evaluate('e=>e.checkValidity()')
            no_mutation(initial);form.locator('[name=area]').fill('')
            assert root().locator('#work79Map,#work79Network,.w79scenario').count()==0,'Blank dashboard must not invent preliminary results'
            started=time.monotonic();actions=0
            form.locator('[name=region]').select_option('tver');actions+=1
            form.locator('[name=area]').fill('12000');actions+=1
            no_mutation(initial)
            form.locator('button[type=submit]').click();actions+=1
            p.wait_for_function('Number(state.shared.land)===12000')
            root().locator('.w79scenario[data-work79-selected=true]').wait_for()
            elapsed=time.monotonic()-started
            assert elapsed<60,elapsed  # broad synthetic upper bound, not an SLA
            assert actions==3
            print(f'WORK79 synthetic time to first preliminary result: {actions} active interactions, {elapsed:.3f}s (no real user study)',flush=True)
            assert root().locator('#work79QuickForm').count()==0
            assert p.evaluate('state.opt.region')=='tver';assert model()['plot']['cad'] is None
            before=snap();map_unavailable();w=model();parity(w);no_mutation(before)
            assert root().locator('.w792economy').is_visible()
            assert 'Недостаточно данных' in root().locator('.w792economy').inner_text()
            assert root().locator('.w792economy [data-work79-metric]').count()==0
            assert not root().locator('#work792IntakeWrap').evaluate('e=>e.open')
            root().locator('[data-work792-intake-open]').click()
            assert root().locator('#work792IntakeWrap').evaluate('e=>e.open')
            assert root().locator('#work79Intake #i781Files').is_visible()
            root().locator('#work792IntakeWrap summary').first.click();no_mutation(before)
            # Same 12,000 m² with a Ж5 label in original project input.
            # Import the synthetic full snapshot through the legacy file
            # route, not through an untracked direct state write. This
            # reproduces the zone-specific screenshot scenario while the
            # first-result timing above remains a true minimum-input flow.
            zone_fixture=p.evaluate("""()=>{const t=JSON.parse(JSON.stringify(state));t.opt.name='Учебный Ж5 12 000 м²';t.opt.balance24='balance';t.planning??={};t.planning.site??={};t.planning.site.zone='Ж5';t.gip??={};t.gip.land??={};t.gip.land.zone='Ж5';return t}""")
            legacy();upload([record(zone_fixture)],'zone-j5.json')
            before=snap();assert model()['plot']['zone']=='Ж5'
            assert model()['plot']['area']==12000 and model()['plot']['cad'] is None
            map_unavailable();parity(model());no_mutation(before)
            # Original solver, all available scenario choices, exact same TEP
            # and known network values, estimates not confirmed TU.
            for index in (0,1,2):
                current=p.evaluate('Quick55.assess(state).index')
                if current!=index:
                    button=root().locator('.w79scenario button[data-act=q55case'+str(index)+']')
                    assert button.is_enabled()
                    core=p.evaluate('JSON.stringify([state.shared,state.houses,state.opt])')
                    button.click()
                    assert p.evaluate('JSON.stringify([state.shared,state.houses,state.opt])')==core
                assert p.evaluate('Quick55.assess(state).index')==index
                assert root().locator('.w79scenario').count()==3
                assert root().locator('[data-work79-selected=true]').count()==1
                q=p.evaluate('Quick55.assess(state).selected');w=model()
                assert w['scenarios'][index]['selected']
                expected={x['id']:x['value'] for x in w['metrics']}
                for k,key in [('apartments','q'),('area','area'),('population','forecastPop'),('floors','fl'),('kz','kz'),('kpd','kpd'),('need:parking','parking'),('need:green','greenArea'),('need:school','school'),('need:doo','doo')]:
                    close(expected[k],q[key])
                assert all(n['requested'] is None and n['tu'] is None for n in w['networks'])
                before=snap();parity(w);no_mutation(before)
            # Exact original problem-size screenshot; verify natural word
            # wrapping and no invented shapes at every target viewport.
            for width,height in WIDTHS:
                p.set_viewport_size({'width':width,'height':height})
                p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
                assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),width
                bounds=p.evaluate("""()=>{const r=document.querySelector('#work79').getBoundingClientRect();return [r.left,r.right,document.documentElement.clientWidth]}""")
                assert bounds[0]>=-3 and bounds[1]<=bounds[2]+3,bounds
                assert root().locator('[data-work79-selected=true]').is_visible()
                word=p.evaluate("""()=>{let e=document.querySelector('[data-work79-selected=true] b');if(!e)return null;let n=e.firstChild,v=n?.textContent||'',i=v.indexOf('Интенсивный');if(i<0)return null;let t=[];for(let j=i;j<i+'Интенсивный'.length;j++){let r=document.createRange();r.setStart(n,j);r.setEnd(n,j+1);t.push(r.getBoundingClientRect().top)}return Math.max(...t)-Math.min(...t)}""")
                assert word is not None and word<=1,(width,word)
                no_mutation(before)
                if os.environ.get('NG_VISUAL_OUT'):
                    visual=Path(os.environ['NG_VISUAL_OUT']);visual.mkdir(parents=True,exist_ok=True)
                    p.screenshot(path=str(visual/f'work79-intensive-{width}.png'),full_page=True)
            # Report via real user-facing button. Instrument final print call
            # but require the actual generated two sheets and correct scenario.
            p.evaluate('()=>{window.__prints79=0;window.__printStacks79=[];window.print=()=>{window.__prints79++;window.__printStacks79.push(new Error().stack)}}')
            root().locator('#work79Report').click()
            report=p.evaluate("""()=>{const el=document.querySelector('#printReport');return {prints:window.__prints79,stacks:window.__printStacks79,owner:el.dataset.printOwner,sheets:[...el.querySelectorAll('.p64sheet h1')].map(e=>e.textContent),text:el.textContent.slice(0,800)}}""")
            assert report['prints']==1 and report['owner']=='studio',{'report':report,'errors':errors}
            assert report['sheets']==['Паспорт земельного участка','Инженерные сети и риски'],report
            assert '12000м²' in ''.join(report['text'].split()) and 'Интенсивный' in report['text'],report
            no_mutation(before)
            # Both roles and round trip to old full/short UI.
            p.set_viewport_size({'width':1366,'height':930})
            p.locator('#ng27 button[data-act=pro]').click();dashboard();assert active()
            assert root().locator('#work79Sources').count()==1
            parity(model());no_mutation(before)
            legacy()
            p.locator('#focus77Root [data-focus77-mode=short]').click()
            assert p.locator('#focus77Short').is_visible()
            p.locator('#focus77Root [data-focus77-mode=full]').click()
            assert p.locator('#focus77Root [data-focus77-mode=full]').get_attribute('aria-pressed')=='true'
            no_mutation(before);main_view();no_mutation(before)
            p.locator('#ng27 button[data-act=boss]').click();dashboard();assert not active()
            no_mutation(before)
            # Genuine JSON import of a factual two-house Ж5 synthetic case,
            # with independent reference calculation and a verified-format
            # manual electrical result / requested / TU triplet.
            fixture=p.evaluate("""()=>{
             const cad='69:99:9999999:10',raw={opt:{name:'Обезличенная ведомость Ж5',region:'tver',stage:'pd',scope:'shared',contour:'lot',popMode:'project'},stage27:'B',
               shared:{land:8000,green:0,long:0,short:0},houses:[{name:'Дом 1',method:'direct',apartments:72,area:4320,commercial:0,population:150,gfa:6000,footprint:800,floors:9},
                {name:'Дом 2',method:'direct',apartments:72,area:4320,commercial:0,population:150,gfa:6000,footprint:800,floors:8}],gip:{land:{cad,land:8000,zone:'Ж5'}},planning:{site:{cad,land:8000,zone:'Ж5'}}};
             const s=AuditUI.normalize(raw),p=RSOEngine.empty();p.cad=cad;p.systems.power={mode:'manual',p:77,pFire:20,org:'Учебная сетевая организация',point:'ВРУ-1',basis:'Расчет ЭОМ',tu:150,tuRef:'ТУ №1',requested34:130,basis34:'По задаче',check34:'Иванов',tuIssued66:'2025-01-01',tuUntil66:'2030-01-01',tuOrg66:'Учебная сетевая организация',tuPoint66:'ВРУ-1',tuUnit66:RSOEngine.units34.power,tuRegime66:RSOEngine.tuRegimes66.power,pf:.9,u:400};
             s.rso32={profiles:[p],active:0};p.systems.power.stamp34=RSOEngine.assess(s,p).systems.power.checkStamp;NGSnapshot.validate(s);return s
            }""")
            legacy();upload([record(fixture)],'two-houses.json')
            before=snap();w=model();assert w['intent']=='project';assert not w['scenarios']
            assert w['plot']['zone']=='Ж5';assert w['plot']['cad']=='69:99:9999999:10'
            assert root().locator('#work79QuickForm').count()==0
            v=p.evaluate('Model.aggregate(state.houses,Model.options(state),state.shared,state.audit).v')
            for k,expected in [('apartments',144),('area',8640),('gfa',12000),('footprint',1600),('commercial',0),('kz',20),('kpd',1.5)]:
                if k in v:close(v[k],expected)
                number(k,expected,require_visible=k in ESSENTIAL)
            number('limit:kz',None);number('limit:kpd',None)
            pwr=next(n for n in w['networks'] if n['id']=='power')
            old=p.evaluate("Net54.assess(state,state.rso32.profiles[state.rso32.active]).rows.find(x=>x.key==='power')")
            close(pwr['demand'],old['calc']);close(pwr['requested'],old['request']);close(pwr['tu'],old['limit'])
            # Import can invalidate a review stamp after normalization. Never revive stale
            # demand/request or imply comparability. The unit test separately validates
            # the confirmed 77 / 130 / 150 triplet on an unchanged basis.
            if old['tone']=='record':assert [pwr['demand'],pwr['requested'],pwr['tu']]==[77,130,150],pwr
            else:assert not pwr['comparable'] and pwr['status']!='green',(pwr,old)
            assert all(n['tu'] is None for n in w['networks'] if n['id']!='power')
            parity(w);map_unavailable();no_mutation(before)
            # Invalid polygon import via actual JSON route must be rejected,
            # not turned into plausible renderable boundaries.
            bowtie=json.loads(json.dumps(fixture));bowtie['opt']['name']='Учебный самопересекающийся контур'
            bowtie['maps30']=[{'cad':'69:99:9999999:10','source':'Синтетический контроль','origin':None,'region':'tver',
                'polys':[[[[0,0],[100,100],[0,100],[100,0]]]],'zones':[],
                'opt':p.evaluate('Map30.defaults')}]
            legacy();p.locator('#ng27 button[data-act=new]').first.click()
            p.locator('#form27').wait_for()
            payload=json.dumps({'schema':'NG_SNAPSHOT_V2','version':2,'records':[record(bowtie)]},ensure_ascii=False).encode()
            p.locator('#import27').first.set_input_files({'name':'invalid-polygon.json','mimeType':'application/json','buffer':payload})
            p.wait_for_function("document.querySelector('#msg27')?.textContent.length>0")
            no_mutation(before)
            # Cancel the invalid import work area through current-project
            # navigation and return to the dashboard.
            p.locator('#ng27 button[data-act=go-home]').first.click()
            p.locator('[data-work79-main]:visible').first.wait_for();main_view()
            no_mutation(before);map_unavailable()
            # Imported contradictory plot is NOT an empty new project;
            # no fake contour, no hidden reset/replacement, no transferred TU.
            bad=json.loads(json.dumps(fixture));bad['opt']['name']='Учебный конфликт контуров';bad['planning']['site']['cad']='69:99:9999999:11';bad['planning']['site']['land']=8100
            legacy();upload([record(bad)],'conflict.json')
            before=snap();w=model()
            assert w['plot']['cad'] is None and w['plot']['status']=='red',w['plot']
            assert w['geometry']['available'] is False
            assert root().locator('#work79QuickForm').count()==0,'Derived missing area is not a blank project'
            map_unavailable();issues(w)
            assert snap()==before
            # Explicit new-project action only opens a draft: cancel restores
            # old project untouched. Invalid input cannot trigger replacement.
            p.locator('#ng27 button[data-act=new]').first.click();dashboard()
            form=root().locator('#work79QuickForm');assert form.is_visible();no_mutation(before)
            form.locator('[name=region]').select_option('tver');form.locator('[name=area]').fill('1000');form.locator('[name=cad]').fill('not-a-cadastral-number')
            form.locator('button[type=submit]').click()
            p.wait_for_function("document.querySelector('#work79QuickMessage')?.textContent.length>0")
            no_mutation(before)
            form.locator('[data-work79-cancel]').click();dashboard();no_mutation(before)
            # Alternative first step: deliberately create by documents with
            # no area, opens source-document route only. No paid cadastral API.
            p.locator('#ng27 button[data-act=new]').first.click();dashboard()
            form=root().locator('#work79QuickForm');assert form.locator('[name=area]').input_value()==''
            form.locator('[name=region]').select_option('tver');form.locator('[name=cad]').fill('69:99:9999999:12')
            no_mutation(before)
            form.locator('[data-work79-documents]').click()
            p.wait_for_function("state.gip?.land?.cad==='69:99:9999999:12'")
            assert p.locator('[data-module=gipland]').is_visible()
            assert p.evaluate("state.shared.land===''||state.shared.land==null")
            assert p.evaluate("state.houses.every(h=>!h.area&&!h.apartments)")
            assert not [u for u in requests if '/api/parcel' in u or 'zemelyabot.ru' in u],requests
            assert not errors,errors
            b.close();print('PASS work79: synthetic first result, three scenarios, all TEP/network pairs, role/legacy, report, two-house JSON, invalid contour, draft cancel/validation, document-first, four viewport widths')
    finally:
        srv.shutdown();srv.server_close()

if __name__=='__main__':main()

