"""Single-account, private, immutable project snapshots. No external API or agent execution."""
from __future__ import annotations

from contextlib import contextmanager
import datetime as dt
import hashlib
import json
import math
import os
from pathlib import Path
import re
import secrets
import sqlite3

PROJECT_ID = re.compile(r"[a-f0-9]{32}")
REVISION = re.compile(r"[1-9][0-9]{0,8}")
MAX_SNAPSHOT = 24 * 1024 * 1024
MAX_PROJECTS = 300
MAX_REVISIONS = 500
MAX_BYTES = 512 * 1024 * 1024
FORBIDDEN = {"__proto__", "prototype", "constructor"}
REGIONS = {"tver", "batino", "vladimir", "cherepovets", "saratov", "nn", "yaroslavl", "samara"}


class Invalid(ValueError):
    pass


class Conflict(Exception):
    pass


class Missing(Exception):
    pass


def now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def require_id(v):
    if not isinstance(v, str) or not PROJECT_ID.fullmatch(v):
        raise Missing
    return v


def revision(v):
    if type(v) is not int or not 1 <= v <= MAX_REVISIONS:
        raise Invalid("Некорректная ревизия.")
    return v


def expect(body, keys):
    if not isinstance(body, dict) or set(body) != set(keys):
        raise Invalid("Некорректная структура запроса.")
    return body


def snapshot(v):
    # This is an opaque whole-project storage contract, not recalculation or
    # certification of engineering data. The frontend performs full NGSnapshot
    # schema validation both before sending and before applying a returned object.
    if not isinstance(v, dict) or not isinstance(v.get("opt"), dict) or not isinstance(v.get("shared"), dict):
        raise Invalid("Ожидается полный снимок проекта.")
    opt, houses = v["opt"], v.get("houses")
    if (not isinstance(opt.get("name"), str) or not 1 <= len(opt["name"].strip()) <= 300
            or not isinstance(opt.get("region"), str) or opt.get("region") not in REGIONS or opt.get("stage") not in ("pd", "dpt")
            or opt.get("scope") not in ("shared", "separate") or "_norm72" in opt
            or "_norm72Error" in opt or v["shared"].get("mix") is not None
            or not isinstance(houses, list) or not 1 <= len(houses) <= 1000):
        raise Invalid("Некорректные основные поля проекта.")
    for key, choices in {
        "housingClass": ("standard", "business", "businessHigh", "special", "municipal"),
        "popMode": ("estimate", "project"), "nnMode": ("ordinary", "krtLow", "krtHigh"),
        "sarMode": ("noDpt", "dpt"), "sarReconstruction": ("no", "yes"),
        "sarBase": ("area", "people"), "vMode": ("ordinary", "krt"),
        "reduction": ("none", "confirmed"), "ev": ("no", "yes"),
        "contour": ("lot", "quarter", "micro")
    }.items():
        if opt.get(key) is not None and opt[key] not in choices:
            raise Invalid("Неизвестный параметр проекта.")
    for house in houses:
        if not isinstance(house, dict) or not isinstance(house.get("name"), str):
            raise Invalid("Некорректный дом.")
        mix = house.get("mix")
        if house.get("method") not in (None, "direct", "mix"):
            raise Invalid("Некорректный метод расчёта дома.")
        if (mix is not None and (not isinstance(mix, list) or len(mix) > 1000 or
                not all(isinstance(row, dict) for row in mix))) or (house.get("method") == "mix" and not mix):
            raise Invalid("Некорректная квартирография.")
    for k in ("audit", "planning", "electric", "gip", "economy75", "norm72", "locks71", "ready53", "review34", "input60", "concept63", "power60"):
        if v.get(k) is not None and not isinstance(v[k], dict):
            raise Invalid("Некорректная структура модуля.")
    stack, count = [(v, 0)], 0
    while stack:
        item, depth = stack.pop()
        count += 1
        if depth > 40 or count > 900000:
            raise Invalid("Снимок слишком большой или глубоко вложен.")
        if isinstance(item, dict):
            if any(not isinstance(k, str) or k in FORBIDDEN or len(k) > 256 for k in item):
                raise Invalid("Недопустимый ключ.")
            stack.extend((val, depth+1) for val in item.values())
        elif isinstance(item, list):
            stack.extend((val, depth+1) for val in item)
        elif type(item) is int and abs(item) > 9007199254740991:
            raise Invalid("Число превышает безопасную точность JavaScript.")
        elif type(item) is float and not math.isfinite(item):
            raise Invalid("Недопустимое число.")
        elif item is not None and not isinstance(item, (bool, float, int, str)):
            raise Invalid("Недопустимый тип.")
    try:
        # Canonical serialization gives a deterministic content digest. Use no
        # hash-derived IDs in the public API; project IDs are random.
        raw = json.dumps(v, ensure_ascii=False, allow_nan=False, sort_keys=True, separators=(",", ":")).encode("utf-8")
    except (UnicodeError, ValueError, RecursionError, TypeError) as exc:
        raise Invalid("Некорректный JSON.") from exc
    if not 1 <= len(raw) <= MAX_SNAPSHOT:
        raise Invalid("Снимок превышает 24 МиБ.")
    return opt["name"].strip(), raw, hashlib.sha256(raw).hexdigest()


