(function(root){
const M=typeof module==='object'?require('./model.js'):root.Model,A=typeof module==='object'?require('./audit-engine.js'):root.AuditEngine,R=typeof module==='object'?require('./regional.js'):root.Regional;
const n=x=>{const a=M.n(x);return M.known(a)?a:null};
const integer=x=>Number.isInteger(n(x))?n(x):null;
const text=x=>typeof x==='string'&&x.trim().length>0;
const sum=(...xs)=>xs.every(x=>x!==null&&Number.isFinite(x))?xs.reduce((a,b)=>a+b,0):null;
const mult=(...xs)=>xs.every(x=>x!==null&&Number.isFinite(x))?xs.reduce((a,b)=>a*b,1):null;
const delta=(max,need)=>max===null||need===null?null:max-need;
const links={electrical:'https://protect.gost.ru/sp/details/27f20b47-7456-496e-9e1d-8011ddb4a956',electricalText:'https://meganorm.ru/mega_doc/norm_update_01032026/pravila/0/sp_256_1325800_2016_svod_pravil_elektroustanovki_zhilykh_i.html',water:'https://protect.gost.ru/sp/details/8cd57a35-8503-4bb8-802a-324b64f3e0e7',waterText:'https://base.garant.ru/400383625/b89690251be5277812a78962f6302560/',sewer:'https://protect.gost.ru/sp/details/cf3b6ea5-c63b-4aa4-9dd3-4295fcaef945',hvac:'https://protect.gost.ru/sp/details/b00f766e-b861-4cc7-a448-c65906490262',heat:'https://protect.gost.ru/sp/details/3beab279-af2e-4b6f-8fe7-c5886245fbfa',land:'https://www.consultant.ru/document/cons_doc_LAW_51040/fb76ce1fdb5356574b298a9dcdafcfc6c937b/'};
// SP 256 clause 7.1.2, table 7.1, ordinary typical apartments ONLY, max table boundary 1000.
const qPoints=[5,6,9,12,15,18,24,40,60,100,200,400,600,1000];
const qRates={gas:[4.5,2.8,2.3,2,1.8,1.65,1.4,1.2,1.05,.85,.77,.71,.69,.67],lpg:[6,3.4,2.9,2.5,2.2,2,1.8,1.4,1.3,1.08,1,.92,.84,.76],electric:[10,5.1,3.8,3.2,2.8,2.6,2.2,1.95,1.7,1.5,1.36,1.27,1.23,1.19]};
function interpolate(x,points,rates){if(x===null||x<0||x>points[points.length-1])return null;if(x<=points[0])return rates[0];for(let i=1;i<points.length;i++){if(x<=points[i])return rates[i-1]+(rates[i]-rates[i-1])*(x-points[i-1])/(points[i]-points[i-1])}return null;}
function apartment(e={}){const q=integer(e.apartments),area=n(e.avgArea),extra=n(e.apartmentPower),rates=qRates[e.stove],flags=[];
if(!q||q>1000)flags.push('Число квартир одного присоединения: 1–1000; свыше — отдельно рассчитать присоединения, не экстраполировать.');
if(!rates)flags.push('Выберите один тип плит.');
if(e.typical!=='yes'||area===null||area<35||area>90)flags.push('Таблица применима только к типовым квартирам предусмотренного диапазона 35–90 м² (средняя 70 м²); подтвердите состав и условия.');
if(extra===null)flags.push('Нужна отдельно рассчитанная квартирная силовая нагрузка, 0 только при её отсутствии.');
const rate=flags.filter(x=>!x.startsWith('Нужна')).length?null:interpolate(q,qPoints,rates);
return {rate,base:rate===null?null:q*rate,extra,kw:rate===null||extra===null?null:q*rate+.9*extra,flags,formula:'Pкв = n × Pуд + 0,9 × Pр.с; СП 256 п. 7.1.2, табл. 7.1; редакция 25.12.2025'};}
const evDemand=[[1,.9,.8,.68,.6,.55],[1,.88,.73,.64,.55,.47],[1,.78,.64,.52,.43,.36],[.9,.64,.49,.37,.28,.2]],evLoad=[.95,.91,.85,.74];
function ev(e={}){const q=integer(e.evCount),p=n(e.evPower),type=integer(e.evType);if(q===0)return {kw:0,demand:null,loading:null};if(!q||!(p>0)||!(type>=1&&type<=4)||e.evMode!=='housing')return {kw:null,demand:null,loading:null};const i=q<=3?0:q<=8?1:q<=15?2:q<=25?3:q<=40?4:5,demand=evDemand[type-1][i],loading=evLoad[type-1];return {kw:q*p*demand*loading,demand,loading,formula:'n × Pном × Kс × Kз; СП 256 п. 7.4.4, табл. 7.15, 7.17. Только группа одинаковых станций МКД, один коннектор; несовпадение максимумов и схема проверяются отдельно.'};}
function lifts(e={}){const q=integer(e.lifts),p=n(e.liftPower),fl=integer(e.floors);if(q===0)return {kw:0,k:null};if(!q||!(p>0)||!fl)return {kw:null,k:null};const rates=fl<12?[.8,.7,.65,.5,.4,.35]:[.9,.8,.75,.6,.5,.4];let k=q===1?1:q<=3?rates[0]:q<=5?rates[1]:interpolate(Math.min(q,25),[6,10,20,25],rates.slice(2));return {kw:q*p*k,k,formula:'ΣPном × Kс, СП 256 п. 7.1.7, табл. 7.4; одинаковая мощность, одна этажность; 1 лифт — без снижения.'};}
const waterProfiles={none:{label:'Без ванн',total:70,hot:null},solid:{label:'Ванна, водонагреватель на твёрдом топливе',total:110,hot:null},gas:{label:'Ванна, газовый водонагреватель',total:120,hot:null},shower:{label:'ЦГВС, душ',total:130,hot:50},short:{label:'ЦГВС, сидячая ванна',total:160,hot:65},long:{label:'ЦГВС, ванна от 1500 мм с душем',total:180,hot:70}};
function water(e={}){const pop=integer(e.people),profile=waterProfiles[e.waterProfile],comm=n(e.waterCommercial),other=n(e.waterOther),sewer=n(e.sewerFactor),sewerAdd=n(e.sewerOther),q=pop===null||!profile?null:pop*profile.total/1000,hot=pop===null||profile?.hot==null?null:pop*profile.hot/1000;
const total=sum(q,comm,other),sew=sewer===null||sewer>1?null:sum(mult(total,sewer),sewerAdd);
return {q,hot,cold:q===null||hot===null?null:q-hot,total,sew,profile:profile?.label??null,rate:profile?.total??null,formula:'СП 30.13330.2020, табл. А.2 — среднесуточное бытовое водопотребление, м³/сут. Не максимальный секундный расход. Сток — по введённому коэффициенту и дополнительным стокам; нужен самостоятельный расчёт.'};}
function thermal(e={}){const area=n(e.heatArea),rate=n(e.heatRate),air=n(e.airflow),dt=n(e.deltaT),recovery=n(e.recovery),hw=n(e.hotPower),other=n(e.heatOther),heat=area===null||rate===null||!text(e.heatRef)?null:area*rate/1000;
const vent=air===null||dt===null||recovery===null||recovery>100?null:1.2*1.005*air*dt*(1-recovery/100)/3600;
return {heat,vent,hw,total:sum(heat,vent,hw,other),formula:'Отопление q × S (удельный показатель только по подтверждённому расчёту); вентиляция ρ × cp × L × Δt × (1−η)/3600, условно ρ=1,2 кг/м³, cp=1,005 кДж/(кг·К); независимая проверка по СП 60 и СП 124. Не подбор теплового пункта.'};}
function engineering(e={}){const a=apartment(e),l=lifts(e),z=ev(e),w=water(e),t=thermal(e);
const other=n(e.electricOther),commercial=n(e.electricCommercial),est=sum(a.kw,l.kw,z.kw,other,commercial),cos=n(e.cos),sf=n(e.reserve),rating=n(e.transformer),count=integer(e.transformerCount),capacity=est!==null&&cos>0&&cos<=1&&sf>=1?est/cos*sf:null;
const tuE=n(e.tuElectric),tuW=n(e.tuWater),tuS=n(e.tuSewer),tuH=n(e.tuHeat),n1=rating>0&&count>0?rating*(count-1):null;
return {a,l,z,w,t,est,capacity,transformers:capacity!==null&&rating>0?Math.ceil(capacity/rating):null,n1,n1Delta:delta(n1,capacity),tu:[['Электричество','кВт',est,tuE],['Вода','м³/сут',w.total,tuW],['Сток','м³/сут',w.sew,tuS],['Теплоснабжение','кВт',t.total,tuH]].map(([label,unit,need,limit])=>({label,unit,need,limit,remaining:delta(limit,need)}))};}
const docs=[['egrn','Выписка ЕГРН, участок и права'],['gpzu','ГПЗУ: номер / дата'],['pzz','ПЗЗ: зона / редакция / пункт'],['dpt','ДПТ / ППТ / ПМТ или основание неприменимости'],['zones','ЗОУИТ и ограничения: выписка / карта'],['tu','ТУ: комплект ресурсоснабжающих организаций']];
function land(s={},x={}){const a=A.audit(s),v=a.v,c=a.c,issues=[],rows=[];
const doc=typeof module==='object'?require('./land-doc-engine.js'):root.LandDocs;
const P=typeof module==='object'?require('./planning-engine.js'):root.PlanningEngine;
const raw=x,ctx=P.parcelContext({...s,gip:{...s.gip,land:raw}});x=ctx.g;
const ids=[...new Set([raw.cad,ctx.site.cad,s.decision35?.land?.main?.cad].filter(text).flatMap(k=>doc.cadastralList(k)))];
const scopeIssue=ctx.message||(ids.length>1?'Кадастровые номера в расчётных разделах расходятся.':s.decision35?.land?.mode==='project'&&(s.decision35.land.parts||[]).length?'Проектный контур включает дополнительные части.':s.opt.scope==='separate'?'Отдельные участки: пределы должны проверяться по каждому ЗУ.':'');
const rawSite=String(x.land??'').trim()?n(x.land):n(v.land),site=ctx.expired.includes('land')?null:rawSite,ex=scopeIssue?null:n(x.excluded),confirmed=!scopeIssue&&x.union==='yes'&&text(x.zones),usable=site===null||ex===null||ex>site||!confirmed?null:site-ex;
const mismatch=site!=null&&v.land!=null&&Math.abs(site-v.land)>.01,block=scopeIssue||mismatch;
if(scopeIssue)issues.push({priority:'P0',title:scopeIssue,action:'Восстановить привязку исходных данных к действующему расчётному контуру; не считать числовой резерв',ref:'ГПЗУ / ЕГРН'});

for(let [key,label] of docs)if(!text(x[key]))issues.push({priority:'P0',title:'Не представлен документ: '+label,action:'Внести реквизиты и подтвердить актуальность',ref:'ГрК РФ ст. 38, 57.3'});
if(!['allowed','conditional','prohibited'].includes(x.vri))issues.push({priority:'P0',title:'ВРИ МКД не подтверждён',action:'Сопоставить ВРИ и регламент зоны',ref:x.pzz||'ГПЗУ / ПЗЗ'});
if(['conditional','prohibited'].includes(x.vri))issues.push({priority:'P0',title:x.vri==='prohibited'?'МКД не допускается по введённым данным':'Условно разрешённый вид использования',action:'Уточнить допустимость и требуемое решение; не переходить к утверждению концепции',ref:x.pzz||'ПЗЗ'});
if(site===null||site<=0)issues.push({priority:'P0',title:'Нет положительной площади ЗУ',action:'Уточнить ЕГРН / контур'});
if(ex!==null&&site!==null&&ex>site)issues.push({priority:'P0',title:'Исключаемые зоны превышают площадь участка',action:'Пересчитать объединение геометрии зон'});
if(usable!==null&&usable<=0)issues.push({priority:'P0',title:'Нет остаточной территории для освоения',action:'Проверить геометрию ограничений и допустимость размещения МКД; не утверждать концепцию',ref:x.zones||'ЕГРН / ГПЗУ'});
if(usable===null)issues.push({priority:'P0',title:'Площадь допустимого пятна не определена',action:'Определить площадь объединения исключаемых зон по пространственным данным, без двойного учёта'});
if(n(x.land)!==null&&n(v.land)!==null&&Math.abs(n(x.land)-n(v.land))>0.01)issues.push({priority:'P1',title:'Площадь паспорта отличается от ТЭП',action:'Проверить единицы и контур участка'});
if(x.cad&&!String(x.cad).trim().split(/[;,\s]+/).every(a=>/^\d{2}:\d{2}:\d+:\d+$/.test(a)))issues.push({priority:'P1',title:'Проверьте формат кадастрового номера',action:'Сверить идентификатор с выпиской ЕГРН'});
function compare(label,actual,limit,unit,mode,ref){let d=actual===null||limit===null?null:mode==='min'?actual-limit:limit-actual;rows.push({label,actual,limit,unit,mode,delta:d,ref,status:d===null?'Нет данных':d<-1e-8?'Числовое отклонение':'Числовой запас'});if(d!==null&&d<-1e-8)issues.push({priority:'P1',title:label+' — отклонение '+Math.abs(d).toFixed(2)+' '+unit,action:'Сверить проект, регламент и контур; устранить отклонение',ref});}
const noReg=raw.regStatus===doc.NOT_SET||ctx.site.regStatus===doc.NOT_SET;
if(noReg)issues.push({priority:'P0',title:x.regStatus+' по принятому ГПЗУ',action:'Подтвердить действующий порядок использования участка. Не принимать числовой запас за разрешение.',ref:'ГПЗУ'});
const same=!block&&s.opt.scope==='shared'&&site>0&&n(v.land)!==null&&Math.abs(site-v.land)<=.01;
const tab=text(raw.floorTable)||text(ctx.site.floorTable);
const accepted=tab&&x.cad&&x.floorTable&&x.provenance?.floorTable?.parcel===x.cad&&x.provenance.floorTable.value===x.floorTable&&!doc.stale(x,x.provenance.floorTable)&&!doc.contextError(s,x.cad)&&(!text(ctx.site.floorTable)||text(ctx.site.floorTable)&&ctx.site.floorTable===x.floorTable);
const knownFloors=(s.houses||[]).map(h=>integer(h.floors)).filter(f=>f!=null);
const singleFloor=knownFloors.every(f=>f===integer(x.projectFloors));
const floor=accepted&&same&&singleFloor?doc.floorLimits(x.floorTable).find(r=>r.floor===integer(x.projectFloors)):null;
const lim=(key,k)=>block||noReg||tab&&!floor?null:floor?Math.min(floor[k],n(x[key])??Infinity):n(x[key]);
const bound=(key,fn=n)=>block||noReg?null:fn(x[key]);
if(tab&&!floor)issues.push({priority:'P1',title:'Кз / КПЗ зависят от этажности: нет применимой строки',action:'Подтвердить этажность и контур. При переменной этажности сверить секции и методику отдельно.',ref:'Таблица ГПЗУ'});
const ref=scopeIssue||mismatch?'Расчётный контур требует сверки':floor?'Таблица ГПЗУ · '+floor.floor+' эт.':noReg?doc.NOT_SET:x.pzz||'Не указан';
compare('Площадь участка, минимум',site,bound('minArea'),'м²','min',x.pzz||'Не указан');
compare('Площадь участка, максимум',site,bound('maxArea'),'м²','max',x.pzz||'Не указан');
compare('Процент застройки по всему ЗУ',same&&v.footprint!==null?v.footprint/site*100:null,lim('maxKz','kz'),'%','max',ref);
compare('КПЗ по тому же контуру',same?c.kpd:null,lim('maxKpd','kpd'),'','max',ref);
compare('Высота',n(x.projectHeight),bound('maxHeight'),'м','max',x.gpzu||'Не указан');
compare('Этажность',integer(x.projectFloors),bound('maxFloors',integer),'эт.','max',x.gpzu||'Не указан');
compare('Застройка vs исключаемые зоны',same?n(v.footprint):null,usable,'м²','max',x.zones||'Не указан');
if(n(x.minArea)!==null&&n(x.maxArea)!==null&&n(x.minArea)>n(x.maxArea))issues.push({priority:'P0',title:'Минимальная площадь превышает максимальную',action:'Исправить пределы'});
for(const key of ['land','excluded','minArea','maxArea','maxKz','maxKpd','maxHeight','projectHeight','maxFloors','projectFloors'])if(x[key]!=null&&String(x[key]).trim()!==''&&n(x[key])===null)issues.push({priority:'P0',title:'Некорректное значение в паспорте: '+key,action:'Ввести неотрицательное число'});
if((n(x.maxFloors)!==null&&integer(x.maxFloors)===null)||(n(x.projectFloors)!==null&&integer(x.projectFloors)===null))issues.push({priority:'P0',title:'Этажность должна быть целой',action:'Исправить ввод'});
if(n(x.maxKz)>100)issues.push({priority:'P0',title:'КЗ выше 100%',action:'Проверить ввод процентов'});
return {site,ex,usable,rows,issues,docCount:docs.filter(([k])=>text(x[k])).length};
}
function customRules(s,rules=[]){const a=A.audit(s),v=a.v,c=a.c,bases={flat:v.apartments,people:c.pop,area:v.area,land:v.land===null?null:v.land/10000},facts={long:v.long,guest:v.short,total:sum(v.long,v.short),green:v.green,doo:v.doo,school:v.school};
return rules.map(r=>{let base=n(bases[r.base]),rate=n(r.rate),divisor=n(r.divisor),actual=n(facts[r.fact]),ready=text(r.act)&&text(r.point)&&text(r.date)&&text(r.reviewer)&&text(r.applicability),invalid=!Object.prototype.hasOwnProperty.call(bases,r.base)||!Object.prototype.hasOwnProperty.call(facts,r.fact)||([r.rate,r.divisor].some(x=>x!=null&&String(x).trim()!=='')&&((r.rate!=null&&String(r.rate).trim()!==''&&rate===null)||(r.divisor!=null&&String(r.divisor).trim()!==''&&!(divisor>0)))),raw=base!==null&&rate!==null&&divisor>0?base*rate/divisor:null,calculated=Number.isFinite(raw)&&raw<=Number.MAX_SAFE_INTEGER?raw:null,need=calculated===null?null:r.fact==='green'?calculated:M.ceil(calculated);
return {label:r.label||'Проверка',base,rate,divisor,need,actual,delta:delta(actual,need),ready,invalid:invalid||(raw!==null&&calculated===null),ref:[r.act,r.point,r.date,r.reviewer,r.applicability].filter(text).join(' · '),status:invalid||(raw!==null&&calculated===null)?'Некорректная формула':!ready?'Требуется подтверждение':need===null||actual===null?'Нет данных':'Числовая сверка; документ указан пользователем'};});}
// Each independent land plot is assessed separately. Shared land is not partitioned artificially.
function separateChecks(s){
 if(s.opt.scope!=='separate')return [];
 const {vs,cs}=M.aggregate(s.houses,M.options(s),s.shared||{},s.audit||{}),result=[];
 const reg=typeof module==='object'?require('./regional.js'):root.Regional,ref=reg.formula(s.opt);
 vs.forEach((v,i)=>{const c=cs[i],house=(v.name||'Дом')+' (ЗУ '+(i+1)+')';
 const check=(label,need,actual,unit='м/м',reference=ref)=>{
  need=n(need);actual=n(actual);
  const d=delta(actual,need);result.push({house,label,need,actual,delta:d,unit,ref:reference,status:d===null?'Нет данных':d<0?'Условный дефицит':d===0?'Равно ориентиру':'Числовой запас'});
 };
 check(c.kind==='long'?'Постоянные парковки':'Все жилые парковки',c.total,c.project);
 if(reg.tver(s.opt)||c.l!==null&&c.kind!=='long')check('Длительные',c.l,v.long);
 if(reg.tver(s.opt)||c.g!==null)check('Гостевые',c.g,v.short);
 if(reg.tver(s.opt)){check('Длительные в ЗУ',c.insideL,v.longIn,'м/м','РНГП п. 44');check('Гостевые в ЗУ',c.insideG,v.shortIn,'м/м','РНГП п. 44');}
 else if(c.insideL!==null)check('Длительные в ЗУ',c.insideL,v.longIn,'м/м',s.opt.region==='samara'?'РНГП п. 69':ref);
 else if(c.insideTotal!==null)check('Места на ЗУ',c.insideTotal,c.insideProject);
 if(c.ev!==null)check('Электро / зарядные',c.ev,s.opt.region==='nn'?v.electric:v.ev);
 if(v.publicNeed!==null||v.publicActual!==null)check('Общественные парковки',v.publicNeed,v.publicActual,'м/м','Отдельный расчёт по назначению');
 if(c.publicInNeed!=null)check('Общественные в ЗУ',c.publicInNeed,v.publicIn,'м/м','РНГП п. 47');
 if(v.land===null||v.land<=0)result.push({house,label:'Площадь участка',need:null,actual:v.land,delta:null,unit:'м²',ref:'ЕГРН / ГПЗУ',status:'Нет положительной площади ЗУ'});
 });
 return result;
}
function conclusion(s,g={}){const a=A.audit(s),l=land(s,g.land||{}),e=engineering(g.eng||{}),risks=[...l.issues],add=(priority,title,action,ref='')=>risks.push({priority,title,action,ref});
const plots=separateChecks(s);
if(a.b.invalid.length)add('P0','Ошибка площадей в балансе ЗУ · '+a.b.invalid.join(', '),'Уточнить ручной ввод');

for(const p of plots){if(p.label==='Площадь участка')add('P0',p.house+' — нет положительной площади участка','Уточнить площадь по ЕГРН',p.ref);else if(p.delta!==null&&p.delta<0)add(p.label==='Площадь участка'?'P0':'P1',p.house+' — '+p.label+': дефицит '+Math.abs(p.delta).toFixed(2)+' '+p.unit,'Не засчитывать резерв другого ЗУ без самостоятельного подтверждения допустимости',p.ref);else if(p.delta===null)add('P2',p.house+' — '+p.label+': нет полного расчёта','Заполнить данные по данному ЗУ',p.ref);}
for(const issue of a.c.inputIssues||[])add(/Общий баланс|Есть дефицит|Электромобили и зарядные/.test(issue)?'P1':'P0',issue,'Проверить исходные данные и расчёт по каждому участку');
if(text(s.planning?.checks?.zouit?.status)&&s.planning.checks.zouit.status==='Риск / ограничение')add('P0','В паспорте ранее отмечен риск ЗОУИТ','Сверить новое заключение с ранее выявленным ограничением',s.planning.checks.zouit.source||'Паспорт участка');
if(!text(s.audit?.reviewAct)||!text(s.audit?.reviewDate)||!text(s.audit?.reviewer))add('P0','Нет подтверждения применимой редакции нормативов ГИПом','Зафиксировать редакцию, дату и ответственного','РНГП/МНГП, ПЗЗ, ГПЗУ');
add('P0','Региональная формула: автоматический нормативный допуск не предусмотрен для '+R.profile(s.opt).city,'ГИП подтверждает первичные документы, редакции, территорию, переходные условия и право на льготы вне калькулятора. Введённые реквизиты не удостоверяют документы.','ГрК РФ ст. 29.4, 57.3; нормативный реестр');
for(const x of (Array.isArray(s.audit?.sourceChecks)?s.audit.sourceChecks:[])){if(text(x?.title)&&text(x?.ref)&&text(x?.action))add('P1',x.title,x.action,x.ref);} 
for(const row of a.rows){if(row.status==='na'||/\(ЗУ \d+\) · /.test(row.label))continue;if(row.delta!==null&&row.delta<-1e-8)add('P1',row.label+' — '+(row.conditional?'условное ':'')+'отклонение '+Math.abs(row.delta).toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2})+' '+row.unit,'Подтвердить норматив и применимость; устранить отклонение',row.ref);else if(row.status==='pending')add('P2',row.label+' — не хватает данных','Запросить исходные данные',row.ref);}
add('P1','Инженерные нагрузки и генплан — ручная верификация','Согласовать состав и контуры площадей коммерции, расчет совпадения максимумов, схему присоединений, ТУ и измерения генплана. Не выдавать ориентир за подтвержденный расчет.');
for(const [key,label] of [['electricalRef','ЭОМ'],['waterRef','ВК'],['thermalRef','ОВ / тепло']])if(!text(g.eng?.[key]))add('P2',label+' — отсутствует ссылка на источник ТУ и расчёта','Указать документ и дату');
for(const t of e.tu){if(t.remaining!==null&&t.remaining<0)add('P1',t.label+' — расчётная нагрузка выше ТУ','Запросить увеличение мощности или уточнить расчёт',t.unit);else if(t.remaining===null)add('P2',t.label+' — нет полного расчёта или ТУ','Подтвердить нагрузку и доступный лимит',t.unit);}
if(e.n1Delta!==null&&e.n1Delta<0)add('P1','Условная проверка N−1: недостаточная мощность','Проверить категорию, допустимый режим, распределение и резервирование; не выбирать схему только по сумме');
for(const r of customRules(s,g.rules||[])){if(r.invalid)add('P0',r.label+' — некорректная формула','Проверить базу, показатель, неотрицательный коэффициент и делитель > 0',r.ref);else if(!r.ready)add('P0',r.label+' — не подтверждены реквизиты/применимость','Внести точную редакцию, пункт, дату и основание');else if(r.delta!==null&&r.delta<0)add('P1',r.label+' — отклонение '+Math.abs(r.delta).toFixed(2),'Проверить проект и введённое правило',r.ref);else if(r.need===null||r.actual===null)add('P2',r.label+' — неполные данные','Ввести базу, коэффициент, делитель и факт',r.ref);}
risks.sort((x,y)=>x.priority.localeCompare(y.priority));let counts={P0:0,P1:0,P2:0};risks.forEach(r=>counts[r.priority]++);
return {risks,counts,plots,land:l,engineering:e,decision:counts.P0?'Не готово к утверждению: есть блокирующие вопросы':counts.P1?'Требуется устранение числовых отклонений / ограничений':'Допустим внутренний разбор; юридическое соответствие не подтверждено'};
}
const api={n,integer,links,docs,apartment,ev,lifts,water,thermal,engineering,land,conclusion,separateChecks,customRules,waterProfiles};
if(typeof module==='object')module.exports=api;else root.GIPEngine=api;
})(typeof window==='undefined'?globalThis:window);
