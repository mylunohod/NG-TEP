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
async function recognize(image,page,total=1){
 activePage=page;await ensureModel();
 if(!worker){
  const paths=await assets();
  worker=await Tesseract.createWorker([model],1,{...paths,workerBlobURL:false,cacheMethod:'none',gzip:false,errorHandler:()=>{},logger:x=>status('OCR · страница '+activePage+' · '+x.status+' '+Math.round((x.progress||0)*100)+'%')});
  await worker.setParameters({tessedit_pageseg_mode:'3',user_defined_dpi:'300'});
 }
 status('OCR · страница '+page+' из '+total+' · распознавание');
 const result=await worker.recognize(image);const confidence=Math.round(result.data.confidence);status('OCR · страница '+page+' из '+total+' · уверенность '+confidence+'% (не прогресс).');return {text:result.data.text,confidence};
}
window.NGOCR={ready:()=>true,recognize};
})();
