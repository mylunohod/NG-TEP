"""Synthetic source fixtures: no private data, and no outbound calls."""
import unittest
import tempfile
import threading
import time
import json
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import radarsources82 as r

ROW=lambda id_, title, when="12.01.2020 10:11:12", status="Опубликовано заключение", link=None: f'''<tr iid="{id_}">
  <td>{when}</td><td><div>{title}</div><a href="{link or '/urban/discussions/?id='+id_}">подробнее...</a></td><td>Общественные обсуждения</td>
  <td><a class="status_circle" title="{status}"></a></td></tr>'''
DISCUSS='<table>'+ROW("12","ППТ для комплексного развития незастроенной территории, прилегает к 33:22:111:222")+ROW("13","Другие вопросы")+'</table>'
CARD=lambda id_,title="Информация о предстоящем предоставлении земельного участка",source="Управление земельными ресурсами",when="14 января, 2021 10:15",href=None: f'''<div class="item"><div class="anons"><div class="news-date">{when}</div><a class="name" href="{href or '/urban/system/places/free/'+id_+'/'}">{title}</a><div>непроверенный текст</div><div class="source">{source}</div></div><div class="clear"></div></div>'''
PLACES=CARD("23")+CARD("24",title="Новости")
ROBOTS="User-agent: *\nDisallow: /internal/\n"

