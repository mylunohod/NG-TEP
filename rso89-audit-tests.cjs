'use strict';
// Independent synthetic regression for external audit B06/B07; no actual RSO service.
const A=require('node:assert/strict'),path=require('node:path');
const dir=process.env.NG_RSO_DIST||path.join(__dirname,'dist'), E=require(path.join(dir,'rso-engine')),N=require(path.join(dir,'net54')),S=require(path.join(dir,'schema60')),Note=require(path.join(dir,'note56'));
const now=new Date(2026,11,26,12),cad='69:40:0000000:987';
const s={opt:{region:'tver',stage:'pd',scope:'shared',contour:'lot',name:'QA 12000',popMode:'project'},houses:[{name:'Тест',method:'direct',apartments:100,area:6000,gfa:9000,footprint:900,commercial:0,sales:5500,population:240,floors:10}],shared:{land:12000},gip:{land:{cad,land:12000}},planning:{site:{cad,land:12000}},audit:{}};
const p=E.empty();p.cad=cad;
for(const [k,d,v] of [['power',{p:240,pFire:30,pf:.9,u:400},240],['tel',{telPer:1,telOther:10,telReserve:10},121]])p.systems[k]={mode:'manual',...d,org:'Тестовая сеть',point:'Узел 1',basis:'Контрольный пример',requested34:v+2,basis34:'Учебный резерв',check34:'Тест ГИП',tu:v+5,tuRef:'ТУ № 123',tuOrg66:'Тестовая сеть',tuPoint66:'Узел 1',tuIssued66:'01.01.2026',tuUntil66:'01.01.2027',tuUnit66:E.units34[k],tuRegime66:E.tuRegimes66[k]};
s.rso32={profiles:[p],active:0};
function stamp(k){p.systems[k].stamp34=E.assess(s,p,null,now).systems[k].checkStamp;}
function row(k){return N.assess(s,p,null,now).rows.find(r=>r.key===k)}
function testcase(k,patch,fn){const saved=p.systems[k];p.systems[k]={...saved,...patch};stamp(k);try{fn(row(k),E.assess(s,p,null,now));}finally{p.systems[k]=saved}}
for(const k of ['power','tel']){stamp(k);A.equal(row(k).status,'Расчёт и запрос сверены');A.equal(row(k).delta,5)}
if(process.env.NG_RSO_BASELINE==='1'){
 testcase('power',{tuRef:'ТУ № 123 отменены'},r=>console.log('BEFORE B06',r.status,r.limit,r.delta));
 testcase('tel',{requested34:122.5},r=>console.log('BEFORE B07',r.status,r.request,r.delta));
 process.exit(0);
}
const checks=[];
function ok(label,fn){fn();checks.push(label);console.log('PASS',label)}
for(const patch of [
 {tuRef:'ТУ № 123 отменены'}, {tuRef:'ТУ № 123 отозваны'}, {tuRef:'ТУ № 123 аннулированы'}, {tuRef:'ТУ № 123 недействительны'}, 
 {tuRef:'ТУ № 123 срок истёк'}, {tuRef:'ТУ № 123 статус неизвестен'}, {tuRef:'ТУ № 123 отменены',tuStatus66:'active'},
 {tuStatus66:'unknown'}, {tuStatus66:'cancelled'}, {tuStatus66:'revoked'}, {tuStatus66:'expired'}, {tuStatus66:'conflict'},
 {tuUntil66:'25.12.2026'}, {tuIssued66:'27.12.2026'}, {tuUnit66:'МВт'}, {tuOrg66:'Другая сеть'}, {tuPoint66:'Узел 2'},
 {tuRef:'ТУ № 123 для 69:40:0000000:999'}, {tuRef:'Информационное письмо № 123'}])
 ok('B06 '+JSON.stringify(patch),()=>testcase('power',patch,(r,a)=>{
   A.equal(r.limit,null);A.equal(r.delta,null);A.notEqual(r.tone,'record');A.ok(a.systems.power.tuIssue66);
   A.equal(r.status,'Лимит по ТУ не подтверждён');A.match(JSON.stringify(Note.build(a,'power')),/Лимит по ТУ не подтверждён/)
 }));
ok('B06 valid inclusive expiration day',()=>testcase('power',{tuStatus66:'active',tuUntil66:'26.12.2026'},r=>{A.equal(r.status,'Расчёт и запрос сверены');A.equal(r.delta,5)}));
for(const bad of [122.5,'122.5','2,5',-1,'-0.5',Number.MAX_SAFE_INTEGER+1])
 ok('B07 invalid requested '+bad,()=>testcase('tel',{requested34:bad},(r,a)=>{
   A.equal(r.request,null);A.equal(r.delta,null);A.notEqual(r.tone,'record');A.equal(r.status,'Уточнить запрос');
   A.ok(S.inspect(s).errors.some(x=>x.path.includes('requested34')));
   const restored=JSON.parse(JSON.stringify(s)),rp=restored.rso32.profiles[0];
   A.equal(rp.systems.tel.requested34,bad);A.equal(N.assess(restored,rp,null,now).rows.find(x=>x.key==='tel').request,null);
   const report=JSON.stringify(Note.build(a,'tel'));A.match(report,/Уточнить запрос/);A.match(report,/Не задано \/ не подтверждено/);
 }));
ok('B07 fractional TU',()=>testcase('tel',{tu:126.5},(r,a)=>{A.equal(r.limit,null);A.equal(r.delta,null);A.ok(a.systems.tel.tuIssue66)}));
ok('B07 fractional input count',()=>testcase('tel',{telPer:1.5},(r,a)=>A.equal(a.systems.tel.main.value,null)));
ok('B07 valid integer count and decimal continuous power',()=>{testcase('tel',{requested34:'123'},r=>A.equal(r.request,123));testcase('power',{requested34:242.5},r=>{A.equal(r.request,242.5);A.equal(r.delta,5);A.equal(r.tone,'record')})});
ok('B06 change after review cannot preserve confirmation',()=>{const c=p.systems.power;const old=c.tuRef;c.tuRef='ТУ № 123 отменены';A.equal(row('power').delta,null);A.notEqual(row('power').tone,'record');c.tuRef=old});
console.log('Total',checks.length,'synthetic regression cases');
