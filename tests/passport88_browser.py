"""Actual manager compact passport and reduced form; entirely synthetic offline GPZU."""
import functools,http.server,os,threading,tempfile
from pathlib import Path
import fitz
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ngpassport88'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=srv.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{srv.server_port}/'
try:
    with sync_playwright() as pw:
        opts={'headless':True,'args':['--no-sandbox']}
        if os.environ.get('CHROME_EXECUTABLE'):opts['executable_path']=os.environ['CHROME_EXECUTABLE']
        b=pw.chromium.launch(**opts);p=b.new_page(viewport={'width':1366,'height':930});errors=[];external=[]
        p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept())
        def guard(r):
            if r.request.url.startswith((origin,'data:','blob:')):r.continue_()
            else:external.append(r.request.url);r.abort()
        p.route('**/*',guard);p.goto(origin);q=p.locator('#work79QuickForm');q.wait_for();before=p.evaluate('JSON.stringify(state)')
        assert q.locator(':scope>label').count()==3
        assert not q.locator('[name=name]').is_visible()
        for width in [1366,1024,390,320]:
            p.set_viewport_size({'width':width,'height':930})
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
            assert len(q.locator(':scope>label').all())==3
        assert p.evaluate('JSON.stringify(state)')==before
        q.locator('.w88optionalName summary').click();q.locator('[name=name]').fill('Учебный проект 0.88');q.locator('.w88optionalName summary').click()
        assert not q.locator('[name=name]').is_visible()
        q.locator('[name=region]').select_option('tver')
        # The number and area come from an actual local text document. No manual
        # duplication: only municipality selected, name optional, no API or OCR.
        cad='69:99:9999999:999999999996'
        doc=f'Градостроительный план земельного участка\nГородской округ город Тверь\n(муниципальный район или городской округ)\nКадастровый номер земельного участка: {cad}\nПлощадь земельного участка: 14 000 м²\nДата выдачи 01.01.2026\fЗемельный участок расположен в территориальной зоне многоэтажной жилой застройки до 17 этажей (Ж5). Установлен градостроительный регламент.\n№ Коэффициент застройки Коэффициент плотности застройки\nЭтажность\nп/п земельного участка (Кз) земельного участка (Кпз)\n1 9 0,38 3,42\n2 10 0,30 3,00\n3 11 0,25 2,75\f4 12 0,23 2,76\n5 13 0,23 2,99\n6 14 0,23 3,22\n7 15 0,23 3,45\n8 16 0,15 2,40\n9 17 0,15 2,55\nПри строительстве многоквартирных домов с переменной этажностью.'
        q.locator('.site82import input').set_input_files({'name':'ГПЗУ учебный 88.txt','mimeType':'text/plain','buffer':doc.encode()})
        p.locator('#work79Report').wait_for(timeout=20000)
        assert p.evaluate("state.shared.land===14000 && state.opt.name==='Учебный проект 0.88'")
        assert 'ГПЗУ учебный 88.txt' in p.locator('[data-work88-source=area]').inner_text()
        before=p.evaluate('JSON.stringify(state)')
        p.evaluate('window.print=()=>{}');p.locator('#work79Report').click()
        compact=p.locator('#printReport [data-p88-compact]');assert compact.count()==1
        assert compact.locator('.p64sheet').count()==1
        assert 'Краткий паспорт руководителю' in compact.inner_text() and 'ГПЗУ учебный 88.txt' in compact.inner_text()
        assert 'Реализуемая площадь' in compact.inner_text() and 'Предварительная оценка' in compact.inner_text()
        assert p.evaluate('JSON.stringify(state)')==before
        for fmt in ['A4','A3']:
            p.locator('#work79Report').click();assert p.locator('#printReport [data-p88-compact]').count()==1
            with tempfile.NamedTemporaryFile(suffix='.pdf') as f:
                p.pdf(path=f.name,format=fmt,print_background=True)
                pdf=fitz.open(f.name);assert len(pdf)==1,(fmt,len(pdf),[x.get_text()[-300:] for x in pdf]);page=pdf[0];words=page.get_text('words')
                assert words and min(x[0] for x in words)>=15 and max(x[2] for x in words)<=page.rect.width-15
                assert min(x[1] for x in words)>=8 and max(x[3] for x in words)<=page.rect.height-8
                assert 'Что делать сейчас' in page.get_text() and 'Краткий паспорт руководителю' in page.get_text()
                pdf[0].get_pixmap(matrix=fitz.Matrix(1,1)).save(str(OUT/f'passport88-{fmt}.png'))
                print(f'PASS compact PDF {fmt}: one page, physical margins, next steps',flush=True)
        p.reload();p.locator('#work79Report').wait_for();assert p.evaluate("state.opt.name==='Учебный проект 0.88' && state.shared.land===14000")
        before=p.evaluate('JSON.stringify(state)');p.locator('#ng27 button[data-act=pro]').click();p.evaluate('window.print=()=>{}');p.locator('#work79Report').click()
        assert p.locator('#printReport [data-p88-compact]').count()==0
        assert p.locator('#printReport .p64sheet').count()>=2
        assert p.evaluate('JSON.stringify(state)')==before
        assert not errors,errors;assert not external,external
        b.close();print('PASS 0.88: three visible inputs, optional project name retained, evidence import, reload, compact and full roles, no external traffic')
finally:srv.shutdown();srv.server_close()
