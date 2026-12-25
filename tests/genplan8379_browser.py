"""Live app UI entry point: synthetic data only, no external traffic."""
import functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
    b=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROME_EXECUTABLE','/usr/bin/chromium'),args=['--no-sandbox']);p=b.new_page(viewport={'width':1366,'height':930});errors=[];external=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('dialog',lambda d:d.accept() if d.type=='confirm' else d.dismiss())
    def route(r):
      if r.request.url.startswith((f'http://127.0.0.1:{server.server_port}/','data:','blob:')):return r.continue_()
      external.append(r.request.url);return r.abort()
    p.route('**/*',route);p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Studio && window.Concept796 && window.Quarter800 && window.PlanAnalytics82 && window.Solar82UI')
    q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
    p.locator('[data-act="go-concept796"]').click();p.locator('[data-c796-root]').wait_for()
    def btn(k):return p.locator(f'[data-c796-action="{k}"]')
    core=p.evaluate('JSON.stringify(state)')
    btn('quarter').click();btn('demo').click();p.locator('[data-c796-variant="2"]').wait_for(timeout=45000)
    cmp=p.locator('[data-c796-compare]')
    txt=cmp.text_content();assert 'Наземные стоянки' in txt and 'Проезды + подходы' in txt and 'Размещение за доступным контуром' in txt and 'Пересечение известного запрета' in txt,txt
    assert cmp.locator('tbody tr').count()>30
    p.locator('[data-c796-variant="1"]').click();assert 'Пятно зданий' in cmp.text_content()
    panel=p.locator('[data-c796-selection] .z82panel');panel.wait_for();panel.locator('[data-z82-select]').select_option('zone:zone-0')
    detail=panel.locator('.z82detail').inner_text();assert 'Затронутая размещённая геометрия' in detail and 'В том числе' in detail,detail
    assert 'не суммируются' in panel.inner_text()
    btn('solar').click();modal=p.locator('.solar82-dialog');modal.wait_for();modal.locator('[data-solar-date]').fill('2026-03-20');modal.locator('[data-solar-step]').select_option('30');modal.locator('[data-solar-grid]').select_option('25')
    modal.locator('[data-solar-confirm]').check();modal.locator('[data-solar-run]').click()
    modal.locator('.solar82-result').wait_for(timeout=45000);solar=modal.locator('[data-solar-output]').inner_text()
    assert 'Прямой свет на фактически размещённых площадках и во дворе' in solar and 'малая выборка' in solar,solar
    assert 'Не установлено' in solar or 'Точек (сетка / центр)' in solar,solar
    modal.locator('[data-solar-close]').click()
    assert p.evaluate('JSON.stringify(state)')==core
    for w in [390,768,1366]:
      p.set_viewport_size({'width':w,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
      assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
    assert not errors,errors
    b.close()
    print('PASS 0.83 live UI: quarter comparison, zone cards, solar facility summary, unchanged project, no runtime errors, 3 widths; external blocked',len(external))
finally: server.shutdown();server.server_close()
