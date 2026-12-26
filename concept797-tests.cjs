'use strict';
const A=require('node:assert/strict'),E=require('./dist/concept796-engine'),U=require('./dist/concept796'),L=require('./dist/layout75'),G=require('./dist/map-engine'),R=require('./dist/review34-engine'),Z=require('./dist/zone57'),P=require('./dist/planning-engine'),Econ=require('./dist/economy75');
const clone=x=>JSON.parse(JSON.stringify(x));
// Entirely synthetic fixture: artificial parcel, sample text and toy numeric rate.
const cadastral='69:99:9999999:987',marker='Учебная карта альфа',sampleSource='Учебная ставка бета',rate=17.25;
const map={cad:cadastral,source:marker,origin:null,region:'tver',polys:[[L.rect(100000,500000,120,100)]],zones:[{name:'Учебная зона гамма',kind:'zouit',mode:'foot',polys:[[L.rect(100000,500000,15,100)]]}],opt:{...G.defaults,setback:3,kz:25,limit:10},coverageIncomplete:true};
const s={opt:{name:'Обезличенный проект',region:'tver',scope:'shared',contour:'lot',stage:'pd'},shared:{land:12000},houses:[{name:'Дом 1',method:'direct'}],gip:{land:{cad:cadastral,land:12000}},planning:{site:{cad:cadastral}},gip:{land:{cad:cadastral,land:12000},normative:{quick:{passportMode:'concept',passportCase:'1'}}}};
let n=0;function test(label,fn){fn();console.log('PASS',++n,label)}
test('No geometry, norm, proof: all shown separately; no synthetic map substituted',()=>{
 const d=E.diagnostics(s,E.defaultInput);A(!d.ready);A(!d.preview);for(const id of ['map','norms','parameters'])A.equal(d.rows.find(r=>r.id===id).ok,false,id);
 A.match(d.rows.find(r=>r.id==='norms').detail,/Кз.*КПЗ.*этажность/);A.throws(()=>E.build(s,E.defaultInput),/карта/i);
});
test('Take chosen goals incl exact floors, no fabricated MGN or count, no project mutations',()=>{
 const before=JSON.stringify(s),r=P.study(s).selected;A.equal(r.fl,10);const q=E.takeGoals(s,{...E.defaultInput,count:9,mgn:3,other:'',confirmed:true});
 A(q.available);A.equal(q.input.floors,r.fl);A.equal(q.input.parking,r.surface);A.equal(q.input.green,Math.round(r.greenArea*100)/100);A.equal(q.input.count,9);A.equal(q.input.mgn,3);A.equal(q.input.other,'');A.equal(q.input.confirmed,false);A.equal(q.input.proof,'');A.equal(JSON.stringify(s),before);
});
test('Actual boundary preview even if coverage incomplete; no free area or building; real build remains blocked',()=>{
 const x=clone(s);x.maps30=[clone(map)];const d=E.diagnostics(x,E.demoInput);A(d.preview?.preview);A.deepEqual(d.preview.boundary,map.polys);A.equal(d.preview.free.length,0);A.equal(d.preview.objects.length,0);A.equal(d.preview.zones.length,0);A(!d.ready);A.match(d.rows.find(r=>r.id==='map').detail,/Граница известна/);A.throws(()=>E.build(x,E.demoInput),/сверенная карта/i);
 const svg=U.svgMarkup(d.preview);A.match(svg,/data-c796-preview/);A.match(svg,/справочный просмотр/);A(!svg.includes('data-c796-object="building'));
 for(const change of [x=>x.shared.land=14000,x=>x.gip.land.cad='69:99:9999999:986',x=>x.maps30[0].source='Учебный контур',x=>x.maps30.push(clone(map)),x=>x.opt.contour='quarter']){const bad=clone(x);change(bad);A.equal(E.diagnostics(bad,E.defaultInput).preview,null)}
});
function verified(){
 let x=clone(s);x.maps30=[{...clone(map),coverageIncomplete:false}];x.review34={sources:[],layers:'reviewed',useGeometry:true,layerProof:'Внутреннее основание',geometryContext:R.context(x)};
 x.maps30[0]=Z.decide(x.maps30[0],0,{status:'ban',scope:'building',confirmed:true,doc:'Учебное основание дельта',date:'2025-01-01',clause:'Раздел условный',note:'Учебный запрет'},{context:Z.projectContext(x)});x.review34.geometryStamp=R.mapStamp(x.maps30[0]);
 for(const [key,value] of [['kz','25'],['kpd','1.5'],['floors','7'],['vri','yes']])x.review34.sources.push({key,value,doc:'Учебное основание дельта',edition:'Дата условна',clause:'Раздел условный',scope:'Учебная применимость',decision:'applies',context:R.context(x)});
 return x;
}
test('Checklist matches strict build after map and normative review; wrong floor precisely rejected',()=>{
 const x=verified();let d=E.diagnostics(x,E.demoInput);A(d.ready,JSON.stringify(d.rows));A(E.build(x,E.demoInput).result.variants.length);
 d=E.diagnostics(x,{...E.demoInput,floors:20});A(!d.ready);A.match(d.rows.find(r=>r.id==='input').detail,/Этажность/);
});
test('Budget causes differ, common reviewed rate only; formula uses estimated apartment area, not confirmed sales',()=>{
 const x=verified();A.match(E.budgetStatus(x).reason,/Нужны ставки/);const c={buildBasis:'realizable',realizableRate:rate,realizableSource:sampleSource,coverage:{land:false}};
 x.economy75={cases:[c,c,c],basis:Econ.model(x).b};A.match(E.budgetStatus(x).reason,/не сверены/);
 x.economy75.reviewedAt='2026-01-01T00:00:00Z';A.match(E.budgetStatus(x).reason,/явно разрешить/);x.economy75.sensitivityKey=Econ.quantities(x)[0].sensitivityKey;A(E.budgetStatus(x).basis);x.economy75.cases[1]={...c,realizableRate:rate+1};A.match(E.budgetStatus(x).reason,/различаются/);
 x.economy75.cases[1]={...c,realizableSource:''};A.match(E.budgetStatus(x).reason,/источники/);
 x.economy75.cases[1]=c;const plan=E.build(x,E.demoInput);const scene=E.scene(plan),m=scene.metrics.find(z=>z.id==='budget:housing');A.equal(m.label,'Оценка жилья по площади квартир');A(Math.abs(m.value-plan.result.variants[0].sold*rate)<1e-5);A.match(m.detail,/Не полная себестоимость/);A.equal(scene.metrics.find(m=>m.id==='sales').value,null);
 A.match(E.budgetStatus(x,true).reason,/Учебный пример/);
});
test('Discussion exports have only relative geometry and metrics, never rate, source, identities or internal proof',()=>{
 const x=verified(),c={buildBasis:'realizable',realizableRate:rate,realizableSource:sampleSource,coverage:{land:false}};x.economy75={cases:[c,c,c],basis:Econ.model(x).b,reviewedAt:'2026-01-01T00:00:00Z'};
 x.economy75.sensitivityKey=Econ.quantities(x)[0].sensitivityKey;const p=E.build(x,E.demoInput),full=JSON.stringify(E.exportDraft(p)),payload=E.exportShare(p),safe=JSON.stringify(payload),svg=U.svgMarkup(E.shareScene(E.scene(p)),{exported:true});
 A(full.includes(sampleSource)&&full.includes(marker)&&full.includes('Учебное основание дельта')&&full.includes(String(rate))&&full.includes('100000'));
 for(const bad of [sampleSource,marker,'Учебная зона гамма','Учебное основание дельта',String(rate),cadastral,'100000','500000','budget:housing','realizableSource','reviewedAt','normativeEvidence','tableSource']){A(!safe.includes(bad),bad);A(!svg.includes(bad),bad)}
 A.equal(payload.scenes.length,p.result.variants.length);A.equal(payload.scenes[0].bounds.minX,0);A.equal(payload.scenes[0].bounds.maxX,120);A.equal(payload.scenes[0].boundary[0][0][0][0],0);A(payload.scenes[0].objects.length>0);
});
function historical(){
 const I=require('./dist/intake781'),x=clone(s),cad=cadastral;
 const gp={name:'Учебный ГПЗУ.txt',kind:'gpzu',pages:[{page:1,text:'Градостроительный план земельного участка\nГородской округ город Тверь\n(муниципальный район или городской округ)\nКадастровый номер земельного участка: '+cad+'\nПлощадь земельного участка: 12 000 м²\nДата выдачи 01.01.2026'},{page:2,text:'Земельный участок расположен в территориальной зоне многоэтажной жилой застройки до 17 этажей (Ж5). Установлен градостроительный регламент.\n№ Коэффициент застройки Коэффициент плотности застройки\nЭтажность\nп/п земельного участка (Кз) земельного участка (Кпз)\n1 9 0,38 3,42\n2 10 0,30 3,00\n3 11 0,25 2,75\n4 12 0,23 2,76\n5 13 0,23 2,99\n6 14 0,23 3,22\n7 15 0,23 3,45\n8 16 0,15 2,40\n9 17 0,15 2,55\nПри строительстве многоквартирных домов с переменной этажностью.'}]};
 const a=I.autoGpzu(x,[gp]).state;A(a.gip.land.gpzu);const p=clone(map);
 const placement=[[L.rect(100010,500010,100,80)]];
 p.zones=[{kind:'pzz',mode:'check',name:'Историческая зона ОКС',polys:placement},{kind:'zouit',mode:'check',name:'Известное ограничение',polys:[[L.rect(100030,500020,10,10)]]}];
 p.gpzu797={kind:'gpzu-coordinate-preview',declaredArea:12000,coordinateArea:12000,doc:a.gip.land.gpzu,parcelPage:1,placementPage:2,placementPolys:placement,axis:'Y/X',historical:true,stamp:''};
 stampHistorical(p);a.maps30=[p];return a;
}
function stampHistorical(p){const m=p.gpzu797;m.stamp=JSON.stringify([p.cad,p.region,p.polys,m.declaredArea,m.placementPolys,m.doc,m.parcelPage,m.placementPage]);}
test('Conditional GPZU mode independently gates historical coordinates + bound exact normative row, never verifies map',()=>{
 const x=historical(),before=JSON.stringify(x),goals=E.takeGoals(x,E.defaultInput),a={...E.demoInput,...goals.input,proof:'Эскизные габариты, контроль',confirmed:true,parking:12,green:450,kids:120,sport:100,mgn:1,other:0,count:3};
 A.equal(a.floors,10);const diagnostics=E.diagnostics(x,a);A(diagnostics.historical.available&&diagnostics.historical.ready,diagnostics.historical.reason);A(!diagnostics.ready);A.throws(()=>E.build(x,a),/сверенная карта/i);
 const p=E.build(x,a,{conditional:true}),C=require('./dist/vendor/clip'),m=x.maps30[0],placement=m.gpzu797.placementPolys;A(p.conditional&&p.result.variants.length);A(E.valid(p,x));
 for(let i=0;i<p.result.variants.length;i++){const scene=E.scene(p,i);A(scene.conditional);A.match(scene.warnings[0],/не сверены/);A(scene.metrics.find(m=>m.id==='kzLimit').value===30);A(scene.metrics.find(m=>m.id==='kpdLimit').value===3);A(scene.metrics.find(m=>m.id==='free').value<=8000-100+1e-5);for(const o of scene.objects)for(const r of o.parts){const poly=[L.rect(r.x,r.y,r.w,r.h)];A(L.area(C.difference(poly,m.polys))<1e-5);A(L.area(C.difference(poly,placement))<1e-5);A(L.area(C.intersection(poly,m.zones[1].polys))<1e-5)}}A.equal(JSON.stringify(x),before);A.throws(()=>E.editBuilding(p,0,0,{dx:1}),/сверки карты/);A(E.exportShare(p).conditional);
});
test('Historical failures: no placement, foreign doc, altered coords, wrong floor, unbound normative table or prohibited use reject',()=>{
 const x=historical(),a={...E.demoInput,...E.takeGoals(x,E.demoInput).input,proof:'Эскизные габариты',confirmed:true};
 const changes=[x=>{x.maps30[0].gpzu797.placementPolys=null;x.maps30[0].gpzu797.placementPage=null;stampHistorical(x.maps30[0]);},x=>{x.maps30[0].gpzu797.doc='Другой ГПЗУ';stampHistorical(x.maps30[0]);},x=>x.maps30[0].polys[0][0][0][0]+=1,x=>{delete x.gip.land.provenance.floorTable;},x=>{x.gip.land.vri='prohibited';}];
 for(const change of changes){const y=clone(x);change(y);A.throws(()=>E.build(y,a,{conditional:true}));A(!E.diagnostics(y,a).historical.ready)}
 A.throws(()=>E.build(x,{...a,floors:14},{conditional:true}),/сценарий ТЭП/);
});
console.log(n+' groups passed');
