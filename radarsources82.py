"""Public-only, low-frequency early-publication radar. No claim of API access.

Fixed municipal HTML indexes only, no detail crawling or external user URLs.
A publication is a lead, not a confirmed available plot or active auction.
"""
from __future__ import annotations

import copy
import json
import math
import os
from pathlib import Path
import secrets
import stat
import datetime as dt
from html.parser import HTMLParser
import re
import threading
import time
from urllib.parse import urlsplit
from urllib.request import build_opener, Request, HTTPRedirectHandler
from urllib.robotparser import RobotFileParser

HOST = "https://vladimir-city.ru"
ROBOTS = HOST + "/robots.txt"
DISCUSSIONS = HOST + "/urban/discussions/"
PLACES = HOST + "/urban/system/places/"
USER_AGENT = "NGTEP-Radar/1.0"
MAX_HTML = 2 * 1024 * 1024
MAX_ROBOTS = 128 * 1024
THROTTLE = 12 * 60 * 60
MAX_RECORDS = 100
MOSCOW = dt.timezone(dt.timedelta(hours=3))
KRT = re.compile(r"\bкомплексн\w*\s+развити\w*\s+(?:(?:не)?застроенн\w*\s+|жил\w*\s+застройк\w*\s+)?территори\w*|\bКРТ\b", re.I)
DISCUSSION_LINK = re.compile(r"^/urban/discussions/\?id=(\d{1,12})$")
PLACE_LINK = re.compile(r"^/urban/system/places/free/(\d{1,12})/$")
MONTHS = dict(zip("января февраля марта апреля мая июня июля августа сентября октября ноября декабря".split(), range(1, 13)))

def clean(text):
    return " ".join(text.split())

def checked_now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")

class BlockRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def fetch(url, limit, content_type):
    """No arbitrary URL, redirects, cookies, or service credentials."""
    if url not in (ROBOTS, DISCUSSIONS, PLACES):
        raise ValueError("Источник не в разрешённом списке")
    opener = build_opener(BlockRedirect)
    request = Request(url, headers={"User-Agent": USER_AGENT,
                                    "Accept": content_type, "Accept-Encoding": "identity"})
    with opener.open(request, timeout=9) as r:
        if r.status != 200 or r.geturl() != url:
            raise ValueError("Источник не вернул ожидаемый документ")
        if r.headers.get_content_type() != content_type:
            raise ValueError("Неожиданный формат ответа")
        length = r.headers.get("Content-Length")
        if length and int(length) > limit:
            raise ValueError("Ответ слишком большой")
        if r.headers.get("Content-Encoding", "identity") != "identity":
            raise ValueError("Неожиданное сжатие")
        body = r.read(limit + 1)
        if len(body) > limit:
            raise ValueError("Ответ слишком большой")
        return body.decode("utf-8-sig", errors="strict")

def ensure_robots(text, urls):
    if not isinstance(text, str) or len(text) > MAX_ROBOTS or "<html" in text.lower():
        raise ValueError("robots.txt не читается")
    if not re.search(r"(?im)^\s*user-agent\s*:", text):
        raise ValueError("robots.txt не содержит правила")
    rules = RobotFileParser()
    rules.parse(text.splitlines())
    if not all(rules.can_fetch(USER_AGENT, url) for url in urls):
        raise ValueError("Сайт запрещает автоматическое чтение")
    delay = rules.crawl_delay(USER_AGENT)
    rate = rules.request_rate(USER_AGENT)
    # No extra requests if the publisher imposes an interval requiring scheduling.
    if delay or rate:
        raise ValueError("Сайт требует специального интервала чтения")

def valid_day(date):
    if date > dt.datetime.now(MOSCOW).date() or date.year < 1990:
        raise ValueError("Некорректная дата публикации")
    return date.isoformat()

class DiscussionParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.row = None
        self.cell = None
        self.skip = 0
        self.rows = []
        self.valid_rows = 0
    def handle_starttag(self, tag, attrs):
        at = dict(attrs)
        if tag in ("script", "style"):
            self.skip += 1
        if self.skip:
            return
        if tag == "tr":
            self.row = None
            self.cell = None
            if re.fullmatch(r"\d{1,12}", at.get("iid", "")):
                self.row = {"id": at["iid"], "cells": [], "links": [], "status": ""}
        elif self.row is not None and tag == "td":
            self.cell = []
        elif self.row is not None and tag == "a":
            href = at.get("href", "")
            if DISCUSSION_LINK.fullmatch(href):
                self.row["links"].append(href)
            if "status_circle" in at.get("class", "").split():
                self.row["status"] = clean(at.get("title", ""))[:180]
    def handle_data(self, text):
        if not self.skip and self.cell is not None:
            self.cell.append(text)
    def handle_endtag(self, tag):
        if tag in ("script", "style") and self.skip:
            self.skip -= 1
            return
        if self.skip:
            return
        if tag == "td" and self.row is not None and self.cell is not None:
            self.row["cells"].append(clean(" ".join(self.cell)))
            self.cell = None
        elif tag == "tr" and self.row is not None:
            self.rows.append(self.row)
            self.row = self.cell = None

    def records(self):
        results = []
        for row in self.rows:
            cells = row["cells"]
            if len(cells) != 4 or row["links"] != ["/urban/discussions/?id=" + row["id"]]:
                continue
            try:
                date = valid_day(dt.datetime.strptime(cells[0], "%d.%m.%Y %H:%M:%S").date())
            except ValueError:
                continue
            title = re.sub(r"\s*подробнее\s*\.{3}\s*$", "", cells[1], flags=re.I)
            if not title or not cells[2] or len(title) > 4000:
                continue
            self.valid_rows += 1
            if not KRT.search(title):
                continue
            stage = "draft_decision" if re.search(r"\bпроект\s+решения\s+о\s+комплексном\s+развитии\b", title, re.I) and not row["status"] else "unknown"
            qualification = "Публикация общественных обсуждений. Это не извещение о торгах; доступность, назначение и границы не подтверждены."
            if row["status"]:
                qualification += " Отметка площадки: " + row["status"] + "."
            results.append(make_record("discussion", row["id"], HOST + row["links"][0], date, title, "krt", stage, qualification))
        if not self.valid_rows:
            raise ValueError("Структура официального перечня изменилась")
        return results

