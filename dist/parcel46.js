(function(root){
'use strict';
const node=typeof module==='object';
const G=node?require('./map-engine'):root.Map30,clip=node?require('./vendor/clip'):root.polygonClipping;
const demo='23:49:0000000:8273';
const ensure=(v,t)=>{if(!v)throw Error(t)};
function id(cn){
 ensure(typeof cn==='string'&&/^\d{2}:\d{2}:\d{6,7}:\d{1,12}$/.test(cn),'Введите один кадастровый номер ЗУ с двоеточиями.');
 return cn
}
const txt=(x,n=600)=>x==null?'':String(x).trim().slice(0,n);
const pos=x=>x!==null&&x!==''&&Number.isFinite(Number(x))&&Number(x)>0?Number(x):null;
const date=()=>new Date().toISOString();
function checkGeometry(g){
 ensure(g&&['Polygon','MultiPolygon'].includes(g.type),'Нет полигона границы.');
 let pts=0;
 const set=g.type==='Polygon'?[g.coordinates]:g.coordinates;
 ensure(Array.isArray(set)&&set.length,'Граница не получена.');
 return set.map(poly=>{
  ensure(Array.isArray(poly)&&poly.length,'Нет внешнего кольца.');
  return poly.map(r=>{
   ensure(Array.isArray(r)&&r.length>=3,'Пустое кольцо.');
   return r.map(p=>{
    ensure(++pts<=90000&&Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=86,'Сверьте число вершин и систему координат WGS84.');
    return p.slice(0,2)
   })
  })
 })
}
function preview(raw,expected,region,channel='file'){
 const cn=id(expected);ensure(raw?.area_number===cn&&!raw.not_found,'Номер ответа не совпал с запросом или участок не найден.');
 const d=raw.data;ensure(d&&typeof d==='object'&&!Array.isArray(d),'Нет сведений по участку.');
 const a=d.area_data||{};ensure(a.cad_num==null||a.cad_num===cn,'Кадастровый номер внутри карточки не совпадает с запросом.');
 const errors=[],zones=[],clipped=Object.create(null),pzz=d.area_pzz?.zones;
 let bound,shape=null,map=null,supported=false,area=null;
 try{G.number(cn,region);supported=true}catch{}
 const sample=cn===demo||channel==='demo';
 if(!supported)errors.push('Код региона не соответствует выбранной территории. Можно просмотреть справку без применения нормативов.');
 if(sample)errors.push('Ответ на демонстрационный номер. Запись в рабочий проект отключена.');
 if(!d.area_data)errors.push('Сведения об участке отсутствуют в ответе.');
 if(!Array.isArray(pzz)||!pzz.length)errors.push('Сведения о территориальных зонах не получены. Сверьте ПЗЗ.');
 if(!d.area_zouit)errors.push('Слой ЗОУИТ не получен. Проверьте поля ответа в кабинете.');
 try{
  ensure(!a.no_coords,'По данным поставщика нет координат границы.');
  bound=checkGeometry(d.area_geometry);
  const origin=bound[0][0][0],polys=G.geo(d.area_geometry,origin);
  ensure(polys.flat(2).length<=2200&&polys.flat(2).every(p=>p.every(x=>Math.abs(x)<10000)),'Граница выходит за пределы локальной проекции или лимит точек.');
  // A repeated component also invalidates the even-odd preview. Keep only the card.
  polys.forEach(G.validatePoly);
  const measure=ps=>ps.reduce((s,p)=>s+p.reduce((v,r,i)=>v+(i?-1:1)*Math.abs(G.signed(r)),0),0);
  const union=measure(clip.union(...polys));
  ensure(Math.abs(measure(polys)-union)<=Math.max(1e-6,union*1e-11),'Повтор или наложение контуров ЗУ. Проверьте топологию в ГИС.');
  area=union;
  shape={origin,polys,zones:[]};
 }catch(err){bound=null;errors.push(err.message+' Карточка доступна без карты.')}
 let missing=0,intersections=0;
 for(const [category,list] of Object.entries(d.area_zouit||{})){
  if(!Array.isArray(list))continue;
  for(const item of list){
   ensure(zones.length<500,'Свыше 500 записей зон. Разделите исходные данные.');
   const v=item?.properties||{},name=txt(v.name_by_doc||v.type_zone||category,300),reg=txt(v.reg_numb_border,120);
   let status='Без геометрии',amount=null;
   if(bound&&item?.geometry){
    try{
     const z=checkGeometry(item.geometry);
     const parts=clip.intersection(bound,z);
     if(!parts.length)status='Нет площадного пересечения';
     else{
      const geometry={type:'MultiPolygon',coordinates:parts};
      const polys=G.geo(geometry,shape.origin);
      amount=polys.reduce((s,p)=>s+p.reduce((v,r,i)=>v+(i?-1:1)*Math.abs(G.signed(r)),0),0);
      if(shape.zones.length<80)shape.zones.push(polys);
      const properties={name_by_doc:name,type_zone:txt(v.type_zone),reg_numb_border:reg,content_restrict_encumbrances:txt(v.content_restrict_encumbrances,1000)};
      (clipped[category]??=[]).push({properties,geometry});intersections++;
      status='Проверить';
     }
    }catch{status='Проверьте геометрию';missing++}
   }else if(!item?.geometry)missing++;
   else status='Нет границы ЗУ';
   zones.push({name,reg,status,amount,restriction:txt(v.content_restrict_encumbrances,800)})
  }
 }
 if(!zones.length)errors.push('Нет записей зон. Отсутствие ограничений не установлено.');
 if(missing)errors.push('Без пригодной геометрии зон: '+missing+'. Сверьте источники вручную.');

 const moment=Date.parse(raw.request_time);
 const when=moment>0?new Date(moment).toISOString():'';
 const card={cad:cn,region:sample||!supported?'':region,channel,when,received:date(),address:txt(a.readable_address),status:txt(a.status),category:txt(a.land_record_category_type),
  use:txt(a.permitted_use_established_by_document),verified:pos(a.specified_area)??pos(a.land_record_area_verified),declared:pos(a.declared_area)??pos(a.land_record_area_declaration),
  cost:pos(a.cost_value),costDate:txt(a.cost_determination_date),area,zones,
  pzz:(Array.isArray(pzz)?pzz:[]).slice(0,100).map(v=>[txt(v.zone_code),txt(v.zone_type),txt(v.reg_numb_border),txt(v.legal_act?.number),txt(v.legal_act?.date)].filter(Boolean).join(' · ').slice(0,800)),errors};
 if(bound&&supported&&!sample){
  try{
   const candidate=G.provider({area_number:cn,request_time:when||'дата поставщика не указана',data:{area_data:a,area_geometry:d.area_geometry,area_zouit:clipped,area_pzz:{zones:card.pzz.map(zone_code=>({zone_code}))}}},region,cn);
   candidate.source=((a.status==='Учебные данные'?'Учебный контур · ':'')+'Земеля.API · '+(channel==='api'?'запрос':'JSON пользователя')+' · пересечения обрезаны по границе ЗУ · '+(missing?'неполные контуры · ':'')+candidate.source.replace(/^Земеля.API · /,'')).slice(0,3000);
   candidate.coverageIncomplete=!!(missing||!zones.length||!d.area_zouit);card.area=G.analyze(candidate).land;map=candidate;
  }catch(err){errors.push('Карта не прошла проверку. '+err.message)}
 }
 return {card,shape,map,intersections,sample,supported};
}
function validate(list){
 ensure(Array.isArray(list)&&list.length<=100&&JSON.stringify(list).length<1200000,'Превышен лимит карточек ЗУ.');
 const seen=new Set;
 for(const c of list){
  G.number(id(c.cad),c.region);let k=c.region+'/'+c.cad;
  ensure(!seen.has(k)&&c.cad!==demo,'Повтор или демо-номер в карточках.');seen.add(k);
  ensure(['api','file','egrn','nspd'].includes(c.channel)&&(c.channel!=='nspd'||(typeof c.file==='string'&&c.file.length<=800&&c.area===null&&c.coverageIncomplete===true&&c.zones.every(z=>z.amount===null)&&c.evidence&&typeof c.evidence==='object'&&Object.values(c.evidence).every(v=>Number.isSafeInteger(v.page)&&v.page>0&&typeof v.quote==='string'&&v.quote.length<=800)))&& (c.channel!=='egrn'||(['file','reg','crs'].every(k=>typeof c[k]==='string'&&c[k].length<=800)&&(c.egrnArea===null||Number.isFinite(c.egrnArea)&&c.egrnArea>0)))&&['address','use','category','status','when','received','costDate'].every(k=>typeof c[k]==='string'&&c[k].length<=800)&&['cost','verified','declared','area'].every(k=>c[k]===null||Number.isFinite(c[k])&&c[k]>=0),'Некорректная карточка кадастра.');
  ensure([c.errors,c.pzz].every(v=>Array.isArray(v)&&v.every(s=>typeof s==='string'))&&Array.isArray(c.zones)&&c.zones.length<=500&&c.zones.every(z=>['name','reg','status','restriction'].every(k=>typeof z[k]==='string')&&(z.amount===null||Number.isFinite(z.amount))),'Некорректные зоны карточки.')
 }
 return list
}
function merge(s,result,useMap){
 const {card:c,map}=result;
 ensure(c.region&&!result.sample&&c.region===s.opt.region,'Сначала выберите соответствующую территорию проекта.');
 if(c.channel==='nspd'){ensure(!useMap,'Справка НСПД не содержит проверенных координат.');(node?require('./nspd74'):root.NSPD74).checkProject(s,c.cad,c.region)}
 const same=t=>t.cad===c.cad&&t.region===c.region;
 ensure(!(s.parcels46||[]).some(t=>same(t)&&t.channel!==c.channel&&(t.channel==='nspd'||c.channel==='nspd')),'Карточка другого источника уже сохранена. Замена между НСПД и другими источниками запрещена; сохраните предпросмотр в Excel и сравните документы.');
 const cards=validate([...(s.parcels46||[]).filter(t=>!same(t)),c]);
 let maps=s.maps30||[];
 if(c.channel==='nspd')maps=G.checkDB(maps.map(p=>same(p)?{...p,coverageIncomplete:true}:p));
 if(useMap){ensure(map&&same(map),'Не совпадает номер карты и карточки.');maps=G.checkDB([...maps.filter(t=>!same(t)),map])}
 return {parcels46:cards,maps30:maps}
}
function candidates(s,c){
 const D=node?require('./land-doc-engine'):root.LandDocs;
 ensure(s.opt.region===c.region&&s.opt.scope==='shared'&&c.cad!==demo&&c.status!=='Учебные данные','Выберите рабочую карточку общей территории проекта.');
 ensure((!s.gip?.land?.cad||s.gip.land.cad.trim()===c.cad)&&!D.contextError(s,c.cad),'Участок паспорта или решения отличается. Импорт заблокирован.');
 const source=(c.channel==='egrn'?'ЕГРН XML · '+c.file+' · '+(c.reg||'без номера')+' · '+(c.when||'дата неизвестна'):c.channel==='api'?'Земеля.API':c.channel==='nspd'?'НСПД · '+c.file+' · '+(c.when||'дата неизвестна'):'Импорт JSON')+' · '+c.cad+' · '+c.received;
 const fields={cad:c.cad,address:c.address,land:c.channel==='egrn'?c.egrnArea:c.verified,vriText:c.use};
 return Object.entries(fields).filter(([,v])=>v!=null&&v!=='').map(([key,value])=>({
  key,label:D.fields[key],value,source,kind:c.channel==='egrn'?'egrn':'parcel46',parcel:c.cad,bound:true,reviewOnly:true,page:c.channel==='egrn'?'XML':c.channel==='nspd'?(c.evidence[key]?.page||1):1,
  quote:c.channel==='nspd'?(c.evidence[key]?.quote||'')+' · Справочные сведения, сверить по документам':D.fields[key]+' — '+value+' · Сведения карточки, сверить по документам'
 }));
}
const api={preview,id,validate,merge,demo,candidates};
if(node)module.exports=api;else root.Parcel46=api
})(globalThis);
