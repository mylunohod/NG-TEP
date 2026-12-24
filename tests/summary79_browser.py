"""Map disclosure visual regression matching the user's 1497px screenshot."""
import functools, http.server, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
WIDTHS=[1497,1576,1366,1024,768,600,390,320]
SEL='#atlas30 .cp46>details>summary, #atlas30 .dxf48>details>summary, #atlas30>#geo60Panel>summary, #atlas30>#geo76Panel>summary, #atlas30>#m30Settings>summary'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass

def main():
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            op={'headless':True,'args':['--no-sandbox']}
            if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
            b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1497,'height':892});err=[];p.on('pageerror',lambda e:err.append(str(e)));p.on('dialog',lambda d:d.accept())
            p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Work79 && window.Studio')
            form=p.locator('#work79QuickForm');form.locator('[name=region]').select_option('tver');form.locator('[name=area]').fill('13997');form.locator('button[type=submit]').click();p.locator('#work79Network').wait_for();p.locator('#work79Map button[data-act=go-map30]').click();p.locator('#atlas30').wait_for()
            rows=p.locator(SEL);assert rows.count()==8,rows.all_text_contents();before=p.evaluate('JSON.stringify(state)')
            for w in WIDTHS:
                p.set_viewport_size({'width':w,'height':892});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
                g=rows.evaluate_all('''els=>els.map(e=>{const s=getComputedStyle(e),m=getComputedStyle(e,'::before'),r=e.getBoundingClientRect();return {text:e.textContent,x:r.left,w:r.width,h:r.height,font:s.fontSize,weight:s.fontWeight,pl:s.paddingLeft,pt:s.paddingTop,pb:s.paddingBottom,marker:[m.content,m.width,m.height,m.left,m.top,m.transform],open:e.parentElement.open}})''')
                assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
                assert len(g)==8 and all(not x['open'] for x in g),g
                assert max(x['x'] for x in g)-min(x['x'] for x in g)<=1.5,(w,'left edges',g)
                for x in g:
                    assert x['font']=='14px' and x['weight']=='650' and x['pl']=='20px' and x['pt']==x['pb']=='12px',(w,x)
                    assert x['marker'][:4]==['""','9px','9px','0px'],(w,x)
                    assert x['marker'][5]==g[0]['marker'][5] and x['w']>0,(w,x)
                if w>=768:assert max(x['h'] for x in g)-min(x['h'] for x in g)<=1,(w,'row heights',g)
                if w in (1497,390) and os.environ.get('NG_VISUAL_OUT'):
                    out=Path(os.environ['NG_VISUAL_OUT']);out.mkdir(parents=True,exist_ok=True);p.locator('#atlas30').screenshot(path=str(out/f'summary79-map-{w}.png'))
                print(f'PASS summary79 map {w}px · 8 aligned disclosure rows',flush=True)
            p.set_viewport_size({'width':1497,'height':892})
            for row in rows.all():
                row.click();assert row.evaluate('e=>e.parentElement.open'),row.inner_text();assert row.evaluate('e=>getComputedStyle(e,"::before").transform')=='matrix(0, 1, -1, 0, 0, 0)';row.press('Enter');assert not row.evaluate('e=>e.parentElement.open')
            assert p.evaluate('JSON.stringify(state)')==before and not err,err
            # A second ordinary screen uses the shared marker, with legacy
            # custom/grid/tables protected by the scoped selectors.
            p.evaluate("Studio.go('home')");p.locator('#work79').wait_for();summ=p.locator('#work79 details>summary').first
            if summ.count():assert summ.evaluate('e=>getComputedStyle(e,"::before").width')=='9px'
            b.close();print('PASS summary79: 64 map alignment checks, click/keyboard and marker rotation; state unchanged')
    finally:server.shutdown();server.server_close()
if __name__=='__main__':main()
