// PC near-field material extensions. Preserve existing shadow and tint hooks.
function extend39(mat,id,fn){
 const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.onBeforeCompile=function(s,r){prev.call(this,s,r);fn(s)};
 mat.customProgramCacheKey=()=>key+'|detail39/'+id;mat.needsUpdate=true
}
function dress39({pbr38},mat){
 const maps=pbr38.maps;
 const chart=maps.fieldInk||(maps.fieldInk=fieldPalette39(pbr38.THREE));
 extend39(mat,'suit',s=>{
   s.uniforms.portrait39={value:chart};
   for(const [name,key] of Object.entries({flax39:'rough_linen-Diffuse',leather39:'brown_leather-Diffuse',hideN:'brown_leather-nor_gl',hideR:'brown_leather-Rough'}))s.uniforms[name]={value:maps[key]};
   const iface='varying vec2 head39;varying float flag39;\n';
   s.vertexShader=iface+'attribute vec2 chart39;attribute float region39;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n head39=chart39;flag39=region39;');
   s.fragmentShader=iface+'uniform sampler2D portrait39,flax39,leather39,hideN,hideR;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec2 weft39=vec2(stitchPos.x+.72*stitchPos.z,stitchPos.y-.53*stitchPos.z)*6.3;
      vec2 fiber39=sin(weft39*vec2(833.,747.)+.4*sin(weft39.yx*86.))*(1.-smoothstep(.001,.006,length(fwidth(weft39))));
      bool skin39=abs(flag39-1.)<.1, hide39=abs(flag39-2.)<.1;
      if(skin39){
        vec3 c39=texture2D(portrait39,head39).rgb;
        float front39=smoothstep(-.001,.019,stitchPos.z);
        diffuseColor.rgb=mix(diffuseColor.rgb,pow(max(c39,vec3(0.)),vec3(.87,.92,.91))*vec3(1.,1.015,1.06),front39);
      }else if(flag39>1.5){
        vec3 tex39=hide39?texture2D(leather39,weft39).rgb:texture2D(flax39,weft39).rgb;
        float tone39=dot(tex39,vec3(.28,.59,.13));
        diffuseColor.rgb*=hide39?clamp(.65+tone39*3.4,.65,1.42):clamp(.48+tone39*1.38,.49,1.35);
      }`)
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      if(skin39)reflectedLight.indirectDiffuse+=.19*diffuseColor.rgb*smoothstep(-.012,.016,stitchPos.z);`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      if(skin39)roughnessFactor=.65;
      else if(flag39>1.5)roughnessFactor=hide39?.41+.39*texture2D(hideR,weft39).r:.81+.061*fiber39.x*fiber39.y;`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(flag39>1.5){
        vec2 bump39=hide39?texture2D(hideN,weft39).xy-.5:.17*fiber39;
        normal=normalize(normal+vec3(bump39*(hide39?.36:.51),0.));
      }`)
 })
}
// Local-space IK for the original animal meshes. Bind only on the first
// close approach. Shared distant meshes retain their inexpensive rest pose.
function rig39(T,source,specs,label){
 const V=T.Vector3,geo=source.geometry.clone(),bones=[],legs=[];
 const m=new T.SkinnedMesh(geo,source.material);m.frustumCulled=false;
 m.name=label;m.castShadow=source.castShadow;m.receiveShadow=true;
 for(const [a,b,c,side] of specs){
   const A=new V(...a),B=new V(...b),C=new V(...c),u=B.clone().sub(A),v=C.clone().sub(B);
   const bone=(name,pos,parent)=>{
     const node=new T.Bone();node.name=label+' '+side+' '+name;node.position.copy(pos);
     parent.add(node);bones.push(node);return node
   };
   const upper=bone('proximal',A,m),lower=bone('distal',u,upper),foot=bone('tarsus',v,lower);
   const dir=C.clone().sub(A).normalize();
   const pole=u.clone().addScaledVector(dir,-u.dot(dir)).normalize();
   legs.push({A,B,C,u,v,side,upper,lower,foot,pole,plant:new V(),last:-1})
 }
 const vertex=new V(),pos=geo.attributes.position,weights=[],ids=[];
 for(let i=0;i<pos.count;i++){
   vertex.fromBufferAttribute(pos,i);
   const idx=legs.length===1?0:vertex.z<0?0:1;
   const {A,B,C,u,v}=legs[idx];
   const j=vertex.clone().sub(B).dot(u.clone().normalize().add(v.clone().normalize()).normalize());
   const l=vertex.clone().sub(C).dot(v.clone().normalize());
   const clamp=a=>Math.max(0,Math.min(1,a));
   const distal=clamp(.5+j/.027),toe=clamp(.57+l/.023)*distal;
   ids.push(idx*3,idx*3+1,idx*3+2,0);weights.push(1-distal,distal-toe,toe,0)
 }
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 m.bind(new T.Skeleton(bones));source.parent.add(m);source.parent.remove(source);
 return {mesh:m,legs}
}
function solve39(T,leg,goal,angle=0,spread=0){
 const {A,u,v,pole,upper,lower,foot}=leg;
 const x=u.length(),y=v.length(),axis=goal.clone().sub(A);
 const d=Math.max(Math.abs(x-y)+.001,Math.min(x+y-.0001,axis.length()));
 axis.normalize();
 const h=(d*d+x*x-y*y)/(2*d),b=pole.clone().addScaledVector(axis,-pole.dot(axis));
 if(b.lengthSq()<1e-6)b.set(0,1,0);
 const U=axis.clone().multiplyScalar(h).addScaledVector(b.normalize(),Math.sqrt(Math.max(0,x*x-h*h)));
 const V=axis.multiplyScalar(d).sub(U);
 upper.quaternion.setFromUnitVectors(u.clone().normalize(),U.normalize());
 const q=new T.Quaternion().setFromUnitVectors(v.clone().normalize(),V.normalize());
 lower.quaternion.copy(upper.quaternion).invert().multiply(q);
 foot.quaternion.copy(q).invert();foot.rotateZ(angle);foot.rotateY(spread)
}
// Contact is latched in tank coordinates until the next swing phase. Reset
// contact after a teleport, a long step or switching between LODs.
function stride39(T,leg,terrain,phase,stride,side,lift,dx,dz,scale){
 const mesh=leg.upper.parent,anchor=mesh.parent;
 anchor.updateWorldMatrix(true,false);
 const m=anchor.matrixWorld,inv=m.clone().invert(),base=leg.C.clone().applyMatrix4(m);
 const p=phase/(2*Math.PI),k=p-Math.floor(p);
 const swing=k>.57?(k-.57)/.43:0;
 const t=Math.sin(swing*Math.PI),sign=Math.cos(swing*Math.PI);
 const reach=stride*(swing?-.5*sign:.5-k/.57);
 const ref=leg.C.clone();ref.x+=dx*reach;ref.z+=dz*reach;
 const end=ref.applyMatrix4(m),planted=!swing;
 if(planted&&leg.last===1&&Math.hypot(base.x-leg.plant.x,base.z-leg.plant.z)<scale*(.014+stride*.69)){
   end.x=leg.plant.x;end.z=leg.plant.z
 }else leg.plant.copy(end);
 leg.last=+planted;
 const floor=terrain(end.x,end.z);
 end.y=floor+scale*(.005+t*lift);
 const target=end.applyMatrix4(inv);
 solve39(T,leg,target,t*.16,t*side*.12)
}
function clawGait39(T,t,dt,terrain,camera){
 const o=t.m;
 if(o.far21&&!o.rig39)return false;
 const moving=Math.min(1,t.speed*7.5);
 o.gait39=(o.gait39||0)+dt*Math.min(15,t.speed*81);
 o.rig39=true;
 for(const h of o.legs){
   const s=h.s,i=h.k,r=.137-.009*Math.abs(1-i),w=.039-i*.034;
   if(!h.chain39){
     h.piv.rotation.set(0,0,0);
     const rig=rig39(T,h.piv.children[0],[[[0,0,0],[w,.046,s*r*.49],[w*1.62,-.029,s*r],s]],'Crab walking leg '+i);
     h.chain39=rig.legs[0];
   }
   if(o.far21)continue;
   // Place the pointed dactyl rather than the hinge on the sand.
   const leg=h.chain39,tip=h.tip.clone().sub(leg.C);
   h.piv.updateWorldMatrix(true,false);
   const phase=o.gait39+Math.PI*(i+(s>0?1:0))+.23*i;
   const p=phase/(2*Math.PI),k=p-Math.floor(p),swing=Math.max(0,(k-.59)/.41);
   const lift=Math.sin(Math.PI*swing)*moving;
   const stride=(swing?-.5*Math.cos(Math.PI*swing):.5-k/.59)*.053*moving;
   const goal=h.tip.clone();goal.z+=stride*(t.side||1);goal.x+=lift*.006;
   const M=h.piv.matrixWorld;
   goal.applyMatrix4(M);
   if(!swing&&leg.last===1&&Math.hypot(leg.plant.x-goal.x,leg.plant.z-goal.z)<.022*o.root.scale.x){
     goal.x=leg.plant.x;goal.z=leg.plant.z
   }else leg.plant.copy(goal);
   leg.last=+!swing;goal.y=terrain(goal.x,goal.z)+(.001+.026*lift)*o.root.scale.x;
   solve39(T,leg,goal.applyMatrix4(M.clone().invert()).sub(tip),0,s*.19*lift)
 }
 // Curve the threat response instead of popping the claws to full extension.
 o.raise39=((o.raise39||0)+((t.threat>0?1:0)-(o.raise39||0))*(1-Math.exp(-12*dt)));
 o.claws.forEach((arm,j)=>{
   const f=o.raise39;
   arm.rotation.z=.68*f+.046*Math.sin(2*t.ph+j*1.4);
   arm.rotation.x=(j?1:-1)*(.29*f+.04*Math.sin(2*t.ph));
   arm.getObjectByName('Pincer').rotation.z=.081+.36*f+.082*Math.sin(3*t.ph+1.7*j)
 });
 return true
}
function geckoGait39(T,t,p,terrain,camera){
 if(!p.chain39&&p.piv.position.distanceToSquared(camera.position)>64)return false;
 if(!p.chain39){
   const side=p.s,rig=rig39(T,p.piv.children[0],[[[0,0,0],[p.elbow,-.010,.078*side],[p.wrist,-.068,.10*side],side]],'Gecko '+(p.kind>0?'foreleg':'hindleg'));
   p.chain39=rig.legs[0]
 }
 const leg=p.chain39;
 if(p.piv.position.distanceToSquared(camera.position)>81)return true;
 const phase=t.gph+(p.s*p.kind<0?Math.PI:0);
 stride39(T,leg,terrain,phase,.104*t.move,p.s,.034*t.move,1,.06*p.s,t.scale);
 return true
}
function leap39(T,t,terrain){
 const o=t.m,root=o.root,hop=t.hop,phase=hop?Math.min(1,hop.t):0,swimming=hop?.swim;
 if(o.far21)return;
 if(!o.fore39){
   o.fore39=rig39(T,root.getObjectByName('Forearms'),[-1,1].map(s=>[[.055,.105,.07*s],[.039,.05,.124*s],[.132,.012,.125*s],s]),'Frog forearm');
 }
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const push=swimming?.85*Math.sin(phase*3*Math.PI)**2:smooth(phase/.29)*(1-smooth((phase-.45)/.5));
 const reach=swimming?0:smooth((phase-.32)/.39)*(1-smooth((phase-.81)/.19));
 const load=hop&&!swimming?.018*Math.exp(-((phase-.913)**2)/.004):0;
 root.position.y+=.0024*Math.sin(3.6*t.ph)-load;
 root.updateWorldMatrix(true,false);
 const world=root.matrixWorld,inv=world.clone().invert();
 for(const leg of o.fore39.legs){
   const target=leg.C.clone();target.x+=.058*reach-.024*push;target.y+=.038*push-.012*reach;
   if(!hop||phase>.93&&!swimming){
     target.applyMatrix4(world);target.y=terrain(target.x,target.z)+.012*root.scale.x;target.applyMatrix4(inv)
   }
   solve39(T,leg,target,-.41*reach+.27*push,leg.side*.14*reach)
 }
 for(const {hip,knee,ankle} of o.hind){
   const side=Math.sign(hip.position.z);
   hip.rotation.set(-.27*push*side,.42*push*side,-1.63*push-.084*Math.sin(3.6*t.ph));
   knee.rotation.set(.12*push*side,-.23*push*side,2.28*push);
   ankle.rotation.set(0,-.34*side*push,-1.46*push);
   if(!hop){
     ankle.updateWorldMatrix(true,false);
     const foot=new T.Vector3(.093,-.024,.034*side).applyMatrix4(ankle.matrixWorld);
     const delta=(terrain(foot.x,foot.z)+.005*root.scale.x-foot.y)/root.scale.x;
     ankle.rotation.z+=Math.max(-.46,Math.min(.46,delta/.093))
   }
 }
}
// Microstructure in rest coordinates for shells, in the animal's own UVs for
// deforming skin. No screen-space noise or view-dependent colour textures.
function integument39(mat,kind){
 if(mat.userData.skin39)return;
 mat.userData.skin39=kind;
 const scale=kind==='fish',flex=kind==='gecko'||scale,ant=kind==='ant',amph=kind==='frog';
 mat.roughness=scale?.52:ant?.61:amph?.52:.69;
 if(mat.isMeshPhysicalMaterial){
   mat.clearcoat=scale?.09:ant?.06:amph?.14:.025;
   mat.clearcoatRoughness=scale?.42:.54
 }
 if(scale)mat.emissiveIntensity=.065;
 extend39(mat,'integument-'+kind,s=>{
   const varying='varying vec2 micro39;\n';
   s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n micro39='+(flex?'uv*vec2(1.,1.)':'vec2(position.x+.59*position.z,position.y-.73*position.z)')+';');
   const noise=`
     float hash39(vec2 p){
       vec3 f=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
       f+=dot(f,f.yzx+19.19);return fract((f.x+f.y)*f.z);
     }
     float cells39(vec2 q){
       vec2 i=floor(q),t=fract(q);t=t*t*(3.-2.*t);
       return mix(mix(hash39(i),hash39(i+vec2(1,0)),t.x),mix(hash39(i+vec2(0,1)),hash39(i+1.),t.x),t.y);
     }
   `;
   const fleck=scale?`
     vec2 P39=micro39*vec2(179.,207.);
     P39.x+=mod(floor(P39.y),2.)*.5;
     vec2 uv39=fract(P39)-.5;
     float rim39=1.-smoothstep(.015,.15,abs(uv39.x-.32+uv39.y*uv39.y*.95));
     float fade39=1.-smoothstep(.31,1.13,length(fwidth(P39)));
     float cut39=fade39*(rim39*.58+.47*(hash39(floor(P39))-.49));
     float relief39=.155*fade39*(rim39-.3);
     diffuseColor.rgb*=1.-.33*cut39;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.206,.175),.033);
   `:`
     vec2 P39=micro39*${flex?'75.':ant?'119.':'154.'};
     float fade39=1.-smoothstep(.32,1.29,length(fwidth(P39)));
     float speck39=cells39(P39),scab39=cells39(P39*.17+.68*cells39(P39*.28));
     float cut39=(speck39-.5)*fade39+.44*(scab39-.5);
     float relief39=.29*cut39;
     float pore39=smoothstep(.67,.83,speck39)*fade39;
     diffuseColor.rgb*=vec3(${ant?'1.07,1.01,.90':amph?'.82,.9,.79':kind==='crab'?'.66,.58,.55':'1.,.95,.86'})*(1.+.37*cut39-.21*pore39);
     ${kind==='crab'||amph?'diffuseColor.rgb*=1.-.62*smoothstep(.53,.79,scab39+.16*cut39);':''}
     ${kind==='gecko'?`
       vec2 q39=micro39*vec2(13.,33.);
       q39+=.53*vec2(cells39(q39),cells39(q39+17.));
       vec2 qcell39=floor(q39);
       float rim39=length(fract(q39)-.5);
       float blot39=(1.-smoothstep(.20,.34,rim39))*smoothstep(.24,.65,hash39(qcell39));
       float back39=smoothstep(.04,.14,micro39.x)*(1.-smoothstep(.41,.54,micro39.x));
       vec3 warm39=mix(vec3(.81,.625,.366),vec3(.76,.39,.096),back39);
       diffuseColor.rgb=mix(diffuseColor.rgb,warm39,.38);
       diffuseColor.rgb*=1.-.94*blot39*back39;
       diffuseColor.rgb*=.79+.39*speck39;
     `:''}
     ${ant?'diffuseColor.rgb*=.84+.15*scab39+.065*sin(2.9*P39.y+3.*scab39)*fade39;':''}
   `;
   s.fragmentShader=varying+noise+s.fragmentShader
     .replace('#include <color_fragment>','#include <color_fragment>\n'+fleck)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.25*cut39,.29,.92);')
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       normal=normalize(normal-vec3(dFdx(relief39),dFdy(relief39),0.)*fade39);
       ${scale?`float grazing39=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
       diffuseColor.rgb+=vec3(.057,.12,.137)*grazing39*(.59+.56*cut39);`:''}
     `)
 })
}

// Preserve the species' green albedo. The scan supplies fine relief and surface
// variation. Scatter a little incident light through the underside of the blade.
function foliage39(mat,maps){
 if(!mat?.isMeshStandardMaterial||mat.userData.leaf39)return;
 mat.userData.leaf39=true;
 extend39(mat,'lamina',s=>{
   for(const [n,k] of [['litterA39','Diffuse'],['litterN39','nor_gl'],['litterR39','Rough']])
     s.uniforms[n]={value:maps['forest_leaves_03-'+k]};
   const iface='varying vec2 blade39;\n';
   s.vertexShader=iface+s.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n blade39=vec2(position.x+.42*position.y,position.z-.63*position.y)*.86;');
   s.fragmentShader=iface+'uniform sampler2D litterA39,litterN39,litterR39;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
     float faded39=1.-smoothstep(.007,.063,length(fwidth(blade39)));
     vec3 leaf39=texture2D(litterA39,blade39).rgb;
     float veins39=dot(leaf39,vec3(.26,.64,.10));
     diffuseColor.rgb*=mix(1.,clamp(.76+2.4*veins39,.76,1.37),faded39);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     normal=normalize(normal+vec3((texture2D(litterN39,blade39).rg-.5)*.56*faded39,0.));`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     roughnessFactor=clamp(.51+.39*texture2D(litterR39,blade39).r,.58,.9);`)
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     float scatter39=(gl_FrontFacing?.045:.28)+.11*(1.-abs(dot(normal,normalize(vViewPosition))));
     reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.07,1.14,.56)*scatter39*min(1.,length(irradiance)*.23);`)
 })
}

