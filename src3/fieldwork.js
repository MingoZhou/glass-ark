// Resource IDs are permanent save keys. Harvested sites return at the next
// simulated dawn, independent of the device clock and of visits to the tank.
const FORAGE36=[
 ['落枝','榕根',-5.88,4.61,0],['溪石','浅滩',-5.63,2.9,1],['花露','兰径',-4.36,4.69,2],
 ['落枝','倒木',-7.04,3.68,0],['溪石','树屋东岸',-3.70,2.08,1],['花露','松果坡',-6.82,6.97,2],
 ['落枝','北岸',-4.04,-3.35,0],['溪石','北岸',-3.10,-2.73,1],['花露','北岸',-2.9,-3.55,2],
 ['溪石','苔石台',-1.98,3.94,1],['花露','东坡',-1.34,5.68,2],['落枝','蕨谷',-2.9,6.33,0]
].map(([name,zone,x,z,k],id)=>({id,name,zone,x,z,k}));
const WORKS36=[
 {name:'蚁巢粮台',x:-5.15,z:4.79,cost:[2,2,0],use:'添粮',hint:'为原有蚁巢补充储粮'},
 {name:'雨水花架',x:-3.76,z:4.58,cost:[3,1,2],use:'浇灌',hint:'帮助缸里未长成的植物生长'},
 {name:'萤石风灯',x:-5.54,z:2.27,cost:[2,3,3],use:'采光',hint:'点亮河岸，收集孢子'},
 {name:'苔木虫舍',x:-6.27,z:2.94,cost:[3,1,1],use:'铺落叶',who:['isopod','snail','cricket'],hint:'给附近的鼠妇、蜗牛或蟋蟀补能量，收集落枝'},
 {name:'鸣溪浅台',x:-4.23,z:2.13,cost:[1,3,2],use:'听合唱',who:['frog','cricket'],hint:'与附近的成蛙或蟋蟀合鸣，收集花露'}
];
const MAT36=['落枝','溪石','花露'];
function fieldJournal(ctx,read,rides){
 const {ledger,env,animals}=ctx,old=ledger.habitat36||{};
 const num=(x,max=999999)=>Number.isSafeInteger(x)&&x>=0?Math.min(x,max):0;
 const triple=(a,m)=>[0,1,2].map(k=>num(a?.[k],m));
 const s=ledger.habitat36={bag:triple(old.bag,99),rank:WORKS36.map((_,i)=>num(old.rank?.[i],3)),picked:num(old.picked,4095),
   day:num(old.day),worked:num(old.worked,(1<<WORKS36.length)-1),days:num(old.days),
   cared:Array.isArray(old.cared)?old.cared.filter(k=>typeof k==='string').slice(0,250):[],
   delivered:old.delivered===true,collected:num(old.collected),met:num(old.met),points:num(old.points)};
 const day=()=>Math.max(1,num(env.day));
 function dawn(){
   if(s.day===day())return;
   s.day=day();s.picked=s.worked=0;s.cared=[];s.delivered=false
 }
 dawn();
 const dist=p=>Math.hypot(p.x-read().x,p.z-read().z);
 const inReach=p=>dist(p)<1.16&&Math.abs(read().y-ctx.terrain(p.x,p.z))<(rides.a.kind==='fly'?1.92:1.02);
 const spent=p=>!!(s.picked&(1<<p.id));
 const nearest=k=>FORAGE36.filter(p=>!spent(p)&&(k==null||p.k===k)).sort((a,b)=>dist(a)-dist(b))[0];
 const recipe=i=>WORKS36[i].cost.map(n=>n+s.rank[i]);
 const canAfford=c=>c.every((n,i)=>s.bag[i]>=n);
 // A failed write must put *both* the journal and the living system back.
 function apply(change,objects=[]){
   const snapshot=JSON.parse(JSON.stringify(s)),coins=env.coins;
   const copies=objects.map(([o,props])=>[o,props.map(k=>[k,Array.isArray(o[k])?o[k].slice():o[k]])]);
   try{
     const msg=change();
     if(ctx.save())return {ok:true,msg}
   }catch(e){console.warn('Field journal',e)}
   Object.assign(s,snapshot);env.coins=coins;
   for(const [o,entries] of copies)for(const [k,v] of entries)o[k]=v;
   for(const [o] of objects)if(o.kind==='plant')ctx.syncPlant(o);
   return {ok:false,msg:'存档失败，本次操作已撤回。'}
 }
 const fail=msg=>({ok:false,msg});
 function gather(p){
   dawn();
   if(!p||FORAGE36[p.id]!==p||spent(p))return fail('这里已采过，下一游戏日再来。');
   if(!inReach(p))return fail('靠近一些。飞行中可以按 C 降低。');
   if(s.bag[p.k]>=99)return fail('背包已满，先消耗一些材料。');
   const helper=rides.roster.rider;
   const affinity=!!helper&&helper.bond18>=20&&(helper.sp==='ant'?p.k!==2:p.k===2);
   const amount=Math.min(99-s.bag[p.k],2+Number(s.days>=3)+Number(affinity)+Number(p.k===2&&ctx.ledger.bloom35?.step===4));
   return apply(()=>{
     s.picked|=1<<p.id;s.bag[p.k]+=amount;s.collected+=amount;
     return p.zone+' · '+p.name+' +'+amount+'，背包共 '+s.bag[p.k]+(affinity?' · 同行加成':'')
   })
 }
 function build(i){
   dawn();const work=WORKS36[i],c=recipe(i);
   if(s.rank[i]>=3)return fail('已经满级。');
   if(!canAfford(c))return fail('材料还不够。点采集页的「寻路」可标记最近的材料。');
   if(ctx.water(work.x,work.z)>ctx.terrain(work.x,work.z)+.06)return fail('工地被水淹没了。');
   return apply(()=>{
     s.bag=s.bag.map((n,k)=>n-c[k]);s.rank[i]++;
     s.points+=3;
     return work.name+'已'+(s.rank[i]===1?'建成':'升级')+'，可前往使用。'
   })
 }
 function operate(i){
   dawn();
   const work=WORKS36[i],level=s.rank[i];
   if(!level||!inReach(work))return fail('请走近'+work.name+'。');
   if(s.worked&1<<i)return fail('今天已经用过。');
   if(work.who){
     const radius=5+level*2,d=t=>Math.hypot(work.x-t.x,work.z-t.z);
     const group=work.who.flatMap(sp=>animals[sp]||[]).filter(t=>t.stage==='adult'&&t.alive&&!t.hidden&&!t.heldBy&&!t.trip36&&!t.stuck&&!t.wrapped&&d(t)<=radius)
       .sort((a,b)=>d(a)-d(b)).slice(0,level+1);
     if(!group.length)return fail(radius+' 米内还没有合适的居民，稍后再来。');
     const k=i===3?0:2;
     return apply(()=>{
       for(const t of group){
         if(i===3)t.energy=Math.min(1,t.energy+.12*level);
         else respond37(t,work.x,work.z);
         t.bond18=Math.min(100,(t.bond18||0)+2);
         t.note(i===3?'在苔木虫舍附近找到新铺的落叶。':'在溪畔加入了今天的合唱。')
       }
       const gain=Math.min(99-s.bag[k],group.length);s.bag[k]+=gain;
       s.worked|=1<<i;s.points++;
       return group.map(t=>t.name).join('、')+(i===3?' 恢复了体力':' 一起鸣唱')+' · '+MAT36[k]+' +'+gain
     },group.map(t=>[t,['diary','energy','bond18',...replyKeys37]]))
   }
   const colony=ctx.colony();
   if(i===0&&!colony)return fail('缸里还没有蚁巢。');
   const plants=i===1?ctx.plants.filter(p=>p.alive&&!p.T.water&&p.growth<.999).sort((a,b)=>a.growth-b.growth).slice(0,3*level):[];
   if(i===1&&!plants.length)return fail('目前植物都已长成。');
   return apply(()=>{
     s.worked|=1<<i;s.points++;
     if(i===0){colony.store+=level*2;return '巢内储粮 +'+level*2}
     if(i===1){
       for(const p of plants){p.growth=Math.min(1,p.growth+.12);ctx.syncPlant(p)}
       return '雨水浇灌了 '+plants.length+' 株幼苗'
     }
     const n=5*level;env.coins+=n;return '收到了风灯里的 '+n+' 孢子'
   },i===0?[[colony,['store']]]:plants.map(p=>[p,['growth']]))
 }
 function neighbors(){
   const t=rides.roster.rider;
   const near=Object.values(animals).flat().filter(q=>q.alive&&!q.hidden&&!q.heldBy&&!q.stuck&&q.stage==='adult'&&q!==t&&dist(q)<2.45&&Math.abs(read().y-q.y)<2.45);
   near.sort((a,b)=>dist(a)-dist(b));
   return t?[t,...near]:near
 }
 function care(t,feed){
   dawn();
   if(!t||!neighbors().includes(t))return fail('它已走远，靠近后再试。');
   const id=ctx.identify(t);
   if(s.cared.includes(id))return fail('今天已陪过它了，明天再来吧。');
   if(feed&&!['ant','butterfly'].includes(t.sp))return fail('这种居民不吃花露。');
   if(feed&&!s.bag[2])return fail('需要一份花露。');
   const inc=(feed?12:7)+(s.days>=7?4:0);
   return apply(()=>{
     if(feed){s.bag[2]--;t.energy=Math.min(1,t.energy+.23)}
     const reply=respond37(t,read().x,read().z);
     if(!t.trip36&&t.h!=null&&!t.heldBy)t.h=Math.atan2(read().z-t.z,read().x-t.x);
     const old=t.bond18||0;t.bond18=Math.min(100,old+inc);
     t.note(feed?'在林间尝到了你采的花露。':'在林间与你打了招呼。');
     s.cared.push(id);s.met++;s.points++;
     return t.name+' · '+(reply||(feed?'尝了花露':'回应了你'))+'，亲密 +'+(t.bond18-old)
   },[[t,['bond18','diary','energy',...replyKeys37]]])
 }
 function order(){
   const k=(s.day-1)%3,c=[0,0,0];c[k]=2;
   return {k,c,name:['整理落枝','修整溪岸','留存花露'][k],payout:8+Math.min(7,s.days)}
 }
 function deliver(){
   dawn();const {c,payout}=order();
   if(s.delivered||!s.cared.length||!canAfford(c))return fail('陪伴一只居民，备齐今天的材料。');
   return apply(()=>{
     s.bag=s.bag.map((n,k)=>n-c[k]);s.delivered=true;s.days++;s.points+=4;env.coins+=payout;
     return '巡护完成 · 孢子 +'+payout+(s.days===3?'，采集量 +1':s.days===7?'，陪伴亲密 +4':'')
   })
 }
 return {s,dawn,dist,inReach,spent,nearest,recipe,canAfford,gather,build,operate,neighbors,care,deliver,order}
}
// Drives the existing species simulators. No new animal is created or teleported.
const responses37={
 clown:['轻轻招手','转身看了看你',t=>{t.greeting40=t.gaze40?1.1:0;t.wph=(t.wph||0)+.45}],
 frog:['学蛙鸣','鼓起声囊回应',t=>t.croak=1.8],
 cricket:['打节拍','振翅鸣唱',t=>{t.chirp=2.1;t.chirpS=0}],
 snail:['轻碰壳','缩起触角',t=>t.ext=.26],
 firefly:['对暗号','闪了一下腹灯',t=>{t.ph=Math.PI/(2*t.rate);t.glow=1}],
 gecko:['引尾','摆尾探舌',t=>{t.wag=1;t.tflick=.3}],
 lizard:['递叶尖','探出舌尖',t=>t.tflick=.34],
 treeboa:['轻摇叶','吐信探路',t=>t.tflick=.46],
 snake:['轻摇叶','吐信探路',t=>t.tflick=.48],
 crab:['挥挥手','举起双螯',t=>t.threat=1.4],
 jelly:['拨水','收伞上浮',t=>t.pulse=.97],
 shrimp:['拨水','弹尾短游',t=>t.dart=.49]
};
function canGreet37(t){
 return t&&t.alive&&t.stage==='adult'&&!t.hidden&&!t.trip36&&!t.stuck&&!t.heldBy&&!t.wrapped&&
   (t.sp!=='firefly'||t.flying)&&responses37[t.sp]
}
function respond37(t,x,z){
 const action=canGreet37(t);
 if(!action)return '';
 if(['frog','cricket','crab','gecko','lizard'].includes(t.sp))t.h=Math.atan2(z-t.z,x-t.x);
 action[2](t);
 return action[1]
}
const replyKeys37=['greeting40','wph','h','croak','chirp','chirpS','ext','ph','glow','wag','tflick','threat','pulse','dart'];
