'use strict';
const assert=require('node:assert/strict');
const W=require('./dist/water56.js'), E=require('./dist/engineering-engine.js');
let count=0; const ok=(v,m)=>{assert.ok(v,m);count++}, eq=(a,b)=>{assert.equal(a,b);count++}, close=(a,b,m)=>ok(Math.abs(a-b)<1e-10,m||`${a} != ${b}`);
// A.2, page 98: long baths; page 99: offices. N values are test inputs, not normative equipment counts.
const housing={name:'МКД',source:'СП 30.13330.2020 А.2 п.1, ванны от 1500 мм',U:447,Nt:500,Nc:500,Nh:400,dt:180,dc:110,dh:70,st:.3,sc:.2,sh:.2,ht:11.6,hc:5.1,hh:6.5,qt:300,qc:200,qh:200};
const office={name:'Офис',source:'СП 30.13330.2020 А.2 п.9',U:80,Nt:40,Nc:40,Nh:20,dt:12,dc:7.5,dh:4.5,st:.14,sc:.1,sh:.1,ht:4,hc:2.3,hh:1.7,qt:80,qc:60,qh:60};
const base={groups:[housing,office],method:'linear',confirmed:true,irrigation:2,loss:0.1,external:0.3};
const r=W.calculate(base);
eq(r.confirmed,true);eq(r.complete,true);eq(r.warnings.length,0);
close(r.totals.total.daily,81.42);close(r.totals.cold.daily,49.77);close(r.totals.hot.daily,31.65);
close(r.waterWithIrrigation,83.42);close(r.sewer,81.62);
// Independent direct hand derivation for distinct groups; hourly and second weighting are different.
for(const [type,k] of [['total','t'],['cold','c'],['hot','h']]){
 const N=housing['N'+k]+office['N'+k];
 const H=housing.U*housing['h'+k],O=office.U*office['h'+k];
 const NP=H/(3600*housing['s'+k])+O/(3600*office['s'+k]);
 const NPhr=H/housing['q'+k]+O/office['q'+k];
 const q0=(H+O)/3600/NP,qhr=(H+O)/NPhr;
 const t=r.totals[type];
 close(t.N,N);close(t.np,NP);close(t.P,NP/N);close(t.q0,q0);close(t.nph,NPhr);close(t.Ph,NPhr/N);close(t.q0hr,qhr);
 close(t.second,5*q0*E.alpha31(N,NP/N,'linear'));close(t.hour,.005*qhr*E.alpha31(N,NPhr/N,'linear'));
 ok(Math.abs(t.second-r.groupRows.reduce((s,g)=>s+g[type].second,0))>1e-6,'No summed second peaks');
 ok(Math.abs(t.hour-r.groupRows.reduce((s,g)=>s+g[type].hour,0))>1e-6,'No summed hour peaks');
}
const single=W.calculate({...base,groups:[housing]});
// Regression against existing homogeneous module, using identical U/N separately for each channel.
for(const [type,k] of [['total','t'],['cold','c'],['hot','h']]){
 const legacy=E.water31(housing.U,housing['N'+k],type,'linear');
 close(single.totals[type].second,legacy.second);close(single.totals[type].hour,legacy.hour);close(single.totals[type].daily,legacy.daily);
}
let rr=W.calculate({...base,groups:[office,housing]});
for(const k of Object.keys(r.totals)){close(rr.totals[k].second,r.totals[k].second);close(rr.totals[k].hour,r.totals[k].hour)}
rr=W.calculate({...base,groups:[housing,{...office,Nt:''}]});eq(rr.totals.total.second,null);eq(rr.totals.total.hour,null);close(rr.totals.total.daily,81.42);eq(rr.confirmed,false);
rr=W.calculate({...base,groups:[housing,{...office,qt:null}]});ok(rr.totals.total.second>0);eq(rr.totals.total.hour,null);
rr=W.calculate({...base,groups:[{...housing,source:''},office]});eq(rr.confirmed,false);ok(rr.complete);
rr=W.calculate({...base,confirmed:false});eq(rr.confirmed,false);ok(rr.complete);
rr=W.calculate({...base,irrigation:null,loss:null,external:null});eq(rr.waterWithIrrigation,null);eq(rr.sewer,null);close(rr.totals.total.daily,81.42);
rr=W.calculate({...base,loss:100});eq(rr.sewer,null);eq(rr.complete,false);
rr=W.calculate({...base,groups:[housing,{...office,dc:8}]});eq(rr.totals.total.daily,null);eq(rr.sewer,null);
rr=W.calculate({...base,groups:[housing,{...office,Nt:5}]});eq(rr.totals.total.second,null);eq(rr.confirmed,false);
const coldOnly={name:'Без ГВС',source:'А.2, п.1 без ванн',U:5,Nt:10,Nc:10,Nh:0,dt:70,dc:70,dh:0,st:.2,sc:.2,sh:0,ht:5,hc:5,hh:0,qt:50,qc:50,qh:0};
rr=W.calculate({...base,groups:[coldOnly]});eq(rr.totals.hot.second,0);eq(rr.totals.hot.hour,0);eq(rr.totals.hot.daily,0);eq(rr.confirmed,true);
rr=W.calculate({...base,groups:[housing,coldOnly]});close(rr.totals.hot.second,single.totals.hot.second);close(rr.totals.hot.hour,single.totals.hot.hour);
// Boundary: probability >1 and beyond B.2 must not be extrapolated; NP below .015 uses explicit Б.2 row.
rr=W.calculate({...base,groups:[{...housing,ht:1e6}]});eq(rr.totals.total.second,null);eq(rr.totals.total.hour,null);
rr=W.calculate({...base,groups:[{...housing,U:20000000,Nt:50000000,Nc:50000000,Nh:50000000}]});eq(rr.totals.total.second,null);eq(rr.totals.total.hour,null);
rr=W.calculate({...base,groups:[{...coldOnly,U:1,Nt:20,Nc:20}]});close(rr.totals.total.alpha,.200);
rr=W.calculate({...base,groups:[]});eq(rr.complete,false);eq(rr.totals.total.second,null);
rr=W.calculate({...base,groups:[{...housing,U:'447',dt:'180,0'},office]});close(rr.totals.total.daily,r.totals.total.daily);
rr=W.calculate({...base,groups:[housing,{...office,dh:-1}]});eq(rr.totals.hot.daily,null);eq(rr.confirmed,false);
// Browser script may be loaded before Engineering19.
const vm=require('node:vm'),browser={};browser.window=browser;
vm.runInNewContext(require('node:fs').readFileSync(require.resolve('./dist/water56.js'),'utf8'),browser);
browser.Engineering19=E;
close(browser.Water56.calculate(base).totals.total.daily,r.totals.total.daily);
close(browser.Water56.calculate(base).totals.total.second,r.totals.total.second);
console.log(`Water56: ${count} checks passed`);
