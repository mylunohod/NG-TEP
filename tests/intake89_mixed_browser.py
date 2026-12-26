"""Real local-browser pair upload, no external traffic, read-only on mismatch."""
import functools,http.server,tempfile,threading,os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
  g=Path(tmp)/'ГПЗУ учебный.txt';p=Path(tmp)/'ПЗЗ учебный.txt'
  g.write_text('Градостроительный план земельного участка\nГородской округ: Тверь\nГПЗУ № ТЕСТ-1\nКадастровый номер земельного участка: 69:40:0000000:53\nПлощадь земельного участка: 10000 м²\nДата выдачи 01.02.2026\nТерриториальная зона: Ж5\nМаксимальный процент застройки: 30 %\nПредельный коэффициент плотности застройки: 3\nПредельная высота: 40 м',encoding='utf-8')
  text='Правила землепользования и застройки\nГородской округ: Тверь\nДействует с 01.01.2026\nТерриториальная зона: Ж5\nМаксимальный процент застройки: 30 %\nПредельный коэффициент плотности застройки: 3'
  p.write_text(text,encoding='utf-8')
  opts={'headless':True,'args':['--no-sandbox']}
  if os.environ.get('CHROME_EXECUTABLE'):opts['executable_path']=os.environ['CHROME_EXECUTABLE']
  b=pw.chromium.launch(**opts);origin=f'http://127.0.0.1:{server.server_port}/'
  for scenario in ['matching','mismatch','multi-zone','publication-only']:
   negative=scenario!='matching'
   ctx=b.new_context(viewport={'width':1366,'height':930});page=ctx.new_page();errors=[];external=[]
   def route(r):
    if r.request.method=='POST' or not r.request.url.startswith((origin,'data:','blob:')):external.append(r.request.url);r.abort()
    else:r.continue_()
   page.route('**/*',route);page.on('pageerror',lambda e:errors.append(str(e)))
   if scenario=='mismatch':p.write_text(text.replace('30 %','25 %'),encoding='utf-8')
   elif scenario=='multi-zone':p.write_text(text+'\nЖ4 — Соседняя зона\nМаксимальный процент застройки: 30 %\nПредельный коэффициент плотности застройки: 3',encoding='utf-8')
   elif scenario=='publication-only':p.write_text(text.replace('Действует с','Опубликовано'),encoding='utf-8')
   page.goto(origin);q=page.locator('#work79QuickForm');q.wait_for();q.locator('[name=region]').select_option('tver')
   q.locator('[data-work79-documents]').click();before=page.evaluate('JSON.stringify(state)')
   page.locator('#i781Files').set_input_files([str(g),str(p)])
   expect(page.locator('#i781Message')).to_contain_text('Обработано документов' if negative else 'Автоматически заполнено',timeout=30000)
   if negative: assert page.evaluate('JSON.stringify(state)')==before
   else:
    assert page.evaluate('state.shared.land')==10000
    assert page.evaluate('Number(state.gip.land.maxKz)')==30
    assert page.evaluate('Number(state.gip.land.maxKpd)')==3
    assert page.evaluate("state.gip.land.maxHeight==null")
    assert page.evaluate("state.gip.land.provenance.maxKz.readNotice.includes('ПЗЗ учебный.txt, стр. 1')")
    assert page.locator('#i781Message').get_by_text('официальная актуальность/подлинность не проверялась',exact=False).count()==1
   assert not errors,errors;assert not external,external
   print('PASS real browser', scenario+' immutable' if negative else 'matching pair; original provenance, corroboration notice; 2 matched scalar limits, unmatched height untouched')
   ctx.close()
  b.close()
finally: server.shutdown();server.server_close()
