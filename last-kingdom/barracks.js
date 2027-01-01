"use strict";
// Reusable building parts. A finished layer is the last frame of its construction.
function createBarracks(){
 const tiers=[{cap:0},{cap:10,cost:150,sec:8},{cap:20,cost:200,sec:12},
  {cap:35,cost:350,sec:16},{cap:60,cost:550,sec:22},{cap:100,cost:850,sec:30}];
 const cache=[];
 function layer(l,k){
  const key=l*8+k;
  if(cache[key])return cache[key];
  const a=document.createElement("canvas");a.width=400;a.height=360;
  const g=a.getContext("2d");g.setTransform(4,0,0,4,200,192);
  const w=17+l*2,stone=l>=3,tile=l>=4;
  function box(x,y,u,v,color){g.fillStyle=color;g.fillRect(x,y,u,v)}
  function poly(color,...p){g.fillStyle=color;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()}
  if(k===0){
   box(-w-7,-23,2*w+14,52,"#49352044");
   box(-w-6,-24,2*w+11,49,l>=4?"#a09276":"#957548");
   for(let j=0;j<90;j++)box((j*37%61-30)*w/31,Math.sin(j*12)*22,2,1,"#49362240");
   box(-w-3,-18,2*w+6,30,stone?"#4d4b44":"#5f4129");
   if(stone)for(let y=7;y<=11;y+=4)for(let i=-w;i<w;i+=7)box(i-(y%3),y,6,3,"#99917c");
  }
  if(k===1){
   box(-w,-17,2*w,25,tile?"#b3a78a":"#80562f");
   for(let x=-w;x<w;x+=5)box(x,-14,1.3,22,tile?"#827968":"#4f351f");
   if(tile)for(let y=-10;y<=7;y+=3)box(-w,y,2*w,.65,"#675d51");
   box(-5,-2,10,12,"#33281d");box(-4,0,4,10,"#5a3f28");
   for(const side of [-1,1])box(side*(w-6)-2,0,4,6,"#2a251e");
  }
  if(k===2){
   const roof=l===5?"#324552":tile?"#544d46":"#78432e";
   poly("#36281e",-w-4,2,-w-2,-14,w,-14,w+6,2);
   poly(roof,-w-4,0,-w+1,-25,w-1,-25,w+4,0);
   poly("#e0c49d55",-w-2,-11,-w+1,-25,w-1,-25,w+2,-11);
   for(let i=1;i<8;i++)box(-w-3+i*.55,-i*3,2*w+6-i*1.1,.7,"#180f0e70");
   for(let i=-w;i<w;i+=4)box(i,-24,.65,23,"#f1cc8b33");
   box(-w-3,-13,2*w+6,2.4,l===5?"#ccaa68":"#523923");
   box(-w-2,-13,2*w+4,.7,"#f1dbad");
   if(l>2){box(w-8,-24,6,10,"#64564b");box(w-9,-25,8,4,"#aba08b");box(w-7,-24,4,2,"#312c29")}
  }
  if(k===3){
   if(l>1)for(const d of [-1,1]){
    box(d*w,13,2,12,"#5b402a");box(d*w-3,16,8,2,"#593721");
    for(let i=0;i<3;i++){box(d*w-2+i*3,12,1,11,"#c0aa78");box(d*w-2+i*3,12,1,3,"#ddd9c4")}
    for(let i=0;i<l;i++)box(d*(10+i*4),24,3,3,"#4f3621");
   }
   if(l>=3)for(const d of [-1,1]){
    box(d*(w-3)-4,-10,8,15,"#756d60");box(d*(w-3)-5,-12,10,7,"#b5a689");
    for(let i=-4;i<5;i+=4)box(d*(w-3)+i-1,-13,2,3,"#d4c6a9");
    if(l===5){
     box(d*(w-3),-33,1,-1+25,"#493420");
     poly("#173452",d*(w-3)+1,-33,d*(w-3)+13,-31,d*(w-3)+10,-28,d*(w-3)+12,-25,d*(w-3)+1,-26);
     box(d*(w-3)+5,-32,1,6,"#dfbd69");box(d*(w-3)+3,-30,5,1,"#dfbd69");
    }
   }
   poly("#2a455b",-4,-9,4,-9,4,-4,0,-1,-4,-4);
   box(-.6,-8,1.2,5,"#ecd08e");box(-2,-7,4,1,"#ecd08e");
  }
  return cache[key]=a;
 }
 function draw(c,b,z){
  const l=b.level,p=b.ticks?b.ticks/(tiers[l+1].sec*60):0;
  c.save();c.translate(b.x,b.y);
  for(let k=0;k<4;k++){
   const t=Math.max(0,Math.min(1,(p-.08-.19*k)/.29)),f=t*t*(3-2*t);
   if(l&&f<1){c.globalAlpha=1-f;c.drawImage(layer(l,k),-50,-48,100,90)}
   if(f){c.globalAlpha=f;c.drawImage(layer(l+1,k),-50,-48-7*(1-f),100,90)}
  }
  if(p){
   c.globalAlpha=Math.min(1,p*12,(1-p)*14);
   for(let d of [-1,1]){
    c.fillStyle="#57391f";for(let i=0;i<3;i++)c.fillRect(d*33,-22+i*12,2,19);
    c.fillStyle="#c4985f";for(let i=0;i<6;i++)c.fillRect(d*33-4,-23+i*8,11,2);
    for(let i=0;i<4;i++)c.fillRect(d*18-8,25+i*2,17,1.6);
   }
   if(z>.35)for(let i=0;i<8;i++){
    const t=(p*9+i*.13)%1;c.fillStyle="#d6b98555";c.beginPath();c.arc(27*Math.sin(i*9),14-t*24,1+4*t,0,7);c.fill();
   }
   c.globalAlpha=1;c.fillStyle="#211b16";c.fillRect(-28,-39,56,4);c.fillStyle="#e9c278";c.fillRect(-27,-38,54*p,2);
  }
  c.restore();
 }
 return {tiers,draw};
}
