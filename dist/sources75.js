(function(root){
'use strict';
const node=typeof module==='object',P=node?require('./parcel46'):root.Parcel46,G=node?require('./map-engine'):root.Map30,D=()=>node?require('./land-doc-engine'):root.LandDocs;
const keys=new Set('cad land address zone vriText minArea maxArea maxKz maxKpd maxHeight maxFloors offsetsText zonesText redLines heritage regStatus floorTable gpzu pzz egrn'.split(' '));
const copy=x=>JSON.parse(JSON.stringify(x)),need=(x,m)=>{if(!x)throw Error(m)},same=(a,b)=>a.cad===b.cad&&a.region===b.region;
const label=c=>({egrn:'ЕГРН XML',nspd:'НСПД',api:'Земеля.API',file:'Импорт JSON'})[c.channel]||c.channel;
function cards(s,cad=null,region=null){
 const a=[...(s.parcels46||[]),...(s.sources75?.cards||[])],seen=new Set;
 return a.filter(c=>{const key=JSON.stringify(c);if(seen.has(key))return false;seen.add(key);return (!cad||c.cad===cad)&&(!region||c.region===region)});
}
function validate(x){
 need(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>['cards','docs'].includes(k))&&Array.isArray(x.cards)&&Array.isArray(x.docs),'Некорректный архив источников');
 need(x.cards.length<=100&&x.docs.length<=2000&&JSON.stringify(x).length<2400000,'Лимит архива источников; сохраните JSON и не добавляйте записи сверх лимита');
 for(const c of x.cards)P.validate([c]);
 for(const d of x.docs){
  need(d&&Object.keys(d).every(k=>['region','cad','key','value','file','kind','quote','page','acceptedAt','bound'].includes(k))&&typeof d.region==='string'&&typeof d.cad==='string'&&keys.has(d.key)&&typeof d.bound==='boolean','Некорректная запись документа');
  need(typeof d.value==='string'||typeof d.value==='number'&&Number.isFinite(d.value),'Неверное значение документа');
  need(String(d.value).length<=12000&&['file','kind','quote','acceptedAt'].every(k=>typeof d[k]==='string'&&d[k].length<=12000)&&['string','number'].includes(typeof d.page),'Неверные реквизиты документа');
  if(d.bound)G.number(P.id(d.cad),d.region);else need(!d.cad,'Непривязанный документ не должен иметь КН');
 }return x;
}
function context(s,card){
 need(s.opt?.region===card.region&&s.opt.scope==='shared','Выберите общий контур нужного региона');
 const ids=[s.gip?.land?.cad,s.planning?.site?.demo?'':s.planning?.site?.cad,s.decision35?.land?.main?.cad].filter(v=>String(v||'').trim());
 need(ids.every(v=>String(v).trim()===card.cad),'Чужой или неоднозначный кадастровый номер проекта.');
}
function unique(a){const seen=new Set;return a.filter(v=>{const k=JSON.stringify(v);if(seen.has(k))return false;seen.add(k);return true})}
function merge(s,result,useMap){
 const {card:c,map}=result;need(c.region&&!result.sample&&c.status!=='Учебные данные','Учебная карточка не сохраняется');context(s,c);
 need(!useMap||c.channel!=='nspd'&&map&&same(c,map),'Нет подходящей проверенной геометрии.');
 const old=s.parcels46||[],primary=old.find(x=>same(x,c)),all=unique([...cards(s),copy(c)]);
 const records=validate({cards:all,docs:s.sources75?.docs||[]});
 const canonical=P.validate([...old.filter(t=>!same(t,c)),copy(useMap||!primary?c:primary)]);
 let maps=s.maps30||[];
 if(useMap)maps=[...maps.filter(x=>!same(x,c)),copy(map)];
 // If new independent source may change meaning, revoke complete coverage; a receipt never establishes it.
 if(c.channel==='nspd'||all.filter(x=>same(x,c)).length>1||!useMap)maps=maps.map(p=>same(p,c)?{...p,coverageIncomplete:true}:p);
 return {parcels46:canonical,maps30:G.checkDB(maps),sources75:records};
}
function fromLand(s,land){
 const a=[];for(const [key,p] of Object.entries(land?.provenance||{})){
  if(!keys.has(key))continue;
  for(const z of p.sources||[]){
   if(!['gpzu','pzz','egrn','other','parcel46'].includes(z.kind))continue;
   if(z.kind==='parcel46')continue; // retained as native parcel card
   const bound=!!p.parcel&&p.parcel===z.parcel&&String(land.cad||'').trim()===p.parcel&&!D().stale(land,p);
   a.push({region:s.opt.region,cad:bound?p.parcel:'',bound,key,value:typeof p.value==='number'?p.value:String(p.value??''),file:String(z.file??''),kind:z.kind,page:z.page??'',quote:String(z.quote??''),acceptedAt:String(p.acceptedAt??'')});
  }
 }return a;
}
function capture(s,before,after){return validate({cards:s.sources75?.cards||[],docs:unique([...(s.sources75?.docs||[]),...fromLand(s,before),...fromLand(s,after)])})}
function docRows(s,cad,region){return unique([...(s.sources75?.docs||[]),...fromLand(s,s.gip?.land)]).filter(d=>d.region===region&&(d.bound?d.cad===cad:true))}
const values={
 land:c=>[c.channel==='egrn'?c.egrnArea:c.verified??c.declared,'Площадь ЗУ, м²'],address:c=>[c.address,'Адрес'],vriText:c=>[c.use,'ВРИ'],zone:c=>[c.pzz.length?c.pzz.join(' / '):null,'Территориальная зона'],category:c=>[c.category,'Категория земель'],cost:c=>[c.cost,'Кадастровая стоимость'],maxKz:()=>[null,'Кз, %'],maxKpd:()=>[null,'КПЗ'],maxHeight:()=>[null,'Высота, м'],maxFloors:()=>[null,'Этажность'],zonesText:c=>[(c.zones||[]).length?c.zones.map(z=>[z.reg,z.name,z.restriction].filter(Boolean).join(' · ')).join(' / '):null,'ЗОУИТ · текст'],offsetsText:()=>[null,'Отступы'],regStatus:()=>[null,'Регламент'],floorTable:()=>[null,'Кз / КПЗ по этажности'],minArea:()=>[null,'Мин. площадь ЗУ'],maxArea:()=>[null,'Макс. площадь ЗУ'],redLines:()=>[null,'Красные линии'],heritage:()=>[null,'ОКН / ограничения']};
const norm=v=>v==null||v===''?null:typeof v==='number'?String(v):String(v).trim().replace(/\s+/g,' ').toLowerCase();
function compare(s,cad,region,extra=null){
 const cs=unique([...cards(s,cad,region),...(extra&&extra.cad===cad&&extra.region===region?[extra]:[])]),ds=docRows(s,cad,region);
 const rows=[];
 for(const [key,f] of Object.entries(values)){
  const a=cs.map(c=>{const [v]=f(c);return {source:label(c),file:c.file||'',date:c.when||'',received:c.received||'',value:v===''?null:v,page:c.evidence?.[key]?.page??'',quote:c.evidence?.[key]?.quote||'',bound:true}});
  for(const d of ds.filter(x=>x.key===key))a.push({source:d.kind.toUpperCase(),file:d.file,date:'',received:d.acceptedAt,value:d.value===''?null:d.value,page:d.page,quote:d.quote,bound:d.bound});
  const u=new Set(a.filter(x=>x.bound).map(x=>norm(x.value)).filter(v=>v!==null));
  rows.push({key,label:f({pzz:[]})[1],status:u.size>1?'Расхождение — ручная сверка':u.size===1?'Есть сведения — проверить':'Нет данных',values:a});
 }return rows;
}
function zoneCard(s,p,base){if(!p||!base)return base;const all=cards(s,p.cad,p.region);if(all.length<2)return base;
 // Show every text record; force review by using proof-incomplete marker recognized by existing Zone57.
 const zs=unique(all.flatMap(c=>c.zones||[]).map(z=>({...z,status:'Источник не сверен',amount:null})));
 return {...base,channel:'nspd',coverageIncomplete:true,zones:zs};
}
const api={cards,validate,merge,capture,compare,zoneCard,label};if(node)module.exports=api;else root.Sources75=api;
})(globalThis);
