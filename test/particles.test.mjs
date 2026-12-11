import { createRequire } from 'node:module';
import { check, section, finish, evaluateBundle, BUNDLE } from './helpers.mjs';

const lib = evaluateBundle(BUNDLE, {}, createRequire(import.meta.url)).__internals;
function scene({ originalIsolation = '', failContext = false } = {}) {
  let dark = false, nextFrame = 0;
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
        return { setTransform(...args) { transforms.push(args); }, clearRect() {}, beginPath() {}, arc() {},
          fill() { fills.push(this.fillStyle); }, drawImage() {} };
      } };
    canvases.push(canvas);
    return canvas;
  } };
  const palettes = { light: { color: 'light', highlight: 'light-highlight', glow: 'light-glow' },
    dark: { color: 'dark', highlight: 'dark-highlight', glow: 'dark-glow' } };
  return { host, fills, tasks, transforms, win, canvas() { return canvases[0]; }, setDark(value) { dark = value; },
    runFrame(time) { const pending = [...frames.values()]; frames.clear(); for (const fn of pending) fn(time); },
    start(getDark) { return lib.playFloatingParticles(doc, win, () => ({ width: 300, height: 120, left: 0, top: 0 }), host, palettes, getDark); } };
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
finish();
