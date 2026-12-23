/* Parcel lookup by explicit WGS84 point. Local selection does not send anything. */
(function(root){
'use strict';
const node=typeof module==='object',P=node?require('./parcel46'):root.Parcel46,G=node?require('./map-engine'):root.Map30;
function coords(lat,lon){
 if(typeof lat!=='number'||typeof lon!=='number'||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error('Укажите широту от −90 до 90° и долготу от −180 до 180° (WGS84).');
 return {lat,lon};
}
function fromMap(origin,xy){
 if(!Array.isArray(origin)||origin.length!==2||!origin.every(Number.isFinite)||Math.abs(origin[0])>180||Math.abs(origin[1])>=86||!Array.isArray(xy)||xy.length!==2||!xy.every(Number.isFinite))throw Error('Для выбора на карте нужна привязка WGS84. Введите координаты вручную.');
 const [lon,lat]=G.projection(origin).out(xy);
 return coords(lat,lon);
}
function payload(point){const p=coords(point.lat,point.lon);return {...p,consent:true}}
function cadIds(v){return [...new Set(String(v??'').match(/(?:^|[^\d:])(\d{2}:\d{2}:\d{6,7}:\d{1,12})(?![\d:])/g)?.map(s=>s.trim().replace(/^[^\d]+/,''))||[])]}
function matchesProject(p,q,cad,rr){
 // No automatic application when the selected parcel or established project IDs differ.
 if(!p?.opt||p.opt.region!==rr)return false;
 const context=[q,p.gip?.land?.cad,p.decision35?.land?.main?.cad,p.planning?.site?.demo?'':p.planning?.site?.cad];
 if(context.some(value=>String(value??'').trim()&&!String(value).trim().split(/[;,.\s]+/).every(v=>!v||/^\d{2}:\d{2}:\d{6,7}:\d{1,12}$/.test(v))))return false;
 const ids=[...new Set(context.flatMap(cadIds))];
 return ids.length===0||ids.length===1&&ids[0]===cad
}
function preview(raw,p,q,rr,point){
 coords(point.lat,point.lon);
 const cn=P.id(raw?.area_number),result=P.preview(raw,cn,rr,'api');
 // Card is already parsed/validated by Parcel46; add non-authoritative notes only.
 if(!matchesProject(p,q,cn,rr)){
  result.pointForeign=true;
  result.card.errors.push('Поиск по точке: номер в контексте проекта отличается. Доступен только просмотр; для записи откройте проект этого участка.');
 }
 result.card.errors.push('Поиск по точке WGS84 · '+point.lat.toFixed(7)+', '+point.lon.toFixed(7)+(raw?.data?.area_geometry?' · Сервер сверил попадание в переданную границу.':' · Поставщик не передал границу: попадание в контур независимо не проверено. Только карточка.'));
 return result;
}
const block=`<details class="point77" id="point77Panel"><summary>Найти земельный участок по точке WGS84</summary>
 <p>Введите координаты точки или выберите её на уже открытом контуре с привязкой WGS84. Карта без внешней геоподложки: улицы и соседние участки не показываются. Для неизвестных мест уточните широту и долготу по НСПД.</p>
 <div class="point77-grid"><label>Широта (lat), ° WGS84<input type="number" step="any" min="-90" max="90" id="point77Lat" inputmode="decimal" placeholder="56.8587"></label><label>Долгота (lon), ° WGS84<input type="number" step="any" min="-180" max="180" id="point77Lon" inputmode="decimal" placeholder="35.9176"></label></div>
 <div class="point77-actions"><button type="button" id="point77Pick">Выбрать точку на контуре</button><button type="button" class="primary" id="point77Find" disabled>Найти по координатам</button></div>
 <div id="point77MapInfo" class="cpHelp" role="status"></div><div id="point77Connection" class="cpHelp" role="status"></div>
 <p class="cpHelp">Только по кнопке поиска с отдельным согласием широта и долгота передаются Земеля.API. Возможен расход платной квоты. Данные не применяются без проверки и отдельного сохранения.</p>
 <div id="point77Status" role="status" aria-live="polite"></div></details>`;
function attach({request,invalidate,getMap,armMap}){
 const el=id=>document.getElementById('point77'+id),lat=el('Lat'),lon=el('Lon'),pick=el('Pick'),find=el('Find'),status=el('Status'),mapInfo=el('MapInfo');
 let supported=false,busy=false,armed=false,last=null,mapKey='';
 const report=(message,bad=false)=>{status.textContent=message;status.className=bad?'mwarn':''};
 function enabled(){
  lat.disabled=lon.disabled=busy;find.disabled=busy||!supported;pick.disabled=busy||!getMap()?.origin;
  pick.textContent=armed?'Отменить выбор точки':'Выбрать точку на контуре';pick.setAttribute('aria-pressed',String(armed))
 }
 function updateMap(){
  const map=getMap(),key=map?.origin?JSON.stringify([map.cad,map.region,map.origin]):'';if(!key||key!==mapKey){armed=false;last=null}mapKey=key;
  mapInfo.textContent=map?.origin?'Контур с координатами WGS84. Можно выбрать точку; масштаб и перемещение работают без отправки данных.':'Контур WGS84 пока не открыт. Можно вводить широту и долготу вручную.';
  enabled()
 }
 function connect(session,working){
  supported=session?.pointLookup===true&&session?.configured===true;busy=!!working;
  if(working)armed=false;
  find.title=supported?'Отдельно подтвердите запрос':'Нужен сервер с личным ключом и поддержкой поиска по точке.';
  el('Connection').textContent=supported?'Сервер готов к запросу по точке.':session?.pointLookup===true?'Запрос по точке недоступен: серверный ключ не настроен.':'Запрос по точке недоступен: требуется поддерживающий сервер. Ввод/выбор точки доступны локально.';
  enabled()
 }
 function read(){
  if(!lat.value.trim()||!lon.value.trim()||lat.validity.badInput||lon.validity.badInput)throw Error('Заполните широту и долготу WGS84.');
  return coords(Number(lat.value),Number(lon.value))
 }
 function changed(){last=null;armed=false;invalidate();report('Координаты изменены. Запрос не отправлен.');if(getMap())armMap(false);enabled()}
 lat.oninput=lon.oninput=changed;
 pick.onclick=()=>{
  if(!getMap()?.origin||busy)return;
  try{const next=!armed;armed=next;armMap(next);report(armed?'Кликните по точке на контуре. Можно перемещать и масштабировать карту. Запрос не отправлен.':'Выбор точки отменён.');}
  catch(e){armed=false;report(e.message,true)}enabled()
 };
 function select(xy,origin){
  if(!armed||busy)return false;
  try{
   const p=fromMap(origin,xy);lat.value=p.lat.toFixed(7);lon.value=p.lon.toFixed(7);last={lat:Number(lat.value),lon:Number(lon.value)};
   armed=false;invalidate();report('Точка выбрана. Сверьте координаты и нажмите «Найти по координатам». Запрос не отправлен.');enabled();return true
  }catch(e){armed=false;enabled();report(e.message,true);return false}
 }
 function disarm(){armed=false;enabled()}
 find.onclick=()=>{if(busy||!supported)return;try{request(read(),report)}catch(e){report(e.message,true)}};
 updateMap();
 return {connect,updateMap,select,armed:()=>armed,disarm,marker:()=>last,read,report}
}
const api={coords,fromMap,payload,matchesProject,preview,block,attach};
if(node)module.exports=api;else root.Point77=api;
})(typeof window==='undefined'?globalThis:window);
