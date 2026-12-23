(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(()=>require('./readiness53-engine.js'));
 else root.Ready69=factory(()=>root.Readiness53);
})(typeof globalThis==='undefined'?this:globalThis,function(engine){
 'use strict';
 const levels=['block','stale','need','record','note','na'];
 const openLevels=['block','stale','need'];
 const priority=Object.freeze({block:0,stale:1,need:2});
 const words=Object.freeze({block:'Блокирует следующий шаг',stale:'Устарела отметка',need:'Нужны данные / сверка'});
 const fallback='Попросить ГИПа проверить исходные данные и расчётный контур.';
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const str=(s,or='')=>typeof s==='string'&&s.trim()?s.trim():or;
 const fmt=v=>typeof v==='number'&&Number.isFinite(v)&&v>0?v.toLocaleString('ru-RU',{maximumFractionDigits:2})+' м²':'Площадь не определена';
 function summarize(a){
  if(!a||!Array.isArray(a.rows)||!a.counts||!Array.isArray(a.open))throw Error('Список проверок не получен.');
  if(a.rows.some(x=>!x||!levels.includes(x.level)))throw Error('Неизвестный статус проверки.');
  const counts=Object.fromEntries(levels.map(k=>[k,a.rows.filter(x=>x.level===k).length]));
  if(levels.some(k=>a.counts[k]!==counts[k]))throw Error('Число проверок не согласуется со статусами.');
  const allOpen=a.rows.filter(x=>openLevels.includes(x.level));
  if(a.open.length!==allOpen.length||a.open.some((x,i)=>x!==allOpen[i]&&JSON.stringify(x)!==JSON.stringify(allOpen[i])))throw Error('Открытые вопросы не согласуются с перечнем проверок.');
  const n=allOpen.length,total=a.rows.length;
  const sorted=allOpen.map((x,i)=>({x,i})).sort((a,b)=>priority[a.x.level]-priority[b.x.level]||a.i-b.i).slice(0,3).map(({x})=>({
   key:x.key,label:str(x.label,'Уточнить позицию'),group:str(x.group,'Проверка'),level:x.level,owner:str(x.owner,'ГИП — определить ответственного'),detail:str(x.detail,'Детали требуют уточнения.'),action:str(x.action,fallback)
  }));
  const status=total===0?'empty':counts.block?'block':n?'need':'clear';
  return {project:str(a.project,'Новый проект'),cad:str(a.contour?.cad,'ЗУ не указан'),land:a.contour?.land??null,mode:str(a.mode,'Основа расчёта не определена'),total,counts,open:n,risks:sorted,other:n-sorted.length,status};
 }
 const title={empty:'Готовность пока не определена',block:'Есть блокирующие вопросы',need:'Нужны исходные данные и сверка',clear:'Открытых вопросов в списке не выявлено'};
 const intro={empty:'Перечень проверок пуст. Для принятия решения нужен расчёт и контроль исходных данных.',block:'Сначала устраните блокирующие вопросы. Перед следующим шагом повторно проверьте расчёт.',need:'Уточните открытые вопросы и передайте результаты специалисту на проверку.',clear:'Проверки отражают введённые данные. Это не подтверждение нормативного соответствия или разрешение на подачу в РСО.'};
 const cta='<button class="primary ready69-cta" type="button" data-act="pro-go-ready53">Открыть полную проверку в режиме инженера</button>';
 const disclaimer='Контрольный список, не заключение о соответствии и не разрешение на подачу в РСО. Роли ниже — рекомендации, не назначения сотрудников.';
 function renderSummary(a){
  const u=summarize(a);
  const c=u.counts,v=k=>u.status==='empty'?'—':c[k];
  return '<section id="ready69" class="ready69" aria-labelledby="ready69-title"><div class="ready69-head"><div><h1 id="ready69-title">Готовность проекта</h1><p>'+esc(u.project)+' · '+esc(u.cad)+' · '+esc(fmt(u.land))+'</p><p class="ready69-mode">'+esc(u.mode)+'</p></div></div>'+
   '<div class="ready69-status ready69-'+u.status+'"><strong>'+title[u.status]+'</strong><p>'+intro[u.status]+'</p></div>'+
   '<div class="ready69-stats" aria-label="Открытые вопросы"><div class="ready69-stat ready69-stat-block"><span>Блокирует</span><strong>' +v('block')+'</strong></div><div class="ready69-stat"><span>Нужно уточнить</span><strong>' +v('need')+'</strong></div><div class="ready69-stat"><span>Устаревшие отметки</span><strong>' +v('stale')+'</strong></div></div>'+
   '<p class="ready69-total">'+(u.status==='empty'?'Нет данных о количестве и результатах проверок.':'<b>'+u.open+' открытых из '+u.total+' позиций</b> · Отметки специалиста: '+c.record+' · Предварительно: '+c.note+' · Не применяется по основанию: '+c.na)+'</p>'+
   '<div class="ready69-priorities"><h2>Что сделать в первую очередь</h2>'+
   (u.risks.length?'<ol class="ready69-risks">'+u.risks.map(r=>'<li class="ready69-risk"><div class="ready69-risk-top"><span class="ready69-badge ready69-badge-'+r.level+'">'+esc(words[r.level])+'</span><span class="ready69-group">'+esc(r.group)+'</span></div><h3>'+esc(r.label)+'</h3><div class="ready69-risk-detail">'+esc(r.detail)+'</div><p class="ready69-action"><b>Следующее действие:</b> '+esc(r.action)+'</p><p class="ready69-owner"><b>Кому:</b> '+esc(r.owner)+'</p>'+((typeof globalThis.Workflow71==='object')?globalThis.Workflow71.taskButton(r.key):'')+'</li>').join('')+'</ol>':'<p class="ready69-noop">'+(u.status==='empty'?'Попросите ГИПа сформировать список проверок.':'Три приоритетных открытых вопроса не требуются. Полный список и основания отметок доступны инженеру.')+'</p>')+
   (u.other?'<p class="ready69-other">Ещё открытых вопросов: <b>'+u.other+'</b>. Они остаются в полном списке.</p>':'')+'</div>'+
   '<div class="ready69-footer">'+cta+'<p>'+disclaimer+'</p></div></section>';
 }
 function render(s){
  try{const e=engine();if(!e||typeof e.inspect!=='function')throw Error('Модуль контроля не загружен.');return renderSummary(e.inspect(s))}
  catch(e){return '<section id="ready69" class="ready69" aria-labelledby="ready69-title"><h1 id="ready69-title">Готовность проекта</h1><div class="ready69-status ready69-error" role="alert"><strong>Не удалось определить готовность</strong><p>'+esc(str(e?.message,'Проверка прервана.'))+'</p></div><p>Попросите ГИПа проверить состав проекта и исходные данные. Результат не считается положительным.</p><div class="ready69-footer">'+cta+'</div></section>'}
 }
 function open({app,read}){let s;try{s=read()}catch(e){s=null}app.innerHTML=render(s)}
 return Object.freeze({summarize,renderSummary,render,open});
});
