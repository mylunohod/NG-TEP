"""KRT78: user entry point, isolated opt-in draft, export, and project replacement."""
import functools
import http.server
import os
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "dist"


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def main():
    srv = http.server.ThreadingHTTPServer(
        ("127.0.0.1", 0), functools.partial(Handler, directory=str(ROOT))
    )
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            opt = {"headless": True, "args": ["--no-sandbox"]}
            if os.environ.get("CHROME_EXECUTABLE"):
                opt["executable_path"] = os.environ["CHROME_EXECUTABLE"]
            browser = pw.chromium.launch(**opt)
            page = browser.new_page(viewport={"width": 1500, "height": 950}, accept_downloads=True)
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("dialog", lambda d: d.accept())
            page.goto(f"http://127.0.0.1:{srv.server_port}/")
            page.wait_for_function("window.Studio && window.Krt78 && window.Economy75")
            page.evaluate("Studio.setWorkView('legacy')")
            # Start first project through the visible wizard.
            page.evaluate("Studio.go('wizard')")
            page.locator("#name27").fill("КРТ проверка А")
            page.locator("#area27").fill("12000")
            page.locator('#form27 button[type=submit]').click()
            page.locator("button[data-act=pro]").first.click()
            page.evaluate("Studio.go('economic')")
            host = page.locator("#krt78Host")
            host.locator(".k78-enable").wait_for()
            snapshot = page.evaluate("JSON.stringify(state)")
            assert not host.locator(".k78-enable").is_checked()
            assert not host.locator(".k78-panel").is_visible()
            host.locator(".k78-enable").check()
            assert host.locator(".k78-panel").is_visible()
            for k, v in [
                ("common-existing", "5000"),
                ("common-demolished", "3000"),
                ("common-source", "Учебная опись; один контур и метод; лист 1"),
                ("case0-onsite", "1000"),
                ("case0-source", "Учебная сверка"),
            ]:
                host.locator(f'[name="{k}"]').fill(v)
            host.locator('[name="common-compatible"]').check()
            host.locator('[name="case0-saleBasis"]').select_option("gross")
            host.locator('[name="case0-sameSaleMethod"]').check()
            host.locator(".k78-copy").click()
            host.locator('[name="case1-index"]').select_option("2")
            host.locator(".k78-run").click()
            key = host.locator(".k78-results tr").filter(has_text="Сохраняемая часть")
            assert "2000" in "".join(key.inner_text().split()), key.inner_text()
            assert not host.locator('[name="case1-costScope"]').is_checked()
            # Same state / repeated render must preserve the draft.
            page.evaluate("Studio.go('economic')")
            assert host.locator('[name="common-existing"]').input_value() == "5000"
            with page.expect_download() as downloaded:
                host.locator(".k78-export").click()
            assert downloaded.value.suggested_filename.endswith(".csv")
            contents = Path(downloaded.value.path()).read_text(encoding="utf-8-sig")
            assert "База" in contents and "Вариант" in contents and "Сохраняемая часть" in contents
            assert page.evaluate("JSON.stringify(state)") == snapshot
            # Actual user operation: create a different named project, which replaces state.
            page.locator("button[data-act=new]").first.click()
            page.locator("#name27").fill("КРТ проверка Б")
            page.locator("#area27").fill("16000")
            page.locator('#form27 button[type=submit]').click()
            page.evaluate("Studio.go('economic')")
            host.locator(".k78-enable").wait_for()
            assert not host.locator(".k78-enable").is_checked()
            assert not host.locator(".k78-panel").is_visible()
            host.locator(".k78-enable").check()
            assert host.locator('[name="common-existing"]').input_value() == ""
            assert "Учебная опись" not in host.inner_text()
            assert "2000" not in host.locator(".k78-results tr").filter(has_text="Сохраняемая часть").inner_text()
            assert "КРТ проверка Б" in page.evaluate("state.opt.name")
            assert not errors, errors
            browser.close()
            print("PASS KRT78 browser: real economy entry, opt-in, balance, CSV, immutable state, second project remount")
    finally:
        srv.shutdown()


if __name__ == "__main__":
    main()
