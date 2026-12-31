"use strict";
const Menu=(()=>{
 const get=id=>document.getElementById(id);
 let state="menu";
 const dialog=get("options");
 Settings.mount(get("preferences"));
 let section;
 function show(id){
  section=id;
  get("preferences").hidden=id!=="settings";
  get("files").hidden=id==="about";
  get("story").hidden=id!=="about";
  get("loadSlot").hidden=id!=="load";
  get("heading").textContent={load:"Загрузить",settings:"Настройки",about:"Об игре"}[id];
  dialog.hidden=false;dialog.scrollTop=0;
  get("home").hidden=true;
  get("back").focus({preventScroll:true});
 }
 function close(){
  dialog.hidden=true;get("home").hidden=false;
  get(section).focus({preventScroll:true});
 }
 get("back").onclick=close;
 for(const id of ["load","about","settings"])get(id).onclick=()=>show(id);
 get("menu").addEventListener("click",e=>{
  if(e.target.closest("button"))Sound.menuClick();
 },true);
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
   get("slotDetails").textContent=d?get("summary").textContent:"На устройстве пока нет сохранения.";
   get("openSlot").hidden=!d;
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
  get("openSlot").onclick=get("continue").onclick=()=>{if(saves.data)launch(saves.data);};
  get("play").onclick=()=>{
   if(saves.exists&&!confirm("Удалить текущее прохождение и начать заново?"))return;
   launch(null);
  };
  function launch(data){
   if(state!=="menu")return;
   state="fade";
   Sound.menuFade();
   get("menu").classList.add("departing");
   const shade=get("curtain");
   shade.className="dark";
   setTimeout(()=>{
    get("menu").hidden=true;
    get("menu").classList.remove("departing");
    dialog.hidden=true;get("home").hidden=false;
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
  state="menu";Sound.menuReturn();document.body.classList.add("intro");
  get("menu").hidden=false;refresh();get(get("continue").disabled?"play":"continue").focus({preventScroll:true});
 }
 return {start,home,get active(){return state!=="game";}};
})();
