// Run from last-kingdom with node tests/progress.js
const assert=require("node:assert/strict");
const vm=require("node:vm"),fs=require("node:fs");
const db=new Map();
const localStorage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)};
function boot(){
 const code=["progress.js","save-system.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n");
 return vm.runInNewContext(code+"\n;({p:Progress,s:createSaveSystem(d=>!!d?.day)})",{localStorage,crypto:require("node:crypto").webcrypto});
}
const {p,s}=boot();
const old={day:10,completed:9,seed:123,cleared:952,gateHP:500,sites:[]};
assert.equal(p.create(old).gate,null);
assert.equal(p.create({...old,awards:{intact:9}}).gate,true);
const run=p.create();
s.write({day:10,campaign:{...run}});
run.gate=false;
p.record(run,100,952,9);
assert.equal(boot().p.create(boot().s.data).gate,false);
p.record(run,1200,5973,30,2);
const second=p.create();
second.tower=true;
p.record(second,1500,5973,30,3);
p.record(second,1600,6356,31);
const q=boot().p;
q.merge(p.data);q.merge(p.data);
const totals=q.summary();
assert.equal(totals.seconds,2800);
assert.equal(totals.kills,12329);
assert.equal(totals.wins,2);
assert.equal(totals.endless,31);
assert.equal(totals.best,1500);
assert(totals.flags.every(Boolean));
assert.throws(()=>s.unpack('{"format":"LK23","profile":{}}'));
s.finish(32);
assert.equal(boot().s.data,null);
assert.equal(boot().p.summary().stars,3);
console.log("Profiles, legacy goals, duplicate imports and defeat passed");
