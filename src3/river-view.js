// Adapt the saved populations to the existing river spline. The same mapping is
// used for hunting, observation, the nursery camera and the rendered animals.
function riverMap(river,water,swim){
 const len=river.getLength(),knots=RIVER_SITES.map(center=>
   Array.from({length:121},(_,k)=>{
     const u=center+(k-60)*.05/len,q=river.getPointAt(u),t=river.getTangentAt(u);
     return {x:q.x,z:q.y,a:Math.atan2(t.y,t.x)}
   }));
 function bank(i,x,z){
   const f=Math.min(119.999,Math.max(0,60+20*x)),j=Math.floor(f),k=f-j;
   const p=knots[i][j],q=knots[i][j+1],a=p.a+Math.atan2(Math.sin(q.a-p.a),Math.cos(q.a-p.a))*k;
   return {x:p.x+(q.x-p.x)*k-z*Math.sin(a),z:p.z+(q.z-p.z)*k+z*Math.cos(a),a}
 }
 function place(i,b,scale){
   const {x,z,a}=bank(i,b.x,b.z),theta=a+b.angle;
   if(!swim.capsule(x,z,Math.cos(theta),Math.sin(theta),scale))return null;
   return {x,z,y:swim.fit(water(x,z)-b.d),theta};
 }
 return {bank,place}
}

