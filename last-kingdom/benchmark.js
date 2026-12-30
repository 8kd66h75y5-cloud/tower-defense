"use strict";
window.KingdomLab=(()=>{
 const $=id=>document.getElementById(id);
 const scene=$("scene"),count=$("count"),run=$("run"),copy=$("copy"),config=$("config");
 const switches=["weather","shadows","sound"];
 const chart=$("chart").getContext("2d"),history=[];
 const frame=$("labWorld");
 let engine,speed=1,last=0,painted=0,recording=false,finished=false,result="";
 let firstZoom,minZoom,maxZoom,initialSize,changedSize=false;
 let frames=[],sum,clipTimer;
 const seconds={march:10,dense:6,siege:60};
 function camera(gate,y,w,h){
  const k=scene.value,small=w<540;
  if(k==="siege")return {x:gate+(small?32:104),y,z:Math.min(1.35,w/(small?740:1060),h/560)};
  return {x:k==="dense"?4590:3870,y,z:Math.min(k==="dense"?1.5:.85,w/(k==="dense"?690:1230),h/510)};
 }
 function populate(gate,mid,open,add){
  const siege=scene.value==="siege",dense=scene.value==="dense";
  const n=Number(count.value),pitch=dense?19:siege?21:34;
  const cols=Math.ceil(Math.sqrt(n*(siege?1.12:1.55)));
  const front=siege?gate-20:(dense?4350:3420)+Math.floor(cols/2)*pitch;
  let i=0;
  // Alternate rows above and below the road. Reject the same blocked cells
  // as the live navigation field. Even two orcs fit in the tightest spacing.
  for(let row=0;row<146&&i<n;row++){
   const y=mid+(row%2?-1:1)*Math.ceil(row/2)*pitch;
   for(let j=0;j<cols&&i<n;j++){
    const x=front-j*pitch;
    if(!open(x,y))continue;
    add(x,y,i%3===0,i*2.399+.41);
    i++;
   }
  }
  if(i!==n)throw Error("Недостаточно места для группы");
 }
 function empty(){
  return {dt:0,sim:0,logic:0,draw:0,horde:0,human:0,visible:0};
 }
 function accumulate(f,sign){
  sum.dt+=sign*f.dt;sum.sim+=sign*f.sim;sum.logic+=sign*f.logic;
  sum.draw+=sign*f.draw;sum.horde+=sign*f.horde;sum.human+=sign*f.human;sum.visible+=sign*f.visible;
 }
 function reset(){
  $("resume").hidden=true;
  frames.length=history.length=0;sum=empty();last=painted=0;
  result="";copy.disabled=true;finished=false;changedSize=false;
  $("progress").style.width="0";
  $("status").textContent=recording?"Подготовка…":"В реальном времени";
  clearTimeout(clipTimer);copy.textContent="Копировать отчёт";
 }
 function graph(fps){
  history.push(fps);if(history.length>60)history.shift();
  const max=Math.max(60,...history),x=i=>i*600/59,y=f=>91-85*f/max;
  chart.clearRect(0,0,600,96);
  chart.strokeStyle="#42554d";chart.lineWidth=1;
  for(const n of [0,30,60]){
   chart.beginPath();chart.moveTo(0,y(n));chart.lineTo(600,y(n));chart.stroke();
  }
  chart.beginPath();chart.strokeStyle="#89e0b0";chart.lineWidth=3;
  history.forEach((f,i)=>chart.lineTo(x(i+60-history.length),y(f)));
  chart.stroke();chart.lineTo(600,96);chart.lineTo(x(60-history.length),96);
  chart.fillStyle="#89e0b01c";chart.fill();
 }
 function display(f){
  const n=frames.length;
  const times=frames.map(v=>v.dt).sort((a,b)=>a-b);
  const slow=Math.ceil(n*.01);
  let worst=0;
  for(let i=n-slow;i<n;i++)worst+=times[i];
  const fps=1000*n/sum.dt;
  const fields={fps:fps.toFixed(1),low:(1000*slow/worst).toFixed(1),
   frame:(sum.dt/n).toFixed(2),p95:times[Math.ceil(n*.95)-1].toFixed(2),
   logic:(sum.logic/n).toFixed(2),draw:(sum.draw/n).toFixed(2),
   horde:(sum.horde/n).toFixed(2),humans:(sum.human/n).toFixed(2),
   active:f.active,visible:f.visible,actual:"×"+(1000*sum.sim/sum.dt).toFixed(2)};
  for(const id in fields)$(id).textContent=fields[id];
  graph(fps);
  if(recording&&!finished)return;
  copy.disabled=false;
  result=[
   "LAST KINGDOM · Mobile Performance Lab v0.0.15.1",new Date().toISOString(),
   (finished?"Автотест":"Снимок")+" · "+(sum.dt/1000).toFixed(2)+" с · "+n+" кадров",
   scene.selectedOptions[0].text+" · "+count.value+" на старте · ×"+speed,
   "Погода / тени / звук: "+switches.map(k=>$(k).checked?"вкл":"выкл").join(" / "),
   "Экран сцены: "+initialSize+(changedSize?" (размер менялся)":""),
   "Масштаб: "+firstZoom.toFixed(3)+" · диапазон "+minZoom.toFixed(3)+"–"+maxZoom.toFixed(3),
   "Средний FPS: "+fields.fps+" · 1% Low FPS: "+fields.low,
   "Кадр: "+fields.frame+" мс · p95: "+fields.p95+" мс",
   "Логика: "+fields.logic+" мс · отрисовка: "+fields.draw+" мс",
   "В т. ч. орда: "+fields.horde+" мс · люди: "+fields.humans+" мс",
   "Орда в конце: "+f.active+" активных, "+f.visible+" видимых · среднее видимых: "+(sum.visible/n).toFixed(1),
   "Фактический темп: "+fields.actual,
   "1% Low = 1000 / среднюю длительность 1% самых медленных кадров.",
   "Время CPU на кадр. Отрисовка измеряет отправку команд Canvas, без ожидания GPU.",
   "Сцена повторяется. Потери при осаде учитываются до следующего цикла.",
   navigator.userAgent
  ].join("\n");
 }
 function sample(t,sim,logic,draw,horde,human,active,visible,z,w,h,d){
  if(document.hidden)return;
  const zoom=z.toFixed(2)+"×";
  if($("zoom").value!==zoom)$("zoom").value=zoom;
  if(finished)return;
  const dt=t-last;
  if(!last||dt<=0){
   last=t;firstZoom=minZoom=maxZoom=z;initialSize=w+"×"+h+" · DPR "+d;
   return;
  }
  last=t;
  const f={dt,sim,logic,draw,horde,human,active,visible};
  frames.push(f);accumulate(f,1);
  if(!recording)while(frames.length>1&&sum.dt-frames[0].dt>=4000)accumulate(frames.shift(),-1);
  minZoom=Math.min(minZoom,z);maxZoom=Math.max(maxZoom,z);
  if(initialSize!==w+"×"+h+" · DPR "+d)changedSize=true;
  if(t-painted<350&&(!recording||sum.dt<30000))return;
  painted=t;
  if(recording){
   $("progress").style.width=Math.min(100,sum.dt/300)+"%";
   $("status").textContent="Запись · "+Math.ceil(Math.max(0,30-sum.dt/1000))+" с";
   finished=sum.dt>=30000;
  }
  display(f);
  if(finished){
   controls(false);$("resume").hidden=false;$("status").textContent="Готово · "+(sum.dt/1000).toFixed(1)+" с";
  }
 }
 function controls(start){
  recording=config.disabled=start;
  document.body.classList.toggle("recording",start);
  run.textContent=start?"Остановить":"Тест на 30 секунд";
 }
 function connect(api){
  engine=api;
  $("resume").onclick=reset;
  for(const id of switches){
   engine[id]($(id).checked);
   $(id).onchange=()=>{engine[id]($(id).checked);reset();};
  }
  count.onchange=scene.onchange=()=>{engine.load(true);reset();};
  document.querySelectorAll(".segments button").forEach((btn,i,list)=>{
   btn.onclick=()=>{
    speed=i+1;engine.speed(speed);
    list.forEach(other=>other.setAttribute("aria-pressed",String(other===btn)));
    reset();
   };
  });
  $("more").onclick=()=>engine.zoom(1.24);
  $("less").onclick=()=>engine.zoom(1/1.24);
  $("center").onclick=()=>engine.center();
  controls(false);run.disabled=false;
  run.onclick=()=>{
   controls(!recording);
   if(recording)engine.load(false);
   reset();
  };
  engine.load(true);reset();
 }
 copy.onclick=async()=>{
  const text=result;
  try{
   await navigator.clipboard.writeText(text);
   copy.textContent="Скопировано ✓";clearTimeout(clipTimer);
   clipTimer=setTimeout(()=>copy.textContent="Копировать отчёт",1900);
  }catch{
   $("text").value=text;$("manual").showModal();$("text").select();
  }
 };
 $("close").onclick=()=>$("manual").close();
 document.addEventListener("visibilitychange",()=>{
  if(!engine||finished)return;
  if(document.hidden&&recording){
   controls(false);reset();$("status").textContent="Замер прерван · вкладка скрыта";
  }
  last=0;
 });
 frame.addEventListener("load",()=>{if(!engine)$("status").textContent="Ошибка загрузки движка";});
 return {connect,populate,camera,sample,get speed(){return speed;},get cycle(){return seconds[scene.value];}};
})();
document.getElementById("labWorld").src="index.html?lab=151";
