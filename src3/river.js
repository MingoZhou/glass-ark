// Rainforest river. Positions are distance along the bend (x), bank offset (z)
// and depth below the water (d). A saved reach contains no renderer objects.
const RIVER_SITES=[.248,.515,.681];
const RIVER_NEST={x:-.57,z:.46,d:.48};
const RIVER_STEP=.1;
function riverLife({env,weather,ledger,lite,place,report=()=>{}}){
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const contact=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,a.d-b.d);
 const distance=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z):Infinity;
 const {sin,cos,PI}=Math, dt=RIVER_STEP;
 function valid(s){
   if(!s||s.v!==1||!Number.isSafeInteger(s.id)||!Number.isSafeInteger(s.seed)||
     ![s.t,s.acc,s.feed,s.oxygen,s.nutrient,s.hunts,s.grazed,s.born,s.grown].every(Number.isFinite)||
     s.acc<0||s.acc>=dt||!Array.isArray(s.log)||s.log.length>6||!s.log.every(v=>typeof v==='string'&&v.length<120)||
     !Array.isArray(s.pools)||s.pools.length!==3)return false;
   const ids=new Set();
   const ok=a=>a&&Number.isSafeInteger(a.id)&&a.id>0&&a.id<=s.id&&!ids.has(a.id)&&ids.add(a.id)&&
    [a.x,a.z,a.d,a.angle,a.energy,a.age,a.rest,a.size,a.speed,a.gen].every(Number.isFinite)&&
    Math.abs(a.x)<=2.4&&Math.abs(a.z)<1&&a.d>=.05&&a.d<=1&&a.size>0&&a.size<=1.5;
   return s.pools.every(r=>r&&[7,9].includes(r.limit)&&Number.isFinite(r.spawn)&&Number.isFinite(r.bloom)&&
     Array.isArray(r.fish)&&r.fish.length<=r.limit&&r.fish.every(ok)&&ok(r.hunter)&&
     Array.isArray(r.food)&&r.food.length<=14&&r.food.every(ok)&&
     (!r.nest||[r.nest.time,r.nest.count,r.nest.gen].every(Number.isFinite)&&
       Number.isInteger(r.nest.count)&&r.nest.count>0&&r.nest.count<=3&&r.nest.count+r.fish.length<=r.limit));
 }
 const old=valid(ledger.river32);
 const s=ledger.river32=old?ledger.river32:{v:1,id:0,seed:380032,t:0,acc:0,feed:0,
   oxygen:.86,nutrient:.25,hunts:0,grazed:0,born:0,grown:0,log:[],pools:[]};
 const rand=()=>((s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0)/4294967296);
 function make(x,z,d,angle,size,age,gen=1){
   return {x,z,d,angle,size,age,gen,id:++s.id,energy:.72+rand()*.23,rest:0,speed:.28};
 }
 function flea(r,x,z,d){r.food.push(make(x,z,d,rand()*6.28,.12,0))}
 if(!old)for(let j=0;j<3;j++){
   const r={fish:[],food:[],nest:null,bloom:1,spawn:[27,17,6][j],limit:lite?7:9,
     hunter:make(1.46,-.27,.39,PI,1.29,90)};
   r.hunter.rest=8+3*j;
   for(let i=0;i<(lite?5:7);i++){
     const x=-1.26+Math.floor(i/2)*.53;
     r.fish.push(make(x,(i%2?.23:-.22)+.06*sin(i),.27+.095*(i%3),i%3===1?2.48:.62,.8+.13*rand(),90));
   }
   for(let i=0;i<8;i++)flea(r,rand()*3.4-1.7,rand()-.5,.2+rand()*.29);
   s.pools.push(r);
 }
 const status=new Map(),prev=new Map(),pos=new Map(),nestSites=[];
 const isFry=a=>a.age<55;
 const scale=a=>a.size*(isFry(a)?.31+.69*a.age/55:1);
 const face=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x);
 const turn=(from,to)=>Math.atan2(sin(to-from),cos(to-from));
 const closest=(a,arr,accept=()=>true)=>{
   let pick=null,best=Infinity;
   for(const b of arr)if(a!==b&&pos.get(b.id)&&accept(b)){
     const d=contact(a,b);if(d<best){best=d;pick=b}
   }
   return pick;
 };
 function locate(i,a){
   const p=place(i,a,scale(a));
   pos.set(a.id,p);return p;
 }
 for(const [i,r] of s.pools.entries()){
   nestSites[i]=place(i,{...RIVER_NEST,angle:0},.24);
   for(const a of [...r.fish,...r.food,r.hunter])locate(i,a);
 }
 function record(i,msg,kind='life',count=0,point=nestSites[i]){
   const label=['上游','中游','下游'][i];
   s.log.unshift('第'+env.day+'天 · '+label+'　'+msg);
   s.log.length=Math.min(s.log.length,6);
   report(kind,label+' · '+msg,count,point);
 }
 function remove(list,a){
   list.splice(list.indexOf(a),1);pos.delete(a.id);prev.delete(a.id);status.delete(a.id);
 }
 function swim(i,a,want,speed,depth,agility){
   // Acceleration and turn rate are limited even when prey switch targets.
   const rate=agility*dt;
   const ang=a.angle+clamp(turn(a.angle,want),-rate,rate);
   a.speed+=(speed-a.speed)*.32;
   const d=clamp(a.d+clamp(depth-a.d,-.035,.035),.185,.555);
   for(const off of [0,.38,-.38,.91,-.91,1.65,-1.65,PI]){
     const angle=ang+off,x=a.x+dt*a.speed*cos(angle),z=a.z+dt*a.speed*sin(angle);
     if(Math.abs(x)>2.15||Math.abs(z)>.635)continue;
     const p=place(i,{x,z,angle,d},scale(a));
     if(!p)continue;
     Object.assign(a,{x,z,d,angle:turn(0,angle)});pos.set(a.id,p);return;
   }
   locate(i,a);
 }
 function consume(r,a,b){
   if(!b||!r.food.includes(b)||distance(pos.get(a.id),pos.get(b.id))>.235*scale(a)+.065||
       Math.abs(turn(a.angle,face(a,b)))>1.12)return false;
   remove(r.food,b);s.grazed++;a.energy=Math.min(1,a.energy+.31);
   a.rest=3+rand()*1.5;status.set(a.id,'啄食');return true;
 }
 function step(i,r,viewer,flow,light,quality){
   const h=r.hunter,fish=r.fish;
   for(const a of [...fish,...r.food,h])prev.set(a.id,{...a});
   nestSites[i]=place(i,{...RIVER_NEST,angle:0},.24);
   // Algal grazing sustains a drifting population. Flood pulses import more.
   r.bloom+=dt*(.16+env.algae*.65+weather.intensity*.19)*(.55+quality*.5)*(1-r.food.length/15);
   if(r.bloom>=1&&r.food.length<14){
     r.bloom--;const parent=r.food.find(a=>a.age>5&&a.x<1.3);
     flea(r,parent&&rand()<.55?parent.x-.08:-1.89,(rand()-.5)*.98,.21+rand()*.27);
     env.algae=Math.max(.02,env.algae-.0016);
   }
   for(const a of r.food.slice()){
     a.age+=dt;a.x+=dt*(flow*.12+.03*sin(a.age*3+a.id));
     a.z=clamp(a.z+dt*.041*sin(a.age*2+a.id),-.55,.55);
     a.d=clamp(a.d+dt*.053*cos(a.age*4+a.id),.16,.52);
     if(a.x>2.12||a.age>55)remove(r.food,a);else locate(i,a);
   }
   h.rest-=dt;h.energy=Math.max(0,h.energy-dt*.012);
   const target=h.rest<=0&&fish.length>4?closest(h,fish,a=>isFry(a)?a.age>6&&Math.abs(a.z)<.40:fish.length>=r.limit-1):null;
   const prey=target&&contact(h,target)<2.4?target:null;
   const snack=!prey&&h.energy<.6&&h.rest<=0?closest(h,r.food):null;
   const chase=prey||snack,patrol={x:1.56*sin(.29*s.t+1.4+i*.33),z:-.35*cos(s.t*.49)};
   const pursuit=prey&&contact(h,prey)<.91;
   swim(i,h,face(h,chase||patrol),chase?(pursuit?1.14:.73):.32+.09*flow,chase?chase.d:.4+.064*cos(s.t),chase?5.2:2.65);
   status.set(h.id,prey?(pursuit?'突袭':'追踪'):snack?'觅食':h.rest>0?'巡游':'伏击');
   if(prey&&distance(pos.get(h.id),pos.get(prey.id))<.345&&Math.abs(turn(h.angle,face(h,prey)))<.95){
     remove(fish,prey);s.hunts++;h.energy=1;h.rest=19+rand()*9;status.set(h.id,'捕获');
     record(i,'金眼短鲷捕获了'+(isFry(prey)?'一尾幼鱼':'一尾灯鱼'),'hunt',1,pos.get(h.id));
   }else if(snack)consume(r,h,snack);

   r.spawn=Math.max(0,r.spawn-dt);
   const ready=a=>!isFry(a)&&a.energy>=.52&&pos.get(a.id);
   let pair=[];
   if(!r.nest&&!r.spawn&&fish.length<r.limit&&quality>.55&&nestSites[i]){
     pair=fish.filter(ready).sort((a,b)=>contact(a,RIVER_NEST)-contact(b,RIVER_NEST)).slice(0,2);
     if(pair.length<2)pair=[];
   }
   for(const a of fish){
     const young=isFry(a);
     a.age=Math.min(90,a.age+dt*(young?(.35+.65*quality)*(.32+.68*a.energy):1));
     if(young&&!isFry(a)){s.grown++;record(i,'第 '+a.gen+' 代幼鱼长成了成鱼')}
     a.rest-=dt;a.energy=Math.max(.04,a.energy-dt*(young?.014:.009)*(.88+flow*.17));
     const p=pos.get(a.id);
     let vx=0,vz=0,peers=0,cx=0,cz=0,sx=0,sz=0;
     for(const b of fish){
       if(a===b||!pos.get(b.id))continue;
       const dist=contact(a,b);
       if(dist<1.36){
         cx+=b.x-a.x;cz+=b.z-a.z;vx+=cos(b.angle);vz+=sin(b.angle);peers++;
         const space=.26*(scale(a)+scale(b));
         if(dist<space){
           const k=5*(space-dist)/(dist+.002);
           sx+=(a.x-b.x)*k;sz+=(a.z-b.z)*k;
         }
       }
     }
     const wave=s.t*.54+i,goal=1.24*sin(wave);
     vx=(goal-a.x)*.7+.55*cos(wave)+(.48*vx+.72*cx)/Math.max(1,peers);
     vz=-a.z*.95+.25*cos(a.id+s.t*.91)+(.44*vz+.71*cz)/Math.max(1,peers);
     let depth=.35+.09*sin(a.id*1.76+s.t*1.3),speed=.21+.145*flow+.083*light,action='结群';
     const food=a.energy<.73&&a.rest<=0?closest(a,r.food):null;
     const alarm=viewer&&p&&distance(p,viewer)<.58;
     if(alarm||((prey||young)&&contact(a,h)<(prey===a?1.06:.68)&&pos.get(h.id))){
       if(alarm){
         const theta=p.theta-a.angle,dx=p.x-viewer.x,dz=p.z-viewer.z;
         vx=cos(theta)*dx+sin(theta)*dz;vz=-sin(theta)*dx+cos(theta)*dz;
       }else{vx=a.x-h.x;vz=a.z-h.z}
       if(young)vz+=a.z>0?.56:-.56;
       speed=young?.64:.91;depth=.455;action='避险';
     }else if(pair.includes(a)){
       vx=RIVER_NEST.x-a.x+(pair[0]===a?.16:-.16);vz=RIVER_NEST.z-a.z;
       speed=.4;depth=RIVER_NEST.d;action='配对';
     }else if(food&&contact(a,food)<1.85){
       vx=food.x-a.x;vz=food.z-a.z;speed=.59;depth=food.d;action='觅食';
     }else if(young){
       vx=-.45-a.x+.38*sin(a.id+s.t*.85);vz=(a.id%2?.53:-.53)-a.z;
       speed=.18;depth=.45;action='藏身';
     }else if(light<.2){speed*=.44;depth=.43;action='夜栖'}
     const separation=action==='结群'||action==='夜栖'?1.3:.52;
     vx+=sx*separation;vz+=sz*separation;
     if(Math.abs(a.x)>1.72)vx-=Math.sign(a.x)*(Math.abs(a.x)-1.72)*4.5;
     if(Math.abs(a.z)>.47)vz-=Math.sign(a.z)*(Math.abs(a.z)-.47)*5;
     swim(i,a,Math.atan2(vz,vx),speed*(.65+.35*quality),depth,action==='避险'?6.6:4.2);
     status.set(a.id,action);
     if(action==='觅食')consume(r,a,food);
   }
   if(pair.length===2&&pair.every(a=>distance(pos.get(a.id),nestSites[i])<.4)){
     const n=Math.min(3,r.limit-fish.length);
     r.nest={count:n,time:0,gen:Math.max(...pair.map(a=>a.gen))+1};
     for(const a of pair)a.energy-=.22;
     record(i,'两尾霓虹灯鱼在草丛产下 '+n+' 枚卵');
   }else if(r.nest&&nestSites[i]){
     const n=r.nest;
     if(quality>.37)n.time+=dt*quality;
     if(n.time>=18){
       for(let j=0;j<n.count;j++){
         const a=make(RIVER_NEST.x+(j-1)*.108,RIVER_NEST.z-.036*j,RIVER_NEST.d,PI+j*.82,.8+.12*rand(),0,n.gen);
         fish.push(a);locate(i,a);
       }
       s.born+=n.count;r.spawn=28+rand()*12;r.nest=null;
       record(i,'孵化了 '+n.count+' 尾第 '+n.gen+' 代灯鱼','life',n.count);
     }
   }
 }
 function quality(){
   return clamp((s.oxygen-.26)*1.8,0,1)*clamp(1.4-env.algae,0,1);
 }
 function tick(delta,viewer){
   if(!(delta>0&&Number.isFinite(delta)))return;
   s.acc+=delta;
   while(s.acc>=dt){
     s.t+=dt;s.acc-=dt;s.feed=Math.max(0,s.feed-dt);
     const light=env.light??env.daylight,flow=(env.pump?1:.23)+.38*weather.intensity;
     const biomass=s.pools.reduce((v,r)=>v+r.fish.length+r.food.length*.12,0);
     s.nutrient=clamp(s.nutrient+dt*(biomass*.00012+weather.intensity*.003-(.004+flow*.011)*s.nutrient),.05,1);
     env.algae=clamp(env.algae+dt*(.0048*s.nutrient*(.18+.82*light)*(1-env.algae)-.001*flow*env.algae),.02,1);
     const oxygen=.60+.30*flow+.105*light+(env.o2-21)*.035-.29*env.algae-.0032*biomass-.08*s.nutrient;
     s.oxygen=clamp(s.oxygen+(oxygen-s.oxygen)*.018*dt,.05,1);
     for(let i=0;i<3;i++)step(i,s.pools[i],viewer,flow,light,quality());
   }
 }
 function feed(){
   const r=s.pools[2];
   if(s.feed>0||env.coins<2||r.food.length>=14||!nestSites[2])return 0;
   const n=Math.min(6,14-r.food.length);
   for(let j=0;j<n;j++)flea(r,-.98+rand()*.62,rand()*.46-.23,.22+rand()*.18);
   s.feed=12;env.coins-=2;s.nutrient=Math.min(1,s.nutrient+.08);
   record(2,'投放了 '+n+' 只水蚤');return n;
 }
 function pose(i,a){
   const b=prev.get(a.id);
   if(!b)return pos.get(a.id)||locate(i,a);
   const k=s.acc/dt;
   return place(i,{x:b.x+(a.x-b.x)*k,z:b.z+(a.z-b.z)*k,d:b.d+(a.d-b.d)*k,
     angle:b.angle+turn(b.angle,a.angle)*k},scale(a))||pos.get(a.id);
 }
 function summary(){
   const fish=s.pools.reduce((list,r)=>list.concat(r.fish),[]),fry=fish.filter(isFry).length;
   return {adult:fish.length-fry,fry,eggs:s.pools.reduce((n,r)=>n+(r.nest?.count||0),0),
     food:s.pools.reduce((n,r)=>n+r.food.length,0),quality:quality(),o2:Math.round(s.oxygen*100),
     cover:Math.round(env.algae*100),ready:s.pools[2].fish.filter(a=>!isFry(a)&&a.energy>=.52).length};
 }
 return {s,tick,feed,pose,scale,status,nestSites,summary,isFry};
}
