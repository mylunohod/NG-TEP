(function(root){
const present=x=>x!==null&&x!==undefined&&String(x).trim()!=='';
const delta=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)?[x-y,y===0?null:(x-y)*100/Math.abs(y)]:[null,null];
function sync(s){
 const p=s.planning?.potential;if(!p||s.opt.scope==='separate')return;
 if(s.linkLand27===true){let land=PlanningEngine.study(s).land??'';if(+p.land!==+land)p.profile.accepted=false;p.land=land}
 const key=s.link27;
 if(!['fact','project'].includes(key))return;
 const agg=Model.aggregate(s.houses,Model.options(s),s.shared,s.audit),v=agg.v;
 const h=s.houses.map(a=>Model.n(a.floors));
 const vals={};for(const k of Potential24.inputKeys)if(Object.prototype.hasOwnProperty.call(v,k))vals[k]=v[k]??'';
 if(h.length&&h.every(x=>Number.isSafeInteger(x)&&x>0))vals.floors=Math.max(...h);
 else vals.floors='';
 Object.assign(p[key],vals);
}
function compare(s,base=0){
 const p=s.planning.potential,a=Potential24.assess(s,p),types=['potential','project','fact','built'];
 const cols=types.map((k,i)=>{
 const b=i?Potential24.project(s,p,k):a;if(b.error)return {};
 const u=Potential24.loads(s,p,b,k).values,v=b.v;
 return {...v,floors:b.floors,pop:i?v.population??b.c.pop:b.pop,parking:i?b.c.total==null?b.parkReq:Math.max(b.c.total,b.parkReq??0):b.park,water:u.water,elec:u.elec,heat:u.heat};
 });
 const warn=Potential24.conflicts(s,a);
 const names=['Потенциал по профилю'+(warn.length?' ⚠ Вне отбора · '+warn.join(', '):''),'Проект','Факт ПД / РД','Строительство'];
 const rows=[['Показатель',...names,...names.flatMap((n,i)=>i===base?[]:['Δ '+n,'Δ % '+n])]];
 for(const [k,l] of Object.entries({area:'Квартиры, м²',apartments:'Квартиры, шт.',gfa:'Надземная площадь, м²',commercial:'Коммерция, м²',footprint:'Пятно, м²',floors:'Этажи',pop:'Жители',parking:'Нужно мест для жилья',water:'Вода, м³/сут',elec:'ЭОМ квартир, кВт',heat:'ОВ, кВт (аналог)'})){
 const x=cols.map(c=>c[k]??null);rows.push([l,...x,...x.flatMap((v,i)=>i===base?[]:delta(v,x[base]))])
 }
 const power=types.map((k,i)=>{const b=i?Potential24.project(s,p,k):a;if(b.error)return null;const t=Potential24.loads(s,p,b,k);return (t.groups??'—')+' · '+(t.reason||'условные группы')});
 rows.push(['Группы ЭОМ · основание',...power]);
 return rows
}
function snapshot(s){
 const x=Engineering19.passport(s,s.gip?.normative?.quick||{}),d=x.study,r=d.selected,z=AuditEngine.audit(d.view),a=x.auto.vals,v=z.v,c=z.c,eco=AuditEngine.economics(v,c,s.audit?.economic);
 const provisionalParking=c.conditional||R.tver(s.opt)&&s.opt.reduction==='confirmed';
 const notes=[],push=(level,msg,dest)=>notes.push([level,msg,dest]);
 const landG=typeof GIPEngine!=='undefined'?GIPEngine:typeof require==='function'?require('./gip-engine.js'):null;
 const doc=landG?.land(s,s.gip?.land||{});
 for(const row of doc?.rows||[])if(row.delta< -1e-8)push('red',row.label+' · '+fmt(row.actual,2)+' при пределе '+fmt(row.limit,2)+' · Δ '+fmt(row.delta,2)+' '+row.unit+' · '+row.ref,'gipland');
 for(const item of doc?.issues||[])if(item.priority==='P0'&&!/^(Не представлен|ВРИ МКД|МКД не допускается|Нет положительной|Площадь допустимого)/.test(item.title))push('red',item.title,'gipland');
 const coverage=Model.aggregate(s.houses,Model.options(s),s.shared,s.audit).coverage;
 const controls=[['Показатель','Значение','Основание']];
 const groups=x.auto.units.length,lim29=s.gip?.normative?.limits||{};
 controls.push(['ЭОМ квартир · групп',groups||null,'Сумма по группам. Вне расчёта лифты, МОП, коммерция и прочие нагрузки.'],['Схема и уровень суммирования',lim29.scheme29||'Не подтверждены','ТУ сопоставляются справочно. Число групп не подтверждает число вводов.']);
 if(a.elec==null&&x.auto.basis.some(row=>String(row.at(-1)).includes('35–90')))push('amber','ЭОМ снята · есть типы квартир вне диапазона 35–90 м².','gipeng');
 if(!d.concept){
 const norm=R.tver(s.opt)?'расчётные жители · школа, ДОО и 6 м²/чел. Для доли 40% база — площадь ЗУ':'региональная методика, сверить возрастные группы и территорию';
 const den=v.land>0&&v.population!=null?v.population*10000/v.land:null;
 const max=d.limits.density;
 controls.push(['Жители · расчёт',c.pop,norm],['Жители · по ТЭП',v.population,'Ввод по всем домам'],['Вода · человек',a.people,x.auto.rows.find(r=>r[0]==='Жители')?.[3]||'Паспорт'],['Плотность · расчёт, чел./га',c.density,'Запас до '+(max??'—')+' = '+fmt(delta(max,c.density)[0],2)],['Плотность · по ТЭП, чел./га',den,'Запас до '+(max??'—')+' = '+fmt(delta(max,den)[0],2)]);
 if(max!=null&&den>max&&!z.rows.some(r=>r.status==='fail'&&r.label.includes('контрольная база')))push('red','Плотность по ТЭП · превышение '+fmt(den-max,2)+' чел./га. Сверьте базу норматива.','audit');
 for(const [key,name] of [['commercial','Коммерция, м²'],['unclassified','Места без разбивки'],['population','Жители'],['long','Длительные м/м'],['short','Гостевые м/м'],['sales','Продажи жилья, м²'],['area','Площадь квартир, м²'],['apartments','Квартиры']]){
 const t=coverage[key];if(t.filled&&t.filled<t.total){
 const str='Заполнено домов '+t.filled+' из '+t.total+' · минимум '+fmt(t.minimum,2)+' · без данных '+t.missing.join(', ')+(v[key]!=null?' · проверьте общий ввод':'');
 controls.push([name,t.minimum,str]);push('amber',name+' · '+str,'calc')}}
 if(R.tver(s.opt))for(const reduction of ['none','confirmed']){
 const cf=Model.aggregate(s.houses,Model.options(s,{...s.opt,reduction}),s.shared,s.audit).c;
 controls.push([reduction==='none'?'Места без снижения':'Места при −20% условно',cf.total,'Баланс '+(cf.diff??'—')+' · '+(cf.l??'—')+' дл. + '+(cf.g??'—')+' гост.'])}
 }
 const heights=s.houses.map(h=>Model.n(h.floors)).filter(n=>Number.isSafeInteger(n)&&n>0);
 if(!d.concept&&heights.length&&d.limits.floors!=null&&Math.max(...heights)>d.limits.floors)push('red','Этажность дома превышает указанный предел на '+(Math.max(...heights)-d.limits.floors)+' эт.','calc');
 if(!d.concept&&heights.length<s.houses.length)push('gray','Заполните этажность каждого дома для проверки ограничения.','calc');
 if(s.gip?.land?.zone&&d.site.zone&&s.gip.land.zone!==d.site.zone)push('amber','Зоны в паспорте и концепции различаются. Сверьте документы.','gipland');
 if(!d.concept){
  if(c.diff<0)push('red','Не хватает '+(-c.diff)+' машино-мест для жилья по сравниваемой сумме.','calc');
  else if(c.housingGap>0)push('red','Не хватает '+c.housingGap+' жилых м/м по категориям / отдельным ЗУ. Общая сумма не покрывает этот дефицит.','calc');
  if(v.unclassified!=null)push('amber','В исходных ТЭП есть '+fmt(v.unclassified)+' м/м без разбивки. Не считайте их подтверждённым резервом.','calc');
  if(provisionalParking)push('amber','Результат по парковкам условный. Сверьте основание для применённых условий и категории мест.','calc');
  if(v.commercial>0&&(v.publicNeed==null||v.publicActual==null))push('amber','Не завершена отдельная проверка парковок коммерции.','calc');
 }
  if(!(d.land>0))push('gray','Введите площадь участка для оценки.','start');
 if(s.gip?.land?.vri==='prohibited')push('red','По паспорту ВРИ не допускает МКД. Уточните назначение участка.','gipland');
 for(const row of z.rows.filter(row=>row.status==='fail'))push('red',row.label+' · дефицит или превышение '+fmt(Math.abs(row.delta),2)+' '+row.unit,'audit');
 for(const m of d.info)if(m.exceed)push('red',m.name+' · превышение '+fmt(Math.abs(m.delta),2)+' м²','planning');
 if(d.land>0&&(!present(d.site.zone)&&!present(s.gip?.land?.zone)))push('amber','Укажите территориальную зону и ВРИ. По Генплану нельзя установить предел этажности.','gipland');
 if(d.concept&&d.land>0)push('amber',r?'Оценка по допущениям. Ограничивает вариант — '+(r.limiting||'баланс территории')+'. Сверьте с ГПЗУ.':x.conceptError||d.z.error||'Проверьте ограничения участка.','planning');
 for(const w of d.warnings)push('amber',w,'gipland');
 if(d.land>0&&(!d.limits.floors||d.limits.kz==null||d.limits.kpd==null))push('amber','Подтвердите этажность, процент застройки и плотность по документам.','gipland');
 const lim=s.gip?.normative?.limits||{};
 const loads=[['ЭОМ квартир · групп '+(groups||'—'),'кВт','elec','elec'],['Вода для жилья','м³/сут','water','waterAll'],['Бытовые стоки','м³/сут','sewer','sewer'],['Отопление квартир · аналог','кВт','heat','heatAll']].map(([l,u,k,t])=>{
 const cap=present(lim[t])?Model.n(lim[t]):null,val=a[k]??null,diff=delta(cap,val)[0];
 if(diff<0)push('red',l+' · даже предварительная нагрузка выше ТУ на '+fmt(-diff,2)+' '+u,'gipeng');
 return [l,u,val,cap,diff]});
 if(loads.some(row=>row[3]==null))push('gray','Запросите недостающие технические условия и проверьте состав нагрузок.','gipeng');
 if(!notes.some(a=>a[0]==='red'||a[1].includes('Заполнено домов'))&&!d.concept&&c.diff!=null&&c.diff>=0&&c.project!=null&&c.total!=null&&!provisionalParking&&c.housingGap===0&&v.unclassified==null&&!(v.commercial>0&&(v.publicNeed==null||v.publicActual==null)))push('green','Арифметический баланс парковок жилья проверен. Размещение проверяется отдельно.','audit');
 if(eco.margin<0)push('red','В прежней упрощённой модели затраты превышают выручку; это отдельный исторический индикатор. Уточните экономику 0.75.','economic');
 notes.sort((a,b)=>['red','amber','gray','green'].indexOf(a[0])-['red','amber','gray','green'].indexOf(b[0]));
 return {x,d,r,z,a,v,c,eco,notes,loads,controls,coverage}
}
root.Core27={sync,snapshot,compare,delta,present};
})(typeof window==='undefined'?globalThis:window);

