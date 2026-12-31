"use strict";
const Menu=(()=>{
 const get=id=>document.getElementById(id);
 let state="menu";
 const dialog=get("options");
 Settings.mount(get("preferences"));
 function show(settings){
  get("preferences").hidden=get("files").hidden=!settings;
  get("story").hidden=settings;
  get("heading").textContent=settings?"Настройки":"Об игре";
  dialog.hidden=false;
  get("home").hidden=true;
  get("back").focus({preventScroll:true});
 }
 function close(){
  dialog.hidden=true;get("home").hidden=false;
  get(get("preferences").hidden?"about":"settings").focus({preventScroll:true});
 }
 get("back").onclick=close;
 get("about").onclick=()=>show(false);
 get("settings").onclick=()=>show(true);
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!dialog.hidden)close();});
 let refresh;
 function start(enter,saves,notify){
  refresh=()=>{
   const d=saves.data;
   get("continue").disabled=get("export").disabled=!d;
   get("continue").classList.toggle("primary",!!d);
   get("play").classList.toggle("primary",!d);
   get("summary").hidden=!d;
   if(d){
    const t=Math.floor(d.played),pad=n=>String(n).padStart(2,"0");
    get("summary").textContent="Волна "+d.day+" · Золото "+d.gold+"\nЦитадель "+d.ranks.hall+" · "+Math.floor(t/3600)+":"+pad(Math.floor(t/60)%60)+":"+pad(t%60);
   }
   get("record").textContent="Рекорд по волнам — "+saves.best;
   get("fileStatus").textContent=saves.warning;
   if(saves.warning)notify(saves.warning);
  };
  refresh();
  get("export").onclick=saves.download;
  get("import").onclick=()=>get("file").click();
  get("file").onchange=async e=>{
   const f=e.target.files[0];e.target.value="";
   if(!f)return;
   try{
    if(f.size>saves.limit)throw Error("Слишком большой файл.");
    const d=saves.decode(await f.text());
    if(state!=="menu"||dialog.hidden)return;
    if(saves.exists&&!confirm("Заменить текущее прохождение импортированным?"))return;
    const ok=saves.write(d,true);refresh();
    if(ok)get("fileStatus").textContent="Сохранение загружено. Волна "+d.day;
   }catch(error){get("fileStatus").textContent=error.message;}
  };
  get("continue").onclick=()=>{if(saves.data)launch(saves.data);};
  get("play").onclick=()=>{
   if(saves.exists&&!confirm("Удалить текущее прохождение и начать заново?"))return;
   launch(null);
  };
  function launch(data){
   if(state!=="menu")return;
   state="fade";
   const shade=get("curtain");
   shade.className="dark";
   setTimeout(()=>{
    get("menu").hidden=true;
    document.body.classList.remove("intro");
    enter(data);
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
     shade.className="reveal";
     setTimeout(()=>{shade.className="";state="game";},750);
    }));
   },710);
  };
 }
 function home(){
  state="menu";document.body.classList.add("intro");
  get("menu").hidden=false;refresh();get(get("continue").disabled?"play":"continue").focus({preventScroll:true});
 }
 return {start,home,get active(){return state!=="game";}};
})();
