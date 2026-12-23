(function(root){
'use strict';
const E=Review34,H=esc;
const F=(v,n=2)=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:Math.min(n,2)}):v==='yes'?'Допустимо':v==='no'?'Не допустимо':H(v||'—');
const btn=(to,label,primary=false)=>'<button type="button" class="'+(primary?'primary':'')+'" data-act="go-'+to+'">'+label+'</button>';
const action=(k,l)=>'<button type="button" data-r34="'+k+'">'+l+'</button>';
const pbutton=(k,l)=>'<button type="button" data-rso-open="'+k+'">'+l+'</button>';
const tabs=(go,full)=>'<div class="r34actions noPrint">'+btn('plot','Участок и проверка норм',go==='plot')+btn('calc','Дома и ТЭП')+pbutton('','Нагрузки РСО')+(full?'<button type="button" data-act="review34pdf">Паспорт участка · PDF</button>':'')+(full?btn('reports','Отчёты и резервные копии'):'')+'</div>';
const chips=(label,value,detail)=>'<div><span>'+label+'</span><strong>'+value+'</strong><small>'+detail+'</small></div>';
const status=x=>'<span class="r34badge '+x.code+'">'+E.labels[x.code]+'</span>';
const current=()=>state.review34||{sources:[],layers:'none',useGeometry:false};
const ensure=()=>state.review34??={sources:[],layers:'none',useGeometry:false};
function model(s,m){
 const d=m?.d||PlanningEngine.study(s);
 const geo=E.geometry(s,d.land),checks=E.matrix(s,d,geo);
 const z=d.z?.rows||[];
 const cases=z.map((r,i)=>{
  if(r.error)return [r.name,null,null,null,null,null,r.error];
  const why=r.limiting||r.limits?.filter(a=>a.max===r.q).map(a=>a.name).join(', ')||'—';
  return [r.name,r.q,r.area,r.footprint,r.fl,r.parking,why,(r.missing||[]).join('; '),i];
 });
 const names=checks.filter(r=>r.code==='pending'||r.code==='conflict').map(r=>r.name);
 const asks=[...(!d.land?['Площадь ЗУ и номер']:[]),...(!geo.reviewed?['Контур, отступы и режимы слоёв']:[]),...names.filter(x=>x!=='Пятно и слои ограничений')];
 const range=cases.filter(x=>Number.isFinite(x[2])).map(x=>x[2]);
 const stateLabel=checks.some(x=>x.code==='fail')?'Есть несоответствия':checks.some(x=>x.code==='conflict')?'Нужно снять конфликт':asks.length?'Не хватает исходных данных':'Проверены указанные параметры';
 return {d,geo,checks,cases,asks,range,stateLabel}
}
function fig(g){
 if(!g.p)return '';
 const {p}=g,pts=p.polys.flat(2),xs=pts.map(x=>x[0]),ys=pts.map(x=>x[1]),l=Math.min(...xs),b=Math.min(...ys),w=Math.max(...xs)-l,h=Math.max(...ys)-b,W=390,T=205,k=Math.min(360/w,175/h),mx=(W-w*k)/2,my=(T+h*k)/2;
 const ring=r=>'M'+r.map(([x,y])=>(mx+(x-l)*k).toFixed(2)+','+(my-(y-b)*k).toFixed(2)).join('L')+'Z';
 const path=ps=>ps.map(part=>part.map(ring).join('')).join('');
 const edge=path(p.polys),tone={check:'#6744a1',ban:'#c3362d',foot:'#e99a46',allow:'#33758c'};
 return '<svg class="r34map" viewBox="0 0 390 205" role="img" aria-label="Контур участка и загруженные зоны"><defs><clipPath id="r34clip"><path d="'+edge+'" clip-rule="evenodd"/></clipPath></defs><path d="'+edge+'" fill="#dbe5ed" fill-rule="evenodd" stroke="#304a62"/><g clip-path="url(#r34clip)">'+(g.applied?'<path d="'+g.g.cells.map(ring).join('')+'" fill="#a8dcca" stroke="#a8dcca" stroke-width=".5"/>':'')+p.zones.map(z=>'<path d="'+path(z.polys)+'" fill="'+tone[z.mode]+'" fill-opacity=".29" stroke="'+tone[z.mode]+'" fill-rule="evenodd" stroke-width="1"><title>'+H(z.name)+'</title></path>').join('')+Map30.designs48(p).map(q=>'<path fill-rule="evenodd" d="'+path([q])+'" fill="#243d58" fill-opacity=".35" stroke="#243d58"/>').join('')+'</g></svg>'
}
function rows(head,data){
 return '<div class="scroll"><table><thead><tr>'+head.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+data.map(x=>'<tr>'+x.map(y=>'<td>'+y+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function summary(s,m){
 const {d,geo,checks,cases,asks,range,stateLabel}=model(s,m);
 return '<div class="r34hero"><p>Предпроектная оценка · '+H(d.scope)+'</p><h1>'+H(s.opt.name==='Новый ЖК'?'Оценка земельного участка':s.opt.name)+'</h1>'+tabs('home',true)+'<div class="r34metrics">'+chips('Участок',d.land>0?F(d.land,1)+' м²':'—',H(d.landSource))+chips('Площадь для размещения зданий',geo.applied?F(geo.g.free,1)+' м²':'—',geo.applied?'Учтена в вариантах':geo.g?'Слои не привязаны к вариантам':'Нужен контур и слои')+chips('Диапазон площади квартир',range.length?F(Math.min(...range),0)+'–'+F(Math.max(...range),0)+' м²':'—',range.length?'Три предпроектных варианта · не согласованный ТЭП':'Нет расчётных сценариев')+chips('Вывод по проверкам',H(stateLabel),asks.length?asks.length+' позиций требуют внимания':'По проверенным строкам')+'</div></div>'+
 '<div class="r34cols"><section class="box27"><h2>Что ограничивает застройку</h2>'+((d.z?.error||checks.some(x=>['conflict','fail'].includes(x.code)))?'<p>'+H(d.z?.error||'Есть ограничения или спорные источники.')+'</p>':'')+checks.filter(x=>['conflict','fail'].includes(x.code)).map(x=>'<p>'+status(x)+' '+H(x.name)+'</p>').join('')+(cases.length?'<p>Базовый вариант: '+F(cases[1]?.[1],0)+' квартир; ограничивает '+(cases[1]?H(cases[1][6]):'—')+'.</p>':'')+btn('plot','К карте, вариантам и проверкам',true)+'</section><section class="box27"><h2>Что запросить</h2>'+(asks.length?'<ul>'+asks.slice(0,5).map(x=>'<li>'+H(x)+'</li>').join('')+'</ul>':'<p>Нет открытых вопросов по строкам этой матрицы.</p>')+'<p>Нет лимита РСО или основания — нет подтверждённого резерва.</p>'+pbutton('','Проверить инженерные нагрузки')+'</section></div>';
}
const sfield=(name,label,value='',type='text',max=400)=>'<label>'+label+'<input name="'+name+'" type="'+type+'" maxlength="'+max+'" value="'+H(value)+'"></label>';
const option=(v,l,x)=>'<option value="'+H(v)+'" '+(v===x?'selected':'')+'>'+H(l)+'</option>';
function editForm(k,i){
 const r=i===null?{key:k||'kz',decision:'candidate'}:current().sources[i];
 const choice=E.defs[r.key][2]==='choice';
 return '<form id="r34form"><h3>'+(i===null?'Новая запись источника':'Изменить источник')+'</h3><div class="grid27">'+
 '<label>Проверка<select name="key">'+Object.entries(E.defs).map(([v,d])=>option(v,d[0],r.key)).join('')+'</select></label>'+
 '<label>Решение по источнику<select name="decision">'+Object.entries({candidate:'Кандидат / не проверен',applies:'Источник применим',excluded:'Источник не применим к этому контуру',na:'Проверка не применима'}).map(([v,l])=>option(v,l,r.decision)).join('')+'</select></label>'+
 (choice?'<label>Результат сверки<select name="value">'+[['','Нет данных'],['yes','Допустимо / выполнено'],['no','Недопустимо / не выполнено']].map(([v,l])=>option(v,l,r.value||'')).join('')+'</select></label>':sfield('value','Предел / значение источника',r.value))+
 (choice?'':sfield('actual','Показатель проекта (если не получен из ТЭП)',r.actual))+
 sfield('doc','Документ / имя источника',r.doc)+sfield('edition','Редакция / дата документа',r.edition)+sfield('clause','Пункт, лист либо страница',r.clause)+sfield('scope','Зона, контур и почему применимо / неприменимо',r.scope)+
 '</div><div class="r34actions"><button type="submit" class="primary">Сохранить основание</button>'+action('close','Отмена')+(i===null?'':action('delete:'+i,'Удалить запись'))+'</div></form>'
}
function listSources(xs){
 return xs.length?xs.map(x=>'<div class="r34source"><b>'+H(x.doc||'Без названия')+'</b> '+F(x.value)+' · '+H([x.edition,x.clause,x.scope].filter(Boolean).join(' / '))+(x.decision&&x.decision!=='candidate'?' <small>'+H(x.decision==='excluded'?'Исключён':x.decision==='na'?'Неприменимо':'Рассмотрен')+(x.context!==E.context(state)?' · перепроверить территорию':'')+'</small>':'')+'</div>').join(''):'—'
}
function plot({app,paper,m}){
 const s=state,r=current(),{d,geo,checks,cases,asks,stateLabel}=model(s,m);
 const cad=E.cad(s.planning?.site?.cad||s.gip?.land?.cad).join(', ');
 const z57=E.zones(s,geo.p,geo.reviewed);
 const zones=geo.g?geo.p.zones.map((z,i)=>[H(Map30.kinds[z.kind]),H(z.name),H(Map30.modes[geo.zone?.rows.find(r=>r.mapIndex===i)?.mode||z.mode]),F(geo.g.areas[i])]):[];
 app.innerHTML='<div id="review34"><h1>Участок и проверка норм</h1><p>'+H(R.profile(s.opt).city)+' · '+H(cad||'Номер не указан')+' · '+F(d.land,1)+' м² · '+H(stateLabel)+'</p>'+
 '<div class="r34actions">'+btn('wizard','Изменить исходные данные')+btn('map30','Карта / импорт НСПД',true)+btn('gipland','Импорт ГПЗУ / ПЗЗ')+btn('cad29','Другие участки')+'</div><p class="hint">Справку НСПД (PDF / TXT без OCR) импортируйте в разделе «Карта / импорт НСПД». Сведения требуют ручной сверки. Границы и слои загружаются отдельно; прямых запросов к НСПД нет.</p>'+
 '<div class="r34cols"><section class="box27"><h2>Контур и ограничения</h2>'+fig(geo)+'<p>'+H(geo.reason)+'</p>'+
 (geo.g?'<p>'+(geo.applied?'<b>'+F(geo.g.free)+' м²</b> предварительного размещения · ':'Контур посадки не подтверждён · ')+F(geo.g.all)+' м² объединённых отступов и запретов · '+F(geo.g.unknown)+' м² зон на уточнение.</p>'+rows(['Вид','Зона / основание','Режим','Пересечение, м²'],zones)+(geo.applied?'<p>Пятно по карте учитывается в сценариях и пересчёте нагрузок. Это не схема размещения корпусов.</p>':''):'')+
 '</section><section class="box27"><h2>Сверка слоёв</h2>'+(!geo.g?'<p>Пока нет привязанного контура. Для быстрой оценки этот шаг можно пропустить. Укажите кадастровый номер, загрузите границы и ограничения через карту, затем сверяйте их по ГПЗУ / ЕГРН и другим документам.</p>'+btn('map30','Загрузить контур и зоны',true)+btn('gipland','Загрузить документы'):'<p>Проверьте границы, красные линии, отступы, ЗОУИТ и режимы по документам. Введите реквизиты фактически сверенного документа. Отсутствие слоя не означает отсутствие ограничения.</p><form id="r34mapForm">'+
 sfield('layerProof','Документ, номер и состав сверенных ограничений',geo.p?.cad48&&!geo.reviewed?'':r.layerProof)+
 (geo.p?.cad48&&!geo.reviewed?'<p>СК · '+H(geo.p.cad48.crs)+'. Введите по источнику две первые вершины границы DXF в метрах. Допуск ввода 0,005 м. X — восток, Y — север.</p>'+
 ['X1','Y1','X2','Y2'].map(k=>sfield('xy'+k,k+' (м)')).join('')+
 sfield('reviewDate51','Дата сверки','','date')+sfield('sheet51','Лист с номером и режимы')+sfield('expert51','Специалист')+
 geo.p.cad48.ignored.map(([name,count],i)=>sfield('skip51_'+i,'Причина исключения слоя '+H(name)+' ('+count+')')).join('')+
 (geo.p.cad48.paper?sfield('paper51','Причина исключения объектов на листах'):''):'')+
 '<label><span><input name="reviewed" type="checkbox" '+(geo.reviewed?'checked':'')+'> Состав слоёв и режимы сверены</span></label>'+
 (geo.p?.geo60&&!geo.p.cad48&&!geo.reviewed?'<label><span><input name="completeGeo60" type="checkbox"> Я сверил полный комплект границ, зон, красных линий и отступов по указанному документу. Протокол привязки СК не заменяет проверку полноты.</span></label>':'')+
 (geo.p?.cad48&&!geo.reviewed?'<label><span><input name="completeDxf" type="checkbox"> Я сверил DXF с полным набором документов: границы, красные линии, отступы, все ограничения и режимы. Если линия пересекает участок, предусмотрено соответствующее площадное ограничение либо есть основание его неприменимости. Неучтённых релевантных слоёв нет.</span></label>':'')+
 '<label><span><input name="apply" type="checkbox" '+(geo.applied?'checked':'')+'> Применить отсечение пятна к вариантам</span></label><div class="r34actions"><button type="submit">Сохранить сверку</button></div><p id="r34mapStatus" role="status"></p></form>'+
 (geo.g&&!(d.land>0)?action('area','Принять площадь из карты'):'')+'<p>При расхождении площадей карта не подменяет исходные данные. Рабочий порог сверки: 0,5% или 1 м², что больше; это не нормативный допуск.</p>')+'</section></div>'+
 '<section class="box27 z57"><div id="r57registry"></div>'+btn('map30','Открыть реестр и сверить ограничения',true)+'</section>'+
 '<section class="box27"><div id="layout75host"></div></section>'+'<section class="box27"><div id="envelope77Host"></div></section>'+' <section class="box27"><div id="layout77Host"></div></section>'+
 '<section class="box27"><h2>Варианты на одном участке</h2><p>Сценарии используют одни ограничения и разные допущения по этажности, квартирографии и парковке. '+(geo.applied?'Учтён предел пятна по карте.':'Карта не участвует, пока её не привязали.')+'</p>'+
 (cases.length?rows(['Вариант','Квартир','Квартиры, м²','Пятно, м²','Этажей','Треб. м/м','Что ограничивает','Расчёт нагрузок'],cases.map(a=>[H(a[0]),...a.slice(1,6).map(v=>F(v)),H(a[6]),a[8]==null?'—':action('case:'+a[8],d.idx===a[8]&&d.concept?'Открыть выбранный':'Взять вариант')])):'<p>'+H(d.z?.error||'Недостаточно данных.')+'</p>')+
 (d.hasTEP&&d.concept?action('tep','Вернуть расчёт нагрузок по ТЭП домов'):'')+
 '<details><summary>Допущения и неподтверждённые параметры</summary><p>'+H(d.assumptions)+'</p><ul>'+cases.filter(x=>x[7]).map(x=>'<li>'+H(x[0]+': '+x[7])+'</li>').join('')+'</ul>'+btn('planning','Расширенные настройки концепции')+' '+btn('reverse','Обратный расчёт')+' '+btn('geometry','Расширенный генплан')+'</details></section>'+
 '<section class="box27"><h2>Матрица нормативных проверок</h2><p>В строках с конфликтом расчётный ориентир может быть консервативным, но статус соответствия не выдаётся. Источник можно исключить только с обоснованием по той же строке.</p><div class="r34actions">'+action('add','Добавить источник')+action('candidates','Сохранить кандидатов из документов')+action('xls','Excel матрицы')+action('pdf','PDF паспорта')+'</div><div id="r34editor"></div><p id="r34status" role="status"></p>'+
 rows(['Проверка','Проект / сценарий','Предел','Запас (+) / превышение (−)','Статус','Источники и действие'],checks.map(x=>[H(x.name),F(x.fact)+(x.fact!=null&&x.unit?' '+x.unit:''),F(x.limit),F(x.delta),status(x)+'<small>'+H(x.note)+'</small>',listSources(x.sources)+(x.key==='map'?'':action('add:'+x.key,'Уточнить')+(r.sources||[]).map((a,i)=>a.key===x.key?action('edit:'+i,'Правка '+(i+1)):'').join(''))]))+
 '</section><section class="box27"><h2>Следующий шаг</h2><p>'+H(asks.length?'Запросить: '+asks.join('; ')+'.':'Открытые вопросы в показанных проверках закрыты.')+'</p>'+pbutton('','Контуры и листы РСО')+' '+btn('reports','Резервная копия проекта')+'</section></div>';
 // Use the ordinary edit action: preserves stage selection and existing project.
 const guess=app.querySelector('[data-act="go-wizard"]');if(guess)guess.dataset.act='edit';
 function message(t){$('r34status').textContent=t}
 function refresh(){storeCurrent();Studio.go('plot')}
 const wrapper=$('review34');
 Zone57.render($('r57registry'),geo.p,Zone57.cardFor(s,geo.p),null,{...E.zoneOpts(s),coverageReviewed:geo.reviewed});
 Layout75UI.attach($('layout75host'),s,()=>PlanningEngine.study(state).land);
 if(window.Envelope77)Envelope77.mount($('envelope77Host'),{read:()=>state});
 if(window.Layout77)Layout77.attach($('layout77Host'),s,()=>PlanningEngine.study(state).land);
 wrapper.addEventListener('submit',ev=>{
  ev.preventDefault();const f=ev.target,fm=new FormData(f);
  try{
   if(f.id==='r34mapForm'){
    const checked=fm.has('reviewed'),apply=fm.has('apply'),note=String(fm.get('layerProof')).trim();
    if(checked&&geo.crsCheck&&geo.crsCheck.code!=='checked')throw Error('Повторите проверку СК: '+geo.crsCheck.message);
    if(checked&&(z57.unresolved||z57.error))throw Error('Сначала подтвердите режимы и комплектность реестра ЗОУИТ на карте.');
    if(checked&&(!geo.p||!note||geo.g.unknown>1e-6))throw Error('Для сверки нужен привязанный контур, источник и отсутствие зон с режимом «Проверить».');
    if(apply&&(!checked||geo.differs||!(d.land>0)))throw Error('Для привязки нужны сверенные слои и совпадающая площадь.');
    let reviewedMap=geo.p;
    if(checked&&geo.p?.cad48&&geo.reviewed&&note!==geo.p.cad48.reviewProof)throw Error('Снимите отметки сверки и применения, сохраните и заполните новый протокол.');
    if(checked&&geo.p?.coverageIncomplete&&!geo.p.cad48&&geo.p.geo60){if(geo.crsCheck?.code!=='checked'||!fm.has('completeGeo60')||z57.unresolved||z57.error||geo.g.unknown>1e-6||geo.differs||!(d.land>0))throw Error('Для GeoJSON нужны действующий протокол СК, совпадающая площадь, сверенные режимы и явная отметка полноты слоёв.');reviewedMap={...geo.p,coverageIncomplete:false};state.maps30=state.maps30.map(p=>p===geo.p?reviewedMap:p)}else if(checked&&(geo.p?.coverageIncomplete||geo.p?.cad48&&!geo.reviewed)){
     if(!geo.p.cad48)throw Error('Слои неполны. Загрузите полную сверенную карту.');
     reviewedMap=Dxf48.confirmCoverage({...geo.p,coverageIncomplete:true},note,fm.has('completeDxf'),d.land,{
     date:fm.get('reviewDate51'),sheet:fm.get('sheet51'),expert:fm.get('expert51'),paper:fm.get('paper51'),
     skip:geo.p.cad48.ignored.map((_,i)=>fm.get('skip51_'+i)),
     xy:['X1','Y1','X2','Y2'].map(k=>{const x=String(fm.get('xy'+k)??'').trim().replace(',','.');return /^-?\d+(?:\.\d+)?$/.test(x)?Number(x):null})});
     state.maps30=state.maps30.map(p=>p===geo.p?reviewedMap:p);
    }
    Object.assign(ensure(),{layers:checked?'reviewed':'none',useGeometry:apply,layerProof:note,geometryContext:E.context(state),geometryStamp:reviewedMap?E.mapStamp(reviewedMap):''});refresh();return
   }
   if(f.id!=='r34form')return;
   const obj=Object.fromEntries(fm);obj.context=E.context(state);
   if(obj.decision!=='candidate'&&!['doc','edition','clause','scope'].every(k=>obj[k]?.trim()))throw Error('Для решения заполните документ, редакцию, пункт и область применения.');
   if(['applies','excluded'].includes(obj.decision)&&!(E.defs[obj.key][2]==='choice'?['yes','no'].includes(obj.value):E.num(obj.value)!=null))throw Error('Укажите значение источника.');
   if(E.defs[obj.key][2]!=='choice'&&obj.actual&&E.num(obj.actual)==null)throw Error('Укажите неотрицательный проектный показатель.');
   const x=ensure(),i=f.dataset.index;
   if(i==null){if(x.sources.length>=120)throw Error('Не более 120 записей.');x.sources.push(obj)}else x.sources[+i]=obj;
   refresh()
  }catch(e){if(f.id==='r34mapForm')$('r34mapStatus').textContent=e.message;else message(e.message)}
 });
 let editing=null, activeKey='kz';
 function editor(k,index){
  editing=index;activeKey=k;
  $('r34editor').innerHTML=editForm(k,index);
  const f=$('r34form');if(index!==null)f.dataset.index=index;
  f.elements.key.onchange=()=>{const v=f.elements.key.value;editing=null;editor(v,null);};
  f.elements.doc.focus({preventScroll:true});$('r34editor').scrollIntoView({block:'center'});
 }
 wrapper.addEventListener('click',ev=>{
  const b=ev.target.closest('button[data-r34]');if(!b)return;
  const [k,v]=b.dataset.r34.split(':');try{
   if(k==='add')return editor(v||'kz',null);
   if(k==='edit')return editor(current().sources[+v].key,+v);
   if(k==='close'){$('r34editor').innerHTML='';return}
   if(k==='delete'){if(confirm('Удалить эту запись из матрицы?')){ensure().sources.splice(+v,1);refresh()}return}
   if(k==='area'){if(geo.g&&!(d.land>0)&&confirm('Записать площадь по карте как исходную, без подтверждения по ЕГРН?')){state.shared.land=Math.round(geo.g.land*100)/100;refresh()}return}
   if(k==='xls'){AuditUI.download(NGExcel.write({...sheets(s,m)}),'Проверка участка '+NGRelease.version+'.xlsx');return}
   if(k==='pdf'){$('pageStyle27').textContent='@page{size:auto;margin:12mm 0}';paper(print(s,m));return}
   if(k==='tep'){state.gip.normative.quick.passportMode='tep';storeCurrent();RSOUI.jump();return}
   if(k==='case'){
    if(d.hasTEP&&!d.concept&&!confirm('Посмотреть нагрузки по выбранной концепции вместо проектного ТЭП? ТЭП домов не изменятся.'))return;
    if(d.hasTEP)state.gip.normative.quick.passportMode='concept';
    state.gip.normative.quick.passportCase=v;storeCurrent();RSOUI.jump();return
   }
   if(k==='candidates'){
    const keys={maxKz:'kz',maxKpd:'kpd',maxFloors:'floors',maxHeight:'height'},rs=LandDocUI.rows().filter(x=>keys[x.key]);
    if(!rs.length)throw Error('Нет извлечённых кандидатов. Сначала прочитайте документ.');
    const a=ensure().sources;let count=0;for(const x of rs){const row={key:keys[x.key],value:String(x.value),doc:String(x.source).slice(0,700),edition:'',clause:'стр. '+x.page,scope:'Кандидат: '+String(x.quote||'').slice(0,500),decision:'candidate',context:E.context(state)};
    if(a.length>=120)break;if(!a.some(q=>['key','value','doc','clause'].every(key=>q[key]===row[key]))){a.push(row);count++}}
    storeCurrent();if(count)refresh();else message('Новых кандидатов нет.')
   }
  }catch(e){message(e.message)}
 })
}
function sheets(s,m){
 const {checks,cases,geo}=model(s,m);
 return {...Zone57.sheets(geo.p,Zone57.cardFor(s,geo.p),{...E.zoneOpts(s),coverageReviewed:geo.reviewed}),'Участок · матрица':[['Проверка','Ед.','Проект / сценарий','Предел','Запас','Статус','Причина'],...checks.map(x=>[x.name,x.unit,x.fact,x.limit,x.delta,E.labels[x.code],x.note])],
 'Участок · основания':[['Проверка','Значение','Документ','Редакция','Пункт','Контур и обоснование','Решение'],...checks.flatMap(x=>x.sources.map(a=>[x.name,a.value,a.doc,a.edition,a.clause,a.scope,a.decision]))],
 'Потенциал · прогноз':[['Сценарий потенциала, отдельно от ТЭП','Квартир','Площадь квартир, м²','Пятно, м²','Этажей','Требуемые м/м','Лимитирует','Не подтверждено'],...cases.map(x=>[x[0]+' · прогноз / '+(s.decision35?.label||s.opt.name),...x.slice(1,8)])],
 'Участок · пересечения':[['Зона','Режим','Пересечение, м²','Источник карты'],...(geo.p?geo.p.zones.map((z,i)=>[z.name,Map30.modes[geo.zone?.rows.find(r=>r.mapIndex===i)?.mode||z.mode],geo.g.areas[i],geo.p.source]):[[geo.reason||'Нет данных для проверки пересечений']])]}
}
function print(s,m){const {d,geo,checks,cases,asks,stateLabel}=model(s,m);return '<div class="paper27"><h1>'+H(s.opt.name)+' · Паспорт участка</h1><p>ТЭП '+NGRelease.version+' · Предпроектная оценка · '+H(stateLabel)+'</p><p>Площадь участка '+F(d.land)+' м². Площадь для размещения зданий '+F(geo.g?.free)+' м² (предварительно).</p><h2>ЗОУИТ</h2>'+Zone57.summary(E.zones(s,geo.p,geo.reviewed))+rows(['Вариант','Квартир','м² жилья','Ограничение'],cases.map(x=>[H(x[0]),F(x[1]),F(x[2]),H(x[6])]))+rows(['Проверка','Проект','Предел','Статус'],checks.map(x=>[H(x.name),F(x.fact),F(x.limit),E.labels[x.code]]))+'<h2>Что запросить</h2><p>'+H(asks.join('; ')||'Нет открытых строк')+'</p><p>Документы и основания: в Excel матрицы. Не заменяет ГПЗУ, заключение ГИПа или технические условия.</p></div>'}
root.Review34UI={summary,plot,sheets,print,model};
})(window);
