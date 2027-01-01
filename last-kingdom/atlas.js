"use strict";
// Static pen and wash chart, drawn once. Relative marker positions use the same frame.
function drawRealm(canvas){
 const c=canvas.getContext("2d");
 let seed=737;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const ink="#503823";
 function path(d,fill,line=ink,w=1){
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke(p);}
 }
 function dot(x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 }
 const wash=c.createRadialGradient(420,285,30,430,310,610);
 wash.addColorStop(0,"#edd6a3");wash.addColorStop(.68,"#ceb17a");wash.addColorStop(1,"#87633c");
 c.fillStyle=wash;c.fillRect(0,0,900,620);
 const coast="M-5 80 Q50 86 87 132 L60 149 126 186 112 210 166 232 152 255 198 279 Q175 310 87 282 L66 312 28 301 -8 327";
 path(coast,"#74867a");
 for(let i=1;i<6;i++){
  c.save();c.translate(-i*7,i*4);path(coast,null,"#d1ce9b99");c.restore();
 }
 for(let i=0;i<320;i++)dot(rand()*900,rand()*620,rand()*44,i%2?"#733a0c08":"#fff7c40d");
 for(let i=0;i<90000;i++)dot(rand()*900,rand()*620,rand()*1.25,"#46211119");
 for(const [d,w] of [
  ["M479 -4 C418 93 505 106 438 185 S430 273 485 296 S483 381 581 425 S573 547 687 624",6],
  ["M930 318 Q793 300 767 370 T581 425",4],
  ["M449 280 Q359 246 300 278 T144 267",3]]){
  path(d,null,"#55463299",w+3);path(d,null,"#81978b",w+1);path(d,null,"#d3d5ad",1);
 }
 const route="M-4 521 Q80 497 144 428 C203 344 255 438 330 342 S283 193 378 151 C501 93 531 133 619 205 S588 321 700 337 Q811 369 802 617";
 path(route,null,"#f1da9a",8);c.setLineDash([6,4]);path(route,null,"#93532c",3);c.setLineDash([]);
 for(const [x,y,a,b] of [[214,497,117,43],[388,419,52,47],[730,238,93,42],[241,179,73,52],[479,201,60,23],[50,369,46,22],[540,549,80,30],[865,471,32,115]]){
  const trees=[];
  for(let i=0;i<a*1.6;i++){
   const t=rand()*6.28,r=Math.sqrt(rand());
   trees.push([x+Math.cos(t)*r*a,y+Math.sin(t)*r*b]);
  }
  for(const [u,v] of trees.sort((a,b)=>a[1]-b[1])){
   c.save();c.translate(u,v);const s=.4+rand()*.65;c.scale(s,s);
   path("M0 4 V-7 M-8 0 L-4 -9 -6 -8 0 -24 6 -8 4 -9 8 0Z",rand()<.32?"#948048":"#687050");
   path("M0 -20 L1 -2 7 -1Z","#38351c88",null);c.restore();
  }
 }
 for(const [x,y,n] of [[35,33,12],[470,32,6],[586,98,10],[749,143,6],[315,486,9],[2,585,6],[825,339,4]]){
  for(let i=0;i<n;i++){
   c.save();c.translate(x+i*29,y+i*7+rand()*22);
   const s=.45+rand()*.9;c.scale(s,s);
   path("M-49 10 Q-22 -13 -6 -53 L2 -63 15 -38 20 -41 39 -5 54 13","#ddbf86");
   path("M2 -63 L4 -32 -3 -20 11 -23 11 -11 35 6 54 13 39 -5 20 -41 15 -38Z","#88643d",null);
   path("M-12 -40 L2 -62 12 -41 5 -46 2 -39 -1 -48Z","#f6e8bc",null);
   for(let j=0;j<9;j++)path("M"+(j*2+5)+" "+(j*5-39)+"l"+(12+rand()*10)+" 21",null,"#5a3d25",.9);
   c.restore();
  }
 }
 for(const [x,y] of [[144,428],[330,342],[378,151],[619,205],[700,337],[80,481],[541,146],[750,385],[254,390]]){
  c.save();c.translate(x,y);
  path("M-32 8 L0 -2 32 8 0 16Z","#775a36");
  for(const k of [0,-17,17]){
   c.save();c.translate(k,k?0:-11);
   path("M-8 6V-17H8V6L0 9Z","#f3da9f",ink,2);
   path("M0 9V-17H8V6Z","#927049");path("M-11 -16L0 -33 11 -16Z","#853e26",ink,2);
   path("M-3 -10v5 M3 -10v5",null,ink,2);c.restore();
  }
  path("M-10 8V-7H10V8L0 12Z","#ebc784");path("M-3 10V4Q0 -5 3 4V10Z",ink);
  c.restore();
 }
 c.translate(88,209);
 for(let i=0;i<8;i++){
  c.rotate(Math.PI/4);c.save();if(i%2===0)c.scale(.58,.58);
  path("M-6 0L0 -44 6 0Z","#e2cb94");path("M0 0V-44L6 0Z",ink);c.restore();
 }
 dot(0,0,5,ink);
}
