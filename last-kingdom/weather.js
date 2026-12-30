"use strict";
const Weather=(()=>{
 // Sun, overcast, drizzle, downpour, thunderstorm.
 const states=[
  {cloud:.2,shade:0,rain:0,wind:.14,sun:1,wildlife:1,storm:0},
  {cloud:.63,shade:.075,rain:0,wind:.27,sun:.22,wildlife:.38,storm:0},
  {cloud:.78,shade:.11,rain:.24,wind:.36,sun:0,wildlife:0,storm:0},
  {cloud:.93,shade:.16,rain:.72,wind:.56,sun:0,wildlife:0,storm:0},
  {cloud:1,shade:.2,rain:1,wind:.84,sun:0,wildlife:0,storm:1}
 ];
 const current={time:0,flash:0,...states[0]};
 let index=0,remaining=0,bolt=0,rumble=0,from=states[0],elapsed=0;
 function pick(r){return r<.4?0:r<.7?1:r<.88?2:r<.97?3:4;}
 function change(i){
  from={...current};elapsed=0;
  index=i;remaining=48+Math.random()*88;bolt=16+Math.random()*16;
 }
 function ease(t){
  const u=Math.max(0,Math.min(1,t));
  return u*u*(3-2*u);
 }
 const fields=Object.keys(states[0]);
 function advance(dt){
  const w=current,cfg=Settings.values;
  w.time+=dt;
  if(!cfg.weather){
   Object.assign(w,states[0]);w.cloud=w.flash=rumble=remaining=0;
   return w;
  }
  remaining-=dt;
  if(remaining<=0)change(pick(Math.random()));
  elapsed+=dt;
  const target=states[index],coming=!from.rain&&target.rain>0,clearing=from.rain>0&&!target.rain;
  // The front arrives before precipitation. When it leaves, the order reverses.
  const light=ease((elapsed-(clearing?6:0))/10);
  const rain=ease((elapsed-(coming?9:0))/(clearing?6:7));
  for(const key of fields){
   const f=key==="rain"?rain:light;
   w[key]=from[key]+(target[key]-from[key])*f;
  }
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
