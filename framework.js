/* 星愿岛框架层 v7（叠加层，不改课件闭环逻辑） */
(function(){
'use strict';
window.__FW_ASSETS=window.__FW_ASSETS||{}; var A=window.__FW_ASSETS;
/* v31: 图片同步加载真图; 视频/关卡素材后台预载, 开始冒险前确保就绪; repair仅兜底 */
(function(){
  function repairImgs(){
    if(!window.__XLW_IMG) return;
    document.querySelectorAll('img[src^="xlw-img-"]').forEach(function(im){
      var n=im.getAttribute('src').slice(8), real=window.__XLW_IMG[n];
      if(real) im.src=real;
    });
  }
  window.__xlwRepairImgs=repairImgs;
  setInterval(repairImgs,400);
  var gating=false;
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('button');
    if(!b||!/开始冒险/.test(b.textContent)||gating) return;
    if(window.__XLW_VID_URL && window.__xlwReady) return; /* 已就绪, 正常开始 */
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    gating=true;
    var old=b.textContent; b.textContent='✦ 正在准备星愿岛…'; b.disabled=true;
    Promise.resolve(window.__xlwLoadAll&&window.__xlwLoadAll()).then(function(){
      repairImgs(); b.textContent=old; b.disabled=false; gating=false; b.click();
    }).catch(function(){
      b.textContent=old; b.disabled=false; gating=false;
      alert('素材没加载出来，检查网络后再点开始冒险哦');
    });
  },true);
})();

var frags=0, seenLevels={}, starShown=false, lastLevel=null;
function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
function beep(f,t,d){try{var C=window.__fwAC||(window.__fwAC=new (window.AudioContext||window.webkitAudioContext)());var o=C.createOscillator(),g=C.createGain();o.frequency.value=f;o.type='sine';g.gain.setValueAtTime(.18,C.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,C.currentTime+t+d);o.connect(g).connect(C.destination);o.start(C.currentTime+t);o.stop(C.currentTime+t+d+.05);}catch(e){}}
/* v25 可爱儿童配音: 优先儿童/高音调中文女声, 无合适声音 pitch1.45 模拟儿童感 */
var __fwVoice=null,__fwVoiceChild=false;
function pickChildVoice(){try{var vs=speechSynthesis.getVoices()||[];if(!vs.length)return;
 var best=null,bestScore=-1,bestChild=false;
 vs.forEach(function(v){var name=(v.name||'')+' '+(v.lang||'');var score=0,child=false;
  if(/^zh/i.test(v.lang||''))score+=40; else if(/Chinese|中文|普通话/i.test(name))score+=35; else return;
  if(/child|kid|children|儿童|童声|小朋友|宝宝/i.test(name)){score+=60;child=true;}
  if(/Xiaoxiao|晓晓|Xiaoyi|晓伊|Tingting|婷婷|Meijia|美佳|Yaoyao|瑶瑶|Huihui|慧慧|Lili|丽丽|female|woman|女/i.test(name))score+=30;
  if(/Yunxi|云希|Yunjian|云健|Kangkang|康康|male|man|男/i.test(name))score-=35;
  if(v.default)score+=2;
  if(score>bestScore){bestScore=score;best=v;bestChild=child;}});
 if(best){__fwVoice=best;__fwVoiceChild=bestChild;}}catch(e){}}
try{pickChildVoice();if(speechSynthesis.addEventListener)speechSynthesis.addEventListener('voiceschanged',pickChildVoice);}catch(e){}
function speak(t){try{if(!__fwVoice)pickChildVoice();
 var u=new SpeechSynthesisUtterance(t);u.lang='zh-CN';
 if(__fwVoice)u.voice=__fwVoice;
 u.pitch=__fwVoiceChild?1.3:1.45;u.rate=1.05;u.volume=1;
 speechSynthesis.cancel();speechSynthesis.speak(u);}catch(e){}}
/* 1) 云雾消散过渡 */
function cloud(){var c=el('div','fw-cloud','<i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i>');document.body.appendChild(c);requestAnimationFrame(function(){c.classList.add('go');});setTimeout(function(){c.remove();},3400);}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(b&&/开始冒险/.test(b.textContent))cloud();},true);
/* 2) 先导片结构节点（素材后到，占位入口） */
function introModal(title,desc){var m=el('div','fw-modal','<div class="card"><h3>'+title+'</h3><p>'+desc+'</p><button>知道啦</button></div>');m.querySelector('button').onclick=function(){m.remove();};m.onclick=function(e){if(e.target===m)m.remove();};document.body.appendChild(m);}
function addIntro(){var hero=document.querySelector('.hero-copy');if(!hero||hero.querySelector('.fw-intro'))return;
 var d=el('div','fw-intro','<button data-fw="trailer">▶ 星愿岛先导片</button><button data-fw="island">✦ 唤醒岛介绍</button>');
 d.querySelector('[data-fw=trailer]').onclick=function(){introModal('星愿岛先导片','1 分钟先导片即将上线：先带小朋友认识超级大的星愿岛，再开始冒险。视频素材到位后，这里自动播放。');};
 d.querySelector('[data-fw=island]').onclick=function(){introModal('唤醒岛','15 秒唤醒岛介绍即将上线：点「唤醒岛」后、进入第一集前自动播放。视频素材到位后接入。');};
 hero.appendChild(d);}
/* 3) 碎片收集 UI */
var fragBar=el('div','fw-frags','<span>星石碎片</span><i class="fw-frag"></i><i class="fw-frag"></i><i class="fw-frag"></i><span class="fw-frag-n">0/3</span>');
document.body.appendChild(fragBar);
function gainFrag(){if(frags>=3)return;frags++;fragBar.classList.add('on');
 fragBar.querySelectorAll('.fw-frag').forEach(function(f,i){f.classList.toggle('got',i<frags);});
 fragBar.querySelector('.fw-frag-n').textContent=frags+'/3';renderBadge();beep(1318,0,.35);beep(1760,.12,.45);}