class Store:
    def __init__(self, path):
        self.path = Path(path)
        # Reject symlinks. The containing folder is provisioned inside the private mounted datastore.
        if self.path.is_symlink():
            raise OSError("Invalid project store")
        self.path.parent.mkdir(parents=True, mode=0o700, exist_ok=True)
        if self.path.parent.is_symlink():
            raise OSError("Invalid project store")
        if not self.path.exists():
            try:
                fd = os.open(self.path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
                os.close(fd)
            except FileExistsError:
                pass
        with self.connect() as c:
            c.executescript("""
                CREATE TABLE IF NOT EXISTS projects (
                    id TEXT PRIMARY KEY, created TEXT NOT NULL, updated TEXT NOT NULL,
                    head INTEGER NOT NULL, name TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS snapshots (
                    id TEXT NOT NULL REFERENCES projects(id), rev INTEGER NOT NULL,
                    created TEXT NOT NULL, name TEXT NOT NULL, sha TEXT NOT NULL,
                    size INTEGER NOT NULL, body BLOB NOT NULL, source_rev INTEGER,
                    PRIMARY KEY(id,rev)
                );
                CREATE INDEX IF NOT EXISTS snapshot_revision ON snapshots(id,rev DESC);
            """)

    @contextmanager
    def connect(self):
        c = sqlite3.connect(self.path, timeout=10)
        try:
            c.row_factory = sqlite3.Row
            c.execute("PRAGMA foreign_keys=ON")
            c.execute("PRAGMA synchronous=FULL")
            with c:
                yield c
        finally:
            c.close()

    def _meta(self, c, pid):
        row = c.execute("SELECT id,name,head AS revision,created,updated FROM projects WHERE id=?", (pid,)).fetchone()
        if row is None:
            raise Missing
        return dict(row)

    def _row(self, c, pid, rev):
        r = c.execute("SELECT * FROM snapshots WHERE id=? AND rev=?", (pid, rev)).fetchone()
        if r is None:
            raise Missing
        return r

    def _quota(self, c, size):
        total = c.execute("SELECT COALESCE(SUM(size),0) FROM snapshots").fetchone()[0]
        if total + size > MAX_BYTES:
            raise Conflict("Лимит объёма хранилища достигнут. Ничего не удалено.")

    def list(self):
        with self.connect() as c:
            return [dict(r) for r in c.execute("SELECT id,name,head AS revision,created,updated FROM projects ORDER BY updated DESC,id")]

    def create(self, body):
        name, raw, sha = snapshot(expect(body, {"snapshot"})["snapshot"])
        with self.connect() as c:
            c.execute("BEGIN IMMEDIATE")
            if c.execute("SELECT COUNT(*) FROM projects").fetchone()[0] >= MAX_PROJECTS:
                raise Conflict("Лимит числа проектов достигнут. Ничего не удалено.")
            self._quota(c, len(raw))
            pid, stamp = secrets.token_hex(16), now()
            c.execute("INSERT INTO projects VALUES(?,?,?,?,?)", (pid, stamp, stamp, 1, name))
            c.execute("INSERT INTO snapshots VALUES(?,?,?,?,?,?,?,?)", (pid, 1, stamp, name, sha, len(raw), raw, None))
            return self._meta(c, pid)

    def revisions(self, pid):
        require_id(pid)
        with self.connect() as c:
            meta = self._meta(c, pid)
            rows = c.execute("SELECT rev AS revision,created,name,sha AS sha256,size AS bytes,source_rev AS restoredFrom FROM snapshots WHERE id=? ORDER BY rev DESC", (pid,))
            return {"project": meta, "revisions": [dict(r) for r in rows]}

    def get(self, pid, rev=None):
        require_id(pid)
        with self.connect() as c:
            # One read transaction pins consistent head and immutable body.
            c.execute("BEGIN")
            meta = self._meta(c, pid)
            r = self._row(c, pid, meta["revision"] if rev is None else revision(rev))
            raw = bytes(r["body"])
            if len(raw) != r["size"] or hashlib.sha256(raw).hexdigest() != r["sha"]:
                raise sqlite3.DatabaseError("Snapshot integrity mismatch")
            return {"project": meta, "revision": r["rev"], "created": r["created"],
                    "sha256": r["sha"], "snapshot": json.loads(raw)}

    def save(self, pid, body):
        require_id(pid)
        b = expect(body, {"baseRevision", "snapshot"})
        base = revision(b["baseRevision"])
        name, raw, sha = snapshot(b["snapshot"])
        return self._append(pid, base, (name, raw, sha), None)

    def restore(self, pid, body):
        require_id(pid)
        b = expect(body, {"baseRevision", "sourceRevision"})
        return self._append(pid, revision(b["baseRevision"]), None, revision(b["sourceRevision"]))

    def _append(self, pid, base, value, source):
        with self.connect() as c:
            c.execute("BEGIN IMMEDIATE")
            meta = self._meta(c, pid)
            if meta["revision"] != base:
                raise Conflict("Проект уже изменён. Откройте свежую ревизию; ваши данные не удалены.")
            if base >= MAX_REVISIONS:
                raise Conflict("Лимит ревизий достигнут. Ничего не удалено.")
            if source is not None:
                r = self._row(c, pid, source)
                raw = bytes(r["body"])
                if len(raw) != r["size"] or hashlib.sha256(raw).hexdigest() != r["sha"]:
                    raise sqlite3.DatabaseError("Snapshot integrity mismatch")
                name, sha = r["name"], r["sha"]
            else:
                name, raw, sha = value
                previous = self._row(c, pid, base)
                if previous["sha"] == sha:
                    return meta  # Idempotent no-change save at the same head.
            self._quota(c, len(raw))
            new, stamp = base + 1, now()
            c.execute("INSERT INTO snapshots VALUES(?,?,?,?,?,?,?,?)", (pid, new, stamp, name, sha, len(raw), raw, source))
            c.execute("UPDATE projects SET name=?,head=?,updated=? WHERE id=? AND head=?", (name, new, stamp, pid, base))
            return self._meta(c, pid)


def capabilities():
    # Description is typed, read-only discovery for a future adapter. No
    # machine credential, MCP transport or model/tool execution is provisioned.
    return {"schema": "NGTEP_PROJECTS_API_V1", "access": "single-account-basic",
            "mcp": {"status": "not-configured", "transportAvailable": False, "readOnlyPreparation": True},
            "read": [{"name": "list_projects", "method": "GET", "path": "/api/projects", "input": {}},
                     {"name": "read_project", "method": "GET", "path": "/api/projects/{id}", "input": {"id": "32 lowercase hexadecimal characters"}},
                     {"name": "list_revisions", "method": "GET", "path": "/api/projects/{id}/revisions", "input": {"id": "32 lowercase hexadecimal characters"}},
                     {"name": "read_revision", "method": "GET", "path": "/api/projects/{id}/revisions/{revision}", "input": {"id": "32 lowercase hexadecimal characters", "revision": "integer 1..500"}}],
            "write": {"auth": "basic+origin+session", "requiresExplicitConfirmation": True,
                      "baseRevisionRequired": True, "deleteAvailable": False},
            "limits": {"snapshotBytes": MAX_SNAPSHOT, "projects": MAX_PROJECTS, "revisionsPerProject": MAX_REVISIONS},
            "validation": "storage-envelope; full calculation snapshot validation in browser"}
