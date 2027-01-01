"use strict";
// One shared reverse field per squad. Only layout changes and new orders invalidate it.
function createTactics(env,groups,units,types,art){
 const {cell,gx,gy,dist,X,Y,cols}=env;
 const dirs=[-1,1,-cols,cols],fields=[],pending=new Int32Array(dist.length);
 let serial=0,stamp=0,acc=0;
 const bins=new Int16Array(dist.length),links=new Int16Array(100);
 const rows=new Int8Array(5);
 const valid=(x,y)=>Math.abs(x-X)<=1200&&Math.abs(y-Y)<=1200;
 // Defenders may use the wicket in the gatehouse. The orc field remains sealed.
 // Mask the well and covered stores at the current fortress scale.
 const yard=new Uint8Array(dist.length);
 function refreshYard(){
  const scale=env.scale();
  for(let u=-200;u<=200;u+=20)for(let v=-300;v<=300;v+=20){
   const x=u/scale,y=v/scale;
   yard[cell(X+u,Y+v)]=Math.abs(Math.abs(x)-55)<38&&Math.abs(Math.abs(y)-244)<19||
    (x-156)**2+(y+64)**2<21*21;
  }
 }
 function pass(i){
  if(yard[i])return false;
  if(dist[i]>0)return true;
  const dx=gx(i)-env.gateX();
  return Math.abs(gy(i)-Y)<=20&&dx>=-24&&dx<=76;
 }
 function point(x,y){
  const i=cell(x,y);return valid(x,y)&&!yard[i]&&dist[i]>0&&!env.nav.owners[i];
 }
 function nearby(x,y){
  const id=cell(x,y);
  if(pass(id))return id;
  for(let n=1;n<=10;n++)for(let j=-n;j<=n;j++)for(let k=-n;k<=n;k++){
   const i=id+k+j*cols;
   if((Math.abs(k)===n||Math.abs(j)===n)&&pass(i))return i;
  }
  return cell(X-220,Y);
 }
 function field(g){
  const a=groups[g];
  if(a.stamp===stamp)return fields[g];
  a.stamp=stamp;
  const map=fields[g]??=new Uint16Array(dist.length);
  map.fill(0);
  const start=nearby(a.x,a.y);
  map[start]=1;pending[0]=start;
  let end=1;
  for(let p=0;p<end;p++){
   const i=pending[p];
   for(let d=0;d<4;d++){
    const j=i+dirs[d];
    if(!map[j]&&valid(gx(j),gy(j))&&pass(j)){map[j]=map[i]+1;pending[end++]=j;}
   }
  }
  return map;
 }
 function clear(x,y,u,v,combat=false){
  const n=Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))/7);
  let prev=cell(x,y);
  for(let i=1;i<=n;i++){
   const j=cell(x+(u-x)*i/n,y+(v-y)*i/n);
   if(combat?dist[j]<=0||yard[j]:!pass(j))return false;
   if(Math.abs(j-prev)>1&&Math.abs(j-prev)!==cols){
    const dx=j%cols-prev%cols;
    if(!pass(prev+dx)||!pass(j-dx))return false;
   }
   prev=j;
  }
  return true;
 }
 function home(i,site=env.site()){
  const x=X+[-215,0,215,0,-200][i],y=Y+[0,-184,0,184,105][i];
  if(site&&Math.hypot(x-site.x,y-site.y)<112){
   // Do not rally an entire platoon around its own training doors.
   return {x:X+(site.x>=X?-121:121),y:Y+(site.y>=Y?179:-179)};
  }
  return {x,y};
 }
 function order(i,m,x,y){
  const a=groups[i];
  if(m===2){
   const h=home(i),id=nearby(h.x,h.y);
   x=gx(id);y=gy(id);
  }
  if(x!=null){
   if(!point(x,y))return false;
   const oldX=a.x,oldY=a.y;
   a.x=x;a.y=y;a.stamp=-1;
   if(!field(i)[cell(X-220,Y)]){a.x=oldX;a.y=oldY;a.stamp=-1;return false;}
  }
  a.mode=m;
  for(const s of units)if(s.g===i){s.target=null;s.check=0;}
  env.changed();Sound.play("order");return true;
 }
 function engage(f,dt,t){
  const s=f.rival;
  if(!s||s.hp<=0||f.until<t||groups[s.g].mode===2||dist[cell(s.x,s.y)]<=0){f.rival=null;return false;}
  const dx=s.x-f.x,dy=s.y-f.y,d=Math.hypot(dx,dy);
  if(d>45||!clear(f.x,f.y,s.x,s.y,true)){f.rival=null;return false;}
  f.dir=Math.atan2(dy,dx);f.since=t;
  if(d>19){
   const step=Math.min(d-18,f.pace*dt);
   f.x+=step*dx/d;f.y+=step*dy/d;f.attack=0;
  }else{
   f.attack=.15+.15*Math.sin(t*7+f.phase);
   const v=types[s.k];
   const power=f.damage*.1*(f.buff>t?1.18:f.rage>t?1.4:1);
   s.hp-=dt*power*(1-v.resist)/(v.hp*env.base());
   if(s.hit<=0)s.hit=.38;
  }
  return true;
 }
 function acquire(s,a,t){
  const bow=s.k===2,r=bow?165:a.mode===1?184:83;
  let best=null,near=Infinity;
  env.grid().around(s,r,(f,d)=>{
   if(d<44*44&&(!f.rival||f.until<t||d<(f.rival.x-f.x)**2+(f.rival.y-f.y)**2)&&
     clear(f.x,f.y,s.x,s.y,true)){f.rival=s;f.until=t+.26;}
   if(d>=near||f.hp<=f.reserved||(!bow&&(f.x-a.x)**2+(f.y-a.y)**2>(a.mode?225:112)**2))return;
   if(!clear(s.x,s.y,f.x,f.y,true))return;
   best=f;near=d;
  });
  s.target=best;
 }
 function step(dt,t,battle,rate){
  if(!units.length)return;
  acc+=dt;
  if(acc<1/30-1e-8)return;
  const delta=acc;acc=0;serial++;
  let n=0;
  for(let i=0;i<units.length;i++){
   const s=units[i];
   if(s.hp<=0){art.die(s,t);continue;}
   if(!battle)s.hp=Math.min(1,s.hp+delta*rate*.04);
   const id=cell(s.x,s.y);
   if(!pass(id)){const safe=nearby(s.x,s.y);s.x=gx(safe);s.y=gy(safe);}
   s.bin=cell(s.x,s.y);links[n]=bins[s.bin];bins[s.bin]=n+1;units[n++]=s;
  }
  units.length=n;rows.fill(0);
  let moving=null;
  for(const s of units){
   const v=types[s.k],a=groups[s.g],bow=s.k===2,slot=rows[s.g]++;
   s.exit=Math.max(0,s.exit-delta);s.hit=Math.max(0,s.hit-delta);s.cd-=delta;s.attack=Math.max(0,s.attack-delta);
   const homeX=a.x,homeY=a.y,ox=s.x,oy=s.y;
   let x=homeX+(slot%5-2)*16,y=homeY+(Math.floor(slot/5)-1.5)*16;
   if(bow){const r=Math.max(1,Math.hypot(homeX-X,homeY-Y));x-=(homeX-X)*46/r;y-=(homeY-Y)*46/r;}
   if(!point(x,y)){
    const p=nearby(x,y);x=gx(p);y=gy(p);
   }
   const map=field(s.g),id=s.bin;
   if(!battle||a.mode===2||s.exit>0||dist[id]<=0)s.target=null;
   else if(!s.check||((serial+s.id)%5===0)){acquire(s,a,t);s.check=1;}
   const f=s.target;
   let fighting=false;
   if(f&&f.hp>0&&clear(ox,oy,f.x,f.y,true)){
    const d=Math.hypot(ox-f.x,oy-f.y);
    if(d<=(bow?165:s.k===1?32:21)){
     fighting=true;x=ox;y=oy;s.angle=Math.atan2(f.y-oy,f.x-ox);
     if(bow&&d<65){x+=22*Math.cos(s.angle+Math.PI);y+=22*Math.sin(s.angle+Math.PI);}
     if(s.cd<=0&&f.hp>f.reserved){
      const large=s.k===1&&["armor","breaker","chief"].includes(f.kind);
      s.cd=bow?1.05:.75;s.attack=.34;
      env.strike(s,f,4.2*v.damage*s.cd*(large?1.5:1),bow);
     }
    }else if(!bow){x=f.x;y=f.y;}
   }
   if(!fighting&&(!pass(cell(x,y))||Math.abs(x-ox)+Math.abs(y-oy)>145||!clear(ox,oy,x,y))){
    let next=id;
    for(let d=0;d<4;d++){
     const j=id+dirs[d];
     if(map[j]&&(!map[next]||map[j]<map[next]))next=j;
    }
    x=gx(next);y=gy(next);
   }
   const dx=x-ox,dy=y-oy,len=Math.hypot(dx,dy);
   const speed=Math.min(len/delta,(battle||a.mode===2?108:78)*v.speed);
   let vx=len>1?dx/len*speed:0,vy=len>1?dy/len*speed:0;
   // Local separation only. Attenuate in the gatehouse to keep lanes moving.
   for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)
    for(let h=bins[id+j*cols+k];h;h=links[h-1]){
     const p=units[h-1];if(p===s)continue;
     const u=ox-p.x,w=oy-p.y,d2=u*u+w*w;
     if(d2>=225)continue;
     const d=Math.sqrt(d2)||.1,push=(15-d)*(dist[id]>0?4:2)/d;
     vx+=(u||.08)*push;vy+=w*push;
    }
   const r=Math.min(delta,4/(Math.hypot(vx,vy)||1));
   const u=ox+vx*r,w=oy+vy*r;
   if(valid(u,w)&&clear(ox,oy,u,w)){s.x=u;s.y=w;}
   else if(valid(u,oy)&&pass(cell(u,oy)))s.x=u;
   else if(valid(ox,w)&&pass(cell(ox,w)))s.y=w;
   const moved=Math.hypot(s.x-ox,s.y-oy);
   s.walk=moved/delta;
   if(moved>.1&&!fighting){s.angle=Math.atan2(s.y-oy,s.x-ox);s.stride+=moved*.29;moving=s;}
  }
  for(const s of units)bins[s.bin]=0;
  if(moving&&serial%15===0)Sound.play("boots",moving);
 }
 return {home,step,engage,order,point,invalidate(){stamp++;refreshYard()}};
}
