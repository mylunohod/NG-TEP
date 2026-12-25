/* Display-only zone overlays. Legal evidence remains in Zone57 and Review34.
   Never change plan/free/TEP; proposed buffers are not established СЗЗ. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.ZoneVisual82=api;})(globalThis,function(root){'use strict';
const node=typeof module==='object',dep=(file,name)=>node?require('./'+file):root[name],G=()=>dep('map-engine','Map30'),R=()=>dep('review34-engine','Review34'),C=()=>dep('vendor/clip','polygonClipping'),Z=()=>dep('zone57','Zone57');
const need=(v,m)=>{if(!v)throw Error(m);},finite=Number.isFinite,copy=x=>JSON.parse(JSON.stringify(x)),esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const colors=Object.freeze({szz:'#d15c87',okn:'#9462bd',zouit:'#c68b38',water:'#4386bb',other:'#8d7773',red:'#bc4a46',pzz:'#37718a',proposed:'#9a4bb8'});
const label=k=>({szz:'Существующая СЗЗ',okn:'Охрана ОКН',zouit:'ЗОУИТ',water:'Водоохранная зона',red:'Красная линия',pzz:'Территориальная зона / ППТ',other:'Иное ограничение',proposed:'Предварительная СЗЗ (расчётный буфер)'})[k]||'Ограничение';
const area=ps=>(ps||[]).reduce((s,p)=>s+p.reduce((a,r,i)=>a+(i?-1:1)*Math.abs(G().signed(r)),0),0),intersect=(a,b)=>a?.length&&b?.length?Math.max(0,area(C().intersection(a,b))):0;
const rect=p=>[[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.h],[p.x,p.y+p.h]],union=ps=>ps.length?C().union(...ps):[];
const round=n=>Math.round(n*100)/100,fmt=n=>finite(n)?n.toLocaleString('ru-RU',{maximumFractionDigits:2}):'Не установлено';
const objectNames={building:'Корпуса',road:'Проезды',path:'Подходы',parking:'Места стоянки (вкл. МГН)',green:'Озеленение',kids:'Детские площадки',sport:'Спортивные площадки',other:'Прочие площадки'};
function objectPolys(scene){return (scene.objects||[]).filter(o=>Object.hasOwn(objectNames,o.kind==='mgn'?'parking':o.kind)).map(o=>({...o,category:o.kind==='mgn'?'parking':o.kind,polys:union((o.parts||[]).filter(p=>[p.x,p.y,p.w,p.h].every(finite)&&p.w>0&&p.h>0).map(part=>[[rect(part)]]))}));}
function unknownImpact(){return {intersection:null,affected:null,buildingArea:null,affectedObjects:null,byKind:null,occupiedIntersection:null};}
function metrics(polys,scene){
 if(!polys?.length)return unknownImpact();
 try{
  const footprints=objectPolys(scene),hits=[],allPieces=[],by={};for(const b of footprints){if(!b.polys.length)continue;const pp=C().intersection(polys,b.polys),a=area(pp);if(a>1e-6){hits.push({id:b.id,label:b.label,kind:b.category,area:round(a)});allPieces.push(pp);(by[b.category]||=[]).push(pp);}}
  const byKind=Object.fromEntries(Object.keys(objectNames).map(k=>[k,{area:round(area(union(by[k]||[]))),count:hits.filter(h=>h.kind===k).length}]));
  return {intersection:round(intersect(polys,scene.boundary)),affected:hits.filter(h=>h.kind==='building').map(({id,label,area})=>({id,label,area})),buildingArea:byKind.building.area,affectedObjects:hits,byKind,occupiedIntersection:round(area(union(allPieces)))};
 }catch(_){return unknownImpact();}
}

function mapValid(scene,plan,project){
 if(!plan||scene?.preview)return false;
 if(scene.demo)return plan.demo===true;
 if(scene.conditional||plan.conditional)return false;
 try{
  const g=R().geometry(project,area(scene.boundary)),p=plan.context?.map;
  return !!(g?.reviewed&&g?.applied&&!g?.differs&&p&&R().mapStamp(g.p)===R().mapStamp(p)&&R().stamp(scene.boundary)===R().stamp(p.polys));
 }catch(_){return false;}
}
function stamp(scene,plan,project){const p=plan?.context?.map;return R().stamp([!!scene.demo,p?.region,p?.cad,p?.source,p?.origin,p?.geo60,p?.egrnCrs66,scene.boundary,!scene.demo?R().context(project):null]);}
function readRing(input){
 need(typeof input==='string'&&input.length<=24000,'Вставьте координаты контура в метрах.');
 let ring;try{ring=JSON.parse(input);}catch(_){throw Error('Координаты: массив точек [[X,Y],…].');}
 need(Array.isArray(ring)&&ring.length>=3&&ring.length<=48&&ring.every(p=>Array.isArray(p)&&p.length===2&&p.every(x=>finite(x)&&Math.abs(x)<1e8)),'Контур: 3–48 точек в метрах.');
 if(ring.length>3&&ring[0][0]===ring.at(-1)[0]&&ring[0][1]===ring.at(-1)[1])ring.pop();
 // Use exactly the map engine's polygon validation, including self-intersection.
 const dummy={cad:'69:00:0000000:1',region:'tver',source:'Visual only',origin:null,polys:[[ring]],zones:[],opt:{...G().defaults}};
 G().valid(dummy);need(area([[ring]])>=.01,'Нулевая площадь объекта.');
 return ring;
}
function buffer(ring,d){
 const rings=[[[copy(ring)]]],n=48;
 for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);need(l>1e-8,'Повтор точки.');const ux=-dy*d/l,uy=dx*d/l;
  rings.push([[[[a[0]+ux,a[1]+uy],[b[0]+ux,b[1]+uy],[b[0]-ux,b[1]-uy],[a[0]-ux,a[1]-uy]]]]);
  // Circumscribed polygon: no false precision or inward approximation of rounded corner.
  const rad=d/Math.cos(Math.PI/n);rings.push([[Array.from({length:n},(_,j)=>[a[0]+rad*Math.cos(j*2*Math.PI/n),a[1]+rad*Math.sin(j*2*Math.PI/n)])]]);
 }
 const out=union(rings);need(out.length&&area(out)>0,'Не удалось построить буфер.');
 return out;
}
function checkedText(v,name,len=350){need(typeof v==='string'&&v.trim().length>=3&&v.length<=len&&!/^(?:неизвестно|н\/д|нет данных|[-—]+)$/i.test(v.trim()),'Укажите '+name+'.');return v.trim();}
function propose(scene,plan,project,input){
 need(mapValid(scene,plan,project),'Нужна актуальная сверенная карта в метрах; исторический ГПЗУ без проверки не подходит.');
 need(input&&input.confirmed===true,'Подтвердите совпадение системы координат и источник фактического контура.');
 const demo=scene.demo===true,object=checkedText(input.object,'название фактического объекта'),source=checkedText(input.source,'источник геометрии'),norm=checkedText(input.norm,'основание заданного расстояния'),date=input.date;
 need(typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&!Number.isNaN(Date.parse(date))&&new Date(date+'T00:00:00Z').toISOString().slice(0,10)===date&&date<=new Date().toISOString().slice(0,10),'Укажите дату источника.');
 if(!demo)need(!/учебн|синтетич/i.test(object+' '+source+' '+norm),'Учебный источник не применяется к реальному участку.');
 const d=Number(String(input.radius??'').replace(',','.'));need(finite(d)&&d>0&&d<=10000,'Введите подтверждённое исходное расстояние 0–10 000 м (не нормативный диапазон).');
 const ring=readRing(input.ring),b=scene.bounds;need(ring.every(p=>p[0]>=b.minX-10000&&p[0]<=b.maxX+10000&&p[1]>=b.minY-10000&&p[1]<=b.maxY+10000),'Координаты объекта не в районе текущего участка: проверьте СК.');
 const polys=buffer(ring,d);
 return Object.freeze({stamp:stamp(scene,plan,project),demo,object,source,norm,date,radius:d,ring:copy(ring),polys});
}
function decorate(scene,plan,project,proposed=null){
 if(!scene)return scene;const valid=mapValid(scene,plan,project),base=plan?.context?.map;
 const review=!scene.demo&&base?(()=>{try{return R().zones(project,base,true);}catch(_){return null;}})():null;
 const rows=[],visible=[];
 for(const z of scene.zones||[]){
  const i=Number(String(z.id).split('-').at(-1)),r=review?.rows?.find(x=>x.mapIndex===i),allow=z.placementRef===true||valid;
  const item={...z,typeLabel:z.placementRef?'Зона размещения по ППТ':label(z.kind),color:colors[z.kind]||colors.other,
   geometryStatus:scene.demo?'Учебный синтетический контур':allow?(z.placementRef?'Из ГПЗУ (исторический, условно)':'Контур из сверенной карты'):'Контур не подтверждён, не показан',
   source:scene.demo?'Учебный пример':r?.proof?.doc||r?.source||base?.source||'Не установлен',date:r?.proof?.date||null,reg:r?.reg||null,legalStatus:scene.demo?'Учебная зона':r?.status?Z().labels[r.status]:'Не установлен',
   reason:scene.demo?'Учебные ограничения не относятся к реальному участку.':r?.reason||'Правовой режим не подтверждён.',legalConfirmed:!!(valid&&!scene.demo&&r?.valid===true&&r.status!=='unknown'),confirmedMode:r?.valid?r.mode:null,
   ...(allow?metrics(z.polys,scene):unknownImpact()),polys:allow?z.polys:[],proposed:false};
  rows.push(item);if(allow)visible.push(item);
 }
 for(const r of review?.rows||[])if(r.mapIndex===null)rows.push({id:'missing-'+r.cardIndex,label:r.name,typeLabel:r.kind,source:r.source||'Не установлен',date:r.proof?.date||null,reg:r.reg||null,color:colors.other,geometryStatus:'Нет пригодного контура',legalStatus:Z().labels[r.status]||'Не установлен',reason:r.reason,...unknownImpact(),polys:[],proposed:false,legalConfirmed:false});
 let proposedZones=[];
 if(valid&&proposed?.stamp===stamp(scene,plan,project)&&proposed.demo===!!scene.demo){
  try{const source=propose(scene,plan,project,{...proposed,ring:JSON.stringify(proposed.ring),confirmed:true}),polys=source.polys,item={id:'proposed-szz',label:(scene.demo?'Учебный расчётный буфер: ':'Предварительная СЗЗ: ')+source.object,kind:'proposed',typeLabel:label('proposed'),color:colors.proposed,source:source.source,date:source.date,reg:null,legalStatus:'Не установлена юридически',geometryStatus:'Расчётное приближение, не официальная граница',reason:'Размер введён пользователем. Основание: '+source.norm+'. '+source.radius+' м; скругление 48-гранниками. Санитарная классификация и фактическое воздействие не проверены.',...metrics(polys,scene),polys,proposed:true,legalConfirmed:false};proposedZones=[item];rows.push(item);}catch(_){}
 }
 let combined=null;
 try{const included=visible.filter(z=>!z.placementRef&&!['pzz','red'].includes(z.kind));combined=valid?round(intersect(union(included.map(z=>z.polys)),scene.boundary)):null;}catch(_){}
 let occupiedEstablished=null,occupiedConditional=null,blockedOccupied=null;
 try{const source=visible.filter(z=>!z.placementRef),all=objectPolys(scene),occupied=union(all.map(o=>o.polys).filter(p=>p.length)),established=source.filter(z=>z.legalConfirmed),uncertain=[...source.filter(z=>!z.legalConfirmed||z.confirmedMode==='check'),...proposedZones];
  occupiedEstablished=valid&&!scene.demo?round(intersect(union(established.map(z=>z.polys)),occupied)):null;
  occupiedConditional=valid?round(intersect(union(uncertain.map(z=>z.polys)),occupied)):null;
  if(valid&&!scene.demo){const ban=union(established.filter(z=>z.confirmedMode==='ban').map(z=>z.polys)),foot=union(established.filter(z=>z.confirmedMode==='foot').map(z=>z.polys)),buildings=union(all.filter(o=>o.category==='building').map(o=>o.polys)),parts=[];if(ban.length&&occupied.length)parts.push(C().intersection(ban,occupied));if(foot.length&&buildings.length)parts.push(C().intersection(foot,buildings));blockedOccupied=round(area(union(parts)));}
 }catch(_){}
 return {...scene,zones:visible,proposedZones,zoneRows:rows,zoneSummary:{verified:valid,combined,occupiedEstablished,occupiedConditional,blockedOccupied,coverage:scene.demo?'Учебная схема':valid?'Состав слоёв сверён пользователем; актуальность документа требует проверки':'Полнота и привязка ограничений не подтверждены'}};
}
function detail(item){
 if(!item)return '';
 const known=v=>esc(v||'Не установлено'),impact=item.byKind?Object.entries(item.byKind).filter(([,v])=>v.count>0).map(([k,v])=>esc(objectNames[k]||k)+': '+fmt(v.area)+' м² ('+v.count+' объектов)').join('; '):null;
 return '<dl class="z82detail"><dt>Тип</dt><dd>'+known(item.typeLabel)+'</dd><dt>Источник</dt><dd>'+known(item.source)+'</dd><dt>Дата документа</dt><dd>'+known(item.date)+'</dd><dt>Реестровый номер</dt><dd>'+known(item.reg)+'</dd><dt>Геометрия</dt><dd>'+known(item.geometryStatus)+'</dd><dt>Правовой статус</dt><dd>'+known(item.legalStatus)+'</dd><dt>Пересечение участка</dt><dd>'+fmt(item.intersection)+(finite(item.intersection)?' м²':'')+'</dd><dt>Затронутые корпуса</dt><dd>'+(Array.isArray(item.affected)?(item.affected.length?item.affected.map(b=>esc(b.label)+' · '+fmt(b.area)+' м²').join('; '):'Площадное пересечение не найдено; касание не исключено'):'Не установлено')+'</dd><dt>Затронутая размещённая геометрия</dt><dd>'+(finite(item.occupiedIntersection)?fmt(item.occupiedIntersection)+' м²': 'Не установлено')+'</dd><dt>В том числе</dt><dd>'+(impact===null?'Не установлено':impact||'Площадное пересечение объектов не найдено')+'</dd></dl><p>'+esc(item.reason)+'</p><p>Площади = геометрическое пересечение, не вывод о допустимости; двор не учтён повторно. Режим «Запрет зданий» не приравнивает площадки и парковки к зданиям.</p>';
}
// Type is colour; legal/evidence state is line style, not inferred from colour.
function mapStyle(z,proposed=false){
 if(proposed||z?.proposed)return {dash:'2 4',label:'Расчётное приближение, не официальная граница'};
 if(z?.placementRef)return {dash:'8 4 2 4',label:'Исторический контур размещения, условно'};
 if(z?.legalConfirmed)return {dash:'',label:'Режим подтверждён источником'};
 return {dash:'6 4',label:'Режим требует сверки / учебный слой'};
}
function panel(scene,selected='',engineer=false){
 const rows=scene?.zoneRows||[],active=rows.find(z=>'zone:'+z.id===selected);
 return '<section class="z82panel"><h3>Ограничения участка</h3><p>'+esc(scene?.zoneSummary?.coverage||'Нет проверенной геометрии')+'. Суммарная площадь существующих ЗОУИТ без повторного учёта: '+fmt(scene?.zoneSummary?.combined)+(finite(scene?.zoneSummary?.combined)?' м²':'')+'.</p><p>Размещённая геометрия в проверенных зонах: '+fmt(scene?.zoneSummary?.occupiedEstablished)+(finite(scene?.zoneSummary?.occupiedEstablished)?' м²':'')+'; в условных/непроверенных слоях: '+fmt(scene?.zoneSummary?.occupiedConditional)+(finite(scene?.zoneSummary?.occupiedConditional)?' м²':'')+'. Эти площади могут пересекаться и не суммируются. Подтверждённый запрет по известному режиму: '+fmt(scene?.zoneSummary?.blockedOccupied)+(finite(scene?.zoneSummary?.blockedOccupied)?' м²':'')+'.</p><div class="z82legend">'+Object.keys(colors).map(k=>'<span><i style="background:'+colors[k]+'"></i>'+esc(label(k))+'</span>').join('')+'</div><p>Цвет — тип зоны; сплошной контур — подтверждённый режим, штриховой — требует сверки / учебный, штрихпунктир — исторический контур, точечный — условная СЗЗ. Контуры вне рамки участка можно увидеть уменьшением масштаба. В 3D плоские слои могут перекрываться корпусами; для проверки используйте план.</p><label>Карточка зоны<select data-z82-select><option value="">Выберите зону</option>'+rows.map(z=>'<option value="'+esc('zone:'+z.id)+'"'+(z===active?' selected':'')+'>'+esc(z.label)+'</option>').join('')+'</select></label>'+(active?detail(active):'<p>Нажмите на контур или выберите запись, включая зоны без геометрии.</p>')+
 (engineer?'<details><summary>Предварительный расчёт СЗЗ</summary><p>Введите контур фактического объекта в той же метрической системе, что и сверенная карта. Никаких стандартных расстояний программа не назначает. Влияет только на визуализацию. Хранится в черновике текущей сессии, не в проекте и не в JSON/SVG для обсуждения.</p><div class="z82form"><label>Объект<input data-z82-input="object" maxlength="160" placeholder="Наименование источника воздействия"></label><label>Источник геометрии<input data-z82-input="source" maxlength="350" placeholder="Документ, лист, номер"></label><label>Дата источника<input type="date" data-z82-input="date"></label><label>Расстояние, м<input inputmode="decimal" data-z82-input="radius" placeholder="По проверенному основанию"></label><label>Нормативное / расчётное основание<input data-z82-input="norm" maxlength="350" placeholder="Документ, пункт или расчёт"></label><label>Координаты контура (м) [[X,Y],…]<textarea data-z82-input="ring" rows="3" maxlength="24000"></textarea></label><label><input type="checkbox" data-z82-input="confirmed"> Сверил объект, координаты и основание</label></div><div class="z82actions"><button type="button" data-z82-action="apply">Построить условную зону</button><button type="button" data-z82-action="clear">Удалить расчётный слой</button>'+(scene?.demo?'<button type="button" data-z82-action="example">Заполнить учебный пример</button>':'')+'</div><p data-z82-error role="status"></p></details>':'')+'</section>';
}
return Object.freeze({colors,label,metrics,mapValid,stamp,readRing,buffer,propose,decorate,detail,panel,objectPolys,objectNames,mapStyle});
});
