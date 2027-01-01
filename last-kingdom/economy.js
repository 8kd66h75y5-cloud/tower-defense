"use strict";
const Economy=(()=>{
 const bounty={goblin:1,orc:2,armor:3,breaker:4,shaman:3,chief:2};
 const bonuses={intact:25,safe:15,special:50};
 function totals(){return {intact:0,safe:0,special:0};}
 function begin(day,cleared,earned,hall){
  return {day,cleared,earned,hall,breaches:0,lost:0,settled:false};
 }
 function settle(run,cleared,earned,hall,won,counts){
  if(!run||run.settled)return null;
  run.settled=true;
  const awards={intact:run.breaches===0,safe:hall>=run.hall,special:!!Waves.plan(run.day).event};
  let prize=35+(won?300:0);
  for(const key in awards)if(awards[key]){counts[key]++;prize+=bonuses[key];}
  return {day:run.day,kills:cleared-run.cleared,lost:run.breaches+run.lost,
   awards,prize,gold:earned-run.earned+prize};
 }
 return {bounty,bonuses,totals,begin,settle};
})();
