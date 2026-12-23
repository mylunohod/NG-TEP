/* Envelope77: a reversible, read-only geometric concept estimate. No project edits. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Envelope77=api})(globalThis,function(root){
'use strict';
const txt=x=>String(x??'').trim(),H=x=>String(x??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const defs={
 land:['Площадь ЗУ','м²',1,1e8],footprint:['Пятно надземных этажей','м²',1,1e8],coverage:['Доля пятна, % ЗУ','%',0.000001,100],
 above:['Надземных уровней','эт.',0,300,true],below:['Подземных уровней','эт.',0,100,true],belowFootprint:['Пятно подземных уровней','м²',1,1e8],
 nonres:['Уровней нежилого назначения (надземных)','эт.',0,300,true],technical:['Технических уровней (надземных)','эт.',0,300,true],
 livingHeight:['Высота жилого уровня (от пола до пола)','м',0.1,50],nonresHeight:['Высота нежилого уровня','м',0.1,50],techHeight:['Высота технического уровня','м',0.1,50],belowHeight:['Высота подземного уровня','м',0.1,50],roof:['Доп. высота парапета/кровли','м',0,50],
 housingEff:['Доля площади квартир от жилых внешних площадей','%',0,100],nonresEff:['Доля полезной площади нежилых этажей','%',0,100],
 aptArea:['Средняя площадь квартиры без летних помещений','м²',1,5000],persons:['Прогноз жителей на квартиру','чел./кв.',0,100],
 parkingFraction:['Подземная площадь, доступная парковке','%',0,100],parkingGross:['Площадь на одно место с проездами и конструкциями','м²/м-м',1,1000],parkingDemand:['Сопоставимая потребность подземных мест','м-м',0,1e7,true]
};
function raw(x){if(typeof x==='string'){x=x.trim().replace(/\u00a0/g,' ').replace(',','.');if(!x)return null;if(!/^\d+(?:\.\d+)?$|^\d{1,3}(?: \d{3})+(?:\.\d+)?$/.test(x))return NaN;x=Number(x.replace(/ /g,''))}return x===null||x===undefined?null:typeof x==='number'&&Number.isFinite(x)?x:NaN;}
const product=(...a)=>a.some(x=>x===null)||!Number.isFinite(a.reduce((s,x)=>s*x,1))?null:a.reduce((s,x)=>s*x,1);
const sum=(...a)=>a.every(Number.isFinite)&&Number.isFinite(a.reduce((s,x)=>s+x,0))?a.reduce((s,x)=>s+x,0):null;
const div=(a,b)=>a!==null&&b>0&&Number.isFinite(a/b)?a/b:null;
const levels=(n,quantity)=>n===0?0:product(n,quantity);
const stableFloor=x=>x===null?null:Math.floor(x+Math.min(1e-8,Math.abs(x)*2*Number.EPSILON));
const stableCeil=x=>x===null?null:Math.ceil(x-Math.min(1e-8,Math.abs(x)*2*Number.EPSILON));
const disclaimer='Укрупнённая модель одинаковых горизонтальных габаритов этажей. Не учитывает переменные контуры, наклон рельефа, фасадные элементы, реальные лестницы, шахты, перепады и толщины конструкций. Площади по внешнему контуру — не проектная площадь здания и не ЕГРН, объём — геометрическая оценка, высота — не пожарно-техническая. Не проверяет нормы и не меняет проект.';
function calculate(input={}){
 const x={},errors=[],missing=[],notes=[];
 for(const [k,[label,u,min,max,integer]] of Object.entries(defs)){
  const v=raw(input[k]);if(v===null){x[k]=null;continue}
  if(!Number.isFinite(v)||v<min||v>max||(integer&&!Number.isSafeInteger(v))){x[k]=null;errors.push(label+': требуется '+(integer?'целое ': '')+'число '+min+'–'+max+' '+u+'.')}
  else x[k]=v;
 }
 const mode=txt(input.footprintMode)|| (x.coverage!==null?'percent':'area');if(!['area','percent'].includes(mode))errors.push('Не определена методика задания пятна.');
 if(x.footprint!==null&&x.coverage!==null)errors.push('Задайте пятно только одним способом: м² или %.');
 if(mode==='area'&&x.coverage!==null||mode==='percent'&&x.footprint!==null)errors.push('Способ задания пятна не соответствует активному полю.');
 let fp=mode==='percent'?product(x.land,x.coverage===null?null:x.coverage/100):x.footprint;
 if(x.above===0&&(fp>0||x.coverage>0||x.footprint>0))errors.push('При нуле надземных уровней надземное пятно должно отсутствовать.');
 if(x.above===0&&x.roof>0)errors.push('При нуле надземных уровней добавка высоты кровли неприменима.');
 if(x.above===0)fp=0;
 if(fp!==null&&x.land!==null&&fp>x.land)errors.push('Пятно надземных уровней превышает площадь ЗУ.');
 if(x.belowFootprint!==null&&x.land!==null&&x.belowFootprint>x.land)errors.push('Пятно подземных уровней превышает площадь выбранного ЗУ.');
 if(x.above===0&&(x.nonres>0||x.technical>0))errors.push('Ненулевые нежилые/технические уровни при отсутствии надземных уровней.');
 if(x.above!==null&&((x.nonres!==null&&x.nonres>x.above)||(x.technical!==null&&x.technical>x.above)||(x.nonres!==null&&x.technical!==null&&x.nonres+x.technical>x.above)))errors.push('Нежилые и технические уровни превышают число надземных уровней.');
 const need=(k,why)=>{if(x[k]===null)missing.push({key:k,label:defs[k][0],why})};
 need('land','Для доли пятна и расчётного контура.');
 if(x.above!==0)need(mode==='percent'?'coverage':'footprint','Для расчёта габаритов надземных уровней.');
 need('above','Для общей надземной площади и числа уровней.');need('below','Для площади подземной части, числа уровней и парковки.');
 if(x.above>0){need('nonres','Не считать нежилые этажи жильём; укажите 0, если их нет.');need('technical','Не считать технические этажи жильём; укажите 0, если их нет.')}
 const living=x.above===0?0:[x.above,x.nonres,x.technical].every(Number.isFinite)&&x.nonres+x.technical<=x.above?x.above-x.nonres-x.technical:null;
 if(living>0){need('livingHeight','Для оценки высоты и объёма жилой части.');need('housingEff','Для оценки площади квартир, без подстановки коэффициента по умолчанию.');}
 if(x.above>0&&living>0&&x.housingEff===0)notes.push('Выбрана нулевая квартирная доля при жилых уровнях. Уточните назначение этажей и долю.');
 if(x.nonres>0){need('nonresHeight','Для высоты и объёма.');need('nonresEff','Для оценки полезной нежилой площади.')}
 if(x.technical>0)need('techHeight','Для высоты и объёма технических уровней.');
 if(x.below>0){need('belowFootprint','Габариты подземной и надземной частей могут различаться.');need('belowHeight','Для геометрического объёма подземных уровней.');need('parkingFraction','Для оценки площади подземной парковки.');need('parkingGross','Для оценки вместимости; не размер разметки места.')}
 if(x.above>0&&x.roof===null)notes.push('Дополнительная высота крыши или парапета не указана; общая высота с этой добавкой не рассчитана.');
 let aboveGross=levels(x.above,fp),belowGross=levels(x.below,x.belowFootprint);
 const livingGross=levels(living,fp),nonresGross=x.above===0?0:levels(x.nonres,fp),technicalGross=x.above===0?0:levels(x.technical,fp);
 const livingStack=levels(living,x.livingHeight),nonresStack=x.above===0?0:levels(x.nonres,x.nonresHeight),techStack=x.above===0?0:levels(x.technical,x.techHeight);
 const heightBody=x.above===0?0:sum(livingStack,nonresStack,techStack);
 const height=x.above===0?0:sum(heightBody,x.roof);
 const depth=levels(x.below,x.belowHeight);
 const aboveVolume=heightBody===0?0:product(fp,heightBody),belowVolume=depth===0?0:product(x.belowFootprint,depth);
 const housingArea=livingGross===0?0:product(livingGross,x.housingEff===null?null:x.housingEff/100);
 const nonresArea=nonresGross===0?0:product(nonresGross,x.nonresEff===null?null:x.nonresEff/100);
 const aptCount=housingArea===0?0:stableFloor(div(housingArea,x.aptArea));
 const population=aptCount===0?0:stableCeil(product(aptCount,x.persons));
 const parkingArea=belowGross===0||x.parkingFraction===0?0:product(belowGross,x.parkingFraction===null?null:x.parkingFraction/100);
 const capacity=parkingArea===0?0:stableFloor(div(parkingArea,x.parkingGross));
 const deficit=capacity!==null&&x.parkingDemand!==null?Math.max(0,x.parkingDemand-capacity):null;
 const perLevel=x.belowFootprint!==null&&x.parkingFraction!==null?product(x.belowFootprint,x.parkingFraction/100):null;
 let requiredLevels=x.parkingDemand===0?0:stableCeil(div(product(x.parkingDemand,x.parkingGross),perLevel));
 if(requiredLevels!==null&&requiredLevels>100){notes.push('Расчётное число подземных уровней превышает диапазон сценария. Пересмотрите допущения.');requiredLevels=null;}
 const suggestions=[];
 if(requiredLevels!==null&&x.below!==null)suggestions.push(requiredLevels>x.below?'При тех же габаритах и норме площади арифметически нужно не менее '+requiredLevels+' подземных уровней вместо '+x.below+'. Проверьте геологию, пожарные ограничения, рампы, конструкции и экономику; это не рекомендация строить.':'Арифметически '+x.below+' уровней не меньше требуемой оценки '+requiredLevels+'. Реальная вместимость не проверена.');
 if(x.above>0&&housingArea!==null&&living>0&&x.housingEff!==null&&x.housingEff<100)suggestions.push('Сравните жилую долю с реальной экспликацией. +1 п.п. эффективности при той же геометрии изменит оценку квартирной площади на '+fmt(livingGross/100)+' м². Не повышайте коэффициент без оснований.');
 const result={footprint:fp,coverage:qPercent(fp,x.land),densityProxy:div(aboveGross,x.land),aboveGross,belowGross,gross:sum(aboveGross,belowGross),living,nonres:x.above===0?0:x.nonres,technical:x.above===0?0:x.technical,levelsTotal:sum(x.above,x.below),livingGross,nonresGross,technicalGross,housingArea,nonresArea,heightBody,height,depth,aboveVolume,belowVolume,volume:sum(aboveVolume,belowVolume),aptCount,population,parkingArea,capacity,deficit,requiredLevels};
 // Never display computed results from invalid mutually-exclusive or impossible input.
 if(errors.length){for(const k in result)result[k]=null;return {valid:false,mode,inputs:x,errors,missing,notes,suggestions:[],result,disclaimer}}
 return {valid:true,mode,inputs:x,errors,missing,notes,suggestions,result,disclaimer}
}
function qPercent(a,b){return a!==null&&b>0?100*a/b:null}
function initial(state={}){
 // No scenario estimate or cross-parcel aggregate is used as input.
 const s=state||{},shared=s.shared||{},g=s.gip?.land||{},p=s.planning?.site?.demo?{}:s.planning?.site||{},main=s.decision35?.land?.main||{};
 const ids=[g.cad,p.cad,main.cad].map(txt).filter(Boolean);
 const result={footprintMode:'area'};
 if(s.opt?.scope!=='shared'||(s.opt.contour&&s.opt.contour!=='lot')||new Set(ids).size>1||s.decision35?.land?.mode==='project'&&(s.decision35.land.parts||[]).length)return result;
 const area=raw(shared.land),conflict=[g.land,p.land,main.area].filter(v=>txt(v)).some(v=>{const n=raw(v);return !Number.isFinite(n)||Math.abs(n-area)>.01});
 if(area>0&&!conflict){result.land=area;result.landSource='Текущая введённая площадь общего ЗУ; не сверка ЕГРН.'}
 if(s.houses?.length===1&&!s.planning?.optimization49&&!conflict){const n=raw(s.houses[0].footprint);if(n>0&&area>0&&n<=area){result.footprint=n;result.footprintSource='Введённое пятно единственного дома; принять только при неизменном типовом контуре.'}}
 return result;
}
const metrics=[
 ['footprint','Пятно надземной части','м²','Ввод м² или площадь ЗУ × % / 100'],
 ['coverage','Доля пятна ЗУ (арифметика)','%','Пятно / ЗУ × 100; не нормативный Кз'],
 ['aboveGross','Надземная площадь по внешнему контуру','м²','Пятно × надземные уровни'],
 ['densityProxy','Геометрическая плотность надземных уровней','отношение','Площадь по внешнему контуру / площадь ЗУ; не нормативный КПЗ и не КИТ'],
 ['belowGross','Подземная площадь по внешнему контуру','м²','Отдельное подземное пятно × подземные уровни'],
 ['gross','Геометрическая сумма площадей','м²','Надземная + подземная (один метод)'],
 ['levelsTotal','Суммарное число уровней модели','эт.','Надземные + подземные; не нормативная этажность'],
 ['living','Жилых уровней','эт.','Надземные − нежилые − технические'],
 ['livingGross','Внешняя площадь жилых уровней','м²','Пятно × жилые уровни'],
 ['nonresGross','Внешняя площадь нежилых уровней','м²','Пятно × нежилые уровни'],
 ['technicalGross','Внешняя площадь технических уровней','м²','Пятно × технические уровни'],
 ['housingArea','Оценка площади квартир без летних','м²','Внешняя площадь жилых уровней × введённая доля'],
 ['nonresArea','Оценка полезной нежилой площади','м²','Внешняя площадь нежилых уровней × введённая доля'],
 ['heightBody','Высота корпуса без дополнения кровли','м','Сумма «число уровней × высота» по типам'],
 ['height','Геометрическая высота с дополнением','м','Высота корпуса + введённое дополнение; не пожарная высота'],
 ['depth','Сумма высот подземных уровней','м','Число подземных уровней × высота; не глубина заложения'],
 ['aboveVolume','Надземный геометрический объём','м³','Пятно × высота корпуса; без объёма кровли'],
 ['belowVolume','Подземный геометрический объём','м³','Подземное пятно × сумма высот подземных уровней'],
 ['volume','Геометрический объём суммарный','м³','Надземный + подземный объём'],
 ['aptCount','Квартир (ориентир)','шт.','Площадь квартир / средняя площадь, вниз до целого'],
 ['population','Прогноз населения','чел.','Оценка квартир × явное допущение о заселении; вверх'],
 ['parkingArea','Доступная площадь подземной парковки','м²','Подземная площадь × введённая доля'],
 ['capacity','Ориентировочная вместимость подземной парковки','м-м','Доступная площадь / gross на место, вниз до целого'],
 ['deficit','Дефицит относительно введённой потребности','м-м','Макс(потребность − вместимость; 0)'],
 ['requiredLevels','Оценка необходимого числа подземных уровней','эт.','Потребность × gross на место / доступная площадь одного уровня, вверх']
];
const fmt=v=>v===null||v===undefined?'Нет данных':Number.isFinite(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:2}):String(v);
const cesc=v=>'"'+String(v??'').replace(/^[\s\uFEFF]*[=+@-]/,x=>"'"+x).replace(/"/g,'""')+'"';
function csv(a){const rows=[['Эскизная геометрия 0.77',a.disclaimer],['Исходное значение','Значение','Ед.'],...Object.entries(defs).map(([k,[label,u]])=>[label,a.inputs[k],u]),['Результат','Значение','Ед.','Пояснение'],...metrics.map(([k,label,u,formula])=>[label,a.result[k],u,formula]),...a.errors.map(e=>['Ошибка',e]),...a.missing.map(e=>['Нужны данные',e.label,e.why]),...a.notes.map(e=>['Примечание',e]),...a.suggestions.map(e=>['Что проверить',e])];return '\ufeff'+rows.map(r=>r.map(cesc).join(';')).join('\r\n')}
function mount(host,opts={}){
 if(!host||host.dataset.envelope77)return;host.dataset.envelope77='1';
 const read=typeof opts.read==='function'?opts.read:()=>opts.state||{},$=s=>host.querySelector(s);
 const groups=[['Габариты и уровни',['land','footprint','coverage','above','below','belowFootprint','nonres','technical']],['Высоты и полезные площади',['livingHeight','nonresHeight','techHeight','belowHeight','roof','housingEff','nonresEff']],['Квартиры, население и парковка',['aptArea','persons','parkingFraction','parkingGross','parkingDemand']]];
 const input=k=>'<label class="e77-field e77-'+k+'">'+H(defs[k][0])+' <small>('+H(defs[k][1])+')</small><input type="text" inputmode="'+(defs[k][4]?'numeric':'decimal')+'" autocomplete="off" name="'+k+'" placeholder="Нет данных"></label>';
 host.innerHTML='<details class="envelope77" id="envelope77"><summary>Эскизная геометрия здания · быстрый черновик</summary><p>'+H(disclaimer)+'</p><p class="e77-source"></p><label>Способ задания пятна<select name="footprintMode"><option value="area">Площадь, м²</option><option value="percent">Доля участка, %</option></select></label>'+groups.map(([label,keys])=>'<fieldset><legend>'+label+'</legend><div class="e77-fields">'+keys.map(input).join('')+'</div></fieldset>').join('')+'<p class="e77-hint">Укажите 0 только если подтверждено отсутствие уровней или потребности. Удельные доли — явные допущения пользователя; не норматив. Потребность парковки вводите только для соответствующей подземной части, после исключения иных подтверждённых мест.</p><div class="e77-actions"><button type="button" class="e77-run">Рассчитать эскиз</button><button type="button" class="e77-reset">Взять текущий ЗУ заново</button><button type="button" class="e77-export">Скачать черновик CSV</button></div><div class="e77-status" role="status"></div><div class="e77-kpis"></div><details><summary>Все показатели и формулы</summary><div class="e77-rows"></div></details><div class="e77-suggestions"></div><p>Отдельно проверить СП 54.13330.2022 (прил. А), СП 42.13330.2026 (прил. Б), применимые ПЗЗ/ГПЗУ, требования парковки, доступность и пожарную безопасность. Ни один показатель этого черновика не передаётся в нормативный расчёт автоматически.</p></details>';
 let current=null;
 const get=()=>({footprintMode:$('[name=footprintMode]').value,...Object.fromEntries(Object.keys(defs).map(k=>[k,$('[name='+k+']').value]))});
 const toggle=()=>{const area=$('[name=footprintMode]').value==='area';for(const [k,show] of [['footprint',area],['coverage',!area]]){const el=$('[name='+k+']');el.disabled=!show;el.closest('label').hidden=!show;if(!show)el.value=''}};
 function draw(){
  current=calculate(get());const r=current.result;
  $('.e77-status').innerHTML=current.errors.length?'<div class="e77-error"><b>Расчёт остановлен</b><ul>'+current.errors.map(e=>'<li>'+H(e)+'</li>').join('')+'</ul></div>':('<p><b>'+(!current.missing.length?'Введены исходные данные для основного расчёта.':'Не хватает исходных данных: '+current.missing.length)+'</b> · результат условный.</p>'+(current.missing.length?'<details><summary>Что уточнить</summary><ul>'+current.missing.map(m=>'<li>'+H(m.label+': '+m.why)+'</li>').join('')+'</ul></details>':'')+current.notes.map(e=>'<p>'+H(e)+'</p>').join(''));
  $('.e77-kpis').innerHTML=[['aboveGross','Надземная внешняя площадь','м²'],['housingArea','Оценка площади квартир','м²'],['height','Высота с дополнением','м'],['capacity','Подземные места (оценка)','м-м']].map(([k,label,u])=>'<article><small>'+H(label)+'</small><b>'+H(fmt(r[k])+(r[k]!==null?' '+u:''))+'</b></article>').join('');
  $('.e77-rows').innerHTML='<div class="e77-scroll"><table><thead><tr><th>Показатель</th><th>Результат</th><th>Метод оценки</th></tr></thead><tbody>'+metrics.map(([k,label,u,formula])=>'<tr><td>'+H(label)+'</td><td>'+H(fmt(r[k])+(r[k]!==null?' '+u:''))+'</td><td>'+H(formula)+'</td></tr>').join('')+'</tbody></table></div>';
  $('.e77-suggestions').innerHTML=current.suggestions.length?'<h4>Что можно проверить или сравнить</h4><ul>'+current.suggestions.map(e=>'<li>'+H(e)+'</li>').join('')+'</ul>':'';
  $('.e77-export').disabled=!current.valid;
 }
 function reset(){const p=initial(read());for(const k of Object.keys(defs))$('[name='+k+']').value=p[k]??'';$('[name=footprintMode]').value=p.footprintMode;toggle();$('.e77-source').textContent=[p.landSource,p.footprintSource].filter(Boolean).join(' ')||'Автоматически не приняты исходные габариты: уточните единый контур и пятно вручную.';draw();}
 host.addEventListener('change',e=>{if(e.target.name==='footprintMode')toggle();draw()});
 host.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!host.contains(b))return;if(b.classList.contains('e77-run'))return draw();if(b.classList.contains('e77-reset'))return reset();if(b.classList.contains('e77-export')){draw();if(!current.valid)return;const blob=new Blob([csv(current)],{type:'text/csv;charset=utf-8'});if(typeof opts.download==='function')return opts.download(blob,'Эскизная_геометрия_0.77.csv');const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Эскизная_геометрия_0.77.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}});
 reset();
}
return {defs,metrics,calculate,initial,csv,mount,disclaimer};
});
