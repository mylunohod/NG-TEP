(function(root){
const M=typeof module==='object'?require('./model.js'):root.Model,R=typeof module==='object'?require('./regional.js'):root.Regional;
const D=typeof module==='object'?require('./land-doc-engine.js'):null;
const Locks=()=>typeof module==='object'?require('./locks71.js'):root.Locks71;
const docs=()=>D||root.LandDocs;
const n=x=>{const a=M.n(x);return M.known(a)?a:null};
const div=(a,b,m=1)=>a!=null&&b>0?a/b*m:null, mul=(...a)=>a.every(x=>x!=null)?a.reduce((p,x)=>p*x,1):null;
const cases=[{name:'Консервативный',kz:22,floors:7,eff:70,avg:52,comm:5,people:1.9,under:0},{name:'Базовый',kz:28,floors:10,eff:74,avg:48,comm:5,people:2,under:30},{name:'Интенсивный',kz:34,floors:14,eff:77,avg:44,comm:7,people:2.1,under:60}];
// PZZ Tver №71, text edition 25.04.2025, section Ж5, p. 4.2.1, PDF p.158.
const tverZh5Table='9 эт.: Кз 38%, КПЗ 3.42; 10 эт.: Кз 30%, КПЗ 3; 11 эт.: Кз 25%, КПЗ 2.75; 12 эт.: Кз 23%, КПЗ 2.76; 13 эт.: Кз 23%, КПЗ 2.99; 14 эт.: Кз 23%, КПЗ 3.22; 15 эт.: Кз 23%, КПЗ 3.45; 16 эт.: Кз 15%, КПЗ 2.4; 17 эт.: Кз 15%, КПЗ 2.55';
const tverZh5Source='ПЗЗ Твери №71 · ред. 25.04.2025 · Ж5, п. 4.2.1, стр. 158 · предварительно, актуальность и зона требуют сверки';
const isZh5=v=>/^(?:Ж5|Ж-5|многоэтажной жилой застройки до 17 этажей \(Ж5\))$/iu.test(String(v??'').trim());
function autoCases(site={}){
 if(site.caseMode67==='manual')return false;
 if(site.caseMode67==='auto'||!site.cases)return true;
 return site.cases.length===cases.length&&site.cases.every((x,i)=>Object.keys(cases[i]).every(k=>String(x[k])===String(cases[i][k])));
}
function editCase(s,index,key,value){
 const p=s.planning??={};p.site??={};
 const site=p.site;
 if(!site.demo&&autoCases(site)){const c=study(s).site.cases||cases;site.cases=JSON.parse(JSON.stringify(c));}
 site.cases??=JSON.parse(JSON.stringify(cases));site.caseMode67='manual';
 if(!site.cases[index]||!Object.hasOwn(cases[0],key)||key==='name')throw Error('Неизвестный параметр сценария');
 site.cases[index][key]=value;
 return site.cases;
}

function concepts(s,p={}){
 const local=M.options(s)._norm72;if(local&&/регламент не установлен/i.test(local.basis.regStatus))return {error:'Градостроительный регламент не установлен. Нормы обеспеченности из документа участка не подтверждают вместимость; автоматический подбор не выполнен.'};
const table=docs()?.floorLimits(p.floorTable)||[];
if(p.regStatus===docs()?.NOT_SET&&p.regStatus)return {error:p.regStatus+' по принятому ГПЗУ. Сначала подтвердите порядок использования участка. Автоматический расчёт вместимости не выполнен.'};
if(p.floorTable&&!table.length)return {error:'Таблица Кз / КПЗ не прошла проверку. Сверьте строки с оригиналом.'};
for(const k of ['dooRate55','schoolRate55'])if(String(p[k]??'').trim()&&(!(n(p[k])>0)||n(p[k])>1000))return {error:'Проверьте потребность в местах: удельный показатель должен быть больше 0 и не выше 1000 на 1000 жителей.'};
const land=n(p.land);if(!(land>0))return {error:'Введите площадь земельного участка.'};
const ls=Locks().status(s,land),lock=ls.lock;if(ls.error)return {error:ls.error};
const exclusion=n(p.excluded)??0,usable=land-exclusion,roads=n(p.roads),green=n(p.green),reserve=n(p.reserve),per=n(p.perPlace),userKpd=n(p.kpd),userKz=n(p.kz),maxFloors=n(p.floors),maxDens=n(p.density),parkOverride=n(p.parkPerFlat),publicPark=n(p.publicPark),parkCap=n(p.parkCap);
if([roads,green,userKz].some(x=>x!==null&&x>100))return {error:'Процент территории должен быть в диапазоне 0–100.'};
if(Object.keys(p).some(key=>['land','excluded','roads','green','reserve','perPlace','kpd','kz','floors','density','parkPerFlat','publicPark','parkCap'].includes(key)&&String(p[key]??'').trim()!==''&&n(p[key])===null)||[maxFloors,parkCap,publicPark].some(x=>x!==null&&!Number.isSafeInteger(x)))return {error:'Проверьте значения. Этажность и число мест должны быть целыми.'};
if(parkOverride===0)return {error:'Нулевой коэффициент парковок жилья недопустим. Очистите поле для регионального расчёта или укажите положительное значение.'};
if(p.balance24&&!(n(p.commPer24)>0))return {error:'Задайте положительную площадь коммерции на одно место.'};
if(per===0)return {error:'Площадь наземного места с проездами должна быть больше нуля.'};
if(usable<=0)return {error:'Исключаемая площадь должна быть меньше общей площади ЗУ.'};
if(lock?.parking!=null&&(!p.balance24||[roads,green,reserve,per].some(x=>x==null)))return {error:'Для фиксированной вместимости нужен полный баланс ЗУ и площадь наземного места. Потребность нельзя принять как вместимость.'};
let rows=(p.cases||cases).map((raw,i)=>{
const c={...cases[i],...raw},kz=n(c.kz),floors=n(c.floors),eff=n(c.eff),avg=n(c.avg),comm=n(c.comm),people=n(c.people),under=n(c.under);
if([kz,floors,eff,avg,comm,people,under].some(x=>x===null)||!kz||kz>100||!floors||!Number.isInteger(floors)||!eff||eff>100||!avg||comm>100||eff+comm>100||!people||under>100)return {name:c.name,error:'Проверьте параметры: доли 0–100%, жильё + коммерция ≤100%, этажи — целое.'};
const fl=Math.min(floors,maxFloors??Infinity);
const row=table.find(x=>x.floor===fl);
if(table.length&&(fl!==floors||!row))return {name:c.name,error:'Нет строки Кз / КПЗ для '+floors+' эт. или превышена подтверждённая этажность. Выберите допустимую этажность с точным совпадением.',floor:floors};
const maxKz=row?Math.min(row.kz,userKz??Infinity):userKz,maxKpd=row?Math.min(row.kpd,userKpd??Infinity):userKpd;
const allowedFp=Math.min(usable,maxKz===null?Infinity:land*maxKz/100,n(p.maxFootprint)??Infinity);
if(lock?.footprint!=null&&lock.footprint>allowedFp+1e-8)return {name:c.name,error:'Фиксированное пятно '+lock.footprint+' м² превышает известное ограничение '+Math.max(0,allowedFp).toFixed(2)+' м². Вариант не допускается.'};
let fp=lock?.footprint??Math.min(usable*kz/100,maxKz===null?Infinity:land*maxKz/100,n(p.maxFootprint)??Infinity),gfaCap=Math.min(fp*fl,maxKpd===null?Infinity:land*maxKpd);
if(lock?.footprint!=null&&gfaCap+1e-8<lock.footprint)return {name:c.name,error:'КПЗ не позволяет сохранить даже фиксированное пятно. Вариант не допускается.'};
if(fl<1)return {name:c.name,error:'Нет допустимой этажности'};
const capacity=gfaCap*eff/100/avg;const top=Math.max(0,Math.floor(capacity+Math.min(1e-8,Number.EPSILON*4*capacity)));
if(!Number.isSafeInteger(top)||top>=Number.MAX_SAFE_INTEGER)return {name:c.name,error:'Превышена точность расчёта. Проверьте масштаб исходных значений.'};
function evaluate(q){
let area=q*avg,gfa=area*100/eff,commercial=gfa*comm/100,pop=M.ceil(q*people),v={area,apartments:q,population:pop,land,commercial,gfa,floors:fl,footprint:lock?.footprint??gfa/fl},o=M.options(s,{...s.opt,popMode:'project',reduction:'none'}),z=q?M.calc(v,o):{total:0,pop:0,doo:0,school:0,l:0,g:0},manualPark=parkOverride===null?null:M.ceil(q*parkOverride),housingPark=z.total==null?null:Math.max(z.total,manualPark??0);
const com=p.balance24&&n(p.commPer24)>0?Math.max(publicPark??0,M.ceil(commercial/n(p.commPer24))):publicPark;
let parking=housingPark===null||com===null?null:Math.max(housingPark+com,n(p.minPark52)??0),underground=housingPark===null?null:Math.min(Math.floor(housingPark*under/100),R.tver(o)?z.l:housingPark),surface=parking===null?null:parking-underground;
if(lock?.parking!=null&&parking!=null){
 underground=Math.min(lock.parking-lock.surface,housingPark,R.tver(o)?z.l??0:housingPark);
 surface=parking-underground;
}
let dwellingPop=Math.max(z.pop??0,pop),greenArea=green===null?null:Math.max(n(p.minGreen52)??0,land*green/100,p.balance24?z.vegetation??0:0),roadArea=roads===null?null:land*roads/100,parkingArea=surface===null||per===null?null:(lock?.parking!=null?lock.surface:surface)*per,kids=p.balance24?(q===0?0:z.kids??null):null,sport=p.balance24?(q===0?0:z.sport??null):null,rest=p.balance24?(q===0?0:z.rest??null):null,utility=p.balance24?(q===0?0:z.utility??null):null,
used=[v.footprint,greenArea,roadArea,parkingArea,reserve].every(x=>x!==null)?v.footprint+greenArea+roadArea+parkingArea+reserve+(kids??0)+(sport??0)+(rest??0)+(utility??0):null;
return {...(lock?{locks71:{footprint:lock.footprint,parking:lock.parking,surface:lock.surface,surfaceAssumed:lock.surfaceAssumed}}:{}),extraPark52:parking==null?null:parking-housingPark-com,fl,kids,sport,rest,utility,publicPark:com,long:z.l,short:z.g,normHousingPark:z.total??null,manualPark,extraHousing:manualPark==null||z.total==null?null:Math.max(0,manualPark-z.total),manualPublic:publicPark,calculatedPublic:p.balance24?M.ceil(commercial/n(p.commPer24)):null,ceilingKz:fp/land*100,ceilingKpd:gfaCap/land,q,area,gfa,commercial,pop:dwellingPop,normPop:z.pop,forecastPop:pop,footprint:v.footprint,kpd:gfa/land,kz:v.footprint/land*100,parking,housingPark,underground,surface,parkingArea,greenArea,roadArea,used,remaining:used===null?null:usable-used,doo:n(p.dooRate55)>0?Math.max(z.doo??0,M.ceil(dwellingPop*n(p.dooRate55)/1000)):z.doo,school:n(p.schoolRate55)>0?Math.max(z.school??0,M.ceil(dwellingPop*n(p.schoolRate55)/1000)):z.school,dooRate55:n(p.dooRate55),schoolRate55:n(p.schoolRate55),normConditional:!!z.conditional,vegetationHighRise:!!z.vegetationHighRise,parcelNorm72:z.parcelNorm72??null,parcelNormError72:z.parcelNormError72??null,parkingKind:z.kind||'all'};
}
const capName=maxKpd!=null&&land*maxKpd<=fp*fl?'КПЗ':n(p.maxFootprint)!==null&&fp===n(p.maxFootprint)?'Границы пятна по карте':maxKz!=null&&land*maxKz/100<=usable*kz/100?'КЗ и этажность':'Пятно и этажность сценария';
const constraints=[{name:lock?.footprint!=null?'Фиксированное пятно и этажность':capName,max:top}];
const bound=(name,fn)=>{if(fn(evaluate(0))===false){constraints.push({name,max:0});return}if(fn(evaluate(Math.max(1,top)))===null)return;let lo=0,hi=top+1;while(lo+1<hi){const mid=Math.floor((lo+hi)/2);if(fn(evaluate(mid)))lo=mid;else hi=mid;}constraints.push({name,max:lo});};
if(maxDens!==null)bound('Плотность',r=>r.pop<=maxDens*land/10000);
if(parkCap!==null)bound('Вместимость парковки',r=>r.parking===null?null:r.parking<=parkCap);
// Fixed onsite capacity is checked after sizing; do not silently reduce the selected scenario's apartment count to hide a parking deficit.
bound('Баланс полезной площади',r=>r.used===null?null:r.used<=usable);
const q=Math.min(...constraints.map(x=>x.max)),result=evaluate(q);
if(lock?.footprint!=null&&(q<=0||result.gfa+1e-8<lock.footprint||result.remaining!=null&&result.remaining< -1e-8))return {name:c.name,error:'Не получается сохранить фиксированное пятно и разместить ненулевой вариант в известных ограничениях. Измените другие исходные параметры, а не пятно.'};
if(lock?.parking!=null&&result.parking!=null&&result.parkingKind!=='long'&&(result.parking>lock.parking||result.surface>lock.surface)){
 const overall=Math.max(0,result.parking-lock.parking),ground=Math.max(0,result.surface-lock.surface);
 return {name:c.name,error:'На ЗУ зафиксировано '+lock.parking+' м/м; расчётная потребность '+result.parking+' м/м. '+(overall?'Дефицит '+overall+' м/м. ':'')+(ground&&ground!==overall?'Дефицит наземных '+ground+' м/м. ':'')+'Вариант не допускается; внеучастковые места не засчитываются.',locks71:result.locks71,parkingDemand71:result.parking,parkingDeficit71:overall,surfaceDeficit71:ground};
}
if(lock?.parking!=null&&(q<=0||result.parking===null||result.surface===null||result.remaining===null||result.remaining< -1e-8||result.parkingKind==='long'))return {name:c.name,error:'Фиксированные места на ЗУ и известный баланс не допускают ненулевой сопоставимый вариант. Внеучастковые места не засчитываются.'};

let missing=[];if(n(p.excluded)===null)missing.push('исключаемые зоны');if(maxKpd===null)missing.push('КПЗ по ПЗЗ');if(maxKz===null)missing.push('КЗ по ПЗЗ');if(maxFloors===null)missing.push('этажность по ГПЗУ');if(maxDens===null)missing.push('плотность');if(roads===null||green===null||reserve===null||per===null||result.publicPark===null||result.parking===null)missing.push('полный баланс ЗУ');if(parkCap===null)missing.push('проверенная вместимость');if(lock?.parking!=null)missing.push('фиксация вместимости не подтверждает категории, доступность или право размещения мест');if(lock?.footprint!=null)missing.push('фиксированное пятно не подтверждает компоновку и поэтажную площадь');if(result.normConditional)missing.push('подтверждение применимости расчётных норм');if(result.parcelNormError72)missing.push(result.parcelNormError72);if(p.balance24&&[result.kids,result.sport,result.rest,result.utility].some(x=>x==null))missing.push('неполный баланс площадок: часть норм не задана');if(result.doo==null)missing.push('потребность в местах ДОО: исходные данные или показатель');if(result.school==null)missing.push('потребность в местах школы: исходные данные или показатель');if(n(p.dooRate55)>0||n(p.schoolRate55)>0)missing.push('места соцобъектов по дополнительному условному удельному показателю; проверить применимость');if(result.parkingKind==='long')missing.push('гостевые парковки');if(parkOverride!==null)missing.push('парк. коэффициент задан пользователем');
if(parkCap!==null&&publicPark!==null&&parkCap<publicPark)missing.push('вместимость ниже резерва для коммерции');if(R.tver(s.opt)&&parkOverride!==null)missing.push('жильё — максимум ручного и регионального расчётов, гостевые выделены по региональной модели');if(per===0&&result.surface>0)missing.push('нулевая площадь наземного места');if(result.remaining!==null&&result.remaining<0)missing.push('не размещаются даже фиксированные зоны');
return {name:c.name,...result,normFloor:row||null,normKz:maxKz,normKpd:maxKpd,limits:constraints,limiting:constraints.filter((x,i)=>x.max===q&&(!i||q<top)).map(x=>x.name).join(', '),missing,assumptions:c};
});return {land,usable,rows};
}
function utilities(inputs={}){
const a=k=>n(inputs[k]),p=a('pop'),q=a('q'),area=a('heated'),comm=a('comm'),run=a('runoff'),water=mul(p,a('water')),waterComm=mul(comm,a('waterComm')),waterTotal=water!==null&&waterComm!==null?(water+waterComm)/1000:null;
const electric=mul(q,a('kwFlat'),a('electricFactor')),electricComm=mul(comm,a('kwComm')),electricOther=a('kwOther'),electricTotal=[electric,electricComm,electricOther].every(x=>x!==null)?electric+electricComm+electricOther:null;
const heat=mul(area,a('heatRate')),vent=mul(area,a('ventRate')),dhw=mul(p,a('dhwRate')),thermal=[heat,vent,dhw].every(x=>x!==null)?(heat+vent+dhw)/1000:null;
const drain=mul(waterTotal,a('sewerFactor')),storm=mul(run,a('rain'),a('runoffCoeff')),tp=mul(electricTotal,a('reserveFactor')),kva=div(tp,a('cosPhi'));let rating=a('tpRating');
if([p,q].some(x=>x!==null&&!Number.isSafeInteger(x))||Object.keys(inputs).some(k=>['pop','q','heated','comm','runoff','water','waterComm','electricFactor','kwFlat','kwComm','kwOther','heatRate','ventRate','dhwRate','sewerFactor','rain','runoffCoeff','reserveFactor','cosPhi','tpRating'].includes(k)&&String(inputs[k]??'').trim()!==''&&a(k)===null)||a('electricFactor')>1||a('cosPhi')>1||a('cosPhi')===0||a('runoffCoeff')>1||a('sewerFactor')>1||a('reserveFactor')!==null&&a('reserveFactor')<1||rating===0)return {valid:false,water:null,sewer:null,electric:null,kva:null,tpCount:null,heat:null,vent:null,dhw:null,thermal:null,storm:null};
return {water:waterTotal,sewer:drain,electric:electricTotal,kva,tpCount:kva!==null&&rating>0?Math.ceil(kva/rating):null,heat:heat===null?null:heat/1000,vent:vent===null?null:vent/1000,dhw:dhw===null?null:dhw/1000,thermal,storm,valid:!(a('electricFactor')>1||a('cosPhi')>1||a('runoffCoeff')>1||a('sewerFactor')>1||a('reserveFactor')!==null&&a('reserveFactor')<1)};
}
function indicators(v,c,e={}){
const a=k=>n(e[k]);let sales=v.sales!=null&&v.commercial!=null?v.sales+v.commercial:null;
return {eff:div(sales,v.gfa,100),housingHa:div(v.sales,v.land,10000),mop:div(a('mopArea'),v.gfa,100),lift:div(v.apartments,a('lifts')),section:div(v.apartments,a('sections')),facade:div(a('facadeArea'),v.area),park:div(a('parkingArea'),a('parkingCount')),density:c.density??null,deficit:c.diff===null?null:c.housingGap??Math.max(0,-c.diff),phase:div(a('phaseServed'),a('phaseNeed'),100)};
}
// Inputs are read once. The returned state is a disposable view, never a project snapshot.
const empty=v=>v==null||String(v).trim()==='';
// Keep original values available in the registry, but do not use expired transfers.
function parcelContext(s){
 const raw=s.gip?.land||{},g={...raw},site=s.planning?.site?.demo?{}:{...s.planning?.site},expired=[];
 const fields={land:'land',minArea:'minArea',maxArea:'maxArea',maxKz:'kz',maxKpd:'kpd',maxHeight:'height',maxFloors:'floors',excluded:'excluded',regStatus:'regStatus',floorTable:'floorTable',zone:'zone',vriText:'vri',vri:'vri'};
 for(const [key,target] of Object.entries(fields)){
  const a=raw.provenance?.[key];
  if(!a)continue;
  // A cadastral district prefix alone cannot distinguish municipalities.
  const foreign=a.parcel&&s.sources75?.docs?.some(d=>d.bound&&d.cad===a.parcel&&d.key===key&&
   d.region!==s.opt?.region&&d.acceptedAt===a.acceptedAt&&a.sources?.some(z=>z.file===d.file&&z.page===d.page));
  if(!(foreign||docs().stale(raw,a)||docs().contextError(s,a.parcel)||a.parcel&&s.opt?.scope==='separate'))continue;
  const carried=v=>!empty(v)&&(String(v)===String(a.value)||n(v)!=null&&n(v)===n(a.value));
  if(!carried(g[key])&&!carried(site[target]))continue;
  if(carried(g[key]))delete g[key];
  if(carried(site[target]))delete site[target];
  expired.push(key);
 }
 const message=expired.length?'Устарела привязка ГПЗУ / ЕГРН, принадлежность участку не сверена. Повторно примите исходные данные для текущего участка или очистите прежние значения в паспорте и концепции. Поля — '+expired.map(k=>docs().fields[k]||k).join(', ')+'.':'';
 return {g,site,expired,message};
}
function areaConflict(land,g,site){
 for(const [key,title,violates] of [['minArea','минимум',(x,y)=>x<y],['maxArea','максимум',(x,y)=>x>y]]){
  for(const [item,label] of [[g,'паспорт участка'],[site,'концепция']]){
   if(empty(item[key]))continue;
   const limit=n(item[key]);
   if(limit==null)return 'Проверьте предел площади ЗУ ('+title+', '+label+').';
   if(land>0&&violates(land,limit))return 'Площадь ЗУ вне заданного диапазона. Расчётный контур '+land+' м², '+title+' '+limit+' м² ('+label+'). Сверьте площадь и применимость предела.';
  }
 }
 return '';
}
// Older snapshots can contain an accepted passport field without a copied
// concept field. Recover only the effective read-only projection, not the
// original document or a new confirmation. The archival fallback is limited
// to the independently corroborated city/zone table.
function archivedFloor(s,g,site,land,ids){
 if(s.opt?.region!=='tver'||s.opt?.scope!=='shared'||s.opt?.contour!=='lot'||ids.length!==1||!(land>0)||!empty(g.floorTable)||!empty(site.floorTable)||Object.hasOwn(g,'floorTable')||Object.hasOwn(site,'floorTable')||g.provenance?.floorTable||g.regStatus||site.regStatus||g.vri==='prohibited')return null;
 const cad=ids[0],arr=(s.sources75?.docs||[]).filter(d=>d.bound&&d.region==='tver'&&d.cad===cad&&d.kind==='gpzu');
 const relevant=arr.filter(d=>['floorTable','land','zone','regStatus','gpzu'].includes(d.key));
 const vals=k=>[...new Set(relevant.filter(d=>d.key===k).map(d=>String(d.value)))];
 if(vals('floorTable').length!==1||vals('land').length!==1||vals('zone').length!==1||vals('gpzu').length!==1||vals('regStatus').some(x=>x===docs().NOT_SET))return null;
 const val=vals('floorTable')[0],zone=vals('zone')[0],age=docs().gpzuAge(vals('gpzu')[0]);
 if(age.status==='future'||age.status==='unknown'||!isZh5(zone)||(!empty(g.zone)&&!isZh5(g.zone))||(!empty(site.zone)&&!isZh5(site.zone))||Math.abs(n(vals('land')[0])-land)>.01||JSON.stringify(docs().floorLimits(val))!==JSON.stringify(docs().floorLimits(tverZh5Table)))return null;
 const tables=relevant.filter(d=>d.key==='floorTable'),files=[...new Set(tables.map(d=>d.file))];
 if(files.length!==1||!files[0]||!tables.every(d=>d.page&&d.quote)||!['land','zone','gpzu'].every(k=>relevant.some(d=>d.file===files[0]&&d.key===k)))return null;
 const pages=[...new Set(tables.map(d=>d.page))].join(', ');
 return {value:val,source:'Архив ранее принятого ГПЗУ · стр. '+pages+' · '+tverZh5Source+' · '+age.message};
}
function study(s={},config=s.gip?.normative?.quick||{}){
 const o=M.options(s),audit=s.audit||{},ctx=parcelContext(s),g=ctx.g,houses=s.houses||[],shared=s.shared||{};
 const site=ctx.site,warnings=[],sources={},separate=o.scope==='separate';
 for(const k of ['regStatus','floorTable']){
  const a=g.provenance?.[k];
  if(a&&g[k]===a.value&&a.parcel===g.cad&&a.parcel&&(!site.cad||g.cad===site.cad)&&!separate&&o.contour==='lot'&&!docs().stale(g,a)&&!docs().contextError(s,a.parcel)&&(site[k]===a.value||!site[k]))site[k]=a.value;
  else if(a||site[k]||!empty(g[k])){delete site[k];if(!separate)warnings.push('Проверьте кадастровый номер ГПЗУ и передачу принятого поля: '+(docs()?.fields[k]||k)+'.');}
 }
 const raw=M.aggregate(houses,o,shared,audit),v=raw.v;if(o._norm72Error)warnings.push(o._norm72Error);if(raw.c.parcelNormError72)warnings.push(raw.c.parcelNormError72);
 const hasTEP=houses.some(h=>['area','apartments','population','gfa','commercial','sales','footprint'].some(k=>!empty(h[k]))||h.method==='mix'&&(h.mix||[]).some(a=>!empty(a.count)&&M.n(a.count)!==0));
 const concept=config.passportMode==='concept'||config.passportMode!=='tep'&&!hasTEP;
 let land=v.land,landSource='ТЭП: площадь ЗУ';
 const missing=separate?houses.every(h=>empty(h.land)):empty(shared.land);
 if(s.planning?.site?.demo)warnings.push('Демонстрационные параметры участка исключены из паспорта.');
 if(!(land>0)&&missing&&!separate&&n(g.land)>0){land=n(g.land);landSource='Паспорт участка · введённая площадь ЕГРН'}
 if(!(land>0)&&missing&&n(site.land)>0){land=n(site.land);landSource='Концепция: площадь ЗУ'}
 if(!missing&&!(land>0))warnings.push('Исправьте площадь ЗУ в ТЭП. Пустые или ошибочные части участка не заменены данными концепции.');
 if(land>0&&n(site.land)>0&&Math.abs(land-n(site.land))>.01)warnings.push('Площадь ЗУ в ТЭП и концепции различается. Принята площадь из раздела «'+landSource+'».');
 if(land>0&&n(g.land)>0&&Math.abs(land-n(g.land))>.01)warnings.push('Площадь ЗУ отличается от введённой площади ЕГРН. Проверьте границы.');
 const cadIds=[...new Set([g.cad,site.cad,s.decision35?.land?.main?.cad].filter(v=>!empty(v)).flatMap(v=>docs().cadastralList(v)))];
 const mismatchCad=!separate&&cadIds.length>1,combined=!separate&&s.decision35?.land?.mode==='project'&&(s.decision35.land.parts||[]).length>0;
 const areaError=separate?'':areaConflict(land,g,site),contextError=ctx.message||(mismatchCad?'Различаются кадастровые номера в паспорте, концепции или решении. Сверьте расчётный контур.':combined?'Проектный контур включает дополнительные части. Нельзя распространять нормативы одного ЗУ на объединённую площадь.':'');
 if(separate)warnings.push('Концепция для отдельных участков не подбирается: откройте отдельные проекты. Фактические ТЭП суммируются справочно.');
 if(contextError)warnings.push(contextError);
 if(areaError)warnings.push(areaError);
 if(g.vri==='prohibited')warnings.push('В паспорте участка указано, что ВРИ не допускает МКД.');
 const params=[['kz','maxKz','kzMax','КЗ, %'],['kpd','maxKpd','kpdMax','КПЗ'],['floors','maxFloors','floorsMax','Этажность'],['density',null,'densityMax','Плотность населения']];
 const limits={},invalid=[],review=s.review34?(root.Review34||(typeof module==='object'?require('./review34-engine.js'):null)):null;
 for(const [key,gk,ak,title] of params){
  const supplied=[[site[key],'Концепция'],[gk?g[gk]:null,'Паспорт участка'],[audit[ak],'Аудит']];
  if(!separate&&key==='kpd'&&R.tver(o)&&['quarter','micro'].includes(o.contour))supplied.push([o.contour==='quarter'?2.5:1.6,'РНГП п. 100 · '+(o.contour==='quarter'?'квартал':'микрорайон КРТ')+' · проверить применимость']);
  if(!separate&&o.region==='yaroslavl'&&key==='kz'&&['2.5','2.6'].includes(String(audit.yaroZh1Vri??'').trim()))supplied.push([String(audit.yaroZh1Vri).trim()==='2.5'?50:40,'Ж.1 · ПЗЗ Ярославля, ст. 36 · проверить применимость']);
  const confirmed=contextError?null:review?.effective(s,key);
  if(confirmed!=null){site[key]=limits[key]=confirmed;sources[key]='Сверенный источник · матрица участка';continue}
  const list=supplied.filter(([a])=>!empty(a));
  const bad=list.some(([a])=>n(a)==null||key==='kz'&&n(a)>100||key==='floors'&&!Number.isSafeInteger(n(a)));
  limits[key]=!bad&&list.length?Math.min(...list.map(([a])=>n(a))):null;
  sources[key]=bad?'Ошибка ввода':list.length?list.map(([a,l])=>l+' '+String(n(a)).replace('.',',')).join(' / '):'Не задан';
  if(bad){invalid.push(title);warnings.push('Исправьте предел «'+title+'». Расчёт концепции остановлен.')}
  if(!bad&&new Set(list.map(([a])=>n(a))).size>1)warnings.push('Разные ограничения ('+title+'). Для оценки выбран меньший предел. Проверьте совпадение контуров.');
  if(limits[key]!=null)site[key]=limits[key];
 }
 if(g.union==='yes'&&!empty(g.excluded)){
  if(empty(site.excluded))site.excluded=g.excluded;
  else if(n(g.excluded)!==n(site.excluded))warnings.push('Площади исключаемых зон различаются. Принята величина из концепции.');
 }
 // Limits are always derived from the active context. Ignore values copied from another site.
 site.minPark52=review?.effective(s,'park')??null;
 site.minGreen52=review?.effective(s,'green')??null;
 const retained=s.planning?.optimization49;
 if(retained&&retained.region===o.region&&retained.cad===site.cad&&Math.abs(retained.land-land)<.01){
  for(const key of ['minPark52','minGreen52']){
   const prior=n(retained.basis51?.limits?.[key]);if(prior!=null)site[key]=Math.max(site[key]??0,prior);
  }
 }
 if(site.minGreen52!=null)warnings.push('Минимум озеленения по основанию участка — '+site.minGreen52+' м². Без двойного учёта.');
 if(site.minPark52!=null)warnings.push('Минимум по парковкам участка — '+site.minPark52+' м/м. Дополнительные места зарезервированы на поверхности.');
 const balanced=o.balance24!=='geometry';
 if(balanced){
  site.balance24=true;
  for(const [k,d] of Object.entries({roads:15,green:15,perPlace:25,reserve:0}))if(empty(site[k]))site[k]=d;
  if(!empty(shared.publicNeed)&&!separate){
   if(!Number.isSafeInteger(n(shared.publicNeed)))invalid.push('Места коммерции');
   else if(n(shared.publicNeed)>0){
    if(!empty(site.publicPark)&&!Number.isSafeInteger(n(site.publicPark)))invalid.push('Резерв коммерции');
    site.publicPark=Math.max(n(site.publicPark)??0,n(shared.publicNeed));
    warnings.push('Задание по коммерции — '+shared.publicNeed+' м/м. Для резерва выбран максимум из задания и расчёта. При смене площади или назначения нужен новый расчёт.');
   }
  }
  if(empty(site.commPer24))site.commPer24=100;
 }
 site.land=land;
 delete site.maxFootprint;
 const geo=s.review34?.useGeometry?(root.Review34||(typeof module==='object'?require('./review34-engine.js'):null))?.geometry(s,land):null;
 if(geo&&!geo.applied){delete site.maxFootprint;warnings.push('Карта не участвует в расчёте: '+geo.reason)}
 if(geo?.applied){site.maxFootprint=geo.p.opt.stop?0:geo.g.free;if(empty(site.excluded))site.excluded=geo.g.hard;
 else if(n(site.excluded)==null||n(site.excluded)+1e-5<geo.g.hard){site.exclusionConflict=true;site.excluded=geo.g.hard;warnings.push('Ручное исключение меньше запретной площади. Применён минимум карты. Сверьте объединение зон до подбора.')}
 else if(n(site.excluded)>geo.g.hard+1e-5)warnings.push('Принята большая площадь исключений. Сверьте объединение, включая все запреты.');}
 if(site.regStatus===docs()?.NOT_SET&&site.regStatus)warnings.push(site.regStatus+' по принятому ГПЗУ. Действующий порядок использования участка нужно подтвердить отдельно.');
 if(site.floorTable&&o.region==='tver'&&isZh5(g.zone||site.zone)&&JSON.stringify(docs().floorLimits(site.floorTable))!==JSON.stringify(docs().floorLimits(tverZh5Table)))warnings.push('Таблица ГПЗУ отличается от загруженной редакции ПЗЗ Твери 25.04.2025; необходима сверка применимого регламента.');
 if(site.floorTable)warnings.push('Кз и КПЗ берутся для заданной этажности. Для переменной этажности нужны данные секций и отдельная проверка методики ГПЗУ.');
 const archiveDocs=!separate&&o.contour==='lot'&&cadIds.length===1?(s.sources75?.docs||[]).filter(d=>d.bound&&d.region===o.region&&d.cad===cadIds[0]&&d.kind==='gpzu'):[];
 const archiveNoReg=archiveDocs.some(d=>d.key==='regStatus'&&d.value===docs().NOT_SET);
 const archiveTable=archiveDocs.some(d=>d.key==='floorTable');
 const archive=!contextError&&!areaError&&!separate&&!archiveNoReg?archivedFloor(s,g,site,land,cadIds):null;
 if(archive){site.floorTable=archive.value;warnings.push(archive.source);}
 const tableUnverified=!separate&&o.contour==='lot'&&(!empty(g.floorTable)||!empty(s.planning?.site?.demo?null:s.planning?.site?.floorTable)||archiveTable)&&empty(site.floorTable);
 const nonRegBlocked=!separate&&o.contour==='lot'&&(archiveNoReg||g.regStatus===docs().NOT_SET||site.regStatus===docs().NOT_SET);
 const acceptedGPZU=!separate&&o.contour==='lot'&&!!g.gpzu&&cadIds.length===1;
 const missingBoundZone=acceptedGPZU&&o.region==='tver'&&!site.floorTable&&!isZh5(g.zone||site.zone)&&empty(g.zone)&&empty(site.zone);
 const boundAreaMismatch=n(g.land)>0&&Math.abs(land-n(g.land))>.01||n(s.planning?.site?.demo?null:s.planning?.site?.land)>0&&Math.abs(land-n(s.planning.site.land))>.01;
 const mismatch=site.floorTable&&boundAreaMismatch;
 // Only an estimate for a single city-Tver plot. Never treat a generic regional
 // table as a parcel document or a checked regulation. Explicit conflicts win.
 const zoneConflict=!empty(g.zone)&&!empty(site.zone)&&!(isZh5(g.zone)&&isZh5(site.zone))&&String(g.zone)!==String(site.zone);
 const pzzFallback=!separate&&o.region==='tver'&&o.contour==='lot'&&!contextError&&!areaError&&!tableUnverified&&!zoneConflict&&!site.floorTable&&!nonRegBlocked&&isZh5(g.zone||site.zone)&&!(g.vri==='prohibited')&&!boundAreaMismatch;
 if(pzzFallback){site.floorTable=tverZh5Table;warnings.push(tverZh5Source);}

 const stop51=(root.Review34||(typeof module==='object'?require('./review34-engine.js'):null))?.stop51?.(s);
 const err=contextError||areaError||stop51?contextError||areaError||stop51:separate?'Для автоматической концепции необходим один общий расчётный ЗУ.':site.exclusionConflict?'Ручное исключение меньше запретной площади. Уточните баланс.':nonRegBlocked?docs().NOT_SET+' по сведениям участка; расчёт ограничений требует сверки.':zoneConflict&&site.floorTable?'Территориальные зоны в источниках различаются. Сверьте актуальный регламент.':tableUnverified?'Таблица Кз / КПЗ не сверена для действующего расчётного контура.':missingBoundZone?'ГПЗУ указан, но территориальная зона не подтверждена. Повторно примите документ в исходных данных; подбор с незаданными пределами остановлен.':mismatch?'Площадь расчётного контура не совпадает с площадью ГПЗУ. Сверьте участок перед применением таблицы Кз / КПЗ.':!(land>0)?'Введите площадь ЗУ в м².':g.vri==='prohibited'||review?.effective(s,'vri')==='no'?'Автоматическая концепция МКД при указанном ВРИ отключена.':geo?.applied&&geo.p.opt.stop?'На проверенной карте указан запрет МКД.':invalid.length?'Исправьте пределы — '+invalid.join(', '):null;
 // For a new, untouched scenario choose explicit available floor rows; no adjacent coefficients.
 const defaultCases=autoCases(site);
 if(defaultCases&&site.floorTable){const allowed=(docs()?.floorLimits(site.floorTable)||[]).filter(r=>r.floor<=(n(site.floors)??Infinity)).sort((a,b)=>a.floor-b.floor);if(allowed.length){const standard=[allowed[0],allowed[Math.floor((allowed.length-1)/2)],allowed[allowed.length-1]],picks=archive||pzzFallback||g.provenance?.floorTable?.autoRead?cases.map((c,i)=>allowed.find(r=>r.floor===c.floors)||standard[i]):standard;site.cases=cases.map((c,i)=>({...c,floors:picks[i].floor}));warnings.push('Стартовые этажности выбраны из точных строк '+(pzzFallback?'ПЗЗ':'ГПЗУ')+': '+picks.map(x=>x.floor).join(' / ')+' этажей; сценарии не являются разрешением.')}}
 const z=err?{error:err}:concepts(s,site),idx=['0','1','2'].includes(String(config.passportCase))?Number(config.passportCase):1;
 const r=z.rows?.[idx],ok=!!(r&&!r.error&&r.q>0),selected=concept&&ok?r:null;
 if(site.floorTable){
  const floorValues=houses.map(h=>n(h.floors)),sameFloor=!concept&&hasTEP&&floorValues.length>0&&floorValues.every(x=>Number.isSafeInteger(x)&&x>0&&x===floorValues[0])&&(!empty(audit.floors)?n(audit.floors)===floorValues[0]:true)?floorValues[0]:null;
  const exactRow=sameFloor!=null?(docs().floorLimits(site.floorTable).find(x=>x.floor===sameFloor)||null):null;
  if(selected?.normFloor){
   limits.kz=selected.normKz;limits.kpd=selected.normKpd;
   const pages=[...new Set((g.provenance?.floorTable?.sources||[]).map(x=>x.page))].join(', ');
   sources.kz=sources.kpd=(archive?archive.source:pzzFallback?tverZh5Source:'Таблица ГПЗУ · '+selected.fl+' эт.'+(pages?' · стр. '+pages:'')+(g.provenance?.floorTable?.autoRead?' · считано автоматически; сверить'+(o.region==='tver'&&isZh5(g.zone||site.zone)&&JSON.stringify(docs().floorLimits(site.floorTable))===JSON.stringify(docs().floorLimits(tverZh5Table))?' · совпадает с '+tverZh5Source:''):'')+'; также учтены более строгие заданные пределы');
  }else if(exactRow&&!err&&!zoneConflict&&o.contour==='lot'&&!separate){
   // One explicitly entered identical floor count per building; no averaging
   // of variable-height blocks and no extrapolation when no table row exists.
   limits.kz=Math.min(limits.kz??Infinity,exactRow.kz);
   limits.kpd=Math.min(limits.kpd??Infinity,exactRow.kpd);
   const pages=[...new Set((g.provenance?.floorTable?.sources||[]).map(x=>x.page))].join(', ');
   sources.kz=sources.kpd=(archive?archive.source:pzzFallback?tverZh5Source:'Таблица ГПЗУ · '+(pages?'стр. '+pages+' · ':'')+'применимость сверить')+' · '+sameFloor+' эт. по всем домам; при переменной этажности секций нужна отдельная проверка средней этажности.';
   warnings.push('Одинаковая введённая этажность всех домов: '+sameFloor+' эт.; строка таблицы применяется предварительно. Для переменной этажности секций нужна отдельная проверка.');
  }else{
   // Aggregate actual TEP does not contain a verified common floor for the GPZU contour.
   limits.kz=limits.kpd=null;
   sources.kz=sources.kpd=err||(!concept&&sameFloor!=null?'Для '+sameFloor+' эт. нет точной строки таблицы Кз / КПЗ.':'Укажите одинаковую этажность всех домов; при переменной этажности нужны данные секций и средняя этажность по методике ГПЗУ.');
   if(!concept)warnings.push('Таблица ГПЗУ не сведена к общему Кз / КПЗ для введённых ТЭП. Сверьте однородность и этажность по каждому контуру.');
  }
 }
 if(nonRegBlocked||site.regStatus===docs()?.NOT_SET&&site.regStatus){limits.kz=limits.kpd=null;sources.kz=sources.kpd=docs().NOT_SET;}
 if(contextError||tableUnverified||mismatch||missingBoundZone||zoneConflict&&site.floorTable){limits.kz=limits.kpd=null;sources.kz=sources.kpd=contextError||(missingBoundZone?'ГПЗУ указан, но территориальная зона не подтверждена':mismatch?'Площадь ЗУ и ГПЗУ не совпадает':zoneConflict?'Территориальные зоны в источниках различаются':'Таблица ГПЗУ не сверена для этого ЗУ');}
 const fp=concept?selected?.footprint??null:v.footprint,area=concept?selected?.gfa??null:v.gfa;
 function compare(name,value,key,scale){
  const limit=limits[key],current=land>0&&value!=null?value/land*scale:null;
  const maxArea=land>0&&limit!=null?land*limit/scale:null;
  const delta=maxArea!=null&&value!=null&&!separate?maxArea-value:null;
  return {name,current,limit,value,maxArea,source:sources[key],delta:delta!=null&&Math.abs(delta)<1e-7?0:delta,
   diff:delta!=null?limit-current:null,exceed:delta!=null&&delta< -1e-7};
 }
 const kz=compare('КЗ, %',fp,'kz',100),kpd=compare('КПЗ',area,'kpd',1);
 const info=[kz,kpd];
 if(separate)warnings.push('Отдельные ЗУ. Отношения приведены по сумме площадей. Пределы каждого ЗУ сверяйте по его документам.');
 if(!concept)for(const m of info)if(m.exceed)warnings.push(m.name+' — превышение на '+(-m.delta).toFixed(2).replace('.',',')+' м². Введённые площади не изменены.');
 const plots=separate?houses.map(h=>{let u=M.normalize(h);return [u.name,u.land,div(u.footprint,u.land,100),div(u.gfa,u.land)]}):[];
 const assumed=!!selected&&!hasTEP&&!separate;
 let view=s;
 if(assumed){
  const a=selected;
  view={...s,opt:{...s.opt,popMode:'project',reduction:'none'},shared:{...shared,land},houses:[{name:'Оценка · '+a.name,area:a.area,sales:a.area,gfa:a.gfa,footprint:a.footprint,apartments:a.q,population:a.forecastPop,commercial:a.commercial}],auto24:true};
 }else if(!separate&&land>0&&missing)view={...s,shared:{...shared,land}};
 if(!separate){
  const aa={...view.audit};
  for(const [key,,ak] of params)if(limits[key]!=null&&(key!=='kpd'||site.floorTable&&!concept||!empty(g.maxKpd)||!empty(s.planning?.site?.kpd)||!empty(audit.kpdMax)))aa[ak]=limits[key];
  view={...view,audit:aa};
 }
 const ref=s.planning?.optimization49?'Условный сценарий подбора':hasTEP&&!concept?'Введённые ТЭП':concept?'Концепция · '+(r?.name||'нет данных'):'Только ТЭП';
 const scope=separate?'Раздельные участки':o.contour==='quarter'?'Квартал':o.contour==='micro'?'Микрорайон КРТ':'Земельный участок';
 const metrics=selected?[
  ['Площадь ЗУ','м²',land],['Застройка','м²',fp],['Надземная площадь','м²',area],['Этажность','эт.',r.fl],['Квартиры','шт.',r.q],['Площадь квартир','м²',r.area],['Коммерция','м²',r.commercial],['Жители · прогноз','чел.',r.forecastPop],['Жители · градостроительный расчёт','чел.',r.normPop],['Плотность · большее население','чел./га',r.pop*10000/land],
  ['Жилые места','м/м',r.housingPark],['В том числе длительные','м/м',r.long],['В том числе гостевые','м/м',r.short],['Резерв для коммерции','м/м',r.publicPark],['Всего мест','м/м',r.parking],['Подземные','м/м',r.underground],['Наземные','м/м',r.surface],['Детские сады','мест',r.doo],['Школы','мест',r.school],['Выход жилья на гектар','м²/га',r.area*10000/land],['Жильё и коммерция','м²',r.area+r.commercial]
 ]:[];
 const zones=selected?[['Исключённые зоны',n(site.excluded)??0],['Застройка',fp],['Проезды и покрытия',r.roadArea],['Озеленение',r.greenArea],['Парковки с манёврами',r.parkingArea],['Детские площадки',r.kids],['Спортивные площадки',r.sport],['Отдых',r.rest],['Хозяйственные площадки',r.utility],['Дополнительный резерв',n(site.reserve)],['Остаток',r.remaining]]:[];
 const parkingNotes=(z.rows||[]).filter(r=>!r.error).map(r=>{
  const parts=[];
  if(r.manualPark!=null)parts.push('жильё — по модели '+(r.normHousingPark??'нет данных')+', по коэффициенту '+r.manualPark+', принято '+(r.housingPark??'нет данных')+' м/м');
  if(r.manualPublic!=null&&r.calculatedPublic!=null)parts.push('коммерция — максимум из '+r.manualPublic+' и '+r.calculatedPublic+', принято '+r.publicPark+' м/м');
  return parts.length?r.name+' — '+parts.join('. ')+'.':'';
 }).filter(Boolean).join(' ');
 const lockNote=s.locks71?(' Фиксация: '+Locks().summary(s.locks71)+'. Расчёт потребности и фактическая вместимость различаются. '+(s.locks71.surfaceAssumed?'Все места условно считаются наземными. ':'')+(s.locks71.parking!=null?'При балансе зарезервирована площадь всех фиксированных наземных мест; категория и размещение требуют проверки.':'Пятно учитывается в Кз и балансе; поэтажную площадь уточняет архитектор.')):'';
 const assumptions=(balanced?('Проезды '+site.roads+'%, озеленение от '+site.green+'%'+(R.tver(o)?' с проверкой площади на жителя':'')+', наземное место '+site.perPlace+' м². '+(empty(site.publicPark)?'Коммерция условно 1 м/м на '+site.commPer24+' м².':'Резерв коммерции от '+site.publicPark+' м/м, расчёт по 1 м/м на '+site.commPer24+' м².')+' Исключено '+(n(site.excluded)??0)+' м². '+(R.tver(o)?'Площадки учитываются отдельно.':'Дополнительные площадки проверьте отдельно.')+' Геометрия размещения не проверена.'):'Режим без автоматических резервов. Возможен неполный баланс.')+(parkingNotes?' '+parkingNotes:'')+lockNote;
 return {site,pzzFallback,areaError,contextError,expired:ctx.expired,land,landSource,hasTEP,concept,balanced,selected,assumed,view,ref,scope,z,idx,kz,kpd,info,limits,sources,warnings,metrics,zones,plots,assumptions};
}
function reports(d){
 const b=[['Показатель','Ед.','Значение','Как рассчитано'],['Контур',d.scope,d.ref,d.landSource],
 ['Площадь участка','га',d.land>0?Math.round(d.land/100)/100:null,'Полная площадь в м² / 10 000']];
 for(const [i,m] of d.info.entries()){
  const key=i?'КПЗ':'КЗ',unit=i?'':'%',what=i?'Надземная поэтажная площадь':'Площадь застройки';
  b.push([what,'м²',m.value,d.ref],[key+' полученный',unit,m.current,what+' / площадь ЗУ'+(i?'':' × 100')],[key+' максимум по ограничениям',unit,m.limit,m.source],[key+' запас коэффициента',i?'':'п. п.',m.diff,'Предел − полученное значение'],[key+' предельная площадь','м²',m.maxArea,'По заданному пределу'],[key+' запас площади','м²',m.delta,m.exceed?'Превышение':'Отрицательное значение означает превышение']);
 }
 b.push(['КЗ в долях единицы','доля',d.kz.current==null?null:d.kz.current/100,'Пятно / ЗУ'],['Максимальный КЗ в долях единицы','доля',d.kz.limit==null?null:d.kz.limit/100,d.kz.source]);
 if(d.selected)b.push(['Предел сценария КЗ','%',d.selected.ceilingKz,'С учётом исключений и КЗ'],['КПЗ сценария до баланса','',d.selected.ceilingKpd,'С учётом пятна, этажности и КПЗ'],['Сценарий','',d.selected.name,d.assumptions],['Лимитирует','',d.selected.limiting,'Проверка вариантов по целым квартирам'],...d.metrics,...d.zones.map(([l,v])=>['ЗУ · '+l,'м²',v]));
if(d.site.regStatus)b.push(['Градостроительный регламент','',d.site.regStatus,'По принятому ГПЗУ; не разрешение на строительство']);
 if(d.site.floorTable)for(const r of docs().floorLimits(d.site.floorTable))b.push([(d.pzzFallback?'Таблица ПЗЗ · предварительно · ':'Таблица ГПЗУ · ')+r.floor+' эт.','Кз, % / КПЗ',r.kz,r.kpd]);
 if(d.site.cad)b.push(["Кадастровый номер","",d.site.cad]);
 if(d.plots.length)b.push(['Отдельный участок','Площадь, м²','КЗ, %','КПЗ'],...d.plots);
 b.push(...d.warnings.map(x=>['Проверить','','',x]));
 if(d.z.error)b.push(['Концепция','','',d.z.error]);
 return b;
}

// Only a traceable import into the same project/parcel can retain its import status.
function excelIdentity(s){
 const txt=v=>String(v??'').trim();
 const cadasters=[...new Set([s.gip?.land?.cad,s.planning?.site?.demo?'':s.planning?.site?.cad,s.decision35?.land?.main?.cad].map(txt).filter(Boolean))].sort();
 return {project:txt(s.excelId66),name:txt(s.opt?.name),region:txt(s.opt?.region),scope:txt(s.opt?.scope),contour:txt(s.opt?.contour),cad:cadasters.join('; '),land:s.opt?.scope==='separate'?JSON.stringify((s.houses||[]).map(h=>n(h.land))):txt(n(s.shared?.land))};
}
function attachExcel(s,id,file,date=new Date().toISOString()){
 s.excelId66=String(id);
 s.import27={trace66:{...excelIdentity(s),date,file},land:s.shared.land,houses:JSON.parse(JSON.stringify(s.houses))};
}
function excelTrace(s){
 const x=s.import27?.trace66,id=excelIdentity(s);
 if(!x)return {status:'unverified',source:'Импорт Excel · старый снимок без привязки. Сверьте исходный файл и участок.'};
 const changed=Object.keys(id).some(k=>id[k]!==x[k]);
 const status=changed?'stale':id.project&&id.name&&id.scope==='shared'&&id.cad&&docs().cadastralList(id.cad).length===1&&docs().validCad(id.cad)&&!docs().contextError(s,id.cad)&&x.file&&x.date?'accepted':'unverified';
 const label=changed?'Проект или контур изменён. Требуется новая сверка.':status==='accepted'?'Совпадает с сохранённой записью импорта.':'Привязка к участку не подтверждена.';
 return {status,source:['Импорт Excel',x.file,x.date,x.name,x.cad||'кадастр не задан',x.project,label].join(' · ')};
}
// Area projection only: no alteration to scenario, TEP, normative or economy calculations.
// In a scenario comm is part of GFA, but the residual includes unclassified common/technical area.
function areaBreakdown(v={},scenario=null,blocked=false){
 const value=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0?x:null;
 const c=blocked?{}:scenario||v,concept=!!scenario;
 const apartments=value(c.area),gfa=value(c.gfa),commercial=value(c.commercial),sales=concept?null:value(c.sales);
 const residentialGross=concept?null:value(c.residentialGross);
 const aboveLessCommercial=concept&&gfa!==null&&commercial!==null&&commercial>0&&commercial<=gfa?gfa-commercial:null;
 return {apartments,gfa,commercial,sales,residentialGross,aboveLessCommercial,concept,blocked,
  labels:{apartments:concept?'Площадь квартир · оценка':'Площадь квартир',gfa:concept?'Надземная площадь для КПЗ · оценка':'Надземная площадь для КПЗ',commercial:concept?'Коммерция · оценка':'Реализуемая коммерция',sales:'Реализуемая площадь жилья',residentialGross:'Общая площадь жилой части',aboveLessCommercial:'Надземная площадь без коммерции · оценка'},
  details:{apartments:concept?'Квартиры × средняя площадь квартиры; это ориентир, а не подтверждённая реализуемая площадь.':'Введённая площадь квартир без летних помещений.',gfa:'Поэтажная надземная площадь для КПЗ; не общая площадь здания.',commercial:commercial===null?'Коммерция не определена.':commercial===0?(concept?'Не предусмотрена выбранным сценарием.':'Явный ноль во введённых ТЭП.'):(concept?'Доля коммерции × надземная площадь; ориентир по выбранному сценарию.':'Отдельный введённый показатель реализуемой коммерции.'),sales:'Отдельная площадь реализации; площадь квартир не подставляется.',residentialGross:residentialGross===null?'Не определена. Нужна общая площадь жилой части по проекту; не подставляем надземную/реализуемую площадь.':'Введённая общая площадь жилой части по проекту; отдельно от площади квартир, КПЗ и реализации.',aboveLessCommercial:'Надземная площадь для КПЗ минус учтённая коммерция. Условный остаток может включать МОП, техплощади и другие назначения; это не общая площадь жилой части.'}};
}
const api={areaBreakdown,tverZh5Table,tverZh5Source,isZh5,attachExcel,excelIdentity,excelTrace,parcelContext,areaConflict,study,reports,n,div,cases,autoCases,editCase,concepts,utilities,indicators};if(typeof module==='object')module.exports=api;else root.PlanningEngine=api;
})(typeof window==='undefined'?globalThis:window);
