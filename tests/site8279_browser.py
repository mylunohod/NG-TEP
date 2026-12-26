"""Synthetic end-to-end passport, persisted scenario and print output."""
import tempfile, fitz
from print_pdf_browser import render, inspect_pdf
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
        assert p.evaluate('NGRelease.version')=='0.86'
        cad='69:99:9999999:999999999996'
        doc=f'Градостроительный план земельного участка\nГородской округ город Тверь\n(муниципальный район или городской округ)\nКадастровый номер земельного участка: {cad}\nПлощадь земельного участка: 14 000 м²\nДата выдачи 01.01.2026\fЗемельный участок расположен в территориальной зоне многоэтажной жилой застройки до 17 этажей (Ж5). Установлен градостроительный регламент.\n№ Коэффициент застройки Коэффициент плотности застройки\nЭтажность\nп/п земельного участка (Кз) земельного участка (Кпз)\n1 9 0,38 3,42\n2 10 0,30 3,00\n3 11 0,25 2,75\f4 12 0,23 2,76\n5 13 0,23 2,99\n6 14 0,23 3,22\n7 15 0,23 3,45\n8 16 0,15 2,40\n9 17 0,15 2,55\nПри строительстве многоквартирных домов с переменной этажностью.'
        # A number alone opens a partial passport; no provider is contacted.
        probe=b.new_page()
        requests=[]
        probe.on('pageerror',lambda e:errors.append(str(e)))
        probe.on('request',lambda r:requests.append(r.url))
        probe.route('**/*',lambda r:r.continue_() if r.request.url.startswith((f'http://127.0.0.1:{server.server_port}/','data:','blob:')) else r.abort())
        probe.goto(f'http://127.0.0.1:{server.server_port}/')
        start=probe.locator('#work79QuickForm')
        start.locator('[name=cad]').fill(cad)
        start.locator('[name=region]').select_option('tver')
        start.locator('[data-work79-documents]').click()
        partial=probe.locator('[data-module=gipland] .site82')
        partial.wait_for(timeout=10000)
        assert cad in partial.inner_text() and 'Нет данных' in partial.inner_text(),partial.inner_text()
        assert not any('/api/parcel' in u for u in requests)
        probe.close()
        # A real text-layer PDF with separate table cells, generated entirely offline.
        source=b.new_page()
        source.set_content("""<meta charset="utf-8"><style>
          body{font:14px sans-serif}td{text-align:center;padding:6px 14px}
          </style><h2>Градостроительный план земельного участка</h2>
          <p>Кадастровый номер земельного участка: """+cad+"""</p>
          <p>Площадь земельного участка: 14 000 м²</p>
          <p>Дата выдачи 01.01.2026</p><p>Городской округ город Тверь</p><p>(муниципальный район или городской округ)</p>
          <p>Земельный участок расположен в территориальной зоне многоэтажной жилой застройки до 17 этажей (Ж5). Установлен градостроительный регламент.</p>
          <table><tr><td>№</td><td>Этажность</td><td>Коэффициент застройки (Кз)</td><td>Коэффициент плотности застройки (Кпз)</td></tr>
          <tr><td>1</td><td>10</td><td>0,30</td><td>3,00</td></tr>
          <tr><td>2</td><td>14</td><td>0,23</td><td>3,22</td></tr></table>
          <p>При строительстве многоквартирных домов с переменной этажностью.</p>""")
        data=source.pdf(format='A3')
        source.close()
        tab=b.new_page()
        tab.on('pageerror',lambda e:errors.append(str(e)))
        tab.route('**/*',lambda r:r.continue_() if r.request.url.startswith((f'http://127.0.0.1:{server.server_port}/','data:','blob:')) else r.abort())
        tab.goto(f'http://127.0.0.1:{server.server_port}/')
        tab.locator('#work79QuickForm [name=region]').select_option('tver')
        tab.locator('.site82import input').set_input_files({'name':'ГПЗУ учебный.pdf','mimeType':'application/pdf','buffer':data})
        tab.wait_for_function("!document.querySelector('.site82import input')?.disabled")
        assert tab.evaluate('state.shared.land===14000 && !!state.gip?.land?.floorTable'),tab.locator('#work79QuickMessage').all_text_contents()
        tab.close()
        q=p.locator('#work79QuickForm')
        file=q.locator('.site82import input')
        def upload(text):
            file.set_input_files({'name':'ГПЗУ учебный.txt','mimeType':'text/plain','buffer':text.encode()})
            p.wait_for_function("!document.querySelector('.site82import input')?.disabled")
        q.locator('[name=region]').select_option('tver')
        q.locator('[name=area]').fill('15000')
        before=p.evaluate("JSON.stringify(state)")
        upload(doc)
        assert 'не совпадает' in p.locator('#work79QuickMessage').inner_text()
        assert p.evaluate("JSON.stringify(state)")==before
        q.locator('[name=area]').fill('')
        upload(doc.replace('01.01.2026','01.01.2020'))
        assert 'не применён' in p.locator('#work79QuickMessage').inner_text()
        assert p.evaluate("JSON.stringify(state)")==before
        upload(doc)
        assert not q.count(),p.locator('#work79QuickMessage').all_text_contents()
        block=p.locator('#work79 .site82')
        block.wait_for()
        assert p.evaluate("state.shared.land===14000 && state.economy75.cases.every(c=>c.buildBasis==='realizable' && c.coverage.designExpertise && c.coverage.onsiteNetworks && c.coverage.landscape && !c.coverage.rso && !c.coverage.marketing && !c.coverage.projectTeam && !c.coverage.realEstate)")
        for item in block.locator('summary').all():item.click()
        assert '30,00 %' in block.inner_text() and '3,00' in block.inner_text()
        assert block.locator('details').last.locator('dt').count()==8
        p.locator('[data-act=q55case2]').first.click()
        p.reload()
        block.wait_for()
        for item in block.locator('summary').all():item.click()
        assert '23,00 %' in block.inner_text() and '3,22' in block.inner_text()
        assert 'ГПЗУ учебный.txt' in block.inner_text()
        balance=p.locator('.w792balance').first
        balance.locator('summary').first.click()
        for w,h in [(1366,768),(1920,1080),(390,844),(320,760)]:
            p.set_viewport_size(dict(width=w,height=h))
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),w
            for el in (balance,block):
                assert el.evaluate('e=>e.getBoundingClientRect().right<=innerWidth+2'),w
            if os.getenv('NG_VISUAL_OUT'):
                # Capture document coordinates with the sticky header at page top.
                p.evaluate('window.scrollTo({top:0,behavior:"instant"})')
                for part,label in [(block,'site82'),(balance,'balance82')]:
                    p.screenshot(path=OUT/f'{label}-{w}.png',full_page=True,clip=part.bounding_box())
        p.set_viewport_size(dict(width=1366,height=930))
        p.evaluate("window.print=()=>{}; Studio.setWorkView('legacy');Studio.go('reports')")
        if not p.evaluate('Studio.isEngineer()'):p.locator('button[data-act=pro]').first.click()
        with tempfile.TemporaryDirectory() as tmp:
            for fmt in ['A4','A3']:
                render(p,'engineering','report65gip')
                pdf=Path(tmp)/f'site-{fmt}.pdf'
                p.pdf(path=pdf,format=fmt,prefer_css_page_size=True,print_background=True)
                inspect_pdf(pdf,fmt,'report65gip')
                with fitz.open(pdf) as f:
                    txt=' '.join(page.get_text() for page in f)
                    assert 'Предварительный паспорт участка' in txt and '3,22' in txt
        assert not errors,errors
        b.close();print('PASS site82: direct GPZU, conflict, age, restart, scenarios, economy, 8 networks, balance, A4/A3')
finally:
    server.shutdown();server.server_close()
