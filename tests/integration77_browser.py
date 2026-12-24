"""Cross-module user entry points: no external AI/API, static-browser isolation."""
import functools
import http.server
import os
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]/"dist"
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass

def main():
    srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            opt={"headless":True,"args":["--no-sandbox"]}
            if os.environ.get("CHROME_EXECUTABLE"):opt["executable_path"]=os.environ["CHROME_EXECUTABLE"]
            browser=pw.chromium.launch(**opt)
            page=browser.new_page(viewport={"width":1500,"height":950},accept_downloads=True)
            errors=[];page.on("pageerror",lambda e: errors.append(str(e)))
            page.on("dialog",lambda d:d.accept())
            page.goto(f"http://127.0.0.1:{srv.server_port}/")
            page.wait_for_function("window.Studio && window.Layout77 && window.Quality77 && window.Econ77 && window.Envelope77 && window.Point77 && window.Server77")
            page.evaluate("Studio.setWorkView('legacy')")
            assert page.evaluate("NGRelease.version")=="0.79.4"
            page.evaluate("Studio.go('wizard')")
            page.locator("#area27").fill("8000")
            page.locator('#form27 button[type=submit]').click()
            page.evaluate("Studio.go('plot')")
            assert page.locator("#layout77Host").count()==0
            page.evaluate("Studio.go('ready53')")
            assert page.locator("#quality77Host").count()==0
            page.evaluate("Studio.go('reports')")
            panel=page.locator("#server77Host")
            panel.locator("summary").click()
            page.wait_for_function("document.querySelector('#server77Host .server77Status').textContent.length > 0")
            assert panel.locator('[data-s77=create]').is_disabled()
            page.locator('button[data-act=pro]').first.click()
            page.evaluate("Studio.go('ready53')")
            quality=page.locator("#quality77Host")
            quality.locator(".q77-summary").wait_for()
            snapshot=page.evaluate("JSON.stringify(state)")
            assert "Требуют уточнения" in quality.locator(".q77-summary").inner_text()
            quality.locator(".q77-refresh").click()
            with page.expect_download() as dl:quality.locator(".q77-export").click()
            assert dl.value.suggested_filename.endswith(".csv")
            quality.locator("section > details").nth(1).locator("summary").first.click()
            quality.locator('[name=model]').select_option("medium")
            quality.locator(".q77-compare").click()
            assert "Не определено" in quality.locator(".q77-model").inner_text()
            quality.locator("section > details").nth(2).locator("summary").first.click()
            quality.locator('[name=candidateName]').fill("АР тест")
            quality.locator('[name=candidateRevision]').fill("1, лист 1")
            quality.locator('[name=table]').fill("КН;Корпус;Секция;Этаж;Квартира;Площадь квартиры без летних, м2\n69:40:0000000:123;Дом 1;1;1;1;40\n69:40:0000000:123;Дом 1;1;1;1;41")
            quality.locator(".q77-import").click()
            page.wait_for_function("document.querySelector('.q77-msg').textContent.includes('блокирующие')")
            assert quality.locator('[name=candidateConfirmed]').is_disabled()
            assert page.evaluate("JSON.stringify(state)")==snapshot
            page.evaluate("Studio.go('plot')")
            env=page.locator("#envelope77")
            env.locator(":scope > summary").click()
            snap_env=page.evaluate("JSON.stringify(state)")
            for k,v in [("land","8000"),("footprint","1600"),("above","8"),("below","0"),("nonres","1"),("technical","0"),("livingHeight","3"),("nonresHeight","4"),("roof","0"),("housingEff","75")]:
                env.locator('[name='+k+']').fill(v)
            env.locator(".e77-run").click()
            assert "12800" in "".join(env.locator(".e77-kpis").inner_text().split())
            env.locator('[name=footprintMode]').select_option('percent')
            env.locator('[name=coverage]').fill('20')
            env.locator(".e77-run").click()
            assert "12800" in "".join(env.locator(".e77-kpis").inner_text().split())
            with page.expect_download() as dl:env.locator(".e77-export").click()
            assert dl.value.suggested_filename.endswith(".csv")
            assert page.evaluate("JSON.stringify(state)")==snap_env
            layout=page.locator("#layout77Host")
            layout.locator("details > summary").first.click()
            snapshot=page.evaluate("JSON.stringify(state)")
            layout.locator("[data-l77demo]").click()
            layout.locator(".layout77-scheme").first.wait_for(timeout=30000)
            assert "УЧЕБНЫЕ ДАННЫЕ" in layout.inner_text()
            assert page.evaluate("JSON.stringify(state)")==snapshot
            page.evaluate("Studio.go('map30')")
            page.locator("#point77Panel summary").click()
            page.locator("#point77Lat").fill("56")
            page.locator("#point77Lon").fill("35")
            assert page.locator("#point77Find").is_disabled()
            page.evaluate("Studio.go('economic')")
            econ=page.locator("#econ77Host")
            econ.locator("#econ77Sensitivity").wait_for()
            snapshot=page.evaluate("JSON.stringify(state)")
            econ.locator("#econ77Sensitivity summary").click()
            econ.locator('[data-e77shift=sales]').fill("10")
            page.wait_for_timeout(500)
            assert "Нет данных" in econ.locator("#econ77SensResult").inner_text() or "Нет расчётного варианта" in econ.locator("#econ77SensResult").inner_text()
            with page.expect_download() as dl:econ.locator("#econ77Excel").click()
            assert dl.value.suggested_filename.endswith(".xlsx")
            assert page.evaluate("JSON.stringify(state)")==snapshot
            page.set_viewport_size({"width":920,"height":750})
            page.evaluate("Studio.go('ready53')")
            assert page.locator("#quality77Host").is_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 4")
            assert not errors,errors
            browser.close()
            print("PASS integration77: manager/engineer, unavailable static server, diagnostics, draft import/model/layout/economy, local-only state, CSV/Excel, narrow screen")
    finally:
        srv.shutdown();srv.server_close()
if __name__=="__main__":main()
