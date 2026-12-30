const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const files=['residents.js','fieldwork.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8'));
const {fieldJournal,residentRoster,FORAGE36,WORKS36}=vm.runInNewContext(files.join('\n')+'\n;({fieldJournal,residentRoster,FORAGE36,WORKS36})');
let ok=true,saved,loc={x:0,y:0,z:0},nextId=0,antSlot,plantsUpdated=0;
function resident(sp,x=0){
 return {sp,x,y:0,z:0,id:++nextId,alive:true,name:sp+nextId,h:0,energy:.4,scale:1,diary:[],note(msg){this.diary.unshift(msg)},stage:'adult'}
}
const colony={store:1},worker=resident('ant',.6),friend=resident('ant',1),egg=resident('butterfly'),frog=resident('frog'),fly=resident('butterfly');
egg.stage='egg';
const root={position:{set(){}},rotation:{set(){}},scale:{setScalar(){}}};
const wing=()=>({pv:{rotation:{}},hp:{rotation:{}}});
fly.m={root,L:wing(),R:wing()};fly.variant=2;
const ctx={ledger:{},env:{day:1,coins:20},animals:{ant:[worker,friend],butterfly:[egg,fly],frog:[frog]},
 plants:[{kind:'plant',T:{},alive:true,growth:.6}],syncPlant:()=>plantsUpdated++,terrain:()=>0,water:()=>-9,
 colony:()=>colony,identify:t=>(t.uid18||='a'+t.id),poseAnt:(t,size)=>antSlot=[t,size],finishWing(){},tintWing(){},
 save:()=>{if(ok)saved=JSON.stringify(ctx.ledger);return ok}};
