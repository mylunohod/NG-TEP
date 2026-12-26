"""Private NG-TEP runtime. TLS terminates at the reverse proxy; no external config is embedded."""
from __future__ import annotations

import base64
import binascii
import datetime as dt
import hashlib
import hmac
import io
import importlib.util
import subprocess
import sys
import tempfile
import json
import math
import os
from pathlib import Path
import re
import secrets
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Lock, BoundedSemaphore, Thread, Event
import time
from urllib.parse import urlsplit, unquote

import parcel
import projects77
import normwatch80
import normregistry80
import radarsources82
import sqlite3

ROOT = Path(__file__).resolve().parent / "dist"
PDF86_TOOL = ROOT.parent / "tools" / "pdfplumber_extract.py"
PDF86_LIMIT = 20 * 1024 * 1024
PDF86_OUTPUT = 12 * 1024 * 1024
API_LIMIT = 5 * 1024 * 1024
NORM_WATCH_INTERVAL = 24 * 60 * 60
NORM_WATCH_THROTTLE = 15 * 60
NORM_REGISTRY_ROUTE = "/api/normregistry"
NORM_WATCH_ROUTE = "/api/normwatch"
NORM_CHECK_ROUTE = "/api/normwatch/check"
RADAR_ROUTE = "/api/radar"
RADAR_CHECK_ROUTE = "/api/radar/check"
RADAR_INTERVAL = 24 * 60 * 60
BACKUP_LIMIT = 32 * 1024 * 1024
BACKUP_COUNT = 30
BACKUP_ID = re.compile(r"[0-9]{8}T[0-9]{6}Z-[a-f0-9]{16}")
FORBIDDEN = {"__proto__", "constructor", "prototype"}
ASCII = re.compile(r"[!-~]{1,512}")


class Config:
    def __init__(self, user, password, origin, api_token="", data="/data"):
        if not isinstance(user, str) or not re.fullmatch(r"[A-Za-z0-9._@-]{1,64}", user):
            raise ValueError("NGTEP_USER: use ASCII letters, numbers, . _ @ -")
        if not isinstance(password, str) or len(password) < 16 or not ASCII.fullmatch(password):
            raise ValueError("NGTEP_PASSWORD: use 16-512 printable ASCII characters without spaces")
        if not isinstance(origin, str):
            raise ValueError("NGTEP_PUBLIC_ORIGIN must be the exact HTTPS origin")
        parsed = urlsplit(origin)
        try:
            canonical = parsed.scheme + "://" + parsed.netloc.lower()
            if (parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password
                    or parsed.path or parsed.query or parsed.fragment or origin != canonical
                    or not re.fullmatch(r"[a-z0-9.-]+", parsed.hostname)
                    or parsed.port is not None and not 1 <= parsed.port <= 65535
                    or parsed.port == 443):
                raise ValueError
        except ValueError:
            raise ValueError("NGTEP_PUBLIC_ORIGIN must be the exact HTTPS origin, without path or trailing slash") from None
        if not isinstance(api_token, str) or (api_token and (len(api_token) < 4 or api_token == "demo" or not ASCII.fullmatch(api_token))):
            raise ValueError("ZEMELYA_API_TOKEN: leave blank or use a valid personal token")
        self.history_profile = hashlib.sha256(user.encode("ascii")).hexdigest()
        self.credential = (user + ":" + password).encode("ascii")
        self.origin = origin
        self.api_token = api_token
        self.data = Path(data).resolve() / "backups"
        self.data.mkdir(parents=True, mode=0o700, exist_ok=True)
        self.projects_path = self.data.parent / "projects" / "projects.sqlite3"
        if not self.data.is_dir():
            raise ValueError("Backup volume not writable")
        probe = self.data / (".write-test-" + secrets.token_hex(8))
        try:
            with probe.open("xb") as f:
                f.write(b"ok")
        finally:
            probe.unlink(missing_ok=True)

    @classmethod
    def from_env(cls):
        return cls(os.environ.get("NGTEP_USER", ""), os.environ.get("NGTEP_PASSWORD", ""),
                   os.environ.get("NGTEP_PUBLIC_ORIGIN", ""), os.environ.get("ZEMELYA_API_TOKEN", ""),
                   os.environ.get("NGTEP_DATA", "/data"))


def dump(value):
    return json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode()


def strict_load(raw):
    def pairs(items):
        result = {}
        for k, v in items:
            if k in FORBIDDEN or k in result:
                raise ValueError("Invalid property")
            result[k] = v
        return result

    def finite_number(x):
        val = float(x)
        if not math.isfinite(val):
            raise ValueError("Non-finite number")
        return val
    def bad_constant(_):
        raise ValueError("Non-finite number")
    obj = json.loads(raw.decode("utf-8"), object_pairs_hook=pairs, parse_float=finite_number,
                     parse_constant=bad_constant)
    # Bound nesting and reject invalid Unicode surrogates.
    stack = [(obj, 0)]
    while stack:
        item, depth = stack.pop()
        if depth > 80:
            raise ValueError("Too deeply nested")
        if isinstance(item, dict):
            for k, v in item.items():
                k.encode("utf-8")
                stack.append((v, depth + 1))
        elif isinstance(item, list):
            stack.extend((v, depth + 1) for v in item)
        elif isinstance(item, str):
            item.encode("utf-8")
    return obj


