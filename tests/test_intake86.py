"""Private same-origin PDF worker, synthetic input only."""
from pathlib import Path
import tempfile, hashlib, base64, json, threading, http.client, unittest, sys
import server
import time
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from test_pdfplumber_extract import pdf

class Intake86Test(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        cfg=server.Config('smoke','synthetic_test_password_123','https://example.invalid','',self.temp.name)
        self.s=server.create_server(cfg,port=0,bind='127.0.0.1',norm_sources=[],radar_auto=False)
        self.thread=threading.Thread(target=self.s.serve_forever,daemon=True); self.thread.start()
        self.headers={'Authorization':'Basic '+base64.b64encode(b'smoke:synthetic_test_password_123').decode(),
                      'Origin':'https://example.invalid','X-TEP-Session':self.s.nonce,'Content-Type':'application/pdf'}
    def tearDown(self):
        self.s.shutdown();self.s.server_close();self.thread.join();self.temp.cleanup()
    def req(self,body,h=None):
        c=http.client.HTTPConnection('127.0.0.1',self.s.server_port,timeout=35)
        try:
            c.request('POST','/api/intake86/pdf',body=body,headers=self.headers if h is None else h)
            r=c.getresponse();raw=r.read();return r.status,json.loads(raw) if raw else {}
        finally:c.close()
    def test_worker(self):
        if not self.s.pdf86_available:self.skipTest('Optional pdfplumber not installed')
        source=Path(self.temp.name)/'synthetic.pdf';pdf(source)
        data=source.read_bytes()
        code,result=self.req(data)
        time.sleep(.05)
        self.assertEqual(code,200,result)
        self.assertEqual(result['schema'],'ng-pdfplumber-evidence/1')
        self.assertEqual(result['source']['sha256'],hashlib.sha256(data).hexdigest())
        self.assertEqual(result['source']['bytes'],len(data))
        self.assertEqual(result['source']['name'],'source.pdf')
        self.assertEqual(result['pages'][0]['page'],1)
        self.assertTrue(result['pages'][0]['tables'])
        self.assertEqual(self.req(b'<xml>bad</xml>')[0],400)
        time.sleep(.05)
        self.assertEqual(self.req(b'%PDF-bad')[0],422)
        time.sleep(.05)
        self.assertEqual(self.req(b'%PDF-1.0',dict(self.headers,Origin='https://attacker.invalid'))[0],403)
        self.assertEqual(self.req(b'%PDF-1.0',{k:v for k,v in self.headers.items() if k!='Authorization'})[0],401)
        self.assertEqual(self.req(b'%PDF-1.0',dict(self.headers,**{'Content-Length':str(server.PDF86_LIMIT+1)}))[0],400)
        time.sleep(.05)
        self.s.pdf86_lock.acquire()
        try:self.assertEqual(self.req(data)[0],429)
        finally:self.s.pdf86_lock.release()
        with patch("server.tempfile.TemporaryDirectory",side_effect=OSError("test no space")):
            self.assertEqual(self.req(data)[0],422)
        time.sleep(.05)
        self.s.pdf86_available=False
        self.assertEqual(self.req(data)[0],503)
        self.assertFalse(any(Path(self.temp.name).glob('ng-intake-*')))
if __name__=='__main__':unittest.main()
