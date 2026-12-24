'use strict';
const A=require('node:assert/strict'),F=require('./dist/facade798-engine'),U=require('./dist/facade798-ui'),Q=require('./dist/quarter800-engine'),C=require('./dist/context799-ui'),P=require('./dist/presentation820-renderer'),V=require('./dist/concept796');
const plan=Q.build({},Q.demoInput,{demo:true}),scene=Q.scene(plan,0),save=JSON.stringify(scene),old=JSON.stringify(plan),b=scene.objects.find(o=>o.kind==='building'),part=b.parts[0],d=F.defaults(scene);
let n=0;const test=(k,f)=>{f();console.log('PASS',++n,k);};
test('specific finishes retained, all visual marks finite, normalized and distinct',()=>{
 const keys=['brick','mixbrick','plaster','clinker','panel'];
 A.equal(keys.filter(k=>F.materials[k]).length,5);
 const marks=keys.map(k=>F.finishMarks(k));A.equal(new Set(marks.map(JSON.stringify)).size,5);
 for(const m of marks)for(const [u0,u1,v0,v1,f] of m)A(u0>=0&&u1<=1&&v0>=0&&v1<=1&&u0<u1&&v0<v1&&Number.isFinite(f));
 A(F.materials.mixbrick.palette.every(x=>/^#[0-9a-f]{6}$/.test(x)));
});
test('card and swatch accessibility, valid colors, explicit apply/cancel controls',()=>{
 const html=U.panel(scene,d,U.choice(scene),true);for(const k of ['brick','mixbrick','plaster','clinker','panel'])A(html.includes('data-f798-material="'+k+'"'));
 A(html.includes('data-f798-material="brick" aria-pressed="true"'));A(html.includes('data-f798-swatch="#b77e66"'));A(html.includes('type="color"'));
 A(html.includes('data-c796-action="facadeApply"'));A(html.includes('data-c796-action="facadeCancel"'));A(html.includes('data-c796-action="facadeReset"'));
});
test('same colour, different materials really change SVG; 2D and calculations unchanged',()=>{
 const textures=['brick','mixbrick','plaster','clinker','panel'].map(material=>F.apply(d,scene,{building:b.id},{material,color:'#aabbcc'}));
 const svg=textures.map(style=>V.svgMarkup(scene,{mode:'facade',facadeBuilding:b.id,facadeSettings:style}));
 A.equal(new Set(svg).size,5);
 A.equal(V.svgMarkup(scene,{mode:'top',facadeSettings:textures[0]}),V.svgMarkup(scene,{mode:'top',facadeSettings:textures[1]}));
 A.equal(JSON.stringify(scene),save);A.equal(JSON.stringify(plan),old);
});
test('presentation and context render exact requested band, including nonzero section, face and floor',()=>{
 const count=F.sections(part,0).length;A(count>=2);
 const s=F.apply(d,scene,{building:b.id,face:0,floor:2,section:1},{material:'mixbrick',color:'#112233'});
 const cw=C.projectWorld(scene,s),cb=cw.building.find(o=>o.id===b.id),pb=P.prepare(scene,s,'current').world.building.find(o=>o.id===b.id);
 A.equal(cb.facadeBands[0][1][1].material,'mixbrick');A.equal(cb.facadeBands[0][1][1].color,'#112233');A.equal(cb.facadeBands[0][1][0].material,'brick');
 A.equal(cb.facadeBands[0][0][1].material,'brick');A.equal(cb.facadeBands[1][1][0].material,'brick');A.deepEqual(pb.bands,cb.facadeBands);
 A.equal(JSON.stringify(scene),save);A.equal(JSON.stringify(plan),old);
});
test('scope constructors and legacy palette preserved; bad style never mutates current settings',()=>{
 const ch=U.alterChoice(scene,U.choice(scene),'face','0'),withFloor=U.alterChoice(scene,ch,'floor','2'),withSection=U.alterChoice(scene,withFloor,'section','1');
 A.equal(U.selector(withSection,true).section,1);const all=U.alterChoice(scene,withSection,'scope','all');A.equal(U.selector(all,true).section,'all');
 const s=F.apply(d,scene,{building:b.id},{material:'panel',color:'#ABC123'});const copy=JSON.stringify(s);
 A.throws(()=>F.apply(s,scene,{building:b.id},{material:'mixbrick',color:'url(x)'}));A.equal(JSON.stringify(s),copy);
 A.equal(F.face(s,scene,b.id,0,1,0).color,'#abc123');A.equal(F.share(s,scene).rules[0].selector.building,0);
});
console.log(n+' finish test groups passed.');
