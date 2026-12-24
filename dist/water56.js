(function(root){
'use strict';
const nodeEngine=typeof module==='object'?require('./engineering-engine.js'):null;
const engine=()=>nodeEngine||root.Engineering19;
const refs={standard:'СП 30.13330.2020, пп. 5.2–5.4, 5.8–5.10, 5.13, прил. А и Б',source:'https://msai.ru/wp-content/uploads/2025/07/sp_30.13330.2020_vnutrenniy_vodoprovod_i_kanalizatsiya_zdaniy.pdf',formula:'(1) q0=Σ(NiPi q0i)/Σ(NiPi); (3) Pi=qhr,u,i Ui/(3600 Ni q0i); (4) P=Σ(NiPi)/ΣNi; (8) q0hr=Σ(NiPhri q0hri)/Σ(NiPhri); (9) Phr=3600 P q0/q0hr; (2) q=5q0α; (10) qhr=0,005q0hrαhr; (5.13) Qсут=Σ(Ui qi,сут)/1000 + полив',dailyBasis:'Норма d* по А.2 — среднесуточная; если используется иной первичный документ, расчетная база всех групп, полива и баланса должна совпадать. Максимальные сутки отдельно не определены.',scope:'Хозяйственно-питьевое водоснабжение на одном расчетном вводе; технологические, пожарные и поливочные пики исключены. Отводящие участки и циркуляция ГВС рассчитываются отдельно.'};
const num=x=>engine().n(x), finite=x=>typeof x==='number'&&Number.isFinite(x), val=x=>finite(x)?x:null;
const add=xs=>xs.length&&xs.every(finite)?val(xs.reduce((a,b)=>a+b,0)):null;
const known=(...xs)=>xs.every(finite), integer=x=>Number.isSafeInteger(x), eq=(a,b)=>Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(a),Math.abs(b));
const types={total:'t',cold:'c',hot:'h'};
const meaningful=x=>!!x&&!/^(?:[-–—?.\s]+|нет(?: данных)?|неизвестно|не установлено|не задано|не подтверждено|н[./-]?д\.?|n\/a)$/i.test(x);
const inconsistent=(t,c,h)=>known(t,c,h)&&t+1e-8*Math.max(1,t,c,h)<Math.max(c,h);
const clearPeak=y=>{for(const key of ['P','np','Ph','nph','alpha','alphaHour','second','hour'])y[key]=null;};
const blank=()=>({daily:null,hour:null,second:null,N:null,P:null,np:null,q0:null,q0hr:null,Ph:null,nph:null,alpha:null,alphaHour:null});
function alpha(N,P,method){
  if(!known(N,P)||N<=0||P<=0||P>1)return null;
  // Table Б.2 has a specific row NP < 0.015: alpha = 0.200 (not first numeric node 0.202).
  return engine().alpha31(N,P,method);
}
function channel(g,k,method,label,warnings){
 const R=blank(), U=num(g.U), N=num(g['N'+k]), day=num(g['d'+k]), s=num(g['s'+k]), h=num(g['h'+k]), hr=num(g['q'+k]);
 R.N=integer(N)?N:null; R.daily=integer(U)&&U>0&&finite(day)?val(U*day/1000):null; R.q0=s; R.q0hr=hr;
 R.inputs={U,N,day,s,h,hr};
 if(!integer(U)||U<=0){warnings.push(`${label}: U — целое положительное число потребителей.`);return R;}
 if(R.daily===null)warnings.push(`${label}: суточная норма отсутствует или некорректна.`);
 if(N===0&&day===0&&s===0&&h===0&&hr===0){Object.assign(R,{N:0,P:0,np:0,Ph:0,nph:0,alpha:0,alphaHour:0,second:0,hour:0,absent:true});return R;}
 if(!integer(N)||N<=0||!(s>0)||!(h>0)){warnings.push(`${label}: нужны целое N>0 и положительные q0, qhr,u; для отсутствующей составляющей — явные нули во всех пяти полях.`);return R;}
 if(day===0){warnings.push(`${label}: нулевой суточный расход при положительном часовом — конфликт.`);R.daily=null;return R;}
 R.P=val(h*U/(3600*s*N));
 if(!finite(R.P)||R.P>1||R.P<=0){warnings.push(`${label}: вероятность P вне (0;1].`);R.P=null;return R;}
 R.np=val(N*R.P); R.alpha=alpha(N,R.P,method);
 if(R.alpha===null)warnings.push(`${label}: α вне области таблицы Б.1/Б.2.`);
 R.second=finite(R.alpha)?val(5*s*R.alpha):null;
 if(!(hr>0)){warnings.push(`${label}: требуется положительный q0hr.`);return R;}
 R.Ph=val(3600*R.P*s/hr);
 if(!finite(R.Ph)||R.Ph>1||R.Ph<=0){warnings.push(`${label}: вероятность Phr вне (0;1].`);R.Ph=null;return R;}
 R.nph=val(N*R.Ph);R.alphaHour=alpha(N,R.Ph,method);
 if(R.alphaHour===null)warnings.push(`${label}: αhr вне области таблицы Б.1/Б.2.`);
 R.hour=finite(R.alphaHour)?val(.005*hr*R.alphaHour):null;
 return R;
}
function combine(rows,method,label,warnings){
 const R=blank(); if(!rows.length)return R;
 R.daily=add(rows.map(x=>x.daily));R.N=add(rows.map(x=>x.N));
 if(!integer(R.N))R.N=null;
 if(rows.every(x=>x.absent)){Object.assign(R,{N:0,P:0,np:0,q0:0,q0hr:0,Ph:0,nph:0,alpha:0,alphaHour:0,second:0,hour:0,absent:true});return R;}
 if(!(R.N>0))return R;
 R.np=add(rows.map(x=>x.np));
 if(!(R.np>0))return R;
 R.P=R.np/R.N;
 const eqSecond=add(rows.map(x=>known(x.np,x.q0)?x.np*x.q0:null));
 if(!finite(eqSecond)||R.P>1)return R;
 R.q0=eqSecond/R.np; R.alpha=alpha(R.N,R.P,method); R.second=finite(R.alpha)?val(5*R.q0*R.alpha):null;
 if(R.alpha===null)warnings.push(`${label}: общая α вне области таблицы Б.1/Б.2.`);
 R.nph=add(rows.map(x=>x.nph));
 if(!(R.nph>0))return R;
 const eqHour=add(rows.map(x=>known(x.nph,x.q0hr)?x.nph*x.q0hr:null));
 if(!finite(eqHour))return R;
 R.q0hr=eqHour/R.nph; R.Ph=3600*R.P*R.q0/R.q0hr;
 if(R.Ph>1+1e-12||!finite(R.Ph)){R.Ph=null;return R;}
 R.Ph=Math.min(R.Ph,1);R.alphaHour=alpha(R.N,R.Ph,method);R.hour=finite(R.alphaHour)?val(.005*R.q0hr*R.alphaHour):null;
 if(R.alphaHour===null)warnings.push(`${label}: общая αhr вне области таблицы Б.1/Б.2.`);
 return R;
}
function calculate(x={}){
 const warnings=[], rows=Array.isArray(x.groups)?x.groups:[], method=x.method==='linear'?'linear':'upper';
 const groupRows=rows.map((entry,i)=>{
 const g=entry&&typeof entry==='object'?entry:{}, name=typeof g.name==='string'&&g.name.trim()?g.name.trim():`Группа ${i+1}`, source=typeof g.source==='string'?g.source.trim():'';
 if(!meaningful(source))warnings.push(`${name}: нет ссылки на норму/первичный документ.`);
 const result={name,source,U:num(g.U)};
 Object.entries(types).forEach(([type,k])=>{result[type]=channel(g,k,method,`${name} (${type})`,warnings)});
 const {total:t,cold:c,hot:h}=result;
 if(known(t.daily,c.daily,h.daily)&&!eq(t.daily,c.daily+h.daily)){
 warnings.push(`${name}: суточный баланс общий = ХВС + ГВС не сходится.`);[t,c,h].forEach(y=>{y.daily=null});
 }
 // Same consumer group and inlet: total peak cannot be smaller than either component.
 // Do not impose equality of independent peak rates for a nonstandard source.
 if(inconsistent(t.inputs.h,c.inputs.h,h.inputs.h)||inconsistent(t.second,c.second,h.second)||inconsistent(t.hour,c.hour,h.hour)){
 warnings.push(`${name}: общий расход в час наибольшего водопотребления или расчётный максимум меньше отдельной ХВС/ГВС. Проверьте согласованность исходных норм и режимов.`);[t,c,h].forEach(clearPeak);
 }
 // N counts are per channel. If cold/hot appliance subsets are impossible, no peaks on this group.
 if(known(t.N,c.N,h.N)&&(t.N<Math.max(c.N,h.N)||t.N>c.N+h.N)){
 warnings.push(`${name}: несовместимые количества приборов (Nобщ ≥ max(Nх,Nг), Nобщ ≤ Nх+Nг).`);
 [t,c,h].forEach(y=>{for(const key of ['P','np','Ph','nph','alpha','alphaHour','second','hour'])y[key]=null;});
 }
 return result;
 });
 if(!groupRows.length)warnings.push('Нет групп водопотребителей.');
 const totals={};Object.keys(types).forEach(type=>{totals[type]=combine(groupRows.map(x=>x[type]),method,`Общий ввод (${type})`,warnings)});
 if(inconsistent(totals.total.second,totals.cold.second,totals.hot.second)||inconsistent(totals.total.hour,totals.cold.hour,totals.hot.hour)){
 warnings.push('Общий ввод: общий максимум меньше отдельной ХВС/ГВС. Проверьте совместимость состава и режимов расчётных групп.');Object.values(totals).forEach(clearPeak);
 }
 const irrigation=num(x.irrigation),loss=num(x.loss),external=num(x.external),d=totals.total.daily;
 if(irrigation===null)warnings.push('Не подтвержден суточный полив.');
 if(loss===null||external===null)warnings.push('Не подтверждены дополнительные безвозвратные расходы или внешние поступления стоков.');
 let sewer=null;
 if(known(d,loss,external)){
 if(loss>d)warnings.push('Безвозвратный расход превышает хозяйственный расход.');else sewer=val(d-loss+external);
 }
 const waterWithIrrigation=known(d,irrigation)?val(d+irrigation):null;
 const complete=groupRows.length>0&&Object.values(totals).every(y=>known(y.daily,y.hour,y.second))&&known(waterWithIrrigation,sewer);
 if(!x.confirmed)warnings.push('Состав групп и входные данные не подтверждены: предварительный расчет.');
 const confirmed=x.confirmed===true&&complete&&warnings.length===0;
 return {version:'0.56',refs,method,groupRows,totals,sewer,irrigation,loss,external,waterWithIrrigation,complete,confirmed,warnings};
}
const api={calculate,refs};if(typeof module==='object')module.exports=api;else root.Water56=api;
})(typeof window==='undefined'?globalThis:window);