class PlaceParser(HTMLParser):
    """Parse only the official city index's class-marked announcement cards."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.card = None
        self.cards = []
        self.skip = 0
        self.valid_cards = 0
    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self.skip += 1
        if self.skip:
            return
        a = dict(attrs)
        classes = a.get("class", "").split()
        if tag == "div":
            if self.card is None and "item" in classes:
                self.card = {"date": [], "title": [], "href": "", "source": [], "bad": False}
                self.stack = ["card"]
            elif self.card is not None:
                self.stack.append("date" if "news-date" in classes else "source" if "source" in classes else "")
        if self.card is not None and tag == "a" and "name" in classes:
            if self.card["href"]:
                self.card["bad"] = True
            self.card["href"] = a.get("href", "")
            self.stack.append("title")
    def handle_data(self, text):
        if self.skip or self.card is None or not self.stack:
            return
        k = self.stack[-1]
        if k in ("date","title","source"):
            self.card[k].append(text)
    def handle_endtag(self, tag):
        if tag in ("script", "style") and self.skip:
            self.skip -= 1
            return
        if self.skip or self.card is None or not self.stack:
            return
        if tag == "a" and self.stack[-1] == "title":
            self.stack.pop()
        elif tag == "div":
            self.stack.pop()
            if not self.stack:
                self.cards.append(self.card)
                self.card = None
    def records(self):
        results = []
        for card in self.cards:
            if card["bad"]:
                continue
            title = clean(" ".join(card["title"]))
            href = card["href"]
            source = clean(" ".join(card["source"]))
            date = clean(" ".join(card["date"]))
            d = re.fullmatch(r"(\d{1,2}) ([а-я]+), (\d{4}) \d{2}:\d{2}", date, re.I)
            if not d or d[2].lower() not in MONTHS or not title or not source or not href:
                continue
            try:
                day = valid_day(dt.date(int(d[3]), MONTHS[d[2].lower()], int(d[1])))
            except ValueError:
                continue
            m = PLACE_LINK.fullmatch(href)
            if not m:
                continue
            self.valid_cards += 1
            if title.casefold() != "информация о предстоящем предоставлении земельного участка" or source.casefold() != "управление земельными ресурсами":
                continue
            results.append(make_record("place",m[1],HOST+href,day,title,"other","prospective",
                "Предстоящее предоставление по заголовку публикации. ВРИ, способ, площадь, право и сроки требуют проверки карточки; это не подтверждение доступности участка для МКД."))
        if not self.valid_cards:
            raise ValueError("Структура официального перечня изменилась")
        return results

def make_record(kind, id_, url, day, title, type_, status, explanation):
    # No cadastral extraction from a heading: adjacent parcels may be mentioned.
    return dict(source="municipal", sourceId="vladimir:"+kind+":"+id_, sourceUrl=url,
                sourceDate=day, regionCode="33", region="vladimir", municipality="Владимир",
                title=title[:350], type=type_, status=status, cad=None, areaM2=None, areaBasis="unknown",
                geometry=None, geometryCrs=None, geometryEvidence=None, deadline=None, price=None,
                pricePurpose="unknown", right=None, obligations=explanation, sourceKind=kind,
                publicationOnly=True)

def parse_page(text, parser_cls):
    if not isinstance(text,str) or len(text)>MAX_HTML or re.search(r"(?i)<title>[^<]*(?:captcha|ddos.guard|access denied)",text):
        raise ValueError("Ответ не является доступной официальной страницей")
    p=parser_cls()
    p.feed(text)
    p.close()
    records=p.records()
    # Do not silently overwrite duplicate source IDs.
    seen={}
    for record in records:
        k=record["sourceId"]
        if k in seen and seen[k]!=record:
            raise ValueError("Дублирование и конфликт карточек")
        seen[k]=record
    return sorted(seen.values(),key=lambda r:(r["sourceDate"],r["sourceId"]),reverse=True)[:MAX_RECORDS]

MANUAL_SOURCES = [
    dict(id="gis_torgi",label="ГИС Торги",url="https://torgi.gov.ru/new/public/lots/reg",state="manual",
         message="Официальный реестр и подписка. Открытое программное подключение в текущих условиях не проверено; нужен импорт официальной выгрузки."),
    dict(id="dom_rf",label="ДОМ.РФ Земля",url="https://xn--e1adnd0h.xn--d1aqf.xn--p1ai/",state="manual",
         message="Официальная витрина. Автоматический доступ не проверен."),
    dict(id="nspd",label="НСПД — Земля для стройки",url="https://nspd.gov.ru/construction-nspd",state="manual",
         message="Подбор территорий, не доказательство возможности покупки или аренды. Для интеграции требуется подтверждённый официальный доступ."),
    dict(id="tver_torgi69",label="Тверская область — Центр торгов",url="https://www.torgi69.ru/torgi/zemelnye-uchastki/",state="manual",
         message="Официальный перечень земельных торгов. Даты в списке — даты торгов, не сроки подачи заявок. Список доступен, robots.txt не содержит подтверждённых правил; автоматическое чтение не включено."),
    dict(id="cherepovets",label="Череповец — архив документов",url="https://cherinfo-doc.ru/",state="manual",
         message="Открывается вручную; для программного чтения доступа не подтверждено."),
]

MAX_CACHE = 2 * 1024 * 1024
CACHE_FILE = "sources82.json"
CACHE_VERSION = 1

def parse_timestamp(value):
    if not isinstance(value, str) or len(value) > 40:
        raise ValueError("Invalid cache timestamp")
    parsed = dt.datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        raise ValueError("Invalid cache timezone")
    return parsed.timestamp()

def cache_record(record, kind):
    """Rebuild exact trusted shape, don't accept arbitrary paths/fields from disk."""
    if not isinstance(record,dict) or record.get("sourceKind")!=kind:
        raise ValueError("Invalid cached source")
    identifier=record.get("sourceId")
    if not isinstance(identifier,str):
        raise ValueError("Invalid cached ID")
    m=re.fullmatch(r"vladimir:"+kind+r":(\d{1,12})",identifier)
    if not m:
        raise ValueError("Invalid cached ID")
    url=DISCUSSIONS+"?id="+m[1] if kind=="discussion" else PLACES+"free/"+m[1]+"/"
    if record.get("sourceUrl")!=url:
        raise ValueError("Invalid cached URL")
    day=record.get("sourceDate")
    if not isinstance(day,str) or valid_day(dt.date.fromisoformat(day))!=day:
        raise ValueError("Invalid cached publication date")
    title=record.get("title")
    text=record.get("obligations")
    if not isinstance(title,str) or not title or len(title)>350 or not isinstance(text,str) or len(text)>800:
        raise ValueError("Invalid cached text")
    if record.get("type") != ("krt" if kind=="discussion" else "other"):
        raise ValueError("Invalid cached type")
    status=record.get("status")
    if status not in (("draft_decision","unknown") if kind=="discussion" else ("prospective","unknown")):
        raise ValueError("Invalid cached status")
    result=make_record(kind,m[1],url,day,title,record["type"],status,text)
    if not isinstance(record.get("sourceCurrentlyListed"),bool):
        raise ValueError("Invalid cached listing")
    seen=record.get("sourceLastSeenAt")
    parse_timestamp(seen)
    result.update(sourceCurrentlyListed=record["sourceCurrentlyListed"],sourceLastSeenAt=seen)
    if not result["sourceCurrentlyListed"]:
        result["status"]="unknown"
    return result

