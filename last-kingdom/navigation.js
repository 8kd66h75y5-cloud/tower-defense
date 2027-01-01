"use strict";
// One shared reverse flood per layout. Give open breaches a head start
// over closed fronts so nearby groups divert into the courtyard.
function createNavigation({siege,frontier,fixed,dist,cols,cell,gx,gy,offsets,queue,X,Y}){
 const targets=new Int8Array(dist.length),seeds=[],pools=Array.from({length:8},()=>[]);
 const surroundings=[];
 for(let i=0;i<fixed.length;i++){
  const x=gx(i),y=gy(i);
  if(x>=8780||x<20)fixed[i]=1;
  if(Math.abs(x-X)<570&&Math.abs(y-Y)<570)surroundings.push(i);
  if(x<4400)continue;
  for(const [u,v,w,h] of frontier.lakes)if(((x-u)/(w*1.1+12))**2+((y-v)/(h*1.1+12))**2<1)fixed[i]=1;
  for(const h of frontier.huts)if((x-h.x)**2+(y-h.y)**2<43*43)fixed[i]=1;
  for(const g of frontier.groups){
   const dx=x-g.x,dy=y-g.y,d=dx*dx+dy*dy;
   if(d<900)fixed[i]=1;
  }
 }
 for(const f of frontier.fences)for(let u=-f.len/2;u<=f.len/2;u+=6)
  fixed[cell(f.x+u*Math.cos(f.a),f.y+u*Math.sin(f.a))]=1;
 const candidates=siege.camps.map(([x,y],k)=>{
  const list=[];
  if(k===3)return list;
  const a=Math.atan2(Y-y,X-x);
  for(let u=-240;u<=240;u+=20)for(let v=-240;v<=240;v+=20)
   if(x+u<8760&&y+v<4940&&u*Math.cos(a)+v*Math.sin(a)>40&&u*u+v*v<240**2)list.push(cell(x+u,y+v));
  return list;
 });
 function geometry(scale,gate,day){
  targets.fill(0);seeds.length=0;
  for(const id of surroundings){
   if(dist[id]<0)continue;
   const x=gx(id)-X,y=gy(id)-Y;
   if(Math.abs(x)<=140&&Math.abs(y)<=100){dist[id]=-1;continue;}
   if(Math.abs(x)<=160&&Math.abs(y)<=120){
    targets[id]=9;continue;
   }
   let edge=-Infinity,side;
   for(const s of siege.sides){
    const d=(x-s.x*scale)*s.nx+(y-s.y*scale)*s.ny;
    if(d>edge){edge=d;side=s;}
   }
   const door=side.i===3;
   const lateral=Math.abs(x*side.ny-y*side.nx);
   const sealed=door?gate:side.hp;
   if(edge<=22&&edge>=-66*scale){
    if(sealed||lateral>(door?21:40*scale))dist[id]=-1;
   }else if(edge>22&&edge<=46&&lateral<=(door?21:44*scale)&&sealed&&(day>=10||door)){
    seeds.push(id,side.i+1);
   }
  }
 }
 function flood(){
  let head=0,end=0;
  for(const id of surroundings)if(targets[id]===9&&dist[id]===0){
   dist[id]=1;queue[end++]=id;
  }
  function expand(limit){
   while(head<end&&dist[queue[head]]<limit){
    const i=queue[head++];
    for(let d=0;d<4;d++){
     const j=i+offsets[d];
     if(dist[j]===0){dist[j]=dist[i]+1;queue[end++]=j;}
    }
   }
  }
  expand(42);
  for(let k=0;k<seeds.length;k+=2){
   const i=seeds[k];
   if(!dist[i]){targets[i]=seeds[k+1];dist[i]=42;queue[end++]=i;}
  }
  expand(Infinity);
  for(let k=0;k<8;k++){
   pools[k].length=0;
   for(const id of candidates[k])if(dist[id]>0)pools[k].push(id);
  }
 }
 // Cache the unobstructed field. A changed hedge touches only its footprint
 // and frontier. All creatures reuse one detour flood per batch of changes.
 const base=new Int32Array(dist.length),baseGoals=new Int8Array(dist.length);
 const detour=new Int32Array(dist.length);
 const owners=new Array(dist.length),attacks=new Array(dist.length);
 const footprints=[],contacts=[];
 function remember(){base.set(dist);baseGoals.set(targets);}
 function obstacles(list){
  for(const id of footprints)owners[id]=null;
  for(const id of contacts)attacks[id]=null;
  footprints.length=contacts.length=0;
  targets.set(baseGoals);
  for(const b of list){
   if(!b.level||b.hp<=0)continue;
   const center=cell(b.x,b.y);
   for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
    const id=center+j*cols+k;
    if(base[id]>0){owners[id]=b;footprints.push(id);}
   }
  }
  if(!footprints.length){dist.set(base);detour.set(base);return;}
  for(let i=0;i<dist.length;i++)dist[i]=base[i]<0?-1:0;
  for(const id of footprints)dist[id]=-1;
  for(const id of surroundings)if(targets[id]!==9)targets[id]=0;
  flood();
  detour.set(dist);
  // Prefer a short detour. A sealed pocket or a long barricade gives
  // adjacent attackers a local target, without a search per creature.
  let head=0,end=0;
  for(const id of footprints)for(let k=0;k<4;k++){
   const j=id+offsets[k];
   if(dist[j]<0||targets[j]||base[j]<=base[id])continue;
   if(dist[j]&&dist[j]-base[j]<2)continue;
   attacks[j]=owners[id];contacts.push(j);targets[j]=10;
   dist[j]=base[j]+1;queue[end++]=j;
  }
  while(head<end){
   const id=queue[head++];
   for(let k=0;k<4;k++){
    const j=id+offsets[k];
    // Only propagate to cells on an affected approach. Each cell
    // receives the same shortcut cost regardless of the starting edge.
    if(base[j]===base[id]+1&&(!dist[j]||dist[j]>base[j]+1)){
     dist[j]=base[j]+1;queue[end++]=j;
    }
   }
  }
 }
 return {detour,targets,pools,geometry,flood,remember,obstacles,attacks,owners};
}
