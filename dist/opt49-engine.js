(function(root){
'use strict';
const node=typeof module==='object',P=node?require('./planning-engine.js'):root.PlanningEngine,
  Q=node?require('./potential-engine.js'):root.Potential24,
  M=node?require('./model.js'):root.Model,
  D=()=>node?require('./land-doc-engine.js'):root.LandDocs,
  R=()=>node?require('./review34-engine.js'):root.Review34,
  S=()=>node?require('./snapshot.js'):root.NGSnapshot;
const MAX=240, EPS=1e-8, own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),
  text=x=>String(x??'').trim(), clone=x=>JSON.parse(JSON.stringify(x)),
  uniq=a=>[...new Set(a.filter(Boolean))], n=x=>P.n(x);
const loadKeys={
 elec:['Квартирная ЭОМ','кВт'],
 water:['Хозяйственная вода жилья','м³/сут'],
 heat:['ОВ по площади квартир, аналог','кВт']
};
const labels={floorMin:'От, этажей',floorMax:'До, этажей',floorStep:'Шаг этажности',
 kzMin:'Пятно от, % полезной площади',kzMax:'Пятно до, % полезной площади',kzStep:'Шаг пятна, п. п.',
 eff:'Доля площади квартир, %',avg:'Средняя квартира, м²',comm:'Доля коммерции, %',people:'Жителей на квартиру',
 under:'Подземные жилые места, %',storeyHeight:'Условная высота этажа, м',heightReserve:'Условная надбавка по высоте, м',
 minHomes:'Минимум квартир',parkingMax:'Потолок общей потребности м/м',elecMax:'Потолок квартирной ЭОМ, кВт',waterMax:'Потолок воды жилья, м³/сут',heatMax:'Потолок ОВ жилья по аналогу, кВт'};
const scoring={area:'Максимум площади квартир',homes:'Максимум квартир',foot:'Минимум пятна при заданном числе квартир',parking:'Минимум потребности м/м при заданном числе квартир'};
const limitsFound={
  kz:'Кз, %',kpd:'КПЗ',floors:'Этажей не более',height:'Высота, м (расчётная проверка)',
  minFloors:'Этажей не менее',density:'Плотность, чел./га',maxFootprint:'Предел пятна по сверенной карте, м²',
  parkCap:'Введённая вместимость, м/м'};
const cadOf=(x)=>R().cad(text(x)), stamp=s=>R().stamp(s);
const error=e=>({error:e,warnings:[]});
function context(s){
 if(!s?.opt||!Array.isArray(s.houses)||!s.shared)return error('Нет открытого проекта.');
 if(s.opt.scope!=='shared')return error('Подбор выполняется только по одному общему расчётному контуру. Для отдельных ЗУ откройте отдельные проекты.');
 const g=s.gip?.land||{}, raw=s.planning?.site?.demo?{}:(s.planning?.site||{}), dl=s.decision35?.land;
 if(dl?.mode==='project'&&(dl.parts||[]).length)return error('Активен проектный контур с добавляемыми частями. Сначала выделите один расчётный ЗУ; правила отдельных частей нельзя распространять на весь контур.');
 const codes=uniq([raw.cad,g.cad,dl?.main?.cad].flatMap(cadOf)), cad=codes[0]||'';
 if(codes.length>1)return error('В паспорте, концепции или решении указаны разные кадастровые номера. Сверьте границы, прежде чем подбирать.');
 if([g.regStatus,raw.regStatus].includes(D().NOT_SET))return error(D().NOT_SET+' по исходным данным. Подбор вместимости остановлен до выяснения режима участка.');
 if(g.vri==='prohibited'||R().effective(s,'vri')==='no')return error('В исходных данных МКД не допускается. Подбор жилой застройки остановлен.');
 const d=P.study(s), land=d.land;
 const ls=(node?require('./locks71.js'):root.Locks71).status(s,land);if(ls.error)return error(ls.error);
 const maps=(s.maps30||[]).filter(p=>!/^Учебный контур/.test(p.source||''));
 if(maps.some(p=>p.cad===cad&&p.opt?.stop))return error('На карте отмечен запрет МКД. Сначала уточните его правовое основание.');
 if(R().stop51(s))return error(R().stop51(s));
 const conflict=R().matrix(s,d).find(r=>r.code==='conflict'&&['vri','kz','kpd','floors','height','park','green'].includes(r.key));
 if(conflict)return error('Конфликт в матрице · '+conflict.name+'. Сверьте источники и ручные значения.');
 if([g.regStatus,raw.regStatus].some(v=>v&&/не\s*(?:определ|установ|извест|утверж|подтверж)|нет (данных|регламент)/i.test(v)))return error('Регламент не определён. Проверьте ГПЗУ.');
 if([g.vri,raw.vri].some(v=>['no','prohibited'].includes(v)))return error('МКД не допускается.');
 if(cad){try{(node?require('./map-engine.js'):root.Map30).number(cad,s.opt.region)}catch{return error('Проверьте кадастровый номер и регион.')}}
 if(!cad||!D().validCad(cad))return error('Для подбора нужна привязка к одному кадастровому номеру.');
 if(!(land>0)||land>100000000)return error('Для подбора нужна положительная площадь общего ЗУ до 100 000 000 м².');
 if([n(raw.land),n(g.land),n(dl?.main?.area)].some(v=>v>0&&Math.abs(v-land)>.01))return error('Площади участка расходятся между ТЭП, паспортом, концепцией или решением. Сверьте контур до расчёта.');
 if(d.z?.error)return error(d.z.error);
 const prior=s.planning?.optimization49,previous=n(prior?.settings?.dog51);
 const replaceDog=prior&&prior.cad===cad&&prior.region===s.opt.region&&prior.land===land&&previous!=null&&previous>0&&n(prior.basis51?.limits?.reserve)===n(d.site.reserve)&&n(d.site.reserve)>=previous?previous:0;
 const site={...d.site}, warnings=[...d.warnings], matched=(k)=>{
   const a=g.provenance?.[k];
   return !!(a&&cad&&text(g.cad)===cad&&a.parcel===cad&&text(a.value)===text(g[k])&&!D().stale(g,a));
 };
 const floorRaw=text(g.floorTable||raw.floorTable), table=floorRaw?D().floorLimits(floorRaw):[];
 if(floorRaw&&(!table.length||!matched('floorTable')||text(g.floorTable)!==floorRaw||text(raw.floorTable)&&text(raw.floorTable)!==floorRaw))
   return error('Таблица Кз / КПЗ не сверена для этого кадастрового номера или источники расходятся. Перепроверьте принятый ГПЗУ.');
 if(table.length)site.floorTable=floorRaw;
 else delete site.floorTable;
 if([g.regStatus,raw.regStatus].some(Boolean)&&!matched('regStatus'))warnings.push('Статус регламента не связан с принятой выпиской для этого ЗУ.');
 for(const k of ['maxKz','maxKpd','maxFloors','maxHeight','minArea','maxArea']){
   const a=g.provenance?.[k];
   if(a&&D().stale(g,a))return error('В паспорте есть устаревшие поля ГПЗУ по другому участку. Обновите источники, прежде чем подбирать.');
 }
 const lim=(...v)=>{const a=v.filter(Number.isFinite);return a.length?Math.min(...a):null};
 const profile=s.planning?.potential?.profile, areaOk=Math.abs((n(s.planning?.potential?.land)??0)-land)<=.01,
  zones=uniq([text(raw.zone),text(g.zone)]), profileZone=zones.length===1&&text(profile?.zone)===zones[0];
 const pl=cad&&Q.profileValid(profile,s.opt,s,land)&&areaOk&&profileZone?Q.profileLimits(profile,s.opt,s,land):{};
 if(profile?.accepted&&!own(pl,'kz'))warnings.push('Подтверждённый профиль раздела «Четыре контура» не перенесён: сверить соответствие зоны, площади и кадастрового номера.');
 const minArea=Math.max(n(raw.minArea)??0,n(g.minArea)??0,pl.minArea??0),
   maxArea=lim(n(raw.maxArea),n(g.maxArea),pl.maxArea), height=lim(R().effective(s,'height'),n(g.maxHeight),n(raw.height),n(s.audit?.heightMax),pl.height);
 if(land<minArea-EPS||maxArea!=null&&land>maxArea+EPS)return error('Площадь ЗУ за пределами введённой применимой вилки. Нужна отдельная проверка.');
 if([g.maxHeight,raw.height,s.audit?.heightMax,g.minArea,g.maxArea,raw.minArea,raw.maxArea].some(v=>text(v)&&n(v)==null))return error('Проверьте числовые пределы площади и высоты в исходных данных.');
 
 if([g.vri,raw.vri].includes('conditional')&&R().effective(s,'vri')!=='yes')return error('ВРИ условный. Требуется отдельное решение о допустимости МКД в матрице для этого ЗУ.');
 if(R().effective(s,'vri')!=='yes')warnings.push('Допустимость МКД для ЗУ не подтверждена всей матрицей.');
 const geo=R().geometry(s,land);
 if(s.parcels46?.some(x=>x.cad===cad&&x.coverageIncomplete===true)&&!geo?.applied)return error('Ограничения карточки неполны. Загрузите и сверьте карту.');
 // Do not trust a stale cached/copied number as a confirmed footprint bound.
 delete site.maxFootprint;
 if(maps.length&&!geo?.applied)return error('Подбор остановлен. Нужна единственная сверенная карта данного ЗУ и применение отсечения. '+geo.reason);
 if(geo?.applied){
   if(site.exclusionConflict||[raw.excluded,g.union==='yes'?g.excluded:null].some(v=>text(v)&&(n(v)==null||n(v)+1e-5<geo.g.hard)))return error('Ручное исключение меньше запретной площади карты. Сверьте объединение зон.');
   if(geo.p.opt.limit<=0||geo.p.opt.kz<=0)return error('Нулевой предел карты. Подбор остановлен.');
   site.floors=lim(n(site.floors),geo.p.opt.limit,geo.p.opt.floors);
   site.kz=lim(n(site.kz),geo.p.opt.kz);
   warnings.push('Применены пределы карты как ограничения сценария. Этажи до '+site.floors+', Кз до '+site.kz+'%. Для изменения пересмотрите карту и повторите сверку.');
   if(geo.p.opt.stop)return error('На сверенной карте отмечен запрет МКД.');
   if(Number.isFinite(geo.g.free))site.maxFootprint=geo.g.free;
   if(!text(site.excluded)&&Number.isFinite(geo.g.hard))site.excluded=geo.g.hard;
 }else warnings.push('Сверенная геометрия к подбору не применена; ЗОУИТ, площадь допустимого пятна и посадку нужно проверить отдельно.');
 for(const k of ['floors','kz','kpd','density']){
   const b=lim(n(site[k]),R().effective(s,k),pl[k]);
   if(b==null)delete site[k];else site[k]=b;
 }
 if(pl.greenMinPct!=null)site.green=Math.max(n(site.green)??0,pl.greenMinPct);
 if(pl.parkPerFlat!=null){
   if(n(site.parkPerFlat)==null&&text(site.parkPerFlat))return error('Проверьте ручной коэффициент парковок.');
   // A manual override can be less restrictive than the regional requirement.
   // Preserve the region formula unless the project already uses a manual value:
   // profile minimum is compared independently to the regional housing result.
   warnings.push('ПЗЗ содержит отдельный минимум парковок на квартиру; проверяется наряду с базовой формулой.');
 }
 if(site.parkPerFlat!==undefined&&text(site.parkPerFlat))warnings.push('В концепции задан ручной коэффициент парковок. Региональный расчёт и открытые гостевые нужно сверить отдельно.');
 if(!site.balance24)warnings.push('Баланс полезной площади неполный: проект в режиме без автоматических резервов.');
 if(height==null)warnings.push('Нет предельной высоты. Число этажей само по себе её не заменяет.');
 if(n(site.parkCap)==null)warnings.push('Вместимость парковки не задана; показана потребность, а не обеспеченность.');
 const rso=s.rso32?.profiles?.[s.rso32.active], tu=!!(Object.values(rso?.systems||{}).some(r=>text(r?.tu))||Object.entries(s.gip?.normative?.limits||{}).some(([k,v])=>k!=='scheme29'&&text(v)));
 if(tu)warnings.push('Лимиты ТУ текущего проекта не перенесены автоматически: расчетные границы сценариев и вводы могут отличаться.');
 if(table.length)warnings.push('Кз и КПЗ берутся для точного числа этажей по принятой строке ГПЗУ; интерполяции нет.');
 if(own(pl,'kz'))warnings.push('Учтён согласованный по зоне и площади профиль ПЗЗ вместе с более строгими введёнными пределами.');
 if(ls.lock)warnings.push('Фиксация: '+(node?require('./locks71.js'):root.Locks71).summary(ls.lock)+'. '+(ls.lock.footprint!=null?'Диапазон пятна заменён фиксированной площадью. ':'')+(ls.lock.parking!=null?'Потребность ограничена фиксированной вместимостью на ЗУ; внеучастковые места не засчитываются.':''));
 return {...(ls.lock?{lock71:ls.lock}:{}),site,replaceDog,credit52:prior&&prior.cad===cad&&prior.region===s.opt.region&&prior.land===land?n(prior.settings?.credit52):null,land,landSource:d.landSource,cad,table,geo:!!geo?.applied,height,minFloors:pl.minFloors,profilePark:pl.parkPerFlat,
   parkOverrides:!!text(site.parkPerFlat),warnings:uniq(warnings),tu,sources:d.sources};
}
function defaults(s,c=context(s)){
 const b=P.cases[1],all=c.table?.map(r=>r.floor)||[];
 const raw=s.planning?.potential?.assumptions||{};
 const floors=n(c.site?.floors);
 let floorMax=all.at(-1)??(floors==null?14:Math.max(1,Math.min(floors,20))), floorMin=all[0]??Math.min(5,floorMax);
 if(floors>0&&floorMin<=floors)floorMax=Math.min(floorMax,floors);
 let kzMax=n(c.site?.kz);kzMax=kzMax!=null&&kzMax>0?Math.min(35,kzMax):35;
 const kzMin=Math.min(15,kzMax);
 return {floorMin,floorMax,floorStep:1,kzMin,kzMax,kzStep:5,
  eff:b.eff,avg:b.avg,comm:b.comm,people:b.people,under:b.under,
  storeyHeight:n(raw.storeyHeight)>0?n(raw.storeyHeight):Q.defaults.storeyHeight,heightReserve:n(raw.heightReserve)??Q.defaults.heightReserve,
  minHomes:'',parkingMax:'',elecMax:'',waterMax:'',heatMax:'',objective:'area'};
}
function read(s,c,input){
 const values={...defaults(s,c),...input}, a={};
 for(const [k,min,max,int,opt] of [
  ['floorMin',1,200,true],['floorMax',1,200,true],['floorStep',1,200,true],
  ['kzMin',.01,100],['kzMax',.01,100],['kzStep',.01,100],['eff',1,100],['avg',1,1000],
  ['comm',0,99],['people',.01,30],['under',0,100],['storeyHeight',.1,50],['heightReserve',0,100],
  ['minHomes',1,1e8,true,true],['parkingMax',0,1e8,true,true],['elecMax',0,1e8,false,true],
  ['waterMax',0,1e8,false,true],['heatMax',0,1e8,false,true]
 ]){
  const v=n(values[k]);
  if(opt&&!text(values[k])){a[k]=null;continue;}
  if(v==null||v<min||v>max||int&&!Number.isSafeInteger(v))throw Error('Проверьте ввод: '+labels[k]+'.');
  a[k]=v;
 }
 const objective=String(values.objective);
 if(!own(scoring,objective))throw Error('Выберите критерий подбора.');
 if(['parking','foot'].includes(objective)&&a.minHomes==null)throw Error('Для минимизации задайте требуемое число квартир.');
 if(a.floorMax<a.floorMin||a.kzMax<a.kzMin||a.eff+a.comm>100+EPS)throw Error('Проверьте диапазоны и доли: минимум ≤ максимум, жильё + коммерция ≤100%.');
 // The declaration belongs to this run only. A changed project invalidates the run.
 const field=(k,len=180)=>text(values[k]).slice(0,len);
 const proof={doc51:field('doc51'),date51:field('date51',10),zone51:field('zone51',60),expert51:field('expert51',80),confirmed51:field('confirmed51'),reason51:field('reason51',300)};
 const date=Date.parse(proof.date51),now=new Date(),today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
 if(!/\d/.test(proof.doc51)||[proof.doc51,proof.expert51,proof.zone51].some(R().unknown52)||!/^[а-яёa-z0-9][а-яёa-z0-9. _()/-]*$/i.test(proof.zone51)||!/[а-яёa-z]/i.test(proof.zone51))throw Error('Регламент не подтверждён. Укажите точный код зоны, документ и специалиста.');
 if(/не\s*(?:установ|извест|определ)|^нет$/i.test(proof.zone51)||proof.confirmed51!=='yes'||!/[а-яёa-z]{2}/i.test(proof.doc51)||proof.doc51.length<8||!/[а-яёa-z]{2}/i.test(proof.expert51)||!/[а-яёa-z0-9]/i.test(proof.zone51)||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(proof.date51)||!Number.isFinite(date)||new Date(date).toISOString().slice(0,10)!==proof.date51||date>today)throw Error('Регламент и ВРИ не подтверждены. Нужны документ, дата, зона, специалист и явная сверка.');
 if([s.gip?.land?.zone,s.planning?.site?.demo?'':s.planning?.site?.zone].some(z=>text(z)&&text(z)!==proof.zone51))throw Error('Зона расходится с паспортом или концепцией. Сверьте источники.');
 for(const k of ['kz','kpd','floors']){
   const key=k+'51',v=n(values[key]);
   if(v==null&&c.table.length&&!text(values[key]))continue;
   if(!(v>0)||k==='kz'&&v>100||k==='floors'&&(!Number.isInteger(v)||v>200))throw Error('Подтвердите Кз, КПЗ и этажность по документам или примите точную таблицу ГПЗУ.');
   proof[key]=v;c.site[k]=Math.min(n(c.site[k])??Infinity,v);
 }
 const excl=n(values.excluded51),dog=n(values.dog51);
 if(excl==null||excl<0||excl>=c.land||excl+1e-5<Math.max(n(c.site.excluded)??0,s.gip?.land?.union==='yes'?n(s.gip.land.excluded)??0:0))throw Error('Сверьте объединённую площадь исключений. Она не может быть меньше уже учтённых запретов.');
 if(dog==null||dog<0||dog>=c.land||proof.reason51.length<8||!/[а-яёa-z]{3}/i.test(proof.reason51))throw Error('Укажите дополнительную площадь площадки выгула и обоснуйте её учёт. Ноль также требует пояснения.');
 const credit=n(values.credit52??0),base=n(c.site.reserve);
 if(c.replaceDog&&dog===0&&credit===0&&!/не примен|не требу|освобожд|исключ[её]н/i.test(proof.reason51))throw Error('Для замены прежней площадки нулём укажите зачтённую часть или основание исключения.');
 if(credit==null||credit>c.land||credit+dog>c.land)throw Error('Уточните уже зачтённую часть площадки.');
 if(['tver','batino'].includes(s.opt.region)){
  if(dog+credit>0&&dog+credit<20)throw Error('Проверьте общую площадь выгула по п. 102. Для контрольного минимума 20 м² укажите и ранее зачтённую часть.');
  if(!dog&&!credit&&(/(?:не\s+(?:учт|зачт)|нет мест|не предусмотр)/i.test(proof.reason51)||!/(?:учт[её]н|зачт[её]н|не примен|не требу|освобожд|исключен|исключён)/i.test(proof.reason51)))throw Error('Обоснуйте ноль. Укажите, где учтена площадка или почему требование не применяется.');
 }
 if(base!=null)c.site.reserve=base-c.replaceDog+dog;
 proof.credit52=credit;
 if(c.replaceDog)c.warnings.push('Предыдущая добавка '+c.replaceDog+' м² заменена новой. Итоговый резерв '+c.site.reserve+' м².');
 c.site.excluded=excl;
 return {...a,objective,...proof,excluded51:excl,dog51:dog};
}
const range=(min,max,step,maxN,edge)=>{
 const steps=Math.floor((max-min)/step+1e-8);
 if(steps+1>maxN)throw Error('Слишком мелкий шаг: не более '+MAX+' сочетаний. Сузьте диапазон или увеличьте шаг.');
 const a=Array.from({length:steps+1},(_,i)=>+(min+i*step).toFixed(8));
 if(edge&&max-a.at(-1)>1e-8)a.push(max);
 return a;
};
const packCase=(floors,kz,a)=>({name:floors+' эт. · '+kz+'% полезной площади',floors,kz,eff:a.eff,avg:a.avg,comm:a.comm,people:a.people,under:a.under});
const concrete=(stat,k,v,limit,unit)=>{
 if(limit==null)return;
 if(v==null)stat.open.push(k+': нет сопоставимой оценки');
 else if(v>limit+EPS)stat.stop.push(k+' выше потолка '+limit+' '+unit);
};
function run(s,input){
 const c=context(s);
 if(c.error)return c;
 let a,floors,kzs;
 try{
  a=read(s,c,input);
  const search=c.table.length?c.table.map(r=>r.floor).filter(f=>f>=a.floorMin&&f<=a.floorMax):range(a.floorMin,a.floorMax,a.floorStep,MAX,false);
  floors=search.filter(f=>(c.site.floors==null||f<=c.site.floors)&&(c.minFloors==null||f>=c.minFloors)&&
    (c.height==null||f*a.storeyHeight+a.heightReserve<=c.height+EPS));
  if(!floors.length)return {...c,error:'В диапазоне нет этажности, допустимой по заданным пределам и/или таблице ГПЗУ.',settings:a};
  if(c.lock71?.footprint!=null){
   if(['foot','parking'].includes(a.objective))throw Error('Минимизация с изменением пятна недоступна при фиксированном пятне. Выберите максимум квартир или площади.');
   const usable=c.land-c.site.excluded;
   if(!(usable>0)||c.lock71.footprint>usable)throw Error('Фиксированное пятно превышает полезную площадь участка.');
   kzs=[100*c.lock71.footprint/usable];
  }else kzs=range(a.kzMin,a.kzMax,a.kzStep,MAX,true);
  if(kzs.length*floors.length>MAX)throw Error('Сочетаний '+kzs.length*floors.length+'. Допускается до '+MAX+'; сузьте диапазон или увеличьте шаг.');
 }catch(e){return {...c,error:e.message};}
 const configs=floors.flatMap(f=>kzs.map(k=>packCase(f,k,a))),
  sourceSite={...c.site,cases:configs,land:c.land},
  minimal=['parking','foot'].includes(a.objective);
 // Compare the same requested apartment count when minimizing something else.
 // Feed the target-sized footprint back into the same shared design kernel.
 // This is a geometric envelope, not an actual placement.
 const calc=minimal?{rows:configs.map(config=>{
   const target=a.minHomes*a.avg*100/a.eff/config.floors;
   const physical=P.concepts(s,{...sourceSite,cases:[config]});
   if(physical.error||physical.rows[0].error)return {error:physical.error||physical.rows[0].error};
   const p={...sourceSite,cases:[config],maxFootprint:Math.min(n(c.site.maxFootprint)??Infinity,target)};
   const x=P.concepts(s,p);if(x.error||x.rows[0].error)return x.error?{error:x.error}:x.rows[0];
   const row=x.rows[0];row.limits=[{name:'Цель задания',max:a.minHomes},...physical.rows[0].limits.filter(l=>l.max<physical.rows[0].limits[0].max||l===physical.rows[0].limits[0])];row.limiting='Цель задания · '+a.minHomes+' квартир';return row;
 })}:P.concepts(s,sourceSite);
 if(calc.error)return {...c,error:calc.error};
 const quick={...s.gip?.normative?.quick}, optLoad={loads:quick,assumptions:{}};
 const originalCommerce=n(s.shared.publicNeed)>0?M.aggregate(s.houses,M.options(s),s.shared,s.audit).v.commercial:null;
 const rejected=[], admitted=[], seen=new Set(), duplicates={n:0};
 for(let i=0;i<calc.rows.length;i++){
  const config=configs[i], r=calc.rows[i], id=config.floors+':'+config.kz;
  const why=x=>rejected.push({id,floors:config.floors,kz:config.kz,reason:x});
  if(r.error){why(r.error);continue;}
  if(c.site.minPark52!=null&&a.parkingMax!=null&&c.site.minPark52>a.parkingMax){why('Минимум парковки участка '+c.site.minPark52+' выше потолка '+a.parkingMax+'.');continue;}
  if(minimal&&c.site.minGreen52!=null&&c.site.minGreen52+a.minHomes*a.avg*100/a.eff/config.floors>c.land-c.site.excluded+EPS){why('Пятно и минимум озеленения '+c.site.minGreen52+' м² превышают полезную площадь.');continue;}
  if(!(r.q>0)||r.remaining!=null&&r.remaining< -EPS){why('Ненулевой вариант не размещается по известному балансу.');continue;}
  if(a.minHomes!=null&&r.q<a.minHomes){why('Меньше заданного числа квартир.');continue;}
  if(seen.has(config.floors+':'+r.q)){duplicates.n++;continue;}
  seen.add(config.floors+':'+r.q);
  // Same regional formula, without the scenario reduction. A user override never hides a more onerous known housing requirement.
  const norm=M.calc(M.normalize({area:r.area,apartments:r.q,population:r.forecastPop,land:c.land,commercial:r.commercial,gfa:r.gfa,footprint:r.footprint}),
    M.options(s,{...s.opt,reduction:'none',popMode:'project'}));
  const profileNeed=c.profilePark!=null?M.ceil(r.q*c.profilePark):null,
   housingMin=Number.isFinite(norm.total)?Math.max(norm.total,profileNeed??0):null;
  if(Number.isFinite(r.housingPark)&&housingMin!=null&&r.housingPark<housingMin){
   // A lower override can also have understated surface area; never merely overwrite the parking number.
   why('Баланс рассчитан с '+r.housingPark+' жил. м/м, но известный минимум — '+housingMin+'. Уточните норматив парковок и пересчитайте.');continue;
  }
  const v=M.normalize({name:'Условный сценарий',area:r.area,sales:r.area,gfa:r.gfa,footprint:r.footprint,apartments:r.q,population:r.forecastPop,land:c.land,commercial:r.commercial});
  const load=Q.loads(s,optLoad,{v,pop:r.forecastPop},'potential'), engineering={elec:load.values.elec??null,water:load.values.water??null,
   sewer:load.values.sewer??null,heat:load.values.heat??null,groups:load.groups,part:load.part,estimated:load.estimated,reason:load.reason};
  const stat={stop:[],open:[]};
  if(n(s.shared.publicNeed)>0){
   const initial=originalCommerce;
   if(initial==null||Math.abs(initial-r.commercial)>.005)stat.open.push('Площадь коммерции изменилась. Уточните задание на машино-места для нового состава.');
  }
  const complete=Number.isFinite(r.parking)&&Number.isFinite(r.remaining)&&Number.isFinite(r.publicPark)&&!!c.site.balance24;
  if(!complete)stat.open.push('Неполная потребность или баланс территории. Задайте резервы и пересчитайте.');
  const parkTrusted=complete&&r.parkingKind!=='long'&&Number.isFinite(norm.total)&&!r.normConditional&&!c.parkOverrides;
  if(!parkTrusted)stat.open.push('Требуется полная проверка нормы парковок');
  if(r.parkingKind==='long')stat.open.push('Региональная формула не покрывает все категории парковок');
  const compareParking=a.parkingMax!=null&&n(c.site.parkCap)!=null?Math.min(a.parkingMax,n(c.site.parkCap)):a.parkingMax??n(c.site.parkCap);
  concrete(stat,'Машино-места',r.parking,compareParking,'м/м');
  if(compareParking!=null&&!parkTrusted&&r.parking<=compareParking)stat.open.push('Потолок парковки нельзя подтвердить по неполной/ручной норме');
  for(const [k,[label,unit]] of Object.entries(loadKeys))concrete(stat,label,engineering[k],a[k+'Max'],unit);
  if(stat.stop.length){why(stat.stop.join(' · '));continue;}
  if(a.objective==='parking'&&(!Number.isFinite(r.parking)||!parkTrusted))stat.open.push('Потребность в парковке неполная — в ранжировании по м/м не участвует');
  const limiting=r.limiting||r.limits.filter(x=>x.max===r.q).map(x=>x.name).join(', ');
  admitted.push({id,floors:r.fl,searchKz:config.kz,housing:r.q,sales:r.area,commercial:r.commercial,gfa:r.gfa,footprint:r.footprint,
   kz:r.kz,kpd:r.kpd,height:r.fl*a.storeyHeight+a.heightReserve,land:c.land,population:r.forecastPop,
   normPopulation:r.normPop,parking:r.parking,parkingHousing:r.housingPark,parkingCommercial:r.publicPark,long:r.long,guest:r.short,
   underground:r.underground,surface:r.surface,remaining:r.remaining,normFloor:r.normFloor,normKz:r.normKz,normKpd:r.normKpd,
   greenArea:r.greenArea,extraPark52:r.extraPark52,engineering,limiting,limits:r.limits,open:uniq(stat.open),missing:r.missing||[],parkTrusted,canSave:!!c.cad&&!stat.open.length});
 }
 const objective=(x)=>a.objective==='foot'?x.footprint:a.objective==='parking'?x.parkTrusted?x.parking:Infinity:a.objective==='homes'?-x.housing:-x.sales;
 admitted.sort((x,y)=>(!x.open.length?0:1)-(!y.open.length?0:1)||objective(x)-objective(y)||y.sales-x.sales||x.floors-y.floors||x.searchKz-y.searchKz);
 return {stamp:stamp(s),context:c,settings:a,rows:admitted,eligible:admitted.filter(r=>!r.open.length).length,rejected,
  combinations:configs.length,duplicates:duplicates.n,comparedFloors:floors,matchedFloorTable:!!c.table.length};
}
function clean(s){const a=clone(s),d=a.decision35||{};delete d.slots;delete d.active;a.decision35=d;return a}
function commit(s,result,id,label,seed){
 if(!result||result.error||result.stamp!==stamp(s))throw Error('Проект изменился после подбора. Пересчитайте варианты.');
 const verified=run(s,result.settings);
 const r=verified.rows?.find(x=>x.id===id);
 if(!r?.canSave)throw Error('Вариант нельзя сохранить: нужна привязка участка и сопоставимые оценки по заданным ограничениям.');
 const c=verified.context;
 if(!c||c.error||c.cad!==result.context.cad||c.land!==result.context.land)throw Error('Контур изменился. Пересчитайте варианты.');
 const d=s.decision35||{}, slots=clone(d.slots||[]), existing=slots.find(i=>i.id===d.active);
 const key=seed??Date.now().toString(36)+Math.random().toString(36).slice(2,7);
 if(!/^[a-z0-9]{1,34}$/i.test(key))throw Error('Недопустимый идентификатор варианта.');
 const active=existing?.id||'o49base'+key, candidate='o49'+key, name=text(label).slice(0,105);
 if(!name||slots.some(v=>v.name===name)||name===text(d.label||s.opt.name)||slots.some(v=>[candidate,!existing&&active].includes(v.id)))throw Error('Укажите новое название варианта.');
 if(slots.length+(existing?1:2)>8)throw Error('В сравнении допускается до 8 вариантов. Сохраните резервную копию и освободите место.');
 const orig={id:active,name:existing?.name||text(d.label||s.opt.name).slice(0,105)||'Исходный',snapshot:clean(s)};
 if(existing)slots[slots.findIndex(i=>i.id===active)]=orig;else slots.push(orig);
 const site=Object.fromEntries(['land','cad','zone','vri','address','kz','kpd','floors','height','density','floorTable','regStatus'].filter(k=>c.site[k]!=null).map(k=>[k,clone(c.site[k])]));
 site.land=c.land;site.cad=c.cad;site.excluded=c.site.excluded;site.reserve=c.site.reserve;
 for(const k of ['publicPark','commPer24','perPlace','roads','green','parkCap','parkPerFlat','minArea','maxArea'])if(c.site[k]!=null)site[k]=c.site[k];
 const draft={
  opt:{...clone(s.opt),popMode:'project',reduction:'none'},
  stage27:'A',...(s.locks71?{locks71:clone(s.locks71)}:{}),shared:{land:c.land,...(n(s.shared.publicNeed)>0?{publicNeed:r.parkingCommercial}:{})},houses:[{name:'Эскиз · '+r.floors+' эт.',method:'direct',area:r.sales,sales:r.sales,
   apartments:r.housing,population:r.population,gfa:r.gfa,footprint:r.footprint,commercial:r.commercial,floors:r.floors}],
  gip:{land:clone(s.gip?.land||{}),normative:{quick:{...clone(s.gip?.normative?.quick||{}),passportMode:'tep'},limits:{},entries:[]}},
  planning:{site,optimization49:{source:'Подбор 0.52 · предварительный вариант',cad:c.cad,region:s.opt.region,land:c.land,settings:clone(verified.settings),candidate:clone(r),created51:new Date().toISOString(),basis51:{applied:c.geo,exclusions:c.site.excluded,source:c.landSource,proof:c.geo?s.review34?.layerProof:null,mapStamp:c.geo?s.review34?.geometryStamp:null,limits:clone(c.site),sources:clone(s.review34?.sources||[])}}},
  decision35:{label:name,land:{main:{cad:c.cad,area:c.land,source:c.landSource,checked:false},parts:[],mode:'legal'},
   tepNote:'Условный расчётный сценарий подбора · '+r.floors+' эт. · '+r.housing+' квартир. Не ТЭП архитектора или ПД. Парковка — потребность. '+(s.locks71?'Фиксированные исходные параметры сохранены; не подтверждают обеспеченность. ':'')+'Группы квартирной ЭОМ условные; подтверждённые вводы, ТУ, посадка и проверки исходного проекта не перенесены.'}
 };
 if(c.geo){
   const map=clone(R().geometry(s,c.land).p);
   draft.maps30=[map];draft.review34={layers:'none',useGeometry:false,sources:[],layerProof:''};
   draft.planning.optimization49.basis51.originalMap=clone(map);
   if(map.cad48){map.coverageIncomplete=true;delete map.cad48.reviewProof;delete map.cad48.reviewedAt;delete map.cad48.protocol51}
 }
 slots.push({id:candidate,name,snapshot:S().validate(draft)});
 const next=clone(s);next.decision35={...(next.decision35||{}),active,slots};
 if(JSON.stringify(next).length>2100000)throw Error('Сравнение слишком велико для надёжного локального сохранения. Сделайте резервную копию проекта и сократите список вариантов.');
 return S().validate(next);
}
const api={MAX,loadKeys,labels,scoring,limitsFound,context,defaults,run,commit};
if(node)module.exports=api;else root.Opt49=api;
})(typeof window==='undefined'?globalThis:window);
