(function(root){
'use strict';
const node=typeof module==='object',Locks=node?require('./locks71'):root.Locks71,G=node?require('./map-engine'):root.Map30,R=node?require('./review34-engine'):root.Review34,clip=node?require('./vendor/clip'):root.polygonClipping;
const need=(v,m)=>{if(!v)throw Error(m)};
const number=(v,min,max,key,integer=false)=>{need((typeof v==='string'&&v.trim()!==''||typeof v==='number')&&/^\d+(?:[.,]\d+)?$/.test(String(v).trim()),'Введите '+key);const n=Number(String(v).trim().replace(',','.'));need(Number.isFinite(n)&&n>=min&&n<=max&&(!integer||Number.isInteger(n)),'Проверьте '+key);return n};
const area=ps=>ps.reduce((s,p)=>s+p.reduce((a,r,i)=>a+(i?-1:1)*Math.abs(G.signed(r)),0),0);
const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
const bbox=ps=>{const a=ps.flat(2);return [Math.min(...a.map(p=>p[0])),Math.min(...a.map(p=>p[1])),Math.max(...a.map(p=>p[0])),Math.max(...a.map(p=>p[1]))]};
const dist=(a,b)=>Math.hypot(Math.max(0,a.x-b.x-b.w,b.x-a.x-a.w),Math.max(0,a.y-b.y-b.h,b.y-a.y-a.h));
function context(s,land){
 const g=R.geometry(s,land);
 need(g.applied&&g.reviewed&&!g.differs&&g.g&&g.p,'Нужна актуальная сверенная карта с применённым отсечением пятна: '+(g.reason||'не подтверждено'));
 need(s.opt?.scope==='shared'&&s.opt?.contour==='lot','Только единый земельный участок (не квартал/микрорайон).');
 const ids=[...new Set([s.gip?.land?.cad,s.planning?.site?.demo?'':s.planning?.site?.cad,s.decision35?.land?.main?.cad].flatMap(R.cad))];
 need(ids.length===1&&ids[0]===g.p.cad,'Кадастровый номер проекта не совпадает с картой.');
 need(!g.p.coverageIncomplete&&g.g.unknown<1e-6&&g.zone&&!g.zone.blocking,'Слои ограничений неполны.');
 need(!g.p.opt.stop&&g.p.opt.limit>0,'По проверенной карте строительство запрещено.');
 need(R.effective(s,'vri')==='yes','Подтвердите допустимость МКД по применимому документу в матрице норм.');
 const kz=R.effective(s,'kz'),floors=R.effective(s,'floors'),kpd=R.effective(s,'kpd');need(kz!==null&&kz>=0&&kz<=100&&floors!==null&&floors>=1&&kpd!==null,'Нужны однозначные применимые, подтверждённые в матрице Кз, КПЗ и этажность.');
 const fixed=Locks.status(s,land);need(!fixed.error,fixed.error);
 return {lock:fixed.lock,map:g.p,geometry:g.g,limits:{kz:Math.min(kz,g.p.opt.kz),floors:Math.min(floors,g.p.opt.limit),kpd},stamp:R.stamp([R.context(s),R.mapStamp(g.p),s.review34,s.locks71,kz,floors,kpd,land])};
}
function compute(c,input){
 const g=c.geometry,p=c.map,l=c.limits;
 need(input.confirmed===true&&typeof input.proof==='string'&&input.proof.trim().length>=5&&input.proof.length<=700,'Подтвердите размеры, интервал и применимость отступа по указанному источнику.');
 const w=number(input.width,1,300,'ширину, м'),h=number(input.depth,1,300,'длину, м'),n=number(input.count,1,100,'число корпусов',true),floors=number(input.floors,1,200,'этажность',true),gap=number(input.gap,0,500,'расстояние между корпусами, м'),step=number(input.step,1,50,'шаг поиска, м');
 need(floors<=l.floors,'Этажность превышает подтверждённый предел.');
 const budgets=['parking','roads','green','kids','sport','other'].map(k=>input[k]==null||String(input[k]).trim()===''?null:number(input[k],0,1e9,k));
 const budgetKnown=budgets.every(x=>x!==null),budget=budgetKnown?budgets.reduce((a,b)=>a+b,0):null;
 const fixed=c.lock?.footprint;need(fixed==null||Math.abs(n*w*h-fixed)<=.005,'Заданные габариты × число корпусов не совпадают с фиксированным пятном; измените исходную схему, не фиксацию.');
 const footprintMax=Math.min(g.free,g.land*l.kz/100,g.land*l.kpd/floors),capacity=Math.max(0,Math.min(n,Math.floor((footprintMax+1e-8)/(w*h))));
 if(!capacity||!g.cells.length||fixed!=null&&capacity<n)return {variants:[],reason:'Подтверждённое пятно, Кз/КПЗ или доступный контур не позволяют разместить даже один заданный корпус.',budgetKnown};
 need(g.cells.length<=1800,'Слишком сложная геометрия для автоматической посадки. Упростите контур в ГИС без потери границ.');
 const free=clip.union(...g.cells.map(r=>[r]));
 const [left,bottom,right,top]=bbox(free);
 need(Math.ceil((right-left)/step+1)*Math.ceil((top-bottom)/step+1)<=5000,'Слишком много позиций. Увеличьте шаг поиска; это не нормативный допуск.');
 const out=[],seen=new Set;
 for(const [a,b,reverseX,reverseY,phase] of [[w,h,false,false,0],[h,w,true,false,0],[w,h,false,true,.5],[h,w,false,true,.5],[w,h,true,true,0],[h,w,false,false,0]]){
  const xs=[],ys=[];for(let x=left+phase*step;x+a<=right+1e-8;x+=step)xs.push(x);for(let y=bottom+phase*step;y+b<=top+1e-8;y+=step)ys.push(y);
  if(reverseX)xs.reverse();if(reverseY)ys.reverse();const buildings=[];
  scan:for(const y of ys)for(const x of xs){
   const q={x,y,w:a,h:b};
   if(buildings.some(z=>dist(z,q)<gap-1e-8||Math.min(z.x+z.w,q.x+q.w)-Math.max(z.x,q.x)>1e-8&&Math.min(z.y+z.h,q.y+q.h)-Math.max(z.y,q.y)>1e-8))continue;
   if(area(clip.difference([rect(x,y,a,b)],free))>1e-7)continue;
   buildings.push(q);if(buildings.length===capacity)break scan;
  }
  if(!buildings.length||fixed!=null&&buildings.length!==n)continue;
  const key=JSON.stringify(buildings.map(x=>[x.x,x.y,x.w,x.h]).sort((a,b)=>a.join().localeCompare(b.join())));
  if(seen.has(key))continue;seen.add(key);
  const footprint=buildings.length*w*h,gross=footprint*floors,remainder=g.land-g.hard-footprint;
  if(footprint>footprintMax+1e-6)continue;
  out.push({buildings,footprint,gross,count:buildings.length,kz:footprint/g.land*100,kpd:gross/g.land,remainder,budget,balance:budgetKnown?remainder-budget:null,requested:n,reason:buildings.length===n?'Цель количества достигнута':buildings.length===capacity&&capacity<n?'Предел пятна / Кз / КПЗ':'Шаг, геометрия и интервал: не найдено больше (не доказательство невозможности)'});
 }
 out.sort((a,b)=>b.count-a.count);
 return {variants:out.slice(0,3),reason:out.length?'':'По заданной сетке вариантов не найдено. Это не доказательство невозможности.',budgetKnown,stamp:c.stamp,proof:input.proof,lock:c.lock};
}
function svg(c,v){
 const [x,y,r,t]=bbox(c.map.polys),w=r-x,h=t-y,scale=Math.min(340/w,210/h),pt=p=>[(p[0]-x)*scale+10,220-(p[1]-y)*scale].join(','),paths=ps=>ps.map(p=>p.map(a=>'M'+a.map(pt).join('L')+'Z').join('')).join('');
 return '<svg viewBox="0 0 360 235" role="img" aria-label="Предварительная схема корпусов" style="max-width:100%;width:360px;background:#fff"><path d="'+paths(c.map.polys)+'" fill="#e2e8ec" stroke="#526778" fill-rule="evenodd"/><path d="'+paths(c.geometry.cells.map(q=>[q]))+'" fill="#a8dcca" stroke="#a8dcca" stroke-width=".2"/>'+v.buildings.map((b,i)=>'<path d="'+paths([[rect(b.x,b.y,b.w,b.h)]])+'" fill="#73151b" stroke="#5b1418"><title>Корпус '+(i+1)+'</title></path>').join('')+'</svg>';
}
const api={context,compute,svg,dist,area,rect};
if(node)module.exports=api;else root.Layout75=api;
})(globalThis);
