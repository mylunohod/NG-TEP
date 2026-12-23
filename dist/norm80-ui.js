/* Separate normative register UI. No writes to Model, Norm72, or project state. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Norm80UI=api})(globalThis,function(root){
'use strict';
const STORAGE='ng-norm80-register-v1';
const labels={
parking_long_per_1000:'Парковки длительного хранения / 1000 жителей',parking_guest_per_1000:'Гостевые парковки / 1000 жителей',
parking_long_m2_per_space:'Площадь на 1 машино-место',parking_guest_per_1000_m2:'Гостевые места / 1000 м²',
parking_on_site_percent:'Парковки на участке',charging_percent:'Зарядные места',
school_per_1000:'Места в школе / 1000 жителей',doo_per_1000:'Места в ДОУ / 1000 жителей',
green_m2_per_person:'Озеленение на жителя',kids_m2_per_person:'Детские площадки на жителя',sport_m2_per_person:'Спортивные площадки на жителя',
kz_percent:'Коэффициент застройки',kpd_ratio:'Коэффициент плотности застройки',floors_max:'Предельная этажность',max_height_m:'Предельная высота',
water_l_per_person_day:'Вода: удельный расход (ориентир)',electric_kw_per_unit:'ЭОМ: удельная мощность (ориентир)',heat_w_per_m2:'Тепло: удельная мощность (ориентир)'};
const regionLabels={tver:'Тверская область',yaroslavl:'Ярославская область',samara:'Самарская область'};
const domainLabels={parking:'Парковки',social:'Школы и ДОУ',landscaping:'Благоустройство',zoning:'Градостроительные параметры',networks:'Инженерные сети'};
const statuses={pending:'На проверке',approved:'Подтверждено в реестре',rejected:'Отклонено',value:'Числовое значение',unknown:'Не установлено по документу',regulation_not_set:'Регламент не установлен',conflict:'Противоречие'};
const changes={added:'Новая запись',changed:'Значение / статус изменён',evidence_changed:'Основание изменено',unchanged:'Без изменения в реестре',not_proposed:'Не включено в новую редакцию; не отменено',conflict:'Противоречивые основания'};
const watchStatuses={manual_only:'Ручная проверка',not_checked:'Не проверялось',unchanged:'Каталог без видимых изменений',baseline:'Первое наблюдение, не редакция',candidate:'Изменение источника, на проверке',unavailable:'Источник недоступен',blocked:'Запрос не выполнен',needs_review:'Требуется проверка'};
const today=()=>new Date().toISOString().slice(0,10);
function secureUrl(x){try{if(typeof x!=='string'||/\s|\\/.test(x))return null;const u=new URL(x);return u.protocol==='https:'&&u.hostname&&!u.username&&!u.password&&(!u.port||u.port==='443')?u.href:null}catch{return null}}
const fmt=(x)=>x===null||x===undefined?'—':String(x);
function parseNumber(raw){raw=String(raw).trim();return /^\d+(?:[.,]\d+)?$/.test(raw)?Number(raw.replace(',','.')):NaN;}
function mount(host,opts={}){
 if(!host||!root.Norm80Engine||!root.Norm80Data)return null;
 const E=root.Norm80Engine, D=root.Norm80Data,doc=host.ownerDocument||root.document;
 const node=(tag,text,cls)=>{const a=doc.createElement(tag);if(text!==undefined)a.textContent=String(text);if(cls)a.className=cls;return a;};
 const add=(parent,tag,text,cls)=>{const el=node(tag,text,cls);parent.append(el);return el;};
 function button(parent,text,fn,primary=false){const b=add(parent,'button',text,primary?'n80-btn n80-primary':'n80-btn');b.type='button';b.addEventListener('click',fn);return b;}
 function link(parent,text,url){const safe=secureUrl(url);if(!safe){add(parent,'span',text);return;}const a=add(parent,'a',text,'n80-link');a.href=safe;a.target='_blank';a.rel='noopener noreferrer';}
 function details(parent,title,open=false){const el=add(parent,'details',undefined,'n80-card');el.open=open;add(el,'summary',title);return el;}
 function field(parent,label,kind='text',value=''){const box=add(parent,'label',undefined,'n80-field');add(box,'span',label);
  const x=add(box,kind==='textarea'?'textarea':'input');if(kind!=='textarea')x.type=kind;x.setAttribute('aria-label',label);x.value=value;return x;}
 function select(parent,label,options,selected){const box=add(parent,'label',undefined,'n80-field');add(box,'span',label);
  const s=add(box,'select');s.setAttribute('aria-label',label);for(const [v,t] of options){const o=add(s,'option',t);o.value=v;}if(selected!==undefined)s.value=selected;return s;}
 function checkbox(parent,label){const box=add(parent,'label',undefined,'n80-check');const x=add(box,'input');x.type='checkbox';x.setAttribute('aria-label',label);add(box,'span',label);return x;}
 function msg(el,text,isError=false){el.textContent=text;el.classList.toggle('n80-error',isError);}
 function card(parent,title){const x=add(parent,'section',undefined,'n80-card');add(x,'h3',title);return x;}
 host.replaceChildren();
 const shell=add(host,'section',undefined,'norm80');
 add(shell,'h2','Нормативная база и изменения');
 add(shell,'p','Ранний пилот. Проверка источников и отдельный журнал решений инженера. Нормы расчетного ядра автоматически не меняются.','n80-lead');
 const notice=add(shell,'div','Проверяем доступность реестра…','n80-notice');notice.setAttribute('role','status');
 const controls=add(shell,'div',undefined,'n80-actions');
 const reloadBtn=button(controls,'Обновить статус',()=>load());
 const downloadBtn=button(controls,'Экспорт журнала JSON',()=>exportRegistry());downloadBtn.disabled=true;
 const sourcesBox=details(shell,'Источники и действующая база из загруженных документов',true);
 const sourceNote=add(sourcesBox,'p','Базовая редакция — историческая загрузка, не подтверждение действующей редакции. Даты и оригинал проверяет специалист.');
 const baseGrid=add(sourcesBox,'div',undefined,'n80-grid');
 for(const b of D.baseline||[]){const d=add(baseGrid,'article',undefined,'n80-tile');add(d,'strong',b.title);add(d,'p',fmt(b.act));add(d,'p','Загруженная редакция: '+fmt(b.edition));const s=(D.sources||[]).find(x=>x.id===b.source);if(s)link(d,'Открыть источник',s.url);}
 const sourceDetails=details(sourcesBox,'Все источники и ограничения',false);
 for(const s of D.sources||[]){const d=add(sourceDetails,'div',undefined,'n80-row');link(d,s.title,s.url);add(d,'p',fmt(s.region)+' · '+fmt(s.kind)+' · '+(s.monitor?'Мониторинг каталога доступен':'Ручной режим'));add(d,'p',s.note||'');add(d,'small',s.verification||'');}
 const refs=details(sourcesBox,'Справочный комплект СП и других регионов',false);
 add(refs,'p','Справочный перечень ранее полученных документов. Актуальность редакций и применимость к проекту требуют проверки. Не подключено автоматически.');
 for(const [caption,rows] of [['СП и федеральные документы',D.federal||[]],['Дополнительные регионы вне пилота',D.additionalRegional||[]]]){
  add(refs,'h3',caption);if(!rows.length)add(refs,'p','Нет записей в справочном перечне.');
  for(const item of rows){const row=add(refs,'div',undefined,'n80-row');add(row,'strong',item.title||'Без названия');if(item.act)add(row,'p',item.act);if(item.edition)add(row,'p',item.edition);if(item.note)add(row,'small',item.note);}
 }
 const watch=card(shell,'Наблюдения за источниками');
 add(watch,'p','Наблюдение фиксирует изменение каталога/страницы, а не утверждённые правовые изменения.');
 const watchStatus=add(watch,'p','Проверяем подключение…');
 const watchBtn=button(watch,'Проверить источники',()=>checkWatch());watchBtn.disabled=true;
 const watchList=add(watch,'div',undefined,'n80-grid');
 const watchCandidates=add(watch,'div');
 const form=details(shell,'Добавить кандидат на проверку инженером',false);
 add(form,'p','Внесите точные сведения из официальной публикации. Не вводите оценочное значение как норматив. Для документа без числовых изменений отметьте «Только документ».');
 const formGrid=add(form,'div',undefined,'n80-fields');
 const choice=select(formGrid,'Базовый акт (необязательно)',[['','Выбрать вручную'],...(D.baseline||[]).map(b=>[b.id,b.title])]);
 const title=field(formGrid,'Название документа');
 const docId=field(formGrid,'Идентификатор акта (номер / ID)');
 const rev=field(formGrid,'Редакция / номер изменения');
 const url=field(formGrid,'Ссылка на официальную публикацию','url');url.placeholder='Прямая ссылка на документ';
 const pub=field(formGrid,'Дата публикации','date');
 const eff=field(formGrid,'Дата вступления в силу','date');
 const reg=select(formGrid,'Регион',Object.entries(regionLabels));
 const city=field(formGrid,'Муниципалитет (точное название)');
 const allCity=checkbox(formGrid,'Применяется ко всем муниципалитетам региона');
 const zone=field(formGrid,'Территориальная зона (точное обозначение)');
 const allZone=checkbox(formGrid,'Применяется ко всем зонам');
 const min=field(formGrid,'Этажность, от','number');
 const max=field(formGrid,'Этажность, до','number');
 min.min='1';max.min='1';min.step='1';max.step='1';
 const allFloors=checkbox(formGrid,'Применяется ко всей этажности');
 [[allCity,[city]],[allZone,[zone]],[allFloors,[min,max]]].forEach(([x,fields])=>x.addEventListener('change',()=>fields.forEach(f=>{f.disabled=x.checked;if(x.checked)f.value='';})));
 choice.addEventListener('change',()=>{const b=(D.baseline||[]).find(x=>x.id===choice.value);if(!b)return;
  title.value=b.title;docId.value=b.id;reg.value=b.region;
  city.value=b.city||'';allCity.checked=b.city===null;city.disabled=allCity.checked;
  url.value=''; // Require exact publication rather than a generic source catalog.
 });
 const docOnly=checkbox(form,'Только документ, без изменения показателей');
 const metricArea=add(form,'div',undefined,'n80-metrics');
 const metricRows=[];
 function addMetric(){
  const row=add(metricArea,'div',undefined,'n80-tile');const g=add(row,'div',undefined,'n80-fields');
  const key=select(g,'Показатель',Object.keys(E.METRICS).map(k=>[k,labels[k]||k]));
  const unit=field(g,'Единица измерения','text');unit.readOnly=true;
  const status=select(g,'Значение / статус',[['value','Числовое значение'],['unknown','Неизвестно / не подтверждено'],['regulation_not_set','Регламент не установлен']]);
  const number=field(g,'Значение','text');number.inputMode='decimal';
  const evidence=field(g,'Основание: пункт, таблица, страница','textarea');
  const affected=checkbox(row,'Дополнительно затрагивает инженерные сети');
  function refresh(){const m=E.METRICS[key.value];unit.value=m.unit;affected.disabled=m.domain==='networks';if(affected.disabled)affected.checked=false;number.disabled=status.value!=='value';if(number.disabled)number.value='';}
  key.addEventListener('change',refresh);status.addEventListener('change',refresh);refresh();
  const item={row,key,status,number,evidence,affected};metricRows.push(item);
  button(row,'Убрать показатель',()=>{const i=metricRows.indexOf(item);if(i>=0)metricRows.splice(i,1);row.remove();});
 }
 addMetric();
 const more=button(form,'Добавить показатель',addMetric);
 docOnly.addEventListener('change',()=>{metricArea.hidden=docOnly.checked;more.hidden=docOnly.checked;});
 const formMsg=add(form,'p','','n80-message');formMsg.setAttribute('role','status');
 const stageBtn=button(form,'Сохранить кандидата на проверку',()=>stage(),true);stageBtn.disabled=true;
 const register=card(shell,'Кандидаты, решения и журнал');
 const emptyMessage=add(register,'p','Загрузка…');
 const entries=add(register,'div',undefined,'n80-entries');
 const preview=details(shell,'Применимость утверждённых записей (справочно)',false);
 add(preview,'p','Проверка отдельного реестра на указанные дату и параметры. Данные не переносятся в проект и не подтверждают нормативное соответствие.');
 const previewFields=add(preview,'div',undefined,'n80-fields');
 const pRegion=select(previewFields,'Регион проверки',Object.entries(regionLabels));
 const pCity=field(previewFields,'Муниципалитет проверки');
 const pZone=field(previewFields,'Территориальная зона проверки');
 const pFloors=field(previewFields,'Этажность проверки','number');pFloors.min='1';pFloors.step='1';
 const pDate=field(previewFields,'Дата применимости','date',today());
 const previewMsg=add(preview,'p','','n80-message');
 const previewList=add(preview,'div',undefined,'n80-grid');
 button(preview,'Показать применимые записи',()=>previewValues());
 for(const ctrl of [pRegion,pCity,pZone,pFloors,pDate])ctrl.addEventListener('change',()=>{previewList.replaceChildren();msg(previewMsg,'Параметры изменились. Выполните проверку повторно.');});
 function previewValues(){
  previewList.replaceChildren();try{
   if(!['local','server'].includes(mode))throw new Error('Журнал недоступен.');
   if(!pCity.value.trim()||!pZone.value.trim()||!pFloors.value)throw new Error('Укажите муниципалитет, зону и этажность, чтобы исключить неполный контекст.');
   const result=E.active(registry,{region:pRegion.value,city:pCity.value.trim(),zone:pZone.value.trim(),floors:Number(pFloors.value),asOf:pDate.value});
   msg(previewMsg,result.values.length?'Применимых показателей в отдельном реестре: '+result.values.length:'Нет подтверждённых записей по указанным параметрам. Это не означает, что регламент отсутствует.');
   for(const v of result.values){const tile=add(previewList,'article',undefined,'n80-tile');add(tile,'strong',labels[v.key]||v.key);add(tile,'p',valueText(v));for(const src of v.sources||[]){link(tile,src.document.title+' · '+src.document.revision,src.document.url);add(tile,'small',src.evidence);}}
  }catch(e){msg(previewMsg,e.message,true);}
 }
 const live=()=>shell.isConnected;
 let registry=E.empty(),mode='loading',revision=null,busy=false;
 const setEnabled=()=>{stageBtn.disabled=busy||!['local','server'].includes(mode);reloadBtn.disabled=busy;downloadBtn.disabled=mode==='loading';watchBtn.disabled=busy||mode!=='server';};
 function id(){return root.crypto?.randomUUID?.()||('candidate-'+Date.now()+'-'+Math.random().toString(36).slice(2));}
 function localRead(){const raw=root.localStorage.getItem(STORAGE);return raw===null?E.empty():E.validate(JSON.parse(raw));}
 async function json(path,init={}){
  const res=await root.fetch(path,{cache:'no-store',credentials:'same-origin',redirect:'error',...init});
  if(!res.headers.get('content-type')?.includes('application/json')){const e=new Error('Нет JSON ответа');e.http=res.status;e.notJson=true;throw e;}
  const body=await res.json();if(!res.ok){const e=new Error(String(body.error||('HTTP '+res.status)));e.http=res.status;throw e;}return body;
 }
 async function mutate(path,body){
  const sess=await json('/api/session');if(typeof sess.session!=='string'||!sess.session)throw new Error('Сессия сервера не подтверждена');
  return json(path,{method:'POST',headers:{'Content-Type':'application/json','X-TEP-Session':sess.session},body:JSON.stringify(body)});
 }
 function acceptServer(response){if(!Number.isSafeInteger(response.revision)||response.revision<0)throw new Error('Некорректная версия реестра');registry=E.validate(response.registry);revision=response.revision;}
 async function load(){
  if(!live()||busy)return;busy=true;setEnabled();msg(notice,'Загрузка журнала…');
  try{
   if(root.location?.protocol==='file:')throw Object.assign(new Error('Статический режим'),{localFile:true});
   const response=await json('/api/normregistry');if(!live())return;acceptServer(response);mode='server';
   msg(notice,'Общий серверный журнал · редакция '+revision+'. Не связан с расчётным ядром.');
  }catch(e){
   if(!live())return;
   if(e.localFile||e.http===404||e.http===405||(e.notJson&&e.http===200)){
    try{registry=localRead();mode='local';msg(notice,'Локальный журнал этого браузера. Серверный мониторинг недоступен. Данные не переносятся между компьютерами.');}
    catch(err){mode='blocked';msg(notice,'Локальный журнал не прочитан; сохранение заблокировано, запись сохранена. '+err.message,true);}
   }else{mode='blocked';msg(notice,'Серверный журнал недоступен. Изменения заблокированы; локальная копия не используется вместо общей. '+e.message,true);}
  }finally{busy=false;if(live()){setEnabled();renderRegistry();if(mode==='server')loadWatch();else{watchList.replaceChildren();watchCandidates.replaceChildren();msg(watchStatus,'Мониторинг доступен только на сервере.');}}}
 }
 async function save(next){
  if(busy||!['server','local'].includes(mode))throw new Error('Журнал недоступен');
  busy=true;setEnabled();let saved=false;
  try{
   if(mode==='server'){acceptServer(await mutate('/api/normregistry',{baseRevision:revision,registry:next}));}
   else{
    // Do not silently overwrite a journal updated from another browser tab.
    if(JSON.stringify(localRead())!==JSON.stringify(registry))throw Object.assign(new Error('Журнал изменён в другой вкладке. Нажмите «Обновить статус». Введённые данные сохранены на экране.'),{http:409});
    root.localStorage.setItem(STORAGE,JSON.stringify(next));registry=next;
   }
   saved=true;
  }catch(e){if(e.http===409)throw new Error('Журнал был обновлён. Нажмите «Обновить статус» и сравните записи повторно.');throw e;}
  finally{busy=false;if(live()){setEnabled();if(saved)renderRegistry();}}
 }
 async function stage(){
  try{
   msg(formMsg,'');if(!secureUrl(url.value.trim()))throw new Error('Введите корректную HTTPS-ссылку на публикацию.');
   if(!allCity.checked&&!city.value.trim())throw new Error('Укажите муниципалитет или явно подтвердите общую применимость.');
   if(!allZone.checked&&!zone.value.trim())throw new Error('Укажите зону или явно подтвердите общую применимость.');
   if(!allFloors.checked&&(!min.value||!max.value))throw new Error('Укажите оба значения этажности либо явно подтвердите общую применимость.');
   if(!docOnly.checked&&!metricRows.length)throw new Error('Добавьте показатель или выберите «Только документ».');
   const values=docOnly.checked?[]:metricRows.map(m=>{const info=E.METRICS[m.key.value];return {key:m.key.value,unit:info.unit,status:m.status.value,value:m.status.value==='value'?parseNumber(m.number.value):null,evidence:m.evidence.value.trim(),domains:[info.domain,...(m.affected.checked&&info.domain!=='networks'?['networks']:[])]};});
   const candidate={id:id(),document:{id:docId.value.trim(),title:title.value.trim(),revision:rev.value.trim(),url:url.value.trim(),publishedAt:pub.value,effectiveFrom:eff.value},
    scope:{region:reg.value,city:allCity.checked?null:city.value.trim(),zone:allZone.checked?null:zone.value.trim(),floorMin:allFloors.checked?null:Number(min.value),floorMax:allFloors.checked?null:Number(max.value)},values};
   await save(E.stage(registry,candidate));if(live())msg(formMsg,'Кандидат сохранён. Ни одна норма расчёта не изменена.');
  }catch(e){if(live())msg(formMsg,e.message,true);}
 }
 function exportRegistry(){
  try{const b=new Blob([JSON.stringify(registry,null,2)],{type:'application/json'}),u=URL.createObjectURL(b),a=node('a');
   a.href=u;a.download='norm80-register-'+today()+'.json';shell.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);
  }catch(e){msg(notice,'Экспорт не выполнен: '+e.message,true);}
 }
 function valueText(v){return v?((v.status==='value'?fmt(v.value)+' '+v.unit:statuses[v.status]||v.status)+(v.evidence?' · '+v.evidence:'')):'Нет записи в реестре';}
 function renderRegistry(){
  if(!live())return;entries.replaceChildren();previewList.replaceChildren();msg(previewMsg,'');
  const pending=registry.candidates.filter(c=>E.status(registry,c.id)==='pending').length;
  msg(emptyMessage,registry.candidates.length?'Всего: '+registry.candidates.length+' · На проверке: '+pending:'Журнал пуст. Историческая база выше не переносится автоматически.');
  for(const c of registry.candidates.slice().reverse()){
   const st=E.status(registry,c.id),e=details(entries,c.document.title+' · '+statuses[st],st==='pending');
   add(e,'p',c.document.revision+' · опубликован: '+c.document.publishedAt+' · вступление: '+c.document.effectiveFrom);link(e,'Источник',c.document.url);
   add(e,'p',(regionLabels[c.scope.region]||c.scope.region)+' · '+(c.scope.city||'Все муниципалитеты')+' · '+(c.scope.zone||'Все зоны')+' · '+(c.scope.floorMin===null?'Вся этажность':c.scope.floorMin+'–'+c.scope.floorMax+' эт.'));
   const decision=registry.history.find(h=>h.candidateId===c.id&&h.type!=='staged');
   const asOf=decision?.review?.at||today();
   const d=E.diff(registry,c.id,{asOf});
   add(e,'p','Редакция до: '+(d.documentChange.before?.revision||'Нет записи в отдельном реестре')+' → '+c.document.revision);
   add(e,'p','Затрагивает: '+(d.domains.map(k=>domainLabels[k]||k).join(', ')||'Только документ или нет изменений зарегистрированных значений'));
   if(d.changes.length){const list=add(e,'div',undefined,'n80-grid');for(const x of d.changes){const tile=add(list,'article',undefined,'n80-tile');
    add(tile,'strong',labels[x.key]||x.key);add(tile,'small',changes[x.type]||x.type);add(tile,'p','До: '+valueText(x.before));add(tile,'p','Предложение: '+(x.after?valueText(x.after):'Не предложено'));
    for(const src of x.sourcesBefore||[])link(tile,'Предыдущее основание: '+src.document.revision,src.document.url);
   }}else add(e,'p','Показатели не внесены.');
   if(decision){add(e,'p','Решение: '+statuses[st]+' · '+decision.review.reviewer+' · '+decision.review.at);add(e,'p',decision.review.note);if(st==='approved'&&c.document.effectiveFrom>today())add(e,'p','Подтверждено, но ещё не вступило в силу.');}
   if(st==='pending'){
    const rg=add(e,'div',undefined,'n80-fields');const who=field(rg,'Инженер / ФИО');const when=field(rg,'Дата решения','date',today());const note=field(rg,'Основание решения','textarea');
    const attest=checkbox(e,'Я сверил официальный документ, редакцию, дату вступления, применимость и единицы измерения. Понимаю, что расчётное ядро не изменится.');
    const m=add(e,'p','','n80-message');const actions=add(e,'div',undefined,'n80-actions');
    const action=async (accept)=>{try{
      if(!attest.checked)throw new Error('Подтвердите проверку инженером.');
      if(when.value>today())throw new Error('Дата решения не может быть будущей.');
      const review={reviewer:who.value.trim(),note:note.value.trim(),at:when.value};
      await save((accept?E.approve:E.reject)(registry,c.id,review));
    }catch(err){msg(m,err.message,true);if(!m.isConnected)msg(notice,err.message,true);}};
    const a=button(actions,'Подтвердить в реестре',()=>action(true),true),b=button(actions,'Отклонить',()=>action(false));a.disabled=b.disabled=busy||!['server','local'].includes(mode);
   }
  }
 }
 function renderWatch(data){
  watchList.replaceChildren();watchCandidates.replaceChildren();
  if(!Array.isArray(data.sources)||!Array.isArray(data.candidates))throw new Error('Неожиданный формат статуса мониторинга');
  msg(watchStatus,data.checking?'Идёт наблюдение…':'Источники: '+data.sources.length+' · Изменения для проверки: '+data.candidates.length);
  for(const s of data.sources){const tile=add(watchList,'article',undefined,'n80-tile');link(tile,s.title,s.url);
   add(tile,'p',watchStatuses[s.status]||s.status||'Статус неизвестен');if(s.lastCheck)add(tile,'small',fmt(s.lastCheck.checked_at||s.lastCheck.observed_at||s.lastCheck.at||s.lastCheck.reason));
  }
  for(const c of data.candidates){const d=add(watchCandidates,'div',undefined,'n80-row');link(d,c.title,c.url);add(d,'p','Обнаружено: '+fmt(c.detectedAt)+' · Изменение требует проверки. Не нормативное решение.');add(d,'small','Отпечаток: '+fmt(c.digest));}
 }
 async function loadWatch(){
  try{const data=await json('/api/normwatch');if(live())renderWatch(data);}
  catch(e){if(live())msg(watchStatus,'Не удалось получить наблюдения. '+e.message,true);}
 }
 async function checkWatch(){
  if(busy||mode!=='server')return;busy=true;setEnabled();msg(watchStatus,'Проверяем ограниченный список источников…');
  try{const data=await mutate('/api/normwatch/check',{});if(live())renderWatch(data);}
  catch(e){if(live())msg(watchStatus,'Проверка не завершена. '+e.message,true);}
  finally{busy=false;if(live()){setEnabled();}}
 }
 load();
 return {refresh:load};
}
return Object.freeze({mount,secureUrl,parseNumber});
});
