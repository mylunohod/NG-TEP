"""Append-only reviewed normative registry separate from project and watcher data."""
from __future__ import annotations

from datetime import date
import json
import math
import os
from pathlib import Path
import re
import tempfile
import threading
from urllib.parse import urlsplit

try:
    import fcntl
except ImportError:
    fcntl = None

MAX_BYTES = 512 * 1024
MAX_SAFE_INTEGER = 2**53 - 1
RESERVED = {"__proto__", "prototype", "constructor"}
METRICS = {
    "parking_long_per_1000": ("places/1000_people", "parking"),
    "parking_guest_per_1000": ("places/1000_people", "parking"),
    "parking_long_m2_per_space": ("m2/space", "parking"),
    "parking_guest_per_1000_m2": ("places/1000_m2", "parking"),
    "parking_on_site_percent": ("%", "parking"),
    "charging_percent": ("%", "parking"),
    "school_per_1000": ("places/1000_people", "social"),
    "doo_per_1000": ("places/1000_people", "social"),
    "green_m2_per_person": ("m2/person", "landscaping"),
    "kids_m2_per_person": ("m2/person", "landscaping"),
    "sport_m2_per_person": ("m2/person", "landscaping"),
    "kz_percent": ("%", "zoning"),
    "kpd_ratio": ("ratio", "zoning"),
    "floors_max": ("floors", "zoning"),
    "max_height_m": ("m", "zoning"),
    "water_l_per_person_day": ("l/person/day", "networks"),
    "electric_kw_per_unit": ("kW/unit", "networks"),
    "heat_w_per_m2": ("W/m2", "networks"),
}
DOMAINS = {"parking", "social", "landscaping", "zoning", "networks"}


class RegistryValidationError(ValueError):
    pass


class RegistryConflictError(ValueError):
    pass


class RegistryStorageError(RuntimeError):
    pass


def _fail(reason):
    raise RegistryValidationError(reason)


def _keys(x, keys, label):
    if not isinstance(x, dict) or set(x) != set(keys):
        _fail("Invalid fields: " + label)


def _text(x, label, *, is_id=False):
    if not isinstance(x, str) or not x or x != x.strip():
        _fail("Invalid string: " + label)
    if is_id and (x in RESERVED or any(ord(c) < 32 for c in x)):
        _fail("Invalid id: " + label)
    return x


