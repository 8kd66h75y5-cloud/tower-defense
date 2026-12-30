"use strict";
const Settings=(()=>{
 const key="last-kingdom.settings.v1";
 const values={master:65,effects:80,ambient:55,sound:true,weather:true,lightning:true,quality:"medium"};
 const names={master:"Общая громкость",effects:"Игровые эффекты",ambient:"Окружение",sound:"Звук",weather:"Погода",lightning:"Молнии",quality:"Качество погоды"};
 const quality={low:"Низкое",medium:"Среднее",high:"Высокое"};
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  for(const name of Object.keys(values)){
   const v=saved?.[name];
   if(typeof v!==typeof values[name])continue;
   if(typeof v==="number"&&(!Number.isFinite(v)||v<0||v>100))continue;
   if(name==="quality"&&!Object.keys(quality).includes(v))continue;
   values[name]=v;
  }
 }catch{} // Private browsing may disable storage.
 function mount(form){
  for(const [name,value] of Object.entries(values)){
   const label=document.createElement("label");
   label.textContent=names[name];
   const input=document.createElement(name==="quality"?"select":"input");
   input.name=name;
   if(typeof value==="number"){
    input.type="range";input.min=0;input.max=100;input.value=value;
   }else if(typeof value==="boolean"){
    input.type="checkbox";input.checked=value;
   }else{
    for(const [id,title] of Object.entries(quality))input.add(new Option(title,id));
    input.value=value;
   }
   input.oninput=()=>{
    values[name]=input.type==="checkbox"?input.checked:input.type==="range"?Number(input.value):input.value;
    try{localStorage.setItem(key,JSON.stringify(values));}catch{}
    if(name==="sound"&&values.sound)Sound.unlock();
    Sound.volume();
   };
   label.append(input);form.append(label);
  }
 }
 return {values,mount};
})();
