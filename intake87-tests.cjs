const A=require('node:assert/strict'),I=require('./dist/intake781');
const cad='69:40:0000000:53',base={opt:{name:'Учебный',region:'tver',stage:'pd',scope:'shared',contour:'lot'},shared:{land:14000},houses:[{name:'Дом 1',method:'direct'}],gip:{land:{cad,land:14000}}},asOf='2026-12-26';
const doc=(municipality,date)=>({name:'ГПЗУ учебный.pdf',ext:'pdf',kind:'gpzu',pages:[{page:1,text:'Градостроительный план земельного участка\nГПЗУ № РФ-69-3-17-3-01-2026-0927\n'+municipality+'\nКадастровый номер земельного участка: '+cad+'\nПлощадь земельного участка: 14000 м²\nДата выдачи '+date+'\nМаксимальный процент застройки: 30 %'}]});
const plan=d=>I.plan(base,[d],{house:0,asOf}),status=(p,k)=>p.rows.find(r=>r.id==='land:'+k)?.status;
const valid=doc('Городской округ: Тверь','01.01.2026');
let p=plan(valid);A.equal(status(p,'land'),'candidate');A.equal(status(p,'cad'),'candidate');A.equal(status(p,'maxKz'),'candidate');
const next=I.applyPlan(base,[valid],{house:0,asOf},['land:land'],p.stamp).state;
A.equal(next.shared.land,14000);A.equal(next.gip.land.provenance.land.sources[0].page,1);A.equal(next.gip.land.provenance.land.autoRead,undefined);
const prelim=structuredClone(next);prelim.gip.land.provenance.land.autoRead=true;
let manual=I.plan(prelim,[valid],{house:0,asOf});A.equal(status(manual,'land'),'candidate');
const confirmed=I.applyPlan(prelim,[valid],{house:0,asOf},['land:land'],manual.stamp).state;
A.equal(confirmed.gip.land.provenance.land.autoRead,undefined);
A.equal(confirmed.gip.land.provenance.land.sources.length,1);
A.notEqual(I.plan(next,[valid],{house:0,asOf}).rows.find(r=>r.id==='land:land').status,'candidate');
for(const [m,d] of [['','01.01.2026'],['Городской округ: Тверь','01.01.2021'],['Городской округ: Тверь','неизвестно']]){
 p=plan(doc(m,d));A.notEqual(status(p,'maxKz'),'candidate');A.equal(status(p,'land'),'candidate');
}
for(const [m,d] of [['Городской округ: Калининский','01.01.2026'],['Городской округ: Тверь','01.01.2099']]){
 p=plan(doc(m,d));A.equal(p.rows.filter(r=>r.status==='candidate').length,0);
}
const empty={...base,gip:{land:{}},planning:{site:{cad}}};p=I.plan(empty,[valid],{house:0,asOf});const v=I.applyPlan(empty,[valid],{house:0,asOf},['land:land'],p.stamp).state;
A.equal(v.gip.land.cad,cad);A.equal(v.gip.land.land,14000);
console.log('PASS intake87: evidence binding, same value, no duplicate, municipality/date gates, identity auto-link');
