/* 星愿岛框架层 v7（叠加层，不改课件闭环逻辑） */
(function(){
'use strict';
var A=window.__FW_ASSETS||{};
var frags=0, seenLevels={}, starShown=false, lastLevel=null;
function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
function beep(f,t,d){try{var C=window.__fwAC||(window.__fwAC=new (window.AudioContext||window.webkitAudioContext)());var o=C.createOscillator(),g=C.createGain();o.frequency.value=f;o.type='sine';g.gain.setValueAtTime(.18,C.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,C.currentTime+t+d);o.connect(g).connect(C.destination);o.start(C.currentTime+t);o.stop(C.currentTime+t+d+.05);}catch(e){}}
function speak(t){try{var u=new SpeechSynthesisUtterance(t);u.lang='zh-CN';u.rate=.95;u.pitch=1.25;speechSynthesis.cancel();speechSynthesis.speak(u);}catch(e){}}
/* 1) 云雾消散过渡 */
function cloud(){var c=el('div','fw-cloud','<i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i>');document.body.appendChild(c);requestAnimationFrame(function(){c.classList.add('go');});setTimeout(function(){c.remove();},2200);}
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
 fragBar.querySelector('.fw-frag-n').textContent=frags+'/3';beep(1318,0,.35);beep(1760,.12,.45);}
function starShow(){if(starShown)return;starShown=true;
 var s=el('div','fw-starshow');var W=innerWidth,H=innerHeight;
 for(var i=0;i<70;i++){var p=el('span','sp','✦');var left=i%2===0;
  p.style.left=(left?Math.random()*W*.18:W*.82+Math.random()*W*.18)+'px';
  p.style.top=(Math.random()*H)+'px';p.style.fontSize=(14+Math.random()*26)+'px';
  p.style.setProperty('--tx',(W/2-parseFloat(p.style.left))+'px');
  p.style.setProperty('--ty',(H*.48-parseFloat(p.style.top))+'px');
  p.style.animationDelay=(Math.random()*.35)+'s';s.appendChild(p);}
 var img=el('img','big');img.src=A.bigstar||'';img.alt='星愿大星石';s.appendChild(img);
 s.appendChild(el('div','cap','三块碎片合体啦！星愿大星石已经发放 ✦'));
 beep(1046,.85,.5);beep(1318,1,.5);beep(1568,1.15,.7);
 s.onclick=function(){s.remove();};document.body.appendChild(s);
 setTimeout(function(){if(s.parentNode)s.remove();},5200);}
/* 4) 星宝跳出 + 语音 */
function xingbao(){var x=el('div','fw-xingbao','<div class="bubble">小朋友，准备好跟我闯关啦！</div>');
 var img=el('img');img.src=A.xingbao||'';img.alt='小星宝';x.appendChild(img);document.body.appendChild(x);
 speak('小朋友，准备好跟我闯关啦');
 setTimeout(function(){x.classList.add('out');setTimeout(function(){x.remove();},500);},2600);}
/* 5) 录制区增强（L1/L3 右侧 pane.camera） */
function enhanceRec(pane){
 if(pane.dataset.fwRec)return;pane.dataset.fwRec='1';pane.style.position='relative';
 var bar=el('div','fw-rec');var stream=null,rec=null,chunks=[],facing='user',preview=null;
 var bRec=el('button','rec','● 点击录制'),bFlip=el('button','','⇄ 摄像头反转'),
     bUp=el('button','','⬆ 本地上传'),bAgain=el('button','','↺ 重新录制'),
     bStop=el('button','rec','■ 结束录制'),bGo=el('button','','▶ 继续观看');
 bStop.style.display=bGo.style.display=bAgain.style.display='none';
 var file=el('input');file.type='file';file.accept='video/*,image/*';file.style.display='none';
 function showPreview(src,isVideo){if(preview)preview.remove();
  preview=document.createElement(isVideo?'video':'img');preview.src=src;
  if(isVideo){preview.controls=true;preview.playsInline=true;}
  preview.style.cssText='width:100%;max-height:38dvh;border-radius:14px;background:#221638;object-fit:contain';
  pane.insertBefore(preview,bar);}
 function stopStream(){if(stream){stream.getTracks().forEach(function(t){t.stop();});stream=null;}}
 async function openCam(){stopStream();
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing},audio:true});
  showPreview(URL.createObjectURL(new Blob()),true);preview.srcObject=stream;preview.muted=true;preview.play();}
 bFlip.onclick=async function(){facing=facing==='user'?'environment':'user';
  if(stream){try{await openCam();}catch(e){}}};
 bUp.onclick=function(){file.click();};
 file.onchange=function(){var f=file.files[0];if(!f)return;
  showPreview(URL.createObjectURL(f),f.type.indexOf('video')===0);
  bGo.style.display=bAgain.style.display='';bRec.style.display='none';};
 bRec.onclick=async function(){
  try{await openCam();}catch(e){/* 无摄像头：保留原降级选照片 */return;}
  var n=3,cnt=el('div','fw-count','3');pane.appendChild(cnt);beep(880,0,.18);
  var iv=setInterval(function(){n--;if(n>0){cnt.textContent=n;beep(880,0,.18);}
   else{clearInterval(iv);cnt.textContent='开始！';beep(1320,0,.4);
    setTimeout(function(){cnt.remove();},600);
    chunks=[];try{rec=new MediaRecorder(stream);}catch(e){rec=null;}
    if(rec){rec.ondataavailable=function(e){chunks.push(e.data);};
     rec.onstop=function(){showPreview(URL.createObjectURL(new Blob(chunks,{type:rec.mimeType||'video/webm'})),true);stopStream();};
     rec.start();}
    bRec.style.display='none';bStop.style.display='';}},800);};
 bStop.onclick=function(){if(rec&&rec.state!=='inactive')rec.stop();else stopStream();
  beep(660,0,.3);bStop.style.display='none';bGo.style.display=bAgain.style.display='';};
 bAgain.onclick=function(){bGo.style.display=bAgain.style.display='none';bRec.style.display='';if(preview)preview.remove();};
 bGo.onclick=function(){stopStream();
  var shell=pane.closest('.shell');var close=shell&&shell.querySelector('.icon-btn');
  cloud();if(close)close.click();};
 [bRec,bFlip,bUp,bAgain,bStop,bGo].forEach(function(b){bar.appendChild(b);});
 pane.appendChild(bar);pane.appendChild(file);}
