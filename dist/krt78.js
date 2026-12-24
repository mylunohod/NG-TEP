/* KRT78 — isolated, opt-in draft. Existing static economics is reused, never modified. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Krt78=api})(globalThis,function(root){
'use strict';
const node=typeof module==='object',dep=(file,global)=>node?require('./'+file):root[global];
const E=()=>dep('economy75','Economy75'),P=()=>dep('planning-engine','PlanningEngine'),M=()=>dep('model','Model');
const clone=v=>JSON.parse(JSON.stringify(v)),t=v=>String(v??'').trim(),H=v=>String(v??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const ref='Фонд «Институт экономики города», Методические рекомендации по пространственно-экономическому моделированию проектов КРТ жилой застройки, 2022, PDF стр. 4, 73–77, 81–89, 93–98, 114–117.';
const disclaimer='Условная статическая оценка КРТ жилой застройки. Не правовое заключение, не утверждённые условия переселения, не согласование, не банковская модель. Суммы расходов застройщика в единой ценовой базе и базе НДС. Проект и график потоков не меняются.';
const costs=Object.freeze([
 ['cash','Денежное возмещение за жилые объекты'],
 ['external','Жильё для переселения вне территории (покупка/строительство)'],
 ['moving','Иные прямые расходы на переселение (не включённые в другие строки)'],
 ['nonres','Возмещение за нежилые объекты и участки'],
 ['demolition','Снос и подготовка площадки'],
 ['social','Социальная инфраструктура'],
 ['engineering','Инженерная инфраструктура'],
 ['transport','Транспортная инфраструктура'],
 ['rights','Стоимость права заключения договора КРТ (если есть)']
]);
const baseAlloc=Object.freeze({build:'Строительство',extraDirect:'Доп. прямые',soft:'Проектирование / управление',landCost:'Покупка земли',fees:'Сборы / продажи',tax:'Налоги',finance:'Финансирование',reserve:'Резерв'});
const saleOptions={'':'Не определено',gross:'База продажи включает жильё для переселения внутри КРТ',net:'База продажи уже очищена от переселения'};
const safe=x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER?x:null;
const nonneg=x=>safe(x)!==null&&x>=0;
function num(v,max=Number.MAX_SAFE_INTEGER){if(typeof v==='string'){v=v.trim().replace(/\u00a0|\u202f/g,' ').replace(',','.');if(!v)return null;if(!/^\d+(?:\.\d+)?$|^\d{1,3}(?: \d{3})+(?:\.\d+)?$/.test(v))return NaN;v=Number(v.replace(/ /g,''))}
 if(v===null||v===undefined)return null;return nonneg(v)&&v<=max?v:NaN}
const sum=(...v)=>v.every(x=>safe(x)!==null)?safe(v.reduce((a,b)=>a+b,0)):null;
const sub=(a,b)=>safe(a)!==null&&safe(b)!==null?safe(a-b):null;
const near=(a,b)=>safe(a)!==null&&safe(b)!==null&&Math.abs(a-b)<=.01;
const display=v=>safe(v)!==null?v.toLocaleString('ru-RU',{maximumFractionDigits:2}):v===null||v===undefined?'Нет данных':String(v);
const commonBlank=()=>({existing:'',retained:'',demolished:'',source:'',compatible:false});
function blankCase(){return {index:1,newHousing:'',onsite:'',oldOnsite:'',oldOutside:'',oldCash:'',saleBasis:'',sameSaleMethod:false,withheldSale:'',source:'',costScope:false,costs:Object.fromEntries(costs.map(([k])=>[k,{amount:'',allocation:''}]))}}
function blankDraft(){return {enabled:false,common:commonBlank(),cases:[blankCase(),blankCase()]}}
function getBase(state){
 const s=clone(state||{}),m=E().model(s),d=P().study(s),v=M().aggregate(s.houses||[],M().options(s),s.shared||{},s.audit||{}).v;
 const q=m.q.map((x,i)=>{const a=x.reason?null:d.hasTEP?num(v.area,1e9):num(d.z?.rows?.[i]?.area,1e9);return {...x,newHousing:nonneg(a)?a:null}});
 // Different measurement types remain distinct; never infer saleable area from gross or replace existing/retained housing.
 const stamp=JSON.stringify([m.b,m.d.cases,s.opt?.name,s.opt?.region,s.opt?.scope,s.opt?.contour,s.gip?.land?.cad,s.planning?.site?.cad,q]);
 return {project:t(s.opt?.name)||'Новый ЖК',scope:d.scope||'',cad:t(s.gip?.land?.cad||s.planning?.site?.cad),q,static:m.d.cases,results:m.results,stale:m.stale,stamp,selected:Number.isInteger(d.idx)?d.idx:1,contextError:d.contextError||d.areaError||null};
}
function spatial(common={},caseInput={},q={}){
 const errors=[],missing=[],read=(v,name)=>{const a=num(v,1e9);if(Number.isNaN(a)){errors.push(name+': неверная площадь.');return null}return a};
 let existing=read(common.existing,'Существующее жильё'),retained=read(common.retained,'Сохраняемое жильё'),demolished=read(common.demolished,'Сносимое жильё');
 const auto=[];
 if(existing===null&&retained!==null&&demolished!==null){existing=sum(retained,demolished);auto.push('Существующее жильё = сохраняемое + сносимое (арифметика)');}
 if(existing!==null&&retained===null&&demolished!==null){retained=sub(existing,demolished);auto.push('Сохраняемое жильё = существующее − сносимое (арифметика)');}
 if(existing!==null&&retained!==null&&demolished===null){demolished=sub(existing,retained);auto.push('Сносимое жильё = существующее − сохраняемое (арифметика)');}
 if([existing,retained,demolished].some(x=>x!==null&&x<0))errors.push('Сохраняемая или сносимая часть не может превышать существующее жильё.');
 if([existing,retained,demolished].every(nonneg)&&!near(existing,sum(retained,demolished)))errors.push('Баланс исходного фонда не сходится: существующее ≠ сохраняемое + сносимое.');
 const newManual=read(caseInput.newHousing,'Новое жильё'),fromBase=q.newHousing??null,newHousing=newManual!==null?newManual:fromBase;
 // Existing source takes precedence; a different manual value would mean a different (unmodeled) Economy75 quantity.
 if(newManual!==null&&fromBase!==null&&!near(newManual,fromBase))errors.push('Введённое новое жильё расходится с ТЭП выбранного сценария. Для иного ТЭП создайте/выберите другой вариант проекта.');
 const onsite=read(caseInput.onsite,'Площадь нового жилья для переселения внутри КРТ');
 const forms={oldOnsite:read(caseInput.oldOnsite,'Сносимая площадь: переселение внутри'),oldOutside:read(caseInput.oldOutside,'Сносимая площадь: переселение вне'),oldCash:read(caseInput.oldCash,'Сносимая площадь: денежная компенсация')};
 const formKnown=Object.values(forms).filter(nonneg).length;
 if(formKnown>0){
   if(formKnown!==3)missing.push('Дополнить разнесение сносимой жилой площади по трём формам компенсации (0 — подтверждённое отсутствие)');
   else if(demolished===null)missing.push('Общая сносимая площадь для сверки форм компенсации');
   else if(!near(demolished,sum(...Object.values(forms))))errors.push('Разнесение старого жилья по формам компенсации не сходится со сносимой площадью.');
   if(forms.oldOnsite===0&&onsite>0)errors.push('Резерв нового жилья для переселения внутри есть, но исходная площадь этого способа указана равной нулю.');
   if(forms.oldOnsite>0&&onsite===0)errors.push('Предусмотрено переселение внутри КРТ, но новое жильё для него не выделено.');
 }

 if(onsite!==null&&newHousing!==null&&onsite>newHousing+.001)errors.push('Резерв для переселения превышает новое жильё.');
 if(onsite>0&&demolished===0)errors.push('Зарезервировано жильё для переселения при явно нулевой сносимой жилой площади. Сверьте основание и расчётный контур.');
 if(existing===null)missing.push('Существующий жилой фонд');if(retained===null)missing.push('Сохраняемая часть');if(demolished===null)missing.push('Сносимая часть');if(newHousing===null)missing.push('Новое жильё по сопоставимой методике');if(onsite===null)missing.push('Площадь жилья, выделяемого для переселения внутри КРТ (0 только если отсутствует)');
 if(!common.compatible)missing.push('Сверить состав и одну методику учёта площадей существующего и нового жилья');
 if(!t(common.source))missing.push('Источник границ, жилого фонда и методики (документ, дата, лист)');
 const newSource=newManual!==null?'Введено вручную; сверить с ТЭП':fromBase!==null?'Автоматически из ТЭП выбранного сценария, не площадь продаж':'Нет данных';
 const result={existing,retained,demolished,newHousing,onsite,forms,formKnown,newSource,auto,errors,missing,complete:!errors.length&&!missing.length};
 if(!errors.length&&common.compatible){result.finalHousing=sum(retained,newHousing);result.netGrowth=sub(result.finalHousing,existing);result.newAvailable=sub(newHousing,onsite)}
 else result.finalHousing=result.netGrowth=result.newAvailable=null;
 return result;
}
function evaluate(common={},caseInput={},q={},staticInputs={},flags={}){
 const sp=spatial(common,caseInput,q),errors=[...(sp.errors||[])],missing=[...(sp.missing||[])],warnings=[],base=E().calc(q,staticInputs),items=[];
 if(base.blocked)errors.push(...(base.issues||[]));
 if(base.mode==='realizable')errors.push('Для скорректированной экономики КРТ требуется отдельно подтвердить себестоимость всего построенного жилья, включая жильё переселения; итоговая ставка на реализуемую площадь не обеспечивает такую проверку. Используйте отдельную базу по надземной площади.');
 if(q.reason)errors.push(q.reason);
 if(flags.contextError)errors.push(flags.contextError);
 if(sp.formKnown===0&&sp.demolished>0)warnings.push('Распределение старого жилья по формам компенсации не введено; полнота и уникальность групп не проверены. Итог остаётся условным.');
 if(flags.stale)warnings.push('Статические ставки экономики требуют повторной сверки. Все результаты, в т.ч. при полном заполнении, условны.');
 const checkArea=(v,name)=>{const n=num(v,1e9);if(Number.isNaN(n)){errors.push(name+': неверная площадь.');return null}return n};
 let withheld=null,saleArea=null,adjusted=null,additional=null,adjustedCost=null,profit=null,lostRevenue=null;
 const manualWithheld=checkArea(caseInput.withheldSale,'Площадь переселения в методике продажи');
 if(!['gross','net'].includes(caseInput.saleBasis))missing.push('Указать, включает ли площадь продажи жильё для переселения внутри КРТ');
 if(sp.onsite!==null){
   if(caseInput.saleBasis==='gross'){
     if(caseInput.sameSaleMethod){
       withheld=sp.onsite;
       if(manualWithheld!==null&&!near(manualWithheld,withheld))errors.push('Площади исключения продаж различаются при объявленной одинаковой методике.');
     }else if(sp.onsite===0){
       withheld=0;
       if(manualWithheld!==null&&manualWithheld!==0)errors.push('Нулевая площадь переселения не может иметь положительную площадь исключения из продаж.');
     }else{
       withheld=manualWithheld;
       if(withheld===null)missing.push('Площадь исключения из продажи по применимой методике продаж');
       if(withheld===0&&sp.onsite>0)errors.push('Площадь внутри КРТ положительна, но исключение из продаж равно нулю; сверить базу.');
     }
     if(withheld!==null&&q.housing!=null){if(withheld>q.housing+.001)errors.push('Площадь исключения из продаж превышает базовую реализуемую площадь.');else saleArea=Math.max(0,sub(q.housing,withheld))}
   }else if(caseInput.saleBasis==='net'){
     withheld=0;
     saleArea=q.housing??null;
     if(manualWithheld!==null&&manualWithheld!==0)errors.push('Продажная база уже исключает жильё переселения. Второе вычитание запрещено.');
     if(sp.onsite>0)warnings.push('Площадь для переселения уже исключена из продажи; второй раз не вычитаем.');
   }
 }
 if(caseInput.sameSaleMethod&&q.housing!=null&&sp.newHousing!=null){
   if(q.housing>sp.newHousing+.001)errors.push('При одной методике базовая продажная площадь не может превышать новое жильё.');
   if(caseInput.saleBasis==='net'&&sp.onsite!==null&&sum(q.housing,sp.onsite)>sp.newHousing+.001)errors.push('Продажи + резерв переселения превышают новое жильё при одной методике.');
 }
 if(q.housing==null)missing.push('Базовая продаваемая площадь жилья из экономики');
 if(!t(caseInput.source))missing.push('Источник компенсаций, цен, обязательств и способа выделения жилья');
 if(!caseInput.costScope)missing.push('Подтвердить включение всего нового жилья в базовое строительство, единую ценовую/налоговую базу и отсутствие двойного учёта сумм');
 const baseAmounts={build:base.build,extraDirect:base.extra,soft:base.soft,landCost:num(staticInputs.landCost),fees:num(staticInputs.fees),tax:num(staticInputs.tax),finance:num(staticInputs.finance),reserve:base.reserve};
 const allocated={};let extras=[],allCosts=[];
 for(const [k,label] of costs){
   const input=caseInput.costs?.[k]||{},v=num(input.amount),allocation=t(input.allocation);let amount=Number.isNaN(v)?null:v,increment=null;
   if(Number.isNaN(v))errors.push(label+': укажите неотрицательную сумму.');
   else if(v===null)missing.push(label+' (0, если расход отсутствует)');
   else if(v===0)increment=0;
   else if(allocation==='additional'){increment=v;extras.push(v)}
   else if(Object.hasOwn(baseAlloc,allocation)){
     increment=0;
     allocated[allocation]=sum(allocated[allocation]??0,v);
     if(allocated[allocation]===null)errors.push('Суммы включённых расходов вне безопасного диапазона.');
   }else missing.push(label+' — укажите, включено ли в базовую статью или дополнительно');
   items.push({key:k,label,amount,allocation:amount===0?'zero':allocation,increment});
   allCosts.push(amount);
 }
 for(const [k,v] of Object.entries(allocated)){
   if(!nonneg(baseAmounts[k]))missing.push('Не определена базовая статья «'+baseAlloc[k]+'» для проверки включённых расходов');
   else if(v!==null&&v>baseAmounts[k]+.01)errors.push('Включённые расходы превышают базовую статью «'+baseAlloc[k]+'». Сверьте состав, не суммируйте повторно.');
 }
 if(items.every(x=>x.increment!==null)&&!errors.some(x=>x.includes('Включённые расходы'))&&Object.entries(allocated).every(([k,v])=>nonneg(baseAmounts[k])&&nonneg(v)&&v<=baseAmounts[k]+.01))additional=sum(...items.map(x=>x.increment));
 const costCategories=sum(...allCosts);
 if(!errors.length&&saleArea!==null&&sp.complete&&t(caseInput.source)){
   adjusted=E().calc({...q,housing:saleArea},staticInputs);
   if(adjusted.blocked)errors.push(...adjusted.issues);
   if(safe(base.rh)!==null&&safe(adjusted.rh)!==null)lostRevenue=sub(base.rh,adjusted.rh);
   if(!caseInput.costScope)adjusted=null;
 }
 // No aggregate conclusion while any category, cost treatment, spatial or source question remains open.
 if(!errors.length&&!missing.length&&adjusted&&!adjusted.blocked&&additional!==null&&!flags.staleBaseContext){
   adjustedCost=sum(adjusted.cost,additional);
   profit=sub(adjusted.rev,adjustedCost);
 }
 const costMissing=[...new Set(missing)];
 if(adjusted&&adjusted.cost===null)warnings.push('Неполные базовые затраты в «Экономике»; общий итог не определяется.');
 if(adjusted&&adjusted.rev===null)warnings.push('Неполная базовая выручка; итог не определяется.');
 if(profit!==null)warnings.push('Разница выручка − затраты условна. Не прогноз прибыли, не NPV/IRR и не решение о приобретении/утверждении КРТ.');
 if(t(staticInputs.source)==='')warnings.push('Базовые экономические ставки не имеют указанного источника.');
 if(!t(staticInputs.source)){adjustedCost=null;profit=null;}
 return {sp,base,adjusted,items,allocated,baseAmounts,errors:[...new Set(errors)],missing:costMissing,warnings,withheld,saleArea:errors.length?null:saleArea,lostRevenue:errors.length?null:lostRevenue,categoryTotal:costCategories,additional:errors.length?null:additional,adjustedCost:errors.length?null:adjustedCost,profit:errors.length?null:profit,complete:!errors.length&&!costMissing.length&&profit!==null};
}
function compare(state,draft=blankDraft()){
 const b=getBase(state),stale=!!draft.stamp&&draft.stamp!==b.stamp;
 if(stale){
  const cases=[0,1].map(i=>{const c=draft.cases?.[i]||blankCase();return {label:(i?'Альтернативный':'Базовый')+' черновик (устарел)',index:null,errors:['Основание изменилось. Нельзя использовать смешанные старые и новые исходные.'],missing:[],warnings:['Сохраните черновые исходные отдельно; перепривяжите к текущему проекту.'],items:costs.map(([key,label])=>({key,label,amount:nonneg(num(c.costs?.[key]?.amount))?num(c.costs[key].amount):null,allocation:t(c.costs?.[key]?.allocation),increment:null})),profit:null,additional:null,saleArea:null,adjustedCost:null}});
  const delta=Object.fromEntries(['saleArea','lostRevenue','additional','adjustedCost','profit','finalHousing','netGrowth','newHousing','onsite','newAvailable'].map(k=>[k,null]));
  return {b,cases,delta,stale,disclaimer,ref};
 }
 const cases=[0,1].map(i=>{const c=draft.cases?.[i]||blankCase(),index=Number(c.index);if(!Number.isInteger(index)||index<0||index>=b.q.length)return {label:'Не выбран вариант',index:null,error:'Выберите существующий сценарий'};
 const q=b.q[index],r=evaluate(draft.common,c,q,b.static[index],{stale:b.stale,contextError:b.contextError,staleBaseContext:stale});return {label:q.name,index,q,...r}});

 const delta={};for(const k of ['saleArea','lostRevenue','additional','adjustedCost','profit'])delta[k]=sub(cases[1]?.[k],cases[0]?.[k]);
 for(const k of ['finalHousing','netGrowth','newHousing','onsite','newAvailable'])delta[k]=stale?null:sub(cases[1]?.sp?.[k],cases[0]?.sp?.[k]);
 return {b,cases,delta,stale,disclaimer,ref};
}
const sessions=new WeakMap();
function session(s){if(!s||typeof s!=='object')throw Error('Текущий проект недоступен.');let d=sessions.get(s);if(!d){const b=getBase(s);d=blankDraft();d.cases[1].index=b.selected;d.stamp=b.stamp;d.bound={project:b.project,scope:b.scope,cad:b.cad};sessions.set(s,d)}return d;}
function reset(s){const d=blankDraft(),b=getBase(s);d.cases[1].index=b.selected;d.stamp=b.stamp;d.bound={project:b.project,scope:b.scope,cad:b.cad};sessions.set(s,d);return d;}
const rows=[
 ['Существующий жилой фонд','sp.existing','м²'],['Сохраняемая часть','sp.retained','м²'],['Сносимая часть','sp.demolished','м²'],['Новое жильё (не площадь продаж)','sp.newHousing','м²'],['Итог жилого фонда после сноса и строительства','sp.finalHousing','м²','finalHousing'],['Чистое изменение фонда','sp.netGrowth','м²','netGrowth'],['Новое жильё для переселения внутри КРТ','sp.onsite','м²','onsite'],['Старая площадь · переселение внутри','sp.forms.oldOnsite','м²'],['Старая площадь · переселение вне КРТ','sp.forms.oldOutside','м²'],['Старая площадь · денежное возмещение','sp.forms.oldCash','м²'],['Остаток нового жилья после передачи переселенцам (не площадь продажи)','sp.newAvailable','м²','newAvailable'],['Продажная площадь · база экономики','q.housing','м²'],['Исключение из продаж в дополнение к базе','withheld','м²'],['Продажа жилья после резерва','saleArea','м²','saleArea'],['Выручка жилья · база','base.rh','₽'],['Выручка жилья после резерва','adjusted.rh','₽'],['Разница выручки жилья относительно базы','lostRevenue','₽','lostRevenue'],['Общая выручка с учётом корректировки','adjusted.rev','₽'],['Всего выделенных статей КРТ (включая уже учтённые в базе)','categoryTotal','₽'],['Дополнительные расходы КРТ к базе','additional','₽','additional'],['Статические затраты базы','base.cost','₽'],['Затраты с учётом дополнительных расходов','adjustedCost','₽','adjustedCost'],['Условная разница выручка − затраты','profit','₽','profit']
];
const at=(c,key)=>key.split('.').reduce((x,k)=>x?.[k],c)??null;
const escCSV=x=>'"'+String(x??'').replace(/^[\s\uFEFF]*[=+@-]/,v=>"'"+v).replace(/"/g,'""')+'"';
function csv(report,draft){
 const rr=[['КРТ · отдельный черновик 0.78',report.b.project],['Область применения',report.b.scope],['КН',report.b.cad],['Ограничения',disclaimer],['Источник методики',ref],['Состояние черновика',report.stale?'Устарел':'Текущая сессия'],['Привязка черновика',draft.bound?.project,draft.bound?.scope,draft.bound?.cad],['Исходный фонд',draft.common.source],['Черновой ввод фонда, м²',draft.common.existing,draft.common.retained,draft.common.demolished],['Сравнение',...report.cases.map(c=>c.label)],['Показатель','Ед.','База','Вариант','Δ'],...rows.map(([l,k,u,delta])=>[l,u,...report.cases.map(c=>at(c,k)),delta?report.delta[delta]:null])];
 for(let i=0;i<2;i++){const c=report.cases[i],d=draft.cases[i];rr.push([],['Сценарий',c.label],['Источник',d.source],['Метод продажи',saleOptions[d.saleBasis]],['Черновой ручной ввод нового жилья, м²',d.newHousing],['Черновой резерв переселения внутри, м²',d.onsite],['Черновое отдельное исключение продаж, м²',d.withheldSale],['Старая площадь по формам компенсации, м²',d.oldOnsite,d.oldOutside,d.oldCash],['Суммы расходов застройщика','₽','Учёт','Дополнительно к базе'],...(c.items||[]).map(x=>[x.label,x.amount,x.allocation,x.increment]),['Замечания',...(c.errors||[])],['Не хватает',...(c.missing||[])],['Примечания',...(c.warnings||[])])}
 return '\ufeff'+rr.map(r=>r.map(escCSV).join(';')).join('\r\n')
}
const mounted=new WeakMap();
function mount(host,opts={}){
 if(!host)return;
 const read=typeof opts.read==='function'?opts.read:()=>opts.state||{},state=read();
 const old=mounted.get(host);
 if(old?.state===state&&host.contains(old.panel)){old.refresh();return}
 const panel=document.createElement('div');host.replaceChildren(panel);
 const refresh=mountPanel(panel,read,state,opts);
 mounted.set(host,{state,panel,refresh:refresh||(()=>{})});
}
function mountPanel(host,read,state,opts){
 if(!state||typeof state!=='object')return;
 let d=session(state),current=null;
 const $=q=>host.querySelector(q),form=(k,value,label,placeholder='Нет данных')=>'<label>'+H(label)+'<input type="text" name="'+k+'" autocomplete="off" inputmode="decimal" value="'+H(value)+'" placeholder="'+H(placeholder)+'"></label>',text=(k,value,label)=>'<label>'+H(label)+'<textarea name="'+k+'" rows="2" maxlength="1600" placeholder="Документ, дата, лист, допущения">'+H(value)+'</textarea></label>';
 const hint=/(?:krt|крт)/i.test([state.opt?.vMode,state.opt?.nnMode,state.opt?.sarMode,state.opt?.contour].join(' '));
 host.innerHTML='<section class="krt78"><label class="k78opt"><input type="checkbox" class="k78-enable" '+(d.enabled?'checked':'')+'> Отдельная пространственно-экономическая оценка КРТ жилой застройки (по необходимости)</label><p class="k78-hint">'+(hint?'В проекте выбран режим, связанный с КРТ. Это не подтверждает правовой режим. ':'')+'Необязательный черновик; обычная экономика не меняется.</p><details class="k78-panel" '+(d.enabled?'open':'hidden')+'><summary>КРТ · жильё, переселение, расходы</summary><p>'+H(disclaimer)+'</p><div class="k78-stamp"></div><div class="k78-form"></div><div class="k78-actions"><button type="button" class="k78-run">Сравнить варианты</button> <button type="button" class="k78-copy">Копировать базовые допущения во второй вариант</button> <button type="button" class="k78-reset">Взять текущий проект заново</button> <button type="button" class="k78-export">Скачать протокол CSV</button></div><p class="k78-msg" role="status"></p><div class="k78-results"></div><p class="k78-hint">'+H(ref)+' Самостоятельная условная адаптация, а не воспроизведение полной модели 2022 г.</p></details></section>';
 const say=x=>$('.k78-msg').textContent=x;
 function renderForm(){
  const b=getBase(state),shared=d.common;
  $('.k78-form').innerHTML='<fieldset><legend>Исходный жилой фонд · общий для двух вариантов</legend><p class="k78-hint">Единая площадь жилых помещений (м²). Достаточно любых двух из трёх значений; третье вычисляется арифметически. Не смешивайте жилые площади с внешней/общей площадью здания.</p><div class="k78-grid">'+[['existing','Существующий жилой фонд'],['retained','Сохраняемый жилой фонд'],['demolished','Сносимый жилой фонд']].map(([k,l])=>form('common-'+k,shared[k],l+', м²')).join('')+'</div>'+text('common-source',shared.source,'Источник и методика площади')+'<label class="k78check"><input type="checkbox" name="common-compatible" '+(shared.compatible?'checked':'')+'> Сверил единый контур, состав и метод измерения исходного и нового жилья (включая сопоставимость ТЭП).</label></fieldset>'+
   '<div class="k78-columns">'+d.cases.map((c,i)=>{
    const q=b.q[c.index]||{},p='case'+i;
    return '<fieldset><legend>'+(i?'Альтернативный вариант':'Базовый вариант')+'</legend><label>Сценарий существующей экономики<select name="'+p+'-index">'+b.q.map((z,j)=>'<option value="'+j+'" '+(c.index===j?'selected':'')+'>'+H(z.name)+'</option>').join('')+'</select></label><p class="k78-hint">'+H(q.source||q.reason||'Нет данных')+'</p>'+
      '<div class="k78-grid">'+form(p+'-newHousing',c.newHousing,'Новое жильё, м²',q.newHousing!==null&&q.newHousing!==undefined?'Из ТЭП: '+display(q.newHousing):'Нет данных')+form(p+'-onsite',c.onsite,'Новое жильё для переселения внутри КРТ, м²')+'</div>'+
      '<p class="k78-hint">Площадь продажи в существующей экономике: '+H(display(q.housing))+' м²; новое жильё: '+H(display(q.newHousing))+' м². Это разные показатели до сверки.</p><label>Что включает база продажи<select name="'+p+'-saleBasis">'+Object.entries(saleOptions).map(([v,l])=>'<option value="'+v+'" '+(v===c.saleBasis?'selected':'')+'>'+H(l)+'</option>').join('')+'</select></label><label class="k78check"><input type="checkbox" name="'+p+'-sameSaleMethod" '+(c.sameSaleMethod?'checked':'')+'> Площадь для переселения и продаваемая площадь измеряются одинаково.</label>'+
      form(p+'-withheldSale',c.withheldSale,'Отдельное исключение в методике продажи, м² (только если методы различны)')+
      '<details><summary>Затраты КРТ застройщика · включение в базу / отдельно</summary><p>Положительные суммы — с указанием конкретной статьи базы либо как дополнительные, не включённые в существующую экономику. 0 — подтверждённое отсутствие статьи. Бюджетная доля не считается расходом застройщика автоматически; здесь вводите только его полную согласованную долю в одной ценовой базе. Жильё переселения внутри КРТ уже входит в стоимость строительства; не вводить вторично.</p>'+
      costs.map(([k,label])=>'<div class="k78-cost"><b>'+H(label)+'</b>'+form(p+'-cost-'+k,c.costs[k]?.amount??'','Сумма, ₽')+'<label>Как учтено<select name="'+p+'-alloc-'+k+'"><option value="">Не определено</option><option value="additional" '+(c.costs[k]?.allocation==='additional'?'selected':'')+'>Дополнительно к базе</option>'+Object.entries(baseAlloc).map(([v,l])=>'<option value="'+v+'" '+(v===c.costs[k]?.allocation?'selected':'')+'>Уже в базе: '+H(l)+'</option>').join('')+'</select></label></div>').join('')+'</details>'+
      '<details><summary>Дополнительно: разнесение старого жилья по способам компенсации</summary><p>Это площадь сносимого жилья каждого способа, не площадь предоставляемого нового жилья. Если начать заполнять, суммы должны сойтись со сносимой площадью.</p><div class="k78-grid">'+form(p+'-oldOnsite',c.oldOnsite,'Старая площадь · переселение внутри, м²')+form(p+'-oldOutside',c.oldOutside,'Старая площадь · переселение вне КРТ, м²')+form(p+'-oldCash',c.oldCash,'Старая площадь · денежная компенсация, м²')+'</div></details>'+text(p+'-source',c.source,'Источник расходов, распределения компенсаций, бюджета и площади продажи')+'<label class="k78check"><input type="checkbox" name="'+p+'-costScope" '+(c.costScope?'checked':'')+'> Подтверждаю: базовое строительство включает всю новую застройку, в т.ч. переселение внутри КРТ; доп. суммы нигде не учтены повторно, включают необходимые сопутствующие расходы, в единой ценовой базе и базе НДС.</label></fieldset>'
   }).join('')+'</div>';
 }
 function capture(){
  d.common={existing:$('[name=common-existing]').value,retained:$('[name=common-retained]').value,demolished:$('[name=common-demolished]').value,source:$('[name=common-source]').value,compatible:$('[name=common-compatible]').checked};
  d.cases=d.cases.map((c,i)=>{const p='case'+i,value=k=>$('[name='+p+'-'+k+']').value,checked=k=>$('[name='+p+'-'+k+']').checked;
    return {index:Number(value('index')),newHousing:value('newHousing'),onsite:value('onsite'),oldOnsite:value('oldOnsite'),oldOutside:value('oldOutside'),oldCash:value('oldCash'),saleBasis:value('saleBasis'),sameSaleMethod:checked('sameSaleMethod'),withheldSale:value('withheldSale'),source:value('source'),costScope:checked('costScope'),costs:Object.fromEntries(costs.map(([k])=>[k,{amount:value('cost-'+k),allocation:value('alloc-'+k)}]))}
  });
 }
 function draw(){
  if(!d.enabled)return;
  if(read()!==state){$('.k78-stamp').textContent='Активный проект заменён. Откройте блок заново.';$('.k78-results').innerHTML='';return}
  current=compare(state,d);
  $('.k78-stamp').textContent=current.stale?'Черновик привязан к прежней базе ТЭП/ставок; сравнение приостановлено. Скачайте данные и возьмите текущий проект заново.':current.b.stale?'Базовые экономические ставки ещё требуют сверки; расчёт условный.':'Текущая сессия; исходные уточняются вручную.';
  $('.k78-results').innerHTML='<h3>Сравнение</h3>'+(current.stale?'<p class="k78-alert">Результаты прежнего черновика не относятся к изменённому проекту. Итоговое сравнение не сформировано.</p>':'<div class="k78-kpis">'+current.cases.map(c=>'<article><small>'+H(c.label)+'</small><b>'+H(display(c.profit))+(c.profit!==null?' ₽':'')+'</b><small>Условная разница выручка − затраты</small></article>').join('')+'</div><div class="k78-scroll"><table><thead><tr><th>Показатель</th><th>Ед.</th><th>'+H(current.cases[0].label)+'</th><th>'+H(current.cases[1].label)+'</th><th>Δ</th></tr></thead><tbody>'+rows.map(([l,k,u,delta])=>'<tr><td>'+H(l)+'</td><td>'+H(u)+'</td>'+current.cases.map(c=>'<td>'+H(display(at(c,k)))+'</td>').join('')+'<td>'+H(delta?display(current.delta[delta]):'·')+'</td></tr>').join('')+'</tbody></table></div>')+
    current.cases.map(c=>'<details class="k78-case-review" '+(c.errors?.length?'open':'')+'><summary>'+H(c.label)+' · '+(c.errors?.length?'Расчёт остановлен':c.missing?.length?'Не хватает исходных данных':'Проверить допущения')+'</summary>'+
    (c.errors?.length?'<ul class="k78-alert">'+c.errors.map(x=>'<li>'+H(x)+'</li>').join('')+'</ul>':'')+(c.sp?.auto?.length?'<p>'+H(c.sp.auto.join('; '))+'</p>':'')+(c.missing?.length?'<ul>'+c.missing.map(x=>'<li>'+H(x)+'</li>').join('')+'</ul>':'')+(c.warnings||[]).map(x=>'<p>'+H(x)+'</p>').join('')+
    '<div class="k78-scroll"><table><thead><tr><th>Статья</th><th>Сумма, ₽</th><th>Учёт</th><th>Дополнительно, ₽</th></tr></thead><tbody>'+(c.items||[]).map(r=>'<tr><td>'+H(r.label)+'</td><td>'+H(display(r.amount))+'</td><td>'+H(r.allocation==='additional'?'Дополнительно':r.allocation==='zero'?'Отсутствует':baseAlloc[r.allocation]?'В базе · '+baseAlloc[r.allocation]:'Не определено')+'</td><td>'+H(display(r.increment))+'</td></tr>').join('')+'</tbody></table></div></details>').join('');
 }
 host.addEventListener('change',e=>{
   if(e.target.classList.contains('k78-enable')){d.enabled=e.target.checked;$('.k78-panel').hidden=!d.enabled;$('.k78-panel').open=d.enabled;if(d.enabled)draw();return;}
   if(!d.enabled||read()!==state)return;
   if(e.target.closest('.k78-form')){
    capture();
    if(/-index$/.test(e.target.name)){const i=e.target.name.startsWith('case0')?0:1;d.cases[i].newHousing='';d.cases[i].costScope=false;d.cases[i].sameSaleMethod=false;d.common.compatible=false;renderForm();say('Выбран другой сценарий. Повторно сверьте методику, площадь переселения, продажную базу и дополнительные расходы.');}
    draw();
   }
 });
 host.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b||!host.contains(b)||!d.enabled||read()!==state)return;
   capture();
   if(b.classList.contains('k78-reset')){
     if(!root.confirm('Сбросить временные допущения КРТ и взять текущие ТЭП? Основной проект не изменится.'))return;
     d=reset(state);d.enabled=true;$('.k78-enable').checked=true;renderForm();draw();say('Взята текущая база проекта.');
   }else if(b.classList.contains('k78-copy')){
     const i=d.cases[1].index;d.cases[1]={...clone(d.cases[0]),index:i,newHousing:'',costScope:false};renderForm();draw();say('Исходные допущения скопированы; новое жильё берётся из второго варианта, проверьте его совместимость.');
   }else if(b.classList.contains('k78-run')){draw();say('Сравнение обновлено.');}
   else if(b.classList.contains('k78-export')){
     draw();if(!current)return;const data=new Blob([csv(current,d)],{type:'text/csv;charset=utf-8'});if(typeof opts.download==='function')return opts.download(data,'КРТ_черновик_0.78.csv');const url=URL.createObjectURL(data),a=document.createElement('a');a.href=url;a.download='КРТ_черновик_0.78.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
   }
 });
 renderForm();draw();return draw;
}
return {ref,disclaimer,costs,baseAlloc,blankDraft,getBase,spatial,evaluate,compare,session,reset,csv,mount};
});
