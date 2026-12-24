/* Optional local imported-model presentation. No calculator coordinates/state. */
import * as THREE from './vendor/three-0.180.0/three.module.min.js';
import {GLTFLoader} from './vendor/three-0.180.0/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from './vendor/three-0.180.0/addons/loaders/DRACOLoader.js';
import {OrbitControls} from './vendor/three-0.180.0/addons/controls/OrbitControls.js';
const decoderPath=new URL('./vendor/three-0.180.0/addons/draco/',import.meta.url).href;
const decoderURLs=new Set(['draco_wasm_wrapper.js','draco_decoder.wasm','draco_decoder.js'].map(x=>new URL(x,decoderPath).href));
function noExternalManager(){const m=new THREE.LoadingManager();m.setURLModifier(value=>{
 // A validated GLB contains no URI field. GLTFLoader itself creates blob URLs
 // for embedded raster image bufferViews; decoder URLs are exact vendored files.
 if(typeof value==='string'&&value.startsWith('blob:'))return value;
 const url=new URL(value,import.meta.url).href;if(decoderURLs.has(url))return url;
 throw Error('Внешняя загрузка ресурсов модели запрещена.');
});return m;}
function disposeModel(scenes){const geometries=new Set(),mats=new Set(),textures=new Set(),bitmaps=new Set();for(const scene of scenes||[])scene?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const mat of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){mats.add(mat);for(const value of Object.values(mat))if(value?.isTexture)textures.add(value);}});for(const t of textures){if(t.source?.data?.close)bitmaps.add(t.source.data);t.dispose();}for(const m of mats)m.dispose();for(const g of geometries)g.dispose();for(const b of bitmaps){try{b.close();}catch(_){}}}
function actualGuard(scene,limits){let vertices=0,triangles=0,meshCount=0;const checked=new Set();scene.traverse(obj=>{if(!obj.isMesh)return;meshCount++;const g=obj.geometry,p=g?.attributes?.position;if(!p||p.itemSize!==3||!Number.isSafeInteger(p.count)||p.count<1)throw Error('Некорректная геометрия после декодирования.');vertices+=p.count;const n=g.index?.count??p.count;if(!Number.isSafeInteger(n)||n%3!==0||n<3)throw Error('Некорректные индексы после декодирования.');triangles+=n/3;if(vertices>limits.vertices||triangles>limits.triangles||meshCount>limits.primitives)throw Error('Превышен бюджет фактической распакованной геометрии.');if(!checked.has(g)){
 checked.add(g);for(let i=0;i<p.count;i++)if(!Number.isFinite(p.getX(i))||!Number.isFinite(p.getY(i))||!Number.isFinite(p.getZ(i)))throw Error('Модель содержит неконечные координаты.');
 if(g.index)for(let i=0;i<n;i++){const ix=g.index.getX(i);if(!Number.isSafeInteger(ix)||ix<0||ix>=p.count)throw Error('Индекс вне фактического диапазона меша.');}
 }});if(!meshCount)throw Error('Активная сцена не содержит мешей.');return {vertices,triangles};}
