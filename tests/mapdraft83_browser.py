"""Browser integration for pinned Terra Draw / real MapLibre adapter, synthetic
chart only. A no-WebGL runner is recorded as NOT exercising the optional map
editor, not treated as actual WebGL verification."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng-mapdraft83'))
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
def main():
    OUT.mkdir(parents=True,exist_ok=True)
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    errors=[];blocked=[]
    origin=f'http://127.0.0.1:{srv.server_port}/'
    try:
        with sync_playwright() as pw:
            op={'headless':True,'args':['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--disable-dev-shm-usage']}
            if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
            b=pw.chromium.launch(**op)
            p=b.new_page(viewport={'width':1366,'height':930},accept_downloads=True)
            p.on('pageerror',lambda e:errors.append(str(e)))
            def route(r):
                if r.request.url.startswith((origin,'data:','blob:')):r.continue_()
                else:blocked.append(r.request.url);r.abort('blockedbyclient')
            p.route('**/*',route);p.goto(origin);p.wait_for_function('window.Map30')
            capable=p.evaluate('()=>{const c=document.createElement("canvas"),g=c.getContext("webgl2");if(g)g.getExtension("WEBGL_lose_context")?.loseContext();return !!g}')
            if not capable:
                print('SKIP mapdraft83 real MapLibre adapter: WebGL not available; only pure/core tests applicable')
                b.close();return
            p.add_script_tag(url=origin+'vendor/terra83/terra-draw.umd.js')
            p.add_script_tag(url=origin+'vendor/terra83/terra-draw-maplibre-gl-adapter.umd.js')
            p.add_script_tag(url=origin+'mapdraft83.js')
            p.evaluate("""async()=>{const M=await import('./vendor/maplibre810/maplibre-gl.mjs');
            M.setWorkerUrl(new URL('./vendor/maplibre810/maplibre-gl-worker.mjs',document.baseURI).href);
            const el=document.createElement('div');el.id='draftQA';el.style='position:fixed;inset:30px;background:white;z-index:99999;overflow:auto;padding:20px;';document.body.appendChild(el);
            const chart=document.createElement('div');chart.id='draftChart';chart.style='width:750px;height:520px;position:relative';el.appendChild(chart);
            const map=new M.Map({container:chart,style:{version:8,sources:{},layers:[{id:'flat',type:'background',paint:{'background-color':'#f3f4f3'}}]},center:[35,56],zoom:16,attributionControl:false});
            await new Promise((ok,fail)=>{map.once('load',ok);map.once('error',fail)});
            const t=Map30.projection([35,56]),ref={georeferenced:true,frame:{bbox:[55.9,34.9,56.1,35.1]},toLocal:p=>{const [x,y]=t.in(p);return {x,y}}};
            window.qaDraftSource={type:'Synthetic parcel',geometry:[[1,2],[3,4]]};window.qaDraftMount=MapDraft83.mount({host:el,map,ref,currentRef:()=>ref,allowEdit:()=>true});window.qaDraftMap=map;
            }""")
            host=p.locator('#draftQA');host.locator('summary').click();host.locator('[data-md-start]').click()
            assert p.evaluate('qaDraftMount.active()')
            canvas=host.locator('#draftChart .maplibregl-canvas')
            # Close by clicking the starting vertex after drawing a rectangle.
            for x,y in [(220,160),(460,160),(460,340),(220,340),(220,160)]:
                canvas.click(position={'x':x,'y':y})
            source=p.evaluate('JSON.stringify(qaDraftSource)')
            with p.expect_download(timeout=10000) as info:
                host.locator('[data-md-export]').click()
            draft=json.loads(Path(info.value.path()).read_text())
            assert draft['metadata']['verified'] is False
            assert draft['features'][0]['properties']['previewOnly'] is True
            assert draft['features'][0]['properties']['estimatedAreaM2']>0
            assert p.evaluate('JSON.stringify(qaDraftSource)')==source
            host.screenshot(path=str(OUT/'mapdraft83-edit.png'),animations='disabled')
            host.locator('[data-md-select]').click();host.locator('[data-md-clear]').click()
            assert host.locator('[data-md-status]').inner_text()=='Черновики очищены.'
            host.locator('[data-md-stop]').click();assert not p.evaluate('qaDraftMount.active()')
            p.evaluate('qaDraftMount.destroy();qaDraftMap.remove()')
            assert not errors,errors;assert not blocked,blocked
            b.close()
            print('PASS mapdraft83 actual MapLibre adapter, draw polygon / export / select / clear / stop; no source mutation or network')
    finally:
        srv.shutdown();srv.server_close()
        (OUT/'mapdraft83.json').write_text(json.dumps({'errors':errors,'blockedThirdParty':blocked},ensure_ascii=False,indent=2))
if __name__=='__main__':main()
