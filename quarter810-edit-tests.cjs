'use strict';
// Independent 0.81 geometry/editor assertions. All project sources and coordinates
// below are synthetic. No external API or registered site is accessed.
const A=require('node:assert/strict'),Q=require('./dist/quarter800-engine'),E=require('./dist/concept796-engine'),L=require('./dist/layout75'),V=require('./dist/layout77'),G=require('./dist/map-engine'),R=require('./dist/review34-engine'),Z=require('./dist/zone57'),M=require('./dist/model'),C=require('./dist/vendor/clip'),O=require('./dist/osm799-engine');
const near=(x,y,e=1e-6)=>A(Math.abs(x-y)<=e,x+' != '+y),area=r=>r.w*r.h,sum=a=>a.reduce((s,v)=>s+v,0),rect=L.rect,snapshot=x=>JSON.stringify(x),metric=(s,id)=>s.metrics.find(x=>x.id===id);
const qdemo=()=>Q.build({},Q.demoInput,{demo:true});
let groups=0;function test(n,f){f();groups++;console.log('PASS '+n)}
const cad='69:99:9999999:999999999987', source='Синтетический контроль WGS84';
const map={cad,source,origin:[-20,40],region:'tver',polys:[[rect(0,0,120,100)]],zones:[{name:'Контрольный запрет',kind:'zouit',mode:'foot',polys:[[rect(0,0,15,100)]]}],opt:{...G.defaults,setback:3,kz:25,limit:10},coverageIncomplete:false};
function project(table){
 const x={opt:{name:'Учебный проект',region:'tver',scope:'shared',contour:'lot',stage:'pd'},shared:{land:12000},houses:[{name:'Дом 1',method:'direct'}],gip:{land:{cad,land:12000}},maps30:[structuredClone(map)],review34:{sources:[],layers:'reviewed',useGeometry:true,layerProof:'Синтетический контроль',geometryStamp:R.mapStamp(map)}};
 if(table){x.gip.land.floorTable=table;x.gip.land.provenance={floorTable:{parcel:cad,value:table,sources:[{parcel:cad,kind:'gpzu',file:'Учебный ГПЗУ',page:5}]}};x.planning={site:{cad,floorTable:table}};}
 x.maps30[0]=Z.decide(x.maps30[0],0,{status:'ban',scope:'building',confirmed:true,doc:'Учебный документ',date:'2025-01-01',clause:'Раздел условный',note:'Учебный запрет'},{context:Z.projectContext(x)});
 x.review34.geometryStamp=R.mapStamp(x.maps30[0]);x.review34.geometryContext=R.context(x);
 for(const [key,value] of [['kz','25'],['kpd','1.5'],['floors','7'],['vri','yes']])x.review34.sources.push({key,value,doc:'Учебный документ',edition:'Дата условна',clause:'Раздел условный',scope:'Учебная применимость',decision:'applies',context:R.context(x)});return x;
}
function verify(p,index=0){
 const v=p.result.variants[index],s=Q.scene(p,index),items=s.objects.filter(x=>!x.outlineOnly).flatMap(x=>x.parts),build=s.objects.filter(x=>x.kind==='building'),yard=s.objects.find(x=>x.kind==='yard');
 A(yard.outlineOnly&&yard.overlapAllowed);near(L.area(C.difference([rect(yard.parts[0].x,yard.parts[0].y,yard.parts[0].w,yard.parts[0].h)],s.free)),0);
 for(let i=0;i<items.length;i++){const a=items[i];near(L.area(C.difference([rect(a.x,a.y,a.w,a.h)],s.free)),0);for(const b of items.slice(i+1))A(V.overlap(a,b)<=1e-6)}
 for(let i=0;i<build.length;i++){const a=build[i];A(V.overlap(a.box,yard.parts[0])<=1e-6);for(const b of build.slice(i+1))A(L.dist(a.box,b.box)>=p.result.o.gap-1e-6)}
 near(sum(items.map(area)),v.usedArea);near(v.freeArea-v.usedArea,v.unused);near(sum(build.map(b=>sum(b.parts.map(area)))),v.footprint);near(sum(build.map(b=>sum(b.parts.map(area))*b.floors)),v.gross);near(v.kz,v.footprint/p.context.geometry.land*100);near(v.kpd,v.gross/p.context.geometry.land);A(v.kz<=v.limits.kz+1e-6&&v.kpd<=v.limits.kpd+1e-6);
 A.equal(metric(s,'kzLimit').value,v.limits.kz);A.equal(metric(s,'kpdLimit').value,v.limits.kpd);A.deepEqual(s.floorRange,[Math.min(...build.map(b=>b.floors)),Math.max(...build.map(b=>b.floors))]);A.equal(s.normativeStatus,'preliminary');A(s.metrics.every(x=>x.status!=='pass'));A.equal(metric(s,'sales').value,null);A.equal(metric(s,'budget:housing').value,null);
 A.equal(s.placed.parking,v.parking.length);A.equal(s.placed.mgn,v.mgnPlaced);A(v.mgnPlaced<=v.parking.length);for(const k of ['green','kids','sport','other'])near(v.allocated[k],sum(v.amenities[k].map(area)));
 // Every nonzero retained approach is a correctly generated straight corridor,
 // lands on current building and road, and satisfies current path width.
 for(const path of v.paths){const b=v.buildings[path.id-1],raw=V.connectedPath(b.box,v.road,v.vertical,p.result.o.pathWidth);A(raw?.some(r=>['x','y','w','h'].every(k=>Math.abs(r[k]-path[k])<=1e-6)));}
 A(v.approachCount>=v.paths.length&&v.approachCount<=v.count);A(v.approachCount===v.count||!v.complete);return s;
}

