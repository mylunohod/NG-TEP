(function(){
 const ui=PotentialUI,panel=$('bridge26');
 function update(){
  const d=PlanningEngine.study(state),r=d.selected,p=ui.get();
  const alt=Potential24.assess(state,p);
  const detail=r&&+p.land===d.land&&!alt.error?'<p><b>Отдельная оценка · '+alt.q+' кв. '+(Potential24.conflicts(state,alt).length?' · вне отбора':'')+'</b> Озеленение в основном расчёте и в отдельной оценке — '+(r.greenArea==null?'—':fmt(r.greenArea,2))+' и '+(alt.greenArea==null?'—':fmt(alt.greenArea,2))+' м² соответственно. Сравните также этажность, долю подземных мест и среднюю площадь квартиры.</p>':'';
  const summary=r?esc(r.name)+' · '+r.q+' кв. · '+(r.housingPark??'—')+' м/м для жилья · '+(r.publicPark??'—')+' м/м для коммерции':d.hasTEP?'Введены ТЭП домов':'Укажите площадь на главном экране';
  panel.innerHTML='<strong>Основной расчёт · '+summary+'</strong><p>Ниже — отдельная оценка потенциала по профилю ПЗЗ. Она учитывает парковку жилья. В Твери здесь дополнительно учитывается ориентир озеленения 40% ЗУ. Пределы основного расчёта и изменения площади сверяйте отдельно.</p>'+
   detail+(d.land>0&&+p.land!==d.land?'<p>Площадь основного расчёта '+fmt(d.land,2)+' м². В сравнении '+(p.land?fmt(+p.land,2)+' м²':'площадь пока не задана')+'.</p>':'')+
   (r&&state.opt.scope!=='separate'?'<button data-copy26="1">Заполнить «Проект» из выбранного сценария</button>':'');
 }
 panel.onclick=e=>{
  if(!e.target.dataset.copy26)return;
  const d=PlanningEngine.study(state),r=d.selected,p=ui.get();
  if(!r||!confirm('Заменить колонку «Проект» выбранным сценарием и взять его площадь ЗУ? Факт и строительство сохранятся. Проверьте соответствие участка.'))return;
  if(+p.land!==d.land)p.profile.accepted=false;
  if(state.link27==="project")delete state.link27;state.linkLand27=true;p.land=d.land;p.project={apartments:r.q,population:r.forecastPop,area:r.area,gfa:r.gfa,footprint:r.footprint,commercial:r.commercial,floors:r.fl,publicNeed:r.publicPark};
  p.source26=r.name;ui.render();storeCurrent();
 };
 for(const k of ['refresh','render']){const fn=ui[k];ui[k]=()=>{fn();update()}}
 $('potential24').addEventListener('change',update);
 update();
})();
