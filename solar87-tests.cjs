'use strict';
const A=require('node:assert/strict'),E=require('./dist/solar82-engine.js');
const R=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]], B=(id,x,y,w,h,height=15,floors=5)=>({kind:'building',id,parts:[{x,y,w,h}],height,floors,label:id});
let total=0;const T=(s,f)=>{f();total++;console.log('PASS',s);};
const f={crs:'EPSG:4326',confirmed:true,lat:56,lon:36,northDeg:0,utcOffsetMin:180,source:'Synthetic coordinate/time QA'},c={confirmed:true,source:'Synthetic checked context',radiusM:100,buildings:[],synthetic:true},s={demo:true,objects:[B('A',20,20,20,10)],boundary:[[R(0,0,100,100)]]},opt={date:'2026-03-20',stepMin:10,gridM:10},M=(scene=s,frame=f,ctx=c)=>E.prepare(scene,frame,ctx,opt);
const contains=(p,r)=>{let inside=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [x,y]=p,a=r[i],b=r[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;};
const shade=(r,p)=>r.some(poly=>contains(p,poly));
const slab=(p,d,lo,hi)=>{let a=0,b=Infinity;for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-10){if(p[i]<lo[i]||p[i]>hi[i])return false;continue;}let x=(lo[i]-p[i])/d[i],y=(hi[i]-p[i])/d[i];a=Math.max(a,Math.min(x,y));b=Math.min(b,Math.max(x,y));if(a>b)return false;}return b>1e-7;};
const area=r=>r.reduce((n,a,i)=>n+a[0]*r[(i+1)%r.length][1]-r[(i+1)%r.length][0]*a[1],0)/2;
T('rectangle, 45° elevation: 10 m shadow is opposite the sun; night has no projection',()=>{
 const q=E.prism(R(10,0,2,10),10,'block'),d=[Math.SQRT1_2,0,Math.SQRT1_2],r=E.sweptShadow(q,d,100);
 A.ok(r.every(p=>area(p)>0));A.equal(shade(r,[.1,5]),true);A.equal(shade(r,[-.1,5]),false);A.equal(shade(r,[14,5]),false);
 A.deepEqual(E.sweptShadow(q,[0,0,-1],100),[]);A.deepEqual(E.sweptShadow(q,[0,0,1],100),[q.ring]);
});
T('concave swept union equals independent union of two AABB slabs across 1600 rays (including near horizon)',()=>{
 const q=E.prism([[10,10],[40,10],[40,22],[22,22],[22,40],[10,40]],18,'L');
 let seed=2179;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 for(let i=0;i<1600;i++){
   const a=rand()*Math.PI*2,e=(i%7===0?1e-7:.025+rand()*1.5),d=[Math.cos(a)*Math.cos(e),Math.sin(a)*Math.cos(e),Math.sin(e)],p=[-40+rand()*180,-40+rand()*180,0];
   const r=E.sweptShadow(q,d,300),oracle=slab(p,d,[10,10,0],[40,22,18])||slab(p,d,[10,22,0],[22,40,18]);
   A.equal(shade(r,p),oracle,JSON.stringify({d,p}));A.ok(r.every(p=>area(p)>0));
 }
});
T('exact selected local hour, not midpoint; east and west changes; night is not labelled shade while sun below horizon',()=>{
 const m=M(),morning=E.snapshot(m,540),afternoon=E.snapshot(m,900),night=E.snapshot(m,0);
 A.equal(new Date(morning.utc).toISOString(),'2026-03-20T06:00:00.000Z');
 A.ok(morning.day&&afternoon.day&&morning.azimuthDeg<180&&afternoon.azimuthDeg>180);
 A.notDeepEqual(morning.shadow,afternoon.shadow);
 A.equal(night.day,false);A.equal(night.litCount,0);A.equal(night.shadow.length,0);
 A.throws(()=>E.snapshot(m,1440));A.throws(()=>E.snapshot(m,-1));A.throws(()=>E.snapshot(m,8.5));
});
T('checked neighbouring prism participates; model stays unchanged after selected time',()=>{
 const ctx={...c,buildings:[{ring:R(35,-20,15,10),height:45,verified:true}]},m=M(s,f,ctx),before=JSON.stringify(m),r=E.snapshot(m,720),r0=E.snapshot(M(),720);
 A.equal(r.prisms.length,2);A.ok(r.shadow.length>r0.shadow.length);A.ok(r.litCount<=r0.litCount);
 A.equal(JSON.stringify(m),before);A.equal(r.pointCount,r.points.length);
});
T('unknown / invalid geometry and out-of-zone building fail closed',()=>{
 A.throws(()=>M({...s,objects:[B('X',900,900,20,20)]}),/зону/);
 A.throws(()=>M(s,f,{...c,buildings:[{ring:R(10,20,5,5),height:null,verified:true}]}),/высота/);
 A.throws(()=>M({...s,demo:false},f,c),/Учебное/);
});
T('true north rotation changes the geometrical projection; near horizon remains finite',()=>{
 const a=E.snapshot(M(),720),b=E.snapshot(M(s,{...f,northDeg:90}),720);A.equal(a.azimuthDeg,b.azimuthDeg);A.notDeepEqual(a.shadow,b.shadow);
 const r=E.sweptShadow(E.prism(R(0,0,10,10),100,'x'),[1,0,1e-20],300);
 A.ok(r.flat(1).every(p=>p.every(Number.isFinite)&&p[0]>=-300));
});
console.log(total+' solar87 groups PASS');
