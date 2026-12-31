"use strict";
// Shared top-down rig. The local +X axis is forward; a unit's world heading
// rotates the entire pose, including weapon and shield. No per-unit canvas.
const Characters=(()=>{
 const types=new Map();
 function register(kind,style){
  types.set(kind,{...style,kind,sheets:[]});
 }
 register("goblin",{size:.88,skin:"#8b9b52",cloth:"#84482d",trim:"#d69e58",iron:"#5b5841",far:"#91ac54"});
 register("orc",{size:1.19,skin:"#75854b",cloth:"#6a392a",trim:"#bb8444",iron:"#555d5d",far:"#6e9145",heavy:true});
 register("armor",{size:1.32,skin:"#77814e",cloth:"#4d4541",trim:"#c39155",iron:"#75828a",far:"#a4b4ba",heavy:true});
 register("breaker",{size:1.48,skin:"#86924f",cloth:"#774329",trim:"#bc864b",iron:"#625442",far:"#ba7841",heavy:true});
 register("shaman",{size:1.08,skin:"#8b9851",cloth:"#21564b",trim:"#dbc18a",iron:"#385948",far:"#67cdb2"});
 register("chief",{size:1.88,skin:"#78804e",cloth:"#852d23",trim:"#e2b662",iron:"#44494c",far:"#f4bb51",heavy:true});
 function pose(q,s,frame,detail){
  const plated=s.kind==="armor",maul=s.kind==="breaker",hood=s.kind==="shaman",chief=s.kind==="chief";
  const down=frame>=24?(frame-24)/7:0;
  const walk=frame>=4&&frame<16?Math.sin((frame-4)*Math.PI/6):0;
  const wind=frame>=16&&frame<24?(frame-16)/7:0;
  const swing=Math.sin(Math.PI*(maul?wind*wind:plated?wind**1.5:chief?Math.sqrt(wind):wind));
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
  q.rotate(down*(maul?1.1:hood?-.92:chief?-.35:plated?.62:heavy?.21:-.5)+walk*(chief?.1:maul?.14:hood?.025:.055));
  q.scale(1+down*.09,1-down*(plated?.14:hood?.45:.25));
  if(chief||hood){
   const tail=chief?-12:-9;
   tri(-1,-6,tail,-5+walk,-5,6,dark);tri(-1,-5,tail+1,-4+walk,-4,5,s.cloth);
   tri(-1,5,tail,5+walk,-5,-5,s.cloth);
   line(-3,-3,tail+2,-3+walk,.7,s.trim);line(-3,3,tail+2,3+walk,.7,s.trim);
  }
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
    q.save();q.translate(hand,side);q.rotate((maul?.73:hood?-.65:chief?.6:.32)-swing*(maul?1.68:chief?1.34:hood?-.75:.91)+down*1.1);
    line(-2,0,6.5,0,1.5,dark);line(-2,0,6.5,0,.8,"#a16a38");
    if(maul){
     line(5,-3.3,5,3.3,4.7,dark);line(5,-3.3,5,3.3,3.5,"#78736a");
     line(4,-3.3,4,3.3,.8,"#c4b799");line(5,-1,5,1,4,"#543d29");
    }else if(hood){
     line(-5,0,6,0,1.4,"#b38554");
     for(const d of [-1,1])line(4,0,6,2*d,.8,"#ebd3a5");
     oval(6,0,1.28,1.2,"#7dceab");
    }else if(plated){
     line(1,0,8,0,1.9,"#969f9e");tri(7,-1,9,0,7,1,"#dee3db");
    }else if(heavy){
     if(chief)tri(4,0,8,-4,8,0,s.trim);
     tri(4,-.3,8,-.5,8,3.8,"#373934");tri(4,0,8,3.8,3.5,3.1,"#777e78");
     line(3.6,3,8,3.7,1,"#b6b9ab");
    }else{
     tri(1,-1.2,1,1.1,8,0,"#828c85");line(1,-1,7,0,.6,"#c0c6b6");
    }
    q.restore();
   }else if(plated||chief){
    const u=hand+1+swing*2;
    line(u,side-3.1,u,side+3.1,5,dark);line(u,side-3.1,u,side+3.1,4,s.iron);
    line(u+1,side-4,u+1,side+4,.85,s.trim);oval(u,side,1.4,1.4,s.trim);
   }else if(maul){
    line(-2,-6,hand,-6,3.5,"#693b29");line(hand,-7,hand,-5,1.4,"#ba9862");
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
  if(plated||chief){
   line(3,-3,3,3,1.35,s.iron);line(3,0,5,0,1.4,s.trim);
   line(-3,0,2,0,1.7,chief?s.trim:"#c3cbc8");
   for(const d of [-1,1]){
    oval(-1,5*d,3.4,2.1,s.iron);line(-3,6*d,1,6*d,.85,s.trim);
    if(chief)tri(2,2*d,0,4*d,-5,7*d,"#f1d295");
   }
  }else if(hood){
   tri(2,-4,-8,0,2,4,"#173c36");oval(.4,0,4,3.8,s.cloth);
   line(2,-3,3,0,.7,s.trim);line(2,3,3,0,.7,s.trim);
  }else if(maul){
   line(-3,0,2,0,2.7,"#883d23");
   for(const d of [-1,1])tri(-3,d*4,-3,d*7,-6,d*8,"#d4c199");
  }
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
  if(f.attack||f.cast>t)return 16+(Math.floor(((f.kind==="shaman"?5:7*f.cadence)*t+f.phase)*4/Math.PI)%8);
  if(f.motion<3)return Math.floor(t*2.5+f.phase)%4;
  return 4+Math.floor(f.gait*6/Math.PI)%12;
 }
 // At medium zoom a full turn is only a few dozen pixels at the blade.
 // Cache the 12 sampled poses at 32 headings. Rotate the shared high resolution
 // poses once instead of rebuilding each class rig 384 times.
 function headings(s){
  if(s.headings)return s.headings;
  const a=document.createElement("canvas");
  a.width=40*32;a.height=40*12;
  const q=a.getContext("2d"),src=sheet(s,2);
  for(let row=0;row<12;row++)for(let d=0;d<32;d++){
   q.setTransform(1,0,0,1,20+40*d,20+40*row);
   q.rotate(d*Math.PI/16);
   const frame=row<2?row*2+1:row*2;
   q.drawImage(src,(frame%8)*96,(frame>>3)*96,96,96,-16,-16,32,32);
  }
  return s.headings=a;
 }
 function miniature(s){
  if(s.mini)return s.mini;
  const a=document.createElement("canvas");a.width=a.height=24;
  const q=a.getContext("2d");q.fillStyle=s.far;q.strokeStyle="#2a251de0";q.lineWidth=2;
  const pts=({
   goblin:[2,4,21,12,2,20,6,12],orc:[2,8,10,2,22,8,19,20,5,20],
   armor:[2,3,22,3,22,15,12,22,2,15],breaker:[2,2,22,2,22,12,16,12,16,22,8,22,8,12,2,12],
   shaman:[12,1,22,12,12,23,2,12],chief:[2,4,8,10,12,1,16,10,22,4,20,21,4,21]
  })[s.kind]||[2,2,22,2,22,22,2,22];
  q.beginPath();for(let i=0;i<pts.length;i+=2)q.lineTo(pts[i],pts[i+1]);
  q.closePath();q.stroke();q.fill();return s.mini=a;
 }
 function draw(c,list,z,t,left,top,right,bottom,alpha=1){
  const body=smooth((z-.30)/.115),near=smooth((z-.85)/.46);
  const reach=34+2/z;
  c.save();
  for(let i=0;i<list.length;i++){
   const f=list[i],x=f.x+(1-alpha)*((f.ox??f.x)-f.x),y=f.y+(1-alpha)*((f.oy??f.y)-f.y);
   if(x<left-reach||x>right+reach||y<top-reach||y>bottom+reach)continue;
   const s=types.get(f.kind);
   if(body<1){
    const w=s.size*Math.max(4.8,14*z)/z;
    c.globalAlpha=1-body;c.drawImage(s.mini||miniature(s),x-w*.5,y-w*.5,w,w);
   }
   if(!body)continue;
   if(f.mend>t||f.cast>t||f.buff>t||f.rage>t){
    c.globalAlpha=body*.78;c.fillStyle=f.mend>t||f.kind==="shaman"?"#a5e3b4":"#edb657";
    const dy=y-11*s.size;
    c.fillRect(x-3,dy,6,1.6);if(f.mend>t)c.fillRect(x-.8,dy-2.2,1.6,6);
   }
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
 function icon(kind){
  const copy=document.createElement("canvas");
  copy.width=copy.height=24;
  copy.getContext("2d").drawImage(miniature(types.get(kind)),0,0);
  return copy;
 }
 return {register,draw,fallen,clearSprites,icon};
})();
