// Run with node src3/test_river.cjs. No browser, network, or npm dependencies.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=['river.js','river-view.js','swimming.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n');
const {riverLife,riverMap,swimSpace}=vm.runInNewContext(src+';({riverLife,riverMap,swimSpace})');
const copy=obj=>JSON.parse(JSON.stringify(obj));
const place=(i,a)=>({x:a.x,y:-a.d,z:a.z,theta:a.angle});
function setup(lite=false,custom={}){
 const events=[],ledger={field:{seen:['霓虹灯鱼'],camp:[1,2,0]}},
   env={day:1,light:1,o2:21,coins:150,pump:true,algae:.2},weather={intensity:0};
 const cfg={ledger,lite,env,weather,place,report:(...e)=>events.push(e),...custom};
 const life=riverLife(cfg);
 return {...cfg,...life,events};
}
for(const lite of [true,false]){
 const a=setup(lite),{s}=a;
 assert.equal(a.ledger.field.seen[0],'霓虹灯鱼');
 assert.equal(a.summary().adult,lite?15:21);
 assert.equal(a.summary().fry,0);
 const before=JSON.stringify(s);a.tick(0);assert.equal(JSON.stringify(s),before);
 const behavior=new Set();
 for(let i=0;i<120;i++){
   a.tick(.1);
   for(const name of a.status.values())behavior.add(name);
 }
 assert(s.pools[2].nest?.count===2);
 const b=setup(lite,{env:copy(a.env),ledger:copy(a.ledger)});
 assert.deepEqual(copy(s),copy(b.s),'incubation restored');
 for(let i=0;i<1200;i++){
   a.tick(.1);b.tick(.1);
   for(const name of a.status.values())behavior.add(name);
   for(const r of s.pools){
     assert(r.fish.length>=4&&r.fish.length+(r.nest?.count||0)<=r.limit);
     assert(r.food.length<=14);
     for(const f of r.fish)assert(Number.isFinite(f.angle)&&Math.abs(f.x)<=2.15&&Math.abs(f.z)<=.635);
   }
 }
 assert.deepEqual(copy(s),copy(b.s),'exact continuation across save/load');
 assert(s.grazed>0&&s.born>0&&s.grown>0&&s.hunts>0);
 for(const action of ['配对','觅食','避险','结群','突袭','啄食','捕获','藏身'])assert(behavior.has(action),action);
 assert.equal(a.summary().adult+a.summary().fry,(lite?15:21)+s.born-s.hunts);
 assert.equal(a.events.filter(e=>e[0]==='hunt').length,s.hunts);
 assert.equal(a.events.filter(e=>e[0]==='life').reduce((n,e)=>n+e[2],0),s.born);
 assert(s.log.length<=6&&JSON.stringify(s).length<26000);
 console.log(lite?'Mobile':'Desktop', {hunts:s.hunts,eaten:s.grazed,hatch:s.born,grown:s.grown});
}
const a=setup();
const food=a.summary().food;
assert.equal(a.feed(),6);
assert.equal(a.summary().food,food+6);
assert.equal(a.feed(),0);assert.equal(a.env.coins,148);
a.tick(13);a.env.coins=1;assert.equal(a.feed(),0);
const blocked=setup(false,{place:()=>null});
assert.equal(blocked.feed(),0);blocked.tick(60);
assert.equal(blocked.s.hunts+blocked.s.grazed+blocked.s.born,0);
const dark=setup();
dark.s.oxygen=.16;dark.env.algae=.99;dark.env.pump=false;dark.env.light=0;dark.tick(35);
assert.equal(dark.s.born,0);assert.equal(dark.summary().eggs,0);
dark.env.light=1;dark.env.pump=true;dark.env.algae=.15;dark.tick(150);
assert(dark.s.born>0);
const broken=setup(false,{ledger:{river32:{v:1,pools:[]},field:{seen:['蓝色箭毒蛙']}}});
assert.equal(broken.summary().adult,21);assert.equal(broken.ledger.field.seen.length,1);
// Same cross-section clearance logic as in the real river, tested with a
// sloping bed, narrow edges and an obstacle. Include tails and side samples.
const river={getPointAt:u=>({x:32*u-16,y:0}),getTangentAt:u=>({x:1,y:0}),getLength:()=>32};
const floor=(x,z)=>.16*Math.cos(x*3)+.42*Math.abs(z);
const surface=(x,z)=>Math.abs(z)<.78?.93-.02*x:-99;
const space=swimSpace(floor,surface,[{x:5.9,z:.53,r:.1}]);
const mapper=riverMap(river,surface,space);
const actual=setup(false,{place:mapper.place});
let samples=0;
for(let i=0;i<160;i++){
 actual.tick(.155);
 for(const [j,r] of actual.s.pools.entries())for(const f of [...r.fish,r.hunter]){
   const p=actual.pose(j,f);assert(p);
   const scale=actual.scale(f);
   for(const k of [-.31,-.21,-.1,0,.11,.225]){
     const x=p.x+k*Math.cos(p.theta)*scale,z=p.z+k*Math.sin(p.theta)*scale;
     assert(p.y-.1*scale>floor(x,z)&&p.y+.1*scale<surface(x,z));
     samples++;
   }
 }
}
console.log(samples,'clearance checks. River tests passed.');
