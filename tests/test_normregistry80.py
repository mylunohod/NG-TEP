import copy
import json
import re
from pathlib import Path
import tempfile
import threading
import unittest
from unittest.mock import patch

from normregistry80 import RegistryStore, RegistryValidationError, RegistryConflictError, RegistryStorageError, MAX_BYTES, METRICS


def proposal(cid="a", number=130):
    return {"id": cid, "document": {"id": "pzz-1", "title": "ПЗЗ", "revision": "1",
        "url": "https://example.gov.ru/doc", "publishedAt": "2025-01-01", "effectiveFrom": "2025-02-01"},
        "scope": {"region": "33", "city": "Владимир", "zone": None, "floorMin": None, "floorMax": None},
        "values": [{"key": "school_per_1000", "unit": "places/1000_people", "status": "value",
                    "value": number, "evidence": "Пункт 5, стр. 10", "domains": ["social"]}]}


def reg(*candidates):
    return {"schemaVersion": 1, "candidates": list(candidates),
            "history": [{"type": "staged", "candidateId": c["id"]} for c in candidates]}


def review(cid, kind="approved", at="2025-01-01"):
    return {"type": kind, "candidateId": cid, "review": {"reviewer": "ГИП", "note": "Сверено", "at": at}}


class RegistryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / "registry"
        self.store = RegistryStore(self.path)

    def test_get_is_not_creating_or_writing(self):
        data = self.store.read()
        self.assertEqual(data, {"revision": 0, "registry": reg()})
        self.assertFalse(self.path.exists())

    def test_approval_and_revision(self):
        first = self.store.save({"baseRevision": 0, "registry": reg(proposal())})
        self.assertEqual(first["revision"], 1)
        approved = copy.deepcopy(first["registry"])
        approved["history"].append(review("a"))
        second = self.store.save({"baseRevision": 1, "registry": approved})
        self.assertEqual(second["revision"], 2)
        self.assertEqual(second, RegistryStore(self.path).read())
        self.assertEqual(second, self.store.save({"baseRevision": 2, "registry": approved}))

    def test_stale_cas_denied(self):
        self.store.save({"baseRevision": 0, "registry": reg(proposal())})
        with self.assertRaises(RegistryConflictError):
            self.store.save({"baseRevision": 0, "registry": reg(proposal("b"))})

    def test_immutable_candidates_and_history(self):
        reviewed = reg(proposal())
        reviewed["history"].append(review("a", "rejected"))
        baseline = self.store.save({"baseRevision": 0, "registry": reviewed})
        updates = [reg(), reg(proposal()), reg(proposal(number=140))]
        changed = copy.deepcopy(reviewed)
        changed["history"][1]["review"]["note"] = "rewritten"
        updates.append(changed)
        inverted = copy.deepcopy(reviewed)
        inverted["history"][1]["type"] = "approved"
        updates.append(inverted)
        for value in updates:
            with self.subTest(value=value), self.assertRaises(RegistryConflictError):
                self.store.save({"baseRevision": 1, "registry": value})
        self.assertEqual(self.store.read(), baseline)

    def test_schema_errors_no_data_creation(self):
        bad = []
        for field, value in [("id", "__proto__"), ("id", " x "),
                             ("id", 1), ("values", {})]:
            c = proposal()
            c[field] = value
            bad.append(reg(c))
        for field, value in [("url", "http://example.gov.ru"),
                             ("url", "https://user:pw@example.gov.ru"),
                             ("url", "https:///bad"), ("publishedAt", "2025-02-30")]:
            c = proposal()
            c["document"][field] = value
            bad.append(reg(c))
        for field, value in [("unit", "m2"), ("value", True), ("value", -1),
                              ("value", float("inf")), ("value", float("nan")),
                              ("status", "unknown"), ("domains", ["parking"]),
                              ("domains", ["social", "social"])]:
            c = proposal()
            c["values"][0][field] = value
            bad.append(reg(c))
        c = proposal()
        c["scope"]["floorMin"] = 2
        bad.append(reg(c))
        c = proposal()
        c["document"]["extra"] = "surprise"
        bad.append(reg(c))
        c = proposal()
        c["values"].append(copy.deepcopy(c["values"][0]))
        bad.append(reg(c))
        bad.extend([reg(proposal(), proposal()), {"schemaVersion": True, "candidates": [], "history": []}])
        for value in bad:
            with self.subTest(value=value), self.assertRaises(RegistryValidationError):
                self.store.save({"baseRevision": 0, "registry": value})
        self.assertFalse(self.path.exists())

    def test_invalid_transitions_and_approval_conflict(self):
        for history in [[review("a")], [{"type": "staged", "candidateId": "a"}, review("a"), review("a", "rejected")],
                        [{"type": "staged", "candidateId": "a"}, review("a", at="2024-12-31")]]:
            val = reg(proposal())
            val["history"] = history
            with self.assertRaises(RegistryValidationError):
                self.store.save({"baseRevision": 0, "registry": val})
        val = reg(proposal(), proposal("b", number=131))
        val["history"].extend([review("a"), review("b")])
        with self.assertRaises(RegistryValidationError):
            self.store.save({"baseRevision": 0, "registry": val})

    def test_metric_parity_and_ranges(self):
        root = Path(__file__).resolve().parent
        js = root.parent / "dist" / "norm80-engine.js"
        if not js.exists():
            js = root / "norm80-engine.js"
        content = js.read_text(encoding="utf-8")
        declared = {name:(unit, domain) for name, unit, domain in
                    re.findall(r"(\w+):Object\.freeze\(\{unit:'([^']+)',domain:'([^']+)'\}\)", content)}
        self.assertEqual(METRICS, declared)
        from normregistry80 import validate_registry
        for key, (unit, domain) in METRICS.items():
            c = proposal()
            c["values"] = [{"key": key, "unit": unit, "status": "value", "value": 1,
                            "evidence": "Проверка", "domains": [domain]}]
            validate_registry(reg(c))
            if unit == "%":
                c["values"][0]["value"] = 101
                with self.assertRaises(RegistryValidationError):
                    validate_registry(reg(c))
            elif unit == "m2/space":
                c["values"][0]["value"] = 0
                with self.assertRaises(RegistryValidationError):
                    validate_registry(reg(c))
            elif unit == "floors":
                c["values"][0]["value"] = 1.5
                with self.assertRaises(RegistryValidationError):
                    validate_registry(reg(c))

    def test_size_limit(self):
        c = proposal()
        c["values"][0]["evidence"] = "x" * MAX_BYTES
        with self.assertRaises(RegistryValidationError):
            self.store.save({"baseRevision": 0, "registry": reg(c)})
        self.assertFalse(self.path.exists())

    def test_corrupt_storage_is_not_rewritten(self):
        self.path.mkdir()
        path = self.path / "registry.json"
        for raw in [b"invalid", b'{"revision":1,"revision":0,"registry":{"schemaVersion":1,"candidates":[],"history":[]}}',
                    b'{"revision":0,"registry":{"schemaVersion":1,"candidates":[],"history":[],"constructor":{}}}']:
            path.write_bytes(raw)
            with self.assertRaises(RegistryStorageError):
                self.store.read()
            with self.assertRaises(RegistryStorageError):
                self.store.save({"baseRevision": 0, "registry": reg(proposal())})
            self.assertEqual(path.read_bytes(), raw)

    def test_disk_replace_failure_retains_history(self):
        state = self.store.save({"baseRevision": 0, "registry": reg(proposal())})
        with patch("normregistry80.os.replace", side_effect=OSError("disk")):
            with self.assertRaises(RegistryStorageError):
                self.store.save({"baseRevision": 1, "registry": reg(proposal(), proposal("b"))})
        self.assertEqual(self.store.read(), state)
        self.assertFalse(list(self.path.glob(".registry-*")))

    def test_parallel_saves_only_one_wins(self):
        winners, errors = [], []
        barrier = threading.Barrier(2)
        def run(cid):
            barrier.wait()
            try:
                winners.append(self.store.save({"baseRevision": 0, "registry": reg(proposal(cid))}))
            except RegistryConflictError as exc:
                errors.append(exc)
        threads = [threading.Thread(target=run, args=(str(i),)) for i in range(2)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()
        self.assertEqual((len(winners), len(errors)), (1, 1))
        self.assertEqual(self.store.read()["revision"], 1)

if __name__ == "__main__":
    unittest.main()
