// Batched woodwork. Coordinates are authored at explorer scale. A whole
// structure uses one indexed mesh plus one unlit mesh for lamps and windows.
function buildOutpost(ctx,plan,route){
 const {THREE:T,tank,terrain,env}=ctx,{s}=plan;
 const V=T.Vector3,cos=Math.cos,sin=Math.sin,pi=Math.PI,lite=window.RangerMesh.helmet[1].length<6500;
 const timber=0x824126,bark=0x593326,cedar=0xbc6a38,plank=0xd79354,oak=0xe9ab65,
       straw=0xf2c979,dark=0x372421,iron=0x263e42,glass=0x163f4a,brass=0xe2a74d,cream=0xffe0a4,
       red=0xce4932,rope=0xce9c5b,pine=0x116868,mint=0x42b5a0;
 // One four-quadrant atlas. Each part has its own local grain orientation.
 const atlas=new T.TextureLoader().load("./assets/grove.webp");
 atlas.anisotropy=lite?2:6;
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.74,map:atlas});
 if(!lite){mat.bumpMap=atlas;mat.bumpScale=.018}
 mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     vec3 texel=texture2D(map,vMapUv).rgb;
     float raw=dot(texel,vec3(.36,.54,.10));
     bool wood=vMapUv.y>.5, rightSide=vMapUv.x>.5;
     float center=wood?(rightSide?.37:.56):(rightSide?.78:.49);
     float strength=wood?(rightSide?1.75:2.15):(rightSide?1.35:1.55);
     vec3 tint=texel-vec3(raw);
     diffuseColor.rgb*=clamp(1.+strength*(raw-center),.31,1.52)*(1.+tint*.32);
   `)
 };
 ctx.pbr38?.light(mat);
 const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const land=new T.Group(),canoe=new T.Group(),paddle=new T.Group(),fire=new T.Group();
 tank.add(land,canoe,fire);canoe.add(paddle);
 const campLight=new T.PointLight(0xffaa4d,0,2.73,1.7),lamp=new T.PointLight(0xffc277,0,2.25,1.76);
 campLight.position.set(-6.44,1.21,4.31);lamp.position.set(-3.88,3.15,2.55);
 tank.add(campLight,lamp);
 let seed=31337;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function pack(){
   const pos=[],rgb=[],ix=[],uv=[],normal=[];
   return {pos,rgb,ix,uv,normal,finish(group,material){
     if(!ix.length)return;
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(ix);
     g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
     g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
     const m=new T.Mesh(g,material);m.receiveShadow=true;m.castShadow=!lite&&material===mat;group.add(m)
   }}
 }
 let batch=pack(),lights=pack();
 function finish(group){
   batch.finish(group,mat);lights.finish(group,glow);batch=pack();lights=pack()
 }
 function clean(group){while(group.children.length){const m=group.children[0];group.remove(m);m.geometry?.dispose()}}
 // Tile 0 ash, 1 bark, 2 leaf, 3 canvas. Inset UVs keep mipmaps inside each tile.
 const delta=(a,b)=>new V(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 function face(c,a,b,d,e=null,k=1,shine=false,tile=-1,st=null,normals=null){
   const {pos,rgb,ix,uv,normal}=shine?lights:batch,n=pos.length/3,col=new T.Color(c);
   const ab=delta(b,a),ad=delta(e||d,a);
   if(tile<0)tile=c===bark?1:[rope,cream,red,straw,brass,iron].includes(c)?3:0;
   if(!st){
     const w=ab.length(),h=ad.length(),seed=Math.abs(sin(a[0]*61+a[1]*27+a[2]*51));
     const u=Math.min(1,Math.max(w,h)*(tile===3?2.5:1.12)+.06);
     const v=Math.min(1,Math.min(w,h)*(tile===3?2.7:1.32)+.008);
     const x=(1-u)*seed,y=(1-v)*(1-seed);
     st=w>=h?[[x,y],[x+u,y],[x+u,y+v],[x,y+v]]:[[x,y],[x,y+v],[x+u,y+v],[x+u,y]];
   }
   const flat=ab.cross(ad).normalize();
   for(const [j,p] of (e?[a,b,d,e]:[a,b,d]).entries()){
     pos.push(...p);rgb.push(col.r*k,col.g*k,col.b*k);
     uv.push((tile%2)*.5+.016+.468*st[j][0],(tile<2?.5:0)+.016+.468*st[j][1]);
     const g=normals?normals[j]:flat;
     normal.push(g.x,g.y,g.z);
   }
   ix.push(n,n+1,n+2);if(e)ix.push(n,n+2,n+3)
 }
 // Rotate around z and then y.
 function box(c,x,y,z,w,h,d,rot=0,yaw=0,on=false){
   const p=[];
   for(let i=0;i<8;i++){
     const a=(i&1?.5:-.5)*w,b=(i&2?.5:-.5)*h,q=(i&4?.5:-.5)*d,l=a*cos(rot)-b*sin(rot);
     p.push([x+l*cos(yaw)+q*sin(yaw),y+b*cos(rot)+a*sin(rot),z+q*cos(yaw)-l*sin(yaw)])
   }
   // Chamfer every exposed edge on joinery rather than rounding in screen space.
   const cut=!on&&Math.max(w,h,d)>.10&&Math.min(w,h,d)>(lite?.035:.009)?Math.min(.010,Math.min(w,h,d)*.19):0;
   const rings=cut?p.map((v,j)=>[0,1,2].map(axis=>{
     const a=v.slice();
     for(let u=0;u<3;u++)if(u!==axis){
       const other=p[j^(1<<u)],f=cut/[w,h,d][u];
       for(let k=0;k<3;k++)a[k]+=(other[k]-v[k])*f
     }
     return a
   })):null;
   for(const [a,b,j,k,v,ax] of [[0,2,3,1,.95,2],[4,5,7,6,1,2],[0,4,6,2,.81,0],[5,1,3,7,.84,0],[2,6,7,3,1.09,1],[0,1,5,4,.55,1]]){
     const q=i=>cut?rings[i][ax]:p[i];
     face(c,q(a),q(b),q(j),q(k),v,on)
   }
   if(!cut)return;
   for(let i=0;i<8;i++){
     const q=rings[i];
     face(c,q[0],q[1],q[2],null,1.06);
     for(let ax=0;ax<3;ax++)if(!(i&(1<<ax))){
       const j=rings[i^(1<<ax)],a=(ax+1)%3,b=(ax+2)%3;
       face(c,q[a],q[b],j[b],j[a],1.11)
     }
   }
 }
 function beam(c,a,b,r,t=r,n=lite?5:7,on=false){
   const u=new V(...b).sub(new V(...a)).normalize();
   const v=new V().crossVectors(u,Math.abs(u.y)>.94?new V(1,0,0):new V(0,1,0)).normalize();
   const w=new V().crossVectors(u,v);
   let prev,next,old;
   if(r>.026)n=Math.max(n,lite?10:16);
   const len=delta(a,b).length(),long=Math.min(.96,len*1.5+.03);
   const base=Math.abs(sin(a[1]*31+a[0]*21))*(1-long);
   const tile=c===bark||r>.15?1:c===rope||on||c===iron||c===brass?3:0;
   for(let j=0;j<=n;j++){
     const angle=2*pi*j/n,d=v.clone().multiplyScalar(cos(angle)).addScaledVector(w,sin(angle));
     const one=a.map((x,k)=>x+r*d.getComponent(k)),two=b.map((x,k)=>x+t*d.getComponent(k));
     if(j){
       const f=base+long,v0=(j-1)/n,v1=j/n;
       face(c,prev,one,two,next,.98,on,tile,[[base,v0],[base,v1],[f,v1],[f,v0]],[old,d,d,old]);
       if(!lite||r>.03){face(c,a,one,prev,null,.78,on);face(c,b,next,two,null,1.12,on)}
     }
     prev=one;next=two;old=d
   }
 }
 function wire(c,a,b,sag,r,n=10){
   const points=[a];
   for(let j=1;j<=n;j++){
     const u=j/n,d=a.map((x,k)=>x+(b[k]-x)*u-(k===1?4*sag*u*(1-u):0));
     const prev=points[j-1];beam(c,prev,d,r,r,7);points.push(d);
     if(c===rope&&r>.012&&!lite){
       const axis=delta(d,prev).normalize(),x=new V(1,0,0),up=new V().crossVectors(axis,x);
       let last;
       for(let f=0;f<=8;f++){
         const angle=(j-1+f/8)*pi*3;
         const v=new V(...prev).lerp(new V(...d),f/8).addScaledVector(x,.91*r*cos(angle)).addScaledVector(up,.91*r*sin(angle)).toArray();
         if(last)beam(straw,last,v,r*.21,r*.21,4);
         last=v
       }
     }
   }
   return points
 }
 function bulb(x,y,z,r=.025){
   beam(iron,[x,y+.022,z],[x,y,z],r*.73,r*.73,6);
   beam(0xffe28b,[x,y,z],[x,y-r*1.35,z],r*.8,r,7,true);
   beam(0xffb94e,[x,y-r*1.35,z],[x,y-r*1.91,z],r,r*.38,7,true)
 }
 function post(x,y,z,h,r=.034){
   beam(timber,[x,y-.065,z],[x,y+h,z],r,r*.95,8);
   for(const d of [.012,.057])beam(rope,[x,y+h-d,z],[x,y+h-d-.019,z],r*1.15,r*1.15,7);
   beam(cedar,[x,y+h,z],[x,y+h+.028,z],r*1.17,r*.62,8)
 }
 function rail(a,b,h=.291){
   const n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/.45);
   let prev;
   for(let i=0;i<=n;i++){
     const p=a.map((x,k)=>x+(b[k]-x)*i/n);
     post(...p,h,.025);
     if(prev)for(const f of [.43,.94])beam(f>.6?oak:timber,[prev[0],prev[1]+h*f,prev[2]],[p[0],p[1]+h*f,p[2]],.019,.019,5);
     prev=p
   }
 }
 // Folded leaves with a raised midrib, drooping tips and matching vein coordinates.
 function leaf(base,tip,w,arch,fold,c,n,root=.03){
   const axis=delta(tip,base),cross=new V(axis.z,0,-axis.x).normalize();
   let prev;
   for(let i=0;i<=n;i++){
     const u=i/n,h=sin(u*pi),width=w*(root*(1-u)+.01+Math.pow(h,.71));
     const mid=new V(...base).addScaledVector(axis,u);mid.y+=arch*h;
     const row=[-1,0,1].map(k=>{
       const q=mid.clone().addScaledVector(cross,width*k);
       q.y-=Math.abs(k)*fold*h;return q.toArray()
     });
     if(prev)for(let k=0;k<2;k++){
       const left=k*.5,right=left+.5,t=(i-1)/n;
       face(c,prev[k],row[k],row[k+1],prev[k+1],(.74+.34*u)*(k?1:.92),false,2,[[t,left],[u,left],[u,right],[t,right]])
     }
     prev=row
   }
 }
 function leafy(x,y,z,size,pal,n){
   for(let i=0;i<n;i++){
     const a=i*2.4,len=(.56+.59*random())*size,w=.21*len,u=.47*len*random();
     leaf([x,y,z],[x+len*cos(a),y+u-.39*len,z+len*sin(a)],w,.29*len,w*.36,pal[i%pal.length],lite?4:7)
   }
 }
 function trailing(x,y,z,length){
   const count=Math.ceil(length/.088);
   let a=[x,y,z];
   for(let j=1;j<=count;j++){
     const b=[x+.043*sin(j*.8),y-j*length/count,z+.052*cos(j*.82)];
     beam(0x56672d,a,b,.007,.006,5);
     const k=j%2?-1:1,t=.126*(1-.4*j/count);
     leaf(b,[b[0]+k*t,b[1]-.1,b[2]-.073],.054,.046,.016,j%3?0x5c8d39:0xa6b749,lite?3:5,.18);
     a=b
   }
 }
 function planter(x,y,z){
   beam(0xad4830,[x,y,z],[x,y+.1,z],.05,.073,9);
   beam(0xec8c50,[x,y+.085,z],[x,y+.105,z],.078,.078,10);
   leafy(x,y+.105,z,.14,[0x459551,0x92c643,0x307c55],13);
   for(let j=0;j<4;j++)beam(j%2?red:0xffc449,[x+.07*cos(2*j),y+.15,z+.07*sin(2*j)],[x+.07*cos(2*j),y+.18,z+.07*sin(2*j)],.016,.025,5)
 }
 function bunting(a,b,sag,n){
   const points=wire(dark,a,b,sag,.005,n);
   for(let j=1;j<points.length-1;j++){
     const [x,y,z]=points[j],q=points[j+1],w=.38;
     if(j%2)bulb(x,y,z,.019);
     else face([red,straw,mint][(j/2)%3],[x+(q[0]-x)*w,y,z+(q[2]-z)*w],[x-(q[0]-x)*w,y,z-(q[2]-z)*w],[x+.03,y-.117,z+.02])
   }
 }
 function deck(x,y,z,w,d){
   const count=Math.ceil(d/.136);
   for(let j=0;j<count;j++){
     const zz=z-d/2+(j+.5)*d/count;
     box([cedar,plank,0xc77a41,0xe5a15a][j%4],x,y-.03,zz,w,.06,d/count-.005);
     if(!lite)for(const q of [-1,1])box(iron,x+q*(w/2-.087),y+.001,zz,.015,.004,.015)
   }
   for(const q of [-1,1])box(timber,x+q*(w/2-.093),y-.104,z,.097,.107,d+.08)
 }
 const y=OUTPOST.deck,bx=OUTPOST.x;
 function tree(){
   const x=-3.66,z=3.56;
   beam(bark,[x,terrain(x,z)-.18,z],[x,2.85,z],.38,.252,18);
   for(let i=0;i<9;i++){
     const a=i*2.4,u=cos(a),v=sin(a),ex=x+.78*u,ez=z+.72*v;
     beam(bark,[x+.206*u,2.46,z+.2*v],[x+.35*u,1.29,z+.35*v],.064,.108);
     beam(bark,[x+.35*u,1.29,z+.35*v],[ex,terrain(ex,ez)-.04,ez],.11,.024)
   }
   beam(bark,[x,3.92,z],[x+.07,5.16,z],.256,.13,10);
   for(let i=0;i<11;i++){
     const a=i*2.4,k=x+.58*cos(a),l=z+.63*sin(a);
     beam(i%2?0x6b3b29:0x4d3223,[x+.2*cos(a),1.9,z+.2*sin(a)],[k,terrain(k,l)-.05,l],.108,.045);
     const b=[x+1.1*cos(a),4.68+random()*.65,z+.92*sin(a)];
     beam(bark,[x,4.16,z],b,.13,.047);
     for(let j=0;j<(lite?2:3);j++){
       const d=[b[0]+.45*cos(j*1.66),b[1]+random()*.24,b[2]+.45*sin(j*1.66)];
       beam(bark,b,d,.045,.017);
       leafy(...d,.68,[0x217259,0x468539,0x75a43c,0x3a854a],lite?8:13);
     }
   }
   // Posts bear on stepped shoes. Both sets of knee braces terminate in a ledger.
   for(const x of [-5.02,-3.24])box(0x673921,x,y-.137,3.14,.142,.159,2.04);
   for(const z of [2.36,3.14,3.92])box(0x794223,-4.13,y-.142,z,2.19,.143,.139);
   for(const x of [-5.02,-3.24])for(const z of [2.36,3.92]){
     const h=terrain(x,z),dx=x<-4?1:-1,dz=z<3?1:-1;
     box(0x534937,x,h-.012,z,.31,.235,.314,0,.052*dx);
     box(0x938673,x,h+.126,z,.269,.082,.249);
     beam(0x71452b,[x,h+.16,z],[x,y-.152,z],.096,.078,12);
     for(const yc of [h+.192,h+.295,y-.264,y-.872]){
       beam(iron,[x,yc-.026,z],[x,yc+.026,z],.103,.103,12);
       for(const q of [-1,1])beam(brass,[x,yc,z+q*.09],[x,yc,z+q*.11],.012)
     }
     for(const [u,v] of [[dx,0],[0,dz]]){
       const k=x+u*.563,l=z+v*.563;
       beam(0xa06333,[x,y-.816,z],[k,y-.159,l],.062,.069);
       box(0x502f20,k,y-.222,l,u?.19:.131,.075,u?.132:.19);
       beam(iron,[k+.078*v,y-.152,l+.078*u],[k-.078*v,y-.152,l-.078*u],.019)
     }
     for(let n=0;n<4;n++)beam(rope,[x,y-.32-n*.018,z],[x,y-.336-n*.018,z],.091,.091,12)
   }
   deck(-4.10,y,3.14,2.30,2);
   for(const x of [-5.20,-3.0])rail([x,y,2.2],[x,y,4.07]);
   for(const z of [2.2,4.07])rail([-4.41,y,z],[-3.04,y,z]);
   rail([-5.2,y,2.2],[-5.04,y,2.2]);
   if(!s.built.span)rail([-5.04,y,2.2],[-4.41,y,2.2]);
   // Ladder on the south face, with twisted rope and brass-capped rails.
   for(const q of [-1,1])beam(oak,[bx+.153*q,.74,4.27],[bx+.153*q,y+.22,4.085],.026);
   for(let n=0;n<=14;n++){
     const z=4.28-.167*n/14;
     beam(plank,[bx-.17,.866+n*.131,z],[bx+.17,.866+n*.131,z],.022)
   }
   const cx=-3.865,f=2.8,r=3.84;
   // Horizontal clapboard, with apertures for the door and picture windows.
   for(let j=0;j<10;j++){
     const h=y+.036+j*.071,c=[0xb56634,0x9b512e,0xbb6937][j%3];
     for(const q of [-1,1]){
       if(j>1&&j<7){
         for(const z of [3.005,3.635])box(c,cx+q*.58,h,z,.046,.068,.416);
       }else box(c,cx+q*.58,h,3.32,.046,.068,1.075);
       if(j<7)box(c,cx+q*.382,h,f,.405,.068,.05);
     }
     if(j>=7)box(c,cx,h,f,1.19,.068,.05);
     box(c,cx,h,r,1.19,.068,.05);
   }
   for(const z of [f-.028,r+.028]){
     face(plank,[cx-.608,y+.707,z],[cx+.608,y+.707,z],[cx,y+1.22,z]);
     for(const q of [-1,1]){
       box(bark,cx+q*.582,y+.36,z,.071,.745,.078);
       box(straw,cx+q*.2,y+.242,z,.047,.50,.071);
       beam(oak,[cx,y+1.192,z],[cx+q*.674,y+.642,z],.055,.055,6)
     }
   }
   box(oak,cx,y+.527,f-.03,.50,.059,.093);
   box(0xa6462c,cx,y+.006,2.695,.40,.011,.18);
   for(const q of [-1,1]){
     const x=cx+q*.584;
     box(glass,x,y+.322,3.32,.036,.35,.42);
     for(const k of [-1,1])for(const j of [-1,1])box(0xffc674,x,y+.324+.074*k,3.32+.091*j,.048,.13,.161,0,0,true);
     for(const d of [0,.5,1])box(cream,x,y+.15+.35*d,3.32,.074,.018,.456);
     for(const d of [-.20,0,.20])box(cream,x,y+.325,3.32+d,.074,.35,.022);
     box(timber,x,y+.132,3.32,.142,.038,.5);
   }
   for(const z of [2.733,3.917]){
     const side=z<3?-1:1;
     beam(brass,[cx,y+.826,z],[cx,y+.826,z+side*.025],.135,.135,20);
     beam(0xffd478,[cx,y+.826,z+side*.026],[cx,y+.826,z+side*.034],.105,.105,20,true);
     for(const a of [0,pi/2])box(bark,cx,y+.826,z+side*.04,.218,.014,.018,a);
   }
   // A continuous roof beneath overlapping scalloped leaf scales.
   for(const q of [-1,1]){
     const c=s.roof?0xad4525:0x124a43;
     face(c,[cx,y+1.22,2.56],[cx+q*.735,y+.58,2.56],[cx+q*.735,y+.58,4.08],[cx,y+1.22,4.08]);
     const colors=s.roof?[0xb85029,0xce612c,0xbb5228,0xe0773b]:[0x17695a,0x208672,0x2b806b,0x337e58];
     for(let i=0;i<6;i++)for(let j=0;j<9;j++){
       const k=i/6,z=2.64+j*.17+.018*(i%2),l=.165+random()*.023;
       const x=cx+q*.716*k,h=y+1.26-.634*k+.03*sin(pi*k);
       leaf([x,h,z],[x+q*l,h-.88*l+.027,z+.02*sin(i+j)],.102,.024,.022,colors[Math.floor(random()*4)],lite?5:8,.78)
     }
     for(const z of [2.553,4.083]){
       box(timber,cx+q*.366,y+.939,z,.995,.092,.071,-q*.71);
       box(cream,cx+q*.366,y+.963,z+(z<3?-.039:.039),1.006,.031,.018,-q*.71)
     }
     beam(timber,[cx+q*.715,y+.611,2.52],[cx+q*.715,y+.611,4.10],.035);
   }
   beam(cedar,[cx,y+1.255,2.51],[cx,y+1.255,4.1],.056,.056,10);
   box(iron,-3.46,y+1.047,3.02,.147,.53,.148);box(timber,-3.46,y+1.33,3.02,.211,.075,.212);
   bunting([-4.57,y+.57,2.59],[-3.17,y+.57,2.59],.076,12);
   for(const x of [-4.17,-3.57])bulb(x,y+.48,2.735,.044);
   planter(-3.23,y,2.4);planter(-4.33,y,2.62);
   // Ferns growing out of the frame and two strings of shelter ivy.
   for(const [a,b,len] of [[-3.1,2.17,.87],[-3.3,2.17,.54],[-5.21,3.07,1.12],[-5.21,3.23,.65],[-4.37,2.14,.51],[-3.27,3.48,.46]]){
     trailing(a,y+.07,b,len);leafy(a,y+.066,b,.174,[0x668639,0x869934,0x36703e],8)
   }
   for(const q of [-1,1]){
     const x=cx+.256*q;
     beam(brass,[x,y+.04,2.74],[x,y+.4,2.74],.009);
     beam(brass,[x,y+.385,2.74],[cx+.128*q,y+.495,2.74],.009);
   }
   // Walk-in room with bed, desk, stool, lamp, and folded blanket.
   box(timber,-4.215,y+.067,3.576,.305,.135,.47);
   box(cream,-4.215,y+.15,3.576,.31,.062,.472);
   box(pine,-4.215,y+.182,3.501,.308,.049,.316);
   box(straw,-4.215,y+.203,3.742,.261,.048,.10);
   box(cedar,-3.455,y+.23,3.59,.187,.041,.395);
   for(const z of [3.433,3.741])box(bark,-3.445,y+.109,z,.154,.218,.033);
   box(cream,-3.46,y+.255,3.575,.141,.011,.084,0,.24);bulb(-3.45,y+.35,3.7,.046);
   if(s.flags===7){
     beam(brass,[-5.13,y,2.32],[-5.13,y+.76,2.32],.012);
     face(red,[-5.13,y+.76,2.32],[-5.13,y+.57,2.32],[-5.42,y+.66,2.28]);
   }
 }
 function bridge(){
   const {south,north}=OUTPOST,len=south-north;
   deck(bx,y,-2.08,1.18,1);
   for(const q of [-1,1]){
     const x=bx+.52*q;
     beam(timber,[x,terrain(x,-1.7)-.12,-1.7],[x,y,-1.7],.062);
     rail([x,y,-2.48],[x,y,-1.6]);
     for(const z of [south,north]){
       post(bx+q*.292,y,z,.585,.045);bulb(bx+q*.292,y+.67,z,.037)
     }
   }
   const n=32;
   for(let i=0;i<n;i++){
     const z=north+len*(i+.5)/n;
     box([0xbc6936,0xe4a356,0xa85a33,0xca8349][i%4],bx,bridgeLevel(z)-.023,z,.588+random()*.05,.042,len/n-.009);
     if(!lite)for(const q of [-1,1])box(iron,bx+q*.218,bridgeLevel(z),z,.015,.008,.017)
   }
   for(const q of [-1,1]){
     const x=bx+q*.29;
     for(const [dy,sag,r] of [[-.048,.39,.023],[.50,.53,.019],[.287,.445,.009]]){
       wire(rope,[x,y+dy,north],[x,y+dy,south],sag,r,24)
     }
     for(let i=1;i<16;i++){
       const u=i/16,z=north+u*len,h=y+.50-.53*4*u*(1-u);
       beam(i%4?rope:timber,[x,bridgeLevel(z)-.058,z],[x,h+.019,z],i%4?.009:.021);
       if(i%4===0)bulb(x+q*.035,h,z,.028)
     }
   }
   for(const q of [-1,1])post(bx+q*.415,y,-2.18,.886,.039);
   box(pine,bx,y+.875,-2.18,1.08,.091,.16);
   box(oak,bx,y+.942,-2.18,1.18,.046,.19);
   bunting([bx-.41,y+.789,-2.18],[bx+.41,y+.789,-2.18],.11,8)
 }
 function pier(){
   for(let i=0;i<11;i++){
     const z=1.35+i*.112,h=.482+.30*i/10;
     box(i%2?plank:cedar,-6.06,h-.035,z,.69,.071,.109);
     if(i%5===0)for(const q of [-1,1]){
       const x=-6.06+q*.29;
       beam(bark,[x,terrain(x,z)-.05,z],[x,h+.065,z],.043);
       post(x,h,z,i===0?.22:.077,.039);
       if(!i)bulb(x,h+.282,z,.029)
     }
   }
   // Reed marker at the lily cove. The pennant doubles as a destination in first person.
   const b=route.sample(OUTPOST.bay,0);
   if(b){
     const x=b.x+.19,z=b.z+.687;
     beam(timber,[x,terrain(x,z)-.12,z],[x,b.y+.795,z],.024);
     face(red,[x,b.y+.77,z],[x,b.y+.54,z],[x-.285,b.y+.645,z-.06]);
     beam(cream,[x,b.y+.47,z],[x,b.y+.516,z],.038);
     bulb(x,b.y+.91,z,.046);
   }
 }
 function camp(){
   const x=-6.44,z=4.31,h=terrain(x,z);
   for(let j=0;j<11;j++){
     const a=j*2*pi/11;
     beam(j%2?0x847665:0x5c5850,[x+.216*cos(a),h-.033,z+.216*sin(a)],[x+.217*cos(a),h+.083,z+.217*sin(a)],.073,.055,6)
   }
   for(let j=0;j<6;j++){
     const a=j*pi/3;
     beam(timber,[x+.164*cos(a),h+.016,z+.164*sin(a)],[x-.08*cos(a),h+.137,z-.08*sin(a)],.029);
   }
   for(const d of [-.42,.42]){
     beam(cedar,[x-.24,h+.126,z+d],[x+.24,h+.126,z+d],.079,.079,10);
     for(const q of [-1,1])box(bark,x+.16*q,h+.052,z+d,.081,.197,.122)
   }
   const a=-6.54,b=3.4;
   for(const q of [-1,1])for(const k of [-1,1])post(a+q*.41,.77,b+k*.306,.666,.019);
   for(const q of [-1,1])for(let j=0;j<6;j++){
     const u=a-.493+j*.164;
     face(j%2?0xeab155:cream,[u,1.621,b],[u+.164,1.621,b],[u+.164,1.427,b+q*.384],[u,1.427,b+q*.384]);
   }
   bunting([a-.402,1.423,b+.321],[a+.402,1.423,b+.321],.056,8);
   box(plank,a,.97,b,.66,.052,.302);
   for(const q of [-1,1])box(bark,a+q*.27,.89,b,.075,.192,.269);
   box(cream,a,1.002,b,.26,.011,.173,0,.33);
   box(iron,a+.18,1.034,b+.064,.066,.081,.071);
   box(cedar,a-.21,1.027,b-.038,.114,.066,.146);
   leafy(-6.98,.8,4.23,.353,[0x36864b,0x58982d,0xa4b54d],14)
 }
 function makeBoat(){
   // Hollow cedar hull in local coordinates, bow toward +Z.
   const n=lite?16:28;
   function rib(t,q){
     const w=.173*Math.pow(Math.max(0,sin(pi*t)),.68)+.004,z=(t-.5)*1.135;
     const y=.091+.10*(2*t-1)**4;
     return [[0,-.048,z],[w*q*.62,-.026,z],[w*q*.88,.032,z],[w*q,y-.025,z],[w*q,y,z],[w*q*.90,y+.008,z],[w*q*.80,.038,z],[0,-.015,z]]
   }
   for(let i=0;i<n;i++)for(const q of [-1,1]){
     const a=rib(i/n,q),b=rib((i+1)/n,q);
     for(let j=0;j<a.length-1;j++)face([bark,cedar,pine,red,oak,timber,plank][j],a[j],a[j+1],b[j+1],b[j]);
     beam(cream,a[4],b[4],.007,.007,5)
   }
   for(const z of [-.31,0,.33])box(cedar,0,.062,z,z===0?.312:.213,.028,.095);
   box(0x985836,0,.123,-.302,.144,.101,.146);
   for(let k=0;k<4;k++){
     const r=.018+k*.011;
     for(let i=0;i<18;i++){
       const f=pi*i/9,a=pi*(i+1)/9;
       beam(rope,[r*cos(f),.086,-.178+r*sin(f)],[r*cos(a),.086,-.178+r*sin(a)],.005,.005,5)
     }
   }
   for(const q of [-1,1])box(cream,q*.046,.126,-.302,.017,.106,.15);
   post(0,.16,.494,.118,.012);bulb(0,.31,.494,.028);
   finish(canoe);
   beam(oak,[0,-.305,0],[0,.312,0],.011,.009,7);
   box(timber,0,.312,0,.074,.018,.02);
   box(cedar,0,-.244,0,.094,.173,.017);
   box(mint,0,-.295,0,.096,.026,.019);
   finish(paddle)
 }
 // Paired rings expand from the hull while it displaces the surface.
 const wake=new T.Group();
 tank.add(wake);
 const ripple=new T.RingGeometry(.97,1,lite?36:60);
 for(let j=0;j<3;j++){
   const ring=new T.Mesh(ripple,new T.MeshBasicMaterial({color:0xc6fff3,transparent:true,depthWrite:false,side:T.DoubleSide}));
   ring.rotation.x=-pi/2;ring.renderOrder=4;wake.add(ring)
 }
 function rebuild(){
   clean(land);seed=31337;
   if(s.built.house)tree();
   if(s.built.span)bridge();
   if(s.built.boat)pier();
   if(s.built.fire)camp();
   finish(land);
   // Only the optional lamp changes. The glass remains warm in daylight.
   glow.color.setHex(s.lamp?0xffffff:0x543a30);
 }
 makeBoat();
 for(let i=0;i<13;i++){
   const a=i*2.399,r=.113*(1-i/15),h=.18+.133*random(),x=r*cos(a),z=r*sin(a);
   let last=[x,0,z],rad=.036;
   for(let k=1;k<=6;k++){
     const f=k/6,next=[x*(1-f)+.046*f*sin(a+4*f),f*h,z*(1-f)+.027*f*cos(a+6*f)];
     const w=(.049+.016*sin(f*5))*(1-f)+.001;
     beam(k<2?0xf75a19:k<4?0xff9922:0xffdf71,last,next,rad,w,7,true);
     last=next;rad=w
   }
 }
 finish(fire);fire.position.set(-6.44,terrain(-6.44,4.31)+.04,4.31);
 const sparks=new T.BufferGeometry(),sp=new T.BufferAttribute(new Float32Array(54),3);
 sparks.setAttribute('position',sp);
 const embers=new T.Points(sparks,new T.PointsMaterial({color:0xffbc50,size:.012,transparent:true,opacity:.87,depthWrite:false}));
 embers.frustumCulled=false;fire.add(embers);
 rebuild();
 function animate(t,aboard,phase,rowing){
   const {at,side}=route.state,b=s.built;
   canoe.visible=!!(b.boat&&at);
   wake.visible=canoe.visible;
   if(canoe.visible){
     wake.position.set(at.x,at.y+.008,at.z);wake.rotation.y=pi-at.heading;
     wake.children.forEach((ring,j)=>{
       const q=(t*.52+j/3)%1;
       ring.scale.set(.172+q*.22,.535+.18*q,1);
       ring.position.z=-q*.38*rowing;
       ring.material.opacity=(.26+rowing*.45)*(1-q)
     });
     canoe.position.set(at.x,at.y+.007*sin(t*2.4),at.z);
     canoe.rotation.set(.016*sin(1.9*t),pi-at.heading,-.027*sin(t*2.31)-.072*side,'YXZ');
     paddle.position.set(aboard?.162:.08,aboard?.19:.10,aboard?.068+.116*sin(phase)*rowing:0);
     paddle.rotation.set(aboard?.41*sin(phase+.76)*rowing:pi/2,0,aboard?.39+.17*cos(phase)*rowing:0);
   }
   fire.visible=!!(b.fire&&s.lamp);fire.scale.y=.91+.12*sin(t*14)+.043*sin(t*31);
   if(fire.visible){
     fire.rotation.y=.18*sin(t*11)+.19*cos(t*6);
     for(let j=0;j<sp.count;j++){
       const u=(t*.68+j*.618)%1;sp.setXYZ(j,.083*sin(3*j+u*4)+u*u*.17,.092+u*.44,.104*cos(2*j+2*u))
     }
     sp.needsUpdate=true
   }
   campLight.intensity=fire.visible?.48+.08*sin(t*9):0;
   lamp.intensity=b.house&&s.lamp?.32+.32*(1-env.daylight):0;
 }
 animate(0,false,0,0);
 return {animate,rebuild};
}
