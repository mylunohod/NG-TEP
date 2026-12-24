/* Справка и безопасная учебная зона 0.76.
 * Значения всегда читаются из существующего расчётного ядра. Нет записи проекта,
 * внешнего API, нового нормативного справочника или второго двигателя расчётов. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Help76=api})(globalThis,function(root){
'use strict';
const finite=Number.isFinite,clone=x=>JSON.parse(JSON.stringify(x));
const H=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const F=x=>finite(x)?x.toLocaleString('ru-RU',{maximumFractionDigits:2}):'Нет данных';
const unit=(x,u='')=>F(x)+(finite(x)&&u?' '+u:'');
const deps=()=>typeof module==='object'?{P:require('./planning-engine'),Q:require('./quick55'),M:require('./model'),A:require('./audit-engine'),R:require('./regional')}: {P:root.PlanningEngine,Q:root.Quick55,M:root.Model,A:root.AuditEngine,R:root.Regional};
const terms=[
 {id:'land',title:'Площадь ЗУ и расчётный контур',keys:'ЕГРН ГПЗУ гектары полезная доступная площадь граница участок',page:'plot',text:'Площадь для расчёта определяется активным контуром и исходными документами. Доступная для размещения площадь может быть меньше. Не подменяйте нормативный знаменатель остатком после исключения зон.',formula:'1 га = 10 000 м². Полная и доступная площади — разные величины.'},
 {id:'kz',title:'Кз · коэффициент застройки',keys:'КЗ процент застройки пятно здания footprint',page:'plot',text:'Показывает долю земли под пятном зданий. Нормативный предел определяется регламентом в применимой редакции, нередко по этажности; расчётное отношение не доказывает соответствие.',formula:'Кз (%) = пятно зданий / площадь расчётного ЗУ × 100%.'},
 {id:'kpd',title:'КПЗ · плотность застройки',keys:'КПЗ плотность коэффициент надземная поэтажная площадь gfa этажность',page:'plot',text:'Характеризует суммарную поэтажную площадь относительно ЗУ. Не смешивайте с процентом пятна, плотностью населения или продаваемой площадью. Состав площади и знаменатель сверяются с документацией конкретного контура.',formula:'КПЗ = принятая надземная поэтажная площадь / площадь расчётного ЗУ.'},
 {id:'floors',title:'Этажность',keys:'этажи этажность высота этаж',page:'plot',text:'Не равна высоте в метрах. Строки таблицы ГПЗУ для разных этажностей должны применяться именно к соответствующей этажности; отсутствующую строку нельзя заменять соседней.',formula:'Предел этажности и Кз/КПЗ берутся из проверенного регламента. Концепция даёт только оценку.'},
 {id:'reg',title:'ПЗЗ, РНГП, МНГП, ВРИ, ГПЗУ',keys:'территориальная зона градостроительный регламент не установлен норма документы',page:'plot',text:'ГПЗУ, ПЗЗ и документы планировки надо сверять по кадастровому номеру, дате, территориальной зоне и стадии. РНГП/МНГП устанавливают применимые градостроительные нормативы. Неизвестный или неустановленный регламент не означает разрешение либо нулевой предел.',formula:'Нет единой универсальной нормы для всех регионов. Система показывает применимое основание или отсутствие данных.'},
 {id:'zones',title:'ЗОУИТ и ограничения',keys:'красные линии зоны охраны отступ санитарно защитная зона сзз окн запрет',page:'map30',text:'Пересечение участка с зоной не всегда означает полный запрет. Проверьте режим каждой зоны, документ и границы. Пересекающиеся запрещённые территории объединяют без двойного вычитания. Карта без проверенного режима не подтверждает возможность строительства.',formula:'Площадь объединения пересечений, а не арифметическая сумма всех пересечений.'},
 {id:'sales',title:'Продаваемая площадь жилья',keys:'продажа квартиры жилая площадь выход м2 квартир площадь общая',page:'calc',text:'Площадь, принимаемая для предварительной оценки продажи, отличается от площади пятна и надземной площади. Разделяйте жильё и нежилые помещения; общую площадь, назначение и коммерцию сверяйте по экспликации.',formula:'В концепции площадь квартир = число квартир × принятая средняя площадь квартиры. Не добавляйте коммерцию в жилую площадь.'},
 {id:'buildingArea',title:'Площади здания, квартир и КПЗ',keys:'общая площадь здания надземная подземная МОП лоджия балкон приведённая кадастровая площадь жилого помещения СП54 СП42',page:'reports',text:'Общая проектная площадь здания, суммарная площадь проекций надземных этажей для КПЗ, общая площадь квартир, площадь жилых помещений по ЖК РФ и продаваемая площадь — разные величины. Балконы и лоджии учитываются по применимой методике, а не одинаково во всех показателях. Для сравнения документов используйте междокументную сверку в режиме ГИПа.',formula:'Не выводить КПЗ из общей площади здания; требуется отдельный документированный числитель и площадь расчётной территории.'},
 {id:'volume',title:'Строительный объём и число этажей',keys:'объем строительный объём надземные подземные этажи количество высота м3 технический этаж',page:'reports',text:'Объём надземной и подземной частей указывают отдельно. Надземная этажность, общее количество этажей и высота — самостоятельные признаки; секции могут различаться.',formula:'Рассчитывать объём по применимой методике и планам/разрезам. Умножение пятна на этажи и типовую высоту — только предварительный ориентир.'},
 {id:'docTep',title:'Сверка ТЭП между документами',keys:'АР ПЗУ ПД ТЗ пояснительная записка источник редакция лист проектная документация экспертиза расхождения',page:'reports',text:'В режиме ГИПа откройте «Отчёты и резервные копии», затем междокументную сверку. Загрузите читаемую таблицу или PDF, укажите объект, редакцию и методику, проверьте кандидаты по оригиналу. Разные базы нельзя считать расхождением или совпадением.',formula:'Сравниваются только одноимённые показатели одного объекта и сопоставимой методики. Числа не переносятся в проект автоматически.'},
 {id:'apartments',title:'Число квартир',keys:'квартиры жилые единицы количество квартира квартирография',page:'calc',text:'Введённые проектные квартиры и сценарная оценка — разные показатели. Сценарий ограничивается коэффициентами, балансом, этажностью, вместимостью и известными правилами. Изменение допущения не изменяет фактические ТЭП.',formula:'Сценарную вместимость подбирает существующий модуль «Быстрая оценка потенциала» с округлением до целых и проверками.'},
 {id:'people',title:'Население: прогноз и нормативная база',keys:'жители люди чел население плотность заселение школа',page:'calc',text:'Прогноз заселения и численность для градостроительного норматива могут различаться. Для каждой сети, парковок и соцобъектов нужна её применимая база, а не подстановка одного числа во все расчёты.',formula:'Для сценарного прогноза число квартир × принятое число жителей на квартиру, с округлением вверх. Нормативное население рассчитывается отдельно по региональной модели.'},
 {id:'parking',title:'Машино-места: потребность и вместимость',keys:'парковки парковка длительные гостевые коммерция м/м м/мест резерв места',page:'calc',text:'Разделяйте длительные, гостевые и коммерческие места. Потребность не равна проектной вместимости. Места за границей участка без основания не заменяют подтверждённые места на участке. Подземные и наземные места по-разному занимают территорию. Потребность мест кратковременной остановки и объектов не переносится автоматически из других регионов или категорий.',formula:'Удельные показатели и правила округления зависят от региона, стадии и категории; расчёты показываются отдельно. При фиксации мест сама вместимость не меняется автоматически.'},
 {id:'green',title:'Озеленение и площадки',keys:'озеленение газон чистое зелень благоустройство детские спортивные отдых спортивная площадка',page:'calc',text:'Не вся зелёная территория автоматически засчитывается в норматив. Площадки, проезды, наземные парковки и пятно не должны вычитаться дважды. Удельные требования зависят от документов. Подтверждение наличия проверяется отдельно.',formula:'Если основанием задана доля, используется площадь соответствующего ЗУ; если задано м²/чел., берётся применимая нормативная база жителей. Сценарный баланс считает более строгие известные условия.'},
 {id:'social',title:'ДОО и школы',keys:'ДОУ ДОО детские сады детский сад школы школа мест дети социальная инфраструктура поликлиники амбулатории',page:'calc',text:'Это расчёт потребности в местах, а не подтверждение свободных мест. Разделять размещение на участке и вне участка можно только по подтверждённым данным. Амбулаторно-поликлиническая обеспеченность не подставляется автоматически. При отсутствии норматива выводится «Нет данных». Ручной удельный показатель является лишь условным допущением до проверки.',formula:'По удельному нормативу мест на 1 000 жителей: применимая численность × норматив / 1 000 с округлением вверх. Состав численности и норматив проверяются по документу.'},
 {id:'balance',title:'Баланс территории',keys:'баланс площадь участок застройка проезды свободная территория остаток исключение дефицит',page:'land',text:'Баланс показывает занятые и учтённые площади. Остаток известных площадей не всегда свободен для использования; неизвестные потребности, режимы, коллизии и реальное размещение подлежат отдельной проверке.',formula:'Остаток модели = площадь расчётного контура − известные исключения и принятые непересекающиеся статьи баланса.'},
 {id:'network',title:'Сети и ТУ · потребность, запрос, лимит',keys:'РСО ТУ технические условия сеть подключение лимит заявка запас резерв мощность расход',page:'eng',text:'Потребность, запрос в РСО и подтверждённый лимит ТУ различаются. Для сопоставления нужны одинаковые граница ввода, единицы, режим, состав потребителей и актуальные исходные. Отсутствие ТУ — это отсутствие подтверждения, а не ноль или резерв.',formula:'Резерв = подтверждённый сопоставимый лимит − сопоставимый запрос. До сверки — только оценки или отсутствие данных.'},
 {id:'power',title:'Электроснабжение (ЭОМ)',keys:'ЭОМ кВт кВА электроэнергия нагрузка трансформатор электричество электроснабжение',page:'eng',text:'Квартирная составляющая не является расчётом всей ВРУ: отдельно учитываются лифты, МОП, коммерция и прочие потребители. Нормальный режим и пожарный режим сравниваются отдельно.',formula:'Методика и подстановки доступны в подробном расчётном листе электронагрузок.'},
 {id:'water',title:'Водоснабжение (ХВС, ГВС)',keys:'вода питьевая хвс гвс кубометр сутки л/с водоснабжение',page:'eng',text:'Суточный объём, максимальный час и секундный расход — разные величины. Пожарная вода, полив, коммерция и жильё учитываются отдельно по применимым режимам. Не суммируйте пики раздельных вводов.',formula:'Суточная потребность по норме л/(чел.·сут) и численности — частная формула. Пиковые расходы рассчитывает отдельный модуль по составу приборов и вероятностной методике.'},
 {id:'sewer',title:'Бытовые стоки',keys:'водоотведение канализация стоки вк сброс',page:'eng',text:'Сопоставляйте водоотведение и водопотребление по составу и режимам. Полив, технологические потребители и безвозвратные расходы могут изменять водный баланс. Ливнёвка считается отдельно.',formula:'Применимое соотношение и единицы берутся из отдельного расчётного листа; не универсальная константа.'},
 {id:'heat',title:'Теплоснабжение (ОВ и ГВС)',keys:'тепловая нагрузка отопление вентиляция тепло гкал горячая вода ов',page:'eng',text:'Отопление, вентиляция, ГВС и теплопотери относятся к расчётным режимам. Предварительный удельный ориентир не подтверждает пиковую мощность ввода.',formula:'Расчёт и подстановки по климатическим и строительным данным — в инженерном разделе.'},
 {id:'rain',title:'Ливневая канализация',keys:'ливневка дождевые стоки осадки Q20 дождь',page:'eng',text:'Нужны площади водосбора, типы покрытий и климатическая база. Расход и ёмкость/лимит ТУ сравниваются на той же границе и в сопоставимых единицах.',formula:'Расчёт ливневых расходов зависит от водосбора, дождевой интенсивности и коэффициентов; используйте подробный расчётный лист.'},
 {id:'fire',title:'Пожарное водоснабжение',keys:'пожар пожаротушение противопожарный впв наружный гидрант',page:'eng',text:'Внутреннее и наружное пожаротушение, автоматические системы и число одновременных пожаров зависят от характеристик объекта. Неизвестные данные не заменяются нулём.',formula:'Состав и режим — по проверенным исходным и отдельно в расчётной записке пожарной воды.'},
 {id:'gas',title:'Газоснабжение',keys:'газ котельная м3/ч расход газоснабжение',page:'eng',text:'Газовая нагрузка зависит от источника тепла, оборудования, КПД и режима. Условная тепловая оценка не является подтверждением газа.',formula:'В газовом листе исходные и принятые значения показываются отдельно.'},
 {id:'comms',title:'Связь',keys:'связь интернет линии телефония абоненты',page:'eng',text:'Количество абонентских линий, выбранная технология подключения и возможности оператора различаются. Уточняйте состав, вводы и исходные по провайдеру.',formula:'Проектная потребность и подтверждённые условия подключения — отдельные значения.'},
 {id:'money',title:'Экономика проекта',keys:'выручка прибыль себестоимость цена продажи земля рентабельность стоимость изменения ВРИ плата',page:'economic',text:'Статическая сценарная оценка чувствительна к ценам, объёмам и затратам. Финансовая модель по времени, налоги и финансирование требуют подтверждённых исходных. Плата за изменение ВРИ зависит от применимой процедуры и оснований; не считать её нулевой или автоматически переносить из московского калькулятора.',formula:'Не переносите вывод или прибыль одного сценария в другой; смотрите сценарные допущения и состав затрат.'}
];
const normalize=x=>String(x??'').toLocaleLowerCase('ru-RU').replace(/ё/g,'е').replace(/[^a-zа-я0-9/]+/gi,' ').trim();
const search=q=>{const tokens=normalize(q).split(/\s+/).filter(Boolean);return terms.filter(t=>{const hay=normalize([t.title,t.keys,t.text,t.formula].join(' '));return tokens.every(x=>hay.includes(x));});};
function snapshot(s,d=deps()){
 const p=d.P.study(s),agg=d.M.aggregate(s.houses||[],d.M.options(s),s.shared||{},s.audit);
 return {p,agg,profile:d.R.profile(s.opt),regional:d.R.formula(d.M.options(s))};
}
function explanation(s,id,d=deps()){
 const {p,agg:a,profile,regional}=snapshot(s,d),q=p.concept?p.selected:null;
 const r=a.v||{},c=a.c||{},concept=p.concept,tag=concept?'Условная концепция, не проектные ТЭП':'Введённые ТЭП, применимость проверяется';
 const v=(title,val,u)=>[title,unit(val,u)];
 let rows=[],source=profile?.doc||'Нормативный источник не указан.';
 const term=terms.find(t=>t.id===id);if(!term)return {rows,source,tag};
 switch(id){
  case 'land': rows=[v('Площадь для расчёта',p.land,'м²'),v('Исключаемые зоны · сведения',d.P.n(p.site?.excluded),'м²')];source=p.landSource||source;break;
  case 'kz':case 'kpd':{const k=p[id];rows=[v('Числитель',k?.value,'м²'),v('Площадь расчётного ЗУ',p.land,'м²'),v('Расчётное отношение',k?.current,id==='kz'?'%':'м²/м²'),v('Известный предел',k?.limit,id==='kz'?'%':'м²/м²')];source=k?.source||'Нормативный предел не указан; подтвердите документ.';break;}
  case 'floors': rows=[v('Введённая / сценарная этажность',concept?q?.fl:(s.houses||[]).length&&(s.houses||[]).every(h=>d.M.n(h.floors)>0)?Math.max(...s.houses.map(h=>d.M.n(h.floors))):null,'эт.'),v('Известный предел',p.limits?.floors,'эт.')];source=p.sources?.floors||source;break;
  case 'reg': rows=[['Регламент',p.site?.regStatus||s.gip?.land?.regStatus||'Не указан'],['Зона',p.site?.zone||s.gip?.land?.zone||'Не указана'],['Кадастровый номер',p.site?.cad||s.gip?.land?.cad||'Не указан']];break;
  case 'zones': rows=[v('Площадь известных исключений',d.P.n(p.site?.excluded),'м²')];source=p.sources?.excluded||'Контуры и режимы сверяются отдельно по документам; см. карту.';break;
  case 'sales':rows=[v('Продаваемая площадь жилья',concept?q?.area:r.sales,'м²'),v('Площадь квартир',concept?q?.area:r.area,'м²'),v('Надземная площадь',concept?q?.gfa:r.gfa,'м²'),v('Коммерция отдельно',concept?q?.commercial:r.commercial,'м²')];source=p.ref||source;break;
  case 'buildingArea':rows=[v('Площадь квартир по вводу / сценарию',concept?q?.area:r.area,'м²'),v('Продаваемая площадь',concept?q?.area:r.sales,'м²'),v('Площадь, используемая при оценке КПЗ',concept?q?.gfa:r.gfa,'м²'),v('Общая площадь всего здания по иной методике',null,'м²')];source='СП 54.13330.2022, приложение А; СП 42.13330.2026, приложение Б; ЖК РФ, ст. 15 ч. 5. Применимость и состав числителя сверяются отдельно по документации.';break;
  case 'volume':source='СП 54.13330.2022, приложение А, пп. А.1.7–А.1.8. Значения по разрезам и отдельным секциям сверяются в режиме ГИПа.';break;
  case 'docTep':source='Состав ТЭП — по применимым разделам ПД, заданию и подтверждённым методикам. Проверка не заменяет экспертизу.';break;
  case 'apartments':rows=[v('Квартиры',concept?q?.q:r.apartments,'шт.')];if(concept)rows.push(['Ограничивает вариант',q?.limiting||p.z?.error||'Не установлено']);source=p.ref||source;break;
  case 'people':rows=[v('Прогноз / введённые жители',concept?q?.forecastPop:r.population,'чел.'),v('Нормативная модель',concept?q?.normPop:c.pop,'чел.')];source=regional||source;break;
  case 'parking':rows=[v('Потребность жилья',concept?q?.housingPark:c.total,'м/м'),v('Длительные (потребность)',concept?q?.long:c.l,'м/м'),v('Гостевые (потребность)',concept?q?.short:c.g,'м/м'),v('Коммерция (потребность / условный резерв)',concept?q?.publicPark:r.publicNeed,'м/м'),v('По введённым ТЭП жилья',concept?null:c.project,'м/м')];rows.push(['Проверка', 'Вместимость и режим каждого места требуют подтверждения.']);source=regional||source;break;
  case 'green':rows=[v('Озеленение · потребность',concept?q?.greenArea:c.vegetation,'м²'),v('Озеленение · проект',concept?null:r.green,'м²'),v('Детские площадки · потребность',concept?q?.kids:c.kids,'м²'),v('Спортивные площадки · потребность',concept?q?.sport:c.sport,'м²')];break;
  case 'social':rows=[v('Детский сад · потребность',concept?q?.doo:c.doo,'мест'),v('Школа · потребность',concept?q?.school:c.school,'мест'),v('Детский сад · по введённым ТЭП',concept?null:r.doo,'мест'),v('Школа · по введённым ТЭП',concept?null:r.school,'мест'),['Расположение и доступность','На ЗУ, вне ЗУ и свободные места подтверждаются отдельно.']];break;
  case 'balance': {const b=balanceModel(s,d);rows=[v('Площадь ЗУ',b.land,'м²'),v('Остаток известных площадей',b.remaining,'м²')];source=b.source;break;}
  case 'power':case 'water':case 'sewer':case 'heat':case 'rain':case 'fire':case 'gas':case 'comms':case 'network':{
   if(typeof root.Decision35?.model==='function'){
    const z=root.Decision35.model(clone(s)),key=id==='comms'?'tel':id;
    const g=z.systems?.find(x=>x.k===key);
    if(g){
     rows=[v('Расчёт на вводе / часть',g.estimate,g.calcUnit),v('Запрос',g.requested,g.unit),v('Лимит ТУ',g.limit,g.unit),v('Сопоставимый резерв',g.delta,g.unit),['Статус',g.status54||'Не проверено']];
     source=[g.calcLabel,g.ref].filter(Boolean).join(' · ')||'Источники и ТУ уточните в инженерном разделе.';
     const cr=z.concept63?.eligible?z.concept63.rows?.[key]:null;if(cr&&finite(cr.value))rows.unshift(v('Ориентир концепции (не ТУ)',cr.value,cr.unit));if(cr?.formula)rows.push(['Основание сценарной оценки',cr.formula]);
    }else{
     rows=[['Выбранный контур РСО',z.rs?.label||'Весь ЖК'],['Системы с отмеченной сверкой / неприменимые',String(z.systems?.filter(k=>k.state==='confirmed').length??0)+' из '+String(z.systems?.length??0)]];
     source='Рассматривается только выбранный контур РСО. Подтверждённые ТУ сверять отдельно.';
    }
   }else source='Сведения о выбранном вводе и расчётном листе доступны в разделе «Сети и ТУ».';
   break;
  }
  case 'money':source='Проверяйте введённый сценарий, источник цен и состава затрат в разделе «Экономика».';break;
 }
 return {rows,source,tag};
}
const colors=['#655366','#8b2635','#5f879d','#427a46','#b58539','#5f6594','#9f6b83','#438a88','#827660','#64748b','#bd812c','#556f77'];
function balanceModel(s,d=deps()){
 const p=d.P.study(s);
 if(!finite(p.land)||p.land<=0)return {land:null,items:[],remaining:null,source:p.landSource||'Нет площади',note:'Введите площадь ЗУ.'};
 if(p.concept){
  if(!p.selected||!p.balanced)return {land:p.land,items:[],remaining:null,source:p.landSource||'',note:p.z?.error||'Полный сценарный баланс не рассчитан. Уточните ввод для предварительной концепции.'};
  const items=p.zones.filter(([label])=>label!=='Остаток').map(([label,value],i)=>({label,value:label==='Исключённые зоны'?d.P.n(p.site?.excluded):finite(value)&&value>=0?value:null,color:colors[i%colors.length]}));
  return {land:p.land,items,remaining:finite(p.selected.remaining)?p.selected.remaining:null,source:p.landSource||'',note:'Условный сценарий: даже положительный остаток известных площадей не подтверждает фактическую посадку, режимы ЗОУИТ или свободный резерв.',complete:items.every(x=>finite(x.value)),concept:true,scenario:p.selected.name};
 }
 const a=d.M.aggregate(s.houses||[],d.M.options(s),s.shared||{},s.audit),b=d.A.balance(a.v,s.audit?.land);
 return {land:b.land,items:b.items.map((x,i)=>({label:x.label,value:x.value,invalid:x.invalid,color:colors[i%colors.length],source:x.source})),remaining:b.remaining,conflicts:b.conflicts,minimumUsed:b.minimumUsed,status:b.status,source:'ТЭП домов и введённый баланс; '+(p.landSource||''),note:'Арифметический баланс по введённым ТЭП. Исключения и наложения проверяются отдельно по карте; остаток известных площадей не гарантирует свободу территории.',complete:b.complete&&!b.invalid.length,concept:false};
}
function renderBalance(b){
 if(!b.items?.length||!finite(b.land)||!(b.land>0))return '<div class="h76balance-note">'+H(b.note)+'</div>';
 const conflicts=b.conflicts||[],unknown=b.items.some(a=>!finite(a.value)||a.invalid),negative=finite(b.remaining)&&b.remaining<-.005,over=b.items.reduce((v,a)=>v+(finite(a.value)?a.value:0),0)>b.land+.005;
 const pieces=b.items.filter(a=>finite(a.value)&&a.value>0).map(a=>'<span style="--h76color:'+a.color+';--h76width:'+Math.min(100,a.value/b.land*100)+'%" title="'+H(a.label+' · '+unit(a.value,'м²'))+'"></span>').join('');
 return '<div class="h76balance-summary"><span><small>Площадь расчётного контура</small><strong>'+H(unit(b.land,'м²'))+'</strong></span><span class="'+(negative?'h76alert':'')+'"><small>'+(negative?'Дефицит известных площадей':'Остаток известных площадей')+'</small><strong>'+H(unit(negative?-b.remaining:b.remaining,'м²'))+'</strong></span></div>'+
 (conflicts.length?'<p class="h76alert">Конфликт ТЭП и ручного баланса: '+H(conflicts.map(x=>x.label+' — '+x.source).join('; '))+(b.status==='fail'?' Даже нижняя граница суммы непересекающихся зон превышает контур.':'')+'. Пропорциональная схема не строится.</p>':(negative||over)?'<p class="h76alert">Сумма известных площадей превышает контур. Пропорциональная схема не строится.</p>':'<div class="h76stack" role="img" aria-label="Доли известных площадей в площади контура. Остаток не означает свободную площадь.">'+pieces+'</div>')+
 '<details class="h76legend"><summary>Статьи баланса'+(unknown?' · есть неизвестные':'')+'</summary><ul>'+b.items.map(a=>'<li><i style="--h76color:'+a.color+'"></i><span>'+H(a.label)+(a.source?' <small>'+H(a.source)+'</small>':'')+'</span><b>'+H(unit(a.value,'м²'))+(a.invalid?' · ошибка ввода':'')+'</b></li>').join('')+'</ul></details><p class="h76balance-note">'+H(b.note)+'</p>';
}
function inputValues(q){
 const vals={green:q.site?.green??15,dooRate55:q.site?.dooRate55??'',schoolRate55:q.site?.schoolRate55??''};
 q.rows.forEach((r,i)=>{const a=r.assumptions||{};Object.assign(vals,{['floor'+i]:a.floors,['kz'+i]:a.kz,['avg'+i]:a.avg,['people'+i]:a.people});});return vals;
}
function preview(s,overrides={},d=deps()){
 const old=clone(s),q=d.Q.assess(old);
 if(!q.eligible||q.error||!q.balanced||!q.selected||!q.rows?.length)throw Error('Для быстрой оценки нужен рассчитанный полный сценарный баланс участка без введённых ТЭП.');
 const i=Number(overrides.index??q.index);
 if(!Number.isInteger(i)||i<0||i>=q.rows.length)throw Error('Сценарий не выбран.');
 if(q.rows[i].error)throw Error(q.rows[i].error);
 const vals=inputValues(q);
 for(const [k,v] of Object.entries(overrides)){if(k==='index')continue;if(!['floors','kz','avg','people','green'].includes(k))throw Error('Неизвестный параметр сценария.');vals[k==='green'?'green':(k==='floors'?'floor':k)+i]=v;}
 // Quick55 applies the original validated form semantics, including registered
 // limits and locks. Only this local copy is recomputed; nothing is persisted.
 const next=d.Q.apply(old,vals);next.gip??={};next.gip.normative??={};next.gip.normative.quick??={};next.gip.normative.quick.passportCase=String(i);
 const result=d.Q.assess(next);
 if(!result.selected||result.error||result.rows?.[i]?.error)throw Error(result.error||result.rows?.[i]?.error||'Нет допустимого результата.');
 return {baseline:q.rows[i],result:result.selected,assessment:result};
}
function previewRows(result,base){
 return [['Квартиры','q','шт.'],['Продаваемая площадь','area','м²'],['Кз','kz','%'],['КПЗ','kpd','м²/м²'],['Места (известные группы)','parking','м/м'],['Озеленение','greenArea','м²'],['Детский сад','doo','мест'],['Школа','school','мест'],['Остаток известных площадей','remaining','м²'],['ЭОМ · квартирный ориентир','loadPower','кВт'],['Вода · жильё','loadWater','м³/сут']].map(([l,k,u])=>[l,unit(base?.[k],u),unit(result?.[k],u)]);
}
function tutorialExample(area,index,d=deps()){
 if(![12000,18000].includes(area)||![0,1,2].includes(index))throw Error('Укажите учебный участок и вариант.');
 const s={opt:{name:'Учебный пример · не проект',region:'tver',stage:'pd',scope:'shared',contour:'lot',popMode:'project'},shared:{land:area},houses:[{name:'Учебный дом'}]};
 const a=d.Q.assess(s);
 if(a.error)throw Error(a.error);return {land:area,row:a.rows[index],doc:a.doc};
}
const labels={
 land:/^площадь (?:для расч[её]та|зу|участка)/i,kz:/^(?:кз(?=[\s,.·%/]|$)|коэффициент застройки|застройка[ ,·%])/i,kpd:/^(?:кпз(?=[\s,.·%/]|$)|коэффициент плотности|плотность застройки)/i,floors:/^этажность/i,sales:/^(?:продаваемая площадь|продажи жилья|площадь продажи)/i,apartments:/^(?:квартиры(?:\s|$|,)|число квартир)/i,people:/^(?:жители|население)/i,parking:/^(?:парковки|машино-места|машиноместа)/i,green:/^(?:озеленение|детские площадки|спортивные площадки)/i,social:/^(?:детские сады|детский сад|школы|школа|доо|доу)/i,zones:/^(?:зоуит|ограничения участка)/i,power:/^электроснабжение/i,water:/^водоснабжение/i,sewer:/^(?:бытовые стоки|водоотведение)/i,heat:/^теплоснабжение/i,rain:/^ливнев/i,fire:/^пожарн/i,gas:/^газоснабжение/i,comms:/^связь(?:\s|$)/i
};
function labelId(text){return Object.entries(labels).find(([,re])=>re.test(String(text).trim()))?.[0]||null;}
const byId=id=>terms.find(t=>t.id===id);
let dialog=null,context=null,lastFocus=null,tourStep=0,tourArea=12000,tourIndex=1;
function ensureDialog(){
 if(dialog)return;
 dialog=document.createElement('dialog');dialog.id='help76Dialog';dialog.className='h76dialog';dialog.setAttribute('aria-labelledby','help76Title');
 dialog.innerHTML='<header class="h76dialog-head"><div><small>НОВЫЙ ГОРОД · СПРАВКА</small><h2 id="help76Title">Показатели и расчётные основания</h2></div><button type="button" class="h76close" aria-label="Закрыть справку">Закрыть</button></header><nav class="h76tabs" aria-label="Режим справки"><button type="button" data-h76tab="help" aria-pressed="true">Справочник</button><button type="button" data-h76tab="tour" aria-pressed="false">Учебный тур</button></nav><section id="help76Body" class="h76body"></section>';
 document.body.append(dialog);
 dialog.querySelector('.h76close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dialog.close();}},true);
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(dialog.open)dialog.close();});
 dialog.querySelector('[data-h76tab=help]').addEventListener('click',()=>showSearch(''));
 dialog.querySelector('[data-h76tab=tour]').addEventListener('click',()=>showTour());
 dialog.addEventListener('close',()=>{if(lastFocus?.isConnected)lastFocus.focus();});
}
function tab(key){dialog.querySelectorAll('[data-h76tab]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.h76tab===key)));}
const body=()=>dialog.querySelector('#help76Body');
function jumpButton(t){const b=document.createElement('button');b.type='button';b.textContent=!context.mode&&!['home','plot','eng','reports'].includes(t.page)?'Открыть подробный раздел · ГИП':'Открыть раздел';b.className='h76jump';b.onclick=()=>{dialog.close();context.go(t.page)};return b;}
function termCard(t){
 const article=document.createElement('article');article.className='h76term';
 let e={rows:[],source:'Источник уточнить по документам',tag:'Предварительно'};
 try{e=explanation(context.read(),t.id)}catch(err){e.source='Текущая расчётная база недоступна для пояснения. Откройте расчётный раздел.';}
 article.innerHTML='<h3>'+H(t.title)+'</h3><p>'+H(t.text)+'</p><div class="h76formula"><b>Как читать расчёт</b><p>'+H(t.formula)+'</p></div>'+
 (e.rows.length?'<p class="h76tag">'+H(e.tag)+'</p><dl>'+e.rows.map(([l,v])=>'<div><dt>'+H(l)+'</dt><dd>'+H(v)+'</dd></div>').join('')+'</dl>':'')+
 '<p class="h76source"><b>Основание:</b> '+H(e.source)+'</p>';
 article.append(jumpButton(t));return article;
}
function showSearch(query='',active){
 tab('help');body().innerHTML='<label class="h76search">Найти показатель, термин или документ<input type="search" id="help76Search" placeholder="Например, Кз, парковки, ЗОУИТ, ТУ" autocomplete="off"></label><p class="h76hint" id="help76Count" role="status"></p><div id="help76Results"></div>';
 const field=body().querySelector('#help76Search'),out=body().querySelector('#help76Results'),count=body().querySelector('#help76Count');
 field.value=query;
 function list(id){
  out.replaceChildren();
  const found=id?[byId(id)].filter(Boolean):search(field.value);
  count.textContent='Найдено: '+found.length;
  if(!found.length){out.textContent='Не найдено. Попробуйте другое слово.';return;}
  if(found.length===1){out.append(termCard(found[0]));return;}
  const grid=document.createElement('div');grid.className='h76topics';
  for(const t of found){const b=document.createElement('button');b.type='button';b.textContent=t.title;b.onclick=()=>{out.replaceChildren(termCard(t));count.textContent='Пояснение · '+t.title;};grid.append(b);}
  out.append(grid);
 }
 field.addEventListener('input',()=>list());list(active);
}
function showTour(){
 tab('tour');const arr=['1. Введите участок','2. Выберите вариант','3. Проверьте нормы','4. Проверьте сети','5. Подготовьте отчёт'];
 let html='<div class="h76tour-head"><h3>'+arr[tourStep]+'</h3><span>'+String(tourStep+1)+' / 5</span></div><p class="h76tag">Учебная зона · текущий проект не изменяется</p>';
 let done=true;
 if(tourStep===0)html+='<p>Выберите пробный размер участка. Кадастровый номер и сведения о реальном проекте не нужны.</p><fieldset><legend>Площадь условного участка</legend><label><input type="radio" name="h76area" value="12000" '+(tourArea===12000?'checked':'')+'> 12 000 м²</label><label><input type="radio" name="h76area" value="18000" '+(tourArea===18000?'checked':'')+'> 18 000 м²</label></fieldset>';
 let sample;try{sample=tutorialExample(tourArea,tourIndex)}catch(err){html+='<p class="h76alert">'+H(err.message)+'</p>';done=false;}
 if(tourStep===1)html+='<p>Выберите один из трёх сценариев: программа пересчитывает учебный пример через то же ядро, что и рабочий проект.</p><fieldset><legend>Сценарий</legend>'+['Консервативный','Базовый','Интенсивный'].map((l,i)=>'<label><input type="radio" name="h76sample" value="'+i+'" '+(tourIndex===i?'checked':'')+'> '+l+'</label>').join('')+'</fieldset>';
 if(tourStep>=1&&sample?.row&&!sample.row.error){const r=sample.row;html+='<dl><div><dt>Квартиры · оценка</dt><dd>'+H(unit(r.q,'шт.'))+'</dd></div><div><dt>Продаваемая площадь · оценка</dt><dd>'+H(unit(r.area,'м²'))+'</dd></div><div><dt>Кз / КПЗ · расчётные</dt><dd>'+H(unit(r.kz,'%')+' / '+unit(r.kpd,'м²/м²'))+'</dd></div></dl>';}
 else if(sample?.row?.error){html+='<p class="h76alert">'+H(sample.row.error)+'</p>';done=false;}
 if(tourStep===2)html+='<p>Расчётные Кз и КПЗ не подтверждают предельные значения. Откройте ГПЗУ, ПЗЗ и проверьте таблицу этажности, ВРИ, ЗОУИТ и карту. Неустановленный регламент не равен разрешению.</p><label><input type="checkbox" class="h76ack"> Понимаю, что условный результат нельзя считать нормативным заключением.</label>';
 if(tourStep===3)html+='<p>По учебному примеру показаны только ориентиры отдельных составляющих.</p><dl><div><dt>ЭОМ · квартирная составляющая</dt><dd>'+H(unit(sample?.row?.loadPower,'кВт'))+'</dd></div><div><dt>Вода · жильё</dt><dd>'+H(unit(sample?.row?.loadWater,'м³/сут'))+'</dd></div><div><dt>Подтверждённые ТУ</dt><dd>Нет данных</dd></div></dl><label><input type="checkbox" class="h76ack"> Понимаю различия расчёта, заявки и подтверждённого лимита ТУ.</label>';
 if(tourStep===4)html+='<p>В «Отчётах» можно сформировать паспорт учредителю и инженерные приложения. Перед работой сохраните проект и документы. Учебная зона не создавала и не сохраняла проект.</p>';
 html+='<div class="h76tour-actions"><button type="button" id="h76tourPrev" '+(!tourStep?'disabled':'')+'>Назад</button><button type="button" id="h76tourNext" '+(!done||[2,3].includes(tourStep)?'disabled':'')+'>'+(tourStep===4?'Завершить':'Дальше')+'</button><button type="button" id="h76tourReset">Начать снова</button></div>';
 body().innerHTML=html;const next=body().querySelector('#h76tourNext');
 body().querySelectorAll('[name=h76area]').forEach(x=>x.onchange=()=>{tourArea=+x.value;showTour();});
 body().querySelectorAll('[name=h76sample]').forEach(x=>x.onchange=()=>{tourIndex=+x.value;showTour();});
 const a=body().querySelector('.h76ack');if(a)a.onchange=()=>{next.disabled=!a.checked||!done};
 next.onclick=()=>{if(tourStep===4)return dialog.close();tourStep++;showTour();};
 body().querySelector('#h76tourPrev').onclick=()=>{tourStep=Math.max(0,tourStep-1);showTour();};
 body().querySelector('#h76tourReset').onclick=()=>{tourStep=0;tourArea=12000;tourIndex=1;showTour();};
}
function open(id){
 ensureDialog();lastFocus=document.activeElement;showSearch(id?byId(id)?.title||'':'',id);
 if(!dialog.open)dialog.showModal();
 if(!id)body().querySelector('#help76Search')?.focus();else dialog.querySelector('.h76close')?.focus();
}
function markLabels(host){
 const seen=new Set();
 const targets=host.querySelectorAll('.m61-kpis article>span,.v69fact>span,.stats27>div>span,table th[scope="row"],table tbody th:first-child');
 for(const el of targets){
  const own=Array.from(el.childNodes).filter(x=>x.nodeType===3).map(x=>x.textContent).join(' ').trim()||el.querySelector('span')?.textContent?.trim()||el.textContent.trim();
  const id=labelId(own);
  if(!id||seen.has(id)||el.querySelector('[data-h76help]')||!el.getClientRects().length)continue;
  seen.add(id);const b=document.createElement('button');b.type='button';b.className='h76context';b.textContent='?';b.setAttribute('aria-label','Пояснение: '+byId(id).title);b.title='Пояснить показатель';b.dataset.h76help=id;b.onclick=e=>{e.preventDefault();e.stopPropagation();open(id);};el.append(b);
 }
}
function attachPreview(panel,snapshot){
 const q=deps().Q.assess(snapshot);
 if(!q.eligible||q.error||!q.balanced||!q.selected)return;
 const detail=document.createElement('details');detail.className='h76preview';
 detail.innerHTML='<summary>Что если? · быстрый пересчёт без записи</summary><p>Меняйте допущения выбранного сценария. Это временная копия, вне проекта и отчётов. Для применения используйте настройку сценариев в режиме ГИПа.</p>'+
 '<form class="h76preview-form" id="help76PreviewForm"><label>Сценарий<select name="index">'+q.rows.map((r,i)=>'<option value="'+i+'" '+(i===q.index?'selected':'')+' '+(r.error?'disabled':'')+'>'+H(r.name)+'</option>').join('')+'</select></label>'+
 '<label>Этажность <span class="h76field" data-h76field="floors"></span></label><label>Пятно сценария, % <input name="kz" type="number" min="1" max="100" step="any" required></label><label>Средняя квартира, м² <input name="avg" type="number" min="1" max="500" step="any" required></label><label>Жителей на квартиру <input name="people" type="number" min=".1" max="10" step="any" required></label><label>Минимальное озеленение, % <input name="green" type="number" min=".1" max="100" step="any" required></label><button type="button" class="h76reset">Сбросить допущения</button></form><p id="help76PreviewStatus" role="status" class="h76hint"></p><div id="help76PreviewResults"></div>';
 const form=detail.querySelector('form'),status=detail.querySelector('#help76PreviewStatus'),out=detail.querySelector('#help76PreviewResults');
 let timer=0,baseStamp=JSON.stringify(snapshot);
 const reset=()=>{
  const i=Number(form.elements.index.value),r=q.rows[i],a=r?.assumptions;if(!a)return;
  form.querySelector('[data-h76field=floors]').innerHTML=q.table?.length?'<select name="floors">'+q.table.map(t=>'<option value="'+t.floor+'" '+(t.floor===Number(a.floors)?'selected':'')+'>'+H(t.floor+' эт.')+'</option>').join('')+'</select>':'<input name="floors" type="number" min="1" max="100" step="1" required value="'+H(a.floors)+'">';
  if(q.table?.length&&q.table.some(t=>t.floor===Number(a.floors)))form.elements.floors.value=String(a.floors);
  for(const k of ['kz','avg','people'])form.elements[k].value=a[k];
  form.elements.kz.disabled=q.lock71?.footprint!=null;
  form.elements.green.value=q.site?.green??15;
 };
 function calculate(){
  if(!detail.isConnected||!detail.open)return;
  if(baseStamp!==JSON.stringify(context.read())){out.replaceChildren();status.textContent='Проект изменился. Откройте раздел заново для новой оценки.';return;}
  if(!form.checkValidity()){out.replaceChildren();status.textContent='Проверьте значения полей.';return;}
  try{
   const i=Number(form.elements.index.value),r=preview(snapshot,{index:i,floors:form.elements.floors.value,kz:form.elements.kz.disabled?q.rows[i].assumptions.kz:form.elements.kz.value,avg:form.elements.avg.value,people:form.elements.people.value,green:form.elements.green.value});
   status.textContent='Временная оценка · сравнение с исходным вариантом. '+(r.result.limiting?'Ограничивает: '+r.result.limiting+'.':'');
   out.innerHTML='<div class="h76table-wrap"><table><thead><tr><th>Показатель</th><th>До</th><th>Что если</th></tr></thead><tbody>'+previewRows(r.result,r.baseline).map(row=>'<tr>'+row.map((v,i)=>i===0?'<th scope="row">'+H(v)+'</th>':'<td>'+H(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class="h76hint">Допущения изменены только в памяти. Сопоставимость ТУ, режимы ЗУ, фактическое размещение и дополнительные сети перепроверяются отдельно.</p>';
  }catch(err){out.replaceChildren();status.textContent=err.message;}
 }
 function queued(){clearTimeout(timer);timer=setTimeout(calculate,220);}
 form.addEventListener('submit',e=>{e.preventDefault();calculate()});
 form.addEventListener('change',e=>{if(e.target.name==='index')reset();queued();});
 form.addEventListener('input',e=>{if(e.target.name!=='index')queued();});
 detail.querySelector('.h76reset').onclick=()=>{reset();calculate();};
 detail.addEventListener('toggle',()=>{if(detail.open)calculate();else clearTimeout(timer)});
 reset();panel.append(detail);
}
function mount({nav,host,read,go,page,mode,content=true}={}){
 if(typeof document==='undefined'||typeof read!=='function'||typeof go!=='function')return;
 context={read,go,page,mode};
 const dest=nav?.querySelector('.nav61actions')||nav?.querySelector('.quick27 .export27');
 if(dest&&!dest.querySelector('#help76Open')){
  const b=document.createElement('button');b.type='button';b.id='help76Open';b.className='h76nav';b.textContent='Справка';b.setAttribute('aria-haspopup','dialog');b.onclick=()=>open();dest.append(b);
 }
 if(!content||!host)return;
 markLabels(host);
 if(!['home','plot'].includes(page)||host.querySelector('#help76Balance'))return;
 try{
  const s=read(),b=balanceModel(s);
  if(!finite(b.land)||!b.items?.length)return;
  const panel=document.createElement('section');panel.className='h76balance';panel.id='help76Balance';
  panel.innerHTML='<div class="h76balance-head"><h2>Баланс территории'+(b.concept?' · условный':' · по ТЭП')+'</h2><button class="h76context" type="button" data-h76help="balance" aria-label="Пояснение: баланс территории">?</button></div>'+renderBalance(b);
  const links=document.createElement('div');links.className='h76quickhelp';
  for(const [id,label] of [['kz','Кз'],['kpd','КПЗ']]){
   const b=document.createElement('button');b.type='button';b.dataset.h76help=id;b.className='h76nav';b.textContent=label+' · ?';b.setAttribute('aria-label','Пояснение: '+byId(id).title);links.append(b);
  }
  if(links.childElementCount)panel.querySelector('.h76balance-head').append(links);
  panel.querySelectorAll('[data-h76help]').forEach(b=>b.onclick=()=>open(b.dataset.h76help));
  if(page==='home')attachPreview(panel,clone(s));
  // The card belongs to the active view's column, not to an independently
  // sized sibling. On engineering pages keep the card outside nested
  // (potentially collapsed or narrower) details sections.
  const column=!mode&&page==='plot'?host.querySelector(':scope > .v69'):
   !mode&&page==='home'?host.querySelector(':scope > #d35.m61'):
   mode&&page==='plot'?host.querySelector(':scope > #review34'):null;
  const target=!mode&&page==='home'&&column?column.querySelector(':scope > .m61-scenarios'):null;
  if(target)target.after(panel);else (column||host).append(panel);
 }catch(err){/* Missing/blocked source is reported by the core; never break the main page. */}
}
return {terms,search,labelId,balanceModel,renderBalance,explanation,preview,inputValues,previewRows,tutorialExample,mount};
});
