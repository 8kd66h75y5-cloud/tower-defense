"use strict";
// All emitters use coordinates in the original painting, including when cropped.
const Panorama=(()=>{
 const land=document.getElementById("land"),canvas=document.getElementById("breeze");
 const q=canvas.getContext("2d"),W=1672,H=941;
 const still=matchMedia("(prefers-reduced-motion: reduce)");
 let dirty=true,last=-1,time=0;
 function resize(){
  const w=innerWidth,h=innerHeight,vertical=h>w;
  const panel=Math.max(202,w*.24);
  const scale=vertical?Math.max(w/W,h*.63/H):Math.max((w-.65*panel)/W,h/H);
  const width=W*scale,height=H*scale;
  land.style.width=width+"px";land.style.height=height+"px";
  land.style.top=vertical?"0":(h-height)*.42+"px";
  land.style.left=(vertical?(w-width)*.25:Math.min(0,(w-panel-.78*width)*.5))+"px";
  const density=Math.min(1,scale*Math.min(1.45,devicePixelRatio));
  canvas.width=Math.round(W*density);canvas.height=Math.round(H*density);
  q.setTransform(density,0,0,density,0,0);
  dirty=false;
 }
 addEventListener("resize",()=>dirty=true);
 document.addEventListener("visibilitychange",()=>{last=-1;});
 function haze(color){
  const a=document.createElement("canvas");a.width=a.height=96;
  const c=a.getContext("2d"),g=c.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,color);g.addColorStop(1,"transparent");
  c.fillStyle=g;c.fillRect(0,0,96,96);return a;
 }
 const smoke=haze("#e5dbca"),shade=haze("#393e42"),light=haze("#ffdc99");
 const vents=[[924,473],[1027,546],[1257,565],[1101,518]];
 const grass=Array.from({length:160},(_,i)=>{
  const x=i<100?644+Math.random()*490:Math.random()*340;
  return {x,y:930+Math.random()*50,h:32+Math.random()*123,bend:6+Math.random()*57};
 });
 function frame(ms){
  if(document.hidden)return;
  Sound.menuMix();
  if(!dirty&&last>=0&&(still.matches||ms-last<32))return;
  if(dirty)resize();
  if(last>=0)time+=Math.min(.1,(ms-last)/1000);
  last=ms;
  const t=time;
  q.clearRect(0,0,W,H);
  q.globalAlpha=.065+.05*Math.sin(t*.38);
  q.drawImage(light,70,-280,1250,1190);
  // Long shallow billows above the ridgeline.
  for(let i=0;i<17;i++){
   const x=(t*8+i*329)%2260-490;
   q.globalAlpha=.14+.06*Math.sin(i*3+t*.3);
   q.drawImage(i%3?shade:smoke,x,-80+i*49%184,410,142);
  }
  for(const [x,y] of vents)for(let i=0;i<11;i++){
   const u=(i/11+t*.18+x*.01)%1,r=9+u*52;
   q.globalAlpha=.22*(1-u);
   q.drawImage(smoke,x-r*.5+u*(52+9*Math.sin(t+y+u*6)),y-86*u-r/2,r,r);
  }
  q.strokeStyle="#26231d";q.lineWidth=1.6;
  for(let i=0;i<7;i++){
   const x=1360-(t*32+i*26+590)%1530;
   const y=188+30*Math.sin(i*2.35)+23*Math.sin(t*.44+i*.5)+.047*(x-720);
   const wing=Math.sin(t*5+i)*4-2;
   q.globalAlpha=.8;q.beginPath();q.moveTo(x-6,y+wing);
   q.quadraticCurveTo(x-2,y-2,x,y+1);q.quadraticCurveTo(x+2,y-2,x+6,y+wing);q.stroke();
  }
  q.globalAlpha=.53;
  for(let i=0;i<grass.length;i++){
   const {x,y,h,bend}=grass[i],wind=9*Math.sin(t*1.65+x*.015)+6*Math.sin(t*.93+x*.02);
   q.strokeStyle=i%3?"#c18a48":"#563920";q.lineWidth=i%2?1.4:2;
   q.beginPath();q.moveTo(x,y);q.quadraticCurveTo(x+8,y-h*.78,x+bend+wind,y-h);q.stroke();
  }
  for(let i=0;i<8;i++){
   const u=(t*.075+i*.387)%1,x=45+i*61+u*370+37*Math.sin(t*1.45+i),y=80+u*850;
   q.globalAlpha=Math.min(.91,u*9,(1-u)*7);
   q.fillStyle=i%2?"#b76b23":"#d89845";
   q.beginPath();q.ellipse(x,y,5.3,.65+2.25*Math.abs(Math.sin(t*3+i)),t*1.8+i,0,Math.PI*2);q.fill();
  }
  q.globalAlpha=1;
 }
 return {frame};
})();
