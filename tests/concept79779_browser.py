"""Regression through current project backup import, concept UI and conditional GPZU route; synthetic only."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng797'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        op={'headless':True,'args':['--no-sandbox']}
        if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
        b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1366,'height':930},accept_downloads=True);errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('dialog',lambda d:d.accept() if d.type=='confirm' else d.dismiss())
        p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((f'http://127.0.0.1:{server.server_port}/','data:','blob:')) else r.abort())
        p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Studio && window.Concept796 && window.Concept796UI && window.GpzuGeo797')
        q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
        p.locator('[data-act="go-concept796"]').click();p.locator('[data-c796-root]').wait_for()
        def btn(k):return p.locator(f'[data-c796-action="{k}"]')
        def link(k):return p.locator(f'[data-c796-link="{k}"]')
        canvas=p.locator('[data-c796-canvas]')
        assert 'Границы и ограничения участка' in canvas.inner_text()
        assert 'ГПЗУ, Кз и КПЗ' in canvas.inner_text()
        assert 'Размеры и интервалы эскиза' in canvas.inner_text()
        btn('build').click();p.wait_for_function("document.querySelector('[data-c796-action=build]')?.disabled===false")
        assert p.locator('[data-c796-variant]').count()==0
        assert 'карта' in canvas.inner_text().lower() or 'контур' in canvas.inner_text().lower()
        # Real backup import entry, with synthetic *historical* GPZU metadata; no user data.
        payload=p.evaluate(r"""()=>{
          const cad='69:99:9999999:987',x=JSON.parse(JSON.stringify(state)),kz='1 9 0,38 3,42\n2 10 0,30 3,00\n3 11 0,25 2,75\n4 12 0,23 2,76\n5 13 0,23 2,99\n6 14 0,23 3,22\n7 15 0,23 3,45\n8 16 0,15 2,40\n9 17 0,15 2,55';
          x.opt.name='Синтетический контроль 797';x.opt.scope='shared';x.opt.contour='lot';x.opt.balance24='balance';x.opt.stage='pd';x.shared.land=12000;x.gip.land.cad=cad;x.planning.site.cad=cad;x.gip.normative.quick={passportMode:'concept',passportCase:'1'};
          const gp={name:'Учебный ГПЗУ.txt',kind:'gpzu',pages:[{page:1,text:'Градостроительный план земельного участка\nГородской округ город Тверь\n(муниципальный район или городской округ)\nКадастровый номер земельного участка: '+cad+'\nПлощадь земельного участка: 12 000 м²\nДата выдачи 01.01.2026'},{page:2,text:'Земельный участок расположен в территориальной зоне многоэтажной жилой застройки до 17 этажей (Ж5). Установлен градостроительный регламент.\n№ Коэффициент застройки Коэффициент плотности застройки\nЭтажность\nп/п земельного участка (Кз) земельного участка (Кпз)\n'+kz+'\nПри строительстве многоквартирных домов с переменной этажностью.'}]};
          const a=Intake781.autoGpzu(x,[gp]).state,rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],ps=[[rect(100000,500000,120,100)]],pl=[[rect(100010,500010,100,80)]];
          const map={cad,region:'tver',origin:null,source:'Учебная карта альфа',polys:ps,zones:[{kind:'pzz',mode:'check',name:'Учебная зона бета',polys:pl}],coverageIncomplete:true,opt:{...Map30.defaults},gpzu797:{kind:'gpzu-coordinate-preview',declaredArea:12000,coordinateArea:12000,doc:a.gip.land.gpzu,parcelPage:1,placementPage:2,placementPolys:pl,axis:'Y/X',historical:true,stamp:''}};
          const m=map.gpzu797;m.stamp=JSON.stringify([map.cad,map.region,map.polys,m.declaredArea,m.placementPolys,m.doc,m.parcelPage,m.placementPage]);GpzuGeo797.inspectMap(map);a.maps30=[map];
          return JSON.stringify(NGSnapshot.pack([{variant:'Синтетика',snapshot:a}]))
        }""")
        p.evaluate("Studio.go('reports')")
        p.locator('#import27').set_input_files({'name':'project797.json','mimeType':'application/json','buffer':payload.encode()})
        p.wait_for_function("state.opt.name==='Синтетический контроль 797'")
        p.locator('[data-act="go-concept796"]').click();p.locator('[data-c796-root]').wait_for()
        original=p.evaluate('JSON.stringify(state)')
        assert p.locator('[data-c796-input=floors]').input_value()=='10'
        assert p.locator('[data-c796-preview]').count()==1
        assert p.locator('[data-c796-svg]').count()==0
        assert 'справочно, без зданий' in canvas.inner_text()
        assert p.locator('[data-c796-link=buildGpzu]').count()==1
        btn('goals').click();assert p.locator('[data-c796-input=floors]').input_value()=='10'
        link('accept').click();assert p.locator('[data-c796-input=confirmed]').is_checked()
        assert 'Готово к условному построению.' in canvas.inner_text()
        link('buildGpzu').click()
        p.locator('[data-c796-variant="0"]').wait_for(timeout=30000)
        assert p.locator('[data-c796-svg]').count()==1
        assert p.locator('[data-c796-conditional]').is_visible()
        assert 'актуальность и ограничения не сверены' in p.locator('[data-c796-conditional]').inner_text()
        assert p.locator('svg .c796buildingLabel').count()>0
        # The actual buildGpzu route must expose geometric target deficits,
        # percentage ranking and independent Model estimates, not merely an image.
        compare=p.locator('[data-c796-compare]')
        compare.evaluate('(e)=>e.parentElement.open=true')
        content=compare.inner_text()
        assert 'Баланс целей' in content and 'Средняя доля выполненных целей' in content
        assert 'Дефицит · Машино-место' in content
        assert 'Не покрыто наземной расстановкой' in content
        if p.locator('[data-c796-variant]').count()>1:
            p.locator('[data-c796-variant="1"]').click()
            assert p.locator('[data-c796-variant="1"]').get_attribute('aria-pressed')=='true'
            assert 'Вариант 2 (выбран)' in compare.inner_text()
            p.locator('[data-c796-variant="0"]').click()
        btn('iso').click();assert p.locator('svg .c796buildingLabel').count()>0
        assert p.evaluate('JSON.stringify(state)')==original
        # Same imported parcel through the conditional scene and report sheets.
        btn('presentation').click()
        assert '0.89' in p.locator('.p820-eyebrow').inner_text()
        p.locator('[data-p820-action=close]').click()
        assert p.evaluate("""()=>{
            const a=Site82.assess(state),sheets=Object.values(Studio.sheets()).flat()
            const contains=(section,row)=>sheets.some(r=>Array.isArray(r)&&r[0]===section&&JSON.stringify(r.slice(1))===JSON.stringify(row))
            return a.nets.length===8 && a.nets.every(r=>contains('Инженерные нагрузки участка',r))
                && a.rows.some(r=>r[0]==='Бюджет') && a.rows.every(r=>contains('Предварительный паспорт участка',r))
        }""")
        assert p.evaluate('JSON.stringify(state)')==original
        with p.expect_download() as e:btn('share').click()
        data=Path(e.value.path()).read_text()
        assert 'Учебная карта альфа' not in data and 'Учебная зона бета' not in data
        assert 'budget:housing' not in data and '69:99:9999999:987' not in data
        assert json.loads(data)['conditional'] is True
        with p.expect_download() as e:btn('json').click()
        data=Path(e.value.path()).read_text();assert 'Учебная карта альфа' in data
        with p.expect_download() as e:btn('svg').click()
        data=Path(e.value.path()).read_text();assert 'Учебная карта альфа' not in data and 'ГПЗУ' in data
        for w in [320,390,768,1366,1920]:
            p.set_viewport_size({'width':w,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
            if w in [390,1366]:p.locator('[data-c796-root]').screenshot(path=str(OUT/f'concept797-conditional-{w}.png'),animations='disabled')
        p.set_viewport_size({'width':390,'height':930});btn('goals').click();assert p.locator('[data-c796-preview]').count()==1
        assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3')
        canvas.screenshot(path=str(OUT/'concept797-pending.png'),animations='disabled')
        assert not errors,errors
        b.close();print('PASS 0.83 concept: exact floors, independent visible blockers, historical GPZU preview and conditional build, explicit proof, share/internal download, no mutation, five viewport widths')
finally:
    server.shutdown();server.server_close()
