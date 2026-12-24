'use strict';
const A=require('node:assert/strict'),P=require('./dist/plananalytics82'),Q=require('./dist/quarter800-engine'),E=require('./dist/concept796-engine'),U=require('./dist/concept796'),C=require('./dist/context799-ui'),R=require('./dist/presentation820-renderer');
const p=Q.build({},Q.demoInput,{demo:true}),scene=Q.scene(p,0),snap=JSON.stringify(scene),d=P.decorate(scene,{opt:{housingClass:'business'}}),b=d.objects.find(x=>x.kind==='building');
const eq=(a,b)=>A.deepEqual(a,b); 
const card=P.card(d,b.id);A.equal(card.rows.find(r=>r.label==='Пятно корпуса').value,b.footprint);A.equal(card.rows.find(r=>r.label==='Надземная площадь').value,b.gross);A.equal(card.rows.find(r=>r.label==='Квартирография корпуса').value,null);A.equal(card.rows.find(r=>r.label==='Стоимость корпуса').value,null);A.equal(d.analysisClass.label,null);A.equal(P.scenarioClass({...d,demo:false},{opt:{housingClass:'business'}}).label,'Бизнес (нижняя граница)');A(!P.card(d,'missing'));
const yard=P.card(d,'yard');A(yard.notes.some(x=>x.includes('повторно')));const parking=d.objects.find(x=>x.kind==='mgn');A.equal(P.card(d,parking.id).rows.at(-1).value,1);A(P.card(d,parking.id).notes[0].includes('общую'));
A(P.overview(d).rows.some(x=>x.label.includes('школе')));A(P.overview(d).notes.join(' ').includes('без маркеров'));
for(const conn of d.analysisConnections){const path=d.objects.find(x=>x.id===conn.pathId),building=d.objects.find(x=>x.id===conn.buildingId);A(path&&building);A(conn.point.every(Number.isFinite));A(P.card(d,conn.id).notes[0].includes('не согласованный'));}
A.equal(P.contact({x:0,y:0,w:1,h:1},{x:1,y:1,w:1,h:1}).length,0);A.equal(P.connections({...d,objects:d.objects.filter(x=>x.kind!=='road')}).length,0);
const svg=U.svgMarkup(d);A(svg.includes('data-c796-object="connection-'));A(!U.svgMarkup(d,{visibility:{connections:false}}).includes('data-c796-object="connection-'));A(!U.svgMarkup(d,{visibility:{floorLabels:false}}).includes('c796buildingLabel'));
const w=C.projectWorld(d);A(w.green.every(x=>x.id));A(w.road.every(x=>x.id));eq(w.connections,d.analysisConnections);eq(R.prepare(d,null).world.connections,d.analysisConnections);
const cam=C.fit(w),pick=C.pickCanvas(w,cam,800,600,-100,-100,{project:true,road:true,green:true,parcel:true});A.equal(pick,'');
A.equal(JSON.stringify(scene),snap);eq(d.metrics,scene.metrics);console.log('PASS PlanAnalytics82: true object/aggregate sources, unknowns, no double count, positive geometric connections, SVG independent controls, world IDs, no background pick, immutable TEP');
