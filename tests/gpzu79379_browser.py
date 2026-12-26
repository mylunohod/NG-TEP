"""GPZU readable document automatic intake and two coefficient references.
Only synthetic data; no real user documents or external calls.
Artificial cadastral code with a fictional district; normative rows are the bundled public PZZ test table."""
import functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng793'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        op={'headless':True,'args':['--no-sandbox']}
        if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
        b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1366,'height':930});errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((f'http://127.0.0.1:{server.server_port}/','data:','blob:')) else r.abort())
        p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Studio && window.Intake781 && window.Work79')
        assert p.evaluate('NGRelease.version')=='0.87'
        cad=p.evaluate('Map30.demo().cad') # built-in fictional parcel, not cadastral data from a customer
        q=p.locator('#work79QuickForm');q.locator('[name=cad]').fill(cad);q.locator('[name=region]').select_option('tver');q.locator('[data-work79-documents]').click()
        p.evaluate("Studio.setWorkView('main'); Studio.go('home')")
        if p.locator('#work792IntakeWrap').get_attribute('open') is None:p.locator('#work792IntakeWrap>summary').click()
        doc=f'Градостроительный план земельного участка\nГородской округ город Тверь\n(муниципальный район или городской округ)\nКадастровый номер земельного участка: {cad}\nПлощадь земельного участка: 14 000 м²\nДата выдачи 01.01.2026\fЗемельный участок расположен в территориальной зоне многоэтажной жилой застройки до 17 этажей (Ж5). Установлен градостроительный регламент.\n№ Коэффициент застройки Коэффициент плотности застройки\nЭтажность\nп/п земельного участка (Кз) земельного участка (Кпз)\n1 9 0,38 3,42\n2 10 0,30 3,00\n3 11 0,25 2,75\f4 12 0,23 2,76\n5 13 0,23 2,99\n6 14 0,23 3,22\n7 15 0,23 3,45\n8 16 0,15 2,40\n9 17 0,15 2,55\nПри строительстве многоквартирных домов с переменной этажностью.'
        p.locator('#i781Files').set_input_files({'name':'ГПЗУ контроль.txt','mimeType':'text/plain','buffer':doc.encode()})
        p.wait_for_function('state.shared.land===14000 && state.gip?.land?.provenance?.floorTable?.autoRead===true')
        # Document input opens the engineering workspace. Follow the same
        # visible role/navigation path as a real manager after import.
        if p.evaluate('Studio.isEngineer()'):p.locator('[data-act="boss"]').click()
        p.evaluate("Studio.setWorkView('main'); Studio.go('home')")
        p.locator('#work79').wait_for(state='visible')
        model=p.evaluate("Work79Engine.assess(state,{mode:'manager'}).metrics.filter(x=>['floors','limit:kz','limit:kpd'].includes(x.id))")
        print('GPZU793 browser model after import',model,flush=True)
        assert any(r['id']=='limit:kpd' and r['value']==3 for r in model),model

        p.wait_for_function("document.querySelector('[data-work79-metric=\"limit:kpd\"] [data-work79-value]')?.innerText.includes('3,00')")
        def read(id):return p.locator(f'[data-work79-metric="{id}"] [data-work79-value]').inner_text()
        assert '30' in read('limit:kz') and '3,00' in read('limit:kpd')
        assert 'м²/м²' not in read('kpd') and 'м²/м²' not in read('limit:kpd')
        assert 'площадь ЗУ' in p.locator('[data-work79-metric="kpd"] .w793hint').get_attribute('title')
        assert 'Нормативный' not in read('kpd')
        p.locator('[data-act="q55case2"]').first.click();p.wait_for_function("document.querySelector('[data-work79-metric=\"limit:kpd\"] [data-work79-value]')?.innerText.includes('3,22')")
        assert '23' in read('limit:kz')
        p.reload();p.wait_for_function('window.Studio && state.gip?.land?.provenance?.floorTable?.autoRead===true')
        if p.evaluate('Studio.isEngineer()'):p.locator('[data-act="boss"]').click()
        p.evaluate("Studio.setWorkView('main'); Studio.go('home')")
        for width in [320,390,768,1024,1366,1920]:
            p.set_viewport_size({'width':width,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),width
            for key in ['kz','kpd','limit:kz','limit:kpd','area','residentialGross','gfa','commercial']:
                loc=p.locator(f'[data-work79-metric="{key}"]');box=loc.bounding_box();assert box and box['x']>=-3 and box['x']+box['width']<=width+3,(key,width,box)
            if width in [390,1366]:p.locator('.w79tep').screenshot(path=str(OUT/f'gpzu793-{width}.png'),animations='disabled')
        # Older snapshots and factual TEP with a single exact floor row.
        assert p.locator('[data-work79-metric="sales"]').count()==0
        p.set_viewport_size({'width':1366,'height':930})
        p.evaluate("""()=>{Object.assign(state.houses[0],{area:10000,sales:9800,gfa:18000,commercial:1000,residentialGross:16000,footprint:1300,apartments:200,floors:14});state.gip.normative.quick.passportMode='tep';state.stage27='B';delete state.planning.site.cad;delete state.planning.site.floorTable;storeCurrent()}""")
        p.reload();p.wait_for_function('window.Studio && state.houses[0].residentialGross===16000')
        if p.evaluate('Studio.isEngineer()'):p.locator('[data-act="boss"]').click()
        p.evaluate("Studio.setWorkView('main'); Studio.go('home')")
        p.wait_for_function("document.querySelector('[data-work79-metric=\"limit:kpd\"] [data-work79-value]')?.innerText.includes('3,22')")
        assert '23' in read('limit:kz')
        for key,num in [('area',10000),('sales',9800),('gfa',18000),('residentialGross',16000),('commercial',1000)]:
            shown=read(key).strip();assert shown.endswith('м²'),(key,shown)
            assert int(''.join(shown[:-2].split()))==num,(key,shown)
        assert not errors,errors
        b.close();print('PASS GPZU upload → exact coefficient rows on manager dashboard; scenario switch, persistence, six widths')
finally:
    server.shutdown();server.server_close()
