/* Сверка расшифровок активного варианта. Все итоги производные. */
(function(root){
'use strict';
const X=Decision35Core,fmt=n=>Number.isFinite(n)?n.toLocaleString('ru-RU',{maximumFractionDigits:2}):'—',round=n=>+n.toFixed(6);
const defs={
business:['Коммерция','Код группы|Функция|Площадь, м²|Ед.|Объём|Ед. на место|Норма и строка|Лист|Город','Мест','Одна строка на расчётную группу. Площади должны покрыть всю коммерцию. Объём разделите на число единиц на место. Округление вверх по каждой строке. Основание и единицу выберите по функции.'],
places:['Машино-места','Участок|Очередь|Стоянка|Уровень|Номер|Вид|Граница|Тип|МГН|ЭЗС|Резерв|Документ|Лист','В зачёте','Участок — полный кадастровый номер. Вид — Д (длительное), Г (гостевое) или К (коммерция). Граница — внутри или вне. Тип — открытая, подземная или крытая. МГН, ЭЗС и резерв задайте как 1 или 0. Резерв здесь означает дополнительные места вне проектного зачёта. Номера должны быть уникальны в пределах стоянки и уровня на участке, в том числе между очередями.'],
floor:['Этажи и секции','Дом №|Очередь|Секция|Этаж|Надземная, м²|Квартиры, м²|Коммерция, м²|Квартир|Документ и лист','Остаток, м²','Укажите порядковый номер дома из ТЭП. Внесите по одной строке на этаж каждой секции. Включите нежилые этажи с явными нулями. Сверка выполняется отдельно по каждому дому.'],
facade:['Фасады и стоимость','Дом №|Очередь|Секция|Этаж|Участок стены|Система|База|Стена, м²|Проёмы, м²|Материал, ₽/м²|Монтаж, ₽/м²|Окна, ₽/м²|Монтаж окон, ₽/м²|Город|Дата цен|НДС|Состав и источник|Лист','Отделка, м²|Материалы, ₽|Работа, ₽|Заполнение с работой, ₽|Всего, ₽','База — брутто или нетто. Введите открытую стену без примыканий. Проёмы вычитаются только из брутто. Цены в одной базе НДС, дата ГГГГ-ММ-ДД. Стоимость окон с монтажом входит в итог. Для сравнения систем сохраните копию варианта.'],
connections:['Заявки и ТУ','Система|Очередь|Точка|Режим|Ед. расчёта|Расчёт|Ед. заявки|Заявка|Ед. ТУ|Лимит|ТУ и лист|Основание заявки','Запас к заявке|Заявка минус расчёт','Одна строка на точку, очередь, систему и режим. Не складывайте очереди с общим лимитом. Допустимы м³/сут, м³/ч, л/с, кВт, кВА, Гкал/ч и шт. Указывайте только сопоставимые режимы. Без ТУ оставьте лимит и реквизиты пустыми.']
};
const eq=(a,b)=>a!=null&&b!=null&&Math.abs(a-b)<.000001;
const idkey=a=>JSON.stringify(a.map(v=>String(v).normalize('NFKC').toLowerCase().replace(/\s+/g,'').replace(/^0+(?=\d)/,'')));
const sum=(a,i)=>round(a.reduce((n,r)=>n+r[i],0));
function decode(id,text,s,m){
 const [title,head,tail,hint]=defs[id],cols=head.split('|'),extra=tail.split('|'),city=Regional.profile(s.opt).city;
 const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(l=>l.trim()),rows=[],seen=new Set(),v=m.v,calc={},errors=[];
 const report={id,title,cols,extra,hint,rows,calc,summary:'Нет ведомости',problem:''};
 if(!lines.length)return report;
 let at=0;
 const fail=t=>{throw Error((at?'Строка '+at+'. ':'')+t)};
 const unique=keys=>{const key=idkey(keys);if(seen.has(key))fail('Повторяется идентификатор. Проверьте номер и принадлежность.');seen.add(key)};
 try{
 if(text.length>600000||lines.length>5001)fail('Превышен размер таблицы.');
 for(const line of lines){
 at++;const a=line.split(line.includes('\t')?'\t':';').map(t=>t.trim());
 if(at===1&&a.join('|')===head)continue;
 if(a.length!==cols.length)fail('Нужно столбцов — '+cols.length+', получено '+a.length+'.');
 a.forEach((t,i)=>{if((!t&&!(id==='connections'&&[8,9,10].includes(i)))||t.length>240)fail('Заполните поле «'+cols[i]+'» (до 240 знаков).')});
 const num=(i,whole=false,pos=false)=>{const n=X.nonneg(a[i]);if(n==null||n>1e9||(whole&&!Number.isSafeInteger(n))||(pos&&n===0))fail('Проверьте «'+cols[i]+'».');a[i]=n;return n};
 const one=(i,values)=>{if(!values.includes(a[i]))fail(cols[i]+' — '+values.join(', '))};
 if(id==='business'){
 unique([a[0]]);one(8,[city]);num(2,false,true);num(4);num(5,false,true);
 if(a[3]==='м² общей площади'&&!eq(a[2],a[4]))fail('База общей площади не совпадает с экспликацией.');
 const decimalPair=v=>{let [m,e]=String(v).split('e'),[u,f='']=m.split('.');return [BigInt(u+f),f.length-Number(e||0)]};
 const [x,p]=decimalPair(a[4]),[y,q]=decimalPair(a[5]),den=y*10n**BigInt(Math.max(0,p-q)),numr=x*10n**BigInt(Math.max(0,q-p));
 const qty=Number((numr+den-1n)/den);if(!Number.isSafeInteger(qty)||qty>1e8||a[4]>0&&qty===0)fail('Проверьте норму.');a.push(qty);
 }
 if(id==='places'){
 unique([a[0],a[2],a[3],a[4]]);one(5,['Д','Г','К']);one(6,['внутри','вне']);one(7,['открытая','подземная','крытая']);
 for(let i=8;i<=10;i++){one(i,['0','1']);num(i)}a.push(1-a[10]);
 }
 if(id==='floor'||id==='facade'){
 const h=s.houses[num(0,true,true)-1];if(!h)fail('Не найден дом.');num(3,true,true);
 if(X.n(h.floors)>0&&a[3]>X.n(h.floors))fail('Этаж выше заданного в ТЭП.');
 unique([a[0],a[2],a[3],...(id==='facade'?[a[4]]:[])]);
 if(id==='floor'){
 const net=round(num(4,false,true)-num(5)-num(6));num(7,true);
 if(net<0||(!a[5]!==!a[7]))fail('Сверьте состав площадей и число квартир.');a.push(net);
 }else{
 one(6,['нетто','брутто']);one(13,[city]);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(a[14])||isNaN(Date.parse(a[14]))||new Date(a[14]).toISOString().slice(0,10)!==a[14])fail('Проверьте дату цен.');
 for(let i=7;i<=12;i++)num(i);
 const cl=round(a[7]-(a[6]==='брутто'?a[8]:0));
 if(cl<0||cl+a[8]<=0)fail('Проверьте площадь проёмов.');
 const material=cl*a[9]+a[8]*a[11],labor=cl*a[10]+a[8]*a[12];
 if(material+labor>9e12)fail('Проверьте размерность цен.');
 a.push(cl,round(material),round(labor),round(a[8]*(a[11]+a[12])),round(material+labor));
 }}
 if(id==='connections'){
 unique(a.slice(0,4));one(4,['м³/сут','м³/ч','л/с','кВт','кВА','Гкал/ч','шт.']);one(6,[a[4]]);
 num(5);num(7);let gap=null;
 if(a[9]||a[8]||a[10]){one(8,[a[4]]);num(9);if(!a[10])fail('Укажите ТУ и лист.');gap=round(a[9]-a[7]);}
 else errors.push('Не по всем точкам есть ТУ.');
 if(gap<0||a[7]<a[5])errors.push('Проверьте дефицит по точке '+a[2]+'.');
 a.push(gap,round(a[7]-a[5]));
 }
 rows.push(a);
 }
 if(!rows.length)return report;
 if(id==='business'){
 const area=sum(rows,2),need=sum(rows,9);
 if(!eq(area,v.commercial))errors.push('Сумма площадей '+fmt(area)+' м². В ТЭП '+fmt(v.commercial)+' м².');
 else calc.publicNeed=need;
 report.summary=fmt(area)+' м² · '+need+' м/м по введённым ставкам';
 }
 if(id==='places'){
 const ok=rows.filter(a=>a[13]);
 for(const [k,type] of [['long','Д'],['short','Г'],['publicActual','К']]){
 const part=ok.filter(a=>a[5]===type);calc[k]=part.length;calc[k==='publicActual'?'publicIn':k+'In']=part.filter(a=>a[6]==='внутри').length;}
 calc.openGuest=ok.filter(a=>a[5]==='Г'&&a[7]==='открытая').length;
 report.summary='В зачёте '+ok.length+' · Д '+calc.long+' / Г '+calc.short+' / К '+calc.publicActual+' · в т. ч. МГН '+sum(ok,8)+', ЭЗС '+sum(ok,9)+', под землёй '+ok.filter(r=>r[7]==='подземная').length+', открытых '+ok.filter(r=>r[7]==='открытая').length+' · сверх зачёта '+sum(rows,10);
 }
 if(id==='floor'){
 m.vs.forEach((h,i)=>{const a=rows.filter(r=>r[0]===i+1);
 for(const [k,j]of [['gfa',4],['area',5],['commercial',6],['apartments',7]])if(!a.length||!eq(sum(a,j),h[k]))errors.push('Дом '+(i+1)+' · '+cols[j]+' по этажам '+(a.length?fmt(sum(a,j)):'—')+', в ТЭП '+fmt(h[k])+'.');
 for(const sec of new Set(a.map(r=>idkey([r[2]])))){const floors=a.filter(r=>idkey([r[2]])===sec).map(r=>r[3]);if(floors.length!==Math.max(...floors))errors.push('Есть пропуски этажей в секции '+a.find(r=>idkey([r[2]])===sec)[2]+'.')}
 });
 report.summary=fmt(sum(rows,4))+' м² · '+sum(rows,7)+' квартир · сверить с планами';
 }
 if(id==='facade'){
 if(new Set(rows.map(a=>a[15])).size>1||new Set(rows.map(a=>a[14])).size>1)errors.push('Разные даты или НДС. Сумма не выводится.');
 report.summary=fmt(sum(rows,18))+' м² отделки · '+(errors.length?'сверить ставки':fmt(sum(rows,22))+' ₽ по введённым стенам, включая проёмы');
 }
 if(id==='connections')report.summary='Точек с режимами — '+rows.length+'. Запас по каждой строке дан в её единицах.';
 }catch(e){report.invalid=true;report.problem=e.message;report.rows=[];report.summary='Пересчёт недоступен';return report}
 report.problem=[...new Set(errors)].join(' ');return report;
}
function review(s,m){
 return Object.keys(defs).map(k=>{
 const r=decode(k,s.decision35?.register37?.[k]||'',s,m);
 if(k==='places'&&r.rows.length&&s.decision35?.land?.main?.cad){
 const land=s.decision35.land,plots=[land.main,...(land.mode==='project'?land.parts:[])].map(p=>p.cad);
 if(r.rows.some(a=>a[6]==='внутри'&&!plots.includes(a[0])))r.problem='Проверьте кадастровые номера мест внутри ЗУ по активному контуру.';
 }
 if(!r.problem&&Object.keys(r.calc).length){
 if(s.opt.scope==='separate')r.problem='Ведомость по всему ЖК. Требуется разбивка по ЗУ.';
 else if(Object.entries(r.calc).some(([key,val])=>!eq(val,key==='openGuest'?X.n(s.audit?.openGuest):m.v[key])))r.problem='Ведомость расходится с вводом ТЭП. Сверьте и примените её повторно.';
 }
 return r});
}
function guard(p,reports,m){
 for(const r of reports.slice(0,2))if(r.problem){p.inconsistent=true;p.conflicts.push(r.problem);p.state='conflict'}
 for(const fact of p.facts)if(fact.reserve>fact.value){p.inconsistent=true;p.conflicts.push('Резерв превышает число мест.');p.state='conflict'}
 if(m.v.commercial>0&&!reports[0].rows.length&&m.v.publicNeed!=null){p.missing.push('Нет расшифровки коммерции по функциям.');if(p.state==='confirmed')p.state='missing'}
}
const stages=z=>['dpt','pd'].flatMap(stage=>(Regional.tver(z.s.opt)?['none','confirmed']:['none']).map(reduction=>{
 const s=z.s,o=Model.options(s,{...s.opt,stage,reduction}),c=Model.aggregate(s.houses,o,s.shared,s.audit).c;
 return [stage==='pd'?'ПД':'ДПТ',reduction==='none'?'База':'−20% условно',c.pop,c.l,c.g,c.total,c.insideL,c.insideG];
}));
const scopeHead=['Стадия','Режим','Жителей','Длит.','Гост.','Жильё','Длит. в ЗУ','Гост. в ЗУ'];
function footprint(z){return z.m.vs.map((h,i)=>{
 const f=X.places(z.s.houses[i].floors),cap=f&&h.footprint>0?round(f*h.footprint):null;
 return [h.name,f,h.footprint,cap,h.gfa,cap!=null&&h.gfa!=null?round(cap-h.gfa):null]})}
const floorHead=['Дом','Этажей','Пятно, м²','Пятно × этажи','Надземная, м²','Разница, м²'];
const bases=z=>z.park.facts.map(a=>[a.source,a.value,a.reserve,a.reserve!=null&&a.reserve<=a.value?a.value-a.reserve:null,({long:'Длительные',unknown:'Уточнить',all:'Все',housing:'Жильё'})[a.scope]]);
const bh=['Документ','Заявлено','Резерв','За вычетом','Состав'];
function view(z,list,table){
 const city=Regional.profile(z.s.opt).city;
 return '<section class="d35-panel rev37"><div class="d35-row"><h2>Проверка вариантов</h2><button type="button" data-r37="templates">Шаблоны Excel</button></div>'+
 '<details id="stress37"><summary>Потребность в местах по стадиям и контроль этажности</summary>'+table(['Вариант',...scopeHead],list.flatMap(r=>stages(r.data).map(a=>[r.name,...a])))+'<p>Показана потребность жилья. Для единого итога гостевые входят в него. Снижение требует отдельного основания. Пустая категория не означает ноль.</p>'+table(['Вариант',...floorHead],list.flatMap(r=>footprint(r.data).map(a=>[r.name,...a])))+'<p>Полное повторение пятна на всех этажах даёт условную площадь. Разницу проверьте по секциям, уступам, стилобату и составу помещений.</p>'+(bases(z).length?table(bh,bases(z))+'<p>Вычитание резерва служит для сверки. Одинаковая разность не доказывает одинаковый состав мест.</p>':'')+'</details>'+
 '<p>Ведомости открытого варианта · '+esc(city)+' · '+esc(z.d.label||z.s.opt.name)+'</p>'+
 z.reports.map(r=>'<details id="reg37'+r.id+'"><summary>'+esc(r.title)+' <small>'+esc(r.summary)+'</small></summary>'+
 (r.problem?'<p class="err37">'+esc(r.problem)+'</p>':'')+'<p>'+esc(r.hint)+'</p><p>Заполните строку ниже или вставьте строки из шаблона Excel. Для полей «Город» используйте «'+esc(city)+'».</p>'+
 '<div class="grid37">'+r.cols.map((c,i)=>'<label>'+esc(c)+'<input maxlength="240" data-c37="'+i+'" value="'+(c==='Город'?esc(city):'')+'"></label>').join('')+'</div>'+
 '<button type="button" data-r37="add">Добавить строку в черновик</button>'+
 '<label>Черновик ведомости<textarea rows="4" spellcheck="false">'+esc(z.d.register37?.[r.id]||'')+'</textarea></label>'+
 '<div class="d35-acts"><button type="button" data-r37="preview">Проверить</button><button type="button" class="primary" data-r37="apply">Сохранить'+(['places','business'].includes(r.id)&&z.s.opt.scope==='shared'?' и передать в ТЭП':'')+'</button></div><div role="status" class="feedback37"></div>'+
 (r.rows.length?table([...r.cols,...r.extra],r.rows.slice(0,20))+'<p>Первые '+Math.min(r.rows.length,20)+' из '+r.rows.length+' строк. Все записи доступны в инженерном Excel.</p>':'')+'</details>').join('')+
 '<p>В расчёт и выгрузку входят сохранённые строки. Сохраните изменения перед переходом. После очистки коммерции повторите расчёт. После очистки списка мест проверьте оставшиеся в ТЭП количества.</p></section>';
}
function paper(z){const extra=z.reports.filter(r=>r.problem||r.rows.length).map(r=>r.title+' — '+r.summary+(r.problem?'. '+r.problem:''));
 const vals=bases(z).filter(a=>a[3]!=null).map(a=>a[1]+' − '+a[2]+' = '+a[3]);
 if(vals.length)extra.unshift('Проверка резерва — '+vals.join(', ')+'. Состав мест сверяется отдельно.');
 return extra.map(t=>'<p>'+esc(t)+'</p>').join('')}
function sheets(v){
 const rows=fn=>v.list.flatMap(r=>fn(r.data).map(a=>[r.name,r.current?'Да':'Нет',...a]));
 const h=['Вариант','Активный'];
 const out={'Условия расчёта':[[...h,...scopeHead,'Город','Контур','Основание'],...rows(z=>stages(z).map(a=>[...a,Regional.profile(z.s.opt).city,z.s.opt.scope==='shared'?'Общий ЗУ':'По каждому ЗУ',z.src]))],
 'Проверка этажности':[[...h,...floorHead,'Основание'],...rows(z=>footprint(z).map(a=>[...a,z.src]))],
 'Проверка резервов':[[...h,...bh],...rows(bases)],
 'Проверка ведомостей':[[...h,'Ведомость','Итог','Ограничение'],...rows(z=>z.reports.map(r=>[r.title,r.summary,r.problem||(!r.rows.length?'Нет строк':'Проверить документы')]))]};
 for(const [i,r] of v.current.reports.entries())out['Ведомость '+r.title.split(' и ')[0]]=[[...h,...r.cols,...r.extra],...rows(z=>z.reports[i].rows.length?z.reports[i].rows:[[z.reports[i].problem||'Нет данных']])];
 return out;
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-r37]')?.dataset.r37;if(!action)return;
 const m=Model.aggregate(state.houses,Model.options(state),state.shared,state.audit);
 if(action==='templates')return AuditUI.download(NGExcel.write(Object.fromEntries(review(state,m).map(r=>[r.title,[r.cols]]))),'Ведомости_'+NGRelease.version+'.xlsx');
 const el=e.target.closest('details'),id=el.id.slice(5),box=el.querySelector('textarea'),info=el.querySelector('.feedback37');
 try{
 if(action==='add'){
 const fields=[...el.querySelectorAll('input[data-c37]')],row=fields.map(t=>t.value.trim());
 if(row.some(t=>/[\t\n]/.test(t)))throw Error('Удалите табуляцию внутри поля.');
 const value=box.value.replace(/[\r\n]+$/,'');box.value=(value?value+'\n':'')+row.join('\t');info.textContent='Строка добавлена. Нажмите «Проверить».';
 return;
 }
 const r=decode(id,box.value,state,m);
 if(r.invalid)throw Error(r.problem);
 info.textContent=r.summary+' '+r.problem;
 if(action==='preview')return;
 const prev=state.decision35||{},register37={...prev.register37};
 const dirty=[...document.querySelectorAll('.rev37 textarea')].filter(a=>a!==box&&(a.value!==(prev.register37?.[a.closest('details').id.slice(5)]||''))).map(a=>[a.closest('details').id,a.value]);
 if(!r.rows.length&&!register37[id])throw Error('Добавьте заполненные строки.');
 if(r.rows.length&&r.problem&&id==='business')throw Error(r.problem+' Уточните экспликацию перед сохранением.');
 if(!confirm((r.rows.length?r.summary:'Удалить расшифровку? Проверьте связанные поля в ТЭП.')+' '+r.problem+(state.opt.scope==='shared'&&Object.keys(r.calc).length?' Итоги заменят соответствующие поля общего ЗУ.':'')+' Сохранить?'))return;
 if(r.rows.length)register37[id]=box.value;else delete register37[id];
 if(state.opt.scope==='shared'){
 const {openGuest,...values}=r.calc;
 Object.assign(state.shared,values);
 if(openGuest!=null)state.audit={...state.audit,openGuest};
 if(id==='business'){
 if(values.publicNeed!=null)state.audit={...state.audit,publicRef:'Ведомость 0.39 · '+r.rows.length+' групп. Основания по строкам в Excel.'};
 else if(state.audit?.publicRef?.startsWith('Ведомость 0.39')){state.audit.publicRef='';state.shared.publicNeed=''}
 }}
 state.decision35={...prev,register37};storeCurrent();render();Studio.go('home');
 for(const [key,value]of dirty){const item=document.getElementById(key);item.querySelector('textarea').value=value;item.open=true}
 const node=document.getElementById(el.id);node.open=true;node.scrollIntoView({block:'start'});node.querySelector('.feedback37').textContent='Сохранено в текущем варианте.';
 }catch(x){info.textContent=x.message}
});
root.Review37={review,guard,stages,footprint,bases,view,sheets,paper,decode,defs};
})(globalThis);