def scalar(value):
    return (value is None or isinstance(value, (str, bool, int))
            or isinstance(value, float) and math.isfinite(value))


def pick(value, keys):
    if not isinstance(value, dict):
        return {}
    return {k: value[k] for k in keys
            if k in value and scalar(value[k])}


def geometry(value):
    if not isinstance(value, dict) or value.get("type") not in ("Polygon", "MultiPolygon"):
        return None
    coords = value.get("coordinates")
    if not isinstance(coords, list) or not coords:
        return None
    polys = [coords] if value["type"] == "Polygon" else coords
    total = 0
    for poly in polys:
        if not isinstance(poly, list) or not poly:
            return None
        for ring in poly:
            if not isinstance(ring, list) or len(ring) < 3:
                return None
            for point in ring:
                total += 1
                if total > 90000 or not isinstance(point, list) or len(point) not in (2, 3):
                    return None
                if any(type(n) not in (int, float) or not math.isfinite(n) for n in point):
                    return None
                if abs(point[0]) > 180 or abs(point[1]) > 86:
                    return None
    return {"type": value["type"], "coordinates": coords}


def limited(obj, cad):
    """Only fields needed for local geometry and norms; never leak arbitrary provider data."""
    if not isinstance(obj, dict) or obj.get("area_number") != cad or obj.get("not_found") or not isinstance(obj.get("data"), dict):
        raise ValueError("Ответ не соответствует запрошенному ЗУ")
    data = obj["data"]
    area = data.get("area_data")
    if area is not None and (not isinstance(area, dict) or area.get("cad_num") not in (None, cad)):
        raise ValueError("Кадастровый номер внутри ответа не совпадает")
    result = pick(obj, ("area_number", "request_time", "cached"))
    dst = result["data"] = {}
    if isinstance(area, dict):
        dst["area_data"] = pick(area, ("cad_num", "readable_address", "status", "land_record_category_type",
                                      "permitted_use_established_by_document", "specified_area", "declared_area",
                                      "land_record_area_verified", "land_record_area_declaration", "cost_value",
                                      "cost_determination_date", "no_coords"))
    geom = geometry(data.get("area_geometry"))
    if geom is not None:
        dst["area_geometry"] = geom
    if isinstance(data.get("area_zouit"), dict):
        zones = {}
        n = 0
        for category, items in data["area_zouit"].items():
            if not isinstance(items, list):
                continue
            if not re.fullmatch(r"[A-Za-z0-9_-]{1,80}", category) or category in FORBIDDEN:
                raise ValueError("Недопустимая категория")
            result_items = []
            for item in items:
                n += 1
                if n > 500 or not isinstance(item, dict):
                    raise ValueError("Недопустимые зоны")
                out = {"properties": pick(item.get("properties"), ("name_by_doc", "type_zone", "reg_numb_border",
                                                                  "content_restrict_encumbrances"))}
                geom = geometry(item.get("geometry"))
                if geom is not None:
                    out["geometry"] = geom
                result_items.append(out)
            zones[category] = result_items
        dst["area_zouit"] = zones
    pzz = data.get("area_pzz")
    if isinstance(pzz, dict) and isinstance(pzz.get("zones"), list):
        if len(pzz["zones"]) > 500:
            raise ValueError("Слишком много зон ПЗЗ")
        dst["area_pzz"] = {"zones": []}
        for zone in pzz["zones"]:
            if not isinstance(zone, dict):
                raise ValueError("Недопустимая зона ПЗЗ")
            out = pick(zone, ("zone_code", "zone_type", "reg_numb_border"))
            if isinstance(zone.get("legal_act"), dict):
                out["legal_act"] = pick(zone["legal_act"], ("number", "date"))
            dst["area_pzz"]["zones"].append(out)
    return result


