/* One domain result feeds the decision screen, print and workbook. */
(function(root){
'use strict';
const known=Number.isFinite, nonempty=v=>v!=null&&String(v).trim()!=='';
function parking(s,m,base,verified){
 const {c,v,issues}=m, tv=Regional.tver(s.opt), a=s.audit||{}, single=s.opt.scope!=='separate';
 const na=v.commercial===0&&[v.publicNeed,v.publicActual,v.publicIn].every(t=>t==null||t===0);
 const total=c.total, project=c.project, scope=c.kind==='long'?'Только длительные':c.l==null&&c.g!=null?'Всего, гостевые включены':c.l==null?'Всего по жилью':'Длительные + гостевые';
 const checks=m.checks.filter(row=>!na||!['publicActual','publicIn'].includes(row.key));
 const missing=[],short=[],conflicts=[];
 for(const r of checks){
  const k=(r.plot?r.plot+' · ':'')+r.label;
  if(!known(r.actual))missing.push(k);
  else if(r.diff<0&&!r.targetOnly)short.push(k+' ('+r.diff+')');
  else if(r.diff<0&&r.targetOnly)missing.push(k+' · ниже рекомендации, не доказанное нарушение');
 }
 if(!known(total)||!known(project))missing.push('Расчёт и проект по жилью');
 if(v.commercial>0&&v.publicNeed===0&&!nonempty(a.publicRef))missing.push('Обосновать нулевую потребность коммерции');
 if(v.commercial==null)missing.push('Площадь коммерции либо явный ноль');
 if(!na&&(v.publicNeed==null||v.publicActual==null||!nonempty(a.publicRef)))missing.push('Расчёт коммерции по назначению и его основание');
 if(s.opt.region==='saratov'&&s.opt.stage==='pd'&&s.opt.sarMode!=='dpt')missing.push('Сверить состав мест хранения по МНГП табл. 5 отдельно от общего минимума РНГП; подтвердить размещение в ЗУ (150 м).');
 if(s.opt.region==='yaroslavl'&&c.pop==null)missing.push('Местный показатель требует численности населения');
 if(!single)missing.push('Сверка каждого ЗУ отдельно');
 if(s.decision35?.mainParkingDraft)missing.push('Сохранить черновик ведомости');
 if((s.decision35?.parks||[]).some(p=>!nonempty(p.source)||Decision35Core.places(p.value)==null||(nonempty(p.reserve)&&Decision35Core.places(p.reserve)==null)))missing.push('Завершить все строки источников');
 if(tv){
  if(single)for(const [key,inside,label] of [['long','longIn','длительных'],['short','shortIn','гостевых'],['publicActual','publicIn','приобъектных']]){
   if(known(v[key])&&known(v[inside])&&v[inside]*2<v[key])missing.push('В ЗУ меньше половины проектных '+label+'. Уточните базу проверки.');
  }
  const op=Model.fieldValue('short',a.openGuest);
  if(v.short>0){if(op==null)missing.push('Число открытых гостевых');else if(op<v.short)short.push('Открытые гостевые ('+(op-v.short)+')')}
  if(s.opt.reduction==='confirmed'&&!nonempty(a.reductionRef36))missing.push('Основание снижения');
  for(const [k,lim] of [['long',500],['short',200],['public',200]]){
   const f=v[k==='public'?'publicActual':k],on=v[k+'In'];
   if(known(f)&&known(on)&&f>on){
    const walk=Model.fieldValue('area',a[k+'Walk']);
    if(walk==null||!nonempty(a.outsidePpt))missing.push('ППТ и длина пути вне ЗУ');
    else if(walk>lim)short.push('Путь вне ЗУ превышает '+lim+' м');
   }
  }
 }
 if(s.opt.region==='cherepovets'&&s.opt.stage==='pd'&&known(c.insideProject)&&project>c.insideProject&&!nonempty(a.outsidePpt))missing.push('Основание размещения вне ЗУ и пешеходный путь');
 if(issues.length)missing.push(...issues);
 const selected=(s.decision35?.parks||[]).filter(p=>nonempty(p.source)&&Decision35Core.places(p.value)!=null);
 const scopes=selected.map(p=>['all','housing','long','unknown'].includes(p.scope)?p.scope:'unknown');
 const facts=base.facts.map((r,i)=>({...r,scope:scopes[i]}));
 const actualTotal=Decision35Core.sum([v.long,v.short,na?0:v.publicActual]);
 const overlap=base.overlap||new Set(scopes).size>1;
 const inconsistent=facts.some(r=>{const target=({housing:Decision35Core.sum([v.long,v.short]),all:actualTotal,long:v.long})[r.scope];return known(target)&&target!==r.value});
 if(scopes.includes('unknown'))missing.push('Уточнить состав ведомости');
 if(overlap||inconsistent)conflicts.push('Несопоставимые ведомости или расхождение с проектом');
 if(c.kind==='long'&&scopes.includes('all')&&actualTotal==null)missing.push('Разбивка общего количества по видам');
 const state=conflicts.length?'conflict':short.length?'short':missing.length?'missing':verified?'confirmed':'estimate';
 const needTotal=total==null||(!na&&v.publicNeed==null)||c.kind==='long'?null:total+(na?0:v.publicNeed);
 return {...base,actualTotal,needTotal,scope,project,total,checks,na,overlap,inconsistent,facts,state,missing:[...new Set(missing)],short,conflicts};
}
function signature(s){
 const d=s.decision35||{}, p=s.planning||{};
 const pick=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o?.[k]??null]));
 const o={...initial().opt,...s.opt};
 return Review34.stamp([['vladimir','saratov'].includes(s.opt.region)?'0.39-norm':s.opt.region==='nn'?'0.38-NN':'0.37',o,s.houses.map(h=>({...pick(h,[...Model.fields,'name','method','floors']),mix:h.method==='mix'?h.mix:null})),pick(s.shared,Model.fields),d.land,d.register37||{},d.parks||[],d.mainParkingDraft||null,
 s.audit,d.tepSource||"",Object.values(d.checks||{}).map(r=>[r.src||"",r.note||""]),s.gip?.land,s.gip?.normative?.limits,s.gip?.normative?.quick,p.site,s.review34,(s.maps30||[]).map(Review34.mapStamp),s.rso32?.profiles,s.electric,s.vk31,...(s.input60?[s.input60]:[]),...(s.power60?[s.power60]:[]),...(s.parcels46?.length?[s.parcels46]:[]),...(s.locks71?[s.locks71]:[]),...(s.norm72?[s.norm72]:[])]);
}
function invalidate(s){
 const d=s.decision35;if(!d||(!d.adviceStamp&&!Object.values(d.checks||{}).some(p=>p.stamp)))return;
 const mark=signature(s);
 for(const p of Object.values(d.checks||{}))if(p.stamp&&p.stamp!==mark)p.stamp='expired';
 if(d.adviceStamp&&d.adviceStamp!==mark)d.adviceStamp='expired';
}
const round=x=>Math.round(x*100)/100;
function landCheck(s,land){
 const hits=(s.maps30||[]).filter(p=>p.cad===land.main.cad&&p.region===s.opt.region);
 if(hits.length!==1)return null;
 try{const p=hits[0],g=Map30.geometry(p);return {cad:p.cad,area:round(g.land),delta:land.main.area!=null?round(g.land-land.main.area):null,source:p.source,zones:p.zones.map((z,i)=>({name:z.name,mode:z.mode,area:round(g.areas[i])}))}}catch{return null}
}
function amenities(m){
 const {v,c}=m;
 const rows=[['Озеленение','vegetation','green'],['Детские площадки','kids'],['Спортивные площадки','sport'],['Отдых','rest'],['Хозяйственные площадки','utility'],['Детские сады','doo'],['Школы','school']].map(([label,key,field=key])=>{
 const target=c[key],fact=v[field];return {label,target,fact,unit:['doo','school'].includes(key)?'мест':'м²',conditional:key==='vegetation'&&!!c.vegetationHighRise,delta:known(target)&&known(fact)?round(fact-target):null}});
 const gaps=rows.filter(r=>r.delta<0&&!r.conditional),unseen=rows.filter(r=>r.delta==null||r.conditional);
 return {rows,gaps,unseen,state:gaps.length?'short':unseen.length||m.issues?.some(x=>x.startsWith('Нормативы ЗУ:')&&x.includes('не применяется'))?'missing':'confirmed',
 detail:gaps.map(r=>r.label+' '+r.fact+' из '+round(r.target)+' '+r.unit+' (−'+Math.abs(r.delta)+' '+r.unit+')').join('. ')+(gaps.length?'. ':'')+ (rows.some(x=>x.conditional)?'Озеленение >17 эт.: 6 м²/чел — условный ориентир, пп.94,106 РНГП (ред. 29.10.2026); применимость подтвердить. ':'')+(unseen.length?'Без полной пары значений или подтверждённой области применения — '+unseen.length+'. ':'')+(unseen.length||gaps.length?'Сверить состав площадей и доступность.':'Ориентиры выполнены арифметически. Доступность проверяется в матрице.')};
}
root.Control36={parking,signature,invalidate,landCheck,amenities};
})(globalThis);
