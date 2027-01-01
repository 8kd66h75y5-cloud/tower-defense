"use strict";
const Campaign=(()=>{
 const $=id=>document.getElementById(id);
 const chapters=[
  ["Последний бастион","В долине осталась одна крепость. Под её стенами собираются уцелевшие жители королевства.",16,69,"Выстоять 30 волн и победить Вождя Железной Орды","Сохранить не менее 75% здоровья цитадели","Не допустить разрушения ворот"],
  ["Заброшенные земли","Дорогу на север поглотил лес. За перевалом всё ещё горят сигнальные огни.",36.7,55,"Открыть северный тракт"],
  ["Пепел королевства","Над старой столицей всё ещё висит дым. В руинах ждут помощи выжившие.",42,24.4,"Вернуться в столицу"],
  ["Железные горы","Орда отступает к кузницам у подножия гор.",68.8,33,"Взять под контроль перевалы"],
  ["Возвращение короля","По ту сторону реки лежит родовой замок королей.",77.8,54.4,"Вернуть королевский престол"]
 ];
 const stages=["Уцелевшие добрались до стен. В ущелье замечены первые разведчики.",
  "На западе гремят барабаны. К долине подходят основные силы Орды.",
  "На тракте показались разрушители. Укрепите подступы к воротам.",
  "Над лесом поднялся зелёный дым. В поход выступили шаманы.",
  "Дозоры видят знамёна по обе стороны реки. Крепость в окружении.",
  "Вождь ведёт последний отряд. Судьба королевства решится у этих стен."];
 const roman=["I","II","III","IV","V"];
 const stars=n=>"★".repeat(n)+"☆".repeat(3-n);
 const best=s=>s.wins?stars(s.stars)+" · "+Progress.time(s.best):"Нет побед";
 let ready=false,launch;
 function select(i){
  const [name,desc,x,y,...goals]=chapters[i],s=Progress.summary();
  $("chapterName").textContent=name;$("chapterText").textContent=desc;
  $("ordinal").textContent="Глава "+roman[i]+(i?" · В разработке":" · 30 волн");
  $("goals").replaceChildren(...goals.map(t=>{const li=document.createElement("li");li.textContent=t;return li;}));
  $("chapterScore").textContent="Лучший результат · "+(!i&&s.wins?best(s):"☆☆☆");
  $("beginChapter").hidden=i!==0;
  [...$("pins").children].forEach((el,k)=>el.setAttribute("aria-pressed",i===k));
  $("chapterCard").scrollTop=0;
 }
 function open(){
  if(!ready){
   drawRealm($("chart"));
   chapters.forEach(([name,,x,y],i)=>{
    const b=document.createElement("button");b.textContent=roman[i];
    b.setAttribute("aria-label",name);b.style.left=x+"%";b.style.top=y+"%";
    b.onclick=()=>select(i);$("pins").append(b);
   });
   ready=true;
  }
  select(0);$("atlas").showModal();
 }
 function stats(){
  const s=Progress.summary();
  $("records").textContent="Последний бастион · "+best(s)+"\nГлав пройдено "+Number(!!s.wins)+" из 5 · Побед "+s.wins+
   "\nВ игре "+Progress.time(s.seconds)+" · Побеждено "+s.kills+"\nБесконечный режим · "+(s.endless?"Волна "+s.endless:"—");
  const tasks=["Отразить первую волну","Отразить десять волн","Развить башню до V","Завершить главу I","Получить три звезды"];
  $("medals").replaceChildren(...Progress.labels.map((name,i)=>{
   const li=document.createElement("li");li.className=s.flags[i]?"earned":"";
   li.textContent=(s.flags[i]?"★ ":"☆ ")+name+" · "+tasks[i];return li;
  }));
  $("profile").showModal();
 }
 function start(){
  $("atlas").close();
  if(Progress.data.intro){launch();return;}
  const intro=$("prologue");
  intro.showModal();Sound.prologue();
  const timer=setTimeout(skip,18000);
  function skip(){
   if(!intro.open)return;
   clearTimeout(timer);intro.close();Progress.seen();launch();
  }
  $("skipIntro").onclick=skip;
  intro.oncancel=e=>{e.preventDefault();skip();};
 }
 $("mapBack").onclick=()=>$("atlas").close();
 $("profileOpen").onclick=stats;
 $("profileBack").onclick=()=>$("profile").close();
 function victory(run,ratio,t,k,gold,wallet,built){
  const passed=[true,ratio>=.75,run.gate===true];
  const count=passed.filter(Boolean).length;
  Progress.record(run,t,k,30,count);
  $("wonStars").textContent=stars(count);
  $("results").textContent=chapters[0].slice(4).map((text,i)=>(passed[i]?"✓ ":i===2&&run.gate===null?"? ":"× ")+text).join("\n")+
   "\n\nВремя "+Progress.time(t)+" · Врагов побеждено "+k+
   "\nЗолото · заработано "+gold+" · потрачено "+Math.max(0,160+gold-wallet)+
   "\nПостроено "+built+" · Потеряно "+(run.legacy?"с перехода на v23 ":"")+run.lost+
   "\nЛучший результат · "+best(Progress.summary())+
   (run.gate===null?"\nИстория ворот неизвестна. Звезда не засчитана.":"")+
   (Progress.warning?"\n"+Progress.warning:"");
 }
 return {open,start,stages,victory,connect(fn){launch=fn;}};
})();
