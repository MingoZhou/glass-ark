// Run with node src3/test_swimming.cjs. No DOM or rendering dependencies.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const script=fs.readFileSync(path.join(__dirname,'swimming.js'),'utf8');
const {swimSpace}=vm.runInNewContext(script+';({swimSpace})');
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
console.log('Swim clearance checks passed');
