/* Lightweight original visual-only facade renderer; no additions to project geometry or estimates. */
(function(root){'use strict';
const E=()=>typeof module==='object'?require('./facade798-engine'):root.Facade798;
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const num=x=>typeof x==='number'&&Number.isFinite(x),n5=x=>Number(x.toFixed(5)),hex=(x,d='#aa8470')=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x)?x:d;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const shade=(color,f=1)=>{const s=hex(color).slice(1);return '#'+[0,2,4].map(i=>clamp(Math.round(parseInt(s.slice(i,i+2),16)*f),0,255).toString(16).padStart(2,'0')).join('');};
const pt=p=>p.map(n5).join(',');
const parts=o=>(Array.isArray(o?.parts)?o.parts:[]).filter(p=>[p?.x,p?.y,p?.w,p?.h].every(num)&&p.w>0&&p.h>0);
const buildings=scene=>(scene?.objects||[]).filter(o=>o.kind==='building'&&parts(o).length&&Number.isSafeInteger(o.floors)&&o.floors>=1);
const vertices=p=>[[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.h],[p.x,p.y+p.h]];
const height=o=>num(o.height)&&o.height>0?o.height:o.floors*3;
const sides=['A','B','C','D'];
const signature=scene=>JSON.stringify([scene?.index,!!scene?.demo,!!scene?.conditional,buildings(scene).map(o=>[o.id,o.floors,o.height??null,parts(o).map(p=>[p.x,p.y,p.w,p.h])])]);
// Clip a side's visual treatment to exposed intervals only: a touching part is not an exterior wall.
function exposed(part,face,all){const tol=1e-5,axis=(face===0||face===2)?'x':'y',len=axis==='x'?part.w:part.h,start=part[axis],end=start+len,rev=face>=2;
 let intervals=[[0,1]];for(const q of all||[]){if(q===part||q.x===part.x&&q.y===part.y&&q.w===part.w&&q.h===part.h)continue;
 const touch=face===0?Math.abs(q.y+q.h-part.y)<=tol:face===1?Math.abs(q.x-part.x-part.w)<=tol:face===2?Math.abs(q.y-part.y-part.h)<=tol:Math.abs(q.x+q.w-part.x)<=tol;
 if(!touch)continue;const a=Math.max(start,q[axis]),b=Math.min(end,q[axis]+(axis==='x'?q.w:q.h));if(b-a<=tol)continue;
 const lo=rev?(end-b)/len:(a-start)/len,hi=rev?(end-a)/len:(b-start)/len;
 intervals=intervals.flatMap(([l,r])=>hi<=l||lo>=r?[[l,r]]:[...(lo>l+1e-8?[[l,Math.min(lo,r)]]:[]),...(hi<r-1e-8?[[Math.max(l,hi),r]]:[])]);
 }return intervals;}
const defaultLook={material:'brick',color:'#af8771',trim:'#dcc9b6',glass:'#526873',pattern:'windows',entrance:true};
const polygon=(p,fill,attrs='')=>`<polygon points="${p.map(pt).join(' ')}" fill="${fill}" ${attrs}/>`;
const line=(a,b,color,width='.65',opacity='1')=>`<path d="M${pt(a)} L${pt(b)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-opacity="${opacity}" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
function look(scene,settings,o,face,floor,section,cache){const key=[o.id,face,floor,section].join('|');if(cache?.has(key))return cache.get(key);let v=defaultLook;try{v={...defaultLook,...(cache?.resolve?cache.resolve(o.id,face,floor,section):E().face(settings,scene,o.id,face,floor,section))}}catch(_){/* malformed synthetic or unavailable module: visual fallback only */}v={...v,color:hex(v.color),trim:hex(v.trim,'#e1d2c2'),glass:hex(v.glass,'#526873')};cache?.set(key,v);return v;}
function prepare(settings,scene){const cache=new Map();try{cache.resolve=E().resolver(settings||E().defaults(scene),scene);}catch(_){}return cache;}
function groups(part,face){try{const a=E().sections(part,face);if(Array.isArray(a)&&a.length&&a.length<=32&&a.every(g=>Number.isSafeInteger(g.index)&&num(g.start)&&num(g.end)&&g.start>=0&&g.end<=1&&g.end>g.start))return a;}catch(_){}return [{index:0,start:0,end:1}];}
// All positions below are visual fractions, not architectural dimensions or quantities.
function wall(scene,settings,o,part,face,project,{light=1,selected=false,exported=false,highlight=null,cache=new Map(),detailed=true}={}){
 const s=vertices(part),a=s[face],b=s[(face+1)%4],h=height(o),len=Math.hypot(b[0]-a[0],b[1]-a[1]);
 if(!(h>0&&len>0)||!Number.isSafeInteger(o.floors)||o.floors<1)return '';
 const spans=exposed(part,face,parts(o));if(!spans.length)return '';
 const bands=groups(part,face),maxRows=detailed?40:18,rows=Math.min(o.floors,maxRows),sampleStep=o.floors/rows;
 const at=(u,z)=>project(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,z),facePath=(u0,u1,z0,z1)=>[at(u0,z0),at(u1,z0),at(u1,z1),at(u0,z1)];
 const edge=selected?'#b85736':'#57443c';let out='';
 for(const [left,right] of spans){
  for(const g of bands){const l=Math.max(g.start,left),r=Math.min(g.end,right);if(r-l<=1e-8)continue;
   for(let j=0;j<rows;j++){const f=Math.min(o.floors,Math.floor(j*sampleStep)+1),z0=h*j/rows,z1=h*(j+1)/rows,dz=z1-z0,du=r-l;
    const v=look(scene,settings,o,face,f,g.index,cache),base=shade(v.color,light),trim=shade(v.trim,light),glass=shade(v.glass,light*.98),dark=shade(base,.72),isGround=j===0;
    const Q=(u0,u1,v0,v1,fill,attrs='')=>polygon(facePath(l+du*u0,l+du*u1,z0+dz*v0,z0+dz*v1),fill,attrs);
    out+=Q(0,1,0,1,base,'class="f798wall" stroke="none"');
    const detail=detailed&&o.floors<=40&&du*len>=1.15;
    if(detail){for(const [u0,u1,v0,v1,factor] of E().finishMarks(v.material))out+=Q(u0,u1,v0,v1,shade(base,factor),'class="f798finish" stroke="none"');}
    // Horizontal floor joints and a slightly darker plinth communicate elevation without false construction detail.
    if(isGround)out+=Q(0,1,0,.12,shade(base,.83));
    if(j>0)out+=line(at(l,z0),at(r,z0),dark,'.45','.32');
    if(g.index>0&&Math.abs(l-g.start)<1e-8)out+=line(at(l,z0),at(l,z1),dark,'.55','.36');
    if(detail){
     const window=(x0,x1,y0=.24,y1=.81)=>{out+=Q(x0-.025,x1+.025,y0-.035,y1+.025,trim);out+=Q(x0,x1,y0,y1,glass,'class="f798opening" stroke="none"');out+=line(at(l+du*(x0+x1)/2,z0+dz*y0),at(l+du*(x0+x1)/2,z0+dz*y1),trim,'.45','.85');out+=Q(x0-.02,x1+.02,y0-.04,y0,shade(trim,.9));};
     const lodge=(x0,x1)=>{out+=Q(x0-.025,x1+.025,.20,.89,shade(trim,.88));out+=Q(x0,x1,.27,.85,glass,'class="f798opening f798lodge" stroke="none"');for(const u of [1/3,2/3])out+=line(at(l+du*(x0+(x1-x0)*u),z0+dz*.27),at(l+du*(x0+(x1-x0)*u),z0+dz*.85),trim,'.7','.95');out+=Q(x0-.04,x1+.04,.08,.23,shade(trim,.95));};
     const bays=Math.max(1,Math.min(5,Math.round(du*len/3.3))); // visual rhythm only, not a counted quantity
     const openings=(skipCenter=false)=>{
      for(let j=0;j<bays;j++){const mid=(j+.5)/bays;if(skipCenter&&Math.abs(mid-.5)<Math.max(.15,.55/bays))continue;
       const half=(v.pattern==='lodgias'||v.pattern==='mixed'&&bays>1&&(j%3===2||j===bays-1)?.32:.27)/bays;
       if(v.pattern==='lodgias'||v.pattern==='mixed'&&bays>1&&(j%3===2||j===bays-1))lodge(mid-half,mid+half);else if(v.pattern==='windows'||v.pattern==='mixed')window(mid-half,mid+half);}
     };
     if(isGround&&v.entrance){
      openings(true);const half=Math.min(.18,1.15/(du*len));out+=Q(.5-half-.035,.5+half+.035,.02,.9,shade(trim,.9));out+=Q(.5-half,.5+half,.03,.83,glass,'class="f798opening f798entry" stroke="none"');out+=line(at(l+du*.5,z0+dz*.03),at(l+du*.5,z0+dz*.83),trim,'.7','.9');out+=Q(.5-half-.06,.5+half+.06,.85,.93,shade(trim,.78));
     }else openings();
    }
    if(highlight&&highlight.face===face&&(highlight.floor==='all'||highlight.floor===f)&&(highlight.section==='all'||highlight.section===g.index))out+=Q(0,1,0,1,'none','stroke="#b47739" stroke-width="1.5" stroke-dasharray="3 2" vector-effect="non-scaling-stroke" pointer-events="none"');
   }
  }
  out+=polygon(facePath(left,right,0,h),'none',`stroke="${edge}" stroke-opacity=".86" stroke-width="${selected?'1.5':'.8'}" vector-effect="non-scaling-stroke" pointer-events="none"`);
 }
 return `<g class="f798face" ${exported?'':`data-f798-face="${face}"`}>${out}</g>`;
}
function bounds(scene,id,face=0){const o=buildings(scene).find(x=>x.id===id)||buildings(scene)[0];if(!o)return [-20,-30,40,40];const ps=parts(o),vertical=face===1||face===3,lo=Math.min(...ps.map(p=>vertical?p.y:p.x)),hi=Math.max(...ps.map(p=>vertical?p.y+p.h:p.x+p.w)),w=Math.max(1,hi-lo),h=height(o),pad=Math.max(w,h)*.1;return [-pad,-h-pad,w+2*pad,h+2*pad];}
function elevation(scene,{settings,id,face=0,highlight=null,viewBox=bounds(scene,id,face),exported=false}={}){
 const os=buildings(scene),o=os.find(x=>x.id===id)||os[0];if(!o)return '';
 const ps=parts(o),vertical=face===1||face===3,lo=Math.min(...ps.map(p=>vertical?p.y:p.x)),hi=Math.max(...ps.map(p=>vertical?p.y+p.h:p.x+p.w)),h=height(o),project=(x,y,z=0)=>[(face<2?(vertical?y:x)-lo:hi-(vertical?y:x)),-z];
 const ordered=ps.slice().sort((a,b)=>face===0?b.y-a.y:face===1?a.x+a.w-b.x-b.w:face===2?a.y+a.h-b.y-b.h:b.x-a.x),cache=prepare(settings,scene);let body='';
 const w=hi-lo,vb=viewBox.map(n5).join(' '),size=Math.max(.6,Math.max(w,h)*.028),label='Корпус '+(os.indexOf(o)+1)+' · сторона '+sides[face]+' · '+o.floors+' эт.';
 body+=line([-w*.04,0],[w*1.04,0],'#8a8b86','1.2','.7');
 for(const p of ordered)body+=wall(scene,settings,o,p,face,project,{light:1,highlight:exported?null:highlight,exported,cache,detailed:true});
 body+=`<text x="${w/2}" y="${-h-size*.85}" text-anchor="middle" fill="#5b292e" font-size="${size}" font-family="sans-serif" font-weight="700">${esc(label)}</text>`;
 body+=`<text x="${w/2}" y="${size*1.55}" text-anchor="middle" fill="#77716b" font-size="${size*.73}" font-family="sans-serif">УСЛОВНЫЙ ВИЗУАЛЬНЫЙ ФАСАД · НЕ ПД / РД${scene.conditional?' · ГПЗУ НЕ СВЕРЕН':''}${o.floors>40?' · УПРОЩЁННЫЙ РИТМ':''}</text>`;
 return `<svg ${exported?'xmlns="http://www.w3.org/2000/svg"':'data-c796-svg tabindex="0"'} viewBox="${vb}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc('Визуальный прототип фасада: '+label)}"><title>${esc(label+' · условная визуализация, не архитектурное решение')}</title><desc>Условная композиция облицовки, проёмов и входов. Геометрия эскиза и расчёты ТЭП не изменяются; площадей фасада, количества окон и стоимости здесь нет.</desc>${body}</svg>`;
}
function choice(scene,previous={},selected=''){
 const os=buildings(scene),o=os.find(x=>x.id===selected)||os.find(x=>x.id===previous.building)||os[0];if(!o)return null;
 const face=[0,1,2,3].includes(previous.previewFace)?previous.previewFace:0,scopeFace=previous.face==='all'||[0,1,2,3].includes(previous.face)?previous.face:'all';
 const part=parts(o).slice().sort((a,b)=>b.w*b.h-a.w*a.h)[0],gc=scopeFace==='all'?0:Math.max(...parts(o).map(p=>groups(p,scopeFace).length));
 return {building:o.id,scope:previous.scope==='all'?'all':'building',previewFace:face,face:scopeFace,floor:previous.floor==='all'||Number.isSafeInteger(previous.floor)&&previous.floor>=1&&previous.floor<=o.floors?previous.floor:'all',section:scopeFace!=='all'&&Number.isSafeInteger(previous.section)&&previous.section>=0&&previous.section<gc?previous.section:'all',groupCount:gc,part};
}
function selector(ch,engineer=true){return {building:ch.scope==='all'?'all':ch.building,face:engineer&&ch.scope!=='all'?ch.face:'all',floor:engineer&&ch.scope!=='all'?ch.floor:'all',section:engineer&&ch.scope!=='all'?ch.section:'all'};}
function materialCards(materials,current){
 return Object.entries(materials).map(([id,m])=>`<button type="button" class="f798materialCard" data-f798-material="${esc(id)}" aria-pressed="${id===current}"><span class="f798materialSample f798sample-${esc(id)}" style="--finish:${hex(m.color)}" aria-hidden="true"></span><span>${esc(m.label)}</span></button>`).join('');
}
function swatches(material,color){
 const colors=E().materials[material]?.palette||[];
 return colors.map(c=>`<button type="button" class="f798swatch" data-f798-swatch="${hex(c)}" style="--swatch:${hex(c)}" aria-label="Цвет ${hex(c)}" title="${hex(c)}" aria-pressed="${c.toLowerCase()===color.toLowerCase()}"><span aria-hidden="true"></span></button>`).join('');
}
function syncStyleControls(host){
 const select=host.querySelector('[data-f798-style="material"]'),input=host.querySelector('[data-f798-style="color"]');if(!select||!input)return;
 const m=E().materials[select.value];if(!m)return;
 for(const b of host.querySelectorAll('[data-f798-material]'))b.setAttribute('aria-pressed',String(b.dataset.f798Material===select.value));
 const box=host.querySelector('[data-f798-swatches]');if(box){const focused=host.ownerDocument?.activeElement?.dataset?.f798Swatch;box.innerHTML=swatches(select.value,hex(input.value));if(focused)Array.from(box.querySelectorAll('[data-f798-swatch]')).find(b=>b.dataset.f798Swatch===focused)?.focus({preventScroll:true});}
 const text=host.querySelector('[data-f798-color-code]');if(text)text.textContent=hex(input.value).toUpperCase();
}
function pickStyle(host,button){
 if(!host||!button)return false;
 const m=button.dataset.f798Material,c=button.dataset.f798Swatch,select=host.querySelector('[data-f798-style="material"]'),input=host.querySelector('[data-f798-style="color"]');
 if(!select||!input)return false;
 if(m&&Object.hasOwn(E().materials,m)){if(select.value!==m){select.value=m;input.value=E().materials[m].color;}syncStyleControls(host);return true;}
 if(c&&E().materials[select.value]?.palette.includes(c)){input.value=c;syncStyleControls(host);return true;}
 return false;
}
function changeStyle(host,input){
 if(input?.dataset.f798Style==='material'){const m=E().materials[input.value],color=host.querySelector('[data-f798-style="color"]');if(m&&color)color.value=m.color;}
 if(input?.dataset.f798Style==='material'||input?.dataset.f798Style==='color')syncStyleControls(host);
}
function getPatch(host){
 const get=k=>host.querySelector('[data-f798-style="'+k+'"]');
 return {material:get('material').value,color:get('color').value,pattern:get('pattern').value,entrance:get('entrance').checked};
}
function alterChoice(scene,current,key,value,selected=''){
 const ch={...current};
 if(key==='previewFace')ch.previewFace=Number(value);
 else if(key==='face'){ch.face=value==='all'?'all':Number(value);ch.section='all';if(ch.face!=='all')ch.previewFace=ch.face;}
 else if(key==='floor'||key==='section')ch[key]=value==='all'?'all':Number(value);
 else if(key==='building'){ch.building=value;ch.floor='all';ch.section='all';selected=value;}
 else if(key==='scope'){ch.scope=value;if(value==='all')ch.face=ch.floor=ch.section='all';}
 return choice(scene,ch,selected);
}
function panel(scene,settings,ch,engineer=true){const os=buildings(scene),o=os.find(x=>x.id===ch.building)||os[0];if(!o)return '';
 const eng=E();if(!eng)return '';const sampleFace=ch.face==='all'?ch.previewFace:ch.face,sampleFloor=ch.floor==='all'?1:ch.floor,sampleSection=ch.section==='all'?0:ch.section,v=look(scene,settings,o,sampleFace,sampleFloor,sampleSection);
 const opt=(value,label,sel)=>`<option value="${esc(value)}"${String(value)===String(sel)?' selected':''}>${esc(label)}</option>`,mat=Object.entries(eng.materials||{}).map(([k,m])=>opt(k,m.label||k,v.material)).join(''),pat=Object.entries(eng.patterns||{}).map(([k,t])=>opt(k,typeof t==='string'?t:t.label||k,v.pattern)).join('');
 const faceOpts=sides.map((s,i)=>opt(i,'Сторона '+s,ch.previewFace)).join(''),scopeFaces=opt('all','Все стороны',ch.face)+sides.map((s,i)=>opt(i,'Сторона '+s,ch.face)).join('');
 const floorOpts=opt('all','Все этажи',ch.floor)+Array.from({length:Math.min(o.floors,200)},(_,i)=>opt(i+1,i+1+' этаж',ch.floor)).join(''),groupOpts=opt('all','Вся сторона',ch.section)+Array.from({length:ch.groupCount},(_,i)=>opt(i,'Визуальная группа '+(i+1),ch.section)).join('');
 return `<div class="f798heading"><div><strong>Внешний вид корпусов</strong><small>Визуальный прототип</small></div><span class="f798pill">УСЛОВНО</span></div><p class="f798note">Материалы, цвет и ритм проёмов меняют только схему. Это не фасадное решение, не планировка и не смета.</p><div class="f798fields"><label>Корпус для просмотра<select data-f798-choice="building">${os.map((x,i)=>opt(x.id,'Корпус '+(i+1)+' · '+x.floors+' эт.',ch.building)).join('')}</select></label><label>Сторона для просмотра<select data-f798-choice="previewFace">${faceOpts}</select></label><label>Применить к<select data-f798-choice="scope">${opt('building','Этому корпусу',ch.scope)}${opt('all','Всем корпусам',ch.scope)}</select></label></div>${engineer?`<details class="f798advanced"${ch.face!=='all'||ch.floor!=='all'||ch.section!=='all'?' open':''}><summary>Детальная настройка инженера</summary><div class="f798fields"><label>Сторона для правки<select data-f798-choice="face"${ch.scope==='all'?' disabled':''}>${scopeFaces}</select></label><label>Этаж для правки<select data-f798-choice="floor"${ch.scope==='all'?' disabled':''}>${floorOpts}</select></label><label>Визуальная группа<select data-f798-choice="section"${ch.scope==='all'||ch.face==='all'?' disabled':''}>${groupOpts}</select></label></div><small>Группы — условное деление поверхности, не секции здания.</small></details>`:''}<div class="f798finishControls"><span class="f798controlLabel">Тип отделки</span><select class="f798materialSelect" aria-hidden="true" tabindex="-1" data-f798-style="material">${mat}</select><div class="f798materialGrid" role="group" aria-label="Выбрать тип облицовки">${materialCards(eng.materials,v.material)}</div><span class="f798controlLabel">Цвет фасада <output data-f798-color-code>${hex(v.color).toUpperCase()}</output></span><div class="f798colorBar"><div class="f798swatchGrid" data-f798-swatches role="group" aria-label="Палитра цвета фасада">${swatches(v.material,v.color)}</div><label class="f798customColor">Свой цвет<input type="color" value="${hex(v.color)}" data-f798-style="color" aria-label="Цвет облицовки, свой цвет"></label></div><div class="f798fields f798style"><label class="f798wide">Ритм проёмов<select data-f798-style="pattern">${pat}</select></label></div></div><label class="f798entryControl"><input type="checkbox" data-f798-style="entrance"${v.entrance?' checked':''}> Условные входы на первом этаже</label><p class="f798scopehint">Показаны настройки одного образца выбранной поверхности. Применение заменяет оформление в указанной области.</p><div class="f798actions"><button type="button" class="f798primary" data-c796-action="facadeApply">Применить внешний вид</button><button type="button" data-c796-action="facadeCancel">Отменить неприменённый выбор</button><button type="button" data-c796-action="facadeReset">Сбросить весь внешний вид</button></div><p class="f798note">Расчётное ядро, Кз/КПЗ, инженерные нагрузки, площади и стоимость не изменяются.</p>`;
}
const api={buildings,signature,exposed,shade,prepare,wall,elevation,bounds,choice,selector,panel,height,materialCards,swatches,syncStyleControls,pickStyle,changeStyle,getPatch,alterChoice};if(typeof module==='object')module.exports=api;else root.Facade798UI=api;
})(globalThis);