(function(root){
const prefix={tver:'69',batino:'69',nn:'52',samara:'63',saratov:'64',vladimir:'33',cherepovets:'35',yaroslavl:'76'};
const terms={land:'Площадь по ЕГРН, м²',excluded:'Объединённое исключение, м²',floors:'Максимум этажей',height:'Высота, м',kz:'Застройка, %',kpd:'КПЗ',density:'Плотность, чел./га',minArea:'Минимум ЗУ, м²',maxArea:'Максимум ЗУ, м²',parkPerFlat:'Мест на квартиру',greenMinPct:'Озеленение, %'};
const layer={szz:'СЗЗ',okn:'ОКН и зоны охраны',other:'Другие ЗОУИТ',lines:'Красные линии и отступы'};
const regimes={unknown:'Не проверено',clear:'Проверено · влияния не выявлено',part:'Часть ЗУ исключена',ban:'Запрет МКД на всём ЗУ',condition:'Особые условия / согласование'};
const list=(s,region)=>{
 const ids=String(s||'').trim().split(/[;,\s]+/).filter(Boolean);
 if(!ids.length||ids.length>100)throw Error('Укажите от 1 до 100 кадастровых номеров.');
 for(const id of ids)if(!/^\d{2}:\d{2}:\d{6,7}:\d{1,12}$/.test(id)||id.slice(0,2)!==prefix[region])throw Error('Сверьте номер и код округа '+(prefix[region]||'—')+' · '+id);
 return [...new Set(ids)];
};
function check(r){
 if(!r||Object.keys(r).some(k=>!['cad','region','vri','source','date','zone','detail',...Object.keys(terms),...Object.keys(layer)].includes(k))||!Object.hasOwn(prefix,r.region)||list(r.cad,r.region).length!==1||r.cad!==list(r.cad,r.region)[0])throw Error('Проверьте регион и номер.');
 for(const k of ['source','date','zone','detail','cad','region','vri',...Object.keys(layer)])if(r[k]!=null&&(typeof r[k]!=='string'||r[k].length>800))throw Error('Проверьте поле '+k);
 if(!r.source?.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!Number.isFinite(Date.parse(r.date))||new Date(r.date).toISOString().slice(0,10)!==r.date)throw Error('Нужны документ и календарная дата проверки.');
 if(!['unknown','allowed','prohibited','conditional'].includes(r.vri))throw Error('Укажите статус ВРИ.');
 for(const k in terms)if(Core27.present(r[k])&&!Model.known(Model.n(r[k])))throw Error('Проверьте поле «'+terms[k]+'»');
 const z=k=>Model.n(r[k]);
 if(!(z('land')>0)||z('excluded')>z('land')||z('floors')!=null&&!Number.isSafeInteger(z('floors'))||z('kz')>100||z('greenMinPct')>100||z('maxArea')!=null&&z('minArea')>z('maxArea'))throw Error('Проверьте площадь, исключения и пределы.');
 for(const k in layer)if(!Object.hasOwn(regimes,r[k]||'unknown'))throw Error('Неизвестный режим зоны');
 const modes=Object.keys(layer).map(k=>r[k]);
 if(modes.includes('part')&&!(z('excluded')>0))throw Error('Для частичного запрета нужна площадь объединения исключений.');
 if(z('excluded')>0&&!modes.includes('part')&&!modes.includes('ban'))throw Error('Укажите, какая зона исключает часть территории.');
 if(modes.some(x=>['ban','condition','part'].includes(x))&&!r.detail?.trim())throw Error('Опишите режим и основание по каждой затронутой зоне.');
 return r;
}
function calc(r){
 check(r);const s={opt:{region:r.region,stage:'pd',contour:'lot',scope:'shared',place:r.region==='batino'?'rural':'urban',housingClass:'standard',popMode:'project',reduction:'none',ev:'no'}};
 const land=Model.n(r.land),ex=Model.n(r.excluded),a=Potential24.assess(s,{land}),limits={},warnings=[],bans=[],rules=[];
 for(const k of Potential24.limits)if(Core27.present(r[k]))limits[k]=Model.n(r[k]);
 if(r.vri==='prohibited')bans.push('ВРИ');
 if(r.vri==='unknown'||r.vri==='conditional')warnings.push(r.vri==='unknown'?'ВРИ не проверен':'Требуется решение по ВРИ');
 if(!r.zone||!Object.keys(limits).length)warnings.push('ПЗЗ не заполнены полностью');
 if(ex==null)warnings.push('Объединение исключений не проверено');
 for(const [k,l] of Object.entries(layer)){
  const m=r[k]||'unknown';rules.push(l+' — '+regimes[m]);
  if(m==='ban')bans.push(l);
  if(m==='unknown'||m==='condition')warnings.push(l+' · '+regimes[m]);
 }
 const stop=bans.length||ex===land;
 const profile={region:r.region,vri:r.vri,zone:r.zone||'Уточнить',source:r.source,date:r.date,accepted:true,...limits};
 let floor=Math.min(10,limits.floors??10);
 if(limits.height!=null)floor=Math.min(floor,Math.floor((limits.height-2)/3.3));
 profile.floors=Math.max(0,floor);profile.kz=Math.min(28,limits.kz??28);
 const b=stop?{q:0,v:{area:0},park:0}:Potential24.assess(s,{land,profile,assumptions:{excluded:ex??0}});
 const status=stop?'Стоп · '+(bans.join(', ')||'вся площадь исключена'):b.error||('Условно · '+b.limiting.join(', '));
 return {a,b,land,ex,remain:stop?0:ex==null?null:land-ex,status,warnings,rules,delta:Core27.delta(b.q,a.q)[0],loss:Core27.delta(b.v?.area,a.v?.area)[0]};
}
function validGrid(g){
 if(!g||!Array.isArray(g.items)||g.items.length>300||!Object.hasOwn(prefix,g.region)||typeof g.query!=='string'||g.query.length>4000)throw Error('Неверные данные раздела кадастра');
 list(g.query,g.region);const seen=new Set();for(const r of g.items){check(r);const key=r.region+'/'+r.cad;if(seen.has(key))throw Error('Дублируется '+key);seen.add(key)}
 return g;
}
root.Cad29={list,terms,layer,regimes,check,calc,validGrid};
})(typeof window==='undefined'?globalThis:window);
