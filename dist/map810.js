/* MapLibre 6.23.1: optional geographic presentation, no project mutations. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Map810=api})(globalThis,function(root){
'use strict';
const node=typeof module==='object',G=()=>node?require('./map-engine'):root.Map30,O=()=>node?require('./osm799-engine'):root.OSM799;
const finite=Number.isFinite,need=(x,m)=>{if(!x)throw Error(m)},xy=p=>Array.isArray(p)&&p.length>=2&&finite(p[0])&&finite(p[1]);
const tiles='https://tile.openstreetmap.org/{z}/{x}/{y}.png',attribution='© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>';
const bounds=ps=>{need(ps.length&&ps.every(xy),'Нет читаемого контура для карты.');let l=Infinity,b=Infinity,r=-Infinity,t=-Infinity;for(const p of ps){l=Math.min(l,p[0]);r=Math.max(r,p[0]);b=Math.min(b,p[1]);t=Math.max(t,p[1]);}need(r-l>0&&t-b>0,'Невырожденная граница не найдена.');return [[l,b],[r,t]];};
const close=points=>{need(points.length>=3&&points.every(xy),'Некорректный контур объекта.');const ps=points.map(p=>p.slice(0,2));if(ps[0][0]!==ps.at(-1)[0]||ps[0][1]!==ps.at(-1)[1])ps.push(ps[0].slice());return ps;};
const rect=p=>[[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.h],[p.x,p.y+p.h]];
function geoFrame(scene,plan,project,publicDemo=false){
 const original=bounds(scene.boundary.flat(2));
 if(!publicDemo&&!scene.demo&&!scene.conditional&&plan&&project){
  for(const radiusM of [500,750,950])try{
   const proof=O().forPlan(plan,project,{confirmed:true,radiusM}),tr=G().projection(plan.context.map.origin);
   return Object.freeze({georeferenced:true,frame:proof.frame,toGeo:p=>tr.out(p),toLocal:proof.toLocal});
  }catch(_){}
 }
 // A neutral coordinate plane for local preview, never a real map. No network here.
 const cx=(original[0][0]+original[1][0])/2,cy=(original[0][1]+original[1][1])/2,tr=G().projection([0,0]);
 return Object.freeze({georeferenced:false,frame:null,toGeo:p=>tr.out([p[0]-cx,p[1]-cy])});
}
const safeColour=x=>typeof x==='string'&&/^#[a-f0-9]{6}$/i.test(x)?x:'#f6f5f0';
function features({scene,plan=null,projectState=null,styles=null,world=null,publicDemo=false,osm=null}){
 need(scene&&Array.isArray(scene.boundary),'Нет эскиза участка.');
 const ref=geoFrame(scene,plan,projectState,publicDemo),items=[];
 const ring=ps=>close(ps).map(ref.toGeo),poly=(rings,p)=>items.push({type:'Feature',properties:p,geometry:{type:'Polygon',coordinates:rings.map(ring)}}),line=(ps,p)=>{if(ps.length>=2&&ps.every(xy))items.push({type:'Feature',properties:p,geometry:{type:'LineString',coordinates:ps.map(ref.toGeo)}})};
 for(const ps of scene.boundary)poly(ps,{kind:'parcel'});
 for(const z of scene.zones||[])for(const ps of z.polys||[])poly(ps,{kind:'zone',mode:z.mode==='allow'?'reference':'restricted'});
 let resolver=null;try{if(styles?.rules?.length)resolver=root.Facade798?.resolver(styles,scene)}catch(_){}
 const projectGreen=new Set,signature=r=>r.slice(0,4).map(p=>p.slice(0,2).map(x=>x.toFixed(5)).join(':')).sort().join(';');
 for(const obj of scene.objects||[])for(const part of obj.parts||[]){
  if(![part.x,part.y,part.w,part.h].every(finite)||part.w<=0||part.h<=0)continue;
  const r=rect(part),kind=obj.kind;
  if(kind==='building'){const height=finite(obj.height)&&obj.height>0?obj.height:obj.floors*3;if(!finite(height)||height<=0)continue;
    let color='#f7f6f3';try{if(resolver)color=safeColour(resolver(obj.id,0,1,0).color)}catch(_){}
    poly([r],{kind:'projectBuilding',height,color,floors:obj.floors??null});}
  else if(kind==='yard')line(close(r),{kind:'yard'});
  else if(kind==='green'){projectGreen.add(signature(r));poly([r],{kind:'green'});}
  else if(['road','path','parking','mgn','kids','sport','other'].includes(kind))poly([r],{kind});
 }
 // Synthetic surroundings are never georeferenced. Actual imported/loaded surroundings require the same verified frame.
 if(world&&(scene.demo||ref.georeferenced&&!publicDemo)){
  for(const b of world.building||[])if(!b.project&&b.ring?.length>=3&&finite(b.height)&&b.height>0)poly([b.ring],{kind:'existing',height:b.height,estimated:!!b.estimated,color:'#b7bec2'});
  for(const r of world.road||[])if(r.kind==='street'){if(r.ring?.length>=3)poly([r.ring],{kind:'street'});else if(r.line)line(r.line,{kind:'streetLine'});}
  for(const g of world.green||[])if(g.ring?.length>=3&&!projectGreen.has(signature(g.ring)))poly([g.ring],{kind:'green'});
 }
 if(osm&&ref.georeferenced&&!publicDemo){
  // Parsed, bounded Overpass data is local to this frame, never raw tags or identifiers.
  need(JSON.stringify(osm.frame)===JSON.stringify(ref.frame),'Рамка импортированного окружения не совпадает с текущей картой.');
  const local=ps=>ps.map(p=>{const q=ref.toLocal(p);return [q.x,q.y]});
  for(const b of osm.buildings)poly([local(b.ring)],{kind:'existing',height:b.heightM,estimated:!!b.estimated,color:'#b7bec2'});
  for(const r of osm.roads)line(local(r.points),{kind:'streetLine'});
  for(const g of osm.green)poly([local(g.ring)],{kind:'green'});
 }
 const fc={type:'FeatureCollection',features:items},parcelBounds=bounds(items.filter(f=>f.properties.kind==='parcel').flatMap(f=>f.geometry.coordinates.flat()));
 return {ref,fc,parcelBounds};
}
const filter=kind=>['==',['get','kind'],kind],any=kinds=>['in',['get','kind'],['literal',kinds]];
function style(fc){return {version:8,sources:{site:{type:'geojson',data:fc}},layers:[
 {id:'background',type:'background',paint:{'background-color':'#eeefeb'}},
 {id:'site-land',type:'fill',source:'site',filter:filter('parcel'),paint:{'fill-color':'#f8f6f1','fill-opacity':.6}},
 {id:'greens',type:'fill',source:'site',filter:filter('green'),paint:{'fill-color':'#b8d2b2','fill-opacity':.9}},
 {id:'drive',type:'fill',source:'site',filter:any(['street','road','path','parking','mgn']),paint:{'fill-color':['match',['get','kind'],'parking','#c5c6c6','mgn','#aebfc6','path','#dfdfd8','#c4cbd0'],'fill-opacity':.86}},
 {id:'roads',type:'line',source:'site',filter:filter('streetLine'),paint:{'line-color':'#acb5ba','line-width':3}},
 {id:'activity',type:'fill',source:'site',filter:any(['kids','sport','other']),paint:{'fill-color':['match',['get','kind'],'kids','#e7c7aa','sport','#c8d9dd','#dbd7c8'],'fill-opacity':.8}},
 {id:'zoneFill',type:'fill',source:'site',filter:filter('zone'),paint:{'fill-color':['match',['get','mode'],'reference','#cfd6a9','#dca7a7'],'fill-opacity':.28}},
 {id:'zoneLine',type:'line',source:'site',filter:filter('zone'),paint:{'line-color':'#b97d7d','line-width':1.2,'line-dasharray':[2,2]}},
 {id:'yard',type:'line',source:'site',filter:filter('yard'),paint:{'line-color':'#438858','line-width':1.7,'line-dasharray':[3,2]}},
 {id:'boundary',type:'line',source:'site',filter:filter('parcel'),paint:{'line-color':'#a92235','line-width':2.8}},
 {id:'existing',type:'fill-extrusion',source:'site',filter:filter('existing'),paint:{'fill-extrusion-color':['get','color'],'fill-extrusion-height':['get','height'],'fill-extrusion-base':0,'fill-extrusion-opacity':.86}},
 {id:'proposed',type:'fill-extrusion',source:'site',filter:filter('projectBuilding'),paint:{'fill-extrusion-color':['get','color'],'fill-extrusion-height':['get','height'],'fill-extrusion-base':0,'fill-extrusion-opacity':.99}}
 ],light:{anchor:'viewport',color:'#ffffff',intensity:.35,position:[1.5,210,35]}};
}
// A truthful plan for browsers without WebGL; no background requests or imaginary 3D.
function fallbackSvg(fc){
 const ll=fc.features.flatMap(f=>f.geometry.type==='Polygon'?f.geometry.coordinates.flat():f.geometry.coordinates),geoBounds=bounds(ll),tr=G().projection([(geoBounds[0][0]+geoBounds[1][0])/2,(geoBounds[0][1]+geoBounds[1][1])/2]),b=bounds(ll.map(tr.in));
 const pad=30,x0=b[0][0],y1=b[1][1],sx=b[1][0]-x0,sy=y1-b[0][1],scale=Math.min(740/sx,420/sy),w=sx*scale+pad*2,h=sy*scale+pad*2;
 const pr=p=>{const q=tr.in(p);return [pad+(q[0]-x0)*scale,pad+(y1-q[1])*scale].map(x=>x.toFixed(2)).join(' ');};
 const colors={parcel:'#f6f5f0',zone:'#ddaaa4',green:'#b8d2b2',street:'#c5cbd0',road:'#c5cbd0',path:'#deded6',parking:'#c2c6c6',mgn:'#aebfc6',kids:'#e7c7aa',sport:'#c8d9dd',other:'#dbd7c8',existing:'#bcc1c3',projectBuilding:'#ffffff'};
 const draw=f=>{const k=f.properties.kind,g=f.geometry;if(g.type==='LineString')return '<polyline points="'+g.coordinates.map(pr).join(' ')+'" fill="none" stroke="'+(k==='yard'?'#438858':'#aab4b8')+'" stroke-width="1.7" '+(k==='yard'?'stroke-dasharray="4 3"':'')+'/>';
 const d=g.coordinates.map(r=>'M'+r.map(pr).join(' L')+' Z').join(' ');const stroke=k==='parcel'?'#a92235':k==='projectBuilding'?'#705d5d':k==='zone'?'#b97d7d':'#b0b1ad';
 return '<path d="'+d+'" fill="'+(colors[k]||'#e3ded7')+'" fill-opacity="'+(k==='zone'?'.35':'1')+'" fill-rule="evenodd" stroke="'+stroke+'" stroke-width="'+(k==='parcel'?'2.5':'.9')+'"/>';};
 const order={parcel:0,zone:1,green:2,street:3,streetLine:4,road:4,path:5,parking:5,mgn:5,kids:6,sport:6,other:6,yard:7,existing:8,projectBuilding:9};
 const body=[...fc.features].sort((a,b)=>(order[a.properties.kind]??5)-(order[b.properties.kind]??5)).map(draw).join('');
 return '<svg viewBox="0 0 '+w.toFixed(2)+' '+h.toFixed(2)+'" role="img" aria-label="Резервный двухмерный план: без фоновой карты" preserveAspectRatio="xMidYMid meet"><rect width="100%" height="100%" fill="#eeefeb"/>'+body+'</svg>';
}
// Local metric contours, including holes. Keep boundary clicks ambiguous.
function locate([x,y],polys){
 let hit=false;
 for(const rings of polys){
  let inside=false;
  for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const [a,b]=ring[j],[c,d]=ring[i],dx=c-a,dy=d-b;
   const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
   if(Math.hypot(x-a-t*dx,y-b-t*dy)<=.01)return 'граница ±1 см';
   if((b>y)!==(d>y)&&x<a+(y-b)*dx/dy)inside=!inside;
  }
  hit=hit||inside;
 }
 return hit?'внутри':'вне';
}
function identify(m,ll){
 const point=G().projection(m.origin).in(ll),areas=G().geometry(m).areas;
 const lines=['WGS84 (EPSG:4326), долгота и широта '+ll.map(x=>x.toFixed(7)).join(', '),
  locate(point,m.polys)+' · ЗУ '+m.cad+' · источник контура — '+m.source];
 m.zones.forEach((z,i)=>{
  const where=locate(point,z.polys);
  if(where!=='вне')lines.push(where+' · '+G().kinds[z.kind]+' · '+z.name+' · пересечение с ЗУ ≈ '+areas[i].toFixed(1)+' м²');
 });
 if(lines.length===2)lines.push('В загруженных зонах совпадений нет.');
 lines.push('Предварительная проверка по геометрии. Полноту ЗОУИТ и режим СЗЗ сверить по документам. OSM — только фон и окружение.');
 return lines.join(' / ');
}
function mount(host,args){
 if(!host||!args?.scene)return {destroy(){}};
 const doc=host.ownerDocument,publicDemo=!!doc.querySelector('meta[name="ng-public-demo"][content="true"]');
 let marker=null,current={...args,publicDemo},base,map=null,destroyed=false,tileActive=false,tileError=false,imported=null,ro=null,loaded=false,fallingBack=false;
 host.innerHTML='<section class="m810" aria-label="Карта участка MapLibre"><div class="m810bar"><strong>Карта 3D · MapLibre</strong><div><button type="button" data-map810-top disabled>План</button><button type="button" data-map810-3d disabled>Объём</button><button type="button" data-map810-fit disabled>Вписать</button><button type="button" data-map810-tiles hidden>Показать подложку OSM</button></div></div><div class="m810map" data-map810-canvas></div><p data-map810-status role="status">Подготавливаем карту…</p><p class="m810hint" data-map810-note></p><details class="m810import" hidden><summary>Импорт справочного окружения (Overpass JSON)</summary><label>Файл ответа Overpass, до 3 МБ <input type="file" accept=".json,application/json" data-map810-import></label><button type="button" data-map810-clear>Очистить импорт</button><p>Файл обрабатывается локально, только известные геометрические объекты и условные высоты. Проект не меняется.</p></details><div class="m810attrib" hidden><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors · ODbL</a> · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">Сообщить об ошибке карты</a></div></section>';
 const el=host.firstElementChild,q=s=>el.querySelector(s),status=q('[data-map810-status]'),note=q('[data-map810-note]'),tileButton=q('[data-map810-tiles]'),at=q('.m810attrib'),importBox=q('.m810import');
 let draftEditor=null;
 function closeDraft(){try{draftEditor?.destroy();}catch(_){}draftEditor=null;}
 function setupDraft(){closeDraft();if(!publicDemo&&base?.ref?.georeferenced&&root.Studio?.isEngineer?.()&&map&&loaded&&!destroyed)try{draftEditor=root.MapDraft83?.mount({host:el,map,ref:base.ref,allowEdit:()=>!destroyed&&!publicDemo&&!!root.Studio?.isEngineer?.(),currentRef:()=>geoFrame(current.scene,current.plan,current.projectState,publicDemo)});}catch(_){draftEditor=null;say('Экспериментальный редактор черновых контуров недоступен. Исходные данные не изменены.');}}
 function say(t){if(!destroyed)status.textContent=t}
 function fallback(){if(destroyed||fallingBack)return;fallingBack=true;closeDraft();try{ro?.disconnect();const previous=map;map=null;previous?.remove();}catch(_){}loaded=false;tileActive=false;tileButton.hidden=true;importBox.hidden=true;at.hidden=true;for(const k of ['top','3d','fit'])q('[data-map810-'+k+']').disabled=true;try{if(base)q('[data-map810-canvas]').innerHTML=fallbackSvg(base.fc);}catch(_){}say('WebGL недоступен. Показан резервный 2D-план без фоновой карты; можно вернуться к обычной 3D-схеме.');note.textContent='Исходные данные и расчёты не изменены. Внешних запросов нет.';}

 function cleanTiles(){if(!map)return;try{if(map.getLayer('osm810-raster'))map.removeLayer('osm810-raster');if(map.getSource('osm810-raster'))map.removeSource('osm810-raster');}catch(_){}tileActive=false;tileError=false;tileButton.textContent='Показать подложку OSM';}
 function fit(pitch=map?.getPitch()||0){if(!map||!base)return;const b=base.parcelBounds;try{map.fitBounds(b,{padding:50,maxZoom:18.8,duration:0,pitch});}catch(_){}}
 function applyFeatures(){marker?.remove();marker=null;say("Данные обновлены. Выберите точку заново.");base=features({...current,osm:imported});map?.getSource('site')?.setData(base.fc);at.hidden=!(tileActive||imported||current.world&&base.ref.georeferenced);}
 function toggleTiles(){
  if(!map||!loaded||destroyed||publicDemo||!base.ref.georeferenced)return;
  // Re-evaluate the authoritative current plan before any network request.
  try{const check=geoFrame(current.scene,current.plan,current.projectState,publicDemo);need(check.georeferenced&&JSON.stringify(check.frame)===JSON.stringify(base.ref.frame),'Геопривязка более не подтверждена.');}catch(e){cleanTiles();say(e.message);return;}
  if(tileActive){cleanTiles();say('Подложка выключена. Геометрия эскиза остаётся на экране.');at.hidden=!(imported||current.world&&base.ref.georeferenced);return;}
  if(root.navigator?.onLine===false){say('Нет сети. Контуры проекта доступны без подложки.');return;}
  if(doc.location.protocol!=='https:'&&doc.location.hostname!=='localhost'&&doc.location.hostname!=='127.0.0.1'){say('Для справочной OSM-подложки необходим HTTPS-сайт или локальный web-сервер.');return;}
  tileError=false;
  try{
   const [s,w,n,e]=base.ref.frame.bbox;
   map.setMaxBounds([[w,s],[e,n]]);
   tileActive=true;
   map.addSource('osm810-raster',{type:'raster',tiles:[tiles],tileSize:256,minzoom:13,maxzoom:19,bounds:[w,s,e,n],attribution});
   map.addLayer({id:'osm810-raster',type:'raster',source:'osm810-raster',paint:{'raster-opacity':.84}},'site-land');
   tileActive=true;tileButton.textContent='Скрыть подложку OSM';at.hidden=false;say('Справочная подложка OSM включена. Запросы только для открытой карты; проектные данные не отправляются. Данные не заменяют ЕГРН и ГПЗУ.');
  }catch(e){cleanTiles();say('Подложка недоступна; эскиз сохранён.')}
 }
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!map)return;
  if(b.hasAttribute('data-map810-top')){map.easeTo({pitch:0,bearing:0,duration:220});}
  else if(b.hasAttribute('data-map810-3d'))map.easeTo({pitch:58,bearing:-28,duration:220});
  else if(b.hasAttribute('data-map810-fit'))fit();
  else if(b.hasAttribute('data-map810-tiles'))toggleTiles();
  else if(b.hasAttribute('data-map810-clear')){imported=null;applyFeatures();say('Локальный импорт очищен.');}
 });
 el.addEventListener('change',async e=>{if(!e.target.hasAttribute('data-map810-import'))return;const file=e.target.files?.[0];if(!file||destroyed||publicDemo||!base?.ref.georeferenced)return;
  try{need(file.size<=3000000,'Размер файла превышает 3 МБ.');const raw=JSON.parse(await file.text());if(destroyed)return;const still=geoFrame(current.scene,current.plan,current.projectState,publicDemo);need(still.georeferenced&&JSON.stringify(still.frame)===JSON.stringify(base.ref.frame),'Привязка изменилась.');
   const v=O().parse(raw,base.ref.frame);need(v.buildings.length+v.roads.length+v.green.length>0,'Нет подходящих объектов в текущей области.');imported=v;current={...current,world:null};applyFeatures();say('Импортировано: здания '+v.buildings.length+', улицы '+v.roads.length+', зелень '+v.green.length+'. Overpass JSON · '+(v.sourceDate||'дата базы неизвестна')+'. Справочный источник; полнота и высоты не подтверждены.');at.hidden=false;
  }catch(err){say('Не удалось импортировать: '+err.message);}finally{e.target.value='';}
 });
 async function init(){
  try{
   base=features(current);const ref=base.ref;
   note.textContent=ref.georeferenced?'Проверенная геопривязка WGS84. Щёлкните по земле для проверки точки по контурам проекта. Подложка OSM загружается только по кнопке; поставщику становятся известны координаты отображаемой карты.':'Локальный эскиз на условной плоскости. Не реальная карта: геопривязка не подтверждена или это учебный пример. Внешние запросы отключены.';
   const M=await import('./vendor/maplibre810/maplibre-gl.mjs');if(destroyed)return;
   M.setWorkerUrl(new URL('./vendor/maplibre810/maplibre-gl-worker.mjs',doc.baseURI).href);
   // All style/data sources are inline. The only possible external URL is the voluntary OSM raster.
   const origin=doc.location.origin;
   map=new M.Map({container:q('[data-map810-canvas]'),style:style(base.fc),center:base.parcelBounds.map((_,i)=>(base.parcelBounds[0][i]+base.parcelBounds[1][i])/2),zoom:16,pitch:55,bearing:-28,maxPitch:70,renderWorldCopies:false,hash:false,attributionControl:true,dragRotate:true,canvasContextAttributes:{antialias:true},transformRequest:(url)=>{
    const u=new URL(url,doc.baseURI);const permitted=u.origin==='https://tile.openstreetmap.org'&&/^\/\d+\/\d+\/\d+\.png$/.test(u.pathname)&&tileActive&&!publicDemo&&base.ref.georeferenced;
    if(u.origin!==origin&&u.protocol!=='blob:'&&u.protocol!=='data:'&&!permitted)throw Error('Внешний источник заблокирован.');
    return {url};
   }});
   map.on('click',ev=>{
    if(!loaded||destroyed||!base.ref.georeferenced||publicDemo||draftEditor?.active())return;
    try{
     const ll=[ev.lngLat.lng,ev.lngLat.lat];
     const result=identify(current.plan.context.map,ll);
     marker?.remove();
     marker=new M.Marker({color:'#922239'}).setLngLat(ll).addTo(map);
     say(result);
    }catch(_){say('Не удалось сопоставить точку с контурами. Проверьте геопривязку.');}
   });
   map.on('error',()=>{if(destroyed)return;if(tileActive&&!tileError){tileError=true;say('Часть подложки OSM недоступна. Геометрия эскиза сохранена; подложку можно скрыть.');}else if(!loaded)say('Карта не смогла завершить загрузку. Вернитесь к плану или обычной 3D-схеме.');});
   map.once('load',()=>{if(destroyed)return;loaded=true;for(const k of ['top','3d','fit'])q('[data-map810-'+k+']').disabled=false;map.addControl(new M.NavigationControl({visualizePitch:true}),'top-right');if(ref.georeferenced){const [s,w,n,e]=ref.frame.bbox;map.setMaxBounds([[w,s],[e,n]]);tileButton.hidden=false;importBox.hidden=false;}fit(55);say(ref.georeferenced?'Карта готова. Подложка не загружена; включите при необходимости.':'Учебный или локальный эскиз. Внешних запросов нет.');at.hidden=!(current.world&&ref.georeferenced);setupDraft();});
   if(typeof ResizeObserver==='function'){ro=new ResizeObserver(()=>map?.resize());ro.observe(q('[data-map810-canvas]'));}
   map.on('webglcontextlost',fallback);
  }catch(e){fallback();}
 }
 init();
 return {destroy(){destroyed=true;closeDraft();ro?.disconnect();try{map?.remove();}catch(_){}map=null;},update(next){if(destroyed)return;closeDraft();cleanTiles();imported=null;current={...next,publicDemo};applyFeatures();if(fallingBack&&base)q('[data-map810-canvas]').innerHTML=fallbackSvg(base.fc);else {fit();setupDraft();}},get georeferenced(){return !!base?.ref.georeferenced;}};
}
return Object.freeze({locate,identify,geoFrame,features,style,fallbackSvg,mount,tiles});
});
