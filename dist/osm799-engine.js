(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.OSM799=factory()})(typeof globalThis==='undefined'?this:globalThis,function(){
'use strict';
const ATTRIBUTION=Object.freeze({text:'© OpenStreetMap contributors',url:'https://www.openstreetmap.org/copyright',license:'ODbL',licenseUrl:'https://opendatacommons.org/licenses/odbl/'});
const LIMITS=Object.freeze({minRadiusM:100,maxRadiusM:950,maxBytes:3000000,maxElements:5000,maxPoints:45000,maxWayPoints:1500,cacheEntries:4,cacheMs:300000,intervalMs:15000,timeoutMs:22000});
const NOTICE='Справочное окружение OpenStreetMap, не официальные сведения ЕГРН, ГПЗУ или топосъёмка. Полнота, положение и высоты не подтверждены. Высоты без тега height показаны условно; проезды и зелень не проверены. Модель не участвует в расчёте ТЭП.';
const ENDPOINT='https://overpass-api.de/api/interpreter',R=6371008.8,D=Math.PI/180;
function need(p,s){if(!p)throw Error(s)}
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const rec=(x,keys)=>obj(x)&&Object.keys(x).every(k=>keys.includes(k));
function geo(p){need(rec(p,['lat','lon'])&&finite(p.lat)&&finite(p.lon)&&Math.abs(p.lat)<=84&&Math.abs(p.lon)<180,'Некорректные координаты WGS84.');return p}
function frame(i){
 need(rec(i,['crs','confirmed','source','lat','lon','radiusM'])&&i.crs==='EPSG:4326'&&i.confirmed===true&&typeof i.source==='string'&&i.source.trim().length>0&&i.source.length<=200,'Требуются проверенные координаты WGS84 и подтверждение источника.');
 geo({lat:i.lat,lon:i.lon});need(finite(i.radiusM)&&i.radiusM>=LIMITS.minRadiusM&&i.radiusM<=LIMITS.maxRadiusM,'Допустимый радиус 100–950 м.');
 // Send only rounded center bounding box, not original project metadata.
 const lat=Math.round(i.lat*1e6)/1e6,lon=Math.round(i.lon*1e6)/1e6,radiusM=i.radiusM;
 const dy=radiusM/R/D,dx=dy/Math.cos(lat*D);
 need(Math.abs(lat)+dy<84&&Math.abs(lon)+dx<180,'Зона пересекает предел поддерживаемой системы координат.');
 const bbox=[lat-dy,lon-dx,lat+dy,lon+dx].map(x=>Number(x.toFixed(7)));
 return Object.freeze({crs:'EPSG:4326',confirmed:true,lat,lon,radiusM,bbox:Object.freeze(bbox)});
}
function checked(f){need(rec(f,['crs','confirmed','lat','lon','radiusM','bbox'])&&f.confirmed===true,'Нужна проверенная рамка WGS84.');const n=frame({crs:f.crs,confirmed:f.confirmed,source:'verified',lat:f.lat,lon:f.lon,radiusM:f.radiusM});need(Array.isArray(f.bbox)&&f.bbox.length===4&&f.bbox.every((v,k)=>v===n.bbox[k])&&f.lat===n.lat&&f.lon===n.lon,'Некорректная рамка.');return n}
function projected(f,p){return {x:(p.lon-f.lon)*D*R*Math.cos(f.lat*D),y:(p.lat-f.lat)*D*R}}
function project(f,p){return projected(checked(f),geo(p))}
function align(f,i){
 f=checked(f);need(rec(i,['crs','confirmed','anchors'])&&i.crs==='EPSG:4326'&&i.confirmed===true&&Array.isArray(i.anchors)&&i.anchors.length>=3&&i.anchors.length<=20,'Для совмещения требуются не менее трёх проверенных опорных точек WGS84.');
 const a=i.anchors.map(p=>{need(rec(p,['local','geo'])&&rec(p.local,['x','y'])&&finite(p.local.x)&&finite(p.local.y)&&Math.abs(p.local.x)<=1e8&&Math.abs(p.local.y)<=1e8,'Некорректная локальная опорная точка.');const g=projected(f,geo(p.geo));need(Math.hypot(g.x,g.y)<=2500,'Опорная точка слишком далека от рамки.');return {g,l:p.local}});
 const avg=k=>({x:a.reduce((s,p)=>s+p[k].x,0)/a.length,y:a.reduce((s,p)=>s+p[k].y,0)/a.length}),g0=avg('g'),l0=avg('l');
 const center=(p,o)=>({x:p.x-o.x,y:p.y-o.y});const c=a.map(p=>({g:center(p.g,g0),l:center(p.l,l0)}));
 let xx=0,yy=0,xy=0,ac=0,bc=0;for(const p of c){const {g,l}=p;xx+=g.x*g.x;yy+=g.y*g.y;xy+=g.x*g.y;ac+=g.x*l.x+g.y*l.y;bc+=g.x*l.y-g.y*l.x}
 const n=xx+yy;need(n>=100&&xx*yy-xy*xy>=n*n*.0001,'Опорные точки слишком близки или лежат на одной линии.');
 const A=ac/n,B=bc/n,scale=Math.hypot(A,B);need(scale>=.98&&scale<=1.02,'Не подтверждён метрический масштаб локальной схемы.');
 const trans=p=>{const x=p.x-g0.x,y=p.y-g0.y;return {x:l0.x+A*x-B*y,y:l0.y+B*x+A*y}};
 const residual=Math.max(...a.map(p=>{const t=trans(p.g);return Math.hypot(t.x-p.l.x,t.y-p.l.y)}));
 need(residual<=1,'Опорные точки не согласованы (отклонение свыше 1 м).');
 return p=>{need(rec(p,['x','y'])&&finite(p.x)&&finite(p.y),'Некорректная точка окружения.');return trans(p)};
}
// Only Concept796's real, current, geometry-reviewed plan can be overlayed.
function forPlan(plan,project,opts){
 need(rec(opts,['confirmed','radiusM'])&&opts.confirmed===true,'Подтвердите проверенную геопривязку участка.');
 const E=typeof module==='object'?require('./concept796-engine'):globalThis.Concept796;
 const G=typeof module==='object'?require('./map-engine'):globalThis.Map30;
 need(E&&G&&plan&&!plan.demo&&!plan.conditional&&E.valid(plan,project),'Нет действующей проверенной географической схемы; показывайте окружение отдельно.');
 const m=G.valid(plan.context.map);need(Array.isArray(m.origin)&&m.origin.length===2&&!m.egrnCrs66&&!m.gpzu797&&m.source.trim()&&m.coverageIncomplete!==true,'Нет проверенной геопривязки WGS84; показывайте окружение отдельно.');
 const tr=G.projection(m.origin),scene=E.scene(plan,0),b=scene.bounds;
 const c=[(b.minX+b.maxX)/2,(b.minY+b.maxY)/2],ll=tr.out(c);
 const f=frame({crs:'EPSG:4326',confirmed:true,source:'confirmed map',lat:ll[1],lon:ll[0],radiusM:opts.radiusM});
 const points=m.polys.flat(2);need(points.every(p=>{const q=tr.out(p),r=projected(f,geo({lat:q[1],lon:q[0]}));return Math.max(Math.abs(r.x),Math.abs(r.y))<=f.radiusM-1}),'Границы участка не входят в область окружения. Увеличьте радиус в пределах лимита или показывайте отдельно.');
 function toLocal(p){
  need(rec(p,['x','y'])&&finite(p.x)&&finite(p.y)&&Math.max(Math.abs(p.x),Math.abs(p.y))<=f.radiusM+500,'Некорректная точка окружения.');
  const q=tr.in([f.lon+p.x/(D*R*Math.cos(f.lat*D)),f.lat+p.y/(D*R)]);
  return {x:q[0],y:q[1]};
 }
 return Object.freeze({frame:f,toLocal});
}
function query(f){f=checked(f);const b=f.bbox.join(',');return '[out:json][timeout:15][maxsize:16777216];(way["building"]('+b+');way["highway"]('+b+');way["leisure"~"^(park|garden|recreation_ground)$"]('+b+');way["landuse"~"^(grass|forest|meadow|village_green|orchard)$"]('+b+');way["natural"~"^(wood|scrub|grassland)$"]('+b+'););out geom '+(LIMITS.maxElements+1)+';'}
const roads=new Set(['motorway','trunk','primary','secondary','tertiary','unclassified','residential','service','living_street','pedestrian','footway','path','cycleway','track','steps','motorway_link','trunk_link','primary_link','secondary_link','tertiary_link']);
const greenKinds=new Set(['park','garden','recreation_ground','grass','forest','meadow','village_green','orchard','wood','scrub','grassland']);
const same=(a,b)=>a.x===b.x&&a.y===b.y;
function height(t){
 const s=typeof t.height==='string'?t.height.trim():'';const m=/^(\d{1,3}(?:\.\d{1,2})?)\s*(m|ft)?$/i.exec(s);
 const h=m?Number(m[1])*(m[2]?.toLowerCase()==='ft'?.3048:1):null;
 if(h!==null&&h>=1&&h<=350)return {heightM:h,heightSource:'height',estimated:false};
 const l=typeof t['building:levels']==='string'&&/^\d{1,2}$/.test(t['building:levels'].trim())?Number(t['building:levels']):null;
 if(l!==null&&l>=1&&l<=80)return {heightM:l*3,heightSource:'building:levels × 3 м (оценка)',estimated:true};
 return {heightM:6,heightSource:'Высота неизвестна — условно 6 м',estimated:true}
}
function validRing(r){
 if(r.length<4||!same(r[0],r.at(-1)))return false;
 let s=0;for(let i=1;i<r.length;i++){if(same(r[i],r[i-1]))return false;s+=r[i-1].x*r[i].y-r[i].x*r[i-1].y}
 if(Math.abs(s)<.5)return false;
 // Ring self-intersection (including repeated nonadjacent vertices). Bounding box first.
 const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 const between=(a,b,c)=>Math.min(a.x,b.x)-1e-8<=c.x&&c.x<=Math.max(a.x,b.x)+1e-8&&Math.min(a.y,b.y)-1e-8<=c.y&&c.y<=Math.max(a.y,b.y)+1e-8;
 function inter(a,b,c,d){const x=cross(a,b,c),y=cross(a,b,d),z=cross(c,d,a),w=cross(c,d,b);return (x*y<0&&z*w<0)||Math.abs(x)<1e-8&&between(a,b,c)||Math.abs(y)<1e-8&&between(a,b,d)||Math.abs(z)<1e-8&&between(c,d,a)||Math.abs(w)<1e-8&&between(c,d,b)}
 for(let i=0;i<r.length-1;i++)for(let j=i+2;j<r.length-1;j++){if(i===0&&j===r.length-2)continue;if(inter(r[i],r[i+1],r[j],r[j+1]))return false}
 return true;
}
function parse(raw,f){
 f=checked(f);need(obj(raw)&&Array.isArray(raw.elements)&&!raw.remark,'Overpass вернул ошибку или неполный ответ.');
 need(raw.elements.length<=LIMITS.maxElements,'Слишком много объектов. Уменьшите радиус.');
 const buildings=[],roadsOut=[],green=[],ids=new Set(),stats={skipped:0,estimatedHeights:0,points:0,complete:false};
 for(const e of raw.elements){
  if(!obj(e)||e.type!=='way'||!Number.isSafeInteger(e.id)||e.id<=0||!obj(e.tags)||!Array.isArray(e.geometry)){stats.skipped++;continue}
  if(ids.has(e.id)){stats.skipped++;continue}ids.add(e.id);
  stats.points+=e.geometry.length;need(stats.points<=LIMITS.maxPoints,'Слишком много точек. Уменьшите радиус.');
  if(e.geometry.length<2||e.geometry.length>LIMITS.maxWayPoints){stats.skipped++;continue}
  const t=e.tags,kind=greenKinds.has(t.leisure)?t.leisure:greenKinds.has(t.landuse)?t.landuse:greenKinds.has(t.natural)?t.natural:null;
  let points;try{points=e.geometry.map(p=>projected(f,geo(p)))}catch{stats.skipped++;continue}
  // Overpass ways can extend well outside the bbox. Do not retain oversized outliers.
  if(points.some(p=>Math.max(Math.abs(p.x),Math.abs(p.y))>f.radiusM+500)||!points.some(p=>Math.max(Math.abs(p.x),Math.abs(p.y))<=f.radiusM+2)){stats.skipped++;continue}
  const id='way-'+e.id;
  if(typeof t.building==='string'&&t.building!=='no'&&t.building!=='construction'&&validRing(points)){const h=height(t);if(h.estimated)stats.estimatedHeights++;buildings.push({id,ring:points,...h});}
  else if(roads.has(t.highway)&&t.area!=='yes'){const uniq=points.filter((p,i)=>!i||!same(p,points[i-1]));if(uniq.length>=2)roadsOut.push({id,points:uniq,kind:t.highway});else stats.skipped++;}
  else if(kind&&validRing(points)){green.push({id,ring:points,kind});}
  else stats.skipped++;
 }
 return freeze({buildings,roads:roadsOut,green,attribution:ATTRIBUTION,frame:f,stats,notice:NOTICE,sourceDate:typeof raw.osm3s?.timestamp_osm_base==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(raw.osm3s.timestamp_osm_base)?raw.osm3s.timestamp_osm_base:null});
}
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const v of Object.values(o))freeze(v)}return o}
async function boundedJSON(res){
 need(res&&res.ok,'Сервис окружения недоступен. Повторите позднее вручную.');
 need(/^application\/(?:json|[^;]+\+json)(?:;|$)/i.test(res.headers.get('content-type')||''),'Ответ сервиса не JSON.');
 const n=Number(res.headers.get('content-length'));need(!Number.isFinite(n)||n<=LIMITS.maxBytes,'Ответ слишком велик. Уменьшите радиус.');
 need(res.body&&typeof res.body.getReader==='function','Браузер не поддерживает ограниченное чтение ответа.');
 const rd=res.body.getReader(),dec=new TextDecoder('utf-8',{fatal:true});let s='',size=0;
 try{while(true){const {done,value}=await rd.read();if(done)break;size+=value.byteLength;need(size<=LIMITS.maxBytes,'Ответ слишком велик. Уменьшите радиус.');s+=dec.decode(value,{stream:true})}s+=dec.decode();return JSON.parse(s)}
 catch(e){try{await rd.cancel()}catch{}throw e}finally{rd.releaseLock()}
}
function createClient({fetchImpl=globalThis.fetch,endpoint=ENDPOINT,now=Date.now}={}){
 need(typeof fetchImpl==='function'&&typeof now==='function','Нет доступа к сетевому клиенту.');
 const url=new URL(endpoint);need(url.protocol==='https:'&&!url.username&&!url.password&&!url.search&&!url.hash&&url.pathname.endsWith('/api/interpreter'),'Неверный HTTPS адрес Overpass.');
 const cache=new Map();let last=-Infinity,busy=false,epoch=0;
 async function load(f,opts={}){
  need(rec(opts,['userInitiated','signal'])&&opts.userInitiated===true,'Запрос выполняется только по явной команде пользователя.');
  f=checked(f);const key=f.bbox.join(','),t=now(),v=cache.get(key);need(!opts.signal?.aborted,'Запрос отменён.');
  if(v&&t-v.at>=0&&t-v.at<LIMITS.cacheMs)return v.data;
  if(v)cache.delete(key);
  need(!busy&&t-last>=LIMITS.intervalMs,'Повторный запрос возможен через 15 секунд; автоматических повторов нет.');
  const ac=new AbortController(),abort=()=>ac.abort(),generation=epoch;
  opts.signal?.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,LIMITS.timeoutMs);
  last=t;busy=true;
  try{
   const res=await fetchImpl(url.href,{method:'POST',body:'data='+encodeURIComponent(query(f)),headers:{'Content-Type':'application/x-www-form-urlencoded'},credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:ac.signal});
   const data=parse(await boundedJSON(res),f);need(!ac.signal.aborted&&epoch===generation,'Запрос отменён.');cache.set(key,{at:now(),data});while(cache.size>LIMITS.cacheEntries)cache.delete(cache.keys().next().value);return data
  }finally{clearTimeout(timer);opts.signal?.removeEventListener('abort',abort);busy=false}
 }
 return Object.freeze({load,clear(){cache.clear();epoch++}});
}
return Object.freeze({frame,project,align,forPlan,parse,query,createClient,attribution:ATTRIBUTION,notice:NOTICE,limits:LIMITS});
});
