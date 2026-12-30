// One actor for the life simulation, inspection and travel. Never invent an
// inhabitant to fill an empty roster. IDs are the family journal's own IDs.
function residentRoster(ctx,read){
 const {animals,identify}=ctx,types={ant:'ant',fly:'butterfly'};
 const picked={ant:null,fly:null};
 let rider=null;
 function available(t){
   return !!(t&&t.alive&&t.stage==='adult'&&!t.hidden&&!t.heldBy&&!t.stuck&&!t.wrapped&&
     !(t.emerge>0)&&t.state!=='emerge'&&!t.carry&&(t.sp!=='butterfly'||t.m?.root))
 }
 function list(kind){
   const p=read(),d=t=>(p.x-t.x)**2+(p.z-t.z)**2;
   return (animals[types[kind]]||[]).filter(available).sort((a,b)=>d(a)-d(b))
 }
 function choose(kind){
   let selected=picked[kind];
   if(!available(selected)||!animals[types[kind]]?.includes(selected))picked[kind]=selected=list(kind)[0]||null;
   return selected
 }
 function cycle(kind){
   const all=list(kind);
   return picked[kind]=all[(all.indexOf(picked[kind])+1)%all.length]||null
 }
 function release(){
   if(!rider)return;
   const t=rider;rider=null;
   delete t.trip36;
   t.speed=0;t.wz=0;t.flee=t.target=t.perch=null;
   t.state=t.sp==='ant'?'idle':'fly';t.tt=0;t.st=0;
   if(t.sp==='butterfly'){
     if(t.m?.root&&t.alive){ctx.finishWing(t);t.m.root.scale.setScalar(1.15*t.scale)}
   }else if(t.alive)ctx.poseAnt(t,1.4*t.scale,0,0)
 }
 function take(kind,t){
   if(!available(t)||!animals[types[kind]]?.includes(t))return false;
   if(rider===t)return true;
   release();rider=t;picked[kind]=t;
   identify(t);t.trip36=true;t.speed=0;t.flee=null;t.target=null;t.state='travel';
   return true
 }
 function place(a,amber){
   if(!rider)return;
   const t=rider,ant=t.sp==='ant';
   t.h=a.yaw-Math.PI*.5;t.x=a.x;t.z=a.z;t.y=a.y;
   t.speed=a.pace;
   if(ant){
     t.y+=.006+.005*Math.sin(2*a.phase);
     ctx.poseAnt(t,4.42,a.grade,a.phase);
   }else{
     t.x+=.057*Math.cos(a.yaw);t.z+=.057*Math.sin(a.yaw);t.y+=.638+.028*Math.sin(a.phase);
     const m=t.m,root=m.root;
     root.position.set(t.x,t.y,t.z);root.rotation.set(a.bank,-t.h,.06*Math.cos(a.phase),'YXZ');
     root.scale.setScalar(2.83);
     ctx.tintWing(t,amber);
     for(const [sign,w] of [[1,m.R],[-1,m.L]]){
       w.pv.rotation.x=-sign*(.18+.69*Math.sin(a.phase));
       w.hp.rotation.x=.23*sign*Math.cos(a.phase-.18);
       w.pv.rotation.y=sign*.076*Math.cos(a.phase)
     }
   }
 }
 function select(t){
   const k=t.sp==='ant'?'ant':'fly';
   if(!available(t)||!animals[types[k]]?.includes(t))return false;
   picked[k]=t;return true
 }
 return {list,available,choose,cycle,select,take,place,release,get rider(){return rider}}
}
