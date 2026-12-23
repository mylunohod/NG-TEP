'use strict';
const A=require('node:assert/strict'),X=require('./dist/econ77'),E=require('./dist/economy75');
const q={name:'Контрольный',housing:1000,commercial:100,gfa:1500,parking:45},c={priceHousing:100000,saleCommercial:80,priceCommercial:120000,saleParking:20,priceParking:600000,buildRate:40000,extraDirect:5000000,soft:3000000,landCost:10000000,fees:1500000,tax:2000000,finance:3500000,reservePct:10,target:20,source:'Исключительно синтетический контроль'};
const sch=(mode='project',unit='year')=>({mode,unit,rate:10,basis:'Синтетические рубли, единая база НДС; номинальная ставка',source:'Синтетический график',rateSource:'Синтетическая ставка',rows:[{period:0,revenue:0,other:20000000,land:10000000,finance:0,draw:20000000,repay:0},{period:1,revenue:121600000,other:58300000,land:0,finance:3500000,draw:0,repay:20000000}]});
let i=0;function t(n,f){f();console.log('PASS Econ77',++i,n);}
t('Цены, прямые затраты и земля монотонны; Economy75 остаётся единственным расчётом',()=>{
 const b=E.calc(q,c);
 for(let v=-100;v<=100;v+=5){
  const s=X.perturb(q,c,{sales:v}),cost=X.perturb(q,c,{cost:v}),land=X.perturb(q,c,{land:v});A.equal(s.result.rev,E.calc(q,{...c,priceHousing:c.priceHousing*(1+v/100),priceCommercial:c.priceCommercial*(1+v/100),priceParking:c.priceParking*(1+v/100)}).rev);A.equal(land.result.maxLand,b.maxLand);A.ok(v===0?cost.result.profit===b.profit:v>0?cost.result.profit<b.profit:cost.result.profit>b.profit);A.ok(v===0?s.result.profit===b.profit:v>0?s.result.profit>b.profit:s.result.profit<b.profit);
 }
 A.equal(c.priceHousing,100000);A.equal(c.buildRate,40000);A.equal(c.landCost,10000000);
});
t('Совместная чувствительность пересчитывает резерв только один раз; прочие расходы фиксированы',()=>{
 const z=X.perturb(q,c,{cost:10,sales:-5,land:20});const b=E.calc(q,c);A.equal(z.inputs.extraDirect,5500000);A.ok(Math.abs(z.inputs.soft-3300000)<1e-8);A.ok(Math.abs(z.inputs.buildRate-44000)<1e-8);A.equal(z.inputs.finance,c.finance);A.equal(z.inputs.tax,c.tax);A.ok(Math.abs(z.result.reserve-b.reserve*1.1)<1e-8);A.ok(Math.abs(z.result.cost-b.cost-(b.build+b.extra+b.soft+b.reserve)*.1-c.landCost*.2)<1e-6);
});
t('Пустой сдвиг не портит базу; отсутствующая стоимость не превращается в 0 даже при -100%',()=>{
 let x=X.perturb(q,c,{sales:'',land:null});A.deepEqual(x.base,x.result);A.equal(x.changed,false);let y=X.perturb(q,{...c,landCost:null},{land:-100});A.equal(y.result.cost,null);A.equal(y.result.profit,null);A.throws(()=>X.perturb(q,c,{sales:NaN}));A.throws(()=>X.perturb(q,c,{cost:-101}));A.throws(()=>X.perturb(q,c,{land:1001}));
});
t('График проекта до финансирования, NPV и сверка статики по суммам',()=>{
 const a=X.auditSchedule(q,c,sch());A.deepEqual(a.errors,[]);A.ok(a.audit.every(r=>r.ok));A.equal(a.undiscounted,33300000);A.ok(Math.abs(a.npv-(-30000000+63300000/1.1))<1e-6);A.equal(a.rows[0].factor,1);A.equal(a.rows[1].cash,63300000);
});
t('Поток собственника включает расходы финансирования ровно один раз; principal нейтрален к итоговой прибыли',()=>{
 const a=X.auditSchedule(q,c,sch('equity'));A.deepEqual(a.errors,[]);A.equal(a.undiscounted,E.calc(q,c).profit);A.equal(a.rows[0].cash,-10000000);A.equal(a.rows[1].cash,39800000);A.equal(a.rows[1].debt,0);A.ok(Math.abs(a.npv-(-10000000+39800000/1.1))<1e-6);
});
t('Шаг месяц и год различны; явная ставка 0 даёт сумму потока, пропущенная ставка блокирует NPV',()=>{
 const a=X.auditSchedule(q,c,sch('project','month'));A.ok(Math.abs(a.rows[1].factor-1.1**(-1/12))<1e-15);A.ok(a.npv>X.auditSchedule(q,c,sch()).npv);const s=sch();s.rate=0;A.equal(X.auditSchedule(q,c,s).npv,33300000);s.rate='';A.equal(X.auditSchedule(q,c,s).npv,null);
});
t('Не хватает статических расходов или источников; отсутствие finance влияет только на equity',()=>{
 A.equal(X.auditSchedule(q,{...c,tax:null},sch()).npv,null);A.equal(X.auditSchedule(q,{...c,source:''},sch()).npv,null);A.ok(X.auditSchedule(q,{...c,finance:null},sch()).npv!=null);A.equal(X.auditSchedule(q,{...c,finance:null},sch('equity')).npv,null);let s=sch();s.basis='';A.equal(X.auditSchedule(q,c,s).npv,null);
});
t('Дубли/пропуски, незаполненная сумма и расхождение с базой блокируют результат',()=>{
 for(const r of [{period:2},{period:0},{other:''},{other:58300002},{revenue:121600002},{land:1.01},{land:-1}]){
  const s=sch();Object.assign(s.rows[1],r);const a=X.auditSchedule(q,c,s);A.equal(a.npv,null);A(a.errors.length>0);
 }
 const s=sch();s.rows[1].other=58300000.51;A.ok(X.auditSchedule(q,c,s).npv!=null);s.rows[1].other=58300001.51;A.equal(X.auditSchedule(q,c,s).npv,null);
});
t('График не принимает перепогашенный, непогашенный или незаданный principal',()=>{
 for(const val of [20000001,19999999,'']){const s=sch('equity');s.rows[1].repay=val;A.equal(X.auditSchedule(q,c,s).npv,null);}
 const early=sch('equity');early.rows[0].draw=0;early.rows[0].repay=1;early.rows[1].draw=20000000;early.rows[1].repay=19999999;A.equal(X.auditSchedule(q,c,early).npv,null);
});
t('Нет двойного учёта земли и финансовых расходов в статических целевых статьях',()=>{
 const s=sch();s.rows[1].other+=c.landCost;A.equal(X.auditSchedule(q,c,s).npv,null);const y=sch('equity');y.rows[1].other+=c.finance;A.equal(X.auditSchedule(q,c,y).npv,null);
});
t('Периодный расчёт ограничивает значения; все неявные нули остаются отсутствующими',()=>{
 let s=sch();s.rows[1].other=Number.MAX_SAFE_INTEGER;A.equal(X.auditSchedule(q,c,s).npv,null);s=sch();s.rows[1].land=null;A.equal(X.auditSchedule(q,c,s).npv,null);s=sch();s.rows[1].land=.001;A.equal(X.auditSchedule(q,c,s).npv,null);
});
const make=()=>({opt:{name:'Учебный',region:'tver',stage:'pd',scope:'shared',contour:'lot',housingClass:'standard',popMode:'project'},shared:{land:36000,publicActual:0},houses:[{name:'Дом 1',method:'direct',area:1300,sales:1000,commercial:120,gfa:1500,apartments:20,long:25,short:3,publicActual:0}]});
t('Сессия на конкретном проекте: изменения базы не применяют прежний черновик автоматически и не модифицируют проект',()=>{
 const s=make(),m=E.model(s);s.economy75={cases:[c,c,c].map(x=>({...x})),basis:m.b,reviewedAt:'2026-12-23T00:00:00.000Z'};const before=JSON.stringify(s),d=X.session(s);d.shifts.sales='10';d.schedules[1]=sch();let z=X.current(s,d);A(z.sens.active);A.ok(z.schedules[1].npv!=null);A.equal(JSON.stringify(s),before);
 s.economy75.cases[1].landCost+=1000;z=X.current(s,d);A(z.staleSchedule);A.equal(z.schedules[1].npv,null);A.equal(z.sens.active,false);A.equal(X.session(s),d);A.notEqual(X.session(make()),d);
});
t('Экспорт и PDF сохраняют источники, н/д, состав потока и безопасный текст',()=>{
 const s=make(),m=E.model(s);s.economy75={cases:[c,c,c].map(x=>({...x,source:'<img src=x onerror=alert(1)>'})),basis:m.b};const d=X.session(s);d.schedules[1]=sch();const before=JSON.stringify(s),wb=X.sheets(s,d),html=X.printable(s,d);A.equal(Object.keys(wb).length,4);A(wb['График 2'].some(r=>r[0]==='NPV, ₽'&&r[1]!=null));A(!html.includes('<img src=x'));A(html.includes('&lt;img'));A(html.includes('График 2'));A(html.includes('Коэфф. дисконтирования'));A.equal(JSON.stringify(s),before);
});
t('В режиме руководителя нет пустого блока; только пригодный условный результат и нет полей ввода',()=>{
 const s=make(),m=E.model(s);A.equal(X.compact(s),'');s.economy75={cases:[c,c,c].map(x=>({...x})),basis:m.b};const d=X.session(s);A.equal(X.compact(s),'');d.shifts.sales='10';A(X.compact(s).includes('Временный анализ'));A(!X.compact(s).includes('<input'));A(!X.compact(s).includes('NPV, ₽'));s.economy75.cases[1].landCost+=1000;A.equal(X.compact(s),'');
});
console.log('Econ77: '+i+' groups passed');

// DEVISION (14.09.2026), public conceptual example, not a normative or
// investment conclusion. Independent revenue arithmetic, missing costs.
{
 const e=require('./dist/economy75').calc({housing:100000,commercial:5000,gfa:null,parking:209,land:100000},{priceHousing:130000,saleCommercial:5000,priceCommercial:200000,saleParking:209,priceParking:1000000,landCost:4500000000,source:'Обезличенный публичный кейс'});
 require('node:assert/strict').equal(e.rev,14209000000);
 require('node:assert/strict').equal(e.profit,null);
 require('node:assert/strict').equal(e.cost,null);
 require('node:assert/strict').equal(e.maxLand,null);
 console.log('PASS DEVISION public example: revenue 14.209 bn, profitability unknown without costs');
}
