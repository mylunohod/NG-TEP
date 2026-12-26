"""Public quick entry, mixed synthetic PDF documents, read-only reconciliation."""
import functools,http.server,os,tempfile,threading
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    pdfmetrics.registerFont(TTFont('Test','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
    def pdf(name,text):
      p=Path(tmp)/name;c=canvas.Canvas(str(p));c.setFont('Test',11)
      for i,line in enumerate(text.split('\n')):c.drawString(35,780-i*20,line)
      c.save();return str(p)
    cad='69:40:0000000:53'
    gp=pdf('ГПЗУ учебный.pdf','Градостроительный план земельного участка\nГородской округ: Тверь\nГПЗУ № ТЕСТ-1\nКадастровый номер земельного участка: '+cad+'\nПлощадь земельного участка: 10000 м²\nДата выдачи 01.01.2026\nТерриториальная зона: Ж5\nМаксимальный процент застройки: 30 %\nПредельный коэффициент плотности застройки: 3')
    def pzu(area):return pdf('ПЗУ учебный '+str(area)+'.pdf','Схема планировочной организации земельного участка\nКадастровый номер земельного участка: '+cad+'\nДата выпуска: 02.01.2026\nПлощадь земельного участка;м²;'+str(area)+'\nПлощадь застройки;м²;3000\nПлощадь для расчёта КПЗ;м²;31000')
    pzz=pdf('ПЗЗ учебный.pdf','Правила землепользования и застройки\nГородской округ: Тверь\nДействует с 01.02.2026\nТерриториальная зона: Ж5\nМаксимальный процент застройки: 25 %\nПредельный коэффициент плотности застройки: 3')
    norm=pdf('РНГП учебный.pdf','Региональные нормативы градостроительного проектирования\nДата редакции: 01.02.2026\nМеста постоянного хранения: 350 м/м на 1000 жителей')
    opts={'headless':True,'args':['--no-sandbox']}
    if os.environ.get('CHROME_EXECUTABLE'):opts['executable_path']=os.environ['CHROME_EXECUTABLE']
    b=pw.chromium.launch(**opts);origin=f'http://127.0.0.1:{server.server_port}/';errors=[];external=[]
    p=b.new_page(viewport={'width':1366,'height':930})
    def route(r):
      if r.request.url.startswith((origin,'data:','blob:')):r.continue_()
      else:external.append(r.request.url);r.abort()
    p.route('**/*',route);p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    p.goto(origin);p.wait_for_function('window.Studio && window.Intake781 && window.Pzu89')
    q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=cad]').fill(cad)
    q.locator('[data-work79-documents]').click()
    snap=p.evaluate('JSON.stringify(state)')
    def upload(paths):
      p.locator('#i781Files').set_input_files(paths)
      p.wait_for_function("(n)=>document.querySelectorAll('#i781Docs [data-i781-doc]').length===n && !document.getElementById('i781Files').disabled",arg=len(paths),timeout=60000)
    upload([gp,pzu(10001),pzz,norm])
    kit=p.locator('[data-kit89]');assert kit.count()==1
    print(kit.inner_text())
    assert 'Расхождение; проверить одинаковый контур' in kit.inner_text()
    assert p.locator('button[data-i792-apply]').is_disabled()
    assert p.locator('[data-i781-review]').count()==0
    assert p.evaluate('JSON.stringify(state)')==snap
    # Replace entire set with corrected PZU: no auto-write with normative docs.
    upload([gp,pzu(10000),pzz,norm]);kit=p.locator('[data-kit89]')
    assert 'Числа совпадают; границы и методика не подтверждены' in kit.inner_text()
    assert 'КПЗ проекта ↔ предел ГПЗУ' in kit.inner_text()
    assert 'Превышение по данным комплекта' in kit.inner_text()
    assert 'Разные значения; проверить область действия' in kit.inner_text()
    assert 'Явные строки норматива' in kit.inner_text()
    assert 'дата начала действия: не определена' in kit.inner_text()
    assert p.evaluate('JSON.stringify(state)')==snap
    assert p.locator('[data-i781-doc="2"] [data-i781-review]').count()==0
    assert p.locator('[data-i781-doc="3"] [data-i781-review]').count()==0
    assert p.locator('[data-i792-choice][value="land:land"]').count()==1
    p.locator('[data-i792-choice][value="land:land"]').check()
    p.locator('[data-i792-apply]').click()
    assert p.evaluate('state.gip.land.land')==10000
    assert p.evaluate("state.gip.land.provenance.land.sources.every(x=>x.kind==='gpzu')")
    assert p.evaluate('state.gip.land.maxKz == null')
    assert not errors,errors
    assert not external,external
    print('PASS 0.89 mixed PDF kit: blocked conflicting area, four files, literal norms/metadata, source-bound human review, no external traffic')
    b.close()
finally:
 server.shutdown();server.server_close()
