/* Read-only document workbook inspector. The project backup reader/writer remains NGExcel. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Intake781Xlsx=api})(globalThis,function(root){
'use strict';
const LIMIT=Object.freeze({file:20*1024*1024,unpacked:64*1024*1024,entries:4096,sheets:30,rows:2000,cells:24000,cellText:12000});
const decoder=new TextDecoder('utf-8',{fatal:true});
const fail=msg=>{throw Error(msg)};
function crc(a){let c=-1;for(let b of a){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^-1)>>>0}
function zipIndex(bytes){
 const a=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),d=new DataView(a.buffer,a.byteOffset,a.byteLength),n=a.length;
 if(n<22||n>LIMIT.file)fail('Неверный размер XLSX (до 20 МиБ).');
 let end=n-22;for(;end>=Math.max(0,n-65557);end--)if(d.getUint32(end,true)===0x06054b50&&end+22+d.getUint16(end+20,true)===n)break;
 if(end<Math.max(0,n-65557))fail('Нет корректного каталога ZIP.');
 const total=d.getUint16(end+10,true),start=d.getUint32(end+16,true),size=d.getUint32(end+12,true);
 if(d.getUint16(end+4,true)||d.getUint16(end+6,true)||d.getUint16(end+8,true)!==total||!total||total>LIMIT.entries||start+size!==end)fail('Неподдерживаемый каталог ZIP.');
 const out=new Map();let p=start,budget=LIMIT.unpacked;
 for(let i=0;i<total;i++){
  if(p+46>end||d.getUint32(p,true)!==0x02014b50)fail('Повреждён каталог ZIP.');
  const flags=d.getUint16(p+8,true),method=d.getUint16(p+10,true),checksum=d.getUint32(p+16,true),packed=d.getUint32(p+20,true),unpacked=d.getUint32(p+24,true),nl=d.getUint16(p+28,true),el=d.getUint16(p+30,true),cl=d.getUint16(p+32,true),off=d.getUint32(p+42,true);
  if(!nl||p+46+nl+el+cl>end||d.getUint16(p+34,true)||flags&1||![0,8].includes(method)||unpacked===0xffffffff||packed===0xffffffff||(budget-=unpacked)<0)fail('Неподдерживаемый ZIP или превышен лимит распаковки.');
  const name=decoder.decode(a.slice(p+46,p+46+nl));if(!name||name.includes('\\')||name.startsWith('/')||name.split('/').some(k=>k==='..'||k==='.')||out.has(name)||off+30>start||d.getUint32(off,true)!==0x04034b50)fail('Неверная структура ZIP.');
  const ln=d.getUint16(off+26,true),le=d.getUint16(off+28,true),base=off+30+ln+le;
  if(base+packed>start||decoder.decode(a.slice(off+30,off+30+ln))!==name||d.getUint16(off+8,true)!==method||d.getUint16(off+6,true)!==flags)fail('Несогласованный локальный заголовок ZIP.');
  out.set(name,{base,packed,unpacked,method,checksum});p+=46+nl+el+cl;
 }
 if(p!==end)fail('Неверная длина каталога ZIP.');
 return {entries:out,async read(name){
  const e=out.get(name);if(!e)fail('Часть XLSX отсутствует: '+name);
  let b=a.slice(e.base,e.base+e.packed);
  if(e.method===8){
   if(typeof DecompressionStream==='undefined')fail('Браузер не поддерживает распаковку XLSX.');
   const r=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();b=new Uint8Array(e.unpacked);let pos=0;
   try{while(true){const {done,value}=await r.read();if(done)break;if(pos+value.length>b.length)fail('Размер распакованной части не соответствует каталогу.');b.set(value,pos);pos+=value.length}if(pos!==b.length)fail('Неполная распаковка XLSX.')}
   catch(err){await r.cancel().catch(()=>{});throw err}
  }
  if(b.length!==e.unpacked||crc(b)!==e.checksum)fail('Нарушена целостность XLSX.');
  return decoder.decode(b);
 }};
}
const kids=(n,k)=>Array.from(n?.children||[]).filter(x=>x.localName===k);
const all=(n,k)=>Array.from(n?.getElementsByTagNameNS('*',k)||[]);
const first=(n,k)=>kids(n,k)[0]||null;
const text=(n,k)=>first(n,k)?.textContent;
function xml(raw,parse){
 if(/<!DOCTYPE|<!ENTITY/i.test(raw))fail('Внешние XML-сущности не разрешены.');
 const x=parse(raw);if(!x?.documentElement||all(x,'parsererror').length||x.documentElement.localName==='parsererror')fail('Повреждён XML XLSX.');
 return x.documentElement;
}
function targetPath(target,base='xl'){
 if(typeof target!=='string'||!target||/[\\?#:%]/.test(target))fail('Внешняя или повреждённая ссылка XLSX.');
 const out=target.startsWith('/')?[]:base.split('/');
 for(const part of target.split('/')){if(!part||part==='.')continue;if(part==='..'){if(!out.length)fail('Ссылка выходит за границы XLSX.');out.pop()}else out.push(part)}
 const result=out.join('/');if(!result.startsWith('xl/'))fail('Ссылка выходит за каталог книги.');return result;
}
const builtinDate=new Set([14,15,16,17,18,19,20,21,22,27,28,29,30,31,32,33,34,35,36,45,46,47,50,51,52,53,54,55,56,57,58]);
function formatKind(id,custom){
 if(builtinDate.has(id))return 'date';
 if(id===9||id===10)return 'percent';
 if(custom===undefined)return 'number';
 const s=String(custom).replace(/"[^"]*"|\\.|_.|\*./g,'').replace(/\[(?:[^\]]+)\]/g,x=>/^\[(?:h+|m+|s+)\]$/i.test(x)?x:'');
 if(/%/.test(s))return 'percent';
 if(/[ymdhs]/i.test(s))return 'date';
 return 'number';
}
function cellAddress(s){const m=/^([A-Z]{1,3})([1-9]\d{0,6})$/.exec(s||'');if(!m)return null;let col=0;for(const c of m[1])col=col*26+c.charCodeAt(0)-64;const row=Number(m[2]);return col<=16384&&row<=1048576?{col,row,address:s}:null}
function parseCell(c,strings,styles){
 const pos=cellAddress(c.getAttribute('r'));if(!pos)fail('Некорректный адрес ячейки XLSX.');
 const type=c.getAttribute('t')||'n',raw=text(c,'v'),f=first(c,'f'),formula=f?{expression:f.textContent||'',type:f.getAttribute('t')||'normal',cached:raw!==undefined&&raw!==''}:null;
 const style=c.getAttribute('s')||'0';const kind=styles[Number(style)]||'unknown';let value=null,warning='';
 if(type==='inlineStr')value=all(first(c,'is'),'t').map(x=>x.textContent).join('');
 else if(type==='s'){
  const i=/^\d+$/.test(raw??'')?Number(raw):-1;if(!Number.isSafeInteger(i)||i<0||i>=strings.length)fail('Неверная ссылка на общую строку XLSX.');value=strings[i];
 }else if(type==='str')value=raw??null;
 else if(type==='n'){if(raw!==undefined&&raw!==''){if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw)||!Number.isFinite(Number(raw)))warning='Некорректное число';else value=Number(raw)}}
 else if(type==='d')warning='Дата, не числовой показатель';
 else if(type==='b')warning='Логическое значение, не число';
 else if(type==='e')warning='Ошибка формулы Excel';
 else warning='Неподдерживаемый тип ячейки';
 if(type==='n'&&kind!=='number'&&value!==null)warning=kind==='date'?'Формат даты или времени':kind==='percent'?'Процентный формат; требуется явное согласование единицы':'Неизвестный числовой формат';
 if(formula&&!formula.cached){value=null;warning='Формула без сохранённого результата';}
 if(typeof value==='string'&&value.length>LIMIT.cellText){value=null;warning='Длинная ячейка не импортирована';}
 return {...pos,type,value,formula,format:kind,warning};
}
async function inspect(file,opts={}){
 if(file?.size>LIMIT.file)fail('Файл превышает 20 МиБ.');
 const bytes=file?.arrayBuffer?await file.arrayBuffer():file,zip=zipIndex(bytes);
 const parse=opts.parseXML||(raw=>new root.DOMParser().parseFromString(raw,'application/xml'));
 const read=async n=>xml(await zip.read(n),parse);
 const book=await read('xl/workbook.xml'),rels=await read('xl/_rels/workbook.xml.rels');
 const relations=new Map();for(const r of all(rels,'Relationship')){const id=r.getAttribute('Id');if(relations.has(id))fail('Повторная связь XLSX.');relations.set(id,r)}
 const strings=zip.entries.has('xl/sharedStrings.xml')?all(await read('xl/sharedStrings.xml'),'si').map(x=>all(x,'t').map(t=>t.textContent).join('')):[];
 let styles=['number'];
 if(zip.entries.has('xl/styles.xml')){
  const st=await read('xl/styles.xml'),fm=new Map(all(st,'numFmt').map(x=>[Number(x.getAttribute('numFmtId')),x.getAttribute('formatCode')]));
  styles=kids(first(st,'cellXfs'),'xf').map(x=>{const id=Number(x.getAttribute('numFmtId')||0);return formatKind(id,fm.get(id))});
 }
 const sheetNodes=kids(first(book,'sheets'),'sheet'),sheets=[],warnings=[];let totalCells=0;
 if(sheetNodes.length>LIMIT.sheets)warnings.push('Просмотрено не более '+LIMIT.sheets+' листов; проверьте остаток отдельно.');
 for(const [index,sh] of sheetNodes.slice(0,LIMIT.sheets).entries()){
  const name=sh.getAttribute('name')||'Лист '+(index+1),visibility=sh.getAttribute('state')||'visible',rid=sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||sh.getAttribute('r:id'),rel=relations.get(rid);
  if(!rel||rel.getAttribute('TargetMode')==='External'||!String(rel.getAttribute('Type')).endsWith('/worksheet')){warnings.push(name+': не обычный лист данных; пропущен.');continue}
  const path=targetPath(rel.getAttribute('Target')),sheet=await read(path),data=first(sheet,'sheetData'),merges=all(sheet,'mergeCell').map(x=>x.getAttribute('ref')).filter(Boolean).slice(0,2000),rows=[],seen=new Set(),rowNodes=kids(data,'row');
  let truncated=rowNodes.length>LIMIT.rows;
  for(const row of rowNodes.slice(0,LIMIT.rows)){
   const r=Number(row.getAttribute('r'));if(!Number.isSafeInteger(r)||r<1||r>1048576)fail('Неверный номер строки XLSX.');
   const cells=[];
   for(const c of kids(row,'c')){
    if(++totalCells>LIMIT.cells){truncated=true;break;}
    const v=parseCell(c,strings,styles);
    if(v.row!==r||seen.has(v.address))fail('Повторение или неверная строка ячейки XLSX.');
    seen.add(v.address);
    if(v.value!==null||v.formula||v.warning)cells.push(v);
   }
   if(cells.length)rows.push({row:r,cells:cells.sort((a,b)=>a.col-b.col)});
   if(totalCells>LIMIT.cells)break;
  }
  if(truncated)warnings.push(name+': лимит строк или ячеек; результат неполный.');
  sheets.push({name,visibility,rows,merges,truncated});
  if(totalCells>LIMIT.cells)break;
 }
 return {sheets,warnings,truncated:sheets.length<sheetNodes.length||sheets.some(s=>s.truncated)};
}
return Object.freeze({inspect,zipIndex,cellAddress,formatKind,targetPath,parseCell,LIMIT});
});
