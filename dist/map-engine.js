(function(root){
'use strict';
const potential=typeof module==='object'?require('./potential-engine.js'):root.Potential24;
const ids={tver:'69',batino:'69',nn:'52',samara:'63',saratov:'64',vladimir:'33',cherepovets:'35',yaroslavl:'76'};
const kinds={szz:'СЗЗ',okn:'ОКН',zouit:'ЗОУИТ',red:'Красная линия',water:'Водоохранная',pzz:'ПЗЗ',other:'Прочее'};
const modes={check:'Проверить',ban:'Исключить из баланса',foot:'Запрет зданий',allow:'Без вычета'};
const defaults={kz:28,floors:10,limit:10,eff:74,avg:48,price:null,cost:null,extra:0,setback:0,stop:false};
const eps=1e-8,need=(x,m)=>{if(!x)throw Error(m)},cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1],cycle=r=>r.map((p,i)=>[p,r[(i+1)%r.length]]);
const clip48=typeof module==="object"?require("./vendor/clip"):root.polygonClipping;
const designs48=p=>p.designPolys||(p.design?[[p.design]]:[]);
const signed=r=>cycle(r).reduce((s,[a,b])=>s+cross(r[0],a,b),0)/2;
function inside([x,y],r){let k=false;for(const [[a,b],[c,d]] of cycle(r))if((b>y)!=(d>y)&&x<(c-a)*(y-b)/(d-b)+a)k=!k;return k}
function touches(a,b,c,d){
 for(let i=0;i<2;i++)if(Math.max(a[i],b[i])<Math.min(c[i],d[i])-eps||Math.max(c[i],d[i])<Math.min(a[i],b[i])-eps)return false;
 return cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0
}
function validatePoly(poly){
 need(Array.isArray(poly)&&poly.length>0&&poly.length<=80,'Нужен полигон с внешним кольцом');
 let seg=[];
 for(const [j,r] of poly.entries()){
 need(Array.isArray(r)&&r.length>=3&&r.length<=1600&&r.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<1e8)),'Проверьте координаты и число вершин');
 need(Math.abs(signed(r))>1e-5,'Нулевая площадь или самопересечение');
 const pairs=cycle(r);for(let i=0;i<r.length;i++){
 const [a,b]=pairs[i],c=r[(i+2)%r.length];need(!same(a,b),'Повтор соседних точек');
 need(Math.abs(cross(a,b,c))>eps||(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])>=0,'Обратное ребро границы');
 for(let l=i+2;l<r.length;l++)if(i||l!==r.length-1)need(!touches(a,b,...pairs[l]),'Контур пересекает сам себя');
 for(const edge of seg)need(!touches(a,b,...edge),'Кольца полигона пересекаются');
 }
 if(j){need(inside(r[0],poly[0]),'Отверстие вне границы');for(let l=1;l<j;l++)need(!inside(r[0],poly[l])&&!inside(poly[l][0],r),'Вложенные отверстия')}
 seg.push(...pairs)
 }
}
function number(id,region){need(Object.hasOwn(ids,region)&&typeof id==='string'&&/^\d{2}:\d{2}:\d{6,7}:\d{1,12}$/.test(id)&&id.slice(0,2)===ids[region],'Проверьте кадастровый номер и регион');return id}
// XML sk_id is descriptive. Never infer a missing zone from the project location.
function egrnSystem(raw,cad){
 need(typeof raw==='string'&&raw.length<=160,'Нужна читаемая СК по выписке.');
 const t=raw.trim().replace(/\s+/g,' '),m=t.match(/(?:МСК|MSK)[ -]?(\d{2})/iu);
 need(!m||m[1]===cad.slice(0,2),'СК выписки относится к другому кадастровому округу. Только карточка.');
 if(/^УЧЕБНАЯ МСК \d{2}, метры$/iu.test(t))return t;
 const id=t.match(/^(?:МСК|MSK)[ -]?(\d{2})[, ]+зона\s*([1-9]\d?)$/iu);
 need(id,'Нужны однозначные округ и зона МСК по документу. Неизвестная СК — только карточка.');
 return 'МСК-'+id[1]+', зона '+Number(id[2])
}
function valid(p){
 number(p.cad,p.region);if(p.egrnCrs66!=null)need(!p.origin&&egrnSystem(p.egrnCrs66,p.cad)===p.egrnCrs66,'Проверьте СК выписки.');need(p.origin===null||Array.isArray(p.origin)&&p.origin.length===2&&p.origin.every(Number.isFinite)&&Math.abs(p.origin[0])<=180&&Math.abs(p.origin[1])<86,'Ошибка привязки');
 need(typeof p.source==='string'&&p.source.trim()&&p.source.length<=3000&&Array.isArray(p.zones)&&p.zones.length<=80,'Проверьте источник и количество зон');
 need(p.coverageIncomplete==null||typeof p.coverageIncomplete==='boolean','Некорректная отметка полноты слоёв');const c=p.opt;need(c&&typeof c.stop==='boolean','Параметры не заданы');
 for(const [k,min,max] of [['kz',0,100],['floors',1,200],['limit',0,200],['eff',1,100],['avg',1,1000],['price',0,1e8],['cost',0,1e8],['extra',0,1e13],['setback',0,1000]]){
 if(['cost','price'].includes(k)&&c[k]===null)continue;need(Number.isFinite(c[k])&&c[k]>=min&&c[k]<=max&&(!['limit','floors'].includes(k)||Number.isInteger(c[k])),'Проверьте числовые параметры модели')}
 for(const z of p.zones)need(Object.hasOwn(modes,z.mode)&&Object.hasOwn(kinds,z.kind)&&typeof z.name==='string'&&z.name.trim()&&z.name.length<=1800,'Уточните зону и её режим');
 need(!(p.design&&p.designPolys),"Два противоречивых набора зданий");if(p.designPolys!=null)need(Array.isArray(p.designPolys)&&p.designPolys.length>0&&p.designPolys.length<=100,"Проверьте контуры зданий");
 let n=0;for(const obj of [p,...p.zones,...(designs48(p).length?[{polys:designs48(p)}]:[])]){need(Array.isArray(obj.polys)&&obj.polys.length>0,'Границы отсутствуют');for(const poly of obj.polys){n+=poly.reduce((a,r)=>a+r.length,0);need(n<=2200,'Более 2 200 точек. Обрежьте слои в ГИС');validatePoly(poly)}}
 if(p.cad48!=null){const o=p.cad48;need(o&&typeof o.crs==="string"&&o.crs.length<=160&&typeof o.file==="string"&&o.file.length<=500&&[4,5,6].includes(o.units)&&Array.isArray(o.lines)&&o.lines.length<=300&&Array.isArray(o.ignored)&&o.ignored.length<=250&&o.ignored.every(x=>Array.isArray(x)&&x.length===2&&typeof x[0]==="string"&&x[0].length<=255&&Number.isSafeInteger(x[1])&&x[1]>=0)&&Number.isSafeInteger(o.paper)&&o.paper>=0&&(o.reviewProof==null||typeof o.reviewProof==='string'&&o.reviewProof.length<=700)&&(o.reviewedAt==null||typeof o.reviewedAt==='string'&&o.reviewedAt.length<=50),"Некорректные данные DXF");for(const l of o.lines){need(typeof l.layer==="string"&&l.layer.length<=255&&["red","ref"].includes(l.kind)&&Array.isArray(l.points)&&l.points.length>=2&&l.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<1e8)),"Неверная справочная линия");n+=l.points.length;need(n<=2200,"Более 2200 вершин с линиями")}}
 if(c.setback)need(p.polys.flat(2).length<=250,'Для отступов оставьте до 250 точек границы');
 return p
}
function checkDB(db){need(Array.isArray(db)&&db.length<=100&&JSON.stringify(db).length<2800000,'Слишком много карт в проекте');const keys=new Set;for(const p of db){valid(p);const k=p.region+p.cad;need(!keys.has(k),'Повтор номера');keys.add(k)}return db}
// Boundary band. Strips on both sides plus circumscribed regular polygons at re-entrant corners.
function offset(polys,d){
 const out=[];if(!d)return out;
 for(const poly of polys)for(const [j,r] of poly.entries()){
 const sign=Math.sign(signed(r))*(j?-1:1);
 for(const [i,[a,b]] of cycle(r).entries()){
 const dx=b[0]-a[0],dy=b[1]-a[1],k=d/Math.hypot(dx,dy),off=(p,h)=>[p[0]-dy*k*h,p[1]+dx*k*h];
 out.push([[off(a,1),off(b,1),off(b,-1),off(a,-1)]]);
 if(sign*cross(r[(i+r.length-1)%r.length],a,b)<-eps){
 const rad=d/Math.cos(Math.PI/48);out.push([Array.from({length:48},(_,i)=>[a[0]+rad*Math.cos(i*Math.PI/24),a[1]+rad*Math.sin(i*Math.PI/24)])])}
 }}
 return out
}
// Exact integration between edge events. Rings toggle parity per polygon, multiple polygons form a union.
function slice(p){
 const zones=p.zones, n=zones.length,band=offset(p.polys,p.opt.setback),edges=[],events=new Set,groups=[];
 const base=p.polys[0][0][0];
 for(const [i,polys] of [p.polys,...zones.map(z=>z.polys),band,designs48(p)].entries())for(const poly of polys){
 let group=groups.push(i)-1;
 for(const r of poly)for(let [a,b] of cycle(r)){
 if(a[0]>b[0])[a,b]=[b,a];let l=a[0]-base[0],h=b[0]-base[0];events.add(l);events.add(h);
 if(h-l>eps)edges.push({group,l,h,y:a[1]-base[1],k:(b[1]-a[1])/(h-l)})
 }}
 const at=(e,x)=>e.y+e.k*(x-e.l);
 edges.sort((a,b)=>a.l-b.l);
 let steps=0;
 for(let i=0;i<edges.length;i++){
 const a=edges[i];for(let j=i+1;j<edges.length&&edges[j].l<a.h;j++){
 const b=edges[j];if(++steps>5e6)throw Error('Сложные пересечения. Обрежьте данные по участку');
 if(a.k!==b.k){let x=b.l+(at(b,b.l)-at(a,b.l))/(a.k-b.k);if(x>b.l+eps&&x<Math.min(a.h,b.h)-eps)events.add(x)}
 }}
 need(events.size<22000,'Много пересечений. Обрежьте слои в ГИС');
 const xs=[...events].sort((a,b)=>a-b),areas=zones.map(()=>0),cells=[],parts=zones.map(()=>[]);
 let uncertainDesign=0,fitted=0,land=0,all=0,restrict=0,hard=0,unknown=0,margin=0,free=0,total=0;
 for(let i=1;i<xs.length;i++){
 const x=xs[i-1],y=xs[i],m=(x+y)/2;if(y-x<eps)continue;
 const lines=edges.filter(e=>e.l<m&&e.h>m).sort((a,b)=>at(a,m)-at(b,m)),active=new Set,counts=new Int32Array(n+3);
 for(let j=0;j<lines.length-1;j++){
 const a=lines[j],b=lines[j+1],g=a.group;
 if(active.has(g)){active.delete(g);counts[groups[g]]--}else{active.add(g);counts[groups[g]]++}
 if(!counts[0])continue;
 const area=(at(b,m)-at(a,m))*(y-x);if(area<=1e-10)continue;
 need(++total<55000,'Превышена сложность участка');
 land+=area;let ban=false,foot=false,check=false,has=false;
 for(let z=0;z<n;z++)if(counts[z+1]){
 areas[z]+=area;const mode=zones[z].mode;
 ban ||=mode==='ban';foot ||=mode==='foot';check ||=mode==='check';has ||=mode==='ban'||mode==='foot'
 }
 if(check&&counts[n+2])uncertainDesign+=area;
 if(has)restrict+=area;if(ban)hard+=area;if(check)unknown+=area;
 if(counts[n+1])margin+=area;
 if(has||counts[n+1])all+=area;
 else if(!p.opt.stop&&p.opt.limit>0){
 const point=(e,u)=>[u+base[0],at(e,u)+base[1]];
 const ring=[point(a,x),point(a,y),point(b,y),point(b,x)].filter((pt,i,arr)=>Math.hypot(pt[0]-arr[(i+3)%4][0],pt[1]-arr[(i+3)%4][1])>1e-8);
 if(ring.length>=3)cells.push(ring);free+=area;if(counts[n+2])fitted+=area
 }
 }}
 need(land>0.01&&land<1e10,'Проверьте размер участка и систему координат');
 const dp=designs48(p),ringArea=ps=>ps.reduce((s,q)=>s+q.reduce((z,r,i)=>z+(i?-1:1)*Math.abs(signed(r)),0),0),design=dp.length?(p.design?Math.abs(signed(p.design)):ringArea(clip48.union(...dp))):null,designOverlap=dp.length?Math.max(0,ringArea(dp)-design):0;
 return {uncertainDesign,fitted,design,designOverlap,land,areas,hard,restrict,unknown,margin,all,free,cells,overlap:Math.max(0,areas.reduce((s,a,i)=>s+(['ban','foot'].includes(zones[i].mode)?a:0),margin)-all)}
}
function analyze(p){
 const g=slice(valid(p)),c=p.opt;
 function variant(withZones){
 const available=withZones?g.free:g.land,limit=Math.min(available,g.land*c.kz/100),floors=withZones?Math.min(c.floors,c.limit):c.floors;
 let q=0,park=0,why='Нулевой предел или запрет МКД';
 if(limit>eps&&floors>0){
 const s={opt:{region:p.region,stage:'pd',contour:'lot',scope:'shared',place:p.region==='batino'?'rural':'urban',housingClass:'standard',popMode:'project',reduction:'none',ev:'no'}};
 const a=(potential||root.Potential24).assess(s,{land:g.land,assumptions:{excluded:withZones?g.hard:0,kz:Math.min(c.kz,limit/g.land*100+1e-11),floors,eff:c.eff,avg:c.avg,commercial:0}});
 need(!a.error,a.error);q=a.q;park=a.park;why=a.limiting.join(', ');
 }
 const sold=q*c.avg,revenue=c.price==null?null:sold*c.price,contribution=c.cost==null||revenue==null?null:sold*(c.price-c.cost)-(withZones?c.extra:0);
 return {available,limit,floors,q,park,sold,built:q?sold*100/c.eff/floors:0,revenue,contribution,why}
 }
 const a=variant(false),b=variant(true),loss={};for(const k of Object.keys(a))if(k!=='why')loss[k]=a[k]==null||b[k]==null?null:a[k]-b[k];
 const violates=g.design!=null&&(g.design-g.fitted>=1e-5||g.design>b.limit+1e-5);
 return {...g,a,b,loss,fit:g.design==null?null:violates?false:g.uncertainDesign>1e-8||g.designOverlap>1e-5||p.coverageIncomplete?null:true}
}
function projection(o){
 if(!o)return {in:p=>p.slice(0,2),out:p=>p.slice(0,2)};
 const rad=Math.PI/180,u=o[1]*rad,h=1-0.00669437999014*Math.sin(u)**2,x=6378137*Math.cos(u)/Math.sqrt(h)*rad,y=6335439.32729282/h**1.5*rad;
 return {in:p=>[(p[0]-o[0])*x,(p[1]-o[1])*y],out:p=>[p[0]/x+o[0],p[1]/y+o[1]]}
}
function geo(g,o){
 need(g&&['Polygon','MultiPolygon'].includes(g.type),'Нужны Polygon или MultiPolygon');
 const tr=projection(o);
 return (g.type==='Polygon'?[g.coordinates]:g.coordinates).map(poly=>poly.map(r=>{
 let pts=[];for(const a of r){need(Array.isArray(a)&&a.length>=2&&a.slice(0,2).every(Number.isFinite)&&(!o||Math.abs(a[0])<=180&&Math.abs(a[1])<=86),'Неверные координаты');let b=tr.in(a);if(!pts.length||!same(b,pts.at(-1)))pts.push(b)}
 if(pts.length>1&&same(pts[0],pts.at(-1)))pts.pop();return pts}))
}
function readFC(f,region,id,metric=false){
 need(f.type==='FeatureCollection'&&Array.isArray(f.features)&&f.features.length<=500,'Нужна коллекция GeoJSON');
 const attr=t=>t.properties||{},cn=t=>attr(t).cad||attr(t).cad_num||attr(t).cadastral_number,zone=t=>attr(t).role==='zone'||attr(t).kind!=null&&attr(t).role!=='parcel';
 need(!f.crs||metric||/4326|CRS84/i.test(JSON.stringify(f.crs)),'Сначала переведите координаты в WGS84 или выберите метры');
 const result=f.features.filter(t=>!zone(t)).map(t=>{
 const info=attr(t),cad=number(cn(t)||id,region),origin=metric?null:(t.geometry?.type==='Polygon'?t.geometry.coordinates[0][0]:t.geometry?.coordinates[0][0][0])?.slice(0,2);
 const zones=f.features.filter(v=>zone(v)&&(!attr(v).target||attr(v).target===cad)).map(v=>{const z=attr(v);return {name:z.name||z.type_zone||z.kind||'Ограничение',kind:z.kind||'other',mode:z.mode||'check',polys:geo(v.geometry,origin)}});
 const p={region,cad,origin,polys:geo(t.geometry,origin),source:info.source||'Импорт контуров · сверьте по документам',zones,opt:{...defaults,...info.params}};
 if(origin)need(p.polys.flat(2).every(a=>a.every(x=>Math.abs(x)<10000)),'Для участков свыше 10 км используйте метрическую систему');
 return valid(p)
 });
 need(result.length,'Не найдено ни одного участка');return checkDB(result)
}
function provider(raw,region,id){
 need(raw.area_number===id,'Номер ответа не совпал с запросом');
 const d=raw.data;need(!raw.not_found&&(d?.area_data?.cad_num==null||d.area_data.cad_num===id),'Сверьте кадастровый номер в карточке и ответе');
 need(!d?.area_data?.no_coords&&d?.area_geometry,'Нет контура участка в ответе');
 const z=d.area_zouit,f=[],labels=[];
 for(const [category,list] of Object.entries(z||{}))if(Array.isArray(list))for(const item of list){
 const prop=item.properties||{},name=[prop.name_by_doc||prop.type_zone||category,prop.reg_numb_border,prop.content_restrict_encumbrances].filter(Boolean).join(' · ');
 if(!['Polygon','MultiPolygon'].includes(item.geometry?.type)){labels.push('Без полигона — '+name);continue}
 f.push({properties:{role:'zone',kind:category==='okn'?'okn':/санитарно.защитн/i.test(name)?'szz':'zouit',mode:'check',name:name.slice(0,1800)},geometry:item.geometry})
 }
 const a=d.area_data||{},info=['Земеля.API',raw.request_time||new Date().toISOString().slice(0,10),a.permitted_use_established_by_document,(a.specified_area||a.declared_area)?'Справочно '+(a.specified_area||a.declared_area)+' м²':'',...(d.area_pzz?.zones||[]).map(r=>'ПЗЗ '+(r.zone_code||r.zone_type)),...labels,!f.length?'Нет полигонов зон · проверить вручную':'Режимы требуют сверки'].filter(Boolean).join(' · ');
 f.unshift({properties:{cad:id,source:info.slice(0,3000)},geometry:d.area_geometry});
 return readFC({type:'FeatureCollection',features:f},region,id)[0]
}
function demo(){
 const rect=(x,y,w,h)=>[[[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]]];
 return {cad:'69:99:9999999:999999999999',region:'tver',source:'Учебный контур · условные режимы и цены',origin:null,polys:rect(0,0,120,90),zones:[
 {name:'Санитарно-защитная зона',kind:'szz',mode:'ban',polys:rect(-15,-8,51,110)},
 {name:'Коридор инженерных сетей',kind:'zouit',mode:'foot',polys:[[[[-4,3],[130,36],[130,48],[-4,15]]]]},
 {name:'Зона охраны памятника',kind:'okn',mode:'check',polys:rect(83,55,50,45)}],opt:{...defaults,limit:7,setback:5,price:125000,cost:83000,extra:3000000}}
}
const api={validatePoly,egrnSystem,designs48,geometry:p=>slice(valid(p)),demo,checkDB,analyze,valid,number,readFC,provider,geo,projection,defaults,kinds,modes,signed};
if(typeof module==='object')module.exports=api;else root.Map30=api
})(typeof window==='undefined'?globalThis:window);
