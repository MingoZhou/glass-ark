const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const {ridePhysics,bloomStory,skyTrial,SKY_START,SKY_GATES}=vm.runInNewContext(read('camp.js')+read('companions.js')+
 '\n;({ridePhysics,bloomStory,skyTrial,SKY_START,SKY_GATES})');
for(const file of ['art/fauna.js','art/fauna-lite.js']){
 const window={};vm.runInNewContext(read(file),{window});
 assert.deepEqual(Object.keys(window.TrailInsects).sort(),['ant','antHead','morpho','whisker-1','whisker1']);
 for(const [points,idx,colors] of Object.values(window.TrailInsects)){
   assert.ok(points.every(Number.isFinite));
   assert.ok(idx.every(i=>Number.isInteger(i)&&i>=0&&i*3<points.length));
   assert.equal(colors.filter((_,i)=>!(i%2)).reduce((a,b)=>a+b)*3,points.length);
   assert.equal(idx.length%3,0);
 }
}
function world(){
 let ok=true;
 const ledger={outpost33:{built:{house:true,span:true,boat:true,fire:true}},river32:{hunts:4}};
 const env={coins:81};
 const story=bloomStory(ledger,env,()=>ok);
 const ctx={terrain:(x,z)=>.78+Math.max(0,Math.min(1.8,(z-5)*1.22)),
   water:(x,z)=>Math.abs(z)<.9?1.3:-99,ledger,obstacles:[]};
 const ride=ridePhysics(ctx,story),trial=skyTrial(story);
 return {ledger,env,story,ride,trial,ctx,write:v=>ok=v}
}
for(const fps of [20,30,60,120,144]){
 const {ride:r,story,ledger,env,write,ctx}=world();
 const {a}=r;
 assert.ok(!story.dye());
 assert.ok(r.begin('ant',{x:-5.56,y:.78,z:3.87,heading:.045}));
 a.yaw-=2.08;
 assert.equal(story.action(a),0);
 for(let i=0;i<4;i++){
   if(i===2){
     assert.equal(r.guide(),false);
     assert.ok(r.begin('fly',{...a,heading:a.yaw}));
   }
   assert.ok(r.guide());
   for(let j=0;j<fps*11&&a.auto;j++)r.move(1/fps,0,0,0,0,false);
   assert.ok(!a.auto&&!a.blocked&&story.check(a),'approach '+i+' @ '+fps);
   assert.ok(Number.isFinite(a.y)&&Number.isFinite(a.yaw));
   if(i===3){
     for(let n=0;n<fps*2;n++)r.move(1/fps,0,0,0,0,false);
     assert.ok(a.y>a.bloomY+.12&&story.check(a),'clear of petals, within pollination range');
   }
   write(false);assert.equal(story.action(a),-1);assert.equal(story.s.step,i);assert.equal(env.coins,81);
   write(true);assert.equal(story.action(a),i===3?24:1);
   const clone=bloomStory(JSON.parse(JSON.stringify(ledger)),env,()=>true);
   assert.equal(clone.s.step,i+1);
 }
 assert.equal(story.s.runs,1);assert.equal(env.coins,105);
 assert.equal(story.action(a),0);assert.equal(env.coins,105);
 assert.ok(story.dye()&&story.s.amber);
 assert.ok(story.restart()&&story.s.step===0);
 assert.equal(ledger.river32.hunts,4);assert.equal(ledger.outpost33.built.span,true);
 r.begin('ant',{x:1,y:.78,z:2,heading:0});r.guide();
 for(let j=0;j<fps*2;j++)r.move(1/fps,1,0,0,0,false);
 assert.ok(!a.auto&&a.z>.9&&a.blocked);
 ctx.obstacles.push({x:2,z:2,r:.3});assert.ok(!r.clear(2,2));
 assert.equal(r.clear(17.4,0),false);
 r.begin('fly',{x:0,y:1,z:1,heading:0});
 for(let j=0;j<fps*4;j++)r.move(1/fps,0,0,0,1,false);
 assert.equal(a.altitude,4.15);
 for(let j=0;j<fps*4;j++)r.move(1/fps,0,0,0,-1,false);
 assert.equal(a.altitude,.48);
 r.exit();assert.equal(a.kind,'')
}
for(const fps of [20,30,60,120]){
 const {ride,trial,story}=world(),{a}=ride;
 ride.begin('fly',SKY_START);trial.start();
 trial.tick(.05,a,false);assert.equal(trial.race.elapsed,0);
 for(let j=0;j<fps*40&&trial.current();j++){
   const [x,y,z]=trial.current(),d=Math.hypot(x-a.x,z-a.z),dy=y-a.y-.35;
   const push=d>.26&&Math.abs(dy)<(d>1.2?2:.7);
   ride.move(1/fps,+push,0,Math.atan2(x-a.x,a.z-z),Math.abs(dy)>.13?Math.sign(dy):0,false);
   trial.tick(1/fps,a,true)
 }
 assert.ok(story.s.best>0&&!trial.current());
 const best=story.s.best;
 trial.start();trial.race.elapsed=100;
 for(const [x,y,z] of SKY_GATES)trial.tick(.04,{x,y:y-.35,z},true);
 assert.equal(story.s.best,best)
}
console.log('Two mounts, four bloom stages, rollback and six flight gates passed.');
