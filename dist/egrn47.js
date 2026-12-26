(function(root){
'use strict';
const G=root.Map30;
const must=(v,m)=>{if(!v)throw Error(m)};
const children=(e,k)=>Array.from(e?.children||[]).filter(n=>!n.namespaceURI&&n.localName===k);
function one(e,k){const a=children(e,k);must(a.length<=1,'Неоднозначный XML: '+k);return a[0]}
const path=(e,...ks)=>ks.reduce(one,e);
const txt=(e,n=800)=>{must(!e?.children?.length,'Ожидалось простое значение XML, не вложенная структура.');const s=String(e?.textContent||'').trim().replace(/\s+/g,' ');must(s.length<=n,'Поле XML превышает допустимую длину.');return s};
const val=(e,...ks)=>txt(path(e,...ks));
const dec=t=>/^[+-]?\d+(?:[.,]\d+)?$/.test(t)?Number(t.replace(',','.')):NaN;
const validDate=t=>/^\d{4}-\d{2}-\d{2}$/.test(t)&&!isNaN(Date.parse(t))&&new Date(t).toISOString().slice(0,10)===t;
function decode(buf){
 const a=new Uint8Array(buf);must(a.length>0&&a.length<=5*1024*1024,'XML должен быть не более 5 МиБ.');
 let enc='utf-8';
 if(a[0]===255&&a[1]===254||a[0]===60&&a[1]===0)enc='utf-16le';
 else if(a[0]===254&&a[1]===255||a[0]===0&&a[1]===60)enc='utf-16be';
 else {const h=new TextDecoder('windows-1251').decode(a.slice(0,256));if(/encoding\s*=\s*["'](?:windows-1251|cp1251)["']/i.test(h))enc='windows-1251';}
 return new TextDecoder(enc,{fatal:true}).decode(a)
}
function parse(text,name,region,expected='',metric=false){
 must(typeof text==='string'&&text.length<=5*1024*1024&&!/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(text),'XML с DTD/ENTITY запрещён; распакуйте обычную выписку.');
 must(!/<\?(?!xml(?:\s|\?>))/i.test(text),'Инструкции обработки XML запрещены.');
 const doc=new DOMParser().parseFromString(text,'application/xml');
 must(!doc.getElementsByTagNameNS('*','parsererror').length,'XML повреждён или имеет неподдерживаемую кодировку.');
 const r=doc.documentElement;
 must(!r.namespaceURI&&r.localName==='extract_about_property_land','Поддерживается выписка об объекте недвижимости (земельном участке) extract_about_property_land. Другие XML пока не импортируются.');
 const stack=[[r,1]];let count=0;
 while(stack.length){const [e,depth]=stack.pop();must(++count<=60000&&depth<=40,'Превышен лимит структуры XML.');must(!e.namespaceURI,'Неизвестное пространство имён XML.');for(const c of e.children)stack.push([c,depth+1]);}
 const rec=one(r,'land_record');
 must(rec,'Нет единственной записи land_record.');
 const cn=root.Parcel46.id(val(rec,'object','common_data','cad_number'));
 must(!expected||expected===cn,'Номер ЗУ в выписке отличается от выбранного. Импорт отменён.');
 const d=path(r,'details_statement','group_top_requisites');
 const formed=val(d,'date_formation'),when=validDate(formed)?formed:'',reg=val(d,'registration_number');
 const params=one(rec,'params');
 const areaNode=one(params,'area'),ar=dec(val(areaNode,'value'));
 // In the supported XML profile area/value is in square metres. Reject
 // explicit conflicting/unknown unit fields instead of guessing conversion.
 const units=['unit','unit_measure','unit_measurement','unit_name','measure','area_unit'].map(k=>one(areaNode,k)).filter(Boolean);
 const unitOk=units.every(e=>/^(?:м²|м2|кв\.?\s*м\.?|m²|m2)$/iu.test(txt(e)));
 const area=unitOk&&Number.isFinite(ar)&&ar>0?ar:null;
 const category=val(params,'category','type','value'),uses=one(params,'permitted_use');
 const use=val(uses,'permitted_use_text')||val(uses,'land_use','value');
 const addr=path(rec,'address_location','address');
 const address=val(addr,'readable_address')||val(addr,'note');
 const cost=dec(val(rec,'cost','value'));
 let supported=false;try{G.number(cn,region);supported=true}catch{}
 const errors=['Электронная подпись и полнота XML не проверены. Сверьте с оригиналом и актуальной выпиской.','ЗОУИТ, права и режимы ПЗЗ не подтверждены. Данные не означают разрешение застройки.'];
 if(!supported)errors.push('Код региона не соответствует выбранной территории. Только просмотр.');
 if(!when)errors.push('Дата формирования не найдена или некорректна.');
 if(!area)errors.push(unitOk?'Площадь по выписке не извлечена.':'Единица площади не соответствует поддерживаемому профилю м²; значение не применяется.');
 if(!address)errors.push('Текстовый адрес не найден — не собирается из отдельных кодов.');
 if(!use)errors.push('Текст ВРИ не найден.');
 // Только явно указанный раздел границы основного ЗУ, никогда не координаты частей/обременений.
 const contours=path(rec,'contours');
 const list=children(contours,'contour');
 let crs='',shape=null,map=null;
 if(list.length!==1)errors.push(list.length?'Многоконтурный ЗУ: автоматическая сборка колец и отверстий отключена.':'Граница в поддерживаемом разделе contours не найдена.');
 else {
  try{
   const entity=one(list[0],'entity_spatial');must(entity,'Нет entity_spatial.');
   crs=val(entity,'sk_id');must(crs,'Система координат не указана.');
   const els=children(one(entity,'spatials_elements'),'spatial_element');must(els.length===1,'Несколько колец: нужна проверка отверстий и контуров в ГИС.');
   const ord=children(one(els[0],'ordinates'),'ordinate');must(ord.length>=3&&ord.length<=1601,'Недопустимое число точек.');
   const idx=ord.map(o=>val(o,'ord_nmb'));
   must(idx.every(t=>/^\d+$/.test(t))&&new Set(idx).size===idx.length&&idx.every((v,i)=>!i||Number(v)===Number(idx[i-1])+1),'Нумерация точек не образует последовательный обход.');
   must(metric,'Геометрия не построена: подтвердите в исходном документе метрическую систему и оси X=север, Y=восток перед импортом.');
   must(!/4326|WGS|CRS84|градус/i.test(crs),'Географические координаты не переводятся как метры.');
   const egrnCrs66=G.egrnSystem(crs,cn);
   const ring=ord.map(o=>[dec(val(o,'y')),dec(val(o,'x'))]);
   must(ring.every(p=>p.every(Number.isFinite)),'Нечитаемые координаты.');
   must(String(ring[0])===String(ring.at(-1)),'Контур не замкнут явной повторной точкой.');
   ring.pop();
   const candidate={cad:cn,region,egrnCrs66,origin:null,polys:[[ring]],zones:[],source:('ЕГРН XML · '+name+' · '+(when||'дата не указана')+' · СК '+crs+' · метры/оси подтверждены пользователем · ограничения не загружены').slice(0,3000),coverageIncomplete:true,opt:{...G.defaults}};
   // Для чужого региона можно показать только карточку.
   if(supported){
    G.valid(candidate);const geom=G.geometry(candidate);
    must(area!==null&&Math.abs(geom.land-area)<=Math.max(1,area*.005),'Площадь по координатам не совпадает с выпиской. Геометрия не импортируется.');
    shape={polys:candidate.polys,zones:[]};map=candidate
   }
  }catch(e){errors.push(e.message)}
 }
 const card={cad:cn,region:supported?region:'',channel:'egrn',when,received:new Date().toISOString(),address,status:'XML · не проверен',category,use,verified:null,declared:null,egrnArea:area,cost:Number.isFinite(cost)&&cost>0?cost:null,costDate:'',area:map?G.geometry(map).land:null,
  file:String(name||'выписка.xml').slice(0,500),reg,crs,pzz:[],zones:[],errors};
 return {card,map,shape,sample:false,supported}
}
function intakeReview(card,region,asOf=new Date().toISOString().slice(0,10)){
 const names={tver:'тверь',vladimir:'владимир',cherepovets:'череповец',saratov:'саратов',yaroslavl:'ярославль',samara:'самара',nn:'нижний новгород'};
 const a=String(card.address||'').toLowerCase().replace(/ё/g,'е');
 const marked=[...a.matchAll(/(?:^|[,;])\s*(?:город|г\.)\s*([а-яё -]+)(?=[,;]|$)/gu)].map(m=>m[1].trim());
 const municipal=region==='batino'?/(?:муниципальный округ|муниципальный район|район|округ)\s+калининский|калининский\s+(?:муниципальный округ|муниципальный район|район|округ)/u.test(a):!!names[region]&&marked.length===1&&marked[0]===names[region];
 if(card.region!==region||!municipal||!card.when||card.when>asOf||!card.egrnArea||!card.cad||!card.reg)
  return {block:true,message:'ЕГРН: нужны совпадающий муниципалитет в явном адресе, дата, регистрационный номер и площадь. Перенос заблокирован; сверьте исходную выписку.'};
 return {block:false,message:'ЕГРН: распознана поддерживаемая структура. Только сведения после ручной сверки. Граница и СК не переносятся; подпись не проверена.'};
}
root.Egrn47={parse,decode,intakeReview};
})(globalThis);
