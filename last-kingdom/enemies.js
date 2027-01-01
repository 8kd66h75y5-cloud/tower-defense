"use strict";
// Multipliers relative to the v20 warrior. Cost is a share of the wave budget.
const Enemies=(()=>{
 const classes={
  goblin:{name:"Разведчики",from:1,hp:.45,speed:1.65,damage:.5,cost:1,bypass:.88,radius:6.4,stride:1.18,voice:1.08},
  orc:{name:"Воины",from:3,hp:1,speed:1,damage:1,cost:1.65,bypass:.52,radius:9.2,stride:1,voice:1},
  armor:{name:"Латники",from:7,hp:2,speed:.65,damage:1.2,cost:3.6,bypass:.23,radius:10,stride:.82,voice:.84},
  breaker:{name:"Разрушители",from:12,hp:3,speed:.55,damage:2.5,cost:4.7,bypass:0,radius:10.8,stride:.7,voice:.69},
  shaman:{name:"Шаманы",from:17,hp:.8,speed:.85,damage:.4,cost:2.1,bypass:.52,radius:8.1,stride:.92,voice:1.26},
  chief:{name:"Вождь",from:30,hp:18,speed:.78,damage:1.6,cost:20,bypass:0,radius:13,stride:.61,voice:.59}
 };
 const capacity=(kind,day)=>Math.round((7+Math.floor((day-1)/3))*classes[kind].hp*100)/100;
 const arrow=(f,damage,pierce=0)=>f.kind==="armor"?damage*(1-.3*(1-pierce)):damage;
 // Reuse a three-slot sorted buffer. Queries only run at the support cadence.
 const near=[],distance=[];
 function support(f,grid,time){
  if(f.kind==="chief"){
   const fraction=f.hp/f.maxHP,previous=f.stage;
   f.stage=fraction>.7?1:fraction>.35?2:3;
   if(f.stage===1)return;
   if(f.stage!==previous)f.pulse=time;
   if(f.stage===3){
    if(time>=f.pulse){f.rage=time+3;f.pulse=time+7;}
    return;
   }
   if(time<f.pulse)return;
   f.pulse=time+6;
   grid.around(f,155,p=>{if(p.kind!=="chief")p.buff=time+3;});
   f.cast=time+.55;
   return;
  }
  if(time<f.pulse)return;
  f.pulse=time+2.8;
  near.length=distance.length=0;
  let escort=null,closest=Infinity;
  grid.around(f,115,(p,d)=>{
   if(p.kind!=="shaman"&&d<closest){escort=p;closest=d;}
   if(p.hp>=p.maxHP||p.healAfter>time||p.kind==="chief")return;
   let i=0;
   while(i<near.length&&distance[i]<=d)i++;
   if(i>=3)return;
   for(let j=Math.min(2,near.length);j>i;j--){near[j]=near[j-1];distance[j]=distance[j-1];}
   near[i]=p;distance[i]=d;
  });
  // Follow the same obstacle route and pace as the nearest escort.
  if(escort){f.flank=escort.flank;f.lane=escort.lane;f.repath=true;}
  f.pace=escort?Math.max(.7*f.cruise,Math.min(f.cruise,escort.cruise*1.04)):f.cruise;
  for(const p of near){
   p.hp=Math.min(p.maxHP,p.hp+Math.min(3,.13*p.maxHP));
   p.healAfter=time+2.8;p.mend=time+.55;f.cast=time+.55;
  }
  near.length=0;
 }
 return {classes,capacity,arrow,support};
})();
