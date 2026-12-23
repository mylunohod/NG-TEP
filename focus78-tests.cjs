'use strict';
const A=require('node:assert/strict'),F=require('./dist/focus77-engine'),Q=require('./dist/quick55'),P=require('./dist/planning-engine');
const empty=()=>({opt:{region:'tver',scope:'shared',stage:'dpt',contour:'lot'},houses:[{name:'Дом',method:'direct'}],shared:{land:12000}});
const row=(a,key)=>[...a.current.items,...a.current.outputs,...a.current.optional].find(x=>x.id===key);
let s=empty();
let a=F.assess(s,{intent:'quick',stage:'tep'}),q=Q.assess(s);
for(const [id,k] of [['kz','kz'],['kpd','kpd'],['floors','fl'],['need:parking','parking'],['need:green','greenArea'],['need:school','school'],['need:doo','doo'],['need:kids','kids'],['need:sport','sport']])A.equal(row(a,id).value,q.selected[k],id);
A.equal(row(a,'kz').unit,'%');A.equal(row(a,'kpd').unit,'м²/м²');
A.notEqual(row(a,'limit:kz').status,'green');A.notEqual(row(a,'limit:kpd').status,'green');
console.log('PASS 0.78 exact short-mode KPIs match Quick55, all social/green metrics');
s=empty();s.opt.stage='pd';s.houses=[{name:'Дом A',method:'direct',apartments:100,area:6000,gfa:8500,footprint:1100,population:240,floors:10},{name:'Дом B',method:'direct',apartments:50,area:3000,gfa:4250,footprint:550,population:120,floors:12}];s.gip={land:{cad:'69:99:9999999:10',land:12000,maxKz:12,maxKpd:1}};s.planning={site:{cad:'69:99:9999999:10',land:12000}};
a=F.assess(s,{intent:'project',stage:'tep'});let d=P.study(s);
A.equal(row(a,'floors').value,12);A.equal(row(a,'kz').value,d.kz.current);A.equal(row(a,'kpd').value,d.kpd.current);
A.equal(row(a,'exceed:kz').status,'red');A.equal(row(a,'exceed:kpd').status,'red');
delete s.houses[1].floors;a=F.assess(s,{intent:'project',stage:'tep'});A.equal(row(a,'floors').value,null);
console.log('PASS 0.78 actual Kz/KPD exceed known limits and all-house floor completeness');
a=F.assess(s,{intent:'confirmed',stage:'plot'});
for(const stage of a.stages){const open=stage.items.filter(x=>x.status!=='green');A.equal(stage.issues.length+stage.remainingIssues.length,open.length);A.equal(stage.remainingIssues.filter(x=>stage.issues.some(y=>y.id===x.id)).length,0);A.ok(stage.issues.length<=3);}
console.log('PASS 0.78 remaining required items retained');
