/* Standalone coordinate and geometry workbench. It never writes to the project. */
(function(root){
'use strict';
const node=typeof module==='object',G=node?require('./map-engine'):root.Map30,L=node?require('./geo60'):root.Geo60,
 P=node?require('./vendor/proj4-2.23.0.min.js'):root.proj4,clip=node?require('./vendor/clip'):root.polygonClipping;
const need=(v,m)=>{if(!v)throw Error(m)},finite=Number.isFinite,eq=(a,b)=>a[0]===b[0]&&a[1]===b[1],
 num=t=>typeof t==='string'&&/^[+-]?\d+(?:[.,]\d+)?$/.test(t.trim())?Number(t.trim().replace(',','.')):NaN;
const text=(v,max=700)=>typeof v==='string'?v.trim().slice(0,max):'',real=v=>!!text(v)&&!/^(?:[-–—?.\s]+|н[./-]?д\.?|не известн[оа]|неизвестно|нет данных|unknown|n\/a)$/i.test(text(v));
const eps=1e-8,R=6378137,lim=20037508.342789244,MAX=1600,MAXALL=2200,MAXPARCELS=5;
const ec=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x])),fmt=(v,d=2)=>Number.isFinite(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:d}):'н/д';
function parsePair(t){const a=text(t,500).split(/[\s;\t]+/).map(num);need(a.length===2&&a.every(finite),'Нужны ровно две координаты, разделённые пробелом или точкой с запятой');return a}
function cleanRing(points){need(Array.isArray(points)&&points.length>=3&&points.length<=MAX+1,'Нужно от 3 до 1 600 точек');const r=points.map(a=>{need(Array.isArray(a)&&a.length===2&&a.every(finite),'Неверная координатная пара');return a.slice()});if(eq(r[0],r.at(-1)))r.pop();need(r.length>=3&&r.length<=MAX,'Контур должен содержать минимум три разные вершины');return r}
function parseTable(input){
 need(typeof input==='string'&&input.length<=200000,'Таблица не более 200 КБ');const sections=input.trim().split(/\r?\n\s*\r?\n/).filter(Boolean);need(sections.length>=1&&sections.length<=MAXPARCELS,'От 1 до 5 участков, разделённых пустой строкой');
 let count=0;return sections.map((s,i)=>{const a=[];let firstIndex=null,label='',role='contour';for(const [j,l] of s.split(/\r?\n/).entries()){
   const t=l.trim();if(!t)continue;const heading=j===0&&t.match(/^(ЗУ|ЗОУИТ|Контур)\s*:\s*(.{1,90})$/iu);if(heading){label=heading[2].trim();role=/^ЗОУИТ$/iu.test(heading[1])?'zone':/^ЗУ$/iu.test(heading[1])?'parcel':'contour';continue}if(j<=1&&!a.length&&/^(?:№\s*|N\s*|номер\s+)?(?:X|Х)(?:\s*[,;\t]\s*|\s+)(?:Y|У)$/iu.test(t))continue;
   const cols=t.split(/[\s;\t]+/);need(cols.length===2||cols.length===3,'Участок '+(i+1)+', строка '+(j+1)+': нужны X Y или № X Y');
   if(cols.length===3){need(/^\d+$/.test(cols[0]),'Номер точки должен быть целым положительным числом');const n=Number(cols.shift());need(Number.isSafeInteger(n)&&n>=1,'Недопустимый номер точки');if(firstIndex===null){need(a.length===0,'Не смешивайте строки с номером и без него');firstIndex=n;}need(n===firstIndex+a.length,'Нумерация точек должна быть последовательной');}
   else need(firstIndex===null,'Не смешивайте строки с номером и без него');
   const p=cols.map(num);need(p.every(finite),'Нечитаемая координата: участок '+(i+1)+', строка '+(j+1));a.push(p);
  }
  const points=cleanRing(a);count+=points.length;need(count<=MAXALL,'Всего допустимо не более 2 200 точек');return {name:label||(role==='zone'?'ЗОУИТ ':'Контур ')+(i+1),role,points,declaredArea:null,document:'Ручной ввод',pointStart:firstIndex||1};
 })
}
function crs(raw){if(/^LOCAL$/i.test(text(raw)))return 'LOCAL';return L.crs(raw);}
function kind(c){return c==='LOCAL'?'local':c.startsWith('МСК-')?'msk':c==='EPSG:4326'?'wgs':c==='EPSG:3857'?'merc':/^EPSG:32[67]\d\d$/.test(c)?'utm':''}
function safeProj(raw){
 need(typeof raw==='string'&&raw.length<=800&&raw.trim(),'Нужна документированная строка параметров МСК');const a={};const keys=new Set(['proj','lat_0','lon_0','k_0','k','x_0','y_0','a','rf','towgs84','units','no_defs']);
 for(const t of raw.trim().split(/\s+/)){const m=t.match(/^\+([a-z0-9_]+)(?:=([a-zA-Z0-9.,+-]+))?$/);need(m&&keys.has(m[1])&&!Object.hasOwn(a,m[1]),'Неизвестный, небезопасный или повторный параметр PROJ');need(m[1]==='no_defs'?m[2]===undefined:m[2]!==undefined,'Неверный параметр PROJ');a[m[1]]=m[2]??true;}
 need(a.proj==='tmerc'&&a.units==='m','Допустима только поперечная Меркатора (+proj=tmerc) в метрах');
 need(!Object.hasOwn(a,'k')||!Object.hasOwn(a,'k_0'),'Укажите только один коэффициент масштаба');
 const parse=(k,min,max)=>{need(Object.hasOwn(a,k)&&/^[+-]?\d+(?:\.\d+)?$/.test(a[k]),'Нет явно заданного числового параметра '+k);const n=Number(a[k]);need(finite(n)&&n>=min&&n<=max,'Недопустимый параметр '+k);return n};
 for(const [k,min,max] of [['lat_0',-89,89],['lon_0',-180,180],['x_0',-1e8,1e8],['y_0',-1e8,1e8],['a',6300000,6500000],['rf',250,400]])parse(k,min,max);
 parse(Object.hasOwn(a,'k_0')?'k_0':'k',.8,1.2);
 const tw=text(a.towgs84).split(',');need([3,7].includes(tw.length)&&tw.every(t=>/^[+-]?\d+(?:\.\d+)?$/.test(t)&&finite(Number(t)))&&tw.map(Number).every((v,i)=>Math.abs(v)<=(i<3?10000:i<6?100:1000)),'Нужны явные 3 или 7 параметров +towgs84; сеточные поправки не поддерживаются');
 return {definition:raw.trim(),lon0:Number(a.lon_0),lat0:Number(a.lat_0)};
}
function normalized(raw,c,units,axis){
 need(Array.isArray(raw)&&raw.length===2&&raw.every(finite),'Неверная пара координат');need(['xy','yx'].includes(axis),'Подтвердите порядок осей');
 let v=axis==='yx'?raw.slice().reverse():raw.slice();
 if(kind(c)==='wgs'){need(units==='deg','WGS84 — десятичные градусы');need(Math.abs(v[0])<=180&&Math.abs(v[1])<=85,'Широта должна быть в диапазоне ±85°, долгота ±180°');}
 else {const k={m:1,cm:.01,mm:.001}[units];need(k,'Для плоской СК укажите единицы м / см / мм');v=v.map(x=>x*k);need(v.every(x=>finite(x)&&Math.abs(x)<1e8),'Координата вне допустимого диапазона');}
 validatePoint(v,c);return v;
}
function validatePoint(v,c){need(v.every(finite),'Преобразование вернуло неверное число');if(kind(c)==='wgs')need(Math.abs(v[0])<=180&&Math.abs(v[1])<=85,'Координаты вне диапазона WGS84');
 else if(kind(c)==='merc')need(v.every(x=>Math.abs(x)<=lim+1e-4),'Координаты вне диапазона Web Mercator');
 else if(kind(c)==='utm')need(v[0]>=100000&&v[0]<=900000&&v[1]>=0&&v[1]<=10000000,'Координаты вне диапазона выбранной UTM');
 else need(v.every(x=>Math.abs(x)<1e8),'Координаты вне допустимого диапазона');return v}
