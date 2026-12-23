(function(root){
'use strict';
const M=typeof module==='object'?require('./model.js'):root.Model,R=typeof module==='object'?require('./regional.js'):root.Regional,E=typeof module==='object'?require('./engineering-engine.js'):root.Engineering19;
const D=typeof module==='object'?require('./land-doc-engine.js'):null;
const docs=()=>D||root.LandDocs;
const P=()=>typeof module==='object'?require('./planning-engine.js'):root.PlanningEngine;
const Review=()=>typeof module==='object'?require('./review34-engine.js'):root.Review34;
const text=v=>String(v??'').trim();
const cadList=s=>[...new Set([s.gip?.land?.cad,s.planning?.site?.demo?'':s.planning?.site?.cad,s.decision35?.land?.main?.cad].filter(v=>text(v)).flatMap(v=>Review().cad(v)))];
function parcelRules(s,land){
 const ctx=P().parcelContext(s),g=ctx.g,p=ctx.site,ids=cadList(s);
 if(s.opt?.scope==='separate')return {error:'Для автоматического расчёта потенциала нужен один ЗУ; отдельные участки рассчитываются в отдельных проектах.'};
 if(s.decision35?.land?.mode==='project'&&(s.decision35.land.parts||[]).length)return {error:'Проектный контур включает дополнительные части. Проверьте правила отдельных участков.'};
 if(ctx.message)return {error:ctx.message};
 const stop=Review().stop51(s);if(stop)return {error:stop};
 if(ids.length>1)return {error:'Разные кадастровые номера в паспорте, концепции или решении. Сверьте расчётный контур.'};
 if(g.vri==='prohibited'||['no','prohibited'].includes(p.vri))return {error:'МКД не допускается по введённому ВРИ.'};
 const range=P().areaConflict(land,g,p);if(range)return {error:range};
 const v=k=>{const a=g.provenance?.[k];return a&&a.parcel===g.cad&&a.value===g[k]&&!docs().stale(g,a)&&!docs().contextError(s,a.parcel)?a.value:null};
 const raw=text(g.floorTable||p.floorTable),table=docs()?.floorLimits(v('floorTable'))||[];
 if(raw&&(!table.length||text(g.floorTable)!==raw||text(p.floorTable)&&text(p.floorTable)!==raw))return {error:'Таблица Кз / КПЗ не сверена для действующего расчётного контура. Сверьте строки ГПЗУ.'};
 return {areaMismatch:Number(land)>0&&Number(g.land)>0&&Math.abs(Number(g.land)-Number(land))>.01,status:v('regStatus'),table};
}
const n=x=>M.known(M.n(x))?M.n(x):null, ok=x=>x!==null&&x!==undefined&&Number.isFinite(x), delta=(a,b)=>ok(a)&&ok(b)?a-b:null;
const defaults={kz:28,floors:10,eff:74,avg:48,people:2,under:30,roads:15,place:25,excluded:0,reserve:0,commercial:5,storeyHeight:3.3,heightReserve:2};
const limits=['kz','kpd','floors','height','density','minArea','maxArea','minFloors','parkPerFlat','greenMinPct'];
const inputKeys=['area','apartments','population','gfa','sales','commercial','footprint','floors','height','long','short','longIn','shortIn','publicActual','publicNeed','green','kids','sport','rest','utility','doo','school','groups'];
function profileValid(p,o,s=null,land=null){
 const basic=!!(p&&p.region===o.region&&text(p.zone)&&text(p.vri)&&text(p.source)&&text(p.date)&&p.accepted===true&&limits.some(k=>n(p[k])!==null)&&limits.every(k=>!text(p[k])||n(p[k])!==null)&&['kz','greenMinPct'].every(k=>n(p[k])==null||n(p[k])<=100)&&['floors','minFloors'].every(k=>n(p[k])==null||Number.isSafeInteger(n(p[k]))));
 return basic&&(!s||!!profileStamp(s,p,land)&&p.stamp67===profileStamp(s,p,land));
}
function profileStamp(s,p,land){
 const ids=cadList(s),g=s.gip?.land||{},site=s.planning?.site?.demo?{}:s.planning?.site||{},main=s.decision35?.land?.main||{};
 if(ids.length!==1||!docs().validCad(ids[0])||s.opt?.scope!=='shared'||!(n(land)>0)||parcelRules(s,n(land)).error||[s.shared?.land,g.land,site.land,main.area].some(a=>n(a)>0&&Math.abs(n(a)-n(land))>.01))return '';
 const canon=x=>text(x).split('·')[0].replace(/[\s\-–—]/g,'').toUpperCase();
 if([g.zone,site.zone].some(x=>text(x)&&canon(x)!==canon(p.zone)))return '';
 return Review().stamp(['PZZ67',ids[0],s.opt.region,s.opt.scope,s.opt.contour,s.opt.stage,n(land),g.zone||'',site.zone||'',g.gpzu||'',g.pzz||'',site.gpzu||'',g.regStatus||'',site.regStatus||'',g.vri||'',site.vri||'',g.floorTable||'',site.floorTable||'',g.maxKz??null,g.maxKpd??null,g.maxFloors??null,g.maxHeight??null,p.region,p.zone,p.vri,p.source,p.date,...limits.map(k=>[k,n(p[k])])]);
}
function bindProfile(s,p,land){
 const candidate={...p,region:s.opt.region,accepted:true};
 if(!profileValid(candidate,s.opt))throw Error('Нужны зона, ВРИ, реквизиты, дата и хотя бы один лимит.');
 const stamp=profileStamp(s,candidate,land);if(!stamp)throw Error('Нужны один действующий кадастровый номер, совпадающие площадь и зона расчётного контура, отсутствие блокирующего конфликта.');
 return {...candidate,stamp67:stamp};
}
function profileLimits(p,o,s=null,land=null){return profileValid(p,o,s,land)?Object.fromEntries(limits.map(k=>[k,n(p[k])])):{}}
function assess(s,p={},override={}){
 const local=M.options(s)._norm72;if(local&&/регламент не установлен/i.test(local.basis.regStatus))return {error:'Градостроительный регламент не установлен. Нормы обеспеченности из документа участка не подтверждают вместимость.'};
 if(s.locks71)return {error:'При фиксированных параметрах отдельная модель потенциала не применяется. Используйте основной подбор вариантов, который учитывает фиксацию.'};
 const a={...defaults,...p.assumptions,...override},land=n(p.land),o=M.options(s,{...s.opt,reduction:'none'}),confirmed=profileValid(p.profile,o,s,land),l=profileLimits(p.profile,o,s,land),missing=[],assumptions=[];
 const gp=parcelRules(s,land);
 if(gp.error)return {error:gp.error};
 if(gp.status&&gp.status===docs()?.NOT_SET)return {error:gp.status+' по принятому ГПЗУ. Сценарий вместимости не рассчитан.'};
 if(gp.table?.length&&gp.areaMismatch)return {error:'Площадь контура отличается от площади ГПЗУ. Сверьте участок до применения таблицы Кз / КПЗ.'};
 if(confirmed&&p.profile.region==='samara'&&p.profile.zone?.startsWith('Ж-4 · базовый')&&land>10000)l.greenMinPct=Math.max(15,l.greenMinPct??0);if(!(land>0))return {error:'Введите положительную площадь ЗУ.'};
 if(p.profile?.accepted===true&&p.profile.region===o.region&&!confirmed)return {error:'Подтверждение профиля ПЗЗ устарело или отсутствует привязка. Повторно подтвердите для этого кадастрового номера, площади и зоны.'};
 if((l.minArea!=null&&land<l.minArea)||(l.maxArea!=null&&land>l.maxArea))return {error:'Площадь ЗУ вне подтверждённого диапазона профиля; требуется отдельная проверка.'};
 if(l.greenMinPct>100||l.minFloors>l.floors&&l.floors!=null||l.kz>100||l.floors!=null&&!Number.isSafeInteger(l.floors)||Object.keys(defaults).some(k=>n(a[k])===null)||['avg','eff','place','people','storeyHeight','floors'].some(k=>!(n(a[k])>0))||!Number.isSafeInteger(n(a.floors))||!a.floors||['kz','eff','under','roads','commercial'].some(k=>n(a[k])>100)||n(a.eff)+n(a.commercial)>100||n(a.excluded)>=land)return {error:'Недопустимые параметры сценария или ПЗЗ.'};
 if(!confirmed)missing.push('Нет подтверждённого профиля территориальной зоны ПЗЗ / ВРИ. Генплан сам по себе лимиты не устанавливает.');
 const estimatedHeightFloors=l.height!=null?Math.max(0,Math.floor((l.height-n(a.heightReserve))/n(a.storeyHeight))):null;
 const floors=gp.table?.length?n(a.floors):Math.min(n(a.floors),l.floors??Infinity,estimatedHeightFloors??Infinity);
 const floor=gp.table?.length?gp.table.find(r=>r.floor===floors):null;
 if(gp.table?.length&&(!floor||floors>Math.min(l.floors??Infinity,estimatedHeightFloors??Infinity)||l.minFloors>floors))return {error:'Нет применимой строки Кз / КПЗ для '+floors+' эт. Проверьте этажность по ГПЗУ.'};
 if(floor){l.kz=Math.min(l.kz??Infinity,floor.kz);l.kpd=Math.min(l.kpd??Infinity,floor.kpd);missing.push('Кз и КПЗ: строка таблицы ГПЗУ для '+floors+' эт. Источник не заменяет проверку действующих ограничений и переменной этажности.');}
 for(const k of ['kz','floors','kpd','height','density'])if(l[k]==null)missing.push('Не подтверждён лимит '+k);
 const kz=l.kz??n(a.kz),usable=land-n(a.excluded),fp=Math.min(land*kz/100,usable),cap=Math.min(fp*floors,l.kpd!=null?land*l.kpd:Infinity);
 if(!floors||!fp||cap===0||l.minFloors!=null&&floors<l.minFloors)return {error:'Известное ограничение не допускает ненулевой сценарий.'};
 if(l.height!=null)missing.push(l.floors==null?'Этажность оценена из высоты по условной высоте этажа и резерву; это не норматив этажности.':'Применён меньший предел по этажам и оценке из высоты. Геометрия и фактическая высота здания не проверены.');
 const top=Math.floor(cap*n(a.eff)/100/n(a.avg));if(!Number.isSafeInteger(top)||top>1e8)return {error:'Слишком большой масштаб расчёта.'};
 const roads=land*n(a.roads)/100, fixed=roads+n(a.reserve);
 function evaluate(q){
  const area=q*n(a.avg),gfa=area*100/n(a.eff),commercial=gfa*n(a.commercial)/100,population=M.ceil(q*n(a.people)),v=M.normalize({area,gfa,sales:area,commercial,apartments:q,population,land,footprint:gfa/floors});
  const c=M.calc(v,{...o,popMode:'project'}),pop=Math.max(c.pop??0,population),parkReq=l.parkPerFlat!=null?M.ceil(q*l.parkPerFlat):null,park=c.total==null?parkReq:Math.max(c.total,parkReq??0),under=park==null?null:Math.min(Math.floor(park*n(a.under)/100),R.tver(o)?c.l??0:park);
  const surface=park==null?null:park-under, green=[c.green40,c.vegetation,l.greenMinPct==null?null:land*l.greenMinPct/100].filter(ok),greenArea=green.length?Math.max(...green):null,play=[c.kids,c.sport,c.rest,c.utility],playArea=play.filter(ok).reduce((a,b)=>a+b,0);
  // Known distinct components only. Conservative green assumption, independent play zones; no double counting of two green norms.
  const used=v.footprint+fixed+(greenArea??0)+playArea+(surface==null?0:surface*n(a.place));
  return {v,c,pop,park,parkReq,under,surface,greenArea,playArea,used,remaining:usable-used,complete:green.length>0&&play.every(ok)&&park!=null};
 }
 const z=evaluate(1),bounds=[['Застройка × этажи / КПЗ',top]];
 const bound=(name,fn)=>{let lo=0,hi=top+1;while(lo+1<hi){const mid=Math.floor((lo+hi)/2);if(fn(evaluate(mid)))lo=mid;else hi=mid;}bounds.push([name,lo])};
 if(l.density!=null)bound('Плотность населения',r=>r.pop<=land*l.density/10000);
 bound('Баланс известных непересекающихся зон',r=>r.used<=usable);
 const q=Math.min(...bounds.map(x=>x[1])),r=evaluate(q);
 if(!z.complete)missing.push('Часть норм парковок / благоустройства не определена для региона; баланс частичный.');
 if(z.c.conditional||z.c.kind==='long')missing.push('Применимость формулы условна / не включает все категории парковок.');if(z.c.parcelNormError72)missing.push(z.c.parcelNormError72);
 if(n(a.commercial)>0)missing.push('Парковки и нагрузки коммерции требуют назначения и отдельного расчёта; в балансе не учтены.');
 missing.push('Не проверены геометрия, отступы, ЗОУИТ, инсоляция, разрывы, размещение и доступность; подземная парковка условна.');
 if(q===0)missing.push('Ненулевой сценарий не получен при данных допущениях.');
 return {...r,q,land,l,floors,kz,cap,usable,confirmed,bounds,limiting:bounds.filter(x=>x[1]===q).map(x=>x[0]),missing,a,o,roads,conditional:true};
}
function project(s,p,key){
 const raw=p[key]||{},o=M.options(s,{...s.opt,reduction:'none'}),v=M.normalize({...raw,land:p.land}),c=M.calc(v,{...o,popMode:v.population==null&&String(raw.population??'').trim()===''?'estimate':'project'}),floors=n(raw.floors),height=n(raw.height),l=profileLimits(p.profile,o,s,v.land);
 const gp=parcelRules(s,v.land),floor=gp.areaMismatch?null:gp.table?.find(r=>r.floor===floors);
 if(gp.error||gp.status&&gp.status===docs()?.NOT_SET){for(const k of limits)l[k]=null;}
 else if(gp.table?.length){l.kz=floor?Math.min(l.kz??Infinity,floor.kz):null;l.kpd=floor?Math.min(l.kpd??Infinity,floor.kpd):null;}
 const actualPop=v.population, density=actualPop==null?null:v.land>0?actualPop/v.land*10000:null;
 const parkReq=l.parkPerFlat!=null&&v.apartments!=null?M.ceil(v.apartments*l.parkPerFlat):null;return {raw,v,c,parkReq,floors,height,density,l,checks:{kz:delta(l.kz,c.kz==null?null:c.kz*100),kpd:delta(l.kpd,c.kpd),floors:delta(l.floors,floors),minFloors:delta(floors,l.minFloors),height:delta(l.height,height),density:delta(l.density,density)},issues:inputKeys.filter(k=>String(raw[k]??'').trim()&& (n(raw[k])===null||(['apartments','population','floors','groups','long','short','longIn','shortIn','publicActual','publicNeed','doo','school'].includes(k)&&!Number.isSafeInteger(n(raw[k])))))};
}
function loads(s,p,scenario,key){
 const o=M.options(s,{...s.opt,reduction:'none'}),city=o.region,region=R.profile(o).region,cfg={...s.gip?.normative?.quick,...p.loads};
 const v=key==='potential'?scenario.v:scenario.v;if(!v)return {defs:[],values:{}};
 const rawGroups=key==='potential'?p.assumptions?.groups:scenario.raw?.groups,given=n(rawGroups),count=v.apartments,groups=given===null&&String(rawGroups??'').trim()===''&&count>0?Math.ceil(count/120):given;
 const groupOk=Number.isSafeInteger(groups)&&groups>0&&groups<=1000&&count>=groups;
 const population=key==='potential'?scenario.pop:v.population??scenario.c.pop,alloc=(total,i)=>total==null?null:Math.floor(total/groups)+(i<total%groups?1:0);
 const houses=groupOk?Array.from({length:groups},(_,i)=>{const a=alloc(count,i);return {...v,apartments:a,area:v.area==null?null:v.area*a/count,commercial:v.commercial==null?null:v.commercial*a/count,population:alloc(population,i)}}):[{...v,population}];
 const q=E.quick(houses,o,cfg,region,city),values={...q.totals};
 if(!groupOk)values.elec=null;
 for(const id of ['hour','peak','hotHour','hotHeat'])values[id]=groupOk&&given===1?q.houses[0].values[id]:null;
 const linked=s.link27===key&&s.opt.scope!=='separate'&&key!=='potential';
 let reason='',part=groupOk?houses.map(h=>h.apartments):[];
 if(linked){
  const src=E.quick(s.houses,o,s.gip?.normative?.quick||{},region,city);
  const out=s.houses.some(h=>h.method==='mix'&&(h.mix||[]).some(a=>M.n(a.count)>0&&(M.n(a.avg)<35||M.n(a.avg)>90)));
  if(out||src.totals.elec==null){values.elec=null;reason=out?'ЭОМ снята · есть квартиры вне 35–90 м²':'ЭОМ снята · уточните вводы и квартирографию'}
  else if(given==null&&String(rawGroups??'').trim()===''){values.elec=src.totals.elec;part=src.houses.map(x=>x.values.apartments);reason='По записям домов, как в паспорте'}
 }
 if(values.elec==null&&!reason)reason='Проверьте вводы и площади квартир';
 return {defs:q.defs,values,groups:part.length||null,part,reason,estimated:!linked&&groupOk&&given===null};
}
const candidates=[
 {region:'tver',zone:'Ж4-2 · 9 этажей',vri:'Многоэтажная жилая застройка',source:'Решение ТГД №71 от 02.07.2003, ст.29 п.4.2.1, 4.2.3; стр.144–145 — строка 9 этажей, переменная этажность отдельно',date:'Текст с №227-пп, карта с №604-пп (сверить ЗУ)',kz:38,kpd:3.42,floors:9,minFloors:9,height:38},
 {region:'tver',zone:'Ж4-2 · 10 этажей',vri:'Многоэтажная жилая застройка',source:'Решение ТГД №71 от 02.07.2003, ст.29 п.4.2.1, 4.2.3; стр.144–145 — строка 10 этажей, переменная этажность отдельно',date:'Текст с №227-пп, карта с №604-пп (сверить ЗУ)',kz:30,kpd:3,floors:10,minFloors:10,height:38},
 {region:'yaroslavl',zone:'Ж.1',vri:'2.5 — среднеэтажная',source:'Решение муниципалитета №201 от 17.09.2009, ст.36, таблица ВРИ 2.5, стр.27',date:'13.11.2026 (сверить применимость)',kz:50,floors:8,minFloors:5,minArea:2000,maxArea:15000},
 {region:'yaroslavl',zone:'Ж.1',vri:'2.6 — многоэтажная',source:'Решение муниципалитета №201 от 17.09.2009, ст.36, таблица ВРИ 2.6, стр.27–28',date:'13.11.2026 (сверить применимость)',kz:40,floors:18,minFloors:9,minArea:2000,maxArea:15000},
 {region:'samara',zone:'Ж-4 · базовый вариант без подтверждения повышенного КЗ',vri:'2.6 — многоэтажная',source:'Постановление СГД №61 от 26.04.2001, Ж-4, ВРИ 2.6, стр.182–183; КЗ 10%, до 40% только с ДПТ; КРТ/ДПТ и сноски проверить; озеленение 10% до 1 га, 15% свыше',date:'20.08.2026 (сверить применимость)',kz:10,height:75,parkPerFlat:1,greenMinPct:10}
 ];
function conflicts(s,x){
 if(s.locks71&&x?.error)return [x.error];
 if(!x||x.error)return [];
 const g=s.gip?.land||{},site=s.planning?.site?.demo?{}:s.planning?.site||{},a=s.audit||{},w=[];
 if(g.vri==='prohibited')w.push('МКД запрещён по ВРИ');
 if(g.vri==='conditional')w.push('требуется решение по ВРИ');
 for(const [name,val,...limits] of [['этажность',x.floors,g.maxFloors,site.floors,a.floorsMax],['высота по допущению',x.floors*n(x.a.storeyHeight)+n(x.a.heightReserve),g.maxHeight,a.heightMax],['КЗ',x.v.footprint/x.land*100,g.maxKz,site.kz,a.kzMax],['КПЗ',x.v.gfa/x.land,g.maxKpd,site.kpd,a.kpdMax],['плотность',x.pop*10000/x.land,site.density,a.densityMax],['площадь ЗУ',x.land,g.maxArea]]){
  const z=limits.map(n).filter(ok);if(z.length&&val>Math.min(...z)+1e-8)w.push(name+' выше '+Math.min(...z))
 }
 if(n(g.minArea)>x.land)w.push('ЗУ меньше минимума');
 if([g.land,s.shared?.land,site.land].some(v=>n(v)>0&&Math.abs(n(v)-x.land)>.01))w.push('площади ЗУ различаются');
 if([g.excluded,site.excluded].some(v=>n(v)>n(x.a.excluded)))w.push('не учтены исключения');
 return w;
}
const api={conflicts,candidates,defaults,limits,inputKeys,profileValid,profileLimits,bindProfile,parcelRules,assess,project,loads,delta};if(typeof module==='object')module.exports=api;else root.Potential24=api;
})(typeof window==='undefined'?globalThis:window);