/* 6) 关卡生命周期观察 */
function levelName(shell){var t=shell.textContent;
 if(/公主坐跟练/.test(t))return'L1';if(/拼图/.test(t))return'L2';
 if(/插腰/.test(t))return'L3';return null;}
var prevShell=null;
function tick(){
 addIntro();
 var shell=document.querySelector('.overlay .shell:not(.settle)');
 var settle=document.querySelector('.shell.settle');
 if(shell&&shell!==prevShell){var lv=levelName(shell);
  if(lv&&!seenLevels[lv]){seenLevels[lv]=1;lastLevel=lv;xingbao();}
  var pane=shell.querySelector('.pane.camera');if(pane)enhanceRec(pane);
  if(lv==='L1'){var std=shell.querySelector('.pane.standard img');
   if(std&&A.princess&&std.src.indexOf('data:image/gif')!==0){std.src=A.princess;std.alt='小舞灵公主坐示范（转动）';}}
 }
 if(prevShell&&!shell){var lv2=levelName(prevShell);
  if(lv2&&seenLevels[lv2]===1){seenLevels[lv2]=2;gainFrag();}}
 prevShell=shell;
 if(settle){ /* 结算文案：自动发放，不再老师审核 */
  settle.querySelectorAll('*').forEach(function(n){
   if(n.children.length===0&&/待老师审核后发放|等老师看过后亮起来/.test(n.textContent))
    n.textContent='星愿大星石已自动发放 ✦';});
  if(frags>=3)starShow();
 }
}
new MutationObserver(function(){tick();}).observe(document.body,{childList:true,subtree:true});
tick();
window.__FW={gainFrag:gainFrag,starShow:starShow,cloud:cloud,xingbao:xingbao};
})();
