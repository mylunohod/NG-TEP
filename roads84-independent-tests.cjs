'use strict';
// Independent audit of 0.84 road geometry and actual footprints. All fixtures synthetic,
// no real GPZU/private data or network requests. Rectangles are checked with
// independent axis clipping + shoelace against the actual nonoverlapping mask
// cells, rather than asking the production polygon intersection routines.
const A=require('node:assert/strict'), crypto=require('node:crypto'),
 Q=require('./dist/quarter800-engine'),G=require('./dist/map-engine'),
 R=require('./dist/review34-engine'),Z=require('./dist/zone57'),M=require('./dist/model');
const sum=a=>a.reduce((s,n)=>s+n,0), area=r=>r.w*r.h, snap=x=>JSON.stringify(x),
 near=(a,b,e=1e-5)=>A.ok(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=e,`${a} != ${b}`),
 overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)),
 gap=(a,b)=>Math.hypot(Math.max(0,a.x-b.x-b.w,b.x-a.x-a.w),Math.max(0,a.y-b.y-b.h,b.y-a.y-a.h)),
 metric=(s,id)=>s.metrics.find(m=>m.id===id), hash=x=>crypto.createHash('sha256').update(snap(x)).digest('hex'),
 rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
function clipEdge(r,i,b,above){
 const out=[];if(!r.length)return out;
 const inside=p=>above?p[i]>=b:p[i]<=b;
 for(let j=0;j<r.length;j++){const p=r[j],q=r[(j+1)%r.length],a=inside(p),z=inside(q);
  if(a)out.push(p);
  if(a!==z){const t=(b-p[i])/(q[i]-p[i]),next=[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])];next[i]=b;out.push(next);}
 }
 return out;
}
function polygonArea(r){if(r.length<3)return 0;const [x0,y0]=r[0];return Math.abs(sum(r.map(([x,y],i)=>{const [u,v]=r[(i+1)%r.length];return (x-x0)*(v-y0)-(y-y0)*(u-x0)}))*.5);}
function covered(r,cells){return sum(cells.map(p=>polygonArea(clipEdge(clipEdge(clipEdge(clipEdge(p,0,r.x,true),0,r.x+r.w,false),1,r.y,true),1,r.y+r.h,false))))}
const cad='69:99:9999999:999999999987', source='Синтетический контроль';
const map={cad,source,origin:null,region:'tver',polys:[[rect(0,0,120,100)]],zones:[{name:'Учебный запрет',kind:'zouit',mode:'foot',polys:[[rect(0,0,15,100)]]}],opt:{...G.defaults,setback:3,kz:25,limit:10},coverageIncomplete:false};
function project(table,baseMap=map){
 const land=sum(baseMap.polys.map(r=>polygonArea(r[0])-sum(r.slice(1).map(polygonArea))));
 const x={opt:{name:'Учебный проект',region:'tver',scope:'shared',contour:'lot',stage:'pd'},shared:{land},houses:[{name:'Дом 1',method:'direct'}],gip:{land:{cad,land}},maps30:[structuredClone(baseMap)],review34:{sources:[],layers:'reviewed',useGeometry:true,layerProof:'Синтетический контроль',geometryStamp:R.mapStamp(baseMap)}};
 if(table){x.gip.land.floorTable=table;x.gip.land.provenance={floorTable:{parcel:cad,value:table,sources:[{parcel:cad,kind:'gpzu',file:'Учебный ГПЗУ',page:5}]}};x.planning={site:{cad,floorTable:table}};}
 x.maps30[0]=Z.decide(x.maps30[0],0,{status:'ban',scope:'building',confirmed:true,doc:'Учебный документ',date:'2025-01-01',clause:'Раздел условный',note:'Учебный запрет'},{context:Z.projectContext(x)});
 x.review34.geometryStamp=R.mapStamp(x.maps30[0]);x.review34.geometryContext=R.context(x);
 for(const [key,value] of [['kz','25'],['kpd','1.5'],['floors','7'],['vri','yes']])x.review34.sources.push({key,value,doc:'Учебный документ',edition:'Дата условна',clause:'Раздел условный',scope:'Учебная применимость',decision:'applies',context:R.context(x)});
 return x;
}
const eps=1e-5,dim=(r)=>[r.w,r.h].sort((a,b)=>a-b),same=(a,b)=>Math.abs(a-b)<eps;
const span=(l1,l2,r1,r2)=>Math.max(0,Math.min(l2,r2)-Math.max(l1,r1));
function commonEdge(a,b){
 return Math.max((same(a.x+a.w,b.x)||same(b.x+b.w,a.x))?span(a.y,a.y+a.h,b.y,b.y+b.h):0,
  (same(a.y+a.h,b.y)||same(b.y+b.h,a.y))?span(a.x,a.x+a.w,b.x,b.x+b.w):0);
}
function verify(p,index,strictSecondary=true){
 const v=p.result.variants[index], s=Q.scene(p,index),o=p.result.o,g=p.context.geometry,roads=v.roads;
 A(Array.isArray(roads)&&roads.length>=2&&roads.length<=3);
 A.deepEqual(roads[0],v.road);
 const objs=s.objects.filter(it=>!it.outlineOnly);
 const parts=objs.flatMap(it=>it.parts);
 const sceneRoads=objs.filter(it=>it.kind==='road');
 A.deepEqual(sceneRoads.flatMap(it=>it.parts),roads);
 // Connected component reached only along a shared edge of road width, not point contact.
 const reached=new Set([0]);for(let k=0;k<roads.length;k++)for(let i=0;i<roads.length;i++)for(let j=0;j<roads.length;j++){
  if(reached.has(i)&&commonEdge(roads[i],roads[j])+eps>=o.roadWidth)reached.add(j);
 }
 A.equal(reached.size,roads.length);
 for(const r of roads)A.deepEqual(dim(r),[o.roadWidth,o.roadLength].sort((a,b)=>a-b));
 for(const [i,r] of parts.entries()){
  A(r.w>0&&r.h>0);near(covered(r,g.cells),area(r),Math.max(eps,area(r)*1e-8));
  for(const q of parts.slice(i+1))A(overlap(r,q)<=eps,JSON.stringify([r,q]));
 }
 const yard=s.objects.find(it=>it.kind==='yard').parts[0];
 for(const r of [...roads,...v.paths,...v.parking,...v.buildings.map(b=>b.box)])A(overlap(r,yard)<=eps);
 for(const [i,b] of v.buildings.entries()){
  const expected=strictSecondary&&i%2===1&&o.secondaryWidth!=null?[o.secondaryWidth,o.secondaryDepth]:[o.width,o.depth];
  A.deepEqual(dim(b.box),expected.sort((a,b)=>a-b));
  for(const q of v.buildings.slice(i+1))A(gap(b.box,q.box)>=o.gap-eps);
 }
 const bayRows=new Set;
 for(const bay of v.parking){
  const [width,depth]=bay.kind==='mgn'?[o.mgnWidth,o.mgnDepth]:[o.bayWidth,o.bayDepth];
  A.deepEqual(dim(bay),[width,depth].sort((a,b)=>a-b));
  const served=[];
  for(const [i,r] of roads.entries()){
   const vertical=r.h>r.w;
   const t=vertical?bay.y-r.y:bay.x-r.x;
   const side=vertical?(same(bay.x+bay.w,r.x)?'L':same(bay.x,r.x+r.w)?'R':null):(same(bay.y+bay.h,r.y)?'L':same(bay.y,r.y+r.h)?'R':null);
   if(side&&commonEdge(r,bay)>=width-eps&&same(vertical?bay.h:bay.w,width)&&t>=o.endClear-eps&&t+width<=o.roadLength-o.endClear+eps)served.push(i+side);
  }
  A(served.length>=1,'Parking does not directly join a complete road-side admissible bay interval: '+JSON.stringify(bay));
  served.forEach(row=>bayRows.add(row));
 }
 const servedBuildings=new Set();
 for(const path of v.paths){
  const b=v.buildings[path.id-1];
  A(b,'unknown path building');A(commonEdge(path,b.box)>=o.pathWidth-eps,'path misses assigned building');
  A(roads.some(r=>commonEdge(path,r)>=o.pathWidth-eps),'path misses all roads');
  A(same(Math.min(path.w,path.h),o.pathWidth)||same(path.w,o.pathWidth)||same(path.h,o.pathWidth));
  servedBuildings.add(path.id-1);
 }
 for(const [i,b] of v.buildings.entries())if(roads.some(r=>commonEdge(b.box,r)>=o.pathWidth-eps))servedBuildings.add(i);
 A.equal(v.approachCount,servedBuildings.size);
 near(v.footprint,sum(v.buildings.map(b=>area(b.box))));
 near(v.gross,sum(v.buildings.map(b=>area(b.box)*b.floors)));
 near(metric(s,'gfa').value,v.gross);near(metric(s,'road').value,sum(roads.map(area)));
 A.equal(metric(s,'roadCount').value,roads.length);
 near(v.usedArea,sum(parts.map(area)));near(v.unused,g.free-v.usedArea);
 near(v.kz,v.footprint/g.land*100);near(v.kpd,v.gross/g.land);
 A(v.kz<=v.limits.kz+eps&&v.kpd<=v.limits.kpd+eps);
 A.equal(s.normativeStatus,'preliminary');A(s.metrics.every(x=>x.status!=='pass'));
 A.equal(metric(s,'sales').value,null);
 A.equal(v.sold,o.eff==null?null:v.gross*o.eff/100);
 A.deepEqual(s.placed.parking,v.parking.length);A.equal(v.deficits.parking,o.parking==null?null:Math.max(0,o.parking-v.parking.length));
 near(v.allocated.green,sum(v.amenities.green.map(area)));
 return bayRows;
}
let groups=0;function test(label,fn){fn();groups++;console.log('PASS roads84 independent: '+label)}
const expanded={...Q.demoInput,networkMode:'expanded',secondaryWidth:8,secondaryDepth:18,parking:60,green:100};
test('real road count, distinct bay rows, widths, no overlaps, source and arithmetic',()=>{
 const p=Q.build({},expanded,{demo:true});A.equal(p.result.variants.length,3);
 let counts=[];
 for(let i=0;i<p.result.variants.length;i++){const rows=verify(p,i),v=p.result.variants[i];A(rows.size>=3);A.equal(v.footprint,544);A.equal(v.gross,2464);counts.push([v.roads.length,rows.size,v.parking.length,v.approachCount])}
 console.log('Roads / distinct rows / bays / covered buildings:',JSON.stringify(counts));
});
test('fixed opt-in absent exactly matches released 0.83 baseline; ignored optional dimensions cannot alter baseline',()=>{
 const p=Q.build({},Q.demoInput,{demo:true}),baseline=[p.result,p.result.variants.map((_,i)=>Q.scene(p,i))];
 A.equal(hash(baseline),'9c634df053434c2c8def5b0c292b8d71d6328dfbf0e97d8b312eb1f8af2b93d5');
 const q=Q.build({},{...Q.demoInput,secondaryWidth:8,secondaryDepth:18},{demo:true});
 A.deepEqual([q.result,q.result.variants.map((_,i)=>Q.scene(q,i))],baseline);
});
test('opt-in comparison tests all actual mixed geometry not nominal footprint',()=>{
 const p=Q.build({},{...expanded,searchModes:'compare'},{demo:true});
 A(p.result.variants.length>=2);A(p.result.search.tested>1);
 for(let i=0;i<p.result.variants.length;i++)verify(p,i);
 A(new Set(p.result.variants.map(v=>v.gross)).size>1);
 A(p.result.variants.some(v=>v.variantFocus.includes('Площадь квартир')));
 A(p.result.variants.some(v=>v.variantFocus.includes('Парковки')));
});
test('irregular confirmed parcel with synthetic exclusions; exact rows, immutability, editing and undo',()=>{
 const m={...structuredClone(map),polys:[[[[0,0],[180,0],[180,145],[90,145],[90,85],[0,85]]]]};
 const x=project('4 эт.: Кз 25%, КПЗ 1.5; 6 эт.: Кз 20%, КПЗ 1.2; 7 эт.: Кз 18%, КПЗ 1.1',m),a={...expanded,quarterType:'sections',parking:22,searchModes:'compare'},before=snap(x),ain=snap(a),p=Q.build(x,a);
 A(p.result.variants.length>=1);A(Q.valid(p,x));A.equal(snap(x),before);A.equal(snap(a),ain);
 for(let i=0;i<p.result.variants.length;i++)verify(p,i);
 const old=p.result.variants[0],o=old.buildings[0],f=o.floors===4?6:4,ps=snap(p),q=Q.edit(p,0,0,{floors:f},x);
 verify(q,0);A.equal(snap(p),ps);A.equal(snap(x),before);
 near(q.result.variants[0].gross-old.gross,(f-o.floors)*area(o.box));A.deepEqual(q.result.variants[0].roads,old.roads);A.deepEqual(q.result.variants[0].parking,old.parking);
 A.equal(Q.undo(q,0,x).result.variants[0],old);A.equal(Q.redo(Q.undo(q,0,x),0,x).result.variants[0],q.result.variants[0]);
 A.throws(()=>Q.edit(p,0,0,{dx:10000},x));A.throws(()=>Q.edit(p,0,0,{floors:5},x));
 const z=structuredClone(x);z.review34.sources=[];A(!Q.valid(p,z));A.throws(()=>Q.build(z,a));A.throws(()=>Q.undo(q,0,z));
 const sh=Q.exportShare(q);A(!snap(sh).includes(cad)&&!snap(sh).includes(source));A(sh.scenes.every(s=>s.objects.filter(z=>z.kind==='road').length>=2));
});
test('missing data, historical range, nonmatching locked footprint and parking explicit reject',()=>{
 A.throws(()=>Q.build({},expanded));A.throws(()=>Q.build({},expanded,{conditional:true}),/Исторический ГПЗУ/);
 A.throws(()=>Q.build({},{...expanded,secondaryDepth:''},{demo:true}));
 const x=project(),L=require('./dist/locks71');
 const y=L.apply(x,12000,{footprint:600,parking:60,surface:60});
 A.throws(()=>Q.build(y,expanded),/фиксированным пятном/);
 const matching=L.apply(x,12000,{footprint:544});
 // Known limitation: legacy single-dimension validation blocks a matched mixed-area lock; preserve it and explain, rather than silently unlock.
 A.throws(()=>Q.build(matching,expanded),/Фиксация пятна сохранена/);
 const z=L.apply(x,12000,{parking:61,surface:61});A.throws(()=>Q.build(z,expanded),/зафиксированы/);
 const p=Q.build({},{...expanded,parking:300,green:'',kids:'',sport:'',other:'',eff:'',avg:'',people:''},{demo:true});A(p.result.variants.length);
 for(let i=0;i<p.result.variants.length;i++){verify(p,i);const v=p.result.variants[i];A(v.deficits.parking>0);A.equal(v.deficits.green,null);A.equal(v.sold,null);A(!v.complete);}
});
console.log(groups+' independent road84 groups PASS');
