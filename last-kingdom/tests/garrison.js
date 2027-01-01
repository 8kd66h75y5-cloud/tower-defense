// Private Playwright scenario. Injected by siege_lab.py, never loaded by the game.
(()=>{
 const check=(ok,name)=>{if(!ok)throw Error(name)};
 const go=n=>{for(let i=0;i<n;i++)update(1/60)};
 const choose=(id,n)=>$(id).children[n].click();
 newGame();rate=1;resources.gold=20000;
 check(!army.place(KX,KY)&&!army.place(KX-340,KY)&&!army.place(KX+600,KY),"invalid site");
 placeCamp();
 function placeCamp(){
  mode="camp";place(KX-240,KY+100);
  check(army.camp&&resources.gold===19850&&!army.place(KX,KY-180),"only one");
 }
 go(170);
 const saved=snapshot();
 check(validRun(saved),"partial camp");
 newGame();restoreRun(saved);go(309);
 check(army.camp.level===0,"early build");go(1);
 check(army.camp.level===1,"8 seconds");
 army.open();choose("batches",2);$("roster").querySelector("button").click();
 check(army.queue.length===10&&resources.gold===19700,"batch cost");
 check($("roster").querySelector("button").disabled,"capacity");
 $("armyClose").click();go(130);
 const midway=snapshot();check(midway.army.units.length===1&&midway.army.queue.length===9,"gradual");
 check(validRun(midway),"queue checkpoint");
 newGame();restoreRun(midway);go(770);
 check(resources.gold===19700&&army.units.length===10,"no duplicates");
 for(const [i,sec] of [12,16,22,30].entries()){
  army.open();$("campUp").click();$("armyClose").click();go(sec*60-1);
  check(army.camp.level===i+1,"early upgrade");go(1);
  check(army.camp.level===i+2,"tier "+(i+2));
 }
 check(resources.gold===17750,"barracks expenses");
 army.open();choose("batches",2);
 for(let i=0;i<5;i++){
  choose("groups",i);
  for(let n=i===0?1:0;n<2;n++)$("roster").children[i].lastChild.click();
 }
 check(army.queue.length===90&&$("roster").children[0].lastChild.disabled,"limit 100");
 $("armyClose").click();
 rate=3;go(3500);
 check(army.units.length===100,"all trained "+army.units.length);
 check(new Set(army.units.map(s=>s.k)).size===5,"all classes");
 check(!army.order(0,0,KX,KY),"blocked destination");
 ranks.size=5;setCastle();routes();
 for(let i=0;i<5;i++)check(army.order(i,i%2,KX-560,KY+(i-2)*90),"send squad");
 go(1600);
 const outside=army.units.filter(s=>s.x<KX-430).length;
 check(outside>=90,"gate throughput "+outside);
 for(let i=0;i<5;i++)check(army.order(i,2),"withdraw");
 go(1800);
 const home=army.units.filter(s=>Math.hypot(s.x-KX,s.y-KY)<310).length;
 check(home>=90,"retreat "+home);
 const w=siege.walls[0];w.hp=0;siege.grade(w);routes();
 check(army.order(0,0,KX+440,KY+440),"breach order");
 go(900);
 const crossed=army.units.filter(s=>s.g===0&&s.x>KX+350).length;
 check(crossed>10,"breach crossing "+crossed);
 const s=army.units[0];s.hp=.41;
 const data=snapshot();check(validRun(data),"injury save");
 newGame();restoreRun(data);
 check(army.units[0].hp===.41&&army.groups[0].x===KX+440&&army.groups[1].mode===2,"orders and HP");
 go(100);check(army.units[0].hp>.41,"healing");
 data.army.units.push(data.army.units[0]);check(!validRun(data),"reject over-capacity");
 wave();remaining=0;posts=[];
 army.open();check($("roster").children[0].lastChild.disabled,"no active hiring");$("armyClose").click();
 for(let i=0,k=0;k<50&&i<150;i++){
  const x=KX+465+(i%10)*24,y=KY+376+Math.floor(i/10)*23;
  if(dist[cell(x,y)]>0){addFoe(x,y,"armor",i);k++;}
 }
 check(foes.length===50,"armoured force");
 const was=cleared;go(440);
 const lost=100-army.units.length;
 check(cleared>was&&lost>0,"two sided combat "+[cleared,lost]);
 return {outside,home,crossed,lost,killed:cleared-was};
})()
