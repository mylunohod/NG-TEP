"""B05 independent synthetic browser test; no external services."""
from pathlib import Path
import functools,http.server,os,threading,fitz
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
    b=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROME_EXECUTABLE'),args=['--no-sandbox'])
    p=b.new_page(viewport={'width':1366,'height':930});errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    origin=f'http://127.0.0.1:{srv.server_port}/'
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((origin,'data:','blob:')) else r.abort())
    p.goto(origin);p.wait_for_function('window.Work79 && window.Economy75')
    form=p.locator('#work79QuickForm');form.locator('[name=region]').select_option('tver');form.locator('[name=area]').fill('12000');form.locator('button[type=submit]').click()
    p.wait_for_function('state.shared.land==12000')
    p.locator('[data-act=go-economic]').first.click()
    consent=p.locator('[data-e75-sales-estimate="1"]');consent.wait_for()
    assert p.evaluate('Economy75.quantities(state)[1].housing') is None
    p.locator('#e75inputs summary').click()
    p.locator('[data-e75=realizableRate][data-case="1"]').fill('60000');p.locator('[data-e75=realizableRate][data-case="1"]').press('Tab')
    assert p.evaluate('Economy75.model(state).results[1].housingEstimate') is None
    consent.check()
    q=p.evaluate('Economy75.quantities(state)[1]')
    assert q['housingActual'] is None and q['housingMode']=='estimate' and q['housing']==q['apartmentArea']
    assert p.evaluate('Economy75.model(state).results[1].housingEstimate')==q['housing']*60000
    assert 'принята пользователем' in p.locator('#eco75').inner_text()
    p.reload();p.wait_for_function('window.Economy75 && Economy75.quantities(state)[1].housingMode==="estimate"')
    # Real rendered browser HTML → print-generated PDF and extracted text.
    markup=p.evaluate('Report65.html(state,Decision35.models(state).current)')
    printpage=b.new_page();printpage.set_content('<meta charset="utf-8"><style>'+p.evaluate('Report65.css')+'</style>'+markup)
    pdf=printpage.pdf(format='A4');doc=fitz.open(stream=pdf,filetype='pdf');pages=' '.join(x.get_text() for x in doc)
    assert 'площадь квартир принята' in pages.lower(),pages[:1000]
    assert p.evaluate('JSON.stringify(Economy75.sheets(state)).includes("принята пользователем")')
    p.locator('[data-act=go-economic]').first.click()
    p.locator('[data-e75-sales-estimate="1"]').uncheck()
    assert p.evaluate('Economy75.model(state).results[1].housingEstimate') is None
    assert not errors,errors
    print('PASS B05 browser: UI rate alone no estimate, checkbox explicitly enables tagged estimate, reload persists, actual PDF contains source, XLSX sheet source, uncheck clears, no pageerror')
    b.close()
finally:srv.shutdown()
