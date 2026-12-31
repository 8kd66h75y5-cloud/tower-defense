"use strict";
// Columns sum to the original tier costs (180, 340, 560, 850).
function createDevelopment($,Castle,purchase){
 const branches=[
  ["wall","Стены",[30,60,95,145],"M2 5h4v4h4V5h4v4h4V5h4v15H2zM2 13h20M2 17h20M8 13v4m8-4v4m-4 0v3",
   (a,b)=>"+"+(b.wall-a.wall)+" HP · Толще кладка, меньше трещин"],
  ["gate","Ворота",[30,55,90,140],"M3 21V10a9 9 0 0 1 18 0v11H3Zm4 0V10a5 5 0 0 1 10 0v11M12 5v16M7 12h10M7 17h10",
   (a,b)=>"+"+(b.gate-a.gate)+" HP · Шире проход, прочнее створки"],
  ["towers","Башни",[25,50,80,120],"M4 3h4v4h2V3h4v4h2V3h4v7l-3 3 2 8H5l2-8-3-3ZM5 10h14m-7 5v3",
   (a,b)=>"Дальность гарнизона "+a.range+" → "+b.range],
  ["archers","Лучники",[45,85,140,210],"M4 3Q22 5 21 20L4 3Zm1 16L20 4m-6 0h6v6M3 16v5h5",
   (a,b)=>a.count+" → "+b.count+" бойцов"+(b.damage>a.damage?" · Урон +"+(b.damage-a.damage):"")+" · Перезарядка "+(a.cd+" → "+b.cd).replaceAll(".",",")+" с"],
  ["size","Размер крепости",[20,35,60,90],"M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6m0-12 6 6m6 6 6 6M3 21l6-6m6-6 6-6",
   ()=>"Ширина крепости +28 ед."],
  ["hall","Цитадель",[30,55,95,145],"M2 21V9h5v4h10V9h5v12H2ZM8 12V6h8v6M12 6V1l6 2-6 1M10 21v-4h4v4",
   (a,b)=>"+"+(b.hall-a.hall)+" HP · Укрепление ратуши и мощение двора"]
 ];
 const roman=["I","II","III","IV","V"];
 const dialog=$("council");
 const rows=branches.map(([key,name,cost,path,effect])=>{
  const row=document.createElement("section");
  row.className="branch";
  row.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+
   '<div><h3>'+name+' <em></em></h3><p></p><small></small></div><button class="purchase"></button>';
  $("branches").append(row);
  const button=row.querySelector("button");
  button.id="buy-"+key;
  button.onclick=()=>{if(dialog.open)purchase(key,cost);};
  return {key,name,cost,effect,button,title:row.querySelector("em"),desc:row.querySelector("p"),hp:row.querySelector("small")};
 });
 $("dismiss").onclick=()=>dialog.close();
 function render(ranks,gold,active,jobs){
  $("lock").hidden=!active;
  for(const row of rows){
   const {key,name,cost,effect,button,title,desc}=row;
   row.max=Castle.stages[ranks[key]-1][key];
   const level=ranks[key],next=Castle.stages[level],price=cost[level-1];
   title.textContent=roman[level-1]+(next?" → "+roman[level]:"");
   desc.textContent=next?effect(Castle.stages[level-1],next):"Максимальный уровень";
   row.work=jobs.get(key);
   button.disabled=!!row.work||active||!next||gold<price;
   button.innerHTML=next?"Улучшить<span>"+price+"</span>":"Готово";
   button.setAttribute("aria-label",next?name+" · Улучшить за "+price+" золота":name+" · Максимум");
  }
 }
 function status(gold,wall,gate,hall){
  if(!dialog.open)return;
  const balance=gold+" золота";
  if($("funds").textContent!==balance)$("funds").textContent=balance;
  for(const row of rows){
   if(row.work){
    const text="Работы · "+Math.ceil((row.work.total-row.work.ticks)/60)+" с";
    if(row.button.textContent!==text){
     row.button.textContent=text;
     row.button.setAttribute("aria-label",row.name+" · "+text);
    }
   }
   const value=row.key==="wall"?wall:row.key==="gate"?gate:row.key==="hall"?hall:null;
   if(value!==null){
    const text=Math.ceil(value)+" / "+row.max+" HP";
    if(row.hp.textContent!==text)row.hp.textContent=text;
   }
  }
 }
 return {render,status};
}
