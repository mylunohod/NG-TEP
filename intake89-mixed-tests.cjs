'use strict';
const A=require('node:assert/strict'),I=require('./dist/intake781'),S=require('./dist/snapshot');
const cad='69:40:0000000:53',asOf='2026-12-25';
const base=()=>({opt:{name:'Учебный ЖК',region:'tver',stage:'dpt',scope:'shared',contour:'lot'},shared:{land:''},houses:[{name:'Дом 1',method:'direct'}],gip:{land:{}}});
const file=(name,kind,text)=>({name,kind,pages:[{page:1,text}]});
const gp=file('ГПЗУ тест.txt','gpzu','Градостроительный план земельного участка\nГородской округ: Тверь\nГПЗУ № ТЕСТ-1\nКадастровый номер земельного участка: '+cad+'\nПлощадь земельного участка: 10000 м²\nДата выдачи 01.02.2026\nТерриториальная зона: Ж5\nМаксимальный процент застройки: 30 %\nПредельный коэффициент плотности застройки: 3\nПредельная высота: 40 м');
const pz=file('ПЗЗ тест.txt','pzz','Правила землепользования и застройки\nГородской округ: Тверь\nДействует с 01.01.2026\nТерриториальная зона: Ж5\nМаксимальный процент застройки: 30 %\nПредельный коэффициент плотности застройки: 3');
const change=(d,a,b)=>({...d,pages:d.pages.map(p=>({...p,text:p.text.replace(a,b)}))}),r=(d)=>I.autoMixed89(base(),d,{asOf});
let n=0;function test(label,fn){fn();console.log('PASS',++n,label)}
let a=r([gp,pz]);
test('matching GPZU+PZZ auto-fill, with original source and explicit corroboration',()=>{A.equal(a.state.shared.land,10000,a.reason);A.equal(+a.state.gip.land.maxKz,30);A.equal(+a.state.gip.land.maxKpd,3);A.equal(a.state.gip.land.maxHeight,undefined);A.equal(a.state.gip.land.cad,cad);A.ok(a.state.gip.land.provenance.maxKz.readNotice.includes('ПЗЗ тест.txt, стр. 1'));A.ok(a.state.gip.land.provenance.maxKz.sources.every(z=>z.kind==='gpzu'));});
test('round trip older snapshot and new snapshot, no required schema extension',()=>{let before=base(),old=S.unpack(S.pack([{variant:'A',snapshot:before}]))[0].snapshot;A.equal(old.shared.land,'');let back=S.unpack(S.pack([{variant:'A',snapshot:a.state}]))[0].snapshot;A.equal(+back.gip.land.maxKz,30);A.ok(back.gip.land.provenance.maxKz.readNotice.includes('ПЗЗ тест.txt'));A.equal(I.autoMixed89(back,[gp,pz],{asOf}).affected.length,0);});
test('legacy API retains manual gate',()=>A.equal(I.autoIntake(base(),[gp,pz],{asOf}).affected.length,0));
for(const [label,docs] of [
 ['mismatch limit',[gp,change(pz,'30 %','25 %')]],
 ['mismatch municipality',[gp,change(pz,'Тверь','Калининский муниципальный округ')]],
 ['mismatch zone',[gp,change(pz,'Ж5','Ж4')]],
 ['later PZZ than GPZU',[gp,change(pz,'01.01.2026','02.02.2026')]],
 ['date edition only',[gp,change(pz,'Действует с','Редакция от')]],
 ['OCR',[gp,{...pz,pages:pz.pages.map(p=>({...p,ocr:true}))}]],
 ['cancelled source',[gp,change(pz,'Действует с','Утратил силу; действует с')]],
 ['two PZZ',[gp,pz,pz]],
 ['PZZ only',[pz]],
 ['foreign GPZU',[change(gp,cad,'69:40:0000000:99'),pz,{...file('ЕГРН.txt','egrn','Выписка из Единого государственного реестра недвижимости\nКадастровый номер: '+cad+'\nПлощадь земельного участка: 10000 м²')}]],
 ])test(label+' leaves whole state unchanged',()=>{let s=base(),before=JSON.stringify(s),a=I.autoMixed89(s,docs,{asOf});A.equal(a.affected.length,0,a.reason);A.equal(JSON.stringify(a.state),before);A.equal(JSON.stringify(s),before);});
