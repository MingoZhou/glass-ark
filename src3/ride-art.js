// Four individually hinged membranes, drawn in wing coordinates. Forewings
// have a swept leading edge, hindwings have scallops and paired eyespots.
function silkWing(T,back,amber,lite){
 const canvas=document.createElement('canvas'),n=lite?384:768;
 canvas.width=canvas.height=n;
 const c=canvas.getContext('2d');
 c.scale(n/600,n/600);
 const mask=new Path2D(back?
 'M8 48 Q149 6 405 32 C563 33 563 145 511 204 Q527 253 484 277 Q496 329 446 353 Q451 410 382 422 Q375 490 307 468 Q239 531 194 485 Q162 528 127 541 Q121 496 120 449 Q66 443 71 388 Q33 343 45 283 Q4 199 8 48Z':
 'M8 518 Q118 172 289 97 C408 42 553 5 577 41 Q601 92 548 179 Q557 231 515 276 Q514 333 453 364 Q432 419 358 426 Q317 495 223 482 Q155 540 8 518Z');
 c.save();c.clip(mask);
 const g=c.createLinearGradient(38,back?85:518,478,back?395:96);
 const palette=amber?['#502030','#c73922','#ffb528','#f0651b','#7e2820']:['#252453','#5054cb','#12aee8','#39e3ef','#2051ae'];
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

function rideArt(ctx,story,physics,trial){
 const {THREE:T,tank,terrain,env}=ctx,{a}=physics;
 const lite=window.RangerMesh.helmet[1].length<6500;
 const V=T.Vector3,pi=Math.PI,sin=Math.sin,cos=Math.cos;
 const group=(parent)=>{const g=new T.Group();parent.add(g);return g};
 const ant=group(tank),butterfly=group(tank);
 ant.visible=butterfly.visible=false;
 const shell=new T.MeshStandardMaterial({vertexColors:true,roughness:.395,metalness:.12});
 function model(name,parent,x=0,y=0,z=0){
   const [verts,idx,colors]=window.TrailInsects[name],geo=new T.BufferGeometry();
   const rgb=[],col=new T.Color();
   for(let i=0;i<colors.length;i+=2){
     col.setHex(colors[i+1]);for(let j=0;j<colors[i];j++)rgb.push(col.r,col.g,col.b)
   }
   geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   geo.setAttribute('position',new T.Float32BufferAttribute(verts.map((v,i)=>v/10000-[x,y,z][i%3]),3));
   geo.setIndex(idx);geo.computeVertexNormals();
   const m=new T.Mesh(geo,shell);m.castShadow=m.receiveShadow=true;
   parent.add(m);m.position.set(x,y,z);return m
 }
 model('ant',ant);const nod=group(ant);nod.position.set(0,.22,.204);
 const head=group(nod);head.position.set(0,-.22,-.204);model('antHead',head);
 const feelers=[-1,1].map(s=>model('whisker'+s,head,s*.067,.326,.419));
 model('morpho',butterfly);
 const wings=[];
 for(const back of [true,false]){
   const material=new T.MeshStandardMaterial({side:T.DoubleSide,alphaTest:.43,roughness:.36,metalness:.13,emissiveIntensity:.21,emissive:0xffffff});
   const maps=[silkWing(T,back,false,lite),null];
   for(const sign of [-1,1]){
     const hinge=group(butterfly);hinge.position.set(.029*sign,back?.012:.038,back?-.015:.076);
     const w=back?.614:.793,l=back?.58:.593,geo=new T.PlaneGeometry(w,l,lite?8:18,lite?7:15);
     const pos=geo.attributes.position;
     for(let i=0;i<pos.count;i++){
       const x=pos.getX(i)+w/2,z=pos.getY(i)+(back?-l*.411:l*.344);
       pos.setXYZ(i,sign*x,.054*sin(x*pi/w)-.09*x*x-.18*z*z,z)
     }
     geo.computeVertexNormals();
     const m=new T.Mesh(geo,material);m.castShadow=true;hinge.add(m);
     wings.push({hinge,sign,back,maps,material})
   }
 }
 let tint=-1;
 function dye(){
   const k=Number(story.s.amber);
   if(k===tint)return;
   tint=k;
   for(const w of wings){
     if(!w.maps[k])w.maps[k]=silkWing(T,w.back,true,lite);
     w.material.map=w.material.emissiveMap=w.maps[k];w.material.needsUpdate=true
   }
 }
 dye();
 // A three-link leg with a planted terminal claw and a raised knee. All
 // 24 segments share a single draw call. Move opposite tripods out of phase.
 const legMat=new T.MeshStandardMaterial({roughness:.44,metalness:.08});
 const legs=new T.InstancedMesh(new T.CylinderGeometry(.67,1,1,lite?6:10),legMat,24);
 legs.frustumCulled=false;legs.castShadow=true;ant.add(legs);
 const joints=new T.InstancedMesh(new T.SphereGeometry(1,8,6),legMat,18);
 joints.frustumCulled=false;ant.add(joints);
 const dummy=new T.Object3D(),up=new V(0,1,0);
 function segment(m,i,p,q,r){
   const d=q.clone().sub(p);dummy.position.copy(p).lerp(q,.5);
   dummy.scale.set(r,d.length()+.003,r);dummy.quaternion.setFromUnitVectors(up,d.normalize());
   dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)
 }
 for(let i=0;i<24;i++)legs.setColorAt(i,new T.Color([0x883621,0x69211a,0x351922,0x241622][i%4]));
 for(let i=0;i<18;i++)joints.setColorAt(i,new T.Color([0x49191a,0xba5727,0x37151b][i%3]));
 function gait(t){
   ant.updateMatrixWorld(true);
   for(let i=0;i<6;i++){
     const sign=i<3?-1:1,j=i%3,off=1-j,angle=a.phase+(i%2)*pi;
     const k=Math.min(1,a.pace*.83),stride=Math.sin(angle)*k*.139,lift=Math.max(0,cos(angle))*.122*k;
     const p=new V(.092*sign,.175,.122*off);
     const q=new V(.176*sign,.215,.195*off+stride*.31);
     const knee=new V((.267+.034*(1-Math.abs(off)))*sign,.238+lift*.52,.245*off+stride*.58);
     const toe=new V((.328+.061*(1-Math.abs(off)))*sign,0,.335*off+stride);
     const world=tank.worldToLocal(ant.localToWorld(toe.clone()));
     world.y=terrain(world.x,world.z)+.013+lift;
     toe.y=Math.max(-.13,Math.min(.19,ant.worldToLocal(tank.localToWorld(world)).y));
     const ankle=toe.clone().add(new V(-.033*sign,.026,-.041));
     const pts=[p,q,knee,ankle,toe];
     for(let j=0;j<4;j++)segment(legs,4*i+j,pts[j],pts[j+1],[.033,.027,.018,.012][j]);
     for(let j=0;j<3;j++){
       dummy.position.copy(pts[j+1]);dummy.scale.setScalar([.029,.022,.012][j]);dummy.updateMatrix();
       joints.setMatrixAt(3*i+j,dummy.matrix)
     }
   }
   legs.instanceMatrix.needsUpdate=joints.instanceMatrix.needsUpdate=true;
   nod.rotation.x=.044*sin(t*3.9)+.025*sin(a.phase*2);
   feelers.forEach((m,i)=>{m.rotation.x=.166*sin(t*3+i);m.rotation.y=.18*cos(t*4.1+i*2)})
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
 const nut=seed(decor),load=seed(ant);
 load.position.set(0,.421,-.368);load.scale.setScalar(.76);load.rotation.z=1.12;
 const small=seed(decor);
 function flower(p,petal){
   const root=group(decor),bloom=group(root),g=terrain(p.x,p.z),h=physics.flowerY(p)-g;
   root.position.set(p.x,g,p.z);bloom.position.y=h;
   const stem=oval(root,0x447731,0,h*.46,0,.035,h*.56,.035);
   for(let i=0;i<4;i++){
     const q=i*2.4;
     const leaf=oval(root,0x619433,.16*sin(q),h*.19+i*.089,.16*cos(q),.111,.027,.271);
     leaf.rotation.order='YXZ';leaf.rotation.y=q;leaf.rotation.x=-.41
   }
   const petals=[];
   for(let i=0;i<16;i++){
     const q=i*pi/8,inner=i%2;
     const l=oval(bloom,inner?0xffbe79:petal,.181*sin(q),inner?.061:.017,.181*cos(q),.105,.044,inner?.208:.262);
     l.rotation.order='YXZ';l.rotation.y=q;l.rotation.x=inner?-.31:-.07;petals.push(l)
   }
   oval(bloom,0xff9d21,0,.119,0,.139,.086,.139,true);
   for(let i=0;i<11;i++)oval(bloom,0xffdb52,.107*sin(.571*i),.181,.107*cos(.571*i),.022,.026,.022,true);
   return {root,bloom,petals,stem}
 }
 const home=flower(BLOOM_PATH[1],0xf55e62),north=flower(BLOOM_PATH[2],0xee6a9c);
 const dirt=BLOOM_PATH[1],hill=BLOOM_PATH[0];
 nut.position.set(hill.x,terrain(hill.x,hill.z)+.142,hill.z);nut.scale.setScalar(1.44);
 small.position.set(dirt.x,terrain(dirt.x,dirt.z)+.062,dirt.z);
 const moteGeo=new T.BufferGeometry(),spots=new T.BufferAttribute(new Float32Array(42*3),3);
 moteGeo.setAttribute('position',spots);
 const dust=new T.Points(moteGeo,new T.PointsMaterial({color:0xffed98,size:.035,transparent:true,opacity:.89,depthWrite:false}));
 dust.frustumCulled=false;tank.add(dust);
 const beacon=new T.Mesh(new T.TorusGeometry(.237,.009,6,40),new T.MeshBasicMaterial({color:0xffdb76}));
 beacon.rotation.x=pi/2;tank.add(beacon);
 const basket=group(butterfly);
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
   home.root.scale.setScalar(stage<2?.22:stage===4?.82+.46*grow:.82);
   home.bloom.scale.setScalar(stage<2?.1:.41+.59*grow);
   for(const [i,m] of home.petals.entries())m.rotation.x=-1.14+grow*(i%2?.79:1.08);
   home.bloom.rotation.y=.22*sin(t*.88);north.bloom.rotation.y=.23*sin(t*.88+2);
   load.visible=stage===1;basket.visible=stage===3;
   small.visible=stage<2;nut.visible=stage===0;
   nut.rotation.z=.31+.066*sin(t*3);
   const target=p||dirt;
   const level=p&&p.kind==='ant'?terrain(target.x,target.z)+.14:physics.flowerY(target)+.18;
   beacon.visible=!!p&&active;
   beacon.position.set(target.x,level+.044*sin(t*3),target.z);
   dust.visible=active;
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
   ant.visible=active&&a.kind==='ant';butterfly.visible=active&&a.kind==='fly';
   tether.visible=hook.visible=butterfly.visible;shadow.visible=ant.visible;
   if(ant.visible){
     ant.position.set(a.x,a.y+.006+.008*sin(a.phase*2),a.z);
     ant.rotation.set(-a.grade,pi-a.yaw,a.bank*.14,'YXZ');
     gait(t);shadow.position.set(a.x,a.y+.023,a.z);
     shadow.rotation.set(-pi/2-a.grade,pi-a.yaw,0,'YXZ');shadow.scale.set(.233,.473,1)
   }
   if(butterfly.visible){
     dye();
     butterfly.position.set(a.x+.057*cos(a.yaw),a.y+.638+.028*sin(a.phase),a.z+.057*sin(a.yaw));
     butterfly.rotation.set(.061*cos(a.phase),pi-a.yaw,a.bank,'YXZ');
     for(const w of wings){
       w.hinge.rotation.z=w.sign*(.183+.693*sin(a.phase+(w.back?-.426:0)));
       w.hinge.rotation.x=.08*sin(a.phase+.3);w.hinge.rotation.y=w.sign*.08*cos(a.phase)
     }
     hero.updateMatrixWorld(true);butterfly.updateMatrixWorld(true);
     const grip=tank.worldToLocal(parts['forearm-1'].localToWorld(new V(-.002,-.119,.007)));
     const anchor=tank.worldToLocal(butterfly.localToWorld(new V(0,-.091,.022)));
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
