(function(root){
'use strict';
const node=typeof module==='object',dep=(file,global)=>node?require('./'+file):root[global];
const I=()=>dep('input60','Input60'),P=()=>dep('planning-engine','PlanningEngine'),C=()=>dep('concept63','Concept63'),G=()=>dep('review34-engine','Review34'),R=()=>dep('readiness53-engine','Readiness53'),RSO=()=>dep('rso-engine','RSOEngine');
const groups=['Участок и нормативы','ТЭП','Инженерные оценки','РСО/ТУ'];
const networks={power:'Электроснабжение',water:'Водоснабжение',sewer:'Бытовые стоки',heat:'Теплоснабжение',rain:'Ливневая канализация',fire:'Пожарная вода',gas:'Газоснабжение',tel:'Связь'};
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text=v=>String(v??'').trim();
const act=(act,label)=>({act,label});
const net=(network,step,label)=>({network,step,label});
function assess(s){
 const input=I().assess(s),d=P().study(s),ready=R().inspect(s),profile=s.rso32?.profiles?.[s.rso32.active]||RSO().empty(),concept=C().assess(s,profile);
 const tasks=[],add=(id,group,priority,phase,title,reason,action)=>{if(!tasks.some(x=>x.id===id))tasks.push({id,group,priority,phase,title,reason,action})};
 const land=groups[0],tep=groups[1],eng=groups[2],rso=groups[3],est='preliminary',review='review';
 const row=k=>ready.rows.find(x=>x.key===k),area=row('area'),cad=row('cad'),reg=row('reg'),geo=row('geometry'),stop=G().stop51(s);
 const market=!!(d.concept?d.selected?.q>0:d.hasTEP),validScenario=market&&!stop&&!!input.land&&area?.level!=='block';
 if(!input.land||area?.level==='block')add('land-area',land,1,est,'Какова площадь расчётного участка?',(area?.detail||'Площадь ЗУ в м² не указана.')+' Она определяет масштаб ТЭП и нагрузок.',act(s.opt?.scope==='separate'?'go-calc':'edit','Указать площадь'));
 if(!input.cad||cad?.level==='block')add('land-cad',land,2,est,'Какой кадастровый номер или состав контура?',(cad?.detail||'Номер не указан.')+' Привязка расчёта к участку защищает от смешения документов.',act('go-gipland','Сверить паспорт'));
 if(stop)add('reg-stop',land,3,est,'Что установлено по регламенту и допустимости МКД?',stop+' Не заменяйте отсутствующий регламент типовым коэффициентом.',act('go-gipland','Сверить документы'));
 else if(!text(d.site?.zone)&&!text(s.gip?.land?.zone)||reg?.level==='need')add('zone-reg',land,4,est,'Какая зона и какой статус регламента по ГПЗУ/ПЗЗ?', 'КЗ, КПЗ, допустимая этажность и ВРИ зависят от применимого источника. Типовой сценарий — только оценка.',act('go-gipland','Уточнить зону и ГПЗУ'));
 else if(!d.concept&&d.hasTEP||input.land){
  const n=ready.open.filter(x=>['norm:kz','norm:kpd','norm:floors','norm:vri'].includes(x.key));
  if(n.length)add('norm-limit',land,9,n.some(x=>x.level==='block')?est:review,'Какие КЗ, КПЗ, этажность и ВРИ подтверждены?',n.map(x=>x.label).join(', ')+'. Сверить применимую строку по этажности; сценарное значение не доказывает соответствие.',act('go-plot','Проверить ограничения'));
 }
 if(input.land&&geo&&['block','need','stale'].includes(geo.level))add('land-geo',land,geo.level==='block'?5:39,geo.level==='block'?est:review,'Какие границы, ЗОУИТ и красные линии подтверждены?',geo.detail+' Нужны режимы зон и их применимость, а не только площадь или галочка.',act('go-plot','Уточнить карту и зоны'));
 if(input.land&&!market&&!stop)add('tep-base',tep,6,est,'Какой сценарий застройки или исходные ТЭП принимаем?',d.concept?'Выбрать условный сценарий; расчёты инженерных сетей используют его население и площади.':'Ввести проверяемые площади, квартиры, жителей и пятно застройки.',act('go-calc','Открыть ТЭП'));
 if(input.land&&market){
  if(d.concept)add('tep-source',tep,44,review,'Какие ТЭП подтвердил архитектор?', 'Сейчас показан условный сценарий. Для проектной нагрузки нужны фактические ведомости площадей, квартир, населения и пятна.',act('go-calc','Уточнить ТЭП'));
  else if(row('tep')?.level==='block')add('tep-base',tep,6,est,'Какие исходные показатели ТЭП отсутствуют?',row('tep').detail,act('edit','Дополнить ТЭП'));
  const other=ready.open.filter(x=>['norm:green','norm:park','norm:height','norm:routes','norm:access'].includes(x.key));
  if(other.length)add('norm-balance',land,43,review,'Подтверждён ли баланс территории?',other.map(x=>x.label).join(', ')+'. Проверить исходные ТЭП, применимые нормы и расчётную потребность; условный баланс не является фактом.',act('go-plot','Сверить баланс'));
 }
 if(validScenario){
  const titles={'Тип плит':'Какие плиты в квартирах?','Схема ГВС':'Откуда поступает горячая вода?','Источник теплоснабжения':'Какой источник теплоснабжения и основание схемы?'};
  for(const t of input.tasks.filter(x=>['power','water','heat','gas'].includes(x.kind))){
   const conflict=t.title.includes('Конфликт');
   add('input-'+t.kind+(conflict?'-conflict':''),eng,conflict?7:t.kind==='heat'?11:t.kind==='water'?12:13,est,titles[t.title]||t.title,t.reason,act('w64-input','Уточнить общие параметры'));
  }
  if(concept.eligible){
   const rows=concept.rows;
   for(const [k,x] of Object.entries(rows)){
    if(x.value!==null||!x.missing?.length)continue;
    const cfg=profile.systems?.[k]||{};
    if(cfg.mode==='na'&&!String(x.status||'').includes('Конфликт'))continue;
    if(k==='gas'&&!input.heating)continue; // first specify source, then ask for equipment
    if(k==='gas'&&tasks.some(t=>t.id==='input-gas-conflict'))continue;
    const question={fire:'Каковы этажность, строительный объём и класс расчётного здания?',gas:'Нужно ли газоснабжение; если да, какие данные оборудования и топлива приняты?'}[k]||('Какие данные нужны для оценки: '+networks[k]+'?');
    add('estimate-'+k,eng,k==='fire'?15:k==='gas'?16:14,est,question,x.missing.slice(0,4).join(' · '),act('w64-concept','Уточнить допущения'));
   }
  }else if(!d.concept){
   const missing=input.rows.filter(x=>!x.na&&!Number.isFinite(x.calc));
   if(missing.length)add('engineering-inputs',eng,16,est,'Какие нагрузки ещё нельзя рассчитать?',missing.map(x=>x.title).join(', ')+'. Уточнить состав и расчётные параметры соответствующих сетей.',act('go-eng','Открыть инженерные расчёты'));
  }
  const eligible=input.rows.filter(x=>!x.na),missing=eligible.filter(x=>!x.point||!x.org||x.limit==null);
  if(missing.length)add('rso-points',rso,80,review,'Какие точки подключения, организации и ТУ подтверждены?',input.label+': не все сведения указаны по '+missing.length+' из '+eligible.length+' применимых сетей. ТУ не требуются для предварительной оценки, но нужны для проверки лимитов.',missing.length===1?net(missing[0].k,'request','Открыть запрос'):act('go-eng','Открыть сети и ТУ'));
  const active=s.rso32?.active||0;
  const rsoOpen=ready.open.filter(x=>x.key.startsWith('rso:'+active+':'));
  for(const x of rsoOpen){
   const k=x.key.split(':')[2];
   if(x.level==='block'||x.level==='stale')add('rso-'+k,rso,61,review,networks[k]+': что требует пересмотра?',x.detail,net(k,'calc','Открыть расчёт'));
  }
  if(rsoOpen.length)add('rso-confirm',rso,85,review,'Что проверено для расчётных листов и запросов РСО?',rsoOpen.length+' сетей текущего контура требуют данных или сверки. Оценка, расчётная нагрузка, заявка и лимит не взаимозаменяемы.',act('go-ready53','Открыть готовность'));
 }
 if(input.land){
  const docs=ready.documents.filter(x=>['need','stale'].includes(x.state)&&x.key!=='tep');
  if(docs.length)add('docs-review',land,72,review,'Какие документы ещё нужно сверить?',docs.map(x=>x.label).join('; ')+'. Наличие реквизитов не означает проверку применимости.',act('go-ready53','Сверить документы'));
  const conflicts=ready.open.filter(x=>x.key.startsWith('norm:')&&x.level==='block'&&!['norm:kz','norm:kpd','norm:floors','norm:vri'].includes(x.key));
  if(conflicts.length)add('norm-conflict',land,8,est,'Какие нормативные отклонения требуют решения?',conflicts.map(x=>x.label+': '+x.detail).join('; '),act('go-plot','Проверить ограничения'));
 }
 tasks.sort((a,b)=>(a.phase===b.phase?0:a.phase===est?-1:1)||a.priority-b.priority||a.id.localeCompare(b.id));
 const prelim=tasks.filter(x=>x.phase===est),later=tasks.filter(x=>x.phase===review);
 const available=concept.eligible?Object.values(concept.rows).filter(x=>Number.isFinite(x.value)).length:input.rows.filter(x=>!x.na&&Number.isFinite(x.calc)).length;
 const summary=!input.land?'Начните с площади и привязки участка.':stop?'Нужно снять блокирующий вопрос по регламенту/ВРИ.':!market?'Нужна основа застройки.':d.concept?'Выбран условный сценарий.':'Введены ТЭП; требуется сверка.';
 return {tasks,top:(prelim.length?prelim:later).slice(0,3),groups:groups.map(name=>({name,tasks:tasks.filter(t=>t.group===name)})),preliminary:prelim.length,review:later.length,summary,estimates:validScenario?available:0,conditional:!!d.concept,contour:input.label};
}
function button(a){return '<button type="button" '+(a.network?'data-rso-open="'+h(a.network)+'" data-rso-step="'+h(a.step)+'"':'data-act="'+h(a.act)+'"')+'>'+h(a.label)+' →</button>'}
function item(t){return '<li><div><b>'+h(t.title)+'</b><p>'+h(t.reason)+'</p></div>'+button(t.action)+'</li>'}
function view(s){
 const a=assess(s),top=a.top;
 return '<section class="w64" id="wizard64" aria-label="Мастер исходных данных"><div class="w64-head"><div><h2>Что уточнить сейчас</h2><p>'+h(a.summary)+'</p></div><span class="w64-badge">'+a.estimates+(a.conditional?' ориентиров концепции · ':' расчётных значений · ')+h(a.contour)+'</span></div>'+
 '<p class="w64-stage">Предварительная оценка: <b>'+a.preliminary+'</b> вопросов · Проверка и подготовка РСО/ТУ: <b>'+a.review+'</b>. Это список уточнений, не процент готовности проекта.</p>'+
 (top.length?'<ol class="w64-main">'+item(top[0])+'</ol>':'<p>По рассмотренным признакам вопросов нет. Проверка специалистом остаётся обязательной.</p>')+
 '<details><summary>Следующие вопросы и полный список по разделам</summary>'+(top.length>1?'<h3>Следующие приоритеты</h3><ol class="w64-main">'+top.slice(1).map(item).join('')+'</ol>':'')+a.groups.map(g=>'<div class="w64-group"><h3>'+h(g.name)+' · '+g.tasks.length+'</h3>'+(g.tasks.length?'<ul>'+g.tasks.map(t=>item(t)).join('')+'</ul>':'<p>Нет дополнительных вопросов мастера; это не подтверждает соответствие.</p>')+'</div>').join('')+'</details><small>Поля заполняются только в исходных разделах. Результаты расчёта не изменяются мастером.</small></section>';
}
function sheets(s){const a=assess(s);return {'Вопросы проекта':[['Контур',a.contour],['Состояние',a.summary],['Статус','Рабочий список; не разрешение на подачу РСО и не нормативное заключение.'],['Этап','Раздел','Вопрос','Зачем','Куда перейти'],...a.tasks.map(t=>[t.phase==='preliminary'?'Предварительная оценка':'Проверка/РСО',t.group,t.title,t.reason,t.action.label])]}}
const api={assess,view,sheets};if(node)module.exports=api;else root.Wizard64=api;
})(typeof window==='undefined'?globalThis:window);
