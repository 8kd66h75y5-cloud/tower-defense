"use strict";
// Original Sound recordings and custom foley. Entries are [offset, duration, gain]
// in one mono audio sprite, with silent guards between adjacent recordings.
const SoundClips={"horn":[[0.1,2.84,0.58]],"river":[[3.04,6.5,0.75]],"leaves":[[9.64,5.5,0.9]],"rain":[[15.24,6.5,0.82]],"thunder":[[21.84,4.56,0.68]],"birds":[[26.5,1.8,0.19],[28.4,1.97221,0.19],[30.47221,1.33333,0.19],[31.90554,0.95121,0.19]],"release":[[32.95675,0.18,0.39],[33.92675,0.18,0.39],[34.89675,0.18,0.39]],"hit":[[33.23675,0.21,0.34],[34.20675,0.21,0.34],[35.17675,0.21,0.34]],"flight":[[33.54675,0.28,0.13],[34.51675,0.28,0.13],[35.48675,0.28,0.13]],"goblinTalk":[[35.86675,0.39521,0.245],[36.36196,0.37888,0.245],[36.84083,0.30283,0.245],[37.24367,0.75904,0.245],[38.10271,0.13192,0.245],[38.33463,0.34704,0.245],[45.49392,0.96,0.23]],"goblin":[[38.78167,0.269,0.32],[39.15067,0.269,0.32]],"orcTalk":[[39.51967,0.3805,0.245],[40.00017,0.62067,0.245],[40.72083,0.42079,0.245],[41.24162,0.90354,0.245],[42.24517,0.25183,0.245],[42.597,0.56225,0.245],[44.22725,1.16667,0.23]],"orc":[[43.25925,0.384,0.32],[43.74325,0.384,0.32]]};
const Sound=(()=>{
 const cfg=Settings.values,voices=new Set(),buffers={},beds={},last={},previous={};
 let ctx,master,effects,ambient,wildlife,bank,pendingHorn=false;
 let padding=0;
 let cx=0,cy=0,zoom=0,half=1,next=0,birdAt=0,insectAt=0,rustleAt=0;
 const cries=fetch("goblins.wav?v=13").then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
 const cuts=[[0,7631],[7631,8755],[16386,14420],[30806,6424],[37230,6759],[43989,9081],[53070,8308],[61378,13798]];
 function goblins(decoded){
  const hz=decoded.sampleRate,pcm=decoded.getChannelData(0);
  takesByEvent.goblin=cuts.map(([offset,count])=>{
   const first=Math.round(offset*hz/16000);
   const b=ctx.createBuffer(1,Math.round(count*hz/16000),hz);
   b.getChannelData(0).set(pcm.subarray(first,first+b.length));return b;
  });
 }
 const bytes=fetch("sounds.mp3?v=11s").then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
 const smooth=(param,v,t=.045)=>param.setTargetAtTime(v,ctx.currentTime,t);
 const random=(a,b)=>a+Math.random()*(b-a);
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
 function channel(out){
  const g=ctx.createGain();g.gain.value=0;g.connect(out);return g;
 }
 function volume(){
  if(!ctx)return;
  smooth(master.gain,cfg.sound&&!document.hidden?cfg.master/100:0);
  smooth(effects.gain,cfg.effects/100);smooth(ambient.gain,cfg.ambient/100);
 }
 function spatial(out){
  const p=ctx.createStereoPanner?.();
  if(p)p.connect(out);
  return {gain:channel(p||out),p};
 }
 function level(bus,v,pan,t){
  smooth(bus.gain.gain,v,t);
  if(bus.p)smooth(bus.p.pan,pan,Math.min(.15,t));
 }
 function pan(x){return .78*Math.tanh((x-cx)*zoom/half);}
 function distance(x,y){
  const d=Math.hypot(x-cx,y-cy);
  const reach=Math.min(1050,240+half/Math.max(.2,zoom));
  const u=Math.min(1,d/reach);
  return (1-u*u*(3-2*u))*Math.min(1,zoom*1.65)**1.65;
 }
 function bed(name,buffer,offset,duration){
  const b=beds[name]=spatial(ambient);
  const src=b.source=ctx.createBufferSource();
  src.buffer=buffer;src.loop=true;src.loopStart=offset;src.loopEnd=offset+duration;
  src.connect(b.gain);src.start(0,offset);b.level=1;
 }
 // Five soft, non-metallic takes per event. Keep the existing spatial
 // buses and channel limits. Each buffer is created only once per session.
 const takesByEvent={order:[],boots:[],clash:[],hammer:[],layStone:[],timber:[],release:[],flight:[],hit:[],crack:[],splinter:[],masonry:[],collapse:[]};
 // Short woody fractures and overlapping, progressively smaller stone falls.
 function fractures(){
  for(const name of ["crack","splinter","masonry","collapse"]){
   const stone=name==="masonry"||name==="collapse",final=name==="collapse"||name==="splinter";
   const length=stone?(final?1.95:.56):(final?.85:.34);
   const count=stone?(final?46:10):(final?17:5);
   const b=ctx.createBuffer(1,Math.ceil(24000*length),24000),data=b.getChannelData(0);
   for(let j=0;j<count;j++){
    const start=j?Math.floor(b.length*random(0,.82)):0;
    const hz=random(1,1.9)*(stone?69:185),decay=stone?random(13,36):random(29,93);
    let mid=0,low=0;
    for(let i=0;i<24000*6/decay&&i+start<data.length;i++){
     const t=i/24000,n=Math.random()*2-1;
     mid+=(stone?.16:.53)*(n-mid);low+=.039*(n-low);
     const ring=Math.sin(6.283*hz*t*(1-.36*t));
     const grit=stone?mid*.55+low*1.7:mid*.68+n*.13;
     data[start+i]+=(grit+ring*(stone?.28:.15))*Math.exp(-t*decay)*Math.min(1,i/19);
    }
   }
   let peak=.001;
   for(let i=0;i<data.length;i++)peak=Math.max(peak,Math.abs(data[i]));
   for(let i=0;i<data.length;i++)data[i]*=(final?.69:.37)/peak*Math.min(1,(data.length-i)/950);
   takesByEvent[name].push(b);
  }
 }
 // Short, damped impacts. Precompute three takes per material.
 function workSounds(){
  for(let i=0;i<3;i++){
   const k=1+i*.086;
   takesByEvent.boots.push(sample(.17,(t,n,low)=>.23*(low+n*.13)*Math.exp(-27*t)));
   takesByEvent.clash.push(sample(.23,(t,n,low)=>.15*(Math.sin(t*920*k)+.47*Math.sin(t*3210*k)+low+n*.42)*Math.exp(-21*t)));
   takesByEvent.order.push(sample(.26,(t,n,low)=>.18*(low+Math.sin(1440*t*k))*Math.exp(-21*t)+.12*n*Math.exp(-52*Math.abs(t-.09))));
   takesByEvent.hammer.push(sample(.15,(t,n,low)=>{
    const u=t*k;
    return (.54*Math.sin(1650*u)+.31*Math.sin(2910*u)+low*1.6)*Math.exp(-41*u)
     +n*.34*Math.exp(-137*u);
   }));
   takesByEvent.timber.push(sample(.24,(t,n,low)=>{
    const u=t*k;
    return (.48*Math.sin(830*u)+.22*Math.sin(2150*u)+low*1.7)*Math.exp(-23*u)
     +.24*n*Math.exp(-90*Math.abs(u-.057));
   }));
   takesByEvent.layStone.push(sample(.29,(t,n,low)=>{
    const u=t*k;
    return (low*2.7+.51*Math.sin(620*u))*Math.exp(-24*u)
     +(.23*n+.4*low)*Math.exp(-26*Math.abs(u-.062));
   }));
  }
 }
 function bowSounds(){
  for(let i=0;i<5;i++){
   let fibre=0,air=0,body=0;
   const length=.108+i*.008;
   takesByEvent.release.push(sample(length,(t,n,low)=>{
    fibre+=(.21+.026*i)*(n-fibre);
    const u=t/length;
    const flex=Math.sin(6.283*(203+14*i)*t*(1-2.6*t));
    return (.56*(fibre-low)+.115*flex)*Math.min(1,t/.005)*Math.exp(-4.9*u);
   }));
   takesByEvent.flight.push(sample(.28,(t,n,low)=>{
    air+=(.27+.02*i)*(n-air);
    const u=t/.28;
    const breath=.047*Math.sin(6.283*(1380+85*i)*t*(1-.23*u));
    return (.43*(air-low)+breath)*Math.sin(Math.PI*u)**2;
   }));
   takesByEvent.hit.push(sample(.135+i*.009,(t,n,low)=>{
    body+=(.064+.008*i)*(n-body);
    return (body*.73+low*.42)*Math.min(1,t/.011)*Math.exp(-t*(23+i));
   }));
  }
 }
 // Render two signal variants and the class foley once, from the game's
 // original voice and horn recordings. Each variation uses one voice slot.
 function siegeSounds(pcm,hz){
  for(const name of ["alarm","challenge"]){
   const boss=name==="challenge";
   takesByEvent[name]=[sample(boss?3.8:2.55,(t,n,low)=>{
    const u=boss?t*.76:t<1.04?t*1.35:(t-1.04)*1.12;
    const edge=boss?1:Math.min(1,Math.abs(t-1.04)*12);
    const i=Math.floor((.1+padding+Math.min(2.82,u))*hz);
    const echo=pcm[i-Math.floor(hz*.09)]||0;
    return edge*(pcm[i]*.42+echo*.12+low*.09);
   })];
  }
  for(const kind of ["armor","breaker","shaman","chief"]){
   for(const suffix of ["","Talk"]){
    const base=SoundClips[(kind==="shaman"?"goblin":"orc")+suffix];
    takesByEvent[kind+suffix]=base.map(([start,duration,gain],i)=>{
     const p=Math.floor((start+padding)*hz);
     return sample(duration,(t,n,low)=>{
      const j=p+Math.floor(t*hz),v=pcm[j],echo=t>.07?pcm[j-Math.floor(.07*hz)]:0;
      const a=(340+i*37)*t*2*Math.PI;
      const texture=kind==="armor"?(.12*Math.sin(a*2.7)+.21*n)*Math.exp(-t*18):
       kind==="breaker"?(.43*low+.18*Math.sin(a*.32))*Math.exp(-t*10):
       kind==="shaman"?echo*.43+v*.2*Math.sin(t*46):echo*.38+Math.tanh(4*v)*.26;
      return gain*(v+texture);
     });
    });
   }
  }
 }
 function ready(decoded){
  bank=decoded;
  // Measure decoder delay against the first sharp bow attack, preceded
  // by a silent guard. Keep the horn's gradual breath intact.
  const pcm=decoded.getChannelData(0),hz=decoded.sampleRate;
  const anchor=SoundClips.release[0][0];
  let i=Math.floor((anchor-.015)*hz);
  while(i<(anchor+.075)*hz&&Math.abs(pcm[i])<.025)i++;
  padding=Math.max(0,Math.min(.06,i/hz-anchor-.0005));
  for(const name of ["river","leaves","rain"]){
   const [start,len]=SoundClips[name][0];
   bed(name,bank,start+padding,len);
  }
  siegeSounds(pcm,hz);
  if(pendingHorn){const cue=pendingHorn;pendingHorn=false;play(cue);}
 }
 // The menu shares the unlocked context, limiter and existing volume buses.
 let inMenu=true,score=null,music=null,loading=false,nextCue=0,nextTown=0;
 function menuStart(){
  if(!ctx||!inMenu||!cfg.sound||music)return;
  if(!score){
   if(loading)return;
   loading=true;
   fetch("vigil.mp3").then(r=>r.arrayBuffer()).then(bytes=>
    ctx.decodeAudioData(bytes,b=>{score=b;loading=false;menuStart();},()=>{loading=false;})
   ).catch(()=>{loading=false;});
   return;
  }
  const src=ctx.createBufferSource(),gain=channel(ambient);
  src.buffer=score;src.loop=true;src.connect(gain);src.start();
  music={src,gain};smooth(gain.gain,document.getElementById("prologue")?.open ? .28 : .56,.63);
  src.onended=()=>{src.disconnect();gain.disconnect();};
 }
 function menuFade(){
  inMenu=false;
  if(!ctx)return;
  if(music){
   smooth(music.gain.gain,0,.14);music.src.stop(ctx.currentTime+.75);music=null;
  }
  smooth(wildlife.gain,0,.11);
  for(const name in beds)smooth(beds[name].gain.gain,0,.15);
 }
 function menuReturn(){
  inMenu=true;nextCue=0;menuStart();
 }
 function cue(buffer,dest,amount,rate){
  const node=ctx.createBufferSource(),gain=channel(dest);
  node.buffer=buffer;node.playbackRate.value=rate;gain.gain.value=amount;
  node.connect(gain);node.onended=()=>{node.disconnect();gain.disconnect();};node.start();
 }
 function menuClick(){
  if(ctx&&cfg.sound&&cfg.effects)cue(takesByEvent.timber[0],effects,.32,1.8);
 }
 function menuMix(){
  if(!ctx||!inMenu||!cfg.sound||ctx.state!=="running"||ctx.currentTime<nextCue)return;
  const now=ctx.currentTime;nextCue=now+.65;
  smooth(wildlife.gain,.5,.5);
  for(const name in beds){
   const gain=name==="wind"?.21:name==="leaves"?.08:0;
   smooth(beds[name].gain.gain,gain,.7);
  }
  if(now>=birdAt&&bank){birdAt=now+random(6,14);play("birds");}
  if(now>=nextTown){
   nextTown=now+random(3,8);
   cue(takesByEvent.hammer[1],wildlife,.15,random(.74,.97));
  }
 }
 function unlock(){
  if(document.hidden||document.getElementById("resumeGame")?.open)return;
  if(!cfg.sound)return;
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return;
  if(!ctx){
   try{ctx=new Context();}catch{return;}
   const limiter=ctx.createDynamicsCompressor();
   limiter.threshold.value=-16;limiter.ratio.value=5;limiter.connect(ctx.destination);
   master=channel(limiter);effects=channel(master);ambient=channel(master);
   wildlife=channel(ambient);
   birdAt=random(1,3);insectAt=random(2,5);
   volume();
   cries.then(data=>{if(data)ctx.decodeAudioData(data,goblins,()=>{});});
   bytes.then(data=>{
    if(data)ctx.decodeAudioData(data,ready,()=>console.warn("Audio sprite unavailable"));
   });
   // Independent turbulence bands with a slowly varying envelope.
   let lo=0,mid=0;
   bowSounds();fractures();workSounds();
   buffers.wind=sample(6,(t,n)=>{
    lo+=.016*(n-lo);mid+=.089*(n-mid);
    return (.8+.13*Math.cos(3.14*t)+.07*Math.sin(5.24*t))*(mid-.8*lo);
   });
   bed("wind",buffers.wind,0,6);
   for(let i=0;i<3;i++){
    const f=3810+i*273;
    buffers["cricket"+i]=sample(.58+i*.105,(t,n)=>{
     const u=t%.106;
     return u>.057?0:.05*Math.sin(Math.PI*u/.057)**2*(Math.sin(6.283*f*t)+.13*n);
    });
   }
  }
  if(ctx.state!=="running")ctx.resume().catch(()=>{});
  if(document.body.classList.contains("intro"))menuStart();
 }
 function play(name,at=null,duration=0){
  if(!ctx||!cfg.sound||document.hidden)return;
  const horn=name==="horn"||name==="alarm"||name==="challenge",now=ctx.currentTime;
  if(!bank){if(horn)pendingHorn=name;return;}
  const work=name==="hammer"||name==="timber"||name==="layStone";
  if(work){
   if(now-(last.work??-1)<.16)return;
   let playing=0;
   for(const v of voices)if(v.work&&++playing>=2)return;
  }
  const spec=Enemies.classes[name.replace(/Talk$/,"")],creature=!!spec;
  if(creature){
   let count=0;
   for(const v of voices)if(v.creature&&++count>=3)return;
  }
  const nature=name==="birds"||name==="cricket",weather=name==="thunder";
  if(!(nature||weather?cfg.ambient:cfg.effects)||!cfg.master)return;
  const strength=at?distance(at.x,at.y):1;
  if(strength<.025)return;
  const interval=name==="release"?.085:name==="hit"?.095:name==="flight"?.18:.32;
  const damage=name==="crack"||name==="splinter"||name==="masonry"||name==="collapse";
  if(!horn&&!damage&&(voices.size>=7||now-(last[name]??-5)<interval))return;
  if(horn&&voices.size>=8){
   const oldest=voices.values().next().value;
   oldest.src.stop();voices.delete(oldest);
  }
  if(voices.size>=8)return;
  const takes=takesByEvent[name],clips=takes?null:SoundClips[name],count=takes?.length||clips?.length||3;
  let index=Math.floor(Math.random()*count);
  if(count>1&&index===previous[name])index=(index+1)%count;
  previous[name]=index;
  const [offset,len,gain]=clips?clips[index]:[0,takes?.[index].duration,name==="flight"?.29:name==="release"?.64:name==="goblin"?.32:1];
  const src=ctx.createBufferSource(),bus=spatial(nature?wildlife:weather?ambient:effects);
  src.buffer=takes?takes[index]:clips?bank:buffers["cricket"+index];
  src.playbackRate.value=duration?len/duration:horn?1:(spec?.voice||1)*random(.91,1.08);
  const base=(work ? .20 : gain)*(horn?1:random(.74,1));
  bus.gain.gain.value=base*strength;
  if(bus.p&&at)bus.p.pan.value=pan(at.x);
  src.connect(bus.gain);
  const voice={src,bus,base,at,name,creature,work};
  if(work)last.work=now;
  voices.add(voice);last[name]=now;
  src.onended=()=>{voices.delete(voice);src.disconnect();bus.gain.disconnect();bus.p?.disconnect();};
  if(clips)src.start(0,offset+padding,len);else src.start();
  return voice;
 }
 function flight(a,rate){
  if(!bank||!cfg.sound||distance(a.x,a.y)<.025)return;
  if(!play("release",{x:a.x,y:a.y}))return;
  const length=a.duration/rate;
  if(length>.075)a.sound=play("flight",a,length);
 }
 function speed(rate){
  for(const v of voices)if(v.name==="flight"&&v.at.sound===v)
   v.src.playbackRate.value=.28*rate/v.at.duration;
 }
 function landed(a){
  if(a.sound){a.sound.src.stop();a.sound=null;}
  if(bank&&cfg.sound&&distance(a.x+a.dx,a.y+a.dy)>=.025)play("hit",{x:a.x+a.dx,y:a.y+a.dy});
 }
 // One conversation for the whole horde. Pick a nearby speaker, then
 // sometimes answer from a different group, without a timer per enemy.
 let talkAt=0,reply=false,speaker=null;
 function chatter(foes,now){
  if(now<talkAt||zoom<.16||!foes.length||!cfg.effects)return;
  let chosen=null,best=0;
  for(let i=0;i<foes.length;i++){
   const f=foes[i];
   if(f.hp<=0||f===speaker&&reply)continue;
   const weight=distance(f.x,f.y)*(f.kind==="orc"?.72:1)*random(.45,1);
   if(weight>best){best=weight;chosen=f;}
  }
  if(best<.04){talkAt=now+.25;return;}
  const voice=play(chosen.kind+"Talk",chosen);
  if(!voice){talkAt=now+.28;return;}
  speaker=chosen;
  reply=!reply&&foes.length>1&&Math.random()<.54;
  talkAt=now+(reply?random(1.3,1.9):random(2.4,5.3));
 }
 function listener(x,y,z,width){cx=x;cy=y;zoom=z;half=width*.5;}
 function mix(w,river,grove,foes,x,y,z,width,paused,rate){
  listener(x,y,z,width);
  if(!ctx||!bank||ctx.state!=="running"||ctx.currentTime<next||!cfg.sound)return;
  const now=ctx.currentTime;next=now+.065;
  for(const v of voices){
   if(!v.at)continue;
   const pos=v.at;
   let x=pos.x,y=pos.y;
   if(v.name==="flight"){
    if(pos.sound!==v)continue;
    const u=pos.t/pos.duration;
    x+=pos.dx*u;y+=pos.dy*u-pos.arc*u*(1-u);
    v.src.playbackRate.value=.28*rate/pos.duration;
   }
   level(v.bus,v.base*distance(x,y),pan(x),.055);
  }
  if(!paused)chatter(foes,now);
  const tree=zoom>.1?grove():null,forest=tree?distance(tree.x,tree.y):0;
  if(now>=rustleAt){
   rustleAt=now+random(1.5,5);
   for(const name in beds){
    const bed=beds[name];bed.level=random(.78,1.17);
    smooth(bed.source.playbackRate,random(.9,1.09),.8);
   }
  }
  const life=w.wildlife;
  smooth(wildlife.gain,life,.42);
  if(now>=birdAt){
   birdAt=now+random(3.6,9.1)/Math.max(.5,life);
   if(life>.12&&forest>.03)play("birds",tree);
  }
  if(now>=insectAt){
   insectAt=now+random(3,7)/Math.max(.5,life);
   if(life>.15&&forest>.03)play("cricket",tree);
  }
  level(beds.wind,(.082+.34*w.gust)*beds.wind.level,0,.7);
  level(beds.river,.53*distance(river,cy)*beds.river.level,pan(river),.32);
  level(beds.leaves,forest*(.21+.53*w.gust+.2*w.rain)*beds.leaves.level,tree?pan(tree.x):0,.35);
  level(beds.rain,.66*w.rain*beds.rain.level,0,.4);
 }
 function stop(){
  for(const v of voices)v.src.stop();
  voices.clear();pendingHorn=reply=false;speaker=null;talkAt=0;
 }
 for(const type of ["click","touchend","keydown"])document.addEventListener(type,unlock,true);
 document.addEventListener("visibilitychange",()=>{
  volume();
  if(document.hidden&&ctx)ctx.suspend().catch(()=>{});
  else if(ctx)unlock();
 });
 function suspend(){if(ctx)ctx.suspend().catch(()=>{});}
 return {prologue(){if(music)smooth(music.gain.gain,.28,.8);},menuReturn,menuFade,menuClick,menuMix,suspend,speed,unlock,listener,volume,play,mix,stop,flight,landed};
})();
