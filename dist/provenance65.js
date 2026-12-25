(function(root){
'use strict';
const node=typeof module==='object',dep=(file,global)=>node?require('./'+file):root[global];
const L=()=>dep('land-doc-engine','LandDocs'), P=()=>dep('planning-engine','PlanningEngine'), M=()=>dep('model','Model'), R=()=>dep('readiness53-engine','Readiness53'), V=()=>dep('review34-engine','Review34'), E=()=>dep('engineering-engine','Engineering19'), N=()=>dep('net54','Net54'), C=()=>dep('concept63','Concept63'), S=()=>dep('rso-engine','RSOEngine'), I=()=>dep('input60','Input60');
const kindLabels={input:'Введённое поле',document:'Документ / сверка',calculated:'Расчёт программы',unknown:'Не установлен'};
const statuses={unverified:'Требует сверки',recorded:'Есть отметка сверки',accepted:'Принято при импорте',stale:'Устарело / не применять',estimate:'Условная оценка',calculated:'Получено расчётом',missing:'Нет данных',invalid:'Некорректное значение',na:'Не применяется по основанию'};
const disclaimer='Реестр показывает происхождение и состояние исходных данных в проекте, а не утверждает их достоверность. Введённое поле без истории не доказывает ручной ввод или документ-источник. Импорт и отметка сверки не являются официальным подтверждением, расчётная оценка не является нагрузкой заявки или ТУ.';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=v=>String(v??'').trim(), filled=v=>v!=null&&clean(v)!=='', show=v=>v==null||v===''?'—':Number.isFinite(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:8}):String(v);
const known=v=>typeof v==='string'&&v.trim().length>0&&!/^(?:[-—–?.\s]+|нет(?: данных| документа| сведений)?|не (?:проверено|указано|задано|установлено)|неизвестно|уточнить|unknown|n\/a|б\/?н)$/i.test(v.trim());
const unitLand={land:'м²',minArea:'м²',maxArea:'м²',maxKz:'%',maxKpd:'д. ед.',maxHeight:'м',maxFloors:'эт.'};
const fieldsLand={cad:'Кадастровые номера',land:'Площадь ЗУ',address:'Адрес / ориентир',zone:'Территориальная зона',vriText:'ВРИ (текст)',vri:'Допустимость МКД (отметка)',minArea:'Минимальная площадь ЗУ',maxArea:'Максимальная площадь ЗУ',maxKz:'Максимальный процент застройки',maxKpd:'Предельный КПЗ',maxHeight:'Предельная высота',maxFloors:'Предельная этажность',offsetsText:'Отступы',zonesText:'ЗОУИТ (текст)',redLines:'Красные линии',heritage:'ОКН / охранные ограничения',regStatus:'Градостроительный регламент',floorTable:'Кз / КПЗ по этажности',gpzu:'Реквизиты ГПЗУ',pzz:'Реквизиты ПЗЗ',egrn:'Реквизиты ЕГРН',dpt:'Реквизиты ДПТ / ППТ / ПМТ',excluded:'Площадь исключаемых зон'};
const metrics={area:['Площадь квартир','м²'],apartments:['Квартиры','шт.'],sales:['Реализуемая площадь','м²'],commercial:['Коммерческая площадь','м²'],gfa:['Надземная площадь','м²'],footprint:['Пятно зданий','м²'],land:['Площадь ЗУ','м²'],population:['Жители','чел.'],long:['Места длительного хранения','м/м'],short:['Гостевые места','м/м'],longIn:['Длительные на ЗУ','м/м'],shortIn:['Гостевые на ЗУ','м/м'],publicNeed:['Потребность коммерции','м/м'],publicActual:['Места коммерции','м/м'],publicIn:['Общественные на ЗУ','м/м'],ev:['Места с зарядкой','м/м'],green:['Озеленение','м²'],kids:['Детские площадки','м²'],sport:['Спортивные площадки','м²'],rest:['Отдых','м²'],utility:['Хозяйственные площадки','м²'],doo:['Детские сады (введено)','мест'],school:['Школы (введено)','мест'],historicNeed:['Жилые места по историческому заданию','м/м'],historicActual:['Жилые места по проекту исторической проверки','м/м'],unclassified:['Места без классификации','м/м'],ageDoo:['Дети дошкольного возраста','чел.'],ageSchool:['Дети школьного возраста','чел.'],ageSenior:['Старшая группа','чел.'],electric:['Электромобили / гибриды','м/м']};
const names={power:'Электроснабжение',water:'Водоснабжение',sewer:'Бытовые стоки',heat:'Теплоснабжение',rain:'Ливневая канализация',fire:'Пожарная вода',gas:'Газоснабжение',tel:'Связь'};
const optLabels={region:'Территория / пакет норм',scope:'Состав расчётного контура',contour:'Тип территории',stage:'Стадия',housingClass:'Класс жилья',popMode:'Метод определения населения',reduction:'Режим корректировки парковок'};
const groupNames=['Участок и документы','ТЭП и проектные поля','Нормативы и баланс','Инженерные исходные данные','Нагрузки, заявки и ТУ'];
const units=['м³/сут','м³/ч','л/с','кВт','м²','м³','%','В','Вт/м²','°C·сут','Вт/(м³·°C)','°C','ч','л/(с·га)','кВт·ч/м³','шт.'];
function splitLabel(label){const u=units.find(v=>label.endsWith(', '+v));return u?[label.slice(0,-(u.length+2)),u]:[label,''];}
function unitValue(value,unit){if(!filled(value))return {value:null,status:'missing'};if(unit){const n=M().n(value);return Number.isFinite(n)&&n>=0?{value:n,status:'unverified'}:{value:clean(value),status:'invalid'};}return {value:clean(value),status:'unverified'};}
function assess(s){
 const rows=[],d=P().study(s),ready=R().inspect(s),g=s.gip?.land||{},pl=s.planning?.site?.demo?{}:s.planning?.site||{},conf=d.concept||!!s.planning?.optimization49;
 const excel=P().excelTrace(s),imp=s.import27||{}, imported=(v,old)=>filled(v)&&filled(old)&&String(v)===String(old),scope=d.scope||'ЖК', area=groupNames[0],tep=groupNames[1],norm=groupNames[2],eng=groupNames[3],net=groupNames[4];
 const add=(id,group,label,scope,value,unit,kind,status,source,detail,jump)=>rows.push({id,group,label,scope,value:value??null,unit:unit||'',kind,kindLabel:kindLabels[kind],status,statusLabel:statuses[status],source:source||'',detail:detail||'',jump:jump||''});
 const raw=(id,group,label,scope,value,unit,source,jump,detail='',status)=>{
   const p=unitValue(value,unit),st=status||p.status;
   add(id,group,label,scope,p.value,unit,p.value==null?'unknown':'input',st,source,detail||'Значение поля проекта; исходный документ и способ заполнения не зафиксированы.',jump);
 };
 const calc=(id,group,label,scope,val,unit,source,detail,jump,status='calculated')=>add(id,group,label,scope,Number.isFinite(val)?val:val==null?null:typeof val==='string'?val:null,unit,val==null?'unknown':'calculated',val==null&&status!=='stale'?'missing':status,source,detail,jump);
 const docs=Object.fromEntries(ready.documents.map(a=>[a.key,a]));
 for(const [key,label] of Object.entries({...fieldsLand,...Object.fromEntries(Object.keys(g).filter(k=>!(k in fieldsLand)&&typeof g[k]!=='object'&&filled(g[k])).map(k=>[k,L().fields[k]||k]))})){
   const value=g[key],p=g.provenance?.[key],sources=Array.isArray(p?.sources)?p.sources.filter(x=>x&&known(x.file)):[],u=unitLand[key]|| (key==='excluded'?'м²':'');
   if(p&&sources.length){
     const orig=sources.map(x=>[x.file,x.page?'стр. '+x.page:'',x.kind?({gpzu:'ГПЗУ',pzz:'ПЗЗ',egrn:'ЕГРН',other:'документ'}[x.kind]||x.kind):'',x.ocr?'OCR (сверить обозначения)':'текст документа'].filter(Boolean).join(' · ')).join(' | ');
     const same=String(value??'')===String(p.value??''),stale=L().stale(g,p)||L().contextError(s,p.parcel||g.cad)||!!(p.parcel&&s.opt?.scope==='separate');
     const ref='Импорт: '+orig;
     const detail=[p.acceptedAt?'Дата принятия: '+p.acceptedAt:'',p.readNotice?String(p.readNotice).slice(0,2000):'',...sources.map(x=>x.quote?('Фрагмент: '+x.quote):'')].filter(Boolean).join(' | ');
     const a=unitValue(value,u);
     if(!filled(value))add('land:'+key,area,label,scope,null,u,'unknown','missing',ref,'Поле было очищено после импорта, прежнее значение: '+show(p.value)+'. '+detail,'gipland');
     else if(!same)add('land:'+key,area,label,scope,a.value,u,'input',a.status,'Поле изменено после импорта; прежний '+ref,'Прежнее значение: '+show(p.value)+'. '+detail,'gipland');
     else if(a.status==='invalid')add('land:'+key,area,label,scope,a.value,u,'document','invalid',ref,detail,'gipland');
     else{
       const marked=sources.every(x=>docs[x.kind]?.state==='record');
       add('land:'+key,area,label,scope,a.value,u,'document',stale?'stale':p.autoRead?'unverified':'accepted',ref,(stale?'Кадастровая привязка импорта неактуальна. ':p.autoRead?'Считано автоматически из исходного документа; оригинал и применимость требуют сверки. ':marked?'Есть отдельная отметка сверки вида документа (не подтверждение каждой цифры). ':'Принято пользователем; оригинал и применимость проверить. ')+detail,'gipland');
     }
   }else raw('land:'+key,area,label,scope,value,u,'Паспорт участка','gipland');
 }
 for(const x of ready.documents){
   const rec=x.record||{},recorded=!!x.record;
   const val=[rec.doc||x.source,rec.edition].filter(Boolean).join(' · ');
   const status=x.state==='stale'?'stale':x.state==='record'?'recorded':x.state==='na'?'na':val?'unverified':'missing';
   add('doc:'+x.key,area,x.label,scope,val||null,'',recorded?'document':val?'input':'unknown',status,recorded?'Реестр сверки документов':val?'Реквизиты (без отдельной отметки)': '',[x.action,rec.reviewer,rec.checkedAt,rec.note].filter(Boolean).join(' · '),x.jump);
 }
 const limitKeys={land:['Площадь ЗУ','м²'],cad:['Кадастровые номера',''],zone:['Территориальная зона',''],kz:['КЗ, предел','%'],kpd:['КПЗ, предел','д. ед.'],floors:['Этажность, предел','эт.'],height:['Высота, предел','м'],floorTable:['Кз / КПЗ по этажности',''],regStatus:['Регламент',''],vri:['ВРИ (текст)',''],excluded:['Исключаемые зоны','м²']};
 for(const [k,[label,u]] of Object.entries(limitKeys))raw('planning:'+k,area,'Концепция · '+label,scope,pl[k],u,'Поле раздела концепции','plot',s.planning?.site?.demo?'Демонстрационная концепция не применяется к исходным данным проекта.':'Происхождение переноса не фиксируется в этом поле. Сопоставьте с паспортом участка.');
 const landVal=d.land>0?d.land:null;
 const landRow=rows.find(x=>x.id==='land:land');
 if(d.landSource.startsWith('Паспорт')&&landRow?.value===landVal&&landVal!=null){
   add('effective:land',area,'Расчётная площадь ЗУ',scope,landVal,'м²',landRow.kind,landRow.status,landRow.source,d.landSource+' · '+landRow.detail,'plot');
 }else if(s.opt?.scope==='separate')calc('effective:land',area,'Расчётная площадь ЗУ',scope,landVal,'м²',d.landSource,'Сумма площадей отдельных участков по ТЭП; проверить контуры.','calc');
 else if(s.opt?.scope==='shared'&&d.landSource.startsWith('ТЭП')&&imported(s.shared?.land,imp.land))add('effective:land',area,'Расчётная площадь ЗУ',scope,landVal,'м²','document',excel.status,excel.source,'Значение совпадает со снимком импорта. Оригинал требует сверки.','plot');
 else raw('effective:land',area,'Расчётная площадь ЗУ',scope,landVal,'м²',d.landSource,'plot','При совпадении с импортом происхождение всё равно не устанавливается без записи о переносе.');
 const src=s.decision35?.tepSource||'Источник ТЭП не указан';
 for(const [k,label] of Object.entries(optLabels))raw('opt:'+k,tep,label,scope,s.opt?.[k],'','Настройки проекта','edit');
 for(const [i,h] of (s.houses||[]).entries()){
   const name=h.name||'Дом '+(i+1),nv=M().normalize(h),old=imp.houses?.[i],sameHouse=old&&filled(h.name)&&String(h.name)===String(old.name)&&imp.houses.filter(x=>x.name===old.name).length===1&&(s.houses||[]).filter(x=>x.name===h.name).length===1;
   for(const [k,[label,u]] of Object.entries(metrics)){
     if(k==='land'&&s.opt?.scope==='shared'||!filled(h[k])&&!['apartments','area','sales','commercial','gfa','footprint','population','land'].includes(k))continue;
     if(h.method==='mix'&&['apartments','area'].includes(k))calc('house:'+i+':'+k,tep,label,name,nv[k],u,'Квартирография · '+src,'Итог из количества и средних площадей по типам.','calc',conf?'estimate':'calculated');
     else if(sameHouse&&imported(h[k],old[k])&&nv[k]!=null)add('house:'+i+':'+k,tep,label,name,nv[k],u,'document',excel.status,excel.source,'Значение и запись дома совпадают со снимком, не подтверждение исходного файла. '+src,'calc');
     else add('house:'+i+':'+k,tep,label,name,nv[k]??(filled(h[k])?clean(h[k]):null),u,filled(h[k])?'input':'unknown',!filled(h[k])?'missing':nv[k]==null?'invalid':'unverified',src,sameHouse&&filled(old[k])?'Значение отличается от снимка импорта Excel: было '+show(old[k])+'.':'Поле дома № '+(i+1)+'; запись об исходном документе по каждой цифре отсутствует.','calc');
   }
   if(sameHouse&&imported(h.floors,old.floors)&&Number.isSafeInteger(M().n(h.floors))&&M().n(h.floors)>0)add('house:'+i+':floors',tep,'Этажность',name,M().n(h.floors),'эт.','document',excel.status,excel.source,'Совпадает с записью импорта; сверка оригинала отдельно.','calc');else raw('house:'+i+':floors',tep,'Этажность',name,h.floors,'эт.',src,'calc',sameHouse&&filled(old.floors)?'Значение отличается от снимка импорта Excel: было '+show(old.floors)+'.':'');
   if(h.method==='mix')for(const [j,m] of (h.mix||[]).entries()){
    raw('house:'+i+':mix:'+j+':count',tep,'Квартирография '+(j+1)+' · количество',name,m.count,'шт.',src,'calc');
    raw('house:'+i+':mix:'+j+':avg',tep,'Квартирография '+(j+1)+' · средняя площадь',name,m.avg,'м²',src,'calc');
   }
 }
 const aggregate=M().aggregate(s.houses||[],M().options(s),s.shared||{},s.audit||{});
 if(s.opt?.scope==='shared')for(const [k,[label,u]] of Object.entries(metrics)){
  if(!['land','long','short','longIn','shortIn','publicNeed','publicActual','publicIn','ev','green','kids','sport','rest','utility','doo','school','unclassified','historicNeed','historicActual','ageDoo','ageSchool','ageSenior','electric'].includes(k))continue;
  const v=M().fieldValue(k,s.shared?.[k]);if(k==='land'&&imported(s.shared?.land,imp.land)&&v!=null){add('shared:land',tep,label,'Общий ЗУ',v,u,'document',excel.status,excel.source,'Совпадает со снимком импорта; не подтверждение выписки ЕГРН.','calc');continue;}add('shared:'+k,tep,label,'Общий ЗУ',v??(filled(s.shared?.[k])?clean(s.shared[k]):null),u,filled(s.shared?.[k])?'input':'unknown',!filled(s.shared?.[k])?'missing':v==null?'invalid':'unverified',src,'Поле общего участка; при пустом вводе расчёт может использовать сумму по домам.','calc');
 }
 for(const [key,label,u] of [['elec','Жилые вводы','кВт'],['waterAll','Вода','м³/сут'],['sewer','Стоки','м³/сут'],['heatAll','Тепло','кВт']])raw('legacy:tu:'+key,net,'Прежний паспорт · ТУ '+label,scope,s.gip?.normative?.limits?.[key],u,'Поле инженерного паспорта ТЭП','eng','Лимит старого паспорта, не ТУ конкретного расчётного контура РСО. Не суммировать и не переносить автоматически.');
 if(d.concept){
  const values=d.metrics||[];
  values.forEach(([label,u,v],i)=>calc('selected:'+i,tep,label,'Выбранная концепция',v,u,d.ref,'Условный сценарий; '+d.assumptions,'calc','estimate'));
  if(!values.length)add('selected:none',tep,'Выбранная концепция',scope,null,'','unknown','missing',d.ref,d.z?.error||d.z?.rows?.[d.idx]?.error||'Нет допустимого выбранного варианта.','calc');
  (d.zones||[]).filter(([l])=>l!=='Исключённые зоны').forEach(([l,v],i)=>calc('balance:'+i,norm,l,'Выбранная концепция',v,'м²',d.ref,'Расчётный баланс, не подтверждённая геометрия размещения.','plot','estimate'));
 }else{
  for(const [k,[label,u]] of Object.entries(metrics)){
   const v=aggregate.v[k],sh=rows.find(x=>x.id==='shared:'+k);
   if(sh&&v!=null&&v===sh.value&&filled(s.shared?.[k]))add('total:'+k,tep,label,'Итого ЖК · введённые ТЭП',v,u,sh.kind,sh.status,sh.source,'Прямой ввод общего участка имеет приоритет; это не автоматически просуммированные значения домов.','calc');
   else calc('total:'+k,tep,label,'Итого ЖК · введённые ТЭП',v,u,src,'Агрегирование ТЭП; отсутствующее значение не подменяется нулём.','calc',conf?'estimate':'calculated');
  }
  for(const [k,label,u] of [['pop','Расчётное население','чел.'],['l','Потребность длительных мест','м/м'],['g','Потребность гостевых мест','м/м'],['vegetation','Расчётная потребность озеленения','м²'],['doo','Расчётная потребность ДОО','мест'],['school','Расчётная потребность школы','мест'],['kids','Расчётная потребность детских площадок','м²'],['sport','Расчётная потребность спортивных площадок','м²']]){
   const local=aggregate.c.parcelNorm72,field=k==='l'?'long':k==='g'?'short':k,derived=local&&local.rate?.[field]!=null;
   calc('need:'+k,norm,label,scope,aggregate.c[k],u,'Расчёт Model · '+(derived?local.source+'; более строгий минимум сохранён':ready.reference?.doc||'региональный профиль'), derived?'Норма конкретного ЗУ, отдельно принята пользователем; округление вверх, применимость проверяется.':'Расчёт по выбранной методике и исходным ТЭП, применимость проверяется.','plot',conf||derived?'estimate':'calculated');
  }
 }
 for(const [k,label,u] of [['kz','КЗ, применённый предел','%'],['kpd','КПЗ, применённый предел','д. ед.'],['floors','Предельная этажность, применённая','эт.'],['density','Предельная плотность населения','чел./га']]){
  const val=d.limits[k],source=d.sources[k]||'Не установлен';
  if(val==null)add('effective:'+k,norm,label,scope,null,u,'unknown','missing',source,'Отсутствие известного предела не означает отсутствие ограничений.','plot');
  else calc('effective:'+k,norm,label,scope,val,u,source,'Результат выбора применяемого известного предела; правовая применимость и документы проверяются отдельно.','plot',conf?'estimate':'calculated');
 }
 for(const m of V().matrix(s,d)){
  const src=m.sources.map(x=>[x.doc,x.edition,x.clause,x.scope].filter(Boolean).join(' · ')).filter(Boolean).join(' | ');
  const note=V().labels[m.code]+'. '+m.note;
  const v=m.fact==null?null:m.fact;
  const calculatedFact=m.key==='map'||m.key==='kz'&&Number.isFinite(d.kz.current)||m.key==='kpd'&&Number.isFinite(d.kpd.current)||d.concept&&['floors','green','park'].includes(m.key)&&!!d.selected;
  add('matrix:fact:'+m.key,norm,m.name+' · факт / расчёт',scope,v,m.unit,v==null?'unknown':calculatedFact?'calculated':'input',v==null?'missing':m.code==='conflict'||m.code==='fail'?'unverified':conf?'estimate':calculatedFact?'calculated':'unverified',src||'Матрица участка',note+(calculatedFact?'':' · Матрица может использовать внесённое специалистом значение; первичный источник цифры сверить.'),'plot');
  const limitKind=m.key==='map'?'calculated':'input';
  add('matrix:lim:'+m.key,norm,m.name+' · предел матрицы',scope,m.limit,m.unit,m.limit==null?'unknown':limitKind,m.limit==null?'missing':'unverified',src||'Матрица участка',note,'plot');
 }
 const p=s.rso32?.profiles?.[s.rso32.active]||S().empty(),general=I().assess(s),passport=E().passport(s,s.gip?.normative?.quick||{});
 for(const [k,l,val] of [['stove','Тип плит',general.stove],['heating','Источник теплоснабжения',general.heating],['basis','Основание схемы',general.basis]])raw('input:'+k,eng,l,'Весь ЖК',val,'','Единый инженерный паспорт','eng');
 if(!general.stove&&general.effectiveStove)calc('input:stove-default',eng,'Тип плит · используемый профиль','Весь ЖК',general.effectiveStove,'','Профиль калькулятора','Не подтверждённый выбор плит, только исходное допущение.','eng','estimate');
 for(const [idx,[label,u,v,formula]] of passport.rows.entries())calc('passport:'+idx,eng,'Инженерный паспорт · '+label,scope,v,u,[passport.source,formula].filter(Boolean).join(' · '),'Укрупнённый инженерный паспорт по ТЭП; не расчёт конкретной точки присоединения.','eng','estimate');
 const cfgs=s.rso32?.profiles?.length?s.rso32.profiles:[S().empty()];
 for(const [i,profile] of cfgs.entries()){
  const name=profile.label||'Контур '+(i+1),ass=S().assess(s,profile,passport),concept=C().assess(s,profile,passport);
  raw('profile:'+i+':hot',eng,'Схема ГВС',name,profile.systems?.water?.hotScheme,'','Инженерный паспорт контура','eng');
  if(concept.eligible)for(const f of C().fields){
   const active=concept.settings[f.key],previous=s.concept63?.values?.[f.key];
   if(filled(previous)&&!filled(active))raw('profile:'+i+':concept:'+f.key,eng,f.label,name,previous,f.unit||'','Сохранённое допущение сценария','eng','Не используется в текущем расчёте. '+concept.warnings.join(' · '),'stale');
   else if(filled(active))raw('profile:'+i+':concept:'+f.key,eng,f.label,name,active,f.unit||'','Допущение сценарной оценки','eng','Введённое допущение; не проверенный факт.');
   else if(f.key==='telPer')calc('profile:'+i+':concept:'+f.key,eng,f.label,name,concept.inputs.telPer,f.unit,'Условный профиль связи','Значение по умолчанию не подтверждено оператором.','eng','estimate');
  }
  for(const key of S().keys){
   const sys=ass.systems[key],q=sys.c||{},n=N().row(key,sys),g=S().groups[key],prefix='profile:'+i+':'+key,title=names[key],src=[q.basis,g.ref].filter(Boolean).join(' · ');
   const na=n.na&&!sys.schemeConflict;
   for(const [field,label] of [['org','Организация'],['point','Граница нагрузки / точка'],['basis','Основание расчёта'],['mode','Режим']])raw(prefix+':'+field,eng,title+' · '+label,name,q[field],'','Поле расчётного листа РСО','eng',na?'Неприменимость указана по основанию.':'Проверить организацию, точку и расчётную базу.');
   for(const [field,label] of S().defs[key]){
    if(!filled(q[field]))continue;
    const [l,u]=splitLabel(label);
    // Unit extraction is display-only, some quantities may be signed (climate inputs).
    add(prefix+':param:'+field,eng,title+' · '+l,name,(typeof q[field]==='number'?q[field]:clean(q[field])),u,'input','unverified',src||'Поле расчётного листа РСО','Введённое исходное значение; происхождение по отдельному полю не записано.','eng');
   }
   if(concept.eligible){
    const c=concept.rows[key];
    calc(prefix+':concept',net,title+' · ориентир концепции',name,c?.value,c?.unit,c?.formula||'Оценка концепции', [c?.status,...(c?.missing||[])].filter(Boolean).join(' · '),'eng','estimate');
   }
   const stale=sys.transferStale||String(sys.review||'').startsWith('Основание изменилось')||/перепроверить расчёт/i.test(n.status);
   const est=String(n.calcKind||'').toLowerCase().includes('оценк')||n.rawStatus!=='Расчётный лист для проверки ГИПом'||conf;
   const directMain=['power','sewer','rain','gas'].includes(key)&&q.mode==='manual'&&!q.transfer34&&!q.transfer60&&n.calcLabel===sys.main?.label;
   const calcKind=n.calc==null?'unknown':directMain?'input':'calculated';
   add(prefix+':calc',net,title+' · потребность',name,n.calc,n.calcUnit,calcKind,stale?'stale':na?'na':n.calc==null?'missing':est?'estimate':n.review==='Проверка расчётной базы отмечена пользователем'?'recorded':'unverified',src,[n.calcLabel,n.formula,n.status,n.review].filter(Boolean).join(' · '),'eng');
   const rawRequest=E().n(q.requested34);
   add(prefix+':request',net,title+' · заявочный объём',name,n.request??(Number.isFinite(rawRequest)?rawRequest:null),n.requestUnit,n.request!=null||filled(q.requested34)?'input':'unknown',na?'na':stale&&filled(q.requested34)?'stale':n.request==null?(filled(q.requested34)?'invalid':'missing'):'unverified',q.basis34||'Основание запроса не указано','Объём запроса отделён от потребности и ТУ; проверить границу и документ.','eng');
   add(prefix+':limit',net,title+' · доступный лимит ТУ',name,n.limit,n.limitUnit,n.limit!=null?'input':'unknown',na?'na':n.limit==null?'missing':'unverified',q.tuRef||'Документ ТУ не указан','Лимит в поле расчётного листа; наличие реквизитов не является подтверждением действительности ТУ.','eng');
   if(n.limit==null&&filled(q.tu))raw(prefix+':limitRaw',eng,title+' · значение поля лимита (не принято к сравнению)',name,q.tu,n.limitUnit,q.tuRef||'Документ ТУ не указан','eng','Не используется как лимит: необходимы документ, организация, точка и корректный режим.');

  }
 }
 const groups=groupNames.map(label=>({label,rows:rows.filter(r=>r.group===label)}));
 const counts=Object.fromEntries(Object.keys(kindLabels).map(k=>[k,rows.filter(r=>r.kind===k).length]));
 return {rows,groups,counts,disclaimer,project:s.opt?.name||'Новый ЖК',scope,conditional:conf};
}
const jumpLabels={gipland:'ГПЗУ и документы',plot:'Ограничения',calc:'Исходные ТЭП',eng:'Сети и ТУ',edit:'Исходные данные',norms:'Нормативы',map30:'Карта участка',ready53:'Сверка'};
const tbl=rows=>'<div class="p65scroll" role="region" tabindex="0" aria-label="Таблица происхождения данных"><table><thead><tr><th>Позиция</th><th>Значение</th><th>Происхождение</th><th>Состояние и основание</th></tr></thead><tbody>'+rows.map(r=>'<tr><th scope="row">'+esc(r.label)+'<small>'+esc(r.scope)+'</small></th><td>'+esc(show(r.value))+(r.unit?'<small>'+esc(r.unit)+'</small>':'')+'</td><td><span class="p65kind p65-'+esc(r.kind)+'">'+esc(r.kindLabel)+'</span></td><td><span class="p65status p65-'+esc(r.status)+'">'+esc(r.statusLabel)+'</span><details><summary>Источник и примечание</summary><p>'+esc(r.source||'Не указан')+'</p><p>'+esc(r.detail)+'</p>'+(jumpLabels[r.jump]?'<button type="button" data-act="'+(r.jump==='edit'?'edit':'go-'+esc(r.jump))+'">'+esc(jumpLabels[r.jump])+' →</button>':'')+'</details></td></tr>').join('')+'</tbody></table></div>';
function view(s){const a=assess(s);return '<details class="p65" id="provenance65"><summary>Реестр происхождения исходных данных</summary><p>'+esc(a.disclaimer)+'</p><div class="p65counts">'+Object.entries(a.counts).map(([k,v])=>'<span class="p65kind p65-'+esc(k)+'">'+esc(kindLabels[k])+': <b>'+v+'</b></span>').join('')+'</div>'+a.groups.map(g=>'<details class="p65group"><summary>'+esc(g.label)+' · '+g.rows.length+'</summary>'+tbl(g.rows)+'</details>').join('')+'</details>';}
function sheets(s){const a=assess(s);return {'Реестр ИД 0.67.1':[['Проект',a.project],['Контур',a.scope],['Примечание',a.disclaimer],['Раздел','Область','Поле','Значение','Ед.','Происхождение','Статус','Источник','Что означает'],...a.rows.map(r=>[r.group,r.scope,r.label,r.value,r.unit,r.kindLabel,r.statusLabel,r.source,r.detail])]};}
const api={assess,view,sheets,kindLabels,statuses};
if(node)module.exports=api;else root.Provenance65=api;
})(typeof window==='undefined'?globalThis:window);
