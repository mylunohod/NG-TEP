(function(root){
'use strict';
const pdf=(value,label,engineer=false)=>({value,label,engineer});
const reports=[
 {key:'founder',title:'Учредителю',hint:'Решение по ЗУ, потенциал, сети и ключевые риски.',items:[pdf('one','Краткий паспорт руководителю'),pdf('report65','Паспорт учредителю · подробный'),pdf('d35pdf','Решение по участку')]},
 {key:'plot',title:'По земельному участку',hint:'Участок, ограничения, источники и проверка норм.',items:[pdf('review34pdf','Паспорт участка')]},
 {key:'engineering',title:'Инженерный отчёт',hint:'Исходные данные, расчёты и детальные приложения.',items:[pdf('long','Отчёт руководителя проекта'),pdf('report65gip','Единый отчёт с приложением ГИПа',true),pdf('print-all','Полный инженерный отчёт',true),pdf('print-passport','Инженерный паспорт',true)]}
];
const data=[
 {key:'excel',title:'Скачать Excel',hint:'Таблицы текущего проекта.',items:[pdf('excel','Полная книга Excel'),pdf('d35book','Инженерная книга Excel',true)],button:'Скачать Excel'},
 {key:'save',title:'Сохранить проект',hint:'Копия в браузере или файл для переноса.',items:[pdf('save','В реестре ЖК'),pdf('backup','В файл JSON')],button:'Сохранить'}
];
const groups=(mode,kind='reports')=>(kind==='reports'?reports:data).map(g=>({...g,items:g.items.filter(i=>mode||!i.engineer)}));
function allowed(mode,key,value){return [...groups(mode),...groups(mode,'data')].some(g=>g.key===key&&g.items.some(i=>i.value===value))}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function card(g,kind){const id='report68-'+g.key,label=kind==='reports'?'Форма отчёта':'Состав или место сохранения';return '<article class="report68-card"><h3>'+esc(g.title)+'</h3><p>'+esc(g.hint)+'</p>'+(g.items.length>1?'<label class="report68-select"><span class="report68-sr">'+esc(g.title+' · '+label)+'</span><select id="'+id+'" aria-label="'+esc(g.title+' · '+label)+'">'+g.items.map(i=>'<option value="'+esc(i.value)+'">'+esc(i.label)+'</option>').join('')+'</select></label>':'<p class="report68-single">'+esc(g.items[0].label)+'</p><input type="hidden" id="'+id+'" value="'+esc(g.items[0].value)+'">')+'<button type="button" class="'+(g.key==='founder'?'primary ':'')+'report68-action" data-act="report68-run" data-group="'+esc(g.key)+'" aria-label="'+esc(kind==='reports'?'Сформировать PDF · '+g.title:g.button+' · '+g.title)+'">'+(kind==='reports'?'Сформировать PDF':esc(g.button))+'</button></article>'}
function view(mode){
 return '<section class="box27 report68"><div class="report68-title"><div><h2>Печать и PDF</h2><p>Выберите, кому нужен отчёт. Все формы сохранены.</p></div><span class="report68-role">'+(mode?'Инженер / ГИП':'Руководитель')+'</span></div><div class="report68-grid">'+groups(mode).map(g=>card(g,'reports')).join('')+'</div><p class="report68-note">PDF: в диалоге печати выберите «Сохранить как PDF». Выберите A4 или A3, книжную ориентацию, масштаб 100 % и отключите колонтитулы.'+(!mode?' Полные инженерные формы и приложения доступны в режиме «Инженер / ГИП».':'')+'</p></section>'+
 '<section class="box27 report68"><h2>Работа с проектом и файлами</h2><div class="report68-grid">'+groups(mode,'data').map(g=>card(g,'data')).join('')+'<article class="report68-card"><h3>Открыть проект</h3><p>Восстановить сохранённый расчёт из Excel или JSON.</p><p class="report68-single">Excel (.xlsx) или JSON</p><label class="file27 report68-action report68-upload">Открыть файл<input id="import27" type="file" accept=".xlsx,.json" aria-label="Открыть проект из Excel или JSON"></label></article></div><p id="msg27" role="status" aria-live="polite"></p></section>';
}
const api={groups,allowed,view};if(typeof module==='object')module.exports=api;else root.Reports68=api;
})(globalThis);
