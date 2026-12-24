(function(root){
'use strict';
const P=root.Parcel46,G=root.Map30;
const el=k=>document.getElementById('m30'+k);
const number=(n,d=2)=>Number.isFinite(n)?n.toLocaleString('ru-RU',{maximumFractionDigits:d}):'—';
const date=t=>t&&Number.isFinite(Date.parse(t))?new Date(t).toLocaleString('ru-RU'):'не указана';
const source=c=>c.channel==='egrn'?'ЕГРН XML · '+c.file+' · '+(c.reg||'без номера'):c.channel==='api'?'Земеля.API':c.channel==='demo'?'Демо Земеля.API':c.channel==='nspd'?'НСПД · '+c.file:'Импорт JSON';
function outline(shape,cn){
 if(!shape)return '<div class="cpEmpty">Граница отсутствует</div>';
 const pts=shape.polys.flat(2),xs=pts.map(t=>t[0]),ys=pts.map(t=>t[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
 const m=Math.min(284/(w||1),185/(h||1));
 const draw=poly=>poly.map(r=>'M'+r.map(([a,b])=>(160+(a-x-w/2)*m).toFixed(2)+','+(110-(b-y-h/2)*m).toFixed(2)).join('L')+'Z').join('');
 const edge=shape.polys.map(draw).join('');
 return '<svg viewBox="0 0 320 220" role="img" aria-label="Граница ЗУ '+esc(cn)+' и пересечения"><path d="'+edge+'" fill="#c6e5ed" fill-rule="evenodd"/>'+shape.zones.flatMap((z,i)=>z.map(p=>'<path d="'+draw(p)+'" fill="#7954af" fill-opacity=".08" stroke="#705397" stroke-width=".8" fill-rule="evenodd"><title>Пересечение '+(i+1)+'</title></path>')).join('')+'<path d="'+edge+'" fill="none" stroke="#104563" stroke-width="2"/></svg>'
}
const block=`<section class="cp46" aria-label="Кадастровые сведения">
 <div class="cpRow"><button id="m30Online" class="primary" type="button">Получить по номеру</button>
 <button id="m30Try" type="button">Демо API</button>
 <a href="https://nspd.gov.ru/map" target="_blank" rel="noopener noreferrer">Открыть НСПД ↗</a>
 <button type="button" id="m30Copy">Копировать номер</button><button type="button" id="m30Compare75">Единая карточка участка</button>
 <label>Карточки в проекте<select id="m30Cards"></select></label></div>
 <div id="m30Connection" class="cpHelp" role="status"></div>
 <details><summary>Поиск через сервер Земеля.API</summary>
 <p>Демо-запрос использует общедоступный демонстрационный номер. Личный ключ задаётся только на сервере. Каждый запрос подтверждается отдельно и может расходовать квоту; автоматических повторов нет.</p>
 <p>При поиске по номеру поставщику передаётся кадастровый номер и перечень полей, при поиске по точке — координаты и перечень полей. Проект и документы остаются в вашем браузере. Без ключа доступны импорт JSON, выписка ЕГРН и НСПД.</p></details>
 ${root.Point77?.block||''}
 <details id="m30Egrn"><summary>Импорт выписки ЕГРН (XML) · без интернета</summary>
 <p>Распакуйте выписку и выберите XML земельного участка. Обрабатывается в браузере, без отправки файла. Сначала появится карточка; в паспорт значения переносятся только после сверки. Подпись не проверяется.</p>
 <label><input type="checkbox" id="m30Metric"> В выписке проверены метрическая система координат и оси X — север, Y — восток. Импортировать только простой замкнутый контур.</label>
 <div class="cpRow"><label class="file27">Выбрать XML<input type="file" id="m30XML" accept=".xml,application/xml,text/xml"></label></div>
 <small>Зоны, сложные контуры и отверстия требуют отдельной сверки. Не отмечайте метрическую систему, если она неизвестна.</small></details>
 <details><summary>Импорт справки НСПД · PDF / TXT (без OCR)</summary>
 <p>Откройте на портале НСПД «Градостроительная проработка онлайн», сформируйте справку одного земельного участка. Обработка локально. Ранний шаблон импорта: проверьте извлечение и оригинал, неподдерживаемые таблицы вводятся вручную.</p>
 <div class="cpRow"><label class="file27">Выбрать PDF / TXT<input type="file" id="m30NSPD" accept=".pdf,.txt,application/pdf,text/plain"></label></div>
 <label>Либо вставьте читаемый текст справки<textarea id="m30NSPDText" rows="5"></textarea></label>
 <button id="m30NSPDPaste" type="button">Предпросмотр справки</button>
 <small>Без проверенных координат карта не создаётся, зоны не считаются свободными от ограничений. Извлечение не подтверждает нормы.</small></details>
 <div id="m30Unified75" hidden></div><div id="m30Notice" role="status" aria-live="polite"></div><div id="m30Preview" hidden></div></section>`;
function attach({stateRef,region,query,show,clear,refresh,getMap=()=>null,armMap=()=>{}}){
 const host=el('Preview'),button=el('Online'),test=el('Try'),note=el('Notice'),saved=el('Cards');
 let serial=0,session=null,active=null,requestPending=false,pointPanel=null;
 const valid=()=>state===stateRef&&el('Preview')===host;
 function inform(s,bad=false){note.textContent=s;note.className=bad?'mwarn':'cpInfo'}
 function reset(){
  serial++;active=null;host.hidden=true;host.innerHTML='';inform('');saved.value='';
 }
 function cards(){
  saved.innerHTML='<option value="">Выбрать карточку</option>'+Sources75.cards(stateRef).map((v,i)=>'<option value="'+i+'">'+esc(v.cad)+' · '+esc(R.profiles[v.region]?.city||v.region)+' · '+esc(source(v))+' · '+esc(v.when||v.received||'без даты')+'</option>').join('');
 }
 cards();
 el('Compare75').onclick=()=>{try{const cad=P.id(query()),rr=region(),rows=Sources75.compare(stateRef,cad,rr),panel=el('Unified75'); panel.hidden=false;panel.innerHTML='<h3>Единая карточка · '+esc(cad)+'</h3><p>Справочно. Не заменяет паспорт и проверку документов; непривязанные ПЗЗ не участвуют в сравнении.</p><div class="scroll"><table><thead><tr><th>Поле</th><th>Источник / дата / страница</th><th>Значение</th><th>Статус</th></tr></thead><tbody>'+rows.map(r=>r.values.length?r.values.map(v=>'<tr><td>'+esc(r.label)+'</td><td>'+esc([v.source,v.file,v.date||v.received,v.page].filter(Boolean).join(' · '))+(v.quote?'<br><small>'+esc(v.quote)+'</small>':'')+'</td><td>'+esc(v.value??'—')+'</td><td>'+esc(v.bound?r.status:'Не привязан к ЗУ')+'</td></tr>').join(''):'<tr><td>'+esc(r.label)+'</td><td>—</td><td>—</td><td>Нет данных</td></tr>').join('')+'</tbody></table></div><button id="m30UnifiedExcel75" type="button">Excel источников</button><button id="m30UnifiedClose75" type="button">Закрыть сравнение</button>';el('UnifiedClose75').onclick=()=>{panel.hidden=true;panel.innerHTML=''};el('UnifiedExcel75').onclick=()=>AuditUI.download(NGExcel.write({'Источники':[['Поле','Источник','Документ','Дата','Получено / принято','Страница','Цитата','Значение','Статус'],...rows.flatMap(r=>r.values.length?r.values.map(v=>[r.label,v.source,v.file,v.date,v.received,v.page,v.quote,v.value,v.bound?r.status:'Не привязан']):[[r.label,'','','','','','',null,'Нет данных']])]}),'Источники_'+cad.replaceAll(':','_')+'.xlsx')}catch(e){inform(e.message,true)}};
 const status=el('Connection');
 function connection(s){
  session=s;button.disabled=requestPending||!s?.configured;test.disabled=requestPending||!s;pointPanel?.connect(s,requestPending);
  status.textContent=s?.transport==='web74'?(s.configured?'Подключён серверный ключ Земели. Каждый запрос подтверждается отдельно и может расходовать квоту.':'Демо доступно. Личный серверный ключ пока не подключён.') : s?.configured?'Личный ключ подключён до закрытия сервера. Запрос по номеру может расходовать квоту.':s?'Доступна проверка на демо-номере. Для своего участка запустите START_API.bat.':'Для онлайн-поиска нужен настроенный сервер или START_API.bat. Здесь работают сохранённые карты и импорт JSON.';
 }
 pointPanel=root.Point77?.attach({request:requestPoint,invalidate:reset,getMap,armMap});
 connection(null);
 if(location.protocol==='https:'){
  fetch('/api/session',{cache:'no-store',redirect:'error'}).then(r=>r.ok?r.json():null).then(s=>{if(valid()&&s?.session&&(location.protocol!=='https:'||s.transport==='web74'))connection(s)}).catch(()=>{if(valid())connection(null)});
 }
 function paint(result,stored=false){
  const c=result.card,ref=c.egrnArea??c.verified??c.declared,project=stateRef;
  const old=project.parcels46?.find(t=>t.cad===c.cad&&t.region===c.region);
  const oldMap=project.maps30?.find(t=>t.cad===c.cad&&t.region===c.region);
  const area=oldMap?G.geometry(oldMap).land:null;
  const ids=[...new Set([project.gip?.land?.cad,project.decision35?.land?.main?.cad,project.planning?.site?.demo?'':project.planning?.site?.cad].flatMap(x=>Review34.cad(x)))];
  const matches=ids.length===1&&ids[0]===c.cad&&project.opt.region===c.region;
  const planned=matches&&project.opt.scope!=='separate'?Model.n(project.shared?.land):null;
  const otherSource=!!old&&old.channel!==c.channel&&(old.channel==='nspd'||c.channel==='nspd');
  const can=!stored&&!!c.region&&c.region===project.opt.region&&!result.sample&&!result.pointForeign;
  const pair=(label,value)=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value||'—')+'</dd></div>';
  const sqm=x=>Number.isFinite(x)?number(x)+' м²':'—';
  const content=[...(c.channel==='egrn'?[['Площадь по выписке',sqm(c.egrnArea)],['Система координат',c.crs],['Номер выписки',c.reg]]:[]),[c.channel==='nspd'?'Площадь по справке (не подтверждена)':'Уточнённая площадь',sqm(c.verified)],['Декларированная',sqm(c.declared)],['По контуру ≈',sqm(c.area)],
   ['Контур минус сведения',sqm(ref&&c.area?c.area-ref:null)],['Проектный ЗУ',sqm(planned)],[stored?'Карта проекта':'Прежняя карта',sqm(area)],
   ['Категория земель',c.category],['Статус',c.status],['Кадастровая стоимость',c.cost?number(c.cost)+' ₽':'—'],['ВРИ по документу',c.use],['Зоны ПЗЗ',c.pzz.join(' / ')],['Прежняя карточка',old&&!stored?sqm(old.egrnArea??old.verified??old.declared):'—'],...(old&&!stored&&otherSource?[['Прежний источник',source(old)],['Прежний адрес',old.address],['Прежний ВРИ',old.use]]:[])];
  active={result,q:query(),rr:region(),before:JSON.stringify([project.parcels46,project.maps30,project.opt.region,project.sources75]),pointBefore:result.point77?JSON.stringify(project):null};
  host.innerHTML='<div class="cpTitle"><div><small>'+esc(source(c))+' · '+(stored?'сохранённая карточка':'предпросмотр')+'</small><h2>'+esc(c.cad)+'</h2></div><button id="m30Close" type="button">Закрыть</button></div>'+
   '<p>'+esc(c.address||'Адрес не указан')+'</p><div class="cpGrid"><div class="cpImage">'+outline(result.shape,c.cad)+'<small>'+(stored?'Показана карта проекта. При сохранении только карточки контур и зоны могут относиться к другой дате.':'Синим показана граница, фиолетовым — пересечения')+'</small></div><dl>'+content.map(t=>pair(...t)).join('')+'</dl></div>'+
   '<p class="cpHelp">'+((c.channel==='egrn'||c.channel==='nspd')?'Дата документа — '+esc(c.when||'не указана'):'Дата поставщика — '+esc(date(c.when)))+' · Получено — '+esc(date(c.received))+' · Площади пересечений не суммируются.</p>'+
   ((c.channel==='nspd'&&c.evidence)?'<details><summary>Исходные фрагменты справки</summary>'+Object.entries(c.evidence).map(([k,v])=>'<p>Стр. '+esc(v.page)+' · '+esc(v.quote)+'</p>').join('')+'</details>':'')+'<details><summary>Ограничения и ЗОУИТ · '+c.zones.length+'</summary>'+c.zones.map(z=>'<p><b>'+esc(z.reg)+' '+esc(z.name)+'</b><br>'+esc(z.status)+' · '+sqm(z.amount)+'<br>'+esc(z.restriction)+'</p>').join('')+'</details>'+
   '<div class="cpWarn">'+[...c.errors,...(otherSource?['Другой источник сохранится отдельно. Сопоставьте расхождения и выбирайте поля паспорта вручную.']:[]),...(ids.length&&!matches?['Номер или состав участков отличается от текущего расчёта.']:[]),...(ref&&c.area&&Math.abs(c.area-ref)>Math.max(1,ref*.005)?['Расхождение площади свыше контрольного допуска. Сверьте границу и систему координат.']:[]),...(!stored&&c.region&&c.region!==project.opt.region?['Территория проекта отличается. Доступен только просмотр.']:[]),'Предварительные сведения. Проверьте полноту ограничений, ЕГРН, ГПЗУ и ПЗЗ.'].map(x=>'<div>'+esc(x)+'</div>').join('')+'</div>'+
   '<details open><summary>Единая карточка · сравнение источников</summary><p>Различия не означают ошибку документа. Принятые поля паспорта не заменяются; выберите источник и проверьте его вручную. Непривязанные документы не участвуют в сравнении.</p><div class="scroll"><table><thead><tr><th>Поле</th><th>Источник / дата / страница</th><th>Значение</th><th>Статус</th></tr></thead><tbody>'+Sources75.compare(project,c.cad,c.region,stored?null:c).map(r=>r.values.length?r.values.map(v=>'<tr><td>'+esc(r.label)+'</td><td>'+esc([v.source,v.file,v.date||v.received,v.page?'стр. '+v.page:''].filter(Boolean).join(' · '))+(v.quote?'<br><small>'+esc(v.quote)+'</small>':'')+'</td><td>'+esc(v.value??'—')+'</td><td>'+esc(v.bound?r.status:'Не привязан к ЗУ')+'</td></tr>').join(''):'<tr><td>'+esc(r.label)+'</td><td>—</td><td>—</td><td>Нет данных</td></tr>').join('')+'</tbody></table></div></details><div class="cpRow">'+(can&&result.map?'<button id="m30Use" type="button" class="primary">Сохранить карту и карточку</button>':'')+(can?'<button id="m30Only" type="button">Сохранить только карточку</button>':'')+
   (stored&&c.status!=='Учебные данные'?'<button type="button" id="m30Passport">Выбрать поля для паспорта</button>':'')+
   '<button id="m30Sheet" type="button">Карточка Excel</button></div><small>Площадь ТЭП, параметры концепции и подтверждённые поля паспорта не заменяются.</small>';
  host.hidden=false;el('Close').onclick=reset;
  if(root.Geo781&&c.channel==='api'&&!result.sample&&!result.pointForeign&&matches){
   const initial=JSON.stringify(project);
   root.Geo781.attach(host,{cad:c.cad,session:()=>session,valid:()=>valid()&&active?.result===result&&query()===active.q&&region()===active.rr&&JSON.stringify(project)===initial});
  }

  if(el('Passport'))el('Passport').onclick=()=>{try{LandDocUI.readCard(c)}catch(e){inform(e.message,true)}};
  el('Sheet').onclick=()=>AuditUI.download(NGExcel.write({'Сведения ЗУ':[['Показатель','Значение'],['Номер',c.cad],['Адрес',c.address],['Источник',source(c)],[c.channel==='egrn'?'Дата выписки':'Дата ответа',c.channel==='egrn'?c.when:date(c.when)],['Получено',date(c.received)],...content,...(c.channel==='nspd'?Object.entries(c.evidence||{}).map(([k,v])=>['Цитата · '+k,'Стр. '+v.page+' · '+v.quote]):[]),...c.errors.map(s=>['Сверить',s])],'Источники':[['Поле','Источник','Документ','Дата','Получено / принято','Страница','Цитата','Значение','Статус'],...Sources75.compare(project,c.cad,c.region,stored?null:c).flatMap(r=>r.values.length?r.values.map(v=>[r.label,v.source,v.file,v.date,v.received,v.page,v.quote,v.value,v.bound?r.status:'Не привязан']):[[r.label,'','','','','','',null,'Нет данных']])],'ЗОУИТ':[['Номер','Наименование','Площадь в ЗУ, м²','Проверка','Содержание'],...c.zones.map(z=>[z.reg,z.name,z.amount,z.status,z.restriction])]}),'ЗУ_'+c.cad.replaceAll(':','_')+'.xlsx');
  function save(wantMap){
   try{
    if(!valid()||active?.result!==result||query()!==active.q||region()!==active.rr||active.before!==JSON.stringify([project.parcels46,project.maps30,project.opt.region,project.sources75]))throw Error('Данные изменились. Откройте свежий ответ.');
    if(result.pointForeign||result.point77&&(active.pointBefore!==JSON.stringify(project)||!root.Point77.matchesProject(project,query(),c.cad,region())))throw Error('Контекст проекта изменился или номер отличается. Откройте свежий ответ.');
    const next=Sources75.merge(project,result,wantMap);
    if(!confirm((old||wantMap&&oldMap?'Добавить новый источник? Прежняя карточка сохраняется, резервная копия выгружается в JSON. ':'')+'Сохранить '+(wantMap?'карту и карточку ':'карточку ')+c.cad+'? ТЭП не изменятся.'))return;
    if(old||wantMap&&oldMap)AuditUI.download(new Blob([JSON.stringify(NGSnapshot.pack([{id:'current',variant:'До обновления ЗУ',snapshot:project}]))],{type:'application/json'}),'До_обновления_ЗУ_'+c.cad.replaceAll(':','_')+'.json');
    Object.assign(project,next);storeCurrent();reset();cards();refresh();
    if(wantMap)show(result.map);else clear();
    inform('Сохранено в проекте · '+c.cad+(wantMap?' · Проверьте режимы.':' · Карта не менялась.')+' Откройте «Карточки в проекте» для просмотра. Сохраните резервную копию JSON.');
   }catch(e){inform(e.message,true)}
  }
  if(el('Use'))el('Use').onclick=()=>save(true);
  if(el('Only'))el('Only').onclick=()=>save(false);
 }
 saved.onchange=()=>{
  const c=Sources75.cards(stateRef)[saved.value];if(!c)return reset();
  reset();clear();el('Region').value=c.region;el('Query').value=c.cad;
  const p=stateRef.maps30?.find(v=>v.region===c.region&&v.cad===c.cad);
  if(p)show(p);
  paint({card:c,shape:p?{polys:p.polys,zones:p.zones.map(z=>z.polys)}:null},true)
 };
 function load(raw,expected,rr,channel){
  const result=P.preview(raw,expected,rr,channel);
  clear();el('Status').textContent='';paint(result);inform('Сведения получены. Проверьте их перед сохранением.');
 }
 async function request(isDemo){
  if(!session||!valid()||requestPending)return;
  try{
   const q=query(),rr=region(),cn=isDemo?P.demo:P.id(q),snapshot=JSON.stringify(stateRef);
   if(!confirm('Передать номер '+cn+' в Земеля.API? '+(isDemo?'Публичный демонстрационный запрос.':'Возможен расход платной квоты.')))return;
   requestPending=true;reset();const token=serial;connection(session);inform('Получаем сведения по '+cn+'…');
   const pending=fetch('/api/parcel',{method:'POST',headers:{'X-TEP-Session':session.session,'Content-Type':'application/json'},body:JSON.stringify({cad:cn,demo:isDemo,...(session.transport==='web74'?{consent:true}:{})}),redirect:'error',signal:AbortSignal.timeout(160000)});
   if(!isDemo)root.CadHistory?.record(cn);
   const res=await pending;
   const raw=await res.json();
   if(!valid()||serial!==token)return;
   if(!res.ok)throw Error(raw.error||'Ошибка сервиса '+res.status);
   if(q!==query()||rr!==region()||snapshot!==JSON.stringify(stateRef))throw Error('Проект или номер изменился. Ответ не применён.');
   load(raw,cn,rr,isDemo?'demo':'api')
  }catch(err){if(valid())inform(err.name==='TimeoutError'||err instanceof TypeError?'Нет ответа. Проверьте сервер и историю запросов перед повтором.':err.message,true)}
  finally{requestPending=false;if(valid())connection(session)}
 }
 async function requestPoint(point,report){
  if(!session?.configured||session.pointLookup!==true||!valid()||requestPending)return;
  try{
   const body=root.Point77.payload(point),q=query(),rr=region(),snapshot=JSON.stringify(stateRef);
   if(!confirm('Передать точку WGS84 (широта '+body.lat+'°, долгота '+body.lon+'°) в Земеля.API? Возможен расход платной квоты.'))return;
   requestPending=true;reset();const token=serial;connection(session);report('Получаем сведения по точке…');
   const res=await fetch('/api/parcel/point',{method:'POST',headers:{'X-TEP-Session':session.session,'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(160000)});
   const raw=res.status===204?null:await res.json();
   if(!valid())return;if(serial!==token){report('Контекст изменился. Ответ отброшен.');return;}
   if(q!==query()||rr!==region()||snapshot!==JSON.stringify(stateRef))throw Error('Проект или выбранный участок изменился. Ответ не применён.');
   if(res.status===204){report('По данным поставщика участок в этой точке не найден. Это не подтверждает отсутствие зарегистрированных прав или ограничений.');return}
   if(!res.ok)throw Error(raw?.error||'Ошибка сервиса '+res.status);
   const result=root.Point77.preview(raw,stateRef,q,rr,point);result.point77=true;
   // Preview only: preserve current query / contour until explicit save or normal selection.
   paint(result);report('Сведения получены. Сверьте номер, границу и источники. '+(result.pointForeign?'Доступен только просмотр.':'Для переноса данных требуется отдельное сохранение.'));host.scrollIntoView({block:'nearest'});
  }catch(err){if(valid())report(err.name==='TimeoutError'||err instanceof TypeError?'Нет ответа. Проверьте сервер и историю запросов перед повтором.':err.message,true)}
  finally{requestPending=false;if(valid())connection(session)}
 }
 el('Metric').onchange=()=>{reset();inform('Для новой настройки импортируйте XML заново.')};
 el('XML').onchange=async ev=>{
  const field=ev.target,f=field.files[0],q=query(),rr=region(),metric=el('Metric').checked,token=++serial,snapshot=JSON.stringify(stateRef);
  if(!f)return;
  try{
   const text=Egrn47.decode(await f.arrayBuffer());
   if(!valid()||token!==serial||q!==query()||rr!==region()||metric!==el('Metric').checked||snapshot!==JSON.stringify(stateRef))throw Error('Проект изменился. Повторите импорт.');
   const result=Egrn47.parse(text,f.name,rr,q,metric);if(!q)el('Query').value=result.card.cad;
   clear();paint(result);inform('Выписка прочитана. Сверьте реквизиты перед сохранением.');
  }catch(err){if(valid()){reset();inform(err.message,true)}}finally{field.value=''}
 };
 async function importNSPD(file){
  const q=query(),rr=region(),token=++serial,snapshot=JSON.stringify(stateRef);
  try{
   let pages, name=file?.name||'Вставленный текст справки';
   if(file){
    if(file.size>30*1024*1024)throw Error('Файл больше 30 МБ.');
    if(/\.pdf$/i.test(file.name))pages=await LandDocs.pdfPages(await file.arrayBuffer(),await LandDocUI.pdfLib(),null,false);
    else if(/\.txt$/i.test(file.name)){const b=await file.arrayBuffer();let t=new TextDecoder().decode(b);if(t.includes('\ufffd'))t=new TextDecoder('windows-1251').decode(b);pages=t.split('\f').map((text,i)=>({text,page:i+1}))}
    else throw Error('Поддерживается PDF с текстовым слоем или TXT.');
   }else pages=el('NSPDText').value.split('\f').map((text,i)=>({text,page:i+1}));
   if(!valid()||token!==serial||q!==query()||rr!==region()||snapshot!==JSON.stringify(stateRef))throw Error('Проект изменился. Повторите импорт.');
   const result=NSPD74.parse(pages,name,rr,q,stateRef);
   if(!q)el('Query').value=result.card.cad;
   clear();paint(result);inform('Справка прочитана. Сверьте цитаты и оригинал; сохранить можно только карточку.');
  }catch(err){if(valid()&&token===serial){reset();inform(err.message,true)}}
 }
 el('NSPD').onchange=async e=>{const f=e.target.files[0];if(f)await importNSPD(f);e.target.value=''};
 el('NSPDPaste').onclick=()=>importNSPD(null);
 button.onclick=()=>request(false);test.onclick=()=>request(true);
 el('Copy').onclick=async()=>{try{const cn=P.id(query());await navigator.clipboard.writeText(cn);inform('Номер скопирован. Вставьте его в поиск НСПД.')}catch{el('Query').select();inform('Выделите один номер и нажмите Ctrl+C.',true)}};
 return {reset,load,cards,point:pointPanel}
}
root.ParcelUI46={attach,block}
})(window);
