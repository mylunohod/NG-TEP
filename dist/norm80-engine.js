/* Norm80Engine: deterministic, pure normative evidence registry.
 * Does not fetch, write projects, or assign engineering inputs.
 * Records are JSON; all transitions return a newly frozen registry.
 */
(function(root,factory){
  if(typeof module==='object' && module.exports) module.exports=factory();
  else root.Norm80Engine=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const VERSION=1;
  const STATUSES=['value','unknown','regulation_not_set'];
  const METRICS=Object.freeze({
    parking_long_per_1000:Object.freeze({unit:'places/1000_people',domain:'parking'}),
    parking_guest_per_1000:Object.freeze({unit:'places/1000_people',domain:'parking'}),
    parking_long_m2_per_space:Object.freeze({unit:'m2/space',domain:'parking'}),
    parking_guest_per_1000_m2:Object.freeze({unit:'places/1000_m2',domain:'parking'}),
    parking_on_site_percent:Object.freeze({unit:'%',domain:'parking'}),
    charging_percent:Object.freeze({unit:'%',domain:'parking'}),
    school_per_1000:Object.freeze({unit:'places/1000_people',domain:'social'}),
    doo_per_1000:Object.freeze({unit:'places/1000_people',domain:'social'}),
    green_m2_per_person:Object.freeze({unit:'m2/person',domain:'landscaping'}),
    kids_m2_per_person:Object.freeze({unit:'m2/person',domain:'landscaping'}),
    sport_m2_per_person:Object.freeze({unit:'m2/person',domain:'landscaping'}),
    kz_percent:Object.freeze({unit:'%',domain:'zoning'}),
    kpd_ratio:Object.freeze({unit:'ratio',domain:'zoning'}),
    floors_max:Object.freeze({unit:'floors',domain:'zoning'}),
    max_height_m:Object.freeze({unit:'m',domain:'zoning'}),
    water_l_per_person_day:Object.freeze({unit:'l/person/day',domain:'networks'}),
    electric_kw_per_unit:Object.freeze({unit:'kW/unit',domain:'networks'}),
    heat_w_per_m2:Object.freeze({unit:'W/m2',domain:'networks'})
  });
  const DOMAINS=Object.freeze(['parking','social','landscaping','zoning','networks']);
  const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  function fail(message){throw new Error('Norm80: '+message);}
  function obj(x,label){if(!x||typeof x!=='object'||Array.isArray(x)) fail(label+' must be an object');return x;}
  function str(x,label){if(typeof x!=='string'||!x.trim()||x!==x.trim()) fail(label+' must be a non-empty trimmed string');return x;}
  function id(x,label){str(x,label);if(['__proto__','prototype','constructor'].includes(x))fail(label+' reserved');return x;}
  function date(x,label){
    if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x))fail(label+' requires ISO date YYYY-MM-DD');
    const t=new Date(x+'T00:00:00Z');
    if(!Number.isFinite(t.getTime())||t.toISOString().slice(0,10)!==x)fail(label+' is not a calendar date');
    return x;
  }
  function clone(x){return JSON.parse(JSON.stringify(x));}
  function frozen(x){if(x&&typeof x==='object'){Object.values(x).forEach(frozen);Object.freeze(x);}return x;}
  function scope(s){
    obj(s,'scope');
    if(!has(s,'city')||!has(s,'zone')||!has(s,'floorMin')||!has(s,'floorMax')) fail('scope city, zone, floorMin and floorMax must be explicit (null for all)');
    const r={region:id(s.region,'scope.region'),city:s.city===null?null:id(s.city,'scope.city'),zone:s.zone===null?null:id(s.zone,'scope.zone'),floorMin:s.floorMin,floorMax:s.floorMax};
    if((r.floorMin===null)!==(r.floorMax===null))fail('both floor bounds are required');
    if(r.floorMin!==null&&(!Number.isSafeInteger(r.floorMin)||!Number.isSafeInteger(r.floorMax)||r.floorMin<1||r.floorMin>r.floorMax))fail('invalid floor range');
    return r;
  }
  function document(d){
    obj(d,'document');
    const url=str(d.url,'document.url');
    try{const u=new URL(url);if(u.protocol!=='https:'||!u.hostname||u.username||u.password)fail('document requires a public HTTPS URL without credentials');}catch(e){fail('invalid HTTPS document URL');}
    return {id:id(d.id,'document.id'),title:str(d.title,'document.title'),revision:str(d.revision,'document.revision'),url,publishedAt:date(d.publishedAt,'document.publishedAt'),effectiveFrom:date(d.effectiveFrom,'document.effectiveFrom')};
  }
  function value(v){
    obj(v,'value');
    const key=id(v.key,'value.key'), metric=has(METRICS,key)?METRICS[key]:null;
    if(!metric)fail('unsupported metric '+key);
    if(v.unit!==metric.unit)fail('incompatible unit for '+key+'; expected '+metric.unit);
    if(!STATUSES.includes(v.status))fail('invalid status');
    if(v.status==='value'){
      if(typeof v.value!=='number'||!Number.isFinite(v.value)||v.value<0)fail('valid finite nonnegative numeric value required');
      if(metric.unit==='%'&&v.value>100)fail(key+' must be within 0..100');
      if(metric.unit==='m2/space'&&v.value<=0)fail(key+' must be greater than zero');
      if(key==='floors_max'&&!Number.isSafeInteger(v.value))fail('floors_max must be an integer');
    }else if(v.value!==null)fail('unknown or unestablished regulation requires explicit null value');
    if(!Array.isArray(v.domains)||v.domains.length===0)fail('at least one calculation domain required');
    const domains=Array.from(new Set(v.domains.map(x=>id(x,'domain')))).sort();
    if(domains.some(x=>!DOMAINS.includes(x))||!domains.includes(metric.domain))fail('incorrect calculation domains for '+key);
    return {key:id(v.key,'value.key'),unit:str(v.unit,'value.unit'),status:v.status,value:v.value,evidence:str(v.evidence,'value.evidence'),domains};
  }
  function candidate(c){
    obj(c,'candidate');
    if(!Array.isArray(c.values))fail('candidate.values must be an array');
    const values=c.values.map(value),keys=new Set();
    values.forEach(v=>{if(keys.has(v.key))fail('duplicate metric in candidate: '+v.key);keys.add(v.key);});
    return {id:id(c.id,'candidate.id'),document:document(c.document),scope:scope(c.scope),values};
  }
  function review(r){
    obj(r,'review');
    return {reviewer:str(r.reviewer,'review.reviewer'),note:str(r.note,'review.note'),at:date(r.at,'review.at')};
  }
  function empty(){return frozen({schemaVersion:VERSION,candidates:[],history:[]});}
  function sameScope(a,b){return a.region===b.region&&a.city===b.city&&a.zone===b.zone&&a.floorMin===b.floorMin&&a.floorMax===b.floorMax;}
  function compareUnits(reg,c){
    for(const v of c.values)for(const other of reg.candidates)for(const old of other.values)
      if(old.key===v.key&&old.unit!==v.unit)fail('incompatible unit for '+v.key+': '+old.unit+' versus '+v.unit);
  }
  function sameJson(a,b){return JSON.stringify(a)===JSON.stringify(b);}
  function stage(reg,c){
    reg=validate(reg);c=candidate(c);
    if(reg.candidates.some(x=>x.id===c.id))fail('duplicate candidate id '+c.id);
    // A reviewer can correct an unapproved proposal by rejecting it and staging a new ID.
    compareUnits(reg,c);
    return frozen({schemaVersion:VERSION,candidates:[...clone(reg.candidates),c],history:[...clone(reg.history),{type:'staged',candidateId:c.id}]});
  }
  function validate(reg){
    obj(reg,'registry');
    if(reg.schemaVersion!==VERSION||!Array.isArray(reg.candidates)||!Array.isArray(reg.history))fail('unsupported schema');
    const originals=new Map(), units=new Map();
    const cs=reg.candidates.map(c=>{
      const normalized=candidate(c);
      if(originals.has(normalized.id))fail('duplicate candidate '+normalized.id);
      for(const v of normalized.values){if(units.has(v.key)&&units.get(v.key)!==v.unit)fail('incompatible unit: '+v.key);units.set(v.key,v.unit);}
      originals.set(normalized.id,normalized);return normalized;
    });
    const seen=new Map();
    const history=reg.history.map(e=>{
      obj(e,'history event');
      if(!originals.has(e.candidateId))fail('history candidate missing');
      if(e.type==='staged'){
        if(seen.has(e.candidateId))fail('candidate staged twice');
        seen.set(e.candidateId,'pending');
        return {type:'staged',candidateId:e.candidateId};
      }
      if(!['approved','rejected'].includes(e.type)||seen.get(e.candidateId)!=='pending')fail('invalid history transition');
      const r=review(e.review);
      if(e.type==='approved'&&r.at<originals.get(e.candidateId).document.publishedAt)fail('review predates source publication');
      seen.set(e.candidateId,e.type);
      return {type:e.type,candidateId:e.candidateId,review:r};
    });
    if(seen.size!==cs.length)fail('candidate without staging event');
    return frozen({schemaVersion:VERSION,candidates:cs,history});
  }
  function state(reg,id){
    const c=reg.candidates.find(x=>x.id===id);
    if(!c)fail('unknown candidate '+id);
    let status='pending',review=null;
    for(const e of reg.history)if(e.candidateId===id&&e.type!=='staged'){status=e.type;review=e.review;}
    return {candidate:c,status,review};
  }
  function status(reg,id){return state(validate(reg),id).status;}
  function decided(reg,id,type,r){
    reg=validate(reg);r=review(r);
    const s=state(reg,id);
    if(type==='approved'&&r.at<s.candidate.document.publishedAt)fail('review predates source publication');
    if(s.status!=='pending')fail('immutable candidate decision');
    // Equal date + identical scope + metric and differing values cannot both be active.
    if(type==='approved')for(const other of reg.candidates){
      if(other.id===id||state(reg,other.id).status!=='approved'||!sameScope(other.scope,s.candidate.scope)||other.document.effectiveFrom!==s.candidate.document.effectiveFrom)continue;
      for(const v of s.candidate.values)for(const old of other.values)
        if(old.key===v.key&&(old.status!==v.status||old.value!==v.value))fail('conflicting approved value at same effective date: '+v.key);
    }
    return frozen({schemaVersion:VERSION,candidates:clone(reg.candidates),history:[...clone(reg.history),{type,candidateId:id,review:r}]});
  }
  function approve(reg,id,r){return decided(reg,id,'approved',r);}
  function reject(reg,id,r){return decided(reg,id,'rejected',r);}
  function effectiveCandidates(reg,asOf){
    return reg.candidates.filter(c=>{
      const s=state(reg,c.id);
      return s.status==='approved'&&s.review.at<=asOf&&c.document.publishedAt<=asOf&&c.document.effectiveFrom<=asOf;
    });
  }
  function context(input){
    obj(input,'context');
    const c={region:id(input.region,'context.region'),city:input.city===null||input.city===undefined?null:id(input.city,'context.city'),zone:input.zone===null||input.zone===undefined?null:id(input.zone,'context.zone'),floors:input.floors===null||input.floors===undefined?null:input.floors,asOf:date(input.asOf,'context.asOf')};
    if(c.floors!==null&&(!Number.isSafeInteger(c.floors)||c.floors<1))fail('invalid project floors');
    return c;
  }
  function applies(s,c){
    return s.region===c.region&&(s.city===null||s.city===c.city)&&(s.zone===null||s.zone===c.zone)&&(s.floorMin===null||(c.floors!==null&&c.floors>=s.floorMin&&c.floors<=s.floorMax));
  }
  // Applicability specificity is partial, not arbitrary: different constraints
  // (e.g. city vs floor) are incomparable and produce a conflict if values differ.
  function narrower(a,b){
    const inside=(x,y)=>y===null||x===y;
    const floorInside=b.floorMin===null||(a.floorMin!==null&&a.floorMin>=b.floorMin&&a.floorMax<=b.floorMax);
    return a.region===b.region&&inside(a.city,b.city)&&inside(a.zone,b.zone)&&floorInside&&!sameScope(a,b);
  }
  function rank(records){
    // For same scope, highest effective date wins. Simultaneous values are equal
    // or ambiguous; never select alphabetically as a normative precedence rule.
    const frontier=records.filter(a=>!records.some(b=>a!==b&&
      (narrower(b.scope,a.scope)||(sameScope(a.scope,b.scope)&&b.document.effectiveFrom>a.document.effectiveFrom))));
    return frontier;
  }
  function active(reg,input){
    reg=validate(reg);const c=context(input);
    const docs=effectiveCandidates(reg,c.asOf).filter(x=>applies(x.scope,c));
    const groups=new Map();
    for(const source of docs) for(const v of source.values){
      if(!groups.has(v.key))groups.set(v.key,[]);
      groups.get(v.key).push({candidateId:source.id,document:source.document,scope:source.scope,...v});
    }
    const values=[];
    for(const [key,all] of groups){
      const picks=rank(all);
      const domains=Array.from(new Set(picks.flatMap(x=>x.domains))).sort();
      const p=picks[0];
      if(picks.every(x=>x.status===p.status&&x.unit===p.unit&&x.value===p.value))values.push({key,unit:p.unit,status:p.status,value:p.value,domains,sources:picks});
      else values.push({key,unit:p.unit,status:'conflict',value:null,domains,sources:picks});
    }
    values.sort((a,b)=>a.key.localeCompare(b.key));
    return frozen({values,documents:docs.map(x=>({candidateId:x.id,document:x.document,scope:x.scope})),domains:Array.from(new Set(values.flatMap(x=>x.domains))).sort()});
  }
  function summarize(v){return v?{key:v.key,unit:v.unit,status:v.status,value:v.value,evidence:v.evidence,domains:v.domains}:null;}
  function diff(reg,id,options={}){
    reg=validate(reg);const c=state(reg,id).candidate;
    const asOf=date(options.asOf||c.document.effectiveFrom,'diff.asOf');
    const prior=effectiveCandidates(reg,asOf).filter(x=>x.id!==id&&sameScope(x.scope,c.scope)&&x.document.effectiveFrom<=c.document.effectiveFrom);
    const priorDocs=prior.filter(x=>x.document.id===c.document.id).sort((a,b)=>b.document.effectiveFrom.localeCompare(a.document.effectiveFrom));
    const changes=c.values.map(v=>{
      const before=prior.filter(x=>x.values.some(w=>w.key===v.key)).sort((a,b)=>b.document.effectiveFrom.localeCompare(a.document.effectiveFrom));
      const latest=before.length?before.filter(x=>x.document.effectiveFrom===before[0].document.effectiveFrom):[];
      const records=latest.map(x=>({candidateId:x.id,document:x.document,value:summarize(x.values.find(w=>w.key===v.key))}));
      const old=records[0]?.value||null;
      const ambiguity=records.some(r=>r.value.status!==old.status||r.value.value!==old.value);
      let type='added';
      if(ambiguity)type='conflict';
      else if(old)type=old.status!==v.status||old.value!==v.value?'changed':sameJson(old,summarize(v))?'unchanged':'evidence_changed';
      return {key:v.key,type,before:ambiguity?null:old,after:summarize(v),sourcesBefore:records};
    });
    // Absence from a revision is reported for review, not silently revoked.
    const latestDoc=priorDocs[0]||null;
    const omitted=latestDoc?latestDoc.values.filter(v=>!c.values.some(x=>x.key===v.key)).map(v=>({key:v.key,type:'not_proposed',before:summarize(v),after:null})): [];
    const domains=Array.from(new Set([...changes.flatMap(x=>x.type==='unchanged'?[]:[...(x.before?.domains||[]),...x.after.domains]),...omitted.flatMap(x=>x.before.domains)])).sort();
    return frozen({candidate:c,asOf,documentChange:{type:latestDoc?(sameJson(latestDoc.document,c.document)?'unchanged':'changed'):'added',before:latestDoc?.document||null,after:c.document},changes:[...changes,...omitted],domains});
  }
  function impacts(reg,id,input){
    let appliesTo=null;
    if(input!==undefined){const c=context(input);appliesTo=applies(state(validate(reg),id).candidate.scope,c);}
    const d=diff(reg,id,input?{asOf:input.asOf}:{});
    return frozen({domains:appliesTo===false?[]:d.domains,applies:appliesTo});
  }
  return Object.freeze({VERSION,METRICS,DOMAINS,empty,stage,validate,status,diff,approve,reject,active,impacts});
});
