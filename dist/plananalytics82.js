/* Read-only analytics of the existing concept geometry. No allocations, invented
 * квартирография, service points, external entrances or cost by building. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.PlanAnalytics82=api;})(globalThis,function(root){'use strict';
const node=typeof module==='object',clip=()=>node?require('./vendor/clip'):root.polygonClipping,G=()=>node?require('./map-engine'):root.Map30;
const num=Number.isFinite,esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const names={building:'Корпус',yard:'Внутренний двор',kids:'Детская площадка',sport:'Спортивная площадка',green:'Озеленение',parking:'Машино-место',mgn:'Место МГН',road:'Внутренний проезд',path:'Пешеходный подход',other:'Прочая площадка'};
const classes={standard:'Стандарт',business:'Бизнес (нижняя граница)',businessHigh:'Бизнес (верхняя граница)',municipal:'Муниципальный',special:'Специализированный'};
const fmt=(x,u='')=>num(x)?x.toLocaleString('ru-RU',{maximumFractionDigits:2})+(u?' '+esc(u):''):'Не определено';
const rect=p=>[[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.h],[p.x,p.y+p.h]],parts=o=>(o?.parts||[]).filter(p=>[p?.x,p?.y,p?.w,p?.h].every(num)&&p.w>0&&p.h>0);
const polygons=ps=>ps.length?clip().union(...ps.map(p=>[[rect(p)]])):[];
const area=ps=>(ps||[]).reduce((s,p)=>s+p.reduce((a,r,i)=>a+(i?-1:1)*Math.abs(G().signed(r)),0),0);
const round=v=>Math.round(v*100)/100;
function geometry(o){try{return parts(o).length?round(area(polygons(parts(o)))):null;}catch(_){return null;}}
const row=(label,value,unit='',detail='')=>({label,value:num(value)?value:null,unit,detail});
const m=(scene,id)=>scene?.metrics?.find(x=>x.id===id);
const metric=(scene,id,fallback)=>{const a=m(scene,id);return row(fallback||a?.label||id,a?.value,a?.unit||'',a?.detail||'');};
function scenarioClass(scene,project){
 if(scene.demo)return {label:null,source:'Учебный пример; класс жилья не задан'};
 const k=project?.opt?.housingClass;
 return {label:typeof k==='string'&&Object.hasOwn(classes,k)?classes[k]:null,source:'Настройка общего расчётного сценария (не индивидуальный класс корпуса)'};
}
function contact(a,b){
 const eps=1e-6,points=[];
 if(Math.abs(a.x+a.w-b.x)<=eps||Math.abs(b.x+b.w-a.x)<=eps){const lo=Math.max(a.y,b.y),hi=Math.min(a.y+a.h,b.y+b.h);if(hi-lo>eps)points.push([Math.abs(a.x+a.w-b.x)<=eps?b.x:a.x,(lo+hi)/2]);}
 if(Math.abs(a.y+a.h-b.y)<=eps||Math.abs(b.y+b.h-a.y)<=eps){const lo=Math.max(a.x,b.x),hi=Math.min(a.x+a.w,b.x+b.w);if(hi-lo>eps)points.push([(lo+hi)/2,Math.abs(a.y+a.h-b.y)<=eps?b.y:a.y]);}
 return points;
}
function connections(scene){
 const objects=scene?.objects||[],out=[],seen=new Set();
 for(const path of objects.filter(o=>o.kind==='path'&&Number.isSafeInteger(o.buildingIndex))){
  const building=objects.find(o=>o.kind==='building'&&o.index===path.buildingIndex);if(!building)continue;
  const road=objects.find(o=>o.kind==='road');if(!road)continue;
  // Only actual positive-length contact from the placed geometric path.
  const sides=[['road',road],['building',building]],hits=sides.map(([kind,obj])=>[kind,obj,parts(path).flatMap(a=>parts(obj).flatMap(b=>contact(a,b)))]);
  if(hits.some(x=>!x[2].length))continue;
  for(const [kind,obj,points] of hits)for(const point of points){
   const key=path.id+'|'+kind+'|'+point.map(x=>Math.round(x*1e6)).join('|');if(seen.has(key))continue;seen.add(key);
   out.push({id:'connection-'+out.length,kind:'connection',label:kind==='road'?'Примыкание подхода к проезду':'Примыкание подхода к корпусу',point,buildingId:building.id,pathId:path.id,otherId:obj.id,note:'Геометрическое примыкание по эскизу; не согласованный въезд, вход, пожарный проезд или подтверждённая доступность.'});
  }
 }
 return out;
}
// Independent spatial area reconciliation: the union is authoritative for
 // geometric occupancy; the sum of object areas exposes double-counting.
const balanceKinds=Object.freeze({building:'Пятно зданий',parking:'Наземные стоянки (вкл. МГН)',road:'Проезды',path:'Пешеходные подходы',green:'Озеленение',kids:'Детские площадки',sport:'Спортивные площадки',other:'Прочие площадки'});
function landBalance(scene){
 if(!scene||scene.preview||!scene.boundary?.length||!Array.isArray(scene.free)||!Array.isArray(scene.objects))return null;
 try{const C=clip(),site=C.union(scene.boundary),free=scene.free.length?C.union(scene.free):[],siteArea=area(site),freeArea=area(free),freeInside=free.length?C.intersection(free,site):[],insideFreeArea=area(freeInside);
  const groups=Object.fromEntries(Object.keys(balanceKinds).map(k=>[k,[]])),raw=[];let invalid=0;
  for(const o of scene.objects){const key=o.kind==='mgn'?'parking':o.kind;if(!Object.hasOwn(groups,key))continue;const ps=parts(o);if(!ps.length){invalid++;continue;}const pg=polygons(ps);groups[key].push(pg);raw.push(pg);}
  if(invalid)return null;
  const occupied=raw.length?C.union(...raw):[],occArea=area(occupied),inside=occupied.length?area(C.intersection(occupied,site)):0,insideFree=occupied.length&&freeInside.length?area(C.intersection(occupied,freeInside)):0,objectSum=raw.reduce((s,p)=>s+area(p),0),category=Object.fromEntries(Object.entries(groups).map(([k,arr])=>[k,arr.length?area(C.union(...arr)):0]));
  const outsideSite=Math.max(0,occArea-inside),outsideFree=Math.max(0,occArea-insideFree),overlap=Math.max(0,objectSum-occArea),outsideContour=Math.max(0,freeArea-insideFreeArea),remaining=Math.max(0,insideFreeArea-insideFree),outsideAvailable=Math.max(0,siteArea-insideFreeArea);
  if(![siteArea,freeArea,occArea,inside,insideFree,overlap,...Object.values(category)].every(num)||siteArea<=0)return null;
  return {siteArea,freeArea:insideFreeArea,outsideAvailable,occupied:occArea,occupiedInside:inside,insideFree,remaining,outsideSite,outsideFree,overlap,outsideContour,category,hardscape:category.road+category.path+category.parking,balanced:outsideSite<1e-5&&outsideFree<1e-5&&overlap<1e-5&&outsideContour<1e-5,method:'Объединение фактических полигонов; двор не суммируется. Вне доступного контура не означает юридический запрет.'};
 }catch(_){return null;}
}
// A failed bounded search is not proof of infeasibility. Report independent
// necessary area criteria and observed search rejections without loosening inputs.
function placementDiagnosis(plan){
 if(!plan?.context?.geometry||!plan.result)return null;
 try{const c=plan.context,g=c.geometry,q=plan.kind==='ng-tep-quarter800',o=plan.result.o||(typeof module==='object'?require('./layout77'):root.Layout77).parse(plan.input,c);
  if(plan.result.search?.adaptive){const search=plan.result.search,rows=[];for(const [i,v] of plan.result.variants.entries()){for(const [id,label,needed,available] of [['kz','Пятно / применимый Кз',v.footprint,g.land*v.limits.kz/100],['kpd','Надземная площадь / применимый КПЗ',v.gross,g.land*v.limits.kpd],['free','Пятно и известный доступный контур',v.footprint,g.free]])if(num(needed)&&num(available))rows.push({id:id+':'+i,label:label+' · вариант '+(i+1),needed,available,unit:'м²',shortfall:Math.max(0,needed-available),detail:'Программа проверена отдельно, не ослабляйте исходные ограничения.'});}
   return {failed:!plan.result.variants.length,rows,search,reason:plan.result.reason||'',step:o.step,conditional:!!plan.conditional,source:c.map?.source||'',setback:c.map?.opt?.setback??null,notes:['Адаптивный поиск: '+search.programsTested+' из '+search.programsGenerated+' программ; принятых программ: '+search.programsAccepted+'; кандидатов: '+search.candidateCount+'. Предел поиска не доказывает невозможность и не подтверждает нормы.','Границы, отступы, исключения и фиксации не ослаблялись. Внешние въезды не подтверждены.']};}
  const fp=(q?o.width*o.depth:o.fp)*o.count, floors=q?Array.from({length:o.count},(_,i)=>i%2===0?o.floorsLow:o.floorsHigh):Array(o.count).fill(o.floors),gross=fp/o.count*floors.reduce((a,b)=>a+b,0),rows=[];
  const row=(id,label,needed,available,detail)=>{if(num(needed)&&num(available))rows.push({id,label,needed,available,unit:'м²',shortfall:Math.max(0,needed-available),detail});};
  if(plan.result.search?.optimization){
   const env=plan.result.search.heightEnvelopes||[];
   // Diagnose each considered distribution independently; do not compare a
   // chosen mixed-height scheme to the baseline alternating envelope.
   for(const e of env){let label=e.floors.join('/');
    row('kz:'+label,'Пятно / Кз ('+label+' эт.)',fp,g.land*e.kz/100,'Эта комбинация проверена отдельно, не ослабляйте ограничение.');
    row('kpd:'+label,'Надземная площадь / КПЗ ('+label+' эт.)',e.gross,g.land*e.kpd,'Только консервативный предел для данной комбинации.');
   }
  }else{
   row('kz','Пятно / применимый Кз',fp,g.land*o.kz/100,'Уменьшите число или габариты, если запрошенное пятно выше предела. Не меняйте норму.');
   row('kpd','Надземная площадь / применимый КПЗ',gross,g.land*o.kpd,'Проверьте этажность по применимой строке и целевое число корпусов.');
  }
  row('free','Пятно и известный доступный контур',fp,g.free,'Площадь — необходимое, но не достаточное условие. Отступы и исключения остаются в расчёте.');
  const road=o.roadWidth*o.roadLength,parking=o.parking==null||o.mgn==null?null:(o.parking-o.mgn)*o.bayWidth*o.bayDepth+o.mgn*o.mgnWidth*o.mgnDepth,targets=['green','kids','sport','other'].filter(k=>num(o[k])),knownGoalArea=fp+road+(parking??0)+targets.reduce((a,k)=>a+o[k],0);
  row('program','Минимальная известная площадь запрошенной программы',knownGoalArea,g.free,'Пятно, проезд и заданные площади; стоянка только при известных числе и МГН. Без подходов, двора и геометрических зазоров. Не условие нормативной достаточности.');
  const search=plan.result.search||null,failed=!(plan.result.variants||[]).length;
  return {failed,rows,search,reason:plan.result.reason||'',step:o.step,conditional:!!plan.conditional,source:c.map?.source||'',setback:c.map?.opt?.setback??null,notes:[failed?'Пустой результат означает отказ именно этой сетки или превышение необходимого предела; он не доказывает невозможность застройки.':'Показаны необходимые условия для запрошенного числа корпусов; фактическое размещение — в сравнении.', 'Границы, отступы, исключения и ограничения не ослаблялись. Внешние въезды не подтверждены.']};
 }catch(_){return null;}
}
function diagnosisMarkup(d){
 if(!d)return '';
 const rr=d.rows.map(r=>'<li><strong>'+esc(r.label)+'</strong><p>Запрошено: '+fmt(r.needed,r.unit)+' · предел / доступно: '+fmt(r.available,r.unit)+(r.shortfall>1e-5?' · превышение: '+fmt(r.shortfall,r.unit):'')+'</p></li>').join('');
 const s=d.search;return '<section data-a83-diagnosis><h4>Почему получен этот результат</h4><p>Принятый отступ: '+(num(d.setback)?fmt(d.setback,'м'):'не установлен')+' · шаг поисковой сетки: '+fmt(d.step,'м')+'.</p><ul class="c796checklist">'+rr+'</ul>'+(s&&s.patterns?'<p>Проверено '+s.patterns+' ориентаций/схем, '+s.anchors+' позиций, слишком крупные схемы: '+s.oversizePatterns+'; отклонены по двору: '+s.yardOutside+', по проезду: '+s.roadOutside+', по корпусам: '+s.buildingConflict+'; приняты: '+s.accepted+'. Счётчики относятся к последовательным этапам поиска, а не ко всей площади участка.</p>':'')+d.rows.filter(r=>r.shortfall>1e-5).map(r=>'<p>'+esc(r.detail)+'</p>').join('')+d.notes.map(n=>'<p>'+esc(n)+'</p>').join('')+'</section>';
}
function balanceMetrics(b){if(!b)return [];const item=(id,label,value,detail,status='preliminary')=>({id:'balance:'+id,label,value,unit:'м²',detail,status});
 return [...Object.entries(balanceKinds).map(([k,l])=>item(k,l,b.category[k],'Объединение частей размещённых объектов; МГН внутри общей площади стоянок.')),
 item('hardscape','Проезды + подходы + стоянки',b.hardscape,'Геометрическая сумма, не нормативный баланс покрытий.'),item('free','Доступная часть участка',b.freeArea,'Из известного свободного контура.'),item('outsideAvailable','Вне доступной части участка',b.outsideAvailable,'Отступы, исключения либо ограниченный контур исторического документа; не юридический вывод.'),item('occupied','Занятая геометрия без дублей',b.occupied,'Объединение фактических частей, двор повторно не учитывается.'),item('remaining','Свободный остаток',b.remaining,'Свободный контур минус фактическое размещение.'),item('overlap','Повторный учёт площади',b.overlap,'Сумма отдельных объектов минус их геометрическое объединение.',b.overlap>1e-5?'deficit':'preliminary'),item('outside','Размещение за доступным контуром',b.outsideFree,'Объединённая фактическая геометрия вне доступного контура.',b.outsideFree>1e-5?'deficit':'preliminary')];
}
function decorate(scene,project){
 if(!scene)return scene;const balance=landBalance(scene);return {...scene,balanceRows:balanceMetrics(balance),landBalance:balance,analysisClass:scenarioClass(scene,project),analysisConnections:connections(scene)};
}
function overview(scene){
 const rows=['gfa','housing','apartments','people','commercial','budget:housing'].map(id=>metric(scene,id));
 rows.push(...balanceMetrics(scene.landBalance).map(x=>row(x.label,x.value,x.unit,x.detail)));
 rows.push(metric(scene,'norm:doo','Потребность в ДОО'),metric(scene,'actual:doo','Мест ДОО размещено'),metric(scene,'norm:school','Потребность в школе'),metric(scene,'actual:school','Мест школы размещено'));
 return {rows,notes:['Квартиры, жители и коммерция — общие оценки варианта; распределение по корпусам и этажам не рассчитано.','Школы, ДОО и встроенные помещения не размещались геометрически. Их потребность и площадь коммерции показаны отдельно, без маркеров и вымышленных адресов.','Внешние въезды и подключения к дорогам не установлены. На схеме только геометрические примыкания внутренних подходов.']};
}
function card(scene,id){
 const o=scene?.objects?.find(x=>x.id===id),c=(scene?.analysisConnections||connections(scene)).find(x=>x.id===id);
 if(c)return {id:c.id,title:c.label,status:'Эскизная геометрия',source:'Фактически размещённые части подхода и объекта в этом варианте',rows:[],notes:[c.note,'Связь: '+(scene.objects.find(x=>x.id===c.buildingId)?.label||'Корпус')+'; идентификатор подхода '+c.pathId+'.']};
 if(!o||!Object.hasOwn(names,o.kind))return null;
 const rows=[],notes=[],a=geometry(o);
 if(o.kind==='building'){
  rows.push(row('Пятно корпуса',o.footprint,'м²','Из размещённых частей корпуса'),row('Надземная площадь',o.gross,'м²','Из настоящего эскизного расчёта'),row('Этажность',o.floors,'эт.'),row('Высота',o.height,'м',o.heightBasis||'Эскизная высота'),row('Квартирография корпуса',null),row('Стоимость корпуса',null),row('Срок реализации',null));
  notes.push('Класс корпуса не установлен. '+(scene.analysisClass?.label?'Общий сценарий: '+scene.analysisClass.label+'. ':'')+'Не распределяем общие ТЭП по отдельным корпусам.');
 }else{
  rows.push(row(o.kind==='yard'?'Площадь условного контура двора':'Площадь геометрии объекта',a,'м²'));
  if(o.kind==='parking'||o.kind==='mgn'){rows.push(row('Размещённое место',1,'м/м'));if(o.kind==='mgn')notes.push('Место МГН входит в общую вместимость; повторно не прибавляется. Нормативная доступность не проверена.');}
  if(o.kind==='yard')notes.push('Контур двора информационный, может включать площадки и зелень. В баланс повторно не добавляется.');
  if(o.kind==='road'||o.kind==='path')notes.push('Не подтверждён внешний въезд, нормативный пожарный проезд или доступность. Примыкания — геометрические.');
  if(['kids','sport','green','other'].includes(o.kind))notes.push('Площадь размещена условно; оборудование, качество, нормативная удалённость и безопасность не проверены.');
 }
 return {id:o.id,title:o.label||names[o.kind],status:scene.demo?'Учебная синтетическая схема':scene.conditional?'Условный эскиз по историческому ГПЗУ':'Размещён в предварительном эскизе',source:'Геометрия текущего варианта размещения · '+(scene.demo?'учебный контур':scene.source||'исходные данные участка'),rows,notes};
}
function rowsMarkup(rows){return '<dl class="a82rows">'+rows.map(r=>'<dt>'+esc(r.label)+'</dt><dd>'+fmt(r.value,r.unit)+(r.detail?'<small>'+esc(r.detail)+'</small>':'')+'</dd>').join('')+'</dl>';}
function panel(scene,selected=''){
 const os=(scene.objects||[]).filter(o=>Object.hasOwn(names,o.kind)),con=scene.analysisConnections||connections(scene),item=card(scene,selected),summary=overview(scene);
 const count=Object.keys(names).filter(k=>os.some(o=>o.kind===k)).map(k=>names[k]+': '+os.filter(o=>o.kind===k).length).join(' · ');
 return '<section class="a82panel"><header><b>Аналитика генплана</b><span>Эскиз · не ПД / РД</span></header><label>Карточка объекта<select data-a82-select><option value="">Вся схема</option>'+[...os,...con].map((o,i)=>'<option value="'+esc(o.id)+'"'+(selected===o.id?' selected':'')+'>'+esc(o.label||names[o.kind])+(o.kind==='parking'||o.kind==='mgn'||['green','kids','sport','path','other'].includes(o.kind)?' · №'+esc(o.id.split('-').at(-1)):'')+'</option>').join('')+'</select></label>'+(item?'<h4>'+esc(item.title)+'</h4><p>'+esc(item.status)+' · '+esc(item.source)+'</p>'+rowsMarkup(item.rows)+item.notes.map(n=>'<p>'+esc(n)+'</p>').join(''):'<p>'+esc(count||'Размещённых объектов нет')+'</p><p>Нажмите на объект или выберите его в списке.</p>')+
 '<details><summary>Общие показатели и неразмещённая инфраструктура</summary>'+rowsMarkup(summary.rows)+summary.notes.map(n=>'<p>'+esc(n)+'</p>').join('')+'<p>'+esc(scene.analysisClass?.label?'Класс общего сценария: '+scene.analysisClass.label+'. '+scene.analysisClass.source:scene.analysisClass?.source||'Класс жилья не установлен.')+'</p></details></section>';
}
return Object.freeze({names,geometry,contact,connections,decorate,scenarioClass,overview,card,panel,landBalance,balanceMetrics,balanceKinds,placementDiagnosis,diagnosisMarkup});
});
