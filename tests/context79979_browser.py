"""Interactive actual Canvas perspective, mocked network only, no project-state mutations."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng799'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        op={'headless':True,'args':['--no-sandbox']}
        if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
        b=pw.chromium.launch(**op)
        p=b.new_page(viewport={'width':1366,'height':930});errors=[];calls=[];offline=False
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.add_init_script('window.__osmTestNow=Date.now();Date.now=()=>window.__osmTestNow;')
        def route(r):
            if r.request.url.startswith((f'http://127.0.0.1:{server.server_port}/','data:','blob:')):return r.continue_()
            if r.request.url.endswith('/api/interpreter'):
                if r.request.method=='OPTIONS':return r.fulfill(status=204,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'})
                calls.append(r.request.post_data)
                if offline:return r.fulfill(status=503,headers={'Access-Control-Allow-Origin':'*'},body='offline')
                ring=[{'lat':40,'lon':-20},{'lat':40,'lon':-19.9998},{'lat':40.0002,'lon':-19.9998},{'lat':40.0002,'lon':-20},{'lat':40,'lon':-20}]
                return r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},content_type='application/json',body=json.dumps({'elements':[{'id':1,'type':'way','tags':{'building':'yes'},'geometry':ring}]}))
            return r.abort()
        p.route('**/*',route);p.goto(f'http://127.0.0.1:{server.server_port}/')
        p.wait_for_function('window.Studio && window.Concept796 && window.OSM799 && window.Context799UI')
        q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
        p.locator('[data-act="go-concept796"]').click();p.locator('[data-c796-root]').wait_for()
        def btn(k):return p.locator(f'[data-c796-action="{k}"]')
        def ctx(k):return p.locator(f'[data-ctx-{k}]')
        def mode(k):return p.locator(f'[data-ctx-mode="{k}"]')
        def canvas():return p.locator('.ctx799viewport canvas')
        def pixels():return canvas().evaluate('c=>c.toDataURL()')
        def inp(k):return p.locator(f'[data-ctx-input="{k}"]')
        core=p.evaluate('JSON.stringify(state)')
        btn('demo').click();p.locator('[data-c796-variant="2"]').wait_for()
        metrics=p.locator('[data-c796-metrics]').inner_text()
        btn('context3d').click();canvas().wait_for();assert 'Учебное синтетическое' in ctx('caption').inner_text()
        assert not ctx('auto').is_visible();assert len(calls)==0
        canvas().scroll_into_view_if_needed();old=pixels()
        p.locator('[data-ctx-camera="right"]').click();assert pixels()!=old
        old=pixels();p.locator('[data-ctx-camera="up"]').click();assert pixels()!=old
        old=pixels();p.locator('[data-ctx-camera="plus"]').click();assert pixels()!=old
        btn('expand').click();assert btn('expand').get_attribute('aria-expanded')=='true';canvas().press('Escape');assert btn('expand').get_attribute('aria-expanded')=='false'
        for w in [320,390,768,1366]:
            p.set_viewport_size({'width':w,'height':930})
            p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
            assert canvas().bounding_box()['width']>0
            if w in [390,1366]:p.locator('.ctx799').screenshot(path=str(OUT/f'context799-{w}.png'),animations='disabled')
        mode('osm').click();assert len(calls)==0
        ctx('load').click();assert 'Не загружено' in ctx('status').inner_text() and len(calls)==0
        inp('lat').fill('40');inp('lon').fill('-20');ctx('load').click();assert len(calls)==0
        inp('confirm').check();ctx('load').click();p.wait_for_function("document.querySelector('[data-ctx-status]').textContent.includes('Здания: 1')")
        assert len(calls)==1 and '69:' not in calls[0]
        assert 'без наложения проекта' in ctx('caption').inner_text()
        assert not mode('aligned').is_visible()
        mode('project').click();assert 'Учебное синтетическое' in ctx('caption').inner_text()
        assert p.locator('[data-c796-metrics]').inner_text()==metrics
        assert p.evaluate('JSON.stringify(state)')==core
        btn('top').click();assert not canvas().count();assert p.locator('[data-c796-svg]').count()==1
        btn('iso').click();assert p.locator('svg .f798opening').count()>0
        p.set_viewport_size({'width':1366,'height':930})
        p.locator('[data-act="pro"]').click();p.locator('[data-c796-root]').wait_for();btn('demo').click();p.locator('[data-c796-variant="2"]').wait_for();btn('context3d').click()
        assert canvas().is_visible();mode('project').click()
        # Separate real registered explicit alignment check with synthetic verified WGS84 fixture.
        p.evaluate("""()=>{const map={cad:'69:99:9999999:999999999987',source:'Синтетический контроль WGS84',origin:[-20,40],region:'tver',polys:[[Layout75.rect(0,0,120,100)]],zones:[{name:'Контрольный запрет',kind:'zouit',mode:'foot',polys:[[Layout75.rect(0,0,15,100)]]}],opt:{...Map30.defaults,setback:3,kz:25,limit:10},coverageIncomplete:false};const x={opt:{name:'Учебный проект',region:'tver',scope:'shared',contour:'lot',stage:'pd'},shared:{land:12000},houses:[{name:'Дом 1',method:'direct'}],gip:{land:{cad:map.cad,land:12000}},maps30:[structuredClone(map)],review34:{sources:[],layers:'reviewed',useGeometry:true,layerProof:'Синтетический контроль',geometryStamp:Review34.mapStamp(map)}};x.maps30[0]=Zone57.decide(x.maps30[0],0,{status:'ban',scope:'building',confirmed:true,doc:'Учебный документ',date:'2025-01-01',clause:'Раздел условный',note:'Учебный запрет'},{context:Zone57.projectContext(x)});x.review34.geometryStamp=Review34.mapStamp(x.maps30[0]);x.review34.geometryContext=Review34.context(x);for(const [key,value] of [['kz','25'],['kpd','1.5'],['floors','7'],['vri','yes']])x.review34.sources.push({key,value,doc:'Учебный документ',edition:'Дата условна',clause:'Раздел условный',scope:'Учебная применимость',decision:'applies',context:Review34.context(x)});const plan=Concept796.build(x,Concept796.demoInput);window.__contextSynthetic={proj:x,plan};}""")
        assert p.evaluate("!!OSM799.forPlan(__contextSynthetic.plan,__contextSynthetic.proj,{confirmed:true,radiusM:500})")
        # No online request in registered route until explicit action. Use deterministic mock in a mounted fixture.
        p.evaluate("""()=>{const h=document.createElement('div');h.id='context-fixture';document.body.appendChild(h);Context799UI.mount(h,Concept796.scene(__contextSynthetic.plan,0),null,{plan:__contextSynthetic.plan,projectState:__contextSynthetic.proj});}""")
        fixture=p.locator('#context-fixture');fixture.locator('.ctx799sources summary').click()
        assert fixture.locator('[data-ctx-auto]').is_visible() and len(calls)==1
        fixture.locator('[data-ctx-auto]').click();fixture.get_by_text('Повторный запрос возможен',exact=False).wait_for();assert len(calls)==1
        # The shared client enforces the request interval across mounts; different registered frame.
        p.evaluate('window.__osmTestNow+=16000');fixture.locator('[data-ctx-auto]').click()
        fixture.locator('[data-ctx-mode=aligned][aria-pressed=true]').wait_for()
        assert 'Проект + справочные объекты OSM' in fixture.locator('[data-ctx-caption]').inner_text()
        assert len(calls)==2
        # Registered quarter uses the same authentic base plan and actual mixed-height geometry.
        p.evaluate("""()=>{const {proj}=__contextSynthetic;const plan=Quarter800.build(proj,Quarter800.demoInput);
          const h=document.createElement('div');h.id='context-quarter-fixture';document.body.appendChild(h);
          window.__q800ContextHandle=Context799UI.mount(h,Quarter800.scene(plan,0),null,{plan:plan.basePlan,projectState:proj});
          window.__q800ContextPlan=plan;}""")
        quarter_fixture=p.locator('#context-quarter-fixture');quarter_fixture.locator('.ctx799sources summary').click()
        assert quarter_fixture.locator('[data-ctx-auto]').is_visible() and len(calls)==2
        quarter_fixture.locator('[data-ctx-auto]').click()
        quarter_fixture.locator('[data-ctx-mode=aligned][aria-pressed=true]').wait_for()
        assert 'Проект + справочные объекты OSM' in quarter_fixture.locator('[data-ctx-caption]').inner_text()
        assert len(calls)==2, 'same confirmed frame should use the existing session cache'
        assert p.evaluate("Quarter800.scene(__q800ContextPlan).objects.filter(x=>x.kind==='building').map(x=>x.floors)") == [4,6,4]
        assert p.evaluate("(()=>{const w=__q800ContextHandle.getPresentationWorld();return !!w&&w.building.length===1&&w.building.every(b=>!b.project)&&w.parcel.length===0&&w.other.length===0})()")
        assert len(calls)==2,'presentation receives only existing verified context, no new requests'

        # Public deployment must not create/use a network client, even if a hidden action is invoked.
        p.evaluate("()=>{const m=document.createElement('meta');m.name='ng-public-demo';m.content='true';document.head.append(m);}")
        btn('top').click();btn('context3d').click();assert 'реальный фон OSM недоступен' in ctx('status').first.inner_text()
        assert p.evaluate('__q800ContextHandle.getPresentationWorld()===null')
        assert not p.locator('.ctx799').first.locator('[data-ctx-mode=osm]').is_visible()
        p.locator('.ctx799').first.locator('[data-ctx-load]').evaluate('b=>b.click()');assert len(calls)==2
        assert not errors,errors
        # A fresh working-app page uses a mocked 503 and retains the project preview.
        offline=True;p2=b.new_page(viewport={'width':1366,'height':930});p2.route('**/*',route);p2.goto(f'http://127.0.0.1:{server.server_port}/');p2.wait_for_function('window.Studio && window.Context799UI')
        q=p2.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click();p2.locator('[data-act="go-concept796"]').click();p2.locator('[data-c796-action=demo]').click();p2.locator('[data-c796-variant="2"]').wait_for();p2.locator('[data-c796-action=context3d]').click();p2.locator('[data-ctx-mode=osm]').click()
        p2.locator('[data-ctx-input=lat]').fill('40');p2.locator('[data-ctx-input=lon]').fill('-20');p2.locator('[data-ctx-input=confirm]').check();p2.locator('[data-ctx-load]').click()
        p2.wait_for_function("document.querySelector('[data-ctx-status]').textContent.includes('Проектная схема сохранена')")
        p2.locator('[data-ctx-mode=project]').click();assert 'Учебное синтетическое' in p2.locator('[data-ctx-caption]').inner_text()
        assert len(calls)==3
        b.close();print('PASS 3D perspective + camera, manager/engineer, verified alignment, no automatic network, explicit mock OSM, unregistered separation, public-demo block, offline fallback, unchanged project, four widths')
finally:
    server.shutdown();server.server_close()
