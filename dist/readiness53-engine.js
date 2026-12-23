(function(root){
'use strict';
const node=typeof module==='object',dep=(file,global)=>node?require('./'+file+'.js'):root[global];
const R=()=>dep('review34-engine','Review34'),G=()=>dep('map-engine','Map30'),P=()=>dep('planning-engine','PlanningEngine'),M=()=>dep('model','Model'),E=()=>dep('engineering-engine','Engineering19'),RSO=()=>dep('rso-engine','RSOEngine'),N=()=>dep('norm39','Norm39'),D=()=>dep('land-doc-engine','LandDocs');
const docs={
 egrn:['ЕГРН, права и границы','ГИП / кадастровый инженер','gipland',false,'Получить актуальную выписку, проверить право, площадь, границы и реквизиты.'],
 gpzu:['ГПЗУ: номер, дата, параметры','ГИП / архитектор','gipland',false,'Сверить оригинал, номер ЗУ, срок применимости, регламент и точные таблицы этажности.'],
 pzz:['ПЗЗ: зона, ВРИ, регламент','Архитектор / ГИП','plot',false,'Проверить карту и текст ПЗЗ, зону, применимый ВРИ и редакцию на дату проекта.'],
 rngp:['Региональные НГП','ГИП / архитектор','norms',false,'Сверить применимую редакцию РНГП и пункты по парковкам, благоустройству, социальной инфраструктуре.'],
 mngp:['Местные НГП','ГИП / архитектор','norms',true,'Уточнить местные нормативы и область действия; при неприменимости указать основание.'],
 dpt:['ДПТ / ППТ / ПМТ','ГИП / архитектор','gipland',true,'Проверить утверждённые документы, состав частей ЗУ и допустимость выбранного режима.'],
 zones:['Ограничения, ЗОУИТ, красные линии','ГИП / архитектор','map30',false,'Подтвердить полный перечень зон, режимы, СК, границы, проезды, отступы.'],
 tep:['Исходные ТЭП архитектора / ПД','ГИП / архитектор','calc',false,'Получить актуальную ведомость ТЭП по домам, площади без двойного учёта, население и подпись специалиста.']
};
const labels={block:'Блокирует следующий шаг',need:'Нужны данные / сверка',stale:'Устарела отметка',note:'Предварительно',record:'Отметка специалиста',na:'Не применяется по основанию'};
const own=(o,k)=>Object.hasOwn(o,k),text=(x)=>typeof x==='string'?x.trim():'',num=x=>R().num(x),clone=x=>JSON.parse(JSON.stringify(x));
const meaningful=s=>typeof s==='string'&&s.trim().length>=3&&!/^(?:[-—–?.\s]+|нет(?: данных| документа| сведений)?|не (?:проверено|указано|задано|установлено)|неизвестно|уточнить|unknown|n\/a|б\/?н)$/i.test(s.trim());
const isoDate=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s)))return false;return new Date(s).toISOString().slice(0,10)===s};
const positive=x=>Number.isFinite(num(x))&&num(x)>0;
const names={power:'ЭОМ',water:'Водоснабжение',sewer:'Бытовые стоки',heat:'Теплоснабжение',rain:'Ливневая канализация',fire:'Пожарная вода',gas:'Газоснабжение',tel:'Связь'};
const owners={power:'ЭОМ',water:'ВК',sewer:'ВК',heat:'ОВ / ТМ',rain:'НВК',fire:'ВК / ПБ',gas:'ГС',tel:'СС'};
function contour(s,d=P().study(s)){
 const g=s.gip?.land||{},pl=s.planning?.site?.demo?{}:(s.planning?.site||{}),main=s.decision35?.land?.main||{};
 const sources=[['Паспорт',g.cad],['Концепция',pl.cad],['Основной участок',main.cad]].filter(x=>String(x[1]??'').trim());
 const ids=[...new Set(sources.flatMap(x=>R().cad(x[1])))];
 const bad=sources.some(([,v])=>{const a=R().cad(v);if(a.length!==1||String(v).trim()!==a[0])return true;try{G().number(a[0],s.opt.region);return false}catch{return true}});
 const multi=s.opt?.scope!=='shared'||(s.decision35?.land?.mode==='project'&&(s.decision35.land.parts||[]).length>0);
 const issue=bad?'Проверьте кадастровые номера и регион.':multi?'Составной контур: подтверждайте документы для каждого участка/части отдельным проектом.':ids.length!==1?ids.length?'Разные номера участка в разделах.':'Кадастровый номер не указан.':'';
 const land=Number.isFinite(d.land)&&d.land>0?d.land:null;
 const areas=[g.land,pl.land,main.area,s.opt?.scope==='shared'?s.shared?.land:null].filter(positive).map(num);
 const mismatch=land!=null&&areas.some(v=>Math.abs(v-land)>.01);
 return {cad:ids.join('; '),one:!issue?ids[0]:null,region:s.opt?.region||'',issue,land,mismatch,areas};
}
function source(s,key){
 const g=s.gip?.land||{},p=s.planning?.site||{},nr=N().by(s.opt?.region);
 const v={egrn:g.egrn,gpzu:g.gpzu,pzz:g.pzz,dpt:g.dpt,zones:g.zones,tep:s.decision35?.tepSource,rngp:nr?nr.doc+' · '+nr.edition:'',mngp:nr?nr.need:''}[key];
 return text(v);
}
function signature(s,key,c=contour(s)){
 if(!c.one||!c.land||c.mismatch)return '';
 const g=s.gip?.land||{},p=s.planning?.site||{},r=s.review34||{},opt=s.opt||{};
 const root=[c.one,c.region,c.land,opt.scope,opt.contour,opt.stage,opt.place,opt.housingClass,opt.reduction,opt.vMode,opt.nnMode,opt.sarMode,opt.sarBase,opt.sarReconstruction,s.decision35?.land?.mode];
 let ownData;
 switch(key){
  case 'egrn':ownData=[g.egrn,g.address,g.provenance?.cad,g.provenance?.land,(s.parcels46||[]).filter(a=>a.cad===c.one&&a.region===c.region),s.decision35?.land?.main];break;
  case 'gpzu':ownData=[g.gpzu,g.regStatus,g.floorTable,g.maxKz,g.maxKpd,g.maxFloors,g.maxHeight,g.minArea,g.maxArea,g.provenance,p.regStatus,p.floorTable,p.kz,p.kpd,p.floors,p.height];break;
  case 'pzz':ownData=[g.pzz,g.zone,g.vri,g.vriText,p.zone,p.vri,p.regStatus,(r.sources||[]).filter(x=>['kz','kpd','floors','height','vri'].includes(x.key))];break;
  case 'rngp':case 'mngp':ownData=[N().date,N().by(c.region),opt.popMode,opt.ev,s.audit?.reductionRef36,(r.sources||[]).filter(x=>['green','park','routes'].includes(x.key))];break;
  case 'dpt':ownData=[g.dpt,s.decision35?.land,s.planning?.site?.land];break;
  case 'zones':ownData=[g.zones,g.redLines,g.offsetsText,(s.maps30||[]).filter(a=>a.cad===c.one&&a.region===c.region).map(x=>R().mapStamp(x)),r.geometryStamp,r.geometryContext,r.layerProof];break;
  case 'tep':ownData=[s.houses,s.shared,s.decision35?.tepSource,s.planning?.optimization49||null,...(s.locks71?[s.locks71]:[])];break;
  default:return '';
 }
 return R().stamp([root,ownData,...(s.norm72&&['gpzu','rngp','mngp','dpt','tep'].includes(key)?[s.norm72]:[])])
}
function validate(o){
 if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).some(k=>k!=='records')||!o.records||typeof o.records!=='object'||Array.isArray(o.records)||Object.keys(o.records).length>Object.keys(docs).length)throw Error('Повреждён реестр исходных документов 0.53');
 for(const [key,r] of Object.entries(o.records)){
  if(!own(docs,key)||!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).some(k=>!['status','doc','edition','checkedAt','reviewer','note','stamp'].includes(k))||!['verified','na'].includes(r.status)||r.status==='na'&&!docs[key][3]||!meaningful(r.doc)||!meaningful(r.edition)||!isoDate(r.checkedAt)||!meaningful(r.reviewer)||!meaningful(r.note)||typeof r.stamp!=='string'||!/^[0-9]+:[0-9a-f]+$/.test(r.stamp)||Object.values(r).some(v=>typeof v!=='string'||v.length>700))throw Error('Некорректная запись реестра исходных документов 0.53');
 }
 return o
}
function accept(s,key,fields,baseStamp,today=new Date().toISOString().slice(0,10)){
 if(!own(docs,key))throw Error('Неизвестный вид документа.');
 const c=contour(s),stamp=signature(s,key,c);
 if(!stamp)throw Error(c.issue||'Сначала сверьте площадь общего расчётного контура.');
 if(baseStamp!==stamp)throw Error('Исходные данные изменились. Откройте запись заново.');
 const r={status:text(fields.status),doc:text(fields.doc),edition:text(fields.edition),checkedAt:text(fields.checkedAt),reviewer:text(fields.reviewer),note:text(fields.note),stamp};
 if(r.checkedAt>today)throw Error('Дата сверки не может быть в будущем.');
 const out={records:{...(s.ready53?.records||{}),[key]:r}};validate(out);return out;
}
function docStatus(s,key,c,today=new Date().toISOString().slice(0,10)){
 const r=s.ready53?.records?.[key],stamp=signature(s,key,c),src=source(s,key),age=key==='gpzu'?D().gpzuAge(src,today):null;
 let state=!r?'need':!stamp||r.stamp!==stamp?'stale':r.status==='na'?'na':'record';
 if(age&&age.status!=='within')state=r?'stale':'need';
 const action=age&&age.status!=='within'?age.message+' (ГрК РФ, ст. 57.3 ч. 10; это контроль базового срока, не правовое заключение.)':state==='need'?docs[key][4]:state==='stale'?'Параметры, источники или контур изменились. Повторить сверку.':'Отметка относится только к зафиксированному источнику; не заменяет проверку специалистом.';
 return {key,label:docs[key][0],owner:docs[key][1],jump:docs[key][2],mayNA:docs[key][3],state,record:r||null,source:src,stamp,action}
}
const row=(group,key,label,level,owner,detail,action,jump,src='',date='')=>({group,key,label,level,owner,detail,action,jump,src,date});
function inspect(s){
 const d=P().study(s),c=contour(s,d),g=s.gip?.land||{},pl=s.planning?.site||{},rows=[],documentRows=Object.keys(docs).map(k=>docStatus(s,k,c));
 rows.push(row('Участок','cad','Кадастровая привязка',c.issue?'block':'note','ГИП',c.issue||'Один номер: '+c.one,'Сопоставить паспорт, концепцию и решение.','gipland'));
 rows.push(row('Участок','area','Площадь расчётного контура',!c.land||c.mismatch?'block':'note','ГИП / архитектор',!c.land?'Площадь отсутствует.':c.mismatch?'Площади в разделах расходятся: '+c.areas.join(' / ')+' м².':c.land+' м² · согласовано по введённым значениям, не измерение.','Уточнить исходный контур; карта не подменяет паспорт.','plot',d.landSource||''));
 if(d.contextError)rows.push(row('Участок','expired-inputs','Привязка данных к участку','block','ГИП',d.contextError,'Повторно принять данные ГПЗУ / ЕГРН.','gipland'));
 if(d.areaError)rows.push(row('Участок','area-range','Пределы площади ЗУ','block','ГИП',d.areaError,'Сверить минимальную и максимальную площади.','gipland'));
 const reg=[g.regStatus,pl.regStatus].filter(Boolean).join(' / '),noReg=[g.regStatus,pl.regStatus].includes(D().NOT_SET);
 rows.push(row('Участок','reg','Градостроительный регламент',noReg?'block':!reg?'need':'note','ГИП / архитектор',noReg?D().NOT_SET:reg||'Регламент не указан.','Проверить применимые ограничения именно этого ЗУ.','plot',g.gpzu||g.pzz));
 const geo=R().geometry(s,d.land);
 rows.push(row('Участок','geometry','Карта и слои ограничений',geo.differs?'block':geo.applied?'record':'need','ГИП / архитектор',geo.reason||'Контур не подтверждён.','Загрузить контур, проверить комплектность, режимы, площади и отступы.','map30',geo.p?.source||''));
 for(const x of documentRows)rows.push(row('Документы','doc:'+x.key,x.label,x.state,x.owner,x.state==='record'?'Сверка записана специалистом.':x.state==='na'?'Основание неприменимости записано.':x.state==='stale'?'Отметка требует повторной проверки.':x.source?'Реквизиты есть, отдельной сверки нет.':'Реквизиты и сверка не заполнены.',x.action,x.jump,x.record?.doc||x.source,x.record?.checkedAt||''));
 for(const x of R().matrix(s,d,geo)){
  const status=['fail','conflict'].includes(x.code)?'block':x.code==='pending'?'need':x.code==='na'?'na':'note';
  const dateSources=(x.sources||[]).map(r=>[r.doc,r.edition,r.clause].filter(Boolean).join(' · ')).filter(Boolean);
  rows.push(row('Нормативы','norm:'+x.key,x.name,status,'ГИП / архитектор',R().labels[x.code]+(x.fact!=null?' · факт '+x.fact:'')+(x.limit!=null?' · предел '+x.limit:'')+(x.unit?' '+x.unit:'')+'. '+(x.note||''),'Сверить источник, дату редакции, применимость и факт; статус матрицы — не экспертиза.','plot',dateSources.slice(0,4).join(' | ')));
 }
 const v=M().aggregate(s.houses||[],M().options(s),s.shared||{},s.audit||{}).v,conditional=d.concept||!!s.planning?.optimization49;
 const facts=[['apartments','Квартиры'],['area','Площадь квартир'],['population','Жители'],['gfa','Надземная площадь'],['footprint','Пятно зданий']];
 const missing=facts.filter(([k])=>!Number.isFinite(v[k])||v[k]<=0).map(([,label])=>label);
 const lockIssue=s.locks71?dep('locks71','Locks71').issue(s,d):'';
 rows.push(row('ТЭП','tep','Основа ТЭП',lockIssue?'block':conditional?'note':missing.length?'block':'note','Архитектор / ГИП',lockIssue|| (conditional?'Расчётная концепция или условный вариант подбора.':missing.length?'Нет или некорректны: '+missing.join(', '):'Числа введены, происхождение и согласование проверить.'),lockIssue?'Проверьте фиксированные исходные и выберите допустимый сценарий; для изменений создайте отдельный вариант.':'Заполнить исходную ведомость ТЭП и проверить источники.',lockIssue?'home':'calc',s.decision35?.tepSource||''));
 const passport=E().passport(s,s.gip?.normative?.quick||{}),profiles=s.rso32?.profiles?.length?s.rso32.profiles:[RSO().empty()];
 const networks=[];
 for(const [i,p] of profiles.entries()){
  const a=RSO().assess(s,p,passport);
  for(const key of RSO().keys){
   const sys=a.systems[key],q=sys.c||{},main=sys.compared||sys.main,request=sys.requested,limit=main?.limit,scope=p.label||('Контур '+(i+1)),name=names[key]||sys.label||key;
   let level,detail;
   const badRequest=request!=null&&((Number.isFinite(main?.value)&&main.kind!=='Оценка'&&request<main.value)||(Number.isFinite(limit)&&request>limit));
   if(sys.schemeConflict){level='block';detail='Конфликт схемы инженерного обеспечения и отметки неприменимости.';}else if(q.mode==='na'){level=meaningful(q.basis)?'na':'need';detail=level==='na'?'Не требуется по введённому основанию.':'Основание неприменимости не заполнено.';}
   else if(a.issue||sys.transferStale||badRequest||Number.isFinite(main?.delta)&&main.delta<0){level='block';detail=a.issue|| (sys.transferStale?'Устарел перенос нагрузки.':badRequest?'Запрос ниже расчётной потребности или выше документированного лимита.':'Расчёт выше лимита.');}
   else if(sys.status!=='Расчётный лист для проверки ГИПом'||!Number.isFinite(main?.value)||!meaningful(q.basis)||!meaningful(q.org)||!meaningful(q.point)){level='need';detail=sys.status||'Нет полноценного расчётного листа.';}
   else if(!sys.review?.startsWith('Проверка расчётной базы отмечена')||!Number.isFinite(request)||!meaningful(q.basis34)){level=sys.review?.startsWith('Основание изменилось')?'stale':'need';detail=sys.review+' · объём и основание запроса проверяются отдельно.';}
   else{level='record';detail='Расчётная база отмечена специалистом; запрос задан. '+(Number.isFinite(limit)?'Документированный лимит указан.':'ТУ не получены или не подтверждены.');}
   const action=level==='na'?'Сохранить основание неприменимости.':'Открыть расчётный лист по этому контуру, проверить входы, расчёт, основание, организацию и точку; не считать оценку или лимит фактом.';
   const info={scope,system:name,level,detail,calc:main?.value??null,calcUnit:main?.unit||'',request:request??null,requestUnit:sys.requestUnit||'',limit:limit??null,limitUnit:main?.unit||'',review:sys.review,source:[q.org,q.point,q.tuRef,q.basis,q.basis34].filter(Boolean).join(' · '),action,warnings:sys.warnings||[]};
   networks.push(info);
   rows.push(row('Сети и ТУ','rso:'+i+':'+key,scope+' · '+name,level,owners[key]||'Главспец',detail,action,'eng',info.source));
  }
 }
 const counts=Object.fromEntries(Object.keys(labels).map(k=>[k,rows.filter(x=>x.level===k).length]));
 const isOpen=x=>['block','need','stale'].includes(x.level);
 return {project:s.opt?.name||'Новый ЖК',contour:c,documents:documentRows,rows,networks,counts,open:rows.filter(isOpen),mode:conditional?'Предварительная оценка':'Введённые ТЭП; требуют подтверждения',reference:N().by(c.region)||null,referenceDate:N().date};
}
function sheets(s){
 const a=inspect(s);
 return {'Готовность 0.53':[['ЖК',a.project],['Регион',a.contour.region],['ЗУ',a.contour.cad||'Не указан'],['Площадь, м²',a.contour.land],['Статус','Контроль готовности. Не экспертиза и не разрешение на подачу РСО.'],['Раздел','Позиция','Статус','Ответственный','Результат / пробел','Что сделать','Источник','Дата сверки'],...a.rows.map(x=>[x.group,x.label,labels[x.level],x.owner,x.detail,x.action,x.src,x.date])],
 'Сверка ИД 0.53':[['Вид документа','Статус','Реквизиты','Редакция / дата','Дата сверки','Специалист','Предмет сверки / основание','Источник в паспорте'],...a.documents.map(x=>[x.label,labels[x.state],x.record?.doc,x.record?.edition,x.record?.checkedAt,x.record?.reviewer,x.record?.note,x.source])],
 'Готовность РСО':[['Контур','Система','Статус','Расчёт','Ед. расчёта','Запрос','Ед. запроса','Лимит','Ед. лимита','Отметка проверки','Источник','Действие'],...a.networks.map(x=>[x.scope,x.system,labels[x.level],x.calc,x.calcUnit,x.request,x.requestUnit,x.limit,x.limitUnit,x.review,x.source,x.action])]}
}
function task(s){const a=inspect(s);return ['Задание на уточнение · ТЭП 0.53',a.project,'ЗУ: '+(a.contour.cad||'не указан'),'Режим: '+a.mode,'Это рабочий список для специалистов, не нормативное заключение и не заявка РСО.','',...a.open.map((x,i)=>(i+1)+'. ['+labels[x.level]+'] '+x.group+' / '+x.label+' — '+x.owner+'\r\n'+x.detail+'\r\nДействие: '+x.action+(x.src?'\r\nИсточник: '+x.src:'')).flat()].join('\r\n')}
const api={docs,labels,contour,signature,source,validate,accept,docStatus,inspect,sheets,task};
if(node)module.exports=api;else root.Readiness53=api;
})(globalThis);
