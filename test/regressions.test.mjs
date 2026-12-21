import { check, section, finish, makeEl, makeSpan } from './helpers.mjs';
import { createMenuBridge } from '../src/client/bridge.js';
import { createDirectoryAccess } from '../src/client/directory.js';
import { mixColor, menuEffortTextColor, seatVisualModel } from '../src/client/algorithms.js';

section('模型名与档位名重合');
function seatWorld({ modelName = 'High', effortName = 'Low' } = {}) {
  const composer = makeEl('div'); composer.setAttribute('data-composer-card', '');
  const anchor = makeEl('span'); composer.appendChild(anchor);
  const seat = makeEl('button'); seat.setAttribute('aria-haspopup', 'menu'); composer.appendChild(seat);
  const model = makeSpan(modelName); model.closest = () => seat; seat.appendChild(model);
  const effort = effortName === null ? null : makeSpan(effortName);
  if (effort) { effort.closest = () => seat; seat.appendChild(effort); }
  composer.querySelectorAll = selector => selector.includes('aria-haspopup') ? [seat] : [];
  const bridge = createMenuBridge({
    doc: { createElement: makeEl, documentElement: { contains: () => true } },
    win: { setInterval: () => 1, clearInterval() {} },
    anchor: () => anchor, active: () => false, onChange() {}, seatLabels: () => ['Low', 'High', 'Max'],
  });
  bridge.start();
  bridge.setSeatThink({ visible: true, meter: true, pct: 50, on: true, border: false, glow: false, color: '#123456', textColor: 'red' });
  return { bridge, seat, model, effort };
}
{
  const w = seatWorld();
  w.bridge.setDraftText('Max');
  check('重名时竖条、文字颜色和拖动预览只作用于档位', w.model.textContent === 'High' && !w.model.style.color &&
    w.effort.textContent === 'Max' && w.effort.style.color === 'red' && w.seat.children[1].className === 'dts-seat');
  w.bridge.clearDraftText();
  check('取消拖动恢复档位而不改模型名', w.effort.textContent === 'Low' && w.model.textContent === 'High');
  w.bridge.dispose();
}
{
  const w = seatWorld({ effortName: null });
  w.bridge.setDraftText('Max');
  check('没有档位文字时不把重名模型当作档位', w.model.textContent === 'High' && !w.model.style.color && w.seat.children.length === 1);
  w.bridge.dispose();
}

section('颜色插值空间');
{
  const from = '#ff0000', to = '#00ff00';
  const srgb = mixColor(0.5, from, to, 'srgb');
  const lab = mixColor(0.5, from, to, 'oklab');
  const lch = mixColor(0.5, from, to, 'oklch');
  check('sRGB、OKLab 与 OKLCH 使用对应色彩空间', srgb === 'rgb(128, 128, 0)' &&
    lab.includes('in oklab') && lch.includes('in oklch shorter hue'));
  check('端点与相同颜色稳定', mixColor(0, from, to, 'oklab') === 'rgb(255, 0, 0)' &&
    mixColor(1, from, to, 'oklch') === 'rgb(0, 255, 0)' && mixColor(0.5, from, from, 'oklab') === 'rgb(255, 0, 0)');
  const visual = { menuTextColor: true, menuTextMode: 'follow', seatTextMode: 'follow', seatTextColor: true,
    effortFrom: from, effortTo: to, effortMode: 'gradient', effortSpace: 'oklab', sliderGradientFollow: true };
  const display = { filled: true, fraction: 0.5, meterPct: 50 };
  check('菜单和模型按钮文字使用同一采样色', menuEffortTextColor(visual, display) === lab && seatVisualModel(visual, display).textColor === lab);
}

section('目录绑定切换');
{
  const tasks = new Map(), dirListeners = new Set(); let timerId = 0, disposed = 0, notifications = 0;
  const timers = { set(fn) { tasks.set(++timerId, fn); return timerId; }, clear(id) { tasks.delete(id); } };
  const makeDir = model => ({ store: { getSnapshot: () => ({ current: { provider: 'p', model } }),
    subscribe(fn) { dirListeners.add(fn); return () => { disposed++; dirListeners.delete(fn); }; } }, load() {} });
  const a = makeDir('a'), b = makeDir('b'); let current = a;
  const access = createDirectoryAccess({ modelDirectories: { directoryFor: () => current } }, 's', timers);
  access.subscribe(() => notifications++);
  current = null; access.directory();
  check('重新解析发现旧绑定已释放后清空快照并退避', tasks.size === 1 && disposed === 1 &&
    dirListeners.size === 0 && access.getSnapshot().current === null);
  current = b; access.directory();
  check('重新解析后切到新目录并取消重试', access.getSnapshot().current.model === 'b' && tasks.size === 0 && notifications === 2 && dirListeners.size === 1);
  access.dispose();
  check('卸载时释放目录监听', dirListeners.size === 0 && disposed === 2 && tasks.size === 0);
}

finish();
