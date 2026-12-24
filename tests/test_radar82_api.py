"""Independent API integration: no real public queries, synthetic fixture only."""
import base64
import http.client
import json
from pathlib import Path
import tempfile
import threading
import time
import unittest
from unittest.mock import Mock, patch
import server

ORIGIN = 'https://radar.example.test'
AUTH = 'Basic ' + base64.b64encode(b'operator:abcdefghijklmnop').decode()
CACHE = {'schema':'ng-radar-v1', 'records':[], 'sourceStatus':{'state':'unavailable', 'checkedAt':None, 'details':[]}}
CHECKED = {'schema':'ng-radar-v1', 'records':[{'sourceId':'synthetic-test'}], 'sourceStatus':{'state':'partial', 'checkedAt':'2026-01-01T12:00:00+00:00', 'details':[]}}

class RadarAPI(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.mock=Mock(); self.mock.read.return_value=CACHE; self.mock.refresh.return_value=CHECKED
        self.fetch = Mock(side_effect=AssertionError('No live network in tests'))
        self.factory=patch('server.radarsources82.RadarSources', return_value=self.mock)
        self.constructor=self.factory.start();self.addCleanup(self.factory.stop)
        self.config=server.Config('operator','abcdefghijklmnop',ORIGIN,data=self.temp.name)
        self.s=server.create_server(self.config,port=0,bind='127.0.0.1',norm_sources=[],radar_fetcher=self.fetch,radar_auto=True)
        self.worker=threading.Thread(target=self.s.serve_forever,daemon=True); self.worker.start()
        self.addCleanup(self.s.server_close); self.addCleanup(self.worker.join,2); self.addCleanup(self.s.shutdown)

    def req(self, method, path, *, auth=True, csrf=True, obj=None, raw=None):
        h={}
        if auth: h['Authorization']=AUTH
        if method=='POST':
            h['Content-Type']='application/json'
            if csrf: h.update({'Origin':ORIGIN,'X-TEP-Session':self.s.nonce})
        if obj is not None:raw=json.dumps(obj).encode()
        con=http.client.HTTPConnection('127.0.0.1',self.s.server_port,timeout=3)
        try:
            con.request(method,path,body=raw,headers=h);r=con.getresponse();b=r.read()
            return r.status,json.loads(b) if b and r.getheader('Content-Type','').startswith('application/json') else None
        finally:con.close()

    def test_docker_allowlist_includes_radar_module(self):
        root=Path(__file__).resolve().parents[1]
        files=(root/".dockerignore").read_text().splitlines()
        docker=(root/"Dockerfile").read_text()
        self.assertIn("!radarsources82.py", files)
        self.assertIn("radarsources82.py", docker)
        self.assertIn("*", files)  # Keep default deny.

    def test_read_only_and_auth(self):
        self.constructor.assert_called_once_with(cache_dir=Path(self.temp.name).resolve()/'radar82',fetcher=self.fetch)
        self.mock.refresh.assert_not_called();self.fetch.assert_not_called()
        self.assertEqual(self.req('GET','/api/radar',auth=False)[0],401)
        self.assertEqual(self.req('GET','/api/radar'),(200,CACHE))
        c,s=self.req('GET','/api/session');self.assertEqual(c,200);self.assertIs(s['radar82'],True);self.assertIs(s['radarAuto'],True)
        self.mock.refresh.assert_not_called();self.fetch.assert_not_called()
        self.assertEqual(self.req('GET','/api/radar?url=https://example.com')[0],404)
        self.mock.refresh.assert_not_called()

    def test_post_restricts_url_method_and_caller(self):
        self.assertEqual(self.req('POST','/api/radar/check',auth=False,obj={})[0],401)
        self.assertEqual(self.req('POST','/api/radar/check',csrf=False,obj={})[0],403)
        for obj in ({'url':'https://example.com/'},{'source':'arbitrary'},{'region':'33'},[],None):
            self.assertEqual(self.req('POST','/api/radar/check',obj=obj,raw=b'null' if obj is None else None)[0],400)
        self.assertEqual(self.req('POST','/api/radar/check',raw=b'{"url":1,"url":2}')[0],400)
        self.mock.refresh.assert_not_called();self.fetch.assert_not_called()
        self.assertEqual(self.req('POST','/api/radar/check',obj={}),(200,CHECKED));self.mock.refresh.assert_called_once()
        self.s.radar_check_lock.acquire()
        try:self.assertEqual(self.req('POST','/api/radar/check',obj={})[0],429)
        finally:self.s.radar_check_lock.release()
        self.mock.refresh.assert_called_once()

    def test_failure_does_not_mutate_projects(self):
        code,msg=self.req('GET','/api/projects');self.assertEqual(code,200)
        self.mock.refresh.side_effect=OSError('synthetic bad source')
        c,err=self.req('POST','/api/radar/check',obj={});self.assertEqual(c,503);self.assertNotIn('synthetic bad source',str(err))
        self.assertEqual(self.req('GET','/api/radar'),(200,CACHE));self.assertEqual(self.req('GET','/api/projects'),(200,msg))
        self.s.radar=None
        self.assertEqual(self.req('GET','/api/radar')[0],503)

    def test_schedule_only_explicitly_started_and_stops(self):
        self.mock.refresh.assert_not_called()
        seen=threading.Event();self.mock.refresh.side_effect=lambda:seen.set() or CHECKED
        with patch.object(server,'RADAR_INTERVAL',0.02):
            stop=server.start_radar_daily(self.s)
            self.assertTrue(seen.wait(1));stop.set();time.sleep(0.06);n=self.mock.refresh.call_count
            time.sleep(0.06);self.assertEqual(self.mock.refresh.call_count,n)
        self.fetch.assert_not_called()

if __name__=='__main__':unittest.main()
