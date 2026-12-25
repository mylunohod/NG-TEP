'use strict';
// Deterministic seed; fast-check automatically shrinks counterexamples.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const vendor=path.join(__dirname,'tests','vendor');
for(const line of fs.readFileSync(path.join(vendor,'SHA256SUMS'),'utf8').trim().split(/\r?\n/)){
 const match=/^([0-9a-f]{64})  (\.\/[^\r\n]+)$/.exec(line);A.ok(match,'Invalid QA integrity line');
 const relative=match[2];A.ok(!relative.includes('..'),'Invalid QA path');
 const file=path.join(vendor,relative);
 A.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),match[1],'QA dependency integrity: '+relative);
}
const fc=require('./tests/vendor/fast-check.cjs'),P=require('./dist/planning-engine'),E=require('./dist/economy75'),S=require('./dist/snapshot'),G=require('./dist/geo76');
let count=0,runs=0;
function property(name,arbitraries,fn,n=150){
 const seed=Number(process.env.NG_FASTCHECK_SEED||832512);
 const opt={seed,numRuns:n,verbose:true};
 if(process.env.NG_FASTCHECK_PATH&&process.env.NG_FASTCHECK_PROPERTY===name)opt.path=process.env.NG_FASTCHECK_PATH;
 if(process.env.NG_FASTCHECK_PROPERTY&&process.env.NG_FASTCHECK_PROPERTY!==name)return;
 fc.assert(fc.property(...arbitraries,fn),opt);runs+=n;console.log('PASS QA83',++count,name,n,'cases, seed',seed);
}
const I=(min,max)=>fc.integer({min,max}),close=(a,b)=>A.ok(Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(b)),a+' != '+b);
const base=()=>({opt:{name:'Синтетический контроль',region:'tver',scope:'shared',stage:'dpt',contour:'lot'},houses:[{name:'Дом',method:'direct'}],shared:{land:12000},gip:{land:{zone:'Ж5'}},planning:{site:{zone:'Ж5'}}});
property('scenario_coefficient_balance',[I(500,50000),I(0,20),I(5,50),I(50,350),I(3,18)],(land,excludePct,kz,kpd100,floors)=>{
 const p={land,excluded:land*excludePct/100,kz,kpd:kpd100/100,floors,green:15,roads:15,reserve:0,perPlace:25,publicPark:0,parkPerFlat:1,parkCap:50000,balance24:false};
 const s=base(),before=JSON.stringify(s),r=P.concepts(s,p);A.equal(JSON.stringify(s),before);A.ok(!r.error);
 for(const a of r.rows){if(a.error)continue;A.ok(Number.isSafeInteger(a.q)&&a.q>=0);close(a.footprint/land*100,a.kz);close(a.gfa/land,a.kpd);close(a.gfa/a.fl,a.footprint);
 A.ok(a.kz<=kz+1e-8&&a.kpd<=p.kpd+1e-8&&a.fl<=floors);if(a.remaining!==null){close(a.remaining,r.usable-a.used);A.ok(a.remaining>=-1e-7);}
 if(a.parking!==null){A.ok(a.parking>=0&&Number.isSafeInteger(a.parking));A.equal(a.underground+a.surface,a.parking);}
 }
},200);
property('utility_units_and_unknown',[I(1,3000),I(1,2000),I(1,50000),I(0,5000),I(0,10000),I(5,100)],(pop,q,heated,comm,runoff,factor)=>{
 const p={pop,q,heated,comm,runoff,water:180,waterComm:27,electricFactor:factor/100,kwFlat:4,kwComm:.1,kwOther:10,heatRate:65,ventRate:5,dhwRate:300,sewerFactor:.9,rain:.003,runoffCoeff:.7,reserveFactor:1.2,cosPhi:.9,tpRating:630},r=P.utilities(p);
 A.ok(r.valid);close(r.water,(pop*180+comm*27)/1000);close(r.sewer,r.water*.9);close(r.electric,q*4*factor/100+comm*.1+10);close(r.thermal,(heated*65+heated*5+pop*300)/1000);close(r.storm,runoff*.003*.7);close(r.kva,r.electric*1.2/.9);A.equal(r.tpCount,Math.ceil(r.kva/630));
 for(const k of ['water','waterComm']){const u=P.utilities({...p,[k]:null});A.equal(u.water,null);A.equal(u.sewer,null);}
 A.equal(P.utilities({...p,electricFactor:1.01}).valid,false);
},200);
property('budget_realizable_not_gfa',[I(1,50000),I(1,100000),I(1,50000),I(1,100000),I(0,1000000)],(housing,gfa,delta,rate,landCost)=>{
 const c={buildBasis:'realizable',realizableRate:rate,realizableSource:'QA синтетика',source:'QA',priceHousing:rate*2,saleCommercial:0,saleParking:0,landCost,coverage:Object.fromEntries(E.scopeRows.map(([k])=>[k,k==='land'?false:true]))};
 const q={housing,gfa,commercial:0,parking:0},x=E.calc(q,c),y=E.calc({...q,gfa:gfa+delta},c);A.equal(x.housingBuild,housing*rate);A.equal(x.cost,housing*rate+landCost);A.equal(y.cost,x.cost);A.equal(x.profit,housing*rate-landCost);
 A.equal(E.calc(q,{...c,landCost:null}).cost,null);A.equal(E.calc(q,{...c,coverage:{...c.coverage,projectTeam:null}}).cost,null);A.equal(E.calc(q,{...c,designExpense:123456}).cost,x.cost);
},180);
property('areas_snapshot_roundtrip',[I(1,100000),I(1,100000),I(0,100000),I(1,100000)],(area,gfa,sales,gross)=>{
 const s=base();s.houses[0]={name:'Дом',method:'direct',area,gfa,sales,residentialGross:gross,commercial:0};const packed=S.pack([{variant:'A',snapshot:s}]),out=S.unpack(packed)[0].snapshot;A.deepEqual(out,s);
 const r=P.areaBreakdown({area,gfa,sales,residentialGross:gross,commercial:0},null);A.equal(r.apartments,area);A.equal(r.gfa,gfa);A.equal(r.sales,sales);A.equal(r.residentialGross,gross);A.equal(r.commercial,0);A.equal(P.areaBreakdown({area,gfa,sales},null).residentialGross,null);
},150);
property('planar_metrics_and_translation',[I(-50000,50000),I(-50000,50000),I(1,500),I(1,500),I(-10000,10000),I(-10000,10000)],(x,y,w,h,dx,dy)=>{
 const pts=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],m=G.metrics(pts),r=G.metrics(pts.map(([a,b])=>[a+dx,b+dy]).reverse());close(m.area,w*h);close(m.perimeter,2*(w+h));close(r.area,m.area);close(r.perimeter,m.perimeter);
},200);
console.log(count+' fast-check groups / '+runs+' generated successful scenarios');
