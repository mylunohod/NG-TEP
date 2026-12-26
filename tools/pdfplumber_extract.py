#!/usr/bin/env python3
"""Optional local PDF evidence extractor. It does NOT approve or interpret regulations."""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
from pathlib import Path
from typing import Any

MAX_INPUT = 20 * 1024 * 1024
MAX_PAGES = 120
MAX_OUTPUT = 12 * 1024 * 1024
MAX_CHARS = 1_500_000
MAX_WORDS = 100_000
MAX_CELLS = 100_000
MAX_TABLES = 80
MAX_COORD = 100_000
SCHEMA = "ng-pdfplumber-evidence/1"


def clean(text: str | None) -> str:
    return re.sub(r"\s+", " ", (text or "").replace("\x00", "")).strip()


def coord(v: Any) -> float:
    v = float(v)
    if not math.isfinite(v) or abs(v) > MAX_COORD:
        raise ValueError("Invalid/unbounded PDF coordinate")
    return round(v, 3)


def box(b: Any) -> list[float]:
    if len(b) != 4:
        raise ValueError("Invalid PDF bounding box")
    x0, top, x1, bottom = map(coord, b)
    if x0 > x1 or top > bottom:
        raise ValueError("Reversed PDF bounding box")
    return [x0, top, x1, bottom]


def grouped_words(words: list[dict[str, Any]], height: float) -> list[dict[str, Any]]:
    current: list[dict[str, Any]] = []
    grouped: list[list[dict[str, Any]]] = []
    for w in sorted(words, key=lambda a: (float(a["top"]), float(a["x0"]))):
        if current and abs(float(w["top"]) - float(current[0]["top"])) > 3:
            grouped.append(current)
            current = []
        current.append(w)
    if current:
        grouped.append(current)
    rows = []
    for group in grouped:
        group.sort(key=lambda a: float(a["x0"]))
        text = clean(" ".join(w["text"] for w in group))
        if text:
            x0 = min(float(w["x0"]) for w in group)
            x1 = max(float(w["x1"]) for w in group)
            mid = sum((float(w["top"]) + float(w["bottom"])) / 2 for w in group) / len(group)
            rows.append({"y": coord(height - mid), "cells": [{"x": coord(x0), "w": coord(x1-x0), "text": text}]})
    return rows


