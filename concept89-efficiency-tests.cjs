'use strict';
const A=require('node:assert/strict'),Q=require('./dist/quarter800-engine'),C=require('./dist/concept796-engine'),P=require('./dist/concept85'),G=require('./dist/map-engine'),R=require('./dist/review34-engine'),Z=require('./dist/zone57');
const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
function project(table){const cad='69:99:9999999:999999999987',land=12000,map={cad,source:'Синтетический контроль',origin:null,region:'tver',polys:[[rect(0,0,120,100)]],zones:[{name:'Учебный запрет',kind:'zouit',mode:'foot',polys:[[rect(0,0,15,100)]]}],opt:{...G.defaults,setback:3,kz:25,limit:10},coverageIncomplete:false};
 const x={opt:{name:'Учебный проект',region:'tver',scope:'shared',contour:'lot',stage:'pd'},shared:{land},houses:[{name:'Дом 1',method:'direct'}],gip:{land:{cad,land}},maps30:[structuredClone(map)],review34:{sources:[],layers:'reviewed',useGeometry:true,layerProof:'Синтетический контроль',geometryStamp:R.mapStamp(map)}};
 if(table){x.gip.land.floorTable=table;x.gip.land.provenance={floorTable:{parcel:cad,value:table,sources:[{parcel:cad,kind:'gpzu',file:'Учебный ГПЗУ',page:5}]}};x.planning={site:{cad,floorTable:table}};}
 x.maps30[0]=Z.decide(x.maps30[0],0,{status:'ban',scope:'building',confirmed:true,doc:'Учебный документ',date:'2025-01-01',clause:'Раздел условный',note:'Учебный запрет'},{context:Z.projectContext(x)});
 x.review34.geometryStamp=R.mapStamp(x.maps30[0]);x.review34.geometryContext=R.context(x);
 for(const [key,value] of [['kz','25'],['kpd','1.5'],['floors','7'],['vri','yes']])x.review34.sources.push({key,value,doc:'Учебный документ',edition:'Дата условна',clause:'Раздел условный',scope:'Учебная применимость',decision:'applies',context:R.context(x)});return x;
}

const x=project(),h=x.houses[0];Object.assign(h,{footprint:600,gfa:3300,area:2400,apartments:45,green:180,sales:2450});
function sources(x){return {records:x.houses.flatMap((h,i)=>['footprint','gfa','area','apartments','green','sales'].map(field=>({cad:x.gip.land.cad,region:x.opt.region,scope:x.opt.scope,field,house:i,houseName:h.name,source:'Synthetic PZU',where:'Sheet '+(i+1),raw:'Confirmed '+field+' '+h[field],value:h[field],kind:'pzu',at:'2026-01-01T00:00:00Z'})))};}
x.intake792=sources(x);
x.maps30[0]=Z.decide(x.maps30[0],0,{status:'ban',scope:'building',confirmed:true,doc:'Учебный документ',date:'2025-01-01',clause:'Раздел условный',note:'Учебный запрет'},{context:Z.projectContext(x)});
x.review34.geometryStamp=R.mapStamp(x.maps30[0]);x.review34.geometryContext=R.context(x);
for(const row of x.review34.sources)row.context=R.context(x);

const Econ=require('./dist/economy75');
const rate={buildBasis:'realizable',realizableRate:80000,realizableSource:'Synthetic common rate',coverage:{land:false}};
x.economy75={cases:[rate,rate,rate],basis:Econ.model(x).b,reviewedAt:'2026-01-01T00:00:00Z'};
A.equal(require('./dist/concept796-engine').budgetStatus(x).basis,null);x.economy75.sensitivityKey=Econ.quantities(x)[0].sensitivityKey;
const before=JSON.stringify(x),input={...Q.demoInput,count:3,searchModes:'adaptive',adaptCountMin:2,adaptWidth:12,adaptDepth:22,quarterType:'sections',networkMode:'expanded',roadLength:50,parking:10,mgn:0,green:180,kids:80,sport:50,other:0};
const p=Q.build(x,input),s=P.build(p,x,{quarter:true}); const e=s.executive89;
A(e.eligible.length>0,JSON.stringify(s.scenarios.map(v=>[v.goals,v.placementCheck,v.normativeLimits.evidenceCount])));
A(e.housingLeader&&e.costSensitivityLeader);A.equal(e.financialLeader,null);A.equal(e.baseline,null);
const valid=s.scenarios.filter(v=>e.eligible.includes(v.index));
A.equal(e.housingLeader.value,Math.max(...valid.map(v=>v.quantities.housing)));
A.equal(e.costSensitivityLeader.value,Math.min(...valid.map(v=>v.quantities.housing*80000)));
A(p.result.variants.some(v=>v.variantFocus.includes('Меньшая чувствительность затрат')));
A.equal(JSON.stringify(x),before);A(s.scenarios.every(v=>v.quantities.sales===null&&v.cost.fullCost===null));
const html=P.panel(s,false);A.match(html,/Прибыль пока не сравнить: нет подтверждённой реализуемой площади и полного бюджета/);A(!html.includes('data-c87-comparison open'));A.match(P.panel(s,true),/data-c87-comparison open/);
const missing=structuredClone(x);missing.economy75.cases[2]={...rate,realizableRate:80001};const pm=Q.build(missing,input),em=P.build(pm,missing,{quarter:true}).executive89;A.equal(em.costSensitivityLeader,null);
const unsafe=structuredClone(s.scenarios);unsafe.forEach(v=>v.placementCheck.unknownM2=1);A.deepEqual(P.executive89(unsafe,0).eligible,[]);
const unknown=structuredClone(s.scenarios);unknown.forEach(v=>v.goals.unknown=1);A.deepEqual(P.executive89(unknown,0).eligible,[]);
const demo=P.build(Q.build(null,input,{demo:true}),null,{quarter:true});A.equal(demo.executive89.housingLeader,null);
console.log('PASS efficiency: eligible objective max housing/min cost sensitivity, no financial winner, stale common rate/uncertain layers/goals/demo blocked; immutable source');
const full=structuredClone(x);
full.houses[0].commercial=0;full.houses[0].long=0;full.houses[0].short=0;full.houses[0].publicActual=0;
full.maps30[0]=Z.decide(full.maps30[0],0,{status:'ban',scope:'building',confirmed:true,doc:'Учебный документ',date:'2025-01-01',clause:'Раздел условный',note:'Учебный запрет'},{context:Z.projectContext(full)});
full.review34.geometryStamp=R.mapStamp(full.maps30[0]);full.review34.geometryContext=R.context(full);for(const row of full.review34.sources)row.context=R.context(full);
const caseFull={...rate,coverage:Object.fromEntries(Econ.scopeRows.map(([k])=>[k,k!=='land'])),priceHousing:100000,landCost:1000000,saleParking:0,saleCommercial:0,source:'Synthetic price and all scope'};
full.economy75={cases:[caseFull,caseFull,caseFull],basis:Econ.model(full).b,reviewedAt:'2026-01-01T00:00:00Z'};
const pf=Q.build(full,input),sf=P.build(pf,full,{quarter:true}),baseline=sf.executive89.baseline;
A(baseline,JSON.stringify(Econ.model(full).results));
A.equal(baseline.revenue,2450*100000);A.equal(baseline.cost,2450*80000+1000000);A.equal(baseline.balance,2450*20000-1000000);A.equal(sf.executive89.financialLeader,null);
A(sf.scenarios.every(v=>v.cost.fullCost===null&&v.quantities.sales===null));console.log('PASS complete reviewed original TEP budget remains isolated');
