/* Quality77: read-only evidence and urban quality review. No external traffic or project writes. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Quality77=api})(globalThis,function(root){
'use strict';
const node=typeof module==='object',dep=(file,global)=>node?require('./'+file):root[global];
const clone=x=>JSON.parse(JSON.stringify(x)),txt=x=>String(x??'').trim(),H=x=>String(x??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const nn=(x)=>{if(typeof x==='string'){x=x.trim().replace(/\u00a0/g,' ').replace(',','.');if(!x||!/^\d+(?:\.\d+)?$|^\d{1,3}(?: \d{3})+(?:\.\d+)?$/.test(x))return null;x=Number(x.replace(/ /g,''))}return typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1e12?x:null};
const q=(a,b,m=1)=>a!==null&&b!==null&&b>0&&Number.isFinite(a/b*m)?a/b*m:null;
const known=x=>!!txt(x)&&!/^[-–—?.\s]+$|^(?:нет(?: данных| документа)?|не (?:проверено|указано|задано|установлено)|неизвестно)$/i.test(txt(x));
const cadOK=x=>/^\d{1,2}:\d{1,2}:\d{1,7}:\d{1,20}$/.test(x);
const refs={basis:'Кн. 1, PDF стр. 10 (методический документ); параметры: стр. 59, 87, 117; методы: стр. 273–276.',
  built:'Кн. 2, PDF стр. 31–35, 112–113, 174–177: существующая среда, пространственный конверт и ограничения.',
  context:'Кн. 3, PDF стр. 35–36, 50, 188–189, 267–271: три масштаба, сверка проектных показателей и окружения.',
  yard:'Кн. 4, PDF стр. 139–141: пешеходные связи, пожарный проезд, тихие и шумные зоны двора.',
  brief:'Кн. 5, PDF стр. 40–42: задание, цели и состав проектной документации.',
  review:'Кн. 6, PDF стр. 33–35, 77–78: полнота атрибутов, происхождение и раздельная оценка масштабов.'};
const profiles=Object.freeze({
 low:{label:'Малоэтажная',pages:'Книга 1, PDF стр. 59',area:55,density:[4,8],population:[50,80],housing:[35,50],green:[30,null],business:[10,20],publicGreen:[15,null],roads:[10,15],quarter:[1.8,5],side:[null,510],quarterDensity:[1.5,16],paths:[null,120]},
 medium:{label:'Среднеэтажная',pages:'Книга 1, PDF стр. 87; Книга 3, PDF стр. 50',area:26,density:[8,15],population:[300,350],housing:[30,35],green:[10,null],business:[20,30],publicGreen:[40,null],roads:[15,18],quarter:[.9,4.5],side:[null,250],quarterDensity:[5,40],paths:[null,120]},
 central:{label:'Центральная',pages:'Книга 1, PDF стр. 117',area:14,density:[15,20],population:[350,450],housing:[25,30],green:[6,null],business:[30,null],publicGreen:[45,null],roads:[18,null],quarter:[.4,.9],side:[null,150],quarterDensity:[12,50],paths:null}
});
function inspect(state){
 const s=clone(state||{}),R=dep('readiness53-engine','Readiness53'),S=dep('sources75','Sources75'),N=dep('norm72','Norm72'),M=dep('model','Model'),P=dep('planning-engine','PlanningEngine');
 const rows=[],add=(r)=>rows.push({...r});
 let ready=null,parcel=null,profile=null,core=null;
 try{ready=R.inspect(s);for(const r of ready.open||[])add({group:r.group,id:r.key,title:r.label,level:r.level,owner:r.owner,detail:r.detail,action:r.action,source:r.src||'',jump:r.jump})}catch(e){add({group:'Участок',id:'readiness',title:'Проверка исходных данных недоступна',level:'block',owner:'ГИП',detail:String(e.message||e),action:'Проверьте целостность проекта и повторите.',source:refs.review,jump:'gipland'})}
 try{
   const c=ready?.contour||R.contour(s);
   if(c.one&&c.land>0&&!c.mismatch){
     parcel=c;
     // Exact same bound data only. Unbound records are never authoritative.
     const sources=S.compare(s,c.one,c.region);
     for(const r of sources){
       const bound=r.values.filter(v=>v.bound&&v.value!==null&&v.value!==''),unbound=r.values.filter(v=>!v.bound);
       if(r.status.includes('Расхождение'))add({group:'Источники',id:'src:'+r.key,title:r.label,level:'block',owner:'ГИП / архитектор',detail:bound.map(v=>[v.source,v.file,v.value,v.page?'стр. '+v.page:''].filter(Boolean).join(' · ')).join(' | '),action:'Сопоставить оригиналы, контур, методику и редакции. Не выбирать большее или меньшее автоматически.',source:refs.review,jump:'gipland'});
       else if(unbound.length)add({group:'Источники',id:'unbound:'+r.key,title:r.label,level:'need',owner:'ГИП',detail:'Есть записи без кадастровой привязки: '+unbound.map(v=>v.file||v.source).join(' / '),action:'Привязать к оригиналу текущего участка; не переносить до проверки.',source:refs.review,jump:'gipland'});
     }
   }
 }catch(e){add({group:'Источники',id:'sources',title:'Не удалось сопоставить источники',level:'need',owner:'ГИП',detail:String(e.message||e),action:'Сверить оригиналы вручную.',source:refs.review,jump:'gipland'})}
 try{profile=N.status(s);if(profile.error)add({group:'Нормативы',id:'profile',title:'Профиль конкретного ЗУ',level:'stale',owner:'ГИП / архитектор',detail:profile.error,source:refs.brief,action:'Восстановить подтверждённую привязку и редакцию.',jump:'norms'});
   else if(!profile.profile)add({group:'Нормативы',id:'profile',title:'Применимость местных ставок',level:'need',owner:'ГИП / архитектор',detail:'Отдельный профиль конкретного ЗУ не подтверждён. Региональный расчёт может оставаться условным.',action:'Если ГПЗУ/ППТ устанавливает свои показатели, сверить их в нормативном разделе; иначе указать основание.',source:refs.context,jump:'norms'});
 }catch(e){add({group:'Нормативы',id:'profile-invalid',title:'Профиль недоступен',level:'block',owner:'ГИП',detail:String(e.message||e),action:'Проверить реквизиты.',source:refs.brief,jump:'norms'})}
 try{
   const d=P.study(s),v=M.aggregate(s.houses||[],M.options(s),s.shared||{},s.audit||{}).v;
   const field=x=>nn(v[x]);
   core={scope:d.scope,estimated:!!d.concept||!!s.planning?.optimization49,land:field('land'),footprint:field('footprint'),gfa:field('gfa'),apartments:field('apartments'),area:field('area'),population:field('population'),commercial:field('commercial'),green:field('green')};
 }catch{}
 const guidance=[
 {id:'context-review',group:'Городская среда',title:'Окружение и точки притяжения',detail:'Проверить окружающую застройку, уличные и пешеходные связи, общественный транспорт, школы и ДОО (только фактическую свободную вместимость), зоны влияния, геологию и собственность.',action:'Сформировать отдельную контекстную зону; ВРИ, правовой режим и транспортный доступ подтвердить документами.',source:refs.context+' '+refs.review,owner:'Архитектор / ГИП',level:'guide',jump:'map30'},
 {id:'yard',group:'Городская среда',title:'Двор и доступность',detail:'Нужны непрерывные пути от входов, разделение тихого и шумного отдыха; пожарный проезд не совмещать с препятствиями. Рекомендации Стандарта не заменяют требования ПБ.',action:'Проверить на плане, а не только по площади. Геометрия и ПБ не подтверждаются этим модулем.',source:refs.yard,owner:'Архитектор / ПБ',level:'guide',jump:'land'},
 {id:'built',group:'Городская среда',title:'Сценарий существующей территории',detail:'Если территория застроена, установить исходную площадь и население, сохраняемые и сносимые здания, доступность сетей. Рост, сохранение и сжатие — разные задачи.',action:'Сверить исходное состояние, режим использования и программу этапов.',source:refs.built,owner:'Архитектор / ГИП',level:'guide',jump:'plot'},
 {id:'brief',group:'Городская среда',title:'Задание и цели',detail:'Зафиксировать границы, тип ДПТ/ПД, цели, критерии качества, ответственного, дату и версию исходных данных.',action:'Согласовать задание до фиксации варианта; повторить сверку ТЭП после изменения.',source:refs.brief+' '+refs.context,owner:'ГИП / заказчик',level:'guide',jump:'gipland'}
 ];
 const counts={block:rows.filter(r=>r.level==='block').length,open:rows.filter(r=>['need','stale'].includes(r.level)).length,other:rows.filter(r=>!['block','need','stale'].includes(r.level)).length};
 return {project:txt(s.opt?.name)||'Новый ЖК',cad:parcel?.one||null,counts,rows,guidance,core,disclaimer:'Список выявляет незаполненные/неподтверждённые данные. Отметки, совпадения и ориентиры не являются разрешением, экспертизой или нормативным заключением.'};
}
function summary(s){const a=inspect(s);return {...a.counts,text:a.counts.block?'Сначала устраните блокирующие вопросы ('+a.counts.block+').':a.counts.open?'Нужны данные или повторная сверка ('+a.counts.open+').':'Открытых вопросов в проверенном перечне нет; градостроительное соответствие не подтверждено.',top:a.rows.slice().sort((x,y)=>(x.level==='block'?0:1)-(y.level==='block'?0:1)).slice(0,3).map(x=>({title:x.title,owner:x.owner,jump:x.jump}))}}
function comparableRange(value,range){if(!range)return 'not_applicable';if(value===null)return 'unknown';return (range[0]!==null&&value<range[0]||range[1]!==null&&value>range[1])?'outside':'within'}
function compareProfile(model,ctx={},quarter={}){
 if(!Object.hasOwn(profiles,model))return {error:'Выберите модель Стандарта.'};
 const p=profiles[model],ctxOK=ctx.confirm===true&&known(ctx.source)&&known(ctx.scope)&&nn(ctx.area)>0,quarterOK=quarter.confirm===true&&known(quarter.source)&&known(quarter.scope)&&nn(quarter.area)>0;
 // Only a separately identified whole walkable context (not project-only parcel) can be compared.
 const C=k=>ctxOK?nn(ctx[k]):null,Q=k=>quarterOK?nn(quarter[k]):null;
 const ca=C('area'),pr=C('gross'),pop=C('population'),house=C('housing'),green=C('green'),business=C('business'),pg=C('publicGreen'),pa=C('publicArea'),roads=C('roads'),qa=Q('area'),qg=Q('gross');
 const out=[];
 const metric=(scope,key,label,value,range,unit,issue='')=>out.push({scope,key,label,value:issue?null:value,range,unit,status:issue?'unknown':comparableRange(value,range),issue,source:p.pages+'; '+refs.context+(scope==='Контекст'?' · '+txt(ctx.source):' · '+txt(quarter.source))});
 const inconsistency=(a,b,msg)=>a!==null&&b!==null&&a>b?msg:'';
 metric('Контекст','density','Плотность застройки',q(pr,ca,.001),p.density,'тыс. м²/га');
 metric('Контекст','population','Плотность населения',q(pop,ca),p.population,'чел./га');
 metric('Контекст','housing','Жилищная обеспеченность',q(house,pop),p.housing,'м²/чел.',inconsistency(house,pr,'Площадь жилья больше общей площади (сверить методику).'));
 metric('Контекст','green','Озеленение на жителя',q(green,pop),p.green,'м²/чел.',inconsistency(green,ca===null?null:ca*10000,'Озеленение больше территории.'));
 metric('Контекст','business','Общественно-деловые помещения',q(business,pr,100),p.business,'%',inconsistency(business,pr,'Общественно-деловые площади превышают сумму площадей.'));
 metric('Контекст','publicGreen','Озеленение территорий общего пользования',q(pg,pa,100),p.publicGreen,'%',inconsistency(pg,pa,'Озеленение превышает площадь общего пользования.')||inconsistency(pa,ca===null?null:ca*10000,'Общая территория превышает границы контекста.'));
 metric('Контекст','roads','Плотность уличной сети',q(roads,ca,100),p.roads,'км/км²');
 metric('Квартал','quarter','Площадь квартала',qa,p.quarter,'га');
 metric('Квартал','side','Максимальная длина стороны',Q('side')>0?Q('side'):null,p.side,'м');
 metric('Квартал','quarterDensity','Плотность надземной застройки квартала в красных линиях',q(qg,qa,.001),p.quarterDensity,'тыс. м²/га');
 metric('Квартал','paths','Интервал сквозных велопешеходных путей',Q('paths')>0?Q('paths'):null,p.paths,'м');
 return {model:p.label,targetArea:p.area,ctxOK,quarterOK,scopeNotice:ca===null||ca===0?'Контекстная площадь неизвестна.':ca!==p.area?'Размер контекста отличается от рекомендуемого. Проверьте границы и методику; не масштабировать ограничения автоматически.':'Площадь совпадает с ориентиром; это не подтверждает применимость.',rows:out,disclaimer:'Рекомендательные параметры городской среды — не норматив ЗУ. Учёт контекста должен включать существующую и планируемую застройку одной зоны. Для школ/ДОО и парковок применяются отдельные расчёты и местные нормативы. Не переносить результаты в Кз/КПЗ.'};
}
const aliases={cad:['кн','кадастровый номер','cad','cadastral number'],building:['корпус','дом','building'],section:['секция','section'],floor:['этаж','основной этаж квартиры','floor','apartment floor'],apartment:['квартира','номер квартиры','apartment','apartment number'],area:['площадь квартиры без летних, м2','площадь квартиры без летних, м²','apartment area heated m2','heated area m2']};
const normalize=x=>txt(x).toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
function parseCSV(input){
 const str=String(input??'').replace(/^\uFEFF/,'');if(str.length>5*1024*1024)throw Error('До 5 МиБ.');
 // Require semicolon/tab or conventional comma header with all known required fields; support RFC quoted delimiters/newlines.
 const first=str.split(/\r?\n/,1)[0],sep=first.includes('\t')?'\t':first.includes(';')?';':',';
 let rows=[],row=[],cell='',quote=false,after=false;
 const push=()=>{row.push(cell);cell='';after=false};
 for(let i=0;i<str.length;i++){
   const ch=str[i];if(quote){if(ch==='"'&&str[i+1]==='"'){cell+='"';i++}else if(ch==='"'){quote=false;after=true}else cell+=ch;continue}
   if(ch==='"'&&!cell&&!after){quote=true;continue}
   if(ch===sep){push();continue}
   if(ch==='\n'||ch==='\r'){if(ch==='\r'&&str[i+1]==='\n')i++;push();rows.push(row);row=[];continue}
   if(after||ch==='"')throw Error('Некорректное экранирование CSV.');cell+=ch;
 }
 if(quote)throw Error('Незакрытые кавычки.');if(row.length||cell.length||after){push();rows.push(row)}
 return rows;
}
function apartmentRows(table,cad){
 if(!Array.isArray(table)||!table.length||table.length>10001)return {rows:[],issues:['Требуется таблица до 10 000 квартирных строк.'],total:null,count:null,blocked:true};
 const head=table[0].map(normalize),idx={};
 for(const [k,n] of Object.entries(aliases)){const found=head.map((x,i)=>n.includes(x)?i:-1).filter(i=>i>=0);if(found.length!==1)return {rows:[],issues:['Неоднозначный или отсутствующий заголовок: '+n[0]],total:null,count:null,blocked:true};idx[k]=found[0]}
 const by=new Map,issues=[],duplicates=[];
 if(!cadOK(cad||''))issues.push('Текущий единый кадастровый номер неизвестен/не сверен.');
 for(let i=1;i<table.length;i++){
   const r=table[i]||[];if(!r.some(v=>txt(v)))continue;
   const row={line:i+1,cad:txt(r[idx.cad]),building:txt(r[idx.building]),section:txt(r[idx.section]),floor:txt(r[idx.floor]),apartment:txt(r[idx.apartment]),area:nn(r[idx.area])};
   if(!cadOK(row.cad)||row.cad!==cad){issues.push('Строка '+row.line+': другой либо отсутствующий КН.');continue}
   if(!known(row.building)||!known(row.section)||!known(row.floor)||!known(row.apartment)||!(row.area>0)||[row.building,row.section,row.floor,row.apartment].some(x=>x.length>150)){issues.push('Строка '+row.line+': неполный ключ квартиры или некорректная площадь.');continue}
   const key=JSON.stringify([row.cad,normalize(row.building),normalize(row.section),normalize(row.floor),normalize(row.apartment)]);
   const old=by.get(key);
   if(old){if(old.area!==row.area){issues.push('Строки '+old.line+' / '+row.line+': одна квартира с разными площадями.');old.conflict=true;row.conflict=true;duplicates.push(row)}else duplicates.push({...row,duplicateOf:old.line});}
   else by.set(key,row)
 }
 const rows=[...by.values()];if(!rows.length)issues.push('Нет пригодных квартирных строк.');
 const total=rows.reduce((sum,r)=>sum+r.area,0);
 if(!Number.isFinite(total)||total>1e12)issues.push('Суммарная площадь вне допустимого диапазона.');
 return {rows,duplicates,issues:issues.slice(0,200),issueCount:issues.length,blocked:issues.length>0,total:issues.length?null:total,count:issues.length?null:rows.length};
}
const fmt=x=>x===null||x===undefined?'Нет данных':Number.isFinite(x)?x.toLocaleString('ru-RU',{maximumFractionDigits:2}):String(x);
const safeCsv=x=>'"'+String(x??'').replace(/^[\s\uFEFF]*[=+@-]/,v=>"'"+v).replace(/"/g,'""')+'"';
function csv(a,cmp=null,candidate=null){
 const rows=[['Проект',a.project],['КН',a.cad],['Ограничение',a.disclaimer],['Раздел','Позиция','Статус','Ответственный','Данные','Следующее действие','Источник']];
 for(const r of [...a.rows,...a.guidance])rows.push([r.group,r.title,r.level,r.owner,r.detail,r.action,r.source]);
 if(cmp&&!cmp.error)rows.push([],['Городская модель',cmp.model,cmp.disclaimer],['Масштаб','Показатель','Значение','Ед.','Ориентир от','до','Сопоставление','Источник'],...cmp.rows.map(r=>[r.scope,r.label,r.value,r.unit,r.range?.[0],r.range?.[1],r.status,r.source]));
 if(candidate){rows.push([],['Квартирная экспликация (кандидаты; не перенесено в проект)',candidate.name,candidate.revision,candidate.confirmed?'Сверка отмечена пользователем':'Не подтверждено'],['КН','Корпус','Секция','Этаж','Квартира','Площадь без летних, м²','Строка','Повтор/конфликт']);for(const r of [...candidate.result.rows,...(candidate.result.duplicates||[])])rows.push([r.cad,r.building,r.section,r.floor,r.apartment,r.area,r.line,r.conflict?'Конфликт':r.duplicateOf?'Повтор строки '+r.duplicateOf:'']);rows.push(['Уникальные квартиры (при отсутствии блокеров)',candidate.result.count],['Сумма площадей (при отсутствии блокеров)',candidate.result.total],...candidate.result.issues.map(x=>['Замечание',x]));}
 return '\ufeff'+rows.map(r=>r.map(safeCsv).join(';')).join('\r\n')
}
const transferSignature=s=>JSON.stringify([s.opt?.name,s.opt?.region,s.opt?.stage,s.opt?.scope,s.opt?.contour,s.gip?.land?.cad,s.shared?.land,(s.houses||[]).map(h=>[h.name,h.method])]);
function transferPlan(state,candidate){
 const a=inspect(state);
 if(candidate?.signature&&candidate.signature!==transferSignature(state))return {error:'Проект или состав домов изменился; повторите чтение экспликации.',rows:[]};
 if(!candidate?.confirmed||candidate.result?.blocked||!a.cad||!candidate.result?.rows?.length||candidate.result.rows.some(r=>r.cad!==a.cad))return {error:'Нужны сверенный черновик, тот же КН и отсутствие конфликтов.',rows:[]};
 const buckets=new Map;
 for(const r of candidate.result.rows){const key=normalize(r.building),x=buckets.get(key)||{building:r.building,count:0,area:0};x.count++;x.area+=r.area;buckets.set(key,x)}
 const houses=state.houses||[],rows=[];
 for(const x of buckets.values()){
  const matches=houses.filter(h=>normalize(h.name)===normalize(x.building));
  const h=matches.length===1?dep('model','Model').normalize(matches[0]):null,mix=matches.length===1&&matches[0].method==='mix';
  for(const [key,label,value] of [['apartments','Квартиры, шт.',x.count],['area','Площадь квартир без летних помещений, м²',x.area]]){
   const current=h?nn(h[key]):null;
   const status=!h?'Не сопоставлен один дом — уточнить вручную':mix?'Квартирография: сверить её строки, не заменять расчётный итог':current===null?'Поле пустое — можно проверить и внести':Math.abs(current-value)<1e-8?'Совпадает — не менять':'Расхождение — не перезаписывать';
   rows.push({cad:a.cad,building:x.building,key,label,value,current,status,eligible:!!h&&!mix&&current===null});
  }
 }
 return {rows,error:null};
}
function transferCSV(state,candidate){
 const x=transferPlan(state,candidate);if(x.error)throw Error(x.error);
 const rows=[['Ведомость ручного переноса; не импорт реестра. Данные не меняются.'],['Документ',candidate.name,'Редакция',candidate.revision],['КН','Дом','Поле','Кандидат','Текущее значение','Действие'],...x.rows.map(r=>[r.cad,r.building,r.label,r.value,r.current,r.status])];
 return '\ufeff'+rows.map(r=>r.map(safeCsv).join(';')).join('\r\n')
}
function mount(host,opts={}){
 if(!host||host.dataset.quality77)return;
 host.dataset.quality77='1';
 const read=typeof opts.read==='function'?opts.read:()=>opts.state||{},$=s=>host.querySelector(s),esc=H;
 let candidate=null,seq=0;
 const levels={block:'Блокирует',need:'Нужны данные / сверка',stale:'Устарела отметка',note:'Предварительно',record:'Отметка специалиста',na:'Не применяется по основанию',guide:'Рекомендация'};
 const fields=(prefix,spec)=>spec.map(([k,label])=>'<label>'+esc(label)+'<input type="text" inputmode="decimal" autocomplete="off" name="'+prefix+k+'" placeholder="Нет данных"></label>').join('');
 const contextFields=[['area','Площадь контекста, га'],['gross','Общая площадь зданий (по внешним габаритам), м²'],['population','Численность жителей, чел.'],['housing','Площадь жилья, м²'],['green','Озеленённые территории, м²'],['business','Общественно-деловые помещения, м²'],['publicGreen','Озеленение территорий общего пользования, м²'],['publicArea','Территории общего пользования, м²'],['roads','Улично-дорожная сеть, км']];
 const quarterFields=[['area','Площадь квартала в красных линиях, га'],['gross','Надземная площадь ОКС по внешним габаритам (без подземной), м²'],['side','Максимальная длина стороны, м'],['paths','Интервал сквозных велопешеходных путей, м']];
 host.innerHTML='<section class="quality77" aria-label="Готовность и городская среда"><h2>Качество исходных данных</h2><p>Раздельно: обязательные проверки исходных данных и рекомендации Стандарта КРТ. Проверка не подтверждает разрешение, нормативное соответствие или достоверность документа.</p><div class="q77-summary"></div><button type="button" class="q77-refresh">Обновить список</button> <button type="button" class="q77-export">Скачать протокол CSV</button><details open><summary>Что уточнить в проекте</summary><div class="q77-list"></div></details><details><summary>Городская среда · рекомендации</summary><div class="q77-guidance"></div><label>Целевая модель<select name="model"><option value="">Не выбрана</option>'+Object.entries(profiles).map(([k,p])=>'<option value="'+k+'">'+esc(p.label)+'</option>').join('')+'</select></label><p>Не использовать площадь отдельного ЗУ вместо площади зоны пешеходной доступности. Включите в контекст существующее и проектируемое. Источники и границы обязательны для сравнения.</p><fieldset><legend>Контекстная территория</legend><div class="q77-fields"><label>Граница/описание контекста<input name="ctxscope"></label><label>Документ, редакция, лист<input name="ctxsource"></label>'+fields('ctx',contextFields)+'</div><label class="q77-check"><input type="checkbox" name="ctxconfirm">Указал полный контекст (не один ЗУ), проверил одинаковую границу и способ подсчёта.</label></fieldset><fieldset><legend>Квартал</legend><div class="q77-fields"><label>Граница/описание квартала<input name="qscope"></label><label>Документ, редакция, лист<input name="qsource"></label>'+fields('q',quarterFields)+'</div><label class="q77-check"><input type="checkbox" name="qconfirm">Указал конкретный квартал в красных линиях; подтвердил, что в площадь ОКС входят только надземные части по единой методике.</label></fieldset><button type="button" class="q77-compare">Сравнить с рекомендациями</button><div class="q77-model"></div></details><details><summary>Квартирная экспликация · подготовка кандидатов для ввода</summary><p>Локальная обработка CSV / TSV / XLSX, включая табличную выгрузку из Revit с указанными колонками. Каждая строка — квартира целиком, а не помещение. Укажите этаж квартиры; для многоуровневой квартиры один и тот же основной этаж во всех её строках. Ключ включает КН, дом, секцию, этаж и квартиру. Площадь — без летних помещений, в м². IFC, DWG и нативный Revit-файл не читаются.</p><div class="q77-fields"><label>Документ/шифр<input name="candidateName" maxlength="250"></label><label>Редакция, лист<input name="candidateRevision" maxlength="250"></label><label>Файл<input type="file" name="file" accept=".csv,.tsv,.xlsx"></label></div><label>Или вставьте таблицу<textarea name="table" rows="4" placeholder="КН;Корпус;Секция;Этаж;Квартира;Площадь квартиры без летних, м2"></textarea></label><button type="button" class="q77-import">Подготовить кандидаты</button><p class="q77-msg" role="status"></p><div class="q77-candidate"></div><label class="q77-check"><input type="checkbox" name="candidateConfirmed" disabled>Сверил строки, весь перечень квартир и методику по исходному документу. Подтверждение относится к кандидату, не меняет проект.</label><button type="button" class="q77-transfer" disabled>Скачать ведомость ручного переноса</button> <button type="button" class="q77-to-input">Открыть исходные ТЭП →</button><p>Ведомость переноса не является шаблоном импорта целого проекта. Сопоставьте дома, внесите только проверенные пустые поля. Расхождения со внесёнными значениями не перезаписывайте автоматически.</p></details></section>';
 const say=s=>$('.q77-msg').textContent=s;
 const jump=page=>{if(typeof opts.navigate==='function')opts.navigate(page);else root.Studio?.go?.(page)};
 const value=name=>$('[name='+name+']')?.value??'';
 const checked=name=>!!$('[name='+name+']')?.checked;
 const data=(prefix,spec)=>({scope:value(prefix+'scope'),source:value(prefix+'source'),confirm:checked(prefix+'confirm'),...Object.fromEntries(spec.map(([k])=>[k,value(prefix+k)]))});
 const compare=()=>{const p=value('model');return p?compareProfile(p,data('ctx',contextFields),data('q',quarterFields)):null};
 function drawCompare(){
  const c=compare();$('.q77-model').innerHTML=!c?'':c.error?esc(c.error):'<p><b>'+esc(c.model)+'</b> · ориентир площади контекста '+fmt(c.targetArea)+' га. '+esc(c.scopeNotice)+'</p><p>'+esc(c.disclaimer)+'</p><div class="q77-scroll"><table><thead><tr><th>Территория / показатель</th><th>Значение</th><th>Ориентир</th><th>Сопоставление</th></tr></thead><tbody>'+c.rows.map(r=>'<tr><td>'+esc(r.scope+' · '+r.label)+'</td><td>'+esc(fmt(r.value)+' '+r.unit)+'</td><td>'+esc(r.range?(r.range[0]===null?'≤ '+r.range[1]:r.range[1]===null?'≥ '+r.range[0]:r.range.join('–')):'Нет ориентира')+'</td><td>'+esc({within:'В диапазоне рекомендации',outside:'Вне рекомендации',unknown:'Не определено',not_applicable:'Не задано для модели'}[r.status])+(r.issue?'<br>'+esc(r.issue):'')+'<details><summary>Источник</summary>'+esc(r.source)+'</details></td></tr>').join('')+'</tbody></table></div>'
 }
 function draw(){
  const a=inspect(read()),status=a.counts;
  $('.q77-summary').innerHTML='<b>Блокирующих: '+status.block+' · Требуют уточнения: '+status.open+'</b><p>'+esc(a.cad?'Текущий ЗУ: '+a.cad:'Нет подтверждённого единого КН')+'</p><p>'+esc(a.disclaimer)+'</p>';
  const list=a.rows.map(r=>'<article class="q77-item"><span class="q77-level q77-'+esc(r.level)+'">'+esc(levels[r.level]||r.level)+'</span><b>'+esc(r.title)+'</b><small>'+esc(r.group+' · '+r.owner)+'</small><p>'+esc(r.detail)+'</p><p>'+esc(r.action)+'</p>'+(r.source?'<details><summary>Источник</summary>'+esc(r.source)+'</details>':'')+(r.jump?'<button type="button" data-q77-jump="'+esc(r.jump)+'">Открыть раздел →</button>':'')+'</article>').join('');
  $('.q77-list').innerHTML=list||'<p>В этом перечне нет открытых вопросов. Это не заключение о соответствии.</p>';
  $('.q77-guidance').innerHTML=a.guidance.map(r=>'<article class="q77-item"><b>'+esc(r.title)+'</b><p>'+esc(r.detail)+' '+esc(r.action)+'</p><small>'+esc(r.source)+'</small></article>').join('');
 }
 function drawCandidate(){
   const r=candidate?.result,checkbox=$('[name=candidateConfirmed]'),button=$('.q77-transfer');checkbox.disabled=!r||r.blocked;checkbox.checked=!!candidate?.confirmed;
   const plan=candidate?.confirmed?transferPlan(read(),candidate):null;button.disabled=!plan||!!plan.error;
   $('.q77-candidate').innerHTML=!r?'':'<p>Уникальных квартир: '+esc(fmt(r.count))+' · Площадь: '+esc(fmt(r.total))+' м² · Повторных строк: '+(r.duplicates?.length||0)+'</p>'+(r.issues?.length?'<ul>'+r.issues.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+'<details><summary>Строки кандидатов (до 100 для просмотра)</summary><div class="q77-scroll"><table><tbody>'+[...r.rows,...(r.duplicates||[])].slice(0,100).map(row=>'<tr><td>'+esc([row.line,row.cad,row.building,row.section,row.floor,row.apartment].join(' · '))+'</td><td>'+esc(fmt(row.area))+' м²</td><td>'+esc(row.conflict?'Конфликт':row.duplicateOf?'Повтор':'Кандидат')+'</td></tr>').join('')+'</tbody></table></div></details>'+(plan?plan.error?'<p>'+esc(plan.error)+'</p>':'<div class="q77-scroll"><table><thead><tr><th>Дом / поле</th><th>Кандидат</th><th>Сейчас</th><th>Действие</th></tr></thead><tbody>'+plan.rows.map(r=>'<tr><td>'+esc(r.building+' · '+r.label)+'</td><td>'+esc(fmt(r.value))+'</td><td>'+esc(fmt(r.current))+'</td><td>'+esc(r.status)+'</td></tr>').join('')+'</tbody></table></div>':'');
 }
 function download(content,name){if(typeof opts.download==='function')return opts.download(new Blob([content],{type:'text/csv;charset=utf-8'}),name);const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 host.addEventListener('change',e=>{
  if(e.target.name==='candidateConfirmed'&&candidate){candidate.confirmed=e.target.checked;drawCandidate()}
  else if(['candidateName','candidateRevision','file','table'].includes(e.target.name)){candidate=null;seq++;drawCandidate()}
  else if(e.target.name?.startsWith('ctx')&&e.target.name!=='ctxconfirm'){ $('[name=ctxconfirm]').checked=false;drawCompare()}
  else if(e.target.name?.startsWith('q')&&e.target.name!=='qconfirm'){ $('[name=qconfirm]').checked=false;drawCompare()}
  else if(['model','ctxconfirm','qconfirm'].includes(e.target.name))drawCompare()
 });
 host.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b||!host.contains(b))return;
  if(b.dataset.q77Jump)return jump(b.dataset.q77Jump);
  if(b.classList.contains('q77-to-input'))return jump('calc');
  if(b.classList.contains('q77-refresh')){draw();drawCandidate();return}
  if(b.classList.contains('q77-compare')){drawCompare();return}
  if(b.classList.contains('q77-export'))return download(csv(inspect(read()),compare(),candidate),'Качество_ТЭП_0.77.csv');
  if(b.classList.contains('q77-transfer')){try{return download(transferCSV(read(),candidate),'Ведомость_ручного_переноса_квартир.csv')}catch(error){say(error.message);return}}
  if(!b.classList.contains('q77-import'))return;
  const stamp=++seq,signature=transferSignature(read()),cad=inspect(read()).cad;candidate=null;drawCandidate();b.disabled=true;say('Локальное чтение…');
  try{
   const name=txt(value('candidateName')),revision=txt(value('candidateRevision')),file=$('[name=file]').files?.[0],input=value('table');
   if(!known(name)||!known(revision))throw Error('Укажите документ, редакцию и лист.');
   if((!!file)===!!txt(input))throw Error('Выберите один источник: файл или таблицу.');
   let table=file?null:parseCSV(input);
   if(file){if(file.size>5*1024*1024)throw Error('Не более 5 МиБ.');if(/\.xlsx$/i.test(file.name)){if(!root.NGExcel?.read)throw Error('Чтение XLSX недоступно.');table=await root.NGExcel.read(file)}else if(/\.(csv|tsv)$/i.test(file.name))table=parseCSV(await file.text());else throw Error('Только CSV, TSV, XLSX.')}
   if(stamp!==seq||!host.isConnected)return;if(cad!==inspect(read()).cad||signature!==transferSignature(read()))throw Error('Контур изменился во время чтения.');
   const result=apartmentRows(table,cad);candidate={name,revision,result,signature,confirmed:false};
   say((file&&/\.xlsx$/i.test(file.name)?'XLSX: только лист, выбранный штатным импортом; формулы не пересчитываются. Сверьте лист. ':'')+(result.blocked?'Найдены блокирующие замечания; итог не определён.':'Кандидаты готовы. Подтвердите после сверки оригинала.'));
   drawCandidate();
  }catch(error){say(error.message||'Ошибка чтения.')}finally{b.disabled=false}
 });
 draw();drawCandidate()
}
return {refs,profiles,inspect,summary,compareProfile,parseCSV,apartmentRows,transferPlan,transferCSV,csv,mount};
});
