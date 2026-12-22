import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { UI_PRIMITIVES } from './helpers.mjs';
import { effectiveVisual, readSettings } from '../src/client/settings.js';

const savedDocument = globalThis.document, savedWindow = globalThis.window;
const savedActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
let suspended = true, attempted = 0, resolvePending, frameId = 0;
const pending = new Promise(resolve => { resolvePending = resolve; });
const frames = new Map(), tasks = [], colors = [];
const host = { nodeType:1, style:{}, children:[],
  insertBefore(canvas) { this.children.unshift(canvas); canvas.parentNode = this; },
  removeChild(canvas) { this.children.splice(this.children.indexOf(canvas), 1); canvas.parentNode = null; },
};
const rect = { left:0, top:0, right:300, bottom:120, width:300, height:120 };
const stage = { getBoundingClientRect:() => rect };
const seat = { getBoundingClientRect:() => rect, querySelector:() => null };
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.window = { devicePixelRatio:1,
  matchMedia:() => ({ matches:false, addEventListener() {}, removeEventListener() {} }),
  requestAnimationFrame(fn) { frames.set(++frameId, fn); return frameId; },
  cancelAnimationFrame(id) { frames.delete(id); },
  setTimeout(fn) { tasks.push(fn); return tasks.length; },
};
globalThis.document = { head:{}, body:{ getAttribute:() => null }, styleSheets:[], querySelectorAll:() => [],
  createElement:() => ({ style:{}, setAttribute() {}, getContext:() => ({
    setTransform() {}, beginPath() {}, arc() {}, fill() { colors.push(this.fillStyle); }, clearRect() {}, drawImage() {},
  }) }),
};

// 用官方基元桩模拟异步子控件，暂停真实预览的深色渲染。
const ui = { ...UI_PRIMITIVES, Button:React.forwardRef(({ variant, size, children, ...props }, ref) => {
  if (suspended && props.className === 'dts-preview__appearanceChoice' && props['aria-pressed'] &&
      React.Children.toArray(children).includes('appearance.dark')) { attempted++; throw pending; }
  return React.createElement('button', { ...props, ref }, children);
}) };
const output = await build({ entryPoints:['src/client/preview.js'], bundle:true, write:false,
  format:'cjs', platform:'node', logLevel:'silent', external:['react','react-dom','@deepseek-ai/dsh-client-ui-primitives'] });
const require = createRequire(import.meta.url), module = { exports:{} };
new Function('require', 'module', 'exports', output.outputFiles[0].text)(
  name => name === '@deepseek-ai/dsh-client-ui-primitives' ? ui : require(name), module, module.exports);
const { SliderPreview } = module.exports;
const visual = { ...effectiveVisual(readSettings()), composerParticlesOn:true };
const runFrame = time => { const pendingFrames = [...frames.values()]; frames.clear(); pendingFrames.forEach(fn => fn(time)); };
let tree;
try {
  TestRenderer.act(() => { tree = TestRenderer.create(React.createElement(React.Suspense,
    { fallback:React.createElement('span', null, 'loading') }, React.createElement(SliderPreview, { vc:visual, session:{} })),
  { unstable_isConcurrent:true, createNodeMock(node) {
    switch (node.props['data-dts-part']) {
      case 'preview-layers': return host;
      case 'preview-composer': return stage;
      case 'preview-seat': return seat;
      default: return null;
    }
  } }); });
  const canvas = host.children[0];
  assert.ok(canvas, '预览应创建粒子画布');
  runFrame(100);
  assert.equal(colors.length, 2, '首帧应生成亮色粒子');
  const lightColors = colors.slice();
  const choices = tree.root.findAll(node => node.type === 'button' && node.props.className === 'dts-preview__appearanceChoice');
  assert.equal(choices.length, 3);
  TestRenderer.act(() => React.startTransition(() => choices[1].props.onClick()));
  assert.ok(attempted > 0, '深色渲染应实际暂停');
  assert.equal(tree.root.findByProps({ 'data-dts-part':'preview' }).props['data-dts-appearance'], 'light');
  runFrame(200);
  assert.deepEqual(colors, lightColors, '未提交的深色渲染不能提前改变粒子颜色');
  assert.equal(host.children[0], canvas);
  suspended = false;
  await TestRenderer.act(async () => { resolvePending(); await pending; });
  assert.equal(tree.root.findByProps({ 'data-dts-part':'preview' }).props['data-dts-appearance'], 'dark');
  runFrame(300);
  assert.equal(colors.length, 4, '深色提交后应重新生成粒子色板');
  assert.notDeepEqual(colors.slice(2), lightColors);
  assert.equal(host.children[0], canvas, '外观变化不得重建粒子画布');
  TestRenderer.act(() => tree.unmount());
  for (const task of tasks) task();
  assert.equal(host.children.length, 0);
  assert.equal(frames.size, 0);
  console.log('preview: suspended appearance, committed particle color and cleanup passed');
} finally {
  if (savedDocument === undefined) delete globalThis.document; else globalThis.document = savedDocument;
  if (savedWindow === undefined) delete globalThis.window; else globalThis.window = savedWindow;
  if (savedActEnvironment === undefined) delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  else globalThis.IS_REACT_ACT_ENVIRONMENT = savedActEnvironment;
}
