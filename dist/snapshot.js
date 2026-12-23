(function(root){
const schema='NG_SNAPSHOT_V2',regions=['tver','batino','vladimir','cherepovets','saratov','nn','yaroslavl','samara'];
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const copy=x=>JSON.parse(JSON.stringify(x));
function safe(x,depth=0){if(typeof x==='number'&&!Number.isFinite(x))throw Error('Неверное число');if(depth>40)throw Error('Слишком глубокие данные');if(x&&typeof x==='object'){for(const k of Object.keys(x)){if(['__proto__','constructor','prototype'].includes(k))throw Error('Недопустимый ключ');safe(x[k],depth+1)}}}
function validate(s){(typeof module==='object'?require('./schema60'):root.Schema60).validate(s);safe(s);if(s?.opt&&('_norm72' in s.opt||'_norm72Error' in s.opt))throw Error('Внутренний расчётный контекст нельзя сохранять как исходные данные');if(s?.shared?.mix!=null)throw Error('Квартирография допускается только по дому');if(!obj(s)||!obj(s.opt)||!obj(s.shared)||!Array.isArray(s.houses)||!s.houses.length||s.houses.length>1000||!regions.includes(s.opt.region)||!['pd','dpt'].includes(s.opt.stage)||!['shared','separate'].includes(s.opt.scope)||typeof s.opt.name!=='string')throw Error('Некорректная структура ЖК');for(const [k,allowed] of Object.entries({housingClass:['standard','business','businessHigh','special','municipal'],popMode:['estimate','project'],nnMode:['ordinary','krtLow','krtHigh'],sarMode:['noDpt','dpt'],sarReconstruction:['no','yes'],sarBase:['area','people'],vMode:['ordinary','krt'],reduction:['none','confirmed'],ev:['no','yes'],contour:['lot','quarter','micro']}))if(s.opt[k]!=null&&!allowed.includes(s.opt[k]))throw Error('Неизвестный параметр '+k);
for(const h of s.houses){if(h?.method!=null&&!['direct','mix'].includes(h.method)||h?.method==='mix'&&(!Array.isArray(h.mix)||!h.mix.length)||h?.mix?.length>1000)throw Error('Проверьте тип ввода и состав квартирографии');if(!obj(h)||typeof h.name!=='string'||(h.mix!=null&&(!Array.isArray(h.mix)||!h.mix.every(obj))))throw Error('Некорректный дом/квартирография');}for(const k of ['audit','planning','electric','gip'])if(s[k]!=null&&!obj(s[k]))throw Error('Некорректный модуль '+k);for(const [v,label] of [[s.gip?.normative,'инженерия СП'],[s.gip?.normative?.limits,'ТУ СП'],[s.gip?.normative?.quick,'быстрые нагрузки'],[s.gip?.land,'паспорт участка'],[s.gip?.eng,'инженерные параметры'],[s.planning?.site,'концепция'],[s.planning?.util,'нагрузки'],[s.planning?.checks,'контроль'],[s.planning?.sto,'стандарт'],[s.planning?.review,'рецензия'],[s.audit?.economic,'экономика'],[s.scenario,'парковки'],[s.scenario?.savedProject,'проект парковки'],[s.audit?.land,'баланс'],[s.audit?.reverse,'потенциал']])if(v!=null&&!obj(v))throw Error('Некорректный объект: '+label);for(const [v,label,max] of [[s.gip?.normative?.entries,'группы СП',1000],[s.gip?.rules,'доп. нормы',200],[s.audit?.decks,'стоянки',200],[s.audit?.geometry,'геометрия',1000],[s.audit?.sourceChecks,'вопросы источника',100],[s.planning?.site?.cases,'варианты',100],[s.electric?.rows,'нагрузки ЭОМ',1000]])if(v!=null&&(!Array.isArray(v)||v.length>max||!v.every(obj)))throw Error('Некорректный список: '+label);
if(s.import27!=null){
 const x=s.import27,t=x.trace66;
 if(!obj(x)||x.houses!=null&&(!Array.isArray(x.houses)||x.houses.length>1000||!x.houses.every(obj)))throw Error('Повреждён снимок Excel');
 if(t!=null&&(!obj(t)||!['project','name','region','scope','contour','cad','land','date','file'].every(k=>typeof t[k]==='string'&&t[k].length<50000)||!t.project||!t.file||!Number.isFinite(Date.parse(t.date))||new Date(t.date).toISOString()!==t.date))throw Error('Повреждена привязка снимка Excel');
}
const p=s.planning?.potential;if(p!=null&&(!obj(p)||['assumptions','profile','project','fact','built','loads'].some(k=>!obj(p[k]))))throw Error('Повреждены данные сравнения');
const provenance=s.gip?.land?.provenance;if(provenance!=null){if(!obj(provenance)||Object.keys(provenance).length>80)throw Error('Некорректные источники участка');for(const p of Object.values(provenance))if(!obj(p)||!Array.isArray(p.sources)||p.sources.length>20||!p.sources.every(obj))throw Error('Некорректная запись источника участка');}
for(const row of s.audit?.decks||[])if(row.name!=null&&typeof row.name!=='string')throw Error('Проверьте название стоянки');
for(const row of s.audit?.geometry||[])if(typeof row.label!=='string'||(row.mode!=null&&!['min','max'].includes(row.mode)))throw Error('Проверьте название и способ сравнения в генплане');
if(s.scenario?.mode==='demo'&&(!/^[0-7]$/.test(String(s.scenario.variant))))throw Error('Неизвестный вариант парковок');
for(const row of Object.values(s.planning?.checks||{}))if(!obj(row))throw Error('Повреждены проверки участка');
if(s.vk31!=null&&(!obj(s.vk31)||!Array.isArray(s.vk31.rows)||s.vk31.rows.length<1||s.vk31.rows.length>100||!s.vk31.rows.every(r=>obj(r)&&typeof r.name==='string'&&r.name.length<=180&&['u','n','nh','nc','fl','vol'].every(k=>r[k]===null||Number.isSafeInteger(r[k])&&r[k]>0&&r[k]<=1e8))||!['upper','linear'].includes(s.vk31.method)||!['c0','other',''].includes(s.vk31.fire)||typeof s.vk31.common!=='boolean'||typeof s.vk31.sample!=='boolean'))throw Error('Проверьте параметры ВК по этапам');
if(s.economy75!=null)(typeof module==='object'?require('./economy75'):root.Economy75).validate(s.economy75);
if(s.norm72!=null)(typeof module==='object'?require('./norm72'):root.Norm72).validate(s.norm72);
if(s.locks71!=null)(typeof module==='object'?require('./locks71'):root.Locks71).validate(s.locks71);
if(s.ready53!=null)(typeof module==='object'?require('./readiness53-engine'):root.Readiness53).validate(s.ready53);
if(s.review34!=null)(typeof module==='object'?require('./review34-engine.js'):root.Review34).validate(s.review34);
if(s.input60!=null)(typeof module==='object'?require('./input60'):root.Input60).validate(s.input60);
if(s.concept63!=null)(typeof module==='object'?require('./concept63'):root.Concept63).validate(s.concept63);
if(s.power60!=null)(typeof module==='object'?require('./power60'):root.Power60).validate(s.power60);
if(s.maps30!=null){(typeof module==='object'?require('./map-engine'):root.Map30).checkDB(s.maps30);for(const p of s.maps30){(typeof module==='object'?require('./zone57'):root.Zone57).validateMapData(p);(typeof module==='object'?require('./geo60'):root.Geo60).validateMapData(p);}}
if(s.sources75!=null)(typeof module==='object'?require('./sources75'):root.Sources75).validate(s.sources75);
if(s.parcels46!=null)(typeof module==='object'?require('./parcel46'):root.Parcel46).validate(s.parcels46);
if(s.grid29!=null&&root.Cad29)root.Cad29.validGrid(s.grid29);
if(s.decision35!=null){
 const z=s.decision35;
 const short=x=>x==null||typeof x==='string'&&x.length<=700;
 const val=x=>short(x)||typeof x==='number'&&Number.isFinite(x);
 const main=p=>obj(p)&&Object.entries(p).every(([k,v])=>['cad','area','source','checked','part','label'].includes(k)&&(k==='checked'||k==='part'?typeof v==='boolean':k==='area'?val(v):short(v)));
 if(!obj(z)||Object.keys(z).some(k=>!['land','parks','checks','next','adviceStamp','tepSource','tepStamp','tepNote','slots','active','label','mainParkingDraft','register37'].includes(k))||['next','adviceStamp','tepSource','tepStamp','tepNote','active','label'].some(k=>!short(z[k])))throw Error('Повреждён паспорт решения 0.40');
 if(z.register37!=null){if(!obj(z.register37)||Object.entries(z.register37).some(([k,v])=>!["business","places","floor","facade","connections"].includes(k)||typeof v!=="string"||v.length>600000))throw Error("Повреждены ведомости 0.40")}
 if(z.land!=null&&(!obj(z.land)||!main(z.land.main)||!['legal','project'].includes(z.land.mode)||!Array.isArray(z.land.parts)||z.land.parts.length>20||!z.land.parts.every(main)))throw Error('Повреждены контуры решения 0.40');
 if(z.parks!=null&&(!Array.isArray(z.parks)||z.parks.length>25||!z.parks.every(p=>obj(p)&&val(p.value)&&val(p.reserve)&&short(p.source)&&(p.scope==null||['housing','all','long','unknown'].includes(p.scope)))))throw Error('Повреждена ведомость источников парковки');
 if(z.checks!=null&&(!obj(z.checks)||Object.entries(z.checks).some(([k,p])=>!['reg','fit','park'].includes(k)||!obj(p)||['src','note','stamp'].some(n=>!short(p[n])))))throw Error('Повреждены отметки проверки 0.40');
 if(z.mainParkingDraft!=null&&(!obj(z.mainParkingDraft)||Object.values(z.mainParkingDraft).some(v=>!val(v))))throw Error('Повреждён черновик парковки');
 if(z.slots!=null&&(!Array.isArray(z.slots)||z.slots.length>8||new Set(z.slots.map(r=>r?.id)).size!==z.slots.length||!z.slots.every(r=>obj(r)&&typeof r.id==='string'&&r.id.length<=45&&typeof r.name==='string'&&r.name.length<=120&&obj(r.snapshot)&&r.snapshot.decision35?.slots==null&&validate(r.snapshot))||(z.slots.length&&!z.slots.some(r=>r.id===z.active))))throw Error('Повреждён список вариантов 0.40');
}
if(s.rso32!=null)(typeof module==='object'?require('./rso-engine.js'):root.RSOEngine).validate(s.rso32);
return s}
function pack(records){return {schema,version:2,app:(typeof module==='object'?require('./release.js'):root.NGRelease).version,normativeReview:'2026-12-21; применимость не подтверждена',createdAt:new Date().toISOString(),records:records.map(x=>({...copy(x),snapshot:copy(validate(x.snapshot))}))}}
function unpack(x){safe(x);const rs=Array.isArray(x)?x:x?.schema===schema&&x.version===2?x.records:null;if(!Array.isArray(rs)||!rs.length||rs.length>2000)throw Error('Неподдерживаемый формат резервной копии');return rs.map(r=>{if(!obj(r)||typeof r.variant!=='string')throw Error('Некорректная запись');return {...r,snapshot:validate(r.snapshot)}})}
function rows(records){const str=Array.from(JSON.stringify(pack(records)));return [[schema,'Не редактировать; полное восстановление'],...Array.from({length:Math.ceil(str.length/6000)},(_,i)=>[i+1,str.slice(i*6000,(i+1)*6000).join('')])]}
function fromRows(r){if(r[0]?.[0]!==schema)throw Error('Не полный снимок');if(r.slice(1).some((x,i)=>Number(x[0])!==i+1||typeof x[1]!=='string'))throw Error('Нарушена последовательность данных');return unpack(JSON.parse(r.slice(1).map(x=>x[1]).join('')))}
const api={schema,pack,unpack,rows,fromRows,validate};if(typeof module==='object')module.exports=api;else root.NGSnapshot=api
})(typeof window==='undefined'?globalThis:window);
