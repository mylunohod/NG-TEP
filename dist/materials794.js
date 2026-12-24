/* Local, optional materials estimates. No corporate defaults or project writes. */
(function(root){
'use strict';
const KIND='ng-tep-corporate-profile',MAX_BYTES=2*1024*1024,MAX_AREA=1e12,MAX_VALUE=Number.MAX_SAFE_INTEGER;
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const own=(o,k)=>Object.hasOwn(o,k);
const safeObject=(o,keys)=>object(o)&&Object.keys(o).every(k=>keys.includes(k));
const text=(v,max=1000)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const number=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=MAX_VALUE;
const finite=v=>number(v)?v:null;
const esc=v=>String(v??'').replace(/[<>&"']/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[k]));
const fmt=v=>number(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:2}):'—';
const precise=v=>number(v)?String(v).replace('.',','):'—';
const codes={
 'MOP-USEFUL':{name:'Доля полезной площади',unit:'доля',basis:'gross',min:0,max:1},
 'CONC-RATIO':{name:'Бетон по КР',unit:'м³/м²',basis:'gross',max:100},
 'REBAR-RATIO':{name:'Арматура по КР',unit:'т/м²',basis:'gross',max:100},
 'MASONRY-RATIO':{name:'Объём кладки',unit:'м³/м²',basis:'gross',max:100},
 'MASONRY-GAS-SHARE':{name:'Газобетон: доля в кладке',unit:'доля',basis:'masonry',max:1},
 'MASONRY-BRICK-SHARE':{name:'Кирпич: доля в кладке',unit:'доля',basis:'masonry',max:1},
 'BRICK-PCS-PER-M3':{name:'Кирпичей на объём кирпичной кладки',unit:'шт./м³',basis:'brick',max:100000},
 'PARTITION-RATIO':{name:'Перегородки',unit:'м²/м²',basis:'gross',max:100},
 'FACADE-RATIO':{name:'Фасад',unit:'м²/м²',basis:'gross',max:100},
 'FACADE-INS-THICK':{name:'Объём утепления на площадь фасада',unit:'м³/м²',basis:'facade',max:10},
 'WINDOW-RATIO':{name:'Остекление',unit:'м²/м²',basis:'apartments',max:100},
 'WINDOW-PVC-SHARE':{name:'Окна ПВХ: доля',unit:'доля',basis:'glazing',max:1},
 'GLAZING-SHARE':{name:'Витражи и прочее остекление: доля',unit:'доля',basis:'glazing',max:1},
 'MOP-RATIO':{name:'МОП',unit:'м²/м²',basis:'apartments',max:100},
 'PARK-RATIO':{name:'Машино-мест на квартиру (продукт)',unit:'шт./кв.',basis:'apartmentsCount',max:100},
 'DOOR-MOP-PER-SECTION':{name:'Дверей МОП на секцию',unit:'шт./секц.',basis:'sections',max:10000},
 'CLASS-PRICE':{name:'Коэффициент стоимости класса',unit:'доля',basis:'price',max:100},
 'TARGET-CONC-RATIO':{name:'Целевой ориентир бетона (не расчёт)',unit:'м³/м²',basis:'gross',max:100},
 'TARGET-REBAR-RATIO':{name:'Целевой ориентир арматуры (не расчёт)',unit:'т/м²',basis:'gross',max:100},
 'TARGET-MASONRY-RATIO':{name:'Целевой ориентир кладки (не расчёт)',unit:'м³/м²',basis:'gross',max:100},
 'TARGET-WINDOW-RATIO':{name:'Целевой ориентир остекления (не расчёт)',unit:'м²/м²',basis:'gross',max:100}
};
Object.values(codes).forEach(Object.freeze);Object.freeze(codes);
const includedKeys=['designExpertise','marketing','realEstate','projectTeam','landscape','onsiteNetworks','land','offsiteNetworks','rso','financing','sales','tax','reserve','other'];
function fail(message){throw Error(message)}
function validateProfile(raw){
 if(!safeObject(raw,['kind','version','profileName','classes','budget','parameters','sources','notes'])||raw.kind!==KIND||raw.version!==1||!text(raw.profileName,120))fail('Неверный формат локального профиля (версия 1).');
 if(!Array.isArray(raw.classes)||raw.classes.length<1||raw.classes.length>16)fail('Нужны классы жилья: от 1 до 16.');
 const seen=new Set(),classes=raw.classes.map(c=>{
  if(!safeObject(c,['id','label','coefficients'])||typeof c.id!=='string'||!/^[a-z0-9][a-z0-9-]{0,39}$/.test(c.id)||seen.has(c.id)||!text(c.label,80)||!object(c.coefficients))fail('Неверный или повторяющийся класс жилья.');
  seen.add(c.id);const coefficients={};
  for(const [k,v] of Object.entries(c.coefficients)){
   if(!own(codes,k)||!(v===null||number(v)&&v<=codes[k].max))fail('Недопустимый коэффициент: '+k);
   if(v===0&&k==='MOP-USEFUL')fail('Коэффициент полезной площади должен быть больше нуля.');
   coefficients[k]=v;
  }
  for(const [a,b] of [['MASONRY-GAS-SHARE','MASONRY-BRICK-SHARE'],['WINDOW-PVC-SHARE','GLAZING-SHARE']]){
   const x=coefficients[a],y=coefficients[b];
   if(number(x)&&number(y)&&Math.abs(x+y-1)>1e-8)fail('Доли материалов класса '+c.label+' не образуют единицу.');
  }
  return {id:c.id,label:c.label,coefficients};
 });
 let budget=null;
 if(raw.budget!=null){
  const b=raw.budget;
  if(!safeObject(b,['rate','basis','rateIncludesClassCoefficients','included','sourceNote'])||b.basis!=='realizable'||!number(b.rate)||b.rate===0||b.rateIncludesClassCoefficients!==true||!safeObject(b.included,includedKeys)||!Object.values(b.included).every(x=>x===true||x===false||x===null)||!text(b.sourceNote,3000))fail('Неполная бюджетная часть профиля: ставка, база, коэффициенты и источник.');
  budget={rate:b.rate,basis:b.basis,rateIncludesClassCoefficients:true,included:{...b.included},sourceNote:b.sourceNote};
 }
 const parameters=[];
 if(raw.parameters!=null){
  if(!Array.isArray(raw.parameters)||raw.parameters.length>500)fail('Слишком много параметров профиля.');
  for(const p of raw.parameters){
   if(!safeObject(p,['row','section','label','value','unit','code','note'])||!Number.isSafeInteger(p.row)||p.row<1||p.row>100000||!text(p.label,500)||!(p.value===null||typeof p.value==='number'&&Number.isFinite(p.value)&&Math.abs(p.value)<=MAX_VALUE||typeof p.value==='string'&&p.value.length<=500)||!['section','unit','code','note'].every(k=>p[k]===undefined||typeof p[k]==='string'&&p[k].length<=(k==='note'?3000:300)))fail('Повреждён параметр профиля.');
   parameters.push({...p});
  }
 }
 const sources={coefficients:{}};
 if(raw.sources!=null){
  if(!safeObject(raw.sources,['coefficients','parameters'])||!object(raw.sources.coefficients)||!Object.keys(raw.sources.coefficients).every(k=>own(codes,k))||!(raw.sources.parameters==null||text(raw.sources.parameters,300)))fail('Некорректные ссылки на исходные нормы.');
  sources.coefficients={};
  for(const [k,s] of Object.entries(raw.sources.coefficients)){
   if(!safeObject(s,['source','year','location','note'])||!['source','year','location','note'].every(f=>s[f]===undefined||typeof s[f]==='string'&&s[f].length<=(f==='note'?3000:300)))fail('Некорректные реквизиты коэффициента.');
   sources.coefficients[k]={...s};
  }
  if(raw.sources.parameters!=null)sources.parameters=raw.sources.parameters;
 }
 if(raw.notes!=null&&(!Array.isArray(raw.notes)||raw.notes.length>20||!raw.notes.every(x=>text(x,3000))))fail('Некорректные замечания профиля.');
 return {kind:KIND,version:1,profileName:raw.profileName,classes,budget,parameters,sources,notes:raw.notes?raw.notes.slice():[]};
}
function parseProfile(value){
 if(typeof value!=='string'||value.length>MAX_BYTES)fail('Файл профиля превышает 2 МБ или нечитаем.');
 let raw;try{raw=JSON.parse(value)}catch{fail('Не удалось прочитать JSON профиля.')}
 return validateProfile(raw);
}
function inputNumber(v){if(v===null||v===undefined||v==='')return null;const t=typeof v==='string'?v.trim().replace(',','.'):v;if(t==='')return null;const n=typeof t==='number'?t:typeof t==='string'&&/^\d+(?:\.\d+)?$/.test(t)?Number(t):NaN;return number(n)&&n<=MAX_AREA?n:null;}
const product=(a,b)=>a!==null&&b!==null?finite(a*b):null;
function estimate(profile,classId,inputs={}){
 const p=validateProfile(profile),cl=p.classes.find(c=>c.id===classId);if(!cl)fail('Выберите известный класс жилья.');
 const coefficient=k=>own(cl.coefficients,k)?finite(cl.coefficients[k]):null;
 const issues=[],rows=[],notes=[],read=k=>inputNumber(inputs[k]);
 const method=inputs.grossMethod||'explicit';
 for(const k of [method==='derived'?'realizableArea':'grossArea','apartmentsArea','facadeArea']){
  if(inputs[k]!==null&&inputs[k]!==undefined&&String(inputs[k]).trim()!==''&&read(k)===null)issues.push('Неверное или слишком большое значение площади: '+k);
 }
 let gross=read('grossArea'),apartments=read('apartmentsArea'),realizable=method==='derived'?read('realizableArea'):null,manualFacade=read('facadeArea'),grossSource=gross===null?'Общая площадь здания не указана':'Общая площадь введена по проекту / заданию';
 if(method!=='explicit'&&method!=='derived')fail('Неизвестный метод общей площади.');
 if(method==='derived'){
  const ratio=coefficient('MOP-USEFUL');
  gross=null;grossSource='Деление допустимо лишь для всей сопоставимой реализуемой площади и коэффициента выбранного класса';
  if(inputs.compatibleScope!==true)issues.push('Подтвердите, что полная реализуемая площадь сопоставима с коэффициентом полезной площади (весь объект, одна методика).');
  else if(realizable===null||realizable<=0||ratio===null||ratio<=0)issues.push('Нужны положительная полная реализуемая площадь и коэффициент полезной площади класса.');
  else {gross=finite(realizable/ratio);if(gross!==null&&gross>MAX_AREA)gross=null;grossSource='Условная общая площадь: '+precise(realizable)+' м² / '+precise(ratio)+' (коэффициент класса). Не переносится в ТЭП и КПЗ.';}
 }
 if(gross===0){gross=null;issues.push('Общая площадь здания должна быть больше нуля.');}
 if(gross!==null&&((apartments!==null&&apartments>gross)||(realizable!==null&&realizable>gross))){
  issues.push('Площади относятся к разным контурам или превышают общую площадь. Необходимо сверить исходные данные.');gross=null;apartments=null;manualFacade=null;
 }
 if(issues.some(t=>t.startsWith('Неверное'))) {gross=null;apartments=null;manualFacade=null;}
 const bases={gross,apartments,realizable,facade:manualFacade};
 const source=k=>{const s=p.sources?.coefficients?.[k];return [s?.source,s?.year,s?.location].filter(Boolean).join(' · ')||'Локальный профиль · '+k;};
 const add=(id,label,unit,k,b,baseLabel,v=product(b,coefficient(k)),detail='')=>{
  let coeff=coefficient(k);rows.push({id,label,unit,value:v===null?null:finite(v),base:b,coefficient:coeff,baseLabel,coefficientCode:k,source:source(k),
   formula:b===null||coeff===null?'Нет совместимой базы или коэффициента':precise(b)+' × '+precise(coeff)+' = '+fmt(v),
   detail:detail||p.sources?.coefficients?.[k]?.note||''});
  return v===null?null:finite(v);
 };
 add('concrete','Бетон по КР','м³','CONC-RATIO',gross,'Общая площадь здания');
 add('rebar','Арматура по КР','т','REBAR-RATIO',gross,'Общая площадь здания');
 const masonry=add('masonry','Кладка всего','м³','MASONRY-RATIO',gross,'Общая площадь здания');
 const glazing=add('glazing','Остекление всего','м²','WINDOW-RATIO',apartments,'Площадь квартир');
 add('mop','Площадь МОП','м²','MOP-RATIO',apartments,'Площадь квартир');
 const facade=manualFacade!==null?manualFacade:add('facade','Площадь фасада','м²','FACADE-RATIO',gross,'Общая площадь здания');
 if(manualFacade!==null)rows.push({id:'facade',label:'Площадь фасада',unit:'м²',value:facade,source:'Явный ввод пользователя',formula:'Из исходных данных: '+fmt(facade)+' м²',detail:'Оценочный коэффициент фасада не используется.'});
 bases.facade=facade;
 const primary=rows.length;
 add('partitions','Перегородки','м²','PARTITION-RATIO',gross,'Общая площадь здания');
 add('gasBlocks','Газобетон в объёме кладки','м³','MASONRY-GAS-SHARE',masonry,'Объём кладки всего');
 const brick=add('brick','Кирпичная кладка','м³','MASONRY-BRICK-SHARE',masonry,'Объём кладки всего');
 add('brickPieces','Кирпич (ориентировочный расчётный расход)','шт.','BRICK-PCS-PER-M3',brick,'Объём кирпичной кладки');
 add('pvc','Окна ПВХ','м²','WINDOW-PVC-SHARE',glazing,'Остекление всего');
 add('otherGlazing','Витражи / прочее остекление','м²','GLAZING-SHARE',glazing,'Остекление всего');
 add('insulation','Объём утеплителя фасада (условно)','м³','FACADE-INS-THICK',facade,'Площадь фасада');
 if(gross===null)notes.push('Без общей площади здания (включая соответствующую подземную часть по принятой методике) нельзя оценить бетон, арматуру, кладку и фасад по общей площади.');
 if(apartments===null)notes.push('Без отдельной площади квартир нельзя оценить остекление и МОП.');
 notes.push('Нормы класса — укрупнённые корпоративные ориентиры, не требования СП и не ведомость работ. Целевые нормы и коэффициент стоимости не используются как расход материалов.');
 return {classId:cl.id,classLabel:cl.label,bases,grossSource,rows,primary,notes,issues};
}
const profiles=new WeakMap(),mounted=new Set();
function stateKey(s){const o=s.opt||{},land=s.gip?.land||{},site=s.planning?.site||{};return JSON.stringify([o.name||'',o.region||'',o.scope||'',land.cad||site.cad||'']);}
function record(s){
 if(!object(s))fail('Требуется открытый проект.');
 const key=stateKey(s),e=profiles.get(s);if(e&&e.key===key)return e;
 const next={key,profile:null,drafts:new Map()};profiles.set(s,next);return next;
}
function setProfile(raw,s){
 const p=validateProfile(raw),e=record(s);
 e.profile=p;e.drafts.clear();return p;
}
function clearProfile(s){if(object(s))profiles.delete(s);}
function getProfile(s){return record(s).profile;}
function defaults(s){
 const fallback={context:'',apartmentsArea:null,source:'Площадь квартир не найдена в ТЭП.',reason:''};
 try{
  if(!root.PlanningEngine?.study)return fallback;
  const d=root.PlanningEngine.study(s);
  if(d.contextError||d.areaError)return {...fallback,reason:d.contextError||d.areaError,context:'blocked:'+String(d.contextError||d.areaError)};
  if(d.hasTEP){
   const M=root.Model;
   const aggregate=M.aggregate(s.houses||[],M.options(s),s.shared||{},s.audit||{}),v=aggregate.v;
   const a=finite(v.area);return {context:JSON.stringify(['facts',a,v.sales,v.gfa,v.land,s.houses?.map(h=>[h.name,h.area,h.sales,h.gfa,h.apartments])]),apartmentsArea:a,
    source:a===null?'В ТЭП нет полной суммы площадей квартир.':'Площадь квартир из текущих ТЭП; сверить методику.',reason:''};
  }
  if(s.opt?.scope!=='shared'||d.z?.error)return {...fallback,reason:d.z?.error||'Нужен общий контур.',context:'no-concept:'+String(d.z?.error||'')};
  const i=Number(s.gip?.normative?.quick?.passportCase),index=Number.isInteger(i)&&i>=0&&i<3?i:1,r=d.z?.rows?.[index];
  if(!r||r.error||!(r.q>0))return {...fallback,reason:r?.error||'Вариант недоступен.',context:'unavailable:'+index};
  return {context:JSON.stringify(['concept',index,r.name,r.area,r.gfa,r.q,d.land,r.fl]),apartmentsArea:finite(r.area),source:'Площадь квартир · выбранный сценарий '+r.name+' (оценка, не общая или реализуемая площадь).',reason:''};
 }catch{return fallback}
}
function draft(s,e){
 const base=defaults(s);if(!e.drafts.has(base.context)){
  if(e.drafts.size>=12)e.drafts.delete(e.drafts.keys().next().value);
  e.drafts.set(base.context,{classId:'',grossMethod:'explicit',grossArea:'',realizableArea:'',compatibleScope:false,apartmentsArea:base.apartmentsArea??'',facadeArea:'',apartmentSource:base.source});
 }
 return {d:e.drafts.get(base.context),base};
}
function mount(host,opts={}){
 if(!host||typeof opts.read!=='function')return;
 const view={host,opts};for(const x of mounted)if(x.host===host)mounted.delete(x);mounted.add(view);draw(view);
}
function refresh(state){for(const x of mounted){if(!x.host.isConnected){mounted.delete(x);continue}if(!state||x.opts.read()===state)draw(x);}}
function draw(view){
 const {host,opts}=view,s=opts.read();if(!object(s)){host.innerHTML='';return;}
 const e=record(s),profile=e.profile,{d,base}=draft(s,e),id='materials794';
 const allow=opts.allowImport!==false;
 host.innerHTML='<section class="m794" id="'+id+'"><h3>Объёмы основных материалов · оценка</h3><p class="hint">Локальный профиль класса жилья. Данные не отправляются на сервер, не меняют ТЭП, КПЗ, нормативы или бюджет и не добавляются в общие отчёты автоматически. После перезагрузки профиль нужно загрузить снова.</p>'+
 (profile?'<p><b>'+esc(profile.profileName)+'</b> · '+profile.classes.length+' классов · '+profile.parameters.length+' дополнительных параметров сохранено в загруженном профиле, в этой оценке не используются.</p>':'<p class="hint">Профиль ещё не загружен. Справочные коэффициенты не подставляются.</p>')+
 (allow?'<label class="m794upload">Загрузить локальный профиль JSON<input type="file" accept=".json,application/json" data-m794-file></label>':'<p class="hint">Загрузите общий профиль в форме экономики выше.</p>')+
 (profile&&allow?'<button type="button" class="m794clear" data-m794-clear>Очистить локальный профиль</button>':'')+'<p data-m794-status role="status"></p>'+
 (profile?'<div class="m794fields"><label>Класс жилья<select data-m794-key="classId"><option value="">Выберите класс</option>'+profile.classes.map(c=>'<option value="'+esc(c.id)+'" '+(d.classId===c.id?'selected':'')+'>'+esc(c.label)+'</option>').join('')+'</select></label>'+
 '<label>Площадь квартир, м²<input type="number" min="0" step="any" data-m794-key="apartmentsArea" value="'+esc(d.apartmentsArea)+'" placeholder="Нет данных"><small>'+esc(d.apartmentSource)+'</small></label>'+
 '<label>Основание общей площади<select data-m794-key="grossMethod"><option value="explicit" '+(d.grossMethod==='explicit'?'selected':'')+'>Явная общая площадь</option><option value="derived" '+(d.grossMethod==='derived'?'selected':'')+'>Условно по полной реализуемой</option></select></label>'+
 (d.grossMethod==='explicit'?'<label>Общая площадь здания, м²<input type="number" min="0" step="any" data-m794-key="grossArea" value="'+esc(d.grossArea)+'" placeholder="По проекту / заданию"><small>Не площадь для КПЗ и не площадь квартир.</small></label>':
 '<label>Полная реализуемая площадь, м²<input type="number" min="0" step="any" data-m794-key="realizableArea" value="'+esc(d.realizableArea)+'" placeholder="Весь объект"><small>Не подставляется из продажи только жилья.</small></label><label class="m794check"><input type="checkbox" data-m794-key="compatibleScope" '+(d.compatibleScope?'checked':'')+'> Подтверждаю сопоставимость полной реализуемой площади с коэффициентом полезной площади класса.</label>')+
 '</div><details><summary>Уточнение фасада (необязательно)</summary><label>Площадь фасада по проекту, м²<input type="number" min="0" step="any" data-m794-key="facadeArea" value="'+esc(d.facadeArea)+'" placeholder="Нет данных"></label><p class="hint">При отсутствии — ориентир по явно заданной общей площади.</p></details><div data-m794-results></div>':'')+'</section>';
 const say=msg=>{const x=host.querySelector('[data-m794-status]');if(x)x.textContent=msg;};
 const file=host.querySelector('[data-m794-file]');
 if(file)file.onchange=async()=>{
  const f=file.files?.[0];if(!f)return;
  try{if(f.size>MAX_BYTES)fail('Файл профиля превышает 2 МБ.');const parsed=parseProfile(await f.text());
   if(opts.read()!==s||stateKey(s)!==e.key)fail('Проект изменился во время загрузки. Выберите профиль заново.');
   setProfile(parsed,s);draw(view);say('Локальный профиль проверен и загружен.');}
  catch(err){say(err.message||'Не удалось загрузить профиль.');}
  file.value='';
 };
 const clear=host.querySelector('[data-m794-clear]');if(clear)clear.onclick=()=>{clearProfile(s);draw(view);say('Профиль очищен из модуля объёмов. Экономическая модель не изменена.');};
 const onChange=el=>{const k=el.dataset.m794Key;if(opts.read()!==s||stateKey(s)!==e.key)return;d[k]=el.type==='checkbox'?el.checked:el.value;if(k==='apartmentsArea')d.apartmentSource='Вручную для укрупнённой оценки; не меняет ТЭП.';if(k==='grossMethod'||k==='classId')draw(view);else renderResults();};
 for(const el of host.querySelectorAll('[data-m794-key]'))el.onchange=()=>onChange(el);
 function renderResults(){
  const target=host.querySelector('[data-m794-results]');if(!target)return;
  if(!d.classId){target.innerHTML='<p class="hint">Выберите класс жилья для расчёта. Коэффициенты другого класса не применяются.</p>';return;}
  if(base.reason){target.innerHTML='<p class="hint">Расчёт текущего проекта недоступен: '+esc(base.reason)+'</p>';return;}
  let calc;try{calc=estimate(e.profile,d.classId,d);}catch(err){target.textContent=err.message;return;}
  const table=rows=>'<div class="m794scroll"><table><thead><tr><th>Показатель</th><th>Оценка</th><th>Формула / источник</th></tr></thead><tbody>'+rows.map(r=>'<tr><th>'+esc(r.label)+'</th><td>'+fmt(r.value)+(r.value===null?'':' '+esc(r.unit))+'</td><td>'+esc(r.formula)+'<small>'+esc(r.baseLabel||'')+(r.baseLabel?' · ':'')+esc(r.source)+'</small></td></tr>').join('')+'</tbody></table></div>';
  target.innerHTML='<p class="hint"><b>Общая площадь:</b> '+fmt(calc.bases.gross)+(calc.bases.gross===null?'':' м²')+' · '+esc(calc.grossSource)+'</p>'+
   (calc.issues.length?'<ul class="m794issues">'+calc.issues.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+
   table(calc.rows.slice(0,calc.primary))+'<details><summary>Дополнительные объёмы и состав материалов</summary>'+table(calc.rows.slice(calc.primary))+'</details>'+
   '<p class="hint">'+calc.notes.map(esc).join(' ')+'</p>';
 }
 renderResults();
}
const api={KIND,codes,validateProfile,parseProfile,estimate,setProfile,useProfile:setProfile,clearProfile,getProfile,mount,refresh};
if(typeof module==='object')module.exports=api;else root.Materials794=api;
})(globalThis);
