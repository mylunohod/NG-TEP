(function(){
'use strict';
const waterOrg=['Тверь Водоканал · формы ТУ и подключения','https://tvervodokanal.ru/index.php/abonentam/podklyuchenie-novykh-abonentov',/водоканал/i];
const sourceLinks={
 power:['Россети Центр · порядок и формы по категориям','https://www.mrsk-1.ru/customers/services/tp/general/index_20240329.php',/россети|тверьэнерго/i],
 water:waterOrg,sewer:waterOrg,
 gas:['Газпром газораспределение Тверь · формы и порядок','https://www.tver-gaz.ru/clients/tekhnologicheskoe-prisoedinenie.php',/газпром|газораспределение/i]
};
function forms(s,key,c){
 const d=sourceLinks[key];if(d&&s.opt?.region==='tver')return [d[2].test(c.org||'')?d[0]:'Для Твери, если это ваша РСО: '+d[0],d[1]];
 return null
}
const docChecks=['Форма выбранной РСО','Полномочия / документы на ЗУ','План, точка, трасса и этап','Обоснование запрашиваемой нагрузки'];
const marked=v=>String(v||'').split(',');
function docs34(s,key,sys){
 const src=forms(s,key,sys.c);
 return [['Комплект заявки: самоконтроль',docChecks.map((c,i)=>(marked(sys.c.docs34).includes(String(i))?'Да: ':'Проверить: ')+c).join('; ')],...(src?[[src[0],src[1]]]:[])];
}
const E=RSOEngine, parent=$('eng22Fields')?.closest?.('section[data-module="gipeng"]')||document.querySelector('[data-module="gipeng"]');
if(!parent)return;
const root=document.createElement('section');root.id='rso32';root.className='rso32 noPrint';
const out=$('eng22Result'),legacy=$('eng19');
// Один основной интерфейс; исторический паспорт и расчёты остаются доступными в раскрываемом блоке.
if(legacy){legacy.before(root);const fold=document.createElement('details');fold.id='n54Passport';fold.className='n54details';const label=document.createElement('summary');label.textContent='Дополнительные инженерные расчёты и паспорт исходных данных';legacy.before(fold);fold.append(label,legacy)}else out.before(root);
let kind='power',watchedState=null,stage54='calc';
const freshCfg=()=>({profiles:[E.empty()],active:0});
const cfg=(s=state)=>s.rso32||freshCfg();
const writable=()=>state.rso32??=freshCfg();
const profile=(s=state)=>cfg(s).profiles[cfg(s).active];
const get=(s=state,p=profile(s))=>E.assess(s,p,s===state?EngineeringUI.passportResult():null);
const format=(v,d=2)=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('ru-RU',{minimumFractionDigits:Number.isInteger(v)?0:Math.min(d,2),maximumFractionDigits:Math.min(d,2)}):v||'—';
const issues=a=>a.length?'<ul>'+a.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul>':'';
const renderTable=(head,rows,label)=>'<div class="scroll"'+(label?' role="region" aria-label="'+esc(label)+'" tabindex="0"':'')+'><table class="audit-table"><thead><tr>'+head.map(v=>'<th>'+esc(v)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(format(v,6))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const val=(s,k)=>s[k]??'';
const field=(p,k,label,area='profile',numeric=false,options=null)=>'<label class="field n62editable"><span class="field-label">'+esc(label)+'</span>'+(options?'<select data-rso="'+area+'" data-id="'+k+'">'+options.map(([id,n])=>'<option value="'+esc(id)+'"'+(String(val(p,k))===String(id)?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select>':'<input maxlength="'+(numeric?32:700)+'" type="text" '+(numeric?'inputmode="'+(area==='system'&&E.count89(kind,k)?'numeric':'decimal')+'" ':'')+'value="'+esc(val(p,k))+'" placeholder="'+(numeric?'Нет данных':'')+'" data-rso="'+area+'" data-id="'+k+'">')+'</label>';
const rowsFields=['Показатель','Ед.','Потребность','Лимит по ТУ','Запас (+) / дефицит (−)','Метод / основание','Тип'];
const safeDelta=(k,sys,x)=>x===sys.compared?Net54.row(k,sys).delta:null;
const lines=sys=>sys.rows.map(x=>[x.label,x.unit,x.value,x.limit,safeDelta(kind,sys,x),x.formula,x.kind]);
const prelim=['Показатель','Ед.','Оценка','Формула'];
const reportMeta=['Исходные данные','Значение','Ед.'];
function brief(r){
 const a=r.meta.filter(([k])=>['База','Площадь ЗУ проекта (не площадь водосбора)','Квартиры по контуру','Жители по контуру','Площадь квартир по контуру'].includes(k));
 return a.map(([k,v,u])=>'<div><small>'+esc(k)+'</small><b>'+esc(format(v,2))+'</b>'+esc(u||'')+'</div>').join('');
}
function entryOptions(p){
 const names=(state.gip?.normative?.entries||[]).map(r=>r.name).filter(n=>typeof n==='string'&&n.trim());
 const opts=[['','Выберите группу'],...names.filter(n=>names.filter(x=>x===n).length===1).map(n=>[n,n])];
 if(p.detail&&!opts.some(([n])=>n===p.detail))opts.push([p.detail,'Недоступно: '+p.detail]);
 return opts
}
function opts(p){
 return field(p,'scope','Контур нагрузки','profile',false,[['project','Весь ЖК / концепция'],['detail','Группа из раздела «Нагрузки»']])+
 (p.scope==='detail'?field(p,'detail','Привязка к подробному расчёту','profile',false,entryOptions(p)):'');
}
// Presentation only: all displayed values are drawn from the existing Net54 assessment.
const netMetric=(label,amount,unit,detail='')=>'<div class="n62metric"><small>'+esc(label)+'</small><strong>'+esc(Executive42.fmt(amount,unit))+'</strong>'+(detail?'<small>'+esc(detail)+'</small>':'')+'</div>';
const netValues=(y,concept=false)=>netMetric(concept?'Расчёт на вводе':'Потребность',y.calc,y.calcUnit,[(concept&&y.calcKind==='Оценка')?'Частичная оценка, не расчёт ввода':y.calcKind,y.calcLabel].filter(Boolean).join(' · '))+netMetric('Запрос',y.request,y.requestUnit)+netMetric('Лимит ТУ',y.limit,y.limitUnit,y.na?'Не применяется':y.limit==null?'Не подтверждён':'По введённому документу');
// Concept63 is display-only, uses the same scenario for the whole project, never a point-specific RSO calculation.
const concept=(s,p,x)=>typeof Concept63!=='undefined'&&typeof Concept63UI!=='undefined'?Concept63.assess(s,p,x):null;
const conceptReason=c=>c&&!c.eligible&&c.reason?'<p class="c63small">Оценка концепции: '+esc(c.reason)+'</p>':'';
const sectionTitle=(n,title,caption='')=>'<div class="n62sectionHead"><h4><span class="n62number">'+n+'</span> '+title+'</h4>'+(caption?'<span class="n62caption">'+caption+'</span>':'')+'</div>';
function html(){
 const p=profile(), c=cfg(), o=p.systems[kind]||{}, mode=o.mode||'auto';
 root.innerHTML=`<div class="section rsoTitle n62top"><div class="n62title"><div><h3>Инженерный расчёт по системе <small>${E.VERSION}</small></h3><p class="hint">Единое расчётное ядро · выбранный контур · уточнение по исходным документам.</p></div><button type="button" data-rso-act="overview">← Все сети</button></div>
 <div class="rsoActions n62context"><label class="field"><span class="field-label">Выбранный расчётный контур</span><select data-rso="active">${c.profiles.map((x,i)=>'<option value="'+i+'"'+(i===c.active?' selected':'')+'>'+esc(x.label||('Контур '+(i+1)))+'</option>').join('')}</select></label><button data-rso-act="add" ${c.profiles.length>=30?'disabled':''}>Добавить контур</button><button data-rso-act="remove" ${c.profiles.length===1?'disabled':''}>Удалить контур</button></div>
 <div class="rsoTabs" aria-label="Инженерные системы">${E.keys.map(x=>'<button data-rso-tab="'+x+'" aria-pressed="'+(x===kind)+'">'+esc(E.groups[x].short)+'</button>').join('')}</div>
 <div class="rsoHead"><div><h4>${esc(E.groups[kind].title)}</h4></div><b id="rsoStatus"></b></div>
 <nav class="n54steps n62flow" aria-label="Этапы расчёта">${[['inputs','1. Исходные'],['method','2. Метод и норма'],['result','3. Результат'],['request','4. Запрос / ТУ'],['note','5. Записка']].map(([key,title])=>'<button type="button" data-rso-section="'+key+'"'+(key==='request'&&stage54==='request'||key==='method'&&stage54==='calc'?' aria-current="step"':'')+'>'+title+'</button>').join('')}</nav></div>
 <section class="n62section" id="rsoInputs62">${sectionTitle(1,'Исходные данные','Автоданные и граница')}
 <div class="n62legend"><span>Автоданные · по выбранному контуру</span><span class="n62manual">Белые поля · ручной ввод</span></div>
 <div class="form2" id="rsoScope">${opts(p)}</div><div class="p23metrics n62auto" id="rsoBase"></div><div id="rsoSource"></div>
 <details id="rsoMeta"><summary>Реквизиты проекта и заявителя</summary><div class="form2">${E.meta.map(([k,l])=>field(p,k,l)).join('')}</div></details></section>
 <section id="n54Calc" class="n54stage n62section" ${stage54==='calc'?'':'hidden'}>${sectionTitle(2,'Метод, норматив и параметры','Ручной ввод')}<div class="n62reference"><b>Нормативная база:</b> ${esc(E.groups[kind].ref)}<br><small>Проверьте редакцию и применимость к границе. Укажите источник именно этого расчёта.</small></div><div class="form2">${field({...o,mode},'mode','Метод / источник расчёта','system',false,[['auto','Сценарная оценка'],['manual','По данным профильного расчёта'],...(kind==='water'?[['vk','По СП 30 · однородная жилая группа'],['mix56','По СП 30 · несколько групп на одном вводе']]:[]),...(kind==='tel'?[]:[['linked','Из подробной группы «Нагрузки»']]),['na','Не требуется']])}${mode==='linked'&&kind==='power'?field({...o,powerType:o.powerType||'elec'},'powerType','Состав нагрузки','system',false,[['elec','Жилой ввод'],['mixed','Жильё и один общественный ввод']]):''}${mode!=='na'&&kind==='water'?field(o,'hotScheme','Горячая вода','system',false,[['','Не выбрано'],['local','Местное приготовление (ИТП, котельная и т. п.)'],['central','Отдельный внешний ввод ГВС']]):''}${field(o,'basis','Основание расчёта / документ','system')}</div>
 ${kind==='power'?'<div class="rsoActions rsoElectric"><button type="button" data-rso-act="electric">Подробный расчёт электрики</button><span class="hint">Расчёт мощности по потребителям и оценка ТП. Итог в лист РСО автоматически не переносится.</span></div>':''}
 ${kind==='water'&&mode==='mix56'?mix56(o)+Profiles60.waterUI(o,{people:get().meta.find(x=>x[0]==='Жители по контуру')?.[1],region:state.opt.region}):kind==='water'&&mode!=='na'?ledger(o):''}
 ${['water','sewer'].includes(kind)?'<div class="rsoActions"><button type="button" data-rso-act="vk">ВК: корпуса, коммерция и вводы</button><span class="hint">Пик берите на нужной границе, не складывайте пики отдельных вводов.</span></div>':''}
 <details id="rsoParams" class="n62editable"><summary>Параметры выбранного метода</summary><p class="hint">Неизвестное оставьте пустым. Ноль вводите только при фактическом отсутствии расхода. Параметры точки, запроса и ТУ находятся на шаге 4.</p><div class="form2">${fields(o,mode)}</div></details>${extraForm56(o,mode)}${Thermal60.form(kind,o,mode,field)}${kind==='power'?'<div id="power60Detail"></div>':''}<div class="n62actionsline"><button type="button" data-rso-section="result">К результату →</button><button type="button" data-rso-stage="request">К запросу и ТУ →</button></div></section>
 <section id="rsoResult62" class="n62section">${sectionTitle(3,'Расчётные показатели','Автоматически · не редактируются')}<div id="rsoConcept63"></div><div id="rsoResultLine" class="n54values n62result"></div>${stage54==='request'?'<div class="n62formula"><b>Нормативная база:</b> '+esc(E.groups[kind].ref)+'</div>':''}<div id="rsoData"></div></section><section id="n54Request" class="n54stage n62section" ${stage54==='request'?'':'hidden'}>${sectionTitle(4,'Запрос и технические условия','Ручной ввод')}<div class="n54info">Укажите именно ту организацию, границу и режим, для которых подготовлен расчёт. Для сравнения перенесите из ТУ обе даты, организацию и точку дословно. Отдельно отметьте статус действия ТУ по документу. Выберите единицу и режим только при совпадении с документом. Срок проверяется по календарю устройства. Отметка специалиста не заменяет проверку подлинности ТУ.</div><div class="form2">${E.sourceFields.filter(([k])=>k!=='basis').map(([k,l])=>field(o,k,k==='tu'&&kind==='water'?'Лимит ХВС на вводе, м³/сут':l,'system',k==='tu',k==='tuStatus66'?[['','Не указан отдельно (прежняя запись; сверить)'],...Object.entries(E.tuStatuses66)]:k==='tuUnit66'||k==='tuRegime66'?[['','Не подтверждено'],...[...new Set([k==='tuUnit66'?E.units34[kind]:E.tuRegimes66[kind],'Другое',o[k]].filter(Boolean))].map(v=>[v,v])]:null)).join('')}</div>
 <div class="r34rso"><h4>Заявка: отдельно от расчётной потребности и ТУ</h4>
 <div class="form2">${field(o,'requested34','Запрашиваемая нагрузка · '+get().systems[kind].requestUnit,'system',true)}${field(o,'basis34','Основание запроса / значение и дата заявки','system')}${field(o,'check34','Кем и по чему проверено · дата и документ','system')}</div>
 <details id="r34checklist"><summary>Комплект заявки и формы РСО</summary><p>Это самоконтроль, не подтверждение комплектности от РСО. Состав приложений уточните у владельца сети.</p><div id="r34forms"></div><div class="form2 n62checks">${docChecks.map((t,i)=>'<label><input type="checkbox" data-rso-doc="'+i+'"'+(marked(o.docs34).includes(String(i))?' checked':'')+'> '+esc(t)+'</label>').join('')}</div></details>
 <div class="rsoActions"><button data-rso-act="review">Отметить сверку расчётной базы</button><strong id="r34rsoReview"></strong></div><p id="r34rsoMsg" role="status"></p></div></section>
 <section class="n62section n62notes" id="rsoNote62">${sectionTitle(5,'Расчётная записка и выгрузка','Текущий контур · текущий расчёт')}<p class="hint">Исходные данные, метод, подстановка, результат и условия проверки. Проект записки для ГИПа; не согласование РСО.</p><div class="rsoActions"><button data-rso-act="note56" class="primary">Расчётная записка DOCX</button><button data-rso-act="notePrint56">Записка PDF / печать</button><button data-rso-act="one">Excel по системе</button><button data-rso-act="all">Excel по всем контурам</button><button data-print="rso32">Печать / PDF по системе</button><button data-rso-act="detail">Подробные нагрузки</button></div></section>`;
}
function ledger(o){
 const rows=o.water34||[];
 return '<details id="r34water"'+(rows.length?' open':'')+'><summary>Группы коммерции, паркинга и других потребителей</summary><p class="hint">Вводите среднесуточные расходы. Если есть строки, берутся их суммы вместо общих полей «Прочая вода». Пиковые расходы на вводе считаются отдельно.</p><div>'+rows.map((r,i)=>{
  const input=(k,t,opts)=>field(r,k,t,'water34',k!=='name'&&!opts,opts).replace('data-id="'+k+'"','data-idx="'+i+'" data-id="'+k+'"');
  return '<div class="form2">'+input('k','Тип группы',E.waterGroups.map(k=>[k,E.waterNames[k]]))+input('name','Уникальное имя группы / объекта')+input('w','Общая вода, м³/сут')+input('h','В том числе ГВС, м³/сут')+'<button data-rso-act="waterRemove" data-idx="'+i+'">Убрать группу '+(i+1)+'</button></div>'
 }).join('')+'</div><button data-rso-act="waterAdd"'+(rows.length>=20?' disabled':'')+'>Добавить группу расхода</button></details>';
}
const mixKeys56=['k','name','source','U','Nt','Nc','Nh','dt','dc','dh','st','sc','sh','ht','hc','hh','qt','qc','qh'];
function mix56(o){
 const group=(g,i)=>'<section class="r56group"><div class="r56row">'+field(g,'k','Тип группы','mix56',false,[['','Не указано'],['housing','Жильё'],['commerce','Коммерция'],['parking','Паркинг'],['other','Прочие']]).replace('data-id="k"','data-idx="'+i+'" data-id="k"')+field(g,'name','Наименование группы','mix56').replace('data-id="name"','data-idx="'+i+'" data-id="name"')+field(g,'source','Норма, таблица, документ','mix56').replace('data-id="source"','data-idx="'+i+'" data-id="source"')+field(g,'U','Число потребителей U','mix56',true).replace('data-id="U"','data-idx="'+i+'" data-id="U"')+'</div><div class="r56channels">'+[['t','Общая вода'],['c','ХВС'],['h','ГВС']].map(([k,l])=>'<div><b>'+l+'</b>'+[['N','Число приборов N'],['d','Сут. норма, л/потр.'],['s','q₀, л/с прибор'],['h','Макс. час, л/потр.'],['q','q₀hr, л/ч прибор']].map(([a,label])=>field(g,a+k,label,'mix56',true).replace('data-id="'+a+k+'"','data-idx="'+i+'" data-id="'+a+k+'"')).join('')+'</div>').join('')+'</div><button type="button" data-rso-act="mixRemove56" data-idx="'+i+'">Удалить группу</button></section>';
 return '<section class="r56box"><h4>Несколько групп на одной границе</h4><p>Заполните U, N и нормируемые расходы по А.2 СП 30 для общей, холодной и горячей воды. Если ГВС нет — явно укажите нули во всех её полях. Пиковые расходы вычисляются совместно, а не суммируются. Значения для разных вводов храните отдельно.</p><div class="r56row">'+field({...o,alphaMethod:o.alphaMethod||'upper'},'alphaMethod','Выбор α','system',false,[['upper','Верхний узел'],['linear','Интерполяция']])+field({...o,mixConfirmed56:o.mixStamp56===E.mixStamp(state,profile())?o.mixConfirmed56:''},'mixConfirmed56','Состав групп и исходные сверены','system',false,[['','Не подтверждено'],['yes','Да, один ввод; проверено специалистом']])+'</div><div>'+((o.water56||[]).map(group).join('')||'<p>Добавьте хотя бы одну группу.</p>')+'</div><div class="rsoActions"><button type="button" data-rso-act="mixAdd56" '+((o.water56||[]).length>=20?'disabled':'')+'>Добавить группу</button><button type="button" data-rso-act="mixHousing56" '+((o.water56||[]).length>=20?'disabled':'')+'>Добавить жильё из ТЭП</button></div><p class="hint">Для жилья с ваннами ≥1500 мм подставляется профиль из существующего расчёта СП 30; N заполняется по факту. При повторном добавлении берётся только остаток численности жилья, без дублирования. Прочие группы вводятся по их строкам норм. Для полива нужен отдельный совместный пик; здесь автоматически не назначается.</p></section>';
}
function extraForm56(o,mode){
 if(mode==='na')return '';if(kind==='gas'&&mode==='auto')return '<details><summary>Источник мощности котельной</summary><p>Если отопление газовое, тепловой ориентир из этого же контура можно принять как исходное допущение для предварительной оценки, подтвердив состав и покрытие нагрузки.</p><button type="button" data-rso-act="gasHeat56">Подставить оценку тепла из текущего контура</button><p id="gasHelp56" role="status"></p></details>';const entries=E.extra56?.[kind];if(!entries)return '';
 const opts={fireClass56:[['','Не подтвержден'],['f13','Ф1.3 · МКД']],optScheme56:[['','Не задана'],['central','Централизованная'],['hierarchical','Иерархическая']],heatCompat56:[['','Не подтверждена'],['yes','Режимы совместимы · подтверждено']]};
 const title={heat:'ОВ по объёму, климату и удельной характеристике',rain:'Отдельный кровельный водосбор',fire:'Оценка наружного ПТ по этажности и объёму',tel:'Отдельная оценка оптической магистрали'}[kind];
 const note={heat:'Предпроектная оценка по СП 50; вентиляция уже входит в удельную характеристику ОВ. Не складывайте с отдельной нагрузкой вентиляции. ГВС и её потери вводятся отдельно; не заявочная нагрузка.',rain:'Кровля по СП 30 отдельно от внешнего выпуска К2. Пики водосборов не суммируются автоматически.',fire:'Только один пожар для Ф1.3 по СП 8; строительный объём и этажность проверяет специалист. Не подменяет ВПВ/АУПТ.',tel:'Ёмкость магистрали не равна количеству абонентских точек. Схему и требования оператора подтвердить отдельно.'}[kind];
 return '<details id="rsoExtra56" '+(entries.some(([k])=>String(o[k]??'').trim())?'open':'')+'><summary>'+title+'</summary><p class="hint">'+note+'</p><div class="form2">'+entries.map(([k,l])=>field(o,k,l,'system',!k.includes('Ref56')&&!opts[k],opts[k]||null)).join('')+'</div>'+(kind!=='rain'?'<button type="button" data-rso-act="prefill56">Заполнить доступные данные из проекта</button>':'')+'<p id="prefillMsg56" role="status"></p>'+(kind==='heat'?'<button type="button" data-rso-act="heatRate56">Подобрать q по таблице 15 для МКД</button> <button type="button" data-rso-act="climateManual60">Очистить автоклимат для ручного ввода</button>':'')+'</details>';
}
const fieldKeys=(key,mode)=>({
 power:mode==='manual'?['p','pFire','pf','u']:mode==='linked'?['pFire','pf','u']:['pExtra'],
 water:mode==='mix56'?['irr']:['other','otherHot','irr',...(mode==='vk'?['nfix','nfixH']:[]),...(mode==='manual'?['res','hot','wh','ws','hHour','hSec','dayMax']:[])],
 sewer:mode==='manual'?['sd','ss']:mode==='linked'?[]:['loss','import'],
 heat:mode==='manual'?['heating','vent','dhw','heatOther']:mode==='linked'?[]:['heated','heatingRate','vent','dhw','heatOther'],
 rain:mode==='manual'?['rdesign']:mode==='linked'?[]:['rf','hard','psiH','psiS','rq'],
 fire:mode==='manual'?['out','duration','int','aup']:[],
 gas:mode==='manual'?['gdesign']:mode==='linked'?[]:['boiler','eta','hv','gasOther'],
 tel:['telPer','telOther','telReserve'],
})[key];
function fields(o,mode){
 const specialized=mode==='vk'?field(o,'homogeneous','Подтверждена одна жилая группа: ванны ≥ 1 500 мм с душем','system',false,[['','Не подтверждено'],['yes','Да, один ввод, состав подтверждён']])+field({...o,alphaMethod:o.alphaMethod||'upper'},'alphaMethod','Способ выбора α по Б.2','system',false,[['upper','Верхний узел'],['linear','Интерполяция']]):'';
 return specialized+
 (mode==='na'?'':E.defs[kind].filter(([k])=>fieldKeys(kind,mode).includes(k)&&!(kind==='water'&&o.water34?.length&&['other','otherHot'].includes(k))&&(!['nfixH','hHour','hSec'].includes(k)||o.hotScheme==='central')).map(([k,l])=>field(o,k,l,'system',true)).join(''))
}
function refresh(force=false, x=null){
 if(state!==watchedState||force||!$('rsoData')){
  watchedState=state;const meta=$('rsoMeta')?.open,params=$('rsoParams')?.open,checklist=$('r34checklist')?.open,ex=$('rsoExtra56')?.open;html();if(ex&&$('rsoExtra56'))$('rsoExtra56').open=true;$('rsoMeta').open=!!meta;$('rsoParams').open=!!params;$('r34checklist').open=!!checklist;
 if(kind==='water'&&profile().systems.water?.mode==='mix56')Profiles60.bindWater(root,writable().profiles[cfg().active].systems.water,{people:get().meta.find(x=>x[0]==='Жители по контуру')?.[1],region:state.opt.region},()=>{storeCurrent();refresh(true);root.querySelector('[data-p60-water]')?.setAttribute('open','')});
 if(kind==='power'&&$('power60Detail'))Power60.render($('power60Detail'),state,{save:v=>{Power60.validate(v);state.power60=v;storeCurrent();refresh(false)},transfer:(i,patch)=>{const c=writable();c.profiles[i].systems.power=patch;storeCurrent();refresh(true)}});
 }
 if(root.closest('[hidden]')&&!force)return;
 const p=profile(),passport=x||EngineeringUI.passportResult(),r=E.assess(state,p,passport),sys=r.systems[kind],c63=concept(state,p,passport);
 // Refresh only calculated outputs during typing; never replace the focused input.
 if(!root.contains(document.activeElement)&&$('rsoScope').innerHTML!==opts(p))$('rsoScope').innerHTML=opts(p);
 $('rsoBase').innerHTML=brief(r);
 const prev=$('rsoOverview')?.open;
 $('rsoSource').innerHTML=(r.issue?'<div class="flag">'+esc(r.issue)+'</div>':'')+
 (r.preview.length&&!c63?.eligible?'<details id="rsoOverview"'+(prev===true?' open':'')+'><summary>Предварительные нагрузки: только из сценария ЗУ</summary><p class="hint">'+esc(r.previewNote)+'</p>'+renderTable(prelim,r.preview,'Предварительные нагрузки из сценария ЗУ')+'</details>':'');
 $('rsoStatus').textContent=sys.status;$('r34rsoReview').textContent=sys.review;
 const source=forms(state,kind,sys.c);
 $('r34forms').innerHTML=source?'<p><a href="'+esc(source[1])+'" target="_blank" rel="noopener noreferrer">'+esc(source[0])+'</a></p>':'<p class="hint">Для этого ресурса адресная форма не задана. Уточните комплект у выбранной организации.</p>';
 const summary=Net54.row(kind,sys);
 $('rsoConcept63').innerHTML=c63?.eligible?Concept63UI.metric(c63.rows[kind],true)+
 '<div class="rsoActions"><button type="button" data-rso-act="overview">Уточнить исходные допущения · все сети</button></div>':conceptReason(c63);
 $('rsoResultLine').innerHTML=netValues(summary,!!c63?.eligible);
 $('rsoData').innerHTML=(sys.rows.length?renderTable(rowsFields,lines(sys),'Расчётные показатели сети'):'')+'<p class="hint">'+esc(summary.status)+' · Запас и дефицит показаны только после сверки расчётной базы и сопоставимости режима. '+esc(sys.check)+'</p>'+issues(sys.warnings);
}
const fmtMode={'mix56':'СП 30 · несколько групп','auto':'Сценарная оценка','manual':'По данным профильного расчёта','linked':'Связь с подробной нагрузкой','na':'Не требуется','vk':'СП 30 · однородная жилая группа'};
const optionsInReport=sys=>[['Режим',fmtMode[sys.c.mode||'auto']],...(sys.c.hotScheme?[['Схема ГВС',sys.c.hotScheme==='local'?'Местное приготовление':'Внешний ввод ГВС']]:[]),...(sys.c.mode==='vk'?[['Однородный профиль и общий ввод',sys.c.homogeneous==='yes'?'Подтверждено пользователем':'Не подтверждено'],['Подбор α',sys.c.alphaMethod==='linear'?'Интерполяция по Б.2':'Верхний узел']]:[]),...(sys.c.powerType?[['Граница электроснабжения',sys.c.powerType==='mixed'?'Смешанный ввод':'Жилой ввод']]:[])];
const audit34=sys=>[['Запрашиваемая нагрузка, '+sys.requestUnit+(sys.requestIssue89?' (ввод — не принято)':''),sys.c.requested34],['Основание запроса',sys.c.basis34],['Сверка расчётной базы',sys.review],['Запись о проверке',sys.c.check34],...(sys.c.transfer34?[['Источник мощности','Подробная электрика · перенос вручную'+(sys.transferStale?' · требует повторения':'')]]:[]),...(sys.c.transfer60?[['Источник мощности','Ведомость вводов и режимов 0.60 · '+sys.c.powerInput60+(sys.transferStale?' · требует повторения':'')]]:[])];
const activeInputs=(k,sys)=>sys.inputs.filter(([l])=>{
 const field=[...E.sourceFields,...E.defs[k]].find(x=>x[1]===l)?.[0], mode=sys.c.mode||'auto';
 if(mode==='na')return field==='basis';
 if(E.sourceFields.some(([a])=>a===field))return true;
 return (E.extra56?.[k]||[]).some(([x])=>x===field)||(E.extra60?.[k]||[]).some(([x])=>x===field)||field==='irrRef60'||(!field&&mode==='mix56')||fieldKeys(k,mode).includes(field)&&!(k==='water'&&sys.c.water34?.length&&['other','otherHot'].includes(field))&&(!['nfixH','hHour','hSec'].includes(field)||sys.c.hotScheme==='central')
}).map(([l,v])=>[l===E.sourceFields[3][1]?(k==='water'?'Лимит ХВС на вводе, м³/сут':l)+(sys.tuIssue66?' (ввод — не принято)':''):l,l==='Статус действия ТУ по документу'?E.tuStatusLabel66(sys.c):v]);
function sheets(s=state, only=null){
 const c=cfg(s),x=Engineering19.passport(s,s.gip?.normative?.quick||{});
 const selected=only?[[c.active,c.profiles[c.active]]]:c.profiles.map((p,i)=>[i,p]);
 // A concept estimate represents the entire ЖК, not each project-profile inlet.
 const conceptSheets=!only&&typeof Concept63Export!=='undefined'?Concept63Export.sheets(s,c.profiles[c.active],x):{};
 const hasConceptSheet=Object.keys(conceptSheets).length>0;
 const summary=[['Контур','Система','Статус','Потребность','Ед.','Показатель и тип','Запрос','Ед.','Лимит ТУ','Ед.','Запас / дефицит (после сверки)','Следующее действие']];
 const values=[['Контур','Система','Статус','Показатель','Ед.','Нагрузка','Лимит по ТУ','Запас (+) / дефицит (−)','Метод','Основание','Организация','Точка']];
 const inputs=[['Контур','Система','Поле','Значение','Ед.']], notes=[['Контур','Система','Проверка / ограничение']];
 for(const [i,p] of selected){
  const r=E.assess(s,p,x),name=(i+1)+' · '+(p.label||'Контур');
  inputs.push(...r.meta.map(([k,v,u])=>[name,'Проект',k,v,u]));
  if(r.issue)notes.push([name,'Проект',r.issue]);
  if(r.preview.length&&!only&&!hasConceptSheet){
   notes.push([name,'Сценарий из ЗУ',r.previewNote]);
   values.push(...r.preview.map(([l,u,v,m])=>[name,'Сценарий ЗУ','Оценка',l,u,v,null,null,m,'Только предварительно']))
  }
  for(const k of only?[only]:E.keys){
   const sys=r.systems[k],v=Net54.row(k,sys);
   summary.push([name,v.title,v.status,v.calc,v.calcUnit,[v.calcKind,v.calcLabel].filter(Boolean).join(' · '),v.request,v.requestUnit,v.limit,v.limitUnit,v.delta,v.missing.join('; ')]);
   if(sys.rows.length)values.push(...sys.rows.map(x=>[name,sys.title,sys.status,x.label,x.unit,x.value,x.limit,safeDelta(k,sys,x),x.formula,x.kind,sys.c.org,sys.c.point]));
   else values.push([name,sys.title,sys.status]);
   inputs.push(...[...optionsInReport(sys),...activeInputs(k,sys),...audit34(sys),...docs34(s,k,sys)].map(([l,v])=>[name,sys.title,l,v]));
   notes.push([name,sys.title,sys.ref],[name,sys.title,sys.check],...sys.warnings.map(w=>[name,sys.title,w]));
  }
 }
 return {'РСО · сводка':summary,'РСО · нагрузки':values,'РСО · исходные данные':inputs,'РСО · проверки':notes,...conceptSheets}
}
function paper(){
 const r=get(),sys=r.systems[kind];
 return '<div class="paperHead"><b>НОВЫЙ ГОРОД / ИНЖЕНЕРНЫЕ НАГРУЗКИ</b><span>ТЭП '+E.VERSION+'</span></div><h1>'+esc(sys.title)+'</h1><p class="paperNote">'+esc(E.STATE)+'</p><p><b>'+esc(sys.status)+'</b></p>'+
 renderTable(reportMeta,r.meta.filter(x=>x[1]!=null&&x[1]!==''))+'<h2>Расчётные показатели</h2><p>'+esc(Net54.row(kind,sys).status)+' · Запас и дефицит показаны после сверки расчётной базы.</p>'+renderTable(rowsFields,lines(sys))+
 '<h2>Основание и параметры расчёта</h2><p>'+esc(sys.ref)+'</p>'+renderTable(['Параметр','Значение'],[...optionsInReport(sys),...activeInputs(kind,sys),...audit34(sys),...docs34(state,kind,sys)])+'<h2>Проверить перед согласованием</h2><p>'+esc(sys.check)+'</p>'+issues([...(r.issue?[r.issue]:[]),...sys.warnings])+
 '<p>Расчётный лист не заменяет заявление, приложения и формы выбранной организации. Доступность ресурса и точки подключения подтверждает РСО.</p>';
}
function jump(system,step,index){
 if(index!==undefined){
  const c=cfg();
  if(!Number.isInteger(index)||index<0||index>=c.profiles.length)throw Error('Расчётный контур изменился. Вернитесь к списку уточнений.');
  if(c.active!==index){writable().active=index;storeCurrent();}
 }
 if(!system&&!step){Studio.go('eng');return;}
 if(E.keys.includes(system))kind=system;stage54=step==='request'?'request':'calc';
 AuditUI.go('gipeng');refresh(true);if(stage54==='calc')$('rsoParams').open=true;root.scrollIntoView({block:'start'});
 if(system)root.querySelector('[data-rso-tab][aria-pressed="true"]')?.focus({preventScroll:true});if(step==='note'||step==='request')$(step==='note'?'rsoNote62':'n54Request')?.scrollIntoView({block:'start'});
}
// Do not persist an invalid draft or turn a decimal point count into its previous
// integer prefix. Retain the previous saved value as history and invalidate its review.
function countInput89(t,target,k){
 const invalid=E.count89(kind,k)&&t.value.trim()!==''&&E.loadValue89(kind,k,t.value)==null;
 let note=t.parentElement.querySelector('[data-count-error89]');
 if(invalid){
  const msg='Нужно целое неотрицательное число точек. Ввод не сохранён; ранее сохранённое значение: '+(String(target[k]??'').trim()||'нет данных')+'.';
  t.setCustomValidity(msg);t.setAttribute('aria-invalid','true');
  if(!note){note=document.createElement('small');note.dataset.countError89='';note.setAttribute('role','alert');note.id='rsoCountError89-'+k;t.parentElement.append(note);t.setAttribute('aria-describedby',note.id);}
  note.textContent=msg;delete target.stamp34;
  storeCurrent();refresh(false);return false;
 }
 t.setCustomValidity('');t.removeAttribute('aria-invalid');
 if(note){note.remove();t.removeAttribute('aria-describedby');}
 return true;
}
function resetTUStatus89(target,k,previous,next){
 if(previous===next||!['tu','tuRef','org','point',...E.tuFields66.map(([f])=>f)].includes(k))return;
 target.tuStatus66='unknown';
 const field=root.querySelector('[data-rso="system"][data-id="tuStatus66"]');
 if(field)field.value='unknown';
}
root.addEventListener('input',ev=>{
 const t=ev.target,a=t.dataset.rso,k=t.dataset.id;
 if(t.tagName==='SELECT'||!a||!k)return;
 const c=writable(),p=c.profiles[c.active],target=a==='profile'?p:a==='mix56'?p.systems.water?.water56?.[+t.dataset.idx]:a==='water34'?p.systems.water?.water34?.[+t.dataset.idx]:(p.systems[kind]??={});
 if(!target)return;if(a==='system'&&!countInput89(t,target,k))return;if(a==='mix56'){delete p.systems.water.mixConfirmed56;delete p.systems.water.mixStamp56;const m=root.querySelector('[data-id="mixConfirmed56"]');if(m)m.value='';}const previous=target[k];if(a==='system')resetTUStatus89(target,k,previous,t.value);if(a==='water34'&&k==='name')target[k]=t.value.slice(0,150);else target[k]=t.value;if(a==='mix56'){Profiles60.onGroupEdit(target,k,previous);for(const field of ['source','ht','hc','hh'])if(field!==k){const input=root.querySelector('[data-rso="mix56"][data-idx="'+t.dataset.idx+'"][data-id="'+field+'"]');if(input)input.value=target[field]??'';}}if(kind==='power'&&a==='system'&&['p','pFire','pf','u'].includes(k)){delete target.transfer34;delete target.transfer60;delete target.powerInput60;}if(kind==='water'&&a==='system'&&k==='irr')delete target.irrRef60;if(kind==='heat'&&a==='system'&&['heatRate56','heatRateRef56'].includes(k))delete target.heatRateStamp60;if(kind==='gas'&&a==='system'&&k==='boiler')delete target.gasHeatStamp56;if(a==='profile'&&['cad','address','label','checker','customer'].includes(k)&&previous!==t.value){for(const sys of Object.values(p.systems)){delete sys.docs34;}root.querySelectorAll('[data-rso-doc]').forEach(x=>x.checked=false);}if(a==='system'&&k==='check34')delete target.stamp34;if(a==='system'&&kind==='water'&&target.mode==='mix56'&&['irr','hotScheme','alphaMethod'].includes(k)){delete target.mixConfirmed56;const v=root.querySelector('[data-id="mixConfirmed56"]');if(v)v.value='';}if(a==='system'&&['org','point'].includes(k)){delete target.docs34;root.querySelectorAll('[data-rso-doc]').forEach(x=>x.checked=false);}storeCurrent();
 if(k==='label'){const o=root.querySelector('[data-rso="active"]').selectedOptions[0];o.textContent=t.value||('Контур '+(c.active+1))}
 refresh(false)
});
root.addEventListener('change',ev=>{
 const t=ev.target,a=t.dataset.rso,k=t.dataset.id;
 if(t.dataset.rsoDoc!=null){const c=writable(),o=c.profiles[c.active].systems[kind]??={};o.docs34=[...root.querySelectorAll('[data-rso-doc]:checked')].map(e=>e.dataset.rsoDoc).join(',');storeCurrent();refresh();return;}
 if(t.tagName!=='SELECT'||!a)return;
 const c=writable(),p=c.profiles[c.active];
 if(a==='active')c.active=Number(t.value);
 else if(a==='mix56'){const r=p.systems.water?.water56?.[+t.dataset.idx];if(r&&['','housing','commerce','parking','other'].includes(t.value)){const previous=r[k];r[k]=t.value;Profiles60.onGroupEdit(r,k,previous);delete p.systems.water.mixConfirmed56;delete p.systems.water.mixStamp56;}}
 else if(a==='water34'){const r=p.systems.water?.water34?.[+t.dataset.idx];if(r&&E.waterGroups.includes(t.value))r[k]=t.value;}
 else {const obj=a==='profile'?p:(p.systems[kind]??={});if(a==='system')resetTUStatus89(obj,k,obj[k],t.value);obj[k]=t.value;if(a==='system'&&k==='mode'){delete obj.transfer34;delete obj.transfer60;delete obj.powerInput60;}if(a==='system'&&kind==='water'&&k==='mixConfirmed56'){if(t.value==='yes')obj.mixStamp56=E.mixStamp(state,p);else delete obj.mixStamp56;}if(a==='system'&&kind==='water'&&['mode','hotScheme','alphaMethod'].includes(k)){delete obj.mixConfirmed56;delete obj.mixStamp56;}}
 storeCurrent();refresh(true);
 if(k==='mode')$('rsoParams').open=true
});
root.addEventListener('click',ev=>{
 const b=ev.target.closest('button');if(!b)return;
 if(b.dataset.rsoSection){const target=b.dataset.rsoSection,anchors={inputs:'rsoInputs62',method:'n54Calc',result:'rsoResult62',request:'n54Request',note:'rsoNote62'};if(!anchors[target])return;const next=target==='method'||target==='inputs'?'calc':target==='request'?'request':stage54;if(next!==stage54){stage54=next;refresh(true);}if(target==='method')$('rsoParams').open=true;$(anchors[target])?.scrollIntoView({block:'start'});return}
 if(b.dataset.rsoStage){stage54=b.dataset.rsoStage;refresh(true);if(stage54==='calc')$('rsoParams').open=true;$(stage54==='calc'?'n54Calc':'n54Request')?.scrollIntoView({block:'start'});return}
 if(b.dataset.rsoTab){kind=b.dataset.rsoTab;refresh(true);root.querySelector('[data-rso-tab][aria-pressed="true"]')?.focus();return}
 switch(b.dataset.rsoAct){
  case 'overview':Studio.go('eng');break;
  case 'add':{const c=writable();if(c.profiles.length>=30)return;c.profiles.push(E.empty('Контур '+(c.profiles.length+1)));c.active=c.profiles.length-1;storeCurrent();refresh(true);$('rsoMeta').open=true;break}
  case 'remove':{const c=writable();if(c.profiles.length<2||!confirm('Удалить расчётный контур «'+(profile().label||'без названия')+'»?'))return;c.profiles.splice(c.active,1);c.active=Math.max(0,c.active-1);storeCurrent();refresh(true);break}
  case 'one':AuditUI.download(NGExcel.write(sheets(state,kind)),'РСО — '+E.groups[kind].short+' — '+E.VERSION+'.xlsx');break;
  case 'all':{
   const c=writable();storeCurrent();AuditUI.download(NGExcel.write({'Полные данные':NGSnapshot.rows([{id:'current',variant:'Текущий',snapshot:state}]),...sheets()}),'Нагрузки РСО — '+E.VERSION+'.xlsx');break
  }
  case 'waterAdd':{const c=writable(),o=c.profiles[c.active].systems.water??={},rows=o.water34??=[];if(rows.length<20)rows.push({k:'commerce',name:'',w:'',h:''});storeCurrent();refresh(true);$('r34water').open=true;break}
  case 'waterRemove':{const c=writable(),o=c.profiles[c.active].systems.water,rows=o?.water34;if(!rows?.[+b.dataset.idx]||!confirm('Убрать группу из водного баланса? Если групп больше нет, снова действуют общие поля «Прочая вода».'))return;rows.splice(+b.dataset.idx,1);storeCurrent();refresh(true);$('r34water').open=true;break}
  case 'mixAdd56':case 'mixHousing56':{const c=writable(),o=c.profiles[c.active].systems.water??={},rows=o.water56??=[];if(rows.length>=20)return;const g=Object.fromEntries(mixKeys56.map(k=>[k,'']));if(b.dataset.rsoAct==='mixHousing56'){const U=get().meta.find(x=>x[0]==='Жители по контуру')?.[1],rest=Number.isInteger(U)?U-rows.filter(r=>r.k==='housing').reduce((n,r)=>n+(Number(r.U)||0),0):null;Object.assign(g,{k:'housing',name:'Жильё '+(rows.length+1),source:'СП 30 А.2 · ванны ≥1500 мм с душем; применимость сверить',U:Number.isInteger(rest)&&rest>0?rest:'',dt:180,dc:110,dh:70,st:.3,sc:.2,sh:.2,ht:11.6,hc:5.1,hh:6.5,qt:300,qc:200,qh:200})}rows.push(g);delete o.mixConfirmed56;storeCurrent();refresh(true);break;}
  case 'mixRemove56':{const o=writable().profiles[cfg().active].systems.water,rows=o?.water56;if(rows?.[+b.dataset.idx]&&confirm('Удалить группу водопотребителей?')){rows.splice(+b.dataset.idx,1);delete o.mixConfirmed56;storeCurrent();refresh(true)}break;}
  case 'heatRate56':{const c=writable(),p=c.profiles[c.active],o=p.systems.heat??={};if(E.heatClimateStale(state,p,o)){alert('Сначала обновите климатические значения из паспорта.');break;}const v=Heat56.rateTable15({type:1,floors:o.heatFloors56,gsop:o.heatGsop56,gsopRef:o.heatGsopRef56});if(v.rate==null){alert('Нужны этажность однородного МКД, ГСОП и его источник.');break;}if(!confirm('Применить строку МКД таблицы 15 СП 50 к данному отопляемому корпусу? Это ориентир ОВ, не нормативная пиковая мощность.'))break;o.heatRate56=v.rate;o.heatRateRef56=v.rateRef;o.heatRateStamp60=E.heatRateStamp(state,p,o);storeCurrent();refresh(true);break;}
  case 'climateManual60':{const p=writable().profiles[cfg().active],o=p.systems.heat??={};if(!confirm('Очистить поля, заполненные из климатического паспорта, для нового ручного ввода? Остальные исходные значения сохранятся.'))break;const own=String(o.heatClimateOwned60||'');if(own.includes('out')||/СП 131[^]*сверить применимость/i.test(o.heatClimRef56||'')){delete o.heatTe56;delete o.heatClimRef56;}if(own.includes('gsop')||/СП 131[^]*по введ[её]нной tв/i.test(o.heatGsopRef56||'')){delete o.heatGsop56;delete o.heatGsopRef56;}delete o.heatClimateOwned60;delete o.heatClimateStamp60;if(o.heatRateStamp60||/табл\. 15, строка/i.test(o.heatRateRef56||'')){delete o.heatRate56;delete o.heatRateRef56;delete o.heatRateStamp60;}storeCurrent();refresh(true);break;}
  case 'gasHeat56':{const c=writable(),p=c.profiles[c.active],o=p.systems.gas??={},sys=get().systems.heat,v=sys.transferStale||sys.review?.startsWith('Основание изменилось')?null:sys.rows.find(r=>r.label==='Совместный ориентир ОВ + ГВС + потери ГВС')?.value??sys.main?.value;if(!Number.isFinite(v)||v<=0){$('gasHelp56').textContent='Нет полной тепловой оценки этого контура. Сначала уточните ОВ, ГВС и потери.';break;}if(!confirm('Использовать '+format(v)+' кВт как условную полезную нагрузку газовой котельной? Только если эта котельная покрывает указанный режим и состав потребителей.'))break;o.boiler=v;o.gasHeatStamp56=E.gasHeatStamp(p,sys);storeCurrent();refresh(true);$('gasHelp56')?.closest('details')?.setAttribute('open','');if($('gasHelp56'))$('gasHelp56').textContent='Подставлено как допущение, КПД и газовые приборы уточнить.';break;}
  case 'prefill56':{const c=writable(),p=c.profiles[c.active],o=p.systems[kind]??={},x=EngineeringUI.passportResult(),r=get(),meta=k=>r.meta.find(v=>v[0]===k)?.[1];let filled=0;const set=(k,v)=>{if(!String(o[k]??'').trim()&&v!=null&&v!==''){o[k]=v;filled++}};if(kind==='heat'){const cl=Profiles60.climate(state.opt.region,{inside:o.heatTi56,period:8}),old=String(o.heatClimateOwned60||''),outOwned=old.includes('out')||/СП 131[^]*сверить применимость/i.test(o.heatClimRef56||''),gsOwned=old.includes('gsop')||/СП 131[^]*по введ[её]нной tв/i.test(o.heatGsopRef56||'');if(cl.station){const owners=[];if(outOwned||(!String(o.heatTe56??'').trim()&&!String(o.heatClimRef56??'').trim())){o.heatTe56=cl.tB;o.heatClimRef56=cl.source+' · '+cl.station+' · сверить применимость';owners.push('out');filled+=2}if(gsOwned||(!String(o.heatGsop56??'').trim()&&!String(o.heatGsopRef56??'').trim()&&Number.isFinite(cl.gsop))){o.heatGsop56=cl.gsop??'';o.heatGsopRef56=Number.isFinite(cl.gsop)?cl.source+' · '+cl.station+'; по введенной tв, период ≤8 °C · проверить':'';owners.push('gsop');filled+=2}if(owners.length){o.heatClimateOwned60=owners.join('|');o.heatClimateStamp60=E.heatClimateStamp(state,p,o)}}if(p.scope==='project'&&x.mode==='tep'&&state.houses.length===1)set('heatFloors56',state.houses[0].floors);}if(kind==='tel'&&o.optScheme56==='central')set('optBase56',meta('Квартиры по контуру'));if(kind==='fire'){const group=p.scope==='detail'?(state.gip?.normative?.entries||[]).find(e=>e.name===p.detail):null;if(group){set('fireFloors56',group.fireFloors);set('fireVol56',group.fireVolume)}}storeCurrent();refresh(true);if($('rsoExtra56'))$('rsoExtra56').open=true;if($('prefillMsg56'))$('prefillMsg56').textContent=filled?'Заполнено полей: '+filled+'. Сверьте применимость и границу.':'Нет дополнительных однозначных исходных данных; заполните вручную.';break;}
  case 'note56':case 'notePrint56':{const sys=get().systems[kind],note=Note56.build(get(),kind,{version:E.VERSION,generatedAt:new Date().toLocaleDateString('ru-RU'),inputs:[...optionsInReport(sys),...activeInputs(kind,sys),...audit34(sys),...docs34(state,kind,sys)]});if(b.dataset.rsoAct==='note56')AuditUI.download(Note56.docx(note),Note56.filename(note));else Studio.paper(Note56.html(note),'@page{size:auto;margin:12mm 0}');break;}
  case 'vk':Studio.go('vk31');break;
  case 'review':{
   const sys=get().systems[kind],o=profile().systems[kind],msg=$('r34rsoMsg');
   if(o&&(sys.requestIssue89||sys.tuIssue66||root.querySelector('[data-rso="system"][aria-invalid="true"]'))){delete o.stamp34;storeCurrent();refresh(false);msg.textContent=sys.requestIssue89||sys.tuIssue66||'Исправьте количество точек перед сверкой.';break}
   if(!o||sys.status!=='Расчётный лист для проверки ГИПом'||sys.transferStale||!E.filled66(o.check34)||(sys.requested!=null&&!E.filled66(o.basis34))){msg.textContent='Нужны полный расчётный лист, граница, актуальный источник и запись о сверке. Для указанного запроса нужно обоснование.';break}
   o.stamp34=sys.checkStamp;storeCurrent();refresh();msg.textContent='Сохранено. Это не согласование РСО.';break
  }
  case 'electric':AuditUI.go('electric');$('elRsoBack').focus({preventScroll:true});break;
  case 'detail':$('eng19')?.closest('details')?.setAttribute('open','');$('eng21Advanced').open=true;$('eng21Advanced').scrollIntoView();break;
 }
});
document.addEventListener('click',ev=>{const open=ev.target.closest('[data-rso-open]');if(open)jump(open.dataset.rsoOpen,open.dataset.rsoStep)});
$('eng22Fields').insertAdjacentHTML('beforebegin','<div class="rsoActions"><button data-rso-open>К обзору сетей</button></div>');
$('guide')?.insertAdjacentHTML('afterbegin','<button data-rso-open>Нагрузки РСО</button>');
function transferPower(){
 const msg=$('elRsoMsg'),p=profile(),o=p.systems.power,n=state.electric,z=n?ElectricEngine.calculate(n):null;
 if(!z||z.errors.length||!Number.isFinite(z.result?.net)||z.result.net<0||Review34.stamp(n)===Review34.stamp(ElectricEngine.preset())){msg.textContent='Нужен заполненный расчёт вашего объекта без ошибок, не учебный пример.';return}
 if(!o||![o.org,o.point].every(v=>String(v||'').trim())){msg.textContent='Сначала укажите организацию и точку в активном контуре электроснабжения.';return}
 if(!confirm('Перенести '+format(z.result.net,6)+' кВт в «'+p.label+'», точка «'+o.point+'»? '+(o.p!=null&&String(o.p).trim()?'Текущая мощность в листе будет заменена. ':'')+'Подтвердите совпадение состава потребителей. Реквизиты и лимит ТУ не изменятся.'))return;
 o.mode='manual';o.p=z.result.net;delete o.transfer60;delete o.powerInput60;o.transfer34=Review34.stamp([n,p.label,p.scope,p.detail,p.cad,p.address,o.org,o.point,o.p]);storeCurrent();jump('power');$('r34rsoMsg').textContent='Активная нагрузка перенесена. Проверьте основание и расчётный контур.'
}
function overview(app){
 const c=cfg(),p=profile(),x=EngineeringUI.passportResult(),r=E.assess(state,p,x),v=Net54.fromAssessment(r),F=Executive42.fmt,c63=concept(state,p,x);
 const button=(k,label,step='calc')=>'<button type="button" data-rso-open="'+esc(k)+'" data-rso-step="'+step+'">'+esc(label)+'</button>';
 const count=t=>v.rows.filter(y=>y.tone===t).length;
 const card=y=>'<article class="n54card" data-net54="'+esc(y.key)+'"><header><h3>'+esc(y.title)+'</h3><span class="n54badge '+esc(y.tone)+'">'+esc(c63?.eligible&&y.status==='Нет расчётных данных'?'Ввод не рассчитан':y.status)+'</span></header>'+
 (c63?.eligible?Concept63UI.metric(c63.rows[y.key]):'')+'<div class="n54values">'+netValues(y,!!c63?.eligible)+'</div>'+
 (y.delta!=null?'<p><b>'+esc(y.delta<0?'Дефицит: ':'Резерв: ')+esc(F(Math.abs(y.delta),y.limitUnit))+'</b> · лимит минус расчётная потребность на сопоставимой границе</p>':'')+
 (y.supplement56?.length?'<div class="n54info">'+y.supplement56.map(r=>'<p><b>'+esc(r.label)+':</b> '+esc(F(r.value,r.unit))+'</p>').join('')+'<small>Отдельные показатели; не заявочная нагрузка.</small></div>':'')+(y.missing.length?'<p class="n54hint"><b>Следующий шаг:</b> '+esc(y.missing[0])+(y.missing.length>1?' · ещё '+(y.missing.length-1):'')+'</p>':'')+
 '<details><summary>Основание и проверки</summary><p class="n54source">'+esc(y.formula||'Нет вычисленного показателя на выбранной границе.')+'</p><p>'+esc(y.rawStatus)+' · '+esc(y.review)+'</p><p>'+esc([y.org,y.point,y.limitRef].filter(Boolean).join(' · ')||'Точка и документ ТУ не указаны')+'</p><p>'+esc(y.ref)+'</p>'+(y.notes?'<p>'+esc(y.notes)+'</p>':'')+issues([...new Set([...y.missing,...y.warnings])])+'</details><div class="n54actions">'+button(y.key,'Расчёт')+button(y.key,'Запрос / ТУ','request')+button(y.key,'Записка','note')+'</div></article>';
 app.innerHTML='<div class="n54" id="net54"><div class="n54head"><h1>Инженерные сети</h1><p class="n54hint">Потребность → Запрос → ТУ. Разные вводы и пики не суммируются.</p><div class="n54toolbar"><label>Расчётный контур<select id="n54Profile">'+c.profiles.map((x,i)=>'<option value="'+i+'" '+(i===c.active?'selected':'')+'>'+esc(x.label||('Контур '+(i+1)))+'</option>').join('')+'</select></label><button type="button" id="n54Add" '+(c.profiles.length>=30?'disabled':'')+'>Добавить этап / ввод</button><button type="button" id="n54Export">Excel по всем контурам</button></div><p class="n54hint">Основа: '+esc(v.base||'Не указана')+(v.issue?' · '+esc(v.issue):'')+'</p><div class="n54stats">'+[['Риск / дефицит',count('risk')],['Нужно уточнить',count('wait')],['Расчёт и запрос сверены',count('record')],['Не требуется',count('na')]].map(([l,n])=>'<div><strong>'+n+'</strong><span>'+esc(l)+'</span></div>').join('')+'</div><details><summary>Все переданные ТЭП · автоматически</summary><div class="p23metrics">'+brief(r)+'</div><p>Изменяйте проектные показатели в разделе ТЭП, а не дублируйте в этой форме.</p><button type="button" data-act="go-calc">К ТЭП →</button></details><p class="n54hint">«—» — нет данных, не ноль. Частичная оценка и сверка не означают согласование РСО.</p></div>'+Input60.view(state,true,{inNetworks:true})+Profiles60.climateUI(state.opt.region,p.systems.heat?.heatTi56??state.gip?.normative?.quick?.tInside)+(c63?.eligible?Concept63UI.form(c63):conceptReason(c63))+'<div class="n54grid">'+v.rows.map(card).join('')+'</div>'+(v.preview.length&&!c63?.eligible?'<details class="n54panel n54details"><summary>Дополнительная оценка из концепции ЗУ</summary><p>'+esc(v.previewNote||'Предварительная оценка')+'</p>'+renderTable(prelim,v.preview)+'</details>':'')+'<section class="n54panel"><div class="n54actions"><button data-act="go-home">← Решение по участку</button><button data-act="go-ready53">Готовность к проверке →</button></div></section><details class="n54panel n54details"><summary>Ведомость нагрузок по вводам, корпусам и очередям</summary><div id="power60Overview"></div></details><div id="package60Host"></div></div>';
 Input60.bind(app,()=>state,next=>{NGSnapshot.validate(next);state=next;render();storeCurrent();overview(app)});
 if(c63?.eligible)Concept63UI.bind(app,()=>state,()=>profile(),()=>EngineeringUI.passportResult(),next=>{NGSnapshot.validate(next);state=next;render();storeCurrent();overview(app);const details=app.querySelector('#concept63Settings'),msg=app.querySelector('#concept63status');if(details)details.open=true;if(msg)msg.textContent='Допущения сохранены. Оценки пересчитаны; расчётные листы, заявка и ТУ не изменены.'});
 if(app.querySelector('#package60Host'))Package60.mount(app.querySelector('#package60Host'),{read:()=>state,download:AuditUI.download});
 if(app.querySelector('#power60Overview'))Power60.render(app.querySelector('#power60Overview'),state,{save:cfg60=>{Power60.validate(cfg60);state.power60=cfg60;storeCurrent();const a=Net54.fromAssessment(get());app.querySelector('.n54grid').innerHTML=a.rows.map(card).join('');app.querySelector('.n54stats').innerHTML=[['Риск / дефицит','risk'],['Нужно уточнить','wait'],['Расчёт и запрос сверены','record'],['Не требуется','na']].map(([l,t])=>'<div><strong>'+a.rows.filter(x=>x.tone===t).length+'</strong><span>'+esc(l)+'</span></div>').join('');},transfer:(i,patch)=>{writable().profiles[i].systems.power=patch;storeCurrent();overview(app)}});
 app.querySelector('#n54Profile').onchange=e=>{const n=Number(e.target.value),c=writable();if(Number.isInteger(n)&&n>=0&&n<c.profiles.length){c.active=n;storeCurrent();overview(app)}};
 app.querySelector('#n54Add').onclick=()=>{const c=writable();if(c.profiles.length>=30)return;c.profiles.push(E.empty('Контур '+(c.profiles.length+1)));c.active=c.profiles.length-1;storeCurrent();jump('power','request');$('rsoMeta').open=true;};
 app.querySelector('#n54Export').onclick=()=>AuditUI.download(NGExcel.write({'Полные данные':NGSnapshot.rows([{id:'current',variant:'Текущий',snapshot:state}]),...sheets()}),'Нагрузки РСО — '+E.VERSION+'.xlsx');
}
window.RSOUI={refresh,sheets,paper,jump,transferPower,overview,noteFor60:(s,k,sys)=>[...optionsInReport(sys),...activeInputs(k,sys),...audit34(sys),...docs34(s,k,sys)]};
refresh(true);
})();
