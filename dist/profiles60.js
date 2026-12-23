(function(root){
'use strict';
// Значения в таблицах проверены по изданным текстам СП, не отождествляются
// с подтверждением применимости конкретному объекту или с нормативами РСО.
const links=Object.freeze({
 water:'https://msai.ru/wp-content/uploads/2025/07/sp_30.13330.2020_vnutrenniy_vodoprovod_i_kanalizatsiya_zdaniy.pdf',
 waterRegistry:'https://protect.gost.ru/sp/details/8cd57a35-8503-4bb8-802a-324b64f3e0e7',
 waterAmend3:'https://rags.ru/documents/prod/prikaz/30/izmen_24116.html',
 waterAmend5:'https://protect.gost.ru/sp/changesdetails/5c93cef4-e7dd-472f-9cb4-99bca869186d',
 climate:'https://meganorm.ru/mega_doc/norm_update_01112025/pravila/0/sp_131_13330_2025_svod_pravil_stroitelnaya_klimatologiya.html',
 climateRegistry:'https://protect.gost.ru/sp/details/0634a74e-9f91-4571-82a8-b04c3a9b6c99',
 gsop:'https://nav.tn.ru/cloud/iblock/d57/d5707456ab7938757343bc60d4d8a787/SP_50.13330.2024.pdf'
});
const waterStandard='СП 30.13330.2020 (изм. № 1–5), табл. А.2';
const climateStandard='СП 131.13330.2025, приказ Минстроя от 08.08.2025 № 470/пр, табл. 5.1, 6.1, 16.1';
const applicability='Профили А.2 для климатических районов I–II. Для III–IV учитываются утверждённые региональные величины, имеющие приоритет. Проверьте климатический район, местные условия и состав потребителей по прим. 1–3. Состав и N не подтверждаются автоматически.';
const housingNote='Применимо только при соответствующем санитарном оборудовании и схеме ГВС. U — расчётное заселение; для проектирования внутренних сетей прим. 9 требует K+1 жителей на квартиру (K — жилые комнаты). Численность из ТЭП — предварительная до сверки.';
const data=[
 ['mkdShower','МКД · душ, мойка, умывальник','housing','житель','1',[130,50,8.2,4.5,.2,.14,100,60,24],housingNote],
 ['mkdSeatBath','МКД · сидячая ванна с душем','housing','житель','1',[160,65,10.3,5.7,.3,.2,300,200,24],housingNote],
 ['mkdBath','МКД · ванна ≥ 1500 мм с душем','housing','житель','1',[180,70,11.6,6.5,.3,.2,300,200,24],housingNote],
 ['office','Офис / администрация','commerce','работающий','9',[12,4.5,4,1.7,.14,.1,80,60,8],'Административные здания; по фактическому составу. Не добавлять повторно посетителей, уборку или бытовой расход персонала, уже учтённые в строке.'],
 ['foodStore','Продовольственный магазин','commerce','работающий в смену (20 м² торгового зала)','16',[250,55,37,8.2,.3,.2,300,200,8],'Укажите число работников в смену, проверьте условие 20 м² торгового зала. Площадь всего здания не является числом работников.'],
 ['nonFoodStore','Непродовольственный магазин','commerce','работающий в смену','16',[12,4,4,1.7,.14,.1,80,60,8],'Группа сотрудников в расчётной смене. Отдельно проверяйте технологические нужды.'],
 ['dooSemi','ДОУ · дневное, питание на полуфабрикатах','other','ребёнок','7',[22,10,9.5,3.8,.14,.1,100,60,10],'Только дневное пребывание; не переносить автоматически на круглосуточное или другой пищеблок.'],
 ['dooRaw','ДОУ · дневное, сырьё и автоматическая прачечная','other','ребёнок','7',[60,21,18,6.8,.2,.14,100,60,10],'Только при указанной технологии пищеблока и прачечной.'],
 ['school','Школа · душевые и питание на полуфабрикатах','other','учащийся или преподаватель','12',[10,2.5,3.1,.85,.14,.1,100,60,8],'U — учащиеся плюс преподаватели; без повторного включения бытовых нужд, уже учтённых в строке. Нормы после изм. №3 от 18.12.2023.'],
 ['schoolExtended','Школа · тот же состав, продлённый день','other','учащийся или преподаватель','12',[12,2.9,3.1,.85,.14,.1,100,60,8],'U — учащиеся плюс преподаватели; подтвердить продлённый день и фактический состав.'],
 ['mealHall','Общепит · блюда в зале','commerce','условное блюдо','15',[12,3.4,12,3.4,.3,.2,300,200,null],'Отдельно укажите число блюд в сутки и в максимальный час; по технологическому заданию / прим. 5. Не считать блюдо посетителем или местом.'],
 ['mealTakeaway','Общепит · блюда на вынос','commerce','условное блюдо','15',[10,2.6,10,2.6,.3,.2,300,200,null],'Отдельно укажите число блюд в сутки и в максимальный час; по технологическому заданию / прим. 5. Не учитывать дважды.'],
 ['parking','Паркинг · норма не назначена','parking','подтверждённый потребитель','',null,'Число машиномест не является числом водопотребителей А.2. Если есть бытовые/технологические потребители, внесите фактическую группу и обоснованную норму; мойка/дренаж/пожаротушение отдельно.']
];
const profiles=Object.freeze(Object.fromEntries(data.map(([id,label,k,unit,row,v,note])=>[id,Object.freeze({id,label,k,unit,row,values:v&&Object.freeze(v.slice()),note,catering:row==='15'})])));
const waterOptions=Object.freeze(data.map(([id,label])=>Object.freeze([id,label])));
const parse=v=>typeof v==='number'&&Number.isFinite(v)?v:typeof v==='string'&&v.trim()&&/^[+-]?\d+(?:[.,]\d+)?$/.test(v.trim())?Number(v.trim().replace(',','.')):null;
const int=v=>Number.isSafeInteger(v)&&v>=0;
const positiveInt=v=>int(v)&&v>0;
const finite=Number.isFinite, blank=v=>v==null||String(v).trim()==='';
const t=v=>String(v??'').trim();
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const fmt=v=>typeof v==='number'&&finite(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:4}):v||'—';
function waterGroup(id,input={}){
 const p=profiles[id],issues=[];
 if(!p)return {group:null,issues:['Выберите профиль водопотребителя.'],profile:null};
 const U=parse(input.U),Uh=parse(input.uh),k=p.k==='housing'?'housing':p.k==='parking'?'parking':['commerce','other'].includes(input.category)?input.category:p.k;
 if(!blank(input.U)&&!positiveInt(U))issues.push('U должно быть положительным целым числом потребителей.');
 if(blank(input.U))issues.push('U не задано: расход останется неизвестным.');
 const g={k,name:t(input.name).slice(0,150)||p.label,source:'',U:positiveInt(U)?U:''};
 for(const n of ['Nt','Nc','Nh']){
   const v=parse(input[n]);g[n]=int(v)?v:'';
   if(!blank(input[n])&&!int(v))issues.push('Число приборов '+n+' должно быть целым неотрицательным.');
 }
 if(['Nt','Nc','Nh'].some(x=>g[x]===''))issues.push('N нужно заполнить по составу приборов. Без N расчёт пиков не подтверждается.');
 if(['Nt','Nc','Nh'].every(x=>int(g[x]))&&(g.Nt<Math.max(g.Nc,g.Nh)||g.Nt>g.Nc+g.Nh))issues.push('Состав приборов несовместим: Nобщ ≥ max(Nх,Nг) и Nобщ ≤ Nх+Nг.');
 if(p.values){
   const [dt,dh,ht,hh,st,sh,qt,qh,T]=p.values;
   const ratio=p.catering&&positiveInt(U)&&positiveInt(Uh)&&Uh<=U?Uh/U:p.catering?null:1;
   if(p.catering&&ratio===null)issues.push('Нужны отдельные целые числа условных блюд в сутки и в максимальный час (час ≤ сутки). До ввода часового числа пики не рассчитываются.');
   // А.2: холодная удельная норма = общая минус горячая; расход прибора ХВС/ГВС дан отдельно.
   const h=x=>ratio===null?'':Number((x*ratio).toPrecision(12));
   Object.assign(g,{dt,dc:Number((dt-dh).toPrecision(12)),dh,st,sc:sh,sh,ht:h(ht),hc:h(ht-hh),hh:h(hh),qt,qc:qh,qh});
   let hourSource=p.catering?(ratio===null?'Uчас не подтверждено; пики не определены.':`Пик по прим.5: Uсут=${U}, Uчас=${Uh}; qhr,u,эфф=qhr,u×Uчас/Uсут, чтобы ядро использовало правильное число блюд.`):'';
   g.source=[waterStandard+` строка ${p.row}, ${p.label}, на 1 ${p.unit}`,T!=null?'T = '+T+' ч.':'',hourSource,'Применимость по прим. 1–3 и исходным данным сверить.'].filter(Boolean).join('; ').slice(0,700);
 } else {
   for(const key of ['dt','dc','dh','st','sc','sh','ht','hc','hh','qt','qc','qh'])g[key]='';
   issues.push(p.note);
 }
 return {group:g,issues,profile:p};
}
function remaining(o,meta={}){const U=parse(meta.people);if(!positiveInt(U))return null;const rows=(o?.water56||[]).filter(g=>g.k==='housing');if(rows.some(g=>!positiveInt(parse(g.U))))return null;return U-rows.reduce((s,g)=>s+parse(g.U),0)}
function invalidateWater(o){delete o.mixConfirmed56;delete o.mixStamp56;delete o.stamp34}
const mealStamp=g=>t(g?.source).match(/Uсут=(\d+), Uчас=(\d+)/);
const corrections='Ручные корректировки профиля; актуальное основание требуется подтвердить.';
function mealStale(g){const m=mealStamp(g);return !!m&&parse(g.U)!==Number(m[1])}
function onGroupEdit(g,field,oldValue){
 if(!g||String(oldValue??'')===String(g[field]??''))return g;
 if(field==='U'&&mealStale(g)){
   for(const k of ['ht','hc','hh'])g[k]='';
   if(!g.source.includes('Устарело:'))g.source=(g.source+'; Устарело: Uсут изменено. Пересоздайте профиль блюд с актуальными Uсут/Uчас или введите самостоятельное обоснование пиков.').slice(0,700);
 }
 if(['dt','dc','dh','st','sc','sh','ht','hc','hh','qt','qc','qh'].includes(field)&&t(g.source).startsWith(waterStandard)&&!t(g.source).includes(corrections)){
   g.source=(g.source+'; '+corrections).slice(0,700);
 }
 return g;
}
function safeWaterRows(rows){
 return (Array.isArray(rows)?rows:[]).map(g=>mealStale(g)?{...g,ht:'',hc:'',hh:'',source:(t(g.source).slice(0,560)+'; Устарело: Uсут изменено, пики не вычисляются.').slice(0,700)}:g);
}
function addWater(o,id,input={},meta={}){
 if(!o||typeof o!=='object')return {ok:false,issues:['Нет контура водоснабжения.']};
 const rows=Array.isArray(o.water56)?o.water56:[];
 if(rows.length>=20)return {ok:false,issues:['Достигнут предел 20 групп. Уточните границу или объедините однородных потребителей.']};
 if(!profiles[id])return {ok:false,issues:['Сначала выберите профиль.']};
 let next={...input};
 const remain=remaining(o,meta),p=profiles[id];
 if(p.k==='housing'&&blank(next.U)&&remain!==null)next.U=remain>0?remain:'';
 if(p.k==='housing'&&remain!==null&&remain<=0)return {ok:false,issues:['Жители по ТЭП уже распределены по жилым группам; сначала уточните существующую группу.']};
 if(p.k==='housing'&&remain!==null&&parse(next.U)>remain)return {ok:false,issues:['Превышено оставшееся население ТЭП по этой границе: '+remain+'. Проверьте группы.']};
 if(!t(next.name)){
  const occupied=new Set(rows.map(g=>t(g.name).toLocaleLowerCase('ru-RU')));let i=1,n=p.label;while(occupied.has(n.toLocaleLowerCase('ru-RU')))n=p.label+' '+(++i);next.name=n;
 }
 if(rows.some(g=>t(g.name).toLocaleLowerCase('ru-RU')===t(next.name).toLocaleLowerCase('ru-RU')))return {ok:false,issues:['Группа с этим именем уже существует. Выберите уникальное имя и не учитывайте одних потребителей дважды.']};
 const r=waterGroup(id,next);
 if(!r.group||(!blank(next.U)&&!positiveInt(parse(next.U)))||['Nt','Nc','Nh'].some(k=>!blank(next[k])&&!int(parse(next[k]))))return {ok:false,issues:r.issues};
 (o.water56??=[]).push(r.group);invalidateWater(o);return {...r,ok:true};
}
const irrigationTypes=Object.freeze({
 none:Object.freeze({label:'Полива нет (явное решение)',min:0,max:0}),
 grass:Object.freeze({label:'Травяной покров',min:3,max:3}),
 football:Object.freeze({label:'Футбольное поле',min:.5,max:.5}),
 sport:Object.freeze({label:'Другие спортивные сооружения',min:1.5,max:1.5}),
 hard:Object.freeze({label:'Твёрдые покрытия / тротуары',min:.4,max:.5}),
 greenery:Object.freeze({label:'Зелёные насаждения, газоны, цветники',min:3,max:6})
});
function irrigation(type,area,count,rate){
 const p=irrigationTypes[type],issues=[];
 if(!p)return {value:null,issues:['Выберите вид поливаемой территории.']};
 if(type==='none')return {value:0,source:'Явно указано отсутствие полива в расчётные сутки; проверить применимость.',issues};
 const A=parse(area),n=parse(count);let v=parse(rate);if(blank(rate)&&p.min===p.max)v=p.min;
 if(!(finite(A)&&A>0))issues.push('Укажите площадь поливаемой территории, м².');
 if(!positiveInt(n))issues.push('Укажите расчётное число поливов в сутки (целое положительное); зависит от местного климата.');
 if(v===null||v<p.min||v>p.max)issues.push('Укажите норму в пределах '+fmt(p.min)+'–'+fmt(p.max)+' л/м² за полив.');
 const value=issues.length?null:A*n*v/1000;
 return {value:finite(value)?value:null,issues,source:issues.length?'':`${waterStandard} строка 26, прим.10: ${p.label}; ${A} м² × ${v} л/м² × ${n} поливов/сут /1000 = ${value} м³/сут. Сезон и источник воды сверить.`,rate:v};
}
// Таблица 5.1 (холодный период) и 6.1 (тёплый, температуры обеспеченностью 0,95/0,98).
// Тепловой расчёт: по 16.1 A=0,94 / Б=пятидневка 0,92; тёплый A=0,95 / Б=0,98.
// Энтальпия и влажность параметров A/Б НЕ выводятся из табличной температуры.
function station(name,a,b,d0,m0,d8,m8,d10,m10,wa,wb){
 return Object.freeze({station:name,t:b,tA:a,tB:b,days:d8,mean:m8,period0:Object.freeze({days:d0,mean:m0}),period8:Object.freeze({days:d8,mean:m8}),period10:Object.freeze({days:d10,mean:m10}),warmA:wa,warmB:wb,source:climateStandard,sourceUrl:links.climate});
}
const stations=Object.freeze({
 tver:station('Тверь',-13,-26,136,-5.4,208,-2.2,228,-1.2,22,25),
 vladimir:station('Владимир',-14,-28,141,-6,205,-2.9,223,-1.9,23,26),
 yaroslavl:station('Ярославль',-15,-29,144,-6.3,212,-2.9,230,-2,22,25),
 nn:station('Нижний Новгород',-14,-26,143,-6.4,205,-3.2,221,-2.4,23,26),
 samara:station('Самара',-13,-27,140,-7.3,193,-4.2,206,-3.4,29,31),
 saratov:station('Саратов',-13,-23,135,-6.3,187,-3.5,202,-2.5,26,29)
});
function climate(region,opts={}){
 const issues=[],period=Number(opts.period??8);
 let st=stations[region]||null,status='Табличный ориентир · применимость станции не подтверждена',ref=climateStandard;
 if(opts.manual&&typeof opts.manual==='object'){
  const m=opts.manual,src=t(m.source),name=t(m.station);
  const a=parse(m.tA),b=parse(m.tB??m.t),days=parse(m.days),mean=parse(m.mean);
  const A=finite(a)&&a>=-100&&a<=50?a:null,B=finite(b)&&b>=-100&&b<=50?b:null,
    D=positiveInt(days)&&days<=366?days:null,M=finite(mean)&&mean>=-100&&mean<=50?mean:null;
  if(!src||!name){st=null;ref='';issues.push('Ручной климат: укажите станцию и источник применимости.');}
  else {st={station:name,t:B,tA:A,tB:B,days:D,mean:M,source:src,warmA:null,warmB:null};ref=src;status='Ручные данные по введённому источнику · сверить применимость';}
 }else if(!st){ref='';issues.push('Станция для данного населённого пункта не подтверждена. Ввод по документу, без автоматической подмены соседним городом (СП 131, п.4.1).');}
 if(period!==8&&period!==10)issues.push('Для ГСОП по СП 50 выберите период ≤8 °С либо ≤10 °С по назначению объекта.');
 const p=st&&[8,10].includes(period)?(opts.manual?{days:st.days,mean:st.mean}:st['period'+period]):null,inside=parse(opts.inside);
 const gsop=p&&finite(p.days)&&finite(p.mean)&&finite(inside)&&inside>p.mean&&inside>=-20&&inside<=80?(inside-p.mean)*p.days:null;
 if(st&&!finite(gsop))issues.push('ГСОП не вычислены: нужны внутренняя температура для данного назначения и средняя температура/длительность периода.');
 return {station:st?.station??null,t:st?.t??null,tB:st?.tB??null,tA:st?.tA??null,warmA:st?.warmA??null,warmB:st?.warmB??null,days:p?.days??null,mean:p?.mean??null,period,inside,gsop:finite(gsop)?Number(gsop.toPrecision(12)):null,source:ref,sourceUrl:opts.manual?null:links.climate,status:st?status:'Не установлено',issues,verified:false,formula:'СП 50.13330.2024 п.5.2, формула (5.2): ГСОП=(tв−tот)×zот'};
}
function climateRows(region,inside,period=8){
 const c=climate(region,{inside,period});
 return [['Станция',c.station??'Не установлена',''],['Параметр А (зима), t, °С',c.tA,'СП 131, табл.5.1/16.1, обеспеченность 0,94'],['Параметр Б (зима), t, °С',c.tB,'СП 131, табл.5.1/16.1, пятидневка 0,92'],['Параметр А (лето), t, °С',c.warmA,'СП 131, табл.6.1/16.1, обеспеченность 0,95'],['Параметр Б (лето), t, °С',c.warmB,'СП 131, табл.6.1/16.1, обеспеченность 0,98'],['Дни отопительного периода ≤ '+period+' °С, сут',c.days,'СП 131, табл.5.1'],['Средняя температура периода, °С',c.mean,'СП 131, табл.5.1'],['Расчётная температура внутри, °С',c.inside,'Ввод специалиста'],['ГСОП, °С·сут/год',c.gsop,c.formula],['Источник',c.source,''],['Статус',c.status,'Данные не заменяют подтверждение по объекту']];
}
function climateUI(region,inside,period=8){
 const c=climate(region,{inside,period});
 return '<details class="p60box p60climate"><summary>Климатический паспорт · '+esc(c.station||'станция не подтверждена')+'</summary><div class="p60inside"><p class="hint">'+esc(c.status)+'. Температуры параметров А/Б не заменяют расчёт энтальпии, влагосодержания, ветра и остальных параметров. Для жилых/общественных зданий период ≤8 °C; для школ, ДОУ, медицинских организаций и домов-интернатов для престарелых — ≤10 °C.</p><div class="p60metrics">'+climateRows(region,inside,period).slice(1,9).map(([k,v])=>'<div><small>'+esc(k)+'</small><b>'+esc(fmt(v))+'</b></div>').join('')+'</div><p class="hint">'+(c.source?esc(c.source)+' · <a href="'+esc(links.climateRegistry)+'" target="_blank" rel="noopener noreferrer">Карточка Росстандарта</a> · <a href="'+esc(links.climate)+'" target="_blank" rel="noopener noreferrer">Текст СП</a>':'Укажите климатические параметры по подтверждённому документу в инженерном расчёте.')+'</p>'+c.issues.map(x=>'<p class="hint">'+esc(x)+'</p>').join('')+'</div></details>';
}
function waterUI(o={},meta={}){
 const remain=remaining(o,meta);
 return '<details class="p60box" data-p60-water><summary>Быстро добавить водопотребителя из СП 30</summary><div class="p60inside"><p class="hint">Выберите назначение. Удельные нормы будут перенесены в ту же группу расчёта; количество потребителей и приборов не выдумывается.</p><div class="p60grid"><label>Профиль<select data-p60-field="id"><option value="">Выберите</option>'+waterOptions.map(([k,l])=>'<option value="'+esc(k)+'">'+esc(l)+'</option>').join('')+'</select></label><label>Наименование группы<input data-p60-field="name" maxlength="150" placeholder="По умолчанию тип + номер"></label><label>Число потребителей U <small data-p60-unit></small><input inputmode="numeric" data-p60-field="U" placeholder="По исходным данным"></label><label data-p60-meal hidden>Условных блюд в максимальный час<input inputmode="numeric" data-p60-field="uh" placeholder="По технологии"></label></div>'+(remain!==null?'<p class="hint">Нераспределённая численность жилья по выбранной границе: '+esc(remain)+'. Для жилого профиля она предлагается к проверке.</p>':'')+'<details><summary>Число приборов для пиков (можно уточнить позже)</summary><div class="p60grid">'+[['Nt','Всего'],['Nc','ХВС'],['Nh','ГВС']].map(([k,l])=>'<label>'+l+' N<input data-p60-field="'+k+'" inputmode="numeric" placeholder="Нет данных"></label>').join('')+'</div></details><div class="p60notice" data-p60-info>Выберите профиль.</div><button type="button" class="primary" data-p60-water-add>Добавить предварительную группу</button><div role="status" data-p60-result></div><p class="hint">'+esc(applicability)+' <a href="'+esc(links.waterRegistry)+'" target="_blank" rel="noopener noreferrer">Росстандарт</a>. <a href="'+esc(links.waterAmend3)+'" target="_blank" rel="noopener noreferrer">Изм. №3</a>.</p><hr><h4>Полив · отдельно</h4><div class="p60grid"><label>Покрытие<select data-p60-ir="type"><option value="">Выберите</option>'+Object.entries(irrigationTypes).map(([k,p])=>'<option value="'+esc(k)+'">'+esc(p.label)+'</option>').join('')+'</select></label><label>Поливаемая площадь, м²<input data-p60-ir="area" inputmode="decimal"></label><label>Поливов за сутки<input data-p60-ir="count" inputmode="numeric"></label><label>л/м² за полив<input data-p60-ir="rate" inputmode="decimal" placeholder="По выбранной строке"></label></div><p class="hint" data-p60-irhint>Выберите тип. Водопотребление на полив не является бытовыми стоками; число поливов по климату.</p><button type="button" data-p60-ir-apply>'+(!blank(o.irr)?'Заменить расход полива':'Применить расход полива')+'</button><div role="status" data-p60-ir-result></div></div></details>';
}
function bindWater(host,o,meta={},onApply=()=>{},opts={}){
 const d=host?.matches?.('[data-p60-water]')?host:host?.querySelector?.('[data-p60-water]');if(!d||d.dataset.p60Bound)return;
 d.dataset.p60Bound='yes';const q=s=>d.querySelector(s),f=k=>q('[data-p60-field="'+k+'"]'),i=k=>q('[data-p60-ir="'+k+'"]');
 f('id').addEventListener('change',()=>{
  const p=profiles[f('id').value];q('[data-p60-info]').textContent=p?p.note+(p.values?' · Среднесуточные нормы на '+p.unit+': всего '+p.values[0]+'; ГВС '+p.values[1]+' л.':''):'Выберите профиль.';
  q('[data-p60-unit]').textContent=p?'('+p.unit+')':'';
  q('[data-p60-meal]').hidden=!p?.catering;
  // Do not leak count from a different consumer type when changing the template.
  f('U').value=p?.k==='housing'&&remaining(o,meta)>0?String(remaining(o,meta)):'';
  ['Nt','Nc','Nh','uh'].forEach(k=>f(k).value='');
 });
 q('[data-p60-water-add]').addEventListener('click',()=>{
  const id=f('id').value,fields=Object.fromEntries(['name','U','Nt','Nc','Nh','uh'].map(k=>[k,f(k).value])),r=addWater(o,id,fields,meta);
  const out=q('[data-p60-result]');out.textContent=r.ok?'Группа добавлена. '+r.issues.join(' '):r.issues.join(' ');
  if(r.ok)onApply({kind:'water',result:r});
 });
 i('type').addEventListener('change',()=>{
  const p=irrigationTypes[i('type').value];i('rate').value=p&&p.min===p.max?String(p.min):'';
  q('[data-p60-irhint]').textContent=p?'Норма '+fmt(p.min)+'–'+fmt(p.max)+' л/м² за один полив (А.2, строка 26). Число поливов уточнить.':'Выберите тип.';
 });
 q('[data-p60-ir-apply]').addEventListener('click',()=>{
  const r=irrigation(i('type').value,i('area').value,i('count').value,i('rate').value);
  q('[data-p60-ir-result]').textContent=r.value===null?r.issues.join(' '):'Расход '+fmt(r.value)+' м³/сут; не является нормативным пиковым расходом.';
  if(r.value!==null){o.irr=r.value;if(opts.recordIrr!==false)o.irrRef60=r.source;invalidateWater(o);onApply({kind:'irrigation',result:r})}
 });
}
const api={links,waterStandard,climateStandard,applicability,profiles,waterOptions,waterGroup,remaining,addWater,onGroupEdit,safeWaterRows,irrigationTypes,irrigation,stations,climate,climateRows,climateUI,waterUI,bindWater};
if(typeof module==='object')module.exports=api;else root.Profiles60=api;
})(typeof window==='undefined'?globalThis:window);
