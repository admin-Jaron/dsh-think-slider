import React from 'react';
import TestRenderer from 'react-test-renderer';
import { bindOfficialLocale } from './official-locale.js';
import { check, section, finish, evaluateBundle, BUNDLE, makeEl, makeSpan, makeSnapshot, makeRequireShim } from './helpers.mjs';

function matchesInputLabel(node, label) {
  const hex = label.endsWith(' HEX');
  return node.props['aria-label'] === (hex ? label.slice(0, -4) : label) && (!hex || node.props.type === 'text');
}

// navigator 已在 helpers 钉成无语言；DOM 桩（makeEl/makeSpan）与 bundle.test 共享同一份。

/** 拖拽窗口兜底监听集（多处「结束后监听已清空」断言共用同一契约）。 */
const WINDOW_POINTER_EVENTS = ['pointermove', 'pointerup', 'pointercancel'];
const pointerListenersCleared = (listeners) => WINDOW_POINTER_EVENTS.every((k) => !listeners.get(k)?.size);
const segment = (root, label, choice) => root.findByProps({ role: 'group', 'aria-label': label }).findAllByType('button').find(node => node.children.includes(choice));

function setup({ captureFails = false, initial = 'high', defaultEffort, provider = 'p', settings = null, levels: configuredLevels = null, particles = false, reduced = false, selectResult = null } = {}) {
  const listeners = new Map(), frames = new Map(), cleanupTasks = [];
  let scanTask = null, frameId = 0;
  const motionListeners = new Set();
  const motion = { matches: reduced,
    addEventListener(type, fn) { if (type === 'change') motionListeners.add(fn); },
    removeEventListener(type, fn) { if (type === 'change') motionListeners.delete(fn); },
  };
  const win = {
    matchMedia: () => motion,
    setInterval(fn) { scanTask = fn; return 1; }, clearInterval() { scanTask = null; },
    requestAnimationFrame(fn) { frames.set(++frameId, fn); return frameId; }, cancelAnimationFrame(id) { frames.delete(id); },
    setTimeout(fn) { cleanupTasks.push(fn); return cleanupTasks.length; },
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
    dispatchEvent(event) { this.dispatch(event.type, event); return true; },
    dispatch(type, event) { for (const fn of [...(listeners.get(type) || [])]) fn(event); },
  };
  const composer = makeEl('div'); composer.setAttribute('data-composer-card', '1');
  composer.getBoundingClientRect = () => ({ width: 300, height: 120, left: 0, top: 0 });
  const anchor = makeEl('span'); anchor.parentNode = composer;
  const seat = makeEl('button'); seat.setAttribute('aria-controls', 'menu-1');
  composer.querySelectorAll = selector => selector.includes('aria-haspopup') ? [seat] : [];
  const labelFor = id => ({ off: 'Off', low: 'Low', high: 'High', max: 'Max' }[id] || 'Default');
  const seatModel = makeSpan('Model');
  const seatValue = makeSpan(labelFor(initial ?? defaultEffort)); seatValue.closest = () => seat;
  seat.appendChild(seatModel); seat.appendChild(seatValue);
  seat.querySelectorAll = selector => selector === 'span' ? seat.children.filter(node => node.tagName === 'SPAN') : [];
  const row = makeEl('button');
  row.isConnected = true;
  const rowLabel = makeSpan('推理等级');
  const rowValue = makeSpan(labelFor(initial ?? defaultEffort));
  row.appendChild(rowLabel); row.appendChild(rowValue);
  row.querySelectorAll = selector => selector === 'span' ? [rowLabel, rowValue] : [];
  const menu = makeEl('div'); menu.querySelectorAll = () => [row];
  const head = makeEl('head');
  const doc = { body: makeEl('body'), head, documentElement: { contains: () => true },
    getElementById: id => id === 'menu-1' ? menu : head.children.find(node => node.id === id) || null, createElement(tag) {
      const el = makeEl(tag);
      if (tag === 'canvas') el.getContext = () => particles ? ({ setTransform() {}, clearRect() {}, beginPath() {}, arc() {}, fill() {}, drawImage() {} }) : null;
      return el;
    } };
  const requireShim = makeRequireShim({ createPortal: children => children });
  delete globalThis.document;
  const lib = bindOfficialLocale(evaluateBundle(BUNDLE, win, requireShim)).__internals;
  if (settings) lib.writeSettings(settings);
  globalThis.document = doc;
  globalThis.window = win;
  const levels = configuredLevels || [{ id: 'off', name: 'Off' }, { id: 'low', name: 'Low' }, { id: 'high', name: 'High' }, { id: 'max', name: 'Max' }];
  let snapshot = { ...makeSnapshot({ provider, model: 'm', effort: initial, defaultEffort, levels }), retainedEffort: labelFor(initial ?? defaultEffort) };
  const calls = [];
  const storeListeners = new Set();
  const directory = { store: { getSnapshot: () => snapshot, subscribe: listener => { storeListeners.add(listener); return () => storeListeners.delete(listener); } },
    load: () => Promise.resolve(), select: value => { calls.push(value); return selectResult || new Promise(() => {}); } };
  const ctx = { modelDirectories: { directoryFor: () => directory } };
  const target = { getBoundingClientRect: () => ({ left: 0, width: 300 }),
    setPointerCapture() { if (captureFails) throw new Error('capture failed'); }, releasePointerCapture() {} };
  let renderer;
  TestRenderer.act(() => {
    renderer = TestRenderer.create(React.createElement(lib.HighSpeedPanel, { sessionId: 's', __ctx: ctx }), {
      createNodeMock: node => {
        if (node.props['data-dts-part'] === 'anchor') return anchor;
        return null;
      },
    });
  });
  const range = () => renderer.root.findByProps({ 'data-dts-part': 'range' });
  const slider = () => renderer.root.findByProps({ 'data-dts-part': 'slider' });
  const fill = () => renderer.root.findByProps({ 'data-dts-part': 'fill' });
  const event = (clientX, pointerId = 1) => ({ currentTarget: target, clientX, pointerId, button: 0,
    stopPropagation() {}, preventDefault() {} });
  return { lib, renderer, range, slider, fill, event, calls, target, win, listeners, row, rowValue, seatValue, seat, composer, doc, anchor,
    scan() { if (scanTask) scanTask(); },
    finishParticleCleanup() { for (const fn of cleanupTasks.splice(0)) fn(); },
    setPending(value) { snapshot = { ...snapshot, pending: value }; for (const listener of storeListeners) listener(); },
    setReducedMotion(value) { motion.matches = value; for (const fn of [...motionListeners]) fn(motion); },
    motionListenerCount() { return motionListeners.size; },
    changeModel(provider, model, effort, nextLevels = levels) {
      snapshot = makeSnapshot({ provider, model, effort, levels: nextLevels });
      for (const listener of storeListeners) listener();
    },
    seatMeter() { return seat.children.find(node => node.className === 'dts-seat') || null; },
    seatFill() { return this.seatMeter()?.lastChild?.firstChild || null; },
    close() { TestRenderer.act(() => renderer.unmount()); delete globalThis.document; delete globalThis.window; } };
}

