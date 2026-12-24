'use strict';
const A=require('node:assert/strict'),Q=require('./dist/quarter800-engine'),O=require('./dist/osm799-engine'),L=require('./dist/layout75'),G=require('./dist/map-engine'),R=require('./dist/review34-engine'),Z=require('./dist/zone57');
function test(n,f){f(); console.log('PASS '+n)}
test('Quarter800 — common OSM coordinate plane for all quarter typologies',()=>{const map={cad:'69:99:9999999:999999999987',source:'Синтетический контроль WGS84',origin:[-20,40],region:'tver',polys:[[L.rect(0,0,120,100)]],zones:[{name:'Контрольный запрет',kind:'zouit',mode:'foot',polys:[[L.rect(0,0,15,100)]]}],opt:{...G.defaults,setback:3,kz:25,limit:10},coverageIncomplete:false};
function project(){const x={opt:{name:'Учебный проект',region:'tver',scope:'shared',contour:'lot',stage:'pd'},shared:{land:12000},houses:[{name:'Дом 1',method:'direct'}],gip:{land:{cad:map.cad,land:12000}},maps30:[structuredClone(map)],review34:{sources:[],layers:'reviewed',useGeometry:true,layerProof:'Синтетический контроль',geometryStamp:R.mapStamp(map)}};x.maps30[0]=Z.decide(x.maps30[0],0,{status:'ban',scope:'building',confirmed:true,doc:'Учебный документ',date:'2025-01-01',clause:'Раздел условный',note:'Учебный запрет'},{context:Z.projectContext(x)});x.review34.geometryStamp=R.mapStamp(x.maps30[0]);x.review34.geometryContext=R.context(x);for(const [key,value] of [['kz','25'],['kpd','1.5'],['floors','7'],['vri','yes']])x.review34.sources.push({key,value,doc:'Учебный документ',edition:'Дата условна',clause:'Раздел условный',scope:'Учебная применимость',decision:'applies',context:R.context(x)});return x}
const proj=project(),snap=JSON.stringify(proj),tr=G.projection(map.origin);
for(const type of Object.keys(Q.types)){
const plan=Q.build(proj,{...Q.demoInput,quarterType:type}),ctx=O.forPlan(plan.basePlan,proj,{confirmed:true,radiusM:400});
A.equal(plan.result.variants.length,3);A(Q.valid(plan,proj));
for(let i=0;i<3;i++){const scene=Q.scene(plan,i),points=[...scene.boundary.flat(2),...scene.objects.filter(x=>x.kind==='building').map(x=>[x.parts[0].x,x.parts[0].y])];
for(const [x,y] of points){const [lon,lat]=tr.out([x,y]);const t=ctx.toLocal(O.project(ctx.frame,{lat,lon}));A(Math.abs(t.x-x)<1e-6);A(Math.abs(t.y-y)<1e-6)}}
A.throws(()=>O.forPlan(plan.basePlan,proj,{confirmed:false,radiusM:400}));
A.throws(()=>O.forPlan(Q.build({},Q.demoInput,{demo:true}).basePlan,{}, {confirmed:true,radiusM:400}));
const share=JSON.stringify(Q.exportShare(plan));A(!share.includes(map.cad));A(!share.includes(map.source));A(!share.includes('EPSG:4326'));
}
A.equal(JSON.stringify(proj),snap);const p=Q.build(proj,Q.demoInput);proj.maps30[0].opt.setback=5;A(!Q.valid(p,proj));A.throws(()=>O.forPlan(p.basePlan,proj,{confirmed:true,radiusM:400}));});
