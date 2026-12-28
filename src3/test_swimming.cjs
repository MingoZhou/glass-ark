// Run with node src3/test_swimming.cjs. No DOM or rendering dependencies.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const script=fs.readFileSync(path.join(__dirname,'swimming.js'),'utf8');
const {swimSpace,swimSchool}=vm.runInNewContext(script+';({swimSpace,swimSchool})');
const flat=()=>0, deep=()=>.8;
const pool=swimSpace(flat,deep,[]);
assert(pool.capsule(0,0,1,0,1));
assert(pool.fit(-1)>.11&&pool.fit(1)<.69);
assert(!swimSpace(x=>x<-.2?.72:0,deep,[]).capsule(0,0,1,0,1),'bank at tail');
assert(!swimSpace(flat,deep,[{x:.22,z:0,r:.06,top:.7}]).capsule(0,0,1,0,1),'rock at nose');
assert(!swimSpace(flat,x=>x<0?-.1:.7,[]).capsule(.12,0,1,0,1),'dry tail');
function larva(x,level){
 const t={x,z:0,h:0,scale:1,ph:0,trail:{reset(){this.resetCalled=true}}};
 const pts=Array.from({length:20},(_,i)=>({x:x-i*.22/19,z:0,y:0,set(x,y,z){Object.assign(this,{x,y,z})}}));
 const swim=swimSpace(flat,(x,z)=>x<0?-99:level,[]);
 return {ok:swim.larva(t,pts),t,pts};
}
const stranded=larva(.03,.15);
assert(stranded.ok&&stranded.t.trail.resetCalled);
assert(stranded.pts.every(p=>p.x>0&&p.y>.04&&p.y<.11));
assert(!larva(.03,.05).ok);
const river={getPointAt:u=>({x:32*u-16,y:0}),getTangentAt:u=>({x:1,y:0}),getLength:()=>32};
const floor=(x,z)=>.16*Math.cos(x*3)+.42*Math.abs(z);
const surface=(x,z)=>Math.abs(z)<.7?.93-.02*x:-99;
const swim=swimSpace(floor,surface,[]);
for(const count of [10,21]){
 const school=Array.from({length:count},(_,i)=>({position:{set(x,y,z){Object.assign(this,{x,y,z})}},
    scale:{x:.81+i*.01},rotation:{},flex(){}}));
 for(let tick=0;tick<400;tick++){
  swimSchool(school,river,swim,surface,tick*.1,null);
  for(const fish of school){
   assert(fish.visible);
   const {x,y,z}=fish.position;
   for(const offset of [-.31,-.22,-.1,0,.1,.22]){
    const u=x+offset*Math.cos(fish.rotation.y)*fish.scale.x,v=z-offset*Math.sin(fish.rotation.y)*fish.scale.x;
    assert(y-.1*fish.scale.x>floor(u,v)&&y+.1*fish.scale.x<surface(u,v));
   }
  }
 }
}
console.log('Swim clearance checks passed');
