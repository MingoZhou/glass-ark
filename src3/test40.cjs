// New PC rules, independent of the renderer or the clock on the host.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {habitat40,reefTrip40,steer40,campPlan}=vm.runInNewContext(
 ['habitat40.js','camp.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')+
 '\n;({habitat40,reefTrip40,steer40,campPlan})');
const env={day:1,coins:150},ledger={jobs:0},messages=[];
const animals=Object.fromEntries(['ant','butterfly','frog','spider','cricket','isopod','lizard'].map(k=>[k,[]]));
const args={animals,env,plants:[],ledger,nest:()=>null,spawn(k,n){
 for(let i=0;i<n;i++)animals[k].push({alive:true,stage:'adult',energy:1,S:{name:k},sp:k})
},log:m=>messages.push(m)};
habitat40({...args,mode:'create'}).step(100);
assert.equal(animals.ant.length,0);
const jungle=habitat40({...args,mode:'jungle'});
jungle.step(.1);assert.equal(animals.ant.length,10);assert.equal(animals.butterfly.length,3);
assert.equal(jungle.help('ant'),4);assert.equal(jungle.help('ant'),0);
assert.equal(jungle.help('butterfly'),1);assert.equal(jungle.help('butterfly'),0);
assert.equal(env.coins,150);assert.equal(ledger.jobs,0);
const a=animals.ant[0];jungle.lost(a,'starved');a.alive=false;env.day++;jungle.step(4);
assert.ok(messages.some(m=>m.includes('缺食')));
const field=new Set(),camp=campPlan(ledger,env,()=>true,()=>field.size);
assert.ok(camp.buy('house'));assert.equal(env.coins,150);
assert.equal(camp.buy('fire'),'');field.add('ant');assert.equal(camp.buy('house'),'');
field.add('ant');assert.ok(camp.buy('boat'));field.add('butterfly');assert.equal(camp.buy('boat'),'');
assert.ok(camp.buy('span'));field.add('frog');field.add('cricket');assert.equal(camp.buy('span'),'');
assert.equal(env.coins,68);
const old=campPlan(ledger,env,()=>true,()=>0);assert.ok(old.s.built.span);assert.equal(old.lock('span'),'');
const fish={x:0,y:.52,z:0,id:5,h:0,ph:0},host={x:0,z:0},phases=new Set();
const go=(a,x,y,z,speed,dt)=>{
 const f=Math.min(1,speed*dt/Math.max(1e-4,Math.hypot(x-a.x,y-a.y,z-a.z)));
 a.x+=(x-a.x)*f;a.y+=(y-a.y)*f;a.z+=(z-a.z)*f
};
let gone=false,back=false;
for(let i=0;i<800;i++){
 reefTrip40(fish,.1,host,.6,go,()=>0,4,()=>null,18,11);
 phases.add(fish.route40.mode);const d=Math.hypot(fish.x,fish.z);
 if(d>1.5)gone=true;if(gone&&d<.4)back=true
}
assert.ok(gone&&back);assert.equal(phases.size,4);
const walker={stage:'adult',sp:'ant',id:4,h:0,x:0,z:0,y:0,S:{}};
steer40(walker,.1,.9,{near:()=>[],xmax:18,zmax:11,water:()=>false,rock:(x,z)=>x>.13&&Math.abs(z)<.13,ground:()=>0});
assert.notEqual(walker.h,0);
console.log('4.0 shelter, loss report, capped rescue, camp milestones, original buildings, return route and obstacle checks passed.');
