"use strict";
// Shared top-down rig. The local +X axis is forward; a unit's world heading
// rotates the entire pose, including weapon and shield. No per-unit canvas.
const Characters=(()=>{
 const types=new Map();
 function register(kind,style){
  types.set(kind,{...style,sheets:[]});
 }
 register("goblin",{size:.88,skin:"#8b9b52",cloth:"#84482d",trim:"#d69e58",iron:"#5b5841",far:"#91ac54"});
 register("orc",{size:1.19,skin:"#75854b",cloth:"#6a392a",trim:"#bb8444",iron:"#555d5d",far:"#6e9145",heavy:true});
 function pose(q,s,frame,detail){
  const down=frame>=24?(frame-24)/7:0;
  const walk=frame>=4&&frame<16?Math.sin((frame-4)*Math.PI/6):0;
  const swing=frame>=16&&frame<24?Math.sin((frame-16)*Math.PI/7):0;
  const breath=frame<4?Math.sin(frame*Math.PI/2)*.24:0;
  const dark="#29271e",heavy=s.heavy;
  function oval(x,y,a,b,color){
   q.fillStyle=color;q.beginPath();q.ellipse(x,y,a,b,0,0,Math.PI*2);q.fill();
  }
  function line(x,y,u,v,w,color){
   q.strokeStyle=color;q.lineWidth=w;q.beginPath();q.moveTo(x,y);q.lineTo(u,v);q.stroke();
  }
  function tri(x,y,u,v,a,b,color){
   q.fillStyle=color;q.beginPath();q.moveTo(x,y);q.lineTo(u,v);q.lineTo(a,b);q.fill();
  }
  q.lineCap="round";
  if(Settings.values.shadows!==false){
   if(detail){
    oval(0,0,8.5,7.8,"#261d1321");oval(0,0,7.2,6.6,"#21180832");
   }else oval(0,0,6.9,6.3,"#201a1425");
  }
  q.scale(1+down*.13,1-down*.25);
  for(const d of [-1,1]){
   const x=-5+d*walk*3.1-down*2;
   line(-1,d*2,x,d*2.7,3.8,dark);line(-1,d*2,x,d*2.7,2.4,"#604431");
   oval(x+.4,d*2.7,1.8,1.12,"#392c21");
  }
  q.translate(breath+.44*Math.abs(walk)+swing*1.35,0);
  tri(-7,-4,-1,-5,-3,4,dark);tri(-6,-3,-1,-4,-3,4,s.cloth);
  oval(-1,0,5.1,5.7,dark);oval(-1,0,4.4,5,s.cloth);
  line(-4,-3,-4,3,1.6,"#423225");
  if(detail)line(-4,-2,-4,-.5,1.2,s.trim);
  for(const d of [-1,1]){
   const hand=2.3-d*walk*2.5+(d===1?3*swing:0)-down*3;
   const side=d*(5.3+down*2.1);
   line(-1,d*4,hand,side,3.5,dark);line(-1,d*4,hand,side,2.4,s.skin);
   oval(-.6,d*4.55,2.85,2.1,dark);oval(-.6,d*4.55,2.43,1.8,s.iron);
   if(detail){
    line(-2,d*5.2,.7,d*5.5,.7,"#adb0a0");
    oval(-.8,d*4.7,.54,.5,s.trim);
   }
   if(d===1){
    q.save();q.translate(hand,side);q.rotate(.32-swing*.91+down*1.1);
    line(-2,0,6.5,0,1.5,dark);line(-2,0,6.5,0,.8,"#a16a38");
    if(heavy){
     tri(4,-.3,8,-.5,8,3.8,"#373934");tri(4,0,8,3.8,3.5,3.1,"#777e78");
     line(3.6,3,8,3.7,1,"#b6b9ab");
    }else{
     tri(1,-1.2,1,1.1,8,0,"#828c85");line(1,-1,7,0,.6,"#c0c6b6");
    }
    q.restore();
   }else if(heavy){
    oval(hand,side,2.25,3.6,dark);oval(hand,side,1.8,3.1,"#825338");
    line(hand,side-2.5,hand,side+2.5,.85,"#b68b5c");
   }
   oval(hand,side,1.1,1.1,s.skin);
   tri(1,d*2.1,-.9,d*(heavy?4.6:6.4),3,d*2.5,dark);
   tri(1,d*2,-.4,d*(heavy?4:5.6),2.5,d*2.4,s.skin);
  }
  oval(1.35,0,4.15,3.98,dark);oval(1.65,0,3.69,3.43,s.skin);
  oval(.28,0,2.93,3.4,heavy?s.iron:"#556632");
  if(heavy){
   line(1.45,-3.3,1.45,3.3,1.14,"#9c9b87");
   line(-2,0,2,0,1.28,"#3d4341");
   if(detail)line(-2,-.38,1.7,-.38,.55,"#a8aa98");
  }
  if(detail)for(const d of [-1,1]){
   line(3.05,d*.75,3.45,d*2.3,.96,dark);
   if(!down)oval(3.52,d*1.48,.46,.39,"#eac16e");
   if(heavy)tri(4.4,d*1.8,5.1,d*1.3,6.25,d*2.1,"#e7dac0");
  }
  oval(4.7,0,1.04,.89,"#718044");
 }
 function sheet(s,level){
  if(s.sheets[level])return s.sheets[level];
  const a=document.createElement("canvas"),n=level===2?96:32;
  a.width=n*8;a.height=n*4;
  const q=a.getContext("2d");
  for(let f=0;f<32;f++){
   const k=n/32;
   q.setTransform(k,0,0,k,(f%8+.5)*n,((f>>3)+.5)*n);
   pose(q,s,f,level===2);
  }
  return s.sheets[level]=a;
 }
 function smooth(x){x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);}
 function paint(c,s,level,f,alpha){
  if(alpha<=0)return;
  const a=sheet(s,level),n=a.width/8;
  c.globalAlpha=alpha;
  const size=32*s.size;
  c.drawImage(a,(f%8)*n,(f>>3)*n,n,n,-size/2,-size/2,size,size);
 }
 function frame(f,t){
  if(f.attack)return 16+(Math.floor((7*t+f.phase)*4/Math.PI)%8);
  if(f.motion<3)return Math.floor(t*2.5+f.phase)%4;
  return 4+Math.floor(f.gait*6/Math.PI)%12;
 }
 // At medium zoom a full turn is only a few dozen pixels at the blade.
 // Cache the 12 sampled poses at 32 headings. Painting directly into the
 // atlas avoids an extra resampling pass and per-unit canvas state changes.
 function headings(s){
  if(s.headings)return s.headings;
  const a=document.createElement("canvas");
  a.width=40*32;a.height=40*12;
  const q=a.getContext("2d");
  for(let row=0;row<12;row++)for(let d=0;d<32;d++){
   q.setTransform(1,0,0,1,20+40*d,20+40*row);
   q.rotate(d*Math.PI/16);
   pose(q,s,row<2?row*2+1:row*2,false);
  }
  return s.headings=a;
 }
 function draw(c,list,z,t,left,top,right,bottom,alpha=1){
  const body=smooth((z-.18)/.24),near=smooth((z-.85)/.46);
  const reach=21+2/z;
  c.save();
  for(let i=0;i<list.length;i++){
   const f=list[i],x=f.x+(1-alpha)*((f.ox??f.x)-f.x),y=f.y+(1-alpha)*((f.oy??f.y)-f.y);
   if(x<left-reach||x>right+reach||y<top-reach||y>bottom+reach)continue;
   const s=types.get(f.kind);
   if(body<1){
    const w=s.size*Math.max(3,12*z)/z;
    c.globalAlpha=1-body;c.fillStyle=s.far;c.fillRect(x-w*.5,y-w*.42,w,w*.84);
   }
   if(!body)continue;
   const angle=f.facing??f.dir;
   let turn=(f.oldHeading??angle)-angle;
   if(turn>Math.PI)turn-=2*Math.PI;
   if(turn< -Math.PI)turn+=2*Math.PI;
   const id=frame(f,t),heading=angle+turn*(1-alpha);
   if(near===0){
    c.globalAlpha=body;
    const dir=Math.round(heading*(16/Math.PI))&31,w=40*s.size;
    c.drawImage(headings(s),dir*40,(id>>1)*40,40,40,x-w/2,y-w/2,w,w);
    continue;
   }
   c.save();c.translate(x,y);c.rotate(heading);
   // Medium LOD samples every second pose, with the same pivot and footprint.
   paint(c,s,1,id<4?id|1:id&~1,body*(1-near**3));
   paint(c,s,2,id,near);
   c.restore();
  }
  c.restore();
 }
 function fallen(c,p,z,u){
  const s=types.get(p.kind),a=c.globalAlpha;
  if(z<.18)return;
  paint(c,s,z>.98?2:1,24+Math.round(u*7),a*smooth((z-.18)/.24));
 }
 function clearSprites(){
  for(const s of types.values()){s.headings=null;s.sheets.length=0;}
 }
 return {register,draw,fallen,clearSprites};
})();