class Test(unittest.TestCase):
    def test_discussion(self):
        rows=r.parse_page(DISCUSS,r.DiscussionParser)
        self.assertEqual(len(rows),1)
        v=rows[0]
        self.assertEqual(v["type"],"krt")
        self.assertEqual(v["sourceDate"],"2020-01-12")
        self.assertEqual(v["status"],"unknown")
        self.assertIsNone(v["cad"])
        self.assertIn("не извещение",v["obligations"])
        self.assertTrue(v["publicationOnly"])
    def test_place(self):
        values=r.parse_page(PLACES,r.PlaceParser)
        self.assertEqual(len(values),1)
        v=values[0]
        self.assertEqual(v["sourceId"],"vladimir:place:23")
        self.assertEqual(v["status"],"prospective")
        self.assertEqual(v["sourceDate"],"2021-01-14")
        for field in ("cad","price","areaM2","geometry","deadline"):
            self.assertIsNone(v[field])
    def test_malformed_and_nonofficial_links(self):
        for text,cls in [("<html><title>DDoS-Guard</title></html>",r.PlaceParser),
                  (ROW("12","ППТ для КРТ",link="https://evil.invalid"),r.DiscussionParser),
                  (ROW("12","ППТ для КРТ",when="30.02.2020 01:01:01"),r.DiscussionParser),
                  ("x"*(r.MAX_HTML+1),r.DiscussionParser)]:
            with self.assertRaises(ValueError): r.parse_page(text,cls)
        bad=CARD("23",href="https://evil.invalid")
        with self.assertRaises(ValueError): r.parse_page(bad,r.PlaceParser)
        self.assertEqual(len(r.parse_page(bad+PLACES,r.PlaceParser)),1)
        for url in ("http://127.0.0.1", "https://vladimir-city.ru/evil/"):
            with self.assertRaises(ValueError): r.fetch(url,1,"text/html")
    def test_duplicates(self):
        good=ROW("12","КРТ")
        self.assertEqual(len(r.parse_page(good+good,r.DiscussionParser)),1)
        with self.assertRaises(ValueError): r.parse_page(good+ROW("12","Иное КРТ"),r.DiscussionParser)
    def test_robot_refusal(self):
        for robots in ("User-agent: *\nDisallow: /urban/", "<html/>","", "User-agent: *\nCrawl-delay: 5"):
            with self.assertRaises(ValueError):r.ensure_robots(robots,[r.DISCUSSIONS,r.PLACES])
    def test_state_throttle_fail_closed(self):
        calls=[]
        time=[100]
        fails=[False]
        def fetch(url,limit,typ):
            calls.append(url)
            if fails[0]: raise OSError("test")
            return {r.ROBOTS:ROBOTS,r.DISCUSSIONS:DISCUSS,r.PLACES:PLACES}[url]
        s=r.RadarSources(fetcher=fetch,clock=lambda:time[0])
        self.assertEqual(s.read()["sourceStatus"]["state"],"unavailable")
        self.assertEqual(calls,[])
        actual=s.refresh()
        self.assertEqual(calls,[r.ROBOTS,r.DISCUSSIONS,r.PLACES])
        self.assertEqual(len(actual["records"]),2)
        actual["records"].clear()
        self.assertEqual(len(s.refresh()["records"]),2)
        self.assertEqual(len(calls),3)
        time[0]+=r.THROTTLE
        fails[0]=True
        later=s.refresh()
        self.assertEqual(len(calls),4)
        self.assertEqual(len(later["records"]),2)
        self.assertEqual(later["sourceStatus"]["state"],"partial")
        self.assertTrue(all(x["state"]=="partial" for x in later["sourceStatus"]["details"][:2]))
    def test_robot_gate(self):
        calls=[]
        def fetch(url,*args):
            calls.append(url)
            return "User-agent: *\nDisallow: /"
        s=r.RadarSources(fetcher=fetch)
        self.assertEqual(s.refresh()["records"],[])
        self.assertEqual(calls,[r.ROBOTS])
    def test_persistence_restart_and_archive(self):
        calls=[]
        mono=[100]
        epoch=[1760000000.0]
        changed=[False]
        def fetch(url,*args):
            calls.append(url)
            return {r.ROBOTS: ROBOTS, r.DISCUSSIONS: DISCUSS,
                    r.PLACES:CARD("25") if changed[0] else PLACES}[url]
        with tempfile.TemporaryDirectory() as td:
            a=r.RadarSources(cache_dir=td,fetcher=fetch,clock=lambda:mono[0],wallclock=lambda:epoch[0])
            self.assertEqual(len(a.refresh()["records"]),2)
            b=r.RadarSources(cache_dir=td,fetcher=fetch,clock=lambda:mono[0],wallclock=lambda:epoch[0])
            self.assertEqual(len(b.read()["records"]),2)
            self.assertEqual(b.read()["sourceStatus"]["state"],"partial")
            self.assertEqual(len(b.refresh()["records"]),2)
            self.assertEqual(len(calls),3)
            mono[0]+=r.THROTTLE
            epoch[0]+=r.THROTTLE
            changed[0]=True
            new=b.refresh()["records"]
            self.assertEqual(len(new),3)
            archive=next(x for x in new if x["sourceId"]=="vladimir:place:23")
            self.assertFalse(archive["sourceCurrentlyListed"])
            self.assertEqual(archive["status"],"unknown")
            self.assertIn("не означает отмену",archive["obligations"])
            c=r.RadarSources(cache_dir=td,fetcher=fetch,clock=lambda:mono[0],wallclock=lambda:epoch[0])
            self.assertEqual(len(c.refresh()["records"]),3)
            self.assertEqual(len(calls),6)

    def test_persistence_fail_closed_symlink_and_corruption(self):
        with tempfile.TemporaryDirectory() as td:
            p=Path(td)
            symlink=p/r.CACHE_FILE
            outside=p/"outside"
            outside.write_text("unchanged")
            symlink.symlink_to(outside)
            calls=[]
            def fetch(url,*args): calls.append(url);return ROBOTS
            s=r.RadarSources(cache_dir=td,fetcher=fetch)
            self.assertEqual(s.refresh()["records"],[])
            self.assertIn("ошибка локального",s.read()["sourceStatus"]["message"])
            self.assertEqual(outside.read_text(),"unchanged")
            self.assertEqual(calls,[])
            symlink.unlink()
            symlink.write_text("{}")
            s=r.RadarSources(cache_dir=td,fetcher=fetch)
            self.assertEqual(s.refresh()["records"],[])
            self.assertEqual(calls,[])

    def test_read_not_blocked_by_fetch(self):
        entered=threading.Event()
        release=threading.Event()
        def fetch(url,*args):
            if url==r.ROBOTS: entered.set(); release.wait(5); return ROBOTS
            return DISCUSS if url==r.DISCUSSIONS else PLACES
        s=r.RadarSources(fetcher=fetch)
        t=threading.Thread(target=s.refresh)
        t.start()
        self.assertTrue(entered.wait(2))
        begin=time.monotonic()
        self.assertEqual(s.read()["records"],[])
        self.assertLess(time.monotonic()-begin,0.5)
        release.set();t.join(2)
        self.assertFalse(t.is_alive())
        self.assertEqual(len(s.read()["records"]),2)
if __name__=="__main__":unittest.main()
