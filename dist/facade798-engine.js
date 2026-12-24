/* Facade798 — visual styling of conceptual building envelopes only.
 * No architectural openings, quantities, costs, or normative verification.
 * Styling is session-local and never writes to the project or Concept796 geometry. */
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.Facade798=api})(typeof globalThis==='undefined'?window:globalThis,function(){
'use strict';
const own=(o,k)=>Object.hasOwn(o,k),need=(ok,message)=>{if(!ok)throw Error(message)},obj=o=>o&&typeof o==='object'&&!Array.isArray(o),
copy=x=>JSON.parse(JSON.stringify(x)),finite=Number.isFinite,
freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const materials=freeze({
 brick:{label:'Лицевой кирпич',color:'#b77e66',palette:['#b77e66','#a35e4b','#935746','#c59b80','#795648','#ddd1b9'],trim:'#654638',glass:'#97a9ad'},
 mixbrick:{label:'Разнотонный кирпич',color:'#a87963',palette:['#a87963','#9b6b56','#84675e','#bd9c80','#a4a19a','#d2bca4'],trim:'#705448',glass:'#93a6aa'},
 plaster:{label:'Мокрый фасад',color:'#dfd9cf',palette:['#dfd9cf','#e9dfce','#ccb4a0','#b6bac0','#82929a','#9d8b7d'],trim:'#8c8a83',glass:'#879ca1'},
 clinker:{label:'Навесной фасад с клинкером',color:'#8d6554',palette:['#8d6554','#ad8267','#815746','#c5a18b','#685b54','#ded2bd'],trim:'#584037',glass:'#93a6aa'},
 panel:{label:'Вентилируемый фасад (металлокассеты)',color:'#9fa9aa',palette:['#9fa9aa','#79828a','#d2cbc0','#4b5c69','#9c796a','#bcb7b0'],trim:'#43545f',glass:'#8da4a9'},
 concrete:{label:'Нейтральный объём (макет)',color:'#b9b8b2',palette:['#b9b8b2','#d3d0c8','#92979a','#e4e0da'],trim:'#6b6d6c',glass:'#a6afb1'}
});
// Small procedural, non-dimensional material marks, shared by SVG/3D renderers.
function finishMarks(material){
 const a=[];
 if(material==='brick'||material==='clinker'||material==='mixbrick'){
  const rows=material==='clinker'?4:3,cols=material==='clinker'?4:3;
  for(let y=0;y<rows;y++){
   if(y)a.push([0,1,y/rows-.009,y/rows+.009,.83]);
   for(let x=0;x<cols;x++){
    const u=(x+.5*(y%2))/cols;if(u>.02&&u<.98)a.push([u-.004,u+.004,y/rows,(y+1)/rows,.82]);
    if(material==='mixbrick'){
     const left=Math.max(0,u+.009),right=Math.min(1,u+1/cols-.009);
     if(right>left&&y%2===x%3)a.push([left,right,y/rows+.019,(y+1)/rows-.019,(x+y)%2?.91:1.10]);
    }
   }
  }
 }else if(material==='panel'){
  a.push([.33-.004,.33+.004,0,1,.75],[.66-.004,.66+.004,0,1,.75],[0,1,.49,.51,.73]);
 }else if(material==='concrete'){
  a.push([0,1,.96,.98,.90]);
 }
 return a;
}
const patterns=freeze({blank:'Без условных проёмов',windows:'Обычные окна',lodgias:'Лоджии',mixed:'Окна и лоджии'});
const keys=['building','floor','face','section'],styleKeys=['material','color','pattern','entrance'],maxRules=512,maxBuildings=150,maxParts=24;
const defaultStyle=freeze({material:'brick',color:materials.brick.color,pattern:'windows',entrance:true});
const notice='Условный визуальный прототип. Секции, окна, лоджии и входы — графические допущения; они не определяют планировку, фасадную площадь, смету, инсоляцию или нормы.';
const hex=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
const sectionCount=(part,faceIndex)=>Math.max(1,Math.min(8,Math.round((faceIndex===0||faceIndex===2?part.w:part.h)/13)));
function sections(part,faceIndex){
 need(obj(part)&&finite(part.w)&&finite(part.h)&&part.w>0&&part.h>0&&part.w<=1e5&&part.h<=1e5,'Некорректный прямоугольник корпуса.');
 need(Number.isSafeInteger(faceIndex)&&faceIndex>=0&&faceIndex<=3,'Некорректная сторона корпуса.');
 // Divide edges into evenly spaced conceptual rhythm bands. They are NOT
 // architectural sections, apartments, or dimensions of actual facade elements.
 const n=sectionCount(part,faceIndex);
 return freeze(Array.from({length:n},(_,i)=>({index:i,start:i/n,end:(i+1)/n})));
}
function buildings(scene){
 need(obj(scene)&&Array.isArray(scene.objects)&&scene.objects.length<=12000,'Некорректная сцена эскиза.');
 const bb=scene.objects.filter(o=>o?.kind==='building');
 need(bb.length<=maxBuildings,'Слишком много объектов для фасадного прототипа.');
 const ids=new Set();
 for(const b of bb){
  need(typeof b.id==='string'&&/^building-\d{1,4}$/.test(b.id)&&!ids.has(b.id),'Неоднозначный объект корпуса.');
  ids.add(b.id);
  need(Number.isSafeInteger(b.floors)&&b.floors>=1&&b.floors<=200,'Неизвестная этажность корпуса.');
  need(Array.isArray(b.parts)&&b.parts.length>0&&b.parts.length<=maxParts,'Неоднозначный контур корпуса.');
  b.parts.forEach(p=>{need(obj(p)&&finite(p.x)&&finite(p.y)&&Math.abs(p.x)<1e10&&Math.abs(p.y)<1e10,'Некорректный контур корпуса.');sections(p,0);});
 }
 return bb;
}
function selector(raw,bb){
 need(obj(raw)&&Object.keys(raw).every(k=>keys.includes(k)),'Некорректный выбор фасада.');
 const s=Object.fromEntries(keys.map(k=>[k,raw[k]??'all']));
 need(s.building==='all'||typeof s.building==='string'&&bb.some(b=>b.id===s.building),'Корпус не найден в сцене.');
 need(s.floor==='all'||Number.isSafeInteger(s.floor)&&s.floor>=1&&s.floor<=200,'Некорректный этаж.');
 need(s.face==='all'||Number.isSafeInteger(s.face)&&s.face>=0&&s.face<=3,'Некорректная сторона.');
 need(s.section==='all'||Number.isSafeInteger(s.section)&&s.section>=0&&s.section<=7,'Некорректная условная секция.');
 const candidates=bb.filter(b=>(s.building==='all'||b.id===s.building)&&(s.floor==='all'||s.floor<=b.floors));
 need(candidates.length>0,'Выбранный этаж или корпус отсутствует.');
 if(s.section!=='all'){
  const faces=s.face==='all'?[0,1,2,3]:[s.face];
  need(candidates.some(b=>b.parts.some(p=>faces.some(f=>s.section<sectionCount(p,f)))),'Условная секция отсутствует на выбранных сторонах.');
 }
 return s;
}
function normalizePatch(raw,applyMaterial=true){
 need(obj(raw)&&Object.keys(raw).length>0&&Object.keys(raw).every(k=>styleKeys.includes(k)),'Некорректные поля визуального стиля.');
 const p={};
 if(own(raw,'material')){need(typeof raw.material==='string'&&own(materials,raw.material),'Неизвестный материал.');p.material=raw.material;if(applyMaterial&&!own(raw,'color'))p.color=materials[p.material].color;}
 if(own(raw,'color')){need(hex(raw.color),'Цвет должен быть в формате #RRGGBB.');p.color=raw.color.toLowerCase();}
 if(own(raw,'pattern')){need(typeof raw.pattern==='string'&&own(patterns,raw.pattern),'Неизвестный вид проёмов.');p.pattern=raw.pattern;}
 if(own(raw,'entrance')){need(typeof raw.entrance==='boolean','Некорректный признак входа.');p.entrance=raw.entrance;}
 return p;
}
function finalize(rules){return freeze({version:1,rules});}
function defaults(_scene){return finalize([]);}
function normalize(settings,bb){
 if(settings==null)return defaults();
 need(obj(settings)&&settings.version===1&&Object.keys(settings).every(k=>k==='version'||k==='rules')&&Array.isArray(settings.rules)&&settings.rules.length<=maxRules,'Некорректный формат или слишком много правил фасадного стиля.');
 return finalize(settings.rules.map(r=>{
  need(obj(r)&&Object.keys(r).every(k=>k==='selector'||k==='patch'),'Некорректная запись фасада.');
  return {selector:selector(r.selector,bb),patch:normalizePatch(r.patch)}
 }));
}
function validate(settings,scene){const bb=buildings(scene);return normalize(settings,bb);}
const same=(a,b)=>keys.every(k=>a[k]===b[k]);
function apply(settings,scene,sel,patch){
 const bb=buildings(scene),old=normalize(settings,bb),s=selector(sel,bb),p=normalizePatch(patch);
 // Preserve last-write-wins semantics. Only delete the older fields if the
 // exact selector and newly written keys coincide (other fields keep order).
 const rules=[];
 for(const r of old.rules){
  if(!same(r.selector,s)){rules.push(r);continue;}
  const left=Object.fromEntries(Object.entries(r.patch).filter(([k])=>!own(p,k)));
  if(Object.keys(left).length)rules.push({selector:r.selector,patch:left});
 }
 rules.push({selector:s,patch:p});
 need(rules.length<=maxRules,'Достигнут предел индивидуальных визуальных настроек; сбросьте лишние правила.');
 return finalize(rules);
}
function reset(settings,scene,sel){
 const bb=buildings(scene);
 if(sel==null)return defaults();
 const old=normalize(settings,bb),s=selector(sel,bb);
 return finalize(old.rules.filter(r=>!same(r.selector,s)));
}
function rebase(settings,scene){
 const bb=buildings(scene);
 if(!settings)return defaults();
 need(obj(settings)&&settings.version===1&&Array.isArray(settings.rules)&&settings.rules.length<=maxRules,'Некорректный формат фасада.');
 const rules=[];
 for(const r of settings.rules){
  if(!obj(r)||!obj(r.selector)||!obj(r.patch))throw Error('Некорректная запись фасада.');
  const p=normalizePatch(r.patch);try{const s=selector(r.selector,bb);rules.push({selector:s,patch:p});}catch(_){}
 }
 return finalize(rules);
}
const pass=(s,x)=>s==='all'||s===x;
function resolveRules(rules,buildingId,faceIndex,floor,sectionIndex){
 const out={...defaultStyle};
 for(const r of rules){
  const s=r.selector;
  if(pass(s.building,buildingId)&&pass(s.face,faceIndex)&&pass(s.floor,floor)&&pass(s.section,sectionIndex))Object.assign(out,r.patch);
 }
 const m=materials[out.material];
 // Only an indicative entry symbol can be shown at ground-floor level.
 return {...out,entrance:floor===1&&out.entrance,trim:m.trim,glass:m.glass};
}
function resolver(settings,scene){
 const bb=buildings(scene),checked=normalize(settings,bb),by=new Map(bb.map(b=>[b.id,{floors:b.floors,sections:[0,1,2,3].map(f=>Math.max(...b.parts.map(p=>sectionCount(p,f)))),rules:checked.rules.filter(r=>r.selector.building==='all'||r.selector.building===b.id)}]));
 return (buildingId,faceIndex,floor,sectionIndex=0)=>{
  const b=by.get(buildingId);
  need(b,'Корпус не найден в сцене.');
  need(Number.isSafeInteger(faceIndex)&&faceIndex>=0&&faceIndex<=3&&Number.isSafeInteger(floor)&&floor>=1&&floor<=b.floors&&Number.isSafeInteger(sectionIndex)&&sectionIndex>=0&&sectionIndex<=7,'Некорректная сторона, этаж или секция.');
  // The renderer's part determines the actual number of rhythm bands.
  // Validate that this section can exist on at least one piece of the face.
  need(sectionIndex<b.sections[faceIndex],'Условная секция отсутствует.');
  return resolveRules(b.rules,buildingId,faceIndex,floor,sectionIndex);
 };
}
function face(settings,scene,buildingId,faceIndex,floor,sectionIndex=0){return resolver(settings,scene)(buildingId,faceIndex,floor,sectionIndex);}
function share(settings,scene){
 const bb=buildings(scene),d=normalize(settings,bb),indexes=new Map(bb.map((b,i)=>[b.id,i]));
 return freeze({kind:'visual-facade-prototype',version:1,notice,rules:d.rules.map(r=>({selector:{...r.selector,building:r.selector.building==='all'?'all':indexes.get(r.selector.building)},patch:copy(r.patch)}))});
}
return Object.freeze({materials,finishMarks,patterns,defaultStyle,notice,maxRules,defaults,validate,apply,reset,rebase,sections,resolver,face,share});
});
