// Field encounters are attached to the tank. One indexed surface per moving part.
// All positions are tank space. An isolated PRNG keeps population spawns deterministic.
function fieldAnimals({THREE:T,mode,tank,env,terrain,path,level,width,weather,obstacles,water}) {
 const items=[], forest=mode==='jungle', desert=mode==='desert', lite=window.RangerMesh.helmet[1].length<5000;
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
     tendon(c,r,points){const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p)));let geo=new T.TubeGeometry(curve,lite?5:10,r,lite?5:8);add(geo,c,()=>{});geo.dispose()},
     mesh(parent,mat=dayMat){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();let m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
   }
 }
 // Build a single continuous envelope from measured cross sections, running
 // from the rump to the upper lip. The UV seam is hidden below the belly.
 function skin(root,sections,amphibian){
   const n=lite?26:54,sides=lite?20:40, v=[],uv=[],ix=[];
   const center=new T.CatmullRomCurve3(sections.map(([x,y,r])=>new V(x,y,r)),false,'catmullrom',.42);
   const radii=new T.CatmullRomCurve3(sections.map(([x,y,r,d])=>new V(x,y,d)),false,'catmullrom',.42);
   for(let i=0;i<=n;i++){
     const u=i/n,a=center.getPoint(u),b=radii.getPoint(u);
     for(let j=0;j<=sides;j++){
       const t=j/sides,angle=(t-.5)*Math.PI*2;
       v.push(a.x,a.y+Math.max(.001,a.z)*cos(angle),Math.max(.001,b.z)*sin(angle));
       uv.push(u,t);
       if(j<sides&&i<n){
         const k=i*(sides+1)+j,l=k+sides+1;ix.push(k,k+1,l,l,k+1,l+1)
       }
     }
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
   const cv=document.createElement('canvas'),w=cv.width=lite?256:768,h=cv.height=lite?256:768,draw=cv.getContext('2d');
   let state=34853,random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
   const gradient=draw.createLinearGradient(0,0,0,h);
   for(const [k,c] of (amphibian?[[0,'#c3f3eb'],[.12,'#6cd6eb'],[.24,'#0775d4'],[.36,'#1065ec'],[.5,'#51bfee']]:[[0,'#f9ebcf'],[.14,'#ffe5b4'],[.26,'#f8b64f'],[.39,'#e89225'],[.5,'#ffc852']])){
     gradient.addColorStop(k,c);if(k<.5)gradient.addColorStop(1-k,c)
   }
   draw.fillStyle=gradient;draw.fillRect(0,0,w,h);
   for(let i=0;i<(amphibian?184:290);i++){
     const x=random()*.94+.01,y=.16+random()*.68;
     if(x>.82&&Math.abs(y-.5)>.13)continue;
     const r=(.003+.023*random()**2)*(x>.65?.56:1);
     draw.fillStyle=amphibian?'#07182d':'#572914';draw.beginPath();
     for(let a=0;a<=14;a++){
       const ang=a*Math.PI/7,d=r*(.76+.41*random());
       draw.lineTo(w*(x+cos(ang)*d),h*(y+sin(ang)*d*.8))
     }draw.closePath();draw.fill()
   }
   for(let i=0;i<(lite?3700:20800);i++){
     const x=random()*w,y=random()*h,r=(.00065+random()*.00165)*w;
     draw.fillStyle='rgba(10,22,39,.18)';draw.beginPath();draw.arc(x,y,r,0,6.29);draw.fill();
     draw.fillStyle='rgba(255,249,221,.33)';draw.beginPath();draw.arc(x+.28*r,y-.38*r,r*.68,0,6.29);draw.fill()
   }
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=lite?1:4;
   const mat=new T.MeshStandardMaterial({map,roughness:amphibian?.33:.55,side:T.DoubleSide});
   if(!lite){mat.bumpMap=map;mat.bumpScale=.0024}
   const surface=new T.Mesh(g,mat);surface.castShadow=true;surface.receiveShadow=true;root.add(surface)
 }
 function group(parent){let g=new T.Group();parent.add(g);return g}
 function note(m,name,tip){items.push({m,name,tip})}
 const dark=0x0c1824, gold=0xf4b84b, blue=0x1389ed, ivory=0xf9e4ae;
 function shadow(parent,w,d){
   const g=new T.CircleGeometry(1,28),m=new T.Mesh(g,new T.MeshBasicMaterial({color:0x191307,transparent:true,opacity:.23,depthWrite:false}));
   m.scale.set(w,d,1);m.rotation.x=-Math.PI/2;m.position.y=.012;parent.add(m)
 }
 let frog,throat,school=[],river,bridge,glints,gecko,tails=[],limbs=[],frogHome,geckoHome;
 if(forest){
   river=new T.SplineCurve(path);
   // A fallen log spans a shallow reach. The same endpoints define the walking surface.
   let x=-6.95,z1=-1.65,z2=3.2,y1=terrain(x,z1)+.12,y2=terrain(x,z2)+.12;
   let h=Math.max(y1,y2);
   const log=shape();
   log.tendon(0x754326,.215,[[x,y1,z1],[x,h+.05,.7],[x,y2,z2]]);
   for(let j=0;j<22;j++){
     const a=j*2.39996,off=.2*cos(a),dy=.2*sin(a);
     log.tendon(j%3===0?0x395026:j%2?0x9e683e:0x57391e,.025+rand()*.018,
       [[x+off,y1+dy,z1],[x+off,h+dy+.05,.7],[x+off,y2+dy,z2]])
   }
   log.tendon(0x57391e,.09,[[x,h,.4],[x-.24,h+.27,.62],[x-.58,h+.5,1.03]]);
   log.mesh(tank);
   bridge={x,z1,z2,y1,y2,h};
   const stones=shape();
   for(let j=0;j<(lite?160:420);j++){
      const u=.08+.90*rand(), v=river.getPointAt(u),t=river.getTangentAt(u),k=(rand()<.5?1:-1)*width(u)*(.82+.32*rand());
      let a=v.x-t.y*k,b=v.y+t.x*k,y=terrain(a,b),r=.026+rand()**2*.12;
      stones.oval([0x8c806c,0x637449,0x624f3a,0x937f5d][j%4],a,y,b,r*1.4,r*.79,r,rand()*.6,false)
   }
   stones.mesh(tank);
   frog=group(tank);frogHome=new V(-5.18,0,2.63);
   const f=shape();
   skin(frog,[[-.39,.135,0,0],[-.34,.155,.088,.1],[-.22,.18,.143,.163],[-.06,.2,.154,.18],[.055,.228,.153,.173],[.164,.25,.142,.19],[.269,.248,.108,.16],[.349,.237,.072,.093],[.394,.229,.025,.043],[.396,.228,0,0]],true);
   for(const s of [-1,1]){
     f.oval(0x1c76ec,.183,.326,s*.123,.094,.086,.081);


     f.oval(blue,-.216,.146,s*.17,.215,.103,.087,.46);
     f.tendon(0x1067ad,.048,[[-.09,.186,s*.194],[-.37,.067,s*.237],[-.177,.044,s*.266]]);
     f.tendon(blue,.041,[[.125,.206,s*.147],[.08,.113,s*.205],[.196,.051,s*.248]]);
     for(const x of [-.15,.22])for(let i=-1;i<=1;i++){
       const xx=x+.11+i*.05,zz=s*(.33-.053*i);
       f.tendon(0x1983d9,.01,[[x-.042,.043,s*.25],[x+.045,.02,s*.288],[xx,.015,zz]]);
       f.oval(0x20a8dd,xx,.018,zz,.024,.012,.02,0,false)
     }
     f.tendon(dark,.005,[[.396,.219,0],[.351,.22,s*.092],[.272,.207,s*.149],[.2,.211,s*.179]]);
   }
   for(const side of [-1,1]) {
     f.oval(0x214367,.32,.287,side*.079,.014,.011,.009);
     f.oval(0x5d824f,.213,.345,side*.164,.064,.059,.045);
     f.oval(0x101b21,.224,.352,side*.172,.053,.046,.044);
     f.oval(0xaff8ff,.24,.372,side*.213,.011,.01,.006);
     for(let j=0;j<32;j++){
       const b=rand()*2-1,d=rand()*1.9-.95,r=Math.sqrt(Math.max(0,1-b*b-d*d));
       if(!r)continue;
       f.oval(dark,-.216+.193*b-.046*d,.146+.095*b+.092*d,side*(.17+.086*r),.013,.012,.009,0,false)
     }
   }
   f.mesh(frog);frog.scale.setScalar(1.52);
   const g=shape();g.oval(0x81dbea,0,0,0,.102,.072,.116);throat=g.mesh(frog);throat.position.set(.22,.158,0);
   shadow(frog,.35,.19);
   note(frog,'蓝色箭毒蛙','留意下颌的起伏。喷淋时，它会沿着河岸跳动。')
   const size=lite?10:21;
   const fish=shape();
   fish.oval(0x6a9f8a,0,0,0,.28,.078,.051);
   fish.oval(0xd6e5d0,.043,-.023,0,.225,.064,.047);
   fish.oval(0xf74329,-.147,-.02,0,.137,.049,.047);
   fish.oval(0x80bdc0,-.076,.082,0,.084,.04,.006,-.35);
   for(const s of [-1,1]){
     fish.oval(0x1ceffa,-.009,.011,s*.043,.225,.019,.012);
     fish.oval(gold,.188,.012,s*.041,.023,.024,.01);
     fish.oval(dark,.19,.012,s*.05,.016,.016,.008)
   }
   const fin=shape();
   for(const s of [-1,1])fin.oval(0xf99063,-.057,s*.032,0,.09,.034,.007,-s*.56);
   const template=group(tank), shimmering=dayMat.clone();shimmering.metalness=.24;shimmering.roughness=.24;
   fish.mesh(template,shimmering);let tail=fin.mesh(template);tail.position.x=-.228;
   for(let j=0;j<size;j++){
      const m=j===0?template:template.clone();if(j)tank.add(m);
      m.scale.setScalar(.76+rand()*.31);school.push(m);note(m,'霓虹灯鱼','水泵启动时，鱼群会逆流游动。潜到水线下观察它们的蓝色侧带。')
   }
   const p=new T.BufferGeometry();p.setAttribute('position',new T.BufferAttribute(new Float32Array(3*(lite?54:124)),3));
   glints=new T.Points(p,new T.PointsMaterial({color:0xdeffff,transparent:true,opacity:.61,size:.031,depthWrite:false}));glints.frustumCulled=false;tank.add(glints)
 }
 if(desert){
   gecko=group(tank);geckoHome=new V(-3,0,3);
   const f=shape();
   skin(gecko,[[-.54,.172,0,0],[-.47,.165,.089,.103],[-.31,.17,.144,.176],[-.095,.186,.177,.203],[.14,.185,.175,.2],[.31,.19,.149,.166],[.437,.215,.129,.173],[.551,.23,.159,.218],[.673,.223,.135,.188],[.787,.207,.097,.131],[.861,.194,.059,.072],[.887,.194,0,0]],false);
   for(const s of [-1,1]){
     f.oval(0xe49a37,.59,.306,s*.158,.117,.097,.071);
     f.oval(0xe8c36f,.635,.31,s*.193,.076,.07,.048);
     f.oval(dark,.654,.309,s*.238,.013,.059,.009);
     f.oval(0xffffff,.67,.34,s*.242,.012,.012,.007);
     f.oval(0x502f14,.815,.242,s*.083,.015,.014,.013);
     f.tendon(0x7f511c,.005,[[.872,.184,s*.058],[.763,.182,s*.15],[.579,.17,s*.204]]);
     for(const k of [-1,1]){
       const g=shape();
       g.tendon(gold,.063,[[0,0,0],[-k*.127,-.03,s*.146],[.01,-.15,s*.244]]);
       for(let j=-2;j<=2;j++)g.tendon(ivory,.013,[[0,-.15,s*.244],[.076,-.162,s*(.245+.026*j)],[.135-.021*Math.abs(j),-.162,s*(.247+.046*j)]]);
       const m=g.mesh(gecko);m.position.set(k*.315,.176,.13*s);limbs.push([m,s*k]);
     }
   }
   f.mesh(gecko);shadow(gecko,.74,.24);
   let parent=gecko;
   for(let j=0;j<9;j++){
    const t=shape(),r=.045+.093*sin(Math.PI*(j+1)/10);
    t.oval(j%3===1?0x643622:0xe7bd76,-.061,0,0,.092,r*.79,r);
    parent=t.mesh(parent);parent.position.set(j?-.1:-.44,j?-.009:.156,0);tails.push(parent)
   }
   gecko.scale.setScalar(1.34);
   note(gecko,'豹纹守宫','白天观察它的呼吸和尾巴。入夜后，它在沙丘边的巡游范围更大。')
 }
 let time=0;
 function tick(delta,observer){
  time+=delta;
  if(forest){
    const v=(env.pump?1:.23),rain=weather.intensity,hop=Math.max(0,sin(time*1.4))*rain;
    const fx=frogHome.x+.32*sin(time*.52)*rain;
    frog.position.set(fx,terrain(fx,frogHome.z)+.02+hop*.29,frogHome.z);
    frog.rotation.set(0,-.72+.24*sin(.83*time),.08*hop);
    throat.scale.y=1+.22*sin(5*time)+rain*.19;
    for(let i=0;i<school.length;i++){
     let f=school[i],p=i*2.4,base=i%3===0?.285:i%3===1?.59:.804;
     const u=base+.061*sin(.45*time+p)+.031*sin(.6*time+p*1.3),q=river.getPointAt(u),dir=river.getTangentAt(u),offset=.46*sin(i*1.73+.73*time);
     let x=q.x-dir.y*offset,z=q.y+dir.x*offset;
     let y=Math.max(terrain(x,z)+.15,level(u)-.27-.11*cos(p+time));
     f.position.set(x,y,z);f.visible=y<level(u)-.071;
     f.rotation.y=Math.atan2(dir.y,-dir.x)+.11*sin(time*7+p);
     f.children[1].rotation.y=.6*sin(time*(6+v*5)+i)
    }
    const a=glints.geometry.attributes.position;
    for(let j=0;j<a.count;j++){
      const u=(j*.618+flowClock)%1,d=river.getPointAt(u);
      a.setXYZ(j,d.x+.39*sin(j*45),level(u)+.027+.013*sin(j+time*3),d.y+.44*cos(j*83))
    }
    flowClock+=v*.018*delta;a.needsUpdate=true
   }else{
    const speed=.38+.34*(1-env.daylight),t=time*.43, k=.36+(1-env.daylight)*.74;
    let x=geckoHome.x+sin(t)*k,z=geckoHome.z+.29*cos(t);
    gecko.position.set(x,terrain(x,z)+.044,z);
    gecko.rotation.set(0,-.43+.37*cos(t),Math.atan2(terrain(x+.32,z)-terrain(x-.32,z),.64)*.8);
    gecko.scale.y=1.34+.036*sin(time*3.7);
    for(const [m,i] of limbs)m.rotation.y=i*.33*sin(time*5.2)*Math.abs(cos(t));
    tails.forEach((m,i)=>m.rotation.y=.098*sin(time*1.95-i*.5)+.045)
   }
 }
 let flowClock=0;
 return {items,tick,bridge}
}
