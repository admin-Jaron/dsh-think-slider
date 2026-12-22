import React from 'react';
import TestRenderer from 'react-test-renderer';
import { useThinkVisual, useThinkSurface } from '../src/client/think-runtime.js';
import { SliderControl } from '../src/client/slider-control.js';
import { effectiveVisual, readSettings } from '../src/client/settings.js';
import { thoughtDisplay } from '../src/client/algorithms.js';
import { check, section, finish } from './helpers.mjs';

section('可注入的插件运行时');
{
  const listeners = new Map();
  const previousWindow = globalThis.window;
  globalThis.window = {
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
    dispatch(type, event) { for (const fn of [...(listeners.get(type) || [])]) fn(event); },
  };
  const visual = effectiveVisual(readSettings());
  const levels = [{ id:'off', name:'Off' }, { id:'low', name:'Low' }, { id:'high', name:'High' }];
  let liveLevels = levels;
  const target = { getBoundingClientRect: () => ({ left:0, width:300 }), setPointerCapture() { throw Error('no capture'); } };
  const event = (x, id) => ({ pointerId:id, clientX:x, button:0, currentTarget:target, preventDefault() {}, stopPropagation() {} });
  function Surface({ id, scope, onCommit, onCancel, motion = 'snap', onFraction }) {
    const [index, setIndex] = React.useState(2);
    const rootRef = React.useRef(null);
    const vc = useThinkVisual(visual, false);
    const surface = useThinkSurface({ visual:vc,
      present: draft => { const value = draft === null ? index : draft; const level = liveLevels[value];
        return { index:value, display:thoughtDisplay(liveLevels, level ? level.id : null) }; },
      slider:{ levels:liveLevels, levelKey:liveLevels.map(level=>level.id).join(','), motion, rootRef, scopeKey:scope, disabled:false,
        begin:()=>id, isCurrent:key=>key===id, onDraft() {}, onFraction:onFraction || (()=>{}), onCancel,
        onCommit:value=>{ setIndex(value); onCommit(value); } },
      effects:{ sliderRef:rootRef, sliderActive:false, particleActive:false },
    });
    return React.createElement(SliderControl, { rootRef, interaction:surface.interaction, levels:liveLevels, index:surface.presentation.index,
      display:surface.presentation.display, vc, ariaLabel:'Effort', label:id });
  }
  const commits = { a:[], b:[] }, cancels = { a:0, b:0 }, cancelScopes = { a:[], b:[] };
  const child = (id, scope=id) => React.createElement(Surface, { key:id, id, scope,
    onCommit:value=>commits[id].push(value), onCancel:()=>{ cancels[id]++; cancelScopes[id].push(scope); } });
  let tree;
  TestRenderer.act(() => { tree = TestRenderer.create(React.createElement(React.Fragment, null, child('a'), child('b')), {
    createNodeMock(node) {
      if (node.props['data-dts-part'] !== 'slider') return null;
      return { style:{ setProperty() {}, removeProperty() {} }, setAttribute() {}, removeAttribute() {} };
    },
  }); });
  const ranges = () => tree.root.findAllByProps({ 'data-dts-part':'range' });
  TestRenderer.act(() => ranges()[0].props.onPointerDown(event(14, 1)));
  check('拖动只改变对应实例的草稿', ranges()[0].props.value===0 && ranges()[1].props.value===2 && commits.a.length===0 && commits.b.length===0);
  TestRenderer.act(() => ranges()[0].props.onPointerUp(event(150, 1)));
  check('落点通过入参回调交给对应宿主', ranges()[0].props.value===1 && ranges()[1].props.value===2 && commits.a.join() === '1' && commits.b.length===0);
  TestRenderer.act(() => ranges()[1].props.onPointerDown(event(14, 2)));
  TestRenderer.act(() => { tree.update(React.createElement(React.Fragment, null, child('a'), child('b', 'new'))); });
  check('宿主作用域变化时取消旧交互并通知旧宿主', ranges()[1].props.value===2 && cancels.b===1 && cancelScopes.b[0]==='b' && commits.b.length===0);
  TestRenderer.act(() => ranges()[1].props.onPointerDown(event(286, 2)));
  liveLevels = levels.slice(0, 2);
  TestRenderer.act(() => { tree.update(React.createElement(React.Fragment, null, child('a'), child('b', 'new'))); });
  TestRenderer.act(() => ranges()[1].props.onPointerUp(event(286, 2)));
  check('拖动期间档位列表减少时取消操作，不提交新列表中的其他档位', cancels.b===2 && commits.b.length===0);
  liveLevels = levels;
  const fractions = { old:[], next:[] };
  const followChild = onFraction => React.createElement(Surface, { key:'b', id:'b', scope:'new', motion:'follow', onFraction,
    onCommit:value=>commits.b.push(value), onCancel:()=>{ cancels.b++; } });
  TestRenderer.act(() => { tree.update(React.createElement(React.Fragment, null, child('a'), followChild(value=>fractions.old.push(value)))); });
  TestRenderer.act(() => ranges()[1].props.onPointerDown(event(80, 2)));
  TestRenderer.act(() => { tree.update(React.createElement(React.Fragment, null, child('a'), followChild(value=>fractions.next.push(value)))); });
  TestRenderer.act(() => ranges()[1].props.onPointerMove(event(150, 2)));
  TestRenderer.act(() => ranges()[1].props.onPointerCancel(event(150, 2)));
  check('跟随回调更换时清理旧目标，取消时清理新目标', fractions.old.length===2 && fractions.old[1]===null && fractions.next.length===2 && fractions.next[1]===null);
  const stableFractions = [];
  const stableCallback = value=>stableFractions.push(value);
  TestRenderer.act(() => tree.update(React.createElement(React.Fragment, null, child('a'), followChild(stableCallback))));
  TestRenderer.act(() => ranges()[1].props.onPointerDown(event(80, 2)));
  TestRenderer.act(() => tree.update(React.createElement(React.Fragment, null, child('a'), followChild(stableCallback))));
  TestRenderer.act(() => ranges()[1].props.onPointerMove(event(150, 2)));
  check('跟随回调未变化时持续更新，不提前清空目标', stableFractions.length===2 && stableFractions.every(value=>value!==null));
  TestRenderer.act(() => ranges()[1].props.onPointerCancel(event(150, 2)));
  TestRenderer.act(() => { tree.update(React.createElement(React.Fragment, null, child('a'), child('b', 'new'))); });
  TestRenderer.act(() => ranges()[0].props.onPointerDown(event(286, 1)));
  TestRenderer.act(() => tree.unmount());
  check('卸载释放窗口监听并调用宿主取消回调', cancels.a===1 && [...listeners.values()].every(group=>group.size===0));
  if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow;
}
finish();
