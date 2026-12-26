/* One local entry for initial documents. Candidate inspection only; no direct state writes. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Intake781=api})(globalThis,function(root){
'use strict';
const node=typeof module==='object';
const D=()=>node?require('./land-doc-engine'):root.LandDocs,T=()=>node?require('./tep761'):root.Tep761,X=()=>node?require('./intake781-xlsx'):root.Intake781Xlsx;
const H=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const types=Object.freeze({gpzu:'ГПЗУ',egrn:'ЕГРН',pzz:'ПЗЗ',norm:'РНГП / МНГП / СП',pzu:'ПЗУ',ar:'АР',tep:'Ведомость ТЭП',pz:'Пояснительная записка',other:'Уточнить тип'});
const landType=t=>['gpzu','egrn','pzz'].includes(t);
const numeric=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
const fmt=x=>typeof x==='number'&&Number.isFinite(x)?numeric.format(x):String(x??'—');
function suggestType(name,text=''){
 const val=String(name??'').toLowerCase().replace(/ё/g,'е');
 const content=String(text??'').slice(0,2000).toLowerCase().replace(/ё/g,'е');
 const rule=[['gpzu',/(?:^|[^а-яa-z])гпзу(?:$|[^а-яa-z])|градостроительный план земельного участка/i],['egrn',/(?:^|[^а-яa-z])егрн(?:$|[^а-яa-z])|выписка из единого государственного реестра недвижимости/i],['pzz',/(?:^|[^а-яa-z])пзз(?:$|[^а-яa-z])|правила землепользования и застройки/i],['norm',/(?:^|[^а-яa-z])(?:рнгп|мнгп)(?:$|[^а-яa-z])|(?:^|[^а-яa-z])сп\s+\d+[.\d]*|(?:региональные|местные) нормативы градостроительного проектирования/i],['pzu',/(?:^|[^а-яa-z])пзу(?:$|[^а-яa-z])|схема планировочной организации земельного участка/i],['ar',/(?:^|[^а-яa-z])ар(?:$|[^а-яa-z])|архитектурные решения/i],['tep',/(?:^|[^а-яa-z])тэп(?:$|[^а-яa-z])|технико[- ]экономические показатели/i],['pz',/пояснительная записка|(?:^|[^а-яa-z])пз(?:$|[^а-яa-z])/i]];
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
// Local optional pdfplumber evidence. Restrict schema, source metadata and
// sizes. This is an unsigned local extraction, NOT a signed copy of the PDF.
// It enters the same candidate-review workflow, never automatic confirmation.
function pdfEvidence(raw){
 const fail=()=>{throw Error('Повреждён локальный пакет pdfplumber или превышены допустимые размеры. Используйте исходный PDF.')};
 const obj=v=>v&&typeof v==='object'&&!Array.isArray(v),keys=(v,a)=>obj(v)&&Object.keys(v).every(k=>a.includes(k))&&a.every(k=>Object.hasOwn(v,k));
 const str=(v,n)=>typeof v==='string'&&v.length<=n&&!/[\x00]/.test(v),co=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=100000;
 const bbox=v=>Array.isArray(v)&&v.length===4&&v.every(co)&&v[0]<=v[2]&&v[1]<=v[3];
 if(!keys(raw,['schema','source','tool','pages'])||raw.schema!=='ng-pdfplumber-evidence/1'||!keys(raw.source,['name','sha256','bytes'])||!str(raw.source.name,180)||!raw.source.name||/[\\/]/.test(raw.source.name)||!/^.+\.pdf$/iu.test(raw.source.name)||typeof raw.source.sha256!=='string'||!/^[a-f0-9]{64}$/.test(raw.source.sha256)||!Number.isSafeInteger(raw.source.bytes)||raw.source.bytes<1||raw.source.bytes>20*1024*1024||!keys(raw.tool,['name','version'])||raw.tool.name!=='pdfplumber'||!str(raw.tool.version,80)||!raw.tool.version||!Array.isArray(raw.pages)||raw.pages.length<1||raw.pages.length>120)fail();
 let chars=0,cells=0,tableCount=0;const pages=[];
 for(const [i,p] of raw.pages.entries()){
  if(!keys(p,['page','width','height','text','layout','tableLayout','tables','suspect'])||p.page!==i+1||!co(p.width)||p.width<=0||!co(p.height)||p.height<=0||!str(p.text,1500000)||!str(p.layout,1500000)||typeof p.suspect!=='boolean'||!Array.isArray(p.tableLayout)||!Array.isArray(p.tables)||p.tables.length>80)fail();
  chars+=p.text.length+p.layout.length;if(chars>1500000)fail();
  for(const r of p.tableLayout){
   if(!keys(r,['y','cells'])||!co(r.y)||!Array.isArray(r.cells)||r.cells.length>500)fail();
   for(const c of r.cells){if(!keys(c,['x','w','text'])||!co(c.x)||!co(c.w)||c.w<0||!str(c.text,20000)||!c.text||++cells>120000)fail();}
  }
  if(p.layout!==p.tableLayout.map(r=>r.cells.map(c=>c.text).join(' ')).join('\n'))fail();
  for(const t of p.tables){
   if(!keys(t,['bbox','rows'])||!bbox(t.bbox)||!Array.isArray(t.rows))fail();
   for(const r of t.rows){if(!Array.isArray(r)||r.length>500)fail();for(const c of r){if(!keys(c,['bbox','text'])||c.bbox!==null&&!bbox(c.bbox)||!str(c.text,2000)||c.bbox===null&&c.text||++cells>220000)fail();}}
  }
  tableCount+=p.tables.length;
  pages.push({page:p.page,text:p.text,layout:p.layout,tableLayout:p.tableLayout.map(r=>({y:r.y,cells:r.cells.map(c=>({...c}))})),suspect:p.suspect,tableCount:p.tables.length});
 }
 return {pages,extraction:{...raw.source,tool:raw.tool.version,tableCount}};
}
async function sha86(bytes){
 try{return Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')}catch{return ''}
}
// Both independent extraction engines must produce the same parcel, municipality,
// page and exact candidate values. An unavailable check never becomes verified.
function compare86(local,independent,name,region){
 const normalize=pages=>{
  const rows=D().extract(pages,name,'gpzu').found
   .filter(r=>!r.ocr&&!r.fragment51)
   .map(r=>JSON.stringify([r.key,r.page,String(r.value).trim(),r.parcel||''])).sort();
  const cad=[...new Set(pages.flatMap(p=>findCads(p.text+' '+(p.layout||''))))].sort();
  const m=D().municipalityEvidence(pages,region);
  return {rows,cad,status:m.status,entries:m.entries.map(x=>JSON.stringify([x.page,x.value])).sort(),suspect:pages.filter(p=>p.suspect).map(p=>p.page),length:pages.length}
 };
 const a=normalize(local),b=normalize(independent);
 const ok=a.cad.length===1&&a.status==='match'&&a.rows.length>0&&JSON.stringify(a)===JSON.stringify(b);
 return {block:!ok,message:ok?'PDF.js и pdfplumber: кандидаты, КН, муниципалитет и страницы совпадают. Сверьте оригинал и заполните выбранные.':'PDF.js и pdfplumber расходятся либо отсутствует однозначный КН/муниципалитет. Перенос заблокирован, проверьте оригинал.'};
}
async function pdfServer86(bytes){
 if(root.location?.protocol!=='https:'&&root.location?.hostname!=='localhost'&&root.location?.hostname!=='127.0.0.1')throw Error('Закрытый сервер недоступен');
 if(!root.document?.querySelector('meta[name=ng-history-profile]'))throw Error('Не закрытая серверная версия');
 if(bytes.byteLength>20*1024*1024)throw Error('PDF более 20 МиБ');
 const opts={credentials:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(35000)};
 const response=await root.fetch('/api/session',opts);
 if(!response.ok)throw Error('Нет серверного сеанса');
 const session=await response.json();
 if(session.intake86Pdf!==true||typeof session.session!=='string')throw Error('pdfplumber недоступен');
 const out=await root.fetch('/api/intake86/pdf',{...opts,method:'POST',headers:{'Content-Type':'application/pdf','X-TEP-Session':session.session},body:bytes});
 if(!out.ok)throw Error('Сервер отклонил PDF');
 const raw=await out.json(),parsed=pdfEvidence(raw),sha=await sha86(bytes);
 if(!sha||parsed.extraction.sha256!==sha||parsed.extraction.bytes!==bytes.byteLength)throw Error('SHA256 не совпадает');
 return parsed;
}
async function readFile(file,project=null,opts={}){
 if(!file||!file.name)throw Error('Выберите исходный файл.');
 const ext=file.name.split('.').at(-1).toLowerCase();let name=file.name.slice(0,180);const maxMiB=ext==='pdf'?64:20;
 if(file.size>maxMiB*1024*1024)throw Error('Файл превышает '+maxMiB+' МиБ. Разделите документ.');
 let pages=null,workbook=null,tep=null,first='',verification86=null;
 if(ext==='json'){
  if(file.size>12*1024*1024)throw Error('Пакет pdfplumber превышает 12 МиБ. Разделите исходный PDF.');
  let raw;try{raw=JSON.parse(await file.text())}catch{throw Error('Нужен JSON-пакет локального pdfplumber, не резерв проекта.')}
  const parsed=pdfEvidence(raw),src=parsed.extraction.name.slice(0,100)+' · PDF SHA256 '+parsed.extraction.sha256;
  const suggestion=suggestType(parsed.extraction.name,parsed.pages[0]?.layout||parsed.pages[0]?.text||''),rows=[];
  for(const p of parsed.pages.filter(p=>!p.suspect))p.layout.split(/\r?\n/).forEach((text,i)=>rows.push({text,where:'Стр. '+p.page+', строка '+(i+1)}));
  return {name:src,ext,pages:parsed.pages,extraction:parsed.extraction,tep:T().parseRows(rows),kind:suggestion.kind,suggestion:'Локальный pdfplumber · '+suggestion.basis+' · только после сверки с оригиналом'};
 }
 if(ext==='xml'){if(!project||!root.Egrn47)throw Error('Для XML ЕГРН нужен выбранный проект и штатный XML-модуль.');const ids=currentCad(project);if(ids.length>1)throw Error('В проекте конфликтующие КН.');const bytes=await file.arrayBuffer(),sha=await sha86(bytes);if(!sha)throw Error('SHA256 XML недоступен; импорт не выполняется.');name=name.slice(0,100)+' · XML SHA256 '+sha;const d=root.Egrn47.parse(root.Egrn47.decode(bytes),name,project.opt.region,ids[0]||'',false);if(!d.supported||!d.card)throw Error('Выписка не соответствует текущему региону.');return {name,ext,card:d.card,verification86:root.Egrn47.intakeReview(d.card,project.opt.region),kind:'egrn',suggestion:'Структурированная выписка ЕГРН · только сведения, контур не применяется'};}
 if(ext==='xlsx'){workbook=await X().inspect(file);tep=workbookCandidates(workbook);}
 else if(ext==='pdf'){
  if(!root.LandDocUI?.pdfLib)throw Error('PDF.js недоступен.');
  const bytes=await file.arrayBuffer(),sha=await sha86(bytes);
  pages=await D().pdfPages(bytes.slice(0),await root.LandDocUI.pdfLib(),null,false);
  if(suggestType(name,pages[0]?.text||'').kind==='gpzu'&&opts.doublePdf){
   try{const independent=await pdfServer86(bytes);verification86=compare86(pages,independent.pages,name,project?.opt?.region);}
   catch{verification86={block:false,message:'Независимая сверка не выполнена. Доступны только ручные предложения PDF.js; автоматическое принятие отключено.'}}
  }
  if(sha)name=name.slice(0,100)+' · PDF SHA256 '+sha;
  const a=[],warnings=[];for(const p of pages){
   if(p.suspect||!p.text){warnings.push({where:'Стр. '+p.page,raw:'',reason:'Нет пригодного текстового слоя. OCR не выполнялся.'});continue;}
   (p.layout||p.text).split(/\r?\n/).forEach((text,i)=>a.push({text,where:'Стр. '+p.page+', строка '+(i+1)}));
  }
  tep=T().parseRows(a);tep.warnings.unshift(...warnings);first=pages[0]?.text||'';
 }else if(['txt','csv','tsv'].includes(ext)){
  const bytes=await file.arrayBuffer();let value=new TextDecoder().decode(bytes);if(value.includes('\ufffd'))value=new TextDecoder('windows-1251').decode(bytes);
  if(value.length>1500000)throw Error('Текст превышает 1,5 млн символов. Разделите документ.');
  first=value;pages=value.split('\f').map((text,i)=>({page:i+1,text}));tep=T().parse(value,'Строка файла');
 }else throw Error('Поддерживаются читаемые PDF, локальный JSON pdfplumber, XML ЕГРН, XLSX, TXT, CSV, TSV. Скан — в штатном OCR; DOCX пока не подключён.');
 const suggestion=suggestType(file.name,first);
 return {name,ext,pages,workbook,tep,verification86,kind:suggestion.kind,suggestion:suggestion.basis};
}
const gpzuLocal87=new Set(['zone','regStatus','floorTable','maxKz','maxKpd','maxHeight','maxFloors','minArea','maxArea']);
const units87={land:'м²',minArea:'м²',maxArea:'м²',maxKz:'%',maxKpd:'коэффициент (безразмерный)',maxHeight:'м',maxFloors:'эт.',floorTable:'этажность / Кз, % / КПЗ'};
function gpzuEvidence87(d,region,asOf){
 const p=preview(d),mun=D().municipalityEvidence(d.pages,region),refs=p.rows.filter(r=>r.key==='gpzu'&&!r.ocr&&/(?:^|; )Дата выдачи \d{4}-\d{2}-\d{2}/u.test(r.value));
 const age=D().gpzuAge(refs.length===1?refs[0].value:'',asOf);
 return {mun,age,limitsBlocked:mun.status!=='match'||age.status!=='within'};
}
function xmlRows87(s,d){
 try{return dep('parcel46','Parcel46').candidates(s,d.card).map(r=>({...r,unit:units87[r.key]||'',quote:r.quote+' · XML: '+({cad:'land_record/object/common_data/cad_number',land:'land_record/params/area/value (м² профиля)',address:'land_record/address_location/address',vriText:'land_record/params/permitted_use'}[r.key]||'land_record')+' · электронная подпись не проверена; формирование '+(d.card.when||'неизвестно')}));}catch{return []}
}
function preview(d,s=null){
 if(d.card){return {rows:s?xmlRows87(s,d):[],warnings:(d.card.errors||[]).map(reason=>({reason}))};}
 if(d.kind==='norm')return {rows:[],warnings:[{reason:'Нормативный документ сохранён только в текущем комплекте для сверки. Нормы и применимость не определяются из названия файла.'}]};
 if(landType(d.kind)){
  if(!d.pages)return {rows:[],warnings:[{reason:'Для ГПЗУ/ЕГРН/ПЗЗ нужен читаемый PDF/TXT. Excel-показатели не заменяют исходный регламент.'}],truncated:false};
  const r=D().extract(d.pages,d.name,d.kind);
  return {rows:r.found,warnings:[...(d.extraction?[{reason:'Локальный пакет pdfplumber не является исходным PDF; SHA256 заявлен экстрактором и не сверялся браузером. Сверьте таблицу, координаты и номер страницы с оригиналом.'}]:[]),...r.warnings.map(reason=>({reason}))],truncated:false};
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
// Unified batch review. The engines remain the only calculation authorities.
const dep=(file,global)=>node?require('./'+file):root[global],copy=x=>JSON.parse(JSON.stringify(x));
const present=v=>v!==null&&v!==undefined&&String(v).trim()!=='';
const same=(a,b)=>typeof a==='number'||typeof b==='number'?present(a)&&present(b)&&Number.isFinite(Number(a))&&Number(a)===Number(b):String(a).trim()===String(b).trim();
const landTargets={land:'land',cad:'cad',address:'address',zone:'zone',vriText:'vri',maxKz:'kz',maxKpd:'kpd',maxHeight:'height',maxFloors:'floors',regStatus:'regStatus',floorTable:'floorTable'};
const tepTargets={apartment:'area',dwellings:'apartments',density:'gfa',footprint:'footprint',sales:'sales',aboveFloors:'floors',green:'green'};
function evidenceKey(r){
 let file=String(r?.file??r?.source??'');
 if(r?.kind==='egrn'&&r.page==='XML')file=file.replace(/ · \d{4}-\d{2}-\d{2}T[0-9:.]+Z$/u,'');
 return JSON.stringify([r.kind,file,r.page,r.quote||'']);
}
function freshRecord(x,docs){return !x.compareOnly&&(Number.isInteger(x.doc)&&landType(docs[x.doc]?.kind)||x.card&&docs.some(d=>d.card===x.card));}
const statusNames={unknown:'Неизвестно',candidate:'Предлагается (сверить)',confirmed:'Подтверждён ввод',estimate:'Оценка / не сверено',conflict:'Противоречие',manual:'Уточнить вручную'};
const findCads=x=>String(x??'').match(/(?:^|(?<!\d))\d{1,2}:\d{1,2}:\d{1,7}:\d{1,20}(?!\d)/g)||[];
const sourceCads=d=>d.kind==='gpzu'&&Array.isArray(d.pages)&&d.pages.some(p=>p?.ocr)?D().subjectIds(d.pages):[...new Set([...(d.pages||[]).flatMap(p=>[...findCads(p.text),...findCads(p.layout)]),...(d.workbook?.sheets||[]).flatMap(sh=>sh.visibility==='visible'?sh.rows.flatMap(r=>r.cells.flatMap(c=>findCads(c.value))):[]),...(d.card?[d.card.cad]:[])])];
function strictCad(s,ids){const target=currentCad(s);return s.opt?.scope!=='shared'||target.length>1||ids.length>1||ids.length===1&&(target.length===1&&target[0]!==ids[0]||D().contextError(s,ids[0]));}
function journalValidate(j){return dep('snapshot','NGSnapshot').validateIntake(j)}
function journalFor(s,field,idx){const h=s.houses?.[idx],cad=currentCad(s);return (s.intake792?.records||[]).filter(r=>r.field===field&&r.house===idx&&r.houseName===h?.name&&r.cad===cad[0]&&cad.length===1&&r.region===s.opt?.region&&r.scope===s.opt?.scope&&same(r.value,h?.[field]));}
// The parser deliberately flags floor tables for review in the old workflow.
 // A complete, exact, non-OCR extraction can be proposed as one grouped field.
function reliableGpzuRow(r){return !r.blockedReason&&r.kind==='gpzu'&&!r.ocr&&!r.fragment51&&!r.lookalike51&&(
 r.key==='floorTable'&&Array.isArray(r.tableRows)&&r.tableRows.length>0&&D().floorLimits(r.value).length>0||
 r.key==='zone'&&/\([А-ЯЁ]{1,4}[-.]?\d{1,2}\)/u.test(String(r.value))||
 r.key==='regStatus'&&r.value===D().NOT_SET||
 r.key==='gpzu'&&/Дата выдачи \d{4}-\d{2}-\d{2}/u.test(String(r.value))
 );}
// Resolve only an actually selected concept scenario, or a common exact
// floor count for all factual buildings. Never apply the first house's
// floor-specific registry values to a mixed-height site.
function exactFloor(s,d){
 const v=d?.concept?d.selected?.fl:null;
 if(Number.isSafeInteger(v)&&v>0&&!d?.contextError&&!d?.areaError)return v;
 if(!d?.hasTEP||d?.concept||d?.contextError||d?.areaError)return null;
 const n=(s.houses||[]).map(h=>present(h.floors)?Number(h.floors):null);
 const a=n[0];return n.length&&Number.isSafeInteger(a)&&a>0&&n.every(x=>x===a)&&(!present(s.audit?.floors)||Number(s.audit.floors)===a)?a:null;
}
function intakeStatus(s,options={}){
 const D0=D(),P=dep('planning-engine','PlanningEngine'),reg=dep('regional','Regional').profiles[s.opt?.region];
 const ids=currentCad(s),cad=ids.length===1&&!D0.contextError(s,ids[0])?ids[0]:null,g=s.gip?.land||{},site=s.planning?.site?.demo?{}:s.planning?.site||{};
 const raw=[g.land,site.land,s.shared?.land].filter(present).map(Number),area=raw.length&&raw.every(x=>Number.isFinite(x)&&x>0&&Math.abs(x-raw[0])<=.01)?raw[0]:null;
 const mismatch=ids.length>1||ids.length===1&&!cad||raw.length&&area===null;
 let study=null;try{study=P.study(s)}catch{}
 const floors=exactFloor(s,study),zone=study?.site?.zone||g.zone||site.zone||null;
 const validLimits=!!reg&&!mismatch&&!study?.contextError&&!study?.areaError&&study&&Number.isFinite(study.limits?.kz)&&Number.isFinite(study.limits?.kpd);
 const limitText=validLimits?'Кз '+fmt(study.limits.kz)+' % · КПЗ '+fmt(study.limits.kpd):'Кз / КПЗ не определены';
 const refs=[...new Set([study?.sources?.kz,study?.sources?.kpd].filter(Boolean))];
 const profileNote=reg?reg.city+' · '+reg.doc+' · редакции и местную зону сверить на дату оценки.':'Муниципалитет не выбран.';
 let map=null,geo=null;try{
  if(cad&&area!==null&&!study?.contextError&&!study?.areaError){
   const G=dep('map-engine','Map30');const records=G.checkDB(s.maps30||[]);
   const matches=records.filter(p=>p.cad===cad&&p.region===s.opt?.region);if(matches.length===1){const p=matches[0];G.valid(p);
    if(p.gpzu797){dep('gpzuGeo797','GpzuGeo797').inspectMap(p);map=p;}else map=p;
    geo=dep('review34-engine','Review34').geometry(s,area);
   }
  }
 }catch{map=null;geo=null}
 const historical=!!map?.gpzu797,verified=!!(map&&!historical&&geo?.applied&&geo?.p?.cad===cad);
 const coverage=map&&(map.coverageIncomplete===true||(!geo?.applied)||historical);
 const steps=[
  {id:'identity',status:mismatch?'conflict':cad&&area!==null?'estimate':'unknown',label:'1. Участок',value:(cad||'КН не задан')+' · '+(area===null?'площадь не подтверждена':fmt(area)+' м²'),detail:mismatch?'КН или площади в источниках расходятся. Перенос заблокирован.':cad&&area!==null?'Исходный контур: один КН и согласованная площадь. Сверьте выбранный муниципалитет по документу.':'Загрузите ГПЗУ/ЕГРН или укажите площадь вручную.'},
  {id:'limits',status:mismatch||study?.contextError||study?.areaError?'conflict':validLimits?'estimate':'unknown',label:'2. Регламент',value:limitText+(floors?' · '+floors+' эт.':'')+(zone?' · '+zone:''),detail:refs.join('; ')||'Нет точного источника ограничений для данных участка / этажности.',profile:profileNote},
  {id:'geometry',status:verified?'confirmed':map?'estimate':'unknown',label:'3. Контур и ограничения',value:verified?'Контур отмечен специалистом':historical?'Исторический контур ГПЗУ':map?'Контур сохранён, требуется сверка':'Контур не определён',detail:map?((map.source||'')+(coverage?' · Комплектность ЗОУИТ и границ не подтверждена.':'')):'Загрузите координаты ГПЗУ или проверьте границы и ограничения на карте участка.',action:'map30'}
 ];
 return {cad,area,zone,floors,limits:validLimits?{kz:study.limits.kz,kpd:study.limits.kpd,refs}:null,steps};
}
function stageMarkup(s){
 const t=intakeStatus(s);
 return '<ol class="i83steps" aria-label="Три шага проверки исходных сведений">'+t.steps.map(r=>'<li data-status="'+H(r.status)+'"><b>'+H(r.label)+'</b><strong>'+H(r.value)+'</strong><small>'+H(r.detail)+'</small>'+(r.profile?'<small>'+H(r.profile)+'</small>':'')+(r.action?'<button type="button" data-i792-go="'+H(r.action)+'">Карта →</button>':'')+'</li>').join('')+'</ol>';
}

// A read-only audit of a mixed set. Validation is separate from application:
// legal limits, declared land area and actual project measurements are not
// interchangeable. No uploaded normative file is a source of approval.
const isPzu89=d=>['pzu','pz'].includes(d?.kind);
const isNorm89=d=>['pzz','norm'].includes(d?.kind);
// Evidence only: compare nothing until the cited rule and applicability are confirmed.
// This never derives a rate from nearby unrelated numbers or table position.
function normCandidates89(d){
 const out=[];
 for(const p of d.pages||[]){
  if(p.ocr||p.suspect)continue;
  for(const [i,raw] of String(p.layout||p.text||'').split(/\r?\n/).entries()){
   const quote=raw.trim();if(quote.length>400)continue;
   const m=/^(?:норматив\s+)?(места\s+(?:постоянного|длительного|гостевого|временного) хранения|места в (?:школах|дошкольных образовательных организациях)|площадь озеленения)\s*[:=—–-]\s*(\d+(?:[,.]\d+)?)\s*(м\/м|машино-мест(?:а)?|мест(?:а)?|м[²2])\s*(?:на|\/)\s*(1000|1)\s*(?:жител(?:я|ей)|чел\.?)\s*\.?$/iu.exec(quote);
   if(!m)continue;
   const value=Number(m[2].replace(',','.')),base=+m[4];if(!(value>=0)||value>1e6)continue;
   const text=m[1].toLowerCase(),unit=m[3].toLowerCase();if(text.includes('озеленения')?!/^м[²2]$/.test(unit):/^м[²2]$/.test(unit)||text.includes('хранения')&&!/^(?:м\/м|машино-мест)/.test(unit))continue;
   out.push({file:d.name,page:p.page,line:i+1,raw:quote,value,base,unit,label:m[1]});
   if(out.length>=100)return out;
  }
 }
 return out;
}
function pzuSubjectHints89(d){
 const hints=[];
 if(!isPzu89(d))return hints;
 const patterns=[
  /^\s*(?:\d+[.)]?\s*)?Площадь\s+(?:земельного\s+)?участка\s+(?:с\s+)?(?:кадастр(?:овый|\.)?\s*(?:номер|№)|КН|К№)\s*[:№]?\s*(\d{2}:\d{2}:\d{1,12}:\d{1,12})(?!\d)/iu,
  /^\s*Проектируемый\s+объект\s+располагается\s+на\s+участке\s+с\s+(?:кадастровым\s+номером|КН|К№)\s*[:№]?\s*(\d{2}:\d{2}:\d{1,12}:\d{1,12})(?!\d)/iu,
  /^\s*Граница\s+участка\s+проектирования\s+с\s+(?:КН|кадастровым\s+номером)\s*[:№]?\s*(\d{2}:\d{2}:\d{1,12}:\d{1,12})(?!\d)/iu
 ];
 for(const pg of d.pages||[]){
  if(pg.ocr||pg.suspect)continue;
  for(const [i,l] of String(pg.layout||pg.text||'').split(/\r?\n/).entries()){
   const m=patterns.map(r=>r.exec(l)).find(Boolean);if(!m)continue;
   if(/смежн|соседн|внешн|вне границ|за пределами/iu.test(l.slice(0,m[0].length)))continue;
   hints.push({cad:m[1],page:pg.page,line:i+1,raw:l.trim().slice(0,200)});
   if(hints.length>=20)return hints;
  }
 }
 return hints;
}
function kit89(s,docs=[],options={}){
 const result={active:docs.some(isNorm89)||docs.some(isPzu89)&&docs.length>1,documents:[],checks:[],holds:[]};
 if(!result.active)return result;
 const asOf=options.asOf||new Date().toISOString().slice(0,10),target=currentCad(s),Z=dep('pzu89','Pzu89');
 const add=(status,label,detail,sources=[],hold=false)=>{
  result.checks.push({status,label,detail,sources});
  if(hold)result.holds.push(detail);
 };
 const validDate=v=>{const m=/^(\d{2})\.(\d{2})\.(\d{4})$/.exec(v)||/^(\d{4})-(\d{2})-(\d{2})$/.exec(v);if(!m)return null;const iso=m[1].length===4?m[1]+'-'+m[2]+'-'+m[3]:m[3]+'-'+m[2]+'-'+m[1];return Number.isFinite(Date.parse(iso))&&new Date(iso).toISOString().slice(0,10)===iso?iso:null};
 const dated=(d,rx)=>d.pages?.flatMap(p=>p.suspect||p.ocr?[]:String(p.layout||p.text||'').split(/\r?\n/).flatMap(line=>{const m=rx.exec(line.trim());return m?[{page:p.page,raw:line.trim().slice(0,250),date:validDate(m[1])}]:[]}))||[];
 const dateMeta=d=>{
  const rows=dated(d,d.kind==='gpzu'?/^Дата выдачи(?:\s+ГПЗУ)?\s*[:=—–-]?\s*(\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})\s*$/iu:isNorm89(d)?/^(?:Дата редакции|Редакция от|Действует с|Вступает в силу с|Дата вступления в силу)\s*[:=—–-]?\s*(\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})\s*$/iu:/^(?:Дата выпуска|Дата редакции|Дата утверждения|Дата составления|Дата документа)\s*[:=—–-]?\s*(\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})\s*$/iu);
  // A normative edition date is not its effective date.
  const effective=isNorm89(d)?rows.filter(x=>/^(?:Действует с|Вступает в силу с|Дата вступления в силу)/iu.test(x.raw)):rows;
  const uniq=[...new Set(effective.map(x=>x.date))];let date=uniq.length===1&&uniq[0]?uniq[0]:null;
  if(d.kind==='gpzu'&&!uniq.length){const refs=preview(d).rows.filter(r=>r.key==='gpzu'&&!r.ocr&&/(?:^|; )Дата выдачи \d{4}-\d{2}-\d{2}/u.test(r.value));if(refs.length===1){const age=D().gpzuAge(refs[0].value,asOf);if(age.issued){date=age.issued;rows.push({page:refs[0].page,raw:refs[0].quote,date});}}}
  return {date,rows,status:uniq.length>1||effective.some(x=>!x.date)?'conflict':date&&date>asOf?'future':date?'known':'unknown'};
 };
 const exact=(r,key)=>{const a=r.filter(x=>x.key===key&&!x.ocr&&!x.ambiguousColumn&&!x.formula&&Number.isFinite(x.value));const v=[...new Set(a.map(x=>x.value))];return v.length===1?{value:v[0],items:a}:null};
 const safeLimit=(rows,key)=>exact(rows.filter(r=>!r.reviewOnly&&/^(?:предельн[а-яё]*|максимальн[а-яё]*)\s+/iu.test(r.quote||'')&&!/исключени[а-яё]*|при условии|допускается|доминант|для [а-яё]/iu.test(r.quote||'')),key);
 const source=(d,r)=>({file:d.name,page:r.page??r.where??'—',raw:r.raw||r.quote||'',value:r.value,line:r.line});
 const support=(d,x)=>x?.items?.map(r=>source(d,r))||[];
 const meta=docs.map(d=>{
  if(d.error)return {d,ids:[],municipality:{status:'unknown',entries:[]},date:{status:'unknown',rows:[]},rows:[],pzu:[],zone:null};
  const ids=sourceCads(d),municipality=D().municipalityEvidence(d.pages||[],s.opt?.region),date=dateMeta(d),rows=landType(d.kind)?preview(d,s).rows:[],pzu=isPzu89(d)&&d.pages?Z.parse(d.pages).candidates:[],zones=[...new Set(rows.filter(r=>r.key==='zone'&&!r.ocr).map(r=>String(r.value).replace(/^.*\(([А-ЯЁ-]+\d+)\).*$/u,'$1').trim().toUpperCase()))];
  return {d,ids,municipality,date,rows,pzu,zone:zones.length===1?zones[0]:null};
 });
 const gps=meta.filter(m=>m.d.kind==='gpzu'),landIds=[...new Set(meta.filter(m=>['gpzu','egrn'].includes(m.d.kind)).flatMap(m=>m.ids))],all=[...new Set([...target,...landIds])],cad=all.length===1?all[0]:null,gp=gps.length===1?gps[0]:null;
 for(const x of meta){
  const {d,ids,municipality,date,zone}=x,globalNorm=isNorm89(d);
  result.documents.push({name:d.name,type:types[d.kind]||d.kind,ids,subjectHints:pzuSubjectHints89(d),municipality,date,zone,readable:!d.error&&!d.pages?.some(p=>p.ocr||p.suspect),norm:globalNorm});
  if(d.error){add('manual','Чтение документа',d.name+': '+d.error,[],true);continue;}
  if(!globalNorm&&(ids.length>1||cad&&ids.length===1&&ids[0]!==cad)){add('conflict','Кадастровая привязка',d.name+': обнаружены другие или несколько упомянутых КН; основная и смежные границы не отождествлены. Сверьте титул, контур проектирования и принадлежность источника. OCR доступен для чтения.',[],true);}
  else if(isPzu89(d)&&!ids.length)add('manual','Кадастровая привязка',d.name+': КН отсутствует. Принадлежность следует проверить; междокументные вычисления не выполняются.');
  if(municipality.status==='mismatch')add('conflict','Муниципалитет',d.name+': '+municipality.message,municipality.entries.map(e=>({file:d.name,page:e.page,raw:e.value})),!globalNorm);
  if(date.status==='future'||date.status==='conflict')add('conflict','Дата источника',d.name+': '+(date.status==='future'?'указана дата позже даты оценки.':'даты противоречивы или некорректны.'),date.rows.map(e=>({file:d.name,page:e.page,raw:e.raw})),!globalNorm);
  if(globalNorm){const rates=normCandidates89(d);if(rates.length)add('manual','Явные строки норматива',d.name+': '+rates.length+' строк с единицей и базой. Категорию, область действия и применимость проверить по оригиналу; в расчёт не передаются.',rates);}
  if(globalNorm)add('manual','Нормативный источник',d.name+': '+(date.date?'дата начала действия указана; ':'дата начала действия не определена; ')+(zone?'зона '+zone+'; ':'зона не определена; ')+'применимость, редакция, условия и официальный источник проверяются вручную. Поля проекта не изменяются.',date.rows.map(e=>({file:d.name,page:e.page,raw:e.raw})));
 }
 if(!cad&&target.length+landIds.length)add('conflict','Кадастровая привязка комплекта','В комплекте нет единого КН. Передача заблокирована.',[],true);
 if(gps.length>1)add('conflict','Редакции ГПЗУ','Несколько ГПЗУ: выберите относящийся к объекту и дату редакции.',[],true);
 if(!gp||!cad)return result;
 const proof=gpzuEvidence87(gp.d,s.opt?.region,asOf),gpLand=exact(gp.rows,'land'),validGp=gp.ids.length===1&&gp.ids[0]===cad&&proof.mun.status==='match'&&proof.age.status==='within'&&!gp.d.pages?.some(p=>p.ocr||p.suspect);
 for(const x of meta.filter(x=>isPzu89(x.d))){
  const sameParcel=x.ids.length===1&&x.ids[0]===cad&&gp.ids.length===1&&gp.ids[0]===cad;
  const ctx=sameParcel&&x.municipality.status!=='mismatch'&&x.date.status!=='future'&&x.date.status!=='conflict'&&!x.d.pages?.some(p=>p.ocr||p.suspect);
  if(!ctx){add('manual','ГПЗУ ↔ ПЗУ',x.d.name+': проверка единого участка и текстового слоя не пройдена.');continue;}
  const a=exact(x.pzu,'land'),fp=exact(x.pzu,'footprint'),density=exact(x.pzu,'density'),kz=exact(x.pzu,'kz'),kpd=exact(x.pzu,'kpd');
  if(a&&gpLand&&a.value>0&&gpLand.value>0){const difference=Math.abs(a.value-gpLand.value)>1e-8;add(difference?'conflict':'estimate','Площадь ЗУ · ГПЗУ ↔ ПЗУ',fmt(gpLand.value)+' / '+fmt(a.value)+' м². '+(difference?'Расхождение; проверить одинаковый контур, округление и методику.':'Числа совпадают; границы и методика не подтверждены.'),[...support(gp.d,gpLand),...support(x.d,a)],difference);}
  else add('manual','Площадь ЗУ · ГПЗУ ↔ ПЗУ','Нет одной однозначной площади в каждом документе.');
  const projectFloors=exact((x.d.tep?.rows||[]).map(r=>({...r,key:r.key==='aboveFloors'?'floors':r.key})),'floors');
  // A floor-specific table cannot be applied using a different scenario's floors.
  let limits={kz:safeLimit(gp.rows,'maxKz'),kpd:safeLimit(gp.rows,'maxKpd')};
  const ft=gp.rows.filter(r=>r.key==='floorTable'&&!r.ocr),values=[...new Set(ft.map(r=>r.value))];
  if(ft.length){limits={kz:null,kpd:null};if(values.length===1&&projectFloors&&Number.isSafeInteger(projectFloors.value)){const q=D().floorLimits(values[0]).find(r=>r.floor===projectFloors.value);if(q)limits={kz:{value:q.kz,items:ft},kpd:{value:q.kpd,items:ft}};}}
  for(const [key,pr,denom,ratio] of [['kz',kz,fp,100],['kpd',kpd,density,1]]){
   const label=(key==='kz'?'Кз':'КПЗ')+' проекта ↔ предел ГПЗУ',lim=limits[key];
   if(!validGp||!lim||!a||!gpLand||a.value!==gpLand.value||!denom||!(a.value>0)||key==='kz'&&denom.value>a.value){add('manual',label,'Нет одного действующего сопоставимого предела / совпадающей площади / точного числителя или этажности.');continue;}
   const value=denom.value/a.value*ratio,above=value>lim.value+1e-8;add(above?'conflict':'estimate',label,fmt(value)+' / '+fmt(lim.value)+(key==='kz'?' %':'')+'. '+(above?'Превышение по данным комплекта, нужна проверка.':'Не превышает указанный предел; нормативная допустимость не подтверждена.')+(pr?' Печатное значение ПЗУ '+fmt(pr.value)+'.':'')+' Сверить, что числитель относится всему этому участку, а не отдельному дому.',[...support(x.d,a),...support(x.d,denom),...support(x.d,pr),...support(gp.d,lim),...support(x.d,projectFloors)]);
  }
 }
 for(const x of meta.filter(x=>isNorm89(x.d))){
  if(x.d.kind!=='pzz'||!validGp||!gp.zone||x.zone!==gp.zone||x.municipality.status!=='match'||x.date.status!=='known'||x.d.pages?.some(p=>p.ocr||p.suspect)){add('manual','ГПЗУ ↔ '+(types[x.d.kind]||'норматив'),'Нет полного совпадения муниципалитета, зоны, даты действия и текстового слоя. Нормативы не сопоставляются автоматически.');continue;}
  for(const key of ['maxKz','maxKpd','maxHeight','maxFloors']){
   const zonePages=new Set(x.rows.filter(r=>r.key==='zone'&&!r.ocr&&/^Территориальная зона\s*[:=—–-]/iu.test(r.quote||'')).map(r=>r.page));
   const a=safeLimit(gp.rows,key),b=safeLimit(x.rows.filter(r=>zonePages.has(r.page)),key);
   if(a&&b)add(a.value===b.value?'estimate':'conflict',D().fields[key]+' · ГПЗУ ↔ ПЗЗ',fmt(a.value)+' / '+fmt(b.value)+'. '+(a.value===b.value?'Числа совпадают.':'Разные значения; проверить область действия, редакции и условия.')+' Автоматической замены нет.',[...support(gp.d,a),...support(x.d,b)]);
  }
 }
 return result;
}
function kitMarkup89(kit){
 if(!kit?.active)return '';
 const cnt=kit.checks.filter(r=>r.status==='conflict').length;
 return '<details '+(cnt?'open':'')+' data-kit89><summary>Сверка комплекта · '+kit.documents.length+' документов · '+cnt+' расхождений</summary><p>Источники и предварительное сопоставление; не подтверждение норм. При блокирующем расхождении комплект не применяется. Исправьте состав или выберите верную редакцию.</p><ul class="i781list">'+kit.documents.map(x=>'<li><b>'+H(x.name)+'</b><small>'+H(x.type+' · КН, упоминания (не подтверждение объекта): '+(x.ids.join(', ')||'не указан')+' · муниципалитет: '+(x.municipality.entries.map(e=>e.value+' (стр. '+e.page+')').join(', ')||'не определён')+' · '+(x.norm?'дата начала действия: ':'дата документа: ')+(x.date.date||'не определена')+' · зона: '+(x.zone||'не выделена')+(x.readable?'':' · неполное чтение'))+'</small>'+(x.subjectHints?.length?'<details><summary>Явные строки контура/площади · сверить принадлежность</summary>'+x.subjectHints.map(e=>'<p>'+H('Стр. '+e.page+', строка '+e.line+' · '+e.raw)+'</p>').join('')+'</details>':'')+(x.date.rows.length?'<details><summary>Даты в источнике</summary>'+x.date.rows.map(e=>'<p>'+H('Стр. '+e.page+' · '+e.raw)+'</p>').join('')+'</details>':'')+'</li>').join('')+'</ul><ul class="i781list">'+kit.checks.map(r=>'<li><b>'+H(r.label)+'</b> · '+H(statusNames[r.status]||r.status)+'<small>'+H(r.detail)+'</small>'+(r.sources.length?'<details><summary>Источники · '+r.sources.length+'</summary>'+r.sources.map(z=>'<p>'+H(z.file+' · стр. '+z.page+(z.line?', строка '+z.line:'')+' · '+z.raw)+'</p>').join('')+'</details>':'')+'</li>').join('')+'</ul></details>';
}

function plan(s,docs=[],options={}){
 const D0=D(), S=dep('sources75','Sources75'), P=dep('parcel46','Parcel46'), reads=[],issues=[],cads=currentCad(s),idx=Number.isSafeInteger(options.house)?options.house:0,h=s.houses?.[idx],land=s.gip?.land||{},site=s.planning?.site?.demo?{}:s.planning?.site||{},groups=new Map(),add=(id,obj)=>{const a=groups.get(id)||[];a.push(obj);groups.set(id,a)};
 if(cads.length!==1)issues.push({label:'Кадастровый номер',status:cads.length>1?'conflict':'unknown',reason:cads.length>1?'В разделах проекта разные КН.':'Укажите КН или загрузите документ с однозначным номером.'});
 const stagedCards=docs.filter(x=>x.card&&!x.error&&!x.verification86?.block).map(x=>x.card);
 const cards=[...S.cards(s),...stagedCards].filter(c=>cads.length?c.cad===cads[0]:stagedCards.includes(c));
 for(const c of cards){try{if(strictCad(s,[c.cad]))throw Error('Не совпадает контур');for(const r of (stagedCards.includes(c)&&c.channel==='egrn'?xmlRows87(s,{card:c}):P.candidates(s,c)))add('land:'+r.key,{r,review:true,card:c,compareOnly:c.channel==='egrn'&&!stagedCards.includes(c)});if(c.errors?.length)for(const e of c.errors)issues.push({label:S.label(c),status:'manual',reason:e})}catch(e){issues.push({label:S.label(c),status:'conflict',reason:e.message})}}
 // Independent archived records remain evidence. A contradictory old document cannot disappear on repeat import.
 if(cads.length===1){for(const x of S.compare(s,cads[0],s.opt.region)){if(x.status.includes('Расхождение'))issues.push({label:x.label,status:'conflict',reason:'Сохранённые независимые источники расходятся: '+x.values.filter(v=>v.bound&&present(v.value)).map(v=>v.source+' '+v.value).join(' / '),key:'land:'+x.key});}}
 docs.forEach((d,i)=>{if(d.error){issues.push({label:d.name,status:'manual',reason:d.error});return}if(d.verification86?.block){issues.push({label:d.name,status:'conflict',reason:d.verification86.message});return}if(d.card)return;if(isNorm89(d)){issues.push({label:d.name,status:'manual',reason:'Нормативный источник только для сверки; применимость, редакция и официальный документ требуют подтверждения.'});return}const p=preview(d),ids=sourceCads(d),landRows=landType(d.kind)?p.rows:[];
 // A land document may contain auxiliary adjoining parcels. In the batch, do not infer which is the subject.
 const proof87=d.kind==='gpzu'?gpzuEvidence87(d,s.opt?.region,options.asOf):null,municipality=proof87?.mun;
 if(proof87?.age.status==='future'){issues.push({label:d.name,status:'conflict',reason:proof87.age.message});return}
 if(municipality?.status==='mismatch'){issues.push({label:d.name,status:'conflict',reason:municipality.message});return}
 const actualIds=landType(d.kind)?[...new Set([...ids,...landRows.flatMap(r=>r.parcel?[r.parcel]:r.key==='cad'?D0.cadastralList(r.value):[])])]:ids;
 if(strictCad(s,actualIds)||landType(d.kind)&&actualIds.length!==1){issues.push({label:d.name,status:'conflict',reason:'КН источника отсутствует, неоднозначен либо не совпадает с проектом. Пакетный перенос заблокирован.'});return}
 for(const w of p.warnings||[])issues.push({label:d.name,status:'manual',reason:[w.where,w.reason].filter(Boolean).join(' · ')});
 if(landType(d.kind)){for(const r of landRows){if(proof87&&!options.autoDocument&&proof87.limitsBlocked&&gpzuLocal87.has(r.key)){issues.push({label:r.label,status:'manual',reason:'Местный регламент не переносится: '+(municipality.status==='unknown'?'муниципалитет не определён. ': '')+proof87.age.message});continue}if(r.blockedReason||r.ocr||r.reviewOnly&&!reliableGpzuRow(r)||r.fragment51){issues.push({label:r.label,status:'manual',reason:d.name+' · '+(r.reviewReason||r.blockedReason||'значение требует отдельной сверки оригинала.')});continue}add('land:'+r.key,{r:{...r,source:d.name,...(r.key==='zone'&&dep('planning-engine','PlanningEngine').isZh5(r.value)?{value:'Ж5'}:{})},doc:i,review:false});}return}
 if(d.kind==='other')return;
 if(!h||h.method==='mix'){issues.push({label:d.name,status:'manual',reason:'Выберите дом с прямым вводом ТЭП; квартирография не заменяется.'});return}
 if(actualIds.length===0&&!options.boundDocs?.includes(i)){issues.push({label:d.name,status:'manual',reason:'КН в ведомости не найден. Явно подтвердите её принадлежность выбранному дому.'});return}
 // Even a matching parcel doesn't identify a specific house. Require a deliberate mapping and methodology for each TEP document.
 if(!options.boundDocs?.includes(i)){issues.push({label:d.name,status:'manual',reason:'Подтвердите, что ТЭП относятся именно к выбранному дому, а не всему ЖК.'});return}
 for(const r of p.rows){if(r.key==='site'){add('land:land',{r:{key:'land',label:'Площадь ЗУ',value:r.value,source:d.name,page:r.where,quote:r.raw,kind:'other',parcel:cads[0],bound:true},doc:i,review:true,compareOnly:true});continue}const field=tepTargets[r.key];if(!field)continue;if(['area','apartments','gfa','footprint','floors'].includes(field)&&!(r.value>0)||['apartments','floors'].includes(field)&&!Number.isSafeInteger(r.value)){issues.push({label:T().fields[r.key][0],status:'conflict',reason:d.name+' · недопустимое нулевое или дробное исходное значение.'});continue}if(r.formula){issues.push({label:T().fields[r.key][0],status:'manual',reason:d.name+' · кэш формулы Excel, оригинал требуется сверить отдельно.'});continue}add('tep:'+field,{r:{...r,label:T().fields[r.key][0],source:d.name,kind:d.kind,page:r.where,quote:r.raw,parcel:actualIds[0]||cads[0]},doc:i,review:true});}
 });
 const candidateCads=[...new Set([...cads,...(groups.get('land:cad')||[]).map(x=>x.r.value)])];const idConflict=candidateCads.length!==1||strictCad(s,candidateCads);
 const rows=[];for(const [id,list] of groups){const [kind,key]=id.split(':'),values=list.map(x=>x.r.value),value=values[0],target=landTargets[key],old=kind==='land'?land[key]:h?.[key],related=kind==='land'?[...(target?[site[target]]:[]),...(key==='land'?[s.shared?.land,s.decision35?.land?.main?.area]:[]),...(key==='cad'?cads:[])]:[],different=[old,...related].filter(present).some(v=>!same(v,value)),archives=issues.some(x=>x.key===id),within=values.some(v=>!same(value,v)),conflict=idConflict||within||different||archives;let status='candidate',reason='Пустое поле, можно заполнить после сверки источника.';
 if(conflict){status='conflict';reason=idConflict?'Нет единой привязки КН.':archives?'Есть расхождение в архиве источников.':different?'Отличается от уже введённого значения.': 'В загруженных источниках разные значения.';}
 else if(present(old)){const prov=kind==='land'?land.provenance?.[key]:null,accepted=kind==='land'?prov&&same(prov.value,old)&&!D0.stale(land,prov):journalFor(s,key,idx).length;const seenEvidence=new Set((prov?.sources||[]).map(evidenceKey));
 const bindEqual=kind==='land'&&(!prov||accepted&&prov.autoRead)&&['cad','land','zone','gpzu','floorTable','regStatus','address','vriText','maxKz','maxKpd','maxHeight','maxFloors'].includes(key)&&same(old,value)&&list.some(x=>freshRecord(x,docs)&&(options.autoDocument||options.autoGpzu||x.card&&docs.some(d=>d.card===x.card&&d.verification86)||docs[x.doc]?.ext==='pdf')&&['gpzu','egrn'].includes(x.r.kind)&&!x.r.ocr&&!x.r.fragment51&&!x.r.lookalike51&&(!seenEvidence.has(evidenceKey(x.r))||accepted&&prov?.autoRead&&!options.autoDocument&&!options.autoGpzu));
 status=bindEqual?'candidate':accepted&&!prov?.autoRead?'confirmed':'estimate';reason=bindEqual?(accepted&&prov?.autoRead&&!options.autoDocument&&!options.autoGpzu?'Проверить предварительно считанное значение; подтвердить источник без повторного ввода.':'Введённое значение совпадает с новым независимым источником; привязать без замены.'):accepted?prov?.autoRead?'Считано автоматически из исходного документа; применено предварительно, сверить источник.':'Сохранённое значение и источник совпадают.':'Уже введено вручную; не заменяется.';}
 else if(list.every(x=>x.compareOnly)){status='manual';reason='Площадь из ТЭП не заменяет площадь по документам участка.';}
 else if(kind==='tep'&&key==='green'&&present(s.shared?.green)){status='manual';reason='Есть отдельный общий показатель озеленения ЗУ; не дублировать по дому без сверки.';}
 else if(kind==='tep'&&(!h||h.method==='mix'||!cads.length)){status='manual';reason='До переноса ТЭП сначала сохраните КН участка и выберите одного дома.';}
 rows.push({id,kind,key,label:list[0].r.label||key,value,old:present(old)?old:null,status,reason,list});
 }
 // Keep saved values and missing fields in view after reload or after clearing the upload queue.
 const trackedLand=['cad','land','address','zone','vriText','gpzu','maxKz','maxKpd','maxHeight','maxFloors','floorTable','regStatus'];
 for(const key of trackedLand){if(rows.some(r=>r.id==='land:'+key))continue;const p=land.provenance?.[key],value=present(land[key])?land[key]:null,changed=!!p&&(!same(p.value,value)||D0.stale(land,p)),contextConflict=issues.some(x=>x.key==='land:'+key);rows.push({id:'land:'+key,kind:'land',key,label:D0.fields[key],value,old:value,status:contextConflict||changed?'conflict':value===null?'unknown':p&&!p.autoRead?'confirmed':'estimate',reason:contextConflict?'Независимые источники расходятся.':changed?'Прежний источник относится к иному значению или КН.':p?p.autoRead?'Считано автоматически; применено предварительно, сверить актуальность.':'Принято при сверке источника.':value===null?'Нет однозначного значения из документов участка.':'Введено вручную; источник не подтверждён.',list:(p?.sources||[]).map(x=>({r:{source:x.file,page:x.page,value:p.value}}))});}
 for(const [docKey,key] of Object.entries(tepTargets)){if(rows.some(r=>r.id==='tep:'+key))continue;const value=present(h?.[key])?h[key]:null,proof=journalFor(s,key,idx);rows.push({id:'tep:'+key,kind:'tep',key,label:T().fields[docKey][0],value,old:value,status:value===null?'unknown':proof.length?'confirmed':'estimate',reason:proof.length?'Сохранённое значение исходной ведомости и контур совпадают.':value===null?'Нет исходного значения по выбранному дому.':'Ручной ввод либо прежняя привязка изменена; не заменяется.',list:proof.map(x=>({r:{source:x.source,page:x.where,value:x.value}}))});}
 // Contradictory status/limits must never silently become accepted.
 const notSet=rows.find(x=>x.key==='regStatus'&&x.value===D0.NOT_SET);if(notSet||land.regStatus===D0.NOT_SET||site.regStatus===D0.NOT_SET)for(const r of rows.filter(x=>['maxKz','maxKpd','maxHeight','maxFloors','floorTable'].includes(x.key))){r.status='conflict';r.reason='Регламент не установлен; не переносить предельные значения.'}
 const n72=dep('norm72','Norm72').status(s);for(const r of ['long','short','doo','school']){const p=n72.profile,raw=p?.rates?.[r];rows.push({id:'norm:'+r,kind:'norm',key:r,label:dep('norm72','Norm72').labels[r],value:raw??null,old:null,status:n72.error?'conflict':raw==null?'unknown':'confirmed',reason:n72.error|| (raw==null?'Нет применимого утверждённого профиля этого участка.':'Действующий профиль участка '+p.source.doc+' · '+p.source.page+'; единица на 1000 жителей.'),list:[]});}
 if(options.registry){try{const E=dep('norm80-engine','Norm80Engine'),reg=dep('regional','Regional').profiles[s.opt.region],d=dep('planning-engine','PlanningEngine').study(s),floors=exactFloor(s,d),zone=land.zone||site.zone||null,values=E.active(options.registry,{region:s.opt.region,city:reg?.city||null,zone:zone||null,floors,asOf:options.asOf||new Date().toISOString().slice(0,10)}).values;for(const r of values){
 const label={kz_percent:'Реестр · Кз, %',kpd_ratio:'Реестр · КПЗ',floors_max:'Реестр · предельная этажность',max_height_m:'Реестр · предельная высота, м'}[r.key]||('Реестр · '+r.key);
 const k={kz_percent:'kz',kpd_ratio:'kpd'}[r.key],calc=k?d.limits?.[k]:null,contradicts=Number.isFinite(calc)&&(r.status==='regulation_not_set'||r.status==='value'&&Math.abs(calc-r.value)>1e-8);
 rows.push({id:'registry:'+r.key,kind:'norm',key:r.key,label,value:r.value,old:Number.isFinite(calc)?calc:null,status:contradicts||r.status==='conflict'?'conflict':r.status==='unknown'?'unknown':r.status==='regulation_not_set'?'manual':'estimate',reason:'Реестр утверждённых свидетельств (не назначение расчётного коэффициента; дата '+(options.asOf||new Date().toISOString().slice(0,10))+'): '+r.sources.map(z=>z.document.title+' · '+z.document.id+' · '+z.document.revision+' · действует с '+z.document.effectiveFrom+' · '+z.evidence).join('; ')+(r.status==='regulation_not_set'?' · Регламент не установлен':'')+(contradicts?' · Расхождение с предварительным пределом расчёта '+fmt(calc)+'. Требуется сверка, автоматической замены нет.':''),list:[]});
 }}catch(e){issues.push({label:'Нормативный реестр',status:'manual',reason:e.message});}}
 // Reuse completeness and requirements engines; conditions differ for a concept and confirmed load.
 try{const a=dep('work79-engine','Work79Engine').assess(s,{mode:'engineer',intent:'confirmed'});for(const r of a.allIssues)issues.push({label:r.label,status:r.status==='red'?(r.value==null?'unknown':'conflict'):'estimate',reason:r.detail,action:r.action});}catch(e){issues.push({label:'Список исходных сведений',status:'manual',reason:e.message})}
 try{const a=dep('input60','Input60').assess(s);for(const x of a.tasks)issues.push({label:x.title,status:'unknown',reason:x.reason,action:'go-'+x.jump});}catch{}
 try{const a=dep('schema60','Schema60').inspect(s);for(const x of a.items)issues.push({label:x.label,status:x.code==='missing'?'unknown':'conflict',reason:x.message});}catch{}
 for(const r of rows.filter(x=>x.status!=='confirmed'&&x.status!=='candidate'))issues.push({label:r.label,status:r.status,reason:r.reason});
 const kit=kit89(s,docs,options);if(kit.holds.length){for(const r of rows.filter(x=>x.status==='candidate')){r.status='conflict';r.reason='Комплект противоречив: '+kit.holds[0];}issues.push(...kit.checks.filter(x=>x.status==='conflict').map(x=>({label:x.label,status:x.status,reason:x.detail})));}
 const dedup=[...new Map(issues.map(x=>[[x.label,x.status,x.reason].join('|'),x])).values()];return {rows,issues:dedup,kit,house:idx,cad:candidateCads.length===1?candidateCads[0]:null,stamp:JSON.stringify([s,options.house,options.boundDocs||[],docs.map(x=>[x.kind,x.name,sourceCads(x),x.card||null,x.verification86||null,preview(x).rows])])};
}
// Geometry extraction is an optional additional source, not a normative confirmation.
// A document must already be bound to the exact parcel by accepted GPZU metadata.
function attachGpzuGeometry(s,docs=[]){
 const d=docs.filter(x=>x.kind==='gpzu'&&!x.extraction&&!x.error&&!x.verification86?.block&&x.pages?.length);
 if(d.length!==1)return {state:s,added:false,reason:''};
 const municipality=D().municipalityEvidence(d[0].pages,s.opt?.region);if(municipality.status==='mismatch')return {state:s,added:false,reason:municipality.message};
 const g=s.gip?.land||{},p=g.provenance?.gpzu;
 if(!p||!p.parcel||p.value!==g.gpzu||D().stale(g,p)||D().contextError(s,p.parcel)||!p.sources?.some(x=>x.kind==='gpzu'&&!x.ocr&&x.file===d[0].name))return {state:s,added:false,reason:''};
 let G;try{G=dep('gpzuGeo797','GpzuGeo797')}catch{return {state:s,added:false,reason:''}};
 if(typeof G?.attach!=='function')return {state:s,added:false,reason:''};
 try{return G.attach(s,d[0]);}catch(e){return {state:s,added:false,reason:'Границы из ГПЗУ не перенесены: '+e.message};}
}
function applyPlan(s,docs,options,selected,stamp){
 const a=plan(s,docs,options);if(stamp!==a.stamp)throw Error('Исходные данные или контур изменились. Обновите предложения.');if(!a.cad||strictCad(s,[a.cad]))throw Error('Единый КН не подтверждён.');
 const wanted=new Set(selected);if(!s.gip?.land?.cad&&[...wanted].some(x=>x.startsWith('land:'))&&a.rows.some(r=>r.id==='land:cad'&&r.status==='candidate'))wanted.add('land:cad');const rs=a.rows.filter(r=>wanted.has(r.id));if(rs.length!==wanted.size||rs.some(x=>x.status!=='candidate'))throw Error('Выберите только непротиворечивые пустые поля.');
 let next=copy(s);const sources=dep('sources75','Sources75'),D0=D(),affected=[];
 const landRows=rs.filter(r=>r.kind==='land').flatMap(x=>x.list.filter(z=>!z.compareOnly).map(z=>z.r));
 if(landRows.length){const prior=next.gip?.land||{},r=D0.apply(prior,landRows,landRows.map((_,i)=>i),false);if(r.skipped.length)throw Error(r.skipped.join('; '));next.gip??={};next.gip.land=r.land;for(const k of r.applied){
 const saved=r.land.provenance[k],old=prior.provenance?.[k];if(options.autoGpzu||options.autoDocument)saved.autoRead=true;
 if(options.partialReadNotice&&saved.sources.some(x=>x.kind==='gpzu'))saved.readNotice=options.partialReadNotice;
 else if(old?.readNotice&&same(old.value,saved.value))saved.readNotice=old.readNotice;
 if(old&&same(old.value,saved.value)&&old.parcel===saved.parcel&&!D0.stale(prior,old)){
  // New independent same-value evidence extends, but does not replace, old
  // automatic provenance. The archive keeps the previous snapshot as well.
  const uniq=new Map([...saved.sources,...old.sources].map(z=>[evidenceKey(z),z]));saved.sources=[...uniq.values()].slice(0,20);
 }
 }next.sources75=sources.capture(next,prior,r.land);const acceptedCards=[...new Set(rs.filter(z=>z.kind==='land').flatMap(z=>z.list.filter(v=>v.card&&docs.some(d=>d.card===v.card)).map(v=>v.card)))];for(const c of acceptedCards){const merged=sources.merge(next,{card:c,sample:false,map:null},false);Object.assign(next,merged)}affected.push(...r.applied.map(k=>'land:'+k));
 // Only the newly accepted sources may flow into the preliminary calculation.
 const reduced={...r.land,provenance:Object.fromEntries(r.applied.map(k=>[k,r.land.provenance[k]]))},tr=D0.transfer({...next,gip:{...next.gip,land:reduced}});next.planning??={};next.planning.site=tr.site;if(tr.sharedLand!==null)next.shared.land=tr.sharedLand;
 }
 const h=next.houses[a.house],j=copy(next.intake792||{records:[]});for(const r of rs.filter(x=>x.kind==='tep')){if(!h||h.method==='mix'||present(h[r.key])||currentCad(next).length!==1||currentCad(next)[0]!==a.cad)throw Error('ТЭП: контур или дом изменился.');h[r.key]=r.value;for(const x of r.list){j.records.push({cad:a.cad,region:next.opt.region,scope:next.opt.scope,field:r.key,house:a.house,houseName:h.name,source:String(x.r.source).slice(0,500),where:String(x.r.page||'').slice(0,500),raw:String(x.r.quote||'').slice(0,12000),value:r.value,kind:String(x.r.kind),at:new Date().toISOString()})}affected.push(r.id)}
 if(j.records.length)next.intake792=journalValidate(j);const safeGeoDocs=options.autoDocument?docs:docs.filter(d=>d.kind!=='gpzu'||!gpzuEvidence87(d,next.opt?.region,options.asOf).limitsBlocked);const geo=attachGpzuGeometry(next,safeGeoDocs);next=geo.state;if(geo.added)affected.push('map:gpzuGeometry');dep('snapshot','NGSnapshot').validate(next);return {state:next,affected,geometryReason:geo.reason||''};
}

// Only fresh uploaded documents can be authority for unattended preliminary fill;
// archived provider cards and PZZ files are compared but never auto-adopted.
function autoSubject(s,d,asOf){
 
 if(!d||d.error)return {ok:false,reason:'Документ не прочитан.'};
 if(d.verification86)return {ok:false,reason:d.verification86.message};
 if(d.extraction)return {ok:false,reason:'Локальная выгрузка pdfplumber: сверить с исходным PDF, автоматическое принятие отключено.'};
 if(d.card){
  const c=d.card;
  if(d.kind!=='egrn'||d.ext!=='xml'||c.channel!=='egrn'||!c.region||c.region!==s.opt?.region||!c.file||!c.when||c.when>asOf||!/^\d{4}-\d{2}-\d{2}$/.test(c.when)||!Number.isFinite(Date.parse(c.when))||new Date(c.when).toISOString().slice(0,10)!==c.when||strictCad(s,[c.cad]))return {ok:false,reason:'Нужны однозначная выписка XML, дата и совпадающий КН выбранного региона.'};
  try{dep('parcel46','Parcel46').validate([c]);return {ok:true,cad:c.cad,kind:'egrn',card:c};}catch(e){return {ok:false,reason:e.message};}
 }
 const first=d.pages?.[0],txt=String(first?.layout||first?.text||''),unreadable=(d.pages||[]).filter(p=>p.suspect||!String(p.text||p.layout||'').trim()).map(p=>p.page);
 // A GPZU may contain a drawing-only sheet. Do not lose a readable title and
 // independent matching regional limits solely because the drawing has no
 // text. Never accept OCR/illegible title or an incomplete EGRN unattended.
 if(!first||d.pages.some(p=>p.ocr)||unreadable.length&&(d.kind!=='gpzu'||unreadable.some(p=>!Number.isInteger(p)||p<=2)))return {ok:false,reason:'OCR или нечитаемый титул / выписка. Нужна ручная сверка оригинала.'};
 const title=d.kind==='gpzu'?/^\s*Градостроительный план земельного участка/im.test(txt):d.kind==='egrn'?/^\s*Выписка\s+из\s+(?:Единого\s+государственного\s+реестра\s+недвижимости|ЕГРН)(?:\s|$)/im.test(txt):false;
 if(!title)return {ok:false,reason:'Титул ГПЗУ или выписки ЕГРН не распознан однозначно.'};
 const municipality=d.kind==='gpzu'?D().municipalityEvidence(d.pages,s.opt?.region):null;
 if(municipality?.status==='mismatch')return {ok:false,reason:municipality.message};
 const p=preview(d),ids=sourceCads(d),subjects=p.rows.filter(r=>r.key==='cad'&&!r.ocr&&Number(r.page)<=2);
 if(ids.length!==1||subjects.length<1||subjects.some(r=>r.parcel!==ids[0])||strictCad(s,ids))return {ok:false,reason:'Нужны однозначный КН титула и выбранный регион; автоперенос заблокирован.'};
 return {ok:true,cad:ids[0],kind:d.kind,p,unreadable};
}
function autoIntake(s,docs=[],options={}){
 const fail=reason=>({state:s,affected:[],reason,requiresHistoricalConfirm:false});
 if(s.opt?.scope!=='shared'||s.opt?.contour!=='lot'||s.decision35?.land?.mode==='project'&&(s.decision35.land.parts||[]).length)return fail('Автоперенос только для одного ЗУ. Для квартала, составной территории и нескольких ЗУ нужна отдельная сверка.');
 if(docs.some(d=>d.error))return fail('Не удалось прочитать один из документов. Проверьте комплект перед автоматическим переносом.');
 const kit=kit89(s,docs,options);if(kit.holds.length)return fail('Комплект противоречив: '+kit.holds[0]);
 if(docs.some(isNorm89))return fail('В комплекте нормативный источник. Сначала сверить редакцию, область действия и данные вручную.');
 const landDocs=docs.filter(x=>landType(x.kind));
 if(!landDocs.length)return fail('Загрузите читаемый ГПЗУ или выписку ЕГРН для предварительного заполнения участка.');
 // One GPZU + one independent EGRN is allowed. Additional documents remain
 // review-only until the user resolves the duplicates or selects the right edition.
 if(landDocs.some(d=>d.kind==='pzz')||landDocs.filter(d=>d.kind==='gpzu').length>1||landDocs.filter(d=>d.kind==='egrn').length>1)return fail('Несколько редакций документа или файл ПЗЗ: сначала выберите относящиеся к участку источники в ручной сверке.');
 const asOf=options.asOf||new Date().toISOString().slice(0,10),subjects=landDocs.map(d=>autoSubject(s,d,asOf));
 if(subjects.some(x=>!x.ok))return fail(subjects.find(x=>!x.ok).reason);
 const ids=[...new Set(subjects.map(x=>x.cad))];if(ids.length!==1||strictCad(s,ids))return fail('КН ГПЗУ и ЕГРН различаются или не совпадают с проектом. Никаких значений не перенесено.');
 const gpzu=landDocs.find(d=>d.kind==='gpzu'),gpzuPreview=gpzu?preview(gpzu):null,missingPages=subjects.find(x=>x.kind==='gpzu')?.unreadable||[],partial=missingPages.length>0;
 if(gpzuPreview?.warnings.some(w=>/Дата выдачи ГПЗУ противоречива|Реквизиты неоднозначны/iu.test(w.reason||w)))return fail('Реквизиты или дата выдачи ГПЗУ противоречат друг другу. Требуется сверка оригинала.');
 const explicitRefs=gpzuPreview?.rows.filter(r=>r.key==='gpzu'&&!r.ocr&&/(?:^|; )Дата выдачи \d{4}-\d{2}-\d{2}/u.test(r.value))||[];
 const age=gpzu?D().gpzuAge(explicitRefs.length===1?explicitRefs[0].value:'',asOf):null;
 if(age?.status==='future')return fail(age.message);
 const municipalityUnknown=!!gpzu&&D().municipalityEvidence(gpzu.pages,s.opt?.region).status==='unknown';
 const opts={...options,autoGpzu:!!gpzu,autoDocument:true,partialReadNotice:(partial?'ГПЗУ: страницы без пригодного текста — '+missingPages.join(', ')+'. Сверить оригинал, контур и ограничения; данные предварительные. ':'')+(municipalityUnknown?'Муниципалитет в титуле не определён; местный регламент не принят, требуется сверка.':'')},a=plan(s,docs,opts),P=dep('planning-engine','PlanningEngine');
 const identityKeys=['cad','land','zone','gpzu','regStatus','floorTable','address','vriText','maxKz','maxKpd','maxHeight','maxFloors'];
 if(a.rows.some(r=>r.kind==='land'&&identityKeys.includes(r.key)&&r.status==='conflict'&&r.value!=null))return fail('Исходные данные ГПЗУ, ЕГРН, проекта или сохранённых источников расходятся. Автоматического переноса нет.');
 const newAuthority=x=>!x.compareOnly&&((Number.isInteger(x.doc)&&landDocs.includes(docs[x.doc]))||(x.card&&landDocs.some(d=>d.card===x.card)));
 const clean=x=>['gpzu','egrn'].includes(x.r.kind)&&!x.r.ocr&&!x.r.fragment51&&!x.r.lookalike51;
 const rows=a.rows.filter(r=>r.kind==='land'&&r.status==='candidate'&&identityKeys.includes(r.key)&&r.list.some(x=>newAuthority(x)&&clean(x))&&r.list.every(x=>!x.r.ocr&&!x.r.fragment51&&!x.r.lookalike51));
 const zone=gpzu&&preview(gpzu).rows.find(r=>r.key==='zone')?.value||s.gip?.land?.zone||s.planning?.site?.zone;
 const tverMatch=age&&s.opt?.region==='tver'&&P.isZh5(zone);
 const historicalMismatch=age&&(partial||age.status!=='within')&&tverMatch&&rows.some(r=>r.key==='floorTable'&&JSON.stringify(D().floorLimits(r.value))!==JSON.stringify(D().floorLimits(P.tverZh5Table)));
 if(historicalMismatch)return fail('Историческая таблица ГПЗУ отличается от загруженной редакции ПЗЗ Твери. Сверьте обе редакции; автоматического переноса нет.');
 const chosen=rows.filter(r=>{
  if(Array.isArray(options.allowedLandKeys89)&&!options.allowedLandKeys89.includes(r.key))return false;
  if(municipalityUnknown&&['zone','regStatus','floorTable','maxKz','maxKpd','maxHeight','maxFloors'].includes(r.key))return false;
  if(!['cad','land','address','vriText'].includes(r.key)&&!r.list.some(x=>newAuthority(x)&&x.r.kind==='gpzu'))return false;
  if(r.key==='floorTable')return !!age&&(!partial&&age.status==='within'||tverMatch&&JSON.stringify(D().floorLimits(r.value))===JSON.stringify(D().floorLimits(P.tverZh5Table)));
  if(partial&&r.key==='regStatus')return false;
  // Scalar regulatory limits cannot be sourced from EGRN, undated/historic
  // GPZU or tables containing exceptions. The strict parser proposes those
  // exceptions for review separately rather than pretending they are general.
  if(['maxKz','maxKpd','maxHeight','maxFloors'].includes(r.key))return !partial&&!!age&&age.status==='within'&&!rows.some(q=>q.key==='floorTable')&&r.list.filter(x=>!x.compareOnly).every(x=>x.r.kind==='gpzu'&&!x.r.reviewOnly&&/^(?:предельн[а-яё]*|максимальн[а-яё]*)\s+/iu.test(x.r.quote||'')&&!/исключени[а-яё]*|при условии|допускается|доминант|для [а-яё]/iu.test(x.r.quote||''));
  return true;
 });
 const heldNotes=[...new Set(landDocs.flatMap(d=>preview(d).rows.filter(r=>r.blockedReason).map(r=>r.label+': '+r.blockedReason)))];
 const note=(age?age.message:'Электронная подпись и актуальность сведений ЕГРН не проверены; контур из ЕГРН не применён автоматически.')+(partial?' Не читается текст на страницах '+missingPages.join(', ')+'. Сверьте оригинал и ограничения: перенос только предварительных читаемых полей; общие пределы из неполного документа не приняты. Точная таблица переносится только при независимом совпадении с ПЗЗ.':'')+(municipalityUnknown?' Муниципалитет в титуле не определён; перенесены только исходные сведения и реквизиты, местный регламент и таблица не приняты. Сверьте местный профиль по оригиналу.':'')+(heldNotes.length?' Не перенесено (требуется сверка): '+heldNotes.join(' | '):'');
 if(!chosen.length){const geo=gpzu?attachGpzuGeometry(s,[gpzu]):{added:false,reason:''};if(geo.added){dep('snapshot','NGSnapshot').validate(geo.state);return {state:geo.state,affected:['map:gpzuGeometry'],reason:geo.reason||'Контур из ранее принятого ГПЗУ добавлен предварительно.',requiresHistoricalConfirm:municipalityUnknown||partial||!!age&&age.status!=='within',historicalMessage:note}}return fail('Нет новых однозначных полей для автоматического переноса. '+(geo.reason||''));}
 try{
  const applied=applyPlan(s,docs,opts,chosen.map(r=>r.id),a.stamp);
  return {...applied,requiresHistoricalConfirm:municipalityUnknown||partial||!!age&&age.status!=='within',historicalMessage:note,reason:'Считано из '+(gpzu?(landDocs.length===2?'согласующихся ГПЗУ и ЕГРН':'ГПЗУ'):'ЕГРН')+' автоматически; предварительно. '+note+' '+(applied.geometryReason||'')};
 }catch(e){return fail(e.message);}
}

// Mixed GPZU + PZZ: PZZ is corroboration, never an independent authority
// to set a parcel's regulatory limits. Keep the legacy all-norm gate in
// autoIntake, use this path only when the user has supplied one explicit pair.
// If sources disagree, no partial apply. For omitted comparable limits, only
// eligible parcel facts / limits corroborated by the supplied PZZ can move.
function autoMixed89(s,docs=[],options={}){
 const reject=reason=>({state:s,affected:[],reason,requiresHistoricalConfirm:false});
 if(!docs.some(d=>d.kind==='pzz'))return autoIntake(s,docs,options);
 const gp=docs.filter(d=>d.kind==='gpzu'),pz=docs.filter(d=>d.kind==='pzz'),eg=docs.filter(d=>d.kind==='egrn');
 if(gp.length!==1||pz.length!==1||eg.length>1||gp.length+pz.length+eg.length!==docs.length)return reject('Для автозаполнения из комплекта ГПЗУ + ПЗЗ нужны ровно по одному документу, необязательно одна выписка ЕГРН. Иные документы и редакции сверяются отдельно.');
 if(docs.some(d=>d.error||d.extraction||d.verification86?.block||d.pages?.some(p=>p.ocr||p.suspect)))return reject('Комплект ГПЗУ + ПЗЗ не прочитан полностью из оригиналов. Автоматический перенос отключён.');
 const kit=kit89(s,docs,options),g=kit.documents[docs.indexOf(gp[0])],p=kit.documents[docs.indexOf(pz[0])];
 if(kit.holds.length||kit.checks.some(c=>c.status==='conflict'))return reject('Комплект ГПЗУ + ПЗЗ содержит противоречие. Сверьте источники; ничего не перенесено.');
 const asOf=options.asOf||new Date().toISOString().slice(0,10),age=gpzuEvidence87(gp[0],s.opt?.region,asOf).age;
 if(age.status!=='within'||g.municipality.status!=='match'||p.municipality.status!=='match'||!g.zone||g.zone!==p.zone||g.date.status!=='known'||p.date.status!=='known'||p.date.date>g.date.date)
  return reject('Не подтверждены единые муниципалитет, зона и применимость представленной редакции ПЗЗ на дату ГПЗУ. Сверьте комплект вручную.');
 if(pz[0].pages.some(z=>/(?:^|[^а-яё])(?:утратил[а-яё]*\s+силу|не\s+действует|аннулирован[а-яё]*|отмен[а-яё]*)(?=$|[^а-яё])/iu.test(z.text||z.layout||'')))return reject('В ПЗЗ упомянута отмена или утрата силы. Применимость редакции требует ручной сверки.');
 // A parsed first zone is not a proof of a single-zone extract. Inspect
 // both raw and layout representations (including uncaptured headings).
 // Deliberately decline snippets mentioning any other code-shaped token,
 // rather than associate equal numbers from a neighbouring zone.
 const normZone=v=>String(v||'').replace(/[\s.\-–—]+/gu,'').toUpperCase();
 const pzzPhysical=pz[0].pages.flatMap(z=>[...new Set([z.text,z.layout].filter(x=>typeof x==='string'&&x.trim()))].map(raw=>({page:z.page,lines:raw.split(/\r?\n/u).map(x=>x.trim()).filter(Boolean)})));
 const expectedZone=normZone(p.zone),codeRx=/(?<![\p{L}\d])[А-ЯЁA-Z]{1,6}[ .\-–—]?\d{1,3}(?![\p{L}\d])/gu;
 // Standalone literal headings only: a general list or multi-zone page is
 // not a verified context for preliminary automation, even if values match.
 const literalZone=/^Территориальная зона\s*[:=—–-]\s*([А-ЯЁA-Z]{1,6}[ .\-–—]?\d{1,3})$/iu;
 const zoneMention=/(?:территориальн[а-яё]*\s+зон[а-яё]*|(?:^|[^а-яё])зон[а-яё]*\s*[:=—–-]\s*)/iu;
 if(p.ids.length&&(p.ids.length!==1||p.ids[0]!==g.ids[0]))return reject('В ПЗЗ найдены иные или несколько кадастровых номеров. Связь с участком не подтверждена.');
 let headingCount=0;
 for(const pg of pzzPhysical)for(const l of pg.lines){
  const literal=literalZone.exec(l);
  if(literal){if(normZone(literal[1])!==expectedZone)return reject('В ПЗЗ несколько территориальных зон. Требуется отдельный однозонный фрагмент.');headingCount++;continue;}
  const lowerHeading=/^([а-яёa-z]{1,6}[-.]?\d{1,3})(?=\s|[:=—–-]|$)/u.exec(l);
  if(zoneMention.test(l)||lowerHeading&&normZone(lowerHeading[1])!==expectedZone||Array.from(l.matchAll(codeRx),m=>normZone(m[0])).some(z=>z!==expectedZone))return reject('В ПЗЗ есть неоднозначное упоминание зоны или другого кода. Требуется отдельный однозонный фрагмент.');
 }
 if(!headingCount)return reject('Не найдено точное однозначное наименование территориальной зоны в ПЗЗ.');
 // Do not mistake edition/publication/signing date or any second unresolved
 // effective date for the explicitly declared start of validity.
 const effectMention=/(?:действует\s+с|начал[оа]\s+действия|вступа(?:ет|ют|ил[ао]?)\s+в\s+силу|вступлени[ея]\s+в\s+силу)/iu;
 const effectExact=/^(?:Действует с|Вступает в силу с|Дата вступления в силу)\s*[:=—–-]?\s*(\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})$/iu;
 let effectCount=0;
 for(const pg of pzzPhysical)for(const l of pg.lines){
  if(!effectMention.test(l))continue;
  const m=effectExact.exec(l);if(!m)return reject('ПЗЗ содержит неоднозначное указание начала действия. Требуется точная дата вступления в силу.');
  const raw=m[1],iso=raw.includes('.')?raw.split('.').reverse().join('-'):raw;
  if(iso!==p.date.date)return reject('ПЗЗ содержит разные даты начала действия. Требуется сверка.');
  effectCount++;
 }
 if(!effectCount)return reject('В ПЗЗ нет явной даты начала действия. Дата подписания/публикации её не заменяет.');
 const gr=preview(gp[0]).rows,pr=preview(pz[0]).rows;
 const oneZonePages=new Set(pr.filter(r=>r.key==='zone'&&!r.ocr&&/^Территориальная зона\s*[:=—–-]/iu.test(r.quote||'')&&String(r.value).trim().toUpperCase()===p.zone).map(r=>r.page));
 const inZoneAfterHeading=r=>pzzPhysical.some(pg=>pg.page===r.page&&pg.lines.some((l,i)=>literalZone.test(l)&&pg.lines.slice(i+1).some(x=>x.replace(/\s+/gu,' ').trim()===String(r.quote||'').replace(/\s+/gu,' ').trim())));
 const keys=['maxKz','maxKpd','maxHeight','maxFloors'],matches=[],sources=[];
 const allSafe=(rr,key)=>{const a=rr.filter(r=>r.key===key);return a.length&&a.every(r=>!r.ocr&&!r.reviewOnly&&!r.blockedReason&&Number.isFinite(r.value)&&/^(?:предельн[а-яё]*|максимальн[а-яё]*)\s+/iu.test(r.quote||''))&&new Set(a.map(r=>r.value)).size===1?a:null;};
 for(const k of keys){
  const a=allSafe(gr,k),b=allSafe(pr,k);
  if(!a||!b||!b.every(r=>oneZonePages.has(r.page)&&inZoneAfterHeading(r)))continue;
  if(a[0].value!==b[0].value)return reject('Пределы ГПЗУ и ПЗЗ различаются. Сверьте оригиналы, перенос отключён.');
  matches.push(k);sources.push(D().fields[k]+' '+fmt(a[0].value)+' '+(units87[k]||'')+' — '+pz[0].name+', стр. '+b.map(r=>r.page).join(', '));
 }
 if(!matches.length)return reject('Нет хотя бы одного однозначного сопоставимого предела ГПЗУ и ПЗЗ для указанной зоны. Автоматический перенос из комплекта отключён.');
 const allowed=['cad','land','address','gpzu','zone','vriText',...matches],r=autoIntake(s,[gp[0],...eg],{...options,allowedLandKeys89:allowed});
 if(!r.affected.length)return r;
 // Explain evidence in existing provenance field (compatible with old JSON).
 // Legal currency/official source of the provided extract remains unverified.
 const note='ГПЗУ и загруженный фрагмент ПЗЗ: совпали муниципалитет, зона и указанные пределы. Дата начала действия ПЗЗ по тексту '+p.date.date+'; официальная актуальность/подлинность не проверялась. '+sources.join(' | ')+'. Несопоставленные нормы не перенесены из этого комплекта.';
 const accepted=r.state.gip?.land?.provenance||{};
 for(const k of r.affected.filter(x=>x.startsWith('land:')).map(x=>x.slice(5)))if(accepted[k]?.sources?.some(z=>z.kind==='gpzu'))accepted[k].readNotice=[accepted[k].readNotice,note].filter(Boolean).join(' ');
 dep('snapshot','NGSnapshot').validate(r.state);
 return {...r,reason:r.reason+' '+note};
}
function autoGpzu(s,docs,options={}){
 return docs.some(d=>d.kind==='gpzu')?autoIntake(s,docs,options):{state:s,affected:[],reason:'ГПЗУ не загружен.'};
}
async function loadRegistry(){const E=root.Norm80Engine;if(!E)return {registry:null,notice:'Модуль реестра недоступен.'};try{if(root.location?.protocol!=='file:'){const r=await root.fetch('/api/normregistry',{cache:'no-store',credentials:'same-origin',redirect:'error'});if(r.ok&&r.headers.get('content-type')?.includes('application/json'))return {registry:E.validate((await r.json()).registry),notice:'Серверный реестр: применимые утверждённые записи показаны отдельно.'};if(![404,405,200].includes(r.status))throw Error('Ответ '+r.status);}const raw=root.localStorage.getItem('ng-norm80-register-v1');return {registry:raw?E.validate(JSON.parse(raw)):E.empty(),notice:'Локальный нормативный реестр этого браузера, без замены расчётных коэффициентов.'}}catch(e){return {registry:null,notice:'Реестр недоступен; сведения не заменяются локальными предположениями. '+e.message}}}
const sessions=new WeakMap(),originalFiles89=new WeakMap();
const fingerprint=s=>JSON.stringify([s?.opt?.name,s?.opt?.region,s?.opt?.scope,currentCad(s),(s?.houses||[]).map(h=>[h.name,h.method])]);
function mount(host,{read,go,openTep}={}){
 if(!host||typeof read!=='function'||typeof go!=='function')return;
 if(host.dataset.intake781Mounted)return;
 host.dataset.intake781Mounted='1';
 let generation=0,owner=read(),pending=false,stamp=fingerprint(owner),house=0,boundDocs=[],registry=null,registryNotice='Сведения реестра запрашиваются…',batch=null;
 let session=sessions.get(owner);if(!session||session.stamp!==stamp){session={stamp,docs:[]};sessions.set(owner,session)}let docs=session.docs;
 host.innerHTML='<section id="intake781" aria-labelledby="i781Title"><div class="i781head"><div><h2 id="i781Title">Загрузить исходные документы</h2><p>По умолчанию файлы читаются в браузере, без отправки наружу. Загрузка в ChatGPT или другое хранилище сама по себе не передаёт документ в этот проект. Выберите ГПЗУ, ЕГРН, ПЗУ и нормативные документы здесь: однозначные совпадающие поля заполняются предварительно, спорные требуют сверки.</p><p><b>Текущий проект:</b> '+H(owner?.opt?.name||'Без названия')+' · '+H(currentCad(owner).join(', ')||'КН не задан')+'</p></div><label class="i781choose">Выбрать файлы<input id="i781Files" type="file" accept=".pdf,.xml,.xlsx,.txt,.csv,.tsv,.json" multiple></label></div><label id="i86DoubleLabel"><input id="i86DoublePdf" type="checkbox"> Независимая сверка ГПЗУ на закрытом сервере (передача PDF только на этот сервер)</label><p class="i781hint">До 5 документов за раз. PDF до 64 МиБ, остальные до 20 МиБ (пакет pdfplumber до 12 МиБ). PDF — читаемый текст; сканы направляются в штатный OCR. Дополнительно допустим локальный JSON от pdfplumber (сверка вручную).</p><p id="i781Message" role="status" aria-live="polite"></p><div id="i83Summary"></div><div id="i792Review"></div><div id="i781Docs"></div></section>';
 const $=s=>host.querySelector(s),say=x=>$('#i781Message').textContent=x;
 $('#i86DoubleLabel').hidden=!root.document?.querySelector('meta[name=ng-history-profile]');
 function applyAuto(){
  const r=autoMixed89(owner,docs,{house,boundDocs,registry});
  if(r.affected.length&&r.requiresHistoricalConfirm&&!root.confirm(r.historicalMessage+' Применить только для предварительной оценки?')){
   say('Данные не перенесены. Сверьте дату, полноту и применимость ГПЗУ.');return false;
  }
  if(r.affected.length&&typeof root.storeCurrent==='function'&&read()===owner){Object.keys(owner).forEach(k=>{if(!Object.hasOwn(r.state,k))delete owner[k]});Object.assign(owner,r.state);root.storeCurrent();stamp=fingerprint(owner);session.stamp=stamp;draw();say('Автоматически заполнено: '+r.affected.length+'. '+r.reason);root.render?.();return true}say('Обработано документов: '+docs.length+'. '+r.reason+' Сверьте найденные значения.');return false;}
 function drawBatch(){if($('#i83Summary'))$('#i83Summary').innerHTML=stageMarkup(owner);const checked=new Set([...host.querySelectorAll('[data-i792-choice]:checked')].map(x=>x.value));const opt={house,boundDocs,registry};batch=plan(owner,docs,opt);if($('#i83Summary'))$('#i83Summary').innerHTML+=kitMarkup89(batch.kit);const eligible=batch.rows.filter(r=>r.status==='candidate');const rows=batch.rows.map(r=>'<li><label>'+(r.status==='candidate'?'<input type="checkbox" value="'+H(r.id)+'" data-i792-choice '+(checked.has(r.id)?'checked':'')+'> ':'')+'<b>'+H(r.label)+'</b> · '+H(fmt(r.value))+' · '+H(statusNames[r.status]||r.status)+'</label><br><small>'+H(r.reason)+(r.old!==null?' Текущее: '+H(fmt(r.old)):'')+'</small>'+(r.list.length?'<details><summary>Источники · '+r.list.length+'</summary><ul>'+r.list.map(x=>'<li>'+H(x.r.source+' · '+(x.r.page||'')+' · '+fmt(x.r.value))+'</li>').join('')+'</ul></details>':'')+'</li>').join('');const docChoices=docs.map((d,i)=>!d.error&&!d.card&&!landType(d.kind)&&!isNorm89(d)&&d.kind!=='other'?'<label><input type="checkbox" data-i792-bind="'+i+'" '+(boundDocs.includes(i)?'checked':'')+'> '+H(d.name)+': подтвердил, что это ТЭП выбранного дома и площадь квартир без летних помещений; не общие ТЭП ЖК.</label>':'').join('<br>');$('#i792Review').innerHTML='<details open><summary>Автозаполнение исходных данных · '+eligible.length+' предложений</summary><p>Читаемые ГПЗУ и ЕГРН могут заполнить однозначные поля предварительно. Для одного комплекта ГПЗУ + ПЗЗ проверяются муниципалитет, зона, дата начала действия и явные совпадающие пределы; нормативный источник не заменяет ГПЗУ. При разных КН, площади или иных противоречиях переноса нет. Для остальных источников подтвердите выбранные сведения. Сохранённые данные не заменяются. Значение для другого КН не переносится. Никаких внешних запросов Земеля или НСПД из этой формы: используются уже полученные карточки.</p><label>Дом для ТЭП<select data-i792-house>'+owner.houses.map((h,i)=>'<option value="'+i+'" '+(i===house?'selected':'')+'>'+H(h.name)+'</option>').join('')+'</select></label>'+docChoices+'<p>'+H(registryNotice)+'</p><details '+(eligible.length?'open':'')+'><summary>Все сведения и источники · '+batch.rows.length+'</summary><ul class="i781list">'+rows+'</ul></details><div class="i781actions"><button type="button" data-i792-all '+(!eligible.length?'disabled':'')+'>Отметить непротиворечивые</button><button type="button" class="primary" data-i792-apply '+(!eligible.length?'disabled':'')+'>Заполнить выбранные</button></div><details><summary>Что ещё нужно уточнить · '+batch.issues.length+'</summary><ul>'+batch.issues.map(r=>'<li><b>'+H(r.label)+'</b> · '+H(statusNames[r.status]||r.status)+': '+H(r.reason)+(r.action&&/^go-[a-zA-Z0-9]+$/.test(r.action)?' <button type="button" data-i792-go="'+H(r.action.slice(3))+'">Уточнить</button>':'')+'</li>').join('')+'</ul></details></details>';}
 function draw(){
  drawBatch();$('#i781Docs').innerHTML=docs.map((d,i)=>{
   if(d.error)return '<article class="i781doc"><b>'+H(d.name)+'</b><p role="alert">'+H(d.error)+'</p></article>';
   const p=preview(d,owner),proof87=d.kind==='gpzu'?gpzuEvidence87(d,owner.opt.region):null,cad=compareCad(owner,p,d.kind),bad=conflicts(p.rows),rows=p.rows.filter(r=>bad.has(r.key)),rest=p.rows.filter(r=>!bad.has(r.key));
   const renderRows=rs=>'<ul class="i781list">'+rs.map(r=>'<li><b>'+H(r.label||(T().fields[r.key]||[])[0]||r.key)+'</b><strong>'+H(fmt(r.value))+' '+H(r.unit||units87[r.key]||'')+'</strong><small>'+H(r.where||('Стр. '+r.page))+(r.formula?' · кэш формулы, не пересчитан':'')+'</small><details><summary>Фрагмент</summary>'+H(r.raw||r.quote||'')+'</details></li>').join('')+'</ul>';
   const canLand=!isNorm89(d)&&!batch?.kit?.holds.length&&landType(d.kind)&&d.pages&&p.rows.length&&!cad.block&&!d.verification86?.block&&!(proof87?.limitsBlocked&&p.rows.some(r=>gpzuLocal87.has(r.key)));
   const canOCR=!isNorm89(d)&&landType(d.kind)&&d.ext==='pdf'&&d.pages?.some(p=>p.suspect)&&!cad.block&&!d.verification86?.block;
   const canTep=!isNorm89(d)&&!batch?.kit?.holds.length&&!landType(d.kind)&&d.kind!=='other'&&p.rows.length&&typeof openTep==='function'&&!cad.block&&!d.verification86?.block;
   return '<article class="i781doc" data-i781-doc="'+i+'"><div class="i781docTitle"><div><b>'+H(d.name)+'</b><small>'+H(d.suggestion)+'</small></div><label>Тип документа<select data-i781-kind="'+i+'">'+Object.entries(types).map(([v,l])=>'<option value="'+H(v)+'"'+(d.kind===v?' selected':'')+(d.card&&d.kind!==v?' disabled':'')+'>'+H(l)+'</option>').join('')+'</select></label></div>'+
    '<p>'+p.rows.length+' кандидатов · '+bad.size+' показателей с разными значениями'+(p.truncated?' · неполный результат':'')+'</p>'+
    '<p class="i781hint"'+(cad.block?' role="alert"':'')+'>'+H(cad.message)+'</p>'+
    (proof87?'<details><summary>Проверка ГПЗУ: '+H(proof87.mun.status==='match'?'муниципалитет совпал':'муниципалитет не подтверждён')+'</summary><p>'+H(proof87.age.message)+'</p><p>'+H(proof87.mun.entries.map(x=>x.value+' · стр. '+x.page).join('; ')||'Нет явного названия муниципалитета в титуле.')+'</p><p>Подпись и действие регламента не проверены.</p></details>':'')+
    (d.verification86?'<p class="i781hint"'+(d.verification86.block?' role="alert"':'')+'>'+H(d.verification86.message)+'</p>':'')+
    (d.extraction?'<details data-i83-evidence><summary>Источник PDF · '+H(d.extraction.tableCount)+' табл.</summary><p>'+H(d.extraction.name)+' · pdfplumber '+H(d.extraction.tool)+'</p><p style="overflow-wrap:anywhere">SHA256 заявленного исходника: '+H(d.extraction.sha256)+'</p><p>Пакет не подписан. Сверьте с оригиналом PDF. Страницы и таблицы: '+H(d.pages.map(p=>p.page+' ('+p.tableCount+')').join(', '))+'</p></details>':'')+
    ((d.kind==='pzu'||d.kind==='pz')&&d.pages&&root.Pzu89?.render?root.Pzu89.render(d.pages,d.name):'')+
    (d.workbook?'<p class="i781hint">Листы: '+H(d.workbook.sheets.map(s=>s.name+(s.visibility!=='visible'?' (скрытый)':'')).join(', '))+'. Объединённые ячейки не заполняются предположениями.</p>':'')+
    (rows.length?'<details open><summary>Спорные значения · '+rows.length+'</summary>'+renderRows(rows)+'</details>':'')+
    (rest.length?'<details><summary>Остальные кандидаты · '+rest.length+'</summary>'+renderRows(rest)+'</details>':'')+
    (canOCR?'<p class="i781hint">Нет текстового слоя на '+H(d.pages.filter(p=>p.suspect).length)+' стр. Распознайте исходный PDF локально, без повторного выбора файла. Все распознанные значения сверяются вручную. <label>Объём OCR <select data-i781-ocr-mode aria-label="Объём OCR"><option value="auto">Стандартное (до 20 листов)</option><option value="enhanced">Расширенное (до 20, медленнее)</option><option value="key">Основные 1–8 (частичное)</option></select></label>'+(batch?.kit?.holds.length?' Комплект содержит расхождения: OCR доступен только для чтения, перенос заблокирован.':'')+'</p>':'')+
    (p.warnings.length?'<details><summary>Не извлечено / требуется уточнить · '+p.warnings.length+'</summary><ul>'+p.warnings.map(w=>'<li>'+H([w.where,w.reason,w.raw].filter(Boolean).join(' · '))+'</li>').join('')+'</ul></details>':'')+
    '<div class="i781actions">'+(d.sent?'<small>Передано в штатную сверку</small>':canLand?'<button type="button" class="primary" data-i781-review="'+i+'">Сверить и принять в паспорт участка →</button>':canTep?'<button type="button" class="primary" data-i781-review="'+i+'">Открыть сверку ТЭП →</button>':isNorm89(d)?'<small>Только сверка источника. Норма не переносится.</small>':'<small>Выберите точный тип или добавьте данные вручную.</small>')+(canOCR?'<button type="button" data-i781-ocr="'+i+'">Распознать скан →</button>':'')+'<button type="button" data-i781-remove="'+i+'">Убрать</button></div></article>';
  }).join('');
 }
 host.addEventListener('change',async e=>{
  if(e.target.matches('[data-i792-house]')){house=Number(e.target.value);boundDocs=[];drawBatch();return}if(e.target.matches('[data-i792-bind]')){const i=Number(e.target.dataset.i792Bind);boundDocs=e.target.checked?[...new Set([...boundDocs,i])]:boundDocs.filter(x=>x!==i);drawBatch();return}
  if(e.target.matches('[data-i781-kind]')){const d=docs[Number(e.target.dataset.i781Kind)];if(d&&!d.card&&Object.hasOwn(types,e.target.value)){d.kind=e.target.value;d.suggestion='Тип выбран пользователем';boundDocs=boundDocs.filter(x=>x!==Number(e.target.dataset.i781Kind));draw();if(['gpzu','egrn'].includes(d.kind)&&!pending)applyAuto()}return}
  if(e.target.id!=='i781Files')return;
  const files=[...e.target.files].slice(0,5),id=++generation;owner=read();stamp=fingerprint(owner);docs=[];boundDocs=[];session={stamp,docs};sessions.set(owner,session);pending=true;e.target.disabled=true;draw();
  for(const file of files){say('Читаю '+file.name+'…');try{const d=await readFile(file,owner,{doublePdf:!!$('#i86DoublePdf')?.checked});if(id!==generation||!host.isConnected||read()!==owner)return;originalFiles89.set(d,file);docs.push(d)}catch(err){if(id!==generation||!host.isConnected||read()!==owner)return;docs.push({name:file.name,error:err.message||'Ошибка чтения'})}draw()}
  if(id===generation&&host.isConnected){pending=false;e.target.disabled=false;e.target.value='';applyAuto();}
 });
 host.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.i792Go!==undefined){go(b.dataset.i792Go);return}
  if(b.dataset.i792All!==undefined){host.querySelectorAll('[data-i792-choice]').forEach(x=>x.checked=true);return}
  if(b.dataset.i792Apply!==undefined){try{if(pending||read()!==owner)throw Error('Проект изменился. Откройте актуальную форму.');const ids=[...host.querySelectorAll('[data-i792-choice]:checked')].map(x=>x.value);if(!ids.length)throw Error('Выберите поля.');if(!root.confirm('Сверены выбранные источники, принадлежность участку и дому, единицы и методика? Заполнить пустые поля или привязать совпадающие значения: '+ids.length+'? Если паспорт ещё без КН, будет добавлен совпадающий КН.'))return;const r=applyPlan(owner,docs,{house,boundDocs,registry},ids,batch.stamp);if(typeof root.storeCurrent!=='function')throw Error('Штатное сохранение недоступно.');Object.keys(owner).forEach(k=>{if(!Object.hasOwn(r.state,k))delete owner[k]});Object.assign(owner,r.state);root.storeCurrent();stamp=fingerprint(owner);session.stamp=stamp;draw();say('Заполнено '+r.affected.length+' полей; остальные не заменены.');root.render?.();}catch(e){say(e.message)}return}
  if(b.dataset.i781Ocr!==undefined){
   if(pending||read()!==owner)return;
   const d=docs[+b.dataset.i781Ocr];if(!d||isNorm89(d)||!landType(d.kind)||d.ext!=='pdf'||d.verification86?.block||!d.pages?.some(p=>p.suspect)||compareCad(owner,preview(d),d.kind).block)return;
   const locked=!!batch?.kit?.holds.length,requestedMode=b.closest('[data-i781-doc]')?.querySelector('[data-i781-ocr-mode]')?.value,ocrMode=['key','enhanced'].includes(requestedMode)?requestedMode:'auto';
   go('gipland');
   const doc=host.ownerDocument,k=doc.getElementById('doc23Kind'),f=doc.getElementById('doc23File'),m=doc.getElementById('doc24OCRForce');if(m&&Array.from(m.options).some(o=>o.value===ocrMode))m.value=ocrMode;
   if(k){k.value=d.kind;k.dispatchEvent(new Event('change',{bubbles:true}));}
   for(let el=f;el;el=el.parentElement){if(el.tagName==='DETAILS')el.open=true}
   const status=doc.getElementById('doc23Status');if(status)status.textContent='OCR выполняется локально. Выберите исходный PDF ещё раз и сверяйте распознанные значения с оригиналом; они не принимаются автоматически.';
   f?.scrollIntoView?.({block:'center'});f?.focus?.({preventScroll:true});const orig=originalFiles89.get(d);if(orig&&root.LandDocUI?.loadFiles89){if(status)status.textContent='Распознаём выбранный PDF локально, без отправки наружу…';root.LandDocUI.loadFiles89([orig],d.kind,false,{reviewOnly:locked,ocrMode}).catch(err=>{if(status)status.textContent=err.message});}return;
  }
  if(b.dataset.i781Remove!==undefined){docs.splice(+b.dataset.i781Remove,1);boundDocs=[];draw();return;}
  if(b.dataset.i781Review===undefined||pending)return;
  if(read()!==owner||fingerprint(read())!==stamp){sessions.delete(owner);docs=[];draw();say('Текущий проект изменился. Загрузите документы заново.');return}
  const d=docs[+b.dataset.i781Review];if(!d||d.error||d.sent||d.verification86?.block||isNorm89(d)||batch?.kit?.holds.length)return;
  try{
   if(d.kind==='gpzu'&&gpzuEvidence87(d,owner.opt.region).limitsBlocked&&preview(d).rows.some(r=>gpzuLocal87.has(r.key)))throw Error('Местный регламент требует подтверждённого муниципалитета и даты. Используйте пакетную сверку основных сведений.');
   if(compareCad(owner,preview(d),d.kind).block||strictCad(owner,sourceCads(d)))throw Error('Кадастровая привязка требует уточнения.');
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
 draw();loadRegistry().then(x=>{if(!host.isConnected||read()!==owner)return;registry=x.registry;registryNotice=x.notice;drawBatch()});
}
return Object.freeze({mount,autoIntake,autoMixed89,autoGpzu,intakeStatus,exactFloor,pdfEvidence,compare86,attachGpzuGeometry,suggestType,conflicts,workbookCandidates,preview,kit89,pzuSubjectHints89,normCandidates89,readFile,currentCad,compareCad,plan,applyPlan,journalValidate,statusNames});
});
