"""Actual legacy GPZU input and current grouped intake, using no real data."""
import functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
    op={'headless':True,'args':['--no-sandbox']}
    if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
    b=pw.chromium.launch(**op);origin=f'http://127.0.0.1:{server.server_port}/';errors=[]
    p=b.new_page(viewport={'width':1366,'height':930})
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((origin,'data:','blob:')) else r.abort())
    p.on('pageerror',lambda e:errors.append(str(e)))
    decisions={'accept':False};dialogs=[]
    def respond(d):
        dialogs.append(d.message)
        (d.accept if decisions['accept'] else d.dismiss)()
    p.on('dialog',respond)
    p.goto(origin);p.wait_for_function('window.Studio && window.Intake781')
    q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=cad]').fill('69:40:0000000:53')
    q.locator('[data-work79-documents]').click()
    p.evaluate("Studio.go('gipland')")
    p.locator('#doc23Text').wait_for(state='attached')
    # The source contains a clear old issue date; no actual municipal/parcel data used.
    doc='Градостроительный план земельного участка\nГПЗУ № РФ-69-3-17-3-01-2022-0927\nКадастровый номер земельного участка: 69:40:0000000:53\nПлощадь земельного участка: 14000 м²\nДата выдачи 01.01.2022\nГородской округ город Тверь\n(муниципальный район или городской округ)'
    def visible_click(id):
        p.evaluate("(id)=>{let e=document.getElementById(id);for(let n=e;n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;}",id)
        p.locator('#'+id).click()
    p.evaluate("(v)=>{document.getElementById('doc23Text').value=v}",doc)
    before=p.evaluate('JSON.stringify(state)')
    visible_click('doc23Paste')
    assert len(dialogs)==1 and 'трёхлетний' in dialogs[0],dialogs
    assert p.evaluate('JSON.stringify(state)')==before
    assert 'отменён' in p.locator('#doc23Status').text_content()
    # Explicit accept yields source-bound preliminary data, not a normative confirmation.
    decisions['accept']=True
    p.evaluate("(v)=>{document.getElementById('doc23Text').value=v}",doc)
    visible_click('doc23Paste')
    assert p.evaluate('state.shared.land')==14000
    assert p.evaluate('state.gip.land.provenance.land.autoRead') is True
    # Another municipality of the same federal subject must not override state
    # via automatic pasted-text import or the manual acceptance list.
    p.evaluate("(v)=>{document.getElementById('doc23Text').value=v}",doc.replace('Городской округ город Тверь','Калининский муниципальный округ').replace('14000','14001'))
    snap=p.evaluate('JSON.stringify(state)');n=len(dialogs)
    visible_click('doc23Paste')
    assert p.evaluate('JSON.stringify(state)')==snap and len(dialogs)==n
    assert 'муниципальный профиль' in p.locator('#doc23Status').text_content()
    # Select a candidate from the last imported document explicitly.
    p.evaluate("()=>{const cards=[...document.querySelectorAll('#doc23Rows .doc44Card')];const card=cards.reverse().find(x=>x.innerText.includes('14001') || x.innerText.includes('14 001'));const box=card.querySelector('input');box.checked=true;box.dispatchEvent(new Event('change',{bubbles:true}));}")
    visible_click('doc23Apply')
    assert p.evaluate('JSON.stringify(state)')==snap and len(dialogs)==n
    assert 'муниципальный профиль' in p.locator('#doc23Status').text_content()
    assert not errors,errors
    print('PASS: historical paste cancel, confirm, wrong-city automatic and manual guards')
    b.close()
finally:
 server.shutdown();server.server_close()
