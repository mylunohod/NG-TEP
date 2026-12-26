'use strict';
const A=require('node:assert/strict'),P=require('./dist/concept85'),C=require('./dist/concept796-engine'),Q=require('./dist/quarter800-engine'),G=require('./dist/gip-engine');
for(const [engine,quarter] of [[C,false],[Q,true]]){
 const input=quarter?{...Q.demoInput,networkMode:'expanded',secondaryWidth:8,secondaryDepth:18}:C.demoInput;
 const plan=engine.build(null,input,{demo:true}),before=JSON.stringify(plan),s=P.build(plan,null,{quarter,index:1});
 A.equal(s.selected,1);A(s.preliminary&&s.demo&&Object.isFrozen(s));A.equal(JSON.stringify(plan),before);
 for(const [i,v] of s.scenarios.entries()){
  const scene=engine.scene(plan,i),get=id=>scene.metrics.find(m=>m.id===id)?.value;
  A.equal(v.quantities.footprint,get('footprint'));A.equal(v.quantities.gfa,get('gfa'));A.equal(v.quantities.parking,get('parking'));A.equal(v.quantities.people,get('people'));
  A.equal(v.quantities.sales,null);A.equal(v.cost.rate,null);A.equal(v.cost.housingEstimate,null);A.equal(v.cost.fullCost,null);
  A(v.engineering.filter(x=>x.id.startsWith('rso:')).every(x=>x.value===null));
  A.equal(v.engineering.find(x=>x.id==='water').value,v.quantities.people*G.waterProfiles.long.total/1000);
  A.equal(v.engineering.find(x=>x.id==='sewer').value,v.engineering.find(x=>x.id==='water').value);
 }
 A.throws(()=>P.build({...plan},null,{quarter}),/устарел/);
 A.throws(()=>P.build(plan,null,{quarter,index:999}),/существующий/);
 A(P.panel(s,false).includes('Паспорт концепции'));
 const html=P.printHTML(s);A(html.startsWith('<!doctype html>')&&html.includes('Сохранить в PDF')&&html.includes('не бюджет')===false&&html.includes('Полная стоимость проекта'));
 A(!html.includes(plan.context?.map?.cad||'__not_present__'));
}
console.log('PASS concept85: direct & quarter snapshots, selected index, exact scene metrics, source immutable, water oracle, unknown full RSO and budget, forged/stale reject, printable HTML');