def limited_context(obj, cad, fields, radius):
    # This is a separate reference snapshot, never authoritative project geometry.
    base = limited(obj,cad)
    data = obj["data"]
    if data.get("area_data",{}).get("cad_num") != cad:
        raise ValueError("Missing or inconsistent parcel identity")
    out = {"schema":"NG_CONTEXT_781_PREVIEW", "cad":cad, "fields":list(fields),
           "radius":radius, "source":"Земеля.API", "referenceOnly":True,
           "request_time":base.get("request_time"), "cached":obj.get("cached") is True,
           "cached_at":pick(obj,("cached_at",)).get("cached_at"),
           "cache_age_sec":pick(obj,("cache_age_sec",)).get("cache_age_sec"),
           "received":dt.datetime.now(dt.timezone.utc).isoformat(),
           "geometry":base["data"].get("area_geometry"), "data":{}}
    def items(value, maximum):
        if not isinstance(value,list) or len(value)>maximum or any(not isinstance(x,dict) for x in value):
            raise ValueError("Malformed source collection")
        return value
    def doc(value):
        if not isinstance(value,dict):
            raise ValueError("Malformed document")
        e = pick(value,("uuid","title","type","status","approved","number","uin","municipality","match","stage","kind"))
        # Only official card links; no provider signed file URLs or auto downloads.
        url = value.get("url")
        if isinstance(url,str) and len(url)<2048:
            u = urlsplit(url)
            if u.scheme=="https" and u.netloc=="fgistp.economy.gov.ru" and not u.query and not u.fragment:
                e["url"]=url
        return e
    for field in fields:
        v=data.get(field)
        if not isinstance(v,dict):
            out["data"][field]=None
            continue
        if field=="area_neighbors":
            if v.get("radius_m") not in (None,radius):
                raise ValueError("Neighbor radius mismatch")
            e=pick(v,("radius_m","count","complete","truncated","items_radius_m"))
            if isinstance(v.get("items"),list):
                e["items"]=[]
                seen=set()
                for n in items(v["items"],200):
                    number=n.get("cad_num")
                    parcel.check(number)
                    if number==cad or number in seen:
                        raise ValueError("Neighbor identity mismatch")
                    seen.add(number)
                    row=pick(n,("cad_num","readable_address","area","land_record_category_type","permitted_use_established_by_document","status","distance_m","adjacent","rhumb"))
                    row["geometry"]=geometry(n.get("geometry"))
                    e["items"].append(row)
        elif field=="area_surroundings":
            e=pick(v,("count",))
            if isinstance(v.get("items"),list):
                e["items"]=[]
                for n in items(v["items"],100):
                    row=pick(n,("category","group","label","title","distance_m","lat","lon","surface","paved"))
                    e["items"].append(row)
        elif field=="area_relief":
            e=pick(v,("count","elevation_m","min_m","max_m","relief_drop_m","slope_percent","slope_deg","aspect"))
            # Aggregate only; the raw DEM is not an engineering survey.
        elif field=="area_tp_docs":
            e=pick(v,("source","synced_at","changes_total"))
            e["coverage"]=pick(v.get("coverage"),("municipality","pzz"))
            for k in ("changes_in_progress","maybe_related"):
                if isinstance(v.get(k),list):
                    e[k]=[doc(x) for x in items(v[k],100)]
            if isinstance(v.get("pzz"),list):
                e["pzz"]=[]
                for p in items(v["pzz"],30):
                    row=pick(p,("municipality","amendments_count"))
                    row["base"]=doc(p["base"]) if isinstance(p.get("base"),dict) else None
                    if isinstance(p.get("amendments_latest"),list):
                        row["amendments_latest"]=[doc(x) for x in items(p["amendments_latest"],30)]
                    e["pzz"].append(row)
        elif field=="area_docs":
            e=pick(v,("count",))
            if isinstance(v.get("array"),list):
                e["array"]=[pick(x,("tittle","eoNumber","publishDateShort","city","pagesCount","id","match","match_label")) for x in items(v["array"],200)]
        out["data"][field]=e
    return out


