'use strict';
// Presentation-only regression against production Work79Engine / page scripts.
// No project or external source queries are performed.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const W=require('./dist/work79-engine'),UI=require('./dist/work79');
global.Regional=require('./dist/regional');global.Economy75=require('./dist/economy75');global.Help76=require('./dist/help76');
const fixture=()=>({opt:{name:'Обезличенный проект',region:'tver',scope:'shared',stage:'dpt',contour:'lot'},houses:[{name:'Дом',method:'direct'}],shared:{}});
const exactIds=['apartments','area','population','floors','kz','kpd','need:parking','need:green','need:kids','need:sport','need:school','need:doo'];
const tagCount=(html,regex)=>[...html.matchAll(regex)].length;
const idx=(h,part)=>{const i=h.indexOf(part);A.ok(i>=0,part);return i};
let n=0;function check(label,f){f(); console.log('PASS',++n,label)}
check('Пустой вход: 3 шагa, прежние четыре поля, 2 исходных пути, нет вымышленного результата',()=>{
 const s=fixture(),before=JSON.stringify(s),m=W.assess(s),h=UI.render(m,s,{quick:true});
 A.equal(tagCount(h,/<li(?: |>)\w*/g),3);A.ok(h.includes('aria-current="step"'));
 for(const k of ['name','cad','region','area'])A.equal(tagCount(h,new RegExp('name="'+k+'"','g')),1);
 A.equal(tagCount(h,/id="work79QuickForm"/g),1);A.match(h,/<select name="region"[^>]*required><option value="" selected disabled>/);A.equal(tagCount(h,/button[^>]*type="submit"/g),1);
 A.ok(h.includes('data-work79-documents'));A.ok(h.includes('Для ввода по документам площадь не требуется'));
 A.ok(!h.includes('id="work79Map"'));A.ok(!h.includes('id="work79Network"'));A.ok(!h.includes('data-work79-scenario'));
 A.equal(JSON.stringify(s),before);
});
check('Новый черновик: отмена и ни одной прикрепляемой формы предыдущего проекта',()=>{
 let s=fixture(),m=W.assess(s),h=UI.render(m,s,{quick:true,draft:true,cancel:true});
 A.ok(h.includes('data-work79-cancel'));A.ok(h.includes('Новый проект · черновик'));A.ok(!h.includes('id="work792IntakeWrap"'));
 A.equal(tagCount(h,/id="work79Intake"/g),1);
});
check('Ж5: 3 сценария, 8 сетей, точные ТЭП и топ-3 вопроса в обеих ролях; порядок результат → риски → сценарии → детали',()=>{
 const s=fixture();s.shared.land=12000;s.gip={land:{zone:'Ж5'}};s.planning={site:{zone:'Ж5'}};
 const original=JSON.stringify(s);
 for(const engineer of [false,true]){
  const m=W.assess(s,{mode:engineer?'engineer':'manager'}),h=UI.render(m,s,{engineer});
  A.equal(tagCount(h,/data-work79-scenario="/g),3);A.equal(tagCount(h,/data-work79-selected="true"/g),1);
  A.equal(tagCount(h,/data-work79-network="/g),8);A.equal(tagCount(h,/id="work79Network"/g),1);
  for(const id of exactIds)A.equal(tagCount(h,new RegExp('data-work79-metric="'+id+'"','g')),1,id);
  const fmt=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
  for(const id of exactIds){let r=m.metrics.find(x=>x.id===id);const pos=idx(h,'data-work79-metric="'+id+'"'),ending=h.indexOf('</dd>',pos);A.ok(ending>pos);let txt=h.slice(pos,ending);A.ok(txt.includes(r?.value==null?'—':typeof r.value==='number'?fmt.format(r.value):String(r.value)),id);}
  A.ok(idx(h,'id="w79TepTitle"')<idx(h,'id="w79QuestionsTitle"'));
  A.ok(idx(h,'id="w79QuestionsTitle"')<idx(h,'id="work792ScenarioTitle"'));
  A.ok(idx(h,'id="work792ScenarioTitle"')<idx(h,'id="w79PlotTitle"'));
  A.ok(idx(h,'id="w79PlotTitle"')<idx(h,'id="work79Network"'));
  A.ok(idx(h,'id="work79Network"')<idx(h,'id="work792IntakeWrap"'));
  A.ok(h.includes('data-work792-intake-open'));A.ok(h.includes('Недостаточно данных.'));A.equal(tagCount(h,/data-work79-metric="economy:/g),0);
  if(m.issues.length)A.equal(tagCount(h.slice(idx(h,'id="work79Issues"'),h.indexOf('</ol>',idx(h,'id="work79Issues"'))),/data-work79-issue="/g),m.issues.length);
  A.equal(tagCount(h,/id="work79Sources"/g),engineer?1:0);
  A.equal(JSON.stringify(s),original);
  A.equal(tagCount(h,/id="work79Map"/g),1);
  fs.writeFileSync(path.join(__dirname,engineer?'preview-engineer.html':'preview-manager.html'),h);
 }
});
check('Фактические ТЭП без выдуманных вариантов: ноль коммерции отображается отдельно, площадь продажи не подменена квартирной',()=>{
 const s=fixture();s.opt.stage='pd';s.opt.popMode='project';s.shared.land=8000;s.houses=[{method:'direct',apartments:100,population:240,area:6000,gfa:8000,footprint:1100,floors:7,sales:5500,commercial:0}];let m=W.assess(s),h=UI.render(m,s);
 A.equal(m.scenarios.length,0);A.equal(tagCount(h,/data-work79-scenario="/g),0);
 A.equal(tagCount(h,/data-work79-metric="sales"/g),1);A.equal(tagCount(h,/data-work79-metric="area"/g),1);
 A.equal(tagCount(h,/data-work79-metric="commercial"/g),1);A.ok(h.includes('Подбор вариантов'));
});
check('Инженер: четыре рабочих группы, все маршруты сохранены, ширина в адаптивной сетке 4/2',()=>{
 const css=fs.readFileSync(path.join(__dirname,'dist/shell61.css'),'utf8'),js=fs.readFileSync(path.join(__dirname,'dist/studio.js'),'utf8');
 const block=js.slice(js.indexOf('const engineerTabs=['),js.indexOf('const managerTabs='));
 A.equal(tagCount(block,/\{key:'/g),4);
 for(const k of ['plot','gipland','cad29','wizard','map30','geometry','calc','planning','opt49','land','compare','reverse','economic','eng','gipeng','vk31','engineering','ready53','reports','history50','audit','norms','giprules','workflow','gipreport','registry','standards'])A.ok(block.includes(k+':'),k);
 A.match(css,/\.pro27 #ng27 \.tabs27\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)\}/);
 A.match(css,/\.pro27 #ng27 \.tabs27\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
});

check('Экономика руководителя: неполная себестоимость не даёт выручку/прибыль; полный набор отражает Economy75, без пересчёта',()=>{
 const s=fixture();s.opt.stage='pd';s.opt.popMode='project';s.shared.land=8000;s.shared.publicActual=0;s.shared.long=60;s.shared.short=10;
 s.houses=[{method:'direct',apartments:100,population:240,area:6000,gfa:8000,footprint:1100,floors:7,sales:5500,commercial:0}];
 let d=global.Economy75.blank();d.cases[1]={priceHousing:100000,saleCommercial:0,priceCommercial:0,saleParking:0,priceParking:0,extraDirect:12000000,soft:10000000,landCost:80000000,fees:1500000,tax:2000000,finance:3500000,reservePct:5,target:15,source:'Тест'};s.economy75=d;
 let h=UI.render(W.assess(s),s);A.ok(h.includes('Недостаточно данных.'));A.ok(h.includes('Известная часть бюджета'));A.ok(!h.includes('data-work79-metric="economy:Выручка"'));A.ok(!h.includes('data-work79-metric="economy:Разница"'));
 d.cases[1].buildRate=40000;const core=global.Economy75.model(s).results[1];A.ok(Number.isFinite(core.profit));
 h=UI.render(W.assess(s),s);for(const [label,val] of [['Выручка',core.rev],['Затраты',core.cost],['Разница',core.profit],['Маржа',core.margin]]){const pos=idx(h,'data-work79-metric="economy:'+label+'"'),end=h.indexOf('</dd>',pos);A.ok(h.slice(pos,end).includes(new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(val)));}
});

check('Существующий баланс территории представлен как раскрываемая детализация без подмены ядра: конфликт не даёт ложный остаток',()=>{
 const s=fixture();s.opt.stage='pd';s.shared.land=1000;s.shared.green=400;
 s.houses=[{method:'direct',area:6000,apartments:100,footprint:800}];s.audit={land:{building:0,roads:0,parking:0,dogs:0,other:0}};
 const b=global.Help76.balanceModel(s);A.equal(b.remaining,null);A.ok(b.conflicts?.length);
 const h=UI.render(W.assess(s),s);A.ok(h.includes('Баланс территории · Конфликт источников'));A.ok(h.includes('ввод 0 м² / ТЭП 800 м²'));A.ok(!h.includes('class="h76stack"'));
});
