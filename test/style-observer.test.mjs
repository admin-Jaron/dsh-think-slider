import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { UI_PRIMITIVES } from './helpers.mjs';
import { observeHostStyles } from '../src/client/host-style-observer.js';

const originalSetTimeout = globalThis.setTimeout;
const originalClearTimeout = globalThis.clearTimeout;
const originalObserver = globalThis.MutationObserver;
const timers = new Map();
const created = [];
let timerId = 0;

class Observer {
  constructor(callback) { this.callback = callback; this.disconnected = false; created.push(this); }
  observe(head, options) { this.head = head; this.options = options; }
  disconnect() { this.disconnected = true; }
  mutate() { this.callback(); }
}

globalThis.setTimeout = (fn, delay) => { const id = ++timerId; timers.set(id, { fn, delay }); return id; };
globalThis.clearTimeout = id => timers.delete(id);
delete globalThis.MutationObserver;

function flush() {
  const pending = [...timers.values()];
  timers.clear();
  for (const task of pending) task.fn();
}

try {
  // 没有 document/head/MutationObserver 的宿主仍能完成首次样式读取。
  observeHostStyles(null, () => {})();
  observeHostStyles({}, () => {})();
  observeHostStyles({ head: {} }, () => {})();
  assert.equal(created.length, 0);

  const doc = { head: {}, defaultView: { MutationObserver: Observer } };
  const updates = [];
  const offA = observeHostStyles(doc, () => updates.push('a'));
  const offB = observeHostStyles(doc, () => updates.push('b'));
  assert.equal(created.length, 1, '同一文档应复用监听器');
  const observer = created[0];
  assert.equal(observer.head, doc.head);
  assert.deepEqual(observer.options, { childList: true, subtree: true, characterData: true });
  observer.mutate(); observer.mutate();
  assert.equal(timers.size, 1, '连续样式变化应合并');
  assert.equal([...timers.values()][0].delay, 150);
  assert.deepEqual(updates, []);
  flush();
  assert.deepEqual(updates, ['a', 'b']);

  // 某消费者卸载时其他消费者仍能收到待处理更新。
  observer.mutate();
  offA();
  offA();
  assert.equal(observer.disconnected, false);
  flush();
  assert.deepEqual(updates, ['a', 'b', 'b']);
  observer.mutate();
  offB();
  assert.equal(observer.disconnected, true);
  assert.equal(timers.size, 0, '最后一个消费者卸载时取消待处理更新');
  observer.mutate();
  assert.equal(timers.size, 0, '卸载后已排队的观察回调不得重建计时器');

  // 重新挂载和多文档各自有独立生命周期。
  const second = { head: {}, defaultView: { MutationObserver: Observer } };
  const sharedListener = () => updates.push('same');
  const offC = observeHostStyles(doc, sharedListener);
  const offD = observeHostStyles(doc, sharedListener);
  const offOther = observeHostStyles(second, () => updates.push('other'));
  assert.equal(created.length, 3);
  assert.notEqual(created[1], observer);
  created[1].mutate(); created[2].mutate(); flush();
  assert.deepEqual(updates.slice(-3), ['same', 'same', 'other']);
  offC();
  created[1].mutate(); flush();
  assert.equal(updates.at(-1), 'same', '同一个回调的不同订阅应独立释放');
  offD();
  assert.equal(created[1].disconnected, true);
  assert.equal(created[2].disconnected, false);
  offOther();
  assert.equal(created[2].disconnected, true);

  // 单个消费者的异常不应阻止另一消费者刷新。
  let otherCalled = false;
  const offError = observeHostStyles(doc, () => { throw new Error('test listener'); });
  const offHealthy = observeHostStyles(doc, () => { otherCalled = true; });
  created[3].mutate();
  assert.throws(flush, /test listener/);
  assert.equal(otherCalled, true);
  offError(); offHealthy();
  assert.equal(created[3].disconnected, true);
  console.log('host style observer: sharing, debounce, document isolation and cleanup passed');
} finally {
  globalThis.setTimeout = originalSetTimeout;
  globalThis.clearTimeout = originalClearTimeout;
  if (originalObserver === undefined) delete globalThis.MutationObserver;
  else globalThis.MutationObserver = originalObserver;
}

// 实际设置页同时挂载排序控件与预览，检查它们确实接到了同一监听器。
{
  const output = await build({ entryPoints: ['src/client/settings-card.js'], bundle: true, write: false,
    format: 'cjs', platform: 'node', logLevel: 'silent',
    external: ['react', 'react-dom', '@deepseek-ai/dsh-client-ui-primitives'] });
  const require = createRequire(import.meta.url);
  const module = { exports: {} };
  new Function('require', 'module', 'exports', output.outputFiles[0].text)(
    name => name === '@deepseek-ai/dsh-client-ui-primitives' ? UI_PRIMITIVES : require(name), module, module.exports);

  const savedDocument = globalThis.document, savedWindow = globalThis.window;
  const mountedObservers = [];
  class MountedObserver {
    constructor(callback) { this.callback = callback; this.disconnected = false; mountedObservers.push(this); }
    observe() {}
    disconnect() { this.disconnected = true; }
  }
  const head = {};
  globalThis.document = { head, body: { appendChild() {} }, defaultView: { MutationObserver: MountedObserver },
    styleSheets: [], querySelectorAll: () => [],
    createElement: () => ({ style: {}, setAttribute() {}, getContext: () => null }) };
  globalThis.window = { addEventListener() {}, removeEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) };
  let tree;
  try {
    TestRenderer.act(() => { tree = TestRenderer.create(React.createElement(module.exports.PluginSettingsCard)); });
    assert.equal(mountedObservers.length, 1, '设置和预览应共享一个 head 监听器');
    TestRenderer.act(() => tree.unmount());
    assert.equal(mountedObservers[0].disconnected, true, '卸载设置页后应断开监听');
    console.log('settings page: shared style observer and unmount passed');
  } finally {
    if (savedDocument === undefined) delete globalThis.document; else globalThis.document = savedDocument;
    if (savedWindow === undefined) delete globalThis.window; else globalThis.window = savedWindow;
  }
}
