// The terrestrial and aerial companions share one story, but can also roam
// freely. Only quest state is persisted. A fresh visit always starts on foot.
function fieldRides(ctx,ui,kit){
 const {read,set,clear,say,exp,hero,parts,closeRiver}=kit;
 const story=bloomStory(ctx.ledger,ctx.env,ctx.save),{s}=story;
 const roster=residentRoster(ctx,read);
 const physics=ridePhysics(ctx,story),{a}=physics,trial=skyTrial(story),art=rideArt(ctx,story,physics,trial,roster);
 const root=document.createElement('div');root.id='rides35';ui.appendChild(root);
 const antIcon='<svg viewBox="0 0 80 64" aria-hidden="true"><g fill="none" stroke="#efbb7c" stroke-width="2.4" stroke-linecap="round"><path d="M40 33 34 21 20 18M44 30 44 14 36 7M47 31 58 17 68 19M43 34 39 49 25 57M49 34 53 51 62 56M53 32 65 41 73 40M57 19 59 8 66 4M61 22 72 13 77 14"/></g><g stroke="#542126" stroke-width="1.5"><ellipse fill="#bb5537" cx="22" cy="38" rx="17" ry="12" transform="rotate(-14 22 38)"/><ellipse fill="#d97445" cx="43" cy="31" rx="10" ry="9"/><circle fill="#e48848" cx="58" cy="25" r="11"/><path fill="#57bca0" d="M34 22h14l-2 10H35z"/></g><circle cx="62" cy="23" r="4" fill="#1c2022"/><circle cx="63" cy="22" r="1.5" fill="white"/></svg>';
 const flyIcon='<svg viewBox="0 0 80 64" aria-hidden="true"><g stroke="#0d2138" stroke-width="3.8" stroke-linejoin="round"><path fill="#519dff" d="M39 34C-1-1 13 80 37 49L40 37 43 49C69 78 81 3 41 34Z"/><path fill="#46dbeb" d="M40 35C32 9 7 4 4 8Q4 40 40 37Q74 41 76 8C70 4 50 10 40 35Z"/><path d="M40 23v21M40 34 15 17M40 34 65 17M40 32l-4-15m4 15 4-15" stroke-width="2"/></g><g fill="#ffdc7c"><circle cx="24" cy="46" r="4"/><circle cx="56" cy="46" r="4"/></g></svg>';
 function icon40(t){
   return t?.variant===1?flyIcon:flyIcon.replace('#519dff',t?.variant===2?'#edb547':'#e2691e').replace('#46dbeb',t?.variant===2?'#ffe391':'#ffab43')
 }
 const btn=(id,label)=>'<button id="rd-'+id+'">'+label+'</button>';
 root.innerHTML=btn('call',icon40()+'林间伙伴')+
  '<div id="rd-live" hidden><div id="rd-goal"></div><div id="rd-controls">'+btn('act','循香')+btn('out','下蚁背')+'</div>'+
  '<div id="rd-extra">'+btn('look','侧面')+btn('fast','加速')+btn('up','升高')+btn('down','降低')+'</div></div>'+
  '<div id="rd-shade" hidden></div><section id="rd-panel" aria-label="林间伙伴" hidden>'+
  '<div class="rd-title"><strong>林间伙伴</strong>'+btn('close','×')+'</div><div class="rd-body">'+
  '<div class="rd-story"><b>一粒种子的旅行</b><span id="rd-count"></span></div><div id="rd-steps"></div>'+
  '<div id="rd-prompt"></div>'+
  '<div class=rd-native>'+btn('ant',antIcon+'<span><b>骑上切叶蚁</b><small>翻过土坡，背起一粒种子</small></span>')+btn('ant-next','换一只')+'</div>'+
  '<div class=rd-native>'+btn('fly',flyIcon+'<span><b>钩住蝴蝶</b><small>单手悬挂，飞越林梢采花粉</small></span>')+btn('fly-next','换一只')+'</div>'+
  btn('help','补充林间伙伴')+btn('race','<b>穿花试飞</b><small id="rd-best"></small>')+
  '<div class="rd-row">'+btn('color','琥珀蝶翼')+btn('again','再种一株')+'</div><p id="rd-tip" role="status"></p></div></section>';
 const $=id=>root.querySelector('#rd-'+id),panel=$('panel');
 let clock=0,lift=0,angle=0,landing=null,cool=0,signature='',view=0;
 const isOpen=()=>!panel.hidden;
 const available=()=>!exp.frozen&&exp.layer!=='climb'&&!ui.classList.contains('watching')&&!ui.classList.contains('log-open');
 const name=k=>k==='ant'?'切叶蚁':'蝴蝶';
 function message(){
   for(const k of ['ant','fly']){
     const t=roster.choose(k),el=$(k),fly=k==='fly';
     if(fly)for(const b of [el,$('call')])b.querySelector('svg').outerHTML=icon40(t);
     el.disabled=!t;$(k+'-next').disabled=roster.list(k).length<2;
     el.querySelector('b').textContent=t?(fly?'钩住 ':'骑上 ')+t.name:'暂无'+(fly?'成年蝴蝶':'空闲工蚁');
     el.querySelector('small').textContent=t?(fly?t.S.VAR[t.variant]:'切叶蚁')+' · 能量 '+Math.round(100*t.energy)+'% · 亲密 '+(t.bond18||0):fly?'等待羽化或从缸外引入':'等工蚁出巢或放下食物';
   }
   $('help').hidden=!ctx.support40.low('ant')&&!ctx.support40.low('butterfly');
   $('race').disabled=!trial.current()&&!roster.choose('fly');
   const p=BLOOM_PATH[s.step];
   $('best').textContent=trial.current()?'退出挑战':s.best?'最佳 '+(s.best/1000).toFixed(2)+' 秒':'6 道花环 · 计时挑战';
   $('steps').innerHTML=['搬种','播种','采粉','授粉'].map((l,i)=>'<span class="'+(s.step===i?'current':s.step>i?'done':'')+'">'+(s.step>i?'✓ ':i+1+' ')+l+'</span>').join('');
   $('count').textContent=s.runs?'已开花 '+s.runs+' 次':'初次旅程';
   $('prompt').textContent=p?'和'+name(p.kind)+'一起去'+p.name+'，'+p.action+'。':'花圃开花了！可以给蝴蝶换上琥珀色的翅膀。';
   $('color').hidden=!s.runs;$('color').textContent=s.amber?'还原本色':'换琥珀蝶翼';
   $('again').hidden=s.step!==4;
   $('tip').textContent=s.step===4?'本次旅程已保存。可以自由骑行，也可以开始下一趟。':'选中缸里的居民一起旅行。下坐骑后，它会从落脚点继续生活。'
 }
 function close(){
   panel.hidden=$('shade').hidden=true;ui.classList.remove('ride-menu');clear();lift=0
 }
 function menu(){
   if(landing||!available())return;
   if(isOpen()){close();return}
   clear();lift=0;closeRiver();ui.classList.add('ride-menu');panel.hidden=$('shade').hidden=false;message()
 }
 function end(){
   close();trial.stop();roster.release();physics.exit();landing=null;view=angle=0;signature='';
   ui.classList.remove('on-ride','on-wing','trial36');$('live').hidden=true;
   hero.rotation.x=hero.rotation.z=0;hero.rotation.order='XYZ';
   art.draw(clock,0,hero,parts,false)
 }
 function begin(kind){
   const loc=read();
   if(landing)return false;
   if(kind==='ant'&&!roster.choose(kind)){
     const resting=ctx.animals.ant.find(t=>t.alive&&t.hidden&&t.stage==='adult'&&!t.carry&&!t.stuck&&!t.heldBy&&!t.wrapped);
     if(resting){resting.hidden=false;resting.state='idle';resting.tt=0}
   }
   const t=roster.choose(kind);
   if(!t){
     const msg=kind==='ant'?'没有空闲工蚁。请等它出巢或放下食物。':'缸里暂时没有可同行的成蝶。';
     if(isOpen()){message();$('tip').textContent=msg}else say(msg);
     return false
   }
   if(kind==='ant'&&a.kind==='fly'){close();land('ant');return}
   if(kind==='ant'&&exp.layer==='deck'){ $('tip').textContent='木板太窄了，请先回到树下，或乘蝴蝶出发。';return }
   if(!physics.begin(kind,loc)){
     const text='附近没有合适的落脚处。先乘蝶飞到开阔的岸边吧。';
     if(isOpen())$('tip').textContent=text;else say(text);
     return
   }
   a.preview40=false;trial.stop();roster.take(kind,t);kit.recordRide(t.S.name);close();exp.exit();closeRiver();view=angle=0;signature='';
   set(a.x,a.y,a.z,a.yaw,kind==='ant'?.12:.11);
   // Show the animal's profile at rest. Movement then steers relative to view.
   if(kind==='ant')a.yaw-=2.08;else a.yaw-=.27;
   ui.classList.add('on-ride');ui.classList.toggle('on-wing',kind==='fly');$('live').hidden=false;
   $('out').textContent=kind==='ant'?'下蚁背':'落地';
   say(t.name+' 和你一起出发。',1.7);refresh();return true
 }
 function land(next=''){
   if(landing)return;
   const q=physics.dry(a.x,a.z);
   if(!q){say('这里不能落脚，请飞到更平坦的岸边。');return}
   trial.stop();clear();lift=0;a.auto=false;a.pace=0;
   if(a.kind==='ant'){const yaw=a.yaw;end();set(q.x,q.y,q.z,yaw,.11);say('回到地面。',1.5);return}
   landing={q,next,t:0,from:{x:a.x,y:a.y,z:a.z}};
   refresh()
 }
 function refresh(){
   if(!a.kind)return;
   const gate=trial.current();ui.classList.toggle('trial36',!!gate);
   if(gate){
     const [x,y,z]=gate;
     const d=Math.hypot(x-a.x,z-a.z),dy=y-(a.y+.35);
     const vertical=Math.abs(dy)<.54?'高度合适':dy>0?'↑ 升高':'↓ 降低';
     const msg=(trial.race.index+1)+'/6 · '+d.toFixed(1)+' m　'+vertical+'　'+trial.race.elapsed.toFixed(1)+' s';
     $('goal').textContent=msg;$('act').textContent='对准花环';
     $('act').disabled=$('out').disabled=false;
     $('fast').textContent=a.sprint?'慢行':'加速';$('look').textContent=['侧面','正面','跟随'][view];signature='';
     return
   }
   const p=a.preview40?BLOOM_PATH[2]:BLOOM_PATH[s.step],near=a.preview40?Math.hypot(a.x-p.x,a.z-p.z)<.94:story.check(a);
   const d=p?Math.hypot(p.x-a.x,p.z-a.z):0;
   const yaw=p?Math.atan2(p.x-a.x,a.z-p.z)-read().heading:0;
   const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(yaw*4/Math.PI)%8+8)%8];
   const msg=a.preview40?(near?'抵达北岸 · 随时换乘切叶蚁开启种子旅行':'飞越河谷 · 北岸花冠　'+arrow+' '+d.toFixed(1)+' m'):landing?'寻找落脚点…':!p?'花圃盛开 · 琥珀蝶翼已解锁':(s.step+1)+'/4　'+p.task+' · '+p.name+'　'+(near?'到达':arrow+' '+d.toFixed(1)+' m');
   const action=a.preview40&&near?'骑蚁搬种':landing?'降落中':!p?(a.kind==='fly'?'换蝶翼':'钩住蝴蝶'):p.kind!==a.kind?p.kind==='fly'?'钩住蝴蝶':'换乘蚂蚁':near?p.action:a.auto?'停止带路':'带路去'+p.name;
   const sig=msg+action+a.sprint+view;
   if(sig===signature)return;
   signature=sig;$('goal').textContent=msg;$('act').textContent=action;$('act').disabled=$('out').disabled=!!landing;
   $('fast').setAttribute('aria-pressed',String(a.sprint));
   $('fast').textContent=a.sprint?'慢行':'加速';$('look').textContent=['侧面','正面','跟随'][view]
 }
 function color(){
   if(!story.dye()){say('换色未保存，请检查本地存储。');return}
   art.dye();message();say(s.amber?'琥珀蝶翼':'原本的蝶翼',1.8)
 }
 function act(){
   if(!a.kind||landing)return;
   if(trial.current()){view=0;trial.race.align=true;return}
   if(a.preview40){
     const goal=BLOOM_PATH[2];
     if(Math.hypot(goal.x-a.x,goal.z-a.z)<.94)begin('ant');else physics.guide();
     refresh();return
   }
   const p=BLOOM_PATH[s.step];
   if(!p){if(a.kind==='ant')begin('fly');else color();return}
   if(p.kind!==a.kind){begin(p.kind);return}
   if(!story.check(a)){physics.guide();refresh();return}
   const reward=story.action(a);
   if(reward<0){say('进度未保存，请检查存储空间后重试。');return}
   a.auto=false;a.pace=0;
   say(['','把种子绑好了，送它去花圃吧。','种子发芽了！钩住蝴蝶去北岸取粉。','花粉沾上了蝶腹，带它回家吧。','花开了！获得 '+reward+' 孢子，解锁琥珀蝶翼。'][s.step],3.7);
   refresh()
 }
 $('race').onclick=()=>{
   if(trial.current()){trial.stop();close();refresh();say('已退出试飞。');return}
   if(!begin('fly'))return;
   physics.begin('fly',SKY_START);
   a.y=SKY_START.y;a.altitude=1.42;
   set(a.x,a.y,a.z,a.yaw,.115);
   trial.start();say('移动开始计时，穿过金环。蓝环是下一站。',4);refresh()
 };
 for(const k of ['ant','fly'])$(k+'-next').onclick=()=>{roster.cycle(k);message()};
 $('call').onclick=menu;$('close').onclick=$('shade').onclick=close;
 $('help').onclick=()=>{
   const n=ctx.support40.help('ant')+ctx.support40.help('butterfly');
   message();$('tip').textContent='从巢穴与蛹房补充了 '+n+' 只伙伴。';ctx.save()
 };
 $('ant').onclick=()=>begin('ant');$('fly').onclick=()=>begin('fly');$('out').onclick=()=>land();
 $('color').onclick=color;
 $('again').onclick=()=>{if(story.restart()){message();refresh()}else $('tip').textContent='无法保存新的旅程。'};
 $('act').onclick=act;$('fast').onclick=()=>{a.sprint=!a.sprint;refresh()};
 $('look').onclick=()=>{view=(view+1)%3;refresh()};
 for(const [key,value] of [['up',1],['down',-1]]){
   const el=$(key);
   el.onpointerdown=e=>{if(landing)return;el.setPointerCapture(e.pointerId);lift=value;a.auto=false;a.altitude=Math.min(4.15,Math.max(.48,a.altitude+.22*value))};
   el.onpointerup=el.onlostpointercapture=el.onpointercancel=()=>{lift=0}
 }
 function key(code,repeat){
   if(isOpen()){
     if(!repeat&&['Escape','KeyG'].includes(code))close();
     return true
   }
   if(code==='KeyG'&&available()){if(!repeat)menu();return true}
   if(!a.kind)return false;
   if(landing)return true;
   const fn={Escape:()=>land(),KeyF:act,KeyV:()=>$('look').click(),KeyX:()=>land()}[code];
   if(fn){if(!repeat)fn();return true}
   return ['KeyM','KeyB','KeyR','KeyZ'].includes(code)
 }
 function step(dt,f,r,yaw,vertical,boost){
   clock+=dt;cool-=dt;
   if(!a.kind)return null;
   if(!roster.available(roster.rider)){end();say('同行结束，居民已离开。');return null}
   const ant=a.kind==='ant',guided=a.auto;
   if(landing){
     const {q,from,next}=landing;
     landing.t=Math.min(1,landing.t+dt*1.22);
     const u=landing.t*landing.t*(3-2*landing.t);
     for(const k of ['x','y','z'])a[k]=from[k]+(q[k]-from[k])*u;
     a.phase+=dt*9;
     if(landing.t===1){
       const yaw=a.yaw;end();set(q.x,q.y,q.z,yaw,.125);
       if(next){begin(next);return step(0,0,0,yaw,0,false)}
       return null
     }
   }else if(!isOpen()){
     physics.move(dt,f,r,yaw,lift||vertical,boost);
     const result=trial.tick(dt,a,Math.abs(f)+Math.abs(r)>.08);
     if(result===1)say('穿过花环！下一环已点亮。',1.1);
     if(result>1||result<0){
       const time=trial.race.elapsed.toFixed(2)+' 秒';
       say(result<0?'完成试飞，成绩保存失败。':(result===3?'新纪录 · ':'试飞完成 · ')+time,4);
       a.pace=0
     }
     if(a.blocked){if(cool<=0){say(ant?'前面有障碍。绕开它，或钩住蝴蝶越过去。':'已经到缸壁了，换个方向吧。',2);cool=3}}

   }
   refresh();
   angle+=([0,1.17,Math.PI][view]-angle)*(1-Math.exp(-dt*6));
   const y=a.y+(ant?.183+.005*Math.sin(2*a.phase):.028*Math.sin(a.phase));
   // During the last bend, frame the flower from the clearing. Facing the
   // rider's heading from behind would put the treehouse rail in the shot.
   const garden=BLOOM_PATH[3];
   let aim=a.yaw;
   if(guided&&a.auto&&!ant&&s.step===3&&view===0){
     const d=Math.hypot(a.x-garden.x,a.z-garden.z);
     const k=Math.min(1,Math.max(0,(2.72-d)/1.6));
     aim+=Math.atan2(Math.sin(-1.06-aim),Math.cos(-1.06-aim))*k*k*(3-2*k)
   }
   let turn=guided&&a.auto?Math.atan2(Math.sin(aim-yaw),Math.cos(aim-yaw))*(1-Math.exp(-dt*4)):0;
   if(trial.race.align&&trial.current()){
     const [x,,z]=trial.current();
     turn=Math.atan2(x-a.x,a.z-z)-yaw;trial.race.align=false
   }
   return {x:a.x,y,z:a.z,dir:Math.PI-a.yaw,angle:yaw+turn}
 }
 function pose(active,dt){
   if(a.kind){
     const ant=a.kind==='ant',v=Math.sin(a.phase);
     hero.rotation.order='YXZ';hero.rotation.x=ant?-a.grade*.55:.11+.053*v;
     hero.rotation.z=ant?a.bank*.14:-a.bank*.68+.059*v;
     parts.suit.rotation.set(ant?.19:.016,0,ant?0:-.092);
     parts.helmet.rotation.x=ant?-.12:-.09;
     for(const s of [-1,1]){
       const leg=parts['leg'+s],arm=parts['arm'+s],hooked=s<0;
       leg.rotation.set(ant?(parts.suit.position.y>.42?-1.49:-1.12):.21+s*.20*v,0,ant?(parts.suit.position.y>.42?1.02:.84)*s:s*.19);
       parts['shin'+s].rotation.x=ant?(parts.suit.position.y>.42?1.76:1.38):.5+.24*(1+s*v);
       parts['foot'+s].rotation.x=ant?-.24:-.28;
       arm.rotation.set(ant?-1.03:hooked?-2.82:.19+.18*v,0,ant?.19*s:hooked?-.38:.94+.14*v);
       parts['forearm'+s].rotation.x=ant?-.39:hooked?-.17:-.34
     }
   }else{
     parts['leg-1'].rotation.z=parts.leg1.rotation.z=0
   }
   art.draw(clock,dt,hero,parts,active)
 }
 function invite(t){
   if(!roster.select(t)||a.kind||!available()||landing)return false;
   return begin(t.sp==='ant'?'ant':'fly')
 }
 return {a,roster,begin,invite,step,pose,key,end,story,physics,trial,menu,act,get open(){return isOpen()},get angle(){return angle},blur(){lift=0}}
}
