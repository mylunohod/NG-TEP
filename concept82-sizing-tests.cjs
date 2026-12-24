'use strict';
const assert=require('node:assert/strict'),E=require('./dist/concept796-engine');
const project={opt:{region:'tver',scope:'shared'},shared:{land:12000},houses:[{}]};
const snapshot=JSON.stringify(project);
for(const quarter of [false,true]){
 const draft={...E.demoInput,count:3,width:'27,5',template:'courtyard',wing:8};
 const {target,input}=E.sizeFromScenario(project,draft,quarter);
 const area=quarter?27.5*input.depth:27.5*8+16*(input.depth-8);
 assert(Math.abs(area*3-target.footprint)<.005);
 assert.equal(input.confirmed,false);
 if(quarter)assert.equal(input.floorsLow,input.floorsHigh);
 assert.equal(input.floors,target.floors);
}
assert.throws(()=>E.sizeFromScenario(project,{count:1,width:3}));
assert.throws(()=>E.sizeFromScenario({},E.demoInput));
assert.equal(snapshot,JSON.stringify(project));
