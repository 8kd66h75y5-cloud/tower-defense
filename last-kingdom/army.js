"use strict";
function createArmy(env){
 const {X,Y,$,cell,gx,gy,dist}=env,{tiers,draw}=createBarracks();
 const types=[
  {name:"Мечник",level:1,cost:15,hp:1,speed:1,damage:1,resist:0,info:"Ближний бой"},
  {name:"Копейщик",level:2,cost:25,hp:.9,speed:.9,damage:1.1,resist:0,info:"+50% по крупным"},
  {name:"Лучник",level:2,cost:30,hp:.6,speed:1.1,damage:.72,resist:0,info:"Дальность 165"},
  {name:"Щитоносец",level:3,cost:45,hp:2.5,speed:.65,damage:.65,resist:.3,info:"Защита 30%"},
  {name:"Гвардеец",level:5,cost:90,hp:3,speed:.85,damage:1.8,resist:.2,info:"Защита 20%"}
 ];
 const art=createSoldiers();
 const units=[],queue=[],groups=[],panel=$("armyPanel"),names=["Оборона","Атака","Отступление"];
 let camp=null,group=0,batch=1,timer=0,serial=0,refreshAt=0;
 const tactics=createTactics(env,groups,units,types,art);
 const cap=()=>tiers[camp?.level||0].cap;
 function reset(){
  art.reset();camp=null;group=serial=timer=0;batch=1;units.length=queue.length=groups.length=0;
  for(let i=0;i<5;i++)groups.push({mode:0,x:X-220,y:Y+(i-2)*62});
  panel.close();
 }
 // Keep the entire footprint inside the smallest curtain wall, clear of the keep and gate.
 function site(x,y){
  const u=Math.abs(x-X),v=Math.abs(y-Y);
  return x%20===0&&y%20===0&&u<=220&&v<=200&&u+v<=320&&
   (v>=180||u>=220)&&!(x<X&&v<80);
 }
 function place(x,y){
  x=Math.round(x/20)*20;y=Math.round(y/20)*20;
  if(camp||env.active()||!site(x,y)||!env.pay(150))return false;
  camp={x,y,level:0,ticks:1};env.layout();env.changed();return true;
 }
 function upgrade(){
  const next=camp&&tiers[camp.level+1];
  if(!next||camp.ticks||env.active()||!env.pay(next.cost))return;
  camp.ticks=1;env.changed();render();
 }
 function count(i){let n=0;for(const s of units)if(s.g===i)n++;for(const q of queue)if(q.g===i)n++;return n}
 function hire(k){
  const v=types[k];
  if(!camp||env.active()||!v||camp.level<v.level||count(group)+batch>20||
    units.length+queue.length+batch>cap()||!env.pay(v.cost*batch))return;
  for(let i=0;i<batch;i++)queue.push({k,g:group});
  env.changed();render();
 }
 function spawn(q,x,y,id=++serial){
  const s={...q,x,y,id,hp:1,angle:Math.PI,stride:0,walk:0,hit:0,attack:0,cd:.35,exit:.35};
  units.push(s);return s;
 }
 function advance(ticks){
  if(!camp)return;
  if(camp.ticks){
   const end=tiers[camp.level+1].sec*60;
   const before=camp.ticks-1;camp.ticks+=ticks;
   if(Math.floor(before/48)!==Math.floor((camp.ticks-1)/48))Sound.play(camp.level>=2?"layStone":"hammer",camp);
   if(camp.ticks>end){camp.level++;camp.ticks=0;env.changed();}
  }
  if(queue.length&&(timer+=ticks)>=90){
   const x=camp.x,y=camp.y+60;
   if(!units.some(s=>(s.x-x)**2+(s.y-y)**2<14**2)){
    timer=0;spawn(queue.shift(),x,y);env.changed();
   }else timer=90;
  }
 }
 function render(){
  const l=camp?.level||0,active=env.active(),next=tiers[l+1];
  $("manpower").textContent="Армия "+units.length+" / "+cap()+" · Золото "+env.gold();
  $("buildCamp").hidden=!!camp;
  $("buildCamp").disabled=active||env.gold()<150;
  $("campInfo").textContent=camp?"Казармы "+(l||"строятся")+(camp.ticks?" · Осталось "+Math.ceil(next.sec-(camp.ticks-1)/60)+" с":""):
    "Постройте казармы в отмеченной части двора. Первый уровень вмещает 10 солдат.";
  $("campUp").hidden=!camp||!!camp.ticks||!next;
  if(next){$("campUp").textContent="Улучшить · "+next.cost+" зол. · "+next.sec+" с · "+next.cap+" мест";$("campUp").disabled=active||env.gold()<next.cost;}
  $("campNote").textContent=active?"Найм и улучшения доступны между волнами.":"Подготовка бойца · 1,5 с. В отряде до 20 бойцов.";
  $("waiting").textContent=queue.length?"В очереди "+queue.length+" · "+types[queue[0].k].name+" → "+(queue[0].g+1)+" · "+((90-timer)/60).toFixed(1)+" с":"Очередь пуста";
  for(const [i,b] of [...$("groups").children].entries()){
   b.setAttribute("aria-pressed",i===group);
   b.innerHTML=(i+1)+" · "+count(i)+"<small>"+["Щит","Бой","Тыл"][groups[i].mode]+"</small>";
  }
  const team=units.filter(s=>s.g===group);
  const roster=types.map((v,k)=>team.filter(s=>s.k===k).length).map((n,k)=>n?types[k].name+" ×"+n:"").filter(Boolean);
  $("team").textContent="Отряд "+(group+1)+" · "+names[groups[group].mode]+" · "+(roster.join(", ")||"Нет бойцов");
  $("healths").textContent=team.length?"Здоровье бойцов · "+team.map(s=>Math.ceil(s.hp*100)+"%").join("  "):"";
  for(const [i,b] of [...$("orders").children].entries())b.setAttribute("aria-pressed",groups[group].mode===i);
  for(const b of $("batches").children)b.setAttribute("aria-pressed",Number(b.value)===batch);
  types.forEach((v,i)=>{
   const b=$("roster").children[i].lastChild;
   b.textContent=v.cost*batch+" зол.";
   b.disabled=l<v.level||active||env.gold()<v.cost*batch||count(group)+batch>20||units.length+queue.length+batch>cap();
  });
 }
 function open(){
  env.clear();render();panel.showModal();panel.scrollTop=0;
 }
 function refresh(){
  if(!panel.open||performance.now()<refreshAt)return;
  refreshAt=performance.now()+240;render();
 }
 for(let i=0;i<5;i++){
  const b=document.createElement("button");b.onclick=()=>{group=i;render()};$("groups").append(b);
 }
 for(const n of [1,5,10]){
  const b=document.createElement("button");b.value=n;b.textContent="×"+n;b.onclick=()=>{batch=n;render()};$("batches").append(b);
 }
 types.forEach((v,i)=>{
  const row=document.createElement("div"),b=document.createElement("button");
  row.innerHTML='<span><b>'+v.name+'</b> · Ур. '+v.level+' · '+v.cost+' зол.<small>HP ×'+v.hp+' · Скор. ×'+v.speed+' · Урон ×'+v.damage+'<br>'+v.info+'</small></span>';
  b.onclick=()=>hire(i);row.append(b);$("roster").append(row);
 });
 for(let i=0;i<4;i++){
  const b=document.createElement("button");b.textContent=names[i]||"Назначить позицию";
  b.onclick=()=>{
   if(i===3){panel.close();env.pick("rally");return;}
   tactics.order(group,i);render();
  };
  $("orders").append(b);
 }
 $("armyButton").onclick=open;
 $("armyClose").onclick=()=>panel.close();
 $("buildCamp").onclick=()=>{panel.close();env.pick("camp")};
 $("campUp").onclick=upgrade;
 function paint(c,z,mode){
  if(mode==="camp"){
   for(let x=X-220;x<=X+220;x+=20)for(let y=Y-200;y<=Y+200;y+=20)if(site(x,y)){
    c.fillStyle="#cfe38488";c.fillRect(x-9,y-9,18,18);
   }
  }
  if(mode==="rally"){
   const g=groups[group];
   c.save();c.strokeStyle="#ffe0a6";c.lineWidth=2/z;c.setLineDash([6/z,4/z]);
   c.beginPath();c.arc(g.x,g.y,40,0,Math.PI*2);c.stroke();c.restore();
  }
  if(camp&&env.visible(camp.x,camp.y,70))draw(c,camp,z);
 }
 return {...tactics,rally(x,y){return tactics.order(group,groups[group].mode===1?1:0,x,y)},paintUnits(c,z,t){art.paint(c,z,units,t,env.visible)},get camp(){return camp},units,groups,queue,open,place,paint,reset,advance,refresh,
  get busy(){return !!camp?.ticks||!!queue.length}};
}