function inZone(ll,c,custom){
 if(kind(c)==='utm'){const z=Number(c.slice(-2)),m=z*6-183,n=c.startsWith('EPSG:326');need(Math.abs(ll[0]-m)<=3.00001&&(n?ll[1]>=0&&ll[1]<=84:ll[1]>=-80&&ll[1]<=0),'Точка за пределами обычной зоны UTM или полушария. Выберите СК по документу, особые зоны — через ГИС.')}
 if(kind(c)==='msk'&&custom){need(Math.abs(ll[0]-custom.lon0)<=6&&Math.abs(ll[1])<85,'Точка за пределами допустимой области указанной МСК; нужна отдельная геодезическая проверка.')}
}
function projection(c,custom){need(P&&P.version==='2.23.0','Библиотека Proj4 недоступна');if(kind(c)==='msk'){need(custom,'Неизвестную МСК преобразовать нельзя; нужны параметры и независимые точки');return custom.definition;}return c}
function transformCanonical(v,source,target,custom){
 validatePoint(v,source);
 if(source===target){if(kind(source)==='utm'){const ll=P(source,'EPSG:4326',v);inZone(ll,source,custom);}return v.slice();}
 need(![source,target].some(c=>kind(c)==='local'),'Условная система не привязана к земной поверхности');
 const s=projection(source,custom),t=projection(target,custom);
 const ll=source==='EPSG:4326'?v.slice():P(s,'EPSG:4326',v);
 validatePoint(ll,'EPSG:4326');inZone(ll,source,custom);inZone(ll,target,custom);
 const out=target==='EPSG:4326'?ll:P('EPSG:4326',t,ll);validatePoint(out,target);
 return out;
}
const planarDist=(a,b,c)=>kind(c)==='wgs'?Math.hypot(...G.projection(a).in(b)):Math.hypot(a[0]-b[0],a[1]-b[1]);
function buildControls(input,source,target,opts,custom,vertices){
 if(source===target||![source,target].some(c=>kind(c)==='msk'))return [];
 need(real(opts.definitionDocument)&&real(opts.controlDocument)&&text(opts.definitionDocument)!==text(opts.controlDocument),'Для МСК нужны реквизиты параметров и независимый контрольный документ');
 need(Array.isArray(opts.controls)&&opts.controls.length===2,'Для МСК нужны две контрольные пары');
 const c=opts.controls.map(q=>{
  const raw=typeof q.source==='string'?parsePair(q.source):q.source,targetPair=typeof q.target==='string'?parsePair(q.target):q.target;
  const s=normalized(raw,source,opts.units,opts.axis);
  need(vertices.some(p=>eq(p,s)),'Контрольная исходная точка отсутствует в контуре');
  need(Array.isArray(targetPair)&&targetPair.length===2&&targetPair.every(finite),'Проверьте контрольные целевые координаты');
  validatePoint(targetPair,target);const calculated=transformCanonical(s,source,target,custom),delta=planarDist(calculated,targetPair,target);
  need(delta<=.5,'Контрольная пара расходится более чем на 0,5 м. Преобразование отменено.');
  return {source:s,target:targetPair.slice(),calculated,deltaM:delta};
 });
 need(planarDist(c[0].target,c[1].target,target)>=10,'Контрольные пары должны различаться минимум на 10 м');return c
}
function metrics(r){
 G.validatePoly([r]);const areaSigned=G.signed(r),sign=Math.sign(areaSigned),dot=(u,v)=>u[0]*v[0]+u[1]*v[1],cross=(u,v)=>u[0]*v[1]-u[1]*v[0],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
 const rows=r.map((p,i)=>{const prev=r[(i+r.length-1)%r.length],next=r[(i+1)%r.length],incoming=sub(p,prev),outgoing=sub(next,p),turn=Math.atan2(cross(incoming,outgoing),dot(incoming,outgoing));const angle=(Math.PI-sign*turn)*180/Math.PI;return {length:Math.hypot(...outgoing),angle,point:i+1}});
 return {area:Math.abs(areaSigned),perimeter:rows.reduce((s,x)=>s+x.length,0),rows,orientation:sign>0?'CCW':'CW'}
}
function xmlParse(s,name,parser){
 need(typeof s==='string'&&s.length<=5*1024*1024&&!/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(s),'XML с DTD/ENTITY запрещён; нужен обычный файл выписки');
 const doc=(parser||new DOMParser()).parseFromString(s,'application/xml');need(!doc.getElementsByTagNameNS('*','parsererror').length,'XML повреждён');const r=doc.documentElement;
 const children=(e,k)=>Array.from(e?.children||[]).filter(n=>n.localName===k),one=(e,k)=>{const a=children(e,k);need(a.length<=1,'Неоднозначный XML: '+k);return a[0]},val=(e,...ks)=>text(ks.reduce(one,e)?.textContent);
 need(r?.localName==='extract_about_property_land','Поддерживается выписка об объекте недвижимости (земельном участке) extract_about_property_land');
 const rec=one(r,'land_record'),cad=val(rec,'object','common_data','cad_number');need(/^\d{2}:\d{2}:\d{6,7}:\d{1,12}$/.test(cad),'Нет корректного кадастрового номера');
 const contours=children(one(rec,'contours'),'contour');need(contours.length===1,'Многоконтурный ЗУ или отсутствующие контуры: нужна сверка в ГИС');
 const entity=one(contours[0],'entity_spatial'),rawCrs=val(entity,'sk_id'),c=G.egrnSystem(rawCrs,cad);
 need(kind(c)==='msk','XML должен явно указывать МСК и номер зоны');
 const els=children(one(entity,'spatials_elements'),'spatial_element');need(els.length===1,'Неоднозначные кольца и отверстия: нужна проверка в ГИС');
 const ord=children(one(els[0],'ordinates'),'ordinate');need(ord.length>=4&&ord.length<=MAX+1,'Контур XML должен содержать от 3 до 1 600 вершин и замыкание');
 const ids=ord.map(o=>val(o,'ord_nmb'));need(ids.every((v,i)=>/^\d+$/.test(v)&&Number.isSafeInteger(Number(v))&&Number(v)>=1&&(!i||Number(v)===Number(ids[i-1])+1)),'Нужна последовательная нумерация точек XML');
 const pairs=ord.map(o=>[num(val(o,'x')),num(val(o,'y'))]);need(pairs.every(v=>v.every(finite))&&eq(pairs[0],pairs.at(-1)),'Неверные координаты или контур не замкнут явной точкой');
 const area=num(val(rec,'params','area','value'));need(finite(area)&&area>0,'В исходной выписке нет корректной площади');
 return {name:cad,cad,role:'parcel',points:cleanRing(pairs),declaredArea:area,document:'XML · '+text(name,500),sourceCrs:c,pointStart:Number(ids[0])};
}
function analyze(parcels,opts){
 need(Array.isArray(parcels)&&parcels.length>=1&&parcels.length<=MAXPARCELS,'Разрешено 1–5 контуров');
 const source=crs(opts.source),target=opts.target==='same'?source:crs(opts.target);
 need(source&&target,'Укажите известную исходную и целевую СК, включая номер зоны МСК/UTM');
 need(!(source!==target&&kind(source)==='msk'&&kind(target)==='msk'),'Прямое преобразование разных МСК не поддерживается. Используйте подтверждённый промежуточный WGS84.');
 if(kind(source)==='msk'||kind(source)==='local')need(real(opts.sourceDocument)||parcels.every(p=>p.sourceCrs===source),'Укажите исходный документ и СК');
 need(parcels.every(p=>!p.sourceCrs||p.sourceCrs===source&&opts.units==='m'&&opts.axis==='yx'),'XML требует одну исходную МСК из документа, метры и X=север/Y=восток');
 need(new Set(parcels.filter(x=>x.cad).map(x=>x.cad)).size===parcels.filter(x=>x.cad).length,'Повтор одного кадастрового номера в XML');
 const custom=source!==target&&[source,target].some(c=>kind(c)==='msk')?safeProj(opts.definition):null;let count=0;
 const normalizedParcels=parcels.map((p,i)=>{const raw=cleanRing(p.points);count+=raw.length;need(count<=MAXALL,'Суммарно не более 2 200 точек');return {...p,name:text(p.name,100)||'Контур '+(i+1),raw,normalized:raw.map(v=>normalized(v,source,opts.units,opts.axis))}});
 const vertices=normalizedParcels.flatMap(p=>p.normalized),controls=buildControls(opts.controls,source,target,opts,custom,vertices);
 const origin=source==='EPSG:4326'?vertices[0]:null,tr=G.projection(origin);
 if(origin)need(vertices.every(v=>Math.abs(v[0]-origin[0])<180&&tr.in(v).every(x=>Math.abs(x)<10000)),'Для WGS84 контуры не более 10 км от опорной точки; переход антимеридиана через ГИС.');
 const rows=normalizedParcels.map(p=>{
  const plane=p.normalized.map(v=>tr.in(v)),m=metrics(plane);
  const output=p.normalized.map(v=>transformCanonical(v,source,target,custom));
  const trOut=target==='EPSG:4326'?G.projection(output[0]):G.projection(null);
  if(target==='EPSG:4326')need(output.every(v=>Math.abs(v[0]-output[0][0])<180&&trOut.in(v).every(x=>Math.abs(x)<10000)),'Преобразованный контур превышает локальный диапазон 10 км');
  metrics(output.map(v=>trOut.in(v))); // no folded or collapsed output
  const delta=p.declaredArea==null?null:m.area-p.declaredArea,conflict=delta!==null&&Math.abs(delta)>Math.max(1,p.declaredArea*.005);
  return {...p,plane,metrics:m,output,delta,conflict};
 });
 const poly=p=>[[...p.plane,p.plane[0]]],area=multi=>multi.reduce((s,p)=>s+p.reduce((a,r,i)=>a+(i?-1:1)*Math.abs(G.signed(r)),0),0);const union=clip.union(...rows.map(poly));const unionArea=area(union),sum=rows.reduce((s,p)=>s+p.metrics.area,0),pairwise=[];for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++)pairwise.push({a:rows[i].name,b:rows[j].name,area:area(clip.intersection(poly(rows[i]),poly(rows[j])))});
 const warnings=['Предварительная геометрия; не кадастровое заключение. Нормы, права, режимы, погрешность и полнота слоёв не проверены.'];
 const method=source==='EPSG:4326'?'Локальная аппроксимация WGS84; длины и площади ориентировочные':source==='EPSG:3857'?'Площадь и длины на плоскости Web Mercator, не физические расстояния':'Площадь, длины и внутренние углы на плоскости исходной СК; не геодезические поправки';
 if(rows.some(p=>p.conflict))warnings.push('Площадь по координатам не совпадает с выпиской. Экспорт геометрии заблокирован.');
 if(controls.length)warnings.push('Две контрольные пары сходятся по введённым основаниям. Параметры МСК и геодезическая точность независимо не удостоверены.');
 if(target==='EPSG:3857')warnings.push('Целевой Web Mercator предназначен для картографического отображения; DXF из него не формируется из-за проекционных искажений.');
 if(rows.some(p=>p.role==='zone'))warnings.push('ЗОУИТ показаны справочно. Площадь объединения включает все контуры; не рассчитывается допустимая площадь строительства.');
 if(rows.some(p=>p.sourceCrs))warnings.push('XML: электронная подпись, актуальность и комплектность не проверены. Загружена только граница, не ЗОУИТ.');
 return {source,target,rows,controls,method,warnings,pairwise,unionArea,overlap:Math.max(0,sum-unionArea),sumArea:sum,totalCount:count,sourceDoc:text(opts.sourceDocument),definitionDoc:controls.length?text(opts.definitionDocument):'',controlDoc:controls.length?text(opts.controlDocument):'',hasConflict:rows.some(p=>p.conflict)}
}
function geojson(result){
 need(result.target==='EPSG:4326','GeoJSON допускается только в WGS84 (RFC 7946). Для плоских координат используйте DXF/CSV');need(!result.hasConflict,'Экспорт заблокирован: площадь XML не совпадает');
 const features=result.rows.map((r,i)=>{
  let p=r.output.map(v=>v.slice());const plane=G.projection(p[0]);if(G.signed(p.map(v=>plane.in(v)))<0)p.reverse();p.push(p[0].slice());
  return {type:'Feature',properties:{label:r.name,previewRole:r.role||'contour',sourceCrs:result.source,sourceDocument:r.document||result.sourceDoc,previewOnly:true,verified:false,warning:'Предварительные координаты; не подтверждённая граница',...(r.cad?{cad:r.cad}:{})},geometry:{type:'Polygon',coordinates:[p]}};
 });
 // Deliberately omit role="parcel" and target zones, this remains a standalone preview.
 return JSON.stringify({type:'FeatureCollection',metadata:{purpose:'NG-TEP geo76 preview; verify original before import',targetCrs:'EPSG:4326',axis:'longitude,latitude',sourceCrs:result.source,sourceDocument:result.sourceDoc,definitionDocument:result.definitionDoc,controlDocument:result.controlDoc,controls:result.controls,warnings:result.warnings},features},null,2)
}
function csv(result){
 const q=x=>'"'+String(x??'').replace(/"/g,'""')+'"',safe=x=>typeof x==='string'&&/^[=+\-@\t\r]/.test(x)?"'"+x:x;
 const md=[['Предварительные данные, не кадастровое заключение'],['Исходная СК',result.source],['Целевая СК',result.target],['Метод',result.method],['Источник',result.sourceDoc],...result.warnings.map(x=>['Ограничение',x]),['Попарные пересечения','Контур 1','Контур 2','м²'],...result.pairwise.map(p=>['Пересечение',p.a,p.b,p.area]),['Контур','Точка','X исходный (восток/долгота)','Y исходный (север/широта)','X целевой (восток/долгота)','Y целевой (север/широта)','Длина до следующей, м (исх. плоскость)','Угол внутренний, °']];
 const rr=result.rows.flatMap(r=>r.metrics.rows.map((v,i)=>[r.name,(r.pointStart||1)+i,...r.normalized[i],...r.output[i],v.length,v.angle]));
 return '\ufeff'+[...md,...rr].map(r=>r.map(x=>q(safe(x))).join(';')).join('\r\n')
}
function dxf(result){
 need(['utm','msk'].includes(kind(result.target)),'DXF только для указанной плоской СК UTM/МСК в метрах');need(!result.hasConflict,'Экспорт заблокирован: площадь XML не совпадает');
 const lines=[],add=(...x)=>lines.push(...x.map(String));
 add(999,'NG_TEP_GEO76=PREVIEW_NOT_VERIFIED',999,'NG_TEP_CRS='+encodeURIComponent(result.target),999,'UNIT=M, AXIS=X_EAST_Y_NORTH',999,'NO_REGULATORY_CONFIRMATION',0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1015',9,'$INSUNITS',70,6,9,'$MEASUREMENT',70,1,0,'ENDSEC',0,'SECTION',2,'TABLES',0,'TABLE',2,'LAYER',70,result.rows.length+1,0,'LAYER',2,'0',70,0,62,7,6,'CONTINUOUS');
 result.rows.forEach((r,i)=>add(0,'LAYER',2,'UNVERIFIED_'+(i+1),70,0,62,1+i,6,'CONTINUOUS'));add(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
 result.rows.forEach((r,i)=>{add(0,'LWPOLYLINE',100,'AcDbEntity',8,'UNVERIFIED_'+(i+1),100,'AcDbPolyline',90,r.output.length,70,1);for(const [x,y] of r.output)add(10,x,20,y)});
 add(0,'ENDSEC',0,'EOF');return lines.join('\r\n')+'\r\n';
}
const form='<details id="geo76Panel" class="geo76"><summary>Геодезический калькулятор · координаты и геометрия</summary>'+
 '<p>Рабочий предпросмотр до пяти контуров на общей плоскости. Не меняет карту, ЗУ, расчёты и статусы проверки проекта. Все файлы обрабатываются локально, без отправки в сторонние сервисы.</p>'+
 '<div class="geo76-grid"><label>Исходная система координат<input id="geo76-source" maxlength="160" placeholder="EPSG:4326, EPSG:32637 или МСК-69, зона 2"></label>'+
 '<label>Целевая СК<input id="geo76-target" maxlength="160" value="same" placeholder="same — та же СК; EPSG:4326 / UTM / МСК"></label>'+
 '<label>Единицы исходных координат<select id="geo76-units"><option value="">Не заданы</option><option value="m">Метры</option><option value="cm">Сантиметры</option><option value="mm">Миллиметры</option><option value="deg">Градусы (десятичные)</option></select></label>'+
 '<label>Исходный порядок осей<select id="geo76-axis"><option value="">Не задан</option><option value="xy">X восток / долгота, Y север / широта</option><option value="yx">X север / широта, Y восток / долгота</option></select></label>'+
 '<label class="geo76-full">Документ-источник координат (обязателен для ручного ввода МСК / LOCAL)<input id="geo76-sourceDoc" maxlength="700" placeholder="Реквизиты выписки / каталога координат / чертежа"></label></div>'+
 '<p class="geo76-muted">Допустимы WGS84 (EPSG:4326), Web Mercator (EPSG:3857), обычные зоны UTM (EPSG:32601–32660 / 32701–32760), конкретная МСК с зоной, LOCAL (условная система без геопривязки). В режиме same преобразование не выполняется; порядок осей и единицы нормализуются. Если СК неизвестна, не подбирайте её на глаз.</p>'+
 '<div class="geo76-grid"><label class="geo76-full">Координаты: по одной паре X Y или № X Y на строку. Разные контуры — через пустую строку; можно начать блок с «ЗУ: название» или «ЗОУИТ: название»<textarea id="geo76-table" rows="7" placeholder="1 1000 1000&#10;2 1100 1000&#10;3 1100 1100&#10;4 1000 1100"></textarea></label>'+
 '<label class="geo76-full">До 5 XML-выписок ЕГРН одного типа и одной МСК (вместо ручного ввода)<input id="geo76-files" type="file" accept=".xml,text/xml,application/xml" multiple></label><div id="geo76-xmlInfo" class="geo76-full" role="status"></div></div>'+
 '<details class="geo76-custom"><summary>Документированное преобразование МСК ↔ WGS84/UTM</summary>'+
 '<p>Только явное описание поперечной Меркатора, без внешних сеток, и две независимые проверочные пары. Параметры не подбираются автоматически. Если параметры отсутствуют, допускается лишь расчёт в исходной МСК.</p>'+
 '<div class="geo76-grid"><label class="geo76-full">Параметры PROJ (из документа)<textarea id="geo76-definition" rows="3" maxlength="800" placeholder="+proj=tmerc +lat_0=… +lon_0=… +k_0=… +x_0=… +y_0=… +a=… +rf=… +towgs84=… +units=m"></textarea></label>'+
 '<label>Документ с параметрами<input id="geo76-definitionDoc" maxlength="700"></label><label>Независимый контрольный документ<input id="geo76-controlDoc" maxlength="700"></label>'+
 '<label>Контрольная точка 1 — исходная пара<input id="geo76-s1" placeholder="X Y"></label><label>Контрольная точка 1 — целевая пара<input id="geo76-t1" placeholder="Восток/долгота Север/широта"></label>'+
 '<label>Контрольная точка 2 — исходная пара<input id="geo76-s2" placeholder="X Y"></label><label>Контрольная точка 2 — целевая пара<input id="geo76-t2" placeholder="Восток/долгота Север/широта"></label></div>'+
 '<p class="geo76-muted">Целевые пары задаются в градусах WGS84 или метрах целевой СК, всегда восток / север. Исходные пары должны быть вершинами контура; внутренний допуск контроля 0,5 м, расстояние между точками не меньше 10 м. Это не нормативная геодезическая точность.</p></details>'+
 '<div class="geo76-buttons"><button id="geo76-run" class="primary" type="button">Рассчитать контуры</button><button id="geo76-example" type="button">Учебные координаты</button><button id="geo76-clear" type="button">Очистить только калькулятор</button></div><div id="geo76-status" role="status"></div><div id="geo76-result"></div></details>';
function buildSVG(res){
 const all=res.rows.flatMap(p=>p.plane),xmin=Math.min(...all.map(p=>p[0])),xmax=Math.max(...all.map(p=>p[0])),ymin=Math.min(...all.map(p=>p[1])),ymax=Math.max(...all.map(p=>p[1]));
 const width=760,height=360,scale=Math.min((width-86)/(xmax-xmin||1),(height-86)/(ymax-ymin||1)),ox=(xmin+xmax)/2,oy=(ymin+ymax)/2;
 const xy=p=>[(width/2+(p[0]-ox)*scale).toFixed(2),(height/2-(p[1]-oy)*scale).toFixed(2)];
 const colors=['#73151b','#1c7793','#947027','#4f7c43','#7157a0'];const s=Math.pow(10,Math.floor(Math.log10(100/scale))),bar=(s*scale).toFixed(2);
 let svg='<svg class="geo76-svg" viewBox="0 0 760 360" role="img" aria-label="Предварительная схема контуров без кадастровой подложки"><rect width="760" height="360" fill="#faf8f4"/><text x="15" y="22" font-size="12" fill="#17273b">Предпросмотр · исходная плоскость</text><text x="720" y="22" font-size="13" fill="#17273b">С ↑</text>';
 res.rows.forEach((p,i)=>{const c=colors[i],points=p.plane.map(xy);svg+='<polygon points="'+points.map(a=>a.join(',')).join(' ')+'" fill="'+c+'" fill-opacity=".12" stroke="'+c+'" stroke-width="2" '+(p.role==='zone'?'stroke-dasharray="7 4"':'')+'/>';
  if(res.totalCount<=100)svg+=points.map(([x,y],j)=>'<circle cx="'+x+'" cy="'+y+'" r="3" fill="white" stroke="'+c+'" stroke-width="2"/><text x="'+(+x+5)+'" y="'+(+y-6)+'" font-size="11" fill="'+c+'" paint-order="stroke" stroke="white" stroke-width="2">'+(i+1)+'.'+((p.pointStart||1)+j)+'</text>').join('');
 });
 return svg+'<path d="M20 331v8h'+bar+'v-8" stroke="#17273b" fill="none" stroke-width="2"/><text x="20" y="324" font-size="12" fill="#17273b">'+fmt(s,3)+' м</text></svg><p class="geo76-muted">Условный север исходной СК; не спутниковая или кадастровая карта. '+(res.totalCount>100?'При большом числе вершин номера доступны в таблице.':'Номер на схеме: контур.точка.')+'</p>'
}
function resultHTML(res){
 return '<div class="geo76-box"><div class="geo76-stats"><div><small>Площадь контуров суммарно</small><b>'+fmt(res.sumArea)+' м²</b></div><div><small>Объединение без повторов</small><b>'+fmt(res.unionArea)+' м²</b></div><div><small>Повторное покрытие</small><b>'+fmt(res.overlap)+' м²</b></div></div><p><b>'+ec(res.source)+' → '+ec(res.target)+'</b> · '+ec(res.method)+'</p>'+res.warnings.map(x=>'<p class="geo76-warning">'+ec(x)+'</p>').join('')+
 (res.controls.length?'<p>Контроль: '+res.controls.map(c=>fmt(c.deltaM,3)+' м').join(' / ')+'</p>':'')+buildSVG(res)+
 (res.pairwise.length?'<details><summary>Пересечения контуров попарно</summary><div class="geo76-scroll"><table><thead><tr><th>Контур 1</th><th>Контур 2</th><th>Пересечение, м²</th></tr></thead><tbody>'+res.pairwise.map(p=>'<tr><td>'+ec(p.a)+'</td><td>'+ec(p.b)+'</td><td>'+fmt(p.area)+'</td></tr>').join('')+'</tbody></table></div><p>Попарные площади не складываются автоматически (возможны тройные пересечения).</p></details>':'')+
 res.rows.map((r,i)=>'<details><summary>'+(r.role==='zone'?'ЗОУИТ (справочно) · ':'')+ec(r.name)+' · '+fmt(r.metrics.area)+' м² · периметр '+fmt(r.metrics.perimeter)+' м</summary><p>'+(r.declaredArea===null||r.declaredArea===undefined?'Площадь по документу не задана.':'По выписке: '+fmt(r.declaredArea)+' м² · разница: '+fmt(r.delta)+' м² · '+(r.conflict?'требует сверки':'в пределах внутреннего фильтра'))+'</p><div class="geo76-scroll"><table><thead><tr><th>Точка</th><th>X исходный</th><th>Y исходный</th><th>X целевой</th><th>Y целевой</th><th>Длина до следующей, м</th><th>Угол, °</th></tr></thead><tbody>'+r.metrics.rows.map((v,j)=>'<tr><td>'+((r.pointStart||1)+j)+'</td>'+r.normalized[j].map(x=>'<td>'+fmt(x,kind(res.source)==='wgs'?8:3)+'</td>').join('')+r.output[j].map(x=>'<td>'+fmt(x,kind(res.target)==='wgs'?8:3)+'</td>').join('')+'<td>'+fmt(v.length,3)+'</td><td>'+fmt(v.angle,3)+'</td></tr>').join('')+'</tbody></table></div></details>').join('')+
 '<p class="geo76-muted">Исходные и целевые нормализованные пары в таблице: X — восток/долгота, Y — север/широта; м или градусы. Угол и длина — в исходной плоскости.</p><div class="geo76-buttons"><button type="button" id="geo76-csv">CSV · таблица и оговорки</button><button type="button" id="geo76-json" '+(res.hasConflict||res.target!=='EPSG:4326'?'disabled':'')+'>GeoJSON WGS84 · предварительно</button><button type="button" id="geo76-dxf" '+(res.hasConflict||!['utm','msk'].includes(kind(res.target))?'disabled':'')+'>DXF · предварительные контуры</button></div><p class="geo76-muted">GeoJSON — только долгота/широта WGS84, DXF — целевая UTM/МСК в метрах. Не используйте файлы как подтверждённые границы; импорт в карту проверяется отдельно.</p></div>'
}
function attach(host){
 if(!host||host.querySelector('#geo76Panel'))return;
 const mark=host.querySelector('#geo60Panel');if(mark)mark.insertAdjacentHTML('afterend',form);else host.insertAdjacentHTML('afterbegin',form);
 const panel=host.querySelector('#geo76Panel'),get=k=>panel.querySelector('#geo76-'+k),val=k=>get(k).value;
 let xml=[],result=null,epoch=0;
 const status=(s,error=false)=>{get('status').textContent=s;get('status').className=error?'geo76-error':''},invalidate=()=>{result=null;get('result').innerHTML='';status('Данные изменились. Выполните расчёт.');};
 const clearXML=()=>{xml=[];get('run').disabled=false;get('files').value='';get('xmlInfo').textContent='';get('table').disabled=false};
 const download=(body,name,mime)=>{const url=URL.createObjectURL(new Blob([body],{type:mime})),a=document.createElement('a');a.href=url;a.download=name;panel.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)};
 panel.addEventListener('input',ev=>{if(ev.target.id==='geo76-files')return;invalidate()});
 panel.addEventListener('change',ev=>{if(ev.target.id==='geo76-files')return;invalidate()});
 get('files').onchange=async()=>{const t=++epoch;invalidate();xml=[];get('table').disabled=false;get('xmlInfo').textContent='';
  try{const files=Array.from(get('files').files||[]);if(!files.length){get('run').disabled=false;return;}get('run').disabled=true;
   need(files.length<=5,'Не более пяти XML-файлов');need(files.reduce((s,f)=>s+f.size,0)<=10*1024*1024,'Общий объём XML не более 10 МиБ');need(files.every(f=>f.size<=5*1024*1024),'Каждый XML не более 5 МиБ');
   const arr=[];for(const f of files){need(/\.xml$/i.test(f.name),'Загрузите обычные XML');const b=await f.arrayBuffer();if(t!==epoch||!panel.isConnected)return;need(root.Egrn47?.decode,'Декодер XML недоступен');arr.push(xmlParse(root.Egrn47.decode(b),f.name))}
   if(t!==epoch||!panel.isConnected)return;
   need(new Set(arr.map(p=>p.sourceCrs)).size===1,'Разные системы координат. Импортируйте отдельными группами.');
   need(new Set(arr.map(p=>p.cad)).size===arr.length,'Один кадастровый номер указан в нескольких файлах');
   xml=arr;get('run').disabled=false;get('table').disabled=true;get('source').value=xml[0].sourceCrs;get('units').value='';get('axis').value='';
   get('xmlInfo').textContent='Прочитано: '+xml.map(p=>p.name+' ('+p.sourceCrs+')').join('; ')+'. Подтвердите по оригиналам метры и порядок X север / Y восток. Ручная таблица временно не используется.';status('XML прочитаны. Подтвердите единицы и оси.');
  }catch(e){if(t!==epoch)return;clearXML();status(e.message,true)}
 };
 get('example').onclick=()=>{++epoch;clearXML();get('source').value='LOCAL';get('target').value='same';get('units').value='m';get('axis').value='xy';get('sourceDoc').value='Учебная условная система — без геопривязки';get('table').value='1 0 0\n2 100 0\n3 100 100\n4 0 100\n\n1 80 20\n2 160 20\n3 160 80\n4 80 80';invalidate();get('run').click()};
 get('clear').onclick=()=>{++epoch;clearXML();for(const id of ['table','source','units','axis','sourceDoc','definition','definitionDoc','controlDoc','s1','s2','t1','t2'])get(id).value='';get('target').value='same';invalidate();status('Калькулятор очищен. Проект не изменён.')};
 get('run').onclick=()=>{invalidate();try{
   const parcels=xml.length?xml:parseTable(val('table')),opt={source:val('source'),target:val('target').trim().toLowerCase()==='same'?'same':val('target'),units:val('units'),axis:val('axis'),sourceDocument:val('sourceDoc'),definition:val('definition'),definitionDocument:val('definitionDoc'),controlDocument:val('controlDoc'),controls:[{source:val('s1'),target:val('t1')},{source:val('s2'),target:val('t2')}]};
   result=analyze(parcels,opt);get('result').innerHTML=resultHTML(result);status('Рассчитано. Карта, состояние проверок и проект не изменены.',result.hasConflict);
   for(const [k,fn,name,mime] of [['csv',csv,'NG_geo76_preview.csv','text/csv;charset=utf-8'],['json',geojson,'NG_geo76_preview_WGS84.geojson','application/geo+json'],['dxf',dxf,'NG_geo76_UNVERIFIED.dxf','application/dxf']])get(k).onclick=()=>{try{need(result,'Данные изменились, повторите расчёт');download(fn(result),name,mime)}catch(e){status(e.message,true)}};
  }catch(e){status(e.message,true)}};
}
const api={parseTable,parsePair,xmlParse,crs,kind,safeProj,normalized,transformCanonical,metrics,analyze,geojson,csv,dxf,attach,form};
if(node)module.exports=api;else root.Geo76=api;
})(typeof window==='undefined'?globalThis:window);
