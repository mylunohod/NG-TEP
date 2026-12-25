(function(root){
'use strict';
const node=typeof module==='object',dep=(file,global)=>node?require('./'+file):root[global];
const P=()=>dep('passport64','Passport64'), R=()=>dep('review34-engine','Review34'), PL=()=>dep('planning-engine','PlanningEngine'), K=()=>dep('kit64','Kit64'), E=()=>dep('rso-engine','RSOEngine'), Eng=()=>dep('engineering-engine','Engineering19'), N=()=>dep('note56','Note56'), Net=()=>dep('net54','Net54'), W=()=>dep('wizard64','Wizard64');
const Prov=()=>dep('provenance65','Provenance65'), Int=()=>dep('integrity65','Integrity65'), Rel=()=>dep('release','NGRelease');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const missing='н/д';
const clean=x=>x==null||x===''||typeof x==='number'&&!Number.isFinite(x)?missing:typeof x==='number'?x.toLocaleString('ru-RU',{maximumFractionDigits:4}):String(x);
const fmt=(x,u='')=>clean(x)+(x!=null&&x!==''&&!(typeof x==='number'&&!Number.isFinite(x))&&u?' '+u:'');
const fmtShort=(x,u='')=>Number.isFinite(x)?x.toLocaleString('ru-RU',{maximumFractionDigits:2})+(u?' '+u:''):'н/д';
const levels={block:'Блокирует дальнейший вывод',stale:'Устарело',need:'Нужно уточнить',pending:'Не завершено',note:'Для сведения',record:'Запись сверки / данных есть',na:'Неприменимость указана'};
const nstates={pass:'Арифметически / по отметке',fail:'Отклонение',conflict:'Противоречие',pending:'Не проверено',na:'Неприменимость указана'};
const disclaimer='Предварительные материалы для проверки специалистом. Отсутствие открытых замечаний в программе не означает подтверждение нормативного соответствия, реализуемости участка или готовности заявки РСО. Не заменяет оригиналы документов.';
const table=(title,head,rows)=>({title,head,rows});
const list=(title,items)=>({title,items});
function control(s){const c=Int().assess(s),q=c.counts||{};
 const sum='Контроль: '+(q.block??0)+' блокир., '+(q.stale??0)+' устар., '+(q.need??0)+' уточн.';
 return {checks:c,text:sum};
}
function summary(s,z){
 const c=control(s),q=z.quick55?.selected,a=z.quick55||{},t=z.t||{},blocked=a.eligible&&!q,chosen=(x,y)=>blocked?null:q?x:y;
 const first=c.checks.open?.find(r=>r.level==='block')||c.checks.open?.find(r=>r.level==='stale')||c.checks.open?.find(r=>r.level==='need');
 const advice=first?([first.level==='block'?'Сначала устранить блокирующую неопределённость.':first.level==='stale'?'Сначала пересверить прежнее основание.':'Сначала уточнить открытые исходные данные.',first.label,first.action].filter(Boolean).join(' ')):(z.advice||'Уточнить исходные и основания');
 const norm=P().normativeSource(s);
 const meta=[['Объект',s.opt?.name||'Проект без названия'],['Основа',q?'Условная концепция · '+q.name:blocked?'Концепция не рассчитана':'Введённые ТЭП; основания требуют сверки'],['ЗУ, м²',t.land??a.land??null],['Контур отображённых сетей',z.rs?.label||'Весь ЖК'],['Источник ТЭП',q?(a.doc||'Условная концепция'):z.src||'н/д'],...(norm?[['Нормативный профиль ЗУ',norm.doc,norm.applied?'Отмечен пользователем; проверить применимость':'Не применяется · '+norm.message]]:[]),['Контроль',c.text],['Следующее действие',advice],['Примечание',disclaimer]];
 const areas=PL().areaBreakdown(t,q,blocked);const ar=k=>[areas.labels[k],areas[k],'м²'];
 const tep=[
 ['Квартиры',chosen(q?.q,t.apartments),'шт.'],ar('apartments'),...(!q?[ar('sales')]:[]),ar('residentialGross'),...(areas.aboveLessCommercial!==null?[ar('aboveLessCommercial')]:[]),ar('commercial'),ar('gfa'),['Пятно зданий',chosen(q?.footprint,t.foot),'м²'],['Жители',chosen(q?.forecastPop,t.people),'чел.'],['Жители · нормативная модель',chosen(q?.normPop,z.m?.c?.pop),'чел.'],['Этажность до',chosen(q?.fl,t.max),'эт.'],['Кз',chosen(q?.kz,t.kz),'%'],['КПЗ',chosen(q?.kpd,t.density),'']];
 const amenities=P().amenityRows(s,z,{detailed:true}).map(r=>[r.label,r.need,r.actual,r.unit,r.physical,r.on,r.off,r.status+(r.credit?' · зачтено на ЗУ':'')]);
 const networks=P().networkRows(z).map(g=>[g.label,fmtShort(g.concept,g.conceptUnit),fmtShort(g.estimate,g.calcUnit),fmtShort(g.requested,g.unit),fmtShort(g.limit,g.limitUnit),g.status]);
 const investment=dep('economy75','Economy75')?.investment(s,{decision:z});
 const executive=P().executiveBrief(s,{...z,advice},investment);
 return {meta,tep,amenities,networks,investment,executive,control:c,advice};
}
function appendix(s,z){
 const sum=summary(s,z),a=sum.control.checks;
 const p=PL().study(s),matrix=R().matrix(s,p,R().geometry(s,p.land));
 const prov=Prov().assess(s);
 const kit=K().assess(s);
 const w=W().assess(s);
 const sections=[];
 const site82=dep('site82','Site82');
 if(site82){
  const passport=site82.assess(s,null,p);
  sections.push(table('Предварительный паспорт участка',['Показатель','Значение','Основание'],passport.rows),
   table('Инженерные нагрузки участка',['Направление','Потребность','Источник'],passport.nets));
 }
 const open=a.open||a.rows?.filter(r=>['block','stale','need'].includes(r.level))||[];
 const all=a.rows||[];
 const sort=(x,y)=>({block:0,stale:1,need:2}[x.level]??3)-({block:0,stale:1,need:2}[y.level]??3);
 const ordered=[...open].sort(sort);
 const checkRows=rows=>rows.map(r=>[[r.group,r.label,r.profile].filter(v=>v!=null&&v!=='').join(' · '),levels[r.level]||r.level||'Не проверено',r.detail,r.action,[r.src,r.date].filter(Boolean).join(' · ')]);
 sections.push(table('А. Противоречия и повторная сверка',['Раздел / вопрос','Статус','Обнаруженное основание','Следующее действие','Источник / дата'],ordered.length?checkRows(ordered):[['Автоматический контроль','Нет открытых строк в перечне','Это не означает готовность или соответствие','Сверить оригиналы специалистом','']]));
 const remaining=all.filter(r=>!['block','stale','need'].includes(r.level));
 if(remaining.length)sections.push(table('А.1. Остальные записи контроля',['Раздел / вопрос','Статус','Сведения','Действие','Источник / дата'],checkRows(remaining)));
 if(w.tasks?.length)sections.push(table('А.2. Что уточнить в первую очередь',['Группа','Вопрос','Зачем требуется','Этап'],w.tasks.map(t=>[t.group,t.title,t.reason,t.phase==='preliminary'?'До предварительного расчёта':'До сверки / РСО'])));
 const Norm=node?(()=>{try{return require('./norm72')}catch{return null}})():root.Norm72;
 const local=P().normativeSource(s);
 if(local){
  sections.push(list('Нормативы конкретного земельного участка',[local.applied?'Профиль отмечен пользователем; нормативная применимость проверяется специалистом.':'Профиль не применяется.',local.doc,local.message,'Локальный профиль относится к указанному ЗУ, а не ко всем проектам региона.']));
  if(Norm?.sheets)for(const [title,rs] of Object.entries(Norm.sheets(s,z.quick55?.selected||null)||{})){
   // Preserve the module’s exact source / calculation rows without guessing
   // which row is the header. Each cell remains a separate printable field.
   if(!Array.isArray(rs)||!rs.length)continue;
   const width=Math.max(2,...rs.filter(Array.isArray).map(r=>r.length));
   sections.push(table('Профиль ЗУ · '+title,Array.from({length:width},(_,i)=>i===0?'Показатель':'Сведения '+i),rs.filter(Array.isArray).map(r=>Array.from({length:width},(_,i)=>r[i]??''))));
  }
 }
 sections.push(table('Парковки, благоустройство и социнфраструктура · единая расчётная сводка',['Показатель','Потребность','В расчёте','Ед.','Всего мест','В ЗУ','Вне ЗУ','Статус'],sum.amenities));
 sections.push(list('Примечание к распределению парковок',['В расчёте — проектные значения либо зачтённые места на ЗУ (при местном профиле); всего мест / в ЗУ / вне ЗУ — данные ввода и арифметическое распределение. Внешние места не считаются подтверждёнными без проверки прав, размещения и доступности.','Рекомендательные гостевые места не являются самостоятельным минимумом. Сценарная оценка не заменяет фактические показатели.']));
 sections.push(table('Б. Единый реестр исходных данных',['Позиция / контур','Значение / ед.','Вид данных','Статус','Источник / подробности'],prov.rows.map(r=>[[r.group,r.label,r.scope].filter(Boolean).join(' · '),fmt(r.value,r.unit),r.kindLabel||r.kind,r.statusLabel||r.status,[r.source,r.detail].filter(Boolean).join(' · ')])));
 if(prov.disclaimer)sections.push(list('Примечание к реестру',[prov.disclaimer]));
 const sources=x=>x.sources?.map(y=>[y.doc,y.clause,y.edition,y.scope,y.value!=null?'Значение: '+clean(y.value):'',y.decision?'Отметка: '+({applies:'применяется (отметка пользователя)',excluded:'исключён (отметка пользователя)',na:'неприменимо (отметка пользователя)',candidate:'кандидат'}[y.decision]||y.decision):''].filter(Boolean).join(' · ')).join('\n')||'Не указан';
 sections.push(table('В. Матрица применимости градостроительных норм',['Показатель','Факт / предел / ед.','Статус','Примечание к проверке','Источники / записи'],matrix.map(x=>[x.name,fmt(x.fact,x.unit)+' / '+fmt(x.limit,x.unit),nstates[x.code]||'Не проверено',x.note,sources(x)])));
 sections.push(list('Ограничения толкования',['Кз — пятно застройки, делённое на площадь ЗУ × 100%. КПЗ — отношение учитываемой по применимой методике поэтажной площади к площади ЗУ. Исходные параметры и применимость конкретной нормы проверяются отдельно.','При не установленном регламенте, несопоставимой геометрии, неизвестном режиме ЗОУИТ и неподтверждённых источниках вывод о соответствии не делается. Неприменимость отдельной нормы в таблице является введённой отметкой.']));
 const fields=rs=>rs.map(f=>[f.label,K().status[f.state]||f.state,f.value,[f.source,f.review].filter(Boolean).join(' · '),f.reason]);
 sections.push(table('Г. Документы участка и комплект ГИПа',['Позиция','Статус','Сведения','Источник / сверка','Что проверить'],fields([...kit.site,...kit.documents,...kit.inputs])));
 const x=Eng().passport(s,s.gip?.normative?.quick||{});
 const profiles=s.rso32?.profiles?.length?s.rso32.profiles:[E().empty()];
 sections.push(list('Д. Инженерные сети по каждому расчётному контуру',['Ориентир концепции относится к ЖК в целом. Запрос и лимит ТУ относятся к конкретной точке / режиму; не складывайте максимумы разных вводов.','Детальные основания приведены для каждого профиля. При устаревании или отмеченной неприменимости старые расчётные значения не предъявляются как действующие.']));
 // One existing engine assessment per profile; do not reconstruct engineering formulas.
 for(const [i,profile] of profiles.entries()){
  const assess=E().assess(s,profile,x),name=(i+1)+' · '+(profile.label||'Контур');
  sections.push(table('Д. Контур '+name+' · итог по сетям',['Система','Потребность','Запрос','Лимит ТУ','Статус / основание'],E().keys.map(key=>{
   const n=Net().row(key,assess.systems[key]);return [n.title,fmt(n.calc,n.calcUnit),fmt(n.request,n.requestUnit),fmt(n.limit,n.limitUnit),[n.status,n.calcKind,n.calcLabel,n.point,n.limitRef].filter(Boolean).join(' · ')];
  })));
  for(const key of E().keys){
   const sys=assess.systems[key];
   const note=N().build(assess,key,{version:Rel().version});
   const nr=note.sections.filter(v=>v.title.startsWith('4. Расчётные строки')||v.title.startsWith('5. Нормативные ориентиры'));
   for(const v of nr)sections.push({...v,title:name+' · '+(sys.title||key)+' / '+v.title});
   const doc=kit.networks.find(n=>n.profileIndex===i&&n.key===key);
   if(doc)sections.push(table(name+' · '+doc.title+' / исходные и документы',['Позиция','Статус','Сведения','Источник / сверка','Что проверить'],fields(doc.fields)));
  }
 }
 return {summary:sum,sections};
}
function render(s){
 if(s.items)return '<section class="r65block"><h3>'+esc(s.title)+'</h3><ul>'+s.items.map(v=>'<li>'+esc(clean(v))+'</li>').join('')+'</ul></section>';
 const widths=s.head.length===5?[24,15,20,20,21]:s.head.length===4?[24,20,35,21]:s.head.map(()=>100/s.head.length);
 const rows=(s.rows||[]);
 return '<section class="r65block"><h3>'+esc(s.title)+'</h3>'+(!rows.length?'<p>Нет записей. Сверка документов остаётся необходимой.</p>':'<table><colgroup>'+widths.map(v=>'<col style="width:'+v+'%">').join('')+'</colgroup><thead><tr>'+s.head.map(v=>'<th scope="col">'+esc(v)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>i===0?'<th scope="row">'+esc(clean(v))+'</th>':'<td>'+esc(clean(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table>')+'</section>';
}
function html(s,z,o={}){
 const sum=summary(s,z),detail=o.detail===true;
 let h=P().html(s,{...z,advice:sum.advice},o);
 // Put the control outcome first in the existing passport caution note.
 // Prevent the old advice from suggesting readiness if a newer control is blocking.
 h=h.replace(/<p class="p64note">Предварительно\./,'<p class="p64note"><b>'+esc(sum.control.checks.summary)+'</b> Предварительно.');
 // The existing two-page passport is preserved; replace just its second footer.
 h=h.replace(/<footer>Полные исходные данные[^<]*<\/footer>/,'<footer>'+esc(sum.control.text)+' Подробности — приложение ГИПа. · Раздел 2 из '+(sum.investment?.entered?3:2)+' (паспорт)</footer>');
 if(!detail)return h;
 const a=appendix(s,z),date=o.date??new Date().toLocaleDateString('ru-RU');
 return h+'<article class="r65appendix"><header><b>НОВЫЙ ГОРОД · ТЭП '+esc(Rel().version)+'</b><strong>АЛЬФА-ВЕРСИЯ</strong><span>'+esc(date)+'</span></header><h1>Приложение ГИПа к итоговому паспорту</h1><p class="r65project">'+esc(s.opt?.name||'Проект без названия')+'</p><p>'+esc(disclaimer)+'</p><p>'+esc(sum.control.text)+'</p>'+a.sections.map(render).join('')+'</article>';
}
function sheets(s,z){
 const a=appendix(s,z),g=a.summary;
 const engineer=[['Приложение ГИПа. '+disclaimer],['Раздел','Показатель / позиция','Сведения 1','Сведения 2','Сведения 3','Сведения 4']];
 for(const x of a.sections){
  if(x.head){engineer.push([x.title,...x.head]);for(const r of x.rows)engineer.push([x.title,...r]);}
  else for(const i of x.items)engineer.push([x.title,i]);
 }
 return {['Итог '+Rel().version]:[['Итоговый отчёт · АЛЬФА-ВЕРСИЯ '+Rel().version],...g.meta,['Ключевое ограничение',g.executive.risk],['Экономика · условная сводка',g.executive.finance],[],['Показатель','Значение','Ед.'],...g.tep,[],['Показатель','Потребность','В расчёте','Ед.','Всего мест','В ЗУ','Вне ЗУ','Статус'],...g.amenities,[],['Система','Ориентир концепции','Расчёт','Запрос','Лимит ТУ','Статус'],...g.networks,[],['Экономический сценарий',g.investment?.name??'н/д'],['Статус',g.investment?.blocked?'Нет сопоставимых ТЭП':g.investment?.budgetStatus],['Сверка',g.investment?.stale?'Нужна повторная сверка':'Исходные отмечены'],...(g.investment?.rows||[]),['Чувствительность','Δ разницы, ₽','Предел земли, ₽'],...(g.investment?.stress||[]).map(t=>[t.label,t.delta,t.maxLand]),...(g.investment?.missing||[]).map(t=>['Нет',t]),...(g.investment?.issues||[]).map(t=>['Замечание',t])],['Обоснование '+Rel().version]:engineer};
}
function view(s,z){
 const g=summary(s,z);
 return '<section class="r65card" aria-label="Единый итоговый отчёт"><div><h2>Итоговый отчёт по участку</h2><p>'+esc(g.control.text)+' Документ не является заключением о соответствии.</p></div><div class="r65actions"><button type="button" class="primary" data-act="report65">Паспорт руководителю · PDF</button><button type="button" data-act="report65gip">Паспорт + обоснование ГИПа · PDF</button></div><p>Одна расчётная база. Краткое решение — ТЭП, сети, риски и экономика при введённых ставках. В полном отчёте к ним добавлены источники, проверка и расчётные основания по контурам.</p></section>';
}
const css=P().css+' @media print{#printReport .r65appendix{break-before:page;font-size:9pt;line-height:1.26;color:#17273b;overflow-wrap:anywhere} #printReport .r65appendix header{display:flex;justify-content:space-between;align-items:center;gap:7pt;border-bottom:1.5pt solid #851826;padding:0 0 4pt} #printReport .r65appendix header strong{color:#851826;border:1pt solid #851826;padding:2pt 5pt;font-size:10pt} #printReport .r65appendix h1{font-size:17pt;margin:6pt 0 4pt} #printReport .r65appendix .r65project{font-weight:bold;font-size:11pt} #printReport .r65appendix p{margin:4pt 0} #printReport .r65appendix .r65block{display:block;break-inside:auto;break-before:auto;break-after:auto;margin:8pt 0} #printReport .r65appendix h3{font-size:11pt;margin:5pt 0 3pt;break-after:avoid} #printReport .r65appendix table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:8pt;line-height:1.2} #printReport .r65appendix thead{display:table-header-group} #printReport .r65appendix td,#printReport .r65appendix th{padding:3pt 4pt;border:.6pt solid #c8d4dc;background:white;color:#17273b;vertical-align:top;white-space:normal!important;overflow-wrap:anywhere} #printReport .r65appendix thead th{background:#e8eff4;text-align:left} #printReport .r65appendix tbody th{font-weight:500;text-align:left} #printReport .r65appendix tr{break-inside:avoid} #printReport .r65appendix ul{margin:3pt 0;padding-left:13pt} #printReport .r65appendix li{margin:2pt 0;break-inside:avoid}}';
const api={html,css,sheets,view,summary,appendix};if(node)module.exports=api;else root.Report65=api;
})(globalThis);
