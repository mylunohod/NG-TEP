(function(root){
'use strict';
const fields={
 site:['Площадь земельного участка','м²',/^(?:площадь (?:земельного участка|зу|участка))$/i],
 footprint:['Площадь застройки','м²',/^площадь застройки$/i],
 total:['Общая площадь здания','м²',/^(?:общая площадь (?:здания|объекта)|площадь здания общая)$/i],
 above:['Площадь надземной части здания','м²',/^(?:общая )?площадь надземной части(?: здания)?$/i],
 below:['Площадь подземной части здания','м²',/^(?:общая )?площадь подземной части(?: здания)?$/i],
 cadastralBuilding:['Кадастровая площадь здания','м²',/^(?:кадастровая площадь здания|площадь здания по егрн)$/i],
 cadastralDwelling:['Кадастровая площадь квартир','м²',/^(?:суммарная )?(?:кадастровая площадь квартир|площадь квартир по егрн)$/i],
 density:['Площадь для расчёта КПЗ','м²',/^(?:площадь для расч[её]та кпз|суммарная поэтажная площадь для расч[её]та кпз)$/i],
 apartment:['Общая площадь квартир','м²',/^(?:суммарная )?общая площадь квартир$/i],
 heated:['Площадь квартир','м²',/^(?:суммарная )?площадь квартир$/i],
 living:['Общая площадь жилых помещений','м²',/^(?:суммарная )?общая площадь жилых помещений$/i],
 livingRooms:['Площадь жилых комнат','м²',/^(?:суммарная )?площадь жилых комнат$/i],
 reduced:['Приведённая площадь квартир','м²',/^(?:суммарная )?(?:общая )?приведенная площадь квартир$/i],
 summer:['Площадь летних помещений','м²',/^площадь летних помещений$/i],
 sales:['Реализуемая площадь','м²',/^(?:реализуемая|продаваемая) площадь$/i],
 common:['Площадь МОП','м²',/^площадь (?:моп|мест общего пользования)$/i],
 commercial:['Площадь коммерческих помещений','м²',/^площадь коммерческих помещений$/i],
 nonres:['Площадь нежилых помещений','м²',/^площадь нежилых помещений$/i],
 volume:['Строительный объём','м³',/^строительный объ[её]м(?: здания)?$/i],
 volAbove:['Строительный объём надземной части','м³',/^строительный объ[её]м надземной части$/i],
 volBelow:['Строительный объём подземной части','м³',/^строительный объ[её]м подземной части$/i],
 aboveFloors:['Надземные этажи','шт.',/^(?:количество |число )?надземных этажей$|^надземные этажи$/i],
 belowFloors:['Подземные этажи','шт.',/^(?:количество |число )?подземных этажей$|^подземные этажи$/i],
 floorTotal:['Количество этажей (общее)','шт.',/^(?:общее количество этажей|количество этажей всего|количество этажей \(всего\))$/i],
 height:['Высота здания','м',/^высота здания$/i],
 dwellings:['Количество квартир','шт.',/^(?:количество|число) квартир$/i],
 parking:['Количество машино-мест','шт.',/^(?:количество |число )?(?:машино[- ]?мест|машиномест|парковочных мест)$/i],
 green:['Площадь озеленения','м²',/^площадь озеленения$/i]
};
const clean=x=>String(x??'').trim().replace(/\s+/gu,' ').replace(/ё/g,'е');
const escapes=s=>String(s??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
function unit(s){s=clean(s).toLowerCase().replace(/\s|\./g,'');return /^(?:м2|м²|квм|m2|m²)$/.test(s)?'м²':/^(?:м3|м³|кубм|m3|m³)$/.test(s)?'м³':/^(?:м|m)$/.test(s)?'м':/^(?:шт|ед|этаж|этажей|мест)$/.test(s)?'шт.':null}
function number(s){const norm=clean(s);if(/ /.test(norm)&&!/^\d{1,3}(?: \d{3})+(?:[.,]\d+)?$/.test(norm))return null;const str=norm.replace(/ /g,'').replace(',','.');return /^\d+(?:\.\d+)?$/.test(str)&&Number.isFinite(+str)&&+str<=1e12?+str:null}
function classify(label){let name=clean(label).toLowerCase().replace(/\s*[:;]$/,'');return Object.keys(fields).find(k=>fields[k][2].test(name))||null}
function split(line){
 const sep=line.includes('\t')?'\t':line.includes(';')?';':line.split(',').length>=3?',':null;
 if(sep){let arr=[],s='',q=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(q&&line[i+1]==='"'){s+='"';i++}else q=!q}else if(c===sep&&!q){arr.push(s.trim());s=''}else s+=c}if(q)return null;arr.push(s.trim());return arr}
 // Exact label followed by explicit unit/value, or label : value unit.
 let m=line.match(/^(.+?)\s*[:–—]?\s*(\d[\d \u00a0]*(?:[.,]\d+)?)\s*(м[²³23]?|кв\.?\s*м|куб\.?\s*м|шт\.?|ед\.?|этажей|мест)\s*$/iu);
 if(m)return [m[1],m[3],m[2]];
 m=line.match(/^(.+?)\s+(м[²³23]?|кв\.?\s*м|куб\.?\s*м|шт\.?|ед\.?)\s+(\d[\d \u00a0]*(?:[.,]\d+)?)\s*$/iu);
 if(m)return[m[1],m[2],m[3]];
 return null
}
function parseRows(rows){
 const out=[],warnings=[];for(const item of rows.slice(0,2000)){
  let raw=String(item.text??item.cells?.join(' | ')??'').trim();if(!raw)continue;
  const cells=item.cells||split(raw);if(!cells||cells.length<3||cells.length>4){
   if(/площадь|этаж|квартир|машино|объ[её]м/i.test(raw))warnings.push({where:item.where,raw,reason:'Строка не распознана однозначно; проверьте оригинал.'});continue
  }
  let a=cells.slice();if(/^\d+\.?$/.test(String(a[0]))&&a.length===4)a.shift();if(a.length!==3){warnings.push({where:item.where,raw,reason:'Лишние колонки; выберите три значения или номер строки и три значения.'});continue}
  const key=classify(a[0]);let u=unit(a[1]),v=number(a[2]);if(!u){u=unit(a[2]);v=number(a[1])}
  if(!key||u!==fields[key]?.[1]||v===null||(u==='шт.'&&!Number.isInteger(v))){if(key||/площадь|этаж|квартир|машино|объ[её]м/i.test(raw))warnings.push({where:item.where,raw,reason:'Неоднозначный показатель, единица или значение; требуется ручная сверка.'});continue}
  out.push({key,value:v,unit:u,where:item.where,raw});
 }
 return {rows:out,warnings:warnings.slice(0,200),truncated:rows.length>2000}
}
function parse(text,where='Строка'){return parseRows(String(text??'').split(/\r?\n/).map((text,i)=>({text,where:where+' '+(i+1)})))}
function doc(meta,result){
 const d={};for(const k of ['type','name','revision','section','scope','basis','location'])d[k]=clean(meta[k]).slice(0,300);
 if(Object.values(d).some(x=>!x))throw Error('Заполните тип, документ, редакцию, раздел, объект, методику и ссылку на источник.');
 return {...d,...result,confirmed:false}
}
function compare(docs){
 const scopes=[...new Set(docs.map(d=>d.scope))],out=[];
 for(const scope of scopes)for(const key of Object.keys(fields)){
  let ds=docs.filter(d=>d.scope===scope), hits=ds.flatMap(d=>d.rows.filter(r=>r.key===key).map(r=>({d,r})));
  const vals=[...new Set(hits.map(h=>h.r.value))],bases=new Set(hits.map(h=>h.d.basis)),identities=new Set(hits.map(h=>h.d.type+'|'+h.d.name+'|'+h.d.revision+'|'+h.d.section));
  const distinctDocs=new Set(hits.map(h=>h.d.type+'|'+h.d.name));
  let status=!hits.length?'Нет данных':bases.size>1?'Разная методика':vals.length>1?'Расхождение':hits.length<2?'Один источник':distinctDocs.size<2?'Повтор источника':hits.some(h=>!h.d.confirmed)?'Требуется сверка':'Совпадает по сверенным источникам';
  if(hits.length>identities.size && hits.length>1 && status!=='Повтор источника')status+=' · есть повторы';
  out.push({scope,key,status,hits,missing:ds.filter(d=>!d.rows.some(r=>r.key===key)).map(d=>d.name)});
 }
 return out
}
function derived(d){
 const one=k=>{const rows=d.rows.filter(r=>r.key===k),values=[...new Set(rows.map(r=>r.value))];return values.length===1?values[0]:null};
 const area=one('site');const ratio=k=>area>0&&one(k)!==null?one(k)/area:null;
 return {kz:ratio('footprint'),green:ratio('green'),kpd:ratio('density'),dwellingAverage:one('dwellings')>0&&one('apartment')!==null?one('apartment')/one('dwellings'):null}
}
function csv(docs){
 let rows=[['Объект','Показатель','Статус','Документ','Редакция','Раздел','Методика','Источник','Строка/страница','Значение','Ед.','Оригинал','Нет в']];
 for(const c of compare(docs)){
  if(!c.hits.length)rows.push([c.scope,fields[c.key][0],c.status,'','','','','','','','', '',c.missing.join('; ')]);
  for(const {d,r} of c.hits)rows.push([c.scope,fields[c.key][0],c.status,d.type+' · '+d.name,d.revision,d.section,d.basis,d.location,r.where,r.value,r.unit,r.raw,c.missing.join('; ')])
 }
 for(const d of docs) for(const w of d.warnings||[])rows.push([d.scope,'Не разобрано',w.reason,d.type+' · '+d.name,d.revision,d.section,d.basis,d.location,w.where,'','',w.raw,'']);
 return '\ufeff'+rows.map(r=>r.map(v=>{let s=String(v??'');if(/^[\s\uFEFF]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}).join(';')).join('\r\n')
}
async function fileRows(file){
 if(file.size>20*1024*1024)throw Error('Не более 20 МиБ на файл.');
 if(/\.pdf$/i.test(file.name)){
  if(!root.LandDocUI?.pdfLib||!root.LandDocs?.pdfPages)throw Error('Обработчик PDF недоступен. Вставьте читаемую таблицу.');
  let pages=await root.LandDocs.pdfPages(await file.arrayBuffer(),await root.LandDocUI.pdfLib(),null,false);
  let rows=[],warnings=[];for(const p of pages){
   if(p.suspect||!p.text){warnings.push({where:'Стр. '+p.page,raw:'',reason:'Нет пригодного текстового слоя. OCR не выполнялся.'});continue}
   (p.layout||p.text).split(/\r?\n/).forEach((text,i)=>rows.push({text,where:'Стр. '+p.page+', строка '+(i+1)}));
  }
  const r=parseRows(rows);r.warnings.unshift(...warnings);return r
 }
 if(/\.xlsx$/i.test(file.name)){
  if(root.Intake781Xlsx?.inspect&&root.Intake781?.workbookCandidates)return root.Intake781.workbookCandidates(await root.Intake781Xlsx.inspect(file));
  if(!root.NGExcel?.read)throw Error('Обработчик XLSX недоступен.');
  const result=parseRows((await root.NGExcel.read(file)).map((cells,i)=>({cells,where:'Лист (первый/«Ввод»/«Полные данные»), строка '+(i+1)})));
  result.warnings.unshift({where:'XLSX',raw:'',reason:'Прочитан только лист, выбранный штатным импортом; формулы не пересчитываются. Сверьте лист и значения вручную.'});return result
 }
 if(!/\.(?:txt|csv|tsv)$/i.test(file.name))throw Error('Допустимы TXT, CSV, TSV, XLSX, PDF.');
 return parse(await file.text(),'Строка файла')
}
// Local handoff from the unified intake; scoped to the unchanged project object.
const staged=new WeakMap();
function stageDraft(owner,meta,result){
 if(!owner||typeof owner!=='object'||!result||!Array.isArray(result.rows)||result.rows.length>2000||!Array.isArray(result.warnings))throw Error('Неверные кандидаты сверки.');
 const safe={type:clean(meta.type).slice(0,300),name:clean(meta.name).slice(0,300),location:clean(meta.location).slice(0,300)};
 staged.set(owner,{meta:safe,result:JSON.parse(JSON.stringify(result))});
}
function mount(host,opts={}){
 if(!host||host.dataset.tep761Mounted)return;
 host.dataset.tep761Mounted='1';
 const docs=[];let seq=0;const owner=opts.read?.(),projectName=clean(owner?.opt?.name||'');let imported=owner&&staged.get(owner);
 host.innerHTML='<details class="tep761" id="tep761"><summary>Сверка ТЭП по документам · дополнительная проверка ГИПа</summary><p>Сопоставьте ПЗУ, АР, пояснительную записку и другие документы. Только локальные кандидаты; значения проекта не меняются. Совпадение не означает соответствие нормативам.</p>'+(projectName?'<p>Текущий проект: '+escapes(projectName)+'. Укажите конкретный участок или корпус; название проекта само по себе не подтверждает объект.</p>':'')+'<div class="tep761Form">'+
 '<label>Вид документа<select name="type"><option>ПЗУ</option><option>АР</option><option>Пояснительная записка</option><option>ГПЗУ</option><option>Выписка ЕГРН</option><option>Другое</option></select></label>'+
 ['name|Наименование / шифр','revision|Редакция / дата','section|Раздел / лист','scope|Объект / КН / корпус','basis|Методика измерения / основание','location|Номер листа / страница / ссылка на первоисточник'].map(x=>{const [key,label]=x.split('|');return '<label>'+label+'<input name="'+key+'" maxlength="300"></label>'}).join('')+
 '</div><p>Вставьте строки «Показатель; единица; значение» или выберите локальный файл TXT, CSV, TSV, XLSX, PDF (текстовый слой). Для разных методик создайте отдельные записи. Неопознанные строки сверяются вручную.</p>'+
 '<textarea name="table" aria-label="Строки ТЭП для сверки" rows="4" placeholder="Площадь земельного участка; м²; 8000&#10;Площадь застройки; м²; 1600"></textarea><label>Или загрузите один файл<input type="file" name="file" accept=".txt,.csv,.tsv,.xlsx,.pdf"></label><div class="tep761Actions"><button type="button" class="tep761Add">Добавить к сверке</button><button type="button" class="tep761Export" disabled>Скачать протокол CSV</button><button type="button" class="tep761Clear" disabled>Очистить черновик</button></div><p class="tep761Notice" role="status"></p><div class="tep761Docs"></div><div class="tep761Compare"></div><p class="hint">Черновик живёт на этой вкладке до смены раздела/обновления. Ничего не сохраняется автоматически. КПЗ вычисляется только при явной площади для расчёта КПЗ, а не из общей площади здания. Для нормативной проверки требуется применимая методика (ПЗЗ участка, СП 42.13330.2026, приложение Б: надземные этажи по проекции, включая мансарду, без подземной части). Площадь здания, площадь квартир, общая площадь жилых помещений и реализуемая площадь не взаимозаменяемы.</p></details>';
 const $=s=>host.querySelector(s),say=s=>$('.tep761Notice').textContent=s;
 if(imported){
  for(const [k,v] of Object.entries(imported.meta)){const field=$('[name='+k+']');if(field)field.value=v}
  $('#tep761').open=true;const notice=host.ownerDocument.createElement('p');notice.className='hint';notice.id='tep781DraftNotice';notice.textContent='Подготовлено из загрузки: '+imported.result.rows.length+' кандидатов. Укажите оставшиеся реквизиты и нажмите «Добавить к сверке».';
  $('.tep761Form').before(notice);
  const clear=host.ownerDocument.createElement('button');clear.type='button';clear.id='tep781Discard';clear.textContent='Отказаться от кандидатов загрузки';notice.after(clear);
  clear.onclick=()=>{imported=null;staged.delete(owner);notice.remove();clear.remove();say('Кандидаты загрузки удалены. Проект не изменён.')};
  queueMicrotask(()=>{$('#tep761')?.scrollIntoView?.({block:'start'})});
 }

 const fmt=v=>v===null?'Не определено':Number(v).toLocaleString('ru-RU',{maximumFractionDigits:2});
 function draw(){
  $('.tep761Export').disabled=$('.tep761Clear').disabled=!docs.length;
  $('.tep761Docs').innerHTML=docs.map(d=>{
   const a=derived(d);
   return '<div class="tep761Doc"><b>'+escapes(d.type+' · '+d.name)+'</b><p>'+escapes([d.revision,d.section,d.scope,d.basis,d.location].join(' · '))+'</p>'+
   '<p>Арифметика (не нормативная проверка): Кз '+(a.kz===null?'не определён':fmt(a.kz*100)+'%')+'; озеленение '+(a.green===null?'не определено':fmt(a.green*100)+'%')+'; КПЗ '+fmt(a.kpd)+'; средняя площадь квартиры '+fmt(a.dwellingAverage)+'</p>'+
   '<div class="tep761Scroll"><table><thead><tr><th>Кандидат</th><th>Значение</th><th>Источник / оригинал</th></tr></thead><tbody>'+d.rows.map(r=>'<tr><td>'+escapes(fields[r.key][0])+'</td><td>'+fmt(r.value)+' '+r.unit+'</td><td>'+escapes(r.where+' · '+r.raw)+'</td></tr>').join('')+'</tbody></table></div>'+
   (d.warnings.length?'<details><summary>Нужна ручная проверка ('+d.warnings.length+')</summary><ul>'+d.warnings.map(w=>'<li>'+escapes(w.where+' · '+w.raw+' · '+w.reason)+'</li>').join('')+'</ul></details>':'')+
   (d.truncated?'<p>Лимит 2000 строк; документ обработан не полностью.</p>':'')+
   '<label class="tep761Check"><input type="checkbox" data-confirm="'+d.id+'" '+(d.confirmed?'checked ':'')+(!d.rows.length||d.truncated?'disabled':'')+'> Сверил все приведённые кандидаты по оригиналу; для каждого показателя подтверждаю единицы, объект и указанную методику. Это не перенос данных.</label><button type="button" data-remove="'+d.id+'">Удалить запись</button></div>'
  }).join('');
  $('.tep761Compare').innerHTML=docs.length?'<h4>Сопоставление по объекту и точной методике</h4><div class="tep761Scroll"><table><thead><tr><th>Объект / показатель</th><th>Статус</th><th>Значения и источники</th><th>Нет строки в</th></tr></thead><tbody>'+compare(docs).map(c=>'<tr><td>'+escapes(c.scope+' · '+fields[c.key][0])+'</td><td>'+escapes(c.status)+'</td><td>'+c.hits.map(({d,r})=>escapes(d.type+' '+d.name+' ('+d.revision+') · '+fmt(r.value)+' '+r.unit+' · '+r.where+' · '+d.basis)).join('<br>')+'</td><td>'+escapes(c.missing.join('; ')||'—')+'</td></tr>').join('')+'</tbody></table></div>':'';
 }
 host.addEventListener('change',e=>{if(e.target.name==='file'&&e.target.files?.[0]&&!$('[name=name]').value.trim())$('[name=name]').value=e.target.files[0].name;const d=docs.find(x=>x.id===Number(e.target.dataset.confirm));if(d){d.confirmed=e.target.checked;draw()}});
 host.addEventListener('click',async e=>{
  const button=e.target.closest('button');if(!button||!host.contains(button))return;
  if(button.dataset.remove){const i=docs.findIndex(d=>d.id===Number(button.dataset.remove));if(i>=0)docs.splice(i,1);draw();return}
  if(button.classList.contains('tep761Clear')){docs.splice(0);seq++;say('Черновик очищен.');draw();return}
  if(button.classList.contains('tep761Export')){const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([csv(docs)],{type:'text/csv;charset=utf-8'}));link.download='TEP_сверка_документов.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);return}
  if(!button.classList.contains('tep761Add'))return;
  let id=++seq;button.disabled=true;say('Читаю локально…');
  try{
   if(docs.length>=20)throw Error('До 20 документов на один черновик.');
   let meta=Object.fromEntries(['type','name','revision','section','scope','basis','location'].map(k=>[k,$('[name='+k+']').value]));doc(meta,{rows:[],warnings:[]});
   let f=$('[name=file]').files[0],txt=$('[name=table]').value;
   if(f&&txt.trim())throw Error('Выберите один источник: файл или вставленный текст.');
   if(imported&&(f||txt.trim()))throw Error('Сначала завершите сверку кандидатов загрузки или откажитесь от них.');
   if(!imported&&!f&&!txt.trim())throw Error('Добавьте таблицу или файл.');
   if(imported&&opts.read?.()!==owner)throw Error('Проект изменился. Загрузите исходные документы заново.');
   const result=imported?imported.result:f?await fileRows(f):parse(txt);
   if(seq!==id||!host.isConnected)return;
   if(f)meta.location+=' · '+f.name;
   docs.push({...doc(meta,result),id});
   if(imported){imported=null;staged.delete(owner);$('#tep781DraftNotice')?.remove();$('#tep781Discard')?.remove();}
   $('[name=file]').value='';$('[name=table]').value='';
   say('Добавлено кандидатов: '+result.rows.length+'. Сверьте каждую строку по оригиналу.');draw()
  }catch(err){say(err.message||'Не удалось обработать источник.') }finally{button.disabled=false}
 });
}
const api={fields,classify,parse,parseRows,doc,compare,derived,csv,fileRows,mount,stageDraft};
if(typeof module==='object')module.exports=api;else root.Tep761=api;
})(typeof window==='undefined'?globalThis:window);
