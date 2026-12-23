(function(root){
'use strict';
// Volumetric screening and isolated roof catchment; no writes to the project model.
// SP 50 §10 regulates season-average energy performance, NOT peak connection load.
// SP 30 §21.10–21.11, equations 40–41, applies to internal roof drainage.
const refs=Object.freeze({
 heat:'СП 50.13330.2024, разд. 10, пп. 10.1–10.2, табл. 14–15, прил. Б',
 climate:'СП 131.13330.2025, табл. 5.1, холодный период, параметр Б (пятидневка 0,92); СП 60.13330.2020, прил. А',
 roof:'СП 30.13330.2020, п. 21.10, формулы (40), (41)',
 walls:'СП 30.13330.2020, п. 21.11',
 rain:'СП 32.13330.2018, прил. Ж; q20 и n для местности (P=1 год)'
});
const links=Object.freeze({
 heat:'https://base.garant.ru/409274974/',
 climate:'https://meganorm.ru/mega_doc/norm_update_01112025/pravila/0/sp_131_13330_2025_svod_pravil_stroitelnaya_klimatologiya.html',
 roof:'https://kmdrus.ru/uploads/sp/%D0%A1%D0%9F_30.13330.2020.pdf#page=58'
});
function num(x){
 if(typeof x==='string'){
  x=x.trim();if(/[ \u00a0\u202f]/.test(x)&&!/^[−-]?\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:[.,]\d+)?$/.test(x))return null;x=x.replace(/[ \u00a0\u202f]/g,'').replace(',','.').replace('−','-');
  if(!/^-?\d+(?:\.\d+)?$/.test(x))return null;
  x=Number(x);
 }
 return typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER?x:null;
}
const pos=x=>{let v=num(x);return v!==null&&v>0?v:null};
const nonneg=x=>{let v=num(x);return v!==null&&v>=0?v:null};
const known=x=>typeof x==='number'&&Number.isFinite(x);
const text=x=>typeof x==='string'?x.trim():'';
const provided=x=>!!text(x)&&!/^[-–—?]+$|^(нет|неизвестно|нет данных|не задано|н\/д|n\/a|не подтверждено)$/i.test(text(x));
const shown=x=>known(x)?String(Number(x.toPrecision(12))).replace('.',','):'—';
const row=(label,unit,value,formula,kind,ref)=>({label,unit,value:known(value)?value:null,formula,kind,ref});
const k='Оценка', inputKind='Исходные данные';
function heat(s,input){
 const x=input&&typeof input==='object'?input:{}, rows=[],issues=[];
 const volume=pos(x.volume),rate=pos(x.rate),tInside=num(x.tInside),tOutside=num(x.tOutside);
 const rateRef=text(x.rateRef),climateRef=text(x.climateRef),dhwRef=text(x.dhwRef),lossRef=text(x.dhwLossRef);
 const dhw=nonneg(x.dhw),loss=nonneg(x.dhwLoss);
 const deltaT=known(tInside)&&known(tOutside)?tInside-tOutside:null;
 const climateOk=known(deltaT)&&deltaT>0&&tInside>=-20&&tInside<=80&&tOutside>=-100&&tOutside<=50&&provided(climateRef);
 const rateOk=rate!==null&&provided(rateRef);
 if(volume===null)issues.push('Укажите отапливаемый объём объекта, а не строительный объём всего здания.');
 if(!rateOk)issues.push('Укажите положительную удельную характеристику ОВ из применимого документа с его реквизитами, типом здания и строкой таблицы/расчётом.');
 if(!climateOk)issues.push('Укажите внутреннюю и наружную расчётные температуры, положительный перепад и источник климатических данных; параметры должны соответствовать одному расчётному режиму.');
 const estimate=volume!==null&&rateOk&&climateOk?volume*rate*deltaT/1000:null;
 const heatKW=known(estimate)&&estimate>0?estimate:null;
 const dhwKW=provided(dhwRef)?dhw:null,dhwLossKW=provided(lossRef)?loss:null;
 if(dhwKW===null)issues.push('ГВС отдельно: при необходимости укажите нагрузку ГВС БЕЗ потерь и её источник. Отсутствие значения не считается нулём.');
 if(dhwLossKW===null)issues.push('Потери ГВС отдельно: укажите расчётные потери и источник, либо обоснованный ноль.');
 const combined=(heatKW!==null&&dhwKW!==null&&dhwLossKW!==null&&x.dhwCompatible==='yes')?heatKW+dhwKW+dhwLossKW:null;
 const combinedKW=known(combined)?combined:null;
 if(x.dhwCompatible==='yes'&&combinedKW===null)issues.push('Совместная оценка не сформирована: отсутствуют совместимые исходные ОВ/ГВС/потерь.');
 if(x.dhwCompatible!=='yes')issues.push('ОВ, ГВС и потери не суммируются без явного подтверждения совпадения режима, границ расчёта и отсутствия двойного учёта.');
 issues.push('Показатель СП 50 нормирует энергопотребление за отопительный период: пересчёт на выбранный перепад даёт только ориентир, не расчёт теплопотерь и не пиковую заявку РСО.');
 issues.push('Удельная характеристика уже включает отопление и вентиляцию; вентиляцию второй раз не прибавлять. Теплопотери сетей вне границ здания не включены.');
 rows.push(row('Отапливаемый объём V','м³',volume,'По исходным данным объекта',inputKind,'Архитектурные исходные данные'),
 row('Удельная характеристика ОВ q','Вт/(м³·°C)',rate,'Из документа; не выбирается автоматически',inputKind,refs.heat+'; источник: '+(rateRef||'не указан')),
 row('Внутренняя температура tв','°C',tInside,'Ввод',inputKind,climateRef||'Источник не указан'),
 row('Наружная температура tн','°C',tOutside,'Ввод',inputKind,refs.climate+'; источник: '+(climateRef||'не указан')),
 row('Перепад температур Δt','°C',climateOk?deltaT:null,`tв − tн = ${shown(tInside)} − (${shown(tOutside)})`,k,refs.climate),
 row('Отопление + вентиляция (ориентир)','кВт',heatKW,`q × V × Δt / 1000 = ${shown(rate)} × ${shown(volume)} × ${shown(deltaT)} / 1000`,k,refs.heat+'; укрупнённый пересчёт, не формула пиковой нагрузки СП'),
 row('ГВС без потерь (отдельно)','кВт',dhwKW,'Документированный ввод; не вычисляется из ОВ',inputKind,dhwRef||'Источник не указан'),
 row('Дополнительные потери ГВС (отдельно)','кВт',dhwLossKW,'Документированный ввод без двойного учёта',inputKind,lossRef||'Источник не указан'),
 row('Совместный ориентир ОВ + ГВС + потери ГВС','кВт',combinedKW,`Qов + Qгвс + Qпот = ${shown(heatKW)} + ${shown(dhwKW)} + ${shown(dhwLossKW)}; только при совместимом режиме`,k,'Не заявка РСО. Не включает внешние сетевые потери'));
 return {rows,issues,heatKW,combinedKW,dhwKW,dhwLossKW,temperature:tOutside,deltaT:climateOk?deltaT:null,source:refs.heat,kind:k,refs,links};
}
function roof(input){
 const x=input&&typeof input==='object'?input:{},rows=[],issues=[];
 const area=pos(x.roofArea),wall=nonneg(x.wallArea),q20=pos(x.q20),n=pos(x.n),ref=text(x.rainRef);
 const weather=q20!==null&&n!==null&&provided(ref);
 const q=weather?Math.pow(4,n)*q20:null;
 const q5=known(q)&&q>0?q:null;
 const effective=area!==null&&wall!==null?area+0.3*wall:null;
 const effectiveArea=known(effective)&&effective>0?effective:null;
 const result=q5!==null&&effectiveArea!==null?effectiveArea*q5/10000:null;
 const flow=known(result)&&result>0?result:null;
 if(area===null)issues.push('Укажите площадь данного кровельного водосбора в м².');
 if(wall===null)issues.push('Укажите сумму площадей двух смежных вертикальных стен над кровлей; если их нет, введите явный ноль.');
 if(!weather||q5===null)issues.push('Укажите местные q20 и n для P=1 год по СП 32 с реквизитами источника; без них расход не определяется.');
 issues.push('Это расход одного внутреннего кровельного водосбора; не расход внешнего выпуска, не выбор водосточной воронки или диаметра. Не складывать автоматически с пиком наружных дождевых сетей.');
 rows.push(row('Площадь кровельного водосбора','м²',area,'Ввод по схеме водоотвода',inputKind,refs.roof),
 row('Суммарная площадь двух смежных вертикальных стен над кровлей','м²',wall,'Ввод, до умножения на 30%',inputKind,refs.walls),
 row('Расчётная водосборная площадь F','м²',effectiveArea,`Fкр + 0,30 × Fст = ${shown(area)} + 0,30 × ${shown(wall)}`,'Расчёт',refs.walls),
 row('Интенсивность q20 (P=1 год)','л/(с·га)',q20,'Ввод местного параметра',inputKind,refs.rain+'; '+(ref||'источник не указан')),
 row('Параметр n','—',n,'Ввод местного параметра',inputKind,refs.rain+'; '+(ref||'источник не указан')),
 row('Интенсивность q5','л/(с·га)',q5,`4ⁿ × q20 = 4^(${shown(n)}) × ${shown(q20)}`,'Расчёт',refs.roof),
 row('Расход одного кровельного водосбора Q','л/с',flow,`F × q5 / 10000 = ${shown(effectiveArea)} × ${shown(q5)} / 10000`,'Расчёт',refs.roof));
 return {rows,issues,q5,effectiveArea,flow,source:refs.roof,kind:'Расчёт кровельного водосбора',refs,links};
}
// Explicit optional lookup: applicable homogeneous building only, no automatic inference from project floors.
// Values: SP 50.13330.2024 table 15, checked against published text and PDF pp. 26–27.
// Input: type=1..6 (exact row), floors=actual integer, gsop=degree-days and gsopRef.
const table15=Object.freeze([
 Object.freeze([.455,.414,.372,.359,.336,.319,.301,.290]),
 Object.freeze([.487,.440,.417,.371,.359,.342,.324,.311]),
 Object.freeze([.394,.382,.371,.359,.348,.336,.324,.311]),
 Object.freeze([.521,.521,.521,null,null,null,null,null]),
 Object.freeze([.266,.255,.243,.232,.232,null,null,null]),
 Object.freeze([.417,.394,.382,.313,.278,.255,.232,.232])
]);
function rateTable15(input){
 const x=input&&typeof input==='object'?input:{},type=num(x.type),floors=num(x.floors),gsop=nonneg(x.gsop);
 const i=Number.isInteger(floors)&&floors>0?[1,2,3,5,7,9,11,Infinity].findIndex(f=>floors<=f):-1;
 const base=Number.isInteger(type)&&type>=1&&type<=6&&i>=0?table15[type-1][i]:null;
 const rate=base!==null&&gsop!==null&&provided(x.gsopRef)?base*(gsop>=8000?.95:1):null;
 const rateRef=rate!==null?refs.heat+'; табл. 15, строка '+type+', этажность '+floors+', ГСОП '+gsop+' °C·сут ('+text(x.gsopRef)+'), '+(gsop>=8000?'снижение на 5%':'без снижения')+'; один однородный корпус, по подтверждённому типу':'';
 return {rate,base,rateRef,formula:base!==null&&gsop!==null?'qбаз × k = '+shown(base)+' × '+shown(gsop>=8000?.95:1):'Нет подтверждённых исходных'};
}
const api=Object.freeze({heat,roof,rateTable15,refs,links});
if(typeof module==='object'&&module.exports)module.exports=api;else root.Heat56=api;
})(typeof window==='undefined'?globalThis:window);
