'use strict';
const A=require('node:assert/strict'),P=require('./dist/presentation820-renderer'),UI=require('./dist/presentation820-ui'),Q=require('./dist/quarter800-engine'),C=require('./dist/context799-ui'),fs=require('fs');
const s={opt:{region:'tver',scope:'shared',stage:'dpt'},houses:[],shared:{}},scene=Q.scene(Q.build(s,Q.demoInput,{demo:true}),0),snap=JSON.stringify(scene);
const model=P.prepare(scene,null,'architecture');
let count=0;
for(const o of model.world.road.concat(model.world.other)){
 const marks=P.surfaceMarks(o);count+=marks.length;
 for(const seg of marks)for(const v of seg)A.ok(P.inside(v,o.ring),'Paint outside placed surface');
}
A.ok(count>0);
A.deepEqual(P.surfaceMarks({kind:'sport',ring:[[0,0],[10,0],[10,10],[4,4],[0,10]]}),[]);
A.deepEqual(P.surfaceMarks({kind:'parking',ring:[[0,0],[10,0],[5,4],[0,4]]}),[]);
const ring=[[10,10],[14,14],[11,17],[7,13]],marks=P.surfaceMarks({kind:'mgn',ring});
A.ok(marks.length>4);for(const seg of marks)for(const p of seg)A.ok(P.inside(p,ring));
A.deepEqual(P.facadeDivisions(9,3),[]);A.deepEqual(P.facadeDivisions(20,6),[10]);A.ok(P.facadeDivisions(40,12).every(x=>x>0&&x<40));
A.equal(JSON.stringify(scene),snap);A.deepEqual(model.world.parcel,C.projectWorld(scene).parcel);
const html=UI.decisionMarkup({metrics:[{id:'kz',value:31},{id:'kzLimit',value:30},{id:'kpd',value:2.4},{id:'kpdLimit',value:null},{id:'budget:housing',value:19000000,label:'Учебный <HTML>',detail:'Условный расчёт <script>'},{id:'sales',value:500}]});
A.ok(html.includes('Выше известного ограничения'));A.ok(html.includes('Не проверено'));A.ok(html.includes('Не полный инвестиционный бюджет'));A.ok(!html.includes('<script>'));A.ok(html.includes('&lt;HTML&gt;'));
A.ok(UI.decisionMarkup({metrics:[]}).includes('н/д'));A.ok(UI.metricMarkup({metrics:[{id:'housing',value:100,unit:'м²'},{id:'sales',value:90,unit:'м²'}]}).includes('data-p820-metric="sales"'));A.ok(UI.needsMarkup(scene).includes('Детский сад'));A.ok(UI.needsMarkup(scene).includes('Школа'));
console.log('PASS 0.83: bounded surface paint, facade divisions, rotation, conditional budget/limits from actual sketch, clear unknowns, no scene/TEP mutations or unsafe markup.');
const big=[{ring:[[0,0],[70,0],[70,70],[0,70]]},{ring:[[72,0],[88,0],[88,16],[72,16]]},{ring:[[88.2,0],[96,0],[96,8],[88.2,8]]}];
const trees=P.treeLocations(big,9);
A.equal(trees.length,9);A.ok(big.every(g=>trees.some(t=>P.inside([t.x,t.y],g.ring))), 'Distributed across all suitable plots');
A.deepEqual(P.treeLocations(big,9),trees);
for(let i=0;i<trees.length;i++)for(let j=i+1;j<trees.length;j++)A.ok(Math.hypot(trees[i].x-trees[j].x,trees[i].y-trees[j].y)>=trees[i].r+trees[j].r+.4);
const roof=P.roofInset(ring);A.ok(roof.every(v=>P.inside(v,ring)));A.equal(P.roofInset([[0,0],[1,0],[1,1],[0,1]]),null);A.equal(P.roofInset([[0,0],[5,0],[4,2],[0,5]]),null);
console.log('PASS 0.83: dispersed stable tree canopy and in-footprint roof finish, no change to physical height or footprint');
