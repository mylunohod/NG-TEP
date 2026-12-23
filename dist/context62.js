(function(root){
'use strict';
// Display-only context. Source model stays untouched, no second calculation.
function scenario(s,d){
 if(s.planning?.optimization49) return 'Подбор застройки (условно)';
 if(!d)return 'База не определена';
 if(d.concept)return d.selected?.name?'Концепция: '+d.selected.name+' (условно)':'Концепция не рассчитана';
 return d.hasTEP?'Введённые ТЭП':'ТЭП не введены';
}
function contour(s){
 const c=s.rso32;
 if(!c)return 'Весь ЖК';
 const p=Array.isArray(c.profiles)?c.profiles[c.active]:null;
 if(!p)return 'Не выбран';
 const name=typeof p.label==='string'&&p.label.trim()?p.label.trim():'Контур '+(Number(c.active)+1);
 if(p.scope==='detail')return name+(p.detail?' · '+p.detail:' · группа не задана');
 return name+(p.scope==='project'&&name!=='Весь ЖК'?' · весь ЖК':p.scope==='project'?'':' · граница не уточнена');
}
const api={scenario,contour};if(typeof module==='object')module.exports=api;else root.Context62=api;
})(globalThis);
