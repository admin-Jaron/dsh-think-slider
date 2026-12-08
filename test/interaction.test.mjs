import React from 'react';
import TestRenderer from 'react-test-renderer';
import { check, section, finish, evaluateBundle, BUNDLE, makeEl, makeSpan } from './helpers.mjs';

// navigator 已在 helpers 钉成无语言；DOM 桩（makeEl/makeSpan）与 bundle.test 共享同一份。

function setup({ captureFails = false, initial = 'high', settings = null } = {}) {
  const listeners = new Map();
  const win = {
    matchMedia: () => ({ matches: true }),
    setInterval: () => 1, clearInterval: () => {},
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
    dispatch(type, event) { for (const fn of [...(listeners.get(type) || [])]) fn(event); },
  };
  const composer = makeEl('div'); composer.setAttribute('data-composer-card', '1');
  const anchor = makeEl('span'); anchor.parentNode = composer;
  const seat = makeEl('button'); seat.setAttribute('aria-controls', 'menu-1');
  composer.querySelectorAll = selector => selector.includes('aria-haspopup') ? [seat] : [];
  const labelFor = id => ({ off: 'Off', low: 'Low', high: 'High', max: 'Max' }[id] || 'Default');
  const seatModel = makeSpan('Model');
  const seatValue = makeSpan(labelFor(initial)); seatValue.closest = () => seat;
  seat.appendChild(seatModel); seat.appendChild(seatValue);
  seat.querySelectorAll = selector => selector === 'span' ? seat.children.filter(node => node.tagName === 'SPAN') : [];
  const row = makeEl('button');
  const rowLabel = makeSpan('推理等级');
  const rowValue = makeSpan(labelFor(initial));
  row.appendChild(rowLabel); row.appendChild(rowValue);
  row.querySelectorAll = selector => selector === 'span' ? [rowLabel, rowValue] : [];
  const menu = makeEl('div'); menu.querySelectorAll = () => [row];
  const doc = { body: makeEl('body'), head: makeEl('head'), documentElement: { contains: () => true },
    getElementById: id => id === 'menu-1' ? menu : null, createElement: tag => makeEl(tag) };
  const requireShim = name => {
    if (name === 'react') return React;
    if (name === 'react-dom') return { createPortal: children => children };
    throw new Error('unexpected require: ' + name);
  };
  delete globalThis.document;
  const lib = evaluateBundle(BUNDLE, win, requireShim).__internals;
  if (settings) lib.writeSettings(settings);
  globalThis.document = doc;
  globalThis.window = win;
  const levels = [{ id: 'off', name: 'Off' }, { id: 'low', name: 'Low' }, { id: 'high', name: 'High' }, { id: 'max', name: 'Max' }];
  let snapshot = { current: { provider: 'p', model: 'm', reasoningEffort: initial },
    groups: [{ id: 'p', models: [{ id: 'm', reasoning: { efforts: levels } }] }] };
  const calls = [];
  const storeListeners = new Set();
  const directory = { store: { getSnapshot: () => snapshot, subscribe: listener => { storeListeners.add(listener); return () => storeListeners.delete(listener); } },
    load: () => Promise.resolve(), select: value => { calls.push(value); return new Promise(() => {}); } };
  const ctx = { modelDirectories: { directoryFor: () => directory } };
  const target = { getBoundingClientRect: () => ({ left: 0, width: 300 }),
    setPointerCapture() { if (captureFails) throw new Error('capture failed'); }, releasePointerCapture() {} };
  let renderer;
  TestRenderer.act(() => {
    renderer = TestRenderer.create(React.createElement(lib.HighSpeedPanel, { sessionId: 's', __ctx: ctx }), {
      createNodeMock: node => node.props['data-dts-part'] === 'anchor' ? anchor : null,
    });
  });
  const range = () => renderer.root.findByProps({ 'data-dts-part': 'range' });
  const fill = () => renderer.root.findByProps({ 'data-dts-part': 'fill' });
  const event = (clientX, pointerId = 1) => ({ currentTarget: target, clientX, pointerId, button: 0,
    stopPropagation() {}, preventDefault() {} });
  return { renderer, range, fill, event, calls, target, win, listeners, rowValue, seatValue, seat,
    changeModel(provider, model, effort) {
      snapshot = { current: { provider, model, reasoningEffort: effort }, groups: [{ id: provider, models: [{ id: model, reasoning: { efforts: levels } }] }] };
      for (const listener of storeListeners) listener();
    },
    seatMeter() { return seat.children.find(node => node.className === 'dts-seat') || null; },
    seatFill() { return this.seatMeter()?.lastChild?.firstChild || null; },
    close() { TestRenderer.act(() => renderer.unmount()); delete globalThis.document; delete globalThis.window; } };
}

section('拖动显示与结束');
{
  const s = setup();
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(14)));
  check('拖到 Off：圆钮、填充和无障碍读数一致', s.range().props.value === 0 && s.range().props['aria-valuetext'] === 'Off' && s.fill().props.style.width === '0px');
  check('拖动时菜单和模型按钮的可见读数同步为 Off', s.rowValue.textContent === 'Off' && s.seatValue.textContent === 'Off');
  TestRenderer.act(() => s.range().props.onPointerMove(s.event(286)));
  check('拖到 Max：显示草稿档位且尚未写入', s.range().props.value === 3 && s.range().props['aria-valuetext'] === 'Max' && s.fill().props.style.width !== '0px' && s.calls.length === 0 && s.rowValue.textContent === 'Max' && s.seatValue.textContent === 'Max');
  TestRenderer.act(() => s.range().props.onPointerUp(s.event(286)));
  check('松手只写入最终档位一次', s.calls.length === 1 && s.calls[0].reasoningEffort === 'max');
  check('宿主未回报时可见读数还原为原值', s.rowValue.textContent === 'High' && s.seatValue.textContent === 'High');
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
  check('结束后窗口指针监听已移除', ['pointermove', 'pointerup', 'pointercancel'].every(k => !s.listeners.get(k)?.size));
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
  check('捕获失败时窗口取消不提交且移除监听', s.calls.length === 0 && s.range().props.value === 2 && ['pointermove', 'pointerup', 'pointercancel'].every(k => !s.listeners.get(k)?.size));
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
  check('同批次切 provider 和窗口松手不提交并清理监听', s.calls.length === 0 && ['pointermove', 'pointerup', 'pointercancel'].every(k => !s.listeners.get(k)?.size));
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
  const s = setup({ settings: { seatTextColor: false } });
  TestRenderer.act(() => s.range().props.onPointerDown(s.event(286)));
  check('单独关闭文字换色：能量条和文字读数仍跟随拖动', s.seatFill().style.height === '100%' && s.seatValue.style.color === '' && s.seatValue.textContent === 'Max');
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
  check('卸载期间取消拖动并清除窗口监听', s.calls.length === 0 && ['pointermove', 'pointerup', 'pointercancel'].every(k => !s.listeners.get(k)?.size));
}
finish();
