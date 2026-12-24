/* Optional local imported-model UI. No source project access, no persistence. */
(function(root){'use strict';const mounts=new WeakMap();
function mount(host,{allowImport=true}={}){
 if(!host||typeof host.appendChild!=='function')throw Error('Не найден контейнер локальной 3D-модели.');mounts.get(host)?.destroy();
 const doc=host.ownerDocument,wrap=doc.createElement('section');wrap.className='lm811';wrap.dataset.localmodel811='true';host.appendChild(wrap);
 const publicDemo=!!doc.querySelector('meta[name="ng-public-demo"][content="true"]');let viewer=null,abort=null,sequence=0,dead=false,ownedFull=false;
 const make=(tag,cls,txt)=>{const a=doc.createElement(tag);if(cls)a.className=cls;if(txt)a.textContent=txt;return a;};
 function destroy(){if(dead)return;dead=true;sequence++;abort?.abort();viewer?.destroy();if(ownedFull&&doc.fullscreenElement===panel)doc.exitFullscreen?.().catch(()=>{});wrap.remove();mounts.delete(host);}
 const api={destroy};mounts.set(host,api);
 let panel=null;if(!allowImport||publicDemo){wrap.appendChild(make('p','lm811note','Просмотр локальной GLB/HTML-модели отключён в открытой демоверсии.'));return api;}
 const heading=make('div','lm811head'),open=make('button','lm811open','Открыть локальную 3D-модель (GLB/HTML)'),hint=make('span','lm811note','Отдельный просмотр файла, без геопривязки и связи с ТЭП.');open.type='button';heading.append(open,hint);wrap.append(heading);
 const input=make('input','');input.type='file';input.accept='.glb,.html,.htm,model/gltf-binary,text/html';input.hidden=true;input.setAttribute('aria-label','Выберите локальный файл GLB или HTML');input.dataset.lm811File='true';wrap.appendChild(input);
 panel=make('section','lm811panel');panel.hidden=true;panel.setAttribute('role','region');panel.setAttribute('aria-label','Просмотр локальной 3D-модели');panel.dataset.lm811Panel='true';wrap.appendChild(panel);
 const title=make('div','lm811bar'),text=make('div','lm811text'),h=make('strong','','Локальная авторская модель'),note=make('p','lm811warning','Без геопривязки; не связано с ТЭП. Не сохраняется в проекте.');text.append(h,note);title.append(text);
 const buttons=make('div','lm811buttons'),button=(label,id,fn)=>{const b=make('button','',label);b.type='button';b.dataset.lm811Action=id;b.addEventListener('click',fn);buttons.appendChild(b);return b;};
 const fit=button('Вписать','fit',()=>viewer?.fit(false)),top=button('Сверху','top',()=>viewer?.fit(true)),spin=button('Автообзор','spin',()=>{if(viewer){viewer.setSpin(!viewer.spinning);spin.setAttribute('aria-pressed',String(viewer.spinning));}}),night=button('Вечер','night',()=>{if(viewer){viewer.setNight(!viewer.night);night.setAttribute('aria-pressed',String(viewer.night));night.textContent=viewer.night?'День':'Вечер';}});spin.setAttribute('aria-pressed','false');night.setAttribute('aria-pressed','false');
 const full=button('Во весь экран','fullscreen',async()=>{try{if(doc.fullscreenElement===panel){await doc.exitFullscreen();ownedFull=false;}else if(panel.requestFullscreen){await panel.requestFullscreen();ownedFull=true;}else{panel.classList.toggle('lm811wide');}}catch(_){panel.classList.toggle('lm811wide');}}),close=button('Закрыть','close',()=>clear());title.append(buttons);panel.append(title);
 const status=make('p','lm811status','Выберите файл.');status.setAttribute('role','status');status.dataset.lm811Status='true';const data=make('p','lm811meta'),stage=make('div','lm811stage');stage.dataset.lm811Stage='true';panel.append(status,data,stage);
 const renderButtons=[fit,top,spin,night,full];function enabled(x){for(const b of renderButtons)b.disabled=!x;}
 function unload(){sequence++;abort?.abort();abort=null;viewer?.destroy();viewer=null;stage.replaceChildren();spin.setAttribute('aria-pressed','false');night.setAttribute('aria-pressed','false');night.textContent='Вечер';enabled(false);}
 function clear(){unload();panel.hidden=true;data.textContent='';status.textContent='Выберите файл.';if(doc.fullscreenElement===panel){doc.exitFullscreen?.().catch(()=>{});ownedFull=false;}panel.classList.remove('lm811wide');open.focus();}
 open.addEventListener('click',()=>{if(!dead){input.value='';input.click();}});enabled(false);
 input.addEventListener('change',async()=>{const file=input.files?.[0];input.value='';if(!file||dead)return;unload();const stamp=sequence;abort=new AbortController();const signal=abort.signal;panel.hidden=false;status.textContent='Проверяю локальный файл…';data.textContent='';
  try{const M=root.LocalModel811;if(!M)throw Error('Проверяющий модуль недоступен.');const max=/\.html?$/i.test(file.name)?M.limits.htmlBytes:M.limits.glbBytes;if(file.size<=0||file.size>max)throw Error('Размер файла превышает допустимый предел.');const bytes=await file.arrayBuffer();if(dead||stamp!==sequence)return;
   const validated=M.readFile(file.name,bytes);if(dead||stamp!==sequence)return;const m=validated.meta,fmt=x=>x.toLocaleString('ru-RU');data.textContent=`${file.name} · ${(m.bytes/1048576).toFixed(1)} МиБ GLB · ${fmt(m.meshes)} мешей · ${fmt(m.triangles)} треугольников${m.draco?' · Draco':''}.`;status.textContent='Файл принят. Загружаю отдельный просмотр…';
   const mod=await import('./localmodel811-viewer.mjs');if(dead||stamp!==sequence)return;const localViewer=await mod.createLocalModelViewer(stage,validated.buffer,{signal,onError:msg=>{if(!dead&&stamp===sequence){status.textContent=String(msg);enabled(false);}}});if(dead||stamp!==sequence){localViewer.destroy();return;}viewer=localViewer;enabled(true);status.textContent='Модель открыта локально. Перетаскивайте мышью для вращения, колесо для масштаба.';
  }catch(e){if(!dead&&stamp===sequence){viewer?.destroy();viewer=null;enabled(false);stage.replaceChildren();status.textContent=String(e?.message||'Не удалось открыть локальную модель.');}}
 });
 return api;
}
root.LocalModel811UI=Object.freeze({mount});})(globalThis);
