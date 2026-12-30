// One resident, two levels of detail. During a ride the colony keeps the
// instance slot but the close-up rig draws the worker at its actual pose.
function macroWorker({THREE:T,tank,terrain},lite){
 const V=T.Vector3, root=new T.Group(),b=nurseryMesh(T,lite);
 const {sin,cos,PI,abs,pow}=Math;
 root.visible=false;tank.add(root);
 function shell(x,y,l,h,w,base,rim,type){
   b.sheet(lite?34:60,lite?16:32,(u,v)=>{
     const a=v*2*PI,q=-cos(u*PI),z=sin(a),s=cos(a),k=(q+.95)*3.3;
     const seam=type===1?pow(Math.max(0,cos(k*PI*2-1.2*s)),6):0;
     const r=pow(sin(PI*u),type===2?.78:1)*(1-.079*seam)*(1-(type===2?.15:.055)*q);
     const tint=.26+.22*s+.11*cos(7*a+4*q)+.13*sin(q*4)+.24*seam;
     return [x+q*l,y+h*(r*s+(type===1?.1:-.11)*q),r*w*z,b.shade(base,rim,tint,(1-.26*seam)*(.89+.11*sin(86*a+q*43)**2))]
   })
 }
 shell(-.323,.166,.212,.141,.153,0x100d10,0x52231b,1);
 shell(-.144,.138,.056,.053,.052,0x381811,0xa85425,0);
 shell(-.075,.136,.044,.055,.049,0x34180e,0xcb6a2b,0);
 shell(.058,.142,.142,.1,.091,0x33160e,0xaa5425,0);
 shell(.286,.141,.128,.114,.129,0x2d110d,0x93421b,2);
 const feel=[];
 for(const s of [-1,1]){
   b.ball(.299,.168,s*.115,.034,.031,.018,0x080708,0x332425);
   b.ball(.31,.182,s*.130,.006,.005,.003,0xd5b288,0xfff1db);
   b.stalk([[.337,.108,s*.064],[.419,.092,s*.082],[.463,.067,s*.052],[.457,.057,s*.007]],.034,.003,0x652b13,0x1c1310,12);
   for(let j=0;j<4;j++)b.stalk([[.443+j*.004,.068,s*(.057-.01*j)],[.43,.058,s*(.035-.009*j)]],.006,.0005,0x3b1c12,0xa96b39,2);
   const f=nurseryMesh(T,lite),g=new T.Group();
   root.add(g);g.position.set(.362,.192,s*.048);feel.push([g,s]);
   f.stalk([[0,0,0],[.04,.075,.033*s],[.081,.145,.088*s]],.01,.006,0x371709,0x964117,9);
   f.ball(.081,.145,.088*s,.011,.012,.011,0x281409,0x9a4927);
   const pt=t=>[.081+.218*t,.145+.022*sin(t*PI)-.118*t*t,s*(.088+.122*t)];
   for(let j=0;j<11;j++)f.stalk([pt(j/11),pt((j+1)/11)],.007,.005,0x351811,j>7?0xb26d34:0x8f4925,2,true);
   f.mesh(g,.47);
   for(let j=0;j<22;j++){
     const x=j*.014-.48,r=Math.sqrt(Math.max(.05,1-((x+.323)/.212)**2));
     b.stalk([[x,.166+.09*r,s*.118*r],[x-.012,.166+.099*r,s*(.123*r+.003)]],.001,.0001,0x864538,0x9b7753,2)
   }
 }
 const carapace=b.mesh(root,.57);
 if(!lite&&typeof integument39==='function')integument39(carapace.material,'ant');
 // Axial profiles preserve the swollen ends and narrow neck of each leg.
 const profile=[.49,.92,1,.91,.8,.73,.61,.52,.64,.61,.31];
 const geo=new T.CylinderGeometry(1,1,1,lite?7:12,10),pos=geo.attributes.position;
 const joints=new T.InstancedMesh(new T.SphereGeometry(1,lite?7:12,lite?6:10),new T.MeshStandardMaterial({color:0x632c15,roughness:.62}),18);
 joints.frustumCulled=false;root.add(joints);
 for(let i=0;i<pos.count;i++){
   let r=profile[Math.round((pos.getY(i)+.5)*10)];
   pos.setXYZ(i,pos.getX(i)*r,pos.getY(i),pos.getZ(i)*r)
 }
 geo.computeVertexNormals();
 const limbs=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.59}),42);
 limbs.frustumCulled=false;limbs.castShadow=!lite;root.add(limbs);
 const obj=new T.Group(),dir=new V(),up=new V(0,1,0),col=new T.Color();
 let n=0,kneeCount=0;
 function link(p,q,r,c){
   dir.subVectors(q,p);obj.position.lerpVectors(p,q,.5);
   obj.scale.set(r,dir.length()+.46*r,r);obj.quaternion.setFromUnitVectors(up,dir.normalize());
   obj.updateMatrix();limbs.setColorAt(n,col.setHex(c));limbs.setMatrixAt(n++,obj.matrix)
 }
 function hinge(p,r){
   obj.position.copy(p);obj.scale.set(r*1.05,r,r*1.2);obj.updateMatrix();joints.setMatrixAt(kneeCount++,obj.matrix)
 }
 return (t,a)=>{
   root.visible=!!t;if(!t)return;
   root.position.set(t.x,t.y,t.z);root.rotation.set(0,-t.h,a.grade,'YZX');root.updateMatrix();
   for(const [g,s] of feel)g.rotation.set(s*.15*cos(a.phase*.43+s),s*.12*sin(a.phase*.6+s),.1*sin(a.phase*.5+s));
   n=kneeCount=0;
   for(const s of [-1,1])for(let i=0;i<3;i++){
     const phase=a.phase+(i+(s>0?1:0))*PI,pace=Math.min(a.pace*1.65,1),lift=.093*Math.max(0,sin(phase))*pace;
     const hip=new V(.142-.074*i,.118,s*.053);
     const coxa=new V(hip.x+.036*(1-i),.104,s*.119);
     const foot=new V([.365,.082,-.261][i]+.112*cos(phase)*pace,0,s*[.294,.38,.325][i]);
     const world=foot.clone().applyMatrix4(root.matrix);
     foot.y=.014+lift+(terrain(world.x,world.z)-world.y)/Math.max(.55,cos(a.grade));
     // Two-link inverse kinematics. Extend slightly when spanning a ledge.
     const axis=foot.clone().sub(coxa),d=Math.max(.001,axis.length());axis.normalize();
     const pole=new V(.38*(1-i),1,s*.35);
     pole.addScaledVector(axis,-axis.dot(pole)).normalize();
     const l=.2+.025*(i!==1),h=.246+.022*(i!==1);
     const along=Math.min(d*.56,Math.max(.04,(d*d+l*l-h*h)/(2*d)));
     const knee=coxa.clone().addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(.0025,l*l-along*along)));
     const heel=foot.clone().add(new V((i-1)*.033,.028,-s*.027));
     link(hip,coxa,.025,0x512112);hinge(coxa,.018);
     link(coxa,knee,.019,0x582211);hinge(knee,.017);
     link(knee,heel,.014,0x4c2314);hinge(heel,.009);
     link(heel,foot,.009,0x612711);
     const toe=foot.clone().add(new V((1-i)*.054,-.009,s*.039));
     link(foot,toe,.006,0x36180e);
     for(const q of [-1,1])link(toe,toe.clone().add(new V(.013*q,-.004,s*.013)),.003,0x221413)
   }
   joints.instanceMatrix.needsUpdate=limbs.instanceMatrix.needsUpdate=limbs.instanceColor.needsUpdate=true;
 }
}
// Bedding planes, chipped shoulders, a dark wet foot and thin mineral seams.
function ledge37(b,x,y,z,w,h,d,k,base,tip,lite){
 const {sin,cos,abs,max,PI}=Math;
 b.sheet(lite?10:17,lite?7:12,(u,v)=>{
   const a=u*PI*2,r=sin(v*PI),f=-cos(v*PI),p=cos(a)*r,q=sin(a)*r;
   const cut=max(.79,abs(p+.21*q),abs(q-.28*p),1.22*(f-.16*q),-1.38*f,abs(.64*q+.89*p+.22*f));
   const m=.805+.071*sin(k+4*p+3*q)+.039*sin(9*q-6*f+k);
   const joint=max(0,sin(16*(f+.12*p)+k+q))**8;
   const scale=(m-.047*joint)/cut;
   return [x+w*(p*scale+.11*f),y+h*(f*scale+.16*p),z+d*q*scale,b.shade(base,tip,.21+.42*v+.21*sin(p*7+q*4+k)+.19*joint,.45+.59*v)]
 })
}
// Small vegetation around paths and river margins. No effect on the ecology RNG.
function fieldFloor({THREE:T,terrain,tank,mode,water,path,width,pbr38},start){
 const lite=window.RangerMesh.helmet[1].length<6500,b=nurseryMesh(T,lite),stone=nurseryMesh(T,lite);
 const {sin,cos,PI,abs}=Math,arid=mode==='desert',sea=mode==='ocean',rain=mode==='jungle';
 let seed=284609;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function blade(x,y,z,a,r,h,w,bow,lo,hi,lean=0){
   const c=cos(a),s=sin(a);
   b.sheet(2,lite?4:7,(u,v)=>{
     const k=sin(47*x+16*z+5*a),dry=pbr38&&k>.81;
     const l=sin(PI*v),f=2*u-1,p=f*w*(.025+l**.68)*(pbr38?1+.078*sin(24*v+f+a):1),t=r*v+lean*l;
     const fold=pbr38?p*(.34*sin(5*v+a)+.28*k)-v**4*(dry?.22:.048)*r:0;
     const tint=b.shade(lo,hi,v*(.85+.14*l),u===.5?1.22:.86);
     if(dry)tint.lerp(new T.Color(0x986029),Math.min(1,v**5*(1+.35*abs(f))));
     return [x+c*t-p*s,y+h*v+bow*l+abs(p)*.29+fold,z+s*t+p*c,tint]
   })
 }
 function fern(x,y,z,a,length){
   const c=cos(a),s=sin(a),cnt=lite?7:11;
   const pt=v=>[x+c*length*v,y+length*(.41*v+.29*sin(v*PI)),z+s*length*v];
   b.stalk([pt(0),pt(.3),pt(.67),pt(1)],.0048,.0016,0x7e7232,0xb4b752,9);
   for(let j=1;j<=cnt;j++)for(const m of [-1,1]){
     const v=(j+.18*m)/(cnt+1),w=length*(.024+.232*sin(PI*v)**.68);
     blade(...pt(v),a+m*(1.19-.49*v),w,w*(.32-v*.48),length*.033,.014,0x254922,0x89ac44)
   }
 }
 function tuft(x,z,i,coast){
   const y=terrain(x,z),depth=water(x,z)-y,r=.08+rand()**2*.2,angle=rand()*6.28;
   if(!Number.isFinite(y)||abs(terrain(x+.12,z)-y)>.141||abs(terrain(x,z+.12)-y)>.141)return;
   if(coast||i%3===0){
     for(let j=0;j<(coast?3:2);j++){
       const k=angle+j*2.31,xx=x+j*r*.66*cos(k),zz=z+j*r*.66*sin(k),rr=r*(1-.26*j);
       const hh=terrain(xx,zz);
       ledge37(stone,xx,hh-.20*rr,zz,rr*1.17,rr*(.39+rand()*.51),rr*.91,i+j,arid?0x623326:depth>0?0x253833:0x34332a,arid?0xeab479:depth>0?0x87937f:0x898675,lite)
     }
   }
   if(depth>.16&&!sea)return;
   if(rain&&depth<.025&&i%4===1){
     for(let j=0;j<(lite?3:5);j++)fern(x,y-.018,z,angle+2.4*j,.218+rand()*.235);
     return
   }
   const n=arid?12:8;
   for(let j=0;j<n;j++){
     const a=angle+j*2.4,rr=r*(.48+rand()*.68),green=j%3===0;
     if(arid)blade(x,y-.014,z,a,rr*(1-j/15),rr*(.26+j*.09),rr*.174,.011,0x455339,j%3?0x91a06b:0xceb563);
     else if(sea||depth>.07)blade(x,y-.029,z,a,rr*.49,rr*(1.2+rand()),rr*.059,.034,0x123a28,green?0x97ba50:0x439980,.043*cos(a));
     else blade(x,y-.015,z,a,rr*.67,rr*(.44+rand()*.7),rr*.051,.046,0x223612,green?0xb3b94c:0x76a34a,.032*sin(a))
   }
   if(!arid&&!sea&&i%5===0){
     if(!rain)for(let j=0;j<3;j++){
       const t=.28+rand()*.23,xx=x+rand()*.14-.07,zz=z+rand()*.15-.075;
       b.stalk([[x,y-.016,z],[xx,y+t,zz]],.0038,.002,0x405222,0x9e973d,3);
       b.stalk([[xx,y+t,zz],[xx+.021,y+t+.105,zz]],.012,.005,0x8a5c27,0xe1c27b,5)
     }
     else for(let j=0;j<3;j++){
       const a=angle+2*j,xx=x+.18*sin(a),zz=z+.18*cos(a);
       blade(xx,terrain(xx,zz)+.006,zz,a,.13,.017,.042,.015,0x5d3016,0xcb8937)
     }
   }
 }
 for(let i=0;i<(lite?82:157);i++){
   const a=i*2.4,r=.52+rand()*3.26;
   tuft(start[0]+r*sin(a),start[1]-.65+r*cos(a),i,false)
 }
 if(rain){
   const curve=new T.SplineCurve(path);
   for(let i=0;i<(lite?63:121);i++){
     const u=.075+.88*rand(),p=curve.getPointAt(u),d=curve.getTangentAt(u),w=width(u)*(i%2?1:-1)*(.94+rand()*.22);
     tuft(p.x-w*d.y,p.y+w*d.x,i,true)
   }
 }
 const mesh=b.mesh(tank,.84);mesh.castShadow=false;
 const rocks=stone.mesh(tank,.89);
 if(pbr38){pbr38.light(mesh.material);foliage39(mesh.material,pbr38.maps);pbr38.project(rocks);return}
 rocks.material.customProgramCacheKey=()=>'valley-stone';
 rocks.material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 rockP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rockP=position;');
   shader.fragmentShader=`varying vec3 rockP;
     float grain37(vec2 q){
       vec3 p=fract(vec3(q.xyx)*vec3(.1031,.11369,.13787));
       p+=dot(p,p.yzx+19.19);
       return fract((p.x+p.y)*p.z);
     }
     float stone37(vec2 q){
       vec2 c=floor(q),d=fract(q);d=d*d*(3.-2.*d);
       return mix(mix(grain37(c),grain37(c+vec2(1,0)),d.x),mix(grain37(c+vec2(0,1)),grain37(c+1.),d.x),d.y);
     }
   `+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 q37=vec2(rockP.x+.28*rockP.z,rockP.y+.19*rockP.x+.31*rockP.z);
     float a37=stone37(q37*36.),b37=stone37(q37*106.+a37*2.);
     float fissure37=abs(fract(rockP.y*26.+rockP.x*4.1+.47*a37+.21*b37)-.5);
     float grit37=grain37(floor(q37*328.))-.5;
     float fade37=1.-smoothstep(.002,.013,length(fwidth(q37)));
     diffuseColor.rgb*=.65+.36*a37+.32*b37+fade37*(.36*grit37-.34*(1.-smoothstep(.0,.047,fissure37)));
   `)
 };
}
