/* 0.82 presentation scene: procedural styling of the existing trusted scene only.
 * No external geometry, images, map requests or changes to engineering calculations. */
(function(root){'use strict';
const finite=x=>typeof x==='number'&&Number.isFinite(x),validRing=r=>Array.isArray(r)&&r.length>=3&&r.every(p=>Array.isArray(p)&&finite(p[0])&&finite(p[1]));
const dep=(name,file)=>{try{return typeof module==='object'?require(file):root[name];}catch(_){return null;}};
const palettes=Object.freeze({
 architecture:Object.freeze({label:'Архитектурный',body:['#e9dfd1','#d8c6b3','#e5e3de','#c7b3a5'],accent:['#635b55','#775d4e','#676e71','#705c51'],glass:'#496075',windows:true}),
 light:Object.freeze({label:'Светлый',body:['#f3f0e9','#dce1dc','#ede9df','#e5e5e2'],accent:['#a69783','#91a198','#9da5ae','#a69b91'],glass:'#637987',windows:true}),
 model:Object.freeze({label:'Белый макет',body:['#f1f0eb','#e9e9e4','#faf9f5','#efefeb'],accent:['#b2b4b1'],glass:'#a6afb4',windows:false}),
 current:Object.freeze({label:'Принятые фасады',body:['#f1ede5'],accent:['#93887f'],glass:'#61758a',windows:true})
});
const inside=(p,r)=>{if(!validRing(r))return false;let yes=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;};
function bounds(rings){const points=(rings||[]).flat().filter(p=>Array.isArray(p)&&finite(p[0])&&finite(p[1]));if(!points.length)return {loX:-50,loY:-50,hiX:50,hiY:50,cx:0,cy:0,size:100};let loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity;for(const p of points){loX=Math.min(loX,p[0]);hiX=Math.max(hiX,p[0]);loY=Math.min(loY,p[1]);hiY=Math.max(hiY,p[1]);}return {loX,loY,hiX,hiY,cx:(loX+hiX)/2,cy:(loY+hiY)/2,size:Math.max(20,hiX-loX,hiY-loY)};}
function edgeDistance(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);}
// Distribute the illustration across actual planting polygons rather than
// spending the whole visual budget on the first large plot. The round-robin
// order never invents planting outside polygons, and prevents overlapping crowns.
function treeLocations(green,limit=96){
 limit=Number.isSafeInteger(limit)?Math.max(0,Math.min(96,limit)):96;
 const pools=[],out=[];
 for(const g of green||[]){const r=g.ring;if(!validRing(r))continue;const b=bounds([r]),step=5.5;
  const w=b.hiX-b.loX,h=b.hiY-b.loY;if(w<4.2||h<4.2)continue;
  const countX=Math.max(1,Math.floor(w/step)),countY=Math.max(1,Math.floor(h/step)),nx=Math.min(countX,12),ny=Math.min(countY,12),points=[];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const x=b.loX+(i+.5)*w/nx,y=b.loY+(j+.5)*h/ny,p=[x,y],margin=Math.min(...r.map((a,k)=>edgeDistance(p,a,r[(k+1)%r.length])));
   if(inside(p,r)&&margin>=2.1)points.push({x,y,r:Math.min(2.1,margin*.86),height:4.7+Math.sin((x+y)*.19)*.55});
  }
  // Start close to the centre, then distribute evenly within each polygon.
  points.sort((a,b0)=>Math.hypot(a.x-b.cx,a.y-b.cy)-Math.hypot(b0.x-b.cx,b0.y-b.cy)||a.y-b0.y||a.x-b0.x);
  if(points.length)pools.push(points);
 }
 for(let k=0;k<144&&out.length<limit;k++){
  let any=false;for(const pool of pools){const c=pool[k];if(!c)continue;any=true;if(out.length>=limit)break;
   if(out.every(t=>Math.hypot(t.x-c.x,t.y-c.y)>=t.r+c.r+.4))out.push(c);
  }if(!any)break;
 }
 return out;
}
// Flat-graphic roof finish contained within the real rectangular footprint.
// The existing roof remains at its actual height; this is not a new object,
// roof structure, equipment or extra floor.
function roofInset(r){
 if(!validRing(r)||r.length!==4)return null;
 const a=r[0],b=r[1],d=r[3],u=[b[0]-a[0],b[1]-a[1]],v=[d[0]-a[0],d[1]-a[1]],w=Math.hypot(...u),h=Math.hypot(...v);
 if(w<2.8||h<2.8||Math.abs(u[0]*v[0]+u[1]*v[1])>w*h*.005||Math.hypot(a[0]+u[0]+v[0]-r[2][0],a[1]+u[1]+v[1]-r[2][1])>.015)return null;
 const inset=Math.min(.65,w*.09,h*.09),x=inset/w,y=inset/h,at=(i,j)=>[a[0]+u[0]*i+v[0]*j,a[1]+u[1]*i+v[1]*j];
 return [at(x,y),at(1-x,y),at(1-x,1-y),at(x,1-y)];
}
// Paint-only markings confined to the actual rectangular geometry. No new
// parking place, platform, sports layout or building area is generated.
function surfaceMarks(o){
 const r=o?.ring;if(!validRing(r)||r.length!==4)return [];
 const a=r[0],b=r[1],d=r[3],u=[b[0]-a[0],b[1]-a[1]],v=[d[0]-a[0],d[1]-a[1]],w=Math.hypot(...u),h=Math.hypot(...v);
 if(w<.6||h<.6||Math.abs(u[0]*v[0]+u[1]*v[1])>w*h*.005||Math.hypot(a[0]+u[0]+v[0]-r[2][0],a[1]+u[1]+v[1]-r[2][1])>.015)return [];
 const at=(x,y)=>[a[0]+u[0]*x+v[0]*y,a[1]+u[1]*x+v[1]*y],line=(x,y,X,Y)=>[at(x,y),at(X,Y)];
 const loop=(x,y,X,Y)=>[line(x,y,X,y),line(X,y,X,Y),line(X,Y,x,Y),line(x,Y,x,y)];
 const ellipse=(cx,cy,rx,ry)=>Array.from({length:24},(_,j)=>[at(cx+rx*Math.cos(j*Math.PI/12),cy+ry*Math.sin(j*Math.PI/12)),at(cx+rx*Math.cos((j+1)*Math.PI/12),cy+ry*Math.sin((j+1)*Math.PI/12))]);
 if(o.kind==='parking'||o.kind==='mgn')return [...loop(.06,.08,.94,.92),...(o.kind==='mgn'?[line(.15,.16,.85,.84),line(.15,.84,.85,.16)]:[])];
 // Light pedestrian axis, purely graphical, clipped to current rectangle.
 if(o.kind==='path'&&Math.max(w,h)>=3){
  const n=Math.min(32,Math.max(1,Math.floor(Math.max(w,h)/2)));
  return Array.from({length:n},(_,i)=>w>=h?line((i+.25)/n,.5,(i+.75)/n,.5):line(.5,(i+.25)/n,.5,(i+.75)/n));
 }
 if(o.kind==='sport'&&w>=5&&h>=5){const radial=Math.min(w,h)*.13;return [...loop(.08,.10,.92,.90),line(.5,.10,.5,.90),...ellipse(.5,.5,radial/w,radial/h)];}
 if(o.kind==='kids'&&w>=3&&h>=3){const radial=Math.min(w,h)*.16;return [...ellipse(.30,.39,radial/w,radial/h),...ellipse(.7,.64,radial*.8/w,radial*.8/h)];}
 return [];
}
function facadeDivisions(span,columns){if(!finite(span)||span<14||!Number.isInteger(columns)||columns<4)return [];const count=Math.min(Math.floor(span/9),Math.floor(columns/2));return Array.from({length:Math.max(0,count-1)},(_,i)=>Math.round((i+1)*columns/count)*span/columns);}
function prepare(scene,styles,preset='architecture',{world:environment=null}={}){
 const C=dep('Context799UI','./context799-ui');if(!C||!scene)throw Error('Нет готовой эскизной сцены.');const palette=palettes[preset]||palettes.architecture;
 const actual=C.projectWorld(scene,styles,preset==='current');
 // Caller supplies only an already loaded and verified local-frame OSM surroundings object.
 // Reject any imported project geometry or parcel, and never overlay a conditional/teaching scene.
 const verified=!scene.demo&&!scene.conditional&&environment&&Array.isArray(environment.building)&&Array.isArray(environment.road)&&Array.isArray(environment.green)&&Array.isArray(environment.parcel)&&!environment.parcel.length&&Array.isArray(environment.other)&&!environment.other.length&&environment.building.every(o=>o?.project===false&&validRing(o.ring)&&finite(o.height)&&o.height>0)&&environment.road.every(o=>validRing(o?.ring)||Array.isArray(o?.line)&&o.line.length>=2&&o.line.every(p=>Array.isArray(p)&&finite(p[0])&&finite(p[1])))&&environment.green.every(o=>validRing(o?.ring));
 const w=scene.demo?C.demoWorld(scene,styles,preset==='current'):verified?C.mergeWorld(actual,environment):actual,ids=[...new Set(actual.building.filter(o=>o.project).map(o=>o.id))],n=ids.length;
 const building=w.building.map(o=>{if(!o.project)return {...o,body:'#c8ccca',accent:'#bec4c2',windows:false};const i=Math.max(0,ids.indexOf(o.id))%Math.max(1,palette.body.length);return {...o,body:preset==='current'?(o.color||palette.body[i]):palette.body[i],accent:palette.accent[i%palette.accent.length],glass:palette.glass,windows:palette.windows,rows:preset==='current'?o.facadeRows:null,bands:preset==='current'?o.facadeBands:null};});
 const frame=bounds(actual.parcel.length?actual.parcel:actual.building.filter(o=>o.project).map(o=>o.ring));
 const area=bounds(w.parcel.concat(w.building.map(o=>o.ring),w.road.map(o=>o.ring||o.line),w.green.map(o=>o.ring),w.other.map(o=>o.ring),(w.zones||[]).flatMap(z=>(z.polys||[]).flat(1))));
 let maxH=1;for(const o of actual.building)if(finite(o.height)&&o.height>0)maxH=Math.max(maxH,o.height);
 return {world:{...w,building},trees:treeLocations(actual.green),frame,area,maxH,ids,buildingCount:n,source:scene.demo?'Учебное синтетическое окружение':verified?'Справочное окружение © OpenStreetMap contributors · ODbL, совмещено по подтверждённой WGS84; высоты могут быть условными':'Геометрия проекта; внешняя застройка не смоделирована, окружение для варианта не загружено',aligned:!!verified,demo:!!scene.demo,conditional:!!scene.conditional,preset};
}
/* Presentation viewpoint, not a pedestrian route or inspection of accessibility.
 * Place a fixed eye-level camera just outside the image frame, pointing towards its centre.
 * The frame, geometry and TEP remain unchanged. */
