// Inject only in the Playwright sandbox. Purchases use gold earned in the run.
(strategy=>{
 let preparation=0;
 const wait=n=>{
  for(let i=0;i<n;i++){
   if(!renovation.jobs.size&&!hedges.list.some(b=>b.work)&&!buildings.some(b=>b.work))break;
   preparation++;played+=1/60;update(1/60);
  }
 };
 const towers=()=>buildings.filter(b=>b.type==="tower");
 const cheap=strategy==="cheap",fort=strategy==="fort",elite=strategy==="elite"||strategy==="army",stakes=strategy==="hedges";
 paused=false;rate=3;
 function invest(keys){
  for(const key of keys){
   $("stronghold").click();$("buy-"+key).click();council.close();
  }
  wait(260);
 }
 function ring(max,barrier=false){
  const count=()=>barrier?hedges.list.length:buildings.length-5;
  for(let i=0;i<max&&count()<max&&resources.gold>=(barrier?25:45);i++){
   const a=Math.PI+i*2.39996323;
   for(let j=0;j<36;j++){
    const r=(barrier?500:570)+j*5;
    let x=KX+r*Math.cos(a+j*.009),y=KY+r*Math.sin(a+j*.009);
    if(barrier){
     x=Math.round(x/20)*20;y=Math.round(y/20)*20;
     if(!validHedge(x,y))continue;
     mode="hedge";hover=[x,y];$("install").onclick();
    }else{
     if(!canBuild(x,y))continue;
     mode="tower";place(x,y);
    }
    break;
   }
  }
  mode=hover=null;wait(125);
 }
 function upgrade(list,limit){
  for(let l=1;l<limit;l++){
   let busy=false;
   for(const [i,b] of list.entries())if(b.level===l){
    selected=b;sync();$("upgrade").click();
    if(picker.open){
     const key=["sniper","rapid","general"][i%3];
     picker.querySelector('[data-role="'+key+'"]').click();picker.close();
    }
    if(b.work)busy=true;
   }
   if(busy)wait(250);
  }
  selected=null;
 }
 if(fort){
  for(let i=0;i<4;i++)invest(["archers","towers","wall","gate","hall","size"]);
 }else if(day<=4||day>=9)invest(["archers","towers"]);
 if(day>=10&&(fort||day%4===0)){
  $("stronghold").click();$("masterBuy").click();council.close();
 }
 if(strategy==="army"&&day>=8){
  if(!army.camp&&resources.gold>=150){mode="camp";place(KX-240,KY+100);}
  if(army.camp){
   army.open();
   if(day>=13&&day%3===1&&resources.gold>=500)$("campUp").click();
   $("groups").children[0].click();$("batches").children[1].click();
   if(army.units.length+army.queue.length<10&&resources.gold>=150)
    $("roster").children[army.camp.level>=2?day%3:0].lastChild.click();
   $("armyClose").click();
   army.order(0,0,KX-465,KY);
  }
 }
 if(day>=5){
  if(stakes)ring(32,true);
  else if(!elite&&!fort&&!cheap)ring(12,true);
  ring(cheap?86:elite?12:fort?10:stakes?18:24);
  if(stakes)upgrade(hedges.list,3);
  upgrade(towers(),cheap?2:stakes?3:5);
  if(stakes)upgrade(hedges.list,5);
  if(!fort&&day>=12)invest(["wall","gate","hall","size"]);
 }
 wait(630);
 for(let i=0;i<180;i++){preparation++;played+=1/60;update(1/60);}
 const count=waveSize(),start=cleared,gold=resources.gold,before={...awards};
 wave();
 const phases=new Set(),origins=new Set();
 let steps=0;
 for(;steps<18000&&active&&!ended;steps++){
  const n=spawned;played+=1/(60*rate);update(1/60);
  if(n!==spawned&&foes.length)origins.add(foes.at(-1).origin);
  if(chief)phases.add(chief.stage);
 }
 sync();paused=true;
 const plan=Waves.plan(day-1);
 let expected=35+(day===31?300:0);
 for(let i=0;i<plan.size;i++)expected+=Economy.bounty[plan.kind(i)];
 for(const k in before)expected+=Economy.bonuses[k]*(awards[k]-before[k]);
 return {day,count,kills:cleared-start,hp:Math.round(hallHP),towers:towers().length,
  max:towers().filter(b=>b.level===5).length,hedges:hedges.list.length,bank:resources.gold,earned:earn,
  soldiers:army.units.length,barracks:army.camp?.level,awards,preparation,steps,played,reward:resources.gold-gold,expected,phases:[...phases],fronts:origins.size,
  warning:saves.warning,won:$("triumph").open};
})
