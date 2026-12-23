"""Unified local intake via actual home screen; OOXML metadata and safe staged TEP handoff."""
import functools,http.server,os,tempfile,threading,zipfile
from pathlib import Path
from xml.sax.saxutils import escape
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
REL='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
PKG='http://schemas.openxmlformats.org/package/2006/relationships'
def make_xlsx(path):
 def s(addr,v):return f'<c r="{addr}" t="inlineStr"><is><t>{escape(v)}</t></is></c>'
 def n(addr,v,style='',formula=None):return f'<c r="{addr}"{style}>'+('' if formula is None else '<f>'+formula+'</f>')+('' if v is None else '<v>'+str(v)+'</v>')+'</c>'
 def row(r,l,u,v,**kw):return f'<row r="{r}">'+s(f'A{r}',l)+s(f'B{r}',u)+n(f'C{r}',v,**kw)+'</row>'
 def sheet(rows):return f'<worksheet xmlns="{NS}"><sheetData>{rows}</sheetData><mergeCells count="1"><mergeCell ref="A1:B1"/></mergeCells></worksheet>'
 with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as z:
  z.writestr('xl/workbook.xml',f'<workbook xmlns="{NS}" xmlns:r="{REL}"><sheets><sheet name="Дом 1" sheetId="1" r:id="rId1"/><sheet name="Дом 2" sheetId="2" r:id="rId2"/><sheet name="Скрытый" state="hidden" sheetId="3" r:id="rId3"/></sheets></workbook>')
  z.writestr('xl/_rels/workbook.xml.rels',f'<Relationships xmlns="{PKG}">'+''.join(f'<Relationship Id="rId{i}" Type="{REL}/worksheet" Target="worksheets/sheet{i}.xml"/>' for i in range(1,4))+'</Relationships>')
  z.writestr('xl/styles.xml',f'<styleSheet xmlns="{NS}"><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>')
  z.writestr('xl/worksheets/sheet1.xml',sheet(row(4,'Площадь застройки','м²',1230)+row(5,'Количество квартир','шт.',42,formula='SUM(D5:E5)')+row(6,'Общая площадь здания','м²',None,formula='SUM(A1:A2)')+row(7,'Площадь озеленения','м²',46000,style=' s="1"')))
  z.writestr('xl/worksheets/sheet2.xml',sheet(row(10,'Площадь застройки','м²',1231)))
  z.writestr('xl/worksheets/sheet3.xml',sheet(row(1,'Площадь застройки','м²',9999)))
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
def main():
 srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 try:
  with tempfile.TemporaryDirectory() as td,sync_playwright() as pw:
   path=Path(td)/'024-2026-ПЗУ.xlsx';make_xlsx(path)
   op={'headless':True,'args':['--no-sandbox']}
   if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
   browser=pw.chromium.launch(**op);p=browser.new_page(viewport={'width':1366,'height':930})
   errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept())
   p.goto(f'http://127.0.0.1:{srv.server_port}/')
   p.wait_for_function('window.Studio && window.Intake781 && window.Intake781Xlsx')
   p.evaluate("Studio.setWorkView('legacy')")
   p.evaluate('Studio.go("wizard")');p.locator('#area27').fill('12000');p.locator('#s27cad').evaluate('e=>e.closest("details").open=true');p.locator('#s27cad').fill('69:40:0000000:123');p.locator('#form27 button[type=submit]').click()
   p.locator('#intake781Home').wait_for(state='attached')
   if not p.locator('#intake781Home').evaluate('e=>e.open'):p.locator('#intake781Home > summary').click()
   p.locator('#intake781 #i781Files').wait_for()
   before=p.evaluate('JSON.stringify(state)')
   p.locator('#i781Files').set_input_files(str(path));p.locator('#i781Docs [data-i781-doc]').wait_for()
   text=p.locator('#i781Docs').inner_text()
   assert '3 кандидатов' in text and '1 показателей' in text,text
   assert p.locator('[data-i781-kind]').input_value()=='pzu'
   html=p.locator('#i781Docs').inner_html()
   for value in ('Дом 1!C4','Дом 1!C5','Дом 2!C10','кэш формулы','Формула без сохранённого результата','Формат даты или времени','Скрытый лист не использован'):
    assert value in html,value
   assert '9999' not in html
   assert p.evaluate('JSON.stringify(state)')==before
   p.locator('[data-i781-review="0"]').click()
   p.locator('#tep781DraftNotice').wait_for()
   assert p.locator('#tep761 [name=name]').input_value()==path.name
   for k,v in {'revision':'учебная редакция','section':'ПЗУ','scope':'учебный корпус, подтверждённый вручную','basis':'учебная методика'}.items():p.locator('#tep761 [name='+k+']').fill(v)
   p.locator('#tep761 .tep761Add').click()
   assert p.locator('#tep761 .tep761Doc').count()==1
   assert 'Дом 1!C5' in p.locator('#tep761 .tep761Doc').inner_text()
   assert p.evaluate('JSON.stringify(state)')==before
   # Same public entry: another cadastral number must never reach the old confirmation handler.
   p.evaluate('Studio.go("home")')
   if not p.locator('#intake781Home').evaluate('e=>e.open'):p.locator('#intake781Home > summary').click()
   bad=Path(td)/'ГПЗУ другой участок.txt'
   bad.write_text('Кадастровый номер земельного участка: 69:40:0000000:124\nПлощадь земельного участка: 12000 м2',encoding='utf-8')
   p.locator('#i781Files').set_input_files(str(bad))
   p.locator('#i781Docs [role=alert]').wait_for()
   assert 'Передача заблокирована' in p.locator('#i781Docs').inner_text()
   assert p.locator('#i781Docs [data-i781-review]').count()==0
   assert p.evaluate('JSON.stringify(state)')==before
   good=Path(td)/'ГПЗУ тот же участок.txt'
   good.write_text('Кадастровый номер земельного участка: 69:40:0000000:123\nПлощадь земельного участка: 12000 м2',encoding='utf-8')
   p.locator('#i781Files').set_input_files(str(good));p.locator('#i781Docs [data-i781-review]').wait_for()
   p.locator('#i781Docs [data-i781-review]').click()
   p.locator('#doc23Choose').wait_for()
   assert p.evaluate('JSON.stringify(state)')==before
   p.locator('#doc23Choose').click();p.locator('#doc23Apply').click()
   assert p.evaluate('state.gip.land.land')==12000
   assert p.evaluate('state.gip.land.provenance.land.sources[0].file').startswith('ГПЗУ тот же участок')
   assert not errors,errors
   browser.close()
   print('PASS intake781 browser: multi-sheet upload, actual cell coordinates / cache, no false numeric values, staged TEP confirmation without mutation')
 finally:srv.shutdown();srv.server_close()
if __name__=='__main__':main()
