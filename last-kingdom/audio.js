"use strict";
// Original procedural sound effects. Generate short PCM buffers once, on a gesture.
const Sound=(()=>{
 const cfg=Settings.values,voices=new Set(),buffers={},beds={};
 let ctx,master,effects,ambient,wildlife,noise,failed=false;
 const last={};
 const smooth=(param,v,t=.045)=>param.setTargetAtTime(v,ctx.currentTime,t);
 function channel(out){
  const g=ctx.createGain();g.gain.value=0;g.connect(out);return g;
 }
 function volume(){
  if(!ctx)return;
  smooth(master.gain,cfg.sound&&!document.hidden?cfg.master/100:0);
  smooth(effects.gain,cfg.effects/100);smooth(ambient.gain,cfg.ambient/100);
 }
 function sample(length,fn){
  const hz=24000,b=ctx.createBuffer(1,Math.ceil(hz*length),hz),a=b.getChannelData(0);
  let low=0;
  for(let i=0;i<a.length;i++){
   const t=i/hz,n=Math.random()*2-1;
   low+=.032*(n-low);
   a[i]=Math.max(-1,Math.min(1,fn(t,n,low)))*Math.min(1,i/96,(a.length-i)/480);
  }
  return b;
 }
 function bed(name,frequency,type,offset){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=channel(ambient);
  src.buffer=noise;src.loop=true;filter.type=type;filter.frequency.value=frequency;filter.Q.value=.55;
  src.connect(filter);filter.connect(g);src.start(0,offset);beds[name]={gain:g.gain,source:src,level:1};
 }
 function unlock(){
  if(failed||!cfg.sound)return;
  try{
   if(!ctx){
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return;
    ctx=new Context();
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-16;limiter.ratio.value=5;limiter.connect(ctx.destination);
    master=channel(limiter);effects=channel(master);ambient=channel(master);
    wildlife=channel(ambient);birdAt=ctx.currentTime+1+Math.random()*2;insectAt=ctx.currentTime+3+Math.random()*3;
    noise=sample(3.7,(_,n)=>n);
    bed("wind",270,"lowpass",0);bed("river",780,"lowpass",.8);
    bed("leaves",2900,"bandpass",1.6);bed("rain",4900,"highpass",2.5);
    buffers.release=sample(.21,(t,n)=>.26*Math.exp(-t*36)*Math.sin(1600*t-2200*t*t)+.12*n*Math.exp(-t*16));
    buffers.hit=sample(.17,(t,n,l)=>(.32*Math.sin(730*t)+l+.08*n)*Math.exp(-t*32));
    for(const kind of ["goblin","orc"]){
     const f=kind==="orc"?680:1230;
     buffers[kind]=sample(.33,(t,n,l)=>{
      const p=f*t*(1-.82*t)+.65*Math.sin(82*t);
      return (.18*Math.sin(p)+.1*Math.sin(2.07*p)+.19*l)*Math.sin(9.52*t)**2;
     });
    }
    buffers.horn=sample(2,(t,n,l)=>{
     const p=2*Math.PI*121*t-2.8*(1-Math.exp(-22*t))+.08*Math.sin(24*t);
     return (.26*Math.sin(p)+.14*Math.sin(2*p)+.07*Math.sin(3*p)+.032*Math.sin(4*p)+.04*l)*
      (1-Math.exp(-14*t))*Math.exp(-Math.max(0,t-.86)*3.3);
    });
    buffers.thunder=sample(4,(t,n,l)=>l*(.45+.35*Math.sin(6*t)**2)*Math.min(1,t*5)*Math.exp(-.65*t));
    volume();
   }
   if(ctx.state!=="running")ctx.resume().catch(()=>{});
  }catch{failed=true;ctx=null;}
 }
 function play(name){
  if(!ctx||ctx.state!=="running"||!cfg.sound||document.hidden)return;
  const signal=name==="horn",now=ctx.currentTime;
  if(!signal&&(voices.size>=7||now-(last[name]??-1)<(name==="release"?.075:.1)))return;
  if(voices.size>=8)return;
  const animal=fauna.includes(name);
  if(animal&&(!cfg.ambient||!cfg.master||voices.size>=4))return;
  const src=ctx.createBufferSource();src.buffer=animal?call(name):buffers[name];
  if(!signal)src.playbackRate.value=.93+Math.random()*.14;
  src.connect(animal?wildlife:name==="thunder"?ambient:effects);
  voices.add(src);last[name]=now;
  src.onended=()=>{voices.delete(src);src.disconnect();};
  src.start();
 }
 // Short original calls with independent timing, pitch glides and pauses.
 // Generate only the next call, never a repeating wildlife track.
 const fauna=["warbler","finch","thrush","cricket"];
 let birdAt=0,insectAt=0,rustleAt=0,previous=-1;
 function call(name){
  const insect=name==="cricket",kind=fauna.indexOf(name);
  const duration=insect?.058:[.097,.069,.17][kind]*(.84+Math.random()*.32);
  const pause=insect?.041:.04+Math.random()*.11;
  const count=insect?4+Math.floor(Math.random()*7):2+Math.floor(Math.random()*3);
  const chirps=Array.from({length:count},()=>.89+Math.random()*.22);
  const frequency=[2160,3370,1560,4210][kind]*(.9+Math.random()*.2);
  const period=duration+pause;
  return sample(count*period,(t,n)=>{
   const i=Math.floor(t/period),u=(t-i*period)/duration;
   if(u>=1||i>=count)return 0;
   const glide=insect?1:kind===0?1+.33*u-.29*u*u:kind===1?1-.19*u:1+.16*u;
   const phase=2*Math.PI*frequency*duration*u*glide*chirps[i]+.16*Math.sin(35*u);
   const env=Math.sin(Math.PI*u)**2;
   return env*(insect?.035*(Math.sin(phase)+.19*n):.103*(Math.sin(phase)+.14*Math.sin(2*phase)));
  });
 }
 function nature(w,river){
  const now=ctx.currentTime;
  smooth(wildlife.gain,w.wildlife, .4);
  if(now>=rustleAt){
   rustleAt=now+1.3+Math.random()*4.7;
   for(const name of ["leaves","river","wind"]){
    const bed=beds[name];
    bed.level=.6+Math.random()*.7;
    smooth(bed.source.playbackRate,.82+Math.random()*.36,.8);
   }
  }
  if(now>=birdAt){
   birdAt=now+3.4+Math.random()*8.8;
   if(w.wildlife>.08){
    previous=(previous+1+Math.floor(Math.random()*2))%3;
    play(fauna[previous]);
   }
  }
  if(now>=insectAt){
   insectAt=now+2.6+Math.random()*6.2;
   if(w.wildlife>.08)play("cricket");
  }
  smooth(beds.wind.gain,(.11+.35*w.wind)*beds.wind.level,.85);
  smooth(beds.river.gain,.34*river*beds.river.level,.65);
  smooth(beds.leaves.gain,(.013+.055*w.wind)*beds.leaves.level,.6);
  smooth(beds.rain.gain,.13*w.rain,.4);
 }
 let next=0;
 function mix(w,river){
  if(!ctx||ctx.state!=="running"||ctx.currentTime<next)return;
  next=ctx.currentTime+.12;
  nature(w,river);
 }
 function stop(){
  for(const src of voices)src.stop();
  voices.clear();
 }
 for(const type of ["click","touchend","keydown"])document.addEventListener(type,unlock,true);
 document.addEventListener("visibilitychange",()=>{
  volume();
  if(document.hidden&&ctx)ctx.suspend().catch(()=>{});
  else if(ctx)unlock();
 });
 return {unlock,volume,play,mix,stop};
})();
