/* Preliminary quarter test-fit. Independent immutable scenario; no planning/project mutation. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Quarter800=api})(globalThis,function(root){
'use strict';
const node=typeof module==='object',dep=(file,global)=>node?require('./'+file):root[global];
const E=()=>dep('concept796-engine','Concept796'),L=()=>dep('layout77','Layout77'),B=()=>dep('layout75','Layout75'),G=()=>dep('map-engine','Map30'),C=()=>dep('vendor/clip','polygonClipping'),M=()=>dep('model','Model');
const num=Number.isFinite,eps=1e-6,need=(x,m)=>{if(!x)throw Error(m)},copy=x=>JSON.parse(JSON.stringify(x)),sum=a=>a.reduce((s,v)=>s+v,0),area=r=>r.w*r.h;
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.freeze(x);for(const v of Object.values(x))freeze(v)}return x},created=new WeakSet();
const types=Object.freeze({perimeter:'Открытый / периметральный квартал',towers:'Башни вокруг двора',sections:'Секции вдоль двора'});
const defaultInput=Object.freeze({...E().defaultInput,quarterType:'perimeter',count:4,floorsLow:4,floorsHigh:6});
const demoInput=Object.freeze({...E().demoInput,quarterType:'perimeter',count:3,floorsLow:4,floorsHigh:6,width:10,depth:20,gap:5,step:5,parking:10,green:180,kids:80,sport:50});
const kinds={road:'Условный внутренний проезд',yard:'Внутренний двор (контур, не дополнительная площадь)',building:'Корпус',path:'Пешеходный подход',parking:'Машино-место',mgn:'Место МГН',green:'Озеленение',kids:'Детская площадка',sport:'Спортивная площадка',other:'Прочая площадка'};
const rect=(x,y,w,h)=>({x,y,w,h}),poly=r=>[B().rect(r.x,r.y,r.w,r.h)],bound=ps=>{const p=ps.flat(2);return {minX:Math.min(...p.map(a=>a[0])),maxX:Math.max(...p.map(a=>a[0])),minY:Math.min(...p.map(a=>a[1])),maxY:Math.max(...p.map(a=>a[1]))}};
const shift=(r,x,y)=>({...r,x:r.x+x,y:r.y+y}),rot=r=>rect(-r.y-r.h,r.x,r.h,r.w);
const int=(v,min,max,l)=>{need((typeof v==='number'||typeof v==='string'&&/^\d+$/.test(v.trim()))&&Number.isInteger(+v)&&+v>=min&&+v<=max,'Проверьте '+l);return +v};
function shape(o,kind,rotation,opposite){
 const g=o.gap,w=o.width,d=o.depth;let boxes=[],yard,road;
 if(kind==='perimeter'){
  // Open corners. Third side alternates left/right, fourth closes opposite side.
  const side=w+g+d+g+w;
  yard=rect(w+g,w+g,d,d);
  boxes=[rect(w+g,0,d,w),rect(w+g,side-w,d,w),rect(opposite?side-w:0,w+g,w,d)];
  if(o.count===4)boxes.push(rect(opposite?0:side-w,w+g,w,d));
  road=rect((side-o.roadLength)/2,-o.roadWidth-g,o.roadLength,o.roadWidth);
 }else{
  const a=kind==='sections'?d:w,b=kind==='sections'?w:d,nTop=Math.ceil(o.count/2),nBottom=o.count-nTop;
  const span=nTop*a+(nTop-1)*g,lower=nBottom*a+(nBottom-1)*g,depth=Math.max(12,g*2);
  yard=rect(0,b+g,span,depth);
  for(let i=0;i<nTop;i++)boxes.push(rect(i*(a+g),0,a,b));
  for(let i=0;i<nBottom;i++)boxes.push(rect((span-lower)/2+i*(a+g),b+2*g+depth,a,b));
  if(opposite)boxes=boxes.slice().reverse();
  road=rect((span-o.roadLength)/2,-o.roadWidth-g,o.roadLength,o.roadWidth);
 }
 if(rotation){boxes=boxes.map(rot);yard=rot(yard);road=rot(road)}
 const all=[...boxes,yard,road],x=Math.min(...all.map(r=>r.x)),y=Math.min(...all.map(r=>r.y));
 return {boxes:boxes.map(r=>shift(r,-x,-y)),yard:shift(yard,-x,-y),road:shift(road,-x,-y),w:Math.max(...all.map(r=>r.x+r.w))-x,h:Math.max(...all.map(r=>r.y+r.h))-y,vertical:!!rotation};
}
function build(project,input={},opts={}){
 const demo=opts.demo===true,conditional=!demo&&opts.conditional===true;
 const a={...(demo?demoInput:defaultInput),...copy(input)},kind=a.quarterType;
 need(Object.hasOwn(types,kind),'Выберите тип квартала.');
 const count=int(a.count,kind==='perimeter'?3:2,kind==='perimeter'?4:8,'число корпусов квартала');
 const low=int(a.floorsLow,1,200,'нижнюю этажность'),high=int(a.floorsHigh,low,200,'верхнюю этажность');
 need(!conditional||low===high,'Исторический ГПЗУ: смешанная этажность не подтверждена одним выбранным сценарием ТЭП. Допускается только условная квартальная схема одной этажности по точной строке принятого ГПЗУ.');
 // The unaltered Concept796 path validates source, locks, parcel and current geometry.
 // It also proves high-floor row exists; low-floor row is independently required below.
 const base=E().build(project,{...a,count,floors:high,template:'section'},{demo,conditional});
 const c=base.context,o=L().parse({...base.input,count,floors:high,template:'section'},c),g=c.geometry,free=base.free;
 const lo=L().parse({...base.input,count,floors:low,template:'section'},c);
 const kz=Math.min(o.kz,lo.kz),kpd=Math.min(o.kpd,lo.kpd);
 const floors=Array.from({length:count},(_,i)=>i%2===0?low:high);
 const footprint=o.width*o.depth*count,gross=o.width*o.depth*sum(floors);
 const params={...o,kz,kpd,floorsLow:low,floorsHigh:high,quarterType:kind};
 const result={variants:[],reason:'',o:params,lock:c.lock};
 const finish=()=>{const p=freeze({kind:'ng-tep-quarter800',basePlan:base,context:c,free,result,input:{...base.input,count,floorsLow:low,floorsHigh:high,quarterType:kind},demo,conditional,stamp:base.stamp,createdAt:new Date().toISOString(),manualEdits:[],searchNote:'Ограниченный поиск эскизных групп; не глобальная оптимизация.'});created.add(p);return p};
 if(footprint>g.land*kz/100+eps||gross>g.land*kpd+eps||footprint>g.free+eps||!free.length){result.reason='Группа не помещается по принятому консервативному ограничению Кз/КПЗ или доступному контуру; измените число, размеры или этажность.';return finish()}
 const b=bound(free),scanBox={x:b.minX,y:b.minY,r:b.maxX,t:b.maxY};let operations=0;
 const fits=(p,used)=>{need(++operations<=120000,'Слишком сложная квартальная компоновка. Увеличьте шаг поиска.');return p.w>eps&&p.h>eps&&!used.some(x=>L().overlap(p,x)>eps)&&B().area(C().difference(poly(p),free))<=Math.max(eps,area(p)*1e-10)};
 const candidates=[],seen=new Set;
 for(const [rotation,opp,mode] of [[0,false,'center'],[1,false,'center'],[0,true,'forward'],[1,true,'reverse']]){
  const pattern=shape(o,kind,rotation,opp);let tries=0;
  for(const anchor of L().scan(scanBox,pattern.w,pattern.h,o.step,mode)){
   if(tries>=3)break;
   const boxes=pattern.boxes.map(r=>shift(r,anchor.x,anchor.y)),yard=shift(pattern.yard,anchor.x,anchor.y),road=shift(pattern.road,anchor.x,anchor.y),used=[];
   // Yard is a reserved known free polygon (no building/road/parking there); its outline is not added to used area.
   if(!fits(yard,[])||!fits(road,[yard]))continue;used.push(road);
   if(!boxes.every(r=>{const ok=fits(r,[...used,yard])&&used.slice(1).every(q=>B().dist(r,q)>=o.gap-eps);if(ok)used.push(r);return ok}))continue;
   tries++;
   const buildings=boxes.map((r,i)=>({box:r,parts:[r],floors:floors[i],flipped:!!rotation})),paths=[],parking=[],amenities={green:[],kids:[],sport:[],other:[]};let approachCount=0;
   // Only verified geometry of straight approaches is retained. No claim that every building is served.
   for(const [i,r] of boxes.entries()){const paths0=L().connectedPath(r,road,pattern.vertical,o.pathWidth)||[];const p=paths0.find(q=>q.w<=eps||q.h<=eps||fits(q,[...used,yard]));if(p){approachCount++;if(area(p)>eps){used.push(p);paths.push({...p,id:i+1})}}}
   function reserveBay(kind,width,depth){
    if(o.roadWidth+eps<o.aisle||o.roadLength<=2*o.endClear)return false;
    for(const side of [0,1])for(let pos=o.endClear;pos+width<=o.roadLength-o.endClear+eps;pos+=.5){
     const q=pattern.vertical?rect(side?road.x+road.w:road.x-depth,road.y+pos,depth,width):rect(road.x+pos,side?road.y+road.h:road.y-depth,width,depth);
     if(fits(q,[...used,yard])){used.push(q);parking.push({...q,kind});return true}
    }return false;
   }
   for(let i=0;i<(o.mgn??0);i++)if(!reserveBay('mgn',o.mgnWidth,o.mgnDepth))break;
   for(let i=0;i<(o.parking??0)-(o.mgn??0);i++)if(!reserveBay('regular',o.bayWidth,o.bayDepth))break;
   const yardBox={x:yard.x,y:yard.y,r:yard.x+yard.w,t:yard.y+yard.h};
   const place=(value,where,forbid)=>{for(const ratio of [1,2,.5,3,1/3]){const w=Math.sqrt(value*ratio),h=value/w;const q=L().scan(where,w,h,Math.max(o.step,2),'center').find(r=>fits(r,[...used,...forbid]));if(q)return q}return null};
   for(const key of ['kids','sport','green','other']){
    const value=o[key];if(value==null||value===0)continue;
    let q=place(value,yardBox,[])||place(value,scanBox,[yard]);
    if(q){used.push(q);amenities[key].push(q)}
    else if(key==='green'){for(let i=0;i<4;i++){q=place(value/4,yardBox,[])||place(value/4,scanBox,[yard]);if(!q)break;used.push(q);amenities[key].push(q)}}
   }
   const mgnPlaced=parking.filter(p=>p.kind==='mgn').length,allocated=Object.fromEntries(Object.entries(amenities).map(([k,a])=>[k,sum(a.map(area))])),usedArea=sum(used.map(area));
   const deficits={parking:o.parking===null?null:Math.max(0,o.parking-parking.length),mgn:o.mgn===null?null:Math.max(0,o.mgn-mgnPlaced),...Object.fromEntries(Object.entries(allocated).map(([k,n])=>[k,o[k]===null?null:Math.max(0,o[k]-n)]))};
   need(usedArea<=g.free+eps,'Нарушен баланс свободного контура.');
   const v={buildings,road,yard,paths,parking,amenities,allocated,deficits,count,requested:count,footprint,gross,kz:footprint/g.land*100,kpd:gross/g.land,usedArea,freeArea:g.free,unused:Math.max(0,g.free-usedArea),mgnPlaced,approachCount,vertical:pattern.vertical,complete:approachCount===count&&Object.values(deficits).every(x=>x!=null&&x<=eps),core:null};
   v.sold=o.eff==null?null:gross*o.eff/100;v.apartments=v.sold==null||o.avg==null?null:Math.floor(v.sold/o.avg);v.people=v.apartments==null||o.people==null?null:Math.ceil(v.apartments*o.people);v.commercial=o.commercial==null?null:gross*o.commercial/100;
   if(c.project&&v.sold!=null&&v.apartments!=null&&v.people!=null&&v.commercial!=null)try{
    const mv=M().normalize({land:g.land,footprint,gfa:gross,area:v.sold,sales:v.sold,apartments:v.apartments,population:v.people,commercial:v.commercial});
    const calc=M().calc(mv,{...M().options(c.project),popMode:'project',reduction:'none'});
    v.core={total:calc.total??null,long:calc.l??null,short:calc.g??null,kind:calc.kind||'all',doo:calc.doo??null,school:calc.school??null,sourceError:calc.parcelNormError72??null,kids:calc.kids??null,sport:calc.sport??null,green40:calc.green40??null,vegetation:calc.vegetation??null,conditional:!!calc.conditional};
   }catch{}
   // Differences to the shared calculation are screening-only. Surface bays do
   // not prove total parking provision; other sources and methodologies need review.
   const metricGap=(key,actual)=>num(v.core?.[key])?Math.max(0,v.core[key]-actual):null;
   v.normGaps={parking:metricGap('total',v.parking.length),green:metricGap('green40',v.allocated.green),vegetation:metricGap('vegetation',v.allocated.green),kids:metricGap('kids',v.allocated.kids),sport:metricGap('sport',v.allocated.sport)};
   const signature=JSON.stringify([boxes,road,yard]);if(!seen.has(signature)){seen.add(signature);candidates.push(v)}
  }
 }
 candidates.sort((a,b)=>Number(b.complete)-Number(a.complete)||b.parking.length-a.parking.length||sum(Object.values(b.allocated))-sum(Object.values(a.allocated))||b.paths.length-a.paths.length);
 result.variants=candidates.slice(0,3);result.reason=result.variants.length?'':'Ограниченный поиск не нашёл целостную группу с двором и проездом. Это не доказательство невозможности; измените размеры/число/шаг.';
 return finish();
}
const assert=p=>need(p&&created.has(p),'Квартальный эскиз не сформирован в текущей сессии.');
function valid(p,project){try{assert(p);return E().valid(p.basePlan,project)}catch{return false}}
function scene(p,index=0){
 assert(p);const v=p.result.variants[index],o=p.result.o,c=p.context;need(Number.isInteger(index)&&v,'Эскиз не найден. '+p.result.reason);
 const objects=[],add=(kind,id,parts,extra={})=>objects.push({kind,id,label:kinds[kind],parts:copy(parts),...extra}),metrics=[];
 // yard is an outline-only informational object. Portions of amenities may lie inside it.
 add('yard','yard',[v.yard],{outlineOnly:true,overlapAllowed:true});add('road','road',[v.road]);
 v.buildings.forEach((b,i)=>add('building','building-'+i,b.parts,{index:i,label:'Корпус '+(i+1),floors:b.floors,height:p.input.floorHeight==null?null:b.floors*p.input.floorHeight,box:copy(b.box),flipped:b.flipped,footprint:sum(b.parts.map(area)),gross:sum(b.parts.map(area))*b.floors,heightBasis:'Эскизная высота, не архитектурное решение'}));
 v.paths.forEach((r,i)=>add('path','path-'+i,[r],{buildingIndex:r.id-1}));
 v.parking.forEach((r,i)=>add(r.kind==='mgn'?'mgn':'parking','parking-'+i,[r]));
 for(const [k,rs] of Object.entries(v.amenities))rs.forEach((r,i)=>add(k,k+'-'+i,[r]));
 const f=(id,label,value,unit,detail='',status)=>metrics.push({id,label,value:num(value)?value:null,unit,detail,status:status||(num(value)?'preliminary':'unknown')});
 f('land','Площадь участка',c.geometry.land,'м²');f('free','Известная доступная область',v.freeArea,'м²');f('buildings','Корпусов размещено',v.count,'шт.');
 f('footprint','Пятно зданий',v.footprint,'м²','Σ непересекающихся пятен');f('gfa','Надземная площадь',v.gross,'м²','Σ пятно каждого корпуса × его этажность');f('kz','Кз',v.kz,'%');f('kzLimit','Консервативное ограничение Кз',o.kz,'%','Минимум применимых строк; не норматив смешанной этажности');f('kpd','КПЗ',v.kpd,'');f('kpdLimit','Консервативное ограничение КПЗ',o.kpd,'','Минимум применимых строк; не норматив смешанной этажности');
 f('housing','Площадь квартир (оценка)',v.sold,'м²');f('apartments','Квартиры (оценка)',v.apartments,'шт.');f('people','Жители (оценка)',v.people,'чел.');f('commercial','Оценка коммерции',v.commercial,'м²');f('sales','Реализуемая площадь',null,'м²');f('budget:housing','Бюджет',null,'₽','Не переносится автоматически');
 f('yard','Геометрическая площадь двора',area(v.yard),'м²','Контур, не дополнительная площадь. Площадки и зелень могут находиться внутри.');f('road','Проезд',area(v.road),'м²','Не нормативный пожарный проезд');f('approach','Прямые геометрические подходы',v.approachCount,'корп.','Из '+v.count+'; остальные подходы не проверены',v.approachCount<v.count?'deficit':'preliminary');
 f('parking','Наземных мест размещено',v.parking.length,'м/м');f('mgn','Из них МГН',v.mgnPlaced,'м/м');
 for(const k of ['green','kids','sport','other'])f(k,kinds[k],v.allocated[k],'м²');
 for(const k of ['parking','mgn','green','kids','sport','other']){f('target:'+k,'По заданию · '+kinds[k],o[k],['parking','mgn'].includes(k)?'м/м':'м²');f('deficit:'+k,'Недостаток · '+kinds[k],v.deficits[k],['parking','mgn'].includes(k)?'м/м':'м²','Сравнение с пользовательской целью',v.deficits[k]==null?'unknown':v.deficits[k]>eps?'deficit':'preliminary')}
 f('used','Занятая свободная площадь',v.usedArea,'м²','Двор не добавляется второй раз');f('unused','Остаток свободной площади',v.unused,'м²');
 const q=v.core||{};for(const [id,label,key,unit] of [['parking','Потребность парковок','total','м/м'],['doo','Потребность ДОО','doo','мест'],['school','Потребность школы','school','мест'],['green','Расчётное озеленение','green40','м²'],['vegetation','Расчётная территория озеленения','vegetation','м²'],['kids','Расчётная детская площадка','kids','м²'],['sport','Расчётная спортивная площадка','sport','м²']])f('norm:'+id,label,q[key],unit,'Из общего Model по пересчитанной численности; применимость уточнить');
 for(const [id,label,unit,detail] of [['parking','Не покрыто наземной расстановкой','м/м','Общая потребность минус наземные места; подземные и вынесенные места не проверены, это не окончательный дефицит.'],['green','Разница по озеленению','м²','Расчётное озеленение минус размещённая зелень; применимость методики проверить.'],['vegetation','Разница по территории озеленения','м²','Альтернативный показатель Model, не складывать с озеленением.'],['kids','Недостаток детских площадок (ориентир)','м²','Расчёт Model минус размещённая площадь; форма и доступность не проверены.'],['sport','Недостаток спортивных площадок (ориентир)','м²','Расчёт Model минус размещённая площадь; форма и доступность не проверены.']]){
 const value=v.normGaps[id];f('normGap:'+id,label,value,unit,detail,value==null?'unknown':value>eps?'deficit':'preliminary');
 }
 f('actual:doo','Размещено мест ДОО',null,'мест');f('actual:school','Размещено мест школы',null,'мест');
 const warnings=[p.demo?'Учебная синтетическая схема, не проект.':p.conditional?'Исторический ГПЗУ: условная компоновка, не подтверждение актуального регламента.':'Проверенная исходная геометрия; эскиз не означает нормативное соответствие.',o.floorsLow!==o.floorsHigh?'Разная этажность. Применён минимум ограничений выбранных точных строк как консервативный фильтр; юридическая методика смешанной этажности не подтверждена.':'Единая этажность. Пределы не подтверждают нормативное соответствие.', 'Внутренний проезд не проверен как пожарный или внешний въезд. Прямые геометрические подходы: '+v.approachCount+' из '+v.count+' корпусов, доступность всех входов не подтверждена. Инсоляция, разрывы, МГН, рельеф, ЗОУИТ площадок и инженерные сети не рассчитаны.', 'Двор — контур, не дополнительная площадь. Неизвестные нормы/потребности не заменяются нулём.',...(q.sourceError?[q.sourceError]:[])];
 const zones=c.map.zones.map((z,i)=>({id:'zone-'+i,label:z.name,kind:z.kind,mode:z.mode,polys:copy(z.polys),modeLabel:G().modes[z.mode]}));
 return {quarter:true,quarterType:o.quarterType,bounds:bound(c.map.polys),boundary:copy(c.map.polys),free:copy(p.free),zones,objects,metrics,warnings,source:c.map.source,demo:p.demo,conditional:p.conditional,normativeStatus:'preliminary',targets:Object.fromEntries(['parking','mgn','green','kids','sport','other'].map(k=>[k,o[k]])),placed:{parking:v.parking.length,mgn:v.mgnPlaced,...copy(v.allocated)},deficits:copy(v.deficits),normGaps:copy(v.normGaps),complete:v.complete,core:copy(v.core),floors:o.floorsHigh,height:p.input.floorHeight==null?null:o.floorsHigh*p.input.floorHeight,floorRange:[o.floorsLow,o.floorsHigh],index,variantCount:p.result.variants.length};
}
function shareScene(s){const out=E().shareScene(s);out.quarter=true;out.quarterType=s.quarterType;out.floorRange=copy(s.floorRange);out.objects.forEach((o,i)=>{if(o.kind==='yard'){o.label='Внутренний двор';o.outlineOnly=true}if(o.kind==='building')o.index=s.objects[i].index});out.warnings=['Предварительная схема, не нормативное соответствие.'];return out}
function exportShare(p){assert(p);return {kind:'ng-tep-quarter-discussion',status:'Предварительный эскиз квартала, не утверждённые ТЭП. Относительные координаты.',demo:p.demo,conditional:p.conditional,scenes:p.result.variants.map((_,i)=>shareScene(scene(p,i)))}}
function exportDraft(p){assert(p);return {kind:'ng-tep-quarter-draft',status:'Предварительный квартальный эскиз; не утверждённые ТЭП.',demo:p.demo,conditional:p.conditional,scenes:p.result.variants.map((_,i)=>scene(p,i))}}
function takeGoals(project,input){const z=E().takeGoals(project,input);if(z.available){z.input.floorsLow=z.input.floors;z.input.floorsHigh=z.input.floors}return z}
return Object.freeze({types,defaultInput,demoInput,build,scene,valid,takeGoals,exportDraft,exportShare,shareScene});
});