def safe_cache_dir(path):
    path=Path(path).absolute()
    # Caller supplies a trusted server data path; refuse a symlink at any ancestor.
    for part in reversed((path,*path.parents)):
        if part.is_symlink():
            raise ValueError("Symbolic link in radar cache path")
    path.mkdir(parents=True, mode=0o700, exist_ok=True)
    if not path.is_dir() or path.is_symlink():
        raise ValueError("Radar cache must be a directory")
    return path

def read_cache(path):
    path=path/CACHE_FILE
    if not path.exists() and not path.is_symlink():
        return None
    fd=os.open(path,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
    with os.fdopen(fd,"rb") as f:
        info=os.fstat(f.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_size>MAX_CACHE:
            raise ValueError("Radar cache file invalid")
        buf=f.read(MAX_CACHE+1)
    if len(buf)>MAX_CACHE:
        raise ValueError("Radar cache too large")
    def pairs(items):
        result={}
        for k,v in items:
            if k in result or k in ("__proto__","prototype","constructor"):
                raise ValueError("Duplicate or dangerous cache property")
            result[k]=v
        return result
    def invalid(_):
        raise ValueError("Invalid number")
    return json.loads(buf.decode("utf-8"), object_pairs_hook=pairs,parse_constant=invalid)

def write_cache(path,value):
    raw=json.dumps(value,ensure_ascii=False,allow_nan=False,separators=(",",":")).encode()
    if len(raw)>MAX_CACHE:
        raise ValueError("Radar cache too large")
    destination=path/CACHE_FILE
    if destination.is_symlink() or destination.exists() and not destination.is_file():
        raise ValueError("Radar cache is not a regular file")
    temporary=path/(".source-cache-"+secrets.token_hex(8))
    try:
        fd=os.open(temporary,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,0o600)
        with os.fdopen(fd,"wb") as stream:
            stream.write(raw);stream.flush();os.fsync(stream.fileno())
        os.replace(temporary,destination)
        d=os.open(path,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW)
        try:os.fsync(d)
        finally:os.close(d)
    finally:
        temporary.unlink(missing_ok=True)

class RadarSources:
    """Fixed sources, persisted throttle and history. cache_dir=None for isolated tests."""
    def __init__(self, cache_dir=None, fetcher=fetch, clock=time.monotonic, wallclock=time.time):
        self._fetcher=fetcher
        self._clock=clock
        self._wall=wallclock
        self._next=0
        self._snapshot_lock=threading.Lock()
        self._refresh_lock=threading.Lock()
        self._snapshot={}
        self._attempt=None
        self._attempt_epoch=None
        self._cache_error=False
        self._cache_dir=None
        self._sources=[
            (DISCUSSIONS,"vladimir_discussions","Владимир — обсуждения КРТ",DiscussionParser,"discussion"),
            (PLACES,"vladimir_places","Владимир — площадки под строительство",PlaceParser,"place")
        ]
        self._details=[dict(id=id_,label=label,url=url,state="unavailable",message="Ещё не проверено",checkedAt=None,lastSuccessAt=None) for url,id_,label,_,_ in self._sources]
        if cache_dir is not None:
            try:
                self._cache_dir=safe_cache_dir(cache_dir)
                state=read_cache(self._cache_dir)
                if state is not None:self._load(state)
            except Exception:
                # A corrupt or symlinked persistent cache disables outbound refresh;
                # don't reset its throttle or expose arbitrary cached data.
                self._cache_error=True

    def _load(self,state):
        if not isinstance(state,dict) or state.get("version")!=CACHE_VERSION:
            raise ValueError("Invalid radar cache version")
        stamp=state["attempt"]
        epoch=state["attemptEpoch"]
        if not isinstance(epoch,(int,float)) or isinstance(epoch,bool) or not math.isfinite(epoch) or abs(parse_timestamp(stamp)-epoch)>2:
            raise ValueError("Invalid cache attempt")
        snapshots=state["snapshots"]; old=state["details"]
        if not isinstance(snapshots,dict) or not isinstance(old,list) or len(old)!=len(self._sources):
            raise ValueError("Invalid cache state")
        restored={};details=[]
        for url,id_,label,_,kind in self._sources:
            entries=snapshots.get(id_,[])
            if not isinstance(entries,list) or len(entries)>MAX_RECORDS:
                raise ValueError("Invalid cache rows")
            records=[cache_record(x,kind) for x in entries]
            if len({x["sourceId"] for x in records})!=len(records):
                raise ValueError("Invalid duplicate records")
            restored[id_]=records
            item=[x for x in old if isinstance(x,dict) and x.get("id")==id_]
            if len(item)!=1:raise ValueError("Invalid cache details")
            item=item[0]
            status=item.get("state")
            if status not in ("ok","partial","unavailable"):
                raise ValueError("Invalid cache status")
            success=item.get("lastSuccessAt")
            checked=item.get("checkedAt")
            for value in (success,checked):
                if value is not None:parse_timestamp(value)
            details.append(dict(id=id_,label=label,url=url,state="partial" if records else "unavailable",
                checkedAt=checked,lastSuccessAt=success,count=len(records),
                message="Снимок предыдущего запуска; требуется новое чтение. Наличие на торгах не подтверждено."))
        self._snapshot=restored
        self._details=details
        self._attempt=stamp
        self._attempt_epoch=epoch
        # A backwards wall clock cannot cause immediate traffic.
        remaining=max(0,min(THROTTLE,THROTTLE-(self._wall()-epoch)))
        self._next=self._clock()+remaining

    def _state(self,snapshot,details,attempt,epoch):
        return dict(version=CACHE_VERSION,snapshots=snapshot,details=details,attempt=attempt,attemptEpoch=epoch)

    def _response(self):
        actual=sum(x["state"]=="ok" for x in self._details)
        records=sorted([x for rows in self._snapshot.values() for x in rows],
            key=lambda r:(r["sourceDate"],r["sourceId"]),reverse=True)
        return copy.deepcopy(dict(schema="ng-radar-v1",records=records,
            sourceStatus=dict(state="partial" if actual or any(self._snapshot.values()) else "unavailable",checkedAt=self._attempt,
                message=("Проверка отключена: ошибка локального кэша. " if self._cache_error else "")+
                "Пилот: два открытых муниципальных перечня Владимира (HTML, не API). Только сигналы; охват рынка и текущая доступность не подтверждены.",
                details=self._details+MANUAL_SOURCES)))

    def read(self):
        with self._snapshot_lock:
            return self._response()

    def refresh(self):
        if not self._refresh_lock.acquire(blocking=False):
            return self.read()
        try:
            if self._cache_error or self._clock()<self._next:
                return self.read()
            self._next=self._clock()+THROTTLE
            epoch=self._wall()
            attempt=dt.datetime.fromtimestamp(epoch,dt.timezone.utc).isoformat(timespec="seconds")
            with self._snapshot_lock:
                snapshot=copy.deepcopy(self._snapshot)
                previous=copy.deepcopy(self._details)
            # Save the attempt before any traffic, so even a crash will not defeat rate limits.
            if self._cache_dir:
                try:write_cache(self._cache_dir,self._state(snapshot,previous,attempt,epoch))
                except Exception:
                    with self._snapshot_lock:self._cache_error=True
                    return self.read()
            robots_allowed=False
            try:
                ensure_robots(self._fetcher(ROBOTS,MAX_ROBOTS,"text/plain"),[s[0] for s in self._sources])
                robots_allowed=True
            except Exception:
                pass
            details=[]
            for url,id_,label,cls,kind in self._sources:
                old=snapshot.get(id_,[])
                old_status=next(x for x in previous if x["id"]==id_)
                current=dict(id=id_,label=label,url=url,checkedAt=attempt,lastSuccessAt=old_status.get("lastSuccessAt"))
                try:
                    if not robots_allowed:
                        raise ValueError("Автоматическое чтение не подтверждено")
                    rows=parse_page(self._fetcher(url,MAX_HTML,"text/html"),cls)
                    for item in rows:
                        item.update(sourceCurrentlyListed=True,sourceLastSeenAt=attempt)
                    current_ids={x["sourceId"] for x in rows}
                    archived=[]
                    for item in old:
                        if item["sourceId"] not in current_ids:
                            item=copy.deepcopy(item)
                            item.update(sourceCurrentlyListed=False,status="unknown")
                            if "Нет в последнем просмотренном списке" not in item["obligations"]:
                                item["obligations"]+=" Нет в последнем просмотренном списке; не означает отмену."
                            archived.append(item)
                    archived.sort(key=lambda x:(x["sourceLastSeenAt"],x["sourceId"]),reverse=True)
                    snapshot[id_]=rows+archived[:max(0,MAX_RECORDS-len(rows))]
                    current.update(state="ok",message="Открытый муниципальный перечень прочитан; актуальность сделок не проверена.",
                                   count=len(rows),archivedCount=len(snapshot[id_])-len(rows),method="html-index",lastSuccessAt=attempt)
                except Exception:
                    current.update(state="partial" if old else "unavailable",message="Не удалось обновить; повтор после интервала. " + ("Показаны данные предыдущего чтения." if old else "Нет данных."),count=len(old))
                details.append(current)
            cache_error=False
            if self._cache_dir:
                try:write_cache(self._cache_dir,self._state(snapshot,details,attempt,epoch))
                except Exception:cache_error=True
            with self._snapshot_lock:
                self._snapshot=snapshot
                self._details=details
                self._attempt=attempt
                self._attempt_epoch=epoch
                self._cache_error=cache_error
                return self._response()
        finally:
            self._refresh_lock.release()
