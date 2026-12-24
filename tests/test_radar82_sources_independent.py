"""Independent QA: all payloads synthetic, all HTTP calls replaced with a fake fetcher."""
import importlib
import json
import os
import pathlib
import sys
import tempfile
import threading
import time
import unittest
from unittest.mock import patch

ROOT = pathlib.Path(os.environ.get('RADAR_SOURCE_DIR', pathlib.Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(ROOT))
r = importlib.import_module('radarsources82')

ROBOT = 'User-agent: *\nDisallow: /internal/\n'
ROW=lambda ident, title, when='22.12.2020 10:11:12', href=None: '<tr iid="'+ident+'"><td>'+when+'</td><td><span>'+title+'</span><a href="'+(href or '/urban/discussions/?id='+ident)+'">Подробнее...</a></td><td>Общественные обсуждения</td><td></td></tr>'
CARD=lambda ident, href=None: '<div class="item"><div class="news-date">23 декабря, 2020 10:20</div><a class="name" href="'+(href or '/urban/system/places/free/'+ident+'/')+'">Информация о предстоящем предоставлении земельного участка</a><div class="source">Управление земельными ресурсами</div></div>'
D=ROW('900001','Проект решения о комплексном развитии территории; примыкает к 33:99:999999:123')
P=CARD('900002')
class QA(unittest.TestCase):
    def make(self, directory=None):
        calls=[]
        ticks=[100]
        wall=[1798124400.0]
        responses={r.ROBOTS:ROBOT,r.DISCUSSIONS:D,r.PLACES:P}
        def fake(url,limit,typ):
            calls.append(url)
            # exactly fixed URLs; no reader-provided URL.
            self.assertIn(url,responses)
            v=responses[url]
            if isinstance(v,Exception):raise v
            return v
        def advance():
            ticks[0]+=r.THROTTLE+1;wall[0]+=r.THROTTLE+1
        def new():
            return r.RadarSources(cache_dir=directory,fetcher=fake,clock=lambda:ticks[0],wallclock=lambda:wall[0])
        return new,calls,responses,advance
    def test_partial_outage_keeps_old_only_for_failed_source_and_old_timestamp(self):
        new,calls,responses,advance=self.make();s=new();self.assertEqual(s.read()['records'],[]);self.assertEqual(calls,[])
        a=s.refresh();self.assertEqual(len(a['records']),2)
        old=a['sourceStatus']['details'][0]['lastSuccessAt'];advance()
        responses[r.DISCUSSIONS]='<html><title>unavailable</title></html>'
        responses[r.PLACES]=CARD('900003')
        b=s.refresh();details=b['sourceStatus']['details']
        self.assertEqual(details[0]['state'],'partial');self.assertEqual(details[0]['lastSuccessAt'],old)
        self.assertNotEqual(details[0]['checkedAt'],old);self.assertEqual(details[1]['state'],'ok')
        entries={x['sourceId']:x for x in b['records']};self.assertEqual(set(entries),{'vladimir:discussion:900001','vladimir:place:900002','vladimir:place:900003'})
        self.assertFalse(entries['vladimir:place:900002']['sourceCurrentlyListed']);self.assertEqual(entries['vladimir:place:900002']['status'],'unknown')
        # Heading only: area/price/CN/right/geometry/deadline never inferred.
        for row in entries.values():
            self.assertTrue(row['publicationOnly'])
            for k in ['cad','areaM2','price','geometry','deadline','right']:self.assertIsNone(row[k],k)
    def test_cache_tamper_no_unknown_url_or_false_status_or_hidden_geometry(self):
        with tempfile.TemporaryDirectory() as tmp:
            new,calls,_,_=self.make(tmp);s=new();s.refresh();f=pathlib.Path(tmp)/r.CACHE_FILE
            original=json.loads(f.read_text());calls.clear()
            for mutate in [lambda x:x.update(sourceUrl='https://vladimir-city.ru.evil.example/a'),lambda x:x.update(status='auction_open')]:
                value=json.loads(json.dumps(original));mutate(value['snapshots']['vladimir_discussions'][0]);f.write_text(json.dumps(value))
                a=new();out=a.read();self.assertEqual(out['records'],[]);self.assertIn('ошибка локального кэша',out['sourceStatus']['message']);a.refresh();self.assertEqual(calls,[])
            # Additional malicious properties are not propagated from disk even if cache otherwise valid.
            value=json.loads(json.dumps(original));value['snapshots']['vladimir_discussions'][0].update(cad='33:99:999:1',areaM2=99999,geometry={'type':'Point','coordinates':[9,9]},price=999,right='fake');f.write_text(json.dumps(value));a=new();records=a.read()['records'];self.assertEqual(len(records),2)
            record=next(x for x in records if x['sourceId']=='vladimir:discussion:900001');self.assertTrue(all(record[x] is None for x in ['cad','areaM2','geometry','price','right']))
    def test_unexpected_scheme_host_query_redirect_never_fetch(self):
        for url in ['https://vladimir-city.ru.evil.example/robots.txt','https://vladimir-city.ru@evil.example/robots.txt','http://vladimir-city.ru/robots.txt','https://vladimir-city.ru/robots.txt?x=1','https://127.0.0.1/robots.txt','https://vladimir-city.ru/urban/discussions/?id=123']:
            with patch.object(r,'build_opener') as op:
                with self.assertRaises(ValueError):r.fetch(url,128,'text/html')
                op.assert_not_called()
        self.assertIsNone(r.BlockRedirect().redirect_request(None,None,301,'m',{},'http://127.0.0.1/'))
    def test_refresh_concurrency_nonblocking_GET_and_no_duplicate_network(self):
        calls=[];entered=threading.Event();release=threading.Event()
        def fake(url,*a):
            calls.append(url)
            if url==r.ROBOTS:entered.set();release.wait(3);return ROBOT
            return D if url==r.DISCUSSIONS else P
        s=r.RadarSources(fetcher=fake);t=threading.Thread(target=s.refresh);t.start()
        try:
            self.assertTrue(entered.wait(1));start=time.monotonic();self.assertEqual(s.read()['records'],[])
            self.assertEqual(s.refresh()['records'],[]);self.assertLess(time.monotonic()-start,.5);self.assertEqual(calls,[r.ROBOTS])
        finally:
            release.set();t.join(3)
        self.assertEqual(calls,[r.ROBOTS,r.DISCUSSIONS,r.PLACES]);self.assertEqual(len(s.read()['records']),2)
    def test_redirected_or_unexpected_place_links_do_not_become_leads(self):
        for bad in ['https://evil.example/lot/9','//evil.example/lot/9','javascript:alert(1)','/wrong/route/9']:
            # No false-negative empty success when only unknown link structures are encountered.
            with self.assertRaises(ValueError,msg=bad):r.parse_page(CARD('900002',bad),r.PlaceParser)

if __name__=='__main__':unittest.main(verbosity=2)
