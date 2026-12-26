(function(root){
'use strict';
const node=typeof module==='object',ajv=node?require('./schema60-standalone'):root.Schema60Standalone;
if(!ajv)throw Error('Не загружен контракт исходных данных 0.60');
const schema=ajv.schema;
// These are discrete capacities, not continuous engineering loads. Keep legacy invalid
// snapshots readable for correction, and surface field errors / block calculated use.
const rsoSchemas89=schema.properties.rso32.properties.profiles.items.properties.systems.properties;
for(const f of ['requested34','tu'])rsoSchemas89.tel.properties[f]['x-ng'].integer=true;
for(const sc of Object.values(rsoSchemas89))sc.properties.tuStatus66={title:'Статус действия ТУ по документу',type:'string'};

// Additional optional project-field: base validator allows additional properties; numeric contract is enforced by fields().
schema.properties.houses.items.properties.residentialGross={...schema.properties.houses.items.properties.area,title:'Общая площадь жилой части'};
const own=(o,k)=>o!=null&&Object.prototype.hasOwnProperty.call(o,k),obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const text=x=>typeof x==='string'?x.trim():'',placeholder=x=>/^[-—–?.\s]+$/.test(x)||/^(нет(?: данных| документа| сведений)?|неизвестно|не (?:указано|задано|известно|установлено)|уточнить|unknown|n\/a)$/i.test(x);
const missing=x=>x==null||typeof x==='string'&&(!text(x)||placeholder(text(x)));
const numericPattern=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
function number(x){if(missing(x))return null;if(typeof x==='string'){x=x.trim().replace(',','.').replace('−','-');if(/^[+-]?\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:\.\d+)?$/.test(x))x=x.replace(/[ \u00a0\u202f]/g,'');if(!numericPattern.test(x))return NaN;x=Number(x)}return typeof x==='number'&&Number.isFinite(x)?x:NaN}
const pointer=x=>x.split('/').slice(1).map(x=>x.replace(/~1/g,'/').replace(/~0/g,'~'));
const pathString=ps=>ps.reduce((s,k)=>s+(typeof k==='number'||/^\d+$/.test(k)?'['+Number(k)+']':(s?'.':'')+k),'');
const labels={opt:'Параметры проекта',shared:'Общие ТЭП',houses:'Дом',planning:'Концепция',site:'Участок',gip:'ГИП',land:'Площадь / паспорт участка',rso32:'РСО',profiles:'Контур',systems:'Сети',power:'ЭОМ',water:'Водоснабжение',sewer:'К1',heat:'Теплоснабжение',rain:'К2',fire:'Пожаротушение',gas:'Газоснабжение',tel:'Связь',water56:'Группы воды',water34:'Вода прочих потребителей',mix:'Квартирография',power60:'Ведомость ЭОМ',input60:'Инженерный паспорт',inputs:'ВРУ',rows:'Группы',normal:'Нормальный режим',fire:'Пожар',emergency:'Аварийный режим'};
function getSchema(ps){let s=schema;for(const k of ps){if(!s)return null;s=typeof k==='number'||/^\d+$/.test(k)?s.items:s.properties?.[k]}return s||null}
function human(ps,tail){return ps.map((k,i)=>typeof k==='number'||/^\d+$/.test(k)?String(Number(k)+1):(i===ps.length-1?(tail||getSchema(ps)?.title||labels[k]||k):labels[k]||k)).join(' · ')}
function item(code,ps,message,s=undefined,category=undefined){return {code,path:pathString(ps),label:human(ps)||'Проект',message,unit:s?.['x-ng']?.unit||'',section:category||labels[ps[0]]||'Исходные данные'}}
function safe(s,ps=[],level=0,seen=new Set){
 if(level>40)return item('shape',ps,'Слишком глубокие данные');
 if(typeof s==='number'&&!Number.isFinite(s))return item('shape',ps,'Недопустимое число (NaN или бесконечность)');
 if(typeof s==='bigint'||typeof s==='function'||typeof s==='symbol')return item('shape',ps,'Не поддерживается в архиве JSON');
 if(s!==null&&typeof s==='object'){
  if(seen.has(s))return item('shape',ps,'Циклическая ссылка в исходных данных');
  seen.add(s);for(const k of Object.keys(s)){if(['__proto__','constructor','prototype'].includes(k))return item('shape',[...ps,k],'Недопустимый ключ');const r=safe(s[k],[...ps,k],level+1,seen);if(r)return r}seen.delete(s)
 }return null
}
function structural(s){
 const hazard=safe(s);if(hazard)return [hazard];if(ajv(s))return [];
 const errors=ajv.errors||[];
 return errors.map(e=>{let ps=pointer(e.instancePath||'');if(e.keyword==='required')ps.push(e.params.missingProperty);const sch=getSchema(ps),type={required:'Отсутствует обязательное поле структуры',type:'Недопустимый тип поля / списка',enum:'Недопустимый вариант выбора',minItems:'Список содержит недостаточно строк',maxItems:'Превышено допустимое число строк',minimum:'Значение ниже минимального',maximum:'Значение выше максимального'};return item('shape',ps,type[e.keyword]||'Данные не соответствуют формату',sch)})
}
function fields(s,sch=schema,ps=[],out=[]){
 if(s==null)return out;
 if(sch['x-ng']&&!missing(s)){
  const r=sch['x-ng'],v=number(s),msg=!Number.isFinite(v)?'Введите конечное число; неизвестное значение оставьте пустым.':v<r.min||v>r.max?'Значение вне допустимого диапазона '+r.min+'…'+(r.max===Number.MAX_SAFE_INTEGER?'макс. точное число':r.max)+'.':r.integer&&!Number.isSafeInteger(v)?'Нужно целое число.':null;
  if(msg)out.push(item('field',ps,msg,sch));return out
 }
 if(Array.isArray(s)&&sch.items)s.forEach((v,i)=>fields(v,sch.items,[...ps,i],out));
 else if(obj(s)&&sch.properties)for(const [k,v] of Object.entries(sch.properties))if(own(s,k))fields(s[k],v,[...ps,k],out);
 return out
}
function field(path){const ps=Array.isArray(path)?path:String(path).replace(/\[(\d+)\]/g,'.$1').split('.').filter(Boolean),s=getSchema(ps);return s?{title:s.title,path:pathString(ps),...(s['x-ng']||{}),type:s.type||null}:null}
const goodPos=x=>number(x)>0;
function completeness(s,need=[],warnings=[]){
 const add=(ps,msg,section=undefined)=>need.push(item('missing',ps,msg,getSchema(ps),section));
 const warn=(ps,msg)=>warnings.push(item('context',ps,msg,getSchema(ps)));
 if(!text(s.opt?.name)||s.opt.name==='Новый ЖК')add(['opt','name'],'Назовите объект для расчётных документов.');
 const land=s.gip?.land||{},site=s.planning?.site||{},main=s.decision35?.land?.main||{};
 if(![land.cad,site.cad,main.cad].some(v=>typeof v==='string'&&!missing(v)))add(['gip','land','cad'],'Кадастровый номер или границы требуют уточнения перед проверкой регламентов.','Участок');
 if(s.opt?.scope==='shared'&&![s.shared?.land,land.land,site.land,main.area].some(goodPos))add(['shared','land'],'Площадь общего участка нужна для оценки ТЭП.','Участок');
 if(s.opt?.scope==='separate')s.houses.forEach((h,i)=>{if(!goodPos(h.land))add(['houses',i,'land'],'Укажите площадь отдельного участка дома.','Участок')});
 const ids=[land.cad,site.cad,main.cad].filter(v=>typeof v==='string'&&!missing(v)).map(v=>v.trim());if(new Set(ids).size>1)warn(['gip','land','cad'],'В источниках разные границы / кадастровые номера; уточните расчётный контур. Это может быть законное объединение, а не ошибка формата.');
 if(![land.gpzu,site.gpzu,land.pzz,site.pzz].some(v=>typeof v==='string'&&!missing(v)))add(['gip','land','gpzu'],'Источник регламента и применимость: ГПЗУ / ПЗЗ.','Участок');
 if(![land.maxKz,site.kz].some(v=>Number.isFinite(number(v)))&&!site.floorTable&&!land.floorTable)add(['gip','land','maxKz'],'Подтвердите Кз или таблицу для конкретной этажности.','Участок');
 if(![land.maxKpd,site.kpd].some(v=>Number.isFinite(number(v)))&&!site.floorTable&&!land.floorTable)add(['gip','land','maxKpd'],'Подтвердите КПЗ или таблицу для конкретной этажности.','Участок');
 if([land.regStatus,site.regStatus].includes('Градостроительный регламент не установлен'))warn(['gip','land','regStatus'],'Регламент не установлен — соответствие автоматически не подтверждается.');
 const hasConcept=!s.houses.some(h=>goodPos(h.area)||goodPos(h.apartments)||h.method==='mix'&&h.mix?.some(r=>goodPos(r.count)));
 s.houses.forEach((h,i)=>{
  if(h.method==='mix'){
   if(!Array.isArray(h.mix)||!h.mix.length)add(['houses',i,'mix'],'Заполните квартирографию; отсутствует расчётная площадь.');
   else h.mix.forEach((r,j)=>{if(missing(r.count))add(['houses',i,'mix',j,'count'],'Число квартир в строке.');else if(goodPos(r.count)&&!goodPos(r.avg))add(['houses',i,'mix',j,'avg'],'Средняя площадь для непустой строки квартирографии.')});
  }else if(!hasConcept)for(const k of ['area','apartments'])if(!goodPos(h[k]))add(['houses',i,k],k==='area'?'Укажите площадь по фактическим ТЭП.':'Укажите число квартир по фактическим ТЭП.');
  if(!hasConcept&&missing(h.population))add(['houses',i,'population'],'Расчётное население данного корпуса нужно для подробных нагрузок.');
 });
 if(hasConcept)need.push({code:'missing',path:'houses',label:'Фактические ТЭП домов',unit:'',section:'ТЭП',message:'Для концепции можно начать с площади ЗУ. Для точных нагрузок понадобятся проектные ТЭП, квартиры и жители по корпусам.'});
 const profiles=s.rso32?.profiles;
 if(!profiles?.length||profiles.every(p=>!Object.keys(p.systems||{}).length))add(['rso32'],'Для подтверждённых нагрузок задайте контуры РСО, точки, основания и технические условия.','РСО');
 else profiles.forEach((p,i)=>{
  const path=['rso32','profiles',i,'systems'];if(p.scope==='detail'&&missing(p.detail))add(['rso32','profiles',i,'detail'],'Выберите единственную группу из подробных нагрузок.','РСО');
  for(const [key,c] of Object.entries(p.systems||{})){
   if(!obj(c))continue;
   if(c.mode==='na'){if(missing(c.basis))add([...path,key,'basis'],'Укажите основание неприменимости сети.','РСО');continue}
   for(const [k,m] of [['org','Укажите организацию / оператора.'],['point','Укажите точку подключения и расчётную границу.'],['basis','Укажите документ или расчёт.'],['requested34','Введите запрашиваемую нагрузку.'],['basis34','Обоснуйте запрашиваемую нагрузку.'],['tu','Укажите лимит выданных ТУ (если есть).'],['tuRef','Укажите документ ТУ.']])if(missing(c[k]))add([...path,key,k],m,'РСО');
   const R=node?require('./rso-engine'):root.RSOEngine;
   if(c.stamp34&&!R.filled66(c.check34))add([...path,key,'check34'],'Отметка недействительна без записи специалиста.','РСО');
   if(!missing(c.tu)){for(const [field,title] of R.tuFields66)if(missing(c[field]))add([...path,key,field],title+' требуется для сравнения лимита.','РСО');
    const issue=R.checkTU66(c,key);if(issue)warn([...path,key,'tu'],issue);}
   if(['vk','mix56'].includes(c.mode)&&key!=='water')warnings.push(item('context',[...path,key,'mode'],'Режим предназначен только для водоснабжения.',getSchema([...path,key,'mode']),'РСО'));
  }
 });
}
function inspect(s){
 const shape=structural(s),errors=[...shape],need=[],warnings=[];
 if(!shape.length){errors.push(...fields(s));completeness(s,need,warnings)}
 const result={valid:errors.length===0,importable:shape.length===0,shape:shape,errors,warnings,missing:need};
 result.items=[...errors,...warnings,...need];return result
}
function validate(s,{strictFields=false}={}){const problems=structural(s);if(strictFields&&!problems.length)problems.push(...fields(s));if(problems.length){const p=problems[0];throw Error('Контракт исходных данных: '+p.label+'. '+p.message+(p.path?' ['+p.path+']':''))}return s}
function sheets(s){
 const a=inspect(s),format={shape:'Ошибка структуры',field:'Ошибка значения',context:'Уточнение',missing:'Не заполнено / уточнить'};
 return {'Проверка исходных данных':[['Раздел','Показатель','Ед.','Путь данных','Статус','Комментарий'],...a.items.map(x=>[x.section,x.label,x.unit,x.path,format[x.code]||x.code,x.message]),['','Проверка формата','','',a.valid?'Пройдена':'Требуется исправление','Отдельно проверяются нормативы, расчётная модель, ТУ и правовое значение источников.']]};
}
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
function render(s){
 const a=inspect(s),groups=[['Ошибки исходных данных',a.errors],['Не заполнено / уточнить',a.missing],['Предупреждения',a.warnings]];
 const part=([name,items])=>items.length?'<details class="schema60-list"><summary>'+esc(name)+' · '+items.length+'</summary><ol>'+items.map(x=>'<li><b>'+esc(x.label)+(x.unit?' · '+esc(x.unit):'')+'</b><br>'+esc(x.message)+'</li>').join('')+'</ol></details>':'';
 return '<section class="schema60" aria-label="Проверка исходных данных"><h3>Что уточнить</h3><p>'+esc(a.errors.length?'Неверных исходных полей: '+a.errors.length+'. Исправьте их перед использованием результатов.':a.missing.length?'Заполненные значения прошли проверку формата. Остаются уточнения.':'Формат проверен.')+'</p>'+groups.map(part).join('')+'<p class="hint">Пустое значение — не ноль. Проверка формата не заменяет проверку норм, расчётов, ТУ или геометрии.</p></section>';
}
const api={schema,number,missing,field,inspect,validate,sheets,render,validator:'Ajv standalone 8.20.0'};
if(node)module.exports=api;else root.Schema60=api
})(typeof window==='undefined'?globalThis:window);
