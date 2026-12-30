"use strict";
// Bounded ring buffers. Store only scalar snapshots, never a reference to a foe.
function createImpacts(){
 function pool(n){
  const items=Array.from({length:n},()=>({end:0}));
  let cursor=0;
  return {items,next(){const p=items[cursor];cursor=(cursor+1)%n;return p;},
   reset(){cursor=0;for(const p of items)p.end=0;}};
 }
 const chips=pool(180),bodies=pool(72),marks=pool(128);
 function start(pool,f,t,life){
  const p=pool.next();p.x=f.x;p.y=f.y;p.start=t;p.end=t+life;return p;
 }
 function hit(f,t,dx,dy,killed){
  const angle=Math.atan2(dy,dx);
  for(let i=0;i<(killed?5:3);i++){
   const p=start(chips,f,t,1+Math.random()),a=angle+(Math.random()-.5)*3.6;
   const d=6+Math.random()*15;
   p.dx=Math.cos(a)*d;p.dy=Math.sin(a)*d;p.h=4+Math.random()*10;
   p.color=i%2?"#866742":i===2?"#c3ab79":"#524632";
  }
  if(!killed)return;
  const body=start(bodies,f,t,5+Math.random()*3);
  body.dir=f.dir;body.kind=f.kind;body.turn=Math.sin(f.phase)>0?1:-1;
  body.dx=5*Math.cos(angle);body.dy=5*Math.sin(angle);
  const mark=start(marks,f,t,15+Math.random()*10);
  mark.angle=angle;mark.size=f.kind==="orc"?12:8;
 }
 function expire(pool,t){
  for(let i=0;i<pool.items.length;i++){
   const p=pool.items[i];if(p.end&&t>=p.end)p.end=0;
  }
 }
 function tick(t){expire(chips,t);expire(bodies,t);expire(marks,t);}
 function ground(c,t,z,visible,sprite){
  if(z<.13)return;
  c.save();
  c.fillStyle="#493923";
  for(const p of marks.items){
   if(!p.end||!visible(p.x,p.y,18))continue;
   c.globalAlpha=.31*Math.min(1,(p.end-t)/9);
   c.beginPath();c.ellipse(p.x,p.y,p.size,p.size*.44,p.angle,0,Math.PI*2);c.fill();
  }
  for(const p of bodies.items){
   if(!p.end||!visible(p.x,p.y,28))continue;
   const u=Math.min(1,(t-p.start)/.44),fall=u*(2-u);
   c.save();c.globalAlpha=.84*Math.min(1,(p.end-t)/3);
   c.translate(p.x+p.dx*fall,p.y+p.dy*fall+3*fall);
   c.rotate(p.dir+p.turn*1.38*fall);c.scale(1+.11*fall,1-.48*fall);
   c.drawImage(sprite(p),0,0,96,96,-24,-24,48,48);c.restore();
  }
  c.restore();
 }
 function air(c,t,z,visible){
  if(z<.24)return;
  c.save();
  for(const p of chips.items){
   if(!p.end||!visible(p.x,p.y,30))continue;
   const u=(t-p.start)/(p.end-p.start),v=Math.min(1,u*2.7);
   c.globalAlpha=1-u;c.fillStyle=p.color;
   c.fillRect(p.x+v*p.dx,p.y+v*p.dy-4*p.h*v*(1-v),2.1,1.35);
  }
  c.restore();
 }
 return {hit,ground,air,tick,reset(){chips.reset();bodies.reset();marks.reset();}};
}
