'use strict';
// Independent audit of 0.83 quarter optimization. All fixtures synthetic,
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
function verify(p,index,x=null){
 const v=p.result.variants[index], s=Q.scene(p,index),o=p.result.o,g=p.context.geometry;
 const items=s.objects.filter(it=>!it.outlineOnly).flatMap(it=>it.parts),build=s.objects.filter(it=>it.kind==='building'),yard=s.objects.find(it=>it.kind==='yard');
 A.equal(build.length,o.count);A(yard.outlineOnly&&yard.overlapAllowed);
 A.equal(s.normativeStatus,'preliminary');A(s.metrics.every(it=>it.status!=='pass'));
 for(const [i,r] of items.entries()){A(r.w>0&&r.h>0);near(covered(r,g.cells),area(r),Math.max(1e-5,area(r)*1e-8));for(const q of items.slice(i+1))A(overlap(r,q)<=1e-6);}
 near(covered(yard.parts[0],g.cells),area(yard.parts[0]),1e-5);
 for(const [i,b] of build.entries()){
  A(overlap(b.box,yard.parts[0])<=1e-6);for(const q of build.slice(i+1))A(gap(b.box,q.box)>=o.gap-1e-6);
  near(b.footprint,area(b.box));near(b.gross,area(b.box)*b.floors);
  if(p.input.floorHeight!=null)near(b.height,b.floors*p.input.floorHeight);
  A(b.floors>=1&&b.floors<=p.context.limits.floors);A(Number.isSafeInteger(b.floors));
 }
 near(sum(items.map(area)),v.usedArea);near(g.free-v.usedArea,v.unused);
 near(sum(build.map(b=>area(b.box))),v.footprint);near(sum(build.map(b=>area(b.box)*b.floors)),v.gross);near(v.kz,v.footprint/g.land*100);near(v.kpd,v.gross/g.land);A(v.kz<=v.limits.kz+1e-6&&v.kpd<=v.limits.kpd+1e-6);
 near(metric(s,'gfa').value,v.gross);near(metric(s,'kzLimit').value,v.limits.kz);near(metric(s,'kpdLimit').value,v.limits.kpd);
 A.deepEqual(s.floorRange,[Math.min(...build.map(b=>b.floors)),Math.max(...build.map(b=>b.floors))]);A.equal(s.quarterType,v.quarterType||o.quarterType);
 if(o.eff!=null){near(v.sold,v.gross*o.eff/100);near(metric(s,'housing').value,v.sold);if(o.avg!=null){A.equal(v.apartments,Math.floor(v.sold/o.avg));if(o.people!=null)A.equal(v.people,Math.ceil(v.apartments*o.people));}}
 else{A.equal(v.sold,null);A.equal(v.apartments,null);A.equal(v.people,null);}
 A.equal(metric(s,'sales').value,null);
 for(const k of ['parking','mgn','green','kids','sport','other']){
  const actual=k==='parking'?v.parking.length:k==='mgn'?v.parking.filter(b=>b.kind==='mgn').length:sum(v.amenities[k].map(area));
  near(s.placed[k],actual);
  if(o[k]==null){A.equal(v.deficits[k],null);A.equal(metric(s,'deficit:'+k).status,'unknown');}
  else near(v.deficits[k],Math.max(0,o[k]-actual));
 }
 if(v.core&&x){
  const n=M.normalize({land:g.land,footprint:v.footprint,gfa:v.gross,area:v.sold,sales:v.sold,apartments:v.apartments,population:v.people,commercial:v.commercial});
  const z=M.calc(n,{...M.options(x),popMode:'project',reduction:'none'});
  A.equal(v.core.total,z.total);
  for(const [k,id,actual] of [['parking','total',v.parking.length],['green','green40',v.allocated.green],['vegetation','vegetation',v.allocated.green],['kids','kids',v.allocated.kids],['sport','sport',v.allocated.sport]] ){
   const n=Number.isFinite(z[id])?Math.max(0,z[id]-actual):null;A.equal(v.normGaps[k],n);
  }
 }else A(Object.values(v.normGaps).every(n=>n===null));
 return s;
}
let groups=0;const test=(name,fn)=>{fn();console.log('PASS height independent: '+name);groups++};
test('fixed output remains exactly on 0.83 baseline; 0.87 uniform compare explores typology',()=>{
 const fixed=Q.build({},Q.demoInput,{demo:true}),
 uniform=Q.build({},{...Q.demoInput,floorsLow:5,floorsHigh:5,searchModes:'compare'},{demo:true});
 // Captured from the released 0.83 result+scenes on the identical synthetic inputs.
 A.equal(hash([fixed.result,fixed.result.variants.map((_,i)=>Q.scene(fixed,i))]),'9c634df053434c2c8def5b0c292b8d71d6328dfbf0e97d8b312eb1f8af2b93d5');
 A(uniform.result.search.optimization&&uniform.result.search.heightPatterns===1);
 A(new Set(uniform.result.variants.map(v=>v.quarterType)).size>=2);
 A(uniform.result.variants.every(v=>v.buildings.every(b=>b.floors===5)));
 A(uniform.result.variants.every(v=>v.footprint===fixed.result.variants[0].footprint));
});
test('verified synthetic parcel: distinct tradeoffs, objective and physical amounts, independently clipped geometry',()=>{
 const x=project(),s=snap(x),a={...Q.demoInput,searchModes:'compare'},a0=snap(a),p=Q.build(x,a);
 A(p.result.search.optimization&&p.result.search.heightPatterns>1&&p.result.search.tested>1);
 A(p.result.variants.length>=2&&p.result.variants.length<=3);A.equal(snap(x),s);A.equal(snap(a),a0);A(Q.valid(p,x));
 const summaries=p.result.variants.map((v,i)=>{const view=verify(p,i,x);A(v.buildings.every(b=>b.floors>=4&&b.floors<=6));return [view.variantFocus,v.gross,v.normGaps.parking];});
 const vs=p.result.variants,lo=vs.reduce((a,b)=>a.gross<b.gross?a:b),hi=vs.reduce((a,b)=>a.gross>b.gross?a:b);A(lo.gross<hi.gross);A(lo.normGaps.parking<hi.normGaps.parking);
 A(hi.variantFocus.includes('Площадь квартир'));A(lo.variantFocus.includes('Парковки'));
 A(Object.isFrozen(vs[0])&&Object.isFrozen(vs[0].buildings[0]));
 A.deepEqual(Q.build(x,a).result,p.result);
 console.log('Tradeoffs:',JSON.stringify(summaries));
});
test('missing exact row, stricter actual minimum, no interpolation, no range extension, source/stamp guards',()=>{
 const t='4 эт.: Кз 25%, КПЗ 1.5; 6 эт.: Кз 20%, КПЗ 1.2; 7 эт.: Кз 18%, КПЗ 1.1';
 const x=project(t),a={...Q.demoInput,searchModes:'compare'},p=Q.build(x,a);
 A.equal(p.result.search.heightPatterns,4);for(const [i,v] of p.result.variants.entries()){verify(p,i,x);A(v.buildings.every(b=>[4,6].includes(b.floors)));A(v.limits.rows.every(r=>r.exact));A.equal(v.limits.kz,Math.min(25,...v.buildings.map(b=>b.floors===4?25:20)));near(v.limits.kpd,Math.min(1.5,...v.buildings.map(b=>b.floors===4?1.5:1.2)));}
 A.throws(()=>Q.build(x,{...a,floorsHigh:8}),/Этажность/);A.throws(()=>Q.build(x,{...a,floorsHigh:5}),/строк/);
 A.throws(()=>Q.edit(p,0,0,{floors:5},x),/строк/);
 const y=project('4 эт.: Кз 25%, КПЗ 1.5; 5 эт.: Кз 2%, КПЗ 1; 6 эт.: Кз 20%, КПЗ 1.2; 7 эт.: Кз 18%, КПЗ 1.1'),q=Q.build(y,a);
 A(q.result.search.heightRejected>0);A(q.result.variants.every(v=>v.buildings.every(b=>b.floors!==5)));
 const z=structuredClone(x);z.gip.land.provenance.floorTable.parcel='69:99:9999999:999999999999';A(!Q.valid(p,z));A.throws(()=>Q.build(z,a));A.throws(()=>Q.edit(p,0,0,{floors:6},z));A.throws(()=>Q.undo(p,0,z));A.throws(()=>Q.redo(p,0,z));
 A.throws(()=>Q.build({},a,{conditional:true}),/Исторический ГПЗУ/);
});
test('0.87 four-building mixes explore additional combinations without inventing exact rows',()=>{
 const t='4 эт.: Кз 25%, КПЗ 1.5; 6 эт.: Кз 20%, КПЗ 1.2; 7 эт.: Кз 18%, КПЗ 1.1';
 const x=project(t),a={...Q.demoInput,count:4,searchModes:'compare'},before=snap(x),p=Q.build(x,a);
 A(p.result.search.heightPatterns>4);
 const candidates=p.result.search.heightEnvelopes;
 A(candidates.some(v=>v.floors.filter(f=>f===6).length===1));
 A(candidates.some(v=>v.floors.filter(f=>f===6).length===3));
 A(candidates.every(v=>v.floors.every(f=>[4,6].includes(f))));
 for(const [i,v] of p.result.variants.entries()){verify(p,i,x);A(v.buildings.every(b=>[4,6].includes(b.floors)));A(v.limits.rows.every(r=>r.exact));}
 A.equal(snap(x),before);
});
test('optimized scene manual height edit, undo and redo are separate immutable scenarios',()=>{
 const x=project(),p=Q.build(x,{...Q.demoInput,searchModes:'compare'}),state=snap(p),old=p.result.variants[0],b=old.buildings[0],f=b.floors===4?6:4,projectState=snap(x);
 const a=Q.edit(p,0,0,{floors:f},x),v=a.result.variants[0];verify(a,0,x);A.equal(v.variantFocus,'Ручное уточнение');A.equal(snap(p),state);A.equal(snap(x),projectState);A.equal(a.basePlan,p.basePlan);A.equal(a.result.variants[1],p.result.variants[1]);near(v.gross-old.gross,(f-b.floors)*area(b.box));
 A(Q.history(a,0).canUndo);const u=Q.undo(a,0,x);A.equal(u.result.variants[0],old);const r=Q.redo(u,0,x);A.equal(r.result.variants[0],v);A(!Q.history(r,0).canRedo);
 const shared=Q.exportShare(a);A(!snap(shared).includes(cad)&&!snap(shared).includes(source)&&!snap(shared).includes('Учебный документ'));A(shared.scenes.every(s=>s.bounds.minX===0&&s.bounds.minY===0));
 const draft=Q.exportDraft(a);A.equal(draft.edits[0].floors,f);A.equal(draft.scenes[0].objects.find(b=>b.kind==='building').floors,f);
});
test('impossible physical goals and missing quantities remain deficits/unknown, not success',()=>{
 const x={},a={...Q.demoInput,searchModes:'compare',parking:100,mgn:5,green:5000,kids:'',sport:'',eff:'',avg:'',people:''},p=Q.build(x,a,{demo:true});
 A(p.result.variants.length);for(const [i,v] of p.result.variants.entries()){verify(p,i);A(v.deficits.parking>0);A.equal(v.deficits.kids,null);A.equal(v.deficits.sport,null);A(!v.complete);}
 const impossible=Q.build(x,{...a,count:4,width:45,depth:55},{demo:true});A.equal(impossible.result.variants.length,0);A(impossible.result.reason);
});
test('concave plot and exclusion with different typologies, disjoint sources and genuine height diversity',()=>{
 const m={...structuredClone(map),polys:[[[[0,0],[150,0],[150,110],[85,110],[85,70],[0,70]]]]};
 const x=project(null,m),before=snap(x),a={...Q.demoInput,searchModes:'compare',quarterType:'sections',count:3,parking:10,green:500},p=Q.build(x,a);
 A(p.result.variants.length>=2);A(p.result.search.typologies.length===3);
 for(let i=0;i<p.result.variants.length;i++)verify(p,i,x);
 A(new Set(p.result.variants.map(v=>v.buildings.map(b=>b.floors).sort((a,b)=>a-b).join('/'))).size>1);
 A(p.result.variants.some(v=>v.quarterType==='sections'||v.quarterType==='towers'));
 A.equal(snap(x),before);
 const QUi=require('./dist/quarter800-ui');
 A.match(QUi.controls(a),/value="compare" selected/);
 for(let i=0;i<p.result.variants.length;i++){const scene=Q.scene(p,i),leader=QUi.summary(scene,false),engineer=QUi.summary(scene,true);
  A(leader.includes(scene.variantFocus)&&leader.includes(QUi.labels[scene.quarterType]));
  A(!leader.includes('q800detail'));A(engineer.includes('q800detail')&&engineer.includes('Источник ограничения'));
  A(leader.includes('Это не заключение о соблюдении норм.'));
 }
});
console.log('PASS '+groups+' independent height83 groups');
