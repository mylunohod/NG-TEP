/* Preliminary quarter test-fit. Independent immutable scenario; no planning/project mutation. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Quarter800=api})(globalThis,function(root){
'use strict';
const node=typeof module==='object',dep=(file,global)=>node?require('./'+file):root[global];
const E=()=>dep('concept796-engine','Concept796'),L=()=>dep('layout77','Layout77'),B=()=>dep('layout75','Layout75'),G=()=>dep('map-engine','Map30'),C=()=>dep('vendor/clip','polygonClipping'),M=()=>dep('model','Model');
const num=Number.isFinite,eps=1e-6,need=(x,m)=>{if(!x)throw Error(m)},copy=x=>JSON.parse(JSON.stringify(x)),sum=a=>a.reduce((s,v)=>s+v,0),area=r=>r.w*r.h;
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.freeze(x);for(const v of Object.values(x))freeze(v)}return x},created=new WeakSet(),histories=new WeakMap(),historyLimit=30;
const adaptivePlans=new WeakMap(),adaptiveMax=10;
const types=Object.freeze({perimeter:'Открытый / периметральный квартал',towers:'Башни вокруг двора',sections:'Секции вдоль двора'});
const defaultInput=Object.freeze({...E().defaultInput,quarterType:'perimeter',count:4,floorsLow:4,floorsHigh:6,searchModes:'fixed'});
const demoInput=Object.freeze({...E().demoInput,quarterType:'perimeter',count:3,floorsLow:4,floorsHigh:6,searchModes:'fixed',width:10,depth:20,gap:5,step:5,parking:10,green:180,kids:80,sport:50});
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
// Strictly determine the applicable preliminary envelope for the floors actually
// used, not for unplaced floors in the original input range. Layout77.parse
// also checks the explicit uniform limits, fixed footprint, parking and proof.
function limitsFor(c,input,floors){
 const unique=[...new Set(floors)].sort((a,b)=>a-b);
 need(unique.length&&unique.every(x=>Number.isSafeInteger(x)&&x>=1&&x<=200),'Проверьте этажность корпуса.');
 const rows=unique.map(floors=>{const parsed=L().parse({...input,template:'section',floors},c);
  return {floor:floors,kz:parsed.kz,kpd:parsed.kpd,exact:!!parsed.row};});
 return {kz:Math.min(...rows.map(x=>x.kz)),kpd:Math.min(...rows.map(x=>x.kpd)),floorsLow:unique[0],floorsHigh:unique.at(-1),rows};
}
const roadParts=v=>v.roads||[v.road];
const roadAxes=v=>v.roads?v.roads.map((r,i)=>({r,vertical:i===0?v.vertical:!v.vertical})):[{r:v.road,vertical:v.vertical}];
const actualParts=v=>[...roadParts(v),...v.buildings.flatMap(b=>b.parts),...v.paths,...v.parking,...Object.values(v.amenities).flat()];
// The solver remains conservative: ban/foot contours are already excluded
 // by its accepted free geometry. For zones still marked check, use a soft
 // preference to avoid intersection, never a hidden additional legal ban.
function screenPlacement(v,o,c){
 const known=['parking','mgn','green','kids','sport','other'].filter(k=>num(o[k])&&o[k]>0),coverage=known.length?sum(known.map(k=>Math.max(0,1-(v.deficits[k]??o[k])/o[k])))/known.length:null;
 let uncertainOccupied=null,uncertainBuilding=null;try{if(!c.conditional){const checks=(c.map?.zones||[]).filter(z=>z.mode==='check'&&z.polys?.length),u=checks.length?C().union(...checks.map(z=>z.polys)):[],all=actualParts(v),bs=v.buildings.flatMap(b=>b.parts);uncertainOccupied=u.length&&all.length?B().area(C().intersection(u,C().union(...all.map(poly)))):0;uncertainBuilding=u.length&&bs.length?B().area(C().intersection(u,C().union(...bs.map(poly)))):0;}}catch{}
 return {coverage,knownGoals:known.length,uncertainOccupied,uncertainBuilding,approachCount:v.approachCount};
}
function comparePlacement(a,b){
 const A=a.priority||{},B=b.priority||{},low=(x,y)=>num(x)&&num(y)?x-y:0,high=(x,y)=>num(x)&&num(y)?y-x:0;
 return Number(b.complete)-Number(a.complete)||b.approachCount-a.approachCount||low(A.uncertainBuilding,B.uncertainBuilding)||low(A.uncertainOccupied,B.uncertainOccupied)||high(A.coverage,B.coverage)||b.parking.length-a.parking.length||sum(Object.values(b.allocated))-sum(Object.values(a.allocated));
}

// Compare only quantities that are actually calculated. Coverage uses
// dimensionless fractions rather than adding m² to parking counts.
function demandCoverage(v,keys=['parking','green','kids','sport']){
 if(v.core?.conditional||v.core?.sourceError)return null;
 const d={parking:'total',green:'green40',kids:'kids',sport:'sport'};
 const rows=keys.map(k=>[v.core?.[d[k]],v.normGaps?.[k]]).filter(([need,gap])=>num(need)&&need>0&&num(gap));
 return rows.length?sum(rows.map(([need,gap])=>Math.max(0,1-gap/need)))/rows.length:null;
}
function floorPatterns(count,low,high,c,input,adaptive=false,targetMean=null){
 const candidates=[],seen=new Set;
 const add=a=>{
  const key=a.join(',');if(seen.has(key))return;seen.add(key);
  try{const limits=limitsFor(c,input,a);candidates.push({floors:a,limits});}catch(_){/* unavailable exact row: never interpolate */}
 };
 // Preserve the original pairing as the first candidate; include real end
 // points and a midpoint only if Layout77 accepts its exact applicable row.
 add(Array.from({length:count},(_,i)=>i%2===0?low:high));
 add(Array.from({length:count},(_,i)=>i%2===0?high:low));
 add(Array(count).fill(low));add(Array(count).fill(high));
 // Keep the original three-building search intact. Larger quarters gain
 // distinct high/low mixes beyond alternating or uniform heights; limit
 // the candidate count and send every mix through the applicable exact rows.
 if(count>=4&&high>low){
  for(const n of [...new Set([1,Math.floor(count/2),count-1])]){
   add(Array.from({length:count},(_,i)=>i<n?high:low));
   add(Array.from({length:count},(_,i)=>i<count-n?low:high));
  }
 }
 const mid=Math.round((low+high)/2);
 if(mid>low&&mid<high){add(Array(count).fill(mid));add(Array.from({length:count},(_,i)=>i%2===0?mid:high));}
 if(adaptive){
  const allowed=c.table?.length?c.table.map(r=>r.floor).filter(f=>f>=low&&f<=high):Array.from({length:high-low+1},(_,i)=>low+i);
  // Extra exact integer rows nearest to the target mean and the quartiles.
  // The range remains bounded; no interpolation of Kз/КПЗ tables.
  const goals=[targetMean,low+(high-low)*.25,low+(high-low)*.75,mid].filter(num);
  for(const g of goals){const nearest=allowed.slice().sort((a,b)=>Math.abs(a-g)-Math.abs(b-g)||a-b)[0];if(nearest>low&&nearest<high)add(Array(count).fill(nearest));}
 }
 return candidates;
}
function chooseOptimized(candidates){
 const high=(x,y)=>num(x)&&num(y)?y-x:num(x)?-1:num(y)?1:0;
 const low=(x,y)=>num(x)&&num(y)?x-y:0;
 const common=(a,b)=>Number(b.complete)-Number(a.complete)||b.approachCount-a.approachCount||low(a.priority.uncertainBuilding,b.priority.uncertainBuilding)||low(a.priority.uncertainOccupied,b.priority.uncertainOccupied);
 const coverage=v=>v.priority.coverage;
 const actual=v=>num(v.sold)?v.sold:v.gross;
 // Separate objectives; no fabricated norm when Model is unavailable. The
 // geometry and assigned targets remain the same for every alternative.
 const balance=(a,b)=>common(a,b)||high(coverage(a),coverage(b))||high(demandCoverage(a),demandCoverage(b))||high(actual(a),actual(b));
 const housing=(a,b)=>common(a,b)||high(actual(a),actual(b))||high(coverage(a),coverage(b))||high(demandCoverage(a),demandCoverage(b));
 const amenity=(a,b)=>common(a,b)||high(demandCoverage(a,['parking','green']),demandCoverage(b,['parking','green']))||high(coverage(a),coverage(b))||b.parking.length-a.parking.length||b.allocated.green-a.allocated.green||high(actual(a),actual(b));
 const rankers=[['Баланс целей',balance],['Площадь квартир / надземная',housing],['Парковки и озеленение',amenity]];
 const selected=[],seen=new Set;
 const signature=v=>JSON.stringify([v.quarterType,v.roads||v.road,v.buildings.map(b=>[b.box,b.floors]),v.parking,v.amenities]);
 for(const [label,rank] of rankers){
  const best=candidates.slice().sort(rank)[0];if(!best)continue;
  const key=signature(best);if(seen.has(key)){selected.find(v=>signature(v)===key).variantFocus+=' · '+label;continue;}
  seen.add(key);selected.push({...best,variantFocus:label});
 }
 // Don't hide a distinct alternative simply because objectives converge.
 const floorKey=v=>v.buildings.map(b=>b.floors).sort((a,b)=>a-b).join('/');
 const ranked=candidates.slice().sort(balance);
 while(selected.length<3){
  const pool=ranked.filter(v=>!seen.has(signature(v)));if(!pool.length)break;
  // Prefer a truly different height distribution or section configuration
  // over three rotations of the same homogeneous option when objectives tie.
  const v=pool.find(v=>selected.every(w=>w.quarterType!==v.quarterType)&&selected.every(w=>floorKey(w)!==floorKey(v)))
   ||pool.find(v=>selected.every(w=>floorKey(w)!==floorKey(v)))
   ||pool.find(v=>selected.every(w=>w.quarterType!==v.quarterType))||pool[0];
  seen.add(signature(v));selected.push({...v,variantFocus:'Другой проверенный вариант'});
 }
 return selected;
}
// A single arithmetic path for generated and edited variants. Never derive
// confirmed sales, cost or design compliance from a geometric preview.
function measure(v,o,c,geometryPriority=null){
 const g=c.geometry,count=v.buildings.length,footprint=sum(v.buildings.flatMap(b=>b.parts).map(area)),gross=sum(v.buildings.map(b=>sum(b.parts.map(area))*b.floors));
 const mgnPlaced=v.parking.filter(p=>p.kind==='mgn').length,allocated=Object.fromEntries(Object.entries(v.amenities).map(([k,a])=>[k,sum(a.map(area))])),usedArea=sum(actualParts(v).map(area));
 const deficits={parking:o.parking===null?null:Math.max(0,o.parking-v.parking.length),mgn:o.mgn===null?null:Math.max(0,o.mgn-mgnPlaced),...Object.fromEntries(Object.entries(allocated).map(([k,n])=>[k,o[k]===null?null:Math.max(0,o[k]-n)]))};
 need(usedArea<=g.free+eps,'Нарушен баланс свободного контура.');
 need(footprint<=g.land*v.limits.kz/100+eps,'Пятно превышает применимый консервативный предел Кз.');
 need(gross<=g.land*v.limits.kpd+eps,'Надземная площадь превышает применимый консервативный предел КПЗ.');
 need(c.lock?.footprint==null||Math.abs(footprint-c.lock.footprint)<=.005,'Заданные корпуса не совпадают с фиксированным пятном.');
 const lockParkingDeficit=c.lock?.surface!=null&&v.parking.length<c.lock.surface;
 Object.assign(v,{allocated,deficits,count,requested:o.count,footprint,gross,kz:footprint/g.land*100,kpd:gross/g.land,usedArea,freeArea:g.free,unused:Math.max(0,g.free-usedArea),mgnPlaced,lockParkingDeficit,complete:count===o.count&&!lockParkingDeficit&&v.approachCount===count&&Object.values(deficits).every(x=>x!=null&&x<=eps),core:null});
 v.sold=o.eff==null?null:gross*o.eff/100;v.apartments=v.sold==null||o.avg==null?null:Math.floor(v.sold/o.avg);v.people=v.apartments==null||o.people==null?null:Math.ceil(v.apartments*o.people);v.commercial=o.commercial==null?null:gross*o.commercial/100;
 if(c.project&&v.sold!=null&&v.apartments!=null&&v.people!=null&&v.commercial!=null)try{
  const mv=M().normalize({land:g.land,footprint,gfa:gross,area:v.sold,sales:v.sold,apartments:v.apartments,population:v.people,commercial:v.commercial});
  const calc=M().calc(mv,{...M().options(c.project),popMode:'project',reduction:'none'});
  v.core={total:calc.total??null,long:calc.l??null,short:calc.g??null,kind:calc.kind||'all',doo:calc.doo??null,school:calc.school??null,sourceError:calc.parcelNormError72??null,kids:calc.kids??null,sport:calc.sport??null,green40:calc.green40??null,vegetation:calc.vegetation??null,conditional:!!calc.conditional};
 }catch{}
 // Differences remain screening-only: total demand and surface placement are
 // distinct; underground and external provision is not demonstrated here.
 const metricGap=(key,actual)=>num(v.core?.[key])?Math.max(0,v.core[key]-actual):null;
 v.normGaps={parking:metricGap('total',v.parking.length),green:metricGap('green40',v.allocated.green),vegetation:metricGap('vegetation',v.allocated.green),kids:metricGap('kids',v.allocated.kids),sport:metricGap('sport',v.allocated.sport)};
 v.priority=geometryPriority?copy(geometryPriority):screenPlacement(v,o,c);
 return v;
}
// Adaptive selection is opt-in. Dimensions change only inside explicitly
// entered bounds. Each program is a genuine existing checked Quarter800 plan.
const metres=(x,label)=>{need(typeof x==='number'||typeof x==='string'&&/^\d+(?:[.,]\d+)?$/.test(x.trim()),'Проверьте '+label+'.');const z=Number(String(x).replace(',','.'));need(num(z)&&z>=3&&z<=200,'Проверьте '+label+' (3–200 м).');return z;};
const absent=x=>x==null||String(x).trim()==='';
function adaptivePrograms(project,input={},opts={}){
 const demo=opts.demo===true,a={...(demo?demoInput:defaultInput),...copy(input)};
 need(!opts.conditional||demo,'Исторический ГПЗУ: адаптивный подбор невозможен. Используйте фиксированный условный сценарий.');
 need(Object.hasOwn(types,a.quarterType),'Выберите тип квартала.');
 need(a.confirmed===true&&typeof a.proof==='string'&&a.proof.trim().length>=5&&a.proof.length<=700,'Подтвердите размеры, допустимые диапазоны и интервалы эскиза.');
 need(a.networkMode!=='expanded'||[a.secondaryWidth,a.secondaryDepth].every(absent),'Для адаптивного подбора используйте однотипные секции каждого варианта; вторые размеры чередования задаются в обычном режиме.');
 const countMax=int(a.count,2,8,'верхнее число корпусов'),countMin=absent(a.adaptCountMin)?countMax:int(a.adaptCountMin,2,countMax,'нижнее число корпусов');
 const low=int(a.floorsLow,1,200,'нижнюю этажность'),high=int(a.floorsHigh,low,200,'верхнюю этажность');
 const first={width:metres(a.width,'ширину корпуса'),depth:metres(a.depth,'длину корпуса')};
 const hasRange=![a.adaptWidth,a.adaptDepth].every(absent);need(!hasRange||![a.adaptWidth,a.adaptDepth].some(absent),'Для диапазона габаритов укажите обе вторые величины.');
 const other=hasRange?{width:metres(a.adaptWidth,'второй предел ширины'),depth:metres(a.adaptDepth,'второй предел длины')}:first;
 const ranges={width:[Math.min(first.width,other.width),Math.max(first.width,other.width)],depth:[Math.min(first.depth,other.depth),Math.max(first.depth,other.depth)]};
 let target=null,lock=null;if(!demo){const d=dep('planning-engine','PlanningEngine').study(project||{}),t=d.selected;
  if(!d.contextError&&!d.areaError&&t&&!t.error&&t.q>0){target={footprint:num(t.footprint)&&t.footprint>0?t.footprint:null,gfa:num(t.gfa)&&t.gfa>0?t.gfa:null,housing:num(t.area)&&t.area>0?t.area:null};}
  const locked=dep('locks71','Locks71').status(project||{},d.land);need(!locked.error,locked.error||'Проверьте фиксации.');lock=locked.lock;
 }
 const confirmed=demo?{}:E().confirmedTargets(project).values;
 if(!demo&&Object.entries(confirmed).some(([k,v])=>k!=='sales'&&num(v))){target={...Object.fromEntries(Object.entries(confirmed).filter(([k,v])=>k!=='sales'&&num(v))),confirmed:true};}
 const targetFootprint=lock?.footprint??target?.footprint??null;
 const midpoint={width:(first.width+other.width)/2,depth:(first.depth+other.depth)/2};
 const counts=[...new Set([countMax,countMin,Math.round((countMin+countMax)/2),...Array.from({length:countMax-countMin+1},(_,i)=>countMax-i)])];
 const programs=[],seen=new Set();let dimensionRejected=0;
 function add(count,w,d,basis){
  const round=x=>Math.round(x*1e7)/1e7;w=round(w);d=round(d);
  const inRange=(x,r)=>num(x)&&x>=r[0]-1e-7&&x<=r[1]+1e-7;
  if(!inRange(w,ranges.width)||!inRange(d,ranges.depth))return;
  if(lock?.footprint!=null&&Math.abs(count*w*d-lock.footprint)>.005){dimensionRejected++;return;}
  const k=[count,w,d].join('|');if(seen.has(k))return;seen.add(k);
  const quarterType=a.quarterType==='perimeter'&&(count<3||count>4)?'sections':a.quarterType;
  programs.push({count,width:w,depth:d,basis,input:{...a,count,width:w,depth:d,quarterType,searchModes:'compare',adaptiveHeights:true,floorsLow:low,floorsHigh:high}});
 }
 // Breadth first over all allowed counts: preserve original template and
 // explicitly try the second size; sample intermediate dimensions without
 // assuming typology, apartment efficiency, norms or price.
 for(const c of counts)add(c,first.width,first.depth,'Исходные габариты');
 if(num(targetFootprint)&&targetFootprint>0&&hasRange){for(const c of counts){for(const w of [...new Set([first.width,other.width,midpoint.width])])add(c,w,targetFootprint/(c*w),'Длина к заданному пятну');for(const d of [...new Set([first.depth,other.depth,midpoint.depth])])add(c,targetFootprint/(c*d),d,'Ширина к заданному пятну');}}
 for(const c of counts)add(c,other.width,other.depth,'Вторые границы');
 for(const c of counts)add(c,midpoint.width,midpoint.depth,'Средний типоразмер');
 // Prefer coverage across counts, then sizes. Allow baseline and alternate
 // sizing both to compete even if a large range offered many target fits.
 const choose=[],remaining=programs.slice(),put=x=>{if(x&&remaining.includes(x)){choose.push(x);remaining.splice(remaining.indexOf(x),1);}};
 for(const c of counts)put(remaining.find(x=>x.count===c));
 put(remaining.find(x=>x.basis==='Вторые границы'&&x.count===countMax)||remaining.find(x=>x.basis==='Вторые границы'));
 put(remaining.find(x=>/к заданному пятну/.test(x.basis)));
 put(remaining.find(x=>x.basis==='Средний типоразмер'));
 while(choose.length<adaptiveMax&&remaining.length)put(remaining[0]);
 return {programs:choose.slice(0,adaptiveMax),generated:programs.length,dimensionRejected,ranges,counts:[countMin,countMax],floors:[low,high],target,limit:adaptiveMax,lock:lock?{footprint:lock.footprint??null,surface:lock.surface??null}:null};
}
function adaptiveDiagnostics(project,input,opts={}){
 const base={...input,template:'section',floors:input.floorsHigh};let specs;
 try{specs=adaptivePrograms(project,input,opts)}catch(e){const d=E().diagnostics(project,base,opts);return {...d,ready:false,rows:[...d.rows,{id:'adaptive',title:'Диапазоны подбора',ok:false,detail:e.message,action:'parameters'}],historical:{...d.historical,ready:false,reason:'Исторический ГПЗУ: адаптивный подбор не применяется.'}};}
 let next=null,ok=0;for(const p of specs.programs){const hi=E().diagnostics(project,{...p.input,template:'section',floors:p.input.floorsHigh},opts),lo=E().diagnostics(project,{...p.input,template:'section',floors:p.input.floorsLow},opts);if(!next)next=hi;if(hi.ready&&lo.ready){next=hi;ok++;}}
 next??=E().diagnostics(project,base,opts);
 return {...next,rows:[...next.rows,{id:'adaptive',title:'Диапазоны подбора',ok:ok>0,detail:ok?'Допустимых к поиску программ: '+ok+' из '+specs.programs.length+'.':'Нет исходной программы, прошедшей проверку подтверждения и фиксаций; не ослабляйте исходные ограничения.',action:'parameters'}],ready:ok>0,historical:{...next.historical,ready:false,reason:'Исторический ГПЗУ: адаптивный подбор не применяется.'}};
}
function chooseAdaptive(candidates,target,rate=null){
 const hi=(x,y)=>num(x)&&num(y)?y-x:num(x)?-1:num(y)?1:0,lo=(x,y)=>num(x)&&num(y)?x-y:0;
 const cov=x=>x.v.priority.coverage,actual=x=>num(x.v.sold)?x.v.sold:x.v.gross;
 const approach=x=>x.v.count?x.v.approachCount/x.v.count:null;
 const uncertain=(x,k,den)=>num(x.v.priority?.[k])&&x.v[den]>0?x.v.priority[k]/x.v[den]:null;
 const common=(a,b)=>Number(b.v.complete)-Number(a.v.complete)||hi(approach(a),approach(b))||lo(uncertain(a,'uncertainBuilding','footprint'),uncertain(b,'uncertainBuilding','footprint'))||lo(uncertain(a,'uncertainOccupied','usedArea'),uncertain(b,'uncertainOccupied','usedArea'));
 const targetGap=x=>{const parts=[[target?.footprint,x.v.footprint],[target?.gfa,x.v.gross],[target?.housing,x.v.sold],[target?.apartments,x.v.apartments],[target?.green,x.v.allocated.green]].filter(([a])=>num(a));if(!parts.length||parts.some(([,b])=>!num(b)))return null;return sum(parts.map(([a,b])=>Math.abs(a-b)/Math.max(1,a)))/parts.length;};
 const bal=(a,b)=>common(a,b)||hi(cov(a),cov(b))||hi(demandCoverage(a.v),demandCoverage(b.v))||lo(targetGap(a),targetGap(b))||hi(actual(a),actual(b));
 const rankers=[['Баланс целей',bal],['Площадь квартир / надземная',(a,b)=>common(a,b)||hi(actual(a),actual(b))||hi(cov(a),cov(b))],[target?.gfa,target?.footprint,target?.housing,target?.apartments,target?.green].some(num)?[target?.confirmed?'Близость к сверенным ТЭП':'Близость к расчётным ТЭП',(a,b)=>common(a,b)||lo(targetGap(a),targetGap(b))||hi(cov(a),cov(b))]:['Парковки и озеленение',(a,b)=>common(a,b)||hi(demandCoverage(a.v,['parking','green']),demandCoverage(b.v,['parking','green']))||hi(cov(a),cov(b))||b.v.parking.length-a.v.parking.length||b.v.allocated.green-a.v.allocated.green||hi(actual(a),actual(b))]];
 const selected=[],seen=new Set(),dimKey=x=>JSON.stringify([x.program.count,x.program.width,x.program.depth]),key=x=>JSON.stringify([dimKey(x),x.v.quarterType,x.v.buildings.map(b=>b.floors).sort((a,b)=>a-b)]),geom=x=>JSON.stringify([x.v.buildings.map(b=>[b.box,b.floors]),roadParts(x.v),x.v.yard]);
 // Keep diverse dimensional programs whenever the objectives coincide.
 for(const [focus,rank] of rankers){const sorted=candidates.slice().sort(rank);const best=sorted[0];if(!best)continue;const sig=geom(best);if(seen.has(sig)){selected.find(x=>geom(x)===sig).focus+=' · '+focus;continue;}seen.add(sig);selected.push({...best,focus});}
 const ranked=candidates.slice().sort(bal);
 while(selected.length<3){const pool=ranked.filter(x=>!seen.has(geom(x)));if(!pool.length)break;const alternative=pool.find(x=>selected.every(y=>y.program.count!==x.program.count))||pool.find(x=>selected.every(y=>dimKey(y)!==dimKey(x)))||pool.find(x=>selected.every(y=>key(y)!==key(x)))||pool[0];selected.push({...alternative,focus:'Другая проверенная программа'});seen.add(geom(alternative));}
 if(selected.length===3&&new Set(selected.map(x=>x.program.count)).size===1){const extra=ranked.find(x=>selected.every(y=>x.program.count!==y.program.count));if(extra)selected[2]={...extra,focus:'Другая проверенная программа'};}
 if(selected.length===3&&new Set(selected.map(dimKey)).size===1){const extra=ranked.find(x=>selected.every(y=>dimKey(x)!==dimKey(y)));if(extra)selected[2]={...extra,focus:'Другая проверенная программа'};}
 // The unit rate multiplies an estimated apartment area, not realized area.
 // Keep a low-cost-sensitivity alternative only if all known goals are met
 // and there is no overlap with undecided layers. Never call it profit.
 if(num(rate)&&rate>0){
  const pool=candidates.filter(x=>x.v.complete&&x.v.priority?.uncertainBuilding===0&&x.v.priority?.uncertainOccupied===0&&num(x.v.sold)&&x.v.sold>=0&&Number.isFinite(x.v.sold*rate)&&x.v.sold*rate<=Number.MAX_SAFE_INTEGER);
  if(pool.length&&pool.every(x=>dep('concept86','Concept86').audit(scene(x.plan,x.index),x.plan.context?.lock||x.plan.basePlan?.context?.lock||{}).eligible)){
   const best=pool.slice().sort((a,b)=>a.v.sold-b.v.sold||bal(a,b))[0],existing=selected.find(x=>geom(x)===geom(best)),focus='Меньшая чувствительность затрат';
   if(existing)existing.focus+=' · '+focus;
   else if(selected.length<3)selected.push({...best,focus});
   else selected[2]={...best,focus};
  }
 }
 return selected;
}
function adaptiveWrap(base,entries,meta,initialInput){
 const variants=entries.map(e=>{const v=e.plan.result.variants[e.index];return {...v,variantFocus:v.editRevision?'Ручное уточнение':e.focus};});
 const searches=meta.searches||[];const search={adaptive:true,optimization:true,programsTested:meta.tested,programsAccepted:meta.accepted,programsGenerated:meta.generated,programsSkipped:meta.skipped,dimensionRejected:meta.dimensionRejected,lockParkingRejected:meta.lockParkingRejected,candidateCount:meta.candidateCount,...Object.fromEntries(['patterns','anchors','oversizePatterns','yardOutside','roadOutside','buildingConflict','accepted','tested','heightRejected'].map(k=>[k,sum(searches.map(s=>s[k]||0))])),stopped:searches.some(s=>s.stopped)};
 const manualEdits=entries.flatMap((e,i)=>(e.plan.manualEdits||[]).filter(x=>x.variantIndex===e.index).map(x=>({...x,variantIndex:i})));
 const p=freeze({...base,result:{...base.result,variants,search,reason:variants.length?'':'Не найдено целостных вариантов в ограниченном наборе допустимых программ; это не доказывает невозможность.'},input:{...base.input,...copy(initialInput),step:base.input.step,searchModes:'adaptive'},manualEdits,searchNote:'Адаптивный поиск: '+meta.tested+' из '+meta.generated+' разрешённых программ, '+meta.candidateCount+' найденных вариантов, показано '+variants.length+'. '+(meta.skipped?'Часть сочетаний не проверена из-за лимита. ':'')+(meta.lockParkingRejected?'Отклонены варианты, не сохранившие фиксированную наземную вместимость: '+meta.lockParkingRejected+'. ':'')+'Число корпусов, габариты и этажность различаются только в заданных пределах. Фиксации не менялись. Не глобальный оптимум и не нормативное соответствие.'});
 created.add(p);adaptivePlans.set(p,{entries,meta,initialInput:copy(initialInput)});return p;
}
function buildAdaptive(project,input,opts){
 const spec=adaptivePrograms(project,input,opts),candidates=[],searches=[];let base=null,attempted=0,accepted=0,lockParkingRejected=0,lastError='';
 need(spec.programs.length,'Нет сочетаний числа и габаритов в заданном диапазоне, сохраняющих фиксированное пятно. Фиксация не изменена.');
 for(const program of spec.programs){attempted++;try{const p=build(project,program.input,opts);if(!base)base=p;searches.push(p.result.search);let eligible=0;for(let i=0;i<p.result.variants.length;i++){const v=p.result.variants[i];if(v.lockParkingDeficit){lockParkingRejected++;continue;}eligible++;candidates.push({plan:p,index:i,v,program:{count:program.count,width:program.width,depth:program.depth,basis:program.basis}});}if(eligible)accepted++;}catch(e){lastError=e.message;}}
 need(base,lastError||'Нет подтверждённых исходных для эскиза.');
 const chosen=chooseAdaptive(candidates,spec.target,E().budgetStatus(project,opts.demo===true).basis?.realizableRate??null),meta={tested:attempted,accepted,generated:spec.generated,skipped:Math.max(0,spec.generated-attempted),dimensionRejected:spec.dimensionRejected,lockParkingRejected,candidateCount:candidates.length,ranges:spec.ranges,counts:spec.counts,floors:spec.floors,searches};
 return adaptiveWrap(base,chosen,meta,input);
}
function build(project,input={},opts={}){
 if(input?.searchModes==='adaptive')return buildAdaptive(project,input,opts);
 const demo=opts.demo===true,conditional=!demo&&opts.conditional===true;
 const a={...(demo?demoInput:defaultInput),...copy(input)},kind=a.quarterType;
 need(Object.hasOwn(types,kind),'Выберите тип квартала.');
 const count=int(a.count,kind==='perimeter'?3:2,kind==='perimeter'?4:8,'число корпусов квартала');
 const low=int(a.floorsLow,1,200,'нижнюю этажность'),high=int(a.floorsHigh,low,200,'верхнюю этажность');
 need(!conditional||low===high,'Исторический ГПЗУ: смешанная этажность не подтверждена одним выбранным сценарием ТЭП. Допускается только условная квартальная схема одной этажности по точной строке принятого ГПЗУ.');
 // The unaltered Concept796 path validates source, locks, parcel and current geometry.
 // It also proves high-floor row exists; low-floor row is independently required below.
 let base;
 try{base=E().build(project,{...a,count,floors:high,template:'section'},{demo,conditional});}
 catch(e){if(a.networkMode==='expanded'&&[a.secondaryWidth,a.secondaryDepth].some(x=>x!=null&&String(x).trim()!=='')&&/фиксированным пятном/i.test(e.message))throw Error('Фиксация пятна сохранена. Пока подбор разных площадей при фиксированном пятне ограничен проверкой исходного однотипного набора; задайте равновеликие габариты, либо выполните отдельный черновой сценарий без фиксации. Это не доказательство невозможности различающихся пятен.');throw e;}
 const c=base.context,o=L().parse({...base.input,count,floors:high,template:'section'},c),g=c.geometry,free=base.free;
 const floors=Array.from({length:count},(_,i)=>i%2===0?low:high),limits=limitsFor(c,base.input,floors),{kz,kpd}=limits;
 // Equal heights are a fixed constraint, not a reason to suppress
 // the explicitly requested comparison of typologies. Historical mode
 // remains single-type and tied to the accepted exact GPZU row.
 const optimize=a.searchModes==='compare'&&!conditional;
 const patterns=optimize?floorPatterns(count,low,high,c,base.input,a.adaptiveHeights===true,num(base.target?.gfa)?base.target.gfa/(count*o.width*o.depth):null):[{floors,limits}];
 const kindsToTry=optimize?[kind,...Object.keys(types).filter(t=>t!==kind&&(t!=='perimeter'||count>=3&&count<=4))]:[kind];
 const expanded=a.networkMode==='expanded';
 need(!expanded||o.roadLength>=o.roadWidth,'Для связанных полос длина проезда должна быть не меньше его ширины.');
 const optional=(x,label)=>{const v=typeof x==='string'&&x.trim()!==''?Number(x.trim().replace(',','.')):x;need(typeof v==='number'&&num(v)&&v>=3&&v<=200,'Проверьте '+label+' (3–200 м).');return v;};
 const hasSecondary=expanded&&[a.secondaryWidth,a.secondaryDepth].some(x=>x!=null&&String(x).trim()!=='');
 const secondary=hasSecondary?{w:optional(a.secondaryWidth,'вторую ширину'),h:optional(a.secondaryDepth,'вторую длину')}:null;
 // Alternate explicitly confirmed dimensions; no inferred building dimensions.
 const areas=Array.from({length:count},(_,i)=>secondary&&i%2===1?secondary.w*secondary.h:o.width*o.depth);
 const footprint=sum(areas),gross=sum(areas.map((x,i)=>x*floors[i]));
 need(c.lock?.footprint==null||Math.abs(footprint-c.lock.footprint)<=.005,'Сочетание габаритов не совпадает с фиксированным пятном. Фиксация не изменена.');
 const roadParams=expanded?{networkMode:'expanded',...(secondary?{secondaryWidth:secondary.w,secondaryDepth:secondary.h}:{} )}:{};
 const params={...o,kz,kpd,floorsLow:low,floorsHigh:high,quarterType:kind,...roadParams};
 const result={variants:[],reason:'',o:params,lock:c.lock,search:{patterns:0,oversizePatterns:0,anchors:0,yardOutside:0,roadOutside:0,buildingConflict:0,accepted:0,step:o.step}};
 if(optimize)Object.assign(result.search,{optimization:true,heightPatterns:patterns.length,typologies:kindsToTry.slice(),tested:0,heightRejected:0,heightEnvelopes:patterns.map(spec=>({floors:spec.floors.slice(),kz:spec.limits.kz,kpd:spec.limits.kpd,gross:sum(areas.map((x,i)=>x*spec.floors[i]))}))});
 const finish=()=>{const p=freeze({kind:'ng-tep-quarter800',basePlan:base,context:c,free,result,input:{...base.input,count,floorsLow:low,floorsHigh:high,quarterType:kind,...roadParams,...(optimize?{searchModes:'compare'}:{})},demo,conditional,stamp:base.stamp,createdAt:new Date().toISOString(),manualEdits:[],searchNote:'Ограниченный поиск; приоритет полноценным схемам, большему числу геометрических подходов, меньшим пересечениям со слоями «Проверить» и доле выполненных заданных целей. Не глобальная оптимизация и не нормативное соответствие.'+(optimize?' Сравнение этажности и типологии: проверены '+result.search.tested+' сочетаний; исходный проект не изменён.':'')+(expanded?' Связанные полосы и отличающиеся заданные размеры: ограниченный геометрический подбор, без проверки внешнего въезда.':'')+(result.search.stopped?' Достигнут предел поиска; сохранены только проверенные найденные варианты.':'')});created.add(p);return p};
 if((!optimize&&(footprint>g.land*kz/100+eps||gross>g.land*kpd+eps))||footprint>g.free+eps||!free.length){result.reason='Группа не помещается по принятому консервативному ограничению Кз/КПЗ или доступному контуру; измените число, размеры или этажность.';return finish()}
 const b=bound(free),scanBox={x:b.minX,y:b.minY,r:b.maxX,t:b.maxY},legal=new Map();let operations=0,probes=0;
 const fits=(p,used)=>{need(++probes<=600000,'Слишком сложная квартальная компоновка. Увеличьте шаг поиска.');if(p.w<=eps||p.h<=eps||used.some(x=>L().overlap(p,x)>eps))return false;
  const key=[p.x,p.y,p.w,p.h].join('|');if(legal.has(key))return legal.get(key);need(++operations<=120000,'Слишком сложная квартальная компоновка. Увеличьте шаг поиска.');const ok=B().area(C().difference(poly(p),free))<=Math.max(eps,area(p)*1e-10);legal.set(key,ok);return ok;};
 const candidates=[],seen=new Set;
 try{for(const layoutKind of kindsToTry)for(const [rotation,opp,mode,mirrorLane] of [[0,false,'center'],[1,false,'center'],[0,true,'forward'],[1,true,'reverse'],[0,false,'center',true],[1,false,'center',true],[0,true,'reverse',true],[1,true,'forward',true]]){
  if(!expanded&&mirrorLane&&(optimize?candidates.filter(v=>v.quarterType===layoutKind).length>=3:candidates.length>=3))break;
  const pattern=shape(o,layoutKind,rotation,opp);let tries=0;
  // Also try the access lane on the opposite edge. Reflect everything
  // together before checking the free polygon and rebuilding approaches.
  if(mirrorLane){
   const mirror=r=>rotation?{...r,x:pattern.w-r.x-r.w}:{...r,y:pattern.h-r.y-r.h};
   pattern.boxes=pattern.boxes.map(mirror);
   pattern.road=mirror(pattern.road);
   pattern.yard=mirror(pattern.yard);
  }
  result.search.patterns++;
  const anchors=L().scan(scanBox,pattern.w,pattern.h,o.step,mode);if(!anchors.length)result.search.oversizePatterns++;
  for(const anchor of anchors){
   if(tries>=3)break;
   const boxes=pattern.boxes.map((r,i)=>{
    if(!secondary||i%2===0)return shift(r,anchor.x,anchor.y);
    // Keep candidate centres and the template orientation; actual separation and
    // polygon containment are rechecked below. Reject, never squeeze, a section.
    const oriented=Math.abs(r.w-o.width)<eps&&Math.abs(r.h-o.depth)<eps;
    const w=oriented?secondary.w:secondary.h,h=oriented?secondary.h:secondary.w;
    return rect(anchor.x+r.x+(r.w-w)/2,anchor.y+r.y+(r.h-h)/2,w,h);
   }),yard=shift(pattern.yard,anchor.x,anchor.y),road=shift(pattern.road,anchor.x,anchor.y),used=[];
   // Yard is a reserved known free polygon (no building/road/parking there); its outline is not added to used area.
   result.search.anchors++;if(!fits(yard,[])){result.search.yardOutside++;continue;}if(!fits(road,[yard])){result.search.roadOutside++;continue;}used.push(road);
   if(!boxes.every(r=>{const ok=fits(r,[...used,yard])&&used.slice(1).every(q=>B().dist(r,q)>=o.gap-eps);if(ok)used.push(r);return ok})){result.search.buildingConflict++;continue;}
   // New strips are butt-jointed to the main strip by a whole road-width edge.
   // Their actual polygon areas are disjoint, and the same base dimensions
   // and access constraints apply. No external road or turning radius inferred.
   const roads=[road];
   if(expanded){
    const horizontal=pattern.vertical?rect(road.y,road.x,road.h,road.w):road;
    const options=[];
    for(const sign of [1,-1])for(const side of [0,1]){
     const q=rect(side?horizontal.x+horizontal.w:horizontal.x-o.roadWidth,
       sign===1?horizontal.y:horizontal.y+horizontal.h-o.roadLength,o.roadWidth,o.roadLength);
     options.push(pattern.vertical?rect(q.y,q.x,q.h,q.w):q);
    }
    for(const q of options){
     if(roads.length===(opp||rotation?2:3))break;
     if(fits(q,[...used,yard])){roads.push(q);used.push(q)}
    }
    if(roads.length<2)continue;
   }
   tries++;result.search.accepted++;
   const buildings=boxes.map((r,i)=>({box:r,parts:[r],floors:floors[i],flipped:!!rotation})),paths=[],parking=[],amenities={green:[],kids:[],sport:[],other:[]};let approachCount=0;
   // Only verified geometry of straight approaches is retained. No claim that every building is served.
   for(const [i,r] of boxes.entries()){const paths0=roads.flatMap((lane,j)=>L().connectedPath(r,lane,j===0?pattern.vertical:!pattern.vertical,o.pathWidth)||[]);const p=paths0.find(q=>q.w<=eps||q.h<=eps||fits(q,[...used,yard]));if(p){approachCount++;if(area(p)>eps){used.push(p);paths.push({...p,id:i+1})}}}
   function reserveBay(kind,width,depth){
    if(o.roadWidth+eps<o.aisle||o.roadLength<=2*o.endClear)return false;
    for(const [j,lane] of roads.entries())for(const side of [0,1])for(const pos of L().bayStarts(lane,j===0?pattern.vertical:!pattern.vertical,width,o.endClear,[...used,yard])){
     const vertical=j===0?pattern.vertical:!pattern.vertical;
     const q=vertical?rect(side?lane.x+lane.w:lane.x-depth,lane.y+pos,depth,width):rect(lane.x+pos,side?lane.y+lane.h:lane.y-depth,width,depth);
     if(fits(q,[...used,yard])){used.push(q);parking.push({...q,kind});return true}
    }return false;
   }
   for(let i=0;i<(o.mgn??0);i++)if(!reserveBay('mgn',o.mgnWidth,o.mgnDepth))break;
   for(let i=0;i<(o.parking??0)-(o.mgn??0);i++)if(!reserveBay('regular',o.bayWidth,o.bayDepth))break;
   const yardBox={x:yard.x,y:yard.y,r:yard.x+yard.w,t:yard.y+yard.h};
   const place=(value,where,forbid)=>{for(const ratio of [1,2,.5,3,1/3]){const w=Math.sqrt(value*ratio),h=value/w;const q=L().scan(where,w,h,Math.max(o.step,2),'center').find(r=>fits(r,[...used,...forbid]));if(q)return q}return null};
   for(const key of ['kids','sport','green','other']){
    const value=o[key];if(value==null||value===0)continue;
    if(key==='green'){amenities.green=L().reserveGreen(value,used,value=>place(value,yardBox,[])||place(value,scanBox,[yard]));continue;}
    const q=place(value,yardBox,[])||place(value,scanBox,[yard]);
    if(q){used.push(q);amenities[key].push(q)}
   }
   const geom={buildings,road,yard,paths,parking,amenities,approachCount,vertical:pattern.vertical,limits,editRevision:0,...(expanded?{roads}:{} )};
   const signature=JSON.stringify([boxes,expanded?roads:road,yard]);if(!seen.has(signature)||optimize){
    if(!optimize){seen.add(signature);candidates.push(measure(geom,params,c));}
    else {let geometryPriority=null;for(const spec of patterns){
     const k=JSON.stringify([layoutKind,signature,spec.floors]);if(seen.has(k))continue;seen.add(k);
     result.search.tested++;
     const total=sum(areas.map((x,i)=>x*spec.floors[i]));
     if(footprint>g.land*spec.limits.kz/100+eps||total>g.land*spec.limits.kpd+eps){result.search.heightRejected++;continue;}
     const v=copy(geom);v.buildings.forEach((b,i)=>b.floors=spec.floors[i]);v.limits=spec.limits;v.quarterType=layoutKind;
     candidates.push(measure(v,params,c,geometryPriority));geometryPriority=v.priority;
    }}
   }
  }
 }
 }catch(e){
  if(!candidates.length||!/слишком сложная квартальная компоновка|слишком много позиций/i.test(e.message))throw e;
  result.search.stopped=true;
 }
 candidates.sort(comparePlacement);
 result.variants=optimize?chooseOptimized(candidates):candidates.slice(0,3);
 if(expanded&&candidates.length){
  // Surface a distinct connected network where it was actually found, rather
  // than returning three translations of the same network alone.
  const selected=result.variants,counts=new Set(selected.map(v=>v.roads.length));
  const alternative=candidates.find(v=>!counts.has(v.roads.length)&&!selected.includes(v));
  if(alternative&&selected.length>=2){selected[selected.length-1]=alternative;}
 }result.reason=result.variants.length?'':'Ограниченный поиск не нашёл целостную группу с двором и проездом. Это не доказательство невозможности; измените размеры/число/шаг.';
 return finish();
}
const assert=p=>need(p&&created.has(p),'Квартальный эскиз не сформирован в текущей сессии.');
function valid(p,project){try{assert(p);return E().valid(p.basePlan,project)}catch{return false}}
const safeIndex=(n,arr)=>Number.isInteger(n)&&n>=0&&n<arr.length;
const own=(o,k)=>Object.hasOwn(o,k);
function editorVariant(p,index,project){
 assert(p);need(valid(p,project),'Исходный проект изменился или недоступен. Повторно постройте квартальный эскиз.');
 need(safeIndex(index,p.result.variants),'Вариант эскиза не найден.');return p.result.variants[index];
}
function stateFor(p,i){return histories.get(p)?.[i]||{past:[],future:[]}}
function history(p,index=0){assert(p);need(safeIndex(index,p.result.variants),'Вариант эскиза не найден.');const a=adaptivePlans.get(p);if(a){const e=a.entries[index];return history(e.plan,e.index);}const h=stateFor(p,index);return {canUndo:h.past.length>0,canRedo:h.future.length>0,undoCount:h.past.length,redoCount:h.future.length,limit:historyLimit};}
function derive(p,index,variant,h){
 // Keep the genuine immutable basePlan. Copying it or synthesizing a new map
 // would invalidate the independently checked CRS/source binding to OSM.
 const hs={...histories.get(p),[index]:h};
 const manualEdits=Object.entries(hs).flatMap(([i,x])=>x.past.map(y=>({variantIndex:+i,...y.op})));
 const variants=p.result.variants.map((v,i)=>i===index?variant:v);
 const plan=freeze({...p,result:{...p.result,variants},manualEdits});created.add(plan);histories.set(plan,hs);return plan;
}
function finiteRect(r){return r&&[r.x,r.y,r.w,r.h].every(num)&&r.w>eps&&r.h>eps;}
function inside(r,free){return finiteRect(r)&&B().area(C().difference(poly(r),free))<=Math.max(eps,area(r)*1e-10);}
function fitsEdit(r,free,used){return inside(r,free)&&used.every(q=>L().overlap(r,q)<=eps);}
function recheckAndRepath(v,p){
 const o=p.result.o,free=p.free;
 const nonBuildings=[...roadParts(v),...v.parking,...Object.values(v.amenities).flat()];
 need(inside(v.yard,free),'Контур двора выходит за известную область.');
 const used=[];
 for(const r of nonBuildings){need(fitsEdit(r,free,used),'Геометрия проезда, парковок или площадок нарушает свободный контур.');used.push(r);}
 for(let i=0;i<v.buildings.length;i++){
  const b=v.buildings[i],box=b.box;
  // Quarter800 has a single rectangular section per building. Check both
  // representation and retained footprint, rather than accepting arbitrary parts.
  need(b.parts.length===1&&['x','y','w','h'].every(k=>b.parts[0][k]===box[k]),'Неподдерживаемая форма корпуса.');
  need(v.buildings.slice(0,i).every(q=>B().dist(box,q.box)>=o.gap-eps&&L().overlap(box,q.box)<=eps),'Нарушен заданный интервал между корпусами или их пятна пересекаются.');
  need(fitsEdit(box,free,[...used,v.yard]),'Корпус пересекает проезд, парковку, площадку, двор или выходит за доступный контур.');
  used.push(box);
 }
 // No stale approaches: recompute all straight geometric paths; a blocked
 // approach is an explicit incomplete condition, not an automatic relocation
 // of some other user object. A touching edge can count as zero-area access.
 v.paths=[];v.approachCount=0;
 for(const [i,b] of v.buildings.entries()){
  const path=roadAxes(v).flatMap(({r,vertical})=>L().connectedPath(b.box,r,vertical,o.pathWidth)||[]).find(q=>[q.x,q.y,q.w,q.h].every(num)&&q.w>=0&&q.h>=0&&(q.w<=eps||q.h<=eps||fitsEdit(q,free,[...used,v.yard])));
  if(path){v.approachCount++;if(area(path)>eps){used.push(path);v.paths.push({...path,id:i+1});}}
 }
 return measure(v,o,p.context);
}
function edit(p,index,buildingIndex,patch,project){
 const a=adaptivePlans.get(p);if(a){editorVariant(p,index,project);const e=a.entries[index];if(patch&&Object.hasOwn(patch,'floors'))need(Number.isSafeInteger(patch.floors)&&patch.floors>=a.meta.floors[0]&&patch.floors<=a.meta.floors[1],'Этажность вне подтверждённого диапазона подбора.');const next=edit(e.plan,e.index,buildingIndex,patch,project);return next===e.plan?p:adaptiveWrap(p,a.entries.map((q,i)=>i===index?{...q,plan:next}:q),a.meta,a.initialInput);}
 const old=editorVariant(p,index,project);need(safeIndex(buildingIndex,old.buildings),'Корпус не найден.');
 need(patch&&typeof patch==='object'&&!Array.isArray(patch)&&Object.keys(patch).every(k=>['dx','dy','rotate','rotation','floors'].includes(k))&&!(own(patch,'rotate')&&own(patch,'rotation')),'Параметр редактирования не поддерживается.');
 const dx=own(patch,'dx')?patch.dx:0,dy=own(patch,'dy')?patch.dy:0,rotation=own(patch,'rotate')?patch.rotate:own(patch,'rotation')?patch.rotation:0,b0=old.buildings[buildingIndex];
 const floors=own(patch,'floors')?patch.floors:b0.floors;
 need(num(dx)&&num(dy)&&Math.abs(dx)<1e7&&Math.abs(dy)<1e7&&[-90,0,90].includes(rotation),'Смещение в метрах и поворот 0°/±90° должны быть конечными числами.');
 need(Number.isSafeInteger(floors)&&floors>=1&&floors<=200,'Проверьте этажность корпуса (целое число 1–200).');
 need(!p.conditional||floors===b0.floors,'Исторический ГПЗУ: смена этажности недопустима. Постройте новую условную схему по точной строке принятого сценария.');
 if(dx===0&&dy===0&&rotation===0&&floors===b0.floors)return p;
 const v=copy(old),b=v.buildings[buildingIndex],w=rotation?b.box.h:b.box.w,h=rotation?b.box.w:b.box.h;
 // A 90° turn is around the centre of the existing footprint. dx/dy are
 // relative metres in the immutable source frame, applied after rotation.
 const r=rect(b.box.x+(b.box.w-w)/2+dx,b.box.y+(b.box.h-h)/2+dy,w,h);
 need(finiteRect(r)&&Math.abs(area(r)-area(b.box))<=eps,'Изменение площади пятна корпуса недопустимо.');
 v.buildings[buildingIndex]={...b,box:r,parts:[r],floors,flipped:rotation?!b.flipped:b.flipped};
 v.limits=limitsFor(p.context,p.input,v.buildings.map(q=>q.floors));
 v.editRevision=(old.editRevision||0)+1;
 if(v.variantFocus)v.variantFocus='Ручное уточнение';
 recheckAndRepath(v,p);
 const h0=stateFor(p,index),op=freeze({buildingIndex,dx,dy,rotate:rotation,floors,at:new Date().toISOString()});
 return derive(p,index,v,{past:[...h0.past,{variant:old,op}].slice(-historyLimit),future:[]});
}
function undo(p,index,project){
 const a=adaptivePlans.get(p);if(a){editorVariant(p,index,project);const e=a.entries[index],next=undo(e.plan,e.index,project);return next===e.plan?p:adaptiveWrap(p,a.entries.map((q,i)=>i===index?{...q,plan:next}:q),a.meta,a.initialInput);}
 const current=editorVariant(p,index,project),h=stateFor(p,index);if(!h.past.length)return p;
 const entry=h.past.at(-1);return derive(p,index,entry.variant,{past:h.past.slice(0,-1),future:[...h.future,{variant:current,op:entry.op}].slice(-historyLimit)});
}
function redo(p,index,project){
 const a=adaptivePlans.get(p);if(a){editorVariant(p,index,project);const e=a.entries[index],next=redo(e.plan,e.index,project);return next===e.plan?p:adaptiveWrap(p,a.entries.map((q,i)=>i===index?{...q,plan:next}:q),a.meta,a.initialInput);}
 const current=editorVariant(p,index,project),h=stateFor(p,index);if(!h.future.length)return p;
 const entry=h.future.at(-1);return derive(p,index,entry.variant,{past:[...h.past,{variant:current,op:entry.op}].slice(-historyLimit),future:h.future.slice(0,-1)});
}
function scene(p,index=0){
 assert(p);const adaptive=adaptivePlans.get(p);if(adaptive){need(safeIndex(index,p.result.variants),'Эскиз не найден. '+p.result.reason);const e=adaptive.entries[index],s=scene(e.plan,e.index);return {...s,index,variantCount:p.result.variants.length,variantFocus:p.result.variants[index].variantFocus,adaptive:{program:copy(e.program),tested:adaptive.meta.tested,generated:adaptive.meta.generated,skipped:adaptive.meta.skipped,candidateCount:adaptive.meta.candidateCount,counts:copy(adaptive.meta.counts),floors:copy(adaptive.meta.floors),ranges:copy(adaptive.meta.ranges)},warnings:[...s.warnings,'Адаптивный поиск ограничен заданными параметрами и числом программ. Не глобальный оптимум.']};}
 const v=p.result.variants[index],o=p.result.o,c=p.context;need(Number.isInteger(index)&&v,'Эскиз не найден. '+p.result.reason);const limits=v.limits||o;
 const objects=[],add=(kind,id,parts,extra={})=>objects.push({kind,id,label:kinds[kind],parts:copy(parts),...extra}),metrics=[];
 // yard is an outline-only informational object. Portions of amenities may lie inside it.
 add('yard','yard',[v.yard],{outlineOnly:true,overlapAllowed:true});roadParts(v).forEach((r,i)=>add('road',i===0?'road':'road-'+i,[r],v.roads?{length:(i===0?v.vertical:!v.vertical)?r.h:r.w}:{}));
 v.buildings.forEach((b,i)=>add('building','building-'+i,b.parts,{index:i,label:'Корпус '+(i+1),floors:b.floors,height:p.input.floorHeight==null?null:b.floors*p.input.floorHeight,box:copy(b.box),flipped:b.flipped,footprint:sum(b.parts.map(area)),gross:sum(b.parts.map(area))*b.floors,heightBasis:'Эскизная высота, не архитектурное решение'}));
 v.paths.forEach((r,i)=>add('path','path-'+i,[r],{buildingIndex:r.id-1}));
 v.parking.forEach((r,i)=>add(r.kind==='mgn'?'mgn':'parking','parking-'+i,[r]));
 for(const [k,rs] of Object.entries(v.amenities))rs.forEach((r,i)=>add(k,k+'-'+i,[r]));
 const f=(id,label,value,unit,detail='',status)=>metrics.push({id,label,value:num(value)?value:null,unit,detail,status:status||(num(value)?'preliminary':'unknown')});
 f('land','Площадь участка',c.geometry.land,'м²');f('free','Известная доступная область',v.freeArea,'м²');f('buildings','Корпусов размещено',v.count,'шт.');
 f('footprint','Пятно зданий',v.footprint,'м²','Σ непересекающихся пятен');f('gfa','Надземная площадь',v.gross,'м²','Σ пятно каждого корпуса × его этажность');f('kz','Кз',v.kz,'%');f('kzLimit','Консервативное ограничение Кз',limits.kz,'%','Минимум применимых пределов по фактической этажности; не норматив смешанной этажности');f('kpd','КПЗ',v.kpd,'');f('kpdLimit','Консервативное ограничение КПЗ',limits.kpd,'','Минимум применимых пределов по фактической этажности; не норматив смешанной этажности');
 f('housing','Площадь квартир (оценка)',v.sold,'м²');f('apartments','Квартиры (оценка)',v.apartments,'шт.');f('people','Жители (оценка)',v.people,'чел.');f('commercial','Оценка коммерции',v.commercial,'м²');f('sales','Реализуемая площадь',null,'м²');let budget=null;try{if(!p.demo&&p.basePlan.budgetBasis&&num(v.sold))budget=dep('economy75','Economy75').calc({housing:v.sold,commercial:v.commercial,gfa:v.gross,parking:null,land:c.geometry.land},p.basePlan.budgetBasis).housingBuild??null}catch(_){}
 f('budget:housing','Оценка жилья по площади квартир',budget,'₽',budget==null?(p.basePlan.budgetReason||'Площадь квартир или проверенная ставка не заданы.')+' Не полный бюджет проекта.':'Условная площадь квартир × проверенная сопоставимая ставка. Не полная себестоимость и не прогноз прибыли; коммерция, отдельные расходы и сопоставимость с реализуемой площадью требуют сверки.');
 f('yard','Геометрическая площадь двора',area(v.yard),'м²','Контур, не дополнительная площадь. Площадки и зелень могут находиться внутри.');f('road','Проезд',sum(roadParts(v).map(area)),'м²','Не нормативный пожарный проезд');if(v.roads)f('roadCount','Соединённые полосы',v.roads.length,'шт.','Геометрическое примыкание, без проверки поворота транспорта и въезда.');f('approach','Прямые геометрические подходы',v.approachCount,'корп.','Из '+v.count+'; остальные подходы не проверены',v.approachCount<v.count?'deficit':'preliminary');
 f('parking','Наземных мест размещено',v.parking.length,'м/м');f('mgn','Из них МГН',v.mgnPlaced,'м/м');
 for(const k of ['green','kids','sport','other'])f(k,kinds[k],v.allocated[k],'м²');
 for(const k of ['parking','mgn','green','kids','sport','other']){f('target:'+k,'По заданию · '+kinds[k],o[k],['parking','mgn'].includes(k)?'м/м':'м²');f('deficit:'+k,'Недостаток · '+kinds[k],v.deficits[k],['parking','mgn'].includes(k)?'м/м':'м²','Сравнение с пользовательской целью',v.deficits[k]==null?'unknown':v.deficits[k]>eps?'deficit':'preliminary')}
 const priority=v.priority||{};f('priority:coverage','Средняя доля выполненных целей',num(priority.coverage)?priority.coverage*100:null,'%','Только положительные известные цели; не показатель соответствия нормам.');f('priority:checkBuilding','Корпуса в слоях «Проверить»',priority.uncertainBuilding,'м²','Геометрическое пересечение; правовой режим не установлен.');f('priority:checkOccupied','Размещённая геометрия в слоях «Проверить»',priority.uncertainOccupied,'м²','Объединение частей без дублей; мягкий приоритет, не новый юридический запрет.');
 f('used','Занятая свободная площадь',v.usedArea,'м²','Двор не добавляется второй раз');f('unused','Остаток свободной площади',v.unused,'м²');
 const q=v.core||{};for(const [id,label,key,unit] of [['parking','Потребность парковок','total','м/м'],['doo','Потребность ДОО','doo','мест'],['school','Потребность школы','school','мест'],['green','Расчётное озеленение','green40','м²'],['vegetation','Расчётная территория озеленения','vegetation','м²'],['kids','Расчётная детская площадка','kids','м²'],['sport','Расчётная спортивная площадка','sport','м²']])f('norm:'+id,label,q[key],unit,'Из общего Model по пересчитанной численности; применимость уточнить');
 for(const [id,label,unit,detail] of [['parking','Не покрыто наземной расстановкой','м/м','Общая потребность минус наземные места; подземные и вынесенные места не проверены, это не окончательный дефицит.'],['green','Разница по озеленению','м²','Расчётное озеленение минус размещённая зелень; применимость методики проверить.'],['vegetation','Разница по территории озеленения','м²','Альтернативный показатель Model, не складывать с озеленением.'],['kids','Недостаток детских площадок (ориентир)','м²','Расчёт Model минус размещённая площадь; форма и доступность не проверены.'],['sport','Недостаток спортивных площадок (ориентир)','м²','Расчёт Model минус размещённая площадь; форма и доступность не проверены.']]){
 const value=v.normGaps[id];f('normGap:'+id,label,value,unit,detail,value==null?'unknown':value>eps?'deficit':'preliminary');
 }
 f('actual:doo','Размещено мест ДОО',null,'мест');f('actual:school','Размещено мест школы',null,'мест');
 const warnings=[p.demo?'Учебная синтетическая схема, не проект.':p.conditional?'Исторический ГПЗУ: условная компоновка, не подтверждение актуального регламента.':'Проверенная исходная геометрия; эскиз не означает нормативное соответствие.',limits.floorsLow!==limits.floorsHigh?'Разная этажность. Применён минимум ограничений по фактическим этажам (точные строки при наличии таблицы) как консервативный фильтр; юридическая методика смешанной этажности не подтверждена.':'Единая этажность. Пределы не подтверждают нормативное соответствие.', 'Внутренний проезд не проверен как пожарный или внешний въезд. Прямые геометрические подходы: '+v.approachCount+' из '+v.count+' корпусов, доступность всех входов не подтверждена. Инсоляция, разрывы, МГН, рельеф, ЗОУИТ площадок и инженерные сети не рассчитаны.', 'Двор — контур, не дополнительная площадь. Неизвестные нормы/потребности не заменяются нулём.',...(v.roads?['Связанные полосы: проверено геометрическое примыкание, но не поворотные радиусы, фактические входы, выезды и пожарный доступ.']:[]),...(v.editRevision?['Ручной черновик. Проверены пересечения, известный контур, заданный интервал и Кз/КПЗ; прямые подходы пересчитаны, остальные размещённые объекты не передвигались. Изменения не перенесены в проект.']:[]),...(v.lockParkingDeficit?['Фиксированная наземная вместимость не достигнута.']:[]),...(q.sourceError?[q.sourceError]:[])];
 const zones=c.map.zones.map((z,i)=>({id:'zone-'+i,label:z.name,kind:z.kind,mode:z.mode,polys:copy(z.polys),modeLabel:G().modes[z.mode]}));
 return {quarter:true,quarterType:v.quarterType||o.quarterType,...(v.variantFocus?{variantFocus:v.variantFocus}:{}),bounds:bound(c.map.polys),boundary:copy(c.map.polys),free:copy(p.free),zones,objects,metrics,warnings,source:c.map.source,normativeEvidence:copy(c.normativeEvidence||[]),tableSource:c.tableSource||null,limits:copy(limits),editRevision:v.editRevision||0,demo:p.demo,conditional:p.conditional,normativeStatus:'preliminary',targets:Object.fromEntries(['parking','mgn','green','kids','sport','other'].map(k=>[k,o[k]])),placed:{parking:v.parking.length,mgn:v.mgnPlaced,...copy(v.allocated)},deficits:copy(v.deficits),normGaps:copy(v.normGaps),complete:v.complete,core:copy(v.core),floors:limits.floorsHigh,height:p.input.floorHeight==null?null:limits.floorsHigh*p.input.floorHeight,floorRange:[limits.floorsLow,limits.floorsHigh],index,variantCount:p.result.variants.length};
}
function shareScene(s){const out=E().shareScene(s);out.quarter=true;out.quarterType=s.quarterType;if(s.variantFocus)out.variantFocus=s.variantFocus;out.floorRange=copy(s.floorRange);for(const obj of out.objects){const src=s.objects.find(x=>x.id===obj.id);if(obj.kind==='road'&&num(src?.length))obj.length=src.length;if(s.objects.some(o=>o.kind==='road'&&num(o.length))&&obj.kind==='building'&&num(src?.footprint)&&num(src?.gross)){obj.footprint=src.footprint;obj.gross=src.gross;}}out.normGaps=copy(s.normGaps);const safeIds=new Set([...(s.objects.some(o=>o.kind==='road'&&num(o.length))?['road','roadCount','approach']:[]),'kzLimit','kpdLimit','normGap:parking','normGap:green','normGap:vegetation','normGap:kids','normGap:sport']);out.metrics.push(...s.metrics.filter(x=>safeIds.has(x.id)).map(({id,label,value,unit,status})=>({id,label,value,unit,status})));out.objects.forEach((o,i)=>{if(o.kind==='yard'){o.label='Внутренний двор';o.outlineOnly=true}if(o.kind==='building')o.index=s.objects[i].index});out.warnings=['Предварительная схема, не нормативное соответствие.'];return out}
function exportShare(p){assert(p);return {kind:'ng-tep-quarter-discussion',status:'Предварительный эскиз квартала, не утверждённые ТЭП. Относительные координаты.',demo:p.demo,conditional:p.conditional,scenes:p.result.variants.map((_,i)=>shareScene(scene(p,i)))}}
function exportDraft(p){assert(p);return {kind:'ng-tep-quarter-draft',status:'Предварительный квартальный эскиз; не утверждённые ТЭП.',demo:p.demo,conditional:p.conditional,edits:copy(p.manualEdits),history:p.result.variants.map((_,i)=>history(p,i)),scenes:p.result.variants.map((_,i)=>scene(p,i))}}
function takeGoals(project,input){const z=E().takeGoals(project,input);if(z.available){z.input.floorsLow=z.input.floors;z.input.floorsHigh=z.input.floors}return z}
return Object.freeze({types,defaultInput,demoInput,adaptivePrograms,adaptiveDiagnostics,build,scene,valid,edit,editBuilding:edit,undo,redo,history,takeGoals,screenPlacement,comparePlacement,exportDraft,exportShare,shareScene});
});