export async function createLocalModelViewer(host,input,{signal,onError}={}){
 if(!host||!globalThis.LocalModel811)throw Error('Модуль локальной модели не загружен.');
 // The public demo is deliberately disabled even for direct programmatic calls.
 if(document.querySelector('meta[name="ng-public-demo"][content="true"]'))throw Error('Загрузка локальной модели отключена в открытой демоверсии.');
 if(signal?.aborted)throw Error('Загрузка отменена.');
 const validated=globalThis.LocalModel811.validateGLB(input),limits=globalThis.LocalModel811.limits;
 let dead=false,renderer=null,controls=null,observer=null,draco=null,scenes=[],timer=0,abortListener=null,renderScene=null,camera=null,radius=1,spin=false,night=false;let lateGltf=null;
 const error=message=>{if(!dead)onError?.(message)};
 const resize=()=>{if(dead||!renderer)return;const w=Math.max(2,Math.round(host.clientWidth)),h=Math.max(2,Math.round(host.clientHeight));renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(3000000/(w*h))));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();render();};
 const render=()=>{if(!dead&&renderer&&renderScene)renderer.render(renderScene,camera);};
 const setSpin=value=>{spin=!!value;if(dead||!controls)return;controls.autoRotate=spin&&!document.hidden;renderer.setAnimationLoop(controls.autoRotate?()=>{if(dead)return;controls.update();render();}:null);render();};
 const visibility=()=>setSpin(spin);
 const dispose=()=>{if(dead)return;dead=true;clearTimeout(timer);signal?.removeEventListener('abort',abortListener);document.removeEventListener('visibilitychange',visibility);observer?.disconnect();if(renderer){renderer.setAnimationLoop(null);renderer.domElement.removeEventListener('webglcontextlost',contextLost);}controls?.dispose();disposeModel(scenes);scenes=[];draco?.dispose();draco=null;if(renderer){renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}renderer=null;renderScene=null;camera=null;};
 const contextLost=e=>{e.preventDefault();error('WebGL-контекст потерян. Закройте просмотр или откройте более лёгкую модель.');dispose();};
 try{
  // Renderability is tested before expensive decompression.
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'default'});}catch(_){throw Error('WebGL 2 недоступен. Файл проверен, но интерактивный просмотр невозможен в этом браузере.');}
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;renderer.domElement.className='lm811canvas';renderer.domElement.setAttribute('aria-label','Локальная 3D-модель, не связанная с ТЭП');renderer.domElement.addEventListener('webglcontextlost',contextLost);host.append(renderer.domElement);
  renderScene=new THREE.Scene();renderScene.background=new THREE.Color(0xe4e9e9);camera=new THREE.PerspectiveCamera(42,1,.1,10000);
  controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.enablePan=true;controls.autoRotateSpeed=.6;controls.maxPolarAngle=Math.PI*.95;controls.addEventListener('change',render);
  const hemi=new THREE.HemisphereLight(0xf1f6ff,0x9ca3a1,2.1),sun=new THREE.DirectionalLight(0xfff1de,2.4),fill=new THREE.DirectionalLight(0xc9dcff,.7);sun.position.set(6,10,5);fill.position.set(-5,3,-4);renderScene.add(hemi,sun,fill);
  const manager=noExternalManager(),loader=new GLTFLoader(manager);if(validated.meta.draco){draco=new DRACOLoader(manager);draco.setDecoderPath(decoderPath);draco.setWorkerLimit(2);draco.setDecoderConfig({type:typeof WebAssembly==='object'?'wasm':'js'});loader.setDRACOLoader(draco);}
  const gltf=await new Promise((resolve,reject)=>{
   let settled=false;const fail=e=>{if(settled)return;settled=true;reject(e instanceof Error?e:Error('Ошибка локального декодирования GLB.'));};
   abortListener=()=>{fail(Error('Загрузка отменена.'));dispose();};signal?.addEventListener('abort',abortListener,{once:true});if(signal?.aborted){abortListener();return;}
   timer=setTimeout(()=>{fail(Error('Декодирование превышает 60 секунд. Попробуйте уменьшить модель.'));dispose();},60000);
   loader.parse(validated.buffer,'',g=>{if(settled||dead){disposeModel(g.scenes||[g.scene]);return;}settled=true;lateGltf=g;resolve(g)},fail);
  });
  clearTimeout(timer);signal?.removeEventListener('abort',abortListener);abortListener=()=>dispose();signal?.addEventListener('abort',abortListener,{once:true});if(signal?.aborted){disposeModel(gltf.scenes||[gltf.scene]);lateGltf=null;throw Error('Загрузка отменена.');}if(dead){disposeModel(gltf.scenes||[gltf.scene]);lateGltf=null;throw Error('Загрузка отменена.');}
  scenes=gltf.scenes||[gltf.scene];lateGltf=null;draco?.dispose();draco=null;actualGuard(gltf.scene,limits);
  const bbox=new THREE.Box3().setFromObject(gltf.scene),center=bbox.getCenter(new THREE.Vector3()),size=bbox.getSize(new THREE.Vector3());radius=size.length()/2;if(![center.x,center.y,center.z,radius].every(Number.isFinite)||radius<1e-8||radius>1e8)throw Error('Габариты модели вне диапазона просмотра.');
  // A display-only centre offset. No assumption of coordinates, orientation or
  // correspondence to a cadastral parcel; the model is never attached to TEP.
  const group=new THREE.Group();group.position.copy(center).multiplyScalar(-1);group.add(gltf.scene);renderScene.add(group);
  const fit=(top=false)=>{if(dead)return;controls.target.set(0,0,0);controls.minDistance=Math.max(radius*.025,1e-8);controls.maxDistance=radius*30;camera.near=Math.max(radius*.0003,1e-9);camera.far=radius*50;camera.position.copy(top?new THREE.Vector3(0,1,.002):new THREE.Vector3(1,.8,1.2)).normalize().multiplyScalar(radius*3.2);camera.updateProjectionMatrix();controls.update();render();};
  const setNight=value=>{night=!!value;if(dead)return;renderScene.background.set(night?0x18263b:0xe4e9e9);hemi.color.set(night?0x8eacd8:0xf1f6ff);hemi.intensity=night?.55:2.1;sun.color.set(night?0xc6d7f0:0xfff1de);sun.intensity=night?.35:2.4;fill.intensity=night?.2:.7;renderer.toneMappingExposure=night?.85:1;render();};
  if(typeof ResizeObserver==='function'){observer=new ResizeObserver(resize);observer.observe(host);}document.addEventListener('visibilitychange',visibility);resize();fit();
  return {destroy:dispose,fit,setSpin,setNight,get spinning(){return spin},get night(){return night}};
 }catch(e){if(lateGltf){disposeModel(lateGltf.scenes||[lateGltf.scene]);lateGltf=null;}dispose();throw e;}
}
