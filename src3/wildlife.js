// Field encounters are attached to the tank. One indexed surface per moving part.
// All positions are tank space. An isolated PRNG keeps population spawns deterministic.
function fieldAnimals({THREE:T,mode,tank,env,terrain,path,level,width,weather,obstacles,water,swim,ledger,riverReport,pbr38}) {
 const items=[], forest=mode==='jungle', desert=mode==='desert', lite=window.RangerMesh.helmet[1].length<6500;
 if(!forest&&!desert)return {items,tick(){}};
 let seed=1234567, rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const V=T.Vector3, sin=Math.sin, cos=Math.cos, dayMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.53,side:T.DoubleSide});
 const ball=new T.SphereGeometry(1,lite?10:20,lite?7:14),small=new T.SphereGeometry(1,7,5);
 function shape(){
   const pos=[],col=[],idx=[];
   const add=(geo,c,map)=>{
     let a=geo.attributes.position, off=pos.length/3, vec=new V(),color=new T.Color(c);
     for(let i=0;i<a.count;i++){
       vec.fromBufferAttribute(a,i);map(vec);pos.push(vec.x,vec.y,vec.z);col.push(color.r,color.g,color.b)
     }
     for(let i=0;i<geo.index.count;i++)idx.push(off+geo.index.array[i]);
   };
   return {
     oval(c,x,y,z,w,h,d,r=0,fine=true){add(fine?ball:small,c,v=>{v.set(v.x*w,v.y*h,v.z*d);let a=v.x;v.x=x+a*cos(r)-v.y*sin(r);v.y=y+a*sin(r)+v.y*cos(r);v.z+=z})},
     limb(c,points,radii){
       const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
       const tube=new T.TubeGeometry(curve,lite?10:22,1,lite?8:14);
       const u=tube.attributes.uv;
       let i=0;
       add(tube,c,v=>{
         const t=u.getX(i++),q=t*(radii.length-1),j=Math.min(radii.length-2,Math.floor(q));
         const r=radii[j]+(radii[j+1]-radii[j])*(q-j),center=curve.getPointAt(t);
         v.sub(center).multiplyScalar(r).add(center);
       });tube.dispose();
     },
     tendon(c,r,points){const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p)));let geo=new T.TubeGeometry(curve,lite?5:10,r,lite?5:8);add(geo,c,()=>{});geo.dispose()},
     mesh(parent,mat=dayMat){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();let m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
   }
 }
 let ecosystem,river,bridge,glints;
 if(forest){
   river=new T.SplineCurve(path);
   // A fallen log spans a shallow reach. The same endpoints define the walking surface.
   const x=-6.95,z1=-1.65,z2=3.2,y1=.76,y2=.65,h=.65;
   nurseLog(T,lite,tank,x,z1,z2,y1,y2,h,pbr38);
   bridge={x,z1,z2,y1,y2,h};
   const stones=nurseryMesh(T,lite);
   for(let j=0;j<(lite?160:420);j++){
      const u=.08+.90*rand(), v=river.getPointAt(u),t=river.getTangentAt(u),k=(rand()<.5?1:-1)*width(u)*(.82+.32*rand());
      let a=v.x-t.y*k,b=v.y+t.x*k,y=terrain(a,b),r=.026+rand()**2*.12;
      const angle=rand()*6;
      if(pbr38&&Math.max(Math.abs(terrain(a+r,b)-terrain(a-r,b)),Math.abs(terrain(a,b+r)-terrain(a,b-r)))>r*2.25)continue;
      ledge37(stones,a,y-(pbr38?.35:.12)*r,b,r*1.32,r*.76,r,angle,0x453f33,[0x97846f,0x74835c,0x817969,0xab976c][j%4],true)
   }
   const shore=stones.mesh(tank);pbr38?.project(shore);
   ecosystem=riverView({T,river,env,tank,shape,lite,water,terrain,swim,weather,ledger,items,level,width,rand,report:riverReport});
   const p=new T.BufferGeometry();p.setAttribute('position',new T.BufferAttribute(new Float32Array(3*(lite?54:124)),3));
   const dot=document.createElement('canvas');dot.width=dot.height=32;
   const g2=dot.getContext('2d'),halo=g2.createRadialGradient(16,16,0,16,16,16);
   halo.addColorStop(0,'white');halo.addColorStop(.32,'#e7ffff99');halo.addColorStop(1,'#ffffff00');
   g2.fillStyle=halo;g2.fillRect(0,0,32,32);
   glints=new T.Points(p,new T.PointsMaterial({map:new T.CanvasTexture(dot),color:0xdeffff,transparent:true,opacity:.6,size:.043,depthWrite:false}));glints.frustumCulled=false;tank.add(glints)
 }
 let time=0;
 function tick(delta,observer){
  time+=delta;
  if(forest){
    const v=(env.pump?1:.23);
    ecosystem.draw(delta,observer);
    const a=glints.geometry.attributes.position;
    for(let j=0;j<a.count;j++){
      const u=(j*.618+flowClock)%1,d=river.getPointAt(u);
      a.setXYZ(j,d.x+.39*sin(j*45),level(u)+.027+.013*sin(j+time*3),d.y+.44*cos(j*83))
    }
    flowClock+=v*.018*delta;a.needsUpdate=true
   }
 }
 let flowClock=0;
 return {items,tick,bridge,ecosystem}
}
