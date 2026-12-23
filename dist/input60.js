(function(root){
'use strict';
const node=typeof module==='object',P=()=>node?require('./planning-engine'):root.PlanningEngine,R=()=>node?require('./rso-engine'):root.RSOEngine,E=()=>node?require('./engineering-engine'):root.Engineering19,Z=()=>node?require('./review34-engine'):root.Review34;
const clean=v=>String(v??'').trim(),clone=v=>JSON.parse(JSON.stringify(v)),h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f=v=>Number.isFinite(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:2}):'—';
const heating={ '':'Не определён','central':'Централизованное теплоснабжение','localGas':'Собственная газовая котельная','localOther':'Другой местный источник','mixed':'Несколько источников (по очередям)' };
const stoves={'':'Не подтверждено','electric':'Электроплиты','gas':'Природный газ','lpg':'Сжиженный газ / твёрдое топливо'};
const hot={'':'Не определена','local':'Местное приготовление ГВС','central':'Внешний ввод ГВС'};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function validate(v){if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!['heating','basis','stoveDeclared'].includes(k))||!own(heating,v.heating??'')||typeof(v.basis??'')!=='string'||clean(v.basis).length>700||!own(stoves,v.stoveDeclared??''))throw Error('Повреждён единый инженерный паспорт 0.60');return v}
function context(s){const c=s.rso32||{active:0,profiles:[R().empty()]},p=c.profiles[c.active],I=s.input60||{},q=s.gip?.normative?.quick||{};return {c,p,I,q,active:c.active}}
function assess(s){
 const {c,p,I,q,active}=context(s),d=P().study(s),a=E().passport(s,q),r=R().assess(s,p,a),water=p.systems.water||{},heat=p.systems.heat||{},gas=p.systems.gas||{};
 const vals=Object.fromEntries(r.meta.map(([k,v])=>[k,v]));
 const tasks=[],add=(kind,title,reason,jump)=>tasks.push({kind,title,reason,jump});
 const cad=clean(s.gip?.land?.cad||s.planning?.site?.cad||s.decision35?.land?.main?.cad);
 if(!cad||!d.land)add('land','Кадастровый номер и площадь участка','Для расчёта нужна привязка к одному ЗУ.','plot');
 if(d.concept)add('tep','ТЭП архитектора','Пока сценарная оценка. Подтвердите выбранную концепцию отдельно.','calc');
 const geo=Z().geometry(s,d.land);if(!geo.reviewed)add('land','ГПЗУ, зоны и границы',geo.reason,'plot');
 const chosen=I.stoveDeclared&&I.stoveDeclared===q.stove?I.stoveDeclared:'';
 if(!chosen)add('power','Тип плит','Квартирная мощность рассчитана по текущему профилю; тип плит нужно подтвердить.','eng');
 if(!water.hotScheme)add('water','Схема ГВС','Схема влияет на внешний ввод и нагрузку источника тепла.','eng');
 if(!I.heating||!clean(I.basis))add('heat','Источник теплоснабжения','Определить, требуется ли внешняя сеть тепла и/или газ.','eng');
 if(I.heating==='localGas'&&gas.mode==='na')add('gas','Конфликт источника и газоснабжения','Указана своя газовая котельная, но газоснабжение отмечено как не требующееся.','eng');
 if(I.heating==='central'&&heat.mode==='na')add('heat','Конфликт централизованного тепла','Указана внешняя теплосеть, но тепловой ввод отмечен как не требующийся.','eng');
 if(water.hotScheme==='central'&&water.mode==='na')add('water','Конфликт схемы ГВС','Внешний ввод ГВС выбран, но система воды отмечена как не требующаяся.','eng');
 const rows=Object.entries(r.systems).map(([k,x])=>({k,title:x.title,point:x.c.point||'',org:x.c.org||'',calc:x.main?.value??null,request:x.requested??null,limit:x.compared?.limit??null,unit:x.requestUnit,status:x.status,review:x.review,na:x.c.mode==='na'}));
 const missing=rows.filter(x=>!x.na&&(!x.point||!x.org||x.limit==null));
 if(missing.length)add('net','Точки, РСО и ТУ','Не подтверждено для '+missing.length+' из '+rows.filter(x=>!x.na).length+' применимых систем текущего контура.','eng');
 return {land:d.land>0?d.land:null,cad,active,label:p.label||'Весь ЖК',mode:a.mode,vals,rows,tasks,stove:chosen,effectiveStove:q.stove||E().quickDefaults.stove,hot:water.hotScheme||'',heating:I.heating||'',basis:I.basis||'',profileCount:c.profiles.length}
}
function select(name,label,options,value){return '<label>'+h(label)+'<select name="'+name+'">'+Object.entries(options).map(([k,t])=>'<option value="'+h(k)+'" '+(k===value?'selected':'')+'>'+h(t)+'</option>').join('')+'</select></label>'}
function view(s,compact=false,{inNetworks=false}={}){
 const a=assess(s),meta=a.vals,items=a.tasks,first=items[0];
 const metric=(label,value,source='Из ТЭП')=>'<span class="i60auto"><small>'+h(label)+'</small><b>'+h(value)+'</b><small>'+h(source)+'</small></span>';
 const land=a.land==null?'—':f(a.land)+' м²', derived=a.mode==='concept'?'Из ТЭП · оценка':'Из ТЭП';
 const links='<div class="i60nav"><button data-act="edit">Исходные ТЭП</button><button data-act="go-plot">ГПЗУ и ограничения</button>'+(!inNetworks?'<button data-act="go-eng">Сети и ТУ</button>':'')+'</div>';
 return '<section class="input60'+(inNetworks?' i62network':'')+'" id="input60"><div class="i60head"><div><h2>Единые исходные данные</h2><p>'+h(a.label)+' · '+(a.mode==='concept'?'условный сценарий из ТЭП':'по исходным ТЭП')+'</p></div><b>'+items.length+' уточнений</b></div>'+
 '<div class="i60summary">'+metric('Участок',land,'Из проекта')+' '+metric('Квартиры по контуру',f(meta['Квартиры по контуру']),derived)+metric('Жители по контуру',f(meta['Жители по контуру']),derived)+metric('Схема ГВС',hot[a.hot]||hot[''],a.hot?'Ручной выбор · контур':'Не задана · контур')+'</div>'+
 (first?'<p class="i60next"><b>Первым делом:</b> '+h(first.title)+' · '+h(first.reason)+'</p>':'<p>Поля первого шага заполнены; требуется проверка каждого расчёта.</p>')+
 '<details class="i62edit" '+(compact?'':'open')+'><summary>Уточнить общие параметры один раз</summary><form id="input60form"><div class="i60form">'+select('stove','Тип плит для всего ЖК',stoves,a.stove)+select('hot','Схема ГВС · текущий контур',hot,a.hot)+select('heat','Источник тепла · весь ЖК',heating,a.heating)+'<label>Основание схемы теплоснабжения<input name="basis" maxlength="700" value="'+h(a.basis)+'" placeholder="ТЗ, ТУ или предварительное допущение"></label></div><p>Текущий профиль плит при отсутствии выбора: '+h(stoves[a.effectiveStove]||'неизвестно')+' (оценка, не подтверждение). Смена схемы не создаёт автоматически новую заявку и не отключает сети. ТУ и подтверждённые расчёты не заменяются.</p><button class="primary" type="submit">Сохранить общие параметры</button><span id="input60status" role="status"></span></form></details>'+
 (!inNetworks?links:'')+'<details><summary>Недостающие сведения ('+items.length+')</summary><ul>'+items.map(x=>'<li><b>'+h(x.title)+'</b>: '+h(x.reason)+' <button type="button" data-act="go-'+h(x.jump)+'">Уточнить</button></li>').join('')+'</ul>'+(inNetworks?links:'')+'</details><details><summary>Расширенная проверка формата исходных данных</summary>'+(node?require('./schema60'):root.Schema60).render(s)+'</details></section>'
}
function apply(s,o,profileIndex){const {c,q,active}=context(s);if(active!==profileIndex)throw Error('Контур изменился. Откройте актуальную форму.');if(!own(stoves,o.stove)||!own(hot,o.hot)||!own(heating,o.heat)||clean(o.basis).length>700)throw Error('Проверьте выбранные значения.');
 const next=clone(s),i=next.input60??={};Object.assign(i,{heating:o.heat,basis:clean(o.basis),stoveDeclared:o.stove});validate(i);
 if(o.stove){next.gip??={};next.gip.normative??={};next.gip.normative.quick??={};if(next.gip.normative.quick.stove!==o.stove)next.gip.normative.quick.stove=o.stove}
 if(o.hot!==(c.profiles[active].systems.water?.hotScheme||'')){next.rso32??={profiles:[R().empty()],active:0};const w=next.rso32.profiles[active].systems.water??={};w.hotScheme=o.hot;delete w.mixConfirmed56;delete w.mixStamp56;delete w.stamp34;}
 return next
}
function bind(host,read,save){const form=host.querySelector('#input60form');if(!form)return;const initial=read(),idx=context(initial).active;form.onsubmit=e=>{e.preventDefault();try{if(read()!==initial)throw Error('Проект изменился, откройте форму повторно.');save(apply(initial,Object.fromEntries(new FormData(form)),idx));}catch(err){const msg=host.querySelector('#input60status');if(msg)msg.textContent=err.message}}}
function sheets(s){const a=assess(s);return {'Единые ИД 0.60':[['Контур',a.label],['Кадастровый номер',a.cad],['ЗУ (м²)',a.land],['Режим',a.mode==='concept'?'Сценарный':'ТЭП'],['Тип плит',stoves[a.stove]||stoves['']],['Схема ГВС',hot[a.hot]||hot['']],['Источник тепла',heating[a.heating]||heating['']],['Основание схемы',a.basis],['Что уточнить','Причина'],...a.tasks.map(x=>[x.title,x.reason])]}}
const api={validate,assess,view,apply,bind,sheets};if(node)module.exports=api;else root.Input60=api
})(typeof window==='undefined'?globalThis:window);
