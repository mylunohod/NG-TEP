"""Actual UI entry; confirm detached preliminary passport, comparison and local exports."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ngconcept89-efficiency'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        op={'headless':True,'args':['--no-sandbox']}
        if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
        b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1366,'height':930},accept_downloads=True);errs=[]
        p.on('pageerror',lambda e:errs.append(str(e)))
        p.on('dialog',lambda d:(print('DIALOG',d.message,flush=True),d.accept()))
        p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((f'http://127.0.0.1:{server.server_port}/','data:','blob:')) else r.abort())
        p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Studio&&window.Concept85&&window.Quarter800&&window.Concept796UI')
        q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
        payload=p.evaluate("""()=>{const x=JSON.parse(JSON.stringify(state)),cad='69:99:9999999:999999999987',rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
          x.opt.name='Синтетика 89';x.opt.scope='shared';x.opt.contour='lot';x.shared.land=12000;x.gip.land.cad=cad;x.gip.land.land=12000;x.planning.site={cad};x.gip.normative.quick={passportMode:'concept',passportCase:'1'};
          x.houses=[{...x.houses[0],name:'Дом 1',method:'direct',footprint:600,gfa:3300,area:2400,apartments:45,green:180,sales:2450}];
          x.intake792={records:['footprint','gfa','area','apartments','green','sales'].map(field=>({cad,region:x.opt.region,scope:x.opt.scope,field,house:0,houseName:'Дом 1',source:'Synthetic PZU',where:'Sheet 1',raw:'Filed '+field,value:x.houses[0][field],kind:'pzu',at:'2026-01-01T00:00:00Z'}))};
          const map={cad,source:'Synthetic map',origin:null,region:'tver',polys:[[rect(0,0,120,100)]],zones:[],opt:{...Map30.defaults,setback:3,kz:25,limit:10},coverageIncomplete:false};
          x.maps30=[map];x.review34={sources:[],layers:'reviewed',useGeometry:true,layerProof:'Synthetic independent review',geometryStamp:Review34.mapStamp(map)};
          x.review34.geometryContext=Review34.context(x);
          for(const [key,value] of [['kz','25'],['kpd','1.5'],['floors','7'],['vri','yes']])x.review34.sources.push({key,value,doc:'Synthetic source',edition:'Synthetic',clause:'Synthetic clause',scope:'Synthetic context',decision:'applies',context:Review34.context(x)});
          const rate={buildBasis:'realizable',realizableRate:80000,realizableSource:'Synthetic common rate',coverage:{land:false}};x.economy75={cases:[rate,rate,rate],basis:Economy75.model(x).b,reviewedAt:'2026-01-01T00:00:00Z'};if(Economy75.model(x).sensitivityAccepted)throw Error('Implicit sensitivity not permitted');x.economy75.sensitivityKey=Economy75.quantities(x)[0].sensitivityKey;
          return JSON.stringify(NGSnapshot.pack([{variant:'Synthetic',snapshot:x}]));
        }""")
        p.evaluate("Studio.go('reports')")
        p.locator('#import27').set_input_files({'name':'project89.json','mimeType':'application/json','buffer':payload.encode()})
        p.wait_for_function("state.opt.name==='Синтетика 89'")
        p.locator('[data-act=go-concept796]').click();p.locator('[data-c796-root]').wait_for()
        def btn(k):return p.locator(f'[data-c796-action="{k}"]')
        btn('quarter').click()
        p.locator('[data-q800-advanced]').evaluate('(e)=>e.open=true')
        controls=p.locator('[data-q800-controls]')
        controls.locator('[data-q800-input=quarterType]').select_option('sections')
        controls.locator('[data-q800-input=networkMode]').select_option('expanded')
        controls.locator('[data-q800-input=searchModes]').select_option('adaptive')
        for k,v in [('floorsLow','4'),('floorsHigh','6'),('adaptCountMin','2'),('adaptWidth','12'),('adaptDepth','22')]:
            controls.locator(f'[data-q800-input={k}]').fill(v)
        for k,v in [('count','3'),('width','10'),('depth','20'),('gap','5'),('roadWidth','6'),('roadLength','50'),('pathWidth','2'),('parking','10'),('mgn','0'),('bayWidth','2.5'),('bayDepth','5'),('mgnWidth','3.6'),('mgnDepth','6'),('aisle','6'),('endClear','1'),('green','180'),('kids','80'),('sport','50'),('other','0'),('eff','75'),('avg','50'),('people','2.1'),('commercial','0'),('step','5')]:
            el=p.locator(f'[data-c796-input={k}]')
            el.evaluate('(e)=>{if(e.closest("details"))e.closest("details").open=true}')
            el.fill(v)
        p.locator('[data-c796-input=proof]').fill('Synthetic ranges reviewed')
        p.locator('[data-c796-input=confirmed]').check()
        before=p.evaluate('JSON.stringify(state)')
        btn('build').click()
        p.locator('[data-c796-variant="0"]').wait_for(timeout=40000)
        btn('c85-build').click();panel=p.locator('.c85panel');panel.wait_for()
        recon=panel.locator('details').filter(has_text='Сверка с исходными ПЗУ / ТЭП')
        recon.locator(':scope > summary').click()
        assert 'ПЗУ принято' in recon.inner_text()
        assert recon.locator('[data-c89-row=sales]').inner_text().endswith('—')
        assert recon.locator('[data-c89-row] td small').evaluate_all("els=>els.every(e=>getComputedStyle(e).display==='block')")
        with p.expect_download() as e:btn('c85-export').click()
        z=json.loads(Path(e.value.path()).read_text())
        e=z['executive89']
        assert e['financialLeader'] is None and e['baseline'] is None
        assert e['eligible'] and e['housingLeader'] and e['costSensitivityLeader'],e
        assert 'Прибыль пока не сравнить: нет подтверждённой реализуемой площади и полного бюджета.' in panel.locator('[data-c89-executive]').inner_text()
        summary=panel.locator('[data-c89-executive]').inner_text()
        assert summary.count('Прибыль пока не сравнить')==1 and 'Больше площадь квартир' in summary and 'Меньше условные затраты' in summary and 'По общей ставке, не полная смета' in summary
        assert 'Финансовый лидер' not in summary
        assert e['housingLeader']['value']==max(z['scenarios'][i]['quantities']['housing'] for i in e['eligible'])
        assert e['costSensitivityLeader']['value']==min(z['scenarios'][i]['cost']['housingEstimate'] for i in e['eligible'])
        for s in z['scenarios']:
            rows={t['id']:t for t in s['reconciliation89']['rows']}
            assert rows['gfa']['reference']==3300
            assert rows['gfa']['delta']==rows['gfa']['actual']-3300
            assert rows['sales']['reference']==2450 and rows['sales']['actual'] is None
            assert s['cost']['fullCost'] is None
        with p.expect_download() as e:btn('c85-print').click()
        assert 'Разница чувствительности' in Path(e.value.path()).read_text()
        assert p.evaluate('JSON.stringify(state)')==before
        for w in [390,768,1366]:
            p.set_viewport_size({'width':w,'height':930})
            assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
            if w in [390,1366]:panel.locator('[data-c89-executive]').screenshot(path=str(OUT/f'concept89-efficiency-{w}.png'))
        assert not errs,errs
        b.close();print('PASS concept89 efficiency browser: synthetic accepted PZU/rate, adaptive placement, cost sensitivity/area leaders, no financial winner, JSON and print, responsive and immutable')
finally:
    server.shutdown();server.server_close()
