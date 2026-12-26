/* Work79: read-only projection of the existing calculation and readiness engines. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Work79Engine=api})(globalThis,function(root){
'use strict';
const node=typeof module==='object',dep=(file,global)=>node?require('./'+file):root[global];
const copy=x=>JSON.parse(JSON.stringify(x)),n=x=>Number.isFinite(x)&&x>=0?x:null;
const statusOrder={red:0,yellow:1,green:2};
const metricKeys=['apartments','area','sales','residentialGross','aboveLessCommercial','population','gfa','footprint','commercial','floors','kz','limit:kz','kpd','limit:kpd','need:parking','need:green','need:kids','need:sport','need:school','need:doo'];
const netLabels={power:'Электроснабжение',water:'Водоснабжение',sewer:'Бытовые стоки',heat:'Теплоснабжение',rain:'Ливневая канализация',fire:'Пожаротушение',gas:'Газоснабжение',tel:'Связь'};
const safe=(fn,fallback)=>{try{return fn()??fallback}catch{return fallback}};
const find=(stage,id)=>[...stage.items,...stage.outputs,...stage.optional].find(x=>x.id===id);
const need=(row,intent)=>row.status==='red'||row.status==='yellow'&&!!row.action&&
 (row.value==null||intent==='confirmed'||['reg','geometry','net-ref','tep-source'].includes(row.id));
function geometry(s,plot){
 const unavailable=(detail,status='yellow')=>({available:false,status,detail,action:'go-map30',actionLabel:'Открыть карту',polys:null});
 if(!plot.cad||plot.area==null)return unavailable('Укажите единый кадастровый номер и площадь участка; проверенная карта пока не доступна.',plot.status==='red'?'red':'yellow');
 const review=safe(()=>dep('review34-engine','Review34').geometry(s,plot.area),null);
 if(!review?.applied||review.p?.cad!==plot.cad||review.p?.region!==s.opt?.region||plot.cadConflict||plot.areaConflict||plot.sourceConflict)
   return unavailable(review?.reason||'Подтверждённый контур отсутствует или не относится к выбранному участку.',review?.differs||plot.cadConflict||plot.areaConflict||plot.sourceConflict?'red':'yellow');
 const p=review.p;
 if(!p||!Array.isArray(p.polys)||!p.polys.length||/^Учебный контур/i.test(p.source||'')||!safe(()=>dep('map-engine','Map30').valid(p),null))return unavailable('Нельзя показать непроверенную геометрию.', 'red');
 // Keep unmodified coordinates and all rings/holes. No invented latitude,
 // projection or boundaries. No zone classification is copied from raw layers.
 return {available:true,status:'green',detail:review.reason||'Сверка слоёв отмечена специалистом; не подтверждение права на строительство.',action:'go-map30',actionLabel:'Открыть карту',cad:p.cad,area:n(review.g?.land),source:p.source,polys:copy(p.polys),origin:copy(p.origin??null),crs:p.egrnCrs66||null};
}
// Read-only evidence summary: never infer a verified source from a number alone.
function inputEvidence(s,plot){
 const d=dep('land-doc-engine','LandDocs'),g=s.gip?.land||{},find=id=>plot.items.find(x=>x.id===id);
 const describe=(id,key,label,value)=>{
  const row=find(id),record=g.provenance?.[key],problems=plot.cadConflict||plot.areaConflict||plot.sourceConflict;
  if(problems||row?.status==='red')return {id,label,value:value??null,status:'conflict',source:'Сверить контур и документы',mode:'Конфликт / требуется уточнение'};
  if(value==null||value==='')return {id,label,value:null,status:'unknown',source:'Нет данных',mode:'Не определено'};
  if(key&&record&&plot.cad&&record.parcel===plot.cad&&g.cad===plot.cad&&String(record.value)===String(g[key])&&String(g[key])===String(value)&&!safe(()=>d.stale(g,record),true)){
   const src=(record.sources||[]).filter(x=>x&&x.file&&(!x.parcel||x.parcel===plot.cad)).map(x=>String(x.file)+(Number.isSafeInteger(x.page)&&x.page>0?' · стр. '+x.page:''));
   if(src.length){const accepted=typeof record.acceptedAt==='string'&&Number.isFinite(Date.parse(record.acceptedAt));return {id,label,value,status:record.autoRead===true?'auto':accepted?'accepted':'source',source:[...new Set(src)].join('; '),mode:record.autoRead===true?'Извлечено автоматически; оригинал сверить':accepted?'Источник принят; проверка оригинала отдельно':'Источник записан; принятие и оригинал сверить'};}
  }
  return {id,label,value,status:row?.status==='green'?'recorded':'entered',source:row?.origin||'Источник уточнить',mode:row?.status==='green'?'Сверка отмечена специалистом':'Задано; источник уточнить'};
 };
 return [describe('region',null,'Муниципалитет',plot.region),describe('cad','cad','Кадастровый номер',plot.cad),describe('area','land','Площадь ЗУ',plot.area)];
}
function assess(state={},options={}){
 const s=copy(state||{}),focus=dep('focus77-engine','Focus77Engine').assess(s,{intent:options.intent});
 const mode=options.mode==='engineer'?'engineer':'manager',intent=focus.intent,[A,B,C]=focus.stages;
 const pick=k=>find(A,k),r=pick('area'),cad=pick('cad'),reg=pick('reg'),region=pick('region');
 const area=n(r?.value),exactCad=typeof cad?.value==='string'&&/^\d{2}:\d{2}:\d{6,7}:\d{1,12}$/.test(cad.value)&&cad.status!=='red'?cad.value:null;
 const plot={cad:exactCad,area,region:region?.value??null,zone:reg?.value??null,status:A.status,source:r?.origin||'',items:[r,cad,region,reg].filter(Boolean),cadConflict:cad?.status==='red'&&!!cad.value,areaConflict:r?.status==='red',sourceConflict:A.items.some(x=>x.status==='red'&&(x.id.startsWith('src:')||x.id==='context'))};
 plot.metrics=plot.items;
 const project={name:s.opt?.name||'Новый ЖК',cad:plot.cad,area,region:plot.region,source:plot.source};
 const g=geometry(s,plot);plot.contour=g.available?g:null;plot.notice=g.detail;
 const metrics=metricKeys.map(id=>find(B,id)).filter(Boolean);
 // Project sales is a separate explicitly entered Model field, not total
 // apartment area. For the concept the Quick55 area is an estimate already
 // shown once; for factual TEP expose sales only on the original input basis.
 const actual=safe(()=>dep('planning-engine','PlanningEngine').study(s).hasTEP,false);
 if(actual&&!metrics.some(x=>x.id==='sales')){
  const M=dep('model','Model'),a=safe(()=>M.aggregate(s.houses||[],M.options(s),s.shared||{},s.audit||{}),null),sales=n(a?.v?.sales);
  const rec={id:'sales',label:'Реализуемая площадь',value:sales,unit:'м²',origin:'Введённые ТЭП · Model.aggregate',detail:sales===null?'Не указана по всем домам; общая площадь квартир не подставляется.':'Отдельный введённый показатель, методику реализации необходимо сверить.',action:'go-calc',actionLabel:'Открыть ТЭП',...(sales!==null?{status:'yellow'}:{})};
  metrics.splice(Math.max(0,metrics.findIndex(x=>x.id==='area')+1),0,rec);
 }
 const scenarios=focus.scenarios.map(x=>({...x,message:x.detail,available:!!x.action,metrics:x.outputs}));
 const active=Number.isInteger(s.rso32?.active)?s.rso32.active:0;
 const p=s.rso32?.profiles?.[active]||(!s.rso32?dep('rso-engine','RSOEngine').empty():null);
 const netModel=p?safe(()=>dep('net54','Net54').assess(s,p),null):null;
 const networks=Object.entries(netLabels).map(([id,label])=>{
  const rso=find(C,'rso:'+active+':'+id),caseRow=find(C,'case:'+id),passport=find(C,'passport:'+id);
  // A red RSO conflict cannot be erased by an alternative estimate. A
  // fallback scenario or whole-project passport must not be paired with TU
  // for some other input or regime. A valid zero remains zero.
  const row=rso?.status==='red'?rso:[rso,caseRow,passport].find(x=>n(x?.value)!=null)||rso||caseRow||passport;
  const detail=netModel?.rows?.find(x=>x.key===id);
  // A stale calculation is explicitly suppressed by Net54. Readiness may still carry
  // its raw value for diagnostics, but it must not return as current demand.
  const known=row===rso&&detail&&n(detail.calc)===null?null:n(row?.value),sameBasis=!!detail&&row===rso&&(known==null||known===n(detail.calc)&&(!row.unit||row.unit===detail.calcUnit));
  // Net54 already removes stale requests and inapplicable limits. In a
  // conflict do not silently show a previously-confirmed TU as comparable.
  const comparable=sameBasis&&detail.tone==='record'&&row?.status==='green'&&!netModel?.issue;
  const request=sameBasis&&!netModel?.issue?n(detail.request):null;
  const limit=sameBasis&&!netModel?.issue?n(detail.limit):null;
  const na=!!detail?.na;
  const hasTURef=!!detail&&dep('rso-engine','RSOEngine').filled66(detail.limitRef);
  // Receipt never follows the requested value: an actual document is independent.
  const tuReceipt=na?'na':limit!==null&&hasTURef?'received':hasTURef?'review':'missing';
  const status=row?.status|| (detail?.tone==='risk'?'red':'yellow');
  const message=row?.detail||detail?.status||'Нет расчётных данных. Уточнить параметры сети.';
  return {id,label,demand:known,unit:row?.unit||detail?.calcUnit||'',calc:known,calcUnit:row?.unit||detail?.calcUnit||'',
    requested:request,request,requestUnit:sameBasis?detail.requestUnit||'':'',requestedUnit:sameBasis?detail.requestUnit||'':'',
    tu:limit,limit,tuUnit:sameBasis?detail.limitUnit||'':'',limitUnit:sameBasis?detail.limitUnit||'':'',
    calcScope:known===null?'':sameBasis&&detail?.rawStatus==='Расчётный лист для проверки ГИПом'?'calculation':'partial',
    status,tuStatus:comparable?'green':detail?.tone==='risk'?'red':'yellow',comparable,na,tuReceipt,origin:row?.origin||detail?.source?.join?.(' · ')||'Нет расчётной базы',
    source:row?.origin||detail?.source?.join?.(' · ')||'',detail:message+(row&&row!==rso?' Запрос и лимит не переносятся из другого расчёта или контура.':''),scope:row?.scope||p?.label||'Расчётный контур',
    action:row?.action||'go-eng',actionLabel:row?.actionLabel||'Уточнить сеть',...(row?.proNet?{proNet:row.proNet}:{}),...(row?.task71?{task71:row.task71}:{})};
 });
 // Keep all meaningful required questions, not all preliminary known values.
 // Source/field details remain available unchanged for the engineer.
 const allIssues=[],seen=new Set();
 for(const stage of focus.stages)for(const issue of stage.items.filter(x=>need(x,intent))){
  const key=stage.id+'|'+issue.id;
  if(seen.has(key))continue;seen.add(key);allIssues.push({...issue,stage:stage.id,stageLabel:stage.label});
 }
 allIssues.sort((a,b)=>statusOrder[a.status]-statusOrder[b.status]);
 // Distinct action questions, preserving every omitted issue in details.
 const issues=[],used=new Set();
 for(const issue of allIssues){
  const key=[issue.action||issue.id,issue.task71||'',issue.proNet||'',issue.detail].join('|');
  if(used.has(key))continue;used.add(key);if(issues.length<3)issues.push(issue);
 }
 const remainingIssues=allIssues.filter(x=>!issues.includes(x));
 return {mode,intent,project,plot,inputEvidence:inputEvidence(s,plot),geometry:g,metrics,tep:{metrics},scenarios,networks,net:{rows:networks},issues,remainingIssues,allIssues,details:focus.stages,summary:focus.summary,
  hasInput:area!==null,empty:area===null,disclaimer:focus.disclaimer+' Потребность, запрос и лимит ТУ не являются одним показателем. Карта показывается только по единственному применённому проверенному контуру.'};
}
return {assess,netLabels,metricKeys};
});
