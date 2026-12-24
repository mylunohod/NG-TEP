'use strict';
const A=require('node:assert/strict');
const E=require('./dist/engineering-engine'), R=require('./dist/rso-engine');
let count=0;function test(label,fn){fn();count++;console.log('PASS',label);}
const base={gasMode:'auto',gasOk:'yes',gasRef:'Синтетические паспорта',gasCount:100,gasType:'4h',gasRate:3,boilerCount:100,boilerRate:2};
const separate={...base,gasRelation:'separate',gasRelationRef:'Физически отдельные приборы, учебный пример'};
const dual={...base,gasRelation:'two-circuit',gasRelationRef:'Одинаковые котлы, режимы ГВС/отопления, учебный пример'};
const close=(a,b)=>{A.ok(Number.isFinite(a));A.ok(Math.abs(a-b)<1e-8,a+' != '+b);};
const calc=x=>E.calc(x).find(r=>r.id==='gas');
test('legacy single stovetop, no additional boilers',()=>{
 close(E.gasDemand({...base,gasType:'4',gasRate:1.2,boilerCount:0}).value,25.2);
});
test('legacy stovetop and distinct отопление, no shared DHW',()=>{
 close(E.gasDemand({...base,gasType:'4',gasRate:1.2}).value,195.2);
});
test('legacy ambiguous DHW/boiler configuration is not silently recalculated',()=>{
 const snapshot=JSON.stringify(base);
 const d=E.gasDemand(base);A.equal(d.value,null);A.match(d.method,/Повторно проверьте/);
 A.equal(JSON.stringify(base),snapshot);A.equal(calc({...base,tuGas:300}).delta,null);
});
test('paired but physically separate boilers retain full recommended K',()=>{
 close(E.gasDemand(separate).value,225.5);close(E.gasDemand(separate).kBoiler,.85);
});
test('SP 402 A.4 dual-circuit group subtracts DHW K once',()=>{
 const d=E.gasDemand(dual);close(d.value,188.5);close(d.k,.185);close(d.kBoiler,.665);
 const row=calc({...dual,tuGas:200});
 close(row.value,188.5);close(row.delta,11.5);
 A.match(row.ref,/СП 402.*А\.4/);A.match(row.formula,/0,85 − 0.185/);A.match(row.formula,/Синтетические паспорта/);
});
test('SP 402 A.4 two-burner case uses other column',()=>{
 const d=E.gasDemand({...dual,gasType:'2h'});close(d.k,.163);close(d.kBoiler,.687);close(d.value,186.3);
});
test('requires explicit valid relation evidence, count match and confirmed applicability',()=>{
 for(const patch of [{gasRelationRef:''},{gasRelationRef:'нет данных'},{gasRelation:'distinct'},{boilerCount:99},{gasType:'4'},{gasOk:''},{gasRef:'unknown'},{boilerRate:''},{gasCount:401}]){
   A.equal(E.gasDemand({...dual,...patch}).value,null,JSON.stringify(patch));
 }
});
test('explicit no gas versus unknown',()=>{
 close(E.gasDemand({...base,gasCount:0,boilerCount:0,gasType:'',gasRate:'',boilerRate:''}).value,0);
 A.equal(E.gasDemand({...base,boilerCount:''}).value,null);
});
test('intermediate table row remains an estimate, not TU calculation',()=>{
 const row=calc({...dual,gasCount:101,boilerCount:101,tuGas:300});
 A.match(row.kind,/Оценка/);A.equal(row.limit,null);A.equal(row.delta,null);
 A.match(row.formula,/100 кв\./);
});
test('external calculation is untouched when backed by evidence',()=>{
 const row=calc({gasMode:'manual',gas:45,gasRef:'Внешний паспортный расчёт',tuGas:50});
 close(row.value,45);close(row.delta,5);A.match(row.kind,/Внешний/);
});
test('RSO linked formula and source propagate; estimates blocked',()=>{
 const state={opt:{region:'tver'},houses:[],gip:{normative:{entries:[{name:'Ввод',apartments:100}]}}};
 const profile={scope:'detail',detail:'Ввод',systems:{gas:{mode:'linked'}}};
 const linked=r=>R.assess(state,profile,{mode:'tep',source:'ТЭП',picked:[{name:'Ввод',...r}],auto:{vals:{}},resources:{}}).systems.gas.rows.find(x=>x.main);
 const r=linked(calc(dual));close(r.value,188.5);A.match(r.formula,/СП 402.*А\.4/);
 const est=linked(calc({...dual,gasCount:101,boilerCount:101}));A.equal(est.value,null);A.match(est.formula,/Оценка не переносится/);
 const old=linked(calc(base));A.equal(old.value,null);A.match(old.formula,/Повторно проверьте/);
});
test('both bounding rows checked where increasing K can reduce dual-circuit demand',()=>{
 const row=calc({...dual,gasCount:101,boilerCount:101,gasRate:1,boilerRate:3,tuGas:300,projectGas:200});
 close(row.value,227.25);A.match(row.formula,/400 кв\./);A.match(row.kind,/Оценка/);A.equal(row.limit,null);A.equal(row.delta,null);A.equal(row.projectDelta,null);
});
test('all tabulated coefficients, dual modes and standalone examples',()=>{
 const table=[[1,1,1,.70,.75],[2,.65,.84,.56,.64],[3,.45,.73,.48,.52],[4,.35,.59,.43,.39],[5,.29,.48,.40,.375],[6,.28,.41,.392,.36],[7,.28,.36,.37,.345],[8,.265,.32,.36,.335],[9,.258,.289,.345,.32],[10,.254,.263,.34,.315],[15,.24,.242,.30,.275],[20,.235,.23,.28,.26],[30,.231,.218,.25,.235],[40,.227,.213,.23,.205],[50,.223,.21,.215,.193],[60,.22,.207,.203,.186],[70,.217,.205,.195,.18],[80,.214,.204,.192,.175],[90,.212,.203,.187,.171],[100,.21,.202,.185,.163],[400,.18,.17,.15,.135]];
 A.deepEqual(E.gasRows,table);
 for(const [n,k4,k2,k4h,k2h] of table)for(const [gasType,k] of [['4h',k4h],['2h',k2h]]){
 const d=E.gasDemand({...dual,gasType,gasCount:n,boilerCount:n});
 close(d.value,n*(3*k+2*(.85-k)));close(d.kBoiler,.85-k);
 }
});
test('actual passport, RSO sheet and calculation note with stale confirmation',()=>{
 const cad='69:99:9999999:10';
 const s={opt:{name:'Обезличенный проект',region:'tver',scope:'shared',stage:'pd',contour:'lot'},houses:[{name:'Дом',method:'direct',apartments:100,area:6000,gfa:8500,footprint:1100,population:240,floors:10,commercial:0}],shared:{land:12000},gip:{land:{cad,land:12000},normative:{entries:[{name:'Ввод',apartments:100,...dual}]}},planning:{site:{cad,land:12000}}};
 const p=R.empty();p.scope='detail';p.detail='Ввод';p.cad=cad;
 p.systems.gas={mode:'linked',org:'ГРО',point:'Ввод газа',basis:'Паспорт оборудования',tu:200,tuRef:'ТУ №1',requested34:190,basis34:'По задаче',check34:'Иванов',tuIssued66:'2025-01-01',tuUntil66:'2030-01-01',tuOrg66:'ГРО',tuPoint66:'Ввод газа',tuUnit66:R.units34.gas,tuRegime66:R.tuRegimes66.gas};
 const passport=E.passport(s);A.equal(passport.mode,'tep');close(passport.picked.find(r=>r.id==='gas').value,188.5);
 p.systems.gas.stamp34=R.assess(s,p).systems.gas.checkStamp;
 const result=R.assess(s,p),gas=result.systems.gas;close(gas.main.value,188.5);close(gas.compared.delta,11.5);A.match(gas.review,/Проверка расчётной базы/);
 const N=require('./dist/note56'),note=N.build(result,'gas');A.match(N.txt(note),/188[,.]5/);A.match(N.txt(note),/А\.4/);A.match(N.html(note),/188[,.]5/);
 delete s.gip.normative.entries[0].gasRelation;
 const after=R.assess(s,p).systems.gas;A.equal(after.main.value,null);A.equal(after.compared.delta,null);A.match(after.review,/Основание изменилось/);A.match(after.main.formula,/Повторно проверьте/);
 Object.assign(s.gip.normative.entries[0],{gasRelation:'two-circuit',gasCount:101,boilerCount:101});
 const estimate=R.assess(s,p).systems.gas;A.equal(estimate.main.value,null);A.equal(estimate.compared.delta,null);A.match(estimate.main.formula,/Оценка не переносится/);
});
test('snapshot validation, JSON and Excel recovery rows preserve both gas fields',()=>{
 const S=require('./dist/snapshot'),Schema=require('./dist/schema60');
 const s={opt:{name:'Обезличенный проект',region:'tver',scope:'shared',stage:'pd',contour:'lot'},houses:[{name:'Дом',method:'direct',apartments:100,area:6000,gfa:8500,footprint:1100,population:240,floors:10,commercial:0}],shared:{land:12000},gip:{normative:{entries:[{name:'Ввод',apartments:100,...dual}]}}};
 const original=JSON.stringify(s);
 Schema.validate(s);S.validate(s);
 const records=[{id:'current',variant:'Текущий',snapshot:s}];
 const fromJSON=S.unpack(JSON.parse(JSON.stringify(S.pack(records))))[0].snapshot;
 const fromExcel=S.fromRows(JSON.parse(JSON.stringify(S.rows(records))))[0].snapshot;
 for(const snap of [fromJSON,fromExcel]){
   A.equal(JSON.stringify(snap),original);const entry=snap.gip.normative.entries[0];
   A.equal(entry.gasRelation,'two-circuit');A.equal(entry.gasRelationRef,dual.gasRelationRef);close(calc(entry).value,188.5);
 }
 const old=JSON.parse(original);delete old.gip.normative.entries[0].gasRelation;delete old.gip.normative.entries[0].gasRelationRef;S.validate(old);A.equal(calc(old.gip.normative.entries[0]).value,null);
});
console.log('FINAL gas402 groups passed:',count);
