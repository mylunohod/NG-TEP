'use strict';
const A=require('node:assert/strict'),E=require('./dist/concept796-engine'),Q=require('./dist/quarter800-engine'),C=require('./dist/concept86');
for(const [e,q] of [[E,false],[Q,true]]){
 const p=e.build({},e.demoInput,{demo:true}),rows=C.build(p,{},q);
 A.equal(rows.length,3);A(rows.every(x=>x.eligible));A.equal(C.pick(rows,'coverage'),0);
 const s=e.scene(p,0),clone=structuredClone(s),before=JSON.stringify(s);
 A(C.audit(s).eligible);A.equal(JSON.stringify(s),before);
 clone.objects.find(x=>x.kind==='building').parts[0].x+=100000;A(!C.audit(clone).eligible);
 const dup=structuredClone(s),b=structuredClone(dup.objects.find(x=>x.kind==='building'));b.id='duplicate-building';dup.objects.push(b);A(C.audit(dup).errors.includes('Есть взаимные пересечения'));
 const none=structuredClone(s);none.metrics.find(x=>x.id==='kzLimit').value=null;A(!C.audit(none).eligible);
 const historical=structuredClone(s);historical.conditional=true;A(!C.audit(historical).eligible);
 A(!C.audit(s,{footprint:1}).eligible);A(!C.audit(s,{surface:10000}).eligible);
 A.throws(()=>C.build(structuredClone(p),{},q));
}
console.log('PASS geometry QA: actual ordinary/quarter plans + malformed, overlap, outside, missing limits, historical and lock cases');