/* 3b) 右上角徽章：3 碎片逐关点亮 + 集齐后大星亮（覆盖原 4 灰星 0/4） */
function renderBadge(){var box=document.querySelector('.crystals');if(!box)return;
 var total='';box.querySelectorAll(':scope > span').forEach(function(s){
  var m=s.textContent.match(/⭐\s*(\d+)/);if(m)total=m[1];});
 var b=box.querySelector('.fw-badge');
 if(!b){b=el('span','fw-badge',
  '<i class="fw-frag fw-badge-frag" title="第1关碎片"></i><i class="fw-frag fw-badge-frag" title="第2关碎片"></i><i class="fw-frag fw-badge-frag" title="第3关碎片"></i><span class="fw-badge-star" title="星愿大星石">★</span>');
  box.appendChild(b);}
 b.querySelectorAll('.fw-badge-frag').forEach(function(f,i){f.classList.toggle('got',i<frags);});
 b.querySelector('.fw-badge-star').classList.toggle('lit',frags>=3);
 var label='星石碎片 '+frags+'/3'+(frags>=3?'，大星石已点亮':'');
 if(box.getAttribute('aria-label')!==label)box.setAttribute('aria-label',label);}
function starShow(){if(starShown)return;starShown=true;
 var s=el('div','fw-starshow');var W=innerWidth,H=innerHeight;
 for(var i=0;i<240;i++){var p=el('span','sp',i%3?'✦':'★');var left=i%2===0;
  p.style.left=(Math.random()*W)+'px';
  p.style.top=(Math.random()*H)+'px';p.style.fontSize=(10+Math.random()*34)+'px';
  p.style.setProperty('--tx',(W/2-parseFloat(p.style.left))+'px');
  p.style.setProperty('--ty',(H*.48-parseFloat(p.style.top))+'px');
  p.style.animationDelay=(Math.random()*.35)+'s';s.appendChild(p);}
 var img=el('img','big');img.src=A.bigstar||'';img.alt='星愿大星石';s.appendChild(img);
 beep(1046,.85,.5);beep(1318,1,.5);beep(1568,1.15,.7);
 s.onclick=function(){s.remove();};document.body.appendChild(s);
 setTimeout(function(){if(s.parentNode)s.remove();},6500);}
/* 4) 星宝跳出 + 语音 */
function xingbao(){var x=el('div','fw-xingbao','<div class="bubble">小朋友，准备好跟我闯关啦！</div>');
 var img=el('img');img.src=A.xingbao||'';img.alt='小星宝';x.appendChild(img);document.body.appendChild(x);
 speak('小朋友，准备好跟我闯关啦');
 setTimeout(function(){x.classList.add('out');setTimeout(function(){x.remove();},500);},2600);}
/* 5) 录制区增强（L1/L3 右侧 pane.camera） */
function enhanceRec(pane){
 if(pane.dataset.fwRec)return;pane.dataset.fwRec='1';pane.style.position='relative';
 var bar=el('div','fw-rec');var stream=null,rec=null,chunks=[],facing='user',preview=null;
 var bRec=el('button','rec','● 开始录制'),bFlip=el('button','fw-flip',''),
     bUp=el('button','','⬆ 本地上传'),bAgain=el('button','','↺ 再试一次'),
     bStop=el('button','rec','■ 结束录制'),bGo=el('button','rec','✓ 确认上传');
 bFlip.title='摄像头反转';bFlip.setAttribute('aria-label','摄像头反转');
 bStop.style.display=bGo.style.display=bAgain.style.display='none';
 var file=el('input');file.type='file';file.accept='video/*,image/*';file.style.display='none';
 function showPreview(src,isVideo){if(preview)preview.remove();
  preview=document.createElement(isVideo?'video':'img');preview.src=src;
  if(isVideo){preview.controls=true;preview.playsInline=true;}
  preview.style.cssText='flex:1 1 auto;min-height:0;width:100%;border-radius:16px;background:#221638;object-fit:contain';
  pane.insertBefore(preview,bar);}
 function stopStream(){if(stream){stream.getTracks().forEach(function(t){t.stop();});stream=null;}}
 async function openCam(){stopStream();
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('no-camera-api');
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing},audio:true});}
  catch(e){stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing},audio:false});}
  showPreview('',true);preview.removeAttribute('src');preview.srcObject=stream;preview.muted=true;
  try{await preview.play();}catch(e){}}
 bFlip.onclick=async function(){facing=facing==='user'?'environment':'user';
  if(stream){try{await openCam();}catch(e){}}};
 bUp.onclick=function(){file.click();};
 file.onchange=function(){var f=file.files[0];if(!f)return;
  showPreview(URL.createObjectURL(f),f.type.indexOf('video')===0);
  bGo.style.display=bAgain.style.display='';bRec.style.display='none';};
 bRec.onclick=function(){
  if(bRec.disabled)return;bRec.disabled=true;
  var oldTip=pane.querySelector('.fw-rec-tip');if(oldTip)oldTip.remove();
  /* v21: 先闪光321倒计时(必出), 同时后台开摄像头; 失败不静默, 倒计时后提示上传 */
  var camP=openCam().then(function(){return true;},function(){return false;});
  var n=3,cnt=el('div','fw-count','✦ 3 ✦');pane.appendChild(cnt);beep(880,0,.18);
  var iv=setInterval(function(){n--;
   if(n>0){cnt.textContent='✦ '+n+' ✦';cnt.style.animation='none';void cnt.offsetWidth;cnt.style.animation='';beep(880,0,.18);return;}
   clearInterval(iv);cnt.textContent='✦ 开始 ✦';beep(1320,0,.4);
   setTimeout(function(){cnt.remove();},650);
   camP.then(function(ok){
    bRec.disabled=false;
    if(!ok||!stream){
     var tip=el('div','fw-rec-tip','摄像头没打开哦，请允许摄像头权限再试，或点「本地上传」上传视频 ✦');
     pane.appendChild(tip);setTimeout(function(){tip.remove();},6000);
     speak('摄像头没打开，可以点本地上传哦');return;}
    chunks=[];try{rec=new MediaRecorder(stream);}catch(e){rec=null;}
    if(rec){rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data);};
     rec.onstop=function(){showPreview(URL.createObjectURL(new Blob(chunks,{type:rec.mimeType||'video/webm'})),true);stopStream();};
     try{rec.start();}catch(e){rec=null;}}
    if(!rec){var tip2=el('div','fw-rec-tip','这个浏览器不支持录制，请点「本地上传」上传视频 ✦');
     pane.appendChild(tip2);setTimeout(function(){tip2.remove();},6000);stopStream();return;}
    bRec.style.display='none';bStop.style.display='';});
  },850);};
 bStop.onclick=function(){if(rec&&rec.state!=='inactive')rec.stop();else stopStream();
  beep(660,0,.3);bStop.style.display='none';bGo.style.display=bAgain.style.display='';};
 bAgain.onclick=function(){bGo.style.display=bAgain.style.display='none';bRec.style.display='';if(preview)preview.remove();};
 bGo.onclick=function(){pane.dataset.fwDone='1';stopStream();
  var shell=pane.closest('.shell');var lv=shell?levelName(shell):null;
  bGo.textContent='✓ 已确认';bGo.disabled=true;
  showClaim(lv,function(){finishLevel(shell,lv);});};
 [bRec,bUp,bAgain,bStop,bGo].forEach(function(b){bar.appendChild(b);});
 pane.appendChild(bar);pane.appendChild(file);pane.appendChild(bFlip);}
