(function(root){
'use strict';
const G=root.Map30;
if(!G)return;
const F=(x,n=0)=>x==null?'—':fmt(x,n),copy=o=>JSON.parse(JSON.stringify(o)),e=t=>esc(t);
const titles={available:'Условно доступная площадь по загруженным слоям, м²',limit:'Предел пятна по геометрии и КЗ, м²',floors:'Этажей',built:'Пятно по балансу жилья, м²',q:'Квартиры',sold:'Площадь квартир, м²',park:'Машино-места жилья',revenue:'Выручка, ₽',contribution:'Маржинальный доход, ₽'};
const labels={setback:'Отступ от границы, м',kz:'Застройка, %',floors:'Этажей в базе',limit:'Предел этажей',eff:'Выход жилья, %',avg:'Квартира, м²',price:'Продажа, ₽/м²',cost:'Переменные затраты, ₽/м²',extra:'Расходы на ограничения, ₽'};
const tones={ban:'#b84132',foot:'#bd6f0b',check:'#7853ab',allow:'#588196'};
const options=(o,v)=>Object.entries(o).map(([k,l])=>`<option value="${e(k)}" ${k===v?'selected':''}>${e(l)}</option>`).join('');
const metrics=(r)=>[['Показатель','База','С ограничениями','Разница Б − С'],...Object.entries(titles).map(([k,t])=>[t,r.a[k],r.b[k],r.loss[k]])];
const desc=(p,r)=>[[p.cad,p.source],['Площадь по геометрии, м²',r.land],['Запреты без отступов, м²',r.restrict],['Полоса отступов, м²',r.margin],['Повторное покрытие, м²',r.overlap],['Объединение запретов и отступов, м²',r.all],['Из баланса участка исключено, м²',r.hard],['Непроверенные пересечения, м²',r.unknown],['Суммарное пятно зданий (объединение), м²',r.design],['Перекрытие пятен, м²',r.designOverlap],['В допустимой части, м²',r.design==null?null:r.fitted],['Пересечение эскиза с непроверенными зонами, м²',r.design==null?null:r.uncertainDesign],['Проверка эскиза',r.design==null?'Нет эскиза':r.fit==null?'Требует проверки':r.fit?'В пределах геометрии и КЗ':'Есть нарушение'],['Запрет МКД',p.opt.stop?'Да':'Не задан'],...Object.keys(labels).map(k=>[labels[k],p.opt[k]]),['Предел базы',r.a.why],['Предел с ограничениями',r.b.why]];
function effectiveDisplay(raw,project){const p=Zone57.effectiveMap(raw,Zone57.cardFor(project,raw),Review34.zoneOpts(project)),r=project.review34;if(!r?.layerProof||r.layers!=='reviewed'||r.geometryStamp!==Review34.mapStamp(raw)||r.geometryContext!==Review34.context(project)||raw.geo60&&Geo60.status(raw).code!=='checked'||raw.cad48&&!Dxf48.checked51(raw))p.coverageIncomplete=true;return p}
function sheets(ps,project=state){
 if(!ps.length)return {};
 const rows=[['Регион','Кадастровый номер','Показатель','База','С ограничениями','База − с огр.']],z=[['Кадастровый номер','Вид','Наименование и основание','Режим','Пересечение, м²']],a=[['Номер','Параметр','Значение']];
 for(const raw of ps){const p=effectiveDisplay(raw,project);const r=G.analyze(p);for(const row of metrics(r).slice(1))rows.push([R.profiles[p.region].city,p.cad,...row]);for(const row of desc(p,r))a.push([p.cad,...row]);p.zones.forEach((v,i)=>z.push([p.cad,G.kinds[v.kind],v.name,G.modes[v.mode],r.areas[i]]))}
 const proofs=ps.flatMap(p=>{const r=Geo60.sheets(p)['СК · протокол 0.60'];return r?[['Карта',p.cad],...r.slice(1)]:[]});return {'Карта · сценарии':rows,'Карта · режимы':z,'Карта · параметры':a,...(proofs.length?{'СК · протокол 0.60':[['Показатель','Значение'],...proofs]}:{})}
}
const note='Предпроектная оценка. Контуры и режимы сверяйте по документам. Зоны «Проверить» не вычитаются. Доход рассчитан без постоянных затрат, налогов и финансирования. Проверка эскиза охватывает геометрию и КЗ, без проверки разрывов, инсоляции и проездов.';
function open({app,paper,table,reg}){
 let db=()=>state.maps30||[], p=null,r=null,eff=null,cam=null,draw='',points=[],hidden=new Set,undo=null,preview=false,pan=null,dirty=false,dxfPanel=null,geoPanel=null;
 const b=(id,text,c='')=>`<button type="button" class="${c}" id="m30${id}">${text}</button>`,g=id=>$('m30'+id),listen=(id,fn)=>g(id).onclick=()=>guard(fn);
 const current=state;
 app.innerHTML=`<div id="atlas30"><div class="mhead"><h1>Карта участка</h1><div>${b('Demo','Учебный пример')}<label class="file27">Импорт данных<input type="file" id="m30File" accept=".json,.geojson"></label>${b('Json','Сохранить карту')}${b('Excel','Excel')}${b('Print','Печать / PDF')}</div></div>
 <div class="msearch"><label>Территория<select id="m30Region">${options(Object.fromEntries(reg()),state.opt.region)}</select></label><label>Кадастровые номера<input type="text" id="m30Query" placeholder="69:99:9999999:999999999999" maxlength="4000"></label>${b('Find','Найти в проекте')}<label>Сохранённые участки<select id="m30List"></select></label></div>
 ${ParcelUI46.block}
 ${Dxf48UI.block}${Geo60.block}
 <details id="m30Settings"><summary>Форматы импорта и ручной ввод</summary><div class="mrow"><label>Координаты GeoJSON<select id="m30Crs"><option value="wgs">WGS84 · долгота, широта</option><option value="m">Плоские · восток, север, м</option></select></label></div>
 <p>Импортируйте карту NG_MAP_30, ответ Земеля.API или GeoJSON FeatureCollection. Поле cad задаёт номер участка. Для зоны задайте role = zone, kind, name и mode. Без target зона проверяется по всем участкам файла. Можно отдельно добавить файл зон к открытому участку в той же системе координат.</p>
 <label>Контур нового участка в метрах · по одной паре X Y на строку<textarea rows="3" id="m30XY" placeholder="0 0&#10;120 0&#10;120 90&#10;0 90"></textarea></label>${b('Create','Создать по координатам')}</details>
 <div id="m30Status" role="status"></div><div id="m30Hits"></div>
 <div id="m30Work" hidden><div id="m30Stats"></div>
 <div class="mlayout"><div class="mleft"><div class="mtoolbar">${b('In','＋')}${b('Out','−')}${b('Fit','Весь участок')}${b('Zone','＋ Зона')}${b('House','Эскиз здания')}${b('Undo','Отменить правку')}<span id="m30Coords"></span></div>
 <div id="m30Drawing" hidden><span id="m30Step"></span>${b('Back','− Точка')}${b('Finish','Завершить','primary')}${b('Cancel','Отмена')}</div>
 <svg id="m30Svg" viewBox="0 0 760 438" role="img" aria-label="Интерактивная карта. Масштаб колёсиком, перемещение перетаскиванием"></svg>
 <div class="mkey"><span>● Условно доступно</span><span>▧ Отступ</span><span>● Запрет</span><span>● Без зданий</span><span>● Уточнить</span><span>■ Эскиз</span></div>
 <div id="m30Design"></div><div id="m30Break"></div></div>
 <div class="mside"><div class="mheading" id="m30Label"></div><div id="m30Source"></div><h3>Ограничения</h3><div id="m30Zones"></div><p>Флажок управляет видимостью. Режимы требуют сверки по документу.</p>
 <div id="m30Sketch"><label>Название новой зоны и основание<input type="text" maxlength="300" id="m30Name" placeholder="Например, СЗЗ · решение №…"></label><div class="mpair"><select aria-label="Вид новой зоны" id="m30Kind">${options(G.kinds,'szz')}</select><select id="m30Mode" aria-label="Режим новой зоны">${options(G.modes,'check')}</select></div></div></div></div>
 <div id="m30Zone57"></div><div class="mlayout lower"><div><h2>Площадь и экономика</h2><div id="m30Rows"></div><p id="m30Why"></p><p>${note}</p></div>
 <div><h2>Параметры сценария</h2><div id="m30Fields" class="mpair">${Object.entries(labels).map(([k,t])=>`<label>${t}<input min="0" step="any" type="number" placeholder="Не задано" id="m30${k}"></label>`).join('')}</div>
 <label class="mstop"><input type="checkbox" id="m30Stop"> Запрет МКД на всём участке</label>${b('Run','Пересчитать','primary')}${b('Remove','Удалить эскиз')}<p id="m30Error"></p></div></div>
 <div class="mrow">${b('Save','Сохранить в проект','primary')}${b('Geo','Выгрузить доступную территорию')}${b('Drop','Удалить карту из проекта')}<button data-act="go-cad29">Карточки участков →</button></div>
 <details><summary>Как рассчитаны показатели</summary><p>База использует заданный КЗ, базовую этажность и весь участок. Второй сценарий применяет меньшую этажность, вычитает объединение запретов и отступов из зоны размещения зданий. Только режим «Исключить из баланса» дополнительно уменьшает территорию для наземной парковки и благоустройства. Отступ по периметру одинаковый.</p><p>Предел пятна равен меньшей из доступной площади и площади ЗУ × КЗ / 100. Расчёт квартир использует баланс ТЭП для ПД без снижения парковок, 2 жителя на квартиру, 15% территории на проезды, до 30% мест под землёй, 25 м² на наземное место. Только жильё. Расчётное пятно = квартиры × средняя площадь / доля выхода / этажи. Для части регионов баланс неполный. КПЗ, высоту, предельную плотность и обоснование режима проверяйте дополнительно.</p><p>Потеря выручки = потеря площади × цена продажи. Потеря маржинального дохода = потеря площади × (цена − переменные затраты) + расходы на ограничения. Отрицательная потеря означает улучшение. Две стоимости задаются на 1 м² продаваемой площади.</p></details></div></div>`;
 if(root.Geo76)root.Geo76.attach(app.querySelector('#atlas30'));
 function msg(s,err=false){g('Status').textContent=s;g('Status').className=err?'mwarn':''}
 function guard(fn){try{fn()}catch(err){msg(err.message,true);g('Error').textContent=err.message}}
 function list(){
 g('List').innerHTML='<option value="">Выберите участок</option>'+db().map((d,i)=>`<option value="${i}">${e(d.cad)} · ${e(R.profiles[d.region].city)}</option>`).join('');
 g('List').value=String(db().findIndex(d=>d.region===p?.region&&d.cad===p?.cad)).replace('-1','')
 }
 function commit(items,confirmUpdate=false){
 const next=db().slice();let n=0;
 for(const d of items){const i=next.findIndex(v=>v.region===d.region&&v.cad===d.cad);if(i>=0)n++;next[i<0?next.length:i]=d}
 G.checkDB(next);for(const d of next){Zone57.validateMapData(d);Geo60.validateMapData(d)}if(n&&confirmUpdate&&!confirm('Заменить сохранённые карты с совпадающими номерами ('+n+')?'))return false;
 state.maps30=next;storeCurrent();return true
 }
 function show(obj,tmp=false,reset=true){
 const effective=effectiveDisplay(obj,state);if(tmp)effective.coverageIncomplete=true;const calc=G.analyze(effective);if(!tmp&&!commit([obj]))return;
 if(reset){cam=null;undo=null;hidden.clear();g('Query').value=obj.cad;g('Region').value=obj.region;panel.point?.disarm()}
 p=obj;r=calc;eff=effective;preview=tmp;dirty=false;g('Error').textContent='';list();g('Work').hidden=false;panel.point?.updateMap();
 g('Label').textContent=p.cad+(preview?' · демо':'');
 g('Source').textContent=p.source+(p.origin?' · WGS84 (EPSG:4326), местная проекция':' · локальные метры, сверить систему координат')+(p.geo60?' · '+Geo60.status(p).message:'');
 for(const k in labels)g(k).value=p.opt[k]??'';g('Stop').checked=p.opt.stop;
 g('Stats').innerHTML=[['Площадь ЗУ',F(r.land/10000,2)+' га'],[r.unknown>0||effective.coverageIncomplete?'Условно доступно':'По загруженным зонам',F(r.free,1)+' м²'],['Предел пятна',F(r.b.limit,1)+' м²'],['Потеря жилья',F(r.loss.sold,1)+' м²'],['Потеря маржинального дохода',r.loss.contribution==null?'Нет цен':F(r.loss.contribution/1e6,2)+' млн ₽']].map(([t,v])=>`<div>${t}<b>${v}</b></div>`).join('');
 g('Break').innerHTML=`<div><b>${F(r.restrict,1)}</b> запреты, м²</div><div><b>+ ${F(r.margin,1)}</b> отступ, м²</div><div><b>− ${F(r.restrict+r.margin-r.all,1)}</b> пересечение, м²</div><div><b>= ${F(r.all,1)}</b> исключено, м²</div>`;
 g('Zones').innerHTML=p.zones.map((v,i)=>`<div class="mzone" style="border-color:${tones[effective.zones[i].mode]}"><div><label><input type="checkbox" data-eye="${i}" ${hidden.has(i)?'':'checked'}> ${G.kinds[v.kind]} · ${F(r.areas[i],1)} м²</label><button data-rm="${i}" title="Удалить зону" aria-label="Удалить зону ${i+1}">×</button></div><div title="${e(v.name)}">${e(v.name)}</div>${Zone57.legal(v)?'<p>'+(effective.zones[i].mode==='check'||preview?'Предварительно · требуется проверка основания. ':'По введённому основанию · ')+e(G.modes[effective.zones[i].mode])+'</p>':'<select aria-label="Режим зоны '+(i+1)+'" data-rule="'+i+'">'+options(G.modes,v.mode)+'</select>'}</div>`).join('')||'<p>Зоны не загружены. Отсутствие ограничений не установлено.</p>';
 g('Zones').querySelectorAll('[data-eye]').forEach(t=>t.onchange=()=>{hidden[t.checked?'delete':'add'](+t.dataset.eye);paint()});
 g('Zones').querySelectorAll('[data-rule]').forEach(t=>t.onchange=()=>guard(()=>{let o=copy(p);o.zones[+t.dataset.rule].mode=t.value;try{change(o)}catch(ex){t.value=p.zones[+t.dataset.rule].mode;throw ex}}));
 g('Zones').querySelectorAll('[data-rm]').forEach(t=>t.onclick=()=>guard(()=>{ready();if(confirm('Удалить зону из расчёта?')){const o=copy(p);o.zones.splice(+t.dataset.rm,1);change(o);hidden.clear();show(p,preview,false)}}));
 Zone57.render(g('Zone57'),p,Zone57.cardFor(state,p),o=>change(o),{...Review34.zoneOpts(state),coverageReviewed:!!state.review34?.layerProof&&state.review34?.geometryStamp===Review34.mapStamp(p)&&state.review34?.geometryContext===Review34.context(state)&&state.review34?.layers==='reviewed'});
 g('Design').textContent=r.design==null?'Нарисуйте эскиз здания, чтобы проверить его контур и площадь.':`Эскиз ${F(r.design,2)} м² · вне допустимой части ${F(Math.max(0,r.design-r.fitted),2)} м² · ${r.fit==null?'требует проверки · '+(r.designOverlap>1e-5?'наложение пятен '+F(r.designOverlap,2)+' м²':effective.coverageIncomplete?'слои ограничений неполны':'в непроверенной зоне '+F(r.uncertainDesign,2)+' м²'):r.fit?'в пределах КЗ и доступной территории':'нарушение границы или КЗ'}`;
 g('Design').className=r.design!=null&&r.fit!==true?'mwarn':'';
 g('Rows').innerHTML=table(metrics(r));g('Why').textContent=r.a.why===r.b.why?'Оба варианта ограничивает один фактор. '+r.a.why+'.':'База — '+r.a.why+'. С ограничениями — '+r.b.why+'.';
 g('Drawing').hidden=true;points=[];draw='';paint();
 msg((preview?'Учебные данные. Для сохранения нажмите «Сохранить в проект». ':'Сохранено в проекте. ')+(p.opt.stop?'Указан запрет МКД. ':'')+(p.coverageIncomplete?'Слои ограничений неполны. ':'')+(r.unknown>0?'Уточните режим на '+F(r.unknown,1)+' м². ':'')+'Результат предварительный.');
 }
 function ready(){if(!p||g('Work').hidden)throw Error('Сначала откройте карту');if(dirty)throw Error('Примените изменения кнопкой «Пересчитать»')}
 function change(o,run=false){if(!run)ready();const last=p;if(o.cad48?.reviewProof&&(JSON.stringify(o.zones)!==JSON.stringify(p.zones)||['stop','setback','limit','floors','kz'].some(k=>o.opt[k]!==p.opt[k]))){o.coverageIncomplete=true;delete o.cad48.reviewProof;delete o.cad48.reviewedAt;delete o.cad48.protocol51}show(o,preview,false);undo=last}
 function inputs(){let o=copy(p);for(const k in labels){const t=g(k);if(t.validity.badInput)throw Error('Проверьте значение '+labels[k]);o.opt[k]=t.value===''?null:Number(t.value)}o.opt.stop=g('Stop').checked;change(o,true)}
 for(const k of [...Object.keys(labels),'Stop'])g(k).oninput=()=>{dirty=true;g('Error').textContent='Данные изменены. Нажмите «Пересчитать».'};
 listen('Run',inputs);
 listen('Remove',()=>{ready();if(!G.designs48(p).length)return msg('Эскиз ещё не задан');let o=copy(p);delete o.design;delete o.designPolys;change(o)});
 listen('Undo',()=>{if(dirty)return show(p,preview,false);if(!undo)return msg('Нет правки для отмены');hidden.clear();show(undo,preview,false);undo=null});
 listen('Save',()=>{ready();if(!preview||commit([p],true))show(p,false,false)});
 listen('Drop',()=>{ready();if(preview)return msg('Демонстрационная карта не записана');if(!confirm('Удалить карту этого участка из проекта?'))return;state.maps30=db().filter(t=>t.cad!==p.cad||t.region!==p.region);storeCurrent();list();g('Work').hidden=true;p=null;panel.point?.updateMap();msg('Карта удалена')});
 function enter(obj){panel.reset();g('Hits').innerHTML='';show(obj,true);g('Settings').open=false}
 listen('Demo',()=>enter(G.demo()));
 function clear(){g('Work').hidden=true;g('Hits').innerHTML='';msg('Нажмите «Найти» или загрузите контур');g('List').value='';panel.point?.updateMap()}
 const panel=ParcelUI46.attach({stateRef:current,region:()=>g('Region').value,query:()=>g('Query').value.trim(),show,clear,refresh:list,getMap:()=>g('Work').hidden?null:p,armMap:armed=>{if(g('Work').hidden||!p)return;if(armed&&draw)throw Error('Сначала завершите или отмените эскиз. Затем выберите точку.');paint();if(armed)g('Svg').scrollIntoView({block:'center'})}});
 g('Query').oninput=g('Region').onchange=()=>{panel.reset();dxfPanel?.invalidate();clear()};
 g('List').onchange=()=>guard(()=>{panel.reset();if(g('List').value!==''){g('Hits').innerHTML='';show(db()[+g('List').value])}});
 const region=()=>g('Region').value,query=()=>g('Query').value.trim(),single=()=>G.number(query(),region());
 function search(){
 panel.reset();clear();const qs=Cad29.list(query(),region()),rr=region(),found=qs.map(q=>db().find(o=>o.cad===q&&o.region===rr)),cards=[...(state.grid29?.items||[]),...(state.parcels46||[])],hits=found.filter(Boolean);
 if(hits.length)show(hits[0]);else if(qs.length===1){const idx=state.parcels46?.findIndex(c=>c.cad===qs[0]&&c.region===rr);if(idx>=0){g('Cards').value=String(idx);g('Cards').onchange();return}}g('Query').value=qs.join('; ');
 g('Hits').innerHTML=qs.map((q,i)=>found[i]?`<button data-hit="${i}">${q} · ${F(G.analyze(Zone57.effectiveMap(found[i],Zone57.cardFor(state,found[i]),Review34.zoneOpts(state))).free)} м²</button>`:`<span>${q} · ${cards.some(c=>c.cad===q&&c.region===rr)?'есть карточка без границ':'нет контура'}</span>`).join('');
 g('Hits').querySelectorAll('button').forEach(t=>t.onclick=()=>{const v=db().find(d=>d.region===rr&&d.cad===qs[+t.dataset.hit]);if(v){show(v);g('Query').value=qs.join('; ')}else search()});
 msg('В проекте найдено '+hits.length+' из '+qs.length+'. Для остальных загрузите границы или выполните запрос API.',hits.length!==qs.length);
 }
 root.CadHistory?.mount(g('Query'),g('Query').closest('.msearch'));
 function findByNumber(){
  const numbers=Cad29.list(query(),region());
  search();
  root.CadHistory?.record(...numbers);
 }
 listen('Find',findByNumber);g('Query').onkeydown=ev=>{if(ev.key==='Enter')guard(findByNumber)};
 function accept(newItems){
 G.checkDB(newItems);for(const d of newItems){Geo60.validateMapData(d);G.analyze(d)}
 if(!commit(newItems,true))return false;g('Hits').innerHTML='';show(newItems[0]);g('Settings').open=false;
 if(newItems.length>1){g('Query').value=newItems.filter(t=>t.region===region()).map(t=>t.cad).join('; ');search()}return true
 }
 listen('Create',()=>{panel.reset();
 const arr=g('XY').value.trim().split(/\n+/).map(s=>s.trim().replace(/,/g,'.').split(/[\s;]+/).map(Number));
 if(!arr.every(x=>x.length===2))throw Error('По одной паре X Y на строку');
 accept(G.readFC({type:'FeatureCollection',features:[{properties:{cad:single(),source:'Ввод координат вручную'},geometry:{type:'Polygon',coordinates:[arr]}}]},region(),query(),true))});

 dxfPanel=Dxf48UI.attach({stateRef:current,region,query,getMap:()=>{ready();return p},apply:o=>{panel.reset();return accept([o])}});
 geoPanel=Geo60.attach({stateRef:current,region,query,getMap:()=>p,apply:o=>{panel.reset();return accept([o])},change:o=>change(o)});
 g('File').onchange=async ev=>{
 const originalQuery=query(),originalRegion=region(),field=ev.target;
 const file=ev.target.files[0];if(!file)return;
 try{
 if(file.size>5*1024*1024)throw Error('Файл больше 5 МиБ');
 const obj=JSON.parse((await file.text()).replace(/^\uFEFF/,''));if(current!==state||field!==g('File'))return;if(originalQuery!==query()||originalRegion!==region())throw Error('Номер или территория изменились во время чтения. Загрузите файл заново.');
 if(obj.schema==='NG_MAP_30'){panel.reset();if(!obj.items?.length)throw Error('Нет карт');
 if(query()&&obj.items.length===1&&obj.items[0].cad!==query()&&!confirm('В файле другой номер, '+obj.items[0].cad+'. Открыть его как отдельную карту?'))return;
 return accept(obj.items)}
 panel.reset();
 if(obj.area_number&&obj.data){
  const expected=query()?Parcel46.id(query()):obj.area_number;
  if(!query()||query()!==expected)g('Query').value=expected;
  return panel.load(obj,expected,region(),'file')
 }
 if(obj.type==='FeatureCollection'&&obj.features?.some(f=>f.properties?.previewOnly===true))throw Error('Это предварительный экспорт геодезического калькулятора, а не проверенный контур. Сверьте его в ГИС / у геодезиста и импортируйте проверенный источник.');
 if(obj.type==='FeatureCollection')return geoPanel.load(obj,file.name);
 const metric=g('Crs').value==='m';
 if(obj.type==='FeatureCollection'&&obj.features.length&&obj.features.every(t=>t.properties?.role==='zone'||t.properties?.kind&&t.properties.role!=='parcel')){
 ready();if(metric!==!p.origin)throw Error('Системы координат должны совпадать');
 if(obj.crs&&!metric&&!/4326|CRS84/i.test(JSON.stringify(obj.crs)))throw Error('Неверная система координат зон');const d=copy(p);for(const t of obj.features){const z=t.properties;if(z.target&&z.target!==p.cad)continue;d.zones.push({kind:z.kind||'other',mode:z.mode||'check',name:z.name||'Импорт',polys:G.geo(t.geometry,p.origin)})}
 if(d.zones.length===p.zones.length)throw Error('Нет зон для этого номера');return change(d)
 }
 accept(G.readFC(obj,region(),query(),metric))
 }catch(err){msg(err.message,true)}finally{ev.target.value=''}
 };
 const file=(o,ext)=>AuditUI.download(new Blob([JSON.stringify(o,null,2)],{type:'application/json'}),'Карта_'+p.cad.replaceAll(':','_')+ext);
 listen('Json',()=>{ready();file({schema:'NG_MAP_30',items:[p]},'.json')});
 listen('Excel',()=>{ready();AuditUI.download(NGExcel.write({...sheets([p]),...Zone57.sheets(p,Zone57.cardFor(state,p),Review34.zoneOpts(state))}),'Карта_' + NGRelease.version + '.xlsx')});
 listen('Print',()=>{ready();const last=cam,h=hidden;cam=null;hidden=new Set;paint();const svg=g('Svg').outerHTML.replace('id="m30Svg"','style="display:block;width:100%;max-height:91mm"');cam=last;hidden=h;paint();
 paper('<h1>Карта участка · '+p.cad+' · ' + NGRelease.version + '</h1><p>'+e(p.source)+'</p>'+svg+'<p>Зелёный — условно доступно. Красный — исключено из баланса. Оранжевый — запрет зданий. Фиолетовый — проверить. Синий — эскиз.</p>'+table(metrics(r))+'<p>'+note+'</p><h2>Параметры и геометрия</h2>'+table(desc(p,r))+'<h2>Ограничения</h2>'+table(sheets([p])['Карта · режимы'])+Zone57.summary(Zone57.review(p,Zone57.cardFor(state,p),Review34.zoneOpts(state))))});
 listen('Geo',()=>{ready();if(!r.cells.length)throw Error('Доступная территория отсутствует');const tr=G.projection(p.origin);
 file({type:'FeatureCollection',...(p.origin?{}:{units:'metres',local:true}),features:r.cells.map((c,i)=>({type:'Feature',properties:{parcel:p.cad,preliminary:true,unverified_m2:r.unknown,requires_review:true,part:i+1,area_m2:Math.abs(G.signed(c))},geometry:{type:'Polygon',coordinates:[[...c,c[0]].map(tr.out)]}}))},p.origin?'.geojson':'_метры.json')});
 const svg=g('Svg'),W=760,H=438;
 function screen([x,y]){return [W/2+(x-cam.x)*cam.s,H/2-(y-cam.y)*cam.s]}
 function coord(ev){const a=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(svg.getScreenCTM().inverse());return [cam.x+(a.x-W/2)/cam.s,cam.y-(a.y-H/2)/cam.s]}
 function paint(){
 const pts=p.polys.flat(2),xs=pts.map(t=>t[0]),ys=pts.map(t=>t[1]),min=Math.min(...xs),max=Math.max(...xs),low=Math.min(...ys),high=Math.max(...ys);
 if(!cam){const z=Math.min((W-108)/(max-min),(H-94)/(high-low));cam={x:(min+max)/2,y:(low+high)/2,s:z,base:z}}
 const path=r=>'M'+r.map(q=>screen(q).map(n=>n.toFixed(5)).join(' ')).join('L')+'Z',paths=polys=>polys.map(t=>t.map(path).join('')).join('');
 const edge=paths(p.polys),unit=10**Math.floor(Math.log10(130/cam.s)),scale=[1,2,5,10].map(v=>v*unit).filter(v=>v*cam.s<=132).at(-1)||unit,space=scale*cam.s,origin=screen([min,low]);
 const clips=p.polys.map(poly=>`<path d="${poly.map(path).join('')}" clip-rule="evenodd"/>`).join('');
 let html=`<defs><pattern id="gridM" patternUnits="userSpaceOnUse" width="${space}" height="${space}" x="${origin[0]}" y="${origin[1]}"><path d="M0 ${space}V0H${space}" fill="none" stroke="#bfd3db" stroke-width="1"/></pattern>
 <pattern id="patternM" patternUnits="userSpaceOnUse" width="6" height="6"><rect width="6" height="6" fill="#e1e9ed"/><path d="M0 6L6 0" stroke="#91a9b5"/></pattern><clipPath id="plotM">${clips}</clipPath></defs>
 <rect width="760" height="438" fill="#edf3f5"/><rect width="760" height="438" fill="url(#gridM)"/>
 <g clip-path="url(#plotM)"><rect width="760" height="438" fill="url(#patternM)"/><path d="${r.cells.map(v=>path(v)).join('')}" fill="#b9e8d4" stroke="#b9e8d4" stroke-width=".6"/><rect width="760" height="438" fill="url(#gridM)" opacity=".55"/></g>`;
 p.zones.forEach((v,i)=>{if(hidden.has(i))return;const color=tones[eff.zones[i].mode],d=paths(v.polys);
 html+=`<path d="${d}" fill="${color}" fill-opacity=".08" stroke="${color}" stroke-width="1.5" stroke-dasharray="6 4" fill-rule="evenodd"/><path clip-path="url(#plotM)" d="${d}" fill="${color}" fill-opacity=".36" fill-rule="evenodd"><title>${e(v.name)} · ${F(r.areas[i],2)} м²</title></path>`
 });
 html+=`<path d="${edge}" fill="none" stroke="#153c50" stroke-width="2.6"/>`;
 for(const q of G.designs48(p))html+=`<path fill-rule="evenodd" d="${paths([q])}" stroke="${r.fit==null?'#7853ab':r.fit?'#165d9d':'#ac1836'}" stroke-width="3" fill="#135bba" fill-opacity=".42"/>`;
 for(const l of p.cad48?.lines||[])html+=`<polyline points="${l.points.map(v=>screen(v).join(',')).join(' ')}" fill="none" stroke="${l.kind==='red'?'#bc2538':'#506b7e'}" stroke-width="2" stroke-dasharray="7 4"><title>${e(l.layer)} · справочная линия, площадь не вычитается</title></polyline>`;
 p.zones.forEach((v,i)=>{if(hidden.has(i)||r.areas[i]<.001)return;const a=v.polys[0][0],at=screen([0,1].map(k=>a.reduce((s,t)=>s+t[k],0)/a.length)),name=G.kinds[v.kind]+' '+(i+1),len=9*name.length+18;
 html+=`<g transform="translate(${at})"><rect rx="5" x="-${len/2}" y="-12" width="${len}" height="24" fill="${tones[v.mode]}"/><text fill="white" text-anchor="middle" y="5" font-size="13" font-weight="600">${name}</text></g>`});
 for(const t of pts)if(pts.length<85)html+=`<circle cx="${screen(t)[0]}" cy="${screen(t)[1]}" r="3" fill="white" stroke="#12394b" stroke-width="2"/>`;
 html+=`<g fill="#163a50" font-size="13" font-weight="600"><rect x="14" y="12" width="173" height="28" rx="5" fill="#ffffff" opacity=".92"/><text x="25" y="31">${p.cad}</text><g transform="translate(719,28)"><circle cy="10" r="26" fill="white"/><text text-anchor="middle" y="6">С</text><path d="M0 9L-8 26L0 22L8 26Z"/></g><rect x="16" y="387" width="${space+28}" height="40" fill="white" rx="5"/><path d="M30 409v7h${space}v-7" stroke="#153748" stroke-width="2" fill="none"/><text x="30" y="404">${+scale.toPrecision(4)} м</text></g>`;
 if(points.length)html+=`<polyline points="${points.map(v=>screen(v).join(',')).join(' ')}" fill="#215dbf33" stroke="#174998" stroke-width="2" stroke-dasharray="4 2"/>`+points.map(t=>`<circle cx="${screen(t)[0]}" cy="${screen(t)[1]}" r="4" fill="#134cc3"/>`).join('');
 const mark=panel.point?.marker();if(mark&&p.origin){const at=screen(G.projection(p.origin).in([mark.lon,mark.lat]));if(at.every(Number.isFinite)&&at[0]>=0&&at[0]<=W&&at[1]>=0&&at[1]<=H)html+=`<circle cx="${at[0]}" cy="${at[1]}" r="6" fill="#c71f3e" stroke="white" stroke-width="2"/>`;}
 svg.innerHTML=html;svg.style.cursor=draw||panel.point?.armed()?'crosshair':'grab';g('Drawing').hidden=!draw;
 g('Step').textContent=(draw==='zone'?'Зона':'Здание')+' · выберите точки на карте · '+points.length;
 }
 function zoom(f,a=[cam.x,cam.y]){let z=Math.max(.25*cam.base,Math.min(cam.s*f,cam.base*150));cam.x=a[0]+(cam.x-a[0])*cam.s/z;cam.y=a[1]+(cam.y-a[1])*cam.s/z;cam.s=z;paint()}
 listen('In',()=>zoom(1.4));listen('Out',()=>zoom(1/1.4));listen('Fit',()=>{cam=null;paint()});
 svg.onwheel=ev=>{ev.preventDefault();zoom(ev.deltaY<0?1.18:1/1.18,coord(ev))};
 svg.onpointerdown=ev=>{if(ev.button!==0)return;if(ev.isTrusted)svg.setPointerCapture(ev.pointerId);pan=[ev.clientX,ev.clientY,cam.x,cam.y,ev.pointerId]};
 svg.onpointermove=ev=>{
 const a=coord(ev);g('Coords').textContent=p.origin?G.projection(p.origin).out(a).map(v=>v.toFixed(5)).join(' / '):a.map(v=>F(v,1)).join(' / ')+' м';
 if(pan&&pan[4]===ev.pointerId){const scale=Math.min(svg.clientWidth/W,svg.clientHeight/H)*cam.s;cam.x=pan[2]-(ev.clientX-pan[0])/scale;cam.y=pan[3]+(ev.clientY-pan[1])/scale;paint()}
 };
 svg.onpointercancel=()=>pan=null;
 svg.onpointerup=ev=>{if(pan&&Math.hypot(ev.clientX-pan[0],ev.clientY-pan[1])<4){if(draw){const point=coord(ev).map(q=>Math.round(q*100)/100);if(!points.length||String(point)!==String(points.at(-1)))points.push(point);paint()}else if(panel.point?.armed()&&panel.point.select(coord(ev),p.origin)){paint();$('point77Panel')?.scrollIntoView({block:'nearest'})}}pan=null};
 for(const [id,k] of [['Zone','zone'],['House','building']])listen(id,()=>{ready();panel.point?.disarm();points=[];draw=k;paint()});
 listen('Cancel',()=>{draw='';points=[];paint()});listen('Back',()=>{points.pop();paint()});
 listen('Finish',()=>{ready();if(points.length<3)throw Error('Поставьте минимум три точки');const d=copy(p),pts=points.slice();if(String(pts[0])===String(pts.at(-1)))pts.pop();
 if(draw==='building'){if(d.designPolys&&!confirm('Заменить импортированную группу зданий одним эскизом?'))return;delete d.designPolys;d.design=pts}else d.zones.push({name:g('Name').value.trim()||'Ручная разметка '+(p.zones.length+1),kind:g('Kind').value,mode:g('Mode').value,polys:[[pts]]});change(d);g('Name').value=''});
 list();if(db().length)show(db()[0]);else if(state.grid29?.query){g('Query').value=state.grid29.query;g('Region').value=state.grid29.region;search()}else {
  const cn=state.gip?.land?.cad||state.decision35?.land?.main?.cad||state.planning?.site?.cad||'';
  g('Query').value=cn;g('Work').hidden=true;
  msg('Введите номер ЗУ для поиска или откройте учебный пример. «Найти в проекте» работает без интернета.')
 }
}
root.MapUI={open,sheets};
})(typeof window==='undefined'?globalThis:window);
