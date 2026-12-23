(function(root){
'use strict';
const node=typeof module==='object',S=node?require('./snapshot'):root.NGSnapshot,rel=node?require('./release'):root.NGRelease;
const DB='demo0671-ng-tep-v60-backup',STORE='projectSnapshots',LIMIT=30,MAX=32*1024*1024;
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const idOk=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{10,100}$/.test(x);
function unique(){if(root.crypto?.randomUUID)return root.crypto.randomUUID();return 'bk'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2)+'_'+Math.random().toString(36).slice(2);}
function pack(project){
 S.validate(project);const packed=S.pack([{id:'current',variant:'Резервная копия',snapshot:project}]),payload=JSON.stringify(packed,null,2),size=new TextEncoder().encode(payload).length;
 if(size>MAX)throw Error('Снимок превышает 32 МиБ. Сохраните резервную копию проекта вручную.');
 return {payload,size,project:String(packed.records[0].snapshot.opt.name).slice(0,200)};
}
function capture(project,id=unique(),date=new Date().toISOString()){
 const {payload,size,project:name}=pack(project);if(!idOk(id)||!Number.isFinite(Date.parse(date)))throw Error('Неверные реквизиты резервной копии.');
 return {id,date,name,version:rel.version,payload,size};
}
function unpack(record){
 if(!record||!idOk(record.id)||typeof record.payload!=='string'||typeof record.date!=='string'||!Number.isFinite(Date.parse(record.date)))throw Error('Повреждены реквизиты резервной копии.');
 const size=new TextEncoder().encode(record.payload).length;
 if(size!==record.size||size>MAX)throw Error('Повреждена резервная копия или превышен лимит.');
 const p=JSON.parse(record.payload);if(p.schema!==S.schema||p.version!==2||!Array.isArray(p.records)||p.records.length!==1)throw Error('Неверный формат резервной копии.');
 const list=S.unpack(p);if(!list[0]||list.length!==1)throw Error('Не удалось прочитать снимок.');
 return list[0].snapshot;
}
function exportBlob(project){S.validate(project);const packed=S.pack([{id:'current',variant:'Резервная копия',snapshot:project}]);return new Blob([JSON.stringify(packed,null,2)],{type:'application/json'})}
const req=r=>new Promise((yes,no)=>{r.onsuccess=()=>yes(r.result);r.onerror=()=>no(r.error||Error('Не удалось прочитать корзину.'));});
function done(t){const completion=new Promise((yes,no)=>{t.oncomplete=yes;t.onabort=t.onerror=()=>no(t.error||Error('Запись локального снимка не выполнена.'));});completion.catch(()=>{});return completion;}
async function connect(provider=root.indexedDB){
 if(!provider||typeof provider.open!=='function')throw Error('IndexedDB недоступна в этой среде. Используйте JSON.');
 return new Promise((yes,no)=>{
  let request,failed=false;
  try{request=provider.open(DB,1)}catch(e){no(e);return}
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:'id'})};
  request.onblocked=()=>{failed=true;no(Error('Хранилище занято другой вкладкой. Закройте её или скачайте JSON.'))};
  request.onerror=()=>no(request.error||Error('Хранилище недоступно.'));
  request.onsuccess=()=>{const db=request.result;if(failed){db.close();return}db.onversionchange=()=>db.close();yes(db)};
 });
}
async function withDB(provider,fn){const db=await connect(provider);try{return await fn(db)}finally{db.close()}}
async function save(project,provider=root.indexedDB){
 const record=capture(project);
 return withDB(provider,async db=>{
  const tx=db.transaction(STORE,'readwrite'),finished=done(tx),store=tx.objectStore(STORE);
  // count/add within one IDB transaction; no silent rotation or overwrites.
  const count=await req(store.count());
  if(count>=LIMIT){tx.abort();await finished.catch(()=>{});throw Error('Корзина заполнена: '+LIMIT+' снимков. Удалите выбранный старый снимок после экспорта.');}
  try{await req(store.add(record));await finished}catch(e){await finished.catch(()=>{});throw e}
  return {id:record.id,date:record.date,name:record.name,size:record.size,version:record.version};
 });
}
async function list(provider=root.indexedDB){
 return withDB(provider,async db=>{
  const tx=db.transaction(STORE,'readonly'),finished=done(tx),store=tx.objectStore(STORE);
  const items=await new Promise((yes,no)=>{const a=[],r=store.openCursor();r.onerror=()=>no(r.error);r.onsuccess=()=>{const c=r.result;if(!c)return yes(a);if(a.length>=LIMIT){no(Error('Слишком много сохранённых записей.'));return}const v=c.value;a.push({id:c.primaryKey,date:v?.date,name:v?.name,version:v?.version,size:v?.size});c.continue()};});
  await finished;return items.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 });
}
async function load(id,provider=root.indexedDB){
 if(!idOk(id))throw Error('Неверная запись корзины.');
 return withDB(provider,async db=>{const tx=db.transaction(STORE,'readonly'),finished=done(tx),record=await req(tx.objectStore(STORE).get(id));await finished;if(!record)throw Error('Снимок не найден.');if(record.id!==id)throw Error('Неверный идентификатор снимка.');return {record,project:unpack(record)};});
}
async function remove(id,provider=root.indexedDB){
 if(!idOk(id))throw Error('Неверная запись корзины.');
 return withDB(provider,async db=>{const tx=db.transaction(STORE,'readwrite'),finished=done(tx);await req(tx.objectStore(STORE).delete(id));await finished;return true});
}
function fileName(name,date){return 'Резерв_'+Array.from(String(name||'ЖК').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_')).slice(0,45).join('').replace(/^[ .]+|[ .]+$/g,'')+'_'+String(date).slice(0,10)+'.json'}
function mount(host,opts){
 if(!host||typeof opts?.read!=='function'||typeof opts?.restore!=='function'||typeof opts?.download!=='function'||host.dataset.backup60==='1')return;
 host.dataset.backup60='1';host.classList.add('backup60');
 host.innerHTML='<details><summary>Резервная корзина проектов · локально</summary><p>Хранилище этого браузера, без синхронизации, не заменяет текущий расчёт и реестр. До '+LIMIT+' снимков; ничего не удаляется автоматически. Очистка данных браузера, приватный режим, другой сайт или компьютер могут лишить доступа к копиям. Храните JSON отдельно.</p><div class="b60actions"><button type="button" class="primary" data-b60="save">Сохранить текущий проект</button><button type="button" data-b60="export">Скачать текущий JSON</button><button type="button" data-b60="refresh">Обновить список</button></div><p class="p60status" role="status" aria-live="polite"></p><div class="b60list"></div></details>';
 const status=host.querySelector('.p60status'),panel=host.querySelector('.b60list'),provider=opts.provider??root.indexedDB;
 let catalog=[],busy=false;
 const setStatus=x=>status.textContent=x;
 function show(){panel.innerHTML=catalog.length?catalog.map((r,i)=>{
  const dt=Number.isFinite(Date.parse(r.date))?new Date(r.date).toLocaleString('ru-RU'):'Дата не читается';
  return '<article class="b60row"><div><strong>'+esc(String(r.name??'Без названия').slice(0,200))+'</strong><small>'+esc(dt)+' · версия '+esc(r.version||'—')+(Number.isFinite(r.size)?' · '+Math.ceil(r.size/1024)+' КиБ':'')+'</small></div><div class="b60actions"><button data-b60="restore" data-i="'+i+'">Восстановить</button><button data-b60="download" data-i="'+i+'">JSON</button><button data-b60="remove" data-i="'+i+'">Удалить</button></div></article>'
 }).join(''):'<p>Пока нет локальных снимков.</p>'}
 async function refresh(){catalog=await list(provider);show()}
 async function run(action,i){
  if(busy)return;busy=true;host.querySelectorAll('button').forEach(b=>b.disabled=true);
  try{
   if(action==='export'){const p=opts.read();opts.download(exportBlob(p),fileName(p.opt.name,new Date().toISOString()));setStatus('JSON подготовлен.');return}
   if(action==='save'){await save(opts.read(),provider);await refresh();setStatus('Новый снимок сохранён. Другие копии не изменены.');return}
   if(action==='refresh'){await refresh();setStatus('Список обновлён.');return}
   const r=catalog[i];if(!r)throw Error('Запись не выбрана.');
   if(action==='remove'){if(!confirm('Удалить из локальной корзины выбранный снимок «'+String(r.name)+'»?'))return;await remove(r.id,provider);await refresh();setStatus('Снимок удалён.');return}
   const before=opts.read(),stamp=JSON.stringify(before),x=await load(r.id,provider);
   if(action==='download'){opts.download(new Blob([x.record.payload],{type:'application/json'}),fileName(x.record.name,x.record.date));setStatus('JSON подготовлен.');return}
   if(action==='restore'){
    if(opts.read()!==before||JSON.stringify(opts.read())!==stamp)throw Error('Текущий проект изменился. Повторите выбор.');
    if(!confirm('Восстановить снимок «'+x.project.opt.name+'» от '+new Date(x.record.date).toLocaleString('ru-RU')+'? Текущий расчёт заменится. Перед заменой рекомендуем скачать текущий JSON.'))return;
    if(opts.read()!==before||JSON.stringify(opts.read())!==stamp)throw Error('Текущий проект изменился. Повторите выбор.');
    await opts.restore(x.project,before);setStatus('Восстановлена только выбранная подтверждённая копия. Перепроверьте исходные данные и расчёты.');return
   }
  }catch(e){setStatus((e.message||String(e))+' Ручной экспорт JSON остаётся доступен.')}
  finally{busy=false;host.querySelectorAll('button').forEach(b=>b.disabled=false)}
 }
 host.onclick=e=>{const b=e.target.closest('button[data-b60]');if(!b)return;e.preventDefault();run(b.dataset.b60,Number(b.dataset.i));};
 host.querySelector('details').addEventListener('toggle',e=>{if(e.target.open)run('refresh')});
}
const api={capture,unpack,save,list,load,remove,mount,exportBlob,DB,STORE,LIMIT};if(node)module.exports=api;else root.Backup60=api;
})(globalThis);
