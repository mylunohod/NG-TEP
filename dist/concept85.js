/* Detached preliminary calculation snapshot from a genuine geometry plan.
 * This module never writes the project or substitutes a conceptual apartment area
 * for verified realizable area. Full RSO submissions and total cost remain unknown.
 */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Concept85=api})(globalThis,function(root){
'use strict';
const node=typeof module==='object',d=(n,g)=>node?require('./'+n):root[g];
const C=()=>d('concept796-engine','Concept796'),Q=()=>d('quarter800-engine','Quarter800'),E=()=>d('engineering-engine','Engineering19'),G=()=>d('gip-engine','GIPEngine'),M=()=>d('model','Model'),R=()=>d('regional','Regional'),P=()=>d('planning-engine','PlanningEngine'),EC=()=>d('economy75','Economy75');
const known=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=Number.MAX_SAFE_INTEGER;
const number=x=>known(x)?x:null,integer=x=>Number.isSafeInteger(x)&&x>=0?x:null,copy=x=>JSON.parse(JSON.stringify(x));
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.freeze(x);for(const v of Object.values(x))freeze(v)}return x;};
const txt=x=>typeof x==='string'&&x.trim()!=='',esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=x=>typeof x==='number'&&Number.isFinite(x)?x.toLocaleString('ru-RU',{maximumFractionDigits:2}):'—';
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const ids=['land','free','buildings','footprint','gfa','housing','apartments','people','commercial','sales','kz','kzLimit','kpd','kpdLimit','road','roadCount','approach','parking','mgn','green','kids','sport','other','used','unused','norm:parking','norm:doo','norm:school','norm:green','norm:vegetation','norm:kids','norm:sport','deficit:parking','deficit:mgn','deficit:green','deficit:kids','deficit:sport','deficit:other','normGap:parking','normGap:green','normGap:vegetation','normGap:kids','normGap:sport','priority:coverage'];
const labels={'land':'Земельный участок','footprint':'Пятно зданий','gfa':'Надземная площадь','housing':'Оценочная площадь квартир','apartments':'Оценка числа квартир','people':'Оценка жителей','commercial':'Оценочная площадь коммерции','sales':'Реализуемая площадь (не подтверждена)','parking':'Наземные места','norm:parking':'Расчётная потребность парковок','normGap:parking':'Не покрыто наземными местами','green':'Размещённое озеленение'};
function basisFor(project,demo){
 const q=project?.gip?.normative?.quick||{},region=demo?null:project?.opt?.region,profile=demo?null:R().profiles[region];
 // No silent fallback to Tver and no hidden default water profile in a real project.
 const waterProfile=demo?'long':(typeof q.waterProfile==='string'&&Object.hasOwn(G().waterProfiles,q.waterProfile)?q.waterProfile:null);
 const stove=!demo&&['electric','gas','lpg'].includes(q.stove)&&project?.input60?.stoveDeclared===q.stove?q.stove:null;
 const groups=!demo&&/^\d+$/.test(String(q.passportGroups??''))&&+q.passportGroups>=1&&+q.passportGroups<=100?+q.passportGroups:null;
 const rate=n=>{if(typeof n==='string'&&n.trim()!=='')n=Number(n.trim().replace(',','.'));return known(n)&&n>0?n:null;};
 const heatRate=!demo&&q.analog==='yes'?rate(q.heatRate):null,commerceRate=!demo&&q.analog==='yes'?rate(q.commerceRate):null;
 return {demo,region:profile?.region||null,regionKey:profile?region:null,regionalReference:profile?.doc||null,waterProfile,waterLabel:waterProfile?G().waterProfiles[waterProfile].label:null,stove,groups,heatRate,commerceRate,
   waterBasis:demo?'Учебный профиль (ЦГВС, ванна; не фактические данные).':waterProfile?'Профиль из исходного раздела «Сети и ТУ»; применение к объекту требует сверки.':'В исходных нет профиля жилого водопотребления.',
   electricBasis:stove&&groups?'Подтверждённый тип плит из исходных и заданное число условных вводов; не схема ЭОМ.':'Требуется исходное подтверждение типа плит и число условных вводов.'};
}
function loadRows(q,b,project){
 const region=b.region||'',city=b.regionKey||'',opt=b.regionKey?M().options(project,project.opt||{}):{},people=q.people>0?q.people:null,apt=q.apartments>0?q.apartments:null;
 // Only one synthetic aggregate for the water/analog comparison. For electrical
 // loading, use the existing quick() equal-group convention only if a common
 // conditional grouping was selected in the source; never infer actual feeders
 // from the building count or copy TUs from the previous TEP.
 const house={name:'Расчётная концепция',apartments:apt,area:q.housing,population:people,commercial:q.commercial},cfg={population:'project',waterProfile:b.waterProfile||'',stove:b.stove||'',analog:b.heatRate||b.commerceRate?'yes':'no',heatRate:b.heatRate??'',commerceRate:b.commerceRate??''};
 const calc=E().quick([house],opt,cfg,region,city),tot=calc.totals,defs=Object.fromEntries(calc.defs.map(x=>[x[0],x]));
 let electricity=null;
 if(b.groups&&b.stove&&apt&&apt>=b.groups&&q.housing>0&&b.regionKey){
  const k=Math.floor(apt/b.groups),r=apt%b.groups;
  const hs=Array.from({length:b.groups},(_,i)=>{const a=k+(i<r?1:0);return {name:'Условный ввод '+(i+1),apartments:a,area:q.housing*a/apt};});
  electricity=number(E().quick(hs,opt,{...cfg,waterProfile:''},region,city).totals.elec);
 }
 const row=(id,label,unit,value,note,source)=>({id,label,unit,value:number(value),status:known(value)?'preliminary':'unknown',note,source});
 const waterOK=!!b.waterProfile&&(b.demo||!!b.regionKey)&&!!people;
 const water=(id,label,unit,note)=>row(id,label,unit,waterOK?tot[id]:null,note,defs[id]?.[3]||'Исходный профиль не задан');
 return [
  row('elec','ЭОМ · квартирный ориентир','кВт',electricity,b.electricBasis+' Без коммерции, лифтов и общедомового оборудования; не итоговый ввод.',defs.elec?.[3]||''),
  water('water','Вода · жилая часть','м³/сут',b.waterBasis),
  water('hot','ГВС · жилая часть','м³/сут',b.waterBasis+' Не внешний ввод.'),
  water('sewer','К1 · жилая часть','м³/сут','Условно равно жилому водопотреблению; не весь ЖК.'),
  water('hour','Вода · оценочный максимум часа','м³/ч','Ориентировочная жилая составляющая; не секундный расход.'),
  row('heat','ОВ · ориентир по площади квартир','кВт',b.heatRate?tot.heat:null,'Только при введённой общей ставке-аналоге, не итоговая нагрузка.',b.heatRate?defs.heat?.[3]:'Не подтверждён аналог'),
  row('commerce','ЭОМ · ориентир коммерции','кВт',b.commerceRate&&q.commercial!==null?tot.commerce:null,'Отдельный ориентир, не смешанный ввод.',b.commerceRate?defs.commerce?.[3]:'Не подтверждён аналог'),
  row('rso:electric','Электроснабжение · полный ввод','кВт',null,'Нужна реальная схема и общедомовое оборудование.',''),
  row('rso:water','Водоснабжение · общий секундный расход','л/с',null,'Нужны приборы, одновременность и все потребители.',''),
  row('rso:sewer','Канализация · общий секундный расход','л/с',null,'Нужна полная схема системы.',''),
  row('rso:heat','Теплоснабжение · полный ввод','кВт',null,'Нужны теплопотери, вентиляция, ГВС и схема источника.',''),
  row('rso:gas','Газоснабжение','м³/ч',null,'Нужна подтверждённая схема и паспортное оборудование.',''),
  row('rso:rain','Ливневая канализация','л/с',null,'Нужны покрытия, водосборы и расчёт осадков.',''),
  row('rso:connection','Связь','',null,'Не определена схема и ёмкость.',''),
  row('rso:fire','Пожаротушение','л/с',null,'Нужны подтверждённые характеристики здания и схема пожарных сетей.','')
 ];
}
const comparison89Labels={footprint:'Пятно зданий',gfa:'Надземная площадь для КПЗ',housing:'Площадь квартир',apartments:'Квартиры',green:'Озеленение',sales:'Реализуемая площадь жилья'};
function reconcile89(confirmed,quantities,buildings,rate){
 const rows=Object.entries(comparison89Labels).map(([id,label])=>{
  const reference=number(confirmed.values[id]),actual=number(quantities[id]),delta=reference!==null&&actual!==null?actual-reference:null,units=id==='apartments'?'шт.':'м²',source=confirmed.details[id]||{};
  const arithmetic={footprint:'Сумма пятен '+buildings.length+' корпусов; сверить число и размеры корпусов, границы учёта.',gfa:'Сумма пятен × этажность каждого корпуса; сверить этажи и определение учитываемой надземной площади.',housing:'Надземная площадь × принятая доля квартир; сверить долю и состав площади квартир, не площади реализации.',apartments:'Оценка площади квартир / средняя площадь с округлением; сверить квартирографию.',green:'Только геометрически размещённое озеленение; сверить состав и границы учтённой площади ПЗУ.',sales:'Для эскиза не определена; нужны площади реализации с коэффициентами.'}[id];
  return {id,label,units,reference,actual,delta,relative:delta!==null&&reference>0?100*delta/reference:null,status:delta===null?'unknown':Math.abs(delta)<(id==='apartments'?0.5:0.005)?'same':'different',pzu:source.status==='confirmed'&&source.pzu===source.houseCount,sourceStatus:source.status||'unknown',reason:reference===null?source.reason||'Нет подтверждённого источника.':arithmetic};
 });
 const h=rows.find(x=>x.id==='housing'),sensitivity=number(rate)!==null&&h.delta!==null&&Number.isFinite(rate*h.delta)?rate*h.delta:null;
 return {rows,matched:rows.filter(r=>r.status==='same').length,different:rows.filter(r=>r.status==='different').length,unknown:rows.filter(r=>r.status==='unknown').length,housingSensitivityDelta:sensitivity,rate:number(rate)};
}
function reconcileHTML(snapshot){
 const rec=snapshot.scenarios[snapshot.selected].reconciliation89;if(!rec)return '';
 const fmtDelta=x=>x===null?'—':(x>0?'+':'')+fmt(x);
 return '<p>Сверено: '+rec.matched+'; отличаются: '+rec.different+'; нет сопоставимых данных: '+rec.unknown+'. Отклонения от принятого ПЗУ/ТЭП не являются нарушением норм.</p><div class="q800table" tabindex="0" role="region" aria-label="Сверка с принятыми ПЗУ и ТЭП"><table><thead><tr><th>Показатель</th><th>Источник</th><th>Эскиз</th><th>Разница</th></tr></thead><tbody>'+rec.rows.map(r=>'<tr data-c89-row="'+esc(r.id)+'"><th scope="row">'+esc(r.label)+' · '+esc(r.units)+'<small>'+esc(r.reason)+'</small></th><td>'+fmt(r.reference)+(r.sourceStatus==='confirmed'?'<small>'+(r.pzu?'ПЗУ принято':'ТЭП принято')+'</small>':'')+'</td><td>'+fmt(r.actual)+'</td><td>'+fmtDelta(r.delta)+(r.relative!==null?'<small>'+fmtDelta(r.relative)+'%</small>':'')+'</td></tr>').join('')+'</tbody></table></div><p>Разница чувствительности по площади квартир × общая сверенная ставка: '+fmtDelta(rec.housingSensitivityDelta)+' ₽. Не бюджет и не разница реализуемой площади; ставка не является независимым критерием от площади.</p>';
}
// Executive comparison: all values are from the same existing snapshot. Never
// convert estimated apartment area into saleable area or transfer a real TEP budget to draft geometry.
function executive89(scenarios,index,baseline=null,demo=false){
 const eligible=scenarios.filter(s=>!demo&&!s.conditional&&s.geometry?.status==='checked'&&s.goals?.deficit===0&&s.goals?.unknown===0&&s.placementCheck?.unknownM2===0&&s.placementCheck?.missingApproaches===0&&s.normativeLimits?.evidenceCount>0);
 const pick=(key,sign)=>{
  const candidates=eligible.filter(s=>known(key(s)));
  if(!candidates.length||candidates.length!==eligible.length)return null;
  const best=candidates.slice().sort((a,b)=>sign*(key(a)-key(b))||a.index-b.index)[0];
  return {index:best.index,value:key(best),ties:candidates.filter(s=>Math.abs(key(s)-key(best))<.005).map(s=>s.index)};
 };
 const sameRate=eligible.length&&eligible.every(s=>known(s.cost?.rate)&&s.cost.rate>0&&s.cost.rate===eligible[0].cost.rate);
 return {selected:index,eligible:eligible.map(s=>s.index),housingLeader:pick(s=>s.quantities?.housing,-1),costSensitivityLeader:sameRate?pick(s=>s.cost?.housingEstimate,1):null,financialLeader:null,baseline,
 reason:demo?'Учебные исходные: без инвестиционных рекомендаций.':!eligible.length?'Нет вариантов, прошедших одновременно геометрию, все заданные цели и проверку известных ограничений.':'Реализуемые площади и полный бюджет эскизов не подтверждены. Финансовый лидер не определён.'};
}
function sourceEconomy89(project,confirmed,demo){
 if(demo)return null;
 try{
  const e=EC().model(project),d=P().study(project),i=d.idx??1,q=e.q[i],c=e.d.cases[i],r=e.results[i];
  // Actual reviewed TEP only: concept price cases may use an apartment proxy.
  if(!d.hasTEP||e.stale||!e.d.reviewedAt||!q||!c||!r||r.blocked||!txt(c.source)||!known(confirmed.values.sales)||q.housing!==confirmed.values.sales||!known(r.rev)||!known(r.cost)||!Number.isFinite(r.profit)||!known(c.priceHousing)||c.priceHousing<=0||r.mode==='realizable'&&!r.housingCompositionKnown||r.issues?.length)return null;
  return {revenue:r.rev,cost:r.cost,balance:r.profit,caseIndex:i,note:'Только сверенный исходный ТЭП; не переносится на варианты эскиза.'};
 }catch(_){return null;}
}
function executiveHTML(snapshot){
 const e=snapshot.executive89;if(!e)return '';
 const lead=(l,v,u,note='')=>'<article><small>'+esc(l)+'</small><b>'+(v?'Вариант '+(v.index+1)+(v.ties.length>1?' (равные: '+v.ties.map(i=>i+1).join(', ')+')':''):'—')+'</b><small>'+(v?fmt(v.value)+' '+esc(u):'Нет сопоставимых данных')+'</small>'+(note?'<small>'+esc(note)+'</small>':'')+'</article>';
 return '<section data-c89-executive aria-label="Итог руководителя"><h5>Что выбрать предварительно</h5><p><strong>Прибыль пока не сравнить: нет подтверждённой реализуемой площади и полного бюджета.</strong></p><div class="q800metrics">'+lead('Больше площадь квартир',e.housingLeader,'м²')+lead('Меньше условные затраты',e.costSensitivityLeader,'₽','По общей ставке, не полная смета')+'</div><p>'+(snapshot.demo?'Учебный пример. ':!e.eligible.length?'Нет подходящих вариантов по всем заданным целям. ':'')+'Проверено по заданным целям и геометрии: '+e.eligible.length+' из '+snapshot.scenarios.length+'. Не подтверждение норм. Условные затраты не означают прибыль.</p>'+(e.baseline?'<p>Исходный ТЭП (отдельно): выручка '+fmt(e.baseline.revenue)+' ₽; затраты '+fmt(e.baseline.cost)+' ₽; расчётная разница '+fmt(e.baseline.balance)+' ₽. Не переносится на эскизы.</p>':'')+'</section>';
}
function build(plan,project,{quarter=false,index=0}={}){
 const engine=quarter?Q():C(),base=quarter?plan?.basePlan:plan;
 need(plan&&engine.valid(plan,project),'Эскиз устарел или сформирован вне текущего проекта. Постройте заново.');
 need(Number.isInteger(index)&&index>=0&&index<plan.result.variants.length,'Выберите существующий вариант.');
 const b=basisFor(project,plan.demo),o=plan.result.o||{};
 b.geometry={housingShare:number(o.eff),avgApartment:number(o.avg),peoplePerApartment:number(o.people),commercialShare:number(o.commercial),dimensionsConfirmed:plan.input?.confirmed===true};
 const current=plan.demo?null:P().study(project||{}),target=current?.selected;
 const targetOK=target&&!target.error&&!current.contextError&&!current.areaError&&target.q>0;
 const sourceTarget=targetOK?{footprint:number(target.footprint),gfa:number(target.gfa),housing:number(target.area),apartments:integer(target.q),parking:integer(target.surface),green:number(target.greenArea)}:null;
 // Economy basis is independently reviewed for common scenarios by the original engine.
 // Recheck the *current* project: the geometry validity stamp need not contain every economy field.
 const confirmed=plan.demo?{values:{},details:{}}:C().confirmedTargets(project);
 const freshBudget=plan.demo?{basis:null,reason:'Учебный пример: ставки отсутствуют.'}:C().budgetStatus(project,false);
 const scenarios=plan.result.variants.map((_,i)=>{
  const scene=engine.scene(plan,i),metrics={};
  // Separate check of actual geometry. It is not a legal review or an
  // assertion that the user-supplied target programme is satisfied.
  let geometry={status:'unknown',errors:0,unknown:1};
  try{const a=d('concept86','Concept86').audit(scene,plan.context?.lock||plan.basePlan?.context?.lock||{});geometry={status:a.errors.length?'conflict':a.eligible?'checked':'unknown',errors:a.errors.length,unknown:a.unknown.length};}catch(_){}
  const goalDeficits=Object.values(scene.deficits||{}),goals={deficit:goalDeficits.filter(x=>known(x)&&x>1e-6).length,unknown:goalDeficits.filter(x=>!known(x)).length};
  for(const m of scene.metrics||[])if(ids.includes(m.id))metrics[m.id]={value:number(m.value),label:labels[m.id]||m.label,unit:m.unit||'',status:m.status==='deficit'?'deficit':known(m.value)?'preliminary':'unknown',detail:m.detail||''};
  const metric=id=>scene.metrics?.find(m=>m.id===id)?.value??null;const placementCheck={unknownM2:number(metric('priority:checkOccupied')),missingApproaches:quarter&&known(metric('approach'))&&known(metric('buildings'))?Math.max(0,metric('buildings')-metric('approach')):null};
  const get=id=>metrics[id]?.value??null,quantities={land:get('land'),footprint:get('footprint'),gfa:get('gfa'),housing:get('housing'),apartments:integer(get('apartments')),people:integer(get('people')),commercial:get('commercial'),parking:integer(get('parking')),green:get('green'),sales:null};
  // This is apartment floor area × reviewed common rate, not full cost or a
  // realizable-area calculation. Use Economy75's guarded multiplication path,
  // but keep its realizable basis false in the returned conceptual projection.
  const budget=freshBudget.basis,est=budget&&quantities.housing!==null?EC().calc({housing:quantities.housing,commercial:null,gfa:null,parking:null,land:null},budget).housingEstimate:null;
  const cost={housingEstimate:number(est),fullCost:null,rate:budget?number(budget.realizableRate):null,note:budget?'Явно разрешённая пользователем условная чувствительность: площадь квартир × сверенная единая итоговая ставка на реализуемый м². Площади не тождественны: это чувствительность, не бюджет проекта.':freshBudget.reason||'Нужна общая сверенная ставка.'};
  const deltas=sourceTarget?Object.fromEntries(Object.keys(sourceTarget).map(k=>[k,known(sourceTarget[k])&&known(quantities[k])?quantities[k]-sourceTarget[k]:null])):null;
  // Do not expose source paths, parcel numbers or contract/price notes in a
  // detachable discussion document. Detailed source citations remain in the
  // live scene; this snapshot has only a safe trace to which module and inputs.
  const buildings=scene.objects.filter(o=>o.kind==='building').map((o,j)=>({index:j+1,floors:o.floors,footprint:number(o.footprint),gross:number(o.gross),dimensions:{w:number(o.box?.w),h:number(o.box?.h)}}));
  return {index:i,quantities,metrics,engineering:loadRows(quantities,b,project),cost,deltas,geometry,goals,placementCheck,buildings,reconciliation89:reconcile89(confirmed,quantities,buildings,cost.rate),
   normativeLimits:{evidenceCount:(scene.normativeEvidence||[]).length,sourceMode:scene.demo?'Учебные ограничения':scene.conditional?'Исторический ГПЗУ, условно':'Матрица применимых ограничений исходного эскиза',rows:scene.limits?.rows?scene.limits.rows.map(r=>({floor:integer(r.floor),kz:number(r.kz),kpd:number(r.kpd),exact:!!r.exact})):[{floor:integer(scene.floors),kz:get('kzLimit'),kpd:get('kpdLimit'),exact:!!plan.result.o?.row}]},
   conditional:!!scene.conditional,focus:scene.variantFocus||'',warningCount:(scene.warnings||[]).length};
 });
 return freeze({kind:'ng-tep-concept85',selected:index,preliminary:true,demo:plan.demo,conditional:plan.conditional,basis:b,sourceTarget,scenarios,comparison:compare(scenarios,index),executive89:executive89(scenarios,index,sourceEconomy89(project,confirmed,plan.demo),plan.demo),
  warnings:['Самостоятельный предварительный расчёт от выбранной геометрии. Исходные ТЭП, РСО и экономика проекта не изменены.',
   'Площади квартир, число квартир и жители расчётные; реализуемая площадь не подтверждена. Цели и фактически размещённые элементы не заменяют нормы.',
   'Расчётные инженерные ориентиры относятся только к указанным составляющим; полные нагрузки и ТУ не перенесены.',
   ...(plan.conditional?['Исторический ГПЗУ: компоновка условная, применимость действующих нормативов не подтверждена.']:[]),
   ...(plan.demo?['Учебные исходные: не фактический объект.']:[])]});
}
// Compare the same physical quantities against the active draft, never
// substitute unknown sales or full engineering costs with calculated proxies.
// Differences retain their own units and carry no 'good/bad' semantics.
// This uses the same snapshot as the detailed table; no second calculation.
function compare(scenarios,index){
 const qty=(s,k)=>s.quantities?.[k],met=(s,k)=>s.metrics?.[k]?.value,eng=(s,k)=>s.engineering?.find(r=>r.id===k)?.value;
 const defs=[
  ['housing','Площадь квартир (оценка)','м²',s=>qty(s,'housing')],
  ['commercial','Коммерция (оценка)','м²',s=>qty(s,'commercial')],
  ['sales','Реализуемая площадь','м²',s=>qty(s,'sales')],
  ['parking','Наземные места','м/м',s=>qty(s,'parking')],
  ['green','Озеленение размещено','м²',s=>qty(s,'green')],
  ['goals','Выполнение заданных целей','%',s=>met(s,'priority:coverage')],
  ['housingEstimate','Чувствительность стоимости жилья','₽',s=>s.cost?.housingEstimate],
  ['fullCost','Полная стоимость проекта','₽',s=>s.cost?.fullCost],
  ['water','Вода · жилая часть','м³/сут',s=>eng(s,'water')],
  ['elec','ЭОМ · квартиры','кВт',s=>eng(s,'elec')],
  ['heat','ОВ · ориентир по площади квартир','кВт',s=>eng(s,'heat')]
 ];
 const rows=defs.map(([id,label,unit,get])=>{
  const base=number(get(scenarios[index]));
  return {id,label,unit,values:scenarios.map(s=>{const value=number(get(s));return {value,delta:base!==null&&value!==null?value-base:null};})};
 });
 return {base:index,rows};
}
function overview(snapshot,open=true){
 const c=snapshot.comparison||compare(snapshot.scenarios,snapshot.selected),safe=x=>esc(x),status=s=>s.geometry?.status==='conflict'?'Конфликт геометрии':s.geometry?.status==='checked'?'Геометрия сверена':'Геометрия требует сверки';
 const row=(label,cells)=>'<tr><th scope="row">'+safe(label)+'</th>'+cells.join('')+'</tr>';
 const cells=c.rows.map(r=>row(r.label+' · '+r.unit,r.values.map((v,i)=>'<td data-c87-row="'+safe(r.id)+'" data-c87-variant="'+i+'">'+fmt(v.value)+(i!==c.base&&v.delta!==null?'<small data-c87-delta="'+safe(v.delta)+'">'+(v.delta>0?'+':'')+fmt(v.delta)+'</small>':'')+'</td>')));
 return '<details data-c87-comparison'+(open?' open':'')+'><summary>Короткое сравнение вариантов</summary><p>Разница относительно выбранного варианта №'+(c.base+1)+'. Это не рейтинг эффективности: увеличение площади меняет и стоимость, и нагрузки.</p><div class="q800table" tabindex="0" role="region" aria-label="Краткое сравнение вариантов"><table><thead><tr><th scope="col">Показатель</th>'+snapshot.scenarios.map((s,i)=>'<th scope="col">Вариант '+(i+1)+(i===c.base?' (выбран)':'')+'</th>').join('')+'</tr></thead><tbody>'+row('Геометрия и цели',snapshot.scenarios.map(s=>'<td>'+safe(status(s))+'<small>Целей с дефицитом: '+fmt(s.goals?.deficit)+'; не задано: '+fmt(s.goals?.unknown)+'</small></td>'))+cells.join('')+'</tbody></table></div><p>«—» означает отсутствие достоверного расчёта. Площади квартир и реакция на единую ставку не подтверждают реализуемую площадь или полный бюджет. Полные нагрузки РСО отдельно; геометрическая сверка не подтверждает нормы.</p></details>';
}
const compactIds=['footprint','gfa','housing','apartments','people','commercial','sales','parking','norm:parking','normGap:parking','green','deficit:parking','deficit:green'];
function table(snapshot,engineer=false){
 const selected=snapshot.scenarios[snapshot.selected],rows=[],vals=(id)=>snapshot.scenarios.map(s=>s.metrics[id]?.value??null);
 const tr=(label,unit,values,note='')=>'<tr><th scope="row">'+esc(label)+(unit?' · '+esc(unit):'')+(note?'<small>'+esc(note)+'</small>':'')+'</th>'+values.map(v=>'<td>'+fmt(v)+'</td>').join('')+'</tr>';
 for(const id of [...compactIds,...(engineer?['kz','kzLimit','kpd','kpdLimit','mgn','deficit:mgn','kids','deficit:kids','sport','deficit:sport','other','deficit:other']:[])]){const m=selected.metrics[id];if(m)rows.push(tr(m.label,m.unit,vals(id),engineer?m.detail:''));}
 for(const e of selected.engineering.filter(e=>engineer||['elec','water','sewer','heat','rso:heat','rso:gas','rso:rain','rso:fire'].includes(e.id)))rows.push(tr(e.label,e.unit,snapshot.scenarios.map(s=>s.engineering.find(x=>x.id===e.id)?.value),engineer?[e.note,e.source].filter(Boolean).join(' · '):''));
 rows.push(tr('Оценка чувствительности стоимости жилья','₽',snapshot.scenarios.map(s=>s.cost.housingEstimate),selected.cost.note),tr('Полная стоимость проекта','₽',snapshot.scenarios.map(s=>s.cost.fullCost),'Не рассчитана'));
 return '<div class="q800table" tabindex="0" role="region" aria-label="Таблица показателей эскиза"><table><thead><tr><th>Показатель</th>'+snapshot.scenarios.map((s,i)=>'<th scope="col">Вариант '+(i+1)+(i===snapshot.selected?' (выбран)':'')+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
}
function targetTable(snapshot){
 if(!snapshot.sourceTarget)return '<p>Нет доступного выбранного исходного сценария ТЭП для сопоставления.</p>';
 const s=snapshot.scenarios[snapshot.selected],names={footprint:'Пятно, м²',gfa:'Надземная, м²',housing:'Площадь квартир, м²',apartments:'Квартиры, шт.',parking:'Наземные места',green:'Озеленение, м²'};
 return '<div class="q800table" tabindex="0" role="region" aria-label="Таблица показателей эскиза"><table><thead><tr><th>Исходный ТЭП</th><th>Цель</th><th>Эскиз</th><th>Разница*</th></tr></thead><tbody>'+Object.entries(snapshot.sourceTarget).map(([id,v])=>'<tr><th scope="row">'+esc(names[id]||id)+'</th><td>'+fmt(v)+'</td><td>'+fmt(s.quantities[id])+'</td><td>'+fmt(s.deltas?.[id])+'</td></tr>').join('')+'</tbody></table></div><p>* Эскиз минус цель. Не заключение о соблюдении норм.</p>';
}
function provenance(snapshot){
 const s=snapshot.scenarios[snapshot.selected],g=snapshot.basis.geometry,n=s.normativeLimits;
 return '<p>Исходные для оценки: доля жилья '+fmt(g.housingShare)+'%, средняя квартира '+fmt(g.avgApartment)+' м², жителей/квартиру '+fmt(g.peoplePerApartment)+', доля коммерции '+fmt(g.commercialShare)+'%. Пятно/надземная площадь — непосредственно геометрия; реализуемая площадь не определена.</p><p>'+esc(n.sourceMode)+': '+n.rows.map(r=>fmt(r.floor)+' эт. — Кз '+fmt(r.kz)+'%, КПЗ '+fmt(r.kpd)+(r.exact?' (точная строка)':' (предел)')).map(esc).join('; ')+'. Исходных нормативных ссылок: '+n.evidenceCount+'. '+(snapshot.basis.regionalReference?'Региональный ориентир: '+esc(snapshot.basis.regionalReference)+'. ':'')+'Подробности и документы доступны в исходной концепции; данный паспорт не подтверждает их актуальность.</p>';
}
function panel(snapshot,engineer=false){
 const s=snapshot.scenarios[snapshot.selected],k=s.quantities,b=snapshot.basis;
 return '<section class="c85panel" aria-label="Предварительный паспорт концепции"><h4>Паспорт концепции · Вариант '+(snapshot.selected+1)+'</h4><p>Самостоятельный расчёт • исходный проект не изменяется. Выгрузка рабочая; может содержать оценки стоимости.</p><div class="q800metrics">'+[['Площадь квартир, м²',k.housing],['Квартир',k.apartments],['Наземных мест',k.parking],['Оценка жилья, ₽',s.cost.housingEstimate]].map(([l,v])=>'<article><small>'+esc(l)+'</small><b>'+fmt(v)+'</b></article>').join('')+'</div>'+executiveHTML(snapshot)+(engineer?'<p>'+esc(b.waterBasis)+' '+esc(b.electricBasis)+'</p>':'')+overview(snapshot,engineer)+'<details class="c85table"><summary>Сравнение вариантов и инженерные ориентиры</summary>'+table(snapshot,engineer)+'</details><details><summary>Сверка с исходными ПЗУ / ТЭП</summary>'+reconcileHTML(snapshot)+(snapshot.sourceTarget?'<details><summary>Отдельно: расчётное задание (не ПЗУ)</summary>'+targetTable(snapshot)+'</details>':'')+'</details><details><summary>Ограничения и происхождение цифр</summary>'+provenance(snapshot)+snapshot.warnings.map(x=>'<p>'+esc(x)+'</p>').join('')+'<p>Пятно/надземная площадь: размещённые контуры × этажность. Оценочные квартиры и жители: принятые только для эскиза доля жилья, средняя квартира и коэффициент заселения. Нормативные ориентиры — исходное ядро Model, инженерные — существующее Engineering19.</p></details><div class="c796topActions"><button type="button" data-c796-action="c85-export">Рабочий паспорт JSON</button><button type="button" data-c796-action="c85-print">Паспорт для печати</button></div></section>';
}
function printHTML(snapshot){
 const s=snapshot.scenarios[snapshot.selected],b=snapshot.basis;
 return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Предварительный паспорт концепции</title><style>@page{size:auto;margin:12mm 0}*{box-sizing:border-box}body{font:12px Arial,sans-serif;color:#222;max-width:1180px;margin:20px auto;padding:10px}h1{font-size:21px}h2{font-size:15px}p{line-height:1.35}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #bbb;padding:4px 6px;vertical-align:top;overflow-wrap:anywhere}th:first-child{width:48%;text-align:left}td{text-align:right}small{display:block;color:#444;font-weight:normal}thead{display:table-header-group}tr{break-inside:avoid}button{margin:8px}@media print{button{display:none}body{margin:0;padding:3mm 12mm;max-width:none}}</style></head><body><h1>Новый город · Предварительный паспорт концепции</h1><h2>Вариант '+(snapshot.selected+1)+' · '+(snapshot.demo?'Учебный':'Предварительный')+'</h2><p>'+snapshot.warnings.map(esc).join(' ')+'</p><p>'+esc(b.waterBasis)+' '+esc(b.electricBasis)+'</p>'+executiveHTML(snapshot)+provenance(snapshot)+reconcileHTML(snapshot)+(snapshot.sourceTarget?'<h2>Расчётное задание (не ПЗУ)</h2>'+targetTable(snapshot):'')+table(snapshot,true)+'<p>Корпуса выбранного варианта: '+s.buildings.map(x=>'№'+x.index+': '+fmt(x.dimensions.w)+' × '+fmt(x.dimensions.h)+' м; '+fmt(x.floors)+' эт.').join('; ')+'</p><button onclick="window.print()">Печать / Сохранить в PDF</button></body></html>';
}
return Object.freeze({build,panel,table,printHTML,compare,overview,reconcile89,executive89});
});
