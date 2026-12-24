'use strict';
const A=require('node:assert/strict'),F=require('./dist/facade798-engine'),C=require('./dist/concept796-engine');
const plan=C.build({},C.demoInput,{demo:true}),scene=C.scene(plan,0),sceneString=JSON.stringify(scene),b=scene.objects.filter(x=>x.kind==='building'),id=b[0].id,id2=b[1].id;
const initial=F.defaults(scene);let n=0,test=(label,f)=>{f();console.log('PASS',++n,label)};
test('Default visual style independent of the model and scene is immutable',()=>{
 A.equal(F.face(initial,scene,id,0,1,0).material,'brick');
 A.equal(F.face(initial,scene,id,0,1,0).pattern,'windows');
 A.equal(F.face(initial,scene,id,0,1,0).entrance,true);
 A.equal(F.face(initial,scene,id,0,2,0).entrance,false);
 A(Object.isFrozen(initial)&&Object.isFrozen(initial.rules));
 A.throws(()=>initial.rules.push({}),TypeError);
 A.equal(JSON.stringify(scene),sceneString);
});
test('Independent building, face, floor, section; material resets its default palette',()=>{
 const s=F.apply(initial,scene,{building:id,face:0,floor:2,section:0},{material:'panel',pattern:'lodgias',entrance:false});
 const f=F.face(s,scene,id,0,2,0);
 A.equal(f.material,'panel');A.equal(f.color,F.materials.panel.color);A.equal(f.pattern,'lodgias');A.equal(f.entrance,false);
 for(const args of [[id,1,2,0],[id,0,1,0],[id2,0,2,0]])A.equal(F.face(s,scene,...args).material,'brick');
 A.equal(F.face(initial,scene,id,0,2,0).material,'brick');
});
test('Global selectors, later individual rules and later whole-model rules preserve predictable ordering',()=>{
 let s=F.apply(initial,scene,{}, {material:'plaster',color:'#abcdef',pattern:'mixed'});
 s=F.apply(s,scene,{building:id,floor:2},{pattern:'blank'});
 A.equal(F.face(s,scene,id,0,2,0).pattern,'blank');A.equal(F.face(s,scene,id2,0,2,0).pattern,'mixed');
 s=F.apply(s,scene,{}, {color:'#234567'});A.equal(F.face(s,scene,id,0,2,0).color,'#234567');
 s=F.apply(s,scene,{building:id,floor:2},{color:'#987654'});A.equal(F.face(s,scene,id,0,2,0).pattern,'blank');A.equal(F.face(s,scene,id,0,2,0).color,'#987654');
 s=F.apply(s,scene,{building:id,floor:2},{material:'clinker'});A.equal(F.face(s,scene,id,0,2,0).color,F.materials.clinker.color);A.equal(F.face(s,scene,id2,0,2,0).color,'#234567');
 A.equal(F.face(F.reset(s,scene,{building:id,floor:2}),scene,id,0,2,0).material,'plaster');
 A.deepEqual(F.reset(s,scene),initial);
});
test('Visual bands partition each face without gaps or overlap, never true building sections',()=>{
 for(const part of [{x:0,y:0,w:1,h:60},{x:0,y:0,w:90,h:18},{x:0,y:0,w:15,h:27}])for(let f=0;f<4;f++){
  const a=F.sections(part,f);A(a.length>=1&&a.length<=8);A.equal(a[0].start,0);A.equal(a.at(-1).end,1);
  a.forEach((v,i)=>{A.equal(v.index,i);A(v.start<v.end);if(i>0)A.equal(v.start,a[i-1].end);});
 }
 A.throws(()=>F.sections({w:0,h:27},0));A.throws(()=>F.sections({w:15,h:27},5));
});
test('Rejected foreign, invalid, oversized, and injected selectors and styling values',()=>{
 for(const x of [{building:'foreign'},{face:-1},{floor:0},{floor:999},{section:999},{floor:'NaN'},{bad:'ignored'}])A.throws(()=>F.apply(initial,scene,x,{color:'#abcdef'}));
 for(const p of [{material:'foreign'},{color:'url(http://example.com)'},{color:'#abc'},{entrance:'true'},{pattern:'<script>'},{quantity:3},{}])A.throws(()=>F.apply(initial,scene,{},p));
 A.throws(()=>F.validate({version:1,rules:Array(F.maxRules+1).fill({selector:{},patch:{color:'#abcdef'}})},scene));
 A.throws(()=>F.validate({version:1,rules:[],cost:7},scene));
 A.throws(()=>F.face(initial,scene,id,0,201,0));
 A.throws(()=>F.apply(initial,{objects:[]},{},{material:'plaster'}));
});
test('Canonical round-trip and safe relative style export: no geometry, source, costs or project metadata',()=>{
 const s=F.apply(initial,scene,{building:id,floor:2},{material:'brick',color:'#123ABC',pattern:'mixed'});
 const checked=F.validate(JSON.parse(JSON.stringify(s)),scene);A.deepEqual(s,checked);
 const safe=F.share(s,scene),str=JSON.stringify(safe);A.equal(safe.rules[0].selector.building,0);A.equal(safe.rules[0].patch.color,'#123abc');
 for(const k of ['building-','source','budget','gfa','footprint','bound','parts','"cad"']) A(!str.includes(k),k);
 A(safe.notice.includes('Условный визуальный прототип'));
});
test('Variant changes discard only invalid scoped overrides without mutating original',()=>{
 let s=F.apply(initial,scene,{building:id2,face:0},{material:'clinker'});
 s=F.apply(s,scene,{}, {pattern:'lodgias'});
 const smaller={objects:[{...b[0]}]};
 A.throws(()=>F.validate(s,smaller));const next=F.rebase(s,smaller);
 A.equal(next.rules.length,1);A.equal(s.rules.length,2);A.equal(F.face(next,smaller,id,0,1,0).pattern,'lodgias');
});
test('Resolver matches independently resolved face for all variants and does not change calculation',()=>{
 const p0=JSON.stringify(plan),s0=JSON.stringify(scene);let count=0;
 for(let i=0;i<plan.result.variants.length;i++){
  const v=C.scene(plan,i),bs=v.objects.filter(x=>x.kind==='building');let s=F.apply(F.defaults(),v,{}, {pattern:'mixed',material:'brick'});
  const resolve=F.resolver(s,v);
  for(const z of bs)for(const part of z.parts)for(let f=0;f<=3;f++)for(let fl=1;fl<=z.floors;fl++)for(const band of F.sections(part,f)){
   A.deepEqual(resolve(z.id,f,fl,band.index),F.face(s,v,z.id,f,fl,band.index));count++;
  }
 }
 A(count>100);A.equal(JSON.stringify(plan),p0);A.equal(JSON.stringify(scene),s0);A.equal(JSON.stringify(C.scene(plan,0)),sceneString);
});
test('U-shaped multi-part prototype can style conceptual bands without altering geometry',()=>{
 const court=C.build({}, {...C.demoInput,template:'courtyard',width:37,depth:31,wing:9,count:1,roadLength:40,parking:6,green:100,kids:40,sport:0},{demo:true});
 const v=C.scene(court,0),z=v.objects.find(x=>x.kind==='building'),old=JSON.stringify(v);
 A.equal(z.parts.length,3);
 const s=F.apply(F.defaults(),v,{building:z.id,face:0,section:0},{material:'panel'});
 const resolve=F.resolver(s,v);
 for(const part of z.parts)for(const band of F.sections(part,0))A.equal(resolve(z.id,0,1,band.index).material,band.index===0?'panel':'brick');
 A.equal(JSON.stringify(v),old);
});
test('Deterministic 150-step composition oracle validates order for overlapping rules',()=>{
 let actual=F.defaults(scene),oracle=[],seed=721;
 const rand=m=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%m;};
 const pick=a=>a[rand(a.length)],ids=['all',...b.map(x=>x.id)],faces=['all',0,1,2,3],floors=['all',1,2,3,4],mats=Object.keys(F.materials),pats=Object.keys(F.patterns);
 for(let i=0;i<150;i++){
  const sel={building:pick(ids),face:pick(faces),floor:pick(floors),section:'all'};
  const patch=pick([{material:pick(mats)},{color:pick(['#123456','#998877','#aabbcc'])},{pattern:pick(pats)},{entrance:rand(2)===1}]);
  if(rand(9)===0){actual=F.reset(actual,scene,sel);oracle=oracle.filter(r=>!Object.keys(sel).every(k=>sel[k]===r.sel[k]));}
  else {actual=F.apply(actual,scene,sel,patch);const next={...patch};if(next.material&&!next.color)next.color=F.materials[next.material].color;oracle.push({sel,patch:next});}
  const resolve=F.resolver(actual,scene);
  for(const z of b)for(let f=0;f<4;f++)for(let fl=1;fl<=z.floors;fl++){
   const point={building:z.id,face:f,floor:fl,section:0},expected={...F.defaultStyle};
   for(const r of oracle)if(Object.keys(point).every(k=>r.sel[k]==='all'||r.sel[k]===point[k]))Object.assign(expected,r.patch);
   expected.entrance=fl===1&&expected.entrance;
   expected.trim=F.materials[expected.material].trim;expected.glass=F.materials[expected.material].glass;
   A.deepEqual(resolve(z.id,f,fl,0),expected);
  }
 }
 A.equal(JSON.stringify(scene),sceneString);
});
console.log(n+' facade prototype test groups passed.');
