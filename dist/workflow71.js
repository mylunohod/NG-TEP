/* Рабочий маршрут и единый список уточнений — представление Readiness53, без собственного реестра. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(()=>require('./readiness53-engine.js'));
 else root.Workflow71=factory(()=>root.Readiness53);
})(globalThis,function(engine){
 'use strict';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const LEVELS=Object.freeze({block:'Блокирует',stale:'Пересверить',need:'Нужны данные'});
 const rank={block:0,stale:1,need:2};
 const steps=Object.freeze([
  {id:'ids',title:'Исходные данные',go:'gipland',groups:['Документы']},
  {id:'land',title:'Участок и нормы',go:'plot',groups:['Участок','Нормативы']},
  {id:'tep',title:'ТЭП',go:'calc',groups:['ТЭП']},
  {id:'network',title:'Сети и ТУ',go:'eng',groups:['Сети и ТУ']},
  {id:'release',title:'Проверка и выпуск',go:'ready53',groups:[]}
 ]);
 const keys=['power','water','sewer','heat','rain','fire','gas','tel'];
 const open=x=>Object.hasOwn(LEVELS,x?.level);
 const str=(v,f='')=>typeof v==='string'&&v.trim()?v.trim():f;
 function summarize(a){
  if(!a||!Array.isArray(a.rows)||!Array.isArray(a.open)||!a.counts)throw Error('Не получен список проверок.');
  const selection=a.rows.filter(open);
  if(a.rows.some(x=>!x||!['block','stale','need','record','note','na'].includes(x.level)||typeof x.key!=='string')||
     new Set(a.rows.map(x=>x.key)).size!==a.rows.length||selection.length!==a.open.length||
     selection.some((x,i)=>x.key!==a.open[i]?.key||x.level!==a.open[i]?.level)||
     Object.keys(LEVELS).some(k=>a.counts[k]!==selection.filter(x=>x.level===k).length))throw Error('Статусы или состав проверок не совпадают.');
  const sort=rows=>rows.map((r,i)=>({r,i})).sort((a,b)=>rank[a.r.level]-rank[b.r.level]||a.i-b.i).map(x=>x.r);
  const items=sort(selection);
  const groups=steps.slice(0,4).map(s=>({...s,rows:items.filter(r=>s.groups.includes(r.group)),total:a.rows.filter(r=>s.groups.includes(r.group)).length}));
  const ungrouped=items.filter(r=>!groups.some(g=>g.rows.includes(r)));
  if(ungrouped.length)groups.push({id:'other',title:'Прочие вопросы',go:'ready53',rows:ungrouped,total:ungrouped.length});
  return {total:a.rows.length,items,groups,counts:{block:a.counts.block,stale:a.counts.stale,need:a.counts.need},next:items[0]||null};
 }
 const goButton=(route,title)=>'<button type="button" class="w71-btn" data-act="pro-go-'+esc(route)+'">'+esc(title)+'</button>';
 function taskButton(key,title='Перейти к уточнению'){return '<button type="button" class="w71-btn" data-act="w71-task" data-task71="'+esc(key)+'">'+esc(title)+'</button>'}
 const badge=r=>'<span class="w71-badge w71-'+r.level+'">'+LEVELS[r.level]+'</span>';
 function task(r,{short=false}={}){
  return '<li class="w71-task"><div class="w71-task-content"><div class="w71-task-head">'+badge(r)+'<span>'+esc(r.group)+'</span></div><b>'+esc(str(r.label,'Уточнить позицию'))+'</b>'+
   '<p>'+esc(str(r.detail,'Нужно сверить данные.'))+'</p>'+(!short?'<p class="w71-action"><b>Что сделать:</b> '+esc(str(r.action,'Уточнить исходные документы и расчётный контур.'))+'</p>':'')+
   '<small>Кому: '+esc(str(r.owner,'ГИП — определить ответственного'))+'</small></div>'+taskButton(r.key)+'</li>';
 }
 function taskList(x,manager){
  const has=x.items.length>0;
  if(!x.total)return '<p class="w71-help">Проверки не сформированы. Нет оснований считать вопросы закрытыми.</p>';
  if(!has)return '<p class="w71-help">В действующем списке нет открытых вопросов. Это не заключение о соответствии и не разрешение на подачу в РСО.</p>';
  const list=x.groups.filter(g=>g.rows.length).map(g=>'<details class="w71-group"><summary><span>'+esc(g.title)+'</span><span class="w71-count">'+g.rows.length+'</span></summary><ol>'+g.rows.map(r=>task(r,{short:manager})).join('')+'</ol></details>').join('');
  return '<details class="w71-list" '+(manager?'':'open')+'><summary><span>Все открытые вопросы</span><strong>'+x.items.length+' из '+x.total+'</strong></summary><p class="w71-help">Список обновляется по существующим проверкам. Отметки, источники и полный реестр сохраняются в разделе готовности.</p>'+list+'</details>';
 }
 function viewSummary(a,{mode='engineer',compact=false}={}){
  const x=summarize(a),manager=mode==='manager';
  if(compact)return '<section class="workflow71 w71-compact" aria-label="Что необходимо уточнить"><div><h2>Что необходимо уточнить</h2><p>'+(!x.total?'Список пока не сформирован.':x.items.length?x.items.length+' открытых вопросов · '+x.counts.block+' блокирующих':'Открытых вопросов в списке нет; это не подтверждение соответствия.')+'</p></div><button type="button" class="w71-btn" data-act="go-ready53">Открыть список</button></section>';
  return '<section class="workflow71" id="workflow71" aria-labelledby="w71title"><div class="w71-heading"><div><h2 id="w71title">'+(manager?'Единый список уточнений':'Рабочий маршрут ГИПа')+'</h2><p>'+(!x.total?'Проверки не сформированы.':x.items.length?x.items.length+' открытых из '+x.total+' · '+x.counts.block+' блокирует · '+x.counts.stale+' пересверить · '+x.counts.need+' уточнить':'Открытых вопросов в списке нет. Проверки не являются экспертизой.')+'</p></div>'+(!manager?goButton('ready53','Полная готовность / выгрузка'):'')+'</div>'+
  (!manager?'<nav class="w71-steps" aria-label="Этапы работы">'+steps.map((s,i)=>{const g=x.groups.find(g=>g.id===s.id),n=g?.rows.length;return '<button type="button" data-act="pro-go-'+s.go+'" class="w71-step"><small>Шаг '+(i+1)+'</small><b>'+esc(s.title)+'</b><span>'+(!g?'Полная сверка':n?'Уточнить: '+n:g.total?'Проверить при необходимости':'Проверки не заданы')+'</span></button>'}).join('')+'</nav>':'')+
  (!manager&&x.next?'<div class="w71-next"><h3>Следующий вопрос</h3><ol>'+task(x.next)+'</ol></div>':'')+
  taskList(x,manager)+'<p class="w71-help">Не заменяет проверку специалистом. Переход к уточнению открывает нужный раздел в режиме ГИПа; ничего не подтверждает и не меняет в исходных данных.</p><p class="w71-msg" role="status" id="w71msg"></p></section>';
 }
 function view(s,options){
  try{const e=engine();if(!e||typeof e.inspect!=='function')throw Error('Проверки не загружены.');return viewSummary(e.inspect(s),options)}
  catch(e){return '<section class="workflow71" id="workflow71"><h2>Список уточнений недоступен</h2><p role="alert">'+esc(str(e?.message,'Проверки не сформированы.'))+'</p><p>Проверьте исходные данные. Это не положительный результат.</p></section>'}
 }
 const field=k=>'[data-gip="land"][data-k="'+k+'"]';
 const docFields=Object.freeze({egrn:'egrn',gpzu:'gpzu',pzz:'pzz',dpt:'dpt',zones:'zones'});
 const staticRoutes={
  cad:{page:'gipland',selector:field('cad')},area:{page:'gipland',selector:field('land')},
  'expired-inputs':{page:'gipland',selector:'#doc23Text'},'area-range':{page:'gipland',selector:field('minArea')},
  reg:{page:'gipland',selector:field('pzz')},geometry:{page:'map30',selector:'#m30Query'},tep:{page:'calc',selector:'.houseBody'}
 };
 function target(row){
  if(!row||!open(row))return null;
  const k=row.key;
  if(k==='tep'&&row.jump==='home')return {page:'home',selector:'#lock71'};
  if(Object.hasOwn(staticRoutes,k))return {...staticRoutes[k]};
  const m=/^rso:(\d+):([a-z]+)$/.exec(k);
  if(m&&keys.includes(m[2])&&Number(m[1])<30)return {page:'gipeng',network:m[2],index:Number(m[1]),step:row.level==='stale'?'request':'calc'};
  if(k.startsWith('doc:')){
   const name=k.slice(4);
   if(Object.hasOwn(docFields,name))return {page:'gipland',selector:field(docFields[name])};
   if(name==='rngp'||name==='mngp')return {page:'norms',selector:'[data-module="norms"] h2'};
   if(name==='tep')return {page:'calc',selector:'.houseBody'};
  }
  const n=/^norm:([\w-]+)$/.exec(k);
  if(n)return {page:'plot',selector:n[1]==='map'?'#r34status':'[data-r34="add:'+n[1]+'"]'};
  if(['gipland','plot','map30','calc','norms','ready53','eng'].includes(row.jump))return {page:row.jump};
  return {page:'ready53'};
 }
 function goTask(s,key,{go,network,document,onError=()=>{}}){
  try{
   const a=engine().inspect(s),row=summarize(a).items.find(x=>x.key===key);
   if(!row)throw Error('Эта позиция изменилась или закрыта. Обновите список уточнений.');
   const t=target(row);if(!t)throw Error('Не определён раздел проверки.');
   if(t.network){if(typeof network!=='function')throw Error('Расчётный лист недоступен.');network(t.network,t.step,t.index);return t;}
   go(t.page);
   if(t.selector&&document){
    const show=()=>{let el=document.querySelector(t.selector);if(!el)return;
     for(let p=el;p;p=p.parentElement){if(p.tagName==='DETAILS')p.open=true}
     const near=el.closest?.('label,tr,.houseBody')||el;near.scrollIntoView?.({block:'center'});
     if(['INPUT','SELECT','TEXTAREA','BUTTON'].includes(el.tagName))el.focus?.({preventScroll:true});
    };
    if(typeof queueMicrotask==='function')queueMicrotask(show);else show();
   }
   return t;
  }catch(e){onError(e.message);return null;}
 }
 return Object.freeze({steps,summarize,viewSummary,view,taskButton,target,goTask});
});
