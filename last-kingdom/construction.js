"use strict";
// Shared, lazily painted tower parts. Time is tracked in simulation ticks,
// independent of visibility, camera LOD, and browser redraw frequency.
function createConstruction(paint,visible,onMax){
 const seconds=[0,6,5,8,10,12],jobs=[],cache=[];
 const dust=Array.from({length:48},()=>({age:1}));
 let cursor=0,cloudLife=0;
 const scale=4,left=32,top=48,width=72,height=80;
 const supports=1,braces=2,deck=3,rail=4,trim=5,flag=6;
 const bound=x=>Math.max(0,Math.min(1,x));
 function ease(x){x=bound(x);return x*x*(3-2*x);}
 function sprite(level,part,role){
  const key=level*10+part+(role==="sniper"?60:role==="rapid"?120:0);
  if(cache[key])return cache[key];
  const canvas=document.createElement("canvas");
  canvas.width=width*scale;canvas.height=height*scale;
  const g=canvas.getContext("2d");
  g.setTransform(scale,0,0,scale,left*scale,top*scale);
  if(part===7){
   // The courses are exposed only while the upper floor is open.
   const w=10+2*level;
   g.fillStyle="#49473c";g.fillRect(-w,4-w,2*w,2*w-4);
   for(let j=0;j<7;j++){
    const dy=(2*w-4)/7,y=4-w+j*dy;
    for(let i=-w-(j%2)*4;i<w;i+=8){
     const x=Math.max(-w,i),len=Math.min(w,i+8)-x;
     g.fillStyle=(j+i)%3===0?"#a7a493":"#89897b";
     g.fillRect(x+.3,y+.3,len-.6,dy-.55);
     g.fillStyle="#c6bfaa";g.fillRect(x+.5,y+.3,len-1,.55);
    }
   }
  }else if(level)paint(g,level,part,role);
  else temporary(g,part);
  cache[key]=canvas;return canvas;
 }
 function temporary(g,part){
  const line=(x,y,u,v,size,col)=>{
   g.lineWidth=size;g.strokeStyle=col;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  const beam=(x,y,u,v,w)=>{
   line(x+1,y+1,u+1,v+1,w+1,"#30241977");
   line(x,y,u,v,w,"#603b22");line(x-.35,y-.4,u-.35,v-.4,w*.52,"#b38250");
  };
  if(part===0){
   // Survey string, stakes and trodden earth.
   g.fillStyle="#76543150";g.fillRect(-15,-15,30,30);
   g.strokeStyle="#f1d89d";g.lineWidth=.6;g.strokeRect(-15,-15,30,30);
   for(const x of [-15,15])for(const y of [-15,15]){
    beam(x,y+1,x,y-3,2.4);g.fillStyle="#e5c28b";g.fillRect(x-1,y-4,2,1.5);
   }
  }else if(part===1){
   for(let j=0;j<3;j++)beam(-11+j,0+j*2.7,8+j,j*2.7,2.6);
   for(const x of [-6,5])line(x,-1,x+1,7,1.1,"#433126");
   for(let r=1;r<4;r++){
    g.beginPath();g.ellipse(13,2,r*1.35,r,0,0,Math.PI*2);
    g.strokeStyle="#e2bb77";g.lineWidth=.8;g.stroke();
   }
   line(16,3,19,7,.8,"#ddbb83");
  }else if(part===2){
   for(let j=0;j<3;j++)for(let k=0;k<2;k++){
    const x=6*k+j%2,y=3*j;
    g.fillStyle="#46463d";g.fillRect(x,y,6,4);
    g.fillStyle=j%2?"#a8a796":"#969787";g.fillRect(x+.3,y,5.3,2.7);
    g.fillStyle="#ccc9b2";g.fillRect(x+.4,y,5,.55);
   }
  }else if(part===3){
   for(const x of [-3,3])beam(x,-9,x,10,1.6);
   for(let j=-7;j<=9;j+=3.4)beam(-3,j,3,j,1.15);
  }else if(part===4){
   for(const x of [-3,3])beam(x,-21,x,21,1.7);
   for(let j=-20;j<20;j+=10){
    beam(-4,j,4,j,1.6);beam(-3,j,3,j+10,1);
    line(-4,j-1,-1,j+1,.8,"#ecce8d");
   }
   beam(-4,20,4,20,1.6);
  }else if(part===5)beam(-12,0,12,0,2.7);
  else if(part===6){
   const grad=g.createRadialGradient(0,0,0,0,0,1);
   grad.addColorStop(0,"#151d16b0");grad.addColorStop(1,"transparent");
   g.scale(24,20);g.fillStyle=grad;g.fillRect(-1,-1,2,2);
  }
 }
 function start(b,to,role=b.role){
  if(b.work)return false;
  // Cancel an unreleased draw only. Arrows in flight own their reservations.
  if(b.target){b.target.reserved-=b.shot;b.target=null;}
  b.pull=0;b.cd=0;
  b.work={to,role,tick:0,total:seconds[to]*60,beat:Math.floor(seconds[to]*9)};
  jobs.push(b);return true;
 }
 function strike(b,w){
  if(!visible(b.x,b.y,42))return;
  const stone=w.to>=3&&w.tick<w.total*.8;
  const n=Math.floor(w.tick/23);
  Sound.play(stone?"layStone":n%3?"hammer":"timber",b);
  cloudLife=32;
  for(let i=0;i<3;i++){
   const p=dust[cursor++%dust.length];
   p.x=b.x+Math.sin(n*2.4+i)*14;p.y=b.y+10+Math.cos(n+i)*6;
   p.age=0;p.dir=i-1;
  }
 }
 function advance(ticks){
  if(cloudLife>0){
   cloudLife-=ticks;
   for(let i=0;i<dust.length;i++)if(dust[i].age<1)dust[i].age+=ticks/32;
  }
  for(let i=jobs.length-1;i>=0;i--){
   const b=jobs[i],w=b.work;
   w.tick+=ticks;
   if(w.tick>=w.total){
    b.level=w.to;b.role=w.role;b.work=null;
    if(b.level===5)onMax?.();
    jobs[i]=jobs[jobs.length-1];jobs.pop();
   }else if(w.tick>=w.beat&&w.tick<w.total*.92){
    strike(b,w);
    w.beat+=23+Math.floor(9*Math.abs(Math.sin(w.beat+b.x)));
   }
  }
 }
 function particles(c,z){
  if(z<.24||cloudLife<=0)return;
  c.save();
  for(const p of dust){
   const a=p.age;
   if(a>=1||!visible(p.x,p.y,15))continue;
   c.globalAlpha=.35*(1-a);c.fillStyle="#d4b784";
   c.beginPath();c.ellipse(p.x+a*p.dir*6,p.y-a*8,2+4*a,1.5+3*a,0,0,Math.PI*2);c.fill();
  }
  c.restore();
 }
 function stamp(c,img,x,y,a){
  if(a<=0)return;
  c.globalAlpha=a;c.drawImage(img,x-left,y-top,width,height);
 }
 // Moving individual boards, courses of stone, and sections of parapet.
 // Crop on integer atlas pixels so neighbouring strips meet exactly.
 function pieces(c,l,role,part,t,start,end,n,horizontal,remove=false,opacity=1){
  const a=bound((t-start)/(end-start));
  if(remove?a===1:a===0)return;
  const img=sprite(l,part,role);
  if(remove?a===0:a===1){stamp(c,img,0,0,opacity);return;}
  const w=10+l*2;
  for(let i=0;i<n;i++){
   let f=ease((a*(n+1)-i)/2);
   if(remove)f=1-f;
   if(!f)continue;
   const lo=i?Math.round(2*w*i/n)-w:-30;
   const hi=i===n-1?30:Math.round(2*w*(i+1)/n)-w;
   const x=horizontal?-30:lo,y=horizontal?-hi:-30;
   const dx=horizontal?60:hi-lo,dy=horizontal?hi-lo:60;
   c.globalAlpha=f*opacity;
   c.drawImage(img,(x+left)*scale,(y+top)*scale,dx*scale,dy*scale,
    x+(1-f)*(i%2?3:-3),y-(1-f)*8,dx,dy);
  }
 }
 function draw(c,b,z,shadows){
  const w=b.work,l=w?w.to:b.level,t=w?w.tick/w.total:1,old=w&&l>1?b.level:l-1;
  const size=10+l*2;
  c.save();c.translate(b.x,b.y);
  if(shadows){
   const radius=size-(w&&old?2*(1-t):0);
   c.globalAlpha=old?1:ease((t-.18)*3);
   c.drawImage(sprite(0,6),8*scale,28*scale,48*scale,40*scale,
    6-radius*1.8,9-radius*1.45,radius*3.6,radius*2.9);
  }
  if(!w){
   stamp(c,sprite(l,0,b.role),0,0,1);c.restore();return 1;
  }
  const fade=ease((1-t)/.12),detail=z>.22;
  if(!old)stamp(c,sprite(0,0),0,0,ease(t/.08)*ease((.8-t)/.25));
  if(detail){
   const materials=ease((t-.07)/.1);
   stamp(c,sprite(0,1),-8,20+6*(1-materials),materials*fade);
   if(l>=3){
    const a=ease((t-.1)/.11);
    stamp(c,sprite(0,2),9,19+5*(1-a),a*fade);
   }
  }
  if(old){
   if(old===5)stamp(c,sprite(old,flag,b.role),0,0,ease(1-t/.23));
   pieces(c,old,b.role,supports,t,.24,.46,3,true,true);
   if(old<3)pieces(c,old,b.role,braces,t,.25,.44,2,false,true);
   pieces(c,old,b.role,deck,t,.23,.49,5,false,true);
   if(old>=2)pieces(c,old,b.role,rail,t,.14,.31,3,true,true);
   pieces(c,old,b.role,trim,t,.08,.23,3,false,true);
  }
  if(l<3){
   pieces(c,l,w.role,supports,t,.19,.38,2,false);
   pieces(c,l,w.role,braces,t,.34,.49,l,false);
   for(let i=0;i<3;i++){
    const f=ease((t-.46-i*.026)/.08);
    stamp(c,sprite(0,5),0,7-i*7-6*(1-f),f*ease((.8-t)/.08));
   }
  }else{
   pieces(c,l,w.role,supports,t,.20,.63,7,true);
   if(detail&&t<.80)pieces(c,l,w.role,7,t,.22,.65,7,true,false,ease((.80-t)/.12));
  }
  pieces(c,l,w.role,deck,t,l<3 ? .65 : .55,.82,l<4?size/2:5,l>=4);
  if(l===1&&detail&&t>.78){
   const f=ease((t-.78)/.10)*fade;
   for(let i=-1;i<=1;i+=2)stamp(c,sprite(0,5),0,i*(size-2)-4*(1-f),f);
  }
  if(l>=2)pieces(c,l,w.role,rail,t,.76,.9,4,true);
  pieces(c,l,w.role,trim,t,.84,.96,4,false);
  if(l===5){
   const a=ease((t-.88)/.105);
   stamp(c,sprite(l,flag,w.role),0,(1-a)*22,a);
  }
  if(detail){
   const ladder=ease((t-(old ? .14 : .55))/.10);
   stamp(c,sprite(0,3),-size+6,size+2+7*(1-ladder),ladder*fade);
   if(l>=3)for(let i=0;i<2;i++){
    const f=ease((t-.055-i*.04)/.13);
    stamp(c,sprite(0,4),(i?1:-1)*(size+4+5*(1-f)),1,f*ease((.94-t)/.14));
   }
  }
  c.restore();
  return ease((t-.94)/.06);
 }
 function progress(c,b,z){
  const w=b.work,ratio=w.tick/w.total;
  c.save();c.translate(b.x,b.y-((w.to===5?44:26)+10/z));c.scale(1/z,1/z);
  c.fillStyle="#1d201cd9";c.fillRect(-26,-4,52,8);
  c.fillStyle="#716554";c.fillRect(-24,-2,48,4);
  c.fillStyle="#e6bb6d";c.fillRect(-24,-2,48*ratio,4);
  c.restore();
 }
 function reset(){jobs.length=cursor=cloudLife=0;for(const p of dust)p.age=1;}
 return {start,advance,draw,progress,particles,reset,seconds};
}
