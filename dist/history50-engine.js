(function(root){
'use strict';
const KEY='demo0671-ng-history50-v1', MAX=16, BUDGET=900000, DIFF_MAX=280;
const plain=v=>v!=null&&typeof v==='object'&&!Array.isArray(v);
const clean=(v,n=250)=>typeof v==='string'?v.trim().slice(0,n):'';
const finite=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const clone=o=>JSON.parse(JSON.stringify(o));
const txt=(v,n=500)=>v==null?'':String(v).slice(0,n);
const compact=v=>v==null||v===''?null:typeof v==='string'?clean(v,720)||null:typeof v==='number'?finite(v):typeof v==='boolean'?v:null;
const normalized=v=>clean(v,700).toLowerCase().replace(/\s+/g,' ');
const equal=(a,b)=>a===b||canonical(a)===canonical(b);
const canonical=o=>JSON.stringify(o,(_k,x)=>plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const sid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,11);
const cadList=x=>[...new Set((txt(x,1500).match(/\b\d{2}:\d{2}:\d{6,7}:\d{1,12}\b/g)||[]))].sort();
function validDate(v){
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2}))?$/.test(v))return null;
 const n=Date.parse(v);return Number.isFinite(n)?new Date(n).toISOString():null
}
function snapshot(s,NG,saveVariants=false) {
 const next=clone(s);
 // Entire new history is always external to the calculation snapshot.
 delete next.history50;
 if(next.decision35&&!saveVariants){delete next.decision35.slots;delete next.decision35.active}
 return NG.validate(next)
}
function compactNumber(v) {
 if(typeof v==='number')return finite(v);
 if(typeof v==='string'&&/^-?\d+(?:[.,]\d+)?$/.test(v.trim()))return finite(Number(v.trim().replace(',','.')));
 return null
}
function context(s, d){
 const o=s.opt||{}, land=s.decision35?.land, g=s.gip?.land, pl=s.planning?.site?.demo?{}:s.planning?.site;
 const cadMain=cadList(land?.main?.cad), cadas=[cadList(g?.cad),cadList(pl?.cad)].filter(a=>a.length), parts=land?.mode==='project'?land.parts||[]:[];
 let known='', issue='', visible=[];
 if(o.scope==='separate'){
  const hs=s.houses.map(h=>cadList(h.cad||h.cadastralNumber));
  if(!hs.length||hs.some(x=>x.length!==1)||new Set(hs.flat()).size!==hs.length)issue='Для раздельных ЗУ в обеих версиях нужно определить каждый участок.';
  else {visible=hs.flat().sort();known='separate:'+visible.join('|')}
 }else if(parts.length){
  const pp=parts.map(p=>({cad:cadList(p.cad),part:p.part===true,label:normalized(p.label)}));
  visible=[...new Set([...cadMain,...pp.flatMap(p=>p.cad)])].sort();
  const ids=pp.map(p=>p.part?p.cad[0]+'#'+p.label:p.cad[0]).sort();
  if(cadMain.length!==1||pp.some(p=>p.cad.length!==1||p.part&&!p.label||p.cad[0]===cadMain[0])||new Set(ids).size!==ids.length||
   cadas.some(ids=>ids.some(x=>!visible.includes(x))))issue='Неоднозначный состав участков или частей в проектном контуре.';
  else known='mixed:'+cadMain[0]+'|'+ids.join('|')
 }else {
  visible=[...new Set([...cadMain,...cadas.flat()])].sort();
  if(visible.length===1)known='parcel:'+visible[0];
  else issue=visible.length>1?'Кадастровые номера различаются или задан набор без состава частей.':'Не указан кадастровый номер сравниваемого контура.';
 }
 if(!issue&&visible.length){
  const map=typeof module==='object'?require('./map-engine.js'):root.Map30;
  if(map?.number){try{for(const id of visible)map.number(id,o.region)}catch{issue='Регион не соответствует кадастровому номеру.'}}
 }
 const optimized=plain(s.planning?.optimization49), flavor=optimized?'optimization':d.concept?'concept':'tep';
 return {region:clean(o.region,30),scope:clean(o.scope,20),stage:clean(o.stage,12),boundary:clean(o.contour||'lot',20),
  ids:visible.join('; '),key:known,issue,mode:flavor,basis:optimized?'Условный сценарий подбора; не проектные ТЭП':clean(d.ref,350),
  calcMode:[flavor,d.balanced?'balance':'geometry',o.stage||'',s.stage27||''].join('|'),
  parkMode:[o.stage,o.place,o.housingClass,o.popMode,o.reduction,o.nnMode,o.sarMode,o.sarReconstruction,o.sarBase,o.vMode,o.ev].map(x=>x??'').join('|')};
}
const row=(group,key,label,value,unit='',status='',basis='',sig='',guard='')=>({
 group,key,label:clean(label,220),value:compact(value),unit:clean(unit,35),status:clean(status,220),
 basis:clean(basis,480),sig:clean(sig,4300),guard:clean(guard,230)
});
const warn=(s)=>clean(s,230);
function collect(s,e){
 const d=e.PlanningEngine.study(s), t=d.selected, ctx=context(s,d);
 const from=e.Model.aggregate(s.houses,e.Model.options(s),s.shared,s.audit), {v,c}=from, rows=[], optimized=ctx.mode==='optimization';
 const teps=[
  ['land','Площадь расчётного контура',d.land,'м²',d.landSource],
  ['area','Площадь квартир',d.concept?t?.area:v.area,'м²'],
  ['sales','Продаваемая площадь жилья',d.concept?t?.area:v.sales,'м²',d.concept?'Сценарный ориентир по площади квартир':'Фактические исходные ТЭП'],
  ['q','Число квартир',d.concept?t?.q:v.apartments,'кв.'],
  ['people','Жители',d.concept?t?.forecastPop:v.population,'чел.'],
  ['commercial','Коммерческие площади',d.concept?t?.commercial:v.commercial,'м²'],
  ['gfa','Надземная площадь',d.concept?t?.gfa:v.gfa,'м²'],
  ['foot','Площадь застройки',d.concept?t?.footprint:v.footprint,'м²'],
  ['floors','Максимальная этажность',d.concept?t?.fl:s.houses.length&&s.houses.every(h=>compactNumber(h.floors)>0)?Math.max(...s.houses.map(h=>compactNumber(h.floors))):null,'эт.'],
  ['kz','Коэффициент застройки',d.kz?.current,'%'],
  ['kpd','Коэффициент плотности застройки',d.kpd?.current,'']
 ];
 for(const [k,l,val,u,b] of teps)rows.push(row('ТЭП','tep:'+k,l,val,u,optimized?'Условный сценарий подбора':d.concept?'Сценарная оценка':'По введённым ТЭП',optimized?ctx.basis:b||d.ref));
 const parks=[
  ['need','Потребность в жилых местах',d.concept?t?.housingPark:c.total],
  ['needL','Потребность: длительные',d.concept?t?.long:c.l],
  ['needG','Потребность: гостевые',d.concept?t?.short:c.g],
  ['actual','Предусмотрено по жилью',d.concept?null:c.project],
  ['actualL','Предусмотрено: длительные',d.concept?null:v.long],
  ['actualG','Предусмотрено: гостевые',d.concept?null:v.short],
  ['inL','Длительные на ЗУ',d.concept?null:v.longIn],
  ['inG','Гостевые на ЗУ',d.concept?null:v.shortIn],
  ['commNeed','Потребность: коммерция',d.concept?t?.publicPark:v.publicNeed],
  ['commFact','Предусмотрено: коммерция',d.concept?null:v.publicActual],
  ['balance','Баланс жилых мест',d.concept?null:c.diff]
 ];
 const parkBasis=e.Regional?.formula(s.opt)||'Региональный ориентир, применимость проверяется отдельно';
 const parkSig=ctx.parkMode+'|'+(c.kind||'');
 for(const [k,l,val] of parks)rows.push(row('Парковки','park:'+k,l,val,'м/м',optimized?'Условный сценарий подбора':d.concept?'Сценарная оценка':val==null?'Нет данных':c.conditional?'Требует сверки':'По базе расчёта',parkBasis,parkSig));
 const regText=d.site?.regStatus||s.gip?.land?.regStatus;
 rows.push(row('Регламент','reg:status','Статус градостроительного регламента',regText,'',regText?'По данным проекта':'Не указан','Учитывайте основания и применимость'));
 for(const item of e.Review34.matrix(s,d)){
  const {key,name,unit,fact,limit,code,note}=item,{sources}=item;
  const refs=(sources||[]).slice(0,5).map(x=>[x.doc,x.clause,x.edition].filter(Boolean).join(' · ')).filter(Boolean);
  const title=optimized?'Предварительно · условный сценарий':e.Review34.labels[code]||code, bas=[note,...refs].filter(Boolean).join(' · ');
  rows.push(row('Регламент','reg:'+key+':fact',name+' · факт',fact,unit,title,bas));
  rows.push(row('Регламент','reg:'+key+':lim',name+' · предел',limit,unit,title,bas));
 }
 for(const p of (s.maps30||[]).slice(0,20)){
  if(p.cad==null||!cadList(ctx.ids).includes(p.cad))continue;
  const rid='map:'+p.cad, sig=p.origin?'WGS84 · локальная проекция':clean(p.cad48?.crs||p.cad48?.coordinateSystem,120);
  const scope=p.coverageIncomplete?'Неполные слои':s.review34?.layers==='reviewed'?'Пользователь отметил сверку; проверьте актуальность':'Состав слоёв не подтверждён';
  const label='Карта '+p.cad;
  rows.push(row('Регламент',rid+':cover',label+' · состав слоёв',scope,'','',p.source));
  const map=e.Map30?.geometry;
  if(map){try{
    const g=map(p),guard=p.coverageIncomplete?'Неполные слои карты: дельта не рассчитывается.':!sig?'Система координат не названа.':'';
    rows.push(row('Регламент',rid+':land',label+' · площадь по координатам',g.land,'м²',scope,p.source,sig,guard));
    if(g.design!=null)rows.push(row('Регламент',rid+':design',label+' · пятно по координатам',g.design,'м²',scope,p.source,sig,guard));
   }catch{/* Матрица содержит сообщение о геометрии, результат не подставляется. */}}
 }
 const profiles=s.rso32?.profiles||[e.RSOEngine.empty()], n=e.Engineering19.passport(s,s.gip?.normative?.quick||{});
 const pKey=p=>JSON.stringify([p.scope||'project',normalized(p.label)||'весь жк',normalized(p.detail),cadList(p.cad),normalized(p.address)]);
 const counts=Object.create(null);for(const p of profiles)counts[pKey(p)]=(counts[pKey(p)]||0)+1;
 const rsoAbr={power:'Электроснабжение',water:'Водоснабжение',sewer:'Бытовые стоки',heat:'Теплоснабжение',rain:'Ливневая канализация',fire:'Пожарная вода',gas:'Газоснабжение',tel:'Связь'};
 for(const [i,p] of profiles.entries()){
  const z=e.RSOEngine.assess(s,p,n), pk=pKey(p), duplicate=counts[pk]>1;
  for(const [k,a] of Object.entries(z.systems)){
   const v=e.Executive42.line(k,a), c=a.c||{}, r=a.compared, calc=v.label||r?.label||'';
   const org=normalized(c.org), point=normalized(c.point), pointKey=org&&point?org+'|'+point:'';
   const group='Нагрузки и ТУ', title=clean(p.label||'Весь ЖК',85)+' · '+(rsoAbr[k]||a.short);
   const id='rso:'+pk+(duplicate?':duplicate:'+i:'')+':'+k;
   const quick={...e.Engineering19.quickDefaults,...s.gip?.normative?.quick};
   // Sign only the inputs that affect this resource. A regrouping is not a comparable circuit.
   const inputs=s.gip?.normative?.entries||[], water=['water','sewer'].includes(k);
   const layout=s.houses.map(h=>[normalized(h.name),e.Model.normalize(h).apartments]);
   const method=k==='power'?['ЭОМ',quick.stove,n.optimizationGroups?'подбор '+n.optimizationGroups.join('+'):'записей '+s.houses.length,n.grouping,quick.passportGroups,s.gip?.normative?.limits?.scheme29]:
    water?['ВК',quick.waterProfile,quick.population,s.opt?.popMode,s.vk31?.method,k==='sewer'?c.sewerMode:null]:
    k==='heat'?['ОВ',quick.analog,...(quick.analog==='yes'?[quick.heatRate,quick.commerceRate]:[])]:[k];
   const signature=canonical([method,quick.passportMode||'',quick.passportCase??'',
     k==='power'?[layout.length>1?layout:layout.length,inputs.map(t=>[t.name,t.apartments,t.stove,t.pf,t.typical])]:
     water?inputs.map(t=>[t.name,t.waterProfile,t.waterRate]):inputs.map(t=>t.name)]);
   const sources=[method.filter(Boolean).join(' · '),v.label,z.base,c.org,c.point,c.tuRef,c.basis,a.review].filter(Boolean).join(' · ');
   const status=optimized?'Условный сценарий подбора · ТУ не подтверждены':[a.status,v.badge[0]].filter(Boolean).join(' · ');
   const unfit=warn(duplicate?'Неоднозначный профиль РСО.':z.issue||v.na&&'Система отмечена неприменимой.'||v.stale&&'Основание расчёта изменилось.');
   const base=(signature.length+pk.length+pointKey.length>3700?'Сложная схема. Сопоставьте вручную.':'')||unfit||(!pointKey&&!(p.scope==='project'&&v.demandKind==='Оценка')?'Не установлена одна и та же точка подключения.':'');
   const tu=(signature.length+pk.length+pointKey.length>3700?'Сложная схема. Сопоставьте вручную.':'')||(optimized?'Нет подтверждённых ТУ для условного сценария.':'')||unfit||(!pointKey?'Не установлены РСО и точка подключения.':'')||(!r?.label?'Не определён режим сравнения по ТУ.':'');
   const loadSig=[signature,pk,pointKey,calc,v.demandKind,c.mode||'auto',c.hotScheme||'',c.powerType||''].join('|');
   const tuSig=[signature,pk,pointKey,normalized(c.tuRef),c.tuIssued66,c.tuUntil66,c.tuUnit66,c.tuRegime66,c.tuOrg66,c.tuPoint66,p.cad,p.address,normalized(c.basis),r?.label||'',c.hotScheme||'',c.powerType||''].join('|');
   rows.push(row(group,id+':demand',title+' · потребность',v.display,v.unit,status,sources,loadSig,base));
   rows.push(row(group,id+':request',title+' · запрос',v.stale||v.na?null:a.requested,a.requestUnit,status,sources,tuSig,tu));
   rows.push(row(group,id+':tu',title+' · лимит ТУ',v.na?null:v.limit,v.limitUnit,status,sources,tuSig,tu));
   rows.push(row(group,id+':reserve',title+' · подтверждённый запас',optimized?null:v.delta,v.limitUnit,status,sources,tuSig,tu));
  }
 }
 return {context:ctx,rows}
}
const groupNames={ready53:'Реестр сверки документов',opt:'Параметры проекта',shared:'Общие исходные данные',houses:'Дома',gip:'Паспорт и инженерия',planning:'Концепция',audit:'Аудит',review34:'Нормативная проверка',scenario:'Парковки',rso32:'Вводы и ТУ',decision35:'Паспорт решения',electric:'Электроснабжение',vk31:'ВК по этапам',maps30:'Карты участка',parcels46:'Карточки кадастра',stage27:'Сценарий проекта',link27:'Связь ТЭП'};
const fields={name:'Название',cad:'Кадастровый номер',land:'Площадь ЗУ, м²',area:'Площадь квартир, м²',sales:'Продаваемая площадь, м²',apartments:'Квартиры',commercial:'Коммерция, м²',population:'Жители',floors:'Этажность',scope:'Контур',contour:'Тип контура',region:'Регион',stage:'Стадия',long:'Длительные места',short:'Гостевые места',kz:'Кз, %',kpd:'КПЗ',gfa:'Надземная площадь, м²',footprint:'Площадь застройки, м²',limits:'Лимиты',point:'Точка подключения',tu:'Лимит ТУ',tuRef:'Реквизиты ТУ',org:'Организация',requested34:'Запрос',note:'Примечание',polys:'Координаты',floorTable:'Поэтажные ограничения'};
const ignored=new Set(['stamp','stamp34','adviceStamp','tepStamp','geometryStamp','geometryContext','transfer34','slots','active']);
const keysFor=(a,b)=>[...new Set([...Object.keys(a||{}),...Object.keys(b||{})])].sort((a,b)=>a.localeCompare(b,'ru',{numeric:true}));
function inputs(s1,s2){
 const diff=[];let truncated=false;
 const val=x=>x==null?'':typeof x==='object'?Array.isArray(x)?'Записей: '+x.length:txt(canonical(x),380):x;
 const add=(path,a,b)=>{
   if(diff.length>=DIFF_MAX){truncated=true;return}
   const group=groupNames[path[0]]||path[0],label=path.slice(1).map(k=>/^\d+$/.test(k)?'№'+(Number(k)+1):fields[k]||k).join(' › ')||group;
   diff.push({group,label,a:compact(val(a)),b:compact(val(b)),delta:null,unit:'',statusA:'',statusB:'',basisA:'',basisB:'',reason:'Изменение ввода',changed:true});
 };
 function visit(path,a,b){
  if(truncated||Object.is(a,b)||(a==null||a==='')&&(b==null||b===''))return;
  if(path.length>7||['polys','polygon','points','vertices','coordinates','design','designPolys','lines','floorTable','mix'].includes(path.at(-1))){
   if(!equal(a,b))add(path,Array.isArray(a)&&Array.isArray(b)&&a.length===b.length?'Предыдущая геометрия / данные':a,Array.isArray(a)&&Array.isArray(b)&&a.length===b.length?'Изменено, число записей: '+b.length:b);
   return
  }
  if((plain(a)||a==null||a==='')&&(plain(b)||b==null||b==='')&&(plain(a)||plain(b))||Array.isArray(a)&&Array.isArray(b)){
   for(const k of keysFor(a,b))if(!ignored.has(k))visit([...path,k],a?.[k],b?.[k]);
   return
  }
  if(!equal(a,b))add(path,a,b)
 }
 for(const k of Object.keys(groupNames))visit([k],s1[k],s2[k]);
 return {diff,truncated}
}
const noContext=(a,b)=>{
 if(a.region!==b.region)return 'Разные регионы.';
 if(a.scope!==b.scope||a.boundary!==b.boundary)return 'Разный вид расчётного контура.';
 if(!a.key||!b.key)return a.issue||b.issue||'Контур не определён.';
 if(a.key!==b.key)return 'Разный состав земельных участков или частей.';
 return ''
};
function compare(a,b){
 const ma=a.summary, mb=b.summary, ca=ma.context, cb=mb.context, draft=noContext(ca,cb),
  legacyLoads=a.engine!=='0.52'||b.engine!=='0.52',method=ca.calcMode!==cb.calcMode, differentVersion=a.engine!==b.engine;
 const am=new Map(ma.rows.map(r=>[r.key,r])), bm=new Map(mb.rows.map(r=>[r.key,r]));
 const ids=[...new Set([...am.keys(),...bm.keys()])], num=x=>typeof x==='number'&&Number.isFinite(x);
 const result=ids.map(key=>{
  const q=am.get(key),z=bm.get(key),r=q||z,a=q?.value??null,b=z?.value??null;
  let reason=draft;
  if(!reason&&key.endsWith(':power:demand')&&q?.sig!==z?.sig&&q&&z)reason='Изменились состав групп, схема, профиль или точка подключения. Сверьте распределение квартир и вводы.';
  if(!reason&&r.group==='Нагрузки и ТУ'&&(ma.context.mode==='legacy-optimization'||mb.context.mode==='legacy-optimization'||legacyLoads))reason='Ранее сохранённая схема без проверки состава нагрузок. Переснимите обе версии.';
  if(!reason&&(!q||!z))reason='Строка или профиль есть только в одной версии.';
  if(!reason&&q.unit!==z.unit)reason='Разные единицы измерения.';
  if(!reason&&method&&key!=='tep:land'&&key!=='reg:status')reason='Разные стадии или расчётные базы.';
  if(!reason&&differentVersion&&key!=='tep:land'&&key!=='reg:status')reason='Разные версии движка; арифметическая разница не выводится.';
  if(!reason&&(q.guard||z.guard))reason=q.guard||z.guard;
  if(!reason&&q.sig!==z.sig)reason=r.group==='Нагрузки и ТУ'?'Различаются схема, профиль, режим, расчётная база или точка подключения.':r.group==='Парковки'?'Изменилась методика парковочного расчёта.':'Разная система координат по данным карт.';
  const delta=!reason&&num(a)&&num(b)?Number((b-a).toPrecision(13)):null;
  if(!reason&&delta===null&&a!==b&&(a===null||b===null))reason='Прочерк — нет данных, не ноль.';
  return {group:r.group,label:r.label,key,a,b,delta,unit:q?.unit===z?.unit?r.unit:[q?.unit,z?.unit].filter(Boolean).join(' / '),
   statusA:q?.status||'',statusB:z?.status||'',basisA:q?.basis||'',basisB:z?.basis||'',reason,
   changed:a!==b||q?.status!==z?.status||q?.basis!==z?.basis||q?.sig!==z?.sig||q?.guard!==z?.guard};
 });
 const x=inputs(a.snapshot,b.snapshot);
 return {rows:[...result,...x.diff],contextReason:draft,method,differentVersion,truncated:x.truncated}
}
function checkSummary(s) {
 if(!plain(s)||!plain(s.context)||!Array.isArray(s.rows)||s.rows.length>1200)throw Error('Повреждены зафиксированные расчётные показатели.');
 const unique=new Set();
 for(const a of s.rows){if(!plain(a)||typeof a.key!=='string'||a.key.length>4100||unique.has(a.key)||['group','label','unit','status','basis','guard'].some(k=>typeof a[k]!=='string'||a[k].length>1400)||typeof a.sig!=='string'||a.sig.length>4300||
 !(a.value===null||typeof a.value==='string'&&a.value.length<=720||typeof a.value==='boolean'||Number.isFinite(a.value)))throw Error('Повреждена строка исторического расчёта.');unique.add(a.key)}
 for(const k of ['region','scope','stage','boundary','ids','key','issue','mode','basis','calcMode','parkMode'])if(typeof s.context[k]!=='string'||s.context[k].length>3200)throw Error('Повреждён контур исторического расчёта.');
 return s
}
function check(r,NG) {
 if(!plain(r)||!clean(r.id,90)||r.id.length>90||!clean(r.name,120)||r.name.length>120||typeof r.note!=='string'||r.note.length>500||
 !validDate(r.at)||typeof r.engine!=='string'||r.engine.length>32||!['capture','backup','legacy'].includes(r.origin)||!(r.sourceAt===null||validDate(r.sourceAt)))throw Error('Повреждён версионный снимок.');
 if(!plain(r.snapshot)||own(r.snapshot,'history50')||r.origin!=='backup'&&r.snapshot.decision35?.slots!=null||r.origin==='backup'&&(r.snapshot.decision35?.slots||[]).some(a=>own(a.snapshot||{},'history50')))throw Error('В снимок вложен архив или набор версий.');
 NG.validate(r.snapshot);checkSummary(r.summary);
 const x=r.summary.context, projected=context(r.snapshot,{concept:x.mode==='concept',balanced:x.calcMode.split('|')[1]==='balance',ref:x.basis});
 const legacyOptimization=!!r.snapshot.planning?.optimization49&&['tep','concept','legacy-optimization'].includes(x.mode);
 if(['region','scope','stage','boundary','ids','key','parkMode'].some(k=>x[k]!==projected[k])||(!legacyOptimization&&x.calcMode!==projected.calcMode)||(legacyOptimization&&x.calcMode.split('|').slice(1).join('|')!==projected.calcMode.split('|').slice(1).join('|')))throw Error('Контур сохранённых расчётов не соответствует снимку проекта.');
 if(legacyOptimization){
  // Read an earlier draft summary without recalculating its stored values or conflating its basis with the corrected engine.
  x.mode='legacy-optimization';x.calcMode=['legacy-optimization',...x.calcMode.split('|').slice(1)].join('|');
  x.basis='Ранее сохранённый условный сценарий подбора; исходные оценки сохраняются';
  for(const z of r.summary.rows)if(['ТЭП','Парковки','Нагрузки и ТУ'].includes(z.group))z.status='Ранее сохранённый условный сценарий; сверить расчётную базу';
 }
 return r
}
function make(s,e,opts={}){
 const ss=snapshot(s,e.NGSnapshot,opts.origin==='backup'),name=clean(opts.name,120);
 if(!name)throw Error('Введите название версии.');
 return check({id:clean(opts.id,90)||sid(),name,note:clean(opts.note,500),at:validDate(opts.at)||new Date().toISOString(),origin:opts.origin||'capture',
  sourceAt:validDate(opts.sourceAt),engine:clean(e.version,32)||'0.52',snapshot:ss,summary:collect(ss,e)},e.NGSnapshot);
}
function stringify(list,NG) {
 if(!Array.isArray(list)||list.length>MAX)throw Error('Не более '+MAX+' версий. Скачайте архив JSON и удалите ненужную версию.');
 const ids=new Set();
 list.forEach(r=>{check(r,NG);if(ids.has(r.id))throw Error('Повтор идентификатора версии.');ids.add(r.id)});
 const data=JSON.stringify({schema:'NG_HISTORY50',version:1,list});
 if(data.length>BUDGET)throw Error('История заняла слишком много места. Скачайте архив JSON и удалите ненужную версию.');
 return data
}
function auditSummary(r,e){
 const current=collect(r.snapshot,e),old=r.engine!=='0.52'||r.summary.context.mode==='legacy-optimization';
 const saved=new Map(r.summary.rows.map(x=>[x.key,x]));
 if(!old&&!equal(current,r.summary))throw Error('Сводка 0.52 расходится с моделью. Импорт остановлен. Сохраните исходный архив для разбора.');
 if(old){
   if(current.rows.length!==saved.size)throw Error('Сводка прежней версии неполна. Импорт остановлен. Сохраните исходный архив и откройте проект отдельно.');
   for(const v of current.rows){
    const was=saved.get(v.key);
    if(!was||was.group!==v.group||was.unit!==v.unit||was.value!==v.value)
     throw Error('Сводка прежней версии расходится со снимком · '+v.label+'. Импорт остановлен. Проверьте прежнюю методику и исходный архив.');
   }
 }
 return r
}
function parse(raw,NG,e) {
 if(raw==null)return [];
 if(typeof raw!=='string'||raw.length>BUDGET)throw Error('Локальный архив превышает лимит.');
 const o=JSON.parse(raw);
 if(!plain(o)||o.schema!=='NG_HISTORY50'||o.version!==1)throw Error('Неизвестный формат истории. Существующий архив не перезаписывается.');
 stringify(o.list,NG);
 const dep=(k,file)=>typeof module==='object'?require('./'+file+'.js'):root[k];
 e=e||{PlanningEngine:dep('PlanningEngine','planning-engine'),Model:dep('Model','model'),Review34:dep('Review34','review34-engine'),Regional:dep('Regional','regional'),RSOEngine:dep('RSOEngine','rso-engine'),Map30:dep('Map30','map-engine'),Engineering19:dep('Engineering19','engineering-engine'),Executive42:dep('Executive42','executive42')};
 o.list.forEach(r=>auditSummary(r,e));return o.list
}
function write(storage,list,NG,expected){
 const raw=stringify(list,NG);
 if(expected!==undefined&&storage.getItem(KEY)!==expected)throw Error('История изменена в другой вкладке. Повторите действие.');
 try{storage.setItem(KEY,raw)}catch(e){throw Error('Браузер не сохранил историю. Исходный проект сохранён; выгрузите архив JSON и освободите место.')}
 if(storage.getItem(KEY)!==raw)throw Error('Не удалось подтвердить запись истории.');
 return raw
}
function exportPack(list,NG){
 return NG.pack(list.map(({id,name,snapshot:s,summary,at,note,origin,sourceAt,engine})=>({id,variant:name,snapshot:s,history50:{v:1,summary,at,note,origin,sourceAt,engine}})));
}
function importPack(obj,e){
 const rs=e.NGSnapshot.unpack(obj), note='Импорт из прежней резервной копии. Показатели пересчитаны на текущей версии; дата исходного снимка не установлена.';
 if(rs.length>MAX)throw Error('Выберите архив с не более чем '+MAX+' версиями.');
 const list=rs.flatMap(r=>{
  const h=r.history50, name=clean(r.variant,120)||'Импорт';
  if(own(r,'history50')&&h?.v!==1)throw Error('Повреждён заголовок истории. Импорт остановлен.');
  if(h?.v===1){
   return [auditSummary(check({id:clean(r.id,90)||sid(),name,snapshot:snapshot(r.snapshot,e.NGSnapshot,h.origin==='backup'),summary:clone(h.summary),at:h.at,note:h.note,sourceAt:h.sourceAt,origin:h.origin,engine:h.engine},e.NGSnapshot),e)]
  }
  const slots=r.snapshot.decision35?.slots||[], active=r.snapshot.decision35?.active;
  if(slots.length)return slots.map(t=>make(t.id===active?r.snapshot:t.snapshot,e,{name:t.name||name,note,origin:'legacy'}));
  return [make(r.snapshot,e,{name,note,origin:'legacy',sourceAt:validDate(r.createdAt||r.date)})];
 });
 if(list.length>MAX)throw Error('Во вложенных вариантах больше '+MAX+' снимков. Импортируйте проекты отдельно.');
 return list
}
function merge(current,incoming){
 // Imported legacy projects get a new local id and import time on each read.
 const sig=r=>canonical([r.name,r.origin==='legacy'?null:r.at,r.sourceAt,r.note,r.engine,r.origin,r.snapshot,r.summary]);
 const seen=new Set(current.map(sig)), ids=new Set(current.map(r=>r.id)), list=[...current];
 for(const r of incoming){
  const k=sig(r);if(seen.has(k))continue;seen.add(k);
  let id=r.id;while(ids.has(id))id=sid();ids.add(id);list.push({...r,id})
 }
 return list
}
const quote=v=>{
 let s=v===null||v===undefined?'':typeof v==='boolean'?v?'Да':'Нет':String(v);
 if(typeof v==='string'&&/^\s*[=+\-@\t\r\n]/.test(s))s="'"+s;
 return '"'+s.replace(/"/g,'""')+'"'
};
function csv(a,b,c=compare(a,b)){
 const title=['Раздел','Показатель','A · '+a.name,'B · '+b.name,'Δ B − A','Ед.','Статус A','Статус B','Основание A','Основание B','Примечание'];
 const data=[[...title],['Контур','Сопоставимость',a.summary.context.ids,b.summary.context.ids,null,'','','','','',c.contextReason||'Один расчётный контур'],...c.rows.map(r=>[r.group,r.label,r.a,r.b,r.delta,r.unit,r.statusA,r.statusB,r.basisA,r.basisB,r.reason])];
 if(c.truncated)data.push(['Исходные данные','Показана только первая часть изменений']);
 return '\uFEFF'+data.map(r=>r.map(quote).join(';')).join('\r\n')
}
const api={KEY,MAX,BUDGET,context,collect,make,snapshot,parse,stringify,write,exportPack,importPack,merge,compare,inputs,csv,clone};
if(typeof module==='object')module.exports=api;else root.History50=api;
})(typeof window==='undefined'?globalThis:window);
