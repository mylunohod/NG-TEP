// A read-only projection. Imported evidence stays in the existing parcel journal.
(function(root){
'use strict';
const node=typeof module==='object',dep=(name,key)=>node?require('./'+name):root[key];
const docs=()=>dep('land-doc-engine','LandDocs');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const unknown='Нет данных';
const fmt=(v,unit='',digits=2)=>Number.isFinite(v)?v.toLocaleString('ru-RU',{minimumFractionDigits:digits,maximumFractionDigits:digits})+(unit?' '+unit:''):unknown;

function inspect(doc){
 if(doc.kind!=='gpzu'||!doc.pages?.length||doc.pages.some((p,i)=>p.ocr||(p.suspect||!String(p.text||p.layout||'').trim())&&(p.page??i+1)<=2))
  throw Error('Нужен читаемый титул ГПЗУ. Скан и OCR требуют ручной сверки в исходных документах.');
 const rows=dep('intake781','Intake781').preview(doc).rows;
 function one(key){
  const values=[...new Set(rows.filter(r=>r.key===key).map(r=>r.value))];
  if(values.length>1)throw Error('Противоречивые данные ГПЗУ. Проверьте поле «'+docs().fields[key]+'».');
  return values[0];
 }
 const cad=one('cad'),area=one('land'),age=docs().gpzuAge(one('gpzu'));
 if(!/^\d{2}:\d{2}:\d{6,7}:\d{1,12}$/.test(cad)||!(area>0&&area<=1e10))
  throw Error('Не найден один участок с однозначной площадью. Сверьте исходные документы.');
 if(!age.issued||age.status==='future')throw Error(age.message);
 return {cad,area,age,zone:one('zone'),status:one('regStatus')};
}

function prepare(draft,doc,confirmReview){
 const x=inspect(doc);
 if(draft.gip?.land?.cad&&draft.gip.land.cad!==x.cad)throw Error('Кадастровый номер не совпадает с ГПЗУ.');
 if(docs().contextError(draft,x.cad))throw Error('Проверьте муниципалитет и кадастровый номер.');
 if(draft.shared.land!==''&&draft.shared.land!=null&&Math.abs(Number(draft.shared.land)-x.area)>.01)
  throw Error('Введённая площадь не совпадает с ГПЗУ.');
 const r=dep('intake781','Intake781').autoGpzu(draft,[doc]);
 if(!r.affected.length||r.state.gip?.land?.cad!==x.cad||Number(r.state.shared.land)!==x.area)
  throw Error(r.reason||'Требуется ручная сверка документа.');
 if(r.requiresHistoricalConfirm&&!confirmReview?.((r.historicalMessage||x.age.message)+' Использовать только для предварительной оценки?'))
  throw Error(x.age.status!=='within'?'Исторический ГПЗУ не применён.':'ГПЗУ не применён: требуется подтверждение полноты и муниципального профиля.');
 return r.state;
}

function assess(s,work,study){
 const P=dep('planning-engine','PlanningEngine'),D=docs(),d=study||P.study(s);
 const w=work||dep('work79-engine','Work79Engine').assess(s);
 const g=s.gip?.land||{},cad=w.plot.cad,age=D.gpzuAge(g.gpzu),zone=g.zone||d.site.zone;
 const evidence=g.provenance?.floorTable;
 const bound=!!cad&&cad===g.cad&&evidence?.parcel===cad&&evidence.value===g.floorTable&&
  !D.stale(g,evidence)&&!D.contextError(s,cad)&&!d.pzzFallback&&d.site.floorTable===g.floorTable;
 const source=(evidence?.sources||[]).map(x=>[x.file,x.page?'стр. '+x.page:''].filter(Boolean).join(' · ')).join(', ');
 const noReg=[g.regStatus,d.site.regStatus,d.sources.kz].includes(D.NOT_SET);
 const blocked=d.contextError||d.areaError||w.plot.cadConflict||w.plot.sourceConflict||
  (w.plot.areaConflict&&d.land>0)||d.expired?.length;
 const changedZone=g.provenance?.zone&&g.provenance.zone.value!==zone;
 const wrongUse=g.vri==='prohibited'||s.review34&&dep('review34-engine','Review34').effective(s,'vri')==='no';
 const permitted=!blocked&&!noReg&&bound&&zone&&!changedZone&&!wrongUse&&age.status==='within';
 const floor=d.concept?d.selected?.fl:w.metrics.find(x=>x.id==='floors')?.value;
 const row=permitted&&D.floorLimits(g.floorTable).find(x=>x.floor===floor);
 const exact=!!row&&d.limits.kz!=null&&d.limits.kpd!=null;
 const differs=exact&&(row.kz!==d.limits.kz||row.kpd!==d.limits.kpd);
 const applied=(key,docValue)=>{
  if(!exact)return 'Применимость предела не подтверждена; нормативная оценка недоступна.';
  const value=d.limits[key],known=[['Концепция',s.planning?.site?.[key]],
   ['Паспорт участка',g[key==='kz'?'maxKz':'maxKpd']],['Аудит',s.audit?.[key==='kz'?'kzMax':'kpdMax']]]
   .filter(([,v])=>v!=null&&String(v).trim()!==''&&Number(String(v).replace(',','.'))===value).map(([label])=>label);
  return [d.sources[key],value!==docValue?'Применённый предел отличается от строки ГПЗУ'+(known.length?' · '+known.join(', '):''):'Совпадает со строкой ГПЗУ',
   'Предварительная оценка; сверить источники и применимость'].filter(Boolean).join(' · ');
 };
 const factNote=(formula)=>formula+(noReg?' · '+(d.concept?'Сценарное':'Фактическое')+' отношение, регламент не установлен; без оценки соответствия.':!exact?' · '+(d.concept?'Сценарное':'Фактическое')+' отношение, предел не подтверждён; без оценки соответствия.':'');
 const status=noReg?D.NOT_SET:blocked?'Конфликт или устаревшая привязка. Сверьте участок.':
  !cad?'Нужен один кадастровый номер':!d.land?'Нет площади участка':wrongUse?'ВРИ не допускает использование':changedZone?'Зона изменена после импорта. Сверьте ГПЗУ.':
  g.gpzu&&age.status!=='within'?age.message:!bound?'Нет подтверждённой таблицы для участка':
  !exact?'Нет применимой строки для точной этажности':differs?'Применённый предварительный предел отличается от строки ГПЗУ. Сверьте источники.':'По ГПЗУ. Сверьте ВРИ, зону и редакцию ПЗЗ.';
 const rows=[
  ['Участок',cad||unknown,w.plot.region||'Муниципалитет не указан'],
  ['Площадь',fmt(blocked?null:d.land,'м²'),!blocked&&g.provenance?.land?.parcel===cad&&Number(g.provenance.land.value)===d.land?
   g.provenance.land.sources.map(x=>x.file+' · стр. '+x.page).join(', '):d.land?w.plot.source||'Нет источника':'Нет источника'],
  ['ГПЗУ',age.issued||'Нет даты',g.gpzu||'Нет источника'],
  ['Зона',zone||unknown,g.vriText||'ВРИ требует сверки'],
  ['Основание',status,bound?source||'Сверьте страницы ГПЗУ':d.pzzFallback?P.tverZh5Source:'Сверьте документы участка'],
  ['Этажность',fmt(blocked?null:floor,'эт.',0),d.concept?'Сценарий · '+(d.selected?.name||'не выбран'):'Введённые ТЭП'],
  ['Кз · по ГПЗУ',fmt(row?row.kz:null,'%'),row?source+' · '+floor+' эт. · Документальное значение; применимость сверить':'Нет применимой строки ГПЗУ'],
  ['КПЗ · по ГПЗУ',fmt(row?row.kpd:null),row?source+' · '+floor+' эт. · Документальное значение; применимость сверить':'Нет применимой строки ГПЗУ'],
  ['Предел Кз',fmt(exact?d.limits.kz:null,'%'),applied('kz',row?.kz)],
  ['Предел КПЗ',fmt(exact?d.limits.kpd:null),applied('kpd',row?.kpd)],
  ['Расчётный Кз',fmt(blocked?null:d.kz.current,'%'),factNote('Пятно застройки / площадь ЗУ × 100 %')],
  ['Расчётный КПЗ',fmt(blocked?null:d.kpd.current),factNote('Надземная площадь / площадь ЗУ')],
  ...w.metrics.filter(m=>['apartments','area','sales','gfa','footprint','population'].includes(m.id)).map(m=>
   [m.label,fmt(blocked||m.status==='red'?null:m.value,m.unit,['apartments','population'].includes(m.id)?0:2),m.origin||'Нет источника'])
 ];
 const econ=dep('economy75','Economy75').model(s),i=d.idx,c=econ.d.cases[i],r=econ.results[i];
 const rate=c.buildBasis==='realizable'&&c.realizableSource?.trim()&&c.realizableRate>0&&!blocked&&!noReg&&!wrongUse;
 const scopeOK=Object.entries(dep('economy75','Economy75').scope82).every(([k,v])=>k==='land'||c.coverage?.[k]===v);
 rows.push(['Строительство жилья',fmt(rate?r.housingBuild:null,'₽'),rate?
  fmt(econ.q[i].housing,'м²')+' × '+fmt(c.realizableRate,'₽/м²')+' · '+c.realizableSource+' · '+econ.q[i].housingSource:
  'Нужна итоговая ставка с коэффициентами на реализуемую площадь и её источник']);
 rows.push(['Бюджет',fmt(rate&&scopeOK&&!econ.stale&&!r.missing?.length&&!r.issues?.length?r.cost:null,'₽'),
  [scopeOK?'':'Сверьте состав ставки и отдельные статьи',econ.stale?'Сверьте базу расчёта':'',c.source||'Нет источника цен',r.missing?.length?'Уточнить в экономике позиций — '+r.missing.length:'',...(r.issues||[])].filter(Boolean).join(' · ')]);
 const nets=w.networks.map(n=>[n.label,fmt(blocked||n.status==='red'?null:n.demand,n.unit,n.id==='tel'?0:2),n.source||n.origin||'Нет источника']);
 return {rows,nets,status};
}

function view(s,work){
 const a=assess(s,work);
 const lines=rows=>rows.map(([k,v,why])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd><dd>'+esc(why)+'</dd></div>').join('');
 return '<section class="site82"><h2>Предварительный паспорт участка</h2><p>'+esc(a.status)+'</p><dl>'+
  lines(a.rows.slice(0,2))+'</dl><details><summary>Регламент, формулы и бюджет</summary><dl>'+lines(a.rows.slice(2))+
  '</dl></details><details><summary>Инженерные нагрузки · 8 направлений</summary><dl>'+lines(a.nets)+'</dl></details></section>';
}

function attach(form,submit,msg){
 const label=document.createElement('div');
 label.className='site82import';
 label.innerHTML='<label>Паспорт из ГПЗУ · PDF или TXT<input type="file" accept=".pdf,.txt" aria-label="Паспорт из ГПЗУ"></label>';
 form.querySelector('.w79quickActions').after(label);
 const input=label.querySelector('input');
 input.onchange=async()=>{
  const f=input.files[0];if(!f)return;
  if(!form.elements.region.value){msg.textContent='Сначала выберите муниципалитет.';input.value='';return}
  const before=JSON.stringify([...new FormData(form)]);
  input.disabled=true;msg.textContent='Читаем ГПЗУ в браузере…';
  try{
   const doc=await root.Intake781.readFile(f);
   if(!form.isConnected||before!==JSON.stringify([...new FormData(form)]))throw Error('Поля изменились. Повторите выбор файла.');
   await submit(true,doc);
  }catch(e){msg.textContent=e.message}finally{input.disabled=false;input.value=''}
 };
}
const api={inspect,prepare,assess,view,attach};
if(node)module.exports=api;else root.Site82=api;
})(globalThis);
