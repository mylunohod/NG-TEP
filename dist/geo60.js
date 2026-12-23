(function(root){
'use strict';
const node=typeof module==='object',G=node?require('./map-engine'):root.Map30,clip=node?require('./vendor/clip'):root.polygonClipping,proj4=node?require('./vendor/proj4-2.23.0.min.js'):root.proj4;
const R=6378137, webMax=Math.PI*R, tol=.5, need=(v,m)=>{if(!v)throw Error(m)}, copy=o=>JSON.parse(JSON.stringify(o)), text=x=>typeof x==='string'?x.trim():'', finite=Number.isFinite, areaOK=(a,b)=>Math.abs(a-b)<=Math.max(1,b*.005), axisOK=x=>['xy','yx'].includes(x), pair=a=>Array.isArray(a)&&a.length===2&&a.every(finite);
const realText=x=>!!text(x)&&text(x).length<=700&&!/^(?:[-—–?.\s]+|нет(?: данных)?|не (?:известно|установлен[оа]?|проверен[оа]?|подтвержден[оа]?)|н[./-]?д\.?|unknown|n\/a)$/i.test(text(x));
function crs(x){
 const t=text(x).replace(/\s+/g,' ');
 if(/^(?:EPSG\s*:\s*4326|(?:OGC\s*:\s*)?CRS84|urn:ogc:def:crs:EPSG::4326|urn:ogc:def:crs:OGC:1\.3:CRS84)$/i.test(t))return 'EPSG:4326';
 if(/^(?:EPSG\s*:\s*3857|urn:ogc:def:crs:EPSG::3857)$/i.test(t))return 'EPSG:3857';
 const utm=t.match(/^(?:EPSG\s*:\s*|urn:ogc:def:crs:EPSG::)(32[67])([0-9]{2})$/i);
 if(utm&&Number(utm[2])>=1&&Number(utm[2])<=60)return 'EPSG:'+utm[1]+utm[2];
 if(/^МСК[ -]?\d{2}[, ]+зона\s*[1-9]\d?$/iu.test(t)){const m=t.match(/\d+/g);return 'МСК-'+m[0]+', зона '+Number(m[1])}
 return '';
}
function declaration(f){
 if(f.crs==null)return '';
 if(typeof f.crs==='string')return crs(f.crs)||'unsupported';
 return f.crs?.type==='name'&&crs(f.crs.properties?.name)||'unsupported';
}
const local=c=>c.startsWith('МСК-'),utm=c=>/^EPSG:32[67][0-9]{2}$/.test(c);
function transform(input,source,target,units,axis){
 need(pair(input),'Неверная координатная пара (строго 2D)');need(axisOK(axis),'Укажите исходный порядок осей');
 if(source==='EPSG:4326'){
  need(target==='EPSG:4326'&&units==='deg'&&axis==='xy','Для GeoJSON WGS84 нужны долгота, широта в градусах');
  need(Math.abs(input[0])<=180&&Math.abs(input[1])<86,'Координаты вне диапазона WGS84');
  return input.slice()
 }
 if(source==='EPSG:3857'){
  need(target==='EPSG:4326'&&units==='m'&&axis==='xy','EPSG:3857 → 4326: метры, X восток / Y север');
  need(input.every(v=>Math.abs(v)<=webMax+1e-5),'Координаты вне допустимого диапазона Web Mercator');
  need(proj4?.version==='2.23.0','Библиотека преобразования координат недоступна');
  const out=proj4('EPSG:3857','EPSG:4326',input);need(pair(out),'Ошибка преобразования EPSG:3857');return out
 }
 if(utm(source)){
  need(target==='EPSG:4326'&&units==='m'&&axis==='xy','Для UTM нужны метры, восток/север и целевая EPSG:4326');
  need(proj4?.version==='2.23.0'&&proj4.defs(source),'Код UTM отсутствует в локальной базе');
  need(input[0]>=100000&&input[0]<=900000&&input[1]>=0&&input[1]<=10000000,'Координаты вне диапазона выбранной UTM');
  const out=proj4(source,target,input),zone=Number(source.slice(-2)),mid=zone*6-183,north=source.startsWith('EPSG:326');
  need(pair(out)&&Math.abs(out[0]-mid)<=3.00001&&(north?out[1]>=0&&out[1]<=84:out[1]>=-80&&out[1]<=0),'Координаты вне обычной зоны UTM/полушария. Особые зоны требуют отдельной сверки в ГИС.');
  return out
 }
 need(local(source)&&source===target,'Преобразование разных МСК не поддерживается без подтверждённых государственных параметров и контрольной пары');
 const scale={m:1,cm:.01,mm:.001}[units];need(scale,'Для МСК нужны метрические единицы');
 const x=(axis==='yx'?input.slice().reverse():input).map(v=>v*scale);
 need(x.every(v=>Math.abs(v)<1e8),'Координаты МСК вне лимита');return x
}
const allpts=f=>(f.type==='Polygon'?[f.coordinates]:f.coordinates).flat(2);
function mappedGeom(g,fn){
 need(g&&['Polygon','MultiPolygon'].includes(g.type),'Поддерживаются только Polygon/MultiPolygon; линии не вычитаются');
 const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;
 need(Array.isArray(polys)&&polys.length>0&&polys.length<=100,'Пустой или слишком сложный полигон');
 let n=0;
 const rings=polys.map(poly=>{
  need(Array.isArray(poly)&&poly.length>0,'Нужен внешний контур');
  return poly.map(r=>{
   need(Array.isArray(r)&&r.length>=4&&r.length<=1601&&r.every(pair),'Нужны замкнутые двумерные кольца');
   need(r[0].every((v,i)=>v===r[r.length-1][i]),'Кольцо GeoJSON не замкнуто; исправьте исходный файл');
   n+=r.length-1;need(n<=2200,'Более 2200 вершин');return r.map(fn)
  })
 });
 return {type:g.type,coordinates:g.type==='Polygon'?rings[0]:rings}
}
function planarDistance(a,b,c){
 return local(c)?Math.hypot(a[0]-b[0],a[1]-b[1]):Math.hypot(...G.projection(b).in(a))
}
function controlCheck(controls,vertices,source,target,units,axis){
 need(Array.isArray(controls)&&controls.length===2&&controls.every(p=>pair(p.source)&&pair(p.target)),'Внесите две независимые пары исходных и контрольных координат');
 const list=controls.map(p=>{
   need(vertices.some(v=>v.every((x,i)=>Math.abs(x-p.source[i])<=1e-8)),'Исходная контрольная точка отсутствует среди вершин импортируемого контура');
   const out=transform(p.source,source,target,units,axis),d=planarDistance(out,p.target,target);
   if(target==='EPSG:4326')need(Math.abs(p.target[0])<=180&&Math.abs(p.target[1])<86,'Контрольная точка вне диапазона WGS84');
   need(d<=tol,'Контрольные координаты расходятся более чем на 0,5 м; импорт заблокирован');
   return {source:p.source.slice(),target:p.target.slice(),calculated:out,deltaM:d}
 });
 need(planarDistance(list[0].target,list[1].target,target)>=10,'Контрольные точки должны различаться минимум на 10 м');
 return list
}
function area(ps){
 const united=clip.union(...ps);
 return Math.max(0,united.reduce((a,p)=>a+p.reduce((b,r,i)=>b+(i?-1:1)*Math.abs(G.signed(r)),0),0))
}
function targetOf(p){
 if(p?.origin)return 'EPSG:4326';
 return crs(p?.geo60?.targetCrs)||crs(p?.cad48?.crs)||crs(p?.egrnCrs66);
}
function zone(f){return f?.properties?.role==='zone'||f?.properties?.kind!=null&&f?.properties?.role!=='parcel'}
function cad(f){const p=f.properties||{};return p.cad||p.cad_num||p.cadastral_number}
function hash(v){
 let h=0xcbf29ce484222325n;const s=JSON.stringify(v);for(let i=0;i<s.length;i++)h=BigInt.asUintN(64,(h^BigInt(s.charCodeAt(i)))*0x100000001b3n);return s.length+':'+h.toString(16)
}
const stamp=p=>hash([p.region,p.cad,p.origin,p.polys,(p.zones||[]).map(z=>z.polys)]);
// Keep the parcel protocol and sequential immutable snapshots of each imported batch.
function validateProtocol(o,first){
 need(o&&typeof o==='object'&&Object.keys(o).every(k=>['sourceCrs','targetCrs','units','axis','sourceDocument','targetDocument','file','controls','expectedArea','computedArea','sourcePlaneArea','featureCount','mode','stamp','firstZone',...(first?['overlays']:[])].includes(k)),'Некорректный протокол СК');
 need(crs(o.sourceCrs)===o.sourceCrs&&crs(o.targetCrs)===o.targetCrs&&axisOK(o.axis)&&['m','cm','mm','deg'].includes(o.units)&&realText(o.sourceDocument)&&realText(o.targetDocument)&&text(o.file).length<=500&&['parcel','zone'].includes(o.mode),'Некорректные реквизиты протокола СК');
 need(Array.isArray(o.controls)&&o.controls.length===2&&o.controls.every(c=>c&&pair(c.source)&&pair(c.target)&&pair(c.calculated)&&finite(c.deltaM)&&c.deltaM>=0&&c.deltaM<=tol),'Некорректные контрольные точки СК');
 need(text(o.sourceDocument)!==text(o.targetDocument),'Нужны независимые документы контроля');for(const c of o.controls){const actual=transform(c.source,o.sourceCrs,o.targetCrs,o.units,o.axis);need(planarDistance(actual,c.calculated,o.targetCrs)<1e-5&&Math.abs(planarDistance(actual,c.target,o.targetCrs)-c.deltaM)<1e-5,'Контрольные координаты протокола СК не сходятся')}need(planarDistance(o.controls[0].target,o.controls[1].target,o.targetCrs)>=10,'Контрольные пары протокола СК совпадают');
 need(finite(o.expectedArea)&&o.expectedArea>0&&finite(o.computedArea)&&o.computedArea>0&&areaOK(o.computedArea,o.expectedArea)&&(o.sourcePlaneArea==null||finite(o.sourcePlaneArea)&&o.sourcePlaneArea>0)&&Number.isSafeInteger(o.featureCount)&&o.featureCount>0&&o.featureCount<=81&&/^\d+:[0-9a-f]{1,16}$/.test(o.stamp),'Некорректные площади протокола СК');
 need(o.mode==='parcel'?first&&o.firstZone===undefined:o.firstZone===undefined&&first||Number.isInteger(o.firstZone)&&o.firstZone>=0&&o.firstZone<80,'Неверный индекс протокола СК');
}
function protocols(p){return [p.geo60,...(p.geo60.overlays||[])]}
function validateMapData(p){
 const first=p.geo60;
 if(first==null)return p;
 need(first.overlays===undefined||Array.isArray(first.overlays)&&first.overlays.length<=80,'Некорректный список наложений');
 let end;
 for(const [i,o] of protocols(p).entries()){
  validateProtocol(o,i===0);
  need(o.targetCrs===first.targetCrs&&(!i||o.mode==='zone'&&o.firstZone===end),'Нарушена последовательность протоколов СК');
  need(!local(o.targetCrs)||o.targetCrs.match(/\d{2}/)[0]===p.cad.slice(0,2),'Протокол МСК другого округа');
  need(!p.cad48&&!p.egrnCrs66||crs(p.cad48?.crs||p.egrnCrs66)===o.targetCrs,'Конфликт СК карты и протокола');
  need(!!p.origin===(o.targetCrs==='EPSG:4326'),'Целевая СК не соответствует типу координат карты');
  end=o.mode==='parcel'?o.featureCount-1:(o.firstZone??0)+o.featureCount;
  need(end<=80,'В протоколах более 80 зон');
 }
 return p
}
function checks(p){
 return protocols(p).map(o=>{
  const parcel=o.mode==='parcel',end=parcel?o.featureCount-1:o.firstZone+o.featureCount;
  const polys=parcel?p.polys:p.zones[o.firstZone]?.polys;
  const label=parcel?'Участок':o.firstZone==null?'Прежнее наложение без индекса':'Наложение с зоны №'+(o.firstZone+1);
  if(!polys||end>p.zones.length||stamp({...p,zones:p.zones.slice(0,end)})!==o.stamp)return {label,end,ok:false};
  const points=polys.flat(2),tr=G.projection(p.origin);
  const ok=Math.abs(area(polys)-o.computedArea)<=Math.max(1e-6,o.computedArea*1e-11)&&o.controls.every(c=>{
   const xy=tr.in(c.calculated);
   return points.some(v=>Math.hypot(v[0]-xy[0],v[1]-xy[1])<=.002)
  });
  return {label,end,ok}
 })
}
function status(p){
 if(!p?.geo60)return {code:'none',message:'Нет протокола СК 0.60'};
 try{
  validateMapData(p);
  const layers=checks(p),ok=layers.every(t=>t.ok)&&layers.at(-1).end===p.zones.length;
  return {code:ok?'checked':'stale',layers,message:ok?(p.geo60.mode==='parcel'?'Участок':'Только наложения, исходную карту сверять отдельно')+' · протоколов СК: '+layers.length+' · по две точки и площади контрольных контуров сверены по введённым основаниям':'Протокол СК исторический или неполный. Проверьте границы, наложения и контрольные документы повторно.'}
 }catch(e){return {code:'error',message:e.message}}
}
function preview(f,o={}){
 need(f?.type==='FeatureCollection'&&Array.isArray(f.features)&&f.features.length>0&&f.features.length<=81,'Загрузите GeoJSON FeatureCollection: один ЗУ и до 80 зон');
 need(f.features.every(t=>t?.type==='Feature'&&t.geometry),'В коллекции есть записи без геометрии');
 const base=f.features.filter(t=>!zone(t)),zs=f.features.filter(zone),overlay=!base.length;
 need(overlay||base.length===1,'Импортируйте один ЗУ на один файл для проверки площади и точек');
 const existing=o.existingMap||null, id=G.number(text(o.cad),o.region);
 if(overlay){need(existing&&existing.cad===id&&existing.region===o.region,'Сначала откройте карту того же участка');need(targetOf(existing),'Исходная СК текущей карты неизвестна. Загрузите проверенный основной контур отдельным файлом');need(!existing.geo60||status(existing).code==='checked','Сверка СК существующей карты устарела. Сохраните резервную копию и повторно импортируйте проверенный основной контур.')}
 else need(!cad(base[0])||cad(base[0])===id,'Кадастровый номер в файле не совпадает с выбранным участком');
 need(zs.every(z=>!z.properties?.target||z.properties.target===id),'Слой зоны относится к другому ЗУ');
 const source=crs(o.sourceCrs),target=crs(o.targetCrs);
 need(source&&target,'Укажите известную исходную и целевую СК. Неизвестная СК/зона не преобразуется');
 need(!local(source)||source.match(/\d{2}/)[0]===id.slice(0,2),'МСК относится к другому кадастровому округу');
 if(overlay)need(target===targetOf(existing),'Целевая СК отличается от системы координат текущей карты');
 const declared=declaration(f);need(!declared||declared===source,'СК в исходном файле не совпадает с указанной или не поддерживается');
 need(realText(o.sourceDocument)&&realText(o.targetDocument)&&text(o.sourceDocument)!==text(o.targetDocument),'Укажите независимые реквизиты исходного файла и документа контрольных координат');
 const fn=v=>transform(v,source,target,o.units,o.axis);
 // Full geometry checked before extracting control vertices.
 const transformed=f.features.map(t=>({...t,geometry:mappedGeom(t.geometry,fn)}));
 const first=overlay?zs[0]:base[0], j=f.features.indexOf(first);
 const controls=controlCheck(o.controlPairs,allpts(first.geometry),source,target,o.units,o.axis);
 const expectedArea=Number(o.expectedArea);need(finite(expectedArea)&&expectedArea>0,'Укажите документированную площадь основного контура или первой зоны');
 const geo=transformed[j].geometry;
 const orig=overlay?existing.origin:target==='EPSG:4326'?allpts(geo)[0]:null;
 const polys=G.geo(geo,orig);
 if(orig)need(transformed.every(t=>G.geo(t.geometry,orig).flat(2).every(a=>a.every(x=>Math.abs(x)<10000))),'Географические слои свыше 10 км от опорной точки. Используйте подтвержденную плоскую СК для точности.');
 // Check area from a temporary isolated geometry (not from clipped/intersected overlay).
 const computedArea=area(polys);
 need(areaOK(computedArea,expectedArea),'Площадь преобразованного контура расходится с документом более допустимого контроля (0,5% или 1 м²)');
 const sourcePlaneArea=source==='EPSG:4326'?null:area(G.geo(mappedGeom(first.geometry,v=>(source==='EPSG:3857'||utm(source))?v:transform(v,source,source,o.units,o.axis)),null));
 const roleProps=(raw,i)=>{
  const z=raw.properties||{};
  return zone(raw)?{role:'zone',target:id,kind:G.kinds[z.kind]?z.kind:'other',mode:'check',name:text(z.name||z.type_zone||z.kind).slice(0,1500)||'Зона '+(i+1)}:{role:'parcel',cad:id,source:('GeoJSON · '+text(o.file)+' · СК '+source+' → '+target+' · геометрия сверена по двум контрольным точкам, ограничения не подтверждены').slice(0,3000)}
 };
 let p;
 if(overlay){
  p=copy(existing);
  for(let i=0;i<transformed.length;i++){const z=roleProps(f.features[i],i),ps=G.geo(transformed[i].geometry,p.origin);
    need(!p.origin||ps.flat(2).every(a=>a.every(x=>Math.abs(x)<10000)),'Слои в радиусе свыше 10 км: нужны плоские координаты');
    p.zones.push({kind:z.kind,mode:'check',name:z.name,polys:ps})
  }
  // Existing extents, cadastral source and geometry stay unchanged. No old protocol may approve added layers.
  if(p.cad48){delete p.cad48.reviewProof;delete p.cad48.reviewedAt;delete p.cad48.protocol51}
 }else{
  const tf={type:'FeatureCollection',features:transformed.map((t,i)=>({type:'Feature',properties:roleProps(f.features[i],i),geometry:t.geometry}))};
  p=G.readFC(tf,o.region,id,local(target))[0];
  need(!existing||existing.cad!==id||existing.region!==o.region,'В проекте уже есть карта этого ЗУ. Не заменяйте доказанные координаты преобразованием; загрузите зоны отдельно.')
 }
 p.coverageIncomplete=true;
 const protocol={sourceCrs:source,targetCrs:target,units:o.units,axis:o.axis,sourceDocument:text(o.sourceDocument),targetDocument:text(o.targetDocument),file:text(o.file).slice(0,500),controls,expectedArea,computedArea,sourcePlaneArea,featureCount:f.features.length,mode:overlay?'zone':'parcel',stamp:stamp(p)};
 if(overlay)protocol.firstZone=existing.zones.length;
 if(overlay&&p.geo60)(p.geo60.overlays??=[]).push(protocol);
 else p.geo60=protocol;
 G.valid(p);validateMapData(p);need(status(p).code==='checked','Не удалось связать контрольные точки с геометрией');const geometry=G.geometry(p);
 return {map:p,protocol,geometry,overlay,areaDelta:computedArea-expectedArea}
}
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const fmt=x=>finite(x)?x.toLocaleString('ru-RU',{maximumFractionDigits:3}):'—';
const pointText=p=>p.map(x=>String(x)).join(' ');
const block='<details class="geo60" id="geo60Panel"><summary>Проверка систем координат и импорт GeoJSON</summary><p>Выберите GeoJSON в поле «Импорт данных» выше. Перед совмещением слоёв проверьте СК, единицы, две независимые точки и площадь. Неизвестную МСК программа не преобразует; выгрузите нужные контуры из ГИС в одной документированной СК. Открытая карта не заменяется; в неё можно добавить зоны.</p><div id="geo60Status" role="status"></div><div id="geo60Input" hidden><h3 id="geo60Name"></h3><div class="geo60grid"><label>Исходная СК<input id="geo60Source" placeholder="EPSG:4326 / EPSG:3857 / EPSG:32637 / МСК-69, зона 2"></label><label>Целевая СК<input id="geo60Target" placeholder="EPSG:4326 / та же МСК"></label><label>Единицы исходного файла<select id="geo60Units"><option value="">Не заданы</option><option value="deg">Градусы</option><option value="m">Метры</option><option value="cm">Сантиметры</option><option value="mm">Миллиметры</option></select></label><label>Порядок исходных координат<select id="geo60Axis"><option value="">Не подтверждён</option><option value="xy">X/Y · долгота/широта или восток/север</option><option value="yx">Y/X · север/восток (только МСК)</option></select></label><label>Документированная площадь, м²<input id="geo60Area" type="number" step="any" min="0"></label><label>Источник контура<input id="geo60Doc" maxlength="700" placeholder="Документ, номер, дата"></label><label class="geo60wide">Независимый документ с координатами и площадью<input id="geo60ControlDoc" maxlength="700" placeholder="Документ, номер, дата"></label><div class="geo60wide" id="geo60Vertices"></div><label>Точка 1 — исходная пара<input id="geo60S1" placeholder="X Y"></label><label>Точка 1 — контрольная пара<input id="geo60T1" placeholder="в целевой СК"></label><label>Точка 2 — исходная пара<input id="geo60S2" placeholder="X Y"></label><label>Точка 2 — контрольная пара<input id="geo60T2" placeholder="в целевой СК"></label></div><p>Контрольный документ должен быть независимым от преобразуемого файла. Целевая пара: долгота / широта в градусах для WGS84 либо восток / север в метрах для МСК. Допуски — внутренний фильтр ошибок, не кадастровая точность.</p><div class="geo60buttons"><button type="button" class="primary" id="geo60Preview">Сверить координаты и площадь</button><button type="button" id="geo60Close">Закрыть</button></div><div id="geo60Result"></div></div></details>';
function attach({stateRef,region,query,getMap,apply,change}){
 const el=id=>document.getElementById('geo60'+id),panel=el('Panel'),host=el('Input');
 if(!panel||!host)return {load(){throw Error('Панель проверки СК недоступна')}};
 let obj=null,file='',sourceRegion='',sourceCad='',baseMap=null;
 const valid=()=>typeof state==='undefined'||state===stateRef;
 const message=(t,bad=false)=>{el('Status').textContent=t;el('Status').className=bad?'mwarn':''};
 const invalidate=()=>{el('Result').textContent=''};
 const close=()=>{obj=null;host.hidden=true;invalidate();message('')};
 const vals=()=>Object.fromEntries(['Source','Target','Units','Axis','Area','Doc','ControlDoc','S1','T1','S2','T2'].map(k=>[k,el(k).value]));
 const binding=()=>JSON.stringify([region(),query(),getMap()?.cad,getMap()?stamp(getMap()):'',vals()]);
 function load(f,name){
  close();need(valid(),'Проект изменился. Откройте файл заново.');
  need(f?.type==='FeatureCollection'&&Array.isArray(f.features)&&f.features.length>0,'Нужен заполненный GeoJSON');
  obj=f;file=name;sourceRegion=region();sourceCad=query();baseMap=getMap();
  const first=f.features.find(t=>!zone(t))||f.features[0],overlay=f.features.every(zone);
  need(overlay||f.features.filter(t=>!zone(t)).length===1,'Импортируйте один участок на один файл.');
  if(overlay)need(baseMap&&stateRef.maps30?.includes(baseMap)&&!/^Учебный контур/.test(baseMap.source||''),'Для наложения зон откройте сохранённую рабочую карту ЗУ (не учебный предпросмотр)');
  need(first.geometry&&['Polygon','MultiPolygon'].includes(first.geometry.type),'Нужны Polygon/MultiPolygon');
  const id=text(sourceCad)||cad(first)||baseMap?.cad;
  need(id,'Сначала укажите номер ЗУ в поле поиска карты.');
  panel.open=true;host.hidden=false;el('Name').textContent=(overlay?'Зоны · ':'Земельный участок · ')+id+' · '+file;
  const d=declaration(f);
  el('Source').value=d==='unsupported'?'':d;el('Target').value=overlay?targetOf(baseMap):d==='EPSG:3857'||d==='EPSG:4326'||utm(d)?'EPSG:4326':d==='unsupported'?'':d;
  for(const k of ['Units','Axis','Area','Doc','ControlDoc','S1','T1','S2','T2'])el(k).value='';
  const pts=allpts(first.geometry).slice(0,4);
  el('Vertices').textContent='Первые вершины первого контура из файла: '+pts.map(pointText).join(' · ');
  message(d==='unsupported'?'СК в файле не распознана. Не переопределяйте её на глаз. Преобразуйте файл в ГИС.':'Файл принят для проверки. Карта ещё не изменена.',d==='unsupported')
 }
 for(const k of ['Source','Target','Units','Axis','Area','Doc','ControlDoc','S1','T1','S2','T2'])el(k).oninput=invalidate;
 el('Close').onclick=close;
 el('Preview').onclick=()=>{
  invalidate();try{
   need(valid()&&obj&&region()===sourceRegion&&query()===sourceCad&&getMap()===baseMap,'Проект или выбранная карта изменились; загрузите файл заново');
   const v=vals(),pn=x=>x.trim().split(/[\s;]+/).map(y=>Number(y.replace(',','.'))),first=obj.features.find(t=>!zone(t))||obj.features[0],id=text(query())||cad(first)||baseMap?.cad;
   const ans=preview(obj,{cad:id,region:region(),sourceCrs:v.Source,targetCrs:v.Target,units:v.Units,axis:v.Axis,expectedArea:v.Area,sourceDocument:v.Doc,targetDocument:v.ControlDoc,controlPairs:[{source:pn(v.S1),target:pn(v.T1)},{source:pn(v.S2),target:pn(v.T2)}],existingMap:obj.features.every(zone)?baseMap:stateRef.maps30?.find(p=>p.cad===id&&p.region===region())||baseMap,file});
   const sig=binding(),p=ans.protocol;
   el('Result').innerHTML='<div class="geo60result"><b>Контроль координат и площади пройден по введённым данным</b><p>Исходная СК: '+esc(p.sourceCrs)+' · Целевая СК: '+esc(p.targetCrs)+'</p><p>Расхождение контрольных точек: '+p.controls.map(c=>fmt(c.deltaM)+' м').join(' / ')+'</p><p>Исходная плоская площадь: '+fmt(p.sourcePlaneArea)+' м² '+(p.sourceCrs==='EPSG:3857'?'(проекционная, не физическая площадь)':'')+' · после преобразования: '+fmt(p.computedArea)+' м² · по документу: '+fmt(p.expectedArea)+' м² · Δ '+fmt(ans.areaDelta)+' м².</p><p>Участок по новой карте: '+fmt(ans.geometry.land)+' м². Режимы новых ЗОУИТ не подтверждены и полнота слоёв не установлена.</p><button id="geo60Apply" type="button" class="primary">'+(ans.overlay?'Добавить зоны к карте':'Сохранить карту')+'</button></div>';
   el('Apply').onclick=()=>{try{need(valid()&&sig===binding(),'Данные изменились. Повторите сверку.');if(!confirm(ans.overlay?'Добавить зоны, не меняя координаты участка? Состав слоёв потребуется сверить заново.':'Сохранить карту? Нормативы и ТЭП не изменяются.'))return;if(ans.overlay){change(ans.map)}else if(apply(ans.map)!==true)return;close();message('Сохранено. Сверьте комплектность слоёв и ограничения.')}catch(e){message(e.message,true)}};
   message('Сверка выполнена. Для записи нажмите кнопку сохранения.')
  }catch(e){message(e.message,true)}
 };
 return {load,invalidate,close}
}
function sheets(p){if(!p?.geo60)return {};const st=status(p);if(st.code==='error')return {'СК · протокол 0.60':[['Ошибка',st.message]]};return {'СК · протокол 0.60':[['Показатель','Значение'],['Кадастровый номер',p.cad],['Статус',st.message],...protocols(p).flatMap((o,i)=>[['Объект контроля',st.layers[i].label],['Статус протокола',st.layers[i].ok?'Сверен по вводу':'Исторический'],['Файл',o.file],['Число объектов в файле',o.featureCount],['Исходная СК',o.sourceCrs],['Целевая СК',o.targetCrs],['Единицы',o.units],['Оси',o.axis],['Источник',o.sourceDocument],['Документ контроля',o.targetDocument],['Площадь по источнику, м²',o.expectedArea],['Плоская площадь исходная, м² (EPSG:3857 — не физическая)',o.sourcePlaneArea],['Площадь после перевода, м²',o.computedArea],...o.controls.map((c,i)=>['Точка '+(i+1),c.source.join(' / ')+' → '+c.calculated.join(' / ')+'; документ '+c.target.join(' / ')+'; Δ '+c.deltaM+' м'])]),['Ограничения','Пользовательская сверка по двум точкам. Не геодезическое заключение; нормы, режимы зон и комплектность проверяются отдельно.']]}}
const api={crs,declaration,transform,controlCheck,preview,validateMapData,status,stamp,block,attach,sheets};if(node)module.exports=api;else root.Geo60=api
})(typeof window==='undefined'?globalThis:window);
