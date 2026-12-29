// A swimmer occupies a volume. Intersect the safe depth at several cross
// sections instead of checking just the water height at the animal's origin.
function swimSpace(terrain,water,obstacles){
 const space={bottom:-Infinity,top:Infinity};
 function begin(){space.bottom=-Infinity;space.top=Infinity}
 function sample(x,z,r,h){
   if(Math.abs(x)+r>17.94||Math.abs(z)+r>10.94)return false;
   let floor=terrain(x,z),surface=water(x,z);
   if(surface-floor<=2*h)return false;
   for(const obj of obstacles){
     if((x-obj.x)**2+(z-obj.z)**2>(r+obj.r*(obj.rock?1.22:1))**2)continue;
     if(obj.top==null)return false;
     floor=Math.max(floor,obj.top);
   }
   for(let i=0;i<4;i++){
     const a=x+(i===0?r:i===1?-r:0),b=z+(i===2?r:i===3?-r:0);
     floor=Math.max(floor,terrain(a,b));surface=Math.min(surface,water(a,b));
   }
   space.bottom=Math.max(space.bottom,floor+h+.012);
   space.top=Math.min(space.top,surface-h-.018);
   return space.bottom<=space.top;
 }
 function fit(y){return Math.min(space.top,Math.max(space.bottom,y))}
 function capsule(x,z,dx,dz,scale){
   begin();
   for(const k of [-.32,-.21,-.10,0,.11,.225]){
     const fin=k<-.22;
     if(!sample(x+dx*k*scale,z+dz*k*scale,(fin?.112:.082)*scale,.111*scale))return false;
   }
   return true;
 }
 function fitsLarva(x,z,scale){
   begin();return sample(x,z,.055*scale,.043*scale);
 }
 function larva(t,points){
   const s=t.scale;
   function check(){
     begin();
     for(let i=0;i<points.length;i+=2){
       const p=points[i];
       if(!sample(p.x,p.z,(i<6?.052:.029)*s,.043*s))return false;
     }
     const end=points[points.length-1];
     return sample(end.x,end.z,.019*s,.023*s);
   }
   if(!check()){
     // Hatching, moving a specimen, an old save or a drying pool can strand
     // part of the tail. Find a nearby wet pose and reset the stale trail.
     const x=t.x,z=t.z;
     let found=false;
     for(let n=0;n<73&&!found;n++){
       const a=n*2.399963,dist=n===0?0:.064*Math.ceil(n/8)**1.45;
       const xx=x+Math.cos(a)*dist,zz=z+Math.sin(a)*dist;
       if(!fitsLarva(xx,zz,s))continue;
       const heading=n===0?t.h:a+Math.PI;
       for(let i=0;i<points.length;i++){
         const d=.22*s*i/(points.length-1);
         points[i].set(xx-d*Math.cos(heading),0,zz-d*Math.sin(heading));
       }
       if(!check())continue;
       t.x=xx;t.z=zz;t.h=heading;t.trail.reset(xx,zz,heading);found=true;
     }
     if(!found)return false;
   }
   const y=fit(water(t.x,t.z)-.13-.028*Math.sin(t.ph*1.4));
   for(const p of points)p.y=y;
   t.y=y;return true;
 }
 return {capsule,fitsLarva,larva,fit};
}

function larvaSection(u,scale,out){
 const head=u<.38;
 const f=head?Math.sin(Math.PI*(.08+.82*u/.38)):1-(u-.38)/.62;
 out.r=scale*(head?.036*Math.pow(f,.62):.018*f+.001);
 out.fy=head?.77:1.22+.86*Math.sin((u-.38)*Math.PI/.62);
 out.fz=head?1:.15+.43*f**3;
}

