(function(){
'use strict';
const X=window.Decision35Core,H=esc,A=AuditUI;
const statuses={confirmed:['Сверено по источнику','ok'],ready:['Исходные для решения собраны','ok'],estimate:['Предварительно','hold'],missing:['Не проверено','dim'],conflict:['Конфликт источников','hold'],short:['Есть отклонение','block']};
const title=(s)=>statuses[s]?.[0]||statuses.missing[0],tag=(s,txt=title(s))=>'<span class="decision35-tag '+(statuses[s]?.[1]||'dim')+'">'+H(txt)+'</span>';
const count=(v,d=0)=>Number.isFinite(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:Math.min(d,2)}):'—';
const signedN=(v,d=0)=>Number.isFinite(v)?(v>0?'+':'')+count(v,d):'—';
const cp=x=>JSON.parse(JSON.stringify(x));
const btn=(a,t,c='')=>'<button type="button" class="'+c+'" data-decision35="'+H(a)+'">'+H(t)+'</button>';
const link=(a,t)=>'<button type="button" data-act="'+H(a)+'">'+H(t)+'</button>';
const table=(heads,rows)=>'<div class="decision35-scroll"><table><thead><tr>'+heads.map(v=>'<th scope="col">'+H(v)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>i===0?'<th scope="row">'+H(v??'—')+'</th>':'<td>'+H(typeof v==='number'?count(v,2):v??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const cleanS=(s)=>{const a=cp(s);const v=a.decision35||{};delete v.slots;delete v.active;a.decision35=v;return a};
function fallbackLand(s){
 const ids=[...new Set([...Review34.cad(s.gip?.land?.cad),...Review34.cad(s.planning?.site?.cad)])];
 const mixed=ids.length>1;
 return {main:{cad:ids.length===1?ids[0]:'',area:s.opt.scope==='shared'&&!mixed?(X.n(s.shared.land)??X.n(s.gip?.land?.land)??''):'',source:!mixed?s.gip?.land?.provenance?.land?.sources?.[0]?.file||'':'',checked:false},parts:[],mode:mixed?'project':'legal'};
}
const draft=(s)=>({
 ...(s.decision35||{}),
 land:s.decision35?.land||fallbackLand(s),
 parks:s.decision35?.parks||[],checks:s.decision35?.checks||{},
 slots:s.decision35?.slots||[]
});
function tepStamp(s){
 return Review34.stamp([s.houses.map(h=>Object.fromEntries(['name','method','mix','area','apartments','population','commercial','floors','gfa','footprint','sales'].map(k=>[k,k==='mix'&&h.method!=='mix'?null:h[k]??null]))),s.opt.region]);
}
const mark35=s=>Control36.signature(s);
const reqs=[
 ['reg','Регламент и границы','Действующие ГПЗУ/ПЗЗ, зона, ВРИ, права на землю и применимые ограничения.','plot'],
 ['fit','Посадка и подъезд','Координатный генплан, посадка, красные линии, режимы ЗОУИТ и подъезд.','map30'],
 ['park','Парковка','Единая ведомость по длительным, гостевым и коммерции; отдельно МГН и размещение.','calc']
];
const docName=(s)=>s.decision35?.label||s.opt.name||'Текущий';
function model(s){
 const d=draft(s),m=Model.aggregate(s.houses,Model.options(s),s.shared,s.audit),v=m.v,c=m.c,land=X.contour(d.land);
 const floor=s.houses.map(h=>X.n(h.floors));
 const areaUsed=s.opt.scope==='separate'?v.land:PlanningEngine.study(s).land;
 const splitMismatch=s.opt.scope==='shared'&&land.area!=null&&(!Number.isFinite(areaUsed)||Math.abs(land.area-areaUsed)>.01);
 const t=X.teps({land:areaUsed,area:v.area,sales:v.sales,commercial:v.commercial,residentialGross:v.residentialGross,apartments:v.apartments,people:v.population,gfa:v.gfa,foot:v.footprint,max:floor.length&&floor.every(x=>Number.isSafeInteger(x)&&x>0)?Math.max(...floor):null});
 let p={observed:d.parks,long:v.long,guest:v.short,commercial:v.publicActual,commercialNA:v.commercial===0&&v.publicNeed==null&&v.publicActual==null,needLong:c.l,needGuest:c.g,neededCommerce:v.publicNeed};
 let park=X.park(p),stamp=mark35(s);
 const checks=Object.fromEntries(reqs.map(([k])=>[k,{...d.checks[k],pinned:!!d.checks[k]?.src&&d.checks[k]?.stamp===stamp}]));
 park=Control36.parking(s,m,park,checks.park.pinned);
 const reports=Review37.review(s,m); Review37.guard(park,reports,m);
 const amen=Control36.amenities(m),geo36=Control36.landCheck(s,land);
 if(s.opt.scope==='separate'&&park.state==='confirmed')park.state='estimate';
 const geo=Review34.geometry(s,areaUsed),z57=Review34.zones(s,geo.p,geo.reviewed);
 const matrix=Review34.matrix(s,PlanningEngine.study(s),geo);
 const safety=matrix.filter(r=>['fail','conflict'].includes(r.code)), pending=matrix.filter(r=>r.code==='pending');
 const rs=s.rso32?.profiles?.[s.rso32.active]||RSOEngine.empty();
 const x=Engineering19.passport(s,s.gip?.normative?.quick||{});
 const concept63=typeof Concept63==='object'?Concept63.assess(s,rs,x):null;
 const systems=Object.entries(RSOEngine.assess(s,rs,x).systems).map(([k,a])=>{
  const partial=a.rows.find(r=>r.value!=null&&(k==='water'?r.label==='Жильё: хозяйственная вода':k==='power'?r.label==='Квартирная составляющая':false));
  const stale=a.transferStale||a.review.startsWith('Основание изменилось');
  const e=X.engineering({estimate:stale?null:a.main?.value??partial?.value,estimateLabel:stale?'Основание изменилось — перепроверить':a.main?.value!=null?a.main.label:partial?.label,org:a.c.org,point:a.c.point,requested:stale?null:a.requested,
    limit:a.compared?.limit,ref:a.c.tuRef,requestBasis:a.c.basis34,reviewed:a.review==='Проверка расчётной базы отмечена пользователем'});
  const reviewedNA=a.status==='Не требуется (по введённому основанию)';
  const under=a.warnings.some(w=>w.startsWith('Запрос ниже '));
  const v=Net54.row(k,a);
  return {k,short:a.short,raw:a,under,...e,na:v.na,estimate:v.calc,requested:v.request,limit:v.limit,delta:v.delta,unit:v.requestUnit,calcUnit:v.calcUnit,calcLabel:[v.calcKind,v.calcLabel].filter(Boolean).join(' · '),status54:v.status,state:v.tone==='risk'?'short':v.tone==='record'||v.na?'confirmed':'missing'};
 });
 const netOpen=systems.some(y=>!y.na&&y.state!=='confirmed');
 const gates=[
  {k:'reg',name:'Земля и регламент',state:(land.active==='project'&&land.duplicates)||splitMismatch?'conflict':s.opt.scope==='separate'||!land.ready||!checks.reg.pinned?'missing':safety.length?'short':pending.length?'estimate':'confirmed',detail:land.active==='project'&&land.duplicates?'Повторяется участок либо не различены части.':splitMismatch?'Контур на экране отличается от площади в расчёте. Примените актуальный контур.':s.opt.scope==='separate'?'Отдельные участки: проверять режим и площадь по каждому.':!land.ready?(land.active==='project'?'Проектный контур условный: права или границы не подтверждены.':(areaUsed>0?'Площадь введена. Нужны подтверждённые реквизиты, границы и режим основного ЗУ.':'Нужна площадь и реквизиты основного участка.')):(safety.length?safety.map(r=>r.name).join(' · '):checks.reg.pinned?checks.reg.src:reqs[0][2]),jump:'plot'},
  {k:'fit',name:'Посадка и подъезд',state:checks.fit.pinned&&land.ready&&!splitMismatch&&!matrix.some(r=>['map','access'].includes(r.key)&&!['pass','na'].includes(r.code))?'confirmed':'missing',detail:checks.fit.pinned&&land.ready&&!splitMismatch&&!matrix.some(r=>['map','access'].includes(r.key)&&!['pass','na'].includes(r.code))?checks.fit.src:(checks.fit.note||reqs[1][2]),jump:'map30'},
  {k:'park',name:'Парковка',state:park.state,detail:park.overlap?'Не выбирать одну цифру до сверки ведомостей.':park.inconsistent?'Ведомость не сходится с разбивкой по категориям.':park.state==='confirmed'?checks.park.src:(park.short[0]||park.missing[0]||checks.park.note||reqs[2][2]),jump:'calc'},
  {k:'net',name:'Сети и ТУ',state:netOpen?(systems.some(t=>t.state==='short')?'short':'missing'):'confirmed',detail:netOpen?(systems.some(y=>!y.na&&!y.point)?'Точки подключения либо лимиты не подтверждены. Общего запаса нет в расчёте.':'Сверьте расчёт, запрос и лимит на одной границе.'):'Сверка показателей отмечена пользователем, по каждому расчётному контуру отдельно.',jump:'eng'}
 ];
 if((s.rso32?.profiles?.length||0)>1){gates[3].state='estimate';gates[3].detail='Показан выбранный контур РСО. Проверьте остальные листы отдельно.'}
 gates.push({k:'amen',name:'Благоустройство и соцобъекты',state:amen.state,detail:amen.detail,jump:'calc'});
 if(gates[0].state==='estimate')gates[0].detail='Не завершена матрица участка. Открыто позиций — '+pending.length+'.';
 for(const item of reports.filter(x=>x.problem))gates.push({k:item.id,name:item.title,state:'conflict',detail:item.problem,jump:'home'});
 const lockIssue=s.locks71&&typeof Locks71==='object'?Locks71.issue(s,PlanningEngine.study(s)):'';
 if(lockIssue){const gate=gates.find(g=>g.k==='fit');gate.state='short';gate.name='Фиксированные параметры';gate.detail=lockIssue;gate.jump='home';}
 const status=gates.find(g=>g.state==='conflict')?'conflict':gates.find(g=>g.state==='short')?'short':gates.some(g=>g.state!=='confirmed')?'estimate':'ready';
 const stale=!!d.next&&d.adviceStamp!==stamp;
 const advice=(stale?'Прежняя рекомендация устарела. ':'')+((!stale&&d.next)|| (gates[0].state!=='confirmed'||gates[1].state!=='confirmed'?'Сначала подтвердить границы, режим и посадку, затем сравнить объём.':gates[2].state!=='confirmed'?'Свести ведомость парковки и проверить категории отдельно.':netOpen?'Разнести потребителей по вводам и сверить запросы с ТУ.':amen.state!=='confirmed'?'Проверить благоустройство и социальную инфраструктуру.':'Передать сверенные материалы на решение ГИПа.'));
 const src=d.tepStamp?(d.tepStamp===tepStamp(s)?d.tepSource:'ТЭП изменились после фиксации источника; требуется повторная сверка.'):d.tepNote||'ТЭП домов; основание ввода уточнить';
 return {z57,reports,s,d,m,t,land,splitMismatch,status,gates,systems,concept63,rs,park,checks,advice,src,amen,geo36,stale,quick55:Quick55.assess(s)};
}
function models(s){
 const result=model(s),d=result.d;
 return {current:result,list:d.slots.length?d.slots.map(r=>({id:r.id,name:r.name,current:r.id===d.active,data:r.id===d.active?result:model(r.snapshot)})):[{id:'current',name:docName(s),current:true,data:result}]};
}
const shortRef=r=>r.src||r.note||'—';
function compare(vs,withActions=true){
 const b=vs[0]?.data.t||{};
 return '<div class="decision35-scroll"><table id="d35Compare"><thead><tr>'+['Вариант','ЗУ, м²','Этажей до','Квартир','Продажа, м²','Δ продажи к первому','Места жилья · проект / расчёт','Вывод / следующий шаг'].map(x=>'<th scope="col">'+H(x)+'</th>').join('')+'</tr></thead><tbody>'+vs.map(r=>{
  const {t,park,status,gates,advice}=r.data;
  const houses=park.total;
  const display=park.project??'—';
  const observed=park.facts.map(i=>i.value).join(' / ');
  return '<tr class="'+(r.current?'current35':'')+'"><th scope="row">'+H(r.name)+(r.current?'<small>Открыт сейчас</small>':'')+(withActions&&!r.current?btn('use:'+r.id,'Открыть')+btn('remove:'+r.id,'Убрать'):'')+'</th><td data-label="Площадь ЗУ">'+count(t.land,2)+'<small>'+ha(t.land)+' га</small></td><td data-label="Этажей до">'+count(t.max)+'</td><td data-label="Квартир">'+count(t.apartments)+'</td><td data-label="Продажа, м²">'+count(t.sales,2)+'</td><td data-label="Δ к первому">'+signedN(t.sales!=null&&b.sales!=null?t.sales-b.sales:null,2)+'</td><td data-label="Места жилья · проект → расчёт">'+(display==='—'?'Нет данных':H(display))+' → '+count(houses)+'<small>'+H(park.scope)+'</small>'+(observed?'<small>По документам '+H(observed)+'</small>':'')+'</td><td>'+tag(status)+(withActions?'<small>'+H(advice)+'</small>':'<small>'+H(gates.filter(k=>k.state!=='confirmed').map(k=>k.name).join(', ')||'Сверка по источникам отмечена')+'</small>')+'</td></tr>';
 }).join('')+'</tbody></table></div>';
}
const metrics=z=>{const q=z.quick55?.selected, a=q?{...z.t,apartments:q.q,area:q.area,sales:null,max:q.fl}:z.t;return '<div class="decision35-kpis">'+[['Площадь для расчёта',z.t.land,z.land.active==='project'?'м² · проектный контур':'м² · '+(z.s.opt.scope==='separate'?'несколько ЗУ':'основной контур')],['Квартиры',a.apartments,q?'шт. · оценка':'шт.'],[q?'Площадь квартир':'Продаваемая площадь',q?a.area:a.sales,q?'м² · оценка':'м²'],['Этажность до',a.max,q?'эт. · сценарий':'эт.']].map(([l,x,u])=>'<div><span>'+H(l)+'</span><strong>'+count(x,2)+'</strong><small>'+H(u)+'</small></div>').join('')+'</div>'};
const gateView=(z)=>'<div class="decision35-gates">'+z.gates.map(g=>'<article><div>'+tag(g.state,g.k==='amen'&&g.state==='confirmed'?'Арифметически выполнено':title(g.state))+'</div><h3>'+H(g.name)+'</h3><p>'+H(g.detail)+'</p>'+link('go-'+g.jump,'Открыть раздел →')+'</article>').join('')+'</div>';
const heading=(ey,h,body='')=>'<div class="d35-head"><small>'+H(ey)+'</small><h1>'+H(h)+'</h1>'+(body?'<p>'+H(body)+'</p>':'')+'</div>';
const textbox=(name,label,value='',attrs='')=>'<label>'+H(label)+'<input name="'+H(name)+'" type="text" maxlength="280" '+attrs+' value="'+H(value)+'"></label>';
const numbox=(name,label,value='',step='any')=>'<label>'+H(label)+'<input name="'+H(name)+'" type="number" step="'+step+'" min="0" max="1000000000" value="'+H(value)+'"></label>';
const check=(name,label,on=false)=>'<label class="d35-checkbox"><input type="checkbox" name="'+H(name)+'" '+(on?'checked':'')+'> '+H(label)+'</label>';
function landFields(z){
 const {land}=z;
 return '<p>Зарегистрированный участок и перспективные части хранятся отдельно. Смена контура не пересаживает дома и не пересчитывает физические нагрузки при тех же потребителях.</p><div class="d35-formgrid">'+textbox('cad','Основной кадастровый номер',land.main.cad)+numbox('area','Площадь основного, м²',land.main.area)+textbox('source','Источник площади',land.main.source)+'</div>'+check('mainOK','Реквизиты и площадь основного ЗУ сверены',land.main.checked)+
 '<div class="d35-rows">'+land.parts.map((p,i)=>'<fieldset><legend>Добавляемая территория '+(i+1)+'</legend><div class="d35-formgrid">'+textbox('cad'+i,'Кадастровый номер',p.cad)+textbox('label'+i,'Обозначение части',p.label)+numbox('area'+i,'Добавляемая площадь, м²',p.area)+textbox('source'+i,'Источник и отметка границ',p.source)+'</div>'+check('part'+i,'Только часть, не весь участок',p.part)+check('okay'+i,'Границы, правовой режим и отсутствие наложений проверены',p.checked)+btn('dropPart:'+i,'Удалить часть')+'</fieldset>').join('')+'</div><div class="d35-radio"><label><input type="radio" name="contour" value="legal" '+(land.active==='legal'?'checked':'')+'> Считать по основному ЗУ</label><label><input type="radio" name="contour" value="project" '+(land.active==='project'?'checked':'')+'> Считать по проектному контуру</label></div><div class="d35-acts">'+btn('addPart','Добавить участок или часть')+'<button type="submit" class="primary">Применить площадь к расчёту</button></div>';
}
const scopeNames={unknown:'Состав не установлен',all:'Все виды с коммерцией',housing:'Жильё всего',long:'Только длительные'};
const ha=v=>v==null?'—':fmt(v/10000,2);
function normView(s){
 const r=Regional.profile(s.opt);
 return '<div class="norm36">'+Norm39.markup(s,Model.aggregate(s.houses,Model.options(s),s.shared,s.audit).v.area,Model.fieldValue('long',s.audit?.vladimirAllParking))+(s.opt.region==='nn'?NN38.markup(s.opt.scope==='shared'?Number(s.shared?.land):s.houses.length===1?Number(s.houses[0].land):null):'')+'<p><b>'+H(r.city)+' · '+H(s.opt.stage==='pd'?'ПД':'ДПТ')+' · '+Norms36.date+'</b></p><p>'+H(Regional.formula(s.opt))+'</p><p>'+H(r.note)+'</p><p>Ниже приведены основания и ручные проверки. Перед применением сверяйте редакцию на дату проекта. Выбор ссылки откроет внешний сайт.</p>'+Norms36.rows(s.opt.region).map(([name,clause,action,url])=>'<div class="ref36">'+(url?'<a target="_blank" rel="noopener noreferrer" href="'+H(url)+'">'+H(name)+' ↗</a>':'<b>'+H(name)+'</b>')+'<span>'+H(clause)+'</span><p>'+H(action)+'</p></div>').join('')+'</div>';
}
function signals(z){
 const {t,m,park:p,amen,geo36}=z;
 const rows=z.reports.filter(r=>r.rows.length||r.problem).map(x=>[x.title,x.problem||x.summary,x.problem?'Сверить':'Оценка']);
 if(amen.gaps.length)rows.push(['Благоустройство и соцобъекты',amen.detail,'Отклонение от ориентира']);
 if(m.c.pop!=null&&m.c.pop!==t.people)rows.push(['Жители','Для контроля '+count(m.c.pop)+', по ТЭП '+count(t.people)+'. Сверить базу каждого расчёта.','Разные базы']);
 if(!p.na&&m.v.publicNeed==null)rows.push(['Коммерция',t.commercial!=null?count(t.commercial,2)+' м². Нужна экспликация по функциям и отдельный расчёт мест.':'Уточните площадь и назначение помещений.','Нет потребности по видам']);
 if(z.s.opt.reduction==='confirmed'&&Regional.tver(z.s.opt))rows.push(['Снижение 20%',z.s.audit?.reductionRef36||'Основание отсутствует. Сверить расчёт без снижения.','Условно']);
 if(z.stale)rows.push(['Рекомендация','Прежняя запись показана в блоке оснований. Сверьте исходные и сохраните новый вывод.','Устарела']);
 if(geo36){
 const g=geo36;let area='Площадь по координатам '+count(g.area,2)+' м²'+(g.delta!=null?' (Δ '+signedN(g.delta,2)+' м²)':'');
 const zones=g.zones.filter(x=>x.area>0).map(x=>x.name.split(' · ')[0]+' '+count(x.area,2)+' м²');
 rows.push(['Участок '+g.cad,area+'. '+(zones.length?zones.join(', ')+'. Пересечение с ЗУ, режим проверить.':'Сверить состав слоёв и границы.'),'Контроль по карте']);
 }
 if(p.short.length)rows.push(['Дефицит мест',p.short.join(' · '),'Проверить размещение']);
 if(p.overlap||p.inconsistent)rows.push(['Источники парковки','Сверить категории и резервы. Сопоставлять только одинаковый состав.','Конфликт']);
 if(p.missing.length)rows.push(['Проверка парковки',p.missing.join(' · '),'Открыто']);
 return rows;
}
function parkTable(z){
 const p=z.park;
 return [['Жильё · '+p.scope,p.project,p.total,z.m.c.diff],...p.checks.filter(r=>r.plot||!['Всего по жилью','Постоянные'].includes(r.label)).map(r=>[(r.plot?r.plot+' · ':'')+r.label,r.actual,r.need,r.diff]),...(!p.na&&z.m.v.publicNeed==null?[['Коммерция',z.m.v.publicActual,null,null]]:[])];
}
function parksView(z){
 const p=z.park,q=z.m.v,a=z.s.audit||{},tv=Regional.tver(z.s.opt),pending=z.d.mainParkingDraft;
 const box=(key,label)=>numbox(key,label,pending?.[key]??q[key],1);
 const signal=[...p.conflicts,...p.short,...p.missing].join(' · ');
 const form='<form id="d35Parks"><h3>Места всего и в пределах участка</h3><div class="d35-formgrid">'+box('long','Длительные')+numbox('guest','Гостевые',pending?.short??q.short,1)+numbox('commerce','Коммерция · проект',pending?.publicActual??q.publicActual,1)+box('longIn','Длительные в ЗУ')+box('shortIn','Гостевые в ЗУ')+box('publicIn','Коммерция в ЗУ')+numbox('commerceNeed','Коммерция · потребность',pending?.publicNeed??q.publicNeed,1)+textbox('publicRef','Назначение, формула и пункт нормы',a.publicRef)+(tv?numbox('openGuest','Открытые гостевые',a.openGuest,1):'')+'</div>'+
 (tv||z.s.opt.region==='cherepovets'?'<div class="d35-formgrid">'+textbox('outsidePpt','Внешние места · ППТ и обоснование',a.outsidePpt)+(tv?['long','short','public'].map((k,i)=>numbox(k+'Walk',['Длительные','Гостевые','Коммерция'][i]+' вне ЗУ, путь в м',a[k+'Walk'])).join('')+(z.s.opt.reduction==='confirmed'?textbox('reductionRef36','Основание снижения',a.reductionRef36):''):'')+'</div>':'')+
 '<h3>Исходные ведомости</h3><p>Резерв вводится отдельно. Цифры с разным составом не сопоставляются автоматически.</p><div class="d35-rows">'+z.d.parks.map((v,i)=>'<fieldset><legend>Источник '+(i+1)+'</legend><div class="d35-formgrid">'+numbox('value'+i,'Количество по документу',v.value,1)+numbox('reserve'+i,'Резерв (справочно)',v.reserve,1)+'<label>Состав<select name="scope'+i+'">'+Object.entries(scopeNames).map(([k,l])=>'<option value="'+k+'" '+((v.scope||'unknown')===k?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'+textbox('psource'+i,'Документ, лист, редакция',v.source)+'</div>'+btn('dropPark:'+i,'Удалить строку')+'</fieldset>').join('')+'</div><div class="d35-acts">'+btn('addPark','Добавить источник')+'<button class="primary" type="submit">Сохранить парковку</button></div></form>';
 return '<p>'+H(Regional.formula(Model.options(z.s)))+'</p><p>Объекты по назначению проверяйте отдельно. Для Тверской области используйте п. 47 РНГП и таблицу И.1 СП 42.13330.2026. Сохраните изменения перед переходом к проверке.</p>'+table(['Показатель','Проект','Потребность','Разница'],parkTable(z))+'<p>'+H(signal||'Количество и размещение заполнены. Проверьте первоисточники, МГН и зарядные места.')+'</p>'+(z.s.opt.scope==='separate'?'<p>Независимые ЗУ проверяются по каждому дому. Введите места в ТЭП.</p>'+link('go-calc','Открыть дома'):form);
}
function checksView(z){
 return '<form id="d35Checks"><p>Отмечайте только проверенное. При изменении контура, состава ТЭП, применимости норм или ведомости прежняя отметка отзывается.</p>'+
 (z.stale?'<p>Устаревшая запись для справки — '+H(z.d.next)+'</p>':'')+textbox('next','Следующий шаг',z.stale?'':z.d.next)+
 textbox('tepSource','Основание ТЭП по домам',z.d.tepStamp===tepStamp(z.s)?z.d.tepSource:'')+
 reqs.map(([k,l,h])=>'<fieldset><legend>'+H(l)+'</legend><p>'+H(h)+'</p>'+textbox(k+'Src','Документ, лист, дата',z.checks[k].src)+textbox(k+'Note','Что ещё требуется',z.checks[k].note)+check(k+'OK','Подтверждено ГИПом / проверяющим',z.checks[k].pinned)+(!z.checks[k].pinned&&z.checks[k].stamp?'<small>Исходные изменились: отметьте проверку заново после сверки.</small>':'')+'</fieldset>').join('')+'<button class="primary" type="submit">Сохранить основания</button></form>';
}
function netTable(z,actions=true){
 return '<div class="decision35-scroll"><table id="d35Networks"><thead><tr>'+['Система','Оценка / расчёт','Запрос на вводе','Лимит по ТУ','Запас по ТУ','Точка / статус'].map(v=>'<th scope="col">'+H(v)+'</th>').join('')+'</tr></thead><tbody>'+
 z.systems.map(g=>'<tr><th scope="row">'+H(g.short)+(actions?'<button type="button" data-rso-open="'+H(g.k)+'">Лист →</button>':'')+'</th><td>'+count(g.estimate,2)+(g.estimate==null?'':' '+H(g.calcUnit))+'<small>'+H(g.calcLabel)+'</small></td><td>'+count(g.requested,2)+(g.requested==null?'':' '+H(g.unit))+'</td><td>'+count(g.limit,2)+(g.limit==null?'':' '+H(g.unit))+'<small>'+H(g.ref)+'</small></td><td>'+signedN(g.delta,2)+'</td><td>'+tag(g.state,g.na?'Не требуется (есть основание)':!g.point||!g.org?'Нет подтверждённой точки':title(g.state))+'<small>'+H([g.org,g.point].filter(Boolean).join(' · '))+'</small></td></tr>').join('')+'</tbody></table></div>';
}
function networks(s){
 const z=model(s);
 return '<div class="decision35" id="d35NetworkPage">'+heading('ИНЖЕНЕРИЯ / ВВОДЫ И ВЫПУСКИ','Сети и технические условия','Выбранный контур: '+(z.rs.label||'Весь ЖК')+'. Не складывайте максимумы разных вводов.')+'<div role="status" id="d35Status"></div><section class="d35-panel"><h2>Оценка, запрос и лимит</h2>'+netTable(z)+'<p class="d35-note">Прочерк — нет данных. Положительная разница показывается только после сверки расчётной базы, запроса и ТУ на одной точке. Частичный расход жилья не является расходом ввода.</p></section><section class="d35-panel"><h2>Подробные расчёты</h2><div class="d35-acts"><button data-rso-open="power" type="button">Электрика и вводы →</button><button data-rso-open="water" type="button">Вода и вводы →</button>'+link('go-vk31','ВК по этапам')+link('go-gipeng','Инженерный паспорт')+link('go-home','Решение по участку')+'</div><p>До проверки инженерный комплект остаётся черновиком. Для отдельных вводов выберите или создайте соответствующий профиль в листах РСО.</p></section></div>';
}
const exec42=window.Executive42;
const systemBtn=(k,label='Открыть расчёт')=>'<button type="button" data-rso-open="'+H(k)+'">'+H(label)+'</button>';
function networkCard(r){
 const tone=r.badge[1], stat='<span class="decision35-tag '+tone+'">'+H(r.badge[0])+'</span>';
 return '<article class="x42-net"><h3>'+H(r.title)+'</h3>'+stat+(r.na?'':'<dl><div><dt>Потребность</dt><dd>'+H(exec42.fmt(r.display,r.unit))+'</dd></div><div><dt>Лимит по ТУ</dt><dd>'+H(exec42.fmt(r.limit,r.limitUnit))+'</dd></div></dl>')+
 (r.display!=null?'<p class="x42-note">'+H([r.demandKind,r.label].filter(Boolean).join(' · '))+'</p>':'')+
 '<details><summary>Основание и расчёт</summary><p>'+H([...r.source,r.note].filter(Boolean).join(' · ')||'Нет источника')+'</p>'+
 (r.warnings.length?'<ul>'+r.warnings.map(x=>'<li>'+H(x)+'</li>').join('')+'</ul>':'')+systemBtn(r.key)+'</details></article>';
}
function quickVariants(list){
 return '<div class="x42-grid x42-variants">'+list.map(({id,name,current,data:y})=>{
  const rows=exec42.lines(y), net=rows.filter(r=>['power','water','sewer'].includes(r.key)), gap=exec42.blocker(y);
  return '<article><h3>'+H(name)+'</h3>'+(current?'<div class="x42-note">Открыт сейчас</div>':'')+
    '<p><b>'+H(exec42.fmt(y.t.sales,'м² к продаже'))+'</b> · '+H(exec42.fmt(y.t.apartments,'кв.'))+'</p>'+
    '<p class="x42-note">Контур РСО: '+H(y.rs.label||'Весь ЖК')+'</p><ul>'+net.map(r=>'<li><b>'+H(r.title)+'</b>: '+H(r.display==null?'':exec42.fmt(r.display,r.unit)+' · ')+H(r.badge[0])+'</li>').join('')+'</ul>'+
    (gap?'<p class="x42-note">'+H(gap.name)+'</p>':'')+(!current?btn('use:'+id,'Открыть вариант'):'')+'</article>';
 }).join('')+'</div>';
}
function fitting43(z){
 let v;try{v=Fit43.report(z.s,z)}catch{v={reason:'Контур требует проверки на карте.'}}
 if(!v.p&&!z.t.land&&!z.land.main?.cad)return '';
 return '<section class="d35-panel"><div class="d35-row"><h2>Где может встать здание</h2>'+link('go-map30','Открыть карту участка')+'</div>'+
 (v.p?'<div class="fit43layout">'+Fit43.shape(v)+'<div>'+tag(v.ready?'estimate':'missing',v.ready?'Контур для предварительной посадки':'Посадка не подтверждена')+
 '<p><b>'+H(v.p.cad)+'</b> · '+H(exec42.fmt(v.g.land,'м² по координатам'))+'</p>'+
 (v.ready?'<p><b>'+H(exec42.fmt(v.available,'м²'))+'</b> остаётся после учтённых отступов и вычетов.</p>':'')+
 '<p>'+H(v.reason)+'</p>'+
 (v.g.unknown>0?'<p><b>Фиолетовый:</b> '+H(exec42.fmt(v.g.unknown,'м²'))+' непроверенных пересечений. В запрет автоматически не переведены.</p>':'')+
 (v.p.design?'<p>Синий пунктир: эскиз из карты. Это не проверка пожарных разрывов, проездов или инсоляции.</p>':'')+
 '<details><summary>Источник контура</summary><p>'+H(v.p.source)+'</p></details></div></div>':'<p>'+H(v.reason||'Нужен контур по координатам.')+'</p>')+'</section>';
}
function executive({current:z,list}){
 const rows=exec42.lines(z), act=exec42.action(z,rows), name=list.find(r=>r.current)?.name||docName(z.s), q=z.quick55?.selected;
 const study=PlanningEngine.study(z.s), matrix=Review34.matrix(z.s,study,Review34.geometry(z.s,study.land));
 const conditional=!!q||!!z.s.planning?.optimization49;
 const c65=typeof Integrity65==='object'?Integrity65.assess(z.s):null, status65=c65?.counts.block?'conflict':c65?.counts.stale?'estimate':z.status, label65=c65?.counts.block?'Есть блокирующие вопросы':c65?.counts.stale?'Требуется пересверка':conditional?'Условный сценарий':title(z.status);
 const compactQuick=()=>Quick55.view(z.quick55,{compact:true,fullComparison:typeof Compare64==='object'?Compare64.view(z.s):null});
 const val=(v,u='')=>H(exec42.fmt(v,u)), short=(s,t)=>tag(s,t), actualStatus=(v,l,maximum,confirmed=true)=>!Number.isFinite(v)||!Number.isFinite(l)?short('missing','Не проверено'):((maximum?v>l+1e-7:v<l-1e-7)?short('short','Отклонение'):short(confirmed?'confirmed':'estimate',confirmed?'По цифрам':'Оценка'));
 const normRows=[['Коэффициент застройки (Кз)','kz','%',study.kz],['Плотность застройки (КПЗ)','kpd','',study.kpd]].map(([l,key,u,p])=>{
  const r=matrix.find(m=>m.key===key)||{}, f=r.fact??p.current, limit=study.site.regStatus===LandDocs.NOT_SET?null:p.limit??(q?null:r.limit);
  const status=r.code==='conflict'?short('conflict','Конфликт'):r.code==='na'?short('missing','Не применим'):r.code==='fail'?short('short','Отклонение'):conditional?(Number.isFinite(limit)?short('estimate','Оценка'):short('missing','Не проверено')):r.code==='pass'?short('confirmed','По цифрам'):short('missing','Не проверено');
  return [l,f,limit,u,status,[p.source,r.note].filter(Boolean).join(' · ')||'Нужен подтверждённый регламент','go-plot'];
 });
 normRows.push([(q?.parcelNorm72||z.m.c.parcelNorm72)?.guest==='rec'?'Парковки жилья · целевой ориентир':'Парковки жилья',q?null:z.park.project,q?q.housingPark:z.park.total,'м/м',q?short('estimate','Потребность'):z.park.state==='conflict'?short('conflict','Конфликт'):z.park.state==='short'?short('short','Отклонение'):z.park.state==='confirmed'?short('confirmed','По цифрам'):short('missing','Не проверено'),(q?'Сценарная потребность по жилью. Всего по принятым группам: '+exec42.fmt(q.parking,'м/м')+'; коммерция '+exec42.fmt(q.publicPark,'м/м')+' (оценка). Фактических мест нет. ':z.park.scope+'. Коммерческие места: потребность '+exec42.fmt(z.m.v.publicNeed,'м/м')+', факт '+exec42.fmt(z.m.v.publicActual,'м/м')+'. ')+Regional.formula(Model.options(z.s)),'go-calc']);
 for(const [label,key] of [['Озеленение','greenArea'],['Детские площадки','kids'],['Спортивные площадки','sport'],['Детские сады','doo'],['Школы','school']]){
  const r=z.amen.rows.find(a=>a.label===label)||{}, f=q?null:r.fact, limit=q?q[key]:r.target;
  normRows.push([label+(r.conditional?' · ориентир (>17 эт.)':''),f,limit,r.unit||'м²',r.conditional?short('missing','Не проверено'):q?(Number.isFinite(limit)?short('estimate','Потребность'):short('missing','Не проверено')):actualStatus(f,limit,false,!conditional),r.conditional?'РНГП Тверской обл. пп.94,106: 6 м²/чел для >17 эт. только условная оценка.':q?'Условная потребность; наличие и обеспеченность не подтверждены. '+((q.parcelNorm72&&['doo','school'].includes(key))?q.parcelNorm72.source:''):z.m.c.parcelNorm72&&['doo','school'].includes(key)?'Норматив ЗУ: '+z.m.c.parcelNorm72.source+'; доступность и состав проверяет ГИП.':'Расчётная потребность по региональной модели; доступность и состав проверяет ГИП.','go-calc']);
 }
 const risks=[{text:act.text,role:act.role,jump:act.jump,system:act.system}];
 const gap=exec42.blocker(z);
 for(const g of z.gates.filter(g=>g.state!=='confirmed').sort((a,b)=>({conflict:0,short:1,missing:2,estimate:3}[a.state]??4)-({conflict:0,short:1,missing:2,estimate:3}[b.state]??4))){
  if(risks.length>=3)break; if(g===gap||risks.some(r=>r.jump==='go-'+g.jump))continue;
  risks.push({text:g.name+': '+g.detail,role:'Уточнить у ГИПа',jump:g.name==='Фиксированные параметры'?'lock71-edit':'go-'+g.jump});
 }
 const fmtDelta=(v,u)=>Number.isFinite(v)?(v>0?'Резерв ':v<0?'Дефицит ':'Баланс ')+val(Math.abs(v),u):'—';
 const detailSources=(r,g)=>'<details><summary>Расчёт и источники</summary><div class="m61-source">'+(z.concept63?.eligible?'<p><b>Оценка концепции (не ТУ):</b> '+H(z.concept63.rows[r.key]?.formula||'Недостаточно данных')+'</p>'+((z.concept63.rows[r.key]?.missing||[]).length?'<p><b>Что уточнить:</b> '+H(z.concept63.rows[r.key].missing.join(' '))+'</p>'+link('go-eng','Уточнить допущения →'):''):'')+'<p>'+H([g.status54,g.calcLabel,...r.source,r.note].filter(Boolean).join(' · ')||'Источник не указан')+'</p>'+
   '<p>Запрос: '+val(g.requested,g.unit)+' · '+H(g.ref||'Реквизиты ТУ не указаны')+'</p>'+
   (g.raw.rows||[]).filter(x=>Number.isFinite(x.value)).map(x=>'<p><b>'+H(x.label)+'</b>: '+val(x.value,x.unit)+(x.formula?' · '+H(x.formula):'')+'</p>').join('')+
   (r.warnings.length?'<ul>'+r.warnings.map(x=>'<li>'+H(x)+'</li>').join('')+'</ul>':'')+systemBtn(r.key,'Открыть подробный расчёт →')+'</div></details>';
 return '<div id="d35" class="decision35 x42 m61">'+heading('НОВЫЙ ГОРОД / РУКОВОДИТЕЛЬ · '+NGRelease.version,'Решение по участку',z.s.opt.name)+
 '<div id="d35Status" role="status"></div><section class="m61-banner">'+tag(status65,label65)+'<div class="m62-context"><span>'+H(name)+' · '+H(exec42.fmt(study.land,'м² участка'))+'</span></div><div class="m61-actions">'+link('edit','Уточнить исходные')+(typeof Report65==='object'?link('report65','Паспорт учредителю'): '')+'<details class="m71-extra"><summary>Ещё</summary><div>'+btn('copy42','Копировать сводку')+btn('pdf','PDF решения')+'</div></details>'+'</div></section>'+
 '<section class="m61-kpis">'+[['Продаваемая площадь',q?q.area:z.t.sales,'м²'],['Квартиры',q?q.q:z.t.apartments,'кв.'],['Этажность до',q?q.fl:z.t.max,'эт.'],['Жители',q?q.forecastPop:z.t.people,'чел.']].map(([l,n,u])=>'<article><span>'+H(l)+'</span><details class="m61-kpi-note"><summary aria-label="Основание: '+H(l)+'"><strong>'+val(n)+'</strong><small>'+H(u)+(conditional?' · оценка':'')+'</small></summary><p>'+H(q?'Выбранный сценарий: '+q.name+'. Расчёт из площади ЗУ и принятых исходных; не утверждённые ТЭП.':z.src||'Значение из ТЭП проекта, источник необходимо сверить.')+'</p>'+link(q?'go-plot':'go-calc','Проверить исходные →')+'</details></article>').join('')+'</section>'+
 '<section class="d35-panel m61-panel"><h2>Главное перед решением</h2><ol class="m61-risks">'+risks.map(r=>'<li><div><b>'+H(r.text)+'</b><small>'+H(r.role)+'</small></div>'+(r.system?systemBtn(r.system,'Проверить · ГИП'):link(r.jump||'pro','К проверке'))+'</li>').join('')+'</ol><div class="d35-acts">'+link('go-ready53','Готовность к решению')+'</div></section>'+
 (typeof Locks71==='object'?(z.s.locks71?Locks71.view(z.s,study.land,false):'<div class="m71-lock-actions d35-acts">'+link('lock71-edit','Зафиксировать пятно и парковки · ГИП')+'</div>'):'')+
 (z.quick55?.eligible?'<section class="m61-panel m61-scenarios">'+compactQuick()+'</section>':'')+
 '<div class="m70-flow">'+
 '<section class="d35-panel m61-panel"><div class="d35-row"><h2>Проверка нормативов</h2>'+link('go-plot','Сводка участка')+'</div>'+
 '<p class="x42-note">'+(conditional?'Условные значения не подтверждают соответствие. ': '')+'Прочерк — нет данных. Сравнение по цифрам не заменяет проверку норм и первоисточников.</p>'+
 (study.site.regStatus?'<p class="m61-reg"><b>Регламент:</b> '+H(study.site.regStatus)+'</p>':'')+
 '<table class="m61-table m61-norms"><thead><tr><th>Показатель</th><th>'+(q?'Сценарий / факт':'Проект / факт')+'</th><th>Предел / потребность</th><th>Статус</th></tr></thead><tbody>'+normRows.map(([l,f,p,u,s,source,jump])=>'<tr><th scope="row"><span>'+H(l)+'</span></th><td data-label="Проект / факт">'+val(f,u)+'</td><td data-label="Предел / потребность">'+val(p,u)+'</td><td data-label="Статус">'+s+'</td></tr>').join('')+'</tbody></table>'+
 '<div class="d35-acts">'+link('pro-go-plot','Подробная проверка · ГИП')+'</div></section>'+
 '<section class="d35-panel m61-panel"><div class="d35-row"><h2>Инженерные сети</h2>'+link('go-eng','Все сети и контуры')+'</div><p class="x42-note">Контур: '+H(z.rs.label||'Весь ЖК')+'. '+((z.s.rso32?.profiles?.length||0)>1?'Только выбранный контур. ':'')+'Ориентир концепции не заменяет расчёт на вводе. Резерв или дефицит только при сопоставимости расчёта, запроса и ТУ.</p>'+
 '<table class="m61-table m61-net m70-net"><thead><tr><th>Система</th>'+(z.concept63?.eligible?'<th>Ориентир концепции</th>':'')+'<th>'+ (z.concept63?.eligible?'Расчёт на вводе / часть':'Расчётная потребность')+'</th><th>Лимит ТУ</th><th>Статус / резерв</th></tr></thead><tbody>'+rows.map(r=>{
 const g=z.systems.find(y=>y.k===r.key),c=z.concept63?.eligible?z.concept63.rows[r.key]:null, state=g.raw.schemeConflict?short('conflict','Конфликт схемы'):g.na?short('missing','Не требуется'):r.stale?short('estimate','Перепроверить'):g.delta!=null&&g.delta<0?short('short',fmtDelta(g.delta,g.unit)):g.state==='short'?short('short','Отклонение'):g.delta!=null&&g.state==='confirmed'?short('confirmed',fmtDelta(g.delta,g.unit)):short('missing',g.estimate==null?'Нет расчёта':g.limit==null?'Нет ТУ':'Не сверено');
 return '<tr><th scope="row">'+H(r.title)+'</th>'+(z.concept63?.eligible?'<td class="m70-concept" data-label="Ориентир концепции">'+(g.na?'—':Number.isFinite(c?.value)?'<b>'+val(c.value,c.unit)+'</b>':'<span class="m70-muted">Нужны данные</span>')+'</td>':'')+'<td data-label="'+(z.concept63?.eligible?'Расчёт на вводе / часть':'Расчётная потребность')+'">'+(g.na?'—':val(g.estimate,g.calcUnit)+(Number.isFinite(g.estimate)&&r.demandKind?'<small class="m61-qual">'+H(r.demandKind)+'</small>':''))+'</td><td data-label="Лимит ТУ">'+(g.na?'—':val(g.limit,g.unit))+'</td><td data-label="Статус / резерв">'+state+'</td></tr>';}).join('')+'</tbody></table></section>'+
 '</div>'+

 (!z.quick55?.eligible?'<section class="d35-panel m61-panel"><h2>Сценарии</h2><p>Для быстрого подбора нужен участок без введённых ТЭП. Если ТЭП уже внесены, сравнивайте сохранённые варианты ниже.</p></section>':'')+
 '<section class="d35-panel m61-panel"><div class="d35-row"><h2>Сохранённые варианты</h2>'+btn('saveCase','Создать вариант на основе текущего')+'</div>'+
 (list.length>1?quickVariants(list)+'<p class="x42-note">Сравнивайте нагрузки только при совпадении контуров и режимов.</p>':'<p>Пока один вариант. Создайте копию для сравнения без изменения исходного.</p>')+
 '<details class="m61-more"><summary>Импорт и резервная копия</summary><div class="d35-acts"><label class="file27">Импорт вариантов JSON<input type="file" id="d35Import" accept=".json,application/json" multiple></label>'+btn('backup','Скачать варианты JSON')+'</div></details></section>'+
 '<div class="m71-footer d35-acts">'+link('pro-go-calc','Подробные ТЭП · ГИП')+(!z.t.apartments&&!z.t.area&&!z.t.land?link('loadPilot36','Открыть пример'):'')+'</div></div>';
}

function view(s,expert=false){
 const v=models(s); if(!expert)return executive(v);
 const {current:z,list}=v,l=z.land;
 return '<div id="d35" class="decision35">'+heading('НОВЫЙ ГОРОД / ВЕРСИЯ ' + NGRelease.version + '','Решение по участку',s.opt.name)+'<div class="d35-top"><div>'+tag(z.status)+'<h2>Следующий шаг</h2><p>'+H(z.advice)+'</p></div><div class="d35-acts">'+(!z.t.apartments&&!z.t.area&&!z.t.land?link('loadPilot36','Открыть «Учебный ЖК»'):'')+link('edit','Исходные данные')+btn('package','PDF + инженерный Excel','primary')+'</div></div><div id="d35Status" role="status"></div>'+metrics(z)+Quick55.view(z.quick55)+Input60.view(z.s,true)+'<section class="d35-panel z57"><h2>Ограничения участка · ЗОУИТ</h2>'+Zone57.summary(z.z57)+link('go-plot','Сверка ограничений')+'</section>'+
 '<div class="ch36"><b>'+H(Regional.profile(s.opt).city)+' · '+(s.opt.stage==='pd'?'ПД':'ДПТ')+' · '+ha(z.t.land)+' га</b><span>Жильё · '+(z.park.total==null?'нет расчёта':count(z.park.total)+' м/м')+'</span><span>Коммерция · '+(z.park.na?'не требуется':z.m.v.publicNeed==null?'нет расчёта':count(z.m.v.publicNeed)+' м/м')+'</span></div>'+
 (signals(z).length?'<section class="summary36">'+signals(z).slice(0,3).map(([a,b])=>'<div><b>'+H(a)+'</b> '+H(b)+'</div>').join('')+'</section>':'')+
 '<section class="d35-panel" id="d35Cases"><div class="d35-row"><h2>Сравнение вариантов</h2>'+btn('saveCase','Сохранить текущий вариант')+'</div>'+compare(list)+'<p class="d35-note">Продажи и квартиры взяты из ТЭП вариантов. Разница рассчитана к первому варианту. Сценарий не подтверждает, что застройка помещается. Снимки содержат собственные исходные и нагрузки.</p>'+
 '<details><summary>Импорт и резервная копия вариантов</summary><div class="d35-acts"><label class="file27">Импорт вариантов JSON<input type="file" id="d35Import" accept=".json,application/json" multiple></label>'+link('loadPilot36','Открыть «Учебный ЖК»')+btn('backup','Скачать все варианты JSON')+'</div><p>При импорте одного или нескольких снимков исходные остаются отдельными. Общие документы можно восстановить по старому маршруту «Отчёты».</p></details></section>'+
 '<section class="d35-panel"><div class="d35-row"><h2>Что ограничивает застройку</h2>'+link('go-plot','Матрица норм →')+'</div>'+gateView(z)+'</section>'+
 Review37.view(z,list,table)+
 '<details class="d35-panel" id="checks36"><summary>Контроль расчёта и карты</summary>'+table(['Раздел','Проверка','Статус'],signals(z))+'<p>'+H(z.src)+'</p></details>'+
 '<details class="d35-panel" id="norms36"><summary>Нормативная база · 21.12.2026</summary>'+normView(s)+'</details>'+
 '<details class="d35-panel" id="d35Land" '+(expert?'open':'')+'><summary>Контуры земли и правовой статус</summary><div class="d35-formgrid d35-areas"><div><b>'+count(l.legal,2)+' м²</b><small>Основной по документам / вводу</small></div><div><b>'+count(l.project,2)+' м²</b><small>Проектный, с добавляемыми частями</small></div><div>'+tag(l.state)+'<small>Активный: '+(l.active==='project'?'проектный':'основной')+'</small></div></div><form id="d35LandForm">'+landFields(z)+'</form></details>'+
 '<details class="d35-panel" id="d35Parking"><summary>Парковка: ведомости, факт, потребность</summary>'+parksView(z)+'</details>'+
 '<details class="d35-panel" id="d35Proof"><summary>Исходные и отметки проверки</summary>'+checksView(z)+'</details>'+
 '<details class="d35-panel" id="d35Teps"><summary>Подробности ТЭП, благоустройство и социальная инфраструктура</summary><p>'+H(z.src)+'</p>'+
 table(['Показатель','Значение / потребность','Факт / единица'],[['Квартиры без летних',z.t.area,'м²'],['Жители для контрольного расчёта',z.m.c.pop,'чел.'],['Жители из ввода ТЭП',z.t.people,'чел.'],['Коммерция',z.t.commercial,'м²'],['Надземная площадь',z.t.gfa,'м²'],['Пятно / ЗУ',z.t.kz,'% · арифм. отношение'],['Надземная / ЗУ',z.t.density,'м²/м² · арифм. отношение'],['Озеленение',z.m.c.vegetation,z.m.v.green],['Детские',z.m.c.kids,z.m.v.kids],['Спортивные',z.m.c.sport,z.m.v.sport],['Отдых',z.m.c.rest,z.m.v.rest],['Детский сад',z.m.c.doo,z.m.v.doo],['Школа',z.m.c.school,z.m.v.school]])+'<p>Арифметические отношения не заменяют подтверждённую методику ПЗЗ. Нормативные ориентиры зависят от стадии, территории и населения.</p>'+link('go-calc','Открыть дома / секции и ТЭП')+'</details></div>';
}
function excel(v){
 const z=v.current;
 const base=v.list[0]?.data.t.sales;
 const data={

  'Решение':[['Проект',z.s.opt.name],['Статус',title(z.status)],['Следующий шаг',z.advice],['Вариант',docName(z.s)],['Основание ТЭП',z.src],['Версия','' + NGRelease.version + ' · для предпроектного решения'],['Граница РСО',z.rs.label||'Весь ЖК'],...z.gates.map(g=>[g.name,g.k==='amen'&&g.state==='confirmed'?'Арифметически выполнено':title(g.state),g.detail]),['Муниципалитет и стадия',Regional.profile(z.s.opt).city,z.s.opt.stage==='pd'?'ПД':'ДПТ'],['Режим отчёта','Матрица, прогноз и детальные листы РСО — для открытого варианта. Прогноз потенциала рассчитан отдельно.'],['Условное снижение',Regional.tver(z.s.opt)&&z.s.opt.reduction==='confirmed'?'20% · проверить основание':'Нет',z.s.audit?.reductionRef36||''],['Проверка редакций',Norms36.date,'Проверить применимость к дате ДПТ и проекту']],
  'Варианты':[['Вариант','Активный','Площадь ЗУ, м²','Этажей','Квартир','Продаваемая, м²','Δ продажи к первому','Парковка','Статус','Основание ТЭП','Следующий шаг','ЗУ, га','Проект жилья, м/м','Потребность жилья, м/м','Состав','Коммерция, м/м','Муниципалитет','Стадия'],
  ...v.list.map(r=>{const y=r.data;return [r.name,r.current?'Да':'Нет',y.t.land,y.t.max,y.t.apartments,y.t.sales,y.t.sales!=null&&base!=null?+(y.t.sales-base).toFixed(2):null,title(y.park.state),title(y.status),y.src,y.advice,y.t.land!=null?+(y.t.land/10000).toFixed(2):null,y.park.project,y.park.total,y.park.scope,y.park.na?0:y.m.v.publicNeed,Regional.profile(y.s.opt).city,y.s.opt.stage==='pd'?'ПД':'ДПТ']})],
  'Контуры':[['Вариант','Роль','Кадастровый номер','Часть','Площадь, м²','Источник','Статус'],
   ...v.list.flatMap(({name,data:y})=>[[name,'Активный: '+(y.land.active==='project'?'проектный':'основной'),'',null,y.land.area,'',title(y.land.state)],
    [name,'Основной',y.land.main.cad,null,y.land.legal,y.land.main.source,y.land.main.checked?'Отмечен проверенным':'Не сверено'],
    ...y.land.parts.map(p=>[name,p.part?'Добавляемая часть':'Добавляемый ЗУ',p.cad,p.label,p.area,p.source,p.checked?'Отмечен проверенным':'Не сверено'])])],
  'Парковка':[['Вариант','Категория или источник','Проект / версия','Потребность','Разница или резерв','Статус','Примечание'],...v.list.flatMap(({name,data:y})=>[...parkTable(y).map(r=>[name,...r,title(y.park.state),r[0]==='Гостевые'&&y.m.c.l==null?'Входят в общий итог':'']),...y.park.facts.map(p=>[name,p.source,p.value,null,p.reserve,'Заявлено в источнике',scopeNames[p.scope]])])],
  'Контроль · сигналы':[['Вариант','Вопрос','Результат','Статус'],...v.list.flatMap(({name,data:y})=>signals(y).map(row=>[name,...row]))],
  'Контроль · карта':[['Вариант','Основной ЗУ','Ввод, м²','Координаты, м²','Разница, м²','Слой в пределах основного ЗУ','Режим','Пересечение, м²','Источник'],...v.list.flatMap(({name,data:y})=>{const g=y.geo36;if(!g)return [[name,y.land.main.cad,y.land.main.area,null,null,'Для участка нет однозначной геометрии']];return (g.zones.length?g.zones:[{}]).map(x=>[name,g.cad,y.land.main.area,g.area,g.delta,x.name||'Нет слоёв для проверки',Map30.modes[x.mode],x.area,g.source])})],
  'Контроль · формулы':[['Вариант','Показатель','Правило и входные данные','Результат'],...v.list.flatMap(({name,data:y})=>[
   [name,'Места жилья',Regional.formula(Model.options(y.s))+' S = '+count(y.t.area,2)+' м², Q = '+count(y.t.apartments)+', N = '+count(y.m.c.pop)+'. '+(y.s.opt.scope==='separate'?'Округление по ЗУ.':'Округление по общему контуру.'),y.park.total],
   [name,'Коммерция',y.park.na?'Без коммерции':y.s.audit?.publicRef||'Требуются функции и расчёт по назначению',y.park.na?0:y.m.v.publicNeed],
   [name,'Жители',Regional.tver(y.s.opt)?'Контроль по п. 97 РНГП. ДПТ — округлить S/35 вверх. ПД — округлить максимум S/35 и 1,4 × Q вверх.':'По выбранному профилю и режиму ввода',y.m.c.pop],
   [name,'КЗ, %','100 × пятно / площадь ЗУ. Уточнить границы.',y.t.kz],
   [name,'КПЗ','Надземная площадь / площадь ЗУ. Проверить состав площадей по ПЗЗ.',y.t.density],
   [name,'Спорт, м²',Regional.tver(y.s.opt)?'Контрольное население × '+({lot:0.5,quarter:0.6,micro:0.7}[y.s.opt.contour]??0.5)+' м²/чел. Применимость сверить по территории.':'Ориентир регионального профиля',y.m.c.sport]
  ])],
  'Нормы · верификация':Norm39.rows(),
  'Нормы · реестр':[['Территория','Документ','Редакция / раздел','Что проверять · '+Norms36.date,'Источник'],...Object.entries(Norms36.local).flatMap(([k,list])=>list.map(r=>[Regional.profiles[k].city,...r])),...Norms36.general.map(r=>['РФ · по применимости',...r])],
  'ТЭП · дома':[['Вариант','Дом / группа','Этажность','Квартиры, м²','Коммерция, м²','Продажи, м²','Квартиры','Жители','Надземная, м²','Пятно, м²','Примечание'],
   ...v.list.flatMap(({name,data:y})=>y.m.vs.map((h,i)=>[name,h.name, X.n(y.s.houses[i].floors), h.area,h.commercial,h.sales,h.apartments,h.population,h.gfa,h.footprint,y.src]))],
  'Сети · три значения':[['Вариант','Профиль','Система','Расчёт или часть','Ед. расчёта','Что посчитано','Запрос','Ед. ввода','Лимит','Запас по ТУ','Организация','Точка','ТУ','Статус'],
   ...v.list.flatMap(({name,data:y})=>y.systems.map(h=>[name,y.rs.label,h.short,h.estimate,h.calcUnit,h.calcLabel,h.requested,h.unit,h.limit,h.delta,h.org,h.point,h.ref,h.status54||title(h.state)]))],
  'Основания':[['Вариант','Проверка','Источник','Требует уточнения','Отметка'],...v.list.flatMap(({name,data:y})=>reqs.map(([k,l])=>[name,l,y.checks[k].src,y.checks[k].note,y.checks[k].pinned?'Да':'Не проверено']))],
  'Благоустройство и соц.':[['Вариант','Показатель','Ориентир','Факт / ввод','Разница','Ед.'],...v.list.flatMap(({name,data:y})=>[[name,'Жители для контрольного расчёта',y.m.c.pop,y.t.people,null,'чел.'],...y.amen.rows.map(r=>[name,r.label,r.target,r.fact,r.delta,r.unit])])]
 };
 return {...data,...Quick55.sheets(z.s),...Input60.sheets(z.s),...(typeof Compare64==='object'?Compare64.sheets(z.s):{}),...(typeof Wizard64==='object'?Wizard64.sheets(z.s):{}),...(typeof Kit64==='object'?Kit64.sheets(z.s):{}),...(typeof Provenance65==='object'?Provenance65.sheets(z.s):{}),...(typeof Integrity65==='object'?Integrity65.sheets(z.s):{}),...(typeof Report65==='object'?Report65.sheets(z.s,z):{}),...(typeof Concept63Export==='object'?Concept63Export.sheets(z.s,z.rs):{}),...Schema60.sheets(z.s),...Power60.sheets(z.s),'Климатический паспорт':Profiles60.climateRows(z.s.opt.region,z.s.rso32?.profiles?.[z.s.rso32.active]?.systems?.heat?.heatTi56??z.s.gip?.normative?.quick?.tInside),...Review37.sheets(v),...Review34UI.sheets(z.s,Core27.snapshot(z.s)),...RSOUI.sheets(z.s),'Полные данные':NGSnapshot.rows([{id:'current',variant:docName(z.s),snapshot:z.s}])};
}
function printable(v){
 const z=v.current,b=v.list[0]?.data.t.sales;
 return '<section class="d35-print"><header><p>НОВЫЙ ГОРОД / РЕШЕНИЕ ПО УЧАСТКУ · ' + NGRelease.version + '</p><h1>'+H(z.s.opt.name.slice(0,105))+'</h1><p>'+H(Regional.profile(z.s.opt).city)+' · '+H(title(z.status))+'</p></header>'+
 '<h2>Следующий шаг</h2><p>'+H(z.advice)+'</p><h2>Варианты · парковка жилья без коммерции</h2>'+table(['Вариант','ЗУ, га','Эт.','Квартир','Продажа, м²','Δ, м²','Мест по расчёту'],v.list.map(r=>{const t=r.data.t;return [r.name+(r.current?' · открыт':''),ha(t.land),t.max,t.apartments,t.sales,t.sales!=null&&b!=null?+(t.sales-b).toFixed(2):null,r.data.park.total]}))+
 '<p>'+H([...new Set(v.list.map(r=>Regional.profile(r.data.s.opt).city+', '+(r.data.s.opt.stage==='pd'?'ПД':'ДПТ')+', '+r.data.park.scope.toLowerCase()))].length===1?'Для всех вариантов — '+Regional.profile(z.s.opt).city+', '+(z.s.opt.stage==='pd'?'ПД':'ДПТ')+', '+z.park.scope.toLowerCase():v.list.map(r=>r.name+' — '+Regional.profile(r.data.s.opt).city+', '+(r.data.s.opt.stage==='pd'?'ПД':'ДПТ')+', '+r.data.park.scope.toLowerCase()).join(' / '))+'</p>'+
 '<h2>Открытый вариант · '+H(docName(z.s))+'</h2><p>Основной ЗУ '+count(z.land.legal,2)+' м². Проектный контур '+count(z.land.project,2)+' м². '+H(z.src)+'</p>'+
 '<p>По жилью '+count(z.park.total)+' м/м'+(z.m.c.g!=null?' ('+(z.m.c.l!=null?count(z.m.c.l)+' длительных и ':'в том числе ')+count(z.m.c.g)+' гостевых)':'')+'. '+(z.park.project==null?'Сопоставимое число мест в проекте пока неизвестно.':'Сопоставимый проект — '+count(z.park.project)+' м/м.')+' Коммерция — '+(z.park.na?'без потребности':count(z.t.commercial,2)+' м², потребность '+(z.m.v.publicNeed==null?'не определена':count(z.m.v.publicNeed)+' м/м'))+'.</p>'+
 '<ul>'+z.gates.map(g=>'<li><b>'+H(g.name)+' · '+H(g.k==='amen'&&g.state==='confirmed'?'Арифметически выполнено':title(g.state))+'</b>. '+H(g.detail)+'</li>').join('')+'</ul>'+
 '<p>Жители для контроля — '+count(z.m.c.pop)+', по ТЭП — '+count(z.t.people)+'. '+H(signals(z).filter(a=>a[0].startsWith('Участок ')).map(a=>a[1]).join(' '))+'</p>'+
 (z.park.facts.length?'<h2>Документы по парковке · резерв отдельно</h2>'+z.park.facts.map(x=>'<p><b>'+count(x.value)+' · '+H(scopeNames[x.scope])+'</b>, резерв '+count(x.reserve)+' — '+H(x.source)+'</p>').join(''):'')+
 (z.quick55?.eligible?'<h2>Условная оценка потенциала</h2>'+ (z.quick55.error?'<p>'+H(z.quick55.error)+'</p>':table(['Показатель','Ед.',...z.quick55.rows.map(r=>r.name)],Quick55.records(z.quick55).filter(r=>r[0]!=='Что проверить')))+'<p>Предварительно, не проектные показатели.</p>':'')+Review37.paper(z)+
 (z.concept63?.eligible&&typeof Concept63Export==='object'?'<h2>Инженерные ориентиры концепции</h2><p>Не расчёт на вводе, не запрос и не ТУ. Не использовать для согласования без проверки.</p>'+table(['Система','Ориентир','Ед.','Состав','Основание','Статус','Уточнить'],Concept63Export.rows(z.concept63).slice(1)):'')+
 '<h2>Методика · '+Norms36.date+'</h2><p>'+H(Regional.formula(Model.options(z.s)))+'</p>'+
 (z.s.opt.reduction==='confirmed'&&Regional.tver(z.s.opt)?'<p>Условная поправка 20% · '+H(z.s.audit?.reductionRef36||'нет основания, использовать только для сравнения')+'</p>':'')+
 '<p class="foot35">Предпроектная оценка. Не подтверждает согласуемость застройки, резерв сети или готовность к подаче. Подробные основания и расчёты: инженерный Excel.</p></section>';
}
const note=(s)=>{const a=$('d35Status');if(a)a.textContent=s};
const redraw=(keep='')=>{Studio.go('home');if(keep&&$(keep)){$(keep).open=true;$(keep).scrollIntoView({block:'nearest'})}};
const get=(f,k)=>String(f.get(k)||'').trim();
const bn=(f,k)=>get(f,k)===''?'':X.nonneg(get(f,k));
const pn=(f,k)=>get(f,k)===''?'':X.places(get(f,k));
function readLand(form,z){
 const f=new FormData(form),l=z.land;
 return {main:{cad:get(f,'cad'),area:bn(f,'area'),source:get(f,'source'),checked:f.has('mainOK')},parts:l.parts.map((_,i)=>({cad:get(f,'cad'+i),label:get(f,'label'+i),area:bn(f,'area'+i),source:get(f,'source'+i),part:f.has('part'+i),checked:f.has('okay'+i)})),mode:get(f,'contour')==='project'?'project':'legal'};
}
function readParks(form,z){
 const f=new FormData(form);
 return {shared:{long:pn(f,'long'),short:pn(f,'guest'),publicActual:pn(f,'commerce'),publicNeed:pn(f,'commerceNeed'),longIn:pn(f,'longIn'),shortIn:pn(f,'shortIn'),publicIn:pn(f,'publicIn')},audit:Object.fromEntries(['publicRef','outsidePpt','openGuest','longWalk','shortWalk','publicWalk','reductionRef36'].filter(k=>f.has(k)).map(k=>[k,get(f,k)])),parks:z.d.parks.map((_,i)=>({value:pn(f,'value'+i),reserve:pn(f,'reserve'+i),source:get(f,'psource'+i),scope:get(f,'scope'+i)}))};
}
function installLand(v){
 if(state.opt.scope==='separate')throw Error('Для независимых ЗУ задайте площадь каждого дома / ЗУ на вкладке ТЭП.');
 const l=X.contour(v);
 const cadGood=/^\d{2}:\d{2}:\d{6,7}:\d+$/;
 if(v.main.cad&&!cadGood.test(v.main.cad)||v.parts.some(p=>p.cad&&!cadGood.test(p.cad)))throw Error('Укажите кадастровые номера в формате 69:99:9999999:999999999999.');
 if(l.area==null)throw Error(l.duplicates?'Повторяется участок или не хватает кадастрового номера / обозначения части.':'Заполните положительную площадь активного контура.');
 if(v.main.checked&&!l.main.source||v.parts.some(p=>p.checked&&(!p.source||p.part&&!p.label)))throw Error('Для подтверждения укажите источник и обозначение части.');
 const site=state.planning.site;
 const newCad=(l.active==='project'?[l.main.cad,...l.parts.map(p=>p.cad)]:[l.main.cad]).filter(Boolean).join(', ');
 const d=draft(state);
 const old=Review34.stamp(d.land),current=Review34.stamp(v),change=old!==current||Math.abs((X.n(state.shared.land)??0)-l.area)>.001||site.cad!==newCad;
 state.shared.land=l.area;
 if(newCad)site.cad=newCad;
 if(state.gip?.land&&l.main.cad&&!state.gip.land.cad)state.gip.land.cad=l.main.cad;
 if(change&&state.review34){state.review34.useGeometry=false;state.review34.layers='none';delete state.review34.geometryStamp;delete state.review34.geometryContext}
 if(change&&state.planning?.potential?.profile)state.planning.potential.profile.accepted=false;
 if(change&&state.linkLand27===false)state.linkLand27=true;
 state.decision35={...d,land:v};
}
function applyParking(v){
 if(state.opt.scope==='separate')throw Error('На отдельных ЗУ редактируйте парковку по каждому дому / ЗУ в ТЭП. Источники можно сохранить отдельно.');
 if(Object.values(v.shared).some(x=>x===null)||v.parks.some(x=>x.value===null||x.reserve===null))throw Error('Парковочные места должны быть целыми неотрицательными числами.');
 const z=draft(state);
 const v2=Model.aggregate(state.houses,Model.options(state),state.shared,state.audit).v;
 for(const [key,num] of Object.entries(v.shared)){
  if(num===''&&v2[key]!=null&&X.n(state.shared[key])==null)continue;
  state.shared[key]=num;
 }
 state.audit={...state.audit,...v.audit};state.decision35={...z,parks:v.parks};delete state.decision35.mainParkingDraft;
}
function makeCheck(form,z){
 const f=new FormData(form),stamp=mark35(state,z.land,z.park),p={};
 for(const [k,l] of reqs){
  const src=get(f,k+'Src'),comment=get(f,k+'Note'),checked=f.has(k+'OK');
  if(checked&&!src)throw Error('Для отметки «'+l+'» нужен источник.');
  if(checked&&k!=='park'&&(!z.land.ready||z.splitMismatch||state.opt.scope==='separate'))throw Error('Сначала подтвердите и примените границы расчёта.');
  if(checked&&k==='park'&&(z.park.overlap||z.park.inconsistent||z.park.missing.length||z.park.short.length||state.opt.scope==='separate'))throw Error('Парковку нельзя подтвердить: ' + ([...z.park.conflicts,...z.park.short,...z.park.missing].join(' · ')||'Требуется проверка каждого ЗУ.'));
  p[k]={src,note:comment,stamp:checked?stamp:''};
 }
 const tepSource=get(f,'tepSource');
 state.decision35={...z.d,checks:p,next:get(f,'next'),tepSource,tepStamp:tepSource?tepStamp(state):''};
 const fresh=mark35(state);for(const [k,q] of Object.entries(p))if(q.stamp)q.stamp=(stamp!==fresh&&z.checks[k].pinned)?'expired':fresh;
 if(fresh!==stamp&&z.d.next&&z.d.next===get(f,'next')){state.decision35.adviceStamp='expired';return}
 state.decision35.adviceStamp=get(f,'next')?fresh:'';
}
const mint=()=>'v'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function keepCurrent(s){
 const d=draft(s);
 const active=d.active||mint(),snap=cleanS(s);
 let slots=d.slots.map(r=>r.id===active?{...r,snapshot:snap}:r);
 if(!slots.some(r=>r.id===active))slots=[{id:active,name:docName(s),snapshot:snap},...slots];
 return {active,slots};
}
function swap(id){
 const b=keepCurrent(state),r=b.slots.find(x=>x.id===id);
 if(!r)return;
 const s=A.normalize(NGSnapshot.validate(cp(r.snapshot)));
 s.decision35={...draft(s),slots:b.slots,active:r.id};
 state=s;render();storeCurrent();redraw();note('Открыт вариант «'+r.name+'».');
}
function backup(){
 A.download(new Blob([JSON.stringify(NGSnapshot.pack([{id:'current',variant:docName(state),snapshot:state}]),null,2)],{type:'application/json'}),'Решение_и_варианты_' + NGRelease.version + '.json');
}
function saveCase(){
 const name=prompt('Назовите новый вариант. Текущий останется в сравнении.',docName(state)+' · копия')?.trim().slice(0,105);
 if(!name)return;
 const b=keepCurrent(state);
 if(b.slots.length>=8)throw Error('В сравнении до 8 вариантов. Скачайте резервную копию перед началом нового проекта.');
 if(b.slots.some(r=>r.name===name))throw Error('Вариант с таким названием уже есть.');
 const id=mint(),snap=cleanS(state);
 snap.decision35.label=name;
 state.decision35={...draft(state),label:name,slots:[...b.slots,{id,name,snapshot:snap}],active:id};
 storeCurrent();redraw();note('Вариант сохранён. Теперь можно менять его исходные без изменения первого.');
}
async function ingest(files){
 const start=state,before=JSON.stringify(start);
 if(!files.length)return;
 const current=keepCurrent(start);
 const incoming=(await Promise.all(files.map(async f=>{
  if(f.size>8*1024*1024)throw Error('Каждый файл сценария должен быть не больше 8 МиБ.');
  return NGSnapshot.unpack(JSON.parse((await f.text()).replace(/^\uFEFF/,'')));
 }))).flat();
 const empty=!PlanningEngine.study(start).hasTEP&&!PlanningEngine.study(start).land&&!draft(start).slots.length;
 const slots=empty?[]:[...current.slots];
 for(const r of incoming){
  if(slots.length>=8)throw Error('Не более 8 вариантов. Импорт отменён без изменения проекта.');
  const id=mint(),snapshot=cleanS(A.normalize(NGSnapshot.validate(r.snapshot))),name=(r.variant||docName(snapshot)).trim().slice(0,105)||'Импорт';
  const display=slots.some(a=>a.name===name)?name.slice(0,96)+' · '+(slots.length+1):name;
  snapshot.decision35.label=display;
  slots.push({id,name:display,snapshot});
 }
 if(start!==state||JSON.stringify(start)!==before)throw Error('Проект изменился во время импорта; повторите.');
 if(empty){const r=slots[0];state=A.normalize(cp(r.snapshot));state.decision35={...draft(state),slots,active:r.id};render()}
 else state.decision35={...draft(state),slots,active:current.active};
 storeCurrent();redraw();note('Добавлено вариантов: '+incoming.length+'.');
}
document.addEventListener('change',e=>{if(e.target.id!=='d35Import')return;const files=Array.from(e.target.files||[]);e.target.value='';ingest(files).catch(x=>note(x.message));});
document.addEventListener('submit',e=>{
 const id=e.target.id;if(!['d35LandForm','d35Parks','d35Checks'].includes(id))return;
 e.preventDefault();
 try{
  const z=model(state);
  if(id==='d35LandForm'){installLand(readLand(e.target,z));render();storeCurrent();redraw('d35Land');note('Активная площадь передана в расчёты. Нагрузки по людям и ТЭП не изменяются только из-за площади ЗУ.')}
  if(id==='d35Parks'){applyParking(readParks(e.target,z));render();storeCurrent();redraw('d35Parking');note('Парковка сохранена.')}
  if(id==='d35Checks'){makeCheck(e.target,z);storeCurrent();redraw('d35Proof');note('Основания сохранены.')}
 }catch(x){note(x.message);alert(x.message)}
});
document.addEventListener('click',e=>{
 const k=e.target.closest('button[data-decision35]')?.dataset.decision35;
 if(!k)return;
 try{
  if(k==='package'||k==='book'||k==='pdf'){
   const v=models(state),fn=state.opt.name.replace(/[^а-яА-ЯёЁa-zA-Z0-9 _.-]/g,'').slice(0,55)||'Участок';
   if(k!=='pdf')A.download(NGExcel.write(excel(v)),fn+' · инженерный ' + NGRelease.version + '.xlsx');
   if(k!=='book')Studio.paper(printable(v),'@page{size:auto;margin:12mm 0}');
  }
  if(k==='copy42'){
   const v=models(state),z=v.current,q=z.quick55?.selected,name=v.list.find(r=>r.current)?.name||docName(state),text=q?exec42.digest({...z,t:{...z.t,sales:null,area:q.area,apartments:q.q}},name+' · '+q.name+' (условная оценка)'):exec42.digest(z,name);
   const fallback=()=>{note('Сводка готова для копирования.');const msg=$('d35Status');const t=document.createElement('textarea');t.value=text;t.readOnly=true;t.rows=7;t.setAttribute('aria-label','Сводка по участку');t.style.width='100%';msg.append(t);t.focus();t.select()};
   if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>note('Сводка скопирована.')).catch(fallback);else fallback();
  }
  if(k==='backup')backup();
  if(k==='saveCase')saveCase();
  if(k.startsWith('use:'))swap(k.slice(4));
  if(k.startsWith('remove:')){
   const d=draft(state),row=d.slots.find(r=>r.id===k.slice(7));
   if(row&&row.id!==d.active&&confirm('Убрать «'+row.name+'» из сравнения? Скачанные резервные копии не меняются.')){
    state.decision35={...d,slots:d.slots.filter(r=>r!==row)};storeCurrent();redraw();note('Вариант убран из сравнения.');
   }
  }
  if(k==='addPart'||k.startsWith('dropPart:')){
   const form=$('d35LandForm');if(!form.reportValidity())return;
   const d=draft(state),v=readLand(form,model(state));
   if(k==='addPart'){if(v.parts.length>=20)throw Error('Не более 20 частей.');v.parts.push({})}
   else v.parts.splice(Number(k.split(':')[1]),1);
   state.decision35={...d,land:v};storeCurrent();redraw('d35Land');note('Сохранён черновик контура. Примените площадь для пересчёта ТЭП.');
  }
  if(k==='addPark'||k.startsWith('dropPark:')){
   const form=$('d35Parks');if(!form.reportValidity())return;
   const d=draft(state),v=readParks(form,model(state));
   if(k==='addPark'){if(v.parks.length>=25)throw Error('Не более 25 источников.');v.parks.push({})}
   else v.parks.splice(Number(k.split(':')[1]),1);
   const mainParkingDraft=v.shared;
   state.audit={...state.audit,...v.audit};state.decision35={...d,parks:v.parks,mainParkingDraft};storeCurrent();redraw('d35Parking');note('Редактирование ведомости. Сохраните парковку после проверки.');
  }
 }catch(x){note(x.message);alert(x.message)}
});
window.Decision35={normView,signals,view,networks,model,models,excel,printable};
})();
