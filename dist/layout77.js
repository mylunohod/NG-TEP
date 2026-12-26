/* Parametric test-fit, not a normative approval or construction plan. */
(function(root){
'use strict';
const node=typeof module==='object',L=node?require('./layout75'):root.Layout75,G=node?require('./map-engine'):root.Map30,
 clip=node?require('./vendor/clip'):root.polygonClipping,P=node?require('./potential-engine'):root.Potential24,
 M=node?require('./model'):root.Model;
const need=(v,m)=>{if(!v)throw Error(m)},finite=Number.isFinite,eps=1e-6,
 esc=x=>String(x??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v])),fmt=x=>finite(x)?x.toLocaleString('ru-RU',{maximumFractionDigits:2}):'н/д',
 num=(v,min,max,label,integer=false,optional=false)=>{if(String(v??'').trim()===''&&optional)return null;
 need((typeof v==='string'||typeof v==='number')&&/^\d+(?:[.,]\d+)?$/.test(String(v).trim()),'Введите '+label);
 const a=Number(String(v).trim().replace(',','.'));need(finite(a)&&a>=min&&a<=max&&(!integer||Number.isSafeInteger(a)),'Проверьте '+label);return a};
const templates={
 section:{label:'Секционный корпус',width:15,depth:27,wing:null,ref:'Каталог 2, гл. 4, печ. стр. 39 (PDF 40): 13–18 × 25–30 м; ориентир'},
 tower:{label:'Односекционная башня',width:21,depth:24,wing:null,ref:'Каталог 2, гл. 4, печ. стр. 37 (PDF 38): 15–25 × 20–25 м; ориентир'},
 courtyard:{label:'П-образный корпус с двором',width:55,depth:45,wing:14,ref:'Каталог 4, гл. 3–4, печ. стр. 28–31, 62–63 (PDF 29–32, 63–64); геометрический прототип, не копия'},
 corridor:{label:'Коридорный корпус',width:16,depth:45,wing:null,ref:'Каталог 2, гл. 5, печ. стр. 41 (PDF 42): 15–18 м ширина; длина — условное допущение'},
 gallery:{label:'Галерейный корпус',width:11,depth:48,wing:null,ref:'Каталог 2, гл. 6, печ. стр. 43 (PDF 44): 9–13 × 45–50 м; ориентир'}
};
const context=(s,land)=>{
 const c=L.context(s,land),r=P?.parcelRules(s,land);
 need(!r?.error,r?.error);need(!r?.areaMismatch||!r?.table?.length,'Площадь ГПЗУ отличается от участка. Сверьте таблицу этажности.');
 need(!/регламент не установлен/i.test(String(r?.status??'')),'Градостроительный регламент не установлен.');
 return {...c,table:r?.table||[],project:s};
};
const R=(x,y,w,h)=>({x,y,w,h}),poly=r=>[L.rect(r.x,r.y,r.w,r.h)],size=r=>r.w*r.h;
const bbox=ps=>{const a=ps.flat(2);return {x:Math.min(...a.map(p=>p[0])),y:Math.min(...a.map(p=>p[1])),r:Math.max(...a.map(p=>p[0])),t:Math.max(...a.map(p=>p[1]))}};
const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
const partsArea=p=>p.reduce((s,r)=>s+size(r),0);
function templateParts(kind,x,y,w,h,wing,flip=false){
 if(kind!=='courtyard')return [R(x,y,w,h)];
 // One orientation has its open side at +Y. Rotation turns it toward +X.
 if(!flip)return [R(x,y,w,wing),R(x,y+wing,wing,h-wing),R(x+w-wing,y+wing,wing,h-wing)];
 return [R(x,y,wing,h),R(x+wing,y,w-wing,wing),R(x+wing,y+h-wing,w-wing,wing)];
}
function parse(input,c){
 const key=input.template;need(Object.hasOwn(templates,key),'Выберите тип корпуса');
 need(input.confirmed===true&&typeof input.proof==='string'&&input.proof.trim().length>=5&&input.proof.length<=700,'Подтвердите исходные размеры, интервалы и основание (документ или эскизное допущение).');
 const o={key,proof:input.proof.trim(),width:num(input.width,3,200,'ширину, м'),depth:num(input.depth,3,200,'длину, м'),wing:key==='courtyard'?num(input.wing,3,80,'ширину крыла, м'):null,
 count:num(input.count,1,50,'число корпусов',true),floors:num(input.floors,1,200,'этажность',true),gap:num(input.gap,0,500,'интервал, м'),step:num(input.step,1,40,'шаг поиска, м'),
 roadWidth:num(input.roadWidth,2,30,'ширину внутреннего проезда, м'),roadLength:num(input.roadLength,5,500,'длину проезда, м'),pathWidth:num(input.pathWidth,.8,10,'ширину подхода, м'),
 parking:num(input.parking,0,2000,'число наземных мест',true,true),bayWidth:num(input.bayWidth,1.8,8,'ширину машино-места, м'),bayDepth:num(input.bayDepth,3,12,'длину машино-места, м'),aisle:num(input.aisle,2,30,'потребную ширину проезда к местам, м'),
 endClear:num(input.endClear,0,100,'свободный конец ряда, м'),mgn:num(input.mgn,0,2000,'число мест МГН',true,true),
 mgnWidth:num(input.mgnWidth,1.8,12,'ширину места МГН, м'),mgnDepth:num(input.mgnDepth,3,15,'длину места МГН, м'),
 green:num(input.green,0,1e7,'площадь озеленения, м²',false,true),kids:num(input.kids,0,1e7,'детскую площадку, м²',false,true),sport:num(input.sport,0,1e7,'спортивную площадку, м²',false,true),other:num(input.other,0,1e7,'прочую площадку, м²',false,true),
 eff:num(input.eff,1,100,'долю жилой площади надземной части, %',false,true),avg:num(input.avg,10,250,'среднюю площадь квартиры, м²',false,true),people:num(input.people,.1,10,'жителей на квартиру',false,true),commercial:num(input.commercial,0,100,'долю нежилой площади, %',false,true)};
 need(o.wing==null||o.width>2*o.wing+1&&o.depth>o.wing+1&&o.depth>2*o.wing+1,'Для П-образной схемы ширина и глубина должны быть больше двух крыльев; уменьшите крыло.');
 need(o.floors<=c.limits.floors,'Этажность превышает принятый предел.');
 if(c.table?.length){const row=c.table.find(x=>x.floor===o.floors);need(row&&finite(row.kz)&&finite(row.kpd),'Нужна применимая строка Кз/КПЗ для выбранной этажности.');o.row=row;}
 need(o.mgn===null||o.parking!==null&&o.mgn<=o.parking,'Число мест МГН не может превышать общее число наземных мест');
 need(o.mgnWidth>=o.bayWidth&&o.mgnDepth>=o.bayDepth,'Габариты МГН не могут быть меньше обычного места');
 need(o.eff==null||o.commercial==null||o.eff+o.commercial<=100,'Доли жилых и нежилых площадей превышают 100%');
 if(c.lock?.surface!=null)need(o.parking===c.lock.surface,'Наземные места зафиксированы: '+c.lock.surface+'. Не меняйте фиксацию автоматически.');
 const fp=partsArea(templateParts(key,0,0,o.width,o.depth,o.wing));
 if(c.lock?.footprint!=null)need(Math.abs(o.count*fp-c.lock.footprint)<=.005,'Заданные корпуса не совпадают с фиксированным пятном. Измените эскиз, не фиксацию.');
 return {...o,fp,kz:Math.min(c.limits.kz,o.row?.kz??Infinity),kpd:Math.min(c.limits.kpd,o.row?.kpd??Infinity)};
}
function scan(box,w,h,step,mode,limit=3500){
 if(w>box.r-box.x+eps||h>box.t-box.y+eps)return [];
 const nx=Math.ceil(Math.max(0,box.r-w-box.x)/step)+1,ny=Math.ceil(Math.max(0,box.t-h-box.y)/step)+1;
 need(Number.isSafeInteger(nx)&&Number.isSafeInteger(ny)&&nx<=limit&&ny<=limit&&nx*ny<=limit,'Слишком много позиций. Увеличьте шаг поиска.');
 const axis=(a,b)=>{const z=[];for(let i=0;a+i*step<=b+eps&&i<limit;i++)z.push(a+i*step);if(!z.length||b-z.at(-1)>eps)z.push(b);return z};
 let xs=axis(box.x,box.r-w),ys=axis(box.y,box.t-h);
 need(xs.length*ys.length<=limit,'Слишком много позиций. Увеличьте шаг поиска.');
 if(mode==='reverse'){xs=xs.reverse();ys=ys.reverse();}
 const points=ys.flatMap(y=>xs.map(x=>R(x,y,w,h)));
 if(mode==='center')points.sort((a,b)=>Math.hypot(a.x+a.w/2-(box.x+box.r)/2,a.y+a.h/2-(box.y+box.t)/2)-Math.hypot(b.x+b.w/2-(box.x+box.r)/2,b.y+b.h/2-(box.y+box.t)/2));
 return points;
}
function connectedPath(part,road,vertical,width){
 // Straight axis-aligned footpath meeting both the building edge and internal road.
 const a=vertical?{x:part.y,y:part.x,w:part.h,h:part.w}:part,b=vertical?{x:road.y,y:road.x,w:road.h,h:road.w}:road;
 const left=Math.max(a.x,b.x),right=Math.min(a.x+a.w,b.x+b.w);
 if(right-left+eps<width)return null;
 const choices=[left,(left+right-width)/2,right-width];
 const lo=Math.min(a.y+a.h,b.y+b.h),hi=Math.max(a.y,b.y);
 if(hi<lo-eps)return null;
 return choices.map(x=>{const t=R(x,lo,width,Math.max(0,hi-lo));return vertical?R(t.y,t.x,t.h,t.w):t});
}
// A bounded, deterministic search. These are geometry scores, not norms.
const fractions=(v,o,keys)=>keys.filter(k=>finite(o[k])&&o[k]>0&&finite(v.deficits?.[k])).map(k=>Math.max(0,Math.min(1,1-v.deficits[k]/o[k])));
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
function goalCoverage(v,o){const f=fractions(v,o,['parking','mgn','green','kids','sport','other']);return {coverage:mean(f),knownGoals:f.length,minimum:f.length?Math.min(...f):null};}
function reserveGreen(target,used,place,maxPatches=8){
 if(!finite(target)||target<=eps)return [];
 const before=used.length;let best=[],bestArea=0;
 // Retain every best partial attempt even if finer subdivision fragments badly.
 // All patches come from the caller's checked geometry, remain inside the
 // same mask, and together never exceed the single requested green target.
 for(const n of [1,2,4,8].filter(n=>n<=maxPatches)){
  used.length=before;const patches=[];
  for(let j=0;j<n;j++){const q=place(target/n,used);if(!q)break;patches.push(q);used.push(q);}
  const a=partsArea(patches);if(a>bestArea+eps){best=patches.slice();bestArea=a;}
  if(bestArea>=target-eps)break;
 }
 // Fill only the remaining area from the best retained arrangement.
 used.length=before;used.push(...best);
 for(let i=best.length;i<maxPatches&&target-bestArea>eps;i++){
  const remaining=target-bestArea;
  let q=null;for(const value of [Math.min(remaining,target/4),Math.min(remaining,target/8)]){if(value<=eps)continue;q=place(value,used);if(q)break;}
  if(!q)break;used.push(q);best.push(q);bestArea+=size(q);
 }
 return best;
}
function bayStarts(road,vertical,width,endClear,used){
 const lo=endClear,hi=(vertical?road.h:road.w)-endClear-width,origin=vertical?road.y:road.x;
 const points=[];if(hi<lo-eps)return points;
 for(let pos=lo;pos<=hi+eps;pos+=.5)points.push(pos);
 // Include exact edges of previously placed bays or obstacles. Avoid wasting
 // sub-grid space after wide MGN bays without changing the assumed dimensions.
 points.push(hi);
 for(const q of used){const pos=(vertical?q.y+q.h:q.x+q.w)-origin;if(pos>=lo-eps&&pos<=hi+eps)points.push(Math.max(lo,Math.min(hi,pos)));}
 return Array.from(new Set(points)).sort((a,b)=>a-b);
}
function selectVariants(results,o){
 const balanced=v=>goalCoverage(v,o).coverage??0;
 const greenery=v=>mean(fractions(v,o,['green','kids','sport','other']))??0;
 const parking=v=>mean(fractions(v,o,['parking','mgn']))??0;
 const common=(a,b)=>Number(b.complete)-Number(a.complete)||b.count-a.count;
 const score=(a,b)=>common(a,b)||balanced(b)-balanced(a)||parking(b)-parking(a)||greenery(b)-greenery(a)||b.allocated.green-a.allocated.green;
 const sorted=results.slice().sort(score),best=sorted[0];if(!best)return [];
 // Protect the user's requested building count and a fully achieved result.
 // Other displayed alternatives use different objectives amongst equally
 // sized candidates, not fake "improvement" caused by fewer buildings.
 const eligible=sorted.filter(v=>v.count===best.count&&v.complete===best.complete),chosen=[best],focus=['Баланс целей'];
 for(const [label,rank] of [['Парковки и МГН',parking],['Благоустройство',greenery]]){
  const pool=eligible.filter(v=>!chosen.includes(v)).sort((a,b)=>rank(b)-rank(a)||score(a,b));
  // Do not suggest a special trade-off when metrics are exactly identical.
  const signature=v=>JSON.stringify([v.count,v.deficits]);
  const next=pool.find(v=>rank(v)>rank(best)+eps&&!chosen.some(q=>signature(q)===signature(v)));
  if(next){chosen.push(next);focus.push(label);}
 }
 for(const v of sorted){if(chosen.length>=3)break;if(!chosen.includes(v)){chosen.push(v);focus.push(v.count<best.count?'Меньше корпусов':'Другая компоновка')}}
 return chosen.map((v,i)=>({...v,variantFocus:focus[i],priority:goalCoverage(v,o)}));
}
function proposal(c,input){
 need(c?.map&&c?.geometry&&c?.limits,'Нужна проверенная карта и предельные параметры');
 const o=parse(input,c),g=c.geometry;
 const capacity=Math.max(0,Math.min(o.count,Math.floor((Math.min(g.free,g.land*o.kz/100,g.land*o.kpd/o.floors)+eps)/o.fp)));
 if(!capacity||!g.cells?.length||c.lock?.footprint!=null&&capacity<o.count)return {variants:[],reason:'По пятну, Кз/КПЗ или доступной геометрии заданные корпуса не размещаются.'};
 need(g.cells.length<=1800,'Слишком сложная геометрия для автоматического поиска.');
 const free=clip.union(...g.cells.map(r=>[r])),b=bbox(free),legal=new Map();let operations=0,probes=0;
 const fits=(p,used)=>{need(++probes<=800000,'Слишком сложная компоновка, увеличьте шаг или сократите число объектов.');if(p.w<=eps||p.h<=eps)return true;
  if(used.some(x=>overlap(p,x)>eps))return false;
  const key=[p.x,p.y,p.w,p.h].join('|');if(legal.has(key))return legal.get(key);need(++operations<=180000,'Слишком сложная геометрия, увеличьте шаг или сократите число объектов.');const ok=L.area(clip.difference(poly(p),free))<=Math.max(eps,size(p)*1e-10);legal.set(key,ok);return ok;
 };
 const results=[],seen=new Set;let stopped=false;
 const plans=[['center',false,'building'],['reverse',true,'parking'],['forward',false,'amenities'],['center',true,'building'],['reverse',false,'parking'],['forward',true,'amenities']];
 try{for(const [mode,vertical,order] of plans){
  const scanned=scan(b,vertical?o.roadWidth:o.roadLength,vertical?o.roadLength:o.roadWidth,o.step,mode);
  // Sample roads in spatially different parts of the search grid. The first
  // four valid roads preserve the original ordering, then try spaced positions.
  // Stop before exhausting the guarded operation budget on this extra work.
  const roads=[],roadKey=q=>[q.x,q.y].join('|'),roadKeys=new Set();
  const addRoad=(q)=>{const k=roadKey(q);if(!roadKeys.has(k)&&fits(q,[])){roads.push(q);roadKeys.add(k);return true}return false;};
  for(const q of scanned){addRoad(q);if(roads.length===4)break;}
  if(scanned.length>2){for(const start of [Math.floor(scanned.length/2),Math.floor(scanned.length*.8)]){
    for(let offset=0;offset<Math.min(scanned.length,80);offset++){const q=scanned[(start+offset)%scanned.length];if(addRoad(q))break;}
   }}


  // Try a few distinct confirmed positions rather than claiming global optimisation.
  let attempts=0;
  for(const road of roads){
   if(!fits(road,[]))continue;
   if(attempts++>=6)break;
   const used=[road],buildings=[],paths=[],parking=[],amenities={green:[],kids:[],sport:[],other:[]};
   const reserve=q=>{used.push(q);return q};
   function makeParking(){
    if(o.parking===null||o.parking===0||o.roadWidth+eps<o.aisle||o.roadLength<=2*o.endClear)return;
    const reserveBay=(kind,w,d)=>{let placed=false;
     for(const side of [0,1]){
      const raw=vertical?R(0,0,d,w):R(0,0,w,d);
      // Search along row in half-metre increments, no space overlap.
      for(const pos of bayStarts(road,vertical,w,o.endClear,used)){
       const q=vertical?R(side?road.x+road.w:road.x-d,road.y+pos,raw.w,raw.h):R(road.x+pos,side?road.y+road.h:road.y-d,raw.w,raw.h);
       if(fits(q,used)){parking.push({...reserve(q),kind});placed=true;break;}
      }
      if(placed)break;
     }
     return placed;
    };
    for(let i=0;i<(o.mgn??0);i++)if(!reserveBay('mgn',o.mgnWidth,o.mgnDepth))break;
    // Unplaced accessible bays cannot be replaced by ordinary spaces.
    for(let i=0;i<o.parking-(o.mgn??0);i++)if(!reserveBay('regular',o.bayWidth,o.bayDepth))break;
   }
   function findPath(parts){
    for(const part of parts){const options=connectedPath(part,road,vertical,o.pathWidth);
     for(const q of options||[])if(fits(q,[...used,...parts]))return q;}
    return null;
   }
   function makeBuildings(){
    const specs=[[o.width,o.depth,false],[o.depth,o.width,true]];
    for(const [w,h,flipped] of specs){
     for(const q of scan(b,w,h,o.step,mode)){
      if(buildings.length>=capacity)return;
      if(buildings.some(z=>L.dist(z.box,q)<o.gap-eps||overlap(z.box,q)>eps))continue;
      const parts=templateParts(o.key,q.x,q.y,w,h,o.wing,flipped);
      if(!parts.every(p=>fits(p,used)))continue;
      const path=findPath(parts);if(!path)continue; // keep a geometric approach to every generated footprint
      parts.forEach(reserve);if(size(path)>eps)paths.push({...reserve(path),kind:'building',id:buildings.length+1});
      buildings.push({box:q,parts,path,flipped});
     }
    }
   }
   function makeAmenities(){
    // Kids/sport/other remain indivisible. Green space can be distributed
    // into up to eight actual, non-overlapping patches; reserve the best
    // partial result instead of losing previously feasible green geometry.
    const place=(value,occupied)=>{for(const ratio of [1,2,.5,3,1/3,4,.25]){
      const w=Math.sqrt(value*ratio),h=value/w;
      const found=scan(b,w,h,o.step,mode).find(q=>fits(q,occupied));if(found)return found;
     }return null;};
    for(const key of ['kids','sport','green','other']){
     const value=o[key];if(value==null||value===0)continue;
     if(key==='green'){amenities.green=reserveGreen(value,used,place);continue;}
     const q=place(value,used);if(q)amenities[key]=[reserve(q)];
    }
   }
   if(order==='parking'){makeParking();makeBuildings();makeAmenities();}
   else if(order==='amenities'){makeAmenities();makeBuildings();makeParking();}
   else{makeBuildings();makeParking();makeAmenities();}
   if(!buildings.length||c.lock?.footprint!=null&&buildings.length!==o.count)continue;
   const mgnPlaced=parking.filter(p=>p.kind==='mgn').length,footprint=partsArea(buildings.flatMap(x=>x.parts)),gross=footprint*o.floors,usedArea=partsArea(used),
    allocated=Object.fromEntries(Object.entries(amenities).map(([k,a])=>[k,partsArea(a)]));
   const deficits={parking:o.parking===null?null:Math.max(0,o.parking-parking.length),mgn:o.mgn===null?null:Math.max(0,o.mgn-mgnPlaced),...Object.fromEntries(['green','kids','sport','other'].map(k=>[k,o[k]===null?null:Math.max(0,o[k]-allocated[k])]))};
   const lockParkingDeficit=c.lock?.parking!=null&&parking.length<c.lock.surface; // do not assert fulfilment of locked total above/below ground
   const complete=Object.values(deficits).every(v=>v!==null&&v<=eps)&&buildings.length===o.count&&!lockParkingDeficit;
   const key=JSON.stringify([road,buildings.map(x=>x.parts),parking,amenities]);if(seen.has(key))continue;seen.add(key);
   const v={road,vertical,buildings,paths,parking,amenities,allocated,deficits,count:buildings.length,requested:o.count,footprint,gross,kz:footprint/g.land*100,kpd:gross/g.land,usedArea,freeArea:g.free,unused:Math.max(0,g.free-usedArea),mgnPlaced,lockParkingDeficit,complete,order};
   // Additional outputs are conditional proposal-only TEP. Never mutate the existing scenario.
   v.sold=o.eff==null?null:gross*o.eff/100;v.apartments=v.sold==null||o.avg==null?null:Math.floor(v.sold/o.avg);v.people=v.apartments==null||o.people==null?null:Math.ceil(v.apartments*o.people);v.commercial=o.commercial==null?null:gross*o.commercial/100;
   if(c.project&&v.sold!=null&&v.apartments!=null&&v.people!=null&&M)try{
    const mv=M.normalize({land:g.land,footprint:v.footprint,gfa:v.gross,area:v.sold,sales:v.sold,apartments:v.apartments,population:v.people,commercial:v.commercial});
    const calc=M.calc(mv,{...M.options(c.project),popMode:'project',reduction:'none'});
    v.core={total:calc.total??null,long:calc.l??null,short:calc.g??null,kind:calc.kind||'all',doo:calc.doo??null,school:calc.school??null,sourceError:calc.parcelNormError72??null,kids:calc.kids??null,sport:calc.sport??null,green40:calc.green40??null,vegetation:calc.vegetation??null,conditional:!!calc.conditional};
   }catch(_e){v.core=null;}
   results.push(v);
  }
 }
 }catch(e){
  // A candidate under construction is never returned. Retain only fully
  // checked candidates if the optional bounded search reaches its guard.
  if(!results.length||!/слишком сложная компоновка|слишком много позиций|слишком сложная геометрия/i.test(e.message))throw e;
  stopped=true;
 }
 return {variants:selectVariants(results,o),candidateCount:results.length,searchStopped:stopped,reason:results.length?'':'Сетка не нашла корпус с непересекающимся внутренним подходом. Это не доказательство невозможности.',o,stamp:c.stamp,lock:c.lock};
}
const defaultInput={template:'section',width:15,depth:27,wing:14,count:4,floors:6,gap:12,step:5,roadWidth:6,roadLength:55,pathWidth:1.8,bayWidth:2.5,bayDepth:5,aisle:6,endClear:4,mgnWidth:3.6,mgnDepth:6,parking:'',mgn:'',green:'',kids:'',sport:'',other:'',eff:'',avg:'',people:'',commercial:'',proof:'',confirmed:false};
const demoInput={...defaultInput,width:12,depth:20,count:3,floors:4,gap:5,roadLength:55,parking:12,mgn:1,green:450,kids:120,sport:100,other:0,eff:70,avg:48,people:2,commercial:5,proof:'Учебный пример. Размеры условные, не нормативные.',confirmed:true};
function demo(){
 const p={cad:'69:99:9999999:999999999987',source:'Синтетический учебный контур, не нормативный документ',origin:null,region:'tver',polys:[[L.rect(0,0,120,100),L.rect(93,70,12,15)]],zones:[{name:'Учебный запрет',kind:'zouit',mode:'foot',polys:[[L.rect(0,0,15,100)]]}],opt:{...G.defaults,setback:3,kz:25,limit:10}};
 return {map:p,geometry:G.geometry(p),limits:{kz:25,kpd:1.5,floors:7},stamp:'Учебная схема',table:[]};
}
function svg(c,v){
 const b=bbox(c.map.polys),s=Math.min(560/(b.r-b.x||1),340/(b.t-b.y||1)),ox=(600-(b.r-b.x)*s)/2,oy=(380-(b.t-b.y)*s)/2;
 const xy=p=>[(p[0]-b.x)*s+ox,380-oy-(p[1]-b.y)*s].map(x=>x.toFixed(2)).join(',');
 const path=ps=>ps.map(p=>p.map(a=>'M'+a.map(xy).join('L')+'Z').join('')).join('');
 const stroke=(r,fill,label,border='#213b4d')=>'<path d="'+path([poly(r)])+'" fill="'+fill+'" stroke="'+border+'" stroke-width=".8"><title>'+esc(label)+'</title></path>';
 const col={green:'#81a965',kids:'#ebbb59',sport:'#8eb0cf',other:'#c4b8aa'};
 return '<svg class="layout77-svg" viewBox="0 0 600 395" role="img" aria-label="Предварительная схема корпусов, парковки и благоустройства"><path d="'+path(c.map.polys)+'" fill="#e1e2e4" stroke="#525d6e" fill-rule="evenodd"/><path d="'+path(c.geometry.cells.map(q=>[q]))+'" fill="#e9f2da" stroke="#e9f2da" stroke-width=".2"/>'+
 stroke(v.road,'#68747b','Внутренний проезд — без подтверждённого внешнего въезда')+
 v.paths.map((r,i)=>stroke(r,'#b4c3cd','Пешеходный подход к корпусу '+r.id)).join('')+
 v.parking.map((r,i)=>stroke(r,r.kind==='mgn'?'#215aa0':'#39475b',(r.kind==='mgn'?'Место МГН ':'Место ')+(i+1),'#fff')).join('')+
 Object.entries(v.amenities).flatMap(([k,rs])=>rs.map(r=>stroke(r,col[k],({green:'Озеленение',kids:'Детская площадка',sport:'Спортивная площадка',other:'Прочее'})[k]))).join('')+
 v.buildings.map((z,i)=>z.parts.map(r=>stroke(r,'#73151b','Корпус '+(i+1),'#44121a')).join('')).join('')+
 '<text x="12" y="389" font-size="12" fill="#423c38">Предварительно · '+esc(c.map.cad)+' · условный внутренний проезд</text></svg>';
}
function svgExport(c,res,index){
 need(Number.isInteger(index)&&res?.variants?.[index],'Выберите эскиз.');
 const v=res.variants[index],clean=x=>String(x??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'');
 const metadata={purpose:'NG-TEP 0.77 preliminary test-fit',status:'UNVERIFIED; not a regulatory approval or construction plan',variant:index+1,cad:c.map.cad,source:clean(c.map.source),dimensionsSource:clean(res.o.proof),coordinates:'Diagram viewport only. Not a georeferenced CAD/vector. For original local coordinates see CSV.',kz:v.kz,kpd:v.kpd,footprint:v.footprint,parkingCount:v.parking.length};
 return svg(c,v).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace('><path','><title>Новый город ТЭП · предварительный эскиз '+(index+1)+'</title><desc>Условная схема; внешний въезд, нормативы, проезды пожарной техники и геодезическая привязка не подтверждены.</desc><metadata>'+esc(JSON.stringify(metadata))+'</metadata><path');
}
function report(c,res,index){
 need(Number.isInteger(index)&&res?.variants?.[index],'Выберите эскиз.');
 const v=res.variants[index];
 return '<section><header><b>НОВЫЙ ГОРОД · ТЭП</b><strong>АЛЬФА-ВЕРСИЯ</strong><span>Эскиз 0.77</span></header><h1>Предварительная схема застройки № '+(index+1)+'</h1><p>Кадастровый номер: '+esc(c.map.cad)+' · Источник геометрии: '+esc(c.map.source)+'</p><p><b>Основание размерных допущений:</b> '+esc(res.o.proof)+'</p><p>Эскиз не является подтверждением градостроительного соответствия. Внешний въезд, пожарные проезды, МГН, инсоляция, разрывы, высота, рельеф, ЗОУИТ площадок и фактическая обеспеченность не проверены. Места в подземной части не размещены.</p>'+svgExport(c,res,index)+legend+table(v,res.o)+'<p>Показатели не применены к рабочему проекту, нагрузкам и финансовой модели. Схема ориентировочная, без геодезической привязки.</p></section>';
}
function table(v,o){
 const rows=[['Корпуса',v.count+' / '+v.requested,'шт.'],['Пятно зданий',v.footprint,'м²'],['Надземная площадь (условно)',v.gross,'м²'],['Кз / лимит',fmt(v.kz)+' / '+fmt(o.kz),'%'],['КПЗ / лимит',fmt(v.kpd)+' / '+fmt(o.kpd),''],['Наземные места',fmt(v.parking.length)+' / '+fmt(o.parking),'шт.'],['Из них МГН',fmt(v.mgnPlaced)+' / '+fmt(o.mgn),'шт.'],['Дорога + подходы',size(v.road)+partsArea(v.paths),'м²'],['Озеленение',fmt(v.allocated.green)+' / '+fmt(o.green),'м²'],['Детская площадка',fmt(v.allocated.kids)+' / '+fmt(o.kids),'м²'],['Спортивная площадка',fmt(v.allocated.sport)+' / '+fmt(o.sport),'м²'],['Прочая площадка',fmt(v.allocated.other)+' / '+fmt(o.other),'м²'],['Не занято из консервативного доступного контура',v.unused,'м²'],['Площадь квартир (условно)',v.sold,'м²'],['Квартиры (условно)',v.apartments,'шт.'],['Жители (условно)',v.people,'чел.'],['Нежилые площади (условно)',v.commercial,'м²']];
 return '<div class="layout77-scroll"><table><thead><tr><th>Показатель</th><th>Результат / цель (если задана)</th><th>Ед.</th></tr></thead><tbody>'+rows.map(([k,a,u])=>'<tr><th>'+esc(k)+'</th><td>'+esc(typeof a==='string'?a:fmt(a))+'</td><td>'+esc(u)+'</td></tr>').join('')+'</tbody></table></div>';
}
const labels={template:'Тип корпуса',width:'Ширина, м',depth:'Длина, м',wing:'Крыло П-корпуса, м',count:'Цель — корпусов',floors:'Этажей',gap:'Интервал корпусов, м',step:'Шаг поиска, м',roadWidth:'Внутренний проезд, ширина, м',roadLength:'Внутренний проезд, длина, м',pathWidth:'Пешеходный подход, ширина, м',parking:'Цель наземных мест, шт.',mgn:'Из них МГН, шт.',bayWidth:'Обычное м/м, ширина, м',bayDepth:'Обычное м/м, длина, м',mgnWidth:'МГН, ширина, м',mgnDepth:'МГН, длина, м',aisle:'Нужная ширина проезда к м/м, м',endClear:'Свободный конец ряда, м',green:'Озеленение, м²',kids:'Детская площадка, м²',sport:'Спортивная площадка, м²',other:'Прочая площадка / резерв, м²',eff:'Доля площади квартир от надземной, %',avg:'Средняя площадь квартиры, м²',people:'Жителей на квартиру',commercial:'Доля нежилых площадей от надземной, %'};
const field=k=>'<label>'+esc(labels[k])+'<input type="text" inputmode="decimal" data-l77="'+k+'" value="'+esc(defaultInput[k])+'" placeholder="Не задано"></label>';
const colors=[['#73151b','Корпус'],['#68747b','Внутренний проезд'],['#b4c3cd','Подход'],['#39475b','Парковка'],['#215aa0','МГН'],['#81a965','Озеленение'],['#ebbb59','Детская'],['#8eb0cf','Спортивная'],['#c4b8aa','Прочая']];
const legend='<div class="layout77-legend">'+colors.map(([c,t])=>'<span><i style="background:'+c+'"></i>'+t+'</span>').join('')+'</div>';
function display(res,c,educational=false){
 const o=res.o||defaultInput;
 return (educational?'<p class="layout77-warn">УЧЕБНЫЕ ДАННЫЕ. Не материал проекта.</p>':'')+legend+res.variants.map((v,i)=>{
  const missing=Object.entries(v.deficits).filter(([,x])=>x===null).map(([k])=>labels[k]||k);
  const deficit=Object.entries(v.deficits).filter(([,x])=>finite(x)&&x>eps).map(([k,x])=>(labels[k]||k)+': не размещено '+fmt(x));
  return '<article class="layout77-scheme"><h3>Вариант '+(i+1)+' · '+v.count+' корпусов, '+v.parking.length+' наземных мест</h3>'+svg(c,v)+'<p class="layout77-warn">'+(v.complete?'Введённые геометрические цели размещены. Нормативы и внешний доступ не проверены.':'Схема неполная; не является допустимым вариантом по всем параметрам.')+(v.lockParkingDeficit?' Не размещена зафиксированная наземная вместимость.':'')+'</p>'+
   (missing.length?'<p><b>Не задано:</b> '+esc(missing.join('; '))+'</p>':'')+(deficit.length?'<p><b>Геометрический дефицит:</b> '+esc(deficit.join('; '))+'</p>':'')+table(v,o)+
   (!educational?'<div class="layout77-actions"><button type="button" data-l77svg="'+i+'">Скачать SVG эскиза</button><button type="button" data-l77pdf="'+i+'">Печать эскиза</button></div>':'')+(v.core?'<details><summary>Ориентировочная потребность по общему ядру ТЭП</summary><p>Жилая парковка'+(v.core.kind==='long'?' (только длительное хранение, гостевые не учтены)':'')+': '+fmt(v.core.total)+' м/м (длительные '+fmt(v.core.long)+', гостевые '+fmt(v.core.short)+'); площадки: детские '+fmt(v.core.kids)+' м², спорт '+fmt(v.core.sport)+' м²; зеленые площади из разных баз: '+fmt(v.core.green40)+' / '+fmt(v.core.vegetation)+' м² (не складываются). '+(v.core.conditional?'Применимость условна. ':'')+'ДОО: '+fmt(v.core.doo)+' мест; школа: '+fmt(v.core.school)+' мест. Коммерческие места и фактическая обеспеченность не проверены. '+(v.core.sourceError?esc(v.core.sourceError)+'. ':'')+'Геометрическая цель ввода не заменена этой оценкой.</p></details>':'')+'</article>';
 }).join('')+
 '<p class="layout77-note">Метод: дискретный поиск ограниченного числа положений; шаг влияет на результат. Все предложенные объекты — в консервативном контуре допустимого пятна без ЗОУИТ/отступов по сверенной карте, без взаимного наложения площадей. Пешеходная полоска связывает корпус только с внутренним проездом. Въезд с улицы, повороты и радиусы, пожарные пути, доступ МГН, разрывы, высота, инсоляция, рельеф, охранные режимы отдельных площадок и соответствие нормативам не подтверждены. Места 90° с общей полосой проезда — эскиз. Подземные/встроенные места не посчитаны геометрически. Результаты не применены к ТЭП, сетям, экономике или реестру.</p>'+
 (res.searchStopped?'<p class="layout77-warn">Достигнут предел поиска; показаны только полностью проверенные найденные геометрии, результат не оптимален гарантированно.</p>':'')+(res.o?.proof?'<p>Источник размеров: '+esc(res.o.proof)+'</p>':'')+(res.lock?.parking!=null?'<p>Фиксация: всего на ЗУ '+fmt(res.lock.parking)+', наземные '+fmt(res.lock.surface)+'. Остальные места данным поиском не размещаются.</p>':'');
}
function csv(c,res){
 const a=[['Предварительный Test-fit; схема НЕ нормативная, НЕ ПД/РД'],['КН',c.map.cad],['Источник геометрии',c.map.source],['СК',c.map.origin?'Локальная проекция WGS84 (метры, независимая привязка требуется)':c.map.geo60?.targetCrs||c.map.egrnCrs66||c.map.cad48?.crs||'Сохранённая карта, метры'],['Основание',res.o.proof],['Вариант','Элемент','Номер','X','Y','Ширина, м','Длина, м','Площадь, м²']];
 for(const [i,v] of res.variants.entries()){
  const put=(key,rs)=>rs.forEach((r,j)=>a.push([i+1,key,j+1,r.x,r.y,r.w,r.h,size(r)]));
  put('Внутренний проезд',[v.road]);put('Пешеходный подход',v.paths);v.buildings.forEach((z,j)=>put('Корпус '+(j+1),z.parts));for(const p of ['regular','mgn'])put('Парковка '+p,v.parking.filter(q=>q.kind===p));for(const [k,rs] of Object.entries(v.amenities))put(labels[k],rs);
 }
 const q=x=>'"'+String(typeof x==='string'&&/^[\s\uFEFF\u200B]*[=+\-@]|^[\t\r\n]/u.test(x)?"'"+x:x??'').replace(/"/g,'""')+'"';return '\ufeff'+a.map(r=>r.map(q).join(';')).join('\r\n');
}
function attach(host,project,getLand){
 if(!host||host.querySelector('[data-l77status]'))return;
 host.classList.add('layout77');
 host.innerHTML='<details><summary><strong>Тестовая посадка квартала и благоустройства · 0.77 (эскиз)</strong></summary><p>Выберите тип корпуса. Предлагает до 3 схем с геометрией внутреннего проезда, машино-мест, подходов и отдельных площадок. Ничего не меняет в проекте. Сначала нужны сверенная карта и источник ограничений.</p><p data-l77status role="status"></p><div class="layout77-actions"><button data-l77demo type="button">Показать учебный пример</button><button data-l77copy type="button">Взять известные цели из концепции</button></div>'+
 '<div class="layout77-grid"><label>Тип корпуса<select data-l77="template">'+Object.entries(templates).map(([k,v])=>'<option value="'+k+'">'+esc(v.label)+'</option>').join('')+'</select></label>'+['width','depth','wing','count','floors','gap','step'].map(field).join('')+'</div><p data-l77ref class="layout77-note"></p>'+
 '<details><summary>Внутренний проезд, проходы и парковка</summary><p>Размеры — только редактируемые стартовые гипотезы; каталог 3, гл. 7, печ. стр. 71–78 (PDF 72–79). Не соответствие СП. Геометрия 90°; общий проезд является и полосой движения к местам. Внешняя улица и разворот не проверяются.</p><div class="layout77-grid">'+['roadWidth','roadLength','pathWidth','parking','mgn','bayWidth','bayDepth','mgnWidth','mgnDepth','aisle','endClear'].map(field).join('')+'</div></details>'+
 '<details><summary>Цели благоустройства и условные ТЭП</summary><p>Пусто — нет данных, ноль — явно не требуется. Площадки размещаются отдельными непересекающимися контурами; нормативные нормы обеспеченности проверяются отдельно. Площадь квартир/квартирография — условные оценки по введённым допущениям.</p><div class="layout77-grid">'+['green','kids','sport','other','eff','avg','people','commercial'].map(field).join('')+'</div></details>'+
 '<label>Основание размеров и интервала, включая причину выбора шаблона (документ / пункт / условие)<textarea data-l77="proof" rows="2" maxlength="700" placeholder="Например, эскиз архитектора / документ ограничений"></textarea></label><p><label><input type="checkbox" data-l77="confirmed"> Я сверил исходный контур, применимые ограничения или явно задал эскизные допущения. Это не нормативное подтверждение.</label></p>'+
 '<div class="layout77-actions"><button type="button" class="primary" data-l77run>Построить 3 эскиза</button><button data-l77export type="button" disabled>Скачать CSV эскизов</button></div><div data-l77result></div></details>';
 const status=host.querySelector('[data-l77status]'),result=host.querySelector('[data-l77result]'),ref=host.querySelector('[data-l77ref]'),exp=host.querySelector('[data-l77export]');let latest=null;
 const fieldAt=k=>host.querySelector('[data-l77="'+k+'"]'),get=()=>Object.fromEntries(Array.from(host.querySelectorAll('[data-l77]')).map(x=>[x.dataset.l77,x.type==='checkbox'?x.checked:x.value]));
 const current=()=>{need(typeof state==='undefined'||state===project,'Проект изменился. Откройте раздел заново.');return context(project,getLand())};
 const clear=t=>{latest=null;exp.disabled=true;result.innerHTML='';status.textContent=t};
 const template=()=>{const t=templates[fieldAt('template').value];ref.textContent=t.ref+' · Размеры предлагаются как редактируемый прототип.';fieldAt('wing').disabled=t.wing==null;};
 fieldAt('template').onchange=()=>{const t=templates[fieldAt('template').value];for(const k of ['width','depth','wing'])if(t[k]!=null)fieldAt(k).value=String(t[k]);template();clear('Тип изменён; проверьте параметры.')};template();
 host.addEventListener('input',()=>{if(latest)clear('Данные изменились, повторите поиск.')});
 try{const c=current();status.textContent='Готово: '+c.map.cad+' · консервативно доступно '+fmt(c.geometry.free)+' м² · Кз ≤ '+fmt(c.limits.kz)+' % · КПЗ ≤ '+fmt(c.limits.kpd);if(c.lock?.surface!=null)fieldAt('parking').value=String(c.lock.surface)}catch(e){status.textContent=e.message}
 host.querySelector('[data-l77demo]').onclick=()=>{try{const c=demo(),r=proposal(c,demoInput);clear('Учебный режим. Проект не изменён.');result.innerHTML=r.variants.length?display(r,c,true):'<p>'+esc(r.reason)+'</p>'}catch(e){clear(e.message)}};
 host.querySelector('[data-l77copy]').onclick=()=>{try{
  const d=root.PlanningEngine.study(project),q=d.z?.rows?.[d.idx];
  need(d.concept&&q&&!q.error,'Сначала рассчитайте и выберите концепцию участка.');
  const c=current(),rest=finite(q.rest)&&finite(q.utility)?q.rest+q.utility:null;
  for(const [k,v] of Object.entries({parking:c.lock?.surface??q.surface,green:q.greenArea,kids:q.kids,sport:q.sport,other:rest}))fieldAt(k).value=finite(v)?String(v):'';
  clear('Перенесены только известные ориентиры выбранной концепции. Перепроверьте потребности после изменения застройки, и отдельно места МГН, вводы и прочие резервы.');
 }catch(e){clear(e.message)}};
 host.querySelector('[data-l77run]').onclick=()=>{try{
  const c=current(),input=get(),r=proposal(c,input);clear(r.variants.length?'Найдено схем: '+r.variants.length+' · статус всех — предварительные эскизы, не нормативное соответствие.':r.reason);
  if(r.variants.length){result.innerHTML=display(r,c);latest={c,input,r};exp.disabled=false;}
 }catch(e){clear(e.message)}};
 const validLatest=()=>{need(latest&&current().stamp===latest.c.stamp&&JSON.stringify(get())===JSON.stringify(latest.input),'Результат устарел, повторите расчёт');return latest};
 result.addEventListener('click',ev=>{const btn=ev.target.closest('button[data-l77svg],button[data-l77pdf]');if(!btn)return;try{const t=validLatest();if(btn.hasAttribute('data-l77svg')){const i=Number(btn.dataset.l77svg),url=URL.createObjectURL(new Blob([svgExport(t.c,t.r,i)],{type:'image/svg+xml;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='NG_test_fit_77_V'+(i+1)+'_UNVERIFIED.svg';host.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}else{need(root.Studio?.paper,'Печатный модуль недоступен');root.Studio.paper(report(t.c,t.r,Number(btn.dataset.l77pdf)),'');}}catch(e){clear(e.message)}});
 exp.onclick=()=>{try{validLatest();
  const url=URL.createObjectURL(new Blob([csv(latest.c,latest.r)],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='NG_test_fit_77_preview.csv';host.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
 }catch(e){clear(e.message)}};
}
const api={templates,context,parse,templateParts,proposal,svg,svgExport,report,attach,csv,demo,demoInput,defaultInput,overlap,connectedPath,scan,goalCoverage,reserveGreen,bayStarts,selectVariants};
if(node)module.exports=api;else root.Layout77=api;
})(globalThis);
