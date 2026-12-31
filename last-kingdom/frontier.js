"use strict";
// World features are baked into the existing terrain tiles.
function createFrontier(camps,rand){
 const lakes=[[5340,1090,184,105],[8290,3520,132,89],[5600,4180,126,97],[8110,1400,119,82]];
 const rocks=[],huts=[],groups=[],fences=[];
 const rng=rand(8219);
 // Outcrops follow broken ridges, independent of the camp sites.
 for(const [x,y,a,count] of [[4370,1650,-.8,9],[5560,570,.1,6],[7570,670,.86,8],
   [8500,2020,1.15,5],[7270,4530,-.56,10],[4990,3660,.85,7],[5780,4650,-.5,4]]){
  let d=0;
  for(let n=0;n<count;n++){
   const w=30+rng()**2*102,h=w*(.65+rng()*.52),turn=a+rng()*1.7-.85;
   d+=w*(.56+rng()*.7);
   const v=(rng()-.5)*155,u=x+d*Math.cos(a)-v*Math.sin(a),b=y+d*Math.sin(a)+v*Math.cos(a);
   if(u>8620||b>4840||Math.hypot(u-6680,b-2500)<1760||camps.some(([cx,cy])=>Math.hypot(u-cx,b-cy)<380)||
      lakes.some(([cx,cy,r])=>Math.hypot(u-cx,b-cy)<r+w+45))continue;
   rocks.push({x:u,y:b,w,h,k:rng(),turn});
   if(w>66)for(let j=0;j<3;j++){
    const t=rng()*6.28,r=w*(.88+rng()*.44);
    rocks.push({x:u+Math.cos(t)*r,y:b+Math.sin(t)*r,w:12+rng()*22,h:16+rng()*22,k:rng(),turn:t});
   }
  }
 }
 for(let i=0;i<8;i++){
  if(i===3)continue;
  const [x,y]=camps[i],a=Math.atan2(2500-y,6680-x);
  const g={x,y,a,orc:i%2===1,props:[],seed:rng()};groups.push(g);
  const count=5+Math.floor(rng()*4);
  for(let j=0,n=0;j<120&&n<count;j++){
   const t=a+.53+rng()*5.22,r=66+rng()*96;
   const u=x+r*Math.cos(t),v=y+r*Math.sin(t);
   if(huts.some(h=>Math.hypot(h.x-u,h.y-v)<74))continue;
   huts.push({x:u,y:v,a:t+rng()-.5,type:n===0?0:n===1?1:i%2?2:Math.floor(rng()*3),size:.72+rng()*.51});
   n++;
  }
  for(let j=0;j<22;j++){
   const t=rng()*6.28,r=35+rng()*137,u=r*Math.cos(t),v=r*Math.sin(t);
   if(huts.every(h=>Math.hypot(h.x-x-u,h.y-y-v)>44))
    g.props.push({u,v,t:rng()*3,kind:j%3});
  }
  for(let j=0;j<3;j++){
   const t=a+1.1+j*1.35+rng()*.85,r=175+rng()*17,len=34+rng()*56;
   fences.push({x:x+r*Math.cos(t),y:y+r*Math.sin(t),a:t+1.24+rng()*.65,len});
  }
 }
 function reserved(x,y,p=0){
  return lakes.some(([u,v,w,h])=>((x-u)/(w+p))**2+((y-v)/(h+p))**2<=1)||
   groups.some(g=>(x-g.x)**2+(y-g.y)**2<(216+p)**2);
 }
 function woods(x,y){
  return ((x-7300)/395)**2+((y-850)/265)**2<1||((x-7540)/375)**2+((y-4180)/300)**2<1||
   ((x-8350)/215)**2+((y-2900)/300)**2<1;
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
   const random=rand(g.seed*1e7);
   for(let j=0;j<220;j++){
    q.fillStyle=j%3?"#452f234f":"#d6b47169";
    q.fillRect(random()*300-150,random()*280-140,1+random()*5,2);
   }
   for(const p of g.props){
    q.save();q.translate(p.u,p.v);q.rotate(p.t);
    if(p.kind===0){
     q.fillStyle="#57371f";q.fillRect(-10,-9,21,21);
     q.fillStyle="#ab7e50";q.fillRect(-8,-7,16,15);
     q.strokeStyle="#604327";q.lineWidth=2;q.beginPath();q.moveTo(-8,-7);q.lineTo(8,8);q.moveTo(8,-7);q.lineTo(-8,8);q.stroke();
    }else if(p.kind===1){
     for(let k=0;k<4;k++){q.fillStyle=k%2?"#563b26":"#966a41";q.fillRect(-12,k*4,24,3.8);}
    }else{
     q.fillStyle="#382b20";q.fillRect(0,-15,3,28);
     q.fillStyle=g.orc?"#8b3929":"#47512c";q.fillRect(2,-14,16,11);
     q.fillStyle="#d6b884";q.fillRect(7,-12,3,7);
    }
    q.restore();
   }
   for(let j=0;j<11;j++){q.rotate(Math.PI*2/11);q.fillStyle="#4a4237";q.fillRect(14,-5,7,10);}
   for(const [r,color] of [[15,"#4d3021"],[11,"#cd5725"],[6,"#ffca65"]]){
    q.fillStyle=color;q.beginPath();q.arc(0,0,r,0,7);q.fill();
   }
   q.restore();
  }
  for(const f of fences)if(near(f.x,f.y)){
   q.save();q.translate(f.x,f.y);q.rotate(f.a);
   q.fillStyle="#412f21";q.fillRect(-f.len/2,-3,f.len,7);
   for(let k=-f.len/2;k<f.len/2;k+=9){
    q.fillStyle="#765135";q.fillRect(k,-6,7,13);q.fillStyle="#c0935e";q.fillRect(k,-6,6,5);
   }
   q.restore();
  }
  for(const h of huts)if(near(h.x,h.y)){
   q.save();q.translate(h.x,h.y);q.rotate(h.a);q.scale(h.size,h.size);q.fillStyle="#38281b70";q.fillRect(-18,-16,57,51);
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
 return {lakes,rocks,huts,groups,fences,paint,reserved,woods};
}
