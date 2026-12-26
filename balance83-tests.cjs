'use strict';
const A=require('node:assert/strict'),L=require('./dist/layout77'),B=require('./dist/layout75'),C=require('./dist/vendor/clip'),E=require('./dist/concept796-engine'),Q=require('./dist/quarter800-engine'),V=require('./dist/presentation820-renderer');
const near=(a,b)=>A.ok(Math.abs(a-b)<1e-5,`${a} vs ${b}`),size=q=>q.w*q.h;
const log=x=>console.log('PASS BALANCE83',x);
{
 const origin={x:0,y:0,w:20,h:6};
 const starts=L.bayStarts(origin,false,2.5,2,[origin,{x:2,y:6,w:3.6,h:6}]);
 A(starts.some(x=>Math.abs(x-5.6)<1e-9));A(starts.every(x=>x>=2-1e-6&&x+2.5<=18+1e-6));
 A(L.bayStarts({x:0,y:0,w:6,h:20},true,2.5,2,[{x:6,y:2,w:6,h:3.6}]).some(x=>Math.abs(x-5.6)<1e-9));
 log('exact row positions beyond a wide MGN bay in both axes; valid end clearance');
}
{
 const initial={x:0,y:-1,w:100,h:1},used=[initial],place=(value,occupied)=>{
  // Solid 50 m² rectangle or fraction of a different trial; only one patch per trial.
  if(value>50||occupied.length>1)return null;
  return {x:0,y:0,w:value,h:1};
 };
 const patches=L.reserveGreen(100,used,place);
 near(patches.reduce((n,x)=>n+size(x),0),50);
 A.equal(used[0],initial);A.equal(used.length,2);
 log('best partial green retained instead of discarded by a worse finer trial');
}
{
 const o={parking:10,mgn:2,green:100,kids:null,sport:0,other:20};
 const v={deficits:{parking:5,mgn:0,green:50,kids:null,sport:0,other:null}};
 const a=L.goalCoverage(v,o);near(a.coverage,2/3);A.equal(a.knownGoals,3);A.equal(a.minimum,.5);
 A.equal(L.goalCoverage({deficits:{}},{parking:null,green:0}).coverage,null);
 const make=(count,p,g)=>({count,complete:false,deficits:{parking:p,green:g,mgn:null,kids:null,sport:null,other:null},allocated:{green:100-g}});
 const r=L.selectVariants([make(4,2,20),make(4,0,90),make(4,9,0),make(3,0,0)],{parking:10,green:100});
 A(r.every(x=>x.count===4));A.equal(r[0].variantFocus,'Баланс целей');A(r.some(x=>x.variantFocus==='Парковки и МГН'));A(r.some(x=>x.variantFocus==='Благоустройство'));
 log('equal-weight known positive goal fractions; no missing data as met; no smaller scheme as preferred thanks to lower demand');
}
{
 const c=L.demo(),d={...L.demoInput,count:4,parking:120,mgn:7,green:5000,kids:350,sport:300},snap=JSON.stringify(c);
 const r=L.proposal(c,d),v=r.variants[0],free=C.union(...c.geometry.cells.map(r=>[r]));
 A.equal(v.count,4);A(v.parking.length>=16);A(v.allocated.green>=4375-1e-5);A(r.variants.some(x=>x.parking.length>=33));A.equal(JSON.stringify(c),snap);
 for(const u of r.variants){
  A(!u.complete);A(u.kz<=r.o.kz+1e-6&&u.kpd<=r.o.kpd+1e-6);A(u.buildings.length===4);
  const items=[u.road,...u.paths,...u.buildings.flatMap(x=>x.parts),...u.parking,...Object.values(u.amenities).flat()];
  for(const [i,p] of items.entries()){A(B.area(C.difference([B.rect(p.x,p.y,p.w,p.h)],free))<=1e-5);for(const q of items.slice(i+1))A(L.overlap(p,q)<=1e-6);}
  near(items.reduce((s,p)=>s+size(p),0),u.usedArea);A(u.usedArea<=c.geometry.free+1e-5);
  for(const k of ['green','kids','sport','other']){A(u.allocated[k]<=d[k]+1e-5);near(u.deficits[k],Math.max(0,d[k]-u.allocated[k]));}
  A(u.mgnPlaced<=d.mgn);A(u.parking.length<=d.parking);near(u.deficits.parking,d.parking-u.parking.length);
  near(u.priority.coverage,L.goalCoverage(u,r.o).coverage);
 }
 log('synthetic tight plot: 4 buildings retained, parking/green tradeoffs, independently recomputed polygon geometry and exact physical deficit');
}
{
 const p=E.build({},E.demoInput,{demo:true}),v=E.scene(p);A.equal(v.metrics.find(x=>x.id==='priority:coverage').value,100);
 for(const k of ['parking','green','kids','sport','vegetation'])A.equal(v.normGaps[k],null);
 const q=Q.build({},Q.demoInput,{demo:true}),s=Q.scene(q);A.equal(s.metrics.find(x=>x.id==='priority:coverage').value,100);
 const ring=[[0,0],[12,0],[12,2],[0,2]];const marks=V.surfaceMarks({kind:'path',ring});
 A(marks.length>0&&marks.length<=32);for(const pair of marks)for(const p of pair)A.ok(V.inside(p,ring));
 A.deepEqual(V.surfaceMarks({kind:'path',ring:[[0,0],[1,0],[1,1],[0,1]]}),[]);
 log('real scene contract: geometric score and unknown Model gaps; bounded pedestrian marking inside original path');
}
