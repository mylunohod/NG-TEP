(function(root){
'use strict';
// Never put this list into state, a project snapshot or a request.
const demo=document.querySelector('meta[name="ng-public-demo"][content="true"]');
const profile=document.querySelector('meta[name="ng-history-profile"]')?.content;
const key='ng.cadHistory.v1.'+(demo?'demo':profile?'account.'+profile:'local');
const change='ng-cad-history-change';
function valid(cad){
 try{return root.Parcel46.id(cad)===cad}catch{return false}
}
let failed=false;
function read(){
 const rows=JSON.parse(localStorage.getItem(key)??'[]');
 if(!Array.isArray(rows))throw Error();
 return rows.filter(r=>valid(r?.cad)&&Number.isSafeInteger(r.at)&&r.at>0&&r.at<=8640000000000000).slice(0,20);
}
function update(fn){
 try{
  const rows=fn?fn(read()):[];
  if(rows.length)localStorage.setItem(key,JSON.stringify(rows));
  else localStorage.removeItem(key);
  failed=false;
 }catch{failed=true}
 refresh();
}
function record(...numbers){
 const ids=[...new Set(numbers.map(n=>String(n).trim()).filter(valid))];
 if(!ids.length)return;
 const at=Date.now();
 update(rows=>[...ids.reverse().map(cad=>({cad,at})),...rows.filter(r=>!ids.includes(r.cad))].slice(0,20));
}
function mount(input,anchor){
 const panel=document.createElement('details');
 panel.className='cadHistory';
 panel.innerHTML='<summary>История запросов</summary><div role="status"></div><div class="cadHistoryList"></div><button type="button" hidden>Очистить историю</button>';
 anchor.after(panel);
 const [summary,status,list,clear]=panel.children;
 const format=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short'});
 function render(){
  list.replaceChildren();
  clear.hidden=true;
  if(!panel.open)return;
  let rows;
  try{rows=read()}catch{
   status.textContent='История недоступна. Проверьте хранилище браузера.';
   clear.hidden=false;
   return;
  }
  status.textContent=(failed?'Не удалось сохранить изменения. ':'')+
   (rows.length?'До 20 номеров в этом профиле браузера. Выбор только заполняет поле.':'Запросов пока нет. Здесь появятся номера после перехода по кадастру или поиска. Только в этом профиле браузера.');
  clear.hidden=!rows.length;
  for(const {cad,at} of rows){
   const row=document.createElement('div'),pick=document.createElement('button'),del=document.createElement('button'),time=document.createElement('time');
   pick.type=del.type='button';
   pick.textContent=cad;
   time.dateTime=new Date(at).toISOString();
   time.textContent=format.format(at);
   del.textContent='Удалить';
   del.setAttribute('aria-label','Удалить '+cad);
   pick.onclick=()=>{
    input.value=cad;
    input.dispatchEvent(new Event('input',{bubbles:true}));
    panel.open=false;
    input.focus();
   };
   del.onclick=()=>{update(items=>items.filter(r=>r.cad!==cad));summary.focus()};
   row.append(pick,time,del);
   list.append(row);
  }
 }
 clear.onclick=()=>{
  if(confirm('Очистить историю кадастровых запросов в этом профиле браузера?')){
   update(null);
   summary.focus();
  }
 };
 panel.ontoggle=render;
 panel.onkeydown=e=>{if(e.key==='Escape'){panel.open=false;summary.focus()}};
 // Bind to the live panel so navigation cannot retain old forms.
 panel.addEventListener(change,render);
}
function refresh(){
 document.querySelectorAll('details.cadHistory[open]').forEach(p=>p.dispatchEvent(new Event(change)));
}

root.addEventListener('storage',e=>{if(!e.key||e.key===key)refresh()});
root.CadHistory={record,mount};
})(window);
