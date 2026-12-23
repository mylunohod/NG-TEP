/* One local entry for initial documents. Candidate inspection only; no direct state writes. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Intake781=api})(globalThis,function(root){
'use strict';
const node=typeof module==='object';
const D=()=>node?require('./land-doc-engine'):root.LandDocs,T=()=>node?require('./tep761'):root.Tep761,X=()=>node?require('./intake781-xlsx'):root.Intake781Xlsx;
const H=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const types=Object.freeze({gpzu:'ГПЗУ',egrn:'ЕГРН',pzz:'ПЗЗ',pzu:'ПЗУ',ar:'АР',tep:'Ведомость ТЭП',pz:'Пояснительная записка',other:'Уточнить тип'});
const landType=t=>['gpzu','egrn','pzz'].includes(t);
const numeric=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
const fmt=x=>typeof x==='number'&&Number.isFinite(x)?numeric.format(x):String(x??'—');
function suggestType(name,text=''){
 const val=String(name??'').toLowerCase().replace(/ё/g,'е');
 const content=String(text??'').slice(0,2000).toLowerCase().replace(/ё/g,'е');
 const rule=[['gpzu',/(?:^|[^а-яa-z])гпзу(?:$|[^а-яa-z])|градостроительный план земельного участка/i],['egrn',/(?:^|[^а-яa-z])егрн(?:$|[^а-яa-z])|выписка из единого государственного реестра недвижимости/i],['pzz',/(?:^|[^а-яa-z])пзз(?:$|[^а-яa-z])|правила землепользования и застройки/i],['pzu',/(?:^|[^а-яa-z])пзу(?:$|[^а-яa-z])|схема планировочной организации земельного участка/i],['ar',/(?:^|[^а-яa-z])ар(?:$|[^а-яa-z])|архитектурные решения/i],['tep',/(?:^|[^а-яa-z])тэп(?:$|[^а-яa-z])|технико[- ]экономические показатели/i],['pz',/пояснительная записка|(?:^|[^а-яa-z])пз(?:$|[^а-яa-z])/i]];
 const a=rule.filter(([,r])=>r.test(val));
 if(a.length===1)return {kind:a[0][0],basis:'Предложено по имени файла'};
 if(a.length>1)return {kind:'other',basis:'Имя файла неоднозначно'};
 // Only explicit titles, not incidental mention of another document.
 const top=content.split(/\r?\n/).slice(0,6).join('\n');
 const b=rule.filter(([,r])=>r.test(top));
 return b.length===1?{kind:b[0][0],basis:'Предложено по первым строкам текста'}:{kind:'other',basis:'Тип требует выбора'};
}
function conflicts(rows){
 const by=new Map();for(const r of rows){const a=by.get(r.key)||[];a.push(r);by.set(r.key,a)}
 return new Set([...by].filter(([,xs])=>new Set(xs.map(x=>String(x.value)+'|'+String(x.unit||''))).size>1).map(([k])=>k));
}
function workbookCandidates(book){
 const rows=[],warnings=(book.warnings||[]).map(reason=>({where:'XLSX',raw:'',reason}));
 for(const sh of book.sheets){
  if(sh.visibility!=='visible'){warnings.push({where:sh.name,raw:'',reason:'Скрытый лист не использован; проверьте отдельно.'});continue}
  for(const rr of sh.rows){
   const cells=rr.cells,where=sh.name+' · '+cells.map(c=>c.address).join(', '),raw=cells.map(c=>c.value??'—').join(' | ');
   if(!cells.length)continue;
   if(cells.some(c=>c.warning)){if(/площадь|этаж|квартир|машино|объ[её]м/i.test(raw)||cells.some(c=>c.formula))warnings.push({where,raw,reason:cells.filter(c=>c.warning).map(c=>c.address+': '+c.warning).join('; ')});continue}
   const r=T().parseRows([{cells:cells.map(c=>c.value),where}]);
   for(const hit of r.rows){
    // Strict parser has already verified the label, exact unit, and value; retain exact numeric cell.
    const normalized=c=>String(c.value??'').trim().replace(/\s/g,'').replace(',','.');
    const viable=cells.slice(-2).filter(c=>normalized(c)!==''&&Number(normalized(c))===hit.value);
    if(viable.length!==1){warnings.push({where,raw,reason:'Не определена однозначная ячейка значения.'});continue}
    const cell=viable[0]; const formula=cell.formula;
    rows.push({...hit,where:sh.name+'!'+cell.address,raw:raw+(formula?' · формула: '+(formula.expression||'(общая формула)')+' · сохранённый результат, не пересчитан':''),sheet:sh.name,cell:cell.address,formula:formula?{...formula}:null});
   }
   warnings.push(...r.warnings);
  }
 }
 if(rows.length>2000)warnings.push({where:'XLSX',raw:'',reason:'Ограничение 2000 кандидатов.'});
 return {rows:rows.slice(0,2000),warnings:warnings.slice(0,200),truncated:!!book.truncated||rows.length>2000};
}
async function readFile(file){
 if(!file||!file.name||file.size>20*1024*1024)throw Error('Выберите файл до 20 МиБ.');
 const ext=file.name.split('.').at(-1).toLowerCase(),name=file.name.slice(0,180);
 let pages=null,workbook=null,tep=null,first='';
 if(ext==='xlsx'){workbook=await X().inspect(file);tep=workbookCandidates(workbook);}
 else if(ext==='pdf'){
  if(!root.LandDocUI?.pdfLib)throw Error('PDF.js недоступен.');
  pages=await D().pdfPages(await file.arrayBuffer(),await root.LandDocUI.pdfLib(),null,false);
  const a=[],warnings=[];for(const p of pages){
   if(p.suspect||!p.text){warnings.push({where:'Стр. '+p.page,raw:'',reason:'Нет пригодного текстового слоя. OCR не выполнялся.'});continue;}
   (p.layout||p.text).split(/\r?\n/).forEach((text,i)=>a.push({text,where:'Стр. '+p.page+', строка '+(i+1)}));
  }
  tep=T().parseRows(a);tep.warnings.unshift(...warnings);first=pages[0]?.text||'';
 }else if(['txt','csv','tsv'].includes(ext)){
  const bytes=await file.arrayBuffer();let value=new TextDecoder().decode(bytes);if(value.includes('\ufffd'))value=new TextDecoder('windows-1251').decode(bytes);
  if(value.length>1500000)throw Error('Текст превышает 1,5 млн символов. Разделите документ.');
  first=value;pages=value.split('\f').map((text,i)=>({page:i+1,text}));tep=T().parse(value,'Строка файла');
 }else throw Error('Поддерживаются читаемые PDF, XLSX, TXT, CSV, TSV. Скан — в штатном OCR; DOCX пока не подключён.');
 const suggestion=suggestType(name,first);
 return {name,ext,pages,workbook,tep,kind:suggestion.kind,suggestion:suggestion.basis};
}
function preview(d){
 if(landType(d.kind)){
  if(!d.pages)return {rows:[],warnings:[{reason:'Для ГПЗУ/ЕГРН/ПЗЗ нужен читаемый PDF/TXT. Excel-показатели не заменяют исходный регламент.'}],truncated:false};
  const r=D().extract(d.pages,d.name,d.kind);
  return {rows:r.found,warnings:r.warnings.map(reason=>({reason})),truncated:false};
 }
 return d.tep||{rows:[],warnings:[]};
}
function currentCad(s){
 return [...new Set([s?.gip?.land?.cad,s?.planning?.site?.demo?'':s?.planning?.site?.cad,s?.decision35?.land?.main?.cad].flatMap(x=>D().cadastralList(x)))];
}
function compareCad(s,p,kind){
 const target=currentCad(s),source=[...new Set(p.rows.flatMap(r=>[...(r.key==='cad'?D().cadastralList(r.value):[]),...D().cadastralList(r.parcel)]))];
 if(target.length>1)return {block:true,message:'В текущем проекте несколько или конфликтующие КН. Уточните контур отдельно.'};
 if(landType(kind)&&target.length===1&&source.length&&(!source.includes(target[0])||source.length>1))return {block:true,message:'КН исходного документа '+source.join(', ')+' отличается от текущего '+target[0]+'. Передача заблокирована.'};
 if(landType(kind)&&source.length>1)return {block:true,message:'В исходном документе несколько КН. Сверьте объект отдельно.'};
 return {block:false,message:landType(kind)?source.length?'КН документа: '+source.join(', '):'КН из документа не выделен; штатная сверка не позволит принять привязанные значения без подтверждения.':'Объект / корпус и методику необходимо подтвердить вручную.'};
}
const sessions=new WeakMap();
const fingerprint=s=>JSON.stringify([s?.opt?.name,s?.opt?.region,s?.opt?.scope,currentCad(s),(s?.houses||[]).map(h=>[h.name,h.method])]);
function mount(host,{read,go,openTep}={}){
 if(!host||typeof read!=='function'||typeof go!=='function')return;
 if(host.dataset.intake781Mounted)return;
 host.dataset.intake781Mounted='1';
 let generation=0,owner=read(),pending=false,stamp=fingerprint(owner);
 let session=sessions.get(owner);if(!session||session.stamp!==stamp){session={stamp,docs:[]};sessions.set(owner,session)}let docs=session.docs;
 host.innerHTML='<section id="intake781" aria-labelledby="i781Title"><div class="i781head"><div><h2 id="i781Title">Загрузить исходные документы</h2><p>Файлы читаются здесь, без отправки наружу. До подтверждения проект не меняется.</p><p><b>Текущий проект:</b> '+H(owner?.opt?.name||'Без названия')+' · '+H(currentCad(owner).join(', ')||'КН не задан')+'</p></div><label class="i781choose">Выбрать файлы<input id="i781Files" type="file" accept=".pdf,.xlsx,.txt,.csv,.tsv" multiple></label></div><p class="i781hint">До 5 документов за раз, каждый до 20 МиБ. PDF — читаемый текст; сканы направляются в штатный OCR.</p><p id="i781Message" role="status" aria-live="polite"></p><div id="i781Docs"></div></section>';
 const $=s=>host.querySelector(s),say=x=>$('#i781Message').textContent=x;
 function draw(){
  $('#i781Docs').innerHTML=docs.map((d,i)=>{
   if(d.error)return '<article class="i781doc"><b>'+H(d.name)+'</b><p role="alert">'+H(d.error)+'</p></article>';
   const p=preview(d),cad=compareCad(owner,p,d.kind),bad=conflicts(p.rows),rows=p.rows.filter(r=>bad.has(r.key)),rest=p.rows.filter(r=>!bad.has(r.key));
   const renderRows=rs=>'<ul class="i781list">'+rs.map(r=>'<li><b>'+H(r.label||(T().fields[r.key]||[])[0]||r.key)+'</b><strong>'+H(fmt(r.value))+' '+H(r.unit||'')+'</strong><small>'+H(r.where||('Стр. '+r.page))+(r.formula?' · кэш формулы, не пересчитан':'')+'</small><details><summary>Фрагмент</summary>'+H(r.raw||r.quote||'')+'</details></li>').join('')+'</ul>';
   const canLand=landType(d.kind)&&d.pages&&p.rows.length&&!cad.block;
   const canTep=!landType(d.kind)&&d.kind!=='other'&&p.rows.length&&typeof openTep==='function'&&!cad.block;
   return '<article class="i781doc" data-i781-doc="'+i+'"><div class="i781docTitle"><div><b>'+H(d.name)+'</b><small>'+H(d.suggestion)+'</small></div><label>Тип документа<select data-i781-kind="'+i+'">'+Object.entries(types).map(([v,l])=>'<option value="'+H(v)+'"'+(d.kind===v?' selected':'')+'>'+H(l)+'</option>').join('')+'</select></label></div>'+
    '<p>'+p.rows.length+' кандидатов · '+bad.size+' показателей с разными значениями'+(p.truncated?' · неполный результат':'')+'</p>'+
    '<p class="i781hint"'+(cad.block?' role="alert"':'')+'>'+H(cad.message)+'</p>'+
    (d.workbook?'<p class="i781hint">Листы: '+H(d.workbook.sheets.map(s=>s.name+(s.visibility!=='visible'?' (скрытый)':'')).join(', '))+'. Объединённые ячейки не заполняются предположениями.</p>':'')+
    (rows.length?'<details open><summary>Спорные значения · '+rows.length+'</summary>'+renderRows(rows)+'</details>':'')+
    (rest.length?'<details><summary>Остальные кандидаты · '+rest.length+'</summary>'+renderRows(rest)+'</details>':'')+
    (p.warnings.length?'<details><summary>Не извлечено / требуется уточнить · '+p.warnings.length+'</summary><ul>'+p.warnings.map(w=>'<li>'+H([w.where,w.reason,w.raw].filter(Boolean).join(' · '))+'</li>').join('')+'</ul></details>':'')+
    '<div class="i781actions">'+(d.sent?'<small>Передано в штатную сверку</small>':canLand?'<button type="button" class="primary" data-i781-review="'+i+'">Сверить и принять в паспорт участка →</button>':canTep?'<button type="button" class="primary" data-i781-review="'+i+'">Открыть сверку ТЭП →</button>':'<small>Выберите точный тип или добавьте данные вручную.</small>')+'<button type="button" data-i781-remove="'+i+'">Убрать</button></div></article>';
  }).join('');
 }
 host.addEventListener('change',async e=>{
  if(e.target.matches('[data-i781-kind]')){const d=docs[Number(e.target.dataset.i781Kind)];if(d&&Object.hasOwn(types,e.target.value)){d.kind=e.target.value;d.suggestion='Тип выбран пользователем';draw()}return}
  if(e.target.id!=='i781Files')return;
  const files=[...e.target.files].slice(0,5),id=++generation;owner=read();stamp=fingerprint(owner);docs=[];session={stamp,docs};sessions.set(owner,session);pending=true;e.target.disabled=true;draw();
  for(const file of files){say('Читаю '+file.name+'…');try{const d=await readFile(file);if(id!==generation||!host.isConnected||read()!==owner)return;docs.push(d)}catch(err){if(id!==generation||!host.isConnected||read()!==owner)return;docs.push({name:file.name,error:err.message||'Ошибка чтения'})}draw()}
  if(id===generation&&host.isConnected){pending=false;e.target.disabled=false;e.target.value='';say('Обработано документов: '+docs.length+'. Сверьте выбранный тип и найденные значения.');}
 });
 host.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.i781Remove!==undefined){docs.splice(+b.dataset.i781Remove,1);draw();return;}
  if(b.dataset.i781Review===undefined||pending)return;
  if(read()!==owner||fingerprint(read())!==stamp){sessions.delete(owner);docs=[];draw();say('Текущий проект изменился. Загрузите документы заново.');return}
  const d=docs[+b.dataset.i781Review];if(!d||d.error||d.sent)return;
  try{
   if(compareCad(owner,preview(d),d.kind).block)throw Error('Кадастровая привязка требует уточнения.');
   if(landType(d.kind)){
    const used=new Set(root.LandDocUI.rows().map(r=>r.source));let name=d.name,index=1;while(used.has(name))name=d.name+' · загрузка '+(++index);
    root.LandDocUI.readText(d.pages,name,d.kind);d.sent=true;go('gipland');
    const target=host.ownerDocument.getElementById('doc23Rows');for(let el=target;el;el=el.parentElement){if(el.tagName==='DETAILS')el.open=true}target?.scrollIntoView?.({block:'start'});host.ownerDocument.getElementById('doc23Choose')?.focus?.({preventScroll:true});
   }else{
    if(!T().stageDraft)throw Error('Модуль сверки недоступен.');
    const type={pzu:'ПЗУ',ar:'АР',tep:'Другое',pz:'Пояснительная записка'}[d.kind];if(!type)throw Error('Сначала выберите тип документа.');
    T().stageDraft(owner,{type,name:d.name,location:'Лист / страница / ячейка указаны в кандидатах'},d.tep);
    d.sent=true;openTep();
   }
  }catch(err){say(err.message||'Не удалось открыть сверку.')}
 });
 draw();
}
return Object.freeze({mount,suggestType,conflicts,workbookCandidates,preview,readFile,currentCad,compareCad});
});
