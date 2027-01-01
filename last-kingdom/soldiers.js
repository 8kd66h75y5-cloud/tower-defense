"use strict";
// Each equipment set shares one lazy atlas, including its gait and attack poses.
function createSoldiers(){
 const atlases=[],fallen=[],shades=["#845439","#486076","#466242","#485360","#243346"];
 const size=120;
 function frame(k,pose,variant){
  const key=k*2+variant;
  if(!atlases[key]){
   const sheet=document.createElement("canvas");sheet.width=size*5;sheet.height=size*3;
   atlases[key]={sheet,ready:[]};
  }
  const a=atlases[key];
  if(a.ready[pose])return a.sheet;
  a.ready[pose]=true;
  const g=a.sheet.getContext("2d"),iron="#8c9898",skin=variant?"#ca9164":"#e4b587";
  g.setTransform(3,0,0,3,size*(pose%5)+60,size*Math.floor(pose/5)+60);
  g.lineCap="round";
  function line(color,w,...p){g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.lineWidth=w;g.strokeStyle=color;g.stroke()}
  function oval(x,y,w,h,fill){
   g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fillStyle=fill;g.fill();
  }
  const stride=pose<8?Math.sin(pose*Math.PI/4):0,lash=pose>=8&&pose<=11?Math.sin((pose-8)*Math.PI/4):0;
  if(pose===13)g.rotate(-.8);
  if(pose===14)g.scale(1.25,.78);
  const reach=3+lash*4;
  for(const d of [-1,1]){
   const dx=d*stride*3;
   line("#29231f",3,-2,d*2,dx-3,d*2.7,dx-2,d*3);
   line("#65503d",1.7,-2,d*2,dx-3,d*2.7);
  }
  if(k===4)line("#812f25",7,-2,0,-8,1+stride);
  oval(0,0,5,k>=3?5.7:4.7,"#211e1a");
  oval(0,0,4.4,k>=3?5:4,pose===12?"#a65945":shades[k]);
  line("#36281e",1.6,-2,-3.6,-2,3.6);
  line("#d7b572",.7,-2,-.8,-2,.8);
  for(const d of [-1,1]){
   const x=d<0?reach:2+stride;
   line("#2c2823",3.1,0,d*3,x,d*5);
   line(k>=3?iron:shades[k],2.2,0,d*3,x,d*5);
   oval(x,d*5,1.25,1.15,skin);
  }
  if(k===2){
   line("#d2ab6b",1.1,reach,-8,reach+2,0,reach,8);
   line("#e4d7b7",.45,reach,-8,1-3*lash,0,reach,8);
   line("#b79359",.8,0,0,reach+5,0);
   line("#4a3121",2,-4,-3,-5,4);
  }else if(k===1){
   line("#654129",1.4,reach-10,-5,reach+9,-5);
   line("#d4d7c6",1.8,reach+7,-5,reach+11,-5);
  }else{
   const a=lash*1.35-.98;
   line("#473423",1.5,reach,-5,reach+8*Math.cos(a),-5+8*Math.sin(a));
   line("#d8d8c9",1.1,reach+Math.cos(a),-5+Math.sin(a),reach+8*Math.cos(a),-5+8*Math.sin(a));
   line("#c79953",1,reach-1,-6,reach+1,-4);
  }
  if(k===3||k===4||k===0){
   const w=k===3?4.5:3;
   oval(3,4,w,3.6,k===4?"#c2984c":"#292928");oval(3,4,w-.8,2.9,k===0?"#865339":"#244563");
   line("#daba79",.85,3,2,3,6);line("#daba79",.8,1.5,4,4.5,4);
  }
  oval(1,-.3,3.5,3.25,"#2b241f");oval(2,-.3,2.7,2.65,skin);
  oval(.4,-.3,2.95,2.9,k===2?"#486043":k===0?(variant?"#674332":"#49332a"):k===4?"#414855":iron);
  if(k===4||k===3||k===1){
   line(k===4?"#ebca81":"#c4cdca",.85,-1.7,-.7,3,-.7);
   line("#383b3a",.8,3,-2.2,3,1.5);
   if(k===4)line("#b54432",1.8,.4,-.5,-4,-1);
  }
  return a.sheet;
 }
 // The distant LOD uses small pre-rotated stamps. No paths or context
 // transforms per idle soldier at overview scale.
 const distant=[];
 function silhouette(k,heading){
  const key=k*8+heading;
  if(distant[key])return distant[key];
  const a=document.createElement("canvas");a.width=a.height=40;
  const g=a.getContext("2d");g.translate(20,20);g.rotate(heading*Math.PI/4);
  const r=[6.5,7,6,8,8.5][k];
  g.fillStyle=["#86b4d2","#abd3de","#a1c2a8","#5a90c2","#e4c57c"][k];
  g.strokeStyle="#152939";g.lineWidth=2;
  g.beginPath();g.ellipse(0,0,r,k===3?r:r*.78,0,0,7);g.fill();g.stroke();
  if(k===1||k===4)g.fillRect(2,-2,k===1?11:7,3);
  if(k===2)g.fillRect(6,-6,2,12);
  return distant[key]=a;
 }
 function draw(c,z,s,t,fall=0){
  const sizeWorld=[18,19,17,21,22][s.k],l=Math.min(1,Math.max(0,(z-.38)*3.2));
  const opacity=(1-Math.min(1,s.exit/.35)*.9)*(1-fall*.95);
  if(l<1){
   const alpha=c.globalAlpha;
   if(opacity!==1||l)c.globalAlpha=alpha*opacity*(1-l);
   c.drawImage(silhouette(s.k,Math.round((s.angle+fall*1.5)*4/Math.PI)&7),s.x-20,s.y-20,40,40);
   if(opacity!==1||l)c.globalAlpha=alpha;
   if(!l)return;
  }
  c.save();c.translate(s.x,s.y);c.rotate(s.angle+fall*1.5);
  c.globalAlpha=opacity*l;
  if(l>0){
   c.fillStyle="#221d1855";c.beginPath();c.ellipse(-1,1,sizeWorld*.34,sizeWorld*.32,0,0,7);c.fill();
   const pose=fall?(fall>.24?14:13):s.hit>.28?12:s.attack>0?Math.min(11,8+Math.floor((.34-s.attack)*11)):
    s.walk>1?Math.floor(s.stride)%8:0;
   const w=sizeWorld*2.1*(1+.018*Math.sin(t*3+s.id));
   c.drawImage(frame(s.k,pose,s.id%2),(pose%5)*size,Math.floor(pose/5)*size,size,size,-w/2,-w/2,w,w);
  }
  c.restore();
 }
 function icon(k){
  const cv=document.createElement("canvas");
  cv.width=cv.height=84;cv.setAttribute("aria-hidden","true");
  const ctx=cv.getContext("2d");ctx.translate(42,42);ctx.rotate(-.64);
  ctx.drawImage(frame(k,1,0),120,0,120,120,-53,-53,106,106);
  return cv;
 }
 return {icon,reset(){fallen.length=0;},die(s,t){s.died=t;if(fallen.length===48)fallen.shift();fallen.push(s);},
  paint(c,z,list,t,visible){
   while(fallen.length&&t-fallen[0].died>1.3)fallen.shift();
   for(const s of fallen)if(visible(s.x,s.y,24))draw(c,z,s,t,(t-s.died)/1.3);
   for(const s of list)if(visible(s.x,s.y,24))draw(c,z,s,t);
  }};
}