test('PZZ-only limit not adopted',()=>{const p=change(pz,'Предельный коэффициент плотности застройки: 3','Предельный коэффициент плотности застройки: 3\nМаксимальное количество этажей: 10');let a=r([gp,p]);A.equal(a.state.gip.land.maxFloors,undefined);A.equal(a.state.shared.land,10000);});
test('qualified limit stays absent even with matching value elsewhere',()=>{let p=change(pz,'30 %','30 % только для административных зданий');let a=r([gp,p]);A.equal(a.state.gip.land.maxKz,undefined);A.equal(+a.state.gip.land.maxKpd,3);});
for(const [label,docs] of [
 ['two explicit same-value zones',[gp,change(pz,'Предельный коэффициент плотности застройки: 3','Предельный коэффициент плотности застройки: 3\nТерриториальная зона: Ж4\nМаксимальный процент застройки: 30 %\nПредельный коэффициент плотности застройки: 3')]],
 ['second uncaptured heading same values',[gp,change(pz,'Максимальный процент застройки: 30 %','Ж4 — Зона жилой застройки\nМаксимальный процент застройки: 30 %')]],
 ['second uncaptured heading other page',[gp,{...pz,pages:[pz.pages[0],{page:2,text:'ОД1 — Общественно-деловая зона\nМаксимальный процент застройки: 30 %\nПредельный коэффициент плотности застройки: 3'}]}]],
 ['second raw zone missing from layout',[gp,{...pz,pages:[{...pz.pages[0],layout:pz.pages[0].text,text:pz.pages[0].text+'\nЖ4 — Зона\nМаксимальный процент застройки: 30 %'}]}]],
 ['multiple zone codes in heading',[gp,change(pz,'Территориальная зона: Ж5','Территориальная зона: Ж5 / Ж4')]],
 ['published only',[gp,change(pz,'Действует с','Опубликовано')]],
 ['signed only',[gp,change(pz,'Действует с','Подписано')]],
 ['missing effective date',[gp,change(pz,'Действует с 01.01.2026\n','')]],
 ['additional unresolved effective date',[gp,change(pz,'Действует с 01.01.2026','Действует с 01.01.2026\nВступает в силу после опубликования')]],
 ['second different effective date in raw',[gp,{...pz,pages:[{...pz.pages[0],layout:pz.pages[0].text,text:pz.pages[0].text+'\nДействует с 01.03.2026'}]}]],
 ['effective date ambiguous range',[gp,change(pz,'Действует с 01.01.2026','Действует с 01.01.2026 или 01.03.2026')]],
 ['foreign cadastral reference in PZZ',[gp,{...pz,pages:[{...pz.pages[0],text:pz.pages[0].text+'\nКадастровый номер: 69:40:0000000:99'}]}]],
])test(label+' leaves whole state unchanged',()=>{let s=base(),before=JSON.stringify(s),a=I.autoMixed89(s,docs,{asOf});A.equal(a.affected.length,0,a.reason);A.equal(JSON.stringify(a.state),before);A.equal(JSON.stringify(s),before);});
test('date of publication/signing is distinct but exact effective date controls',()=>{let p=change(pz,'Действует с 01.01.2026','Дата подписания: 20.12.2025\nОпубликовано: 25.12.2025\nДействует с 01.01.2026');let a=r([gp,p]);A.equal(a.state.shared.land,10000,a.reason);A.ok(a.state.gip.land.provenance.maxKz.readNotice.includes('2026-01-01'));});

test('lowercase additional zone heading not accepted',()=>A.equal(r([gp,change(pz,'Максимальный процент застройки: 30 %','ж4 — Соседняя\nМаксимальный процент застройки: 30 %')]).affected.length,0));
test('limits before the zone heading are not incorrectly corroborated',()=>{let p=change(pz,'Территориальная зона: Ж5\nМаксимальный процент застройки: 30 %\nПредельный коэффициент плотности застройки: 3','Максимальный процент застройки: 30 %\nПредельный коэффициент плотности застройки: 3\nТерриториальная зона: Ж5');A.equal(r([gp,p]).affected.length,0);});
