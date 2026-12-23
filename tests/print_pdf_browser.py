"""Render reports through the application's own buttons, then inspect PDF page geometry."""
import functools
import http.server
import os
from pathlib import Path
import tempfile
import threading
import fitz
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "dist"


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def render(page, group, choice):
    page.evaluate('Studio.go("reports")')
    select = page.locator(f'#report68-{group}')
    if select.evaluate('el => el.tagName') == 'SELECT':
        select.select_option(choice)
    else:
        assert select.input_value() == choice
    page.locator(f'button[data-group="{group}"]').click()
    assert len(page.locator('#printReport').text_content().strip()) > 100, choice


def inspect_pdf(path, fmt, choice):
    doc = fitz.open(path)
    expected = {"A4": (595.28, 841.89), "A3": (841.89, 1190.55)}[fmt]
    assert 1 <= len(doc) <= 50, (choice, len(doc))
    for i, pg in enumerate(doc):
        assert abs(pg.rect.width - expected[0]) < 3 and abs(pg.rect.height - expected[1]) < 3, (fmt, pg.rect)
        words = pg.get_text("words")
        assert words, (choice, fmt, i, "blank page")
        assert min(w[0] for w in words) >= 15, (choice, fmt, i, "left clipping")
        assert max(w[2] for w in words) <= pg.rect.width-15, (choice, fmt, i, "right clipping")
        assert min(w[1] for w in words) >= 8 and max(w[3] for w in words) <= pg.rect.height-8, (choice, fmt, i, "vertical clipping")
        if choice == "report65":
            # Drawing extents capture the actual tables rather than just short text in cells.
            rects = [x["rect"] for x in pg.get_drawings() if x["rect"].width > pg.rect.width * .65]
            assert rects, (fmt, i, "missing full-width report table")
            widest = max(rects, key=lambda x:x.width)
            assert widest.width >= pg.rect.width * .82, (fmt, i, widest)
            assert abs(widest.x0 - (pg.rect.width-widest.x1)) < 12, (fmt, i, "asymmetric margins", widest)
    if choice == "report65":
        assert len(doc) == 2, (fmt, len(doc))
        assert "Паспорт земельного участка" in doc[0].get_text()
        assert "Инженерные сети и риски" in doc[1].get_text()
    print(f"PASS PDF {fmt} {choice}: {len(doc)} pages, physical size, text bounds" + (", symmetric table margins" if choice=="report65" else ""), flush=True)


def main():
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
            options = {"headless": True, "args": ["--no-sandbox"]}
            if os.environ.get("CHROME_EXECUTABLE"):
                options["executable_path"] = os.environ["CHROME_EXECUTABLE"]
            browser = pw.chromium.launch(**options)
            page = browser.new_page(viewport={"width": 1500, "height": 1000})
            page.on("dialog", lambda d: d.accept())
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            page.wait_for_function("window.Studio && window.Report65")
            page.evaluate("Studio.setWorkView('legacy')")
            page.evaluate("window.print=()=>{}; Studio.go('wizard')")
            page.locator("#area27").fill("12000")
            page.locator("#name27").fill("Новый ЖК · тест печати")
            page.locator("#form27 button[type=submit]").click()
            page.evaluate("Studio.go('reports')")
            page.locator("button[data-act=pro]").first.click()
            cases = [("founder","report65"),("founder","one"),("founder","d35pdf"),
                     ("plot","review34pdf"),("engineering","long"),("engineering","report65gip"),
                     ("engineering","print-all"),("engineering","print-passport")]
            for group, choice in cases:
                for fmt in ("A4", "A3"):
                    render(page, group, choice)
                    outfile=Path(tmp)/f"{choice}-{fmt}.pdf"
                    page.pdf(path=outfile, format=fmt, prefer_css_page_size=True, print_background=True)
                    inspect_pdf(outfile, fmt, choice)
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