section('模型目录与官方菜单一致');
{
  const s = setup({ initial: 'default', levels: [
    { id: 'default', name: 'Default' }, { id: 'off', name: 'Off' },
    { id: 'low', name: 'Low' }, { id: 'high', name: 'High' },
  ] });
  check('目录有 Default 时滑杆只显示真实档位，并以 Off 外观展示默认态',
    s.range().props.max === 2 && s.range().props.value === 0 &&
    s.range().props['aria-valuetext'] === '默认档位' && s.fill().props.style.width === '0px' && s.calls.length === 0);
  TestRenderer.act(() => { s.range().props.onPointerDown(s.event(14)); s.range().props.onPointerUp(s.event(14)); });
  check('从 Default 点击 Off 才明确提交 Off', s.calls.length === 1 && s.calls[0].reasoningEffort === 'off');
  s.close();
}
{
  const s = setup({ initial: null, defaultEffort: 'high' });
  check('模型声明 High 为默认档时，滑杆和宿主都显示 High', s.range().props.value === 2 && s.range().props['aria-valuetext'] === 'High' && s.seatValue.textContent === 'High' && s.calls.length === 0);
  TestRenderer.act(() => { s.range().props.onPointerDown(s.event(195)); s.range().props.onPointerUp(s.event(195)); });
  check('再次选择生效的默认档不会发送请求', s.calls.length === 0);
  s.close();
}
{
  const s = setup({ provider: 'deepseek-account', initial: 'high', defaultEffort: 'high' });
  check('DeepSeek 默认非 Off 时滑杆不提供 Off', s.range().props.max === 2 && s.range().props.value === 1);
  TestRenderer.act(() => { s.range().props.onPointerDown(s.event(14)); s.range().props.onPointerUp(s.event(14)); });
  check('DeepSeek 滑杆最低档提交 Low', s.calls.length === 1 && s.calls[0].reasoningEffort === 'low');
  s.close();
}
{
  const s = setup({ provider: 'deepseek-account', initial: 'off', defaultEffort: 'high' });
  check('已选 Off 被官方隐藏时仍显示 Off 和关闭态', s.range().props.max === 2 && s.range().props['aria-valuetext'] === 'Off' && s.fill().props.style.width === '0px' && s.seatValue.textContent === 'Off');
  TestRenderer.act(() => { s.range().props.onPointerDown(s.event(14)); s.range().props.onPointerUp(s.event(14)); });
  check('从隐藏的 Off 切换时只提交官方允许的 Low', s.calls.length === 1 && s.calls[0].reasoningEffort === 'low');
  s.close();
}
section('其他入口的模型切换');
{
  const s = setup();
  TestRenderer.act(() => s.setPending({ provider: 'p', model: 'm', reasoningEffort: 'low' }));
  check('官方目录有待完成切换时禁用滑杆', s.range().props['aria-disabled'] === 'true');
  TestRenderer.act(() => {
    s.range().props.onPointerDown(s.event(286));
    s.range().props.onKeyUp({ key: 'ArrowRight', currentTarget: { value: 3 } });
  });
  check('禁用时拖动和键盘释放均不提交', s.calls.length === 0);
  TestRenderer.act(() => s.setPending(null));
  check('官方切换结束后恢复操作', s.range().props['aria-disabled'] === undefined);
  s.close();
}
{
  const s = setup();
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  TestRenderer.act(() => s.setPending({ provider: 'p', model: 'm', reasoningEffort: 'low' }));
  TestRenderer.act(() => s.range().props.onPointerUp(s.event(14)));
  check('拖动期间其他入口开始切换时松手不提交', s.calls.length === 0);
  s.close();
}
section('拖动时容器消失');
{
  const s = setup({ captureFails: true });
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(286)));
  check('容器消失前显示拖动草稿', s.rowValue.textContent === 'Max' && s.seatValue.textContent === 'Max');
  TestRenderer.act(() => s.lib.writeSettings({ sliderOn: false }));
  check('关闭滑杆立即取消拖动并恢复文字', s.calls.length === 0 && pointerListenersCleared(s.listeners) &&
    s.rowValue.textContent === 'High' && s.seatValue.textContent === 'High');
  TestRenderer.act(() => s.win.dispatch('pointerup', s.event(286)));
  check('容器关闭后的松手不会提交', s.calls.length === 0);
  TestRenderer.act(() => s.lib.writeSettings({ sliderOn: true }));
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(286)));
  check('重新开启后相同落点仍可预览', s.range().props.value === 3 && s.seatValue.textContent === 'Max');
  TestRenderer.act(() => s.range().props.onPointerCancel(s.event(286)));
  s.close();
}
{
  const s = setup();
  TestRenderer.act(() => { s.range().props.onPointerDown(s.event(286)); s.range().props.onPointerUp(s.event(286)); });
  const getById = s.doc.getElementById;
  s.doc.getElementById = id => id === 'menu-1' ? null : getById(id);
  s.row.isConnected = false;
  TestRenderer.act(() => s.scan());
  s.doc.getElementById = getById;
  s.row.isConnected = true;
  TestRenderer.act(() => s.scan());
  check('提交等待期间菜单重建仍保留待确认档位', s.calls.length===1 && s.seatValue.textContent==='Max' && s.range().props['aria-disabled']==='true');
  TestRenderer.act(() => s.changeModel('p', 'm', 'max'));
  check('菜单重建后宿主确认仍可完成同步', s.seatValue.textContent==='Max' && s.range().props['aria-valuetext']==='Max');
  s.close();
}
section('键盘提交');
{
  const s = setup();
  TestRenderer.act(() => s.range().props.onChange({ currentTarget: { value: 3 } }));
  check('键盘改变档位时发送一次请求', s.calls.length === 1 && s.calls[0].reasoningEffort === 'max');
  TestRenderer.act(() => s.range().props.onKeyUp({ key: 'ArrowRight', currentTarget: { value: 3 } }));
  check('请求进行中释放按键不会重复或排队提交', s.calls.length === 1);
  s.close();
}
section('拖动显示与结束');
{
  const s = setup({ captureFails: true });
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  TestRenderer.act(() => s.win.dispatch('blur', {}));
  check('会话窗口失焦时取消拖动并恢复读数', s.calls.length === 0 && s.range().props.value === 2 && s.seatValue.textContent === 'High' && pointerListenersCleared(s.listeners));
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  TestRenderer.act(() => s.lib.writeSettings({ sliderMotion: 'follow' }));
  check('会话拖动方式改变时取消旧拖动', s.calls.length === 0 && s.range().props.value === 2 && s.seatValue.textContent === 'High' && pointerListenersCleared(s.listeners), JSON.stringify({calls:s.calls.length, value:s.range().props.value, text:s.seatValue.textContent, cleared:pointerListenersCleared(s.listeners)}));
  s.close();
}
{
  const s = setup();
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  check('会话滑杆进入拖动状态', s.slider().props['data-dragging'] === 'true');
  check('滑杆显式暴露 slider 角色，供其他插件识别并让位', s.range().props.role === 'slider');
  check('拖到 Off：圆钮、填充和无障碍读数一致', s.range().props.value === 0 && s.range().props['aria-valuetext'] === 'Off' && s.fill().props.style.width === '0px');
  check('拖动时菜单和模型按钮的可见读数同步为 Off', s.rowValue.textContent === 'Off' && s.seatValue.textContent === 'Off');
  TestRenderer.act(() => s.range().props.onPointerMove(s.event(286)));
  check('拖到 Max：显示草稿档位且尚未写入', s.range().props.value === 3 && s.range().props['aria-valuetext'] === 'Max' && s.fill().props.style.width !== '0px' && s.calls.length === 0 && s.rowValue.textContent === 'Max' && s.seatValue.textContent === 'Max');
  const bubbles = s.renderer.root.findByProps({ 'data-dts-part': 'bubbles' });
  TestRenderer.act(() => s.range().props.onPointerUp(s.event(286)));
  check('会话滑杆松手后结束拖动状态', s.slider().props['data-dragging'] === 'false');
  check('提交期间滑杆保持正常亮度并保留气泡节点', s.slider().props['data-disabled'] === 'false' && s.renderer.root.findAllByProps({ 'data-dts-part': 'bubbles' })[0] === bubbles);
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  check('提交期间仍禁止再次拖动和提交', s.range().props['aria-disabled'] === 'true' && s.calls.length === 1 && s.slider().props['data-dragging'] === 'false');
  check('松手只写入最终档位一次', s.calls.length === 1 && s.calls[0].reasoningEffort === 'max');
  check('提交等待宿主回报时保留选中的预览文字', s.rowValue.textContent === 'Max' && s.seatValue.textContent === 'Max');
  TestRenderer.act(() => s.changeModel('p', 'm', 'max'));
  check('宿主确认后预览文字自然成为正式档位', s.rowValue.textContent === 'Max' && s.seatValue.textContent === 'Max');
  s.close();
}
{
  let reject;
  const selectResult = new Promise((_, fail) => { reject = fail; });
  const s = setup({ selectResult });
  TestRenderer.act(() => { s.range().props.onPointerDown(s.event(286)); s.range().props.onPointerUp(s.event(286)); });
  await TestRenderer.act(async () => { reject(new Error('保存失败')); });
  check('提交失败恢复原档位和操作，并显示错误', s.range().props.value === 2 && s.range().props['aria-disabled'] === undefined && s.renderer.root.findByProps({ 'data-dts-part': 'error' }).children.join('') === '保存失败');
  s.close();
}
{
  const s = setup();
  TestRenderer.act(() => {
    const props = s.range().props;
    props.onPointerDown(s.event(14));
    props.onPointerMove(s.event(286));
    props.onPointerUp(s.event(286));
  });
  check('同一批事件中移动后立即松手仍使用最新落点', s.calls.length === 1 && s.calls[0].reasoningEffort === 'max');
  s.close();
}
{
  const s = setup();
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  TestRenderer.act(() => s.range().props.onPointerCancel(s.event(14)));
  check('系统取消回到原档位且不写入', s.calls.length === 0 && s.range().props.value === 2 && s.range().props['aria-valuetext'] === 'High' && s.rowValue.textContent === 'High' && s.seatValue.textContent === 'High');
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  TestRenderer.act(() => s.range().props.onLostPointerCapture(s.event(14)));
  check('指针捕获丢失时取消拖动且不写入', s.calls.length === 0 && s.range().props.value === 2);
  s.close();
}
{
  const s = setup({ captureFails: true });
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  TestRenderer.act(() => s.win.dispatch('pointermove', s.event(286, 2)));
  check('其他指针不能改变当前拖动', s.range().props.value === 0);
  TestRenderer.act(() => s.win.dispatch('pointermove', s.event(286)));
  TestRenderer.act(() => s.win.dispatch('pointerup', s.event(286)));
  check('捕获失败时窗口外松手仍提交正确落点', s.calls.length === 1 && s.calls[0].reasoningEffort === 'max');
  check('结束后窗口指针监听已移除', pointerListenersCleared(s.listeners));
  s.close();
}
{
  const s = setup({ initial: null });
  check('模型默认态显示为 Off 样式但保留默认读数', s.range().props.value === 0 && s.range().props['aria-valuetext'] === '默认档位' && s.fill().props.style.width === '0px');
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(286)));
  TestRenderer.act(() => s.range().props.onPointerCancel(s.event(286)));
  check('取消拖动恢复模型默认态且不写入 Off', s.calls.length === 0 && s.range().props['aria-valuetext'] === '默认档位' && s.fill().props.style.width === '0px' && s.rowValue.textContent === 'Default' && s.seatValue.textContent === 'Default');
  s.close();
}
{
  const s = setup({ captureFails: true });
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  TestRenderer.act(() => s.win.dispatch('pointercancel', s.event(286)));
  check('捕获失败时窗口取消不提交且移除监听', s.calls.length === 0 && s.range().props.value === 2 && pointerListenersCleared(s.listeners));
  s.close();
}
{
  const s = setup();
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  TestRenderer.act(() => s.range().props.onPointerUp(s.event(286)));
  check('未收到末次移动事件时按松手坐标提交', s.calls.length === 1 && s.calls[0].reasoningEffort === 'max');
  s.close();
}
{
  const s = setup();
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  s.rowValue.textContent = '宿主新值'; s.seatValue.textContent = '宿主新值';
  TestRenderer.act(() => s.range().props.onPointerCancel(s.event(14)));
  check('取消时不覆盖宿主在拖动期间更新的读数', s.rowValue.textContent === '宿主新值' && s.seatValue.textContent === '宿主新值');
  s.close();
}
{
  const s = setup();
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  s.rowValue.textContent = 'Low'; s.seatValue.textContent = 'Low';
  TestRenderer.act(() => s.range().props.onPointerMove(s.event(286)));
  check('宿主更新后继续拖动仍预览新的落点', s.rowValue.textContent === 'Max' && s.seatValue.textContent === 'Max');
  TestRenderer.act(() => s.range().props.onPointerCancel(s.event(286)));
  check('取消时恢复宿主更新后的读数', s.rowValue.textContent === 'Low' && s.seatValue.textContent === 'Low');
  s.close();
}
section('界面模型切换');
{
  const s = setup();
  const visual = () => s.renderer.root.findByProps({ 'data-dts-part': 'visual' });
  const initialVisual = visual(), initialRange = s.range();
  TestRenderer.act(() => s.changeModel('p', 'm', 'low'));
  check('同模型档位切换保留视觉层以播放过渡', visual() === initialVisual && s.range() === initialRange);
  TestRenderer.act(() => s.changeModel('p', 'new-model', 'high'));
  check('切换模型重置视觉层且保留输入层', visual() !== initialVisual && s.range() === initialRange);
  const nextVisual = visual();
  TestRenderer.act(() => s.changeModel('p', 'new-model', 'high', [{ id: 'off', name: 'Off' }, { id: 'high', name: 'High' }]));
  check('档位目录变化重置视觉层且保留输入层', visual() !== nextVisual && s.range() === initialRange);
  s.close();
}
{
  const s = setup();
  TestRenderer.act(() => { s.range().props.onPointerDown(s.event(286)); s.range().props.onPointerUp(s.event(286)); });
  check('请求发出后界面处于禁用状态', s.range().props['aria-disabled'] === 'true');
  TestRenderer.act(() => s.changeModel('p', 'new-model', 'low'));
  check('切换模型后解除旧请求禁用并显示新模型档位', s.range().props['aria-disabled'] === undefined && s.range().props['aria-valuetext'] === 'Low' && s.range().props.value === 1);
  s.close();
}
section('拖动中切换模型');
{
  const s = setup();
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(286)));
  TestRenderer.act(() => s.changeModel('p', 'new-model', 'low'));
  TestRenderer.act(() => s.range().props.onPointerUp(s.event(286)));
  check('切换模型后松手不向新模型提交旧草稿', s.calls.length === 0 && s.range().props['aria-valuetext'] === 'Low');
  check('切换模型时恢复临时文字', s.rowValue.textContent === 'High' && s.seatValue.textContent === 'High');
  s.close();
}
{
  const s = setup({ captureFails: true });
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(286)));
  TestRenderer.act(() => {
    s.changeModel('other-provider', 'm', 'low');
    s.win.dispatch('pointerup', s.event(286));
  });
  check('同批次切 provider 和窗口松手不提交并清理监听', s.calls.length === 0 && pointerListenersCleared(s.listeners));
  s.close();
}
section('请求成功但投影尚未更新时再次拖动');
{
  let resolve;
  const s = setup({ selectResult: new Promise(done => { resolve = done; }) });
  TestRenderer.act(() => { s.range().props.onPointerDown(s.event(286)); s.range().props.onPointerUp(s.event(286)); });
  await TestRenderer.act(async () => { resolve({ ok: true }); });
  TestRenderer.act(() => { s.range().props.onPointerDown(s.event(190)); s.range().props.onPointerUp(s.event(190)); });
  check('先选 Max 再选旧快照的 High，真实滑杆会补发 High', s.calls.map(call => call.reasoningEffort).join(',') === 'max,high');
  s.close();
}
section('滑杆颜色跟随宿主外观');
{
  const previous = globalThis.MutationObserver;
  const observers = [];
  globalThis.MutationObserver = class {
    constructor(callback) { this.callback = callback; this.active = true; observers.push(this); }
    observe(target, options) { this.target = target; this.options = options; }
    disconnect() { this.active = false; }
  };
  const s = setup({ initial: 'low', settings: { menuTextColor: true, theme: { effort: {
    mode: 'gradient', from: '#112233', to: '#aabbcc', fromDark: '#445566', toDark: '#ddeeff', space: 'oklab',
  }, maxGradient: { follow: true } } } });
  const notify = () => observers.filter(o => o.active && o.target === s.doc.body && o.options.attributeFilter?.includes('data-ds-dark-theme')).forEach(o => o.callback());
  check('浅色会话的滑杆、竖条及文字使用浅色区间', s.fill().props.style.background === 'rgb(17, 34, 51)' &&
    s.seatFill().style.background.includes('#112233 0%, #aabbcc 100%') && s.seatValue.style.color === 'rgb(17, 34, 51)' && s.rowValue.style.color === 'rgb(17, 34, 51)');
  TestRenderer.act(() => { s.doc.body.setAttribute('data-ds-dark-theme', ''); notify(); });
  check('切换深色后会话各处使用深色区间', s.fill().props.style.background === 'rgb(68, 85, 102)' &&
    s.seatFill().style.background.includes('#445566 0%, #ddeeff 100%') && s.seatValue.style.color === 'rgb(68, 85, 102)' && s.rowValue.style.color === 'rgb(68, 85, 102)');
  let card;
  TestRenderer.act(() => { card = TestRenderer.create(React.createElement(s.lib.PluginSettingsCard)); });
  const darkInput = card.root.findAllByType('input').find(node => matchesInputLabel(node, '颜色 深色 起始色 HEX'));
  TestRenderer.act(() => darkInput.props.onChange({ currentTarget: { value: '#778899' } }));
  check('编辑深色区间草稿时会话颜色不变', s.fill().props.style.background === 'rgb(68, 85, 102)');
  TestRenderer.act(() => card.root.findByProps({ className: 'dts-card__save' }).props.onClick());
  check('深色区间保存后已打开的会话同步更新', s.fill().props.style.background === 'rgb(119, 136, 153)' && s.seatValue.style.color === 'rgb(119, 136, 153)');
  TestRenderer.act(() => card.unmount());
  TestRenderer.act(() => s.lib.writeSettings({ theme: { bubbles: { threshold: 0 }, maxGradient: {
    follow: false, mode: 'solid', from: '#123456', fromDark: '#654321',
  } } }));
  check('深色外观下动效触发使用深色自定义配色', s.fill().props['data-max'] === 'true' && s.seatFill().style.background === '#654321' &&
    s.rowValue.style.color === 'rgb(101, 67, 33)' && s.doc.getElementById('dts-theme-vars').textContent.includes('#654321 0%, #654321 100%'));
  TestRenderer.act(() => s.lib.writeSettings({ sliderBubbles: false }));
  TestRenderer.act(() => { s.doc.body.removeAttribute('data-ds-dark-theme'); notify(); });
  check('切回浅色后恢复浅色区间', s.fill().props.style.background === 'rgb(17, 34, 51)' && s.rowValue.style.color === 'rgb(17, 34, 51)');
  s.close();
  check('卸载后停止监听宿主外观', observers.filter(o => o.target === s.doc.body).every(o => !o.active));
  if (previous === undefined) delete globalThis.MutationObserver; else globalThis.MutationObserver = previous;
}
section('动效触发后的自定义配色');
{
  const s = setup({ initial: 'low', particles: true, settings: { menuTextColor: true, theme: {
    effort: { mode: 'solid', from: '#112233', to: '#ffeecc', fromDark: '#445566', toDark: '#ddccbb' },
    bubbles: { threshold: 50 }, maxGradient: { follow: false, mode: 'solid', from: '#778899', to: '#ff0000', fromDark: '#aabbcc', toDark: '#00ff00' },
  } } });
  const vars = () => s.doc.getElementById('dts-theme-vars').textContent;
  check('低于动效位置时使用基础固定色', s.fill().props['data-overlay'] === undefined && s.seatFill().style.background === '#112233' && s.rowValue.style.color === 'rgb(17, 34, 51)');
  TestRenderer.act(() => s.changeModel('p', 'm', 'high'));
  check('达到动效位置后滑杆、竖条和跟随文字切换到动效固定色', s.fill().props['data-max'] === 'true' &&
    s.seatFill().style.background === '#778899' &&
    s.rowValue.style.color === 'rgb(119, 136, 153)' && s.seatValue.style.color === 'rgb(119, 136, 153)' &&
    vars().includes('#778899 0%, #778899 100%'));
  TestRenderer.act(() => s.lib.writeSettings({ sliderBubbles: false }));
  check('关闭动效后恢复基础配色', !s.fill().props['data-max'] && s.seatFill().style.background === '#112233' && s.rowValue.style.color === 'rgb(17, 34, 51)');
  TestRenderer.act(() => s.lib.writeSettings({ sliderBubbles: true }));
  TestRenderer.act(() => s.setReducedMotion(true));
  check('系统减少动态效果时恢复基础配色', !s.fill().props['data-max'] && s.seatFill().style.background === '#112233' && s.rowValue.style.color === 'rgb(17, 34, 51)');
  TestRenderer.act(() => s.setReducedMotion(false));
  check('恢复动效后重新应用动效配色', s.fill().props['data-max'] === 'true' && s.seatFill().style.background === '#778899');
  TestRenderer.act(() => s.lib.writeSettings({ sliderOn: false }));
  check('关闭滑杆后动效不会触发独立文字及竖条换色', s.seatFill().style.background === '#112233' && s.seatValue.style.color === 'rgb(17, 34, 51)');
  TestRenderer.act(() => s.lib.writeSettings({ sliderOn: true, theme: { maxGradient: { mode: 'gradient' } } }));
  check('动效渐变恢复单独的色对', s.fill().props['data-max'] === 'true' && s.seatFill().style.background.includes('#778899 0%, #ff0000 100%'));
  s.close(); s.finishParticleCleanup();
}
section('基础和动效逐档变色');
{
  const s = setup({ initial: 'low', settings: { sliderBubbles: false, theme: {
    effort: { mode: 'solid', space: 'srgb', from: '#ff0000', to: '#00ff00', fromDark: '#0000ff', toDark: '#ffffff' },
    bubbles: { threshold: 50 }, maxGradient: { follow: false, mode: 'solid', from: '#0000ff', to: '#ffffff', fromDark: '#ff0000', toDark: '#00ff00' },
  } } });
  let card;
  TestRenderer.act(() => { card = TestRenderer.create(React.createElement(s.lib.PluginSettingsCard)); });
  const options = label => card.root.findByProps({ role: 'group', 'aria-label': label }).findAllByType('button');
  const preview = name => card.root.findByProps({ 'data-dts-part': name });
  for (const label of ['颜色', '动效配色 配色']) {
    check(label + '选项顺序为逐档变色、固定、渐变', options(label).map(node => node.children.join('')).join('/') === '逐档变色/固定/渐变');
    TestRenderer.act(() => segment(card.root, label, '逐档变色').props.onClick());
  }
  check('两个逐档模式都展示亮暗起始色与结束色输入',
    ['颜色 浅色 起始色 HEX', '颜色 深色 结束色 HEX', '动效配色 浅色 起始色 HEX', '动效配色 深色 结束色 HEX']
      .every(label => card.root.findAllByType('input').some(node => matchesInputLabel(node, label))));
  TestRenderer.act(() => preview('preview-range').props.onChange({ currentTarget: { value: '3' } }));
  check('未保存时预览基础逐档中间色，会话仍为原有固定色',
    preview('fill').props.style.background === 'rgb(128, 128, 0)' &&
    s.fill().props.style.background === 'rgb(255, 0, 0)' && s.lib.readSettings().theme.effort.mode === 'solid');
  TestRenderer.act(() => card.root.findByProps({ className: 'dts-card__save' }).props.onClick());
  TestRenderer.act(() => s.changeModel('p', 'm', 'high'));
  check('保存后会话滑杆、跟随竖条和文字使用基础逐档颜色',
    s.lib.readSettings().theme.effort.mode === 'level' && s.lib.readSettings().theme.maxGradient.mode === 'level' &&
    s.fill().props.style.background === 'rgb(128, 128, 0)' && s.seatFill().style.background === 'rgb(128, 128, 0)' &&
    s.seatValue.style.color === 'rgb(128, 128, 0)' && s.rowValue.style.color === 'rgb(128, 128, 0)');
  TestRenderer.act(() => s.lib.writeSettings({ sliderBubbles: true }));
  check('动效触发后滑杆覆盖色、竖条和文字同步使用动效逐档颜色',
    s.fill().props['data-max'] === 'true' && s.fill().props['data-effect-level'] === 'true' &&
    s.fill().props.style['--dts-effect-color'] === 'rgb(128, 128, 255)' &&
    s.seatFill().style.background === 'rgb(128, 128, 255)' && s.rowValue.style.color === 'rgb(128, 128, 255)');
  check('预览与会话动效逐档中间色一致', preview('fill').props['data-effect-level'] === 'true' &&
    preview('fill').props.style['--dts-effect-color'] === 'rgb(128, 128, 255)');
  TestRenderer.act(() => card.root.findByProps({ className: 'dts-preview__appearance' }).findAllByType('button').find(node => node.children.includes('深色')).props.onClick());
  check('深色预览使用独立的动效逐档色对', preview('fill').props.style['--dts-effect-color'] === 'rgb(128, 128, 0)');
  TestRenderer.act(() => s.setReducedMotion(true));
  check('开启减少动态效果后恢复基础逐档颜色', !s.fill().props['data-max'] && s.seatFill().style.background === 'rgb(128, 128, 0)');
  TestRenderer.act(() => s.setReducedMotion(false));
  TestRenderer.act(() => s.changeModel('p', 'm', 'low'));
  check('低于动效位置时保持基础逐档颜色', !s.fill().props['data-max'] && s.seatFill().style.background === 'rgb(255, 0, 0)');
  TestRenderer.act(() => card.unmount());
  s.close();
}
{
  const s = setup({ initial: 'low', levels: [{ id: 'low', name: 'Low' }], settings: { theme: {
    effort: { mode: 'solid', from: '#112233' }, bubbles: { threshold: 0 },
    maxGradient: { follow: false, mode: 'solid', from: '#778899' },
  } } });
  check('单档模型不显示滑杆动效，也不触发动效配色', s.renderer.root.findAllByProps({ 'data-dts-part': 'range' }).length === 0 &&
    s.seatFill().style.background === '#112233');
  s.close();
}
section('两个预设的档位文字与选框样式');
{
  const s = setup({ initial: 'low', settings: { menuTextColor: false, theme: {
    menuText: { mode: 'solid', color: '#123456' }, seat: { borderOn: true, glowOn: true },
  } } });
  let card;
  TestRenderer.act(() => { card = TestRenderer.create(React.createElement(s.lib.PluginSettingsCard)); });
  const choose = id => card.root.findByProps({ 'data-dts-preset': id }).props.onClick();
  const save = () => card.root.findByProps({ className: 'dts-card__save' }).props.onClick();
  const enabled = key => card.root.findByProps({ 'data-dts-key': key }).findByProps({ role: 'switch' }).props['aria-checked'];
  const previewText = () => card.root.findByProps({ 'data-dts-part': 'preview-menu-value' }).props.style.color;
  for (const [id, expectedText, ambience] of [['preset:zcode', 'rgb(43, 127, 255)', false], ['preset:highspeed', 'rgb(173, 70, 255)', true]]) {
    TestRenderer.act(() => s.lib.writeSettings({ menuTextColor: false, theme: { seat: { borderOn: true, glowOn: true } } }));
    TestRenderer.act(() => choose(id));
    check(id + ' 草稿中选框描边与辉光跟随输入框预设', enabled('menuTextColor') === true &&
      enabled('theme.seat.borderOn') === ambience && enabled('theme.seat.glowOn') === ambience &&
      enabled('theme.composer.borderOn') === ambience && enabled('theme.composer.glowOn') === ambience && previewText() === expectedText &&
      s.lib.readSettings().menuTextColor === false && s.seat.getAttribute('data-dts-seat') === '1');
    TestRenderer.act(save);
    check(id + ' 保存后会话同步文字颜色和预设描边辉光', s.lib.readSettings().menuTextColor === true &&
      s.lib.readSettings().theme.menuText.mode === 'follow' && !!s.rowValue.style.color &&
      s.rowValue.style.color === s.seatValue.style.color && (s.seat.getAttribute('data-dts-seat') === '1') === ambience &&
      (s.seat.getAttribute('data-dts-seat-glow') === '1') === ambience &&
      ['borderLight', 'borderDark', 'glowLight', 'glowDark'].every(key => s.lib.readSettings().theme.seat[key] === s.lib.readSettings().theme.composer[key]));
  }
  TestRenderer.act(() => card.root.findByProps({ 'data-dts-key': 'menuTextColor' }).findByProps({ role: 'switch' }).props.onClick());
  TestRenderer.act(save);
  check('保存后用户仍可独立关闭推理等级文字换色', s.lib.readSettings().menuTextColor === false && s.rowValue.style.color === '');
  TestRenderer.act(() => card.unmount());
  s.close();
}
section('设置保存后同步已打开的会话');
{
  const s = setup();
  const initial = s.lib.readSettings();
  const saves = [];
  let resets = 0, editor;
  function IndependentEditor() {
    const [settings, setSettings] = React.useState(initial);
    return React.createElement(s.lib.SettingsEditor, { settings,
      onSave: next => { saves.push(next); setSettings(next); },
      onReset: () => { resets++; setSettings(initial); } });
  }
  TestRenderer.act(() => { editor = TestRenderer.create(React.createElement(IndependentEditor)); });
  TestRenderer.act(() => editor.root.findByProps({ 'data-dts-key':'sliderOn' }).findByProps({ role:'switch' }).props.onClick());
  TestRenderer.act(() => editor.root.findByProps({ className:'dts-card__save' }).props.onClick());
  check('设置编辑器通过注入的读写能力独立工作', saves.length===1 && saves[0].sliderOn===false && s.lib.readSettings()===initial && s.lib.readSettings().sliderOn===true);
  TestRenderer.act(() => editor.root.findAllByType('button').find(node=>node.children.includes('恢复默认')).props.onClick());
  check('设置编辑器通过注入的重置能力恢复配置', resets===1 && editor.root.findByProps({ 'data-dts-key':'sliderOn' }).findByProps({role:'switch'}).props['aria-checked']===true);
  TestRenderer.act(() => editor.unmount());
  s.close();
}
{
  const s = setup({ initial: 'max' });
  let card;
  TestRenderer.act(() => { card = TestRenderer.create(React.createElement(s.lib.PluginSettingsCard)); });
  const rhythm = choice => segment(card.root, '档位动效 流动方式', choice);
  const preview = () => card.root.findAllByProps({ className: 'dts-slider__bubble' });
  const session = () => s.renderer.root.findAllByProps({ className: 'dts-slider__bubble' });
  const initial = s.lib.readSettings();
  TestRenderer.act(() => rhythm('平缓').props.onClick());
  check('单独调整动效节奏即时预览但不改变会话与其他配置',
    preview()[0].props.style.animationDuration === 'calc(2.6s * var(--dts-bubble-distance, 1))' &&
    session()[0].props.style.animationDuration === 'calc(0.8s * var(--dts-bubble-distance, 1))' &&
    s.lib.readSettings() === initial && rhythm('平缓').props['aria-pressed'] === true);
  TestRenderer.act(() => card.root.findByProps({ className: 'dts-card__discard' }).props.onClick());
  check('放弃后恢复已保存的动效节奏', rhythm('活跃').props['aria-pressed'] === true && preview()[0].props.style.animationDuration === session()[0].props.style.animationDuration);
  TestRenderer.act(() => rhythm('平缓').props.onClick());
  TestRenderer.act(() => card.root.findByProps({ className: 'dts-card__save' }).props.onClick());
  check('保存节奏后会话同步且预设与其他参数保持原值', s.lib.readSettings().theme.bubbles.rhythm === 'default' &&
    s.lib.readSettings().activeThemeId === initial.activeThemeId && s.lib.readSettings().theme.bubbles.count === initial.theme.bubbles.count &&
    s.lib.readSettings().theme.effort.from === initial.theme.effort.from && session()[0].props.style.animationDuration === preview()[0].props.style.animationDuration);
  TestRenderer.act(() => card.unmount());
  TestRenderer.act(() => { card = TestRenderer.create(React.createElement(s.lib.PluginSettingsCard)); });
  check('重新打开设置后保留独立选择的节奏', rhythm('平缓').props['aria-pressed'] === true);
  TestRenderer.act(() => card.unmount());
  s.close();
}
{
  const s = setup({ initial: 'max' });
  let card;
  TestRenderer.act(() => { card = TestRenderer.create(React.createElement(s.lib.PluginSettingsCard)); });
  const preview = () => card.root.findAllByProps({ className: 'dts-slider__bubble' });
  const session = () => s.renderer.root.findAllByProps({ className: 'dts-slider__bubble' });
  const input = label => card.root.findAllByType('input').find(node => matchesInputLabel(node, label));
  const save = () => card.root.findByProps({ className: 'dts-card__save' }).props.onClick();
  TestRenderer.act(() => input('档位动效 速度').props.onChange({ currentTarget: { value: '2' } }));
  TestRenderer.act(save);
  check('HighSpeed 预览与会话使用同一官方节奏', preview()[0].props.style.animationDuration === 'calc(0.4s * var(--dts-bubble-distance, 1))' &&
    preview()[1].props.style.animationDelay === session()[1].props.style.animationDelay &&
    preview()[0].props.style.animationDuration === session()[0].props.style.animationDuration);
  TestRenderer.act(() => card.root.findByProps({ 'data-dts-preset': 'preset:zcode' }).props.onClick());
  TestRenderer.act(() => input('档位动效 数量').props.onChange({ currentTarget: { value: '32' } }));
  TestRenderer.act(() => input('档位动效 速度').props.onChange({ currentTarget: { value: '2' } }));
  check('切换预设后相同数量与速度仍各用对应节奏，保存前会话不变',
    preview()[0].props.style.animationDuration === 'calc(1.3s * var(--dts-bubble-distance, 1))' &&
    session()[0].props.style.animationDuration === 'calc(0.4s * var(--dts-bubble-distance, 1))');
  TestRenderer.act(save);
  check('保存 Default 预设后会话与预览使用同一节奏', session()[0].props.style.animationDuration === preview()[0].props.style.animationDuration &&
   session()[1].props.style.animationDelay === preview()[1].props.style.animationDelay);
  TestRenderer.act(() => card.unmount());
  s.close();
}
{
  const s = setup({ initial: 'max' });
  let card;
  TestRenderer.act(() => { card = TestRenderer.create(React.createElement(s.lib.PluginSettingsCard)); });
  const previewDots = () => card.root.findAllByProps({ className: 'dts-slider__bubbleDot' });
  const sessionDots = () => s.renderer.root.findAllByProps({ className: 'dts-slider__bubbleDot' });
  const sw = key => () => card.root.findByProps({ 'data-dts-key': key }).findByProps({ role: 'switch' }).props.onClick();
  check('低档递减默认关闭：圆点无逐颗透明度（原有样式）',
    previewDots().length > 0 && previewDots().every(n => n.props.style.opacity === undefined));
  TestRenderer.act(sw('theme.bubbles.countFade'));
  check('开启低档减少气泡：预览圆点按显现阈值 clamp 根节点变量；保存前会话与存储不变',
    previewDots().every(n => typeof n.props.style.opacity === 'string' && n.props.style.opacity.startsWith('clamp(0, calc((var(--dts-bubble-reveal, 1) - ')) &&
    previewDots().every(n => n.props.style.opacity.endsWith(') / 0.22), 1)')) &&
    sessionDots().every(n => n.props.style.opacity === undefined) && s.lib.readSettings().theme.bubbles.countFade === false);
  const rowsBefore = card.root.findAllByProps({ className: 'dts-card__val' }).length;
  TestRenderer.act(sw('theme.bubbles.speedFade'));
  check('低档降低速度不引入任何数值行（速率纯由滑杆位置决定）',
    card.root.findAllByProps({ className: 'dts-card__val' }).length === rowsBefore);
  TestRenderer.act(() => card.root.findByProps({ className: 'dts-card__save' }).props.onClick());
  check('保存后两个开关持久化，会话圆点同步逐颗透明度',
    s.lib.readSettings().theme.bubbles.countFade === true && s.lib.readSettings().theme.bubbles.speedFade === true &&
    sessionDots().length === previewDots().length && sessionDots().every(n => typeof n.props.style.opacity === 'string'));
  TestRenderer.act(sw('theme.bubbles.countFade'));
  TestRenderer.act(sw('theme.bubbles.speedFade'));
  check('关掉两个开关即回到原有样式：圆点无逐颗透明度', previewDots().every(n => n.props.style.opacity === undefined));
  const fps = card.root.findAllByType('input').find(node => matchesInputLabel(node, '输入框 悬浮粒子 帧率'));
  const rowOf = node => { for (let p = node.parent; p; p = p.parent) if (p.props.className === 'dts-card__rowCol') return p; return null; };
  check('悬浮粒子帧率行：与数量/阈值同款（名左值右、拖动条在下），默认 30 fps，范围 10–30',
    !!fps && String(fps.props.value) === '30' && fps.props.min === 10 && fps.props.max === 30 &&
    rowOf(fps).findByProps({ className: 'dts-card__rowHead' }).findAllByType('span').map(n => n.children.join('')).join('|') === '帧率|30 fps');
  TestRenderer.act(() => fps.props.onChange({ currentTarget: { value: '12' } }));
  TestRenderer.act(() => card.root.findByProps({ className: 'dts-card__save' }).props.onClick());
  check('保存后帧率持久化并钳制', s.lib.readSettings().theme.composer.particlesFps === 12 &&
    s.lib.writeSettings({ theme: { composer: { particlesFps: 60 } } }).theme.composer.particlesFps === 30);
  TestRenderer.act(() => card.unmount());
  s.close();
}
{
  const s = setup({ settings: { menuTextColor: false } });
  let card;
  TestRenderer.act(() => { card = TestRenderer.create(React.createElement(s.lib.PluginSettingsCard)); });
  const toggle = card.root.findByProps({ 'data-dts-key': 'menuTextColor' }).findByProps({ role: 'switch' });
  TestRenderer.act(() => toggle.props.onClick());
  TestRenderer.act(() => segment(card.root, '推理等级 档位文字 配色', '固定').props.onClick());
  TestRenderer.act(() => card.root.findByProps({ 'aria-label': '推理等级 档位文字 颜色', type: 'text' }).props.onChange({ currentTarget: { value: '#2468ac' } }));
  check('菜单文字草稿保存前不改变会话', !s.rowValue.style.color);
  TestRenderer.act(() => card.root.findByProps({ className: 'dts-card__save' }).props.onClick());
  check('菜单文字草稿保存后实时应用到会话', s.rowValue.style.color === '#2468ac');
  TestRenderer.act(() => card.unmount());
  s.close();
}
{
  const s = setup({ settings: { menuTextColor: true } });
  check('菜单文字跟随档位时与模型选择器使用同一颜色', s.rowValue.style.color === s.seatValue.style.color && !!s.rowValue.style.color);
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(105)));
  check('拖动到其他档位时菜单和选框文字同步变色', s.rowValue.style.color === s.seatValue.style.color && !!s.rowValue.style.color);
  TestRenderer.act(() => s.range().props.onPointerCancel(s.event(105)));
  s.close();
}
{
  const s = setup({ settings: { menuTextColor: true, seatTextColor: false, theme: { menuText: { mode: 'solid', color: '#123456' } } } });
  check('会话菜单文字应用独立固定色', s.rowValue.style.color === '#123456' && !s.seatValue.style.color);
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  check('拖到 Off 时菜单文字恢复官方颜色', s.rowValue.style.color === '');
  TestRenderer.act(() => s.range().props.onPointerMove(s.event(286)));
  check('拖到思考档时菜单文字同步恢复固定色', s.rowValue.style.color === '#123456');
  TestRenderer.act(() => s.range().props.onPointerCancel(s.event(286)));
  const replacement = makeSpan('High');
  s.row.removeChild(s.rowValue); s.row.insertBefore(replacement, s.row.children[1]);
  TestRenderer.act(() => s.scan());
  check('官方替换档位文字后重新应用颜色并恢复旧节点', replacement.style.color === '#123456' && s.rowValue.style.color === '');
  TestRenderer.act(() => s.lib.writeSettings({ sliderOn: false }));
  check('关闭滑杆后菜单文字设置仍生效', replacement.style.color === '#123456' && s.renderer.root.findAllByProps({ 'data-dts-part': 'range' }).length === 0);
  TestRenderer.act(() => s.lib.writeSettings({ menuTextColor: false }));
  check('关闭菜单文字换色后恢复官方颜色', replacement.style.color === '');
  s.close();
}
{
  const s = setup({ settings: { theme: { seat: { borderOn: true, glowOn: true } } } });
  let card;
  TestRenderer.act(() => { card = TestRenderer.create(React.createElement(s.lib.PluginSettingsCard)); });
  const toggle = key => card.root.findByProps({ 'data-dts-key': key }).findByProps({ role: 'switch' }).props.onClick();
  const input = label => card.root.findAllByType('input').find(node => matchesInputLabel(node, label));
  const save = () => card.root.findByProps({ className: 'dts-card__save' }).props.onClick();
  check('模型选择器默认描边和辉光在会话中启用', s.seat.getAttribute('data-dts-seat') === '1' && s.seat.getAttribute('data-dts-seat-glow') === '1');
  TestRenderer.act(() => toggle('theme.seat.borderOn'));
  TestRenderer.act(() => toggle('theme.composer.glowOn'));
  TestRenderer.act(() => segment(card.root, '档位文字 配色', '固定').props.onClick());
  TestRenderer.act(() => input('档位文字 颜色 HEX').props.onChange({ currentTarget: { value: '#123456' } }));
  check('未保存前会话保持原样', s.seat.getAttribute('data-dts-seat') === '1' && s.composer.getAttribute('data-dts-glow') === '1' && s.seatValue.style.color !== '#123456');
  TestRenderer.act(save);
  check('保存后会话独立更新选框描边与辉光', s.seat.getAttribute('data-dts-seat') === null && s.seat.getAttribute('data-dts-seat-glow') === '1');
  check('保存后会话更新输入框辉光和档位文字固定色', s.composer.getAttribute('data-dts-glow') === null && s.seatValue.style.color === '#123456');
  TestRenderer.act(() => toggle('theme.seat.borderOn'));
  TestRenderer.act(() => toggle('theme.seat.glowOn'));
  TestRenderer.act(() => toggle('sliderStops'));
  TestRenderer.act(save);
  check('再次保存后独立切换选框描边与辉光', s.seat.getAttribute('data-dts-seat') === '1' && s.seat.getAttribute('data-dts-seat-glow') === null);
  check('再次保存后会话滑杆圆点同步关闭', s.renderer.root.findAllByProps({ 'data-dts-part': 'stop' }).length === 0);
  TestRenderer.act(() => segment(card.root, '档位指示条 配色', '固定').props.onClick());
  TestRenderer.act(() => input('颜色 HEX').props.onChange({ currentTarget: { value: '#10a020' } }));
  TestRenderer.act(() => input('颜色 浅色 HEX').props.onChange({ currentTarget: { value: '#234567' } }));
  TestRenderer.act(() => input('模型选择器 描边 浅色 HEX').props.onChange({ currentTarget: { value: '#345678' } }));
  TestRenderer.act(() => input('输入框 描边 深色 HEX').props.onChange({ currentTarget: { value: '#456789' } }));
  TestRenderer.act(() => input('动效配色 浅色 起始色 HEX').props.onChange({ currentTarget: { value: '#6789ab' } }));
  TestRenderer.act(() => input('档位动效 速度').props.onChange({ currentTarget: { value: '2' } }));
  TestRenderer.act(() => input('档位动效 数量').props.onChange({ currentTarget: { value: '5' } }));
  TestRenderer.act(() => input('档位动效 阈值').props.onChange({ currentTarget: { value: '0' } }));
  TestRenderer.act(save);
  const vars = s.doc.getElementById('dts-theme-vars').textContent;
  check('保存后会话竖条应用固定颜色', s.seatFill().style.background === '#10a020');
  check('保存后会话主题变量应用颜色及选框、输入框颜色', vars.includes('--dts-success:#234567;') && vars.includes('--dts-seat-border:#345678;') && vars.includes('--dts-composer-border:#456789;'));
  check('保存后会话档位动效使用新数量和阈值', s.renderer.root.findAllByProps({ className: 'dts-slider__bubble' }).length === 5);
  check('保存后会话渐变使用新位置和自定义色对', s.fill().props['data-max'] === 'true' && vars.includes('#6789ab'));
  check('保存后会话动效使用新速度', s.renderer.root.findAllByProps({ className: 'dts-slider__bubble' })[0].props.style.animationDuration === 'calc(0.4s * var(--dts-bubble-distance, 1))');

  TestRenderer.act(() => toggle('seatThink'));
  TestRenderer.act(() => toggle('seatTextColor'));
  TestRenderer.act(() => toggle('sliderBubbles'));
  TestRenderer.act(save);
  check('保存后竖条、文字和档位动效开关独立生效', s.seatMeter().style.display === 'none' && s.seatValue.style.color === '' && s.renderer.root.findAllByProps({ className: 'dts-slider__bubble' }).length === 0);
  TestRenderer.act(() => card.root.findAllByType('button').find(node => node.children.includes('恢复默认')).props.onClick());
  check('恢复默认立即同步会话开关与配色', s.seat.getAttribute('data-dts-seat-glow') === '1' && s.seatMeter().style.display === '' && s.seatValue.style.color !== '' && s.doc.getElementById('dts-theme-vars').textContent.includes('--dts-success:#2b7fff;'));
  TestRenderer.act(() => toggle('sliderOn'));
  TestRenderer.act(save);
  check('保存关闭档位滑杆后会话滑杆卸载', s.renderer.root.findAllByProps({ 'data-dts-part': 'range' }).length === 0);
  TestRenderer.act(() => toggle('sliderOn'));
  TestRenderer.act(save);
  check('保存重新开启档位滑杆后会话滑杆恢复', s.renderer.root.findAllByProps({ 'data-dts-part': 'range' }).length === 1);

  TestRenderer.act(() => card.unmount());
  s.close();
}

