"""Independent end-to-end HTTP test through actual RadarSources plus fake network transport."""
import base64,http.client,json,os,pathlib,sys,tempfile,threading,time,unittest
ROOT=pathlib.Path(os.environ.get('RADAR_SOURCE_DIR',pathlib.Path(__file__).resolve().parents[1]))
sys.path.insert(0,str(ROOT))
import server
from unittest.mock import patch
import radarsources82 as radar

ORIGIN='https://radar-qa.invalid'
AUTH='Basic '+base64.b64encode(b'qa:synthetic_password_123456').decode()
SNAP={'opt':{'name':'Синтетический проект QA','region':'vladimir','scope':'shared','stage':'pd'},'shared':{'land':12345},'houses':[{'name':'Дом QA','method':'direct','apartments':121}]}
DISC='''<table><tr iid="990000000001"><td>12.01.2020 10:11:12</td><td>Проект решения о комплексном развитии территории, прилегает к 33:99:999999:123<a href="/urban/discussions/?id=990000000001">Подробнее...</a></td><td>Общественные обсуждения</td><td></td></tr></table>'''
PLACES='''<div class="item"><div class="news-date">14 января, 2021 10:15</div><a class="name" href="/urban/system/places/free/990000000002/">Информация о предстоящем предоставлении земельного участка</a><div class="source">Управление земельными ресурсами</div></div>'''
ROBOT='User-agent: *\nDisallow: /internal/\n'

class EndToEnd(unittest.TestCase):
    def test_persistent_real_adapter_and_project_isolation(self):
        calls=[];responses={radar.ROBOTS:ROBOT,radar.DISCUSSIONS:DISC,radar.PLACES:PLACES}
        def fake(url,limit,typ):
            calls.append(url);self.assertIn(url,responses)
            v=responses[url]
            if isinstance(v,Exception):raise v
            return v
        def start():
            config=server.Config('qa','synthetic_password_123456',ORIGIN,data=tmp)
            s=server.create_server(config,port=0,bind='127.0.0.1',norm_sources=[],radar_fetcher=fake,radar_auto=False)
            t=threading.Thread(target=s.serve_forever,daemon=True);t.start()
            return s,t
        def stop(s,t):s.shutdown();s.server_close();t.join(3)
        def req(s,method,path,body=None,auth=True,csrf=True):
            h={}
            if auth:h['Authorization']=AUTH
            raw=None
            if method=='POST':
                raw=json.dumps(body).encode();h['Content-Type']='application/json'
                if csrf:h.update({'Origin':ORIGIN,'X-TEP-Session':s.nonce})
            conn=http.client.HTTPConnection('127.0.0.1',s.server_port,timeout=3)
            try:
                conn.request(method,path,raw,h);r=conn.getresponse();b=r.read();return r.status,json.loads(b) if b and r.getheader('Content-Type','').startswith('application/json') else None
            finally:conn.close()
        with tempfile.TemporaryDirectory() as tmp:
            s,t=start()
            try:
                self.assertEqual(req(s,'GET','/api/radar',auth=False)[0],401)
                self.assertEqual(req(s,'GET','/api/radar')[1]['records'],[]);self.assertEqual(calls,[])
                p=req(s,'POST','/api/projects',{'snapshot':SNAP})
                self.assertEqual(p[0],201);pid=p[1]['project']['id'];path='/api/projects/'+pid
                old_project=req(s,'GET',path);old_registry=req(s,'GET','/api/projects')
                self.assertEqual(req(s,'POST','/api/radar/check',{},csrf=False)[0],403)
                self.assertEqual(req(s,'POST','/api/radar/check',{'url':'https://evil.invalid'})[0],400);self.assertEqual(calls,[])
                original_reply=server.Handler.reply
                checked=[]
                def observe_reply(handler,status,result,*args,**kwargs):
                    if handler.path=='/api/radar/check' and status==200:
                        checked.append(not handler.server.radar_check_lock.locked())
                    return original_reply(handler,status,result,*args,**kwargs)
                with patch.object(server.Handler,'reply',observe_reply):
                    result=req(s,'POST','/api/radar/check',{})
                self.assertEqual(checked,[True], 'completed refresh must release lock before the response')
                self.assertEqual(result[0],200)
                records=result[1]['records'];self.assertEqual(len(records),2)
                self.assertEqual({x['sourceId'] for x in records},{'vladimir:discussion:990000000001','vladimir:place:990000000002'})
                for x in records:
                    self.assertTrue(x['publicationOnly'])
                    for v in ['cad','areaM2','geometry','price','deadline','right']:self.assertIsNone(x[v],v)
                self.assertEqual(calls,[radar.ROBOTS,radar.DISCUSSIONS,radar.PLACES]);first=result[1]
                self.assertEqual(req(s,'GET','/api/radar'),result)
                self.assertEqual(req(s,'GET',path),old_project);self.assertEqual(req(s,'GET','/api/projects'),old_registry)
                self.assertEqual(req(s,'POST','/api/radar/check',{})[0],200) # throttled read of snapshot
                self.assertEqual(len(calls),3)
            finally:stop(s,t)
            s,t=start()
            try:
                self.assertEqual(req(s,'GET',path),old_project);self.assertEqual(req(s,'GET','/api/projects'),old_registry)
                restarted=req(s,'GET','/api/radar');self.assertEqual(restarted[0],200);self.assertEqual(restarted[1]['records'],first['records'])
                self.assertTrue(all(x['state']=='partial' for x in restarted[1]['sourceStatus']['details'][:2]))
                self.assertEqual(req(s,'POST','/api/radar/check',{})[0],200);self.assertEqual(len(calls),3,'Throttle did not persist across restart')
                # Simulate passage of throttle interval without waiting, actual parser/store unchanged.
                clock=s.radar._clock;wall=s.radar._wall;s.radar._clock=lambda:clock()+radar.THROTTLE+1;s.radar._wall=lambda:wall()+radar.THROTTLE+1
                responses[radar.DISCUSSIONS]=OSError('synthetic unavailable')
                next_=req(s,'POST','/api/radar/check',{});self.assertEqual(next_[0],200);status=next_[1]['sourceStatus']['details']
                self.assertEqual(len(calls),6);self.assertEqual(status[0]['state'],'partial');self.assertEqual(status[1]['state'],'ok')
                self.assertEqual(status[0]['lastSuccessAt'],first['sourceStatus']['details'][0]['lastSuccessAt']);self.assertNotEqual(status[0]['checkedAt'],status[0]['lastSuccessAt'])
                self.assertEqual(req(s,'GET',path),old_project);self.assertEqual(req(s,'GET','/api/projects'),old_registry)
                self.assertEqual(len(next_[1]['records']),2)
            finally:stop(s,t)

if __name__=='__main__':unittest.main(verbosity=2)
