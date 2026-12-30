// PC only. Bind one set of maps per ecosystem, shared by instanced and
// static geometry. All inputs come from the local build, never the network.
async function forest38(T,materials,mode,env,clock){
 const forest=['jungle','mixed','marsh','create','forest'].includes(mode);
 const maps={};
 await Promise.all(Object.entries(scans38).map(async ([key,url])=>{
   if(!forest&&key.startsWith('forest_ground'))return;
   const img=new Image();img.src=url;await img.decode();
   const map=maps[key]=new T.Texture(img);
   if(key.endsWith('Diffuse'))map.colorSpace=T.SRGBColorSpace;
   map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
   if(key.startsWith('forest_ground'))map.repeat.set(1.25,1.25);
   map.needsUpdate=true;
 }));
 // A soft, tileable canopy mask. Its own seed avoids moving any residents.
 const sun={get value(){return env.daylight*(.25+.75*Math.max(0,env.sunH))}};
 let shade;
 if(forest){
   let seed=38137;
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const make=()=>{const c=document.createElement('canvas');c.width=c.height=512;return c};
   const c=make(),p=c.getContext('2d');p.fillStyle='#fff';p.fillRect(0,0,512,512);
   p.fillStyle='rgba(0,0,0,.79)';
   for(let i=0;i<74;i++){
     const x=rand()*512,y=rand()*512,a=rand()*6.28;
     for(let j=0;j<21;j++){
       const t=a+rand()*4,r=rand()*62,sz=6+rand()*17;
       const u=x+Math.cos(t)*r,v=y+Math.sin(t)*r;
       for(let X=-512;X<=512;X+=512)for(let Y=-512;Y<=512;Y+=512){
         if(u+X<-25||v+Y<-25||u+X>537||v+Y>537)continue;
         p.beginPath();p.ellipse(u+X,v+Y,sz,.52*sz,t,0,Math.PI*2);p.fill()
       }
     }
   }
   const dst=make(),ctx=dst.getContext('2d');ctx.filter='blur(3.5px)';
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)ctx.drawImage(c,i*512,j*512);
   shade=new T.CanvasTexture(dst);shade.wrapS=shade.wrapT=T.RepeatWrapping;
 }
 function chain(mat,id,fn){
   const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey();
   mat.onBeforeCompile=function(s,r){prev.call(this,s,r);fn(s)};
   mat.customProgramCacheKey=()=>key+'|38'+id;mat.needsUpdate=true
 }
 function light(mat){
   if(!shade||!mat?.isMeshStandardMaterial)return;
   chain(mat,'sun',s=>{
     Object.assign(s.uniforms,{sun38:sun,mask38:{value:shade},time38:clock});
     s.vertexShader='varying vec3 wp38;\n'+s.vertexShader.replace('#include <worldpos_vertex>',`
       #include <worldpos_vertex>
       vec4 p38=vec4(transformed,1.);
       #ifdef USE_INSTANCING
        p38=instanceMatrix*p38;
       #endif
       wp38=(modelMatrix*p38).xyz;`);
     s.fragmentShader='varying vec3 wp38;uniform sampler2D mask38;uniform float time38,sun38;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`
       #include <lights_fragment_end>
       vec2 lc38=wp38.xz+.32*wp38.y*vec2(.67,-1.);
       vec2 sway38=.043*sin(1.9*lc38.yx+time38*vec2(.62,.43));
       float gap38=texture2D(mask38,(lc38+sway38)*.215).r;
       gap38*=.58+.42*texture2D(mask38,lc38.yx*.103-sway38*.12).r;
       float sky38=sun38*(1.-smoothstep(3.,7.,wp38.y));
       reflectedLight.directDiffuse*=mix(vec3(1.),mix(vec3(.43,.51,.60),vec3(1.63,1.44,1.15),gap38),sky38);
       reflectedLight.directSpecular*=mix(1.,.40+gap38,sky38);
       reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.81,.87,.94)+.18*gap38,sky38);`)
   })
 }
 function apply(m,key,strength){
   m.map=maps[key+'-Diffuse'];m.normalMap=maps[key+'-nor_gl'];m.bumpMap=null;
   m.normalScale.setScalar(strength);m.roughnessMap=maps[key+'-Rough'];m.roughness=1;
   chain(m,key,s=>{
     const tint=key==='rock_face_03'?'sample38*(.55+1.38*vColor.rgb)':key==='bark_brown_02'?
       'sample38*(.47+1.55*vColor.rgb)': 'mix(diffuseColor.rgb,sample38*(.37+1.03*vColor.rgb),.68)';
     s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec3 sample38=texture2D(map,vMapUv).rgb;
       ${key==='forest_ground_04'?`
          // Blend to vertical projections where steep banks would stretch.
          sample38=sample38*weights36.y+
            texture2D(map,slope36.yz*.51).rgb*weights36.x+
            texture2D(map,slope36.xy*.51).rgb*weights36.z;
          sample38*=vec3(1.11,1.08,.94);`:''}
       diffuseColor.rgb=${tint};`)
   });
   light(m)
 }
 apply(materials.rock,'rock_face_03',.83);
 apply(materials.pebble,'rock_face_03',.47);
 apply(materials.bark,'bark_brown_02',.73);
 for(const k of ['leafBroad','leafVar','fern','moss','litter','blade','clover','reed']){light(materials[k]);foliage39(materials[k],maps)}
 function project(mesh,bark=false){
   const g=mesh.geometry,p=g.attributes.position,uv=[];
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
     if(bark)uv.push(1.8*(x-y),z*.74);
     else uv.push(x*1.78+y*.71,z*1.78+y*1.21)
   }
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   if(bark){apply(mesh.material,'bark_brown_02',.76);return}
   const m=mesh.material;
   m.map=maps['rock_face_03-Diffuse'];m.roughnessMap=maps['rock_face_03-Rough'];
   m.normalMap=maps['rock_face_03-nor_gl'];m.roughness=1;
   // Use the same three projections for albedo, roughness and relief on the
   // ledges. Convert each tangent slope into a world-space perturbation.
   chain(m,'ledge',s=>{
     s.vertexShader='varying vec3 ledge38;\n'+s.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\n ledge38=(modelMatrix*vec4(position,1.)).xyz*1.67;');
     s.fragmentShader='varying vec3 ledge38;\n'+s.fragmentShader
       .replace('#include <map_fragment>',`
          vec3 n38=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
          vec3 w38=n38*n38*n38*n38;
          w38/=max(dot(w38,vec3(1.)),.0001);
          vec2 X38=ledge38.zy,Y38=ledge38.xz,Z38=ledge38.xy;
          vec3 rock38=w38.x*texture2D(map,X38).rgb+w38.y*texture2D(map,Y38).rgb+w38.z*texture2D(map,Z38).rgb;
          vec3 tint38=mix(rock38,vec3(dot(rock38,vec3(.24,.65,.11))),.47)*vec3(.90,1.03,1.12);
       `).replace('#include <color_fragment>',`
          diffuseColor.rgb=tint38*(.36+2.6*vColor.rgb);
       `).replace('#include <roughnessmap_fragment>',`
          float roughnessFactor=clamp(w38.x*texture2D(roughnessMap,X38).g+
            w38.y*texture2D(roughnessMap,Y38).g+w38.z*texture2D(roughnessMap,Z38).g,.38,.98);
       `).replace('#include <normal_fragment_maps>',`
          vec2 sx38=texture2D(normalMap,X38).rg*2.-1.;
          vec2 sy38=texture2D(normalMap,Y38).rg*2.-1.;
          vec2 sz38=texture2D(normalMap,Z38).rg*2.-1.;
          vec3 relief38=w38.x*vec3(0.,sx38.yx)+w38.y*vec3(sy38.x,0.,sy38.y)+w38.z*vec3(sz38,0.);
          normal=normalize(normal+.87*mat3(viewMatrix)*relief38);
       `)
   });
   light(m)
 }
 // Icosahedron UV seams duplicate vertices. Keep each UV island but soften
 // the lighting across shared edges, retaining the eroded planes.
 function soften(g){
   const pos=g.attributes.position,n=g.attributes.normal,groups=new Map(),refs=[];
   for(let i=0;i<pos.count;i++){
     const k=[pos.getX(i),pos.getY(i),pos.getZ(i)].map(v=>Math.round(v*1e5)).join(',');
     if(!groups.has(k))groups.set(k,new T.Vector3());
     refs[i]=groups.get(k);refs[i].add(new T.Vector3().fromBufferAttribute(n,i))
   }
   for(const v of groups.values())v.normalize();
   const v=new T.Vector3();
   refs.forEach((a,i)=>{v.fromBufferAttribute(n,i).lerp(a,.74).normalize();n.setXYZ(i,v.x,v.y,v.z)})
 }
 return {maps,THREE:T,ground(m){if(forest)apply(m,'forest_ground_04',.87)},project,light,soften}
}