test('translation and centre-preserving rotation; area, objects, identity, branches and exact geometry',()=>{
 const p=qdemo(),snap=snapshot(p),v=p.result.variants[0],b=v.buildings[0];A(Object.isFrozen(v)&&Object.isFrozen(b));A.equal(Q.history(p,0).canUndo,false);
 const a=Q.edit(p,0,0,{dx:1},{}),n=a.result.variants[0];A.notEqual(a,p);A.equal(a.basePlan,p.basePlan);A.equal(a.context,p.context);A.equal(a.free,p.free);A.equal(a.result.variants[1],p.result.variants[1]);A.equal(a.result.variants[2],p.result.variants[2]);A.equal(snapshot(p),snap);
 near(n.buildings[0].box.x,b.box.x+1);near(n.buildings[0].box.y,b.box.y);near(n.footprint,v.footprint);near(n.gross,v.gross);A.deepEqual(n.parking,v.parking);A.deepEqual(n.amenities,v.amenities);A.deepEqual(n.road,v.road);A.deepEqual(n.yard,v.yard);
 const turn=Q.edit(p,0,0,{rotate:90},{}),t=turn.result.variants[0].buildings[0];near(t.box.w,b.box.h);near(t.box.h,b.box.w);near(t.box.x+t.box.w/2,b.box.x+b.box.w/2);near(t.box.y+t.box.h/2,b.box.y+b.box.h/2);A.equal(t.flipped,!b.flipped);A.equal(snapshot(p),snap);verify(a);verify(turn);A(Q.valid(turn,{}));
 A.equal(Q.edit(p,0,0,{dx:0,dy:0,rotate:0,floors:b.floors},{}),p);
});
test('rejected overlaps, exclusion mask, edge, yard, strict gap, malformed operations and missing genuine plan',()=>{
 const p=qdemo(),v=p.result.variants[0],b=v.buildings[0].box,other=v.buildings[2].box,snap=snapshot(p),to=q=>({dx:q.x-b.x,dy:q.y-b.y});
 const rejects=[to(v.road),to(v.parking[0]),to(v.yard),to(v.amenities.green[0]),to(other),{dx:-1000},{dy:1000},{dx:-b.x+1},{dx:NaN},{dy:Infinity},{dx:'1'},{dx:1e10},{rotate:45},{rotate:NaN},{floors:0},{floors:5.5},{floors:'6'},{floors:8},{rotation:90,rotate:90},{x:1}];
 for(const patch of rejects){A.throws(()=>Q.edit(p,0,0,patch,{}),undefined,snapshot(patch));A.equal(snapshot(p),snap);A.deepEqual(Q.history(p,0),{canUndo:false,canRedo:false,undoCount:0,redoCount:0,limit:30});}
 // Non-overlapping rectangles less than the requested 5 m apart are rejected.
 const close={dx:-1,dy:other.y-(b.y+b.h)-1};A.throws(()=>Q.edit(p,0,0,close,{}),/интервал/);
 A.throws(()=>Q.edit(p,-1,0,{dx:1},{}));A.throws(()=>Q.edit(p,0,99,{dx:1},{}));A.throws(()=>Q.edit(JSON.parse(snap),0,0,{dx:1},{}));
});
test('floor edits recompute independent quantities and actual selected floor range; norm unknowns remain unknown in demo',()=>{
 const p=qdemo(),b=p.result.variants[0],e=Q.edit(p,0,0,{floors:5},{}),v=e.result.variants[0];near(v.gross-b.gross,200);near(v.footprint,b.footprint);near(v.sold,v.gross*.7);A.equal(v.apartments,Math.floor(v.sold/48));A.equal(v.people,Math.ceil(v.apartments*2));near(v.commercial,v.gross*.05);A.equal(v.normGaps.parking,null);A.deepEqual(v.deficits,b.deficits);A.deepEqual(Q.scene(e).floorRange,[4,6]);verify(e);
 const e2=Q.edit(e,0,1,{floors:7},{});A.deepEqual(Q.scene(e2).floorRange,[4,7]);const uniform=Q.edit(Q.edit(Q.edit(p,0,0,{floors:5},{}),0,1,{floors:5},{}),0,2,{floors:5},{});A.deepEqual(Q.scene(uniform).floorRange,[5,5]);A(Q.scene(uniform).warnings.some(x=>x.startsWith('Единая этажность.')));verify(e2);verify(uniform);
});
test('approaches are recomputed, not carried stale; blocked direct approach is explicit deficit',()=>{
 const p=qdemo(),old=p.result.variants[0],m=Q.edit(p,0,0,{dx:-25,dy:-5},{}),v=m.result.variants[0];A.notDeepEqual(v.paths,old.paths);A(v.approachCount<old.approachCount);A.equal(v.complete,false);A.equal(metric(Q.scene(m),'approach').status,'deficit');verify(m);
 const u=Q.undo(m,0,{});A.deepEqual(u.result.variants[0],old);A.equal(Q.history(u,0).canRedo,true);
});
test('undo/redo per variant; branch isolation, no-op/invalid preserve stacks and new edit clears redo',()=>{
 const p=qdemo(),a=Q.edit(p,0,0,{dx:1},{}),b=Q.edit(a,0,0,{floors:5},{}),c=Q.edit(b,1,1,{floors:5},{});A.equal(Q.history(c,0).undoCount,2);A.equal(Q.history(c,1).undoCount,1);
 const u=Q.undo(c,0,{});A.equal(u.result.variants[0],a.result.variants[0]);A.equal(u.result.variants[1],c.result.variants[1]);A.equal(Q.history(u,0).redoCount,1);A.throws(()=>Q.edit(u,0,0,{dx:1e6},{}));A.equal(Q.history(u,0).redoCount,1);
 const r=Q.redo(u,0,{});A.equal(r.result.variants[0],b.result.variants[0]);A.equal(Q.history(r,0).canRedo,false);const first=Q.undo(Q.undo(r,0,{}),0,{});A.equal(first.result.variants[0],p.result.variants[0]);A.equal(Q.undo(first,0,{}),first);A.equal(Q.history(first,0).redoCount,2);
 const fork=Q.edit(first,0,0,{floors:7},{});A.equal(Q.history(fork,0).redoCount,0);A.equal(Q.history(first,0).redoCount,2);A.equal(Q.history(fork,1).undoCount,1);A.equal(Q.redo(fork,0,{}),fork);verify(fork);
});
test('history deliberately bounded, current revision and edits remain exact beyond the retained window',()=>{
 let p=qdemo();for(let i=0;i<34;i++)p=Q.edit(p,0,0,{floors:i%2?4:5},{});A.equal(Q.history(p,0).undoCount,30);A.equal(Q.scene(p).editRevision,34);A.equal(p.manualEdits.length,30);
 for(let i=0;i<31;i++)p=Q.undo(p,0,{});A.equal(Q.history(p,0).undoCount,0);A.equal(Q.history(p,0).redoCount,30);A.equal(Q.scene(p).editRevision,4);for(let i=0;i<30;i++)p=Q.redo(p,0,{});A.equal(Q.scene(p).editRevision,34);verify(p);
});
test('actual mixed-floor exact row minimum after editing; absent rows and stricter Kz/KPD both reject',()=>{
 const x=project('4 эт.: Кз 25%, КПЗ 1.5; 5 эт.: Кз 2%, КПЗ 1; 6 эт.: Кз 20%, КПЗ 1.2; 7 эт.: Кз 18%, КПЗ 1.1');const p=Q.build(x,Q.demoInput),snapshotProject=snapshot(x),initial=snapshot(p);A.deepEqual(p.result.variants[0].limits.rows.map(r=>r.floor),[4,6]);A(Q.scene(p).limits.rows.every(r=>r.exact));A.equal(metric(Q.scene(p),'kzLimit').value,20);
 A.throws(()=>Q.edit(p,0,0,{floors:3},x),/строка/);A.throws(()=>Q.edit(p,0,0,{floors:5},x),/предел Кз/);A.equal(snapshot(p),initial);
 const e=Q.edit(p,0,0,{floors:7},x);A.deepEqual(Q.scene(e).limits.rows.map(r=>r.floor),[4,6,7]);A.equal(metric(Q.scene(e),'kzLimit').value,18);A.equal(metric(Q.scene(e),'kpdLimit').value,1.1);A.equal(metric(Q.scene(e,1),'kzLimit').value,20);
 // Removing the restrictive floor recomputes the limit for actual floors;
 // it does not leave the minimum of the initial or another variant stale.
 const back=Q.edit(e,0,0,{floors:4},x);A.equal(metric(Q.scene(back),'kzLimit').value,20);A.equal(metric(Q.scene(back),'kpdLimit').value,1.2);A.equal(snapshot(x),snapshotProject);verify(e);verify(back);
 const y=project('4 эт.: Кз 25%, КПЗ 1.5; 5 эт.: Кз 25%, КПЗ 0.1; 6 эт.: Кз 20%, КПЗ 1.2; 7 эт.: Кз 18%, КПЗ 1.1'),q=Q.build(y,Q.demoInput);A.throws(()=>Q.edit(q,0,0,{floors:5},y),/предел КПЗ/);
});
test('real synthetic verified context: independent Model quantities, known gaps, immutable project, OSM source intact and stale rejection',()=>{
 const x=project(),snap=snapshot(x),p=Q.build(x,Q.demoInput),q=Q.edit(p,0,0,{floors:7},x),v=q.result.variants[0],s=verify(q);A(Q.valid(q,x));A(E.valid(q.basePlan,x));A.equal(q.basePlan,p.basePlan);A.equal(snapshot(x),snap);
 const mv=M.normalize({land:x.shared.land,footprint:v.footprint,gfa:v.gross,area:v.sold,sales:v.sold,apartments:v.apartments,population:v.people,commercial:v.commercial});const model=M.calc(mv,{...M.options(x),popMode:'project',reduction:'none'});
 A.equal(v.core.total,model.total);A.equal(v.core.doo,model.doo);A.equal(v.core.school,model.school);A.equal(v.normGaps.parking,Math.max(0,model.total-v.parking.length));A.equal(metric(s,'norm:parking').value,model.total);A.equal(metric(s,'normGap:parking').value,v.normGaps.parking);A.equal(metric(s,'norm:school').value,v.core.school);A.equal(metric(s,'actual:school').value,null);
 const ctx=O.forPlan(q.basePlan,x,{confirmed:true,radiusM:400}),tr=G.projection(map.origin);for(const o of s.objects.filter(x=>x.kind==='building')){const [lon,lat]=tr.out([o.box.x,o.box.y]),r=ctx.toLocal(O.project(ctx.frame,{lat,lon}));near(r.x,o.box.x);near(r.y,o.box.y);}
 const pub=Q.exportShare(q),full=Q.exportDraft(q),safe=snapshot(pub);A(!safe.includes(cad)&&!safe.includes(source)&&!safe.includes('Учебный документ')&&!safe.includes('edits')&&!safe.includes('tableSource'));A(pub.scenes.every(s=>s.bounds.minX===0&&s.bounds.minY===0));A.equal(pub.scenes[0].objects.find(x=>x.id==='building-0').floors,7);A.deepEqual(pub.scenes[0].normGaps,v.normGaps);A.equal(metric(pub.scenes[0],'normGap:parking').value,v.normGaps.parking);A.equal(full.edits[0].floors,7);A.equal(full.scenes[0].source,source);
 const stale=structuredClone(x);stale.maps30[0].opt.setback=5;A(!Q.valid(q,stale));A.throws(()=>Q.edit(q,0,0,{dx:1},stale),/изменился/);A.throws(()=>Q.undo(q,0,stale),/изменился/);A.throws(()=>Q.redo(q,0,stale),/изменился/);A.throws(()=>Q.edit(q,0,0,{dx:1}),/недоступен/);A.throws(()=>O.forPlan(q.basePlan,stale,{confirmed:true,radiusM:400}));
});

