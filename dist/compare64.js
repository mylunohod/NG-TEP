(function(root){
'use strict';
const node=typeof module==='object',Q=()=>node?require('./quick55'):root.Quick55,E=()=>node?require('./engineering-engine'):root.Engineering19,C=()=>node?require('./concept63'):root.Concept63,R=()=>node?require('./rso-engine'):root.RSOEngine;
const copy=s=>JSON.parse(JSON.stringify(s)),finite=Number.isFinite,fmt=v=>finite(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:4}):v==null||v===''?'—':String(v),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const netNames={power:'Электроснабжение',water:'Водоснабжение',sewer:'Бытовые стоки',heat:'Теплоснабжение',rain:'Ливневое водоотведение',fire:'Наружное пожаротушение',gas:'Газоснабжение',tel:'Связь'};
const units={power:'кВт',water:'м³/сут',sewer:'м³/сут',heat:'кВт',rain:'л/с',fire:'л/с',gas:'м³/ч',tel:'точек'};
const dedup=a=>[...new Set(a.filter(Boolean))], signed=v=>!finite(v)?'—':Math.abs(v)<1e-10?'0':(v>0?'+':'−')+fmt(Math.abs(v));
const caseNames=['Консервативный','Базовый','Интенсивный'];
function temporaryProfile(s){
 const p=s.rso32?.profiles?.[s.rso32.active],out=R().empty();
 if(p?.scope==='project'){
  for(const k of Object.keys(netNames)){
   const cfg=p.systems?.[k];
   if(cfg?.mode==='na')out.systems[k]={mode:'na'};
   if(k==='water'&&['central','local'].includes(cfg?.hotScheme))out.systems.water={...out.systems.water,hotScheme:cfg.hotScheme};
  }
 }
 return {profile:out,detail:p?.scope==='detail',hotScheme:out.systems.water?.hotScheme||'',note:p?.scope==='detail'?'Активен отдельный ввод. Здесь оценивается весь ЖК: его схема ГВС не заимствуется из ввода; данные ввода не изменяются.':p?.scope==='project'?'Используются только общие отметки применимости сетей и схема ГВС всего ЖК; запросы, ТУ, лимиты и расчёты вводов не копируются.':'Схема ГВС всего ЖК не подтверждена; оценка без данных вводов и ТУ.'};
}
function model(s){
 const result={eligible:false,reason:'',baseIndex:1,scope:'Весь ЖК · оценка земельного участка',variants:[],rows:[],warnings:[]};
 const state=copy(s),q=Q().assess(state);
 if(!q.eligible){result.reason=q.hasTEP?'Сравнение трёх концепций доступно до заполнения проектных ТЭП.':'Нужен общий контур земельного участка и его площадь.';return result;}
 result.eligible=true;
 if(q.error){result.reason=q.error;result.variants=caseNames.map((name,index)=>({index,name,selected:q.index===index,blocked:true,reason:q.error}));return result;}
 const {profile,detail,hotScheme,note}=temporaryProfile(state);
 result.detail=detail;result.hotScheme=hotScheme;result.note=note;result.land=q.land;result.zone=q.site?.zone||'Не указана';
 result.warnings=dedup(['Условные варианты, не подтверждение норм и не запрос или ТУ.',note,q.assumptions,q.doc?'Нормативный ориентир: '+q.doc:'Проверить ПЗЗ и ГПЗУ.',q.site?.excluded==null||q.site?.excluded===''?'Площади исключений не установлены: отсутствие исходных не означает отсутствие ЗОУИТ.':'Площадь исключений в сценарии: '+q.site.excluded+' м²; проверить документы и объединение зон.','Места в школах и ДОО — расчётная потребность, не наличие свободных мест.',...(q.warnings||[])]);
 const cases=caseNames.map((name,index)=>{
  const a=q.rows[index],v={index,name:a?.name||name,selected:q.index===index,blocked:!a||!!a.error||!(a.q>0),reason:a?.error||(!(a?.q>0)?'Нет допустимого расчётного количества квартир.':''),rows:{},warnings:[],sources:{},concept:null};
  if(v.blocked)return v;
  try{
   const next=copy(state);next.gip??={};next.gip.normative??={};next.gip.normative.quick??={};Object.assign(next.gip.normative.quick,{passportMode:'concept',passportCase:String(index)});
   const p=copy(profile),x=E().passport(next,next.gip.normative.quick);
   const c=C().assess(next,p,x);
   v.sources=x.study?.sources||{};v.warnings=dedup([...(c.warnings||[]),...(a.missing||[])]);
   v.concept=c;v.rows=c.rows;
   if(!c.eligible)v.warnings.push(c.reason);
   v.limiting=a.limiting||'Проверить баланс';v.checks=a.missing||[];
  }catch(e){v.warnings.push('Не удалось получить оценку сетей: '+e.message);}
  return v;
 });
 result.variants=cases;
 const rows=result.rows;
 function push(label,unit,values,statuses,sources,category,key,comparable){
  const valid=cases.map((c,i)=>!c.blocked&&finite(values[i]));
  const delta=values.map((v,i)=>valid[i]&&valid[1]&&(!comparable||comparable(i))?v-values[1]:null);
  const deltaUnit=unit==='%'?'п. п.':unit;
  rows.push({label,unit,values,delta,sources,statuses,category,key,deltaUnit});
 }
 const records=Q().records(q),metricKeys=Q().metrics.map(m=>m[1]);
 records.forEach(([label,unit,...raw],j)=>{
  const key=metricKeys[j]||['greenShare','limiting','missing'][j-metricKeys.length];
  const disabled=['loadPower','loadWater'].includes(key)&&state.gip?.normative?.quick?.fillMode==='off';
  const values=cases.map((c,i)=>c.blocked||disabled?null:raw[i]??null);
  const statuses=cases.map((c,i)=>c.blocked?c.reason:disabled?'Укрупнённые оценки отключены.':values[i]==null||values[i]===''?(key==='missing'?'Отдельно подтвердить документы и размещение.':'Исходных данных недостаточно.'):(key==='limiting'?'Расчётное ограничение, требует проверки.':key==='normKz'||key==='normKpd'?'Предел по известным исходным, не подтверждение соответствия.':'Условный сценарий, проверить документы и генплан.'));
  const sources=cases.map(c=>key==='normKz'?c.sources.kz||'Документы участка не подтверждены':key==='normKpd'?c.sources.kpd||'Документы участка не подтверждены':q.doc||'Проверить ГПЗУ / ПЗЗ и планировку');
  push(label,unit,values,statuses,sources,'land',key);
 });
 // Additional context from the exact selected scenario, no recalculation or assumed zero.
 push('Коммерческие площади','м²',cases.map((c,i)=>c.blocked?null:q.rows[i]?.commercial??null),cases.map(c=>c.blocked?c.reason:'Условный состав коммерции; уточнить назначение.'),cases.map(()=>q.doc||'Сценарий'), 'land','commercial');
 for(const [key,label] of Object.entries(netNames)){
  const metrics=cases.map(c=>c.rows?.[key]),values=metrics.map((m,i)=>cases[i].blocked?null:finite(m?.value)?m.value:null);
  const statuses=metrics.map((m,i)=>{
   const c=cases[i];if(c.blocked)return c.reason;
   if(!m)return c.warnings.join('; ')||'Нет оценки сети.';
   const reasons=[m.status,...(m.missing||[])];
   if(key==='fire'&&!finite(m.value)&&c.concept?.warnings?.some(w=>w.includes('Изменился сценарий')))reasons.unshift('Пожарные исходные другого сценария не применены.');
   if(key==='gas'&&detail)reasons.unshift('Схема ГВС отдельного ввода не применяется ко всему ЖК.');
   if(key==='gas'||key==='tel')reasons.push('Общие допущения по схеме / составу для всех вариантов; проверить применимость в этом варианте.');
   return dedup(reasons).join('; ');
  });
  const sources=metrics.map(m=>m?.formula||'Оценка не получена.');
  // A single-building fire estimate is never a comparable whole-development measure;
  // gas and tel must have the same formula regime/label, common heating/GVS scope.
  const comparable=i=>key!=='fire'&&metrics[i]?.unit===metrics[1]?.unit&&metrics[i]?.label===metrics[1]?.label&&cases[i].concept?.stamp===cases[1].concept?.stamp;
  push(label,units[key],values,statuses,sources,'networks',key,comparable);
 }
 return result;
}
function view(s){
 const a=model(s);if(!a.eligible)return '';
 const columns=a.variants.map(v=>'<th scope="col"'+(v.selected?' class="c64selected"':'')+'>'+esc(v.name)+(v.index===a.baseIndex?'<small>База сравнения</small>':'')+(v.selected?'<small>Выбран</small>':'')+'</th>').join('');
 const controls=a.variants.map(v=>'<td><button type="button" data-act="q55case'+v.index+'" aria-pressed="'+v.selected+'" '+(v.blocked?'disabled':'')+'>'+ (v.selected?'Выбран':'Выбрать')+'</button></td>').join('');
 const tableRows=a.rows.map((r,j)=>{
  const heading=j===0||a.rows[j-1]?.category!==r.category?'<tr class="c64group"><th colspan="6">'+(r.category==='land'?'ТЭП, баланс и ограничения':'Сети · ориентиры всего ЖК')+'</th></tr>':'';
  const cells=r.values.map((v,i)=>'<td'+(a.variants[i].selected?' class="c64selected"':'')+'>'+esc(fmt(v))+(finite(v)?'<small>'+(i===a.baseIndex?'База':finite(r.delta[i])?'Δ '+esc(signed(r.delta[i]))+(r.deltaUnit?' '+esc(r.deltaUnit):''):'Δ —')+'</small>':'')+'</td>').join('');
  const why=dedup(r.statuses).length===1?'<p>'+esc(r.statuses[0])+'</p>':r.statuses.map((x,i)=>'<p><b>'+esc(a.variants[i].name)+':</b> '+esc(x)+'</p>').join('');
  const source=dedup(r.sources).length===1?'<p>'+esc(r.sources[0])+'</p>':r.sources.map((x,i)=>'<p><b>'+esc(a.variants[i].name)+':</b> '+esc(x)+'</p>').join('');
  return heading+'<tr><th scope="row">'+esc(r.label)+'</th><td>'+esc(r.unit)+'</td>'+cells+'<td class="c64status"><details><summary>'+ (r.values.some(v=>v==null||v==='')?'Есть недостающие данные':'Условно · проверить')+'</summary>'+why+'<p><b>Основание:</b></p>'+source+'</details></td></tr>';
 }).join('');
 const blocked=a.variants.filter(v=>v.blocked).map(v=>'<li>'+esc(v.name)+': '+esc(v.reason)+'</li>').join('');
 return '<details class="q55details q62-compare compare64" id="compare64"><summary>Сравнить все ТЭП и сети</summary><p class="c64hint">Δ относительно базового варианта. Прочерк — отсутствуют или несопоставимы данные. Итог не подтверждает нормативное соответствие и не является расчётом для заявки или ТУ.</p><p>'+esc(a.note||a.reason)+'</p>'+ (blocked?'<ul class="c64blocked">'+blocked+'</ul>':'')+(a.rows.length?'<div class="c64scroll" tabindex="0" role="region" aria-label="Таблица сравнения"><table><thead><tr><th scope="col">Показатель</th><th scope="col">Ед.</th>'+columns+'<th scope="col">Статус / основание</th></tr></thead><tbody>'+tableRows+'<tr><th scope="row">Выбор варианта</th><td></td>'+controls+'<td></td></tr></tbody></table></div>':'')+'<details class="c64warnings"><summary>Общие допущения и ограничения</summary><ul>'+a.warnings.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></details></details>';
}
function sheets(s){
 const a=model(s);if(!a.eligible)return {};
 const head=['Показатель','Ед.',...a.variants.flatMap(v=>[v.name+(v.selected?' (выбран)':''),'Δ '+v.name+' к базовому']),'Ед. Δ','Статус / причины','Основание'];
 const rows=a.rows.map(r=>[r.label,r.unit,...r.values.flatMap((v,i)=>[v??null,r.delta[i]??null]),r.deltaUnit,r.statuses.map((v,i)=>a.variants[i].name+': '+v).join('\n'),r.sources.map((v,i)=>a.variants[i].name+': '+v).join('\n')]);
 return {'Сравнение концепций 0.64':[['Сравнение условных вариантов. Не нагрузка для заявки или ТУ, не подтверждение нормативного соответствия.'],['Проект',s.opt?.name||''],['Контур',a.scope],['Площадь ЗУ, м²',a.land??null],['Зона',a.zone||'Не указана'],['Условия',a.note||a.reason],['База сравнения',a.variants[1]?.name||''],...a.variants.filter(v=>v.blocked).map(v=>[v.name,v.reason]),head,...rows,[],['Допущения / ограничения'],...a.warnings.map(v=>[v])]};
}
const api={model,view,sheets};if(node)module.exports=api;else root.Compare64=api;
})(globalThis);
