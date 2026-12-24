"""0.79.2 end-user browser acceptance; synthetic inputs and real file controls.
Usage: python ng792-intake-browser.py TARGET [OUTPUT].
"""
import argparse, functools, http.server, json, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
def main():
    parser=argparse.ArgumentParser();parser.add_argument('target',type=Path,nargs='?',default=Path(__file__).resolve().parents[1]);parser.add_argument('out',type=Path,nargs='?',default=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng792-intake'))/'ng792-intake');arg=parser.parse_args()
    root=arg.target.resolve()/'dist';out=arg.out.resolve();out.mkdir(parents=True,exist_ok=True)
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
    errors=[];blocked=[];decisions={'accept':True};results=[]
    try:
        with sync_playwright() as pw:
            op={'headless':True,'args':['--no-sandbox']}
            if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
            b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1366,'height':930})
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('dialog',lambda d:d.accept() if decisions['accept'] else d.dismiss())
            def route(r):
                u=r.request.url
                if u.startswith(f'http://127.0.0.1:{s.server_port}/') or u.startswith(('data:','blob:')):r.continue_()
                else:blocked.append(u);r.abort()
            p.route('**/*',route)
            p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function('window.Studio && window.Intake781 && window.Work79')
            ver=p.evaluate('NGRelease.version')
            if not p.locator('.w792startSteps').count():raise RuntimeError('0.79.2 UI not present; use integrated checkout')
            q=p.locator('#work79QuickForm');q.locator('[name=cad]').fill('69:40:0000000:53')
            q.locator('[name=region]').select_option('tver')
            q.locator('[data-work79-documents]').click()
            p.evaluate("Studio.setWorkView('main'); Studio.go('home')")
            def open_intake():
                wrap=p.locator('#work792IntakeWrap');wrap.wait_for(state='attached')
                if wrap.get_attribute('open') is None:
                    if p.locator('[data-work792-intake-open]').count():p.locator('[data-work792-intake-open]').click()
                    else:wrap.locator(':scope>summary').click()
                p.locator('#i781Files').wait_for()
            open_intake()
            def upload(files):
                p.locator('#i781Files').set_input_files([{'name':name,'mimeType':'text/plain','buffer':content.encode()} for name,content in files])
                p.wait_for_function(f"document.querySelector('#i781Message').textContent.includes('Обработано документов: {len(files)}')")
            gpzu=('ГПЗУ контроль.txt','Кадастровый номер: 69:40:0000000:53\nПлощадь земельного участка: 10000 м²')
            tep=('ПЗУ контроль.txt','Общая площадь квартир;м²;5000\nКоличество квартир;шт.;100')
            before=p.evaluate('JSON.stringify(state)')
            upload([gpzu,tep])
            assert p.evaluate('JSON.stringify(state)')==before
            p.locator('select[data-i792-house]').select_option('0')
            p.locator('input[data-i792-bind="1"]').check()
            assert p.evaluate('JSON.stringify(state)')==before
            assert p.locator('[data-i792-choice]').count()>=3
            # Repeated confirm rejection must not change anything.
            p.locator('[data-i792-all]').click();decisions['accept']=False;p.locator('[data-i792-apply]').click();decisions['accept']=True
            assert p.evaluate('JSON.stringify(state)')==before
            # Explicitly accept and verify propagation through normal state/display.
            p.locator('[data-i792-all]').click();p.locator('[data-i792-apply]').click()
            p.wait_for_function('state.shared.land===10000 && state.houses[0].area===5000 && state.houses[0].apartments===100')
            results.append('apply confirmed GPZU + TEP yields 10000/5000/100; cancel preserved snapshot')
            applied=p.evaluate('JSON.stringify(state)')
            assert p.evaluate("state.intake792.records.some(r=>r.field==='area')&&state.intake792.records.some(r=>r.field==='apartments')")
            # The loaded sources cannot overwrite known values.
            open_intake();upload([gpzu,tep])
            if p.locator('input[data-i792-bind="1"]').count():p.locator('input[data-i792-bind="1"]').check()
            assert p.locator('[data-i792-choice]').count()==0
            assert p.evaluate('JSON.stringify(state)')==applied
            foreign=('ПЗУ чужого участка.txt','Кадастровый номер: 69:40:0000000:54\nОбщая площадь квартир;м²;9999\nКоличество квартир;шт.;999')
            upload([foreign]);assert p.locator('[data-i792-choice]').count()==0
            assert p.evaluate('JSON.stringify(state)')==applied
            # Make sure actual browser's localStorage/JSON persistence preserves the new provenance.
            p.reload();p.wait_for_function('window.Studio && window.Intake781')
            p.wait_for_function('state.shared.land===10000 && state.houses[0].area===5000 && state.houses[0].apartments===100')
            assert p.evaluate("state.intake792.records.some(r=>r.field==='area')")
            rows=p.evaluate("""async()=>{const a=NGSnapshot.rows([{variant:'Текущий',snapshot:state}]),blob=NGExcel.write({'Полные данные':a});const x=NGSnapshot.fromRows(await NGExcel.read(blob))[0].snapshot;return [x.shared.land,x.houses[0].area,x.houses[0].apartments,x.intake792.records.some(r=>r.field==='area')]}""")
            assert rows==[10000,5000,100,True],rows
            results.append('no overwrite, foreign cadastral number blocked, reload and real XLSX recovery')
            open_intake()
            for width in [320,390,600,768,1024,1366,1920]:
                p.set_viewport_size({'width':width,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
                assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),width
                for element in ['#work792IntakeWrap','#i792Review']:
                    box=p.locator(element).bounding_box();assert box and box['x']>=-3 and box['x']+box['width']<=width+3,(element,width,box)
                if width in [320,1366,1920]:p.locator('#work792IntakeWrap').screenshot(path=str(out/f'intake-{width}.png'),animations='disabled')
            assert not errors,errors
            # Record requested third-party URLs disabled by test without asserting no fonts/etc.
            results.append('layout width 320–1920; no JS exceptions')
            b.close();print('PASS 0.79.2 document UI',results)
    finally:
        s.shutdown();s.server_close()
        (out/'results.json').write_text(json.dumps({'version':locals().get('ver'),'results':results,'js_errors':errors,'external_blocked':blocked},ensure_ascii=False,indent=2))
if __name__=='__main__':main()
