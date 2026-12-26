import base64
import functools
import http.client
import json
from pathlib import Path
import tempfile
import threading
import unittest

import parcel
import server

ORIGIN = "https://example.invalid"
AUTH = "Basic " + base64.b64encode(b"smoke:synthetic_test_password_123").decode()
CAD = "69:99:9999999:991"
KEY = "synthetic_key_not_real"
DOCUMENT = {"schema": "NG_SNAPSHOT_V2", "version": 2, "app": "0.75",
            "records": [{"variant": "Учебный", "snapshot": {"opt": {"name": "Учебный"}}}]}


class RuntimeTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.calls = []
        self.failure = None

        def test_lookup(cn, token):
            self.calls.append((cn, token))
            if self.failure:
                if isinstance(self.failure, Exception):
                    raise self.failure
                return self.failure
            return {"area_number": cn, "irrelevant": "must not appear",
                    "data": {"area_data": {"cad_num": cn, "specified_area": 1000, "private_owner": "ignored"},
                             "area_geometry": {"type": "Polygon", "coordinates": [[[32, 54], [32, 54.001], [32.001, 54.001], [32, 54]]]},
                             "area_pzz": {"zones": [{"zone_code": "Тест", "legal_act": {"number": "У1", "extra": "ignored"}}]},
                             "private_extra": "ignored"}}

        cfg = server.Config("smoke", "synthetic_test_password_123", ORIGIN, KEY, self.temp.name)
        self.s = server.create_server(cfg, port=0, bind="127.0.0.1", lookup=test_lookup)
        self.t = threading.Thread(target=self.s.serve_forever)
        self.t.start()

    def tearDown(self):
        self.s.shutdown()
        self.s.server_close()
        self.t.join()
        self.temp.cleanup()

    def req(self, method, path, body=None, *, auth=True, csrf=False, origin=ORIGIN, headers=None):
        h = dict(headers or {})
        if auth: h["Authorization"] = AUTH
        if csrf: h.update({"Origin": origin, "X-TEP-Session": self.s.nonce})
        if body is not None:
            if not isinstance(body, bytes): body = json.dumps(body).encode()
            h["Content-Type"] = "application/json"
        c = http.client.HTTPConnection("127.0.0.1", self.s.server_port, timeout=5)
        try:
            c.request(method, path, body=body, headers=h)
            resp = c.getresponse()
            raw = resp.read()
            return resp.status, raw, dict(resp.getheaders())
        finally:
            c.close()

    def test_auth_fail_closed(self):
        self.assertEqual(self.req("GET", "/healthz", auth=False)[0], 200)
        for path in ("/", "/index.html", "/server-backup.html", "/app.js", "/api/session", "/api/backups"):
            code, raw, headers = self.req("GET", path, auth=False)
            self.assertEqual(code, 401, path)
            self.assertIn("WWW-Authenticate", headers)
            self.assertNotIn(KEY.encode(), raw)
        self.assertEqual(self.req("POST", "/api/parcel", {"cad": CAD}, auth=False)[0], 401)
        self.assertEqual(self.req("GET", "/", auth=False, headers={"Authorization":"Basic !!!"})[0], 401)

    def test_static_and_traversal(self):
        code, raw, headers = self.req("GET", "/")
        self.assertEqual(code, 200)
        self.assertIn("АЛЬФА".encode(), raw)
        self.assertIn(b"server-backup.html", raw)
        scope = self.s.config.history_profile
        self.assertIn(f'name="ng-history-profile" content="{scope}"'.encode(), raw)
        self.assertNotEqual(scope, server.Config("other", "synthetic_test_password_123", ORIGIN, KEY, self.temp.name).history_profile)
        self.assertNotIn(KEY.encode(), raw)
        self.assertEqual(self.req("GET", "/server-backup.html")[0], 200)
        for path in ("/.env", "/../server.py", "/%2e%2e/server.py", "/data/", "/vendor/", "/api/backups/../../server.py"):
            self.assertEqual(self.req("GET", path)[0], 404, path)
        self.assertEqual(headers["Cache-Control"], "private, no-store")
        self.assertIn("frame-ancestors 'none'", headers["Content-Security-Policy"])

    def test_session_no_key(self):
        status, raw, _ = self.req("GET", "/api/session")
        self.assertEqual(status, 200)
        obj = json.loads(raw)
        self.assertTrue(obj["configured"])
        self.assertEqual(obj["transport"], "web74")
        self.assertEqual(obj["session"], self.s.nonce)
        self.assertNotIn(KEY.encode(), raw)

    def test_csrf_requires_explicit_origin_session_and_consent(self):
        q = {"cad": CAD, "demo": False, "consent": True}
        for kwargs in ({}, {"csrf": True, "origin": "https://attacker.invalid"}, {"headers":{"X-TEP-Session":"wrong","Origin":ORIGIN}}):
            self.assertEqual(self.req("POST", "/api/parcel", q, **kwargs)[0], 403)
        self.assertEqual(self.req("POST", "/api/parcel", dict(q, consent=False), csrf=True)[0], 422)
        self.assertEqual(self.req("POST", "/api/parcel", dict(q, unexpected=True), csrf=True)[0], 422)
        self.assertEqual(self.req("POST", "/api/parcel", dict(q, cad=parcel.DEMO), csrf=True)[0], 422)
        self.assertEqual(self.req("POST", "/api/parcel", dict(q, demo=True), csrf=True)[0], 422)
        self.assertEqual(self.calls, [])

    def test_demo_and_paid_one_call_no_secrets(self):
        code, raw, _ = self.req("POST", "/api/parcel", {"cad": parcel.DEMO, "demo":True,"consent":True}, csrf=True)
        self.assertEqual(code, 200)
        self.assertEqual(self.calls, [(parcel.DEMO, "demo")])
        code, raw, _ = self.req("POST", "/api/parcel", {"cad": CAD, "demo":False,"consent":True}, csrf=True)
        self.assertEqual(code, 200)
        self.assertEqual(self.calls, [(parcel.DEMO, "demo"), (CAD, KEY)])
        for hidden in (KEY, "private_owner", "private_extra", "extra", "irrelevant"):
            self.assertNotIn(hidden.encode(), raw)
        self.assertEqual(json.loads(raw)["data"]["area_data"]["specified_area"], 1000)

    def test_provider_failure_never_echoes_key_or_repeat(self):
        self.failure = RuntimeError("secret " + KEY)
        q = {"cad": CAD, "demo": False, "consent": True}
        code, raw, _ = self.req("POST", "/api/parcel", q, csrf=True)
        self.assertEqual(code, 502)
        self.assertNotIn(KEY.encode(), raw)
        self.assertEqual(len(self.calls), 1)
        # The response body may reach the test client just before the handler's
        # finally block releases the provider lock. These are sequential failure
        # cases (not a concurrency test); synchronize before the next request.
        self.assertTrue(self.s.busy.acquire(timeout=2))
        self.s.busy.release()
        self.failure = {"area_number": CAD, "data": {"area_data": {"cad_num": CAD+"2"}}}
        self.assertEqual(self.req("POST", "/api/parcel", q, csrf=True)[0], 502)
        self.assertTrue(self.s.busy.acquire(timeout=2))
        self.s.busy.release()
        self.failure = {"area_number": CAD, "data": {"area_data": {"cad_num": CAD, "readable_address": KEY}}}
        code, raw, _ = self.req("POST", "/api/parcel", q, csrf=True)
        self.assertEqual(code, 502)
        self.assertNotIn(KEY.encode(), raw)

    def test_no_paid_key(self):
        self.s.config.api_token = ""
        code, _, _ = self.req("POST", "/api/parcel", {"cad": CAD, "demo":False,"consent":True}, csrf=True)
        self.assertEqual(code, 409)
        self.assertEqual(self.calls, [])

    def test_backup_manual_restore_and_persistence(self):
        self.assertEqual(self.req("POST", "/api/backups", DOCUMENT)[0], 403)
        self.assertEqual(self.req("POST", "/api/backups", {"not":"backup"}, csrf=True)[0], 422)
        payload = json.dumps(DOCUMENT, ensure_ascii=False).encode()
        code, raw, _ = self.req("POST", "/api/backups", payload, csrf=True)
        self.assertEqual(code, 201)
        first = json.loads(raw)["id"]
        code, raw, _ = self.req("POST", "/api/backups", payload, csrf=True)
        self.assertEqual(code, 201)
        second = json.loads(raw)["id"]
        self.assertNotEqual(first, second)
        self.assertEqual(self.req("GET", "/api/backups", auth=False)[0], 401)
        listing = json.loads(self.req("GET", "/api/backups")[1])
        self.assertEqual(len(listing["backups"]), 2)
        self.assertEqual(self.req("GET", "/api/backups/" + first)[1], payload)
        f = Path(self.temp.name) / "backups" / (first+".json")
        self.assertEqual(f.read_bytes(), payload)
        self.assertEqual(f.stat().st_mode & 0o777, 0o600)
        # Reconfigure with the same durable volume. Upload survives.
        cfg = server.Config("smoke", "synthetic_test_password_123", ORIGIN, "", self.temp.name)
        self.assertEqual((cfg.data / (first+".json")).read_bytes(), payload)

    def test_bad_json_and_backup_limit(self):
        self.assertEqual(self.req("POST", "/api/backups", b'{"schema":"NG_SNAPSHOT_V2","__proto__":{}}', csrf=True)[0], 422)
        self.assertEqual(self.req("POST", "/api/backups", b'{"schema":"NG_SNAPSHOT_V2","schema":"duplicate"}', csrf=True)[0], 422)
        for i in range(server.BACKUP_COUNT):
            (self.s.config.data / ("20260101T000000Z-"+f"{i:016x}"+".json")).write_bytes(b"{}")
        self.assertEqual(self.req("POST", "/api/backups", DOCUMENT, csrf=True)[0], 409)
        self.assertEqual(len(list(self.s.config.data.glob("*.json"))), server.BACKUP_COUNT)


class ConfigurationTests(unittest.TestCase):
    def test_missing_and_invalid_config(self):
        with tempfile.TemporaryDirectory() as td:
            for username, password, origin in [("", "synthetic_password_123", ORIGIN),
                    ("smoke", "", ORIGIN),
                    ("smoke", "synthetic_password_123", "http://example.invalid"),
                    ("smoke", "synthetic_password_123", ORIGIN+"/")]:
                with self.assertRaises(ValueError):
                    server.Config(username,password,origin,"",td)
