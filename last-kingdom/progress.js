"use strict";
// One high-water mark per run makes repeated imports and checkpoint retries idempotent.
const Progress=(()=>{
 const key="last-kingdom.profile",empty=()=>({version:1,intro:false,runs:{}});
 let profile=empty(),warning="";
 const labels=["Первая кровь","Защитник крепости","Железная оборона","Последний бастион","Легендарный командующий"];
 const idOK=id=>typeof id==="string"&&/^[a-z0-9-]{8,64}$/.test(id)&&id!=="constructor";
 const number=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e12;
 const validRun=r=>r&&r.chapter===1&&idOK(r.id)&&[true,false,null].includes(r.gate)&&
  number(r.lost)&&typeof r.tower==="boolean"&&typeof r.legacy==="boolean";
 function valid(p){
  if(!p||p.version!==1||typeof p.intro!=="boolean"||!p.runs||typeof p.runs!=="object"||Array.isArray(p.runs))return false;
  return Object.entries(p.runs).every(([id,r])=>idOK(id)&&r&&typeof r.tower==="boolean"&&typeof r.broken==="boolean"&&
   [r.seconds,r.kills,r.waves,r.stars,r.best].every(number)&&r.stars<=3&&(!r.stars||r.waves>=30));
 }
 function combine(p){
  if(!valid(p))throw Error("Некорректный профиль");
  profile.intro||=p.intro;
  for(const [id,r] of Object.entries(p.runs)){
   const a=profile.runs[id]??={seconds:0,kills:0,waves:0,stars:0,best:0,tower:false,broken:false};
   for(const k of ["seconds","kills","waves"])a[k]=Math.max(a[k],r[k]);
   a.tower||=r.tower;a.broken||=r.broken;
   if(r.stars>a.stars||r.stars===a.stars&&r.stars&&r.best<a.best){a.stars=r.stars;a.best=r.best;}
  }
 }
 function read(){
  const raw=localStorage.getItem(key);
  if(raw)combine(JSON.parse(raw));
 }
 function persist(){
  try{read();localStorage.setItem(key,JSON.stringify(profile));warning="";}
  catch{warning="Профиль не записан. Экспортируйте прогресс в настройках.";}
 }
 try{read();}catch{warning="Профиль не удалось прочитать.";}
 function create(d){
  if(d?.campaign)return {...d.campaign,gate:profile.runs[d.campaign.id]?.broken?false:d.campaign.gate};
  const id=d?"legacy-"+d.day+"-"+Math.abs(d.seed)+"-"+d.cleared:
   Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,"0")).join("");
  return {chapter:1,id,legacy:!!d,gate:!d?true:profile.runs[id]?.broken||!d.gateHP?false:d.completed===0||d.awards?.intact===d.completed?true:null,
   lost:0,tower:!!d?.sites.some(s=>s.type==="tower"&&s.level===5)};
 }
 function record(c,seconds,kills,waves,stars=0){
  const t=Math.floor(seconds);
  combine({version:1,intro:true,runs:{[c.id]:{seconds:t,kills,waves,tower:c.tower,broken:c.gate===false,stars,best:stars?t:0}}});
  persist();
 }
 function summary(){
  let seconds=0,kills=0,waves=0,stars=0,best=0,wins=0,tower=false;
  for(const r of Object.values(profile.runs)){
   seconds+=r.seconds;kills+=r.kills;waves=Math.max(waves,r.waves);tower||=r.tower;
   if(r.stars)wins++;
   if(r.stars>stars||r.stars===stars&&r.stars&&r.best<best){stars=r.stars;best=r.best;}
  }
  return {seconds,kills,waves,stars,best,wins,endless:waves>30?waves:0,flags:[waves>=1,waves>=10,tower,wins>0,stars===3]};
 }
 function time(t){
  return [Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t)%60].map(n=>String(n).padStart(2,"0")).join(":");
 }
 return {valid,validRun,create,record,summary,labels,time,get data(){return profile;},get warning(){return warning;},
  merge(p){combine(p);persist();},seen(){profile.intro=true;persist();}};
})();
