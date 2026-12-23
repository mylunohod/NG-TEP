"""Integration browser regression for normative register (synthetic data only).
Run: python tests/norm80_79_browser.py (or pytest tests/norm80_79_browser.py).
Serves actual dist/ locally; blocks all third-party network requests.
"""
import contextlib
import functools
import http.server
import json
import os
from pathlib import Path
import threading
import unittest
from playwright.sync_api import sync_playwright, expect

HERE = Path(__file__).resolve().parent
DIST = Path(os.environ.get("TEP_DIST", str(HERE.parent / "dist")))

class SilentHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

@contextlib.contextmanager
def local_site():
    if not (DIST / "index.html").is_file():
        raise FileNotFoundError(f"dist/index.html not found: {DIST}")
    handler = functools.partial(SilentHandler, directory=str(DIST))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}"
    finally:
        server.shutdown()
        thread.join(timeout=3)
        server.server_close()

def pretty_page(page, url):
    page.goto(url + "/", wait_until="domcontentloaded")
    page.wait_for_function("() => !!window.Studio && !!window.Norm80UI && !!window.Norm80Engine")
    page.evaluate("Studio.go('norms')")
    expect(page.get_by_role("heading", name="Нормативная база и изменения")).to_be_visible(timeout=15000)

def state_snapshot(page):
    return page.evaluate("""() => ({current: JSON.stringify(state), saved: localStorage.getItem('ng-local-v37-current')})""")

def fill_candidate(page, *, title="<img src=x onerror=alert(1)> Учебный норматив"):
    ui = page.locator(".norm80")
    ui.locator("summary").filter(has_text="Добавить кандидат").click()
    form = ui.locator("details").filter(has_text="Добавить кандидат на проверку инженером")
    expect(form).to_have_count(1)
    expect(form).to_have_attribute("open", "")
    form.get_by_label("Название документа", exact=True).fill(title)
    form.get_by_label("Идентификатор акта (номер / ID)").fill("synthetic-norm80-test")
    form.get_by_label("Редакция / номер изменения").fill("Синтетика v1")
    form.get_by_label("Ссылка на официальную публикацию").fill("https://example.test/never-fetch")
    form.get_by_label("Дата публикации").fill("2025-01-01")
    form.get_by_label("Дата вступления в силу").fill("2025-02-01")
    form.get_by_label("Применяется ко всем муниципалитетам региона").check()
    form.get_by_label("Применяется ко всем зонам").check()
    form.get_by_label("Применяется ко всей этажности").check()
    form.get_by_label("Показатель", exact=True).select_option("kz_percent")
    form.get_by_label("Значение", exact=True).fill("30")
    form.get_by_label("Основание: пункт, таблица, страница").fill("Учебная таблица 1, строка 2")
    form.get_by_role("button", name="Сохранить кандидата на проверку").click()
    return form

def assert_layout(page, width):
    page.set_viewport_size({"width":width,"height":900})
    expect(page.locator(".norm80")).to_be_visible()
    result = page.locator(".norm80").evaluate("""el => {
      const bad=[...el.querySelectorAll('input,textarea,select,.n80-tile,.n80-card,.n80-btn')].filter(x=>{
        if(!x.getClientRects().length)return false;
        const b=x.getBoundingClientRect(),r=el.getBoundingClientRect();
        return b.right>r.right+2||b.left<r.left-2;
      });
      return {scroll:el.scrollWidth,client:el.clientWidth,over:bad.map(x=>x.tagName+':'+x.className)};
    }""")
    assert result["scroll"] <= result["client"] + 2, result
    assert not result["over"], result

