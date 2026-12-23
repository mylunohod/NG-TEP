(function(root){
'use strict';
let binding=null; // only this tab, and only the exact active state object.
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
function stamp(v){return JSON.stringify(v)}
function projectPath(id){if(!/^[a-f0-9]{32}$/.test(id))throw Error('Некорректный идентификатор проекта');return '/api/projects/'+id}
async function request(path,body){
 const opts={credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json'}};
 if(body!==undefined){
  const r=await fetch('/api/session',opts);if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error('Хранилище сервера недоступно.');
  const s=await r.json();if(!s.projects||typeof s.session!=='string')throw Error('На этом сайте нет серверного хранилища.');
  opts.method='POST';opts.body=JSON.stringify(body);opts.headers['Content-Type']='application/json';opts.headers['X-TEP-Session']=s.session;
 }
 const r=await fetch(path,opts);
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('На этом сайте нет серверного хранилища.');
 const result=await r.json();
 if(!r.ok)throw Error(typeof result.error==='string'?result.error:'Хранилище недоступно.');
 return result
}
function mount(host,opts){
 if(!host||host.dataset.server77==='1'||typeof opts?.read!=='function'||typeof opts?.apply!=='function')return;
 host.dataset.server77='1';
 host.innerHTML='<details class="server77"><summary>Проекты на сервере · частная версия</summary><p>Работайте с одним проектом на разных устройствах. Сервер хранит полные неизменяемые ревизии в общей для одного аккаунта области. Изменения не синхронизируются автоматически и не отправляются агенту. Сначала сохраните или скачайте локальный проект.</p><div class="server77Actions"><button type="button" data-s77="create" disabled>Сохранить как новый проект</button><button type="button" data-s77="save" disabled>Сохранить ревизию открытого проекта</button><button type="button" data-s77="refresh">Обновить список</button></div><p class="server77Binding"></p><p class="server77Status" role="status" aria-live="polite"></p><div class="server77List"></div><div class="server77History"></div><p class="hint">Сервер доступен только на настроенном закрытом хостинге. Открытая демоверсия и локальный HTML не имеют такой возможности. Удаление недоступно. MCP/ИИ не подключён.</p></details>';
 const $=s=>host.querySelector(s),say=x=>$('.server77Status').textContent=x;
 let items=[],history=null,busy=false,available=false;
 function active(){return binding&&opts.read()===binding.ref?binding:null}
 function draw(){
  const a=active();
  $('.server77Binding').textContent=a?'Открыт серверный проект «'+a.name+'», базовая ревизия №'+a.rev+'.':'Текущий локальный проект не связан с серверной ревизией. Сохраните как новый или откройте существующий.';
  $('.server77List').innerHTML=items.length?items.map((p,i)=>'<article><div><b>'+esc(p.name)+'</b><small>Ревизия №'+esc(p.revision)+' · '+esc(new Date(p.updated).toLocaleString('ru-RU'))+'</small></div><div class="server77Actions"><button type="button" data-s77="open" data-i="'+i+'">Открыть</button><button type="button" data-s77="history" data-i="'+i+'">История</button></div></article>').join(''):'';
  $('.server77History').innerHTML=history?'<h4>История · '+esc(history.project.name)+'</h4>'+history.revisions.map((r,i)=>'<article><div><b>Ревизия №'+esc(r.revision)+'</b><small>'+esc(r.name)+' · '+esc(new Date(r.created).toLocaleString('ru-RU'))+(r.restoredFrom?' · восстановлена из №'+esc(r.restoredFrom):'')+'</small></div><div class="server77Actions"><button type="button" data-s77="old" data-i="'+i+'">Открыть копию локально</button>'+(r.revision!==history.project.revision?'<button type="button" data-s77="restore" data-i="'+i+'">Вернуть как новую ревизию</button>':'')+'</div></article>').join(''):'';
  host.querySelectorAll('button').forEach(b=>b.disabled=busy||(!available&&b.dataset.s77!=='refresh')||(b.dataset.s77==='save'&&!a));
 }
 async function refresh(){
  const s=await request('/api/projects');
  if(!Array.isArray(s.projects))throw Error('Некорректный ответ сервера.');
  items=s.projects;available=true;draw();
 }
 async function open(path,makeBinding){
  const before=opts.read(),beforeStamp=stamp(before);
  const x=await request(path);
  const next=NGSnapshot.validate(x.snapshot);
  if(opts.read()!==before||stamp(before)!==beforeStamp)throw Error('Локальные данные изменились. Повторите выбор.');
  if(!confirm('Открыть «'+next.opt.name+'», ревизия №'+x.revision+'? Текущий локальный расчёт будет заменён. Перед заменой рекомендуем скачать текущий JSON.'))return;
  if(opts.read()!==before||stamp(before)!==beforeStamp)throw Error('Локальные данные изменились. Повторите выбор.');
  await opts.apply(next,before);
  binding=makeBinding&&x.project.revision===x.revision?{ref:opts.read(),id:x.project.id,name:x.project.name,rev:x.revision}:null;
  say(binding?'Открыта актуальная серверная ревизия.':'Открыта самостоятельная локальная копия. Для сохранения на сервер используйте новый проект.');
 }
 async function run(action,i){
  if(busy)return;busy=true;draw();
  try{
   if(action==='refresh'){await refresh();say('Список проектов обновлён.');return}
   if(!available)throw Error('Сначала обновите список проектов.');
   if(action==='create'||action==='save'){
    const before=opts.read(),copy=JSON.parse(stamp(before));NGSnapshot.validate(copy);
    const a=active();
    if(action==='save'&&!a)throw Error('Откройте серверный проект перед сохранением.');
    if(action==='create'&&!confirm('Создать новый серверный проект «'+copy.opt.name+'»?'))return;
    if(action==='save'&&!confirm('Сохранить текущие данные в «'+a.name+'» как следующую ревизию №'+(a.rev+1)+'? Предыдущая ревизия останется доступной.'))return;
    const resp=action==='save'?await request(projectPath(a.id),{baseRevision:a.rev,snapshot:copy}):await request('/api/projects',{snapshot:copy});
    const p=resp.project;
    // If user switches project during network wait, never bind a different object.
    if(opts.read()===before)binding={ref:before,id:p.id,name:p.name,rev:p.revision};
    history=null;await refresh();say('Сохранена серверная ревизия №'+p.revision+'. Локальные изменения после начала отправки не вошли в этот снимок.');return
   }
   if(action==='open'){const p=items[i];if(!p)throw Error('Проект не выбран.');await open(projectPath(p.id),true);return}
   if(action==='history'){const p=items[i];if(!p)throw Error('Проект не выбран.');history=await request(projectPath(p.id)+'/revisions');draw();say('История проекта загружена.');return}
   const r=history?.revisions?.[i];if(!r)throw Error('Ревизия не выбрана.');
   if(action==='old'){await open(projectPath(history.project.id)+'/revisions/'+r.revision,false);return}
   if(action==='restore'){
    const p=history.project;if(!confirm('Вернуть ревизию №'+r.revision+' проекта «'+p.name+'» как новую серверную ревизию? Текущая и предыдущие копии останутся доступны. Локальный расчёт не изменится.'))return;
    const resp=await request(projectPath(p.id)+'/restore',{baseRevision:p.revision,sourceRevision:r.revision});
    if(binding?.id===p.id)binding=null;
    history=await request(projectPath(p.id)+'/revisions');await refresh();say('Создана ревизия №'+resp.project.revision+' из выбранного снимка. Откройте её для продолжения.');return
   }
  }catch(e){if(action==='refresh')available=false;say((e.message||'Ошибка сервера')+' Локальные данные не заменены.')}
  finally{busy=false;draw()}
 }
 host.addEventListener('click',e=>{const b=e.target.closest('button[data-s77]');if(!b||!host.contains(b))return;e.preventDefault();run(b.dataset.s77,Number(b.dataset.i))});
 $('.server77').addEventListener('toggle',e=>{if(e.target.open)run('refresh')});
 draw()
}
root.Server77={mount};
})(window);
