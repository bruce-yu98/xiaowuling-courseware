'use strict';
/* 《小舞灵·星愿岛大冒险》下一集《小脚丫的月亮和星星》v1
   原生 HTML/CSS/JS。判定口径：坚持时长 + mock 姿态，不宣称真实姿态识别。
   加载纪律：首屏/关卡图片同步加载；剧情视频 preload=none，点开始才加载。 */

const params = new URLSearchParams(location.search);
const QA = params.get('qa') === '1';          // 质检模式：触发缩短 + 无视频模拟时钟
const MARK = params.get('mark') === '1';      // 标注模式

const CONFIG = {
  // 剧情时间码触发（秒）：L1 / L2 / L3
  triggers: QA ? [2, 4, 6] : [24, 40, 54],
  storyDuration: QA ? 8 : 62,
  // 剧情台词表（按时间码 TTS 朗读 + 字幕）
  lines: [
    { t: 1,  text: '小朋友们好呀，我是星宝！' },
    { t: 6,  text: '云朵花园的花儿都睡着啦。' },
    { t: 11, text: '月亮花和星星花，要小脚丫来唤醒哦。' },
    { t: 16, text: '先像小松树一样坐稳，双手插腰。' },
    { t: 20, text: '脚尖向远方伸长，变成小星星！' },
    { t: 26, text: '哇，第一朵星星花亮起来啦！' },
    { t: 32, text: '弯弯的是小月亮，尖尖的是小星星。' },
    { t: 37, text: '帮月亮和星星找朋友吧。' },
    { t: 42, text: '月亮和星星手拉手啦！' },
    { t: 47, text: '听我的口令，月亮星星变变变！' },
    { t: 51, text: '抖抖小脚丫，放松一下。' },
    { t: 56, text: '三朵花都醒啦，谢谢你！' },
    { t: 59, text: '星愿岛又亮起来啦！' },
  ],
  levels: [
    {
      id: 1, tag: '第一关', title: '小星星脚尖', type: 'record',
      intro: '小朋友，准备好跟我闯关啦！先像小松树一样坐好，双手插腰，脚尖伸长变成小星星！',
      guide: '把小腿轻轻伸到前面，脚尖向远方伸长——变成尖尖的小星星！',
      done: '哇，你的脚尖亮起来啦！第一枚碎片送给你！',
      recordSec: 5, minSec: 5,
    },
    {
      id: 2, tag: '第二关', title: '月亮和星星找朋友', type: 'puzzle',
      intro: '小朋友，准备好跟我闯关啦！弯弯的是小月亮，尖尖的是小星星，帮它们找朋友吧！',
      wrong: '这块碎片想去另一个家，我们一起帮它找找吧。',
      done: '拼好啦！月亮和星星都找到朋友啦，第二枚碎片送给你！',
    },
    {
      id: 3, tag: '第三关', title: '月亮星星变变变', type: 'record',
      intro: '小朋友，准备好跟我闯关啦！听我的口令，月亮和星星要变身咯。',
      guide: '小月亮弯弯，小星星尖尖，跟着口令慢慢变。',
      done: '三枚碎片集齐啦，大星石来咯！你真棒！',
      recordSec: 11, minSec: 8,
      beats: [
        { shape: 'moon', say: '小月亮，弯弯——', sec: 2 },
        { shape: 'star', say: '小星星，尖尖——', sec: 2 },
        { shape: 'moon', say: '小月亮，弯弯——', sec: 2 },
        { shape: 'star', say: '小星星，尖尖——', sec: 2 },
        { shape: 'star', say: '定住，亮晶晶！', sec: 3 },
      ],
    },
  ],
};

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const sleep = ms => new Promise(r => setTimeout(r, ms));

const state = {
  started: false,          // 防重复开始守卫
  mode: 'home',            // home | story | direct | level | claim | finale | congrats | settle
  fragments: 0,
  nextLevel: 0,            // 下一关下标 0..2，3=全部完成
  levelOpen: -1,
  spokenLines: new Set(),
  simTime: 0, simTimer: null, simRunning: false,
  videoOk: false, videoFailed: false,
  bgmOn: false, bgmManual: null, // 手动开关优先
};
window.__ep2State = state; // 供质检读取

/* ---------- 语音 TTS：优先中文女声，pitch 约 1.45 ---------- */
let zhVoice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices().filter(v => /^zh/i.test(v.lang));
  if (!vs.length) return;
  const female = vs.find(v => /female|女|xiaoxiao|tingting|mei|yao|hui/i.test(v.name));
  zhVoice = female || vs[0];
}
if ('speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}
function speak(text, opts) {
  opts = opts || {};
  showSubtitle(text);
  return new Promise(resolve => {
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    // 超时兜底：TTS 不回调也不能卡死流程
    const cap = opts.capMs || Math.min(9000, 1600 + text.length * 380);
    setTimeout(finish, cap);
    if (!('speechSynthesis' in window)) { setTimeout(finish, Math.min(cap, 1400)); return; }
    try {
      if (!opts.keepQueue) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN'; u.pitch = 1.45; u.rate = 0.95;
      if (zhVoice) u.voice = zhVoice;
      u.onend = finish; u.onerror = finish;
      speechSynthesis.speak(u);
    } catch (e) { setTimeout(finish, 800); }
  });
}
function showSubtitle(text) {
  const el = $('#subtitle');
  el.textContent = text || '';
  el.style.opacity = text ? '1' : '0';
}

/* ---------- BGM：WebAudio 音乐盒式循环（代码合成，无外部文件） ---------- */
let audioCtx = null, bgmGain = null, bgmTimer = null, bgmStep = 0, nextNoteAt = 0;
const MELODY = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33,
                523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 587.33];
