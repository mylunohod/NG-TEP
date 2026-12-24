(function(root){
const M=typeof module==='object'?require('./model.js'):root.Model,R=typeof module==='object'?require('./regional.js'):root.Regional;
const num=x=>{let v=M.n(x);return M.known(v)?v:null};
const sum=(...a)=>a.every(x=>x!==null&&Number.isFinite(x))?a.reduce((s,x)=>s+x,0):null;
const div=(a,b,f=1)=>a!==null&&Number.isFinite(a)&&b>0?a/b*f:null;
function mg(n){n=num(n);if(n===null||!Number.isInteger(n))return {all:null,special:null};if(n===0)return {all:0,special:0};return {all:Math.max(1,M.ceil(n*.1)),special:Math.max(1,M.ceil(n<=100?n*.05:n<=200?5+(n-100)*.03:n<=500?8+(n-200)*.02:14+(n-500)*.01))}}
const landKeys=[['building','Застройка'],['roads','Проезды, тротуары и твёрдые покрытия'],['green','Чистое озеленение'],['parking','Наземные парковки'],['kids','Детские площадки'],['sport','Спортивные площадки'],['rest','Отдых взрослых'],['utility','Хозяйственные площадки / ТКО'],['dogs','Выгул собак'],['other','Иные территории']];
function balance(v,b={}){
const defaults={building:v.footprint,green:v.green,kids:v.kids,sport:v.sport,rest:v.rest,utility:v.utility};
const items=landKeys.map(([key,label])=>{
 const manual=String(b[key]??'').trim()!=='',entered=manual?num(b[key]):null,tep=num(defaults[key]);
 const conflict=entered!==null&&tep!==null&&Math.abs(entered-tep)>1e-7;
 const value=conflict?null:manual?entered:tep;
 return {key,label,value,invalid:manual&&entered===null,conflict,entered,tep,source:conflict?'Конфликт: ввод '+entered+' м² / ТЭП '+tep+' м²':manual?'Ввод':value===null?'—':'ТЭП'};
});
const invalid=items.filter(x=>x.invalid).map(x=>x.label), conflicts=items.filter(x=>x.conflict);
const used=items.reduce((s,x)=>s+(x.value??0),0),minimumUsed=items.reduce((s,x)=>s+(x.conflict?Math.min(x.entered,x.tep):x.value??0),0),land=num(v.land),complete=items.every(x=>x.value!==null),remaining=land===null||invalid.length||conflicts.length?null:land-used;
return {items,invalid,conflicts,used,minimumUsed,land,remaining,complete,status:land===null||land===0?'pending':minimumUsed>land+1e-7?'fail':!complete?'pending':'pass'};
}
function audit(s){const o=M.options(s),a=s.audit||{}, {v,c,cs,vs}=M.aggregate(s.houses,o,s.shared||{},a), tv=R.tver(o),reg=R.profile(o),r=[],b=balance(v,a.land);
const record=(label,need,actual,mode,ref,unit,opts={})=>{
need=num(need);actual=num(actual);let delta=need===null||actual===null?null:mode==='max'?need-actual:actual-need;
if(['м/м','мест','эт.','шт.','чел.'].includes(unit)){
 if(actual!==null&&!Number.isSafeInteger(actual)){actual=null;delta=null}
 if(need!==null&&!Number.isSafeInteger(need)){need=null;delta=null}
}
if(delta!==null&&Math.abs(delta)<1e-8)delta=0;
 const numericOnly=!!opts.arithmetic;opts={...opts,conditional:!numericOnly||opts.conditional};
 const comparable=delta!==null&&!opts.conditional&&!opts.notApplicable;
const status=opts.notApplicable?'na':delta===null?'pending':opts.targetOnly?'conditional':delta<0?'fail':opts.conditional?'conditional':!comparable?'pending':'pass';
r.push({label,need,actual,mode,ref,unit,delta,status,conditional:!!opts.conditional,action:opts.action||(status==='fail'?'Скорректировать проект или подтвердить допустимое основание':status==='pass'?'Проверить пространственные и правовые условия':status==='conditional'?'Подтвердить редакцию и применимость':status==='na'?'Отдельно не нормируется выбранной формулой':'Заполнить исходные данные и подтвердить норму')});
};
let conditional=c.conditional||tv&&o.reduction==='confirmed'||o.region==='vladimir'&&o.vMode==='krt'||!tv&&o.popMode==='estimate';
const p72=c.parcelNorm72?.parking,p72a=c.parcelNorm72?.hasLocalPark,credit=(x,on)=>Number.isFinite(x)&&Number.isFinite(on)&&on<=x?on:null;
record(p72?.targetTotal?'Все жилые парковки · целевой ориентир':p72a?'Все жилые парковки · сопоставлено на ЗУ':c.kind==='long'?'Постоянные парковки':'Все жилые парковки',c.total,c.project,'min',R.formula(o),'м/м',{conditional,targetOnly:!!p72?.targetTotal});
if(p72?.targetTotal)record('Все жилые парковки · минимум без дополнительной рекомендации',p72.mandatoryTotal,c.project,'min',R.formula(o),'м/м',{conditional:true});
if(c.kind!=='long'||tv){if(c.l!==null)record(p72a?'Длительное хранение · на ЗУ':'Длительное хранение',c.l,p72a?credit(v.long,v.longIn):v.long,'min',R.formula(o),'м/м',{conditional});record(p72?.targetGuest?'Гостевые · целевой ориентир':o.region==='cherepovets'?'Гостевые (в составе)':'Гостевые',c.g,p72a?credit(v.short,v.shortIn):v.short,'min',p72a?R.formula(o):reg.doc,'м/м',{conditional,targetOnly:!!p72?.targetGuest,notApplicable:!p72a&&o.region==='cherepovets'&&o.stage==='dpt'});if(p72?.targetGuest)record('Гостевые · региональный ориентир без дополнительной рекомендации',p72.mandatoryGuest,credit(v.short,v.shortIn),'min',reg.doc,'м/м',{conditional:true});}
if(c.kind==='long'&&c.guestRec!==null)record('Гостевые — рекомендация',c.guestRec,v.short,'min',reg.doc,'м/м',{conditional:true,targetOnly:true});
if(tv){record('Длительные на ЗУ',c.insideL,v.longIn,'min','РНГП п. 44','м/м',{conditional});record('Гостевые на ЗУ',c.insideG,v.shortIn,'min','РНГП п. 44','м/м',{conditional});}
if(o.region==='saratov'&&o.stage==='pd'&&o.sarMode!=='dpt'){
 const rate={standard:.85,business:1.4,businessHigh:1.4,municipal:.7,special:.5}[o.housingClass||'standard'];
 const local=o.scope==='separate'?s.houses.every(h=>num(M.normalize(h).apartments)!==null)?s.houses.reduce((z,h)=>z+M.ceil(M.normalize(h).apartments*rate),0):null:num(v.apartments)===null?null:M.ceil(v.apartments*rate);
 record('Саратов: сравнительный местный минимум',local,v.long,'min','МНГП п.2.1.11 табл.5; не прибавлять к РНГП','м/м');
 record('Саратов: все жилые места в ЗУ (без ДПТ)',c.insideTotal,c.insideProject,'min','РНГП п.2.1.1.29.1 табл.1.1.1.8; общий минимум, без искусственной разбивки; 150 м','м/м');
 record('Саратов: расстояние до стоянки (без ДПТ)',150,a.sarParkingWalk,'max','РНГП п.2.1.1.29.1','м');
}
if(o.region==='saratov'&&(o.stage==='dpt'||o.sarMode==='dpt')){record('Саратов: доступность постоянного хранения',500,a.sarParkingWalk,'max','РНГП табл.1.1.1.9 / МНГП табл.6','м');record('Саратов: доступность временного хранения',150,a.sarGuestWalk,'max','МНГП табл.6','м');}
if(o.region==='samara')record('Длительные на ЗУ',c.insideL,v.longIn,'min','РНГП п. 69: 70% длительных','м/м',{conditional:true});
if(o.region==='samara'){
 const q=num(v.apartments),area=num(a.samaraPzzArea),rate=num(a.samaraPzzRate),divisor=num(a.samaraPzzDivisor),ref=String(a.samaraPzzZoneRef||'').trim();
 const need=ref&&rate!==null&&rate>0&&divisor===null&&q!==null?M.ceil(q*rate):ref&&divisor!==null&&divisor>0&&rate===null&&area!==null?M.ceil(area/divisor):null;
 record('ПЗЗ Самары — парковки выбранной зоны',need,c.project,'min','ПЗЗ №61, ред. 20.08.2026, ст. 13; '+(ref||'укажите зону, ВРИ и пункт; только одна база'),'м/м',{conditional:true});
 const lot=num(a.samaraEvTotal);
 record('Самара: зарядные на одной фактической стоянке',lot!==null&&Number.isInteger(lot)?M.ceil(lot*.05):null,lot!=null&&num(a.samaraEvActual)>lot?null:a.samaraEvActual,'min','РНГП табл. 21 прим. 9; каждую стоянку проверять отдельно','м/м',{conditional:true});
}
const popNeed=k=>o.scope==='separate'?cs.every(x=>num(x.pop)!==null)?cs.reduce((z,x)=>z+M.ceil(x.pop*k),0):null:num(c.pop)===null?null:M.ceil(c.pop*k);
if(o.region==='yaroslavl'){
 const refM='МНГП №169 ред. №566 от 28.09.2021, п. 4.8.1 табл. 17';
 record('Ярославль: местный минимум 200/1000 жителей',popNeed(.2),c.project,'min',refM+' пп. 1–2','м/м');
 record('Ярославль: места в ЗУ (25% местного минимума)',c.insideTotal,c.insideProject,'min',refM+' п. 1','м/м');
 record('Ярославль: до мест хранения вне ЗУ',800,a.yaroParkingDistance,'max',refM+' п. 2','м');
 record('Ярославль: вместимость одной стоянки жилой территории',300,a.yaroParkingLotTotal,'max',refM+' прим. 2','м/м');
 const lot=num(a.yaroParkingLotTotal);
 record('Ярославль: МГН на одной стоянке хранения',lot!==null&&lot>0&&Number.isInteger(lot)?Math.max(1,M.ceil(lot*.1)):null,a.yaroParkingMg,'min',refM+' прим. 3','м/м');
 record('Ярославль: МГН до входа жилого дома',50,a.mgResidentialDistance,'max',refM+' прим. 3','м');
 const refE='МНГП №169 ред. 28.09.2021, п. 3.2 табл. 9';
 record('Ярославль: доступность ДОО (средне- и многоэтажная застройка)',300,a.dooWalk,'max',refE+' п. 1.1.1','м');
 record('Ярославль: доступность начального и основного образования',500,a.schoolWalk,'max',refE+' п. 2.1','м');
 record('Ярославль: ДОО адаптированная программа',popNeed(.012),a.yaroDooAdapted,'min',refE+' п. 1.2','мест');
 record('Ярославль: школы начального и основного образования',popNeed(.098),a.yaroSchoolBasic,'min',refE+' п. 2.1','мест');
 record('Ярославль: школы среднего общего образования',popNeed(.073),a.yaroSchoolSenior,'min',refE+' п. 2.2; отдельно, не суммировать автоматически','мест');
 record('Ярославль: ТКО по площади квартир',o.contour==='lot'&&num(v.area)!==null?v.area*.012:null,a.tkoActual,'min','МНГП №169, п. 4.9.1 табл. 20 п. 1.4; снижение только при подтверждённых условиях','м²');
 const code=String(a.yaroZh1Vri??'').trim(),known=['2.5','2.6'].includes(code),ref='ПЗЗ №201 ред. 13.11.2026, ст. 36, зона Ж.1, ВРИ '+code+'; применимость и исключения проверить',same=o.scope==='shared';
 if(known){
 record('Ярославль Ж.1: минимальная площадь участка',.2,same&&num(v.land)!==null?v.land/10000:null,'min',ref,'га',{conditional:true});
 record('Ярославль Ж.1: максимальная площадь участка',1.5,same&&num(v.land)!==null?v.land/10000:null,'max',ref,'га',{conditional:true});
 record('Ярославль Ж.1: максимум застройки',code==='2.5'?50:40,same&&c.kz!==null?c.kz*100:null,'max',ref,'%',{conditional:true});
 record('Ярославль Ж.1: минимум надземных этажей',code==='2.5'?5:9,a.yaroAboveFloors,'min',ref,'эт.',{conditional:true});
 record('Ярославль Ж.1: максимум надземных этажей',code==='2.5'?8:18,a.yaroAboveFloors,'max',ref,'эт.',{conditional:true});
 record('Ярославль Ж.1: отступ от границы',1,a.yaroSetback,'min',ref,'м',{conditional:true});
 }
}
if(['standard','business'].includes(a.sp42FallbackClass))record('СП 42 — резервный сценарий при отсутствии показателей НГП и ПЗЗ',num(v.apartments)===null?null:M.ceil(v.apartments*(a.sp42FallbackClass==='business'?2:1.2)),c.project,'min','СП 42.13330.2026 п. 8.112, табл. 8.16; стандарт 1,2 / бизнес 2,0; НЕ заменяет известную местную норму','м/м',{conditional:true});
if(o.region==='yaroslavl'||(!tv&&c.g===null&&c.guestRec===null))record('Гостевые — сценарий СП 42 (отдельно, не суммировать автоматически)',c.pop===null?null:M.ceil(c.pop*.03),v.short,'min','СП 42.13330.2026 п. 8.117: 30/1000 или по НГП, РНГП, МНГП; подтвердить применимость','м/м',{conditional:true});
if(o.region==='cherepovets'&&o.stage==='pd')record('Все места на ЗУ',c.insideTotal,c.insideProject,'min','МНГП табл. 1.5.2.4','м/м');
if(tv&&c.ev!==null)record('Электро / зарядные',c.ev,v.ev,'min','РНГП п. 44 · 1% от большего из ориентира и проекта длительного хранения, минимум 2. Применимость и техническую возможность подтвердить','м/м',{conditional:!tv||o.ev==='yes'});
// Separate confirmed source formula from uncertain territorial applicability.
if(o.region==='nn'){
 const all=num(a.nnAllParking),lay=num(a.nnOpenParking),und=num(a.nnUndergroundParking),p=num(v.long);
 record('Нижний Новгород: электромобили / гибриды от ВСЕХ мест',c.ev,v.electric,'min','МНГП и РНГП п.2.11.2 — 5% всех мест, не только зарядных','м/м');
 const share=Number.isInteger(und)&&p!==null&&p>0&&und<=p&&(lay===null||Number.isInteger(lay)&&lay+und<=p)?und/p:null;
 const need=o.scope==='shared'&&c.total!==null&&share!==null?(share>.75?0:M.ceil(c.total*.05)):null;
 record('Нижний Новгород: открытые постоянные места в ЗУ',need,lay,'min','МНГП п.2.11.3 — 5%; исключение при >75% подземных; один жилой ЗУ, применимость подтвердить','м/м');
 record('Нижний Новгород: спецместа МГН из открытых постоянных',lay!==null&&lay>0&&Number.isInteger(lay)?Math.max(1,M.ceil(lay*.1)):null,a.nnOpenMg,'min','МНГП п.2.11.3; 10%, не менее одного; проверять по каждому ЗУ','м/м');
}
if(o.region==='vladimir'){
 const krt=o.vMode==='krt';
 record('Владимир: РНГП постоянное хранение (территориальный контур)',popNeed(krt?.315:.35),v.long,'min','РНГП п.2.2.2 табл.2.2.2; применимость территории, не складывать','м/м');
 record('Владимир: РНГП временное хранение (территориальный контур)',popNeed(krt?.03:.05),v.short,'min','РНГП п.2.2.2 табл.2.2.2; не подменять гостевую рекомендацию','м/м');
 const need=c.ev;
 record('Владимир: зарядные от ВСЕХ мест стоянок',need,v.ev,'min','МНГП п. 2.8.6, ред. №47 от 24.06.2026; ⌈0,05 × все места⌉','м/м',{conditional:true});
}
if(o.region==='tver'||o.region==='samara'){
 const isT=o.region==='tver',ref=isT?'МНГП Твери №101, п. 1.2.1':'МНГП Самары №382, раздел 2, строки 1–2';
 const eff=(x,y)=>!Number.isSafeInteger(num(x))||!Number.isSafeInteger(num(y))?null:num(x)+num(y);
 record('МНГП: ДОО (сравнительный местный минимум)',popNeed(isT?.052:.055),eff(v.doo,a.dooReserve),'min',ref,'мест');
 record('МНГП: школы (сравнительный местный минимум)',popNeed(isT?.093:.11),eff(v.school,a.schoolReserve),'min',ref,'мест');
 record('МНГП: доступность ДОО (обычная городская многоэтажная застройка)',300,a.dooWalk,'max',ref,'м');
 if(isT)record('МНГП: доступность школ I–II ступени',400,a.schoolWalk,'max',ref,'м');
 else record('МНГП: доступность школ',500,a.schoolWalk,'max',ref,'м');
 if(isT)record('МНГП: доступность школ III ступени',500,a.tverSchoolSeniorWalk,'max',ref,'м');
}
if(o.region==='tver'){
 const area=num(a.tverPzzApartmentArea);
 record('ПЗЗ Твери — парковки в границах ЗУ',area===null?null:M.ceil(area/120),sum(v.longIn,v.shortIn),'min','ПЗЗ №71, текст с №227-пп, карта с №604-пп (сверить ЗУ), ст. 20 п. 6.1 табл. 2, пп. 2.13, 6.7; ⌈S/120⌉; применимость ДПТ проверить','м/м',{conditional:true});
 record('ПЗЗ Твери — озеленение',area===null?null:area*.18,a.tverPzzGreen,'min','ПЗЗ №71, текст с №227-пп, карта с №604-пп (сверить ЗУ), ст. 20 пп. 5.3–5.4 табл. 1; S×0,18; ввод по составу ПЗЗ','м²',{conditional:true});
}
record(p72a?'Парковки общественных помещений · на ЗУ':'Парковки общественных помещений',v.publicNeed,p72a?credit(v.publicActual,v.publicIn):v.publicActual,'min',a.publicRef||'Потребность из отдельного расчёта по функциональному назначению','м/м',{conditional:!a.publicRef});
if(tv)record('Общественные места в ЗУ',c.publicInNeed,v.publicIn,'min','РНГП п. 47','м/м',{conditional:!a.publicRef});
if(tv){
 const list=o.scope==='separate'?vs:[v];
 for(const [key,label,dist] of [['long','Длительные',500],['short','Гостевые',200],['public','Общественные',200]]){
 const ext=list.some(x=>num(x[key+'In'])!==null&&x[key==='public'?'publicActual':key]>x[key+'In']);
 const walk=a[key+'Walk'];
 if(ext||num(walk)!==null)record(label+' вне ЗУ · наибольший путь',dist,walk,'max','РНГП п. '+(key==='public'?47:44)+' · по пешеходному пути. '+(String(a.outsidePpt||'').trim()?'ППТ · '+a.outsidePpt:'Нет реквизитов ППТ'),'м');
 }
 if(num(a.openGuest)!==null||num(v.short)>0)record('Гостевые на открытых площадках',v.short,num(v.short)!=null&&num(a.openGuest)>v.short?null:a.openGuest,'min','РНГП пп. 43–44 · все проектные гостевые, в том числе за границами ЗУ','м/м');
}
const mgResult=mg(a.mgTotal);
for(const [i,p] of (a.decks||[]).entries()){
 const title='Стоянка '+(i+2)+(p.name?' · '+p.name:'')+' · ', m=mg(p.total),ref='СП 59.13330.2020 п. 5.2.1 · общедоступная стоянка, '+(num(p.total)??'—')+' м/м';
 record(title+'МГН',m.all,num(p.total)!=null&&num(p.actual)>num(p.total)?null:p.actual,'min',ref,'м/м');
 record(title+'из них специализированные',m.special,num(p.actual)!=null&&num(p.special)>num(p.actual)?null:p.special,'min',ref,'м/м');
 if(o.region==='samara')record(title+'зарядные',m.all===null?null:M.ceil(num(p.total)*.05),num(p.total)!=null&&num(p.charging)>num(p.total)?null:p.charging,'min','РНГП табл. 21 прим. 9 · 5% мест данной стоянки','м/м');
}

record('Места для инвалидов (общее пользование)',mgResult.all,num(a.mgTotal)!=null&&num(a.mgActual)>num(a.mgTotal)?null:a.mgActual,'min','СП 59.13330.2020 п. 5.2.1, ред. изм. 1–4; по каждой общедоступной стоянке','м/м');
record('В том числе специализированные',mgResult.special,num(a.mgActual)!=null&&num(a.mgSpecial)>num(a.mgActual)?null:a.mgSpecial,'min','СП 59.13330.2020 п. 5.2.1; размеры п. 5.2.4','м/м',{conditional:num(a.mgSpecial)!==null&&num(a.mgActual)!==null&&num(a.mgSpecial)>num(a.mgActual)});
record('МГН до доступного входа жилого здания (обычный режим)',100,a.mgResidentialDistance,'max','СП 59.13330.2020 п. 5.2.2; исключения 150/200 м только с подтверждением','м',{conditional:true});
record('МГН до входа общественного здания (обычный режим)',50,a.mgPublicDistance,'max','СП 59.13330.2020 п. 5.2.2; исключения только с подтверждением','м',{conditional:true});
record('МГН специализированное место: ширина',3.6,a.mgWidth,'min','СП 59.13330.2020 п. 5.2.4; для специальных исключений отдельная проверка','м',{conditional:true});
record('МГН специализированное место: длина',6,a.mgLength,'min','СП 59.13330.2020 п. 5.2.4; вдоль проезжей части 6,8 м; проверка отдельно','м',{conditional:true});
const effective=(own,external)=>!Number.isSafeInteger(num(own))||!Number.isSafeInteger(num(external))?null:num(own)+num(external);
for(const [key,label] of [['doo','ДОО'],['school','Школы']])record(label+' (проект + подтверждённый внешний резерв)',c[key],effective(v[key],a[key+'Reserve']),'min',tv?'РНГП п. 53, табл. 43':o.region==='yaroslavl'?'МНГП табл. 9 п. 1.1: основная программа':o.region==='samara'?'РНГП табл. 12':reg.doc,'мест',{conditional:!tv&&o.popMode==='estimate'});
const P=typeof module==='object'?require('./planning-engine.js'):root.PlanningEngine;
const D=typeof module==='object'?require('./land-doc-engine.js'):root.LandDocs;
const RV=typeof module==='object'?require('./review34-engine.js'):root.Review34;
const scopeCtx=P.parcelContext(s),scopeIds=[...new Set([scopeCtx.g.cad,scopeCtx.site.cad,s.decision35?.land?.main?.cad].filter(Boolean).flatMap(D.cadastralList))];
const canSite=o.scope==='shared'&&!scopeCtx.message&&scopeIds.length<=1&&!(s.decision35?.land?.mode==='project'&&(s.decision35.land.parts||[]).length)&&!RV.stop51(s);
const kpdNorm=tv?(o.contour==='micro'?1.6:o.contour==='quarter'?2.5:null):null;
record('КПЗ (региональный контур)',canSite?kpdNorm:null,c.kpd,'max',tv?'РНГП п. 100 · квартал или микрорайон':'Для выбранного региона автоматический предел КПЗ не задан','',{notApplicable:kpdNorm===null,conditional:!canSite});
const pzzRef=a.pzzRef||'ГрК РФ ст. 38, 57.3; конкретный ГПЗУ/ПЗЗ не указан';
for(const [key,label,val,unit] of [['kpdMax','КПЗ по ГПЗУ / ПЗЗ',c.kpd,''],['kzMax','Макс. процент застройки',c.kz===null?null:c.kz*100,'%'],['densityMax','Плотность населения · расчётная',c.density,'чел./га'],['heightMax','Высота максимальная',num(a.height),'м'],['floorsMax','Макс. этажность',num(a.floors),'эт.'] ])record(label,canSite?a[key]:null,val,'max',pzzRef,unit,{conditional:!a.pzzRef||!canSite});
if(canSite&&num(a.densityMax)!=null&&v.population!=null&&v.land>0)record('Плотность населения · по ТЭП (контрольная база)',a.densityMax,v.population*10000/v.land,'max',pzzRef,'чел./га',{conditional:true});
for(const [key,label] of [['green','Озеленение'],['kids','Детские площадки'],['sport','Спортплощадки'],['rest','Отдых взрослых'],['utility','Хозяйственные площадки']]){
let custom=num(a[key+'Min']), auto=c[key==='green'?'vegetation':key],highGreen=key==='green'&&tv&&c.vegetationHighRise&&auto!=null; 
if(!tv&&!['cherepovets','samara','yaroslavl'].includes(o.region))auto=null;
record(highGreen?'Озеленение · условный ориентир (>17 эт.)':label,auto??custom,v[key],'min',highGreen?'РНГП №455-пп, ред. 29.10.2026, п.94 (9–17 эт.), п.106 (6 м²/чел для поименованных видов, >17 эт. не названо); применимость и зачёты проверить':auto==null?(custom!==null?(a.landRef||'Введённый минимум без ссылки'):'Укажите минимум и документ для выбранной территории и контура'):tv?'РНГП ред. 29.10.2026 пп. 102,106,207; зачёты и условия проверить':o.region==='samara'?'РНГП табл. 24, п. 3; минимум на одну площадку, число площадок проверить':o.region==='yaroslavl'?'МНГП №169, п. 4.9.1 табл. 20 п. 1; площадь квартир, двор; исключения только с подтверждением':'МНГП Череповца табл. 1.5.5.2','м²',{conditional:custom!==null?!a.landRef:tv||o.popMode==='estimate',targetOnly:!!highGreen});
if(auto!=null&&custom!==null)record(label+' — дополнительное требование',custom,v[key],'min',a.landRef||'Введённый минимум без ссылки','м²');
}
for(const [key,label,unit] of [['dogs','Площадка выгула собак','м²'],['bike','Велопарковки','мест'],['tko','Контейнерная площадка ТКО','м²']])record(label,a[key+'Min'],a[key+'Actual'],'min',a[key+'Ref']||'Требуется применимая местная норма',unit,{conditional:!a[key+'Ref']});
record('Остановка общественного транспорта (маршрут доступа)',a.stopMax,a.stopActual,'max',a.stopRef||'Требуется применимое нормативное расстояние','м',{conditional:!a.stopRef});
record(b.conflicts.length?'Баланс территории — конфликт источников'+(b.status==='fail'?' (нижняя граница суммы)':''):'Баланс территории (сумма непересекающихся зон)',b.land>0?b.land:null,b.status==='fail'?b.minimumUsed:b.complete?b.used:null,'max','Сумма непересекающихся площадей ≤ S территории; наложения проверяются отдельно; не нормативное заключение'+(b.conflicts.length?'; '+b.conflicts.map(x=>x.label+': '+x.source).join('; '):''),'м²',{arithmetic:true,action:b.conflicts.length?'Согласовать ТЭП и ручной баланс; не подменять одно другим':undefined});
for(const g of a.geometry||[])record(g.label,g.need,g.actual,g.mode,g.ref||'Требуется пункт нормы',g.unit||'м',{conditional:!g.ref});
if(o.scope==='separate'){

 cs.forEach((unit,i)=>{for(const t of M.parkingChecks(vs[i],unit,o))if(t.diff<0)record(vs[i].name+' (ЗУ '+(i+1)+') · '+t.label,t.need,t.actual,'min',t.ref,'м/м')})
}
return {rows:r,v,c,b,counts:r.reduce((z,x)=>(z[x.status]=(z[x.status]||0)+1,z),{})};
}
function economics(v,c,a={}){const x=k=>num(a[k]),sales=sum(num(v.sales),num(v.commercial)),project=sum(num(v.long),num(v.short)),parks=sum(x('surface'),x('underground')),price=x('parkingCost');
const revenue=sum(v.sales===null||x('priceHousing')===null?null:v.sales*x('priceHousing'),v.commercial===0?0:v.commercial==null||x('priceCommercial')===null?null:v.commercial*x('priceCommercial'));
const direct=x('constructionCost'),other=x('otherCost'),cost=sum(direct,other);
return {sales,salesHa:div(sales,v.land,10000),commercialHa:div(v.commercial,v.land,10000),housingHa:div(v.sales,v.land,10000),eff:div(sales,x('gross'),100),mop:div(x('mopArea'),x('gross'),100),avg:div(v.area,v.apartments),qHa:div(v.apartments,v.land,10000),p100:div(project,v.apartments,100),landPerson:div(v.land,c.pop),undergroundShare:div(x('underground'),parks,100),parkingArea:div(x('undergroundArea'),x('underground')),addCost:c.diff==null||price===null?null:(c.housingGap??Math.max(0,-c.diff))*price,revenue,cost,marginPct:revenue>0&&cost!==null?100*(revenue-cost)/revenue:null,margin:revenue===null||cost===null?null:revenue-cost};
}
function reverse(s,a={}){
const o=M.options(s),land=num(a.land),avg=num(a.avg),eff=num(a.eff),floors=num(a.floors),kpd=num(a.kpd),kz=num(a.kz),density=num(a.density),parking=num(a.parking),guest=num(a.guest),permanent=num(a.permanent),people=num(a.people),inside=num(a.inside),publicNeed=num(a.publicNeed)??0,areaReserve=num(a.areaReserve),perPlace=num(a.perPlace);
if(['land','avg','eff','floors','kpd','kz','density','parking','guest','permanent','people','inside','publicNeed','areaReserve','perPlace','groundPlaces'].some(key=>String(a[key]??'').trim()!==''&&num(a[key])===null)||[parking,guest,permanent,inside,publicNeed,floors,num(a.groundPlaces)].some(x=>x!==null&&!Number.isSafeInteger(x))||kz>100||floors===0||people===0)return {error:'Проверьте исходные данные, проценты, целочисленность этажей и мест.'};
if(!(land>0&&avg>0&&eff>0&&eff<=100))return {error:'Введите площадь территории, среднюю площадь квартиры и долю площади квартир в надземной площади (0–100%).'};
const tv=R.tver(o),oo={...o,popMode:'project'},constraints=[];
const limit=(name,max)=>{if(max!==null&&Number.isFinite(max))constraints.push({name,max:Math.max(0,Math.floor(max+1e-9))});};
if(kpd!==null)limit('КПЗ',land*kpd*eff/100/avg);
if(kz!==null&&floors>0)limit('Процент застройки × этажность',land*kz/100*floors*eff/100/avg);
if(areaReserve!==null&&floors>0)limit('Площадь после резерва территории',Math.max(0,land-areaReserve-(perPlace===null?0:(num(a.groundPlaces)??0)*perPlace))*floors*eff/100/avg);
let requiresPop=!tv&&(o.region==='vladimir'&&(o.stage==='dpt'||o.vMode==='krt')||o.region==='saratov'&&o.sarBase==='people'&&(o.stage!=='pd'||o.sarMode==='dpt'));
function calc(n){
 const c=M.calc({area:n*avg,apartments:n,population:people===null?null:M.ceil(n*people),land},oo);
 if(tv)c.insideTotal=sum(c.insideL,c.insideG);
 if(o.region==='saratov'&&c.insideL!=null)c.insideTotal=c.insideL;
 return c
}
function fits(n,key,cap){if(n===0)return true;let c=calc(n);return c[key]!==null&&c[key]!==undefined&&c[key]<=cap}
function bound(name,key,cap){if(cap===null||requiresPop&&people===null)return;const sample=calc(1);if(sample[key]===null||sample[key]===undefined)return;let lo=0,hi=1;while(hi<2**52&&fits(hi,key,cap)){lo=hi;hi*=2}while(lo+1<hi){let mid=Math.floor((lo+hi)/2);if(fits(mid,key,cap))lo=mid;else hi=mid;}limit(name,lo);}
bound('Общее количество парковок (после коммерции)','total',parking===null?null:Math.max(0,parking-publicNeed));
bound('Длительные / постоянные','l',permanent);
bound('Гостевые','g',guest);
bound(o.region==='saratov'?'Постоянные в ЗУ':'Места в ЗУ (все виды)','insideTotal',inside);if(o.region==='samara')bound('Вместимость ЗУ: минимум длительных','insideL',inside);
if(density!==null)bound('Расчётное население / плотность','pop',density*land/10000);
if(!constraints.length)return {error:'Не задано ни одного применимого ограничения (парковки, КПЗ, застройка, плотность).'};
const q=Math.min(...constraints.map(z=>z.max)),c=q?calc(q):{total:0,pop:0,l:0,g:0};let unknown=[];
if(areaReserve!==null&&floors>0&&((num(a.groundPlaces)===null)||(num(a.groundPlaces)>0&&!(perPlace>0))))unknown.push('неполный резерв наземной парковки');
if(areaReserve!==null&&areaReserve+(num(a.groundPlaces)??0)*(perPlace??0)>land)unknown.push('фиксированные площади превышают участок');
if(parking!==null&&num(a.publicNeed)===null)unknown.push('не задан резерв для коммерции, показана верхняя оценка');if(parking===null)unknown.push('общая парковка');if(kpd===null)unknown.push('КПЗ');if(kz===null||floors===null)unknown.push('застройка и этажность');if(density===null)unknown.push('плотность');
for(const [key,name,cap] of [['pop','плотность',density],['insideTotal','места в ЗУ',inside],['g','гостевые',guest],['l','длительные',permanent],['total','общая вместимость',parking]]){
 if(cap!==null&&!(key==='insideTotal'&&o.region==='samara')&&(calc(1)[key]==null||requiresPop&&people===null))unknown.push(name+' — лимит не применён, проверьте базу и режим')
}
if(kz!==null&&floors===null)unknown.push('КЗ без этажности не ограничивает расчёт');
if(inside!==null&&parking!==null&&inside>parking-publicNeed)unknown.push('вместимость внутри ЗУ превышает доступные жилые места');
if(parking!==null&&parking<publicNeed)unknown.push('не хватает мест даже для коммерции');if((requiresPop||o.region==='yaroslavl')&&people===null)unknown.push('население на квартиру (только региональный минимум для Ярославля)');if(['yaroslavl','samara'].includes(o.region))unknown.push('местные нормы, ПЗЗ и официальную публикацию подтвердить');if(tv&&o.reduction==='confirmed')unknown.push('допустимость снижения 20%');if(c.kind==='long')unknown.push('гостевые отдельно');if(tv&&inside!==null)unknown.push('отдельная проверка длительных и гостевых внутри ЗУ');if(areaReserve===null)unknown.push('резерв территории');if(areaReserve!==null&&(num(a.groundPlaces)===null||perPlace===null))unknown.push('площадь наземных мест в резерве не подтверждена');
return {q,area:q*avg,gfa:q*avg/eff*100,c,constraints,unknown,binding:constraints.filter(z=>z.max===q).map(z=>z.name)};
}
const api={num,sum,div,mg,balance,audit,economics,reverse,landKeys};if(typeof module==='object')module.exports=api;else root.AuditEngine=api;
})(typeof window==='undefined'?globalThis:window);
