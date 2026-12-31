"use strict";
// World features are baked into the existing terrain tiles.
function createFrontier(camps,rand){
 const lakes=[[5830,1310,168,105],[7690,3300,135,86],[6100,3800,120,92],[8020,1810,113,74]];
 const rocks=[],huts=[],groups=[];
 const rng=rand(8219);
 for(let i=0;i<8;i++){
  if(i===3)continue;
  const [x,y]=camps[i],a=Math.atan2(2500-y,6680-x);
  groups.push({x,y,a,orc:i%2===1});
  for(let k=-2;k<=2;k++){
   const t=a+Math.PI+k*.68,r=90+35*rng();
   huts.push({x:x+r*Math.cos(t),y:y+r*Math.sin(t),a:t,type:i%2?(k===0?0:2):(k%2?1:0)});
  }
  for(const side of [-1,1])for(let n=0;n<3;n++){
   const f=350+95*n,l=side*(265+rng()*75);
   rocks.push({x:x+Math.cos(a)*f-Math.sin(a)*l,y:y+Math.sin(a)*f+Math.cos(a)*l,w:62+rng()*56,h:64+rng()*70,k:rng()});
  }
 }
 function reserved(x,y,p=0){
  return lakes.some(([u,v,w,h])=>((x-u)/(w+p))**2+((y-v)/(h+p))**2<=1)||
   groups.some(g=>(x-g.x)**2+(y-g.y)**2<(170+p)**2);
 }
 function woods(x,y){
  return ((x-7340)/435)**2+((y-1240)/265)**2<1||((x-7460)/400)**2+((y-3900)/340)**2<1||
   ((x-8140)/225)**2+((y-2900)/300)**2<1;
 }
 function paint(q,x,y,size){
  const near=(a,b)=>a>x-220&&b>y-220&&a<x+size+220&&b<y+size+220;
  for(const [u,v,w,h] of lakes){
   if(!near(u,v))continue;
   q.save();q.translate(u,v);
   for(const [scale,color] of [[1.12,"#787547"],[1.05,"#b19b69"],[1,"#74968a"],[.92,"#527c77"],[.72,"#426d6a"]]){
    q.beginPath();
    for(let j=0;j<72;j++){
     const a=j*Math.PI/36,r=scale*(1+.064*Math.sin(5*a)+.035*Math.cos(9*a));
     q.lineTo(Math.cos(a)*w*r,Math.sin(a)*h*r);
    }
    q.closePath();q.fillStyle=color;q.fill();
   }
   for(let j=0;j<60;j++){
    const a=2.4*j;
    q.fillStyle=j%2?"#625e40":"#ae9a55";q.fillRect(w*Math.cos(a)*1.03,h*Math.sin(a)*1.03,3,7);
    q.fillStyle="#bad4b652";q.fillRect(w*.76*Math.cos(a)*Math.sin(j),h*.77*Math.sin(a),6+j%13,1.3);
   }
   q.restore();
  }
  for(const g of groups)if(near(g.x,g.y)){
   q.save();q.translate(g.x,g.y);
   const soil=q.createRadialGradient(0,0,10,0,0,170);
   soil.addColorStop(0,"#865733da");soil.addColorStop(1,"#9d724300");
   q.fillStyle=soil;q.fillRect(-170,-170,340,340);
   q.rotate(g.a);
   for(let j=-13;j<=13;j++){
    q.save();q.rotate(Math.PI+j*.105);
    q.fillStyle="#463221";q.fillRect(141,-7,8,14);q.fillStyle="#b48b5a";q.fillRect(140,-5,6,10);q.restore();
   }
   // Hide banners and stacked split logs mark the two camp styles.
   for(const side of [-1,1]){
    q.save();q.translate(15,side*68);
    q.fillStyle="#3f3021";q.fillRect(-6,-18,5,45);
    q.fillStyle=g.orc?"#8b3929":"#47512c";q.fillRect(-3,-17,22,14);
    q.fillStyle="#dbc28d";q.fillRect(4,-14,3,8);q.fillRect(1,-12,9,2);
    for(let n=0;n<5;n++){
     q.fillStyle=n%2?"#98683d":"#755030";q.fillRect(-46,-12+n*5,31,4);
     q.fillStyle="#bf925d";q.fillRect(-46,-12+n*5,3,4);
    }
    q.restore();
   }
   for(let j=0;j<11;j++){q.rotate(Math.PI*2/11);q.fillStyle="#4a4237";q.fillRect(14,-5,7,10);}
   for(const [r,color] of [[15,"#4d3021"],[11,"#cd5725"],[6,"#ffca65"]]){
    q.fillStyle=color;q.beginPath();q.arc(0,0,r,0,7);q.fill();
   }
   q.restore();
  }
  for(const h of huts)if(near(h.x,h.y)){
   q.save();q.translate(h.x,h.y);q.rotate(h.a);q.fillStyle="#38281b70";q.fillRect(-18,-16,57,51);
   if(h.type===0){
    for(let j=0;j<14;j++){
     q.rotate(Math.PI/7);q.fillStyle=j%2?"#735036":"#92683e";q.beginPath();q.moveTo(0,0);q.lineTo(32,-8);q.lineTo(32,8);q.fill();
    }
    q.fillStyle="#413329";q.fillRect(-29,-8,10,16);
   }else{
    q.fillStyle=h.type===1?"#ad865d":"#8c4a35";q.fillRect(-21,-24,42,48);
    q.fillStyle="#3a2a2577";q.fillRect(0,-24,22,48);q.fillStyle="#d0a876";q.fillRect(-2,-28,4,56);
    q.fillStyle="#37271b";q.fillRect(-23,-8,8,16);
   }
   q.restore();
  }
 }
 return {lakes,rocks,huts,groups,paint,reserved,woods};
}
