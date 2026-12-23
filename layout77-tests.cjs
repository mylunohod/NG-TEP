'use strict';
const assert=require('node:assert/strict'),A=require('./dist/layout77'),L=require('./dist/layout75'),G=require('./dist/map-engine'),R=require('./dist/review34-engine'),Locks=require('./dist/locks71'),clip=require('./dist/vendor/clip');
const log=(s)=>console.log('PASS LAYOUT77',s),near=(a,b,t=1e-5)=>assert.ok(Math.abs(a-b)<=t,a+' differs '+b);
const rect=L.rect,make=(polys,zones=[],opt={})=>{const p={cad:'69:99:9999999:999999999987',source:'Синтетический контроль',origin:null,region:'tver',polys,zones,opt:{...G.defaults,setback:3,kz:25,limit:10,...opt}},g=G.geometry(p);return {map:p,geometry:g,limits:{kz:25,kpd:1.5,floors:7},stamp:'qa',table:[]}};
const d=A.demoInput,c=A.demo();
function check(c,r){
 const free=clip.union(...c.geometry.cells.map(q=>[q]));
 for(const v of r.variants){
  assert(v.count>0);
  assert(v.gross===v.footprint*r.o.floors);
  assert(v.kz<=r.o.kz+1e-7&&v.kpd<=r.o.kpd+1e-7);
  const items=[v.road,...v.paths,...v.buildings.flatMap(x=>x.parts),...v.parking,...Object.values(v.amenities).flat()];
  for(const [i,p] of items.entries()){
   assert(L.area(clip.difference([rect(p.x,p.y,p.w,p.h)],free))<=1e-5);
   for(const q of items.slice(i+1))assert(A.overlap(p,q)<=1e-6,'overlap: '+JSON.stringify([p,q]));
  }
  near(items.reduce((s,p)=>s+p.w*p.h,0),v.usedArea);assert(v.usedArea<=c.geometry.free+1e-5);
  for(const [i,p] of v.buildings.entries()){
   const q=p.path;
   const overlapX=(x,y)=>Math.min(x.x+x.w,y.x+y.w)-Math.max(x.x,y.x);
   const overlapY=(x,y)=>Math.min(x.y+x.h,y.y+y.h)-Math.max(x.y,y.y);
   const touches=(x,y)=>overlapX(x,y)>=-1e-7&&overlapY(x,y)>=-1e-7&&(Math.abs(overlapX(x,y))<1e-7||Math.abs(overlapY(x,y))<1e-7);
   assert(touches(q,v.road)&&p.parts.some(z=>touches(q,z)),'path disconnect');
   for(const w of v.buildings.slice(i+1))assert(L.dist(p.box,w.box)>=r.o.gap-1e-7);
  }
  for(const p of v.parking)assert(v.vertical?Math.abs(p.x+p.w-v.road.x)<1e-7||Math.abs(p.x-v.road.x-v.road.w)<1e-7:Math.abs(p.y+p.h-v.road.y)<1e-7||Math.abs(p.y-v.road.y-v.road.h)<1e-7,'bay disconnected');
  assert(v.parking.length<=(r.o.parking??0));
  assert(v.parking.filter(x=>x.kind==='mgn').length<=(r.o.mgn??0));
  assert(A.svg(c,v).includes('Предварительная схема'));
 }
}
const before=JSON.stringify(c),a=A.proposal(c,d);assert(a.variants.length===3&&a.variants[0].complete);check(c,a);assert.equal(JSON.stringify(c),before);assert(A.csv(c,a).includes('НЕ нормативная'));log('demo: structures, separate green/children/sport/other, actual bays, approach geometry, all in confirmed cells and no overlaps/no mutate');
const concave=make([[[[0,0],[120,0],[120,50],[75,50],[75,110],[0,110]]]], [{name:'Учебный запрет',kind:'zouit',mode:'foot',polys:[[rect(0,0,9,110)]]}]);
const r=A.proposal(concave,{...d,count:3,roadLength:40,parking:10,green:300,kids:80,sport:50});assert(r.variants.length);check(concave,r);log('concave parcel + zone: every structure inside cells');
const court=A.proposal(c,{...d,template:'courtyard',width:37,depth:31,wing:9,count:1,roadLength:40,parking:6,green:100,kids:40,sport:0});assert(court.variants.length);check(c,court);assert.equal(court.variants[0].buildings[0].parts.length,3);near(court.variants[0].footprint,37*9+(31-9)*9*2);log('courtyard template uses true U footprint, not envelope area');
const lack=A.proposal(c,{...d,parking:170,mgn:0,green:4500,kids:1000,sport:1000,other:1000});assert(lack.variants.length);assert(lack.variants.every(v=>!v.complete&&v.deficits.parking>0));check(c,lack);log('insufficient parking/amenities surfaces as explicit deficits, not fabricated capacity');
const no=A.proposal(c,{...d,width:200,depth:200,count:1});assert.equal(no.variants.length,0);log('excessive footprint / no solution is explicit');
const unknown=A.proposal(c,{...d,parking:'',mgn:'',kids:'',green:''});assert(unknown.variants.length);assert(unknown.variants.every(v=>!v.complete&&v.deficits.parking===null&&v.allocated.green===0&&v.deficits.green===null));log('missing values not converted into satisfied zero quotas');
const narrow=A.proposal(c,{...d,roadWidth:4,aisle:6});assert(narrow.variants.length);assert(narrow.variants.every(v=>v.parking.length===0&&v.deficits.parking===d.parking));log('narrow aisle prevents geometric parking');
assert.throws(()=>A.proposal(c,{...d,confirmed:false}),/Подтвердите/);
assert.throws(()=>A.proposal(c,{...d,floors:8}),/Этажность/);
assert.throws(()=>A.proposal({...c,table:[{floor:5,kz:10,kpd:1}]},d),/строка Кз/);
const row=A.proposal({...c,table:[{floor:d.floors,kz:10,kpd:1}]},d);assert(row.variants.every(v=>v.kz<=10&&v.kpd<=1));log('missing confirmation and floor-specific limits fail closed');
const fixed={...c,lock:{footprint:720,parking:20,surface:12}};const f=A.proposal(fixed,d);assert(f.variants.length);assert(f.variants.every(v=>v.footprint===720&&v.count===3));assert.throws(()=>A.proposal(fixed,{...d,parking:11}),/зафиксированы/);assert.throws(()=>A.proposal(fixed,{...d,count:2}),/фиксированным пятном/);log('fixed footprint and surface parking target preserved');
assert.throws(()=>A.context({opt:{scope:'shared',contour:'lot',region:'tver'}},0),/сверенная карта/);
const map={...c.map,polys:[[rect(0,0,120,100)]],zones:[],coverageIncomplete:false},s={opt:{region:'tver',scope:'shared',contour:'lot',stage:'pd'},gip:{land:{cad:map.cad,land:12000}},maps30:[map],review34:{sources:[],layers:'reviewed',useGeometry:true,layerProof:'Синтетический контроль',geometryStamp:R.mapStamp(map)}};
s.review34.geometryContext=R.context(s);for(const [key,value] of [['kz','25'],['kpd','1.5'],['floors','7'],['vri','yes']])s.review34.sources.push({key,value,doc:'Учебный документ',edition:'Дата условна',clause:'Раздел условный',scope:'Учебная применимость',decision:'applies',context:R.context(s)});
const snap=JSON.stringify(s),cx=A.context(s,12000),x=A.proposal(cx,d);assert(x.variants.length);check(cx,x);assert.equal(JSON.stringify(s),snap);assert(x.variants.some(v=>v.core&&v.core.total>0));const Model=require('./dist/model');for(const v of x.variants){const z=Model.calc(Model.normalize({land:cx.geometry.land,footprint:v.footprint,gfa:v.gross,area:v.sold,sales:v.sold,apartments:v.apartments,population:v.people,commercial:v.commercial}),{...Model.options(s),popMode:'project',reduction:'none'});assert.equal(v.core.long,z.l);assert.equal(v.core.short,z.g);assert.equal(v.core.total,z.total);assert.equal(v.core.green40,z.green40);assert.equal(v.core.vegetation,z.vegetation);assert.equal(v.core.kids,z.kids);assert.equal(v.core.sport,z.sport);assert.equal(v.core.doo,z.doo);assert.equal(v.core.school,z.school)}
assert(A.svgExport(cx,x,0).includes('UNVERIFIED'));assert(A.svgExport(cx,x,0).includes('xmlns="http://www.w3.org/2000/svg"'));assert(A.report(cx,x,0).includes('не применены'));const s2=JSON.parse(snap);s2.maps30[0].opt.setback=5;assert.throws(()=>A.context(s2,12000),/сверенная карта/);log('real Review34/Potential context, exact floor-aware source, shared Model demand, immutable source, stale geometry blocked');
assert.throws(()=>A.scan({x:0,y:0,r:1e7,t:100},5,5,1,'forward'),/Слишком много позиций/);
const elongated=make([[rect(0,0,1e7,100)]]);assert.throws(()=>A.proposal(elongated,{...d,step:1}),/Слишком много позиций/);
const inj=A.csv({...c,map:{...c.map,source:'  \n=1+1'}},a);assert.ok(inj.includes("\"'  \n=1+1\""));
log('bounded scan before array allocation, enormous elongated parcel rejected; CSV formula neutralized after leading whitespace');
console.log('LAYOUT77 regression groups passed');
