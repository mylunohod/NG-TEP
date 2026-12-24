/* Сокращённое представление рабочего стола. Черновик интерфейса; исходные данные не изменяются. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.Focus77=api})(globalThis,function(root){
'use strict';
const H=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const states=Object.freeze({red:'Нужно',yellow:'Предварительно',green:'Проверено'});
const labels={plot:'Участок',tep:'ТЭП',net:'Сети'};
const nextStage={plot:'tep',tep:'net'};
const numeric=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
const intents={quick:'Быстрая оценка',project:'ТЭП проекта',confirmed:'Сверка с документами'};
let short=false,stage='plot',intent=null;
const status=x=>Object.hasOwn(states,x)?x:'red';
const badge=x=>'<span class="f77badge f77-'+status(x)+'" data-focus77-status="'+status(x)+'">'+states[status(x)]+'</span>';
const escapeValue=(v,u='')=>v===null||v===undefined||v===''?'—':H(typeof v==='number'?(Number.isFinite(v)?numeric.format(v):'—'):v)+(u?' '+H(u):'');
const goLabel={plot:'Участок',tep:'ТЭП',net:'Сети'};
const route={plot:'go-plot',tep:'pro-go-calc',net:'go-eng'};
function action(item,cls=''){
 const a=typeof item.action==='string'?item.action:'';
 if(!/^(?:go-[a-zA-Z0-9]+|pro-go-[a-zA-Z0-9]+|edit|norm72-edit|lock71-edit|w71-task|w64-input|w64-concept|q55case[012]|passport64|report65gip|one)$/.test(a))return '';
 return '<button type="button" class="f77action '+H(cls)+'" data-act="'+H(a)+'"'+(item.task71?' data-task71="'+H(item.task71)+'"':'')+(item.proNet?' data-pro-net="'+H(item.proNet)+'"':'')+(item.disabled?' disabled aria-pressed="true"':'')+'>'+H(item.actionLabel||'Уточнить')+'</button>';
}
const dot=x=>'<span class="f77dot f77-'+status(x)+'" data-focus77-status="'+status(x)+'" title="'+H(states[status(x)])+'" aria-label="'+H(states[status(x)])+'"></span>';
const sr=x=>'<span class="f77sr">'+H(x)+'</span>';
function issue(i,mode,primary){
 return '<li class="f77issue" data-focus77-id="'+H(i.id||'')+'"><div>'+dot(i.status)+'<b>'+H(i.label)+'</b>'+sr(states[status(i.status)])+(i.detail?'<p>'+H(i.detail)+'</p>':'')+(mode&&i.origin?'<small>Источник: '+H(i.origin)+'</small>':'')+'</div>'+(i.action===primary?.action&&i.task71===primary?.task71&&i.proNet===primary?.proNet?'':action(i,'f77minor'))+'</li>';
}
function output(i,mode,{refs,missing=false,label}={}){
 const source=i.origin||'';
 const ref=refs?.get(source);
 const numericValue=Number.isFinite(i.value),compact=numericValue&&(numeric.format(i.value)+' '+(i.unit||'')).length<=13;
 const tag=missing?'':(i.status==='red'||i.status==='green'?dot(i.status):sr(states[status(i.status)]));
 return '<div class="f77metric" data-focus77-metric="'+H(i.id||'')+'" data-focus77-id="'+H(i.id||'')+'"><div>'+H(label||i.label)+(ref?'<sup title="'+H(source)+'">'+ref+'</sup>':'')+'</div><strong><span class="f77value'+(compact?' f77number':'')+(i.id==='cad'?' f77cad':'')+'">'+escapeValue(i.value,i.unit)+'</span>'+tag+'</strong>'+
 (missing?'<small>'+H(i.detail&&/^(?:не требуется|не применяется)/i.test(i.detail.trim())?i.detail:'Нет расчётного значения')+'</small>':'')+
 (label&&netKey(i)&&label!==i.label?'<small>'+H(i.label)+(i.scope?' · '+H(i.scope):'')+'</small>':'')+
 (!ref&&source?'<small>Источник: '+H(source)+'</small>':'')+
 (mode&&i.detail?'<small>'+H(i.detail)+'</small>':'')+'</div>';
}
function optional(i,mode){
 return '<li data-focus77-id="'+H(i.id||'')+'"><div><b>'+H(i.label)+'</b>'+(i.value!==undefined&&i.value!==null?' · '+escapeValue(i.value,i.unit):'')+(i.detail?'<p>'+H(i.detail)+'</p>':'')+(mode&&i.origin?'<small>Источник: '+H(i.origin)+'</small>':'')+'</div>'+action(i,'f77minor')+'</li>';
}
const netTitles={power:'Электроснабжение',water:'Водоснабжение',sewer:'Бытовые стоки',heat:'Теплоснабжение',rain:'Ливневая канализация',fire:'Пожаротушение',gas:'Газоснабжение',tel:'Связь'};
const netKey=i=>/^(?:rso:\d+:|case:|passport:)(power|water|sewer|heat|rain|fire|gas|tel)$/.exec(i.id||'')?.[1];
const volumeIDs=['apartments','area','residentialGross','aboveLessCommercial','commercial','sales','population','floors','gfa','footprint','norm-pop'];
function render(model,mode){
 const cur=model.current||model.stages?.find(s=>s.id===stage);
 if(!cur)throw Error('Не удалось получить этап.');
 const listed=(cur.issues||[]).slice(0,3),issues=listed.filter(i=>i.status==='red'||i.value===null||i.value===undefined||i.value==='');
 const filledPreliminary=listed.filter(i=>!issues.includes(i)&&i.status==='yellow');
 const remaining=(cur.items||[]).filter(i=>i.status!=='green'&&!listed.some(x=>x.id===i.id));
 const allOutputs=[...(cur.items||[]).filter(i=>i.value!==null&&i.value!==undefined&&i.value!==''),...(cur.outputs||[])].filter((i,n,list)=>!i.id||list.findIndex(x=>x.id===i.id)===n);
 const opts=cur.optional||[],seen=new Set(),refs=new Map();
 const primary=issues.find(i=>i.status==='red'&&i.action)||null;
 const scen=cur.id==='tep'?(model.scenarios||[]):[];
 if(scen.length)allOutputs.filter(i=>i.id==='scenario').forEach(i=>seen.add(i));
 const pick=(ids,label,allowMissing=false)=>{
  const i=allOutputs.find(x=>ids.includes(x.id))||(allowMissing?opts.find(x=>ids.includes(x.id)):null);
  if(!i)return allowMissing?{i:{id:ids[0],label,value:null},missing:true,label}:null;
  seen.add(i);
  if(i.origin&&!refs.has(i.origin))refs.set(i.origin,refs.size+1);
  return {i,missing:!i.status,label};
 };
 let groups=[];
 if(cur.id==='tep'){
  groups=[{title:'Объём застройки',entries:volumeIDs.map(id=>pick([id],null,['residentialGross','commercial'].includes(id))).filter(Boolean)},{title:'Территория и инфраструктура',entries:[]}];
  // Show explicit missing essentials even if the pure model cannot provide a row for them.
  const essentials={'kz':'Коэффициент застройки (Кз)','kpd':'Коэффициент плотности (КПЗ)','need:parking':'Потребность в парковке','need:green':'Озеленение','need:kids':'Детские площадки','need:sport':'Спортивные площадки','need:school':'Школа · потребность','need:doo':'ДОО · потребность'};
  groups[1].entries=Object.entries(essentials).flatMap(([id,label])=>{const out=pick([id],label,true);const limit=id==='kz'||id==='kpd'?pick(['limit:'+id],id==='kz'?'Предел Кз':'Предел КПЗ'):null;return limit?[out,limit]:[out];});
 }else if(cur.id==='net'){
  groups=[{title:'Потребность по сетям',entries:Object.entries(netTitles).map(([key,label])=>{
   const matches=allOutputs.filter(x=>netKey(x)===key);
   const item=matches.find(x=>x.status==='red')||matches[0]||(cur.items||[]).find(x=>netKey(x)===key)||opts.find(x=>netKey(x)===key);
   if(item){seen.add(item);if(item.origin&&!refs.has(item.origin))refs.set(item.origin,refs.size+1);}
   return {i:item||{id:'net:'+key,label,value:null},missing:!item?.status,label};
  })}];
 }else{
  groups=[{title:'Исходные данные',entries:allOutputs.slice(0,6).map(i=>pick([i.id],null)).filter(Boolean)}];
 }
 const overflow=allOutputs.filter(i=>!seen.has(i)),additional=opts.filter(i=>!seen.has(i)||cur.id==='net');
 const hasMetrics=groups.some(g=>g.entries.length);
 const metricMarkup=groups.filter(g=>g.entries.length).map(g=>'<section class="f77group"><h4>'+H(g.title)+'</h4><div class="f77metrics">'+g.entries.map(e=>output(e.i,mode,{...e,refs})).join('')+'</div></section>').join('');
 const primaryBtn=primary?action(primary.action==='edit'?{...primary,actionLabel:'Ввод / ГПЗУ'}:primary,'f77next'):(nextStage[cur.id]?'<button type="button" class="f77next" data-focus77-step="'+nextStage[cur.id]+'">Далее: '+goLabel[nextStage[cur.id]]+' →</button>':action({action:'passport64',actionLabel:'Паспорт PDF'},'f77next'));
 return '<section id="focus77Short" class="f77short" aria-label="Короткий рабочий маршрут">'+
  '<div class="f77intro"><nav class="f77steps" aria-label="Этапы оценки">'+model.stages.map((s,i)=>'<button type="button" data-focus77-step="'+H(s.id)+'" aria-current="'+(s.id===cur.id?'step':'false')+'"><span>'+Number(i+1)+'</span><b>'+H(labels[s.id]||s.label)+'</b>'+dot(s.status)+sr(states[status(s.status)])+'</button>').join('')+'</nav>'+
  '<div class="f77purpose"><label for="focus77Intent">Цель</label><select id="focus77Intent" aria-label="Цель проверки">'+Object.entries(intents).map(([v,l])=>'<option value="'+H(v)+'"'+(model.intent===v?' selected':'')+'>'+H(l)+'</option>').join('')+'</select></div></div>'+
  '<section class="f77card"><header><div><h3>'+H(goLabel[cur.id]||cur.label)+'</h3>'+badge(cur.status)+'</div><div class="f77headerActions">'+(cur.id==='plot'&&primary?.action!=='edit'?action({action:'edit',actionLabel:'Ввод / ГПЗУ'},'f77minor'):'')+primaryBtn+'</div></header>'+
  (scen.length?'<div class="f77scenarios"><h4>Вариант застройки</h4><div>'+scen.map(s=>'<article class="'+(s.selected?'selected':'')+'"><b>'+H(s.label)+'</b>'+(Array.isArray(s.outputs)?s.outputs.slice(0,2).map(i=>'<small>'+H(i.label)+': '+escapeValue(i.value,i.unit)+'</small>').join(''):'')+(s.status==='red'?'<small>'+dot(s.status)+H(s.detail||'Нет расчётного варианта')+'</small>':'')+action({...s,disabled:s.selected,actionLabel:s.selected?'Выбран':'Выбрать'},s.selected?'f77chosen':'f77minor')+'</article>').join('')+'</div></div>':'')+
  (hasMetrics?metricMarkup:'<p>Для расчёта нужны исходные данные.</p>')+
  (refs.size?'<details class="f77sources"><summary>Источники показателей</summary><ol>'+[...refs].map(([s,n])=>'<li>'+n+'. '+H(s)+'</li>').join('')+'</ol></details>':'')+
  (cur.id==='net'?'<p class="f77note">Это потребности или ориентиры. Запрос и лимит ТУ сверяются отдельно. Без подтверждённых ТУ запас не определён.</p>':cur.id==='tep'?'<p class="f77note">Расчётная потребность не подтверждает наличие мест или нормативное соответствие.</p>':'')+
  '<h4>Что уточнить сейчас</h4>'+(issues.length?'<ol id="focus77Issues">'+issues.map(i=>issue(i,mode,primary)).join('')+'</ol>':(!filledPreliminary.length?'<p class="f77note">Нет открытых действий для выбранной цели.</p>':''))+(filledPreliminary.length?'<p class="f77note">Предварительно: '+filledPreliminary.map(i=>H(i.label)).join(' · ')+'. Сверка источников в подробном разделе.</p>':'')+
  (remaining.length?'<details id="focus77Remaining"><summary>Остальные вопросы проверки · '+remaining.length+'</summary><ol>'+remaining.map(i=>issue(i,mode,null)).join('')+'</ol></details>':'')+
  (additional.length||overflow.length?'<details id="focus77Additional"><summary>Дополнительно</summary>'+(overflow.length?'<div class="f77metrics">'+overflow.map(i=>output(i,mode)).join('')+'</div>':'')+(additional.length?'<ul>'+additional.map(i=>optional(i,mode)).join('')+'</ul>':'')+'</details>':'')+
  '<div class="f77footer">'+action({action:route[cur.id]||'go-plot',actionLabel:'Подробный раздел →'},'f77minor')+'</div>'+
  '</section><p class="f77disclaimer">Проверено — сверка конкретного источника или расчёта; не заключение о соответствии. Без отдельной отметки расчётные значения предварительные. Красное — требуется уточнение.</p>'+
 '</section>';
}
function mount(app,{read,mode=false}={}){
 if(!app||typeof read!=='function')return;
 app.querySelector(':scope > #focus77Root')?.remove();
 const host=app.ownerDocument.createElement('div');host.id='focus77Root';
 app.prepend(host);
 function draw(focusTarget=''){
  host.dataset.short=String(short);
  host.innerHTML='<div class="f77switchbar"><strong class="f77switchTitle">Рабочий стол · представление</strong><div class="f77switch" role="group" aria-label="Представление рабочего стола"><button type="button" data-focus77-mode="short" aria-pressed="'+short+'">Короткий режим</button><button type="button" data-focus77-mode="full" aria-pressed="'+!short+'">Полный режим</button></div>'+(short?'':'<span>Короткий: только необходимое · 3 шага</span>')+'</div>';
  if(short){
   try{
    const options={stage};if(intent)options.intent=intent;
    const model=root.Focus77Engine.assess(read(),options);
    host.insertAdjacentHTML('beforeend',render(model,!!mode));
   }catch(e){host.insertAdjacentHTML('beforeend','<section id="focus77Short" class="f77card"><p role="alert">Короткое представление недоступно. Переключитесь в полный режим: все расчёты сохранены.</p></section>');}
  }
  if(focusTarget)host.querySelector(focusTarget)?.focus({preventScroll:true});
 }
 host.addEventListener('click',e=>{
  const sw=e.target.closest('[data-focus77-mode]');if(sw){short=sw.dataset.focus77Mode==='short';draw('[data-focus77-mode="'+sw.dataset.focus77Mode+'"]');return;}
  const nav=e.target.closest('[data-focus77-step]');if(nav&&Object.hasOwn(labels,nav.dataset.focus77Step)){stage=nav.dataset.focus77Step;draw('.f77steps [data-focus77-step="'+stage+'"]');return;}
  const a=e.target.closest('button[data-act]');if(a&&(['norm72-edit','lock71-edit','go-home'].includes(a.dataset.act)||(a.dataset.act==='w71-task'&&a.dataset.task71==='tep'))){
    // Existing direct jump may open an element on the original workbench.
    // Restore the original cards before the existing Studio click handler executes.
    short=false;host.dataset.short='false';
  }
 });
 host.addEventListener('change',e=>{if(e.target.id==='focus77Intent'&&Object.hasOwn(intents,e.target.value)){intent=e.target.value;draw('#focus77Intent');}});
 draw();
}
function decorateWizard(app,{read}={}){
 if(!short||!app)return;
 const form=app.querySelector('#form27');if(!form||form.dataset.focus77Decorated)return;
 form.dataset.focus77Decorated='true';
 const by=id=>form.querySelector('#'+id);
 function holder(id,field,caption){
  if(!field)return null;
  const el=app.ownerDocument.createElement('span');el.id='focus77Field-'+id;el.className='f77fieldState';el.setAttribute('aria-live','polite');el.dataset.caption=caption;
  field.closest('label')?.append(el);
  field.setAttribute('aria-describedby',[field.getAttribute('aria-describedby'),el.id].filter(Boolean).join(' '));
  return el;
 }
 const reg=by('region27'),area=by('area27'),apt=by('h27apartments'),size=by('h27area');
 const r=holder('region',reg,'Регион выбран'),a=holder('area',area,'Для быстрой оценки');
 let group=null;
 if(apt&&size){
  group=app.ownerDocument.createElement('p');group.id='focus77Field-housing';group.className='f77fieldState';group.setAttribute('aria-live','polite');
  const grid=apt.closest('label')?.parentElement;
  grid?.before(group);for(const field of [apt,size])field.setAttribute('aria-describedby',[field.getAttribute('aria-describedby'),group.id].filter(Boolean).join(' '));
  // Preserve every field and its existing handler; only collapse secondary fields.
  if(grid&&grid===size.closest('label')?.parentElement){
   const fields=[...grid.children].filter(x=>x!==apt.closest('label')&&x!==size.closest('label'));
   if(fields.length){const det=app.ownerDocument.createElement('details'),sum=app.ownerDocument.createElement('summary'),extra=app.ownerDocument.createElement('div');det.className='f77wizardExtra';sum.textContent='Дополнительно · другие показатели ТЭП';extra.className=grid.className;det.append(sum,extra);grid.after(det);fields.forEach(x=>extra.append(x));}
  }
 }
 const fn=by('fn27'),zone=by('s27zone');
 const fnGrid=fn?.closest('label')?.parentElement,zoneDetails=zone?.closest('details');
 if(fnGrid&&zoneDetails&&fnGrid.parentElement===form&&fnGrid.children.length===1){const summary=zoneDetails.querySelector('summary');summary.textContent='Дополнительно · зоны, ВРИ и кадастровый номер';summary.after(fnGrid);}
 const positive=x=>x&&x.value.trim()!==''&&Number.isFinite(Number(x.value))&&Number(x.value)>0;
 function set(el,key,txt){if(el)el.innerHTML=badge(key)+' <small>'+H(txt)+'</small>';}
 function update(){
  set(r,reg?.value?'yellow':'red',reg?.value?'Выбрано пользователем':'Выберите муниципалитет');
  let areaStatus=positive(area)?'yellow':'red',origin=positive(area)?'Ввод; источник уточнить':'Укажите площадь или продолжите с ГПЗУ';
  if(areaStatus==='yellow'&&typeof read==='function'&&!app.querySelector('.startTitle27')){
   try{const state=read(),item=root.Focus77Engine.assess(state,{stage:'plot'}).current?.items?.find(i=>i.id==='area');
    const sameRegion=reg?.value===state.opt?.region,sameCad=String(by('s27cad')?.value||'').trim()===String(state.planning?.site?.cad||state.gip?.land?.cad||'').trim();
    if(item?.status==='green'&&sameRegion&&sameCad&&Number(item.value)===Number(area.value)){areaStatus='green';origin=item.origin||'Сверено по источнику';}
   }catch{}
  }
  set(a,areaStatus,origin);
  if(group){
   const ready=positive(apt)||positive(size);
   set(group,ready?'yellow':'red',ready?'Есть исходные данные для начала.':'Для начала: площадь квартир или число квартир.');
  }
 }
 form.addEventListener('input',update);form.addEventListener('change',update);update();
}
function resetRoute(){stage='plot';intent=null;}
return Object.freeze({mount,render,decorateWizard,resetRoute});
});