def extract(path: Path, *, max_pages: int = MAX_PAGES) -> dict[str, Any]:
    import pdfplumber  # optional, not part of the server / Docker runtime

    source = path.resolve(strict=True)
    if source.suffix.lower() != ".pdf" or not source.is_file():
        raise ValueError("Choose a local regular PDF file")
    size = source.stat().st_size
    if not 0 < size <= MAX_INPUT:
        raise ValueError("PDF must be 1 byte to 20 MiB")
    if len(source.name) > 180:
        raise ValueError("Shorten the PDF filename to at most 180 characters")
    if not 1 <= max_pages <= MAX_PAGES:
        raise ValueError("Page limit must be 1–120")
    # Read a local immutable byte snapshot; the hash identifies the exact
    # bytes read by the parser, not a path or a later file replacement.
    import io
    with source.open("rb") as f:
        raw = f.read(MAX_INPUT+1)
    if len(raw) != size or raw[:5] != b"%PDF-":
        raise ValueError("PDF data changed during read or header is invalid")
    sha = hashlib.sha256(raw).hexdigest()
    result = {"schema": SCHEMA, "source": {"name": source.name, "sha256": sha, "bytes": len(raw)}, "tool": {"name": "pdfplumber", "version": pdfplumber.__version__}, "pages": []}
    chars = words_total = cells_total = 0
    with pdfplumber.open(io.BytesIO(raw)) as pdf:
        if not 0 < len(pdf.pages) <= max_pages:
            raise ValueError(f"PDF has {len(pdf.pages)} pages; split the document (limit {max_pages})")
        for index, page in enumerate(pdf.pages, start=1):
            width, height = coord(page.width), coord(page.height)
            if width <= 0 or height <= 0:
                raise ValueError(f"Invalid page size on page {index}")
            # Never render OCR or call a service. The text layer is all we use.
            words = page.extract_words(x_tolerance=2, y_tolerance=3, use_text_flow=False)
            words_total += len(words)
            if words_total > MAX_WORDS:
                raise ValueError("Too many PDF words (split document)")
            found = page.find_tables()
            if len(found) > MAX_TABLES:
                raise ValueError("Too many tables on a page; inspect separately")
            table_boxes, rows, tables = [], [], []
            for t in found:
                bbox = box(t.bbox)
                if any(min(a[2], bbox[2]) > max(a[0], bbox[0])+1 and min(a[3], bbox[3]) > max(a[1], bbox[1])+1 for a in table_boxes):
                    raise ValueError(f"Overlapping table candidates on page {index}; use PDF.js or inspect manually")
                table_boxes.append(bbox)
                value_rows = t.extract(x_tolerance=2, y_tolerance=3)
                if len(value_rows) != len(t.rows):
                    raise ValueError("Table coordinates do not match extracted rows")
                evidence_rows = []
                for tr, values in zip(t.rows, value_rows):
                    if len(tr.cells) != len(values):
                        raise ValueError("Table coordinates do not match extracted cells")
                    evidence = []
                    visible = []
                    for bb, value in zip(tr.cells, values):
                        cells_total += 1
                        if cells_total > MAX_CELLS:
                            raise ValueError("Too many table cells (split document)")
                        tx = clean(value)
                        if len(tx) > 2_000:
                            raise ValueError("Long table cell; inspect separately")
                        if bb is None:
                            if tx:
                                raise ValueError("Text table cell without bounding box")
                            evidence.append({"bbox": None, "text": ""})
                            continue
                        x0, top, x1, bottom = b = box(bb)
                        evidence.append({"bbox": b, "text": tx})
                        if tx:
                            visible.append({"x": x0, "w": coord(x1-x0), "text": tx})
                    if visible:
                        y = coord(height - (float(tr.bbox[1])+float(tr.bbox[3]))/2)
                        rows.append({"y": y, "cells": visible})
                    evidence_rows.append(evidence)
                tables.append({"bbox": bbox, "rows": evidence_rows})
            # Leave text outside table rectangles in spatial reading order;
            # never merge arbitrary unknown cells or duplicate table text.
            outside = []
            for w in words:
                midx = (float(w["x0"])+float(w["x1"]))/2
                midy = (float(w["top"])+float(w["bottom"]))/2
                if not any(a[0] <= midx <= a[2] and a[1] <= midy <= a[3] for a in table_boxes):
                    outside.append(w)
            rows.extend(grouped_words(outside, height))
            rows.sort(key=lambda r: -r["y"])
            layout = "\n".join(" ".join(c["text"] for c in r["cells"]) for r in rows)
            text = page.extract_text(x_tolerance=2, y_tolerance=3) or ""
            chars += len(text)+len(layout)
            if chars > MAX_CHARS:
                raise ValueError("Extracted text exceeds 1.5 million characters; split document")
            russian = len(re.findall(r"[А-Яа-яЁё]", layout))
            result["pages"].append({"page": index, "width": width, "height": height,
                                    "text": text, "layout": layout, "tableLayout": rows,
                                    "tables": tables, "suspect": russian < 12})
            page.close()
    return result


def main() -> int:
    p = argparse.ArgumentParser(description="Local readable-PDF table evidence (review-only; no OCR or network).")
    p.add_argument("pdf", type=Path)
    p.add_argument("-o", "--output", type=Path, help="Defaults to *.ng-pdfplumber.json next to PDF")
    p.add_argument("--bounded-worker", action="store_true", help=argparse.SUPPRESS)
    a = p.parse_args()
    if a.bounded_worker:
        # Docker/Linux worker, not a platform sandbox; no subprocess preexec
        # on the multithreaded server. Fail closed if limits unavailable.
        try:
            import resource
            resource.setrlimit(resource.RLIMIT_AS, (768 * 1024 * 1024,) * 2)
            resource.setrlimit(resource.RLIMIT_CPU, (20, 20))
            resource.setrlimit(resource.RLIMIT_FSIZE, (MAX_OUTPUT,) * 2)
            resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
        except (ImportError, OSError, ValueError):
            return 3
    output = a.output or a.pdf.with_suffix(".ng-pdfplumber.json")
    try:
        if output.resolve() == a.pdf.resolve() or output.suffix.lower() != ".json":
            raise ValueError("Use a separate .json destination")
        if output.exists():
            raise ValueError("Output already exists; choose another filename")
        data = extract(a.pdf)
        encoded = json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode("utf-8")
        if len(encoded) > MAX_OUTPUT:
            raise ValueError("Evidence JSON exceeds 12 MiB; split document")
        with output.open("xb") as f:
            f.write(encoded)
        print(f"Saved evidence ({len(data['pages'])} pages); review original PDF before use. {output.name}")
        return 0
    except ImportError:
        print("Optional pdfplumber unavailable. Use the existing PDF.js import in the browser, or install the helper dependencies locally.")
        return 2
    except (OSError, ValueError) as e:
        print(f"Evidence not written: {e}")
        return 1
    except Exception as e:
        # Never echo parser internals/embedded document data unexpectedly.
        print(f"Evidence not written ({type(e).__name__}); use PDF.js or inspect original locally.")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