def provider_request(cad, token):
    # The only outer service is the official API. No automatic retry or redirect.
    # Limit upstream bytes before JSON decoding; retain existing parser's safe error texts.
    import urllib.request
    req = urllib.request.Request(parcel.URL,
        data=dump({"cad_num": cad, "fields": list(parcel.FIELDS)}),
        headers={"Authorization": "Bearer " + token, "Content-Type": "application/json",
                 "Accept": "application/json"}, method="POST")
    with urllib.request.build_opener(parcel.NoRedirect).open(req, timeout=145) as response:
        if response.status != 200:
            raise ValueError("Provider response rejected")
        raw = response.read(API_LIMIT + 1)
    if len(raw) > API_LIMIT or token != "demo" and token.encode() in raw:
        raise ValueError("Provider response rejected")
    return strict_load(raw)


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript",
                      ".wasm": "application/wasm", ".css": "text/css", ".woff2": "font/woff2"}
    def log_message(self, *_):
        # Never log Authorization, URL/path (which may contain private backup identifiers), or body.
        return

    def end_headers(self):
        for k, v in (("Cache-Control", "private, no-store"), ("X-Content-Type-Options", "nosniff"),
                     ("Referrer-Policy", "no-referrer"), ("X-Frame-Options", "DENY"),
                     ("Cross-Origin-Resource-Policy", "same-origin"),
                     ("Content-Security-Policy", "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; "
                      "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; "
                      "img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' blob: data:; worker-src 'self' blob:; frame-src 'self' blob: data:")):
            self.send_header(k, v)
        super().end_headers()

    def reply(self, status, value, head=False):
        raw = dump(value)
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        if not head:
            try: self.wfile.write(raw)
            except OSError: pass

    def authenticated(self):
        cfg = self.server.config
        vals = self.headers.get_all("Authorization", [])
        good = False
        if len(vals) == 1 and vals[0].startswith("Basic ") and len(vals[0]) <= 1024:
            try:
                good = hmac.compare_digest(base64.b64decode(vals[0][6:], validate=True), cfg.credential)
            except (binascii.Error, ValueError):
                pass
        if good:
            return True
        self.send_response(401)
        self.send_header("WWW-Authenticate", 'Basic realm="NG-TEP", charset="UTF-8"')
        self.send_header("Content-Length", "0")
        self.end_headers()
        return False

    def authorized_post(self):
        origins = self.headers.get_all("Origin", [])
        tokens = self.headers.get_all("X-TEP-Session", [])
        return (origins == [self.server.config.origin] and len(tokens) == 1
                and tokens[0].isascii() and hmac.compare_digest(tokens[0], self.server.nonce))

    def read_body(self, limit):
        if self.headers.get("Transfer-Encoding") or self.headers.get_content_type() != "application/json":
            raise ValueError("Expected bounded JSON")
        sizes = self.headers.get_all("Content-Length", [])
        if len(sizes) != 1 or not sizes[0].isascii() or not sizes[0].isdigit() or len(sizes[0]) > 9:
            raise ValueError("Content-Length missing")
        size = int(sizes[0])
        if not 1 <= size <= limit:
            raise ValueError("Body too large")
        raw = self.rfile.read(size)
        if len(raw) != size:
            raise ValueError("Incomplete body")
        return raw

    def send_head(self):
        # Scope browser-only history to this deployment's Basic Auth user.
        # Never embed the password, credentials, session or any history here.
        target = Path(self.translate_path(self.path)).resolve()
        if target in (ROOT, ROOT / "index.html"):
            scope = self.server.config.history_profile
            meta = f'<meta name="ng-history-profile" content="{scope}">'
            raw = (ROOT / "index.html").read_bytes().replace(b"<head>", b"<head>" + meta.encode("ascii"), 1)
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            return io.BytesIO(raw)
        return super().send_head()

    def static_allowed(self):
        # Only the immutable frontend root, no directory browsing or traversal.
        path = urlsplit(self.path).path
        decoded = unquote(path)
        if any(s in (".", "..") or s.startswith(".") for s in decoded.split("/") if s) or "\\" in decoded:
            return False
        try:
            target = Path(self.translate_path(path)).resolve()
            return target.is_relative_to(ROOT) and (target.is_file() or target == ROOT)
        except (ValueError, OSError):
            return False

    def list_directory(self, _):
        return self.send_error(404)

    def serve_backup(self, backup_id):
        if not BACKUP_ID.fullmatch(backup_id):
            return self.reply(404, {"error": "Копия не найдена"})
        p = self.server.config.data / (backup_id + ".json")
        if p.is_symlink() or not p.is_file():
            return self.reply(404, {"error": "Копия не найдена"})
        try:
            with p.open("rb") as f:
                raw = f.read(BACKUP_LIMIT + 1)
            if len(raw) > BACKUP_LIMIT:
                raise ValueError
        except (OSError, ValueError):
            return self.reply(409, {"error": "Копия недоступна"})
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Disposition", 'attachment; filename="NG-TEP-' + backup_id + '.json"')
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def backup_list(self):
        files = []
        for p in self.server.config.data.iterdir():
            if p.suffix == ".json" and BACKUP_ID.fullmatch(p.stem) and not p.is_symlink() and p.is_file():
                files.append({"id": p.stem, "bytes": p.stat().st_size})
        return sorted(files, key=lambda x: x["id"], reverse=True)

    def do_GET(self):
        if self.path == "/healthz":
            return self.reply(200, {"ok": True})
        if not self.authenticated():
            return
        if self.path == "/api/session":
            return self.reply(200, {"session": self.server.nonce, "configured": bool(self.server.config.api_token),
                                    "demo": parcel.DEMO, "transport": "web74", "pointLookup": True, "projects": True, "context781": True,
                                    "intake86Pdf": self.server.pdf86_available, "norm80": True, "norm80Watch": self.server.normwatch is not None,
                                    "radar82": self.server.radar is not None, "radarAuto": self.server.radar_auto})
        if self.path == RADAR_ROUTE:
            return self.radar_read(False)
        if self.path == NORM_REGISTRY_ROUTE:
            return self.norm_registry(False)
        if self.path == NORM_WATCH_ROUTE:
            return self.norm_watch(False)
        if self.path == "/api/capabilities":
            return self.reply(200, projects77.capabilities())
        if self.path == "/api/projects" or self.path.startswith("/api/projects/"):
            return self.project_api(False)
        if self.path == "/api/backups":
            try:
                return self.reply(200, {"backups": self.backup_list(), "limit": BACKUP_COUNT})
            except OSError:
                return self.reply(503, {"error": "Том резервных копий недоступен"})
        if self.path.startswith("/api/backups/"):
            return self.serve_backup(self.path[len("/api/backups/"):])
        if not self.static_allowed():
            return self.send_error(404)
        return super().do_GET()

    def do_HEAD(self):
        if self.path == "/healthz":
            return self.reply(200, {"ok": True}, head=True)
        if not self.authenticated():
            return
        if not self.static_allowed():
            return self.send_error(404)
        return super().do_HEAD()

    def do_POST(self):
        if not self.authenticated():
            return
        project_route = self.path == "/api/projects" or self.path.startswith("/api/projects/")
        if self.path not in ("/api/parcel", "/api/parcel/point", "/api/parcel/context", "/api/backups",
                             NORM_REGISTRY_ROUTE, NORM_CHECK_ROUTE, RADAR_CHECK_ROUTE, "/api/intake86/pdf") and not project_route:
            return self.reply(404, {"error": "Не найдено"})
        if not self.authorized_post():
            return self.reply(403, {"error": "Недействительный сеанс или адрес страницы. Обновите страницу."})
        if self.path == "/api/intake86/pdf":
            return self.intake86_pdf()
        if self.path == NORM_REGISTRY_ROUTE:
            return self.norm_registry(True)
        if self.path == NORM_CHECK_ROUTE:
            return self.norm_watch(True)
        if self.path == RADAR_CHECK_ROUTE:
            return self.radar_read(True)
        if project_route:
            return self.project_api(True)
        if self.path == "/api/backups":
            return self.save_backup()
        if self.path == "/api/parcel/context":
            return self.request_parcel_context()
        if self.path == "/api/parcel/point":
            return self.request_point_parcel()
        return self.request_parcel()

    def intake86_pdf(self):
        # Same-origin authenticated POST only; no filename/path/URL accepted,
        # no external request or permanent document storage.
        self.close_connection = True
        if not self.server.pdf86_available:
            return self.reply(503, {"error": "Локальный pdfplumber недоступен"})
        if not self.server.pdf86_lock.acquire(blocking=False):
            return self.reply(429, {"error": "Уже выполняется сверка PDF"})
        try:
            sizes = self.headers.get_all("Content-Length", [])
            if (self.headers.get_all("Transfer-Encoding") or
                    self.headers.get_all("Content-Type") != ["application/pdf"] or
                    len(sizes) != 1 or len(sizes[0]) > 8 or
                    not sizes[0].isascii() or not sizes[0].isdigit() or
                    not 1 <= int(sizes[0]) <= PDF86_LIMIT):
                return self.reply(400, {"error": "Нужен PDF не более 20 МиБ"})
            self.connection.settimeout(8)
            remaining = int(sizes[0])
            digest = hashlib.sha256()
            deadline = time.monotonic() + 15
            with tempfile.TemporaryDirectory(prefix="ng-intake-") as tmp:
                original = Path(tmp) / "source.pdf"
                output = Path(tmp) / "evidence.json"
                with original.open("xb") as f:
                    while remaining:
                        if time.monotonic() > deadline:
                            raise TimeoutError
                        data = self.rfile.read1(min(65536, remaining))
                        if not data:
                            raise ValueError
                        f.write(data)
                        digest.update(data)
                        remaining -= len(data)
                with original.open("rb") as f:
                    if f.read(5) != b"%PDF-":
                        return self.reply(400, {"error": "Неверная сигнатура PDF"})
                result = subprocess.run(
                    [sys.executable, "-I", str(PDF86_TOOL), str(original), "-o", str(output), "--bounded-worker"],
                    stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                    timeout=25, check=False, cwd=tmp)
                if result.returncode or not output.is_file() or output.stat().st_size > PDF86_OUTPUT:
                    return self.reply(422, {"error": "PDF не удалось независимо обработать"})
                raw = output.read_bytes()
                evidence = strict_load(raw)
                if evidence.get("source", {}).get("sha256") != digest.hexdigest():
                    raise ValueError
                return self.reply(200, evidence)
        except (OSError, ValueError, UnicodeError, RecursionError, subprocess.SubprocessError):
            return self.reply(422, {"error": "Сверка PDF остановлена: недопустимый формат или превышен лимит"})
        finally:
            self.server.pdf86_lock.release()

    def radar_read(self, post):
        # GET never contacts third parties; POST has already passed authentication
        # and same-origin nonce verification. No URL/filters are accepted.
        if self.server.radar is None:
            return self.reply(503, {"error": "Радар недоступен. Проверьте серверное хранилище."})
        if post:
            try:
                if strict_load(self.read_body(64)) != {}:
                    raise ValueError
            except (ValueError, UnicodeError, RecursionError, OSError):
                return self.reply(400, {"error": "Проверка радара принимает только пустой объект"})
            if not self.server.radar_check_lock.acquire(False):
                return self.reply(429, {"error": "Проверка уже выполняется. Доступны последние сохранённые данные."})
            try:
                status, result = 200, self.server.radar.refresh()
            except (OSError, ValueError):
                status, result = 503, {"error": "Радар не обновлён; доступность территорий не подтверждена."}
            finally:
                # The refresh transaction has ended. Release before writing
                # HTTP bytes so an immediately following confirmed request
                # cannot spuriously observe the previous completed request as busy.
                self.server.radar_check_lock.release()
            return self.reply(status, result)
        try:
            return self.reply(200, self.server.radar.read())
        except (OSError, ValueError):
            return self.reply(503, {"error": "Сохранённые данные радара недоступны."})

    def norm_registry(self, post):
        try:
            if post:
                result = self.server.normregistry.save(strict_load(self.read_body(normregistry80.MAX_BYTES)))
            else:
                result = self.server.normregistry.read()
            return self.reply(200, result)
        except normregistry80.RegistryConflictError:
            return self.reply(409, {"error": "Реестр изменён или запись нарушает неизменяемость. Обновите реестр."})
        except (normregistry80.RegistryValidationError, ValueError, UnicodeError, RecursionError):
            return self.reply(400, {"error": "Некорректная запись реестра нормативов"})
        except (normregistry80.RegistryStorageError, OSError):
            return self.reply(503, {"error": "Реестр нормативов недоступен. Данные не перезаписаны."})

    def norm_watch(self, post):
        if self.server.normwatch is None:
            return self.reply(503, {"error": "Перечень источников мониторинга недоступен"})
        try:
            if not post:
                return self.reply(200, self.server.normwatch.read())
            # No source IDs, arbitrary URLs, or scheduling details accepted
            # from a caller. The complete registry is build-time immutable.
            payload = strict_load(self.read_body(64))
            if payload != {} or not isinstance(payload, dict):
                return self.reply(400, {"error": "Проверка принимает только пустой объект"})
        except (ValueError, UnicodeError, RecursionError):
            return self.reply(400, {"error": "Некорректный запрос мониторинга"})
        except OSError:
            return self.reply(503, {"error": "Хранилище мониторинга недоступно"})
        try:
            status = self.server.check_normwatch()
            if status is None:
                return self.reply(429, {"error": "Проверка уже выполняется или была запущена недавно"})
            return self.reply(200, status)
        except (OSError, ValueError):
            return self.reply(503, {"error": "Мониторинг недоступен; отсутствие изменений не подтверждено"})

    def project_api(self, post):
        path = self.path.split("/")
        store = self.server.projects
        try:
            if path == ["", "api", "projects"]:
                if post:
                    return self.reply(201, {"project": store.create(strict_load(self.read_body(projects77.MAX_SNAPSHOT + 512)))})
                return self.reply(200, {"projects": store.list()})
            if len(path) < 4:
                raise projects77.Missing
            pid = projects77.require_id(path[3])
            if len(path) == 4:
                if post:
                    return self.reply(200, {"project": store.save(pid, strict_load(self.read_body(projects77.MAX_SNAPSHOT + 512)))})
                return self.reply(200, store.get(pid))
            if len(path) == 5 and path[4] == "restore" and post:
                return self.reply(200, {"project": store.restore(pid, strict_load(self.read_body(512)))})
            if not post and len(path) == 5 and path[4] == "revisions":
                return self.reply(200, store.revisions(pid))
            if not post and len(path) == 6 and path[4] == "revisions" and projects77.REVISION.fullmatch(path[5]):
                return self.reply(200, store.get(pid, int(path[5])))
            raise projects77.Missing
        except projects77.Missing:
            return self.reply(404, {"error": "Проект или ревизия не найдены."})
        except projects77.Conflict as exc:
            return self.reply(409, {"error": str(exc)})
        except projects77.Invalid as exc:
            return self.reply(422, {"error": str(exc)})
        except (ValueError, UnicodeError, RecursionError, TypeError):
            return self.reply(422, {"error": "Некорректный JSON или запрос."})
        except (OSError, sqlite3.Error):
            return self.reply(503, {"error": "Хранилище проектов недоступно. Ваш локальный проект не заменён."})

    def request_parcel(self):
        try:
            q = strict_load(self.read_body(512))
            if not isinstance(q, dict) or set(q) != {"cad", "demo", "consent"} or type(q["demo"]) is not bool or q["consent"] is not True:
                raise ValueError
            cn = q["cad"]
            if not isinstance(cn, str):
                raise ValueError
            parcel.check(cn)
            if q["demo"] != (cn == parcel.DEMO):
                raise ValueError
        except (ValueError, UnicodeError, RecursionError, OSError):
            return self.reply(422, {"error": "Укажите один номер ЗУ и подтвердите отдельный запрос."})
        key = "demo" if q["demo"] else self.server.config.api_token
        if not key:
            return self.reply(409, {"error": "Личный серверный ключ не настроен. Запрос не отправлен."})
        if not self.server.busy.acquire(False):
            return self.reply(429, {"error": "Дождитесь предыдущего запроса."})
        try:
            result = limited(self.server.lookup(cn, key), cn)
            raw = dump(result)
            if len(raw) > API_LIMIT or key != "demo" and key.encode() in raw:
                raise ValueError("Provider response rejected")
            status = 200
        except Exception:
            # No exception messages from provider or transport may leak credentials.
            status, result = 502, {"error": "Ответ не получен или не прошёл проверку. Проверьте историю запросов перед повтором."}
        finally:
            # The provider transaction is complete. Release before writing headers/body;
            # otherwise an immediate *next* confirmed request can spuriously receive 429.
            self.server.busy.release()
        return self.reply(status, result)

    def request_parcel_context(self):
        try:
            cad, fields, radius = parcel.context_params(strict_load(self.read_body(1024)))
        except (ValueError, UnicodeError, RecursionError, OSError, TypeError):
            return self.reply(422, {"error":"Выберите поля, радиус 0–100 м и подтвердите отдельный запрос."})
        key = "demo" if cad == parcel.DEMO else self.server.config.api_token
        if not key:
            return self.reply(409, {"error":"Личный серверный ключ не настроен. Запрос не отправлен."})
        if not self.server.busy.acquire(False):
            return self.reply(429, {"error":"Дождитесь предыдущего запроса. Запрос не отправлен."})
        try:
            lookup = getattr(self.server, "lookup_context", None)
            obj = lookup(cad, key, fields, radius) if lookup else parcel.provider_context(cad, key, fields, radius, limit=API_LIMIT, decode=strict_load)
            result = limited_context(obj,cad,fields,radius)
            raw = dump(result)
            if len(raw)>API_LIMIT or key != "demo" and key.encode() in raw:
                raise ValueError("Provider response rejected")
            status = 200
        except Exception:
            status, result = 502, {"error":"Ответ не получен или не прошёл проверку. Проверьте историю запросов и доступ к полям перед повтором. Автоповтора нет."}
        finally:
            self.server.busy.release()
        return self.reply(status, result)

    def request_point_parcel(self):
        try:
            q = strict_load(self.read_body(512))
            if not isinstance(q, dict) or set(q) != {"lat", "lon", "consent"} or q["consent"] is not True:
                raise ValueError
            lat, lon = parcel.check_point(q["lat"], q["lon"])
        except (ValueError, UnicodeError, RecursionError, OSError):
            return self.reply(422, {"error": "Укажите широту и долготу WGS84 числами и подтвердите отдельный запрос."})
        key = self.server.config.api_token
        if not key:
            return self.reply(409, {"error": "Личный серверный ключ не настроен. Запрос не отправлен."})
        if not self.server.busy.acquire(False):
            return self.reply(429, {"error": "Дождитесь предыдущего запроса."})
        try:
            lookup = getattr(self.server, "lookup_point", None)
            obj = lookup(lat, lon, key) if lookup else parcel.provider_point(lat, lon, key, limit=API_LIMIT, decode=strict_load)
            if obj is None:
                status, result = 204, None
            else:
                if not isinstance(obj, dict):
                    raise ValueError
                cn = obj.get("area_number")
                parcel.check(cn)
                result = limited(obj, cn)
                # If provider returned a contour, it must be valid and contain the selected point.
                source_geom = obj["data"].get("area_geometry")
                geom = result["data"].get("area_geometry")
                if source_geom is not None and (geom is None or not parcel.point_in_geometry(geom, lat, lon)):
                    raise ValueError("Provider contour does not contain selected point")
                raw = dump(result)
                if len(raw) > API_LIMIT or key.encode() in raw:
                    raise ValueError
                status = 200
        except Exception:
            status, result = 502, {"error": "Ответ не получен или не прошёл проверку соответствия точке. Проверьте историю запросов перед повтором."}
        finally:
            self.server.busy.release()
        if status == 204:
            self.send_response(204)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        return self.reply(status, result)

    def save_backup(self):
        try:
            raw = self.read_body(BACKUP_LIMIT)
            packed = strict_load(raw)
            records = packed.get("records") if isinstance(packed, dict) else None
            if not isinstance(packed, dict) or packed.get("schema") != "NG_SNAPSHOT_V2" or type(packed.get("version")) is not int or packed.get("version") != 2 or not isinstance(records, list) or not 1 <= len(records) <= 2000:
                raise ValueError
            if any(not isinstance(r, dict) or not isinstance(r.get("snapshot"), dict) or not isinstance(r.get("variant"), str) for r in records):
                raise ValueError
        except (ValueError, UnicodeError, RecursionError, OSError):
            return self.reply(422, {"error": "Ожидается резервная копия NG_SNAPSHOT_V2, до 32 МиБ. Сначала выгрузите JSON в программе."})
        cfg = self.server.config
        # The operation is serialized. No silent overwrite, eviction or automatic restoration.
        try:
            with self.server.backup_lock:
                if len(self.backup_list()) >= BACKUP_COUNT:
                    return self.reply(409, {"error": "Лимит копий достигнут. Сохраните копии отдельно, затем освободите место на томе вручную."})
                backup_id = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ") + "-" + secrets.token_hex(8)
                path = cfg.data / (backup_id + ".json")
                temp = cfg.data / ("." + backup_id + ".tmp")
                try:
                    with temp.open("xb") as f:
                        os.fchmod(f.fileno(), 0o600)
                        f.write(raw)
                        f.flush()
                        os.fsync(f.fileno())
                    if path.exists():
                        raise OSError("Backup collision")
                    temp.rename(path)
                finally:
                    temp.unlink(missing_ok=True)
            return self.reply(201, {"id": backup_id, "bytes": len(raw)})
        except OSError:
            return self.reply(503, {"error": "Не удалось записать копию на том"})


