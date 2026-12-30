"use strict";
const Menu=(()=>{
 const get=id=>document.getElementById(id);
 let state="menu";
 const dialog=get("options");
 Settings.mount(get("preferences"));
 function show(settings){
  get("preferences").hidden=!settings;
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
 function start(enter){
  get("play").onclick=()=>{
   if(state!=="menu")return;
   state="fade";
   const shade=get("curtain");
   shade.className="dark";
   setTimeout(()=>{
    get("menu").hidden=true;
    document.body.classList.remove("intro");
    enter();
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
     shade.className="reveal";
     setTimeout(()=>{shade.className="";state="game";},750);
    }));
   },710);
  };
 }
 function home(){
  state="menu";document.body.classList.add("intro");
  get("menu").hidden=false;get("play").focus({preventScroll:true});
 }
 return {start,home,get active(){return state!=="game";}};
})();
