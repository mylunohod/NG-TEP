(function(root){
'use strict';
const node=typeof module==='object',dep=(file,name)=>node?require('./'+file):root[name];
const R=()=>dep('readiness53-engine','Readiness53'), E=()=>dep('rso-engine','RSOEngine'), N=()=>dep('net54','Net54'), I=()=>dep('input60','Input60'), Eng=()=>dep('engineering-engine','Engineering19'), C=()=>dep('concept63','Concept63');
const status={known:'Есть сведения',check:'Требует сверки',missing:'Нет данных',na:'Не применимо с основанием'};
const disclaimer='Рабочая ведомость. Не заключение о соответствии, не разрешение на подключение и не готовая заявка. Формы и комплект приложений уточняются в конкретной РСО. Наличие реквизитов или отметки самоконтроля не подтверждает документ и не заменяет проверку специалистом.';
const present=v=>typeof v==='string'&&v.trim().length>=3&&!/^(?:[-—–?.\s]+|нет(?: данных| документа| сведений)?|не (?:проверено|указано|задано|установлено)|неизвестно|уточнить|unknown|n\/a|б\/?н)$/i.test(v.trim());
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=v=>String(v??'').replace(/[\x00-\x1f\x7f]/g,' ').trim();
const fmt=(n,u='')=>Number.isFinite(n)?String(n.toLocaleString('ru-RU',{maximumFractionDigits:4}))+(u?' '+u:''):'';
const row=(key,label,state,value,reason,source='',review='',jump='')=>({key,label,state,value:clean(value),reason:clean(reason),source:clean(source),review:clean(review),jump});
const docs=['Форма выбранной РСО','Полномочия / документы на ЗУ','План, точка, трасса и этап','Обоснование запрашиваемой нагрузки'];
const modeNames={auto:'Автоматический расчёт / оценка',manual:'Введённый расчёт',linked:'Связанный расчёт',vk:'Расчёт ВК',mix56:'Расчёт групп водопотребителей',na:'Не применяется'};
const actions={gipland:'ГПЗУ и документы',plot:'Участок и ограничения',map30:'Карта участка',norms:'Нормативы',calc:'Исходные ТЭП',eng:'Сети и ТУ',ready53:'Готовность к проверке',reports:'Отчёты и комплект РСО'};
function choose(s,o){
 const cfg=s.rso32?.profiles?.length?s.rso32:{active:0,profiles:[E().empty()]};
 const profiles=o.profiles??cfg.profiles.map((_,i)=>i),keys=o.keys??E().keys;
 if(!Array.isArray(profiles)||!profiles.length||new Set(profiles).size!==profiles.length||profiles.some(i=>!Number.isInteger(i)||i<0||i>=cfg.profiles.length))throw Error('Некорректный выбор контуров ведомости');
 if(!Array.isArray(keys)||!keys.length||new Set(keys).size!==keys.length||keys.some(k=>!E().keys.includes(k)))throw Error('Некорректный выбор сетей ведомости');
 return {cfg,profiles:[...profiles].sort((a,b)=>a-b),keys:E().keys.filter(k=>keys.includes(k))};
}
function assess(s,o={}){
 const {cfg,profiles,keys}=choose(s,o),a=R().inspect(s),x=Eng().passport(s,s.gip?.normative?.quick||{}),general=I().assess(s),preliminary=a.mode==='Предварительная оценка'||x.mode==='concept';
 const site=a.rows.filter(z=>['Участок','ТЭП','Нормативы'].includes(z.group)).map(z=>{
  const noData=z.key==='cad'&&!a.contour.cad||z.key==='area'&&a.contour.land==null||z.key==='reg'&&!present(s.gip?.land?.regStatus)&&!present(s.planning?.site?.regStatus)||z.key==='tep'&&z.level==='block';
  const state=noData?'missing':z.level==='record'?'known':z.level==='na'?'check':z.key==='cad'||z.key==='area'?z.level==='note'?'known':'check':'check';
  return row(z.key,z.label,state,z.detail,z.action,z.src,z.date&&'Дата сверки: '+z.date,z.jump);
 });
 const documentRows=a.documents.map(z=>{
  const r=z.record||{},state=z.state==='na'?'na':z.state==='record'?'known':z.state==='stale'||present(z.source)?'check':'missing';
  return row('doc:'+z.key,z.label,state,state==='na'?r.note:r.doc||z.source,z.action,[r.doc||z.source,r.edition].filter(Boolean).join(' · '),[r.reviewer,r.checkedAt,r.note,z.state==='stale'?'Отметка устарела':''].filter(Boolean).join(' · '),z.jump);
 });
 const inputRows=general.tasks.filter(t=>['land','tep'].includes(t.kind)).map((t,i)=>row('input:'+i,t.title,'check','',t.reason,'Единый паспорт исходных данных','',t.jump));
 const networks=[];
 for(const index of profiles){
  const p=cfg.profiles[index],ass=E().assess(s,p,x),concept=preliminary?C()?.assess(s,p,x):null;
  const inp=I().assess({...s,rso32:{...cfg,active:index}});
  for(const key of keys){
   const sys=ass.systems[key],q=sys.c||{},n=N().row(key,sys),g=E().groups[key],na=n.na&&!sys.schemeConflict;
   const info=a.rows.find(z=>z.key==='rso:'+index+':'+key);
   const fields=[];
   const F=(k,l,v,why,src='',rv='')=>{fields.push(row(k,l,na?'na':present(v)?'check':'missing',na?q.basis:v,why,src,rv,'eng'))};
   F('organization','Ресурсоснабжающая организация',q.org,'Уточнить владельца сети и актуальную форму обращения.',q.org);
   F('point','Точка / граница подключения',q.point,'Разделить вводы и этапы; согласовать границу расчёта.',p.label);
   fields.push(row('mode','Расчётный режим / основание',na?'na':present(q.basis)?'check':'missing',na?q.basis:[modeNames[q.mode||'auto']||q.mode,q.basis].filter(Boolean).join(' · '),g.check,[g.ref,q.basis].filter(Boolean).join(' · '),sys.review,'eng'));
   const cv=concept?.eligible?concept.rows?.[key]:null;
   const shown=fmt(n.calc,n.calcUnit);
   const pre=fmt(cv?.value,cv?.unit);
   fields.push(row('demand','Расчётная потребность',na?'na':shown?'check':'missing',na?q.basis:shown&&[shown,n.calcLabel,n.calcKind].filter(Boolean).join(' · '),n.status,g.ref,sys.review,'eng'));
   if(preliminary&&pre&&!na)fields.push(row('concept','Отдельный ориентир концепции','check',pre+' · '+(cv.label||''),'Только оценка потенциала. Не переносить в заявку или ТУ без расчёта.',cv.ref||g.ref,'','eng'));
   fields.push(row('request','Запрашиваемая нагрузка',na?'na':Number.isFinite(n.request)&&present(q.basis34)?'check':'missing',na?q.basis:[fmt(n.request,n.requestUnit),q.basis34].filter(Boolean).join(' · '),'Проверить объём заявки и его основание. Это не расчётная потребность и не лимит ТУ.',q.basis34,'','eng'));
   fields.push(row('tu','Лимит и документ ТУ',na?'na':Number.isFinite(n.limit)&&present(q.tuRef)?'check':'missing',na?q.basis:[fmt(n.limit,n.limitUnit),q.tuRef,q.tuIssued66,q.tuUntil66,q.tuOrg66,q.tuPoint66,q.tuUnit66,q.tuRegime66,sys.tuIssue66].filter(Boolean).join(' · '),'Сверить оригинал, срок, режим, границу и точку; пустой лимит не означает ноль.',q.tuRef,'','eng'));
   fields.push(row('review','Сверка расчётной базы',na?'na':n.tone==='record'||sys.review==='Проверка расчётной базы отмечена пользователем'?'known':'check',na?q.basis:sys.review,'Отметка в калькуляторе относится к расчётной базе, а не к согласованию заявки или наличию документов.',q.basis,sys.review,'eng'));
   const marked=new Set(String(q.docs34||'').split(','));
   for(const [j,l] of docs.entries())fields.push(row('app:'+j,l,na?'na':marked.has(String(j))?'check':'missing',na?q.basis:marked.has(String(j))?'Отмечено в самоконтроле':'','Сверить фактическое приложение с требованиями выбранной РСО; перечень предварительный.',q.org,marked.has(String(j))?'Самоконтроль, не подтверждение файла':'','eng'));
   for(const [j,t] of inp.tasks.filter(t=>t.kind===key).entries())if(!na)fields.push(row('input:'+j,t.title,'check','',t.reason,'Единый инженерный паспорт','','eng'));
   if(sys.schemeConflict)fields.push(row('conflict','Применимость сети','check',n.status,'Устранить конфликт схемы и основания неприменимости.',inp.basis,'','eng'));
   if(!na)for(const [j,w] of (n.warnings||[]).entries())fields.push(row('warning:'+j,'Предупреждение расчёта','check',w,'Разобрать в расчётном листе.',g.ref,'','eng'));
   const readiness=na?'na':info?.level==='record'&&n.tone==='record'&&docs.every((_,i)=>marked.has(String(i)))?'check':fields.some(f=>f.state==='missing')?'missing':'check';
   networks.push({profileIndex:index,scope:p.label||'Контур '+(index+1),key,title:g.title,readiness,detail:na?'Основание введено, подтвердить применимость специалистом.':info?.detail||n.status,fields,calculation:n.status,review:sys.review,active:index===cfg.active});
  }
 }
 const counts=Object.fromEntries(Object.keys(status).map(k=>[k,[...site,...documentRows,...inputRows,...networks.flatMap(n=>n.fields)].filter(f=>f.state===k).length]));
 return {project:a.project,cad:a.contour.cad,preliminary,mode:preliminary?'Предварительный анализ потенциала':'Введённые ТЭП; требуют проверки',submission:'Комплект для проверки ГИПом / профильным специалистом. Готовность к подаче определяет специалист после проверки фактических документов.',status,site,documents:documentRows,inputs:inputRows,networks,counts,disclaimer};
}
const badge=k=>'<span class="k64badge k64-'+k+'">'+esc(status[k])+'</span>';
const button=(jump,label)=>'<button type="button" data-act="go-'+esc(jump)+'">'+esc(label||actions[jump]||'Уточнить')+' →</button>';
function fieldHtml(f,nav){return '<tr><th scope="row">'+esc(f.label)+'</th><td>'+badge(f.state)+'</td><td>'+esc(f.value||'—')+(f.source?'<small>Источник: '+esc(f.source)+'</small>':'')+(f.review?'<small>'+esc(f.review)+'</small>':'')+'</td><td>'+esc(f.reason)+(nav&&actions[f.jump]?'<div>'+button(f.jump)+'</div>':'')+'</td></tr>'}
const table=(fields,nav=false)=>'<div class="k64table"><table><thead><tr><th>Позиция</th><th>Статус</th><th>Сведения и источник</th><th>Что проверить и почему</th></tr></thead><tbody>'+fields.map(f=>fieldHtml(f,nav)).join('')+'</tbody></table></div>';
function view(s){
 const a=assess(s);
 return '<section class="k64" aria-label="Ведомость исходных данных и приложений"><h2>Исходные данные и приложения</h2><p class="k64intro">'+esc(a.mode)+' · '+esc(a.submission)+'</p><div class="k64stats">'+Object.entries(a.counts).map(([k,v])=>'<div>'+badge(k)+'<b>'+v+'</b></div>').join('')+'</div><p>'+esc(a.disclaimer)+'</p><details><summary>Участок, нормативы, ТЭП и документы</summary>'+table([...a.site,...a.documents,...a.inputs],true)+'</details><details><summary>Сети и комплект приложений ('+a.networks.length+')</summary>'+a.networks.map(n=>'<details class="k64net"><summary><span>'+esc(n.scope)+' · '+esc(n.title)+'</span>'+badge(n.readiness)+'</summary><p>'+esc(n.detail)+'</p>'+table(n.fields)+(n.active?'<button type="button" data-rso-open="'+n.key+'" data-rso-step="request">Расчёт и заявка →</button>':button('eng','Выбрать контур в сетях'))+'</details>').join('')+'</details><div class="k64actions">'+button('ready53')+button('reports')+button('eng','Сети и существующий комплект ZIP')+'</div></section>';
}
function sheets(s,o={}){
 const a=assess(s,o);
 const lines=[['Объект',a.project],['Кадастровый номер',a.cad||'Не указан'],['Режим',a.mode],['Статус подачи',a.submission],['Примечание',a.disclaimer],['Контур','Система / раздел','Позиция','Статус','Сведения','Источник','Что проверить и почему','Отметка']];
 const push=(p,k,f)=>lines.push([p,k,f.label,status[f.state],f.value,f.source,f.reason,f.review]);
 for(const f of [...a.site,...a.documents,...a.inputs])push('Общепроектный','Участок, ТЭП, документы',f);
 for(const n of a.networks)for(const f of n.fields)push((n.profileIndex+1)+' · '+n.scope,n.title,f);
 return {'РСО · ведомость ИД':lines};
}
function text(s,o={}){
 const a=assess(s,o),line=f=>[f.label+' — '+status[f.state],f.value&&'Сведения: '+f.value,f.source&&'Источник: '+f.source,f.review&&'Отметка: '+f.review,'Проверить: '+f.reason].filter(Boolean).join('\r\n');
 return ['ВЕДОМОСТЬ ИСХОДНЫХ ДАННЫХ И ПРИЛОЖЕНИЙ',a.project,'ЗУ: '+(a.cad||'Не указан'),a.mode,a.submission,a.disclaimer,'','ОБЩЕПРОЕКТНЫЕ СВЕДЕНИЯ',...([...a.site,...a.documents,...a.inputs].map(line)),'',...a.networks.flatMap(n=>['КОНТУР '+(n.profileIndex+1)+' · '+n.scope+' / '+n.title,status[n.readiness]+' · '+n.detail,...n.fields.map(line),''])].join('\r\n\r\n');
}
const api={assess,view,sheets,text,status};if(node)module.exports=api;else root.Kit64=api;
})(globalThis);
