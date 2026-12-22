import React from 'react';
import TestRenderer from 'react-test-renderer';
import { useThinkVisual, useThinkSurface } from '../src/client/think-runtime.js';
import { SliderControl, useSliderInteraction } from '../src/client/slider-control.js';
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
section('滑杆并发渲染');
{
  const previousWindow = globalThis.window, previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  const listeners = new Map(), events = [];
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.window = {
    addEventListener(type, fn) { listeners.set(type, fn); },
    removeEventListener(type) { listeners.delete(type); },
  };
  const target = { getBoundingClientRect:() => ({ left:0, width:300 }), setPointerCapture() { throw Error('no capture'); } };
  const event = x => ({ pointerId:1, clientX:x, button:0, currentTarget:target, preventDefault() {}, stopPropagation() {} });
  const root = { style:{ setProperty() {}, removeProperty() {} }, setAttribute() {}, removeAttribute() {} };
  const levels = [{ id:'off', name:'Off' }, { id:'low', name:'Low' }, { id:'high', name:'High' }];
  const visual = effectiveVisual(readSettings());
  const pending = new Promise(() => {});
  let setPhase, attempted = false;
  function Widget({ phase }) {
    const rootRef = React.useRef(null);
    const interaction = useSliderInteraction({ levels, levelKey:'same', motion:'snap', rootRef, scopeKey:'same', disabled:false,
      begin:() => true, isCurrent:() => true, onDraft:index => events.push(`draft:${phase}:${index}`),
      onFraction() {}, onCancel:() => events.push(`cancel:${phase}`), onCommit:index => events.push(`commit:${phase}:${index}`) });
    if (phase === 'pending') { attempted = true; throw pending; }
    return React.createElement(SliderControl, { rootRef, interaction, levels, index:interaction.index ?? 0,
      display:thoughtDisplay(levels, 'off'), vc:visual, ariaLabel:'Effort', label:phase });
  }
  function App() {
    const [phase, set] = React.useState('committed');
    setPhase = set;
    return React.createElement(React.Suspense, { fallback:React.createElement('span', null, 'loading') },
      React.createElement(Widget, { phase }));
  }
  let tree;
  TestRenderer.act(() => { tree = TestRenderer.create(React.createElement(App), { unstable_isConcurrent:true, createNodeMock:() => root }); });
  const range = () => tree.root.findByProps({ 'data-dts-part':'range' });
  TestRenderer.act(() => range().props.onPointerDown(event(14)));
  TestRenderer.act(() => React.startTransition(() => setPhase('pending')));
  TestRenderer.act(() => range().props.onPointerMove(event(150)));
  TestRenderer.act(() => range().props.onPointerUp(event(150)));
  check('暂停的渲染不能改变当前滑杆的草稿和提交回调', attempted && events.join(',') === 'draft:committed:0,draft:committed:1,commit:committed:1');
  TestRenderer.act(() => React.startTransition(() => setPhase('updated')));
  TestRenderer.act(() => range().props.onPointerDown(event(286)));
  TestRenderer.act(() => range().props.onPointerUp(event(286)));
  check('新渲染提交后滑杆使用更新的回调', events.slice(-2).join(',') === 'draft:updated:2,commit:updated:2');
  TestRenderer.act(() => tree.unmount());
  check('并发渲染后卸载释放窗口监听', listeners.size === 0);
  if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow;
  if (previousActEnvironment === undefined) delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  else globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
}
section('粒子注入回调和宿主生命周期');
{
  const previousWindow = globalThis.window, previousDocument = globalThis.document;
  let nextFrame = 0, bodyDark = false;
  const frames = new Map(), tasks = [], rectCalls = [], darkCalls = [], fills = [];
  const makeHost = () => ({ nodeType:1, style:{ isolation:'auto' }, children:[],
    insertBefore(canvas) { this.children.unshift(canvas); canvas.parentNode = this; },
    removeChild(canvas) { this.children.splice(this.children.indexOf(canvas), 1); canvas.parentNode = null; },
  });
  const firstHost = makeHost(), secondHost = makeHost();
  globalThis.window = {
    devicePixelRatio: 1,
    matchMedia: () => ({ matches:false, addEventListener() {}, removeEventListener() {} }),
    requestAnimationFrame(fn) { frames.set(++nextFrame, fn); return nextFrame; },
    cancelAnimationFrame(id) { frames.delete(id); },
    setTimeout(fn) { tasks.push(fn); return tasks.length; },
  };
  globalThis.document = { body:{ getAttribute:() => bodyDark ? '' : null }, createElement() {
    return { style:{}, setAttribute() {}, parentNode:null, getContext() {
      return { setTransform() {}, clearRect() {}, beginPath() {}, arc() {},
        fill() { fills.push(this.fillStyle); }, drawImage() {} };
    } };
  } };
  const visual = { ...effectiveVisual(readSettings()), composerParticlesOn:true };
  const rect = label => () => { rectCalls.push(label); return { width:300, height:120, left:0, top:0 }; };
  const dark = (label, value) => () => { darkCalls.push(label); return value; };
  const runFrame = time => { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(fn => fn(time)); };
  function ParticleSurface({ host, getRect, getDark }) {
    const rootRef = React.useRef(null);
    useThinkSurface({ visual, present:() => ({ index:0, display:thoughtDisplay([], null) }),
      slider:{ levels:[], levelKey:'levels', motion:'snap', rootRef, scopeKey:'scope',
        begin:() => null, isCurrent:() => true, onCancel() {} },
      effects:{ sliderRef:rootRef, sliderActive:false, particleActive:true, scopeKey:'scope', hostKey:host,
        getHost:() => host, getRect, getDark },
    });
    return null;
  }
  let tree;
  TestRenderer.act(() => { tree = TestRenderer.create(React.createElement(ParticleSurface,
    { host:firstHost, getRect:rect('old'), getDark:dark('old', false) })); });
  runFrame(100);
  const canvas = firstHost.children[0];
  const lightFills = fills.slice();
  TestRenderer.act(() => { tree.update(React.createElement(ParticleSurface,
    { host:firstHost, getRect:rect('new'), getDark:dark('new', true) })); });
  runFrame(200);
  check('回调更新后粒子使用最新几何和外观且不重建画布', firstHost.children.length===1 && firstHost.children[0]===canvas &&
    rectCalls.join(',')==='old,new' && darkCalls.join(',')==='old,new' && fills.length>lightFills.length && fills.at(-1)!==lightFills.at(-1));
  bodyDark = false;
  const fillsBeforeFallback = fills.length;
  TestRenderer.act(() => { tree.update(React.createElement(ParticleSurface, { host:firstHost, getRect:rect('fallback') })); });
  runFrame(300);
  check('移除外观回调后恢复读取宿主外观', firstHost.children[0]===canvas && rectCalls.at(-1)==='fallback' &&
    fills.length>fillsBeforeFallback && fills.at(-1)===lightFills.at(-1));
  TestRenderer.act(() => { tree.update(React.createElement(ParticleSurface,
    { host:secondHost, getRect:rect('second'), getDark:dark('second', false) })); });
  check('宿主标识变化时粒子迁移到新宿主', firstHost.children.length===1 && secondHost.children.length===1 &&
    secondHost.children[0]!==canvas && firstHost.children[0].style.opacity==='0');
  tasks.shift()();
  check('旧粒子淡出后释放旧宿主', firstHost.children.length===0 && firstHost.style.isolation==='auto' && secondHost.style.isolation==='isolate');
  runFrame(400);
  TestRenderer.act(() => tree.unmount());
  tasks.shift()();
  check('卸载时取消帧并释放新宿主', frames.size===0 && secondHost.children.length===0 && secondHost.style.isolation==='auto');

  const previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const pending = new Promise(() => {});
  let setPhase;
  function Phase({ value }) {
    React.useLayoutEffect(() => { if (value === 'updated') runFrame(700); }, [value]);
    if (value === 'pending') throw pending;
    return React.createElement('span', null, value);
  }
  function ConcurrentSurface() {
    const [phase, changePhase] = React.useState('committed');
    setPhase = changePhase;
    return React.createElement(React.Suspense, { fallback:React.createElement('span', null, 'loading') },
      React.createElement(ParticleSurface, { host:firstHost, getRect:rect(phase), getDark:dark(phase, false) }),
      React.createElement(Phase, { value:phase }));
  }
  TestRenderer.act(() => { tree = TestRenderer.create(React.createElement(ConcurrentSurface), { unstable_isConcurrent:true }); });
  const concurrentCanvas = firstHost.children[0];
  runFrame(500);
  TestRenderer.act(() => { React.startTransition(() => setPhase('pending')); });
  runFrame(600);
  check('并发渲染暂停时粒子保留已提交的回调', tree.toJSON().children[0]==='committed' &&
    rectCalls.at(-1)==='committed' && darkCalls.at(-1)==='committed' && firstHost.children[0]===concurrentCanvas);
  TestRenderer.act(() => { React.startTransition(() => setPhase('updated')); });
  check('并发更新提交后的绘制前使用新回调且保留画布', tree.toJSON().children[0]==='updated' &&
    rectCalls.at(-1)==='updated' && darkCalls.at(-1)==='updated' && firstHost.children[0]===concurrentCanvas);
  TestRenderer.act(() => tree.unmount());
  tasks.shift()();
  if (previousActEnvironment === undefined) delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  else globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow;
  if (previousDocument === undefined) delete globalThis.document; else globalThis.document = previousDocument;
}
finish();
