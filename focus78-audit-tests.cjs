'use strict';
// Independently constructed cases; focus only presents original model results.
const A=require('node:assert/strict'), F=require('./dist/focus77-engine'), Q=require('./dist/quick55'), M=require('./dist/model'), P=require('./dist/planning-engine'), R=require('./dist/readiness53-engine'), D=require('./dist/land-doc-engine');
const clone=x=>JSON.parse(JSON.stringify(x));
const row=(a,stage,id)=>{let b=a.stages.find(x=>x.id===stage);return [...b.items,...b.outputs,...b.optional].find(x=>x.id===id)};
const ids=(x,stage)=>x.stages.find(s=>s.id===stage);
const close=(a,b)=>A.ok(typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<1e-7*Math.max(1,Math.abs(b)),a+' != '+b);
const basic=()=>({opt:{name:'Обезличенный расчёт',region:'tver',stage:'pd',contour:'lot',scope:'shared',popMode:'project',place:'urban'},houses:[{name:'Дом 1',method:'direct'}],shared:{land:12000}});
let s=basic();let before=JSON.stringify(s);
for(let index=0;index<3;index++){
 const t=clone(s);Q.choose(t,index);const q=Q.assess(t).selected,x=F.assess(t,{stage:'tep',intent:'quick'});
 A.equal(x.scenarios.filter(z=>z.selected).length,1);A.equal(x.scenarios.find(z=>z.selected).action,'q55case'+index);
 for(const [id,key] of [['apartments','q'],['area','area'],['gfa','gfa'],['footprint','footprint'],['population','forecastPop'],['floors','fl'],['kz','kz'],['kpd','kpd'],['need:parking','parking'],['need:green','greenArea'],['need:doo','doo'],['need:school','school'],['need:kids','kids'],['need:sport','sport']]){
  const item=row(x,'tep',id);A.ok(item,id);close(item.value,q[key]);A.notEqual(item.status,'green',id);
 }
 for(const i of ids(x,'net').outputs)A.notEqual(i.status,'green');
 for(const k of ['power','water','sewer','heat','rain','fire','gas','tel']){
  const rows=[...ids(x,'net').items,...ids(x,'net').outputs,...ids(x,'net').optional];
  A.ok(rows.some(x=>x.id==='case:'+k||x.id.endsWith(':'+k)),k);
 }
}
A.equal(JSON.stringify(s),before);
console.log('PASS 0.78 independently matched three scenarios: TEP, area, Кз/КПЗ, needs and eight network directions');

s=basic();s.shared={land:8000,green:0,long:0,short:0};s.houses=[
 {name:'Дом 1',method:'direct',area:4320,apartments:72,population:150,gfa:6000,footprint:800,commercial:0,floors:9},
 {name:'Дом 2',method:'direct',area:4320,apartments:72,population:150,gfa:6000,footprint:800,commercial:0,floors:8}];
s.stage27='B';before=JSON.stringify(s);
let x=F.assess(s,{stage:'tep',intent:'project'}),calc=M.aggregate(s.houses,M.options(s),s.shared,s.audit||{}),d=P.study(s);
for(const [id,v] of [['apartments',calc.v.apartments],['area',calc.v.area],['gfa',calc.v.gfa],['footprint',calc.v.footprint],['commercial',0],['kz',20],['kpd',1.5],['floors',9],['need:parking',calc.c.total],['need:doo',calc.c.doo],['need:school',calc.c.school],['need:kids',calc.c.kids],['need:sport',calc.c.sport]])close(row(x,'tep',id).value,v);
A.equal(row(x,'tep','fact:green').value,0);A.equal(row(x,'tep','fact:long').value,0);A.equal(row(x,'tep','fact:short').value,0);
A.notEqual(row(x,'tep','fact:green').status,'green');
A.equal(x.scenarios.length,0);A.equal(JSON.stringify(s),before);
console.log('PASS 0.78 independently matched two-house project: all facts, parking/education, explicit zero, no scenario substitution');

const bad=clone(s);bad.gip={land:{cad:'69:99:9999999:10',land:8000,regStatus:D.NOT_SET}};bad.planning={site:{cad:'69:99:9999999:11',land:8100}};
x=F.assess(bad,{stage:'plot',intent:'confirmed'});
A.equal(row(x,'plot','cad').status,'red');A.equal(row(x,'plot','reg').status,'red');
A.equal(row(x,'plot','area').status,'red');A.equal(x.summary.status,'red');
const required=ids(x,'plot').items.filter(i=>i.status!=='green');
A.ok(required.length>3,'make the scenario expose more than three issues');
A.equal(ids(x,'plot').issues.length,3);
A.ok(!ids(x,'plot').optional.some(i=>required.some(j=>j.id===i.id)));
console.log('PASS 0.78 conflicts: distinct cadastral IDs, area disagreement, explicit no-regulation, top-three limit; browser must expose remaining required items');
