'use strict';
const A=require('node:assert/strict'),P=require('./dist/concept85'),Q=require('./dist/quarter800-engine'),C=require('./dist/concept86');
const test=(name,f)=>{f();console.log('PASS concept87: '+name)};
test('uniform heights: diverse real geometry and unchanged footprint',()=>{
 const input={...Q.demoInput,searchModes:'compare',floorsLow:5,floorsHigh:5},plan=Q.build({},input,{demo:true}),v=plan.result.variants;
 A.equal(v.length,3);A.equal(new Set(v.map(x=>x.quarterType)).size,3);
 A(v.every(x=>x.buildings.every(b=>b.floors===5)&&x.footprint===600&&x.gross===3000));
 A(C.build(plan,{},true).every(r=>!r.errors.length&&r.eligible));
});
test('short comparison computes deltas from selected draft using same snapshot, unknown never coerced to zero',()=>{
 const plan=Q.build({},{...Q.demoInput,searchModes:'compare'},{demo:true}),before=JSON.stringify(plan);
 const s=P.build(plan,{}, {quarter:true,index:0}),r=P.build(plan,{}, {quarter:true,index:1});
 const fields={housing:x=>x.quantities.housing,commercial:x=>x.quantities.commercial,sales:x=>x.quantities.sales,parking:x=>x.quantities.parking,green:x=>x.quantities.green,goals:x=>x.metrics['priority:coverage'].value,housingEstimate:x=>x.cost.housingEstimate,fullCost:x=>x.cost.fullCost,water:x=>x.engineering.find(e=>e.id==='water').value,elec:x=>x.engineering.find(e=>e.id==='elec').value,heat:x=>x.engineering.find(e=>e.id==='heat').value};
 A(Object.isFrozen(s.comparison)&&Object.isFrozen(s.comparison.rows));A.deepEqual(s.scenarios,r.scenarios);
 for(const z of [s,r])for(const row of z.comparison.rows){
  const values=z.scenarios.map(fields[row.id]),base=values[z.selected];
  A.equal(z.comparison.base,z.selected);A.deepEqual(row.values,values.map(value=>({value,delta:value==null||base==null?null:value-base})));
 }
 A.equal(JSON.stringify(plan),before);A(s.scenarios.every(v=>v.geometry.status==='checked'&&v.cost.housingEstimate===null&&v.quantities.sales===null));A(P.panel(s).includes('data-c87-comparison'));
});
test('explicit zero and signed monetary/load differences; missing source no deltas',()=>{
 const mock=(a,b,c)=>({quantities:{housing:a,parking:0},cost:{housingEstimate:b,fullCost:null},engineering:[{id:'water',value:c}]});
 const s=[mock(100,8000000,2),mock(90,7200000,null),mock(null,null,4)],c=P.compare(s,0),get=id=>c.rows.find(x=>x.id===id).values;
 A.deepEqual(get('housingEstimate'),[{value:8000000,delta:0},{value:7200000,delta:-800000},{value:null,delta:null}]);
 A.deepEqual(get('water'),[{value:2,delta:0},{value:null,delta:null},{value:4,delta:2}]);A(get('parking').every(v=>v.value===0&&v.delta===0));A(get('sales').every(v=>v.value===null&&v.delta===null));
});
