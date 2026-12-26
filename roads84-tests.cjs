'use strict';
const A=require('node:assert/strict'),Q=require('./dist/quarter800-engine'),UI=require('./dist/quarter800-ui');
const area=r=>r.w*r.h,sum=a=>a.reduce((s,n)=>s+n,0),near=(a,b)=>A.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`);
const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
const span=(a,b)=>Math.max(0,Math.min(a[1],b[1])-Math.max(a[0],b[0]));
function shared(a,b){return [(Math.abs(a.x+a.w-b.x)<1e-6||Math.abs(b.x+b.w-a.x)<1e-6)?span([a.y,a.y+a.h],[b.y,b.y+b.h]):0,(Math.abs(a.y+a.h-b.y)<1e-6||Math.abs(b.y+b.h-a.y)<1e-6)?span([a.x,a.x+a.w],[b.x,b.x+b.w]):0].reduce((x,y)=>x+y,0);}
const input={...Q.demoInput,networkMode:'expanded',secondaryWidth:8,secondaryDepth:18};
const p=Q.build(null,input,{demo:true});A.ok(p.result.variants.length);
for(const [i,v] of p.result.variants.entries()){
 const s=Q.scene(p,i),items=s.objects.filter(it=>!it.outlineOnly).flatMap(it=>it.parts);
 A(v.roads.length>=2&&v.roads.length<=3);A.deepEqual(v.roads[0],v.road);
 for(const q of v.roads.slice(1))near(shared(q,v.road),p.result.o.roadWidth);
 for(const [j,r] of items.entries()){A(r.w>0&&r.h>0);for(const q of items.slice(j+1))A(overlap(r,q)<1e-6);}
 for(const q of v.parking)A(v.roads.some(r=>shared(q,r)>=Math.min(q.w,q.h)-1e-6),'parking disconnected');
 for(const q of v.paths){A(shared(q,v.buildings[q.id-1].box)>=p.result.o.pathWidth-1e-6);A(v.roads.some(r=>shared(q,r)>=p.result.o.pathWidth-1e-6));}
 near(v.footprint,544);near(v.gross,sum(v.buildings.map(b=>area(b.box)*b.floors)));near(v.usedArea,sum(items.map(area)));near(v.unused,v.freeArea-v.usedArea);
 near(s.metrics.find(m=>m.id==='road').value,sum(v.roads.map(area)));
 A.equal(s.objects.filter(o=>o.kind==='road').length,v.roads.length);
 A.equal(s.metrics.find(m=>m.id==='roadCount').value,v.roads.length);
 A(s.warnings.some(x=>x.includes('пожарный доступ')));
}
// A second compact typology demonstrates that two- and three-strip
// alternatives are both possible, with the same explicit lane dimensions.
const three=Q.build(null,{...Q.demoInput,networkMode:'expanded',roadLength:15,roadWidth:5,width:6,depth:12,gap:12,parking:5,mgn:0,green:0,kids:0,sport:0,quarterType:'sections'},{demo:true});
A.deepEqual([...new Set(three.result.variants.map(v=>v.roads.length))].sort(),[2,3]);
for(const v of three.result.variants){for(const r of v.roads.slice(1))near(shared(v.road,r),5);near(v.usedArea,sum([ ...v.roads,...v.buildings.flatMap(b=>b.parts),...v.paths,...v.parking,...Object.values(v.amenities).flat()].map(area)));}
const share=Q.exportShare(p);A(share.scenes.every(s=>!s.source&&s.objects.filter(o=>o.kind==='road').length>=2&&s.metrics.some(m=>m.id==='roadCount')));
A.throws(()=>Q.build(null,{...input,secondaryDepth:''},{demo:true}),/длину/);
A.throws(()=>Q.build(null,{...input,roadWidth:30,roadLength:5},{demo:true}),/длина проезда/);
A(!UI.controls(Q.demoInput).includes('secondaryWidth'));A(UI.controls(input).includes('secondaryWidth'));
const legacy=Q.build(null,Q.demoInput,{demo:true});A(legacy.result.variants.every(v=>!v.roads));
console.log('PASS roads84: connected strips, explicit alternating footprints, disjoint areas, bay/approach edges, exact balances, safe share, legacy and validation');
