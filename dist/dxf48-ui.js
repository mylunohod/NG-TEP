(function(root){
'use strict';
const D=root.Dxf48,G=root.Map30;
const el=id=>document.getElementById('d48'+id),esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const number=(n,d=2)=>Number.isFinite(n)?n.toLocaleString('ru-RU',{maximumFractionDigits:d}):'—';
const opts=(o,v)=>Object.entries(o).map(([k,l])=>'<option value="'+esc(k)+'" '+(k===v?'selected':'')+'>'+esc(l)+'</option>').join('');
const block=`<section class="dxf48" aria-label="Обмен с AutoCAD">
 <h2>AutoCAD / DXF · контуры участка</h2><p>Импорт и экспорт 2D-контуров в модели 1:1, без установки AutoCAD. Файлы обрабатываются локально. Для DWG используйте «Сохранить как DXF» в AutoCAD.</p>
 <div class="d48row"><label class="file27">Выбрать ASCII DXF<input type="file" id="d48File" accept=".dxf"></label><button type="button" id="d48Demo">Учебный DXF</button><button type="button" id="d48Export">Сохранить текущую карту DXF</button><button type="button" id="d48Report">Ведомость площадей</button></div>
 <details><summary>Что поддерживается</summary><p>Замкнутые прямолинейные 2D LWPOLYLINE и POLYLINE; LINE и открытые полилинии — только справочные линии. Дуги, блоки, 3D, штриховки не превращаются в контуры. Для зоны с отверстием используйте слой исходной зоны + _HOLE. Красная линия без площади отображается, не вычитается.</p><p>Укажите кадастровый номер, единицы и исходную плоскую СК. X — восток, Y — север. Программа не переоценивает географические координаты как метры. Полученные режимы зон требуют отдельной сверки. DXF — модель для обмена, не лист ПД/РД.</p></details>
 <div id="d48Status" role="status" aria-live="polite"></div><div id="d48Input" hidden>
 <h3 id="d48Name"></h3><div class="d48grid">
 <label>Кадастровый номер ЗУ<input id="d48Cad" placeholder="69:99:…" maxlength="48"></label>
 <label>Единицы модели<select id="d48Units"><option value="">Не заданы</option><option value="6">Метры</option><option value="4">Миллиметры</option><option value="5">Сантиметры</option></select></label>
 <label>Плоская СК с зоной по документу<input id="d48Crs" maxlength="160" placeholder="Например, МСК-69, зона 2"></label>
 </div><label class="d48confirm"><input type="checkbox" id="d48Confirm"> Для сверки используйте «МСК-69, зона 2» или «СК округа, зона 2» со своими значениями. Преобразования нет. Сверил единицы, плоскую СК, оси X — восток, Y — север и принадлежность контуров указанному ЗУ.</label>
 <div id="d48Layers"></div>
 <div class="d48row"><button id="d48Preview" class="primary" type="button">Проверить и построить предпросмотр</button><button type="button" id="d48Close">Закрыть импорт</button></div>
 <div id="d48Result" hidden></div></div></section>`;
function picture(p){
 const pts=p.polys.flat(2),xs=pts.map(a=>a[0]),ys=pts.map(a=>a[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
 const m=Math.min(300/(w||1),185/(h||1)),at=([a,b])=>[170+(a-x-w/2)*m,110-(b-y-h/2)*m].map(v=>v.toFixed(3)).join(',');
 const path=ps=>ps.map(q=>q.map(r=>'M'+r.map(at).join('L')+'Z').join('')).join('');
 return '<svg viewBox="0 0 340 220" role="img" aria-label="Контуры DXF"><path d="'+path(p.polys)+'" fill="#dbeaf0" stroke="#1b4d60" stroke-width="2" fill-rule="evenodd"/>'+p.zones.map(z=>'<path d="'+path(z.polys)+'" fill="#7954af" fill-opacity=".26" stroke="#7954af" fill-rule="evenodd"/>').join('')+G.designs48(p).map(q=>'<path d="'+path([q])+'" fill="#326ec8" fill-opacity=".35" stroke="#16447f" fill-rule="evenodd"/>').join('')+(p.cad48?.lines||[]).map(l=>'<polyline points="'+l.points.map(at).join(' ')+'" fill="none" stroke="'+(l.kind==='red'?'#bc2538':'#506b7e')+'" stroke-dasharray="4 3"/>').join('')+'</svg>'
}
function attach({stateRef,region,query,getMap,apply}){
 const host=el('Input');let parsed=null,file='',demo=false,serial=0,preview=null;
 const valid=()=>state===stateRef&&el('Input')===host;
 function message(s,err=false){el('Status').textContent=s;el('Status').className=err?'mwarn':'cpInfo'}
 function invalidate(){preview=null;el('Result').hidden=true;el('Result').innerHTML=''}
 function close(){serial++;parsed=null;invalidate();host.hidden=true;message('')}
 const load=(text,name,isDemo)=>{
  invalidate();parsed=D.parse(text);demo=isDemo;file=name;el('Name').textContent=(demo?'Учебный пример · ':file+' · ')+parsed.layers.length+' слоёв';host.hidden=false;
  el('Cad').value=demo?'69:99:9999999:999999999999':query()||parsed.meta||'';
  el('Units').value=Object.hasOwn(D.allowedUnits,parsed.unit)?String(parsed.unit):'';
  el('Crs').value=demo?'Учебная местная СК':parsed.localCrs==='METRIC_X_EAST_Y_NORTH'?'':parsed.localCrs;
  el('Confirm').checked=false;
  el('Layers').innerHTML='<p>Задайте назначение слоёв. Предложенные роли — подсказки, обязательно сверьте их. Объекты на неиспользуемых слоях не включаются.</p><div class="d48layers">'+parsed.layers.map((l,i)=>'<div class="d48layer"><div><strong>'+esc(l.name)+'</strong><small>Объекты: '+l.count+' · пригодных: '+l.items.length+(Object.keys(l.skipped).length?' · вне поддержки: '+esc(Object.entries(l.skipped).map(([k,v])=>k+' ('+v+')').join(', ')):'')+'</small></div><label>Назначение<select data-layer48="'+i+'">'+opts(D.roles,D.suggested(l.name))+'</select></label></div>').join('')+'</div>';
  for(const s of el('Layers').querySelectorAll('select'))s.onchange=invalidate;
  message('DXF прочитан. $INSUNITS: '+(parsed.unit??'не задан')+' · '+(parsed.version||'версия не указана')+' · листовых объектов пропущено: '+parsed.paper+'. Карта не записана.');
 };
 const binding=()=>JSON.stringify([region(),query(),el('Cad').value.trim(),el('Units').value,el('Crs').value.trim(),el('Confirm').checked,[...el('Layers').querySelectorAll('select')].map(e=>e.value),stateRef.maps30,stateRef.gip?.land?.cad,stateRef.gip?.land?.land,stateRef.shared?.land,stateRef.planning?.site?.cad,stateRef.decision35?.land?.main]);
 for(const x of ['Cad','Units','Crs','Confirm'])el(x).oninput=invalidate;
 el('Close').onclick=close;
 el('File').onchange=async e=>{const f=e.target.files[0];if(!f)return;const q=query(),rr=region();close();const ownToken=serial;try{if(f.size>5*1024*1024)throw Error('DXF больше 5 МиБ. Выберите отдельный файл контуров.');const buf=await f.arrayBuffer();if(!valid()||ownToken!==serial||q!==query()||rr!==region())throw Error('Проект или выбранный номер изменился. Откройте DXF заново.');load(D.decode(buf),f.name,false)}catch(err){if(valid())message(err.message,true)}finally{e.target.value=''}};
 el('Demo').onclick=()=>{try{close();const p={cad:'69:99:9999999:999999999999',region:'tver',origin:null,polys:[[[[0,0],[100,0],[100,100],[0,100]]]],zones:[{name:'Учебная зона',kind:'zouit',mode:'check',polys:[[[[0,0],[20,0],[20,100],[0,100]]]]}],designPolys:[[[[30,10],[50,10],[50,30],[30,30]]],[[[60,10],[80,10],[80,30],[60,30]]]],coverageIncomplete:true,source:'Учебный контур',opt:{...G.defaults},cad48:{crs:'Учебная местная СК',file:'Учебный',units:6,lines:[{layer:'RED',kind:'red',points:[[20,0],[20,100]]}],ignored:[],paper:0}};load(D.write(p),'Учебный DXF',true)}catch(err){message(err.message,true)}};
 el('Preview').onclick=()=>{
  invalidate();try{
   const cad=el('Cad').value.trim(),q=query(),rr=demo?'tver':region();
   if(!demo&&q&&q!==cad)throw Error('Кадастровый номер отличается от выбранного в карте. Сверьте номер.');
   const x=stateRef.gip?.land,pl=stateRef.planning?.site,main=stateRef.decision35?.land?.main;
   const ids=[...new Set([x?.cad,!pl?.demo?pl?.cad:null,main?.cad].filter(Boolean).map(v=>String(v).trim()))];
   if(!demo&&(ids.length!==1||ids[0]!==cad||stateRef.opt?.scope!=='shared'||stateRef.decision35?.land?.mode==='project'&&stateRef.decision35?.land?.parts?.length))throw Error('Для импорта выберите один ЗУ и укажите совпадающий номер в паспорте. Чужой контур откройте в отдельном проекте.');
   const singleShared=stateRef.opt?.scope==='shared'&&ids.length===1&&ids[0]===cad&&!(stateRef.decision35?.land?.mode==='project'&&stateRef.decision35.land.parts?.length);
   const facts=[x?.cad===cad?Number(x.land):null,!pl?.demo&&pl?.cad===cad?Number(pl.land):null,main?.cad===cad&&main.checked?Number(main.area):null,singleShared?Number(stateRef.shared?.land):null].filter(v=>Number.isFinite(v)&&v>0);
   if(!demo&&!facts.length)throw Error('Введите площадь участка в паспорте для проверки DXF.');
   const multi=facts.some(v=>Math.abs(v-facts[0])>Math.max(1,facts[0]*.005));
   const roles=new Map(parsed.layers.map((l,i)=>[l.name,el('Layers').querySelector('[data-layer48="'+i+'"]').value]));
   const r=D.build(parsed,{cad,region:rr,unit:Number(el('Units').value),crs:el('Crs').value,confirmed:el('Confirm').checked,assignment:roles,file,expectedArea:demo?null:facts[0]});
   if(!demo&&!D.verifiedCrs52(r.map.cad48.crs,cad))throw Error('Для импорта укажите проверенную МСК с номером зоны этого округа.');
   const g=r.geometry,p=r.map;preview={result:r,stamp:binding()};
   el('Result').innerHTML='<p>СК · '+esc(p.cad48.crs)+' · X восток, Y север. Сверьте две первые точки границы по независимому источнику, м · '+esc(p.polys[0][0].slice(0,2).map(pt=>pt.join(' / ')).join(' и '))+'</p><div class="d48summary">'+picture(p)+'<dl>'+[['Площадь ЗУ',g.land],['Пятно зданий (объединение)',g.design],['Перекрытие пятен',g.designOverlap],['Непроверенные пересечения зон',g.unknown],['Отклонение от площади паспорта',r.delta]].map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+number(v)+' м²</dd></div>').join('')+'</dl></div><p>Справочные линии: '+p.cad48.lines.length+' · исключено слоёв: '+r.ignored.length+' · использовано вершин: '+r.used+'. Красные линии без площадного режима не вычитаются. Все зоны требуют проверки.</p>'+(multi||r.conflict?'<p class="mwarn">Несогласованная площадь в проекте или DXF. Сохранение заблокировано до сверки.</p>':'')+(demo?'<p>Это искусственный пример. Запись в рабочий проект отключена.</p>':'')+'<div class="d48row">'+(!demo&&!multi&&!r.conflict?'<button type="button" id="d48Apply" class="primary">Сохранить DXF-карту в проект</button>':'')+'<button type="button" id="d48PreviewReport">Ведомость предпросмотра (TXT)</button></div>';
   el('Result').hidden=false;message('Предпросмотр построен. Параметры ТЭП и нормативы не менялись.');
   el('PreviewReport').onclick=()=>download(D.report(p,g),p.cad,'txt');
   if(el('Apply'))el('Apply').onclick=()=>{try{if(!valid()||!preview||preview.stamp!==binding())throw Error('Данные изменились. Повторите предпросмотр.');if(!confirm('Сохранить карту '+cad+'? ТЭП и нормативы не изменятся; комплектность слоёв не подтверждена.'))return;const old=stateRef.maps30?.find(x=>x.cad===cad&&x.region===rr);if(old)AuditUI.download(new Blob([JSON.stringify({schema:'NG_MAP_30',items:[old]},null,2)],{type:'application/json'}),'До_импорта_DXF_'+cad.replaceAll(':','_')+'.json');if(apply(p)!==true){message('Запись отменена. Карта не заменена.');return}close();message('Карта сохранена. Сверьте контур в карте участка.')}catch(err){message(err.message,true)}};
  }catch(err){message(err.message,true)}
 };
 function download(text,cn,ext){AuditUI.download(new Blob([ext==='txt'?'\uFEFF':'',text],{type:ext==='dxf'?'application/dxf':'text/plain;charset=utf-8'}),'ТЭП_'+cn.replaceAll(':','_')+'.'+ext)}
 el('Export').onclick=()=>{try{const p=getMap();if(!confirm('Выгрузить карту в DXF в метрах 1:1? Проверьте СК и слои перед использованием в AutoCAD.'))return;download(D.write(p),p.cad,'dxf');message('DXF подготовлен. Скачайте отдельно ведомость площадей.')}catch(err){message(err.message,true)}};
 el('Report').onclick=()=>{try{const p=getMap();download(D.report(p),p.cad,'txt')}catch(err){message(err.message,true)}};return {invalidate};
}
root.Dxf48UI={block,attach};
})(window);
