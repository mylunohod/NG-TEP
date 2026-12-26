(function(root){
'use strict';
const X=root.Opt49, h=(x)=>String(x??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[v]),
 f=(x,d=0)=>Number.isFinite(x)?new Intl.NumberFormat('ru-RU',{maximumFractionDigits:d}).format(x):'—';
const txt=(x)=>h(x??'—'), line=(arr)=>arr.filter(Boolean).map(x=>'<li>'+h(x)+'</li>').join('');
const opt=(k,l,v)=>'<option value="'+h(k)+'"'+(k===v?' selected':'')+'>'+h(l)+'</option>';
function ctrl(k,v,step='any'){
 return '<label>'+h(X.labels[k])+'<input name="'+k+'" type="number" step="'+step+'" min="0" value="'+h(v)+'"'+(v==null||v===''?' placeholder="Не задано"':'')+'></label>';
}
const grid=(s)=>'<div class="o49-grid">'+s+'</div>';
const props=(pairs)=>'<dl class="o49-props">'+pairs.map(([l,v])=>'<div><dt>'+h(l)+'</dt><dd>'+h(v??'—')+'</dd></div>').join('')+'</dl>';
function confirmation(c){
 const input=(key,label,type='text',v='')=>'<label>'+h(label)+'<input name="'+key+'51" type="'+type+'" maxlength="180" '+(type==='number'?'step="any" min="0"':'')+' value="'+h(v)+'"></label>';
 return '<h2>Основание для подбора</h2><p>Заполните по проверенным документам на этот участок. Укажите номер документа или пункта цифрами. При неизвестном регламенте или неполных ограничениях подбор недоступен. Результат останется условным.</p>'+
 props([['Минимум по парковкам участка, м/м',f(c.site.minPark52)],['Минимум озеленения участка, м²',f(c.site.minGreen52,2)],['Резерв коммерции по заданию, м/м',f(c.site.publicPark==null?null:Number(c.site.publicPark))]])+
 grid(input('doc','Документ, номер и пункт')+input('date','Дата документа','date')+input('zone','Зона по ПЗЗ','text',c.site.zone||'')+input('expert','Кто сверил'))+
 '<p>'+(c.table.length?'Принята точная таблица ГПЗУ. Укажите дополнительные пределы при наличии.':'Введите документированные пределы. Применяется более строгое из известных ограничений.')+'</p>'+
 grid(input('floors','Предельная этажность','number',c.site.floors??'')+input('kz','Кз, %','number',c.site.kz??'')+input('kpd','КПЗ','number',c.site.kpd??'')+input('excluded','Все исключения без пересечений, м²','number',c.site.excluded??'')+input('dog','Добавка на выгул, м² (заменяет прошлую)','number',c.replaceDog||'')+'<label>Выгул уже учтён в других статьях, м²<input type="number" step="any" min="0" name="credit52" value="'+h(c.credit52??0)+'"></label>'+input('reason','Основание учёта площадки и исключений'))+
 '<p class="o49-help">Резерв без прежней добавки — '+f(c.site.reserve==null?null:c.site.reserve-c.replaceDog,2)+' м². Заменяемая добавка — '+f(c.replaceDog,2)+' м². Зачтённую часть повторно не вычитаем. При нуле поясните, где площадка учтена или почему требование не применяется. Если её размеры неизвестны, отложите подбор. При отсутствии применённой карты укажите документ, по которому проверены все ограничения. Для профилей Твери и Батино сверьте пп. 102, 106 РНГП. Контрольный минимум 20 м². Отдельно проверьте допустимый зачёт по генплану. Подтверждается только ручная сверка.</p>'+
 '<label class="attest51"><input type="checkbox" name="confirmed51" value="yes"> Сверил действующий регламент, допустимость МКД, все ограничения и состав площадей по документам указанного ЗУ.</label>';
}
function open({app,go,mode,getState,applyState}){
 const s=getState(),c=X.context(s),v=X.defaults(s,c), qs=(t)=>app.querySelector(t);
 let result, shown=12, chosen='';
 const navigate=(k)=>'<button type="button" data-act="go-'+k+'">'+({home:'К решению и вариантам',gipland:'К ГПЗУ и участку',plot:'К матрице ограничений'})[k]+'</button>';
 app.innerHTML='<section id="opt49"><header class="o49-head"><h1>Подбор вариантов застройки</h1><p>Сравните этажность, пятно, квартиры, парковки и укрупнённые нагрузки. Подбор не проверяет посадку и не заменяет ГПЗУ, проект или ТУ.</p></header>'+
 '<section class="box27"><h2>Расчётный контур</h2>'+props([['Земельный участок',c.cad||'Номер не указан'],['Площадь',c.land>0?f(c.land,2)+' м²':null],['Основание',c.landSource],['Геометрия',c.geo?'Применена после сверки':'Не применена к подбору']])+
 (c.error?'<p role="alert" class="o49-notice warn">'+h(c.error)+'</p><div class="o49-actions">'+navigate('gipland')+navigate('plot')+'</div>':'<p class="o49-help">'+(c.table.length?'Таблица ГПЗУ: '+c.table.map(r=>f(r.floor)+' эт.').join(', ')+'. Используются только эти строки. Шаг этажности не применяется.':'Нет принятой поэтажной таблицы ГПЗУ. Перебирается введённый диапазон; неизвестные нормы не считаются выполненными.')+'</p>'+
 '<details '+(mode?'open':'')+'><summary>Источники и пределы текущего контура</summary><ul>'+line(Object.entries(X.limitsFound).map(([k,l])=>{const x=k==='height'?c.height:k==='minFloors'?c.minFloors:c.site[k];return l+': '+f(x,2)+(c.sources[k]?'; '+c.sources[k]:'')}))+line(c.warnings)+'</ul></details></section>'+
 '<form class="box27" id="o49-form">'+confirmation(c)+'<h2>Критерий и диапазон</h2>'+grid('<label>Сортировать по<select name="objective">'+Object.entries(X.scoring).map(([k,l])=>opt(k,l,v.objective)).join('')+'</select></label>'+ctrl('floorMin',v.floorMin,1)+ctrl('floorMax',v.floorMax,1)+ctrl('minHomes',v.minHomes,1))+
 '<details '+(mode?'open':'')+'><summary>Шаг подбора и проектные допущения</summary>'+grid(['floorStep','kzMin','kzMax','kzStep','eff','avg','comm','people','under','storeyHeight','heightReserve'].map(k=>ctrl(k,v[k],k==='floorStep'?1:'any')).join(''))+
 '<p class="o49-help">Поиск пятна ведётся в процентах полезной площади ЗУ. Фактический Кз в результатах считается от полной площади. Параметры жилья и высоты задаются для проверки сценария, а не для подтверждения нормативов.</p></details>'+
 '<details><summary>Ограничить по парковкам и инженерным оценкам</summary>'+grid(['parkingMax','elecMax','waterMax','heatMax'].map(k=>ctrl(k,v[k],k==='parkingMax'?1:'any')).join(''))+
 '<p class="o49-help">Укажите только потолки для показанных составляющих на том же контуре. Пустое поле = не проверено. Квартирная ЭОМ не является суммой по вводу, вода не включает коммерцию и полив. ОВ доступно только с настроенным аналогом в инженерном паспорте.</p></details>'+
 '<div class="o49-actions"><button type="submit" class="primary">Подобрать варианты</button>'+navigate('gipland')+navigate('home')+'</div></form><div id="o49-message" role="status" aria-live="polite"></div><div id="o49-result"></div></section>');
 if(c.error)return;
 const out=qs('#o49-result'), form=qs('#o49-form'), msg=qs('#o49-message');
 const status=(text,bad=false)=>{msg.className=text?'o49-notice'+(bad?' warn':''):'';msg.textContent=text;};
 function detail(row){
  const rs=result.settings, e=row.engineering, c=result.context;
  const limitRows=[['Общая потребность м/м',row.parking,rs.parkingMax??c.site.parkCap,0],['Квартирная ЭОМ, кВт',e.elec,rs.elecMax,2],['Вода жилья, м³/сут',e.water,rs.waterMax,2],['ОВ жилья по аналогу, кВт',e.heat,rs.heatMax,2]];
  return '<section class="box27 o49-detail"><h2>Основания · '+f(row.floors)+' эт. / '+f(row.housing)+' квартир</h2>'+
   props([['Пятно и Кз',f(row.footprint,2)+' м² · '+f(row.kz,2)+'%'],['КПЗ',f(row.kpd,3)],['Макс. Кз / КПЗ, если задано',(row.normKz==null?'—':f(row.normKz,2)+'%')+' / '+f(row.normKpd,3)],
    ['Оценочная высота',f(row.height,1)+' м' +(c.height!=null?' / лимит '+f(c.height,1)+' м':' / лимит —')],['Надземная площадь',f(row.gfa,2)+' м²'],['Коммерция',f(row.commercial,2)+' м²'],
    ['Жители',f(row.population)+' по заселению / '+f(row.normPopulation)+' по норме'],['Места',f(row.parkingHousing)+' жил. / '+f(row.parkingCommercial)+' коммерц.'],
    ['Длительные / гостевые',f(row.long)+' / '+f(row.guest)],['Наземные / подземные',f(row.surface)+' / '+f(row.underground)],['Остаток баланса',row.remaining==null?'Не рассчитан':f(row.remaining,2)+' м²'],
    ['Сверка',rs.doc51+' · '+rs.date51+' · '+rs.expert51+' · '+rs.zone51],['Озеленение',f(row.greenArea,2)+' м²'],['Дополнительные места до минимума участка',f(row.extraPark52)],['Резерв с добавкой, м²',f(c.site.reserve,2)],['Общая площадка / ранее зачтено',f(rs.dog51+rs.credit52,2)+' / '+f(rs.credit52,2)+' м²'],['Площадка сверх резерва',f(rs.dog51,2)+' м² · '+rs.reason51],['Группы ЭОМ',e.groups==null?'Не рассчитаны':f(e.groups)+' условно']])+
   '<h3>Лимиты расчёта</h3><ul>'+line([...row.limits.map(x=>x.name+': до '+f(x.max)+' квартир'),row.normFloor?'ГПЗУ · '+f(row.normFloor.floor)+' эт. · исходные Кз '+f(row.normFloor.kz,2)+'%, КПЗ '+f(row.normFloor.kpd,3):'',...row.open,...row.missing.map(x=>'Уточнить: '+x)])+'</ul>'+
   '<h3>Сценарные оценки и потолки</h3>'+props(limitRows.map(([name,x,lim,d])=>[name,f(x,d)+' / '+(lim==null?'потолок не задан':f(lim,d))]))+
   '<p class="o49-help">Вода и К1 относятся только к жилью. Квартирная мощность — арифметический свод условных жилых групп, без МОП, коммерции и прочих потребителей. ОВ — аналог, не полный тепловой баланс. '+h(e.reason)+'</p>'+
   '<div class="o49-actions">'+(row.canSave?'<button type="button" class="primary" data-opt49-save="'+h(row.id)+'">Сохранить отдельным вариантом</button>':'<span>Сохранение недоступно: привяжите номер ЗУ и устраните открытые проверки заданных потолков.</span>')+navigate('home')+'</div></section>';
 }
 function display(){
  if(!result||result.error){out.innerHTML='';return;}
  const rows=result.rows, r=rows[0], e=r?.engineering, evaluated='<p class="o49-help">Сочетаний: '+f(result.combinations)+' · прошло фильтр: '+f(result.eligible)+' · ожидают сверки: '+f(rows.length-result.eligible)+' · совпали результаты: '+f(result.duplicates)+' · отсечено: '+f(result.rejected.length)+'. Это поиск по заданной сетке, не глобальный оптимум и не подтверждение норм.</p>';
  const rejected=result.rejected.length?'<details><summary>Причины исключения · '+f(result.rejected.length)+'</summary><ul>'+line(result.rejected.slice(0,40).map(x=>x.floors+' эт. / '+f(x.kz,2)+'% · '+x.reason))+'</ul>'+(result.rejected.length>40?'<p>Показаны первые 40 строк.</p>':'')+'</details>':'';
  const selector=row=>'<button type="button" data-opt49-row="'+h(row.id)+'" aria-pressed="'+(row.id===chosen)+'">Основания</button>';
  const table='<div class="scroll o49-scroll" tabindex="0" aria-label="Таблица сценариев"><table><thead><tr>'+['№','Этажи','Квартир','Площадь квартир, м²','Пятно, м²','Кз, %','КПЗ','Нужно м/м','ЭОМ кв., кВт','Вода, м³/сут','ОВ, кВт','Статус',''].map(x=>'<th scope="col">'+h(x)+'</th>').join('')+'</tr></thead><tbody>'+
    rows.slice(0,shown).map((row,i)=>'<tr'+(row.id===chosen?' class="o49-selected"':'')+'><th scope="row">'+f(i+1)+'</th>'+
    [f(row.floors),f(row.housing),f(row.sales,1),f(row.footprint,1),f(row.kz,2),f(row.kpd,3),f(row.parking),f(row.engineering.elec,2),f(row.engineering.water,2),f(row.engineering.heat,2),
     row.open.length?'Нужна сверка':'Условный'].map(x=>'<td>'+h(x)+'</td>').join('')+'<td>'+selector(row)+'</td></tr>').join('')+'</tbody></table></div>';
  if(!r){out.innerHTML='<section class="box27"><h2>Нет вариантов в пределах фильтра</h2>'+evaluated+'<p>'+h([...new Set(result.rejected.map(x=>x.reason))].slice(0,5).join(' '))+'</p>'+rejected+'</section>';return;}
  const focus=rows.find(x=>x.id===chosen);
  const title=result.eligible?'Первый по выбранному критерию':'Нет вариантов со всеми проверяемыми потолками';
  out.innerHTML='<section class="box27"><h2>'+title+'</h2>'+evaluated+(!result.eligible?'<p class="o49-notice warn">Показаны справочные оценки. Неизвестный показатель не считается нулём или подтверждённым запасом.</p>':'')+
    props([['Вариант',f(r.floors)+' эт.'],['Квартир',f(r.housing)],['Площадь квартир · оценка',f(r.sales,1)+' м² (площадь квартир)'],['Пятно',f(r.footprint,1)+' м²'],['Потребность в парковке',f(r.parking)+' м/м'],['Оценки ЭОМ / воды',f(e.elec,2)+' кВт / '+f(e.water,2)+' м³/сут']])+
    '<p class="o49-help">Ограничивает: '+h(r.limiting||'заданное пятно и этажность')+'.</p><h3>Сравнение вариантов</h3>'+table+(shown<rows.length?'<button type="button" data-opt49-more>Показать ещё '+f(Math.min(12,rows.length-shown))+'</button>':'')+rejected+'</section>'+(focus?detail(focus):'');
 }
 form.addEventListener('submit',e=>{
  e.preventDefault();shown=12;chosen='';
  try{
   result=X.run(getState(),Object.fromEntries(new FormData(form)));
   if(result.error){status(result.error,true);}else{chosen=result.rows[0]?.id||'';status(result.eligible?'Подбор выполнен. Исходный проект не изменён.':'Нет допущенных вариантов. '+(result.rows[0]?.open?.[0]||result.rejected[0]?.reason||'Проверьте ограничения.'),!result.eligible);}
   display();
  }catch(err){result=null;display();status(err.message,true);}
 });
 form.addEventListener('input',()=>{
  if(result){result=null;display();status('Параметры изменились. Запустите подбор снова.');}
 });
 out.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button||!result||result.error)return;
  if(button.hasAttribute('data-opt49-more')){shown+=12;display();return;}
  if(button.hasAttribute('data-opt49-row')){
   chosen=button.dataset.opt49Row;display();
   out.querySelector('.o49-detail')?.scrollIntoView({block:'nearest'});return;
  }
  if(button.hasAttribute('data-opt49-save')){
   try{
    if(result.stamp!==root.Review34.stamp(getState()))throw Error('Проект изменился. Пересчитайте подбор.');
    const row=result.rows.find(x=>x.id===button.dataset.opt49Save);if(!row?.canSave)return;
    const label=root.prompt('Название отдельного предварительного варианта. Исходный проект останется активным; старые ТУ, парковка и подтверждения не переносим.','Подбор · '+row.floors+' эт. · '+row.housing+' кв.')?.trim();
    if(!label)return;
    const next=X.commit(getState(),result,row.id,label);
    applyState(next);
    result=null;display();status('Черновик сохранён. Откройте «Решение → Сравнение вариантов». Исходный проект остался активным.');
   }catch(err){status(err.message,true);}
  }
 });
}
root.Opt49UI={open};
})(window);
