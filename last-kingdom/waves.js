"use strict";
// Version 1 is deterministic. A save needs the day and this ruleset number,
// not a copy of the live army. Keep this table when adding a new ruleset.
const Waves=(()=>{
 const version=1;
 const order=["goblin","orc","armor","breaker","shaman"];
 // Relative counts, in the order above. Each row is interleaved by deficit.
 const regular=[
  [58,27,9,4,2],[49,34,10,5,2],[63,20,10,4,3],[53,25,12,7,3]
 ];
 const special={
  5:{title:"Стремительный набег",mix:[100,0,0,0,0],pace:.78,lead:["goblin"]},
  10:{title:"Бронированный легион",mix:[25,38,37,0,0],pace:1.04,opening:["armor","orc","armor"],lead:["armor","orc"]},
  15:{title:"Осадный отряд",mix:[32,30,13,25,0],pace:1.05,opening:["breaker","breaker","armor"],lead:["breaker","armor"]},
  20:{title:"Зов шаманов",mix:[38,29,14,10,9],pace:.94,lead:["orc","armor","shaman"]},
  25:{title:"Кольцо осады",mix:[48,25,12,10,5],pace:.82,lead:["breaker","armor","shaman"],dirs:[3,4,5,7,0,1]},
  30:{title:"Вождь Железной Орды",mix:[39,28,15,12,6],pace:.88,lead:["chief","armor","shaman"],boss:true}
 };
 const fronts=[[3],[3,5,3,1],[3,5,7,1],[3,4,5,6,7,0,1,2]];
 const cache=new Map();
 function plan(day){
  if(cache.has(day))return cache.get(day);
  const event=special[day>30&&day%5===0?5*((day/5-7)%5+1):day];
  const repeated=day>30&&event;
  const mix=event?.mix||regular[day%4];
  const pool=order.map((k,i)=>day<Enemies.classes[k].from?0:
   repeated?mix[i]*2+regular[day%4][i]:mix[i]);
  const total=pool.reduce((a,b)=>a+b,0);
  const weight=pool.reduce((a,b,i)=>a+b*Enemies.classes[order[i]].cost,0)/total;
  const prior=Math.round((42+day*8)*1.27);
  const budget=prior*(1+Math.min(.84,(day-1)*.031))*(event?1.09:1);
  const size=Math.max(1,Math.min(Math.round(prior*1.08),Math.round((budget-(event?.boss?Enemies.classes.chief.cost:0))/weight)));
  const deck=[],debt=pool.map(()=>0);
  for(let n=0;n<total;n++){
   let best=0;
   for(let i=0;i<pool.length;i++){debt[i]+=pool[i];if(debt[i]>debt[best])best=i;}
   debt[best]-=total;deck.push(order[best]);
  }
  // An explicit opening and interval may be supplied for each scenario.
  const opening=event?.opening||order.filter(k=>Enemies.classes[k].from===day&&k!=="goblin");
  const bossAt=event?.boss?Math.floor(size*.31):-1;
  const dirs=day>30?fronts[3]:event?.dirs||fronts[day<10?0:day<20?1:day<30?2:3];
  const interval=Math.max(.115,.21-day*.003)*(event?.pace||1);
  const result={version,size,dirs,interval,event,bossAt,
   kind(n){return n===bossAt?"chief":opening[n]||deck[(n-opening.length)%deck.length];},
   side(n){return dirs[n%dirs.length];}
  };
  if(cache.size>=8)cache.clear();
  cache.set(day,result);return result;
 }
 return {plan,version};
})();
