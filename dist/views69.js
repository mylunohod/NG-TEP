(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Views69=api})(globalThis,function(root){
'use strict';
const H=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const finite=Number.isFinite, fmt=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
const n=(x,u='')=>finite(x)?H(fmt.format(x)+(u?' '+u:'')):'<span class="v69missing">Нет данных</span>';
const t=(v,empty='Не указано')=>typeof v==='string'&&v.trim()?H(v.trim()):'<span class="v69missing">'+H(empty)+'</span>';
const status={confirmed:'Сверено по источнику',ready:'Исходные для решения собраны',estimate:'Предварительно',missing:'Не проверено',conflict:'Конфликт источников',short:'Есть отклонение'};
const tone={confirmed:'record',ready:'record',estimate:'wait',missing:'wait',conflict:'risk',short:'risk'};
const pill=(label,k='wait')=>'<span class="v69badge v69-'+(['risk','record','wait','na'].includes(k)?k:'wait')+'">'+H(label)+'</span>';
const jump=(target,label,net='')=>'<button type="button" class="v69link" data-act="pro-go-'+H(target)+'"'+(net?' data-pro-net="'+H(net)+'"':'')+'>'+H(label)+' →</button>';
const cell=(label,val,desc='')=>'<div class="v69fact"><span>'+H(label)+'</span><strong>'+val+'</strong>'+(desc?'<small>'+H(desc)+'</small>':'')+'</div>';
const panel=(title,body)=>'<section class="v69panel"><h2>'+H(title)+'</h2>'+body+'</section>';
const resolve=(s,m)=>{const a=m||root.Decision35?.models(s);if(!a?.current)throw Error('Не удалось получить сводную модель участка');return a.current};
function land(s,m){
 const z=resolve(s,m),l=z.land||{},q=z.quick55?.selected,te=z.t||{},g=s.gip?.land||{},reg=z.gates?.find(x=>x.k==='reg'),fit=z.gates?.find(x=>x.k==='fit'),zone=z.z57||{};
 const areaLabel=l.active==='project'?'Проектный контур (перспективные части)':'Основной участок';
 const site=s.planning?.site?.demo?{}:s.planning?.site||{};
 const regs=[...new Set([g.regStatus,site.regStatus].filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim()))];
 const noReg=regs.includes('Градостроительный регламент не установлен');
 const regText=regs.length?t(regs.join(' / '))+(regs.length>1?' <small>Конфликт источников — требуется сверка</small>':''):'<span class="v69missing">Статус регламента не указан</span>';
 const zones=[...new Set([g.zone,site.zone].filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim()))];
 const cad=l.main?.cad;
 const findings=(z.gates||[]).filter(x=>x.state!=='confirmed'&&['reg','fit','park','amen'].includes(x.k));
 const riskRows=(zone.rows||[]).filter(x=>x.blocking||x.mode==='ban'||x.mode==='foot');
 const source=z.src||'Основание ввода требует сверки';
 const isConcept=!!q&&!z.quick55?.error&&!noReg&&regs.length<2, potential=isConcept?{apartments:q.q,sales:q.area,max:q.fl}:te;
 const common='<div class="v69head"><div><small>РУКОВОДИТЕЛЬ · УЧАСТОК</small><h1>Земельный участок</h1><p>'+t(s.opt?.name,'Без названия')+'</p></div>'+pill(status[z.status]||status.missing,tone[z.status])+'</div>';
 return '<div class="v69">'+common+'<p class="v69hint">Краткая сводка текущего участка. Расчётная оценка не подтверждает разрешённую застройку.</p>'+
 panel('Исходные данные','<div class="v69facts">'+cell('Площадь для расчёта',n(te.land,'м²'),areaLabel)+cell('Кадастровый номер',t(cad))+cell('Основной участок',n(l.legal,'м²'))+cell('Территориальная зона',t(zones.join(' / '),'Не указана в данных проекта')+(zones.length>1?' <small>Конфликт источников</small>':''))+cell('Градостроительный регламент',regText,reg?.detail||'Сверить первичные документы')+cell('Проектный контур',n(l.project,'м²'),l.duplicates?'Повтор или конфликт частей участка':'Не является подтверждённым участком автоматически')+'</div><p class="v69foot">'+H(l.main?.source||'Источник площади не указан')+'</p><div class="v69actions">'+jump('gipland','ГПЗУ и документы')+jump('plot','Проверка нормативов')+'</div>')+
 panel('ЗОУИТ и посадка','<div class="v69facts">'+cell('Площадь пересечений',n(zone.intersected,'м²'))+cell('Ограничения с подтверждённым режимом',n(zone.confirmedBan,'м²'),'По сохранённому расчёту зон; не общий запрет строительства')+cell('Зоны с неизвестным режимом',n(zone.unknown,'м²'))+cell('Открытых вопросов',zone.coverageReviewed||finite(zone.land)?n(zone.unresolved):'<span class="v69missing">Не проверено</span>',zone.coverageReviewed?'Состав слоёв отмечен пользователем':'Полнота слоёв не подтверждена')+'</div>'+
 (zone.error?'<p class="v69warning">'+H(zone.error)+'</p>':'')+
 (riskRows.length?'<ul class="v69risks">'+riskRows.slice(0,5).map(x=>'<li><b>'+t(x.name,'Зона')+'</b> · '+n(x.area,'м²')+'<small>'+H(x.reason||'Режим требует сверки')+'</small></li>').join('')+'</ul>':'<p class="v69hint">'+(zone.complete?'В сохранённой проверке нет открытых записей; это не подтверждение нормативного соответствия.':'Нет достаточных сведений для вывода об отсутствии ограничений.')+'</p>')+
 (riskRows.length>5?'<p>Остальные ограничения — в инженерной карте.</p>':'')+
 '<div class="v69actions">'+jump('map30','Карта и ограничения')+'</div>')+
 panel(isConcept?'Предварительный потенциал выбранного варианта':'ТЭП текущего проекта','<p class="v69hint">'+(isConcept?'Условный сценарий, не проектные показатели и не разрешённый объём. '+H(q.name||''):'Введённые и расчётные показатели ТЭП, не установленный нормативный максимум.')+'</p><div class="v69facts">'+cell(isConcept?'Площадь квартир · оценка':'Реализация жилья',n(potential.sales,'м²'))+cell('Общая площадь жилой части',n(isConcept?null:te.residentialGross,'м²'))+cell('Надземная площадь для КПЗ',n(isConcept?q.gfa:te.gfa,'м²'))+cell(isConcept?'Коммерция · оценка':'Реализуемая коммерция',n(isConcept?q.commercial:te.commercial,'м²'))+cell('Квартиры',n(potential.apartments,'шт.'))+cell('Этажность до',n(potential.max,'эт.'))+
 (isConcept?cell('Жители (прогноз)',n(q.forecastPop,'чел.'))+cell('Коэффициент застройки',n(q.kz,'%'))+cell('Коэффициент плотности',n(q.kpd))+cell('Парковки жилья',n(q.housingPark,'м/м'))+cell('Озеленение',n(q.greenArea,'м²'))+cell('Детский сад · потребность',n(q.doo,'мест'))+cell('Школа · потребность',n(q.school,'мест')):cell('Жители',n(te.people,'чел.'))+cell('Коэффициент застройки',n(te.kz,'%'))+cell('Коэффициент плотности',n(te.density)))+'</div><p class="v69foot">'+H(isConcept?'Основания сценария: '+(z.quick55?.doc||'требуют проверки'):source)+'</p>'+(noReg?'<p class="v69warning">Регламент не установлен: автоматический потенциал по нормативам не показывается.</p>':'')+(z.quick55?.error?'<p class="v69warning">'+H(z.quick55.error)+'</p>':'')+'<div class="v69actions">'+jump('calc','Подробные ТЭП и расчёты')+'</div>')+
 panel('Что проверить в первую очередь',(findings.length?'<ul class="v69risks">'+findings.slice(0,3).map(x=>'<li>'+pill(status[x.state]||status.missing,tone[x.state])+' <b>'+H(x.name)+'</b><small>'+H(x.detail||'Уточнить исходные')+'</small>'+jump(x.jump==='map30'?'map30':x.jump==='calc'?'calc':'plot','Открыть проверку')+'</li>').join('')+'</ul>'+(findings.length>3?'<p class="v69hint">Остальные вопросы — в режиме ГИПа.</p>':''):'<p class="v69hint">По сводной модели нет открытых записей этого раздела. Проверка специалистом остаётся обязательной.</p>')+'<p class="v69next">'+H(z.advice||'Уточнить исходные данные')+'</p>')+'</div>';
}
const titles={power:'Электроснабжение',water:'Водоснабжение',sewer:'Бытовые стоки',heat:'Теплоснабжение',rain:'Ливневая канализация',fire:'Пожарная вода',gas:'Газоснабжение',tel:'Связь'};
function networks(s,m){
 const z=resolve(s,m),rs=z.rs||{},by=new Map((z.systems||[]).map(x=>[x.k,x])), rows=Object.keys(titles).map(k=>{
  const y=by.get(k),a=y?.raw;
  const r=a&&root.Net54?.row?root.Net54.row(k,a):y?{calc:y.estimate,calcUnit:y.calcUnit,calcLabel:y.calcLabel,request:y.requested,requestUnit:y.unit,limit:y.limit,limitUnit:y.unit,delta:y.delta,status:y.status54,na:y.na,tone:tone[y.state],point:y.point,org:y.org}:null;
  if(!r)return {k,status:'Нет расчётных данных',tone:'wait'};
  return {...r,k};
 });
 const hasProfiles=(s.rso32?.profiles?.length||0)>1;
 const missingCell=(val,u,unknown)=>finite(val)?n(val,u):'<span class="v69missing">'+H(unknown)+'</span>';
 const value=(r,key,unit,unknown)=>r.na?'<span class="v69missing">Не требуется</span>':missingCell(r[key],r[unit],unknown);
 const concept=z.concept63?.eligible?z.concept63.rows||{}:{};
 const conceptCell=r=>{const c=concept[r.k];return c&&!r.na?'<div class="v69concept"><small>Ориентир концепции</small><b>'+missingCell(c.value,c.unit,'Нужны данные')+'</b></div><small>Расчёт на вводе / часть</small>':''};
 const htmlRows=rows.map(r=>'<tr><th scope="row">'+H(titles[r.k])+'<small>'+H([r.org,r.point].filter(Boolean).join(' · ')||'Точка не указана')+'</small></th>'+
 '<td data-label="Потребность">'+conceptCell(r)+value(r,'calc','calcUnit','Нет расчётных данных')+(r.calcLabel&&finite(r.calc)?'<small>'+H([r.calcKind,r.calcLabel].filter(Boolean).join(' · '))+'</small>':'')+'</td>'+
 '<td data-label="Запрос">'+value(r,'request','requestUnit','Не указан')+'</td>'+
 '<td data-label="Лимит ТУ">'+value(r,'limit','limitUnit','Не подтверждён')+'</td>'+
 '<td data-label="Резерв / дефицит">'+(r.na?'<span class="v69missing">Не требуется</span>':finite(r.delta)?'<span class="'+(r.delta<0?'v69deficit':'')+'">'+(r.delta>0?'+':'')+n(r.delta,r.limitUnit||r.requestUnit)+'</span>':'<span class="v69missing">Не определён</span>')+'</td>'+
 '<td data-label="Статус">'+pill(r.status||'Не проверено',r.tone)+jump('rso','Расчёт и основания',r.k)+'</td></tr>').join('');
 const gate=z.gates?.find(x=>x.k==='net');
 return '<div class="v69"><div class="v69head"><div><small>РУКОВОДИТЕЛЬ · СЕТИ</small><h1>Сети и технические условия</h1><p>'+t(s.opt?.name,'Без названия')+'</p></div>'+pill(status[gate?.state]||status.missing,tone[gate?.state])+'</div>'+
 '<p class="v69hint">Потребность, запрос в РСО и разрешённый лимит — разные показатели. Резерв показан только для сверенного сопоставления; он не является заключением о возможности подключения.</p>'+
 panel('Выбранный контур','<p><b>'+t(rs.label,'Контур не указан')+'</b> '+(hasProfiles?'· Показан один из нескольких листов; остальные не суммируются.':'· Показан текущий лист РСО.')+'</p>'+(hasProfiles?'<p class="v69hint">Выбор другого контура выполняется в инженерном разделе, чтобы не менять рабочие исходные данные случайно.</p>':'')+'<div class="v69actions">'+jump('rso','Открыть контуры и подробные расчёты')+'</div>')+
 panel('Все восемь направлений','<div class="v69table"><table><thead><tr>'+['Сеть','Потребность','Запрос в РСО','Лимит ТУ','Резерв / дефицит','Статус'].map(x=>'<th scope="col">'+H(x)+'</th>').join('')+'</tr></thead><tbody>'+htmlRows+'</tbody></table></div><p class="v69foot">Положительный расчётный резерв не подтверждает наличие ТУ, свободной мощности или возможность подключения. Ноль — только известное нулевое значение, не отсутствие данных.</p>')+
 panel('Следующий шаг','<p class="v69next">'+H(gate?.detail||'Уточнить точки подключения, исходные данные и документы ТУ.')+'</p><div class="v69actions">'+jump('gipeng','Инженерный паспорт')+jump('rso','Расчётные записки и ТУ')+'</div>')+'</div>';
}
return Object.freeze({land,networks});
});
