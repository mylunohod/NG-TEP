'use strict';
const byId=id=>document.getElementById(id);
const input=byId('backup'), save=byId('save'), status=byId('status'), copies=byId('copies');
let session=null;
function tell(message){status.textContent=message;}
function ready(){save.disabled=!session||!input.files.length;}
async function refresh(){
  try{
    const response=await fetch('/api/backups',{credentials:'same-origin',cache:'no-store',redirect:'error'});
    const data=await response.json();
    if(!response.ok||!Array.isArray(data.backups))throw Error(data.error||'Список недоступен');
    copies.replaceChildren();
    for(const entry of data.backups){
      if(!/^[0-9]{8}T[0-9]{6}Z-[a-f0-9]{16}$/.test(entry.id))continue;
      const item=document.createElement('li'), a=document.createElement('a');
      a.href='/api/backups/'+entry.id;a.download='NG-TEP-'+entry.id+'.json';
      a.textContent='Скачать · '+entry.id+' · '+Math.ceil(entry.bytes/1024)+' КиБ';
      item.append(a);copies.append(item);
    }
    tell('Копий '+data.backups.length+' из '+data.limit+'.');
  }catch(e){tell(e.message);}
}
async function init(){
  try{
    const r=await fetch('/api/session',{credentials:'same-origin',cache:'no-store',redirect:'error'});
    const result=await r.json();if(!r.ok||!result.session)throw Error('Сеанс недоступен');
    session=result.session;await refresh();
  }catch(e){tell('Серверное хранилище недоступно. '+e.message);}
  ready();
}
input.addEventListener('change',ready);
byId('refresh').addEventListener('click',refresh);
save.addEventListener('click',async()=>{
  const f=input.files[0];if(!f||!session)return;
  if(f.size>32*1024*1024||f.size===0){tell('Размер файла должен быть от 1 байта до 32 МиБ.');return;}
  if(!confirm('Сохранить выбранный JSON на защищённом сервере? Проверьте содержимое файла.'))return;
  save.disabled=true;
  try{
    const r=await fetch('/api/backups',{method:'POST',credentials:'same-origin',redirect:'error',
      headers:{'Content-Type':'application/json','X-TEP-Session':session},body:f});
    const result=await r.json();if(!r.ok)throw Error(result.error||'Копирование не выполнено');
    input.value='';await refresh();tell('Копия сохранена: '+result.id+'.');
  }catch(e){tell(e.message);}
  finally{ready();}
});
init();
