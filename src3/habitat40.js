// Habitat support applies to established rainforest guilds. Animals still age,
// starve, get eaten and are replaced by new individuals with their own IDs.
function habitat40({mode,animals,plants,env,ledger,spawn,log,nest}){
 const forest=mode==='jungle';
 const guilds={ant:[10,14],butterfly:[3,4],cricket:[7,12],isopod:[6,8],frog:[2,3],lizard:[1,2],spider:[1,2]};
 const adults=k=>animals[k].filter(a=>a.alive&&a.stage==='adult');
 let time=0,plantsOK=false,flowers=0;
 const recovery=ledger.recovery40||(ledger.recovery40={});
 const loss={};
 function lost(t,reason){
  if(!forest||!guilds[t.sp]||t.stage!=='adult'||!['eaten','old','starved'].includes(reason))return;
  const k=t.S.name+' · '+({old:'自然衰老',starved:'缺食',eaten:'被捕食'})[reason];
  loss[k]=(loss[k]||0)+1
 }
 function help(k){
   if(!forest||!guilds[k])return 0;
   const before=adults(k).length,qty=Math.max(0,guilds[k][1]-before);
   if(qty)spawn(k,qty);
   const n=adults(k).length-before;
   if(n)log(({ant:'切叶蚁',butterfly:'蝴蝶'})[k]+' · 补充 '+n+' 只');
   return n
 }
 function step(dt){
  if(!forest)return;
  time-=dt;if(time>0)return;time=4;
  const green=plants.filter(p=>p.alive&&p.health>.28&&p.growth>.18);
  plantsOK=green.length>=5;
  flowers=green.reduce((n,p)=>n+!!p.T.nectar,0);
  const colony=nest();
  // Leaf litter supports a small fungus reserve. Returning foragers and
  // hand-feeding are still needed for a larger colony.
  if(colony&&plantsOK&&colony.store<3.2)colony.store=Math.min(3.2,colony.store+.115);
  for(const [k,[floor,goal]] of Object.entries(guilds)){
    const a=adults(k),ride=k==='ant'||k==='butterfly';
    if(a.length<=floor&&ride&&!recovery[k]){
      recovery[k]=true;log((k==='ant'?'切叶蚁':'成年蝴蝶')+'仅余 '+a.length+' 只，可在林间伙伴补充')
    }
    if(a.length>=goal)recovery[k]=false;
    if((plantsOK||ride)&&a.length<floor){
      // No journal rewards or player credits for shelter recruitment.
      const n=ride?floor-a.length:1;
      spawn(k,n)
    }
    for(const t of a){
      t.shelter40=a.length<=floor+1;
      if(t.heldBy||t.stuck||t.trip36||!plantsOK)continue;
      if(k==='ant'&&t.energy<.39&&colony&&colony.store>.1&&Math.hypot(t.x-colony.x,t.z-colony.z)<1.2){
        colony.store-=.1;t.energy+=.15
      }
      if(k==='butterfly'&&flowers&&t.energy<.42)t.energy+=.012;
      if(t.shelter40&&t.energy<.25)t.energy+=k==='butterfly'?.009:.004;
    }
  }
  const day=env.day;
  if(day!==recovery.logDay){
    const items=Object.entries(loss).sort((a,b)=>b[1]-a[1]);
    if(items.length)log('昨日种群变化 · '+items.slice(0,4).map(([n,q])=>n+' ×'+q).join('，'));
    for(const k in loss)delete loss[k];
    recovery.logDay=day
  }
 }
 return {lost,step,help,low:k=>forest&&guilds[k]&&adults(k).length<guilds[k][1]}
}

// Use the current bent spine. A point at the fish's snout misses most of its
// body at macro scale. Score visible body segments before loose plant proxies.
function fishPick40(ray,animals,T,camera){
 let found=null,score=Infinity;
 const near=new T.Vector3(),v=new T.Vector3();
 const px=2*Math.tan(camera.fov*Math.PI/360)/Math.max(1,window.innerHeight);
 for(const k of ['clown','damsel','grouper','moray'])for(const a of animals[k]||[]){
   const m=a.m,b=m?.body;
   if(!a.alive||a.hidden||a.wrapped||!b?.C||m.root.visible===false)continue;
   const d=v.set(a.x,a.y,a.z).sub(ray.origin).dot(ray.direction);
   if(d<=0||ray.distanceSqToPoint(v.set(a.x,a.y,a.z))>(2.5*a.scale+px*d*9)**2)continue;
   for(let i=1;i<b.C.length;i++){
     const r=Math.max(.018*a.scale,b.R[i]*(m.F?.FY||1)*1.06)+px*d*5;
     const err=ray.distanceSqToSegment(b.C[i-1],b.C[i],near)/r**2;
     const n=err+.025*near.distanceTo(ray.origin);
     if(err<1&&n<score){score=n;found=a}
   }
 }
 return found
}

