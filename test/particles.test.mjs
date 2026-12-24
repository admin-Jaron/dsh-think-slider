import { createRequire } from 'node:module';
import { check, section, finish, evaluateBundle, BUNDLE } from './helpers.mjs';

const lib = evaluateBundle(BUNDLE, {}, createRequire(import.meta.url)).__internals;
function scene({ originalIsolation = '', failContext = false } = {}) {
  let dark = false, nextFrame = 0;
  let clears = 0;
  const frames = new Map(), fills = [], tasks = [], transforms = [];
  const canvases = [];
  const win = { devicePixelRatio: 1,
    requestAnimationFrame(fn) { frames.set(++nextFrame, fn); return nextFrame; },
    cancelAnimationFrame(id) { frames.delete(id); },
    setTimeout(fn) { tasks.push(fn); return tasks.length; } };
  const host = { nodeType: 1, style: { isolation: originalIsolation }, children: [],
    insertBefore(canvas) { this.children.unshift(canvas); canvas.parentNode = this; },
    removeChild(canvas) { this.children.splice(this.children.indexOf(canvas), 1); canvas.parentNode = null; } };
  const doc = { body: { getAttribute: () => dark ? '1' : null }, createElement() {
    const canvas = { style: {}, setAttribute() {}, parentNode: null,
      getContext() {
        if (failContext) return null;
        return { setTransform(...args) { transforms.push(args); }, clearRect() { clears += 1; }, beginPath() {}, arc() {},
          fill() { fills.push(this.fillStyle); }, drawImage() {} };
      } };
    canvases.push(canvas);
    return canvas;
  } };
  const palettes = { light: { color: 'light', highlight: 'light-highlight', glow: 'light-glow' },
    dark: { color: 'dark', highlight: 'dark-highlight', glow: 'dark-glow' } };
  return { host, fills, tasks, transforms, win, frames, doc, palettes, canvas() { return canvases[0]; }, setDark(value) { dark = value; },
    get clears() { return clears; },
    runFrame(time) { const pending = [...frames.values()]; frames.clear(); for (const fn of pending) fn(time); },
    start(getDark) { return lib.playFloatingParticles({ doc, win, getRect: () => ({ width: 300, height: 120, left: 0, top: 0 }), host, palettes, getDark }); } };
}
section('粒子主题和资源归属');
{
  const s = scene();
  const stop = s.start();
  s.runFrame(100);
  const first = s.canvas();
  s.win.devicePixelRatio = 2;
  s.runFrame(200);
  check('DPR 变化时同步重设主画布分辨率与变换', first.width === 600 && first.height === 240 && s.transforms.at(-1)[0] === 2);
  stop(); s.tasks.shift()();
}
{
  const s = scene();
  const stop = s.start(() => true);
  s.runFrame(100);
  check('预览指定暗色时粒子使用暗色色板，不依赖页面主题', s.fills.includes('dark') && !s.fills.includes('light'));
  stop(); s.tasks.shift()();
}
{
  const s = scene();
  const stop = s.start();
  s.runFrame(100);
  check('首次绘制使用亮色调色板', s.fills.includes('light') && s.fills.includes('light-highlight'));
  const count = s.fills.length;
  s.setDark(true); s.runFrame(200);
  check('尺寸不变时切暗色也重建粒子颜色', s.fills.slice(count).includes('dark') && s.fills.slice(count).includes('dark-highlight'));
  const darkCount = s.fills.length;
  s.setDark(false); s.runFrame(300);
  check('切回亮色再次更新颜色', s.fills.slice(darkCount).includes('light'));
  stop(); s.tasks.shift()();
}
{
  const s = scene({ originalIsolation: 'auto' });
  const first = s.start(); first();
  const second = s.start();
  s.tasks.shift()();
  check('旧粒子淡出结束不会解除新粒子的隔离', s.host.style.isolation === 'isolate' && s.host.children.length === 1);
  second(); second();
  check('重复停止不会重复安排清理', s.tasks.length === 1);
  s.tasks.shift()();
  check('最后一层退出后恢复宿主原值', s.host.style.isolation === 'auto' && s.host.children.length === 0);
}
{
  const s = scene({ originalIsolation: 'auto', failContext: true });
  s.start();
  check('画布上下文不可用时立即恢复宿主样式', s.host.style.isolation === 'auto' && s.host.children.length === 0);
}
{
  const s = scene({ originalIsolation: 'auto' });
  const stop = s.start(); stop();
  s.host.style.isolation = 'initial';
  s.runFrame(100);
  check('停止后不会执行延迟淡入', s.host.children[0].style.opacity === '0');
  s.tasks.shift()();
  check('清理时保留宿主后来修改的样式', s.host.style.isolation === 'initial');
}
{
  const s = scene();
  let rectCalls = 0, hostRect = { width: 300, height: 120, left: 0, top: 0 };
  s.host.getBoundingClientRect = () => hostRect;
  const size = {}, view = {};
  s.win.ResizeObserver = class { constructor(cb) { this.cb = cb; size.observer = this; } observe() {} disconnect() { this.disconnected = true; } };
  s.win.IntersectionObserver = class { constructor(cb) { this.cb = cb; view.observer = this; } observe() {} disconnect() { this.disconnected = true; } };
  const stop = lib.playFloatingParticles({ doc: s.doc, win: s.win, getRect: () => { rectCalls += 1; return hostRect; }, host: s.host, palettes: s.palettes });
  s.runFrame(100);
  check('观察器就位前不读布局、不定尺寸', rectCalls === 0 && s.canvas().width === undefined && s.fills.length === 0);
  size.observer.cb();
  s.runFrame(200);
  check('尺寸来自 ResizeObserver 缓存，帧循环不调 getRect', rectCalls === 0 && s.canvas().width === 300 && s.fills.length > 0);
  hostRect = { width: 150, height: 60, left: 0, top: 0 };
  size.observer.cb();
  s.runFrame(300);
  check('宿主尺寸变化经观察器缓存后下一帧生效', s.canvas().width === 150 && s.canvas().height === 60);
  view.observer.cb([{ isIntersecting: false }]);
  s.runFrame(400);
  check('不在视口：当前帧后停表，不再排帧', s.frames.size === 0);
  view.observer.cb([{ isIntersecting: true }]);
  hostRect = { width: 0, height: 0, left: 0, top: 0 };
  size.observer.cb();
  s.runFrame(450);
  check('宿主隐藏：停表不空转，尺寸恢复后由观察器续上', s.frames.size === 0 &&
    (hostRect = { width: 300, height: 120, left: 0, top: 0 }, size.observer.cb(), s.frames.size === 1));
  view.observer.cb([{ isIntersecting: false }]);
  s.runFrame(500);
  view.observer.cb([{ isIntersecting: true }]);
  check('回到视口：重新排帧', s.frames.size === 1);
  stop();
  check('停止时断开两个观察器', size.observer.disconnected === true && view.observer.disconnected === true);
  s.tasks.shift()();
}
{
  const run = (s, getFps) => { const stop = lib.playFloatingParticles({ doc: s.doc, win: s.win, getRect: () => ({ width: 300, height: 120 }), host: s.host, palettes: s.palettes, getFps });
    for (const t of [0, 50, 100, 150, 200]) s.runFrame(t); stop(); return s.clears; };
  check('帧率缺省 30（ZCode 原值）：50ms 间隔的帧每帧都画', run(scene()) === 5);
  check('帧率 10：100ms 间隔才画一帧', run(scene(), () => 10) === 3);
  check('帧率非法值回落 30', run(scene(), () => 'x') === 5 && run(scene(), () => 0) === 5);
  const s = scene(); let fps = 30;
  const stop = lib.playFloatingParticles({ doc: s.doc, win: s.win, getRect: () => ({ width: 300, height: 120 }), host: s.host, palettes: s.palettes, getFps: () => fps });
  s.runFrame(0); s.runFrame(50); s.runFrame(100);
  fps = 10; s.runFrame(150); s.runFrame(199); s.runFrame(300);
  stop();
  check('帧率热改：改后下一帧起按新间隔（0/50/100 画，150/199 丢，300 画）', s.clears === 4);
}
section('无宿主时的固定定位回退');
{
  const s = scene();
  const body = s.doc.body; body.children = [];
  body.appendChild = c => { body.children.push(c); c.parentNode = body; };
  body.removeChild = c => { const at = body.children.indexOf(c); if (at >= 0) body.children.splice(at, 1); c.parentNode = null; };
  let rect = { width: 300, height: 120, left: 10.4, top: 20.6 };
  const stop = lib.playFloatingParticles({ doc: s.doc, win: s.win, host: null, palettes: s.palettes, getRect: () => rect });
  const canvas = body.children[0];
  check('无宿主时画布挂到 body 且不带宿主隔离类', !!canvas && canvas.parentNode === body && !canvas.className.includes('--layer'));
  let writes = 0;
  canvas.style = new Proxy(canvas.style, { set(target, key, value) { if (key === 'left' || key === 'top') writes += 1; target[key] = value; return true; } });
  const run = times => { for (const t of times) s.runFrame(t); };
  run([0, 50, 100, 150]);
  check('固定定位写入圆整后的 left/top', canvas.style.left === '10px' && canvas.style.top === '21px' && writes === 2);
  run([200, 250]);
  check('位置不变时不重写 CSSOM', writes === 2);
  rect = { width: 300, height: 120, left: 40, top: 55 };
  run([300, 350]);
  check('位置变化后更新', canvas.style.left === '40px' && canvas.style.top === '55px' && writes === 4);
  stop();
  check('停止后先淡出，拆画布留到淡出结束', canvas.style.opacity === '0' && body.children.length === 1);
  s.tasks.shift()();
  check('淡出后从 body 移除画布', body.children.length === 0);
}
finish();
