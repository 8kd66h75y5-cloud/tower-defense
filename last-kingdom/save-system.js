"use strict";
// Storage boundary. The payload contains only game data, never engine objects.
function createSaveSystem(validate,storage=()=>localStorage){
 const key="last-kingdom.run",backup=key+".backup",record="last-kingdom.record";
 const version=2,limit=2000000;
 const unavailable="Хранилище недоступно или заполнено. Экспортируйте игру в настройках.";
 const invalid="Сохранение повреждено или имеет неверный формат.";
 let current=null,raw=null,seen,warning="",best=0;
 // Detect accidental edits or truncated files. This is not a security signature.
 function checksum(text){
  let h=2166136261;
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
  return h>>>0;
 }
 function encode(data){
  if(!validate(data))throw Error(invalid);
  const text=JSON.stringify({version,data,checksum:checksum(JSON.stringify(data))});
  if(text.length>limit)throw Error(invalid);
  return text;
 }
 function decode(text){
  if(!text||text.length>limit)throw Error(invalid);
  let file;
  try{file=JSON.parse(text);}catch{throw Error(invalid);}
  if(![1,version].includes(file?.version))throw Error("Несовместимая версия сохранения.");
  try{
   if(file.checksum===checksum(JSON.stringify(file.data))&&validate(file.data)&&(file.version===1||file.data.campaign))return file.data;
  }catch{}
  throw Error(invalid);
 }
 function load(){
  current=raw=null;warning="";
  try{
   const db=storage(),score=Number(db.getItem(record));
   if(Number.isSafeInteger(score)&&score>0)best=score;
   seen=db.getItem(key);
   if(seen==="ended")return;
   for(const text of [seen,db.getItem(backup)]){
    if(text===null)continue;
    try{
     current=decode(text);raw=text;
     if(text!==seen)warning+=" Загружена резервная копия.";
     return;
    }catch(e){warning=warning||e.message;}
   }
  }catch{warning=unavailable;}
 }
 function write(data,replace=false){
  let text;
  try{text=encode(data);}catch{warning=invalid;return false;}
  try{
   const db=storage();
   if(db.getItem(key)!==seen){
    warning="Сохранение изменено в другой вкладке. Перезагрузите страницу.";
    return false;
   }
   if(!replace&&raw&&raw===seen&&raw!==text)db.setItem(backup,raw);
   db.setItem(key,text);seen=text;
   current=data;raw=text;warning="";
   if(replace||!db.getItem(backup))db.setItem(backup,text);
   return true;
  }catch{
   current=data;raw=text;warning=unavailable;return false;
  }
 }
 function finish(day){
  best=Math.max(best,day);current=raw=null;
  try{
   const db=storage();
   if(db.getItem(key)===seen){
    db.setItem(key,"ended");seen="ended";db.removeItem(backup);
   }
   db.setItem(record,String(best));
  }catch{warning=unavailable;}
 }
 function unpack(text){
  let file;
  try{file=JSON.parse(text);}catch{throw Error(invalid);}
  if(file?.format!=="LK23")return {data:decode(text)};
  if(!Progress.valid(file.profile)||file.checksum!==checksum(JSON.stringify(file.profile)))throw Error(invalid);
  return {data:file.run?decode(JSON.stringify(file.run)):null,profile:file.profile};
 }
 function download(){
  const profile=Progress.data;
  const bundle=JSON.stringify({format:"LK23",run:raw?JSON.parse(raw):null,profile,checksum:checksum(JSON.stringify(profile))});
  const url=URL.createObjectURL(new Blob([bundle],{type:"application/json"}));
  const link=document.createElement("a");
  link.href=url;link.download="last-kingdom-"+(current?.day||"profile")+".json";
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 load();
 return {write,finish,download,decode,unpack,limit:limit*2,get data(){return current;},
  get warning(){return warning;},get best(){return best;},get exists(){return !!current||seen!=null&&seen!=="ended";}};
}
