"""Offline-only checks. No outbound network calls."""
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch
from urllib.error import HTTPError

from normwatch80 import (Monitor, Source, Response, NoRedirect, fetch,
                         HISTORY_LIMIT, Unavailable)

URL = "https://example.gov.ru/documents/norms"
SRC = Source("norms", "Official registry (test fixture)", URL)
HTML = b"<html><body><p>Official normative registry publication test text.</p><a href='/law1'>Law 1</a></body></html>"


def page(body=HTML, **headers):
    return Response(200, URL, {"Content-Type": "text/html; charset=utf-8", **headers}, body)


class MonitorTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.fetch = Mock()
        self.m = Monitor((SRC,), self.tmp.name, fetcher=self.fetch)

    def test_explicit_catalog_no_fetch_on_construct_or_state(self):
        self.assertEqual(self.m.catalog(), [{"id": "norms", "title": SRC.title, "url": URL}])
        self.assertIsNone(self.m.state("norms")["last_check"])
        self.fetch.assert_not_called()

    def test_unknown_id_and_arbitrary_input_no_fetch(self):
        for value in ("https://attacker.example", "../norms", {"url": URL}, None):
            with self.assertRaises(KeyError):
                self.m.check(value)
        self.fetch.assert_not_called()

    def baseline(self):
        self.fetch.return_value = page(ETag='"abc"', **{"Last-Modified": "Mon, 01 Jan 2024 00:00:00 GMT"})
        state = self.m.check("norms")
        self.assertEqual(state["last_check"]["status"], "baseline")
        self.assertTrue(state["pending_review"])
        self.assertEqual(len(state["history"]), 1)
        return state

    def test_baseline_persistence_evidence(self):
        state = self.baseline()
        snap = state["history"][0]
        self.assertEqual(64, len(snap["digest"]))
        self.assertEqual(snap["evidence"]["links"], ["https://example.gov.ru/law1"])
        self.assertIn("normative registry", snap["evidence"]["text_excerpt"])
        other = Monitor((SRC,), self.tmp.name, fetcher=self.fetch)
        self.assertEqual(state, other.state("norms"))
        self.assertTrue((Path(self.tmp.name) / "norms.json").exists())

    def test_304_requires_existing_validators(self):
        self.fetch.return_value = Response(304, URL, {})
        self.assertEqual(self.m.check("norms")["last_check"]["reason"], "unexpected_304")
        self.baseline()
        self.fetch.return_value = Response(304, URL, {})
        state = self.m.check("norms")
        self.assertEqual(state["last_check"]["status"], "unchanged")
        self.assertTrue(state["pending_review"])
        self.assertEqual(self.fetch.call_args.args[1], {
            "If-None-Match": '"abc"',
            "If-Modified-Since": "Mon, 01 Jan 2024 00:00:00 GMT",
        })

    def test_changed_text_and_link_create_candidate(self):
        base = self.baseline()
        self.fetch.return_value = page(HTML.replace(b"/law1", b"/law2"))
        state = self.m.check("norms")
        self.assertEqual(state["last_check"]["status"], "candidate")
        self.assertEqual(state["history"][1]["previous_digest"], base["history"][0]["digest"])
        self.assertEqual(state["history"][1]["evidence"]["links"], ["https://example.gov.ru/law2"])
        self.assertTrue(state["pending_review"])
        self.fetch.return_value = page(HTML.replace(b"/law1", b"/law2").replace(b"publication", b"amendment"))
        self.assertEqual(self.m.check("norms")["last_check"]["status"], "candidate")

    def test_whitespace_scripts_and_fragments_normalized(self):
        base = self.baseline()
        self.fetch.return_value = page(HTML.replace(b" normative ", b"   normative\n  ")
                                       .replace(b"</body>", b"<script>var date=42;</script></body>")
                                       .replace(b"/law1", b"/law1#foo"))
        state = self.m.check("norms")
        self.assertEqual(state["last_check"]["status"], "unchanged")
        self.assertEqual(base["history"][0]["digest"], state["history"][0]["digest"])
        self.assertEqual(len(state["history"]), 1)

    def test_failure_after_prior_success_never_means_unchanged(self):
        base = self.baseline()
        for response, reason in [
                (Response(503, URL, {}), "http_503"),
                (Response(302, URL, {"Location": "https://bad.example"}), "redirect_blocked"),
                (Response(200, "https://bad.example/", {"Content-Type": "text/html"}, HTML), "url_changed"),
                (Response(200, URL, {"Content-Type": "application/pdf"}, b"%PDF-1"), "unsupported_content_type"),
                (page(b"%PDF-1"), "unsupported_content_type"),
                (page(b"A"*1048577), "size_limit"),
                (page(**{"Content-Length": "1048577"}), "size_limit"),
                (page(**{"Content-Encoding": "gzip"}), "unsupported_content_encoding"),
                (page(b""), "empty_content"),
                (page(b"\xff"), "invalid_text_encoding"),
            ]:
            with self.subTest(reason=reason):
                self.fetch.return_value = response
                state = self.m.check("norms")
                self.assertEqual(state["last_check"]["status"], "unavailable")
                self.assertEqual(state["last_check"]["reason"], reason)
                self.assertEqual(state["history"], base["history"])
                self.assertTrue(state["pending_review"])
        self.fetch.side_effect = TimeoutError()
        state = self.m.check("norms")
        self.assertEqual(state["last_check"]["reason"], "network_or_timeout")
        self.assertEqual(state["history"], base["history"])

    def test_history_bounded_preserves_predecessor_digest(self):
        for i in range(HISTORY_LIMIT + 5):
            self.fetch.return_value = page(HTML + f"<p>Revision {i}</p>".encode())
            state = self.m.check("norms")
        self.assertEqual(len(state["history"]), HISTORY_LIMIT)
        self.assertEqual(state["history"][1]["previous_digest"],
                         state["history"][0]["digest"])
        self.assertTrue(state["pending_review"])

    def test_bad_state_refuses_overwrite(self):
        path = Path(self.tmp.name) / "norms.json"
        path.write_text('broken')
        with self.assertRaises(json.JSONDecodeError):
            self.m.check("norms")
        self.assertEqual(path.read_text(), 'broken')
        self.fetch.assert_not_called()

    def test_atomic_failed_replace_retains_previous_state(self):
        before = self.baseline()
        self.fetch.return_value = page(HTML + b"Update")
        with patch("normwatch80.os.replace", side_effect=OSError("disk")):
            with self.assertRaises(OSError):
                self.m.check("norms")
        self.assertEqual(self.m.state("norms"), before)
        self.assertFalse(list(Path(self.tmp.name).glob(".normwatch-*")))

    def test_validation(self):
        for address in ("http://example.gov.ru/x", "https://user:pass@example.gov.ru/x",
                        "https://localhost/x", "https://example.gov.ru:8443/x",
                        "https://example.gov.ru/x#fragment"):
            with self.assertRaises(ValueError):
                Source("s", "title", address)
        with self.assertRaises(ValueError):
            Monitor((SRC, SRC), self.tmp.name)
        with self.assertRaises(ValueError):
            Monitor((SRC,), self.tmp.name, max_bytes=1000000000)


