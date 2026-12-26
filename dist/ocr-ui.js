(function(){
let model=null, worker=null, urls=[], modelPromise=null, activePage=0;
const status=t=>{const el=document.getElementById('doc24OCRStatus');if(el)el.textContent=t};
const decode=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
function blob(data,type){const u=URL.createObjectURL(new Blob([data],{type}));urls.push(u);return u}
async function assets(){
 const a=window.NGOcrEmbedded;
 let core,worker,wasm;
 if(a){core=decode(a.core);worker=decode(a.worker);wasm=a.wasm}
 else{
  const base=new URL('./vendor/',location.href);
  const bytes=async name=>{const r=await fetch(new URL(name,base));if(!r.ok)throw Error('Не загружен файл OCR '+name);return new Uint8Array(await r.arrayBuffer())};
  const b=await Promise.all(['ocr-core.js','ocr-worker.js','ocr-core.wasm'].map(bytes));
  [core,worker]=b;
  let pieces=[];for(let i=0;i<b[2].length;i+=32768)pieces.push(String.fromCharCode(...b[2].subarray(i,i+32768)));
  wasm=btoa(pieces.join(''));
 }
 // One worker origin: file:// pages cannot reliably import a separate blob from inside a blob worker.
 const setup='\n;{const original=TesseractCore;const bytes=Uint8Array.from(atob("'+wasm+'"),c=>c.charCodeAt(0));self.TesseractCore=options=>original({...options,wasmBinary:bytes});}\n';
 const u=URL.createObjectURL(new Blob([core,setup,worker],{type:'text/javascript'}));urls.push(u);
 return {workerPath:u};
}
async function ensureModel(){
 if(model)return model;
 if(!modelPromise)modelPromise=(async()=>{
  status('Подключение встроенной русской модели OCR…');
  const r=await fetch(new URL('./vendor/rus.traineddata',location.href));
  if(!r.ok)throw Error('Не удалось загрузить встроенную модель OCR. Повторите попытку или подключите резервную модель.');
  const data=new Uint8Array(await r.arrayBuffer());
  if(data.length<100000||data.length>40*1024*1024)throw Error('Неверный размер встроенной модели OCR.');
  model={code:'rus',data};status('Русская модель готова.');return model;
 })().catch(e=>{modelPromise=null;throw e});
 return modelPromise;
}
const input=document.getElementById('doc24OCRModel');
input.onchange=async()=>{
 const f=input.files[0];if(!f)return;
 if(!/^rus\.traineddata(\.gz)?$/i.test(f.name)||f.size>40*1024*1024){status('Нужен rus.traineddata или rus.traineddata.gz, до 40 МБ.');return}
 try{
  let data=new Uint8Array(await f.arrayBuffer());
  if(!data.length)throw Error('Файл модели пуст.');
  if(/\.gz$/i.test(f.name)){
   const r=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();let parts=[],size=0;
   while(true){const {done,value}=await r.read();if(done)break;if((size+=value.length)>40*1024*1024){await r.cancel();throw Error('Распакованная модель превышает 40 МБ.')}parts.push(value)}
   data=new Uint8Array(await new Blob(parts).arrayBuffer());
  }
  if(worker){await worker.terminate();worker=null}
  for(const u of urls)URL.revokeObjectURL(u);urls=[];model={code:'rus',data};modelPromise=null;
  status('Резервная модель подключена. В следующий раз будет использована встроенная.');
 }catch(e){status('Модель не загружена: '+e.message)}
 finally{input.value=''}
};
// No external OCR or inferred character replacement. Alternate reads are
// independent, provisional page fragments; originals remain available.
const MAX_ALTERNATES=4,MAX_SIDE=3800,MAX_PIXELS=13e6;
function canvas89(w,h){
 const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));
 return c;
}
function sample89(c,max=720){
 const r=Math.min(1,max/Math.max(c.width,c.height)),s=canvas89(c.width*r,c.height*r),ctx=s.getContext('2d',{willReadFrequently:true});
 ctx.fillStyle='#fff';ctx.fillRect(0,0,s.width,s.height);ctx.drawImage(c,0,0,s.width,s.height);
 const px=ctx.getImageData(0,0,s.width,s.height).data,points=[],cols=new Float64Array(s.width),rows=new Float64Array(s.height);
 const x0=Math.floor(s.width*.06),x1=Math.ceil(s.width*.96),y0=Math.floor(s.height*.04),y1=Math.ceil(s.height*.96);
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=4*(y*s.width+x);
  if(.299*px[i]+.587*px[i+1]+.114*px[i+2]>165)continue;points.push([x,y]);cols[x]++;rows[y]++;
 }
 const energy=a=>{const sum=a.reduce((n,x)=>n+x,0),mean=sum/a.length;return mean? a.reduce((n,x)=>n+(x-mean)**2,0)/a.length/(mean*mean):0;};
 const eh=energy(rows),ev=energy(cols),out={horizontal:eh,vertical:ev,points,w:s.width,h:s.height};s.width=s.height=0;return out;
}
function angle89(c){
 const {points,w,h,horizontal,vertical}=sample89(c);
 if(points.length<500||vertical>horizontal*1.35)return 0;
 // Projection on reduced image, sparse capped ink samples.
 const step=Math.max(1,Math.ceil(points.length/26000)),score=a=>{
  const k=Math.tan(a*Math.PI/180),r=new Int32Array(h+Math.ceil(w*.22)+30),offset=Math.ceil(w*.11)+10;
  for(let i=0;i<points.length;i+=step){const q=points[i],j=Math.round(q[1]+(q[0]-w/2)*k)+offset;if(j>=0&&j<r.length)r[j]++;}
  return r.reduce((n,x)=>n+x*x,0);
 };
 const base=score(0);let best=base,angle=0;
 for(let a=-5;a<=5;a+=.5){if(!a)continue;const q=score(a);if(q>best){best=q;angle=a;}}
 return Math.abs(angle)>=.5&&best>base*1.12?angle:0;
}
function rotate89(c,degrees){
 const a=degrees*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a),w=Math.ceil(Math.abs(c.width*cs)+Math.abs(c.height*sn)),h=Math.ceil(Math.abs(c.height*cs)+Math.abs(c.width*sn)),k=Math.min(1,MAX_SIDE/Math.max(w,h),Math.sqrt(MAX_PIXELS/(w*h)));
 const f=canvas89(w*k,h*k),ctx=f.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,f.width,f.height);ctx.translate(f.width/2,f.height/2);ctx.rotate(a);ctx.scale(k,k);ctx.drawImage(c,-c.width/2,-c.height/2);return f;
}
function gray89(c){
 const ctx=c.getContext('2d',{willReadFrequently:true}),img=ctx.getImageData(0,0,c.width,c.height),p=img.data;
 for(let i=0;i<p.length;i+=4){const g=.299*p[i]+.587*p[i+1]+.114*p[i+2];const q=Math.max(0,Math.min(255,(g-22)*255/218));p[i]=p[i+1]=p[i+2]=q;}
 ctx.putImageData(img,0,0);
}
function crop89(c,x,y,w,h){
 const sx=Math.max(0,Math.floor(c.width*x)),sy=Math.max(0,Math.floor(c.height*y)),sw=Math.min(c.width-sx,Math.ceil(c.width*w)),sh=Math.min(c.height-sy,Math.ceil(c.height*h));
 if(sw<50||sh<50)return null;
 const scale=Math.min(1.25,MAX_SIDE/Math.max(sw,sh),Math.sqrt(MAX_PIXELS/(sw*sh))),f=canvas89(sw*scale,sh*scale),ctx=f.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,f.width,f.height);ctx.drawImage(c,sx,sy,sw,sh,0,0,f.width,f.height);gray89(f);return f;
}
function quality89(result){
 const t=result?.text||'',words=t.match(/[а-яё]{4,}/giu)||[],chars=words.reduce((a,x)=>a+x.length,0);
 return Math.max(0,Number(result?.confidence)||0)*Math.min(2000,chars)/100;
}
function tsvColumns89(tsv,width,height){
 // Retain genuine coordinates of printed words. No inferred text or table
 // assignment: a column is cropped only when a recognized target word lies
 // between two long vertical ruling lines found in the pixels.
 if(typeof tsv!=='string')return [];
 const hits=[];
 for(const raw of tsv.split('\n').slice(1,10000)){
  const a=raw.split('\t');if(a.length<12||a[0]!=='5')continue;
  const x=+a[6],y=+a[7],w=+a[8],h=+a[9],conf=+a[10],word=a.slice(11).join('\t');
  if(![x,y,w,h,conf].every(Number.isFinite)||w<=0||h<=0||x<0||y<0||x+w>width+2||y+h>height+2||conf<35)continue;
  if(/этажност|застройк|высот|процент/i.test(word))hits.push({x:(x+w/2)/width,y:(y+h/2)/height,confidence:conf,word});
 }
 return hits;
}
function rulingColumns89(c){
 const {w,h,points}=sample89(c,920),counts=new Int32Array(w);
 for(const [x,y] of points)if(y>h*.1&&y<h*.92)counts[x]++;
 const clusters=[];let x0=null;
 for(let x=Math.floor(w*.04);x<=Math.ceil(w*.96);x++){const long=counts[x]>h*.22;
  if(long&&x0===null)x0=x;
  if((!long||x===Math.ceil(w*.96))&&x0!==null){clusters.push((x0+x-1)/2);x0=null;}
 }
 // Thin scan lines may be one or a few pixels wide. Merge close detections.
 const edges=[];for(const x of clusters){if(edges.length&&x-edges[edges.length-1]<w*.012)edges[edges.length-1]=(x+edges[edges.length-1])/2;else edges.push(x);}
 const out=[];
 if(edges.length<4||edges.length>18)return out;
 for(let j=1;j<edges.length;j++){const a=edges[j-1]/w,b=edges[j]/w;if(b-a>=.065&&b-a<=.37)out.push({x:a+.004,w:b-a-.008});}
 return out;
}
async function recognize(image,page,total=1,options={}){
 activePage=page;await ensureModel();
 if(!worker){
  const paths=await assets();
  worker=await Tesseract.createWorker([model],1,{...paths,workerBlobURL:false,cacheMethod:'none',gzip:false,errorHandler:()=>{},logger:x=>status('OCR · страница '+activePage+' · '+x.status+' '+Math.round((x.progress||0)*100)+'%')});
 }
 const multi=!!(options.enhanced||options.keyPages);
 const run=async(c,psm,tsv=false)=>{
  await worker.setParameters({tessedit_pageseg_mode:String(psm),user_defined_dpi:'300',preserve_interword_spaces:multi?'1':'0'});
  const data=(await worker.recognize(c,{},tsv?{text:true,tsv:true}:{text:true})).data;
  return {text:String(data.text||'').slice(0,175000),confidence:Number.isFinite(data.confidence)?Math.round(data.confidence):null,tsv:data.tsv||''};
 };
 status('OCR · страница '+page+' из '+total+' · распознавание');
 const original=await run(image,3,multi),variants=[],seen=new Set([original.text.trim()]);let attempts=0,rotated=false;
 const variant=async(c,psm,method,region,keep=true)=>{
  if(!c||variants.length>=(options.keyPages?3:MAX_ALTERNATES)||attempts>=(options.keyPages?4:MAX_ALTERNATES+1)){if(c)c.width=c.height=0;return null;}
  attempts++;
  try{const r=await run(c,psm,false);if(keep&&r.text.trim()&&!seen.has(r.text.trim())){seen.add(r.text.trim());variants.push({text:r.text,confidence:r.confidence,method,...(region?{region}:{})});}return r;}
  finally{c.width=c.height=0;}
 };
 if(image instanceof HTMLCanvasElement&&image.width>200&&image.height>200){
  const analysis=sample89(image),q=quality89(original);
  // Sideways scans, not just PDF rotation metadata. Compare two independent
  // orientations only when projection/text evidence is poor. Never replace
  // the primary reading or accept low-quality rotated noise as a candidate.
  if(page<=12&&(analysis.vertical>analysis.horizontal*1.27&&q<1300||image.width>image.height*1.15&&q<280)){
   for(const rot of [90,270]){
    const r=await variant(rotate89(image,rot),3,rot===90?'rotate-90':'rotate-270',null,false);
    if(r&&quality89(r)>Math.max(100,q*1.35)&&!seen.has(r.text.trim())){seen.add(r.text.trim());variants.push({text:r.text,confidence:r.confidence,method:rot===90?'rotate-90':'rotate-270'});rotated=true;break;}
   }
  }
  if(multi&&page<=3&&(!options.keyPages||!rotated)){
   // Full-width fragments preserve written labels beside values. Overlap the
   // centre so a cadastral label and value crossing the split stay together.
   const top={x:.015,y:.015,w:.97,h:.57},bottom={x:.015,y:.42,w:.97,h:.565};
   await variant(crop89(image,top.x,top.y,top.w,top.h),6,'crop-top',top);
   await variant(crop89(image,bottom.x,bottom.y,bottom.w,bottom.h),6,'crop-bottom',bottom);
  }else if(multi&&page<=(options.keyPages?8:12)&&(!options.keyPages||!rotated)&&/(?:территориальн|градостроительн|предельн|застройк|этажност)/iu.test(original.text)){
   const a=angle89(image);
   if(a)await variant(rotate89(image,a),3,'deskew');
   if(image.width>image.height*1.04){
    const hits=tsvColumns89(original.tsv,image.width,image.height),columns=rulingColumns89(image);
    const relevant=columns.map(c=>({...c,score:hits.filter(h=>h.x>c.x&&h.x<c.x+c.w).reduce((n,h)=>n+1+(h.y>.3?1:0),0)})).filter(c=>c.score).sort((a,b)=>b.score-a.score).slice(0,2);
    for(const c of relevant){const reg={x:c.x,y:.045,w:c.w,h:.91};await variant(crop89(image,reg.x,reg.y,reg.w,reg.h),6,'table-column',reg);}
   }else if(!variants.length&&/(?:территориальн|использования)/iu.test(original.text)){
    const reg={x:.015,y:.015,w:.97,h:.7};await variant(crop89(image,reg.x,reg.y,reg.w,reg.h),6,'crop-top',reg);
   }
  }
 }
 status('OCR · страница '+page+' из '+total+' · уверенность '+original.confidence+'% (не прогресс).'+(variants.length?' Доп. чтений: '+variants.length+'.':''));
 return {text:original.text,confidence:original.confidence,variants};
}
window.NGOCR={ready:()=>true,recognize};
})();
