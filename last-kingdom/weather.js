"use strict";
const Weather=(()=>{
 // Sun, overcast, drizzle, downpour, thunderstorm.
 const states=[
  {cloud:.18,shade:0,rain:0,wind:.14},
  {cloud:.65,shade:.065,rain:0,wind:.24},
  {cloud:.75,shade:.09,rain:.24,wind:.3},
  {cloud:.92,shade:.14,rain:.72,wind:.5},
  {cloud:1,shade:.18,rain:1,wind:.84}
 ];
 const current={time:0,cloud:.18,shade:0,rain:0,wind:.14,flash:0,storm:0};
 let index=0,remaining=0,bolt=0,rumble=0;
 function pick(r){return r<.4?0:r<.7?1:r<.88?2:r<.97?3:4;}
 function change(i){
  index=i;remaining=48+Math.random()*88;bolt=12+Math.random()*16;
 }
 function advance(dt){
  const w=current,cfg=Settings.values;
  w.time+=dt;
  if(!cfg.weather){
   w.rain=w.cloud=w.shade=w.storm=w.flash=rumble=0;w.wind=.12;
   return w;
  }
  remaining-=dt;
  if(remaining<=0)change(pick(Math.random()));
  const target=states[index],blend=1-Math.exp(-dt/3.3);
  for(const k of ["cloud","shade","rain","wind"])w[k]+=(target[k]-w[k])*blend;
  w.storm+=((index===4?1:0)-w.storm)*blend;
  w.flash=cfg.lightning?w.flash*Math.exp(-dt*5):0;
  if(index===4&&(bolt-=dt)<=0){
   if(cfg.lightning&&!matchMedia("(prefers-reduced-motion: reduce)").matches)w.flash=.18;
   rumble=1.4+Math.random()*1.7;bolt=17+Math.random()*24;
  }
  if(rumble>0&&(rumble-=dt)<=0)Sound.play("thunder");
  return w;
 }
 return {advance};
})();
