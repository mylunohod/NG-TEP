(function(root){
'use strict';
const E=typeof module==='object'?require('./engineering-engine.js'):null;
const Water=()=>typeof module==='object'?require('./water56.js'):root.Water56,Heat=()=>typeof module==='object'?require('./heat56.js'):root.Heat56,Extra=()=>typeof module==='object'?require('./extras56.js'):root.Extras56;
const R34=typeof module==='object'?require('./review34-engine.js'):root.Review34;
const units34={power:'кВт',water:'м³/сут ХВС',sewer:'м³/сут',heat:'кВт',rain:'л/с',fire:'л/с',gas:'м³/ч',tel:'шт.'};
const extra34=['requested34','basis34','check34','stamp34','transfer34','docs34'];
const VERSION=(typeof module==='object'?require('./release.js'):root.NGRelease).version, STATE='Проект расчётного листа · не для подачи без проверки', num=x=>(E||root.Engineering19).n(x);
const waterGroups=['commerce','parking','other'];
const waterNames={commerce:'Коммерция',parking:'Паркинг',other:'Другие потребители'};
const valid=x=>Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER;
const sane=x=>valid(x)&&x>=0?x:null;
const total=(...ns)=>ns.every(Number.isFinite)?sane(ns.reduce((a,b)=>a+b,0)):null;
const text=x=>typeof x==='string'?x.trim():'';
const groups={
 power:{title:'Электроснабжение',short:'Электро',ref:'СП 256.1325800.2016, разд. 7; присоединение — ПП РФ № 861',check:'Схема вводов, состав ЭПУ, категории надёжности, уровень напряжения, этапы, отдельные режимы «Пожар» и аварийный. Запрашиваемая мощность — не мощность ТП с внутренним резервом.'},
 water:{title:'Холодное и горячее водоснабжение',short:'Вода',ref:'СП 30.13330.2020, разд. 5, приложения А, Б; ПП РФ № 2130',check:'Разбивка на группы, состав приборов, коммерция и паркинг, полив, источник ГВС, режимы, вводы и давление сети. Пики одного ввода нельзя получать суммой пиков корпусов.'},
 sewer:{title:'Хозяйственно-бытовое водоотведение (К1)',short:'Стоки К1',ref:'СП 30.13330.2020, п. 5.7 и п. 5.13; ПП РФ № 2130',check:'Схема выпусков и точка врезки, отметки, состав стоков и условия приёма. Секундный расход стояка не равен пику на выпуске.'},
 heat:{title:'Теплоснабжение (ОВ и ГВС)',short:'Тепло',ref:'СП 60.13330.2020, прил. А; СП 30.13330.2020, п. 5.12; ПП РФ № 2115',check:'Источник и схема теплоснабжения, разбивка на отопление, вентиляцию, ГВС и прочее, расчётный режим совмещения пиков, параметры теплоносителя. Удельные оценки не заменяют объёмно-планировочный расчёт.'},
 rain:{title:'Дождевое водоотведение (К2)',short:'Ливнёвка',ref:'СП 32.13330.2018, приложение Ж; СП 30.13330.2020, разд. 21 — отдельно для кровли',check:'Границы бассейнов, климатические параметры, время добегания, условия точки сброса, допустимый расход и требования к очистке. Расход притока не равен согласованному сбросу.'},
 fire:{title:'Пожарное водоснабжение',short:'Пожарная вода',ref:'СП 8.13130.2020, СП 10.13130.2020, СП 485.1311500.2020',check:'Высота, этажность, строительный объём, пожарные отсеки, класс и сценарии одновременности. ВПВ и АУПТ требуют отдельных расчётов. Не складывать расходы автоматически.'},
 gas:{title:'Газоснабжение',short:'Газ',ref:'ПП РФ № 1547; паспорт газоиспользующего оборудования, расчёт часового расхода',check:'Источник теплоснабжения, состав оборудования, паспортные расходы, одновременность, давление и требования ГРО. Расход по тепловому балансу — ориентир, пока не выбрано оборудование.'},
 tel:{title:'Сети связи: заявочная ёмкость',short:'Связь',ref:'СП 134.13330.2022 и требования оператора связи',check:'Уточнить состав сетей, операторов, вводы, резерв, схему PON и магистраль. Абонентские точки не равны числу волокон.'}
};
const defs={
 power:[['p','Максимальная активная мощность по расчёту, кВт'],['pExtra','Прочая одновременная мощность для оценки, кВт'],['pFire','Мощность в режиме «Пожар», кВт'],['pf','cos φ нормального режима'],['u','Линейное напряжение, В']],
 water:[['res','Среднесуточная вода для жилья, м³/сут'],['hot','ГВС жилья (в составе расхода жилья), м³/сут'],['other','Вода коммерции, паркинга и других потребителей (без полива), м³/сут'],['otherHot','В том числе ГВС других потребителей, м³/сут'],['irr','Полив, м³/сут'],['nfix','Число приборов на рассматриваемом вводе ХВС'],['nfixH','Число приборов на отдельном вводе ГВС'],['hHour','Пик отдельного ввода ГВС, м³/ч'],['hSec','Пик отдельного ввода ГВС, л/с'],['dayMax','Максимальный суточный расход ХВС (по обоснованию), м³/сут'],['wh','Часовой максимум именно на вводе, м³/ч'],['ws','Секундный максимум именно на вводе, л/с']],
 sewer:[['loss','Безвозвратные расходы кроме полива, м³/сут'],['import','Дополнительные стоки не из учтённого водоснабжения, м³/сут'],['sd','Суточные стоки по отдельному расчёту, м³/сут'],['ss','Пик на выпуске, л/с']],
 heat:[['heating','Отопление по проектному расчёту, кВт'],['heated','Фактическая отапливаемая площадь, м²'],['heatingRate','Удельная мощность отопления для оценки, Вт/м²'],['vent','Вентиляция и кондиционирование (тепло), кВт'],['dhw','Тепло ГВС в расчётный режим, кВт'],['heatOther','Прочее тепло, кВт']],
 rain:[['rf','Площадь водосбора в границах точки, м²'],['hard','Доля кровель и твёрдых покрытий, %'],['psiH','Коэфф. стока твёрдых покрытий для оценки'],['psiS','Коэфф. стока остальных покрытий для оценки'],['rq','Интенсивность для оценки, л/(с·га)'],['rdesign','Расход на выпуске из гидравлического расчёта, л/с']],
 fire:[['out','Наружное ПТ на расчётный сценарий, л/с'],['duration','Длительность наружного тушения, ч'],['int','Внутренний противопожарный водопровод, л/с'],['aup','АУПТ по гидравлике, л/с']],
 gas:[['gdesign','Максимальный расход по расчёту оборудования, м³/ч'],['boiler','Полезная нагрузка газовой котельной, кВт'],['eta','КПД котельной, %'],['hv','Низшая теплота сгорания, кВт·ч/м³'],['gasOther','Расход прочего газового оборудования для того же режима, м³/ч']],
 tel:[['telPer','Подключений на квартиру (профиль оператора)'],['telOther','Точки коммерции и общих зон, шт.'],['telReserve','Резерв оператора, %']]
};
const extra56={heat:[['heatVolume56','Отапливаемый объём, м³'],['heatFloors56','Этажность однородного МКД'],['heatGsop56','ГСОП, °C·сут'],['heatGsopRef56','Источник ГСОП и тип здания'],['heatRate56','Удельная характеристика ОВ, Вт/(м³·°C)'],['heatRateRef56','Редакция / таблица и источник удельной характеристики'],['heatTi56','Температура внутри, °C'],['heatTe56','Температура наружного воздуха, °C'],['heatClimRef56','Источник климатических параметров'],['heatDhw56','Нагрузка ГВС без потерь, кВт'],['heatDhwRef56','Основание ГВС'],['heatLoss56','Потери ГВС, кВт'],['heatLossRef56','Основание потерь'],['heatCompat56','Совместимость режимов ОВ и ГВС']],rain:[['roofArea56','Площадь отдельного кровельного водосбора, м²'],['roofWall56','Площадь двух возвышающихся примыкающих стен, м²'],['roofQ2056','q20 по месту строительства, л/(с·га)'],['roofN56','Параметр n по СП 32'],['roofRef56','Документ / климатические данные конкретной территории']],fire:[['fireFloors56','Этажность для расчёта наружного ПТ'],['fireVol56','Строительный объём, м³'],['fireClass56','Класс функциональной пожарной опасности'],['fireRef56','Основание классификации и исходных данных']],tel:[['optScheme56','Схема оптической магистрали'],['optBase56','Квартиры/абоненты либо коробки (в зависимости от схемы)'],['optOther56','Прочие абоненты (для централизованной схемы)'],['optRef56','Основание состава и схемы сети']]};
for(const [k,fs] of Object.entries(extra56))defs[k].push(...fs);
const extra60=(typeof module==='object'?require('./thermal60.js'):root.Thermal60).fields;
for(const [k,fs] of Object.entries(extra60))defs[k].push(...fs);
defs.water.push(['irrRef60','Источник и формула полива']);
const keys=Object.keys(groups);
// TU status is separate from document number. A legacy record without this field is
// still readable, but does not bypass negative wording, dates or the review stamp.
const tuStatuses66={active:'Действуют (сверено по документу)',unknown:'Не подтверждён',cancelled:'Отменены',revoked:'Отозваны / аннулированы',expired:'Срок истёк',conflict:'Противоречивый статус'};
const telCountFields89=['telPer','telOther','optBase56','optOther56','telApt60','telVideo60','telMeter60','telOther60','telBuildings60','telFloors60','requested34','tu'];
const count89=(k,f)=>k==='tel'&&telCountFields89.includes(f);
const loadValue89=(k,f,raw)=>{const v=sane(num(raw));return count89(k,f)&&!Number.isSafeInteger(v)?null:v;};
const entered89=x=>String(x??'').trim()!=='';
function tuStatusLabel66(c){return c.tuStatus66===undefined?'Не указан отдельно (прежняя запись; сверить)':tuStatuses66[c.tuStatus66]||tuStatuses66.unknown;}
const tuFields66=[["tuIssued66", "Дата выдачи ТУ (ДД.ММ.ГГГГ)"], ["tuUntil66", "ТУ действуют по (ДД.ММ.ГГГГ)"], ["tuOrg66", "Организация по ТУ"], ["tuPoint66", "Граница по ТУ"], ["tuUnit66", "Единица документа ТУ"], ["tuRegime66", "Режим по ТУ"]];
const tuRegimes66={power:'Нормальный максимум',water:'Средние сутки ХВС',sewer:'Средние сутки К1',heat:'Совместная тепловая нагрузка',rain:'Сброс на выпуске',fire:'Наружное пожаротушение',gas:'Максимальный час',tel:'Точки с резервом'};
function date66(raw){
 const s=text(raw).replace(/^(\d{2})\.(\d{2})\.(\d{4})$/,'$3-$2-$1');
 if(!/^[1-9]\d{3}-\d\d-\d\d$/.test(s))return '';
 const d=new Date(s+'T00:00:00Z');
 return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s?s:'';
}
const filled66=x=>!!text(x)&&!/^([-—–?.\s]+|нет(?: данных| документа| сведений)?|неизвестно|не (указано|проверено|подтверждено|задано|установлено|определено|известно|выдано)|уточнить|unknown|n\/a|н[./-]?д\.?)$/i.test(text(x));
function checkTU66(c,k,now=new Date()){
 const d=date66(c.tuIssued66),end=date66(c.tuUntil66);
 const today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
 if(!filled66(c.tuRef))return 'Нет действующего документа ТУ.';
 // Fail closed on cancellation, withdrawal, conflicting or unknown legal status,
 // including conflicting text even if the separate selector says “active”.
 if(/отмен[аеёи]|отзыв|отозва|аннулир|недейств|приостанов|прекращ|просроч|ист[её]к(?:ла|ло|ли|ш[а-яё]*)?(?![а-яё])|утрат[а-яё]*\s+сил|не\s+действ|не\s+подтвержд|статус\s+(?:неизвестен|неясен|спорный)|\b(?:revoked|withdrawn|cancelled|canceled|expired|invalid|suspended)\b/i.test(c.tuRef))return 'В реквизитах ТУ указан недействующий или противоречивый статус. Лимит не применяется.';
 if(c.tuStatus66!==undefined&&c.tuStatus66!=='active')return 'Статус ТУ: '+tuStatusLabel66(c)+'. Лимит не применяется.';
 if(/(?:(?:^|\s|[,(;:])не\s+(?:является\s+)?ТУ(?:\s|$|[.,;:)])|информационн[а-яё]*\s+письм|письм[а-яё]*\s+(?:о|об)\s+тех(?:ническ[а-яё]*\s+)?возможност|письм[а-яё]*\s+о\s+техвозможност)/i.test(c.tuRef))return 'Письмо или сведения о технической возможности не заменяют действующие ТУ.';
 if(!d||!end||end<d)return 'Проверьте дату выдачи и срок действия ТУ.';
 if(d>today||end<today)return 'ТУ вне срока действия на '+today+'.';
 if(!filled66(c.org)||text(c.org)!==text(c.tuOrg66))return 'Организация по ТУ должна совпадать с РСО.';
 if(!filled66(c.point)||text(c.point)!==text(c.tuPoint66))return 'Граница по ТУ должна совпадать с точкой расчёта.';
 if(text(c.tuUnit66)!==units34[k])return 'Сверьте единицу ТУ. Для сравнения требуется '+units34[k]+'.';
 if(text(c.tuRegime66)!==tuRegimes66[k])return 'Режим ТУ не подтверждён для сравнения «'+tuRegimes66[k]+'».';
 if(loadValue89(k,'tu',c.tu)==null)return count89(k,'tu')?'Лимит точек связи должен быть целым неотрицательным числом.':'Некорректное значение лимита ТУ.';
 return '';
}
const sourceFields=[['org','Организация / оператор'],['point','Граница нагрузки / точка подключения'],['basis','Документ, расчёт, лист или обоснование'],['tu','Доступный лимит (в ед. строки сравнения)'],['tuRef','Документ, подтверждающий лимит'],['tuStatus66','Статус действия ТУ по документу'],...tuFields66];
const meta=[['label','Название этапа / расчётного контура'],['address','Адрес объекта / расположение'],['cad','Кадастровый номер или перечень ЗУ'],['customer','Заявитель'],['checker','Проверяющий']];
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const read=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{};
function empty(label='Весь ЖК'){return {label,scope:'project',detail:'',systems:{}}}
function mixStamp(s,p){const c=p.systems.water||{},k=p.systems.sewer||{};return R34.stamp([s.opt,s.shared,s.houses,s.planning?.site,s.gip?.land,s.gip?.normative?.quick,p.label,p.scope,p.detail,p.cad,p.address,c.org,c.point,c.water56,c.irr,...(c.irrRef60?[c.irrRef60]:[]),c.hotScheme,c.alphaMethod,k.loss,k.import]);}
const Profiles=()=>typeof module==='object'?require('./profiles60.js'):root.Profiles60;
const climateCurrent=(s,c)=>Profiles().climate(s.opt.region,{inside:c.heatTi56,period:8});
function heatClimateStamp(s,p,c){return R34.stamp(['climate60',s.opt.region,p.label,p.scope,p.detail,c.heatClimateOwned60,c.heatTi56,c.heatTe56,c.heatGsop56,c.heatClimRef56,c.heatGsopRef56,climateCurrent(s,c)]);}
function heatRateStamp(s,p,c){return R34.stamp(['rate60',s.opt.region,s.houses.map(h=>h.floors),s.planning?.site?.cases,s.gip?.normative?.quick?.passportCase,p.label,p.scope,p.detail,c.heatFloors56,c.heatGsop56,c.heatGsopRef56,c.heatRate56,c.heatRateRef56]);}
function heatClimateStale(s,p,c){
 if(c.heatClimateOwned60&&(!c.heatClimateStamp60||c.heatClimateStamp60!==heatClimateStamp(s,p,c)))return true;
 const autoOut=/СП 131[^]*сверить применимость/i.test(c.heatClimRef56||''), autoGsop=/СП 131[^]*по введ[её]нной tв/i.test(c.heatGsopRef56||'');
 if(!c.heatClimateOwned60&&(autoOut||autoGsop)){const cl=climateCurrent(s,c);if(!cl.station)return true;if(autoOut&&(!String(c.heatClimRef56).includes(cl.station)||Number(c.heatTe56)!==cl.t))return true;if(autoGsop&&(!String(c.heatGsopRef56).includes(cl.station)||cl.gsop==null||Math.abs(Number(c.heatGsop56)-cl.gsop)>1e-6))return true;}
 return false;
}
function heatRateStale(s,p,c){if(c.heatRateStamp60&&c.heatRateStamp60!==heatRateStamp(s,p,c))return true;const m=String(c.heatRateRef56||'').match(/табл\. 15, строка \d+, этажность (\d+), ГСОП ([\d.]+)/);return !!m&&(Number(m[1])!==Number(c.heatFloors56)||Number(m[2])!==Number(c.heatGsop56)||heatClimateStale(s,p,c));}
function gasHeatStamp(p,heat){return R34.stamp([p.label,p.scope,p.detail,p.cad,p.address,heat?.c,heat?.main?.value,heat?.rows?.find(x=>x.label==='Совместный ориентир ОВ + ГВС + потери ГВС')?.value]);}
function byScope(s,p,x){
 if(p.scope==='detail'){
  const selected=(s.gip?.normative?.entries||[]).filter(r=>r.name===p.detail);
  if(x.mode!=='tep'||!text(p.detail)||selected.length!==1)return {base:'Нет единственной подходящей группы в «Нагрузках»',a:{},avail:{},issue:'Выберите существующую уникальную группу; для концепции подробные группы отключены.'};
  const e=selected[0],rs=x.picked.filter(r=>r.name===e.name), avail=Object.fromEntries(rs.map(r=>[r.id,r]));
  return {base:'Нагрузки / '+e.name,a:{apartments:num(e.apartments),people:num(e.people)},avail,e};
 }
 return {base:x.source,a:x.auto.vals,avail:{},issue:p.scope!=='project'?'Неизвестный контур.':null};
}
// 0.72: кадастровая привязка рассматривается отдельно от числового значения ТУ.
// При несовпадении сохраняем введённые нагрузки для диагностики, но не допускаем отметку и сравнение.
function parcelScope72(s,p){
 const parse=raw=>{
  const str=String(raw??'').trim();
  if(!str)return {ids:[],bad:false};
  const re=/\b\d{2}:\d{2}:\d{6,7}:\d{1,12}\b/g,ids=[...new Set(str.match(re)||[])].sort();
  const rest=str.replace(re,'').replace(/[;,/\s]+/g,'');
  const regionIds={tver:'69',batino:'69',nn:'52',samara:'63',saratov:'64',vladimir:'33',cherepovets:'35',yaroslavl:'76'},prefix=regionIds[s.opt?.region];
  return {ids,bad:!ids.length||!!rest||!!prefix&&ids.some(id=>id.slice(0,2)!==prefix)};
 };
 const eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 const subset=(a,b)=>a.every(v=>b.includes(v));
 const land=s.decision35?.land,parts=land?.mode==='project'?land.parts||[]:[];
 const main=parse(land?.main?.cad),gip=parse(s.gip?.land?.cad),plan=parse(s.planning?.site?.demo?'':s.planning?.site?.cad),profile=parse(p.cad);
 const from=[main,gip,plan],pp=parts.map(x=>parse(x.cad));
 const declared=[...new Set(from.flatMap(a=>a.ids))].sort();
 const project=parts.length?[...new Set([...main.ids,...pp.flatMap(a=>a.ids)])].sort():declared;
 const fail=reason=>({issue:'Кадастровая привязка РСО: '+reason,project,profile:profile.ids,effective:[]});
 if([...from,...pp,profile].some(a=>a.bad))return fail('проверьте кадастровые номера и регион (номер или список через запятую).');
 if(parts.length){
  if(main.ids.length!==1||!land.main.checked||!text(land.main.source)||parts.some((x,i)=>pp[i].ids.length!==1||!x.checked||!text(x.source)))return fail('составной контур и документы его частей не подтверждены.');
  if(from.some(a=>a.ids.length&&(!subset(a.ids,project)||!a.ids.includes(main.ids[0]))))return fail('исходные документы участка не совпадают с составным контуром.');
 }else if(from.some(a=>a.ids.length&&!eq(a.ids,project))){
  return fail('исходные документы содержат разные кадастровые номера. Сверьте паспорт участка и концепцию.');
 }
 if(profile.ids.length&&project.length&&(p.scope==='project'?!eq(profile.ids,project):!subset(profile.ids,project)))return fail('в профиле указан другой участок или состав участков. Старые нагрузки и лимиты не переносятся автоматически.');
 if(!profile.ids.length&&project.length>1&&p.scope==='detail')return fail('для отдельной группы укажите её кадастровый номер или состав участков явно.');
 const effective=profile.ids.length?profile.ids:project;
 if(!effective.length)return fail('кадастровый номер не указан. Сравнение с ТУ и отметка проверки недоступны.');
 return {issue:'',project,profile:profile.ids,effective};
}
function assess(s,p,x,now=new Date()){
 p=read(p);x=x||(E||root.Engineering19).passport(s,s.gip?.normative?.quick||{});
 const b=byScope(s,p,x), a=b.a, g=k=>read(read(p.systems)[k]);
 const parcel72=parcelScope72(s,p);
 if(s.locks71&&!b.issue)b.issue=(typeof module==='object'?require('./locks71.js'):root.Locks71).issue(s,x.study)||null;
 if(parcel72.issue)b.issue=(b.issue?b.issue+' ':'')+parcel72.issue;
 const result={base:b.base,issue:b.issue,meta:[
 ['Объект',s.opt?.name],['Адрес',p.address||s.gip?.land?.address],['Земельные участки',p.cad||parcel72.effective.join(', ')],['Земельные участки проекта',parcel72.project.join(', ')],['Кадастровая привязка',parcel72.issue||'По введённым кадастровым номерам; документальное подтверждение отдельно'],['Заявитель',p.customer],['Проверяющий',p.checker],['Территория',s.opt?.region?(root.Regional?.profile(s.opt)?.city||s.opt.region):''],['Контур',p.label],['База',b.base],['Площадь ЗУ проекта (не площадь водосбора)',x.land,'м²'],['Квартиры по контуру',a.apartments,'шт.'],['Жители по контуру',a.people,'чел.'],['Площадь квартир по контуру',a.area,'м²'],['Статус',STATE]
 ],systems:{}};
 const preview=x.mode==='concept'&&p.scope==='project'&&x.resources?.permitted&&!x.resources?.manual?.length
  ?x.resources.rows.map(row=>[...row]):[];
 result.preview=preview; result.previewNote=x.resources?.hint;
 let waterCooling=null;
 for(const key of keys){
  const c=g(key),d=groups[key],rows=[],warnings=[],m=c.mode||'auto',basis=filled66(c.basis),skip=m==='na';let mixValid56=true,consistency67=true,extraInputs56=[];
  const n=k=>loadValue89(key,k,c[k]), positive=k=>n(k)>0?n(k):null, factor=(k,max=1)=>n(k)!=null&&n(k)<=max?n(k):null, drow=k=>m==='linked'?b.avail[k]:null, estimate=k=>/оценк|оценочн|предварительн/i.test(drow(k)?.kind||''), use=k=>estimate(k)?null:drow(k)?.value??null, linked=k=>drow(k)?(estimate(k)?'Оценка не переносится в расчётный лист РСО. ':'')+drow(k).formula+' · '+drow(k).ref:'Нет значения в привязанной группе';
  const add=(label,unit,v,formula,kind='Расчёт',extra={})=>{const row={label,unit,value:sane(v),formula,kind,...extra};rows.push(row);return row};
  const input=(key,label,unit)=>add(label,unit,n(key),'Ввод по документу','Ввод');
  const sample=(label,unit,v,formula)=>add(label,unit,v,formula,'Оценка');
  const core=(label,unit,v,formula,kind='Расчёт')=>add(label,unit,v,formula,kind,{main:true});
  if(!skip)switch(key){
   case 'power':{
    const apt= m==='linked'?null:a.elec;
    if(m!=='linked') sample('Квартирная составляющая','кВт',apt,'ТЭП → инженерный паспорт, СП 256; арифметический свод групп не является мощностью ввода'+(x.optimizationGroups&&p.scope==='project'?' · условные группы подбора: '+x.optimizationGroups.join('+')+' кв.':''));
    const plus=n('pExtra');
    if(m==='auto')sample('Сценарная оценка по всем потребителям','кВт', total(apt,plus),'Квартирная часть + введённая одновременная нагрузка остальных потребителей; не мощность по СП');
    const k=c.powerType==='mixed'?'mixed':'elec',P=m==='linked'?use(k):m==='manual'?n('p'):null;
    core('Максимальная активная мощность','кВт',P,m==='linked'?linked(k):'По расчёту вводов и составу потребителей');
    input('pFire','Отдельный режим «Пожар»','кВт');
    const pf=factor('pf'),u=positive('u');
    add('Полная мощность в нормальном режиме','кВА',P!=null&&pf>0?P/pf:null,'S = P / cos φ');
    add('Ток 3-фазного симметричного режима','А',P!=null&&pf>0&&u?1000*P/(Math.sqrt(3)*u*pf):null,'I = 1000 P / (√3 U cos φ); не подбор кабеля');
    if(m==='linked'&&k==='elec')warnings.push('Привязан только жилой ввод. Проверьте общедомовые потребители, пожарный режим и отсутствие коммерции в границе данного листа.');
    break;
   }
   case 'water':{
    if(m==='mix56'){
     const housing=c.water56?.filter(g=>g.k==='housing')||[],hCount=housing.reduce((sum,g)=>sum+(num(g.U)??0),0),needsHousing=a.apartments>0||(p.scope==='project'&&a.people>0),houseOK=Array.isArray(c.water56)&&c.water56.every(g=>['housing','commerce','parking','other'].includes(g.k))&&(!housing.length?!needsHousing:housing.every(g=>num(g.U)>0)&&Number.isFinite(a.people)&&hCount===a.people);
     const local=c.hotScheme==='local',central=c.hotScheme==='central',sew=g('sewer'),w=Water().calculate({groups:(typeof module==='object'?require('./profiles60.js'):root.Profiles60).safeWaterRows(c.water56||[]),method:c.alphaMethod||'upper',confirmed:houseOK&&c.mixConfirmed56==='yes'&&c.mixStamp56===mixStamp(s,p)&&Array.isArray(c.water56)&&c.water56.every(g=>text(g.name))&&new Set(c.water56.map(g=>text(g.name).toLowerCase())).size===c.water56.length&&x.mode==='tep',irrigation:c.irr,loss:sew.loss,external:sew.import});
     const t=w.totals.total,h=w.totals.hot,cold=w.totals.cold,calc=w.confirmed?'Расчёт':'Оценка';mixValid56=w.confirmed&&w.irrigation===0&&(local||central)&&x.mode==='tep';
     for(const z of w.groupRows){extraInputs56.push(['Группа · '+z.name,z.source]);for(const [type,lab] of [['total','общая'],['cold','ХВС'],['hot','ГВС']]){const v=z[type],f=v.inputs||{};extraInputs56.push(...Object.entries(f).map(([k,v])=>[z.name+' · '+lab+' · '+k,v]));add(z.name+' · '+lab+' средние сутки','м³/сут',v.daily,'U × суточная норма / 1000',calc);}}
     core('Водопотребление: среднесуточное','м³/сут',houseOK?w.waterWithIrrigation:null,'Σ среднесуточных расходов групп + полив',calc);
     add('В том числе ГВС','м³/сут',houseOK?h.daily:null,'Σ ГВС групп; часть общего расхода',calc);
     add('ХВС от водоканала','м³/сут',houseOK?(local?w.waterWithIrrigation:central?total(cold.daily,w.irrigation):null):null,local?'Местная ГВС: общий расход с поливом':central?'Отдельная ГВС: ХВС групп + полив':'Схема ГВС не задана',calc);
     for(const [z,lab] of [[t,'Общая вода'],[cold,'ХВС'],[h,'ГВС']]){add(lab+' · эквивалентный q0','л/с',z.q0,'Σ(NiPi q0i) / Σ(NiPi)',calc);add(lab+' · ΣNiPi','',z.np,'Σ вероятностных вкладов групп',calc);add(lab+' · α секундный','',z.alpha,'Таблицы Б.1/Б.2, '+w.method,calc);add(lab+' · эквивалентный q0hr','л/ч',z.q0hr,'Σ(NiPhri q0hri) / Σ(NiPhri)',calc);add(lab+' · α часовой','',z.alphaHour,'Таблицы Б.1/Б.2, '+w.method,calc);add(lab+' · хозяйственный максимум часа (без полива)','м³/ч',z.hour,'0,005 × '+(z.q0hr??'—')+' × '+(z.alphaHour??'—'),calc);add(lab+' · хозяйственный секундный максимум (без полива)','л/с',z.second,'5 × '+(z.q0??'—')+' × '+(z.alpha??'—'),calc);}
     const q=local?t:central?cold:null;add('Максимальный час ХВС на вводе','м³/ч',houseOK&&w.irrigation===0?q?.hour:null,'Совместный расчет групп без суммирования пиков; только при отсутствии полива',calc,{reqPeak:true});add('Максимальная секунда ХВС на вводе','л/с',houseOK&&w.irrigation===0?q?.second:null,'Совместный расчет групп без суммирования пиков; только при отсутствии полива',calc,{reqPeak:true});if(central){add('Максимальный час отдельной ГВС','м³/ч',houseOK?h.hour:null,'Отдельное ГВС по общей вероятностной группе',calc,{reqPeak:true});add('Максимальная секунда отдельной ГВС','л/с',houseOK?h.second:null,'Отдельное ГВС по общей вероятностной группе',calc,{reqPeak:true});}
     warnings.push(...w.warnings);if(!houseOK)warnings.push('Жилые группы отсутствуют либо сведения по их населению не совпадают с ТЭП выбранного контура. Итог по этой границе и К1 не рассчитан. Уточните распределение.');if(w.irrigation!==0)warnings.push('Пиковый режим с поливом не определён. Хозяйственный пик отдельно; требуется совместный расчет ввода.');waterCooling={W:houseOK?w.waterWithIrrigation:null,irr:w.irrigation,kind:calc,mode:m,groupRows:w.groupRows};break;
    }
    const local=c.hotScheme==='local',central=c.hotScheme==='central',method=c.alphaMethod==='linear'?'linear':'upper';
    const vk=E||root.Engineering19,rawPeople=a.people??null, actualPeople=p.scope==='detail'?b.e?.people>0:Array.isArray(s.houses)&&s.houses.length>0&&s.houses.every(h=>num(h.population)>0);
    const fixedOK=m==='vk'&&x.mode==='tep'&&rawPeople>0&&actualPeople&&Number.isSafeInteger(n('nfix'))&&n('nfix')>0&&c.homogeneous==='yes';
    const z=fixedOK?vk.water31(rawPeople,n('nfix'),local?'total':'cold',method):null;
    const res=m==='linked'?use('water'):m==='manual'?n('res'):m==='vk'?vk.water31(rawPeople,null,'total',method).daily:a.water??null;
    const hot=m==='linked'?use('hot'):m==='manual'?n('hot'):m==='vk'?vk.water31(rawPeople,null,'hot',method).daily:a.hot??null;
    const ledger=Array.isArray(c.water34)&&c.water34.length>0;
    const mixed=ledger?c.water34.map(row=>({name:text(row.name),k:row.k,w:sane(num(row.w)),h:sane(num(row.h))})):[];
    const complete=!ledger||mixed.every(row=>row.name&&row.w!=null&&row.h!=null&&row.h<=row.w)&&new Set(mixed.map(row=>row.name.toLowerCase())).size===mixed.length;
    const other=ledger?complete?total(...mixed.map(r=>r.w)):null:n('other'),otherH=ledger?complete?total(...mixed.map(r=>r.h)):null:n('otherHot'),irr=n('irr');
    for(const row of mixed){const label=waterNames[row.k]+' · '+(row.name||'без названия');add(label,'м³/сут',row.w,'Ввод: общая вода группы','Ввод');add(label+' · в т. ч. ГВС','м³/сут',row.h,'Ввод: ГВС входит в общий расход группы','Ввод');}
    if(!complete)warnings.push('Проверьте группы прочих потребителей: имена уникальны, общий расход и ГВС заполнены, ГВС не больше общего расхода. Итог не рассчитан.');
    const h=(hot!=null&&res!=null&&hot<=res&&otherH!=null&&other!=null&&otherH<=other)?hot+otherH:null,W=total(res,other,irr),calc=(m==='auto'||m==='vk'&&!fixedOK)?'Оценка':'Расчёт';
    if((hot>res&&res!=null)||(otherH>other&&other!=null))warnings.push('Доля ГВС превышает объём воды соответствующей группы.');
    add('Жильё: хозяйственная вода','м³/сут',res,m==='linked'?linked('water'):m==='auto'?'Профиль воды × жителей из паспорта':m==='vk'?'180 л/(чел.·сут), СП 30 табл. А.2; ГВС 70 л/(чел.·сут)':'По расчёту ВК',calc);
    add('Другие потребители без полива','м³/сут',other,'Рассчитать по назначению; 0 только если отсутствуют','Ввод');
    add('Безвозвратный полив','м³/сут',irr,'Отдельное значение; не входит в К1','Ввод');
    core('Водопотребление: среднесуточное','м³/сут',W,'Qжил + Qпроч + Qполив; не максимум суток',calc);
    add('В том числе ГВС','м³/сут',h,'ГВС жилья + ГВС прочих; часть общего расхода',calc);
    const cold=c.hotScheme==='local'?W:c.hotScheme==='central'&&h!=null&&W!=null?W-h:null;
    add('ХВС от водоканала','м³/сут',cold,c.hotScheme==='local'?'ХВС включает воду на местное приготовление ГВС':'При отдельном вводе ГВС: Qобщ − QГВС',calc);
    if(m==='manual')add('Максимальный суточный расход ХВС','м³/сут',n('dayMax'),'Ввод по обоснованию; не тождественен среднесуточному','Ввод');
    // A linked homogeneous design peak is not promoted if additional users or scope remain open.
    const pure=(m==='linked'||m==='vk')&&other===0&&irr===0&&(local||central);
    const hrKey=local?'hour':'coldHour31', secKey=local?'peak':'coldSecond31';
    const basisVk='СП 30, табл. А.2 / Б.1–Б.2; U='+rawPeople+', N='+n('nfix')+', '+(method==='linear'?'интерполяция Б.2':'верхний узел Б.1/Б.2')+'; '+(local?'общий хозяйственный расход':'отдельный ввод ХВС')+'. Концевые участки проверить отдельно.';
    add('Максимальный час ХВС на вводе','м³/ч',m==='manual'?n('wh'):pure?(m==='vk'?z?.hour:use(hrKey)):null,m==='vk'&&fixedOK?basisVk:pure?linked(hrKey):'Пик по расчётной группе ввода, не сумма пиков',calc,{reqPeak:true});
    add('Максимальная секунда ХВС на вводе','л/с',m==='manual'?n('ws'):pure?(m==='vk'?z?.second:use(secKey)):null,m==='vk'&&fixedOK?basisVk:pure?linked(secKey):'Пик по расчётной группе ввода, не сумма пиков',calc,{reqPeak:true});
    if(m==='vk'&&!fixedOK)warnings.push('Для СП 30 нужны проектные жители, число приборов и подтверждение одной однородной жилой группы с ваннами ≥ 1 500 мм с душем; для территориальной концепции пики не рассчитываются.');
    if(m==='vk'&&!pure)warnings.push('При прочих потребителях или поливе максимум требуется из расчёта совместного режима.');
    if(central){
     const zh=m==='vk'&&fixedOK&&Number.isSafeInteger(n('nfixH'))&&n('nfixH')>0?vk.water31(rawPeople,n('nfixH'),'hot',method):null;
     const hotSource=m==='vk'?'СП 30, табл. А.2 / Б.1–Б.2, ввод ГВС; U='+rawPeople+', N='+n('nfixH'):m==='manual'?'Ввод по профильному расчёту':'Подробная однородная группа: отдельные приборы ГВС';
     add('Максимальный час отдельной ГВС','м³/ч',m==='manual'?n('hHour'):pure?(m==='vk'?zh?.hour:use('hotHour')):null,hotSource,calc,{reqPeak:true});
     add('Максимальная секунда отдельной ГВС','л/с',m==='manual'?n('hSec'):pure?(m==='vk'?zh?.second:use('hotSecond31')):null,hotSource,calc,{reqPeak:true});
    }
    if(m==='linked'&&!pure)warnings.push('Связанный пик предназначен для однородной группы. При поливе или прочих потребителях задайте максимум по расчёту совместного режима.');
    if(!['local','central'].includes(c.hotScheme))warnings.push('Укажите схему приготовления и подачи ГВС.');
    waterCooling={W,irr,kind:calc,mode:m};
    break;
   }
   case 'sewer':{
    const loss=n('loss'), external=n('import'), w=waterCooling;
    if(w?.groupRows){for(const z of w.groupRows)add('Баланс К1 · вода группы '+z.name,'м³/сут',z.total.daily,'Среднесуточное водопотребление группы; без распределения потерь по корпусам','Справочно');add('Баланс К1 · полив исключается','м³/сут',w.irr,'Безвозвратный полив не поступает в К1','Ввод');add('Баланс К1 · прочие потери','м³/сут',loss,'Безвозвратные расходы кроме полива','Ввод');add('Баланс К1 · внешние поступления','м³/сут',external,'Дополнительные стоки','Ввод');}
    const wOK=w&&w.W!=null&&w.irr!=null&&loss!=null&&external!=null&&loss<=w.W-w.irr;
    if(w&&w.W!=null&&w.irr!=null&&loss!=null&&loss>w.W-w.irr)warnings.push('Потери превышают объём хозяйственного водопотребления.');
    const balance=wOK?sane(w.W-w.irr-loss+external):null;
    const inherited=m==='linked'&&w?.mode!=='auto';
    core('Среднесуточные бытовые стоки','м³/сут',m==='manual'?n('sd'):inherited?use('sewer'):balance,m==='manual'?'По отдельному расчёту':inherited?linked('sewer'):'Вода − полив − другие потери + внешние стоки',m==='auto'||m==='linked'&&!inherited?'Оценка':'Расчёт');
    add('Секундный расход на выпуске','л/с',m==='manual'?n('ss'):m==='linked'?use('sewerHorizontal'):null,m==='linked'?linked('sewerHorizontal'):'Расчёт участка выпуска; не расход стояка','Расчёт',{reqPeak:true});
    break;
   }
   case 'heat':{
    const area=positive('heated')??a.area??null;
    const heater=positive('heatingRate'),estimate=area>0&&heater?area*heater/1000:null;
    if(m==='auto')sample('Сценарная оценка отопления','кВт',estimate,n('heated')>0?'Введённая отапливаемая площадь × удельная / 1000':'Площадь квартир из ТЭП × удельная / 1000; не весь отапливаемый объём');
    if(m==='manual'){
     input('heating','Отопление','кВт');input('vent','Вентиляция','кВт');input('dhw','ГВС','кВт');input('heatOther','Прочее','кВт')
    }else if(m==='linked'){
     for(const [id,title] of [['heat','Отопление и вентиляция'],['hotHeatPeak','ГВС · максимум'],['hotHeatAvg','ГВС · средний час']])add(title,'кВт',use(id),linked(id))
    }
    const candidate=m==='linked'?use('heatAll'):total(m==='manual'?n('heating'):estimate,n('vent'),n('dhw'),n('heatOther'));
    core('Тепловая нагрузка на точке','кВт',candidate,m==='linked'?linked('heatAll'):'Отопление + вентиляция + ГВС + прочее для проверенного расчётного режима',m==='auto'?'Оценка':'Расчёт');
    add('Тепловая нагрузка (вторая единица)','Гкал/ч',candidate==null?null:candidate/1163,'1 Гкал/ч ≈ 1163 кВт',m==='auto'?'Оценка':'Расчёт');
    break;
   }
   case 'rain':{
    const f=positive('rf'),fraction=factor('hard',100),h=factor('psiH'),soft=factor('psiS'),r=positive('rq');
    const psi=[fraction,h,soft].every(Number.isFinite)?h*fraction/100+soft*(1-fraction/100):null;
    if(m==='auto'){add('Средневзвешенный коэффициент стока','д. ед.',psi,'ψтв × доля + ψпроч × (1 − доля)','Оценка');sample('Ориентир притока с территории','л/с',f&&psi!=null&&r?f/10000*psi*r:null,'Fводосбора, га × ψср × i; НЕ нормативный гидравлический расчёт')}
    core('Расход на выпуске','л/с',m==='linked'?use('storm'):m==='manual'?n('rdesign'):null,m==='linked'?linked('storm')+' · границы и условия выпуска сверить отдельно':'По расчёту участка сети/сброса');
    break;
   }
   case 'fire':{
    const o=m==='linked'?use('fire'):m==='manual'?n('out'):null,t=positive('duration');
    core('Наружное пожаротушение','л/с',o,m==='linked'?linked('fire')+' · только один пожар':'По расчёту наружного ПТ');
    add('Объём наружного ПТ без пополнения','м³',m==='linked'?use('fireVolume'):o!=null&&t?o*t*3.6:null,'3,6 × расход × часы; не вместимость резервуара');
    add('ВПВ','л/с',m==='linked'?use('vpv'):m==='manual'?n('int'):null,m==='linked'?linked('vpv'):'По расчёту ВПВ','Расчёт',{reqPeak:true});
    add('АУПТ','л/с',m==='linked'?use('aup'):m==='manual'?n('aup'):null,m==='linked'?linked('aup'):'Только по гидравлическому расчёту','Расчёт',{reqPeak:true});
    break;
   }
   case 'gas':{
    const eta=factor('eta',100),hv=positive('hv'),copyStale=!!c.gasHeatStamp56&&c.gasHeatStamp56!==gasHeatStamp(p,result.systems.heat),q=copyStale?null:n('boiler'),other=n('gasOther');if(copyStale)warnings.push('Тепловой расчёт изменился после переноса. Газовую оценку необходимо пересчитать.');
    if(m==='auto')sample('Ориентир на газовую котельную и прочие приборы','м³/ч',q!=null&&eta>0&&hv&&other!=null?q/(eta/100*hv)+other:null,'Qпол / (η × Qнр) + Qпроч; не подбор оборудования и не паспортный максимум');
    core('Максимальный часовой расход газа','м³/ч',m==='linked'?use('gas'):m==='manual'?n('gdesign'):null,m==='linked'?linked('gas'):'Из расчёта состава оборудования и одновременности');
    break;
   }
   case 'tel':{
    const per=n('telPer'),o=n('telOther'),rv=n('telReserve');
    const q=Number.isSafeInteger(a.apartments)&&a.apartments>=0&&Number.isSafeInteger(per)&&Number.isSafeInteger(o)?a.apartments*per+o:null;
    const qty=Number.isSafeInteger(q)?q:null;
    const withReserve=qty!=null&&rv!=null?Math.ceil(qty+qty*rv/100):null;
    const z=Number.isSafeInteger(withReserve)?withReserve:null;
    if(['telPer','telOther'].some(f=>entered89(c[f])&&n(f)==null))warnings.push('Количество точек связи и подключений на квартиру — только целые неотрицательные числа.');
    if(q!=null&&qty==null||withReserve!=null&&z==null)warnings.push('Количество точек связи выходит за диапазон точных целых чисел.');
    add('Точки без резерва','шт.',qty,'Квартиры из ТЭП × точек на квартиру + другие точки',m==='auto'?'Оценка':'Расчёт');
    core('Точки с резервом','шт.',z,'Округление вверх: точки × (1 + резерв / 100)',m==='manual'?'Расчёт':'Оценка');
    break;
   }
  }
  if(!skip){let additional=null;
   if(key==='heat'&&Object.keys(c).some(k=>k.startsWith('heat')&&k.endsWith('56')&&String(c[k]??'').trim())){const staleClimate=heatClimateStale(s,p,c),staleRate=heatRateStale(s,p,c);if(staleClimate)warnings.push('Климатический паспорт изменился. Обновите автоматические климатические данные; старый ориентир ОВ не применяется.');if(staleRate)warnings.push('Этажность/ГСОП или область таблицы 15 СП 50 изменились. Подберите q повторно.');additional=Heat().heat(s,{volume:c.heatVolume56,rate:staleRate?null:c.heatRate56,rateRef:c.heatRateRef56,tInside:c.heatTi56,tOutside:staleClimate?null:c.heatTe56,climateRef:c.heatClimRef56,dhw:c.heatDhw56,dhwRef:c.heatDhwRef56,dhwLoss:c.heatLoss56,dhwLossRef:c.heatLossRef56,dhwCompatible:c.heatCompat56});}
   if(key==='rain'&&Object.keys(c).some(k=>k.startsWith('roof')&&k.endsWith('56')&&String(c[k]??'').trim()))additional=Heat().roof({roofArea:c.roofArea56,wallArea:c.roofWall56,q20:c.roofQ2056,n:c.roofN56,rainRef:c.roofRef56});
   if(key==='fire')additional=Extra().fire(c);if(key==='tel')additional=Extra().optical(c,a);if(key==='power')additional=Extra().power(s,p,c);
   if(additional){for(const z of additional.rows||[])rows.push({label:z.label,unit:z.unit,value:Number.isFinite(z.value)?z.value:null,limit:null,delta:null,formula:z.formula+(z.ref?' · '+z.ref:''),kind:z.kind||'Оценка',supplement56:true});warnings.push(...(additional.issues||[]))}
  }
  const transferStale=!!c.transfer34&&(key!=='power'||c.transfer34!==R34.stamp([s.electric,p.label,p.scope,p.detail,p.cad,p.address,c.org,c.point,c.p]))||!!c.transfer60&&(key!=='power'||!(typeof module==='object'?require('./power60.js'):root.Power60).transferCheck(s,p));
  const main=rows.find(r=>r.main);
  if(!skip){const T=typeof module==='object'?require('./thermal60.js'):root.Thermal60;const ext=key==='power'?(typeof module==='object'?require('./power60.js'):root.Power60).supplemental(s,p):T.assess(key,s,p,c,{main,rows,...b});if(ext){for(const z of ext.rows||[])rows.push({label:z.label,unit:z.unit,value:Number.isFinite(z.value)?z.value:null,limit:null,delta:null,formula:z.formula+(z.ref?' · '+z.ref:''),kind:z.kind||'Оценка',supplement60:true});warnings.push(...(ext.issues||ext.warnings||[]));}}
  const compared=key==='water'?rows.find(r=>r.label==='ХВС от водоканала'):main;
  if(!skip&&m==='manual'&&key==='water'){
   const daily=compared?.value,hr=n('wh'),sec=n('ws'),dayMax=n('dayMax'),hotDaily=rows.find(r=>r.label==='В том числе ГВС')?.value;
   const bad=(a,b)=>a!=null&&b!=null&&a>b+1e-8*Math.max(1,Math.abs(a),Math.abs(b));
   if(bad(daily,dayMax)||bad(daily,hr==null?null:24*hr)||bad(dayMax,hr==null?null:24*hr)||bad(hr,sec==null?null:3.6*sec)||c.hotScheme==='central'&&(bad(hotDaily,n('hHour')==null?null:24*n('hHour'))||bad(n('hHour'),n('hSec')==null?null:3.6*n('hSec')))){consistency67=false;warnings.push('Несовместимые сутки, час и секунда на одном вводе: максимальный час должен быть не меньше среднечасового расхода, максимальная секунда — не меньше часового среднего, максимальные сутки — не меньше средних. Сверьте исходные данные.');}
  }
  const checkStamp=R34.basis(s,p,c,key,{main});
  const stale66=!!c.stamp34&&(!filled66(c.check34)||c.stamp34!==checkStamp);
  const sourceMismatch72=v=>parcel72.effective.length&&R34.cad(v).some(id=>!parcel72.effective.includes(id));
  const basisIssue72=!skip&&sourceMismatch72(c.basis)?'В основании расчёта указан чужой кадастровый номер. Нагрузку перенести нельзя без сверки документа.':'';
  const tuSource72=sourceMismatch72(c.tuRef)?'В документе ТУ указан чужой кадастровый номер.':'';
  const tuIssue66=skip||!entered89(c.tu)?'':parcel72.issue||basisIssue72||tuSource72||checkTU66(c,key,now);
  const requested=loadValue89(key,'requested34',c.requested34);
  const requestIssue89=!skip&&entered89(c.requested34)&&requested==null?(key==='tel'?'Запрос точек связи должен быть целым неотрицательным числом.':'Введён некорректный объём запроса.'):'';
  if(requestIssue89)warnings.push(requestIssue89);
  if(tuIssue66)warnings.push('Лимит не сравнивается. '+tuIssue66);
  const limit=skip||tuIssue66||stale66||transferStale?null:n('tu');
  if(compared){compared.limit=limit;compared.delta=!!c.stamp34&&!stale66&&!requestIssue89&&compared.value!=null&&limit!=null&&compared.kind!=='Оценка'&&m!=='auto'&&x.mode==='tep'&&basis&&!b.issue&&!transferStale&&compared.value>=0?limit-compared.value:null;}
  
  if(!skip){
   if(parcel72.issue)warnings.push(parcel72.issue);
   if(basisIssue72)warnings.push(basisIssue72);
   if(m==='linked'&&p.scope!=='detail')warnings.push('Для связи с расчётом выберите контур «Группа из Нагрузок».');
   if(x.mode==='concept')warnings.push('Основа проекта — концепция участка; расчётные нагрузки ТУ/РСО не подтверждены.');
   if(!basis||!filled66(c.point)||!filled66(c.org))warnings.push('Заполните основание расчёта, организацию и границу нагрузки.');
   if(!main||main.value==null||rows.some(r=>r.reqPeak&&r.value==null))warnings.push('Есть незаполненные расчётные показатели; прочерк не означает ноль.');
   
  }else if(!basis)warnings.push('Укажите основание, почему присоединение не требуется.');
  const incomplete=(!mixValid56||transferStale||!main||main.value==null||rows.some(r=>r.reqPeak&&r.value==null)||!basis||!filled66(c.point)||!filled66(c.org)||!consistency67||!!b.issue||!!basisIssue72||m==='linked'&&p.scope!=='detail'||key==='water'&&(!['local','central'].includes(c.hotScheme)||rows.find(r=>r.label==='В том числе ГВС')?.value==null));
  const schemeConflict=skip&&(key==='heat'&&s.input60?.heating==='central'||key==='gas'&&s.input60?.heating==='localGas'||key==='water'&&c.hotScheme==='central');if(schemeConflict)warnings.push('Конфликт выбранной схемы инженерного обеспечения и отметки «Не требуется». Сверьте исходные данные и основание неприменимости.');
  const status=schemeConflict?'Конфликт схемы — перепроверить':skip?(basis?'Не требуется (по введённому основанию)':'Не требуется — основание не указано'):m==='auto'||x.mode==='concept'?'Предпроектная оценка':incomplete?'Неполный расчётный лист':'Расчётный лист для проверки ГИПом';
  if(compared&&status!=='Расчётный лист для проверки ГИПом')compared.delta=null;
  if(compared?.delta<0)warnings.push('Нагрузка превышает документированный лимит для введённой точки.');
  const review=!c.stamp34?'Не проверено':stale66||transferStale||status!=='Расчётный лист для проверки ГИПом'?'Основание изменилось — перепроверить':requestIssue89||tuIssue66?'Отметка сверки не действует — уточнить запрос или документ ТУ':'Проверка расчётной базы отмечена пользователем';
  if(transferStale)warnings.push('Подробная электрика или граница контура изменилась. Значение в листе сохранено: перенесите его снова либо проверьте независимый расчёт.');
  if(c.stamp34&&review.startsWith('Основание'))warnings.push(review+'; прежняя проверка не действует.');

  if(requested!=null&&!filled66(c.basis34))warnings.push('Укажите обоснование расхождения или выбора запрашиваемой нагрузки.');
  if(requested!=null&&compared?.value!=null&&m!=='auto'&&requested<compared.value)warnings.push('Запрос ниже расчётной потребности на данной границе.');
  if(requested!=null&&limit!=null&&requested>limit)warnings.push('Запрос превышает документированный лимит ТУ.');
  result.systems[key]={...d,tuIssue66,requestIssue89,rows,warnings,status,main,compared,c,requested,requestUnit:units34[key],review,checkStamp,transferStale,schemeConflict,inputs:[...sourceFields,...defs[key]].filter(([k])=>c[k]!=null&&String(c[k]).trim()!=='').map(([k,l])=>[l,c[k]]).concat(extraInputs56)};
 }
 return result
}
function validate(o){
 if(!o||typeof o!=='object'||!Array.isArray(o.profiles)||!o.profiles.length||o.profiles.length>30||!Number.isSafeInteger(o.active)||o.active<0||o.active>=o.profiles.length)throw Error('Повреждены расчётные контуры РСО');
 const fields=new Set(meta.map(([k])=>k).concat('scope','detail','systems'));
 const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const val=v=>typeof v==='string'&&v.length<=700||typeof v==='number'&&valid(v);
 for(const p of o.profiles){
  if(!plain(p)||!['project','detail'].includes(p.scope)||!plain(p.systems)||Object.entries(p).some(([k,v])=>!fields.has(k)||k!=='systems'&&!val(v)))throw Error('Повреждён расчётный контур РСО');
  for(const [k,c] of Object.entries(p.systems)){
   if(!own(groups,k)||!plain(c))throw Error('Повреждён расчёт системы РСО');
   if(tuFields66.some(([field])=>own(c,field)&&typeof c[field]!=='string'))throw Error('Поля документа ТУ заполняются текстом');
   if(own(c,'tuStatus66')&&(typeof c.tuStatus66!=='string'||!own(tuStatuses66,c.tuStatus66)&&c.tuStatus66!==''))throw Error('Неизвестный статус действия ТУ');
   const allowed=new Set(sourceFields.concat(defs[k]).map(([a])=>a).concat('mode',...extra34,...(k==='power'?['powerType','transfer60','powerInput60']:k==='gas'?['gasHeatStamp56']:k==='heat'?['heatClimateOwned60','heatClimateStamp60','heatRateStamp60']:k==='water'?['hotScheme','alphaMethod','homogeneous','water34','water56','mixConfirmed56','mixStamp56']:[])));
   if(Object.entries(c).some(([a,v])=>!allowed.has(a)||(a==='water56'?(!Array.isArray(v)||v.length>20||v.some(row=>!plain(row)||row.k&&!['housing','commerce','parking','other'].includes(row.k)||Object.keys(row).some(k=>!['k','name','source','U','Nt','Nc','Nh','dt','dc','dh','st','sc','sh','ht','hc','hh','qt','qc','qh'].includes(k))||Object.values(row).some(t=>!val(t)))):a==='water34'?(!Array.isArray(v)||v.length>20||v.some(row=>!plain(row)||Object.keys(row).length!==4||!waterGroups.includes(row.k)||typeof row.name!=='string'||row.name.length>150||!['w','h'].every(t=>val(row[t])))):!val(v)))||c.mode&&!['auto','linked','manual','na','vk','mix56'].includes(c.mode)||['vk','mix56'].includes(c.mode)&&k!=='water'||c.mode==='linked'&&k==='tel'||c.powerType&&!['elec','mixed'].includes(c.powerType)||c.hotScheme&&!['local','central'].includes(c.hotScheme)||c.alphaMethod&&!['upper','linear'].includes(c.alphaMethod)||c.homogeneous&&!['yes'].includes(c.homogeneous))throw Error('Некорректные поля расчёта системы РСО');
  }
 }
 return o
}
const api={units34,tuRegimes66,tuFields66,tuStatuses66,tuStatusLabel66,count89,loadValue89,checkTU66,parcelScope72,filled66,VERSION,STATE,groups,keys,defs,meta,sourceFields,extra56,extra60,waterGroups,waterNames,empty,assess,validate,mixStamp,gasHeatStamp,heatClimateStamp,heatRateStamp,heatClimateStale,heatRateStale};
if(typeof module==='object')module.exports=api;else root.RSOEngine=api;
})(typeof window==='undefined'?globalThis:window);
