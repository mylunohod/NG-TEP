"""Authenticated local HTTP API tests, no outbound requests."""
import base64
import http.client
import json
from pathlib import Path
import tempfile
import threading
import unittest
from unittest.mock import Mock
import server
import normwatch80
from test_normregistry80 import reg, proposal

ORIGIN = "https://example.test"
SOURCE = "https://example.gov.ru/doc"
AUTH = "Basic " + base64.b64encode(b"operator:abcdefghijklmnop").decode()


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.fetch = Mock(return_value=normwatch80.Response(200, SOURCE, {"Content-Type": "text/plain"}, b"Official normative page text with enough content for monitoring."))
        cfg = server.Config("operator", "abcdefghijklmnop", ORIGIN, data=self.temp.name)
        sources = [{"id": "test-reg", "title": "Registry", "url": SOURCE, "monitor": True}]
        self.s = server.create_server(cfg, port=0, bind="127.0.0.1", norm_sources=sources, norm_fetcher=self.fetch)
        self.worker = threading.Thread(target=self.s.serve_forever, daemon=True)
        self.worker.start()
        self.addCleanup(self.s.server_close)
        self.addCleanup(self.worker.join, 2)
        self.addCleanup(self.s.shutdown)

    def req(self, method, path, *, auth=True, csrf=True, obj=None, raw=None):
        headers = {}
        if auth:
            headers["Authorization"] = AUTH
        if method == "POST":
            headers["Content-Type"] = "application/json"
            if csrf:
                headers["Origin"] = ORIGIN
                headers["X-TEP-Session"] = self.s.nonce
        if obj is not None:
            raw = json.dumps(obj).encode()
        with_connection = http.client.HTTPConnection("127.0.0.1", self.s.server_port, timeout=3)
        try:
            with_connection.request(method, path, body=raw, headers=headers)
            response = with_connection.getresponse()
            body = response.read()
            return response.status, json.loads(body) if body else {}
        finally:
            with_connection.close()

    def test_auth_and_no_network_on_get(self):
        for endpoint in ("/api/normregistry", "/api/normwatch"):
            self.assertEqual(self.req("GET", endpoint, auth=False)[0], 401)
            self.assertEqual(self.req("GET", endpoint)[0], 200)
        self.assertFalse((Path(self.temp.name) / "normregistry80").exists())
        self.fetch.assert_not_called()

    def test_registry_csrf_cas_and_duplicate_json_key(self):
        obj = {"baseRevision": 0, "registry": reg(proposal())}
        self.assertEqual(self.req("POST", "/api/normregistry", auth=False, obj=obj)[0], 401)
        self.assertEqual(self.req("POST", "/api/normregistry", csrf=False, obj=obj)[0], 403)
        self.assertEqual(self.req("POST", "/api/normregistry", raw=b'{"baseRevision":0,"baseRevision":0,"registry":{}}')[0], 400)
        code, result = self.req("POST", "/api/normregistry", obj=obj)
        self.assertEqual(code, 200)
        self.assertEqual(result["revision"], 1)
        self.assertEqual(self.req("GET", "/api/normregistry")[1], result)
        self.assertEqual(self.req("POST", "/api/normregistry", obj=obj)[0], 409)
        self.assertEqual(self.req("POST", "/api/normregistry", obj={"baseRevision": 1, "registry": reg()})[0], 409)
        self.fetch.assert_not_called()

    def test_watch_csrf_url_denial_throttle_and_fixed_source(self):
        self.assertEqual(self.req("POST", "/api/normwatch/check", auth=False, obj={})[0], 401)
        self.assertEqual(self.req("POST", "/api/normwatch/check", csrf=False, obj={})[0], 403)
        self.assertEqual(self.req("POST", "/api/normwatch/check", obj={"url": "https://evil.example/"} )[0], 400)
        self.fetch.assert_not_called()
        code, result = self.req("POST", "/api/normwatch/check", obj={})
        self.assertEqual(code, 200)
        self.assertEqual(result["sources"][0]["status"], "baseline")
        self.fetch.assert_called_once()
        self.assertEqual(self.fetch.call_args.args[0].url, SOURCE)
        self.assertEqual(self.req("POST", "/api/normwatch/check", obj={})[0], 429)
        self.assertEqual(self.req("GET", "/api/normwatch")[0], 200)
        self.fetch.assert_called_once()

    def test_registry_corruption_unavailable_and_unchanged(self):
        p = Path(self.temp.name) / "normregistry80"
        p.mkdir()
        (p / "registry.json").write_bytes(b"bad")
        self.assertEqual(self.req("GET", "/api/normregistry")[0], 503)
        self.assertEqual(self.req("POST", "/api/normregistry", obj={"baseRevision": 0, "registry": reg()})[0], 503)
        self.assertEqual((p / "registry.json").read_bytes(), b"bad")

    def test_session_and_missing_watch_configuration(self):
        _, status = self.req("GET", "/api/session")
        self.assertTrue(status["norm80"])
        self.assertTrue(status["norm80Watch"])
        self.s.normwatch = None
        self.assertEqual(self.req("GET", "/api/normwatch")[0], 503)
        self.assertEqual(self.req("POST", "/api/normwatch/check", obj={})[0], 503)

if __name__ == "__main__":
    unittest.main()
