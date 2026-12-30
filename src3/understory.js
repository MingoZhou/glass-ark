// Parametric leaves, flower parts and bark. Batch the surfaces, not the plants,
// so individual clusters can open and sway independently in the terrarium.
function nurseryMesh(T,lite){
 const p=[],rgb=[],ix=[],V=T.Vector3,c=new T.Color();
 const shade=(a,b,u,l=1)=>new T.Color(a).lerp(c.setHex(b),Math.min(1,Math.max(0,u))).multiplyScalar(l);
 function sheet(nx,ny,vertex){
   const base=p.length/3;
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
     const [x,y,z,col]=vertex(i/nx,j/ny,i,j);
     p.push(x,y,z);rgb.push(col.r,col.g,col.b);
     if(i*j){let k=base+j*(nx+1)+i;ix.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)}
   }
 }
 function ball(x,y,z,w,h,d,col,light=col,lean=0){
   sheet(lite?9:14,lite?6:9,(u,v)=>{
     const a=u*6.283185,r=Math.sin(v*Math.PI),b=-Math.cos(v*Math.PI);
     return [x+w*r*Math.sin(a)+lean*b,y+h*b,z+d*r*Math.cos(a),shade(col,light,v,.8+.2*v)]
   })
 }
 function stalk(points,r0,r1,col,tip=col,n=10,caps=false){
   const curve=new T.CatmullRomCurve3(points.map(a=>new V(...a))),s=lite?5:9;
   const path=curve.computeFrenetFrames(n,false);
   if(caps)for(const j of [0,n]){
     sheet(s,4,(u,v)=>{
       const r=(j?r1:r0)*v,k=6.283185*u,t=curve.getPointAt(j/n);
       t.addScaledVector(path.normals[j],r*Math.cos(k)).addScaledVector(path.binormals[j],r*Math.sin(k));
       return [t.x,t.y,t.z,shade(col,0xe3ac70,.36+.42*v,.85+.13*Math.sin(v*11))]
     })
   }
   sheet(s,n,(u,v,i,j)=>{
     const t=u*6.283185,q=curve.getPointAt(v),r=r0+(r1-r0)*v;
     q.addScaledVector(path.normals[j],r*Math.cos(t)).addScaledVector(path.binormals[j],r*Math.sin(t));
     return [q.x,q.y,q.z,shade(col,tip,v,.85+.15*Math.cos(3*t))]
   })
 }
 function leaf(x,y,z,a,length,width,rise,bow,base,tip){
   const sa=Math.sin(a),ca=Math.cos(a);
   sheet(lite?6:10,lite?14:26,(u,v,i,j)=>{
     const f=2*u-1,s=Math.sin(v*Math.PI);
     const seed=Math.sin(81*x+39*z+3.51*a),edge=Math.abs(f)**5;
     const nick=!lite&&Math.sign(seed)===Math.sign(f)&&Math.abs(seed)>.52?
        .179*Math.sqrt(Math.max(0,1-((v-.48-.28*Math.cos(41*seed))/.056)**2)):0;
     const r=v*length+.022*s*Math.sin(4*a+5*v),
       w=width*f*(.035+Math.pow(s,.67))*(1+.027*Math.sin(29*v+f)-nick*edge);
     const b=y+rise*v+bow*s+width*(.27*Math.abs(f)-.28*f*f*f*f+.084*f*Math.sin(v*17+a))*s;
     const curl=lite?0:width*(.37*f*s*Math.sin(4*v+a)+.137*edge*s*Math.cos(23*v+a)-.51*v**4*(.5+seed));
     const tint=shade(base,tip,.76*v+.22*Math.abs(f),u===.5?1.56:.92+.1*Math.sin(40*v-6*Math.abs(f))+.04*Math.cos(17*f));
     if(!lite)tint.lerp(new T.Color(0xa06229),Math.min(.92,nick*edge*4.6+Math.max(0,-seed-.65)*(2.5*v**6+.67*edge)));
     return [x+r*sa+w*ca,b+curl,z+r*ca-w*sa,tint]
   })
 }
 function mesh(parent,roughness=.66){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(ix);geo.computeVertexNormals();
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness}));
   // Bind the fine grain to local coordinates. Fade it out at subpixel scales.
   m.material.onBeforeCompile=shader=>{
     shader.vertexShader='varying vec3 field36;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfield36=position;');
     shader.fragmentShader='varying vec3 field36;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec2 uv36=vec2(field36.x+.65*field36.y,field36.z-.43*field36.y);
       float f36=uv36.x*177.+3.1*sin(17.*uv36.y+4.*cos(uv36.x*22.))+1.4*sin(dot(uv36,vec2(71.,33.)));
       float line36=sin(f36)+.66*cos(f36*2.2)+.32*sin(f36*4.6);
       float noise36=sin(664.*uv36.y+31.*sin(51.*uv36.x))*sin(371.*uv36.x+23.*cos(54.*uv36.y));
       float contrast36=1.+(.076*line36+.114*noise36)*(1.-smoothstep(.004,.016,length(fwidth(uv36))));
       diffuseColor.rgb*=contrast36;
     `)
   };
   m.material.customProgramCacheKey=()=>'field-fiber-36';
   parent.add(m);m.castShadow=!lite;m.receiveShadow=true;return m
 }
 return {sheet,ball,stalk,leaf,mesh,shade}
}
// A forest orchid. Three narrow sepals, two lateral petals and a curled,
// freckled lip are independent ribbed surfaces sharing one bloom draw call.
function forestOrchid(T,lite,parent,x,y,z,h,north=false){
 const root=new T.Group();parent.add(root);root.position.set(x,y,z);
 const plant=nurseryMesh(T,lite),{sin,cos,PI}=Math;
 for(let n=0;n<9;n++){
   const a=n*2.4, l=.27+.25*(.5+.5*sin(5*a));
   plant.leaf(.035*sin(a),.025,.035*cos(a),a,l,.07+.031*cos(a),.085+.16*(n%3),.11+.03*sin(a),0x122b17,n%2?0x92b541:0x598f42)
 }
 plant.stalk([[0,0,0],[.042,h*.35,-.04],[-.095,h*.81,-.10],[0,h,0],[.155,h+.11,-.025],[.28,h+.14,-.12]],.015,.005,0x324527,0x889442,23);
 for(let i=0;i<3;i++){
   const a=.164+.055*i,b=h+.107+.025*i,d=-.038-i*.04;
   plant.stalk([[a,b,d],[a+.026,b+.025,d],[a+.04,b+.046,d+.019]],.006,.004,0x788934);
   plant.ball(a+.043,b+.062,d+.02,.026-i*.005,.043-i*.007,.023-i*.005,0x658038,i?0xc2c77b:0xe4a7c8,.016);
 }
 plant.stalk([[-.026,h*.52,-.06],[-.19,h*.65,-.08],[-.265,h*.8,.034]],.009,.004,0x384d21,0x70923e);
 plant.mesh(root,.53);
 function flower(x,y,z,turn,tilt,scale){
   const o=nurseryMesh(T,lite),b=new T.Group();root.add(b);b.position.set(x,y,z);b.rotation.set(tilt,turn,.072,'YXZ');b.scale.setScalar(scale);
   const tone=north?0xae6dcb:0xd56194;
   for(const [a,L,W,forward] of [[0,.242,.067,0],[-2.32,.207,.067,0],[2.32,.217,.075,0],[-1.22,.203,.117,1],[1.19,.204,.112,1]]){
     o.sheet(lite?16:30,lite?14:25,(u,v)=>{
       const s=sin(PI*v),q=u*2-1,k=Math.abs(q),
          w=q*W*(.018+Math.pow(s,forward?.56:.78))*(.63+.73*v)*(1+.04*sin(12*v+a)),
          r=v*L+.01*s*cos(a*3),
          ridge=cos(q*26+v*4*sin(a))*.0024*s,
          depth=(forward?.034:-.01)+(forward?.058:.022)*s+.016*v-.017*v*v+.038*s*k*k+ridge+.012*k**3*sin(v*24+a);
       const vein=(.5+.5*cos(37*q+2.1*sin(v*3+a)))**10,margin=Math.pow(k,6)*.2;
       const color=o.shade(forward?0xffebeb:0xf2b4cb,tone,.87*(1-v)**3+margin+.58*vein*(1-v)**1.1+.09*sin(22*q),.73+.19*s);
       return [sin(a)*r+cos(a)*w,cos(a)*r-sin(a)*w,depth,color]
     })
   }
   function lip(q,v){
     const w=.021+.047*Math.pow(sin(v*PI),2)+.017*v,r=Math.abs(q);
     return [q*w,-.128*v+.034*r*r*sin(v*PI)+.012*sin(8*q)*v**3,.051+.109*sin(1.94*v)+.013*r*r*cos(7*v)]
   }
   o.sheet(lite?16:28,18,(u,v)=>{
     let q=u*2-1;
     return [...lip(q,v),o.shade(0xffbe39,0xa32255,Math.min(1,Math.abs(q)*1.52+v**3),.88+.22*cos(11*q))]
   });
   for(let j=0;j<17;j++){
     const [x,y,z]=lip(.69*sin(7*j),.19+(j*.378)% .68);
     o.ball(x,y,z+.002,.0025,.0036,.0017,0x6e1e3a)
   }
   o.stalk([[0,.007,0],[.007,.012,.065],[0,-.006,.115]],.02,.014,0x962846,0xfff3bd,8);
   o.ball(0,-.006,.113,.014,.012,.009,0xf79322,0xffeb80);
   o.mesh(b,.58);return b
 }
 const bloom=flower(0,h,0,north?-.22:.34,-.62,1);
 const second=flower(-.265,h*.8,.034,-.47,-.25,.63);
 return {root,bloom,second}
}

// The trunk follows the walking profile; cross sections keep a continuous
// ridged surface through knots and the mossy, partly rotted ends.
function nurseLog(T,lite,tank,x,z0,z1,y0,y1,h,pbr38){
 const b=nurseryMesh(T,lite),wood=pbr38?nurseryMesh(T,lite):b,{sin,cos,PI}=Math,top=z=>z<.7?y0+(h-y0)*(z-z0)/(.7-z0):h+(y1-h)*(z-.7)/(z1-.7);
 wood.sheet(lite?54:94,lite?40:92,(u,v)=>{
   const a=u*2*PI,z=z0+(z1-z0)*v,m=a+.074*sin(z*2+a*3)+.042*sin(z*4);
   const f=sin(21*m+.93*sin(2*z+4*a))*.68+sin(32*a-z*2)*.21+.11*cos(51*a+4*z);
   const r=.224+.018*f+.014*cos(a*3-z)-.012*v,wet=cos(a)+.15*sin(9*z)+.25*sin(7*a-4*z);
   const color=wet>.73?b.shade(0x253329,0x8aa345,wet-.6+.25*sin(a*26+43*z)):b.shade(0x291c18,0x986341,.34+f*.43+.14*sin(13*z+3*a));
   return [x+r*sin(a),top(z)+r*cos(a),z+.025*cos(7*a)*Math.abs(v*2-1)**15,color]
 });
 for(const z of [z0,z1]){
   b.ball(x,top(z),z,.216,.218,.022,0x59351c,0x966441);
   for(let i=0;i<9;i++){
     const r=.018+.021*i;
     b.sheet(40,1,(u,v)=>{
       const a=PI*u*2,q=r*(.97+.033*sin(a*7+i*.3))+.004*v;
       return [x+q*sin(a),top(z)+q*cos(a),z+(z===z1?1:-1)*(.002+.022*Math.sqrt(1-(q/.23)**2)),b.shade(0x442312,0xd8a368,v)]
     })
   }
 }
 b.stalk([[x,h,.4],[x-.24,h+.27,.62],[x-.5,h+.38,.89],[x-.63,h+.43,.98]],.109,.043,0x3f2416,0x775032,15,true);
 b.stalk([[x-.265,h+.28,.65],[x-.32,h+.4,.71],[x-.42,h+.475,.715]],.04,.009,0x47321f,0x967b53,8,true);
 for(let j=0;j<(lite?28:51);j++){
   const z=z0+.12+(z1-z0-.22)*((j*.618)%1),s=j%2?1:-1;
   const X=x+s*(.109+.04*sin(j*4)),Y=top(z)+.138+.017*cos(j);

   for(let i=0;i<(lite?2:4);i++)b.leaf(X,Y+.018,z,2.4*i+j,.069+.051*cos(j+1)**2,.012,.057+.064*sin(i+j)**2,.022,0x173e26,0x82ac43)
 }
 for(let j=0;j<9;j++){
   const s=j%2?1:-1,z=-1.1+(j*.758%1)*3.54;
   for(let k=0;k<2+(j%3);k++){
     const X=x+s*(.19+.02*k),Y=top(z)+.093-.049*k;
     b.sheet(lite?12:21,8,(u,v)=>{
       const a=(u-.5)*4.34,r=v*(.097-.013*k)*(1+.048*sin(5*a));
       return [X+s*r*cos(a),Y+.039*(1-v*v)-.0018*sin(v*17)+.011*v*sin(a*3),z+r*sin(a)+.018*k,b.shade(0x763414,v>.9?0xffedb3:0xd57b32,v,.8+.18*cos(v*22))]
     })
   }
 }
 if(pbr38)pbr38.project(wood.mesh(tank,.88),true);
 const detail=b.mesh(tank,.88);pbr38?.light(detail.material)
}
