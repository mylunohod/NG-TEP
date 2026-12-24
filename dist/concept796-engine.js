/* 0.79.6: read-only presentation and geometric draft editing above Layout77.
 * Local metres only. No claims of architectural, fire or insolation compliance. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Concept796=api})(globalThis,function(root){
'use strict';
const node=typeof module==='object',dep=(file,global)=>node?require('./'+file):root[global];
const L=()=>dep('layout77','Layout77'),B=()=>dep('layout75','Layout75'),P=()=>dep('planning-engine','PlanningEngine'),R=()=>dep('review34-engine','Review34'),G=()=>dep('map-engine','Map30'),C=()=>dep('vendor/clip','polygonClipping');
const eps=1e-6,number=Number.isFinite,need=(x,m)=>{if(!x)throw Error(m)},copy=x=>JSON.parse(JSON.stringify(x));
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.freeze(x);for(const v of Object.values(x))freeze(v)}return x};
const labelKinds={building:'Корпус',road:'Внутренний проезд',path:'Пешеходный подход',parking:'Машино-место',mgn:'Место МГН',green:'Озеленение',kids:'Детская площадка',sport:'Спортивная площадка',other:'Прочая площадка'};
const area=r=>r.w*r.h,rect=r=>[B().rect(r.x,r.y,r.w,r.h)],sum=a=>a.reduce((s,v)=>s+v,0);
const own=(o,k)=>Object.hasOwn(o,k),planTag='ng-tep-concept-796',created=new WeakSet();
const realStamp=s=>R().stamp(s);
const checkedHeight=x=>{if(x==null||String(x).trim()==='')return null;need(typeof x==='number'||typeof x==='string'&&/^\d+(?:[.,]\d+)?$/.test(x.trim()),'Введите условную высоту одного этажа от 2 до 6 м.');const n=Number(String(x).replace(',','.'));need(number(n)&&n>=2&&n<=6,'Высота одного этажа должна быть от 2 до 6 м.');return n};
function commonBudget(project){
 try{const E=dep('economy75','Economy75'),m=E.model(project),a=m.d.cases[0];if(m.stale||!m.d.reviewedAt||m.d.cases.length!==3||!a||a.buildBasis!=='realizable'||!number(a.realizableRate)||a.realizableRate<=0||!String(a.realizableSource||'').trim()||!a.coverage)return null;
  const comparable=c=>R().stamp([c.buildBasis,c.realizableRate,c.realizableSource,c.coverage]);
  if(!m.d.cases.every(c=>comparable(c)===comparable(a)))return null;
  return {buildBasis:'realizable',realizableRate:a.realizableRate,realizableSource:a.realizableSource,coverage:copy(a.coverage)};
 }catch(_){return null}
}
const defaultInput=Object.freeze({...L().defaultInput,floorHeight:''}),demoInput=Object.freeze({...L().demoInput,floorHeight:3});
function finalize(plan){freeze(plan);created.add(plan);return plan}
function verifiedContext(s,d=P().study(s)){
 need(!d.contextError&&!d.areaError&&number(d.land)&&d.land>0,d.contextError||d.areaError||'Нужна однозначная площадь общего ЗУ.');
 // Layout77's base context validates map and confirmed matrix. PlanningEngine
 // additionally knows the restored floor table from 0.79.5; never bypass it.
 const stop=d.z?.error||'';need(!/регламент не установлен|Таблица Кз \/ КПЗ|ГПЗУ указан|территориальные зоны|площадь расч[её]тного контура не совпадает|при указанном ВРИ отключена/i.test(stop),stop);
 const c=L().context(s,d.land),D=dep('land-doc-engine','LandDocs'),effective=D.floorLimits(d.site?.floorTable),base=c.table||[];
 need(!d.site?.floorTable||effective.length,'Нужна точная строка этажности из проверяемой таблицы.');
 need(!effective.length||!base.length||R().stamp(effective)===R().stamp(base),'Источники таблицы этажности расходятся; проверьте исходные.');
 const table=effective.length?effective:base;
 const evidence=(s.review34?.sources||[]).filter(x=>['kz','kpd','floors','vri'].includes(x.key)&&x.decision==='applies'&&x.context===R().context(s)).map(x=>({key:x.key,value:x.value,doc:x.doc,edition:x.edition,clause:x.clause,scope:x.scope}));
 return {...c,table,normativeEvidence:evidence,tableSource:effective.length?d.sources?.kz||'Таблица Кз / КПЗ действующего участка':'',stamp:R().stamp([c.stamp,table])};
}
function build(project,input={},options={}){
 const demo=options.demo===true,params={...(demo?demoInput:defaultInput),...copy(input||{})},floorHeight=checkedHeight(params.floorHeight);
 // Drop unknown keys and ensure the private project is not augmented with arbitrary input.
 const normalized=Object.fromEntries(Object.keys(defaultInput).map(k=>[k,params[k]]));normalized.floorHeight=floorHeight;
 const current=demo?null:copy(project||{}),d=demo?null:P().study(current);
 need(demo||(!d.contextError&&!d.areaError&&number(d.land)&&d.land>0),d?.contextError||d?.areaError||'Нужна однозначная площадь общего ЗУ.');
 const context=demo?L().demo():verifiedContext(current,d);
 const result=L().proposal(context,normalized);
 need(Array.isArray(result.variants),'Не получен расчёт компоновки.');
 // Geometry is immutable. Use the actual set of cells used by Layout77.
 const free=context.geometry.cells.length?C().union(...context.geometry.cells.map(r=>[r])):[];
 return finalize({kind:planTag,context,result,input:normalized,demo,stamp:demo?'Учебная схема, вне проекта':realStamp(current),free,createdAt:new Date().toISOString(),manualEdits:[],budgetBasis:demo?null:commonBudget(current)});
}
function assertPlan(plan){need(plan&&created.has(plan)&&plan.kind===planTag,'Эскиз не сформирован в текущей сессии. Выполните новое построение.')}
function valid(plan,project){try{assertPlan(plan);if(plan.demo)return true;const d=P().study(project||{});if(d.contextError||d.areaError||!(d.land>0))return false;
 return realStamp(project)===plan.stamp&&verifiedContext(project,d).stamp===plan.context.stamp}catch(_){return false}}
function bounds(poly){let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const p of poly)for(const r of p)for(const [x,y] of r){need(number(x)&&number(y),'Некорректные координаты карты');minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}need(maxX>minX&&maxY>minY,'Пустая геометрия');return {minX,minY,maxX,maxY}}
const safeIndex=(n,v)=>Number.isInteger(n)&&n>=0&&n<v.length;
function scene(plan,index=0){
 assertPlan(plan);const c=plan.context,r=plan.result,o=r.o;
 need(safeIndex(index,r.variants),'Эскиз не найден. '+(r.reason||''));
 const v=r.variants[index],objects=[],add=(kind,id,parts,extra={})=>objects.push({id,kind,label:labelKinds[kind]||kind,parts:copy(parts),...extra}),f=o.floors,h=plan.input.floorHeight==null?null:f*plan.input.floorHeight;
 add('road','road',[v.road]);
 v.buildings.forEach((b,i)=>add('building','building-'+i,b.parts,{index:i,label:'Корпус '+(i+1),floors:f,height:h,box:copy(b.box),flipped:b.flipped,footprint:sum(b.parts.map(area)),gross:sum(b.parts.map(area))*f,heightBasis:h==null?'Высота неизвестна; количество этажей показано схематично':'Эскизная высота = этажность × высота одного этажа; без кровли/парапета'}));
 v.paths.forEach((p,i)=>add('path','path-'+i,[p],{buildingIndex:p.id-1,label:'Подход к корпусу '+p.id}));
 v.parking.forEach((p,i)=>add(p.kind==='mgn'?'mgn':'parking','parking-'+i,[p]));
 for(const [k,a] of Object.entries(v.amenities))a.forEach((x,i)=>add(k,k+'-'+i,[x]));
 const zones=c.map.zones.map((z,i)=>({id:'zone-'+i,label:z.name,kind:z.kind,mode:z.mode,polys:copy(z.polys),modeLabel:G().modes[z.mode]}));
 const metrics=[],metric=(id,label,value,unit,detail='',status)=>metrics.push({id,label,value:number(value)?value:null,unit,detail,status:status||(number(value)?'preliminary':'unknown')});
 metric('land','Площадь участка',c.geometry.land,'м²','По исходной карте; не подменяет сведения ЕГРН');
 metric('free','Доступный контур',v.freeArea,'м²','Фактические допустимые клетки Layout77, после принятых ограничений');
 metric('buildings','Корпусов размещено',v.count,'шт.','Запрошено '+v.requested,v.count<v.requested?'deficit':'preliminary');
 metric('footprint','Пятно корпусов',v.footprint,'м²','Сумма частей корпусов без повторного учёта');
 metric('gfa','Надземная площадь',v.gross,'м²','Пятно × однородная этажность');
 metric('kz','Кз',v.kz,'%','Пятно / ЗУ × 100%');
 metric('kzLimit','Предел Кз',o.kz,'%','Из действующего контекста и строки этажности');
 metric('kpd','КПЗ',v.kpd,'','Надземная площадь / ЗУ');
 metric('kpdLimit','Предел КПЗ',o.kpd,'','Из действующего контекста и строки этажности');
 metric('housing','Площадь квартир (оценка)',v.sold,'м²','Надземная площадь × заданная доля жилья; не подтверждённая реализуемая площадь');
 metric('sales','Реализуемая площадь',null,'м²','Не подтверждена отдельно; условная площадь квартир не переносится в продажи.');
 metric('residential','Общая жилая часть здания',null,'м²','Не определена отдельно от общей надземной площади и доли квартир.');
 let budget=null;try{if(!plan.demo&&plan.budgetBasis&&number(v.sold))budget=dep('economy75','Economy75').calc({housing:v.sold,commercial:v.commercial,gfa:v.gross,parking:null,land:c.geometry.land},plan.budgetBasis).housingBuild??null}catch(_){}
 metric('budget:housing','Предварительный бюджет жилья',budget,'₽',budget==null?'Нет единой подтверждённой ставки на реализуемую площадь или площади квартир; демонстрация не содержит цены.':'Только условная площадь квартир эскиза × итоговая ставка '+plan.budgetBasis.realizableRate+' ₽/м². Источник: '+plan.budgetBasis.realizableSource+'. Не полная себестоимость, не прибыль; коммерция, отдельные расходы и сопоставимость с реализуемой площадью требуют сверки.');
 metric('apartments','Квартир (оценка)',v.apartments,'шт.','Вниз от площади жилья / средней площади квартиры');
 metric('people','Жители (оценка)',v.people,'чел.','Вверх от числа квартир × жителей на квартиру');
 metric('commercial','Оценка площади коммерции',v.commercial,'м²','Доля надземной площади');
 metric('parking','Наземных мест размещено',v.parking.length,'м/м','Только геометрические места; потребность по нормам отдельно');
 metric('target:parking','Наземных мест по заданию',o.parking,'м/м','Пользовательская цель; не нормативная потребность');
 metric('mgn','Мест МГН размещено',v.mgnPlaced,'м/м','Входят в общее количество наземных мест');
 metric('target:mgn','Мест МГН по заданию',o.mgn,'м/м','Пользовательская цель; входит в наземные места');
 for(const k of ['green','kids','sport','other']){metric(k,labelKinds[k],v.allocated[k],'м²','Размещённая площадь; запрошено '+(o[k]??'не задано'),v.deficits[k]===null?'unknown':v.deficits[k]>eps?'deficit':'preliminary');metric('target:'+k,'По заданию · '+labelKinds[k],o[k],'м²','Пользовательская цель размещения');}
 for(const k of ['parking','mgn','green','kids','sport','other'])metric('deficit:'+k,'Дефицит · '+labelKinds[k],v.deficits[k],['parking','mgn'].includes(k)?'м/м':'м²','Сравнение с введённым заданием',v.deficits[k]===null?'unknown':v.deficits[k]>eps?'deficit':'preliminary');
 metric('used','Занятая свободная площадь',v.usedArea,'м²','Без взаимных пересечений');
 metric('unused','Остаток свободной площади',v.unused,'м²','Не означает возможность дополнительной застройки');
 const controls=v.core||{};metric('norm:parking','Расчётная потребность в парковках',controls.total,'м/м','Из общего расчётного Model; не только наземное размещение');metric('norm:doo','Потребность ДОО',controls.doo,'мест','Условно по проектной численности');metric('norm:school','Потребность школы',controls.school,'мест','Условно по проектной численности');
 metric('norm:green','Расчётное озеленение',controls.green40,'м²','Из общего Model; проверить действующую методику');metric('norm:vegetation','Расчётная территория озеленения',controls.vegetation,'м²','Из общего Model; не суммируется автоматически');metric('norm:kids','Расчётная детская площадка',controls.kids,'м²','Из общего Model');metric('norm:sport','Расчётная спортивная площадка',controls.sport,'м²','Из общего Model');
 metric('actual:doo','Размещено мест ДОО',null,'мест','Социальные учреждения отдельно не размещались; факт не известен');metric('actual:school','Размещено мест школы',null,'мест','Социальные учреждения отдельно не размещались; факт не известен');
 const warnings=[plan.demo?'Учебный синтетический контур — не данные проекта.':'Исходный контур сверён в матрице; эскиз не является подтверждением градостроительного соответствия.',
 'Инсоляция, естественное освещение, пожарный проезд, внешние въезды и инженерные сети не рассчитаны. Схема не является генпланом или основанием для согласования.',
 'Пригодность формы и площади площадок, нормативные габариты, расположение выходов и доступность МГН требуют проверки специалистом.',
 h==null?'Высота зданий не задана — в 3D допустима только схематичная визуализация этажности.':'Высота условна по введённой высоте этажа, без кровли и технических этажей.',
 ...(v.complete?['Заданные геометрические цели размещения достигнуты; это не нормативная проверка.']:['Не все цели размещения достигнуты или заданы.']),
 ...(controls.sourceError?[controls.sourceError]:[]),...(v.lockParkingDeficit?['Фиксированная вместимость не достигнута.']:[])];
 return {bounds:bounds(c.map.polys),boundary:copy(c.map.polys),free:copy(plan.free),zones,objects,metrics,warnings,source:c.map.source,normativeEvidence:copy(c.normativeEvidence||[]),tableSource:c.tableSource||null,demo:plan.demo,targets:Object.fromEntries(['parking','mgn','green','kids','sport','other'].map(k=>[k,o[k]])),placed:{parking:v.parking.length,mgn:v.mgnPlaced,...copy(v.allocated)},deficits:copy(v.deficits),complete:v.complete,core:copy(v.core??null),floors:f,height:h,index,variantCount:r.variants.length};
}
function fits(r,free,used){if(r.w<=eps||r.h<=eps)return r.w>=0&&r.h>=0;return used.every(x=>L().overlap(r,x)<=eps)&&B().area(C().difference(rect(r),free))<=Math.max(eps,area(r)*1e-10)}
function editBuilding(plan,variantIndex,buildingIndex,patch={}){
 assertPlan(plan);need(safeIndex(variantIndex,plan.result.variants),'Эскиз не найден');
 const old=plan.result.variants[variantIndex],o=plan.result.o;need(safeIndex(buildingIndex,old.buildings),'Корпус не найден');
 need(patch&&typeof patch==='object'&&!Array.isArray(patch)&&Object.keys(patch).every(k=>['dx','dy','rotation','floors'].includes(k)),'Параметр редактирования не поддерживается.');
 const dx=own(patch,'dx')?patch.dx:0,dy=own(patch,'dy')?patch.dy:0,rotation=own(patch,'rotation')?patch.rotation:0;
 need(number(dx)&&number(dy)&&Math.abs(dx)<1e7&&Math.abs(dy)<1e7&&[0,90].includes(rotation),'Смещение в метрах и поворот 0°/90° должны быть конечными числами.');
 need(!own(patch,'floors')||patch.floors===o.floors,'Измените этажность всего эскиза и повторите компоновку: частичная смена этажности не проверяется.');
 if(dx===0&&dy===0&&rotation===0)return plan;
 const next=copy(plan),v=next.result.variants[variantIndex],b=v.buildings[buildingIndex],oldArea=sum(b.parts.map(area)),box={x:b.box.x+dx,y:b.box.y+dy,w:rotation===90?b.box.h:b.box.w,h:rotation===90?b.box.w:b.box.h},flipped=rotation===90?!b.flipped:b.flipped;
 const parts=L().templateParts(o.key,box.x,box.y,box.w,box.h,o.wing,flipped),other=v.buildings.filter((_,i)=>i!==buildingIndex);
 need(other.every(x=>B().dist(x.box,box)>=o.gap-eps&&L().overlap(x.box,box)<=eps),'Нарушен заданный интервал между корпусами или их габариты пересекаются.');
 need(Math.abs(sum(parts.map(area))-oldArea)<=eps,'Изменение пятна корпуса недопустимо; повторите компоновку.');
 const remainingPaths=v.paths.filter(x=>x.id!==buildingIndex+1),used=[v.road,...other.flatMap(x=>x.parts),...remainingPaths,...v.parking,...Object.values(v.amenities).flat()];
 need(parts.every(x=>fits(x,plan.free,used)),'Корпус пересекает объект или выходит за допустимые клетки проверенного контура.');
 let path=null;
 for(const part of parts){for(const candidate of L().connectedPath(part,v.road,v.vertical,o.pathWidth)||[]){if(fits(candidate,plan.free,[...used,...parts])){path=candidate;break}}if(path)break}
 need(path,'После переноса не найден непересекающийся пешеходный подход заданной ширины к внутреннему проезду.');
 v.buildings[buildingIndex]={box,parts,path,flipped};v.paths=[...remainingPaths,...(area(path)>eps?[{...path,kind:'building',id:buildingIndex+1}]:[])];
 const all=[v.road,...v.buildings.flatMap(x=>x.parts),...v.paths,...v.parking,...Object.values(v.amenities).flat()];
 v.usedArea=sum(all.map(area));v.unused=Math.max(0,v.freeArea-v.usedArea);
 need(v.usedArea<=v.freeArea+eps,'Нарушен баланс свободного контура.');
 // Footprint, gross, fixed quantities and normative demand unchanged; only
 // path and residual land changed, because shape area and floors are invariant.
 next.manualEdits.push({variantIndex,buildingIndex,dx,dy,rotation,at:new Date().toISOString()});
 return finalize(next);
}
function exportDraft(plan){assertPlan(plan);return {kind:'ng-tep-concept-draft',version:'0.79.6',status:'Предварительный эскиз. НЕ утверждённые ТЭП, НЕ согласованный генплан.',demo:plan.demo,stamp:plan.stamp,createdAt:plan.createdAt,source:plan.demo?'Учебный контур':plan.context.map.source,input:copy(plan.input),limits:copy(plan.context.limits),edits:copy(plan.manualEdits),reason:plan.result.reason||null,scenes:plan.result.variants.map((_,i)=>scene(plan,i))}}
return Object.freeze({build,scene,editBuilding,valid,exportDraft,defaultInput,demoInput,templates:L().templates});
});
