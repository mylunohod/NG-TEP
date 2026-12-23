/* Supplemental, isolated pre-design programme. Existing TEP, normative and economic
   cores are read only. User assumptions must never become verified requirements. */
(function(root){
'use strict';
const known=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1e12;
function num(v){if(typeof v==='number')return known(v)?v:null;if(typeof v!=='string'||!v.trim()||!/^\d+(?:[.,]\d+)?$/.test(v.trim()))return null;const n=Number(v.replace(',','.'));return known(n)?n:null}
const txt=v=>typeof v==='string'?v.trim().slice(0,350):'';
const sum=vs=>vs.every(known)&&known(vs.reduce((a,b)=>a+b,0))?vs.reduce((a,b)=>a+b,0):null;
const gap=(need,plan)=>known(need)&&known(plan)?plan-need:null;
const display=(v)=>Number.isFinite(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:2}):'н/д';
function model(base,i={}){
 const b=base||{},n=k=>num(i[k]),r={};
 const landKeys=['housing','social','public','other'];
 const parts=landKeys.map(k=>n(k)),total=sum(parts);
 r.land={parts,total,delta:known(b.land)&&total!==null?b.land-total:null};
 const planned=k=>{const v=n(k);return Number.isSafeInteger(v)?v:null};
 r.doo={need:known(b.doo)?b.doo:null,on:planned('dooOn'),off:planned('dooOff')};
 r.school={need:known(b.school)?b.school:null,on:planned('schoolOn'),off:planned('schoolOff')};
 for(const k of ['doo','school'])r[k].gap=gap(r[k].need,r[k].on);
 const rate=n('clinicRate'),normPop=known(b.normPop)?b.normPop:null;
 r.clinic={rate,basis:txt(i.clinicBasis),need:rate!==null&&normPop!==null&&txt(i.clinicBasis)?Math.ceil(normPop*rate/1000):null};
 if(!known(r.clinic.need))r.clinic.need=null;
 const area=known(b.commercial)?b.commercial:null,workArea=n('jobArea'),jobRate=n('jobRate');
 r.jobs={area:workArea,basis:txt(i.jobBasis),rate:jobRate,value:workArea!==null&&area!==null&&workArea<=area&&jobRate>0&&txt(i.jobBasis)?Math.floor(workArea/jobRate):null,conflict:workArea!==null&&area!==null&&workArea>area};
 if(!known(r.jobs.value))r.jobs.value=null;
 const vri=n('vri'),social=n('socialFee'),basis=txt(i.feeBasis);
 r.cost={vri,social,basis,total:basis?sum([vri,social]):null};return r;
}
function base(s,z,rows){
 const q=z?.quick55?.selected,blocked=z?.quick55?.eligible&&!q,t=z?.t||{};
 const val=k=>rows?.find(x=>x.label===k)?.need??null;
 return {name:s?.opt?.name||'Проект',region:s?.opt?.region||'',variant:blocked?'Концепция не рассчитана':q?(q.name||'Условная концепция'):'ТЭП домов',
 land:blocked?null:t.land??z?.quick55?.land??null,normPop:blocked?null:q?q.normPop:z?.m?.c?.pop??null,commercial:blocked?null:q?q.commercial:t.commercial,
 doo:val('Детские сады'),school:val('Школы')};
}
function mount(host,s,z,rows){
 if(!host||host.querySelector('#program76'))return;
 const b=base(s,z,rows),d=document.createElement('details');d.id='program76';d.className='program76 box27';
 const inp=(k,label,units,step='any')=>'<label>'+label+' · '+units+'<input type="number" step="'+step+'" min="0" max="1000000000000" name="'+k+'" placeholder="Не задано"></label>';
 const ref=(k,label)=>'<label class="program76wide">'+label+'<input type="text" name="'+k+'" maxlength="350" placeholder="Документ, методика или договорённость"></label>';
 d.innerHTML='<summary>Дополнительная программа территории · черновик</summary><p>Для ГИПа. Сценарий не записывается в расчётное ядро, не заменяет проверку норм и не учитывается автоматически в ТЭП или затратах. При смене раздела поля очищаются. Скачайте таблицу, чтобы сохранить предположения.</p><div class="program76context"></div><form><fieldset><legend>Распределение ЗУ, без пересечения частей</legend><div class="program76grid">'+inp('housing','Жилая территория','м²')+inp('social','Социальные объекты','м²')+inp('public','Общественная / нежилая','м²')+inp('other','Прочая незастраиваемая','м²')+'</div><p>Включайте каждый фрагмент один раз. ЗОУИТ не всегда запрещает использование; эта разбивка не является расчётом зон.</p></fieldset><fieldset><legend>Социальные объекты · сценарий размещения</legend><div class="program76grid">'+inp('dooOn','ДОО на ЗУ','мест',1)+inp('dooOff','ДОО вне ЗУ','мест',1)+inp('schoolOn','Школы на ЗУ','мест',1)+inp('schoolOff','Школы вне ЗУ','мест',1)+inp('clinicRate','Поликлиника · заданный показатель','пос./смену на 1000 жителей')+ref('clinicBasis','Основание показателя поликлиники')+'</div><p>Внешние места показаны отдельно и не зачтены в обеспеченность без проверки доступности и документов.</p></fieldset><fieldset><legend>Коммерция и места приложения труда</legend><div class="program76grid">'+inp('jobArea','Площадь для расчёта рабочих мест','м²')+inp('jobRate','Удельная площадь рабочего места','м²/место')+ref('jobBasis','Основание оценки рабочих мест')+'</div><p>Не все коммерческие площади являются рабочими местами; укажите совместимую базу площадей.</p></fieldset><fieldset><legend>Дополнительные выплаты по земле и социальным объектам</legend><div class="program76grid">'+inp('vri','Стоимость изменения ВРИ (ввод)','₽')+inp('socialFee','Компенсация за социальные объекты (ввод)','₽')+ref('feeBasis','Основание суммы и применимость к региону')+'</div><p>Не московская формула и не расчёт обязательного платежа. Не прибавлять автоматически к уже учтённым сборам и затратам.</p></fieldset><div class="program76out" role="status" aria-live="polite"></div><button type="button" class="program76download">Скачать черновик CSV</button></form>';
 const ct=d.querySelector('.program76context');ct.textContent=b.variant+' · ЗУ '+display(b.land)+' м² · жители (градостроительная база) '+display(b.normPop)+' чел. · коммерция '+display(b.commercial)+' м²';
 const form=d.querySelector('form'),out=d.querySelector('.program76out');
 const results=()=>{const v=Object.fromEntries(new FormData(form)),r=model(b,v),a=[
 ['ЗУ · распределено, м²',r.land.total],['ЗУ · осталось распределить / превышение (−), м²',r.land.delta],
 ['ДОО · потребность, мест',r.doo.need],['ДОО · на ЗУ минус потребность, мест',r.doo.gap],['ДОО · вне ЗУ, без зачёта, мест',r.doo.off],
 ['Школы · потребность, мест',r.school.need],['Школы · на ЗУ минус потребность, мест',r.school.gap],['Школы · вне ЗУ, без зачёта, мест',r.school.off],
 ['Поликлиника · ориентир, пос./смену',r.clinic.need],['Рабочие места · ориентир, мест',r.jobs.value],['Заданные выплаты · справочно, ₽',r.cost.total]
 ];return {v,r,a}};
 function render(){const {r,a}=results();out.replaceChildren();const dl=document.createElement('dl');for(const [k,v] of a){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=display(v);if(v<0)dd.className='program76warn';dl.append(dt,dd)}out.append(dl);if(r.jobs.conflict){const p=document.createElement('p');p.className='program76warn';p.textContent='Площадь рабочих мест превышает коммерцию по ТЭП. Оценка снята.';out.append(p)}}
 form.addEventListener('input',render);form.addEventListener('submit',e=>e.preventDefault());
 d.querySelector('.program76download').addEventListener('click',()=>{const {v,a}=results(),lines=[['Черновик, не нормативное заключение'],['Проект',b.name],['Регион',b.region],['Вариант',b.variant],['ЗУ, м²',b.land],['Жители · расчётная база',b.normPop],['Коммерция · м²',b.commercial],['Исходные допущения','Значение'],...Object.entries(v),['Результат','Значение'],...a],csv=lines.map(r=>r.map(x=>{let s=String(x??'');if(typeof x==='string'&&/^[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}).join(';')).join('\r\n'),url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'})),el=document.createElement('a');el.href=url;el.download='program76-черновик.csv';el.click();setTimeout(()=>URL.revokeObjectURL(url),2000)});
 render();host.append(d);
}
const api={model,base,mount};if(typeof module==='object')module.exports=api;else root.Program76=api;
})(globalThis);