// Synthetic historical-GPZU fixture independently exercises the original bound
// source path with unknown CRS. No data leaves this test process.
function historical(){
 const I=require('./dist/intake781'),x={opt:{name:'Учебный проект',region:'tver',scope:'shared',contour:'lot',stage:'pd'},shared:{land:12000},houses:[{name:'Дом 1',method:'direct'}],planning:{site:{cad}},gip:{land:{cad,land:12000},normative:{quick:{passportMode:'concept',passportCase:'1'}}}};
 const gp={name:'Учебный ГПЗУ.txt',kind:'gpzu',pages:[{page:1,text:'Градостроительный план земельного участка\nГородской округ город Тверь\n(муниципальный район или городской округ)\nКадастровый номер земельного участка: '+cad+'\nПлощадь земельного участка: 12 000 м²\nДата выдачи 01.01.2026'},{page:2,text:'Земельный участок расположен в территориальной зоне многоэтажной жилой застройки до 17 этажей (Ж5). Установлен градостроительный регламент.\n№ Коэффициент застройки Коэффициент плотности застройки\nЭтажность\nп/п земельного участка (Кз) земельного участка (Кпз)\n1 9 0,38 3,42\n2 10 0,30 3,00\n3 11 0,25 2,75\n4 12 0,23 2,76\n5 13 0,23 2,99\n6 14 0,23 3,22\n7 15 0,23 3,45\n8 16 0,15 2,40\n9 17 0,15 2,55\nПри строительстве многоквартирных домов с переменной этажностью.'}]};
 const a=I.autoGpzu(x,[gp]).state;A(a.gip.land.gpzu);
 const p={...structuredClone(map),source:'Учебный исторический ГПЗУ',origin:null,polys:[[rect(100000,500000,120,100)]],coverageIncomplete:true};
 const placement=[[rect(100010,500010,100,80)]];
 p.zones=[{kind:'pzz',mode:'check',name:'Историческая зона ОКС',polys:placement},{kind:'zouit',mode:'check',name:'Известное ограничение',polys:[[rect(100030,500020,10,10)]]}];
 p.gpzu797={kind:'gpzu-coordinate-preview',declaredArea:12000,coordinateArea:12000,doc:a.gip.land.gpzu,parcelPage:1,placementPage:2,placementPolys:placement,axis:'Y/X',historical:true,stamp:''};
 const m=p.gpzu797;m.stamp=JSON.stringify([p.cad,p.region,p.polys,m.declaredArea,m.placementPolys,m.doc,m.parcelPage,m.placementPage]);a.maps30=[p];return a;
}
test('historical conditional edits keep exact original floor, mask and local-only georeference',()=>{
 const x=historical(),before=snapshot(x),goals=Q.takeGoals(x,Q.demoInput),input={...Q.demoInput,...goals.input,proof:'Учебные эскизные габариты, контроль',confirmed:true,count:3,parking:10,mgn:1,green:180,kids:80,sport:50,other:0,floorsLow:10,floorsHigh:10};
 const p=Q.build(x,input,{conditional:true});A(p.result.variants.length);A(Q.valid(p,x));A(p.conditional);A.throws(()=>Q.edit(p,0,0,{floors:11},x),/Исторический ГПЗУ/);A.throws(()=>Q.edit(p,0,0,{dx:1000},x));
 let edited;for(const patch of [{dx:1},{dx:-1},{dy:1},{dy:-1},{rotate:90}]){try{edited=Q.edit(p,0,0,patch,x);break;}catch(_){}}A(edited);A(edited.conditional);A(Q.valid(edited,x));A.equal(edited.basePlan,p.basePlan);const scene=verify(edited);A.deepEqual(scene.floorRange,[10,10]);A.match(scene.warnings[0],/Исторический ГПЗУ/);A.equal(metric(scene,'kzLimit').value,30);A.equal(metric(scene,'kpdLimit').value,3);A(Q.exportShare(edited).conditional);A.throws(()=>O.forPlan(edited.basePlan,x,{confirmed:true,radiusM:400}));A.equal(snapshot(x),before);
});
test('quarter estimate uses only shared reviewed rate, updates with floors, excludes cost from share',()=>{
 const Econ=require('./dist/economy75'),x=project(),rate={buildBasis:'realizable',realizableRate:1234,realizableSource:'Синтетическая ставка',coverage:{land:false}};
 x.economy75={cases:[rate,rate,rate],basis:Econ.model(x).b,reviewedAt:'2026-01-01T00:00:00Z'};
 A.equal(metric(Q.scene(Q.build(x,Q.demoInput)),'budget:housing').value,null);x.economy75.sensitivityKey=Econ.quantities(x)[0].sensitivityKey;
 const p=Q.build(x,Q.demoInput),e=Q.edit(p,0,0,{floors:7},x);
 near(metric(Q.scene(p),'budget:housing').value,p.result.variants[0].sold*1234);
 near(metric(Q.scene(e),'budget:housing').value,e.result.variants[0].sold*1234);
 A.equal(metric(Q.scene(e),'sales').value,null);
 A(!JSON.stringify(Q.exportShare(e)).includes('Синтетическая ставка'));
 A(!JSON.stringify(Q.exportShare(e)).includes('budget:housing'));
 x.economy75.cases[1]={...rate,realizableRate:1235};
 A.equal(metric(Q.scene(Q.build(x,Q.demoInput)),'budget:housing').value,null);
});
console.log('PASS '+groups+' Quarter810 editor groups');
