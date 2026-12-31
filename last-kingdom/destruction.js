"use strict";
// Static masonry and debris are painted once per stage and resolution.
// Animation time is in real seconds, independent of the wave speed.
function createDestruction(gateX,hallX,y,paintHall,paintGate,flag,depth,width,hallScale=1){
 const cache=new Map(),endTime=2.15;
 const gate={x:gateX,y,stone:false},hall={x:hallX,y,stone:true};
 const clamp=t=>Math.max(0,Math.min(1,t));
 const dust=document.createElement("canvas");
 dust.width=dust.height=64;
 const brush=dust.getContext("2d"),grad=brush.createRadialGradient(32,32,1,32,32,32);
 grad.addColorStop(0,"#c0ab8cee");grad.addColorStop(.55,"#b7a08583");grad.addColorStop(1,"#a8977900");
 brush.fillStyle=grad;brush.fillRect(0,0,64,64);
 function reset(){
  for(const b of [gate,hall]){b.stage=0;b.time=3;b.bits=[];}
 }
 reset();
 function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 }
 const stageFor=ratio=>ratio<=0?4:ratio<=.25?3:ratio<=.5?2:ratio<=.75?1:0;
 function restore(g,h){
  reset();gate.stage=stageFor(g);hall.stage=stageFor(h);
 }
 function change(b,ratio){
  const stage=stageFor(ratio);
  if(stage===b.stage)return;
  b.stage=stage;b.time=0;
  const r=random(848*stage),stone=b.stone,fall=stage===4;
  const count=fall?(stone?36:20):stage*4;
  b.bits.length=0;
  for(let i=0;i<count;i++){
   const x=stone?(fall?(r()-.5)*245:stage===1?-121:stage===2?-59:99):r()*15-9;
   const v=stone?(r()-.5)*120:(r()-.5)*39;
   b.bits.push({x,y:v,dx:(r()-.5)*(stone?46:32),dy:7+r()*(stone?37:16),
    size:1.3+r()*3,spin:r()*5-2.5,delay:fall&&stone?.12+.76*(1-Math.abs(x)/130)+r()*.22:r()*.18,
    life:.28+r()*.32});
  }
  Sound.play(stone?(fall?"collapse":"masonry"):(fall?"splinter":"crack"),b);
 }
 function advance(dt){
  gate.time+=dt;hall.time+=dt;
  return hall.stage===4&&hall.time>=endTime;
 }
 function line(q,color,width,...pts){
  q.beginPath();q.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)q.lineTo(pts[i],pts[i+1]);
  q.strokeStyle=color;q.lineWidth=width;q.stroke();
 }
 function chip(q,x,v,w,h,angle,wood,r){
  q.save();q.translate(x,v);q.rotate(angle);
  q.fillStyle="#302b24a3";q.fillRect(-w/2+1,-h/2+2,w,h);
  q.fillStyle=wood?"#52361f":"#514c41";q.fillRect(-w/2,-h/2,w,h+1);
  q.fillStyle=wood?(r()<.5?"#885b33":"#674428"):(r()<.5?"#a39c87":"#817b6a");
  q.fillRect(-w/2,-h/2,w,h*.75);
  q.fillStyle=wood?"#b68b53":"#c2baa4";q.fillRect(-w/2,-h/2,w*.84,.8);q.restore();
 }
 function rubble(q,r,x,v,w,h,n,wood){
  for(let i=0;i<n;i++)chip(q,x+(r()-.5)*w,v+(r()-.5)*h,3+r()*8,2+r()*4,r()*3,wood,r);
 }
 function gateArt(q,s,detail,r){
  if(s<4)paintGate(q);
  if(!s)return;
  if(s<4){
   line(q,"#412715",1.6,-11,-13,-5,-11,-7,-9,4,-8,0,-6,6,-5);
   line(q,"#cc9b60",.75,-10,-12,-6,-10,1,-9);
   line(q,"#311e13",1.5,-9,2,-2,4,0,2,7,3);
  }
  if(s>=2&&s<4){
   q.fillStyle="#30261c";q.fillRect(-12,-7,22,10);
   line(q,"#a47545",3,-11,-4,-3,-5,1,-3);
   line(q,"#a47545",3,9,0,2,1);
   line(q,"#393a33",4,-11,6,6,11);
   line(q,"#94866c",1,-11,5,6,10);
  }
  if(s===3){
   q.clearRect(-14,-16,28,30);
   for(let i=-1;i<=1;i+=2){
    chip(q,-4,i*13,18,4,i*.52,true,r);
    line(q,"#38372f",3,21,i*17,15,i*8,18,i*2);
   }
   line(q,"#474335",4,-11,-17,-7,17);
  }
  if(s===4){
   for(const d of [-1,1]){
    line(q,"#343530",3,21,24*d,15,17*d,24,14*d);
    chip(q,-7,d*18,23,5,d*.28,true,r);
   }
  }
  if(s>=2)for(const d of [-1,1])rubble(q,r,s===4?0:-20,d*18,s===4?57:16,9,detail?s*3:s,true);
 }
 function cave(q,r,x,v,w,h,detail){
  q.save();q.translate(x,v);
  q.beginPath();
  for(let i=0;i<20;i++){
   const a=i*Math.PI/10,f=.7+r()*.33;
   q.lineTo(w*f*Math.cos(a),h*f*Math.sin(a));
  }
  q.closePath();q.fillStyle="#211e19";q.fill();q.strokeStyle="#373530";q.lineWidth=3;q.stroke();q.clip();
  for(let i=-w;i<w;i+=12){
   line(q,"#48301e",6,i,-h,i+7,h);
   line(q,"#906744",2,i,-h,i+3,r()*h);
  }
  if(detail)rubble(q,random(419),0,h*.53,w*2,h*.6,16,false);
  q.restore();
 }
 function hallArt(q,s,detail,r){
  if(s<4)paintHall(q);
  if(!s)return;
  if(s<4){
   for(const side of [-1,1]){
    q.save();q.scale(side,1);
    line(q,"#38332b",2,133,-37,122,-31,125,-24,113,-15,117,-9,111,1);
    line(q,"#423d34",1.5,124,-25,130,-20,127,-15);
    line(q,"#453c31",2,88,98,79,91,82,84,71,77,73,71);
    if(detail)line(q,"#e3d6b7",.9,132,-35,124,-30,127,-24);
    q.restore();
   }
  }
  if(s>=2&&s<4){
   cave(q,r,-57,8,36,29,detail);
   rubble(q,random(211),-121,88,61,34,detail?23:9,false);
   chip(q,-72,28,61,5,.54,true,r);
  }
  if(s===3){
   q.clearRect(93,20,65,87);
   cave(q,r,65,20,56,47,detail);
   rubble(q,random(396),115,62,54,94,detail?68:22,false);
   chip(q,91,66,79,7,-.72,true,r);
   chip(q,108,49,71,6,.45,true,r);
  }
  if(s!==4)return;
  // Exposed foundations, broken courses, rafters and slate among fallen stone.
  q.fillStyle="#534939";q.fillRect(-128,-78,256,166);
  q.fillStyle="#37352d";q.fillRect(-114,-65,228,138);
  for(const d of [-1,1]){
   for(let i=-8;i<=8;i++)if(r()>.2)chip(q,i*15,79*d,14,11,r()*.24,false,r);
   for(let i=-5;i<=5;i++)if(r()>.21)chip(q,126*d,i*14,12,13,r()*.18,false,r);
   for(const j of [-1,1])rubble(q,random(521+d*73+j*9),d*112,j*66,53,46,detail?46:14,false);
  }
  rubble(q,random(380),0,8,263,168,detail?210:65,false);
  for(let i=0;i<15;i++){
   const x=r()*190-95,v=r()*122-61;
   chip(q,x,v,38+r()*56,5+r()*4,r()*3,true,r);
   const slate=random(265+i);
   if(detail)for(let k=0;k<8;k++){
    q.fillStyle=k%2?"#465050":"#636966";q.fillRect(x+slate()*31-15,v+slate()*22-11,7,4);
   }
  }
  rubble(q,random(731),0,90,195,34,detail?47:15,false);
 }
 function layer(stone,s,detail){
  const key=(stone?10:0)+s+(detail?5:0);
  if(cache.has(key))return cache.get(key);
  const a=document.createElement("canvas"),scale=detail?2:1;
  a.width=(stone?356:96)*scale;a.height=(stone?256:96)*scale;
  const q=a.getContext("2d");q.translate(a.width/2,a.height/2);q.scale(scale,scale);
  (stone?hallArt:gateArt)(q,s,detail,random(921+s));
  cache.set(key,a);return a;
 }
 function particles(q,b,z){
  const t=b.time;
  if(t>2.1||z<.16)return;
  const stride=z<.58?4:1;
  for(let i=0;i<b.bits.length;i+=stride){
   const p=b.bits[i],u=(t-p.delay)/p.life;
   if(u<0||u>=2)continue;
   const f=Math.min(1,u),x=p.x+p.dx*f,v=p.y+p.dy*f*f;
   if(u<1){
    q.save();q.translate(x,v);q.rotate(u*p.spin);
    q.fillStyle=b.stone?"#aaa28d":"#845634";
    q.fillRect(-p.size,-1,p.size*2,b.stone?p.size:2);q.restore();
   }
   if(i%2===0){
    const size=(b.stone?64:32)*(.4+u*.58);
    q.globalAlpha=.55*Math.sin(u*Math.PI*.5);
    q.drawImage(dust,x-size/2,v-size/2,size,size);q.globalAlpha=1;
   }
  }
 }
 function draw(q,z){
  const detail=z>.65;
  q.save();q.translate(gateX,y);q.save();q.scale(depth,width);
  q.drawImage(layer(false,gate.stage,detail),-48,-48,96,96);
  if(gate.stage===4&&gate.time<.48){
   const u=gate.time/.48;
   for(let d=-1;d<=1;d+=2){
    q.save();q.translate(0,23*d);q.rotate(d*u*u*1.38);q.globalAlpha=1-u*u;
    const leaf=layer(false,3,detail),k=leaf.width/96;
    q.drawImage(leaf,32*k,(d<0?24:48)*k,42*k,24*k,-16,d<0?-1:-23,42,24);
    q.restore();
   }
  }
  particles(q,gate,z);q.restore();
  q.translate(hallX-gateX,0);q.scale(hallScale,hallScale);
  const t=hall.time,fall=hall.stage===4;
  q.drawImage(layer(true,hall.stage,detail),-178,-128,356,256);
  if(fall&&t<1.38){
   const old=layer(true,3,detail),k=old.width/356;
   for(let j=0;j<5;j++){
    const u=clamp((t-.05-(2-Math.abs(j-2))*.29)/.72);
    if(u===1)continue;
    const x=71*j-178;
    q.save();q.translate(x+35+(2-j)*u*6,28*u*u);q.rotate((2-j)*u*.13);
    q.scale(1,1-.58*u*u);q.globalAlpha=1-u**4;
    q.drawImage(old,j*71*k,0,71*k,old.height,-35,-128,71,256);q.restore();
   }
  }
  const tilt=fall?clamp((t-.28)/.94):0;
  flag(hall.stage>=3,tilt);
  particles(q,hall,z);q.restore();
 }
 function picture(stone,z){return layer(stone,stone?hall.stage:gate.stage,z>.65);}
 return {reset,restore,draw,advance,picture,damage:(g,h)=>{change(gate,g);change(hall,h);}};
}