section('独立描边和辉光颜色');
{
  const s = setup();
  let card;
  TestRenderer.act(() => { card = TestRenderer.create(React.createElement(s.lib.PluginSettingsCard)); });
  const input = name => card.root.findAllByType('input').find(node => matchesInputLabel(node, name + ' HEX'));
  const edit = (name, value) => TestRenderer.act(() => input(name).props.onChange({ currentTarget: { value } }));
  const previewCss = () => card.root.findByProps({ 'data-dts-part': 'preview-vars' }).props.dangerouslySetInnerHTML.__html;
  const sessionCss = () => s.doc.getElementById('dts-theme-vars').textContent;
  check('高速默认输入框深色描边和辉光分别对齐官方', s.lib.readSettings().theme.composer.borderDark === '#6041ff' &&
    s.lib.readSettings().theme.composer.glowDark === '#a888f2' && sessionCss().includes('--dts-composer-glow:#a888f2;'));
  edit('模型选择器 描边 浅色', '#112233');
  edit('模型选择器 辉光 浅色', '#223344');
  edit('输入框 描边 深色', '#334455');
  edit('输入框 辉光 深色', '#445566');
  check('独立颜色编辑即时更新预览但未影响会话', previewCss().includes('--dts-seat-border:#112233;--dts-seat-glow:#223344;') &&
    previewCss().includes('--dts-composer-border:#334455;--dts-composer-glow:#445566;') && !sessionCss().includes('#445566'));
  TestRenderer.act(() => card.root.findByProps({ className: 'dts-card__save' }).props.onClick());
  check('保存后会话独立应用模型选择器与输入框的描边和辉光色', sessionCss().includes('--dts-seat-border:#112233;--dts-seat-glow:#223344;') &&
    sessionCss().includes('--dts-composer-border:#334455;--dts-composer-glow:#445566;') &&
    s.lib.readSettings().theme.composer.glowDark === '#445566');
  edit('输入框 描边 深色', '#556677');
  TestRenderer.act(() => card.root.findByProps({ className: 'dts-card__save' }).props.onClick());
  check('单独调整描边不会修改辉光', sessionCss().includes('--dts-composer-border:#556677;--dts-composer-glow:#445566;'));
  TestRenderer.act(() => card.unmount());
  s.close();
}
section('多个输入框与同一输入框的实例交接');
{
  const first = setup({ settings: { theme: { seat: { borderOn: true } } } });
  const composer = makeEl('div'); composer.setAttribute('data-composer-card', '1');
  const anchor = makeEl('span'); anchor.parentNode = composer;
  const seat = makeEl('button');
  const value = makeSpan('High'); value.closest = () => seat;
  seat.appendChild(makeSpan('Model')); seat.appendChild(value);
  seat.querySelectorAll = selector => selector === 'span' ? seat.children.filter(node => node.tagName === 'SPAN') : [];
  composer.querySelectorAll = selector => selector.includes('aria-haspopup') ? [seat] : [];
  const levels = [{ id: 'off', name: 'Off' }, { id: 'low', name: 'Low' }, { id: 'high', name: 'High' }, { id: 'max', name: 'Max' }];
  const snapshot = makeSnapshot({ provider: 'p', model: 'm', effort: 'high', levels });
  const directory = { store: { getSnapshot: () => snapshot, subscribe: () => () => {} }, load: () => Promise.resolve() };
  const ctx = { modelDirectories: { directoryFor: () => directory } };
  let second;
  TestRenderer.act(() => { second = TestRenderer.create(React.createElement(first.lib.HighSpeedPanel, { sessionId: 's2', __ctx: ctx }), {
    createNodeMock: node => node.props['data-dts-part'] === 'anchor' ? anchor : null,
  }); });
  const otherComposer = makeEl('div'); otherComposer.setAttribute('data-composer-card', '1');
  const otherAnchor = makeEl('span'); otherAnchor.parentNode = otherComposer;
  otherComposer.querySelectorAll = () => [];
  let third;
  TestRenderer.act(() => { third = TestRenderer.create(React.createElement(first.lib.HighSpeedPanel, { sessionId: 's3', __ctx: ctx }), {
    createNodeMock: node => node.props['data-dts-part'] === 'anchor' ? otherAnchor : null,
  }); });
  check('不同输入框同时应用插件样式', first.composer.getAttribute('data-dts-glow') === '1' &&
    composer.getAttribute('data-dts-glow') === '1' && otherComposer.getAttribute('data-dts-glow') === '1');
  const duplicateAnchor = makeEl('span'); duplicateAnchor.parentNode = composer;
  let duplicate;
  TestRenderer.act(() => { duplicate = TestRenderer.create(React.createElement(first.lib.HighSpeedPanel, { sessionId: 's4', __ctx: ctx }), {
    createNodeMock: node => node.props['data-dts-part'] === 'anchor' ? duplicateAnchor : null,
  }); });
  const indicators = () => seat.children.filter(node => node.className === 'dts-seat');
  check('同一输入框的重复实例不会重复注入', indicators().length === 1);
  TestRenderer.act(() => first.renderer.unmount());
  check('其他输入框卸载不影响当前输入框', composer.getAttribute('data-dts-glow') === '1' && indicators().length === 1);
  const oldIndicator = indicators()[0];
  TestRenderer.act(() => second.unmount());
  check('同一输入框的主实例卸载后由重复实例接管', composer.getAttribute('data-dts-glow') === '1' &&
    value.style.color !== '' && seat.getAttribute('data-dts-seat') === '1' && indicators().length === 1 && indicators()[0] !== oldIndicator);
  TestRenderer.act(() => duplicate.unmount());
  check('独立输入框不受另一输入框卸载影响', otherComposer.getAttribute('data-dts-glow') === '1');
  TestRenderer.act(() => third.unmount());
  delete globalThis.document; delete globalThis.window;
}

