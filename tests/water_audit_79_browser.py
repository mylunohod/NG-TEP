import functools,threading,http.server,sys,os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'dist'
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  opts={'headless':True,'args':['--no-sandbox']}
  if os.environ.get('CHROME_EXECUTABLE'):opts['executable_path']=os.environ['CHROME_EXECUTABLE']
  b=pw.chromium.launch(**opts);p=b.new_page(viewport={'width':1497,'height':942});err=[];p.on('pageerror',lambda e:err.append(str(e)));p.goto(f'http://127.0.0.1:{srv.server_port}/');p.wait_for_function('window.RSOUI && window.Studio')
  p.locator('#work79QuickForm [name=region]').select_option('tver');p.locator('#work79QuickForm [name=area]').fill('10000');p.locator('#work79QuickForm [name=cad]').fill('69:99:9999999:10');p.locator('#work79QuickForm button[type=submit]').click();p.locator('#work79Network').wait_for();p.locator('#ng27 button[data-act=pro]').click()
  p.evaluate('''()=>{state.houses=[{...state.houses[0],name:'Учебный дом',method:'direct',area:25000,gfa:33000,apartments:225,population:447,footprint:4000}];let q=RSOEngine.empty();q.systems.water={mode:'mix56',hotScheme:'local',water56:[{k:'housing',name:'МКД',source:'СП 30 А.2 стр.77',U:447,Nt:500,Nc:500,Nh:400,dt:180,dc:110,dh:70,st:.3,sc:.2,sh:.2,ht:1,hc:5.1,hh:6.5,qt:300,qc:200,qh:200}],mixConfirmed56:'yes',irr:0,basis:'Учебный расчёт',org:'Учебный водоканал',point:'Учебный ввод'};q.systems.sewer={mode:'auto',loss:0,import:0};q.systems.water.mixStamp56=RSOEngine.mixStamp(state,q);state.rso32={profiles:[q],active:0};RSOUI.jump('water','calc')}''')
  print('URL',p.url);print(p.locator('#rsoParams').inner_text()[:250]); body=p.locator('body').inner_text(); print('\n'.join(x for x in body.splitlines() if 'максимум' in x.lower() or 'меньше отдельной' in x or 'расчётный лист' in x.lower())[:1600]);
  assert 'меньше отдельной ХВС/ГВС' in body; assert not err,err
  print('PASS UI: ошибка физического баланса видна в карточке ВК; приложение загружено из patched dist; ошибок JS нет.');b.close()
finally:srv.shutdown();srv.server_close()
