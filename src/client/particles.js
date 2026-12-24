import { clampNumber, clampParticleFps } from "./validation.js";
import { PARTICLE_FADE_MS, readBodyDark } from "./prologue.js";
import { particlePaletteFrom } from "./algorithms.js";

/* ════════ HS 漂浮粒子（floating-particles.tsx 原样移植）════════
   96 颗、半径 1px（仅 7 颗高亮 1.5px + 7px 辉光）、sin-hash 固定种子、
   五关键点分段轨迹（升浮 72–136px + 横漂 ±18px + 摆动 ±8px）、
   不透明度/缩放都走同一套通道插值；辉光离屏 sprite 只画一次。 */

/** ZCode 原值 30fps；主题 particlesFps 可热改，域与理由见 validation。 */
var PARTICLE_FPS_DEFAULT = 30;
// PARTICLE_FADE_MS（444ms）定义在 prologue：与 styles 的 .dts-canvas--particles
// 过渡时长同一常量（CSS 拼接引用），改一处亮暗两侧同步。
var PARTICLE_TEAR_MS = PARTICLE_FADE_MS + 16;   // 淡出完 + 一拍余量，之后才拆画布/释放宿主
var PARTICLE_COUNT = 96;
var PARTICLE_SPRITE_SIZE = 24;
var PARTICLE_RADIUS = 1;
var HIGHLIGHT_PARTICLE_RADIUS = 1.5;
var HIGHLIGHT_PARTICLE_BLUR = 7;
/** 高亮 index 按 seeded startLeft 选取（ZCode 原表），亮点横向覆盖约 8%–92%。 */
var HIGHLIGHT_PARTICLE_INDICES = [1, 22, 42, 56, 57, 74, 90];

