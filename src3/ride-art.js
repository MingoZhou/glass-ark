// Four individually hinged membranes, drawn in wing coordinates. Forewings
// have a swept leading edge, hindwings have scallops and paired eyespots.
function silkWing(T,back,variant,lite){
 const amber=variant!==1;
 const canvas=document.createElement('canvas'),n=lite?384:768;
 canvas.width=canvas.height=n;
 const c=canvas.getContext('2d');
 c.scale(n/600,n/600);
 const mask=new Path2D(back?
 'M8 48 Q149 6 405 32 C563 33 563 145 511 204 Q527 253 484 277 Q496 329 446 353 Q451 410 382 422 Q375 490 307 468 Q239 531 194 485 Q162 528 127 541 Q121 496 120 449 Q66 443 71 388 Q33 343 45 283 Q4 199 8 48Z':
 'M8 518 Q118 172 289 97 C408 42 553 5 577 41 Q601 92 548 179 Q557 231 515 276 Q514 333 453 364 Q432 419 358 426 Q317 495 223 482 Q155 540 8 518Z');
 c.save();c.clip(mask);
 const g=c.createLinearGradient(38,back?85:518,478,back?395:96);
 const palette=variant===2?['#402816','#e7ac45','#faed99','#fff0a9','#7d5a26']:variant===0?['#38181c','#cd3619','#f48312','#fb5a24','#872820']:amber?['#502030','#c73922','#ffb528','#f0651b','#7e2820']:['#252453','#5054cb','#12aee8','#39e3ef','#2051ae'];
 palette.forEach((color,i)=>g.addColorStop(i/4,color));c.fillStyle=g;c.fillRect(0,0,600,600);
 let seed=back?273:19;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 // Tiny overlapping bands of reflective scales.
 for(let i=0;i<(lite?6700:23700);i++){
   c.fillStyle=i%2?'rgba(253,247,209,.23)':'rgba(0,18,54,.19)';
   c.fillRect(random()*600,random()*600,random()*4+1,random()*1.8+.7)
 }
 const veins=back?[[480,62],[509,140],[483,230],[448,312],[399,375],[330,422],[253,446],[171,434],[108,383],[68,307]]:
 [[539,65],[547,126],[508,213],[470,292],[416,364],[332,419],[240,463],[147,488]];
 const dark=amber?'#321d29':'#101a39';
 c.lineJoin='round';c.lineCap='round';
 c.strokeStyle=dark;c.lineWidth=back?68:78;c.stroke(mask);
 for(const [i,[x,y]] of veins.entries()){
   const a=back?10:13,b=back?45:511,dx=x-a,dy=y-b;
   c.beginPath();c.moveTo(a,b);
   c.quadraticCurveTo(a+dx*.47+dy*.16,b+dy*.47-dx*.16,x,y);
   c.strokeStyle=dark;c.lineWidth=back?4:5;c.stroke();
   c.strokeStyle=amber?'#ffc15b':'#86e9fc';c.lineWidth=1.12;c.stroke();
   c.beginPath();c.moveTo(x,y);c.lineTo(a+dx*1.4,b+dy*1.4);c.strokeStyle=dark;c.lineWidth=8;c.stroke();
   const spot=(x,y,r,h,col)=>{c.beginPath();c.ellipse(x,y,r,h,Math.atan2(dy,dx),0,Math.PI*2);c.fillStyle=col;c.fill()};
   const size=back?i===6?37:17:i<3?22:14;
   spot(x,y,size*1.65,size,dark);spot(x,y,size*.85,size*.56,back?'#ffb53c':'#fff2cd');
   if(back){spot(x,y,size*.54,size*.41,'#2b2746');spot(x-2,y-1,size*.22,size*.18,'#c9fcfa')}
   if(i)spot(x-14,y+17,5,3,'#fff6cb')
 }
 c.beginPath();c.moveTo(15,back?45:515);
 if(back)c.bezierCurveTo(260,110,181,287,112,219);
 else c.bezierCurveTo(182,284,369,241,198,406);
 c.closePath();c.lineWidth=6;c.strokeStyle=dark;c.stroke();
 c.lineWidth=8;c.strokeStyle='#ddb76e';c.stroke(mask);c.restore();
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map
}

