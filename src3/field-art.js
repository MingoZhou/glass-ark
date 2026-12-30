// Supply caches and the five persistent builds are in tank space. Tiny
// uprights are grown down into the soil so they sit cleanly on uneven banks.
function fieldModels(ctx,book){
 const {THREE:T,terrain,tank}=ctx,lite=window.RangerMesh.helmet[1].length<6500;
 const {sin,cos,PI}=Math,plant=(p)=>{
   const g=new T.Group();tank.add(g);g.position.set(p.x,terrain(p.x,p.z),p.z);return g
 };
 const sites=FORAGE36.map(p=>{
   const g=plant(p),b=nurseryMesh(T,lite);
   g.rotation.y=.68*p.id;
   for(let i=0;i<7;i++){
     const a=2.39*i;
     b.leaf(.055*cos(a),-.016,.055*sin(a),a,.14,.027,.046+.042*sin(i)**2,.034,0x26452d,0x709144)
   }
   if(p.k===0){
     for(let i=0;i<6;i++){
       const q=i*.038-.093,y=.044+(i%2)*.051;
       b.stalk([[-.18+.04*cos(i),y,q],[0,y+.022,q*.82],[.16+sin(i)*.057,y+.03,q-.04]],.026,.019,0x693822,i%2?0xa46430:0x88502c);
       b.ball(.16+sin(i)*.057,y+.03,q-.04,.004,.018,.018,0xb7824b,0xd4a671)
     }
     for(const x of [-.056,.061])b.stalk([[x,0,-.119],[x,.14,-.079],[x,.138,.08],[x,0,.118]],.009,.009,0xc99546,0xebb44b)
   }else if(p.k===1&&ctx.pbr38){
     // Distinct overlapping strata, partly embedded at the base.
     const stones=nurseryMesh(T,lite);
     for(const [j,[x,y,z,w,h,d]] of [
       [-.083,.013,.034,.093,.067,.109],[.081,.009,.062,.102,.059,.082],
       [.038,.025,-.06,.109,.078,.083],[-.031,.076,.017,.099,.053,.093],
       [.139,.014,-.039,.048,.032,.054],[-.118,.004,-.081,.056,.031,.047]
     ].entries())ledge37(stones,x,y,z,w,h,d,3.78*j,0x3b3d37,0xacaa98,false);
     ctx.pbr38.project(stones.mesh(g,.83))
   }else if(p.k===1){
     for(let j=0;j<7;j++){
       const q=j*2.4,r=j===6?0:.096;
       ledge37(b,r*cos(q),j===6?.103:.034,r*sin(q),.084,.058,.071,j,0x41453b,0xc4c5a4,lite)
     }
   }else{
     for(let j=0;j<8;j++)b.leaf(0,-.01,0,j*2.39,.206,.049,.12+.077*sin(j*4),.057,0x113f33,0xbad949);
     for(let j=0;j<6;j++)b.leaf(0,.068,0,j*2.39,.095,.038,.138+.02*cos(j),.041,0xb3271e,0xffab32);
     b.ball(0,.224,0,.032,.056,.032,0x82b7cd,0xcdffff);
     b.ball(.012,.251,.018,.007,.009,.006,0xffffff)
   }
   const sprig=b.mesh(g,.61);ctx.pbr38?.light(sprig.material);return g
 });
 const stands=WORKS36.map(plant),ranks=WORKS36.map(()=>-1);
 const lamp=new T.PointLight(0xffbb62,0,2.9,1.56);lamp.position.set(.14,.77,0);stands[2].add(lamp);
 const brass=0xffbd55,reed=0xc69553,wood=0x6a3821,oak=0xa46632;
 function workshop(i,level){
   const g=stands[i];
   for(const m of [...g.children])if(m.isMesh){m.material.dispose();m.geometry.dispose();g.remove(m)}
   ranks[i]=level;
   if(!level)return;
   const b=nurseryMesh(T,lite);
   const rail=(u,v,r,c=wood)=>b.stalk([u,v],r,r*.91,c,c===wood?oak:c,3,true);
   const ring=(x,y,z,r,w,c)=>{
     const points=Array.from({length:17},(_,j)=>[x+r*sin(j*PI/8),y,z+r*cos(j*PI/8)]);
     b.stalk(points,w,w,c,c,18)
   };
   if(i===3){
     // Stone sill follows the grade, with loose leaf litter over the footings.
     for(let j=0;j<13;j++){
       const a=j*2.4,x=.285*cos(a),z=.15*sin(a);
       const dh=Math.min(.025,terrain(g.position.x+x,g.position.z+z)-g.position.y);
       ledge37(b,x,dh-.047,z,.123,.137,.105,j,0x2f3620,0x808151,lite);
       b.leaf(x,dh+.012,z,a,.142,.029,.048,.014,0x293721,j%3?0x718336:0xb37632)
     }
     for(let j=-3;j<=3;j++)rail([-.308,.059,.047*j],[.308,.059,.047*j],.026,j%2?oak:wood);
     // A weathered shingle roof over open, hollow cane bundles.
     for(const s of [-1,1]){
       rail([s*.26,-.27,0],[s*.26,.38,0],.029);
       for(const h of [.093,.33])ring(s*.26,h,0,.031,.006,reed);
       rail([s*.26,.35,0],[0,.52,0],.031);
       for(let n=0;n<10;n++){
         const z=(n-4.5)*.045;
         rail([0,.52,z],[s*.336,.323,z],.028,n%2?oak:wood)
       }
     }
     for(let n=0;n<3;n++){
       const y=.076+n*.105;
       rail([-.25,y,0],[.25,y,0],.026,wood);
       if(n>=level)continue;
       for(let j=0;j<5;j++){
         const x=(j-2)*.087,r=.035+.008*cos(5*j+n);
         rail([x,y+.06,-.128],[x,y+.06,.135],r,reed);
         b.ball(x,y+.06,.139,r*.74,r*.69,.006,0x170f0a,0x42220d)
       }
     }
     for(let j=0;j<14;j++)b.leaf(.22,.01,0,2.39*j,.166,.043,.112,.05,0x253319,0x889735)
   }else if(i===4){
     for(let k=0;k<10;k++){
       const a=PI*.2*k;
       ledge37(b,.26*cos(a),.027,.216*sin(a),.13,.12,.094,k,0x233b31,0xa8a288,lite)
     }
     b.ball(0,.068,0,.245,.012,.174,0x183e40,0x418779);
     for(let j=0;j<10;j++){
       const a=2.4*j;
       b.leaf(.26*cos(a),-.016,.216*sin(a),a,.104,.035,.058,.037,0x29371e,0x869446)
     }
     for(let k=0;k<level;k++){
       const x=.154*(k-1);
       rail([x,-.086,-.19],[x,.36+.08*k,-.19],.014,0x809343);
       rail([x,.36+.08*k,-.19],[x,.475+.08*k,-.19],.029,0xa35828);
       for(let j=0;j<4;j++)b.leaf(x,.038,-.19,2.39*j,.163,.028,.178,.117,0x324726,0x94bc56)
     }
   }else if(i===2){
     b.stalk([[-.08,-.12,0],[-.09,.57,.016],[-.06,1.018,0],[.02,1.064,0],[.248,1.07,0]],.037,.021,wood,oak,15);
     rail([.14,1.07,0],[.14,.925,0],.008,brass);
     b.ball(.14,.815,0,.107,.143,.107,0xff8219,0xffe087);
     for(const y of [.71,.914])ring(.14,y,0,.094,.014,wood);
     for(let j=0;j<9;j++){
       const a=PI*2*j/9;
       b.stalk([[.14+.076*cos(a),.71,.076*sin(a)],[.14+.11*cos(a),.816,.11*sin(a)],[.14+.076*cos(a),.914,.076*sin(a)]],.006,.006,reed,oak,6)
     }
     for(let j=0;j<10;j++)b.leaf(.14,.977,0,2.4*j,.16,.063,-.081,.017,0x26473c,0x54a355);
     for(let j=0;j<level;j++)ring(-.086,.35+.035*j,.01,.037,.008,brass);
     for(let j=0;j<14;j++)b.leaf(-.07,.03,0,2.4*j,.17,.041,.07+.15*sin(3*j)**2,.035,0x134621,0x78b557)
   }else{
     const h=i?.43:.31,w=i?.39:.277;
     for(const sign of [-1,1])for(const side of [-1,1]){
       rail([w*sign,-.16,.163*side],[w*sign,h+.312,.163*side],.023);
       for(const y of [h,h+.31])ring(w*sign,y,.163*side,.023,.008,reed)
     }
     for(let j=-4;j<5;j++)rail([w*1.13*j/4,h,-.217],[w*1.13*j/4,h,.217],w*.13,j%2?oak:reed);
     for(const a of [-1,1]){
       rail([-w,h+.286,a*.182],[w,h+.315,a*.182],.019);
       rail([a*w,h+.31,-.182],[a*w,h+.434,0],.026);
       rail([a*w,h+.434,0],[a*w,h+.31,.182],.026)
     }
     rail([-w-.09,h+.439,0],[w+.09,h+.439,0],.027);
     for(let j=0;j<14;j++)for(const k of [-1,1]){
       const x=(j/13-.5)*(2*w+.17);
       b.leaf(x,h+.453+.003*sin(j),0,k===1?.09:-3.05,.271,.062,-.15,.018,0x2b4833,j%2?0x8da854:0x688c44)
     }
     for(let j=0;j<level;j++){
       const x=(j-(level-1)/2)*.167;
       b.ball(x,h+.076,0,.083,.067,.083,0x7a3d23,0xd77842);ring(x,h+.118,0,.081,.013,reed);
       for(let m=0;m<10;m++){
         const a=2.39*m;
         if(i)b.leaf(x,h+.11,0,a,.094,.025,.082+.064*sin(m),.032,0x1c472b,0x8aca3e);
         else b.ball(x+.054*sin(a),h+.123+.022*sin(m),.054*cos(a),.028,.023,.023,0x9b361e,m%2?0xf7b034:0xe06d31)
       }
     }
   }
   b.mesh(g,.68)
 }
 const guide=new T.Mesh(new T.TorusGeometry(.163,.006,7,40),new T.MeshBasicMaterial({color:0xffd671,transparent:true,opacity:.86}));
 guide.rotation.x=-PI/2;guide.visible=false;tank.add(guide);
 let time=0;
 function update(dt,point,show){
   time+=dt;
   for(const p of FORAGE36)sites[p.id].visible=!book.spent(p);
   book.s.rank.forEach((r,i)=>{if(ranks[i]!==r)workshop(i,r)});
   lamp.intensity=book.s.rank[2]*(.38+.67*(1-ctx.env.daylight)+.024*sin(time*3));
   guide.visible=!!point&&show;
   if(guide.visible)guide.position.set(point.x,terrain(point.x,point.z)+.323+.032*sin(3*time),point.z)
 }
 // A structure between the follow camera and the rider uses a cutaway.
 function frame(camera,aim,riding){
   const dx=camera.x-aim.x,dz=camera.z-aim.z,len=dx*dx+dz*dz;
   for(const [i,g] of stands.entries()){
     const x=g.position.x-aim.x,z=g.position.z-aim.z;
     const u=Math.max(0,Math.min(1,(x*dx+z*dz)/Math.max(.0001,len)));
     const blocked=riding&&u>.04&&Math.hypot(x-u*dx,z-u*dz)<[.62,.74,.35,.49,.37][i]&&
       aim.y+u*(camera.y-aim.y)<g.position.y+[.96,1.08,1.26,.72,.67][i];
     g.visible=!blocked
   }
 }
 return {update,frame}
}
