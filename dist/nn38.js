(function(root,f){const a=f();if(typeof module==='object')module.exports=a;else root.NN38=a})(globalThis,function(){
'use strict';
const options=[
 {id:'low',label:'ТЖм-1 · ВРИ 2.1.1 · малоэтажная МКД',k:0.8,point:5},
 {id:'block',label:'ТЖм-1 · ВРИ 2.3 · блокированная',k:1.5,point:5},
 {id:'mid2',label:'ТЖм-2 · ВРИ 2.5 · среднеэтажная',k:1,point:6},
 {id:'mid3',label:'ТЖм-3 · ВРИ 2.5 · среднеэтажная',k:1,point:7},
 {id:'midmix',label:'ТЖсм · ВРИ 2.5 · среднеэтажная',k:1,point:8},
 {id:'high3',label:'ТЖм-3 · 2.6 · многоэтажная',point:7},
 {id:'highmix',label:'ТЖсм · 2.6 · многоэтажная',point:8}
];
const num=v=>{if(typeof v!=='number'&&typeof v!=='string')return null;const t=String(v).trim().replace(/[\s\u00a0\u202f]/g,'').replace(',','.');if(!/^\d+(?:\.\d+)?$/.test(t))return null;const x=Number(t);return Number.isFinite(x)?x:null};
function calc({area,gfa,zone,ppt,exception,kind}={}){
 const a=num(area),p=num(gfa),z=options.find(q=>q.id===zone);
 if(!a||!z)return {status:'missing',message:'Укажите площадь отдельного ЗУ и зону ПЗЗ с ВРИ.'};
 if(ppt!=='no'||exception!=='no')return {status:'manual',message:'Предел автоматически не назначается. Нужна проверка ППТ и исключений РНГП №921.'};
 if(gfa!=null&&String(gfa).trim()!==''&&p===null)return {status:'missing',message:'Проверьте суммарную поэтажную площадь.'};
 const ks=z.k!=null?[z.k]:kind==='new'?[1.5]:kind==='kept'?[1.6]:[1.5,1.6];
 return {status:'estimate',point:z.point,kpd:p==null?null:p/a,rows:ks.map(k=>({k,max:a*k,delta:p==null?null:a*k-p})),message:'Предварительная проверка по опубликованным реквизитам и индексированному тексту. Оригинал и применимость к ЗУ требуют сверки.'};
}
const fmt=(v,d=2)=>Number.isFinite(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:Math.min(d,2),minimumFractionDigits:Math.min(d,2)}):'—';
function markup(area){
return '<section id="nn38" class="d35-panel" style="margin:12px 0;padding:16px;border:1px solid #c9d6e2;border-radius:12px"><h3>Нижний Новгород · предельная плотность по ПЗЗ</h3><p class="hint">Приказ № 07-01-03/105 от 27.11.2026 · опубликован 17.12.2026 · расчётная дата действия 18.12.2026. Только для отдельного участка без ППТ и без исключения РНГП. Ориентир не заменяет ГПЗУ.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:12px;align-items:end"><label>Площадь отдельного ЗУ, м²<input name="area" inputmode="decimal" value="'+(Number.isFinite(area)&&area>0?area:'')+'"></label><label>Зона ПЗЗ и ВРИ<select name="zone"><option value="">Не установлены</option>'+options.map(o=>'<option value="'+o.id+'">'+o.label+'</option>').join('')+'</select></label><label>Есть утверждённый ППТ?<select name="ppt"><option value="">Не установлено</option><option value="no">Нет</option><option value="yes">Да</option></select></label><label>Исключение по РНГП №921?<select name="exception"><option value="">Не установлено</option><option value="no">Нет, проверено</option><option value="yes">Да / требуется проверка</option></select></label><label>Тип территории (для ВРИ 2.6)<select name="kind"><option value="">Не установлен</option><option value="new">Незастроенная</option><option value="kept">Квартал сохраняемой застройки</option></select></label><label>Суммарная поэтажная площадь всех зданий и сооружений, м²<input name="gfa" inputmode="decimal" placeholder="По применимому составу площадей"></label></div><p class="hint">КПЗ = Σ поэтажной площади / площадь ЗУ. Не подставляйте площадь квартир или надземную площадь без проверки состава.</p><div id="nn38result" role="status" aria-live="polite">Заполните условия расчёта.</div><button type="button" id="nn38export" disabled>Скачать проверку CSV</button><p><a href="https://publication.pravo.gov.ru/document/View/5201202612170016" target="_blank" rel="noopener noreferrer">Официальная публикация</a></p></section>';
}
function read(el){return Object.fromEntries([...el.querySelectorAll('input,select')].map(e=>[e.name,e.value]))}
function render(el){const r=calc(read(el)),out=el.querySelector('#nn38result');out.innerHTML='<p>'+r.message+'</p>'+(r.rows?'<p>Проектный КПЗ: <b>'+fmt(r.kpd,4)+'</b> · п. '+r.point+' приложения приказа</p><div class="scroll"><table><thead><tr><th>КПЗ</th><th>Предельная площадь, м²</th><th>Резерв (+) / превышение (−), м²</th></tr></thead><tbody>'+r.rows.map(x=>'<tr><td>'+fmt(x.k,1)+'</td><td>'+fmt(x.max)+'</td><td>'+fmt(x.delta)+'</td></tr>').join('')+'</tbody></table></div>':'');el.querySelector('#nn38export').disabled=!r.rows;return r}
if(typeof document!=='undefined'){
 document.addEventListener('input',e=>{const el=e.target.closest?.('#nn38');if(el)render(el)});
 document.addEventListener('change',e=>{const el=e.target.closest?.('#nn38');if(el)render(el)});
 document.addEventListener('click',e=>{if(e.target.id!=='nn38export')return;const el=e.target.closest('#nn38'),v=read(el),r=calc(v);if(!r.rows)return;const csv=[['Статус','Условный расчёт; применимость не подтверждена'],['Документ','07-01-03/105 от 27.11.2026'],['Пункт приложения',r.point],['ЗУ м²',num(v.area)],['Зона/ВРИ',options.find(x=>x.id===v.zone).label],['ППТ','нет'],['Исключение','нет по вводу'],['Поэтажная площадь м²',num(v.gfa)],['КПЗ проект',r.kpd],['КПЗ предел','Площадь предел м²','Резерв (+) / превышение (−) м²'],...r.rows.map(x=>[x.k,x.max,x.delta])].map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(';')).join('\r\n');const u=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='Нижний_Новгород_КПЗ_0.38.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)});
}
return {options,calc,markup};
});