class TransportTests(unittest.TestCase):
    def test_deny_redirect_even_same_host(self):
        self.assertIsNone(NoRedirect().redirect_request(None, None, 302, "", {}, URL+"/next"))

    @patch("normwatch80.build_opener")
    def test_http_redirect_no_follow(self, build):
        opener = build.return_value
        opener.open.side_effect = HTTPError(URL, 302, "Redirect",
                                            {"Location": "http://localhost/"}, io.BytesIO())
        with self.assertRaisesRegex(Unavailable, "redirect_blocked"):
            fetch(SRC, {}, 1, 200)
        opener.open.assert_called_once()

    @patch("normwatch80.build_opener")
    def test_http_304_no_body(self, build):
        build.return_value.open.side_effect = HTTPError(URL, 304, "Not modified", {}, io.BytesIO())
        self.assertEqual(fetch(SRC, {"If-None-Match": '"abc"'}, 1, 200).status, 304)

    @patch("normwatch80.build_opener")
    def test_stream_limit_no_unbounded_read(self, build):
        resp = Mock()
        resp.__enter__ = Mock(return_value=resp)
        resp.__exit__ = Mock(return_value=False)
        resp.geturl.return_value = URL
        resp.getcode.return_value = 200
        resp.headers = {"Content-Type": "text/plain"}
        resp.read1.return_value = b"x"*101
        build.return_value.open.return_value = resp
        with self.assertRaisesRegex(Unavailable, "size_limit"):
            fetch(SRC, {}, 1, 100)
        resp.read1.assert_called_once_with(101)



class WatchStoreTests(unittest.TestCase):
    def test_build_config_and_candidates(self):
        from normwatch80 import WatchStore
        with tempfile.TemporaryDirectory() as d:
            transport = Mock(return_value=page())
            store = WatchStore(d, [{"id": SRC.id, "title": SRC.title, "url": URL,
                                   "region": "test", "kind": "official", "monitor": True},
                                  {"id": "manual", "title": "Manual", "url": "https://example.gov.ru/manual",
                                   "region": "test", "kind": "official", "monitor": False}],
                               fetcher=transport)
            self.assertEqual(store.read()["sources"][0]["status"], "not_checked")
            self.assertEqual(store.read()["sources"][1]["status"], "manual_only")
            transport.assert_not_called()
            self.assertEqual(store.check()["sources"][0]["status"], "baseline")
            transport.assert_called_once()
            transport.return_value = page(HTML + b"Update")
            changed = store.check()
            self.assertEqual(changed["sources"][0]["status"], "candidate")
            self.assertEqual(changed["candidates"][0]["sourceId"], SRC.id)
            self.assertEqual(changed["candidates"][0]["status"], "needs_review")
            self.assertFalse(changed["checking"])
            self.assertEqual(transport.call_count, 2)
            self.assertEqual(json.loads(json.dumps(store.read())), store.read())

    def test_batch_not_reentrant(self):
        from normwatch80 import WatchStore
        with tempfile.TemporaryDirectory() as d:
            transport = Mock(return_value=page())
            store = WatchStore(d, [{"id": SRC.id, "title": SRC.title, "url": URL, "monitor": True}],
                               fetcher=transport)
            with store._batch_lock:
                self.assertTrue(store.check()["checking"])
            transport.assert_not_called()

    def test_write_failure_reported_as_unavailable(self):
        from normwatch80 import WatchStore
        with tempfile.TemporaryDirectory() as d:
            transport = Mock(return_value=page())
            store = WatchStore(d, [{"id": SRC.id, "title": SRC.title, "url": URL, "monitor": True}],
                               fetcher=transport)
            store.check()
            with patch("normwatch80.os.replace", side_effect=OSError("disk")):
                state = store.check()
            self.assertEqual(state["sources"][0]["status"], "unavailable")
            self.assertEqual(state["sources"][0]["lastCheck"]["reason"], "storage_unavailable")
            self.assertEqual(len(state["sources"][0]["history"]), 1)


if __name__ == "__main__":
    unittest.main()
