const assert=require('node:assert/strict');
const L=require('./dist/layout75'),G=require('./dist/map-engine'),clip=require('./dist/vendor/clip'),R=require('./dist/review34-engine');
const rect=L.rect,p={cad:'69:99:9999999:999999999987',source:'Синтетический контроль',origin:null,region:'tver',polys:[[rect(0,0,100,80),rect(35,25,30,30)]],zones:[{name:'Учебный запрет',kind:'zouit',mode:'foot',polys:[[rect(0,0,15,80)]]}],opt:{...G.defaults,setback:3,kz:25,floors:5,limit:10}};
const geometry=G.geometry(p),c={map:p,geometry,limits:{kz:25,kpd:1.5,floors:7},stamp:'qa'};
const a={width:15,depth:10,count:8,floors:4,gap:5,step:5,proof:'Учебный контроль размеров, отступ и интервал',confirmed:true,parking:500,roads:500,green:1000,kids:100,sport:100,other:0};
const r=L.compute(c,a);assert(r.variants.length>0&&r.variants.length<=3);
let free=clip.union(...geometry.cells.map(r=>[r]));
for(const v of r.variants){
 assert(v.count>0&&v.count<=8);assert(v.footprint<=geometry.land*.25+1e-8);assert.equal(v.gross,v.footprint*4);assert(v.kpd<=1.5);assert.equal(v.balance,v.remainder-2200);
 for(const [i,b] of v.buildings.entries()){
  assert(L.area(clip.difference([rect(b.x,b.y,b.w,b.h)],free))<=1e-7);
  for(const z of v.buildings.slice(i+1)){assert(L.dist(b,z)>=5-1e-8);assert.equal(L.area(clip.intersection([rect(b.x,b.y,b.w,b.h)],[rect(z.x,z.y,z.w,z.h)])),0)}
 }
 assert(L.svg(c,v).includes('Корпус 1'));
}
assert.equal(L.compute(c,{...a,other:''}).variants[0].balance,null);
assert.equal(L.compute(c,{...a,count:100}).variants[0].count<=Math.floor(geometry.land*.25/(15*10)),true);
assert.equal(L.compute(c,{...a,width:300,depth:300}).variants.length,0);
assert.throws(()=>L.compute(c,{...a,floors:8}),/Этажность/);assert.throws(()=>L.compute(c,{...a,confirmed:false}),/Подтвердите/);
assert.throws(()=>L.compute(c,{...a,step:''}),/шаг/);
assert.throws(()=>L.context({opt:{scope:'shared',contour:'lot',region:'tver'}},0),/сверенная карта/);
const stamp1=R.mapStamp(p),stamp2=R.mapStamp({...p,opt:{...p.opt,setback:4}});assert.notEqual(stamp1,stamp2);
console.log('PASS geometry hole, setback, exclusion, interval, area limits, known/unknown budgets, no solution, missing/stale context');
const map2={...p,polys:[[L.rect(0,0,100,80)]],zones:[],coverageIncomplete:false},s={opt:{region:'tver',scope:'shared',contour:'lot'},gip:{land:{cad:p.cad,land:8000}},maps30:[map2],review34:{sources:[],layers:'reviewed',useGeometry:true,layerProof:'Синтетический контроль',geometryStamp:R.mapStamp(map2)}};
s.review34.geometryContext=R.context(s);for(const [key,value] of [['kz','25'],['kpd','1.5'],['floors','7'],['vri','yes']])s.review34.sources.push({key,value,doc:'Учебный документ',edition:'Дата условна',clause:'Раздел условный',scope:'Учебная применимость',decision:'applies',context:R.context(s)});
assert.equal(L.context(s,8000).limits.kpd,1.5);assert(L.compute(L.context(s,8000),a).variants.length>0);
assert.throws(()=>L.context(s,7900),/сверенная карта/);
const s2=JSON.parse(JSON.stringify(s));s2.maps30[0].opt.setback=4;assert.throws(()=>L.context(s2,8000),/сверенная карта/);
const s3=JSON.parse(JSON.stringify(s));s3.review34.sources=s3.review34.sources.filter(x=>x.key!=='vri');assert.throws(()=>L.context(s3,8000),/допустимость/);
console.log('PASS actual Review34 context: applied map, limits sources, stale setback, differing area, unconfirmed VRI.');
const Locks=require('./dist/locks71');
const fixed=Locks.apply(s,8000,{footprint:1200,parking:30,surface:20,note:'Учебный контроль'});
const lc=L.context(fixed,8000),lr=L.compute(lc,a);
assert(lr.variants.every(v=>v.footprint===1200&&v.count===8));
assert.equal(lr.lock.parking,30);
assert.throws(()=>L.compute(lc,{...a,count:7}),/фиксированным пятном/);
console.log('PASS Locks71: no silent relaxation of fixed footprint; parking number preserved (physical parking not checked).');
