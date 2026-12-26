(function(){
const D=LandDocs;
let owner=null,rows=[],warnings=[],selected=new Set(),pending=false,sequence=0,libPromise=null,reviewPages=[],reviewIndex=0,originals=new Map(),originalUrls=new Map();
const land=()=>state.gip.land;
const reviewDetails43=()=>$('doc24Review')?.querySelector('details');
const clearOriginals=()=>{for(const url of originalUrls.values())URL.revokeObjectURL(url);originalUrls.clear();originals.clear()};
const resetOwner=()=>{if(owner!==state){owner=state;rows=[];warnings=[];reviewPages=[];reviewIndex=0;clearOriginals();selected.clear();pending=false;sequence++;for(const id of ['doc23Text','doc23Name','doc23File','doc23Status']){const el=$(id);if(el){if(id==='doc23Status')el.textContent='';else el.value=''}}if($('doc23Overwrite'))$('doc23Overwrite').checked=false}};
const safeHtml=x=>esc(x??'');
const message=t=>{$('doc23Status').textContent=t};
const kind=()=>$('doc23Kind').value||'gpzu';
const ocrMode89=$('doc24OCRForce');if(ocrMode89){for(const [value,text] of [['enhanced','Расширенное (до 20 листов, медленнее)'],['key','Основные листы 1–8 (частичное чтение)']])if(!Array.from(ocrMode89.options).some(o=>o.value===value)){const opt=document.createElement('option');opt.value=value;opt.textContent=text;ocrMode89.append(opt);}}
const locked89=r=>!!r?.blockedReason||!!r?.locked89||reviewPages.some(p=>p.name===r?.source&&p.reviewLocked89);
function source43(r){
 const at=reviewPages.findIndex(p=>p.page===r.page&&p.name===r.source&&p.type===r.kind);
 return at<0?'':' <button type="button" class="doc43Jump" data-doc43="'+at+'">Стр. '+safeHtml(r.page)+' · '+(originals.has(r.source)?'оригинал':'текст')+'</button>';
}
function tableMarkup43(r){
 if(!r.tableRows?.length)return '<b>'+safeHtml(r.value)+'</b>';
 const fmt=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:4});
 return '<table class="doc43Table"><thead><tr><th scope="col">Этажей</th><th scope="col">Кз, %</th><th scope="col">КПЗ</th></tr></thead><tbody>'+
 r.tableRows.map(t=>'<tr><td>'+t.floor+'</td><td>'+fmt.format(t.kz)+'</td><td>'+fmt.format(t.kpd)+'</td></tr>').join('')+
 '</tbody></table><small>Проверить и отметить отдельно каждую страницу таблицы.</small>';
}

