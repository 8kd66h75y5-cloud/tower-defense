"use strict";
// One job per branch. Durations use the game's 60 Hz clock.
function createRenovation(){
 const jobs=new Map(),layers=new Map();
 const lengths={wall:7,gate:5,towers:6,archers:4,size:8,hall:9};
 const ease=n=>n<=0?0:n>=1?1:n*n*(3-2*n);
 let resolution=0,remaining=0;
 function clear(key){
  for(const [name,entry] of layers){
   if(key&&entry.key!==key)continue;
   layers.delete(name);
   if(entry.canvas)entry.canvas.width=0;
   if(entry.owned){entry.from.width=0;if(entry.to)entry.to.width=0;}
  }

 }
 function reset(){clear();jobs.clear();remaining=0;}
 function begin(key,level,x,y,saved){
  if(jobs.has(key))return;
  jobs.set(key,{key,x,y,total:60*(lengths[key]+level-1),ticks:0,beat:22,beatIndex:0,p:0});
  const j=jobs.get(key);
  if(saved){
   j.ticks=saved.ticks;j.beat=saved.beat;j.beatIndex=saved.beatIndex;j.p=j.ticks/j.total;
  }
  remaining=Math.max(remaining,j.total-j.ticks);
  clear(key);
 }
 function advance(n,ranks){
  if(!remaining)return false;
  remaining=Math.max(0,remaining-n);
  let changed=false;
  for(const [key,j] of jobs){
   j.ticks+=n;j.p=j.ticks/j.total;
   if(j.ticks>=j.total){
    jobs.delete(key);ranks[key]++;changed=true;
    if(key==="size"&&jobs.has("archers"))jobs.get("archers").recruits=null;
    clear(jobs.size?key:undefined);
   }else if(j.ticks>=j.beat&&key!=="archers"){
    j.beat+=32+(j.ticks%13);
    Sound.play(j.p<.24?"timber":key==="gate"||j.beatIndex++%2?"hammer":"layStone",j);
   }
  }
  return changed;
 }
 function prepare(scale){
  if(scale!==resolution){clear();resolution=scale;}
 }
 // Precompute a staggered sequence of masonry courses. Only changing
 // patches are composited. Completed rows stay in the shared canvas.
 function part(name,key,paint,owned=true){
  let entry=layers.get(name);
  const job=jobs.get(key);
  if(!entry){
   const from=paint(false);
   entry={from,owned,key};
   layers.set(name,entry);
   if(job){
    const to=paint(true),canvas=document.createElement("canvas");
    canvas.width=from.width;canvas.height=from.height;
    const q=canvas.getContext("2d");
    q.drawImage(from,0,0);
    const patches=[],w=from.width,h=from.height;
    const cols={town:14,court:15,wall:14,gate:4,doors:3,hall:9,towers:3,stores:6}[name];
    const rows={town:14,court:15,wall:14,gate:6,doors:8,hall:7,towers:5,stores:6}[name];
    for(let i=0;i<cols;i++)for(let k=0;k<rows;k++){
     const x=Math.round(i*w/cols),y=Math.round(k*h/rows);
     const u=(i+.5)/cols,v=(k+.5)/rows;
     const noise=((i*43+k*71+i*k*37)%97)/97;
     let order=1-v;
     if(name==="court")order=.62*Math.abs(u-.5)*2+.38*Math.abs(v-.5)*2;
     if(name==="wall"||name==="stores")order=(Math.atan2(.5-v,.5-u)+Math.PI)/(2*Math.PI);
     if(name==="doors")order=Math.abs(v-.5)*2;
     const start=.08+order*.53+noise*.12+(name==="court"||name==="doors"?.08:0);
     patches.push({x,y,w:Math.round((i+1)*w/cols)-x,h:Math.round((k+1)*h/rows)-y,start,last:0});
    }
    Object.assign(entry,{to,canvas,q,patches});
   }
  }
  if(!job)return entry.from;
  const {q,from,to,patches}=entry;
  for(const tile of patches){
   if(tile.last===1||job.p<=tile.start)continue;
   const a=ease((job.p-tile.start)/.16);
   if(a===tile.last)continue;
   tile.last=a;
   const {x,y,w,h}=tile;
   q.clearRect(x,y,w,h);
   if(a<1){
    q.globalAlpha=1-a;
    q.drawImage(from,x,y,w,h,x,y,w,h);
    q.globalCompositeOperation="lighter";
   }
   q.globalAlpha=a;
   q.drawImage(to,x,y,w,h,x,y,w,h);
   q.globalCompositeOperation="source-over";q.globalAlpha=1;
  }
  return entry.canvas;
 }
 function progress(key){return ease(((jobs.get(key)?.p||0)-.07)/.86);}
 // Timber trestles, stacked material and a fixed number of dust wisps.
 function site(c,j,x,y,a,phase,zoom){
  const t=(j.p-phase)*1.25;
  if(t<=0||t>=1)return;
  c.save();c.translate(x,y);c.rotate(a);
  c.globalAlpha=ease(t*7)*ease((1-t)*6);
  c.fillStyle="#30231663";c.fillRect(-28,-7,61,24);
  for(let i=0;i<3;i++){
   c.fillStyle=i%2?"#745437":"#a77e50";c.fillRect(-27,9+i*3,26,2.7);
   c.fillStyle=i%2?"#a59c85":"#877f6d";c.fillRect(6+i*7,10,6,6);
  }
  if(t>.06){
   c.globalAlpha*=ease((t-.06)*6)*ease((.95-t)*7);
   c.lineWidth=2.6;c.strokeStyle="#51331d";
   c.beginPath();
   for(let i=-26;i<=26;i+=13){c.moveTo(i,-12);c.lineTo(i,8);}
   c.moveTo(-26,6);c.lineTo(0,-10);c.lineTo(26,6);c.stroke();
   for(const v of [-10,4]){
    c.fillStyle="#b68c56";c.fillRect(-29,v,58,3);
    c.fillStyle="#543824";c.fillRect(-29,v+3,58,1.5);
   }
   if(zoom>.22){
    c.globalAlpha*=.25;c.fillStyle="#ddd0ad";
    for(let i=0;i<4;i++){
     const f=(t*4+i*.29)%1;
     c.beginPath();c.arc(-20+i*13+f*7,-f*13,1+6*Math.sin(f*Math.PI),0,Math.PI*2);c.fill();
    }
   }
  }
  c.restore();
 }
 function effects(c,scale,z){
  for(const [key,j] of jobs){
   if(key==="gate")site(c,j,-354*scale,0,Math.PI/2,.08,z);
   if(key==="hall"){
    site(c,j,-95,72,0,0,z);site(c,j,95,-64,Math.PI,.1,z);
    site(c,j,14,140,0,.19,z);
   }
   if(key==="towers"||key==="wall"||key==="size"){
    if(key==="size"&&jobs.has("wall"))continue;
    for(let i=0;i<8;i++){
     const [x,y]=Castle.corners[i],[u,v]=Castle.corners[(i+1)%8];
     const m=key==="towers"?0:i===3?.22:.5;
     site(c,j,(x+(u-x)*m)*scale,(y+(v-y)*m)*scale,Math.atan2(v-y,u-x),i*.025,z);
    }
   }
  }
 }
 return {jobs,lengths,begin,advance,prepare,part,progress,effects,reset,
  get seconds(){return Math.ceil(remaining/60);}};
}
