"""Integration with mock transport only; never calls provider."""
import base64, json, tempfile, threading, unittest, http.client
from unittest.mock import patch, MagicMock
import parcel, server

CAD='69:99:9999999:991'
OTHER='69:99:9999999:992'
KEY='synthetic_context_key'
ORIGIN='https://example.invalid'
AUTH='Basic '+base64.b64encode(b'test:synthetic_password_1234').decode()
GEOM={'type':'Polygon','coordinates':[[[35,56],[35.001,56],[35.001,56.001],[35,56]]]}
def mock(cad=CAD):
    return {'area_number':cad,'request_time':'Thu, 28 May 2026 12:34:56 GMT','cached':True,'cached_at':'2026-05-27T12:00:00Z','cache_age_sec':100,
      'data':{'area_data':{'cad_num':cad,'private_owner':'ignore'},'area_geometry':GEOM,
      'area_neighbors':{'radius_m':50,'count':2,'complete':False,'truncated':True,'items':[{'cad_num':OTHER,'area':120,'distance_m':0,'geometry':GEOM,'private':'SECRET'}]},
      'area_surroundings':{'count':1,'items':[{'label':'Школа','distance_m':123,'lat':56,'lon':35,'tags':{'phone':'ignore'}}]},
      'area_tp_docs':{'synced_at':'2026-05-27','coverage':{'municipality':'detected'},'pzz':[{'base':{'title':'ПЗЗ','url':'https://fgistp.economy.gov.ru/portal/abc','files':[{'url':'https://bad.invalid/private'}]}}]},
      'area_relief':{'elevation_m':0,'min_m':None},'private':'ignore'}}
class Geo781Test(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        cfg=server.Config('test','synthetic_password_1234',ORIGIN,KEY,self.temp.name)
        self.s=server.create_server(cfg,port=0,bind='127.0.0.1')
        self.calls=[]
        self.obj=mock()
        def lookup(cad,token,fields,radius):
            self.calls.append((cad,token,fields,radius))
            if isinstance(self.obj,Exception): raise self.obj
            return self.obj
        self.s.lookup_context=lookup
        self.t=threading.Thread(target=self.s.serve_forever); self.t.start()
    def tearDown(self):
        self.s.shutdown();self.s.server_close();self.t.join();self.temp.cleanup()
    def req(self,q,auth=True,csrf=True,origin=ORIGIN,path='/api/parcel/context'):
        headers={'Content-Type':'application/json'}
        if auth:headers['Authorization']=AUTH
        if csrf:headers.update({'Origin':origin,'X-TEP-Session':self.s.nonce})
        conn=http.client.HTTPConnection('127.0.0.1',self.s.server_port,timeout=4)
        try:
            conn.request('POST',path,body=json.dumps(q).encode(),headers=headers)
            res=conn.getresponse();raw=res.read();return res.status,json.loads(raw) if raw.startswith(b'{') else {}
        finally:conn.close()
    def q(self,**changes):
        return dict({'cad':CAD,'fields':['area_neighbors','area_tp_docs','area_relief'],'radius':50,'consent':True},**changes)
    def test_auth_consent(self):
        for kwargs,expected in [({'auth':False},401),({'csrf':False},403),({'origin':'https://attacker.invalid'},403)]:
            # 401 response is JSON
            self.assertEqual(self.req(self.q(),**kwargs)[0],expected)
        for q in [self.q(consent=False),self.q(radius=-1),self.q(radius=True),self.q(fields=[]),self.q(fields=['area_data']),self.q(fields=['area_relief','area_relief']),self.q(cad='bad'),self.q(use_cache=True)]:
            self.assertEqual(self.req(q)[0],422)
        self.assertEqual(self.calls,[])
    def test_selected_fields_reference(self):
        code,s=self.req(self.q());self.assertEqual(code,200)
        self.assertTrue(s['referenceOnly'])
        self.assertEqual(set(s['data']),set(self.q()['fields']))
        self.assertEqual(s['data']['area_relief']['elevation_m'],0)
        self.assertIsNone(s['data']['area_relief']['min_m'])
        self.assertEqual(s['cached_at'],'2026-05-27T12:00:00Z')
        self.assertFalse(s['data']['area_neighbors']['complete'])
        self.assertEqual(len(self.calls),1)
        self.assertNotIn('private',json.dumps(s))
        self.assertNotIn('SECRET',json.dumps(s))
        self.assertNotIn(KEY,json.dumps(s))
    def test_missing_data_and_identity(self):
        self.obj=mock();del self.obj['data']['area_neighbors']
        code,s=self.req(self.q());self.assertEqual(code,200);self.assertIsNone(s['data']['area_neighbors'])
        self.obj=mock(OTHER);self.assertEqual(self.req(self.q())[0],502)
        self.obj=mock();self.obj['data']['area_data']['cad_num']=OTHER;self.assertEqual(self.req(self.q())[0],502)
        self.obj=mock();self.obj['data']['area_neighbors']['radius_m']=51;self.assertEqual(self.req(self.q())[0],502)
        self.assertEqual(len(self.calls),4)
    def test_no_retry_or_secret_leak(self):
        self.obj=RuntimeError(KEY)
        code,s=self.req(self.q());self.assertEqual(code,502);self.assertNotIn(KEY,json.dumps(s));self.assertEqual(len(self.calls),1)
        self.s.config.api_token=''
        self.assertEqual(self.req(self.q())[0],409);self.assertEqual(len(self.calls),1)
    def test_completed_provider_lock_released_before_response(self):
        # Deterministic guard against spurious 429 when the caller receives a
        # completed response and immediately confirms another query.
        original=server.Handler.reply
        observed=[]
        def spy(handler,status,value,head=False):
            if handler.path=='/api/parcel/context' and status in (200,502):
                observed.append((status,handler.server.busy.locked()))
            return original(handler,status,value,head)
        with patch.object(server.Handler,'reply',spy):
            self.assertEqual(self.req(self.q())[0],200)
            self.obj=RuntimeError(KEY)
            self.assertEqual(self.req(self.q())[0],502)
            self.obj=mock()
            self.s.busy.acquire()
            try:
                self.assertEqual(self.req(self.q())[0],429)
            finally:self.s.busy.release()
            self.assertEqual(self.req(self.q())[0],200)
        self.assertEqual(observed,[(200,False),(502,False),(200,False)])
        self.assertEqual(len(self.calls),3)
    def test_provider_payload_mock(self):
        fake=MagicMock()
        fake.__enter__.return_value.status=200
        fake.__enter__.return_value.read.return_value=b'{}'
        with patch('urllib.request.build_opener') as opener:
            opener.return_value.open.return_value=fake
            parcel.provider_context(CAD,KEY,('area_neighbors',),50,limit=100,decode=json.loads)
            req=opener.return_value.open.call_args.args[0]
            self.assertEqual(req.full_url,parcel.URL)
            self.assertEqual(json.loads(req.data),{'cad_num':CAD,'fields':['area_data','area_geometry','area_neighbors'],'neighbors_radius':50})
            self.assertEqual(opener.return_value.open.call_count,1)
if __name__=='__main__':unittest.main()