function ensureAudio() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audioCtx = new AC();
  bgmGain = audioCtx.createGain(); bgmGain.gain.value = 0.16;
  bgmGain.connect(audioCtx.destination);
}
function musicBoxNote(freq, at) {
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  const o2 = audioCtx.createOscillator(), g2 = audioCtx.createGain();
  o.type = 'sine'; o.frequency.value = freq;
  o2.type = 'sine'; o2.frequency.value = freq * 3;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(0.5, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 1.6);
  g2.gain.setValueAtTime(0.08, at);
  g2.gain.exponentialRampToValueAtTime(0.0001, at + 0.5);
  o.connect(g).connect(bgmGain); o2.connect(g2).connect(bgmGain);
  o.start(at); o.stop(at + 1.7); o2.start(at); o2.stop(at + 0.6);
}
function bgmScheduler() {
  while (nextNoteAt < audioCtx.currentTime + 0.6) {
    musicBoxNote(MELODY[bgmStep % MELODY.length], nextNoteAt);
    if (bgmStep % 4 === 0) musicBoxNote(MELODY[bgmStep % MELODY.length] / 2, nextNoteAt);
    bgmStep++; nextNoteAt += 0.62;
  }
}
function setBgm(on, manual) {
  if (manual) state.bgmManual = on;
  else if (state.bgmManual !== null) on = state.bgmManual; // 手动开关优先
  ensureAudio();
  state.bgmOn = on;
  $('#music-btn').classList.toggle('off', !on);
  if (!audioCtx) return;
  if (on && !bgmTimer) {
    nextNoteAt = audioCtx.currentTime + 0.08;
    bgmScheduler(); bgmTimer = setInterval(bgmScheduler, 240);
  } else if (!on && bgmTimer) {
    clearInterval(bgmTimer); bgmTimer = null;
  }
}
function keyBlip(freq) { // 按键音，与 BGM 分开
  ensureAudio(); if (!audioCtx) return;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = 'triangle'; o.frequency.value = freq || 987.77;
  g.gain.setValueAtTime(0.14, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.22);
  o.connect(g).connect(audioCtx.destination);
  o.start(); o.stop(audioCtx.currentTime + 0.25);
}
$('#music-btn').addEventListener('click', () => { keyBlip(880); setBgm(!state.bgmOn, true); });

/* ---------- 通用 UI ---------- */
let toastTimer = null;
function toast(msg, ms) {
  const el = $('#toast');
  el.textContent = msg; el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), ms || 3600);
}
function updateBadge() {
  $$('.badge-crystal').forEach((img, i) => {
    const lit = i < state.fragments;
    img.src = lit ? EP2.url('crystal-lit.png') : EP2.url('crystal-unlit.png');
    img.classList.toggle('lit', lit);
  });
  $('#badge-bigstar').classList.toggle('lit', state.fragments >= 3);
}
function makeMeteors(container) {
  const field = $('.meteor-field', container);
  if (!field || field.childElementCount) return;
  for (let i = 0; i < 16; i++) {
    const m = document.createElement('i');
    m.style.left = (30 + Math.random() * 75) + '%';
    m.style.top = (Math.random() * 30) + '%';
    m.style.animationDuration = (1.6 + Math.random() * 1.8) + 's';
    m.style.animationDelay = (Math.random() * 2.2) + 's';
    field.appendChild(m);
  }
}
function showScreen(id) {
  ['home', 'story-ui', 'claim', 'finale', 'congrats', 'settle'].forEach(s =>
    $('#' + s).classList.toggle('hidden', s !== id));
}

/* ---------- SVG 示意卡：伸腿坐勾脚（小月亮）/ 绷脚（小星星） ---------- */
function demoSvg(shape) {
  const starFoot = shape === 'star';
  const foot = starFoot
    ? 'M262 140 L306 148 L264 152 Z'                 // 绷脚：脚尖伸长
    : 'M262 140 L270 106 L286 112 L278 146 Z';       // 勾脚：脚尖朝自己
  return `
  <svg class="demo-svg" viewBox="0 0 330 220" role="img" aria-label="伸腿坐${starFoot ? '绷脚' : '勾脚'}示意">
    <ellipse cx="165" cy="176" rx="140" ry="16" fill="#E3F2FB"/>
    <line x1="24" y1="168" x2="312" y2="168" stroke="#C9B8F0" stroke-width="4" stroke-linecap="round"/>
    <circle cx="88" cy="42" r="23" fill="#FDE8F1" stroke="#8B6FD8" stroke-width="4"/>
    <path d="M70 30 Q88 8 108 30" fill="none" stroke="#5A4A7A" stroke-width="6" stroke-linecap="round"/>
    <circle cx="86" cy="14" r="9" fill="#5A4A7A"/>
    <path d="M78 96 L112 96 L128 140 L66 140 Z" fill="#F7C8DC" opacity=".85"/>
    <circle cx="98" cy="46" r="4.5" fill="#F7A8B8"/>
    <path d="M90 65 L96 128" stroke="#8B6FD8" stroke-width="13" stroke-linecap="round"/>
    <path d="M92 80 L58 104 L94 122" fill="none" stroke="#F7A8B8" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M96 128 L182 138 L262 141" fill="none" stroke="#BFE3F7" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${foot}" fill="#F7C8DC" stroke="#E86A92" stroke-width="3.5" stroke-linejoin="round"/>
    ${starFoot
      ? '<path d="M312 118 l4.5 10 11 1.4 -8 7.6 2 10.8 -9.5-5.2 -9.5 5.2 2-10.8 -8-7.6 11-1.4z" fill="#FFD66B" stroke="#F5A623" stroke-width="2"/>'
      : '<path d="M306 84 a24 24 0 1 0 14 38 a19 19 0 1 1 -14-38z" fill="#FFD66B" stroke="#F5A623" stroke-width="2"/>'}
    <text x="88" y="196" text-anchor="middle" font-size="14" fill="#5A4A7A" font-weight="700">双手插腰 · 背坐直</text>
    <text x="252" y="196" text-anchor="middle" font-size="14" fill="#5A4A7A" font-weight="700">${starFoot ? '绷脚 · 小星星' : '勾脚 · 小月亮'}</text>
  </svg>`;
}

