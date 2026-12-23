"""Browser regression: the real Studio entry, read-only help and what-if both modes."""
from pathlib import Path
import functools, http.server, os, re, threading
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1] / "dist"


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def get_project(page):
    return page.evaluate("""() => ({
        state: JSON.stringify(state),
        persisted: localStorage.getItem('demo0671-ng-local-v37-current')
    })""")


def main():
    server = http.server.ThreadingHTTPServer(
        ("127.0.0.1", 0), functools.partial(Handler, directory=str(ROOT))
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            options = {"headless": True, "args": ["--no-sandbox"]}
            if os.environ.get("CHROME_EXECUTABLE"):
                options["executable_path"] = os.environ["CHROME_EXECUTABLE"]
            browser = pw.chromium.launch(**options)
            page = browser.new_page(viewport={"width": 1500, "height": 1000})
            page.on("dialog", lambda d: d.accept())
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            page.wait_for_function("window.Studio && window.Help76")
            page.evaluate("Studio.setWorkView('legacy')")
            page.evaluate("Studio.go('wizard')")
            page.locator("#area27").fill("12000")
            page.locator("#name27").fill("Новый ЖК · тест справки")
            page.locator("#form27 button[type=submit]").click()
            page.evaluate("Studio.go('home')")
            expect(page.locator("#help76Open")).to_be_visible()
            expect(page.locator("#help76Balance")).to_be_visible()
            baseline = get_project(page)

            # Global search and dynamic result opens inside the actual page.
            page.locator("#help76Open").click()
            dialog = page.locator("#help76Dialog")
            expect(dialog).to_be_visible()
            page.locator("#help76Search").fill("Кз")
            results = page.locator("#help76Results")
            topic = results.get_by_role("button", name="Кз · коэффициент застройки", exact=True)
            if topic.count():
                topic.click()
            expect(results).to_contain_text("пятно зданий / площадь расчётного ЗУ")
            expect(results).to_contain_text("Известный предел")
            page.locator("#help76Search").fill("qqqqqqq")
            expect(results).to_contain_text("Не найдено")
            page.keyboard.press("Escape")
            expect(dialog).not_to_be_visible()
            assert get_project(page) == baseline
            print("PASS Help76 browser searchable context and unchanged project", flush=True)

            # Contextual question mark is generated from a real KPI/table label.
            context = page.locator("#help76Balance .h76quickhelp [data-h76help=kz]")
            expect(context).to_be_visible()
            context.click()
            expect(dialog).to_be_visible()
            expect(results).to_contain_text("Числитель")
            expect(results).to_contain_text("Площадь расчётного ЗУ")
            expect(results).to_contain_text("Расчётное отношение")
            expect(results).to_contain_text("Нет данных")
            print("PASS Help76 browser contextual metric via visible control", flush=True)

            # Full practice; explicit choices and checks, never touch workspace data.
            dialog.get_by_role("button", name="Учебный тур").click()
            page.locator("[name=h76area][value='18000']").check()
            page.locator("#h76tourNext").click()
            page.locator("[name=h76sample][value='2']").check()
            expect(dialog).to_contain_text("Квартиры · оценка")
            page.locator("#h76tourNext").click()
            expect(page.locator("#h76tourNext")).to_be_disabled()
            page.locator(".h76ack").check()
            page.locator("#h76tourNext").click()
            expect(dialog).to_contain_text("Подтверждённые ТУ")
            expect(page.locator("#h76tourNext")).to_be_disabled()
            page.locator(".h76ack").check()
            page.locator("#h76tourNext").click()
            expect(dialog).to_contain_text("не создавала и не сохраняла проект")
            page.locator("#h76tourNext").click()
            expect(dialog).not_to_be_visible()
            assert get_project(page) == baseline
            print("PASS Help76 browser full tutorial, input practice, acknowledgement gates, safe state", flush=True)

            # Temporary what-if changes update actual core but not app or storage.
            page.locator("#help76Balance .h76preview > summary").click()
            table = page.locator("#help76PreviewResults table")
            expect(table).to_be_visible()
            before = table.inner_text()
            page.locator("#help76PreviewForm input[name=avg]").fill("65")
            page.wait_for_function("(old) => document.querySelector('#help76PreviewResults table')?.innerText !== old && Boolean(document.querySelector('#help76PreviewResults table'))", arg=before)
            expect(page.locator("#help76PreviewStatus")).to_contain_text("Временная оценка")
            assert get_project(page) == baseline
            page.locator("#help76PreviewForm input[name=avg]").fill("")
            expect(page.locator("#help76PreviewStatus")).to_contain_text("Проверьте значения полей")
            expect(table).not_to_be_visible()
            page.locator("#help76PreviewForm .h76reset").click()
            expect(table).to_be_visible()
            assert get_project(page) == baseline
            print("PASS Help76 browser live what-if, invalid input, reset, no persistence", flush=True)

            # Change role via the actual UI and exercise the mobile dialog layout.
            page.locator("button[data-act=pro]").first.click()
            expect(page.locator("body")).to_have_class(re.compile(r"\bpro27\b"))
            expect(page.locator("#help76Open")).to_be_visible()
            page.locator("#help76Open").click()
            expect(dialog).to_be_visible()
            page.set_viewport_size({"width": 390, "height": 844})
            page.locator("#help76Search").fill("ТУ запрос лимит")
            expect(results).to_contain_text("Сети и ТУ")
            geometry = dialog.evaluate("(e) => ({width:e.getBoundingClientRect().width, viewport:innerWidth, scroll:e.scrollWidth, client:e.clientWidth})")
            assert geometry["width"] <= geometry["viewport"] + 1 and geometry["scroll"] <= geometry["client"] + 2, geometry
            page.keyboard.press("Escape")
            print("PASS Help76 browser engineer role and narrow-screen dialog", flush=True)
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