/* 6) 关卡生命周期观察 */
function levelName(shell){var t=shell.textContent;
 if(/公主坐跟练/.test(t))return'L1';if(/拼图/.test(t))return'L2';
 if(/插腰/.test(t))return'L3';return null;}
/* v26 L1 有背景环绕GIF(340x453) + 标准线按新图比例对齐（肩51.5% 膝78% 中线50%，坐标系=图片本身） */
/* v27 L3 插腰环绕GIF(420x560超清) + 体态参考线按新图对齐（肩线50% 肘尖线60%连两肘尖 中线49%） */
/* v23 环绕GIF只转一圈(5s)停在正面静态帧, 点再看一遍才再转 */
var ORBITS={
 L1:{gif:'princess',still:'princessStatic',alt:'小舞灵公主坐示范',iw:340,ih:453,
  coords:[[32,51.5,68,51.5],[50,51.5,50,78],[38,78,62,78]],dots:[[50,51.5],[50,78]]},
 L3:{gif:'waist',still:'waistStatic',alt:'小舞灵插腰手位示范',iw:420,ih:560,
  coords:[[32,52,68,52],[50,52,50,61.5],[23,61.5,72,61.5]],dots:[[50,52],[50,61.5]]}};
/* v30 根因修复: 不再改 Vue 绑定的 img.src(Vue重渲染/元素替换会还原旧静态图且dataset残留不再重试,
   表现为L3旧大图+新参考线压脸)。改为框架自有覆盖图层, 每tick自检缺失/被还原即恢复。 */
function ensureOrbitImg(pane,cfg){
 var img=pane.querySelector('img.fw-orbit-img');
 if(!img){img=el('img','fw-orbit-img');img.alt=cfg.alt;
  var svg=pane.querySelector('svg.reflines');
  if(svg)pane.insertBefore(img,svg);else pane.appendChild(img);}
 pane.querySelectorAll('img:not(.fw-orbit-img)').forEach(function(o){o.classList.add('fw-orbit-hidden');});
 return img;}
function startOrbit(pane,lv){var cfg=ORBITS[lv||'L1'];if(!pane||!cfg||!A[cfg.gif])return;
 var img=ensureOrbitImg(pane,cfg);
 clearTimeout(pane._fwOrbitT);
 if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){
  pane._fwOrbitState={lv:lv,playing:false};pane.dataset.fwOrbit='stopped';
  if(A[cfg.still])img.src=A[cfg.still];return;}
 pane._fwOrbitState={lv:lv,playing:true,started:Date.now()};
 pane.dataset.fwOrbit='playing';
 var src=A[cfg.gif];
 img.removeAttribute('src');
 requestAnimationFrame(function(){if(img.isConnected)img.src=src;});
 pane._fwOrbitT=setTimeout(function(){if(!pane.isConnected)return;
  pane._fwOrbitState={lv:lv,playing:false};pane.dataset.fwOrbit='stopped';
  var im=pane.querySelector('img.fw-orbit-img');
  if(im&&A[cfg.still])im.src=A[cfg.still];},5200);}
function alignPose(shell,lv){var cfg=ORBITS[lv];if(!cfg)return;
 var pane=shell.querySelector('.pane.standard');if(!pane)return;
 var svg=pane.querySelector('svg.reflines');
 var st=pane._fwOrbitState;
 if(!st||st.lv!==lv){startOrbit(pane,lv);st=pane._fwOrbitState;}
 var std=ensureOrbitImg(pane,cfg);
 /* 自愈: 覆盖层被移除/ src被还原或清空时按状态恢复(播放中且未超时=GIF, 否则正面静态) */
 var want=(st&&st.playing&&Date.now()-st.started<5200)?A[cfg.gif]:A[cfg.still];
 if(want&&std.getAttribute('src')!==want){
  if(st&&st.playing&&Date.now()-st.started>=5200){st.playing=false;pane.dataset.fwOrbit='stopped';}
  std.src=want;}
 if(!svg)return;
 var lines=svg.querySelectorAll('line'),dots=svg.querySelectorAll('circle');
 lines.forEach(function(l,i){if(cfg.coords[i]){l.setAttribute('x1',cfg.coords[i][0]);l.setAttribute('y1',cfg.coords[i][1]);
  l.setAttribute('x2',cfg.coords[i][2]);l.setAttribute('y2',cfg.coords[i][3]);}});
 dots.forEach(function(c,i){if(cfg.dots[i]){c.setAttribute('cx',cfg.dots[i][0]);c.setAttribute('cy',cfg.dots[i][1]);}});
 /* svg 精确覆盖 object-fit:contain 后的实际图片区域(用素材固定比例, 不受旧图natural尺寸影响) */
 var iw=cfg.iw,ih=cfg.ih;
 var pr=pane.getBoundingClientRect(),ir=std.getBoundingClientRect();
 if(!pr.width||!ir.width)return;
 var scale=Math.min(ir.width/iw,ir.height/ih),w=iw*scale,h=ih*scale;
 var L=ir.left-pr.left+(ir.width-w)/2,T=ir.top-pr.top+(ir.height-h)/2;
 if(Math.abs(parseFloat(svg.style.left||0)-L)>.5||Math.abs(parseFloat(svg.style.top||0)-T)>.5||
    Math.abs(parseFloat(svg.style.width||0)-w)>.5||Math.abs(parseFloat(svg.style.height||0)-h)>.5){
  svg.style.left=L+'px';svg.style.top=T+'px';svg.style.width=w+'px';svg.style.height=h+'px';
  svg.style.right='auto';svg.style.bottom='auto';}}