class Server(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 16
    def __init__(self, address, handler):
        self.slots = BoundedSemaphore(16)
        super().__init__(address, handler)

    def check_normwatch(self):
        if self.normwatch is None or not self.normwatch_lock.acquire(False):
            return None
        try:
            now = time.monotonic()
            if self.normwatch_last is not None and now - self.normwatch_last < NORM_WATCH_THROTTLE:
                return None
            self.normwatch_last = now
            return self.normwatch.check()
        finally:
            self.normwatch_lock.release()

    def get_request(self):
        conn, addr = super().get_request()
        conn.settimeout(35)
        return conn, addr

    def process_request(self, request, client_address):
        if not self.slots.acquire(False):
            request.close()
            return
        try:
            super().process_request(request, client_address)
        except BaseException:
            self.slots.release()
            raise

    def process_request_thread(self, request, client_address):
        try:
            super().process_request_thread(request, client_address)
        finally:
            self.slots.release()

    def handle_error(self, *_):
        # No raw tracebacks, paths, request details or upstream credentials in logs.
        pass


def create_server(config, port=8080, bind="0.0.0.0", lookup=provider_request, *,
                  norm_sources=None, norm_fetcher=normwatch80.fetch,
                  radar_fetcher=radarsources82.fetch, radar_auto=None):
    try:
        store = projects77.Store(config.projects_path)
    except sqlite3.Error:
        raise OSError("Project database unavailable") from None
    server = Server((bind, port), partial(Handler, directory=str(ROOT)))
    server.projects = store
    server.config = config
    server.nonce = secrets.token_urlsafe(32)
    server.busy = Lock()
    server.backup_lock = Lock()
    server.pdf86_lock = Lock()
    server.pdf86_available = PDF86_TOOL.is_file() and importlib.util.find_spec("pdfplumber") is not None
    server.lookup = lookup
    server.normregistry = normregistry80.RegistryStore(config.data.parent / "normregistry80")
    server.normwatch = None
    try:
        if norm_sources is None:
            with (ROOT / "norm80-monitor-sources.json").open("rb") as f:
                raw = f.read(256 * 1024 + 1)
            if len(raw) > 256 * 1024:
                raise ValueError("Source registry exceeds configured limit")
            norm_sources = strict_load(raw)
        if not isinstance(norm_sources, list):
            raise ValueError("Invalid source registry")
        server.normwatch = normwatch80.WatchStore(config.data.parent / "normwatch80", norm_sources, fetcher=norm_fetcher)
    except (OSError, KeyError, TypeError, ValueError):
        # Do not silently substitute external URLs, empty success, or prevent
        # operation of the independent calculator when monitoring is unavailable.
        pass
    server.normwatch_lock = Lock()
    server.normwatch_last = None
    server.radar = None
    server.radar_check_lock = Lock()
    try:
        server.radar = radarsources82.RadarSources(cache_dir=config.data.parent / "radar82", fetcher=radar_fetcher)
    except (OSError, ValueError, TypeError):
        # The independent calculator must stay available if radar cache fails.
        pass
    server.radar_auto = server.radar is not None and (radar_auto if radar_auto is not None else os.environ.get("NGTEP_RADAR_AUTO", "1") == "1")
    return server


def start_normwatch_daily(server):
    """External opt-in; no background requests from create_server or imports."""
    stop = Event()
    def work():
        # First automatic check after 24 h; manual check is available now.
        while not stop.wait(NORM_WATCH_INTERVAL):
            try:
                server.check_normwatch()
            except (OSError, ValueError):
                # Do not terminate the calculator or log URL/credentials.
                pass
    thread = Thread(target=work, daemon=True, name="normwatch80")
    thread.start()
    return stop


def start_radar_daily(server):
    """Private server only: schedule read-only scans of fixed municipal indexes.
    First automatic check after 24 hours; authenticated manual refresh is available now.
    No request from create_server(), so imports and test construction are offline.
    """
    stop = Event()
    def work():
        while not stop.wait(RADAR_INTERVAL):
            if server.radar is None or not server.radar_check_lock.acquire(False):
                continue
            try:
                server.radar.refresh()
            except (OSError, ValueError):
                pass
            finally:
                server.radar_check_lock.release()
    Thread(target=work, daemon=True, name="radar82").start()
    return stop


def main():
    os.umask(0o077)
    try:
        config = Config.from_env()
        if not (ROOT / "index.html").is_file():
            raise ValueError("Application files are missing")
        with create_server(config) as server:
            print("NG-TEP is ready", flush=True)
            stop_watch = start_normwatch_daily(server) if os.environ.get("NGTEP_NORMWATCH_AUTO") == "1" and server.normwatch is not None else None
            stop_radar = start_radar_daily(server) if server.radar_auto else None
            try:
                server.serve_forever()
            finally:
                if stop_watch is not None:
                    stop_watch.set()
                if stop_radar is not None:
                    stop_radar.set()
    except (ValueError, OSError) as exc:
        # Only deliberately authored validation messages; never print real values.
        if isinstance(exc, ValueError):
            print(str(exc), flush=True)
        else:
            print("Startup failed: check data volume permissions and bind settings", flush=True)
        raise SystemExit(1) from None


if __name__ == "__main__":
    main()
