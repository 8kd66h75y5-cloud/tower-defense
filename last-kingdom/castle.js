"use strict";
// Positions in the unscaled octagon. Towers and defenders are independent.
const Castle = (() => {
 const corners=[[354,129],[145,332],[-145,332],[-354,129],
                [-354,-129],[-145,-332],[145,-332],[354,-129]];
 const pairs=[[-344,74],[-354,129],[-245,217],[-145,332],[145,332],
              [354,129],[-291,174],[245,217],[0,301],[-194,265]];
 const stages=[
  {name:"Заброшенная крепость",cost:0,wall:650,gate:1800,hall:3800,count:6,damage:1,range:178,cd:.49,
   stone:"#646861",cap:"#85867a",cloth:"#66513b",helm:"#775b41",wood:"#70513b"},
  {name:"Восстановленная крепость",cost:180,wall:850,gate:2150,hall:4400,count:8,damage:1,range:198,cd:.43,
   stone:"#808178",cap:"#a8a593",cloth:"#465e6a",helm:"#6a7475",wood:"#825837"},
  {name:"Укреплённая крепость",cost:340,wall:1100,gate:2500,hall:5000,count:12,damage:2,range:218,cd:.42,
   stone:"#9b9686",cap:"#bcb4a0",cloth:"#3a6180",helm:"#87959c",wood:"#905f36"},
  {name:"Развитая крепость",cost:560,wall:1350,gate:3000,hall:5800,count:16,damage:2,range:240,cd:.37,
   stone:"#b1ab99",cap:"#d2cbb7",cloth:"#234a76",helm:"#b2bdbe",wood:"#875032"},
  {name:"Цитадель",cost:850,wall:1700,gate:3700,hall:6800,count:20,damage:3,range:262,cd:.35,
   stone:"#c2b9a2",cap:"#e4d8ba",cloth:"#762d27",helm:"#d6b66c",wood:"#75442b"}
 ];
 function garrison(stage,x,y,scale){
  const list=[];
  for(let i=0;i<stage.count/2;i++){
   const [u,v]=pairs[i];
   for(const side of [-1,1])list.push({kind:"archer",garrison:stage,
    x:x+u*scale,y:y+side*v*scale,phase:i+side,cd:0});
  }
  return list;
 }
 return {corners,stages,garrison};
})();