window.addEventListener('resize',function(){
 var shell=document.querySelector('.overlay .shell:not(.settle)');
 if(shell){var lvR=levelName(shell);if(lvR==='L1'||lvR==='L3')alignPose(shell,lvR);}});

/* ===== v20: 领取晶石 / 终幕视频 / 祝贺 / 重开上一关 / 再看一遍 / 拼图引导 ===== */
var claimed={},finaleDone=false;
function holdVideo(){var iv=setInterval(function(){var v=document.querySelector('.vs-video');
 if(v&&!v.paused)v.pause();},120);return function(){clearInterval(iv);
 var v=document.querySelector('.vs-video');
 if(v&&!document.querySelector('.overlay .shell'))v.play().catch(function(){});};}
function showClaim(lv,onDone){
 if(document.querySelector('.fw-claim'))return;
 var release=holdVideo();
 var m=el('div','fw-claim','<div class="fw-claim-stream left"></div><div class="fw-claim-stream right"></div><div class="fw-claim-dust"></div><div class="fw-claim-card">'+
  '<div class="fw-meteor"><span class="fw-meteor-trail"></span><img alt="晶石碎片"></div>'+
  '<div class="fw-claim-txt">获得一枚晶石碎片</div>'+
  '<button class="fw-claim-btn">'+(lv==='L2'?'✦ 领取晶石碎片 · 继续闯关':'✦ 领取晶石碎片')+'</button></div>');
 m.querySelector('img').src=A.bigstar||'';
 var dust=m.querySelector('.fw-claim-dust');
 for(var i=0;i<64;i++){var sp=el('span','fw-dust',i%4?'':'✦');
  var ang=Math.random()*6.283,rad=12+Math.random()*38;
  sp.style.left=(50+Math.cos(ang)*rad*1.25)+'%';sp.style.top=(44+Math.sin(ang)*rad)+'%';
  var sz=i%4?(2+Math.random()*5):(10+Math.random()*18);
  sp.style.width=sp.style.height=sz+'px';sp.style.fontSize=sz+'px';
  sp.style.animationDelay=(Math.random()*1.8)+'s';
  sp.style.animationDuration=(1.4+Math.random()*1.8)+'s';dust.appendChild(sp);}
 /* v23 两边星光流伴随流星一起进入 */
 ['left','right'].forEach(function(side){
  var box=m.querySelector('.fw-claim-stream.'+side);
  for(var j=0;j<30;j++){var st=el('span','fw-stream-star',j%3?'✦':'★');
   st.style.top=(8+Math.random()*84)+'%';
   st.style[side]=(Math.random()*16)+'%';
   st.style.fontSize=(9+Math.random()*24)+'px';
   st.style.color=['#ffe9a8','#ffb7d9','#c9a8ff','#fff6d8'][j%4];
   st.style.setProperty('--ty',((Math.random()*36)-18)+'vh');
   st.style.animationDelay=(Math.random()*.85)+'s';
   st.style.animationDuration=(1.5+Math.random()*1.1)+'s';
   box.appendChild(st);}});
 document.body.appendChild(m);beep(1318,0,.4);beep(1760,.14,.5);
 m.querySelector('button').onclick=function(){m.remove();release();
  if(lv&&!claimed[lv]){claimed[lv]=1;gainFrag();}
  if(onDone)onDone();};}
function finishLevel(shell,lv){
 if(lv==='L3'&&!finaleDone){finaleDone=true;finale(shell);return;}
 var close=shell&&shell.querySelector('.icon-btn');cloud();if(close)close.click();}
function finale(shell){
 var release=holdVideo();
 var m=el('div','fw-finale','<video playsinline webkit-playsinline></video>'+
  '<div class="fw-finale-bar"><i></i></div><button class="fw-finale-skip">跳过 ›</button>'+
  '<div class="fw-finale-hint">✦ 精彩回顾 ✦</div>');
 document.body.appendChild(m);cloud();
 var v=m.querySelector('video'),bar=m.querySelector('.fw-finale-bar i'),done=false;
 v.src=window.__XLW_VID_URL||'';
 function toCongrats(){if(done)return;done=true;try{v.pause();}catch(e){}
  m.innerHTML='<div class="fw-congrats"><span class="fw-congrats-stars"></span>'+
   '<div class="fw-congrats-txt">祝贺小朋友<br>闯关成功</div>'+
   '<div class="fw-congrats-sub">✦ 点一下屏幕领取大星石 ✦</div></div>';
  var st=m.querySelector('.fw-congrats-stars');
  for(var i=0;i<90;i++){var p=el('span','sp',i%3?'✦':'★');
   p.style.left=Math.random()*100+'%';p.style.top=Math.random()*100+'%';
   p.style.fontSize=(10+Math.random()*26)+'px';p.style.animationDelay=(Math.random()*1.6)+'s';
   st.appendChild(p);}
  beep(1046,0,.5);beep(1318,.15,.5);beep(1568,.3,.7);
  m.onclick=function(){m.remove();release();
   var close=shell&&shell.querySelector('.icon-btn');cloud();if(close)close.click();
   setTimeout(function(){var main=document.querySelector('.vs-video');
    if(main&&main.duration)main.currentTime=Math.max(0,main.duration-.3);},1750);};}
 v.addEventListener('loadedmetadata',function(){
  v.currentTime=Math.max(0,(v.duration||60)-20);v.play().catch(function(){});});
 v.addEventListener('timeupdate',function(){
  if(v.duration)bar.style.width=Math.min(100,Math.max(0,(v.currentTime-(v.duration-20))/20*100))+'%';});
 v.addEventListener('ended',toCongrats);
 m.querySelector('.fw-finale-skip').onclick=function(e){e.stopPropagation();toCongrats();};
 setTimeout(function(){if(!done&&(v.paused||!v.duration))toCongrats();},24000);}
