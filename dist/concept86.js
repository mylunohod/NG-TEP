/* Read-only candidate QA; no project writes, no external services or normative approval. */
(function(root,factory){const api=factory(root);if(typeof module==='object')module.exports=api;else root.Concept86=api})(globalThis,function(root){
'use strict';
const node=typeof module==='object',dep=(n,g)=>node?require('./'+n):root[g], num=Number.isFinite,
 B=()=>dep('layout75','Layout75'), C=()=>dep('vendor/clip','polygonClipping'), a=p=>B().area(p),
 tol=(n)=>Math.min(.05,Math.max(.005,Math.abs(n)*1e-8)), mv=(s,k)=>s.metrics?.find(v=>v.id===k)?.value;
function audit(s,lock={}){
 const fail=[],unknown=[], r={errors:fail,unknown,index:s?.index??0,eligible:false};
 try{
  if(!s||!Array.isArray(s.free)||!s.free.length||!Array.isArray(s.boundary)||!s.boundary.length||!Array.isArray(s.objects)||s.objects.length>2000)throw Error('Нет пригодной геометрии или превышен лимит проверки');
  let occupied=0,foot=0,gross=0,parking=0,mgn=0,green=0,nb=0,parts=[];const counts=new Set();
  for(const o of s.objects){
   if(o.outlineOnly===true&&o.kind==='yard')continue;
   if(!o.id||counts.has(o.id)||!Array.isArray(o.parts)||!o.parts.length)throw Error('Неоднозначный объект');
   counts.add(o.id);if(o.kind==='building')nb++;
   if(o.kind==='parking'||o.kind==='mgn')parking++;if(o.kind==='mgn')mgn++;
   for(const p of o.parts){
    if(!['x','y','w','h'].every(k=>num(p[k]))||p.w<0||p.h<0||Math.max(Math.abs(p.x),Math.abs(p.y),p.w,p.h)>1e8)throw Error('Некорректный прямоугольник');
    const area=p.w*p.h;if(area===0){if(o.kind!=='path')throw Error('Пустой объект');continue;}
    if(parts.length>=4000)throw Error('Превышен лимит элементов');parts.push([B().rect(p.x,p.y,p.w,p.h)]);occupied+=area;
    if(o.kind==='building'){if(!Number.isSafeInteger(o.floors)||o.floors<=0)throw Error('Не задана этажность');foot+=area;gross+=area*o.floors;}
    if(o.kind==='green')green+=area;
   }
  }
  if(!parts.length||!nb)throw Error('Нет размещённых корпусов');
  const union=C().union(...parts), unionArea=a(union), outside=a(C().difference(union,s.free)), freeOutside=a(C().difference(s.free,s.boundary));
  if(outside>tol(occupied))fail.push('Объекты выходят за допустимый контур');
  if(freeOutside>tol(a(s.free)))fail.push('Допустимый контур выходит за участок');
  if(occupied-unionArea>tol(occupied))fail.push('Есть взаимные пересечения');
  const land=mv(s,'land');if(!num(land)||land<=0)throw Error('Нет площади участка для коэффициентов');
  for(const [k,v] of Object.entries({footprint:foot,gfa:gross,parking,mgn,used:occupied,buildings:nb,kz:foot/land*100,kpd:gross/land})){
    const x=mv(s,k);if(!num(x))unknown.push('Не подтверждён: '+k);else if(Math.abs(x-v)>tol(v))fail.push('Расхождение: '+k);
  }
  for(const [k,v] of [['kzLimit',foot/land*100],['kpdLimit',gross/land]]){
    const limit=mv(s,k);if(!num(limit)||limit<0)unknown.push('Нет предела '+k);else if(v>limit+1e-8)fail.push('Превышен заданный предел '+k);
  }
  if(lock.footprint!=null&&(!num(lock.footprint)||Math.abs(foot-lock.footprint)>.005))fail.push('Не сохранено фиксированное пятно');
  if(lock.surface!=null&&(!num(lock.surface)||parking<lock.surface))fail.push('Не сохранено фиксированное число мест');
  if(s.conditional)unknown.push('Исторические или неполные ограничения');
  r.housing=mv(s,'housing');r.coverage=mv(s,'priority:coverage');r.parking=parking;r.green=green;r.footprint=foot;r.gfa=gross;r.outsideM2=outside;r.overlapM2=Math.max(0,occupied-unionArea);
  r.eligible=fail.length===0&&unknown.length===0;
 }catch(e){fail.push(String(e.message||e));}
 return r;
}
function build(plan,project,quarter=false){
 const E=quarter?dep('quarter800-engine','Quarter800'):dep('concept796-engine','Concept796');
 if(!E?.valid(plan,project))throw Error('Исходные изменились. Сначала перестройте концепцию.');
 const n=plan.result?.variants?.length;if(!Number.isSafeInteger(n)||n<1||n>25)throw Error('Неподдерживаемое число вариантов');
 return Array.from({length:n},(_,i)=>audit(E.scene(plan,i),plan.context?.lock||plan.basePlan?.context?.lock||{}));
}
function pick(rows,key){return rows.filter(r=>r.eligible&&num(r[key])).sort((a,b)=>b[key]-a[key]||a.index-b.index)[0]?.index??null}
return Object.freeze({audit,build,pick});
});
