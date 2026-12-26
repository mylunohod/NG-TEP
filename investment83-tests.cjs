'use strict';
// Synthetic independent arithmetic and real browser-facing report entry points.
const A=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const ctx=vm.createContext({console,TextEncoder,TextDecoder,URL,Intl,Date,document:{addEventListener(){}},esc:v=>String(v??''),AuditUI:{}});ctx.window=ctx;
const files=['norms36','norm39','release','regional','norm72','model','locks71','planning-engine','map-engine','sources75','zone57','review34-engine','water56','heat56','extras56','profiles60','thermal60','rso-engine','decision35-engine','readiness53-engine','schema60-standalone','schema60','input60','power60','concept63','economy75','econ77','snapshot','land-doc-engine','audit-engine','gip-engine','electric-engine','engineering-engine','eng40','core27','control36','review37','nn38','executive42','fit43','net54','quick55','concept63-export','compare64','wizard64','kit64','passport64','provenance65','integrity65','report65','decision35-ui','note56','focus77-engine','work79-engine'];
for(const f of files)vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),ctx,{filename:f+'.js'});
vm.runInContext(fs.readFileSync('dist/app.js','utf8').split('\n').slice(5,7).join('\n'),ctx);
const {Economy75:E,Decision35:D,Report65:R}=ctx;
const project=()=>({opt:{name:'Обезличенный <тест>',region:'tver',scope:'shared',stage:'pd',contour:'lot',popMode:'project'},houses:[{name:'Контрольный дом',method:'direct',apartments:20,area:1000,sales:900,gfa:1350,footprint:150,population:40,floors:9,commercial:100}],shared:{land:12000},gip:{normative:{quick:{passportCase:'2'}}},planning:{site:{zone:'Ж5'}},audit:{}});
const input={buildBasis:'realizable',realizableRate:1000,realizableSource:'Синтетическая ставка',source:'Синтетическая единая база',coverage:{...E.scope82,offsiteNetworks:false,financing:false,sales:false,tax:false,reserve:false,other:false},commercialBuild:100000,landCost:50000,offsiteNetworks:20000,rsoFee:30000,marketingExpense:40000,realEstateExpense:5000,projectTeamExpense:10000,finance:10000,salesExpenses:1000,tax:2000,reservePct:10,otherOut:3000,priceHousing:2000,saleCommercial:80,priceCommercial:1000,saleParking:0,target:20};
const s=project();s.economy75={cases:[{}, {}, input],basis:null,reviewedAt:null};
const z=D.models(s).current,a=E.investment(s,{decision:z}),q=E.quantities(s)[2];
A.equal(q.housing,900);A.equal(q.commercial,100);A.equal(a.index,2);A.equal(a.stale,true);A.ok(a.complete);
const direct=900*1000+100000+20000+30000,reserve=direct*.1,other=direct+reserve+40000+5000+10000+10000+1000+2000+3000,cost=other+50000,rev=900*2000+80*1000;
const row=k=>a.rows.find(t=>t[0]===k)?.[1];
A.equal(row('Полный бюджет'),cost);A.equal(row('Выручка'),rev);A.equal(row('Разница выручка − затраты'),rev-cost);A.equal(row('Предельная цена земли'),rev*.8-other);A.equal(a.priceGap,rev*.8-other-50000);
A.equal(a.stress[0].delta,-rev*.1);A.ok(Math.abs(a.stress[1].delta+direct*.1*1.1)<1e-6);A.ok(Math.abs(a.stress[2].delta+rev*.1+direct*.1*1.1)<1e-6);
const before=JSON.stringify(s),h=R.html(s,z),sheets=R.sheets(s,z),compact=E.compact(s);
A.equal((h.match(/class="p64sheet"/g)||[]).length,3);A.ok(h.includes('Инвестиционная оценка'));A.ok(h.includes('Раздел 3 из 3'));A.ok(h.includes('Инженерные сети и риски'));A.ok(h.includes('Нужна повторная сверка'));A.ok(!h.includes('Обезличенный <тест>'));
const summary=Object.values(sheets)[0];A.equal(summary.find(t=>t[0]==='Полный бюджет')[1],cost);
A.equal(R.summary(s,z).networks.length,8);A.ok(compact.includes('Чувствительность'));A.equal(JSON.stringify(s),before);
delete input.rsoFee;const partial=E.investment(s);A.equal(partial.complete,false);A.equal(partial.rows.find(t=>t[0]==='Полный бюджет')[1],null);A.equal(partial.subtotal,900000+100000+20000+40000+5000+10000+10000+1000+2000+3000+50000);A.ok(partial.stress.every(t=>t.delta===null));A.ok(partial.missing.some(t=>t.includes('РСО')));
A.equal(E.investment(project()).entered,false);A.equal(E.investment(project()).subtotal,null);A.equal((R.html(project(),D.models(project()).current).match(/class="p64sheet"/g)||[]).length,2);
// Selected concept is bound to the exact quick55 scenario, not silently shifted.
const concept=project();concept.houses=[{name:'Дом',method:'direct'}];concept.gip.normative.quick.passportMode='concept';concept.economy75={cases:[{},{},input],basis:null};
A.equal(E.quantities(concept)[2].housing,null);concept.economy75.cases[2]={...input,salesEstimateKey:E.quantities(concept)[2].consentKey};
const c=D.models(concept).current, ci=E.investment(concept,{decision:c});
A.equal(ci.index,2);A.ok(!ci.blocked);A.equal(ci.quantities.housing,c.quick55.selected.area);
A.ok(E.investment(concept,{decision:{quick55:{...c.quick55,selected:null}}}).blocked);
A.ok(E.investment(concept,{decision:{quick55:{...c.quick55,selected:{...c.quick55.selected,area:c.quick55.selected.area+1}}}}).blocked);
console.log('PASS 0.83: independent full and partial investment, selected TEP, stress, missing RSO, 8 networks, actual Report65 PDF markup / Excel / compact, no state writes.');
// A numerical rate entered in the new-project short form need not yet have a
// document or complete coverage. Preserve the conditional product, not budget.
{
 const s=project();s.houses=[{name:'Дом',method:'direct'}];s.shared.land=10000;s.gip.normative.quick={passportMode:'concept',passportCase:'1'};s.economy75={cases:[{},{buildBasis:'realizable',realizableRate:61000,coverage:{...E.scope82}},{}],basis:null};
 A.equal(E.investment(s).housingEstimate,null);s.economy75.cases[1].salesEstimateKey=E.quantities(s)[1].consentKey;
 const z=D.models(s).current,a=E.investment(s,{decision:z}),q=E.quantities(s)[1],raw=E.model(s).results[1];
 A.equal(a.index,1);A.ok(q.housing>0);A.equal(a.housingEstimate,q.housing*61000);A.equal(raw.housingBuild,null);A.equal(a.housingIncluded,false);A.equal(a.subtotal,null);A.equal(a.complete,false);A.equal(a.rows.find(t=>t[0]==='Полный бюджет')[1],null);A.ok(a.housingEstimateStatus.includes('не проверен'));
 A.ok(R.html(s,z).includes('состав ставки не проверен'));A.equal(Object.values(R.sheets(s,z))[0].find(t=>String(t[0]).startsWith('Строительство жилья ·'))[1],a.housingEstimate);
 s.economy75.cases[1].realizableSource='Учебная неподтверждённая структура';const b=E.investment(s);A.equal(b.housingEstimate,a.housingEstimate);A.equal(b.housingIncluded,false);A.equal(b.subtotal,null);
 // Explicitly separate land: its known amount may appear in partial subtotal,
 // but unverified scope housing estimate must not enter that subtotal.
 s.economy75.cases[1].landCost=12345;const c=E.investment(s);A.equal(c.subtotal,12345);A.equal(c.housingEstimate,a.housingEstimate);
 const reference=E.calc({housing:14304,commercial:0,gfa:20000,parking:null},{buildBasis:'realizable',realizableRate:61000});
 A.equal(reference.housingEstimate,872544000);A.equal(reference.housingBuild,null);A.equal(reference.cost,null);
 console.log('PASS short-entry rate-only: 14,304 × 61,000 = 872,544,000 conditional housing estimate, not subtotal or full budget.');
}
// Final passport markup: first page executive decision, exact data on next
// pages, independent row and column widths and no private source injection.
{
 const s=project();s.economy75={cases:[{}, {}, {buildBasis:'realizable',realizableRate:61000,coverage:{...E.scope82}}],basis:null};
 const z=D.models(s).current,h=R.html(s,z),a=R.summary(s,z);
 const sheets=h.split('<div class="p64sheet">').slice(1);
 A.equal(sheets.length,3);A.ok(sheets[0].includes('class="p64lead"'));A.ok(sheets[0].includes('Ключевое ограничение:'));A.ok(sheets[0].includes('Следующий шаг:'));A.ok(sheets[0].includes('Условная стоимость жилья'));
 A.ok(sheets[0].includes('не полный бюджет'));A.ok(sheets[1].includes('Инженерные сети и риски'));A.ok(sheets[2].includes('Инвестиционная оценка'));
 for(const match of h.matchAll(/<table>(.*?)<\/table>/gs)){
  const content=match[1],widths=[...content.matchAll(/<col style="width:(\d+(?:\.\d+)?)%">/g)].map(x=>Number(x[1])),headers=[...content.matchAll(/<th scope="col">/g)];
  A.equal(widths.reduce((x,y)=>x+y,0),100);A.equal(headers.length,widths.length);
  for(const rw of content.matchAll(/<tr>(.*?)<\/tr>/gs))A.equal([...rw[1].matchAll(/<(?:th|td)(?:\s|>)/g)].length,widths.length);
 }
 A.match(R.css,/p64 thead\{display:table-header-group/);
 A.ok(Object.values(R.sheets(s,z))[0].some(x=>x[0]==='Экономика · условная сводка'&&x[1]===a.executive.finance));
 A.ok(!h.includes('Обезличенный <тест>'));
 console.log('PASS first-page executive risk/decision/budget, 3 independent sections, balanced column widths, repeated print table headers, exact Excel source, escaped markup.');
}