// Local steering: score several short paths, keep the chosen passing side
// for a moment and recalculate after a turn or a change of terrain.
function steer40(a,dt,speed,{xmax,zmax,ground,water,rock,near,sea,surface}){
 if(speed<=0||a.trip36||a.heldBy||a.stuck||a.stage!=='adult')return;
 const free=sea||a.flying;
 const r=sea?.15:a.sp==='ant'?.046:.11;
 const plan=a.path40||(a.path40={left:0,bias:0,hand:a.id%2?1:-1});
 plan.left-=dt;
 if(plan.left<=0){
   plan.left=.17+(a.id%5)*.017;
   let best=1e5,angle=0;
   const ahead=Math.max(2.35*r,.45*speed);
   const others=near(a.x,a.z,.72).filter(b=>b!==a&&b.alive&&!b.hidden&&b.sp===a.sp&&Math.abs(b.y-a.y)<.35);
   for(const side of [0,.64,-.64,1.24,-1.24,1.91,-1.91,2.78]){
     const turn=side*plan.hand,h=a.h+turn,c=Math.cos(h),s=Math.sin(h);
     let cost=Math.abs(turn)*.42+Math.abs(turn-plan.bias)*.08;
     for(const m of [.5,1]){
       const x=a.x+c*ahead*m,z=a.z+s*ahead*m;
       if(Math.abs(x)>xmax-.47||z<1.07-zmax||z>zmax-.48){cost+=12;break}
       const o=rock(x,z,r);
       if(o&&(!free||a.y<(o.top??ground(x,z)+.28)+r))cost+=5;
       if(!free&&!a.S.swim&&water(x,z,-.02))cost+=6;
       if(sea&&ground(x,z)+r>a.y)cost+=2;
       if(!free&&Math.abs(ground(x,z)-a.y)>.43)cost+=1.4;
       for(const p of others){
         const d=(p.x-x)**2+(p.z-z)**2;
         if(d<(2*r)**2&&d<(p.x-a.x)**2+(p.z-a.z)**2)cost+=1.5
       }
     }
     if(cost<best){angle=turn;best=cost}
     if(!side&&cost<.24)break
   }
   plan.bias=angle;
   if(angle)plan.hand=Math.sign(angle)
 }
 a.h+=Math.sign(plan.bias)*Math.min(Math.abs(plan.bias),dt*(sea?4.2:6.5));
 if(sea&&a.y<ground(a.x,a.z)+r)a.y=Math.min(surface-.3,a.y+dt*.35)
}
function reefTrip40(t,dt,host,y,go,terrain,surface,block,rx,rz){
 const a=t.route40||(t.route40={mode:'rest',left:1+(t.id%5)*.85,leg:0});
 a.left-=dt;
 const distance=Math.hypot(t.x-host.x,t.z-host.z);
 if(a.left<=0||!a.goal){
   const old=a.mode;
   if(old==='rest'&&a.goal){
     a.mode='forage';a.leg++;
     let best=-Infinity;
     for(let i=0;i<11;i++){
       const angle=t.id*2.4+a.leg*2.39+i*2.4,r=1.6+((t.id*17+i*13+a.leg*5)%27)*.084;
       const x=host.x+r*Math.cos(angle),z=host.z+r*Math.sin(angle);
       if(Math.abs(x)>rx-1||z<1.5-rz||z>rz-1||block(x,z,.22))continue;
       const h=Math.min(surface-.65,Math.max(terrain(x,z)+.6,y+.45+.39*Math.sin(angle)));
       if(h<terrain(x,z)+.35)continue;
       const score=r*.17+Math.cos(angle-t.h)*.55+.4*Math.sin(i+a.leg);
       if(score>best){best=score;a.goal={x,z,y:h}}
     }
     a.left=10;
   }else if(old==='forage'){
     a.mode='hover';a.left=1.35+(t.id%4)*.42
   }else if(old==='hover'){
     a.mode='return';a.goal={x:host.x,z:host.z,y:y+.24};a.left=11
   }else{
     a.mode='rest';a.goal={x:host.x+.22*Math.cos(t.id+a.leg),z:host.z+.22*Math.sin(t.id+a.leg),y:y+.18};a.left=2.2+(t.id%4)*.6
   }
 }
 const p=a.goal,near=Math.hypot(t.x-p.x,t.z-p.z);
 t.state=distance<.66?'home':'swim';t.safe=distance<.36;
 const speed=a.mode==='hover'?.045:Math.min(a.mode==='rest'?.2:.46,.04+.6*near);
 go(t,p.x,p.y+.078*Math.sin(2.1*t.ph),p.z,speed,dt,3.4);
 if(near<.23&&(a.mode==='return'||a.mode==='forage'))a.left=0
}
