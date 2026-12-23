(function(root){
'use strict';
const node=typeof module==='object',E=()=>node?require('./engineering-engine'):root.Engineering19;
const refs=Object.freeze({
 carrier:'Тепловой баланс потока Q = G·cp·ΔT (в согласованных единицах); график и свойства теплоносителя — по документам выбранного контура',
 air:'СП 60.13330.2020 (ред. 26.05.2026), прил. В, табл. В.1; п. 7.4.1 и прил. Г',
 heat:'СП 60.13330.2020, прил. А, А.3; используется Engineering19.thermalParts',
 housing:'СП 54.13330.2022 (ред. 27.12.2024), п. 7.4, табл. 7.1',
 tel:'СП 134.13330.2022, с Изм. № 1 (27.12.2024)',
 internet:'СП 134.13330.2022, пп. 8.2.3–8.2.4 (с Изм. № 1)',
 radio:'СП 134.13330.2022, пп. 5.4.2, 5.4.4–5.4.6 (с Изм. № 1)',
 emergency:'СП 134.13330.2022, пп. 5.2.1–5.2.3',
 room:'СП 134.13330.2022, пп. 8.3.1–8.3.9 (с Изм. № 1)'
});
const links=Object.freeze({
 ventilation:'https://meganorm.ru/mega_doc/norm_update_01082026/metodika/0/sp_60_13330_2020_svod_pravil_otoplenie_ventilyatsiya_i.html',
 housing:'https://meganorm.ru/mega_doc/norm_update_29032025/nomenklatura/0/sp_54_13330_2022_svod_pravil_zdaniya_zhilye_mnogokvartirnye.html',
 telecom:'https://rags.ru/documents/prod/osnovnye-polozheniya/0/sp_19259.html',
 telecomRegistry:'https://protect.gost.ru/sp/details/b8acbe38-84cc-4813-8b47-5807ef276d6c',
 telecomChange:'https://base.garant.ru/411480665/'
});
const n=v=>{if(typeof v==='number')return Number.isFinite(v)&&Math.abs(v)<=Number.MAX_SAFE_INTEGER?v:null;if(typeof v!=='string')return null;const t=v.trim().replace(',','.').replace('−','-');if(!/^-?\d+(?:\.\d+)?$/.test(t))return null;const a=Number(t);return Number.isFinite(a)&&Math.abs(a)<=Number.MAX_SAFE_INTEGER?a:null;};
const known=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=Number.MAX_SAFE_INTEGER,pos=v=>{const a=n(v);return a>0?a:null},nn=v=>{const a=n(v);return known(a)?a:null},ii=v=>{const a=nn(v);return Number.isSafeInteger(a)?a:null};
const text=v=>typeof v==='string'?v.trim():'',real=v=>!!text(v)&&!/^(?:[-–—?.\s]+|нет(?: данных)?|неизвестно|не установлено|не задано|не подтверждено|н[./-]?д\.?|n\/a)$/i.test(text(v));
const blank=v=>v==null||typeof v==='string'&&!v.trim();
const fallback=(v,alt,parser)=>blank(v)?parser(alt):parser(v);
const show=v=>v==null?'—':Number.isFinite(v)?Number(v.toPrecision(10)).toString().replace('.',','):String(v);
const row=(label,unit,value,formula,ref,kind='Предварительная отдельная оценка')=>({label,unit,value:known(value)?value:null,formula,ref,kind});
const signedrow=(label,unit,value,formula,ref)=>({label,unit,value:Number.isFinite(value)?value:null,formula,ref,kind:'Исходные данные'});
const fieldSets={
 carrier:[
 ['heatCarrierSource60','Источник тепловой мощности Q'],['heatCarrierQ60','Отдельная подтверждённая мощность, кВт'],['heatCarrierQRef60','Источник отдельно введенной мощности / состав нагрузки'],['heatCarrierSupply60','Температура подачи, °C'],['heatCarrierReturn60','Температура обратной воды, °C'],['heatCarrierCp60','Средняя теплоёмкость cp, кДж/(кг·°C)'],['heatCarrierDensity60','Плотность ρ, кг/м³ для выбранной линии'],['heatCarrierRef60','Документ графика, режим, теплоноситель и его свойства'],['heatCarrierOk60','График и Q относятся к одному контуру и режиму']
 ],
 air:[
 ['ventHousing60','Группа жилья — способ определения наружного воздуха'],['ventWholeHousing60','Это всё жильё расчётного контура (можно использовать ТЭП)'],['ventPeople60','Жители данной однородной группы, чел.'],['ventFlatArea60','Общая площадь квартир данной группы, м²'],['ventLivingArea60','Жилая площадь комнат группы, м²'],['ventVolume60','Общий объём квартир группы, м³'],
 ['ventOffice60','Кабинеты / офисы (постоянное пребывание более 2 ч)'],['ventOfficePeople60','Люди в офисах, чел.'],
 ['ventKitchenE60','Кухни с электроплитой, шт.'],['ventKitchenG60','Кухни с газовой плитой (не кухни-столовые), шт.'],['ventBath60','Ванные, душевые, совмещённые санузлы МКД, шт.'],['ventWc60','Отдельные уборные, туалеты, постирочные МКД, шт.'],
 ['ventOtherType60','Профиль другого помещения (по вводимому основанию)'],['ventOtherDir60','Направление другого потока'],['ventOtherQty60','Количество базы (чел., м², м³ или шт.)'],['ventOtherRate60','Удельный расход по основанию'],['ventOtherRef60','Норма, пункт и назначение другого помещения'],
 ['ventRef60','Источник состава помещений, однородности и границ групп'],['ventConfirmed60','Ввод подтверждён для данных помещений'],
 ['ventDesignFlow60','Согласованный расход наружного воздуха системы, м³/ч'],['ventDensity60','Плотность наружного воздуха для теплового расчёта, кг/м³'],['ventInside60','Температура нагрева воздуха, °C'],['ventOutside60','Наружная температура холодного периода, °C'],['ventClimateRef60','Источник температур и плотности'],['ventDesignRef60','Подтверждённый воздушный баланс, режим и состав'],['ventNoRecovery60','Расход на нагрев без утилизации тепла']
 ],
 tel:[
 ['telMkd60','Состав сетей относится к жилому МКД'],['telApt60','Количество квартир (пусто — использовать ТЭП контура)'],['telVideo60','Точки видеонаблюдения (уникальные), шт.'],['telMeter60','Точки учета ресурсов (уникальные), шт.'],['telOther60','Прочие точки обмена данными, шт.'],['telCompositionRef60','Источник состава и границ абонентов'],['telComposeOk60','Нет пересечения перечисленных групп точек данных'],
 ['telBuildings60','Число одинаковых зданий в данном расчёте'],['telFloors60','Число учитываемых этажей на одно здание'],['telFloorsRef60','Поэтажный состав и основание (включая специальные этажи)'],['telEmergency60','Условие экстренной связи'],['telEmergencyRef60','Источник решения по экстренной связи / электропитанию'],
 ['telRooms60','Число одинаковых технологических помещений связи'],['telCabinets60','Число шкафов на одно помещение'],['telRoomRef60','Основание количества и одинакового наполнения помещений'],
 ['telSpaceOk60','Проверен состав помещений по проектному заданию']
 ]
};
const fields=Object.freeze({heat:[...fieldSets.carrier,...fieldSets.air],tel:fieldSets.tel});
const touched=(c,section)=>fieldSets[section].some(([k])=>c[k]!=null&&String(c[k]).trim()!=='');
function carrier(c={},context={}){
 const rows=[],issues=[];if(!touched(c,'carrier'))return {rows,issues,flowT:null,flowM3:null};
 const source=c.heatCarrierSource60,qRef=text(c.heatCarrierQRef60),graphRef=text(c.heatCarrierRef60),compat=c.heatCarrierOk60==='yes';
 const t1=n(c.heatCarrierSupply60),t2=n(c.heatCarrierReturn60),cp=pos(c.heatCarrierCp60),rho=pos(c.heatCarrierDensity60);
 const dt=t1!==null&&t2!==null&&t1>t2?t1-t2:null;
 let Q=null,origin='',kind='Предварительная оценка по температурному графику';
 if(source==='manual'){
  Q=real(qRef)?nn(c.heatCarrierQ60):null;origin=qRef;
 }else if(source==='main'){
  const r=context.main;Q=r&&r.unit==='кВт'&&known(r.value)&&real(c.basis)?r.value:null;
  origin='Основная тепловая нагрузка данного листа — '+(text(r?.kind)||'не определена')+'; '+text(c.basis);
 }else if(source==='estimate'){
  const r=(context.rows||[]).find(x=>x.label==='Совместный ориентир ОВ + ГВС + потери ГВС');
  Q=known(r?.value)?r.value:null;origin='Совместная оценка Heat56 данного контура; не заявочная мощность.';
 }
 if(Q===null)issues.push('Теплоноситель: нужна полная мощность выбранного контура, не отдельная часть ОВ или ГВС; для ручного Q нужен источник.');
 if(dt===null)issues.push('Теплоноситель: введите подающую и обратную температуры одного режима; перепад должен быть положительным.');
 if(cp===null||rho===null)issues.push('Теплоноситель: введите теплоёмкость и плотность для принятого теплоносителя. Ноль не является свойством.');
 if(!real(graphRef)||!compat)issues.push('Теплоноситель: подтвердите документированный график, свойства, соответствие нагрузки границе и режиму.');
 const eligible=Q!==null&&dt!==null&&cp!==null&&real(graphRef)&&compat;
 const G=eligible?3.6*Q/(cp*dt):null,V=known(G)&&rho!==null?1000*G/rho:null;
 rows.push(row('Теплоноситель · принятая Q','кВт',Q,'Источник мощности: '+(origin||'не выбран'),origin||refs.carrier,'Исходные данные'),
 signedrow('Теплоноситель · температура подачи','°C',t1,'По графику',graphRef||refs.carrier),
 signedrow('Теплоноситель · температура обратной линии','°C',t2,'По графику',graphRef||refs.carrier),
 row('Теплоноситель · ΔT','°C',dt,'t1 − t2 = '+show(t1)+' − '+show(t2),graphRef||refs.carrier),
 row('Теплоноситель · средняя теплоёмкость','кДж/(кг·°C)',cp,'Из свойств теплоносителя на принятом режиме',graphRef||refs.carrier),
 row('Теплоноситель · плотность','кг/м³',rho,'Для указанной линии / температуры',graphRef||refs.carrier),
 row('Теплоноситель · массовый расход','т/ч',G,'3,6 × Q / (cp × ΔT) = 3,6 × '+show(Q)+' / ('+show(cp)+' × '+show(dt)+')',refs.carrier+'; '+graphRef,kind),
 row('Теплоноситель · объёмный расход','м³/ч',V,'1000 × G / ρ = 1000 × '+show(G)+' / '+show(rho),refs.carrier+'; '+graphRef,kind));
 issues.push('Расход относится к выбранному температурному графику одной точки. Не расчёт циркуляции ГВС, не выбор насоса или диаметра. Допустимость расхода и режимы графика согласовать отдельно.');
 return {rows,issues,flowT:known(G)?G:null,flowM3:known(V)?V:null};
}
function air(c={},a={}){
 const rows=[],issues=[];if(!touched(c,'air'))return {rows,issues,supply:null,exhaust:null,ventKW:null};
 const layoutOk=c.ventConfirmed60==='yes'&&real(c.ventRef60);
 const mode=c.ventHousing60,whole=c.ventWholeHousing60==='yes',people=fallback(c.ventPeople60,whole?a.people:null,ii),area=fallback(c.ventFlatArea60,whole?a.area:null,pos),living=pos(c.ventLivingArea60),vol=pos(c.ventVolume60);
 let hs=null,hFormula='Выберите применимый тип и подтверждённый состав жилья';
 const ratio=area!==null&&people>0?area/people:null;
 const noneConflict=whole&&mode==='none'&&(ii(a.people)>0||pos(a.area)>0||ii(a.apartments)>0);
 if(noneConflict)issues.push('Всё жильё контура и отсутствие жилья конфликтуют. Уточните границу вентиляции.');
 const same=!noneConflict&&(!whole || ((ii(a.people)==null||people===ii(a.people))&&(pos(a.area)==null||area===pos(a.area))));
 if(whole&&!same)issues.push('Жилая группа отмечена как весь контур, но исходные жильцы или площадь расходятся с ТЭП. Снимите отметку для части контура либо сверяйте ТЭП.');
 if(layoutOk&&same){
  if(mode==='none'){hs=0;hFormula='В рассматриваемой системе жилых помещений нет (явно указано).'}
  else if(mode==='natural-high'&&ratio>20&&vol!==null){hs=Math.max(30*people,.35*vol);hFormula='max(30 × U; 0,35 × V) = max(30 × '+people+'; 0,35 × '+show(vol)+')';}
  else if(mode==='forced-high'&&ratio>20){hs=45*people;hFormula='45 × U = 45 × '+people;}
  else if(mode==='natural-low'&&ratio!==null&&ratio<20&&living!==null&&living<=area){hs=3*living;hFormula='3 × Sжил = 3 × '+show(living);}
 }
 if(!layoutOk||hs===null)issues.push('Вентиляция жилья: подтвердите однородность группы, её площадь и численность, а также нормативный способ проветривания; для >20 м²/чел. с естественным проветриванием нужен общий объём, для <20 м²/чел. — жилая площадь. Ровно 20 м²/чел. и <20 без естественного проветривания — отдельное обоснование.');
 rows.push(row('Воздухообмен · жильё, минимум наружного воздуха','м³/ч',hs,hFormula,refs.air));
 const office=c.ventOffice60,op=ii(c.ventOfficePeople60),os=layoutOk?(office==='none'?0:office==='natural'&&op!==null?40*op:office==='forced'&&op!==null?60*op:null):null;
 if(os===null)issues.push('Вентиляция кабинетов/офисов: задайте фактическую численность и способ проветривания или явно укажите отсутствие. Для магазинов, ДОУ, школ и иных назначений нужен свой норматив.');
 rows.push(row('Воздухообмен · кабинеты/офисы, минимум наружного воздуха','м³/ч',os,office==='none'?'Отсутствуют по вводу':(office==='natural'?'40':'60')+' × U = '+(office==='natural'?'40':'60')+' × '+show(op),refs.air));

 const counts=[['ventKitchenE60','Кухни с электроплитой',60],['ventKitchenG60','Кухни с газовой плитой (не кухни-столовые)',100],['ventBath60','Ванные, душевые и совмещённые санузлы',50],['ventWc60','Отдельные уборные, туалеты и постирочные',25]];
 const ex=counts.map(([k,label,rate])=>{const N=ii(c[k]),v=layoutOk&&N!==null?N*rate:null;rows.push(row('Воздухообмен · '+label,'м³/ч',v,'N × '+rate+' = '+show(N)+' × '+rate,refs.housing));return v;});
 if(ex.some(v=>v===null))issues.push('Вытяжка жилья: количество каждой группы должно быть известно; отсутствие типа помещений укажите явным нулём. Не включайте совмещённые санузлы также в отдельные туалеты.');

 const otherType=c.ventOtherType60,dir=c.ventOtherDir60,oq=nn(c.ventOtherQty60),orr=nn(c.ventOtherRate60),hasOther=otherType&&otherType!=='none';
 let other=layoutOk&&otherType==='none'?0:null;
 if(layoutOk&&['person','area','volume','unit'].includes(otherType)&&['in','out'].includes(dir)&&oq!==null&&orr!==null&&real(c.ventOtherRef60))other=oq*orr;
 if(other===null)issues.push('Другие помещения: задайте применимый удельный норматив, единицу базы, направление и источник или отметьте отсутствие.');
 rows.push(row('Воздухообмен · другие помещения','м³/ч',other,otherType==='none'?'Отсутствуют по вводу':'Количество базы × удельный расход = '+show(oq)+' × '+show(orr)+'; '+(dir==='in'?'приток':dir==='out'?'вытяжка':'направление не указано'),text(c.ventOtherRef60)||refs.air));
 let supply=hs!==null&&os!==null&&other!==null?hs+os+(dir==='in'&&hasOther?other:0):null;
 let exhaust=ex.every(known)&&other!==null?ex.reduce((v,r)=>v+r,0)+(dir==='out'&&hasOther?other:0):null;
 if(!known(supply))supply=null;if(!known(exhaust))exhaust=null;
 rows.push(row('Воздухообмен · минимум наружного воздуха по группам','м³/ч',supply,'Σ отдельных приточных групп, без вытяжных потоков',refs.air),
 row('Воздухообмен · учтённые вытяжные расходы','м³/ч',exhaust,'Σ отдельных вытяжных помещений; не баланс всей системы',refs.housing+'; '+refs.air));
 const flow=nn(c.ventDesignFlow60),density=pos(c.ventDensity60),ti=n(c.ventInside60),te=n(c.ventOutside60);
 const balanceReady=layoutOk&&supply!==null&&exhaust!==null&&flow!==null&&flow>=Math.max(supply,exhaust)&&real(c.ventDesignRef60)&&real(c.ventClimateRef60)&&density!==null&&ti!==null&&te!==null&&ti>=te&&ti>=0&&ti<=80&&te>=-80&&te<=20&&c.ventNoRecovery60==='yes';
 const kw=balanceReady?E().thermalParts({climateMode:'manual',climateRef:c.ventClimateRef60,tOutside:te,tInside:ti,ventMode:'auto',thermalOk:'yes',airFlow:flow,airDensity:density},'').vent:null;
 rows.push(row('Воздухообмен · согласованный наружный расход','м³/ч',balanceReady?flow:null,'Отдельное подтверждение воздушного баланса, не сумма притока и вытяжки',text(c.ventDesignRef60)||refs.air),
 row('Воздухообмен · нагрев наружного воздуха без рекуперации','кВт',kw,'Engineering19.thermalParts: 0,28 × L × ρ × (tв − tн) / 1000 при совпадающем расчётном режиме',refs.heat+'; '+text(c.ventClimateRef60)));
 if(!balanceReady)issues.push('Для нагрева воздуха нужен проверенный воздушный баланс и расход наружного воздуха не ниже рассчитанных минимумов, единые зимние температуры, плотность и подтверждение отсутствия утилизации тепла. Удельные расходы не подменяют проектный баланс.');
 issues.push('Потоки притока и вытяжки не складываются. Для иных назначений, иных режимов, местных отсосов, вредностей, влаги, ассимиляции и противодымной вентиляции — отдельный профильный расчёт. Эта тепловая строка не прибавляется автоматически к Q ОВ: qVΔT СП 50 уже включает вентиляцию.');
 return {rows,issues,supply,exhaust,ventKW:known(kw)?kw:null};
}
function telecom(c={},a={}){
 const rows=[],issues=[];if(!touched(c,'tel'))return {rows,issues,internet:null,radio:null,floorAlert:null,emergency:null,roomArea:null};
 const mkd=c.telMkd60==='yes'&&real(c.telCompositionRef60),apt=fallback(c.telApt60,a.apartments,ii),aptValid=mkd&&apt>0&&(ii(a.apartments)==null||apt===ii(a.apartments));
 const internet=aptValid?apt:null,radio=aptValid?apt:null;
 rows.push(row('СС · минимальные абонентские точки СПД квартир','шт.',internet,'1 × Nкв = 1 × '+show(apt),refs.internet),
 row('СС · минимальные квартирные оконечные устройства ПВ / оповещения','шт.',radio,'1 × Nкв = 1 × '+show(apt),refs.radio));
 if(!aptValid)issues.push('СС: подтвердите назначение МКД, состав квартир и реквизиты. Если введено число, отличное от известного ТЭП, выделите отдельный расчётный контур; неопределённое или противоречивое количество не применяется.');
 const counts=[ii(c.telVideo60),ii(c.telMeter60),ii(c.telOther60)];
 const composition=internet!==null&&counts.every(known)&&c.telComposeOk60==='yes'?internet+counts[0]+counts[1]+counts[2]:null;
 rows.push(row('СС · точки обмена данными: квартиры + видео + учёт + прочие','шт.',composition,'Σ непересекающихся групп = '+show(internet)+' + '+counts.map(show).join(' + '),refs.internet));
 if(composition===null)issues.push('СС: дополнительно учтите видеонаблюдение, учёт и прочих абонентов. Отсутствие — явный ноль; требуется подтверждение, что точки не продублированы.');
 const N=ii(c.telBuildings60),F=ii(c.telFloors60),layout=mkd&&N>0&&F>0&&real(c.telFloorsRef60),total=layout?N*F:null;
 rows.push(row('СС · минимум этажных громкоговорителей / средств оповещения','шт.',total,'Не менее одного на этаж: Nзданий × Nэтажей = '+show(N)+' × '+show(F),refs.radio),
 row('СС · места для размещения линий и средств связи по этажам','уровни',total,'Поэтажная обеспеченность (не количество шкафов и не кабельных вводов)',refs.tel+'; п. 8.3.1'));
 let emergency=null;
 if(layout&&real(c.telEmergencyRef60)&&c.telEmergency60==='required')emergency=N*Math.ceil(F/6);
 else if(mkd&&real(c.telEmergencyRef60)&&c.telEmergency60==='existing')emergency=0;
 rows.push(row('СС · дополнительные аппараты экстренного вызова по п. 5.2.3','шт.',emergency,c.telEmergency60==='existing'?'Система предусмотрена и условия п. 5.2.3 не вызывают дополнительных аппаратов (по документу пользователя)':'Nзданий × ceil(Nэтажей / 6) = '+show(N)+' × ceil('+show(F)+' / 6)',refs.emergency+'; '+text(c.telEmergencyRef60)));
 if(!layout)issues.push('СС: поэтажные показатели требуют одинакового состава зданий; для разных корпусов считайте отдельными строками/контурами. Не угадывайте число технических/подземных этажей.');
 if(emergency===null)issues.push('СС: проверьте условия п. 5.2.3; подсчёт дополнительных аппаратов применим при отсутствии традиционной телефонии и дистанционного питания абонентского оборудования.');
 const R=ii(c.telRooms60),C=ii(c.telCabinets60),roomOk=mkd&&R>0&&C>0&&real(c.telRoomRef60)&&c.telSpaceOk60==='yes',one=roomOk?Math.max(7*C,15):null,all=roomOk?R*one:null;
 rows.push(row('СС · минимальная площадь одного технологического помещения','м²',one,'max(7 × Nшкафов; 15) = max(7 × '+show(C)+'; 15)',refs.room),
 row('СС · предварительная площадь всех одинаковых помещений','м²',all,'Nпомещений × Sмин = '+show(R)+' × '+show(one),refs.room));
 if(!roomOk)issues.push('СС: число и размещение помещений зависят от трасс и решений здания; нельзя считать кабинет связи на каждый подъезд без основания. Для различного числа шкафов задайте отдельные контуры/группы.');
 issues.push('Задание АР: помещение связи, доступ 24/7, высота в чистоте от 2,5 м, доступ спереди и сзади шкафа. КР: проверить нагрузки от оборудования (п. 8.3.9: рекомендованные 4,8 кПа и 8,8 кН). ЭОМ: питание, щит с учётом, заземление. ОВ: климат, отдельная вентиляция и теплоизбытки; по паспортам оборудования. Технически обоснованные отклонения проверяются отдельно.');
 issues.push('Дополнительно проверьте ТВ/радиовещание, телефонию, АСУД, СКУД, домофон, охрану и экстренную связь (СП 134, разд. 4–5); состав и архитектура по ТЗ. Показатели не равны заявленным точкам оператора, не прибавляются к волокнам или ТУ; не подбирают шкафы и оборудование.');
 return {rows,issues,internet,radio,floorAlert:known(total)?total:null,emergency:known(emergency)?emergency:null,roomArea:known(all)?all:null};
}
function assess(key,s,p,c,context={}){
 if(!c||c.mode==='na'||!['heat','tel'].includes(key))return {rows:[],issues:[]};
 if(key==='tel')return telecom(c,context.a||{});
 const q=carrier(c,context),v=air(c,context.a||{});return {rows:[...q.rows,...v.rows],issues:[...q.issues,...v.issues],carrier:q,air:v}
}
const opts=Object.freeze({
 heatCarrierSource60:[['','Не выбран'],['main','Основная тепловая нагрузка листа'],['estimate','Совместный предварительный ориентир Heat56'],['manual','Отдельный документированный расчёт']],
 heatCarrierOk60:[['','Не подтверждено'],['yes','Да, один режим и граница']],
 ventHousing60:[['','Не выбран'],['none','Жильё отсутствует в системе'],['natural-high','>20 м²/чел., естественное проветривание'],['forced-high','>20 м²/чел., без естественного проветривания'],['natural-low','<20 м²/чел., естественное проветривание']],
 ventWholeHousing60:[['','Нет / часть контура'],['yes','Да — всё однородное жильё этого контура']],
 ventOffice60:[['','Не выбрано'],['none','Кабинеты / офисы отсутствуют'],['natural','С естественным проветриванием'],['forced','Без естественного проветривания']],
 ventOtherType60:[['','Не выбран'],['none','Других помещений нет'],['person','На человека'],['area','На м²'],['volume','Кратность по м³'],['unit','На помещение / единицу']],
 ventOtherDir60:[['','Не выбрано'],['in','Приток наружного воздуха'],['out','Вытяжка']],
 ventConfirmed60:[['','Не подтверждено'],['yes','Да, групповая база сверена специалистом']],
 ventNoRecovery60:[['','Отдельно не подтверждено'],['yes','Да — без рекуперации, отдельная нагрузка']],
 telMkd60:[['','Не подтверждено'],['yes','МКД — состав сверяется по ТЗ']],
 telComposeOk60:[['','Не подтверждено'],['yes','Подтверждены отдельные группы']],
 telEmergency60:[['','Не установлено'],['required','Применим п. 5.2.3: нет традиционной телефонии и дистанционного питания'],['existing','Подтверждено, что дополнительные аппараты по п. 5.2.3 не требуются']],
 telSpaceOk60:[['','Не подтверждено'],['yes','Подтверждено по архитектуре/ТЗ']]
});
function details(c,section,title,note,field){
 const render=entries=>'<div class="form2">'+entries.map(([k,l])=>field(c,k,l,'system',!opts[k]&&!k.includes('Ref60'),opts[k]||null)).join('')+'</div>';
 const groups=section==='air'?
 [['1. Жилые и офисные помещения',fieldSets.air.slice(0,8)],['2. Вытяжка жилья и другие помещения',fieldSets.air.slice(8,17)],['3. Сверка групп и нагрев наружного воздуха',fieldSets.air.slice(17)]]:
 section==='tel'?
 [['1. Квартиры, дополнительные абоненты и оповещение',fieldSets.tel.slice(0,7)],['2. Поэтажный состав и экстренная связь',fieldSets.tel.slice(7,12)],['3. Технологические помещения',fieldSets.tel.slice(12)]]:null;
 const body=groups?groups.map(([label,entries])=>'<details class="t60group" '+(entries.some(([k])=>c[k]!=null&&String(c[k]).trim())?'open':'')+'><summary>'+label+'</summary>'+render(entries)+'</details>').join(''):render(fieldSets[section]);
 return '<details class="t60box" id="t60'+section+'" '+(touched(c,section)?'open':'')+'><summary>'+title+'</summary><p class="hint">'+note+'</p>'+body+'</details>'
}
function form(key,c={},mode,field){
 if(mode==='na')return '';
 if(key==='heat')return details(c,'carrier','Расход теплоносителя по подтверждённому графику','Выберите нагрузку Q, затем укажите температурный график и свойства теплоносителя. Расход остаётся отдельной оценкой, не заменяет запрос.',field)+details(c,'air','Воздухообмен и нагрев наружного воздуха','Заполните непересекающиеся группы одного контура. Для отсутствующей группы выберите «нет» или введите явный ноль. Суммы минимальных потоков — не проектный воздушный баланс; нагрев рассчитывается отдельно существующим тепловым ядром.',field);
 if(key==='tel')return details(c,'tel','Состав сетей МКД и технические помещения','Число абонентов, средства оповещения, экстренная связь и площадь помещений — отдельное задание на проектирование. Не изменяют волокна и запрашиваемые точки оператора.',field);
 return '';
}
const api=Object.freeze({fields,refs,links,carrier,air,telecom,assess,form});
if(node)module.exports=api;else root.Thermal60=api
})(typeof window==='undefined'?globalThis:window);
