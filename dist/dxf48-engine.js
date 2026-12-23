(function(root){
'use strict';
const node=typeof module==='object',G=node?require('./map-engine'):root.Map30,clip=node?require('./vendor/clip'):root.polygonClipping;
const need=(v,m)=>{if(!v)throw Error(m)};
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const num=(v)=>{need(typeof v==='string'&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(v),'Некорректное число DXF');const x=Number(v);need(Number.isFinite(x),'Некорректное число DXF');return x};
const f=(p,c,d='')=>p.find(x=>x[0]===c)?.[1]??d;
const n=(p,c,d='0')=>num(f(p,c,d));
const allowedUnits={4:0.001,5:0.01,6:1};
const roles={ignore:'Не использовать',boundary:'Граница ЗУ',boundaryHole:'Отверстие ЗУ',zone:'Ограничение (проверить)',zoneHole:'Отверстие зоны',red:'Красная линия / зона',building:'Пятно зданий',buildingHole:'Отверстие пятна',reference:'Справочные линии'};
function decode(bytes){const a=new Uint8Array(bytes);need(a.length>0&&a.length<=5*1024*1024,'DXF не более 5 МиБ. Сохраните отдельный файл контуров.');let probe=new TextDecoder('windows-1251').decode(a.slice(0,20000));need(!probe.startsWith('AutoCAD Binary DXF'),'Бинарный DXF не поддерживается. Сохраните ASCII DXF.');
 try{return new TextDecoder('utf-8',{fatal:true}).decode(a)}catch{need(/ANSI_1251|CP1251/i.test(probe),'Кодировка DXF не распознана; сохраните текстовый DXF 2007+ в UTF-8.');return new TextDecoder('windows-1251',{fatal:true}).decode(a)}
}
function parse(text){
 need(typeof text==='string'&&text.length<=5*1024*1024&&!text.startsWith('AutoCAD Binary DXF')&&!text.includes('\0'),'Поддерживается текстовый DXF до 5 МиБ');
 const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/);while(lines.length&&lines.at(-1)==='')lines.pop();need(lines.length%2===0&&lines.length<=600000,'Неверная структура DXF');
 const p=[];for(let i=0;i<lines.length;i+=2){const c=lines[i].trim();need(/^[-+]?\d+$/.test(c),'Неверный групповой код DXF, строка '+(i+1));const k=+c;need(k>=-5&&k<=1071,'Групповой код вне диапазона');p.push([k,lines[i+1].trim()])}
 let unit=null,version='',ent=null,meta='',localCrs='',eof=false;
 for(let i=0;i<p.length;i++){
  const [k,v]=p[i];if(k===999&&v.startsWith('NG_TEP_CAD=')){const id=v.slice(11);need(!meta||meta===id,'В DXF противоречивые номера ЗУ');meta=id}
  if(k===999&&v.startsWith('NG_TEP_CRS=')){const name=decodeURIComponent(v.slice(11));need(!localCrs||localCrs===name,'В DXF разные СК');localCrs=name}
  if(k===0&&v==='EOF'){eof=true;break}
  if(k!==0||v!=='SECTION')continue;
  need(p[i+1]?.[0]===2,'Отсутствует название раздела DXF');
  const sec=p[++i][1],start=i+1;while(++i<p.length&&!(p[i][0]===0&&p[i][1]==='ENDSEC')){}need(i<p.length,'Незакрытый раздел DXF');
  const a=p.slice(start,i);
  if(sec==='HEADER'){for(let j=0;j<a.length-1;j++)if(a[j][0]===9){if(a[j][1]==='$INSUNITS'){need(a[j+1][0]===70,'Некорректные единицы DXF');unit=num(a[j+1][1])}if(a[j][1]==='$ACADVER')version=a[j+1][1]}}
  if(sec==='ENTITIES'){need(ent===null,'Повтор раздела ENTITIES');ent=a}
 }
 need(eof&&ent!==null,'DXF не содержит завершённый раздел ENTITIES');
 const raw=[];for(let i=0;i<ent.length;){if(ent[i][0]!==0){i++;continue}const type=ent[i++][1],a=[];while(i<ent.length&&ent[i][0]!==0)a.push(ent[i++]);raw.push({type,a});need(raw.length<=30000,'Слишком много объектов DXF. Выберите отдельные слои.')}
 const layers=new Map;let paper=0,total=0;
 function add(layer,record){need(typeof layer==='string'&&layer.length<=255&&layer,'Недопустимый слой');let l=layers.get(layer);if(!l){l={name:layer,items:[],skipped:{},count:0};layers.set(layer,l)}l.count++;if(record.error)l.skipped[record.error]=(l.skipped[record.error]||0)+1;else{total+=record.points.length;need(total<=100000,'Слишком много координат DXF. Выберите отдельные слои.');l.items.push(record)}}
 const planar=a=>{need(n(a,210)===0&&n(a,220)===0&&n(a,230,'1')===1,'Нестандартная OCS / 3D');need(n(a,38)===0&&n(a,39)===0,'Ненулевые высота / толщина');need(a.filter(x=>[40,41,42,43].includes(x[0])).every(x=>num(x[1])===0),'Дуги или ненулевая ширина')};
 const polygon=(points,closed)=>{need(points.length>=(closed?3:2),'Мало точек');if(closed&&same(points[0],points.at(-1)))points.pop();need(points.length>=(closed?3:2)&&points.every((v,i)=>!i||!same(v,points[i-1])),'Повтор/недостаток точек');return {points,closed}}
 for(let i=0;i<raw.length;i++){
  const {type,a}=raw[i];if(type==='SEQEND'||type==='VERTEX'){add(f(a,8,'0'),{error:type+' вне POLYLINE'});continue}
  const layer=f(a,8,'0'),isPaper=f(a,67,'0')==='1'||f(a,410,'Model').toLowerCase()!=='model';let vertices=null,closed=false;
  if(type==='INSERT'&&f(a,66,'0')==='1'){while(raw[i+1]?.type==='ATTRIB')i++;if(raw[i+1]?.type==='SEQEND')i++;}
  if(type==='POLYLINE'){vertices=[];while(raw[i+1]?.type==='VERTEX')vertices.push(raw[++i].a);need(raw[i+1]?.type==='SEQEND','Незавершённая POLYLINE');i++}
  if(isPaper){paper++;continue}
  try{
   if(type==='LWPOLYLINE'){
    planar(a);const flags=n(a,70);need(Number.isInteger(flags)&&(flags&~129)===0,'Неподдерживаемые флаги полилинии');closed=!!(flags&1);let pts=[],last=null;
    for(const [k,v] of a){if(k===10){need(last===null,'Нет Y вершины');last=num(v)}else if(k===20){need(last!==null,'Нет X вершины');pts.push([last,num(v)]);last=null}}
    need(last===null&&n(a,90)===pts.length,'Не совпадает число вершин');
    add(layer,polygon(pts,closed))
   }else if(type==='POLYLINE'){
    planar(a);need(n(a,30)===0,'Ненулевая высота полилинии');const flags=n(a,70);need(Number.isInteger(flags)&&(flags&~129)===0,'3D/сглаженная полилиния');closed=!!(flags&1);
    const pts=vertices.map(v=>{need(n(v,70)===0&&n(v,30)===0&&v.filter(q=>[40,41,42].includes(q[0])).every(x=>num(x[1])===0),'Дуги, ширина или 3D-вершины');return [num(f(v,10)),num(f(v,20))]});add(layer,polygon(pts,closed))
   }else if(type==='LINE'){
    need(n(a,30)===0&&n(a,31)===0&&n(a,39)===0,'3D линия');add(layer,polygon([[num(f(a,10)),num(f(a,20))],[num(f(a,11)),num(f(a,21))]],false))
   }else add(layer,{error:type})
  }catch(err){add(layer,{error:err.message})}
 }
 need(layers.size&&layers.size<=250,'Нет модельных слоёв или их больше 250');
 return {layers:[...layers.values()],unit,version,meta,localCrs,paper}
}
function suggested(name){const n=name.toUpperCase();if(n==='ZU'||n==='NG_ZU')return 'boundary';if(n==='ZU_HOLE'||n==='NG_ZU_HOLE')return 'boundaryHole';if(/^(?:DESIGN|NG_BUILDING)(?:_\d+)?$/.test(n))return 'building';if(/^(?:DESIGN|NG_BUILDING)(?:_\d+)?_HOLE$/.test(n))return 'buildingHole';if(/^(?:NG_)?Z\d+_(?:CHECK|BAN|FOOT|ALLOW)_HOLE$/.test(n)||/^(CHECK|BAN|FOOT|ALLOW)_HOLE$/.test(n))return 'zoneHole';if(/^(?:NG_)?Z\d+_(?:CHECK|BAN|FOOT|ALLOW)$/.test(n)||/^(CHECK|BAN|FOOT|ALLOW)$/.test(n))return 'zone';if(/^REF(?:_.*)?$/.test(n))return 'reference';if(/^RED(?:_REFERENCE.*)?$/.test(n))return 'red';return 'ignore'}
// An EPSG token alone gives no authority for a local cadastral drawing.
const metric51=crs=>typeof crs==='string'&&crs.length<=160&&/^(?:МСК[ -]?\d{2}(?:[, ]+зона\s*[1-9]\d?)?|СК округа[, ]+зона\s*[1-9]\d?|Учебная местная СК)$/iu.test(crs.trim());
const verifiedCrs52=(crs,cad)=>metric51(crs)&&!/^Учебная/i.test(crs)&&/зона\s*\d+/i.test(crs)&&(!/^МСК/i.test(crs)||crs.match(/\d{2}/)[0]===cad.slice(0,2));
function build(parsed,{cad,region,unit,crs,confirmed,assignment,file='DXF',expectedArea=null}){
 G.number(cad,region);need(!parsed.meta||parsed.meta===cad,'Номер ЗУ в экспортированном DXF отличается от текущего');
 need(confirmed&&typeof crs==='string'&&crs.trim().length>=3&&crs.length<=160,'Укажите проверенную СК и подтвердите единицы и оси.');
 need(metric51(crs),'Требуется известная плоская метрическая СК с зоной. Укажите МСК-69, зона 2 либо СК округа, зона 2 по документу. Коды EPSG без преобразования не принимаются.');
 need(!/^МСК/i.test(crs.trim())||crs.match(/\d{2}/)[0]===cad.slice(0,2),'СК относится к другому кадастровому округу. Проверьте код МСК и номер зоны.');
 if(parsed.localCrs&&parsed.localCrs!=='METRIC_X_EAST_Y_NORTH')need(parsed.localCrs.trim().toUpperCase()===crs.trim().toUpperCase(),'СК отличается от указанной при экспорте. Проверьте исходные координаты.');
 need(Object.hasOwn(allowedUnits,unit),'Поддерживаются метры, миллиметры, сантиметры.');
 need(!parsed.unit||parsed.unit===unit,'Единицы расходятся с $INSUNITS. Проверьте исходный файл; импорт запрещён.');
 need(assignment instanceof Map,'Назначьте роли слоям');const scale=allowedUnits[unit];let boundary=[],holes=[],buildings=[],buildingHoles=[],lineRef=[],zones=[],zoneHoles=[],ignored=[],seen=0;
 const nameOf=l=>l.name;
 const rings=(records,role)=>records.map(r=>{need(r.closed,'Разомкнутый контур на слое «'+role+'». Замкните в AutoCAD / PEDIT.');return points(r)});
 function points(r){seen+=r.points.length;need(seen<=2200,'Более 2200 вершин после выбора слоёв');return r.points.map(q=>q.map(v=>v*scale))}
 for(const l of parsed.layers){
  const role=assignment.get(l.name)||'ignore';need(Object.hasOwn(roles,role),'Недопустимая роль слоя');
  if(role==='ignore'){ignored.push([l.name,l.count]);continue}
  need(Object.keys(l.skipped).length===0,'Неподдерживаемые объекты в выбранном слое «'+l.name+'»: '+Object.keys(l.skipped).join(', ')+'. Сохраните только нужные 2D контуры.');
  if(role==='boundary')boundary.push(...rings(l.items,l.name).map(r=>[r]));
  if(role==='boundaryHole')holes.push(...rings(l.items,l.name));
  if(role==='building')buildings.push(...rings(l.items,l.name).map(r=>[r]));
  if(role==='buildingHole')buildingHoles.push(...rings(l.items,l.name));
  if(role==='zone'||role==='red'){
    let polys=[];for(const r of l.items){if(r.closed)polys.push([points(r)]);else{need(role==='red','Разомкнутая зона: '+l.name);lineRef.push({layer:l.name,kind:'red',points:points(r)})}}
    if(polys.length)zones.push({layer:l.name,kind:role==='red'?'red':'zouit',mode:'check',name:'DXF · '+l.name+' · режим проверить',polys});
  }
  if(role==='reference')for(const r of l.items){const p=points(r);lineRef.push({layer:l.name,kind:'ref',points:r.closed?[...p,p[0]]:p})}
  if(role==='zoneHole')zoneHoles.push({layer:l.name,rings:rings(l.items,l.name)});
 }
 need(boundary.length,'Назначьте хотя бы один замкнутый контур границы ЗУ.');
 function inside(point,ring){let a=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [x,y]=ring[i],[u,v]=ring[j];if((y>point[1])!==(v>point[1])&&point[0]<(u-x)*(point[1]-y)/(v-y)+x)a=!a}return a}
 function attach(polys,hs){for(const h of hs){const matches=polys.filter(p=>inside(h[0],p[0]));need(matches.length===1,'Отверстие должно входить ровно в один внешний контур.');matches[0].push(h)}}
 attach(boundary,holes);attach(buildings,buildingHoles);
 for(const h of zoneHoles){const base=h.layer.replace(/_HOLE$/i,'');const zs=zones.filter(z=>z.layer.toLowerCase()===base.toLowerCase());need(base!==h.layer&&zs.length===1,'Слой отверстия зоны должен иметь имя исходного слоя + _HOLE');attach(zs[0].polys,h.rings)}
 const p={cad,region,origin:null,polys:boundary,zones:zones.map(({layer,...z})=>z),source:('DXF · '+file+' · СК по указанию пользователя: '+crs.trim()+' · '+(unit===6?'м':unit===4?'мм':'см')+' · X восток, Y север · слои и режимы не подтверждены').slice(0,3000),coverageIncomplete:true,opt:{...G.defaults},...(buildings.length?{designPolys:buildings}:{}),cad48:{crs:crs.trim(),units:unit,file:String(file).slice(0,500),lines:lineRef,ignored:ignored.slice(0,250),paper:parsed.paper}};
 G.valid(p);const g=G.analyze(p);
 const sumArea=boundary.reduce((s,q)=>s+q.reduce((z,r,i)=>z+(i?-1:1)*Math.abs(G.signed(r)),0),0);
 need(Math.abs(sumArea-g.land)<=Math.max(1e-5,g.land*1e-8),'Внешние контуры ЗУ пересекаются; исправьте топологию.');
 const delta=Number.isFinite(expectedArea)&&expectedArea>0?g.land-expectedArea:null;
 const conflict=delta!==null&&Math.abs(delta)>Math.max(1,expectedArea*.005);
 return {map:p,geometry:g,delta,conflict,ignored,used:seen};
}
function exportCrs(map){
 const geo=node?require('./geo60'):root.Geo60;
 if(map.geo60)need(geo.status(map).code==='checked','Сверка СК устарела или содержит ошибки. Перепроверьте контуры до экспорта.');
 const labels=[map.geo60?.targetCrs,map.cad48?.crs,map.egrnCrs66].filter(x=>x!=null);
 for(const label of labels){
  need(metric51(label),'Непроверенная СК. Уточните плоскую систему координат до экспорта.');
  need(!/^МСК/i.test(label.trim())||label.match(/\d{2}/)[0]===map.cad.slice(0,2),'СК другого кадастрового округа.');
 }
 const unique=new Set(labels.map(x=>geo?.crs(x)||x.trim()));
 need(unique.size<=1,'Конфликт СК карты и протокола. Экспорт отменён.');
 return [...unique][0]||''
}
function write(map){
 G.valid(map);need(map.origin===null,'WGS84 / локальная проекция: сначала преобразуйте в подтверждённую плоскую СК в ГИС.');
 const rows=[],layers=new Map,entities=[],put=(...a)=>rows.push(...a.map(String)),layer=(k,c)=>{layers.set(k,c);return k};
 const add=(polys,k,c)=>{for(const q of polys)for(let i=0;i<q.length;i++)entities.push({layer:layer(k+(i?'_HOLE':''),c),points:q[i],closed:true})};
 add(map.polys,'ZU',7);
 map.zones.forEach((z,i)=>add(z.polys,'Z'+String(i+1).padStart(3,'0')+'_'+z.mode.toUpperCase(),z.mode==='check'?6:z.mode==='ban'?1:z.mode==='foot'?30:3));
 if(map.designPolys)add(map.designPolys,'NG_BUILDING',5);else if(map.design)add([[map.design]],'DESIGN',5);
 for(const [i,l] of (map.cad48?.lines||[]).entries())entities.push({layer:layer((l.kind==='red'?'RED_REFERENCE_':'REF_')+String(i+1).padStart(3,'0'),l.kind==='red'?1:8),points:l.points,closed:false});
 need(entities.length>0,'Нет контуров');let handle=64;const h=()=> (handle++).toString(16).toUpperCase();
 // Standard AC1015 entities with handles, layer table and modelspace owner. All XY are already metres.
 const cad=map.cad;put(999,'NG_TEP_CAD='+cad,999,'NG_TEP_CRS='+encodeURIComponent(exportCrs(map)||'METRIC_X_EAST_Y_NORTH'),0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1015',9,'$INSUNITS',70,6,9,'$MEASUREMENT',70,1,9,'$HANDSEED',5,'FFFF',0,'ENDSEC');
 put(0,'SECTION',2,'TABLES',0,'TABLE',2,'LTYPE',5,'2',100,'AcDbSymbolTable',70,1,0,'LTYPE',5,'3',330,'2',100,'AcDbSymbolTableRecord',100,'AcDbLinetypeTableRecord',2,'CONTINUOUS',70,0,3,'Solid line',72,65,73,0,40,0,0,'ENDTAB');
 put(0,'TABLE',2,'LAYER',5,'4',100,'AcDbSymbolTable',70,layers.size+1);
 for(const [k,c] of [['0',7],...layers])put(0,'LAYER',5,h(),330,'4',100,'AcDbSymbolTableRecord',100,'AcDbLayerTableRecord',2,k,70,0,62,c,6,'CONTINUOUS');
 put(0,'ENDTAB',0,'TABLE',2,'BLOCK_RECORD',5,'5',100,'AcDbSymbolTable',70,2,0,'BLOCK_RECORD',5,'6',330,'5',100,'AcDbSymbolTableRecord',100,'AcDbBlockTableRecord',2,'*Model_Space',0,'BLOCK_RECORD',5,'7',330,'5',100,'AcDbSymbolTableRecord',100,'AcDbBlockTableRecord',2,'*Paper_Space',0,'ENDTAB',0,'ENDSEC');
 put(0,'SECTION',2,'BLOCKS');
 for(const [name,owner] of [['*Model_Space','6'],['*Paper_Space','7']])put(0,'BLOCK',5,h(),330,owner,100,'AcDbEntity',8,'0',100,'AcDbBlockBegin',2,name,70,0,10,0,20,0,30,0,3,name,1,'',0,'ENDBLK',5,h(),330,owner,100,'AcDbEntity',8,'0',100,'AcDbBlockEnd');
 put(0,'ENDSEC',0,'SECTION',2,'ENTITIES');
 for(const e of entities){put(0,'LWPOLYLINE',5,h(),330,'6',100,'AcDbEntity',8,e.layer,100,'AcDbPolyline',90,e.points.length,70,e.closed?1:0);for(const [x,y] of e.points)put(10,x,20,y)}
 put(0,'ENDSEC',0,'EOF');return rows.join('\r\n')+'\r\n'
}
function report(p,g=G.analyze(p)){return ['ТЭП · обмен DXF · предварительные сведения',p.cad,'Источник: '+p.source,'Файл в метрах 1:1; X — восток, Y — север. СК: '+(exportCrs(p)||'не указана; требуется сверка'),'Площадь ЗУ: '+g.land.toFixed(2)+' м²','Условно доступно: '+g.free.toFixed(2)+' м²','Объединение запретов/отступов: '+g.all.toFixed(2)+' м²','Непроверенные пересечения: '+g.unknown.toFixed(2)+' м²','Пятно зданий: '+(g.design==null?'нет данных':g.design.toFixed(2)+' м²'),'Справочные линии: '+(p.cad48?.lines?.length||0)+' (площадь не вычитается)','Пропущенные слои · '+((p.cad48?.ignored||[]).map(([k,v])=>k+' ('+v+')').join(', ')||'нет')+' · объектов на листах '+(p.cad48?.paper??0),'Режимы и комплектность ограничений необходимо подтвердить. Это не лист ПД/РД.',...p.zones.map((z,i)=>z.name+' · '+z.mode+' · пересечение '+g.areas[i].toFixed(2)+' м²')].join('\r\n')}
function verifyProtocol(p,proof,t) {
 need(verifiedCrs52(p.cad48?.crs,p.cad),'Уточните регион и номер зоны плоской СК по каталогу координат. Без них сверка недоступна.');
 const field=x=>typeof x==='string'&&x.trim().length<=300&&/[А-ЯЁA-Z]{2}/i.test(x);
 need(field(proof)&&proof.trim().length>=12&&/\d/.test(proof)&&field(t?.expert)&&field(t?.sheet)&&/\d/.test(t.sheet),'Нужны документ с номером, лист, режимы и специалист.');
 need(/^\d{4}-\d{2}-\d{2}$/.test(t.date)&&Number.isFinite(Date.parse(t.date))&&new Date(t.date).toISOString().slice(0,10)===t.date&&t.date<=((now)=>new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())).toISOString().slice(0,10))(new Date()),'Проверьте дату сверки.');
 const ref=p.polys[0][0].slice(0,2).flat();
 need(Array.isArray(t.xy)&&t.xy.length===4&&ref.every((v,i)=>Number.isFinite(t.xy[i])&&Math.abs(v-t.xy[i])<=.0050001),'Первые две вершины не совпадают с опорными точками. Сверьте СК, масштаб и порядок X/Y.');
 need(Array.isArray(t.skip)&&t.skip.length===p.cad48.ignored.length&&t.skip.every(x=>field(x)&&x.trim().length>=8),'Обоснуйте исключение каждого пропущенного слоя.');
 need(!p.cad48.paper||field(t.paper)&&t.paper.trim().length>=8,'Поясните исключение объектов пространства листа.');
 need(t.crs===p.cad48.crs&&t.cad===p.cad&&t.rules===JSON.stringify(p.zones.map(z=>z.mode)),'Изменены СК, участок или режим. Сверьте повторно.');
 return true
}
function checked51(p){try{return verifyProtocol(p,p.cad48.reviewProof,p.cad48.protocol51)}catch{return false}}
function confirmCoverage(p,proof,explicit,land,info={}){
 need(p?.cad48&&p.coverageIncomplete===true,'Подтверждение полноты доступно для импортированной карты DXF.');
 need(explicit===true&&typeof proof==='string'&&proof.trim().length>=12&&proof.trim().length<=700,'Нужна явная сверка полного набора слоёв и реквизиты основания.');
 const g=G.geometry(p);need(Number.isFinite(land)&&land>0&&Math.abs(land-g.land)<=Math.max(1,land*.005),'Площади DXF и расчётного контура не совпадают.');
 need(p.zones.every(z=>z.mode!=='check')&&g.unknown<1e-6,'Сначала определите режимы всех загруженных зон.');
 const protocol51={expert:info.expert,date:info.date,sheet:info.sheet,skip:info.skip,paper:info.paper??null,xy:info.xy,cad:p.cad,crs:p.cad48.crs,rules:JSON.stringify(p.zones.map(z=>z.mode))};
 verifyProtocol(p,proof,protocol51);
 const next={...p,coverageIncomplete:false,cad48:{...p.cad48,protocol51,reviewProof:proof.trim(),reviewedAt:new Date().toISOString()}};
 G.valid(next);return next;
}
const api={exportCrs,verifiedCrs52,checked51,metric51,parse,decode,build,suggested,roles,write,report,allowedUnits,confirmCoverage};if(node)module.exports=api;else root.Dxf48=api;
})(globalThis);