// These are the two wing surfaces of every native adult in the simulation.
// The travel controls only pose the hinges already attached to that individual.
function residentWings(T){
 const lite=window.RangerMesh.helmet[1].length<6500,cache=new Map();
 function wing(back){
   const w=back?.614:.793,l=back?.58:.593,geo=new T.PlaneGeometry(w,l,lite?9:19,lite?8:16);
   const pos=geo.attributes.position;
   for(let i=0;i<pos.count;i++){
     const x=pos.getX(i)+w/2,z=pos.getY(i)+(back?-l*.411:l*.344);
     pos.setXYZ(i,z*.354,(.054*Math.sin(x*Math.PI/w)-.09*x*x-.18*z*z)*.354,x*.354)
   }
   geo.computeVertexNormals();return geo
 }
 function finish(back,variant){
   const key=variant*2+Number(back);
   if(cache.has(key))return cache.get(key);
   const map=silkWing(T,back,variant,lite);
   const m=new T.MeshStandardMaterial({map,side:T.DoubleSide,alphaTest:.41,roughness:.44,
     metalness:.095,emissiveIntensity:.17,emissive:0xffffff,emissiveMap:map});
   m.userData.nativeWing36=true;cache.set(key,m);return m
 }
 return {fore:wing(false),hind:wing(true),finish}
}
function rideArt(ctx,story,physics,trial,roster){
 const {THREE:T,tank,terrain,env}=ctx,{a}=physics;
 const lite=window.RangerMesh.helmet[1].length<6500;
 const V=T.Vector3,pi=Math.PI,sin=Math.sin,cos=Math.cos;
 const group=(parent)=>{const g=new T.Group();parent.add(g);return g};
 // Only equipment lives under these anchors. There is no companion body here.
 const saddle=group(tank),sling=group(tank);
 const worker=macroWorker(ctx,lite);
 const seat=nurseryMesh(T,lite);
 if(!lite){
   seat.ball(0,.251,.022,.081,.026,.097,0x36251a,0x845237);
   seat.ball(0,.281,.016,.073,.030,.085,0x413223,0x94653b);
   for(const s of [-1,1]){
     seat.stalk([[.066*s,.25,.055],[.111*s,.194,.05],[.096*s,.095,.043]],.009,.011,0x3a241c,0x976442);
     seat.stalk([[.061*s,.26,.087],[.067*s,.32,.111],[.052*s,.347,.115],[0,.35,.116]],.008,.007,0x382418,0x99623d);
     seat.stalk([[.035*s,.35,.116],[.062*s,.345,.115]],.009,.009,0x28211b,0x67402d);
     seat.ball(.109*s,.197,.047,.009,.013,.016,0x694425,0xb89158)
   }
 }else{
 seat.ball(0,.248,.051,.122,.035,.14,0x392518,0x90512c);
 seat.ball(0,.274,.051,.105,.018,.119,0x13514a,0x1e9a83);
 for(const sign of [-1,1]){
   seat.stalk([[.098*sign,.24,.053],[.141*sign,.13,.05],[.098*sign,.079,.048]],.013,.013,0x663722,0xb78842);
   seat.ball(.135*sign,.171,.049,.019,.026,.028,0x9a571d,0xffcf70);
 }
 seat.stalk([[-.11,.266,.141],[-.1,.314,.17],[.1,.314,.17],[.11,.266,.141]],.012,.012,0x6b4024,0xedae58);
 }
 const saddleMesh=seat.mesh(saddle,.66);ctx.pbr38?.light(saddleMesh.material);
 const dye=()=>{if(roster.rider?.sp==='butterfly')ctx.tintWing(roster.rider,story.s.amber)};
 const dummy=new T.Object3D(),up=new V(0,1,0);
 function segment(m,i,p,q,r){
   const d=q.clone().sub(p);dummy.position.copy(p).lerp(q,.5);
   dummy.scale.set(r,d.length()+.003,r);dummy.quaternion.setFromUnitVectors(up,d.normalize());
   dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)
 }
 const shadow=new T.Mesh(new T.CircleGeometry(1,36),new T.MeshBasicMaterial({color:0x15130a,depthWrite:false,transparent:true,opacity:.35}));
 shadow.visible=false;shadow.rotation.x=-pi/2;tank.add(shadow);
 const gold=new T.MeshStandardMaterial({color:0xffc452,emissive:0xb56b14,emissiveIntensity:.48,metalness:.27,roughness:.32});
 const hook=new T.Mesh(new T.TorusGeometry(.023,.0055,7,19,5.6),gold);
 const tether=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,7),gold,2);
 tether.frustumCulled=false;hook.visible=tether.visible=false;tank.add(hook,tether);
 // The crop, seed and nectar remain in the same world from the cockpit and on foot.
 const decor=group(tank);
 const unit=new T.SphereGeometry(1,lite?9:14,lite?6:10);
 // Petals, sepals, pollen and the cargo share a single instanced surface.
 const botanical=new T.InstancedMesh(unit,new T.MeshStandardMaterial({roughness:.61}),160);
 botanical.frustumCulled=false;tank.add(botanical);
 const specimens=[],absent=new T.Matrix4().makeScale(0,0,0);
 function syncBlooms(){
   botanical.count=specimens.length;
   for(let i=0;i<specimens.length;i++){
     const item=specimens[i];
     let node=item;
     while(node!==tank&&node.visible)node=node.parent;
     if(node!==tank){botanical.setMatrixAt(i,absent);continue}
     item.updateWorldMatrix(true,false);
     botanical.setMatrixAt(i,dummy.matrix.copy(tank.matrixWorld).invert().multiply(item.matrixWorld))
   }
   botanical.instanceMatrix.needsUpdate=true
 }
 function oval(g,color,x,y,z,w,d,h,glow=false){
   const m=new T.Object3D();m.position.set(x,y,z);m.scale.set(w,d,h);g.add(m);
   botanical.setColorAt(specimens.length,new T.Color(color).multiplyScalar(glow?1.42:1));
   specimens.push(m);return m
 }
 function seed(g){
   const nut=group(g);oval(nut,0xbf6530,0,0,0,.096,.151,.092);
   oval(nut,0x6a371c,0,.077,0,.115,.068,.113);
   oval(nut,0x895223,0,.14,0,.019,.045,.019).rotation.z=.35;
   for(let i=0;i<10;i++)oval(nut,0xeb9a46,.103*sin(i*.628),.065,.103*cos(i*.628),.014,.016,.014);
   return nut
 }
 const nut=seed(decor),load=seed(saddle);
 load.position.set(0,.421,-.368);load.scale.setScalar(.76);load.rotation.z=1.12;
 const small=seed(decor);
 const flower=(p,north=false)=>forestOrchid(T,lite,decor,p.x,terrain(p.x,p.z),p.z,physics.flowerY(p)-terrain(p.x,p.z),north);
 const home=flower(BLOOM_PATH[1]),north=flower(BLOOM_PATH[2],true);
 const dirt=BLOOM_PATH[1],hill=BLOOM_PATH[0];
 nut.position.set(hill.x,terrain(hill.x,hill.z)+.142,hill.z);nut.scale.setScalar(1.44);
 small.position.set(dirt.x,terrain(dirt.x,dirt.z)+.062,dirt.z);
 const moteGeo=new T.BufferGeometry(),spots=new T.BufferAttribute(new Float32Array(42*3),3);
 moteGeo.setAttribute('position',spots);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=48;
 const c=canvas.getContext('2d'),fog=c.createRadialGradient(24,24,0,24,24,24);
 fog.addColorStop(0,'#ffffff');fog.addColorStop(.28,'#ffefadee');fog.addColorStop(.47,'#ffda7444');fog.addColorStop(1,'#ffbe4400');
 c.fillStyle=fog;c.fillRect(0,0,48,48);
 const dust=new T.Points(moteGeo,new T.PointsMaterial({map:new T.CanvasTexture(canvas),color:0xffefb6,size:.031,transparent:true,opacity:.73,depthWrite:false}));
 dust.frustumCulled=false;tank.add(dust);
 const beacon=new T.Mesh(new T.TorusGeometry(.237,.009,6,40),new T.MeshBasicMaterial({color:0xffdb76}));
 beacon.rotation.x=pi/2;tank.add(beacon);
 const basket=group(sling);
 for(let i=0;i<8;i++)oval(basket,0xffc63b,.042*sin(i),.016,-.086-.016*i,.023,.024,.022,true);
 const gate=group(tank),nextGate=group(tank);
 const halo=new T.Mesh(new T.TorusGeometry(.882,.023,8,64),new T.MeshBasicMaterial({color:0xffcc68}));
 gate.add(halo);
 const fine=new T.Mesh(new T.TorusGeometry(.824,.005,5,56),new T.MeshBasicMaterial({color:0xfff3ad}));
 gate.add(fine);
 const ghost=halo.clone();ghost.material=new T.MeshBasicMaterial({color:0x7cf8eb,transparent:true,opacity:.60,depthWrite:false});
 nextGate.add(ghost);
 const seeds=new T.InstancedMesh(unit,new T.MeshStandardMaterial({roughness:.45}),36);
 for(let i=0;i<36;i++){
   const k=i*pi/18;dummy.position.set(.892*cos(k),.892*sin(k),0);
   dummy.rotation.set(.4*cos(k*3),.15,k+.56);dummy.scale.set(i%3?.094:.156,.047,.029);dummy.updateMatrix();
   seeds.setMatrixAt(i,dummy.matrix);seeds.setColorAt(i,new T.Color([0xff8c49,0xf7de70,0x6edc9a][i%3]))
 }
 gate.add(seeds);
 function showGates(t){
   const p=trial.current(),q=SKY_GATES[trial.race.index+1];
   gate.visible=!!p;nextGate.visible=!!(p&&q);
   if(!p)return;
   const show=(obj,where)=>{obj.position.fromArray(where);obj.rotation.order='YXZ';
     obj.rotation.y=Math.atan2(a.x-where[0],a.z-where[2]);obj.rotation.z=t*.24};
   show(gate,p);if(q)show(nextGate,q)
 }
 let grow=story.s.step===4?1:0;
 function meadow(t,dt,active){
   const stage=story.s.step,p=BLOOM_PATH[stage];
   grow+=(Number(stage===4)-grow)*(1-Math.exp(-3*dt));
   home.root.scale.setScalar(stage<2?.1:stage===4?.88+.12*grow:.88);
   home.bloom.scale.setScalar(stage<2?.04:.16+.84*grow);
   home.second.scale.setScalar(stage<2?.03:.075+.56*grow);
   home.bloom.rotation.y=.6+.066*sin(t*.88);north.bloom.rotation.y=-.22+.052*sin(t*.88+2);
   load.visible=stage===1;basket.visible=stage===3;
   small.visible=stage<2;nut.visible=stage===0;
   nut.rotation.z=.31+.066*sin(t*3);
   const target=p||dirt;
   const level=p&&p.kind==='ant'?terrain(target.x,target.z)+.14:physics.flowerY(target)+.18;
   beacon.visible=!!p&&active;
   beacon.position.set(target.x,level+.044*sin(t*3),target.z);
   dust.visible=active&&stage>=2;
   if(active)for(let j=0;j<spots.count;j++){
     const f=(j*.618+t*.34)%1,r=.25+.14*sin(j*7+f);
     spots.setXYZ(j,target.x+r*cos(j+t*.66),level+f*.59,target.z+r*sin(j+t*.66))
   }
   spots.needsUpdate=true
 }
 function draw(t,dt,hero,parts,active){
   meadow(t,dt,active);
   showGates(t);
   if(gate.visible)beacon.visible=dust.visible=false;
   saddle.visible=active&&a.kind==='ant'&&!!roster.rider;
   sling.visible=active&&a.kind==='fly'&&!!roster.rider;
   tether.visible=hook.visible=sling.visible;shadow.visible=saddle.visible;
   if(saddle.visible||sling.visible)roster.place(a,story.s.amber);
   worker(saddle.visible?roster.rider:null,a);
   if(saddle.visible){
     saddle.position.set(a.x,a.y+.006+.005*sin(a.phase*2),a.z);
     saddle.rotation.set(-a.grade,pi-a.yaw,0,'YXZ');
     shadow.position.set(a.x,a.y+.023,a.z);
     shadow.rotation.set(-pi/2-a.grade,pi-a.yaw,0,'YXZ');shadow.scale.set(.233,.473,1)
   }
   if(sling.visible){
     const butterfly=roster.rider.m.root;
     sling.position.copy(butterfly.position);sling.rotation.set(0,pi-a.yaw,a.bank,'YXZ');
     hero.updateMatrixWorld(true);butterfly.updateMatrixWorld(true);
     const grip=tank.worldToLocal(parts['forearm-1'].localToWorld(new V(-.002,parts.suit.position.y>.42?-.181:-.119,.007)));
     const anchor=tank.worldToLocal(butterfly.localToWorld(new V(.012,-.011,0)));
     hook.position.copy(grip);hook.position.y+=.014;
     hook.rotation.set(0,pi-a.yaw,-.64);
     const junction=grip.clone().lerp(anchor,.48);junction.x-=.007*sin(t*4);
     segment(tether,0,grip,junction,.0074);segment(tether,1,junction,anchor,.0064);
     tether.instanceMatrix.needsUpdate=true
   }
   syncBlooms()
 }
 draw(0,0,null,null,false);
 return {draw,dye}
}
