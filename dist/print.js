/* Изолированный печатный отчёт. Реестр, портфель и прикреплённые файлы в него не включаются. */
(function(){
 if(!document.body)return;
 let mode='brief';
 const out=document.createElement('article');out.id='printReport';document.body.appendChild(out);
 function format(x,dp=2){
  if(x==null||x==='')return '—';
  return typeof x==='number'?fmt(x,Number.isInteger(x)?0:Math.min(dp,2)):esc(x)
 }
 function table(head,rows,widths=[]){
  return '<table><colgroup>'+head.map((_,i)=>'<col'+(widths[i]?' style="width:'+widths[i]+'%"':'')+'>').join('')+'</colgroup><thead><tr>'+head.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+head.map((_,i)=>'<td'+(typeof r[i]==='number'&&r[i]<0?' class="bad"':'')+'>'+(typeof r[i]==='number'&&head[i]==='га'?fmt(r[i],2):format(r[i]))+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
 }
 function prepare(){
  if(mode==='rso32'&&window.RSOUI){out.innerHTML=RSOUI.paper().replace(/(<div class="paperHead">[\s\S]*?<span>)([^<]*)(<\/span>)/,'$1$2 · АЛЬФА-ВЕРСИЯ$3');return}
  const s24=presentation24(),o=typeof M.options==='function'?M.options(state,s24.opt):s24.opt,p=R.profile(o),{v,c,vs,cs,gaps,issues}=M.aggregate(s24.houses,o,s24.shared,state.audit);
  const a=AuditEngine.audit(s24),g=GIPEngine.conclusion(s24,state.gip);
  const top=(label)=>'<div class="paperHead"><b>НОВЫЙ ГОРОД　/　'+esc(label)+'</b><span>ТЭП　' + NGRelease.version + ' · АЛЬФА　·　'+new Date().toLocaleDateString('ru-RU')+'</span></div><h1>'+esc(o.name)+'</h1><p>'+esc(p.city)+'　/　'+esc($('stageTag').textContent)+'　/　'+(o.scope==='shared'?'Общий ЗУ':'Отдельные ЗУ')+'　/　'+esc(({lot:'Участок',micro:'Микрорайон КРТ',quarter:'Квартал'})[o.contour])+'</p>';
  const sect=(t,s)=>'<h2>'+esc(t)+'</h2>'+s;
  const text=t=>'<p>'+esc(t)+'</p>';
  const line=(x,y)=>[x.name,x.land==null?'—':fmt(x.land/10000,2),x.apartments,x.area,y.pop,y.total,y.project,y.diff,y.doo,y.school];
  let h=top('СВОДКА ПО ЖК')+'<p class="paperNote">Предварительный расчёт. Применимость норм проверяет ГИП. Прочерк означает отсутствие данных или неприменимость показателя.</p>';
  h+=sect(c.kind==='long'?'Показатели по домам · только постоянные места':'Показатели по домам · жилые машино-места',table(['Дом / ЖК','ЗУ, га','Квартир','Квартиры, м²','Жителей','Нужно','Проект','Баланс','ДОО','Школы'],[...vs.map((x,i)=>line(x,cs[i])),line(v,c)],[21,8,8,13,9,9,8,8,8,8]));
  h+=text(o.scope==='shared'?'Общий итог рассчитан по суммарной базе. Показатели домов справочные.':'Потребность округлена на каждом ЗУ. Резерв соседнего ЗУ не компенсирует дефицит.');
  const items=M.parkingChecks(v,c,o);
  h+=sect('Состав и размещение парковок, м/м',table(['Показатель','Ориентир','Проект / учтено','Баланс'],items.map(x=>[x.label,x.need,x.actual,x.diff]),[46,18,18,18]));
  if(c.parcelNorm72?.hasLocalPark)h+=text('Нормативный профиль ЗУ: во вводе могут быть места вне ЗУ. В расчёте местного профиля учитываются только места на ЗУ; внешние не подтверждены автоматически.');
  if(v.unclassified!=null)h+=text('По исходным ТЭП без разбивки · '+fmt(v.unclassified)+' м/м. Не включено в сравнение.');
  if(o.scope==='separate'&&gaps.length)h+=sect('Отклонения на отдельных участках',table(['Участок','Вид','Нужно','Проект','Баланс'],gaps.map(x=>[x.plot,x.label,x.need,x.actual,x.diff]),[32,32,12,12,12]));
  if(a.counts.fail)h+=sect('Числовые отклонения · '+a.counts.fail,text(a.rows.filter(x=>x.status==='fail').slice(0,5).map(x=>x.label+' −'+format(Math.abs(x.delta))+' '+x.unit).join(' · ')+(a.counts.fail>5?' … Остальные строки в подробном отчёте.':'')));
  h+=sect('Основания и ограничения',text(p.doc)+text(R.formula(o))+text(p.note));
  if(R.tver(o))h+=text(o.reduction==='confirmed'?'Применено условное снижение 20% для площадной составляющей длительного хранения.':'Расчёт без снижения.');
  h+=issues.map(text).join('')+(state.audit?.sourceChecks||[]).map(x=>text(x.title+' · '+x.ref)).join('');
  if(a.b.invalid.length)h+=text('Проверьте баланс ЗУ · '+a.b.invalid.join(', '));
  if(mode==='all'){
   if(window.Studio){const m=Core27.snapshot(state);h+=sect('Базы расчёта и полнота данных',table(m.controls[0],m.controls.slice(1)))+sect('Риски проекта',table(['Уровень','Проверка'],m.notes.map(([k,t])=>[({red:'Риск',amber:'Уточнить',gray:'Нет данных',green:'Проверено'})[k],t]),[20,80]))+text(Core27.compare(state)[0][1])}
   const book=AuditUI.sheets();
   h+='<section>'+top('АУДИТ')+sect('Числовые отклонения и исходные данные',table(['Показатель','Ориентир','Проект','Запас','Ед.','Проверка','Основание'],a.rows.filter(x=>x.status!=='na').map(x=>[x.label,x.need,x.actual,x.delta,x.unit,({fail:'Отклонение',pass:'В пределах',pending:'Нет данных',conditional:'Ориентир · требуется сверка'})[x.status],x.ref]),[23,10,9,8,7,13,30]))+'</section>';
   h+='<section>'+top('ТЕРРИТОРИЯ И ЭКОНОМИКА')+['Баланс ЗУ','Потенциал','Экономика','Генплан','Доп. нормы'].filter(k=>k==='Баланс ЗУ'||(k==='Экономика'?Object.values(state.audit.economic).some(v=>String(v??'').trim()):k==='Потенциал'?book[k].length>4:book[k].length>1)).map(k=>sect(k,table(book[k][0],book[k].slice(1)))).join('')+'</section>';
   if(book['Концепции']||book['Предварительные нагрузки'])h+='<section>'+top('ПРЕДПРОЕКТНАЯ ОЦЕНКА')+text('Самостоятельные сценарии по введённым допущениям. Сверьте исходные данные с текущими ТЭП.')+['Концепции','Предварительные нагрузки'].filter(k=>book[k]).map(k=>'<div class="paperBlock">'+sect(k,table(book[k][0],book[k].slice(1)))+'</div>').join('')+'</section>';
   h+='<section>'+top('ВОПРОСЫ ГИПА')+text(g.decision)+table(['Приоритет','Вопрос','Действие','Основание'],g.risks.map(r=>[r.priority,r.title,r.action,r.ref]),[10,31,30,29])+'</section>';
   if(Object.values(state.gip.eng).some(v=>typeof v==='number'||Number.isFinite(parseFloat(v))))h+='<section>'+top('ИНЖЕНЕРНЫЕ НАГРУЗКИ · ранний модуль')+text('Архивная / дополнительная проверочная модель. Сравнение ниже не подтверждает актуальность ТУ; актуальная сводка расчёта, запроса и ТУ по 8 сетям приведена отдельно.')+table(['Ресурс','Ед.','Расчёт','Лимит ТУ','Резерв'],g.engineering.tu.map(t=>[t.label,t.unit,t.need,t.limit,t.remaining]))+sect('Расчёт по СП',table(book['Инженерные нагрузки'][0],book['Инженерные нагрузки'].slice(1,book['Инженерные нагрузки'].findIndex(x=>x[0]==='Ресурс')),[36,12,10,42]))+'</section>';
  }
  if(mode==='all'&&state.electric.rows.some(r=>String(r.qty??'').trim()||String(r.power??'').trim())||mode==='electric'){
   const rows=ElectricUI.sheets()['Электронагрузки'],n=rows.findIndex(x=>x[0]==='k сети');
   const part=top('ЭЛЕКТРОНАГРУЗКИ')+text(rows[0][1])+table(rows[1],rows.slice(2,n),[17,10,6,9,8,9,10,11,20])+sect('Параметры и результаты',table(['Показатель','Значение'],rows.slice(n),[40,60]));
   h=mode==='electric'?part:h+'<section>'+part+'</section>'
  }
  if(window.EngineeringUI){
    const x=EngineeringUI.passportResult(),d=x.study,r=d.selected;
    const values=d.info.map((m,i)=>[m.name,fmt(m.current,i?4:2),fmt(m.limit,i?4:2),fmt(i?r?.ceilingKpd:r?.ceilingKz,i?4:2),m.value,m.maxArea,m.delta,m.source]);
    const co=sect('Коэффициенты застройки · '+d.scope,table(['Показатель','Получено','Макс. по ограничениям','Предел сценария','Площадь, м²','Макс., м²','Запас, м²','Основание'],values,[11,10,14,12,11,11,10,21]))+
    text('КЗ — пятно застройки / площадь участка × 100%. КПЗ — надземная поэтажная площадь / площадь участка. Отрицательный запас означает превышение. Прочерк в пределе означает, что он не установлен в расчёте.');
    let land='<div class="cover24">'+top('ОЦЕНКА УЧАСТКА')+text(d.ref+' · '+fmt(d.land,2)+' м² · '+(d.land>0?fmt(d.land/10000,2)+' га':'—'))+(d.site.cad?text(d.site.cad):"")+co;
    if(r){
      const metrics=d.metrics,mid=Math.ceil(metrics.length/2);
      land+=sect('Показатели выбранного варианта',table(['Показатель','Ед.','Оценка','Показатель','Ед.','Оценка'],metrics.slice(0,mid).map((a,i)=>[...a,...(metrics[mid+i]||[])]),[30,9,11,30,9,11]))+
       sect('Сравнение сценариев',table(['Вариант','Квартиры','Жители','КЗ, %','КПЗ','Места','Остаток, м²','Что ограничивает'],d.z.rows.map(a=>[a.name,a.q,a.forecastPop,a.kz,fmt(a.kpd,4),a.parking,a.remaining,a.error||a.limiting]),[19,10,10,9,10,8,11,23]))+
       text(d.assumptions);
      const mid2=Math.ceil(d.zones.length/2);
      land+='<section>'+top('БАЛАНС И НАГРУЗКИ')+sect('Баланс территории',table(['Вид','м²','Вид','м²'],d.zones.slice(0,mid2).map((a,i)=>[...a,...(d.zones[mid2+i]||[])]),[35,15,35,15]));
    }
    if(r){
      if(x.resources.permitted)land+=sect('Условная модель для обсуждения с инженерами','')+text(x.resources.hint)+table(['Показатель','Ед.','Оценка','Метод'],x.resources.rows,[29,9,12,50]);
      land+='</section>';
    }
    if(d.plots.length)land+=sect('Отдельные участки',table(['Участок','ЗУ, м²','КЗ, %','КПЗ'],d.plots.map(row=>[...row.slice(0,3),fmt(row[3],4)])));
    land+=d.warnings.map(text).join('')+(d.z.error?text(d.z.error):'');
    if(mode==='brief'&&d.assumed)mode='site24';
    if(mode==='all'||mode==='brief')h+=co;
    if(mode==='site24'||mode==='passport'){

    const x=EngineeringUI.passportResult(),q=x.q;
    const b=x.auto,det=EngineeringUI.detailed23(x);
    h=top('ИНЖЕНЕРНЫЙ ПАСПОРТ ЖК')+text('Предварительная оценка для обсуждения. '+x.source+' · '+b.profile)+
    text('ЗУ '+(x.land>0?fmt(x.land/10000,2)+' га':'—')+' · '+b.provenance)+
    sect('Ориентиры по комплексу',table(['Показатель','Ед.','Оценка','Как получено'],b.rows,[24,10,14,52]))+
    text('Пики по группам не суммируются. Прочерк означает отсутствие расчёта. Для заявки на ТУ нужны подтверждённые исходные данные.')+
    b.notes.map(text).join('');
    if(b.basis.length)h+=sect('Исходные и принятые значения',table(['Дом / группа','Исх. м²','Исх. кв.','Оценка м²','Оценка кв.','Жители','Источник и допущения'],b.basis.map(r=>[...r.slice(0,6),r[8]]),[17,11,9,12,10,9,32]));
    if(b.units.length)h+=sect('Условные группы и максимумы по отдельности',table(b.unitHead,b.units,[21,8,8,12,13,11,12,15]));
    if(x.scenario?.assumptions){const a=x.scenario.assumptions;h+=text('Сценарий участка · '+a.floors+' эт. по сценарию, доля застройки полезной площади '+a.kz+'%, эффективность '+a.eff+'%, средняя квартира '+a.avg+' м², заселённость '+a.people+' чел./кв.');}
    h+='<section>'+sect('Исходные данные и методика без автоподстановок',table(['Показатель','Ед.','ЖК','Основание'],x.rows.filter(r=>!['Квартиры','Жители','Площадь ЗУ','Площадь квартир'].includes(r[0])||b.vals.apartments!==q.totals.apartments||b.vals.area!==q.totals.area).map(r=>r[1]==='га'&&typeof r[2]==='number'?[r[0],r[1],fmt(r[2],2),r[3]]:r),[27,10,14,49]));
    if(det.length)h+=sect('Подробные расчёты и технические условия',table(['Контур','Показатель','Ед.','Расчёт','ТУ','Баланс','Проект'],det.map(r=>[r.name,r.label,r.unit,r.value,r.limit,r.delta,r.project]),[18,29,10,11,10,11,11]));
    h+=sect('Что уточнить до ТУ',table(['Система','Подробные расчёты','Исходные данные'],x.full.map(r=>[r.label,r.status,r.need]),[24,31,45]))+x.warnings.map(text).join('')+'</section>';
    h=land+'</div><section>'+h+'</section>';
    }
  }
  if(mode==='compare'){
   h=top('СРАВНЕНИЕ ВАРИАНТОВ')+text('Самостоятельная оценка. Парковка потенциала рассчитана для жилья. Исходные параметры и профиль сверяются отдельно.');
   if(window.Studio){
    const comparison=Core27.compare(state,Studio.basis());
    h+=sect('Отклонения относительно базы: '+comparison[0][Studio.basis()+1],
     table(comparison[0].slice(0,5),comparison.slice(1).map(r=>r.slice(0,5)),[30,18,16,18,18]));
    for(let i=5;i<comparison[0].length;i+=2)h+=table(['Показатель',comparison[0][i],comparison[0][i+1]],comparison.slice(1).map(r=>[r[0],r[i],r[i+1]]),[42,29,29]);
   }
   for(const [label,rows] of Object.entries(PotentialUI.sheets()))h+=sect(label,table(rows[0],rows.slice(1).map(row=>row.map(v=>typeof v==='number'?fmt(v,2):v))));
  }
  if(['all','site24','passport','brief'].includes(mode)&&window.Net54&&window.RSOEngine&&window.Engineering19){
   const x=Engineering19.passport(state,state.gip?.normative?.quick||{});
   const cfg=state.rso32||{},profiles=cfg.profiles?.length?cfg.profiles:[RSOEngine.empty()];
   // This is the same eight-network assessment as the founder / GIP passport.
   // Legacy engineering rows may have a different basis and cannot be called a TU confirmation.
   h+='<section>'+top('АКТУАЛЬНАЯ СВОДКА РСО')+text('Расчёт, запрос и лимит — отдельные значения. Прочерк не ноль. Не суммировать максимумы раздельных вводов.');
   const selected=mode==='brief'?[Math.max(0,Math.min(cfg.active??0,profiles.length-1))]:profiles.map((_,i)=>i);
   for(const i of selected){const p=profiles[i],r=Net54.assess(state,p,x);
    const nf=(v,u)=>Number.isFinite(v)?fmt(v,2)+(u?' '+u:''):'н/д';
    h+=sect('Контур '+(i+1)+' · '+(p.label||'Весь ЖК'),table(['Система','Расчёт / ед.','Запрос / ед.','Лимит ТУ / ед.','Статус'],r.rows.map(g=>[g.title,nf(g.calc,g.calcUnit),nf(g.request,g.requestUnit),nf(g.limit,g.limitUnit),g.status]),[24,19,17,17,23]));
   }
   h+='</section>';
  }
  if(mode!=='electric'&&window.Norm72&&state.norm72){
   const a=Norm72.status(state);
   h+=sect('Нормативный профиль конкретного земельного участка',text(a.error||'Источник отмечен пользователем; проверить применимость по оригиналу.'));
   if(a.stored)h+=text(Norm72.source(a.stored));
   for(const [name,rs] of Object.entries(Norm72.sheets(state)||{})){
    if(!Array.isArray(rs)||!rs.length)continue;
    const cols=Math.max(2,...rs.filter(Array.isArray).map(r=>r.length));
    h+=sect(name,table(Array.from({length:cols},(_,i)=>i===0?'Показатель':'Сведения '+i),rs.filter(Array.isArray)));
   }
  }
  if(mode==='all'||mode==='site24'||mode==='compare'){const pr=LandDocs.provenance(state.gip?.land);if(pr.length)h+=sect('Источники ЗУ',table(['Поле','Значение','Статус','Файл','Страница','Цитата','Дата'],pr))}
  out.innerHTML=h
 }
 function print(which){mode=which;out.dataset.printOwner='legacy';prepare();PrintLayout67.prepare(out);window.print()}
 $('print').onclick=()=>print('brief');
 document.addEventListener('click',e=>{if(e.target.dataset.print)print(e.target.dataset.print)});
 window.addEventListener('beforeprint',()=>{if(out.dataset.printOwner==='studio')return;prepare();PrintLayout67.prepare(out)});
 window.addEventListener('afterprint',()=>{mode='brief';out.innerHTML='';delete out.dataset.printOwner});
})();