function addReplay(shell,lv){
 var pane=shell.querySelector('.pane.standard');if(!pane||pane.querySelector('.fw-replay'))return;
 pane.style.position='relative';
 var b=el('button','fw-replay','↺ 再看一遍');
 b.onclick=function(){var img=pane.querySelector('img');
  if(lv==='L1'||lv==='L3'){startOrbit(pane,lv);}
  else if(img){img.classList.remove('fw-replay-pulse');void img.offsetWidth;
   img.classList.add('fw-replay-pulse');}
  speak(lv==='L1'?'再看一遍，小脚并并拢，后背立直':'再看一遍，双手插腰，肘尖朝旁边');};
 pane.appendChild(b);}
function addPuzzleGuide(shell){
 var wrap=shell.querySelector('.puzzle-wrap');if(!wrap||wrap.querySelector('.fw-guide'))return;
 wrap.style.position='relative';
 var g=el('div','fw-guide','<svg viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M96 20 C82 2,64 38,48 20 C34 4,18 34,4 20" fill="none"/></svg><span class="fw-guide-star"><i class="fw-guide-trail"></i><img alt="小星星"></span><span class="fw-guide-txt">跟着小星星，把右边碎片拖到左边框里</span>');
 var gi=g.querySelector('img');if(gi&&A.bigstar)gi.src=A.bigstar;
 wrap.appendChild(g);
 setTimeout(function(){g.classList.add('out');setTimeout(function(){g.remove();},600);},9000);
 wrap.addEventListener('pointerdown',function(){g.remove();},{once:true});}
function addRestartPrev(){
 var ctl=document.querySelector('.vs-controls');if(!ctl||ctl.querySelector('.fw-prev'))return;
 var b=el('button','fw-prev','<span>↺</span><i>✦</i>');
 b.title='重新开始上一关';b.setAttribute('aria-label','重新开始上一关');
 b.onclick=function(){var v=document.querySelector('.vs-video');if(!v)return;
  var times=[28,42,55],names=['L1','L2','L3'],idx=0;
  times.forEach(function(t,i){if(v.currentTime>=t-1)idx=i;});
  if(lastLevel)idx=Math.max(0,names.indexOf(lastLevel));
  var lv=names[idx];
  delete seenLevels[lv];delete claimed[lv];
  frags=idx;renderBadge();
  fragBar.querySelectorAll('.fw-frag').forEach(function(f,i){f.classList.toggle('got',i<frags);});
  v.currentTime=Math.max(0,times[idx]-1.6);v.play().catch(function(){});cloud();};
 ctl.appendChild(b);}
function transformSettle(settle){
 if(settle.dataset.fw20)return;settle.dataset.fw20='1';
 var img=settle.querySelector('.settle-crystal');if(img&&A.bigstar)img.src=A.bigstar;
 var grid=settle.querySelector('.ledger-grid');
 if(grid){var d=el('div','fw-settle-frags',
   '<i class="fw-frag got"></i><i class="fw-frag got"></i><i class="fw-frag got"></i>'+
   '<strong>关卡灵石碎片 × 3</strong>');
  grid.replaceWith(d);}
 settle.querySelectorAll('.pass-msg').forEach(function(n){n.remove();});}

var prevShell=null;
function fixPieces(){document.querySelectorAll('.tray-piece').forEach(function(img){
  var apply=function(){if(img.naturalWidth&&img.naturalHeight)
   img.style.aspectRatio=img.naturalWidth+'/'+img.naturalHeight;};
  if(img.complete)apply();else img.addEventListener('load',apply,{once:true});});}
