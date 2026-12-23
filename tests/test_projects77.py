"""Private project API: exercise the actual HTTP server with synthetic data only."""
import base64
import concurrent.futures
import copy
import http.client
import json
import tempfile
import threading
from unittest.mock import patch
import unittest

import server
import projects77

ORIGIN = "https://example.invalid"
AUTH = "Basic " + base64.b64encode(b"smoke:synthetic_test_password_123").decode()
SNAP = {"opt": {"name": "Учебный", "region": "vladimir", "scope": "shared", "stage": "pd"},
        "shared": {"land": 8000}, "houses": [{"name": "Дом 1", "method": "direct", "apartments": 144}]}


class ProjectTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.start()

    def start(self):
        cfg = server.Config("smoke", "synthetic_test_password_123", ORIGIN, "", self.temp.name)
        self.s = server.create_server(cfg, port=0, bind="127.0.0.1")
        self.t = threading.Thread(target=self.s.serve_forever)
        self.t.start()

    def stop(self):
        self.s.shutdown()
        self.s.server_close()
        self.t.join()

    def tearDown(self):
        self.stop()
        self.temp.cleanup()

    def req(self, method, path, body=None, *, auth=True, csrf=True, origin=ORIGIN, headers=None):
        h = dict(headers or {})
        if auth:
            h["Authorization"] = AUTH
        if csrf:
            h.update({"Origin": origin, "X-TEP-Session": self.s.nonce})
        if body is not None:
            if not isinstance(body, bytes):
                body = json.dumps(body).encode()
            h["Content-Type"] = "application/json"
        c = http.client.HTTPConnection("127.0.0.1", self.s.server_port, timeout=5)
        try:
            c.request(method, path, body=body, headers=h)
            r=c.getresponse()
            raw=r.read()
            return r.status, json.loads(raw) if raw and r.getheader("Content-Type","").startswith("application/json") else {}
        finally:
            c.close()

    def create(self):
        code, data = self.req("POST", "/api/projects", {"snapshot": SNAP})
        self.assertEqual(code, 201)
        return data["project"]

    def test_auth_csrf_capabilities(self):
        for path in ("/api/projects", "/api/capabilities", "/api/projects/"+"a"*32, "/api/projects/"+"a"*32+"/revisions"):
            self.assertEqual(self.req("GET", path, auth=False)[0], 401)
        self.assertEqual(self.req("POST", "/api/projects", {"snapshot": SNAP}, auth=False)[0], 401)
        self.assertEqual(self.req("POST", "/api/projects", {"snapshot": SNAP}, csrf=False)[0], 403)
        self.assertEqual(self.req("POST", "/api/projects", {"snapshot": SNAP}, origin="https://attacker.invalid")[0], 403)
        self.assertEqual(self.req("POST", "/api/projects", {"snapshot": SNAP}, csrf=False,
                                  headers={"Origin": ORIGIN, "X-TEP-Session": "invalid"})[0], 403)
        cap = self.req("GET", "/api/capabilities")[1]
        self.assertFalse(cap["mcp"]["transportAvailable"])
        self.assertFalse(cap["write"]["deleteAvailable"])
        self.assertEqual(self.req("GET", "/api/projects")[1], {"projects":[]})

    def test_revision_and_restore(self):
        p = self.create()
        pid = p["id"]
        path = "/api/projects/"+pid
        self.assertEqual(p["revision"], 1)
        self.assertEqual(self.req("GET",path)[1]["snapshot"], SNAP)
        next_snap = copy.deepcopy(SNAP); next_snap["shared"]["land"] = 9000
        self.assertEqual(self.req("POST",path,{"baseRevision":1,"snapshot":next_snap})[1]["project"]["revision"],2)
        self.assertEqual(self.req("POST",path,{"baseRevision":1,"snapshot":SNAP})[0],409)
        self.assertEqual(self.req("POST",path,{"baseRevision":2,"snapshot":next_snap})[1]["project"]["revision"],2)
        self.assertEqual(self.req("GET",path+"/revisions/1")[1]["snapshot"],SNAP)
        self.assertEqual(self.req("POST",path+"/restore",{"baseRevision":1,"sourceRevision":1})[0],409)
        self.assertEqual(self.req("POST",path+"/restore",{"baseRevision":2,"sourceRevision":1})[1]["project"]["revision"],3)
        info = self.req("GET",path+"/revisions")[1]
        self.assertEqual([x["revision"] for x in info["revisions"]],[3,2,1])
        self.assertEqual(info["revisions"][0]["restoredFrom"],1)
        self.assertEqual(self.req("GET",path)[1]["snapshot"], SNAP)
        self.assertEqual(self.req("GET",path+"/revisions/2")[1]["snapshot"], next_snap)
        self.assertEqual(self.req("GET",path+"/revisions/999")[0],422)
        self.assertNotEqual(self.req("DELETE",path)[0],200)

    def test_invalid_snapshots(self):
        for value in (None, {}, {"opt":{"name":"fake"}}, {**SNAP,"houses":[]},
                      {**SNAP,"opt":{**SNAP["opt"],"region":[]}},
                      {**SNAP,"shared":{"land":float("nan")}},
                      {**SNAP,"shared":{"land":9007199254740992}},
                      {**SNAP,"shared":{"__proto__":{}}},
                      {**SNAP,"shared":{"s":"\ud800"}},
                      {**SNAP,"opt":{**SNAP["opt"],"_norm72":{}}}):
            self.assertEqual(self.req("POST","/api/projects",{"snapshot":value})[0],422,repr(value))
        self.assertEqual(self.req("POST","/api/projects",b'{"snapshot":{},"snapshot":{}}')[0],422)
        self.assertEqual(self.req("POST","/api/projects",{"snapshot":SNAP,"other":True})[0],422)
        self.assertEqual(self.req("GET","/api/projects")[1],{"projects":[]})

    def test_concurrent_compare_and_swap(self):
        p = self.create(); path="/api/projects/"+p["id"]
        def save(area):
            value=copy.deepcopy(SNAP); value["shared"]["land"]=area
            return self.req("POST",path,{"baseRevision":1,"snapshot":value})[0]
        with concurrent.futures.ThreadPoolExecutor(2) as pool:
            result=list(pool.map(save,[8100,8200]))
        self.assertEqual(sorted(result),[200,409])
        self.assertEqual(len(self.req("GET",path+"/revisions")[1]["revisions"]),2)

    def test_storage_quota_and_digest_failure(self):
        p=self.create(); path="/api/projects/"+p["id"]
        changed=copy.deepcopy(SNAP);changed["shared"]["land"]=9000
        with patch.object(projects77,"MAX_BYTES",1):
            self.assertEqual(self.req("POST",path,{"baseRevision":1,"snapshot":changed})[0],409)
            self.assertEqual(self.req("POST","/api/projects",{"snapshot":SNAP})[0],409)
        self.assertEqual(self.req("GET",path)[1]["snapshot"],SNAP)
        with self.s.projects.connect() as c:
            c.execute("UPDATE snapshots SET body=? WHERE id=? AND rev=1",(b'{}',p["id"]))
        self.assertEqual(self.req("GET",path)[0],503)

    def test_durable_restart_and_isolation(self):
        p1=self.create(); p2=self.create()
        self.assertNotEqual(p1["id"],p2["id"])
        path1="/api/projects/"+p1["id"];path2="/api/projects/"+p2["id"]
        next_snap=copy.deepcopy(SNAP);next_snap["opt"]["name"]="Изменённый"
        self.req("POST",path1,{"baseRevision":1,"snapshot":next_snap})
        self.stop();self.start()
        self.assertEqual(len(self.req("GET","/api/projects")[1]["projects"]),2)
        self.assertEqual(self.req("GET",path1)[1]["snapshot"],next_snap)
        self.assertEqual(self.req("GET",path2)[1]["snapshot"],SNAP)
        self.assertEqual(self.req("GET",path1+"/revisions/1")[1]["snapshot"],SNAP)
        self.assertEqual(self.req("GET","/projects/projects.sqlite3")[0],404)
        self.assertEqual(self.req("GET","/api/projects/../../projects.sqlite3")[0],404)


if __name__=="__main__":
    unittest.main()
