/* An inert local GLB/known HTML importer. No DOM parsing, execution or remote I/O. */
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.LocalModel811=api})(globalThis,function(){
'use strict';
const limits=Object.freeze({glbBytes:32*1024*1024,htmlBytes:64*1024*1024,jsonBytes:8*1024*1024,nodes:4000,meshes:2000,primitives:3000,materials:512,accessors:15000,views:15000,triangles:3000000,vertices:4500000,decodedBytes:180*1024*1024,images:64,imagePixels:32*1024*1024,allImagePixels:48*1024*1024,imageSide:8192,depth:64});
const allowedExtensions=new Set(['KHR_draco_mesh_compression','KHR_materials_specular','KHR_materials_clearcoat','KHR_materials_emissive_strength','KHR_materials_unlit','KHR_materials_ior','KHR_materials_transmission','KHR_materials_volume','KHR_materials_sheen','KHR_texture_transform']);
const need=(ok,message)=>{if(!ok)throw Error(message)},obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max,index=(x,a)=>integer(x,0,a.length-1),asArray=(j,key,max,required=false)=>{const a=j[key]??[];need(Array.isArray(a)&&a.length<=max&&(!required||a.length>0),'Превышено ограничение или отсутствует '+key+'.');return a;};
function bytesOf(x){if(x instanceof ArrayBuffer)return new Uint8Array(x);if(ArrayBuffer.isView(x))return new Uint8Array(x.buffer,x.byteOffset,x.byteLength);throw Error('Нужны бинарные данные GLB.');}
function extractHtml(html){
 // Deliberately narrow known format. Never attach HTML to DOM, import its
 // scripts, inspect its gallery/TEP JSON, or resolve any URLs.
 need(typeof html==='string'&&html.length<=limits.htmlBytes,'HTML слишком велик (максимум 64 МиБ).');
 const re=/<script\s+id\s*=\s*(?:"d-glb"|'d-glb')\s+type\s*=\s*(?:"text\/plain"|'text\/plain')\s*>/gi,a=re.exec(html);
 need(a&&!re.exec(html),'HTML должен содержать один известный инертный блок d-glb.');
 const start=a.index+a[0].length,end=html.indexOf('<',start);need(end>=start&&/^<\/script\s*>/i.test(html.slice(end,end+24)),'Не завершён блок d-glb.');
 need(end-start<=Math.ceil(limits.glbBytes/3)*4+1024*1024,'Встроенный блок GLB слишком велик.');
 const b64=html.slice(start,end).replace(/[\r\n\t ]/g,'');need(b64.length>0&&b64.length%4===0&&b64.length<=Math.ceil(limits.glbBytes/3)*4&&/^[A-Za-z0-9+/]*={0,2}$/.test(b64),'Некорректный base64 в d-glb.');
 const padding=b64.endsWith('==')?2:b64.endsWith('=')?1:0,len=b64.length/4*3-padding;need(len>0&&len<=limits.glbBytes,'Размер GLB превышает 32 МиБ.');
 // Canonical base64 tails must not hide nonzero bits after padding.
 const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';if(padding===2)need((chars.indexOf(b64.at(-3))&15)===0,'Некорректное завершение base64.');if(padding===1)need((chars.indexOf(b64.at(-2))&3)===0,'Некорректное завершение base64.');
 if(typeof Buffer!=='undefined'&&typeof Buffer.from==='function'){const x=Buffer.from(b64,'base64');need(x.length===len,'Ошибка декодирования GLB.');return new Uint8Array(x);}
 const raw=atob(b64);need(raw.length===len,'Ошибка декодирования GLB.');const out=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);return out;
}
function checkTree(j){
 const stack=[[j,0]];let inspected=0;
 while(stack.length){const [x,depth]=stack.pop();need(depth<=limits.depth&&++inspected<=1000000,'JSON модели слишком сложен.');
  if(typeof x==='number')need(Number.isFinite(x)&&Math.abs(x)<=1e12,'Некорректное числовое значение в GLB.');
  else if(typeof x==='string')need(x.length<=1000000,'Текстовое поле GLB слишком велико.');
  else if(x&&typeof x==='object')for(const [k,v] of Object.entries(x)){
   need(!/^(?:uri|url|__proto__|prototype|constructor)$/i.test(k),'Внешние URI/URL и небезопасные ключи запрещены. Используйте полностью автономный GLB.');
   if(k==='extensions'){need(obj(v)&&Object.keys(v).every(e=>allowedExtensions.has(e)),'Неподдерживаемое расширение GLB.');}
   stack.push([v,depth+1]);
  }
 }
}
const components={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},nComponents={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16};
function elementSize(a){const b=components[a.componentType];if(a.type.startsWith('MAT')){const n=Math.sqrt(nComponents[a.type]);return Math.ceil(n*b/4)*4*n;}return nComponents[a.type]*b;}
function imageDimensions(b,mime){
 const u=(i)=>b[i],ascii=(a,n)=>String.fromCharCode(...b.slice(a,a+n)),v=new DataView(b.buffer,b.byteOffset,b.byteLength);let w,h;
 need(b.length>=24,'Повреждённое встроенное изображение.');
 if(mime==='image/png'){need(v.getUint32(0)===0x89504e47&&v.getUint32(4)===0x0d0a1a0a&&v.getUint32(8)===13&&ascii(12,4)==='IHDR','Некорректный PNG.');w=v.getUint32(16);h=v.getUint32(20);}
 else if(mime==='image/jpeg'){
  need(u(0)===0xff&&u(1)===0xd8,'Некорректный JPEG.');let p=2,segments=0;const sof=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
  while(p+4<=b.length&&++segments<=4096){need(u(p++)===0xff,'Некорректный заголовок JPEG.');while(p<b.length&&u(p)===0xff)p++;const marker=u(p++);if(marker===0xda||marker===0xd9)break;if(marker===1||marker>=0xd0&&marker<=0xd7)continue;need(p+2<=b.length,'Некорректный JPEG.');const n=v.getUint16(p);need(n>=2&&p+n<=b.length,'Некорректная длина JPEG.');if(sof.has(marker)){need(n>=8,'Некорректный размер JPEG.');h=v.getUint16(p+3);w=v.getUint16(p+5);break;}p+=n;}
 }else if(mime==='image/webp'){
  need(ascii(0,4)==='RIFF'&&ascii(8,4)==='WEBP','Некорректный WebP.');const kind=ascii(12,4),chunk=v.getUint32(16,true);need(chunk>0&&20+chunk<=b.length,'Некорректный WebP.');
  if(kind==='VP8X'){need(chunk>=10&&!(u(20)&2),'Анимированный WebP не поддерживается.');w=1+u(24)+256*u(25)+65536*u(26);h=1+u(27)+256*u(28)+65536*u(29);}
  else if(kind==='VP8L'){need(chunk>=5&&u(20)===0x2f,'Некорректный WebP.');const x=v.getUint32(21,true);w=1+(x&0x3fff);h=1+((x>>>14)&0x3fff);}
  else if(kind==='VP8 '){need(chunk>=10&&u(23)===0x9d&&u(24)===1&&u(25)===0x2a,'Некорректный WebP.');w=v.getUint16(26,true)&0x3fff;h=v.getUint16(28,true)&0x3fff;}
 }else throw Error('Разрешены только встроенные PNG, JPEG и WebP.');
 need(integer(w,1,limits.imageSide)&&integer(h,1,limits.imageSide)&&w*h<=limits.imagePixels,'Изображение слишком велико или формат не поддерживается.');return w*h;
}
function validateGLB(input){
 const src=bytesOf(input);need(src.byteLength>=24&&src.byteLength<=limits.glbBytes,'Размер GLB должен быть не более 32 МиБ.');
 // Own copy: later changes to the caller's bytes cannot substitute contents.
 const b=new Uint8Array(src),v=new DataView(b.buffer);need(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===b.length,'Нужен корректный бинарный glTF (.glb) версии 2.0.');
 const jlen=v.getUint32(12,true),jend=20+jlen;need(jlen>0&&jlen<=limits.jsonBytes&&jlen%4===0&&jend<=b.length&&v.getUint32(16,true)===0x4e4f534a,'Некорректный JSON-блок GLB.');
 let j;try{j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b.subarray(20,jend)));}catch(_){throw Error('Некорректный JSON модели.');}
 need(obj(j)&&j.asset?.version==='2.0'&&(!j.asset.minVersion||j.asset.minVersion==='2.0'),'Поддерживается glTF 2.0.');checkTree(j);
 const used=asArray(j,'extensionsUsed',24),required=asArray(j,'extensionsRequired',24);need([...used,...required].every(x=>allowedExtensions.has(x))&&required.every(x=>used.includes(x)),'Неподдерживаемое расширение GLB.');
 need(asArray(j,'animations',0).length===0&&asArray(j,'skins',0).length===0&&asArray(j,'cameras',0).length===0,'Допускается статическая модель без анимации, скелетов и пользовательских камер.');
 let bin=new Uint8Array(0);
 if(jend!==b.length){need(jend+8<=b.length,'Повреждённый бинарный блок GLB.');const n=v.getUint32(jend,true),p=jend+8;need(v.getUint32(jend+4,true)===0x004e4942&&n%4===0&&p+n===b.length,'Разрешены только JSON и один встроенный BIN-блок.');bin=b.subarray(p,p+n);}
 const buffers=asArray(j,'buffers',1,true),buffer=buffers[0];need(obj(buffer)&&integer(buffer.byteLength,1,bin.length)&&bin.length-buffer.byteLength<=3,'GLB должен иметь один встроенный бинарный буфер.');
 const views=asArray(j,'bufferViews',limits.views),accessors=asArray(j,'accessors',limits.accessors,true);
 for(const a of views){need(obj(a)&&a.buffer===0&&integer(a.byteOffset??0,0,buffer.byteLength)&&integer(a.byteLength,1,buffer.byteLength)&&(a.byteOffset??0)+a.byteLength<=buffer.byteLength,'Блок данных выходит за границы встроенного буфера.');if(a.byteStride!=null)need(integer(a.byteStride,4,252)&&a.byteStride%4===0,'Некорректный шаг буфера.');}
 let decodedBytes=0;
 for(const a of accessors){need(obj(a)&&Object.hasOwn(components,a.componentType)&&Object.hasOwn(nComponents,a.type)&&integer(a.count,1,9000000)&&!a.sparse,'Некорректный или неподдерживаемый accessor (sparse запрещён).');const size=elementSize(a),offset=a.byteOffset??0;decodedBytes+=size*a.count;need(decodedBytes<=limits.decodedBytes&&integer(offset,0,buffer.byteLength)&&offset%components[a.componentType]===0,'Превышен бюджет распакованных данных.');
  if(a.bufferView!=null){need(index(a.bufferView,views),'Не найден блок accessor.');const q=views[a.bufferView],stride=q.byteStride??size;need(stride>=size&&offset+(a.count-1)*stride+size<=q.byteLength,'Accessor выходит за границы блока данных.');}else need(offset===0,'Некорректный смещённый accessor.');
  for(const key of ['min','max'])if(a[key]!=null)need(Array.isArray(a[key])&&a[key].length===nComponents[a.type]&&a[key].every(Number.isFinite),'Некорректные пределы accessor.');if(a.min&&a.max)need(a.min.every((x,i)=>x<=a.max[i]),'Некорректные пределы accessor.');
 }
 const images=asArray(j,'images',limits.images),textures=asArray(j,'textures',limits.images),samplers=asArray(j,'samplers',limits.images),materials=asArray(j,'materials',limits.materials);
 let pixels=0;for(const image of images){need(obj(image)&&index(image.bufferView,views),'Встроенное изображение без буфера.');const q=views[image.bufferView],o=q.byteOffset??0;pixels+=imageDimensions(bin.subarray(o,o+q.byteLength),image.mimeType);need(pixels<=limits.allImagePixels,'Превышен общий бюджет текстур.');}
 for(const texture of textures)need(obj(texture)&&index(texture.source,images)&&(texture.sampler==null||index(texture.sampler,samplers)),'Некорректная ссылка на встроенную текстуру.');
 const meshes=asArray(j,'meshes',limits.meshes,true),nodes=asArray(j,'nodes',limits.nodes,true),scenes=asArray(j,'scenes',8,true);let primitiveCount=0,compressed=0;const compressedRefs=new Set(),stats=[];
 for(const mesh of meshes){need(obj(mesh)&&!mesh.weights&&Array.isArray(mesh.primitives)&&mesh.primitives.length>0,'Нужны статические меши без morph targets.');let vertices=0,triangles=0;
  for(const p of mesh.primitives){need(++primitiveCount<=limits.primitives&&obj(p)&&!p.targets&&(p.mode==null||p.mode===4)&&obj(p.attributes)&&Object.keys(p.attributes).length<=16&&index(p.attributes.POSITION,accessors),'Допускаются статические треугольные поверхности в пределах бюджета.');
   const pos=accessors[p.attributes.POSITION];need(pos.type==='VEC3'&&pos.componentType===5126,'POSITION должен быть VEC3/FLOAT.');vertices+=pos.count;
   for(const [k,i] of Object.entries(p.attributes)){need(/^(?:POSITION|NORMAL|TANGENT|TEXCOORD_[0-9]{1,2}|COLOR_[0-9]{1,2})$/.test(k)&&index(i,accessors)&&accessors[i].count===pos.count,'Некорректные атрибуты меша.');}
   const ac=p.indices==null?null:accessors[p.indices];if(p.indices!=null){need(index(p.indices,accessors)&&ac.type==='SCALAR'&&[5121,5123,5125].includes(ac.componentType),'Некорректные индексы меша.');}const n=ac?.count??pos.count;need(n%3===0,'Некорректное количество вершин треугольников.');triangles+=n/3;
   if(p.material!=null)need(index(p.material,materials),'Не найден материал меша.');
   const dr=p.extensions?.KHR_draco_mesh_compression;if(dr){compressed++;need(used.includes('KHR_draco_mesh_compression')&&obj(dr)&&index(dr.bufferView,views)&&obj(dr.attributes)&&Object.keys(dr.attributes).length===Object.keys(p.attributes).length,'Некорректный блок Draco.');for(const [k,id] of Object.entries(dr.attributes)){need(Object.hasOwn(p.attributes,k)&&integer(id,0,65535),'Некорректный атрибут Draco.');compressedRefs.add(p.attributes[k]);}if(p.indices!=null)compressedRefs.add(p.indices);}
   else need([...Object.values(p.attributes),...(p.indices==null?[]:[p.indices])].every(id=>accessors[id].bufferView!=null),'Меш без встроенных данных.');
  }
  stats.push({vertices,triangles});
 }
 need(accessors.every((a,i)=>a.bufferView!=null||compressedRefs.has(i)),'Accessor без встроенного блока или Draco.');
 const parent=new Int32Array(nodes.length).fill(-1);let triangles=0,vertices=0;
 for(const [i,n] of nodes.entries()){
  need(obj(n)&&n.skin==null&&n.camera==null&&n.weights==null,'Поддерживаются только статические узлы.');
  if(n.mesh!=null){need(index(n.mesh,meshes),'Узел с отсутствующим мешем.');vertices+=stats[n.mesh].vertices;triangles+=stats[n.mesh].triangles;need(vertices<=limits.vertices&&triangles<=limits.triangles,'Модель превышает предел 4,5 млн вершин или 3 млн треугольников.');}
  for(const [k,count] of [['matrix',16],['translation',3],['rotation',4],['scale',3]])if(n[k]!=null)need(Array.isArray(n[k])&&n[k].length===count&&n[k].every(Number.isFinite),'Неизвестное преобразование узла.');
  need(!n.matrix||!n.translation&&!n.rotation&&!n.scale,'Конфликт преобразований узла.');
  if(n.children!=null){need(Array.isArray(n.children)&&n.children.length<=nodes.length,'Некорректная иерархия.');for(const id of n.children){need(index(id,nodes)&&parent[id]===-1&&id!==i,'Узел с несколькими родителями или циклом.');parent[id]=i;}}
 }
 const uniqueDecoded=stats.reduce((t,s)=>({vertices:t.vertices+s.vertices,triangles:t.triangles+s.triangles}),{vertices:0,triangles:0});need(uniqueDecoded.vertices<=limits.vertices&&uniqueDecoded.triangles<=limits.triangles,'Превышен бюджет геометрии, включая невидимые меши.');
 for(let k=0;k<nodes.length;k++){let i=k,depth=0;for(;i>=0;i=parent[i])need(++depth<=limits.depth,'Цикл или слишком глубокая иерархия GLB.');}
 for(const s of scenes){need(obj(s)&&Array.isArray(s.nodes)&&s.nodes.length<=nodes.length&&new Set(s.nodes).size===s.nodes.length&&s.nodes.every(id=>index(id,nodes)&&parent[id]===-1),'Некорректная корневая сцена.');}need(index(j.scene??0,scenes),'Не найдена активная сцена GLB.');
 let visible=0;const pending=[...scenes[j.scene??0].nodes];while(pending.length){const n=nodes[pending.pop()];if(n.mesh!=null)visible+=stats[n.mesh].triangles;pending.push(...(n.children||[]));}need(visible>0,'Активная сцена не содержит видимой геометрии.');
 const meta=Object.freeze({bytes:b.byteLength,nodes:nodes.length,meshes:meshes.length,primitives:primitiveCount,materials:materials.length,triangles,vertices,images:images.length,decodedBytes,draco:compressed>0});return {buffer:b.buffer,meta};
}
function readFile(name,bytes){const b=bytesOf(bytes);need(typeof name==='string'&&name.length<=512,'Неизвестный тип файла.');if(/\.html?$/i.test(name)){need(b.byteLength<=limits.htmlBytes,'HTML слишком велик (максимум 64 МиБ).');let s;try{s=new TextDecoder('utf-8',{fatal:true}).decode(b);}catch(_){throw Error('HTML должен быть в UTF-8.');}return validateGLB(extractHtml(s));}if(/\.glb$/i.test(name))return validateGLB(b);throw Error('Выберите .glb или .html с блоком d-glb.');}
return Object.freeze({limits,extractHtml,validateGLB,readFile});
});