// The front 144 x 101 rings of the Blender head are the source surface for
// both lids. Only update the small swept patches during a blink.
function eyelids40(T,helmet){
 const face=helmet.children[0].geometry.attributes.position;
 const sample=(x,y)=>{
   const j=(y+.005)/.0015,b=Math.floor(j);
   const row=r=>{
     const i=108+Math.asin(x/face.getX(144*r))*144/(2*Math.PI),k=Math.floor(i),f=i-k;
     return (1-f)*face.getZ(r*144+k)+f*face.getZ(r*144+k+1)
   };
   return (1-j+b)*row(b)+(j-b)*row(b+1)
 };
 const count=24,bands=[0,.18,.52,.82,.9,1],cols=[0xc78d70,0xd8a180,0xe6ab88,0xd79874,0x693f32,0x392520];
 const geo=new T.BufferGeometry(),arr=[],idx=[],color=[],work=[];
 for(const side of [-1,1])for(let j=0;j<bands.length;j++)for(let i=0;i<=count;i++){
   const q=arr.length/3,u=(i/count-.5)*2,arc=Math.pow(1-u*u,.62),x=side*(.0245+u*.0157);
   const h=.084+.00095*u;
   work.push([x,h+.0053*arc,.0094*arc*bands[j]]);arr.push(x,h,.05);
   const c=new T.Color(cols[j]);color.push(c.r,c.g,c.b);
   if(i&&j)idx.push(q,q-1,q-count-1,q-1,q-count-2,q-count-1)
 }
 const pos=new T.Float32BufferAttribute(arr,3);
 geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.setIndex(idx);
 const lids=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 lids.frustumCulled=false;lids.visible=false;helmet.add(lids);
 return time=>{
   const t=time%9.13,phase=t<5?t-3.34:t-8.91;
   lids.visible=phase>=0&&phase<.185;
   if(!lids.visible)return;
   const k=Math.sin(Math.PI*.5*Math.min(1,phase/.069,(.185-phase)/.094));
   work.forEach(([x,start,sweep],i)=>{
     const y=start-k*sweep;pos.setXYZ(i,x,y,sample(x,y)+.00062)
   });
   pos.needsUpdate=true;geo.computeVertexNormals()
 }
}
