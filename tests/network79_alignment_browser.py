"""Verify engineering dashboard table compactness and equal action text edges."""
import functools, http.server, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
WIDTHS=[1920,1576,1497,1366,1081,1024,768,600,390,320]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass

def main():
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            op={'headless':True,'args':['--no-sandbox']}
            if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
            b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1497,'height':942});err=[];p.on('pageerror',lambda e:err.append(str(e)));p.on('dialog',lambda d:d.accept())
            p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Work79 && window.Studio')
            form=p.locator('#work79QuickForm');form.locator('[name=region]').select_option('tver');form.locator('[name=area]').fill('13997');form.locator('[name=cad]').fill('69:99:9999999:10');form.locator('button[type=submit]').click();p.locator('#work79Network').wait_for()
            before=p.evaluate('JSON.stringify(state)');assert p.locator('#work79Network .w79netDetails').count()==0
            assert p.locator('#work79Network thead th').all_text_contents()==['Направление','Расчётная потребность','Запрос в РСО','Статус']
            assert p.locator('#work79Network [data-work79-tu]').count()==0
            assert p.locator('#work79Network [data-work79-tu-receipt=missing]').count()==8
            p.locator('#ng27 button[data-act=pro]').click();p.locator('#work79Network .w79netDetails').first.wait_for();assert p.locator('#work79Network .w79netDetails').count()==8
            assert p.locator('#work79Network thead th').all_text_contents()==['Направление','Расчётная потребность','Запрос в РСО','Статус','Сверка']
            for w in WIDTHS:
                p.set_viewport_size({'width':w,'height':942});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
                g=p.locator('#work79Network .w79netDetails').evaluate_all('''els=>els.map(e=>{const r=x=>{const y=x.getBoundingClientRect();return {x:y.left,y:y.top,right:y.right,bottom:y.bottom,h:y.height,w:y.width}};const a=e.querySelector('button'),s=e.querySelector('summary'),d=e.querySelector('details');const text=x=>{const q=document.createRange();q.selectNode(x.firstChild);return r(q)};return {cell:r(e),row:r(e.parentElement),button:r(a),summary:r(s),aText:text(a),sText:text(s),marker:getComputedStyle(s,'::before').width,open:d.open}})''')
                assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
                assert len(g)==8 and all(not x['open'] for x in g),g
                for x in g:
                    assert abs(x['aText']['x']-x['sText']['x'])<=1.5,(w,'text start',x)
                    assert abs(x['button']['x']-x['summary']['x'])<=1.5,(w,'controls start',x)
                    assert x['button']['bottom']<=x['summary']['y']+1 and x['summary']['y']-x['button']['bottom']<=2,(w,'extra gap',x)
                    assert x['marker']=='9px' and x['aText']['right']<=x['cell']['right']+2 and x['sText']['right']<=x['cell']['right']+2,(w,'clipped text',x)
                    if w>=1081:assert x['row']['h']<=82,(w,'row too high',x)
                assert max(x['aText']['x'] for x in g)-min(x['aText']['x'] for x in g)<=1.5,(w,'column',g)
                if w>=1081:assert max(x['row']['h'] for x in g)-min(x['row']['h'] for x in g)<=2,(w,'row heights',g)
                if w in (1497,1081,390) and os.environ.get('NG_VISUAL_OUT'):
                    out=Path(os.environ['NG_VISUAL_OUT']);out.mkdir(parents=True,exist_ok=True);p.locator('#work79Network').screenshot(path=str(out/f'network79-engineer-{w}.png'))
                print(f'PASS network79 engineer {w}px · 8 aligned action pairs · max row {max(x["row"]["h"] for x in g):.1f}px',flush=True)
            p.set_viewport_size({'width':1497,'height':942});details=p.locator('#work79Network .w79netDetails>details');assert details.count()==8
            for d in details.all():
                su=d.locator('summary');su.click();assert d.evaluate('x=>x.open');assert len(d.inner_text())>len('Источник');su.press('Enter');assert not d.evaluate('x=>x.open')
            # Actual user-facing action remains linked to the network calculations.
            assert p.evaluate('JSON.stringify(state)')==before
            p.locator('#work79Network .w79netDetails>button').first.click();assert not p.locator('#work79Network').is_visible();assert p.evaluate('JSON.stringify(state)')==before
            p.evaluate("Studio.go('home')");p.locator('#work79Network').wait_for();p.locator('#ng27 button[data-act=boss]').click();p.locator('#work79Network').wait_for();assert p.locator('#work79Network .w79netDetails').count()==0 and p.evaluate('JSON.stringify(state)')==before
            assert not err,err;b.close();print('PASS network79: 80 aligned action pairs, compact rows, source toggles, calculation link, manager/engineer, immutable data')
    finally:server.shutdown();server.server_close()
if __name__=='__main__':main()

