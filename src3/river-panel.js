// The notebook stays live. A 4 Hz refresh keeps mobile DOM work off the frame path.
function riverPanel(ui,eco,ctx,go,clear,label,track){
 const {life}=eco,{s}=life,{env}=ctx;
 const root=document.createElement('div');
 root.id='river32';
 const mark='<svg viewBox="0 0 40 28" width="32" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="M3 12Q16-4 29 11L37 5L36 18L29 12Q16 26 3 12Z"/><path d="M14 5Q20 12 14 18M6 24q5-3 10 0t10 0t10 0"/><circle cx="10" cy="11" r="1.4" fill="currentColor"/></svg>';
 root.innerHTML='<button id="rv-open" aria-expanded="false" aria-controls="rv-sheet">'+mark+
  label('河流手记','River life')+'<span id="rv-badge"></span></button>'+
  '<section id="rv-sheet" hidden><header>'+mark+'<strong>'+label('河流手记','River life')+'</strong><button id="rv-close" aria-label="'+label('收起手记','Close')+'">×</button></header>'+
  '<div id="rv-scroll"><div class="rv-cap"><b>'+label('雨林河谷','Rainforest')+'</b><span id="rv-flow"></span></div>'+
  '<div class="rv-water"><div>'+label('溶氧','O₂')+' <span id="rv-air"></span><i><em></em></i></div><div>'+label('藻量','Algae')+' <span id="rv-algae"></span><i><em></em></i></div></div>'+
  '<div class="rv-count">'+['成鱼','幼鱼','鱼卵','水蚤'].map((k,i)=>'<div><b></b>'+label(k,['Adults','Fry','Eggs','Fleas'][i])+'</div>').join('')+'</div>'+
  '<div class="rv-cap"><b>'+label('下游卵床','Nursery')+'</b><span id="rv-stage"></span></div>'+
  '<p id="rv-advice"></p><div class="rv-actions"><button id="rv-nest">'+label('去看卵床','Visit nest')+'</button><button id="rv-feed"></button><button id="rv-pump"></button></div>'+
  '<div class="rv-controls"><button id="rv-track">'+label('追踪短鲷','Track')+'</button><button id="rv-speed" title="'+label('切换全缸时间速度','Change simulation speed')+'"></button></div>'+
  '<p id="rv-status" role="status"></p><div class="rv-cap"><b>'+label('河谷记录','Field notes')+'</b><span id="rv-total"></span></div>'+
  '<ol></ol></div></section>';
 ui.appendChild(root);
 const $=id=>root.querySelector('#rv-'+id);
 const sheet=$('sheet'),open=$('open'),numbers=root.querySelectorAll('.rv-count b'),bars=root.querySelectorAll('em');
 let latest='',expiry=0,last=-1;
 function note(msg){$('status').textContent=msg;expiry=performance.now()+4100}
 function refresh(force=false){
   if(!force&&Math.abs(s.t-last)<.25)return;
   last=s.t;
   const pool=s.pools[2],egg=pool.nest;
   $('badge').textContent=egg?label('有卵','Eggs'):pool.fish.some(life.isFry)?label('幼鱼','Fry'):'';
   if(sheet.hidden)return;
   const {o2,cover,adult,fry,eggs,food,quality,ready}=life.summary();
   $('air').textContent=o2+'%';$('algae').textContent=cover+'%';
   bars[0].style.width=o2+'%';bars[1].style.width=cover+'%';
   $('speed').textContent=label('全缸 ','Speed ')+(env.speed?env.speed+'×':label('已暂停','paused'));
   $('flow').textContent=(env.pump?label('活水','Flowing'):label('缓流','Slow'))+' · '+Math.floor(env.coins)+label(' 孢子',' spores');
   numbers.forEach((b,i)=>b.textContent=[adult,fry,eggs,food][i]);
   $('stage').textContent=egg?label('孵化 ','Incubating ')+Math.min(99,Math.floor(egg.time/18*100))+'%':
     pool.fish.length>=pool.limit?label('已满','Full'):pool.spawn>0?label('休整中','Resting'):label('等待配对','Pairing');
   $('advice').textContent=quality<.56?label('水质偏低，开启水泵帮助增氧、减少藻类。','Low water quality. Turn the pump on.'):
    egg?label('浅金色的鱼卵藏在叶片间。保持水流，等幼鱼破卵。','Keep the water flowing while the eggs develop.'):
    pool.fish.length>=pool.limit?label('下游鱼群已满。留意短鲷的突袭和幼鱼的躲藏。','Watch fry escape the cichlid in the weeds.'):
    ready<2?label('投放水蚤，让至少两尾成鱼吃饱后配对。','Feed the fish so two adults can pair.'):
    label('成鱼吃水蚤，短鲷追灯鱼。两尾饱食的成鱼会到草丛产卵。','Tetras feed on water fleas. Watch for a pair near the weeds.');
   $('feed').textContent=s.feed>0?Math.ceil(s.feed)+label(' 秒后',' s'):label('投水蚤 −2','Feed −2');
   $('feed').disabled=s.feed>0||env.coins<2||pool.food.length>=14;
   $('pump').textContent=env.pump?label('关水泵','Stop'):label('开水泵','Pump');
   $('pump').disabled=!env.pump&&env.coins<=0;
   if(expiry&&performance.now()>expiry){expiry=0;$('status').textContent=''}
   $('total').textContent=label('猎鱼 ','Hunts ')+s.hunts+label(' · 孵化 ',' · Born ')+s.born;
   const key=s.log.join('|');
   if(latest!==key||!root.querySelector('li')){
     latest=key;
     const list=root.querySelector('ol');list.textContent='';
     for(const line of s.log.length?s.log:[label('等待第一条河流见闻…','Watching for activity…')]){
       const li=document.createElement('li');li.textContent=line;list.appendChild(li)
     }
   }
 }
 $('speed').onclick=()=>{
   ctx.riverSpeed(env.speed===1?3:env.speed===3?8:1);
   note(label('全缸时间已调整，收起手记后仍然生效。','Speed applies to the entire tank.'));refresh(true)
 };
 $('track').onclick=()=>{if(track())close();else note(label('暂时看不到短鲷。','No cichlid in sight.'))};
 function close(){ui.classList.remove('log-open');sheet.hidden=true;open.hidden=false;open.setAttribute('aria-expanded','false');root.classList.remove('reading')}
 open.onclick=()=>{ui.classList.add('log-open');clear();sheet.hidden=false;open.hidden=true;open.setAttribute('aria-expanded','true');root.classList.add('reading');refresh(true);$('scroll').scrollTop=0};
 $('close').onclick=close;
 $('nest').onclick=()=>{const p=eco.cameraAtNest();if(p&&go(p))close();else note(label('卵床被遮挡，试试从河岸进入。','Nest blocked. Try the riverbank.'))};
 $('feed').onclick=()=>{
   const count=life.feed();
   if(count>0)note(label('已向下游投放 '+count+' 只水蚤，观察灯鱼追食。',count+' water fleas released.'));
   else note(label('暂时无法投放，请检查孢子和河道。','Check the channel and spore balance.'));
   refresh(true);
 };
 $('pump').onclick=()=>{
   ctx.riverPump();note(env.pump?label('水泵开启，每天约消耗 5 孢子。','Pump on. About 5 spores per day.'):label('水流减缓，注意溶氧。','Flow slowed. Watch oxygen.'));refresh(true)
 };
 return {close,refresh,get open(){return !sheet.hidden}};
}
