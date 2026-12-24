'use strict';
// Independently derived numeric oracles; all states synthetic; deterministic seed.
const A=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const arg=path.resolve(process.argv[2]||process.cwd()),dist=fs.existsSync(path.join(arg,'dist','index.html'))?path.join(arg,'dist'):arg;
const M=require(path.join(dist,'model.js')),G=require(path.join(dist,'geo76.js')),E=require(path.join(dist,'economy75.js')),N=require(path.join(dist,'snapshot.js')),S=require(path.join(dist,'schema60.js'));
const seed=Number(process.env.NG_PROPERTY_SEED||0x792ed1)>>>0,trials=Number(process.env.NG_PROPERTY_TRIALS||256);
let rng=seed,count=0,passed=0,failures=[];
const int=(lo,hi)=>lo+((rng=(Math.imul(rng,1664525)+1013904223)>>>0)%(hi-lo+1));
const eq=(a,b,msg)=>{count++;A.equal(a,b,msg)};
const near=(a,b,msg)=>{count++;A.ok(Number.isFinite(a)&&Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(b)),msg+' '+a+' != '+b)};
const ok=(a,msg)=>{count++;A.ok(a,msg)};
const clone=x=>JSON.parse(JSON.stringify(x));
function block(name,fn){let fail=0;for(let i=0;i<trials;i++){try{fn(i)}catch(e){fail++;failures.push({name,trial:i,seed:'0x'+rng.toString(16),error:e.message});if(fail<=4)console.error('FINDING',name,i,e.message)}}if(!fail){passed+=trials;console.log('PASS',name,trials,'generated cases')}else console.log('FAIL',name,fail,'of',trials)}
const sum=(xs,k)=>xs.reduce((a,x)=>a+x[k],0);
const opt={name:'Учебный ЖК',region:'tver',stage:'pd',scope:'shared',contour:'lot',popMode:'project',reduction:'none'};
block('multi-house / mix / shared vs separate / order / incomplete',i=>{
 const houses=Array.from({length:int(2,7)},(_,j)=>{
  const mix=Array.from({length:int(1,5)},()=>({count:int(0,250),avg:int(24,120)}));if(!sum(mix,'count'))mix[0].count=1;
  const apartments=sum(mix,'count'),area=mix.reduce((a,x)=>a+x.count*x.avg,0),gfa=area+apartments*20,footprint=Math.ceil(gfa/int(3,18));
  return {name:'Дом '+j,method:i%2===0?'mix':'direct',mix,apartments,area,gfa,sales:area,commercial:0,population:apartments*2,footprint,land:footprint*4+int(100,3000),floors:12};
 });
 const frozen=JSON.stringify(houses),area=sum(houses,'area'),qty=sum(houses,'apartments'),land=sum(houses,'land'),norm=h=>({p:Math.ceil(Math.max(h.area/35,h.apartments*1.4)-1e-10),long:Math.ceil(Math.max(h.area/35*.425,h.apartments*.6)-1e-10),short:Math.ceil(h.area/35*.03-1e-10)});
 for(const scope of ['shared','separate']){
   const a=M.aggregate(houses,{...opt,scope},{land}),rev=M.aggregate(houses.slice().reverse(),{...opt,scope},{land});
   near(a.v.area,area,'area');eq(a.v.apartments,qty,'apartments');eq(a.v.population,sum(houses,'population'),'actual residents');near(a.c.kz,sum(houses,'footprint')/land,'Кз');near(a.c.kpd,sum(houses,'gfa')/land,'КПЗ');
   const expected=scope==='shared'?[norm({area,apartments:qty})]:houses.map(norm);
   eq(a.c.pop,sum(expected,'p'),'normative residents');eq(a.c.l,sum(expected,'long'),'long parking');eq(a.c.g,sum(expected,'short'),'guest parking');
   eq(a.c.total,a.c.l+a.c.g,'parking total');eq(a.c.insideL,scope==='shared'?Math.ceil(a.c.l*.5):expected.reduce((a,x)=>a+Math.ceil(x.long*.5),0),'onsite long');
   eq(a.c.doo,scope==='shared'?Math.ceil(a.c.pop*.06-1e-10):expected.reduce((a,x)=>a+Math.ceil(x.p*.06-1e-10),0),'preschool');
   eq(a.c.school,scope==='shared'?Math.ceil(a.c.pop*.10-1e-10):expected.reduce((a,x)=>a+Math.ceil(x.p*.10-1e-10),0),'school');
   near(a.c.vegetation,a.c.pop*6,'green target');near(a.c.kids,a.c.pop*.4,'children playground');near(a.c.sport,a.c.pop*.5,'sports');
   for(const k of ['pop','l','g','total','insideL','insideG','doo','school','kz','kpd'])eq(a.c[k],rev.c[k],k+' house order invariant');
   let broken=clone(houses);broken[0].method='direct';broken[0].apartments='';const bad=M.aggregate(broken,{...opt,scope},{land});
   eq(bad.v.apartments,null,'missing apartments');eq(bad.c.total,null,'parking cannot deem complete');eq(bad.c.pop,null,'population norm cannot deem complete');
 }
 eq(JSON.stringify(houses),frozen,'input not mutated');
});
block('parking allocation / no double-credit and external limits',()=>{
 const l=int(1,1000),g=int(0,150),insideL=Math.ceil(l/2),insideG=Math.ceil(g/2);
 const surface=int(0,500),underground=int(0,600),external=int(0,1000),excluded=int(0,external),commercial=int(0,250),cost=int(0,1000000);
 for(const externalMode of ['confirmed','conditional','unconfirmed']){
  const a=M.allocate({l,g,insideL,insideG},{surface,underground,external,excluded,commercial,externalMode,cost});
  const net=external-excluded,credit=externalMode==='unconfirmed'?0:Math.min(net,l-insideL);
  eq(a.physical,surface+underground+net,'physical spots');eq(a.credit,credit,'credited outside long');eq(a.need,l+g+commercial,'need');eq(a.credited,surface+underground+credit,'credited spots');
  eq(a.guestOn,Math.min(surface,g),'guest priority');eq(a.longOn+ a.publicOn+a.guestOn,surface+underground,'no double count');
  eq(a.conditional,externalMode==='conditional'&&credit>0,'outside conditional');
  eq(a.gap,a.credited-a.need,'need difference');eq(a.cost,a.undergroundAdd*cost,'cost');
 }
 eq(M.allocate({l,g,insideL,insideG},{surface,underground,external,excluded:external+1,commercial,cost}),null,'excluding more than physical impossible');
});
block('economy independent integer arithmetic and price/cost sensitivity',()=>{
 const q={housing:int(100,30000),commercial:int(0,1200),gfa:int(50000,65000),parking:int(0,450)},c={priceHousing:int(50000,300000),saleCommercial:int(0,q.commercial),priceCommercial:int(20000,200000),saleParking:int(0,q.parking),priceParking:int(0,1000000),buildRate:int(20000,100000),extraDirect:int(0,10000000),soft:int(0,50000000),landCost:int(0,500000000),fees:int(0,10000000),tax:int(0,30000000),finance:int(0,100000000),reservePct:int(0,20),target:int(0,30),source:'Синтетика'};
 const rev=q.housing*c.priceHousing+c.saleCommercial*c.priceCommercial+c.saleParking*c.priceParking;
 const base=q.gfa*c.buildRate+c.extraDirect+c.soft,other=base*(1+c.reservePct/100)+c.fees+c.tax+c.finance,cost=other+c.landCost,profit=rev-cost;
 const a=E.calc(q,c);
 for(const [key,val] of [['rev',rev],['cost',cost],['profit',profit],['margin',100*profit/rev],['roi',100*profit/cost],['maxLand',rev*(1-c.target/100)-other]])near(a[key],val,'economy '+key);
 near(E.calc(q,{...c,priceHousing:c.priceHousing+100}).profit,profit+100*q.housing,'price sensitivity');
 near(E.calc(q,{...c,landCost:c.landCost+100}).profit,profit-100,'land sensitivity');
 eq(E.calc(q,{...c,landCost:''}).profit,null,'unknown land cost');eq(E.calc(q,{...c,saleCommercial:q.commercial+1}).blocked,true,'oversale');
});
block('geometry union exact independent occupancy grid, winding, translation',()=>{
 const rects=Array.from({length:int(2,4)},()=>{let x=int(-12,10),y=int(-12,10);return [x,y,x+int(1,15),y+int(1,15)]});
 const cells=new Set();for(const [x,y,x2,y2] of rects)for(let i=x;i<x2;i++)for(let j=y;j<y2;j++)cells.add(i+','+j);
 const opts={source:'LOCAL',target:'same',units:'m',axis:'xy',sourceDocument:'Синтетический геометрический контроль'};
 function parse(dx=0,dy=0,reverse=false){return rects.map(([x,y,a,b])=>{let ring=[[x+dx,y+dy],[a+dx,y+dy],[a+dx,b+dy],[x+dx,b+dy]];if(reverse)ring.reverse();return ring.map(p=>p.join(' ')).join('\n')}).join('\n\n')}
 const a=G.analyze(G.parseTable(parse()),opts),b=G.analyze(G.parseTable(parse(30000,-40000,true)),opts);
 const total=rects.reduce((n,[x,y,x2,y2])=>n+(x2-x)*(y2-y),0);
 near(a.sumArea,total,'sum areas');near(a.unionArea,cells.size,'independent grid union');near(a.overlap,total-cells.size,'duplicate area');near(a.unionArea,b.unionArea,'translation + winding');near(a.overlap,b.overlap,'translated overlap');
});
block('snapshot numeric edge and invalid structure',i=>{
 const blank={opt:{...opt},houses:[{name:'Дом',method:'direct',area:1234,apartments:50}],shared:{land:10000}};
 for(const x of [NaN,Infinity,-Infinity]){const raw=clone(blank);raw.houses[0].apartments=x;ok((()=>{try{N.validate(raw);return false}catch{return true}})(),'invalid count rejected');}
 for(const x of [1e100,-1,50.5]){const raw=clone(blank);raw.houses[0].apartments=x;N.validate(raw);eq(M.normalize(raw.houses[0]).apartments,null,'invalid draft excluded from calculation');ok((()=>{try{S.validate(raw,{strictFields:true});return false}catch{return true}})(),'strict schema rejects invalid numeric draft')}
 const zero=clone(blank);zero.shared.land=0;zero.houses[0].population=0;N.validate(zero);eq(N.unpack(N.pack([{variant:'Учебный',snapshot:zero}]))[0].snapshot.houses[0].population,0,'explicit zero');
 for(const v of ['',null,undefined]){const unknown=clone(blank);unknown.houses[0].apartments=v;eq(M.normalize(unknown.houses[0]).apartments,null,'unknown not zero')}
});
const summary={seed:'0x'+seed.toString(16),trialsPerBlock:trials,assertions:count,passedCases:passed,failures};
if(process.env.NG_PROPERTY_JSON)fs.writeFileSync(process.env.NG_PROPERTY_JSON,JSON.stringify(summary,null,2));
console.log('SUMMARY',JSON.stringify({...summary,failures:failures.length}));process.exitCode=failures.length?1:0;
