'use strict';
// Synthetic independent regression / metamorphic harness; accepts checkout or dist path.
const A=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const arg=path.resolve(process.argv[2]||process.cwd()),dist=fs.existsSync(path.join(arg,'dist','index.html'))?path.join(arg,'dist'):arg;
const seed=Number(process.env.NG_AUDIT_SEED||0x792ca1c)>>>0,trials=Number(process.env.NG_AUDIT_TRIALS||64);
let rng=seed, checks=0,passed=0,findings=[];
const next=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng};
const int=(lo,hi)=>lo+next()%(hi-lo+1),copy=x=>JSON.parse(JSON.stringify(x));
const eq=(a,b,msg)=>{checks++;A.equal(a,b,msg)};
const near=(a,b,msg)=>{checks++;A.ok(Number.isFinite(a)&&Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(b)),msg+': '+a+' != '+b)};
const ok=(a,msg)=>{checks++;A.ok(a,msg)};
function test(label,fn){try{fn();passed++;console.log('PASS',label)}catch(e){findings.push({label,error:e.stack});console.error('FINDING',label,e.message)}}
const ctx=vm.createContext({console,TextEncoder,TextDecoder,URL,Intl,Date,document:{addEventListener(){}},esc:v=>String(v??''),AuditUI:{}});ctx.window=ctx;
const files=['norms36','norm39','release','regional','norm72','model','locks71','planning-engine','map-engine','sources75','zone57','review34-engine','water56','heat56','extras56','profiles60','thermal60','rso-engine','decision35-engine','readiness53-engine','schema60-standalone','schema60','input60','power60','concept63','economy75','snapshot','land-doc-engine','audit-engine','gip-engine','electric-engine','engineering-engine','eng40','core27','control36','review37','nn38','executive42','fit43','net54','quick55','concept63-export','compare64','wizard64','kit64','passport64','provenance65','integrity65','report65','decision35-ui','note56','focus77-engine','work79-engine'];
for(const f of files)vm.runInContext(fs.readFileSync(path.join(dist,f+'.js'),'utf8'),ctx,{filename:f+'.js'});
// Same global browser-facing functions, with DOM-free report serialization.
vm.runInContext(fs.readFileSync(path.join(dist,'app.js'),'utf8').split('\n').slice(5,7).join('\n'),ctx);
const {Decision35:D,Report65:R,Passport64:P,RSOEngine:E,Net54:N,Note56:Note,Work79Engine:W,NGSnapshot:S,Model:M}=ctx;
const modelNode=require(path.join(dist,'model.js')),thermal=require(path.join(dist,'thermal60.js')),gip=require(path.join(dist,'gip-engine.js'));
const regions={tver:'69',batino:'69',vladimir:'33',cherepovets:'35',saratov:'64',nn:'52',yaroslavl:'76',samara:'63'};
const fmt=(v,u)=>Number.isFinite(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:2})+(u?' '+u:''):'н/д';
function fixture(i){
 const region=Object.keys(regions)[i%8],cad=regions[region]+':99:9999999:'+String(1000+i);
 const quantity=int(10,480),residents=quantity*int(1,4),area=quantity*int(35,120),gfa=area+quantity*int(10,35),footprint=Math.ceil(gfa/int(4,19)),land=footprint*4+int(3000,30000);
 const s={opt:{name:'Обезличенный проект '+i,region,scope:'shared',stage:'pd',contour:'lot',popMode:'project'},houses:[{name:'Контрольный дом',method:'direct',apartments:quantity,area,gfa,footprint,population:residents,floors:12,commercial:0,sales:area}],shared:{land},gip:{land:{cad,land,zone:'Ж5'}},planning:{site:{cad,land,zone:'Ж5'}},audit:{}};
 const p=E.empty();p.cad=cad;
 const q=int(30,200),hot=int(3,15),other=int(0,20),otherHot=int(0,other),irr=int(0,10),day=q+other+irr+10,wh=day/20,ws=wh/3.6+1,hHour=(hot+otherHot)/12,hSec=hHour/3.6+1;
 const sd=int(20,300),ss=sd/24/3.6+3,heating=int(20,1000),vent=int(0,50),dhw=int(0,80),heatOther=int(0,30),gdesign=int(1,98),rdesign=int(1,170),out=int(10,90),power=int(10,1000),per=int(1,3),ext=int(0,20),reserve=int(0,50);
 const input={power:{p:power,pFire:20,pf:.9,u:400},water:{res:q,hot,other,otherHot,irr,hotScheme:'central',dayMax:day,wh,ws,hHour,hSec},sewer:{sd,ss,loss:0,import:0},heat:{heating,vent,dhw,heatOther},rain:{rdesign},fire:{out,duration:3,int:5,aup:0},gas:{gdesign},tel:{telPer:per,telOther:ext,telReserve:reserve}};
 const exp={power,water:q-hot+other-otherHot+irr,sewer:sd,heat:heating+vent+dhw+heatOther,rain:rdesign,fire:out,gas:gdesign,tel:Math.ceil((quantity*per+ext)*(100+reserve)/100)};
 const req={},tu={};
 for(const k of E.keys){
   req[k]=exp[k]+int(1,50);tu[k]=req[k]+int(1,50);
   p.systems[k]={mode:'manual',...input[k],org:'Учебный оператор',point:'Учебный ввод '+k,basis:'Синтетическое основание '+k,requested34:req[k],basis34:'Синтетическое обоснование',check34:'Синтетическая сверка',tu:tu[k],tuRef:'Учебные ТУ '+k,tuIssued66:'2025-01-01',tuUntil66:'2035-01-01',tuOrg66:'Учебный оператор',tuPoint66:'Учебный ввод '+k,tuUnit66:E.units34[k],tuRegime66:E.tuRegimes66[k]};
 }
 s.rso32={profiles:[p],active:0};for(const k of E.keys)p.systems[k].stamp34=E.assess(s,p).systems[k].checkStamp;
 return {s,p,exp,req,tu,quantity,residents,area,footprint,gfa,land};
}
function rows(s){const p=s.rso32.profiles[0],a=E.assess(s,p);return Object.fromEntries(E.keys.map(k=>[k,N.row(k,a.systems[k])]))}
function checkOne(i){
 const {s,p,exp,req,tu,quantity,residents,area,gfa,footprint,land}=fixture(i);
 const frozen=JSON.stringify(s),a=E.assess(s,p),z=D.model(s),w=W.assess(s,{intent:'confirmed'}),w2=W.assess(s,{intent:'confirmed',mode:'engineer'}),pRows=P.networkRows(z),r=R.summary(s,z),app=R.appendix(s,z),sheets=R.sheets(s,z),summarySheet=Object.values(sheets)[0];
 // Independent arithmetic, not just cross-module equality.
 for(const k of E.keys){
   const n=N.row(k,a.systems[k]),w1=w.networks.find(x=>x.id===k),pp=pRows.find(x=>x.key===k),short=r.networks.find(t=>t[0]===pp.label),appendix=app.sections.find(t=>t.title.startsWith('Д. Контур')&&t.title.includes('итог по сетям')).rows.find(t=>t[0]===n.title),note=Object.fromEntries(Note.build(a,k).sections.find(t=>t.title.startsWith('2.')).rows);
   near(n.calc,exp[k],k+' demand');near(n.request,req[k],k+' request');near(n.limit,tu[k],k+' confirmed TU');near(n.delta,tu[k]-exp[k],k+' balance');
   eq(n.calcUnit,({power:'кВт',water:'м³/сут',sewer:'м³/сут',heat:'кВт',rain:'л/с',fire:'л/с',gas:'м³/ч',tel:'шт.'})[k],k+' calculation unit');eq(n.requestUnit,E.units34[k],k+' request unit');eq(n.limitUnit,n.calcUnit,k+' limit unit');
   for(const [v,x] of [[w1.demand,exp[k]],[w1.request,req[k]],[w1.tu,tu[k]],[pp.estimate,exp[k]],[pp.requested,req[k]],[pp.limit,tu[k]]])near(v,x,k+' dashboard/passport');
   eq(w1.tuReceipt,'received',k+' receipt');eq(short[2],fmt(exp[k],n.calcUnit),k+' report demand');eq(short[3],fmt(req[k],n.requestUnit),k+' report request');eq(short[4],fmt(tu[k],n.limitUnit),k+' report limit');
   eq(appendix[1],short[2],k+' report appendix');
   ok(summarySheet.some(t=>t[0]===short[0]&&t[2]===short[2]&&t[3]===short[3]&&t[4]===short[4]),k+' worksheet');
   // Notes can contain unrounded decimals, parse independently and verify actual numeric value.
   for(const [text,value,unit] of [[note['Потребность — '+(n.calcLabel||'расчётный показатель')],exp[k],n.calcUnit],[note['Запрашиваемая нагрузка'],req[k],n.requestUnit],[note['Лимит по ТУ'],tu[k],n.limitUnit]]){
     ok(text.endsWith(' '+unit),k+' note unit');near(Number(text.slice(0,-(unit.length+1)).replace(',','.')),value,k+' note value');
   }
 }
 eq(JSON.stringify(w.networks),JSON.stringify(w2.networks),'manager-engineer data parity');
 const m=k=>w.metrics.find(x=>x.id===k)?.value;
 for(const [k,v] of [['apartments',quantity],['population',residents],['area',area],['gfa',gfa],['kz',100*footprint/land],['kpd',gfa/land]])near(m(k),v,'TEP '+k);
 eq(JSON.stringify(s),frozen,'all report consumers immutable');
 if(i%8===0){
   const rs=[{variant:'Текущий',snapshot:s}],restored=S.fromRows(copy(S.rows(rs)))[0].snapshot;
   eq(JSON.stringify(restored),frozen,'JSON in Excel roundtrip');eq(JSON.stringify(S.unpack(copy(S.pack(rs)))[0].snapshot),frozen,'JSON roundtrip');
   for(const k of E.keys)near(rows(restored)[k].calc,exp[k],k+' restored');
 }
}
for(let i=0;i<trials;i++)test('8-network generated project #'+i,()=>checkOne(i));
test('single-network TU mutation: all eight wrong-unit, wrong-point, wrong-source, expired, missing',()=>{
 const {s,exp,req,tu}=fixture(100);
 for(const k of E.keys)for(const patch of [{tuUnit66:'м³/мин'},{tuPoint66:'Чужой ввод'},{tuRef:'Чужой участок 33:99:9999999:10'},{tuUntil66:'2020-01-01'},{tu:''}]){
  const c=copy(s),p=c.rso32.profiles[0];Object.assign(p.systems[k],patch);const n=rows(c);
  eq(n[k].limit,null,k+' mutated TU unverified');eq(n[k].delta,null,k+' no reserve');ok(n[k].status!=='green',k+' cannot be green');
  near(p.systems[k].requested34,req[k],k+' independent raw request retained');
  for(const other of E.keys.filter(x=>x!==k)){near(n[other].limit,tu[other],other+' independent limit');near(n[other].calc,exp[other],other+' independent demand');}
 }
});
test('input mutation after checking: all 8 stamps become stale individually, stale demand never becomes confirmed',()=>{
 const {s}=fixture(200);
 const mutate={power:{p:1},water:{res:999},sewer:{sd:1},heat:{heating:1},rain:{rdesign:1},fire:{out:1},gas:{gdesign:1},tel:{telOther:999}};
 for(const k of E.keys){
  const c=copy(s),p=c.rso32.profiles[0];Object.assign(p.systems[k],mutate[k]);
  const a=E.assess(c,p),n=N.row(k,a.systems[k]);eq(n.delta,null,k+' stale delta');ok(n.status!=='green',k+' not green');
  ok(/изменилось|перепроверить/i.test(a.systems[k].review),k+' review revoked');
 }
});
test('zero versus absent for all eight networks: no automatic TU or deficit; restore raw zero',()=>{
 const {s}=fixture(300);
 const fields={power:'p',water:'res',sewer:'sd',heat:'heating',rain:'rdesign',fire:'out',gas:'gdesign',tel:'telPer'};
 for(const k of E.keys){
  const c=copy(s),p=c.rso32.profiles[0];p.systems[k][fields[k]]='';delete p.systems[k].stamp34;
  const assessed=E.assess(c,p).systems[k],n=N.row(k,assessed);eq(assessed.main.value,null,k+' missing calculation input');if(n.calc!==null)eq(n.calcKind,'Оценка',k+' fallback is labeled estimate');eq(n.delta,null,k+' no reserve');
  if(['power','sewer','rain','fire','gas'].includes(k)){
    p.systems[k][fields[k]]=0;const r=rows(c)[k];eq(r.calc,0,k+' true zero');
  }
 }
});
const summary={seed:'0x'+seed.toString(16),trials,checks,passed,findings};
if(process.env.NG_AUDIT_JSON)fs.writeFileSync(process.env.NG_AUDIT_JSON,JSON.stringify(summary,null,2));
console.log('SUMMARY',JSON.stringify({seed:summary.seed,trials,checks,passed,findings:findings.length}));
process.exitCode=findings.length?1:0;