function riverView({T,river,env,tank,shape,lite,water,terrain,swim,weather,ledger,items,level,width,rand,report}){
 const {bank,place}=riverMap(river,water,swim);
 const life=riverLife({env,weather,ledger,lite,place,report});
 const {s,status,nestSites}=life;
 const {cos,sin,PI}=Math;
 const spawn=tetraModel(T,lite,shape),predator=tetraModel(T,lite,shape,true);
 function subject(m,name,tip){
   m.visible=false;tank.add(m);
   const item={m,name,tip};items.push(item);return item;
 }
 // One batch per material for the river bed, with blades swaying from the root.
 const time={value:0},sun={value:1},current={value:1};
 const pos=[],color=[],index=[],flex=[],veins=[];
 function blade(x,y,z,height,w,angle,lean,shade){
   const n=lite?5:8,offset=pos.length/3,c=new T.Color(shade);
   const twist=rand()*1.36-.68;
   for(let k=0;k<=n;k++){
     const t=k/n,v=angle+twist*t,r=w*(.018+Math.pow(sin(t*PI),.74));
     const u=lean*t*t+.031*sin(6*t);
     for(let side=-1;side<=1;side++){
       const mid=side===0?.17*r:0;
       pos.push(x+cos(angle)*u+side*r*sin(v)+mid*cos(v),y+height*t,z+sin(angle)*u-side*r*cos(v)+mid*sin(v));
       const f=(.20+.58*t)*(side===0?1.25:side===1?.81:1);
       color.push(c.r*f,c.g*f,c.b*f);
       flex.push(.081*t*t*height);veins.push(side,t);
       if(k<n&&side<1){
         const p=offset+k*3+side+1;index.push(p,p+3,p+1,p+1,p+3,p+4);
       }
     }
   }
 }
 function rosette(x,z,h,n,palette){
   const b=terrain(x,z),available=water(x,z)-b;
   if(available<.14)return;
   for(let j=0;j<n;j++){
     const a=j*2.4+sin(x),k=(j+.5)/n;
     const high=Math.min(available-.055,h*(.38+.62*k)*(.74+.41*rand()));
     blade(x,b-.025,z,high,(.017+rand()*.037)*(1.18-.43*k),a,(.12+.27*(1-k))*Math.min(1,h*2),palette[j%palette.length]);
   }
 }
 const reeds=[0x92d653,0x4fbd6d,0x3a955c,0xc7ec65],ferns=[0x44c195,0x24867c,0x8cdb70],rust=[0xe77135,0xe8973d,0x93463b];
 for(let n=0;n<(lite?110:202);n++){
   const u=.151+rand()*.682,p=river.getPointAt(u),t=river.getTangentAt(u);
   const d=(n%2?-1:1)*width(u)*(.50+rand()*.31);
   if(Math.abs(u-.66)<.035&&d<0)continue;
   if(Math.abs(u-.665)<.012&&d>0)continue;
   rosette(p.x-t.y*d,p.y+t.x*d,.34+rand()*.74,lite?6:10,n%6===0?rust:n%3===0?ferns:reeds)
 }
 for(let i=0;i<3;i++){
   for(let n=0;n<16;n++){
     const d=n*2.4;
     const p=bank(i,RIVER_NEST.x+.54*cos(d),.61+.11*sin(d));
     rosette(p.x,p.z,Math.abs(cos(d))<.65?.218:n%3?.54:.74,lite?5:8,n%5===1?rust:reeds)
   }
   // Lower, spreading leaves form a shelf immediately below the eggs.
   const bed=bank(i,RIVER_NEST.x,RIVER_NEST.z);
   const y=terrain(bed.x,bed.z),h=water(bed.x,bed.z)-y-RIVER_NEST.d;
   if(h>.075)for(let n=0;n<9;n++)blade(bed.x,y-.009,bed.z,h-.03,.048,n*2.4,.065+rand()*.075,ferns[n%3]);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(color,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(veins,2));
 g.setAttribute('sway',new T.Float32BufferAttribute(flex,1));g.setIndex(index);g.computeVertexNormals();
 const foliage=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82});
 foliage.onBeforeCompile=shader=>{
   shader.uniforms.arkTime=time;shader.uniforms.arkFlow=current;
   shader.fragmentShader='varying vec2 leaf;\n'+shader.fragmentShader.replace('#include <color_fragment>',
    '#include <color_fragment>\nfloat v=abs(leaf.x);float stripe=sin(88.*leaf.y-8.*v); diffuseColor.rgb*=(.80+.12*stripe+.33*exp(-v*28.)+.085*sin(v*39.));');
   shader.vertexShader='varying vec2 leaf;attribute float sway;uniform float arkTime,arkFlow;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\nleaf=uv;transformed.x-=sway*arkFlow*(.7+sin(arkTime*2.2+position.z*3.+position.x));')
 };
 const leaves=new T.Mesh(g,foliage);leaves.receiveShadow=true;tank.add(leaves);
 // Render a clear, lightly tinted surface viewed from a canoe and a
 // denser rippling underside when diving. Caustics follow the bed.
 function ribbon(floor){
   const v=[],ix=[],uv=[],n=lite?130:215,m=floor?(lite?10:16):2;
   for(let j=0;j<=n;j++){
     const u=.103+j*.81/n,t=river.getTangentAt(u),p=river.getPointAt(u);
     for(let k=0;k<=m;k++){
       const d=width(u)*(k/m*2-1)*(floor?.85:1.01),x=p.x-t.y*d,z=p.y+t.x*d;
       v.push(x,floor?terrain(x,z)+.013:level(u)-.018,z);uv.push(x,z);
       if(j<n&&k<m){
         const b=j*(m+1)+k;ix.push(b,b+m+1,b+1,b+1,b+m+1,b+m+2)
       }
     }
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);
   const mat=new T.ShaderMaterial({
    uniforms:{t:time,day:sun},transparent:true,depthWrite:false,
    blending:floor?T.AdditiveBlending:T.NormalBlending,side:T.DoubleSide,
    vertexShader:'varying vec2 q; varying float dist;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);dist=length(p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader:`uniform float t,day;varying vec2 q;varying float dist;
     void main(){
      vec2 p=q*vec2(7.,9.);float k=t*.57;
      p+=.7*vec2(sin(p.y*.82+k)+cos(p.x*.63-k),cos(p.x*.75+k)+sin(p.y*.93-k));
      float w=sin(p.x+k)+cos(p.y+sin(p.x*.7-k))+sin((p.y+p.x)*1.22-k);
      float edge=pow(max(0.,1.-abs(w)*.81),4.);
      float light=clamp(.5+.19*w,0.,1.);
      float al=(1.-smoothstep(2.,8.,dist))*day;
      `+(floor?
       'gl_FragColor=vec4(.62,1.,.68,al*(.16*edge+.053*light));':
       'if(gl_FrontFacing)gl_FragColor=vec4(mix(vec3(.04,.33,.35),vec3(.60,.98,.81),light*.8+.2*edge)*(.56+.44*day),.90);else gl_FragColor=vec4(mix(vec3(.035,.47,.51),vec3(.77,1.,.89),edge*.54+.17*light)*(.50+.50*day),.38+.17*edge);')+'}'
   });
   tank.add(new T.Mesh(geo,mat))
 }
 ribbon(true);ribbon(false);
 const radiant=new T.MeshBasicMaterial({color:0xffac35}),jelly=new T.MeshStandardMaterial({
   color:0xffd775,transparent:true,opacity:.51,roughness:.18,depthWrite:false});
 const bead=new T.SphereGeometry(.042,lite?10:18,lite?7:12);
 const lightDot=new T.MeshBasicMaterial({color:0xfffeed});
 const zooplankton=shape();
 zooplankton.oval(0xffbe53,0,0,0,.013,.024,.011,0,false);
 zooplankton.oval(0x73382b,.007,.013,.005,.006,.006,.006,0,false);
 for(const k of [-1,1])zooplankton.tendon(0xffefb0,.0015,[[0,.014,0],[.012,.028,.014*k],[.015,.04,.024*k]]);
 const template=zooplankton.mesh(new T.Group(),new T.MeshBasicMaterial({vertexColors:true}));
 const foodBatch=new T.InstancedMesh(template.geometry,template.material,42);
 foodBatch.frustumCulled=false;foodBatch.count=0;tank.add(foodBatch);
 const dot=new T.Object3D();
 const zones=s.pools.map(r=>{
   const eggs=subject(new T.Group(),'霓虹灯鱼卵','浅金色卵粒藏在水草下方。');
   for(let n=0;n<3;n++){
     const root=new T.Group();
     root.position.set(.076*(n-1),.022*(n%2),.04*cos(n*2.92));eggs.m.add(root);
     const shell=new T.Mesh(bead,jelly),center=new T.Mesh(bead,radiant),eye=new T.Mesh(bead,lightDot);
     center.scale.setScalar(.51);eye.scale.setScalar(.145);eye.position.set(.006,.021,.028);
     root.add(shell,center,eye)
   }
   return {eggs,school:Array.from({length:r.limit},()=>subject(spawn(),'霓虹灯鱼','')),
     hunter:subject(predator(),'金眼短鲷','')};
 });
 function draw(delta,observer){
   const eye=observer?{x:observer.x,y:observer.y+.23,z:observer.z}:null;
   life.tick(delta,eye);time.value=s.t+s.acc;sun.value=.17+.83*env.light;current.value=env.pump?1:.3;
   let food=0;
   for(const [i,r] of s.pools.entries()){
     const zone=zones[i];
     function show(item,a,isHunter){
       const m=item.m,p=a&&life.pose(i,a);
       m.visible=!!p;if(!p)return;
       const state=status.get(a.id)||'巡游';
       m.position.set(p.x,p.y,p.z);m.rotation.y=-p.theta;m.scale.setScalar(life.scale(a));
       // Integrate the tail beat to avoid a phase jump when accelerating.
       m.phase=(m.phase??a.id*2.31)+delta*(6+11*a.speed);
       m.flex(m.phase);
       if(isHunter)item.tip=state+' · 会追捕落单的灯鱼，水草能让幼鱼躲开追击。';
       else{
         item.name=life.isFry(a)?'霓虹灯鱼幼鱼':'霓虹灯鱼';
         item.tip='第 '+a.gen+' 代 · '+state+' · 饱食 '+Math.round(a.energy*100)+'%';
       }
     }
     zone.school.forEach((item,k)=>show(item,r.fish[k],false));show(zone.hunter,r.hunter,true);
     const egg=zone.eggs,p=nestSites[i];egg.m.visible=!!(p&&r.nest);
     if(egg.m.visible){
       egg.m.position.set(p.x,p.y,p.z);
       egg.tip='第 '+r.nest.gen+' 代 · 孵化 '+Math.floor(100*r.nest.time/18)+'%';
       egg.m.children.forEach((m,k)=>{m.visible=k<r.nest.count;m.children[1].scale.setScalar(.4+.32*r.nest.time/18)})
     }
     for(const a of r.food){
       const p=life.pose(i,a);if(!p)continue;
       dot.position.set(p.x,p.y,p.z);dot.rotation.set(.22*sin(a.id+s.t*6),p.theta,.44*cos(a.age*3));
       dot.updateMatrix();foodBatch.setMatrixAt(food++,dot.matrix);
     }
   }
   foodBatch.count=food;foodBatch.instanceMatrix.needsUpdate=true;
 }
 function cameraAtNest(){
   const eye=bank(2,-.91,-.245),p=nestSites[2];
   if(!p)return null;
   const y=water(eye.x,eye.z)-.32;
   return {x:eye.x,z:eye.z,y,heading:Math.atan2(p.x-eye.x,eye.z-p.z),pitch:Math.atan2(y-p.y,Math.hypot(p.x-eye.x,p.z-eye.z))};
 }
 draw(0,null);
 // A side view tracks the downstream predator without moving the explorer.
 function watch(){
   const item=zones[2].hunter,m=item.m,h=s.pools[2].hunter;
   if(!m.visible)return null;
   const v=bank(2,h.x-.78,h.z<-.12?.55:-.54);
   const p=m.position;
   const y=Math.min(water(v.x,v.z)-.18,Math.max(terrain(v.x,v.z)+.16,p.y+.055));
   if(y<=terrain(v.x,v.z)+.08)return null;
   return {x:v.x,y,z:v.z,target:p,item,state:status.get(h.id)||'巡游'};
 }
 return {draw,life,cameraAtNest,watch}
}