const read=()=>loc,roster=residentRoster(ctx,read);
const rides={a:{kind:''},roster};
function q(){return fieldJournal(ctx,read,rides)}
const b=q();
assert.equal(roster.choose('ant'),worker);
assert.equal(roster.cycle('ant'),friend);
friend.hidden=true;
assert.equal(roster.choose('ant'),worker);
assert.equal(roster.take('fly',egg),false);
fly.stuck={};assert.equal(roster.choose('fly'),null);fly.stuck=null;
assert.ok(roster.take('ant',worker));assert.equal(worker.trip36,true);
const state={x:.5,y:.12,z:-1,yaw:0,pace:1,phase:1,grade:.1,bank:0};
roster.place(state,false);assert.equal(antSlot[0],worker);
assert.equal(worker.x,state.x);assert.equal(worker.z,state.z);
assert.equal(roster.take('ant',resident('ant')),false);
assert.ok(roster.take('fly',fly));assert.ok(!worker.trip36);assert.equal(antSlot[1],1.4);
roster.place(state,true);assert.equal(fly.m.root,root);assert.equal(fly.variant,2);
assert.equal(ctx.animals.butterfly.length,2);assert.ok(fly.trip36);
roster.release();assert.equal(fly.m.root,root);assert.ok(!fly.trip36);assert.equal(fly.state,'fly');
worker.carry=.1;assert.equal(roster.choose('ant'),null);worker.carry=0;
assert.equal(b.gather(FORAGE36[0]).ok,false);
function stand(p){loc={x:p.x,z:p.z,y:0}}
const harvest=()=>{for(const p of FORAGE36){stand(p);assert.ok(b.gather(p).ok);assert.ok(!b.gather(p).ok)}};
harvest();assert.deepEqual([...b.s.bag],[8,8,8]);
stand(fly);ok=false;
assert.ok(!b.care(fly,true).ok);assert.equal(fly.energy,.4);assert.equal(fly.diary.length,0);assert.equal(b.s.bag[2],8);assert.ok(!fly.bond18);
ok=true;assert.ok(b.care(fly,true).ok);assert.ok(fly.bond18===12&&fly.energy>.6&&fly.diary.length===1);
assert.ok(!b.care(fly,false).ok);assert.ok(b.care(frog,false).ok);assert.equal(frog.croak,1.8);
assert.ok(!b.care(frog,true).ok);
ok=false;assert.ok(!b.deliver().ok);assert.equal(ctx.env.coins,20);ok=true;
assert.ok(b.deliver().ok);assert.equal(ctx.env.coins,28);assert.ok(!b.deliver().ok);
assert.ok(b.build(0).ok);stand(WORKS36[0]);assert.ok(!b.operate(1).ok);
ok=false;assert.ok(!b.operate(0).ok);assert.equal(colony.store,1);ok=true;
assert.ok(b.operate(0).ok);assert.equal(colony.store,3);assert.ok(!b.operate(0).ok);
assert.ok(b.build(1).ok);stand(WORKS36[1]);ok=false;
assert.ok(!b.operate(1).ok);assert.equal(ctx.plants[0].growth,.6);ok=true;
assert.ok(b.operate(1).ok);assert.equal(ctx.plants[0].growth,.72);
for(let i=2;i<=9;i++){
 ctx.env.day=i;b.dawn();harvest();stand(worker);assert.ok(b.care(worker,false).ok);
 assert.ok(b.deliver().ok);
 for(let k=0;k<3;k++)if(b.s.rank[k]<3&&b.canAfford(b.recipe(k)))assert.ok(b.build(k).ok);
}
assert.deepEqual([...b.s.rank],[3,3,3,0,0]);assert.ok(!b.build(0).ok);
stand(WORKS36[2]);assert.ok(b.operate(2).ok);assert.ok(!b.operate(2).ok);
ctx.ledger=JSON.parse(saved);const again=q();assert.equal(again.s.days,9);assert.ok(!again.deliver().ok);
assert.ok(!again.operate(2).ok);assert.ok(!again.nearest());assert.equal(again.s.cared[0],worker.uid18);
console.log('Resident identity, depleted sites, 9 dawns, care, upgrades, inventory, restoration and rollback passed.');
// Re-selecting a known individual should respect both occupancy and its own
// saved bond. A helpful worker gathers wood but cannot grant a nectar bonus.
assert.ok(!roster.select(egg));
assert.ok(roster.select(worker));
assert.ok(roster.take('ant',roster.choose('ant')));
ctx.env.day=10;again.dawn();worker.bond18=20;
stand(FORAGE36[0]);let count=again.s.bag[0];
assert.ok(again.gather(FORAGE36[0]).ok);assert.equal(again.s.bag[0]-count,4);
stand(FORAGE36[2]);count=again.s.bag[2];assert.ok(again.gather(FORAGE36[2]).ok);
assert.equal(again.s.bag[2]-count,3);
roster.release();fly.alive=false;
assert.equal(roster.choose('fly'),null);assert.equal(roster.take('fly',fly),false);
console.log('Direct companion selection, affinity bonus and unavailable adults passed.');
// Upgrade a 3.6 save, including the used-today bit for the lantern.
ctx.ledger.habitat36={day:10,rank:[2,1,3],bag:[30,30,30],worked:4};
const grown=q();assert.deepEqual([...grown.s.rank],[2,1,3,0,0]);
assert.equal(grown.s.worked,4);
const slug=resident('snail');ctx.animals.snail=[slug];
for(const i of [3,4]){
 stand(WORKS36[i]);
 for(let n=0;n<3;n++)assert.ok(grown.build(i).ok);
 assert.ok(!grown.build(i).ok);
 const t=i===3?slug:frog;
 const before=[t.energy,t.bond18,t.diary.length,grown.s.worked];
 ok=false;assert.ok(!grown.operate(i).ok);
 assert.deepEqual([t.energy,t.bond18,t.diary.length,grown.s.worked],before);
 ok=true;assert.ok(grown.operate(i).ok);assert.ok(!grown.operate(i).ok);
 assert.ok(t.bond18>0)
}
assert.equal(grown.s.worked,28);
ctx.ledger=JSON.parse(saved);const restored=q();assert.deepEqual([...restored.s.rank],[2,1,3,3,3]);
ctx.env.day++;restored.dawn();assert.equal(restored.s.worked,0);
slug.hidden=true;stand(WORKS36[3]);assert.ok(!restored.operate(3).ok);
const {respond37,responses37}=vm.runInNewContext(files.join('\n')+'\n;({respond37,responses37})');
for(const sp of Object.keys(responses37)){
 const t=resident(sp);t.flying=true;t.rate=2;
 assert.ok(respond37(t,0,1));t.alive=false;assert.equal(respond37(t,0,1),'')
}
console.log('3.6 migration, two shelters, rollback, next dawn and eleven resident reactions passed.');