/* ---------- 录制模块（L1 / L3 共用） ----------
   点开始录制 → 闪光倒计时 321 且摄像头后台并行打开；
   无麦克风降级纯视频；失败弹提示引导本地上传，不静默。 */
function buildRecorder(col, level, hooks) {
  col.innerHTML = `
    <h4>轮到你啦</h4>
    <div class="rec-stage">
      <div class="rec-placeholder">
        <img src="${EP2.url('xingbao.png')}" alt="星宝">
        <div>准备好就点「开始录制」，<br>星宝陪你一起做！</div>
      </div>
      <video class="hidden" playsinline webkit-playsinline muted></video>
      <div class="rec-flash"></div>
      <div class="rec-count hidden"></div>
      <div class="rec-dot hidden">● 录制中</div>
      <div class="rec-progress hidden"><i></i></div>
    </div>
    <div class="rec-controls">
      <button class="ctl-btn" data-act="record">开始录制</button>
      <button class="ctl-btn alt" data-act="flip">摄像头反转</button>
      <button class="ctl-btn alt" data-act="upload">本地上传</button>
      <button class="ctl-btn go hidden" data-act="early">可以继续啦</button>
      <input type="file" accept="video/*" class="hidden">
    </div>
    <div class="rec-hint"></div>`;
  const stage = $('.rec-stage', col), video = $('video', col),
    placeholder = $('.rec-placeholder', col), flash = $('.rec-flash', col),
    count = $('.rec-count', col), dot = $('.rec-dot', col),
    prog = $('.rec-progress', col), progBar = $('.rec-progress i', col),
    hint = $('.rec-hint', col), fileInput = $('input[type=file]', col),
    btnRecord = $('[data-act=record]', col), btnFlip = $('[data-act=flip]', col),
    btnUpload = $('[data-act=upload]', col), btnEarly = $('[data-act=early]', col);

  const rec = {
    stream: null, recorder: null, chunks: [], facing: 'user',
    busy: false, blobUrl: null, timers: [],
    cleanup() {
      rec.timers.forEach(t => { clearTimeout(t); clearInterval(t); });
      rec.timers = [];
      if (rec.recorder && rec.recorder.state !== 'inactive') { try { rec.recorder.stop(); } catch (e) {} }
      if (rec.stream) rec.stream.getTracks().forEach(t => t.stop());
      rec.stream = null;
    },
  };

  async function openCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no-camera-api');
    const tries = [
      { video: { facingMode: rec.facing }, audio: true },
      { video: { facingMode: rec.facing }, audio: false }, // 无麦克风降级纯视频
      { video: true, audio: false },
    ];
    let lastErr = null;
    for (const c of tries) {
      try { return await navigator.mediaDevices.getUserMedia(c); }
      catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('camera-failed');
  }
  function showStream() {
    video.srcObject = rec.stream; video.removeAttribute('src');
    video.muted = true; video.controls = false;
    video.classList.toggle('mirror', rec.facing === 'user');
    video.classList.remove('hidden'); placeholder.classList.add('hidden');
    video.play().catch(() => {});
  }
  function setControls(mode) {
    btnRecord.classList.toggle('hidden', mode !== 'idle');
    btnFlip.classList.toggle('hidden', mode === 'confirm');
    btnUpload.classList.toggle('hidden', mode === 'confirm');
    btnEarly.classList.add('hidden');
    if (mode === 'confirm') {
      btnRecord.classList.remove('hidden');
      btnRecord.textContent = '上传，继续观看';
      btnRecord.dataset.act = 'confirm';
      btnFlip.classList.remove('hidden'); btnFlip.textContent = '再试一次';
      btnFlip.dataset.act = 'retry';
    } else {
      btnRecord.textContent = '开始录制'; btnRecord.dataset.act = 'record';
      btnFlip.textContent = '摄像头反转'; btnFlip.dataset.act = 'flip';
    }
  }
  function toConfirm(sourceText) {
    dot.classList.add('hidden'); prog.classList.add('hidden');
    hint.textContent = sourceText;
    setControls('confirm');
    rec.busy = false;
  }
  function startProgress(sec, minSec, onDone) {
    prog.classList.remove('hidden'); dot.classList.remove('hidden');
    const t0 = Date.now();
    const iv = setInterval(() => {
      const el = (Date.now() - t0) / 1000;
      progBar.style.width = Math.min(100, el / sec * 100) + '%';
      if (minSec < sec && el >= minSec) btnEarly.classList.remove('hidden');
      if (el >= sec) { clearInterval(iv); onDone(); }
    }, 150);
    rec.timers.push(iv);
    btnEarly.onclick = () => { clearInterval(iv); onDone(); };
  }

  async function doRecord() {
    if (rec.busy) return;
    rec.busy = true; keyBlip(1174.66);
    hint.textContent = '';
    btnRecord.disabled = true;
    // 摄像头后台并行打开（不等倒计时结束）
    const camPromise = openCamera().then(s => { rec.stream = s; showStream(); return s; })
      .catch(err => { rec.camError = err; return null; });
    // 闪光倒计时 321（必出）
    count.classList.remove('hidden');
    for (const n of ['3', '2', '1']) {
      count.textContent = n;
      flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
      keyBlip(783.99);
      await sleep(750);
    }
    count.textContent = '开始！'; keyBlip(1318.5);
    await sleep(450);
    count.classList.add('hidden');
    const stream = await camPromise;
    btnRecord.disabled = false;
    if (!stream) {
      rec.busy = false;
      if (QA) { // 质检模式无摄像头时模拟录制走通流程（仅 qa）
        hint.textContent = 'QA 模拟录制中（无摄像头）…';
        if (hooks.onRecordStart) hooks.onRecordStart();
        startProgress(level.recordSec, level.minSec, () => {
          hint.textContent = 'QA 模拟录制完成';
          toConfirm('QA 模拟录制完成，点「上传，继续观看」领取碎片。');
        });
        return;
      }
      // 失败不静默：弹提示引导本地上传
      hint.textContent = '摄像头没有打开，没关系！可以点「本地上传」，选一段你练习的视频。';
      toast('摄像头没有打开，可以点「本地上传」选一段视频哦', 5200);
      speak('摄像头没有打开，没关系，点本地上传，选一段你的视频吧。');
      btnUpload.focus();
      return;
    }
    // 真录制
    rec.chunks = [];
    let mime = '';
    if (window.MediaRecorder) {
      mime = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm']
        .find(m => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } }) || '';
    }
    try {
      rec.recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    } catch (e) { rec.recorder = null; }
    if (hooks.onRecordStart) hooks.onRecordStart();
    if (rec.recorder) {
      rec.recorder.ondataavailable = e => { if (e.data && e.data.size) rec.chunks.push(e.data); };
      rec.recorder.onstop = () => {
        if (rec.chunks.length) {
          if (rec.blobUrl) URL.revokeObjectURL(rec.blobUrl);
          rec.blobUrl = URL.createObjectURL(new Blob(rec.chunks, { type: rec.recorder.mimeType || 'video/webm' }));
          video.srcObject = null; video.src = rec.blobUrl;
          video.muted = false; video.controls = true; video.classList.remove('mirror');
          video.play().catch(() => {});
        }
        toConfirm('录好啦！点「上传，继续观看」领取碎片，或「再试一次」。');
      };
      rec.recorder.start(250);
    }
    hint.textContent = level.guide || '';
    startProgress(level.recordSec, level.minSec, () => {
      if (rec.recorder && rec.recorder.state !== 'inactive') rec.recorder.stop();
      else toConfirm('做完啦！点「上传，继续观看」领取碎片，或「再试一次」。');
      if (rec.stream) rec.stream.getTracks().forEach(t => t.stop());
    });
  }

  col.addEventListener('click', async e => {
    const btn = e.target.closest('button'); if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'record') doRecord();
    else if (act === 'confirm') { keyBlip(1567.98); rec.cleanup(); hooks.onDone(); }
    else if (act === 'retry') {
      keyBlip(); hint.textContent = ''; setControls('idle');
      video.controls = false; video.removeAttribute('src');
      video.classList.add('hidden'); placeholder.classList.remove('hidden');
    } else if (act === 'flip') {
      keyBlip();
      rec.facing = rec.facing === 'user' ? 'environment' : 'user';
      if (rec.stream) {
        rec.stream.getTracks().forEach(t => t.stop());
        try { rec.stream = await openCamera(); showStream(); }
        catch (err) { toast('这个摄像头打不开，可以点「本地上传」哦'); }
      } else toast(rec.facing === 'user' ? '已切换到前置摄像头，点开始录制吧' : '已切换到后置摄像头，点开始录制吧');
    } else if (act === 'upload') { keyBlip(); fileInput.click(); }
  });
  fileInput.addEventListener('change', () => {
    const f = fileInput.files && fileInput.files[0];
    if (!f) return;
    if (rec.blobUrl) URL.revokeObjectURL(rec.blobUrl);
    rec.blobUrl = URL.createObjectURL(f);
    video.srcObject = null; video.src = rec.blobUrl;
    video.muted = false; video.controls = true; video.classList.remove('mirror');
    video.classList.remove('hidden'); placeholder.classList.add('hidden');
    video.play().catch(() => {});
    toConfirm('选好啦！点「上传，继续观看」领取碎片，或「再试一次」。');
  });
  return rec;
}

