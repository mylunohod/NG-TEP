(function(root){
const R=typeof module!=='undefined'?require('./regional.js'):root.Regional;
const N72=()=>typeof module!=='undefined'?require('./norm72.js'):root.Norm72;
function options(s,o=s.opt||{}){const out={...o};delete out._norm72;delete out._norm72Error;if(s.norm72&&N72()){const st=N72().status(s,out);if(st.profile)out._norm72=st.profile;if(st.error)out._norm72Error=st.error;}return out}
const ceil=n=>Math.ceil(n-Math.min(1e-8,Math.abs(n)*Number.EPSILON*4)), known=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0, sum=(arr,key)=>safeSum(arr.map(x=>x[key]),counts.has(key)||derivedCounts.has(key));
function n(x){
 if(typeof x==='string'){x=x.trim().replace(',','.'); if(!x)return null;if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(x))return NaN;x=Number(x)}
 return typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER?x:x==null?null:NaN;
}
const counts=new Set(['apartments','population','long','short','longIn','shortIn','publicNeed','publicActual','publicIn','ev','doo','school','historicNeed','historicActual','unclassified','ageDoo','ageSchool','ageSenior','electric']);
const derivedCounts=new Set(['pop','l','g','total','insideL','insideG','insideTotal','insideProject','project','guestRec','publicInNeed','ev','doo','school']);
function safeSum(values,integer=false){let total=0;for(const value of values){if(!known(value)||integer&&!Number.isSafeInteger(value)||value>Number.MAX_SAFE_INTEGER-total)return null;total+=value;}return total}
const fieldValue=(k,x)=>{const a=n(x);return known(a)&&(!counts.has(k)||Number.isSafeInteger(a))?a:null};
const fields=['area','apartments','sales','commercial','residentialGross','gfa','footprint','land','population','long','short','longIn','shortIn','publicNeed','publicActual','publicIn','ev','green','kids','sport','rest','utility','doo','school','historicNeed','historicActual','unclassified','ageDoo','ageSchool','ageSenior','electric'];
function normalize(h){
 const v={name:h.name||'Дом'};const fl=n(h.floors);if(Number.isSafeInteger(fl)&&fl>0)v.floors=fl;
 for(const k of fields){v[k]=fieldValue(k,h[k])}
 if(h.method==='mix'){
 const rows=h.mix||[];v.apartments=rows.length>0&&rows.every(r=>known(n(r.count))&&Number.isSafeInteger(n(r.count)))?safeSum(rows.map(r=>n(r.count)),true):null;
 v.area=rows.length>0&&rows.every(r=>known(n(r.count))&&Number.isSafeInteger(n(r.count))&&(n(r.count)===0||known(n(r.avg))&&n(r.avg)>0))?safeSum(rows.map(r=>n(r.count)*(n(r.avg)||0))):null;
 if(v.apartments>Number.MAX_SAFE_INTEGER)v.apartments=null;if(v.area>Number.MAX_SAFE_INTEGER)v.area=null;
 }
 return v;
}
function calc(v,opt){
 if(opt.region==='batino')opt={...opt,place:'rural'};if(opt.region==='tver')opt={...opt,place:'urban'};
 const baseResult=calcTver(v,opt),result=R.tver(opt)?{...baseResult,...(opt.region==='batino'?{conditional:true}:{})}:R.calc(v,opt,baseResult,ceil,known);const final=opt._norm72&&N72()?N72().apply(v,result,opt,ceil):opt._norm72Error?{...result,conditional:true,parcelNormError72:opt._norm72Error}:result;
 const unsafe=Object.entries(final).filter(([k,x])=>typeof x==='number'&&(!Number.isFinite(x)||Math.abs(x)>Number.MAX_SAFE_INTEGER||derivedCounts.has(k)&&!Number.isSafeInteger(x))).map(([k])=>k);
 if(unsafe.length){for(const k of unsafe)final[k]=null;for(const k of ['diff','dl','dg','diL','diG','dev','insideDiff','density','avg'])final[k]=null;final.valid=false;final.unsafeFields=unsafe;}
 return final;
}
function calcTver(v,opt){
 let A=v.area,Q=v.apartments,valid=known(A)&&A>0&&(opt.stage==='dpt'||known(Q)&&Q>0&&Number.isInteger(Q));
 const p=opt.stage==='pd',r=opt.reduction==='confirmed'?.8:1;
 const base=valid?A/35:null;
 const pop=valid?ceil(p?Math.max(base,Q*1.4):base):null;
 const l=valid?ceil(p?Math.max(base*.425*r,Q*.6):base*.425*r):null;
 const g=valid?ceil(base*.03):null;
 const balance=(a,b)=>known(a)&&known(b)?a-b:null;
 const total=known(l)&&known(g)?l+g:null;
 const project=known(v.long)&&known(v.short)?v.long+v.short:null;
 const insideL=known(l)?ceil(l*.5):null,insideG=known(g)?ceil(g*.5):null;
 const ev=opt.ev==='yes'&&known(l)?Math.max(2,ceil(Math.max(l,v.long??0)*.01)):null;
 const f=opt.contour==='micro'?2:opt.contour==='quarter'?1:0;
 const dr=[.4,.55,.7][f],sr=[.5,.6,.7][f],rr=[.1,.15,.2][f];
 const vegetation=known(pop)?pop*6:null, green40=known(v.land)?v.land*.4:null;
 return {valid,base,pop,l,g,total,project,diff:balance(project,total),dl:balance(v.long,l),dg:balance(v.short,g),insideL,insideG,diL:balance(v.longIn,insideL),diG:balance(v.shortIn,insideG),ev,dev:balance(v.ev,ev),
 publicNeed:v.publicNeed,publicDiff:balance(v.publicActual,v.publicNeed),publicInNeed:known(v.publicNeed)?ceil(v.publicNeed*.5):null,
 doo:known(pop)?ceil(pop*(opt.place==='rural'?.04:.06)):null,school:known(pop)?ceil(pop*(opt.place==='rural'?.08:.1)):null,
 vegetation,vegetationHighRise:R.tver(opt)&&Number.isSafeInteger(v.floors)&&v.floors>17,green40,kids:known(pop)?pop*dr:null,sport:known(pop)?pop*sr:null,rest:known(pop)?pop*rr:null,utility:known(pop)?pop*.03:null,
 greenWeighted:known(v.green)&&[v.kids,v.sport,v.rest].every(known)?v.green+.7*(v.kids+v.sport+v.rest):null,
 kpd:known(v.gfa)&&v.land>0?v.gfa/v.land:null,kz:known(v.footprint)&&v.land>0?v.footprint/v.land:null,
 density:known(pop)&&v.land>0?pop/(v.land/10000):null,salesHa:known(v.sales)&&v.land>0?v.sales/(v.land/10000):null,avg:valid&&Q>0?A/Q:null,
 historicDiff:balance(v.historicActual,v.historicNeed)};
}
function parkingChecks(v,c,o){
 const rows=[],ref=R.formula(o),pn=c.parcelNorm72,pk=pn?.parking;
 const localRef=pn?.source;const localParking=pn?.hasLocalPark;
 const eligible=(t,i)=>known(t)&&known(i)&&i<=t?i:null;
 const add=(label,need,actual,key,source=ref,targetOnly=false)=>{
  if(known(need))rows.push({label,need,actual,key,ref:source,diff:known(actual)?actual-need:null,...(targetOnly?{targetOnly:true}:{})})
 };
 add(pk?.targetTotal?'Жильё · целевой ориентир на ЗУ':localParking?'Жильё · сопоставлено только на ЗУ':c.kind==='long'?'Постоянные':'Всего по жилью',c.total,c.project,c.kind==='long'?'long':!known(v.long)?'long':'short',localParking?localRef+'; более строгий известный минимум сохраняется':ref,!!pk?.targetTotal);
 if(pk?.targetTotal)add('Жильё · минимум без дополнительной рекомендации',pk.mandatoryTotal,c.project,'short',localRef+'; обязательные региональные требования отдельно');
 if(c.kind!=='long')add(localParking?'Длительные · на ЗУ (внешние без зачёта)':'Длительные',c.l,localParking?eligible(v.long,v.longIn):v.long,'long',localParking?localRef+'; сравнение с региональным минимумом':ref);
 add(pk?.targetGuest?'Гостевые · целевой ориентир на ЗУ':localParking?'Гостевые · на ЗУ (внешние без зачёта)':'Гостевые',c.g,localParking?eligible(v.short,v.shortIn):v.short,'short',localParking?localRef+'; сравнение с региональным минимумом':ref,!!pk?.targetGuest);
 if(pk?.targetGuest)add('Гостевые · региональный ориентир без дополнительной рекомендации',pk.mandatoryGuest,eligible(v.short,v.shortIn),'short',ref);
 add('Длительные в ЗУ',c.insideL,v.longIn,'longIn');
 add('Гостевые в ЗУ',c.insideG,v.shortIn,'shortIn');
 add('Всего в ЗУ',c.insideTotal,c.insideProject,!known(v.longIn)?'longIn':'shortIn');
 add(localParking?'Общественные · на ЗУ (внешние без зачёта)':'Общественные',v.publicNeed,localParking?eligible(v.publicActual,v.publicIn):v.publicActual,'publicActual','Отдельный расчёт по назначению');
 add('Общественные в ЗУ',c.publicInNeed,v.publicIn,'publicIn','РНГП п. 47');
 add(o.region==='nn'?'Электро и гибриды':'Зарядные',c.ev,o.region==='nn'?v.electric:v.ev,o.region==='nn'?'electric':'ev',R.profile(o).doc);
 return rows
}
function aggregate(houses,opt,shared={},audit={}){
 const vs=houses.map(normalize);if(opt.scope==='shared')vs.forEach(x=>x.land=null);const cs=vs.map(x=>calc(x,opt)),v={name:'Итого ЖК'};
 for(const k of fields)v[k]=sum(vs,k);
 if(opt.scope==='shared'){v.land=fieldValue('land',shared.land);for(const k of ['long','short','longIn','shortIn','publicNeed','publicActual','publicIn','ev','green','kids','sport','rest','utility','doo','school','unclassified','historicNeed','historicActual','ageDoo','ageSchool','ageSenior','electric']){let x=fieldValue(k,shared[k]);if(n(shared[k])!==null)v[k]=x;}}
 const c=calc(v,opt);if(R.tver(opt)){const fl=n(audit.floors);c.vegetationHighRise=cs.some(x=>x.vegetationHighRise)||Number.isSafeInteger(fl)&&fl>17;}
 if(!cs.every(x=>x.valid)){for(const key of ['pop','l','g','total','insideL','insideG','ev','doo','school','vegetation','kids','sport','rest','utility','diff','dl','dg','diL','diG','dev','density','avg','guestRec','insideTotal','insideDiff'])c[key]=null;c.valid=false;if(c.parcelNorm72){for(const k of Object.keys(c.parcelNorm72.raw)){c.parcelNorm72.raw[k]=null;c.parcelNorm72.local[k]=null}c.parcelNorm72.pop=null;}}
 if(opt.scope==='separate'){
 for(const k of ['pop','l','g','total','insideL','insideG','ev','doo','school','vegetation','green40','kids','sport','rest','utility','publicInNeed','guestRec','insideTotal'])c[k]=sum(cs,k);c.insideDiff=known(c.insideTotal)&&known(c.insideProject)?c.insideProject-c.insideTotal:null;
 c.diff=known(c.total)&&known(c.project)?c.project-c.total:null;c.dl=known(v.long)&&known(c.l)?v.long-c.l:null;c.dg=known(v.short)&&known(c.g)?v.short-c.g:null;c.diL=known(v.longIn)&&known(c.insideL)?v.longIn-c.insideL:null;c.diG=known(v.shortIn)&&known(c.insideG)?v.shortIn-c.insideG:null;c.dev=known(v.ev)&&known(c.ev)?v.ev-c.ev:null;c.density=known(c.pop)&&v.land>0?c.pop/(v.land/10000):null;
 }
 const issues=[];
 for(const k of fields)if(vs.length&&vs.every(x=>known(x[k]))&&sum(vs,k)===null)issues.push('Итого ЖК: '+k+' — сумма превышает безопасный числовой диапазон.');
 if(opt.scope==='separate')for(const k of ['pop','l','g','total','insideL','insideG','ev','doo','school','vegetation','green40','kids','sport','rest','utility','publicInNeed','guestRec','insideTotal'])if(cs.length&&cs.every(x=>known(x[k]))&&sum(cs,k)===null){issues.push('Итого ЖК: '+k+' — сумма превышает безопасный числовой диапазон.');c.valid=false;}
 for(const [i,x] of cs.entries())if(x.unsafeFields?.length)issues.push(vs[i].name+': числовой диапазон расчёта превышен ('+x.unsafeFields.join(', ')+')');
 if(c.unsafeFields?.length)issues.push('Итого ЖК: числовой диапазон расчёта превышен ('+c.unsafeFields.join(', ')+')');
 if(opt._norm72Error)issues.push(opt._norm72Error);if(c.parcelNormError72&&c.parcelNormError72!==opt._norm72Error)issues.push(c.parcelNormError72);
 const pn=c.parcelNorm72;if(pn){if(/регламент не установлен/i.test(opt._norm72?.basis.regStatus||''))issues.push('Нормативы ЗУ: градостроительный регламент не установлен. Арифметика обеспеченности не подтверждает градостроительную допустимость.');if(!known(pn.pop))issues.push('Нормативы ЗУ: отсутствует расчётная численность жителей; удельные показатели не рассчитаны.');
 if(pn.hasLocalPark){const p=pn.parking;if(known(p.unclassified))issues.push('Нормативы ЗУ: неразнесённое число мест '+p.unclassified+' не суммируется с категориями и не зачтено. Сверьте ведомость.');if([p.longOff,p.shortOff,p.publicOff].some(x=>x>0))issues.push('Нормативы ЗУ: места вне участка приведены отдельно и не зачтены автоматически. Необходимо подтвердить основание и доступность.');if(!known(p.credited))issues.push('Нормативы ЗУ: состав жилых мест и размещение на ЗУ не подтверждены полностью.');if(pn.guest==='rec'&&pn.rate.short!==null)issues.push('Гостевые по документу — целевой показатель, а не доказанное нормативное нарушение; сравните с обязательными требованиями.');}
 for(const k of ['long','short','doo','school']){const attr=k==='long'?'l':k==='short'?'g':k;const r=pn.regional[attr],local=pn.local[k];if(known(r)&&known(local)&&r!==local)issues.push('Нормативы ЗУ: '+N72().labels[k]+' — документ '+local+', региональный ориентир '+r+'. Принят больший известный минимум; применимость уточнить.');}
 }
if(opt.scope==='separate'&&vs.some(x=>x.land===0)){v.land=null;for(const k of ['density','kpd','kz','salesHa','green40'])c[k]=null}
const decks=[{total:audit.mgTotal,actual:audit.mgActual,special:audit.mgSpecial},...(audit.decks||[])];
decks.forEach((p,i)=>{
 const v=k=>fieldValue('long',p[k]), bad=k=>String(p[k]??'').trim()!==''&&v(k)==null;
 if(['total','actual','special',...(opt.region==='samara'?['charging']:[])].some(bad))issues.push('Стоянка '+(i+1)+' · нужны целые неотрицательные числа');
 if(i>0&&((v('actual')!=null&&v('special')>v('actual'))||(v('total')!=null&&[v('actual'),v('special'),opt.region==='samara'?v('charging'):null].some(x=>x>v('total')))))issues.push('Стоянка '+(i+1)+' · нарушен состав мест');
});
if(opt.region==='samara'&&fieldValue('long',audit.samaraEvTotal)!=null&&fieldValue('long',audit.samaraEvActual)>fieldValue('long',audit.samaraEvTotal))issues.push('Зарядных мест больше вместимости стоянки');
if(R.tver(opt)){
if(fieldValue('short',audit.openGuest)>v.short&&known(v.short))issues.push('Открытых гостевых больше общего количества гостевых на стоянках');
const missing=(x,k)=>known(x[k])&&known(x[k+'In'])&&x[k]>x[k+'In'];
if((opt.scope==='separate'?vs:[v]).some(x=>missing(x,'long')||missing(x,'short')||(known(x.publicActual)&&known(x.publicIn)&&x.publicActual>x.publicIn))&&!String(audit.outsidePpt??'').trim())issues.push('Внешние места · укажите ППТ и проверьте путь в разделе «Аудит»');
}
if(audit.reviewRegion&&audit.reviewRegion!==opt.region)issues.push('Территория изменилась. Проверьте прежние документы, замеры и ограничения в разделе «Нормативы».');

if(v.land===0)issues.push('Площадь участка должна быть больше нуля');
if(opt.scope==='separate')vs.forEach(x=>{if(x.land===0)issues.push(x.name+' · нулевая площадь участка')});

 for(const [sub,whole,name] of [['mgSpecial','mgActual','Специализированных мест больше, чем выделенных МГН'],['mgActual','mgTotal','Мест МГН больше, чем мест на стоянке'],['nnOpenMg','nnOpenParking','Спецмест больше, чем открытых мест']]){
  if(sub==='nnOpenMg'&&opt.region!=='nn')continue;
  const [a,b]=[sub,whole].map(key=>fieldValue('long',audit[key]));
  if(known(a)&&known(b)&&a>b)issues.push(name);
 }
 if(opt.region==='yaroslavl'&&cs.some(x=>!known(x.pop))){c.pop=null;c.density=null;c.doo=null;c.insideTotal=null;c.insideDiff=null;}
 if(['nn','vladimir'].includes(opt.region)){
  const nn=opt.region==='nn',all=fieldValue('long',audit[nn?'nnAllParking':'vladimirAllParking']),actual=nn?v.electric:v.ev;
  c.ev=known(all)?ceil(all*.05):null;
  c.dev=known(c.ev)&&known(actual)?actual-c.ev:null;
  if(known(all)&&([actual,v.long,v.short,v.publicActual].some(x=>known(x)&&x>all)||(v.long??0)+(v.short??0)+(v.publicActual??0)>all)){
   issues.push('Состав мест превышает общее число на стоянках. Норматив 5% не рассчитан до сверки границ.');c.ev=null;c.dev=null;}
  if(opt.scope==='separate')issues.push('Электромобили и зарядные по всему ЖК показаны справочно. Проверьте каждую стоянку отдельно.');
 }
 if(opt.region==='yaroslavl'&&(!known(c.pop)||cs.some(x=>!known(x.pop))))issues.push('Ярославль: население не задано полностью. Показан только региональный минимум, местный проверить отдельно.');
 if(opt.scope==='separate'){
  const deficits=cs.map((x,i)=>[i,x]).filter(([i,x])=>[x.diff,x.dl,x.dg,x.diL,x.diG,x.insideDiff].some(t=>t<0));
  if(deficits.length)issues.push('Общий баланс не закрывает дефицит на отдельных ЗУ: '+deficits.map(([i])=>vs[i].name+' (ЗУ '+(i+1)+')').join(', '));
 }
 if(opt.scope==='shared'&&[c.dl,c.dg,c.diL,c.diG,c.insideDiff].some(t=>t<0))issues.push('Есть дефицит по виду или размещению мест. Общий баланс его не компенсирует.');
 houses.forEach((h,i)=>{if(h.method==='mix'&&(!known(vs[i].area)||!known(vs[i].apartments)))issues.push(vs[i].name+': проверьте квартирографию')});
 const check=(raw,label)=>{for(const key of fields){if(!(raw.method==='mix'&&['area','apartments'].includes(key))&&raw[key]!=null&&String(raw[key]).trim()!==''&&fieldValue(key,raw[key])===null)issues.push(label+': недопустимое значение '+key+(counts.has(key)?' (нужно целое неотрицательное)':''));}};
 houses.forEach((h,i)=>check(h,h.name||'Дом '+(i+1)));if(opt.scope==='shared')check(shared,'Общий ЗУ');
 const cross=(x,label)=>{for(const [a,b] of [['longIn','long'],['shortIn','short'],['publicIn','publicActual'],['ev','long'],['footprint','land']])if(known(x[a])&&known(x[b])&&x[a]>x[b]&&(a!=='ev'||R.tver(opt)))issues.push(label+': '+a+' > '+b);};
 vs.forEach((x,i)=>cross(x,x.name));cross(v,'Итого ЖК');
 if(opt.scope==='shared')for(const key of ['long','short','longIn','shortIn','publicNeed','publicActual','publicIn','ev','green','kids','sport','rest','utility','doo','school'])if(known(fieldValue(key,shared[key]))&&known(sum(vs,key))&&fieldValue(key,shared[key])!==sum(vs,key))issues.push('Общий ЗУ: '+key+' отличается от суммы домов; используется общий ввод, требуется сверка');
 const checks=opt.scope==='separate'?cs.flatMap((unit,i)=>parkingChecks(vs[i],unit,opt).map(t=>({...t,index:i,plot:vs[i].name+' (ЗУ '+(i+1)+')'}))):parkingChecks(v,c,opt);
if(opt.scope==='separate'&&['nn','vladimir'].includes(opt.region))checks.push(...parkingChecks(v,c,opt).filter(t=>['electric','ev'].includes(t.key)).map(t=>({...t,plot:'ЖК · справочно'})));
const gaps=checks.filter(t=>t.diff<0&&!t.targetOnly);
c.hasLocalDeficit=gaps.some(t=>t.plot||t.label!=='Всего по жилью'&&t.label!=='Постоянные');
// Minimum additional residential capacity while keeping the entered categories.
// Do not add minima for subsets (on-site, accessible or charging) a second time.
const shortage=r=>r.diff==null?null:Math.max(0,-r.diff,Math.max(0,-(r.dl??0))+Math.max(0,-(r.dg??0)));
c.housingGap=opt.scope==='separate'?(cs.every(x=>shortage(x)!==null)?safeSum(cs.map(shortage),true):null):shortage(c);
if(issues.length){c.inputIssues=issues;c.conditional=true;}
 const coverage={};
 for(const k of fields){
  const valid=vs.filter(x=>known(x[k]));
  coverage[k]={filled:valid.length,total:vs.length,minimum:valid.length?sum(valid,k):null,missing:vs.flatMap((x,i)=>known(x[k])?[]:[houses[i]?.name||'Дом '+(i+1)])};
 }
 return {vs,cs,v,c,issues,checks,gaps,coverage};
}

// Independent capacity allocation; never overwrites classified project values.
function scenarioNorm(area,apartments,stage,factor){
 if(!known(area)||area<=0)return null;
 const q=known(apartments)&&apartments>0&&Number.isInteger(apartments)?apartments:null;
 const provisional=stage==='pd'&&q===null;
 const l=ceil(Math.max(area/35*.425*factor,stage==='pd'&&q!==null?q*.6:0)),g=ceil(area/35*.03);
 return {l,g,total:l+g,insideL:ceil(l*.5),insideG:ceil(g*.5),provisional};
}
function allocate(norm,inputs){
 if(!norm)return null;
 const names=['surface','underground','external','excluded','commercial'];
 const v={};for(const key of names){const x=n(inputs[key]);if(!known(x)||!Number.isInteger(x))return null;v[key]=x;}
 const {surface:u,underground:p,external:x,excluded:e,commercial:b}=v;
 if(e>x)return null;
 const net=x-e, eligible=inputs.externalMode==='confirmed'||inputs.externalMode==='conditional',credit=eligible?Math.min(net,norm.l-norm.insideL):0;
 const guestOn=Math.min(u,norm.g),groundAdd=norm.g-guestOn;
 const publicOn=Math.min(b,u+p-guestOn),longOn=Math.max(0,u+p-guestOn-publicOn),longCredit=Math.min(credit,norm.l);
 const need=norm.l+norm.g+b,physical=u+p+net,credited=u+p+longCredit;
 // Underground sizing assumes the separate guest shortfall is fixed by adding open ground places.
 const requiredUnderground=Math.max(0,norm.l+b-longCredit-Math.max(0,u-norm.g));
 const undergroundAdd=Math.max(0,requiredUnderground-p);
 const price=n(inputs.cost),cost=known(price)?undergroundAdd*price:null;
 return {need,net,physical,credit:longCredit,uncredited:net-longCredit,credited,gap:credited-need,guestOn,groundAdd,publicOn,longOn,longTotal:longOn+longCredit,insideDeficit:Math.max(0,norm.insideL-longOn),requiredUnderground,undergroundAdd,cost,complete:groundAdd===0&&undergroundAdd===0,conditional:inputs.externalMode==='conditional'&&credit>0};
}

const api={options,parkingChecks,n,ceil,known,fieldValue,counts,normalize,calc,aggregate,fields,scenarioNorm,allocate};if(typeof module!=='undefined')module.exports=api;else root.Model=api;
})(typeof window==='undefined'?globalThis:window);
