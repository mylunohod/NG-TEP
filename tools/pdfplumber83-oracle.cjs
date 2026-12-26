'use strict';
// The Python CLI test creates the real synthetic source and passes this
// script the evidence JSON; do not pass a private or production document.
const A=require('node:assert/strict'),fs=require('node:fs'),I=require('../dist/intake781'),D=require('../dist/land-doc-engine');
const parsed=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),cad='69:40:0000000:53',foreign='69:40:0000000:99';
const base=(id=cad)=>({opt:{name:'Учебный ЖК',region:'tver',stage:'dpt',scope:'shared',contour:'lot'},shared:{land:''},houses:[{name:'Дом 1',method:'direct'}],gip:{land:{cad:id}}});
(async()=>{
 const file=new File([JSON.stringify(parsed)],'extract.ng-pdfplumber.json',{type:'application/json'});
 const s=base(),d=await I.readFile(file,s),rows=I.preview(d).rows;
 A.equal(d.kind,'gpzu');A.equal(d.extraction.tableCount,1);A.match(d.name,new RegExp(parsed.source.sha256));
 const floor=rows.find(x=>x.key==='floorTable');A.ok(floor,JSON.stringify(rows));A.equal(floor.page,1);A.deepEqual(D.floorLimits(floor.value),[{floor:10,kz:30,kpd:3},{floor:14,kz:23,kpd:3.22}]);A.match(floor.source,new RegExp(parsed.source.sha256));
 A.equal(I.autoIntake(s,[d]).affected.length,0);A.equal(s.gip.land.floorTable,undefined);
 const opts={asOf:'2026-12-26'},plan=I.plan(s,[d],opts),candidate=plan.rows.find(x=>x.id==='land:floorTable');
 if(process.argv[3]==='unknown'){A.notEqual(candidate.status,'candidate');A.throws(()=>I.applyPlan(s,[d],opts,['land:floorTable'],plan.stamp));console.log('PASS actual PDF missing municipality blocks local regulation');return;}
 A.equal(candidate.status,'candidate');
 const ids=plan.rows.filter(x=>x.status==='candidate').map(x=>x.id),r=I.applyPlan(s,[d],opts,ids,plan.stamp);
 A.equal(r.state.gip.land.provenance.floorTable.sources[0].page,1);A.match(r.state.gip.land.provenance.floorTable.sources[0].file,new RegExp(parsed.source.sha256));A.ok(!r.state.gip.land.provenance.floorTable.autoRead);A.ok(!r.state.maps30?.length);
 const wrong=I.plan(base(foreign),[d],opts);A.equal(wrong.rows.some(x=>x.status==='candidate'),false);A.throws(()=>I.applyPlan(base(foreign),[d],opts,['land:floorTable'],wrong.stamp));A.equal(I.autoIntake(base(foreign),[d]).affected.length,0);
 for(const mutate of [v=>v.source.sha256='bad',v=>v.pages[0].tableLayout[0].y=Infinity,v=>v.pages[0].layout='fake',v=>v.source.name='../a.pdf',v=>v.pages[0].page=99]){let v=structuredClone(parsed);mutate(v);A.throws(()=>I.pdfEvidence(v));}
 console.log('PASS real pdfplumber PDF → JSON → intake: two floor rows and page/SHA; review-only; foreign KН rejected; malformed metadata rejected');
})().catch(err=>{console.error(err);process.exit(1);})
