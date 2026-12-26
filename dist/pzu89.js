(function(root){
'use strict';
const fields={
 land:['Земельный участок','м²',/^площадь (?:(?:отведенного |земельного )?участка|з\.у\.)(?:\s+(?:с кадастровым номером|кадаст\.? номер|с кн|по гпзу)\s*[:\d.]*)?(?:\s*,?\s*в т\.?\s*ч\.?)?\s*:?$/iu],
 footprint:['Пятно застройки','м²',/^площадь застройки(?: здания)?(?:\s+(?:с кадастровым номером|с кн)\s*[:\d.]*)?\s*:?$/iu],
 hard:['Площадь покрытий (итог)','м²',/^площадь (?:твердых )?покрытий\s*:?$/iu],
 green:['Озеленение','м²',/^площадь (?:озеленения|газона)\s*:?$/iu],
 kz:['Кз проекта','%',/^коэффициент застройки(?:[¹²³⁴⁵⁶⁷⁸⁹]|[1-9](?=\s*$))?(?: участка)?(?:\s+(?:с кадастровым номером|с кн)\s*[:\d.]*)?\s*\*?\s*:?$/iu],
 kpd:['КПЗ проекта','коэффициент',/^коэффициент плотности застройки\s*\*?\s*:?$/iu],
 density:['Площадь для расчёта КПЗ','м²',/^(?:площадь|суммарная поэтажная площадь) для расчета кпз\s*:?$/iu],
 pop:['Расчётное население','чел.',/^(?:расчетное (?:число|количество) жителей|количество жителей|число жителей|расчетная численность населения)\s*:?$/iu],
 longer:['Потребность в постоянных местах','м/м',/^(?:потребность в (?:постоянных|длительных) (?:машино-местах|местах)|постоянного хранения)\s*:?$/iu],
 guest:['Потребность в гостевых местах','м/м',/^(?:потребность в (?:гостевых|временных) (?:машино-местах|местах)|гостевые стоянки)\s*:?$/iu],
 public:['Потребность в общественных местах','м/м',/^потребность в (?:общественных|приобъектных) (?:машино-местах|местах)\s*:?$/iu]
};
const H=s=>String(s??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const clean=s=>String(s??'').trim().replace(/ё/gi,'е').replace(/\s+/gu,' ').replace(/^\d+\.?\s+/,'');
const num=s=>{const t=String(s).trim().replace(/[\u00a0\u202f]/g,' ');if(!/^(?:\d+|\d{1,3}(?: \d{3})+)(?:[.,]\d+)?$/.test(t))return null;const normalized=t.replace(/ /g,'').replace(',','.'),value=Number(normalized);return Number.isFinite(value)&&value>=0&&value<=1e12?{value,precision:normalized.split('.')[1]?.length||0}:null;};
const classify=s=>Object.keys(fields).find(k=>fields[k][2].test(clean(s)))||null;
const unit=s=>{let u=String(s).toLowerCase().replace(/\s|\./g,'');return /^(?:м2|м²|квм|m2|m²)$/.test(u)?'м²':u==='%'?'%':/^(?:коэффициент|безразмерный|доля)$/.test(u)?'коэффициент':/^(?:чел|человек)$/.test(u)?'чел.':/^(?:м\/м|машино-мест|машиномест|шт|мест)$/.test(u)?'м/м':null};
const escNum='(?:\\d+|\\d{1,3}(?:[ \\u00a0\\u202f]\\d{3})+)(?:[.,]\\d+)?';
const U='(?:м[²2]|кв\\.?\\s*м\\.?|m[²2]|%|коэффициент|безразмерный|доля|чел\\.?|человек|м/м|машино-мест|машиномест|шт\\.?|мест)';
function rowParts(line){
 if(line.includes(';')||line.includes('\t'))return line.split(line.includes('\t')?'\t':';').map(x=>x.trim());
 let m=line.match(new RegExp('^(.+?)\\s+('+U+')\\s+('+escNum+')\\s*$','iu'));if(m)return m.slice(1);
 m=line.match(new RegExp('^(.+?)\\s*[:=–—]?\\s+('+escNum+')\\s*('+U+')\\s*$','iu'));if(m)return [m[1],m[3],m[2]];
 // Printed scalar without unit is only a Kз or КПЗ, never an area or count.
 m=line.match(new RegExp('^(.+?)\\s*:?\\s+('+escNum+')\\s*$','u'));if(m&&['kz','kpd'].includes(classify(m[1])))return [m[1],'коэффициент',m[2]];
 return null;
}
function parse(pages){
 const candidates=[],warnings=[];let truncated=false,id=0,totalLines=0;
 const push=(key,raw,page,line,n,u,extra={})=>{
  if(!n||!key)return;
  if(['pop','longer','guest','public'].includes(key)&&!Number.isSafeInteger(n.value))return;
  let v=n.value,precision=n.precision,sourceUnit=u;
  if(key==='kz'&&u==='коэффициент'){if(v>1)return;v*=100;precision=precision-2;u='%';}
  if(key==='kz'&&v>100)return;
  if(u!==fields[key][1])return;
  if(candidates.length>=200){truncated=true;return}
  candidates.push({id:String(++id),key,value:v,precision,unit:u,sourceValue:n.value,sourceUnit,page,line,raw:raw.slice(0,500),...extra})
 };
 for(const p of (pages||[])){
  const page=Number(p.page);if(!Number.isSafeInteger(page)||page<1)continue;
  if(p.suspect||p.ocr){warnings.push('Стр. '+page+': нет надёжного текстового слоя; нужен оригинал.');continue}
  let areaTable=null,parkContext=[];
  for(const [i,l] of String(p.layout||p.text||'').split(/\r?\n/).entries()){
   if(++totalLines>25000){truncated=true;break}const raw=l.trim();if(!raw||raw.length>500)continue;
   if(/№\s*п\s*\/\s*п\s+Наименование\s+кв\.?\s*м\.?\s+%/iu.test(raw))areaTable={line:i+1,quote:raw};
   if(areaTable&&i+1-areaTable.line>25)areaTable=null;
   if(!/^(?:\d+\.?\s*)?(?:площадь|суммарная поэтажная площадь|коэффициент|расчетн[а-яеё]+ |количество |число |потребность |постоянного хранения|гостевые стоянки|Согласно проекту многоквартирный|№)/iu.test(raw)&&!/^\d[\d .,\u00a0\u202f]*[×хx*\/÷]/iu.test(raw))continue;
   const cols=rowParts(raw);let handled=false;
   if(cols&&cols.length===3){
    const key=classify(cols[0]),u=unit(cols[1]),n=num(cols[2]);if(key&&u&&n){const length=candidates.length;push(key,raw,page,i+1,n,u);handled=length!==candidates.length;}
   }
   if(!handled){
    // Multi-column tables: do not infer which column belongs to this parcel.
    // Present distinctly labelled cell candidates only if the unit and all cells are explicit.
    const ms=raw.match(new RegExp('^(.+)\\s+('+U+')\\s+(.+)$','iu'));
    if(ms){
     const key=classify(ms[1]),u=unit(ms[2]),cells=ms[3].trim().split(/\s{2,}|\t+/);
     if(key&&u&&cells.length>1&&cells.length<=6&&cells.every(c=>num(c)||/^(?:[-–—])$/.test(c)||key==='pop'&&/^\d+(?:[.,]\d+)?\s*м[²2]\s*\/\s*чел\.?$/iu.test(c))){
      cells.forEach((v,j)=>{if(num(v))push(key,raw,page,i+1,num(v),u,{column:j+1,ambiguousColumn:true})});
      handled=true;
     }
    }
   }
   if(!handled&&areaTable){
    // Exact local header binds the first value column to square metres, not percent.
    const cells=raw.split(/\s{2,}|\t+/);if(/^\d+\.?$/.test(cells[0]))cells.shift();
    const key=classify(cells[0]),n=num(cells[1]?.replace(/\*$/,''));
    if(key&&n&&['land','footprint','hard','green','kz'].includes(key)){
     const u=key==='kz'?'коэффициент':'м²';
     if(key==='kz'||num(cells[2])){push(key,raw,page,i+1,n,u,{column:1,ambiguousColumn:true,contextLine:areaTable.line,contextQuote:areaTable.quote});handled=true;}
    }
   }
   if(!handled){
    const pop=raw.match(/^\d*\.?\s*(?:Количество|Расчетное число|Число) жителей\s*[—–:-]\s*(\d{1,3}(?:[ \u00a0]\d{3})*|\d+)\s*(?:человек|чел\.?)\.?$/iu);
    if(pop){push('pop',raw,page,i+1,num(pop[1]),'чел.');handled=true;}
    const residents=raw.match(/^Согласно проекту многоквартирный жилой дом выполнен на (\d+) жильцов\.?$/iu);
    if(residents){push('pop',raw,page,i+1,num(residents[1]),'чел.');handled=true;}
   }
   if(!handled){
    // Equation must contain both rate and denominator, exact category, and no competing columns.
    const re=new RegExp('^('+escNum+')\\s*[/÷]\\s*('+escNum+')\\s*[×хx*]\\s*('+escNum+')\\s*=\\s*('+escNum+')\\s*м/м\\s*[—–-]\\s*(постоянного хранения|гостевые стоянки|временные стоянки)\\.?[;.]?$','iu');
    const m=raw.match(re);if(m){const a=num(m[1]),b=num(m[2]),r=num(m[3]),n=num(m[4]);if(a&&b&&b.value===1000&&r&&n){push(/^постоянного/i.test(m[5])?'longer':'guest',raw,page,i+1,n,'м/м',{formula:{base:a.value,divisor:b.value,rate:r.value,kind:'resident'}});handled=true;}}
    const q=raw.match(new RegExp('^('+escNum+')\\s*[/÷]\\s*('+escNum+')\\s*=\\s*('+escNum+')\\s*м/м\\s*[—–-]\\s*приобъектные стоянки\\.?[;.]?$','iu'));
    if(q){const a=num(q[1]),b=num(q[2]),n=num(q[3]);if(a&&b&&b.value>0&&n){push('public',raw,page,i+1,n,'м/м',{formula:{base:a.value,divisor:b.value,rate:1,kind:'area'}});handled=true;}}
   }
   if(!handled){
    // Category explicitly named in preceding paragraph. No guess by rate; population checked later.
    const mult=raw.match(new RegExp('^('+escNum+')\\s*[×хx*]\\s*('+escNum+')\\s*[/÷]\\s*('+escNum+')\\s*=\\s*('+escNum+')\\s*м/м\\.?$','iu'));
    const ctx=parkContext.filter(z=>i-z.index<=6).slice(-1)[0];
    if(mult&&ctx){const a=num(mult[1]),b=num(mult[2]),d=num(mult[3]),n=num(mult[4]);if(a&&b&&d?.value===1000&&n){push(ctx.key,raw,page,i+1,n,'м/м',{contextLine:ctx.index+1,contextQuote:ctx.raw,formula:{base:a.value,rate:b.value,divisor:d.value,kind:'resident',commutative:true}});handled=true;}}
   }
   if(/Потребность расчетного населения в местах для (?:постоянного|временного) хранения/iu.test(raw))parkContext.push({index:i,raw,key:/для постоянного хранения/iu.test(raw)?'longer':'guest'});
   if(!handled&&warnings.length<100&&/^(?:\d+\.?\s*)?(?:площадь (?:земельного участка|отведенного участка|застройки|покрытий|твердых покрытий|озеленения)|коэффициент (?:застройки|плотности застройки)|расчетное число жителей)/iu.test(raw))warnings.push('Стр. '+page+', строка '+(i+1)+': неоднозначная таблица / единица / несколько колонок, проверьте оригинал.');
  }
  if(truncated&&totalLines>25000)break;
 }
 return {candidates,warnings,truncated}
}
const ceil=x=>Math.ceil(x-Math.min(1e-8,Math.abs(x)*Number.EPSILON*4));
function compare(result,selected,context){
 if(!context||context.confirm!==true||!String(context.scope||'').trim())return {status:'need-confirmation',rows:[]};
 if(result.truncated)return {status:'incomplete',rows:[]};
 const ids=new Set(selected),rr=result.candidates.filter(x=>ids.has(x.id));
 if(rr.length!==ids.size)return {status:'invalid',rows:[]};
 const vals={};for(const r of rr){if(vals[r.key])return {status:'conflict',rows:[]};vals[r.key]=r;}
 const rows=[];const get=k=>vals[k]?.value;const known=k=>Number.isFinite(get(k));
 const add=(key,value,sources,printed=null,formula='',extra={})=>{
  const delta=printed?value-printed.value:null,eps=1e-8;
  const half=printed?(0.5*Math.pow(10,-printed.precision)):null;
  const status=printed?Math.abs(delta)<eps?'exact':Math.abs(delta)<=half+eps?'rounding':'difference':'uncompared';
  rows.push({key,value,printed:printed?.value??null,delta,status,formula,sources:[...sources,...(printed?[printed]:[])],...extra});
 };
 if(known('land')&&get('land')>0&&known('footprint')&&get('footprint')<=get('land'))add('kz',100*get('footprint')/get('land'),[vals.land,vals.footprint],vals.kz,'100 × пятно / ЗУ');
 else rows.push({key:'kz',status:'unknown',formula:'Нужны однозначные площадь ЗУ и пятно застройки.'});
 if(known('land')&&get('land')>0&&known('density'))add('kpd',get('density')/get('land'),[vals.land,vals.density],vals.kpd,'Площадь для КПЗ / ЗУ');
 else rows.push({key:'kpd',status:'unknown',formula:'Нужна специальная площадь для КПЗ; площадь квартир не заменяет её.'});
 if(['land','footprint','hard','green'].every(known)&&get('land')>0&&context.nonOverlap===true){
  const balance=get('footprint')+get('hard')+get('green')-get('land'),inputs=['footprint','hard','green','land'].map(k=>vals[k]);const tolerance=inputs.reduce((s,r)=>s+0.5*Math.pow(10,-r.precision),0);
  rows.push({key:'balance',value:balance,status:Math.abs(balance)<1e-8?'exact':Math.abs(balance)<=tolerance+1e-8?'rounding':'difference',formula:'Пятно + покрытия + озеленение − ЗУ',sources:inputs,roundingTolerance:tolerance});
 }else rows.push({key:'balance',status:'unknown',formula:'Нужны четыре суммы одного ЗУ и подтверждение, что покрытия и озеленение не пересекаются и не включают внешние земли.'});
 for(const key of ['longer','guest','public']){
  const r=vals[key];let f=r?.formula;if(f?.commutative&&known('pop')&&get('pop')!==f.base&&get('pop')===f.rate)f={...f,base:f.rate,rate:f.base};
  if(!f){rows.push({key,status:'unknown',formula:'Нужна явно указанная формула потребности в ПЗУ (фактические места не заменяют потребность).'});continue;}
  // Exact formula provenance; no inference of applicable normative rate.
  if(!(f.divisor>0)||f.base<0||f.kind==='resident'&&(!known('pop')||get('pop')!==f.base)){rows.push({key,status:'unknown',formula:'База формулы не подтверждена отдельно или не соответствует численности.'});continue}
  const exact=f.base*f.rate/f.divisor,need=ceil(exact),delta=need-r.value;
  rows.push({key,value:need,printed:r.value,delta,rawValue:exact,status:delta===0?'exact':r.value===Math.round(exact)||r.value===Math.floor(exact)?'rounding-policy':'difference',formula:f.base+' × '+f.rate+' / '+f.divisor+' → округление вверх',sources:f.kind==='resident'?[vals.pop,r]:[r]});
 }
 return {status:'reviewed',scope:String(context.scope).trim(),rows};
}
const titles={balance:'Невязка баланса, м²',kz:'Кз, %',kpd:'КПЗ',longer:'Постоянные места',guest:'Гостевые места',public:'Общественные места'};
const statusLabels={exact:'Совпадает',rounding:'В пределах точности печати','rounding-policy':'Иное правило округления',difference:'Расхождение — проверить методику',uncompared:'Расчёт без опубликованного сравнения',unknown:'Не определено'};
const fmt=x=>Number.isFinite(x)?x.toLocaleString('ru-RU',{maximumFractionDigits:4}):'—';
function render(pages,name){
 const r=parse(pages);if(!r.candidates.length)return '<details class="pzu89"><summary>Проверка арифметики ПЗУ</summary><p>Нет однозначных строк для сверки. Используйте читаемые страницы или текстовые строки с единицами (проверив оригинал).</p></details>';
 return '<details class="pzu89" data-pzu89><summary>Проверка арифметики ПЗУ · '+r.candidates.length+' кандидатов</summary><p>Только предварительная сверка. Ничего не записывается в проект. Выберите по одному значению каждого показателя из оригинала одного участка. Не переносите сюда пределы ГПЗУ.</p><p><small>'+H(name)+'</small></p><label>Объект / участок для сравнения <input data-pzu89-scope maxlength="150" placeholder="Например, дом 1"></label><ul class="i781list" style="max-height:23rem;overflow:auto">'+r.candidates.map(c=>'<li><label><input type="checkbox" data-pzu89-row="'+H(JSON.stringify(c))+'"> <b>'+H(fields[c.key][0])+'</b> · '+H(fmt(c.value)+' '+c.unit)+(c.ambiguousColumn?' · столбец '+c.column+' (уточнить назначение)':'')+'</label><small>Стр. '+c.page+', строка '+c.line+'</small><details><summary>Оригинал</summary>'+H(c.raw)+(c.contextQuote?'<p>'+H('Контекст: стр. '+c.page+', строка '+c.contextLine+' · '+c.contextQuote)+'</p>':'')+'</details></li>').join('')+'</ul><label><input type="checkbox" data-pzu89-overlap> Пятно, покрытия и озеленение — полные непересекающиеся площади одного ЗУ (без внешних земель).</label><br><label><input type="checkbox" data-pzu89-confirm> Подтверждаю по оригиналу выбранные значения, единицы, объект и методику.</label><br><button type="button" data-pzu89-run '+(r.truncated?'disabled':'')+'>Сверить арифметику</button><div data-pzu89-output role="status" aria-live="polite"></div>'+(r.warnings.length?'<details><summary>Требуется вручную уточнить · '+r.warnings.length+'</summary><ul>'+r.warnings.map(x=>'<li>'+H(x)+'</li>').join('')+'</ul></details>':'')+(r.truncated?'<p>Лимит чтения достигнут, разделите выбранные страницы.</p>':'')+'</details>';
}
function attach(doc){
 if(!doc||doc.__pzu89Attached)return;doc.__pzu89Attached=true;
 doc.addEventListener('click',ev=>{
  const b=ev.target.closest?.('[data-pzu89-run]');if(!b)return;
  const el=b.closest('[data-pzu89]'),out=el.querySelector('[data-pzu89-output]'),cs=Array.from(el.querySelectorAll('[data-pzu89-row]')).filter(x=>x.checked).map(x=>JSON.parse(x.dataset.pzu89Row));
  const result=compare({candidates:cs},cs.map(c=>c.id),{confirm:el.querySelector('[data-pzu89-confirm]').checked,scope:el.querySelector('[data-pzu89-scope]').value,nonOverlap:el.querySelector('[data-pzu89-overlap]').checked});
  if(result.status!=='reviewed'){out.textContent=result.status==='conflict'?'Выбрано несколько значений одного показателя. Оставьте одно для выбранного участка.':'Укажите объект и подтвердите выбранные строки.';return;}
  out.innerHTML='<p><b>'+H(result.scope)+'</b>: арифметическая сверка, не нормативное заключение.</p><ul class="i781list">'+result.rows.map(x=>'<li><b>'+H(titles[x.key])+'</b> · '+H(statusLabels[x.status]||x.status)+'<div>'+H(fmt(x.value)+(x.printed!=null?' / в ПЗУ '+fmt(x.printed)+' / Δ '+fmt(x.delta):''))+'</div><small>'+H(x.formula)+'</small>'+(x.sources?.length?'<details><summary>Источники</summary>'+x.sources.map(s=>'<p>'+H('Стр. '+s.page+', строка '+s.line+' · '+s.raw+(s.contextQuote?' · Контекст: строка '+s.contextLine+' '+s.contextQuote:''))+'</p>').join('')+'</details>':'')+'</li>').join('')+'</ul>';
 });
 // Subsequent candidate or confirmation edits invalidate earlier result.
 doc.addEventListener('change',ev=>{const el=ev.target.closest?.('[data-pzu89]');if(el){const out=el.querySelector('[data-pzu89-output]');if(out)out.textContent='Выбор изменён. Выполните сверку заново.';}});
}
const api={fields,parse,compare,render,attach};
if(typeof module!=='undefined')module.exports=api;else{root.Pzu89=api;attach(root.document);}
})(typeof globalThis!=='undefined'?globalThis:this);
