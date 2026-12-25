'use strict';
const A=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),Q=require('./dist/quarter800-engine'),C=require('./dist/context799-ui'),P=require('./dist/presentation820-renderer');
(async()=>{
 const T=await import(pathToFileURL(path.resolve(__dirname,'dist/vendor/three-0.180.0/three.module.min.js')).href);
 // Real Three.js scene/mesh/camera objects, no WebGL claim: stub only the renderer and canvas.
 let captured=null,disposed=false;
 class CpuRenderer {constructor(){this.shadowMap={};} setPixelRatio(){} setSize(){}render(scene,camera){captured={scene,camera,eye:camera.position.clone(),theme:scene.background.getHexString()};} dispose(){disposed=true;}forceContextLoss(){}}
 const engine=P.create({...T,WebGLRenderer:CpuRenderer},{addEventListener(){},removeEventListener(){},getBoundingClientRect(){return {width:1200,height:800,left:0,top:0}}});
 const state={opt:{region:'tver',scope:'shared',stage:'dpt'},houses:[],shared:{}},before=JSON.stringify(state),p=Q.build(state,Q.demoInput,{demo:true}),scene=Q.scene(p,0),snap=JSON.stringify(scene),project=C.projectWorld(scene);
 const m=P.prepare(scene,null,'architecture');engine.setModel(m);
 const fit=engine.fit(m,1200,800);A.equal(engine.draw(fit,1200,800,{theme:'day'}),true);
 const meshes=[];captured.scene.traverse(x=>{if(x.isMesh||x.isLineSegments)meshes.push(x);});
 const facade=meshes.filter(x=>x.isMesh&&x.material.vertexColors&&x.userData.layer==='building'&&!x.material.emissiveIntensity);A.ok(facade.length>=3,facade.length);
 const byId=new Map(m.world.building.filter(x=>x.project).map(x=>[x.id,x]));
 for(const f of facade){const o=byId.get(f.userData.id),pos=f.geometry.attributes.position.array;A.ok(o);A.ok(pos.length>180);A.ok(Array.from(pos).every(Number.isFinite));let top=-Infinity,bottom=Infinity;for(let i=2;i<pos.length;i+=3){top=Math.max(top,pos[i]);bottom=Math.min(bottom,pos[i]);}A.ok(bottom>=-.001&&top<=o.height+.001);A.equal(f.geometry.attributes.position.count,f.geometry.attributes.color.count);}
 const trees=meshes.filter(x=>x.isInstancedMesh&&x.userData.layer==='green');A.equal(trees.length,4);for(const t of trees)A.equal(t.count,m.trees.length);A.ok(trees.some(x=>x.instanceColor));
 const roofs=meshes.filter(x=>x.isMesh&&x.material?.polygonOffset===true&&x.userData.layer==='building');A.equal(roofs.length,m.world.building.filter(o=>o.project).length);A.ok(roofs.every(r=>m.world.building.some(o=>o.project&&o.height===r.position.z&&Array.from(r.geometry.attributes.position.array).every(Number.isFinite))));
 const day=captured.theme;const lit=meshes.filter(x=>x.material?.emissiveIntensity>0&&x.userData.layer==='building');A.ok(lit.length>0&&lit.every(x=>!x.visible));engine.draw(fit,1200,800,{theme:'evening'});A.notEqual(captured.theme,day);A.ok(lit.every(x=>x.visible));engine.draw(fit,1200,800,{theme:'evening',placedLayers:{building:false,green:false}});A.ok(lit.every(x=>!x.visible)&&trees.every(x=>!x.visible)&&roofs.every(x=>!x.visible));
 const street=P.streetCamera(m,1200,800);A.equal(street.eyeLevel,1.65);for(let i=0;i<5;i++){street.yaw+=.9;street.distance*=1.1;street.pitch+=.2;engine.draw(street,1200,800,{});A.equal(captured.eye.z,1.65);}
 A.deepEqual(m.world.parcel,project.parcel);A.deepEqual(m.world.building.filter(x=>x.project).map(({id,ring,height,floors})=>({id,ring,height,floors})),project.building.map(({id,ring,height,floors})=>({id,ring,height,floors})));A.equal(JSON.stringify(scene),snap);A.equal(JSON.stringify(state),before);
 // White model keeps its facadeless design, blank rows remain no windows.
 engine.setModel(P.prepare(scene,null,'model'));engine.draw(fit,1200,800,{});const white=[];captured.scene.traverse(x=>{if(x.isMesh&&x.material?.emissiveIntensity>0&&x.userData.layer==='building')white.push(x);});A.equal(white.length,0);
 engine.dispose();A.equal(disposed,true);console.log('PASS real CPU Three.js geometry: finite facades, floor/height bounds, 4 tree meshes + deterministic colors, evening visibility, layer visibility, fixed 1.65 m at 5 orbits/zooms, true TEP untouched, no assets/network. GPU rendering not exercised.');
})().catch(e=>{console.error(e);process.exitCode=1;});
