'use strict';
const A=require('node:assert/strict'),fs=require('fs'),Q=require('./dist/quarter800-engine'),C=require('./dist/context799-ui'),P=require('./dist/presentation820-renderer'),UI=require('./dist/presentation820-ui');
const state={opt:{region:'tver',scope:'shared',stage:'dpt'},houses:[],shared:{}},before=JSON.stringify(state),p=Q.build(state,Q.demoInput,{demo:true}),scene=Q.scene(p,0),snap=JSON.stringify(scene),project=C.projectWorld(scene);
let n=0;function test(label,fn){fn();console.log('PASS',++n,label);}
test('all presentation presets preserve genuine building geometry, floor count and scene',()=>{
 for(const t of Object.keys(P.palettes)){const m=P.prepare(scene,null,t),parts=m.world.building.filter(x=>x.project);
 A.deepEqual(parts.map(({ring,id,floors,height})=>({ring,id,floors,height})),project.building.map(({ring,id,floors,height})=>({ring,id,floors,height})));
 A.deepEqual(m.world.parcel,project.parcel);A.equal(m.buildingCount,3);A.equal(m.preset,t);A.equal(m.demo,true);A.match(m.source,/Учебное/);A.ok(m.frame.size>0);A.equal(JSON.stringify(scene),snap);}
});
test('real scene never fabricates surrounding buildings, roads or streets and preserves placed geometry',()=>{const real={...scene,demo:false},m=P.prepare(real,null,'architecture'),w=C.projectWorld(real);A.equal(m.demo,false);A.equal(m.world.building.length,w.building.length);A.deepEqual(m.world.road,w.road);A.deepEqual(m.world.green,w.green);A.deepEqual(m.world.other,w.other);A.ok(m.world.building.every(o=>o.project));A.match(m.source,/не смоделирована/);});
test('verified standalone OSM world combines only surrounding features and is denied for conditional/demo scenes',()=>{
 const environment={building:[{ring:[[200,20],[210,20],[210,30],[200,30]],height:14,color:'#bbb',project:false}],road:[{line:[[200,10],[210,10]],kind:'street'}],green:[{ring:[[220,20],[230,20],[230,30],[220,30]]}],parcel:[],other:[]};
 const real={...scene,demo:false},m=P.prepare(real,null,'model',{world:environment}),base=P.prepare(real,null,'model');A.equal(m.aligned,true);A.match(m.source,/WGS84/);A.equal(m.world.building.length,base.world.building.length+1);A.deepEqual(m.world.building.filter(o=>o.project),base.world.building.filter(o=>o.project));A.deepEqual(m.trees,base.trees);
 for(const wrong of [{...scene,conditional:true},scene])A.equal(P.prepare(wrong,null,'model',{world:environment}).aligned,false);
 A.equal(P.prepare(real,null,'model',{world:{...environment,building:[{...environment.building[0],project:true}]}}).aligned,false);
 A.equal(P.prepare(real,null,'model',{world:{...environment,parcel:[environment.building[0].ring]}}).aligned,false);
});
test('trees are deterministic, capped and inside placed green only, none without green',()=>{const m=P.prepare(scene,null,'architecture');A.ok(m.trees.length>0&&m.trees.length<=96);A.deepEqual(m.trees,P.prepare(scene,null,'model').trees);for(const t of m.trees){A.ok(project.green.some(g=>P.inside([t.x,t.y],g.ring)));}
 const bare={...scene,objects:scene.objects.filter(o=>o.kind!=='green')};A.equal(P.prepare(bare,null,'light').trees.length,0);A.deepEqual(P.treeLocations([]),[]);});
test('compact TEP view reads original numeric metric IDs, preserves unknowns and honest status',()=>{const rows=UI.metrics(scene);for(const r of rows){const a=scene.metrics.find(x=>x.id===r.id);A.equal(r.value,Number.isFinite(a?.value)?a.value:null);}
 const html=UI.metricMarkup(scene);A.match(html,/data-p820-metric="gfa"/);const missing=UI.metricMarkup({metrics:[]});A.match(missing,/н\/д/);A.ok(!missing.includes('>0'));A.match(UI.needsMarkup(scene),/Потребность не определена/);A.match(UI.needsMarkup({metrics:[{id:'norm:parking',value:15},{id:'normGap:parking',value:5},{id:'norm:green',value:250},{id:'normGap:green',value:70}]}),/Не покрыто наземными: 5/);A.match(UI.disclosure({...scene,conditional:true},P.prepare({...scene,conditional:true},null)),/Исторический ГПЗУ/);});
test('source wiring isolates presentation and import gate; no runtime network',()=>{const u=fs.readFileSync(require.resolve('./dist/presentation820-ui'),'utf8'),r=fs.readFileSync(require.resolve('./dist/presentation820-renderer'),'utf8'),c=fs.readFileSync(require.resolve('./dist/concept796'),'utf8');
 for(const k of ['root.LocalModel811UI?.mount','meta[name=ng-public-demo][content=true]','root.LocalModel811UI.mount(h,{allowImport:true})','localView.destroy?.()',"q('.p820-content').hidden=true","q('.p820-controls').hidden=true","q('footer').hidden=true",'root.Quarter810Renderer.load()'])A.ok(u.includes(k),k);
 for(const k of ['openPresentation','closePresentation','presentView?.destroy','if(presentView)return;','Presentation820UI.mount','contextView?.getPresentationWorld?.()','base===presentBase&&genuine()'])A.ok(c.includes(k),k);
 A.ok(!/fetch\(|XMLHttpRequest|new WebSocket/.test(u+r));A.match(u,/https:\/\/www.openstreetmap.org\/copyright/);A.match(u,/out.toBlob/);
 A.equal(JSON.stringify(state),before);A.equal(JSON.stringify(scene),snap);});
console.log(n+' groups passed');
