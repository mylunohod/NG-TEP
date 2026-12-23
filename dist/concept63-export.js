(function(root){
'use strict';
const node=typeof module==='object',C=()=>node?require('./concept63'):root.Concept63,R=()=>node?require('./rso-engine'):root.RSOEngine;
function rows(a){return [['Система','Ориентир','Ед.','Показатель','Допущение / формула','Статус','Что уточнить'],...Object.entries(a.rows||{}).map(([k,r])=>[R().groups[k]?.title||k,Number.isFinite(r.value)?r.value:null,r.unit||'',r.label||'',r.formula||'',r.status||'',(r.missing||[]).join('; ')])]}
function sheets(s,p,x){
 const c=p||(s.rso32?.profiles?.[s.rso32.active]||R().empty()),a=C().assess(s,c,x);
 if(!a.eligible)return {};
 return {'Концепция - сети 0.63':[['ВНИМАНИЕ: ориентиры для оценки земельного участка. Не расчёт на границе подключения, не запрос, не ТУ.'],['Проект',s.opt?.name||''],['Контур',c.label||'Весь ЖК'],...rows(a),['Примечания',...(a.warnings||[])],['Принятые параметры','Значение','Ед.','Основание'],...Object.entries(a.inputs||{}).map(([k,v])=>{const f=C().fields.find(f=>f.key===k);return [f?.label||({pop:'Жители',q:'Квартиры',heated:'Площадь квартир, принятая для аналога',comm:'Коммерция',runoff:'Условный водосбор',water:'Профиль воды жилья',kwFlat:'Групповой ориентир ЭОМ на квартиру',dhwRate:'Ориентир нагрева ГВС на жителя'}[k]||k),v??null,f?.unit||'',Object.hasOwn(a.settings||{},k)?'Введённое допущение':'Сценарий / исходный аналог']})]};
}
const api={rows,sheets};if(node)module.exports=api;else root.Concept63Export=api;
})(globalThis);
