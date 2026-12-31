"use strict";
// One shared allowance per intermission. Only the completed HP is retained
// when the player starts the next wave.
function createMason($,siege,X,Y){
 const tiers=[
  {speed:180,budget:2400,cost:0},
  {speed:280,budget:4200,cost:150},
  {speed:420,budget:7000,cost:320}
 ];
 const gate=siege.sides[3];
 let level,spent,job,ready,elapsed,initial,nextSound;
 function release(){
  if(job)job.repair=0;
  job=null;elapsed=0;nextSound=12;
 }
 function stop(){release();ready=false;}
 function reset(){
  stop();spent=0;level=0;$("priority").value="gate";
 }
 function begin(){release();spent=0;ready=true;}
 function upgrade(wallet,active){
  const next=tiers[level+1];
  if(active||!next||wallet.gold<next.cost)return;
  wallet.gold-=next.cost;level++;
 }
 $("priority").onchange=release;
 function render(wallet,active){
  const next=tiers[level+1],current=tiers[level];
  $("masterName").textContent="Мастер крепости "+["I","II","III"][level];
  $("masterStats").textContent=current.speed+" HP/с · "+current.budget+" HP между волнами";
  $("masterNext").textContent=next?"Далее "+next.speed+" HP/с · "+next.budget+" HP":"Максимальный уровень";
  $("masterBuy").hidden=!next;
  $("masterBuy").disabled=active||!next||wallet.gold<next.cost;
  if(next)$("masterBuy").textContent="Улучшить · "+next.cost;
 }
 function advance(ticks,hp,gateMax,wallMax,scale){
  if(!ready)return hp;
  const tier=tiers[level];
  if(spent>=tier.budget)return hp;
  gate.hp=hp;
  if(!job){
   let wall=null;
   for(const s of siege.walls)if(s.hp<wallMax&&(!wall||s.hp<wall.hp))wall=s;
   const door=hp<gateMax?gate:null;
   job=$("priority").value==="gate"?door||wall:wall||door;
   if(!job)return hp;
   initial=job.hp;
  }
  const cap=job===gate?gateMax:wallMax;
  elapsed+=ticks;
  // A breach remains open while the first load of timber or stone is set.
  const foundation=initial===0?60:0;
  const labor=Math.max(0,Math.min(ticks,elapsed-foundation));
  const amount=Math.min(cap-job.hp,tier.budget-spent,labor*tier.speed/60);
  spent+=amount;
  job.hp=Math.min(cap,job.hp+amount);
  if(job!==gate)siege.grade(job);
  const progress=(job.hp-initial)/Math.max(1,cap-initial);
  const fraction=foundation ? .24*Math.min(1,elapsed/foundation)+.76*progress:progress;
  job.repair=Math.max(1,300*(1-fraction));
  if(elapsed>=nextSound){
   nextSound+=32;
   Sound.play(job===gate?"hammer":"layStone",{x:X+job.x*scale,y:Y+job.y*scale});
  }
  if(job.hp>=cap||spent>=tier.budget)release();
  return gate.hp;
 }
 function snapshot(){
  return {level,spent,ready,priority:$("priority").value,job:job?
   {side:job.i,elapsed,initial,nextSound,repair:job.repair}:null};
 }
 function restore(state){
  reset();level=state.level;spent=state.spent;ready=state.ready;
  $("priority").value=state.priority;
  if(state.job){
   job=siege.sides[state.job.side];
   ({elapsed,initial,nextSound}=state.job);job.repair=state.job.repair;
  }
 }
 return {snapshot,restore,reset,begin,stop,advance,upgrade,render,get working(){return !!job;},get level(){return level;},get spent(){return spent;}};
}
