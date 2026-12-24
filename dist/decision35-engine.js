(function(root,f){const a=f();if(typeof module==='object')module.exports=a;else root.Decision35Core=a})(globalThis,function(){
'use strict';
const n=v=>{if(typeof v!=='number'&&typeof v!=='string')return null;if(typeof v==='string'&&!v.trim())return null;const p=String(v).trim().replace(/[\s\u00a0\u202f]/g,'').replace(',','.');if(!/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(p))return null;const x=Number(p);return Number.isFinite(x)?x:null};
const str=(v,max=280)=>typeof v==='string'?v.trim().slice(0,max):'';
const sum=(a)=>a.length&&a.every(x=>Number.isFinite(x))?+a.reduce((s,j)=>s+j,0).toFixed(6):null;
const positive=v=>{const x=n(v);return x>0?x:null};
const nonneg=v=>{const x=n(v);return x!=null&&x>=0?x:null};
const places=v=>{const x=nonneg(v);return Number.isInteger(x)?x:null};
const contour=({main,parts=[],mode='legal'}={})=>{
 const cadValid=v=>/^\d{2}:\d{2}:\d{6,7}:\d+$/.test(v);
 const m={cad:str(main?.cad),area:positive(main?.area),source:str(main?.source),checked:main?.checked===true};
 const pp=(Array.isArray(parts)?parts:[]).slice(0,20).map(p=>({cad:str(p?.cad), label:str(p?.label),area:positive(p?.area),source:str(p?.source),checked:p?.checked===true,part:p?.part===true}));
 const legal=m.area,project=legal==null?null:sum([legal,...pp.map(p=>p.area)]);
 const active=mode==='project'?'project':'legal';
 const duplicates=pp.some((p,i)=>!cadValid(p.cad)||p.cad===m.cad||pp.slice(0,i).some(q=>p.cad===q.cad&&(!p.part||!q.part||!p.label||p.label===q.label)));
 const mainReady=legal!=null&&cadValid(m.cad)&&!!m.source&&m.checked;
 const projectReady=mainReady&&project!=null&&!duplicates&&pp.every(p=>p.checked&&p.source&&(!p.part||p.label));
 const area=active==='project'?(duplicates?null:project):legal, ready=active==='project'?projectReady:mainReady;
 return {main:m,parts:pp,legal,project:duplicates?null:project,active,area,ready,duplicates,state:area==null?'missing':ready?'confirmed':'estimate'};
};
const park=({observed=[],long,guest,commercial,commercialNA=false,needLong,needGuest,neededCommerce,normVerified=false}={})=>{
 const facts=(Array.isArray(observed)?observed:[]).slice(0,25).map(r=>({value:places(r?.value),reserve:places(r?.reserve),source:str(r?.source)})).filter(r=>r.value!=null&&r.source);
 const fact=Array.from(new Set(facts.map(r=>r.value))), reserves=Array.from(new Set(facts.map(r=>r.reserve).filter(x=>x!=null)));
 const overlap=fact.length>1||reserves.length>1, actual=[places(long),places(guest),commercialNA?0:places(commercial)], need=[places(needLong),places(needGuest),commercialNA?0:places(neededCommerce)];
 const actualTotal=sum(actual),needTotal=sum(need);const diff=actual.map((x,i)=>x==null||need[i]==null?null:x-need[i]);
 const inconsistent=actualTotal!=null&&fact.length===1&&actualTotal!==fact[0];
 return {facts,overlap,inconsistent,actual,need,actualTotal,needTotal,diff,state:overlap||inconsistent?'conflict':diff.some(x=>x==null)?'missing':!normVerified?'estimate':diff.some(x=>x<0)?'short':'confirmed'};
};
const engineering=({rows=[],estimate=null,estimateLabel='',org='',point='',requested=null,limit=null,ref='',requestBasis='',reviewed=false}={})=>{
 const req=nonneg(requested),tu=nonneg(limit),e=nonneg(estimate);
 const actualRef=!!str(ref),actualPoint=!!str(org)&&!!str(point),validated=actualPoint&&actualRef&&reviewed===true&&!!str(requestBasis)&&req!=null&&tu!=null;
 return {rows,estimate:e,estimateLabel:str(estimateLabel),org:str(org),point:str(point),requested:req,limit:tu,ref:str(ref),requestBasis:str(requestBasis),validated,delta:validated?+(tu-req).toFixed(6):null,state:validated?(tu<req?'short':'confirmed'):!actualPoint?'missing':'estimate'};
};
const teps=({land=null,area=null,sales=null,commercial=null,residentialGross=null,apartments=null,people=null,gfa=null,foot=null,max=null}={})=>{
 const l=positive(land), a=nonneg(area), s=nonneg(sales), c=nonneg(commercial),p=places(apartments),u=places(people),g=nonneg(gfa),f=nonneg(foot),m=places(max);
 return {land:l,area:a,sales:s,commercial:c,residentialGross:nonneg(residentialGross),apartments:p,people:u,gfa:g,foot:f,max:m,kz:l&&f!=null?f/l*100:null,density:l&&g!=null?g/l:null};
};
return {n,str,sum,places,nonneg,contour,park,engineering,teps};
});
