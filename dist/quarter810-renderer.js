/* Three.js r180 optional renderer. Local module only, same trusted visual world as Canvas.
   It does not import map tiles, calculate TEP, or modify any geometry. */
(function(root){'use strict';
const finite=x=>typeof x==='number'&&Number.isFinite(x),validRing=r=>Array.isArray(r)&&r.length>=3&&r.every(p=>Array.isArray(p)&&finite(p[0])&&finite(p[1]));
let pending;
function load(){return pending||(pending=import('./vendor/three-0.180.0/three.module.min.js').catch(e=>{pending=null;throw e;}));}
function allPoints(w){return [...w.building,...w.road,...w.green,...w.other].flatMap(o=>o.ring||o.line||[]).concat(w.parcel.flat(),(w.zones||[]).flatMap(z=>(z.polys||[]).flat(2))).filter(p=>Array.isArray(p)&&finite(p[0])&&finite(p[1]));}
function dimensions(w){const points=allPoints(w);let loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity;for(const p of points){loX=Math.min(loX,p[0]);hiX=Math.max(hiX,p[0]);loY=Math.min(loY,p[1]);hiY=Math.max(hiY,p[1]);}if(!finite(loX)){loX=loY=-50;hiX=hiY=50;}return {loX,hiX,loY,hiY,size:Math.max(30,hiX-loX,hiY-loY,...w.building.map(o=>finite(o.height)?o.height:0)),center:[(loX+hiX)/2,(loY+hiY)/2]};}
function create(T,canvas){
 if(!T||T.REVISION!=='180')throw Error('Непроверенная версия 3D-модуля');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'low-power'});renderer.setClearColor(0xe9eff0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=false;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),group=new T.Group();scene.add(group);scene.add(new T.HemisphereLight(0xffffff,0x899093,2.1));const sun=new T.DirectionalLight(0xffffff,2.4);scene.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00015;sun.shadow.normalBias=.25;
 const orth=new T.OrthographicCamera(-1,1,1,-1,.1,10000),persp=new T.PerspectiveCamera(42,1,.1,10000);orth.up.set(0,0,1);persp.up.set(0,0,1);let camera=persp,last=null,lost=false,disposed=false,cached=[],base=dimensions({building:[],road:[],green:[],other:[],parcel:[]}),lastSelection='',previousSize='',lastDpr=0;const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,0,1),0);
 const mats=new Map(),std=(c,transparent=false)=>{const k=c+'|'+transparent;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,roughness:.88,metalness:0,side:T.DoubleSide,transparent,opacity:transparent?.44:1}));return mats.get(k);};
 const ln=(c)=>{const k='line|'+c;if(!mats.has(k))mats.set(k,new T.LineBasicMaterial({color:c,depthTest:true}));return mats.get(k);};
 const shape=r=>{const s=new T.Shape();r.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));s.closePath();return s;};
 function add(o,category){o.userData.kind=category;group.add(o);return o;}
 const segments=(points,c,category)=>{if(!points.length)return null;const p=points.map(v=>new T.Vector3(v[0],v[1],v[2]||0));return add(new T.LineSegments(new T.BufferGeometry().setFromPoints(p),ln(c)),category);};
 const border=(r,z,c,k)=>{if(!validRing(r))return;const p=r.flatMap((a,i)=>[[a[0],a[1],z],[r[(i+1)%r.length][0],r[(i+1)%r.length][1],z]]);return segments(p,c,k);};
 const ground=(r,z,c,k)=>{if(!validRing(r))return;const b=new T.Mesh(new T.ShapeGeometry(shape(r)),std(c));b.position.z=z;b.receiveShadow=true;return add(b,k);};
 function dropWorld(){group.traverse(o=>{if(o.geometry)o.geometry.dispose();});group.clear();for(const m of mats.values())m.dispose();mats.clear();cached=[];lastSelection='';}
 function resetWorld(w){dropWorld();base=dimensions(w);const {loX,hiX,loY,hiY,size,center}=base,margin=size*.25;
  ground([[loX-margin,loY-margin],[hiX+margin,loY-margin],[hiX+margin,hiY+margin],[loX-margin,hiY+margin]],-.04,0xe9e9e3,'ground');
  sun.position.set(center[0]-size*.65,center[1]-size*.7,size*1.35);sun.target.position.set(center[0],center[1],0);sun.shadow.camera.left=-size;sun.shadow.camera.right=size;sun.shadow.camera.top=size;sun.shadow.camera.bottom=-size;sun.shadow.camera.near=.1;sun.shadow.camera.far=size*4;sun.shadow.camera.updateProjectionMatrix();sun.shadow.needsUpdate=true;
  const tag=(mesh,o)=>{if(mesh&&o?.id)mesh.userData.id=String(o.id);return mesh;};
  for(const g of w.green)tag(ground(g.ring,.025,0xb7d2ab,'green'),g);
  for(const o of w.road){if(o.ring)tag(ground(o.ring,.055,o.kind==='street'?0xc9cdcd:o.kind==='parking'||o.kind==='mgn'?0xaab8c3:0xb8bec3,'road'),o);else if(o.line?.length>1){const points=[];for(let i=1;i<o.line.length;i++){const a=o.line[i-1],b=o.line[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!len)continue;const width=2.2,dx=-(b[1]-a[1])*width/len,dy=(b[0]-a[0])*width/len;ground([[a[0]+dx,a[1]+dy],[b[0]+dx,b[1]+dy],[b[0]-dx,b[1]-dy],[a[0]-dx,a[1]-dy]],.04,0xcbcecc,'road');}}}
  for(const o of w.other){if(o.kind==='yard')border(o.ring,.09,0x5c9d71,'other');else tag(ground(o.ring,.075,o.kind==='kids'?0xdabf84:o.kind==='sport'?0x93bac5:0xd9ccb1,'other'),o);}
  for(const z of w.zones||[]){const category=z.proposed?'proposedZones':'zones';for(const poly of z.polys||[]){if(!validRing(poly[0]))continue;const sh=shape(poly[0]);for(const r of poly.slice(1)){if(!validRing(r))continue;const hole=new T.Path();r.forEach((p,i)=>i?hole.lineTo(p[0],p[1]):hole.moveTo(p[0],p[1]));hole.closePath();sh.holes.push(hole);}const mesh=new T.Mesh(new T.ShapeGeometry(sh),std(z.color||'#c68b38',true));mesh.position.z=.19;mesh.userData.id='zone:'+z.id;add(mesh,category);for(const r of poly)border(r,.21,z.color||'#c68b38',category);}}
  for(const c of w.connections||[]){const mesh=new T.Mesh(new T.CircleGeometry(.65,20),std('#277787'));mesh.position.set(c.point[0],c.point[1],.25);tag(add(mesh,'connections'),c);}
  for(const r of w.parcel)border(r,.14,0xb72d34,'parcel');
  for(const o of w.building){if(!validRing(o.ring)||!finite(o.height)||o.height<=0)continue;const c=o.color||'#c5c9ca',kind=o.project?'project':'neighbors',body=new T.Mesh(new T.ExtrudeGeometry(shape(o.ring),{depth:o.height,bevelEnabled:false,steps:1}),std(c));body.castShadow=!!o.project;body.receiveShadow=true;body.userData.id=o.project?String(o.id||''):'';add(body,kind);const perimeter=new T.LineSegments(new T.EdgesGeometry(body.geometry,20),ln(o.project?0x9ba0a1:0xb3b6b5));add(perimeter,kind);cached.push({mesh:body,normal:std(c),selected:std('#f5dfad'),edge:perimeter,edgeNormal:perimeter.material,edgeSelected:ln(0xb72d34),id:body.userData.id});
   const count=Number.isSafeInteger(o.floors)&&o.floors>0?Math.min(o.floors,120):0,points=[];if(o.project&&count>1)for(let f=1;f<count;f++){const z=o.height*f/count;for(let i=0;i<o.ring.length;i++){const a=o.ring[i],b=o.ring[(i+1)%o.ring.length];points.push([a[0],a[1],z],[b[0],b[1],z]);}}segments(points,0xb1b5b4,kind);
   // Optional facade rows are visual annotations provided by Facade798, not structural openings.
   if(o.project&&o.facadeRows&&count&&o.ring.length===4){const pos=[],colors=[];const quad=(a,b,z0,z1,col)=>{const ca=new T.Color(col);for(const q of [[a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1],[a[0],a[1],z0],[b[0],b[1],z1],[a[0],a[1],z1]]){pos.push(...q);colors.push(ca.r,ca.g,ca.b);}};const winding=o.ring.reduce((s,p,i)=>s+p[0]*o.ring[(i+1)%4][1]-o.ring[(i+1)%4][0]*p[1],0)>=0?1:-1;for(let fi=0;fi<4;fi++){const a=o.ring[fi],b=o.ring[(fi+1)%4],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<=0)continue;const dx=(b[0]-a[0])/len,dy=(b[1]-a[1])/len,nx=dy*winding,ny=-dx*winding,fh=o.height/count;
    const at=(d,offset)=>[a[0]+d*dx+offset*nx,a[1]+d*dy+offset*ny];for(let j=0;j<count;j++){const z=j*fh,bands=o.facadeBands?.[fi]?.[j]||[{...o.facadeRows[fi]?.[j],start:0,end:1}];for(const row of bands){const l=row.start*len,r=row.end*len,span=r-l,body=row.color||c;if(span<=0)continue;const bandAt=(u,off)=>at(l+span*u,off);quad(at(l,.026),at(r,.026),z+.025,z+fh-.025,body);if(row.material&&count<=40&&span>=1.15){for(const [u0,u1,v0,v1,factor] of root.Facade798?.finishMarks(row.material)||[]){quad(bandAt(u0,.037),bandAt(u1,.037),z+fh*v0,z+fh*v1,new T.Color(body).multiplyScalar(factor));}}if(row.pattern&&row.pattern!=='blank'){const n=Math.min(8,Math.max(1,Math.floor(span/3.5)));for(let k=0;k<n;k++){const mid=l+(k+.5)*span/n,half=Math.min(.75,span/n*.3);quad(at(mid-half,.048),at(mid+half,.048),z+fh*.28,z+fh*.76,row.glass||'#6d8294');}}}}}

    if(pos.length){const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals();let mat=mats.get('facade');if(!mat){mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.87});mats.set('facade',mat);}const facade=new T.Mesh(geom,mat);facade.userData.id=body.userData.id;add(facade,kind);}
   }
  }last=w;
 }
 function draw(w,cam,width,height,layers,{selected='',projection='perspective',shadows=false}={}){
  if(disposed||lost)return false;if(w!==last)resetWorld(w);const dpr=Math.min(2,root.devicePixelRatio||1),s=width+'x'+height;if(s!==previousSize||dpr!==lastDpr){renderer.setPixelRatio(dpr);renderer.setSize(width,height,false);previousSize=s;lastDpr=dpr;}
  const cp=Math.cos(cam.pitch),d=cam.distance,target=cam.target,ratio=width/height;camera=projection==='orthographic'?orth:persp;const near=Math.max(.15,d*.008),far=Math.max(base.size*12,d*8,100);camera.near=near;camera.far=far;if(camera===orth){const h=d*.82;orth.top=h/2;orth.bottom=-h/2;orth.left=-h*ratio/2;orth.right=h*ratio/2;}else persp.aspect=ratio;camera.position.set(target[0]+d*Math.cos(cam.yaw)*cp,target[1]+d*Math.sin(cam.yaw)*cp,target[2]+d*Math.sin(cam.pitch));camera.lookAt(...target);camera.updateProjectionMatrix();
  for(const o of group.children){const k=o.userData.kind;o.visible=k==='ground'||k==='other'||layers[k]!==false;}
  if(lastSelection!==selected){for(const v of cached){const on=v.id&&v.id===selected;v.mesh.material=on?v.selected:v.normal;v.edge.material=on?v.edgeSelected:v.edgeNormal;}lastSelection=selected;}
  renderer.shadowMap.enabled=!!shadows;renderer.render(scene,camera);return true;
 }
 function cast(x,y){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return false;ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,-((y-r.top)/r.height)*2+1),camera);return true;}
 function pick(x,y){if(disposed||lost||!cast(x,y))return '';const objects=group.children.filter(o=>o.visible&&o.userData.id);return ray.intersectObjects(objects,false)[0]?.object.userData.id||'';}
 function planePoint(x,y){if(disposed||lost||!cast(x,y))return null;const p=ray.ray.intersectPlane(plane,new T.Vector3());return p?[p.x,p.y]:null;}
 function loss(e){e.preventDefault();lost=true;}canvas.addEventListener('webglcontextlost',loss,false);
 return Object.freeze({draw,pick,planePoint,dispose(){if(disposed)return;disposed=true;dropWorld();canvas.removeEventListener('webglcontextlost',loss);renderer.dispose();renderer.forceContextLoss();},get lost(){return lost;}});
}
const api=Object.freeze({load,create,dimensions});if(typeof module==='object')module.exports=api;else root.Quarter810Renderer=api;
})(globalThis);
