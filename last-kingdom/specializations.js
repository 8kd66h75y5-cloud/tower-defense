"use strict";
function towerRoles(levels){
 const types={
  sniper:{name:"Снайперская",purpose:"Латники, разрушители и вождь",power:1.6,reach:1.35,speed:.75,pierce:.5},
  rapid:{name:"Скорострельная",purpose:"Разведчики и плотные группы",power:.8,reach:.9,speed:1.8,pierce:0},
  general:{name:"Универсальная",purpose:"Смешанные отряды",power:1.2,reach:1.1,speed:1.1,pierce:.15}
 };
 for(const v of Object.values(types)){
  for(const l of [4,5]){
   const base=levels[l-1];
   v[l]={name:v.name,range:base.range*v.reach,cd:base.cd/v.speed,damage:base.damage*v.power,pierce:v.pierce};
  }
 }
 const number=n=>String(+n.toFixed(2)).replace(".",",");
 const stats=b=>b.level<4?levels[b.level-1]:types[b.role||"general"][b.level];
 const summary=v=>"Урон "+number(v.damage)+" · Радиус "+number(v.range)+" · "+number(1/v.cd)+" выстр./с";
 const fee=l=>l===3?levels[3].cost:l===4?65:90;
 return {types,stats,summary,fee};
}
