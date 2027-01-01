// Playwright-only integration scenario. No test hooks in the deployed client.
(()=>{
 const check=(v,name)=>{if(!v)throw Error(name)};
 const tick=n=>{for(let i=0;i<n;i++)update(1/60)};
 newGame();rate=1;resources.gold=4000;
 mode="camp";place(KX-240,KY+100);tick(480);
 const levels=[];
 for(let level=1;level<=5;level++){
  if(level>1){
   for(const key of branches){openCouncil(false);$("buy-"+key).click()}
   check(renovation.jobs.size===6,"upgrade branches");
   tick(180);draw();check(validRun(snapshot()),"renovation checkpoint");
   tick(1600);
  }
  check(Object.values(ranks).every(n=>n===level),"completion");
  check(army.camp.x===KX-240&&army.camp.level===1,"barracks moved");
  for(const z1 of [minimum(),.52,1.3,4]){z=z1;draw()}
  const open=s=>dist[cell(KX+s.x*fortScale,KY+s.y*fortScale)]>0;
  check(!siege.sides.some(open),"sealed perimeter");
  day=30;
  for(const s of siege.sides){
   if(s.i===3)gateHP=0;else siege.strike(s,wallMax,fortScale);
   routes();draw();check(open(s),"breach "+s.i);
   let i=cell(KX+s.x*fortScale,KY+s.y*fortScale);
   for(let j=0;j<60&&dist[i]>1;j++){
    const next=[i+1,i-1,i+cols,i-cols].find(n=>dist[n]===dist[i]-1);
    check(next,"distance field "+s.i);i=next;
   }
   check(dist[i]===1,"path to citadel "+s.i);
   if(s.i===3)gateHP=gateMax;else{s.hp=wallMax;siege.grade(s)}
   routes();
  }
  day=1;
  levels.push(fortScale);
 }
 newGame();rate=1;
 gateHP=0;siege.strike(siege.walls[0],wallMax,fortScale);routes();mason.begin();tick(120);
 check(gateHP>0&&gateHP<gateMax,"gradual repair");
 tick(1000);check(gateHP===gateMax&&siege.walls[0].hp>0,"wall repair");
 check(!validHedge(KX+480,KY),"future expansion");
 return {levels,gateHP,wall:siege.walls[0].hp};
})()
