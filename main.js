// ===== 配置区 =====
const CONFIG = {
  preBgUrl: './assets/bg_pre.jpg',  // 零点前背景
  bgm1Url: './assets/bgm1.mp3',
  bgm2Url: './assets/bgm2.mp3',     // A Sky Full of Stars

  recapPhotos: [
    './assets/recap/01.jpg',
    './assets/recap/02.jpg',
    './assets/recap/03.jpg',
    './assets/recap/04.jpg',
    './assets/recap/05.jpg',
    './assets/recap/06.jpg',
    './assets/recap/07.jpg'
  ],

  montageStart: 0,     // 0:00
  montageEnd: 48,      // 0:38
  fireworksAt: 49,     // 0:39 开始烟花

  // ✅ 上场用：固定到某一年元旦零点（本地时区）
  // 例如：2026-01-01 00:00:00
  getTarget: () => new Date(2026, 0, 1, 0, 0, 0),

  letterZh: `我想把 2026 的第一秒送给你。\n新的一年我们携手共进。\n爱你的铭浩❤️`,
  letterEn: `I want to give you the very first second of 2026.\nTogether towards a new chapter.\nYours truly, Minghao❤️`
};

// ===== DOM =====
const timeText = document.getElementById('timeText');
const targetText = document.getElementById('targetText');
const armBtn = document.getElementById('armBtn');
const tipText = document.getElementById('tipText');

const letter = document.getElementById('letter');
const letterText = document.getElementById('letterText');
const playBtn = document.getElementById('playBtn');

const slideshow = document.getElementById('slideshow');
const slideA = document.getElementById('slideA');
const slideB = document.getElementById('slideB');

const fireworksContainer = document.getElementById('fireworks');

// ===== State =====
const target = CONFIG.getTarget();
let audioUnlocked = false;
let stage = 'countdown'; // countdown | post
let fireworksStarted = false;

const bgm1 = new Audio(CONFIG.bgm1Url);
bgm1.loop = true;
bgm1.preload = 'auto';

const bgm2 = new Audio(CONFIG.bgm2Url);
bgm2.loop = false; // A Sky Full of Stars 不强制循环，你也可以改 true
bgm2.preload = 'auto';

let fireworks = null;

// ===== 背景（零点前固定一张）=====
document.documentElement.style.setProperty('--bg-url', `url("${CONFIG.preBgUrl}")`);
targetText.textContent = target.toLocaleString();

