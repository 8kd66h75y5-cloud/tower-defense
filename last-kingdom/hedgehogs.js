"use strict";
function createHedges(){
 const levels=[null,
  {hp:250,cost:25,seconds:3,name:"Деревянный"},
  {hp:450,cost:40,seconds:4,name:"Усиленный"},
  {hp:800,cost:80,seconds:6,name:"Каменное основание"},
  {hp:1300,cost:150,seconds:8,name:"Кованый"},
  {hp:2000,cost:280,seconds:10,name:"Королевский"}];
 const list=[],debris=[],atlas=new Map(),finished=new Map();
 let dirty=false,angle=0;
 function reset(){list.length=debris.length=0;dirty=false;angle=0;}
 function start(b,to){
  if(b.work||b.fall!==undefined||to!==b.level+1)return;
  b.work={tick:0,total:levels[to].seconds*60,to,beat:15};
 }
 function build(x,y){
  const b={type:"hedge",x,y,angle,hp:0,level:0,work:null};
  list.push(b);start(b,1);return b;
 }
 function remove(b){
  const i=list.indexOf(b);
  if(i<0)return;
  list.splice(i,1);dirty=true;b.fall=0;b.hp=0;b.work=null;
  if(debris.length>=32)debris.shift();
  debris.push(b);
  Sound.play(b.level>=4?"masonry":"splinter",b);
 }
 function advance(ticks,foes){
  for(const b of list){
   const w=b.work;if(!w)continue;
   w.tick=Math.min(w.total,w.tick+ticks);
   if(w.tick>=w.beat){
    w.beat+=32;Sound.play(w.to<3?"timber":w.to===3?"layStone":"hammer",b);
   }
   if(w.tick<w.total)continue;
   // Do not trap a unit inside a construction site as it becomes solid.
   if(!b.level&&foes.some(f=>Math.abs(f.x-b.x)<=31&&Math.abs(f.y-b.y)<=31)){
    w.waiting=true;continue;
   }
   if(!b.level)dirty=true;
   b.hp=!b.level?levels[w.to].hp:b.hp+levels[w.to].hp-levels[b.level].hp;
   b.level=w.to;b.work=null;
  }
  for(let i=debris.length-1;i>=0;i--){
   debris[i].fall+=ticks/60;
   if(debris[i].fall>5)debris.splice(i,1);
  }
 }
 // Small shared transparent sprites for the footing, three beams and collar.
 function part(l,k){
  const key=l*8+k;
  if(atlas.has(key))return atlas.get(key);
  const a=document.createElement("canvas");a.width=a.height=256;
  const g=a.getContext("2d");g.translate(128,128);g.scale(4,4);
  const metal=l>=4,royal=l===5;
  function shape(pts,fill,edge="#30281e",width=.85){
   g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.closePath();g.fillStyle=fill;g.fill();
   if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke();}
  }
  if(k===0){
   if(l>=3){
    for(let i=0;i<6;i++){
     g.rotate(Math.PI/3);
     shape([[3,-3],[10,-6],[14,-3],[14,4],[10,6],[3,3]],l===3?"#8b8471":"#575959");
     shape([[4,-3],[10,-6],[14,-3],[11,-1]],l===3?"#c3b598":"#838887",null);
    }
   }else{
    g.fillStyle="#543a26";g.fillRect(-10,-5,20,10);
   }
  }else if(k<4){
   const w=[0,1.9,2.4,2.85,3.2,3.55][l],len=18+l;
   shape([[-len,-w],[len,-w],[len,w],[-len,w]],metal?"#394046":l===1?"#704527":"#844e2c");
   shape([[-len,-w],[len,-w],[len,0],[-len,0]],metal?"#899398":l===1?"#ae7c48":"#c18a51",null);
   g.fillStyle=metal?"#cad2ce":"#e6b570";g.fillRect(-len,-w,2*len,.72);
   for(let j=0;j<2;j++){
    if(l>=2){
     shape([[len-4,-w],[len+5,0],[len-4,w]],metal?"#a8b2b1":"#d6a86a");
     shape([[len-4,0],[len+4,0],[len-4,w]],metal?"#4d555b":"#88512b",null);
    }
    const band=royal?"#c79c4f":l===1?"#dcac6a":"#474740";
    g.fillStyle=band;g.fillRect(len-8,-w-1,l===1?1.5:3,2*w+2);
    g.fillStyle=royal?"#ffe09b":"#b9b8a0";g.fillRect(len-7,-w,1,1.8);
    g.rotate(Math.PI);
   }
  }else{
   if(l<3){
    g.strokeStyle="#ddba78";g.lineWidth=1.2;
    for(let i=0;i<3;i++){g.rotate(Math.PI/3);g.strokeRect(-5,-4,10,8);}
   }else{
    shape([[-7,-3],[0,-8],[7,-3],[7,4],[0,8],[-7,4]],royal?"#c59347":"#545856","#262729",1.3);
    shape([[-4,0],[0,-5],[4,0],[0,5]],royal?"#882f22":"#b4b1a2");
    g.fillStyle=royal?"#ffe595":"#434340";g.fillRect(-1,-1,2,2);
   }
  }
  atlas.set(key,a);return a;
 }
 function stage(b){
  if(!b.level||b.hp==null)return 0;
  const ratio=b.hp/levels[b.level].hp;
  return ratio<=.25?3:ratio<=.5?2:ratio<=.75?1:0;
 }
 const clamp=x=>Math.min(1,Math.max(0,x));
 // At gameplay zoom a finished obstacle needs only one draw call.
 function draw(c,b,z,preview=false){
  if(!b.work&&b.fall===undefined&&!preview&&z<1.6){
   const key=(b.level*4+stage(b))*24+Math.round(b.angle*12/Math.PI)%24;
   let sprite=finished.get(key);
   if(!sprite){
    sprite=document.createElement("canvas");sprite.width=sprite.height=128;
    const g=sprite.getContext("2d");g.setTransform(2,0,0,2,64,64);
    paint(g,{x:0,y:0,level:b.level,angle:b.angle,hp:b.hp},2,false);
    finished.set(key,sprite);
   }
   c.drawImage(sprite,b.x-32,b.y-32,64,64);return;
  }
  paint(c,b,z,preview);
 }
 function paint(c,b,z,preview){
  const w=b.work,t=w?w.tick/w.total:1,fall=b.fall||0;
  const level=b.level,next=w?w.to:level;
  c.save();c.translate(b.x,b.y);c.rotate(b.angle);c.scale(.74,.74);
  const damage=stage(b);
  const opacity=c.globalAlpha*(1-clamp((fall-3)/2));
  c.globalAlpha=opacity*(w&&!level?clamp(t*5):1);
  c.fillStyle="#211b1769";c.beginPath();c.ellipse(3,5,24,16,.22,0,7);c.fill();
  for(let k=0;k<5;k++){
   const p=w?clamp((t-.05-.158*k)*4):1;
   c.save();
   if(k>0&&k<4)c.rotate((k-1)*Math.PI/3+.12);
   if(k>0&&k<4&&damage>=k){
    c.rotate(k%2?.13:-.17);
    if(k===1||k===3){
     c.beginPath();c.rect(-30,-32,k===1?44:36,64);c.clip();
    }else{
     c.translate(0,5);c.scale(.72,.86);
    }
   }
   if(fall){
    const shift=clamp(fall*2.7);
    c.translate(shift*(k-2)*6,shift*(4+k));c.rotate((k-2)*shift*.42);c.scale(1,1-shift*.52);
   }
   if(level&&p<1){
    c.globalAlpha=opacity*(1-p);c.drawImage(part(level,k),-32,-32,64,64);
   }
   if(p>0){
    c.globalAlpha=opacity*p;c.translate(0,-(1-p)*9);
    c.drawImage(part(next,k),-32,-32,64,64);
   }
   c.restore();
  }
  if(damage){
   for(let j=0;j<damage*3;j++){
    c.save();c.translate((j*23)%37-16,9+(j*13)%14);c.rotate(j*2.35);
    c.fillStyle=level>=4?"#434849":"#583d2b";c.fillRect(-3,-1,8,2.7);
    c.fillStyle=level>=4?"#b6b9b2":"#c89d68";c.fillRect(-3,-1,6,1);c.restore();
   }
   c.strokeStyle="#2a231b";c.lineWidth=1.8;c.beginPath();c.moveTo(-5,-4);c.lineTo(1,-1);c.lineTo(-2,3);c.lineTo(5,5);c.stroke();
  }
  if(w||fall&&fall<.75){
   c.globalAlpha=opacity*(w?Math.min(1,5*(1-t)):1);
   if(w){
    for(let i=0;i<4;i++){c.fillStyle=i%2?"#805133":"#c0955e";c.fillRect(-20,11+i*3,19,2.8);}
   }
   c.globalAlpha*=.24;c.fillStyle="#d6be94";
   for(let i=0;i<7;i++){
    const f=((w?t*3:fall)+i*.31)%1;
    c.beginPath();c.arc(-16+i*5,10-19*f,6*Math.sin(f*Math.PI),0,7);c.fill();
   }
  }
  if(preview){c.globalAlpha=1;c.strokeStyle="#ffe19f";c.lineWidth=1.6/z;c.strokeRect(-27,-27,54,54);}
  c.restore();
 }
 return {levels,list,debris,advance,draw,reset,build,start,remove,
  get angle(){return angle;},rotate(){angle=(angle+Math.PI/12)%(2*Math.PI);},
  changed(){const result=dirty;dirty=false;return result;}};
}
