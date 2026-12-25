"""Synthetic readable PDF through the same manager flow, JSON backup and re-open.
No private data is published; the PDF is generated in-memory at runtime.
"""
import functools, http.server, os, threading, json
from pathlib import Path
import fitz
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
AREA=120*100 # toy rectangle in local coordinates; no real land parcel

def make_pdf(cad):
    fp='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; ft=fitz.Font(fontfile=fp)
    doc=fitz.open()
    def page():
        p=doc.new_page(width=800,height=1000);p.insert_font(fontname='Test',fontfile=fp);return p
    def line(p,y,s,x=40):p.insert_text((x,y),s,fontname='Test',fontsize=12)
    def cells(p,y,s):
        for x,t in zip([60,155,350,630],s):line(p,y,t,x-ft.text_length(t,fontsize=12)/2)
    p=page()
    for i,t in enumerate(['Градостроительный план земельного участка','Городской округ город Тверь','(муниципальный район или городской округ)','Описание границ земельного участка:','Перечень координат характерных точек','X Y','1 0,00 0,00','2 0,00 120,00','3 100,00 120,00','4 100,00 0,00','1 0,00 0,00','Кадастровый номер земельного участка (при наличии) '+cad,'Площадь земельного участка 12 000 кв. м','Информация о границах зоны планируемого размещения объекта капитального','строительства в соответствии с утвержденным проектом планировки территории (при','наличии)']):line(p,60+i*20,t)
    p=page()
    for i,t in enumerate(['Обозначение Перечень координат характерных точек','X Y','11 10,00 10,00','12 10,00 110,00','13 90,00 110,00','14 90,00 10,00','Реквизиты проекта планировки территории','Дата выдачи 01.01.2022']):line(p,60+i*20,t)
    p=page()
    for i,t in enumerate(['Земельный участок расположен в территориальной зоне','многоэтажной жилой застройки до 17 этажей (Ж5).','Установлен градостроительный регламент.']):line(p,60+i*20,t)
    cells(p,160,['№','Этажность','Коэффициент застройки (Кз)','Коэффициент плотности застройки (Кпз)'])
    for i,t in enumerate(['1 9 0,38 3,42','2 10 0,30 3,00','3 11 0,25 2,75']):cells(p,180+i*20,t.split())
    p=page()
    for i,t in enumerate(['4 12 0,23 2,76','5 13 0,23 2,99','6 14 0,23 3,22','7 15 0,23 3,45','8 16 0,15 2,40','9 17 0,15 2,55']):cells(p,60+i*20,t.split())
    line(p,200,'При строительстве многоквартирных домов с переменной этажностью.')
    data=doc.tobytes();doc.close();return data

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        opts={'headless':True,'args':['--no-sandbox']}
        if os.environ.get('CHROME_EXECUTABLE'):opts['executable_path']=os.environ['CHROME_EXECUTABLE']
        browser=pw.chromium.launch(**opts);p=browser.new_page(viewport={'width':1366,'height':930});errors=[];dialogs=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:(dialogs.append(d.message),d.accept()))
        p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((f'http://127.0.0.1:{srv.server_port}/','data:','blob:')) else r.abort())
        p.goto(f'http://127.0.0.1:{srv.server_port}/');p.wait_for_function('window.Studio && window.Intake781 && window.Work79')
        CAD=p.evaluate('Map30.demo().cad') # known fictional demo identifier
        q=p.locator('#work79QuickForm');q.locator('[name=cad]').fill(CAD);q.locator('[name=area]').fill(str(AREA));q.locator('[name=region]').select_option('tver');q.locator('[type=submit]').click()
        p.wait_for_function(f'state.shared.land==={AREA}')
        def home():
            if p.evaluate('Studio.isEngineer()'):p.locator('[data-act="boss"]').click()
            p.evaluate("Studio.setWorkView('main'); Studio.go('home')")
        home();p.locator('[data-work79-norm-notice]').wait_for(state='visible')
        assert 'Зона не задана' in p.locator('[data-work79-metric="limit:kz"]').inner_text()
        p.locator('[data-work797-norm-open]').click();assert p.locator('#work792IntakeWrap').get_attribute('open') is not None
        assert p.locator('#i781Files').is_visible()
        # Same manually entered cadastral number, a readable PDF with column anchors,
        # and a historical date corroborated by the bundled Tver PZZ table.
        p.locator('#i781Files').set_input_files({'name':'Документ 1.pdf','mimeType':'application/pdf','buffer':make_pdf(CAD)})
        p.wait_for_function('state.gip?.land?.provenance?.floorTable?.autoRead===true && state.maps30?.[0]?.gpzu797?.placementPage===2',timeout=120000)
        home();p.locator('[data-work79-norm-source]').wait_for(state='visible')
        assert 'ГПЗУ применён предварительно' in p.locator('[data-work79-norm-source]').inner_text()
        def val(key):return p.locator(f'[data-work79-metric="{key}"] [data-work79-value]').inner_text()
        assert '30' in val('limit:kz') and '3,00' in val('limit:kpd')
        p.locator('[data-act="q55case2"]').first.click();p.wait_for_function("document.querySelector('[data-work79-metric=\"limit:kpd\"] [data-work79-value]')?.innerText.includes('3,22')")
        p.evaluate("Studio.go('reports')")
        p.locator('#report68-save').select_option('backup')
        with p.expect_download() as downloading:p.locator('[data-group="save"]').click()
        saved=downloading.value.path();j=json.loads(saved.read_text())['records'][0]['snapshot']
        assert j['gip']['land']['zone']=='Ж5' and j['planning']['site']['zone']=='Ж5'
        assert j['gip']['land']['provenance']['floorTable']['parcel']==CAD and len(j['gip']['land']['provenance']['floorTable']['sources'])==2
        assert j['gip']['land']['provenance']['cad']['parcel']==CAD and j['sources75']['docs']
        assert j['maps30'][0]['gpzu797']['declaredArea']==AREA and j['maps30'][0]['coverageIncomplete'] is True
        assert not j.get('review34',{}).get('useGeometry',False)
        # Re-open backup through the visible file input, reload browser, and
        # confirm selected scenario and sources survive both persistence routes.
        p.locator('#import27').set_input_files({'name':'Резервная копия.json','mimeType':'application/json','buffer':saved.read_bytes()})
        p.wait_for_function('state.gip?.land?.provenance?.floorTable?.autoRead===true')
        assert not any('геометрию 0.24' in d for d in dialogs),dialogs
        p.reload();p.wait_for_function('window.Studio && state.gip?.land?.provenance?.floorTable?.autoRead===true');home()
        assert '23' in val('limit:kz') and '3,22' in val('limit:kpd')
        assert not errors,errors
        browser.close();print('PASS manager quick entry, explicit missing-zone reason, actual PDF.js upload, source-bound normative rows, backup and reload')
finally:
    srv.shutdown();srv.server_close()
