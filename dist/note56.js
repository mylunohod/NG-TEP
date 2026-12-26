(function(root){
'use strict';
const node=typeof module==='object',Net=node?require('./net54'):root.Net54;
const missing='Не задано / не подтверждено';
const value=v=>v==null||v===''||typeof v==='number'&&!Number.isFinite(v)?missing:typeof v==='number'?String(v).replace('.',','):String(v);
const unit=(v,u)=>value(v)+(v!=null&&v!==''&&u?' '+u:'');
const clean=v=>String(v??'').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g,'');
const esc=v=>clean(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const pair=(label,v,u)=>[label,unit(v,u)];
// Only show substitutions for a known formula and existing finite operands.
function substitution(key,s,a,r){
 if(!Number.isFinite(r.value))return '';
 const v=l=>s.rows.find(x=>x.label===l)?.value,c=s.c||{};
 const raw=k=>{const x=c[k];if(typeof x==='number')return Number.isFinite(x)?x:null;if(typeof x!=='string'||!/^\s*\d+(?:[.,]\d+)?\s*$/.test(x))return null;return +x.trim().replace(',','.')};
 const m=l=>a.meta?.find(x=>x[0]===l)?.[1];
 let operands=[],show;
 switch(r.formula){
 case 'S = P / cos φ':operands=[v('Максимальная активная мощность'),raw('pf')];show=([p,f])=>p+' / '+f;break;
 case 'I = 1000 P / (√3 U cos φ); не подбор кабеля':operands=[v('Максимальная активная мощность'),raw('u'),raw('pf')];show=([p,u,f])=>'1000 × '+p+' / (√3 × '+u+' × '+f+')';break;
 case 'Квартирная часть + введённая одновременная нагрузка остальных потребителей; не мощность по СП':operands=[v('Квартирная составляющая'),raw('pExtra')];show=x=>x.join(' + ');break;
 case 'Qжил + Qпроч + Qполив; не максимум суток':operands=['Жильё: хозяйственная вода','Другие потребители без полива','Безвозвратный полив'].map(v);show=x=>x.join(' + ');break;
 case 'При отдельном вводе ГВС: Qобщ − QГВС':operands=['Водопотребление: среднесуточное','В том числе ГВС'].map(v);show=x=>x.join(' − ');break;
 case 'ХВС включает воду на местное приготовление ГВС':operands=[v('Водопотребление: среднесуточное')];show=x=>x[0];break;
 case 'Вода − полив − другие потери + внешние стоки':{
 const w=a.systems?.water,wr=l=>w?.transferStale||w?.review?.startsWith('Основание изменилось')?null:w?.rows?.find(x=>x.label===l)?.value;
 operands=[wr('Водопотребление: среднесуточное'),wr('Безвозвратный полив'),raw('loss'),raw('import')];show=([w,i,l,e])=>w+' − '+i+' − '+l+' + '+e;break;}
 case 'Введённая отапливаемая площадь × удельная / 1000':operands=[raw('heated'),raw('heatingRate')];show=x=>x.join(' × ')+' / 1000';break;
 case 'Площадь квартир из ТЭП × удельная / 1000; не весь отапливаемый объём':operands=[m('Площадь квартир по контуру'),raw('heatingRate')];show=x=>x.join(' × ')+' / 1000';break;
 case 'Отопление + вентиляция + ГВС + прочее для проверенного расчётного режима':operands=['Отопление','Вентиляция','ГВС','Прочее'].map(v);show=x=>x.join(' + ');break;
 case '1 Гкал/ч ≈ 1163 кВт':operands=[v('Тепловая нагрузка на точке')];show=x=>x[0]+' / 1163';break;
 case 'ψтв × доля + ψпроч × (1 − доля)':operands=[raw('psiH'),raw('hard'),raw('psiS')];show=([h,d,l])=>h+' × '+d+'/100 + '+l+' × (1 − '+d+'/100)';break;
 case 'Fводосбора, га × ψср × i; НЕ нормативный гидравлический расчёт':operands=[raw('rf'),v('Средневзвешенный коэффициент стока'),raw('rq')];show=([f,p,i])=>f+'/10000 × '+p+' × '+i;break;
 case '3,6 × расход × часы; не вместимость резервуара':if(c.mode!=='manual')break;operands=[v('Наружное пожаротушение'),raw('duration')];show=x=>'3,6 × '+x.join(' × ');break;
 case 'Qпол / (η × Qнр) + Qпроч; не подбор оборудования и не паспортный максимум':operands=[raw('boiler'),raw('eta'),raw('hv'),raw('gasOther')];show=([q,e,h,o])=>q+' / ('+e+'/100 × '+h+') + '+o;break;
 case 'Квартиры из ТЭП × точек на квартиру + другие точки':operands=[m('Квартиры по контуру'),raw('telPer'),raw('telOther')];show=([a,p,o])=>a+' × '+p+' + '+o;break;
 case 'Округление вверх: точки × (1 + резерв / 100)':operands=[v('Точки без резерва'),raw('telReserve')];show=([q,e])=>'⌈'+q+' × (1 + '+e+'/100)⌉';break;
 }
 return show&&operands.length&&operands.every(Number.isFinite)?' · Подстановка: '+show(operands.map(value))+' = '+unit(r.value,r.unit):'';
}
function build(a,key,o={}){
 if(!a?.systems?.[key])throw new Error('Не найдена выбранная система расчёта');
 const s=a.systems[key],n=Net.row(key,s),c=s.c||{},stale=s.transferStale||s.review?.startsWith('Основание изменилось'),naRequested=c.mode==='na';
 const date=o.generatedAt===undefined?'':o.generatedAt;
 const mode={auto:'Сценарная оценка',manual:'По данным профильного расчёта',linked:'Из подробной группы «Нагрузки»',vk:'По СП 30: однородная жилая группа',mix56:'По СП 30: несколько групп одного ввода',na:'Не требуется'}[c.mode||'auto']||'Не определён';
 const sections=[];
 const table=(title,head,rows)=>sections.push({title,head,rows});
 const list=(title,items)=>sections.push({title,items});
 table('1. Объект и расчётный контур',['Показатель','Значение'],(a.meta||[]).map(([k,v,u])=>pair(k,v,u)));
 table('2. Результат и технические условия',['Категория','Данные'],[
  ['Статус',n.status],['Расчётное основание',mode],['Потребность — '+(n.calcLabel||'расчётный показатель'),unit(n.calc,n.calcUnit)],['Тип результата',n.calcKind||missing],
  ['Запрашиваемая нагрузка',unit(n.request,n.requestUnit)],['Обоснование запрашиваемой нагрузки',value(c.basis34)],
  ['Лимит по ТУ',unit(n.limit,n.limitUnit)],['Документ ТУ',value(n.limitRef)],['Статус документа ТУ',s.tuIssue66||((typeof module==='object'?require('./rso-engine'):root.RSOEngine).tuStatusLabel66(c))],['Выдано / действует по',value(c.tuIssued66)+' / '+value(c.tuUntil66)],['Организация и граница ТУ',value(c.tuOrg66)+' / '+value(c.tuPoint66)],['Единица и режим ТУ',value(c.tuUnit66)+' / '+value(c.tuRegime66)],
  ['Запас (+) / дефицит (−)',n.delta==null?'Не определён: требуется подтверждённое сравнение':unit(n.delta,n.limitUnit)],
  ['РСО / оператор',value(n.org)],['Граница / точка подключения',value(n.point)],
  ['Основание расчёта',value(n.basis)],['Сверка профильным специалистом',value(n.review)]]);
 const provided=Array.isArray(o.inputs);
 const inputs=(provided?o.inputs:s.inputs||[]).map(([k,v,u])=>pair(k,v,u));
 table('3. Исходные данные',['Параметр','Введённое значение'],inputs.length?inputs:[['Исходные значения',missing]]);
 if(!provided)list('Примечание к исходным данным',['Выгружены сохранённые поля системы. Поля иных режимов могут не участвовать в расчёте; применимость определяется указанным режимом и формулами.']);
 if(stale||naRequested){
  list('4. Расчётные строки',[stale?'Основание изменилось: прежние показатели не приводятся как действующий расчёт. Повторите сверку.':'Выбран режим «Не требуется». Без достаточного основания неприменимость не подтверждена; вычисления не предъявляются.']);
 }else{
  table('4. Расчётные строки (по единому расчётному ядру)',['Показатель','Результат / ед.','Метод / формула / источник','Характер'],(s.rows||[]).map(r=>[r.label,unit(r.value,r.unit),(r.formula||missing)+substitution(key,s,a,r),r.kind||missing]));
  list('Подстановка и проверяемость',['Исходные численные значения приведены в разделах 1 и 3. Формулы и результаты перенесены из расчётного ядра без повторного вычисления; для распознанных формул с действительными операндами показана численная подстановка. Если вместо формулы указан внешний профильный расчёт, требуется его оригинал с подстановкой; записка не придумывает недостающие промежуточные значения.']);
 }
 for(const ex of o.extraSections||[]){if(typeof ex?.title==='string'&&Array.isArray(ex.items))list(ex.title,ex.items.map(value));else if(typeof ex?.title==='string'&&Array.isArray(ex.head)&&Array.isArray(ex.rows))table(ex.title,ex.head.map(value),ex.rows.map(r=>r.map(value)));}
 list('5. Нормативные ориентиры и границы расчёта',[s.ref||missing,'Проверить действующие редакции документов, их применимость и требования конкретной РСО.',s.check||missing,n.notes,a.issue].filter(Boolean));
 list('6. Что требуется проверить и подтвердить',[...(n.missing||[]),...(n.warnings||[]),...(n.na?['Неприменимость указана по введённому основанию. Подтверждение специалиста требуется.']:[]),'Предварительная расчётная записка для проверки ГИПом / профильным специалистом. Не подтверждает согласование с РСО.'].filter(Boolean));
 return {key,title:'Расчётная записка',subtitle:s.title||n.title,version:o.version||'0.56',date:value(date),sections,short:s.short||key};
}
const lines=n=>[n.title,n.subtitle,'Новый город — ТЭП '+n.version,'Статус: проект расчётной записки — не для подачи без проверки',...(n.date!==missing?['Дата: '+n.date]:[])];
function html(n){
 return '<article class="note56-print" style="color:#17273b;font:11pt Arial,sans-serif;line-height:1.35;overflow-wrap:anywhere;"><h1 style="font-size:20pt;margin:0 0 4pt">'+esc(n.title)+'</h1><h2 style="font-size:15pt;margin:0 0 8pt">'+esc(n.subtitle)+'</h2>'+lines(n).slice(2).map(x=>'<p style="margin:3pt 0">'+esc(x)+'</p>').join('')+n.sections.map(s=>'<section><h3 style="font-size:12pt;margin:12pt 0 6pt;break-after:avoid">'+esc(s.title)+'</h3>'+(s.head?'<table style="width:100%;border-collapse:collapse;table-layout:fixed;font-size:10pt;"><thead><tr>'+s.head.map(v=>'<th style="background:#edf1f5;border:1px solid #9aa8b6;padding:5pt;text-align:left">'+esc(v)+'</th>').join('')+'</tr></thead><tbody>'+s.rows.map(r=>'<tr style="break-inside:avoid">'+r.map(v=>'<td style="vertical-align:top;border:1px solid #9aa8b6;padding:5pt;white-space:pre-wrap">'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'<ul>'+s.items.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul>')+'</section>').join('')+'</article>';
}
function txt(n){return [...lines(n),...n.sections.flatMap(s=>['',s.title,...(s.head?[s.head.join(' | '),...s.rows.map(r=>r.map(clean).join(' | '))]:s.items.map(v=>'• '+clean(v)))])].join('\r\n');}
function filename(n){return ('Расчетная_записка_'+n.short+'_'+n.version).replace(/[<>:"/\\|?*\x00-\x1f]/g,'_')+'.docx';}
const para=(v,style='')=>'<w:p>'+(style?'<w:pPr><w:pStyle w:val="'+style+'"/></w:pPr>':'')+'<w:r><w:t xml:space="preserve">'+esc(v)+'</w:t></w:r></w:p>';
function wordTable(s){
 const widths=s.head.length===4?[2200,1500,4100,1300]:s.head.length===2?[3300,5800]:s.head.map(()=>Math.floor(9100/s.head.length));
 const cols=widths.map(w=>'<w:gridCol w:w="'+w+'"/>').join('');
 const tr=(r,h)=>'<w:tr><w:trPr><w:cantSplit/>'+(h?'<w:tblHeader/>':'')+'</w:trPr>'+r.map((v,i)=>'<w:tc><w:tcPr><w:tcW w:w="'+(widths[i]||0)+'" w:type="dxa"/>'+(h?'<w:shd w:fill="EDF1F5"/>':'')+'</w:tcPr>'+para(v,h?'TableHead':'TableBody')+'</w:tc>').join('')+'</w:tr>';
 return '<w:tbl><w:tblPr><w:tblW w:w="9100" w:type="dxa"/><w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(k=>'<w:'+k+' w:val="single" w:sz="4" w:color="B0BBC5"/>').join('')+'</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="80" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'+cols+'</w:tblGrid>'+tr(s.head,true)+s.rows.map(r=>tr(r,false)).join('')+'</w:tbl>';
}
const decl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', wns='http://schemas.openxmlformats.org/wordprocessingml/2006/main',rels='http://schemas.openxmlformats.org/package/2006/relationships',office='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
function files(n){
 const body=para(n.title,'Title')+para(n.subtitle,'Subtitle')+lines(n).slice(2).map(x=>para(x)).join('')+n.sections.map(s=>para(s.title,'Heading1')+(s.head?wordTable(s):s.items.map(v=>para('• '+v)).join(''))).join('');
 const styles=[['Normal',22,false,0],['Title',36,true,0],['Subtitle',28,true,80],['Heading1',26,true,180],['TableHead',20,true,0],['TableBody',20,false,0]].map(([id,z,b,before])=>'<w:style w:type="paragraph" w:styleId="'+id+'"'+(id==='Normal'?' w:default="1"':'')+'><w:name w:val="'+id+'"/>'+(id==='Normal'?'':'<w:basedOn w:val="Normal"/>')+'<w:pPr>'+(id==='Heading1'?'<w:keepNext/>':'')+'<w:spacing w:before="'+before+'" w:after="'+(id.startsWith('Table')?0:60)+'"/></w:pPr><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>'+(b?'<w:b/>':'')+'<w:sz w:val="'+z+'"/><w:szCs w:val="'+z+'"/></w:rPr></w:style>').join('');
 return {
 '[Content_Types].xml':decl+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
 '_rels/.rels':decl+'<Relationships xmlns="'+rels+'"><Relationship Id="rId1" Type="'+office+'/officeDocument" Target="word/document.xml"/></Relationships>',
 'word/document.xml':decl+'<w:document xmlns:w="'+wns+'"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1403" w:bottom="1134" w:left="1403" w:header="567" w:footer="567"/></w:sectPr></w:body></w:document>',
 'word/_rels/document.xml.rels':decl+'<Relationships xmlns="'+rels+'"><Relationship Id="rId1" Type="'+office+'/styles" Target="styles.xml"/></Relationships>',
 'word/styles.xml':decl+'<w:styles xmlns:w="'+wns+'">'+styles+'</w:styles>'
 };
}
// ZIP STORED/CRC32; Office parts use UTF-8. No third-party library or network.
const enc=new TextEncoder(),crcTable=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc(b){let c=0xffffffff;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function zip(parts){
 const local=[],central=[];let offset=0,total=0;
 const push=(size,fields)=>{const a=new Uint8Array(size),d=new DataView(a.buffer);for(const [at,len,v] of fields)len===2?d.setUint16(at,v,true):d.setUint32(at,v,true);return a};
 for(const [name,content] of Object.entries(parts)){
  const nm=enc.encode(name),b=enc.encode(content),c=crc(b),l=push(30,[[0,4,0x04034b50],[4,2,20],[6,2,0x800],[12,2,33],[14,4,c],[18,4,b.length],[22,4,b.length],[26,2,nm.length]]);
  const z=push(46,[[0,4,0x02014b50],[4,2,20],[6,2,20],[8,2,0x800],[14,2,33],[16,4,c],[20,4,b.length],[24,4,b.length],[28,2,nm.length],[42,4,offset]]);
  local.push(l,nm,b);central.push(z,nm);offset+=l.length+nm.length+b.length;total+=z.length+nm.length;
 }
 const count=Object.keys(parts).length,end=push(22,[[0,4,0x06054b50],[8,2,count],[10,2,count],[12,4,total],[16,4,offset]]);
 return new Blob([...local,...central,end],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
const docx=n=>zip(files(n));
const api={build,html,txt,docx,filename};if(node)module.exports=api;else root.Note56=api;
})(globalThis);