/* ---------- L3 拍子：SVG 示意与口令同步 ---------- */
function runBeats(level, demoBox, captionEl) {
  let cancelled = false;
  (async () => {
    for (const beat of level.beats) {
      if (cancelled) return;
      demoBox.innerHTML = demoSvg(beat.shape);
      captionEl.textContent = beat.shape === 'moon' ? '勾脚 · 小月亮弯弯' : '绷脚 · 小星星尖尖';
      speak(beat.say);
      await sleep(beat.sec * 1000);
    }
    if (!cancelled) captionEl.textContent = '定住，亮晶晶！';
  })();
  return () => { cancelled = true; };
}

/* ---------- 关卡卡 ---------- */
let activeRecorder = null, stopBeats = null;
function levelShell(level, bodyHtml) {
  return `
    <div class="level-head">
      <span class="level-tag">${level.tag}</span>
      <h3>${level.title}</h3>
      <button class="level-close" aria-label="先关上这一关">✕</button>
    </div>
    <div class="level-body">${bodyHtml}</div>
    <div class="level-foot">提前关上这一关不会发碎片，可以随时再进来 · 判定为坚持时长，姿态判定为演示（mock）</div>`;
}
function openLevel(idx) {
  const level = CONFIG.levels[idx];
  state.levelOpen = idx; state.mode = 'level';
  $('#xingbao-pop').classList.add('hidden');
  $('#resume-level-btn').classList.add('hidden');
  setBgm(true); // 进关卡 BGM 自动开（手动开关优先）
  const wrap = $('#level-wrap'), card = $('#level-card');
  wrap.classList.remove('hidden');
  card.className = ''; void card.offsetWidth; card.className = 'push-in';

  if (level.type === 'puzzle') {
    card.innerHTML = levelShell(level, `
      <div class="puzzle-boards">
        <div class="puzzle-side"><h4>把碎片送回家</h4><div class="puzzle-grid" id="puzzle-slots"></div></div>
        <div class="puzzle-side"><h4>点一块碎片，再点它的家</h4><div class="puzzle-grid" id="puzzle-pieces"></div></div>
      </div>`);
    buildPuzzle(level);
  } else if (level.id === 1) {
    card.innerHTML = levelShell(level, `
      <div class="level-col">
        <h4>看星宝的示意卡</h4>
        <div class="demo-box" style="display:contents">${demoSvg('star')}</div>
        <div class="demo-caption">伸腿坐 · 脚尖伸长像小星星</div>
        <div class="demo-note">示意卡 · 真人示范待替换</div>
        <div class="review-row">
          <figure><img src="${EP2.url('princess-sit-static.png')}" alt="公主坐"><figcaption>上集复习 · 公主坐坐稳</figcaption></figure>
          <figure><img src="${EP2.url('waist-orbit-static.jpg')}" alt="插腰手位"><figcaption>上集复习 · 双手插腰</figcaption></figure>
        </div>
      </div>
      <div class="level-col" id="rec-col"></div>`);
    activeRecorder = buildRecorder($('#rec-col'), level, {
      onDone: () => completeLevel(idx),
    });
  } else { // L3
    card.innerHTML = levelShell(level, `
      <div class="level-col">
        <h4>跟着口令变变变</h4>
        <div class="demo-box" id="l3-demo" style="display:contents">${demoSvg('moon')}</div>
        <div class="demo-caption" id="l3-caption">勾脚 · 小月亮弯弯</div>
        <div class="demo-note">示意卡 · 真人示范待替换</div>
        <div class="rec-controls"><button class="ctl-btn alt" id="l3-preview">先看一遍示范</button></div>
      </div>
      <div class="level-col" id="rec-col"></div>`);
    const demoBox = $('#l3-demo'), caption = $('#l3-caption');
    // display:contents 时 innerHTML 替换 SVG 仍可定位
    const svgHost = document.createElement('div');
    svgHost.style.display = 'contents';
    demoBox.replaceWith(svgHost); svgHost.id = 'l3-demo';
    svgHost.innerHTML = demoSvg('moon');
    $('#l3-preview').addEventListener('click', () => {
      keyBlip();
      if (stopBeats) stopBeats();
      stopBeats = runBeats(level, svgHost, caption);
    });
    activeRecorder = buildRecorder($('#rec-col'), level, {
      onRecordStart: () => { if (stopBeats) stopBeats(); stopBeats = runBeats(level, svgHost, caption); },
      onDone: () => completeLevel(idx),
    });
  }
  $('.level-close', card).addEventListener('click', () => closeLevelEarly(idx));
}
function closeLevelEarly(idx) {
  // 提前关闭不发碎片，可重进
  keyBlip(659.25);
  if (activeRecorder) { activeRecorder.cleanup(); activeRecorder = null; }
  if (stopBeats) { stopBeats(); stopBeats = null; }
  const card = $('#level-card');
  card.className = 'push-out';
  setTimeout(() => $('#level-wrap').classList.add('hidden'), 460);
  state.levelOpen = -1; state.mode = state.flow === 'direct' ? 'direct' : 'story';
  showScreen('story-ui');
  $('#story-panel').classList.add('hidden');
  const btn = $('#resume-level-btn');
  btn.textContent = '继续闯关 · ' + CONFIG.levels[idx].title;
  btn.classList.remove('hidden');
  toast('这一关先关上啦，碎片还在等你，点「继续闯关」随时回来');
}
$('#resume-level-btn').addEventListener('click', () => {
  keyBlip();
  const idx = state.nextLevel;
  if (idx < 3) introThenOpen(idx);
});

