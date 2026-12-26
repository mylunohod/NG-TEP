#!/usr/bin/env python3
"""Synthetic local PDF fixture: real ruled table, original page/bbox and no external I/O."""
from __future__ import annotations

import hashlib
import json
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))

from pdfplumber_extract import extract


def pdf(path, municipality=True):
    from reportlab.pdfgen import canvas
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    font_candidates = [
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
        Path("/usr/share/fonts/dejavu/DejaVuSans.ttf"),
        Path("C:/Windows/Fonts/arial.ttf"),
    ]
    font = next((p for p in font_candidates if p.exists()), None)
    if font is None:
        raise RuntimeError("Need a Cyrillic font for the synthetic fixture")
    pdfmetrics.registerFont(TTFont("TestCyrillic", str(font)))
    c = canvas.Canvas(str(path), pagesize=(595,842))
    c.setFont("TestCyrillic",10)
    for i, t in enumerate([
        "Градостроительный план земельного участка",
        "ГПЗУ № РФ-69-3-17-3-01-2026-0927",
        "Кадастровый номер земельного участка: 69:40:0000000:53",
        "Площадь земельного участка: 14000 м²",
        "Дата выдачи 01.01.2026",
        "Городской округ: Тверь" if municipality else "Муниципалитет не указан",
        "Земельный участок расположен в территориальной зоне",
        "многоэтажной жилой застройки (Ж5).",
    ]):
        c.drawString(35,810-i*17,t)
    # Four columns, explicit units and complete two-floor rows; no invented
    # value or column identification outside the PDF itself.
    xs=[35,85,155,345,560]
    ys=[675,630,608,586]
    for x in xs:
        c.line(x,ys[-1],x,ys[0])
    for y in ys:
        c.line(xs[0],y,xs[-1],y)
    for j, text in enumerate(["№ п/п","Этажность","Коэффициент застройки","Коэффициент плотности застройки"]):
        c.drawCentredString((xs[j]+xs[j+1])/2,658,text)
    c.drawCentredString(250,643,"(Кз)")
    c.drawCentredString(452.5,643,"(Кпз)")
    for r, values in enumerate([("1","10","0,30","3,00"),("2","14","0,23","3,22")]):
        for j, text in enumerate(values):
            c.drawCentredString((xs[j]+xs[j+1])/2,614-r*22,text)
    c.drawString(35,565,"При строительстве многоквартирных домов с переменной этажностью.")
    c.save()


def run():
    with tempfile.TemporaryDirectory() as td:
        tmp=Path(td)
        src=tmp/"ГПЗУ учебный.pdf"
        path=tmp/"extract.ng-pdfplumber.json"
        pdf(src)
        e=extract(src)
        assert e["source"]["sha256"]==hashlib.sha256(src.read_bytes()).hexdigest()
        assert e["source"]["bytes"]==src.stat().st_size
        assert e["source"]["name"]==src.name
        assert len(e["pages"])==1 and len(e["pages"][0]["tables"])==1
        table=e["pages"][0]["tables"][0]
        assert [c["text"] for c in table["rows"][1]]==["1","10","0,30","3,00"]
        assert [c["text"] for c in table["rows"][2]]==["2","14","0,23","3,22"]
        assert all(c["bbox"] for row in table["rows"] for c in row)
        path.write_text(json.dumps(e,ensure_ascii=False),encoding="utf-8")
        subprocess.run(["node",str(ROOT/"tools"/"pdfplumber83-oracle.cjs"),str(path)],check=True,cwd=ROOT)
        no_mun=tmp/"ГПЗУ без муниципалитета.pdf"
        pdf(no_mun, municipality=False)
        neg=tmp/"no-mun.ng-pdfplumber.json"
        neg.write_text(json.dumps(extract(no_mun),ensure_ascii=False),encoding="utf-8")
        subprocess.run(["node",str(ROOT/"tools"/"pdfplumber83-oracle.cjs"),str(neg),"unknown"],check=True,cwd=ROOT)
        # CLI independently protects source and existing destination.
        cli=HERE/"pdfplumber_extract.py"
        other=tmp/"output.json"
        subprocess.run([sys.executable,str(cli),str(src),"-o",str(other)],check=True)
        assert json.loads(other.read_text())["source"]==e["source"]
        assert subprocess.run([sys.executable,str(cli),str(src),"-o",str(other)],capture_output=True).returncode!=0
        assert subprocess.run([sys.executable,str(cli),str(src),"-o",str(src)],capture_output=True).returncode!=0
        print("PASS actual PDF table, original SHA/coordinates, safe local CLI")


if __name__=="__main__":
    run()
