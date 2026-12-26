'use strict';
const A=require('node:assert/strict'),S=require('./dist/site82'),P=require('./dist/planning-engine'),
 E=require('./dist/economy75'),Snap=require('./dist/snapshot'),D=require('./dist/land-doc-engine');
const cad='69:99:9999999:999999999996';
const base=()=>({opt:{name:'Учебный ЖК',region:'tver',stage:'dpt',scope:'shared',contour:'lot'},shared:{land:''},houses:[{name:'Дом 1',method:'direct'}],gip:{land:{}},planning:{site:{}}});
const gp=(id=cad,date='01.01.2026',extra='')=>({name:'Учебный ГПЗУ.txt',kind:'gpzu',pages:[{page:1,text:'Градостроительный план земельного участка\nГородской округ город Тверь\n(муниципальный район или городской округ)\nКадастровый номер земельного участка: '+id+'\nПлощадь земельного участка: 14 000 м²\nДата выдачи '+date},{page:2,text:'Земельный участок расположен в территориальной зоне многоэтажной жилой застройки до 17 этажей (Ж5). Установлен градостроительный регламент.\n№ Коэффициент застройки Коэффициент плотности застройки\nЭтажность\nп/п земельного участка (Кз) земельного участка (Кпз)\n1 9 0,38 3,42\n2 10 0,30 3,00\n3 11 0,25 2,75'},{page:3,text:'4 12 0,23 2,76\n5 13 0,23 2,99\n6 14 0,23 3,22\n7 15 0,23 3,45\n8 16 0,15 2,40\n9 17 0,15 2,55\nПри строительстве многоквартирных домов с переменной этажностью. '+extra}]});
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
 A.equal(E.model(s).results[1].housingBuild,null);A.equal(row(s,'Строительство жилья'),'Нет данных');c.salesEstimateKey=E.quantities(s)[1].consentKey;
 const m=E.model(s);A.equal(m.results[1].housingBuild,m.q[1].housing*12345);
 A.notEqual(row(s,'Строительство жилья'),'Нет данных');A.equal(row(s,'Бюджет'),'Нет данных');
 for(const item of m.results[1].statusRows.filter(r=>r.key in E.scope82))
  A.equal(item.value,E.scope82[item.key]?0:null);
});

check('Document row versus effective stricter limits, with source and maxima',()=>{
 const s=ready();s.planning.site={...s.planning.site,kz:25,kpd:2.5};
 const d=P.study(s),a=S.assess(s),why=k=>a.rows.find(r=>r[0]===k)[2];
 A.deepEqual([d.kz.limit,d.kpd.limit],[25,2.5]);
 A.deepEqual([d.kz.maxArea,d.kpd.maxArea],[3500,35000]);
 A.deepEqual(limits(s),['25,00 %','2,50']);
 A.deepEqual([row(s,'Кз · по ГПЗУ'),row(s,'КПЗ · по ГПЗУ')],['30,00 %','3,00']);
 A.match(why('Кз · по ГПЗУ'),/Учебный ГПЗУ/);A.match(why('Предел Кз'),/Концепция/);
 A.match(a.status,/отличается.*Сверьте источники/);
 A.doesNotMatch(why('Предел Кз'),/соответствует|PASS/);
});
check('Missing regulation preserves entered ratios without a normative PASS',()=>{
 const s=base();s.shared.land=1000;s.gip.land={cad,regStatus:D.NOT_SET,zone:'ОПЛ'};
 s.houses=[{method:'direct',name:'Учебный',floors:5,footprint:200,gfa:1000,area:800,apartments:12}];
 const a=S.assess(s),d=P.study(s),why=k=>a.rows.find(r=>r[0]===k)[2];
 A.equal(a.status,D.NOT_SET);A.deepEqual(limits(s),none);
 A.deepEqual([row(s,'Кз · по ГПЗУ'),row(s,'КПЗ · по ГПЗУ')],none);
 A.deepEqual([row(s,'Расчётный Кз'),row(s,'Расчётный КПЗ')],['20,00 %','1,00']);
 A.match(why('Расчётный Кз'),/без оценки соответствия/);
 A.deepEqual([d.kz.limit,d.kpd.limit,d.kz.delta,d.kpd.delta],[null,null,null,null]);
 const w=require('./dist/work79-engine').assess(s);for(const r of w.metrics.filter(m=>['kz','kpd','limit:kz','limit:kpd'].includes(m.id)))A.notEqual(r.status,'green');
 delete s.gip.land.regStatus;A.deepEqual(limits(s),none);A.deepEqual([row(s,'Расчётный Кз'),row(s,'Расчётный КПЗ')],['20,00 %','1,00']);
 A.match(S.assess(s).rows.find(r=>r[0]==='Расчётный Кз')[2],/предел не подтверждён/);
 delete s.houses[0].footprint;A.equal(row(s,'Расчётный Кз'),'Нет данных');
});
check('Conflict blocks document and effective limits, not falsely a verified norm',()=>{
 const s=ready();s.shared.land++;
 A.deepEqual(limits(s),none);A.deepEqual([row(s,'Кз · по ГПЗУ'),row(s,'КПЗ · по ГПЗУ')],none);
 A.deepEqual([row(s,'Расчётный Кз'),row(s,'Расчётный КПЗ')],none);
 A.match(S.assess(s).status,/Конфликт/);
});

check('Quick import requires explicit review when municipality is absent or mismatched',()=>{
 const d=gp();d.pages[0].text=d.pages[0].text.replace('Городской округ город Тверь\n(муниципальный район или городской округ)\n','');
 A.throws(()=>S.prepare(base(),d),/муниципального профиля/);
 const confirmed=S.prepare(base(),d,msg=>/Муниципалитет в титуле не определён/.test(msg));
 A.equal(confirmed.shared.land,14000);A.deepEqual(limits(confirmed),none);A.equal(confirmed.gip.land.floorTable,undefined);
 const back=Snap.unpack(Snap.pack([{variant:'A',snapshot:confirmed}]))[0].snapshot;
 A.match(back.gip.land.provenance.land.readNotice,/Муниципалитет в титуле/);
 const wrong=gp();wrong.pages[0].text=wrong.pages[0].text.replace('Городской округ город Тверь','Калининский муниципальный округ');
 A.throws(()=>S.prepare(base(),wrong,()=>true),/Муниципалитет ГПЗУ/);
});

check('Quick import accepts drawing-only later sheet only on explicit preliminary confirmation',()=>{
 const d=gp();d.pages.push({page:4,text:'',suspect:true});
 A.throws(()=>S.prepare(base(),d),/ГПЗУ не применён/);
 const confirmed=S.prepare(base(),d,msg=>/страницах 4/.test(msg));
 A.equal(confirmed.shared.land,14000);A.ok(confirmed.gip.land.floorTable);A.match(confirmed.gip.land.provenance.land.readNotice,/страницы без пригодного текста — 4/);
 const titleBad=gp();titleBad.pages[0]={page:1,text:'',suspect:true};
 A.throws(()=>S.prepare(base(),titleBad,()=>true),/читаемый титул/);
});
