'use strict';
// Deterministic generated tests of the new KRT transaction boundary. No npm dependency.
const A=require('node:assert/strict'),K=require('./dist/krt78');
const seed=0x781bc5a1;let rng=seed;
function int(max){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng%(max+1)}
const near=(a,b)=>A.ok(Math.abs(a-b)<1e-4, a+' != '+b);
for(let i=0;i<256;i++){
 try{
 const existing=100+int(100000), demolished=int(existing), retained=existing-demolished;
 const housing=100+int(100000), onsite=int(housing), price=1000+int(100000);
 const q={housing,commercial:0,gfa:housing+int(10000),parking:0,land:10000,newHousing:housing};
 const c={priceHousing:price,saleCommercial:0,saleParking:0,buildRate:100+int(40000),extraDirect:50000000,soft:10000000,landCost:20000000,fees:0,tax:0,finance:0,reservePct:int(20),target:20,source:'Synthetic'};
 const d=K.blankDraft(),a=d.cases[0];
 Object.assign(d.common,{existing,demolished,source:'Synthetic',compatible:true});
 Object.assign(a,{onsite,saleBasis:'gross',sameSaleMethod:true,source:'Synthetic',costScope:true});
 for(const [k] of K.costs)a.costs[k]={amount:0,allocation:''};
 const cash=int(20000000),infra=1+int(5000000);
 a.costs.cash={amount:cash,allocation:cash?'landCost':''};
 a.costs.social={amount:infra,allocation:'additional'};
 const frozen=JSON.stringify([d,q,c]);
 const r=K.evaluate(d.common,a,q,c);
 A.equal(r.complete,true);A.equal(r.sp.retained,retained);A.equal(r.sp.finalHousing,retained+housing);
 A.equal(r.saleArea,housing-onsite);near(r.lostRevenue,onsite*price);
 near(r.adjustedCost-r.base.cost,infra);near(r.profit,r.adjusted.rev-r.adjustedCost);
 A.equal(JSON.stringify([d,q,c]),frozen);
 // Alternate representation of the same sale area has identical economics, not double subtraction.
 const net=K.evaluate(d.common,{...a,saleBasis:'net'},{...q,housing:housing-onsite},c);
 A.equal(net.complete,true);A.equal(net.saleArea,r.saleArea);near(net.profit,r.profit);
 // Additional cost unknown vs genuine absence must not create profit.
 const costs={...a.costs,transport:{amount:null,allocation:''}};
 A.equal(K.evaluate(d.common,{...a,costs},q,c).profit,null);
 const invalid={...a.costs,external:{amount:20000001-cash,allocation:'landCost'}};
 A.equal(K.evaluate(d.common,{...a,costs:invalid},q,c).profit,null);
 }catch(e){throw new Error('seed '+seed.toString(16)+' trial '+i+' PRNG '+rng.toString(16),{cause:e})}
}
console.log('PASS property781: KRT 256 reproducible generated cases, balance / encoding / allocations / missing / no mutation; seed='+seed.toString(16));
