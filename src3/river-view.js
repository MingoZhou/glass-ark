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
 stream37(T,tank,river,terrain,level,width,time,sun,current,lite);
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

// A single two-sided river surface. Arc-length UVs drive the current through
// bends. Sample the actual bank at build time, including in low quality mode.
function stream37(T,tank,curve,terrain,level,width,time,sun,current,lite){
 const v=[],ix=[],uv=[],dd=[],n=lite?152:256,m=lite?10:18;
 for(let j=0;j<=n;j++){
   const u=j/n,p=curve.getPointAt(u),t=curve.getTangentAt(u),h=level(u);
   for(let k=0;k<=m;k++){
     const d=width(u)*(2*k/m-1)*1.027,x=p.x-d*t.y,z=p.y+d*t.x;
     v.push(x,h+.004,z);uv.push(d,u*curve.getLength());dd.push(Math.max(0,h-terrain(x,z)));
     if(j<n&&k<m){const r=j*(m+1)+k;ix.push(r,r+1,r+m+1,r+1,r+m+2,r+m+1)}
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('bed',new T.Float32BufferAttribute(dd,1));geo.setIndex(ix);
 const water=new T.ShaderMaterial({
   uniforms:{t:time,day:sun,flow:current},side:T.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:`attribute float bed;
    varying vec3 viewRay; varying vec2 st; varying float depth37;
    uniform float t,flow;
    void main(){
     st=uv;depth37=bed;vec3 p=position;
     float f=t*(.41+.59*flow);
     p.y+=smoothstep(.0,.18,bed)*(.009*sin(st.y*7.3-f*2.6+2.*st.x)+.004*cos(st.y*12.-f*3.27-5.*st.x));
     viewRay=cameraPosition-(modelMatrix*vec4(p,1.)).xyz;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`varying vec3 viewRay;varying vec2 st;varying float depth37;
    uniform float day,t,flow;
    void main(){
      float f=t*(.41+.59*flow);vec2 p=st;
      float a=7.3*p.y-f*2.6+2.*p.x+.71*sin(p.x*3.1-f);
      float b=12.*p.y-f*3.27-5.*p.x+.67*cos(.92*a);
      float c=27.*p.y-f*4.3+16.*p.x+1.4*sin(p.x*7.-f)+.91*sin(b);
      float d=38.*p.y-f*6.6-23.*p.x+sin(a)*2.;
      vec2 wave=vec2(.078*cos(a)+.047*sin(b)+.028*cos(c),.04*sin(a)-.062*cos(b)+.023*sin(d));
      vec3 v=normalize(viewRay),n=normalize(vec3(wave.x,1.,wave.y)),r=reflect(-v,n);
      float fresnel=pow(1.-abs(dot(v,n)),3.7);
      float deep=1.-exp(-depth37*2.2),edge=smoothstep(.0,.11,depth37);
      float glint=pow(max(0.,dot(r,normalize(vec3(-.63,.59,.52)))),180.);
      float luma=.31+.69*day;
      if(v.y>0.){
        float sky=smoothstep(.16,.75,r.y+.18*sin(r.x*16.+r.z*13.)+.07*cos(r.x*51.));
        vec3 refl=mix(vec3(.09,.24,.17),vec3(.69,.87,.89),sky);
        vec3 water=mix(vec3(.38,.53,.37),vec3(.024,.32,.33),deep);
        vec3 color=mix(water,refl,.22+.62*fresnel)+glint*vec3(1.,.93,.68);
        float edgeLight=.05*(.5+.5*sin(b))*(1.-smoothstep(.02,.23,depth37));
        gl_FragColor=vec4(luma*(color+edgeLight),edge*min(.93,.15+.28*deep+.42*fresnel+glint*.7));
      }else{
        float window37=smoothstep(.52,.78,abs(dot(v,n)));
        vec3 pool=mix(vec3(.033,.205,.204),vec3(.42,.8,.72),window37);
        pool+=vec3(.18,.24,.21)*(.45*cos(a)+.3*sin(b)+.09*cos(c));
        gl_FragColor=vec4(pool*luma,.88-.55*window37);
      }
    }`
 });
 const mesh=new T.Mesh(geo,water);mesh.renderOrder=2;tank.add(mesh)
}
