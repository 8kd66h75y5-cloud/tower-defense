"use strict";
// World units relative to the keep. These streets do not stretch with the curtain.
const Town=(()=>{
 const lots=[[-244,-103,57,38],[245,-106,51,36],[240,102,44,35],[96,228,41,33],[-105,-225,42,33],[109,-236,37,29],[198,201,17,17]];
 const streets=[[-172,0],[-172,-97],[-130,-140],[0,-140],[130,-140],[172,-97],[172,0],[172,97],[130,140],[0,140],[-130,140],[-172,97]];
 const visits=[[0,-244,-42],[2,-104,-175],[4,110,-192],[6,246,-49],[7,217,153],[8,176,195],[8,97,181],[9,0,115],[10,-118,181],[11,-187,94],[3,0,-116],[6,208,38]];
 function residents(X,Y){
  return Array.from({length:24},(_,i)=>{
   const [node,x,y]=visits[i%visits.length];
   return {x:X+x+i%5*2,y:Y+y+(i<12?-4:4),node,phase:i*1.7,wait:i*.57,trip:i%visits.length,seed:i+31};
  });
 }
 function walk(p,X,Y,dt,steer){
  if(p.wait>0){
   p.wait-=dt;p.speed=0;
   if(p.wait>0)return;
   p.seed=(Math.imul(p.seed,1664525)+1013904223)>>>0;
   p.trip=(p.trip+1+(p.seed>>>8)%11)%12;p.leaving=true;
  }
  const [end,x,y]=visits[p.trip],arrive=!p.leaving&&p.node===end;
  const dx=X+(arrive?x:streets[p.node][0])+p.seed%11-5-p.x;
  const dy=Y+(arrive?y:streets[p.node][1])+(p.seed>>>6)%11-5-p.y;
  const d=Math.hypot(dx,dy);
  if(d<5){
   if(arrive){p.wait=3+p.seed%9;return}
   p.leaving=false;
   if(p.node!==end)p.node=(p.node+((end-p.node+12)%12<=6?1:11))%12;
  }else steer(p,Math.atan2(dy,dx),Math.min(27+p.seed%13,d*2),dt);
 }
 // Maximum outer envelope including the eight tower drums.
 function outside(x,y){
  const u=Math.abs(x),v=Math.abs(y);
  return Math.max(u-496,v-465,(u+v-677)*.707)>50&&Math.hypot(u-496,v-181)>73&&Math.hypot(u-203,v-465)>73;
 }
 const site=(x,y)=>x>=-260&&x<=-220&&y>=80&&y<=140&&x+y<=-100;
 function block(dist,cell,X,Y){
  for(const [x,y,w,h] of lots)
   for(let i=Math.ceil((x-w)/20)*20;i<=x+w;i+=20)
    for(let j=Math.ceil((y-h)/20)*20;j<=y+h;j+=20)dist[cell(X+i,Y+j)]=-1;
 }
 // Only invoked when filling an architecture cache or its renovation layers.
 function art(c){
  let seed=298;
  const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
  const wood="#493224",brass="#d6af60";
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function oval(x,y,w,h,color){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill()}
  function line(color,w,...a){
   c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
   c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function poly(color,...a){
   c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
   c.closePath();c.fillStyle=color;c.fill();
  }
  function at(x,y,angle,f){c.save();c.translate(x,y);c.rotate(angle);f();c.restore()}
  function shadow(x,y,w,h){
   for(let i=0;i<5;i++)oval(x+7+i,y+9+i,w+i,h+i,"#211a1236");
  }
  function stone(x,y,w,h,color){
   rect(x,y,w,h,"#433c32");
   for(let j=0;j<h;j+=5)for(let i=j%2?-6:0;i<w;i+=12){
    const l=Math.max(i,0),b=Math.min(i+12,w)-l-.6;
    rect(x+l,y+j,b,4.35,color);rect(x+l,y+j,b,1,"#fff5cd68");
    rect(x+l,y+j,b,4.35,rand()<.5?"#fff0c51a":"#23191224");
   }
  }
  function roof(w,h,slate){
   const a=w*.58;
   poly("#2a211e",-w-2,-h,w+2,-h,w+2,h+4,-w-2,h+4);
   rect(-w,-h,2*w,h*2,slate?"#303b42":"#683326");
   poly(slate?"#778289":"#bd6940",-w,-h,w,-h,a,0,-a,0);
   poly(slate?"#536574":"#914629",-w,h,w,h,a,0,-a,0);
   poly(slate?"#91999b":"#d58752",-w,h,-w,-h,-a,0);
   for(let j=-h;j<h;j+=4){
    line("#110f114d",1,-w,j,w,j);line("#ffefbe40",.9,-w,j+1,w,j+1);
    for(let i=-w+rand()*6;i<w-4;i+=5)rect(i,j,4,3,rand()<.5?"#1b111222":"#ffdeb81c");
   }
   for(const s of [-1,1]){
    line("#392e26",3,s*w,-h,s*a,0,s*w,h);
    line("#eac18a",1,s*w,-h,s*a,0,s*w,h);
   }
   rect(-a,-2,2*a,5,"#332721");rect(-a,-2,2*a,2,slate?"#a4a79a":"#edac71");
  }
  function house(w,h,slate){
   shadow(0,0,w,h+6);
   rect(-w+4,0,w*2-8,h+13,wood);
   rect(-w+6,h,w*2-12,10,"#b2966b");
   for(let x=-w+7;x<w-9;x+=14){
    rect(x,h,2,11,wood);line(wood,1.7,x,h+10,x+12,h);
    rect(x+4,h,6,7,"#392a1f");rect(x+5,h+2,3,4,"#ffc46c");
   }
   rect(-6,h,12,14,"#38281b");rect(-5,h+2,8,11,"#705136");
   roof(w,h,slate);stone(w*.48,-h+2,9,10,"#918574");rect(w*.48,-h+1,9,4,"#372e26");
  }
  function crate(x,y){
   rect(x-5,y-4,12,13,wood);rect(x-4,y-4,10,10,"#ab7442");
   line("#e2b474",2,x-4,y+5,x+5,y-3);line("#6b4526",1,x-4,y-3,x+6,y+6);
  }
  function barrel(x,y){
   oval(x,y+3,6,6,"#392820");oval(x,y,6,5,"#4d4438");oval(x,y,4.6,4,"#b27b46");
   line("#72442b",1,x-4,y,x+4,y);
  }
  function cart(x,y,a){at(x,y,a,()=>{
   shadow(0,0,13,8);for(let s of [-1,1]){
    rect(-10,s*9,13,3,wood);rect(6,s*5,25,2,wood);
   }
   rect(-14,-7,24,16,wood);for(let i=-6;i<8;i+=3)rect(-13,i,22,2.4,"#c79557");
   barrel(-6,0);
  })}
  function banner(x,y){
   rect(x,y-34,2,36,wood);rect(x,y-34,15,2,brass);
   poly("#872e23",x+2,y-32,x+14,y-32,x+14,y-15,x+8,y-10,x+2,y-15);
   rect(x+7,y-29,2,13,brass);rect(x+4,y-26,8,2,brass);
  }
  function paint(rank){
   const paved=rank>=3;
   function lane(a,b,u,v,width){
    const d=Math.hypot(u-a,v-b);
    at(a,b,Math.atan2(v-b,u-a),()=>{
     for(let i=5;i>=0;i--)line(i?"#ddbd8327":paved?"#98866c":"#b79a69",width+i*3,-3,0,d+3,0);
     for(let j=-width/2;j<width/2;j+=6)for(let i=0;i<d;i+=10){
      if(rank>=2&&rand()<rank*.23-.18){
       rect(i,j,9,5,rand()<.5?"#c5b695":"#b9a789");rect(i,j,9,1,"#e8d2ac");
      }else rect(i,j+rand()*4,rand()*8,1.6,"#76563352");
     }
    });
   }
   for(let i=0;i<12;i++)lane(...streets[i],...streets[(i+1)%12],24);
   for(const [n,x,y] of visits)lane(...streets[n],x,y,12);
   for(const s of [-1,1]){
    lane(0,110*s,0,310*s,24);lane(138*s,0,350*s,0,30);
   }
   for(const [x,y,r] of [[-211,-213,20],[181,-218,22],[286,46,16],[-285,36,13],[61,-200,13],[54,260,16],[236,177,12],[-192,219,16],[-60,-255,17]]){
    shadow(x,y,r,r*.75);
    for(let i=0;i<70;i++){
     const a=rand()*6.28,d=r*rand(),u=Math.cos(a)*d,v=Math.sin(a)*d;
     oval(x+u,y+v,r*(.19+rand()*.23),r*.24,["#51492a","#796129","#a37930","#cb963b","#deb953"][Math.min(4,Math.max(0,Math.floor(2-(u+v)/r*1.7+rand())))]);
    }
   }
   at(-244,-103,-.045,()=>{
    house(52,25,false);
    for(let i=0;i<6;i++)rect(-46+i*6,28,6,14,i%2?"#905136":"#cfaf76");
    crate(-43,44);crate(-31,45);crate(-36,54);barrel(33,44);barrel(44,40);
    for(let i=0;i<5;i++)oval(12+i*3,40+rand()*8,4,6,"#d1ba8d");
   });
   cart(-290,-32,.33);
   at(245,-106,.08,()=>{
    house(42,22,true);rect(-42,29,30,13,wood);rect(-40,30,26,8,"#b7874e");
    line("#534835",2,-34,29,-30,37);rect(-37,29,8,3,"#252b2a");
    for(let i=0;i<6;i++)rect(16,26+i*4,32-i,3,"#c69758");
    roofAwning();
   });
   function roofAwning(){for(let i=0;i<5;i++)rect(-46,16+i*2,35,2,i%2?wood:"#a87247")}
   for(const [i,w,h,a] of [[2,39,22,-.18],[3,36,21,.14],[4,38,19,-.09],[5,32,17,.19]]){
    const [x,y]=lots[i];at(x,y,a,()=>{house(w,h,i===4);barrel(w-7,h+14);crate(-w+5,h+12)});
   }
   shadow(198,201,17,14);oval(198,201,16,14,"#695b48");oval(198,198,16,14,"#c2af8d");oval(198,198,11,10,"#2c4243");
   for(const x of [185,209])rect(x,179,3,23,wood);
   at(198,180,0,()=>roof(19,8,false));
   cart(158,239,-.43);
   for(const [x,y] of [[164,169],[225,162],[-58,-186],[146,-181]]){
    rect(x,y,22,7,wood);rect(x,y-1,22,5,"#ae7845");
   }
   // Drill court and guard stations
   at(-105,228,-.06,()=>{
    rect(-51,-35,102,65,"#af8956");for(let i=0;i<220;i++)rect(rand()*100-51,rand()*62-34,4,2,"#78563340");
    for(const x of [-30,-5,20]){
     shadow(x,0,8,4);rect(x-2,-19,4,27,wood);rect(x-11,-13,22,4,wood);
     oval(x,-17,5,5,"#d4ad6d");rect(x-5,-10,10,10,"#7b4830");
    }
    for(let i=0;i<6;i++){rect(i*5-27,9,2,18,wood);rect(i*5-28,6,4,6,"#a9aca5")}
    rect(-32,15,36,3,wood);banner(-53,-8);banner(44,-8);
   });
   for(const s of [-1,1])for(const x of [-55,55]){
    rect(x-19,s*297-12,38,24,wood);
    for(let i=0;i<6;i++)rect(x-18,s*297-11+i*4,36,3,"#a37b4c");
    barrel(x-10,s*297);crate(x+6,s*297);
   }
   for(const [x,y] of [[-197,26],[199,26],[29,165],[-28,-167],[139,204],[-192,-55]]){
    rect(x-1,y-14,3,18,wood);rect(x-3,y-17,7,8,wood);rect(x-2,y-16,5,6,"#ffdf95");
    const glow=c.createRadialGradient(x,y-13,1,x,y-13,20);glow.addColorStop(0,"#ffb74782");glow.addColorStop(1,"#ffb74700");oval(x,y-13,20,20,glow);
   }
  }
  function hall(r){
   const rock=["","#766e5b","#978b71","#a99a80","#b9ac92","#c5b9a0"][r];
   shadow(0,0,134,91);
   stone(-108,-80,216,165,rock);
   rect(-101,-76,202,153,"#514b40");
   for(let j=0;j<6;j++){
    rect(-27-j*2,78+j*5,54+j*4,5,"#554736");rect(-27-j*2,78+j*5,54+j*4,3.8,rock);
   }
   for(const s of [-1,1]){
    at(s*88,-5,Math.PI/2,()=>roof(65,22,r>=3));
    if(r>=3)for(let j=-1;j<2;j++)stone(s*109-7,j*24-8,14,15,rock);
   }
   stone(-70,-66,140,145,rock);
   rect(-69,38,138,13,"#17130e72");
   for(let i=-2;i<=2;i++){
    rect(i*25-5,49,10,21,"#5a5345");oval(i*25,49,5,5,"#514b40");
    rect(i*25-3,49,6,17,"#282924");rect(i*25-2,51,3,11,"#dda053");
    if(i)stone(i*25+8,45,7,35,rock);
   }
   rect(-14,62,28,20,"#281f19");oval(0,62,14,13,"#281f19");
   for(let i=-10;i<12;i+=4)rect(i,61,3,20,"#66412b");
   rect(-11,67,22,2,"#211e1a");rect(-11,76,22,2,"#211e1a");
   at(0,-16,0,()=>roof(74,54,r>=2));
   if(r===1){
    poly("#302b24",-74,-70,3,-70,-8,-57,-34,-48,-29,-29,-49,-2,-66,-12,-74,12);
    for(let i=0;i<6;i++)line("#81573b",5,-71+i*11,-68,-70+i*9,-4-i*11);
    for(let i=0;i<42;i++)rect(-111+rand()*73,79+rand()*14,4+rand()*6,5,rand()<.5?rock:"#574e40");
   }
   for(const s of [-1,1])for(const t of [-1,1]){
    at(s*106,t*64,0,()=>{
     const size=23+r;
     shadow(0,0,size,size);
     for(let j=20;j>=0;j-=4){
      oval(0,j,size,size*.89,"#433e35");oval(0,j-1,size,size*.88,rock);
      for(let i=-2;i<=2;i++)rect(i*8+j%8, j+size*.81-Math.abs(i)*2,1.5,4,"#534938");
     }
     oval(0,-2,size-4,size-4,"#574d40");
     for(let i=0;i<12;i++){
      if(r===1&&i%4===0)continue;
      at(0,0,i*Math.PI/6,()=>stone(-4,size-8,9,10,rock));
     }
     if(r>=4||r===3&&t<0){
      const h=r===5?38:26;
      for(let i=0;i<12;i++){
       const a=i*Math.PI/6,b=a+Math.PI/6;
       poly(["#506270","#344655","#283540","#2c3742","#374954","#415361","#546676","#75868c","#8c9da1","#768c96","#657881","#556776"][i],0,-h,Math.cos(a)*size,Math.sin(a)*size,Math.cos(b)*size,Math.sin(b)*size);
      }
      oval(0,-h,3,3,brass);
     }
    });
   }
   if(r>=2)for(const s of [-1,1]){
    banner(s*56-8,80);
    if(r>=3)at(s*43,20,0,()=>{stone(-10,-6,20,15,rock);rect(-4,-2,8,10,"#312c25");roof(14,6,true)});
   }
   if(r>=4){
    stone(-29,-54,58,65,rock);
    for(let i=-1;i<=1;i++)rect(i*15-3,-8,6,13,"#372d24");
    at(0,-36,0,()=>roof(34,24,true));
   }
   if(r===5){
    for(const s of [-1,1]){
     line(brass,2,s*73,37,s*43,-16,s*73,-70);
     at(s*83,5,0,()=>{stone(-11,-28,22,40,rock);roof(16,14,true);banner(-7,33)});
    }
    poly("#7a2520",-14,15,14,15,12,34,0,43,-12,34);
    line(brass,4,-8,23,-6,32,6,32,8,23,4,28,0,21,-4,28,-8,23);
   }
  }
  return {paint,hall};
 }
 const icons=[0,1,2].map(kind=>{
  const canvas=document.createElement("canvas");canvas.width=canvas.height=72;
  const q=canvas.getContext("2d");q.translate(36,34);
  q.beginPath();q.moveTo(-28,-26);q.lineTo(28,-26);q.lineTo(26,12);q.lineTo(0,32);q.lineTo(-26,12);q.closePath();
  q.fillStyle="#191b16ed";q.fill();q.lineWidth=3;q.strokeStyle="#b99256";q.stroke();
  q.strokeStyle=q.fillStyle="#efd6a1";q.lineWidth=4;
  if(!kind){
   q.strokeRect(-15,-15,30,30);q.beginPath();q.moveTo(-15,15);q.lineTo(15,-15);q.stroke();
  }else if(kind===1){
   q.rotate(.72);q.fillRect(-3,-8,6,30);q.fillRect(-15,-14,30,10);q.fillRect(-15,-17,6,15);
  }else for(const s of [-1,1]){
   q.save();q.rotate(s*.78);q.fillRect(-2,6,4,16);q.fillRect(-9,6,18,4);
   q.beginPath();q.moveTo(-3,6);q.lineTo(-3,-16);q.lineTo(0,-22);q.lineTo(3,-16);q.lineTo(3,6);q.fill();q.restore();
  }
  return canvas;
 });
 return {icons,lots,site,outside,block,residents,walk,paint:(c,r)=>art(c).paint(r),hall:(c,r)=>art(c).hall(r)};
})();