function tick(){
 addIntro();renderBadge();fixPieces();addRestartPrev();
 var shell=document.querySelector('.overlay .shell:not(.settle)');
 var settle=document.querySelector('.shell.settle');
 if(shell&&shell!==prevShell){var lv=levelName(shell);
  if(lv&&!seenLevels[lv]){seenLevels[lv]=1;lastLevel=lv;xingbao();}
  var pane=shell.querySelector('.pane.camera');if(pane)enhanceRec(pane);
  if(lv==='L1'||lv==='L3')alignPose(shell,lv);
  if(lv==='L1'||lv==='L3'){shell.classList.add('fw-pose');addReplay(shell,lv);}
  if(lv==='L2'){shell.classList.add('fw-puzzle');
   var tip=shell.querySelector('.tip'),head=shell.querySelector('.shell-head');
   if(tip&&head&&tip.parentNode!==head){tip.classList.add('fw-puzzle-tip');head.appendChild(tip);}
   addPuzzleGuide(shell);}
 }
 if(shell&&levelName(shell)==='L2'){ /* v23 tip被Vue重建时归位标题下; 过关文案不显示 */
  var tip2=shell.querySelector('.tip'),head2=shell.querySelector('.shell-head');
  if(tip2){if(/太棒啦/.test(tip2.textContent))tip2.style.display='none';
   else{tip2.style.display='';
    if(head2&&tip2.parentNode!==head2){tip2.classList.add('fw-puzzle-tip');head2.appendChild(tip2);}}}}
 if(shell){var lvA=levelName(shell);if(lvA==='L1'||lvA==='L3')alignPose(shell,lvA);}
 if(shell){var lv3=levelName(shell);
  if(lv3&&shell.querySelector('.pass-msg')&&!claimed[lv3]&&!shell.dataset.fwClaim){
   shell.dataset.fwClaim='1';
   showClaim(lv3,function(){if(lv3==='L3')finishLevel(shell,lv3);});}}
 prevShell=shell;
 if(settle){ /* 结算文案：自动发放，不再老师审核 */
  settle.querySelectorAll('*').forEach(function(n){
   if(n.children.length===0&&/待老师审核后发放|等老师看过后亮起来/.test(n.textContent))
    n.textContent='星愿大星石已自动发放 ✦';});
  transformSettle(settle);
  if(frags>=3)starShow();
 }
}
new MutationObserver(function(){tick();}).observe(document.body,{childList:true,subtree:true});
tick();
window.__FW={gainFrag:gainFrag,starShow:starShow,cloud:cloud,xingbao:xingbao};
})();

/* ===== v8 音效系统: WebAudio 程序化 BGM + 音效 ===== */
/* v28 BGM 场景逻辑: 剧情/终幕视频自动关, 关卡自动开; 同一♪键手动开关优先
   (手动关后自动不再打开; 视频中手动开只管本段视频, 下一段视频仍自动关) */
(function(){
'use strict';
var AC=null,master=null,bgmGain=null,bgmTimer=null,prefOn=true,forceOn=false,scene='home',started=false;
function isVideoScene(){return scene==='video'||scene==='finale';}
function bgmOn(){return isVideoScene()?forceOn:prefOn;}
function ctx(){if(AC)return AC;try{AC=new (window.AudioContext||window.webkitAudioContext)();
 master=AC.createGain();master.gain.value=.9;
 var comp=AC.createDynamicsCompressor();master.connect(comp);comp.connect(AC.destination);
 bgmGain=AC.createGain();bgmGain.gain.value=0;bgmGain.connect(master);}catch(e){}return AC;}
function tone(f,t,d,type,vol,dest){if(!ctx())return;
 if(dest&&dest===bgmGain){if(!bgmOn())return;}else if(!prefOn)return;var o=AC.createOscillator(),g=AC.createGain();
 o.type=type||'sine';o.frequency.value=f;var s=AC.currentTime+(t||0);
 g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(vol||.15,s+.012);
 g.gain.exponentialRampToValueAtTime(.0008,s+(d||.4));
 o.connect(g);g.connect(dest||master);o.start(s);o.stop(s+(d||.4)+.05);}
function bell(f,t,v,dest){tone(f,t,1.1,'sine',v||.12,dest);tone(f*2.76,t,.5,'sine',(v||.12)*.35,dest);tone(f*5.4,t,.22,'sine',(v||.12)*.12,dest);}
var S={
 click:function(){bell(1568,0,.07);},
 snap:function(){tone(740,0,.12,'triangle',.14);bell(1480,.03,.10);},
 ding:function(){bell(1318,0,.14);bell(1975,.10,.10);},
 frag:function(){[1046,1318,1568,2093].forEach(function(f,i){bell(f,i*.09,.12);});},
 xingbao:function(){[1568,2093,2637].forEach(function(f,i){bell(f,i*.07,.09);});},
 count:function(last){tone(last?1320:880,0,last?.45:.18,'sine',.16);if(last)bell(1760,.02,.08);},
 star:function(){[523,659,784,1046,1318,1568,2093,2637].forEach(function(f,i){bell(f,.75+i*.11,.13);});
  tone(261,.75,2.6,'triangle',.10);tone(392,.75,2.6,'triangle',.08);},
 cloud:function(){[784,1046,1318].forEach(function(f,i){tone(f,i*.16,1.2,'sine',.05);});}
};
/* BGM: F大调五声 竖琴/八音盒 + 柔垫, 7.2s 一小节 */
var SCALE=[698.46,783.99,880,1046.5,1174.66,1396.91,1567.98,1760];
var MEL=[4,-1,3,5,-1,4,2,-1, 3,-1,4,-1,6,5,4,-1, 2,-1,3,4,-1,3,1,-1, 0,-1,2,-1,4,-1,-1,-1];
var step=0;
function bgmStep(){if(!bgmOn())return;var n=MEL[step%MEL.length];
 if(n>=0)bell(SCALE[n],0,.045,bgmGain);
 if(step%16===0){var root=step%32===0?174.61:146.83;
  [root,root*1.5,root*2].forEach(function(f){tone(f,0,7.6,'sine',.020,bgmGain);});}
 if(step%8===4)tone(349.23,0,3.4,'triangle',.016,bgmGain);
 step++;}
function bgmStart(){if(started||!ctx())return;started=true;AC.resume&&AC.resume();
 bgmGain.gain.cancelScheduledValues(AC.currentTime);
 bgmGain.gain.setValueAtTime(bgmGain.gain.value,AC.currentTime);
 bgmGain.gain.linearRampToValueAtTime(bgmOn()?1:0,AC.currentTime+(bgmOn()?3.0:.3));
 bgmStep();bgmTimer=setInterval(bgmStep,450);}
function applyBgm(fade){
 btn.classList.toggle('off',!bgmOn());btn.textContent=bgmOn()?'♪':'✕';
 if(!AC||!bgmGain)return;
 bgmGain.gain.cancelScheduledValues(AC.currentTime);
 bgmGain.gain.setValueAtTime(bgmGain.gain.value,AC.currentTime);
 bgmGain.gain.linearRampToValueAtTime(bgmOn()?1:0,AC.currentTime+(fade==null?.6:fade));
 if(bgmOn()&&AC.resume)AC.resume();}
function bgmSet(v){prefOn=!!v;forceOn=!!v&&isVideoScene();if(v)bgmStart();applyBgm(.6);}
/* 场景判定: 终幕视频 > 祝贺 > 关卡/领取/结算 > 剧情视频舞台 > 首页 */
function detectScene(){
 if(document.querySelector('.fw-finale video'))return'finale';
 if(document.querySelector('.fw-finale'))return'other';
 if(document.querySelector('.overlay .shell')||document.querySelector('.shell.settle')||
    document.querySelector('.fw-claim'))return'level';
 if(document.querySelector('.video-stage')){
  var mv=document.querySelector('.vs-video');
  return(mv&&mv.ended)?'other':'video';}
 return'home';}
function updateScene(){var s=detectScene();if(s===scene)return;
 if((s==='video'||s==='finale')&&!isVideoScene())forceOn=false;
 scene=s;applyBgm(.6);}
/* 开关按钮 */
var btn=document.createElement('button');btn.className='fw-snd';btn.textContent='♪';
btn.setAttribute('aria-label','音乐音效开关');
btn.onclick=function(e){e.stopPropagation();
 if(bgmOn()){prefOn=false;forceOn=false;}
 else{prefOn=true;if(isVideoScene())forceOn=true;bgmStart();}
 applyBgm(.45);
 if(bgmOn())S.click();};
document.body.appendChild(btn);
/* 事件挂钩 */
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('button');if(!b||b===btn)return;
 if(/开始冒险/.test(b.textContent)){scene='video';forceOn=false;bgmStart();applyBgm(.3);S.cloud();}
 else if(b.classList&&b.classList.contains('fw-prev')){scene='video';forceOn=false;applyBgm(.45);S.click();}
 else S.click();},true);