function quote44(text){
 return text?'<details class="doc44Quote"><summary>Фрагмент из документа</summary><p>'+safeHtml(text)+'</p></details>':'';
}
function badge44(status,tone){return '<span class="doc44Badge doc44Badge--'+tone+'">'+safeHtml(status)+'</span>'}
function draw(){
 resetOwner();const conf=new Set(D.conflicts(rows));
 const opened=new Set(Array.from($('doc23Rows').querySelectorAll('details[open]')).map(q=>q.dataset.docQuote));
 $('doc23Rows').innerHTML=rows.length?'<div class="doc44List">'+rows.map((r,i)=>{
  const old=land()[r.key],hasOld=String(old??'').trim()!=='',different=hasOld&&String(old)!==String(r.value);
  const conflict=conf.has(r.key);
  const status=r.blockedReason?'Только чтение · '+r.blockedReason:locked89(r)?'Только чтение · конфликт комплекта':r.bound&&(!r.parcel||land().cad&&land().cad!==r.parcel||D.contextError(state,r.parcel))?'Проверьте номер ЗУ':r.fragment51?'Возможен обрыв адреса':r.ocr?(r.lookalike51?'OCR · проверьте З/3, О/0':'OCR · сверить вручную')+(Number.isFinite(r.confidence)?' · '+r.confidence+'%':'')+(r.ocrMethod?' · '+ocrMethod89(r.ocrMethod):''):conflict?'Несколько значений':different?'Есть отличие':r.reviewOnly?'Нужна ручная сверка':'Требуется сверка';
  const page=safeHtml(r.page);
  const label=safeHtml(r.label);
  const table=r.tableRows?.length;
  return '<article class="doc44Card"><div class="doc44Head"><label class="doc44Check"><input type="checkbox" aria-label="Принять '+label+' · стр. '+page+'" data-doc23="'+i+'" '+(locked89(r)?'disabled ':'')+(selected.has(i)?'checked':'')+'><span>'+label+'</span></label>'+badge44(status,conflict||different?'warn':'check')+'</div>'+
   '<div class="doc44Body"><div class="doc44Data"><span class="doc44Caption">'+(table?'Кз и КПЗ · стр. '+page:'Найдено в документе')+'</span><div class="doc44Value">'+(r.lookalike51?'<strong>Код не подтверждён</strong><br>OCR · '+safeHtml(r.value)+(r.codeHint52?'<br>Проверьте по листу · '+safeHtml(r.codeHint52):''):tableMarkup43(r))+'</div>'+(r.reviewReason?'<p>'+safeHtml(r.reviewReason)+'</p>':'')+(r.sourceUnit?'<p>'+safeHtml(String(r.sourceValue)+' '+r.sourceUnit+(r.uncertainty!=null?' ± '+r.uncertainty:'')+(r.operator==='='?'':' · '+r.operator))+'</p>':'')+(hasOld?(table?'<details class="doc44Quote"><summary>Текущая таблица</summary><p>'+safeHtml(old)+'</p></details>':'<p class="doc44Old">Текущее значение: '+safeHtml(old)+'</p>'):'')+'</div>'+
   '<div class="doc44Source"><span class="doc44Caption">Источник</span><p>'+safeHtml(r.source)+(r.page==='XML'?' · XML':' · стр. '+page)+'</p>'+source43(r)+quote44(r.quote).replace('<details','<details data-doc-quote="'+i+'"'+(opened.has(String(i))?' open':''))+'</div></div></article>'
 }).join('')+'</div>':'<p class="hint">После чтения документа появятся значения. Однозначные поля читаемого ГПЗУ автоматически применяются предварительно; спорные поля требуют сверки.</p>';
 $('doc23Warnings').innerHTML=warnings.length?'<div class="audit-note">'+warnings.map(w=>'<p>'+safeHtml(w)+'</p>').join('')+'</div>':'';
 const history=D.provenance(land());
 $('doc23History').innerHTML=history.length?'<div class="doc44List">'+history.map(r=>'<article class="doc44Card"><div class="doc44Head"><strong>'+safeHtml(r[0])+'</strong>'+badge44(r[2],r[2]==='Принято пользователем'?'ok':'warn')+'</div><div class="doc44Body"><div class="doc44Data"><span class="doc44Caption">Принятое значение</span><div class="doc44Value">'+safeHtml(r[1])+'</div></div><div class="doc44Source"><span class="doc44Caption">Источник</span><p>'+safeHtml(r[3])+(r[4]==='XML'?' · XML':' · стр. '+safeHtml(r[4]))+'</p>'+quote44(r[6])+'</div></div></article>').join('')+'</div>':'<p class="hint">Принятых значений пока нет.</p>';
 $('doc23Apply').disabled=pending||!selected.size;
 $('doc23Choose').disabled=pending||!rows.some(r=>!locked89(r));
 $('doc23Transfer').disabled=!history.some(r=>r[2]==='Принято пользователем');
 drawReview();
}
const ocrMethod89=x=>({'crop-top':'Верхний фрагмент','crop-bottom':'Нижний фрагмент','deskew':'Выравнивание наклона','rotate-90':'Поворот 90°','rotate-270':'Поворот 270°','table-column':'Отдельный столбец'})[x]||'Дополнительное чтение';
function scanMarkup89(p){
 if(!p.ocr)return '';
 const q=D.extract([p],p.name,p.type),cc=[...(q.coordinates||[]),...(q.coordinateFragments||[])],vs=p.ocrVariants||p.originalVariants89||[];
 const axes=cc.map(c=>'<details><summary>Таблица X/Y · распознанный фрагмент · стр. '+safeHtml(c.page)+' · '+safeHtml(c.rows.length)+' строк (полнота не проверена) · единицы '+safeHtml(c.unit)+(c.ocrMethod?' · '+safeHtml(ocrMethod89(c.ocrMethod)):'')+'</summary><p>'+safeHtml(c.heading)+'</p><div class="scroll"><table class="doc43Table"><thead><tr><th>Точка</th><th>X</th><th>Y</th></tr></thead><tbody>'+c.rows.map(r=>'<tr><td>'+safeHtml(r.id)+'</td><td>'+safeHtml(r.x)+'</td><td>'+safeHtml(r.y)+'</td></tr>').join('')+'</tbody></table></div></details>').join('');
 const limits=(q.limitEvidence||[]).map(r=>'<p><b>'+safeHtml(D.fields[r.key]||r.key)+'</b>: в тексте указано отсутствие отдельного предела. Сверить оригинал; не считать нулём или отсутствием всего регламента. Стр. '+safeHtml(r.page)+' · '+safeHtml(r.quote)+(r.ocrMethod?' · '+safeHtml(ocrMethod89(r.ocrMethod)):'')+'</p>').join('');
 const reads=vs.length?'<details><summary>Дополнительные чтения · '+vs.length+'</summary><p>Независимые варианты распознавания. Не объединяются автоматически; сверяйте по оригиналу, включая рукописную дату.</p>'+vs.map(v=>'<details><summary>'+safeHtml(ocrMethod89(v.method))+(Number.isFinite(v.confidence)?' · '+v.confidence+'%':'')+'</summary><textarea rows="8" readonly aria-label="Результат дополнительного OCR">'+safeHtml(String(v.text||'').slice(0,20000))+'</textarea></details>').join('')+'</details>':'';
 return '<div class="audit-note"><b>OCR: сверка исходного изображения</b><p>Координаты не передаются в геометрию, даже после исправления текста. СК и единицы требуют отдельного подтверждения. Уверенность относится к странице или фрагменту, не к отдельным числам.</p>'+limits+axes+reads+'</div>';
}
function drawReview(){
 const root=$('doc24Review'),body=$('doc24ReviewBody');if(!root||!body)return;
 root.hidden=!reviewPages.length;if(!reviewPages.length){body.innerHTML='';return}
 reviewIndex=Math.max(0,Math.min(reviewIndex,reviewPages.length-1));const p=reviewPages[reviewIndex];
 const file=originals.get(p.name);let original=originalUrls.get(p.name);
 if(file&&!original&&reviewDetails43()?.open){original=URL.createObjectURL(file.slice(0,file.size,'application/pdf'));originalUrls.set(p.name,original)}

 body.innerHTML='<label>Страница<select id="doc24Page">'+reviewPages.map((x,i)=>'<option value="'+i+'" '+(i===reviewIndex?'selected':'')+'>'+safeHtml(x.name)+' · стр. '+x.page+(x.ocr?' · OCR':x.ocrSkipped?' · OCR не выполнялся':'')+'</option>').join('')+'</select></label><p class="hint">'+(Number.isFinite(p.confidence)?'Уверенность OCR'+(p.corrected89?' до ручной корректировки':'')+': '+p.confidence+'%. Это не гарантия точности конкретного числа.':'Текст извлечён из документа.')+'</p><div class="doc24Pair">'+(p.preview||original?'<div><h4>Оригинал · стр. '+p.page+'</h4>'+(original?'<p><a id="doc43Original" target="_blank" rel="noopener noreferrer" href="'+safeHtml(original)+'#page='+p.page+'">Открыть PDF на стр. '+p.page+'</a></p><p class="hint">PDF открывается из локального файла в отдельной вкладке.</p>':'')+(p.preview?'<img src="'+p.preview+'" alt="Страница '+p.page+'" loading="lazy">':'')+'</div>':'')+'<div><h4>'+ (p.ocr?'Распознанный текст':'Текст из PDF / файла')+'</h4><textarea id="doc24Correction" rows="16">'+safeHtml(p.text)+'</textarea><button type="button" id="doc24Reparse">Извлечь из исправленного текста</button><p class="hint">Исправьте только по оригиналу. Кандидаты страницы заменяются, принятые значения не изменяются.</p></div></div>'+scanMarkup89(p);
 $('doc24Page').onchange=e=>{reviewIndex=+e.target.value;drawReview()};
 $('doc24Reparse').onclick=()=>{if(pending)return;p.text=$('doc24Correction').value;if(p.ocr){p.corrected89=true;if(p.ocrVariants?.length){p.originalVariants89=p.ocrVariants;delete p.ocrVariants;}}delete p.layout;delete p.tableLayout;rows=rows.filter(r=>r.source!==p.name);const q=D.extract(reviewPages.filter(x=>x.name===p.name&&x.type===p.type),p.name,p.type);rows=rows.concat(q.found.map(r=>p.reviewLocked89?{...r,locked89:true}:r)).slice(0,400);warnings.push(...q.warnings.map(x=>p.name+': '+x));selected.clear();draw();message('Кандидатов после корректировки: '+rows.length+(p.reviewLocked89?'. Только чтение: конфликт комплекта, принятие заблокировано.':'. Проверьте и подтвердите.'))};
}
async function pdfLib(){
 if(!libPromise)libPromise=(async()=>{
  const assets=window.NGPdfEmbedded;
  if(assets){
   const url=s=>URL.createObjectURL(new Blob([Uint8Array.from(atob(s),x=>x.charCodeAt(0))],{type:'text/javascript'}));
   const libUrl=url(assets.main),workerUrl=url(assets.worker),lib=await import(libUrl);lib.GlobalWorkerOptions.workerSrc=workerUrl;return lib;
  }
  const lib=await import('./vendor/pdf.min.mjs');lib.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',location.href).href;return lib;
 })().catch(e=>{libPromise=null;throw e});
 return libPromise;
}
function unique43(name){
 const base=String(name).slice(0,187);let out=base,n=1;
 while(reviewPages.some(p=>p.name===out))out=base+' · '+(++n);
 return out;
}
function append(pages,name,type,file,reviewOnly=false){if(reviewOnly)pages=pages.map(p=>({...p,reviewLocked89:true}));if(file)originals.set(name,file);for(const p of pages)reviewPages.push({...p,name,type});const r=D.extract(pages,name,type);rows=rows.concat(r.found.map(q=>reviewOnly?{...q,locked89:true}:q)).slice(0,400);warnings=warnings.concat(r.warnings.map(x=>name+': '+x)).slice(0,250);selected.clear();draw();message('Найдено кандидатов: '+rows.length+(reviewOnly?'. Только чтение: конфликт комплекта, принятие заблокировано.':'. Проверьте документ, страницу и применимость.'))}
function textPages(s){return String(s).split('\f').map((text,i)=>({page:i+1,text}))}
async function loadFiles89(files,explicitType,force=false,options={}){
 resetOwner();if(pending)throw Error('Дождитесь окончания распознавания.');const current=owner,id=++sequence;files=Array.from(files||[]);if(!files.length)return;
 pending=true;draw();const type=explicitType||kind(),freshDocs=[];
 for(const file of files.slice(0,5)){
  if(owner!==current||sequence!==id)break;
  message('Чтение '+file.name+'…');
  try{
   const maxMiB=/\.pdf$/i.test(file.name)?64:20;if(file.size>maxMiB*1024*1024)throw Error('Файл больше '+maxMiB+' МиБ. Разделите документ.');
   let pages,source=file.name;
   if(/\.pdf$/i.test(file.name)){pages=await D.pdfPages(await file.arrayBuffer(),await pdfLib(),window.NGOCR?.recognize,force||$('doc24OCRForce')?.value==='all',{ocrLimit:(options.ocrMode||$('doc24OCRForce')?.value)==='key'?8:20,enhanced:(options.ocrMode||$('doc24OCRForce')?.value)==='enhanced'})}
   else if(/\.txt$/i.test(file.name)){const bytes=await file.arrayBuffer();let txt=new TextDecoder().decode(bytes);if(txt.includes('\ufffd'))txt=new TextDecoder('windows-1251').decode(bytes);pages=textPages(txt);source+=' (текстовые фрагменты)'}
   else if(/\.(png|jpe?g)$/i.test(file.name)){if(!window.NGOCR)throw Error('Модуль OCR недоступен.');const result=await window.NGOCR.recognize(file,1);pages=[{page:1,text:result.text,confidence:result.confidence,ocr:true}];source+=' (OCR)'}else throw Error('Неподдерживаемый тип файла.');
   if(owner===current&&sequence===id){const name=unique43(source);const skipped=pages.filter(x=>x.ocrSkipped);if(skipped.length)warnings.push(name+': OCR не выполнялся на стр. '+skipped.map(x=>x.page).join(', ')+'. Частичное чтение; для полного распознавания откройте остальные листы в полном режиме.');append(pages,name,type,/\.pdf$/i.test(file.name)?file:null,!!options.reviewOnly);freshDocs.push({name,kind:type,pages})}
  }catch(err){if(owner===current&&sequence===id)warnings.push(file.name+': '+String(err.message||err))}
 }
 const partialMode=(options.ocrMode||$('doc24OCRForce')?.value)==='key';
 let autoMessage=options.reviewOnly?'Только чтение: комплект содержит расхождения. Перенос заблокирован. Вернитесь к комплекту и уточните источник.':partialMode?'Частичное чтение листов 1–8: автоматическое принятие отключено. Сверьте полный исходник.':'';
 if(!options.reviewOnly&&!partialMode&&owner===current&&sequence===id&&type==='gpzu'&&files.length===1&&freshDocs.length===1){const r=window.Intake781?.autoGpzu?.(state,freshDocs);if(r?.reason){autoMessage=r.reason;warnings.push(r.reason)}if(r?.affected?.length){if(r.requiresHistoricalConfirm&&!window.confirm(r.historicalMessage+' Применить только для предварительной оценки?'))autoMessage='Автоматический перенос отменён. Сверьте оригинал, дату и полноту документа.';else{Object.assign(state,r.state);storeCurrent();GIPUI.render();autoMessage='Применено и сохранено: '+r.affected.length+'. '+autoMessage;}}}
 if(owner===current&&sequence===id){if(files.length>5)warnings.push('За один раз читаются не более 5 файлов.');pending=false;draw();message('Обработка завершена. Кандидатов: '+rows.length+(autoMessage?'. '+autoMessage:rows.length?'. Документы ещё требуется принять. Сверьте с оригиналом.':'. Откройте просмотр страниц и исправьте распознанный текст или заполните поля вручную.'));$('doc23File').value=''}
}
$('doc23File').onchange=e=>loadFiles89(e.target.files).catch(err=>message(err.message));
$('doc23Paste').onclick=()=>{resetOwner();const text=$('doc23Text').value;if(!text.trim()){message('Вставьте текст документа.');return}if(text.length>1500000){message('Текст слишком большой. Разделите документ.');return}const name=unique43(($('doc23Name').value.trim()||'Вставленный текст')+' (фрагменты)'),type=kind(),pages=textPages(text);append(pages,name,type);if(type==='gpzu'){const auto=window.Intake781?.autoGpzu?.(state,[{name,kind:type,pages}]);if(auto?.affected?.length){if(auto.requiresHistoricalConfirm&&!window.confirm(auto.historicalMessage+' Применить только для предварительной оценки?')){message('Автоматический перенос отменён. Сверьте оригинал, дату и полноту документа.');return}Object.assign(state,auto.state);storeCurrent();GIPUI.render();draw();message('Применено и сохранено: '+auto.affected.length+'. '+auto.reason);}else if(auto?.reason)message(auto.reason+' Сверьте кандидатов и примите значения.');}};
$('doc23Choose').onclick=()=>{selected=new Set(D.defaultSelection(rows,land()).filter(i=>!locked89(rows[i])&&!D.contextError(state,rows[i].parcel)));draw();message('Выбрано '+selected.size+' непротиворечивых кандидатов. Сверьте цитаты и подтвердите.')};
$('doc23Clear').onclick=()=>{rows=[];warnings=[];reviewPages=[];reviewIndex=0;clearOriginals();selected.clear();pending=false;sequence++;draw();message('Кандидаты очищены. Принятые значения сохранены.')};
reviewDetails43()?.addEventListener('toggle',e=>{if(e.target.open)drawReview()});
$('doc23Rows').addEventListener('click',e=>{
 const button=e.target.closest('button[data-doc43]');if(!button)return;
 reviewIndex=+button.dataset.doc43;const box=reviewDetails43();if(!box)return;box.open=true;drawReview();box.scrollIntoView({block:'start'});$('doc24Page')?.focus({preventScroll:true});
});
$('doc23Rows').addEventListener('change',e=>{const i=e.target.dataset.doc23;if(i===undefined)return;const k=Number(i);if(locked89(rows[k])){e.target.checked=false;selected.delete(k);return}if(e.target.checked)selected.add(k);else selected.delete(k);$('doc23Apply').disabled=!selected.size||pending});
$('doc23Apply').onclick=()=>{
 if(!selected.size||pending)return;
 if([...selected].some(i=>locked89(rows[i])))return message('Комплект противоречив. Только чтение, перенос заблокирован.');
 for(const source of new Set([...selected].map(i=>rows[i]?.source))){const pages=reviewPages.filter(x=>x.name===source&&x.type==='gpzu');if(pages.length){const m=D.municipalityEvidence(pages,state.opt?.region);if(m.status==='mismatch')return message(m.message);if(pages.some(x=>x.ocr)){const hint=D.municipalityEvidence(pages.map(x=>({...x,ocr:false})),state.opt?.region);if(hint.status==='mismatch')return message('OCR: '+hint.message+' Исправьте текст по оригиналу.');if(hint.status==='unknown'&&[...selected].some(i=>rows[i]?.source===source&&['floorTable','maxKz','maxKpd','zone','regStatus','maxHeight','maxFloors','minArea','maxArea'].includes(rows[i]?.key)))return message('OCR: для переноса местного регламента сначала сверить явный муниципалитет на титульном листе, исправить текст по оригиналу.');}}}
 if([...selected].some(i=>D.contextError(state,rows[i]?.parcel)))return message('Кадастровый номер отличается от участка в концепции или решении. Данные не приняты.');
 const overwrite=$('doc23Overwrite').checked===true;
 if(!confirm('Подтвердить выбранные данные после сверки с источником? Это не подтверждает применимость ПЗЗ, допустимость МКД, геометрию ЗОУИТ и не является заключением ГИПа.'))return;
 const accepted=rows.slice();
 for(const i of selected){
  const row=rows[i];
  if(!row.lookalike51&&!row.fragment51)continue;
  const manual=window.prompt(row.lookalike51?'Сверьте с оригиналом и введите зону вручную. Проверьте З/3, О/0.':'Сверьте с оригиналом и введите адрес полностью.','')?.trim();
  if(!manual||manual.length>400||row.fragment51&&manual===row.value||row.lookalike51&&(manual===row.value||manual.length>60||!/[а-яёa-z]/i.test(manual)||window.Review34.unknown52(manual)))return message('Перенос отменён. Нужна ручная сверка оригинала.');
  accepted[i]={...row,value:manual,quote:('Сверено вручную. Исходный текст — '+row.quote).slice(0,480)};
 }
 const r=D.apply(land(),accepted,[...selected],overwrite);let passed=[],geometryReason='';
 if(r.applied.length){try{let next={...state,gip:{...state.gip,land:r.land},sources75:Sources75.capture(state,land(),r.land)};const tr=D.transfer(next);passed=tr.applied;next.planning={...next.planning,site:tr.site};if(tr.sharedLand!==null)next.shared={...next.shared,land:tr.sharedLand};const gpzuNames=[...new Set(reviewPages.filter(x=>x.type==='gpzu').map(x=>x.name))];const geo=window.Intake781?.attachGpzuGeometry?.(next,gpzuNames.map(name=>({name,kind:'gpzu',pages:reviewPages.filter(x=>x.name===name&&x.type==='gpzu')})));if(geo){next=geo.state;geometryReason=geo.reason||''}NGSnapshot.validate(next);Object.assign(state,next);storeCurrent();}catch(e){message(e.message);return}}
 selected.clear();GIPUI.render();message('Принято полей: '+r.applied.length+(passed.length?'; передано в концепцию: '+passed.length:'')+(r.skipped.length?'. Пропущено: '+r.skipped.join('; '):'')+'. Ручной ввод сохраняется. '+geometryReason);
};
$('doc23Transfer').onclick=()=>{
 const r=D.transfer(state);if(!r.applied.length){message('Нет новых непротиворечивых полей для концепции. '+r.skipped.join('; '));return}
 if(!confirm('Передать только принятые значения в предварительную концепцию? Заполненные отличающиеся параметры не изменяются. ВРИ и геометрические ограничения не подтверждаются.'))return;
 state.planning=state.planning||{};state.planning.site=r.site;if(r.sharedLand!==null)state.shared.land=r.sharedLand;
 render();storeCurrent();message('Передано: '+r.applied.length+'. '+r.skipped.join('; '));AuditUI.go('planning');
};
function readCard(c){
 resetOwner();
 const fresh=Parcel46.candidates(state,c);
 if(pending)throw Error('Дождитесь окончания чтения документов.');
 if(rows.length+fresh.length>400)throw Error('Очистите кандидаты в разделе документов.');
 rows=rows.filter(x=>x.source!==fresh[0].source).concat(fresh);selected.clear();
 Studio.go('gipland');draw();
 message('Выберите вручную поля карточки после сверки. Если номер в паспорте пуст, отметьте и его. Кз, этажность и допустимость МКД не переносятся.');
 $('doc23Rows').scrollIntoView({block:'start'});
}
window.LandDocUI={pdfLib,loadFiles89,readCard,render:draw,readText:(pages,name,type)=>{resetOwner();append(pages,name,type)},rows:()=>rows.slice()};draw();
})();
