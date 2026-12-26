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
let proof=C.confirmedTargets(x);A.deepEqual(proof.values,{footprint:600,gfa:3300,housing:2400,apartments:45,green:180,sales:2450});A(proof.details.green.pzu===1);
const old=JSON.stringify(x),input={...Q.demoInput,count:3,searchModes:'adaptive',adaptCountMin:2,adaptWidth:12,adaptDepth:22};
A.equal(Q.adaptivePrograms(x,input).target.confirmed,true);
const p=Q.build(x,input),s=P.build(p,x,{quarter:true});A(s.scenarios.length>0);
for(const v of s.scenarios){const rows=v.reconciliation89.rows;A.equal(rows.find(r=>r.id==='sales').delta,null);A.equal(v.cost.fullCost,null);A.equal(v.reconciliation89.housingSensitivityDelta,null);
for(const row of rows.filter(r=>r.actual!==null))A.equal(row.delta,row.actual-row.reference);
}
A.equal(JSON.stringify(x),old);A.match(P.panel(s),/Сверка с исходными ПЗУ/);A.match(P.printHTML(s),/Разница чувствительности/);A(!P.printHTML(s).includes('Synthetic PZU'));
const q={...s.scenarios[0].quantities,housing:2500};let rec=P.reconcile89(proof,q,[],80000);A.equal(rec.housingSensitivityDelta,8000000);
const missing=structuredClone(x);missing.houses[0].area=2500;A.equal(C.confirmedTargets(missing).values.housing,null);
const foreign=structuredClone(x);foreign.intake792.records[0].cad='69:99:9999999:999999999986';A.equal(C.confirmedTargets(foreign).values.footprint,null);
const multi=structuredClone(x);multi.houses.push({...h,name:'Дом 2'});A.equal(C.confirmedTargets(multi).values.gfa,null);multi.intake792=sources(multi);A.equal(C.confirmedTargets(multi).values.gfa,6600);
multi.intake792.records.find(r=>r.house===1&&r.field==='gfa').where='Sheet 1';A.equal(C.confirmedTargets(multi).values.gfa,null);
const edited=structuredClone(x);edited.intake792.records.push({...edited.intake792.records[0],value:999});A.equal(C.confirmedTargets(edited).values.footprint,null);
const zero=structuredClone(x);zero.houses[0].green=0;zero.intake792=sources(zero);rec=P.reconcile89(C.confirmedTargets(zero),{green:100},[],null);A.equal(rec.rows.find(r=>r.id==='green').delta,100);A.equal(rec.rows.find(r=>r.id==='green').relative,null);
console.log('PASS concept89: confirmed PZU reference/actual independent deltas including explicit zero, stale/foreign/duplicate/missing proof, adaptive target, no sale-area or budget substitution, privacy, immutability');