setInterval(updateScene,250);
['play','pause','ended'].forEach(function(ev){
 document.addEventListener(ev,function(){setTimeout(updateScene,0);},true);});
var placed=0,fragN=0,passSeen=false;
new MutationObserver(function(){
 var p=document.querySelectorAll('.placed-piece').length;
 if(p>placed)S.snap();placed=p;
 var pm=document.querySelector('.pass-msg');
 if(pm&&!passSeen){passSeen=true;S.ding();}if(!pm)passSeen=false;
 var fn=document.querySelectorAll('.fw-frag.got').length;
 if(fn>fragN)S.frag();fragN=fn;
 if(document.querySelector('.fw-xingbao')&&!window.__fwXB){window.__fwXB=1;S.xingbao();}
 if(!document.querySelector('.fw-xingbao'))window.__fwXB=0;
 if(document.querySelector('.fw-starshow')&&!window.__fwSS){window.__fwSS=1;S.star();}
 if(!document.querySelector('.fw-starshow'))window.__fwSS=0;
 var cnt=document.querySelector('.fw-count');
 if(cnt&&cnt.textContent!==window.__fwCnt){window.__fwCnt=cnt.textContent;
  S.count(!/^[0-9]$/.test(cnt.textContent));}
 if(!cnt)window.__fwCnt=null;
}).observe(document.body,{childList:true,subtree:true,characterData:true});
window.__FW_SND={start:bgmStart,set:bgmSet,sfx:S,isOn:bgmOn,scene:function(){return scene;}};
})();

