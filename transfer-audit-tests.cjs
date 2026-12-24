'use strict';
const A=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const ctx=vm.createContext({console,TextEncoder,TextDecoder,URL,Intl,Date,document:{addEventListener(){}},esc:v=>String(v??''),AuditUI:{}});ctx.window=ctx;
const files=['norms36','norm39','release','regional','norm72','model','locks71','planning-engine','map-engine','sources75','zone57','review34-engine','water56','heat56','extras56','profiles60','thermal60','rso-engine','decision35-engine','readiness53-engine','schema60-standalone','schema60','input60','power60','concept63','economy75','snapshot','land-doc-engine','audit-engine','gip-engine','electric-engine','engineering-engine','eng40','core27','control36','review37','nn38','executive42','fit43','net54','quick55','concept63-export','compare64','wizard64','kit64','passport64','provenance65','integrity65','report65','decision35-ui','note56','focus77-engine','work79-engine'];
for(const f of files){try{vm.runInContext(fs.readFileSync(path.join(__dirname,'dist',f+'.js'),'utf8'),ctx,{filename:f+'.js'})}catch(e){console.error(f,e.message);throw e}}
vm.runInContext(fs.readFileSync(path.join(__dirname,'dist','app.js'),'utf8').split('\n').slice(5,7).join('\n'),ctx);
const {Decision35:D,Report65:R,Passport64:P,RSOEngine:E,Net54:N,Note56:Note,Work79Engine:W}=ctx;
const cad='69:99:9999999:10';
const project=()=>({opt:{name:'Учебный проект',region:'tver',scope:'shared',stage:'pd',contour:'lot',popMode:'project'},houses:[{name:'Дом 1',method:'direct',apartments:100,area:6000,gfa:8500,footprint:1100,population:240,floors:10,commercial:100,sales:5900},{name:'Дом 2',method:'direct',apartments:50,area:3000,gfa:4250,footprint:550,population:120,floors:12,commercial:0,sales:2900}],shared:{land:12000},gip:{land:{cad,land:12000,zone:'Ж5'}},planning:{site:{cad,land:12000,zone:'Ж5'}},audit:{}});
function assertEq(a,b,desc){A.equal(a,b,desc)}
function rowLabel(x){return x.label||x.title}
function run(s,desc){let before=JSON.stringify(s),z=D.model(s),r=R.summary(s,z),a=R.appendix(s,z),p=P.networkRows(z),n=E.assess(s,z.rs),w=W.assess(s,{intent:'project'});
 assertEq(JSON.stringify(s),before,desc+' immutable');
 assertEq(r.tep.find(x=>x[0]==='Квартиры')[1],150,desc+' apartment parity');
 assertEq(r.tep.find(x=>x[0]==='Реализуемая площадь жилья')[1],8800,desc+' sales parity');
 assertEq(r.tep.find(x=>x[0]==='Площадь квартир')[1],9000,desc+' apartment-area parity');
 assertEq(r.tep.find(x=>x[0]==='Реализуемая коммерция')[1],100,desc+' commerce parity');
 assertEq(r.tep.find(x=>x[0]==='Общая площадь жилой части')[1],null,desc+' residential gross unknown');
 for (const k of E.keys){const x=N.row(k,n.systems[k]),y=p.find(t=>t.key===k),row=w.networks.find(t=>t.id===k),appendix=a.sections.find(t=>t.title.startsWith('Д. Контур')&&t.title.includes('итог по сетям')),rnote=Note.build(n,k,{version:'0.79'}),noteResult=rnote.sections.find(t=>t.title.startsWith('2.'));
 assertEq(y.estimate,x.calc,desc+' '+k+' passport demand');assertEq(y.requested,x.request,desc+' '+k+' passport request');assertEq(y.limit,x.limit,desc+' '+k+' passport limit');
 assertEq(y.calcUnit,x.calcUnit,desc+' '+k+' calculation unit');assertEq(y.unit,x.requestUnit,desc+' '+k+' request unit');assertEq(y.limitUnit,x.limitUnit,desc+' '+k+' TU unit');
 A.ok(appendix.rows.some(t=>t[0]===x.title),desc+' '+k+' appendix absent');A.ok(noteResult.rows.find(t=>t[0]==='Запрашиваемая нагрузка'),desc+' '+k+' note row absent');
 if(row.demand!==null&&row.comparable)assertEq(row.demand,x.calc,desc+' '+k+' dashboard parity');
 }
 assertEq(JSON.stringify(s),before,desc+' output immutable');console.log('PASS',desc,'8 networks × 6 value/unit parity + note/report presence');}
