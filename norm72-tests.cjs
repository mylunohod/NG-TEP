'use strict';
const A=require('node:assert/strict'),N=require('./dist/norm72'),M=require('./dist/model'),P=require('./dist/planning-engine'),Q=require('./dist/quick55'),S=require('./dist/snapshot'),Audit=require('./dist/audit-engine'),R=require('./dist/regional');
const clone=x=>JSON.parse(JSON.stringify(x));
const test=(label,f)=>{f();console.log('PASS '+label)};
const cad='33:99:9999999:10',doc='Учебный документ';
const base=()=>({opt:{name:'Обезличенный контроль',region:'vladimir',stage:'pd',scope:'shared',contour:'lot',popMode:'project',vMode:'krt',housingClass:'standard'},shared:{land:7014,long:188,short:18,longIn:95,shortIn:18,publicNeed:19,publicActual:19,publicIn:8,unclassified:111},houses:[{name:'Дом',method:'direct',apartments:379,area:10000,population:597,commercial:1000,footprint:2200}],gip:{land:{cad,land:7014}},planning:{site:{cad,land:7014}}});
const input={kind:'gpzu',doc,date:'2026-01-01',page:'§ 4 · учебная таблица',long:315,short:30,doo:76,school:130,guest:'min',reviewer:'Контрольный тест',confirm:'yes',note:'Учебный профиль; не источник права.'};
const profile=(s=base(),v=input)=>N.bind(s,v);
const agg=s=>M.aggregate(s.houses,M.options(s),s.shared,s.audit);
test('Удельные ставки × население; округление вверх, без сложения площадок',()=>{
 const s=base(),p=profile(s),c=agg(p).c,z=c.parcelNorm72;
 A.equal(s.norm72,undefined);A.equal(c.pop,597);A.deepEqual([c.l,c.g,c.total,c.doo,c.school],[189,18,207,46,78]);A.deepEqual(z.raw,{long:188.055,short:17.91,doo:45.372,school:77.61});A.match(R.formula(M.options(p)),/Нормативы участка/);
});
test('Физические, внутри ЗУ, вне ЗУ не смешиваются; нераскрытые места не суммируются',()=>{
 const p=profile(),m=agg(p),z=m.c.parcelNorm72.parking;
 A.deepEqual([z.housingTotal,z.housingOn,z.housingOff,z.publicTotal,z.publicOn,z.publicOff,z.unclassified],[206,113,93,19,8,11,111]);A.equal(m.c.project,113);A.equal(m.c.diff,-94);A.equal(m.c.dl,-94);A.equal(m.c.dg,0);
 A.equal(m.checks.find(x=>x.key==='publicActual').actual,8);A(m.issues.some(x=>x.includes('неразнесённое число мест')));
 const s=clone(p);delete s.shared.longIn;A.equal(agg(s).c.project,null);A.equal(agg(s).c.parcelNorm72.parking.longOff,null);A.equal(agg(s).c.diff,null);
});
test('Ниже обычного регионального минимума не подменяет его; целевой гостевой дефицит не равен обязательному',()=>{
 const s=base();s.opt.vMode='ordinary';Object.assign(s.houses[0],{apartments:100,population:100});Object.assign(s.shared,{long:80,longIn:80,short:0,shortIn:0,publicNeed:0,publicActual:0,publicIn:0,unclassified:null});
 const p=profile(s,{...input,guest:'rec'}),m=agg(p),z=m.c.parcelNorm72.parking;
 A.equal(m.c.l,80);A.equal(m.c.g,3);A.equal(m.c.total,83);A.equal(z.mandatoryTotal,80);A(z.targetGuest);A(z.targetTotal);A.equal(m.c.diff,-3);A.equal(m.gaps.length,0);A(m.checks.some(r=>r.targetOnly&&r.diff===-3));A(m.issues.some(x=>x.includes('не доказанное нормативное нарушение')));
 const a=Audit.audit(p);const rows=a.rows||a.r;A.ok(rows,'audit rows');A(rows.filter(r=>r.label.includes('целевой ориентир')).every(r=>r.status==='conditional'));
 const sr=base();Object.assign(sr.shared,{long:189,longIn:189,short:0,shortIn:0});let kr=agg(profile(sr,{...input,guest:'rec'}));A.equal(kr.c.parcelNorm72.parking.mandatoryTotal,189);A.equal(kr.c.total,207);A(kr.c.parcelNorm72.parking.targetGuest);A(!kr.gaps.some(r=>r.key==='short'));
});
test('Профиль без ставки школы не подставляет ноль; отсутствие жителей блокирует локальную формулу',()=>{
 let p=profile(base(),{...input,school:'',doo:76});A.equal(agg(p).c.school,null);A.equal(agg(p).c.doo,46);
 delete p.houses[0].population;let c=agg(p).c;A.equal(c.parcelNorm72.local.doo,null);A.equal(c.doo,null);A(agg(p).issues.some(x=>x.includes('отсутствует расчётная численность')));
});
test('Подтверждён только один кадастр, площадь, контур, стадия, режим и реквизиты',()=>{
 const p=profile();for(const modify of [s=>s.gip.land.cad='33:99:9999999:11',s=>s.shared.land=7100,s=>s.opt.scope='separate',s=>s.opt.contour='quarter',s=>s.opt.stage='dpt',s=>s.opt.vMode='ordinary',s=>s.gip.land.gpzu='другая редакция',s=>s.decision35={land:{mode:'project',parts:[{cad:'33:99:9999999:12'}]}}]){
  const x=clone(p);modify(x);A(N.status(x).error);A.equal(N.status(x).profile,null);A(!M.options(x)._norm72);A.equal(agg(x).c.parcelNorm72,undefined);A(agg(x).issues.some(r=>r.includes('Прежний профиль не применяется')));
 }
});
test('Реквизиты, дата, подтверждение и валидность ставок обязательны; подмена контекста импорта отклоняется',()=>{
 for(const bad of [{confirm:''},{page:''},{doc:''},{date:'2026-02-31'},{long:'-1'},{doo:1001},{long:undefined,short:'',school:'',doo:''}])A.throws(()=>profile(base(),{...input,...bad}));
 const s=base();s.gip.land.gpzu='ГПЗУ № РФ-99-9-99-9-99-2026-1234';A.throws(()=>profile(s,{...input,doc:'РФ-99-9-99-9-99-2026-1235'}),/Реквизиты/);
 const p=profile(),mal=clone(p);mal.norm72.rates.long='315';A.throws(()=>S.validate(mal));const x=clone(p);x.opt._norm72=p.norm72;A.throws(()=>S.validate(x));A.deepEqual(S.unpack(S.pack([{variant:'Проверка',snapshot:p}]))[0].snapshot.norm72,p.norm72);A.equal(N.clear(p).norm72,undefined);
});
test('Подбор использует тот же профиль; норма с неподтверждённым регламентом не разрешает вместимость',()=>{
 const s=base();s.houses=[{name:'Дом',method:'direct'}];s.shared={land:7014};const p=profile(s);const z=Q.assess(p);A(z.selected&&z.selected.q>0);for(const r of z.rows.filter(x=>!x.error)){A.equal(r.doo,M.ceil(r.normPop*76/1000));A.equal(r.school,M.ceil(r.normPop*130/1000));A.equal(r.long,M.ceil(r.normPop*315/1000));A.equal(r.short,M.ceil(r.normPop*30/1000));A.equal(r.parcelNorm72.pop,r.normPop);}
 const sh=N.sheets(p)['Нормы ЗУ 0.72'];A(sh.some(r=>r[0]==='База расчёта'&&r[1].includes('концепция')));A(sh.some(r=>r[0]==='Места ДОО'&&r[3]===z.selected.doo));
 const x=clone(s);x.gip.land.regStatus='Градостроительный регламент не установлен';const p2=profile(x);A.match(P.study(p2).z.error,/не установлен/);A.match(require('./dist/potential-engine').assess(p2,{land:x.shared.land}).error,/не установлен/);
});
test('Форма только ГИПу, источник в компактной карточке, данные экранированы',()=>{
 const p=profile(base(),{...input,doc:'<script>учебный</script>'});A.match(N.view(p,true),/id="norm72form"/);A.doesNotMatch(N.view(p,false),/id="norm72form"/);A.match(N.view(p,false),/&lt;script&gt;/);A.doesNotMatch(N.view(p,false),/<script>/);A.match(N.view(p,true),/name="confirm"/);
});
