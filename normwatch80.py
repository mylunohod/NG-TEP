"""Conservative source-page change monitor. Not a normative database updater.

Only review-candidates are produced. No remote resource is followed or
executed; no legal effective-date or applicability is inferred.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from hashlib import sha256
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import tempfile
import threading
import time
from types import MappingProxyType
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin, urlsplit, urlunsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener

try:
    import fcntl
except ImportError:  # Local Windows: thread lock + atomic replacement.
    fcntl = None

DEFAULT_MAX_BYTES = 1024 * 1024
DEFAULT_TIMEOUT = 12.0
HISTORY_LIMIT = 32
EVIDENCE_TEXT_CHARS = 1400
EVIDENCE_LINKS = 24


@dataclass(frozen=True)
class Source:
    id: str
    title: str
    url: str

    def __post_init__(self):
        if not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,79}", self.id):
            raise ValueError("Invalid source id")
        u = urlsplit(self.url)
        if (u.scheme != "https" or not u.hostname or u.username or
                u.password or u.fragment or u.port not in (None, 443) or
                any(c.isspace() for c in self.url)):
            raise ValueError("Source must be a fixed HTTPS URL")
        if not u.path:
            object.__setattr__(self, "url", urlunsplit((u.scheme, u.netloc, "/", u.query, "")))
        if u.hostname in ("localhost",) or "." not in u.hostname:
            raise ValueError("Source host must be an official public domain")


# Deployment code may provide a tuple of developer-reviewed URLs. It must
# NEVER construct Source from request parameters, uploads, or discovered links.
SOURCES: tuple[Source, ...] = ()


@dataclass(frozen=True)
class Response:
    status: int
    url: str
    headers: dict
    body: bytes = b""


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Unavailable(Exception):
    """Fixed diagnostic code safe for UI/log output."""


def fetch(source: Source, validators: dict, timeout: float,
          max_bytes: int) -> Response:
    """GET only one exact URL, without proxy env or redirects."""
    opener = build_opener(ProxyHandler({}), NoRedirect())
    headers = {"User-Agent": "NG-TEP normative source monitor/1.0",
               "Accept": "text/html,text/plain,application/xhtml+xml",
               "Accept-Encoding": "identity"}
    headers.update(validators)
    req = Request(source.url, headers=headers, method="GET")
    deadline = time.monotonic() + timeout
    try:
        try:
            resp = opener.open(req, timeout=timeout)
        except HTTPError as exc:
            with exc:
                if exc.code == 304:
                    return Response(304, exc.geturl(), dict(exc.headers))
                if 300 <= exc.code < 400:
                    raise Unavailable("redirect_blocked") from None
                raise Unavailable(f"http_{exc.code}") from None
        with resp:
            if resp.geturl() != source.url:
                raise Unavailable("url_changed")
            if resp.getcode() != 200:
                raise Unavailable(f"http_{resp.getcode()}")
            h = dict(resp.headers)
            _validate_headers(h, max_bytes)
            body = bytearray()
            while True:
                if time.monotonic() >= deadline:
                    raise Unavailable("timeout")
                # read1 avoids long implicit reads on continuously streaming
                # servers; socket timeout also bounds a stalled read.
                chunk = resp.read1(min(65536, max_bytes + 1 - len(body)))
                if not chunk:
                    break
                body.extend(chunk)
                if len(body) > max_bytes:
                    raise Unavailable("size_limit")
            return Response(200, resp.geturl(), h, bytes(body))
    except (TimeoutError, URLError, OSError) as exc:
        raise Unavailable("network_or_timeout") from exc


def _header(headers, name):
    return next((str(v) for k, v in headers.items()
                 if k.lower() == name.lower()), "")


def _validate_headers(headers, max_bytes):
    content_type = _header(headers, "Content-Type").split(";", 1)[0].strip().lower()
    if content_type not in {"text/html", "text/plain", "application/xhtml+xml"}:
        raise Unavailable("unsupported_content_type")
    encoding = _header(headers, "Content-Encoding").strip().lower()
    if encoding not in ("", "identity"):
        raise Unavailable("unsupported_content_encoding")
    length = _header(headers, "Content-Length")
    if length:
        try:
            content_length = int(length)
        except ValueError:
            raise Unavailable("invalid_content_length") from None
        if content_length < 0:
            raise Unavailable("invalid_content_length")
        if content_length > max_bytes:
            raise Unavailable("size_limit")
    return content_type


class _Page(HTMLParser):
    SKIP = {"script", "style", "template", "noscript", "svg", "head"}
    BLOCK = {"p", "div", "li", "tr", "td", "th", "br", "section", "article",
             "h1", "h2", "h3", "h4", "h5", "h6", "nav", "footer", "header"}

    def __init__(self, base_url):
        super().__init__(convert_charrefs=True)
        self.base_url = base_url
        self.skip = []
        self.text = []
        self.links = set()

    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP:
            self.skip.append(tag)
            return
        if self.skip:
            return
        if tag in self.BLOCK:
            self.text.append(" ")
        if tag == "a":
            href = dict(attrs).get("href")
            if href:
                try:
                    u = urlsplit(urljoin(self.base_url, href.strip()))
                    if u.scheme in ("http", "https") and u.hostname and not u.username and not u.password:
                        self.links.add(urlunsplit((u.scheme.lower(), u.netloc.lower(), u.path, u.query, "")))
                except ValueError:
                    pass

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if self.skip:
            if tag == self.skip[-1]:
                self.skip.pop()
            return
        if tag in self.BLOCK:
            self.text.append(" ")

    def handle_data(self, data):
        if not self.skip:
            self.text.append(data)


def _normalize(response, max_bytes):
    kind = _validate_headers(response.headers, max_bytes)
    if len(response.body) > max_bytes:
        raise Unavailable("size_limit")
    if response.body.startswith(b"%PDF-"):
        raise Unavailable("unsupported_content_type")
    header = _header(response.headers, "Content-Type")
    charset = re.search(r"charset\s*=\s*[\"']?([a-zA-Z0-9_-]+)", header, re.I)
    encoding = charset.group(1).lower() if charset else "utf-8-sig"
    encodings = {"utf-8", "utf8", "utf-8-sig", "windows-1251", "cp1251",
                 "koi8-r", "iso-8859-5", "ascii"}
    if encoding not in encodings:
        raise Unavailable("unsupported_charset")
    try:
        page = response.body.decode(encoding)
    except UnicodeError:
        raise Unavailable("invalid_text_encoding") from None
    if kind == "text/plain":
        words, links = page, []
    else:
        parser = _Page(response.url)
        try:
            parser.feed(page)
            parser.close()
        except (ValueError, AssertionError):
            raise Unavailable("invalid_html") from None
        words, links = "".join(parser.text), sorted(parser.links)
    normalized = re.sub(r"\s+", " ", words).strip()
    if not normalized:
        raise Unavailable("empty_content")
    if len(normalized) < 40:
        raise Unavailable("insufficient_content")
    canonical = json.dumps([normalized, links], ensure_ascii=False,
                           separators=(",", ":")).encode("utf-8")
    return {"digest": sha256(canonical).hexdigest(),
            "evidence": {"text_excerpt": normalized[:EVIDENCE_TEXT_CHARS],
                         "text_chars": len(normalized),
                         "links": [x[:1000] for x in links[:EVIDENCE_LINKS]],
                         "link_count": len(links),
                         "body_sha256": sha256(response.body).hexdigest()}}


def _utc():
    return datetime.now(timezone.utc).isoformat()


class Monitor:
    """Registry and atomic local persistent state under a server-selected path.

    Instantiate once at server startup. Call check only on an explicit
    authenticated request or configured external scheduler.
    """

    def __init__(self, sources=SOURCES, data_dir="/data/normwatch80", *,
                 timeout=DEFAULT_TIMEOUT, max_bytes=DEFAULT_MAX_BYTES,
                 fetcher=fetch):
        registry = {}
        for source in sources:
            if not isinstance(source, Source) or source.id in registry:
                raise ValueError("Invalid or duplicate registered source")
            registry[source.id] = source
        if not (0 < timeout <= 30 and 1 <= max_bytes <= DEFAULT_MAX_BYTES):
            raise ValueError("Unsafe timeout/size configuration")
        self.sources = MappingProxyType(registry)
        self.data_dir = Path(data_dir)
        self.fetcher = fetcher
        self.timeout, self.max_bytes = timeout, max_bytes
        self._lock = threading.RLock()

    def catalog(self):
        return [{"id": s.id, "title": s.title, "url": s.url}
                for s in self.sources.values()]

    def _source(self, source_id):
        if not isinstance(source_id, str) or source_id not in self.sources:
            raise KeyError("Unknown source")
        return self.sources[source_id]

    def _path(self, source):
        return self.data_dir / (source.id + ".json")

    def _load(self, source):
        try:
            state = json.loads(self._path(source).read_text(encoding="utf-8"))
        except FileNotFoundError:
            return {"source_id": source.id, "url": source.url,
                    "history": [], "last_check": None,
                    "pending_review": False}
        if (state.get("source_id") != source.id or state.get("url") != source.url or
                not isinstance(state.get("history"), list) or
                "last_check" not in state or not isinstance(state.get("pending_review"), bool)):
            raise ValueError("State not valid for this source")
        return state

    def _store(self, source, state):
        self.data_dir.mkdir(parents=True, exist_ok=True, mode=0o700)
        fd, tmp = tempfile.mkstemp(prefix=".normwatch-", dir=self.data_dir)
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as f:
                json.dump(state, f, ensure_ascii=False, indent=2)
                f.flush()
                os.fsync(f.fileno())
            os.replace(tmp, self._path(source))
        finally:
            if os.path.exists(tmp):
                os.unlink(tmp)

    def state(self, source_id):
        return self._load(self._source(source_id))

    def check(self, source_id):
        source = self._source(source_id)
        self.data_dir.mkdir(parents=True, exist_ok=True, mode=0o700)
        with self._lock:
            # One process-level lock on Linux containers; Windows local
            # deployments should run as one process.
            with (self.data_dir / ".monitor.lock").open("a+b") as lockfile:
                if fcntl is not None:
                    fcntl.flock(lockfile.fileno(), fcntl.LOCK_EX)
                try:
                    return self._check(source)
                finally:
                    if fcntl is not None:
                        fcntl.flock(lockfile.fileno(), fcntl.LOCK_UN)

    def _check(self, source):
        state = self._load(source)
        previous = state["history"][-1] if state["history"] else None
        validators = {}
        if previous:
            for field, request_header in (("etag", "If-None-Match"),
                                          ("last_modified", "If-Modified-Since")):
                value = previous.get(field)
                if value and len(value) <= 1024 and "\r" not in value and "\n" not in value:
                    validators[request_header] = value
        checked_at = _utc()
        result = {"checked_at": checked_at, "status": "unavailable"}
        try:
            response = self.fetcher(source, validators, self.timeout, self.max_bytes)
            if response.url != source.url:
                raise Unavailable("url_changed")
            if response.status == 304:
                if not previous or not validators:
                    raise Unavailable("unexpected_304")
                result.update(status="unchanged", reason="http_304",
                              digest=previous["digest"])
            elif response.status == 200:
                snap = _normalize(response, self.max_bytes)
                snap.update(observed_at=checked_at,
                            etag=_header(response.headers, "ETag")[:1024],
                            last_modified=_header(response.headers, "Last-Modified")[:1024])
                if previous and previous["digest"] == snap["digest"]:
                    # Revalidation metadata may change independently of text.
                    previous.update(etag=snap["etag"],
                                    last_modified=snap["last_modified"])
                    result.update(status="unchanged", reason="same_digest",
                                  digest=snap["digest"])
                else:
                    snap["kind"] = "candidate" if previous else "baseline"
                    if previous:
                        snap["previous_digest"] = previous["digest"]
                    state["history"] = (state["history"] + [snap])[-HISTORY_LIMIT:]
                    state["pending_review"] = True
                    result.update(status=snap["kind"], reason="different_digest" if previous else "first_observation",
                                  digest=snap["digest"])
            else:
                raise Unavailable("redirect_blocked" if 300 <= response.status < 400 else f"http_{response.status}")
        except Unavailable as exc:
            result["reason"] = str(exc)
        except (TimeoutError, OSError, URLError):
            result["reason"] = "network_or_timeout"
        state["last_check"] = result
        self._store(source, state)
        return state


class WatchStore:
    """Server facade for a build-time source registry (never client-provided).

    data_path is a DIRECTORY, recommended /data/normwatch80.
    read() returns JSON-safe status without calling the network.
    check() checks enabled fixed sources, or returns current status if an
    in-process check is already running. A global process lock on Linux
    prevents parallel processes running duplicate batches.
    """

    def __init__(self, data_path, sources, *, timeout=DEFAULT_TIMEOUT,
                 max_bytes=DEFAULT_MAX_BYTES, fetcher=fetch):
        enabled = []
        self._catalog = []
        seen = set()
        for row in sources:
            if not isinstance(row, dict):
                raise ValueError("Invalid source config")
            source = Source(row["id"], row["title"], row["url"])
            if source.id in seen:
                raise ValueError("Duplicate source")
            seen.add(source.id)
            if not isinstance(row.get("monitor"), bool):
                raise ValueError("monitor must be a boolean")
            # Deliberately whitelist only output columns.
            self._catalog.append({"id": source.id, "title": source.title,
                                  "url": source.url,
                                  "region": str(row.get("region", ""))[:200],
                                  "kind": str(row.get("kind", ""))[:200],
                                  "monitor": row["monitor"],
                                  "note": str(row.get("note", ""))[:800]})
            if row["monitor"]:
                enabled.append(source)
        self._monitor = Monitor(enabled, data_path, timeout=timeout,
                                max_bytes=max_bytes, fetcher=fetcher)
        self._batch_lock = threading.Lock()
        self._volatile_errors = {}

    def read(self):
        items = []
        candidates = []
        for source in self._catalog:
            item = dict(source)
            if not source["monitor"]:
                item.update(status="manual_only", lastCheck=None,
                            pendingReview=False, history=[])
            else:
                try:
                    state = self._monitor.state(source["id"])
                except (ValueError, KeyError, TypeError, OSError):
                    item.update(status="unavailable", lastCheck={
                        "status": "unavailable", "reason": "storage_unavailable"},
                        pendingReview=True, history=[])
                    items.append(item)
                    continue
                last = self._volatile_errors.get(source["id"], state["last_check"])
                item.update(status=last["status"] if last else "not_checked",
                            lastCheck=last, pendingReview=state["pending_review"],
                            history=state["history"])
                for snapshot in state["history"]:
                    if snapshot["kind"] == "candidate":
                        # Include timestamp because a site can revert to an
                        # earlier digest and this remains a distinct event.
                        identifier = sha256((source["id"] + snapshot["observed_at"] +
                                             snapshot["digest"]).encode()).hexdigest()[:24]
                        candidates.append({"id": identifier,
                                           "sourceId": source["id"],
                                           "url": source["url"], "title": source["title"],
                                           "detectedAt": snapshot["observed_at"],
                                           "status": "needs_review",
                                           "digest": snapshot["digest"],
                                           "previousDigest": snapshot["previous_digest"],
                                           "evidence": snapshot["evidence"]})
            items.append(item)
        return {"sources": items,
                "candidates": sorted(candidates, key=lambda x: x["detectedAt"], reverse=True),
                "checking": self._batch_lock.locked(),
                "disclaimer": "Source observations only; no automatic normative approval or update."}

    def check(self):
        acquired = self._batch_lock.acquire(blocking=False)
        if not acquired:
            return self.read()
        try:
            self._monitor.data_dir.mkdir(parents=True, exist_ok=True, mode=0o700)
            with (self._monitor.data_dir / ".batch.lock").open("a+b") as lockfile:
                if fcntl is not None:
                    try:
                        fcntl.flock(lockfile.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
                    except BlockingIOError:
                        data = self.read()
                        data["checking"] = True
                        return data
                try:
                    for source_id in self._monitor.sources:
                        # Failure on one source does not abort others. A
                        # damaged/unwritable file is diagnosed by read().
                        try:
                            self._monitor.check(source_id)
                            self._volatile_errors.pop(source_id, None)
                        except (ValueError, KeyError, TypeError, OSError):
                            self._volatile_errors[source_id] = {
                                "checked_at": _utc(), "status": "unavailable",
                                "reason": "storage_unavailable"}
                            continue
                finally:
                    if fcntl is not None:
                        fcntl.flock(lockfile.fileno(), fcntl.LOCK_UN)
        finally:
            self._batch_lock.release()
        return self.read()
