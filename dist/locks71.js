(function(root){
'use strict';
const node=typeof module==='object',clone=x=>JSON.parse(JSON.stringify(x));
const finite=Number.isFinite,own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k),obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const fmt=x=>finite(x)?x.toLocaleString('ru-RU',{maximumFractionDigits:2}):'—';
const h=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function basis(s,land){
 const cad=[s.gip?.land?.cad,s.planning?.site?.demo?null:s.planning?.site?.cad,s.decision35?.land?.main?.cad].flatMap(a=>String(a??'').match(/\d{1,2}:\d{1,2}:\d{1,7}:\d{1,20}/g)||[]);
 return {land,region:String(s.opt?.region||''),scope:String(s.opt?.scope||''),cad:[...new Set(cad)].sort().join(';')};
}
function validate(x){
 if(!obj(x)||Object.keys(x).some(k=>!['v','footprint','parking','surface','surfaceAssumed','note','basis'].includes(k))||x.v!==1||
    !(x.footprint===null||finite(x.footprint)&&x.footprint>0&&x.footprint<=1e8)||
    !(x.parking===null||Number.isSafeInteger(x.parking)&&x.parking>=0&&x.parking<=1e7)||
    (x.footprint===null&&x.parking===null)||typeof x.surfaceAssumed!=='boolean'||typeof x.note!=='string'||x.note.length>500||
    (x.parking===null?x.surface!==null||x.surfaceAssumed:!Number.isSafeInteger(x.surface)||x.surface<0||x.surface>x.parking||x.surfaceAssumed&&x.surface!==x.parking)||
    !obj(x.basis)||Object.keys(x.basis).some(k=>!['land','region','scope','cad'].includes(k))||!finite(x.basis.land)||x.basis.land<=0||x.basis.land>1e8||
    x.basis.scope!=='shared'||typeof x.basis.region!=='string'||!x.basis.region||x.basis.region.length>30||typeof x.basis.cad!=='string'||x.basis.cad.length>100||
    (x.footprint!=null&&x.footprint>x.basis.land+.005))throw Error('Повреждены фиксированные параметры участка 0.71.');
 return x;
}
function status(s,land){
 if(s.locks71==null)return {lock:null,error:null};
 let x;try{x=validate(s.locks71)}catch(e){return {lock:null,error:e.message}}
 const b=basis(s,land),a=x.basis;
 if(!finite(land)||Math.abs(a.land-land)>.005||a.cad!==b.cad||a.scope!==b.scope||a.region!==b.region||(s.decision35?.land?.mode==='project'&&(s.decision35.land.parts||[]).length))return {lock:x,error:'Расчётный контур изменён после фиксации. Подтвердите параметры именно этого участка повторно.'};
 return {lock:x,error:null};
}
function issue(s,d){
 const {lock,error}=status(s,d.land);if(error)return error;if(!lock)return '';
 if(d.concept&&!d.selected)return d.z?.error||d.z?.rows?.[d.idx]?.error||'Выбранный сценарий не позволяет сохранить фиксированные параметры.';
 if(!d.concept&&d.hasTEP){
  if(lock.footprint!=null&&finite(d.kz?.value)&&Math.abs(d.kz.value-lock.footprint)>.005)return 'Введённые ТЭП: пятно '+fmt(d.kz.value)+' м² отличается от фиксированного '+fmt(lock.footprint)+' м². Исходные данные не изменены.';
  if(lock.parking!=null){
   const M=node?require('./model.js'):root.Model,m=M.aggregate(s.houses||[],M.options(s),s.shared||{},s.audit||{}),need=finite(m.c.total)?m.c.total+(finite(m.v.publicNeed)?m.v.publicNeed:0):null;
   if(need!=null&&need>lock.parking)return 'Известная расчётная потребность '+fmt(need)+' м/м больше фиксированной вместимости на ЗУ '+fmt(lock.parking)+' м/м. Дефицит '+fmt(need-lock.parking)+'. Внеучастковые места не засчитываются автоматически.';
  }
 }
 return '';
}
function apply(s,land,values){
 const next=clone(s),b=basis(s,land);
 if(b.scope!=='shared'||!(land>0)||land>1e8||(s.decision35?.land?.mode==='project'&&(s.decision35.land.parts||[]).length))throw Error('Для фиксации выберите один общий ЗУ с известной площадью.');
 const read=(k,integer,min,max)=>{
  const raw=String(values[k]??'').trim();if(!raw)return null;
  if(!/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(raw))throw Error('Проверьте числовое значение: '+k);
  const x=Number(raw.replace(',','.'));if(!finite(x)||x<min||x>max||integer&&!Number.isSafeInteger(x))throw Error('Проверьте значение: '+k);return x;
 };
 const footprint=read('footprint',false,.01,land),parking=read('parking',true,0,1e7),surface=read('surface',true,0,1e7);
 if(footprint===null&&parking===null){if(surface!==null)throw Error('Сначала укажите общее число мест на ЗУ.');if(s.locks71&&!values.clearConfirmed)throw Error('Для снятия фиксации используйте отдельную кнопку.');delete next.locks71;return next}
 if(parking===null&&surface!==null||parking!==null&&surface!==null&&surface>parking)throw Error('Наземных мест не может быть больше общего числа мест на ЗУ.');
 const x={v:1,footprint,parking,surface:parking===null?null:surface??parking,surfaceAssumed:parking!==null&&surface===null,note:String(values.note??'').trim().slice(0,500),basis:b};
 next.locks71=validate(x);return next;
}
function clear(s){const next=clone(s);delete next.locks71;return next;}
function summary(x){return [x?.footprint!=null?'Пятно зданий '+fmt(x.footprint)+' м²':null,x?.parking!=null?'Места на ЗУ '+fmt(x.parking)+' (наземные '+fmt(x.surface)+(x.surfaceAssumed?' · условно все':'')+')':null].filter(Boolean).join(' · ')}
function view(s,land,expert=false){
 const a=status(s,land),x=a.lock,b=summary(x);
 if(!expert&&!x&&!a.error)return '<section class="lock71"><div><b>Параметры, которые нельзя менять</b><p>Пока не зафиксированы.</p></div><button data-act="lock71-edit">Зафиксировать · ГИП</button></section>';
 if(!expert)return '<section class="lock71 '+(a.error?'lock71-error':'')+'"><div><b>Фиксированные параметры</b><p>'+h(a.error||b)+'</p><small>Потребность в парковке — отдельный расчёт. Фиксация не подтверждает нормативы.</small></div><button data-act="lock71-edit">Открыть настройки · ГИП</button></section>';
 const disabled=s.opt?.scope!=='shared'||!(land>0);
 return '<section class="box27 lock71 lock71-detail" id="lock71"><div><h2>Параметры, которые нельзя менять</h2><p>Фиксация применяется к автоматическому подбору, а не изменяет введённые ТЭП. Если известный предел или баланс нарушен, вариант не допускается.</p></div>'+
 (a.error?'<p role="alert" class="lock71-error">'+h(a.error)+'</p>':'')+
 (b?'<p><b>Сохранено:</b> '+h(b)+'</p>':'')+
 '<form id="lock71form"><div class="lock71-grid"><label>Пятно зданий, м²<input type="number" step="0.01" min="0.01" max="'+h(finite(land)?land:1e8)+'" name="footprint" value="'+h(x?.footprint??'')+'" placeholder="Не фиксировать"></label>'+
 '<label>Машино-места непосредственно на ЗУ, всего<input type="number" step="1" min="0" max="10000000" name="parking" value="'+h(x?.parking??'')+'" placeholder="Не фиксировать"></label>'+
 '<label>Из них наземных<input type="number" step="1" min="0" max="10000000" name="surface" value="'+h(x?.surfaceAssumed?'':x?.surface??'')+'" placeholder="Если неизвестно — все"></label>'+
 '<label>Основание или примечание (необязательно)<input name="note" maxlength="500" value="'+h(x?.note??'')+'" placeholder="Генплан, ведомость или допущение"></label></div>'+
 '<p class="lock71-note">Если число наземных мест не задано, все места считаются наземными при проверке площади. Внеучастковые места не засчитываются: для отдельного сценария создайте копию проекта и укажите изменённые места с отдельным основанием. Категории мест, доступность и возможность размещения требуют инженерной проверки.</p>'+
 '<div class="actions27"><button class="primary" type="submit" '+(disabled?'disabled':'')+'>Зафиксировать / подтвердить</button>'+(x?'<button type="button" data-act="lock71-clear">Снять фиксацию</button>':'')+'</div><p role="status" id="lock71msg"></p></form></section>';
}
const api={basis,validate,status,issue,apply,clear,view,summary};if(node)module.exports=api;else root.Locks71=api;
})(globalThis);
