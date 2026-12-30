"use strict";
const Atmosphere=(()=>{
 const cfg=Settings.values;
 const cloud=document.createElement("canvas");
 cloud.width=256;cloud.height=160;
 const g=cloud.getContext("2d");
 g.scale(1,.625);
 for(const [x,y,r] of [[94,132,90],[148,92,81],[166,160,87],[67,100,66]]){
  const grad=g.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,"#17233480");grad.addColorStop(1,"#17233400");
  g.fillStyle=grad;g.fillRect(0,0,256,256);
 }
 const particles=Array.from({length:360},()=>[Math.random(),Math.random(),Math.random()]);
 const wrap=(v,m)=>v-m*Math.floor(v/m);
 let weather=Weather.advance(0),trees=[];
 function beginView(){trees=[];}
 function addTile(tile){
  for(const tree of tile.crowns)trees.push(tree);
 }
 function update(dt,river){
  weather=Weather.advance(dt);
  const w=weather,t=w.time;
  w.gust=w.wind*(.74+.18*Math.sin(t*1.6)+.08*Math.sin(t*3.1));
  Sound.mix({wind:w.gust,rain:w.rain},river);
 }
 function land(c,cx,cy,z,W,H,paint){
  const w=weather,t=w.time;
  if(!cfg.weather)return;
  // Reuse a limited set of canopy sprites at their original world positions.
  if(w.storm>.06&&z>=.25){
   let count=0;
   const limit=cfg.quality==="low"?10:cfg.quality==="high"?52:26;
   for(const tree of trees){
    const {x,y,s,k}=tree;
    if(Math.abs(x-cx)>W/z/2+40||Math.abs(y-cy)>H/z/2+40)continue;
    if(++count>limit)break;
    if(!tree.sprite){
     const sprite=document.createElement("canvas");
     sprite.width=sprite.height=96;
     const q=sprite.getContext("2d");q.translate(48,48);q.scale(1.25,1.25);
     paint(q,x,y,k);tree.sprite=sprite;
    }
    const a=3.7*w.storm*w.gust*Math.sin(t*3+x*.017+y*.009);
    c.drawImage(tree.sprite,x+(a-38.4)*s,y+(.28*a-38.4)*s,76.8*s,76.8*s);
   }
  }
  c.save();
  const span=Math.max(W,H)/z;
  c.globalAlpha=w.cloud*.29;
  const n=cfg.quality==="low"?3:6;
  for(let i=0;i<n;i++){
   const x=cx+wrap(i*span*.77+t*17-cx,span*2)-span;
   const y=cy+wrap(i*span*.41+t*6-cy,span*1.6)-span*.8;
   c.drawImage(cloud,x-span*.48,y-span*.3,span*.96,span*.6);
  }
  c.restore();
 }
 function sky(c,W,H,D){
  if(!cfg.weather)return;
  const w=weather,t=w.time,quality=cfg.quality,limit=quality==="low"?75:quality==="high"?360:185;
  c.save();c.setTransform(D,0,0,D,0,0);
  c.fillStyle="rgba(21,34,52,"+w.shade+")";c.fillRect(0,0,W,H);
  if(w.flash>.002){c.fillStyle="rgba(226,235,255,"+w.flash+")";c.fillRect(0,0,W,H);}
  const drift=w.gust*190;
  if(w.rain>.01){
   const count=Math.floor(limit*w.rain*Math.min(1,W*H/320000));
   c.beginPath();
   for(let i=0;i<count;i++){
    const [u,v,r]=particles[i],speed=355+r*260,length=6+r*9;
    const y=wrap(v*(H+24)+t*speed,H+24)-16;
    const x=wrap(u*(W+36)+y*drift/speed+20*Math.sin(t*1.1+r*4),W+36)-18;
    c.moveTo(x,y);c.lineTo(x+length*drift/speed,y+length);
   }
   c.strokeStyle="rgba(220,234,244,.46)";c.lineWidth=.85;c.stroke();
  }
  const leaves=Math.floor((4+22*w.storm)*(quality==="low"?.5:1));
  for(let i=0;i<leaves;i++){
   const [u,v,r]=particles[359-i],p=t*(1+r)+u*10;
   const x=wrap(u*W+t*(14+r*19)+Math.sin(p)*15+25*w.storm*Math.sin(t*1.7),W+20)-10;
   const y=wrap(v*H+t*(7+r*10)+Math.cos(p)*17,H+20)-10;
   c.beginPath();c.ellipse(x,y,2+r*2,.55+Math.abs(Math.sin(p)),p,0,2*Math.PI);
   c.fillStyle=i%2?"#b76c2bbf":"#ebbd51c9";c.fill();
  }
  c.restore();
 }
 return {update,land,sky,beginView,addTile};
})();
