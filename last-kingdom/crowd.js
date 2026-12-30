"use strict";
// Uniform spatial hash for any list of actors with x, y and radius.
// Positions are committed sequentially. A simulation step is shorter than
// the spare width of a bucket beyond two collision radii.
function createCrowd(width,height){
 const cols=Math.ceil(width/32)+2;
 const heads=new Int32Array(cols*(Math.ceil(height/32)+2));
 const used=new Int32Array(heads.length);
 let count=0,actors=[];
 const bucket=(x,y)=>(Math.floor(y/32)+1)*cols+Math.floor(x/32)+1;
 function insert(i){
  const f=actors[i],id=bucket(f.x,f.y);
  if(!heads[id])used[count++]=id;
  f.bucket=id;f.next=heads[id];heads[id]=i+1;
 }
 function rebuild(list){
  while(count)heads[used[--count]]=0;
  actors=list;
  for(let i=0;i<list.length;i++)insert(i);
 }
 function fits(f,x,y,r){
  const id=bucket(x,y);
  for(let j=id-cols;j<=id+cols;j+=cols)for(let k=j-1;k<=j+1;k++){
   for(let h=heads[k];h;){
    const p=actors[h-1];h=p.next;
    if(p!==f&&(p.x-x)**2+(p.y-y)**2<(p.radius+r)**2)return false;
   }
  }
  return true;
 }
 function separate(f){
  let sx=0,sy=0;
  for(let j=f.bucket-cols;j<=f.bucket+cols;j+=cols)for(let k=j-1;k<=j+1;k++){
   for(let h=heads[k];h;){
    const p=actors[h-1];h=p.next;
    if(p===f)continue;
    const dx=f.x-p.x,dy=f.y-p.y,d2=dx*dx+dy*dy;
    const reach=18.6+.4*(p.radius+f.radius);
    if(d2<reach*reach){const weight=1-Math.sqrt(d2)/reach;sx+=dx*weight;sy+=dy*weight;}
   }
  }
  f.pushX=Math.max(-36,Math.min(36,sx*6));
  f.pushY=Math.max(-36,Math.min(36,sy*6));
 }
 function settle(f,dt){
  const dx=f.x-f.ox,dy=f.y-f.oy,d=Math.sqrt(dx*dx+dy*dy);
  f.vx=dx/dt;f.vy=dy/dt;
  f.motion+=((d/dt)-f.motion)*Math.min(1,dt*14);
  f.gait=(f.gait+d*.19*f.cadence)%(2*Math.PI);
  const desired=f.attack?f.dir:d>.06?Math.atan2(dy,dx):f.facing;
  let turn=desired-f.facing;
  if(turn>Math.PI)turn-=2*Math.PI;
  if(turn< -Math.PI)turn+=2*Math.PI;
  f.facing+=turn*Math.min(1,dt*14);
  if(f.facing>Math.PI)f.facing-=2*Math.PI;
  if(f.facing< -Math.PI)f.facing+=2*Math.PI;
 }
 return {rebuild,insert,fits,separate,settle};
}
