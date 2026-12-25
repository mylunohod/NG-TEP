/* Separate schematic map annotation workspace, Terra Draw. No project mutation. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.MapDraft83=api;})(globalThis,function(root){
'use strict';
const NODE=typeof module==='object',G=()=>NODE?require('./map-engine'):root.Map30,need=(x,m)=>{if(!x)throw Error(m)},finite=Number.isFinite,MAX=250,MAX_FEATURES=20;
const title='Ручные черновые контуры — НЕ кадастровые и НЕ подтверждённые ограничения';
function validate(snapshot,ref,kind){
 need(ref?.georeferenced===true&&typeof ref.toLocal==='function','Нужна проверенная геопривязка');
 const b=ref.frame?.bbox;need(Array.isArray(b)&&b.length===4&&b.every(finite)&&b[0]<b[2]&&b[1]<b[3],'Нужна сверенная зона карты');
 need(['zone','parcel-draft','site-draft'].includes(kind),'Выберите назначение черновика');
 need(Array.isArray(snapshot)&&snapshot.length<=200,'Слишком много объектов черновика');
 let count=0;const seen=new Set(),features=[];
 for(const f of snapshot){
  if(f?.geometry?.type!=='Polygon'||f.properties?.mode!=='polygon')continue;
  need(!f.properties.currentlyDrawing,'Завершите или отмените незаконченный контур.');
  need(typeof f.id==='string'&&f.id.length<=120&&!seen.has(f.id),'Некорректный ID черновика');seen.add(f.id);
  const c=f.geometry.coordinates;need(Array.isArray(c)&&c.length===1&&c[0].length>=4&&c[0].length<=MAX+1,'Нужен один внешний замкнутый контур, до 250 точек');
  const p=c[0].map(x=>{need(Array.isArray(x)&&x.length===2&&x.every(finite)&&x[0]>=b[1]&&x[0]<=b[3]&&x[1]>=b[0]&&x[1]<=b[2],'Точка вне сверенной области карты');return x.slice();});
  const first=p[0],last=p.at(-1);need(first[0]===last[0]&&first[1]===last[1],'Контур не завершён');
  count+=p.length-1;need(count<=MAX&&features.length<MAX_FEATURES,'Черновик ограничен 250 вершинами и 20 контурами');
  const q=p.slice(0,-1).map(ll=>{const z=ref.toLocal(ll);need(z&&finite(z.x)&&finite(z.y),'Координата не преобразуется');return [z.x,z.y];});
  G().validatePoly([q]);const area=Math.abs(G().signed(q));need(finite(area)&&area>0.01,'Недопустимая площадь черновика');
  features.push({type:'Feature',id:f.id,geometry:{type:'Polygon',coordinates:[p]},properties:{kind:'draft83',draftKind:kind,reviewed:false,confirmed:false,previewOnly:true,estimatedAreaM2:area,title,source:'Ручное построение в редакторе; действующий документ не подтверждён'}});
 }
 need(features.length>0,'Нужен хотя бы один завершённый полигон');
 return {type:'FeatureCollection',features,metadata:{previewOnly:true,verified:false,source:'Ручной черновик',warning:title,crs:'EPSG:4326'}};
}
function mount({host,map,ref,currentRef,allowEdit}={}){
 if(!host||!map||!ref?.georeferenced||typeof allowEdit!=='function'||!allowEdit())return {active:()=>false,destroy(){}};
 const doc=host.ownerDocument,TD=root.terraDraw,AD=root.terraDrawMaplibreGlAdapter;
 if(!TD?.TerraDraw||!AD?.TerraDrawMapLibreGLAdapter)return {active:()=>false,destroy(){}};
 let instance=null,closed=false;
 const baseline=JSON.stringify(ref.frame),still=()=>!closed&&allowEdit()&&(()=>{try{const r=currentRef();return r?.georeferenced&&JSON.stringify(r.frame)===baseline}catch(_){return false}})();
 const wrap=doc.createElement('details');wrap.className='mapDraft83';wrap.innerHTML='<summary>Черновые контуры · экспериментальный редактор</summary><p>Исходные границы не редактируются. Отмеченные контуры сохраняются отдельно в GeoJSON для сверки; расчёт не изменяется.</p><label>Назначение <select data-md-kind><option value="zone">Условная зона ограничений</option><option value="parcel-draft">Черновая граница</option><option value="site-draft">Эскизная площадка</option></select></label><div><button type="button" data-md-start>Рисовать контур</button> <button type="button" data-md-select disabled>Редактировать</button> <button type="button" data-md-clear disabled>Очистить черновики</button> <button type="button" data-md-export disabled>Скачать черновик GeoJSON</button> <button type="button" data-md-stop disabled>Выйти</button></div><p role="status" data-md-status>Экспериментально. Доступно только инженеру на проверенной карте.</p>';
 host.append(wrap);const at=k=>wrap.querySelector('[data-md-'+k+']'),say=t=>{at('status').textContent=t},buttons=state=>{for(const k of ['select','clear','export','stop'])at(k).disabled=!state;};
 function stop(){if(instance){try{instance.stop()}catch(_){}instance=null;}buttons(false);}
 function ensure(){need(still(),'Привязка карты или роль изменилась. Откройте редактор повторно.');}
 function show(){
  ensure();
  if(!instance){
   map.easeTo({pitch:0,bearing:0,duration:0});
   instance=new TD.TerraDraw({adapter:new AD.TerraDrawMapLibreGLAdapter({map,prefixId:'ngdraft83-',coordinatePrecision:8}),
    modes:[new TD.TerraDrawPolygonMode({styles:{fillColor:'#f59e0b',fillOpacity:.18,outlineColor:'#b45309',outlineWidth:3},keyEvents:{cancel:'Escape',finish:'Enter'}}),
      new TD.TerraDrawSelectMode({flags:{polygon:{feature:{draggable:true,selfIntersectable:false,coordinates:{draggable:true,midpoints:true,deletable:true}}}}})]});
   instance.on('finish',()=>say('Контур завершён. Перед выгрузкой проверьте его назначение.'));
   instance.start();buttons(true);
  }
  instance.setMode('polygon');say('Указывайте вершины щелчками. Enter — завершить, Esc — отменить незаконченный контур.');
 }
 wrap.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;try{
  if(b.hasAttribute('data-md-stop')){stop();say('Редактор закрыт; черновики не сохранены. Проект не изменён.');return;}
  if(b.hasAttribute('data-md-start'))show();
  else if(b.hasAttribute('data-md-select')){ensure();instance.setMode('select');say('Выберите только черновой контур; передвигайте вершины или контур.');}
  else if(b.hasAttribute('data-md-clear')){ensure();instance.setMode('select');instance.removeFeatures(instance.getSnapshot().filter(f=>f.geometry?.type==='Polygon'&&f.properties?.mode==='polygon').map(f=>f.id));say('Черновики очищены.');}
  else if(b.hasAttribute('data-md-export')){ensure();const draft=validate(instance.getSnapshot(),ref,at('kind').value),blob=new Blob([JSON.stringify(draft,null,2)],{type:'application/geo+json'}),url=URL.createObjectURL(blob),a=doc.createElement('a');a.href=url;a.download='NG_DRAFT_NOT_VERIFIED.geojson';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);say('Черновик из '+draft.features.length+' контуров выгружен. Исходная геометрия и расчёты не изменены.');}
 }catch(err){if(!still())stop();say(err.message||'Черновик недоступен.');}});
 return {active:()=>!!instance,destroy(){closed=true;stop();wrap.remove();}};
}
return Object.freeze({validate,mount});
});