// Build a shared, UV-mapped tetra. The skin is continuous from tail stock to lip.
function tetraModel(T,lite,shape,hunter=false){
 const group=new T.Group();
 const profile=[[-.207,.021,.011],[-.164,.026,.016],[-.114,.044,.028],[-.042,.066,.044],
                [.033,.073,.049],[.108,.062,.043],[.153,.05,.035],[.212,.019,.013],[.227,.005,.003]];
 if(hunter)for(const p of profile){p[1]*=1.19;p[2]*=1.15}
 const curve=new T.CatmullRomCurve3(profile.map(v=>new T.Vector3(...v)),false,'catmullrom',.48);
 const pos=[],uv=[],index=[],n=lite?20:40,m=lite?16:32;
 for(let i=0;i<=n;i++){
   const p=curve.getPoint(i/n);
   for(let j=0;j<=m;j++){
     const a=(j/m-.5)*Math.PI*2;
     pos.push(p.x,p.y*Math.cos(a)+.004,p.z*Math.sin(a));
     uv.push(i/n,j/m);
     if(i<n&&j<m){
       const k=i*(m+1)+j,d=k+m+1;
       index.push(k,d,k+1,d,d+1,k+1);
     }
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);geo.computeVertexNormals();
 const canvas=document.createElement('canvas'),w=canvas.width=lite?256:512,h=canvas.height=w/2;
 const paint=canvas.getContext('2d');paint.scale(w,h);
 const base=paint.createLinearGradient(0,0,0,1);
 for(const [v,c] of [[0,'#fff7db'],[.16,'#c0caba'],[.23,'#779e9e'],[.28,'#16577f'],[.37,'#153445'],[.5,'#30605c']]){
   base.addColorStop(v,c);if(v<.5)base.addColorStop(1-v,c);
 }
 paint.fillStyle=base;paint.fillRect(0,0,1,1);
 for(let k=0;k<2;k++){
   paint.save();if(k){paint.translate(0,1);paint.scale(1,-1)}
   const flame=paint.createLinearGradient(0,0,.57,0);
   flame.addColorStop(0,'#f54a21');flame.addColorStop(.6,'#e7181f');flame.addColorStop(1,'#fe625000');
   paint.fillStyle=flame;paint.fillRect(0,.095,.58,.168);
   const strip=paint.createLinearGradient(0,.215,0,.307);
   for(const [v,c] of [[0,'#0d294d'],[.19,'#0b67c5'],[.41,'#08cbfe'],[.56,'#befff0'],[.79,'#1eccea'],[1,'#064da2']])strip.addColorStop(v,c);
   paint.fillStyle=strip;paint.beginPath();paint.moveTo(.035,.26);paint.quadraticCurveTo(.39,.318,.893,.281);
   paint.lineTo(.82,.228);paint.quadraticCurveTo(.53,.244,.035,.26);paint.fill();
   paint.lineWidth=.0026;
   for(let j=2;j<15;j++)for(let i=1;i<24;i++){
     const x=(i+.5*(j%2))*.03,y=.05+j*.025;
     paint.strokeStyle=j%2?'#e5f9f54d':'#011e401f';paint.beginPath();
     paint.moveTo(x,y);paint.quadraticCurveTo(x-.017,y+.012,x,y+.025);paint.stroke();
   }
   paint.strokeStyle='#08454899';paint.lineWidth=.007;paint.beginPath();
   paint.moveTo(.695,.34);paint.quadraticCurveTo(.63,.217,.76,.115);paint.stroke();paint.restore();
 }
 if(hunter){
   const warm=paint.createLinearGradient(0,0,0,1);
   for(const [k,c] of [[0,'#fff4ce'],[.14,'#ffc948'],[.26,'#fa8620'],[.37,'#116869'],[.5,'#093a49']]){
     warm.addColorStop(k,c);if(k<.5)warm.addColorStop(1-k,c)
   }
   paint.fillStyle=warm;paint.fillRect(0,0,1,1);
   for(const side of [0,1]){
     paint.save();if(side){paint.translate(0,1);paint.scale(1,-1)}
     function spot(x,y,w,h,c){paint.fillStyle=c;paint.beginPath();paint.ellipse(x,y,w,h,-.25,0,6.29);paint.fill()}
     for(let n=0;n<6;n++)spot(.13+n*.128,.38,.036,.16,'#0125309e');
     spot(.49,.275,.079,.089,'#f7db58');spot(.49,.275,.066,.078,'#092439');
     for(let j=0;j<6;j++)for(let i=0;i<14;i++)spot(.12+(i+.5*(j%2))*.054,.14+j*.047,.009,.013,(j+i)%3?'#87f4de':'#147b8d');
     spot(.77,.283,.028,.16,'#17282e');paint.restore();
   }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const body=new T.Mesh(geo,new T.MeshStandardMaterial({map,roughness:.28,metalness:.17,side:T.DoubleSide}));
 group.add(body);
 const details=shape();
 for(const s of [-1,1]){
   details.oval(0xffdb6d,.151,.013,s*(hunter?.038:.033),.022,.022,.009,0,false);
   details.oval(0x08131d,.153,.013,s*(hunter?.044:.039),.016,.016,.008,0,false);
   details.oval(0xebffff,.159,.02,s*(hunter?.051:.046),.004,.004,.002,0,false);
   details.tendon(0x4d3831,.0018,[[.226,.001,0],[.213,0,.014*s],[.193,-.004,.022*s]]);
 }
 details.mesh(group);
 // Ray fans keep the dorsal, anal, paired pectorals and forked tail thin.
 const vertices=[],colors=[],faces=[];
 function fan(origin,rim,c){
   const k=vertices.length/3,col=new T.Color(c);vertices.push(...origin);colors.push(col.r,col.g,col.b);
   rim.forEach((q,i)=>{
     vertices.push(...q);const lum=i%2?.62:1.24;colors.push(lum*col.r,lum*col.g,lum*col.b);
     if(i)faces.push(k,k+i,k+i+1);
   });
 }
 if(hunter){
   for(let i=0;i<11;i++){
     const x=.104-i*.022,h=.088+.014*Math.sin(.25*i);
     fan([x,.047,0],[[x-.026,h,0],[x-.041,h-.02,0],[x-.062,.047,0]],i%2?0xf8b524:0xff832d)
   }
 }else fan([.035,.058,0],[[-.008,.107,0],[-.043,.1,0],[-.068,.082,0],[-.082,.048,0]],0x72bcb1);
 fan([-.04,-.049,0],[[-.097,-.089,0],[-.126,-.067,0],[-.16,-.024,0]],0xf6864b);
 for(const s of [-1,1]){
   fan([.102,-.013,.034*s],[[.041,-.018,.078*s],[.033,-.039,.072*s],[.062,-.049,.055*s]],0xc5e3cb);
   fan([-.168,.003,0],[[-.206,.024*s,0],[-.264,.075*s,0],[-.313,.085*s,0],
       [-.299,.058*s,0],[-.28,.032*s,0],[-.251,.006*s,0],[-.248,0,0]],hunter?0xf7b03d:0xf6875b);
 }
 const fins=new T.BufferGeometry();
 fins.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 fins.setAttribute('color',new T.Float32BufferAttribute(colors,3));fins.setIndex(faces);fins.computeVertexNormals();
 group.add(new T.Mesh(fins,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.72,depthWrite:false})));
 // Each individual bends its own vertex buffer. Share textures and materials.
 return function spawn(){
   const fish=group.clone(),targets=[fish.children[0],fish.children[2]].map(mesh=>{
     mesh.geometry=mesh.geometry.clone();
     const pos=mesh.geometry.attributes.position;
     pos.setUsage(T.DynamicDrawUsage);
     return [pos,pos.array.slice()];
   });
   fish.flex=phase=>{
     for(const [pos,rest] of targets){
       for(let i=0;i<rest.length;i+=3){
         const t=Math.max(0,(.076-rest[i])/.39);
         pos.array[i+2]=rest[i+2]+.086*t*t*Math.sin(phase-3.7*t);
       }
       pos.needsUpdate=true;
     }
   };
   return fish;
 };
}