/* ---------- L2 拼图 ---------- */
function buildPuzzle(level) {
  const slotsEl = $('#puzzle-slots'), piecesEl = $('#puzzle-pieces');
  const img = new Image();
  img.onload = () => init(img.naturalWidth, img.naturalHeight);
  img.onerror = () => init(1280, 720); // 图缺失也不能崩
  img.src = EP2.url('puzzle.jpg');
  function init(w, h) {
    const ratio = (w / 3) / (h / 2); // 碎片按槽位真实比例不裁切
    const order = [0, 1, 2, 3, 4, 5];
    for (let i = order.length - 1; i > 0; i--) { // 每局打乱
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (order.every((v, i) => v === i)) order.reverse();
    const pos = i => `${(i % 3) * 50}% ${Math.floor(i / 3) * 100}%`;
    let selected = null, placed = 0, wrongStreak = 0;
    slotsEl.innerHTML = ''; piecesEl.innerHTML = '';
    const slots = [], pieces = {};
    for (let i = 0; i < 6; i++) {
      const s = document.createElement('div');
      s.className = 'puzzle-slot'; s.style.aspectRatio = ratio;
      s.style.setProperty('--ghost-img', 'url("'+EP2.url('puzzle.jpg')+'")');
      s.style.backgroundPosition = pos(i);
      s.dataset.i = i;
      s.addEventListener('click', () => tryPlace(i, s));
      slotsEl.appendChild(s); slots.push(s);
    }
    order.forEach(i => {
      const p = document.createElement('button');
      p.className = 'puzzle-piece'; p.style.aspectRatio = ratio;
      p.style.backgroundImage = 'url("'+EP2.url('puzzle.jpg')+'")';
      p.style.backgroundSize = '300% 200%';
      p.style.backgroundPosition = pos(i);
      p.dataset.i = i; p.setAttribute('aria-label', '拼图碎片');
      p.addEventListener('click', () => {
        keyBlip(1046.5);
        $$('.puzzle-piece', piecesEl).forEach(x => x.classList.remove('selected'));
        selected = i; p.classList.add('selected');
      });
      piecesEl.appendChild(p); pieces[i] = p;
    });
    function tryPlace(slotIdx, slotEl) {
      if (slotEl.classList.contains('filled')) return;
      if (selected === null) { toast('先点一块碎片，再点它的家哦'); return; }
      const pieceEl = pieces[selected];
      if (selected === slotIdx) {
        keyBlip(1567.98);
        slotEl.classList.add('filled');
        slotEl.style.backgroundImage = 'url("'+EP2.url('puzzle.jpg')+'")';
        slotEl.style.backgroundSize = '300% 200%';
        slotEl.style.backgroundPosition = pos(slotIdx);
        pieceEl.classList.add('used'); pieceEl.classList.remove('selected');
        selected = null; placed++; wrongStreak = 0;
        if (placed === 6) {
          slotsEl.classList.add('puzzle-done-anim');
          speak('勾脚小月亮，绷脚小星星，都找到朋友啦！');
          setTimeout(() => completeLevel(1), 1500);
        }
      } else {
        // 放错弹回 + 高亮 + 安慰语音，不扣分
        keyBlip(587.33);
        [slotEl, pieceEl].forEach(el => { el.classList.remove('wrong'); void el.offsetWidth; el.classList.add('wrong'); });
        pieceEl.classList.remove('selected'); selected = null;
        wrongStreak++;
        speak(level.wrong);
        if (wrongStreak >= 2) slots.forEach(s => { if (!s.classList.contains('filled')) s.classList.add('ghost'); });
      }
    }
  }
}

/* ---------- 过关 → 领取碎片 → 续播/下一关/终幕 ---------- */
function completeLevel(idx) {
  if (activeRecorder) { activeRecorder.cleanup(); activeRecorder = null; }
  if (stopBeats) { stopBeats(); stopBeats = null; }
  const level = CONFIG.levels[idx];
  const card = $('#level-card');
  card.className = 'push-out';
  setTimeout(() => $('#level-wrap').classList.add('hidden'), 460);
  state.levelOpen = -1; state.mode = 'claim';
  state.pendingFragment = idx;
  showScreen('claim');
  makeMeteors($('#claim'));
  $('#claim-text').textContent = level.done;
  speak(level.done);
}
$('#claim-btn').addEventListener('click', () => {
  keyBlip(1567.98);
  const idx = state.pendingFragment;
  if (idx === state.nextLevel) { // 碎片只在点领取时发放
    state.fragments = Math.min(3, state.fragments + 1);
    state.nextLevel = idx + 1;
    updateBadge();
  }
  if (state.nextLevel >= 3) { startFinale(); return; }
  if (state.flow === 'direct' || state.videoFailed) {
    showScreen('story-ui');
    introThenOpen(state.nextLevel);
  } else {
    resumeStory();
  }
});
function startFinale() {
  state.mode = 'finale';
  setBgm(true);
  showScreen('finale');
  makeMeteors($('#finale'));
  const fin = $('#finale');
  fin.classList.remove('converge'); void fin.offsetWidth;
  $('#finale-text').textContent = '三枚碎片集齐啦！';
  speak('三枚碎片集齐啦，大星石来咯！');
  requestAnimationFrame(() => fin.classList.add('converge'));
  setTimeout(() => { $('#finale-text').textContent = '大星石自动发放啦！'; keyBlip(1567.98); }, 2100);
  setTimeout(() => {
    state.mode = 'congrats';
    showScreen('congrats');
    speak('祝贺小朋友闯关成功！');
  }, 3600);
}
$('#to-settle-btn').addEventListener('click', () => {
  keyBlip(); state.mode = 'settle'; showScreen('settle'); updateBadge();
});
$('#replay-btn').addEventListener('click', () => {
  keyBlip();
  state.started = false; state.fragments = 0; state.nextLevel = 0;
  state.spokenLines.clear(); state.simTime = 0; state.videoFailed = false;
  stopSim();
  const v = $('#story-video'); v.pause(); v.classList.remove('on');
  updateBadge(); showScreen('home'); state.mode = 'home';
  $('#start-btn').disabled = false;
  setBgm(true);
});

/* ---------- 星宝跳出语音 → 自动开卡 ---------- */
let introToken = 0;
async function introThenOpen(idx) {
  const level = CONFIG.levels[idx];
  const token = ++introToken;
  state.mode = 'intro';
  showScreen('story-ui');
  $('#story-panel').classList.add('hidden');
  $('#resume-level-btn').classList.add('hidden');
  const pop = $('#xingbao-pop');
  $('#xingbao-bubble').textContent = level.intro;
  pop.classList.remove('hidden', 'pop-in'); void pop.offsetWidth; pop.classList.add('pop-in');
  keyBlip(1318.5);
  let skipped = false;
  const skip = () => { skipped = true; };
  pop.addEventListener('click', skip, { once: true });
  const spoken = speak(level.intro); // 播完自动开卡，超时兜底在 speak 内
  const t0 = Date.now();
  while (!skipped && Date.now() - t0 < 9000) {
    const done = await Promise.race([spoken.then(() => true), sleep(200).then(() => false)]);
    if (done) break;
  }
  pop.removeEventListener('click', skip);
  if (token !== introToken) return;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  openLevel(idx);
}

/* ---------- 剧情引擎：时间码触发 / QA 模拟时钟 ---------- */
const video = $('#story-video');
function checkTimeline(t) {
  // 台词朗读
  for (const line of CONFIG.lines) {
    if (!QA && t >= line.t && !state.spokenLines.has(line.t) && state.mode === 'story') {
      state.spokenLines.add(line.t);
      speak(line.text);
    }
  }
  // 关卡触发
  const idx = state.nextLevel;
  if (idx < 3 && t >= CONFIG.triggers[idx] && state.mode === 'story') {
    pauseStory();
    introThenOpen(idx);
  }
}
function pauseStory() {
  video.pause(); // 无条件停，防止关卡期间视频继续播/播完抢流程
  stopSim();
}
function resumeStory() {
  state.mode = 'story';
  showScreen('story-ui');
  $('#story-panel').classList.add('hidden');
  $('#resume-level-btn').classList.add('hidden');
  setBgm(false); // 放剧情 BGM 自动关（手动优先）
  if (state.videoOk) {
    video.play().catch(() => showVideoFallback('剧情小电影没能播放，我们直接闯关吧！'));
  } else if (QA) {
    startSim();
  } else {
    showVideoFallback('剧情小电影还在路上，我们先直接闯关吧！');
  }
}
function startSim() { // 仅 QA：无视频时模拟时钟推进
  stopSim(); state.simRunning = true;
  state.simTimer = setInterval(() => {
    if (state.mode !== 'story') return;
    state.simTime += 0.25;
    showSubtitle('QA 模拟剧情 · ' + state.simTime.toFixed(1) + 's');
    checkTimeline(state.simTime);
    if (state.simTime >= CONFIG.storyDuration && state.nextLevel >= 3) stopSim();
  }, 250);
}
function stopSim() {
  state.simRunning = false;
  if (state.simTimer) { clearInterval(state.simTimer); state.simTimer = null; }
}
video.addEventListener('timeupdate', () => {
  if (state.mode === 'story' && state.videoOk) checkTimeline(video.currentTime);
});
video.addEventListener('ended', () => {
  if (state.mode !== 'story') return; // 关卡/领取期间的 ended 不抢流程
  if (state.nextLevel < 3) { // 防误结束：还有关卡就进关，不直接结算
    introThenOpen(state.nextLevel);
  } else if (state.mode === 'story') {
    startFinale();
  }
});
video.addEventListener('error', () => {
  if (state.started && !state.videoOk && !QA) showVideoFallback('剧情小电影还在路上，我们先直接闯关吧！');
}, true);

function showVideoFallback(msg) {
  // 视频缺失/加载失败：温柔提示 + 直接闯关入口，不静默卡死
  state.videoFailed = true;
  pauseStory();
  showScreen('story-ui');
  $('#story-panel-text').textContent = msg;
  $('#story-panel').classList.remove('hidden');
  $('#retry-video-btn').classList.toggle('hidden', QA);
  setBgm(true);
  speak(msg);
}
$('#direct-btn').addEventListener('click', () => {
  keyBlip();
  state.flow = 'direct'; state.mode = 'direct';
  $('#story-panel').classList.add('hidden');
  introThenOpen(state.nextLevel);
});
$('#retry-video-btn').addEventListener('click', () => {
  keyBlip();
  state.videoFailed = false;
  $('#story-panel').classList.add('hidden');
  tryPlayStory();
});
function tryPlayStory() {
  state.flow = 'story'; state.mode = 'story';
  showScreen('story-ui');
  setBgm(false);
  video.classList.add('on');
  video.load(); // 点开始才加载（preload=none）
  const p = video.play();
  let settled = false;
  const fail = () => { if (!settled) { settled = true; state.videoOk = false; video.classList.remove('on'); showVideoFallback('剧情小电影还在路上，我们先直接闯关吧！'); } };
  if (p && p.catch) p.catch(fail);
  video.addEventListener('playing', () => { settled = true; state.videoOk = true; }, { once: true });
  setTimeout(() => { if (!settled && video.readyState < 2) fail(); }, 6000);
}

/* ---------- 开始：云雾拨开 + 防重复开始守卫 ---------- */
$('#start-btn').addEventListener('click', async () => {
  if (state.started) return; // 防重复开始
  state.started = true;
  $('#start-btn').disabled = true;
  ensureAudio(); keyBlip(1318.5);
  const clouds = $('#clouds');
  clouds.classList.remove('hidden', 'part'); void clouds.offsetWidth;
  clouds.classList.add('part');
  await sleep(620);
  showScreen('story-ui');
  if (QA && !state.videoOk) {
    // QA：先试视频，缺失则模拟时钟（不弹兜底打断质检流程）
    state.flow = 'story'; state.mode = 'story'; setBgm(false);
    video.load();
    video.play().then(() => { state.videoOk = true; video.classList.add('on'); })
      .catch(() => { state.videoOk = false; startSim(); });
    setTimeout(() => { if (!state.videoOk && state.mode === 'story' && !state.simRunning) startSim(); }, 2500);
  } else {
    tryPlayStory();
  }
  setTimeout(() => clouds.classList.add('hidden'), 1300);
});

/* ---------- 标注模式（&mark=1）：落标记写诉求、一键复制全部反馈 ---------- */
const marks = [];
let markActive = MARK;
function initMark() {
  if (!MARK) return;
  const bar = $('#mark-bar');
  bar.classList.remove('hidden');
  const toggle = $('#mark-toggle');
  const sync = () => {
    toggle.textContent = markActive ? '暂停标注' : '开始标注';
    $('#mark-count').textContent = '标注 ' + marks.length + ' 处';
  };
  sync();
  toggle.addEventListener('click', () => { markActive = !markActive; sync(); });
  $('#mark-clear').addEventListener('click', () => {
    marks.length = 0; $('#mark-pins').innerHTML = ''; sync();
  });
  $('#mark-copy').addEventListener('click', async () => {
    if (!marks.length) { toast('还没有标注，先点页面落标记吧'); return; }
    const text = '《小脚丫的月亮和星星》v1 标注反馈（共 ' + marks.length + ' 处）\n' +
      marks.map(m => `${m.n}. [${m.screen} · x${m.x}% y${m.y}%] ${m.text}`).join('\n');
    try { await navigator.clipboard.writeText(text); toast('全部反馈已复制'); }
    catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('全部反馈已复制'); }
      catch (e2) { toast('复制失败，请长按选择复制'); }
      ta.remove();
    }
  });
  document.addEventListener('click', e => {
    if (!markActive) return;
    if (e.target.closest('#mark-bar') || e.target.closest('.mark-pin')) return;
    e.preventDefault(); e.stopPropagation();
    const x = Math.round(e.clientX / innerWidth * 100);
    const y = Math.round(e.clientY / innerHeight * 100);
    const text = prompt('这里想怎么改？写下你的诉求：');
    if (!text) return;
    const screenName = state.levelOpen >= 0
      ? CONFIG.levels[state.levelOpen].tag + '·' + CONFIG.levels[state.levelOpen].title
      : ({ home: '首页', story: '剧情', claim: '领取碎片', finale: '终幕', congrats: '祝贺', settle: '结算' }[state.mode] || state.mode);
    const m = { n: marks.length + 1, x, y, text, screen: screenName };
    marks.push(m);
    const pin = document.createElement('div');
    pin.className = 'mark-pin'; pin.textContent = m.n;
    pin.style.left = x + '%'; pin.style.top = y + '%';
    pin.title = text;
    pin.addEventListener('click', () => toast(m.n + '. ' + text, 4200));
    $('#mark-pins').appendChild(pin);
    sync();
  }, true);
}

/* ---------- 初始化 ---------- */
state.flow = 'story';
updateBadge();
showScreen('home');
initMark();
if (QA) {
  const lv = parseInt(params.get('level') || '0', 10);
  if (lv >= 1 && lv <= 3) { // QA 深链：直达某关供质检截图（默认模式绝不启用）
    state.started = true; state.flow = 'direct';
    state.nextLevel = lv - 1; state.fragments = lv - 1; updateBadge();
    showScreen('story-ui');
    openLevel(lv - 1);
  }
}
