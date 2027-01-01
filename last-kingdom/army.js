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
 let mark=0,camp=null,group=0,batch=1,timer=0,serial=0,refreshAt=0;
 env.site=()=>camp;
 const tactics=createTactics(env,groups,units,types,art);
 const exits=[[0,60],[-20,60],[20,60]];
 for(const sign of [-1,1])for(let n=-60;n<=60;n+=15)exits.push([sign*60,n],[n,sign*60]);
 const cap=()=>tiers[camp?.level||0].cap;
 function reset(){
  art.reset();mark=0;camp=null;group=serial=timer=0;batch=1;units.length=queue.length=groups.length=0;
  for(let i=0;i<5;i++)groups.push({mode:0,...tactics.home(i)});
  panel.close();
 }
 // Keep the entire footprint inside the smallest curtain wall, clear of the keep and gate.
 function site(x,y){return x%20===0&&y%20===0&&Town.site(x-X,y-Y)}
 function legacySite(x,y){
  const u=Math.abs(x-X),v=Math.abs(y-Y);
  return x%20===0&&y%20===0&&u<=220&&v<=200&&u+v<=320&&
   (v>=180||u>=220)&&!(x<X&&v<80);
 }
 function place(x,y){
  x=Math.round(x/20)*20;y=Math.round(y/20)*20;
  if(camp||env.active()||!site(x,y)||!env.pay(150))return false;
  camp={x,y,level:0,ticks:1};
  groups.forEach((g,i)=>Object.assign(g,tactics.home(i)));
  env.layout();env.changed();return true;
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
   timer=90;
   for(const [u,v] of exits){
    const x=camp.x+u,y=camp.y+v;
    if(!tactics.point(x,y)||units.some(s=>(s.x-x)**2+(s.y-y)**2<14**2))continue;
    timer=0;spawn(queue.shift(),x,y);env.changed();break;
   }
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
  $("campNote").textContent=active?"Найм и улучшения доступны между волнами.":count(group)+batch>20?"В отряде 20 мест. Выберите другой отряд или меньшую группу.":"Подготовка бойца · 1,5 с. В отряде до 20 бойцов.";
  $("waiting").textContent=queue.length?"В очереди "+queue.length+" · "+types[queue[0].k].name+" → "+(queue[0].g+1)+" · "+((90-timer)/60).toFixed(1)+" с":"Очередь пуста";
  for(const [i,b] of [...$("groups").children].entries()){
   b.setAttribute("aria-pressed",i===group);
   b.setAttribute("aria-label","Отряд "+(i+1)+" · "+count(i)+" · "+names[groups[i].mode]);
   const value=(i+1)+" · "+count(i)+"<small>"+["Щит","Бой","Тыл"][groups[i].mode]+"</small>";
   if(b.innerHTML!==value)b.innerHTML=value;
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
  if(!$("roster").querySelector("canvas"))
   types.forEach((v,i)=>$("roster").children[i].prepend(art.icon(i)));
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
  const b=document.createElement("button");b.setAttribute("aria-label","Нанять "+n);b.value=n;b.textContent="×"+n;b.onclick=()=>{batch=n;render()};$("batches").append(b);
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
   for(let x=X-260;x<=X-220;x+=20)for(let y=Y+80;y<=Y+140;y+=20)if(site(x,y)){
    c.fillStyle="#cfe38488";c.fillRect(x-9,y-9,18,18);
   }
  }
  if(camp&&env.gateClosed()&&units.some(s=>Math.abs(s.x-env.gateX())<41&&Math.abs(s.y-Y)<32)){
   // A narrow wicket opens only for defenders. The enemy collision stays sealed.
   c.save();c.translate(env.gateX(),Y);
   c.fillStyle="#41321e";c.fillRect(-14,-15,28,30);
   c.fillStyle="#ac8854";c.fillRect(-14,-15,28,3);c.fillRect(-14,12,28,3);
   c.fillStyle="#2e5265";c.fillRect(-10,-20,18,6);c.restore();
  }
  if(mode==="rally"||mark>performance.now()){
   const g=groups[group];
   c.save();c.strokeStyle="#ffe0a6";c.lineWidth=2/z;c.setLineDash([6/z,4/z]);
   c.beginPath();c.arc(g.x,g.y,40,0,Math.PI*2);c.stroke();c.restore();
  }
  if(camp&&env.visible(camp.x,camp.y,70))draw(c,camp,z);
 }
 function snapshot(){
  if(!camp)return null;
  return {version:1,camp:{...camp},timer,serial,group,
   groups:groups.map(({mode,x,y})=>({mode,x,y})),queue:queue.map(({k,g})=>({k,g})),
   units:units.filter(s=>s.hp>0).map(({k,g,x,y,id,hp,cd,exit,angle})=>
    ({k,g,x,y,id,hp,cd:Math.max(0,cd),exit,angle}))};
 }
 function valid(d){
  if(d==null)return true;
  const int=(v,n)=>Number.isSafeInteger(v)&&v>=0&&v<=n;
  const loc=(s,r)=>Number.isFinite(s.x)&&Number.isFinite(s.y)&&Math.abs(s.x-X)<=r&&Math.abs(s.y-Y)<=r;
  const b=d.camp;
  if(d.version!==1||!b||(!site(b.x,b.y)&&!legacySite(b.x,b.y))||!int(b.level,5)||!int(b.ticks,(tiers[b.level+1]?.sec||0)*60)||
    (!b.level&&!b.ticks)||!int(d.group,4)||!int(d.timer,90)||!int(d.serial,1e9)||
    !Array.isArray(d.groups)||d.groups.length!==5||!d.groups.every(s=>s&&loc(s,1200)&&int(s.mode,2))||
    !Array.isArray(d.queue)||!Array.isArray(d.units)||d.queue.length+d.units.length>tiers[b.level].cap)return false;
  const sizes=[0,0,0,0,0],ids=new Set();
  for(const s of [...d.queue,...d.units]){
   if(!s||!int(s.g,4)||!int(s.k,4)||types[s.k].level>b.level||++sizes[s.g]>20)return false;
  }
  for(const s of d.units){
   if(!int(s.id,d.serial)||!s.id||ids.has(s.id)||!loc(s,1200)||!Number.isFinite(s.angle)||
    !Number.isFinite(s.hp)||s.hp<=0||s.hp>1||!Number.isFinite(s.cd)||s.cd<0||s.cd>1.1||
    !Number.isFinite(s.exit)||s.exit<0||s.exit>.35)return false;
   ids.add(s.id);
  }
  return true;
 }
 function restore(d){
  reset();
  if(!d)return;
  camp={...d.camp};timer=d.timer;serial=d.serial;group=d.group;
  for(let i=0;i<5;i++){const {x,y,mode}=d.groups[i];groups[i]={x,y,mode};}
  for(const {k,g} of d.queue)queue.push({k,g});
  for(const {k,g,x,y,id,hp,cd,exit,angle} of d.units)
   Object.assign(spawn({k,g},x,y,id),{hp,cd,exit,angle});
 }
 function select(x,y,z){
  const u=units.find(s=>(s.x-x)**2+(s.y-y)**2<Math.max(12,10/z)**2);
  if(!u)return false;
  group=u.g;open();return true;
 }
 function rally(x,y){
  const ok=tactics.order(group,groups[group].mode===1?1:0,x,y);
  if(ok)mark=performance.now()+2200;
  return ok;
 }
 return {snapshot,restore,valid,...tactics,select,rally,paintUnits(c,z,t){art.paint(c,z,units,t,env.visible)},get camp(){return camp},units,groups,queue,open,place,paint,reset,advance,refresh,
  get busy(){return !!camp?.ticks||!!queue.length}};
}
