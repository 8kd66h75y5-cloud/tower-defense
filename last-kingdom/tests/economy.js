// node tests/economy.js
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const code=["enemies","waves","economy"].map(f=>fs.readFileSync(path.join(__dirname,"..",f+".js"),"utf8")).join("\n");
const {Waves,Economy}=vm.runInNewContext(code+"\n;({Waves,Economy})");
let old=0,kills=0,income=0;
const counts=Economy.totals(),classes={};
for(let d=1;d<=30;d++){
 const plan=Waves.plan(d),run=Economy.begin(d,kills,income,3800);
 for(let i=0;i<plan.size;i++){
  const k=plan.kind(i);
  kills++;income+=Economy.bounty[k];classes[k]=(classes[k]||0)+1;
 }
 const result=Economy.settle(run,kills,income,3800,d===30,counts);
 income+=result.prize;
 if(Economy.settle(run,kills,income,3800,true,counts))throw Error("Duplicate payout");
 old+=plan.size*2+35+(d===30?300:0);
 if(d%5===0)console.log({day:d,kills,old,income});
}
console.log(classes,counts);
const assert=require("node:assert/strict");
assert.equal(income,12869);
assert.equal(old,13296);
const damaged=Economy.begin(5,100,500,3800);
damaged.breaches=2;
damaged.lost=3;
const stats=Economy.totals();
const report=Economy.settle(damaged,110,510,3799,false,stats);
assert.equal(report.lost,5);
assert.equal(report.kills,10);
assert.equal(report.gold,95);
assert.equal(stats.intact+stats.safe,0);
assert.equal(stats.special,1);
