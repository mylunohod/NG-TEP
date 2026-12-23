(function(root){
'use strict';
const fields=['long','short','doo','school'],labels={long:'Длительные места',short:'Гостевые места',doo:'Места ДОО',school:'Места школы'};
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x),txt=x=>String(x??'').trim(),clone=x=>JSON.parse(JSON.stringify(x));
const number=x=>{if(typeof x==='string'){x=x.trim().replace(',','.');if(!x||!/^\d+(?:\.\d+)?$/.test(x))return null;x=Number(x)}return Number.isFinite(x)&&x>=0?x:null};
const exact=(x,keys)=>obj(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const cadOK=x=>typeof x==='string'&&/^\d{1,2}:\d{1,2}:\d{1,7}:\d{1,20}$/.test(x)&&x.split(':').every((t,i)=>i===2||!/^0+$/.test(t));
const safeText=(x,max)=>typeof x==='string'&&x.trim().length>0&&x.length<=max;
const dateOK=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
function basis(s,o=s.opt||{}){
 const g=s.gip?.land||{},p=s.planning?.site?.demo?{}:s.planning?.site||{},d=s.decision35?.land?.main||{};
 if(o.scope!=='shared'||o.contour&&o.contour!=='lot'||s.decision35?.land?.mode==='project'&&(s.decision35.land.parts||[]).length)return null;
 const ids=[g.cad,p.cad,d.cad].map(txt).filter(Boolean);if(!ids.length||ids.some(x=>!cadOK(x)||x!==ids[0]))return null;
 const map=typeof module==='object'?require('./map-engine.js'):root.Map30;try{if(!map?.number||map.number(ids[0],o.region)!==ids[0])return null}catch{return null}
 const raw=[s.shared?.land,g.land,p.land,d.area].filter(x=>txt(x)),areas=raw.map(number);
 if(!areas.length||areas.some(a=>a==null||a<=0||Math.abs(a-areas[0])>.01))return null;
 if(['zone','gpzu','pzz','regStatus'].some(k=>txt(g[k])&&txt(p[k])&&txt(g[k])!==txt(p[k])))return null;
 // Stage, scope, selected special regime, exact source record and location all form part of applicability.
 return {cad:ids[0],land:areas[0],region:o.region,scope:o.scope,stage:o.stage,contour:o.contour||'lot',mode:o.vMode||'',gpzu:txt(g.gpzu||p.gpzu),pzz:txt(g.pzz||p.pzz),zone:txt(g.zone||p.zone),regStatus:txt(g.regStatus||p.regStatus)};
}
function validate(p){
 const keys=['v','basis','source','rates','guest','reviewer','rounding','note'];
 if(!exact(p,keys)||p.v!==1||!exact(p.basis,['cad','land','region','scope','stage','contour','mode','gpzu','pzz','zone','regStatus'])||
 !cadOK(p.basis.cad)||number(p.basis.land)!==p.basis.land||!(p.basis.land>0)||p.basis.land>1e8||!safeText(p.basis.region,40)||p.basis.scope!=='shared'||p.basis.contour!=='lot'||!['pd','dpt'].includes(p.basis.stage)||
 !['mode','gpzu','pzz','zone','regStatus'].every(k=>typeof p.basis[k]==='string'&&p.basis[k].length<=700)||
 !exact(p.source,['kind','doc','date','page'])||!['gpzu','ppt'].includes(p.source.kind)||!safeText(p.source.doc,350)||!dateOK(p.source.date)||!safeText(p.source.page,350)||
 !exact(p.rates,fields)||!fields.some(k=>p.rates[k]!==null)||!fields.every(k=>p.rates[k]===null||typeof p.rates[k]==='number'&&Number.isFinite(p.rates[k])&&p.rates[k]>=0&&p.rates[k]<=10000&&(k==='long'||k==='short'||p.rates[k]<=1000))||
 !['min','rec'].includes(p.guest)||p.rounding!=='ceil'||!safeText(p.reviewer,150)||typeof p.note!=='string'||p.note.length>1000)throw Error('Повреждён профиль нормативов конкретного ЗУ.');
 return p;
}
function status(s,o=s.opt||{}){
 if(!s.norm72)return {profile:null,error:null,stored:null};
 let p;try{p=validate(s.norm72)}catch(err){return {profile:null,stored:null,error:err.message}}
 const b=basis(s,o);
 if(!b||Object.keys(b).some(k=>b[k]!==p.basis[k]))return {profile:null,stored:p,error:'Нормативы ЗУ: расчётный контур, режим либо реквизиты изменились. Прежний профиль не применяется; повторно сверьте документ.'};
 return {profile:p,stored:p,error:null};
}
function bind(s,v){
 const b=basis(s);if(!b)throw Error('Нужны совпадающие кадастровый номер и площадь для одного общего ЗУ; отдельные участки и проектный контур не допускаются. Выберите контур «ЗУ / дом».');
 if(v.confirm!=='yes')throw Error('Подтвердите сверку оригинала и применимость к этому ЗУ и стадии.');
 const p={v:1,basis:b,source:{kind:txt(v.kind),doc:txt(v.doc),date:txt(v.date),page:txt(v.page)},rates:{},guest:v.guest,reviewer:txt(v.reviewer),rounding:'ceil',note:txt(v.note)};
 for(const k of fields){p.rates[k]=txt(v[k])?number(v[k]):null;if(txt(v[k])&&p.rates[k]===null)throw Error('Недопустимый удельный показатель: '+labels[k]);}
 const gpzuNo=x=>txt(x).toUpperCase().match(/РФ[-–—](?:\d+[-–—]){4,}\d+/)?.[0].replace(/[–—]/g,'-')||null;
 if(p.source.kind==='gpzu'&&gpzuNo(b.gpzu)&&gpzuNo(b.gpzu)!==gpzuNo(p.source.doc))throw Error('Реквизиты ГПЗУ не совпадают с паспортом участка.');
 const next=clone(s);next.norm72=validate(p);return next;
}
function clear(s){const next=clone(s);delete next.norm72;return next}
const known=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
const pair=(a,b)=>known(a)&&known(b)?a+b:null,bal=(a,b)=>known(a)&&known(b)?a-b:null,
 max=(a,b)=>known(a)&&known(b)?Math.max(a,b):known(a)?a:known(b)?b:null;
const off=(all,on)=>known(all)&&known(on)&&on<=all?all-on:null;
const source=p=>(p.source.kind==='gpzu'?'ГПЗУ':'ППТ')+' · '+p.source.doc+' · '+p.source.date+' · '+p.source.page+' · ЗУ '+p.basis.cad;
function apply(v,c,o,ceil){
 const p=o._norm72;if(!p)return c;
 try{validate(p)}catch(err){return {...c,conditional:true,parcelNormError72:err.message}}
 if(p.basis.region!==o.region||p.basis.scope!==o.scope||p.basis.stage!==o.stage||(o.contour||'lot')!==p.basis.contour||(o.vMode||'')!==p.basis.mode)return {...c,conditional:true,parcelNormError72:'Нормативы ЗУ: несовпадающий режим расчёта.'};
 // Even a directly assessed variant cannot use the profile at another explicit area.
 if(known(v.land)&&v.land>0&&Math.abs(v.land-p.basis.land)>.01)return {...c,conditional:true,parcelNormError72:'Нормативы ЗУ: площадь варианта отличается от подтверждённой.'};
 const n=c.pop,raw={},local={},regional={l:c.l,g:c.g,total:c.total,doo:c.doo,school:c.school,kind:c.kind||'all'};
 for(const k of fields){raw[k]=known(n)&&known(p.rates[k])?n*p.rates[k]/1000:null;local[k]=known(raw[k])?ceil(raw[k]):null;}
 const park={unclassified:v.unclassified??null,longTotal:v.long??null,shortTotal:v.short??null,publicTotal:v.publicActual??null,longOn:v.longIn??null,shortOn:v.shortIn??null,publicOn:v.publicIn??null,longOff:off(v.long,v.longIn),shortOff:off(v.short,v.shortIn),publicOff:off(v.publicActual,v.publicIn)};
 park.housingTotal=pair(park.longTotal,park.shortTotal);park.housingOn=pair(park.longOn,park.shortOn);park.housingOff=pair(park.longOff,park.shortOff);
 park.allTotal=pair(park.housingTotal,park.publicTotal);park.allOn=pair(park.housingOn,park.publicOn);park.allOff=pair(park.housingOff,park.publicOff);
 const q={...c,conditional:true,doo:max(c.doo,local.doo),school:max(c.school,local.school)};
 const hasLocalPark=p.rates.long!==null||p.rates.short!==null;
 if(hasLocalPark){
  q.l=max(c.l,local.long);q.g=max(c.g,local.short);
  // A local rate is an additional applicable requirement. Keep all applicable
  // regional minima, including an unsplit total, without summing it twice.
  const categories=pair(q.l,q.g);
  if(categories!==null){q.kind='all';q.total=max(c.kind==='long'?null:c.total,categories);}
  else if(c.kind==='long'&&q.g===null){q.kind='long';q.total=q.l;}
  else if(known(c.total)&&c.kind!=='long'){q.kind='all';q.total=Math.max(c.total,q.l??0,q.g??0);}
  else {q.kind='all';q.total=null;}
  const credit=(total,on)=>known(total)&&known(on)&&on<=total?on:null;
  const longCredit=credit(v.long,v.longIn),shortCredit=credit(v.short,v.shortIn);
  q.project=q.kind==='long'?longCredit:pair(longCredit,shortCredit);
  q.diff=bal(q.project,q.total);q.dl=bal(longCredit,q.l);q.dg=bal(shortCredit,q.g);
  q.valid=known(q.total);
  park.credited=q.project;
  // The regional Vladimir KRT 30/1000 is marked as a recommendation
  // in Regional.profiles.vladimir.note. It is not a mandatory minimum
  // merely because the regional design target sums it with long-term.
  const regionGuestRec=o.region==='vladimir'&&o.vMode==='krt', regionalMandatoryGuest=regionGuestRec?null:c.g,
   regionalMandatoryTotal=regionGuestRec?c.l:c.total;
  const mandatoryGuest=p.guest==='rec'?regionalMandatoryGuest:q.g, mandatoryCategories=pair(q.l,mandatoryGuest);
  park.mandatoryGuest=mandatoryGuest??null;park.mandatoryTotal=known(mandatoryCategories)?max(c.kind==='long'?null:regionalMandatoryTotal,mandatoryCategories):max(regionalMandatoryTotal,q.l);
  park.targetGuest=p.guest==='rec'&&known(q.g)&&(!known(mandatoryGuest)||q.g>mandatoryGuest);park.targetTotal=park.targetGuest&&known(q.total)&&(!known(park.mandatoryTotal)||q.total>park.mandatoryTotal);
 }
 q.parcelNorm72={source:source(p),reviewer:p.reviewer,rate:p.rates,rounding:'ceil',guest:p.guest,pop:n??null,raw,local,regional,parking:park,hasLocalPark,note:p.note};
 return q;
}
const fmt=x=>known(x)?x.toLocaleString('ru-RU',{maximumFractionDigits:2}):'—';
const h=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function view(s,expert=true){
 const a=status(s),p=a.stored,b=basis(s),title='Нормативы конкретного ЗУ',summary=a.error||(!p?'Не заданы. Используются региональные ориентиры.':source(p));
 if(!expert)return p||a.error?'<section class="norm72-summary"><b>'+title+'</b><p>'+h(summary)+'</p><button type="button" data-act="norm72-edit">Источник · ГИП</button></section>':'';
 const field=(title,k,v,attr='')=>'<label>'+h(title)+'<input name="'+k+'" '+attr+' value="'+h(v??'')+'"></label>';
 return '<details class="box27 norm72" id="norm72" '+(p||a.error?'open':'')+'><summary><b>'+title+'</b> · '+h(a.error?'Требуется пересверка':p?'Источник подтверждён пользователем':'По документу участка')+'</summary><p>'+h(summary)+'</p><p>Введите только применимые к этому ЗУ и стадии значения из оригинала. Пустое поле оставляет региональный расчёт. Меньший местный показатель не отменяет более строгий известный минимум; специальные условия выбираются отдельно в параметрах региона (например КРТ). Все результаты требуют инженерной проверки.</p>'+
 (!b?'<p class="norm72-warning">Для применения нужен один кадастровый номер, совпадающая площадь и контур «ЗУ / дом».</p>':'<p><b>'+h(b.cad)+'</b> · '+fmt(b.land)+' м² · '+h(b.stage==='pd'?'ПД / РС':'ДПТ / ППТ')+'</p>')+
 '<form id="norm72form"><div class="norm72-grid"><label>Документ<select name="kind"><option value="gpzu" '+(p?.source.kind==='gpzu'?'selected':'')+'>ГПЗУ</option><option value="ppt" '+(p?.source.kind==='ppt'?'selected':'')+'>ППТ</option></select></label>'+
 field('Номер / наименование документа','doc',p?.source.doc,'maxlength="350" required')+field('Дата документа','date',p?.source.date,'type="date" required')+field('Страница, раздел, таблица','page',p?.source.page,'maxlength="350" required')+
 fields.map(k=>field(labels[k]+' на 1000 жителей',k,p?.rates[k],'type="number" step="any" min="0" max="'+(k==='doo'||k==='school'?1000:10000)+'" placeholder="Нет нормы"')).join('')+
 '<label>Гостевые по источнику<select name="guest"><option value="min" '+(p?.guest==='min'?'selected':'')+'>Обязательный минимум</option><option value="rec" '+(p?.guest==='rec'?'selected':'')+'>Рекомендация / целевой показатель</option></select></label>'+
 field('Кто сверил документ','reviewer',p?.reviewer,'maxlength="150" required')+field('Условия применимости / расхождения с ПЗУ','note',p?.note,'maxlength="1000"')+'</div>'+
 '<p><b>Округление:</b> вверх до целого места по каждой категории. Исходная дробь и расхождение с проектом выводятся отдельно. Рекомендация гостевых — целевой показатель, не доказанное нарушение. Места вне ЗУ не засчитываются автоматически; требуется отдельное обоснование возможности размещения.</p><label class="norm72-check"><input type="checkbox" name="confirm" value="yes" required> Сверил первичный документ; подтверждаю применимость к этому участку и стадии.</label><div class="actions27"><button class="primary" type="submit" '+(!b?'disabled':'')+'>Подтвердить нормативы</button>'+(p?'<button type="button" data-act="norm72-clear">Удалить профиль</button>':'')+'</div><p role="status" id="norm72msg"></p></form></details>';
}
function sheets(s,scenario=null){
 if(!s.norm72)return {};
 const M=typeof module==='object'?require('./model.js'):root.Model,a=status(s),p=a.stored,rows=[['Нормативы конкретного ЗУ','Статус',a.error||'Подтверждён пользователем; применимость проверяет ГИП']];
 if(p){rows.push(['Источник',source(p)],['Сверил',p.reviewer],['Условия / расхождения',p.note],['Округление','Вверх до целого по каждой категории; более строгий известный минимум сохраняется'],['Гостевые',p.guest==='rec'?'Целевой ориентир, не доказанное нарушение':'Минимум по документу'],['Показатель','На 1000 чел.','N × ставка / 1000','Округление','Региональный ориентир','Принято']);
  const m=M.aggregate(s.houses||[],M.options(s),s.shared||{},s.audit||{}),actual=m.c.parcelNorm72;
  if(!scenario){const P=typeof module==='object'?require('./planning-engine.js'):root.PlanningEngine;try{scenario=P?.study(s)?.selected||null}catch{}}
  const z=scenario?.parcelNorm72||actual,selected=!!scenario?.parcelNorm72;
  rows.push(['База расчёта',selected?'Условная концепция · '+scenario.name:'Введённые ТЭП']);
  for(const k of fields){const attr=k==='long'?'l':k==='short'?'g':k;rows.push([labels[k],p.rates[k],z?.raw[k]??null,z?.local[k]??null,z?.regional[attr]??null,z?(selected?(k==='long'?scenario.long:k==='short'?scenario.short:scenario[k]):m.c[attr]):null]);}
  if(z){rows.push(['Жителей, расчётная база',z.pop],['Неразнесённые места по исходному ТЭП, без зачёта',z.parking.unclassified],['Категория','Всего физически','На ЗУ','Вне ЗУ (без зачёта)']);
   for(const [k,label] of [['long','Длительные'],['short','Гостевые'],['public','Коммерция / общественные'],['housing','Жильё всего'],['all','Все места']])rows.push([label,z.parking[k+'Total'],z.parking[k+'On'],z.parking[k+'Off']]);}
 }return {'Нормы ЗУ 0.72':rows}
}
const api={fields,labels,basis,validate,status,bind,clear,apply,source,view,sheets};if(typeof module==='object')module.exports=api;else root.Norm72=api;
})(typeof window==='undefined'?globalThis:window);
