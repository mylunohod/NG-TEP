(function(root){
'use strict';
const text=x=>typeof x==='string'?x.trim():'',present=x=>x!=null&&String(x).trim()!=='';
const num=x=>{if(!present(x)||!['number','string'].includes(typeof x))return null;if(typeof x==='string'&&!/^\d+(?:[.,]\d+)?$/.test(x.trim()))return null;const n=Number(String(x).trim().replace(',','.'));return Number.isFinite(n)&&n>=0&&n<=1e12?n:null};
const map=()=>root.Map30||(typeof module==='object'?require('./map-engine.js'):null);
const Z=()=>root.Zone57||(typeof module==='object'?require('./zone57.js'):null);
const zoneOpts=s=>({context:Z().projectContext(s)});
function zones(s,p,coverageReviewed=false){return Z().review(p||null,Z().cardFor(s,p),{...zoneOpts(s),coverageReviewed})}
const defs={
 kz:['Застройка','%', 'max','kz','maxKz','kzMax'],kpd:['Плотность застройки (КПЗ)','м²/м²','max','kpd','maxKpd','kpdMax'],
 floors:['Этажность','эт.','max','floors','maxFloors','floorsMax'],height:['Высота здания','м','max','height','maxHeight','heightMax'],
 green:['Озеленение','м²','min','','','greenMin'],park:['Парковка для проверяемого состава','м/м','min','','',''],
 vri:['Допустимость МКД по ВРИ','','choice','','',''],access:['Подъезд и пожарный проезд','','choice','','',''],
 routes:['Доступность социальной инфраструктуры','','choice','','','']
};
const labels={pass:'Соответствует',fail:'Не соответствует',pending:'Не проверено',na:'Не применимо',conflict:'Не проверено: конфликт'};
const proof=r=>!!(text(r.doc)&&text(r.clause)&&text(r.edition)&&text(r.scope)&&r.decision&&r.decision!=='candidate');
const cad=x=>[...String(x??'').matchAll(/\b\d{2}:\d{2}:\d{1,8}:\d{1,15}\b/g)].map(m=>m[0]);
const context=s=>JSON.stringify(['land67',s.opt?.region||'',s.opt?.scope||'',s.opt?.contour||'',s.opt?.stage||'',cad(s.planning?.site?.cad).sort(),cad(s.gip?.land?.cad).sort(),text(s.planning?.site?.zone),text(s.gip?.land?.zone),
 cad(s.decision35?.land?.main?.cad).sort(),s.decision35?.land?.mode||'',(s.decision35?.land?.parts||[]).map(x=>[text(x.cad),num(x.area)]),num(s.decision35?.land?.main?.area),num(s.gip?.land?.land),num(s.planning?.site?.land),num(s.shared?.land),
 text(s.gip?.land?.gpzu),text(s.gip?.land?.pzz),text(s.planning?.site?.gpzu),text(s.gip?.land?.regStatus),text(s.planning?.site?.regStatus)]);
function regionError(s){
 if(s.opt?.scope==='separate')return '';
 const ids=[s.gip?.land?.cad,s.planning?.site?.demo?'':s.planning?.site?.cad,s.decision35?.land?.main?.cad].filter(present);
 for(const value of ids){
  const found=cad(value);
  if(!found.length)return 'Проверьте кадастровый номер участка.';
  try{for(const id of found)map().number(id,s.opt?.region)}catch{return 'Проверьте формат кадастрового номера и соответствие округа выбранному региону.'}
 }
 return ''
}
const unknown52=v=>/(?:^[-—–?.\s]+$|не\s*(?:определ|установ|извест|утверж|подтверж|указан|задан|примен|действ|выдан|имеет|предусмотр|получен|разработ)|отсутств|сведени[яй]\s+нет|(?:^|\s)нет(?:$|\s)|нет\s*дан|^н\s*[./-]?\s*д\.?$|уточн|ожида|неясн|^б\s*\/\s*н$|unknown|undefined|^null$|^n\/?a$)/i.test(String(v??'').trim());
const conflictCad=s=>{const a=cad(s.planning?.site?.cad),b=cad(s.gip?.land?.cad);return !!regionError(s)||new Set([...a,...b]).size>1};
const statusProof=(s,r)=>proof(r)&&r.context===context(s);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function validate(r){
 if(!r||typeof r!=='object'||Array.isArray(r)||!Array.isArray(r.sources)||r.sources.length>120||!['','none','reviewed'].includes(r.layers??'')||(r.useGeometry!=null&&typeof r.useGeometry!=='boolean')||Object.keys(r).some(k=>!['sources','layers','useGeometry','layerProof','geometryContext','geometryStamp'].includes(k)))throw Error('Повреждён паспорт проверки участка 0.37');
 const fields=['key','value','doc','edition','clause','scope','decision','actual','context'];
 for(const x of r.sources){if(!x||typeof x!=='object'||Array.isArray(x)||!own(defs,x.key)||!['candidate','applies','excluded','na'].includes(x.decision)||Object.keys(x).some(k=>!fields.includes(k)||typeof x[k]!=='string'||x[k].length>700))throw Error('Повреждена строка доказательств 0.37');}
 for(const k of ['layerProof','geometryContext','geometryStamp'])if(r[k]!=null&&(typeof r[k]!=='string'||r[k].length>700))throw Error('Повреждена привязка карты 0.37');
 return r
}
function stamp(v){
 const str=JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
 // Non-security fingerprint, only for detecting changed input revisions.
 let h=0xcbf29ce484222325n;for(let i=0;i<str.length;i++)h=BigInt.asUintN(64,(h^BigInt(str.charCodeAt(i)))*0x100000001b3n);
 return str.length+':'+h.toString(16)
}
const mapStamp=p=>stamp([p.region,p.cad,p.source,p.origin,p.polys,p.zones,p.opt?.setback,p.opt?.stop,p.opt?.limit,p.opt?.floors,p.opt?.kz,p.coverageIncomplete,p.design,...(p.egrnCrs66?[p.egrnCrs66]:[]),...(p.geo60?[p.geo60]:[]),...(p.zone57Records?[p.zone57Records]:[]),...(p.designPolys||p.cad48?[p.designPolys,p.cad48]:[])]);
function geometry(s,land){
 const sa=cad(s.planning?.site?.cad),ga=cad(s.gip?.land?.cad),id=sa[0]||ga[0],r=s.review34||{};
 if(s.opt?.scope==='separate'||[sa,ga].some(xs=>new Set(xs).size>1)||(sa[0]&&ga[0]&&sa[0]!==ga[0]))return {reason:'Разные участки или кадастровые номера. Сводная проверка не заменяет проверку по каждому ЗУ.'};
 if(!id)return {reason:'Укажите кадастровый номер в исходных данных или в документе.'};
 const choices=(s.maps30||[]).filter(p=>p.cad===id&&p.region===s.opt?.region&&!/^Учебный контур/.test(p.source||''));
 if(choices.length!==1)return {reason:'Не найден единственный сохранённый контур по номеру и территории.'};
 const p=choices[0],crsCheck=p.geo60?(typeof module==='object'?require('./geo60.js'):root.Geo60).status(p):null;let g,zone;try{zone=zones(s,p);g=map().geometry(Z().effectiveMap(p,Z().cardFor(s,p),zoneOpts(s)))}catch{return {reason:'Ошибка геометрии. Откройте карту и проверьте контуры.'}}
 const differs=land>0&&Math.abs(g.land-land)>Math.max(1,land*.005);
 const dx=()=>typeof module==='object'?require('./dxf48-engine.js'):root.Dxf48;
 const reviewed=(!p.cad48||dx().checked51(p)&&r.layerProof===p.cad48.reviewProof)&&r.layers==='reviewed'&&!!text(r.layerProof)&&r.geometryContext===context(s)&&r.geometryStamp===mapStamp(p)&&g.unknown<1e-6&&!p.coverageIncomplete&&!zone.blocking&&(!crsCheck||crsCheck.code==='checked');
 return {p,g,zone,crsCheck,differs,reviewed,applied:r.useGeometry===true&&reviewed&&land>0&&!differs,reason:differs?'Площадь по геометрии не совпадает с исходными данными. Автопривязка отключена.':crsCheck&&crsCheck.code!=='checked'?crsCheck.message:p.coverageIncomplete?(p.cad48?'DXF: комплектность слоёв не подтверждена. Сверьте полный набор ограничений и отметьте это в блоке «Сверка слоёв».':'Граница известна, но слои ограничений неполны. Загрузите полный сверенный контур и зоны отдельной картой.'):zone.unresolved?'Не завершена документальная сверка режимов ЗОУИТ ('+zone.unresolved+').':zone.error?'Ошибка реестра ограничений: '+zone.error:reviewed?'Состав слоёв сверён пользователем.':'Полнота и режимы слоёв не подтверждены.'}
}
function records(s,key){
 const d=defs[key],g=s.gip?.land||{},p=s.planning?.site?.demo?{}:s.planning?.site||{},a=s.audit||{},result=[];
 for(const [v,label] of [[p[d[3]],'Концепция'],[g[d[4]],'Паспорт участка'],[a[d[5]],'Аудит ТЭП']])if(present(v))result.push({value:v,doc:label,decision:'candidate'});
 if(key==='kpd'&&['tver','batino'].includes(s.opt?.region)&&['quarter','micro'].includes(s.opt?.contour))result.push({value:s.opt.contour==='quarter'?2.5:1.6,doc:'РНГП · кандидат',clause:'п. 100',decision:'candidate'});
 if(key==='kz'&&s.opt?.region==='yaroslavl'&&['2.5','2.6'].includes(String(a.yaroZh1Vri??'').trim()))result.push({value:String(a.yaroZh1Vri).trim()==='2.5'?50:40,doc:'ПЗЗ Ярославля · кандидат',clause:'ст. 36',decision:'candidate'});
 const pr=g.provenance?.[d[4]];
 for(const x of pr?.sources||[])result.push({value:pr.value,doc:x.file,clause:'стр. '+x.page,edition:'',scope:'Импорт · нужен выбор применимости',decision:'candidate'});
 return result.concat((s.review34?.sources||[]).filter(x=>x.key===key))
}
const sigVal=(x,k)=>{if(defs[k][2]==='choice')return ['yes','no'].includes(text(x))?text(x):null;const n=num(x);return k==='kz'&&n>100||['park','floors'].includes(k)&&!Number.isSafeInteger(n)?null:n};
function reconcile(s,k){
 const sources=records(s,k);
 const live=sources.filter(r=>statusProof(s,r)&&r.decision==='applies'&&sigVal(r.value,k)!==null);
 const excluded=sources.filter(r=>statusProof(s,r)&&r.decision==='excluded');
 const na=sources.filter(r=>statusProof(s,r)&&r.decision==='na');
 const values=sources.filter(r=>r.decision!=='excluded'&&r.decision!=='na'||!statusProof(s,r)).filter(r=>sigVal(r.value,k)!==null&&!excluded.some(x=>matchSource(x,r,k)&&x.doc===r.doc&&(!r.clause||x.clause===r.clause)));
 const unique=[...new Set(values.map(r=>sigVal(r.value,k)))];
 const confirmed=live.filter(r=>values.includes(r));
 return {sources,live:confirmed,na,unique,lim:confirmed.length&&unique.length===1?unique[0]:null};
}
function effective(s,k){
 if(!own(defs,k)||s.opt?.scope==='separate'||conflictCad(s))return null;
 const x=reconcile(s,k);return x.na.length?null:x.lim;
}
function matchSource(x,y,k){
 const a=sigVal(x.value,k),b=sigVal(y.value,k);
 return a!==null&&a===b
}
function matrix(s,d,geo=geometry(s,d.land)){
 const knownFloors=(s.houses||[]).map(h=>num(h.floors));
 const sh=d.view?.shared||{},l=num(sh.long),g=num(sh.short),pub=num(sh.publicActual);
 const parking=s.opt?.scope==='shared'&&Number.isSafeInteger(l)&&Number.isSafeInteger(g)&&(!present(sh.publicActual)||Number.isSafeInteger(pub))?l+g+(pub??0):null;
 const actual={kz:d.kz.current,kpd:d.kpd.current,floors:d.concept?d.selected?.fl:knownFloors.length&&knownFloors.every(x=>Number.isSafeInteger(x)&&x>0)?Math.max(...knownFloors):null,
 green:d.concept?d.selected?.greenArea:num(d.view?.shared?.green),park:d.concept?d.selected?.parking:parking,height:null};
 const items=[];
 for(const [k,[name,unit,cmp]] of Object.entries(defs)){
  const {sources,live,na,unique,lim}=reconcile(s,k);
  const manualFacts=[...new Set(live.map(r=>num(r.actual)).filter(Number.isFinite))];
  const fact=cmp==='choice'?lim:actual[k]??(manualFacts.length===1?manualFacts[0]:null);
  const fallback=unique.length===1?unique[0]:null;
  const delta=num(fact)!==null&&num(lim)!==null?(cmp==='max'?lim-fact:fact-lim):null;
  let code='pending',note='Нужны применимый источник и исходные данные.'; 
  if(cmp!=='choice'&&Number.isFinite(actual[k])&&manualFacts.some(v=>Math.abs(v-actual[k])>1e-7)){code='conflict';note='Расчёт расходится с ручным значением '+manualFacts.join(', ')+'. Показан расчёт. Сверьте исходные данные.'}
  else if(unique.length>1||manualFacts.length>1||na.length&&live.length){code='conflict';note='Сверьте контуры и редакции. Для неприменимого значения укажите основание исключения.'}
  else if(k==='park'&&!d.concept&&lim!=null&&(parking===null||((num(sh.publicNeed)>0||(s.houses||[]).some(h=>num(h.commercial)>0))&&pub===null))){code='pending';note='Сверьте состав. Нужны проектные места по жилью и отдельно по коммерции. Ручной факт не заменяет ТЭП.'}
  else if(conflictCad(s)){code='conflict';note='В исходных данных разные кадастровые номера.'}
  else if(s.opt?.scope==='separate'){note='Проверяйте каждый участок отдельно.'}
  else if(na.length&&!unique.length){code='na';note='По отмеченному основанию пользователя.'}
  else if(cmp==='choice'&&lim){code=lim==='yes'?'pass':'fail';note='По ручной проверке указанного источника.'}
  else if(lim!==null&&delta!=null&&(!d.concept||manualFacts.length===1)){code=delta>=-1e-7?'pass':'fail';note='Проверено по указанным параметрам, не утверждение проекта.'}
  else if(d.concept&&fact!=null){note='Сценарное значение. Не подтверждает соответствие проекта.'}
  if(k==='vri'&&(s.gip?.land?.vri==='prohibited'||geo.p?.opt?.stop)){code=code==='pass'?'conflict':'fail';note='В исходных данных отмечен запрет МКД. Сверьте основание.'}
  if(code==='pass'&&s.planning?.optimization49){code='pending';note='Условный вариант подбора. Требуется проверка проекта.'}
  items.push({key:k,name,unit,cmp,fact,limit:lim??fallback,delta,code,note,sources});
 }
 const landCode=geo.differs?'conflict':geo.reviewed&&geo.g?.design!=null?(geo.g.design-geo.g.fitted>1e-5||geo.g.design>geo.g.land*geo.p.opt.kz/100+1e-5?'fail':geo.g.designOverlap>1e-5?'pending':'pass'):'pending';
 items.push({key:'map',name:'Пятно и слои ограничений',unit:'м²',fact:geo.g?.design,limit:geo.g?.free,delta:null,code:landCode,note:geo.reason,sources:geo.p?[{doc:geo.p.source,clause:geo.p.cad,scope:geo.reviewed?s.review34?.layerProof:'Не подтверждено'}]:[]});
 return items
}
function basis(s,p,c,kind,calc){
 const {mode,point,p:value,basis:b}=c;
 const inputs=Object.fromEntries(Object.entries(c).filter(([k])=>!['stamp34','transfer34','requested34','basis34','check34','docs34'].includes(k)));
 const project=[s.opt,s.shared,s.houses,s.planning?.site,s.gip?.land,s.gip?.normative?.quick,s.review34?.geometryStamp,s.vk31,...(s.input60?[s.input60]:[]),...(s.locks71?[s.locks71]:[])];
 const link=p.scope==='detail'?(s.gip?.normative?.entries||[]).filter(x=>x.name===p.detail):null;
 return stamp(['review67',s.decision35?.land,s.excelId66,p.cad,p.address,p.customer,p.checker,c.check34,kind,project,p.label,p.scope,p.detail,mode,point,value,b,inputs,c.requested34,c.basis34,link,calc&&calc.main?.value,c.transfer34?s.electric:null])
}
function stop51(s){
 const problem=regionError(s);if(problem)return problem;
 const fields=[s.gip?.land,s.planning?.site?.demo?null:s.planning?.site];
 if(fields.some(t=>t?.regStatus==='Градостроительный регламент не установлен'))return 'Градостроительный регламент не установлен. Подбор остановлен.';
 if(fields.some(t=>unknown52(t?.regStatus)||unknown52(t?.zone)||present(t?.regStatus)&&! /^(?:(?:градостроительный\s+)?регламент\s+)?(?:установлен|действует|утвержд[ёе]н|подтвержд[её]н|определ[её]н)[.]?$/i.test(String(t.regStatus).trim())))return 'Регламент не определён. Уточните зону и статус по документу.';
 const v=reconcile(s,'vri');
 const id=cad(s.gip?.land?.cad||s.planning?.site?.cad)[0];
 if((s.maps30||[]).some(p=>id&&p.cad===id&&p.opt?.stop))return 'На карте отмечен запрет МКД.';
 if(v.unique.length>1||v.na.length&&v.live.length)return 'Конфликт источников ВРИ. Сначала сверьте допустимость МКД.';
 if(v.unique.includes('no'))return 'Источник ВРИ указывает запрет МКД. Уточните применимость.';
 return ''
}
const api={zones,zoneOpts,regionError,unknown52,stop51,defs,labels,num,cad,context,geometry,mapStamp,matrix,effective,validate,basis,stamp};
if(typeof module==='object')module.exports=api;else root.Review34=api;
})(typeof window==='undefined'?globalThis:window);
