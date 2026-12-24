'use strict';
// Actual file reader -> preview -> apply -> reports, synthetic document bytes.
const A=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const arg=path.resolve(process.argv[2]||process.cwd()),dist=fs.existsSync(path.join(arg,'dist','index.html'))?path.join(arg,'dist'):arg;
const I=require(path.join(dist,'intake781')),S=require(path.join(dist,'snapshot')),M=require(path.join(dist,'model')),E=require(path.join(dist,'engineering-engine')),W=require(path.join(dist,'work79-engine'));
if(typeof I.plan!=='function'||typeof I.applyPlan!=='function'){console.error('BLOCKED: new intake not available in target');process.exit(2)}
const seed=0x792aa11,trials=Number(process.env.NG_INTAKE_TRIALS||64);let rng=seed,count=0,passed=0,failures=[];
const int=(lo,hi)=>lo+((rng=(Math.imul(rng,1664525)+1013904223)>>>0)%(hi-lo+1));
const eq=(a,b,msg)=>{count++;A.equal(a,b,msg)};const ok=(a,msg)=>{count++;A.ok(a,msg)};
const clone=x=>JSON.parse(JSON.stringify(x));
const f=(name,text)=>new File([text],name,{type:'text/plain'});
async function main(){
 for(let i=0;i<trials;i++)try{
  const {region,prefix}=Object.entries({tver:'69',batino:'69',vladimir:'33',cherepovets:'35',saratov:'64',nn:'52',yaroslavl:'76',samara:'63'}).map(([region,prefix])=>({region,prefix}))[i%8];
  const cad=prefix+':99:9999999:'+String(1000+i),other=prefix+':99:9999999:'+String(9000+i),qty=int(1,350),area=qty*int(30,100),land=int(5000,35000);
  const s={opt:{name:'Обезличенный проект',region,stage:'pd',scope:'shared',contour:'lot'},shared:{land:''},houses:[{name:'Дом 1',method:'direct'},{name:'Дом 2',method:'direct',area:100,apartments:2}],gip:{land:{cad}}},opt={house:0,boundDocs:[1]};
  const gd=f('ГПЗУ контроль.txt','Кадастровый номер: '+cad+'\nПлощадь земельного участка: '+land+' м²');
  const td=f('ПЗУ контроль.txt','Общая площадь квартир;м²;'+area+'\nКоличество квартир;шт.;'+qty);
  const docs=await Promise.all([gd,td].map(x=>I.readFile(x,s))),old=JSON.stringify(s),p=I.plan(s,docs,opt),ids=p.rows.filter(x=>x.status==='candidate').map(x=>x.id);
  eq(JSON.stringify(s),old,'preview immutable');eq(ids.sort().join(','),['land:land','tep:apartments','tep:area'].sort().join(','),'3 eligible fields');
  // Attempt stale application after changing selected project; validation must reject.
  const changed=clone(s);changed.houses[0].name='Другой дом';
  ok((()=>{try{I.applyPlan(changed,docs,opt,ids,p.stamp);return false}catch{return true}})(),'stale plan blocked');
  const r=I.applyPlan(s,docs,opt,ids,p.stamp),v=r.state;eq(JSON.stringify(s),old,'apply produces copy');
  eq(v.shared.land,land,'land transfer');eq(v.gip.land.land,land,'land passport');eq(v.planning.site.land,land,'planning card');
  eq(v.houses[0].area,area,'area transfer');eq(v.houses[0].apartments,qty,'apartment transfer');eq(v.houses[1].area,100,'other house unchanged');eq(v.houses[1].apartments,2,'other house apartments unchanged');
  const t=M.aggregate(v.houses,M.options(v),v.shared,v.audit);eq(t.v.area,area+100,'TEP aggregate area');eq(t.v.apartments,qty+2,'TEP aggregate count');
  const w=W.assess(v,{intent:'project'});eq(w.metrics.find(x=>x.id==='area').value,area+100,'dashboard area');eq(w.metrics.find(x=>x.id==='apartments').value,qty+2,'dashboard count');
  const a=E.passport(v);eq(a.mode,'tep','actual data no concept');eq(a.q.houses.length,2,'actual detailed house count');
  const out=S.fromRows(clone(S.rows([{variant:'Проверка',snapshot:v}])))[0].snapshot;
  eq(out.intake792.records.length,2,'raw source journal persists');ok(out.intake792.records.every(x=>x.cad===cad&&x.source==='ПЗУ контроль.txt'&&x.house===0),'correct provenance');
  eq(I.plan(out,docs,opt).rows.filter(x=>x.status==='candidate').length,0,'no duplicate apply');
  const foreign=await I.readFile(f('ПЗУ чужого участка.txt','Кадастровый номер: '+other+'\nОбщая площадь квартир;м²;9999\nКоличество квартир;шт.;999'),s);
  eq(I.plan(s,[docs[0],foreign],opt).rows.filter(x=>x.status==='candidate'&&x.kind==='tep').length,0,'foreign TEP blocked');
  const foreignLand=await I.readFile(f('ГПЗУ чужого участка.txt','Кадастровый номер: '+other+'\nПлощадь земельного участка: 99999 м²'),s);
  eq(I.plan(s,[foreignLand],{house:0}).rows.filter(x=>x.status==='candidate').length,0,'foreign land blocked');
  passed++;
 }catch(e){failures.push({trial:i,seed:'0x'+rng.toString(16),error:e.stack});if(failures.length<=6)console.error('FINDING',i,e.message)}
 const summary={seed:'0x'+seed.toString(16),trials,assertions:count,passed,failures};if(process.env.NG_INTAKE_JSON)fs.writeFileSync(process.env.NG_INTAKE_JSON,JSON.stringify(summary,null,2));
 console.log('SUMMARY',JSON.stringify({...summary,failures:failures.length}));process.exitCode=failures.length?1:0;
}
main().catch(e=>{console.error(e);process.exitCode=1});
