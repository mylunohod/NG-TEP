(function(){
const P=PlanningEngine,form=$('launch24'),put=(id,v)=>{if($(id)!==document.activeElement)$(id).value=v??''};
const n=(x,d=2)=>Number.isFinite(x)?fmt(x,d):'—';
const sign=(v,d)=>v==null?'—':(v>0?'+':'')+n(v,d);
function control(d){
 const r=d.selected;
 return '<div class="duo24">'+d.info.map((m,i)=>{
  const max=i?r?.ceilingKpd:r?.ceilingKz,unit=i?'':'%',dp=i?4:2;
  const val=v=>v==null?'—':n(v,dp)+unit;
  const pct=m.limit>0?m.current/m.limit*100:max>0?m.current/max*100:null;
  return '<div class="coef24 '+(m.exceed?'over24':'')+'"><div class="head24"><strong>'+(i?'КПЗ · плотность застройки':'КЗ · застройка участка')+'</strong><span>'+esc(d.scope)+'</span></div>'+
  '<div class="num24"><div><small>Получено</small><b>'+val(m.current)+'</b></div><div><small>Макс. по ограничениям</small><b>'+(m.limit==null?'Не задан':val(m.limit))+'</b></div>'+(r?'<div><small>Предел сценария</small><b>'+val(max)+'</b></div>':'')+'</div>'+
  (pct!=null?'<div class="gauge24"><i style="width:'+Math.min(100,Math.max(0,pct))+'%"></i></div>':'')+
  '<p>'+(i?'Надземная площадь':'Пятно застройки')+' <b>'+n(m.value)+' м²</b>'+(m.maxArea!=null?' из '+n(m.maxArea)+' м²':'')+(!i&&m.current!=null?' · КЗ '+n(m.current/100,4)+(m.limit!=null?' из '+n(m.limit/100,4):''):'')+'</p>'+
  (m.delta!=null?'<p class="delta24">'+(m.exceed?'Превышение':'Запас')+' '+n(Math.abs(m.delta),Math.abs(m.delta)<.01&&m.delta?6:2)+' м² · '+sign(m.diff,dp)+(i?'':' п. п.')+'</p>':'')+
  '<small>'+(m.limit==null?(m.source==='Ошибка ввода'?'Исправьте значение предела.':'Предел по документам не задан.'):esc(m.source))+(r&&m.limit==null?' Шкала по сценарию.':'')+'</small></div>';
 }).join('')+'</div>';
}
const grid=(heads,rows)=>'<div class="scroll"><table class="grid24"><thead><tr>'+heads.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
function display(x){
 const d=x.study,r=d.selected,a=x.auto.vals;
 const title='<div class="head24"><strong>'+esc(d.ref)+'</strong><span>'+esc(Regional.profile(state.opt).city)+' · '+esc(d.landSource)+'</span></div>';
 const explain=d.hasTEP&&d.concept?'Включён режим отдельной концепции. ТЭП и технические условия существующего ЖК сохранены отдельно.':d.assumed?'Расчёт обновляется при изменении площади. Введённые ТЭП домов заменят сценарий автоматически.':'';
 const problems=d.warnings.concat(d.concept&&!r?[d.z.error||d.z.rows?.[d.idx]?.error||'При этих ограничениях целая квартира не размещается. Проверьте пределы и резервы.']:[]);
 let h=title+(problems.length?'<div class="p23notes">'+problems.map(esc).join('<br>')+'</div>':'');
 if(!d.land&&!d.hasTEP)return h+'<p class="hint">Для старта достаточно площади участка. Расчёт учитывает застройку, проезды, озеленение и парковку. Город и стадию можно изменить ниже.</p>';
 if(r){
  const values=[['Квартиры',n(r.q,0),'шт.'],['Жители · прогноз',n(r.forecastPop,0),'чел.'],['Машино-места',n(r.parking,0),'с коммерцией'],['Вода · жильё',n(a.water),'м³/сут'],['ЭОМ · квартиры',n(a.elec),'кВт'],['Остаток ЗУ',n(r.remaining),'м²']];
  h+='<div class="p23metrics">'+values.map(([k,v,u])=>'<div><small>'+k+'</small><strong>'+v+'</strong>'+u+'</div>').join('')+'</div>';
 }
 h+=control(d);
 if(r){
  if(x.resources.permitted)h+='<details><summary>Суммарные нагрузки с коммерцией, тепло и ливневый сток</summary><p class="hint">'+esc(x.resources.hint)+'</p>'+grid(['Нагрузка','Ед.','Оценка'],x.resources.rows.map(([l,u,v])=>[l,u,n(v)]))+'<button data-go="engineering">Изменить допущения</button></details>';
  h+='<div class="sub24"><b>Ограничивает расчёт — '+esc(r.limiting.toLowerCase())+'</b> · '+n(r.fl,0)+' эт. · '+n(r.area)+' м² квартир · '+n(r.commercial)+' м² коммерции</div>';
  h+='<div class="compare24">'+d.z.rows.map((v,i)=>'<button data-variant24="'+i+'" aria-pressed="'+(d.idx===i)+'"><b>'+esc(v.name)+'</b><span>'+(v.error?esc(v.error):n(v.q,0)+' кв. · КЗ '+n(v.kz)+'% · КПЗ '+n(v.kpd,4))+'</span></button>').join('')+'</div>';
  h+='<p class="hint">'+esc(d.assumptions)+' '+esc(explain)+'</p><details><summary>Площади, парковки, жители и социальная инфраструктура</summary>'+grid(['Показатель','Ед.','Оценка'],d.metrics.map(([k,u,v])=>[k,u,n(v,Number.isInteger(v)?0:2)]))+
   '<p class="hint">Для инженерных нагрузок используется прогноз заселения. Для парковок и социальной инфраструктуры применяется расчёт выбранной территории. '+esc(x.auto.provenance)+'</p></details>';
  h+='<details><summary>Баланс участка по видам использования</summary>'+grid(['Вид','м²','Доля ЗУ, %'],d.zones.map(([l,v])=>[l,n(v),n(v==null?null:v/d.land*100)]))+'</details>';
 }
 if(!r&&d.hasTEP&&d.concept)h+='<p class="hint">Включена отдельная концепция участка. Для расчёта по домам верните автоматический режим паспорта.</p>';
 if(d.plots.length)h+=grid(['Участок','Площадь, м²','КЗ, %','КПЗ'],d.plots.map(([k,l,a,b])=>[k,n(l),n(a),n(b,4)]));
 return h;
}
function refresh(x=EngineeringUI.passportResult()){
 const d=x.study,r=d.selected,p=state.planning?.site||{},shared=state.opt.scope==='shared';
 const a=shared?state.shared:state.houses[0];
 put('area24',a?.land);$('area24').placeholder=d.land>0?String(d.land):'Например, 10000';
 $('area24').disabled=!shared&&state.houses.length!==1;
 $('ha24').textContent=d.land>0?n(d.land/10000)+' га':'Площадь в м²';
 $('case24').disabled=!d.concept;$('case24').title=d.concept?'Сценарий участка':'Введены ТЭП. Режим выбирается в инженерном паспорте.';
 put('case24',String(d.idx));put('balance24',d.balanced?'auto':'geometry');
 for(const [id,key] of mappings)put(id,p.demo?'':p[key]);
 const keep=Array.from($('out24').querySelectorAll?.('details')||[],e=>e.open);
 $('out24').innerHTML=display(x);
 Array.from($('out24').querySelectorAll?.('details')||[]).forEach((e,i)=>e.open=!!keep[i]);
 if($('projectSummary'))$('projectSummary').classList.toggle('empty24',!d.hasTEP&&d.concept);
 if($('plotInfo')&&d.assumed)$('plotInfo').textContent='Предварительная оценка по участку';
 if($('eng24coef'))$('eng24coef').innerHTML=control(d);
 for(const id of ['audit','land','gipland','engineering','electric','gipreport','economic','reverse','standards','workflow']){
  const target=$('top24'+id);
  if(!target)continue;
  target.hidden=!d.assumed;
  if(!d.assumed)continue;
  const t=x.auto.vals,engineering=['engineering','electric'].includes(id);
  target.innerHTML='<b>Оценка по участку · '+esc(r.name)+'</b><br>'+n(d.land/10000)+' га · '+n(r.q,0)+' квартир · КЗ '+n(r.kz)+'% · КПЗ '+n(r.kpd,4)+' · '+n(r.parking,0)+' м/м'+
  (engineering?' · ЭОМ квартир '+n(t.elec)+' кВт · вода '+n(t.water)+' м³/сут · ОВ квартир '+n(t.heat)+' кВт. Подробные исходные данные задаются отдельно.':' · Данные концепции требуют проверки.')+
  ' <button data-go="gipeng">Паспорт</button>';
 }
}
const mappings=[['kz24','kz'],['kpd24','kpd'],['fl24','floors'],['ex24','excluded']];
function changeCase(value){
 const conf=state.gip.normative.quick;
 conf.passportCase=String(value);
 const other=document.querySelector('[data-en19="passportCase"]');if(other)other.value=value;
 results();
}
$('case24').onchange=e=>changeCase(e.target.value);
$('out24').onclick=e=>{const btn=e.target.closest?.('[data-variant24]');if(btn)changeCase(btn.dataset.variant24)};
$('balance24').onchange=e=>{state.opt.balance24=e.target.value;results()};
$('area24').oninput=e=>{
 const a=state.opt.scope==='shared'?state.shared:state.houses.length===1?state.houses[0]:null;
 if(!a)return;
 a.land=e.target.value===''?'':Number(e.target.value);
 const origin=document.querySelector('[data-part="'+(a===state.shared?'shared':'house')+'"][data-key="land"]');if(origin)origin.value=e.target.value;
 results();
};
for(const [id,key] of mappings)$(id).oninput=e=>{
 const plan=state.planning;
 if(plan.site.demo){plan.site={cases:JSON.parse(JSON.stringify(P.cases))};PlanningUI.render()}
 plan.site[key]=e.target.value;
 const origin=document.querySelector('[data-pl="site"][data-key="'+key+'"]');if(origin)origin.value=e.target.value;
 results();
};
$('book24').onclick=()=>$('auditExport').click();
for(const id of ['audit','land','gipland','engineering','electric','gipreport','economic','reverse','standards','workflow']){
 const panel=document.querySelector('[data-module="'+id+'"] h2');
 if(panel)panel.insertAdjacentHTML('afterend','<div class="audit-note" id="top24'+id+'"></div>');
}
window.SiteUI={refresh,control};results();
})();
