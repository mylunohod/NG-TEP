"""Actual key-page mode: original numbering + skip warning; no inferred data."""
import functools,http.server,tempfile,threading,os,io
import fitz
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    path=Path(tmp)/'ГПЗУ частичное тест.pdf';font_path='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';fo=ImageFont.truetype(font_path,40)
    def raster(lines):
      im=Image.new('RGB',(1400,1900),'white');d=ImageDraw.Draw(im)
      for i,line in enumerate(lines):d.text((40,60+i*90),line,font=fo,fill='black')
      b=io.BytesIO();im.save(b,format='PNG');return b.getvalue()
    doc=fitz.open()
    p=doc.new_page();p.insert_image(p.rect,stream=raster(['Градостроительный план земельного участка','Кадастровый номер земельного участка: 69:40:0000000:53','Площадь земельного участка: 14000 м2','Городской округ: Тверь']))
    for i in range(2,9):
      p=doc.new_page();p.insert_font(fontname='Test',fontfile=font_path);p.insert_text((60,60),f'Текстовый лист {i} исходного документа, не содержащий норматива.',fontname='Test',fontsize=12)
    p=doc.new_page();p.insert_image(p.rect,stream=raster(['Предельная этажность: 17','Не распознавать в частичном режиме']))
    doc.save(path);doc.close()
    opts={'headless':True,'args':['--no-sandbox']}
    if os.environ.get('CHROME_EXECUTABLE'):opts['executable_path']=os.environ['CHROME_EXECUTABLE']
    b=pw.chromium.launch(**opts);origin=f'http://127.0.0.1:{server.server_port}/';errors=[];external=[]
    p=b.new_page(viewport={'width':1366,'height':930})
    def route(r):
      if r.request.method=='POST' or not r.request.url.startswith((origin,'data:','blob:')):external.append(r.request.url);r.abort()
      else:r.continue_()
    p.route('**/*',route);p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(origin);q=p.locator('#work79QuickForm');q.wait_for();q.locator('[name=region]').select_option('tver')
    p.evaluate("""()=>{window.__ocrAudit=[];const original=NGOCR.recognize;NGOCR.recognize=async(...args)=>{const r=await original(...args);__ocrAudit.push({page:args[1],opts:args[3]});return r}}""")
    q.locator('[data-work79-documents]').click();before=p.evaluate('JSON.stringify(state)')
    p.locator('#i781Files').set_input_files(str(path));p.locator('[data-i781-ocr]').wait_for(timeout=30000)
    p.locator('[data-i781-ocr-mode]').select_option('key');p.locator('[data-i781-ocr]').click()
    expect(p.locator('#doc23Status')).to_contain_text('Обработка завершена',timeout=180000)
    assert p.evaluate('JSON.stringify(state)')==before
    assert p.evaluate('window.__ocrAudit')==[{'page':1,'opts':{'keyPages':True,'enhanced':True}}]
    assert p.locator('#doc23Warnings').get_by_text('OCR не выполнялся на стр. 9',exact=False).count()==1
    assert p.evaluate("!LandDocUI.rows().some(x=>x.key==='maxFloors')")
    assert p.evaluate("LandDocUI.rows().some(x=>x.key==='land'&&x.value===14000&&x.ocr&&x.reviewOnly)")
    p.locator('#doc23Rows [data-doc43]').first.click()
    assert p.locator('#doc24Page option').count()==9
    assert p.locator('#doc24Page option').last.text_content().endswith('стр. 9 · OCR не выполнялся')
    assert not errors,errors;assert not external,external
    print('PASS key-page mode, actual OCR page1, explicit skip page9, original page numbering, no transfer or false limit')
    b.close()
finally:server.shutdown();server.server_close()
