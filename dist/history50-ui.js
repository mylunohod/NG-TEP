(function(root){
'use strict';
const H=root.History50, E=()=>({
 NGSnapshot:root.NGSnapshot,PlanningEngine:root.PlanningEngine,Model:root.Model,Review34:root.Review34,Regional:root.Regional,
 RSOEngine:root.RSOEngine,Map30:root.Map30,Engineering19:root.Engineering19,Executive42:root.Executive42,version:root.NGRelease.version
});
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const value=v=>v==null?'—':typeof v==='number'?v.toLocaleString('ru-RU',{maximumFractionDigits:4}):typeof v==='boolean'?v?'Да':'Нет':String(v);
const when=x=>x?new Date(x).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}):'—';
const date=r=>r.origin==='legacy'?r.sourceAt?'Дата исходной записи: '+when(r.sourceAt)+' · рассчитано при импорте '+when(r.at):'Импорт '+when(r.at)+' · исходная дата неизвестна':when(r.at);
const desc=r=>r?'<p><b>'+esc(r.name)+'</b> · '+esc(r.snapshot.opt.name)+'<br><small>'+esc(date(r))+' · расчёт '+esc(r.engine)+(r.origin==='backup'?' · копия до восстановления':'')+'</small>'+(r.summary.context.mode==='optimization'?'<br><small>Расчётная база: условный сценарий подбора; не проектные ТЭП.</small>':'')+(r.note?'<br><small>'+esc(r.note)+'</small>':'')+'</p>':'';
function open({app,download,read,restore,hasPrevious=()=>false,manager=false}){
 const s=E(), storage=root.localStorage;
 let list=[],readError='',raw=null, aid='',bid='',group='',all=false,changedOnly=true,shown=90, message='',bad=false;
 let draftName='',draftNote='';
 function initial(){
  try {raw=storage.getItem(H.KEY);list=H.parse(raw,s.NGSnapshot,s)}
  catch(e){readError=e.message||'Нет доступа к локальному архиву.'}
  aid=list.at(-2)?.id||list.at(-1)?.id||'';bid=list.at(-1)?.id||'';
 }
 const id=k=>app.querySelector('#h50'+k);
 const by=k=>list.find(x=>x.id===k), pick=()=>[by(aid),by(bid)];
 const refreshSelection=()=>{
  if(!by(aid))aid=list.at(-2)?.id||list.at(-1)?.id||'';
  if(!by(bid))bid=list.at(-1)?.id||'';
 };
 const subsets=c=>[...new Set(c.rows.map(x=>x.group))];
 function status(msg,err=false){message=msg;bad=err;const b=id('Status');if(b){b.textContent=msg;b.classList.toggle('h50Error',err)}}
 function later(msg,err=false){message=msg;bad=err;paint()}
 function act(fn){return function(...args){try{return fn.apply(this,args)}catch(e){status(e.message||'Операция не выполнена.',true)}}}
 const option=(id,name,on)=>'<option value="'+esc(id)+'"'+(on?' selected':'')+'>'+esc(name)+'</option>';
 function select(sid,title,selected){
  return '<label>'+title+'<select id="h50'+sid+'"'+(list.length?'':' disabled')+'>'+(
    list.length?[...list].reverse().map(r=>option(r.id,r.name+' · '+r.snapshot.opt.name+(r.origin==='backup'?' · резервная копия':'')+' · '+when(r.at),r.id===selected)).join(''):option('','Нет версий',true))+'</select></label>'
 }
 function save(next){raw=H.write(storage,next,s.NGSnapshot,raw);list=next;refreshSelection()}
 function table(c){
  if(!c)return '<p>Сохраните или импортируйте две версии проекта.</p>';
  const labelsHere=subsets(c);
  const items=c.rows.filter(r=>(!group||r.group===group)&&(!changedOnly||r.changed)&&(all||r.a!==null||r.b!==null||r.statusA!==r.statusB));
  const rows=items.slice(0,shown), fmtDelta=x=>x==null?'—':(x>0?'+':'')+value(x);
  const datum=(v,u,status,basis)=>esc(value(v))+(v!=null&&u?' <span class="h50Unit">'+esc(u)+'</span>':'')+
    (status?'<small>'+esc(status)+'</small>':'')+(basis?'<details><summary>Основание</summary><p>'+esc(basis)+'</p></details>':'');
  let intro=[c.contextReason,c.method?'Изменилась расчётная база. Сопоставимые показатели отмечены отдельно.':'',c.differentVersion?'Версии расчётного движка различаются. Автоматические дельты расчётных показателей скрыты.':''].filter(Boolean).join(' ');
  return (intro?'<p class="h50Warn">'+esc(intro)+' Значения A и B показаны для сверки.</p>':'')+'<div class="h50Filters"><label>Группа<select id="h50Group">'+option('','Все группы',!group)+labelsHere.map(l=>option(l,l,l===group)).join('')+'</select></label>'+
   '<label class="h50Toggle"><input type="checkbox" id="h50Changed" '+(changedOnly?'checked':'')+'> Только изменения</label>'+
   '<label class="h50Toggle"><input type="checkbox" id="h50All" '+(all?'checked':'')+'> Показать строки без значений</label></div>'+
   (rows.length?'<div class="h50Scroll" tabindex="0" aria-label="Таблица сравнения версий"><table class="h50Table"><thead><tr><th scope="col">Показатель</th><th scope="col">A · база</th><th scope="col">B · сравнение</th><th scope="col">Δ B − A</th></tr></thead><tbody>'+
    rows.map(r=>'<tr><th scope="row"><small>'+esc(r.group)+'</small>'+esc(r.label)+'</th><td data-caption="A">'+datum(r.a,r.unit,r.statusA,r.basisA)+'</td>'+
     '<td data-caption="B">'+datum(r.b,r.unit,r.statusB,r.basisB)+'</td><td data-caption="Δ B − A">'+esc(fmtDelta(r.delta))+
     (r.reason?'<small>'+esc(r.reason)+'</small>':'')+'</td></tr>').join('')+'</tbody></table></div>':'<p>По выбранному фильтру строк нет. Отключите «Только изменения» для просмотра всех показателей.</p>')+
   (items.length>rows.length?'<p>Показано '+rows.length+' из '+items.length+'. <button type="button" id="h50More">Показать ещё</button></p>':'')+
   (c.truncated?'<p class="h50Warn">Показано до '+280+' отличий исходных данных; полный состав доступен в JSON обеих версий.</p>':'')
 }
 function comparePanel(){
  const [a,b]=pick();let c=a&&b&&a.id!==b.id?H.compare(a,b):null;
  return '<section class="box27"><h2>Сравнить версии</h2><p>Δ — B минус A. «—» означает отсутствие значения или несопоставимость, а не ноль. Положительная разница не подтверждает соответствие нормам.</p>'+
   '<div class="h50AB"><div>'+select('A','A · Базовая версия',aid)+desc(a)+'</div><div>'+select('B','B · Сравниваемая версия',bid)+desc(b)+'</div></div>'+
   '<div class="h50Actions"><button type="button" id="h50Swap"'+(c?'':' disabled')+'>Поменять A и B</button><button type="button" id="h50Csv"'+(c?'':' disabled')+'>Сравнение CSV</button>'+
   '<button type="button" id="h50Single"'+(b?'':' disabled')+'>Скачать B (JSON)</button><button type="button" id="h50Restore"'+(b&&!readError?'':' disabled')+'>Восстановить B</button>'+
   '<button type="button" id="h50Delete"'+(b&&!readError?'':' disabled')+'>Удалить B из истории</button></div>'+
   (a&&b&&a.id===b.id&&list.length>1?'<p>Выберите две разные версии.</p>':table(c))+'</section>'
 }
 function remember(){
  if(id('Name'))draftName=id('Name').value;
  if(id('Note'))draftNote=id('Note').value;
 }
 function paint(){
  const p=read();
  const prior=(p.decision35?.slots||[]).length;
  app.innerHTML='<div class="h50"><div class="row27"><h1>История версий</h1></div><p>Именованные снимки входных данных, ТЭП, ограничений, парковок и нагрузок. История не меняет реестр ЖК или прежнее сравнение вариантов. Она хранится только в этом браузере; экспортируйте JSON для переноса.</p>'+
   '<section class="box27"><h2>Сохранить текущий проект</h2><p>Снимок — независимая копия проекта «'+esc(p.opt.name)+'». Вложенные версии и архивы не копируются. Сохраняются результаты и их основания на момент записи.</p>'+
   '<form id="h50Save"><div class="h50Form"><label>Название версии<input id="h50Name" maxlength="120" required value="'+esc(draftName)+'" placeholder="Например, после сверки ГПЗУ"></label>'+
   '<label>Примечание<textarea id="h50Note" maxlength="500" rows="2" placeholder="Что изменилось и на каком основании?">'+esc(draftNote)+'</textarea></label></div>'+
   '<div class="h50Actions"><button class="primary" type="submit"'+(readError?' disabled':'')+'>Сохранить версию</button>'+
   '<button type="button" id="h50Archive"'+(list.length?'':' disabled')+'>Скачать архив JSON</button>'+
   '<label class="h50Upload">Добавить версии из JSON<input type="file" id="h50Import" accept=".json,application/json"'+(readError?' disabled':'')+'></label>'+
   (prior?'<button type="button" id="h50Legacy"'+(readError?' disabled':'')+'>Копировать прежние варианты</button>':'')+'</div></form>'+
   (hasPrevious()?'<div class="h50Actions"><button type="button" data-act="undo">Вернуть предыдущий проект сеанса</button></div>':'')+'<p><small>'+list.length+' из '+H.MAX+' версий. При заполнении ничего не удаляется автоматически.</small></p>'+
   '<p id="h50Status" role="status" aria-live="polite" class="'+(bad||readError?'h50Error':'')+'">'+esc(readError?'Архив не прочитан и защищён от перезаписи: '+readError:message)+'</p></section>'+
   (manager?'<section class="box27"><h2>Открыть сохранённую версию</h2><p>Выберите сохранённый снимок. Перед восстановлением текущий проект резервируется.</p>'+select('B','Версия',bid)+desc(by(bid))+'<div class="h50Actions"><button type="button" id="h50Restore"'+(bid&&!readError?'':' disabled')+'>Восстановить версию</button><button type="button" id="h50Single"'+(bid?'':' disabled')+'>Скачать JSON</button><button type="button" data-act="pro-go-history50">Детальное сравнение · ГИП</button></div></section>':comparePanel())+'</div>';
  id('Save').onsubmit=act(e=>{
   e.preventDefault();remember();
   const r=H.make(read(),s,{name:draftName,note:draftNote}), next=[...list,r];
   const before=bid;save(next);aid=before||r.id;bid=r.id;draftName='';draftNote='';later('Сохранена версия «'+r.name+'».');
  });
  const click=(key,f)=>{const a=id(key);if(a)a.onclick=act(f)};
  const change=(key,f)=>{const a=id(key);if(a)a.onchange=act(f)};
  click('Archive',()=>putJSON(list,'История_версий_ЖК.json'));
  click('Single',()=>{const r=by(bid);if(r)putJSON([r],'Снимок_ЖК.json')});
  click('Swap',()=>{remember();[aid,bid]=[bid,aid];shown=90;paint()});
  click('Csv',()=>{const [a,b]=pick();if(a&&b&&a!==b)download(new Blob([H.csv(a,b)],{type:'text/csv;charset=utf-8'}),'Сравнение_версий_ЖК.csv')});
  click('More',()=>{const y=root.scrollY;remember();shown+=90;paint();root.scrollTo(0,y)});
  click('Delete',()=>{const r=by(bid);if(!r||!confirm('Удалить версию «'+r.name+'» только из истории? Текущий проект и реестр не изменятся.'))return;
   remember();save(list.filter(x=>x.id!==r.id));later('Версия удалена из истории.')});
  click('Restore',()=>{
   const r=by(bid),p=read();if(!r)return;
   if(!confirm('Восстановить «'+r.name+'» как текущий проект? Сначала будет сохранена резервная версия текущего проекта, включая его прежние варианты. Архив и реестр не меняются, кроме добавления копии.'))return;
   const candidate=H.snapshot(r.snapshot,s.NGSnapshot,true), backup=H.make(p,s,{name:'До восстановления «'+r.name.slice(0,90)+'»',note:'Автоматическая резервная копия перед открытием версии: '+r.name,origin:'backup'});
   save([...list,backup]);
   try{restore(candidate,p)}catch(e){throw Error('Текущий проект не заменён. Резервная версия записана: '+(e.message||'ошибка восстановления.'))}
   bid=r.id;aid=backup.id;later('Восстановлена версия «'+r.name+'». Предыдущий проект сохранён как «'+backup.name+'».');
  });
  click('Legacy',()=>{
   const p=read(),slots=p.decision35?.slots||[];
   if(!slots.length)return;
   if(!confirm('Добавить '+slots.length+' прежних вариантов в историю? Существующий набор вариантов останется без изменений.'))return;
   remember();const rs=slots.map(r=>H.make(r.id===p.decision35.active?p:r.snapshot,s,{name:r.name,note:'Скопировано из прежнего сравнения вариантов. Показатели пересчитаны на текущей версии; дата исходного снимка неизвестна.',origin:'legacy'}));addImports(rs);
  });
  for(const [key,f] of [['A',e=>aid=e.target.value],['B',e=>bid=e.target.value],['Group',e=>group=e.target.value],['Changed',e=>changedOnly=e.target.checked],['All',e=>all=e.target.checked]]){
   change(key,e=>{const y=root.scrollY;remember();f(e);shown=90;paint();root.scrollTo(0,y)})
  }
  change('Import',async e=>{
   const f=e.target.files[0];if(!f)return;
   try{
    if(f.size>3*1024*1024)throw Error('Файл больше 3 МиБ. Импортируйте отдельные версии.');
    const data=JSON.parse((await f.text()).replace(/^\uFEFF/,''));
    if(!app.querySelector('#h50Import'))return;
    remember();addImports(H.importPack(data,s));
   }catch(x){status('Импорт не выполнен: '+x.message,true)}
   finally{e.target.value=''}
  });
 }
 function addImports(rs){
  let next=H.merge(list,rs),count=next.length-list.length;
  const skip=rs.filter(r=>H.merge(list,[r]).length===list.length).map(x=>x.name).join(', ');if(!count){status('Такие снимки уже есть в истории. '+skip);return}
  if(skip&&!root.confirm('Уже есть в архиве · '+skip+'. Пропустить совпадения и добавить остальные версии ('+count+')?'))return;
  save(next);bid=next.at(-1).id;if(aid===bid&&next.length>1)aid=next.at(-2).id;later('Добавлено версий: '+count+'. Текущий проект не изменился.'+(skip?' Совпадают с архивом · '+skip:''));
 }
 function putJSON(rs,name){download(new Blob([JSON.stringify(H.exportPack(rs,s.NGSnapshot))],{type:'application/json;charset=utf-8'}),name)}
 initial();paint()
}
root.History50UI={open};
})(window);
