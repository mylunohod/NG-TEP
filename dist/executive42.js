(function(root){
'use strict';
const primary=['power','water','sewer','heat','rain'], titles={power:'Электроснабжение',water:'Водоснабжение',sewer:'Бытовые стоки',heat:'Теплоснабжение',rain:'Ливневая канализация',fire:'Пожарная вода',gas:'Газоснабжение',tel:'Связь'};
const estimates={power:['Сценарная оценка по всем потребителям','Квартирная составляющая'],water:['Водопотребление: среднесуточное','Жильё: хозяйственная вода'],heat:['Сценарная оценка отопления'],rain:['Ориентир притока с территории'],gas:['Ориентир на газовую котельную и прочие приборы']};
const reviewOK='Проверка расчётной базы отмечена пользователем';
const format=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
const fmt=(x,unit='')=>Number.isFinite(x)?format.format(x)+(unit?' '+unit:''):'—';
function line(key,a){
 const clean=x=>typeof x==='string'?x.trim():'', c=a.c||{}, r=a.compared, na=a.status==='Не требуется (по введённому основанию)';
 const stale=!!a.transferStale||a.review?.startsWith('Основание изменилось');
 const hasPeak=Number.isFinite(r?.value), pick=hasPeak?r:([a.main,...(estimates[key]||[]).map(label=>a.rows.find(v=>v.label===label))].find(v=>Number.isFinite(v?.value)));
 const limit=Number.isFinite(r?.limit)?r.limit:null; 
 const waterMode=key==='water'&&Number.isFinite(limit);
 // Water and sewer TU must describe the same flow regime as the assessed row, not just the same unit.
 const regimeReview=['water','sewer','fire'].includes(key)&&a.tuIssue66!=='';
 const verified=!na&&!stale&&a.review===reviewOK&&a.status==='Расчётный лист для проверки ГИПом';
 const under=a.warnings.some(w=>w.startsWith('Запрос ниже '));
 const over=a.warnings.some(w=>w.startsWith('Запрос превышает '));
 const comparable=verified&&!regimeReview&&Number.isFinite(r?.delta);
 const delta=comparable?r.delta:null;
 const display=stale||na?null:pick?.value??null, unit=pick?.unit||a.requestUnit||'', limitUnit=r?.unit||a.requestUnit||'';
 const shortage=delta!=null&&delta<0;
 const source=[a.status,clean(c.basis),clean(c.org),clean(c.point),clean(c.tuRef)].filter(Boolean);
 const badge=na?['Не требуется','dim']:stale?['Перепроверить расчёт','hold']:shortage?['Дефицит '+fmt(-delta,limitUnit),'block']:comparable&&(under||over)?['Сверить запрос на подключение','hold']:comparable?['Резерв '+fmt(delta,limitUnit),'ok']:limit==null?['Лимит по ТУ не подтверждён','hold']:regimeReview?['Сверить режим расхода по ТУ','hold']:['Лимит внесён, сравнение не подтверждено','hold'];
 const demandKind=display==null?'':/оценк/i.test(pick?.kind||'')||a.status==='Предпроектная оценка'?'Оценка':verified?'Расчёт сверён':'Расчёт не проверен';
 return {key,title:titles[key]||a.title,display,unit,limit,limitUnit,delta,label:pick?.label||'',demandKind,badge,source,na,stale,shortage,point:clean(c.point),warnings:a.warnings,
  note:waterMode?'В листе сравнивается среднесуточный ХВС. Проверьте, что ТУ относится к тому же режиму и вводу.':regimeReview&&limit!=null?'Сверьте режим расхода и границу; совпадения единиц недостаточно.':''};
}
const lines=z=>z.systems.map(g=>line(g.k,g.raw));
const blocker=z=>z.gates.find(g=>g.k==='reg'&&g.state!=='confirmed')||z.gates.find(g=>g.state==='conflict'||g.state==='short')||z.gates.find(g=>g.k!=='net'&&g.state!=='confirmed');
function action(z,rows){
 const gap=rows.find(r=>r.shortage), stale=rows.find(r=>r.stale), blocked=blocker(z);
 if(z.d.next&&!z.stale)return {text:z.d.next,role:'Уточнить у ГИПа',jump:'pro'};
 if(blocked?.k==='reg')return {text:'Сверить регламент и границы, прежде чем утверждать объём застройки.',role:'ГИП + архитектор',jump:'go-plot'};
 if(gap)return {text:'Проверить очередность и варианты подключения: '+gap.title.toLowerCase()+', дефицит '+fmt(-gap.delta,gap.limitUnit)+'.',role:'ГИП + профильный специалист',system:gap.key};
 if(stale)return {text:'Обновить расчёт: '+stale.title.toLowerCase()+'. Старый результат не используется для вывода.',role:'ГИП + профильный специалист',system:stale.key};
 if(blocked)return {text:blocked.name+': '+blocked.detail,role:'ГИП + профильный специалист',jump:'go-'+blocked.jump};
 const net=rows.find(r=>!r.na&&(r.delta==null||r.badge[1]!=='ok'));
 if(net)return {text:'Сверить потребность, режим и ТУ по точке подключения: '+net.title.toLowerCase()+'.',role:'ГИП + профильный специалист',system:net.key};
 return {text:'Передать проверенные показатели и основания ГИПу для решения.',role:'ГИП',jump:'pro'};
}
function digest(z,name,rows=lines(z)){
 const hidden=rows.filter(r=>!primary.includes(r.key)), show=(hidden.some(r=>r.shortage||r.stale)?rows:rows.filter(r=>primary.includes(r.key))).filter(r=>!r.na);
 const note=blocker(z);
 return [z.s.opt.name+' · '+name, 'Потенциал сценария: '+fmt(z.t.sales,'м² к продаже')+' / '+fmt(z.t.apartments,'кв.')+' (не нормативный максимум).',
 'Ограничение: '+(note?note.name+' · '+note.detail:'Открытых отклонений по проверенным позициям нет.'),'Сети · '+(z.rs.label||'Весь ЖК')+': '+show.map(r=>r.title+' — '+(r.display!=null?fmt(r.display,r.unit)+(r.demandKind==='Оценка'?' (оценка)':'')+', ':'')+r.badge[0]).join('; ')+'.','Следующий шаг: '+action(z,rows).text].join('\n');
}
const api={primary,titles,fmt,line,lines,blocker,action,digest};
if(typeof module==='object')module.exports=api;else root.Executive42=api;
})(globalThis);
