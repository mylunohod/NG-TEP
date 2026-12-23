'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const E=require('./dist/norm80-engine.js');
let tests=0;
function test(name,fn){fn();tests++;console.log('PASS',name);}
const key='kz_percent';
const doc=(rev='v1',effectiveFrom='2026-01-01',publishedAt='2025-12-01')=>({id:'synthetic-zoning-law',title:'Учебный документ, не норматив',revision:rev,url:'https://example.test/fictional',publishedAt,effectiveFrom});
const sc=(region='69',city='tver',zone='Ж5',floorMin=10,floorMax=14)=>({region,city,zone,floorMin,floorMax});
const vv=(key='kz_percent',value=30,status='value',extra={})=>({key,unit:E.METRICS[key].unit,status,value,evidence:'Учебная таблица 1, строка 2',domains:[E.METRICS[key].domain],...extra});
const c=(id,vs=[vv()],scope=sc(),document=doc())=>({id,scope,document,values:vs});
const r=(at='2026-01-01')=>({reviewer:'Учебный инженер',note:'Проверка синтетического примера',at});
const ctx=(extra={})=>({region:'69',city:'tver',zone:'Ж5',floors:10,asOf:'2026-02-01',...extra});
const seed=()=>E.stage(E.empty(),c('a'));
const approved=()=>E.approve(seed(),'a',r());
const first=(reg,extra)=>E.active(reg,ctx(extra)).values[0];
test('schema and pending never active',()=>{
 const s=seed();assert.equal(s.schemaVersion,1);assert.equal(E.status(s,'a'),'pending');
 assert.equal(E.active(s,ctx()).values.length,0);assert.deepEqual(E.diff(s,'a').changes.map(x=>x.type),['added']);
});
test('immutable transition and no external project writes',()=>{
 const s=seed(),snapshot=JSON.stringify(s),a=E.approve(s,'a',r());
 assert.equal(E.status(s,'a'),'pending');assert.equal(JSON.stringify(s),snapshot);assert.equal(E.status(a,'a'),'approved');
 assert.ok(Object.isFrozen(a.history[1].review));assert.throws(()=>a.history[1].review.note='changed',TypeError);
 assert.equal(first(a).value,30);
 assert.throws(()=>E.approve(a,'a',r()),/immutable/);
 assert.throws(()=>E.reject(a,'a',r()),/immutable/);
});
test('input mutation never modifies registry',()=>{
 const raw=c('a'),s=E.stage(E.empty(),raw);raw.values[0].value=60;raw.scope.region='76';
 assert.equal(s.candidates[0].scope.region,'69');assert.equal(s.candidates[0].values[0].value,30);
});
test('region, city, zone, floor must match',()=>{
 let a=approved();
 for(const x of [{region:'76'},{city:'yaroslavl'},{zone:'Ж1'},{floors:9},{floors:15},{floors:null},{zone:null}])assert.equal(first(a,x),undefined);
 assert.equal(first(a,{floors:14}).value,30);
});
test('future effective date and historical approval date',()=>{
 let a=approved(),b=E.stage(a,c('b',[vv(key,25)],sc(),doc('v2','2027-01-01','2026-12-01')));
 b=E.approve(b,'b',r('2026-12-05'));
 assert.equal(first(b,{asOf:'2026-12-30'}).value,30);
 assert.equal(first(b,{asOf:'2027-01-01'}).value,25);
 const late=E.approve(seed(),'a',r('2026-04-01'));
 assert.equal(first(late,{asOf:'2026-03-31'}),undefined);
 assert.throws(()=>E.approve(seed(),'a',r('2025-01-01')),/predates/);
});
test('zero, unknown, regulation not set differ',()=>{
 let a=E.stage(E.empty(),c('a',[vv(key,0),vv('kpd_ratio',null,'regulation_not_set'),vv('floors_max',null,'unknown')]));
 a=E.approve(a,'a',r());
 const v=Object.fromEntries(E.active(a,ctx()).values.map(x=>[x.key,x]));
 assert.equal(v[key].value,0);assert.equal(v[key].status,'value');
 assert.equal(v.kpd_ratio.status,'regulation_not_set');assert.equal(v.kpd_ratio.value,null);
 assert.equal(v.floors_max.status,'unknown');assert.equal(v.floors_max.value,null);
 assert.throws(()=>E.stage(E.empty(),c('bad',[vv(key,0,'unknown')])),/null value/);
});
test('unit, domains, invalid numbers rejected',()=>{
 for(const bad of [vv(key,5,'value',{unit:'m2'}),vv(key,5,'value',{domains:['social']}),vv(key,NaN),vv(key,101),vv('floors_max',1.5)]){
   assert.throws(()=>E.stage(E.empty(),c('bad',[bad])));
 }
});
test('parking denominator, percentages, engineering reference units independent',()=>{
 const records=[
  vv('parking_long_m2_per_space',80),vv('parking_guest_per_1000_m2',5),
  vv('parking_on_site_percent',70),vv('charging_percent',0),
  vv('max_height_m',45),vv('water_l_per_person_day',125),
  vv('electric_kw_per_unit',2),vv('heat_w_per_m2',50)
 ];
 let x=E.stage(E.empty(),c('a',records));
 assert.deepEqual(E.diff(x,'a').domains,['networks','parking','zoning']);
 x=E.approve(x,'a',r());
 const result=Object.fromEntries(E.active(x,ctx()).values.map(v=>[v.key,v]));
 records.forEach(v=>{assert.equal(result[v.key].value,v.value);assert.equal(result[v.key].unit,v.unit);});
 for(const v of [vv('parking_long_m2_per_space',0),vv('parking_guest_per_1000_m2',4,'value',{unit:'places/1000_people'}),vv('parking_on_site_percent',101),vv('charging_percent',101)]){
   assert.throws(()=>E.stage(E.empty(),c('bad',[v])));
 }
});
test('strict date and scope',()=>{
 assert.throws(()=>E.stage(E.empty(),c('a',[vv()],sc(),doc('v1','2026-02-30'))),/calendar/);
 assert.throws(()=>E.stage(E.empty(),c('a',[vv()],{region:'69'})),/explicit/);
 assert.throws(()=>E.stage(E.empty(),c('a',[vv()],sc('69','tver','Ж5',14,10))),/floor/);
});
test('source provenance and numeric diff',()=>{
 const a=approved(),b=E.stage(a,c('b',[vv(key,25)],sc(),doc('v2','2026-05-01')));
 const d=E.diff(b,'b',{asOf:'2026-04-01'});
 assert.equal(d.documentChange.type,'changed');assert.equal(d.documentChange.before.revision,'v1');
 assert.equal(d.changes[0].before.value,30);assert.equal(d.changes[0].after.value,25);
 assert.equal(d.changes[0].sourcesBefore[0].document.title,doc().title);
 assert.deepEqual(d.domains,['zoning']);
 assert.deepEqual(E.impacts(b,'b',ctx()),{domains:['zoning'],applies:true});
 assert.deepEqual(E.impacts(b,'b',ctx({region:'76'})),{domains:[],applies:false});
});
test('omitted is not deleted or assumed zero',()=>{
 let a=approved(),b=E.stage(a,c('b',[],sc(),doc('v2','2026-02-01')));
 assert.equal(E.diff(b,'b').changes[0].type,'not_proposed');
 b=E.approve(b,'b',r('2026-02-01'));
 assert.equal(first(b).value,30);
});
test('reject does not make proposal active',()=>{
 const a=E.reject(seed(),'a',r());assert.equal(E.status(a,'a'),'rejected');assert.equal(first(a),undefined);
 assert.throws(()=>E.approve(a,'a',r()),/immutable/);
});
test('direct collision is blocked; incomparable applicability reports conflict',()=>{
 const a=approved();
 const b=E.stage(a,c('b',[vv(key,25)]));
 assert.throws(()=>E.approve(b,'b',r()),/conflicting/);
 let x=E.stage(E.empty(),c('x',[vv(key,25)],sc('69','tver',null,null,null)));
 x=E.approve(x,'x',r());
 x=E.stage(x,c('y',[vv(key,30)],sc('69',null,'Ж5',10,14)));
 x=E.approve(x,'y',r());
 assert.equal(first(x).status,'conflict');assert.equal(first(x).value,null);assert.equal(first(x).sources.length,2);
});
test('explicit specific rule overrides less specific rule',()=>{
 let x=E.stage(E.empty(),c('x',[vv(key,25)],sc('69',null,null,null,null)));
 x=E.approve(x,'x',r());
 x=E.stage(x,c('y',[vv(key,30)]));
 x=E.approve(x,'y',r());
 assert.equal(first(x).value,30);assert.equal(first(x,{floors:2}).value,25);
});
test('round trip and malformed history rejected',()=>{
 const a=approved();assert.deepEqual(E.validate(JSON.parse(JSON.stringify(a))),a);
 const corrupt=JSON.parse(JSON.stringify(a));corrupt.history.push(corrupt.history[1]);assert.throws(()=>E.validate(corrupt),/transition/);
 assert.throws(()=>E.validate({...a,schemaVersion:9}),/unsupported/);
});
test('UMD browser global works without module or DOM',()=>{
 const sandbox={URL};vm.createContext(sandbox);vm.runInContext(fs.readFileSync(require.resolve('./dist/norm80-engine.js'),'utf8'),sandbox);
 assert.equal(sandbox.Norm80Engine.empty().schemaVersion,1);
});
console.log('Norm80 engine synthetic tests passed:',tests);
