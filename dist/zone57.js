(function(root){
'use strict';
const node=typeof module==='object',G=node?require('./map-engine'):root.Map30,clip=node?require('./vendor/clip'):root.polygonClipping;
const labels={unknown:'Не проверено',ban:'Запрет МКД',conditional:'Есть условия',allowed:'Допустимо по документу'};
const text=v=>typeof v==='string'?v.trim():'',clean=v=>text(v).slice(0,700),copy=v=>JSON.parse(JSON.stringify(v)),own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),obj=v=>v&&typeof v==='object'&&!Array.isArray(v),need=(v,msg)=>{if(!v)throw Error(msg)};
const confirmedModes={unknown:'check',ban:'foot',conditional:'check',allowed:'allow'};
const legal=z=>!['red','pzz'].includes(z.kind);
const escape=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const fmt=x=>Number.isFinite(x)?new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(x):'—';
function hash(data){
 const s=JSON.stringify(data);let h=0xcbf29ce484222325n;for(let i=0;i<s.length;i++)h=BigInt.asUintN(64,(h^BigInt(s.charCodeAt(i)))*0x100000001b3n);return s.length+':'+h.toString(16)
}
function projectContext(s){
 const q=s?.gip?.normative?.quick||{},g=s?.gip?.land||{},site=s?.planning?.site||{},main=s?.decision35?.land?.main||{};
 const id=g.cad||site.cad||main.cad||'',cards=(s?.parcels46||[]).filter(c=>c.cad===id&&c.region===s?.opt?.region).map(c=>[c.cad,c.when,c.received,c.channel,c.file,c.zones]);
 return hash([s?.opt?.region,s?.opt?.scope,s?.opt?.contour,s?.shared?.land,
  [g.cad,g.land,g.gpzu,g.pzz,g.zone,g.regStatus,g.vri,g.vriText,g.maxKz,g.maxKpd,g.maxFloors,g.maxHeight],
  [site.cad,site.land,site.area,site.gpzu,site.pzz,site.zone,site.regStatus,site.vri,site.floors,site.maxFloors,site.kz,site.kpd,site.cases,site.selected],
  [main.cad,main.area,s?.decision35?.land?.mode],cards,...(s?.sources75?.cards?.length?[s.sources75.cards.filter(c=>c.cad===id&&c.region===s?.opt?.region)]:[]),q.passportMode??'auto',q.passportCase??'1',
  (s?.houses||[]).map(h=>[h.floors,h.height,h.footprint])])
}
function pStamp(p,opts={}){
 return hash([p.region,p.cad,p.source,p.origin,p.polys,p.design,p.designPolys,p.opt?.floors,p.opt?.limit,p.opt?.kz,p.opt?.setback,opts.context??''])
}
function zStamp(p,z,opts,binding=null){return hash([pStamp(p,opts),z.name,z.kind,z.polys,binding])}
function cStamp(p,c,z,opts){return hash([pStamp(p,opts),c?.cad,c?.region,c?.channel,c?.received,c?.when,c?.file,z.name,z.reg,z.status,z.amount,z.restriction])}
function dateValid(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===v}
const realText=x=>!!text(x)&&!/^[-—–?.\s]+$/.test(text(x))&&!/^(?:нет(?: данных)?|не (?:известно|установлен[оа]?|проверен[оа]?|подтвержден[оа]?)|н[./-]?д\.?|unknown|n\/a)$/i.test(text(x));
function validateRecord(r){
 need(obj(r)&&own(labels,r.status)&&['building','all'].includes(r.scope)&&typeof r.confirmed==='boolean'&&typeof r.conditionsMet==='boolean'&&Object.keys(r).every(k=>['status','scope','confirmed','conditionsMet','doc','date','clause','note','stamp'].includes(k)),'Некорректное решение ЗОУИТ');
 for(const k of ['doc','date','clause','note','stamp'])need(typeof r[k]==='string'&&r[k].length<=700,'Некорректные реквизиты ЗОУИТ');
 return r
}
function validateMapData(p){
 for(const z of p.zones||[])if(z.zone57!=null)validateRecord(z.zone57);
 if(p.zone57Records!=null){
  need(Array.isArray(p.zone57Records)&&p.zone57Records.length<=500,'Превышен лимит записей ЗОУИТ');
  const found=new Set;for(const x of p.zone57Records){need(obj(x)&&typeof x.key==='string'&&x.key.length<=100&&!found.has(x.key)&&Object.keys(x).every(k=>['key','review'].includes(k)),'Некорректная запись зоны без контура');found.add(x.key);validateRecord(x.review)}
 }
 return p
}
function record(form,stamp){
 const r={status:form.status,scope:form.status==='ban'&&form.scope==='all'?'all':'building',confirmed:form.status!=='unknown'&&form.confirmed===true,conditionsMet:form.status==='conditional'&&form.conditionsMet===true,doc:clean(form.doc),date:clean(form.date),clause:clean(form.clause),note:clean(form.note),stamp};
 validateRecord(r);
 if(r.status!=='unknown')need(r.confirmed&&realText(r.doc)&&dateValid(r.date)&&realText(r.clause)&&realText(r.note),'Укажите документ, дату, пункт, обоснование для МКД и подтвердите сверку.');
 return r
}
function evidence(r,stamp){
 if(!r||!own(labels,r.status)||r.status==='unknown')return {status:'unknown',valid:false,mode:'check',reason:'Нет подтверждённого правового режима'};
 try{validateRecord(r)}catch{return {status:'unknown',valid:false,mode:'check',reason:'Некорректные реквизиты'}}
 if(!r.confirmed||!realText(r.doc)||!dateValid(r.date)||!realText(r.clause)||!realText(r.note))return {status:'unknown',valid:false,mode:'check',reason:'Неполное основание'};
 if(r.stamp!==stamp)return {status:'unknown',valid:false,mode:'check',reason:'Изменились участок, контур или параметры МКД; повторите сверку'};
 const mode=r.status==='ban'?(r.scope==='all'?'ban':'foot'):r.status==='conditional'&&r.conditionsMet?'allow':confirmedModes[r.status];
 return {status:r.status,valid:true,mode,reason:r.status==='conditional'&&!r.conditionsMet?'Условия известны; выполнение не проверено':'Указано пользователем на основании документа'}
}
function decide(p,index,form,opts={}){
 need(p&&Number.isInteger(index)&&p.zones[index]&&legal(p.zones[index]),'Не найдена зона для проверки');
 const o=copy(p),z=o.zones[index],binding=cardBinding(o,opts.card,opts).get(index)||null,stamp=zStamp(o,z,opts,binding);z.zone57=record(form,stamp);z.mode=evidence(z.zone57,stamp).mode;return validateMapData(o)
}
function cardFor(s,p){const cad=p?.cad||(s?.gip?.land?.cad||s?.planning?.site?.cad||s?.decision35?.land?.main?.cad),region=p?.region||s?.opt?.region;const list=(s?.parcels46||[]).filter(c=>c.cad===cad&&c.region===region);const base=list.length===1?list[0]:null;return base?(node?require('./sources75'):root.Sources75)?.zoneCard(s,p,base)||base:base}
function matchCard(p,c){
 const list=c?.zones||[],maps=p?.zones||[],taken=new Set,result=new Map();
 for(let i=0;i<list.length;i++){
  const z=list[i];if(z.status!=='Проверить'||!Number.isFinite(z.amount)||!(z.amount>0))continue;
  const reg=text(z.reg),name=text(z.name),candidate=maps.map((m,j)=>[m,j]).filter(([m,j])=>legal(m)&&!taken.has(j)&&text(m.name)&&(reg?m.name.split(' · ').some(v=>v.trim()===reg):name&&(m.name===name||m.name.startsWith(name+' · '))));
  if(candidate.length===1){const j=candidate[0][1];taken.add(j);result.set(i,j)}
 }
 return result
}
function decideCard(p,c,index,form,opts={}){
 need(p&&c?.cad===p.cad&&c?.region===p.region&&c.zones[index],'Нет записи зоны из карточки');
 need(!matchCard(p,c).has(index),'Используйте запись зоны на карте');
 const o=copy(p),key=cStamp(o,c,c.zones[index],opts),r=record(form,key);
 const current=new Set(c.zones.map(z=>cStamp(o,c,z,opts)));o.zone57Records=[...(o.zone57Records||[]).filter(x=>current.has(x.key)&&x.key!==key),{key,review:r}];
 return validateMapData(o)
}
function validCard(p,c){return c&&(!p||c.cad===p.cad&&c.region===p.region)?c:null}
function cardBinding(p,c,opts){const card=validCard(p,c);return new Map([...matchCard(p,card)].map(([i,j])=>[j,cStamp(p,card,card.zones[i],opts)]))}
function zoneEvidence(p,z,opts,binding=null){const ev=evidence(z.zone57,zStamp(p,z,opts,binding));if(ev.valid&&z.mode!==ev.mode)return {status:'unknown',valid:false,mode:'check',reason:'Режим на карте отличается от сохранённой правовой проверки; повторите сверку'};return ev}
function effectiveMap(p,c=null,opts={}){
 if(!p)return null;
 const o=copy(p),bindings=cardBinding(p,c,opts);
 o.zones.forEach((z,i)=>{if(legal(z)){const ev=zoneEvidence(p,p.zones[i],opts,bindings.get(i)||null);z.mode=ev.mode;if(!ev.valid||ev.mode==='check')o.coverageIncomplete=true;}});
 // Absence of coordinates for a relevant record must prevent a conclusive fit.
 const card=validCard(p,c),matches=matchCard(p,card);
 if(card?.channel==='nspd'||card?.zones?.some((z,i)=>!matches.has(i)))o.coverageIncomplete=true;
 return o
}
const minArea=1e-7;
function polyArea(ps){return ps.reduce((s,p)=>s+p.reduce((a,r,i)=>a+(i?-1:1)*Math.abs(G.signed(r)),0),0)}
function unionArea(p,indices){
 if(!indices.length)return 0;
 const parts=clip.intersection(p.polys,clip.union(...indices.map(i=>p.zones[i].polys)));
 return Math.max(0,polyArea(parts))
}
function review(p,c=null,opts={}){
 const card=validCard(p,c),matches=matchCard(p,card),byMap=new Map([...matches].map(([i,j])=>[j,i])),bindings=p?cardBinding(p,card,opts):new Map;
 const rows=[];let geom=null,error='';
 if(p){try{validateMapData(p);geom=G.geometry(effectiveMap(p,card,opts))}catch(e){error=e.message||'Ошибка геометрии'}}
 for(let i=0;i<(p?.zones||[]).length;i++){
  const z=p.zones[i];if(!legal(z))continue;
  const ci=byMap.get(i),v=ci==null?null:card.zones[ci],ev=zoneEvidence(p,z,opts,bindings.get(i)||null),area=geom?.areas[i]??null;
  rows.push({mapIndex:i,cardIndex:ci??null,name:z.name,kind:G.kinds[z.kind]||z.kind,reg:v?.reg||'',source:p.source,restriction:v?.restriction||'',area,status:ev.status,valid:ev.valid,mode:ev.mode,reason:ev.reason+(area!==null&&area<=minArea?' · Нулевая площадь пересечения не исключает касание границ.':''),proof:z.zone57||null,blocking:area==null||!ev.valid||ev.mode==='check'})
 }
 for(let i=0;i<(card?.zones||[]).length;i++)if(!matches.has(i)){
  const z=card.zones[i],key=p?cStamp(p,card,z,opts):'',r=(Array.isArray(p?.zone57Records)?p.zone57Records:[]).find(x=>x.key===key)?.review??null,ev=r?evidence(r,key):{status:'unknown',valid:false,mode:'check',reason:'Нет подтверждённого правового режима'};
  // A supplier's explicit zero-area result is not a legal conclusion or proof of a complete map.
  const outside=!!p&&z.status==='Нет площадного пересечения';
  rows.push({mapIndex:null,cardIndex:i,name:z.name,kind:'Карточка ЗУ',reg:z.reg,source:[card.channel,card.file,card.when||card.received].filter(Boolean).join(' · '),restriction:z.restriction,area:outside?0:null,supplierArea:Number.isFinite(z.amount)?z.amount:null,status:ev.status,valid:ev.valid,mode:'check',reason:outside?'По карточке нет площадного пересечения; границы зоны не сохранены. Возможное касание и полнота сведений требуют сверки.':'Нет пригодного контура зоны; площадь и влияние на пятно не установлены.',proof:r,blocking:true})
 }
 const ids=f=>rows.filter(r=>r.mapIndex!==null&&f(r)).map(r=>r.mapIndex);
 let intersected=null,confirmedBan=null,unknown=null,conditional=null,hard=null,overlap=null;
 if(geom)try{
  intersected=unionArea(p,ids(()=>true));confirmedBan=unionArea(p,ids(r=>r.valid&&['ban','foot'].includes(r.mode)));unknown=unionArea(p,ids(r=>!r.valid||r.mode==='check'));conditional=unionArea(p,ids(r=>r.status==='conditional'));hard=unionArea(p,ids(r=>r.valid&&r.mode==='ban'));
  overlap=Math.max(0,rows.filter(r=>r.mapIndex!==null).reduce((s,r)=>s+(r.area||0),0)-intersected);
 }catch(e){error=e.message||'Ошибка объединения зон';intersected=confirmedBan=unknown=conditional=hard=overlap=null}
 const unresolved=rows.filter(r=>r.blocking).length,blocking=!p||!geom||!!error||!!p.coverageIncomplete||card?.channel==='nspd'||unresolved>0;
 return {rows,land:geom?.land??null,intersected,confirmedBan,unknown,conditional,hard,overlap,footprint:geom?.free??null,buildingBlocked:geom?.restrict??null,unmatched:rows.filter(r=>r.mapIndex===null&&r.blocking).length,unresolved,blocking,coverageReviewed:opts.coverageReviewed===true&&!!p&&!p.coverageIncomplete&&card?.channel!=='nspd',complete:!blocking&&opts.coverageReviewed===true,error}
}
function sheets(p,c=null,opts={}){
 const r=review(p,c,opts);
 return {'ЗОУИТ · реестр':[['Кадастровый номер','Вид','Зона','Реестровый номер','Площадь пересечения, м²','Статус','Режим расчёта','Документ','Дата документа','Пункт','Обоснование','Источник','Что проверить'],...r.rows.map(z=>[p?.cad||c?.cad||'',z.kind,z.name,z.reg,z.area,labels[z.status],z.mapIndex==null?'Без контура':G.modes[z.mode],z.proof?.doc||'',z.proof?.date||'',z.proof?.clause||'',z.proof?.note||'',z.source,z.reason])],
 'ЗОУИТ · сводка':[['Показатель','Значение'],['Площадь участка по геометрии, м²',r.land],['Объединение пересечений известных зон, м²',r.intersected],['Подтверждённый запрет зданий, м²',r.confirmedBan],['Требует уточнения, м² (только известные контуры)',r.unknown],['Повторное покрытие, м²',r.overlap],['Условно доступно зданиям с учётом отступов, м²',r.footprint],['Зоны без пригодной геометрии',r.unmatched],['Комплектность',r.complete?'Пользователь подтвердил по документам':'Не подтверждена'],['Ограничения','Площадь ЗУ и знаменатель Кз / КПЗ не изменяются.']]}
}
function summary(r){return '<div class="z57metrics">'+[['Пересечения известных зон',r.intersected],['Подтверждённый запрет зданий',r.confirmedBan],['Зоны на уточнение (известные контуры)',r.unknown],['Условно доступно зданиям',r.footprint]].map(([k,v])=>'<div><span>'+escape(k)+'</span><b>'+fmt(v)+(Number.isFinite(v)?' м²':'')+'</b></div>').join('')+'</div><p class="z57notice">'+(r.error?'Ошибка: '+escape(r.error):r.blocking?'Проверка не завершена. '+(r.unmatched?'Без пригодной геометрии: '+r.unmatched+'. ':'')+'Неизвестные ограничения не считаются отсутствующими.':r.complete?'Комплектность и режимы отмечены пользователем как сверенные. Это не заключение о допустимости проекта.':'Состав слоёв ещё требуется сверить по документам.')+'</p>'}
function render(host,p,c=null,onChange,opts={}){
 if(!host)return;
 const r=review(p,c,opts),h=escape;
 host.classList.add('z57');
 host.innerHTML='<section><h3>Реестр ЗОУИТ</h3>'+summary(r)+'<p class="z57hint">Запрет размещения здания уменьшает только доступное пятно. Площадь ЗУ и знаменатель Кз / КПЗ не меняются. Запрет использования всей территории в зоне задаётся отдельно и требует прямого основания. Один участок зоны не вычитается дважды.</p>'+
 (r.rows.length?r.rows.map((z,i)=>{
  const pr=z.proof||{},editable=!!p&&typeof onChange==='function'&&(z.mapIndex!==null||z.cardIndex!==null&&z.blocking),label=labels[z.status]+(z.status==='conditional'&&pr.conditionsMet&&z.valid?' · выполнение отмечено':'');
  return '<details class="z57item"><summary><span class="z57title">'+h(z.name)+'</span><span class="z57area">'+fmt(z.area)+(Number.isFinite(z.area)?' м²':'')+'</span><span class="z57status '+(z.blocking?'z57warn':'')+'">'+h(label)+'</span></summary><div class="z57body"><p>'+h([z.kind,z.reg,z.source].filter(Boolean).join(' · '))+'</p>'+(z.restriction?'<p>'+h(z.restriction)+'</p>':'')+(z.supplierArea!=null&&z.area===null?'<p>Справочно по поставщику: '+fmt(z.supplierArea)+' м². Не применяется.</p>':'')+'<p>'+h(z.reason)+'</p>'+
  (editable?'<form data-z57-row="'+i+'" class="z57form"><label>Решение для МКД<select name="status">'+Object.entries(labels).map(([v,n])=>'<option value="'+v+'" '+((pr.status||'unknown')===v?'selected':'')+'>'+h(n)+'</option>').join('')+'</select></label><label>Область запрета<select name="scope"><option value="building" '+(pr.scope!=='all'?'selected':'')+'>Размещение зданий</option><option value="all" '+(pr.scope==='all'?'selected':'')+'>Любое использование зоны</option></select></label><label>Документ и номер<input name="doc" maxlength="700" value="'+h(pr.doc||'')+'" placeholder="Номер решения о зоне / выписки"></label><label>Дата документа<input name="date" type="date" value="'+h(pr.date||'')+'"></label><label>Пункт / раздел<input name="clause" maxlength="700" value="'+h(pr.clause||'')+'" placeholder="Пункт, лист, раздел"></label><label class="z57wide">Обоснование применимости к МКД / выполнение условий<textarea name="note" maxlength="700" rows="3">'+h(pr.note||'')+'</textarea></label><label class="z57check"><input name="confirmed" type="checkbox" '+(z.valid&&pr.confirmed?'checked':'')+'> Сверено по документу для данного участка и МКД</label><label class="z57check"><input name="conditionsMet" type="checkbox" '+(z.valid&&pr.conditionsMet?'checked':'')+'> Для условного режима: выполнение всех условий подтверждено указанным основанием</label><div class="z57wide"><button type="submit">Сохранить правовую проверку</button><span class="z57error" role="status"></span></div></form>':'')+'</div></details>'
 }).join(''):'<p>Записей зон нет. Отсутствие ограничений не установлено.</p>')+
 '<p class="z57hint">Правовое основание: ЗК РФ, ст. 105–107. Для каждой зоны проверяйте решение об установлении, границы и конкретные ограничения. <a href="https://nspd.gov.ru/map" target="_blank" rel="noopener noreferrer">НСПД — справочная карта</a>.</p></section>';
 host.querySelectorAll('form[data-z57-row]').forEach(form=>form.addEventListener('submit',ev=>{ev.preventDefault();const row=r.rows[+form.dataset.z57Row],fd=new FormData(form),data=Object.fromEntries(fd);data.confirmed=fd.has('confirmed');data.conditionsMet=fd.has('conditionsMet');try{onChange(row.mapIndex===null?decideCard(p,c,row.cardIndex,data,opts):decide(p,row.mapIndex,data,{...opts,card:c}))}catch(e){form.querySelector('.z57error').textContent=e.message}}))
}
const api={labels,legal,projectContext,cardFor,validateMapData,effectiveMap,review,decide,decideCard,sheets,summary,render};
if(node)module.exports=api;else root.Zone57=api;
})(typeof window==='undefined'?globalThis:window);
