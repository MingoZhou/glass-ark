// Deterministic, dependency-free checks for both builds.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const {campPlan, bridgeLevel, bridgeStep, deckAllows, campBlocks, paddleRoute, OUTPOST:A} =
  vm.runInNewContext(fs.readFileSync(__dirname+'/camp.js','utf8')+
    '\n;({campPlan,bridgeLevel,bridgeStep,deckAllows,campBlocks,paddleRoute,OUTPOST})');
const env={coins:82}, ledger={river32:{hunts:4}, field:{seen:['蓝色箭毒蛙']}};
let canWrite=false;
let p=campPlan(ledger,env,()=>canWrite);
assert.match(p.buy('span'),/先建/);
assert.match(p.buy('boat'),/退回/);
assert.equal(env.coins,82);
assert.ok(!p.s.built.boat);
assert.equal(p.stamp(4),0);
canWrite=true;
for(const key of ['house','span','boat','fire']){
  assert.equal(p.buy(key),'');
  assert.match(p.buy(key),/已建造/);
}
assert.equal(env.coins,0);
assert.match(campPlan({},env,()=>true).buy('fire'),/不够/);
assert.equal(campPlan({},{coins:99},()=>{throw Error('quota')}).buy('boat').includes('退回'),true);
canWrite=false;
assert.equal(p.stamp(1),-1);
assert.equal(p.s.flags,0);
assert.equal(p.style('lamp'),false);
assert.equal(p.s.lamp,true);
canWrite=true;
assert.ok(p.style('roof'));
assert.ok(p.style('lamp'));
assert.equal(p.stamp(1),1);
assert.equal(p.stamp(1),0);
assert.equal(p.stamp(2),1);
assert.equal(p.stamp(4),2);
p=campPlan(JSON.parse(JSON.stringify(ledger)),env,()=>true);
assert.equal(p.s.flags,7);
assert.equal(p.s.roof,1);
assert.equal(p.s.lamp,false);
assert.equal(ledger.river32.hunts,4);
assert.equal(ledger.field.seen.length,1);
const bad=campPlan({outpost33:{flags:255,built:{span:true,boat:'no',house:1}}},env,()=>true);
assert.equal(bad.s.flags,0);
assert.equal(Object.keys(bad.s.built).length,0);
for(const fps of [20,30,60,120,144]){
 let z=2.53;
 for(const direction of [-1,1]){
   let count=0,arrived=false;
   while(!arrived&&count<fps*6){
     ({z,arrived}=bridgeStep(z,direction,1/fps));
     count++;
   }
   assert.ok(count>fps*5&&arrived);
   assert.equal(z,direction===-1?-2.02:2.49);
 }
}
const b=p.s.built;
assert.equal(bridgeLevel(A.north),A.deck);
assert.equal(bridgeLevel(A.south),A.deck);
assert.equal(bridgeLevel((A.south+A.north)/2),A.deck-.39);
for(let z=A.north;z<A.south;z+=.01){
 assert.ok(deckAllows(A.x,z,b));
 assert.ok(!deckAllows(A.x+.26,z,b));
 assert.ok(!deckAllows(A.x,z,{house:true}));
 assert.ok(Math.abs(bridgeLevel(z)-bridgeLevel(z+.01))<.005);
}
assert.ok(deckAllows(-3.865,2.8,b));
assert.ok(!deckAllows(-4.2,2.8,b));
assert.ok(campBlocks(-6.44,4.31,b));
assert.ok(!campBlocks(-6.44,4.31,{}));
const curve={getLength:()=>36,getPointAt:u=>({x:0,y:u*36}),getTangentAt:()=>({x:0,y:1})};
const rocks=[];
const route=paddleRoute(curve,()=>0,()=>1,rocks), state=route.state;
assert.ok(route.moor());
const run=(n,f=0,l=0)=>{for(let i=0;i<n;i++)route.row(.05,f,l)};
route.turnOn(); run(15);
assert.ok(state.u<A.launch);
run(5,-1,1);
assert.equal(state.auto,0);
assert.ok(state.at.x>0); // facing -Z, right is +X
run(50,0,1);assert.ok(Math.abs(state.lane)<=.46);
route.moor();
rocks.push({x:0,z:36*A.launch-.6,r:.03});
assert.equal(route.row(.05,1,0),false);
assert.equal(state.u,A.launch);
assert.equal(state.auto,0);
rocks.pop();
route.turnOn();run(190);
assert.equal(state.u,A.bay);assert.equal(state.auto,0);
route.turnOn();run(190);
assert.equal(state.u,A.launch);assert.equal(state.auto,0);
assert.equal(paddleRoute(curve,()=>.95,()=>1,rocks).moor(),false);
console.log('Camp transactions, progression, deck and canoe tests passed.');
