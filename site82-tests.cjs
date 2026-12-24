'use strict';
const A=require('node:assert/strict'),S=require('./dist/site82'),P=require('./dist/planning-engine'),
 E=require('./dist/economy75'),Snap=require('./dist/snapshot'),D=require('./dist/land-doc-engine');
const cad='69:99:9999999:999999999996';
const base=()=>({opt:{name:'Учебный ЖК',region:'tver',stage:'dpt',scope:'shared',contour:'lot'},shared:{land:''},houses:[{name:'Дом 1',method:'direct'}],gip:{land:{}},planning:{site:{}}});
const gp=(id=cad,date='01.01.2026',extra='')=>({name:'Учебный ГПЗУ.txt',kind:'gpzu',pages:[{page:1,text:'Градостроительный план земельного участка\nКадастровый номер земельного участка: '+id+'\nПлощадь земельного участка: 14 000 м²\nДата выдачи '+date},{page:2,text:'Земельный участок расположен в территориальной зоне многоэтажной жилой застройки до 17 этажей (Ж5). Установлен градостроительный регламент.\n№ Коэффициент застройки Коэффициент плотности застройки\nЭтажность\nп/п земельного участка (Кз) земельного участка (Кпз)\n1 9 0,38 3,42\n2 10 0,30 3,00\n3 11 0,25 2,75'},{page:3,text:'4 12 0,23 2,76\n5 13 0,23 2,99\n6 14 0,23 3,22\n7 15 0,23 3,45\n8 16 0,15 2,40\n9 17 0,15 2,55\nПри строительстве многоквартирных домов с переменной этажностью. '+extra}]});
const ready=()=>S.prepare(base(),gp()),row=(s,k)=>S.assess(s).rows.find(r=>r[0]===k)[1];
const limits=s=>[row(s,'Предел Кз'),row(s,'Предел КПЗ')];
const none=['Нет данных','Нет данных'];
function check(title,fn){fn();console.log('PASS',title)}
check('Exact document rows and reload',()=>{
 const s=ready();
 A.deepEqual(limits(s),['30,00 %','3,00']);
 s.gip.normative={quick:{passportMode:'concept',passportCase:'2'}};
 const restored=Snap.unpack(Snap.pack([{variant:'A',snapshot:s}]))[0].snapshot;
 A.deepEqual(limits(restored),['23,00 %','3,22']);
 A.equal(S.assess(restored).nets.length,8);
 A.notEqual(row(restored,'Расчётный Кз'),row(restored,'Предел Кз'));
});
check('Missing, conflicting and changed scope',()=>{
 A.deepEqual(limits(base()),none);
 for(const change of [s=>s.opt.region='batino',s=>s.gip.land.cad='69:99:9999999:999999999995',
  s=>s.shared.land++,s=>s.gip.land.vri='prohibited',s=>s.planning.site.zone='Ж6',s=>s.gip.land.regStatus=D.NOT_SET]){
  const s=ready();change(s);A.deepEqual(limits(s),none,String(change));
 }
 const s=ready();s.houses=[10,14].map(floors=>({method:'direct',name:'Тест',floors,area:5000,gfa:6000,footprint:600}));
 A.deepEqual(limits(s),none);
});
check('Historical, OCR, invalid date, wrong KN and duplicate area',()=>{
 const old=gp(cad,'01.01.2020');
 A.throws(()=>S.prepare(base(),old),/Исторический/);
 A.deepEqual(limits(S.prepare(base(),old,()=>true)),none);
 const doc=gp();doc.pages[1].ocr=true;A.throws(()=>S.inspect(doc),/OCR/);
 A.throws(()=>S.inspect(gp(cad,'31.02.2026')));
 const s=base();s.gip.land.cad='69:99:9999999:999999999995';
 A.throws(()=>S.prepare(s,gp()),/номер/);
 const bad=gp();bad.pages[0].text+='\nПлощадь земельного участка: 15 000 м²';A.throws(()=>S.prepare(base(),bad));
});
check('No extrapolation or invalid percentages',()=>{
 for(const invalid of ['10 эт.: Кз 101%, КПЗ 3','0 эт.: Кз 23%, КПЗ 3','10 эт.: Кз 23%, КПЗ 0'])A.deepEqual(D.floorLimits(invalid),[]);
 const s=ready();P.editCase(s,1,'floors',8);A.deepEqual(limits(s),none);
});
check('Cost source, separate items, no invented budget or repeated multiplier',()=>{
 const s=ready();s.economy75=E.blank();
 const c=s.economy75.cases[1];Object.assign(c,{coverage:{...E.scope82},buildBasis:'realizable',realizableRate:12345});
 A.equal(row(s,'Строительство жилья'),'Нет данных');
 c.realizableSource='Учебный расчёт 01.01.2026';
 const m=E.model(s);A.equal(m.results[1].housingBuild,m.q[1].housing*12345);
 A.notEqual(row(s,'Строительство жилья'),'Нет данных');A.equal(row(s,'Бюджет'),'Нет данных');
 for(const item of m.results[1].statusRows.filter(r=>r.key in E.scope82))
  A.equal(item.value,E.scope82[item.key]?0:null);
});