/** ZCode seededUnit：sin-hash，同 index 同 salt 恒定（重渲染不重新随机）。 */
function seededUnit(index, salt) {
  var value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

var PARTICLES = Array.from({ length: PARTICLE_COUNT }, function (_, index) {
  var highlight = HIGHLIGHT_PARTICLE_INDICES.indexOf(index) >= 0;
  var rise = 72 + seededUnit(index, 3) * 64;
  var drift = seededUnit(index, 4) * 36 - 18;
  var sway = seededUnit(index, 5) * 16 - 8;
  var opacity = highlight ? 0.82 + seededUnit(index, 6) * 0.16 : 0.4 + seededUnit(index, 6) * 0.32;
  return {
    startTop: 94 + seededUnit(index, 1) * 6,
    startLeft: seededUnit(index, 2) * 100,
    cycleDuration: 6.4 + seededUnit(index, 7) * 4.8,
    phaseOffset: seededUnit(index, 8) * 2.6,
    highlight: highlight,
    // 五关键点通道值在构造期一次算好（帧循环零分配，不再造短命数组）
    xKeys: [0, sway * 0.35, -sway * 0.25, drift * 0.65 + sway * 0.2, drift],
    yKeys: [0, -rise * 0.38, -rise * 0.64, -rise * 0.82, -rise],
    opacityKeys: [0, opacity, opacity * 0.92, opacity * 0.7, 0],
  };
});

/** 缩放通道（全局常量，与每颗粒子无关）。 */
var PARTICLE_SCALE_KEYS = [0.55, 1.1, 1, 0.8, 0.4];

function lerpNumber(from, to, progress) { return from + (to - from) * progress; }

var PARTICLE_CHANNEL_TIMES = [0, 0.12, 0.38, 0.7, 1];

/** 五关键点通道插值（ZCode interpolateParticleChannel 原样）。
 *  通道表与各 values 数组恒长 5（构建期固定），索引无需兜底。 */
function interpolateParticleChannel(progress, values) {
  var nextIndex = -1;
  for (var i = 0; i < PARTICLE_CHANNEL_TIMES.length; i += 1) {
    if (PARTICLE_CHANNEL_TIMES[i] > progress) { nextIndex = i; break; }
  }
  var segment = clampNumber(nextIndex - 1, 0, PARTICLE_CHANNEL_TIMES.length - 2);
  var start = PARTICLE_CHANNEL_TIMES[segment];
  var end = PARTICLE_CHANNEL_TIMES[segment + 1];
  return lerpNumber(
    values[segment],
    values[segment + 1],
    (progress - start) / Math.max(end - start, Number.EPSILON),
  );
}

/** 辉光离屏 sprite 只画一次（ZCode：shadowBlur 逐帧软件栅格化太贵）。 */
function createParticleSprite(doc, color, glowColor, highlight, pixelRatio) {
  var sprite = doc.createElement("canvas");
  sprite.width = Math.ceil(PARTICLE_SPRITE_SIZE * pixelRatio);
  sprite.height = Math.ceil(PARTICLE_SPRITE_SIZE * pixelRatio);
  var ctx = sprite.getContext("2d", { alpha: true });
  if (!ctx) return sprite;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.fillStyle = color;
  if (highlight) {
    ctx.shadowBlur = HIGHLIGHT_PARTICLE_BLUR;
    ctx.shadowColor = glowColor ?? "transparent";
  }
  ctx.beginPath();
  ctx.arc(
    PARTICLE_SPRITE_SIZE / 2,
    PARTICLE_SPRITE_SIZE / 2,
    highlight ? HIGHLIGHT_PARTICLE_RADIUS : PARTICLE_RADIUS,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  return sprite;
}

// 同一宿主可能同时存在淡出旧画布与新画布；最后一层退出后才恢复原样式。
// 计数挂在宿主元素上（而非本模块闭包）：产物被双份加载时两副本共享同一 DOM 宿主，
// 闭包计数无法协调不同工厂，可能提前恢复对方仍在使用的隔离样式。
function acquireParticleHost(host) {
  var entry = host.__dtsParticleHosts;
  if (!entry) {
    entry = { count: 0, isolation: host.style.isolation || "" };
    host.__dtsParticleHosts = entry;
  }
  entry.count += 1;
  host.style.isolation = "isolate";
  return function () {
    entry.count -= 1;
    if (entry.count === 0) {
      host.__dtsParticleHosts = null;
      if (host.style.isolation === "isolate") host.style.isolation = entry.isolation;
    }
  };
}

/**
 * 在 composer 矩形里撒 ZCode 同款 96 颗粒子。返回 stop()。
 * 粒子从底部 94%–100% 处升起 72–136px，升完即淡出——只在输入框下缘流动，不糊满整框。
 */
function playFloatingParticles(io) {
  var doc = io.doc, win = io.win, getRect = io.getRect, host = io.host, palettes = io.palettes, getDark = io.getDark, getFps = io.getFps;
  if (!doc || !win) return function () {};
  var canvas = doc.createElement("canvas");
  // ZCode：粒子层 444ms 淡入淡出（highspeed-particle-layer），且在内容层之下。
  var inHost = !!(host && host.nodeType === 1 && typeof host.insertBefore === "function");
  canvas.className = inHost
    ? "dts-canvas dts-canvas--particles dts-canvas--layer dts-canvas--layer--deep"
    : "dts-canvas dts-canvas--particles";
  canvas.setAttribute("data-dts-part", "particles");
  var releaseHost = null;
  if (inHost) {
    try {
      releaseHost = acquireParticleHost(host);
      host.insertBefore(canvas, host.firstChild);
    } catch (error) { if (releaseHost) releaseHost(); return function () {}; }
  } else {
    try { doc.body.appendChild(canvas); } catch (error) { return function () {}; }
  }
  var ctx = null;
  try { ctx = canvas.getContext("2d", { alpha: true }); } catch (error) { /* 无画布上下文 */ }
  if (!ctx) {
    try { if (canvas.parentNode) canvas.parentNode.removeChild(canvas); } catch (error) { /* 忽略 */ }
    if (releaseHost) releaseHost();
    return function () {};
  }
  var raf = null;
  var stopped = false;
  var frameFps = clampParticleFps(typeof getFps === "function" ? getFps() : PARTICLE_FPS_DEFAULT, PARTICLE_FPS_DEFAULT);
  var frameInterval = 1000 / frameFps;
  var lastFrame = -frameInterval;
  var startAt = 0;
  var width = 0;
  var height = 0;
  var lastLeft = -1;
  var lastTop = -1;
  var sprite = null;
  var highlightSprite = null;
  var spriteDark = null;   // sprite 的烘制明暗（null = 未烘）
  var spriteScale = 0;     // sprite 的烘制 DPR
  // 宿主模式：尺寸由 ResizeObserver 缓存、可见性由 IntersectionObserver 把关，帧循环不读布局；
  // 不在视口就停表，回到视口再续。缺观察器（老内核）退回逐帧 getRect。
  var observed = inHost && typeof win.ResizeObserver === "function" && typeof win.IntersectionObserver === "function";
  var box = { width: 0, height: 0 };
  var visible = true;
  var sizeObserver = null;
  var viewObserver = null;
  if (observed) {
    try {
      sizeObserver = new win.ResizeObserver(function () {
        // 观察回调在布局之后、绘制之前触发，此时读布局不会强制同步重排
        var rect = host.getBoundingClientRect();
        box.width = rect.width;
        box.height = rect.height;
        if (box.width > 0 && box.height > 0 && visible && !stopped && raf === null) raf = win.requestAnimationFrame(frame);
      });
      sizeObserver.observe(host);
      viewObserver = new win.IntersectionObserver(function (entries) {
        visible = entries.length === 0 || entries[entries.length - 1].isIntersecting;
        if (visible && !stopped && raf === null) raf = win.requestAnimationFrame(frame);
      });
      viewObserver.observe(host);
    } catch (error) { observed = false; }
  }

  function cleanup() {
    if (stopped) return;
    stopped = true;
    if (sizeObserver) sizeObserver.disconnect();
    if (viewObserver) viewObserver.disconnect();
    if (raf !== null) {
      try { win.cancelAnimationFrame(raf); } catch (error) { /* 忽略 */ }
      raf = null;
    }
    // 淡出后再拆（ZCode：合成层只剩 opacity 过渡，不硬切）。
    try {
      canvas.style.opacity = "0";
    } catch (error) { /* 忽略 */ }
    (typeof win.setTimeout === "function" ? win.setTimeout : setTimeout)(function () {
      try { if (canvas.parentNode) canvas.parentNode.removeChild(canvas); } catch (error) { /* 忽略 */ }
      try { if (releaseHost) releaseHost(); } catch (error) { /* 忽略 */ }
    }, PARTICLE_TEAR_MS);
  }

  // 首帧前一拍把透明度挂上：append 时是 0（CSS 初值），下一帧 → 1，走 444ms 过渡。
  // 回调里的 stopped 守卫兜住「淡入还没跑就停了」的时序。
  try {
    win.requestAnimationFrame(function () {
      if (!stopped) { try { canvas.style.opacity = "1"; } catch (error) { /* 忽略 */ } }
    });
  } catch (error) { /* 忽略 */ }

  function resize(nextWidth, nextHeight) {
    nextWidth = Math.max(1, Math.round(nextWidth));
    nextHeight = Math.max(1, Math.round(nextHeight));
    var dark = false;
    try { dark = typeof getDark === "function" ? getDark() === true : readBodyDark(doc); } catch (error) { /* 默认亮色 */ }
    var scale = Math.min((typeof win.devicePixelRatio === "number" && win.devicePixelRatio) || 1, 2);
    var sizeChanged = nextWidth !== width || nextHeight !== height;
    // sprite 只依赖色板/明暗/DPR——尺寸变化（折行/缩放连续发生）只更新主画布，
    // 不重付 shadowBlur 软件栅格化（那正是预烘想省掉的事）。
    var bake = dark !== spriteDark || scale !== spriteScale;
    if (!sizeChanged && !bake) return;
    width = nextWidth;
    height = nextHeight;
    if (sizeChanged || scale !== spriteScale) {
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
    }
    if (bake) {
      spriteDark = dark;
      spriteScale = scale;
      // 缺省色板 = particlePaletteFrom(null) 的 ZCode 兜底紫（与有配置用户同一套派生）
      var palettes2 = palettes || particlePaletteFrom(null);
      var palette = dark ? palettes2.dark : palettes2.light;
      sprite = createParticleSprite(doc, palette.color, undefined, false, scale);
      highlightSprite = createParticleSprite(doc, palette.highlight, palette.glow, true, scale);
    }
  }

  // 减动态效由调用方把关（useFloatingParticles 统一判定），这里只管画。
  function frame(ts) {
    if (stopped) return;
    raf = null;
    if (!visible) return;   // 不在视口：停表，观察器回来再续
    // 帧率可配且可热改：只在变了时重算间隔
    if (typeof getFps === "function") {
      var fps = clampParticleFps(getFps(), PARTICLE_FPS_DEFAULT);
      if (fps !== frameFps) { frameFps = fps; frameInterval = 1000 / fps; }
    }
    // 节流先于布局读：被丢弃的帧不付 getBoundingClientRect 的钱；lastFrame 在
    // rect 判定前更新——composer 隐藏（rect 恒 null）期间同样受帧率预算约束，
    // 不退化为满帧率自旋。
    if (ts - lastFrame < frameInterval) { raf = win.requestAnimationFrame(frame); return; }
    lastFrame = ts;
    var rect = null;
    if (!observed) {
      rect = getRect();
      if (rect === null) { raf = win.requestAnimationFrame(frame); return; }
      box.width = rect.width;
      box.height = rect.height;
    }
    if (!(box.width > 0 && box.height > 0)) {
      // 宿主隐藏：观察器模式下停表（尺寸回来由观察器续上），退路模式照旧轮询
      if (!observed) raf = win.requestAnimationFrame(frame);
      return;
    }
    if (!startAt) startAt = ts;
    resize(box.width, box.height);
    if (!sprite || !highlightSprite) { raf = win.requestAnimationFrame(frame); return; }
    ctx.clearRect(0, 0, width, height);
    var elapsedSeconds = Math.max(0, (ts - startAt) / 1000);

    for (var i = 0; i < PARTICLES.length; i += 1) {
      var p = PARTICLES[i];
      var activeElapsed = elapsedSeconds - p.phaseOffset;
      var progress = (activeElapsed % p.cycleDuration) / p.cycleDuration;
      if (activeElapsed < 0) continue;
      var x = interpolateParticleChannel(progress, p.xKeys);
      var y = interpolateParticleChannel(progress, p.yKeys);
      var opacity = interpolateParticleChannel(progress, p.opacityKeys);
      var particleScale = interpolateParticleChannel(progress, PARTICLE_SCALE_KEYS);
      var draw = p.highlight ? highlightSprite : sprite;
      var spriteSize = PARTICLE_SPRITE_SIZE * particleScale;
      var particleX = (p.startLeft / 100) * width + x;
      var particleY = (p.startTop / 100) * height + y;
      ctx.globalAlpha = opacity;
      ctx.drawImage(draw, particleX - spriteSize / 2, particleY - spriteSize / 2, spriteSize, spriteSize);
    }
    ctx.globalAlpha = 1;
    if (!inHost) {
      // 固定回退定位：位置变了才写（避免每帧 CSSOM 写入）
      var leftPx = Math.round(rect.left);
      var topPx = Math.round(rect.top);
      if (lastLeft !== leftPx) { lastLeft = leftPx; canvas.style.left = leftPx + "px"; }
      if (lastTop !== topPx) { lastTop = topPx; canvas.style.top = topPx + "px"; }
    }
    raf = win.requestAnimationFrame(frame);
  }

  raf = win.requestAnimationFrame(frame);
  return cleanup;
}

export { playFloatingParticles };
