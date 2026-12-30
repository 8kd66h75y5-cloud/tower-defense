"use strict";
const Atmosphere=(()=>{
 const cfg=Settings.values;
 const wrap=(v,m)=>v-m*Math.floor(v/m);
 // Soft, seamless layers. All sizes and offsets below are in world units.
 const span=4096;
 function field(spots,color){
  const image=document.createElement("canvas");
  image.width=image.height=768;
  const q=image.getContext("2d");
  q.scale(image.width/span,image.height/span);
  for(const [x,y,a,b] of spots){
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const u=x+i*span,v=y+j*span;
    if(u+a<0||u-a>span||v+b<0||v-b>span)continue;
    q.save();q.translate(u,v);q.scale(a,b);
    const gradient=q.createRadialGradient(0,0,0,0,0,1);
    gradient.addColorStop(0,color);gradient.addColorStop(1,"transparent");
    q.fillStyle=gradient;q.fillRect(-1,-1,2,2);q.restore();
   }
  }
  return image;
 }
 const patches=[[350,390,860,550],[1830,850,900,740],[3790,1690,1200,710],
  [1370,2350,1210,990],[2720,3020,1020,760],[180,3650,1100,550],[2900,30,850,460]];
 const sun=field(patches,"#ffcf7380");
 const shadows=field(patches.flatMap(([x,y,a,b])=>[
  [x,y,a*.56,b*.58],[x+a*.28,y-b*.14,a*.5,b*.69],[x-a*.26,y+b*.22,a*.48,b*.54]
 ]),"#1523379c");
 const particles=Array.from({length:384},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
 let weather=Weather.advance(0),trees=[],drift=0,breeze=0,cloudX=0;
 function beginView(){trees=[];}
 function addTile(tile){
  for(const tree of tile.crowns)trees.push(tree);
 }
 function update(dt,river){
  weather=Weather.advance(dt);
  const w=weather,t=w.time;
  w.gust=w.wind*(.74+.18*Math.sin(t*1.6)+.08*Math.sin(t*3.1));
  drift+=dt*(34+w.gust*245);
  breeze+=dt*(11+78*w.gust);
  cloudX+=dt*(12+23*w.gust);
  Sound.mix({wind:w.gust,rain:w.rain,wildlife:w.wildlife},river);
 }
 function layer(c,image,opacity,x,y,left,top,right,bottom){
  if(opacity<.002)return;
  c.globalAlpha=opacity;
  for(let u=left-wrap(left-x,span);u<right;u+=span)
   for(let v=top-wrap(top-y,span);v<bottom;v+=span)c.drawImage(image,u,v,span,span);
 }
 function land(c,cx,cy,z,W,H,paint){
  if(!cfg.weather)return;
  const w=weather,t=w.time,left=cx-W/(2*z),top=cy-H/(2*z),right=2*cx-left,bottom=2*cy-top;
  if(z>=.25){
   let count=0;
   const limit=cfg.quality==="low"?12:cfg.quality==="high"?52:28;
   for(const tree of trees){
    const {x,y,s,k}=tree;
    if(x<left-50||x>right+50||y<top-50||y>bottom+50)continue;
    if(++count>limit)break;
    if(!tree.sprite){
     const sprite=document.createElement("canvas");
     sprite.width=sprite.height=96;
     const q=sprite.getContext("2d");q.translate(48,48);q.scale(1.25,1.25);
     paint(q,x,y,k,s,tree.detail);tree.sprite=sprite;
    }
    const a=(.82+3.9*w.gust)*Math.sin(t*1.35+x*.017+y*.009)+w.gust*Math.sin(t*3.4+x);
    c.drawImage(tree.sprite,x+(a-38.4)*s,y+(.28*a-38.4)*s,76.8*s,76.8*s);
   }
  }
  c.save();
  // Local sunlight touches terrain and foliage only, below the gameplay layer.
  layer(c,sun,.24*w.sun,920+cloudX*.21,-280,left,top,right,bottom);
  layer(c,shadows,.12+.17*w.cloud,cloudX,t*4,left,top,right,bottom);
  layer(c,shadows,.21*Math.max(0,w.cloud-.27),-1360+cloudX*.72,1580+t*6,left,top,right,bottom);
  c.restore();
 }
 // Each stratum is a moving lattice. Camera changes only the visible cell
 // range, not a drop's trajectory. Thin out distant cells in powers of two.
 function rain(c,w,W,H,cx,cy,z){
  const base=34,area=W*H,quality=cfg.quality;
  const budget=quality==="low"?100:quality==="high"?370:215;
  const density=Math.min(1,Math.sqrt(area/340000));
  const target=budget*density;
  const stride=2**Math.max(0,Math.floor(Math.log2(Math.sqrt(4*area/target)/(base*z))));
  const spacing=base*stride;
  const chance=Math.min(1,target*spacing*spacing/(4*area))*w.rain;
  const lengthScale=Math.pow(z,.56),visibility=Math.min(1,Math.pow(z,.45));
  const left=cx-W/(2*z),top=cy-H/(2*z);
  c.lineWidth=Math.min(1.35,.53+.46*lengthScale);
  for(let k=0;k<4;k++){
   const speed=425+k*118,dx=drift*(.78+k*.1),dy=w.time*speed;
   const x0=Math.floor((left-dx-65)/spacing),x1=Math.ceil((left+W/z-dx+65)/spacing);
   const y0=Math.floor((top-dy-65)/spacing),y1=Math.ceil((top+H/z-dy+65)/spacing);
   c.beginPath();
   for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++){
    let hash=Math.imul(i*stride,73856093)^Math.imul(j*stride,19349663)^Math.imul(k+1,83492791);
    hash=Math.imul(hash^(hash>>>16),0x7feb352d);
    const [u,v,r,p]=particles[((hash^(hash>>>15))>>>0)%particles.length];
    if(p>=chance)continue;
    const x=(i*spacing+dx+u*base-left)*z,y=(j*spacing+dy+v*base-top)*z;
    const length=(8+k*2+6*r)*lengthScale;
    if(x< -length||x>W||y< -length||y>H)continue;
    const tilt=(34+w.gust*245)*(.78+k*.1)/speed;
    c.moveTo(x,y);c.lineTo(x+length*tilt,y+length);
   }
   c.strokeStyle="rgba(220,234,244,"+((.25+k*.065)*visibility)+")";
   c.stroke();
  }
 }
 function sky(c,W,H,D,cx,cy,z){
  if(!cfg.weather)return;
  const w=weather,t=w.time;
  c.save();c.setTransform(D,0,0,D,0,0);
  if(w.shade>.001){
   c.fillStyle="rgba(19,35,59,"+w.shade+")";c.fillRect(0,0,W,H);
  }
  if(w.flash>.002){c.fillStyle="rgba(226,235,255,"+w.flash+")";c.fillRect(0,0,W,H);}
  if(w.rain>.01)rain(c,w,W,H,cx,cy,z);
  if(z>.11){
   const count=cfg.quality==="low"?12:26;
   for(let i=0;i<count;i++){
    const [u,v,r]=particles[i],p=t*(1+r)+u*10;
    const x=wrap((u*1500+breeze*(.75+r)+Math.sin(p)*15-cx)*z+W/2+14,W+28)-14;
    const y=wrap((v*1200+t*(14+r*19)+Math.cos(p)*17-cy)*z+H/2+14,H+28)-14;
    const size=Math.sqrt(z);
    c.globalAlpha=i<3?.76:.74*w.storm;
    if(c.globalAlpha<.005)break;
    c.beginPath();c.ellipse(x,y,(2+r*2)*size,(.55+Math.abs(Math.sin(p)))*size,p,0,2*Math.PI);
    c.fillStyle=i%2?"#ae6328":"#e7b448";c.fill();
   }
  }
  c.restore();
 }
 return {update,land,sky,beginView,addTile};
})();
