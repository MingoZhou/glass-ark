// All controls and actors operate on the active game scene, without a second renderer.
function startTrail(ctx) {
 const {THREE:T,mode,tank,scene,camera,env,terrain,water,obstacles,store,listen,weather,animals}=ctx;
 const wildlife=fieldAnimals(ctx);
 if(ctx.away40&&wildlife.ecosystem?.life){
   const river=wildlife.ecosystem.life,old=river.s.born,adult=river.s.grown;
   river.tick(ctx.away40,null);
   const born=river.s.born-old,grown=river.s.grown-adult;
   const text='离开期间 · '+(born||grown?'河里孵化 '+born+' 尾，长成 '+grown+' 尾':'河流平稳，有 '+river.s.pools.filter(p=>p.nest).length+' 处卵床在孵化');
   ctx.ledger.notes[0].lines.unshift(text);ctx.awayReport40(text)
 }
 const V=T.Vector3,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const hero=new T.Group(),parts={};
 const suitMaterial=new T.MeshStandardMaterial({roughness:.73,metalness:.035,vertexColors:true});
 // Micro-weave in bind space stays fixed to the fabric while limbs move.
 suitMaterial.onBeforeCompile=shader=>{
   shader.vertexShader='attribute float cloth38;varying float fibre38;varying vec3 stitchPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n stitchPos=position;fibre38=cloth38;');
   shader.fragmentShader='varying float fibre38;varying vec3 stitchPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 coords=vec2(stitchPos.x+stitchPos.z*.86,stitchPos.y-stitchPos.z*.54)*820.;
     float atten=1.-smoothstep(.44,2.9,length(fwidth(coords)));
     float weave=.054*cos(coords.x)*sin(coords.y)+.036*sin(coords.y*1.6);
     diffuseColor.rgb*=1.+atten*weave*fibre38;
     diffuseColor.rgb*=.93+.07*smoothstep(-.08,.14,stitchPos.y);
   `)
 };
 ctx.pbr38?.light(suitMaterial);
 const portrait=window.FaceUV39;
 if(portrait) dress39(ctx,suitMaterial);
 let faceIndex=0;
 const shade38=window.RangerShade38?atob(window.RangerShade38):'';
 let cursor38=0;
 for(const [name,[joint,verts,index,colors]] of Object.entries(window.RangerMesh)){
    const geo=new T.BufferGeometry(),rgb=[],fabric=[],chart=[],region=[],tint=new T.Color();
    for(let k=0;k<colors.length;k+=2){
      tint.setHex(colors[k+1]);
      const cloth=[0x9c8351,0x625737,0x998358,0xaa905d,0x424b41,0x535b4c,0x983d27,0x526660].includes(colors[k+1]);
      for(let n=0;n<colors[k];n++){const ao=shade38?shade38.charCodeAt(cursor38++)/255:1;
        rgb.push(tint.r*ao,tint.g*ao,tint.b*ao);fabric.push(+cloth);
        if(portrait){
          const c=colors[k+1],skin=c===0xd7a589;
          region.push(skin?1:[0x593a2a,0x875336].includes(c)?2:cloth?3:0);
          if(skin){chart.push(portrait[faceIndex++]/65535,portrait[faceIndex++]/65535)}else chart.push(0,0)
        }}
    }
    if(portrait){
      geo.setAttribute('chart39',new T.Float32BufferAttribute(chart,2));
      geo.setAttribute('region39',new T.Float32BufferAttribute(region,1))
    }
    geo.setAttribute('cloth38',new T.Float32BufferAttribute(fabric,1));
    geo.setAttribute('position',new T.Float32BufferAttribute(verts.map(v=>v/1000),3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(index);geo.computeVertexNormals();
    const bone=parts[name]=new T.Bone();
    bone.name=name;
    const mesh=new T.Mesh(geo,suitMaterial);
    bone.position.fromArray(joint).multiplyScalar(.001);
    mesh.castShadow=mesh.receiveShadow=true;bone.add(mesh);hero.add(bone)
 }
 // Convert the Blender rest points into parent-local offsets, leaf first.
 function link(child,parent){
   parts[child].position.sub(parts[parent].position);parts[parent].add(parts[child]);
 }
 for(const i of [-1,1]){
   link('foot'+i,'shin'+i); link('shin'+i,'leg'+i);
   link('forearm'+i,'arm'+i); link('arm'+i,'suit');
 }
 link('helmet','suit');
 const blink40=portrait?eyelids40(T,parts.helmet):null;
 const scale=.324, hip=parts.suit.position.y, upperLeg=parts.shin1.position.length(),
   lowerLeg=parts.foot1.position.length(), seatDrop=(hip-.377)*scale;
 hero.scale.setScalar(scale);hero.visible=false;tank.add(hero);
 const shadow=new T.Mesh(new T.CircleGeometry(.093,18),new T.MeshBasicMaterial({color:0x0e160b,opacity:.3,transparent:true,depthWrite:false}));
 if(ctx.pbr38){
   const c=document.createElement('canvas');c.width=c.height=64;
   const p=c.getContext('2d'),g=p.createRadialGradient(32,32,0,32,32,32);
   g.addColorStop(0,'white');g.addColorStop(.45,'#ffffffae');g.addColorStop(1,'#ffffff00');
   p.fillStyle=g;p.fillRect(0,0,64,64);
   shadow.material.map=new T.CanvasTexture(c);shadow.material.opacity=.61;
 }
 shadow.rotation.x=-Math.PI/2;shadow.visible=false;tank.add(shadow);
 const torch=new T.PointLight(0xffebc0,0,3.6,1.6);tank.add(torch);
 const ambient=new T.HemisphereLight(0xe1f5ff,0xffc780,0);scene.add(ambient);
 const forest=mode==='jungle',desert=mode==='desert',sea=mode==='ocean',english=ctx.lang==='en';
 const label=(zh,en)=>english?en:zh;
 const names={jungle:'雨林河谷',desert:'沙丘营地',ocean:'浅海珊瑚',marsh:'睡莲湿地',meadow:'草甸花径',mixed:'四境小径',create:'我的造景'};
 const round=x=>Math.round(x*100)/100;
 const ui=document.createElement('section');ui.id='trail30';ui.hidden=true;
 const button=(id,title)=>'<button type="button" id="tr-'+id+'">'+title+'</button>';
 ui.innerHTML='<div id="tr-look"></div><div class="trtop"><div class="trplace"><strong>'+label(names[mode],mode.toUpperCase())+'</strong><small id="tr-detail"></small></div><div>'+button('more',label('更多','More'))+button('view',label('第一人称','POV'))+button('leave',label('回到缸外','Exit'))+'</div></div>'+
 '<div id="tr-memo" role="status"></div><div class="trpad" id="tr-pad"><i></i></div>'+
 '<div class="tract">'+button('scan',label('观察','Observe'))+button('snap',label('拍照','Photo'))+button('jump',label('跳跃','Jump'))+button('down',label('下潜 · Ctrl','Dive · Ctrl'))+'</div>'+
 (forest?button('quick','骑上切叶蚁'):'')+'<div class="trpill">'+button('home',label('回起点','Reset'))+button('camp',label('扎营','Camp'))+button('lamp',label('头灯','Lamp'))+(forest?button('river',label('潜看鱼群','River')):'')+'</div><div id="tr-hint"></div>';
 document.body.appendChild(ui);
 const $=id=>ui.querySelector('#tr-'+id);
 let exp=null,rides=null,field=null,began=0,active=false,first=false,time=0,walk=0,vy=0,wet=false,heading=0,pitch=.11,dir=Math.PI;
 let px=0,py=0,pz=0,flash=false,under=false,dive=0,leap=false,notice=0;
 let gait=0,camDist=.78,padX=0,padY=0,pan=null,joy=null,savedFog,transition=0;
 const keys=new Set(),startPos=new V(),startQ=new T.Quaternion(),look=new V(),target=new V(),next=new V(),dirVec=new V();
 const followEye=new V();
 const groundFog=new T.FogExp2(0xf7dfb7,.035),pondFog=new T.FogExp2(0x217d83,.28);
 const start=forest?[-5.56,3.87,.045]:desert?[-2.7,5.3,0]:sea?[2,3.7,0]:mode==='marsh'?[1.4,8,0]:mode==="mixed"?[-3.6,6.8,.37]:[.4,5.8,0];
 if(mode!=='create')fieldFloor(ctx,start);
 function surface(x,z){
   if(exp?.layer==='deck')return bridgeLevel(z);
   let h=terrain(x,z),b=wildlife.bridge;
   if(exp?.plan.s.built.boat&&Math.abs(x+6.06)<.334&&z>=1.30&&z<2.53)
     h=Math.max(h,.482+.268*(z-1.35));
   if(b&&Math.abs(x-b.x)<.23&&z>=b.z1&&z<=b.z2){
      const y=z<.7?b.y1+(b.h+.05-b.y1)*(z-b.z1)/(.7-b.z1):b.y2+(b.h+.05-b.y2)*(b.z2-z)/(b.z2-.7);
      const top=y+Math.sqrt(Math.max(0,.224**2-(x-b.x)**2));
      h=Math.max(h,top*Math.min(1,(b.z2-z)/.48)+Math.min(h,top)*Math.max(0,1-(b.z2-z)/.48))
   }
   return h
 }
 function can(x,z){
   if(exp?.layer==='deck')return deckAllows(x,z,exp.plan.s.built);
   if(exp&&campBlocks(x,z,exp.plan.s.built))return false;
   if(field)for(const i of [3,4]){
     const w=WORKS36[i],d=Math.hypot(x-w.x,z-w.z);
     if(field.book.s.rank[i]&&d<(i===3?.39:.32)&&d<Math.hypot(px-w.x,pz-w.z))return false
   }
   if(Math.abs(x)>17.81||Math.abs(z)>10.81)return false;
   for(const o of obstacles)if((x-o.x)**2+(z-o.z)**2<(o.r+.052)**2&&py<(o.top==null?terrain(o.x,o.z)+o.r*.93:o.top)-.02)return false;
   return true
 }
 function reset(here=start){
   [px,pz,heading]=here;
   dive=0;leap=false;pitch=.105;vy=0;dir=Math.PI-heading-(forest?.37:0);
   for(let i=0;i<100;i++){
     const x=here[0]+.145*Math.sqrt(i)*Math.sin(i*2.4),z=here[1]+.145*Math.sqrt(i)*Math.cos(i*2.4);
     py=surface(x,z);
     if(can(x,z)&&(sea||water(x,z)-py<.09)){px=x;pz=z;break}
   }
   py=surface(px,pz)+(sea?.8:0);wet=sea;
   if(sea)dive=Math.max(0,water(px,pz)-py-.207);
   hero.position.set(px,py,pz);
 }
 function say(txt,dt=4){$('memo').textContent=txt;notice=dt}

 function read(){try{const v=ctx.ledger.field;if(v&&Array.isArray(v.seen))return v}catch(e){}return {seen:[]}}
 let diary=read(),camp=null;
 ctx.ledger.field=diary;
 function recordRide(name){
   if(!diary.seen.includes(name)){diary.seen.push(name);persist()}
 }
 const more=$('more');
 more.onclick=()=>{const show=ui.classList.toggle('details40');more.textContent=show?'收起':'更多';more.setAttribute('aria-expanded',String(show))};
 if(forest){
   $('quick').onclick=()=>{
     const next=BLOOM_PATH[rides.story.s.step];
     if(next)rides.begin(next.kind);else rides.menu()
   };
 }
 function persist(){try{ctx.ledger.field=diary;if(!ctx.save())say(label("进度未确认，请检查存储空间","Check storage"))}catch(e){say(label('空间不足，营地暂未保存','Storage full'))}}
 function makeCamp(){
   if(camp)tank.remove(camp);
   if(!diary.camp)return;
   camp=new T.Group();tank.add(camp);
   let [x,z]=diary.camp;camp.position.set(x,surface(x,z),z);
   const body=new T.Mesh(new T.CylinderGeometry(.009,.31,.395,6),new T.MeshStandardMaterial({color:0xe49742,flatShading:true}));
   body.castShadow=true;body.position.y=.2;camp.add(body);
   const door=new T.Mesh(new T.ConeGeometry(.13,.24,3),new T.MeshStandardMaterial({color:0x4b3725}));door.position.set(0,.124,.21);camp.add(door);
   const flag=new T.Mesh(new T.CylinderGeometry(.009,.009,.54,6),new T.MeshStandardMaterial({color:0x9f734f}));
   flag.position.y=.27;camp.add(flag);
   const fabric=new T.Mesh(new T.BoxGeometry(.16,.096,.013),new T.MeshStandardMaterial({color:0x0d786b}));fabric.position.set(.079,.49,0);camp.add(fabric);
   ctx.scene.updateMatrixWorld()
 }
 if(diary.camp&&diary.camp.length===3&&diary.camp.every(Number.isFinite))makeCamp();
 function enter(){
   if(active||document.body.classList.contains('widget'))return;
   ctx.stopTour();active=true;ui.hidden=false;document.body.classList.add('walking30');
   began=performance.now();savedFog=scene.fog;transition=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1;
   startPos.copy(camera.position);startQ.copy(camera.quaternion);
   reset(camp?[diary.camp[0],diary.camp[1]+.68,diary.camp[2]]:start);
   $('hint').textContent=matchMedia('(pointer:coarse)').matches&&!ctx.pbr38?label('左侧摇杆移动 · 右侧滑动转向','Left stick · Swipe to turn'):label(forest?'WASD 移动 · B 建设 · F 交互 · M 地图 · Z 望远镜 · V 视角':'WASD 行走  ·  拖动环视  ·  空格跳跃  ·  V 切换视角  ·  Esc 返回','WASD · Drag to look · Space jump · V view · Esc back');
   say(label(forest?'先骑蚁搬种，再乘蝶过河采粉。':desert?'在沙丘间寻找豹纹守宫，走近后试试互动':sea?'上浮或下潜，靠近珊瑚礁的居民':'靠近动物试试互动，每天找 3 种回应','Approach an animal and observe it.'),6);
   update(0,0);
   const kind=window.ridePending40;window.ridePending40='';
   if(forest&&kind&&rides.begin(kind)&&kind==='fly'&&rides.story.s.step<2){
     rides.a.preview40=true;rides.physics.guide();say('飞向北岸 · 按 WASD 可随时接管',2.8)
   }
 }
 let diving=false;function clear(){diving=false;keys.clear();pan=joy=null;padX=padY=0;$('pad').firstChild.style.transform=''}
 function leave(){
   ctx.clearOutside?.();
   active=false;field?.frame(camera.position,hero.position,false);ui.hidden=true;document.body.classList.remove('walking30');
   field?.close();rides?.end();exp?.exit();stopWatch();book?.close();clear();hero.visible=shadow.visible=false;ambient.intensity=torch.intensity=0;
   scene.fog=savedFog;camera.fov=camera.aspect<.8?52:36;camera.near=.02;camera.updateProjectionMatrix();
   ctx.save()
 }
 function toggle(){first=!first;$('view').textContent=first?label('第三人称','Chase'):label('第一人称','POV')}
 function nearest(){
   let dist=3.4,subject=null;
   const lens=exp?.lens,screen=lens?new V():null;
   if(lens)camera.updateMatrixWorld(true);
   function check(x,y,z,name,tip,animal=null){
    const d=Math.hypot(px-x,py+.16-y,pz-z),front=(x-px)*Math.sin(heading)-(z-pz)*Math.cos(heading);
    if(lens){
      if(front<0||d>14)return;
      screen.set(x,y,z).project(camera);
      const radius=Math.hypot(screen.x*camera.aspect,screen.y);
      if(radius>.64||screen.z>1||screen.z< -1)return;
      const score=radius+d*.008;
      if(score>=dist)return;
      for(let i=1;i<16;i++){
        const k=i/16;
        if(terrain(px+(x-px)*k,pz+(z-pz)*k)>camera.position.y+(y-camera.position.y)*k+.03)return
      }
      dist=score;subject={name,tip,dist:d};return
    }
    const egg=name==='霓虹灯鱼卵'&&d<1.1&&front>.38;
    if((egg||d<dist)&&front>-.14&&subject?.name!=='霓虹灯鱼卵'){subject={name,tip,animal,dist:d};dist=d}
   }
   for(const {m,name,tip} of wildlife.items)if(m.visible)check(m.position.x,m.position.y,m.position.z,name,tip);

   for(const list of Object.values(animals))for(const a of list){
     if(!a.alive||a.hidden||a.trip36||!a.S||a.m?.root?.visible===false)continue;
     check(a.x,a.y||terrain(a.x,a.z),a.z,a.S.name,label('已在实地观察到这位居民。可以为它拍张照片。','Resident spotted. Take a photo.'),a)
   }
   return subject
 }
 let promptClock=0;
 function closeAction(a){return !watching&&!exp?.lens&&a?.dist<2.45&&canGreet37(a.animal)}
 function scan(hit){
   const a=hit?.animal?hit:watching?wildlife.ecosystem.watch()?.item:nearest();
   if(!a)return say(label('往前走近一些，面向一只动物再试。','Move closer and face an animal.'));
   let suffix='';
   if(!diary.seen.includes(a.name)){
     diary.seen.push(a.name);let before=env.coins;env.coins+=8;
     suffix='  ·  '+label('首次观察','New')+' +'+Math.round(env.coins-before)+label(' 孢子',' spores');persist()
   }
   if(closeAction(a)){
     if(a.animal.sp==='clown')a.animal.gaze40={x:px,y:py+.19,z:pz};
     const t=a.animal,msg=respond37(t,px,pz);
     const prev=diary.calls37;
     const track=prev?.day===env.day&&Array.isArray(prev.kinds)?prev:{day:env.day,kinds:[]};
     const known=track.kinds.includes(t.sp);
     if(!known){
       const before=env.coins,bond=t.bond18;
       const kinds=[...track.kinds,t.sp];
       t.bond18=Math.min(100,(t.bond18||0)+4);
       diary.calls37={day:env.day,kinds};
       if(kinds.length===3)env.coins+=12;
       ctx.ledger.field=diary;
       let ok=false;
       try{ok=ctx.save()}catch{}
       if(!ok){t.bond18=bond;diary.calls37=prev;env.coins=before;return say(label('存档失败，互动奖励已撤回。','Save failed.'))}
       suffix+=' · 亲密 +'+(t.bond18-(bond||0))+(kinds.length===3?' · 任务完成 +'+(env.coins-before)+' 孢子':'');
     }
     const n=diary.calls37.kinds.length;
     return say((t.name||a.name)+' · '+msg+suffix+(n<3?' · 今日回应 '+n+'/3':''),5)
   }
   say(a.name+'  '+a.tip+suffix,5)
 }
 function jump(){if(exp&&exp.layer!=='ground')return;if(wet)dive=Math.max(0,dive-.4);else if(py<=surface(px,pz)+.026){vy=1.72;leap=true}}
 function lower(){if(wet)dive+=.38}
 function photo(){
   ctx.cameraShot();say(label('已拍摄 · 在方舟手记的「作品」中查看','Saved to Field Journal'),3)
 }
 $('snap').onclick=photo;$('scan').onclick=scan;$('view').onclick=toggle;$('leave').onclick=leave;
 $('jump').onclick=jump;const descend=$('down');
 descend.style.touchAction='none';
 descend.onpointerdown=e=>{if(wet){diving=true;descend.setPointerCapture(e.pointerId);lower()}};
 descend.onlostpointercapture=descend.onpointerup=descend.onpointercancel=()=>{diving=false};
 descend.onclick=e=>{if(!e.detail)lower()};
 let watching=false,followStart=false;
 function stopWatch(){watching=false;ui.classList.remove('watching')}
 function follow(){
   if(!wildlife.ecosystem.watch())return false;
   clear();watching=followStart=true;transition=0;
   ui.classList.add('watching');$('memo').textContent='';notice=0;
   return true;
 }
 function visitRiver(p){
   stopWatch();
   if(exp&&exp.layer!=='ground')return false;
   exp?.exit();
   if(!p||!can(p.x,p.z)||water(p.x,p.z)-terrain(p.x,p.z)<.45)return false;
   const w=water(p.x,p.z);
   clear();px=p.x;pz=p.z;py=Math.max(terrain(px,pz)+.025,p.y-.252);
   heading=p.heading;dir=Math.PI-heading;pitch=p.pitch;vy=0;leap=false;wet=true;transition=0;
   dive=w-py-.19;if(!first)toggle();
   say(p.nest?label('下游卵床 · 靠近金色鱼卵，点「观察」','Nursery · Observe the golden eggs.'):
      label('按住 Ctrl 下潜，按空格上浮。可在河流手记投喂。','Open River life to feed the fish or visit the nursery.'),4);
   return true
 }
 const book=forest?riverPanel(ui,wildlife.ecosystem,ctx,p=>visitRiver({...p,nest:true}),clear,label,follow):null;
 if(forest){
   ui.classList.add('river-mode');
   ui.insertAdjacentHTML('beforeend','<button id="tr-unwatch"></button>');
   $('unwatch').onclick=stopWatch;
   $('river').onclick=()=>{
     const x=-3.95,z=.79;
     if(!visitRiver({x,z,y:water(x,z)-.34,heading:-1.53,pitch:.07}))
       say(label('河道被挡住了，请从岸边下水。','Access blocked. Enter from the bank.'));
     else book.close();
   };
 }
 $('home').onclick=()=>{field?.close();rides?.end();exp?.exit();stopWatch();if(first)toggle();reset();say(label('回到了探险起点','At the trailhead'))};
 $('lamp').onclick=()=>{flash=!flash;$('lamp').setAttribute('aria-pressed',String(flash))};
 $('camp').onclick=()=>{
    if(sea||wet||py>surface(px,pz)+.03)return say(label('请在平坦干燥的岸上扎营','Find dry ground'));
    let x=px+.51*Math.cos(heading),z=pz+.51*Math.sin(heading);
    if(!can(x,z)||water(x,z)>terrain(x,z)||Math.abs(terrain(x,z)-py)>.22)return say(label('这里太挤或坡太陡，换块平地吧','Move to level ground'));
    diary.camp=[x,z,heading];makeCamp();say(label('营地已扎好 · 下次入缸会从这里出发','Next visit starts at camp'));persist()
 };
 $('camp').hidden=sea;
 if(forest){
 const kit={recordRide,
   read:()=>({x:px,y:py,z:pz,wet,heading}),clear,say,pitchTent:$('camp').onclick,
   closeRiver:()=>{book?.close();stopWatch()},
   set(x,y,z,a,p){
     clear();px=x;py=y;pz=z;heading=a;pitch=p;dir=Math.PI-a;
     vy=dive=gait=0;wet=leap=false;transition=0;
     if(first)toggle();
     hero.position.set(x,y,z)
   }
 };
 exp=fieldKit33(ctx,ui,kit);
 rides=fieldRides(ctx,ui,{...kit,exp,parts,hero});
 field=fieldPanel(ctx,ui,kit,rides,exp)
 }
 const stick=$('pad'),touch=$('look');
 function stickMove(e){
  let r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,m=Math.max(r.width*.365,Math.hypot(x,y));
  padX=x/m;padY=-y/m;stick.firstChild.style.transform='translate('+padX*31+'px,'+(-padY*31)+'px)'
 }
 stick.onpointerdown=e=>{joy=e.pointerId;stick.setPointerCapture(joy);stickMove(e)};
 stick.onpointermove=e=>{if(joy===e.pointerId)stickMove(e)};
 stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{if(e.pointerId===joy){joy=null;padX=padY=0;stick.firstChild.style.transform=''}};
 const aim40=new T.Raycaster();
 function inspect40(e){
   if(watching||field?.open||book?.open||rides?.open||exp?.frozen||exp?.tour)return;
   const r=touch.getBoundingClientRect();
   camera.updateMatrixWorld();
   aim40.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
   const animal=ctx.pick40(aim40.ray);
   if(!animal?.S||animal.trip36||!animal.alive||animal.hidden)return;
   const x=animal.x,y=animal.y??terrain(x,animal.z),z=animal.z,dist=Math.hypot(px-x,py+.16-y,pz-z);
   const eye=camera.position;
   for(let i=1;i<18;i++){
     const u=i/18,xx=eye.x+(x-eye.x)*u,zz=eye.z+(z-eye.z)*u;
     if(terrain(xx,zz)>eye.y+(y-eye.y)*u+.04)return
   }
   if(dist>(exp?.lens?14:6.8))return say('再靠近一些，就能观察到它了。',2);
   scan({animal,name:animal.S.name,dist,tip:(animal.name||'')+' · '+(animal.sp==='clown'?'离开海葵觅食，受惊时会回到触手间。':'已记录在见闻录。')})
 }
 touch.onpointerdown=e=>{pan=[e.pointerId,e.clientX,e.clientY,0];touch.setPointerCapture(e.pointerId)};
 touch.onpointermove=e=>{
    if(!pan||pan[0]!==e.pointerId)return;
    const dx=e.clientX-pan[1],dy=e.clientY-pan[2],scale=exp?.lens||1;
    if(!exp?.rotate(dx,dy)){
      heading+=dx*.006/scale;
      pitch=clamp(pitch+dy*.005/scale,-1.2,1.15)
    }
    pan[3]+=Math.hypot(dx,dy);pan[1]=e.clientX;pan[2]=e.clientY
 };
 touch.onlostpointercapture=touch.onpointercancel=e=>{if(pan&&pan[0]===e.pointerId)pan=null};
 touch.onpointerup=e=>{
   if(!pan||pan[0]!==e.pointerId)return;
   const click=e.button===0&&pan[3]+Math.hypot(pan[1]-e.clientX,pan[2]-e.clientY)<6;
   pan=null;if(click)inspect40(e)
 };
 touch.onwheel=e=>{if(exp?.wheel(e.deltaY))return;camDist=clamp(camDist+e.deltaY*.001,.52,2.2)};
 listen(window,'blur',()=>{clear();rides?.blur()});
 listen(window,'keydown',e=>{
  if(active&&wet&&!field?.open&&!book?.open&&!exp?.frozen&&!rides?.open&&!e.metaKey&&!e.altKey&&
     (e.code==='ControlLeft'||e.code==='ControlRight')){
    e.stopImmediatePropagation();e.preventDefault();if(watching)stopWatch();keys.add(e.code);return
  }
  if(!active||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='Tab')return;
  if(field?.open&&e.target.closest?.('#fk-sheet button')&&['Enter','Space'].includes(e.code)){e.stopImmediatePropagation();return}
  if(field?.key(e.code,e.repeat)){e.preventDefault();e.stopImmediatePropagation();return}
  if(rides&&!watching&&!book?.open&&!exp?.frozen){
    if(rides.open&&e.target.closest?.('#rd-panel button')&&['Enter','Space'].includes(e.code)){e.stopImmediatePropagation();return}
    if(rides.key(e.code,e.repeat)){e.preventDefault();e.stopImmediatePropagation();return}
  }
  if(exp&&!watching&&!book?.open&&!rides?.a.kind){
    if((e.code==='Space'||e.code==='Enter')&&e.target.closest?.('#exp33 button')&&exp.open){e.stopImmediatePropagation();return}
    if((!e.repeat&&exp.hotkey(e.code))||exp.open){e.preventDefault();e.stopImmediatePropagation();return}
  }
  if(book?.open){
    if(e.key==='Escape'){book.close();e.preventDefault()}
    e.stopImmediatePropagation();return
  }
  if(watching&&['Escape','KeyV','KeyW','KeyA','KeyS','KeyD','Space','KeyC'].includes(e.code)){
    e.preventDefault();e.stopImmediatePropagation();stopWatch();return
  }
  if((e.code==='Space'||e.code==='Enter')&&e.target===document.querySelector('#rv-open'))return;
  e.stopImmediatePropagation();e.preventDefault();keys.add(e.code);
  if(!e.repeat&&!(rides?.a.kind&&['Space','KeyC'].includes(e.code))){const act={Escape:leave,KeyR:()=>{if(book&&exp?.layer==='ground'&&!exp?.lens)ui.querySelector('#rv-open').click()},KeyV:toggle,KeyP:photo,KeyE:scan,Space:jump,KeyC:lower,KeyL:()=>$('lamp').click()}[e.code];if(act)act()}
 },true);
 listen(window,'keyup',e=>{if(active){keys.delete(e.code);e.stopImmediatePropagation()}},true);
 const down=k=>keys.has(k)?1:0;
 function move(x,z){
   if(!can(x,z))return;
   if(Math.abs(x)>17.78||Math.abs(z)>10.78)return;
   if(surface(x,z)-py>(wet?.26:.16))return;
   px=x;pz=z
 }
 function update(dt,sim){
   field?.update(dt,active);
   wildlife.tick(sim,active&&!watching?hero.position:null);
   if(!active){exp?.idle(dt);return}
   book?.refresh();
   dt=Math.min(.055,dt);time+=dt;
   heading+=dt*1.7*(down('ArrowRight')-down('ArrowLeft'));
   pitch=clamp(pitch+dt*(down('ArrowDown')-down('ArrowUp')),-1.2,1.15);
   let forward=down('KeyW')-down('KeyS')+padY,side=down('KeyD')-down('KeyA')+padX;
   if(exp?.frozen||rides?.open||field?.open)forward=side=0;
   const ridden=rides?.step(dt,forward,side,heading,down('Space')-down('KeyC'),down('ShiftLeft'));
   const ride=rides?.a.kind,mounted=!!ridden;
   const force=ridden||exp?.advance(dt,forward,side),layer=exp?.layer;
   if(mounted)exp.idle(dt);
   const aboard=layer==='boat',high=layer==='deck',climbing=layer==='climb';
   if(force){
     px=force.x;py=force.y;pz=force.z;dir=force.dir;
     if(!exp.lens){
       if(aboard)heading+=force.turn;
       else heading=force.angle
     }
     wet=leap=false;vy=0
   }
   const mag=Math.hypot(forward,side),speed=(wet?.93:down('ShiftLeft')?2.4:1.33)*dt/Math.max(mag,1);
   let dx=Math.sin(heading)*forward+Math.cos(heading)*side,dz=-Math.cos(heading)*forward+Math.sin(heading)*side;
   if(mag>.03&&!force&&!aboard){
     const angle=Math.atan2(dx,dz)-dir;
     dir+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*13);
     move(px+dx*speed,pz);move(px,pz+dz*speed);walk+=Math.min(1,mag)*dt*(wet?5.5:down('ShiftLeft')?14.6:10.4)
   }
   const h=surface(px,pz),level=water(px,pz);
   wet=!force&&!high&&level-h>.2&&py<level+.08;
   if(force||high){
     if(!force)py=h;
     if(!aboard&&force)walk+=dt*8;
     dive=vy=0
   }else if(wet){
     dive=clamp(dive+dt*1.35*(Math.max(down('KeyC'),down('ControlLeft'),down('ControlRight'),+diving)-down('Space')),0,Math.max(0,level-h-.205));
     py+=(Math.max(h,level-.19-dive)-py)*Math.min(1,dt*9);vy=0
   }else{
     dive=0;vy-=4.7*dt;py+=vy*dt;if(py<=h){py=h;vy=0;leap=false}
   }
   if(!force)py=Math.max(h,py);
   gait+=((aboard||mounted?0:force?1:Math.min(1,mag))-gait)*(1-Math.exp(-dt*14));
   const swim=wet&&!leap, bob=gait*Math.sin(walk*2);
   hero.position.set(px,py+.001+.003*gait-(aboard?seatDrop:ride==="ant"?seatDrop*.49:0),pz);hero.rotation.y=dir;
   const torso=parts.suit;
   torso.position.y=hip+.009*bob+.003*Math.sin(time*3);
   torso.rotation.set(swim?.74:.12*gait,.105*gait*Math.sin(walk),.047*gait*Math.cos(walk));
   parts.helmet.rotation.set(swim?-.55:-.06*gait+.02*Math.sin(time*1.11),.115*Math.sin(time*1.38)-torso.rotation.y*.66,.024*Math.sin(time*1.77));
   blink40?.(time);
   for(const i of [-1,1]){
      const step=i*Math.sin(walk)*gait, lift=Math.max(0,i*Math.cos(walk))*gait;
      const thigh=parts['leg'+i], knee=parts['shin'+i], boot=parts['foot'+i];
      if(swim||leap){
        thigh.rotation.x=swim?.63+.34*step:-.64+i*.29;
        knee.rotation.x=swim?.35+.31*lift:.82;boot.rotation.x=.17;
      }else{
        // Two-link leg: plant the sole on the surface below each stride.
        const lateral=thigh.position.x, stride=.368*(upperLeg+lowerLeg)*step;
        const x=px+scale*(lateral*Math.cos(dir)+stride*Math.sin(dir));
        const z=pz+scale*(stride*Math.cos(dir)-lateral*Math.sin(dir));
        const dy=clamp((surface(x,z)-py)/scale,-.08,.12);
        const down=upperLeg+lowerLeg-.078*lift-dy, reach=clamp(Math.hypot(down,stride),.055,upperLeg+lowerLeg);
        const bend=Math.acos(clamp((reach*reach-upperLeg**2-lowerLeg**2)/(2*upperLeg*lowerLeg),-1,1));
        thigh.rotation.x=-Math.atan2(stride,down)-Math.atan2(lowerLeg*Math.sin(bend),upperLeg+lowerLeg*Math.cos(bend));
        knee.rotation.x=bend;
        const rise=surface(x+.025*Math.sin(dir),z+.025*Math.cos(dir))-surface(x-.025*Math.sin(dir),z-.025*Math.cos(dir));
        boot.rotation.x=-thigh.rotation.x-bend+clamp(-Math.atan2(rise,.05),-.46,.46)+.23*lift;
      }
      parts['arm'+i].rotation.x=swim?-1.45+.42*step:.5*step-.06;
      parts['forearm'+i].rotation.x=-.23-.35*lift-(swim?.36:0);
      parts['arm'+i].rotation.z=i*(leap?.99:swim?.8+.36*Math.cos(walk):.1);
      if(aboard){
        thigh.rotation.x=-1.48;knee.rotation.x=1.19;boot.rotation.x=.36;
        parts['arm'+i].rotation.x=-.95+i*.45*exp.arm;
        parts['forearm'+i].rotation.x=-.53
      }else if(climbing){
        parts['arm'+i].rotation.x=-2.21+.59*step;
        thigh.rotation.x=-.73-.43*step;knee.rotation.x=1.1
      }
   }
   rides?.pose(true,dt);
   shadow.rotation.set(-Math.PI/2-Math.atan2(surface(px,pz+.05)-surface(px,pz-.05),.1),0,
     Math.atan2(surface(px+.05,pz)-surface(px-.05,pz),.1),'ZXY');
   shadow.position.set(px,h+.008,pz);shadow.visible=!mounted&&!wet&&!aboard&&!climbing&&py-h<.22;
   const aimHeading=heading+(mounted?rides.angle:0);
   const sin=Math.sin(aimHeading),cos=Math.cos(aimHeading);
   dirVec.set(sin*Math.cos(pitch),-Math.sin(pitch),-cos*Math.cos(pitch));
   look.set(px,py+(mounted?ride==='fly'?.433:.074:first?(wet?.252:hip>.4?.289:.252):.222),pz);
   next.copy(look);
   if(!first&&!exp?.lens){
      const porch=high&&pz>2.14&&pz<2.74&&px> -4.44;
      const fireside=exp?.plan.s.built.fire&&Math.hypot(px+6.44,pz-4.31)<1.1;
      const distance=camDist*(mounted?(ride==='fly'?(camera.aspect<.8?3.40:2.25):(camera.aspect<.8?2.86:1.90)):aboard?1.11:climbing?1.36:high?1.16:1);
      // Pull the camera forward before it crosses solid terrain or the tank wall.
      let limit=0;
      for(let n=1;n<=12;n++){
        const d=distance*n/12,x=px-dirVec.x*d,z=pz-dirVec.z*d;
        if(high&&x> -4.56&&x< -3.22&&z>2.69&&z<3.94&&
           (x< -4.4||x> -3.36||z>3.79||z<2.84&&Math.abs(x+3.865)>.15))break;
        if(Math.abs(x)>17.96||Math.abs(z)>10.96||terrain(x,z)>look.y-dirVec.y*d+(mounted?.70*n/12:.065))break;
        limit=d
      }
      next.addScaledVector(dirVec,-limit);next.y+=mounted?(ride==='fly'?.406:.32):aboard?.68:porch?.54:fireside?.288:high?.15:.098;
      next.y=Math.max(next.y,surface(next.x,next.z)+.045);
      if(mounted){
        // Lift the chase camera up steep banks, leaving the full wingspan visible.
        next.copy(look).addScaledVector(dirVec,-distance);
        next.y+=ride==='fly'?.56:.46;
        for(let j=3;j<=10;j++){
          const k=j/10,x=px+(next.x-px)*k,z=pz+(next.z-pz)*k;
          const ground=terrain(clamp(x,-17.96,17.96),clamp(z,-10.96,10.96));
          next.y=Math.max(next.y,look.y+(ground+.15-look.y)/k)
        }
      }
      hero.visible=mounted||limit>.20
   }else hero.visible=false;
   transition=Math.min(transition,Math.max(0,1-(performance.now()-began)/1120));
   const ease=transition*transition*(3-2*transition);
   target.copy(look).addScaledVector(dirVec,mounted?.075:first?1:aboard?.064:.42);
   camera.position.copy(next);camera.lookAt(target);
   if(ease>0){camera.position.lerp(startPos,ease);camera.quaternion.slerp(startQ,ease)}
   if(watching){
     const shot=wildlife.ecosystem.watch();
     if(!shot)stopWatch();
     else {
       const mobile=camera.aspect<.8;
       const x=shot.target.x,z=shot.target.z,zoom=mobile?1.46:1;
       next.set(x+(shot.x-x)*zoom,shot.y,z+(shot.z-z)*zoom);
       if(water(next.x,next.z)<next.y+.06||terrain(next.x,next.z)>next.y-.1)next.set(shot.x,shot.y,shot.z);
       followEye.lerp(next,followStart?1:1-Math.exp(-dt*6));followStart=false;
       if(water(followEye.x,followEye.z)<followEye.y+.045||terrain(followEye.x,followEye.z)>followEye.y-.08)followEye.copy(next);
       camera.position.copy(followEye);camera.lookAt(shot.target);
       hero.visible=shadow.visible=false;
       $('unwatch').textContent=label('金眼短鲷 · '+shot.state+'　结束追踪 ×','Cichlid · End tracking ×');
     }
   }
   if(exp?.tour)exp.overview(camera,target);
   const fov=mounted?(camera.aspect<.82?69:54):exp?.tour?(camera.aspect<.82?73:54):exp?.lens?52/exp.lens:(camera.aspect<.82?78:65)-ease*26;
   if(camera.fov!==fov||camera.near!==.008){camera.near=.008;camera.fov=fov;camera.updateProjectionMatrix()}
   field?.frame(camera.position,look,mounted||!first);
   if(exp?.lens)exp.focus(nearest());
   under=camera.position.y<water(camera.position.x,camera.position.z)-.018;
   groundFog.density=.026*(1-ease);if(under){pondFog.density=sea?.102:.23;scene.fog=pondFog}else scene.fog=groundFog;
   ambient.intensity=under?1.06:.44+env.daylight*.3;
   torch.position.copy(camera.position);torch.position.y+=.26;
   torch.intensity=flash?1.65:env.daylight<.34?.28:.14;
   if(notice>0){notice-=dt;if(notice<=0)$('memo').textContent=''}
   if((promptClock-=dt)<=0){
     promptClock=.16;
     const r=watching||exp?.lens?null:nearest(),act=closeAction(r);
     $('scan').textContent=act?label(act[0],'Interact'):label('观察','Observe')
   }
   $('down').hidden=!wet;
   if(!wet){diving=false;keys.delete('ControlLeft');keys.delete('ControlRight')}
   if(wet)$('down').textContent=innerWidth<=860?label('下潜','Dive'):label('下潜 · Ctrl','Dive · Ctrl');
   $('jump').textContent=wet?label('上浮','Up'):label('跳跃','Jump');
   if(forest){
     const touch=matchMedia('(pointer:coarse)').matches&&!ctx.pbr38;
     const hint=wet&&!mounted?(touch?'按住 Ctrl 下潜 · 空格上浮':'按住 Ctrl 下潜 · 空格上浮 · E 观察'):mounted?(touch?'摇杆移动 · 滑动转向 · 点带路出发':'WASD 移动 · F 交互 · V 镜头 · Shift 加速'+(ride==='fly'?' · 空格升 C 降':'')+' · X 落地'):
       touch?'左侧摇杆移动 · 右侧滑动转向':'WASD 移动 · Q 手册 · T 采集 · G 伙伴 · B 营地 · F 交互';
     if($('hint').textContent!==hint)$('hint').textContent=hint
   }
   if(forest){
     const p=BLOOM_PATH[rides.story.s.step],quick=$('quick');
     quick.hidden=!!(ride||wet||high||climbing||aboard||watching||exp.frozen||exp.lens||exp.tour||rides.open||field?.open||book?.open===true);
     const next=p?(p.kind==='ant'?'骑上切叶蚁':'钩住蝴蝶')+' · 去'+p.name:'林间伙伴 · 再飞一趟';
     if(quick.textContent!==next)quick.textContent=next
   }
   if(!forest&&ctx.pbr38)$('hint').textContent=wet?'Ctrl 下潜 · 空格上浮 · 单击动物或按 E 观察':'WASD 行走 · 空格跳跃 · E 观察 · V 切换视角';
   $('detail').textContent=label('第 ','Day ')+env.day+label(' 天 · ',' · ')+(ride?rides.roster.rider?.name?.slice(0,9)||'同行':exp?.tour?'营地全景':aboard?'独木舟':high?(pz<2.14?'绳桥':'树屋'):climbing?'攀爬':under?label('水下','Underwater'):wet?label('游泳','Swimming'):label('徒步','On foot'))+'  ·  '+label('见闻录 ','Journal ')+diary.seen.length+label(' 种',' species');
 }
 function bind(){
   if(document.querySelector('#tr-enter'))return;
   const rail=document.querySelector('#reef>div');if(!rail)return;
   let btn=document.createElement('button');btn.textContent=label('入缸探险','Explore');btn.id='tr-enter';
   btn.onclick=enter;rail.appendChild(btn);
 }
 const pending=!!window.trailPending;window.trailPending=false;
 ctx.defer(()=>{bind();if(pending)enter()},360);
 const watcher=new MutationObserver(()=>{bind();if(document.querySelector("#tr-enter"))watcher.disconnect()});if(!document.querySelector("#reef"))watcher.observe(document.body,{childList:true});
 bind();
 return {update,get active(){return active}}
}
