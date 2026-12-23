"""Browser smoke test for the independent Geo76 workbench, no real parcel data."""
import functools
import http.server
import json
import os
import re
from pathlib import Path
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "dist"


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def sample_xml(cad, offset=0, area=10000, crs="МСК-69, зона 2"):
    points = [(6200000, 500000 + offset), (6200000, 500100 + offset),
              (6200100, 500100 + offset), (6200100, 500000 + offset),
              (6200000, 500000 + offset)]
    ordinates = "".join(
        f"<ordinate><ord_nmb>{i+1}</ord_nmb><x>{x}</x><y>{y}</y></ordinate>"
        for i, (x, y) in enumerate(points)
    )
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<extract_about_property_land><land_record><object><common_data>
<cad_number>{cad}</cad_number></common_data></object><params><area><value>{area}</value></area></params>
<contours><contour><entity_spatial><sk_id>{crs}</sk_id>
<spatials_elements><spatial_element><ordinates>{ordinates}</ordinates></spatial_element></spatials_elements>
</entity_spatial></contour></contours></land_record></extract_about_property_land>"""


def main():
    server = http.server.ThreadingHTTPServer(
        ("127.0.0.1", 0), functools.partial(Handler, directory=str(ROOT))
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
            options = {"headless": True, "args": ["--no-sandbox"]}
            if os.environ.get("CHROME_EXECUTABLE"):
                options["executable_path"] = os.environ["CHROME_EXECUTABLE"]
            browser = pw.chromium.launch(**options)
            page = browser.new_page(viewport={"width": 1500, "height": 900}, accept_downloads=True)
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            page.wait_for_function("window.Studio && window.Geo76")
            page.evaluate("Studio.setWorkView('legacy')")
            page.evaluate("Studio.go('map30')")
            panel = page.locator("#geo76Panel")
            panel.wait_for(state="visible")
            panel.locator("summary").first.click()
            before = page.evaluate("JSON.stringify(state)")
            page.locator("#geo76-example").click()
            assert "Карта, состояние проверок и проект не изменены" in page.locator("#geo76-status").inner_text()
            assert "13600" in re.sub(r"\s+", "", page.locator(".geo76-stats").inner_text())
            assert page.locator("#geo76-json").is_disabled()
            assert page.locator("#geo76-dxf").is_disabled()
            assert page.evaluate("JSON.stringify(state)") == before
            with page.expect_download() as download:
                page.locator("#geo76-csv").click()
            csv_path = Path(tmp) / "preview.csv"
            download.value.save_as(csv_path)
            assert "Предварительные данные" in csv_path.read_text(encoding="utf-8-sig")
            page.locator("#geo76-source").fill("EPSG:32637")
            page.locator("#geo76-target").fill("EPSG:4326")
            page.locator("#geo76-table").fill("500000 6200000\n500100 6200000\n500100 6200100\n500000 6200100")
            page.locator("#geo76-run").click()
            assert not page.locator("#geo76-json").is_disabled()
            assert page.locator("#geo76-dxf").is_disabled()
            with page.expect_download() as download:
                page.locator("#geo76-json").click()
            geo_path = Path(tmp) / "preview.geojson"
            download.value.save_as(geo_path)
            data = json.loads(geo_path.read_text())
            assert data["features"][0]["properties"]["verified"] is False
            assert abs(data["features"][0]["geometry"]["coordinates"][0][0][0] - 39.0) < .002
            page.locator("#m30File").set_input_files(geo_path)
            page.wait_for_function("document.querySelector('#m30Status').textContent.includes('предварительный экспорт')")
            assert page.evaluate("JSON.stringify(state)") == before
            page.locator("#geo76-target").fill("same")
            assert page.locator("#geo76-result").inner_text() == ""
            page.locator("#geo76-run").click()
            assert not page.locator("#geo76-dxf").is_disabled()
            with page.expect_download() as download:
                page.locator("#geo76-dxf").click()
            dxf_path = Path(tmp) / "preview.dxf"
            download.value.save_as(dxf_path)
            assert "PREVIEW_NOT_VERIFIED" in dxf_path.read_text()
            file1, file2 = Path(tmp) / "one.xml", Path(tmp) / "two.xml"
            file1.write_text(sample_xml("69:99:9999999:101"), encoding="utf-8")
            file2.write_text(sample_xml("69:99:9999999:102", 80), encoding="utf-8")
            page.locator("#geo76-files").set_input_files([file1, file2])
            page.wait_for_function("document.querySelector('#geo76-xmlInfo').textContent.includes('69:99:9999999:102')")
            assert page.locator("#geo76-source").input_value() == "МСК-69, зона 2"
            assert page.locator("#geo76-table").is_disabled()
            # Deliberately unspecified axes/units fail closed.
            page.locator("#geo76-run").click()
            assert "XML требует" in page.locator("#geo76-status").inner_text()
            page.locator("#geo76-units").select_option("m")
            page.locator("#geo76-axis").select_option("yx")
            page.locator("#geo76-run").click()
            assert "Карта, состояние проверок и проект не изменены" in page.locator("#geo76-status").inner_text()
            assert "18000" in re.sub(r"\s+", "", page.locator(".geo76-stats").inner_text())
            assert not page.locator("#geo76-dxf").is_disabled()
            # Area mismatch remains visible and blocks both geometry exports.
            conflict_file = Path(tmp) / "conflict.xml"
            conflict_file.write_text(sample_xml("69:99:9999999:103", 80, 12000), encoding="utf-8")
            page.locator("#geo76-files").set_input_files([file1, conflict_file])
            page.wait_for_function("document.querySelector('#geo76-xmlInfo').textContent.includes('69:99:9999999:103') && document.querySelector('#geo76-table').disabled")
            page.locator("#geo76-units").select_option("m")
            page.locator("#geo76-axis").select_option("yx")
            page.locator("#geo76-run").click()
            assert "Экспорт геометрии заблокирован" in page.locator("#geo76-result").inner_text(), (page.locator("#geo76-status").inner_text(), page.locator("#geo76-result").inner_text())
            assert page.locator("#geo76-dxf").is_disabled()
            assert page.evaluate("JSON.stringify(state)") == before
            page.locator("#geo76-clear").click()
            assert page.locator("#geo76-table").is_enabled()
            assert page.evaluate("JSON.stringify(state)") == before
            browser.close()
        print("PASS GEO76 browser: route, use, coordinate table, conversion, 2 XML, 3 downloads, XML conflict blocks export, state unchanged", flush=True)
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