// ===== 文字：做成更好看的“卡片式情书” =====
function escapeHtml(s){
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
function renderLetterBlock(text, langClass){
  const lines = text.split('\n').map(s => s.trim()).filter(Boolean);
  if (!lines.length) return '';
  const bodyLines = lines.slice(0, -1);
  const signLine = lines[lines.length - 1];
  const bodyHtml = bodyLines.map(line => `<p>${escapeHtml(line)}</p>`).join('');
  const signHtml = `<p class="signature">${escapeHtml(signLine)}</p>`;
  return `<div class="lang ${langClass}">${bodyHtml}${signHtml}</div>`;
}
letterText.innerHTML = `
  ${renderLetterBlock(CONFIG.letterZh, 'zh')}
  <div class="divider" aria-hidden="true"></div>
  ${renderLetterBlock(CONFIG.letterEn, 'en')}
`;

// ===== 倒计时 =====
function pad2(n){ return String(n).padStart(2, '0'); }

function renderCountdown(){
  if (stage !== 'countdown') return;

  const now = new Date();
  const diff = target - now;

  if (diff <= 0) {
    enterPostStage();
    return;
  }

  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  timeText.textContent = `${days} 天 ${pad2(hours)}:${pad2(mins)}:${pad2(secs)}`;
  setTimeout(renderCountdown, 200);
}
renderCountdown();

// ===== 用户手势：解锁音频（Autoplay 限制必须靠它）+ 可选全屏 =====
async function primeAudio(a){
  try {
    const v = a.volume;
    a.volume = 0;
    await a.play();
    a.pause();
    a.currentTime = 0;
    a.volume = v;
    return true;
  } catch {
    return false;
  }
}

async function unlockAudio(){
  // 需要把 bgm1 和 bgm2 都“预热”一次，保证零点后切歌不翻车
  const ok1 = await primeAudio(bgm1);
  const ok2 = await primeAudio(bgm2);
  audioUnlocked = ok1 && ok2;
  return audioUnlocked;
}

async function tryFullscreen(){
  try { await document.documentElement.requestFullscreen(); } catch (_) {}
}

// Start 按钮：一键开启（开始播 bgm1）
armBtn.addEventListener('click', async () => {
  armBtn.disabled = true;
  armBtn.innerHTML = `<span class="zh">已开启 ✅</span><span class="sep"> / </span><span class="en">On ✅</span>`;

  await unlockAudio();
  await tryFullscreen();

  // 零点前音乐：bgm1 循环播放
  startPreMusic();
});

// 兜底音乐按钮（尽量不用，但留着更稳）
playBtn.addEventListener('click', async () => {
  try {
    if (stage === 'countdown') await bgm1.play();
    else await bgm2.play();
    playBtn.style.display = 'none';
  } catch {
    tipText.innerHTML = `<span class="zh">再试一次～</span><span class="sep"> / </span><span class="en">Try again~</span>`;
  }
});

function fadeVolume(audio, to, ms){
  const from = audio.volume;
  const t0 = performance.now();
  function step(t){
    const p = Math.min((t - t0) / ms, 1);
    audio.volume = from + (to - from) * p;
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

async function startPreMusic(){
  // 如果没解锁，可能播不起来，就显示🎵兜底
  try {
    bgm1.currentTime = 0;
    await bgm1.play();
    bgm1.volume = 1;
    tipText.innerHTML = `<span class="zh">倒计时进行中…</span><span class="sep"> / </span><span class="en">Counting down…</span>`;
  } catch {
    playBtn.style.display = 'inline-grid';
  }
}

// ===== 零点后：切换到 bgm2 + 蒙太奇 + 0:39 烟花 =====
function startFireworks(){
  if (fireworksStarted) return;
  fireworksStarted = true;
  document.body.classList.add('fireworks-on');

  fireworks = new Fireworks.default(fireworksContainer, {
    autoresize: true,
    opacity: 0.65,
    acceleration: 1.05,
    friction: 0.97,
    gravity: 1.5,
    particles: 70,
    traceLength: 3,
    traceSpeed: 10,
    explosion: 7,
    intensity: 35,
    flickering: 50,
    hue: { min: 0, max: 360 },
    delay: { min: 15, max: 30 },
    rocketsPoint: { min: 50, max: 50 }
  });
  fireworks.start();
}

// 预加载回顾照片（避免 0:00–0:38 卡顿）
CONFIG.recapPhotos.forEach(src => { const img = new Image(); img.src = src; });

// 用 bgm2.currentTime 驱动蒙太奇（更同步）
let activeLayer = 'A';
let currentIdx = -1;

function smoothstep(x){
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

function setLayer(imgEl, src, opacity){
  if (imgEl.src !== src) imgEl.src = src;
  imgEl.style.opacity = String(opacity);
  imgEl.style.transform = opacity > 0 ? 'scale(1.0)' : 'scale(1.02)';
}

function updateMontageByTime(t){
  const N = CONFIG.recapPhotos.length;
  const start = CONFIG.montageStart;
  const end = CONFIG.montageEnd;

  if (t < start || t > end) {
    document.body.classList.add('montage-off');
    document.body.classList.remove('montage-on');
    return;
  }

  document.body.classList.add('montage-on');
  document.body.classList.remove('montage-off');

  const duration = end - start;
  const slot = duration / N;
  const localT = t - start;

  const idx = Math.min(N - 1, Math.floor(localT / slot));
  const p = (localT - idx * slot) / slot; // 0..1 within a slot
  const nextIdx = Math.min(N - 1, idx + 1);

  // 在每张图的后 30% 做 cross-fade
  const fadeStart = 0.70;
  const alpha = smoothstep((p - fadeStart) / (1 - fadeStart)); // 0..1

  const srcCur = CONFIG.recapPhotos[idx];
  const srcNext = CONFIG.recapPhotos[nextIdx];

  // 更新图层 src（只在 idx 变化时换，避免每帧改 src）
  if (idx !== currentIdx) {
    currentIdx = idx;
    // 重置层
    slideA.style.opacity = '0';
    slideB.style.opacity = '0';
    activeLayer = 'A';
    slideA.src = srcCur;
    slideB.src = srcNext;
  }

  // A 显示当前，B 淡入下一张
  setLayer(slideA, srcCur, 1 - alpha);
  setLayer(slideB, srcNext, alpha);
}

// 用 rAF 跟随音频播放进度
function postSyncLoop(){
  if (stage !== 'post') return;

  const t = bgm2.currentTime;

  updateMontageByTime(t);

  if (t >= CONFIG.fireworksAt) startFireworks();

  requestAnimationFrame(postSyncLoop);
}

async function enterPostStage(){
  stage = 'post';
  document.body.classList.remove('stage-countdown');
  document.body.classList.add('stage-post');

  // 倒计时卡隐藏、文字显示由 CSS 控制
  letter.setAttribute('aria-hidden', 'false');

  // 音乐切换：bgm1 淡出 -> bgm2 从 0:00 播放并淡入
  try {
    if (!bgm1.paused) fadeVolume(bgm1, 0, 800);
    setTimeout(() => { bgm1.pause(); bgm1.currentTime = 0; bgm1.volume = 1; }, 850);
  } catch {}

  try {
    bgm2.currentTime = 0;
    bgm2.volume = 0;
    await bgm2.play();
    fadeVolume(bgm2, 1, 2200);
  } catch {
    // 播不了就显示🎵兜底
    playBtn.style.display = 'inline-grid';
  }

  // 开启蒙太奇（由 updateMontageByTime 控制关/开）
  document.body.classList.add('montage-on');
  requestAnimationFrame(postSyncLoop);
}

// 可选：后台暂停烟花
document.addEventListener('visibilitychange', () => {
  if (!fireworks) return;
  if (document.hidden) fireworks.stop(false);
  else fireworks.start();
});