section('输入框重建与粒子迁移');
{
  const s = setup({ particles: true });
  const count = host => host.children.filter(node => node.getAttribute('data-dts-part') === 'particles').length;
  check('粒子初始挂在输入框内', count(s.composer) === 1 && s.composer.style.isolation === 'isolate');
  const next = makeEl('div'); next.setAttribute('data-composer-card', '1');
  next.getBoundingClientRect = () => ({ width: 300, height: 120, left: 0, top: 0 });
  next.querySelectorAll = selector => selector.includes('aria-haspopup') ? [s.seat] : [];
  s.seat.parentNode = next;
  TestRenderer.act(() => { s.anchor.parentNode = next; s.scan(); });
  check('输入框替换后描边辉光同步且粒子迁移', next.getAttribute('data-dts-glow') === '1' &&
    s.composer.getAttribute('data-dts-glow') === null && count(next) === 1 && next.style.isolation === 'isolate');
  s.finishParticleCleanup();
  check('旧粒子淡出结束后释放旧宿主', count(s.composer) === 0 && s.composer.style.isolation === '');
  TestRenderer.act(() => { s.anchor.parentNode = null; s.scan(); });
  s.finishParticleCleanup();
  check('输入框暂时消失时粒子和标记被清理', count(next) === 0 && next.getAttribute('data-dts-glow') === null && next.style.isolation === '');
  TestRenderer.act(() => { s.anchor.parentNode = next; s.scan(); });
  check('输入框恢复后粒子和标记重新启用', count(next) === 1 && next.getAttribute('data-dts-glow') === '1');
  s.close(); s.finishParticleCleanup();
}
section('运行时切换减少动态效果');
{
  const s = setup({ particles: true });
  const particles = () => s.composer.children.filter(node => node.getAttribute('data-dts-part') === 'particles');
  check('开启前粒子运行且监听系统设置', particles().length === 1 && s.motionListenerCount() === 2);
  TestRenderer.act(() => s.setReducedMotion(true));
  check('运行中启用减少动态效果立即隐藏粒子', particles()[0]?.style.opacity === '0');
  s.finishParticleCleanup();
  check('减少动态效果下粒子退出并恢复宿主样式', particles().length === 0 && s.composer.style.isolation === '');
  TestRenderer.act(() => s.setReducedMotion(false));
  check('关闭减少动态效果后粒子重新启动', particles().length === 1);
  s.close(); s.finishParticleCleanup();
  check('卸载时移除动态效果设置监听', s.motionListenerCount() === 0);
}
{
  const s = setup({ particles: true, reduced: true });
  const particles = () => s.composer.children.filter(node => node.getAttribute('data-dts-part') === 'particles');
  check('初始减少动态效果时不创建粒子', particles().length === 0 && s.motionListenerCount() === 2);
  TestRenderer.act(() => s.setReducedMotion(false));
  check('关闭初始减少动态效果后启动粒子', particles().length === 1);
  TestRenderer.act(() => s.lib.writeSettings({ theme: { composer: { particlesOn: false } } }));
  s.finishParticleCleanup();
  TestRenderer.act(() => { s.setReducedMotion(true); s.setReducedMotion(false); });
  check('用户关闭粒子后系统设置变化不重启粒子', particles().length === 0 && s.motionListenerCount() === 1);
  s.close();
}
section('拖动和悬停时布局变化');
{
  const s = setup(); let width = 300, left = 0;
  s.target.getBoundingClientRect = () => ({ left, width });
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  width = 200; left = 20;
  TestRenderer.act(() => s.range().props.onPointerMove(s.event(206)));
  check('轨道移动且变窄后拖动预览使用最新位置', s.range().props['aria-valuetext'] === 'Max' && s.seatValue.textContent === 'Max');
  TestRenderer.act(() => s.range().props.onPointerUp(s.event(206)));
  check('轨道变化后松手提交实际落点', s.calls.length === 1 && s.calls[0].reasoningEffort === 'max');
  s.close();
}
{
  const s = setup(); let width = 300;
  s.target.getBoundingClientRect = () => ({ left: 0, width });
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  width = 200;
  TestRenderer.act(() => s.range().props.onPointerUp(s.event(186)));
  check('松手前未收到移动事件时仍按最新轨道提交', s.calls.length === 1 && s.calls[0].reasoningEffort === 'max');
  s.close();
}
{
  const s = setup(); let left = 0;
  s.target.getBoundingClientRect = () => ({ left, width: 300 });
  const hover = x => s.range().props.onPointerMove({ ...s.event(x), pointerType: 'mouse' });
  const hovered = () => s.renderer.root.findAllByProps({ 'data-dts-part': 'stop' }).findIndex(n => n.props['data-hovered'] === 'true');
  TestRenderer.act(() => hover(14));
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  TestRenderer.act(() => s.range().props.onPointerCancel(s.event(14)));
  TestRenderer.act(() => hover(14));
  check('取消拖动后相同坐标仍能恢复圆点悬停', hovered() === 0);
  left = 100;
  TestRenderer.act(() => hover(14));
  check('轨道位置变化后相同坐标重新计算悬停', hovered() === -1);
  s.close();
}