let s=project();run(s,'no TU, actual TEP');
const p=E.empty();p.cad=cad;p.systems.power={mode:'manual',p:77,pFire:20,org:'Сетевая организация',point:'ВРУ-1',basis:'Расчет ЭОМ',tu:150,tuRef:'ТУ №1',requested34:130,basis34:'По задаче',check34:'Иванов',tuIssued66:'2025-01-01',tuUntil66:'2030-01-01',tuOrg66:'Сетевая организация',tuPoint66:'ВРУ-1',tuUnit66:E.units34.power,tuRegime66:E.tuRegimes66.power,pf:.9,u:400};s.rso32={profiles:[p],active:0};p.systems.power.stamp34=E.assess(s,p).systems.power.checkStamp;run(s,'confirmed power');s.rso32.profiles[0].systems.power.tuPoint66='ВРУ-2';run(s,'wrong TU boundary');s.rso32.profiles[0].systems.power.tuPoint66='ВРУ-1';s.houses[0].apartments=101; // verify stale record without expecting previous 150
const z=D.model(s),x=N.row('power',E.assess(s,p).systems.power),y=P.networkRows(z).find(r=>r.key==='power');assertEq(y.estimate,x.calc,'stale demand');A.equal(y.estimate,null);console.log('PASS stale EOM not exposed as valid');
const ufmt=(v,u)=>Number.isFinite(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:2})+(u?' '+u:''):'н/д';
const nfmt=(v,u)=>v==null?'Не задано / не подтверждено':String(v).replace('.',',')+(u?' '+u:'');
{
 const s=project(),p=E.empty();p.cad=cad;
 const input={power:{p:77,pFire:20,pf:.9,u:400},water:{res:50,hot:20,other:10,otherHot:0,irr:0,hotScheme:'central',dayMax:50,wh:4,ws:2,hHour:2,hSec:1},sewer:{sd:58,ss:3,loss:2,import:0},heat:{heating:100,vent:10,dhw:15,heatOther:0},rain:{rdesign:12},fire:{out:20,duration:3,int:5,aup:0},gas:{gdesign:25},tel:{telPer:1,telOther:0,telReserve:20}};
 const exp={power:77,water:40,sewer:58,heat:125,rain:12,fire:20,gas:25,tel:180};
 for(const k of E.keys){const req=exp[k]*2;p.systems[k]={mode:'manual',...input[k],org:'Учебный оператор',point:'Учебный ввод '+k,basis:'Синтетический контроль',requested34:req,basis34:'Учебные исходные',check34:'Учебная сверка',tu:req,tuRef:'Учебные ТУ '+k,tuIssued66:'2025-01-01',tuUntil66:'2030-01-01',tuOrg66:'Учебный оператор',tuPoint66:'Учебный ввод '+k,tuUnit66:E.units34[k],tuRegime66:E.tuRegimes66[k]}}
 s.rso32={profiles:[p],active:0};for(const k of E.keys)p.systems[k].stamp34=E.assess(s,p).systems[k].checkStamp;
 let z=D.model(s),summary=R.summary(s,z),app=R.appendix(s,z),net=E.assess(s,p),pr=P.networkRows(z),dashboard=W.assess(s,{intent:'confirmed'}),out=R.sheets(s,z),summarySheet=Object.values(out)[0],before=JSON.stringify(s);
 for(const k of E.keys){let x=N.row(k,net.systems[k]),y=pr.find(t=>t.key===k),row=dashboard.networks.find(t=>t.id===k),short=summary.networks.find(t=>t[0]===y.label),appendix=app.sections.find(t=>t.title.startsWith('Д. Контур')&&t.title.includes('итог по сетям')).rows.find(t=>t[0]===x.title),note=Object.fromEntries(Note.build(net,k).sections.find(t=>t.title.startsWith('2.')).rows);
 assertEq(x.calc,exp[k],k+' independent manual result');assertEq(x.request,2*exp[k],k+' independent request');assertEq(x.limit,2*exp[k],k+' independent TU');assertEq(row.demand,x.calc,k+' dashboard demand');assertEq(row.request,x.request,k+' dashboard request');assertEq(row.tu,x.limit,k+' dashboard TU');assertEq(row.tuReceipt,'received',k+' receipt');
 assertEq(short[2],ufmt(x.calc,x.calcUnit),k+' report demand');assertEq(short[3],ufmt(x.request,x.requestUnit),k+' report request');assertEq(short[4],ufmt(x.limit,x.limitUnit),k+' report TU');assertEq(appendix[1],ufmt(x.calc,x.calcUnit),k+' appendix demand');assertEq(note['Потребность — '+(x.calcLabel||'расчётный показатель')],nfmt(x.calc,x.calcUnit),k+' note demand');assertEq(note['Запрашиваемая нагрузка'],nfmt(x.request,x.requestUnit),k+' note request');assertEq(note['Лимит по ТУ'],nfmt(x.limit,x.limitUnit),k+' note TU');A.ok(summarySheet.some(t=>t[0]===short[0]&&t[2]===short[2]&&t[3]===short[3]&&t[4]===short[4]),k+' workbook row');
 console.log('PASS',k,'independent expected:',exp[k],x.calcUnit,'→ summary / dashboard / appendix / note / Excel');}
 assertEq(JSON.stringify(s),before,'all 8 systems immutable');
}
