"""Gas controls through the same browser HTML as the user; synthetic data only."""
import functools
import http.server
import os
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]/'dist'
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass

def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            opts={'headless':True,'args':['--no-sandbox']}
            if os.environ.get('CHROME_EXECUTABLE'):
                opts['executable_path']=os.environ['CHROME_EXECUTABLE']
            b=pw.chromium.launch(**opts)
            p=b.new_page(viewport={'width':1500,'height':1000})
            p.set_default_timeout(10000)
            errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('dialog',lambda d:d.accept())
            p.goto(f'http://127.0.0.1:{srv.server_port}/')
            p.wait_for_function('window.Studio && window.EngineeringUI')
            p.locator('#work79QuickForm [name=region]').select_option('tver')
            p.locator('#work79QuickForm [name=area]').fill('12000')
            p.locator('#work79QuickForm button[type=submit]').click()
            p.locator('#work79Network').wait_for()
            p.evaluate("Studio.go('gipeng')")
            p.locator('[data-rso-act=detail]').click()
            p.locator('#eng21Advanced[open]').wait_for()
            p.locator('#eng19Add').click()
            gas=p.locator('#eng19Entries details').filter(has_text='Газ · внутренние сети жилья').last
            gas.locator('summary').click()
            def select(k,v): gas.locator(f'[data-en19="{k}"]').select_option(v)
            def fill(k,v): gas.locator(f'[data-en19="{k}"]').fill(v)
            select('gasMode','auto');select('gasOk','yes')
            index=gas.locator('[data-en19=gasMode]').get_attribute('data-idx')
            source=p.locator('#eng19Entries details').filter(has_text='ДУ / ПД и газ · расчётные данные').filter(has=p.locator(f'[data-en19=gasRef][data-idx="{index}"]'))
            source.locator('summary').click()
            source.locator(f'[data-en19=gasRef][data-idx="{index}"]').fill('Синтетические паспорта')
            select('gasType','4h');fill('gasCount','100');fill('gasRate','3')
            fill('boilerCount','100');fill('boilerRate','2')
            index=gas.locator('[data-en19=gasMode]').get_attribute('data-idx')
            result=p.locator('#eng19r'+index)
            assert 'Повторно проверьте' in result.inner_text()
            select('gasRelation','two-circuit');fill('gasRelationRef','Синтетическая схема')
            assert '188,5' in result.inner_text() or '188.5' in result.inner_text()
            assert 'А.4' in result.inner_text()
            evidence=p.evaluate("""async () => { const original=state.gip.normative.entries.at(-1), reports=EngineeringUI.sheets(), check=Object.values(reports).some(rows=>rows.some(row=>row[1]?.includes?.('Основание схемы')&&row[2]==='Синтетическая схема')); const records=[{variant:'Текущий',snapshot:state}]; const blob=NGExcel.write({'Полные данные':NGSnapshot.rows(records),...reports}); const restored=NGSnapshot.fromRows(await NGExcel.read(blob))[0].snapshot.gip.normative.entries.at(-1); return {check,relation:restored.gasRelation,ref:restored.gasRelationRef,value:Engineering19.gasDemand(restored).value}; }""")
            assert evidence=={'check':True,'relation':'two-circuit','ref':'Синтетическая схема','value':188.5},evidence
            select('gasRelation','separate')
            assert '225,5' in result.inner_text() or '225.5' in result.inner_text()
            select('gasRelation','two-circuit');fill('gasCount','101');fill('boilerCount','101')
            assert 'предварительная оценка' in result.inner_text()
            assert not errors,errors
            b.close()
            print('PASS gas browser: explicit composition, 188.5 vs 225.5 and estimate')
    finally:
        srv.shutdown()
if __name__=='__main__': main()
