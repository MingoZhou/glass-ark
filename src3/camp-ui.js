// Rainforest field kit, map, construction and travel. Hero and camera remain
// in the original scene, including during climbing and paddling.
function fieldKit33(ctx,ui,kit){
 const {THREE:T,terrain,water,obstacles,env,ledger}=ctx;
 const {read,set,say,clear,closeRiver,pitchTent}=kit;
 const priorPin=ledger.outpost33?.pin;
 const plan=campPlan(ledger,env,ctx.save,()=>new Set(ledger.field?.seen||[]).size),{s}=plan,built=s.built;
 const curve=new T.SplineCurve(ctx.path),route=paddleRoute(curve,terrain,water,obstacles);
 const art=buildOutpost(ctx,plan,route),boat=route.state,A=OUTPOST;
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const icons={
  map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  lens:'M3 12l3-8h4l1 12M21 12l-3-8h-4l-1 12M10 10h4M2 16a4 4 0 1 0 8 0 4 4 0 1 0-8 0M14 16a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  house:'M2 13L12 4l10 9M6 10v8h12v-8M3 18h18M9 18v-5h5v5M7 21v-3m10 3v-3',
  span:'M3 5v15m18 0V5M3 8Q12 18 21 8M2 16q10 5 20 0M8 12v6m8-6v6',
  boat:'M2 12q10 3 20 0l-4 6H6zM9 16l8-12m-1 2 2 2M3 21q2-2 5 0t5 0t5 0',
  fire:'M12 2c0 4-7 5-7 11a7 7 0 0 0 14 0l-1-5-3 3c1-4-1-7-3-9zM9 18q0-4 3-6 4 5 1 8'
 };
 const icon=k=>'<svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
 const root=document.createElement('div');root.id='exp33';
 const button=(key,name,cls='')=>'<button class="'+cls+'" id="ex-'+key+'">'+name+'</button>';
 root.innerHTML='<div class="ex-kit">'+button('map',icon('map')+'地图')+button('lens',icon('lens')+'望远镜')+'</div>'+
  '<div id="ex-marker" hidden></div><div id="ex-focus" hidden><div></div><span></span></div>'+
  '<div id="ex-action">'+button('act','')+button('aux','')+'</div>'+
  '<div id="ex-shade" hidden></div><section id="ex-sheet" hidden aria-label="河湾营地">'+
  '<div class="ex-title"><strong>河湾营地</strong><span id="ex-money"></span>'+button('close','×')+'</div>'+
  '<div class="ex-tabs">'+button('works','营地建设')+button('atlas','探索地图')+'</div>'+
  '<div class="ex-scroll"><div id="ex-build">'+
  PLANS33.map(([id,title,cost,tip])=>'<div class="ex-plan"><i>'+icon(id)+'</i><div><b>'+title+'</b><small>'+tip+'</small></div>'+button(id,'')+'</div>').join('')+
  '<div class="ex-grid">'+button('roof','换屋顶')+button('light','营灯')+button('tent','原地扎营')+'</div>'+
  '<div class="ex-grid">'+button('camp','到树下')+button('pan','营地全景','ex-gold')+'</div></div>'+
  '<div id="ex-chart" hidden><canvas id="ex-canvas" width="720" height="440" aria-label="点击地图放置路标"></canvas>'+
  '<small>点击地图标记目的地，跟着方向箭头前进。</small><div class="ex-grid">'+button('pier','木码头')+button('tree','树屋')+button('cove','睡莲湾')+'</div>'+
  '<div class="ex-grid">'+button('pin','标记脚下')+button('unpin','清除路标')+'</div></div>'+
  '<div id="ex-badges"></div><p id="ex-feedback" role="status"></p></div></section>';
 ui.appendChild(root);
 const $=id=>root.querySelector('#ex-'+id),btn=id=>ui.querySelector('#tr-'+id);
 const sheet=$('sheet'),info=$('feedback');
 let layer='ground',tour=false,lens=false,automatic=0,phase=0,stroke=0,t=0;
 let angle=0,tilt=0,radius=0,climb=0,zoom=2.5,tab='',pin=null,hud='',cool=0;
 const held=()=>!sheet.hidden||tour||lens;
 const dist=(x,z)=>Math.hypot(read().x-x,read().z-z);
 const atBay=()=>boat.u<=A.bay+.002;
 const park=()=>{route.moor();stroke=0;phase=0};
 const flag=bit=>{
   if(cool||s.flags&bit)return;
   const result=plan.stamp(bit);
   if(result<0)cool=3;
   if(!result)return;
   if(result===2)art.rebuild();
   say(result<0?'未能保存印记，请检查存储空间。':result===2?'三枚印记集齐！树屋挂起了探险旗。':'获得印记 · '+({1:'树上访客',2:'绳桥行者',4:'睡莲湾船长'})[bit],3.5)
 };
 function updatePanel(){
   $('money').textContent=Math.floor(env.coins)+' 孢子';
   for(const [id,title,cost,tip,go] of PLANS33){
     const el=$(id);
     el.classList.toggle('done',!!built[id]);
     el.textContent=plan.lock(id)||(built[id]?go:'建造 '+cost);
     el.classList.toggle('locked40',!!plan.lock(id));
     if(plan.lock(id)){el.setAttribute('aria-label',title+' · '+plan.lock(id));continue}
     el.setAttribute('aria-label',built[id]?go:'建造'+title+'，消耗 '+cost+' 孢子')
   }
   $('roof').disabled=!built.house;$('roof').textContent=s.roof?'青瓦屋顶':'红瓦屋顶';
   $('light').disabled=!built.house&&!built.fire;$('light').textContent=s.lamp?'熄营灯':'点营灯';
   $('tent').disabled=layer!=='ground'||read().wet;
   $('badges').innerHTML='<strong>河谷印记</strong>'+['登树屋','过绳桥','到睡莲湾'].map((name,i)=>'<span class="'+(s.flags&(1<<i)?'earned':'')+'">'+(s.flags&(1<<i)?'✓ ':'○ ')+name+'</span>').join('');
   if(!info.textContent)info.textContent=s.flags===7?'探险旗已升起，三枚印记都在这里了。':'收集三枚印记，给树屋升起一面探险旗。'
 }
 function close(){
   sheet.hidden=$('shade').hidden=true;ui.classList.remove('exp-open');tab='';clear()
 }
 function open(which){
   if(layer==='climb')return;
   if(tab===which)return;
   clear();closeRiver();stopOptics();automatic=0;
   tab=which;sheet.hidden=$('shade').hidden=false;ui.classList.add('exp-open');
   $('works').setAttribute('aria-pressed',String(which==='works'));$('atlas').setAttribute('aria-pressed',String(which==='atlas'));
   $('build').hidden=which!=='works';$('chart').hidden=which!=='atlas';
   info.textContent='';updatePanel();root.querySelector('.ex-scroll').scrollTop=0;
   if(which==='atlas')drawMap()
 }
 function stopOptics(){
   lens=tour=false;ui.classList.remove('exp-tour','exp-lens');
   $('focus').hidden=true;$('lens').setAttribute('aria-pressed','false');hud=''
 }
 function exit(){
   close();stopOptics();automatic=0;climb=0;
   if(layer==='boat'){park();art.animate(t,false,0,0)}
   layer='ground';ui.classList.remove('exp-sail','exp-high','exp-climb');
   $('act').hidden=$('aux').hidden=$('marker').hidden=true
 }
 function travel(mode,x,y,z,heading,pitch=.12){
   exit();closeRiver();layer=mode;
   ui.classList.toggle('exp-sail',mode==='boat');ui.classList.toggle('exp-high',mode==='deck');
   set(x,y,z,heading,pitch);say('',0);refreshHUD()
 }
 function ashore(x,z,heading){
   travel('ground',x,terrain(x,z),z,heading,.09)
 }
 function house(){
   travel('deck',-3.865,A.deck,2.50,Math.PI,.08);flag(1)
 }
 function cross(){
   travel('deck',A.x,A.deck,2.53,0,.096);flag(1);automatic=-1;refreshHUD();
   say('沿桥过河 · 推摇杆或按 WASD 接管',2.4)
 }
 function board(){
   if(!route.moor()){info.textContent='码头被挡住了，请先移走河道里的物件。';return}
   const p=boat.at;travel('boat',p.x,p.y-.022,p.z,p.heading+.29,.13);
   say('前后划船，左右调整 · 也可以自动划行',3)
 }
 function view(){
   close();closeRiver();stopOptics();clear();tour=true;automatic=0;
   angle=-.814;tilt=ctx.camera.aspect<.82?.48:.33;radius=5.76;ui.classList.add('exp-tour');say('',0);refreshHUD()
 }
 function toggleLens(){
   if(layer==='climb')return;
   if(lens){stopOptics();return}
   close();closeRiver();stopOptics();zoom=2.5;lens=true;ui.classList.add('exp-lens');
   $('focus').hidden=false;$('lens').setAttribute('aria-pressed','true');say('',0);refreshHUD()
 }
 function rotate(dx,dy){
   if(!tour)return false;
   angle+=dx*.006;tilt=clamp(tilt+dy*.005,.07,1.33);return true
 }
 function wheel(d){
   if(tour)radius=clamp(radius+d*.004,2.4,9);
   else if(lens)zoom=clamp(zoom-d*.003,1.8,5);
   else return false;
   return true
 }
 function climbTree(){
   const up=layer==='ground';
   travel('climb',A.x,up?terrain(A.x,4.37):A.deck,up?4.37:3.95,0,.10);
   climb=up?.001:-.001;ui.classList.add('exp-climb')
 }
 function goSouth(){
   const {z,heading}=read();
   return z<=A.north||z<A.south&&Math.cos(heading)<0
 }
 function interact(){
   if(lens||tour){stopOptics();return}
   if(layer==='boat'){route.turnOn();refreshHUD();return}
   if(layer==='deck'){
     if(automatic){automatic=0;refreshHUD();return}
     if(dist(A.x,4.04)<.61){climbTree();return}
     if(built.span&&read().z<2.8){
       const north=goSouth();
       const z=clamp(read().z,-2.02,2.53);
       travel('deck',A.x,bridgeLevel(z),z,north?Math.PI:0,.096);
       automatic=north?1:-1;
     }else house();
     return
   }
   if(built.house&&dist(A.x,4.32)<.85){climbTree();return}
   if(built.boat&&dist(-6.06,2.07)<.91){board();return}
   if(built.span&&dist(A.x,-2.29)<.82){travel('deck',A.x,A.deck,-2.06,Math.PI);return}
   if(built.fire&&dist(-6.44,4.31)<1){change('lamp');return}
   open('works')
 }
 function aux(){
   if(lens){zoom=zoom>=4.99?2.5:5;return}
   if(tour){angle=angle<-.50?.81:-.814;return}
   if(layer==='boat'){ashore(-6.06,2.45,0);say('独木舟已系回木码头。');return}
   if(layer==='deck'){
     if(read().z<A.north){ashore(A.x,-2.84,Math.PI);return}
     if(read().z<A.south){house();return}
     travel('deck',A.x,A.deck,3.95,0);climbTree()
   }
 }
 function change(k){
   if(!plan.style(k)){say('保存失败，设置未改变。');return}
   art.rebuild();updatePanel();info.textContent=k==='roof'?'屋顶已换色。':s.lamp?'已点亮营灯。':'已熄灭营灯。'
 }
 function refreshHUD(){
   let act='',alt='';
   if(tour){act='退出全景';alt='换个角度'}
   else if(lens){act='收起望远镜';alt=zoom>=4.99?'2.5×':'5×'}
   else if(layer==='boat'){act=boat.auto?'停止划行':atBay()?'自动返航':'自动划行';alt=boat.u>A.launch-.012?'下船':'返回码头'}
   else if(layer==='deck'){
     const z=read().z;
     act=automatic?'停止过桥':dist(A.x,4.04)<.61?'下梯子':built.span&&z<2.8?goSouth()?'返回南岸':'自动过桥':'回到露台';
     alt=z<A.north?'北岸下桥':z<A.south?'回到树屋':'回到树下';
   }else if(layer==='ground'){
     if(built.house&&dist(A.x,4.32)<.85)act='爬梯登树屋';
     else if(built.boat&&dist(-6.06,2.07)<.91)act='乘独木舟';
     else if(built.span&&dist(A.x,-2.29)<.82)act='登上绳桥';
     else if(built.fire&&dist(-6.44,4.31)<1)act=s.lamp?'熄灭篝火':'点燃篝火'
   }
   if(hud!==act+'|'+alt){
     hud=act+'|'+alt;
     $('act').hidden=!act;$('act').textContent=act;
     $('aux').hidden=!alt;$('aux').textContent=alt
   }
 }
 // Project the same coordinates used for walking, with north along -Z.
 const chart=$('canvas'),cx=chart.getContext('2d');
 function drawMap(){
   const g=cx.createLinearGradient(0,0,720,440);
   g.addColorStop(0,'#b5c589');g.addColorStop(1,'#759d72');cx.fillStyle=g;cx.fillRect(0,0,720,440);
   for(let i=-18;i<18;i+=.3)for(let j=-11;j<11;j+=.3){
     const h=terrain(i,j);cx.fillStyle=water(i,j)>h?'#387f84':'rgba(22,74,55,'+clamp(h*.098,.04,.42)+')';
     cx.fillRect(360+i*20,220+j*20,6.3,6.3)
   }
   cx.lineCap='round';cx.beginPath();
   for(let j=0;j<=100;j++){
     const p=curve.getPointAt(j/100);cx.lineTo(360+20*p.x,220+20*p.y)
   }
   for(const [c,w] of [['#ccdaae',47],['#328d91',43],['#7ad1cb',3]]){cx.strokeStyle=c;cx.lineWidth=w;cx.stroke()}
   cx.lineWidth=1;cx.strokeStyle='#293c2c33';
   for(let i=0;i<720;i+=80){cx.beginPath();cx.moveTo(i,0);cx.lineTo(i,440);cx.stroke()}
   for(let i=0;i<440;i+=80){cx.beginPath();cx.moveTo(0,i);cx.lineTo(720,i);cx.stroke()}
   const dot=(x,z,c,r)=>{cx.fillStyle=c;cx.beginPath();cx.arc(360+x*20,220+z*20,r,0,6.29);cx.fill()};
   for(const p of ctx.plants)if(p.type==='tree')dot(p.x,p.z,'#24654baf',12);
   const text=(a,x,y)=>{cx.strokeStyle='#173928';cx.lineWidth=5;cx.font='600 24px sans-serif';cx.strokeText(a,x,y);cx.fillStyle='#fff8da';cx.fillText(a,x,y)};
   text('北 ↑',640,41);
   if(built.span){cx.fillStyle='#efb168';cx.fillRect(260,177,9,95)}
   for(const [name,x,z,tx,ty] of [['营地',-4.1,3.2,265,339],['码头',-6.06,1.65,148,264],['睡莲湾',2.3,2.5,429,288],['北岸',A.x,-2.2,234,148]]){
     dot(x,z,'#503824',10);dot(x,z,'#ffd481',7);text(name,tx,ty)
   }
   const progress=ctx.ledger.habitat36;
   if(progress){
     for(const p of FORAGE36){
       if(progress.picked & (1<<p.id))continue;
       dot(p.x,p.z,'#102b23',7);dot(p.x,p.z,['#f4ac68','#dae7ef','#ed659e'][p.k],4.8)
     }
     for(const [i,label] of ['落枝','溪石','花露'].entries()){
       const x=41+i*109;
       cx.fillStyle='#0d382adc';cx.fillRect(x-19,14,102,41);
       dot((x-360)/20,-9.3,['#f4ac68','#dae7ef','#ed659e'][i],8);text(label,x+15,43)
     }
   }
   if(pin){dot(pin.x,pin.z,'#ff6637',14);dot(pin.x,pin.z,'#fff1d9',6)}
   const p=read();cx.save();cx.translate(360+p.x*20,220+p.z*20);cx.rotate(p.heading);
   cx.fillStyle='#fff';cx.strokeStyle='#163d38';cx.lineWidth=4;
   cx.beginPath();cx.moveTo(0,-22);cx.lineTo(-13,12);cx.lineTo(0,7);cx.lineTo(13,12);cx.closePath();cx.stroke();cx.fill();cx.restore()
 }
 function mark(x,z,name){
   const point={x:clamp(x,-17.7,17.7),z:clamp(z,-10.7,10.7),name};
   const old=s.pin;s.pin=point;
   if(!ctx.save()){s.pin=old;info.textContent='无法保存路标。';return}
   pin=point;drawMap();info.textContent='已标记'+name+' · 收起地图后查看距离与方向。'
 }
 function initPin(p){
   if(p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<18&&Math.abs(p.z)<11)
     s.pin=pin={x:p.x,z:p.z,name:['树屋','木码头','睡莲湾','我的位置'].includes(p.name)?p.name:'路标'}
 }
 initPin(priorPin);
 chart.onclick=e=>{
   const r=chart.getBoundingClientRect();mark(36*((e.clientX-r.left)/r.width-.5),22*((e.clientY-r.top)/r.height-.5),'路标')
 };
 $('pin').onclick=()=>mark(read().x,read().z,'我的位置');
 $('unpin').onclick=()=>{delete s.pin;if(!ctx.save()){s.pin=pin;info.textContent='无法保存路标。';return}pin=null;drawMap();info.textContent='路标已清除。'};
 $('pier').onclick=()=>mark(-6.06,2.32,'木码头');
 $('tree').onclick=()=>mark(A.x,4.25,'树屋');
 $('cove').onclick=()=>{const p=curve.getPointAt(A.bay);mark(p.x,p.y,'睡莲湾')};
 for(const [id] of PLANS33)$(id).onclick=()=>{
   if(!built[id]){
     if(id==='boat'&&!route.moor()){info.textContent='河道被占用，请先清理码头附近。';return}
     const result=plan.buy(id);
     if(result){info.textContent=result;return}
     art.rebuild();updatePanel();
     info.textContent=PLANS33.find(row=>row[0]===id)[1]+'已建好。再点右侧按钮即可前往。';
   }else ({house,span:cross,boat:board,fire:()=>travel('ground',-5.72,terrain(-5.72,4.57),4.57,-.953,.25)})[id]()
 };
 $('act').onclick=interact;$('aux').onclick=aux;
 $('close').onclick=$('shade').onclick=close;
 $('map').onclick=() =>open('atlas');$('lens').onclick=toggleLens;
 $('works').onclick=()=>open('works');$('atlas').onclick=()=>open('atlas');
 $('tent').onclick=()=>{close();pitchTent()};
 $('camp').onclick=()=>ashore(A.x,4.72,0);$('pan').onclick=view;
 $('light').onclick=()=>change('lamp');$('roof').onclick=()=>change('roof');
 btn('camp').textContent='营地建设';btn('camp').onclick=()=>open('works');
 ui.classList.add('has-exp');
 function advance(dt,forward,side){
   t+=dt;cool=Math.max(0,cool-dt);
   const p=read();
   if(held()){forward=side=0}
   let force=null;
   if(layer==='boat'){
     const previous=boat.at.heading;
     if(!held()&&!route.row(dt,forward,side)&&!cool){say('前面太浅或有障碍，请倒划或左右调整。');cool=3}
     const a=boat.at,lift=.007*Math.sin(t*2.4);
     stroke=Math.min(1,Math.abs(boat.v)+Math.abs(boat.side));phase+=dt*stroke*5.3;
     force={x:a.x,y:a.y-.022+lift,z:a.z,dir:Math.PI-a.heading-.072*boat.side,angle:a.heading,turn:a.heading-previous};
     if(atBay()&&!held())flag(4)
   }else if(layer==='climb'){
     const up=climb>0,k=Math.min(1,Math.abs(climb)+dt*.69);
     climb=up?k:-k;const a=up?k:1-k,g=terrain(A.x,4.37);
     force={x:A.x,y:g+(A.deck-g)*a,z:4.37-.42*a,dir:Math.PI,angle:0};
     if(k===1){
       layer=up?'deck':'ground';ui.classList.remove('exp-climb');ui.classList.toggle('exp-high',up);climb=0;
       if(up)flag(1)
     }
   }else if(layer==='deck'){
     if(Math.abs(forward)+Math.abs(side)>.08)automatic=0;
     if(automatic&&!held()){
       const {z,arrived}=bridgeStep(p.z,automatic,dt);
       force={x:A.x,y:bridgeLevel(z),z,dir:automatic<0?Math.PI:0,angle:automatic<0?0:Math.PI};
       if(arrived)automatic=0
     }
     if((force?.z??p.z)<A.north+.015&&built.span)flag(2)
   }
   art.animate(t,layer==='boat',phase,stroke);refreshHUD();
   $('marker').hidden=!sheet.hidden||!pin||tour||lens;
   if(pin&&!$('marker').hidden){
     const d=dist(pin.x,pin.z),angle=Math.atan2(pin.x-p.x,p.z-pin.z)-p.heading;
     const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle*4/Math.PI)%8+8)%8];
     $('marker').textContent=(d<.35?'已抵达':arrow+' '+d.toFixed(1)+' m')+' · '+pin.name
   }
   return force
 }
 function focus(item){
   const el=$('focus').querySelector('span');
   el.textContent=zoom.toFixed(1)+'×　'+(item?item.name+' · '+item.dist.toFixed(1)+' m':'对准动物，点观察')
 }
 function overview(camera,aim){
   const r=radius,a=Math.cos(tilt)*r;
   aim.set(-4.65,2.38,2.19);
   camera.position.set(aim.x+Math.sin(angle)*a,aim.y+Math.sin(tilt)*r,aim.z-Math.cos(angle)*a);
   camera.position.y=Math.max(camera.position.y,terrain(camera.position.x,camera.position.z)+.4);
   camera.lookAt(aim)
 }
 function hotkey(code){
   if(!sheet.hidden){
     if(code==='Escape'||(code==='KeyB'&&tab==='works')||(code==='KeyM'&&tab==='atlas'))close();
     else if(code==='KeyB'||code==='KeyM')open(code==='KeyB'?'works':'atlas');
     return true
   }
   if(layer==='climb')return true;
   if(code==='KeyB'){open('works');return true}
   if(code==='KeyM'){open('atlas');return true}
   if(code==='KeyZ'){toggleLens();return true}
   if(code==='KeyF'){interact();return true}
   if(code==='Escape'&&(tour||lens)){stopOptics();return true}
   if(tour&&code!=='KeyP')return true;
   if(layer!=='ground'&&['Space','KeyC'].includes(code))return true;
   return false
 }
 exit();
 return {exit,advance,focus,overview,idle(dt){t+=dt;art.animate(t,false,0,0)},wheel,rotate,hotkey,plan,route,
   get layer(){return layer},get frozen(){return held()||lens},get tour(){return tour},
   get lens(){return lens?zoom:0},get open(){return !sheet.hidden},
   get arm(){return Math.sin(phase)*stroke}}
}
