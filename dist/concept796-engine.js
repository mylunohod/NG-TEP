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
function budgetStatus(project,demo=false){
 if(demo)return {reason:'Учебный пример: стоимость не предусмотрена.',basis:null};
 try{
  const E=dep('economy75','Economy75'),m=E.model(project),a=m.d.cases[0];
  const missing=m.d.cases.some(c=>c.buildBasis!=='realizable'||!number(c.realizableRate)||c.realizableRate<=0);
  if(m.d.cases.length!==3||missing)return {reason:'Нужны ставки на реализуемый м² жилья для всех трёх сценариев в «Экономических исходных».',basis:null};
  if(m.d.cases.some(c=>!String(c.realizableSource||'').trim()||!c.coverage))return {reason:'Укажите источники ставки и состав бюджета для каждого сценария.',basis:null};
  const comparable=c=>R().stamp([c.buildBasis,c.realizableRate,c.realizableSource,c.coverage]);
  if(!m.d.cases.every(c=>comparable(c)===comparable(a)))return {reason:'Ставки, их источники или состав бюджета трёх сценариев различаются. Для эскиза нужна общая сопоставимая ставка.',basis:null};
  if(m.stale||!m.d.reviewedAt)return {reason:'Ставки не сверены с текущими ТЭП или исходные данные изменились. Повторите сверку в «Экономических исходных».',basis:null};
  if(!m.sensitivityAccepted)return {reason:'Нужно явно разрешить условную чувствительность 3D (площадь квартир × ставка) в «Экономических исходных».',basis:null};
  return {reason:'',basis:{buildBasis:'realizable',realizableRate:a.realizableRate,realizableSource:a.realizableSource,coverage:copy(a.coverage)}};
 }catch(_){return {reason:'Не удалось проверить исходные ставки. Откройте «Экономические исходные».',basis:null}}
}
// Accepted, parcel-bound intake evidence only. No fallback from blank or edited values.
// A multi-house aggregate is comparable only if every house has independent evidence.
function confirmedTargets(project){
 const out={},details={},mapping={footprint:'footprint',gfa:'gfa',housing:'area',apartments:'apartments',green:'green',sales:'sales'};
 const D=dep('land-doc-engine','LandDocs'),cad=[...new Set([project?.gip?.land?.cad,project?.planning?.site?.demo?'':project?.planning?.site?.cad,project?.decision35?.land?.main?.cad].filter(Boolean).flatMap(x=>D.cadastralList(x)))];
 const houses=project?.houses||[],records=project?.intake792?.records||[],ok=project?.opt?.scope==='shared'&&project?.opt?.contour==='lot'&&cad.length===1&&D.validCad(cad[0])&&!D.contextError(project,cad[0])&&houses.length>0&&!(project?.decision35?.land?.mode==='project'&&(project?.decision35?.land?.parts||[]).length);
 const numeric=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0?x:typeof x==='string'&&/^\d+(?:[.,]\d+)?$/.test(x.trim())?Number(x.replace(',','.')):null;
 for(const [id,field] of Object.entries(mapping)){
  out[id]=null;details[id]={status:'unknown',reason:'Нет подтверждённого источника по всем домам.',houseCount:houses.length,accepted:0,pzu:0};
  if(!ok){details[id].reason='Нет однозначной привязки к одному участку.';continue;}
  let total=0,n=0,pzu=0,ambiguous=false;const seen=new Set();
  for(const [j,h] of houses.entries()){
   const value=numeric(h[field]);if(h.method==='mix'||value===null||(['footprint','gfa','housing','apartments'].includes(id)&&value<=0)||(id==='apartments'&&!Number.isSafeInteger(value)))continue;
   const related=records.filter(r=>r.field===field&&r.house===j&&r.houseName===h.name&&r.cad===cad[0]&&r.region===project.opt.region&&r.scope===project.opt.scope&&['pzu','ar','tep','pz'].includes(r.kind)&&r.source?.trim()&&r.where?.trim()&&r.raw?.trim()&&Number.isFinite(Date.parse(r.at)));
   // A previous record with a conflicting value is not hidden by a more recent match.
   if(!related.length||related.some(r=>numeric(r.value)!==value))continue;
   const keys=[...new Set(related.map(r=>JSON.stringify([r.source,r.where,r.raw])))];
   if(keys.some(k=>seen.has(k))){ambiguous=true;continue;}keys.forEach(k=>seen.add(k));
   n++;total+=value;if(related.some(r=>r.kind==='pzu'))pzu++;
  }
  details[id]={status:n===houses.length&&!ambiguous&&Number.isFinite(total)&&total<=Number.MAX_SAFE_INTEGER?'confirmed':'unknown',reason:ambiguous?'Один фрагмент источника повторён по разным домам; итог не суммируется.':n===houses.length?'Принятые значения и текущий ввод совпадают.':'Есть неподтверждённые или изменённые значения; итог не подставляется.',houseCount:houses.length,accepted:n,pzu};
  if(details[id].status==='confirmed')out[id]=total;
 }
 return {values:out,details};
}
function scenarioTarget(d){
 const r=d?.selected;
 if(!r||r.error||d.contextError||d.areaError||!(r.q>0)||!number(r.footprint)||r.footprint<=0||!number(r.gfa)||r.gfa<=0||!Number.isSafeInteger(r.fl)||r.fl<1)return null;
 return {footprint:r.footprint,gfa:r.gfa,floors:r.fl};
}
// Set the editable length only. The ordinary build still checks the mask,
// applicable floor row, locks, clearances and all placed objects.
function sizeFromScenario(project,input,quarter=false){
 const target=scenarioTarget(P().study(project||{}));
 need(target,'Нужен выбранный ТЭП с пятном, надземной площадью и этажностью.');
 const metres=v=>/^\d+(?:[.,]\d+)?$/.test(String(v).trim())?Number(String(v).replace(',','.')):NaN;
 const w=metres(input.width),n=metres(input.count),wing=metres(input.wing);
 need(w>=3&&w<=200&&Number.isInteger(n)&&n>=1&&n<=50,'Укажите ширину корпуса и целое число корпусов.');
 const court=!quarter&&input.template==='courtyard';
 if(court)need(wing>=3&&wing<=80&&w>2*wing+1,'Проверьте ширину крыла и корпуса.');
 const area=target.footprint/n;
 const depth=Math.floor((court?wing+(area-w*wing)/(2*wing):area/w)*1e7)/1e7;
 need(depth>=3&&depth<=200&&(!court||depth>2*wing+1),'Пятно не делится на допустимые корпуса при этих размерах. Измените ширину или количество.');
 return {target,input:{...copy(input),depth,floors:target.floors,...(quarter?{floorsLow:target.floors,floorsHigh:target.floors}:{}),confirmed:false}};
}
function takeGoals(project,input={}){
 const d=P().study(project||{}),r=d.selected;
 if(!r||r.error||d.contextError||d.areaError||!number(r.q)||r.q<=0)return {available:false,input:copy(input),reason:d.contextError||d.areaError||d.z?.error||'Нет доступного выбранного сценария ТЭП.'};
 const a={...copy(input)},known={floors:r.fl,parking:r.surface,green:r.greenArea,kids:r.kids,sport:r.sport},assumptions=r.assumptions||d.site?.cases?.[d.idx];
 // Never infer a building count from aggregate TEP. Preserve explicitly entered
 // unknown targets and dimensions; transfer only values that actually exist.
 for(const [k,v] of Object.entries(known))if(number(v)&&v>=0&&(!(k==='floors'||k==='parking')||Number.isSafeInteger(v)))a[k]=Math.round(v*100)/100;
 if(assumptions)for(const [k,v] of [['eff',assumptions.eff],['avg',assumptions.avg],['people',assumptions.people],['commercial',assumptions.comm]])if(number(v)&&v>=0)a[k]=v;
 a.confirmed=false;
 return {available:true,input:a,reason:'Цели и этажность выбранного сценария внесены в черновик. Размеры и число корпусов, МГН и прочие неизвестные цели не подменены. Проверьте параметры эскиза.'};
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
// A boundary-only preview does not use or imply the accepted construction mask.
function boundaryPreview(project,d){
 try{
  const s=project||{},ids=[...new Set([s.gip?.land?.cad,s.planning?.site?.demo?'':s.planning?.site?.cad,s.decision35?.land?.main?.cad].flatMap(R().cad))];
  if(s.opt?.scope!=='shared'||s.opt?.contour!=='lot'||ids.length!==1||!number(d.land)||d.land<=0||d.contextError||d.areaError)return null;
  const matches=(s.maps30||[]).filter(p=>p.cad===ids[0]&&p.region===s.opt.region&&!/^Учебный контур/i.test(p.source||''));
  if(matches.length!==1)return null;
  const p=G().valid(matches[0]),polys=C().union(...p.polys.map(poly=>[poly])),a=B().area(polys);
  if(!number(a)||Math.abs(a-d.land)>Math.max(1,d.land*.005))return null;
  return {bounds:bounds(p.polys),boundary:copy(p.polys),free:[],zones:[],objects:[],preview:true,demo:false};
 }catch(_){return null}
}
function historicalContext(project,d,input){
 const s=project||{},ids=[...new Set([s.gip?.land?.cad,s.planning?.site?.demo?'':s.planning?.site?.cad,s.decision35?.land?.main?.cad].flatMap(R().cad))];
 need(!d.contextError&&!d.areaError&&number(d.land)&&d.land>0&&s.opt?.scope==='shared'&&s.opt?.contour==='lot'&&ids.length===1,d.contextError||d.areaError||'Для схемы по ГПЗУ нужен один определённый участок.');
 need(!d.z?.error,d.z?.error||'Проверьте исходные данные ТЭП.');
 const matching=(s.maps30||[]).filter(p=>p.cad===ids[0]&&p.region===s.opt.region&&!/^Учебный контур/i.test(p.source||''));
 need(matching.length===1&&matching[0].gpzu797,'Нет единственного контура с координатами, извлечёнными из ГПЗУ.');
 const Geo=dep('gpzuGeo797','GpzuGeo797');need(Geo?.inspectMap,'Модуль проверки координат ГПЗУ не загружен.');
 const p=Geo.inspectMap(matching[0]),m=p.gpzu797;
 need(m.placementPolys?.length,'В ГПЗУ отсутствует читаемый координатный контур планируемого размещения ОКС. Доступен только просмотр границ.');
 need(Math.abs(d.land-m.declaredArea)<=.01&&Math.abs(m.coordinateArea-d.land)<=Math.max(1,d.land*.005),'Площади ГПЗУ и расчётного контура не совпадают.');
 need(!p.opt?.stop&&R().effective(s,'vri')!=='no'&&s.gip?.land?.vri!=='prohibited'&&!['no','prohibited'].includes(d.site?.vri),'В известных исходных данных есть запрет размещения МКД.');
 const acceptedDoc=String(s.gip?.land?.gpzu||d.site?.gpzu||'').trim();
 // Exact document binding: the old parcel map and accepted normative document
 // must name the same source, not merely have the same parcel number.
 need(acceptedDoc&&acceptedDoc===String(m.doc).trim(),'Примите из этого ГПЗУ нормативные данные (таблица этажности и реквизиты). Источники карты и ТЭП должны совпадать.');
 const D=dep('land-doc-engine','LandDocs'),g=s.gip?.land||{},gp=g.provenance?.gpzu,fp=g.provenance?.floorTable;
 const sameFile=(gp?.sources||[]).some(a=>a.kind==='gpzu'&&!a.ocr&&(fp?.sources||[]).some(b=>b.kind==='gpzu'&&!b.ocr&&a.file===b.file));
 need(!d.pzzFallback&&gp?.parcel===ids[0]&&fp?.parcel===ids[0]&&gp.value===g.gpzu&&fp.value===g.floorTable&&d.site?.floorTable===g.floorTable&&!D.stale(g,gp)&&!D.stale(g,fp)&&sameFile,'Нужна читаемая таблица этажности из того же принятого ГПЗУ; ПЗЗ или отдельный ручной коэффициент не заменяют эту привязку.');
 const table=D.floorLimits(d.site?.floorTable)||[],r=d.selected,fl=Number(String(input.floors).replace(',','.')),row=table.find(x=>x.floor===fl);
 need(r?.fl===fl&&r.normFloor&&row&&number(r.normKz)&&number(r.normKpd),'Выберите сценарий ТЭП с точной строкой Кз / КПЗ для заданной этажности и перенесите его цели.');
 need(r.normKz>0&&r.normKpd>0,'По известным пределам ненулевой эскиз не допускается.');
 const kz=Math.min(r.normKz,row.kz),kpd=Math.min(r.normKpd,row.kpd);
 const clean=ps=>ps.map(poly=>poly.map(ring=>ring.length>3&&ring[0][0]===ring.at(-1)[0]&&ring[0][1]===ring.at(-1)[1]?ring.slice(0,-1):ring));
 const {gpzu797:_metadata,...base}=copy(p); // internal working geometry; never changes the map or its verification flags
 // Intersect known historical placement with actual parcel and known exclusion
 // layers. Treat any non-allow layer conservatively as unavailable, except the
 // placement polygon itself (a reference, not a prohibition).
 const placementKey=R().stamp(m.placementPolys),zones=base.zones.filter(z=>!(z.kind==='pzz'&&z.mode==='check'&&R().stamp(z.polys)===placementKey)).map(z=>({...z,mode:z.mode==='allow'?'allow':'foot'}));
 const {geo60:_geo,cad48:_dxf,zone57Records:_zones,design:_design,designPolys:_designs,...work}=base;
 const working={...work,zones,opt:{...work.opt,stop:false,limit:fl,floors:fl,kz},coverageIncomplete:true};
 const parcelFree=G().geometry(working),available=parcelFree.cells.length?C().union(...parcelFree.cells.map(r=>[r])):[];
 need(available.length,'Не осталось участка вне известных ограничений.');
 const clipped=clean(C().intersection(available,m.placementPolys));
 need(clipped.length&&B().area(clipped)>eps,'Контур планируемого размещения не пересекается со свободной известной частью участка.');
 const clippedGeometry=G().geometry({...working,polys:clipped,zones:[],opt:{...working.opt,setback:0}});
 need(clippedGeometry.cells.length&&clippedGeometry.free>eps,'Нет пригодной известной геометрии для условного поиска.');
 const locked=dep('locks71','Locks71').status(s,d.land);need(!locked.error,locked.error||'Проверьте фиксированные параметры проекта.');
 return {lock:locked.lock,map:p,geometry:{...clippedGeometry,land:d.land},limits:{kz,kpd,floors:fl},table:[row],project:s,conditional:true,
  normativeEvidence:[],tableSource:d.sources?.kz||'Таблица ГПЗУ · исторический документ; актуальность не подтверждена',
  stamp:R().stamp([R().context(s),R().mapStamp(p),m,fl,kz,kpd,locked.lock,d.land])};
}
function diagnostics(project,input={},options={}){
 const rows=[],put=(id,title,ok,detail,action)=>rows.push({id,title,ok,detail,action});
 const demo=options.demo===true,params={...(demo?demoInput:defaultInput),...input};let d,preview=null,ctx=null,geometry,historical=null,historicalReason='Нет координатной схемы ГПЗУ.';
 if(!demo){
  try{d=P().study(project||{});}catch(e){put('project','Исходные данные участка',false,e.message||'Ошибка исходных данных.','map');}
  const landOk=!!d&&!d.contextError&&!d.areaError&&number(d.land)&&d.land>0;
  put('plot','Площадь и расчётный контур',landOk,landOk?'Площадь ЗУ: '+d.land.toLocaleString('ru-RU')+' м².':d?.contextError||d?.areaError||'Укажите однозначную площадь общего ЗУ.','map');
  if(landOk){
   preview=boundaryPreview(project,d);
   try{historical=historicalContext(project,d,params);}catch(e){historicalReason=e.message||historicalReason;}
   try{geometry=R().geometry(project,d.land)}catch(_){}
  }
  const geoOk=!!(geometry?.applied&&geometry?.reviewed&&!geometry.differs&&geometry.g&&geometry.p);
  const mapReason=geometry?.reason||'Нет применённого контура для выбранного участка.';
  put('map','Границы и ограничения участка',geoOk,geoOk?'Сверенная карта применена.':(preview?'Граница известна (предпросмотр без застройки). ':'')+mapReason+(geometry?.reviewed&&!geometry.applied?' Включите применение отсечения пятна.':''),'map');
  let norms=false,normReason='Нужны подтверждённые в матрице Кз, КПЗ, этажность и допустимость МКД по ВРИ.';
  try{
   const kz=R().effective(project,'kz'),kpd=R().effective(project,'kpd'),f=R().effective(project,'floors'),vri=R().effective(project,'vri');
   const missing=[kz==null?'Кз':null,kpd==null?'КПЗ':null,f==null?'этажность':null,vri!=='yes'?'допустимость МКД по ВРИ':null].filter(Boolean);
   const stop=d?.z?.error||'';
   if(/регламент не установлен|Таблица Кз \/ КПЗ|ГПЗУ указан|территориальные зоны|площадь расч[её]тного контура не совпадает|при указанном ВРИ отключена/i.test(stop))normReason=stop;
   else if(missing.length)normReason='В матрице норм нужно подтвердить: '+missing.join(', ')+'.';
   else {norms=true;normReason='Кз, КПЗ, этажность и ВРИ подтверждены в матрице. Учитывается выбранная этажность.';}
  }catch(_){}
  put('norms','ГПЗУ, Кз и КПЗ',norms,normReason,'norms');
  if(geoOk&&norms&&landOk){try{ctx=verifiedContext(project,d)}catch(e){put('context','Применимость ограничений',false,e.message||'Проверьте ограничения.','norms');}}
 }else ctx=L().demo();
 const confirmed=params.confirmed===true&&typeof params.proof==='string'&&params.proof.trim().length>=5&&params.proof.length<=700;
 put('parameters','Размеры и интервалы эскиза',confirmed,confirmed?'Исходные параметры подтверждены для эскиза.':'Укажите основание размеров или явно названное эскизное допущение и отметьте сверку справа.','parameters');
 if(ctx&&confirmed){try{checkedHeight(params.floorHeight);L().parse(params,ctx)}catch(e){put('input','Параметры размещения',false,e.message||'Проверьте параметры эскиза.','parameters');}}
 let conditionalReady=false;
 if(historical){try{checkedHeight(params.floorHeight);L().parse(params,historical);conditionalReady=true;historicalReason=''}catch(e){historicalReason=e.message||'Проверьте эскизные параметры.';}}
 return {rows,ready:rows.every(r=>r.ok),preview,historical:{available:!!historical,ready:conditionalReady,reason:historicalReason}};
}
function build(project,input={},options={}){
 const demo=options.demo===true,params={...(demo?demoInput:defaultInput),...copy(input||{})},floorHeight=checkedHeight(params.floorHeight);
 // Drop unknown keys and ensure the private project is not augmented with arbitrary input.
 const normalized=Object.fromEntries(Object.keys(defaultInput).map(k=>[k,params[k]]));normalized.floorHeight=floorHeight;
 const current=demo?null:copy(project||{}),d=demo?null:P().study(current);
 need(demo||(!d.contextError&&!d.areaError&&number(d.land)&&d.land>0),d?.contextError||d?.areaError||'Нужна однозначная площадь общего ЗУ.');
 const conditional=!demo&&options.conditional===true;
 const context=demo?L().demo():conditional?historicalContext(current,d,normalized):verifiedContext(current,d);
 const requestedStep=normalized.step;let result,searchNote='';
 // Large conditional scenarios can exceed the bounded Layout77 operation
 // budget at 5 m. Retry only the explicit complexity guard with coarser
 // search, never relax geometric or numeric constraints.
 const initialStep=Number(String(requestedStep).replace(',','.'));
 const steps=conditional&&Number.isFinite(initialStep)&&initialStep>=1&&initialStep<=40?[initialStep,10,15,20,30,40].filter((v,i,a)=>v>=initialStep&&a.indexOf(v)===i):[requestedStep];
 for(const step of steps){try{normalized.step=step;result=L().proposal(context,normalized);if(step!==initialStep&&conditional)searchNote='Шаг поиска увеличен с '+requestedStep+' до '+step+' м из-за сложности компоновки. Это не нормативный допуск; более мелкая сетка может дать другие варианты.';break;}catch(e){if(!conditional||!/слишком сложная компоновка|слишком много позиций|слишком сложная геометрия/i.test(e.message)||step===steps.at(-1))throw e;}}
 need(Array.isArray(result?.variants),'Не получен расчёт компоновки.');
 if(result.searchStopped)searchNote+=(searchNote?' ':'')+'Достигнут предел поиска: показаны только полностью проверенные найденные геометрии. Возможны другие решения.';
 // Geometry is immutable. Use the actual set of cells used by Layout77.
 const free=context.geometry.cells.length?C().union(...context.geometry.cells.map(r=>[r])):[],budget=budgetStatus(current,demo);
 return finalize({kind:planTag,target:scenarioTarget(d),context,result,input:normalized,demo,conditional,stamp:demo?'Учебная схема, вне проекта':realStamp(current),free,createdAt:new Date().toISOString(),manualEdits:[],searchNote,budgetBasis:budget.basis,budgetReason:budget.reason});
}
function assertPlan(plan){need(plan&&created.has(plan)&&plan.kind===planTag,'Эскиз не сформирован в текущей сессии. Выполните новое построение.')}
function valid(plan,project){try{assertPlan(plan);if(plan.demo)return true;const d=P().study(project||{});if(d.contextError||d.areaError||!(d.land>0))return false;
 return realStamp(project)===plan.stamp&&(plan.conditional?historicalContext(project,d,plan.input):verifiedContext(project,d)).stamp===plan.context.stamp}catch(_){return false}}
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
 const zones=c.map.zones.map((z,i)=>({id:'zone-'+i,label:z.name,kind:z.kind,mode:z.mode,polys:copy(z.polys),modeLabel:G().modes[z.mode],placementRef:!!(plan.conditional&&z.kind==='pzz'&&z.mode==='check'&&R().stamp(z.polys)===R().stamp(c.map.gpzu797?.placementPolys))}));
 const priority=L().goalCoverage(v,o),metrics=[],metric=(id,label,value,unit,detail='',status)=>metrics.push({id,label,value:number(value)?value:null,unit,detail,status:status||(number(value)?'preliminary':'unknown')});
 metric('land','Площадь участка',c.geometry.land,'м²',plan.conditional?'Площадь из ГПЗУ, использована как знаменатель Кз / КПЗ. Координатная площадь может незначительно отличаться.':'По исходной карте; не подменяет сведения ЕГРН');
 metric('free',plan.conditional?'Известная условная область':'Доступный контур',v.freeArea,'м²',plan.conditional?'Пересечение известного исторического контура размещения с участком и известными исключениями. Полнота ограничений не подтверждена.':'Фактические допустимые клетки Layout77, после принятых ограничений');
 metric('buildings','Корпусов размещено',v.count,'шт.','Запрошено '+v.requested,v.count<v.requested?'deficit':'preliminary');
 metric('footprint','Пятно корпусов',v.footprint,'м²','Сумма частей корпусов без повторного учёта');
 metric('gfa','Надземная площадь',v.gross,'м²','Пятно × однородная этажность');
 metric('kz','Кз',v.kz,'%','Пятно / ЗУ × 100%');
 metric('kzLimit',plan.conditional?'Кз по историческому ГПЗУ':'Предел Кз',o.kz,'%',plan.conditional?'Точная строка этажности; актуальность норм требует сверки.':'Из действующего контекста и строки этажности');
 metric('kpd','КПЗ',v.kpd,'','Надземная площадь / ЗУ');
 metric('kpdLimit',plan.conditional?'КПЗ по историческому ГПЗУ':'Предел КПЗ',o.kpd,'',plan.conditional?'Точная строка этажности; актуальность норм требует сверки.':'Из действующего контекста и строки этажности');
 metric('housing','Площадь квартир (оценка)',v.sold,'м²','Надземная площадь × заданная доля жилья; не подтверждённая реализуемая площадь');
 metric('sales','Реализуемая площадь',null,'м²','Не подтверждена отдельно; условная площадь квартир не переносится в продажи.');
 metric('residential','Общая жилая часть здания',null,'м²','Не определена отдельно от общей надземной площади и доли квартир.');
 let budget=null;try{if(!plan.demo&&plan.budgetBasis&&number(v.sold))budget=dep('economy75','Economy75').calc({housing:v.sold,commercial:v.commercial,gfa:v.gross,parking:null,land:c.geometry.land},plan.budgetBasis).housingBuild??null}catch(_){}
 metric('budget:housing','Оценка жилья по площади квартир',budget,'₽',budget==null?(plan.budgetReason||'Площадь квартир не задана или расчёт ставки не выполнен.')+' Не полный бюджет проекта.':'Только условная площадь квартир эскиза × итоговая ставка '+plan.budgetBasis.realizableRate+' ₽/м². Источник: '+plan.budgetBasis.realizableSource+'. Не полная себестоимость, не прибыль; коммерция, отдельные расходы и сопоставимость с реализуемой площадью требуют сверки.');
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
 metric('priority:coverage','Средняя доля выполненных целей',priority.coverage==null?null:priority.coverage*100,'%','Среднее долей положительных заданных геометрических целей (включая МГН отдельно); ноль и незаданные цели исключены. Не нормативное соответствие.');
 const controls=v.core||{};metric('norm:parking','Расчётная потребность в парковках',controls.total,'м/м','Из общего расчётного Model; не только наземное размещение');metric('norm:doo','Потребность ДОО',controls.doo,'мест','Условно по проектной численности');metric('norm:school','Потребность школы',controls.school,'мест','Условно по проектной численности');
 metric('norm:green','Расчётное озеленение',controls.green40,'м²','Из общего Model; проверить действующую методику');metric('norm:vegetation','Расчётная территория озеленения',controls.vegetation,'м²','Из общего Model; не суммируется автоматически');metric('norm:kids','Расчётная детская площадка',controls.kids,'м²','Из общего Model');metric('norm:sport','Расчётная спортивная площадка',controls.sport,'м²','Из общего Model');
 const gaps={parking:['total',v.parking.length,'Не покрыто наземной расстановкой','м/м','Общая потребность минус наземные места; подземные и вынесенные места не проверены. Не окончательный дефицит.'],green:['green40',v.allocated.green,'Разница по озеленению','м²','Расчётное озеленение минус зелень; применимость проверить.'],vegetation:['vegetation',v.allocated.green,'Разница по территории озеленения','м²','Альтернативный показатель Model, не складывать с озеленением.'],kids:['kids',v.allocated.kids,'Недостаток детских площадок (ориентир)','м²','Расчёт Model минус размещённая площадь; форма и доступность не проверены.'],sport:['sport',v.allocated.sport,'Недостаток спортивных площадок (ориентир)','м²','Расчёт Model минус размещённая площадь; форма и доступность не проверены.']};
 const normGaps={};for(const [id,[key,placed,label,unit,detail]] of Object.entries(gaps)){const value=number(controls[key])?Math.max(0,controls[key]-placed):null;normGaps[id]=value;metric('normGap:'+id,label,value,unit,detail,value===null?'unknown':value>eps?'deficit':'preliminary');}
 metric('actual:doo','Размещено мест ДОО',null,'мест','Социальные учреждения отдельно не размещались; факт не известен');metric('actual:school','Размещено мест школы',null,'мест','Социальные учреждения отдельно не размещались; факт не известен');
 const warnings=[plan.demo?'Учебный синтетический контур — не данные проекта.':plan.conditional?'Условная посадка по историческому ГПЗУ: координаты прочитаны, но актуальность, полнота ЗОУИТ и ограничения не сверены. Не проверка соответствия. Все объекты ограничены известной областью размещения.':'Исходный контур сверён в матрице; эскиз не является подтверждением градостроительного соответствия.',
 'Инсоляция, естественное освещение, пожарный проезд, внешние въезды и инженерные сети не рассчитаны. Схема не является генпланом или основанием для согласования.',
 'Пригодность формы и площади площадок, нормативные габариты, расположение выходов и доступность МГН требуют проверки специалистом.',
 h==null?'Высота зданий не задана — в 3D допустима только схематичная визуализация этажности.':'Высота условна по введённой высоте этажа, без кровли и технических этажей.',
 ...(v.complete?['Заданные геометрические цели размещения достигнуты; это не нормативная проверка.']:['Не все цели размещения достигнуты или заданы.']),
 ...(plan.searchNote?[plan.searchNote]:[]),'Поиск ограничен заданным шагом и расположением единственного внутреннего проезда. Приоритет максимальному найденному количеству корпусов; альтернативы с меньшим числом отмечены отдельно. Это не доказанный оптимум.',...(controls.sourceError?[controls.sourceError]:[]),...(v.lockParkingDeficit?['Фиксированная вместимость не достигнута.']:[])];
 return {bounds:bounds(c.map.polys),boundary:copy(c.map.polys),free:copy(plan.free),zones,objects,metrics,warnings,source:c.map.source,normativeEvidence:copy(c.normativeEvidence||[]),tableSource:c.tableSource||null,demo:plan.demo,conditional:!!plan.conditional,targets:Object.fromEntries(['parking','mgn','green','kids','sport','other'].map(k=>[k,o[k]])),placed:{parking:v.parking.length,mgn:v.mgnPlaced,...copy(v.allocated)},deficits:copy(v.deficits),normGaps,complete:v.complete,variantFocus:v.variantFocus||null,core:copy(v.core??null),floors:f,height:h,index,variantCount:r.variants.length};
}
function fits(r,free,used){if(r.w<=eps||r.h<=eps)return r.w>=0&&r.h>=0;return used.every(x=>L().overlap(r,x)<=eps)&&B().area(C().difference(rect(r),free))<=Math.max(eps,area(r)*1e-10)}
function editBuilding(plan,variantIndex,buildingIndex,patch={}){
 assertPlan(plan);need(!plan.conditional,'Редактирование корпуса доступно только после сверки карты и норм.');need(safeIndex(variantIndex,plan.result.variants),'Эскиз не найден');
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
 v.usedArea=sum(all.map(area));v.unused=Math.max(0,v.freeArea-v.usedArea);v.priority=L().goalCoverage(v,o);
 need(v.usedArea<=v.freeArea+eps,'Нарушен баланс свободного контура.');
 // Footprint, gross, fixed quantities and normative demand unchanged; only
 // path and residual land changed, because shape area and floors are invariant.
 next.manualEdits.push({variantIndex,buildingIndex,dx,dy,rotation,at:new Date().toISOString()});
 return finalize(next);
}
const version=()=>dep('release','NGRelease')?.version||'0.79.6';
function exportDraft(plan){assertPlan(plan);return {kind:'ng-tep-concept-draft',version:version(),status:'Предварительный эскиз. НЕ утверждённые ТЭП, НЕ согласованный генплан.',demo:plan.demo,conditional:!!plan.conditional,stamp:plan.stamp,createdAt:plan.createdAt,source:plan.demo?'Учебный контур':plan.context.map.source,input:copy(plan.input),limits:copy(plan.context.limits),edits:copy(plan.manualEdits),reason:plan.result.reason||null,scenes:plan.result.variants.map((_,i)=>scene(plan,i))}}
// Explicit allowlist: no source, project identifier, cost or input metadata.
// Relative coordinates preserve layout but cannot recover the original origin.
function shareScene(s){
 const x=s.bounds.minX,y=s.bounds.minY,rel=n=>Math.round(n*1e6)/1e6,move=ps=>ps.map(p=>p.map(r=>r.map(([a,b])=>[rel(a-x),rel(b-y)]))),part=p=>({x:rel(p.x-x),y:rel(p.y-y),w:rel(p.w),h:rel(p.h)});
 const ids=new Set(['land','free','buildings','footprint','gfa','kz','kpd','housing','apartments','people','commercial','parking','mgn','green','kids','sport','other','used','unused','norm:parking','norm:doo','norm:school']);
 return {bounds:{minX:0,minY:0,maxX:rel(s.bounds.maxX-x),maxY:rel(s.bounds.maxY-y)},boundary:move(s.boundary),free:move(s.free),zones:s.zones.map((z,i)=>({id:'zone-'+i,label:z.placementRef?'Зона размещения по ППТ':'Ограничение '+(i+1),polys:move(z.polys),placementRef:!!z.placementRef})),
  objects:s.objects.map(o=>({id:o.id,kind:o.kind,label:o.kind==='building'?'Корпус '+(o.index+1):labelKinds[o.kind],parts:o.parts.map(part),...(o.kind==='building'?{floors:o.floors,height:o.height}:{})})),
  metrics:s.metrics.filter(m=>ids.has(m.id)).map(({id,label,value,unit,status})=>({id,label,value,unit,status})),
  targets:copy(s.targets),placed:copy(s.placed),deficits:copy(s.deficits),floors:s.floors,height:s.height,index:s.index,variantCount:s.variantCount,demo:s.demo,conditional:!!s.conditional,source:''};
}
function exportShare(plan){assertPlan(plan);return {kind:'ng-tep-concept-discussion',version:version(),status:'Предварительный эскиз для обсуждения без бюджета и внутренних исходных. НЕ утверждённые ТЭП, НЕ согласованный генплан. Контуры относительные.',demo:plan.demo,conditional:!!plan.conditional,scenes:plan.result.variants.map((_,i)=>shareScene(scene(plan,i)))}}
return Object.freeze({build,scene,editBuilding,valid,exportDraft,exportShare,shareScene,takeGoals,sizeFromScenario,diagnostics,budgetStatus,confirmedTargets,defaultInput,demoInput,templates:L().templates});
});
