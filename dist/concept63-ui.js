(function(root){
'use strict';
const node=typeof module==='object', C=()=>node?require('./concept63'):root.Concept63;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const finite=Number.isFinite, own=(a,k)=>a!=null&&Object.prototype.hasOwnProperty.call(a,k);
const fmt=(v,u='')=>finite(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:2})+(u?' '+u:''):'—';
const txt=v=>String(v??'');
const scopeNotice='Ориентир для всего ЖК · не расчёт на границе подключения, не запрос и не ТУ';
function metric(row,detail=false){
 if(!row)return '';
 const known=finite(row.value),missing=Array.isArray(row.missing)?row.missing.filter(Boolean):[];
 const parts=Array.isArray(row.parts)?row.parts.filter(p=>finite(p.value)):[];
 const formula=row.formula||'';
 const shortMissing=missing[0]?.length>126?missing[0].slice(0,123).trimEnd()+'…':missing[0];
 const overviewMissing=missing.length&&(detail||!known)?'<p class="c63need"><b>Нужно уточнить:</b> '+esc((detail?missing.join(' '):shortMissing)||'')+'</p>':'';
 return '<div class="c63metric'+(known?' c63known':'')+(detail?' c63detail':'')+'"><div class="c63metricHead"><span>Оценка концепции</span><strong>'+esc(fmt(row.value,row.unit))+'</strong></div>'+
 (row.label?'<span class="c63small">'+esc(row.label)+'</span>':'')+(row.status&&(detail||!known)?'<span class="c63small">'+esc(row.status)+'</span>':'')+
 overviewMissing+
 ((formula||parts.length)?'<details'+(detail?' open':'')+'><summary>Как получена оценка</summary>'+
 (formula?'<p>'+esc(formula)+'</p>':'')+(parts.length?'<dl>'+parts.map(p=>'<dt>'+esc(p.label)+'</dt><dd>'+esc(fmt(p.value,p.unit))+'</dd>').join('')+'</dl>':'')+
 (!detail&&missing.length?'<p><b>Что уточнить:</b> '+esc(missing.join(' '))+'</p>':'')+'<p class="c63small">'+scopeNotice+'.</p></details>':'')+
 (detail?'<p class="c63small">'+scopeNotice+'. Ручные расчёты и ТУ заполняются отдельно ниже.</p>':'')+'</div>';
}
function readField(a,f){
 // Saved fields are editable; auto values appear only as suggestions/placeholder.
 const manual=own(a.settings,f.key),v=manual?a.settings[f.key]:'',fallback=a.inputs?.[f.key];
 const known=fallback!==null&&fallback!==undefined&&fallback!=='';
 const source=manual?'Ручное допущение':f.key==='fireFloors'&&known?'Этажность сценария: '+txt(fallback)+' эт. Введите этажность конкретного здания явно.':known?'Условное значение сценария: '+txt(fallback)+(f.unit?' '+f.unit:'')+'. Пустое поле оставляет его в силе.':'Нет данных; заполнить явно.';
 return {value:v,placeholder:!manual&&known?txt(fallback):'Не задано',source,manual};
}
function optionsHtml(options,val){
 const arr=Array.isArray(options)?options:Object.entries(options||{});
 return arr.map(o=>{const [key,label]=Array.isArray(o)?o:[o,o];return '<option value="'+esc(key)+'"'+(txt(key)===txt(val)?' selected':'')+'>'+esc(label)+'</option>'}).join('')
}
function field(a,f){
 const d=readField(a,f),v=txt(d.value);
 const id='c63_'+f.key,name=esc(f.key),text=f.type==='text'||(f.min==null&&f.max==null&&f.step==null&&!f.options);
 const attrs=' id="'+esc(id)+'" name="'+name+'" class="c63control"';
 const input=f.options?'<select'+attrs+'>'+optionsHtml(f.options,v)+'</select>':'<input'+attrs+' type="'+(text?'text':'number')+'" value="'+esc(v)+'"'+(text?' maxlength="700"':' step="'+esc(f.step??'any')+'"'+(f.min!=null?' min="'+esc(f.min)+'"':'')+(f.max!=null?' max="'+esc(f.max)+'"':''))+' placeholder="'+esc(d.placeholder)+'">';
 return '<label class="c63field" for="'+esc(id)+'"><span>'+esc(f.label)+(f.unit?', '+esc(f.unit):'')+'</span>'+input+'<small>'+esc(d.source||'Не задано')+'</small>'+(f.help?'<small>'+esc(f.help)+'</small>':'')+'</label>';
}
function form(a){
 if(!a?.eligible)return '';
 const defs=C().fields||[];
 const groups=[...new Set(defs.map(f=>f.group||'Допущения'))];
 const rows=Object.values(a.rows||{}),known=rows.filter(r=>finite(r.value)).length;
 const critical=rows.filter(r=>!finite(r.value)).length;
 return '<section class="n54panel c63formPanel" id="concept63Panel"><div class="c63formHead"><div><h2>Ориентиры инженерных ресурсов из концепции</h2><p>'+scopeNotice+'.</p></div><b>'+known+' из '+rows.length+' оценок</b></div>'+
 (critical?'<p class="c63formHint">Для остальных сетей в карточках указано, что именно нужно уточнить. Прочерк — нет данных, не ноль.</p>':'')+(a.warnings?.length?'<div class="c63warnings"><ul>'+a.warnings.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></div>':'')+
 '<details class="c63settings" id="concept63Settings"><summary>Уточнить допущения проекта одним вводом</summary><p class="c63small">Серые подсказки — условные значения, а не сохранённые исходные данные. Введите свою величину для замены допущения; очистите поле для возврата к сценарию. Этажность пожарного расчёта нужно указать явно. При сохранении записываются только изменённые параметры. Тип плит, ГВС и источник тепла меняются выше в «Единых исходных данных»; площади и население — в ТЭП.</p>'+
 '<form id="concept63form">'+groups.map(group=>'<fieldset><legend>'+esc(group)+'</legend><div class="c63fields">'+defs.filter(f=>(f.group||'Допущения')===group).map(f=>field(a,f)).join('')+'</div></fieldset>').join('')+
 '<div class="c63save"><button type="submit" class="primary">Пересчитать ориентиры</button><span id="concept63status" role="status"></span></div></form></details></section>';
}
function bind(host,read,profile,passport,save){
 const f=host.querySelector('#concept63form');if(!f)return;
 const initial=read(),p=profile(),a=C().assess(initial,p,passport());
 const first=Object.fromEntries(new FormData(f));
 f.onsubmit=ev=>{
  ev.preventDefault();
  try{
   if(read()!==initial)throw Error('Проект изменился, откройте форму повторно.');
   const now=C().assess(read(),profile(),passport());if(!now.eligible||(now.stamp!==a.stamp||now.fireStamp!==a.fireStamp))throw Error('Концепция изменилась, откройте форму повторно.');
   const current=Object.fromEntries(new FormData(f)),patch=Object.fromEntries(Object.entries(current).filter(([k,v])=>v!==first[k]));
   const msg=host.querySelector('#concept63status');
   if(!Object.keys(patch).length){if(msg)msg.textContent='Изменений нет. Исходные параметры не записаны.';return;}
   save(C().apply(read(),patch,profile(),passport()));
  }catch(err){const msg=host.querySelector('#concept63status');if(msg)msg.textContent=String(err?.message||err)}
 };
}
const api={metric,form,bind,scopeNotice};if(node)module.exports=api;else root.Concept63UI=api;
})(typeof window==='undefined'?globalThis:window);
