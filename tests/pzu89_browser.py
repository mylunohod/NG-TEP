"""Actual intake of synthetic PZU; confirmed arithmetic, no state writes."""
import functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
TEXT='''ПЗУ — учебная проверка
Площадь земельного участка;м²;8000
Площадь застройки;м²;1900
Площадь покрытий;м²;3600
Площадь озеленения;м²;2500
Коэффициент застройки  0,24
Количество жителей — 410 человек.
410/1 000×315 = 129 м/м — постоянного хранения;
410/1 000×30 = 12 м/м — гостевые стоянки;
900/60 = 15 м/м — приобъектные стоянки.'''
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
  p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Studio && window.Intake781 && window.Pzu89')
  q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('vladimir');q.locator('[data-work79-documents]').click()
  p.evaluate("Studio.setWorkView('main'); Studio.go('home')")
  if p.locator('#work792IntakeWrap').get_attribute('open') is None:p.locator('#work792IntakeWrap>summary').click()
  before=p.evaluate('JSON.stringify(state)')
  p.locator('#i781Files').set_input_files({'name':'ПЗУ учебный.txt','mimeType':'text/plain','buffer':TEXT.encode()})
  box=p.locator('[data-pzu89]');box.wait_for(state='attached');box.locator('summary').first.click()
  assert box.locator('[data-pzu89-row]').count()==9
  box.locator('[data-pzu89-run]').click()
  assert 'Укажите объект' in box.locator('[data-pzu89-output]').inner_text()
  box.locator('[data-pzu89-scope]').fill('Учебный объект')
  for check in box.locator('[data-pzu89-row]').all():check.check()
  box.locator('[data-pzu89-overlap]').check();box.locator('[data-pzu89-confirm]').check();box.locator('[data-pzu89-run]').click()
  out=box.locator('[data-pzu89-output]').inner_text()
  assert 'Иное правило округления' in out and 'В пределах точности печати' in out and 'Невязка баланса' in out and 'Совпадает' in out
  assert p.evaluate('JSON.stringify(state)')==before
  for width in [390,1024,1366]:
   p.set_viewport_size({'width':width,'height':930});assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),width
  box.locator('[data-pzu89-confirm]').uncheck();assert 'Выбор изменён' in box.locator('[data-pzu89-output]').inner_text()
  assert not errors,errors
  b.close();print('PASS pzu89 browser: local upload, 9 candidates, explicit confirmation, rounding, balance, unchanged state, widths 390/1024/1366')
finally:server.shutdown();server.server_close()