class Norm80BrowserRegression(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.site = local_site()
        cls.url = cls.site.__enter__()
        cls.pw = sync_playwright().start()
        executable = os.environ.get("CHROME_EXECUTABLE") or os.environ.get("CHROMIUM_PATH")
        cls.browser = cls.pw.chromium.launch(headless=True, **({"executable_path": executable} if executable else {}))
    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.site.__exit__(None,None,None)

    def test_static_registry_separate_project_and_layout(self):
        context = self.browser.new_context(viewport={"width":1366,"height":900})
        try:
            page = context.new_page()
            page.set_default_timeout(10000)
            external_api=[]
            def intercept(route):
                url=route.request.url
                if url.startswith(self.url+"/"):
                    route.continue_()
                else:
                    if route.request.resource_type in ("fetch","xhr"):
                        external_api.append(url)
                    route.abort()
            page.route("**/*",intercept)
            pretty_page(page,self.url)
            expect(page.locator(".norm80 .n80-notice")).to_contain_text("Локальный журнал этого браузера")
            baseline=state_snapshot(page)
            form=fill_candidate(page)
            expect(form.locator(".n80-message")).to_contain_text("Кандидат сохранён")
            expect(page.locator(".norm80")).to_contain_text("Учебный норматив")
            self.assertEqual(page.locator(".norm80 img").count(),0)
            for width in (1366,390):
                assert_layout(page,width)
            page.get_by_label("Инженер / ФИО").fill("Учебный инженер")
            page.get_by_label("Основание решения").fill("Синтетическая проверка")
            page.get_by_text("Я сверил официальный документ",exact=False).click()
            page.get_by_role("button",name="Подтвердить в реестре").click()
            expect(page.locator(".norm80 .n80-entries")).to_contain_text("Решение: Подтверждено в реестре")
            self.assertEqual(state_snapshot(page),baseline)
            stored=page.evaluate("JSON.parse(localStorage.getItem('ng-norm80-register-v1'))")
            self.assertEqual(stored["history"][-1]["type"],"approved")
            self.assertEqual(stored["candidates"][0]["values"][0]["value"],30)
            self.assertEqual(external_api,[])
            page.reload(wait_until="domcontentloaded")
            page.wait_for_function("() => !!window.Studio")
            page.evaluate("Studio.go('norms')")
            expect(page.locator(".norm80 .n80-entries")).to_contain_text("Решение: Подтверждено в реестре")
        finally:
            context.close()

    def test_server_cas_nonce_and_monitor_no_external_calls(self):
        context=self.browser.new_context(viewport={"width":1366,"height":900})
        try:
            page=context.new_page()
            page.set_default_timeout(10000)
            saved={"revision":0,"registry":{"schemaVersion":1,"candidates":[],"history":[]}}
            events=[]
            def intercept(route):
                req=route.request
                if not req.url.startswith(self.url+"/"):
                    if req.resource_type in ("fetch","xhr"):
                        events.append("external-api")
                    return route.abort()
                path=req.url[len(self.url):]
                def send(data,status=200):
                    return route.fulfill(status=status,content_type="application/json",body=json.dumps(data))
                if path=="/api/session":
                    return send({"session":"synthetic-session"})
                if path=="/api/normregistry":
                    if req.method=="POST":
                        body=req.post_data_json
                        if req.headers.get("x-tep-session")!="synthetic-session" or body.get("baseRevision")!=saved["revision"]:
                            return send({"error":"Conflict"},409)
                        saved["revision"]+=1
                        saved["registry"]=body["registry"]
                        events.append("CAS")
                    return send(saved)
                if path in ("/api/normwatch","/api/normwatch/check"):
                    if path.endswith("check"):
                        if req.headers.get("x-tep-session")!="synthetic-session":
                            return send({"error":"Forbidden"},403)
                        events.append("watch")
                    return send({"sources":[],"candidates":[],"checking":False})
                return route.continue_()
            page.route("**/*",intercept)
            pretty_page(page,self.url)
            expect(page.locator(".norm80 .n80-notice")).to_contain_text("Общий серверный журнал")
            baseline=state_snapshot(page)
            fill_candidate(page,title="Учебный серверный документ")
            expect(page.locator(".norm80")).to_contain_text("Кандидат сохранён.")
            self.assertEqual(saved["revision"],1)
            self.assertEqual(saved["registry"]["history"][0]["type"],"staged")
            with page.expect_response(lambda response: response.url == self.url+"/api/normwatch/check"):
                page.get_by_role("button",name="Проверить источники").click()
            expect(page.locator(".norm80")).to_contain_text("Источники: 0")
            self.assertEqual(events,["CAS","watch"])
            self.assertIsNone(page.evaluate("localStorage.getItem('ng-norm80-register-v1')"))
            self.assertEqual(state_snapshot(page),baseline)
        finally:
            context.close()

if __name__=="__main__":
    unittest.main(verbosity=2)
