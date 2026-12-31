// Units are tank metres. The two rides use the same camera-relative compass
// as walking. The quest can be completed entirely with the on-screen controls.
const BLOOM_PATH=[
 {kind:'ant',x:-6.24,z:6.87,name:'松果坡',action:'搬起种子',task:'骑蚁搬种',r:.82},
 {kind:'ant',x:-4.10,z:5.04,name:'树下花圃',action:'种下花种',task:'送到花圃',r:.78},
 {kind:'fly',x:-3.30,z:-3.24,name:'北岸花冠',action:'采集花粉',task:'乘蝶取粉',r:.94},
 {kind:'fly',x:-4.10,z:5.04,name:'树下花圃',action:'轻触授粉',task:'带回花粉',r:.95}
];
function bloomStory(ledger,env,save){
 const old=ledger.bloom35||{};
 const bounded=(x,max)=>Number.isSafeInteger(x)&&x>=0&&x<=max?x:0;
 const runs=bounded(old.runs,99999);
 const s=ledger.bloom35={runs,best:bounded(old.best,86400000),step:bounded(old.step,4),amber:!!(runs&&old.amber)};
 if(s.step===4&&!runs)s.step=0;
 function commit(change){
   const copy={...s},balance=env.coins;
   try{change();if(save())return true}catch(e){}
   Object.assign(s,copy);env.coins=balance;return false
 }
 function check(a){
   const p=BLOOM_PATH[s.step];
   if(!p||a.kind!==p.kind||!Number.isFinite(a.x+a.z+a.y))return false;
   return Math.hypot(a.x-p.x,a.z-p.z)<p.r&&(p.kind==='ant'||Math.abs(a.y-a.bloomY)<.97)
 }
 function action(a){
   if(!check(a))return 0;
   const reward=s.step===3?(s.runs===0?24:4):0;
   if(!commit(()=>{
     s.step++;
     if(reward){s.runs=Math.min(99999,s.runs+1);env.coins+=reward}
   }))return -1;
   return reward||1
 }
 return {s,check,action,record:ms=>commit(()=>{s.best=ms}),
   restart:()=>s.step===4&&commit(()=>{s.step=0}),
   dye:()=>!!s.runs&&commit(()=>{s.amber=!s.amber})}
}
function ridePhysics(ctx,story){
 const {water,terrain,obstacles,ledger}=ctx;
 const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),mix=(a,b,k)=>a+(b-a)*k;
 const a={kind:'',x:0,z:0,y:0,yaw:0,pace:0,yawSpeed:0,bank:0,grade:0,auto:false,
   altitude:1.22,bloomY:0,phase:0,blocked:false,sprint:false};
 const depth=(x,z)=>water(x,z)-terrain(x,z);
 const boundary=(x,z)=>Math.abs(x)<17.28&&Math.abs(z)<10.27;
 const built=()=>ledger.outpost33?.built||{};
 function clear(x,z,margin=.08){
   if(!boundary(x,z)||depth(x,z)>.065||campBlocks(x,z,built(),.25))return false;
   for(const o of obstacles)if(Math.hypot(x-o.x,z-o.z)<o.r+margin&&(o.top==null||o.top>terrain(x,z)+.07))return false;
   return true
 }
 function dry(x,z){
   for(let j=0;j<460;j++){
     const r=.246*Math.sqrt(j),q=x+r*Math.sin(j*2.4),s=z+r*Math.cos(j*2.4);
     if(clear(q,s)&&!campBlocks(q,s,built(),.53))return {x:q,y:terrain(q,s),z:s}
   }
   return null
 }
 function height(x,z){
   let h=Math.max(terrain(x,z),water(x,z));
   const b=built();
   if(b.house&&x> -5.66&&x< -2.55&&z>1.78&&z<4.54)h=Math.max(h,4.23);
   if(b.span&&Math.abs(x+4.76)<.96&&z> -2.87&&z<2.5)h=Math.max(h,3.55);
   if(b.fire&&Math.abs(x+6.44)<.89&&Math.abs(z-3.5)<.78)h=Math.max(h,1.67);
   for(const o of obstacles)if(Math.hypot(x-o.x,z-o.z)<o.r+.42)h=Math.max(h,o.top??terrain(x,z)+1.1);
   return h
 }
 function flowerY(p){
   return terrain(p.x,p.z)+(p.z<0?1.12:.99)
 }
 function begin(kind,loc){
   const p=kind==='ant'?dry(loc.x,loc.z):{x:clamp(loc.x,-17.15,17.15),z:clamp(loc.z,-10.15,10.15)};
   if(!p)return false;
   Object.assign(a,{kind,x:p.x,z:p.z,y:kind==='ant'?p.y:Math.max(loc.y+.38,height(p.x,p.z)+.43),
      pace:0,auto:false,bank:0,grade:0,sprint:false,altitude:1.24,blocked:false,
      yaw:loc.heading,yawSpeed:0,phase:0});
   return true
 }
 function exit(){a.preview40=false;a.kind='';a.auto=a.sprint=false;a.pace=0}
 function guide(){
   const p=BLOOM_PATH[a.preview40?2:story.s.step];
   if(!p||p.kind!==a.kind)return false;
   a.auto=!a.auto;return true
 }
 function move(dt,forward,side,heading,lift,boost){
   if(!a.kind)return;
   dt=clamp(dt,0,.055);
   const ant=a.kind==='ant',dest=BLOOM_PATH[a.preview40?2:story.s.step],old=a.yaw;
   let strength=Math.min(1,Math.hypot(forward,side)),desired=heading+Math.atan2(side,forward);
   if(strength>.09||lift||!dest||dest.kind!==a.kind)a.auto=false;
   let tx=a.x,tz=a.z;
   if(dest){
     tx=dest.x;tz=dest.z;a.bloomY=flowerY(dest)
   }
   const range=Math.hypot(tx-a.x,tz-a.z);
   // Fly to the east of the tree crown before turning to the opposite bank.
   if(a.auto){
     if(!ant&&Math.abs(a.z-tz)>2.2&&a.x< -2.25){
       tx=-1.92;tz=a.z+Math.sign(tz-a.z)*2
     }
     const d=Math.hypot(tx-a.x,tz-a.z);
     desired=Math.atan2(tx-a.x,a.z-tz);
     strength=d<.31?0:clamp((d-.24)*1.6,.16,1)
   }
   const delta=Math.atan2(Math.sin(desired-old),Math.cos(desired-old));
   if(strength>.05)a.yaw+=delta*(1-Math.exp(-dt*(ant?10:6)));
   a.yawSpeed=(a.yaw-old)/Math.max(.001,dt);
   a.bank=mix(a.bank,clamp(a.yawSpeed*.11,-.41,.41),1-Math.exp(-dt*6));
   const cruise=(boost||a.sprint)?(ant?3.5:4.5):(ant?2.11:2.75);
   const speed=cruise*strength*(a.auto?clamp(1-Math.abs(delta)*.52,.06,1):1);
   a.pace=mix(a.pace,speed,1-Math.exp(-dt*(strength?7:10)));
   const dx=Math.sin(a.yaw),dz=-Math.cos(a.yaw);
   const tryMove=(x,z)=>{
     if(!boundary(x,z))return false;
     if(ant){
       // Probe the head as well as the feet to avoid clipping piers and banks.
       if(!clear(x,z,.18)||!clear(x+dx*.32,z+dz*.32,.105)||!clear(x-dx*.34,z-dz*.34,.115)||Math.abs(terrain(x,z)-a.y)>.39)return false
     }
     a.x=x;a.z=z;return true
   };
   const x=a.x+dx*a.pace*dt,z=a.z+dz*a.pace*dt;
   a.blocked=false;
   if(a.pace>.01&&!tryMove(x,z)&&!(Math.abs(dx)>.15&&tryMove(x,a.z))&&!(Math.abs(dz)>.15&&tryMove(a.x,z))){
     a.blocked=true;a.auto=false;a.pace=0
   }
   if(ant){
     a.phase+=a.pace*dt*12;
     a.y=terrain(a.x,a.z);
     const slope=(terrain(a.x+dx*.26,a.z+dz*.26)-terrain(a.x-dx*.26,a.z-dz*.26))/.52;
     a.grade=mix(a.grade,clamp(Math.atan(slope),-.64,.64),1-Math.exp(-dt*10))
   }else{
     a.phase+=dt*(7.2+a.pace*.81);
     a.altitude=clamp(a.altitude+lift*dt*2.2,.48,4.15);
     const h=height(a.x,a.z),lead=height(a.x+dx*.68,a.z+dz*.68);
     let aim=a.auto&&range<1.7?a.bloomY:h+a.altitude;
     // Keep the boots above the petals even after the guidance releases.
     for(const flower of [BLOOM_PATH[1],BLOOM_PATH[2]]){
       const d=Math.hypot(a.x-flower.x,a.z-flower.z);
       if(d<.84&&(flower.z<0||story.s.step>=2))
         aim=Math.max(aim,flowerY(flower)+.265-Math.max(0,d-.43)*1.6)
     }
     if(a.auto&&range>=1.7)aim=Math.max(aim,3.91);
     if(a.pace>.2)aim=Math.max(aim,lead+.46);
     a.y=clamp(mix(a.y,clamp(aim,h+.25,6.18),1-Math.exp(-dt*4.1)),h+.17,6.38)
   }
   if(a.auto&&(a.preview40||story.check(a))&&range<.51){a.auto=false;a.pace=0}
 }
 return {a,begin,exit,guide,move,dry,clear,height,flowerY}
}

