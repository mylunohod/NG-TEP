"""Regression: conflicting mixed package must permit read-only OCR, not acceptance."""
import functools,http.server,os,tempfile,threading,ssl,subprocess,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
secure=os.environ.get('NG89_DOCKER_CSP')=='1';runtime=None
if secure:
 sys.path.insert(0,str(ROOT.parent));import server as backend
 runtime=tempfile.TemporaryDirectory();td=Path(runtime.name)
 cfg=backend.Config('smoke','synthetic_test_password_123','https://127.0.0.1','',runtime.name)
 server=backend.create_server(cfg,port=0,bind='127.0.0.1',norm_sources=[],radar_auto=False)
 cfg.origin=f'https://127.0.0.1:{server.server_port}'
 cert=td/'cert.pem';key=td/'key.pem'
 subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-keyout',str(key),'-out',str(cert),'-days','1','-nodes','-subj','/CN=localhost'],check=True,capture_output=True)
 ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);ctx.load_cert_chain(cert,key);server.socket=ctx.wrap_socket(server.socket,server_side=True)
else:server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    path=Path(tmp)/'ГПЗУ тестовый скан.pdf'
    font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',44)
    image=Image.new('RGB',(1800,2300),'white')
    d=ImageDraw.Draw(image)
    lines=['Градостроительный план земельного участка','ГПЗУ № РФ-69-1-2026-001','Кадастровый номер земельного участка: 69:40:0000000:53','Площадь земельного участка: 14000 м2','Городской округ: Тверь','Дата выдачи 01.01.2026','ЗОУИТ: санитарно-защитная зона','Красные линии: по чертежу','Перечень координат характерных точек','X     Y','1 100000.12 200000.34','2 100010.12 200000.34','3 100010.12 200010.34','Конец таблицы']
    # high contrast, large raster glyphs; no text layer
    for i,line in enumerate(lines):d.text((80,80+i*85),line,font=font,fill='black')
    table_lines=['№ Этажность Коэффициент застройки (Кз)','Коэффициент плотности застройки (Кпз)','1 9 38% 3.42','2 10 30% 3.00','Примечание: проверить документ']
    image2=Image.new('RGB',(1800,2300),'white');d2=ImageDraw.Draw(image2)
    for i,line in enumerate(table_lines):d2.text((80,80+i*85),line,font=font,fill='black')
    image.save(path,'PDF',resolution=200,save_all=True,append_images=[image2])
    opts={'headless':True,'args':['--no-sandbox']}
    if os.environ.get('CHROME_EXECUTABLE'):opts['executable_path']=os.environ['CHROME_EXECUTABLE']
    b=pw.chromium.launch(**opts);origin=f'{"https" if secure else "http"}://127.0.0.1:{server.server_port}/';errors=[];external=[]
    p=b.new_page(viewport={'width':1366,'height':930},**({'ignore_https_errors':True,'http_credentials':{'username':'smoke','password':'synthetic_test_password_123'}} if secure else {}))
    def route(r):
      if r.request.method=='POST':external.append('unexpected upload');r.abort()
      elif r.request.url.startswith((origin,'data:','blob:')):r.continue_()
      else:external.append(r.request.url);r.abort()
    p.route('**/*',route);p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(origin);p.locator('#work79QuickForm').wait_for()
    q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=cad]').fill('69:40:0000000:53')
    q.locator('[data-work79-documents]').click()
    pzu=Path(tmp)/'ПЗУ тестовый.txt'
    pzu.write_text('Проектируемый объект располагается на участке с КН 69:40:0000000:53\nСмежный участок: 69:40:0000000:54\nПлощадь земельного участка;м²;14000')
    p.locator('#i781Files').set_input_files([str(path),str(pzu)])
    p.wait_for_function("document.querySelectorAll('#i781Docs [data-i781-doc]').length===2 && !document.getElementById('i781Files').disabled",timeout=30000)
    assert p.locator('[data-kit89]').get_by_text('Явные строки контура/площади',exact=False).count()==1
    assert p.locator('[data-i792-apply]').is_disabled()
    p.locator('[data-i781-ocr]').wait_for(timeout=30000)
    before=p.evaluate('JSON.stringify(state)')
    p.locator('[data-i781-ocr]').click()
    expect(p.locator('#doc23Status')).to_contain_text('Обработка завершена',timeout=180000)
    assert p.evaluate('JSON.stringify(state)')==before
    print(p.locator('#doc23Status').text_content())
    print(p.evaluate('LandDocUI.rows()'))
    assert p.evaluate("LandDocUI.rows().some(x=>x.ocr&&x.key==='land'&&x.value===14000)")
    assert p.evaluate("LandDocUI.rows().every(x=>x.ocr&&[1,2].includes(x.page))")
    assert p.locator('#doc23Rows input:checked').count()==0
    assert p.locator('#doc23Rows input:not([disabled])').count()==0
    assert p.locator('#doc23Apply').is_disabled() and p.locator('#doc23Choose').is_disabled()
    p.locator('#doc23Rows [data-doc43]').first.click()
    assert p.locator('#doc24ReviewBody').get_by_text('OCR: сверка исходного изображения').is_visible()
    assert p.locator('#doc24ReviewBody img').is_visible()
    assert p.locator('#doc24ReviewBody').get_by_text('Координаты не передаются в геометрию',exact=False).is_visible()
    text=p.locator('#doc24Correction').input_value()
    print(repr(text))
    # OCR may fuse X/Y or recognize Y as Cyrillic У. Correct from the source image, retaining OCR provenance.
    corrected='\n'.join('X Y' if line.strip() in ('ХУ','XY','XУ','ХY','Х У','X Y','Хх у') else line for line in text.splitlines())
    p.locator('#doc24Correction').fill(corrected)
    p.locator('#doc24Reparse').click()
    assert p.locator('#doc24ReviewBody').get_by_text('Таблица X/Y',exact=False).count()==1
    assert p.evaluate('JSON.stringify(state)')==before
    p.locator('#doc24Page').select_option('1')
    # Correct any table OCR omissions according to exact source image.
    p.locator('#doc24Correction').fill('\n'.join(table_lines))
    p.locator('#doc24Reparse').click()
    assert p.evaluate("LandDocUI.rows().some(x=>x.ocr&&x.page===2&&x.key==='floorTable'&&x.tableRows[1].kz===30)")
    assert p.locator('#doc23Rows input:checked').count()==0
    assert p.locator('#doc23Rows input:not([disabled])').count()==0
    assert p.locator('#doc23Apply').is_disabled() and p.locator('#doc23Choose').is_disabled()
    assert p.evaluate('JSON.stringify(state)')==before
    p.locator('#doc23Rows input').first.evaluate('(x)=>{x.checked=true;x.dispatchEvent(new Event("change",{bubbles:true}))}')
    assert p.locator('#doc23Rows input:checked').count()==0
    assert p.locator('#doc23Apply').is_disabled()
    assert p.evaluate('JSON.stringify(state)')==before
    assert not errors,errors
    assert not external,external
    print('PASS: package hold permits read-only OCR, locked candidates survive correction, OCR actual scan, unselected source-bound candidates, source image, no network/auto-write')
    b.close()
finally:
 server.shutdown();server.server_close();runtime and runtime.cleanup()