/* ===== v19 标注反馈模式: ?mark=1 开启, 普通链接不显示 ===== */
(function(){
'use strict';
var params=new URLSearchParams(location.search);
if(params.get('mark')!=='1')return;
var KEY='fw-marks-v19',marks=[],marking=true,nextId=1;
try{marks=JSON.parse(localStorage.getItem(KEY)||'[]')||[];}catch(e){marks=[];}
marks.forEach(function(m){if(m.id>=nextId)nextId=m.id+1;});
function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
function save(){try{localStorage.setItem(KEY,JSON.stringify(marks));}catch(e){}}
function pageState(){
 var settle=document.querySelector('.shell.settle');if(settle)return'结算页';
 var shell=document.querySelector('.overlay .shell:not(.settle)');
 if(shell){var t=shell.textContent;
  if(/公主坐跟练/.test(t))return'第1关·公主坐跟练';
  if(/拼图/.test(t))return'第2关·插腰手位拼图';
  if(/插腰/.test(t))return'第3关·插腰手位跟练';
  return'关卡弹窗';}
 var vs=document.querySelector('.video-stage');
 if(vs&&vs.offsetParent!==null){var m=document.body.textContent.match(/(\d{1,2}:\d{2})\s*\/\s*\d{1,2}:\d{2}/);
  return'剧情视频'+(m?' '+m[1]:'');}
 if(document.querySelector('.hero-copy'))return'首页';
 return'页面';}
/* 捕获层: 标注开启时拦截点击, 不误触页面按钮; 暂停后可正常操作翻页 */
var layer=el('div','fw-mark-layer');document.body.appendChild(layer);
var hint=el('div','fw-mark-hint','✎ 标注模式：点任意位置落标记写诉求 · 要翻页/进关先点「暂停标注」');
document.body.appendChild(hint);
var panel=el('div','fw-mark-panel');
panel.innerHTML='<div class="fw-mark-head"><strong>修改标注</strong><span class="fw-mark-count"></span></div>'+
 '<div class="fw-mark-list"></div>'+
 '<div class="fw-mark-empty">还没有标记，点页面任意位置添加</div>'+
 '<div class="fw-mark-actions">'+
 '<button data-a="toggle">暂停标注</button>'+
 '<button data-a="copy" class="primary">一键复制全部反馈</button>'+
 '<button data-a="clear">清空</button>'+
 '<button data-a="exit">退出模式</button></div>';
document.body.appendChild(panel);
var listEl=panel.querySelector('.fw-mark-list'),emptyEl=panel.querySelector('.fw-mark-empty'),
    countEl=panel.querySelector('.fw-mark-count'),toggleBtn=panel.querySelector('[data-a=toggle]');
var editor=null;
function closeEditor(){if(editor){editor.remove();editor=null;}}
function renumber(){marks.forEach(function(m,i){m.no=i+1;});}
function render(){
 renumber();save();
 document.querySelectorAll('.fw-mark-dot').forEach(function(d){d.remove();});
 marks.forEach(function(m){
  var d=el('button','fw-mark-dot',String(m.no));
  d.style.left=m.x+'%';d.style.top=m.y+'%';d.title='['+m.state+'] '+m.text;
  d.onclick=function(e){e.stopPropagation();openEditor(m);};
  document.body.appendChild(d);});
 listEl.innerHTML='';
 marks.forEach(function(m){
  var row=el('div','fw-mark-row');
  var num=el('span','fw-mark-num',String(m.no));
  var body=el('div','fw-mark-body');
  var st=el('div','fw-mark-state','['+m.state+']');
  var tx=el('div','fw-mark-text');tx.textContent=m.text;
  body.appendChild(st);body.appendChild(tx);
  var del=el('button','fw-mark-del','✕');del.title='删除这条标记';
  del.onclick=function(){marks=marks.filter(function(x){return x.id!==m.id;});closeEditor();render();};
  row.onclick=function(e){if(e.target!==del)openEditor(m);};
  row.appendChild(num);row.appendChild(body);row.appendChild(del);
  listEl.appendChild(row);});
 emptyEl.style.display=marks.length?'none':'';
 countEl.textContent=marks.length?('共 '+marks.length+' 处'):'';
}
function openEditor(m,isNew){
 closeEditor();
 editor=el('div','fw-mark-editor');
 editor.innerHTML='<div class="fw-mark-ed-head">标记 '+m.no+' · '+m.state+'</div>'+
  '<textarea rows="3" placeholder="这里要怎么改？写给好大儿…"></textarea>'+
  '<div class="fw-mark-ed-actions"><button data-a="del">删除</button>'+
  '<button data-a="cancel">取消</button><button data-a="ok" class="primary">保存</button></div>';
 var ta=editor.querySelector('textarea');ta.value=m.text||'';
 document.body.appendChild(editor);
 /* 定位: 跟随标记, 靠右/靠下时翻向, 不出屏 */
 var px=m.x/100*innerWidth,py=m.y/100*innerHeight;
 editor.style.left=Math.max(10,Math.min(px+16,innerWidth-310))+'px';
 editor.style.top=Math.max(10,Math.min(py+16,innerHeight-220))+'px';
 setTimeout(function(){ta.focus();},30);
 editor.querySelector('[data-a=ok]').onclick=function(){
  var v=ta.value.trim();
  if(!v){if(isNew)marks=marks.filter(function(x){return x.id!==m.id;});}
  else m.text=v;
  closeEditor();render();};
 editor.querySelector('[data-a=cancel]').onclick=function(){
  if(isNew&&!m.text)marks=marks.filter(function(x){return x.id!==m.id;});
  closeEditor();render();};
 editor.querySelector('[data-a=del]').onclick=function(){
  marks=marks.filter(function(x){return x.id!==m.id;});closeEditor();render();};
 ta.addEventListener('keydown',function(e){
  if(e.key==='Enter'&&(e.metaKey||e.ctrlKey))editor.querySelector('[data-a=ok]').click();
  if(e.key==='Escape')editor.querySelector('[data-a=cancel]').click();});
}
layer.addEventListener('click',function(e){
 var m={id:nextId++,no:marks.length+1,
  x:Math.round(e.clientX/innerWidth*1000)/10,
  y:Math.round(e.clientY/innerHeight*1000)/10,
  state:pageState(),text:''};
 marks.push(m);render();openEditor(m,true);});
function setMarking(v){marking=v;
 layer.style.display=v?'':'none';
 hint.style.display=v?'':'none';
 toggleBtn.textContent=v?'暂停标注':'继续标注';
 toggleBtn.classList.toggle('primary',!v);}
toggleBtn.onclick=function(){closeEditor();setMarking(!marking);};
panel.querySelector('[data-a=clear]').onclick=function(){
 if(!marks.length)return;marks=[];closeEditor();render();};
panel.querySelector('[data-a=exit]').onclick=function(){
 closeEditor();layer.remove();hint.remove();panel.remove();
 document.querySelectorAll('.fw-mark-dot').forEach(function(d){d.remove();});
 try{params.delete('mark');
  history.replaceState(null,'',location.pathname+(params.toString()?'?'+params:'')+location.hash);}catch(e){}};
function feedbackText(){
 var lines=['小舞灵课件修改反馈（标注模式，共 '+marks.length+' 处）',
  '页面：'+location.origin+location.pathname+'?v=31&mark=1',
  '屏幕：'+innerWidth+'×'+innerHeight,''];
 marks.forEach(function(m){
  lines.push(m.no+'. ['+m.state+'] '+m.text);
  lines.push('   位置：横向 '+m.x+'% · 纵向 '+m.y+'%');});
 return lines.join('\n');}
panel.querySelector('[data-a=copy]').onclick=function(){
 var btn=this;
 if(!marks.length){btn.textContent='先点页面加标记';setTimeout(function(){btn.textContent='一键复制全部反馈';},1600);return;}
 var txt=feedbackText();
 function done(){btn.textContent='✓ 已复制，发给好大儿吧';
  setTimeout(function(){btn.textContent='一键复制全部反馈';},2200);}
 function fallback(){var ta=el('textarea');ta.value=txt;
  ta.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(ta);
  ta.select();try{document.execCommand('copy');done();}catch(e){
   btn.textContent='复制失败，长按面板文字手动复制';}
  ta.remove();}
 if(navigator.clipboard&&navigator.clipboard.writeText)
  navigator.clipboard.writeText(txt).then(done,fallback);
 else fallback();};
render();setMarking(true);
window.__FW_MARK={marks:function(){return marks.slice();},text:feedbackText};
})();
