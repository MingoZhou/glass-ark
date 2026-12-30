function fieldPanel(ctx,ui,kit,rides,exp){
 const {read,clear,say}=kit;
 const book=fieldJournal(ctx,read,rides),art=fieldModels(ctx,book),{s}=book;
 const box=document.createElement('div');box.id='field36';ui.appendChild(box);
 const icon='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M7 6V4q5-5 10 0v2M4 10Q4 5 8 5h8q4 0 4 5v9q0 2-3 2H7q-3 0-3-2zM4 11h16M9 11v3h6v-3M9 18h6"/></svg>';
 box.innerHTML='<button id="fk-open">'+icon+'野外手册</button><button id="fk-target" hidden></button>'+
 '<div id="fk-cover" hidden></div><section id="fk-sheet" aria-label="野外手册" hidden><header>'+icon+'<strong>野外手册</strong><span id="fk-day"></span><button id="fk-close" aria-label="关闭">×</button></header>'+
 '<div id="fk-stock"></div><nav><button id="fk-find">采集</button><button id="fk-build">营造</button><button id="fk-life">居民</button></nav>'+
 '<div id="fk-list"></div><div id="fk-msg" role="status"></div></section>';
 const $=id=>box.querySelector('#fk-'+id),sheet=$('sheet'),rows=$('list');
 let tab='find',point=null,clock=0,active=false,notice='',rev=-1;
 const available=()=>!exp.frozen&&!exp.lens&&!rides.open&&!rides.trial.current()&&!ui.matches('.watching,.log-open,.exp-tour,.exp-climb,.exp-sail,.exp-high');
 const open=()=>!sheet.hidden;
 const cost=c=>c.map((v,i)=>v?MAT36[i]+' '+v:'').filter(Boolean).join(' · ');
 function close(){
   sheet.hidden=$('cover').hidden=true;ui.classList.remove('field-open');clear()
 }
 function button(label,id,fn,muted=false){
   const el=document.createElement('button');el.type='button';el.id='fk-'+id;el.textContent=label;el.onclick=fn;
   if(muted)el.classList.add('fk-quiet');
   return el
 }
 function row(title,body,controls=[],kind=''){
   const r=document.createElement('div');r.className='fk-row '+kind;
   const t=document.createElement('div'),h=document.createElement('b'),p=document.createElement('small');
   h.textContent=title;p.textContent=body;t.append(h,p);r.append(t,...controls);rows.append(r);return r
 }
 function execute(result){
   notice=result.msg;
   if(result.ok&&point&&point.id!=null&&book.spent(point))point=null;
   if(open())paint();else say(notice,2.6)
   art.update(0,point,active)
 }
 function mark(p){
   point=p;close();clear();
   say('已标记'+p.name+'，跟着方向箭头走。',2.1)
 }
 function paint(){
   book.dawn();rev=s.day;
   $('day').textContent='第 '+s.day+' 天 · 巡护 '+s.days+' 天';
   $('stock').textContent=MAT36.map((n,i)=>n+'  '+s.bag[i]).join('　 · 　');
   for(const key of ['find','build','life'])$(key).setAttribute('aria-pressed',String(key===tab));
   const scroll=rows.scrollTop;rows.replaceChildren();
   if(tab==='find'){
     const order=book.order();
     const finished=s.delivered;
     const take=button(finished?'已交付':'交付','deliver',()=>execute(book.deliver()),finished);
     take.disabled=finished;
     row('今日巡护 · '+order.name,(s.cared.length?'✓ 已陪伴居民':'陪伴一只居民')+'，交付 '+cost(order.c)+'，获得 '+order.payout+' 孢子',[take],'fk-order');
     for(let k=0;k<3;k++){
       const p=book.nearest(k),near=p&&book.inReach(p),left=FORAGE36.filter(q=>q.k===k&&!book.spent(q)).length;
       const label=p?p.zone+'　'+book.dist(p).toFixed(1)+' m · 剩 '+left+' 处':'今天已采完，明日恢复';
       row(MAT36[k],label,p?[button(near?'采集':'寻路','pick'+k,()=>near?execute(book.gather(p)):mark(p),!near)]:[],'fk-node k'+k)
     }
     const traits=s.days<3?'再巡护 '+(3-s.days)+' 天，每次采集多得一份材料。':s.days<7?'采集量 +1。再巡护 '+(7-s.days)+' 天，陪伴额外增加 4 点亲密。':'已解锁丰收与默契。采集 +1，陪伴亲密 +4。';
     row('采集 '+s.collected+' 份 · 陪伴 '+s.met+' 次',traits,[],'fk-foot')
   }else if(tab==='build'){
     for(const [i,w] of WORKS36.entries()){
       const rank=s.rank[i],recipe=book.recipe(i),near=book.inReach(w);
       const ops=[];
       if(rank<3)ops.push(button(rank?'升级':'建造','make'+i,()=>execute(book.build(i)),!book.canAfford(recipe)));
       const used=s.worked&1<<i;
       if(rank)ops.push(button(near?(used?'已用':w.use):'寻路','use'+i,()=>near?execute(book.operate(i)):mark(w),true));
       row(w.name+' · '+(rank?'Lv.'+rank:'未建'),w.hint+(rank<3?'\n'+cost(recipe):'\n已满级'),ops)
     }
     row('五处工地 · 各可升至三级','在固定地点建造，使用前先走近。每个游戏日可用一次，升级能提高产量。',[],'fk-foot')
   }else{
     const people=book.neighbors(),on=rides.roster.rider;
     if(!people.length)row('附近还没有居民','走近一只动物，或在「林间伙伴」里选择缸中的切叶蚁或蝴蝶。');
     for(const t of people){
       const done=s.cared.includes(t.uid18),edible=t.sp==='ant'||t.sp==='butterfly';
       const ops=[button(done?'已陪伴':canGreet37(t)?.[0]||'招呼','greet'+t.id,()=>execute(book.care(t,false)),true)];
       ops[0].disabled=done;
       if(!done&&edible)ops.push(button('喂花露','feed'+t.id,()=>execute(book.care(t,true))));
       if(!on&&edible&&rides.roster.available(t))ops.push(button('同行','ride'+t.id,()=>{
         if(!book.neighbors().includes(t)||!rides.roster.available(t)){notice='它已走远，靠近后再试。';paint();return}
         close();rides.invite(t)
       },true));
       const species=t.S.VAR?.[t.variant]||t.S.name;
       row((on===t?'同行 · ':'')+t.name,species+' · '+book.dist(t).toFixed(1)+' m\n亲密 '+(t.bond18||0)+'　能量 '+Math.round(t.energy*100)+'%',ops)
     }
     row('附近 2.45 m · 同一个体每天一次','招呼 +7 亲密，喂花露 +12 并补充能量。亲密到 20 后，骑蚁采木石、乘蝶采花露可多得一份。',[],'fk-foot')
   }
   if(point)rows.append(button('取消路标','clear',()=>{point=null;paint()},true));
   rows.scrollTop=scroll;
   $('msg').textContent=notice||({find:'金圈标出目标。靠近后点路标或按 T。',build:'建筑和材料随当前雨林缸保存。',life:'互动会写入这位居民的生活日记。'})[tab]
 }
 function toggle(){
   if(open())return close();
   if(!available())return;
   clear();rides.a.auto=false;rides.blur();notice='';
   tab=rides.a.kind?'life':'find';
   sheet.hidden=$('cover').hidden=false;ui.classList.add('field-open');paint();rows.scrollTop=0
 }
 $('close').onclick=$('cover').onclick=close;$('open').onclick=toggle;
 for(const key of ['find','build','life'])$(key).onclick=()=>{tab=key;notice='';paint();rows.scrollTop=0};
 function quick(){
   if(!available())return;
   const p=point||book.nearest();
   if(!p)return say('今天的材料已采完。');
   if(!book.inReach(p)){if(point)say(book.dist(p)<1.16?'降低高度或落地后再试。':'沿箭头靠近金圈。',1.8);else mark(p);return}
   execute(p.id==null?book.operate(WORKS36.indexOf(p)):book.gather(p))
 }
 $('target').onclick=quick;
 function key(code,repeat){
   if(open()){
     if(!repeat&&['KeyQ','Escape'].includes(code))close();
     return true
   }
   if(!available()||!['KeyQ','KeyT'].includes(code))return false;
   if(!repeat)(code==='KeyQ'?toggle:quick)();return true
 }
 function update(dt,live){
   active=live;clock+=dt;book.dawn();
   if(point?.id!=null&&book.spent(point))point=null;
   art.update(dt,point,live);
   if(!live)return;
   if(open()&&rev!==s.day)paint();
   if(clock<.1&&dt>0)return;
   clock=0;
   const p=point||book.nearest(),near=p&&book.inReach(p);
   const show=!!point||near&&!rides.a.kind;
   $('target').hidden=!show;
   if(show){
     const loc=read(),a=Math.atan2(p.x-loc.x,loc.z-p.z)-loc.heading;
     const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(a*4/Math.PI)%8+8)%8];
     $('target').textContent=near?(p.use||'采集')+' · '+p.name:arrow+' '+p.name+' '+book.dist(p).toFixed(1)+' m';
     $('target').classList.toggle('ready',!!near)
   }
 }
 return {update,key,close,book,frame:art.frame,get open(){return open()}}
}
