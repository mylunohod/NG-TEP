/* Dashboard projection of the existing read-only Work79Engine. No independent calculations or storage. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Work79=api})(globalThis,function(root){
'use strict';
const H=v=>String(v??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const labels=Object.freeze({red:'Нужно',yellow:'Предварительно',green:'Проверено'});
const status=x=>Object.hasOwn(labels,x)?x:'yellow';
const badge=x=>'<span class="w79status w79-'+status(x)+'" data-work79-status="'+status(x)+'"><i aria-hidden="true"></i>'+labels[status(x)]+'</span>';
const dot=x=>'<span class="w79dot w79-'+status(x)+'" data-work79-status="'+status(x)+'" title="'+H(labels[status(x)])+'" aria-hidden="true"></span><span class="w79sr">'+H(labels[status(x)])+'</span>';
const N=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}),C=new Intl.NumberFormat('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2});
const finite=Number.isFinite;
const value=(v,u='')=>v===null||v===undefined||v===''||typeof v==='number'&&!finite(v)?'—':H(typeof v==='number'?N.format(v):v)+(u?' '+H(u):'');
const attr=(k,v)=>v===undefined||v===null||v===''?'':' '+k+'="'+H(v)+'"';
const allowed=/^(?:go-[a-zA-Z0-9]+|pro-go-[a-zA-Z0-9]+|edit|new|norm72-edit|lock71-edit|w71-task|w64-input|w64-concept|q55case[012]|passport64|report65gip|one)$/;
function action(a,label,cls='w79link',id=''){
 const k=typeof a==='string'?a:a?.action;
 if(typeof k!=='string'||!allowed.test(k))return '';
 return '<button type="button" class="'+H(cls)+'" data-act="'+H(k)+'"'+attr('id',id)+attr('data-task71',a?.task71)+attr('data-pro-net',a?.proNet)+'>'+H(label||a?.actionLabel||'Уточнить')+'</button>';
}
const units=['м²','м³','кВт','м³/сут','чел.','м/м','мест','шт.','эт.','%','м²/м²'];
function metric(r,extra=''){
 const x=r?.value,coef=r?.id==='kpd'||r?.id==='limit:kpd',u=coef?'':r?.unit||'',compact=finite(x)&&(String(N.format(x))+' '+u).length<=13;
 const explain=['kz','kpd','limit:kz','limit:kpd','sales','area','gfa','commercial','residentialGross','aboveLessCommercial'].includes(r?.id),hint=[r?.detail,r?.origin].filter(Boolean).join('\n'),help=explain&&hint?'<span class="w793hint" tabindex="0" role="note" title="'+H(hint)+'" aria-label="'+H(hint)+'">?</span>':'';
 return '<div class="w79metric" data-work79-metric="'+H(r?.id||'')+'"><dt>'+H(r?.label||'Показатель')+help+'</dt><dd data-work79-value><span class="'+(compact?'w79number':'')+'">'+(coef&&finite(x)?H(C.format(x)):value(x,u))+'</span>'+(r?.status==='red'||r?.status==='green'?dot(r.status):'')+(finite(r?.delta)?'<small class="w793difference">'+H((r.delta<0?'Превышение: ':'Запас: ')+C.format(Math.abs(r.delta))+(coef?'':' п. п.'))+'</small>':'')+((r?.id==='limit:kz'||r?.id==='limit:kpd')&&x==null?'<small class="w793missing">'+H(r?.missingLabel||'Нужен источник')+'</small>':'')+extra+'</dd></div>';
}
const netTitles={power:'Электроснабжение',water:'Водоснабжение',sewer:'Бытовые стоки',heat:'Теплоснабжение',rain:'Ливневая канализация',fire:'Пожаротушение',gas:'Газоснабжение',tel:'Связь'};
const metricIds=[['apartments','Квартиры'],['area','Площадь квартир'],['residentialGross','Общая площадь жилой части'],['aboveLessCommercial','Надземная площадь без коммерции'],['sales','Реализация жилья'],['gfa','Надземная площадь для КПЗ'],['commercial','Коммерция'],['population','Жители'],['floors','Этажность'],['kz','Кз'],['limit:kz','Предел Кз'],['kpd','КПЗ'],['limit:kpd','Предел КПЗ'],['need:parking','Парковки · потребность'],['need:green','Озеленение · потребность'],['need:kids','Детские площадки'],['need:sport','Спортивные площадки'],['need:school','Школа · потребность'],['need:doo','ДОО · потребность']];
function mapShape(g){
 if(!g?.available||!Array.isArray(g.polys)||!g.polys.length)return '';
 const polys=g.polys,points=polys.flat(2);
 if(points.length<3||points.length>2200||points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(finite)))return '';
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 if(maxX<=minX||maxY<=minY)return '';
 const scale=Math.min(292/(maxX-minX),148/(maxY-minY)),dx=(320-(maxX-minX)*scale)/2,dy=(176-(maxY-minY)*scale)/2;
 const xy=p=>[(dx+(p[0]-minX)*scale).toFixed(2),(dy+(maxY-p[1])*scale).toFixed(2)].join(' ');
 if(polys.some(poly=>!Array.isArray(poly)||poly.some(r=>!Array.isArray(r)||r.length<3)))return '';
 return '<svg viewBox="0 0 320 176" role="img" aria-label="Схема проверенного контура участка"><defs><pattern id="w79MapGrid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0V18" fill="none" stroke="#e8e5e1" stroke-width=".7"/></pattern></defs><rect width="320" height="176" fill="url(#w79MapGrid)"/>'+polys.map(poly=>'<path d="'+poly.map(r=>'M '+r.map(xy).join(' L ')+' Z').join(' ')+'" fill="#e2ece4" fill-rule="evenodd" stroke="#34664c" stroke-width="1.7" stroke-linejoin="round"/>').join('')+'</svg>';
}
function issue(i,engineer=false){
 return '<li data-work79-issue="'+H(i.id||'')+'"><div>'+dot(i.status)+'<b>'+H(i.label)+'</b>'+(i.detail?'<p>'+H(i.detail)+'</p>':'')+(engineer&&i.origin?'<small>'+H(i.origin)+'</small>':'')+'</div>'+action(i)+'</li>';
}
function scenario(s,budget){
 const available=s.available!==false&&!!s.action,selected=!!s.selected;
 return '<article class="w79scenario'+(selected?' selected':'')+'" data-work79-scenario="'+H(s.id||'')+'" data-work79-selected="'+selected+'"><div><b>'+H(s.label)+'</b>'+(!available?dot('red'):selected?'<span class="w79chosen">Выбран</span>':dot(s.status))+'</div>'+
 '<dl>'+((s.metrics||s.outputs||[]).slice(0,4).map(r=>'<div><dt>'+H(r.label)+'</dt><dd>'+value(r.value,r.unit)+'</dd></div>').join(''))+'</dl>'+
 (available&&finite(budget)?'<div class="e794casebudget"><span>Бюджет жилья · оценка</span><strong>'+value(budget,'₽')+'</strong></div>':'')+
 (!available?'<small>'+H(s.message||s.detail||'Нет допустимого варианта')+'</small>':selected?'':action(s,'Выбрать','w79case'))+'</article>';
}
function networkRow(r,k,engineer){
 const label=netTitles[k]||r?.label||'Сеть',d=r?.calc??r?.demand,req=r?.request??r?.requested,tu=r?.limit??r?.tu,calcUnit=r?.calcUnit||r?.unit,requestUnit=r?.requestUnit||r?.requestedUnit||r?.tuUnit||r?.unit,tuReceipt=r?.tuReceipt||'missing';
 const receiptLabels={received:'ТУ получены',missing:'ТУ не получены',review:'ТУ: требуется сверка',na:'ТУ не требуются'};
 const receipt=Object.hasOwn(receiptLabels,tuReceipt)?tuReceipt:'missing';
 return '<tr data-work79-network="'+H(k)+'"><th scope="row"><span>'+H(label)+'</span>'+(r?.label&&r.label!==label?'<small>'+H(r.label)+'</small>':'')+(r?.scope?'<small>'+H(r.scope)+'</small>':'')+'</th><td data-label="Расчётная потребность" data-work79-demand>'+value(d,calcUnit)+'</td><td data-label="Запрос в РСО" data-work79-request>'+value(req,requestUnit)+'</td><td data-label="Статус"><small class="w79-tu-receipt" data-work79-tu-receipt="'+H(receipt)+'">'+H(receiptLabels[receipt])+'</small>'+(r?.status?badge(r.status):'<small>—</small>')+(r?.na?'<small>Не требуется по основанию</small>':'')+((req!==null&&req!==undefined||tu!==null&&tu!==undefined)&&r?.comparable===false?'<small>Не сопоставлено</small>':'')+(r?.detail&&r.status==='red'?'<small>'+H(r.detail)+'</small>':'')+'</td>'+(engineer?'<td class="w79netDetails" data-label="Подробнее">'+action(r,'Расчёт →')+(r?.origin?'<details><summary>Источник</summary><p>'+H(r.origin)+'</p>'+H(r.detail||'')+'</details>':'')+'</td>':'')+'</tr>';
}
function quickMarkup(s,model,draft,cancel){
 const area=model.plot?.area??'',cad=model.plot?.cad||'';
 const profiles=root.Regional?.profiles||{};
 const opts=Object.entries(profiles).map(([id,p])=>'<option value="'+H(id)+'">'+H([p.region,p.city].filter(Boolean).join(' · ')||id)+'</option>').join('');
 return '<section class="w79quick" aria-labelledby="w79QuickTitle"><h2 id="w79QuickTitle">Начните анализ участка</h2>'+
 '<ol class="w792startSteps" aria-label="Три шага до предварительного результата"><li class="w792current" aria-current="step"><b>1</b><div><strong>Получить исходные</strong><small>Кадастровый номер или документы. Если их нет, достаточно площади и региона.</small></div></li><li><b>2</b><div><strong>Сверить сведения</strong><small>Подтвердите полученные значения, исправьте только расхождения.</small></div></li><li><b>3</b><div><strong>Сравнить варианты</strong><small>Три сценария ТЭП, основные ограничения и инженерные потребности.</small></div></li></ol>'+
 '<form id="work79QuickForm" data-work79-start><label>Кадастровый номер · если известен<input name="cad" type="text" value="'+H(cad)+'" autocomplete="off" placeholder="Например, 69:40:0000000:123"></label><label>Регион и муниципалитет<select name="region" aria-label="Регион и муниципалитет" required><option value="" selected disabled>Выберите муниципалитет</option>'+opts+'</select></label><label>Площадь ЗУ, м² · для ручного расчёта<input name="area" type="text" inputmode="decimal" autocomplete="off" value="'+H(area)+'" required placeholder="Например, 12000"></label><details class="w88optionalName"><summary>Дополнительно · название проекта</summary><label>Название проекта · необязательно<input name="name" type="text" maxlength="140" value="'+H(draft?'':s.opt?.name==='Новый ЖК'?'':s.opt?.name||'')+'" placeholder="Например, ЖК Северный"></label></details>'+
 '<div class="w79quickActions"><button class="w79primary" type="submit">Рассчитать по площади</button><button type="button" class="w79outline" data-work79-documents>По кадастру или документам →</button><button type="button" class="w79link" data-work79-wizard>Подробный ввод →</button>'+(draft&&cancel?'<button type="button" class="w79link" data-work79-cancel>Отменить новый проект</button>':'')+'</div></form><p id="work79QuickMessage" role="status" aria-live="polite"></p><p class="w79note">Для ручной предварительной оценки нужны муниципалитет и площадь. КН — если известен. Для ввода по документам площадь не требуется: подтвердите распознанные сведения. Предварительный расчёт не подтверждает градостроительную допустимость.</p></section>';
}
function balanceBrief(s){
 try{
  const b=root.Help76?.balanceModel?.(s);
  if(!b)return '';
  const label=b.conflicts?.length?'Конфликт источников':b.status==='fail'||finite(b.remaining)&&b.remaining<0?'Требуется корректировка':b.concept?'Сценарная оценка':b.complete?'Арифметический баланс':'Требуется сверка';
  return '<details class="w792balance"><summary>Баланс территории · '+H(label)+'</summary>'+root.Help76.renderBalance(b)+'</details>';
 }catch{return '<details class="w792balance"><summary>Баланс территории · требуется сверка</summary><p class="w79note">Расчёт недоступен. Проверьте исходные ТЭП.</p></details>';}
}
function economyBrief(s,m){
 const E=root.Economy75;let inv;try{inv=E?.investment(s)}catch{}
 const head='<section class="w792economy" aria-labelledby="w792EconomyTitle"><div class="w79sectionHead"><h2 id="w792EconomyTitle">Экономика участка</h2>'+action('go-economic','Экономические исходные →')+'</div>';
 if(!inv)return head+'<p class="w79note"><strong>Недостаточно данных.</strong> Расчёт недоступен. Проверьте исходные ТЭП и экономические параметры.</p></section>';
 if(inv.blocked)return head+'<p class="w79note"><strong>Недостаточно данных.</strong> Не определён сопоставимый сценарий ТЭП.</strong> '+H(inv.issues?.join('; ')||'')+'</p></section>';
 const lookup=k=>inv.rows.find(r=>r[0]===k)?.[1],items=inv.complete?[['Выручка','Выручка',lookup('Выручка'),'₽'],['Затраты','Полный бюджет',lookup('Полный бюджет'),'₽'],['Разница','Разница',lookup('Разница выручка − затраты'),'₽'],['Маржа','Маржа к выручке',lookup('Маржа к выручке'),'%']]:[
 ['Известная часть','Известная часть бюджета',inv.subtotal,'₽'],['Строительство жилья',!inv.housingIncluded?'Жильё · условная оценка':'Жильё по итоговой ставке',inv.housingEstimate??inv.housingBuild,'₽']];
 const rows=items.filter(x=>x[2]!=null);
 return head+'<p class="w79note"><strong>'+H((!inv.complete?'Недостаточно данных. ':'')+(!inv.complete&&finite(inv.housingEstimate)&&!inv.housingIncluded?'Неполный бюджет · условная оценка жилья':inv.budgetStatus))+'</strong> · '+H(inv.name||'Сценарий')+(inv.stale?' · требуется сверка ставок и ТЭП.':'')+'</p>'+
 (rows.length?'<dl class="w79metrics w792headlineMetrics">'+rows.map(([id,label,v,u])=>metric({id:'economy:'+id,label,value:v,unit:u})).join('')+'</dl>':'')+(finite(lookup('Предельная цена земли'))?'<p class="w79note">Предельная цена земли: <strong>'+value(lookup('Предельная цена земли'),'₽')+'</strong></p>':'')+
 (finite(inv.rate)&&finite(inv.quantities?.housing)?'<p class="w79note">Жильё: '+value(inv.quantities.housing,'м²')+' × '+value(inv.rate,'₽/м²')+'. Отдельные статьи не заменяются нулём. '+H(inv.housingEstimateStatus||'')+' '+H(inv.quantities?.housingSource||'')+'</p>':'')+
 (inv.missing?.length?'<details><summary>Что требуется уточнить · '+inv.missing.length+'</summary><ul>'+inv.missing.map(t=>'<li>'+H(t)+'</li>').join('')+'</ul></details>':'')+
 '<p class="w79note">Предварительная оценка, не инвестиционное решение. Инженерные нагрузки не являются стоимостью подключения.</p></section>';
}

function render(model,s,{engineer=false,quick=false,draft=false,cancel=false}={}){
 const plot=model.plot||{},p=model.project||{},g=model.geometry||{},metrics=model.metrics||model.tep?.metrics||[],scenarios=model.scenarios||[],issues=(model.issues||[]).slice(0,3),remaining=model.remainingIssues||[];
 const name=draft?'Новый проект · черновик':p.name||s.opt?.name||'Новый ЖК',area=plot.area??p.area,cad=plot.cad||p.cad,profile=root.Regional?.profiles?.[s.opt?.region],region=profile?[profile.region,profile.city].filter(Boolean).join(' · '):plot.region||p.region;
 const map=mapShape(g);
 let historicalOutline=false;try{const G=root.GpzuGeo797,p=s.maps30?.filter(x=>x.cad===cad&&x.region===s.opt?.region)||[];if(!map&&p.length===1&&p[0].coverageIncomplete===true&&p[0].gpzu797?.historical===true){if(typeof G?.inspectMap==='function'){G.inspectMap(p[0]);historicalOutline=true;}}}catch{}

 const plotItems=(plot.items||plot.metrics||[]).filter(r=>r.id!=='area'&&r.id!=='cad'&&r.id!=='region'&&r.value!==null&&r.value!==undefined&&r.value!=='').slice(0,3);
 const by=new Map(metrics.map(r=>[r.id,r]));
 for(const k of ['kz','kpd']){let rr=by.get('limit:'+k),actual=by.get(k);if(finite(rr?.value)&&finite(actual?.value))by.set('limit:'+k,{...rr,delta:rr.value-actual.value});}
 const chosen=metricIds.flatMap(([id,label])=>by.has(id)?[by.get(id)]:id.startsWith('need:')||['kz','kpd'].includes(id)?[{id,label,value:null}]:[]);
 const extra=metrics.filter(r=>!metricIds.some(([id])=>id===r.id)&&r.id!=='scenario');
 const nets=model.networks||model.net?.rows||[];
 const index=new Map(nets.map(r=>[r.id,r]));
 const statusOverview=model.summary?.status||plot.status;
 const mainIds=['area','residentialGross','aboveLessCommercial','commercial','gfa','sales','apartments','population','kz','kpd','floors'];
 const mainMetrics=mainIds.flatMap(id=>chosen.filter(r=>r.id===id));
 const remainingMetrics=chosen.filter(r=>!mainIds.includes(r.id));
 const extraMetrics=extra.filter(r=>!mainIds.includes(r.id));
 const intake='<details class="w792intakeWrap" id="work792IntakeWrap"><summary>Исходные документы и сверка</summary><section id="work79Intake"></section></details>';
 let economic;try{economic=root.Economy75?.model?.(s)}catch{}
 const scenariosBlock=scenarios.length?'<div class="w79scenarioGrid">'+scenarios.map((r,i)=>scenario(r,economic?.results?.[i]?.housingBuild)).join('')+'</div>':'<p class="w79note">Введены ТЭП проекта или исходных данных недостаточно для сравнения автоматических вариантов.</p>';
 const unverified=[]; if(!cad)unverified.push('кадастровый номер'); if(plot.items?.find(r=>r.id==='reg')?.status!=='green')unverified.push('зона и регламент'); if(!g.available)unverified.push('границы и ЗОУИТ');
 const risksBlock='<section class="w79questions" aria-labelledby="w79QuestionsTitle"><div class="w79sectionHead"><h2 id="w79QuestionsTitle">Что требует внимания</h2>'+action('go-ready53','Вся проверка →')+'</div>'+
 (unverified.length?'<p class="w79note"><strong>Допустимость не подтверждена:</strong> '+H(unverified.join(' · '))+'.</p>':'')+
 (issues.length?'<ol id="work79Issues">'+issues.map(i=>issue(i,engineer)).join('')+'</ol>':'<p class="w79note">Нет открытых вопросов для выбранной цели. Это не заключение о соответствии.</p>')+
 (remaining.length?'<details id="work79Remaining"><summary>Остальные вопросы проверки · '+remaining.length+'</summary><ol>'+remaining.map(i=>issue(i,engineer)).join('')+'</ol></details>':'')+'</section>';
 const missed=chosen.filter(r=>['limit:kz','limit:kpd'].includes(r.id)&&r.value==null),gpzu=s.gip?.land?.provenance?.floorTable,coeffSource=chosen.find(r=>r.id==='limit:kpd'&&finite(r.value));
 const normNotice=missed.length?'<div class="w797normNotice" data-work79-norm-notice><p><strong>Нормативные пределы не подтверждены.</strong> '+H(missed[0].detail||'Сверьте источник.')+'</p>'+(missed[0].action==='go-gipland'?'<button type="button" class="w79outline" data-work797-norm-open aria-controls="work792IntakeWrap" aria-expanded="false">Загрузить / сверить ГПЗУ</button>':action(missed[0],'Проверить ограничения →','w79outline'))+'</div>':coeffSource&&gpzu?.autoRead?'<p class="w797normNotice" data-work79-norm-source><strong>ГПЗУ применён предварительно.</strong> '+H(coeffSource.origin||'Таблица ГПЗУ')+' · сохранено в проекте. Оригинал и актуальность сверить.</p>':'';
 const resultBlock='<section class="w79tep" aria-labelledby="w79TepTitle"><div class="w79sectionHead"><h2 id="w79TepTitle">Результат по участку</h2>'+action('go-calc','Расчёты и исходные →')+'</div>'+
 '<dl class="w79metrics w792headlineMetrics">'+mainMetrics.map(r=>metric(r)).join('')+'</dl><dl class="w79metrics w792supportMetrics">'+remainingMetrics.map(r=>metric(r)).join('')+'</dl>'+
 normNotice+(extraMetrics.length?'<details><summary>Другие показатели · '+extraMetrics.length+'</summary><dl class="w79metrics">'+extraMetrics.map(r=>metric(r)).join('')+'</dl></details>':'')+
 '<p class="w79note">Потребность в парковках, площадках и социальных объектах — расчёт, не подтверждение наличия. Пределы и допустимость проверяются по документам.</p>'+
 '</section>';
 const comparisonBlock='<section class="w792scenarioSection" aria-labelledby="work792ScenarioTitle"><div class="w79sectionHead"><h2 id="work792ScenarioTitle">Сравнение сценариев</h2>'+(!scenarios.length?action('go-planning','Подбор вариантов →'):'')+'</div>'+scenariosBlock+'</section>';
 const evidence=(model.inputEvidence||[]).filter(r=>r.id!=='region').map(r=>'<p class="w88source" data-work88-source="'+H(r.id)+'"><b>'+H(r.label)+':</b> '+H(r.mode)+' · '+H(r.source)+'</p>').join('');
 const plotBlock='<section class="w79plot" aria-labelledby="w79PlotTitle"><div class="w79sectionHead"><h2 id="w79PlotTitle">Участок и ограничения</h2>'+action('go-plot','Сводка →')+'</div><dl class="w79plotMetrics">'+metric({id:'plot-area',label:'Площадь участка',value:area,unit:'м²',status:(plot.items||[]).find(i=>i.id==='area')?.status})+'</dl>'+evidence+action('edit','Изменить исходные →')+
 '<div id="work79Map" data-work79-map="'+(map?'verified':'unavailable')+'">'+(map?map+'<small>Проверенный контур · схема, не геодезический чертёж'+(g.source?' · '+H(g.source):'')+'</small>':'<div class="w79emptyMap"><span>Контур не подтверждён</span><p>'+H(historicalOutline?'Исторический контур по координатам ГПЗУ доступен в разделе «Концепция застройки» для предварительного просмотра. Система координат, актуальность и комплектность ограничений не подтверждены.':g.detail||'Загрузите границы участка или проверьте карту.')+'</p></div>')+action(g.action||'go-map30','Карта и ограничения →')+(draft?'':action('go-concept796','Концепция застройки →'))+'</div>'+
 (plotItems.length?'<dl class="w79plotMinor">'+plotItems.map(r=>metric(r)).join('')+'</dl>':'')+balanceBrief(s)+'</section>';
 const networksBlock='<section class="w79network" id="work79Network" aria-labelledby="w79NetTitle"><div class="w79sectionHead"><h2 id="w79NetTitle">Сети и ТУ</h2>'+action('go-eng','Расчёты сетей →')+'</div><table><thead><tr><th>Направление</th><th>Расчётная потребность</th><th>Запрос в РСО</th><th>Статус</th>'+(engineer?'<th>Сверка</th>':'')+'</tr></thead><tbody>'+Object.keys(netTitles).map(k=>networkRow(index.get(k)||nets.find(r=>r.id?.endsWith(':'+k)),k,engineer)).join('')+'</tbody></table><p class="w79note">Потребность и запрос показаны отдельно. Статус ТУ определяется по внесённым документам; реквизиты и согласованные нагрузки доступны в карточке сети.</p></section>';
 return '<section id="work79" aria-label="Рабочий стол проекта">'+
 '<header class="w79head"><div><span class="w79eyebrow">Рабочий стол · '+(engineer?'Инженер / ГИП':'Руководитель')+'</span><h1>'+H(name)+'</h1><p>'+H(quick?'Муниципалитет не выбран':region||'Муниципалитет не указан')+(cad?' · '+H(cad):' · КН не задан')+' · '+badge(statusOverview)+'</p></div><div class="w79actions"><button type="button" class="w79link" data-work79-legacy>Подробный рабочий стол</button>'+(!quick?'<button type="button" class="w79outline" data-work792-intake-open aria-controls="work792IntakeWrap" aria-expanded="false">Исходные документы</button>'+action('passport64',engineer?'Паспорт PDF':'Краткий паспорт PDF','w79primary','work79Report'):'')+'</div></header>'+
 (quick?quickMarkup(s,model,draft,cancel)+(!draft?intake:'<section id="work79Intake"></section>'):'<div class="w79top w792resultFirst">'+resultBlock+risksBlock+'</div>'+comparisonBlock +economyBrief(s,economic)+'<div class="w79bottom w792detailRow">'+plotBlock+networksBlock+'</div>'+intake+
 (engineer&&model.details?.length?'<details id="work79Sources"><summary>Источники и основания расчётов</summary>'+model.details.map(stage=>'<section><h3>'+H(stage.label||stage.id)+'</h3><dl class="w79sources">'+[...(stage.items||[]),...(stage.outputs||[])].filter(r=>r.origin||r.detail).map(r=>'<div><dt>'+H(r.label)+'</dt><dd>'+H(r.origin||'Источник уточнить')+(r.detail?'<p>'+H(r.detail)+'</p>':'')+action(r)+'</dd></div>').join('')+'</dl></section>').join('')+'</details>':'')+
 '<p class="w79note w79disclaimer">'+H('Альфа-версия. «Проверено» — сверка конкретного источника или сопоставимого расчёта, а не утверждение проекта.')+'</p>')+
 '</section>';
}

function mount(host,opts={}){
 if(!host||typeof opts.read!=='function')return;
 const s=opts.read(),engineer=opts.mode===true||opts.mode==='engineer';
 let model;try{model=root.Work79Engine.assess(s,{mode:engineer?'engineer':'manager'})}catch(err){host.innerHTML='<section id="work79"><p role="alert">Рабочий стол недоступен. Все данные сохранены.</p><button type="button" data-work79-legacy>Подробный рабочий стол</button></section>';host.querySelector('[data-work79-legacy]').onclick=()=>opts.showLegacy?.();return;}
 const present=v=>v!==null&&v!==undefined&&String(v).trim()!=='';
 const hasArea=[model.plot?.area,s.shared?.land,s.gip?.land?.land,s.planning?.site?.demo?null:s.planning?.site?.land,s.decision35?.land?.main?.area].some(present);
 const hasCad=[model.plot?.cad,s.gip?.land?.cad,s.planning?.site?.demo?'':s.planning?.site?.cad,s.decision35?.land?.main?.cad].some(present);
 const hasSources=Object.keys(s.gip?.land?.provenance||{}).length>0||['gpzu','egrn','pzz','dpt'].some(k=>present(s.gip?.land?.[k]))||(s.sources75?.docs||[]).length>0||(s.sources75?.cards||[]).length>0;
 const hasBuildings=(s.houses||[]).some(h=>['area','apartments','gfa','footprint','population','commercial','floors','sales'].some(k=>present(h[k]))||h.method==='mix');
 const draft=!!(opts.draft||opts.isDraft);
 const quick=typeof opts.quickStart==='function'&&(draft||(!hasArea&&!hasBuildings&&!hasCad&&!hasSources));
 host.innerHTML=render(model,s,{engineer,quick,draft,cancel:typeof opts.cancelDraft==='function'});
 const main=host.querySelector('#work79'),form=main.querySelector('#work79QuickForm');
 main.querySelector('[data-work79-legacy]')?.addEventListener('click',()=>opts.showLegacy?.());
 const intakeWrap=main.querySelector('#work792IntakeWrap'),intakeOpen=[...main.querySelectorAll('[data-work792-intake-open],[data-work797-norm-open]')];
 if(intakeWrap&&intakeOpen.length){intakeOpen.forEach(b=>b.addEventListener('click',()=>{intakeWrap.open=true;intakeWrap.scrollIntoView({block:'start'});intakeWrap.querySelector('summary')?.focus({preventScroll:true});}));intakeWrap.addEventListener('toggle',()=>intakeOpen.forEach(b=>b.setAttribute('aria-expanded',String(intakeWrap.open))));} 
 if(!quick&&root.Site82){
  const result=main.querySelector('.w79top');
  result?.insertAdjacentHTML('afterend',root.Site82.view(s,model));
 }
 if(form){
  root.CadHistory?.mount(form.elements.cad,form.elements.cad.closest('label'));
  const msg=form.parentElement.querySelector('#work79QuickMessage');
  root.Site82?.attach(form,submit,msg);
  async function submit(documents=false,gpzu=null){
   const fd=new FormData(form),raw=String(fd.get('area')||'').trim(),area=raw===''?'':/^\d+(?:[.,]\d+)?$/.test(raw)?Number(raw.replace(',','.')):NaN,region=String(fd.get('region')||''),cad=String(fd.get('cad')||'').trim().replace(/\s*:\s*/g,':'),name=String(fd.get('name')||'').trim();
   if(!region||(!documents&&(!finite(area)||area<0.01))||(documents&&raw!==''&&(!finite(area)||area<0.01))){msg.textContent=!region?'Явно выберите муниципалитет.':'Площадь для расчёта должна быть не менее 0,01 м².';return;}
   if(!draft&&opts.read()!==s){msg.textContent='Проект изменился. Откройте рабочий стол заново.';return;}
   try{
    const res=await opts.quickStart({area,region,cad,name,documents,gpzu});
    if(documents&&res!==false)root.CadHistory?.record(cad);
    if(res===false&&msg.isConnected)msg.textContent='Данные не применены. Проверьте проект.';
   }catch(err){if(msg.isConnected)msg.textContent=err.message||'Не удалось применить исходные данные.'}
  }
  form.addEventListener('submit',e=>{e.preventDefault();submit(false)});
  form.querySelector('[data-work79-documents]')?.addEventListener('click',()=>submit(true));
  form.querySelector('[data-work79-wizard]')?.addEventListener('click',()=>draft?opts.newProject?.():opts.edit?.());
  form.querySelector('[data-work79-cancel]')?.addEventListener('click',()=>opts.cancelDraft?.());
 }
 if(typeof opts.selectCase==='function')main.addEventListener('click',e=>{
  const b=e.target.closest('button[data-act^=q55case]');if(!b)return;
  const match=/^q55case([0-2])$/.exec(b.dataset.act);if(!match)return;
  e.stopPropagation();opts.selectCase(Number(match[1]));
 });
 if(!draft&&typeof opts.attachIntake==='function')opts.attachIntake(main.querySelector('#work79Intake'));
}
return Object.freeze({mount,render,mapShape});
});