def _date(x, label):
    if not isinstance(x, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", x):
        _fail("Invalid date: " + label)
    try:
        if date.fromisoformat(x).isoformat() != x:
            _fail("Invalid date: " + label)
    except ValueError:
        _fail("Invalid date: " + label)
    return x


def _url(x):
    _text(x, "document.url")
    if any(c.isspace() or ord(c) < 32 or c == "\\" for c in x):
        _fail("Invalid HTTPS URL")
    try:
        u = urlsplit(x)
        if (u.scheme != "https" or not u.hostname or u.username is not None
                or u.password is not None or u.port not in (None, 443)):
            _fail("Invalid HTTPS URL")
    except ValueError:
        _fail("Invalid HTTPS URL")
    # Documentary links are never dereferenced by this module.
    return x


def _finite_nonnegative(number):
    try:
        return number >= 0 and math.isfinite(number)
    except (OverflowError, TypeError):
        return False


def _integer(x, minimum=0):
    return type(x) is int and minimum <= x <= MAX_SAFE_INTEGER


def _safe_int_number(x, minimum=0):
    return (type(x) in (int, float) and minimum <= x <= MAX_SAFE_INTEGER
            and int(x) == x)


def _scope(s):
    _keys(s, ("region", "city", "zone", "floorMin", "floorMax"), "scope")
    _text(s["region"], "scope.region", is_id=True)
    for k in ("city", "zone"):
        if s[k] is not None:
            _text(s[k], "scope." + k, is_id=True)
    lo, hi = s["floorMin"], s["floorMax"]
    if not (lo is None and hi is None) and not (_safe_int_number(lo, 1) and _safe_int_number(hi, 1) and lo <= hi):
        _fail("Invalid floor range")


def _document(d):
    _keys(d, ("id", "title", "revision", "url", "publishedAt", "effectiveFrom"), "document")
    _text(d["id"], "document.id", is_id=True)
    for k in ("title", "revision"):
        _text(d[k], "document." + k)
    _url(d["url"])
    _date(d["publishedAt"], "document.publishedAt")
    _date(d["effectiveFrom"], "document.effectiveFrom")


def _value(v):
    _keys(v, ("key", "unit", "status", "value", "evidence", "domains"), "value")
    key = _text(v["key"], "value.key", is_id=True)
    if key not in METRICS or v["unit"] != METRICS[key][0]:
        _fail("Unsupported metric or unit")
    status = v["status"]
    if status not in ("value", "unknown", "regulation_not_set"):
        _fail("Invalid metric status")
    number = v["value"]
    if status == "value":
        if type(number) not in (int, float) or not _finite_nonnegative(number):
            _fail("Invalid metric value")
        if METRICS[key][0] == "%" and number > 100:
            _fail("Invalid percent")
        if METRICS[key][0] == "m2/space" and number <= 0:
            _fail("Area per space must be positive")
        if key == "floors_max" and not _safe_int_number(number):
            _fail("Invalid floor value")
    elif number is not None:
        _fail("Unknown or unestablished value must be null")
    ds = v["domains"]
    if (not isinstance(ds, list) or not ds or any(not isinstance(d, str) or d not in DOMAINS for d in ds)
            or len(set(ds)) != len(ds) or METRICS[key][1] not in ds):
        _fail("Invalid metric domains")
    _text(v["evidence"], "value.evidence")


def _review(r):
    _keys(r, ("reviewer", "note", "at"), "review")
    _text(r["reviewer"], "review.reviewer")
    _text(r["note"], "review.note")
    _date(r["at"], "review.at")


def validate_registry(reg):
    _keys(reg, ("schemaVersion", "candidates", "history"), "registry")
    if type(reg["schemaVersion"]) is not int or reg["schemaVersion"] != 1:
        _fail("Unsupported schema")
    if not isinstance(reg["candidates"], list) or not isinstance(reg["history"], list):
        _fail("Invalid registry arrays")
    candidates = {}
    for c in reg["candidates"]:
        _keys(c, ("id", "document", "scope", "values"), "candidate")
        cid = _text(c["id"], "candidate.id", is_id=True)
        if cid in candidates:
            _fail("Duplicate candidate id")
        _document(c["document"])
        _scope(c["scope"])
        if not isinstance(c["values"], list):
            _fail("Invalid candidate values")
        keys = set()
        for v in c["values"]:
            _value(v)
            if v["key"] in keys:
                _fail("Duplicate metric")
            keys.add(v["key"])
        candidates[cid] = c
    seen = {}
    approved_values = {}
    for e in reg["history"]:
        if not isinstance(e, dict):
            _fail("Invalid history event")
        kind = e.get("type")
        cid = _text(e.get("candidateId"), "history.candidateId", is_id=True)
        if cid not in candidates:
            _fail("History refers to unknown candidate")
        if kind == "staged":
            _keys(e, ("type", "candidateId"), "history staged")
            if cid in seen:
                _fail("Candidate staged twice")
            seen[cid] = "pending"
        elif kind in ("approved", "rejected"):
            _keys(e, ("type", "candidateId", "review"), "history review")
            if seen.get(cid) != "pending":
                _fail("Invalid immutable review transition")
            _review(e["review"])
            c = candidates[cid]
            if kind == "approved":
                if e["review"]["at"] < c["document"]["publishedAt"]:
                    _fail("Approval predates publication")
                # Mirror the JS approve() same-scope/effective-date conflict
                # rule, even when a client submits forged history directly.
                s = c["scope"]
                scope = tuple(s[k] for k in ("region", "city", "zone", "floorMin", "floorMax"))
                for v in c["values"]:
                    k = scope + (c["document"]["effectiveFrom"], v["key"])
                    new_val = (v["status"], v["value"])
                    if k in approved_values and approved_values[k] != new_val:
                        _fail("Conflicting approved value")
                    approved_values[k] = new_val
            seen[cid] = kind
        else:
            _fail("Invalid history event type")
    if list(seen) != list(candidates):
        _fail("Candidates and staged history must have identical order")
    return reg


def _empty():
    return {"revision": 0, "registry": {"schemaVersion": 1, "candidates": [], "history": []}}


def _encode(obj):
    try:
        raw = json.dumps(obj, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode("utf-8")
    except (TypeError, ValueError, UnicodeError, RecursionError):
        _fail("Invalid JSON")
    if len(raw) > MAX_BYTES:
        _fail("Registry exceeds 512 KiB")
    return raw


def _object(pairs):
    result = {}
    for k, v in pairs:
        if k in result or k in RESERVED:
            _fail("Duplicate or reserved JSON field")
        result[k] = v
    return result


class RegistryStore:
    """A read-only GET and atomic CAS save to a dedicated directory.

    Use RegistryStore('/data/normregistry80'). Authentication, authorization,
    request-boundary JSON size/duplicate-key checks, and CSRF are server duties.
    Files are independent of project and watcher data.
    """
    def __init__(self, data_path):
        self.data_path = Path(data_path)
        self.path = self.data_path / "registry.json"
        self._lock = threading.RLock()

    def read(self):
        try:
            with self.path.open("rb") as f:
                raw = f.read(MAX_BYTES + 1)
        except FileNotFoundError:
            return _empty()
        except OSError as exc:
            raise RegistryStorageError("Registry storage unavailable") from exc
        try:
            if len(raw) > MAX_BYTES:
                _fail("Registry too large")
            data = json.loads(raw, object_pairs_hook=_object)
            _keys(data, ("revision", "registry"), "stored data")
            if not _integer(data["revision"]):
                _fail("Invalid stored revision")
            validate_registry(data["registry"])
            _encode(data)
            if data["revision"] == 0 and data != _empty():
                _fail("Invalid zero revision")
            return data
        except (ValueError, TypeError, RecursionError, UnicodeError) as exc:
            raise RegistryStorageError("Stored registry damaged; not overwritten") from exc

    def save(self, request):
        _keys(request, ("baseRevision", "registry"), "save")
        if not _integer(request["baseRevision"]):
            _fail("Invalid base revision")
        # Make immutable from the caller's perspective before validation.
        request = json.loads(_encode(request), object_pairs_hook=_object)
        desired = validate_registry(request["registry"])
        self.data_path.mkdir(parents=True, exist_ok=True, mode=0o700)
        with self._lock:
            with (self.data_path / ".registry.lock").open("a+b") as lockfile:
                if fcntl is not None:
                    fcntl.flock(lockfile.fileno(), fcntl.LOCK_EX)
                try:
                    current = self.read()
                    if request["baseRevision"] != current["revision"]:
                        raise RegistryConflictError("Registry revision conflict")
                    old = current["registry"]
                    for key in ("candidates", "history"):
                        if desired[key][:len(old[key])] != old[key]:
                            raise RegistryConflictError("Existing entries cannot be changed or removed")
                    if desired == old:
                        return current
                    if current["revision"] == MAX_SAFE_INTEGER:
                        raise RegistryConflictError("Revision limit reached")
                    result = {"revision": current["revision"] + 1, "registry": desired}
                    self._write(_encode(result))
                    return result
                finally:
                    if fcntl is not None:
                        fcntl.flock(lockfile.fileno(), fcntl.LOCK_UN)

    def _write(self, raw):
        fd, tmp = tempfile.mkstemp(prefix=".registry-", dir=self.data_path)
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(raw)
                f.flush()
                os.fsync(f.fileno())
            os.replace(tmp, self.path)
        except OSError as exc:
            raise RegistryStorageError("Could not save registry") from exc
        finally:
            if os.path.exists(tmp):
                os.unlink(tmp)
