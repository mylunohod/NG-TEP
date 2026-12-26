"""Synthetic B06/B07 browser regression; no network or private input."""
import functools,http.server,os,threading,datetime
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME_EXECUTABLE'),headless=True,args=['--no-sandbox','--disable-webgl'])
    p=b.new_page(viewport={'width':1476,'height':942})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{srv.server_port}/') or r.request.url.startswith('data:') else r.abort())
    p.clock.set_fixed_time(datetime.datetime(2026,12,26,12,tzinfo=datetime.timezone.utc))
    p.goto(f'http://127.0.0.1:{srv.server_port}/')
    p.wait_for_function('window.RSOEngine && window.Studio')
    p.evaluate("""() => {
      const cad='69:40:0000000:987',p=RSOEngine.empty();
      Object.assign(state,{opt:{...state.opt,region:'tver',stage:'pd',scope:'shared',contour:'lot',name:'QA 12000',popMode:'project'},houses:[{name:'Тест',method:'direct',apartments:100,area:6000,gfa:9000,footprint:900,commercial:0,sales:5500,population:240,floors:10}],shared:{land:12000},gip:{land:{cad,land:12000}},planning:{site:{cad,land:12000}},audit:{}});
      p.cad=cad;
      for(const [k,d,v] of [['power',{p:240,pFire:30,pf:.9,u:400},240],['tel',{telPer:1,telOther:10,telReserve:10},121]])p.systems[k]={mode:'manual',...d,org:'Тестовая сеть',point:'Узел 1',basis:'Контрольный пример',requested34:v+2,basis34:'Учебный резерв',check34:'Тест ГИП',tu:v+5,tuRef:'ТУ № 123',tuOrg66:'Тестовая сеть',tuPoint66:'Узел 1',tuIssued66:'01.01.2026',tuUntil66:'01.01.2027',tuUnit66:RSOEngine.units34[k],tuRegime66:RSOEngine.tuRegimes66[k],tuStatus66:'active'};
      state.rso32={profiles:[p],active:0};
      Studio.go('gipeng');
      for(const k of ['power','tel'])p.systems[k].stamp34=RSOEngine.assess(state,p,EngineeringUI.passportResult()).systems[k].checkStamp;
    }""")
    p.locator('[data-rso-tab=tel]').click()
    p.locator('[data-rso-section=request]').click()
    row=lambda k:p.evaluate("k=>Net54.assess(state,state.rso32.profiles[0],EngineeringUI.passportResult()).rows.find(r=>r.key===k)",k)
    before=row('tel');assert before['delta']==5,before
    field=lambda name:p.locator('#rso32 [data-id='+name+']').first
    req=field('requested34')
    for v in ['122.5','2,5']:
        req.fill(v);req.press('Tab');p.wait_for_timeout(100)
        assert req.get_attribute('aria-invalid')=='true',req.input_value()
        assert p.evaluate('state.rso32.profiles[0].systems.tel.requested34')==123
        assert row('tel')['delta'] is None
        print('PASS invalid count draft',v)
    p.locator('[data-rso-act=review]').click()
    assert 'Исправьте количество' in p.locator('#r34rsoMsg').inner_text()
    req.fill('123');req.press('Tab')
    p.locator('[data-rso-act=review]').click()
    assert row('tel')['delta']==5,row('tel')
    print('PASS corrected count permits new review')
    p.locator('[data-rso-tab=power]').click()
    p.locator('[data-rso-section=request]').click()
    ref=field('tuRef');ref.fill('ТУ № 123 отменены');ref.press('Tab')
    assert field('tuStatus66').input_value()=='unknown'
    field('tuStatus66').select_option('active')
    p.locator('[data-rso-act=review]').click()
    assert row('power')['delta'] is None and row('power')['limit'] is None,row('power')
    assert 'недействующий' in p.locator('#r34rsoMsg').inner_text()
    print('PASS cancelled text overrides active selector; review refused')
    ref.fill('ТУ № 123');ref.press('Tab')
    assert field('tuStatus66').input_value()=='unknown'
    field('tuStatus66').select_option('active')
    p.locator('[data-rso-act=review]').click()
    assert row('power')['delta']==5,row('power')
    print('PASS verified current document restores comparison')
    assert not errors,errors
    b.close()
finally:srv.shutdown()