function streetCamera(m,width=1,height=1){
 const frame=m.frame,s=Math.max(frame.size,m.maxH,15),yaw=-.82,d=s*.72*Math.max(.95,Math.min(1.35,height/Math.max(1,width)));
 return {target:[frame.cx,frame.cy,Math.min(10,Math.max(2.4,m.maxH*.18))],distance:d,yaw,pitch:0,eyeLevel:1.65};
}
function create(T,canvas){
 if(!T||T.REVISION!=='180')throw Error('Не поддерживается версия WebGL-движка.');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),group=new T.Group();scene.add(group);const sky=new T.HemisphereLight(0xfffcf4,0x89958e,2.4),sun=new T.DirectionalLight(0xfff0d7,3.8),fill=new T.DirectionalLight(0xe4f0ff,.75);scene.add(sky,sun,sun.target,fill,fill.target);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0002;sun.shadow.normalBias=.10;sun.shadow.radius=3;
 const camera=new T.PerspectiveCamera(42,1,.1,10000);camera.up.set(0,0,1);const ray=new T.Raycaster();const mats=new Map(),selectables=[],nightOnly=[],parcelBorders=[],zoneMeshes=[],analyticMeshes=[];let model=null,lastSelection='',disposed=false,lost=false,viewport='',lastLight='';
 const mat=(color,key='base',opts={})=>{const k=key+'|'+color;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color,roughness:.83,metalness:0,side:T.DoubleSide,...opts}));return mats.get(k);};
 const ln=color=>{const k='line|'+color;if(!mats.has(k))mats.set(k,new T.LineBasicMaterial({color,depthTest:true}));return mats.get(k);};
 const shape=r=>{const s=new T.Shape();r.forEach((v,i)=>i?s.lineTo(v[0],v[1]):s.moveTo(v[0],v[1]));s.closePath();return s;};
 function drop(){group.traverse(o=>o.geometry?.dispose?.());group.clear();for(const m of mats.values())m.dispose();mats.clear();selectables.length=0;nightOnly.length=0;parcelBorders.length=0;zoneMeshes.length=0;analyticMeshes.length=0;lastSelection='';lastLight='';}
 function surface(r,z,c,shadow=true){if(!validRing(r))return null;const m=new T.Mesh(new T.ShapeGeometry(shape(r)),mat(c));m.position.z=z;m.receiveShadow=shadow;group.add(m);return m;}
 function lines(points,c){if(!points.length)return null;const v=points.map(p=>new T.Vector3(p[0],p[1],p[2]||0)),o=new T.LineSegments(new T.BufferGeometry().setFromPoints(v),ln(c));group.add(o);return o;}
 function border(r,z,c){if(!validRing(r))return null;return lines(r.flatMap((p,i)=>[[p[0],p[1],z],[r[(i+1)%r.length][0],r[(i+1)%r.length][1],z]]),c);}
 function wallDetails(o){
  if(!o.windows||!o.project||!Number.isSafeInteger(o.floors)||o.floors<1||o.floors>120||o.ring.length!==4)return;
  const count=Math.min(120,o.floors),floorH=o.height/count,p=[],colors=[],night=[],nightC=[];
  const winding=o.ring.reduce((s,v,i)=>s+v[0]*o.ring[(i+1)%4][1]-o.ring[(i+1)%4][0]*v[1],0)>=0?1:-1;
  function quad(A,B,z0,z1,col,lit=false){const P=lit?night:p,C=lit?nightC:colors,color=new T.Color(col);for(const q of [[A[0],A[1],z0],[B[0],B[1],z0],[B[0],B[1],z1],[A[0],A[1],z0],[B[0],B[1],z1],[A[0],A[1],z1]]){P.push(...q);C.push(color.r,color.g,color.b);}}
  for(let f=0;f<4;f++){const a=o.ring[f],b=o.ring[(f+1)%4],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.2)continue;const dx=(b[0]-a[0])/len,dy=(b[1]-a[1])/len,nx=dy*winding,ny=-dx*winding,at=(t,off)=>[a[0]+t*dx+nx*off,a[1]+t*dy+ny*off],columns=Math.min(16,Math.max(1,Math.floor(len/3.3)));
    for(let j=0;j<count;j++){const z=j*floorH,defaultRow=o.rows?.[f]?.[j],bands=o.bands?.[f]?.[j]||[{...defaultRow,start:0,end:1}];
      for(const row of bands){const l=row.start*len,r=row.end*len,span=r-l,body=row.color||o.body,glass=row.glass||o.glass;
       if(span<=0)continue;const bandAt=(u,off)=>at(l+span*u,off);
       quad(at(l,.026),at(r,.026),z+.025,z+floorH-.03,j===0&&!row.color?o.accent:body);
       // Fine graphite slab joints and slender cornice edges, inside each existing floor.
       const joint=Math.min(.09,floorH*.025),jcol=new T.Color(body).multiplyScalar(j===0?.73:.88);
       if(j>0)quad(at(l,.069),at(r,.069),z+.01,z+joint,jcol);
       if(!row.color&&count<=60){
        const edgeTrim=Math.min(.22,span*.035);if(edgeTrim>.025){
         quad(at(l,.047),at(l+edgeTrim,.047),z+.05,z+floorH-.05,o.accent);
        }
       }
       // Original shallow graphic joints, colour variation and cassette grids. No actual cladding dimensions/quantities.
       if(row.material&&count<=40&&span>=1.15){const marks=root.Facade798?.finishMarks(row.material)||[];for(const [u0,u1,v0,v1,factor] of marks){
        const shade=new T.Color(body).multiplyScalar(factor);quad(bandAt(u0,.041),bandAt(u1,.041),z+floorH*v0,z+floorH*v1,shade);}}
       if(row.pattern==='blank')continue;
       const n=Math.max(1,Math.min(columns,Math.round(columns*span/len)));
       // Visual bays only, aligned between windows and within finish bands.
       for(const bay of facadeDivisions(span,n)){
        const axis=l+bay;
        quad(at(axis-.16,.052),at(axis+.16,.052),z,z+floorH,o.accent);
        quad(at(axis-.04,.055),at(axis+.04,.055),z,z+floorH,glass);
       }
       for(let k=0;k<n;k++){const mid=l+(k+.5)*span/n,half=Math.min(.95,span/n*.27),low=j===0?.19:.25,high=j===0?.81:.78;
        const z0=z+floorH*low,z1=z+floorH*high,frameW=Math.min(.075,half*.12),frameH=Math.min(.075,(z1-z0)*.10);
        const surround=new T.Color(o.accent).multiplyScalar(.82);
        // Dark recess plus inset glazed panels, reflective upper band, warm deterministic evening windows.
        quad(at(mid-half,.060),at(mid+half,.060),z0,z1,surround);
        if(half>frameW&&z1-z0>frameH*2){
          const variation=.87+((j*11+k*5+f*3)%7)*.035,glassCol=new T.Color(glass).multiplyScalar(variation);
          const L=mid-half+frameW,U=mid+half-frameW,Btm=z0+frameH,Top=z1-frameH;
          quad(at(L,.073),at(U,.073),Btm,Top,glassCol);
          quad(at(L,.075),at(U,.075),Top-(Top-Btm)*.22,Top,new T.Color(glassCol).lerp(new T.Color('#a9c5d5'),.36));
          const litWindow=((j+f*7+k*3)%5<=1);
          if(litWindow)quad(at(L,.080),at(U,.080),Btm,Top,0xf5c88c,true);
          const split=Math.min(.032,half*.05);
          quad(at(mid-split,.087),at(mid+split,.087),Btm,Top,surround);
          if(j===0)quad(at(L,.086),at(U,.086),Btm+(Top-Btm)*.72,Btm+(Top-Btm)*.72+frameH*.55,surround);
          const sillH=Math.min(.07,floorH*.025);
          quad(at(mid-half,.071),at(mid+half,.071),z0-sillH,z0,new T.Color(body).multiplyScalar(.92));
        }
       }
      }
    }
  }
  function mesh(pos,col,emissive){if(!pos.length)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();let m=mats.get(emissive?'lit':'facade');if(!m){m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.78,emissive:emissive?0xdab478:0x000000,emissiveIntensity:emissive?.55:0});mats.set(emissive?'lit':'facade',m);}const item=new T.Mesh(g,m);item.userData.id=o.id;item.userData.layer='building';group.add(item);if(emissive){item.visible=false;nightOnly.push(item);}}
  mesh(p,colors,false);mesh(night,nightC,true);
 }
 function roofFinish(o,next){
  if(!o.project||next.preset==='model')return;
  const r=roofInset(o.ring);if(!r)return;
  // Same physical Z, depth offset only to keep the coplanar finish stable
  // under orbit and zoom. This mesh cannot be picked as another building.
  const tone=next.preset==='light'?'#d4d7d4':'#a9aca5';
  const mesh=new T.Mesh(new T.ShapeGeometry(shape(r)),mat(tone,'roof-finish',{emissiveIntensity:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  mesh.position.z=o.height;mesh.receiveShadow=true;mesh.userData.layer='building';group.add(mesh);
 }
 function roofRim(o){
  if(!o.project||!validRing(o.ring)||!finite(o.height)||o.height<=1)return;
  // Parapet representation is a thin edge band contained within the existing height; no roof area or volume added.
  const points=[];for(let i=0;i<o.ring.length;i++){
   const a=o.ring[i],b=o.ring[(i+1)%o.ring.length],z=o.height-.05;
   points.push([a[0],a[1],z],[b[0],b[1],z],[a[0],a[1],z-.22],[b[0],b[1],z-.22]);
  }
  const line=lines(points,'#797c77');if(line)line.userData.layer='building';
 }
 function trees(trees){if(!trees.length)return;
 const trunk=new T.InstancedMesh(new T.CylinderGeometry(.13,.21,2.4,8),mat('#77685b'),trees.length);
 const crown=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),mat('#779b60'),trees.length);
 const crown2=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),mat('#8bad6f'),trees.length);
 const crown3=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),mat('#628854'),trees.length);
 const dummy=new T.Object3D(),color=new T.Color();let i=0;
 for(const t of trees){
  dummy.position.set(t.x,t.y,1.2);dummy.rotation.set(Math.PI/2,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();trunk.setMatrixAt(i,dummy.matrix);
  dummy.position.set(t.x,t.y,t.height*.60);dummy.rotation.set(.1,i*.22,i*.91);dummy.scale.set(t.r*.78,t.r*.78,t.height*.38);dummy.updateMatrix();crown.setMatrixAt(i,dummy.matrix);
  color.setHSL(.26+Math.sin(i*12.7)*.028,.24+Math.cos(i*8.3)*.06,.53+Math.sin(i*17.1)*.06);crown.setColorAt(i,color);
  dummy.position.set(t.x+t.r*.23,t.y+t.r*.10,t.height*.81);dummy.rotation.set(.1,i*.2,i*.17);dummy.scale.set(t.r*.50,t.r*.50,t.height*.19);dummy.updateMatrix();crown2.setMatrixAt(i,dummy.matrix);
  dummy.position.set(t.x-t.r*.22,t.y-t.r*.12,t.height*.56);dummy.rotation.set(.4,i*.31,i*.16);dummy.scale.set(t.r*.49,t.r*.49,t.height*.27);dummy.updateMatrix();crown3.setMatrixAt(i,dummy.matrix);i++;
 }
 for(const o of [trunk,crown,crown2,crown3]){o.castShadow=true;o.receiveShadow=true;o.userData.layer='green';group.add(o);}
 }
 function setModel(next){
  drop();model=next;const w=next.world,b=next.area,s=Math.max(b.size,next.maxH),m=s*.45;
  surface([[b.loX-m,b.loY-m],[b.hiX+m,b.loY-m],[b.hiX+m,b.hiY+m],[b.loX-m,b.hiY+m]],-.09,'#e1e4dc');
  // Site boundary is an accent, not an additional buildable surface.
  const paint=(o,z,col)=>{const marks=surfaceMarks(o);const m=lines(marks.flatMap(segment=>segment.map(p=>[p[0],p[1],z])),col);if(m)m.userData.layer=o.kind;};
  const tag=(mesh,o,layer,pick=true)=>{if(mesh&&o?.id){mesh.userData.id=String(o.id);mesh.userData.layer=layer;if(pick)analyticMeshes.push(mesh);}return mesh;};
  for(const [i,g] of w.green.entries())tag(surface(g.ring,.025,['#a0b38b','#a5b88f','#a8be95'][i%3]),g,'green');
  for(const o of w.road){if(o.ring){tag(surface(o.ring,.045,o.kind==='mgn'?'#698a9b':o.kind==='parking'?'#8c9495':o.kind==='path'?'#d9d2c2':'#929a99'),o,o.kind);if(o.kind==='parking'||o.kind==='mgn'||o.kind==='path')tag(border(o.ring,.065,o.kind==='path'?'#bdb4a1':'#ece9e1'),o,o.kind,false);paint(o,.071,o.kind==='path'?'#fffcf0':'#e7e9e4');}else if(o.line?.length>1){for(let i=1;i<o.line.length;i++){const a=o.line[i-1],z=o.line[i],len=Math.hypot(z[0]-a[0],z[1]-a[1]);if(!len)continue;const dx=-(z[1]-a[1])*2/len,dy=(z[0]-a[0])*2/len;surface([[a[0]+dx,a[1]+dy],[z[0]+dx,z[1]+dy],[z[0]-dx,z[1]-dy],[a[0]-dx,a[1]-dy]],.04,'#a8aeaa');}}}
  for(const o of w.other){if(o.kind==='yard')tag(border(o.ring,.06,'#78946f'),o,'yard',false);else {tag(surface(o.ring,.07,o.kind==='sport'?'#79a4a2':o.kind==='kids'?'#caad82':'#cec4ad'),o,o.kind);tag(border(o.ring,.09,'#e3dfd3'),o,o.kind,false);paint(o,.096,o.kind==='sport'?'#e7e9e4':'#e5dfd3');}}
  for(const z of w.zones||[]){for(const poly of z.polys||[]){if(!validRing(poly[0]))continue;const sh=shape(poly[0]);for(const r of poly.slice(1)){if(!validRing(r))continue;const h=new T.Path();r.forEach((p,i)=>i?h.lineTo(p[0],p[1]):h.moveTo(p[0],p[1]));h.closePath();sh.holes.push(h);}const mesh=new T.Mesh(new T.ShapeGeometry(sh),mat(z.color||'#c68b38','zone',{transparent:true,opacity:.38,depthWrite:false}));mesh.position.z=.19;mesh.userData.id='zone:'+z.id;group.add(mesh);zoneMeshes.push({mesh,proposed:!!z.proposed,pick:true});for(const r of poly){const line=border(r,.21,z.color||'#c68b38');if(line)zoneMeshes.push({mesh:line,proposed:!!z.proposed,pick:false});}}}
  for(const c of w.connections||[]){const mesh=new T.Mesh(new T.CircleGeometry(.65,20),mat('#277787','connection'));mesh.position.set(c.point[0],c.point[1],.25);group.add(mesh);tag(mesh,c,'connections');}
  for(const r of w.parcel){const line=border(r,.12,'#b44b47');if(line)parcelBorders.push(line);}
  for(const o of w.building){if(!validRing(o.ring)||!finite(o.height)||o.height<=0)continue;const base=mat(o.body||'#c8ccca');const geom=new T.ExtrudeGeometry(shape(o.ring),{depth:o.height,bevelEnabled:false,steps:1});const roof=mat(o.project?'#dad7cd':'#ced0ce','roof');const body=new T.Mesh(geom,[roof,base]);body.castShadow=true;body.receiveShadow=true;body.userData.id=o.project?String(o.id||''):'';group.add(body);const edge=new T.LineSegments(new T.EdgesGeometry(geom,22),ln(o.project?'#b8bdb9':'#bfc4c1'));group.add(edge);if(o.project){body.userData.layer='building';edge.userData.layer='building';}
    if(o.project){selectables.push({mesh:body,edge,id:body.userData.id,normal:edge.material,selected:ln('#b72d34')});wallDetails(o);roofRim(o);roofFinish(o,next);if(!o.windows&&Number.isSafeInteger(o.floors)&&o.floors>1&&o.floors<=120){const points=[];for(let f=1;f<Math.min(120,o.floors);f++)for(let i=0;i<o.ring.length;i++){const a=o.ring[i],b=o.ring[(i+1)%o.ring.length],z=o.height*f/o.floors;points.push([a[0],a[1],z],[b[0],b[1],z]);}const line=lines(points,'#c7c8c0');if(line)line.userData.layer='building';}}
  }
  trees(next.trees);const {cx,cy}=next.frame;sun.position.set(cx-s*.72,cy-s*.8,s*1.35);sun.target.position.set(cx,cy,0);fill.position.set(cx+s*.9,cy+s*.5,s*.8);fill.target.position.set(cx,cy,0);const shadowExtent=Math.max(next.frame.size,next.maxH*1.6)*1.1;sun.shadow.camera.left=-shadowExtent;sun.shadow.camera.right=shadowExtent;sun.shadow.camera.top=shadowExtent;sun.shadow.camera.bottom=-shadowExtent;sun.shadow.camera.near=.1;sun.shadow.camera.far=s*4;sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;
 }
 function light(theme){
  if(lastLight===theme)return;const evening=theme==='evening';lastLight=theme;scene.background=new T.Color(evening?'#29354a':'#dce4e4');scene.fog=new T.Fog(evening?0x29354a:0xdce4e4,Math.max(200,model?.area?.size*2.7||100),Math.max(500,model?.area?.size*5.5||300));sky.color.set(evening?'#9db5e6':'#fffdf4');sky.groundColor.set(evening?'#525e77':'#a3a99b');sky.intensity=evening?1.1:1.7;sun.color.set(evening?'#e7aa81':'#fff0d7');sun.intensity=evening?1.0:3.1;fill.color.set(evening?'#a9bbee':'#e4f0ff');fill.intensity=evening?.85:.55;renderer.toneMappingExposure=evening?1.0:1.05;for(const o of nightOnly)o.visible=evening;renderer.shadowMap.needsUpdate=true;
 }
 const fit=(m,width=1,height=1)=>({target:[m.frame.cx,m.frame.cy,m.maxH*.18],distance:Math.max(m.frame.size,m.maxH*1.8)*1.6*Math.max(1,height/width),yaw:-.82,pitch:.76});
 function draw(cam,width,height,{theme='day',selected='',boundary=true,zones=true,proposedZones=true,connections=true,placedLayers={}}={}){
  if(disposed||lost||!model||!finite(width)||!finite(height)||width<2||height<2)return false;const dpr=Math.min(1.75,root.devicePixelRatio||1),s=width+'x'+height+'x'+dpr;if(viewport!==s){renderer.setPixelRatio(dpr);renderer.setSize(width,height,false);viewport=s;}
  light(theme);for(const line of parcelBorders)line.visible=boundary;for(const z of zoneMeshes)z.mesh.visible=z.proposed?proposedZones:zones;for(const o of group.children){const k=o.userData.layer;if(k)o.visible=(k==='connections'?connections:placedLayers[k]!==false)&&(!nightOnly.includes(o)||theme==='evening');}if(lastSelection!==selected){for(const b of selectables)b.edge.material=b.id===selected?b.selected:b.normal;lastSelection=selected;}const d=cam.distance,c=Math.cos(cam.pitch),t=cam.target;camera.aspect=width/height;camera.near=Math.max(.08,d*.006);camera.far=Math.max(100,model.area.size*10,d*8);camera.position.set(t[0]+d*Math.cos(cam.yaw)*c,t[1]+d*Math.sin(cam.yaw)*c,finite(cam.eyeLevel)?cam.eyeLevel:t[2]+d*Math.sin(cam.pitch));camera.lookAt(...t);camera.updateProjectionMatrix();renderer.render(scene,camera);return true;
 }
 function pick(x,y){if(disposed||lost)return '';const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return '';ray.setFromCamera(new T.Vector2((x-b.left)/b.width*2-1,-((y-b.top)/b.height)*2+1),camera);return ray.intersectObjects([...selectables.filter(o=>o.mesh.visible).map(o=>o.mesh),...analyticMeshes.filter(o=>o.visible),...zoneMeshes.filter(z=>z.pick&&z.mesh.visible).map(z=>z.mesh)],false)[0]?.object.userData.id||'';}
 function loss(e){e.preventDefault();lost=true;}canvas.addEventListener('webglcontextlost',loss,false);
 return Object.freeze({setModel,draw,pick,fit,dispose(){if(disposed)return;disposed=true;drop();canvas.removeEventListener('webglcontextlost',loss);renderer.dispose();renderer.forceContextLoss();},get lost(){return lost;}});
}
const api=Object.freeze({palettes,inside,bounds,treeLocations,roofInset,surfaceMarks,facadeDivisions,streetCamera,prepare,create});if(typeof module==='object')module.exports=api;else root.Presentation820Renderer=api;
})(globalThis);
