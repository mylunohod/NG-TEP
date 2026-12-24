/* Предварительная чувствительность и график потоков 0.77.
   Никакой записи в рабочий проект: временные параметры принадлежат только этой сессии.
   Статические ТЭП и ставки читаются из Economy75, её формулы не дублируются. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Econ77=api})(globalThis,function(root){
'use strict';
const E=()=>typeof module==='object'?require('./economy75'):root.Economy75;
const clone=x=>JSON.parse(JSON.stringify(x));
const H=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const F=x=>Number.isFinite(x)?x.toLocaleString('ru-RU',{maximumFractionDigits:2}):'Нет данных';
const money=x=>Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER/100;
const safe=x=>money(x)?x:null;
const sub=(x,y)=>money(x)&&money(y)?safe(x-y):null;
const sum=(...xs)=>xs.every(money)?safe(xs.reduce((a,b)=>a+b,0)):null;
const cmp=(x,y)=>x!=null&&y!=null&&money(x-y)&&Math.abs(x-y)<=1+1e-8;
const number=x=>{
 if(x===null||x===undefined||typeof x==='string'&&!x.trim())return null;
 if(typeof x==='string'){x=x.trim().replace(',','.');if(!/^[+-]?\d+(?:\.\d+)?$/.test(x))throw Error('Нужно число без разделителей тысяч.');x=Number(x);}
 if(typeof x!=='number'||!Number.isFinite(x))throw Error('Нужно конечное число.');
 return x;
};
const finiteField=(x,l,min=0,max=Number.MAX_SAFE_INTEGER/100)=>{const a=number(x);if(a==null)return null;if(a<min||a>max)throw Error(l+' — допустимо от '+F(min)+' до '+F(max)+'.');return a;};
const cents=x=>{const a=finiteField(x,'Сумма');if(a==null)return null;if(!Number.isSafeInteger(Math.round(a*100))||Math.abs(a*100-Math.round(a*100))>Math.max(1e-6,Math.abs(a*100)*Number.EPSILON*2))throw Error('Суммы вводятся в рублях с точностью до копеек.');return a;};
const clean=x=>typeof x==='string'?x.trim():'';
const changes=[['sales','Цена продажи жилья, коммерции и мест','%'],['cost','Строительство, прямые затраты и проектирование','%'],['land','Цена покупки земли','%']];
const groups={sales:['priceHousing','priceCommercial','priceParking'],cost:['buildRate','extraDirect','soft','realizableRate','commercialBuild','designExpense','landscapeExpense','onsiteExpense','offsiteNetworks','rsoFee'],land:['landCost']};
const statRows=[['Выручка','rev','₽'],['Затраты','cost','₽'],['Разница выручка − затраты','profit','₽'],['Маржа к выручке','margin','%'],['Рентабельность затрат','roi','%'],['Предельная цена земли при целевой марже','maxLand','₽']];
const flowFields=[['revenue','Поступления от реализации'],['other','Расходы проекта без земли и финансирования'],['land','Покупка земли'],['finance','Расходы финансирования (не principal)'],['draw','Получение заёмного principal'],['repay','Возврат заёмного principal']];
const fieldsFor=m=>m==='equity'?flowFields:flowFields.slice(0,3);
function perturb(q,c={},shifts={}){
 const values=Object.fromEntries(changes.map(([k,l])=>[k,finiteField(shifts[k],l,-100,1000)]));
 if(!q||q.reason)return {blocked:true,issues:[q?.reason||'Нет ТЭП этого варианта'],values};
 const out={...c};let missing=[];
 for(const [k,v] of Object.entries(values)){
  if(v==null||v===0)continue;
  for(const key of groups[k]){
   if(c[key]==null)continue; // Неизвестная ставка остаётся неизвестной, даже при -100%.
   if(!Number.isFinite(c[key])||c[key]<0)throw Error('Некорректная ставка: '+key);
   const p=safe(c[key]*(1+v/100));if(p==null)throw Error('Изменение «'+k+'» выходит за расчётный диапазон.');
   out[key]=p;
  }
 }
 const base=E().calc(q,c),result=E().calc(q,out);if(base.blocked||result.blocked)return {blocked:true,issues:[...(base.issues||[]),...(result.issues||[])],base,result,values};
 missing=result.missing||[];
 return {base,result,values,changed:Object.keys(values).some(k=>values[k]!==null),inputs:out,delta:Object.fromEntries(statRows.map(([,k])=>[k,sub(result[k],base[k])])),missing,issues:result.issues||[],blocked:false};
}
function sensitivity(m,shifts={}){
 // Один общий набор сдвигов применяется к каждому из трёх независимых статических сценариев.
 const active=changes.some(([k])=>number(shifts[k])!==null);
 return {active,rows:m.q.map((q,i)=>{
  if(!active)return {name:q.name,base:m.results[i],result:null,axis:{},blocked:!!m.results[i].blocked};
  const all=perturb(q,m.d.cases[i],shifts),axis={};
  if(!all.blocked)for(const [k] of changes){if(all.values[k]!=null){const single=perturb(q,m.d.cases[i],{[k]:all.values[k]});axis[k]=single.blocked?null:single.delta.profit;}}
  return {...all,name:q.name,axis};
 })};
}
function expectations(q,c={},base=E().calc(q,c),mode='project'){
 // Операционные/инвестиционные статьи берутся только из явных статических расходов.
 // Земля и finance выделены, чтобы график не суммировал их второй раз.
 if(base.blocked)return {blocked:true,issues:base.issues||['База заблокирована']};
 if(base.mode==='realizable'&&mode==='project'&&c.coverage?.financing!==false)return {blocked:true,issues:['Для NPV проекта до финансирования подтвердите, что финансирование не включено в итоговую ставку; иначе исключить его невозможно.']};
 const other=base.mode==='realizable'?base.flowOther:sum(base.build,base.extra,base.soft,base.reserve,c.fees,c.tax);
 const expected={revenue:money(base.rev)?base.rev:null,other,land:money(c.landCost)?c.landCost:null};
 if(mode==='equity')expected.finance=base.mode==='realizable'?base.financeEffective:money(c.finance)?c.finance:null;
 return {expected,blocked:false};
}
function emptyRow(period){return {period,revenue:'',other:'',land:'',finance:'',draw:'',repay:''};}
function blankSchedule(){return {mode:'project',unit:'month',rate:'',basis:'',source:'',rateSource:'',rows:[emptyRow(0),emptyRow(1)]};}
function blankDraft(){return {shifts:{sales:'',cost:'',land:''},schedules:Array.from({length:3},()=>blankSchedule())};}
function auditSchedule(q,c,d,base=E().calc(q,c)){
 const errors=[],warnings=[],audit=[],ret={errors,warnings,audit,npv:null,rows:[],totals:null,expected:null,mode:d?.mode,unit:d?.unit,rate:null,source:clean(d?.source),basis:clean(d?.basis),rateSource:clean(d?.rateSource)};
 if(!d||!['project','equity'].includes(d.mode)||!['month','year'].includes(d.unit))return {...ret,errors:['Укажите тип потока и шаг графика.']};
 const expected=expectations(q,c,base,d.mode);
 if(expected.blocked)return {...ret,errors:expected.issues};
 ret.expected=expected.expected;
 if(!ret.basis||ret.basis.length>1500)errors.push('Укажите единую ценовую базу: период цен, рубли, НДС и вид ставки (номинальная/реальная).');
 if(!ret.source||ret.source.length>1500)errors.push('Укажите основание графика потоков (документ, дата, допущения).');
 if(!ret.rateSource||ret.rateSource.length>1500)errors.push('Укажите источник/основание годовой эффективной ставки.');
 if(base.mode==='realizable'&&!clean(c.realizableSource))errors.push('Не указан источник итоговой ставки на реализуемую площадь.');
 if(!clean(c.source))errors.push('В статических ставках отсутствует источник. Укажите основания цен и затрат.');
 try{ret.rate=finiteField(d.rate,'Годовая эффективная ставка, %',0,1000);if(ret.rate==null)errors.push('Укажите годовую эффективную ставку, 0 допустим только явно.');}catch(x){errors.push(x.message);}
 const rows=d.rows,limit=d.unit==='month'?120:30;
 if(!Array.isArray(rows)||rows.length<2||rows.length>limit+1||!rows.every((r,i)=>r&&Number.isInteger(r.period)&&r.period===i)){errors.push('График должен содержать подряд периоды 0…N (не менее одного периода после 0), без пропусков и дублей.');return ret;}
 const keys=fieldsFor(d.mode).map(([k])=>k);
 const vals=rows.map((r,i)=>{
  const o={period:i};for(const k of keys)try{o[k]=cents(r[k]);if(o[k]===null)errors.push('Период '+i+': не указано «'+flowFields.find(x=>x[0]===k)[1]+'».');}catch(x){errors.push('Период '+i+': '+x.message);o[k]=null;}return o;
 });
 const totals=Object.fromEntries(keys.map(k=>[k,sum(...vals.map(r=>r[k]))]));ret.totals=totals;
 for(const [k,target] of Object.entries(ret.expected)){
  const actual=totals[k],ok=cmp(actual,target);audit.push({key:k,label:flowFields.find(x=>x[0]===k)[1],target,actual,difference:sub(actual,target),ok});
  if(target==null)errors.push('Не определена статическая сумма «'+flowFields.find(x=>x[0]===k)[1]+'». Заполните базовые исходные.');
  else if(actual==null)errors.push('Не полны или слишком велики суммы графика «'+flowFields.find(x=>x[0]===k)[1]+'».');
  else if(!ok)errors.push('График не сходится со статическим сценарием: '+flowFields.find(x=>x[0]===k)[1]+' (расхождение '+F(actual-target)+' ₽).');
 }
 if(d.mode==='project')warnings.push('NPV проекта до финансирования: расходы финансирования и заёмный principal не включены, поскольку сравнивается деятельность проекта, а не поток собственника.');
 else{
  // Repayments are principal only; a period cannot repay more than cumulative draw.
  let debt=0;for(const row of vals){if(debt==null||row.draw==null||row.repay==null){debt=null;break;}debt=sum(debt,row.draw,-row.repay);if(debt==null){errors.push('Размер долга вне диапазона.');break;}if(debt<-.005)errors.push('Период '+row.period+': возврат principal превышает накопленное получение займа.');}
  if(debt!=null&&Math.abs(debt)>.005)errors.push('В конце графика не погашен заёмный principal: '+F(debt)+' ₽. Необходим полный график, не скрытая конечная задолженность.');
  warnings.push('NPV потока собственника: финансовые расходы учтены ровно один раз отдельно от земли и прочих расходов, получение и погашение principal — только движения денег, а не выручка или себестоимость.');
 }
 if(errors.length){ret.errors=[...new Set(errors)];return ret;}
 let npv=0,cumulative=0,debt=0;
 for(const r of vals){
  const cash=d.mode==='equity'?sum(r.revenue,-r.other,-r.land,-r.finance,r.draw,-r.repay):sum(r.revenue,-r.other,-r.land);
  const years=d.unit==='month'?r.period/12:r.period, factor=(1+ret.rate/100)**(-years);
  const discounted=cash==null?null:safe(cash*factor);
  cumulative=cumulative==null||cash==null?null:sum(cumulative,cash);npv=npv==null||discounted==null?null:sum(npv,discounted);
  if(d.mode==='equity')debt=sum(debt,r.draw,-r.repay);
  if(cash==null||!Number.isFinite(factor)||discounted==null||npv==null||cumulative==null){errors.push('Сумма потоков или дисконтирование вне безопасного диапазона.');break;}
  ret.rows.push({...r,years,factor,cash,discounted,cumulative,debt:d.mode==='equity'?debt:null});
 }
 if(errors.length){ret.rows=[];return ret;}ret.npv=npv;ret.undiscounted=cumulative;
 warnings.push('Период 0 — момент оценки; прочие потоки относятся к концу соответствующего месяца/года. Ставка годовая эффективная. Терминальная стоимость, ставка кредита, налоговые и банковские графики не вычисляются.');
 return ret;
}
function makeBasis(m){
 return JSON.stringify([m.b,m.d.cases]);
}
function model(s,d=blankDraft()){
 const m=E().model(clone(s)),stamp=makeBasis(m);
 const sens=sensitivity(m,d.shifts||{});
 const schedules=m.q.map((q,i)=>auditSchedule(q,m.d.cases[i],d.schedules?.[i],m.results[i]));
 return {m,sens,schedules,stamp,stale:m.stale};
}
const sessions=new WeakMap();
function session(s){
 if(!s||typeof s!=='object')throw Error('Текущий проект недоступен.');
 let d=sessions.get(s);if(!d){const m=E().model(clone(s));d={...blankDraft(),index:1,stamp:makeBasis(m),open:false,scheduleOpen:false};sessions.set(s,d);}return d;
}
function current(s,d=session(s)){
 const base=E().model(clone(s)),stamp=makeBasis(base),stale=stamp!==d.stamp;
 const sens=sensitivity(base,stale?{}:d.shifts||{});
 const schedules=base.q.map((q,i)=>auditSchedule(q,base.d.cases[i],d.schedules?.[i],base.results[i]));
 // Retain quarantined input in memory for explicit recovery only. Do not silently
 // calculate anything using a previously reviewed draft after the base changes.
 if(stale)for(const a of schedules){a.npv=null;a.undiscounted=null;a.rows=[];a.errors=['База ТЭП/ставок изменилась. Перепривяжите временный график к текущим исходным и сверяйте суммы заново.',...a.errors];}
 return {m:base,sens,schedules,stamp,stale:base.stale,d,staleSchedule:stale};
}
const disclaimer='Условная расчетная оценка. Все суммы в рублях в единой ценовой базе и базе НДС. Не банковская модель, не оценка риска и не решение о приобретении участка. График и чувствительность временные; не входят автоматически в проект, загрузку JSON или прежний паспорт.';
const flags=m=>m.stale?'Исходные ставки/ТЭП требуют повторной сверки. Все результаты условны.':'Статические ставки привязаны к ТЭП вручную. Результаты остаются условными.';
function sheets(s,d=session(s)){
 const z=current(s,d);
 const summary=[['Экономика 0.77 · чувствительность и график'],['Ограничение',disclaimer],['Проект',s.opt?.name||''],['Состояние базовых ставок',flags(z)],['Привязка временных допущений',z.staleSchedule?'Устарела; новые результаты не рассчитываются':'Текущая сессия; исходные сверяются вручную'],['Ценовые сдвиги (явные, пусто = без варьирования)'],...changes.map(([k,l])=>[l,number(d.shifts[k]),'%']),['Показатель','Ед.',...z.m.q.map(q=>q.name)]];
 for(const [l,k,u] of statRows)summary.push([l+' · база',u,...z.sens.rows.map(x=>x.base?.[k]??null)],[l+' · чувствительность',u,...z.sens.rows.map(x=>x.result?.[k]??null)],[l+' · Δ',u,...z.sens.rows.map(x=>x.delta?.[k]??null)]);
 summary.push(['NPV','₽',...z.schedules.map(x=>x.npv)],['Метод NPV','',...z.schedules.map(x=>x.mode==='equity'?'Поток собственника':'Проект до финансирования')],['Шаг графика','',...z.schedules.map(x=>x.unit==='year'?'Год':'Месяц')],['Ставка годовая эффективная','%',...z.schedules.map(x=>x.rate)],['Источник ставок','',...z.m.d.cases.map(x=>x.source||'')],['Проблемы и недостающие данные','',...z.schedules.map(x=>x.errors.join('; '))]);
 const out={'Экономика 0.77':summary};
 z.m.q.forEach((q,i)=>{
  const ar=z.schedules[i],sch=d.schedules[i],p=z.sens.rows[i];
  const rows=[['Вариант',q.name],['Источник ТЭП',q.source||q.reason||''],['Источник статических ставок',z.m.d.cases[i].source||''],['Ценовая база',ar.basis],['Основание графика',ar.source],['Основание ставки',ar.rateSource],['Годовая эффективная ставка (%)',ar.rate],['Шаг периода',ar.unit==='month'?'Месяц':'Год'],['Тип потока',ar.mode==='equity'?'Собственник':'Проект до финансирования'],['Ограничения',ar.warnings.join('; ')],['Блокирующие замечания',ar.errors.join('; ')],['NPV, ₽',ar.npv],['Сумма потока без дисконтирования, ₽',ar.undiscounted??null],[],['Статья контроля','Статика, ₽','График, ₽','Δ, ₽','Сходимость (±1 ₽)'],...ar.audit.map(r=>[r.label,r.target,r.actual,r.difference,r.ok?'Сходится':'Не сверено']),[],['Период',...fieldsFor(sch.mode).map(x=>x[1]+' · ₽'),'Чистый поток, ₽','Коэфф. дисконтирования','Дисконтированный поток, ₽','Накопленный поток, ₽','Непогашенный principal, ₽']];
  const resultRows=new Map(ar.rows.map(r=>[r.period,r]));
  for(const r of sch.rows){const x=resultRows.get(r.period);rows.push([r.period,...fieldsFor(sch.mode).map(([k])=>{try{return cents(r[k]);}catch{return r[k]}}),x?.cash??null,x?.factor??null,x?.discounted??null,x?.cumulative??null,x?.debt??null]);}
  rows.push([],['Чувствительность — влияние отдельно на разницу выручка−затраты','₽'],...changes.map(([k,l])=>[l,p.axis?.[k]??null]));
  out['График '+(i+1)]=rows;
 });
 return out;
}
function printable(s,d=session(s)){
 const z=current(s,d);
 const table=(headers,rows)=>'<table><thead><tr>'+headers.map(h=>'<th scope="col">'+H(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>i===0?'<th scope="row">'+H(typeof v==='number'?F(v):v??'—')+'</th>':'<td>'+H(typeof v==='number'?F(v):v??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const p=x=>'<p>'+H(x)+'</p>';
 const budget=E().sheets(s)['Бюджет реализуемой площади'];
 const budgetHTML=budget?'<section><h2>Бюджет реализуемой площади</h2>'+p(budget[0][0])+p('Жильё × итоговая ставка на реализуемую площадь; дополнительные статьи только при исключении из ставки. Неизвестный состав и неизвестная сумма блокируют полный итог.')+table(budget[1],budget.slice(2))+'</section>':'';
 const head='<h1>Предварительная чувствительность и график денежных потоков · ТЭП 0.77</h1>'+p(disclaimer)+p('Проект: '+(s.opt?.name||'нет названия'))+p(flags(z))+(z.staleSchedule?p('Временные допущения устарели, расчёт заблокирован.'):'')+
 table(['Допущение','Изменение, %'],changes.map(([k,l])=>[l,number(d.shifts[k])]))+table(['Показатель','Ед.',...z.m.q.map(q=>q.name)],statRows.flatMap(([l,k,u])=>[[l+' · база',u,...z.sens.rows.map(x=>x.base?.[k]??null)],[l+' · чувствительность',u,...z.sens.rows.map(x=>x.result?.[k]??null)],[l+' · Δ',u,...z.sens.rows.map(x=>x.delta?.[k]??null)]]))+budgetHTML+schedulesHTML(z);
 return '<article class="paperBlock">'+head+z.schedules.map((ar,i)=>{
  const sch=d.schedules[i];
  const inputs=table(['Период',...fieldsFor(sch.mode).map(([,l])=>l+' · ₽')],sch.rows.map(r=>[r.period,...fieldsFor(sch.mode).map(([k])=>{try{return cents(r[k]);}catch{return r[k]}})]));
  const discounted=ar.rows.length?table(['Период','Чистый поток, ₽','Коэфф. дисконтирования','Дисконтированный поток, ₽','Накопленный поток, ₽',...(ar.mode==='equity'?['Долг, ₽']:[])],ar.rows.map(r=>[r.period,r.cash,r.factor.toFixed(6),r.discounted,r.cumulative,...(ar.mode==='equity'?[r.debt]:[])])):'';
  const review=table(['Статья','Статика, ₽','График, ₽','Δ, ₽','Контроль'],ar.audit.map(r=>[r.label,r.target,r.actual,r.difference,r.ok?'Сходится':'Не сверено']));
  return '<section><h2>График '+(i+1)+' · '+H(z.m.q[i].name)+'</h2>'+p('Источник ставок: '+(z.m.d.cases[i].source||'не указан'))+p('Источник ТЭП: '+(z.m.q[i].source||z.m.q[i].reason||'не указан'))+p('Ценовая база: '+(ar.basis||'не указана'))+p('Основание графика: '+(ar.source||'не указано'))+p('Основание годовой ставки: '+(ar.rateSource||'не указано'))+p('NPV: '+(ar.npv==null?'не рассчитана':F(ar.npv)+' ₽')+' · '+(ar.mode==='equity'?'поток собственника':'до финансирования')+' · шаг '+(ar.unit==='year'?'год':'месяц')+' · ставка '+(ar.rate==null?'не задана':F(ar.rate)+'%'))+ar.errors.map(p).join('')+ar.warnings.map(p).join('')+review+inputs+discounted+'</section>';
 }).join('')+'</article>';
}
const renderValue=(v,u='')=>H(F(v)+(Number.isFinite(v)&&u?' '+u:''));
const renderSigned=(v,u='')=>v==null?'Нет данных':H((v>0?'+':'')+F(v)+(u?' '+u:''));
function sensHTML(z){
 if(z.staleSchedule)return '<p class="e77warn">Статические ставки / ТЭП изменились. Старые временные сдвиги не применяются; перепривяжите допущения к текущей базе ниже.</p>';
 if(!z.sens.active)return '<p class="e77note">Введите хотя бы один сдвиг в процентах. Пустое поле = эта статья не варьируется. Исходная неизвестная цена не заменяется нулём.</p>';
 return '<div class="e77scroll"><table><thead><tr><th>Вариант / изменение</th><th>Выручка, ₽</th><th>Затраты, ₽</th><th>Разница, ₽</th><th>Маржа, %</th><th>Предельная цена земли, ₽</th></tr></thead><tbody>'+z.sens.rows.map(r=>{
  if(r.blocked)return '<tr><th>'+H(r.name)+'</th><td colspan="5">'+H((r.issues||[]).join('; ')||'Нет расчётного варианта')+'</td></tr>';
  const fields=['rev','cost','profit','margin','maxLand'];
  return '<tr class="e77group"><th colspan="6">'+H(r.name)+'</th></tr><tr><th>База</th>'+fields.map(k=>'<td>'+renderValue(r.base[k])+'</td>').join('')+'</tr><tr><th>Совместный сдвиг</th>'+fields.map(k=>'<td>'+renderValue(r.result[k])+'</td>').join('')+'</tr><tr><th>Δ к базе</th>'+fields.map(k=>'<td>'+renderSigned(r.delta[k])+'</td>').join('')+'</tr><tr><th>Влияние на разницу отдельно</th><td colspan="5">'+changes.map(([k,l])=>H(l)+': '+renderSigned(r.axis[k],'₽')).join(' · ')+'</td></tr>';
 }).join('')+'</tbody></table></div><p class="e77note">Изменяются цены продажи, ставка строительства/доп. прямые/проектирование (резерв пересчитывается той же формулой), либо земля. Налоги, сборы и финансирование не переоцениваются автоматически. Изменение цены земли не меняет предельную цену земли; процентные ставки и объёмы неизменны. Все результаты относятся к тому же варианту ТЭП.</p>';
}
function auditHTML(ar){
 const audit=ar.audit.length?'<div class="e77scroll"><table><thead><tr><th>Статья</th><th>Статическая сумма, ₽</th><th>По графику, ₽</th><th>Δ, ₽</th><th>Контроль</th></tr></thead><tbody>'+ar.audit.map(r=>'<tr><th>'+H(r.label)+'</th><td>'+renderValue(r.target)+'</td><td>'+renderValue(r.actual)+'</td><td>'+renderSigned(r.difference)+'</td><td>'+H(r.ok?'Сходится':'Не сверено')+'</td></tr>').join('')+'</tbody></table></div>':'';
 const results=ar.npv==null?'<div class="e77warn"><strong>NPV не рассчитана</strong><ul>'+ar.errors.slice(0,12).map(x=>'<li>'+H(x)+'</li>').join('')+(ar.errors.length>12?'<li>Ещё замечаний: '+(ar.errors.length-12)+'</li>':'')+'</ul></div>':'<div class="e77kpis"><div><small>NPV · '+H(ar.mode==='equity'?'поток собственника':'до финансирования')+'</small><strong>'+renderValue(ar.npv,'₽')+'</strong></div><div><small>Поток без дисконтирования</small><strong>'+renderValue(ar.undiscounted,'₽')+'</strong></div></div><details><summary>Чистый, дисконтированный и накопленный поток по каждому периоду</summary><div class="e77scroll"><table><thead><tr><th>Период</th><th>Чистый поток, ₽</th><th>Диск. коэффициент</th><th>Диск. поток, ₽</th><th>Накопленный поток, ₽</th>'+(ar.mode==='equity'?'<th>Остаток principal, ₽</th>':'')+'</tr></thead><tbody>'+ar.rows.map(r=>'<tr><th>'+H(String(r.period))+'</th><td>'+renderValue(r.cash)+'</td><td>'+H(r.factor.toLocaleString('ru-RU',{maximumFractionDigits:6}))+'</td><td>'+renderValue(r.discounted)+'</td><td>'+renderValue(r.cumulative)+'</td>'+(ar.mode==='equity'?'<td>'+renderValue(r.debt)+'</td>':'')+'</tr>').join('')+'</tbody></table></div></details>';
 return results+audit+ar.warnings.map(x=>'<p class="e77note">'+H(x)+'</p>').join('');
}
function schedulesHTML(z){
 return '<div class="e77scroll"><table><thead><tr><th>Вариант</th><th>NPV, ₽</th><th>Тип потока</th><th>Ставка годовых</th><th>Шаг</th></tr></thead><tbody>'+z.schedules.map((a,i)=>'<tr><th>'+H(z.m.q[i].name)+'</th><td>'+renderValue(a.npv)+'</td><td>'+H(a.mode==='equity'?'Собственник':'До финансирования')+'</td><td>'+renderValue(a.rate,'%')+'</td><td>'+H(a.unit==='year'?'Год':'Месяц')+'</td></tr>').join('')+'</tbody></table></div><p class="e77note">Сравнивайте NPV только при одинаковой перспективе (проект / собственник), сопоставимой базе цен, горизонте, дате оценки, условиях и ставке. Различные графики не являются взаимозаменяемыми.</p>';
}
function compact(s){
 if(!s||!sessions.has(s))return '';
 let z;try{z=current(s);}catch{return '';}
 const usableNPV=z.schedules.some(a=>Number.isFinite(a.npv));
 const usableShift=z.sens.active&&z.sens.rows.some(r=>Number.isFinite(r.delta?.profit));
 if(!usableShift&&!usableNPV)return '';
 return '<section class="e77compact"><h2>Чувствительность и график потоков</h2><p class="e77note">Временный анализ по текущим ставкам · '+H(flags(z))+'</p>'+(usableShift?'<p>Изменение разницы выручка − затраты (к введённым ставкам): '+z.sens.rows.map(r=>H(r.name)+' '+renderSigned(r.delta?.profit,'₽')).join(' · ')+'</p>':'')+(usableNPV?schedulesHTML(z):'')+'<button type="button" data-act="pro-go-economic">Открыть подробную экономику · ГИП</button></section>';
}
function mount(host,{read,mode=true,paper,download}={}){
 if(!host||typeof read!=='function'||typeof document==='undefined')return;
 if(!mode){try{host.innerHTML=compact(read())}catch{host.textContent='Экономика временно недоступна.'}return;}
 let s=read(),d=session(s),z;host.classList.add('e77');
 try{z=current(s,d);}catch(e){host.textContent='Экономика временно недоступна: '+e.message;return;}
 host.innerHTML='<header class="e77head"><div><h2>Чувствительность и график денег · 0.77</h2><p>'+H(disclaimer)+'</p></div></header><div class="e77flags" id="econ77Flags">'+H(flags(z))+'</div><details id="econ77Sensitivity" '+(d.open?'open':'')+'><summary>Что если? · изменение цен, затрат и земли</summary><div class="e77grid">'+changes.map(([k,l])=>'<label>'+H(l)+' · %<input type="number" step="any" min="-100" max="1000" data-e77shift="'+k+'" value="'+H(d.shifts[k])+'" placeholder="Не варьировать"></label>').join('')+'</div><p>Например, собственное значение −10 или +15 означает процентное изменение соответствующей статьи, а не изменение нормы или площади.</p><div id="econ77SensResult">'+sensHTML(z)+'</div><button type="button" id="econ77SensReset">Сбросить временные сдвиги</button></details><details id="econ77Schedule" '+(d.scheduleOpen?'open':'')+'><summary>Временной график и NPV · по явным денежным потокам</summary><p>Сначала заполните статические исходные 0.75. Затем разнесите поступления и расходы по периодам (в рублях, включая период 0). Остальные расходы не включают землю, проценты по финансированию и principal займа; эти статьи ведутся отдельно. 0 — явное отсутствие операции; пусто — неизвестно. Для NPV нужны источник, единая ценовая база, источник годовой ставки и сверка итогов с базой в пределах 1 ₽.</p><div id="econ77AllSchedules">'+schedulesHTML(z)+'</div><div class="e77grid"><label>Настроить вариант<select id="econ77Case">'+z.m.q.map((q,i)=>'<option value="'+i+'" '+(i===d.index?'selected':'')+'>'+H(q.name)+'</option>').join('')+'</select></label><div id="econ77RelinkHost"></div></div><div id="econ77ScheduleForm"></div></details><div class="e77actions"><button type="button" id="econ77Excel">Скачать отдельный Excel расчёта</button><button type="button" id="econ77Pdf">Сформировать PDF расчёта</button></div><p class="e77note" id="econ77Status" role="status"></p>';
 function guard(){if(read()!==s){host.querySelector('#econ77Status').textContent='Текущий проект изменился. Откройте раздел заново.';return false;}return true;}
 function sync(){if(!guard())return false;try{z=current(s,d);host.querySelector('#econ77Flags').textContent=flags(z);host.querySelector('#econ77SensResult').innerHTML=sensHTML(z);host.querySelector('#econ77AllSchedules').innerHTML=schedulesHTML(z);const o=host.querySelector('#econ77AuditResult');if(o)o.innerHTML=auditHTML(z.schedules[d.index]);const rel=host.querySelector('#econ77RelinkHost');if(z.staleSchedule){rel.innerHTML='<button type="button" class="e77warn" id="econ77Relink">Перепривязать временные допущения к новой базе</button>';rel.firstElementChild.onclick=()=>{if(!guard())return;d.stamp=makeBasis(E().model(clone(s)));sync()};}else rel.replaceChildren();host.querySelector('#econ77Status').textContent='Временные значения не записаны в проект.';return true;}catch(e){host.querySelector('#econ77Status').textContent=e.message;host.querySelector('#econ77SensResult').textContent='Оценка не рассчитана: '+e.message;host.querySelector('#econ77AllSchedules').textContent='Оценка не рассчитана.';const o=host.querySelector('#econ77AuditResult');if(o)o.textContent='Оценка не рассчитана.';return false;}}
 let debounce;
 const later=()=>{clearTimeout(debounce);debounce=setTimeout(()=>{if(host.isConnected)sync()},150)};
 host.querySelectorAll('[data-e77shift]').forEach(x=>x.addEventListener('input',()=>{if(guard()){d.shifts[x.dataset.e77shift]=x.value;later()}}));
 host.querySelector('#econ77SensReset').onclick=()=>{if(!guard())return;d.shifts={sales:'',cost:'',land:''};host.querySelectorAll('[data-e77shift]').forEach(x=>x.value='');sync();};
 host.querySelector('#econ77Sensitivity').addEventListener('toggle',e=>{d.open=e.target.open});
 function renderForm(){
  const o=host.querySelector('#econ77ScheduleForm'),sch=d.schedules[d.index];
  const labelUnit=sch.unit==='month'?'Месяц':'Год',limit=sch.unit==='month'?120:30;
  o.innerHTML='<div class="e77grid"><label>Перспектива потока<select data-e77meta="mode"><option value="project" '+(sch.mode==='project'?'selected':'')+'>Проект до финансирования</option><option value="equity" '+(sch.mode==='equity'?'selected':'')+'>Поток собственника с финансированием</option></select></label><label>Длительность периода<select data-e77meta="unit"><option value="month" '+(sch.unit==='month'?'selected':'')+'>Месяц</option><option value="year" '+(sch.unit==='year'?'selected':'')+'>Год</option></select></label><label>Эффективная ставка годовых, %<input type="number" min="0" max="1000" step="any" data-e77meta="rate" value="'+H(sch.rate)+'" placeholder="Не задана"></label><label>Ценовая база (рубли, период, НДС, номинальная/реальная ставка)<textarea data-e77meta="basis" maxlength="1500" rows="2">'+H(sch.basis)+'</textarea></label><label>Источник графика<textarea data-e77meta="source" maxlength="1500" rows="2">'+H(sch.source)+'</textarea></label><label>Основание ставки<textarea data-e77meta="rateSource" maxlength="1500" rows="2">'+H(sch.rateSource)+'</textarea></label></div>'+
  '<div class="e77scroll"><table><thead><tr><th>'+labelUnit+'</th>'+fieldsFor(sch.mode).map(([,l])=>'<th>'+H(l)+' · ₽</th>').join('')+'</tr></thead><tbody>'+sch.rows.map(r=>'<tr><th>'+H(String(r.period))+'</th>'+fieldsFor(sch.mode).map(([k,l])=>'<td><input type="number" min="0" step=".01" data-e77flow="'+k+'" data-period="'+r.period+'" aria-label="'+H(labelUnit+' '+r.period+' · '+l)+'" value="'+H(r[k])+'" placeholder="н/д"></td>').join('')+'</tr>').join('')+'</tbody></table></div><div class="e77actions"><button type="button" id="econ77Add" '+(sch.rows.length>limit?'disabled':'')+'>Добавить период</button><button type="button" id="econ77Remove" '+(sch.rows.length<=2?'disabled':'')+'>Удалить последний период</button></div><p class="e77note">Нулевой период — дата оценки. Получение/возврат principal (если выбраны потоки собственника) не являются выручкой, затратами или процентами. В конце графика заём должен быть погашен. Терминальная стоимость автоматически не добавляется.</p><div id="econ77AuditResult"></div>';
  for(const x of o.querySelectorAll('[data-e77meta]'))x.addEventListener(x.tagName==='SELECT'?'change':'input',()=>{
   if(!guard())return;const k=x.dataset.e77meta;
   if(k==='unit'&&sch.rows.length>(x.value==='year'?31:121)){x.value=sch.unit;host.querySelector('#econ77Status').textContent='Сначала уменьшите число периодов до допустимого для новой шкалы.';return;}
   if(k==='unit'&&x.value!==sch.unit&&sch.rows.some(r=>flowFields.some(([y])=>String(r[y]??'').trim()!==''))){x.value=sch.unit;host.querySelector('#econ77Status').textContent='Нельзя переименовать заполненные месяцы в годы. Для другой шкалы очистите значения и выберите период заново.';return;}
   sch[k]=x.value;if(['unit','mode'].includes(k)){renderForm();sync()}else later();
  });
  for(const x of o.querySelectorAll('[data-e77flow]'))x.addEventListener('input',()=>{if(guard()){sch.rows[+x.dataset.period][x.dataset.e77flow]=x.value;later()}});
  o.querySelector('#econ77Add').onclick=()=>{if(!guard()||sch.rows.length>limit)return;sch.rows.push(emptyRow(sch.rows.length));renderForm();sync()};
  o.querySelector('#econ77Remove').onclick=()=>{if(!guard()||sch.rows.length<=2)return;if(flowFields.some(([k])=>String(sch.rows.at(-1)[k]??'').trim()!=='')){host.querySelector('#econ77Status').textContent='Последний период заполнен. Сначала очистите его суммы, чтобы не потерять данные.';return;}sch.rows.pop();renderForm();sync()};
  sync();
 }
 host.querySelector('#econ77Case').onchange=e=>{if(guard()){d.index=+e.target.value;renderForm()}};
 host.querySelector('#econ77Schedule').addEventListener('toggle',e=>{d.scheduleOpen=e.target.open;if(e.target.open)sync()});
 host.querySelector('#econ77Excel').onclick=()=>{if(!sync())return;try{const data=sheets(s,d);if(download)download(data,'Экономика_0.77.xlsx');else root.AuditUI.download(root.NGExcel.write(data),'Экономика_0.77.xlsx');}catch(e){host.querySelector('#econ77Status').textContent=e.message}};
 host.querySelector('#econ77Pdf').onclick=()=>{if(!sync())return;try{const html=printable(s,d);if(paper)paper(html);else if(root.Studio?.paper)root.Studio.paper(html);else throw Error('Печать в текущем разделе недоступна.');}catch(e){host.querySelector('#econ77Status').textContent=e.message}};
 renderForm();
}
return {changes,statRows,flowFields,emptyRow,blankSchedule,blankDraft,perturb,sensitivity,expectations,auditSchedule,model,session,current,sheets,printable,compact,mount,disclaimer};
});
