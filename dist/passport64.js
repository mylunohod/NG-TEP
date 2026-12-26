(function(root){
'use strict';
const node=typeof module==='object',P=node?require('./planning-engine'):root.PlanningEngine;
const Economy=()=>node?require('./economy75'):root.Economy75;
const release=node?require('./release'):root.NGRelease;
const f=Number.isFinite, esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(v,u='')=>f(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:2})+(u?' '+u:''):'н/д';
const sign=v=>f(v)?(v>0?'+':'')+num(v):'н/д';
const delta=(a,b)=>f(a)&&f(b)?a-b:null;
const brief=(v,n=120)=>{const a=String(v??'').replace(/\s+/g,' ').trim();return a.length>n?a.slice(0,n).replace(/\s+\S*$/,'')+'… (см. инж. отчёт)':a};
const val=(v,n=120)=>esc(brief(v,n)||'н/д');
const state={conflict:'Конфликт',short:'Есть отклонение',missing:'Не проверено',estimate:'Предварительно',confirmed:'Сверено / арифметика',ready:'Сверка отмечена'};
const table=(heads,rows,widths)=>'<table><colgroup>'+widths.map(x=>'<col style="width:'+x+'%">').join('')+'</colgroup><thead><tr>'+heads.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>i===0?'<th scope="row">'+v+'</th>':'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const row=(l,...v)=>[esc(l),...v.map(x=>esc(x))];
const note=t=>'<p class="p64note">'+esc(t)+'</p>';
// One reporting projection of the existing calculation model. No normative
// formulas are introduced here. Counts outside the plot are the arithmetic
// breakdown of entered places, not evidence that they can be used.
const safe=x=>f(x)?x:null;
const placeOff=(total,on)=>f(total)&&f(on)&&on>=0&&on<=total?total-on:null;
const arithmetic=(need,actual,unit)=>!f(need)||!f(actual)?'Не проверено':actual<need-1e-8?'Дефицит '+num(need-actual,unit):'Арифметически не ниже';
function normativeSource(s){
 const N=node?(()=>{try{return require('./norm72')}catch{return null}})():root.Norm72;
 if(!s.norm72||!N)return null;
 const n=N.status(s),p=n.profile||n.stored;
 return {applied:!!n.profile&&!n.error,doc:p?N.source(p):'Источник не подтверждён',message:n.error||'Местный профиль отмечен пользователем; проверить применимость по оригиналу.'};
}
function amenityRows(s,z,{detailed=false}={}){
 const q=z.quick55?.selected,blocked=!!z.quick55?.eligible&&!q,c=z.m?.c||{},v=z.m?.v||{},park=z.park||{};
 const rows=[],concept=!!q,norm=concept?q.parcelNorm72:c.parcelNorm72,localPark=!concept&&norm?.hasLocalPark===true;
 const recommendation=norm?.parking?.targetGuest??(norm?.guest==='rec'&&f(norm.local?.short)&&(!f(norm.regional?.g)||norm.local.short>norm.regional.g));
 const recommendationTotal=norm?.parking?.targetTotal??recommendation;
 function add(label,need,actual,unit,status,on=null,off=null,physical=null,credit=false){
  rows.push({label,need:blocked?null:safe(need),actual:concept||blocked?null:safe(actual),unit,status:blocked?'Не проверено':status,on:concept||blocked?null:safe(on),off:concept||blocked?null:safe(off),physical:concept||blocked?null:safe(physical),credit:!!credit&&!concept&&!blocked});
 }
 function parking(label,need,physical,on,explicitStatus,{credit=false,credited=undefined,rec=false,conceptRecommendation=false,offKnown=undefined}={}){
  const off=offKnown===undefined?placeOff(physical,on):safe(offKnown),actual=credit?(credited!==undefined?safe(credited):f(off)?on:null):physical;
  const conflict=park.state==='conflict'||f(physical)&&f(on)&&(on>physical||on<0);
  const recText=rec?'Рекомендация; не минимум':null;
  add(label,need,actual,'м/м',concept?(conceptRecommendation?'Условно, включая рек.':'Условная потребность'):conflict?'Конфликт состава':explicitStatus||recText||arithmetic(need,actual,'м/м'),on,off,physical,credit);
 }
 const limited=c.kind==='long',knownSum=(a,b)=>f(a)&&f(b)?a+b:null;
 // A region may give a total including guest places but no separate long norm.
 // Such a blank is unknown, never zero or automatically satisfied.
 const housingPhysical=limited?v.long:knownSum(v.long,v.short),housingOn=limited?v.longIn:knownSum(v.longIn,v.shortIn);
 const housingOff=limited?placeOff(v.long,v.longIn):knownSum(placeOff(v.long,v.longIn),placeOff(v.short,v.shortIn));
 const housingLabel=concept?'Парковки жилья · итого':limited?'Постоянные места жилья':'Парковки жилья · итого';
 parking(housingLabel+(recommendationTotal?' · с рек.':''),concept?q.housingPark:park.total??c.total,housingPhysical,housingOn,
  recommendationTotal?(!concept&&f(norm?.parking?.mandatoryTotal)&&f(c.project)&&c.project<norm.parking.mandatoryTotal?'Ниже обязательного ориентира':'Цель с рекомендацией гостевых'):!concept&&park.state==='short'&&(!f(c.total)||!f(c.project)||c.project>=c.total)?'Отклонение по категории / размещению':null,
  {credit:localPark,credited:localPark?c.project:undefined,offKnown:housingOff,conceptRecommendation:recommendationTotal});
 if(concept||!limited)parking('Длительное хранение',concept?q.long:c.l,v.long,v.longIn,null,{credit:localPark});
 const regionalRec=!concept&&!f(c.g)&&f(c.guestRec),rec=regionalRec||recommendation;
 const guestCredit=localPark?f(placeOff(v.short,v.shortIn))?v.shortIn:null:v.short;
 // A regional minimum can remain applicable even if the local number is a
 // larger recommendation. Preserve the distinction instead of calling every
 // shortfall a violation or letting it obscure a mandatory minimum.
 const mandatoryGuest=norm?.parking&&Object.hasOwn(norm.parking,'mandatoryGuest')?norm.parking.mandatoryGuest:norm?.regional?.g;
 const mandatoryGap=!concept&&recommendation&&f(mandatoryGuest)&&f(guestCredit)&&guestCredit<mandatoryGuest;
 parking('Гостевые'+(rec?' · рекоменд.':''),concept?q.short:regionalRec?c.guestRec:c.g,v.short,v.shortIn,mandatoryGap?'Ниже регион. ориентира':null,{credit:localPark,rec,conceptRecommendation:recommendation});
 parking(concept?'Коммерция · условный резерв':'Парковки коммерции',concept?q.publicPark:v.publicNeed,v.publicActual,v.publicIn,
  !concept&&park.na?'Нет потребности по введённым ТЭП':null,{credit:localPark});
 // Locks influence automatic scenario selection; they are not project facts.
 if(concept&&f(z.quick55?.lock71?.parking)&&detailed)
  rows.push({label:'Фиксированная вместимость на ЗУ',need:null,actual:null,unit:'м/м',on:z.quick55.lock71.parking,off:null,physical:null,credit:false,status:'Условие подбора, не фактическая парковка'});
 for(const [label,k] of [['Озеленение','greenArea'],['Детские площадки','kids'],['Спортивные площадки','sport'],...(detailed?[['Отдых','rest'],['Хозяйственные площадки','utility']]:[]),['Детские сады','doo'],['Школы','school']]){
  const r=z.amen?.rows?.find(x=>x.label===label)||{},u=['doo','school'].includes(k)?'мест':'м²';
  add(label,concept?q[k]:r.target,r.fact,u,concept?'Условная потребность':r.conditional?'Условный ориентир (>17 эт.) · пп.94, 106; применимость уточнить':arithmetic(r.target,r.fact,u));
 }
 return rows;
}
function networkRows(z){
 return (z.systems||[]).map(g=>{
  const c=z.concept63?.eligible?z.concept63.rows?.[g.k]:null;
  return {key:g.k,label:g.short,concept:safe(c?.value),conceptUnit:c?.unit,estimate:safe(g.estimate),calcUnit:g.calcUnit,requested:safe(g.requested),unit:g.unit,limit:safe(g.limit),limitUnit:g.limitUnit||g.raw?.compared?.unit||g.unit,status:g.status54||'Не проверено',calcLabel:g.calcLabel||''};
 });
}
function executiveBrief(s,z,inv=Economy()?.investment(s,{decision:z})){
 const q=z.quick55?.selected,a=z.quick55||{},t=z.t||{},blocked=a.eligible&&!q;
 const risks=(z.gates||[]).filter(g=>g.state!=='confirmed').sort((x,y)=>({conflict:0,short:1,missing:2,estimate:3}[x.state]??4)-({conflict:0,short:1,missing:2,estimate:3}[y.state]??4));
 const first=risks[0],model=blocked?'Сценарий не рассчитан':q?'Условная концепция · '+q.name:'Введённые проектные ТЭП';
 const units=blocked?null:q?q.q:t.apartments,area=blocked?null:q?q.area:t.sales;
 const cost=inv?.complete?inv.rows?.find(x=>x[0]==='Полный бюджет')?.[1]:inv?.housingEstimate;
 const costType=inv?.complete?'Бюджет по введённым статьям':f(cost)?'Условная стоимость жилья':'Бюджет не определён';
 const finance=inv?.blocked?'Нет сопоставимого сценария':f(cost)?costType+' '+num(cost,'₽')+(inv.complete?'':'; не полный бюджет')+(inv.stale?'; нужна сверка':'')+(inv.housingEstimateStatus&&!inv.housingIncluded&&!inv.complete?'; состав / источник не проверен':'')+(inv.quantities?.housingMode==='estimate'?'; площадь квартир принята для условной оценки':''):inv?.budgetStatus||'Нет исходных для бюджета';
 return {model,units,area,cost:f(cost)?cost:null,costType,finance,risks:risks.length,risk:first?brief(first.name,62)+' · '+(state[first.state]||'Не проверено'):'Открытых отметок нет; не заключение',next:brief(z.advice,140)||'Сверить первичные документы и условия.'};
}
// One concise manager passport; the full engineering passport remains unchanged.
function compact(s,z,options={}){
 const W=node?require('./work79-engine'):root.Work79Engine,w=W.assess(s,{mode:'manager'}),lead=executiveBrief(s,z),a=z.quick55||{},q=a.selected,blocked=a.eligible&&!q;
 const by=new Map(w.metrics.map(r=>[r.id,r])),v=id=>{const r=by.get(id);return !blocked&&r&&r.status!=='red'&&f(r.value)?r.value:null;},m=(id,u)=>num(v(id),u);
 const sourceStatus={conflict:'Сверить контур',unknown:'Не определено',auto:'Извлечено; сверить оригинал',accepted:'Принято; сверить оригинал',source:'Источник записан; сверить',recorded:'Сверка отмечена',entered:'Задано; сверить источник'};
 const b=w.inputEvidence||[],evidence=b.map(r=>row(r.label,r.status==='conflict'?'н/д':r.id==='area'?num(r.value,'м²'):brief(r.value,70)||'н/д',sourceStatus[r.status]||'Уточнить',brief(r.source,64)||'н/д'));
 const ks=[row('Кз, %',m('kz',''),m('limit:kz','')),row('КПЗ',m('kpd',''),m('limit:kpd',''))];
 const scenario=/^Условный сценарий/.test(by.get('population')?.origin||by.get('need:parking')?.origin||'');
 const M=node?require('./model'):root.Model,actual=M.aggregate(s.houses||[],M.options(s),s.shared||{},s.audit||{}),c=actual.c||{};
 const residents=scenario?'Жители · прогноз':s.opt?.popMode==='project'?'Жители · по проекту':'Жители · введено';
 const housingSum=f(c.l)&&f(c.g)&&f(c.total)&&Math.abs(c.total-c.l-c.g)<1e-8;
 const parkLabel=scenario?'Парковки · всего по сценарию':c.kind==='long'?'Парковки жилья · длительные':housingSum?'Парковки жилья: длительные + гостевые':'Парковки жилья · потребность';
 // Scenario total includes the commercial reserve; factual total does not.
 const publicNeed=blocked?null:scenario?q?.publicPark??null:actual.v?.publicNeed??null;
 const publicNote=f(publicNeed)?'Общественные '+(scenario?'(в составе)':'(отдельно)')+': '+num(publicNeed,'м/м'):'';
 const items=[['Площадь квартир',m('area','м²')],['Реализуемая площадь',m('sales','м²')],['Коммерция',m('commercial','м²')],['Надземная площадь',m('gfa','м²')],['Квартиры',m('apartments','шт.')],[residents,m('population','чел.')],['Этажность до',m('floors','эт.')],[parkLabel,m('need:parking','м/м'),publicNote],['Потребность в озеленении',m('need:green','м²')]];
 const detail=items.map(([label,txt,sub])=>'<div class="p88item"><span>'+esc(label)+'</span><b>'+esc(txt)+'</b>'+(sub?'<span>'+esc(sub)+'</span>':'')+'</div>').join('');
 const network=w.networks.map(r=>[esc(r.label),esc(num(r.calc,r.calcUnit))+(f(r.calc)&&r.calcScope==='partial'?'<small>Ориентир, не полный ввод</small>':''),esc(num(r.request,r.requestUnit)),esc(r.na?'Не требуются по отметке':r.tuReceipt==='received'?(r.comparable&&f(r.limit)?'Получены · '+num(r.limit,r.limitUnit):'Получены · сверить') : r.tuReceipt==='review'?'Сверить ТУ':'Нет подтверждённых ТУ')]);
 const issues=(w.issues||[]).slice(0,3);
 const actions=issues.length?issues.map(r=>'<li><b>'+val(r.label,65)+'</b> · '+val(r.actionLabel||'Уточнить',40)+(r.origin?' · '+val(r.origin,55):'')+'</li>').join(''):'<li>Открытых вопросов в сводке нет; сверить документы.</li>';
 const basis=blocked?'Сценарий не рассчитан':q?'Условная концепция · '+q.name:'Введённые проектные ТЭП';
 const variant=brief(basis,75),title=brief(s.opt?.name||'Проект без названия',100),date=options.date?String(options.date):new Date().toLocaleDateString('ru-RU');
 return '<article class="p64 p88compact" data-p88-compact><div class="p64sheet"><header><b>НОВЫЙ ГОРОД · ТЭП '+esc(release?.version||'0.88')+'</b><strong>АЛЬФА-ВЕРСИЯ</strong><span>'+esc(date)+'</span></header><h1>Краткий паспорт руководителю</h1><p class="p64name">'+esc(title)+' · '+esc(variant)+'</p>'+note('Предварительная оценка. Не подтверждает градостроительную допустимость, размещение, подключение или инвестиционное решение.')+
 '<h2>Исходные данные и источники</h2>'+table(['Параметр','Значение','Статус','Источник'],evidence,[22,30,22,26])+
 '<h2>Потенциал участка</h2><div class="p88grid">'+detail+'</div>'+table(['Коэффициент','Расчёт','Известный предел*'],ks,[35,32,33])+note('* Предел не является подтверждением применимости нормы; без исходных документов — н/д. Реализация жилья не подменяется площадью квартир.')+
 '<p><b>Экономика:</b> '+val(lead.finance,110)+'</p><p><b>Ключевое ограничение:</b> '+val(lead.risk,95)+'</p>'+
 '<h2>Сети и ТУ · '+val(z.rs?.label||'Весь ЖК',55)+'</h2>'+table(['Направление','Расчёт / ориентир','Запрос','ТУ / сверка'],network,[29,21,21,29])+
 '<h2>Что делать сейчас</h2><ol class="p88steps">'+actions+'</ol><p>'+val(lead.next,100)+'</p><footer>н/д — нет данных, не ноль. Потребность, запрос и лимит ТУ — разные величины. Полное обоснование, данные, формулы и документы доступны в инженерном отчёте.</footer></div></article>';
}
function html(s,z,options={}){
 if(options.compact===true)return compact(s,z,options);
 const q=z.quick55?.selected, t=z.t||{}, a=z.quick55||{}, concept=!!q, blocked=a.eligible&&!q;
 const d=z.d||{}, profile=z.rs||{}, v=z.m?.v||{}, park=z.park||{};
 const variant=concept?q.name:blocked?(a.rows?.[a.index]?.name||'Сценарий не рассчитан'):d.slots?.find(r=>r.id===d.active)?.name||d.label||s.opt?.name||'Текущий';
 const b=concept?a.rows?.[1]:options.base?.t, baseTitle=concept?b?.name:options.baseName;
 const validBase=!!b&&!b.error;
 const p=options.planning||P.study(s), reg=p.site?.regStatus||'Статус регламента не подтверждён';
 const kd=concept?{kz:q.kz,kpd:q.kpd,normKz:q.normKz,normKpd:q.normKpd}:{kz:t.kz,kpd:t.density,normKz:p.kz?.limit,normKpd:p.kpd?.limit};
 const kstate=(c,m)=>!f(m)||!f(c)?'Не проверено':c>m+1e-7?'Есть превышение':'В пределах известного ориентира*';
 const site=z.land||{};
 const date=options.date?String(options.date):new Date().toLocaleDateString('ru-RU');
 const title=brief(s.opt?.name||'Проект без названия',100);
 const version=release?.version||'0.64';
 const chosen=(x,y)=>blocked?null:concept?x:y;
 const aper=chosen(q?.q,t.apartments), sale=chosen(q?.area,t.sales), pop=chosen(q?.forecastPop,t.people);
 const areas=P.areaBreakdown(t,concept?q:null,blocked),baseAreas=P.areaBreakdown(validBase&&!concept?b:{},validBase&&concept?b:null,!validBase);
 const ar=(key)=>row(areas.labels[key],num(areas[key],'м²'),sign(delta(areas[key],baseAreas[key])));
 const measures=[
  row('Квартиры',num(aper,'шт.'),sign(delta(aper,validBase?concept?b.q:b.apartments:null))),
  ar('apartments'),...(!concept?[ar('sales')]:[]),ar('residentialGross'),...(areas.aboveLessCommercial!==null?[ar('aboveLessCommercial')]:[]),ar('commercial'),ar('gfa'),
  row('Пятно зданий',num(chosen(q?.footprint,t.foot),'м²'),'—'),
  row('Этажность до',num(chosen(q?.fl,t.max),'эт.'),'—'),
  row('Жители'+(concept?' · прогноз заселения':''),num(pop,'чел.'),sign(delta(pop,validBase?concept?b.forecastPop:b.people:null))),
  row('Жители · нормативная модель',num(chosen(q?.normPop,z.m?.c?.pop),'чел.'),'—')
 ];
 const krows=[row('Кз, %',num(blocked?null:kd.kz),num(blocked?null:kd.normKz),blocked?'Не проверено':kstate(kd.kz,kd.normKz)),row('КПЗ',num(blocked?null:kd.kpd),num(blocked?null:kd.normKpd),blocked?'Не проверено':kstate(kd.kpd,kd.normKpd))];
 const amenities=amenityRows(s,z).map(r=>[esc(r.label),esc(num(r.need,r.unit)),esc(num(r.actual,r.unit))+(r.credit?'<small>Зачтено на ЗУ; всего: '+esc(num(r.physical))+' · вне: '+esc(num(r.off))+'</small>':f(r.on)||f(r.off)?'<small>В ЗУ: '+esc(num(r.on))+' · вне: '+esc(num(r.off))+'</small>':''),esc(r.status)]);
 const network=networkRows(z).map(g=>[val(g.label,60),esc(num(g.concept,g.conceptUnit)),esc(num(g.estimate,g.calcUnit))+(g.calcLabel&&f(g.estimate)?'<small>'+val(g.calcLabel,45)+'</small>':''),esc(num(g.requested,g.unit)),esc(num(g.limit,g.limitUnit)),val(g.status,65)]);
 const norm=normativeSource(s);
 const risks=(z.gates||[]).filter(g=>g.state!=='confirmed').sort((a,b)=>({conflict:0,short:1,missing:2,estimate:3}[a.state]??4)-({conflict:0,short:1,missing:2,estimate:3}[b.state]??4));
 const top=risks.slice(0,5).map(g=>'<li><b>'+val(g.name,65)+' · '+esc(state[g.state]||'Не проверено')+'</b>: '+val(g.detail,100)+'</li>').join('');
 const disclaimer='Предварительно. Не подтверждает градостроительное соответствие, возможность размещения или подключения. Не для выдачи ТУ без проверки первичных документов инженером.';
 const inv=Economy()?.investment(s,{decision:z});
 const extra=!!inv?.entered,parts=extra?3:2,lead=executiveBrief(s,z,inv);
 const invRows=(inv?.rows||[]).map(([l,v,u])=>row(l,typeof v==='string'?v:num(v,u)));
 const financeSheet=extra?'<div class="p64sheet"><header><b>НОВЫЙ ГОРОД · ТЭП '+esc(version)+'</b><strong>АЛЬФА-ВЕРСИЯ</strong><span>'+esc(date)+'</span></header><h1>Инвестиционная оценка</h1><p class="p64name">'+esc(title)+' · '+val(variant,80)+'</p><p>Экономический сценарий: '+val(inv.name,80)+'. '+val(inv.source,130)+'</p>'+
 note('Условная статическая оценка, не финансовое решение. '+(inv.stale?'Нужна повторная сверка исходных ТЭП и ставок. ':'')+(inv.basisNote||'')+' Нагрузки сетей не являются стоимостью подключения; неизвестное не ноль.')+
 (inv.blocked?note(inv.issues.join('; ')):table(['Показатель','Значение'],invRows,[58,42])+
 (inv.stress.length?'<h2>Чувствительность · что если?</h2>'+table(['Условный сдвиг','Δ разницы, ₽','Предел земли, ₽'],inv.stress.map(t=>row(t.label,sign(t.delta),num(t.maxLand))),[42,29,29])+note('Объёмы неизменны. При изменении прямых затрат пересчитывается резерв; сборы, налоги и финансирование не переоцениваются. Не прогноз.'):'')+
 (inv.missing.length?'<h2>Что уточнить ('+inv.missing.length+')</h2><p>'+esc(inv.missing.slice(0,5).join('; '))+(inv.missing.length>5?'… Остальные — в разделе экономика.':'')+'</p>':'')+(inv.issues.length?note(inv.issues.join('; ')):''))+
 '<footer>Предел земли = выручка × (1 − целевая маржа) − затраты без земли. Отрицательный предел означает, что даже бесплатный участок не обеспечивает заданную маржу. · Раздел 3 из 3</footer></div>':'';
 const contour=site.active==='project'?'Проектный контур':s.opt?.scope==='separate'?'Раздельные участки':'Основной контур';
 return '<article class="p64"><div class="p64sheet"><header><b>НОВЫЙ ГОРОД · ТЭП '+esc(version)+'</b><strong>АЛЬФА-ВЕРСИЯ</strong><span>'+esc(date)+'</span></header>'+
 '<h1>Паспорт земельного участка</h1><p class="p64name">'+esc(title)+' · '+val(variant,80)+'</p>'+
 '<p>'+esc(contour)+' · '+num(t.land??a.land,'м²')+' · кадастр: '+val(site.main?.cad,60)+' · зона: '+val(p.site?.zone,40)+'</p>'+
 '<p>Источник ТЭП: '+val(concept?(a.doc||'Условная концепция; сверить ГПЗУ/ПЗЗ'):z.src,105)+' · '+val(reg,95)+'</p>'+
 note(disclaimer)+'<div class="p64lead"><p><b>Ключевое ограничение:</b> '+esc(lead.risk)+'</p><p><b>Экономика:</b> '+esc(lead.finance)+'</p><p><b>Следующий шаг:</b> '+esc(lead.next)+'</p></div>'+(norm?note((norm.applied?'Нормы ЗУ: ':'Профиль ЗУ не применяется: ')+brief(norm.doc,85)+'. '+(norm.applied?'Источник отмечен пользователем.':brief(norm.message,85))):'')+(blocked?note('Сценарий не рассчитан: '+brief(a.error||a.rows?.[a.index]?.error||'Проверить исходные и баланс участка',100)):'')+
 '<h2>1. Ключевые показатели</h2><p>Δ: '+(validBase?val(baseTitle||'Базовый вариант',75):'нет сопоставимого базового варианта')+'. '+(concept?'Условные значения выбранного сценария.':'Введённые проектные показатели.')+'</p>'+
 table(['Показатель','Значение','Δ к базе'],measures,[51,30,19])+
 '<h2>2. Коэффициенты</h2>'+table(['Показатель','Расчёт','Известный предел','Статус'],krows,[24,16,24,36])+note('* Арифметическое сопоставление не подтверждает применимость предела. Статус регламента указан выше.')+
 '<h2>3. Благоустройство и социальная инфраструктура</h2>'+table(['Показатель','Потребность','Проект','Статус'],amenities,[34,18,23,25])+(concept&&f(a.lock71?.parking)?'<p>Фиксированные места на ЗУ: '+num(a.lock71.parking,'м/м')+' — условие подбора, не факт.</p>':'')+(concept&&f(q.normHousingPark)&&f(q.manualPark)&&q.manualPark>q.normHousingPark?'<p>Жилая парковка: принят больший ручной резерв '+num(q.manualPark,'м/м')+'; разбивка категорий приведена по известным нормам.</p>':'')+
 '<footer>н/д — нет данных; не означает ноль. Внешние места по вводу не означают, что их можно засчитать. Подробности — в инженерном отчёте. · Раздел 1 из '+parts+'</footer></div>'+
 '<div class="p64sheet"><header><b>НОВЫЙ ГОРОД · ТЭП '+esc(version)+'</b><strong>АЛЬФА-ВЕРСИЯ</strong><span>'+esc(date)+'</span></header><h1>Инженерные сети и риски</h1><p class="p64name">'+esc(title)+' · '+val(variant,80)+'</p>'+
 '<p>Контур РСО: '+val(profile.label||'Весь ЖК',80)+'. '+(z.concept63?.eligible?'Ориентир концепции относится к ЖК в целом.':'Ориентир концепции не применён.')+' Не суммировать максимумы раздельных вводов.</p>'+
 table(['Система','Ориентир концепции','Оценка / расчёт ввода','Запрос','Лимит ТУ','Статус'],network,[17,16,20,13,13,21])+
 note('Ориентир не расчёт на границе подключения; запрос не лимит ТУ. Неподтверждённые или отсутствующие показатели не означают запас. Единицы для расчёта и ТУ указаны отдельно.')+
 '<h2>4. Критические риски / открытые проверки</h2><ul>'+ (top||'<li>Отметки сверки есть; окончательное решение принимает ГИП.</li>')+'</ul>'+
 (risks.length>5?'<p>Ещё открытых проверок: '+(risks.length-5)+'. См. инженерный отчёт.</p>':'')+
 '<h2>5. Следующий шаг</h2><p class="p64action">'+val(z.advice,200)+'</p>'+
 (extra?note('Инвестиционные исходные и условные результаты — раздел 3.'): '')+'<footer>Полные исходные данные, длинные уточнения, нормы, формулы, расчёты и точки подключения — в инженерном отчёте. · Раздел 2 из '+parts+'</footer></div>'+financeSheet+'</article>';
}
const css='@page{size:auto;margin:12mm 0} @media print{#printReport .p64{font-size:9pt;line-height:1.19;color:#17273b} #printReport .p64sheet{break-inside:auto} #printReport .p64sheet+.p64sheet{break-before:page} #printReport .p64 header{display:flex;align-items:center;justify-content:space-between;border-bottom:1.5pt solid #851826;padding:0 0 4pt;gap:8pt} #printReport .p64 header strong{color:#851826;border:1pt solid #851826;padding:2pt 5pt;font-size:10pt} #printReport .p64 h1{font-size:17pt;margin:5pt 0 2pt} #printReport .p64 h2{font-size:11pt;margin:6pt 0 2pt;break-after:avoid} #printReport .p64 p{margin:2pt 0} #printReport .p64 .p64name{font-size:11pt;font-weight:bold} #printReport .p64 .p64note{border-left:2pt solid #82522b;padding:3pt 5pt;background:#f7f3eb;font-size:8pt;margin:4pt 0} #printReport .p64 .p64lead{border:0.6pt solid #d5dad3;background:#f4f6f1;padding:3pt 5pt;margin:3pt 0;break-inside:avoid;font-size:8pt;overflow-wrap:anywhere} #printReport .p64 .p64lead p{margin:1pt 0} #printReport .p64 table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:8.1pt;line-height:1.15;margin:3pt 0} #printReport .p64 td,#printReport .p64 th{padding:3pt 4pt;vertical-align:top;overflow-wrap:anywhere;white-space:normal!important;border:0.6pt solid #c8d4dc;background:white;color:#17273b} #printReport .p64 thead{display:table-header-group} #printReport .p64 thead th{background:#e8eff4} #printReport .p64 tbody th{font-weight:500} #printReport .p64 tr{break-inside:avoid} #printReport .p64 small{display:block;font-size:7.3pt} #printReport .p64 li{margin:2pt 0;break-inside:avoid} #printReport .p64 ul{margin:3pt 0;padding-left:13pt} #printReport .p64action{font-weight:bold} #printReport .p64 footer{margin-top:5pt;border-top:0.6pt solid #9aa8b2;padding-top:3pt;font-size:7.5pt;color:#34495e}}';
const compactCss=`@media print{#printReport .p88compact .p88grid{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:2pt 5pt;margin:2pt 0 3pt}#printReport .p88compact .p88item{border:0.6pt solid #d5dad3;padding:2pt 4pt;break-inside:avoid;min-width:0}#printReport .p88compact .p88item span{display:block;color:#435467;font-size:8pt;line-height:1.2}#printReport .p88compact .p88item b{display:block;font-size:10pt;line-height:1.3;font-variant-numeric:tabular-nums}#printReport .p88compact table th,#printReport .p88compact table td{padding:1.4pt 3pt!important;line-height:1.13!important;overflow-wrap:anywhere!important}#printReport .p88compact h2{margin:4pt 0 1.5pt!important;font-size:11pt!important}#printReport .p88compact .p64note{margin:2pt 0!important;padding:2pt 4pt!important}#printReport .p88compact .p88steps{margin:2pt 0!important;padding-inline-start:13pt}#printReport .p88compact .p88steps li{margin:1pt 0!important}#printReport .p88compact footer{margin-top:3pt!important}}`;
const api={html,css:css+compactCss,compact,executiveBrief,amenityRows,networkRows,normativeSource};if(node)module.exports=api;else root.Passport64=api;
})(globalThis);
