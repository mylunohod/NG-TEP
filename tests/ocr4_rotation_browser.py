"""Actual rotated and cropped synthetic OCR, not mocked; no external requests."""
import functools,http.server,tempfile,threading,os
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    path=Path(tmp)/'ГПЗУ повёрнутый тест.pdf'
    font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',44)
    im=Image.new('RGB',(1800,2300),'white');d=ImageDraw.Draw(im)
    lines=['Градостроительный план земельного участка','ГПЗУ № РФ-69-1-2026-001','Кадастровый номер земельного участка: 69:40:0000000:53','Площадь земельного участка: 14000 м2','Городской округ: Тверь','Дата заявления 01.01.2026','Земельный участок расположен в территориальной зоне КРТ1.','ЗОУИТ: санитарно-защитная зона','Текстовой лист для проверки ориентации']
    for i,line in enumerate(lines):d.text((80,80+i*120),line,font=font,fill='black')
    im=im.transpose(Image.Transpose.ROTATE_90);im.save(path,'PDF',resolution=200)
    opts={'headless':True,'args':['--no-sandbox']}
    if os.environ.get('CHROME_EXECUTABLE'):opts['executable_path']=os.environ['CHROME_EXECUTABLE']
    b=pw.chromium.launch(**opts);origin=f'http://127.0.0.1:{server.server_port}/';errors=[];external=[]
    p=b.new_page(viewport={'width':1366,'height':930})
    def route(r):
      if r.request.method=='POST' or not r.request.url.startswith((origin,'data:','blob:')):external.append(r.request.url);r.abort()
      else:r.continue_()
    p.route('**/*',route);p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(origin);q=p.locator('#work79QuickForm');q.wait_for();q.locator('[name=region]').select_option('tver')
    p.evaluate("""()=>{window.__ocrAudit=[];const original=NGOCR.recognize;NGOCR.recognize=async(...args)=>{const r=await original(...args);__ocrAudit.push({page:args[1],...r});return r}}""")
    q.locator('[data-work79-documents]').click();before=p.evaluate('JSON.stringify(state)')
    p.locator('#i781Files').set_input_files(str(path));p.locator('[data-i781-ocr]').wait_for(timeout=30000);p.locator('[data-i781-ocr]').click()
    expect(p.locator('#doc23Status')).to_contain_text('Обработка завершена',timeout=180000)
    assert p.evaluate('JSON.stringify(state)')==before
    evidence=p.evaluate('window.__ocrAudit[0]')
    print('OCR',evidence['confidence'],[(v['method'],v['confidence']) for v in evidence['variants']])
    print(p.evaluate('LandDocUI.rows()'))
    assert len(evidence['variants'])<=4
    assert any(v['method'] in ['rotate-90','rotate-270'] for v in evidence['variants'])
    assert p.evaluate("LandDocUI.rows().some(x=>x.key==='cad'&&x.value==='69:40:0000000:53'&&x.ocr&&x.reviewOnly)")
    assert p.evaluate("LandDocUI.rows().some(x=>x.key==='land'&&x.value===14000&&x.ocr&&x.reviewOnly)")
    assert not p.evaluate("LandDocUI.rows().some(x=>x.key==='gpzu'&&/Дата выдачи 2026/.test(x.value))")
    assert p.locator('#doc23Rows input:checked').count()==0
    p.locator('#doc23Rows [data-doc43]').first.click()
    assert p.locator('#doc24ReviewBody').get_by_text('Дополнительные чтения',exact=False).count()==1
    assert not errors,errors;assert not external,external
    print('PASS physically rotated scanned PDF recovered; variants visible and read-only; application date not issue date; no auto-write')
    b.close()
finally:server.shutdown();server.server_close()
