'use strict';
const A=require('node:assert/strict'),D=require('./dist/land-doc-engine'),I=require('./dist/intake781');
const cad='69:40:0000000:987',asOf='2026-12-26',base=()=>({opt:{name:'Учебный ЖК',region:'tver',stage:'dpt',scope:'shared',contour:'lot'},shared:{land:''},houses:[{name:'Дом 1',method:'direct'}],gip:{land:{}}});
const gp=(line,qualifiers=[])=>({kind:'gpzu',name:'Учебный ГПЗУ.txt',pages:[{page:1,text:['Градостроительный план земельного участка','Городской округ город Тверь','(муниципальный район или городской округ)','Кадастровый номер земельного участка: '+cad,'Дата выдачи 01.02.2026',line,...(qualifiers[0]||[])].join('\n')},...qualifiers.slice(1).map((xs,i)=>({page:i+2,text:xs.join('\n')}))]});
const extract=d=>D.extract(d.pages,d.name,d.kind).found,fill=d=>I.autoIntake(base(),[d],{asOf}),area=d=>extract(d).filter(x=>x.key==='land');
let n=0;function test(label,fn){fn();console.log('PASS',++n,label)}
const ordinary='Площадь земельного участка: 12345 м²',rule='Максимальный процент застройки: 5 %';
for(const [name,q] of [
 ['inline',[[rule+' только для административных зданий']]],
 ['heading',[['Для административных зданий',rule]]],
 ['footnote',[[rule,'Примечание: применяется только для административных зданий']]],
 ['condition',[[rule+' при условии размещения школы']]],
 ['cancel',[[rule+' (отменено)']]],
 ['cross-page note',[[rule],['Примечание: только для административных зданий']]]
])test('B01 '+name,()=>{let d=gp(ordinary,q),r=extract(d).find(x=>x.key==='maxKz');A.ok(r?.blockedReason);A.equal(fill(d).state.shared.land,12345);A.ok(fill(d).state.gip.land.maxKz==null)});
test('B01 unqualified positive',()=>{let d=gp(ordinary,[[rule]]),r=extract(d).find(x=>x.key==='maxKz');A.ok(!r.reviewOnly&&!r.blockedReason);A.equal(+fill(d).state.gip.land.maxKz,5)});
for(const [name,line,expected] of [
 ['B02 alternatives','Площадь земельного участка: 12345 м² / 15000 м²',[12345,15000]],
 ['B02 columns','Площадь земельного участка, м²: 12345     78900',[12345,78900]],
 ['B03 incompatible units','Площадь земельного участка, га: 12345 м²',[123450000,12345]],
 ['B04 max','Площадь земельного участка: до 12345 м²',[12345]],
 ['B04 min','Площадь земельного участка: не менее 12345 м²',[12345]],
 ['B04 minus','Площадь земельного участка: −12345 м²',[]],
 ['B04 uncertainty','Площадь земельного участка: 12345 ± 5 м²',[]],
 ['B04 missing unit','Площадь земельного участка: 12345',[12345]],
])test(name,()=>{let d=gp(line),rr=area(d);A.deepEqual(rr.map(x=>x.value),expected);A.ok(rr.every(x=>x.blockedReason&&x.reviewOnly));A.ok(!fill(d).state.shared.land);A.ok(!D.defaultSelection(rr,{}).length);});
for(const [name,line] of [['square metres',ordinary],['hectares','Площадь земельного участка: 1,2345 га'],['table pipe','Площадь земельного участка: 12345 м² |']])test('positive '+name,()=>{let d=gp(line),rr=area(d);A.equal(rr.length,1);A.equal(rr[0].value,12345);A.ok(!rr[0].blockedReason);A.equal(fill(d).state.shared.land,12345)});
test('uncertainty literal retained only as warning, not candidate',()=>{let d=gp('Площадь земельного участка: 12345 ± 5 м²');A.equal(area(d).length,0);A.ok(D.extract(d.pages,d.name,d.kind).warnings.some(w=>w.includes('12345 ± 5')))});
for(const t of ['-100','−100','+100','±100','12000 ± 50'])test('oracle signed '+t,()=>{let r=D.extract([{page:1,text:'Площадь земельного участка: '+t+' м²'}],'s','gpzu');A.equal(r.found.length,0);A.ok(r.warnings.some(w=>w.includes('площадь ЗУ')))});

for(const t of ['- 100','− 100','– 100','— 100'])test('explicit colon then spaced sign '+t,()=>{let r=D.extract([{page:1,text:'Площадь земельного участка: '+t+' м²'}],'s','gpzu');A.equal(r.found.length,0);A.ok(r.warnings.some(w=>w.includes('площадь ЗУ')))});
test('unambiguous bare dash heading separator',()=>A.equal(area(gp('Площадь земельного участка - 12345 м²'))[0].value,12345));
test('declared unit and colon then negative',()=>A.equal(area(gp('Площадь земельного участка, м²: - 100')).length,0));