section('模型按钮拖动预览与独立开关');
{
  const s = setup();
  const originalHeight = s.seatFill().style.height;
  const originalColor = s.seatValue.style.color;
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  check('拖到 Off 时能量条清空且文字回到官方颜色', s.seatFill().style.height === '0%' && s.seatValue.style.color === '');
  TestRenderer.act(() => s.range().props.onPointerMove(s.event(286)));
  check('拖到 Max 时能量条和文字颜色同步更新', s.seatFill().style.height === '100%' && s.seatValue.style.color !== originalColor && s.seatValue.textContent === 'Max');
  TestRenderer.act(() => s.range().props.onPointerCancel(s.event(286)));
  check('取消拖动恢复原档位的能量条和文字颜色', s.seatFill().style.height === originalHeight && s.seatValue.style.color === originalColor && s.calls.length === 0);
  s.close();
}
{
  const s = setup({ settings: { theme: { text: { mode: 'solid', color: '#123456' } } } });
  check('会话使用固定文字颜色', s.seatValue.style.color === '#123456');
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(286)));
  check('拖到其他思考档时文字保持固定颜色，竖条仍更新', s.seatValue.style.color === '#123456' && s.seatFill().style.height === '100%');
  TestRenderer.act(() => s.range().props.onPointerMove(s.event(14)));
  check('拖到 Off 时固定文字颜色也恢复官方样式', s.seatValue.style.color === '');
  s.close();
}
{
  const s = setup({ settings: { seatTextColor: false } });
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(286)));
  check('单独关闭文字换色：能量条和文字读数仍跟随拖动', s.seatFill().style.height === '100%' && (s.seatValue.style.color || '') === '' && s.seatValue.textContent === 'Max');
  s.close();
}
{
  const s = setup({ settings: { seatThink: false } });
  const originalColor = s.seatValue.style.color;
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(286)));
  check('单独关闭能量条：竖条隐藏，文字颜色和读数仍跟随', s.seatMeter().style.display === 'none' && s.seatValue.style.color !== originalColor && s.seatValue.textContent === 'Max');
  s.close();
}
{
  const s = setup({ settings: { seatThink: false, seatTextColor: false, theme: { seat: { borderOn: false, glowOn: false } } } });
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(286)));
  check('能量条和文字换色都关闭：读数仍跟随，装饰不出现', s.seatMeter() === null && (s.seatValue.style.color || '') === '' && s.seatValue.textContent === 'Max');
  s.close();
}
{
  const s = setup({ captureFails: true });
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  s.close();
  check('卸载期间取消拖动并清除窗口监听', s.calls.length === 0 && pointerListenersCleared(s.listeners));
}
finish();
