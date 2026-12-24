"""Actual MapLibre WebGL rendering, explicit mock raster, local import and public gate."""
import functools,http.server,json,os,threading,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng810'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
# Plain synthetic 1px image, not map data or external traffic.
PIXEL=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==')
fixture="""()=>{const map={cad:'69:99:9999999:999999999987',source:'Синтетический контроль WGS84',origin:[-20,40],region:'tver',polys:[[Layout75.rect(0,0,120,100)]],zones:[{name:'Контрольный запрет',kind:'zouit',mode:'foot',polys:[[Layout75.rect(0,0,15,100)]]}],opt:{...Map30.defaults,setback:3,kz:25,limit:10},coverageIncomplete:false};const x={opt:{name:'Учебный проект',region:'tver',scope:'shared',contour:'lot',stage:'pd'},shared:{land:12000},houses:[{name:'Дом 1',method:'direct'}],gip:{land:{cad:map.cad,land:12000}},maps30:[structuredClone(map)],review34:{sources:[],layers:'reviewed',useGeometry:true,layerProof:'Синтетический контроль',geometryStamp:Review34.mapStamp(map)}};x.maps30[0]=Zone57.decide(x.maps30[0],0,{status:'ban',scope:'building',confirmed:true,doc:'Учебный документ',date:'2025-01-01',clause:'Раздел условный',note:'Учебный запрет'},{context:Zone57.projectContext(x)});x.review34.geometryStamp=Review34.mapStamp(x.maps30[0]);x.review34.geometryContext=Review34.context(x);for(const [key,value] of [['kz','25'],['kpd','1.5'],['floors','7'],['vri','yes']])x.review34.sources.push({key,value,doc:'Учебный документ',edition:'Дата условна',clause:'Раздел условный',scope:'Учебная применимость',decision:'applies',context:Review34.context(x)});const p=Quarter800.build(x,Quarter800.demoInput);window.__m810={project:x,plan:p};}"""
try:
 with sync_playwright() as pw:
    opts={'headless':True,'args':['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--disable-dev-shm-usage']}
    if os.environ.get('CHROME_EXECUTABLE'):opts['executable_path']=os.environ['CHROME_EXECUTABLE']
    b=pw.chromium.launch(**opts)
    p=b.new_page(viewport={'width':1366,'height':930});calls=[];unexpected=[];errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    origin=f'http://127.0.0.1:{server.server_port}/'
    def route(r):
      if r.request.url.startswith((origin,'data:','blob:')):return r.continue_()
      if r.request.url.startswith('https://tile.openstreetmap.org/') and r.request.url.endswith('.png'):
        calls.append(r.request.url)
        return r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*','Cache-Control':'public, max-age=604800'},content_type='image/png',body=PIXEL)
      unexpected.append(r.request.url);return r.abort()
    p.route('**/*',route);p.goto(origin);p.wait_for_function('window.Map810 && window.Quarter800 && window.Map30')
    # First a public-like synthetic preview: no real map, no tile controls.
    p.evaluate("""()=>{const m=document.createElement('meta');m.name='ng-public-demo';m.content='true';document.head.append(m);const h=document.createElement('div');h.id='map810fixture';h.style='width:95%;margin:16px auto';document.body.appendChild(h);const q=Quarter800.build({},Quarter800.demoInput,{demo:true});window.__mh=Map810.mount(h,{scene:Quarter800.scene(q),plan:q.basePlan,projectState:{},world:Context799UI.demoWorld(Quarter800.scene(q))});}""")
    host=p.locator('#map810fixture')
    capable=p.evaluate('()=>{const c=document.createElement("canvas");const gl=c.getContext("webgl2");if(gl)gl.getExtension("WEBGL_lose_context")?.loseContext();return !!gl}')
    if not capable:
      host.locator('.m810map svg').wait_for(timeout=30000)
      assert not host.locator('[data-map810-tiles]').is_visible() and host.locator('[data-map810-top]').is_disabled() and host.locator('[data-map810-3d]').is_disabled() and host.locator('[data-map810-fit]').is_disabled() and not calls and not unexpected and not errors
      host.screenshot(path=str(OUT/'map810-fallback.png'),animations='disabled')
      b.close();print('PASS MapLibre no-WebGL fallback: actual 2D plan and network blocked; WebGL rendering not available')
      raise SystemExit(0)
    host.locator('.maplibregl-canvas').wait_for(timeout=30000)
    p.wait_for_function("document.querySelector('#map810fixture [data-map810-status]').textContent.includes('Внешних запросов нет.')",timeout=30000)
    assert not host.locator('[data-map810-tiles]').is_visible() and len(calls)==0
    host.locator('[data-map810-top]').click();host.locator('[data-map810-3d]').click()
    for w in [390,768,1366]:
      p.set_viewport_size({'width':w,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
      assert host.locator('.maplibregl-canvas').bounding_box()['width']>0
      assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
    host.screenshot(path=str(OUT/'map810-local.png'),animations='disabled')
    p.evaluate("""()=>{__mh.destroy();document.querySelector('meta[name=ng-public-demo]').remove();}""")
    p.evaluate(fixture)
    stored=p.evaluate('JSON.stringify(__m810.project)')
    p.evaluate("""()=>{const t=__m810;window.__mh=Map810.mount(document.querySelector('#map810fixture'),{scene:Quarter800.scene(t.plan),plan:t.plan.basePlan,projectState:t.project});}""")
    host.locator('[data-map810-tiles]').wait_for(timeout=30000);assert len(calls)==0
    host.locator('[data-map810-tiles]').click()
    p.wait_for_function("document.querySelector('#map810fixture [data-map810-tiles]').textContent.includes('Скрыть')")
    p.wait_for_timeout(1200)
    assert calls and all('?' not in x and '69:' not in x for x in calls),calls
    host.locator('[data-map810-tiles]').click()
    assert p.evaluate('JSON.stringify(__m810.project)')==stored
    # The offline import is read-only and uses the exact verified frame.
    host.locator('.m810import summary').click()
    raw=p.evaluate("""()=>{const t=Map30.projection(__m810.plan.context.map.origin),geo=(x,y)=>{const a=t.out([x,y]);return {lat:a[1],lon:a[0]}};return {elements:[{id:12,type:'way',tags:{building:'yes',height:'12',name:'private-name'},geometry:[[130,0],[140,0],[140,10],[130,10],[130,0]].map(([x,y])=>geo(x,y))}]};}""")
    host.locator('[data-map810-import]').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(raw).encode()})
    p.wait_for_function("document.querySelector('#map810fixture [data-map810-status]').textContent.includes('Импортировано: здания 1')")
    host.locator('[data-map810-clear]').click()
    assert p.evaluate('JSON.stringify(__m810.project)')==stored
    assert not unexpected,unexpected
    assert not errors,errors
    p.evaluate('__mh.destroy()')
    b.close()
    print('PASS MapLibre WebGL visual preview, 3 widths, local public gate, verified WGS84, explicit mocked raster, offline import, no project mutation')
finally:
 server.shutdown();server.server_close()
