/* Focus77: presentation/triage only. All calculations remain in existing project engine. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Focus77Engine=api})(globalThis,function(root){
'use strict';
const node=typeof module==='object',dep=(file,global)=>node?require('./'+file):root[global];
const labels=Object.freeze({red:'Нужно заполнить / уточнить',yellow:'Предварительно',green:'Проверено'});
const titles={plot:'Участок',tep:'ТЭП',net:'Сети'};
const clone=x=>JSON.parse(JSON.stringify(x)),txt=x=>String(x??'').trim(),known=x=>Number.isFinite(x)&&x>=0;
const present=x=>!!txt(x)&&!/^[-–—?.\s]+$|^(?:нет(?: данных| документа| сведений)?|не (?:проверено|указано|задано|установлено)|неизвестно)$/i.test(txt(x));
const numeric=x=>{if(typeof x==='string'){x=x.trim().replace(',','.');if(!x||!/^\d+(?:\.\d+)?$/.test(x))return null;x=Number(x)}return known(x)?x:null};
const filled=(v,{positive=false,integer=false}={})=>known(v)&&(!positive||v>0)&&(!integer||Number.isSafeInteger(v));
const level={red:0,yellow:1,green:2};
const toAct=jump=>({edit:'edit',start:'edit',calc:'go-calc',plot:'go-plot',gipland:'go-gipland',map30:'go-map30',norms:'go-norms',eng:'go-eng',gipeng:'go-gipeng',ready53:'go-ready53',home:'go-home',land:'go-land',reports:'go-reports',compare:'go-compare',opt49:'go-opt49',geometry:'go-geometry'}[jump]||'go-ready53');
const actLabel=act=>({'edit':'Ввести исходные данные','go-plot':'Участок и ограничения','go-calc':'Открыть ТЭП','go-eng':'Открыть сети','go-map30':'Открыть карту','go-gipland':'ГПЗУ / ЕГРН','go-norms':'Проверить нормы','go-READY53':'К сверке','go-ready53':'К сверке','go-reports':'Отчёты и сверка','go-home':'Открыть сценарии'}[act]||'Уточнить');
const mk=(id,label,status,value=null,unit='',origin='',detail='',action=null,scope='')=>({id,label,status,value,unit,origin,detail,action,actionLabel:action?actLabel(action):'',scope,...(action==='w71-task'?{task71:id}: {})});
const de=(fn,fallback)=>{try{return fn()??fallback}catch{return fallback}};
const docStatus=x=>x?.state==='record'?'green':x?.state==='stale'?'red':x?.state==='na'?null:'yellow';
const unique=(arr)=>{const seen=new Set;return arr.filter(r=>!seen.has(r.id)&&seen.add(r.id))};
function assess(state={},options={}){
 const s=clone(state||{}),P=dep('planning-engine','PlanningEngine'),M=dep('model','Model'),R=dep('readiness53-engine','Readiness53'),Q=dep('quick55','Quick55'),I=dep('input60','Input60'),G=dep('regional','Regional'),D=dep('land-doc-engine','LandDocs'),U=dep('quality77','Quality77');
 const opt=s.opt||{},g=s.gip?.land||{},site=s.planning?.site?.demo?{}:s.planning?.site||{},stageOpt=titles[options.stage]?options.stage:null;
 const d=de(()=>P.study(s),{}),agg=de(()=>M.aggregate(s.houses||[],M.options(s),s.shared||{},s.audit||{}),{v:{},c:{}}),v=agg.v||{},c=agg.c||{},quick=de(()=>Q.assess(s),{eligible:false}),ready=de(()=>R.inspect(s),null),quality=de(()=>U.inspect(s),null),inputs=de(()=>I.assess(s),null);
 // UI-only Decision35: may not exist during Node tests; never call on the live state.
 const netDetail=de(()=>dep('net54','Net54').assess(s,s.rso32?.profiles?.[s.rso32.active]||dep('rso-engine','RSOEngine').empty()),null);
 const conceptNet=de(()=>dep('concept63','Concept63').assess(s),null);
 const passport=de(()=>dep('engineering-engine','Engineering19').passport(s,s.gip?.normative?.quick||{}),null);
 const decision=de(()=>typeof root.Decision35?.model==='function'?root.Decision35.model(clone(s)):null,null);
 const intent=['quick','project','confirmed'].includes(options.intent)?options.intent:s.stage27==='C'?'confirmed':s.stage27==='B'||d.hasTEP?'project':'quick';
 const exact=intent!=='quick',confirmed=intent==='confirmed',docs=Object.fromEntries((ready?.documents||[]).map(x=>[x.key,x])),scope=ready?.contour?.one||d.scope||'Расчётный контур';
 const stages=Object.keys(titles).map(id=>({id,label:titles[id],items:[],issues:[],outputs:[],optional:[]}));
 const S=id=>stages.find(x=>x.id===id);
 const put=(sid,r,kind='items')=>S(sid)[kind].push(r);
 const add=(sid,id,label,status,value,unit,origin,detail,act,kind='items',sc=scope)=>put(sid,mk(id,label,status,value,unit,origin,detail,act,sc),kind);
 const optional=(sid,id,label,value,unit,origin,detail,act)=>put(sid,{id,label,value:value??null,unit,origin,detail,action:act,actionLabel:act?actLabel(act):'',scope},'optional');
 const originDoc=x=>x?.record?.doc?[x.record.doc,x.record.edition,x.record.reviewer,x.record.checkedAt].filter(Boolean).join(' · '):x?.source||'Не указан';
 const readyRow=id=>ready?.rows?.find(r=>r.key===id);
 const fromReady=(sid,r,{required=true,label}={})=>{if(!r)return;const status=r.level==='block'||r.level==='stale'||(required&&r.level==='need')?'red':r.level==='record'?'green':r.level==='na'?null:'yellow';if(!status)return optional(sid,r.key,label||r.label,null,'',r.src||'Основание',r.detail+' '+r.action,toAct(r.jump));add(sid,r.key,label||r.label,status,null,'',r.src||'Проверка исходных данных',r.detail+' '+r.action,['block','need','stale'].includes(r.level)?'w71-task':toAct(r.jump));};
 const sourceIssue=quality?.rows||[];
 const hardPlot=sourceIssue.filter(r=>r.level==='block'&&['Источники','Участок'].includes(r.group)&&!['cad','area','reg','geometry'].includes(r.id));
 const region=Object.hasOwn(G.profiles||{},opt.region)?G.profiles[opt.region]:null;
 const land=numeric(d.land);
 const cad=ready?.contour?.one||null;
 const split=opt.scope==='separate'||(!ready?.contour?.one&&s.decision35?.land?.mode==='project'&&(s.decision35.land.parts||[]).length>0);
 const explicitCads=[g.cad,site.cad,s.decision35?.land?.main?.cad].filter(present),cadIssue=!!ready?.contour?.issue&&explicitCads.length>0;
 const areaMismatch=!!ready?.contour?.mismatch||!!d.areaError||!!d.contextError&&land===null;
 const noReg=[g.regStatus,site.regStatus].some(x=>x===D.NOT_SET||/градостроительный регламент не установлен/i.test(txt(x)));
 const regConflict=!!g.regStatus&&!!site.regStatus&&g.regStatus!==site.regStatus;
 const landValueOK=filled(land,{positive:true})&&!areaMismatch;
 const acceptedArea=docs.egrn?.state==='record'&&cad&&numeric(g.land)===land&&landValueOK&&!hardPlot.length&&!d.contextError;
 add('plot','region','Регион и муниципалитет',region?docs.rngp?.state==='record'?'green':'yellow':'red',region?.city||txt(opt.region)||null,'',region?'Настройка проекта':'Не указано',region?'Применимость местной редакции подтверждается отдельно.':'Выберите территорию, региональный профиль не определён.','edit');
 add('plot','area',split?'Площадь расчётного контура':'Площадь участка',!landValueOK?'red':acceptedArea?'green':'yellow',landValueOK?land:null,'м²',acceptedArea?originDoc(docs.egrn):d.landSource||'Ввод проекта',areaMismatch?'Площади или границы расходятся; сверить оригиналы.':!landValueOK?'Введите положительную площадь расчётного контура.':acceptedArea?'Площадь совпадает с паспортом, сверка ЕГРН отмечена специалистом.':'Достаточно для предварительной арифметики; не подтверждение ЕГРН.', 'edit');
 const zone=present(g.zone)?g.zone:present(site.zone)?site.zone:null;
 const zoneConflict=present(g.zone)&&present(site.zone)&&g.zone!==site.zone&&!(opt.region==='tver'&&P.isZh5(g.zone)&&P.isZh5(site.zone));
 if(split||cadIssue||exact&&!cad)add('plot','cad','Кадастровая привязка','red',cad||explicitCads.join(' / ')||null,'','Паспорт / расчётный контур',ready?.contour?.issue||'Нужен подтверждённый единый КН или отдельный расчёт по каждому участку.','go-gipland');
 else if(cad)add('plot','cad','Кадастровый номер',docs.egrn?.state==='record'?'green':'yellow',cad,'',originDoc(docs.egrn),'Привязка разделов совпадает; статус относится только к зафиксированному источнику.','go-gipland');
 else optional('plot','cad','Кадастровый номер',null,'','Паспорт участка','Для поиска и проверки документов; для быстрой арифметики площадь можно ввести без КН.','go-gipland');
 if(zoneConflict||regConflict||noReg)add('plot','reg','Градостроительный регламент','red',noReg?D.NOT_SET:zone||null,'','ГПЗУ / ПЗЗ',noReg?'Регламент не установлен. Это не нулевой предел и не разрешение на строительство. Уточните применимый порядок.':'Сведения о зоне или регламенте расходятся. Сверьте оригинал.','go-gipland');
 else if(exact&&!zone)add('plot','reg','Зона и регламент','red',null,'','Нет сведений','Для проверки проекта подтвердите зону, ВРИ, этажность, Кз и КПЗ.','go-gipland');
 else if(zone)add('plot','reg','Зона и регламент',docs.gpzu?.state==='record'&&docs.pzz?.state==='record'&&present(g.regStatus)&&!d.contextError&&!hardPlot.length?'green':'yellow',zone,'',originDoc(docs.gpzu)||originDoc(docs.pzz),'Указанная зона не подтверждает разрешённый объём; сверить применимые пределы.','go-plot');
 else optional('plot','reg','Зона и регламент',null,'','Нет сведений','Уточнить ПЗЗ и ГПЗУ для нормативной проверки; быстрая оценка условна.','go-gipland');
 const rowGeo=readyRow('geometry'),geoBlock=rowGeo?.level==='block';
 if(geoBlock||exact&&rowGeo?.level==='need')fromReady('plot',rowGeo,{required:exact,label:'Границы и режимы ЗОУИТ'});
 else if(rowGeo?.level==='record')fromReady('plot',rowGeo,{label:'Сверка карты и ограничений'});
 else optional('plot','geometry','ЗОУИТ, красные линии и отступы',null,'','Карта / ГПЗУ',rowGeo?.detail||'Режимы не проверены; отсутствие отмеченных зон не означает их отсутствия.','go-map30');
 for(const r of hardPlot)add('plot',r.id,r.title,'red',null,'',r.source||'Сопоставление источников',r.detail+' '+r.action,toAct(r.jump));
 if(d.contextError&&!hardPlot.length)add('plot','context','Область применения документов','red',null,'','Контекст проекта',d.contextError,'go-gipland');
 for(const id of ['doc:egrn','doc:gpzu','doc:pzz','doc:rngp','doc:mngp','doc:dpt']){
  const r=readyRow(id),x=docs[id.slice(4)];
  if(!r)continue;
  if(x?.state==='record'&&!sourceIssue.some(z=>z.level==='block'&&z.group==='Источники'))fromReady('plot',r);
  else if(r.level==='stale'||confirmed&&r.level==='need'&&!['doc:mngp','doc:dpt'].includes(id))fromReady('plot',r,{required:true});
  else optional('plot',r.key,r.label,null,'',r.src||'Не указан',r.detail+' '+r.action,toAct(r.jump));
 }
 // “Не применяется” is not a fourth status; the item is kept only in details.
 for(const r of ready?.rows||[]){if(r.group!=='Нормативы')continue; if(r.level==='block')fromReady(r.key==='norm:park'||r.key==='norm:green'?'tep':'plot',r);else if(confirmed&&r.level==='need')fromReady('plot',r);else optional('plot',r.key,r.label,null,'',r.src||'Матрица участка',r.detail,toAct(r.jump))}
 // Core output references: actual fields and scenario estimates are never conflated.
 const usingCase=intent==='quick'&&quick.eligible&&!!quick.selected&&!quick.selected.error;
 const actual=!d.concept&&!!d.hasTEP;
 const selected=usingCase?quick.selected:null;
 const areas=P.areaBreakdown(v,selected);
 const scFields=[['q','apartments','Квартиры','шт.'],['area','area',areas.labels.apartments,'м²'],['forecastPop','population','Жители · прогноз','чел.'],['gfa','gfa',areas.labels.gfa,'м²'],['footprint','footprint','Пятно зданий','м²'],['commercial','commercial',areas.labels.commercial,'м²']];
 const coreFacts=new Map(scFields.map(([sk,k,label,unit])=>[k,{label,unit,val:usingCase?numeric(selected[sk]):numeric(v[k]),source:usingCase?'Условный сценарий: '+selected.name:'Введённые ТЭП / квартирография'}]));
 const areaSource=usingCase?'Условный сценарий: '+selected.name:'Введённые ТЭП';
 for(const [id,key] of [['residentialGross','residentialGross'],['aboveLessCommercial','aboveLessCommercial'],['sales','sales']]){
  if(id==='sales'&&usingCase||id==='aboveLessCommercial'&&areas[key]===null)continue;
  if(areas[key]!==null)add('tep',id,areas.labels[key],'yellow',areas[key],'м²',areaSource,areas.details[key],null,'outputs');
  else optional('tep',id,areas.labels[key],null,'м²',areaSource,areas.details[key], 'go-calc');
 }
 const docT=docs.tep;
 if(intent==='quick'&&!d.hasTEP){
   const stageBlocked=!!quick.error||(!quick.rows?.some(r=>!r.error&&r.q>0)&&!!quick.eligible);
   add('tep','scenario','Вариант предварительной оценки',stageBlocked||!usingCase?'red':'yellow',selected?.name||null,'','Быстрая оценка Quick55',quick.error|| (usingCase?'Показатели рассчитаны по выбранным допущениям. Не утверждённые ТЭП.':!landValueOK?'Сначала заполните участок.':'Выберите допустимый сценарий или уточните ограничения.'),!landValueOK?'edit':'go-home');
 }else{
   const r=readyRow('tep');
   if(exact&&!d.hasTEP)add('tep','tep-basis','Исходная ведомость ТЭП','red',null,'','Не получена','Введите ТЭП архитектора или загрузите штатный Excel.','edit');
   else if(r?.level==='block'&&r.detail?.includes('фиксирован'))fromReady('tep',r);
   if(docT?.state==='record'&&actual)add('tep','tep-source','Сверка ведомости ТЭП','green',docT.record?.doc||null,'',originDoc(docT),'Отметка специалиста действительна для неизменной редакции и контура.','go-ready53');
   else if(confirmed||docT?.state==='stale')add('tep','tep-source','Ведомость ТЭП и редакция','red',null,'',originDoc(docT),'Подтвердите источник и редакцию фактических ТЭП.','go-ready53');
   else optional('tep','tep-source','Ведомость ТЭП и редакция',null,'',originDoc(docT),'Для предварительной оценки можно вводить данные без отметки сверки; до нормативной проверки согласовать документ.','go-ready53');
   if(!exact&&d.hasTEP&&!(numeric(v.area)>0)&&!(numeric(v.apartments)>0))add('tep','base-tep','Основные исходные ТЭП','red',null,'','Введённые поля','Нужна площадь квартир или число квартир; отдельный ноль коммерции не даёт расчётной базы.','go-calc');
   if(exact&&d.concept&&d.hasTEP)add('tep','basis-mode','Расчётная база','red',null,'','Расчёт концепции','Выбран режим концепции. Переключите на фактические ТЭП, чтобы не принять сценарий за проект.','go-calc');
 }
 for(const [k,f] of coreFacts){
  const required=exact&&['area','apartments','gfa','footprint'].includes(k)&&!(k==='apartments'&&opt.stage==='dpt');
  const positive=['area','apartments','gfa','footprint'].includes(k);
  const valid=filled(f.val,{positive,integer:['apartments','population'].includes(k)});
  if(required&&!valid)add('tep',k,f.label,'red',f.val,f.unit,f.source,'Нужен '+f.label.toLowerCase()+' по сопоставимому составу домов.','go-calc');
  else if(valid)add('tep',k,f.label,'yellow',f.val,f.unit,f.source,areas.details[k==='area'?'apartments':k]||(usingCase?'Сценарное значение.':'Число известно; методику, источник и охват проверить.'),usingCase?null:'go-calc','outputs');
  else optional('tep',k,f.label,null,f.unit,f.source,areas.details[k==='area'?'apartments':k]||'Необязательное для выбранной предварительной задачи. Уточняется в проекте.', 'go-calc');
 }
 // Read only ratios and limits returned by the existing planning solver.
 // Do not mix a selected concept with project values, nor apply an unrelated floor row.
 const floorValues=(s.houses||[]).map(h=>M.n(h.floors));
 const floor=usingCase?numeric(selected.fl):actual&&floorValues.length&&floorValues.every(x=>Number.isSafeInteger(x)&&x>0)?Math.max(...floorValues):null;
 if(floor!==null)add('tep','floors','Этажность · максимальная','yellow',floor,'эт.',usingCase?'Условный сценарий':'Все дома по исходным ТЭП','Не разрешённая предельная этажность.',null,'outputs');
 else optional('tep','floors','Этажность · максимальная',null,'эт.','ТЭП домов','Не задана для всех домов; не выводим частичное максимальное значение.','go-calc');
 for(const [key,label,unit,normKey] of [['kz','Кз','%','normKz'],['kpd','КПЗ','','normKpd']]){
   const check=d[key],val=usingCase?numeric(selected[key]):actual?numeric(check?.current):null;
   const limit=usingCase?numeric(selected[normKey]):actual?numeric(check?.limit):null;
   const basis=usingCase?'Условный сценарий '+selected.name:actual?'PlanningEngine · введённые ТЭП':'Нет сопоставимой базы';
   const fnum=x=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(x),raw=usingCase?numeric(key==='kz'?selected.footprint:selected.gfa):numeric(check?.value);
   const detail=val!==null&&raw!==null&&land>0?(key==='kz'?'Площадь застройки / площадь ЗУ × 100%: ':'Надземная площадь для КПЗ / площадь ЗУ: ')+fnum(raw)+' м² / '+fnum(land)+' м²'+(key==='kz'?' × 100%':'')+' = '+fnum(val)+(key==='kz'?'%':'')+'. '+(usingCase?'Сценарная оценка. ':'Фактическое отношение. ')+(limit!==null?'Известный предел '+fnum(limit)+(key==='kz'?'%':'')+'; разница '+fnum(limit-val)+(key==='kz'?' п. п':'')+'. ':'Предел не определён. ')+(check?.source||''):'Нужна сопоставимая площадь участка и застройки.';
   if(val!==null)add('tep',key,label+' · расчётный','yellow',val,unit,basis,detail,null,'outputs');
   else optional('tep',key,label,null,unit,basis,'Нужна сопоставимая площадь участка и застройки.','go-calc');
   // Limit is never green unless verification model explicitly proves this exact basis.
   if(limit!==null&&!noReg&&!regConflict&&!d.contextError&&!cadIssue&&!split){
     add('tep','limit:'+key,label+' · нормативный предел','yellow',limit,unit,check?.source||'Из ограничений сценария','Для '+(floor!==null?floor+' эт.':'расчётного контура')+': '+fnum(limit)+(key==='kz'?'%':'')+'. '+(val!==null?'Расчётное значение '+fnum(val)+(key==='kz'?'%':'')+'; разница '+fnum(limit-val)+(key==='kz'?' п. п':'')+'. ':'')+'Применимость и редакцию проверяет специалист.',null,'outputs');
     if(val!==null&&val>limit+1e-7)add('tep','exceed:'+key,label+' · превышение','red',val,unit,check?.source||'Известный предел','Расчётное значение превышает '+limit+' '+unit+'. Сверьте основание и исправьте проект.','go-plot');
   }else{
     // Explain the *actual* blocking condition on the same dashboard. A dash
     // must never be confused with a zero or an unknown calculation result.
     let missingLabel='Нет предела',reason='Нужна точная строка применимого регламента для '+(floor!==null?floor+' эт.':'расчётного контура')+'.',act='go-plot';
     if(noReg||check?.source===D.NOT_SET){missingLabel='Нет регламента';reason='Градостроительный регламент не установлен. Это не нулевой предел; уточните применимый порядок использования участка.';act='go-gipland';}
     else if(cadIssue||split||d.contextError||areaMismatch||d.areaError||regConflict||zoneConflict){missingLabel='Сверить контур';reason=d.contextError||d.areaError||(zoneConflict||regConflict?'Регламент или территориальная зона в источниках различаются. Сверьте оригинал.':'Расчётный контур расходится с документами участка. Сверьте номер, площадь и принадлежность.');act='go-gipland';}
     else if(!zone&&!present(d.site?.zone)&&!d.site?.floorTable){missingLabel='Зона не задана';reason='Кадастровый номер и площадь не определяют нормативный предел. '+(present(g.gpzu)?'Источник ГПЗУ указан, но территориальная зона ещё не принята. ':'В проекте нет принятого ГПЗУ с территориальной зоной. ' )+'Загрузите читаемый PDF ГПЗУ именно в этот проект.';act='go-gipland';}
     else if(check?.source&&check.source!=='Не задан'){missingLabel='Нужна сверка';reason=check.source;}
     else if(present(g.gpzu)&&!d.site?.floorTable){missingLabel='Нет таблицы';reason='Реквизиты ГПЗУ есть, но применимый коэффициент или таблица по этажности не приняты. Повторно загрузите PDF или сверьте документ.';act='go-gipland';}
     const rr={id:'limit:'+key,label:label+' · нормативный предел',value:null,unit,origin:check?.source||'ГПЗУ / ПЗЗ',detail:reason+' Предел не подтверждён; ноль не подставляется.',action:act,actionLabel:actLabel(act),scope,missingLabel};put('tep',rr,'optional');
   }
 }
 // Normative needs and project provisions are separate; use established engine outputs.
 const facts=[['parking','Потребность в парковке','м/м',usingCase?selected.parking:c.total],['green',usingCase?'Озеленение · резерв сценария':c.vegetationHighRise?'Озеленение · условный ориентир (>17 эт.)':'Озеленение · потребность','м²',usingCase?selected.greenArea:c.vegetation],['doo','Детский сад · потребность','мест',usingCase?selected.doo:c.doo],['school','Школа · потребность','мест',usingCase?selected.school:c.school],['kids','Детские площадки · ориентир','м²',usingCase?selected.kids:c.kids],['sport','Спортивные площадки · ориентир','м²',usingCase?selected.sport:c.sport]];
 for(const [k,label,unit,val] of facts){const n=numeric(val);if(n!==null)add('tep','need:'+k,label,'yellow',n,unit,usingCase?'Условный сценарий':'Расчётная потребность по принятой модели','Не подтверждение вместимости или соответствия; отделять факт/потребность.',null,'outputs');else optional('tep','need:'+k,label,null,unit,'Расчётная потребность','Не рассчитано; уточните состав, нормы и основание.','go-calc')}
 if(!usingCase&&known(c.green40))optional('tep','green40','Озеленённые территории · дополнительный ориентир',c.green40,'м²','Расчётная модель ТЭП','Отдельная расчётная величина; не суммировать с иной потребностью озеленения и проверить применимость.','go-calc');
 if(!usingCase&&known(c.pop))add('tep','norm-pop','Население · нормативная модель','yellow',c.pop,'чел.','Расчёт существующего ядра','Не тождественно прогнозу заселения и численности по другим назначениям.',null,'outputs');
 if(exact&&actual&&!known(c.pop)&&filled(numeric(v.area),{positive:true}))add('tep','population-basis','База расчётной численности','red',null,'','Расчёт нормативов','Расчётная численность не определена для применимой модели; уточните исходные ТЭП и региональный метод.','go-calc');
 for(const [k,label,unit] of [['green','Озеленение · проект','м²'],['long','Длительные места · проект','м/м'],['short','Гостевые места · проект','м/м'],['publicActual','Места коммерции · проект','м/м']]){
   const n=numeric(v[k]);if(n!==null)add('tep','fact:'+k,label,'yellow',n,unit,'Введённый проектный показатель','Известное значение (в том числе ноль), а не нормативный вывод.',null,'outputs');else optional('tep','fact:'+k,label,null,unit,'Исходные ТЭП','Уточнить в ведомости проекта.','go-calc')
 }
 for(const r of sourceIssue){if(r.level!=='block'&&r.level!=='stale')continue;if(r.group==='Нормативы'&&r.id==='profile'&&r.level==='stale')add('tep','norm-profile','Профиль конкретного участка','red',null,'',r.source||'Профиль нормативов',r.detail,'go-norms');}
 const gatePark=decision?.gates?.find(x=>x.k==='park');
 if(exact&&gatePark&&['conflict','short'].includes(gatePark.state))add('tep','parking-gate','Ведомость парковки','red',null,'','Сверка парковок',gatePark.detail,'go-calc');
 // Full networks: scheme questions first. Optional source counterparts never hold up a mere estimate.
 if(inputs){for(const t of inputs.tasks||[]){
   if(!['power','water','heat','gas','net'].includes(t.kind))continue;
   const conflict=/конфликт/i.test(t.title),key='scheme:'+t.kind+':'+t.title;
   if(conflict||confirmed)add('net',key,t.title,'red',null,'','Единый инженерный паспорт',t.reason,'go-eng');
   else optional('net',key,t.title,null,'','Единый инженерный паспорт',t.reason,'go-eng');
 }}
 let nets=ready?.networks||[];
 const decisionNets=decision?.systems||[];
 const networkRows=ready?.rows?.filter(r=>r.group==='Сети и ТУ')||[];
 const active=inputs?.active??0, detailByProfile=new Map([[active,netDetail]]);
 const detailsFor=index=>{if(!detailByProfile.has(index))detailByProfile.set(index,de(()=>dep('net54','Net54').assess(s,s.rso32?.profiles?.[index]),null));return detailByProfile.get(index)};
 const activeRows=networkRows.filter(r=>r.key?.startsWith('rso:'+active+':'));
 const displayed=confirmed?networkRows:activeRows;
 let countKnown=0;
 for(const r of displayed){
  const i=networkRows.indexOf(r),n=nets[i]; if(!n)continue;
  const cn=decisionNets.find(x=>r.key==='rso:'+active+':'+x.k);
  const match=/^rso:(\d+):([a-z]+)$/.exec(r.key),index=match?Number(match[1]):active;
  const checked=detailsFor(index)?.rows?.find(x=>x.key===match?.[2]);
  const verified=!!checked&&checked.tone==='record'&&n.level==='record'&&known(n.calc)&&known(n.request)&&known(n.limit)&&present(n.source)&&(!cn||cn.state==='confirmed'&&!cn.na&&!cn.under);
  if(n.level==='na'){optional('net',r.key,r.label,null,n.calcUnit,n.source||'Основание неприменимости',r.detail,'go-eng');continue}
  const missingOptionalCad=!confirmed&&/кадастровый номер не указан/i.test(n.detail||'')&&!cadIssue&&!split;
  const bad=(n.level==='block'||n.level==='stale')&&!missingOptionalCad;
  if(bad||confirmed&&!verified){
   const open=['block','need','stale'].includes(r.level);
   const item=mk(r.key,r.label,'red',known(n.calc)?n.calc:null,n.calcUnit,n.source||'Расчётный лист',r.detail+' '+r.action,open?'w71-task':index===active?'pro-go-gipeng':'go-eng',n.scope||scope);
   if(!open&&index===active&&match)item.proNet=match[2];
   put('net',item);
  }
  else if(known(n.calc)){countKnown++;add('net',r.key,r.label,verified?'green':'yellow',n.calc,n.calcUnit,n.source||'Из расчётного листа / ТЭП',verified?'Сопоставимый расчёт, запрос и лимит; проверка отмечена специалистом.':'Потребность / оценка. Запрос и лимит ТУ проверяются отдельно.','go-eng','outputs',n.scope)}
  else if(!confirmed&&!usingCase&&known(checked?.calc))add('net',r.key,checked.title+' · '+(checked.calcLabel||'оценка'),'yellow',checked.calc,checked.calcUnit,Array.isArray(checked.source)?checked.source.filter(Boolean).join(' · '):'Из инженерного паспорта',checked.formula||'Частичная расчётная величина, не заявка и не лимит ТУ.','go-eng','outputs',n.scope);
  else optional('net',r.key,r.label,null,n.calcUnit,n.source||'Расчётный лист',r.detail+' '+r.action,'go-eng');
 }
 // Preserve eight-direction visibility through existing Input60/Quick55 without inventing numerical values.
 if(!confirmed&&usingCase){
  const scenarioNames={power:'Активная мощность',water:'Вода с коммерцией',sewer:'Стоки с коммерцией',heat:'Тепло по удельным показателям',rain:'Ливневый сток'};
  for(const [id,label] of Object.entries(scenarioNames)){
   const r=selected.loads?.find(x=>x[0]===label);
   if(r&&known(r[2])&&!S('net').outputs.some(x=>x.id==='rso:'+active+':'+id)&&!S('net').items.some(x=>x.id==='rso:'+active+':'+id&&x.status==='red'))add('net','case:'+id,r[0],'yellow',r[2],r[1],'Из выбранного сценария Quick55',r[3]+'; оценка, не заявка и не ТУ.',null,'outputs');
  }
  for(const id of ['fire','gas','tel','power','water','sewer','heat','rain']){
   const r=conceptNet?.eligible&&conceptNet.rows?.[id];
   const captured=S('net').outputs.some(x=>x.id==='rso:'+active+':'+id||x.id==='case:'+id);
   if(!captured&&r&&known(r.value)&&!S('net').items.some(x=>x.id==='rso:'+active+':'+id&&x.status==='red'))add('net','case:'+id,r.label,'yellow',r.value,r.unit,'Сценарный расчёт Concept63',r.formula+'; оценка, не заявка и не ТУ.',null,'outputs');
  }
 }
 // When the user already has TEP, the common passport may provide only housing analogues
 // even if the RSO ledger is empty or the cadastral number has not been specified.
 // Do not assign whole-project figures to a selected detail/inlet or override NA/conflict.
 if(!confirmed&&actual&&(!s.rso32?.profiles?.[active]||s.rso32.profiles[active].scope==='project')&&passport?.mode==='tep'){
  const lines={power:'ЭОМ квартир',water:'Вода для жилья',sewer:'Стоки К1',heat:'ОВ квартир'};
  for(const [id,label] of Object.entries(lines)){
   const r=passport.auto?.rows?.find(x=>x[0]===label),n=inputs?.rows?.find(x=>x.k===id),key='rso:'+active+':'+id;
   if(!n?.na&&r&&known(r[2])&&!S('net').outputs.some(x=>x.id===key)&&!S('net').items.some(x=>x.id===key&&x.status==='red')){
    add('net','passport:'+id,r[0]+' · ориентир', 'yellow',r[2],r[1],'Инженерный паспорт · из введённых ТЭП',r[3]+'; по всему ЖК, не согласованный общий ввод и не ТУ.',null,'outputs','Весь ЖК');
   }
  }
 }
 if(!S('net').outputs.length&&!S('net').items.length)add('net','net-start','Инженерная оценка','red',null,'','Расчётный паспорт','Нет исходной базы для инженерной оценки. Выберите ТЭП или задайте исходные данные сетей.',landValueOK?'go-eng':'edit');
 else if(!confirmed&&S('net').optional.some(x=>x.id.startsWith('rso:')))add('net','net-ref','Полнота инженерного расчёта','yellow',null,'','Единый расчётный паспорт','Часть нагрузок ориентировочна или ещё не рассчитана. Для ТУ уточните выбранную сеть; остальные параметры в подробностях.','go-eng');
 const scenarios=(quick.eligible?quick.rows||[]:[]).map((r,i)=>{
   const available=!r.error&&known(r.q)&&r.q>0;
   return {id:'case'+i,label:r.name||('Вариант '+(i+1)),status:available?'yellow':'red',detail:r.error||r.limiting||'Предварительный вариант с допущениями.',action:available?'q55case'+i:null,actionLabel:'Выбрать вариант',selected:available&&quick.index===i,outputs:[['Квартиры',r.q,'шт.'],[P.areaBreakdown({},r).labels.apartments,r.area,'м²'],[P.areaBreakdown({},r).labels.gfa,r.gfa,'м²'],...(r.commercial>0?[[P.areaBreakdown({},r).labels.commercial,r.commercial,'м²']]:[]),['Прогноз жителей',r.forecastPop,'чел.']].map(([label,val,unit])=>({label,value:available&&known(val)?val:null,unit,status:available?'yellow':'red',origin:'Условный расчёт Quick55'}))};
 });
 for(const stage of stages){
  stage.items=unique(stage.items);stage.outputs=unique(stage.outputs);stage.optional=unique(stage.optional).filter(x=>!stage.items.some(a=>a.id===x.id)&&!stage.outputs.some(a=>a.id===x.id));
  const open=stage.items.filter(x=>x.status!=='green').sort((a,b)=>level[a.status]-level[b.status]);stage.issues=open.slice(0,3);stage.remainingIssues=open.slice(3);
  stage.status=stage.items.some(x=>x.status==='red')?'red':stage.items.some(x=>x.status==='yellow')||stage.outputs.some(x=>x.status==='yellow')||(!stage.items.length&&!stage.outputs.length)?'yellow':'green';
  if(stage.status==='green'&&intent==='quick')stage.status='yellow'; // a preliminary stage never certifies itself
  if(stage.id==='plot'&&stage.status==='green'&&(!['egrn','gpzu','pzz','rngp'].every(id=>docs[id]?.state==='record')||rowGeo?.level!=='record'))stage.status='yellow';
  stage.summary=stage.status==='red'?'Уточните необходимые данные для выбранной задачи.':stage.status==='yellow'?'Можно работать с известными данными; результаты предварительные.':'Отмечены проверки специалиста; это не нормативное заключение.';
 }
 const current=stages.find(x=>x.id===stageOpt)||stages.find(x=>x.status==='red')||stages.at(-1),summary={status:stages.some(x=>x.status==='red')?'red':stages.every(x=>x.status==='green')?'green':'yellow',red:stages.reduce((n,x)=>n+x.items.filter(i=>i.status==='red').length,0),selected:usingCase?selected.name:null,scope:ready?.contour?.one||d.scope||'Расчётный контур',known:stages.reduce((n,x)=>n+x.outputs.filter(i=>i.value!==null).length,0)};
 return {stage:current.id,intent,stages,current,scenarios,summary,labels,disclaimer:'Три статуса относятся к готовности именно выбранной задачи. Зелёный означает записанную сверку конкретного источника или сопоставимого расчёта, а не утверждение проекта. Опциональные поля — только в подробностях. Автоматический источник — подпись, не статус. Расчётное ядро и проект не меняются.'}
}
return {assess,labels,titles,toAct};
});
