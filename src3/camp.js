// Coordinates are in the rainforest tank. The high deck and waterway overlap
// horizontally, so walking on the bridge is a separate layer from swimming.
const OUTPOST={x:-4.76,deck:2.74,south:2.14,north:-1.58,launch:.678,bay:.433};
const PLANS33=[
 ['house','榕树屋',32,'带灯小屋与观景露台','登上树屋'],
 ['span','跨河绳桥',18,'连接树屋与北岸瞭望台','走上绳桥'],
 ['boat','独木舟',20,'从木码头划往睡莲湾','上船'],
 ['fire','篝火营地',12,'搭起天幕、营火与木凳','去营火旁']
];
function campPlan(ledger,env,save,observed){
 function lock(id){
   const n={house:1,boat:2,span:4,fire:0}[id];
   return observed&&!s.built[id]&&observed()<n?'观察 '+observed()+'/'+n+' 种':''
 }
 const raw=ledger.outpost33||{},built=PLANS33.map(([id])=>id).filter(k=>raw.built?.[k]===true);
 const s=ledger.outpost33={built:{},flags:0,lamp:raw.lamp!==false,roof:raw.roof===1?1:0};
 for(const id of built)if(id!=='span'||s.built.house)s.built[id]=true;
 const allowed=(s.built.house?1:0)|(s.built.span?2:0)|(s.built.boat?4:0);
 s.flags=Number.isInteger(raw.flags)?raw.flags&allowed:0;
 function commit(change,undo){
   const balance=env.coins;
   try{change();if(save())return true}catch(e){}
   undo();env.coins=balance;return false
 }
 function buy(id){
   const plan=PLANS33.find(p=>p[0]===id);
   if(!plan||s.built[id])return '已建造';
   if(lock(id))return lock(id)+' · 在见闻录里登记新物种后解锁。';
   if(id==='span'&&!s.built.house)return '先建榕树屋，绳桥要固定在树屋平台上。';
   if(!Number.isFinite(env.coins)||env.coins<plan[2])return '孢子不够，观察新动物或做委托可以获得孢子。';
   return commit(()=>{s.built[id]=true;env.coins-=plan[2]},()=>{delete s.built[id]})?'':'保存失败，已退回孢子。请检查存储空间。';
 }
 function stamp(bit){
   if(s.flags&bit||!s.built[({1:'house',2:'span',4:'boat'})[bit]])return 0;
   const old=s.flags;
   if(!commit(()=>{s.flags|=bit},()=>{s.flags=old}))return -1;
   return s.flags===7?2:1
 }
 function style(key){
   if(!['lamp','roof'].includes(key))return false;
   const old=s[key];
   return commit(()=>{s[key]=key==='lamp'?!old:1-old},()=>{s[key]=old})
 }
 return {s,buy,stamp,style,lock}
}
function bridgeLevel(z){
 const u=Math.max(0,Math.min(1,(z-OUTPOST.north)/(OUTPOST.south-OUTPOST.north)));
 return OUTPOST.deck-.39*4*u*(1-u)
}
// Check only the destination in the travel direction. A frame can be
// shorter than the gap between the starting position and the deck stop.
function bridgeStep(z,direction,dt){
 const end=direction<0?-2.02:2.49;
 const next=z+direction*dt*.87;
 const arrived=direction<0?next<=end:next>=end;
 return {z:arrived?end:next,arrived}
}
function deckAllows(x,z,b){
 if(!b.house)return false;
 if(z<OUTPOST.south){
   if(!b.span)return false;
   if(z<OUTPOST.north)return z>=-2.56&&Math.abs(x-OUTPOST.x)<.505;
   return Math.abs(x-OUTPOST.x)<.232
 }
 if(x< -5.13||x> -3.07||z>4.04)return false;
 // Walls, door opening, and furnishings of the walk-in house.
 if(x> -4.52&&z>2.74){
   if(x< -4.39||x> -3.34||z>3.78)return false;
   if(z<2.89&&Math.abs(x+3.865)>.132)return false;
   if(z>3.37&&(x< -4.05||x> -3.58))return false;
 }
 return true
}
function campBlocks(x,z,b,pad=0){
 if(b.house){
   if(Math.hypot(x+3.76,z-3.48)<.436+pad)return true;
   for(const a of [-5.02,-3.24])for(const d of [2.36,3.92])if(Math.hypot(x-a,z-d)<.194+pad)return true;
 }
 if(b.fire&&(Math.hypot(x+6.44,z-4.31)<.32||Math.hypot(x+6.54,z-3.48)<.26))return true;
 return false
}
// Both the bow and stern must fit in the channel. All movement uses the
// arc-length parameter of the same Three.js spline as the fish.
function paddleRoute(curve,terrain,water,obstacles){
 const {launch,bay}=OUTPOST,len=curve.getLength();
 const clip=(a,b,c)=>Math.min(c,Math.max(b,a));
 function sample(u,lane){
   const p=curve.getPointAt(u),t=curve.getTangentAt(u);
   const x=p.x-t.y*lane,z=p.y+t.x*lane,level=water(x,z);
   for(const k of [-.53,-.27,0,.27,.53]){
     for(const side of [-1,0,1]){
       const d=side*(.195-.22*Math.abs(k)),a=x+t.x*k-t.y*d,c=z+t.y*k+t.x*d;
       if(water(a,c)<level-.055||terrain(a,c)>level-.115)return null;
       for(const o of obstacles)if((o.x-a)**2+(o.z-c)**2<(o.r+.063)**2&&(o.top==null||o.top>level-.08))return null;
     }
   }
   return {x,z,y:level,heading:Math.atan2(-t.x,t.y)}
 }
 const state={u:launch,lane:0,v:0,side:0,auto:0,at:sample(launch,0),blocked:false};
 function turnOn(){
   if(state.auto){state.auto=0;state.v=0}
   else state.auto=state.u<=bay+.002||state.v<-.1?-1:1;
 }
 function row(dt,forward,lateral){
   dt=clip(dt,0,.055);
   if(Math.abs(forward)>.08)state.auto=0;
   const drive=state.auto||forward;
   state.v+=((1.27*drive)-state.v)*(1-Math.exp(-dt*(drive?3.6:2.5)));
   state.side+=(.48*lateral-state.side)*(1-Math.exp(-dt*5));
   let lane=clip(state.lane-state.side*dt,-.46,.46);
   const u=clip(state.u-state.v*dt/len,bay,launch);
   if(u<=bay||u>=launch){state.v=0;state.auto=0}
   if(u>launch-.027||u<bay+.027)lane*=Math.exp(-dt*4);
   const at=sample(u,lane);
   if(!at){state.v=0;state.side=0;state.auto=0;state.blocked=true;return false}
   Object.assign(state,{u,lane,at,blocked:false});return true
 }
 function moor(){
   const at=sample(launch,0);if(!at)return false;
   Object.assign(state,{u:launch,lane:0,v:0,side:0,auto:0,at,blocked:false});return true
 }
 return {state,row,turnOn,moor,sample,get length(){return (launch-bay)*len}}
}
