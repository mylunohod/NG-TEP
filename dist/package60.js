(function(root){
'use strict';
const node=typeof module==='object',E=node?require('./rso-engine'):root.RSOEngine,noteAPI=()=>node?require('./note56'):root.Note56,Net=node?require('./net54'):root.Net54,S=node?require('./snapshot'):root.NGSnapshot,Eng=node?require('./engineering-engine'):root.Engineering19;
const VERSION=E.VERSION, enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true}),MAX=160*1024*1024;
const absent='Не задано / не подтверждено';
const PRE='Предварительный комплект для проверки ГИПом / профильным специалистом. Не для подачи в РСО без проверки и согласования исходных данных.';
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const txt=x=>x==null||x===''||typeof x==='number'&&!Number.isFinite(x)?absent:String(x).replace(/[\x00-\x1f\x7f]/g,' ').trim()||absent;
const num=x=>String(x).padStart(2,'0');
const safeName=x=>Array.from(String(x||'Контур').normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g,'_').replace(/\s+/g,' ')).slice(0,55).join('').replace(/^[ .]+|[ .]+$/g,'')||'Контур';
const safePath=x=>typeof x==='string'&&x.length>0&&x.length<=250&&!x.startsWith('/')&&!x.includes('\\')&&x.split('/').every(y=>y&&y!=='.'&&y!=='..'&&!/[<>:"|?*\x00-\x1f\x7f]/.test(y)&&!/^[ .]+$|[ .]$/.test(y));
const tbl=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc(b){let c=0xffffffff;for(const x of b)c=tbl[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function fields(size,list){const b=new Uint8Array(size),v=new DataView(b.buffer);for(const [at,n,value] of list)n===2?v.setUint16(at,value,true):v.setUint32(at,value,true);return b}
function bytes(x){if(typeof x==='string')return enc.encode(x);if(x instanceof Uint8Array)return x;if(x instanceof ArrayBuffer)return new Uint8Array(x);throw Error('Неверные данные файла ZIP.')}
function zip(parts){
 if(!Array.isArray(parts)||!parts.length||parts.length>1000)throw Error('Неверное количество файлов ZIP.');
 const names=new Set(),local=[],central=[];let off=0,cs=0;
 for(const p of parts){const {name}=p;if(!safePath(name)||names.has(name))throw Error('Некорректное имя или повтор файла ZIP.');names.add(name);
  const a=bytes(p.data),n=enc.encode(name),c=crc(a);if(off+a.length+cs>MAX)throw Error('Комплект превышает 160 МиБ; выберите меньше контуров.');
  const l=fields(30,[[0,4,0x04034b50],[4,2,20],[6,2,0x800],[12,2,33],[14,4,c],[18,4,a.length],[22,4,a.length],[26,2,n.length]]);
  const z=fields(46,[[0,4,0x02014b50],[4,2,20],[6,2,20],[8,2,0x800],[14,2,33],[16,4,c],[20,4,a.length],[24,4,a.length],[28,2,n.length],[42,4,off]]);
  local.push(l,n,a);central.push(z,n);off+=l.length+n.length+a.length;cs+=z.length+n.length;
 }
 const count=parts.length,end=fields(22,[[0,4,0x06054b50],[8,2,count],[10,2,count],[12,4,cs],[16,4,off]]);
 return new Blob([...local,...central,end],{type:'application/zip'});
}
// Strict reader for our own uncompressed, UTF-8 ZIP only. Not a general-purpose archive importer.
function verify(data){
 const b=bytes(data),v=new DataView(b.buffer,b.byteOffset,b.byteLength),u16=n=>v.getUint16(n,true),u32=n=>v.getUint32(n,true),fail=()=>{throw Error('Повреждён ZIP: структура, имя или CRC.');};
 if(b.length<22||b.length>MAX)fail();const e=b.length-22;if(u32(e)!==0x06054b50||u16(e+4)||u16(e+6)||u16(e+20))fail();
 const count=u16(e+10),co=u32(e+16);if(!count||count!==u16(e+8)||count>1000||co+u32(e+12)!==e)fail();
 const entries=new Map();let p=co,expected=0;
 for(let i=0;i<count;i++){
  if(p+46>e||u32(p)!==0x02014b50||u16(p+8)!==0x800||u16(p+10)!==0||u16(p+30)||u16(p+32))fail();
  const size=u32(p+24),checksum=u32(p+16),nl=u16(p+28),off=u32(p+42);if(u32(p+20)!==size||p+46+nl>e||off!==expected||off+30>co||u32(off)!==0x04034b50||u16(off+6)!==0x800||u16(off+8)!==0||u32(off+14)!==checksum||u32(off+18)!==size||u32(off+22)!==size||u16(off+26)!==nl||u16(off+28))fail();
  const name=dec.decode(b.subarray(p+46,p+46+nl)),localName=dec.decode(b.subarray(off+30,off+30+nl)),start=off+30+nl;
  if(!safePath(name)||entries.has(name)||name!==localName||start+size>co)fail();const payload=b.subarray(start,start+size);if(crc(payload)!==checksum)fail();
  entries.set(name,payload);expected=start+size;p+=46+nl;
 }
 if(p!==e||expected!==co)fail();return entries;
}
const current=s=>s.rso32||{active:0,profiles:[E.empty()]};
function choose(s,o){
 const cfg=current(s),p=o.profiles??cfg.profiles.map((_,i)=>i),k=o.keys??E.keys;
 if(!Array.isArray(p)||!p.length||!p.every(i=>Number.isSafeInteger(i)&&i>=0&&i<cfg.profiles.length)||new Set(p).size!==p.length)throw Error('Выберите один или несколько расчётных контуров.');
 if(!Array.isArray(k)||!k.length||!k.every(i=>E.keys.includes(i))||new Set(k).size!==k.length)throw Error('Выберите одну или несколько инженерных систем.');
 return {cfg,profiles:[...p].sort((a,b)=>a-b),keys:E.keys.filter(i=>k.includes(i))};
}
function selectSheets(all,labels,titles,includeScenario=true){
 const result={};
 const generic=new Set(['Проект',...(includeScenario?['Сценарий ЗУ','Сценарий из ЗУ']:[])]);
 for(const [name,rows] of Object.entries(all)){
  if(!name.startsWith('РСО ·')||!Array.isArray(rows)||!Array.isArray(rows[0]))continue;
  if(rows[0][0]!=='Контур'||rows[0][1]!=='Система')continue;
  result[name]=[rows[0],...rows.slice(1).filter(r=>labels.has(r[0])&&(titles.has(r[1])||generic.has(r[1])))];
 }
 if(!result['РСО · сводка']||!result['РСО · нагрузки']||!result['РСО · исходные данные']||!result['РСО · проверки'])throw Error('Не найдены текущие листы РСО. Обновите программу.');
 return result;
}
async function build(input,o={}){
 // Isolate from edits while the archive is being assembled; validate through the same importer.
 S.validate(input);
 const packed=S.pack([{id:'current',variant:'Текущий',snapshot:input}]),s=S.unpack(packed)[0].snapshot;
 const N=noteAPI();if(!N)throw Error('Модуль расчётной записки не загружен.');
 const includeSnapshot=o.includeSnapshot===true;
 const {cfg,profiles,keys}=choose(s,o),date=o.generatedAt??new Date().toISOString();
 if(typeof date!=='string'||!Number.isFinite(Date.parse(date)))throw Error('Неверная дата комплекта.');
 const sheetsFn=o.sheets||(s=>root.RSOUI.sheets(s)), writeExcel=o.writeExcel||(s=>root.NGExcel.write(s));
 const noteInputs=o.noteInputs||root.RSOUI?.noteFor60;
 const x=Eng.passport(s,s.gip?.normative?.quick||{}),parts=[],records=[],questionLines=[PRE,'Дата формирования: '+date,'Не заданные поля и лимиты не считаются нулями.','Ниже — вопросы по выбранным сетям и контурам.',''],sourceLines=[PRE,'Дата формирования: '+date,'Версия: '+VERSION,'Источник чисел — расчётное ядро ТЭП этой версии.',''],labels=new Set(),titles=new Set(),sourceSheet=[['Контур','Система','Дата формирования','Организация','Точка / граница','Режим','Документ расчёта','Основание запроса','Документ ТУ','Запись о проверке','Нормативный ориентир','Состояние сверки',...E.tuFields66.map(([,title])=>title)]],questionsSheet=[['Контур','Система','Статус','Что требуется подтвердить']];
 const add=(name,data)=>parts.push({name,data:bytes(data)});
 for(const i of profiles){
  const p=cfg.profiles[i],a=E.assess(s,p,x),label=(i+1)+' · '+(p.label||'Контур');labels.add(label);
  const folder='Расчётные_записки/'+num(i+1)+'_'+safeName(p.label)+'/';
  for(const k of keys){
   const sys=a.systems[k],r=Net.row(k,sys),c=sys.c||{};
   titles.add(r.title);titles.add(sys.title);
   const args={version:VERSION,generatedAt:date.slice(0,10)};if(noteInputs)args.inputs=noteInputs(s,k,sys);
   const note=N.build(a,k,args),filename=folder+num(E.keys.indexOf(k)+1)+'_'+safeName(sys.short||k)+'.docx';
   add(filename,new Uint8Array(await N.docx(note).arrayBuffer()));
   const status=r.status,missing=[...new Set([...(a.issue?[a.issue]:[]),...(r.missing||[]),...(r.warnings||[]),...(r.na?['Подтвердить основание неприменимости профильным специалистом.']:[]),'Сверить актуальные нормы и требования конкретной РСО.'])],ref=[label,sys.title,date,c.org||null,c.point||null,c.mode||'auto',c.basis||null,c.basis34||null,c.tuRef||null,c.check34||null,sys.ref||null,sys.review||null,...E.tuFields66.map(([f])=>c[f]||null)];
   sourceSheet.push(ref);
   questionLines.push(label+' / '+sys.title,'Статус: '+status,...missing.map(z=>'• '+txt(z)),'');
   sourceLines.push(label+' / '+sys.title,...sourceSheet[0].slice(2).map((n,j)=>n+': '+txt(ref[j+2])),'');
   questionsSheet.push(...missing.map(q=>[label,sys.title,status,q]));
   records.push({profileIndex:i,label,system:k,title:sys.title,file:filename,status,point:c.point||null,organization:c.org||null,basis:c.basis||null,requestBasis:c.basis34||null,tuRef:c.tuRef||null,tuDocument:Object.fromEntries(E.tuFields66.map(([f])=>[f,c[f]||null])),review:sys.review,calculated:r.calc??null,calculatedUnit:r.calcUnit??null,request:r.request??null,requestUnit:r.requestUnit??null,limit:r.limit??null,limitUnit:r.limitUnit??null,questions:missing});
  }
 }
 const workbook=selectSheets(sheetsFn(s),labels,titles,keys.length===E.keys.length);
 const Kit=node?require('./kit64'):root.Kit64,kitOpts={profiles,keys},kitSheets=Kit?.sheets(s,kitOpts)||{};
 const fullSelection=profiles.length===cfg.profiles.length&&keys.length===E.keys.length;
 // The all-profile coverage ledger can expose other contours: add only for an explicitly complete selection.
 const Power=node?require('./power60'):root.Power60,Climate=node?require('./profiles60'):root.Profiles60;
 const globalSheets=fullSelection&&Power?Power.sheets(s,undefined,x):{};
 // Only project-region tabular climate; no per-contour temperatures or assumptions are exported from unselected profiles.
 const climateSheet=Climate?{'РСО · климат':[['Общепроектный параметр','Значение','Основание'],['Статус','Справочно','Станция и назначение подлежат проверке специалистом; ГСОП уточняется по расчётной температуре внутри выбранного корпуса.'],...Climate.climateRows(s.opt.region,null,8),...Climate.climateRows(s.opt.region,null,10).filter(r=>r[0].includes('периода'))]}:{};
 if(workbook['РСО · сводка'].length!==1+records.length)throw Error('Сводка и состав комплекта не согласованы.');
 const exportRows=[['Параметр','Значение'],['Статус',PRE],['Версия',VERSION],['Дата формирования',date],['Контуры',profiles.map(i=>(i+1)+' · '+(cfg.profiles[i].label||'Контур')).join('; ')],['Системы',keys.map(k=>E.groups[k].title).join('; ')],['Прочерк / пустая ячейка','Значение отсутствует или не подтверждено. Не ноль.'],['Границы','Нагрузки и пики по разным точкам не суммируются.']];
 add('Сводка_нагрузок_РСО.xlsx',new Uint8Array(await writeExcel({'РСО · о комплекте':exportRows,...workbook,...globalSheets,...climateSheet,...kitSheets,'РСО · источники':sourceSheet,'РСО · открытые вопросы':questionsSheet}).arrayBuffer()));
 add('Реестр_источников.txt',sourceLines.join('\r\n'));
 add('Открытые_вопросы.txt',questionLines.join('\r\n'));
 if(Kit)add('Ведомость_исходных_данных.txt',Kit.text(s,kitOpts));
 if(includeSnapshot)add('Для_внутреннего_использования/Проект_восстановление.json',JSON.stringify(packed,null,2));
 add('00_Прочитать.txt',[
 PRE,'Дата: '+date,'Версия калькулятора: '+VERSION,'Объект: '+txt(s.opt.name),'Контуры: '+profiles.length+'; систем: '+keys.length+'; записок: '+records.length+'.','', 
 'Сводка_нагрузок_РСО.xlsx — выбранные контуры/системы, их исходные значения, расчёты и открытые вопросы; справочный климат.',fullSelection?'Глобальная ведомость вводов/режимов ЭОМ и границ всех сетей включена; это не суммарный максимум.':'Глобальная ведомость всех контуров не включена: выбран частичный комплект.',
 'Расчётные_записки — отдельный DOCX по каждой паре «контур / система».',
 'Реестр_источников.txt и Открытые_вопросы.txt — основания и незакрытые вопросы.',
 'Ведомость_исходных_данных.txt и отдельный лист ведомости в Excel — документы, сведения и причины уточнений для выбранных сетей и контуров.',
 includeSnapshot?'Для_внутреннего_использования/Проект_восстановление.json — ПОЛНЫЙ снимок проекта, включает все контуры, даже не выбранные. Не передавайте этот файл третьим лицам без проверки содержимого. Импорт JSON осуществляется в отчётах.':'Полный внутренний JSON проекта не включён. Для резервного копирования воспользуйтесь разделом «Отчёты».',
 'Перед передачей и подачей уточните формы и комплект приложений по требованиям конкретной РСО; получите проверку ГИПа.',
 'Пустые поля не равны нулю. Значения из разных точек и режимов нельзя автоматически складывать.',
 'Комплект содержит локальные данные проекта и может содержать сведения о заявителе. Проверьте конфиденциальность перед отправкой.'
 ].join('\r\n'));
 const manifest={schema:'NG_RSO_PACKAGE_060',version:VERSION,generatedAt:date,project:s.opt.name,status:PRE,selection:{profiles,keys},includesGlobalLedger:fullSelection&&!!Power,includeSnapshot,snapshot:includeSnapshot?'Полный проект; внутреннее использование':null,confidentiality:'Проверить персональные и другие закрытые сведения перед передачей. Внутренний снимок, если включён, содержит все контуры.',records,files:parts.map(p=>({name:p.name,bytes:p.data.length,crc32:crc(p.data).toString(16).padStart(8,'0')}))};
 add('Состав_комплекта.json',JSON.stringify(manifest,null,2));
 const blob=zip(parts);verify(await blob.arrayBuffer());
 return {blob,filename:'РСО_предварительно_'+safeName(s.opt.name)+'_'+VERSION+'_'+date.slice(0,10)+'.zip',manifest};
}
function mount(host,opts){
 if(!host||typeof opts?.read!=='function'||typeof opts.download!=='function')return;
 const initial=opts.read(),cfg=current(initial),signature=c=>JSON.stringify(c.profiles.map(p=>[p.label,p.scope,p.detail,p.cad,p.address])),profileStamp=signature(cfg);
 if(host.dataset.package60==='1')return;host.dataset.package60='1';host.classList.add('package60');
 host.innerHTML='<details><summary>Комплект РСО · ZIP</summary><p class="p60warning">Предварительно, не для подачи без проверки. По умолчанию полный JSON не включён. Перед отправкой проверьте содержимое на персональные и закрытые сведения.</p><form class="p60form"><fieldset><legend>Контуры</legend>'+cfg.profiles.map((p,i)=>'<label><input type="checkbox" name="profile" value="'+i+'" '+(cfg.active===i?'checked':'')+'> '+esc((i+1)+' · '+(p.label||'Контур'))+'</label>').join('')+'<button type="button" data-p60-all="profile">Выбрать все контуры</button></fieldset><fieldset><legend>Инженерные системы</legend>'+E.keys.map(k=>'<label><input type="checkbox" name="system" value="'+esc(k)+'" checked> '+esc(E.groups[k].title)+'</label>').join('')+'<button type="button" data-p60-all="system">Выбрать все системы</button></fieldset><div><label class="p60snapshot"><input type="checkbox" name="snapshot"> Включить полный внутренний JSON проекта (все контуры, не для передачи РСО)</label><button type="submit" class="primary">Скачать предварительный ZIP</button><p class="p60status" role="status" aria-live="polite"></p></div></form></details>';
 const form=host.querySelector('form'),status=host.querySelector('.p60status');
 form.querySelectorAll('[data-p60-all]').forEach(b=>b.onclick=()=>form.querySelectorAll('input[name="'+b.dataset.p60All+'"]').forEach(x=>x.checked=true));
 form.onsubmit=async ev=>{ev.preventDefault();const button=form.querySelector('button[type="submit"]');button.disabled=true;status.textContent='Подготавливаю расчётные записки и сводку…';
  try{const source=opts.read(),c=current(source);if(source!==initial||signature(c)!==profileStamp)throw Error('Контуры изменились. Откройте раздел повторно.');
   const f=new FormData(form),out=await build(source,{profiles:f.getAll('profile').map(Number),keys:f.getAll('system'),includeSnapshot:f.has('snapshot'),noteInputs:opts.noteInputs});opts.download(out.blob,out.filename);status.textContent='Скачивание архива запущено: '+out.manifest.records.length+' записок. CRC и состав проверены.';}
  catch(e){status.textContent=e.message||String(e)}finally{button.disabled=false}
 };
}
const api={build,mount,zip,verify,crc,selectSheets,PRE,choose};
if(node)module.exports=api;else root.Package60=api;
})(globalThis);
