"""Browser checks for GIP cross-document audit; no calculation/project mutation."""
import functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass

def main():
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 try:
  with sync_playwright() as pw:
   opts={'headless':True,'args':['--no-sandbox']}
   if os.environ.get('CHROME_EXECUTABLE'):opts['executable_path']=os.environ['CHROME_EXECUTABLE']
   b=pw.chromium.launch(**opts);p=b.new_page(viewport={'width':1500,'height':1000})
   p.on('dialog',lambda d:d.accept())
   p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Studio && window.Tep761')
   p.evaluate("Studio.setWorkView('legacy')")
   p.evaluate('Studio.go("wizard")');p.locator('#area27').fill('8000');p.locator('#form27 button[type=submit]').click()
   p.evaluate('Studio.go("reports")');assert p.locator('#tep761').count()==0
   p.locator('button[data-act=pro]').first.click();p.evaluate('Studio.go("reports")')
   a=p.locator('#tep761');a.locator('summary').first.click();snap=p.evaluate('JSON.stringify(state)')
   for k,v in [('name','ПЗУ-1'),('revision','1'),('section','ТЭП'),('scope','Участок 1'),('basis','Проектная методика А'),('location','лист 1')]:
    a.locator(f'[name="{k}"]').fill(v)
   assert a.get_by_role('textbox', name='Строки ТЭП для сверки', exact=True).count()==1
   a.locator('[name=table]').fill('Площадь земельного участка;м²;8000\nПлощадь застройки;м²;1600\nОбщая площадь здания;м²;12000\nКоличество квартир;шт.;144\nОбщая площадь квартир;м²;8640\nПлощадь озеленения;м²;2400')
   a.locator('.tep761Add').click()
   assert 'Кз 20%' in a.locator('.tep761Docs').inner_text()
   assert 'КПЗ Не определено' in a.locator('.tep761Docs').inner_text()
   a.locator('[name=type]').select_option('АР');a.locator('[name=name]').fill('АР-1')
   a.locator('[name=file]').set_input_files({'name':'test.tsv','mimeType':'text/tab-separated-values','buffer':'Площадь земельного участка\tм²\t8000\nПлощадь застройки\tм²\t1650'.encode()})
   a.locator('.tep761Add').click();a.locator('.tep761Doc').nth(1).wait_for()
   assert 'Расхождение' in a.locator('.tep761Compare').inner_text()
   assert 'Требуется сверка' in a.locator('.tep761Compare').inner_text()
   a.locator('[data-confirm]').first.check();a.locator('[data-confirm]').nth(1).check()
   assert 'Совпадает по сверенным источникам' in a.locator('.tep761Compare').inner_text()
   with p.expect_download() as dl:a.locator('.tep761Export').click()
   assert dl.value.suggested_filename.endswith('.csv')
   assert p.evaluate('JSON.stringify(state)')==snap
   # Actual workbook import, not an imitation of the parser.
   import base64
   xlsx=p.evaluate('async()=>{let b=NGExcel.write({"Ввод":[["Площадь земельного участка","м²",8000],["Площадь застройки","м²",1600]]});return btoa(String.fromCharCode(...new Uint8Array(await b.arrayBuffer())))}')
   a.locator('[name=name]').fill('АР-Excel');a.locator('[name=file]').set_input_files({'name':'test.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':base64.b64decode(xlsx)})
   a.locator('.tep761Add').click();a.locator('.tep761Doc').nth(2).wait_for();assert 'Кз 20%' in a.locator('.tep761Doc').nth(2).inner_text()
   # Text-layer PDF built by Chromium, with known explicit semicolon rows.
   q=b.new_page();q.set_content('<meta charset=utf-8><style>body{font-family:Arial,sans-serif}</style><h2>Показатели проекта для сверки</h2><p>Площадь земельного участка; м²; 8000</p><p>Площадь застройки; м²; 1600</p><p>Общая площадь здания; м²; 12000</p><p>Строительный объём; м³; 42000</p><p>Надземные этажи; шт.; 9</p><p>Подземные этажи; шт.; 1</p>');pdf=q.pdf();q.close()
   a.locator('[name=name]').fill('АР-PDF');a.locator('[name=file]').set_input_files({'name':'test.pdf','mimeType':'application/pdf','buffer':pdf});a.locator('.tep761Add').click();a.locator('.tep761Doc').nth(3).wait_for();assert 'Стр. 1' in a.locator('.tep761Doc').nth(3).inner_text();assert 'Кз 20%' in a.locator('.tep761Doc').nth(3).inner_text();assert 'КПЗ Не определено' in a.locator('.tep761Doc').nth(3).inner_text()
   assert p.evaluate('JSON.stringify(state)')==snap
   a.locator('.tep761Clear').click();assert a.locator('.tep761Doc').count()==0
   b.close();print('PASS browser tep761: engineer only, local TSV/XLSX/text PDF, comparable evidence, conflict, missing, export, unchanged state')
 finally:server.shutdown()

if __name__=='__main__':main()
