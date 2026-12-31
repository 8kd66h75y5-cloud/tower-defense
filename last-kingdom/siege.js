"use strict";
function createSiege(corners,X,Y){
 const labels=["Юго-восток","Юг","Юго-запад","Ворота","Северо-запад","Север","Северо-восток","Восток"];
 const sides=corners.map(([x,y],i)=>{
  const [u,v]=corners[(i+1)%8],length=Math.hypot(u-x,v-y);
  return {i,name:labels[i],x:(x+u)/2,y:(y+v)/2,nx:(v-y)/length,ny:(x-u)/length,
   angle:Math.atan2(v-y,u-x),hp:0,stage:0,repair:0,fall:0};
 });
 const walls=sides.filter(s=>s.i!==3);
 const camps=[[8010,3900],[6670,4520],[5170,4090],[0,0],[5180,920],[6680,450],[8040,1090],[8480,2480]];
 const waves=[[3],[3,5,3,1],[3,5,7,1],[3,4,5,6,7,0,1,2]];
 const directions=day=>waves[day<10?0:day<20?1:day<30?2:3];
 let max=0,dirty=false;
 function grade(s){
  const n=s.hp<=0?4:s.hp<=max*.25?3:s.hp<=max*.5?2:s.hp<=max*.75?1:0;
  if(s.stage!==n){s.stage=n;dirty=true;}
 }
 function reset(hp,fresh){
  const increase=hp-max;max=hp;
  for(const s of walls){
   if(fresh){s.hp=hp;s.repair=s.fall=0;}
   else if(s.hp>0)s.hp=Math.min(max,s.hp+increase);
   grade(s);
  }
  dirty=false;
 }
 function strike(s,amount,scale){
  s.hp=Math.max(0,s.hp-amount);grade(s);
  if(!s.hp){
   s.fall=1;
   Sound.play("masonry",{x:X+s.x*scale,y:Y+s.y*scale});
  }
 }
 const price=s=>Math.ceil((max-s.hp)*.05);
 function advance(ticks){
  let closed=false;
  for(const s of walls){
   if(s.fall)s.fall=Math.max(0,s.fall-ticks/60);
   if(!s.repair)continue;
   const before=s.repair;
   s.repair=Math.max(0,s.repair-ticks);
   if(Math.floor(before/36)!==Math.floor(s.repair/36))Sound.play("layStone",{x:X+s.x,y:Y+s.y});
   if(!s.repair){s.hp=max;grade(s);closed=true;}
  }
  return closed;
 }
 // Cut through the cached curtain, foundation and parapet together.
 function scars(q){
  for(const s of walls){
   if(!s.stage)continue;
   q.save();q.translate(s.x,s.y);q.rotate(s.angle);
   const severity=s.stage;
   if(severity===4){
    q.clearRect(-51,-40,102,112);
    q.fillStyle="#524636";q.fillRect(-51,-6,102,71);
    q.fillStyle="#937755";q.fillRect(-51,-8,102,74);
    for(let i=0;i<78;i++){
     q.fillStyle=["#645e51","#908875","#afa792","#554e43"][i%4];
     const x=(i%2?1:-1)*(i%4<2?41+i%12:i*17%48);
     q.fillRect(x-4,(i*31)%82-14,4+i%9,3+i%6);
    }
   }else{
    for(let i=0;i<severity*3;i++){
     const x=(i*41)%117-54;
     q.strokeStyle="#332e25";q.lineWidth=1+severity*.6;q.beginPath();
     q.moveTo(x,2);q.lineTo(x+6,10);q.lineTo(x-3,18);q.lineTo(x+4,18+severity*8);q.stroke();
     if(severity>1){q.fillStyle="#453f35";q.fillRect(x,1,4+severity*2,5+severity*2);}
     if(severity===3){q.fillStyle="#756e5f";q.fillRect(x-4,10+i%5,9,7);}
    }
   }
   q.restore();
  }
 }
 function effects(q,scale){
  for(const s of walls){
   if(!s.repair&&!s.fall)continue;
   q.save();q.translate(X+s.x*scale,Y+s.y*scale);q.rotate(s.angle);q.scale(scale,scale);
   if(s.repair){
    const t=1-s.repair/300;
    if(s.stage===4){
     for(let j=0;j<7;j++)for(let k=0;k<6;k++){
      const n=j*6+k;
      q.globalAlpha=Math.min(1,Math.max(0,(t*48-n)/4));
      q.fillStyle=(j+k)%2?"#978f7d":"#aca693";q.fillRect(-51+k*17,54-j*9,16,8);
     }
    }
    q.globalAlpha=Math.min(1,(1-t)*7);
    q.fillStyle="#553820";for(let j=-54;j<=54;j+=18)q.fillRect(j,-15,4,85);
    for(let j=0;j<4;j++){q.fillStyle="#be8b54";q.fillRect(-58,j*21,118,5);q.fillStyle="#523d2d";q.fillRect(-58,j*21+5,118,2);}
    for(let j=0;j<6;j++){q.fillStyle="#816148";q.fillRect(-48,-24+j*3,40,2.4);}
   }
   const f=s.fall||s.repair%36/36;
   q.globalAlpha=.23*f;q.fillStyle="#d8c3a0";
   for(let j=0;j<12;j++){q.beginPath();q.arc(9*j-48,(j*23)%65-15*(1-f),5+(1-f)*13,0,7);q.fill();}
   q.restore();
  }
 }
 return {sides,walls,camps,directions,price,reset,strike,advance,scars,effects,
  get lowest(){let hp=max;for(const s of walls)hp=Math.min(hp,s.hp);return hp;},
  get seconds(){let n=0;for(const s of walls)n=Math.max(n,s.repair);return Math.ceil(n/60);},
  changed(){const result=dirty;dirty=false;return result;}};
}