// Trial gates are stationed above the waterway. Time advances only while
// the player is in control. Match in simulation seconds across both builds.
const SKY_START={x:-2.28,y:1.76,z:1.33,heading:1.995};
const SKY_GATES=[
 [-.35,2.18,2.2],[1.8,3.37,2.51],[4.04,1.98,1.96],
 [5.91,2.6,.72],[6.99,4.10,-1.28],[7.65,3.21,-3.6]
];
function skyTrial(story){
 const race={index:-1,elapsed:0,waiting:false,align:false};
 const current=()=>SKY_GATES[race.index];
 function tick(dt,a,move){
   if(!current())return 0;
   if(race.waiting&&!move)return 0;
   race.waiting=false;
   race.elapsed+=Math.min(dt,.055);
   const [x,y,z]=current();
   // The hanging explorer passes through the lower half of the gate.
   if(Math.hypot(a.x-x,a.z-z,a.y+.35-y)>.695)return 0;
   race.index++;
   if(current())return 1;
   race.index=-1;
   const score=Math.round(race.elapsed*1000);
   const faster=!story.s.best||score<story.s.best;
   if(faster&&!story.record(score))return -1;
   return faster?3:2
 }
 return {race,current,tick,start(){Object.assign(race,{index:0,elapsed:0,waiting:true,align:false})},
   stop(){race.index=-1;race.align=false}}
}
