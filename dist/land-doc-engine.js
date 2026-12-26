(function(root){
'use strict';
const kinds=['gpzu','pzz','egrn','other'];
const fields={
 cad:'Кадастровые номера',land:'Площадь ЗУ, м²',address:'Адрес / ориентир',zone:'Территориальная зона',vriText:'ВРИ (текст, не подтверждение допустимости МКД)',
 minArea:'Минимальная площадь ЗУ, м²',maxArea:'Максимальная площадь ЗУ, м²',maxKz:'Максимальный процент застройки, %',
 maxKpd:'Предельный коэффициент плотности застройки',maxHeight:'Предельная высота, м',maxFloors:'Предельное количество этажей',
 offsetsText:'Отступы (текст, геометрия отдельно)',zonesText:'ЗОУИТ (текст, геометрия отдельно)',redLines:'Красные линии (текст)',heritage:'ОКН / охранные ограничения (текст)',
 regStatus:'Градостроительный регламент',floorTable:'Кз / КПЗ по этажности',
 gpzu:'Реквизиты ГПЗУ',pzz:'Реквизиты ПЗЗ',egrn:'Реквизиты ЕГРН'
};
const num=String.raw`(\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:[,.]\d+)?|\d+(?:[,.]\d+)?)`;
const areaUnit=String.raw`(м\s*(?:²|2|\^2)|кв\.?\s*м\.?|га|гектар(?:а|ов)?)`;
const separator=String.raw`\s*(?:[:=—–-]\s*)?(?:не\s+более\s+|не\s+менее\s+|до\s+)?`;
const rules=[
 ['land',String.raw`(?:^|[;])\s*(?:площадь\s+(?:земельного\s+участка|зу)(?:\s+по\s+егрн)?|площадь)\s*(?:,?\s*(?:м²|м2|кв\.?\s*м\.?|га))?`,'area'],
 ['minArea',String.raw`(?:минимальн\w*|наименьш\w*)\s+площад\w*\s+(?:земельн\w*\s+участ\w*|зу)`,'area'],
 ['maxArea',String.raw`(?:максимальн\w*|наибольш\w*)\s+площад\w*\s+(?:земельн\w*\s+участ\w*|зу)`,'area'],
 ['maxKz',String.raw`(?:максимальн\w*|предельн\w*)\s+(?:процент\s+застройки|плотность\s+застройки\s+в\s+процентах)(?:\s+в\s+границах\s+земельного\s+участка)?`,'percent'],
 ['maxKpd',String.raw`(?:максимальн\w*|предельн\w*)\s+(?:коэффициент\s+плотности\s+застройки|кпз)`,'coef'],
 ['maxHeight',String.raw`(?:максимальн\w*|предельн\w*)\s+высот\w*(?:\s+(?:зданий,\s*строений,\s*сооружений|объектов\s+капитального\s+строительства|зданий|объектов|строений|застройки))?`,'meter'],
 ['maxFloors',String.raw`(?:максимальн\w*|предельн\w*)\s+(?:количество\s+(?:надземных\s+)?этажей|этажность)`,'floors']
];
// JS \w is ASCII even with /u; replace the inflection glyph with explicit Cyrillic/Latin.
const compile=x=>x.split('\\w').join('[а-яёa-z0-9_]');
const pretty=x=>String(x??'').replace(/[\u00a0\u202f]/g,' ').replace(/\s+/g,' ').trim();
const numeric=x=>Number(String(x).replace(/\s/g,'').replace(',','.'));
const cadastral=/\b\d{2}:\d{2}:\d{1,12}:\d{1,12}\b/g;
function cadastralList(x){return String(x??'').trim().split(/[;,\s]+/).filter(Boolean);}
function validCad(x){return !String(x??'').trim()||cadastralList(x).every(a=>/^\d{2}:\d{2}:\d{1,12}:\d{1,12}$/.test(a))}
// Explicit issue date, never filename, upload date or application date.
function calendarDate(v){
 const m=/^(\d{2})[.]([0-9]{2})[.]([0-9]{4})$/.exec(v)||/^(\d{4})-([0-9]{2})-([0-9]{2})$/.exec(v);
 if(!m)return null;const iso=m[1].length===4?m[1]+'-'+m[2]+'-'+m[3]:m[3]+'-'+m[2]+'-'+m[1];
 return Number.isFinite(Date.parse(iso))&&new Date(iso).toISOString().slice(0,10)===iso?iso:null;
}
function gpzuAge(ref,today=new Date().toISOString().slice(0,10)){
 const dates=[...new Set((String(ref??'').match(/(?:\b\d{2}\.\d{2}\.\d{4}\b|\b\d{4}-\d{2}-\d{2}\b)/g)||[]).map(calendarDate))];
 if(dates.length!==1||!dates[0]||!calendarDate(today))return {status:'unknown',issued:null,standardUntil:null,message:'Дата выдачи ГПЗУ не определена однозначно. Сверьте её с оригиналом.'};
 const issued=dates[0],parts=issued.split('-').map(Number),year=parts[0]+3;
 const day=Math.min(parts[2],new Date(Date.UTC(year,parts[1],0)).getUTCDate());
 const standardUntil=String(year)+'-'+String(parts[1]).padStart(2,'0')+'-'+String(day).padStart(2,'0');
 if(issued>today)return {status:'future',issued,standardUntil,message:'Дата выдачи ГПЗУ позже даты оценки. Проверьте документ и дату устройства.'};
 if(today>standardUntil)return {status:'review',issued,standardUntil,message:'Базовый трёхлетний срок использования сведений ГПЗУ прошёл ('+standardUntil+'). Сверьте применимость и возможные специальные продления; для нового решения запросите актуальный ГПЗУ.'};
 return {status:'within',issued,standardUntil,message:'Дата выдачи находится в базовом трёхлетнем периоде до '+standardUntil+'. Применимость документа и специальные условия требуют сверки.'};
}
function normPage(p){return typeof p==='string'?p:String(p?.text??'')}
function textLayerUsable(s){
 const t=String(s||''),c=(t.match(/[а-яё]/gi)||[]).length,l=(t.match(/[a-z]/gi)||[]).length;
 return t.replace(/\s/g,'').length>=20&&c>=12&&c/Math.max(1,c+l)>=.82;
}
const NOT_SET='Градостроительный регламент не установлен';
function floorLimits(x){
 const list=String(x??'').match(/^\d{1,3} эт\.: Кз \d+(?:\.\d+)?%, КПЗ \d+(?:\.\d+)?(?:; \d{1,3} эт\.: Кз \d+(?:\.\d+)?%, КПЗ \d+(?:\.\d+)?)*$/u);
 if(!list)return [];
 const rows=[...list[0].matchAll(/(\d+) эт\.: Кз (\d+(?:\.\d+)?)%, КПЗ (\d+(?:\.\d+)?)/gu)].map(m=>({floor:+m[1],kz:+m[2],kpd:+m[3]}));
 return rows.length<=30&&rows.every((r,i)=>r.floor>0&&r.floor<=200&&r.kz>0&&r.kz<=100&&r.kpd>0&&r.kpd<=100&&(!i||r.floor>rows[i-1].floor))?rows:[];
}
const tableHead=(v,k,lines)=>{
 if(!/^(?:\d+(?:\.\d+){1,5}\.?\s+|№|Этажность)/iu.test(v))return false;
 const b=lines.slice(k,k+8).join(' ');
 return /Этажность/iu.test(b)&&/Коэффициент застройки/iu.test(b)&&/Коэффициент плотности застройки/iu.test(b)&&/\(Кз\)/iu.test(b)&&/\(Кпз\)/iu.test(b);
};
const rowPattern=/^(\d{1,2})\s+(\d{1,3})\s+((?:\d{1,3}(?:[,.]\d{1,4})?\s*%)|(?:[01][,.]\d{1,4}))\s+(\d{1,2}(?:[,.]\d{1,4})?)$/u;
const closeTable=/^(?:При строительстве|В случае|Примечани[ея]|\d+\.\d+\.\d+\.)(?!\s*Максимальн\w* коэффициент застройки)/iu;
function table43(pages){
 const results=[],warnings=[];
 let t=null;
 function finish(end){
  if(!t)return;
  if(end&&!t.bad&&t.rows.length>=2){const value=t.rows.map(r=>r.floor+' эт.: Кз '+r.kz+'%, КПЗ '+r.kpd).join('; ');
   if(floorLimits(value).length)results.push({value,rows:t.rows});
   else warnings.push('Стр. '+t.start+': значения или порядок этажей в таблице не прошли проверку.');
  }else warnings.push('Стр. '+t.start+': таблица Кз / КПЗ неполная или неоднозначная. Коэффициенты не подставлены.');
  t=null;
 }
 for(const [i,p] of pages.slice(0,250).entries()){
  const page=p?.page??i+1, raw=p?.layout||normPage(p);
  if(p?.ocr||!raw.trim()){if(t)finish(false);continue}
  const ls=raw.split('\n').map(pretty).filter(Boolean);
  const positions=Array.isArray(p?.tableLayout)?p.tableLayout:null;
  const rowCenter=c=>c.x+c.w/2;
  const anchor=(pat,y)=>positions?.filter(r=>r.y>y&&r.y-y<105).flatMap(r=>r.cells).find(c=>pat.test(c.text));

  if(t&&(page!==t.last+1||page-t.start>7))finish(false);
  const hdr=ls.findIndex(tableHead);
  let from=0;
  if(hdr>=0){
   if(t&&t.last===page-1&&t.rows.length) t.last=page;
   else {if(t)finish(false);t={start:page,last:page,rows:[],bad:false};}
   // Do not infer the meaning of swapped or unidentified columns.
   const check=ls.slice(hdr+1,hdr+8).join(' ');
   if(check.search(/\(Кз\)/iu)>check.search(/\(Кпз\)/iu)&&check.includes('(Кз)'))t.bad=true;
   if(positions)t.needAnchor=true;
   from=hdr+1;
  }
  if(!t)continue;
  const before=t.rows.length;t.last=page;
  for(const [j,line] of ls.slice(from).entries()){
   const m=line.match(rowPattern);
   if(m){
    const percent=m[3].includes('%'), f=numeric(m[3].replace('%','')), kz=percent?f:Math.round(f*1e6)/1e4;
    const r={seq:+m[1],floor:+m[2],kz,kpd:numeric(m[4]),page,line,percent};
    if(positions){
     const pr=positions.find(q=>q.cells.map(c=>c.text).join(' ')===line);
     if(!pr)t.bad=true;
     else {
      r.y=pr.y;
      if(pr.cells.length!==4)t.bad=true;
      else {
       const xs=pr.cells.map(rowCenter);
       if(t.needAnchor){
        const headers=[anchor(/^(?:№(?: п\/п)?|п\/п)$/iu,pr.y),anchor(/^Этажность$/iu,pr.y),anchor(/^(?!.*Кпз).{0,55}\(Кз\)(?:,?\s*%)?$/iu,pr.y),anchor(/^(?!.*Кз).{0,55}\(Кпз\)$/iu,pr.y)];
        const bound=[-Infinity,...xs.slice(0,-1).map((x,i)=>(x+xs[i+1])/2),Infinity];
        if(!headers.every((c,i)=>c&&rowCenter(c)>bound[i]&&rowCenter(c)<bound[i+1]))t.bad=true;
        r.headerY=positions.filter(q=>q.cells.some(c=>headers.includes(c))).reduce((hi,q)=>Math.max(hi,q.y),r.y);
        t.cols=xs;t.needAnchor=false;
       }
       if(t.cols&&xs.some((x,i)=>Math.abs(x-t.cols[i])>19))t.bad=true;
      }
     }
    }
    const prior=t.rows.at(-1);
    if(prior?.line===line&&prior.page===page)continue;
    if(r.seq!==t.rows.length+1||prior&&r.floor<=prior.floor||r.kz<=0||r.kz>100||r.kpd<=0||prior&&prior.percent!==r.percent)t.bad=true;
    t.rows.push(r);
   }else if(t.rows.length&&closeTable.test(line)){finish(true);break}
   else if(/^\d{1,2}\s+\d{1,3}\s+\S+/.test(line)&&!/^\d{2} \d{2} \d{4}/.test(line)){t.bad=true;}
  }
  if(t&&t.rows.length===before&&page>t.start)finish(false);
 }
 if(t)finish(false);
 return {results,warnings};
}

// OCR evidence is always preliminary and is never a map/CRS source.
// Only explicit, same-page headers and complete rows are proposed.
function scanEvidence(p){
 if(!p?.ocr)return {tables:[],coordinates:[],coordinateFragments:[],warnings:[]};
 const page=p.page||1,raw=normPage(p),ls=raw.split('\n').map(pretty).filter(Boolean);
 const warnings=[],tables=[],coordinates=[],coordinateFragments=[];
 const hdr=ls.findIndex(tableHead);
 if(hdr>=0){
  const head=ls.slice(hdr,hdr+8).join(' '),kz=head.search(/\(Кз\)/iu),kpz=head.search(/\(Кпз\)/iu);
  // A decimal share is accepted only when the header explicitly says shares.
  // OCR table rows with missing units, broken order, or no end marker remain blocked.
  const explicitShare=/(?:дол[яиею]|долях)\s*(?:единиц[ыа])?/iu.test(head);
  const explicitPercent=kz>=0&&kpz>kz&&/\(Кз\)\s*[,;]?\s*%/iu.test(head.slice(kz,kpz));
  const originals=new Map();
  // Only an explicit unit under this specific Кз column can supply %.
  // Never reinterpret a fractional row (it may be a share, not a percent).
  const normalized=explicitPercent?ls.map((line,i)=>{
   if(i<=hdr)return line;
   const m=/^(\d{1,2})\s+(\d{1,3})\s+(\d{1,3}(?:[,.]\d{1,4})?)\s+(\d{1,2}(?:[,.]\d{1,4})?)$/u.exec(line);
   if(!m||numeric(m[3])<1||numeric(m[3])>100)return line;
   const val=m[1]+' '+m[2]+' '+m[3]+'% '+m[4];originals.set(val,line);return val;
  }).join('\n'):raw;
  const candidate=kz>=0&&kpz>kz?table43([{page,text:normalized}]):{results:[]};
  for(const t of candidate.results)for(const r of t.rows)if(originals.has(r.line)){r.line=originals.get(r.line);r.unitFromHeader=true;}
  for(const t of candidate.results){
   if(t.rows.every(r=>r.percent)||explicitShare&&t.rows.every(r=>!r.percent))tables.push(t);
   else warnings.push('Стр. '+page+': OCR · единицы Кз не видны явно. Таблица не предлагается; сверить оригинал.');
  }
  if(!candidate.results.length)warnings.push('Стр. '+page+': OCR · таблица Кз / КПЗ не прочитана полностью, проверить столбцы и продолжение.');
 }
 // Spatially explicit X/Y header, not a generic pair of decimal numbers.
 // Decimal thousands separators are allowed only as groups of three digits.
 const axis=/^(?:[№N]\s*(?:п[/.]п|точки)?\s*)?(?:[XХYУ]\s*(?:[,;| ]*\(?м\)?)?\s*[,;| ]*){2}$/iu;
 const token='([+-]?(?:\\d{1,3}(?:[ \\u00a0]\\d{3})+|\\d+)[,.]\\d{1,8})';
 const pair=new RegExp('^(\\d{1,8})\\s+'+token+'\\s+'+token+'$','u');
 const normalAxis=x=>/[XХ]/iu.test(x)?'X':'Y';
 for(let h=0;h<ls.length;h++){
  let header=ls[h].replace(/([XХ])(?:[XХ])(?=\s)/iu,'$1').replace(/([YУ])(?:[YУ])(?=\s|$)/iu,'$1'),offset=1;
  if(!axis.test(header)&&/^[XХYУ]\s*(?:\(?м\)?)?$/iu.test(header)&&/^[XХYУ]\s*(?:\(?м\)?)?$/iu.test(ls[h+1]||'')){header+=' '+ls[h+1];offset=2;}
  if(!axis.test(header)||!/координат/iu.test(ls.slice(Math.max(0,h-8),h).join(' ')))continue;
  const order=[...header.matchAll(/[XХYУ]/giu)].map(m=>normalAxis(m[0]));if(order.length!==2||order[0]===order[1])continue;
  const rows=[];let bad=false,end=false;
  for(let j=h+offset;j<ls.length&&rows.length<201;j++){
   const m=pair.exec(ls[j])||/^(\d{1,8})\s+([+-]?\d+(?:[,.]\d{1,8})?)\s+([+-]?\d+(?:[,.]\d{1,8})?)$/u.exec(ls[j]);
   if(!m){if(/^(?:\d+|[ИОЗ])\s+.*\d+[,.]\d+/u.test(ls[j])){bad=true;continue;}if(/^\d/.test(ls[j]))bad=true;end=/^(?:Кадастровый номер|Площадь земельного|Информация о|Реквизиты проекта|Примечани[ея]|Описание границ|Конец таблицы)/iu.test(ls[j]);break;}
   const x=m[order[0]==='X'?2:3],y=m[order[0]==='Y'?2:3],prev=rows.at(-1),first=rows[0];
   if(rows.some(r=>r.id===m[1])&&!(first&&m[1]===first.id&&numeric(x)===numeric(first.x)&&numeric(y)===numeric(first.y)))bad=true;
   if(prev&&prev.id!==m[1]&&+m[1]!==+prev.id+1&&m[1]!==first?.id)bad=true;
   rows.push({id:m[1],x,y,line:ls[j]});
  }
  const first=rows[0],last=rows.at(-1),closed=rows.length>=4&&first.id===last.id&&numeric(first.x)===numeric(last.x)&&numeric(first.y)===numeric(last.y);
  const unique=new Set(rows.map(r=>numeric(r.x)+'|'+numeric(r.y))).size;
  const units=(header.match(/м/giu)||[]).length===2?'м (как в шапке)':'не определены';
  const record={page,heading:ls.slice(Math.max(0,h-8),h).join(' ')+' '+header,rows,axisOrder:order.join('/'),unit:units,confidence:Number.isFinite(p.confidence)?p.confidence:null,reviewOnly:true,complete:!bad&&unique>=3&&rows.length<=200&&(closed||end),closed};
  if(record.complete)coordinates.push(record);
  else if(rows.length){coordinateFragments.push(record);warnings.push('Стр. '+page+': OCR · координатная таблица неполная или неоднозначна; не строить контур.');}
 }
 if(/координат/iu.test(raw)&&!coordinates.length)warnings.push('Стр. '+page+': OCR · координаты не выделены в полную однозначную таблицу X/Y. Проверить СК вручную.');
 return {tables,coordinates,coordinateFragments,warnings};
}

function explicitLimitsEvidence(pages){
 const results=[];
 const labels=[['maxKz',/^(?:максимальный|предельный)\s+(?:процент|коэффициент)\s+(?:новой\s+проектируемой\s+)?застройки/iu],['maxKpd',/^(?:максимальный|предельный)\s+коэффициент\s+плотности\s+застройки/iu],['maxFloors',/^предельн[а-яё]*\s+(?:этажность|количество\s+надземных\s+этажей)/iu],['maxHeight',/^предельн[а-яё]*\s+высот[а-яё]*/iu],['minArea',/^минимальн[а-яё]*\s+площад[а-яё]*\s+(?:земельного участка|ЗУ)/iu],['maxArea',/^максимальн[а-яё]*\s+площад[а-яё]*\s+(?:земельного участка|ЗУ)/iu]];
 for(const [i,p] of pages.slice(0,250).entries()){
  if(!p?.ocr)continue;const lines=normPage(p).split('\n').map(pretty).filter(Boolean);
  for(const [j,l] of lines.entries())for(const [key,pat] of labels){
   const original=lines.slice(j,j+5).join(' '),span=original.replace(/^(Максимальный процент)\s*\|\s*[-—–]\s+(?=застройки\s)/iu,'$1 '),match=pat.exec(span);if(!match)continue;
   const tail=span.slice(match[0].length).replace(/^\s+в\s+границах\s+земельного\s+участка/iu,'').trim(),next=lines[j+1]||'',isNot=/^[-—–:= ]*не\s+(?:установлен[а-яё]*|устанавлива[а-яё]*|нормиру[а-яё]*|определ[её]н[а-яё]*)(?:\s*<\*>)?(?:[.;]|$)/iu;
   if(isNot.test(tail)||!tail&&isNot.test(next))results.push({key,status:'not-set',page:p.page||i+1,quote:original.slice(0,550),reviewOnly:true,ocr:true,confidence:p.confidence??null});
  }
 }
 return results;
}
function subjectCadRows(lines,page,ocr){
 const out=[];if(page>2)return out;
 const explicit=/^\s*(?:\d{1,2}[.)]\s*)?Кадастровый номер(?:\s*[—–-])?\s+земельного участка(?:\s*\(при наличии\))?(?:\s*[:=—–-])?(?=\s|$)/iu;
 const bad=/смежн|соседн|прилегающ|иных\s+участ|других\s+участ|проект[а-яё]*\s+межевания|планируем[а-яё]*\s+размещения/iu;
 let otherSection=false;
 for(let k=0;k<lines.length;k++){
  const line=lines[k];
  if(/^(?:Информация о границах зоны планируемого размещения|(?:Перечень|Сведения о|Информация о)\s+(?:смежных|соседних|прилегающих)\s+(?:земельных\s+)?участках|Реквизиты проекта межевания территории)/iu.test(line))otherSection=true;
  const head=explicit.exec(line)||(!ocr&&page===1?/^Кадастровый номер\s*[:=—–-]/iu.exec(line):null);if(!head||bad.test(line)||otherSection)continue;
  const parts=[line];let rest=line.slice(head[0].length).trim();
  // The official GPZU form may carry a long printed qualification. Only
  // match that exact clause and a sole following cadastral value, not any
  // broad nearby series of numbers or cadastral references.
  if(/^или в случаях[,.]?$/iu.test(rest)||/^или в случае,? предусмотренном ч\.\s*1[.,]1$/iu.test(rest)){
   const continuation=lines.slice(k+1,k+7);
   const end=continuation.findIndex(v=>/земельных участков на кадастровом (?:плане|илане) территории[.]?$/iu.test(v));
   if(end>=2){
    const preamble=continuation.slice(0,end+1).join(' ');
    const fixedStart=/^(?:предусмотренных частями 1[.,]1 и 1[.,]2 статьи|ст\.)\s*57[.,]3 Г\s?радостроительного кодекса Российской Федерации,? условный номер образуемого земельного участка/iu;
    if(fixedStart.test(preamble)&&!preamble.match(cadastral)&&!/Площадь земельного участка|Информация о расположенных|смежн|соседн|прилегающ|иных\s+участ|других\s+участ/iu.test(preamble)){
     for(const v of lines.slice(k+end+2,k+end+4)){
      const id=v.replace(/\s*:\s*/g,':');if(!/^\d{2}:\d{2}:\d{1,12}:\d{1,12}$/u.test(id))break;
      out.push({value:id,quote:(line+' '+preamble+' '+v).slice(0,550)});
     }
    }
   }
   continue;
  }
  // Only the single immediate value row (possibly a wrapped label). Never
  // scan forward across another field or infer digits from a filename.
  let nextIndex=k+1;
  if((!rest||/^\(при наличии\)[: ]*$/iu.test(rest))&&/^\(при наличии\)[: ]*$/iu.test(lines[nextIndex]||'')){parts.push(lines[nextIndex++]);rest='';}
  if((!rest||/^\(при наличии\)[: ]*$/iu.test(rest))&&lines[nextIndex]&&!bad.test(lines[nextIndex])&&/^\d{2}\s*:/u.test(lines[nextIndex])){rest=lines[nextIndex];parts.push(rest);}
  if(ocr)rest=rest.replace(/\s*:\s*/g,':');
  const ids=[...new Set(rest.match(cadastral)||[])];
  if(ids.length&&ids.every(id=>rest.includes(id))&&!bad.test(rest))for(const id of ids)out.push({value:id,quote:parts.join(' ')});
 }
 return out;
}
function subjectIds(pages){
 if(!Array.isArray(pages))return [];
 const ids=[];
 for(const [i,p] of pages.slice(0,250).entries()){
  const page=p?.page??i+1;if(page>2)continue;
  const lines=String(p?.layout||normPage(p)).split('\n').map(pretty).filter(Boolean);
  ids.push(...subjectCadRows(lines,page,!!p?.ocr).map(r=>r.value));
  if(p?.ocr&&Array.isArray(p.ocrVariants))for(const v of p.ocrVariants.slice(0,4))if(typeof v?.text==='string'&&v.text.length<=150000)
   ids.push(...subjectCadRows(v.text.split('\n').map(pretty).filter(Boolean),page,true).map(r=>r.value));
 }
 return [...new Set(ids)];
}

// Actual parcel area is not a min/max regulatory field. Preserve every literal
// alternative from a single row; a relational sign, missing/conflicting unit,
// unknown tail or more than one printed value never becomes an exact area.
const landLabel=/^(?:\s*\d{1,2}[.)]\s*)?площадь(?:\s+(?:земельного участка|зу)(?:\s+по\s+егрн)?(?=\s|[,;:=(—–-]|$)|(?=\s*[,;:=(—–-]|\s+(?:м\s*(?:²|2|\^2)|га|кв\.|\d)|\s*$))/iu;
const normalizeAreaUnit=v=>/^(?:га|гектар)/iu.test(v||'')?'га':v?'м²':'';
function landAreaReading(line,next='',ocr=false){
 // Superscript 2 is sometimes lost during OCR. "м" is explicitly only a
 // possible square-metre reading, never an automatically accepted unit.
 const head=landLabel.exec(line);if(!head)return null;
 let body=line.slice(head[0].length).trim(),quote=line;
 const au=areaUnit, prefix=new RegExp('^\\s*[,(/]?\\s*'+au+'\\s*\\)?(?:\\s*[:=;])?','iu');
 let h=prefix.exec(body),pre=h?normalizeAreaUnit(h[1]):'';
 if(h)body=body.slice(h[0].length).trim();
 const explicitDelimiter=/[:=;]/u.test(h?.[0]||'')||/^[:=;]/u.test(body);
 body=body.replace(/^[:=;]\s*/u,'');
 // A spaced dash immediately after the heading may separate the value. After
 // an explicit separator (:, =, ;) it is a sign, not a second delimiter.
 if(!explicitDelimiter)body=body.replace(/^[—–-]\s+/u,'');
 if(!body&&next&&/^(?:не\s+(?:более|менее)|до|от|[+−–-]?\s*\d)/iu.test(next)){body=next;quote=line+' '+next;}
 if(!body)return null;
 // A signed or uncertain measurement is not a parcel-area candidate at all.
 // Keep its literal evidence in the warning; never present it as a numeric choice.
 if(/^[+−–—-]\s*\d/u.test(body)||/±/u.test(body))return {quote,rows:[],reasons:['не точная площадь: знак или погрешность ('+body.slice(0,160)+')'],blocked:true};
 const oper=/^(не\s+более|не\s+менее|до|от|свыше|более|менее|около|≈|~|[<>≤≥]|[+−–-])\s*/iu.exec(body);
 if(oper)body=body.slice(oper[0].length);
 const rx=new RegExp(num+'\\s*(?:'+au+')?','giu');
 const vals=[],parts=[];
 let m;while((m=rx.exec(body))&&vals.length<16){
  const n=numeric(m[1]);let unit=normalizeAreaUnit(m[2]),before=body.slice(0,m.index),after=body.slice(rx.lastIndex);
  // Mark an apparent OCR metre unit explicitly; do not infer m² from other words.
  let suspected=false;if(ocr&&!unit&&!pre&&/^\s*[мm](?:[?°*])?\s*[.;|]*$/iu.test(after)){unit='м²';suspected=true;}
  vals.push({n,unit,suspected,matched:m[0],at:m.index,end:rx.lastIndex,negative:!!oper&&/^[−–-]$/.test(oper[1])&&vals.length===0});
  parts.push(m[0]);
 }
 if(!vals.length)return null;
 const first=vals[0],pureTail=body.slice(first.end).trim().replace(/[.;|]+$/u,'').trim();
 const onlyOcrMeter=first.suspected&&/^[мm](?:[?°*])?$/iu.test(pureTail);
 const operator=oper?.[1]||(/±/.test(body)?'±':vals.length>1&&/[—–-]/.test(body)?'диапазон':vals.length>1?'альтернативы':'=');
 const conflictUnit=vals.some(v=>pre&&v.unit&&pre!==v.unit);
 const units=[...new Set([pre,...vals.map(v=>v.unit)].filter(Boolean))];
 // Reject unknown extra material even if a number happened to be readable.
 const reasons=[];
 if(oper||/±/.test(body))reasons.push('не точная площадь: оператор '+operator);
 if(vals.length>1)reasons.push('несколько чисел/столбцов или границы диапазона');
 if(conflictUnit)reasons.push('противоречат единицы '+units.join(' / '));
 if(!pre&&!first.unit&&!first.suspected&&units.length!==1)reasons.push('единица площади не установлена');
 if(first.at!==0||pureTail&&!onlyOcrMeter&&vals.length===1)reasons.push('неоднозначное продолжение строки');
 if(first.suspected)reasons.push('OCR: печатная степень ² не прочитана; возможные м², сверить изображение');
 if(!Number.isFinite(first.n)||first.n<=0||first.negative)reasons.push('значение площади недопустимо');
 // Uncertain OCR metre candidate remains manually reviewable (never selected
 // by default); all other unsafe syntax is an evidence-only row.
 const blocked=reasons.some(x=>!x.startsWith('OCR:'));
 const rows=[];
 vals.forEach((v,i)=>{
  if(operator==='±'&&i>0)return;
  const sharedUnit=!pre&&units.length===1?units[0]:'';
  const choices=conflictUnit?[...new Set([pre,v.unit].filter(Boolean))]:[v.unit||pre||sharedUnit];
  for(const u of choices){
   const value=(v.negative?-v.n:v.n)*(u==='га'?10000:1);
   if(!Number.isFinite(value)||Math.abs(value)>1e10)continue;
   rows.push({value,sourceValue:v.negative?-v.n:v.n,sourceUnit:v.suspected?body.slice(v.end).trim()+' (OCR, возможные м²)':u||'не определена',uncertainty:operator==='±'?vals[1]?.n:undefined,column:i+1,operator,reviewOnly:reasons.length>0,blockedReason:blocked?reasons.join('; '):null,reviewReason:reasons.join('; ')||null});
  }
 });
 return {quote,rows,reasons,blocked};
}
// Scalar coefficients are unsafe when the source qualifies application for
// another use, a special condition/exception or an invalidated clause.
// Look at physical lines, including a heading and following footnote even
// across a page boundary. An explicit general/regulatory heading resets it.
const limitUse=/\b(?:отмен[а-яё]*|утратил[а-яё]*\s+силу|не\s+действует|аннулирован[а-яё]*|исключ[а-яё]*|допускается)\b|(?:^|[^а-яё])(?:только\s+для|при\s+(?:размещении|условии|строительстве)|для\s+(?:административн[а-яё]*|общественн[а-яё]*|нежил[а-яё]*|производственн[а-яё]*|коммерческ[а-яё]*|объект[а-яё]*\s+(?:инженерн[а-яё]*|социальн[а-яё]*|образовательн[а-яё]*|специальн[а-яё]*)|школ[а-яё]*|детск[а-яё]*|доминант[а-яё]*))(?=$|[^а-яё])/iu;
// JS \b is ASCII-only; explicit Cyrillic edges for status words.
const limitCancelled=/(?:^|[^а-яё])(?:отмен[а-яё]*|утратил[а-яё]*\s+силу|не\s+действует|аннулирован[а-яё]*)(?=$|[^а-яё])/iu;
const limitSpecial=/(?:^|[^а-яё])(?:исключени[а-яё]*|допускается)(?=$|[^а-яё])/iu;
const scalarLimitKeys=new Set(['minArea','maxArea','maxKz','maxKpd','maxHeight','maxFloors']);
function guardLimitContext(rows,pages,warnings){
 const physical=pages.flatMap((p,i)=>String(p?.layout||normPage(p)).split(/\r?\n/).map((text,j)=>({page:p?.page||i+1,line:j+1,text:pretty(text)})).filter(r=>r.text));
 let restricted=null;
 for(let i=0;i<physical.length;i++){
  const item=physical[i],t=item.text;
  if(/^(?:общие|основные)\s+(?:градостроительные|предельные|нормативные)\s+(?:параметры|показатели|ограничения)|^для\s+(?:жилых зданий|многоквартирных жилых домов)\s*[:.]?$/iu.test(t))restricted=null;
  if(/^(?:для|только для|при(?:\s+размещении)?)(?:\s|$)/iu.test(t)&&!rules.some(([,pat])=>new RegExp(compile(pat),'iu').test(t))&&(limitUse.test(t)||limitSpecial.test(t)||limitCancelled.test(t)))restricted=item;
  for(const r of rows.filter(r=>scalarLimitKeys.has(r.key)&&r.page===item.page&&(r.quote===t||r.quote.startsWith(t+' ')))){
   // A parser may have emitted a reviewed main height exception. Do not
   // turn its isolated reviewed value into a general normative allowance.
   if(r.reviewOnly&&!r.blockedReason&&/Общий предел; исключение для высотных доминант/.test(r.quote))continue;
   const nearby=[...(restricted?[restricted]:[]),item,...physical.slice(i+1,i+4).filter((x,j)=>j===0||/^(?:[*†‡]|\d{1,2}[.)]|примечани[ея]|сноска|только|для|при|отмен|утратил)/iu.test(x.text))];
   const caution=nearby.filter(x=>limitUse.test(x.text)||limitCancelled.test(x.text)||limitSpecial.test(x.text));
   if(!caution.length&&!limitUse.test(r.quote)&&!limitCancelled.test(r.quote)&&!limitSpecial.test(r.quote))continue;
   // The next *separate* scalar field is not a qualifier of this one.
   const related=caution.filter(x=>x===restricted||x===item||!rules.some(([,pat])=>new RegExp(compile(pat),'iu').test(x.text)));
   if(!related.length&&!limitUse.test(r.quote)&&!limitCancelled.test(r.quote)&&!limitSpecial.test(r.quote))continue;
   const context=[...new Map([...related,item].map(x=>[x.page+'|'+x.line,x])).values()];
   r.reviewOnly=true;r.blockedReason='Ограничение с особыми условиями, другим назначением или отменой; применимость к жилью не подтверждена.';
   r.reviewReason=r.blockedReason;r.contextLines=context.map(x=>({page:x.page,line:x.line,text:x.text.slice(0,350)}));
   r.quote=(r.quote+' · Контекст: '+context.map(x=>'стр. '+x.page+', строка '+x.line+': '+x.text).join(' | ')).slice(0,550);
   warnings.push('Стр. '+item.page+', строка '+item.line+': '+r.blockedReason);
  }
 }
 // Duplicate raw/layout representations must not bypass a scope hold.
 for(const r of rows.filter(r=>scalarLimitKeys.has(r.key)&&r.blockedReason)){
  for(const q of rows.filter(q=>q!==r&&q.key===r.key&&q.value===r.value&&q.page===r.page)){
   q.reviewOnly=true;q.blockedReason=r.blockedReason;q.reviewReason=r.reviewReason;
  }
 }
}

function extractCore(pages,source='Документ',kind='other'){
 if(!Array.isArray(pages)||!kinds.includes(kind))throw Error('Неизвестный тип документа');
 const found=[],warnings=[],seen=new Set();let chars=0;
 function add(key,value,page,quote,reviewOnly=false,meta={}){
  if(value===null||value===''||typeof value==='number'&&!Number.isFinite(value))return;
  const o={key,label:fields[key],value,source:String(source).slice(0,200),kind,page,quote:pretty(quote).slice(0,550),reviewOnly,...meta};
  const id=[key,value,page,o.quote].join('|');if(!seen.has(id)&&found.length<400){seen.add(id);found.push(o)}
 }
 for(let i=0;i<Math.min(pages.length,250);i++){
  if(pages[i]?.ocr)warnings.push('Стр. '+(pages[i].page||i+1)+': OCR'+(Number.isFinite(pages[i].confidence)?' · уверенность '+pages[i].confidence+'%':'')+'; обязательная посимвольная сверка с оригиналом.');const raw=normPage(pages[i]),page=typeof pages[i]==='object'&&Number.isInteger(pages[i].page)?pages[i].page:i+1;
  if(!raw.trim()){warnings.push('Стр. '+page+': текст отсутствует или искажён; требуется OCR. Для страниц после 20 разделите файл.');continue}
  chars+=raw.length;if(chars>1500000){warnings.push('Превышен лимит текста 1,5 млн символов. Разделите документ.');break}
  const lines=raw.replace(/\r/g,'').split('\n').map(pretty).filter(Boolean);
  if(kind==='gpzu'){
   // Use spatially ordered rows once, rather than raw + layout duplicates.
   const physical=(pages[i]?.layout||raw).split('\n').map(pretty).filter(Boolean);
   for(const r of subjectCadRows(physical,page,!!pages[i]?.ocr))add('cad',r.value,page,r.quote,!!pages[i]?.ocr);
   if(pages[i]?.ocr&&page<=2){
    const loc=physical.findIndex(l=>/^Местонахождение земельного участка$/iu.test(l));
    if(loc>=0){const block=physical.slice(loc,loc+10),settlement=block.findIndex(l=>/^\(поселение\)$/iu.test(l));
     if(settlement>0){const rawLocation=block[settlement-1],value=rawLocation.replace(/^=\s*/,'').trim();
      if(/^(?:г\s*\.|город\s+)\s*[А-Яа-яЁё-]+[, ]/iu.test(value)&&/(?:ул\s*\.|улица\s+)\s*[А-Яа-яЁё]/iu.test(value)&&!/[,—–-]$/.test(value))add('address',value,page,rawLocation+' (поселение)',true);
     }
    }
   }
   for(let k=0;k<physical.length;k++){
    const block=physical.slice(k,k+4).join(' ');
    const z=/^[З3]емельный участок расположен в (?:территориальной )?зоне\s*(?:[-—–:]\s*)?(.{3,320}?\(([А-ЯЁ]{1,6}[ .-]?\d{0,3})\))(?=\s*[.»,;]|$)/u.exec(block);
    if(z)add('zone',z[1],page,z[0],true);
    // Explicit description followed by a printed zone code. The OCR reading
    // stays verbatim; no replacement of uncertain lookalike characters.
    const zDash=/^[З3]емельный участок расположен в территориальной зоне\s+([а-яё][а-яё ,–-]{3,170}?)\s*[—–-]\s*([А-ЯЁ]{1,6}[- ]?\d{1,3})(?=\s*[.»,;]|$)/u.exec(block);
    if(zDash)add('zone',zDash[1].trim()+' ('+zDash[2]+')',page,zDash[0],true);
    const st=/(?:^|[.!?]\s+|»\s*)(Градостроительный регламент не установлен)(?=\s*[.»,;]|$)/iu.exec(block);
    if(st)add('regStatus',NOT_SET,page,st[1],true);
   }
   // Explicit primary VRI table, not a zone code or an authorization.
   const vh=physical.findIndex(l=>/^Основные виды разреш[её]нного использования(?: земельного участка)?\s*[:.]?$/iu.test(l));
   if(vh>=0){const vr=[],quotes=[];
    const block=physical.slice(vh+1,vh+45),end=block.findIndex(l=>/^(?:Условно разреш[её]нные|Вспомогательные|Предельные|Информация о)/iu.test(l));
    const ls=end<0?block:block.slice(0,end);
    for(const [j,l] of ls.entries()){
     // Exact wrapped words from the left name column, never infer from code.
     const next=ls.slice(j,j+4);
     if(/^2\.6\.?\s*[|]?\s*Многоэтажная жилая застройка \(высотная(?:\s*[|—–-]|$)/iu.test(l)&&/^застройка\)(?:\s|$)/iu.test(next[1]||'')){
      vr.push('2.6 Многоэтажная жилая застройка (высотная застройка)');quotes.push(next.slice(0,2).join(' | '));continue;
     }
     if(/^2\.6\.?\s*[|]?\s*Многоэтажная(?:\s*[|—–-]|$)/iu.test(l)&&/^жилая застройка(?:\s*[|—–-]|$)/iu.test(next[1]||'')&&/^\(высотная(?:\s*[|—–-]|$)/iu.test(next[2]||'')&&/^застройка\)(?:\s|$)/iu.test(next[3]||'')){
      vr.push('2.6 Многоэтажная жилая застройка (высотная застройка)');quotes.push(next.join(' | '));continue;
     }
     if(/^3\.5\.1\.?\s*[|]?\s*Дошкольное,(?:\s|$)/iu.test(l)&&/^начальное и(?:\s|$)/iu.test(next[1]||'')&&/^среднее общее(?:\s|$)/iu.test(next[2]||'')&&/^образование(?:\s|$)/iu.test(next[3]||'')){
      vr.push('3.5.1 Дошкольное, начальное и среднее общее образование');quotes.push(next.join(' | '));continue;
     }
     const m=/^(\d{1,2}(?:\.\d{1,2}){1,3})\s*[|;—–:]?\s+([А-Яа-яЁё][А-Яа-яЁё0-9 ,().-]{5,150})$/u.exec(l);
     if(m){vr.push(m[1]+' '+m[2]);quotes.push(l);}
    }
    if(vr.length)add('vriText',[...new Set(vr)].join('; '),page,'Основные виды разрешенного использования: '+quotes.join(' | '),true);
   }
  }
  for(let j=0;j<lines.length;j++){
   const line=lines[j],next=lines[j+1]||'',span=line+(next?' '+next:'');
   const hasNeighbor=/смежн|соседн|соседнего|прилегающ|иных\s+участ|других\s+участ/i.test(line);
   if(['gpzu','egrn'].includes(kind)&&!hasNeighbor&&!/минимальн|максимальн|предельн|застройк|озеленен|сервитут|част[ьи]\s+участ|ограничен/iu.test(line)){
    const reading=landAreaReading(line,next,!!pages[i]?.ocr);
    if(reading){
     for(const r of reading.rows)add('land',r.value,page,reading.quote,r.reviewOnly,{line:j+1,sourceValue:r.sourceValue,sourceUnit:r.sourceUnit,column:r.column,operator:r.operator,uncertainty:r.uncertainty,...(r.blockedReason?{blockedReason:r.blockedReason}:{}),...(r.reviewReason?{reviewReason:r.reviewReason}:{})});
     if(reading.reasons.length)warnings.push('Стр. '+page+', строка '+(j+1)+': площадь ЗУ — '+reading.reasons.join('; ')+'. Сверить оригинал; '+(reading.blocked?'точная площадь не переносится.':'только предварительный OCR-кандидат.'));
    }
   }

   if(kind!=='gpzu'&&/кадастров(?:ый|ые)\s+номер(?:а)?\s*(?:земельн[а-яё]*\s+участ[а-яё]*|зу)?\s*[:=—–-]/i.test(line)&&!hasNeighbor){
    const value=(line.match(cadastral)||[]).join('; ')||(/^\s*\d{2}:\d{2}:/.test(next)?(next.match(cadastral)||[]).join('; '):'');
    if(value)add('cad',value,page, value.includes(';')||line.includes(value)?line:span)
   }
   for(const [key,pat,type] of rules){
    // Avoid generic area from PZZ tables; actual parcel area only in GPZU/EGRN.
    if(key==='land')continue;
    if(key!=='land'&&kind==='egrn')continue;
    const rx=new RegExp(compile(pat)+separator+num+(type==='area'?'\\s*'+areaUnit:type==='percent'?'\\s*(%|процент(?:ов)?)':type==='meter'?'\\s*(м(?:етр(?:а|ов)?)?)(?![а-яёa-z0-9²])':type==='floors'?'(?:\\s*(?:эт\\.?|этаж(?:а|ей)?|шт\\.?))?':'')+'(?![\\d,.])','iu');
    let m=rx.exec(line),quote=line;
    if(!m&&new RegExp(compile(pat)+'\\s*(?:[:=—–-])?\\s*$', 'iu').test(line)){m=rx.exec(span);quote=span}
    if(!m&&['area','percent','meter'].includes(type)){
     const prior=type==='area'?areaUnit:type==='percent'?'(%)':'(м)';
     const pre=new RegExp(compile(pat)+'\\s*[,(/]\\s*'+prior+'\\s*\\)?'+separator+num+'(?![\\d,.])','iu');
     const a=pre.exec(line);if(a){m=[a[0],a[2],a[1]];m.index=a.index;quote=line}
    }
    if(!m)continue;
    const end=m.index+m[0].length,rest=quote.slice(end);
    if((type==='coef'||type==='floors')&&/^\s*(?:%|м²|м2|га)/i.test(rest)||/^\s*(?:[-–—]\s*\d|до\s+\d|и\s+более|и\s+менее|±)/i.test(rest)||/не\s+установлен|не\s+нормиру|не\s+определен|не\s+подлежит/i.test(quote))continue;
    let v=numeric(m[1]);if(type==='area'&&/^(?:га|гектар)/i.test(m[2]||''))v*=10000;
    if(!(v>0)||v>1e10||type==='percent'&&v>100||type==='floors'&&(!Number.isInteger(v)||v>200))continue;
    add(key,Math.round(v*1e6)/1e6,page,quote)
   }
   const textRules=[
    ['address',/^\s*(?:адрес|местоположение)\s*(?:земельного\s+участка)?\s*[:=—–-]\s*(.+)$/i],
    ['zone',/^\s*(?:территориальная\s+зона|код\s+территориальной\s+зоны)\s*[:=—–-]\s*(.+)$/i],
    ['vriText',/^\s*(?:вид(?:ы)?\s+разреш[её]нного\s+использования|ври)(?:\s+земельного\s+участка)?\s*[:=—–-]\s*(.+)$/i],
    ['offsetsText',/^\s*(?:минимальн[а-яё]*\s+отступ[а-яё]*|отступы\s+от\s+границ)[^:]{0,160}:\s*(.+)$/i],
    ['zonesText',/^\s*(?:зоуит|зоны\s+с\s+особыми\s+условиями\s+использования\s+территори[а-яё]*)\s*[:=—–-]\s*(.+)$/i],
    ['redLines',/^\s*красные\s+линии\s*[:=—–-]\s*(.+)$/i],
    ['heritage',/^\s*(?:объекты\s+культурного\s+наследия|окн|охранные\s+зоны\s+окн)\s*[:=—–-]\s*(.+)$/i]
   ];
   for(const [key,rx] of textRules){if(key==='address'&&kind==='gpzu'&&pages[i]?.ocr&&page>2)continue;const m=rx.exec(line);if(m&&m[1].trim().length>0)add(key,m[1].trim().slice(0,350),page,line)}
   if(kind==='gpzu'){
    const z=/^(?:[З3]емельный участок расположен в территориальной зоне)\s*[-—–:]\s*(.{3,160}?)(?:\.\s*(?:Установлен|Градостроительный)|$)/iu.exec(line);
    if(z)add('zone',z[1].trim(),page,line,true);
   }
   // Document reference: only an explicit label with number or date; no automatic attestation.
   const refs={gpzu:/^\s*(?:гпзу|градостроительный\s+план\s+земельного\s+участка)\s*(?:[:—–-]\s*)?(?:№|номер)\s*(.+)$/i,pzz:/^\s*(?:пзз|правила\s+землепользования\s+и\s+застройки)\s*(?:[:—–-]\s*)?(?:№|номер|утвержден[а-яё]*|редакция)\s*(.+)$/i,egrn:/^\s*(?:выписка\s+из\s+егрн|выписка\s+егрн)\s*(?:[:—–-]\s*)?(?:№|номер|от)\s*(.+)$/i};
   if(refs[kind]?.test(line))add(kind,line.slice(0,350),page,line);
  }
  // Old GPZU table; require recognizable combined header and explicit unit.
  if(kind==='gpzu'){
   const header=lines.findIndex((v,j)=>/предельн[а-яё]*\s+количество\s+этажей|предельн[а-яё]*[^\n]{0,80}\n[^\n]{0,80}количество\s+этажей/i.test(lines.slice(j,j+2).join('\n')));
   if(header>=0){
    let end=lines.findIndex((v,j)=>j>header&&/требования к назначению, параметрам|информация о расположенных в границах/i.test(v));if(end<0)end=Math.min(lines.length,header+40);
    const block=lines.slice(header,Math.min(end,header+40)),ctx=block.join(' ');
    if(/максимальн[а-яё]*\s+процент/i.test(ctx)&&/отступ/i.test(ctx)){
     const matches=block.flatMap((v,j)=>[...v.matchAll(/(?:^|\s)(\d{1,3})\s+этаж(?:ей|а)(?![а-яё])/giu)].map(m=>({v:+m[1],j}))).filter(m=>m.v>0&&m.v<=200);
     if(matches.length===1){const m=matches[0];add('maxFloors',m.v,page,block.slice(Math.max(0,m.j-1),m.j+3).join(' ')+' · шапка таблицы: предельное количество этажей',true)}
     const off=/(отступ от границ земельного\s+участка\s*:\s*\d+(?:[,.]\d+)?\s*м\.?)(?:\s+отступ от\s+красных линий\s+\d+(?:[,.]\d+)?\s*м\.?)/iu.exec(ctx.replace(/\s+\d{1,3}\s+этажей\s*[-=–—| ]+/gi,' '));
     if(off)add('offsetsText',off[0],page,off[0],true);
    }
   }
  }
  // 0.71: do not convert the conditional height-dominant allowance into the main land limit.
  // On pages which mention height dominants, keep only an explicitly named general limit.
  // Interleaved table/OCR columns that do not yield an unambiguous general number are left for manual input.
  if((kind==='gpzu'||kind==='pzz')&&(/высотн[а-яё]*\s+доминант/iu.test(pretty(raw))||pages[i]?.ocr&&/высотн[а-яё]*/iu.test(raw)&&/доминант/iu.test(raw))){
   const context=pretty(raw),selected=['maxFloors','maxHeight'];
   for(let j=found.length-1;j>=0;j--)if(found[j].page===page&&selected.includes(found[j].key))found.splice(j,1);
   const mainPatterns=[
    ['maxFloors',/^(?:предельн[а-яё]*\s+(?:этажность|количество\s+надземных\s+этажей))\s*[-–—:=]\s*(\d{1,3})(?:\s*эт(?:\.|аж(?:ей|а))?)?(?=\s*(?:[.;]|$|\(для[^()]{0,160}высотн[а-яё]*\s+доминант))/iu,200],
    ['maxHeight',/^предельн[а-яё]*\s+высот[а-яё]*\s+(?:зданий\s*[.,]\s*строений\s+(?:и[’'’]?\s+)?сооружений|застройки|зданий|объектов)\s*[-–—:=]\s*(\d+(?:[,.]\d+)?)\s*м(?=\s*(?:[.;]|$|\(для(?:\s+утвержденных\s+проектом\s+планировки)?))/iu,1000]
   ];
   for(const [key,pattern,max] of mainPatterns){
    const physical=raw.split('\n').map(pretty).filter(Boolean);
    const hits=physical.flatMap((line,j)=>{
     if(!/^\|?\s*предельн[а-яё]*\s+/iu.test(line))return [];
     const rawSpan=physical.slice(j,j+9).join(' ');
     const strip=x=>x.replace(/^\|\s*|\s*\|$/g,'').trim();
     const span=physical.slice(j,j+9).map(strip).join(' '),hit=pattern.exec(span)||pattern.exec(strip(line));
     return hit?[{line:rawSpan.slice(0,Math.max(hit[0].length,Math.min(rawSpan.length,250))),v:numeric(hit[1])}]:[];
    });
    const values=[...new Set(hits.map(x=>x.v).filter(v=>v>0&&v<=max))];
    if(values.length===1){const hit=hits.find(x=>x.v===values[0]);add(key,values[0],page,hit.line+' · Общий предел; исключение для высотных доминант требует отдельного подтверждения ППТ.',true);}
   }
   warnings.push('Стр. '+page+': обнаружены особые параметры высотных доминант. Условное исключение не переносится как общий предел; сверить основной показатель, утверждённый ППТ и применимость к участку.');
  }
 }
 if(kind==='gpzu'){
  const first=pages.slice(0,3).flatMap((p,i)=>{
   if((p?.page??i+1)>3)return [];
   const lines=String(p?.layout||normPage(p)).split('\n').map(pretty);
   return lines.map(line=>({line,page:p?.page||i+1,ocr:!!p?.ocr}));
  });
  const issueDates=first.flatMap((x,i)=>{const m=/^Дата\s+выдачи\s*[_:–—-]*\s*(\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})/iu.exec(x.line);if(m)return [{...x,date:calendarDate(m[1])}];const next=first[i+1];if(/^Дата\s+выдачи\s*[_:–—-]*$/iu.test(x.line)&&next?.page===x.page&&/^(?:\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})$/u.test(next.line))return [{...x,line:x.line+' '+next.line,date:calendarDate(next.line)}];return []});
  // Date printed in a numbered title reference must agree with the explicit issue date.
  const titleRefDates=first.flatMap(x=>{const m=/^(?:ГПЗУ|Градостроительный план земельного участка)\s*№\s*РФ[-–—\d]+\s+от\s+(\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})/iu.exec(x.line);return m?[calendarDate(m[1])]:[]});
  const uniqueDates=[...new Set([...issueDates.map(x=>x.date),...titleRefDates])];
  if(uniqueDates.length===1&&uniqueDates[0]&&issueDates.length){
   const evidence=issueDates[0],numbers=first.filter(x=>x.page===1).flatMap(x=>{
    const m=/^\s*(?:№\s*)?(РФ-\d{2}-\d-\d{2}-\d-\d{2}-\d{4}-\d{4})\s*$/u.exec(x.line.replace(/\s+/g,''));
    return m?[m[1]]:[];
   });
   const refs=found.filter(x=>x.key==='gpzu');
   if(!refs.length){const distinct=[...new Set(numbers)];const ref=(distinct.length===1?'ГПЗУ № '+distinct[0]+'; ':'ГПЗУ; ')+ 'Дата выдачи '+uniqueDates[0];
    add('gpzu',ref,evidence.page,evidence.line,true);
   }else{
    // An explicitly labelled issue date on this readable title may be joined
    // to the one unambiguous title reference. Never use application dates,
    // a filename or dates from OCR; retain competing references for review.
    const distinct=[...new Set(refs.map(r=>r.value))],title=refs.find(r=>r.page===1);
    const refDates=(String(distinct[0]||'').match(/(?:\b\d{2}\.\d{2}\.\d{4}\b|\b\d{4}-\d{2}-\d{2}\b)/g)||[]).map(calendarDate);
    if(distinct.length===1&&title&&((!evidence.ocr&&!pages.find((p,i)=>(p?.page||i+1)===title.page)?.ocr)||(evidence.ocr&&title.page===evidence.page&&pages.find((p,i)=>(p?.page||i+1)===title.page)?.ocr))&&refDates.every(x=>x===uniqueDates[0])){
     for(let j=found.length-1;j>=0;j--)if(found[j].key==='gpzu')found.splice(j,1);
     add('gpzu',distinct[0]+'; Дата выдачи '+uniqueDates[0],title.page,title.quote+' · явно указанная дата выдачи (стр. '+evidence.page+'): '+evidence.line,true);
    }else warnings.push('Дата выдачи ГПЗУ по тексту: '+uniqueDates[0]+'. Реквизиты неоднозначны или требуют сверки; не использовать дату заявления.');
   }
   const age=gpzuAge(uniqueDates[0]);if(age.status!=='within')warnings.push(age.message);
  }else if(uniqueDates.length)warnings.push('Дата выдачи ГПЗУ противоречива или некорректна. Проверьте оригинал.');
  if(!found.some(r=>r.key==='gpzu'))for(const x of first.filter(x=>x.page===1&&x.ocr)){
   const m=/^\s*№\s*(РФ-\d{2}-\d-\d{2}-\d-\d{2}-\d{4}-\d{4})\s*$/u.exec(x.line.replace(/\s+/g,''));
   if(m)add('gpzu','ГПЗУ № '+m[1],x.page,x.line,true);
  }
  const parsed=table43(pages);warnings.push(...parsed.warnings);
  const scans=pages.filter(p=>p?.ocr).map(scanEvidence);warnings.push(...scans.flatMap(x=>x.warnings));
  const scanTables=scans.flatMap(x=>x.tables);
  if(scanTables.length===1&&!parsed.results.length)parsed.results.push(...scanTables);
  else if(scanTables.length)warnings.push('OCR · обнаружены несколько таблиц/источников Кз и КПЗ. Сверить вручную; объединение отключено.');
  if(parsed.results.length&&found.some(r=>r.key==='regStatus'))warnings.push('В документе одновременно найдены таблица коэффициентов и сообщение об отсутствии регламента. Таблица заблокирована до ручной проверки.');
  else for(const t of parsed.results)for(const pg of new Set(t.rows.map(r=>r.page))){
   const part=t.rows.filter(r=>r.page===pg);
   add('floorTable',t.value,pg,'Строки: '+part.map(r=>r.line).join(' | ')+'; Кз '+(part[0].percent?'в процентах':'в источнике в долях, показан в процентах'),true,{tableRows:part});
  }
 }
 if(kind==='gpzu'||kind==='pzz')guardLimitContext(found,pages,warnings);
 // Any unsafe area reading from the same document must not be bypassed by
 // a second, artificially simplified raw/layout rendering of that line.
 const areaHold=found.find(r=>r.key==='land'&&r.blockedReason)||warnings.some(w=>w.includes('площадь ЗУ — не точная площадь: знак или погрешность'))&&{blockedReason:'Документ содержит подписанную или неопределённую площадь; требуется сверка оригинала.'};
 if(areaHold)for(const r of found.filter(r=>r.key==='land')){r.reviewOnly=true;r.blockedReason=areaHold.blockedReason;r.reviewReason=r.blockedReason;}
 const ids=[...new Set(found.filter(r=>r.key==='cad').flatMap(r=>cadastralList(r.value)))];
 const scoped=kind==='gpzu'||kind==='egrn'||ids.length>0;
 const ocrPages=new Map(pages.flatMap((p,i)=>p?.ocr?[[p.page||i+1,p.confidence]]:[]));
 if(scoped&&ids.length!==1)warnings.push('Нужен один кадастровый номер участка в документе. Принятие полей заблокировано. Проверьте титульную страницу.');
 for(const r of found){
  if(scoped){r.bound=true;r.parcel=ids.length===1?ids[0]:null}
  if(r.key==='address'&&/(?:ориентир|относительно|за пределами|расположенн[а-яё]*|[,–-])\s*\.?$/i.test(String(r.value))){r.reviewOnly=true;r.fragment51=true;warnings.push('Адрес может быть обрезан. Сверьте продолжение на следующей строке оригинала.')}
  if(ocrPages.has(r.page)&&r.key==='zone'&&/[ЗО03]/i.test(String(r.value))){r.lookalike51=true;
   // Keep the original reading in the quotation. A possible code is not an accepted value.
   const match=String(r.value).toUpperCase().match(/(?:^|[(\s])([А-ЯЁ]{1,4}[-.]?[ЗО0-9])(?=[)\s]|$)/u);
   if(match)r.codeHint52=match[1].replace(/З$/,'3').replace(/О$/,'0');
   warnings.push('Проверьте код зоны по изображению. Возможна подмена З/3 или О/0.')}
  if(ocrPages.has(r.page)){r.ocr=true;r.confidence=ocrPages.get(r.page)??null;r.reviewOnly=true}
 }
 if(!found.length)warnings.push('Явные поля не найдены. Проверьте текст, таблицы и формулировки; пустые значения не заменяются догадками.');
 if(found.length>=400)warnings.push('Лимит кандидатов 400. Разделите документ.');
 return {found,warnings,coordinates:kind==='gpzu'?pages.filter(p=>p?.ocr).flatMap(p=>scanEvidence(p).coordinates):[],coordinateFragments:kind==='gpzu'?pages.filter(p=>p?.ocr).flatMap(p=>scanEvidence(p).coordinateFragments||[]):[]};
}
// OCR alternatives are independent readings of the same original page.
// Retain contradictions; no majority vote or cross-variant table assembly.
function extract(pages,source='Документ',kind='other'){
 const base=extractCore(pages,source,kind);base.limitEvidence=explicitLimitsEvidence(pages);const seen=new Set(base.found.map(r=>[r.page,r.key,r.value,r.quote].join('|')));
 for(const p of pages.slice(0,250)){
  if(!p?.ocr||!Array.isArray(p.ocrVariants))continue;
  for(const v of p.ocrVariants.slice(0,4)){
   if(typeof v?.text!=='string'||!v.text.trim()||v.text.length>150000)continue;
   const page=p.page||pages.indexOf(p)+1,alt=extractCore([{page,text:v.text,ocr:true,confidence:v.confidence}],source,kind);
   const method=String(v.method||'Альтернативное OCR').slice(0,80);
   for(const r of alt.found){
    const key=[r.page,r.key,r.value,r.quote].join('|');
    if(seen.has(key)||base.found.length>=400)continue;
    seen.add(key);base.found.push({...r,reviewOnly:true,ocr:true,ocrMethod:method,quote:(r.quote+' · '+method).slice(0,550)});
   }
   for(const r of alt.coordinates||[])base.coordinates.push({...r,reviewOnly:true,ocrMethod:method});
   for(const r of alt.coordinateFragments||[])base.coordinateFragments.push({...r,reviewOnly:true,ocrMethod:method});
   for(const r of explicitLimitsEvidence([{page,text:v.text,ocr:true,confidence:v.confidence}]))base.limitEvidence.push({...r,ocrMethod:method});
   base.warnings.push(...alt.warnings.map(x=>x+' · '+method));
  }
 }
 if(kind==='gpzu'||kind==='egrn'){
  const ids=[...new Set(base.found.filter(r=>r.key==='cad').flatMap(r=>cadastralList(r.value)))];
  if(ids.length!==1)base.warnings.push('Кадастровый номер объекта не определен однозначно; перенос заблокирован.');
  for(const r of base.found){r.bound=true;r.parcel=ids.length===1?ids[0]:null;}
 }
 const areaHold=base.found.find(r=>r.key==='land'&&r.blockedReason)||base.warnings.some(w=>w.includes('площадь ЗУ — не точная площадь: знак или погрешность'))&&{blockedReason:'Документ содержит подписанную или неопределённую площадь; требуется сверка оригинала.'};
 if(areaHold)for(const r of base.found.filter(r=>r.key==='land')){r.reviewOnly=true;r.blockedReason=areaHold.blockedReason;r.reviewReason=r.blockedReason;}
 if(base.found.some(r=>r.key==='regStatus'&&r.value===NOT_SET)&&base.found.some(r=>r.key==='floorTable')){
  base.found=base.found.filter(r=>r.key!=='floorTable');base.warnings.push('Конфликт OCR: отсутствие регламента и таблица коэффициентов. Таблица заблокирована.');
 }
 if(base.coordinates.length>1){
  const keys=new Set(base.coordinates.map(r=>JSON.stringify([r.axisOrder,r.rows.map(q=>[q.id,numeric(q.x),numeric(q.y)])])));
  if(keys.size>1)base.warnings.push('Несовпадающие координатные чтения; не объединять контуры, сверить исходное изображение.');
 }
 return base;
}
function conflicts(rows){
 const values=new Map();for(const r of rows){if(!values.has(r.key))values.set(r.key,new Set());values.get(r.key).add(String(r.value))}
 return [...values].filter(([k,v])=>v.size>1&&k!=='cad').map(([k])=>k);
}
function defaultSelection(rows,land={}){const conflicted=new Set(conflicts(rows)),seen=new Set();return rows.flatMap((r,i)=>{
 if(r.reviewOnly||r.ocr)return [];
 if(r.bound&&(!r.parcel||land.cad&&String(land.cad).trim()!==r.parcel))return [];
 if(r.bound&&!String(land.cad||'').trim()&&(!rows.some(t=>t.source===r.source&&t.key==='cad'&&!t.reviewOnly&&t.parcel===r.parcel)||new Set(rows.filter(t=>t.bound).map(t=>t.parcel)).size!==1))return [];
 if(r.key==='cad'&&new Set(rows.filter(x=>x.key==='cad').map(x=>String(x.value))).size>1||conflicted.has(r.key)||seen.has(r.key)&&r.key!=='cad'||!Object.hasOwn(fields,r.key))return [];
 if(String(land[r.key]??'').trim()&&String(land[r.key])!==String(r.value))return [];
 seen.add(r.key);return [i]
})}
function apply(land,rows,selected,overwrite=false){
 const next={...land,provenance:{...(land.provenance||{})}},list=[...new Set(selected)].filter(i=>Number.isSafeInteger(i)&&i>=0&&i<rows.length).map(i=>rows[i]).filter(r=>Object.hasOwn(fields,r.key)),blocked=new Set(conflicts(list)),applied=[],skipped=[];
 const identity=[...new Set([land.cad,...list.filter(r=>r.key==='cad').map(r=>r.value)].flatMap(cadastralList))];
 if(list.some(r=>r.bound||r.kind==='gpzu'||r.kind==='egrn')&&(identity.length!==1||list.some(r=>(r.bound||r.kind==='gpzu'||r.kind==='egrn')&&r.parcel!==identity[0]))){
  return {land,applied:[],skipped:['Сверьте кадастровый номер. Выберите один участок и его документ. Замена полей не обходит проверку']};
 }
 for(const key of new Set(list.map(r=>r.key))){
  const group=list.filter(r=>r.key===key);
  if(blocked.has(key)){skipped.push(fields[key]+': выбраны противоречивые значения');continue}
  if(group.some(r=>r.blockedReason)){skipped.push(fields[key]+': '+group.find(r=>r.blockedReason).blockedReason+' Сверьте оригинал и уточните источник.');continue}
  const bound=group.some(r=>r.bound||r.kind==='gpzu'||r.kind==='egrn')||['regStatus','floorTable'].includes(key);
  if(key==='floorTable'&&group.some(r=>rows.some(q=>q.key===key&&q.value===r.value&&q.source===r.source&&q.parcel===r.parcel&&!group.includes(q)))){skipped.push(fields[key]+': отметьте все страницы таблицы для одного документа');continue}
  const known=[...new Set([land.cad,...list.filter(r=>r.key==='cad').map(r=>r.value)].flatMap(cadastralList))];
  if(bound&&(known.length!==1||group.some(r=>r.parcel!==known[0])||key==='floorTable'&&new Set(group.map(r=>r.source)).size!==1)){skipped.push(fields[key]+': сначала подтвердите один совпадающий кадастровый номер этого ГПЗУ');continue}
  const v=key==='cad'?[...new Set(group.flatMap(r=>cadastralList(r.value)))].join('; '):group[0].value;
  if(key==='cad'&&!validCad(v)){skipped.push(fields[key]+': неверный формат');continue}
  if(String(land[key]??'').trim()&&String(land[key])!==String(v)&&!overwrite){skipped.push(fields[key]+': существующее значение не заменено');continue}
  next[key]=v;next.provenance[key]={value:v,...(bound?{parcel:known[0]}:{}),sources:group.slice(0,20).map(r=>({file:r.source,page:r.page,kind:r.kind,quote:r.quote,ocr:!!r.ocr,confidence:r.confidence??null,parcel:r.parcel??null})),acceptedAt:new Date().toISOString()};applied.push(key)
 }
 return {land:next,applied,skipped};
}
function stale(land,a){
 const scoped=a.parcel||a.sources?.some(x=>['gpzu','egrn'].includes(x.kind));
 return !!scoped&&(!a.parcel||String(land.cad||'').trim()!==a.parcel||a.sources?.some(x=>x.parcel&&x.parcel!==a.parcel));
}
// The cadastral prefix identifies a federal subject, not a city. Read ONLY
// an explicit municipality field on early GPZU pages; do not infer from street,
// applicant, body text or a PZZ reference. No evidence is not a match.
function municipalityEvidence(pages,region){
 const aliases={tver:/(^|[^а-яё])твер(?:ь|и|ью)($|[^а-яё])/u,batino:/(^|[^а-яё])калининск(?:ий|ого|ом|ому|им)($|[^а-яё])/u,vladimir:/(^|[^а-яё])владимир(?:а|е|ом|у)?($|[^а-яё])/u,cherepovets:/(^|[^а-яё])(?:череповец|череповц(?:а|е|у|ом))($|[^а-яё])/u,saratov:/(^|[^а-яё])саратов(?:а|е|ом|у)?($|[^а-яё])/u,yaroslavl:/(^|[^а-яё])ярославл(?:ь|я|ю|е|ем)($|[^а-яё])/u,samara:/(^|[^а-яё])самар(?:а|ы|е|у|ой)($|[^а-яё])/u,nn:/(^|[^а-яё])нижн(?:ий|его|ем|ему|им)\s+новгород(?:а|е|ом|у)?($|[^а-яё])/u};
 // JS word boundaries are ASCII-only; use explicit Cyrillic boundaries.
 const match=aliases[region];
 if(!match)return {status:'unknown',entries:[]};
 const out=[];
 for(const [i,p] of (pages||[]).entries()){
  const page=p?.page??i+1;if(page>2||p?.ocr||p?.suspect)continue;
  const lines=String(p?.layout||normPage(p)).split(/\r?\n/).map(x=>pretty(x)).filter(Boolean);
  for(let j=0;j<lines.length;j++){
   const line=lines[j],label=/^\(?(?:наименование\s+)?муниципальн[а-яё]*\s+(?:район|округ)(?:\s+или\s+городск[а-яё]*\s+округ)?\)?\s*$/iu;
   let value='';
   if(label.test(line)&&j>0)value=lines[j-1];
   else {const m=/^(?:муниципальный район|муниципальный округ|городской округ)(?:\s*[:=—–-]\s*)(.+)$/iu.exec(line);if(m)value=m[1];}
   if(!value||value.length>180||!/[а-яё]{3}/iu.test(value)||/^(?:м[её]стонахождение|субъект|описание|\()/iu.test(value))continue;
   if(!out.some(x=>x.value===value))out.push({page,value});
  }
 }
 if(!out.length)return {status:'unknown',entries:[]};
 const compatible=out.every(x=>match.test(x.value.toLowerCase().replace(/ё/g,'е')));
 return {status:compatible?'match':'mismatch',entries:out,message:compatible?'':('Муниципалитет ГПЗУ: '+out.map(x=>x.value+' · стр. '+x.page).join('; ')+'. Выбран другой муниципальный профиль; автоматический перенос заблокирован. Выберите профиль участка или уточните документ.')};
}
function contextError(s,parcel){
 if(parcel&&s.opt?.region){
  const map=typeof module==='object'?require('./map-engine.js'):root.Map30;
  if(map?.number){try{map.number(String(parcel).trim(),s.opt.region)}catch{return true}}
 }
 const site=s.planning?.site;
 const other=[site?.demo?'':site?.cad,s.decision35?.land?.main?.cad].filter(x=>String(x||'').trim());
 return !!(parcel&&other.some(x=>String(x).trim()!==String(parcel).trim()));
}
function provenance(land){return Object.entries(land?.provenance||{}).filter(([k,p])=>Object.hasOwn(fields,k)&&p&&Array.isArray(p.sources)).flatMap(([k,p])=>p.sources.filter(s=>s&&typeof s==='object').map(s=>[fields[k],p.value,stale(land,p)?'Сверьте номер и повторно примите документ':String(land[k]??'')===String(p.value)?(p.autoRead?'Считано автоматически · сверить':'Принято пользователем'):'Изменено вручную после импорта',s.file,s.page,s.kind,s.quote,p.acceptedAt]))}
function transfer(s){const x=s.gip?.land||{},p=s.planning?.site||{},next={...p},keys={land:'land',minArea:'minArea',maxArea:'maxArea',maxKz:'kz',maxKpd:'kpd',maxHeight:'height',maxFloors:'floors',cad:'cad',address:'address',zone:'zone',vriText:'vri',regStatus:'regStatus',floorTable:'floorTable'},skipped=[],applied=[];
 // Min/max area are retained in passport; planning engine does not use them to change capacity.
 for(const [key,target] of Object.entries(keys)){if(['minArea','maxArea'].includes(key))continue;const a=x.provenance?.[key];if(!a||String(x[key]??'')!==String(a.value))continue;
  if(stale(x,a)||contextError(s,x.cad)||(['regStatus','floorTable'].includes(key)||a.parcel)&&(s.opt?.scope==='separate'||!a.parcel||x.cad!==a.parcel||(p.cad&&p.cad!==a.parcel))){skipped.push(fields[key]+': кадастровый номер или контур не совпадает');continue}
  if(String(p[target]??'').trim()&&String(p[target])!==String(a.value)){skipped.push(fields[key]+': уже есть значение в концепции');continue}
  if(key==='land'&&s.opt?.scope==='separate'){skipped.push('Площадь: раздельные ЗУ, перенос в общий контур запрещён');continue}
  if(key==='land'&&String(s.shared?.land??'').trim()&&Number(s.shared.land)!==Number(a.value)){skipped.push('Площадь: вычислительный контур ТЭП отличается');continue}
  next[target]=a.value;applied.push(target)
 }
 return {site:next,applied,skipped,sharedLand:applied.includes('land')&&!String(s.shared?.land??'').trim()?next.land:null};
}
// Position-aware table extraction — only explicit labels and unit-bearing values.
function positionRows(items){
 const rows=[];
 for(const it of items){if(typeof it.str!=='string'||!it.str.trim()||!Number.isFinite(it.transform?.[4])||!Number.isFinite(it.transform?.[5]))continue;
  const x=it.transform[4],y=it.transform[5];let row=rows.find(r=>Math.abs(r.y-y)<=2);if(!row){row={y,cells:[]};rows.push(row)}row.cells.push({x,text:pretty(it.str),w:it.width||0});
 }
 rows.sort((a,b)=>b.y-a.y);for(const r of rows)r.cells.sort((a,b)=>a.x-b.x);
 return rows;
}
function layoutRows(items,rows=positionRows(items)){
 const lines=rows.map(r=>r.cells.map(c=>c.text).join(' ')), extra=[];
 for(let i=0;i<rows.length-1;i++){
  const h=rows[i],v=rows[i+1];if(h.y-v.y>45||h.cells.length<2||v.cells.length<2)continue;
  for(let j=0;j<h.cells.length;j++){
    const c=h.cells[j],next=h.cells[j+1]?.x??Infinity, candidates=v.cells.filter(k=>k.x>=c.x-3&&k.x<next-3);
    if(candidates.length!==1||!/^\d+(?:[,.]\d+)?(?:\s*(?:%|м²|м2|м|га|этажей))?$/i.test(candidates[0].text))continue;
    if(!rules.some(([,pat])=>new RegExp(compile(pat),'iu').test(c.text)))continue;
    extra.push(c.text+' : '+candidates[0].text);
  }
 }
 return [...lines,...extra].join('\n');
}
async function pdfPages(bytes,lib,ocr,forceOCR=false,options={}){
 const pageLimit=options.ocrLimit===8?8:20;
 const task=lib.getDocument({data:bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),isEvalSupported:false,useSystemFonts:false,disableFontFace:true,useWasm:false,useWorkerFetch:false,disableAutoFetch:true,disableStream:true,stopAtErrors:false});
 try{const pdf=await task.promise;if(pdf.numPages>250)throw Error('PDF более 250 страниц. Разделите документ.');
  const pages=[];for(let i=1;i<=pdf.numPages;i++){const page=await pdf.getPage(i),content=await page.getTextContent(),parts=[];let lastY=null;
   for(const it of content.items){if(typeof it.str!=='string')continue;const y=it.transform?.[5];if(lastY!==null&&Number.isFinite(y)&&Math.abs(y-lastY)>2&&parts[parts.length-1]!=='\n')parts.push('\n');parts.push(it.str,it.hasEOL?'\n':' ');lastY=y??lastY}
   let text=parts.join('').trim();const layout=positionRows(content.items),structured=layoutRows(content.items,layout);if(structured&&structured!==text)text+='\n'+structured;
   const need=forceOCR||!textLayerUsable(text);
   if(need&&ocr&&i<=pageLimit){
    const base=page.getViewport({scale:1}),scale=Math.min(300/72,3800/Math.max(base.width,base.height)),vp=page.getViewport({scale}),canvas=document.createElement('canvas');canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
    await page.render({canvasContext:canvas.getContext('2d'),viewport:vp}).promise;
    const thumb=document.createElement('canvas'),ratio=Math.min(1,1500/Math.max(canvas.width,canvas.height));thumb.width=Math.ceil(canvas.width*ratio);thumb.height=Math.ceil(canvas.height*ratio);thumb.getContext('2d').drawImage(canvas,0,0,thumb.width,thumb.height);const preview=thumb.toDataURL('image/jpeg',.86);
    try{const result=await ocr(canvas,i,pdf.numPages,{keyPages:pageLimit===8,enhanced:options.enhanced===true||pageLimit===8});text=typeof result==='string'?result:result.text;pages.push({page:i,text,ocr:true,confidence:result?.confidence,preview,ocrVariants:Array.isArray(result?.variants)?result.variants.slice(0,4):[]});}
    catch{pages.push({page:i,text:'',ocr:true,suspect:true,preview});}
    finally{canvas.width=canvas.height=thumb.width=thumb.height=0;}
   }else if(need){pages.push({page:i,text:'',suspect:true,...(ocr&&i>pageLimit?{ocrSkipped:true}:{})})}else pages.push({page:i,text,layout:structured,tableLayout:layout.filter(r=>r.cells.some(c=>/^(?:№|п\/п|Этажность)|\(К[зп]|^\d+[,.]\d+/iu.test(c.text))||rowPattern.test(r.cells.map(c=>c.text).join(' ')))});page.cleanup();
  }return pages;
 }finally{await task.destroy()}
}
const api={stale,contextError,municipalityEvidence,subjectIds,gpzuAge,NOT_SET,floorLimits,table43,scanEvidence,positionRows,fields,kinds,extract,conflicts,defaultSelection,apply,provenance,transfer,validCad,cadastralList,pdfPages,layoutRows,textLayerUsable};if(typeof module==='object')module.exports=api;else root.LandDocs=api;
})(typeof window==='undefined'?globalThis:window);
