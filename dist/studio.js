(function(){
if(!document.body||!window.Desk)return;
const C=Core27,A=AuditUI,P=PotentialUI,H=esc,N=(v,d=0)=>Number.isFinite(v)?fmt(v,d):'—',B=(id,t,c='')=>'<button type="button" class="'+c+'" data-act="'+id+'">'+t+'</button>',btn=(id,t)=>B('go-'+id,t),field=(id,t,v='',type='number')=>'<label>'+t+'<input id="'+id+'" type="'+type+'" '+(type==='number'?'min="0" step="any"':'maxlength="140"')+' value="'+H(v)+'"></label>',select=(id,t,items,val)=>'<label>'+t+'<select id="'+id+'">'+items.map(([k,l])=>'<option value="'+H(k)+'" '+(String(k)===String(val)?'selected':'')+'>'+H(l)+'</option>').join('')+'</select></label>';
const refs=[["СП 10.13130.2020 · ВПВ","Изменение № 1 с 01.09.2026","https://protect.gost.ru/sp/changesdetails/2a55b7f6-0322-4573-9aa0-6a2979e7a130"],["СП 30.13330.2020", "Действует по карточке Росстандарта", "https://protect.gost.ru/sp/details/8cd57a35-8503-4bb8-802a-324b64f3e0e7"], ["СП 32.13330.2018", "Действует по карточке Росстандарта", "https://protect.gost.ru/sp/details/cf3b6ea5-c63b-4aa4-9dd3-4295fcaef945"], ["СП 60.13330.2020", "Действует по карточке Росстандарта", "https://protect.gost.ru/sp/details/b00f766e-b861-4cc7-a448-c65906490262"], ["СП 124.13330.2012", "Действует по карточке Росстандарта", "https://protect.gost.ru/sp/details/3beab279-af2e-4b6f-8fe7-c5886245fbfa"], ["СП 8.13130.2020", "Действует по карточке Росстандарта", "https://protect.gost.ru/sp/details/d1901f3f-07ed-46c2-8d81-65b601772eaa"], ["СП 256.1325800.2016", "Действует по карточке Росстандарта", "https://protect.gost.ru/sp/details/27f20b47-7456-496e-9e1d-8011ddb4a956"]];
const engineerTabs=[
 {key:'land',title:'1. Участок и исходные',main:'go-plot',items:{plot:'Ограничения и нормы',concept796:'Концепция застройки',radar:'Радар участков',gipland:'ГПЗУ и документы',cad29:'Кадастр / ЕГРН',wizard:'Параметры проекта',map30:'Карта участка',geometry:'Генплан'}},
 {key:'tep',title:'2. ТЭП и варианты',main:'go-calc',items:{calc:'Дома и ТЭП',planning:'Концепции',opt49:'Подбор вариантов',land:'Баланс',compare:'Сравнить контуры',reverse:'Обратный расчёт',economic:'Экономика'}},
 {key:'network',title:'3. Сети и ТУ',main:'go-eng',items:{eng:'Все инженерные сети',gipeng:'Расчёты и заявки',vk31:'ВК по этапам',engineering:'Подробные нагрузки'}},
 {key:'release',title:'4. Проверка и выпуск',main:'go-ready53',items:{ready53:'Готовность к проверке',reports:'Отчёты и комплект РСО',history50:'История версий',audit:'Аудит ТЭП',norms:'Нормативы',giprules:'Свои правила',workflow:'Паспорт и риски',gipreport:'Заключение',registry:'Реестр ЖК',standards:'СТО и портфель'}}
];
const managerTabs=[
 {key:'decision',title:'Решение',main:'go-home',items:{home:'Решение по участку'}},
 {key:'land',title:'Участок',main:'go-plot',items:{plot:'Сводка участка',concept796:'Концепция застройки',radar:'Радар участков'}},
 {key:'network',title:'Сети и ТУ',main:'go-eng',items:{eng:'Сводка сетей'}},
 {key:'reports',title:'Отчёты',main:'go-reports',items:{reports:'Отчёты и файлы',ready53:'Готовность к решению',history50:'История версий'}}
];
const top=document.createElement('div');top.id='ng27';$('auditNav').before(top);
const app=document.createElement('div');app.id='page27';document.querySelector('main').before(app);
document.body.classList.add('studio27');
let mode=false,page='home',wizard='A',freshStart=false,restore=null,records=[],printHTML='',prior=null;
let work79Legacy=false,work79Draft=null,radarMount=null;
function closeRadar(){radarMount?.destroy();radarMount=null;}
const reg=()=>Object.entries(R.profiles).map(([k,v])=>[k,v.region+' · '+v.city]);
const table=rows=>'<div class="scroll"><table>'+rows.map((r,i)=>'<tr>'+r.map(v=>i?'<td>'+H(typeof v==='number'?N(v,Number.isInteger(v)?0:2):v??'—')+'</td>':'<th>'+H(v)+'</th>').join('')+'</tr>').join('')+'</table></div>';
const box=(title,body)=>'<section class="box27"><h2>'+title+'</h2>'+body+'</section>', grid=s=>'<div class="grid27">'+s+'</div>';
const sub=(t,s='')=>'<div class="row27"><h1>'+H(t)+'</h1>'+s+'</div>';
const tabs61=()=>mode?engineerTabs:managerTabs;
const sectionFor=k=>tabs61().find(g=>Object.hasOwn(g.items,k)||(k==='electric'&&g.key==='network')||(['portfolio','registry'].includes(k)&&['reports','release'].includes(g.key)))||null;
const act61=k=>k==='wizard'?'edit':'go-'+k;
const pageName61=k=>k==='portfolio'?'Сравнение ЖК':k==='registry'?'Реестр ЖК':k==='home'?(mode?'Рабочий стол ГИПа':'Решение по участку'):k==='electric'?'ЭОМ · подробный расчёт':sectionFor(k)?.items[k]||'Исходные данные';
function refreshContour62(){
 const el=$('contextContour62');if(!el)return;
 const x=Context62.contour(state);el.textContent=x;el.title=x;
}
function basis51(){
 let info=$('basis51');
 if(!info){info=document.createElement('div');info.id='basis51';top.append(info)}
 const q=state.planning?.optimization49,ref=q?.settings,land=state.shared?.land;
 const id=state.gip?.land?.cad||state.planning?.site?.cad;
 let d;try{d=PlanningEngine.study(state)}catch(e){d=null}
 info.hidden=page==='wizard'||!!work79Draft||!q&&!id&&!land&&!d?.hasTEP&&!state.rso32;
 info.className=q?'scenario51 context62':'context62';
 const source=[q?'ТЭП и ТУ требуют подтверждения':id||land?'Исходные данные проекта':'Исходные данные уточняются',id||'ЗУ не указан',land?String(land)+' м²':null,state.opt?.stage==='dpt'?'ДПТ':'ПД',q&&ref?.doc51?[ref.doc51,ref.date51,ref.zone51,ref.expert51].filter(Boolean).join(' · '):null,q?.basis51?.applied?'Карта сохранена для повторной сверки':null].filter(Boolean).join(' / ');
 const scenario=Context62.scenario(state,d);
 info.innerHTML='<span class="context62-source" title="'+H(source)+'">'+H(source)+'</span><span class="context62-item"><small>База ТЭП</small><b id="contextScenario62" title="'+H(scenario)+'">'+H(scenario)+'</b></span><span class="context62-item"><small>Контур РСО</small><b id="contextContour62"></b></span>';
 refreshContour62();
}
function navigation(){
 const group=sectionFor(page),tabs=tabs61(),opts=group?Object.entries(group.items):[];
 const visible=opts.filter(([k])=>k!=='electric').slice(0,3);if(group&&!visible.some(([k])=>k===page)&&page!=='electric'){const match=opts.find(([k])=>k===page);if(match)visible.push(match)}
 const more=opts.filter(([k])=>!visible.some(([a])=>a===k));
 const sub=page==='home'&&!mode?'':visible.map(([k,t])=>B(act61(k),H(t),k===page?'active27':'')).join('')+(more.length?'<label class="nav61more"><span class="sr61">Все страницы раздела</span><select id="nav61more" aria-label="Все страницы раздела"><option value="">Другие задачи раздела</option>'+more.map(([k,t])=>'<option value="'+H(act61(k))+'" '+(k===page?'selected':'')+'>'+H(t)+'</option>').join('')+'</select></label>':'');
 top.innerHTML='<div class="bar27"><div class="brand27">'+document.querySelector('header img').outerHTML+'<div class="nav61brand"><strong>Оценка ЖК <small>'+NGRelease.version+'</small></strong><span class="alpha63" aria-label="Альфа-версия программы, предварительное тестирование">АЛЬФА-ВЕРСИЯ</span></div></div><div class="nav61project"><small>'+(work79Draft?'Новый проект · черновик':'Текущий проект')+'</small><b title="'+H(work79Draft?'Предыдущий проект не изменён':state.opt.name)+'">'+H(work79Draft?'Предыдущий проект не изменён':state.opt.name)+'</b></div><div class="switch27" role="group" aria-label="Режим работы">'+B('boss','Руководитель',!mode?'on':'')+B('pro','Инженер / ГИП',mode?'on':'')+'</div><div class="nav61actions">'+(mode?B('go-home','Рабочий стол',page==='home'?'on61':''):'')+B('go-registry','Реестр ЖК')+B(page==='wizard'?'go-home':'new',page==='wizard'?'Текущий проект':'Новый проект','primary')+'</div></div><div class="tabs27" aria-label="Рабочие разделы">'+tabs.map(g=>B(g.main,g.title,g===group?'sel':'')).join('')+'</div><div class="sub27"><div class="subNav27">'+(sub||'<span class="nav61crumb">'+H(pageName61(page))+'</span>')+'</div><div class="quick27"><span class="projectName27" title="'+H(state.opt.name)+'">'+H(state.opt.name)+'</span><div class="export27">'+(mode?B('d35book','Excel ↓')+B('go-reports','Отчёты ↗'):'')+'</div></div></div>';
 basis51();
 top.querySelectorAll('.switch27 button').forEach(button=>button.setAttribute('aria-pressed',String(button.classList.contains('on'))));
 top.querySelectorAll('.tabs27 button').forEach(b=>{if(b.classList.contains('sel'))b.setAttribute('aria-current','page')});
 top.querySelectorAll('.subNav27 button.active27').forEach(b=>b.setAttribute('aria-current','page'));
 const menu=$('nav61more');if(menu)menu.onchange=e=>{const k=e.target.value;if(k==='edit')click({target:{closest:()=>({dataset:{act:'edit'}})},preventDefault(){}});else if(k.startsWith('go-'))go(k.slice(3))};
 document.body.classList.toggle('pro27',mode);document.body.classList.toggle('manager61-home',!mode&&page==='home');
 if(window.Help76)Help76.mount({nav:top,host:app,read:()=>state,go,page,mode,content:false});
}
function removeIntake781(){document.querySelectorAll('[data-intake781-container]').forEach(el=>el.remove())}
function intake781(target,open=false){
 if(!target||!window.Intake781)return;
 if(target.dataset.module==='gipland'&&window.Site82){
  target.querySelector('.site82')?.remove();
  target.insertAdjacentHTML('afterbegin',Site82.view(state));
 }
 removeIntake781();
 const wrap=document.createElement('details');wrap.dataset.intake781Container='1';wrap.id='intake781Home';wrap.className='box27 i781entry';wrap.open=!!open;
 const title=document.createElement('summary');title.textContent='Загрузить исходные документы';
 const host=document.createElement('div');host.id='intake781Host';wrap.append(title,host);const passport=target.querySelector('.site82');
 if(passport)passport.after(wrap);else target.prepend(wrap);
 Intake781.mount(host,{read:()=>state,go,openTep:()=>{mode=true;go('reports')}});
}
function route(k){
 closeRadar();
 work79Draft=null;removeIntake781();mode=Role69.roleFor(mode,k);page=k;app.innerHTML='';document.body.classList.remove('own27');navigation();
 if(k==='compare')P.render();
 if(k==='norms')sources();
 if(mode&&window.Engineer61)queueMicrotask(()=>{if(page!==k)return;const host=document.querySelector('[data-module="'+k+'"]');if(host)Engineer61.enhance(host,k,state)});
 if(k==='gipland')queueMicrotask(()=>{if(page===k)intake781(document.querySelector('[data-module="gipland"]'),true)});
}
function go(k){
 if(!Role69.known(k))return;closeRadar();if(k!=='home')work79Draft=null;mode=Role69.roleFor(mode,k);
 if(!Role69.ownPage(k)){A.go(k);return}
 page=k;document.body.classList.add('own27');navigation();paint();window.scrollTo(0,0)
}
const color={red:'Дефицит / риск',amber:'Уточнить',gray:'Нет данных',green:'Проверено'};
function signals(m,max=5,print=false){const red=m.notes.filter(a=>a[0]==='red').length,n=print?Math.max(max,red):max;return '<p>Критических отклонений <b>'+red+'</b> · показано '+Math.min(n,m.notes.length)+' из '+m.notes.length+'</p>'+m.notes.slice(0,n).map(([level,msg,to])=>'<div class="alert27 '+level+'"><div><b>'+color[level]+'</b>'+H(msg)+'</div>'+(print?'':B(to==='start'?'edit':'go-'+to,'→'))+'</div>').join('')||'<p>Проверки не выполнены</p>'}
function stats(m){
 const {d,r,a,v,c}=m,project=!d.concept;
 return [['Участок, га',d.land==null?null:d.land/10000,2,d.landSource],['Квартиры, м²',r?.area??(project?v.area:null),0,r?'Сценарная площадь':'По домам'],['Квартир',r?.q??(project?v.apartments??a.apartments:null),0,r?r.fl+' этажей':'Домов · '+state.houses.length+(floors()?' / до '+floors()+' эт.':'')],['Жителей',r?.forecastPop??(project?v.population??a.people:null),0,r?'По допущению':'Ввод или оценка'],['Машино-мест',r?.parking??(project?c.total:null),0,r?'С коммерцией':'Потребность жилья'],['Продажи жилья, м²',r?.area??(project?v.sales:null),0,r?'Ориентир по квартирам':'Введённые продажи']]
}
function bars(rows){
 const max=Math.max(1,...rows.map(x=>x[1]||0));return rows.map(([l,v,u,on])=>'<div class="barrow"><span>'+H(l)+'</span><div><i style="width:'+Math.min(100,Math.max(0,100*v/max))+'%" class="'+(on?'accent':'')+'"></i></div><strong>'+N(v)+' '+H(u)+'</strong></div>').join('')
}
function homes(m){
 const {d,r,z,v,c,eco}=m;
 const risks=m.notes.filter(a=>a[0]==='red').length;
 const base=r?'Условная концепция · '+r.name+(d.balanced?' · с балансом ЗУ':' · без авторезервов'):d.concept?'Концепция не рассчитана':state.stage27==='C'?'Утверждённая документация':'ТЭП домов';
 let s=sub(state.opt.name,btn('map30','Карта участка')+'<button data-rso-open>Нагрузки РСО</button>'+B('edit','Исходные данные')+B('one','Паспорт PDF','primary'))+'<p class="meta27">'+H(R.profile(state.opt).city)+'　 /　'+H(base)+'　 /　'+(risks?'Красных сигналов · '+risks:'Применимость норм требует проверки')+'</p>';
 if(!d.land&&!d.hasTEP)return sub('Оценка нового проекта',btn('cad29','Кадастр и ограничения')+'<button data-rso-open>Нагрузки РСО</button>'+B('go-map30','Карта участка →','primary'))+start(false);
 s+='<div class="stats27">'+stats(m).map(([l,x,dp,u])=>'<div>'+H(l)+'<strong>'+N(x,dp)+'</strong><small>'+H(u)+'</small></div>').join('')+'</div>';
 let variants=(d.z.rows||[]).map((a,i)=>[a.name,a.error?null:a.q,'кв.',i===d.idx&&d.concept]);
 const left=box('Потенциал участка',bars(variants)+(d.concept?'<div class="actions27">'+variants.map(([l,,,on],i)=>B('case'+i,l,on?'active27':'')).join('')+'</div>':'')+'<p>'+(d.balanced?'Расчёт по балансу территории.':'Геометрическая оценка без автоматических резервов.')+' Подтвердите размещение зданий и ограничения по документам.</p>'+btn('compare','Сравнение по ПЗЗ →'))+
 box('Участок и инфраструктура',table([['Показатель','Расчёт','Предел'],['Застройка, %',d.kz.current,d.kz.limit],['Плотность застройки',d.kpd.current,d.kpd.limit],['Этажность',r?.fl??floors(),d.limits.floors],['Детский сад, мест',r?.doo??c.doo,null],['Школа, мест',r?.school??c.school,null]])+'<p>Места в учреждениях — потребность. Свободные мощности уточните отдельно.</p>'+btn('land','Баланс территории'));
 return s+'<div class="pair27"><div>'+left+'</div><div>'+box('Риски и следующие действия',signals(m,4)+(m.notes.length>4?'<details><summary>Открыть все замечания</summary>'+signals(m,Infinity)+'</details>':'')+btn('audit','Аудит →'))+box('Инженерные потребности',table([['Система','Ед.','Оценка'],...m.loads.map(r=>r.slice(0,3))])+btn('eng','Мощности и ТУ →'))+'</div></div>'+box('Базы расчёта и полнота данных',table(m.controls))+box('Историческая упрощённая экономика (отдельная база)',money(m)+btn('economic','Открыть экономику 0.75'))+(mode?box('Источники показателей',table(origin(m))):'');
}
function floors(){const f=state.houses.map(h=>Model.n(h.floors));return f.every(x=>x>0)?Math.max(...f):null}
function money({eco}){return [eco.revenue,eco.margin,eco.cost].every(x=>x==null)?'<p>Для оценки нужны площади продаж, цены и затраты.</p>':table([['Выручка, ₽','Затраты, ₽','Разница, ₽','Маржа, %'],[eco.revenue,eco.cost,eco.margin,eco.marginPct]])}
const simple=[['area','Площадь квартир, м²'],['apartments','Квартиры, шт.'],['population','Жители'],['commercial','Коммерция, м²'],['floors','Этажность'],['gfa','Надземная площадь, м²'],['footprint','Пятно, м²'],['sales','Продажи жилья, м²'],['long','Длительные м/м'],['short','Гостевые м/м']];
function hasCurrent(){
 const d=PlanningEngine.study(state);
 return !!(d.hasTEP||d.land||state.maps30?.length||state.parcels46?.length||state.opt.name!=='Новый ЖК'||state.gip?.land?.cad||state.opt.region!==initial().opt.region||state.houses.length!==1||state.gip?.normative?.entries?.length||state.gip?.rules?.length||Object.values(state.gip?.normative?.limits||{}).some(C.present));
}
function start(isNew){
 const s=isNew?initial():state,h=s.houses[0],site=s.planning?.site||{},p=s.planning?.potential||{},isA=wizard==='A';
 const welcome=isNew?'<div class="startTitle27"><div><h1>Новый проект</h1><p>Выберите, какие исходные данные у вас есть, и получите оценку участка, ТЭП и инженерных нагрузок.</p><p>Если есть документы, выберите регион и нажмите «Продолжить с ГПЗУ». Откроется загрузка исходных документов уже для нового проекта.</p></div></div>':'';
 const current=isNew?'<aside class="startAside27"><section class="box27"><h2>Продолжить работу</h2>'+(hasCurrent()?'<div class="resume27"><strong>'+H(state.opt.name)+'</strong><span>'+H(R.profile(state.opt).city)+'</span></div>'+B('go-home','Открыть текущий проект','primary')+B('save','Сохранить текущий в реестре'):'<p>Откройте ранее сохранённый проект или один из примеров.</p>')+B('go-registry','Реестр ЖК')+'<p class="startLocal27">Данные сохраняются в этом браузере. Перед заменой текущего проекта сохраните его в реестре или выгрузите резервную копию.</p></section><section class="box27"><h2>Загрузить проект</h2><label class="file27 startFile27">Открыть Excel / JSON<input id="import27" type="file" accept=".xlsx,.json"></label>'+B('template','Скачать шаблон Excel')+'<p class="startLocal27">Для таблицы используйте лист «Ввод» из шаблона.</p></section></aside>':'';
 const form=box(isNew?'Исходные данные':'Данные проекта','<div class="steps27 startSteps27">'+['Только участок','ТЭП архитектора','Утверждённая ПД'].map((l,i)=>'<button type="button" data-act="step'+i+'" class="'+(wizard==='ABC'[i]?'active27':'')+'" aria-pressed="'+(wizard==='ABC'[i])+'"><strong>'+l+'</strong><small>'+['Предварительный потенциал ЗУ','Сверка проекта с нормами','Проверка ПД и ТУ'][i]+'</small></button>').join('')+'</div>'+
 '<form id="form27">'+grid(field('name27','Название ЖК',s.opt.name,'text')+select('region27','Регион и муниципалитет',reg(),s.opt.region)+field('area27','Общий участок, м²',C.present(s.shared.land)?s.shared.land:PlanningEngine.study(s).land??''))+
 '<div id="more27" '+(isA?'hidden':'')+'>'+((s.houses.length===1&&h.method!=='mix')?grid(simple.map(([k,l])=>field('h27'+k,l,h[k])).join('')):'<p>Дома с квартирографией редактируются в разделе «ТЭП и проект».</p>')+
 (isNew?'':'<div class="actions27">'+B('template','Шаблон Excel')+'<label class="file27">Открыть Excel / JSON<input id="import27" type="file" accept=".xlsx,.json"></label></div>')+'</div>'+
 '<div id="tu27" '+(wizard==='C'?'':'hidden')+'>'+grid(tuFields(s))+'</div>'+
 grid(field('fn27','Функциональная зона Генплана (если известна)',p.functional,'text'))+
 '<details><summary>Зона ПЗЗ, ВРИ и кадастровый номер (если известны)</summary>'+grid(['zone','vri','cad'].map((k,i)=>field('s27'+k,['Зона ПЗЗ','ВРИ','Кадастровый номер'][i],site[k]||s.gip?.land?.[k==='vri'?'vriText':k],'text')).join(''))+'</details>'+
 '<div class="actions27"><button class="primary" type="submit">Рассчитать</button>'+B('docs','Продолжить с ГПЗУ')+(isNew?'':B('cancel','Отмена'))+'</div><p role="status" id="msg27"></p></form>');
 return isNew?welcome+'<div class="startLayout27">'+form+current+'</div>':form;
}
const tus=[['elec','Жилые вводы, кВт'],['waterAll','Вода, м³/сут'],['sewer','Стоки, м³/сут'],['heatAll','Тепло, кВт']];
function tuFields(s){return tus.map(([k,l])=>field('tu'+k,'ТУ · '+l,s.gip?.normative?.limits?.[k])).join('')+field('scheme29','Схема вводов, уровень, состав и реквизиты ТУ',s.gip?.normative?.limits?.scheme29||'','text')}
function value(id){const x=$(id);if(!x.checkValidity()||x.value!==''&&!Number.isFinite(Number(x.value)))throw Error('Проверьте поле «'+x.parentElement.textContent+'»');return x.value===''?'':Number(x.value)}
function patchTU(s){for(const [k] of tus)s.gip.normative.limits[k]=value('tu'+k);s.gip.normative.limits.scheme29=$('scheme29').value.trim()}
function replace(s){
 if(hasCurrent()&&!confirm('Открыть проект вместо текущего? Предыдущий можно вернуть до перезагрузки или следующей замены. Важный вариант сохраните в реестре.'))return false;
 prior=state;state=s;window.Focus77?.resetRoute?.();return true
}
// Single-entry 0.79. New project creation is explicit, never copies a previous site's
// evidence/engineering data, and uses the same Core27 synchronization as the wizard.
function setWorkView(kind){
 if(kind!=='legacy'&&kind!=='main')return;
 work79Legacy=kind==='legacy';work79Draft=null;
 if(work79Legacy&&!hasCurrent()){freshStart=true;wizard='A';go('wizard');return;}
 go('home')
}
function openWorkDraft(){work79Legacy=false;work79Draft=initial();go('home')}
function quickStart79(payload={}){
 if(recoveryBlocked)throw Error('Предыдущая запись защищена от перезаписи. Сохраните резервную копию и восстановите проект.');
 const areaRaw=String(payload.area??'').trim().replace(',','.');
 const documents=payload.documents===true;
 if(!areaRaw&&!documents)throw Error('Введите площадь участка или выберите создание по документам.');
 if(areaRaw&&!/^\d+(?:\.\d+)?$/.test(areaRaw))throw Error('Укажите положительную площадь участка, м².');
 const area=areaRaw?Number(areaRaw):'';
 if(areaRaw&&(!Number.isFinite(area)||area<.01||area>1e10))throw Error('Укажите площадь участка от 0,01 м² до 10 млрд м².');
 const region=String(payload.region??'');if(!Object.hasOwn(R.profiles,region))throw Error('Выберите регион из списка.');
 const cad=String(payload.cad??'').trim();
 if(cad&&!/^\d{2}:\d{2}:\d{1,12}:\d{1,12}$/.test(cad))throw Error('Проверьте кадастровый номер (один участок).');
 const draft=initial();draft.opt.region=region;draft.opt.name=String(payload.name??'').trim().slice(0,140)||'Новый ЖК';
 Object.assign(draft.opt,{reduction:'none',vMode:'ordinary',sarMode:'noDpt',nnMode:'ordinary',ev:'no'});
 draft.shared.land=area;draft.stage27='A';delete draft.link27;draft.linkLand27=true;
 draft.planning??={};draft.planning.site={cad,zone:'',vri:''};draft.gip??={};draft.gip.land??={};
 if(cad)draft.gip.land.cad=cad;
 if(payload.radarContext){if(document.querySelector('meta[name=ng-public-demo][content=true]'))throw Error('В демоверсии передача недоступна.');draft.radar82=RadarEngine.validateTransfer(payload);}
 if(!draft.economy75){
  draft.economy75=Economy75.blank();
  for(const c of draft.economy75.cases)Object.assign(c,{buildBasis:'realizable',coverage:{...Economy75.scope82}});
 }
 const prepared=payload.gpzu?Site82.prepare(draft,payload.gpzu,text=>confirm(text)):draft;
 const next=A.normalize(NGSnapshot.validate(prepared));
 if(!replace(next))throw Error('Создание отменено. Текущий проект не изменён.');
 freshStart=false;work79Draft=null;work79Legacy=false;wizard='A';
 C.sync(state);render();storeCurrent();go(documents&&!payload.gpzu?'gipland':'home')
}
function mountWork79(){
 // Previewing a new project is read-only. Files cannot be attached to a previous project.
 const pending=!!work79Draft;
 wizard=state.stage27||'A';freshStart=false;app.innerHTML='';
 const host=document.createElement('div');host.id='work79Host';app.append(host);
 Work79.mount(host,{read:()=>work79Draft||state,mode,draft:pending,isDraft:pending,go,
  quickStart:quickStart79,showLegacy:()=>setWorkView('legacy'),cancelDraft:()=>{work79Draft=null;go('home')},
  edit:()=>{work79Draft=null;freshStart=false;wizard=state.stage27||(PlanningEngine.study(state).hasTEP?'B':'A');if(wizard!=='A')mode=true;go('wizard')},
  newProject:()=>{work79Draft=null;freshStart=true;wizard='A';go('wizard')},
  openTep:()=>{mode=true;go('reports')},
  selectCase:index=>{if(work79Draft||!Number.isInteger(index)||index<0||index>2)return;try{Quick55.choose(state,index);render();storeCurrent();paint()}catch(e){alert(e.message||'Вариант недоступен. Проверьте исходные данные.')}},
  attachIntake:pending?undefined:el=>Intake781.mount(el,{read:()=>state,go,openTep:()=>{mode=true;go('reports')}})});
 if(!pending&&window.RadarUI&&state.radar82)app.insertAdjacentHTML('beforeend',RadarUI.context(state.radar82));
}
function commit(docs){
 try{
 const s=freshStart?initial():JSON.parse(JSON.stringify(state)),land=value('area27'),region=$('region27').value;
 if(!land&&wizard==='A'&&!docs)throw Error('Введите площадь участка больше нуля или продолжите с ГПЗУ.');
 if(land===0)throw Error('Площадь должна быть положительной.');
 if(region!==s.opt.region&&!freshStart&&typeof hasTerritorialLimits==='function'&&hasTerritorialLimits(s))throw Error('Для другой территории создайте новый проект, чтобы не перенести ограничения.');
 if(region!==s.opt.region)Object.assign(s.opt,{reduction:'none',vMode:'ordinary',sarMode:'noDpt',nnMode:'ordinary',ev:'no'});
 s.opt.region=region;if(wizard==='C')s.opt.stage='pd';s.opt.name=$('name27').value.trim()||'Новый ЖК';s.shared.land=land;
 s.planning=s.planning||{};const site=s.planning.site=s.planning.site||{};
 for(const k of ['cad','vri','zone'])site[k]=$('s27'+k).value.trim();
 s.gip=s.gip||{};s.gip.normative=s.gip.normative||{};s.gip.normative.limits=s.gip.normative.limits||{};
 if(wizard!=='A'&&$('h27area'))for(const [k,l] of simple){const v=value('h27'+k);if(v!==''&&(k==='floors'?(!Number.isSafeInteger(v)||v<1):M.fieldValue(k,v)===null))throw Error('Проверьте «'+l+'»');s.houses[0][k]=v}
 if(wizard==='C')patchTU(s);
 if(wizard!=='A'&&!PlanningEngine.study(s).hasTEP&&!docs)throw Error('Введите площадь квартир или число квартир. Если есть только участок, выберите первый сценарий.');
 if(s.planning.site.demo)s.planning.site={zone:site.zone,cad:site.cad,vri:site.vri};
 if(s.gip.land&&s.gip.land.land&&land!==''&&+s.gip.land.land!==+land&&!confirm('Площадь отличается от документа. Сохранить документ без изменений и считать по введённой площади?'))return;
 
 if(s.planning.potential?.profile?.accepted&&['zone','vri','cad'].some(k=>String(state.planning?.site?.[k]||'')!==String(site[k]||'')))s.planning.potential.profile.accepted=false;
 const target=wizard==='C'?'fact':'project',p=s.planning.potential;
 if(wizard!=='A'&&s.link27!==target&&Object.values(p?.[target]||{}).some(C.present)&&!confirm('Связать заполненный контур с ТЭП домов? Общие поля будут заменены, остальные сохранятся.'))return;
 if(wizard==='A'&&PlanningEngine.study(s).hasTEP)throw Error('В текущем проекте есть дома. Для отдельной оценки выберите «Новый проект» или откройте концепции.');
 if(!freshStart&&s.link27&&s.link27!==target&&wizard!=='A'&&!confirm('Предыдущий контур останется снимком. Связать дома с другой стадией?'))return;
 s.stage27=wizard;if(wizard!=='A')s.link27=target;else delete s.link27;
 if((!C.present(p?.land)&&s.linkLand27!==false)||s.linkLand27===true)s.linkLand27=true;
 if(freshStart&&!replace(s))return;state=s;
 if(!state.gip.land)state.gip.land={};
 for(const [f,k] of [['zone','zone'],['vriText','vri'],['cad','cad']])if(!C.present(state.gip.land[f])&&site[k])state.gip.land[f]=site[k];
 P.get().functional=$('fn27').value.trim();C.sync(state);render();storeCurrent();go(docs?'gipland':'home')
 }catch(e){$('msg27').textContent=e.message}
}
function origin(m){
 const rows=[['Показатель','Значение','Происхождение']],g=state.gip.land,doc=g.provenance||{},imp=state.import27||{};
 const trace=new Map(Provenance65.assess(state).rows.map(r=>[r.id,r]));
 const describe=id=>{const r=trace.get(id);return r?[r.statusLabel,r.source].filter(Boolean).join(' · '):'Ввод / проверить'};
 rows.push(['Участок, м²',m.d.land,describe('effective:land')]);
 for(const [k,v] of Object.entries(g))if(C.present(v)&&typeof v!=='object')rows.push([LandDocs.fields[k]||k,v,describe('land:'+k)]);
 state.houses.forEach((h,i)=>{for(const [k,l] of simple)if(C.present(h[k]))rows.push([h.name+' · '+l,h[k],describe('house:'+i+':'+k)]);if(h.method==='mix')rows.push([h.name+' · квартиры',M.normalize(h).apartments,'Расчёт по квартирографии'])});
 rows.push(['Статус нормативов',R.profile(state.opt).doc,R.profile(state.opt).note]);
 for(const row of m.loads)rows.push([row[0],row[2],row[2]==null?'Нет данных':row[0].includes('аналог')?'Аналог, требует подтверждения':'Расчёт по допущениям · см. паспорт']);
 for(const [k,l] of tus){const cap=state.gip.normative.limits[k];if(C.present(cap))rows.push([l,cap,'ТУ · ручной ввод, сверить документ'])}
 for(const [k,l] of [['kz','КЗ, %'],['kpd','КПЗ'],['floors','Этажность'],['density','Плотность']])rows.push([l,m.d.limits[k],m.d.sources[k]||'Уточнить по документу']);
 rows.push(['Потребность в парковке жилья',m.r?.housingPark??m.c.total,'Региональная методика / проверить применимость'],['База',m.x.source,m.r?'Сценарные допущения':'ТЭП домов']);
 return rows
}
const basis=()=>[0,1,2,3].includes(state.compareBasis28)?state.compareBasis28:0;
function deviations(){
 if(page!=='compare')return;
 
 const div=$('delta27')||document.createElement('div');div.id='delta27';$('bridge26').after(div);
 div.innerHTML='<details open><summary>Отклонения от выбранной базы</summary>'+select('base27','База сравнения',['Потенциал','Проект','Факт','Строительство'].map((l,i)=>[i,l]),basis())+'<p>Δ = значение − база. Процент рассчитывается от модуля базы. При нуле или отсутствии данных процент не выводится. Потребность зависит от населения, площадей и профиля. Нагрузки учитывают состав групп.</p>'+table(C.compare(state,basis()))+'<p>'+(state.opt.scope==='separate'?'Отдельные участки: общая площадь и колонки не обновляются из домов автоматически. Сверьте площадь выбранного участка и его ТЭП.':state.link27?'С домами связана колонка «'+(state.link27==='fact'?'Факт':'Проект')+'». Ручная правка этой колонки отсоединяет её от домов.':'Независимые значения. Для привязки домов используйте мастер проекта.')+'</p></details>';
 $('base27').onchange=e=>{state.compareBasis28=+e.target.value;storeCurrent();deviations()}
}
function sources(){
 const anchor=$('normRegister');
 if(window.Norm80UI&&anchor&&!$('norm80Host')){const host=document.createElement('div');host.id='norm80Host';anchor.before(host);Norm80UI.mount(host,{read:()=>state,go,download:A.download});}
 if($('links27'))return;
 const el=document.createElement('div');el.id='links27';$('normRegister').before(el);
 el.innerHTML='<h3>Проверка редакций · 21.12.2026</h3><p>Для инженерных систем приведены ссылки на карточки Росстандарта. Статус документа сам по себе не подтверждает актуальность каждой формулы в расчётной модели. Для региональных и местных документов проверьте редакцию и применимость. Для Твери сверяйте текст и карту отдельно. Изменение карты №604-пп применяется с 27.10.2025.</p>'+refs.map(([l,t,url])=>'<a target="_blank" rel="noopener" href="'+url+'">'+H(l+' · '+t)+'</a>').join(' · ')+Decision35.normView(state)+'<p>Профили ПЗЗ — местные ограничения после подтверждения. Проекты изменений — только сравнение. Отменённые положения не применять. При отсутствии подтверждения расчёт предварительный. Удельные ставки аналогов выделены в паспорте.</p>'
}
function portfolio(){
 const rows=[['ЖК','Регион','Вариант','га','м² квартир','м² квартир / га','Квартиры','ЭОМ, кВт','Вода, м³/сут','Сигналы риска']];
 for(const {s,x} of A.regRows()){
 const m=C.snapshot(s),l=m.d.land,a=m.v.area;
 rows.push([s.opt.name,R.profile(s.opt).city,x.variant,l>0?Math.round(l/100)/100:null,a,l>0&&a!=null?Math.round(10000*a/l):null,m.v.apartments,m.a.elec,m.a.water,m.notes.filter(n=>n[0]==='red').length])}
 return rows
}
function landSheets29(g=state.grid29){
 if(!g)return {};
 const hdr=['Номер','м² ЗУ','Остаток, м²','Кв. без','Кв. с','Δ кв.','Жильё без, м²','Жильё с, м²','Δ м²','М/м без','М/м с','Вывод'];
 const rows=[hdr],reg=[['Номер','Территория','Зона и ВРИ','Ограничение','Основание','Дата']];
 const unique=Cad29.list(g.query,g.region);
 for(const id of unique){
  const r=g.items.find(x=>x.cad===id&&x.region===g.region);
  if(!r){rows.push([id,...Array(10).fill(null),'Нет карточки · не проверено']);continue}
  const {a,b,land,remain,status,warnings,rules,delta,loss}=Cad29.calc(r);
  rows.push([id,land,remain,a.q,b.q,delta,a.v?.area,b.v?.area,loss,a.park,b.park,status+(warnings.length?' · пробелы в данных':'')]);
  for(const t of [...rules,...Object.keys(Cad29.terms).filter(k=>C.present(r[k])).map(k=>Cad29.terms[k]+' · '+r[k]),r.detail,...warnings].filter(Boolean))reg.push([id,R.profiles[r.region].city,(r.zone||'—')+' · '+vri29[r.vri],t,r.source,r.date]);
 }
 return {'Кадастр · сравнение':rows,'Режимы участков':reg,'Условия кадастра':[['Метод'],[note29],[R.formula({region:g.region,stage:'pd',reduction:'none',housingClass:'standard'})]]};
}
const vri29={unknown:'Не проверен',allowed:'МКД допускается',prohibited:'МКД запрещён',conditional:'Условно разрешён'};
const note29='Каждый ЗУ отдельно. Стадия ПД, стандартное жильё, без снижения. В обеих колонках сохраняются региональная методика и баланс. База без местных ограничений — до 10 этажей, КЗ 28%, 48 м²/кв., 2 чел./кв., выход жилья 74%, коммерция 5%, проезды 15%, 30% мест под землёй, 25 м²/место. Высота этажа 3,3 м плюс 2 м. Колонка «с» учитывает введённые пределы и однократно вычитает объединение зон из доступной площади. Пустое исключение в модели даёт нулевой вычет, остаток неизвестен. Δ = с − без. Парковки только для жилья. Условия согласования не переводятся в метры. Геометрия размещения не проверена.';
function cadPage29(){
 const cur=state.grid29||{items:[],region:state.opt.region,query:state.gip.land.cad||state.planning.site.cad||''};
 const items=cur.items.slice(),doc=state.gip.land;
 const renderResult=()=>{
  const sheets=landSheets29(state.grid29),el=$('out29');
  el.innerHTML=sheets['Кадастр · сравнение']?box('Влияние ограничений · '+H(R.profiles[state.grid29.region].city),table(sheets['Кадастр · сравнение'])+'<p>'+H(note29)+'</p>'+B('pdf29','Печать / PDF')+B('xls29','Excel по участкам'))+box('Условия по документам',table(sheets['Режимы участков'])):'';
  if($('out29').querySelector('[data-act=pdf29]')){
   el.querySelector('[data-act=pdf29]').onclick=()=>paper('<h1>Проверка участков · '+H(R.profiles[state.grid29.region].city)+'</h1>'+Object.entries(sheets).map(([k,t])=>'<h2>'+H(k)+'</h2>'+table(t)).join(''));
   el.querySelector('[data-act=xls29]').onclick=()=>A.download(NGExcel.write(sheets),'Участки_' + NGRelease.version + '.xlsx');
  }
 };
 app.innerHTML=sub('Кадастр и ограничения',btn('map30','Карта участка')+btn('gipland','ГПЗУ и документы'))+box('Поиск по локальным карточкам','<p>Выберите территорию и укажите номера через пробел или точку с запятой. Для первого поиска заполните карточку или загрузите JSON. Сетевых запросов нет. Данные этого раздела хранятся в проекте отдельно от ТЭП домов.</p>'+grid(select('cr29','Регион и муниципалитет',reg(),cur.region)+'<label>Кадастровые номера<textarea rows="2" maxlength="4000" id="cq29" placeholder="69:99:9999999:999999999998">'+H(cur.query)+'</textarea></label>')+'<div class="actions27">'+B('find29','Проверить номера','primary')+B('open29','Открыть первый номер')+B('example29','Скачать пример JSON')+'<label class="file27">Загрузить карточки<input type="file" id="file29" accept=".json"></label>'+B('save29','Скачать карточки')+'</div><p id="msg29" role="status"></p><p id="lib29"></p>')+'<div id="out29"></div><details id="ed29" class="box27"><summary>Добавить или изменить карточку участка</summary><div id="form29"></div><p id="err29" class="bad"></p></details>'+box('Где сверить данные','<p>Откройте <a href="https://nspd.gov.ru/" target="_blank" rel="noopener noreferrer">НСПД</a>, сверьте ЕГРН и ГПЗУ, найдите действующие ПЗЗ и границы зон. Для СЗЗ проверьте решение Роспотребнадзора, для ОКН — акты органа охраны. Введите площадь объединения запрещённых частей внутри ЗУ без повторного вычитания пересечений.</p>');
 const el=id=>app.querySelector('[data-act='+id+']'),region=()=>$('cr29').value,query=()=>$('cq29').value,ids=()=>Cad29.list(query(),region());
 function message(s){$('msg29').textContent=s}
 function safe(fn){try{fn()}catch(e){message(e.message);$('err29').textContent=e.message}}
 function show(){ $('lib29').textContent='Карточек в проекте · '+items.length+'   /   '+items.filter(r=>r.region===region()).map(r=>r.cad).join('   ')}
 function save(numbers,newItems=items){
  const g=Cad29.validGrid({items:newItems,region:region(),query:numbers.join('; ')});
  state.grid29=g;storeCurrent();$('cq29').value=g.query;renderResult();show();message(R.profiles[g.region].city+' · уникальных номеров '+numbers.length+' · найдено '+numbers.filter(id=>g.items.some(r=>r.region===g.region&&r.cad===id)).length);
 }
 const blank={vri:'unknown',szz:'unknown',okn:'unknown',other:'unknown',lines:'unknown'};
 function edit(r){
  const f=(k,l,type='text')=>field('z29'+k,l,r[k]??'',type);
  $('form29').innerHTML='<p>'+H(R.profiles[region()].city)+' · пределы вводите только по документам. Ноль означает фактическое значение.</p>'+grid(f('cad','Один кадастровый номер')+f('zone','Зона ПЗЗ и ВРИ')+select('z29vri','Возможность МКД',Object.entries(vri29),r.vri)+f('source','Документ, номер и пункт')+f('date','Дата проверки','date')+Object.entries(Cad29.terms).map(([k,l])=>f(k,l,'number')).join('')+Object.entries(Cad29.layer).map(([k,l])=>select('z29'+k,l,Object.entries(Cad29.regimes),r[k])).join(''))+'<label>Условия, объекты, номера зон и основания по каждой зоне<textarea rows="3" maxlength="800" id="z29detail">'+H(r.detail||'')+'</textarea></label><div class="actions27">'+B('put29','Сохранить и рассчитать','primary')+B('doc29','Заполнить из паспорта проекта')+'</div>';
  el('put29').onclick=()=>safe(()=>{
   const x={region:region()};for(const input of $('form29').querySelectorAll('input,select,textarea')){if(!input.checkValidity())throw Error('Проверьте числовые поля');x[input.id.slice(3)]=input.value.trim()}
   Cad29.check(x);
   const i=items.findIndex(v=>v.cad===x.cad&&v.region===x.region);
   if(i>=0&&!confirm('Заменить карточку '+x.cad+'?'))return;
   if(i<0&&items.length>=300)throw Error('В проекте уже 300 карточек.');
   let nums=[x.cad];try{if(ids().includes(x.cad))nums=ids()}catch{}items[i<0?items.length:i]=x;save(nums);$('ed29').open=false;$('out29').scrollIntoView();
  });
  el('doc29').onclick=()=>safe(()=>{
   if(region()!==state.opt.region)throw Error('Регион паспорта отличается от выбранного.');
   edit({...blank,cad:doc.cad||'',land:doc.land??state.shared.land,excluded:doc.union==='yes'?doc.excluded:'',zone:doc.zone,vri:doc.vri||'unknown',height:doc.maxHeight,floors:doc.maxFloors,kz:doc.maxKz,kpd:doc.maxKpd,minArea:doc.minArea,maxArea:doc.maxArea,source:[doc.egrn,doc.gpzu,doc.pzz].filter(Boolean).join(' / '),detail:doc.zones});$('err29').textContent='Сверьте режимы, номер и дату перед сохранением.';
  });
 }
 window.CadHistory?.mount($('cq29'),$('cq29').parentElement.parentElement);
 el('find29').onclick=()=>safe(()=>{const numbers=ids();save(numbers);window.CadHistory?.record(...numbers);if(!items.some(r=>r.region===region()&&r.cad===ids()[0])){edit({...blank,cad:ids()[0]});$('ed29').open=true}});
 el('open29').onclick=()=>safe(()=>{const cad=ids()[0];edit(items.find(x=>x.region===region()&&x.cad===cad)||{...blank,cad});$('ed29').open=true;$('ed29').scrollIntoView()});
 function reset(){show();$('out29').innerHTML='';message('Выполните поиск по новым параметрам. До него в книге остаётся последний сохранённый результат.')}
 $('cr29').onchange=()=>{reset();edit(blank);$('ed29').open=false};$('cq29').oninput=reset;
 const json=arr=>A.download(new Blob([JSON.stringify({schema:'NG_LAND_29',items:arr},null,2)],{type:'application/json'}),'Кадастр_' + NGRelease.version + '.json');
 el('save29').onclick=()=>items.length?json(items):message('Сначала создайте карточку.');
 el('example29').onclick=()=>json([{...blank,region:'tver',cad:'69:99:9999999:999999999998',land:10000,zone:'УЧЕБНЫЙ',vri:'allowed',source:'Условный пример, не выписка',date:'2026-12-21',szz:'part',excluded:1800,floors:5,detail:'Учебный пример · запрет жилья в части ЗУ'}]);
 $('file29').onchange=async e=>{
  const file=e.target.files[0],prev=state;if(!file)return;
  try{
   if(file.size>2097152)throw Error('Файл больше 2 МБ');
   const data=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
   if(state!==prev||!$('file29'))return;
   if(data.schema!=='NG_LAND_29'||!data.items?.length)throw Error('Ожидается NG_LAND_29 с карточками.');
   Cad29.validGrid({region:data.items[0].region,items:data.items,query:data.items[0].cad});
   const next=items.slice();let dup=0;
   for(const r of data.items){const i=next.findIndex(v=>v.cad===r.cad&&v.region===r.region);if(i>=0)dup++;next[i<0?next.length:i]=r}
   if(next.length>300)throw Error('Больше 300 карточек.');
   if(dup&&!confirm('Обновить совпадающие записи · '+dup+'?'))return;
   items.splice(0,items.length,...next);$('cr29').value=data.items[0].region;save(data.items.filter(r=>r.region===region()).slice(0,100).map(r=>r.cad));edit(data.items[0]);$('ed29').open=false;
  }catch(err){message(err.message)}finally{e.target.value=''}
 };
 edit(blank);show();if(state.grid29)renderResult();
}

function sheets(){const m=C.snapshot(state);return {...Review34UI.sheets(state,m),...Quick55.sheets(state),...(window.Economy75?Economy75.sheets(state):{}),...(window.Norm72?Norm72.sheets(state):{}),...Input60.sheets(state),...(typeof Compare64==='object'?Compare64.sheets(state):{}),...(typeof Wizard64==='object'?Wizard64.sheets(state):{}),...(typeof Kit64==='object'?Kit64.sheets(state):{}),...(typeof Provenance65==='object'?Provenance65.sheets(state):{}),...(typeof Integrity65==='object'?Integrity65.sheets(state):{}),...(typeof Report65==='object'?Report65.sheets(state,Decision35.models(state).current):{}),...(typeof Concept63Export==='object'?Concept63Export.sheets(state):{}),...Schema60.sheets(state),...Power60.sheets(state),'Климатический паспорт':Profiles60.climateRows(state.opt.region,state.rso32?.profiles?.[state.rso32.active]?.systems?.heat?.heatTi56??state.gip?.normative?.quick?.tInside),...Readiness53.sheets(state),...(state.vk31?VK31.sheets(state.vk31):{}),...(state.maps30?.length?MapUI.sheets(state.maps30):{}),...landSheets29(),'Контроль ТЭП':m.controls,'Риски участка и проекта':[['Уровень','Проверка','Раздел'],...m.notes.map(([k,t,d])=>[color[k],t,d])],'Отклонения':C.compare(state,basis()),'Происхождение':origin(C.snapshot(state)),'Сверка СП':[['Документ','Карточка, применимость проверить','Ссылка'],...refs]}}
function brief(m,extended=false){
 const z=Decision35.models(state).current,g=Report65.summary(state,z);
 const scope=Passport64.normativeSource(state);
 return '<div class="paper27"><h1>'+H(state.opt.name.slice(0,82))+'</h1><p>'+H(R.profile(state.opt).city)+' · '+H(m.x.source)+' · АЛЬФА-ВЕРСИЯ ' + NGRelease.version + ' · '+new Date().toLocaleDateString('ru-RU')+'</p>'+
 table([['Основные ТЭП','Значение','Ед.'],...g.tep])+
 '<h2>Ограничения, парковки и социальная инфраструктура</h2><p>Застройка '+N(m.d.kz.current,2)+' % при пределе '+N(m.d.kz.limit,2)+' %. КПЗ '+N(m.d.kpd.current,2)+' при пределе '+N(m.d.kpd.limit,2)+'.</p>'+
 (scope?'<p>'+H(scope.doc)+' · '+H(scope.applied?'Отмечен пользователем; проверить применимость.':scope.message)+'</p>':'<p>Используются региональные ориентиры; применимость требуется подтвердить.</p>')+
 table([['Показатель','Потребность','В расчёте','Ед.','Всего мест','В ЗУ','Вне ЗУ','Статус'],...g.amenities])+
 '<h2>Сети и ТУ</h2>'+table([['Система','Концепция','Расчёт','Запрос','Лимит ТУ','Статус'],...g.networks])+
 '<p>Ориентиры и расчёты на конкретном вводе разделены. Число без технических условий не означает подтверждённую мощность.</p>'+money(m)+'<h2>Приоритетные действия</h2>'+signals(m,extended?Infinity:3,true)+'<h2>Базы и ограничения</h2>'+table(m.controls)+'<p>'+H(C.compare(state)[0][1])+'</p>'+'<p>Предварительно. Требуется проверка регламентов, фактического размещения и технических условий. Прочерк означает отсутствие оценки.'+(state.opt.region==='batino'?' Батино: только региональный ориентир, местные нормы не подтверждены.':'')+'</p></div>'+
 (extended?'<h2>Варианты и основания</h2>'+table(m.d.metrics.length?[['Показатель','Ед.','Значение'],...m.d.metrics]:[['Варианты не заданы']])+table(origin(m))+table(P.sheets()['Потенциал ' + NGRelease.version])+table(P.sheets()['Нагрузки сценариев'])+table(P.sheets()['Основания потенциала'])+'<p>'+H(R.profile(state.opt).doc)+' · '+H(R.formula(M.options(state)))+'</p>':'')
}
function renderPrint(){const out=$('printReport');out.dataset.printOwner='studio';out.innerHTML=printHTML;PrintLayout67.prepare(out)}
function paper(html){printHTML=html;renderPrint();window.print()}
window.addEventListener('beforeprint',()=>{if(printHTML)renderPrint()});
const style=document.createElement('style');style.id='pageStyle27';document.head.appendChild(style);
window.addEventListener('afterprint',()=>{printHTML='';style.textContent='';delete $('printReport').dataset.printOwner});
function historyRestore(next, expected){
 if(state!==expected)throw Error('Текущий проект изменился. Откройте историю повторно.');
 if(recoveryBlocked)throw Error('Старая запись текущего проекта защищена от перезаписи.');
 next=A.normalize(NGSnapshot.validate(next));
 const key='demo0671-ng-local-v37-current', old=localStorage.getItem(key), oldPrior=prior;
 // Сначала проверяем, что новый активный снимок помещается в хранилище.
 localStorage.setItem(key,JSON.stringify(next));
 try{
  state=next;render();C.sync(state);P.render();navigation();
  localStorage.setItem(key,JSON.stringify(state));prior=expected;window.Focus77?.resetRoute?.();
 }catch(err){
  state=expected;prior=oldPrior;
  try{if(old==null)localStorage.removeItem(key);else localStorage.setItem(key,old);render();navigation()}catch{}
  throw err
 }
}
function saveReadiness53(next,expected){
 if(state!==expected)throw Error('Текущий проект изменился. Повторите запись.');
 if(recoveryBlocked)throw Error('Восстановление исходного проекта требует проверки. Скачайте резервную копию.');
 Readiness53.validate(next);const before=state.ready53;
 state.ready53=next;try{NGSnapshot.validate(state);storeCurrent();const saved=JSON.parse(localStorage.getItem('demo0671-ng-local-v37-current')||'null');if(JSON.stringify(saved?.ready53)!==JSON.stringify(next))throw Error('Не удалось записать отметку. Сохраните резервную копию и проверьте хранилище.')}
 catch(e){if(before===undefined)delete state.ready53;else state.ready53=before;throw e}
}
function paint(){removeIntake781();if(page==='radar'){closeRadar();if(window.RadarUI)radarMount=RadarUI.mount(app,{onTransfer:quickStart79});else app.textContent='Радар участков недоступен. Обновите страницу.';return;}if(page==='home'&&!work79Legacy&&window.Work79){mountWork79();if(window.Help76)Help76.mount({nav:top,host:app,read:()=>state,go,page,mode,content:false});return}paintContent();if(page==='plot'&&state.radar82&&window.RadarUI)app.insertAdjacentHTML('beforeend',RadarUI.context(state.radar82));if(page==='home'&&!mode&&window.Economy75)app.insertAdjacentHTML('beforeend',Economy75.compact(state));if(page==='home'&&!mode&&window.Econ77){const compact=Econ77.compact(state);if(compact)app.insertAdjacentHTML('beforeend',compact)}if(page==='ready53'&&mode){if(window.Integrity65)app.insertAdjacentHTML('beforeend',Integrity65.view(state,{compact:false}));if(window.Provenance65)app.insertAdjacentHTML('beforeend',Provenance65.view(state));if(window.Kit64)app.insertAdjacentHTML('beforeend',Kit64.view(state));if(window.Quality77){app.insertAdjacentHTML('beforeend','<div id="quality77Host"></div>');Quality77.mount($('quality77Host'),{read:()=>state,navigate:go})}}if(mode&&window.Engineer61&&page!=='home')Engineer61.enhance(app,page,state);if(window.Help76)Help76.mount({nav:top,host:app,read:()=>state,go,page,mode,content:true});if(mode&&page==='plot'&&window.Program76){const z=Decision35.models(state).current;Program76.mount(app,state,z,Passport64.amenityRows(state,z))}if(window.Focus77){if(page==='home')Focus77.mount(app,{read:()=>state,mode});else if(page==='wizard')Focus77.decorateWizard(app,{read:()=>state,mode})}if(page==='home'||page==='reports'||page==='wizard'&&!freshStart)intake781(app,false);if(page==='home'&&window.Work79){const b=document.createElement('button');b.type='button';b.dataset.work79Main='1';b.dataset.act='work79-main';b.className='w79back';b.textContent='Основная оценка участка';app.prepend(b)}}
function paintContent(){
 if(page==='concept796'){if(window.Concept796UI?.attach)return Concept796UI.attach(app,state,{engineer:mode,go});app.innerHTML=sub('Концепция застройки')+box('Модуль недоступен','Обновите страницу приложения.');return;}

 if(page==='ready53'){if(!mode){Ready69.open({app,read:()=>state});if(window.Workflow71)app.insertAdjacentHTML('beforeend',Workflow71.view(state,{mode:'manager'}));return;}return Readiness53UI.open({app,go,read:()=>state,save:saveReadiness53,download:A.download});}
 if(page==='history50')return History50UI.open({app,download:A.download,read:()=>state,restore:historyRestore,hasPrevious:()=>!!prior,manager:!mode});
 if(page==='opt49')return Opt49UI.open({app,go,mode,getState:()=>state,applyState:next=>{state=next;render();storeCurrent()}});
 const m=C.snapshot(state),d=m.d;
 if(page==='home') {wizard=state.stage27||'A';freshStart=false;app.innerHTML=mode?(window.Workflow71?Workflow71.view(state,{mode:'engineer'}):Engineer61.home(state))+(window.Locks71?Locks71.view(state,PlanningEngine.study(state).land,true):'')+(window.Norm72?Norm72.view(state,true):'')+'<details class="w71-deep"><summary>Расширенные настройки, источники и подсказки ГИПа</summary>'+(window.Wizard64?Wizard64.view(state):'')+(window.Integrity65?Integrity65.view(state,{compact:true}):'')+(window.Provenance65?Provenance65.view(state):'')+Engineer61.home(state)+'</details><details class="nav61deep"><summary>Подробная сводка, источники и варианты</summary>'+Decision35.view(state,true)+'</details>':Decision35.view(state,false)+(window.Norm72?Norm72.view(state,false):'');const nf=$('norm72form');if(nf)nf.onsubmit=e=>{e.preventDefault();if(!mode)return;try{const next=Norm72.bind(state,Object.fromEntries(new FormData(nf)));NGSnapshot.validate(next);state=next;render();storeCurrent();paint();$('norm72')?.scrollIntoView({block:'start'})}catch(err){const msg=$('norm72msg');if(msg)msg.textContent=err.message}};const lf=$('lock71form');if(lf)lf.onsubmit=e=>{e.preventDefault();try{const next=Locks71.apply(state,PlanningEngine.study(state).land,Object.fromEntries(new FormData(lf)));NGSnapshot.validate(next);state=next;render();storeCurrent();paint();$('lock71')?.scrollIntoView({block:'start'})}catch(err){const msg=$('lock71msg');if(msg)msg.textContent=err.message;else alert(err.message)}};Input60.bind(app,()=>state,next=>{NGSnapshot.validate(next);state=next;render();storeCurrent();paint()});const form=$('q55Form');if(form)form.onsubmit=e=>{e.preventDefault();try{const next=Quick55.apply(state,Object.fromEntries(new FormData(form)));NGSnapshot.validate(next);state=next;render();storeCurrent();paint();$('q55')?.scrollIntoView({block:'start'})}catch(err){$('q55msg').textContent=err.message}}}
 if(page==='wizard')app.innerHTML=start(freshStart);
 if(page==='vk31')return VK31.open({app,paper,table});
 if(page==='map30')return MapUI.open({app,paper,table,reg});
 if(page==='cad29')return cadPage29();
 if(page==='plot'){if(!mode){app.innerHTML=Views69.land(state,Decision35.models(state));return;}return Review34UI.plot({app,paper,m});}
 if(page==='eng'){if(!mode){app.innerHTML=Views69.networks(state,Decision35.models(state));return;}return window.RSOUI?.overview(app);}
 if(page==='portfolio'){
 records=portfolio();app.innerHTML=sub('Сравнение проектов',B('portxlsx','Excel')+B('portpdf','PDF'))+box('Вариантов · '+(records.length-1),select('filter27','Регион',[['','Все регионы'],...reg()],$('regRegion').value)+'<p>Применён также поиск реестра. Повторные варианты одного ЖК показаны отдельно. Ноль красных сигналов не подтверждает соблюдение норм.</p>'+table(records)+btn('registry','Открыть реестр'));
 $('filter27').onchange=e=>{$('regRegion').value=e.target.value;A.registry();paint()}
 }
 if(page==='reports'){
  app.innerHTML=sub('Отчёты и резервные копии')+Reports68.view(mode)+'<div id="server77Host"></div>'+(mode?'<div id="tep761Panel"></div>':'')+(window.Provenance65?'':'<details class="report68-extras"><summary>Происхождение данных</summary>'+table(origin(m))+'</details>')+
   (mode?'<details class="report68-extras" id="report68Checks"><summary>Проверка данных и комплект РСО</summary><div id="report68ChecksContent"></div></details>':'<section class="box27 role69-reports-link"><h2>Проверка и комплект РСО</h2><p>Проверки, исходные данные и расчётные записки ведёт ГИП.</p><div class="actions27">'+B('go-ready53','Сводка готовности')+B('pro-go-reports','Комплект РСО · режим ГИПа')+'</div></section>')+'<details class="report68-extras" id="report68Backup"><summary>История и дополнительные резервные копии</summary><p>Возврат и сравнение версий — в истории.</p>'+btn('history50','Открыть историю версий')+'<section id="backup60Host"></section></details>';
  if(window.Server77)Server77.mount($('server77Host'),{read:()=>state,apply:(next,expected)=>{historyRestore(next,expected);go('home')}});
  if(mode&&window.Tep761)Tep761.mount($('tep761Panel'),{read:()=>state});
  const ext=$('report68ChecksContent');if(ext){if(window.Integrity65)ext.insertAdjacentHTML('beforeend',Integrity65.view(state,{compact:true}));if(window.Provenance65)ext.insertAdjacentHTML('beforeend',Provenance65.view(state));if(window.Kit64)ext.insertAdjacentHTML('beforeend',Kit64.view(state));
  const k=document.createElement('section');k.id='package60Report';ext.append(k);Package60.mount(k,{read:()=>state,download:A.download});}
  Backup60.mount($('backup60Host'),{read:()=>state,restore:(next,expected)=>{historyRestore(next,expected);go('home')},download:A.download});
 }

 if($('balance27'))$('balance27').onchange=e=>{state.opt.balance24=e.target.value;render();storeCurrent();paint()};
 if($('form27'))$('form27').onsubmit=e=>{e.preventDefault();commit(false)};
 if($('import27'))$('import27').onchange=read;
}
async function read(e){
 const file=e.target.files[0];if(!file)return;const s=state,old=JSON.stringify(s),stage=page==='wizard'?wizard:null;
 try{
 if(file.size>33554432)throw Error('Файл превышает 32 МиБ');
 let rows,rs,template=false,modernBackup=false;
 const sig=new Uint8Array(await file.slice(0,4).arrayBuffer());
 if(sig[0]===0x50&&sig[1]===0x4b&&sig[2]===3&&sig[3]===4){rows=await NGExcel.read(file);template=rows[0]?.[0]!==NGSnapshot.schema;rs=template?A.importRows(rows):NGSnapshot.fromRows(rows)}
 else {const input=(await file.text()).replace(/^\uFEFF/,'').trimStart();if(!input.startsWith('{')&&!input.startsWith('['))throw Error('Нужен файл XLSX или резервная копия JSON.');const parsed=JSON.parse(input);modernBackup=parsed?.schema===NGSnapshot.schema&&typeof parsed.app==='string'&&/^0\.(?:2[6-9]|[3-9]\d)(?:\.|$)/.test(parsed.app);rs=NGSnapshot.unpack(parsed)}
 if(stage==='C'&&template&&rs.some(r=>r.snapshot.opt.stage!=='pd'))throw Error('Для утверждённой ПД укажите стадию pd в шаблоне или откройте его как ТЭП архитектора.');
 if(!rs.length)throw Error('Нет проектов');
 const i=rs.length===1?0:Number(prompt(rs.slice(0,20).map((r,i)=>(i+1)+' · '+r.snapshot.opt.name+' / '+r.variant).join('\n')+'\nВыберите номер от 1 до '+rs.length))-1;
 if(!rs[i])throw Error('Проект не выбран');
 const next=A.normalize(NGSnapshot.validate(rs[i].snapshot));
 if(modernBackup&&next.opt.balance24==null)next.opt.balance24='balance';
 if(!template&&!modernBackup&&next.opt.balance24==null&&next.opt.scope!=='separate'&&!PlanningEngine.study(next).hasTEP&&confirm('В файле нет указания метода расчёта. Использовать геометрию 0.24 без авторезервов? Отмена сохранит основной метод 0.26 с балансом территории.'))next.opt.balance24='geometry';
 if(template){next.stage27=stage==='C'?'C':'B';next.link27=next.stage27==='C'?'fact':'project';next.linkLand27=true;PlanningEngine.attachExcel(next,rs[i].id,file.name)}
 if(state!==s||old!==JSON.stringify(s))throw Error('Проект изменился во время чтения');
 if(replace(next)){render();C.sync(state);P.render();storeCurrent();go('home')}
 }catch(err){if($('msg27'))$('msg27').textContent=err.message;else alert(err.message)}
 finally{e.target.value=''}
}
const handledStudioClicks=new WeakSet();
function click(e){
 const t=e.target.closest('button[data-act]');if(!t||handledStudioClicks.has(e))return;handledStudioClicks.add(e);e.preventDefault();let k=t.dataset.act;
 if(k==='report68-run'){
  const group=t.dataset.group,choice=$('report68-'+group)?.value;
  if(!Reports68.allowed(mode,group,choice))return;
  if(choice.startsWith('print-')){const b=document.createElement('button');b.type='button';b.dataset.print=choice.slice(6);b.hidden=true;document.body.append(b);try{b.click()}finally{b.remove()}return;}
  k=choice;
 }
 if(k==='loadPilot36'){
 const next=A.normalize(NGSnapshot.unpack(JSON.parse(JSON.stringify(window.Pilot36)))[0].snapshot);
 if(replace(next)){render();C.sync(state);P.render();storeCurrent();go('home')}return
 }
 if(k==='go-wizard'){freshStart=false;wizard=state.stage27||(PlanningEngine.study(state).hasTEP?'B':'A');return go('wizard')}
 if(k==='w64-input'||k==='w64-concept'){go('eng');const target=$(k==='w64-input'?'input60form':'concept63Settings');if(target){if(target.tagName==='DETAILS')target.open=true;for(let el=target;el&&el!==app;el=el.parentElement){if(el.tagName==='DETAILS')el.open=true}target.scrollIntoView({block:'start'});}return;}
 if(k==='wizard64'){work79Legacy=true;if(!$('wizard64'))go('home');const target=$('wizard64');if(target){for(let el=target;el&&el!==app;el=el.parentElement){if(el.tagName==='DETAILS')el.open=true}target.querySelectorAll('details').forEach(e=>{e.open=true});target.scrollIntoView({block:'start'});}return;}
 if(k==='report65'||k==='report65gip'){if(window.Report65){const v=Decision35.models(state);return window.Studio.paper(Report65.html(state,v.current,{detail:k==='report65gip'}),Report65.css)}return;}
 if(k==='provenance65'){if(!$('provenance65'))go('reports');const e=$('provenance65');if(e){if(e.tagName==='DETAILS')e.open=true;for(let p=e;p&&p!==app;p=p.parentElement){if(p.tagName==='DETAILS')p.open=true}e.scrollIntoView({block:'start'})}return;}
 if(k==='passport64'||k==='one'){if(window.Passport64)return (()=>{const v=Decision35.models(state);return window.Studio.paper(Passport64.html(state,v.current,{compact:k==='one'||!mode}),Passport64.css)})();return;}
 if(k==='input61'){const target=$('input60');if(!target)return go('eng');for(let el=target;el&&el!==app;el=el.parentElement){if(el.tagName==='DETAILS')el.open=true}const form=target.querySelector('form');if(form?.parentElement?.tagName==='DETAILS')form.parentElement.open=true;target.scrollIntoView({block:'start'});return;}
 if(k==='w71-task'){
  if(!window.Workflow71)return;
  Workflow71.goTask(state,t.dataset.task71,{go:page=>{mode=true;if(page==='home')work79Legacy=true;go(page)},network:(key,step,index)=>{mode=true;return RSOUI.jump(key,step,index)},document,onError:msg=>{const out=$('w71msg');if(out)out.textContent=msg;else alert(msg)}});return;
 }
 if(k==='norm72-edit'){mode=true;work79Legacy=true;go('home');const item=$('norm72');if(item){item.open=true;item.scrollIntoView({block:'start'})}return}
 if(k==='norm72-clear'){if(!mode||!confirm('Удалить нормативный профиль участка?'))return;state=Norm72.clear(state);render();storeCurrent();paint();return}
 if(k==='lock71-edit'){mode=true;work79Legacy=true;go('home');$('lock71')?.scrollIntoView({block:'start'});return}
 if(k==='lock71-clear'){if(!mode||!confirm('Снять фиксацию исходных параметров?'))return;state=Locks71.clear(state);render();storeCurrent();paint();return}
 if(k.startsWith('pro-go-')){
  const target=k.slice(7)==='rso'?'gipeng':k.slice(7);
  if(!Role69.known(target))return;
  mode=true;
  const network=t.dataset.proNet;
  if(network&&window.RSOEngine?.keys?.includes(network)&&window.RSOUI?.jump)return RSOUI.jump(network,'calc');
  return go(target);
 }
 if(k.startsWith('go-'))return go(k.slice(3));
 if(/^q55case[0-2]$/.test(k)){try{Quick55.choose(state,Number(k.slice(-1)));render();storeCurrent();paint();if(mode)$('q55')?.scrollIntoView({block:'start'});else window.scrollTo({top:0,behavior:'instant'})}catch(err){if($('q55msg'))$('q55msg').textContent=err.message}return}
 if(k==='boss'||k==='pro'){const next=k==='pro';if(mode===next)return;mode=next;
   if(page==='wizard'&&$('form27')){
    if(!mode&&wizard!=='A'){wizard='A';$('more27').hidden=true;$('tu27').hidden=true;for(const el of app.querySelectorAll('.steps27 button')){const active=el.dataset.act==='step0';el.classList.toggle('active27',active);el.setAttribute('aria-pressed',String(active));}}
    navigation();if(mode&&window.Engineer61)Engineer61.enhance(app,page,state);return;
   }
   go(mode?page:Role69.bossPage(page));return}

 if(k==='work79-main'){setWorkView('main');return}
 if(k==='new'&&!work79Legacy&&window.Work79){openWorkDraft();return}
 if(k==='new'||k==='edit'){
 if(k==='edit'&&state.opt.scope==='separate')return go('calc');
 if(k==='new'&&page==='wizard'&&freshStart)return;
 freshStart=k==='new';wizard=freshStart?'A':state.stage27||(PlanningEngine.study(state).hasTEP?'B':'A');if(wizard!=='A')mode=true;return go('wizard')
 }
 if(k.startsWith('step')){wizard='ABC'[+k.slice(-1)];if(!mode&&wizard!=='A'){mode=true;navigation();if(window.Engineer61)Engineer61.enhance(app,page,state);}$('more27').hidden=wizard==='A';$('tu27').hidden=wizard!=='C';for(const el of app.querySelectorAll('.steps27 button')){el.classList.toggle('active27',el===t);el.setAttribute('aria-pressed',String(el===t))}return}
 if(k.startsWith('case')){state.gip.normative.quick.passportCase=k.slice(-1);results();paint();return}
 if(k==='cancel')go('home');
 if(k==='docs')commit(true);
 if(k==='tu'){try{const next=JSON.parse(JSON.stringify(state));patchTU(next);state.gip.normative.limits=next.gip.normative.limits;render();storeCurrent();paint()}catch(e){alert(e.message)}}
 if(k==='d35pdf')return window.Studio.paper(Decision35.printable(Decision35.models(state)),'@page{size:auto;margin:12mm 0}');
 if(k==='d35book')return A.download(NGExcel.write(Decision35.excel(Decision35.models(state))),'Инженерный_' + NGRelease.version + '.xlsx');
 if(k==='review34pdf'){$('pageStyle27').textContent='@page{size:auto;margin:12mm 0}';return paper(Review34UI.print(state,C.snapshot(state)))}
 if(k==='one'||k==='long'){const small=k==='one';$('pageStyle27').textContent=PrintLayout67.pageCSS;paper(brief(C.snapshot(state),!small))}
 if(k==='portpdf')paper('<h1>Сравнение ЖК</h1>'+table(records));
 if(k==='portxlsx')A.download(NGExcel.write({'Сравнение ЖК':records}),'Сравнение_ЖК.xlsx');
 if(k==='undo'&&prior){if(!confirm('Вернуть предыдущий проект? Текущий останется доступен как предыдущий в этом сеансе. Для постоянной копии сохраните JSON.'))return;try{historyRestore(prior,state);go('home')}catch(e){alert(e.message)}return;}
 const action={excel:'auditExport',save:'regSave',template:'regTemplate',backup:'backupCurrent'}[k];if(action){$(action).click();if(k==='save'&&$('msg27'))$('msg27').textContent=$('regMessage').textContent}
}
top.onclick=app.onclick=click;
document.querySelector('main').addEventListener('click',e=>{if(e.target.closest('[data-engineer61] button[data-act],button[data-act^="pro-go-"]'))click(e)});
$('potential24').addEventListener('change',()=>{if(page==='compare')deviations()});
window.Studio={route,go,setWorkView,isEngineer:()=>mode,ownPage:Role69.ownPage,basis,refreshContour:refreshContour62,sync:()=>{C.sync(state);basis51()},sheets,brief,read,deviations,paper:(html,css='')=>{style.textContent=PrintLayout67.css(css);paper(html)}};
 const previous=P.render;P.render=()=>{previous();deviations()};
 const refresh=P.refresh;P.refresh=()=>{refresh();deviations()};
 
$('potential24').addEventListener('change',e=>{if(e.target.dataset.pot==='base'&&e.target.dataset.key==='land'){state.linkLand27=false;storeCurrent()}},true);
 $('bridge26').addEventListener('click',()=>{if(page==='compare')deviations()});
 $('reset').onclick=()=>goNew();
 function goNew(){if(!work79Legacy&&window.Work79){openWorkDraft();return}freshStart=true;wizard='A';go('wizard')}
 if(window.Work79)go('home');else if(hasCurrent())go('home');else goNew();
})();

