'use strict';
const S=require('./dist/concept85'),Q=require('./dist/quarter800-engine'),A=require('node:assert/strict'),E=require('./dist/concept796-engine'),U=require('./dist/concept796'),L=require('./dist/layout75'),G=require('./dist/map-engine'),R=require('./dist/review34-engine'),Z=require('./dist/zone57'),P=require('./dist/planning-engine'),Econ=require('./dist/economy75');
const clone=x=>JSON.parse(JSON.stringify(x));
// Independent 0.85 scenario snapshot audit. Entirely synthetic fixture: artificial parcel and toy numeric rate.
const cadastral='69:99:9999999:987',marker='Учебная карта альфа',sampleSource='Учебная ставка бета',rate=17.25;
const map={cad:cadastral,source:marker,origin:null,region:'tver',polys:[[L.rect(100000,500000,120,100)]],zones:[{name:'Учебная зона гамма',kind:'zouit',mode:'foot',polys:[[L.rect(100000,500000,15,100)]]}],opt:{...G.defaults,setback:3,kz:25,limit:10},coverageIncomplete:true};
const s={opt:{name:'Обезличенный проект',region:'tver',scope:'shared',contour:'lot',stage:'pd'},shared:{land:12000},houses:[{name:'Дом 1',method:'direct'}],gip:{land:{cad:cadastral,land:12000}},planning:{site:{cad:cadastral}},gip:{land:{cad:cadastral,land:12000},normative:{quick:{passportMode:'concept',passportCase:'1'}}}};
let n=0;function test(label,fn){fn();console.log('PASS',++n,label)}
function verified(){
 let x=clone(s);x.maps30=[{...clone(map),coverageIncomplete:false}];x.review34={sources:[],layers:'reviewed',useGeometry:true,layerProof:'Внутреннее основание',geometryContext:R.context(x)};
 x.maps30[0]=Z.decide(x.maps30[0],0,{status:'ban',scope:'building',confirmed:true,doc:'Учебное основание дельта',date:'2025-01-01',clause:'Раздел условный',note:'Учебный запрет'},{context:Z.projectContext(x)});x.review34.geometryStamp=R.mapStamp(x.maps30[0]);
 for(const [key,value] of [['kz','25'],['kpd','1.5'],['floors','7'],['vri','yes']])x.review34.sources.push({key,value,doc:'Учебное основание дельта',edition:'Дата условна',clause:'Раздел условный',scope:'Учебная применимость',decision:'applies',context:R.context(x)});
 return x;
}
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
const snap=JSON.stringify,near=(a,b,e=1e-6)=>A.ok(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=e,`${a} != ${b}`);
const metric=(scene,id)=>scene.metrics.find(z=>z.id===id)?.value??null;
const calcGross=s=>s.objects.filter(z=>z.kind==='building').reduce((n,b)=>n+b.parts.reduce((sum,r)=>sum+r.w*r.h,0)*b.floors,0);
const calcFootprint=s=>s.objects.filter(z=>z.kind==='building').flatMap(z=>z.parts).reduce((n,r)=>n+r.w*r.h,0);
const config=(x,waterProfile='short')=>{
 x.gip.normative.quick={...x.gip.normative.quick,waterProfile,stove:'gas',population:'estimate',analog:'yes',heatRate:'89',commerceRate:'0.29'};
 // Deliberately absurd unrelated existing-house and TU/profile values. No scenario output may take these as engineering demand.
 x.gip.normative.entries=[{name:'Исходный дом',people:987654,apartments:12345,tuElec:4321987,projectWater:1234567,hotPower:543219}];
 x.gip.normative.limits={elec:4321987,waterAll:1234567};
 x.houses=[{name:'Исходный дом',method:'direct',apartments:12345,population:987654,area:777777,sales:666666,gfa:888888,footprint:555555,commercial:444444,floors:17}];
 x.rso32={profiles:[{label:'Исходные ТУ',scope:'project',systems:{power:{mode:'manual',p:4321987,tu:7654321,basis:'Маркер старых ТУ'},water:{mode:'manual',q:1234567,basis:'Маркер старых ТУ'}}}],active:0};
 if(x.review34){x.maps30[0]=Z.decide(x.maps30[0],0,{status:'ban',scope:'building',confirmed:true,doc:'Учебное основание дельта',date:'2025-01-01',clause:'Раздел условный',note:'Учебный запрет'},{context:Z.projectContext(x)});x.review34.geometryStamp=R.mapStamp(x.maps30[0]);}
 return x;
};
function economy(x,which='common'){
 const c={buildBasis:'realizable',realizableRate:rate,realizableSource:sampleSource,coverage:{...Econ.scope82},landCost:98765432,rsoFee:12345678,marketingExpense:87654321,commercialBuild:45678912};
 x.economy75={cases:[clone(c),clone(c),clone(c)],basis:null,reviewedAt:'2026-01-01T00:00:00Z'};
 x.economy75.basis=Econ.model(x).b;x.economy75.sensitivityKey=Econ.quantities(x)[0].sensitivityKey;
 if(which==='different')x.economy75.cases[1].realizableRate+=10;
 else if(which==='stale')x.economy75.basis='устарело';
 return x;
}
function questionSourceCheck(obj){
 const all=snap(obj);
 for(const sentinel of ['98765432','12345678','87654321','45678912','987654','4321987','7654321','1234567','543219','Маркер старых ТУ'])A(!all.includes(sentinel),'Snapshot unexpectedly copies '+sentinel);
}
function verifyQuantities(snapshot,plan,engine){
 A.equal(snapshot.kind,'ng-tep-concept85');
 A.equal(snapshot.scenarios.length,plan.result.variants.length);
 A(Object.isFrozen(snapshot)&&Object.isFrozen(snapshot.scenarios));
 for(const [i,t] of snapshot.scenarios.entries()){
  const scene=engine.scene(plan,i),q=t.quantities;
  A.equal(t.index,i);
  near(q.land,metric(scene,'land'));near(q.footprint,calcFootprint(scene));near(q.gfa,calcGross(scene));
  for(const id of ['housing','apartments','people','commercial','parking','green'])A.equal(q[id],metric(scene,id),id);
  A.equal(q.sales,null);
  questionSourceCheck(t);
 }
}
const eng=(t,id)=>t.engineering.find(r=>r.id===id);
const prelim=(snapshot)=>{
 A.equal(snapshot.preliminary,true);
 A(snapshot.warnings.some(w=>/не подтвержден|не измен|не перенес/.test(w)));
 for(const t of snapshot.scenarios){
  A(t.engineering.every(r=>['unknown','preliminary'].includes(r.status)));
  A(Object.values(t.metrics).every(m=>['unknown','preliminary','deficit'].includes(m.status)));
  const full=t.engineering.filter(r=>r.id.startsWith('rso:'));
  A.equal(full.length,8);A(full.every(r=>r.value===null&&r.status==='unknown'));
  A.equal(t.cost.fullCost,null);A.equal(t.quantities.sales,null);
 }
};
test('real quarter snapshot uses actual mixed dimensions, all variants, common engineering rates and source immutability',()=>{
 const x=economy(config(verified())),a={...Q.demoInput,networkMode:'expanded',searchModes:'compare',secondaryWidth:8,secondaryDepth:18,parking:45},x0=snap(x),a0=snap(a),p=Q.build(x,a);
 A(p.result.variants.length>=2);
 const p0=snap(p),z=S.build(p,x,{quarter:true,index:1});
 verifyQuantities(z,p,Q);prelim(z);A.equal(z.selected,1);A.equal(z.demo,false);
 A.equal(z.basis.waterProfile,'short');A.equal(z.basis.regionKey,'tver');
 A(new Set(z.scenarios.map(t=>t.quantities.gfa)).size>1);
 for(const t of z.scenarios){
  const q=t.quantities,b=t.buildings;
  near(q.footprint,544);near(q.housing,q.gfa*0.7);A.equal(q.apartments,Math.floor(q.housing/48));A.equal(q.people,q.apartments*2);
  near(eng(t,'water').value,q.people*.160);near(eng(t,'hot').value,q.people*.065);near(eng(t,'sewer').value,q.people*.160);
  near(eng(t,'heat').value,q.housing*89/1000);near(eng(t,'commerce').value,q.commercial*.29);
  A.equal(eng(t,'elec').value,null);A.equal(eng(t,'hour').value,null);
  near(t.cost.housingEstimate,q.housing*rate);A.equal(t.cost.rate,rate);A.match(t.cost.note,/не бюджет/);
  A(b.some(i=>i.footprint===144));A(b.every(i=>i.gross===i.footprint*i.floors));
 }
 // 0.87: independently reconcile the comparison against the same
 // confirmed common rate and water/heat formulas, in original units.
 const selected=z.scenarios[1],rows=Object.fromEntries(z.comparison.rows.map(r=>[r.id,r]));
 z.scenarios.forEach((t,i)=>{
  near(rows.housingEstimate.values[i].delta,(t.quantities.housing-selected.quantities.housing)*rate);
  near(rows.water.values[i].delta,(t.quantities.people-selected.quantities.people)*.160);
  near(rows.heat.values[i].delta,(t.quantities.housing-selected.quantities.housing)*89/1000);
  A.equal(rows.sales.values[i].value,null);A.equal(rows.sales.values[i].delta,null);
  A.equal(rows.fullCost.values[i].value,null);A.equal(rows.fullCost.values[i].delta,null);
 });
 A.equal(snap(x),x0);A.equal(snap(a),a0);A.equal(snap(p),p0);A.equal(S.build(p,x,{quarter:true,index:1}).scenarios[1].quantities.gfa,z.scenarios[1].quantities.gfa);
 A(Object.isFrozen(z.scenarios[1].quantities)&&Object.isFrozen(z.scenarios[1].engineering[0]));
 A.throws(()=>S.build(clone(p),x,{quarter:true}));A.throws(()=>S.build(p,x,{quarter:true,index:99}));
 const stale=clone(x);stale.gip.normative.quick.waterProfile='long';A.throws(()=>S.build(p,stale,{quarter:true}));
 const safe=snap(Q.exportShare(p));for(const bad of [sampleSource,marker,cadastral,'budget:housing','realizableSource'])A(!safe.includes(bad));
});
test('genuine ordinary snapshot and missing field behavior: no fallback rates, no false zero or TU',()=>{
 const x=verified(),p=E.build(x,{...E.demoInput,eff:'',avg:'',people:'',commercial:'',parking:'',mgn:'',green:'',kids:'',sport:'',other:''});
 A(p.result.variants.length);
 const z=S.build(p,x);verifyQuantities(z,p,E);prelim(z);
 A.equal(z.basis.waterProfile,null);A.equal(z.basis.heatRate,null);
 for(const t of z.scenarios){
  for(const key of ['housing','apartments','people','commercial','sales'])A.equal(t.quantities[key],null);
  A(t.engineering.every(r=>r.value===null));
  A.equal(t.cost.housingEstimate,null);A.equal(t.metrics['deficit:parking'].value,null);A.equal(t.metrics['deficit:green'].value,null);
  A.equal(t.quantities.parking,0); // No geometric bay placed: known fact, not a normative zero.
 }
 // Source has genuine apartment data but cost basis incomplete or stale.
 for(const how of ['different','stale']){const y=economy(config(verified()),how),q=E.build(y,E.demoInput),zz=S.build(q,y);A(zz.scenarios.every(t=>t.cost.rate===null&&t.cost.housingEstimate===null));prelim(zz);}
});
test('historical GПЗУ context remains conditional even when imported row exact; no fake norm or project status',()=>{
 const x=historical(),a={...E.demoInput,...E.takeGoals(x,E.defaultInput).input,proof:'Эскизные габариты, контроль',confirmed:true,parking:12,green:450,kids:120,sport:100,mgn:1,other:0,count:3},before=snap(x),p=E.build(x,a,{conditional:true}),z=S.build(p,x);
 A.equal(z.conditional,true);A(z.scenarios.every(t=>t.conditional));A(z.warnings.some(w=>/Исторический ГПЗУ/.test(w)));
 verifyQuantities(z,p,E);prelim(z);A.equal(snap(x),before);A.equal(z.scenarios[0].metrics.kzLimit.value,30);A.equal(z.scenarios[0].metrics.kpdLimit.value,3);
 const zz=snap(z);for(const bad of [cadastral,marker,sampleSource])A(!zz.includes(bad));
});
test('demo uses synthetic basis only, no costs or copied source; compact/print table exact variant and null presentation',()=>{
 const x=economy(config(verified())),p=Q.build({},{...Q.demoInput,searchModes:'compare'},{demo:true}),z=S.build(p,x,{quarter:true,index:1});
 verifyQuantities(z,p,Q);prelim(z);A.equal(z.demo,true);A.equal(z.sourceTarget,null);A.equal(z.basis.waterProfile,'long');A.equal(z.basis.stove,null);
 for(const t of z.scenarios){near(eng(t,'water').value,t.quantities.people*.180);near(eng(t,'hot').value,t.quantities.people*.070);A.equal(t.cost.housingEstimate,null);A.equal(eng(t,'heat').value,null);}
 const panel=S.panel(z),html=S.printHTML(z),table=S.table(z,true);
 A.match(panel,/Паспорт концепции · Вариант 2/);A.match(panel,/data-c796-action="c85-export">Рабочий паспорт JSON/);A.match(panel,/data-c796-action="c85-print">Паспорт для печати/);
 A.match(html,/Предварительный паспорт концепции/);A.match(html,/Учебный/);A.match(html,/Полная стоимость проекта/);A.match(table,/Вариант 2 \(выбран\)/);A.match(table,/не рассчитана/i);A.match(table,/—/);
 for(const m of html.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g))for(const r of m[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g))A.equal((r[1].match(/<td>/g)||[]).length,z.scenarios.length);
 questionSourceCheck(z);
});
test('explicit comparable conditional electrical grouping and high population hour, independent interpolation and water arithmetic',()=>{
 const x=config(verified(),'short');x.gip.normative.quick.passportGroups='2';x.input60={stoveDeclared:'gas'};
 const a={...E.demoInput,width:20,depth:30,count:2,floors:6,roadLength:55,green:100,parking:10};
 const p=E.build(x,a),z=S.build(p,x);
 A(p.result.variants.length);
 const points=[5,6,9,12,15,18,24,40,60,100,200,400,600,1000],powers=[4.5,2.8,2.3,2,1.8,1.65,1.4,1.2,1.05,.85,.77,.71,.69,.67];
 function electric(n){if(n<6)return n*4.5;const i=points.findIndex(q=>q>=n);A(i>0);return .81*n*(powers[i-1]+(powers[i]-powers[i-1])*(n-points[i-1])/(points[i]-points[i-1]));}
 let high=0;
 for(const t of z.scenarios){const q=t.quantities;A(q.apartments>=2);const k=Math.floor(q.apartments/2),r=q.apartments%2;near(eng(t,'elec').value,electric(k+r)+electric(k));if(q.people>=150){high++;const factor=q.people>=200?3.43:3.75;near(eng(t,'hour').value,q.people*.160/24*factor);}}
 A(high>0,'Expected at least one 150+ residents variant');
 prelim(z);
});
console.log(n+' scenario85 independent test groups PASS');
