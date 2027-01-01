"use strict";
// One index shared by separation, obstacle detours, spawn tests and targeting.
// A scout covers up to 8.3 units per approach step. The larger actors
// move more slowly. Keep the pair horizon within one neighbouring bucket.
function createCrowd(width,height){
 const cols=Math.ceil(width/32)+2;
 const heads=new Int32Array(cols*(Math.ceil(height/32)+2));
 const used=new Int32Array(heads.length);
 const stride=32;
 let count=0,actors=[],capacity=0;
 let next,links,sizes,forceX,forceY;
 const bucket=(x,y)=>(Math.floor(y/32)+1)*cols+Math.floor(x/32)+1;

 function reserve(n){
  if(n<=capacity)return;
  capacity=Math.max(512,capacity*2,n);
  next=new Int32Array(capacity);
  links=new Int32Array(capacity*stride);
  sizes=new Uint16Array(capacity);
  forceX=new Float64Array(capacity);
  forceY=new Float64Array(capacity);
 }
 function pair(i,j){
  const a=actors[i],b=actors[j],dx=a.x-b.x,dy=a.y-b.y;
  const d2=dx*dx+dy*dy,r=a.radius+b.radius;
  const reach=18.6+.4*r;
  if(d2<reach*reach){
   const w=6*(1-Math.sqrt(d2)/reach),x=dx*w,y=dy*w;
   forceX[i]+=x;forceY[i]+=y;forceX[j]-=x;forceY[j]-=y;
  }
  const horizon=Math.min(32,r+(a.kind==="goblin"||b.kind==="goblin"?16.6:12));
  if(d2>horizon*horizon)return;
  if(sizes[i]<stride)links[i*stride+sizes[i]]=j;
  if(sizes[j]<stride)links[j*stride+sizes[j]]=i;
  sizes[i]++;sizes[j]++;
 }
 function insert(i){
  const f=actors[i],id=bucket(f.x,f.y);
  // Only previously inserted actors can form new pairs.
  for(let row=id-cols;row<=id+cols;row+=cols)
   for(let k=row-1;k<=row+1;k++)
    for(let h=heads[k];h;h=next[h-1])pair(i,h-1);
  if(!heads[id])used[count++]=id;
  f.index=i;next[i]=heads[id];heads[id]=i+1;
 }
 function rebuild(list){
  while(count)heads[used[--count]]=0;
  actors=list;
  // Reserve room for spawns between this rebuild and the next step.
  const n=list.length+8;
  reserve(n);
  sizes.fill(0,0,n);forceX.fill(0,0,n);forceY.fill(0,0,n);
  for(let i=0;i<list.length;i++)insert(i);
 }
 function clearArea(f,x,y,r){
  const id=bucket(x,y);
  for(let row=id-cols;row<=id+cols;row+=cols)for(let k=row-1;k<=row+1;k++){
   for(let h=heads[k];h;h=next[h-1]){
    const p=actors[h-1];
    if(p!==f&&(p.x-x)**2+(p.y-y)**2<(p.radius+r)**2)return false;
   }
  }
  return true;
 }
 function fits(f,x,y,r){
  if(!f||sizes[f.index]>stride)return clearArea(f,x,y,r);
  const start=f.index*stride,end=start+sizes[f.index];
  for(let k=start;k<end;k++){
   const p=actors[links[k]],dx=p.x-x,dy=p.y-y,sum=p.radius+r;
   if(dx*dx+dy*dy<sum*sum)return false;
  }
  return true;
 }
 function separate(f){
  f.pushX=Math.max(-36,Math.min(36,forceX[f.index]));
  f.pushY=Math.max(-36,Math.min(36,forceY[f.index]));
 }
 function target(post,range,dist){
  let rank=Infinity,best=null,bestIndex=Infinity;
  // The grid precedes motion. Pad the search by more than one step.
  const r=range+9,x=post.x,y=post.y;
  const l=Math.max(0,Math.floor((x-r)/32)+1),right=Math.min(cols-1,Math.floor((x+r)/32)+1);
  const top=Math.max(0,Math.floor((y-r)/32)+1),bottom=Math.min(heads.length/cols-1,Math.floor((y+r)/32)+1);
  for(let j=top;j<=bottom;j++)for(let k=j*cols+l;k<=j*cols+right;k++){
   for(let h=heads[k];h;h=next[h-1]){
    const f=actors[h-1];
    let d=dist[f.bin];
    if(post.role==="sniper"&&(f.kind==="armor"||f.kind==="breaker"||f.kind==="chief"))d-=9;
    if(post.role==="rapid"&&f.kind==="goblin")d-=5;
    if(f.reserved>=f.hp||d>rank||(d===rank&&h>=bestIndex))continue;
    if((f.x-x)**2+(f.y-y)**2<=range*range){best=f;rank=d;bestIndex=h;}
   }
  }
  return best;
 }
 function settle(f,dt,detail){
  const dx=f.x-f.ox,dy=f.y-f.oy,d=Math.sqrt(dx*dx+dy*dy);
  f.vx=dx/dt;f.vy=dy/dt;
  f.motion+=((d/dt)-f.motion)*Math.min(1,dt*14);
  f.gait=(f.gait+d*.19*f.cadence)%(2*Math.PI);
  if(!detail)return;
  const desired=f.attack?f.dir:d>.06?Math.atan2(dy,dx):f.facing;
  let turn=desired-f.facing;
  if(turn>Math.PI)turn-=2*Math.PI;
  if(turn< -Math.PI)turn+=2*Math.PI;
  f.facing+=turn*Math.min(1,dt*14);
  if(f.facing>Math.PI)f.facing-=2*Math.PI;
  if(f.facing< -Math.PI)f.facing+=2*Math.PI;
 }
 function around(f,r,visit){
  const first=bucket(Math.max(0,f.x-r-9),Math.max(0,f.y-r-9));
  const last=bucket(Math.min(width-1,f.x+r+9),Math.min(height-1,f.y+r+9));
  const span=last%cols-first%cols;
  for(let row=first;row<=last;row+=cols)for(let k=row;k<=row+span;k++){
   for(let h=heads[k];h;h=next[h-1]){
    const p=actors[h-1];
    if(p===f||p.hp<=0)continue;
    const d=(p.x-f.x)**2+(p.y-f.y)**2;
    if(d<=r*r)visit(p,d);
   }
  }
 }
 return {around,rebuild,insert,fits,separate,settle,target};
}
