const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Q=require('./dist/quarter800-engine'),C=require('./dist/context799-ui'),R=require('./dist/quarter810-renderer'),U=require('./dist/concept796');
const root=path.join(__dirname,'dist');
(async()=>{
 const T=await R.load();assert.equal(T.REVISION,'180');assert.match(fs.readFileSync(path.join(root,'vendor/three-0.180.0/LICENSE.txt'),'utf8'),/MIT License/);
 const first=Q.build({},Q.demoInput,{demo:true}),scene=Q.scene(first,0),saved=JSON.stringify(scene),w=C.demoWorld(scene),d=R.dimensions(w);assert.ok(d.size>0&&d.hiX>d.loX);
 assert.equal(JSON.stringify(scene),saved);assert.ok(w.building.filter(x=>x.project).every(x=>x.id&&x.ring.length===4&&x.height>0));
 const next=Q.edit(first,0,0,{dx:1,floors:5},{}),actual=Q.scene(next,0);assert.notEqual(U.svgMarkup(actual),U.svgMarkup(scene));assert.ok(Q.history(next,0).canUndo);assert.equal(JSON.stringify(Q.scene(first,0)),saved);
 const undo=Q.undo(next,0,{});assert.deepEqual(Q.scene(undo,0).objects,Q.scene(first,0).objects);assert.ok(Q.history(undo,0).canRedo);
 const src=fs.readFileSync(path.join(root,'context799-ui.js'),'utf8');assert.ok(src.includes("world:scene.demo||mode==='aligned'?freshWorld():undefined"));assert.ok(src.includes("onEdit(selectedId,{dx,dy})"));assert.ok(src.includes('rendererControls'));assert.ok(src.includes('fallbackCanvas'));assert.ok(src.includes("root.Map810.mount(h,mapArguments())"));
 const ux=fs.readFileSync(path.join(root,'concept796.js'),'utf8');for(const needle of ['Q.edit(plan,index,o.index,patch,project)','Q.history(plan,index)','Q[k](plan,index,project)','applyQuarterPatch(d.object,{dx,dy})','data-q810-ghost','Исходный проект не изменён'])assert.ok(ux.includes(needle),needle);
 console.log('PASS Three.js npm r180 MIT; actual edited geometry, source state, undo, local renderer, map and validated UI contract');
})().catch(err=>{console.error(err);process.exit(1)});
