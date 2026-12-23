(function(root){
'use strict';
const fields={area_neighbors:'Соседние участки · НСПД',area_surroundings:'Окружение · OpenStreetMap',area_relief:'Рельеф · DEM',area_tp_docs:'Градостроительные документы · ФГИС ТП',area_docs:'Правовые акты · pravo.gov.ru'};
const esc=s=>String(s??'—').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const number=(n)=>typeof n==='number'&&Number.isFinite(n)?n.toLocaleString('ru-RU',{maximumFractionDigits:2}):'—';
const validCad=s=>typeof s==='string'&&/^\d{2}:\d{2}:\d{6,7}:\d{1,12}$/.test(s);
const own=(o,k)=>Object.hasOwn(o,k);
function validate(data,cad){
 if(!data||data.schema!=='NG_CONTEXT_781_PREVIEW'||data.referenceOnly!==true||!validCad(cad)||data.cad!==cad||!Array.isArray(data.fields)||!data.fields.length||data.fields.some(k=>!own(fields,k))||new Set(data.fields).size!==data.fields.length||!data.data||typeof data.data!=='object'||data.source!=='Земеля.API'||!Number.isInteger(data.radius)||data.radius<0||data.radius>100||!Number.isFinite(Date.parse(data.received)))throw Error('Снимок не соответствует выбранному участку.');
 return data;
}
const key=cad=>'ng-context781:'+cad;
const maxBytes=1500000;
function save(storage,s,cad){validate(s,cad);const raw=JSON.stringify(s);if(raw.length>maxBytes)throw Error('Снимок слишком большой для локального хранения. Скачайте JSON.');storage.setItem(key(cad),raw)}
function read(storage,cad){const raw=storage.getItem(key(cad));if(!raw)return null;if(raw.length>maxBytes)throw Error('Снимок слишком большой.');return validate(JSON.parse(raw),cad)}
function age(s,now=Date.now()){
 const origin=Date.parse(s.cached?s.cached_at:s.request_time);
 return Number.isFinite(origin)&&origin<=now?Math.floor((now-origin)/86400000):null;
}
const arr=v=>Array.isArray(v)?v:[];
function map(s,show={neighbors:true,points:true}){
 const polys=g=>g?.type==='Polygon'?[g.coordinates]:g?.type==='MultiPolygon'?g.coordinates:[];
 const point=p=>Array.isArray(p)&&p.length>=2&&typeof p[0]==='number'&&typeof p[1]==='number'&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<86;
 function geometry(g){const ps=polys(g);if(!Array.isArray(ps)||!ps.length)return null;let n=0;for(const p of ps){if(!Array.isArray(p)||!p.length)return null;for(const r of p){if(!Array.isArray(r)||r.length<4||!r.every(point)||(n+=r.length)>10000||r[0][0]!==r.at(-1)[0]||r[0][1]!==r.at(-1)[1])return null;}}return ps;}
 const base=geometry(s.geometry);if(!base)return '<p>Нет контура участка для обзорной карты.</p>';
 const groups=[{geometry:base,cls:'parcel',title:s.cad}];
 let points=[];
 for(const n of arr(s.data.area_neighbors?.items).slice(0,200)){const g=geometry(n.geometry);if(g&&show.neighbors)groups.push({geometry:g,cls:'neighbor',title:n.cad_num})}
 if(show.points)points=arr(s.data.area_surroundings?.items).slice(0,100).filter(x=>point([x.lon,x.lat])).map(x=>({p:[x.lon,x.lat],name:x.label+' '+(x.title||'')}));
 const all=groups.flatMap(g=>g.geometry.flat(2)).concat(points.map(x=>x.p));if(all.length>25000)return '<p>Контуры слишком сложны для обзорной карты. Данные в таблицах.</p>';
 const origin=base[0][0][0],scale=Math.cos(origin[1]*Math.PI/180),xy=p=>[(p[0]-origin[0])*scale,p[1]-origin[1]];
 const a=all.map(xy);const xs=a.map(p=>p[0]),ys=a.map(p=>p[1]),l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys);
 if(r-l>10||t-b>10)return '<p>Слишком большая территория либо неверные координаты поставщика. Карта не построена.</p>';
 const k=Math.min(740/Math.max(r-l,1e-10),360/Math.max(t-b,1e-10));
 const project=p=>{const [x,y]=xy(p);return [(x-l)*k+(760-(r-l)*k)/2,(t-y)*k+(380-(t-b)*k)/2].map(n=>n.toFixed(2)).join(',')};
 return '<svg viewBox="0 0 760 380" role="img" aria-label="Обзорная схема данных поставщика">'+groups.slice().reverse().map(g=>'<path class="'+g.cls+'" fill-rule="evenodd" d="'+g.geometry.flatMap(p=>p.map(r=>'M'+r.map(project).join('L')+'Z')).join('')+'"><title>'+esc(g.title)+'</title></path>').join('')+points.map(x=>{const [cx,cy]=project(x.p).split(',');return '<circle cx="'+cx+'" cy="'+cy+'" r="4"><title>'+esc(x.name)+'</title></circle>'}).join('')+'</svg>';
}
function table(headers,rows){return rows.length?'<div class="scroll"><table><thead><tr>'+headers.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p>Записи не получены. Это не означает отсутствия объектов или ограничений.</p>'}
function details(s){
 let html='';
 for(const f of s.fields){const v=s.data[f];html+='<h4>'+esc(fields[f])+'</h4>';if(!v){html+='<p>Нет данных / недоступно по тарифу. Не проверено.</p>';continue}
 if(f==='area_neighbors')html+='<p>Радиус: '+number(v.radius_m)+' м. По данным поставщика: '+number(v.count)+'; полнота '+(v.complete===true&&v.truncated===false?'по заявлению поставщика':'не подтверждена / ограничена')+'.</p>'+table(['КН','Адрес','ВРИ','Площадь, м²','Расстояние от границы, м'],arr(v.items).map(x=>[x.cad_num,x.readable_address,x.permitted_use_established_by_document,number(x.area),number(x.distance_m)]));
 if(f==='area_surroundings')html+='<p>Расстояния от центра ЗУ; не маршрут, не мощность сетей и не обеспеченность местами. © OpenStreetMap contributors (ODbL).</p>'+table(['Категория','Объект','Расстояние от центра, м'],arr(v.items).map(x=>[x.label,x.title,number(x.distance_m)]));
 if(f==='area_relief')html+=table(['Показатель','Оценка'],[['Средняя высота, м',number(v.elevation_m)],['Перепад, м',number(v.relief_drop_m)],['Средний уклон, %',number(v.slope_percent)],['Экспозиция',v.aspect]])+'<p>Цифровая модель высот; не топосъёмка и не данные инженерных изысканий.</p>';
 if(f==='area_tp_docs'){const d=arr(v.pzz).flatMap(x=>[x.base,...arr(x.amendments_latest)]).concat(arr(v.changes_in_progress),arr(v.maybe_related)).filter(Boolean);html+='<p>Дата синхронизации: '+esc(v.synced_at)+'. Последние изменения могут быть неполны. Проекты не действующие нормы; применимость требуется сверить.</p>'+table(['Документ','Статус','Дата','Номер','Связь с территорией','Карточка (адрес)'],d.map(x=>[x.title,x.status||x.stage,x.approved,x.number,x.match,x.url]))}
 if(f==='area_docs')html+='<p>Найдены по кадастровому номеру, населённому пункту или городу. Проверить редакцию, действие, территорию и дословный текст.</p>'+table(['Документ','Дата публикации','Номер публикации','Поиск'],arr(v.array).map(x=>[x.tittle,x.publishDateShort,x.eoNumber,x.match_label||x.match]));
 }
 return html;
}
function attach(host,{cad,session,valid}){
 if(!validCad(cad))return;
 const panel=document.createElement('details');panel.className='geo781';panel.innerHTML='<summary>Окружение и документы · дополнительный запрос</summary><p>Справочно, отдельный снимок выбранного ЗУ '+esc(cad)+'. Не официальный кадастровый слой. Никаких изменений карты, ТЭП и нормативов.</p><div class="g781-fields">'+Object.entries(fields).map(([k,v])=>'<label><input type="checkbox" value="'+k+'" '+(['area_neighbors','area_tp_docs'].includes(k)?'checked':'')+'> '+v+'</label>').join('')+'</div><label>Радиус соседей от границы, м (0–100)<input data-g781radius type="number" min="0" max="100" step="1" value="50"></label><p>Запрос передаёт КН, выбранные группы полей и радиус через сервер Земеля.API. Может израсходовать платную квоту; автоматических повторов нет. При ошибке проверяйте историю запросов.</p><div class="g781-buttons"><button type="button" data-g781request>Получить окружение и документы</button><button type="button" data-g781read>Открыть локальный снимок</button></div><p data-g781status role="status"></p><div data-g781out></div>';host.append(panel);
 const $=s=>panel.querySelector(s),status=$('[data-g781status]'),output=$('[data-g781out]'),btn=$('[data-g781request]');let current=null,busy=false;
 const live=()=>panel.isConnected&&valid(), tell=s=>status.textContent=s;
 function connection(){const ss=session();btn.disabled=busy||!ss?.context781||!ss.configured||!live();if(!busy&&!status.textContent&&(!ss?.context781||!ss.configured))tell('Дополнительный запрос недоступен. Можно открыть ранее сохранённый локальный снимок.');}
 panel.addEventListener('toggle',connection);connection();
 function render(s,local){
  if(!live())return;current=validate(s,cad);
  output.innerHTML='<p><b>'+esc(cad)+'</b> · '+(local?'Локальный снимок (новый запрос не отправлялся)':'Полученный ответ')+' · Земеля.API. Получено '+esc(s.received)+'; дата поставщика '+esc(s.request_time)+'; '+(s.cached?'кэш поставщика '+esc(s.cached_at):'признак кэша не установлен')+' · возраст: '+(age(s)==null?'не известен':age(s)+' сут.')+'.</p><div class="g781-buttons"><button type="button" data-g781save>Сохранить локально</button><button type="button" data-g781file>Скачать JSON</button><button type="button" data-g781del>Удалить локальный снимок</button></div><div class="g781-buttons"><label><input type="checkbox" data-g781near checked> Соседи</label><label><input type="checkbox" data-g781points> Точки окружения</label></div><div class="g781-map"></div><small>Плоская визуальная схема WGS84 без масштаба, без подложки и геодезических замеров; не заменяет ЕГРН, ГПЗУ, топосъёмку, ТУ.</small>'+details(s);
  function paint(){if(live())$('.g781-map').innerHTML=map(s,{neighbors:$('[data-g781near]').checked,points:$('[data-g781points]').checked})}
  $('[data-g781near]').onchange=paint;$('[data-g781points]').onchange=paint;paint();
  $('[data-g781save]').onclick=()=>{try{if(!live()||current!==s)throw Error('Контекст изменился.');if(!confirm('Сохранить справочный снимок в этом браузере для '+cad+'? Прежний снимок этого КН будет заменён. Не сохраняйте на чужом или общем компьютере.'))return;save(localStorage,s,cad);tell('Снимок сохранён локально, проект не изменён.')}catch(e){tell(e.message)}};
  $('[data-g781del]').onclick=()=>{if(live()&&confirm('Удалить локальный снимок '+cad+'?')){try{localStorage.removeItem(key(cad));tell('Локальный снимок удалён.')}catch(e){tell(e.message)}}};
  $('[data-g781file]').onclick=()=>{if(!live()||current!==s)return;const u=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='NG_CONTEXT_'+cad.replaceAll(':','_')+'_REFERENCE.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)};
 }
 btn.onclick=async()=>{if(!live()||busy)return;const ss=session();if(!ss?.context781||!ss.configured){tell('Сервер дополнительного запроса не настроен.');return}
  const chosen=[...panel.querySelectorAll('.g781-fields input:checked')].map(x=>x.value),r=$('[data-g781radius]').value,radius=Number(r);
  if(!chosen.length||!r.trim()||!Number.isInteger(radius)||radius<0||radius>100){tell('Выберите поля и радиус 0–100 м.');return}
  if(!confirm('Отправить отдельный запрос по '+cad+'? Возможен расход платной квоты. Поля: '+chosen.map(x=>fields[x]).join('; ')))return;
  busy=true;connection();tell('Получаем сведения по '+cad+'…');output.innerHTML='';current=null;
  try{const response=await fetch('/api/parcel/context',{method:'POST',headers:{'X-TEP-Session':ss.session,'Content-Type':'application/json'},body:JSON.stringify({cad,fields:chosen,radius,consent:true}),redirect:'error',signal:AbortSignal.timeout(160000)});const s=await response.json();if(!live())return;if(!response.ok)throw Error(s.error||'Ошибка сервера');validate(s,cad);if(s.radius!==radius||s.fields.length!==chosen.length||chosen.some(x=>!s.fields.includes(x)))throw Error('Ответ не соответствует запросу.');render(s,false);tell('Получено. Проект не изменён.');}
  catch(e){if(live())tell('Не удалось получить снимок. '+(e instanceof TypeError||e.name==='TimeoutError'?'Проверьте сервер и историю квоты.':e.message)+' Автоповтора нет.')}
  finally{busy=false;if(live())connection()}
 };
 $('[data-g781read]').onclick=()=>{if(!live()||busy)return;try{const s=read(localStorage,cad);if(!s){tell('Локального снимка для этого КН нет.');return}render(s,true);tell('Открыт справочный снимок. Проект не изменён.')}catch(e){tell(e.message)}};
}
const api={validate,save,read,age,map,details,attach};if(typeof module==='object')module.exports=api;else root.Geo781=api;
})(typeof globalThis==='undefined'?window:globalThis);
