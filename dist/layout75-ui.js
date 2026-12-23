(function(root){
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const fmt=x=>Number.isFinite(x)?x.toLocaleString('ru-RU',{maximumFractionDigits:2}):'не определено';
const fields=[['width','Ширина корпуса, м'],['depth','Длина корпуса, м'],['count','Количество корпусов'],['floors','Этажность'],['gap','Минимальный интервал между корпусами, м'],['step','Шаг поиска, м'],['parking','Парковки / маневрирование, м²'],['roads','Проезды / пожарные пути, м²'],['green','Озеленение, м²'],['kids','Детские площадки, м²'],['sport','Спортивные площадки, м²'],['other','Прочая территория, м²']];
const input=(k,name)=>'<label>'+name+'<input type="text" inputmode="decimal" data-l75="'+k+'" placeholder="Не задано"></label>';
function attach(host,project,getLand){
 if(!host)return;
 host.innerHTML='<details><summary><strong>Предварительная посадка корпусов · 0.75</strong></summary><p>До трёх схем прямоугольных корпусов на единой сверенной карте. Не генплан: инсоляция, высота, рельеф, жилые планировки, пожарные проезды и иные расстояния проверяются специалистом. Корпуса не передаются в проект автоматически.</p><p data-l75status role="status"></p><h4>Габариты и ограничения</h4><div class="grid27">'+fields.slice(0,6).map(([k,n])=>input(k,n)).join('')+'</div><p>Отступ от границы берётся из сверенной карты. Интервал между корпусами задайте по документации. Система не вычисляет противопожарные или санитарные расстояния.</p><label>Основание размера, интервала и отступа (документ / пункт / лист)<textarea data-l75="proof" maxlength="700" rows="2"></textarea></label><p><label><input type="checkbox" data-l75="confirmed"> Габариты точны, интервал и отступ применимы и сверены по указанному документу.</label></p><h4>Площадь для других элементов (не схема)</h4><button type="button" data-l75budget>Взять известные площади выбранной концепции</button><p>Введите площади из единого расчёта без двойного учёта. Ноль — только явно подтверждённое отсутствие. Прочерк — нет данных. Положительный остаток не гарантирует проезды или парковки. Не включайте в бюджет пятно корпусов.</p><div class="grid27">'+fields.slice(6).map(([k,n])=>input(k,n)).join('')+'</div><div class="r34actions"><button type="button" class="primary" data-l75run>Построить варианты</button><button type="button" data-l75demo>Учебная схема</button><button type="button" data-l75export disabled>Скачать CSV схем</button><button type="button" data-act="go-planning">Перейти к концепции / ТЭП</button></div><div data-l75out></div></details>';
 const status=host.querySelector('[data-l75status]'), out=host.querySelector('[data-l75out]'),exportButton=host.querySelector('[data-l75export]');
 let latest=null;const get=()=>Object.fromEntries([...host.querySelectorAll('[data-l75]')].map(e=>[e.dataset.l75,e.type==='checkbox'?e.checked:e.value]));
 const current=()=>{if(root.state&&root.state!==project)throw Error('Проект изменился. Откройте раздел заново.');return Layout75.context(project,getLand())};
 function clear(reason){latest=null;out.innerHTML='';exportButton.disabled=true;status.textContent=reason;}
 try{const c=current();status.textContent='Готово к поиску · КН '+c.map.cad+' · отступ карты '+fmt(c.map.opt.setback)+' м · Кз ≤ '+fmt(c.limits.kz)+' % · КПЗ ≤ '+fmt(c.limits.kpd)+' · этажей ≤ '+fmt(c.limits.floors)}catch(e){status.textContent=e.message}
 host.addEventListener('input',()=>{if(latest)clear('Исходные данные изменены; повторите поиск.')});
 host.querySelector('[data-l75budget]').onclick=()=>{try{
 const d=PlanningEngine.study(project),q=d.z?.rows?.[d.idx];
 if(!d.concept||!q||q.error)throw Error('Сначала выберите рассчитанную предварительную концепцию.');
 if(!confirm('Перенести ориентировочные площади из выбранной концепции в форму посадки? Поля бюджета будут очищены и заполнены известными значениями. После изменения числа корпусов сверить потребность заново.'))return;
 const values={parking:q.parkingArea,roads:q.roadArea,green:q.greenArea,kids:q.kids,sport:q.sport,other:null};
 for(const [k,v] of Object.entries(values))host.querySelector('[data-l75="'+k+'"]').value=Number.isFinite(v)?String(v):'';
 clear('Из концепции «'+q.name+'» перенесены только известные площади. Прочие площади, включая резерв и площадки отдыха/хознужд, уточнить отдельно; применимость требуется сверить. Бюджет не доказывает размещение.');
 }catch(e){clear(e.message)}};
 host.querySelector('[data-l75demo]').onclick=()=>{try{
 const r=Layout75.rect,map={cad:'69:99:9999999:999999999987',source:'Синтетический учебный контур, не нормативный документ',origin:null,region:'tver',polys:[[r(0,0,100,80),r(35,25,30,30)]],zones:[{name:'Учебный запрет',kind:'zouit',mode:'foot',polys:[[r(0,0,15,80)]]}],opt:{...Map30.defaults,setback:3,kz:25,limit:10}},c={map,geometry:Map30.geometry(map),limits:{kz:25,kpd:1.5,floors:7},stamp:'Учебная схема'};
 const demo=Layout75.compute(c,{width:15,depth:10,count:8,floors:4,gap:5,step:5,proof:'Учебное условие, не норматив',confirmed:true});
 latest=null;exportButton.disabled=true;status.textContent='УЧЕБНЫЙ ПРИМЕР. Условные размеры, геометрия и ограничения; данные проекта не меняются.';
 out.innerHTML=demo.variants.map((v,i)=>'<article class="box27"><h4>Учебная схема '+(i+1)+'</h4>'+Layout75.svg(c,v)+'<p>'+v.count+' прямоугольников, условное пятно '+fmt(v.footprint)+' м². Не расчёт проекта.</p></article>').join('');
 }catch(e){clear(e.message)}};
 host.querySelector('[data-l75run]').onclick=()=>{try{
  const c=current(),input=get(),r=Layout75.compute(c,input);latest={c,input,r};exportButton.disabled=!r.variants.length;
  status.textContent=r.variants.length?'Предлагаемых схем: '+r.variants.length+' · статус всех — эскиз, не нормативное соответствие.':r.reason;
  out.innerHTML='<p>Зелёный: доступные ячейки пятна по ранее сверенной карте; серый: прочая территория; бордовый: корпуса.</p>'+r.variants.map((v,i)=>'<article class="box27"><h4>Вариант '+(i+1)+' · '+v.count+' / '+v.requested+' корпусов</h4>'+Layout75.svg(c,v)+'<div class="scroll"><table><thead><tr><th>Пятно, м²</th><th>Надземная площадь, м²¹</th><th>Кз, %</th><th>КПЗ¹</th><th>Вне пятен и полных запретов, м²</th><th>Бюджет нужд, м²</th><th>Баланс, м²</th></tr></thead><tbody><tr>'+[v.footprint,v.gross,v.kz,v.kpd,v.remainder,v.budget,v.balance].map(n=>'<td>'+fmt(n)+'</td>').join('')+'</tr></tbody></table></div><p>'+esc(v.reason)+'</p><p>'+(!Number.isFinite(v.balance)?'Площади нужд неполны.':v.balance<0?'Дефицит площади по введённым нуждам.':'Арифметический остаток; реальная посадка нужд не проверена.')+'</p></article>').join('')+'<p>¹ Прямоугольное приближение: пятно × этажность. Это не продаваемая площадь, без подземной части. Результаты не заменяют ТЭП и нагрузку. Источник: '+esc(r.proof)+' · КН '+esc(c.map.cad)+' · '+esc(c.map.source)+'. '+(c.lock?.parking!=null?'Фиксировано мест на ЗУ '+fmt(c.lock.parking)+', в том числе наземных '+fmt(c.lock.surface)+'. Их размещение не подтверждено и не изменено.':'')+'</p>';
 }catch(e){clear(e.message)}};
 exportButton.onclick=()=>{try{if(!latest||current().stamp!==latest.c.stamp||JSON.stringify(get())!==JSON.stringify(latest.input))throw Error('Результаты устарели, постройте заново.');
 const quote=v=>'"'+String(v??'').replace(/"/g,'""')+'"',safe=v=>typeof v==='string'&&/^\s*[=+\-@]|^[\t\r\n]/.test(v)?"'"+v:v;
 const rows=[['Вариант','Корпус','КН','X, м','Y, м','Ширина, м','Длина, м','Пятно варианта, м²','Надземная площадь условно, м²','Кз, %','КПЗ условно','Бюджет, м²','Баланс, м²','Основание','Источник геометрии','СК / локальные метры','Статус']];
 latest.r.variants.forEach((v,i)=>v.buildings.forEach((b,j)=>rows.push([i+1,j+1,latest.c.map.cad,b.x,b.y,b.w,b.h,v.footprint,v.gross,v.kz,v.kpd,v.budget,v.balance,latest.r.proof,latest.c.map.source,latest.c.map.origin?'Локальная проекция WGS84, метры':latest.c.map.geo60?.crs||latest.c.map.egrnCrs66||latest.c.map.cad48?.crs||'СК сохранённой карты, метры','Предварительный эскиз; геометрия проездов и иных нужд не проверена.'])));
 const csv='\ufeff'+rows.map(a=>a.map(v=>quote(safe(v))).join(';')).join('\r\n'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='Посадка_эскизы_0.75.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }catch(e){clear(e.message)}}
}
root.Layout75UI={attach};
})(window);
