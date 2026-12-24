/* Работа с текущим ЖК. Все числа поступают из общей модели. */
(function(){
 if(!document.body||!document.querySelector('header'))return;
 const query=s=>document.querySelector(s),nav=$('auditNav'), buttons=[...nav.querySelectorAll('[data-tab]')];
 const groups=[['Проект','calc','registry','workflow','standards'],['Генплан','planning','compare','land','reverse','geometry','gipland'],['Инженерия и затраты','engineering','electric','gipeng','economic'],['Контроль','audit','norms','giprules','gipreport']];
 const titles=Object.fromEntries(buttons.map(b=>[b.dataset.tab,b.textContent]));
 const jump=(id,label)=>'<button data-go="'+id+'">'+label+'</button>';
 nav.innerHTML='<div class="rail"><button id="sections" aria-expanded="false" aria-controls="catalog"><i></i>Разделы</button>'+jump('calc','Расчёт ТЭП')+jump('land','Баланс ЗУ')+jump('audit','Аудит')+jump('gipeng','Инженерный паспорт')+jump('registry','Реестр ЖК')+'<button id="currentPane" title="Вернуться к сводке ЖК"></button><button id="fastExcel">Excel ↓</button><button id="fastPdf">PDF</button></div><div id="catalog" hidden></div>';
 for(const [name,...ids] of groups){
  let g=document.createElement('div');g.innerHTML='<strong>'+name+'</strong>';
  ids.forEach(id=>g.appendChild(buttons.find(b=>b.dataset.tab===id)));
  $('catalog').appendChild(g)
 }
 function menu(open){$('catalog').hidden=!open;$('sections').setAttribute('aria-expanded',String(open))}
 $('sections').onclick=()=>menu($('catalog').hidden);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('catalog').hidden){menu(false);$('sections').focus()}});
 document.addEventListener('click',e=>{if(!nav.contains(e.target))menu(false);let dest=e.target.dataset.go;if(dest)AuditUI.go(dest)});
 $('currentPane').onclick=()=>AuditUI.go('calc');
 $('fastExcel').onclick=()=>$(document.body.dataset.pane==='gipeng'?'eng22Export':'auditExport').click();
 $('fastPdf').onclick=()=>document.body.dataset.pane==='compare'?query('[data-print="compare"]').click():document.body.dataset.pane==='gipeng'?query('[data-print="passport"]').click():$('print').click();
 $('fastPdf').title='Печать сводки текущего ЖК';
 $('fastExcel').title='Отчёт по текущему ЖК с данными для восстановления';
 const options=$('options').closest('.panel'),summary=$('kpis').closest('.panel'),editor=query('.layout'),scenario=$('scenarioPanel');
 options.id='projectForm';summary.id='projectSummary';editor.id='editor';
 summary.querySelector('h2').id='projectTitle';
 summary.querySelector('.top').insertAdjacentHTML('beforeend','<small id="plotInfo"></small>');
 options.before(summary);
 editor.after(scenario);
 function fold(id,title,nodes){
  const d=document.createElement('details');d.id=id;d.innerHTML='<summary>'+title+'</summary>';nodes[0].before(d);nodes.forEach(n=>d.appendChild(n));return d
 }
 fold('byHouse','Показатели по домам и методика итога',[$('summaryTable'),$('balanceNote')]);
 fold('reference','Редакция норм и ограничения',[$('regionNotice')]);
 const extra=fold('scenarioMore','Сравнить варианты парковки',Array.from(scenario.children));
 extra.querySelector('h2').closest('.top').remove();
 $('kpis').insertAdjacentHTML('afterend','<div id="nextStep" aria-live="polite"></div><div id="guide" class="noPrint"><button data-go="gipeng" id="p23jump">Инженерный паспорт →</button><button data-focus="editor">Дома и парковки</button><button data-focus="results">Норма и проект</button><button data-focus="scenarioMore" id="toScenario">Сценарии</button><button data-focus="formulas">Формулы</button><button id="jumpAudit">Аудит</button></div>');
 $('demo').textContent='Учебный пример';$('reset').textContent='Новый ЖК';$('save').textContent='CSV';$('print').textContent='Печать сводки';
 options.querySelector('.hint').textContent='Для обычных МКД. Оставьте поле пустым, если нет данных. Введите 0, если величина равна нулю.';
 $('auditCounts').insertAdjacentHTML('afterend','<div id="filters" class="noPrint"></div>');
 $('auditTable').insertAdjacentHTML('afterend','<p id="auditEmpty" class="hint" hidden>По этому фильтру строк нет. Выберите «Все проверки».</p>');
 $('auditTable').closest('section').querySelector('.hint').textContent='Знак минус показывает отклонение от расчётного ориентира. Строки общего итога и составляющих пересекаются. Складывать их нельзя. Применимость оснований проверяет ГИП.';
 $('regionHeader').insertAdjacentHTML('afterend','<p id="headerProject"></p>');
 let filterValue='all';
 function match(r){return filterValue==='all'||filterValue===r.status}
 function filter(z){
  $('filters').innerHTML=[['all','Все проверки'],['fail','Отклонения'],['pending','Нет данных'],['conditional','Ориентир · требуется сверка']].map(([key,title])=>'<button aria-pressed="'+(key===filterValue)+'" data-filter="'+key+'">'+title+' · '+(key==='all'?z.rows.length:z.counts[key]||0)+'</button>').join('');
  $('auditEmpty').hidden=z.rows.some(match)
 }
 $('filters').onclick=e=>{if(e.target.dataset.filter){filterValue=e.target.dataset.filter;AuditUI.refresh();query('[data-filter="'+filterValue+'"]').focus()}};
 $('jumpAudit').onclick=()=>{filterValue=AuditEngine.audit(state).counts.fail?'fail':'all';AuditUI.go('audit')};
 const exportPanel=$('auditExport').closest('section');
 if(exportPanel)$('auditModules').appendChild(exportPanel);
 function tidy(){
  const pane=document.body.dataset.pane;
  if(!pane)return;
  for(const field of document.querySelectorAll('[data-module="'+pane+'"] input[type="text"]')){
   if(document.activeElement!==field&&field.clientWidth&&field.scrollWidth>field.clientWidth+3&&!field.dataset.part){
    const t=document.createElement('textarea');
    for(const a of field.attributes)if(!['value','type','style'].includes(a.name))t.setAttribute(a.name,a.value);
    t.value=field.value;t.rows=2;field.replaceWith(t)
   }
  }
  for(const t of document.querySelectorAll('[data-module="'+pane+'"] textarea')){t.style.height='auto';t.style.height=(t.scrollHeight+6)+'px'}
  if(innerWidth<760)for(const tb of document.querySelectorAll('[data-module="'+pane+'"] table')){
   if(!tb.tHead||!tb.tBodies[0]||tb.closest('#auditTable,#landResult,#potResult')||tb.classList.contains('e75table')||pane==='calc'||tb.classList.contains('cards18')||pane!=='planning'&&pane!=='gipreport'&&tb.scrollWidth<=tb.parentElement.clientWidth+2&&tb.tHead.rows[0].cells.length<5)continue;
   const cols=Array.from(tb.tHead.rows[0].cells,x=>x.textContent);
   for(const tr of tb.tBodies[0].rows)for(const td of tr.cells)td.dataset.caption=cols[td.cellIndex]||'';
   tb.classList.add('cards18')
  }
 }
 let frame;
 function queueLayout(){cancelAnimationFrame(frame);frame=requestAnimationFrame(tidy)}
 window.addEventListener('resize',queueLayout);
 document.addEventListener('input',e=>{if(e.target.tagName==='TEXTAREA'){e.target.style.height='auto';e.target.style.height=(e.target.scrollHeight+6)+'px'}else if(e.target.type==='text')e.target.title=e.target.value});
 new MutationObserver(queueLayout).observe($('auditModules'),{childList:true,subtree:true});
 function navigate(key){
  queueLayout();
  menu(false);$('currentPane').textContent=titles[key];
  document.body.dataset.pane=key;
  $('fastExcel').title=key==='gipeng'?'Предварительный инженерный паспорт':'Отчёт по текущему ЖК с данными для восстановления';
  $('fastPdf').title=key==='compare'?'Печать сравнения':key==='gipeng'?'Печать инженерного паспорта':'Печать сводки текущего ЖК';
  for(const b of nav.querySelectorAll('[data-go],[data-tab]')){const active=(b.dataset.go||b.dataset.tab)===key;b.setAttribute('aria-current',active?'page':'false')}
  if(key!=='audit')filterValue='all';
  update()
 }
 const choose=(key,i)=>query('[data-part="house"][data-i="'+i+'"][data-key="'+key+'"]');
 const shared=key=>query('[data-part="shared"][data-key="'+key+'"]');
 function targetFor(key,i){
  if(key==='mix')return query('[data-part="mix"][data-i="'+i+'"]');
  return i==null?(shared(key)||choose(key,0)):choose(key,i)
 }
 function focus(el){
  if(!el)return;
  for(let n=el;n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;
  if(el.tagName==='DETAILS')el.open=true;
  el.scrollIntoView({block:el.matches('input,select')?'center':'start'});
  if(!el.matches('input,select,button'))el.tabIndex=-1;
  el.focus({preventScroll:true})
 }
 let nextTarget;
 $('guide').onclick=e=>{let key=e.target.dataset.focus;if(key)focus($(key==='formulas'?(R.tver(opt())?'sources':'regionalSources'):key))};
 $('nextStep').onclick=e=>{if(e.target.closest('button'))focus(nextTarget)};
 function update(){
  const o=opt(),t=M.aggregate(state.houses,M.options(state,o),state.shared,state.audit),{v,c,vs,cs,gaps,checks}=t;
  const place=R.profile(o).city,scope=o.scope==='shared'?'Общий ЗУ':'Отдельные ЗУ';
  $('projectTitle').textContent=o.name||'Укажите название ЖК';
  $('plotInfo').textContent=place+'   /   '+scope+'   /   Домов · '+vs.length;
  $('headerProject').textContent=place+'   /   '+(o.name||'Без названия')+'   /   '+scope+'   /   '+$('stageTag').textContent;
  $('toScenario').hidden=!R.tver(o);
  const a=AuditEngine.audit(state),errors=a.counts.fail||0;
  $('jumpAudit').textContent=errors?'Отклонения · '+errors:'Все проверки';
  $('jumpAudit').className=errors?'attention':'';
  let msg='',action='Заполнить',level='',el;
  const invalid=query('#projectForm input:invalid,#editor input:invalid');
  const incomplete=cs.findIndex(x=>!x.valid);
  $('byHouse').querySelector('summary').textContent='Показатели по домам и методика итога';
  if($('byHouse').dataset.size!==String(vs.length)){$('byHouse').open=vs.length>1&&innerWidth>1150;$('byHouse').dataset.size=String(vs.length)}
  document.querySelectorAll('#landFields input').forEach(input=>{const val=({building:v.footprint,green:v.green,kids:v.kids,sport:v.sport,rest:v.rest,utility:v.utility})[input.dataset.key];input.placeholder=val==null?'Нет данных':'Из ТЭП · '+fmt(val,2)});

  const plotMissing=o.scope==='shared'?!v.land:vs.some(x=>!x.land);
  let miss=checks.find(x=>x.diff==null);
  const prefix=x=>x.plot?x.plot+' · ':'';
  if(invalid){msg='Проверьте поле «'+(invalid.closest('label')?.querySelector('span')?.textContent||invalid.getAttribute('aria-label')||'Количество')+'»';el=invalid;level='warn';action='Исправить'}
  else if(t.issues.some(x=>x.startsWith('Территория изменилась'))){msg=t.issues[0];el=$('results');action='Подробнее';level='warn'}
  else if(incomplete>=0){
    let h=vs[incomplete],idx=incomplete,q=state.houses[idx].method==='mix',useQ=o.region==='cherepovets'||o.region==='saratov'&&o.stage==='pd'&&o.sarMode!=='dpt'||o.region==='vladimir'&&o.vMode!=='krt';
    let key=useQ&&!h.apartments?'apartments':(o.region==='saratov'&&o.sarBase==='people'&&!useQ||o.region==='vladimir')&&o.popMode!=='estimate'?'population':!h.area?'area':'apartments';
    if(useQ&&o.region==='vladimir'&&h.apartments&&o.popMode==='estimate')key='area';
    if(q&&key!=='population')key='mix';
    el=targetFor(key,idx);msg=h.name+' · '+({mix:'Заполните квартирографию',apartments:'Укажите количество квартир',population:'Укажите население по ТЭП',area:'Укажите площадь квартир без летних помещений'}[key])
  }else if(gaps.length){
    const first=gaps.find(x=>!['Всего по жилью','Постоянные'].includes(x.label))||gaps[0];
    msg=prefix(first)+first.label+' · не хватает '+fmt(-first.diff)+' м/м ('+fmt(first.actual)+' из '+fmt(first.need)+')';
    el=targetFor(first.key,first.index);if(first.index==null&&shared(first.key)&&!shared(first.key).value&&vs.length===1)el=choose(first.key,0)||el;action='К полю';level='warn'
  }else if(t.issues.length){
    msg=t.issues[0];el=$('results');action='Подробнее';level='warn'
  }else if(plotMissing){
    msg='Укажите площадь участка в м²';el=targetFor('land',o.scope==='shared'?null:vs.findIndex(x=>!x.land))
  }else if(miss){
    msg=prefix(miss)+(v.unclassified!=null&&c.project==null?'По ТЭП '+fmt(v.unclassified)+' м/м без разбивки. ':'')+'Заполните проект · '+(labels[miss.key]||miss.label).toLowerCase();
    el=targetFor(miss.key,miss.index);if(miss.index==null&&vs.length===1&&!shared(miss.key)?.value)el=choose(miss.key,0)||el
  }else{msg='По введённым категориям парковки дефицита нет. Проверьте основания и размещение на генплане.';level='fine'}
  nextTarget=el;
  const info=(R.tver(o)&&o.reduction==='confirmed'?'Сценарий −20% · ':'')+'Предварительный расчёт. Применимость норм требует проверки.';
  const detail=gaps.length>1?'<details><summary>Все отклонения по парковкам · '+gaps.length+'</summary>'+gaps.map(x=>'<div>'+esc(prefix(x)+x.label)+' · −'+fmt(-x.diff)+' м/м</div>').join('')+'<small>Отклонения могут относиться к одним и тем же местам.</small></details>':'';
  const content='<div class="signal '+level+'"><div><strong>'+esc(msg)+'</strong><small>'+esc(info)+'</small></div>'+(el?'<button>'+action+' →</button>':'')+'</div>'+detail;
  if($('nextStep').innerHTML!==content)$('nextStep').innerHTML=content;
 }
 window.Desk={update,filter,match,navigate};
 navigate('calc');AuditUI.refresh();
})();
