(function(root){
'use strict';
const node=typeof module==='object',dep=(file,global)=>node?require('./'+file):root[global];
const R=()=>dep('readiness53-engine','Readiness53'), V=()=>dep('review34-engine','Review34'), P=()=>dep('planning-engine','PlanningEngine'), D=()=>dep('land-doc-engine','LandDocs'), E=()=>dep('engineering-engine','Engineering19'), N=()=>dep('rso-engine','RSOEngine'), C=()=>dep('concept63','Concept63');
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text=v=>String(v??'').trim(),known=v=>!!text(v)&&!V().unknown52(v);
const labels={block:'Противоречие / блокировка',stale:'Устарела отметка / перенос',need:'Нужны данные / сверка',note:'Предварительно',record:'Отметка специалиста',na:'Не применяется по основанию'};
const isOpen=r=>['block','stale','need'].includes(r.level);
const order={block:0,stale:1,need:2,note:3,record:4,na:5};
const normZone=x=>text(x).toUpperCase().replace(/[-‐‑–—\s.]/g,'').replace(/Ё/g,'Е');
const equal=(a,b)=>String(a??'')===String(b??'');
const fmt=x=>Number.isFinite(x)?x.toLocaleString('ru-RU',{maximumFractionDigits:4}):'не определено';
const regClass=v=>v===D().NOT_SET?'notset':/^(?:(?:градостроительный\s+)?регламент\s+)?(?:установлен|действует|утвержд[ёе]н|подтвержд[её]н|определ[её]н)[.]?$/i.test(text(v))?'set':null;
const baseRow=(group,key,label,level,detail,action,jump,src='',date='')=>({group,key,label,level,detail,action,jump,src,date});
function assess(s){
 const ready=R().inspect(s),d=P().study(s),x=E().passport(s,s.gip?.normative?.quick||{}),g=s.gip?.land||{},p=s.planning?.site?.demo?{}:s.planning?.site||{},rows=[],keys=new Set();
 const add=r=>{if(!keys.has(r.key)){keys.add(r.key);rows.push(r)}};
 const issue=(...args)=>add(baseRow(...args));
 const land='ГПЗУ / ПЗЗ и границы',tep='ТЭП и сценарий',net='Нагрузки / ТУ';
 if(d.z?.error?.includes('коэффициент парковок жилья'))issue(tep,'parking-coefficient','Коэффициент парковок жилья','block',d.z.error,'Очистить коэффициент либо задать положительное значение.','plot');
 if(s.import27){
  const trace=P().excelTrace(s);
  if(trace.status!=='accepted')issue(tep,'excel-trace','Привязка снимка Excel',trace.status==='stale'?'stale':'need',trace.source,'Сопоставить импорт с текущим объектом и исходным файлом.','calc');
 }
 // Reuse canonical readiness results; do not infer compliance or manufacture checks.
 for(const row of ready.rows){
  const r={...row,src:row.src||'',date:row.date||''};
  if(r.key.startsWith('rso:')){const [,index,network]=r.key.split(':');r.profile=Number(index);r.network=network;}
  add(r);
 }
 // Structural discrepancy between the two data-entry panels, not a normative interpretation.
 if(known(g.zone)&&known(p.zone)&&normZone(g.zone)!==normZone(p.zone))
  issue(land,'zone-conflict','Территориальная зона','block','Паспорт участка: '+g.zone+'; концепция: '+p.zone+'. Не выбирать автоматически ни одну зону.','Сверить ГПЗУ, карту ПЗЗ и участок.','gipland',[g.gpzu,g.pzz].filter(Boolean).join(' · '));
 else if(!known(g.zone)||!known(p.zone))
  issue(land,'zone-missing','Территориальная зона','need','Зона не указана в одном или обоих разделах; автоматический профиль не является документом.','Сверить зону и её передачу.','gipland');
 if(regClass(g.regStatus)&&regClass(p.regStatus)&&regClass(g.regStatus)!==regClass(p.regStatus))
  issue(land,'reg-conflict','Статус регламента','block','Паспорт: '+g.regStatus+'; концепция: '+p.regStatus+'. Подбор не является правом застройки.','Сверить статус по документу.','gipland',g.gpzu||g.pzz);
 if(known(p.vri)&&known(g.vriText)&&text(p.vri).toLowerCase()!==text(g.vriText).toLowerCase())
  issue(land,'vri-text','Формулировки ВРИ','need','Тексты ВРИ в концепции и паспорте различаются. Это повод для проверки, а не утверждение о юридическом конфликте.','Сверить вид разрешённого использования и применимость МКД.','gipland',g.gpzu||g.pzz);
 // Document provenance is evidence only for the accepted value and the accepted cadastral scope.
 const transferFields={land:'land',minArea:'minArea',maxArea:'maxArea',maxKz:'kz',maxKpd:'kpd',maxHeight:'height',maxFloors:'floors',cad:'cad',address:'address',zone:'zone',vriText:'vri',regStatus:'regStatus',floorTable:'floorTable'};
 for(const [key,a] of Object.entries(g.provenance||{})){
  if(!a||!Object.hasOwn(D().fields,key))continue;
  const title=D().fields[key],src=(a.sources||[]).map(r=>[r.file,r.page?'стр. '+r.page:''].filter(Boolean).join(' · ')).join(' | ');
  if(D().stale(g,a)||D().contextError(s,a.parcel)||a.parcel&&s.opt?.scope==='separate'){
   issue(land,'prov:'+key,title+' · привязка импорта','stale','Принятое значение относится к прежнему либо неподтверждённому кадастровому контуру.','Сверить номер и заново принять данные документа.','gipland',src,a.acceptedAt);continue;
  }
  if(!equal(g[key],a.value)){
   issue(land,'prov:'+key,title+' · изменение после импорта','need','В документе принято «'+text(a.value)+'», сейчас в паспорте «'+text(g[key])+'». Ручное изменение не подтверждено прежним источником.','Сверить основание изменения, при необходимости повторить импорт.','gipland',src,a.acceptedAt);continue;
  }
  const field=transferFields[key];
  if(field&&s.opt?.scope==='shared'&&!s.planning?.site?.demo&&known(g[key])&&known(p[field])&&!equal(g[key],p[field])){
   // Different value is a conflict only for comparable identity/area/table/status; limits may have stricter applied sources.
   const block=['cad','land','zone','regStatus','floorTable'].includes(key);
   const equivalent=key==='land'?V().num(g[key])!==null&&V().num(p[field])!==null&&Math.abs(V().num(g[key])-V().num(p[field]))<=.01:key==='zone'?normZone(g[key])===normZone(p[field]):key==='regStatus'?regClass(g[key])&&regClass(g[key])===regClass(p[field]):false;
   if(!equivalent)issue(land,'prov-transfer:'+key,title+' · передача в концепцию',block?'block':'need','Значение в паспорте и концепции не совпадает. Допустимо другое ограничение только с отдельным основанием.','Сверить документ и значение в расчётном разделе.','plot',src,a.acceptedAt);
  }
 }
 // Floors must be exact; never infer or extrapolate a row.
 if(text(g.floorTable)||text(p.floorTable)){
  const gTable=D().floorLimits(g.floorTable),pTable=D().floorLimits(p.floorTable),anyBad=!!text(g.floorTable)&&!gTable.length||!!text(p.floorTable)&&!pTable.length;
  if(anyBad)issue(land,'floor-invalid','Таблица КЗ / КПЗ','block','Одна из внесённых таблиц не прошла проверку формата и строк.','Сверить оригинал документа.','gipland',g.gpzu);
  else if(gTable.length&&pTable.length&&V().stamp(gTable)!==V().stamp(pTable))
   issue(land,'floor-conflict','Таблица КЗ / КПЗ','block','Строки по этажности в паспорте и концепции расходятся.','Сверить все строки одного применимого ГПЗУ.','gipland',g.gpzu);
  else {
   const table=gTable.length?gTable:pTable, activeTable=D().floorLimits(d.site?.floorTable),floors=d.concept?(d.selected?[d.selected.fl]:[]):(s.houses||[]).map(r=>V().num(r.floors));
   if(!activeTable.length)issue(land,'floor-transfer','Применимость таблицы КЗ / КПЗ','need','Таблица есть, но не принята текущим расчётным контуром. Привязка документа обязательна.','Сверить кадастр, источник и передачу таблицы.','gipland',g.gpzu);
   if(!floors.length||floors.some(f=>!Number.isSafeInteger(f)||f<=0))issue(tep,'floor-unknown','Этажность для таблицы ГПЗУ','need','Не задана точная этажность выбранного сценария или всех зданий.','Уточнить этажность; не подставлять соседнюю строку.','calc');
   else if(floors.some(f=>!table.some(r=>r.floor===f)))issue(tep,'floor-row','Строка для этажности','block','В таблице отсутствуют строки: '+[...new Set(floors.filter(f=>!table.some(r=>r.floor===f)))].join(', ')+' эт.','Получить применимые ограничения именно для этой этажности; не интерполировать.','plot',g.gpzu);
   else if(new Set(floors).size>1||!d.concept)
    issue(tep,'floor-mixed','Применение строк КЗ / КПЗ к фактическим ТЭП','need','Для фактических ТЭП нельзя автоматически применять одну общую строку таблицы. Для разной этажности нужна отдельная методика.','Проверить здания, секции и расчётные контуры.','plot',g.gpzu);
  }
 }
 // Explicit invalidation for recorded norm evidence bound to a previous context.
 for(const [i,r] of (s.review34?.sources||[]).entries()){
  if(['applies','excluded','na'].includes(r.decision)&&r.context!==V().context(s))
   issue(land,'norm-record:'+i,(V().defs[r.key]?.[0]||r.key)+' · привязка основания','stale','Отметка о применимости или исключении относится к прежнему контексту участка.','Открыть нормативную матрицу и повторить сверку.','plot',[r.doc,r.edition,r.clause].filter(Boolean).join(' · '));
 }
 if(V().stop51(s))issue(land,'reg-stop','Возможность оценки застройки','block',V().stop51(s),'Сначала разрешить вопрос участка и нормативного основания.','plot',g.gpzu||g.pzz);
 if(d.concept)issue(tep,'tep-concept','Исходная база ТЭП','need','Выбран условный вариант. Его ТЭП и инженерные ориентиры не являются подтверждённым проектом.','Внести фактическую ведомость либо сохранить сценарий для предварительной оценки.','calc');
 if(s.planning?.optimization49&&/группировка отозвана/.test(x.source||''))
   issue(tep,'opt-stale','Подбор и группировка ЭОМ','stale','Исходные ТЭП или контур подбора изменились. Прежняя группировка не применяется.','Повторить подбор либо подтвердить реальную схему вводов.','opt49');
 // Concept assumptions use their own existing signatures, separate from actual connection calculations.
 if(s.concept63){
  const profiles=s.rso32?.profiles||[],active=profiles[s.rso32?.active||0]||N().empty(),z=C().assess(s,active,x),saved=s.concept63;
  if(saved.siteStamp!==z.stamp)issue(tep,'estimate-site','Допущения инженерной концепции','stale','Изменены участок, регион или площадь. Прежние допущения не применяются.','Повторить ввод и проверку общих допущений.','eng');
  else if(saved.fireStamp!==z.fireStamp&&Object.keys(saved.values||{}).some(k=>k.startsWith('fire')))
   issue(tep,'estimate-fire','Пожарная вода · параметры концепции','stale','Изменён сценарий (квартиры, площади, этажность, население или таблица). Ранее введённые параметры пожарной воды не применяются.','Уточнить параметры конкретного здания заново.','eng');
 }
 // Readiness alone may describe a calculation as recorded without a documented TU. Make this distinction explicit.
 const profiles=s.rso32?.profiles?.length?s.rso32.profiles:[N().empty()];
 for(const [i,profile] of profiles.entries()){
  const a=N().assess(s,profile,x),scope=profile.label||'Контур '+(i+1),nrow=(k,suffix,label,level,detail,action,src='')=>add({...baseRow(net,'net:'+i+':'+k+':'+suffix,scope+' · '+label,level,detail,action,'eng',src),network:k,profile:i});
  // Scope and duplicates are not inferred solely from labels. Do not equate requests from different inlets.
  if(known(profile.cad)&&ready.contour.one&&profile.scope==='project'&&V().cad(profile.cad).length===1&&V().cad(profile.cad)[0]!==ready.contour.one)
   nrow('','cad','Кадастровая привязка РСО','block','Профиль РСО относится к другому кадастровому номеру: '+profile.cad+'.','Сверить границу подключения; не переносить нагрузки.');
  for(const key of N().keys){
   const sys=a.systems[key],c=sys.c||{},title=sys.title||key,src=[c.org,c.point,c.tuRef,c.basis].filter(Boolean).join(' · ');
   if(sys.transferStale||c.stamp34&&sys.review.startsWith('Основание изменилось'))
    nrow(key,'stamp',title+' · актуальность оснований','stale','Сохранённая отметка расчёта или перенос нагрузки относится к прежним исходным данным. Значение может быть сохранено для истории, но подтверждение отозвано.','Проверить расчёт и точку; повторно подтвердить актуальное основание.',src);
   if(key==='water'&&c.mixConfirmed56==='yes'&&c.mixStamp56!==N().mixStamp(s,profile))
    nrow(key,'mix',title+' · состав групп','stale','Изменены исходные данные или состав потребителей ВК. Отметка состава требует новой сверки.','Повторить сверку групп и численности.',src);
   if(key==='heat'&&(N().heatClimateStale(s,profile,c)||N().heatRateStale(s,profile,c)))
    nrow(key,'climate',title+' · климат и удельный показатель','stale','Изменились исходные параметры климатической или удельной характеристики; её прежняя отметка неприменима.','Повторно выбрать климатическую станцию, этажность и источник коэффициента.',src);
   if(key==='gas'&&c.gasHeatStamp56&&c.gasHeatStamp56!==N().gasHeatStamp(profile,a.systems.heat))
    nrow(key,'gas-copy',title+' · перенос тепловой нагрузки','stale','Тепловой расчёт изменился после переноса. Газовую оценку необходимо пересчитать.','Повторить перенос или ввести независимый расчёт газа.',src);
   if(c.mode!=='na'||sys.schemeConflict){
    if(!Number.isFinite(sys.compared?.limit)||!known(c.tuRef))
     nrow(key,'tu',title+' · документированный лимит ТУ','need','Лимит ТУ не подтверждён. '+(sys.tuIssue66?sys.tuIssue66+' ':'')+(Number.isFinite(V().num(c.tu))?'Введено число '+fmt(V().num(c.tu))+' без достаточного основания; ':'')+'Не считать его нулём или доступным резервом.','Ввести документ, границу и лимит либо оставить статус неподтверждённым.',src);
   }
  }
 }
 rows.sort((a,b)=>order[a.level]-order[b.level]);
 const counts=Object.fromEntries(Object.keys(labels).map(k=>[k,rows.filter(r=>r.level===k).length]));
 const open=rows.filter(isOpen);
 return {rows,open,counts,labels,summary:counts.block?'Есть блокирующие вопросы; решение требует сверки.':counts.stale?'Есть устаревшие подтверждения; пересверить до использования.':counts.need?'Есть недостающие данные; разрешена только предварительная оценка.':'По рассмотренным признакам открытых вопросов нет; специалист проверяет применимость и документы.',mode:ready.mode};
}
function go(r,s){
 if(r.profile!=null&&r.profile!==(s.rso32?.active||0))
  return '<button type="button" data-act="go-gipeng">Выбрать этот контур →</button>';
 if(r.network){
  const step=r.key.endsWith(':tu')?'request':'calc';
  return '<button type="button" data-rso-open="'+h(r.network)+'" data-rso-step="'+step+'">'+(step==='request'?'Открыть ТУ':'Открыть расчёт')+' →</button>';
 }
 return '<button type="button" data-act="go-'+h(r.jump||'ready53')+'">Открыть раздел →</button>';
}
function line(r,s){return '<li><div><span class="i65tag '+h(r.level)+'">'+h(labels[r.level])+'</span><b>'+h(r.label)+'</b><p>'+h(r.detail)+'</p><small>'+h(r.action)+(r.src?' · Источник: '+h(r.src):'')+'</small></div>'+go(r,s)+'</li>'}
function view(s,{compact=true}={}){
 const a=assess(s),top=a.open[0],items=a.rows.filter(isOpen);
 return '<section id="integrity65" class="i65" aria-label="Достоверность и актуальность"><div class="i65head"><div><h2>Достоверность и актуальность</h2><p>'+h(a.summary)+'</p></div><div class="i65stats">'+['block','stale','need'].map(k=>'<span class="i65tag '+k+'">'+h(labels[k])+': '+a.counts[k]+'</span>').join('')+'<button type="button" data-act="provenance65">Реестр исходных данных</button></div></div>'+
 (top?'<ul class="i65top">'+line(top,s)+'</ul>':'')+'<details '+(compact?'':'open')+'><summary>Все замечания ('+items.length+') и основания</summary>'+(items.length?'<ul>'+items.map(r=>line(r,s)).join('')+'</ul>':'<p>Нет открытых вопросов по рассмотренным признакам.</p>')+
 '<details><summary>Другие строки контроля ('+(a.rows.length-items.length)+')</summary><ul>'+a.rows.filter(r=>!isOpen(r)).map(r=>line(r,s)).join('')+'</ul></details></details><small>Это контроль данных, не нормативное заключение и не допуск к заявке РСО. Значения и формулы не изменяются.</small></section>';
}
function sheets(s){const a=assess(s);return {'Контроль 0.67.1':[['Контроль актуальности и противоречий',s.opt?.name||'ЖК'],['Статус',a.summary],['Режим',a.mode],['Примечание','Контроль исходных данных; не экспертиза и не разрешение на подачу РСО.'],['Раздел','Позиция','Статус','Результат / пробел','Что сделать','Источник','Дата'],...a.rows.map(r=>[r.group,r.label,labels[r.level],r.detail,r.action,r.src||'',r.date||''])]}}
const api={assess,view,sheets,labels};if(node)module.exports=api;else root.Integrity65=api;
})(typeof window==='undefined'?globalThis:window);
