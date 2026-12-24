import { createRequire } from 'node:module';
import { check, section, finish, evaluateBundle, BUNDLE, makeSnapshot } from './helpers.mjs';

const require = createRequire(import.meta.url);
const lib = evaluateBundle(BUNDLE, {}, require).__internals;
const flush = async () => { await Promise.resolve(); await Promise.resolve(); };
function clock() {
  const tasks = new Map(); let id = 0;
  return { set(fn, ms) { tasks.set(++id, { fn, ms }); return id; }, clear(n) { tasks.delete(n); },
    next() { const [key, task] = tasks.entries().next().value; tasks.delete(key); task.fn(); return task.ms; },
    get size() { return tasks.size; } };
}
function deferred() {
  let resolve, reject;
  const promise = new Promise((a, b) => { resolve = a; reject = b; });
  return { promise, resolve, reject };
}
section('控制器订阅生命周期');
{
  let subscribed = 0, unsubscribed = 0;
  const snapshot = makeSnapshot({ provider: 'p', model: 'm', effort: 'low', levels: null });
  const access = { getSnapshot: () => snapshot, subscribe() { subscribed++; return () => { unsubscribed++; }; } };
  const controller = lib.createCommitController(access, clock(), () => {});
  check('构造控制器不注册目录订阅', subscribed === 0);
  controller.start();
  check('启动后注册目录订阅', subscribed === 1);
  controller.dispose();
  check('停止后退订目录', unsubscribed === 1);
  controller.start();
  controller.dispose();
  check('重复启动与停止能成对清理订阅', subscribed === 2 && unsubscribed === 2);
  const empty = lib.createCommitController(null, clock(), () => {});
  let ok = true; try { empty.start(); empty.send({ id: 'high' }); empty.acknowledge('high'); empty.dispose(); } catch { ok = false; }
  check('空目录可安全启动和停止', ok);
}
section('提交超时与会话隔离');
{
  const timers = clock(), updates = [], calls = [], requests = [];
  let snapshot = makeSnapshot({ provider: 'p', model: 'm', effort: 'low', levels: null });
  const dir = { select(selection) { calls.push(selection); const d = deferred(); requests.push(d); return d.promise; } };
  const access = { getSnapshot: () => snapshot, directory: () => dir };
  const controller = lib.createCommitController(access, timers, (v) => updates.push(v));
  controller.send({ id: 'high' });
  check('请求未结束时 10 秒释放禁用并回滚', timers.next() === 10000 && updates.at(-1).busy === false && updates.at(-1).optimistic === null && !!updates.at(-1).error);
  controller.send({ id: 'max' });
  requests[0].reject(new Error('旧请求失败'));
  await flush();
  check('超时后的旧失败不会覆盖新请求', calls.length === 2 && updates.at(-1).busy === true && updates.at(-1).optimistic.id === 'max');
  controller.dispose();
  const n = updates.length;
  requests[1].reject(new Error('旧会话失败'));
  await flush();
  check('会话销毁后旧结果不更新状态', updates.length === n && timers.size === 0);

  snapshot = makeSnapshot({ provider: 'p', model: 'm', effort: 'low', levels: null });
  const ctrl2 = lib.createCommitController(access, timers, (v) => updates.push(v));
  ctrl2.send({ id: 'high' });
  ctrl2.acknowledge('high');
  timers.next();
  check('宿主已回报而 Promise 未结束时超时释放禁用且不误报', updates.at(-1).busy === false && updates.at(-1).error === null);
  ctrl2.dispose();
}
section('模型默认与 Off 的显示');
{
  const snapshot = makeSnapshot({ provider: 'p', model: 'm', effort: null, defaultEffort: 'high',
    levels: [{ id: 'low', name: 'Low' }, { id: 'off', name: 'Off' }, { id: 'high', name: 'High' }] });
  const levels = lib.levelsOf(snapshot);
  const id = lib.effectiveEffortId(snapshot);
  const view = lib.effortPresentation(levels, id, null, 2);
  check('未显式指定时显示官方目录的默认档位', id === 'high' && levels.map(x => x.id).join(',') === 'low,off,high');
  check('目录默认 High 按 High 渲染，不自动写入', !view.isDefault && view.index === 2 && view.display.filled);
  const withoutOff = lib.effortPresentation([{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }], null, null, 1);
  check('没有 Off 时默认态也不伪装为思考强度', withoutOff.isDefault && withoutOff.index === 0 && !withoutOff.display.filled);
  const explicit = lib.effortPresentation(levels, 'off', null, 0);
  const optimistic = lib.effortPresentation(levels, null, { id: 'high' }, 0);
  check('显式 Off 与待确认档位保留各自的显示', !explicit.isDefault && explicit.index === 1 && !explicit.display.filled && !optimistic.isDefault && optimistic.display.filled);
  const timers = clock(), calls = [];
  const controller = lib.createCommitController({ getSnapshot: () => snapshot, directory: () => ({ select(selection) { calls.push(selection); return new Promise(() => {}); } }) }, timers, () => {});
  check('显示默认态不会自动写入 Off', calls.length === 0);
  controller.send({ id: 'off' });
  check('用户选择 Off 时仍显式写入 off', calls.length === 1 && calls[0].reasoningEffort === 'off');
  controller.dispose();
}
{
  const timers = clock(), updates = [], calls = [], requests = [];
  const snapshot = makeSnapshot({ provider: 'p', model: 'm', effort: 'low', levels: null });
  const controller = lib.createCommitController({ getSnapshot: () => snapshot, directory: () => ({ select(selection) {
    calls.push(selection); const d = deferred(); requests.push(d); return d.promise;
  } }) }, timers, v => updates.push(v));
  controller.send({ id: 'high' });
  controller.send({ id: 'low' });
  controller.send({ id: 'max' });
  requests[0].resolve({ ok: true });
  await flush();
  check('请求期间只补发最后选择的档位', calls.length === 2 && calls[1].reasoningEffort === 'max');
  controller.acknowledge('max');
  requests[1].resolve({ ok: true });
  await flush();
  check('成功且宿主回报后撤销定时器', timers.size === 0 && updates.at(-1).busy === false);
  controller.dispose();
}
section('请求成功后等待投影');
{
  const timers = clock(), calls = [], requests = [];
  const snapshot = makeSnapshot({ provider: 'p', model: 'm', effort: 'low', levels: null });
  const controller = lib.createCommitController({ getSnapshot: () => snapshot, directory: () => ({ select(value) {
    calls.push(value.reasoningEffort); const request = deferred(); requests.push(request); return request.promise;
  } }) }, timers, () => {});
  controller.send({ id: 'high' });
  controller.send({ id: 'low' });
  requests[0].resolve({ ok: true });
  await flush();
  check('投影仍为旧值时补发排队的旧档位', calls.join(',') === 'high,low');
  requests[1].resolve({ ok: true }); await flush();
  controller.send({ id: 'low' });
  check('等待同一档位投影期间不重复提交', calls.length === 2);
  controller.dispose();
}
section('官方模型目录约束');
{
  const levels = [{ id: 'off', name: 'Off' }, { id: 'low', name: 'Low' }, { id: 'high', name: 'High' }];
  for (const provider of ['deepseek-account', 'deepseek-official']) {
    const hidden = makeSnapshot({ provider, effort: null, defaultEffort: 'high', levels });
    const allowed = makeSnapshot({ provider, effort: null, defaultEffort: 'off', levels });
    check(provider + ' 隐藏非默认 Off，但保留默认 Off', lib.levelsOf(hidden).map(x => x.id).join(',') === 'low,high' && lib.levelsOf(allowed).map(x => x.id).join(',') === 'off,low,high');
  }
  const thirdParty = makeSnapshot({ provider: 'other', effort: null, defaultEffort: 'high', levels });
  check('其他提供商保留目录中的 Off', lib.levelsOf(thirdParty).map(x => x.id).join(',') === 'off,low,high');
  check('未知默认值保持默认态', lib.effectiveEffortId(makeSnapshot({ effort: null, levels })) === null);
  const hiddenCurrent = lib.effortPresentation([{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }], 'off', null, 0, null, 'Off');
  check('当前 Off 已被隐藏时仍显示真实名称和关闭态', hiddenCurrent.display.label === 'Off' && !hiddenCurrent.display.filled);
  const unknownCurrent = lib.effortPresentation([{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }], 'special', null, 0, null, 'Special');
  check('不在可选项的档位保留宿主名称', unknownCurrent.display.label === 'Special');
}
{
  const snapshot = makeSnapshot({ provider: 'other', effort: 'default', levels: [
    { id: 'default', name: 'Default' }, { id: 'off', name: 'Off' },
    { id: 'low', name: 'Low' }, { id: 'high', name: 'High' },
  ] });
  const levels = lib.levelsOf(snapshot);
  const view = lib.effortPresentation(levels, lib.effectiveEffortId(snapshot), null, 1);
  check('目录中的 Default 不作为独立滑杆档位', levels.map(level => level.id).join(',') === 'off,low,high');
  check('显式 Default 用默认读数和 Off 外观，不写入 Off', view.isDefault && view.index === 0 && !view.display.filled);
  const calls = [];
  const controller = lib.createCommitController({ getSnapshot: () => snapshot, directory: () => ({ select(value) {
    calls.push(value.reasoningEffort); return new Promise(() => {});
  } }) }, clock(), () => {});
  check('显示 Default 不会主动写入', calls.length === 0);
  controller.send({ id: 'off' });
  check('用户选择 Off 后明确写入 off', calls.join(',') === 'off');
  controller.dispose();
}
section('官方切换进行中');
{
  const timers = clock(), calls = [];
  let snapshot = { ...makeSnapshot({ effort: 'low' }), pending: { provider: 'p1', model: 'm1', reasoningEffort: 'high' } };
  const controller = lib.createCommitController({ getSnapshot: () => snapshot, directory: () => ({ select(value) { calls.push(value); return Promise.resolve({ ok: true }); } }) }, timers, () => {});
  controller.send({ id: 'max' });
  check('官方入口正在切换时控制器不提交', calls.length === 0);
  snapshot = { ...snapshot, pending: null };
  controller.send({ id: 'max' });
  check('官方切换结束后控制器可提交', calls.length === 1);
  controller.dispose();
}
section('模型切换隔离');
{
  /** 提交管道测试台：目录快照 + 订阅通知 + select 桩。setModel = 换模型并广播（React 渲染之外）。 */
  function pipeline() {
    const timers = clock(), updates = [], calls = [], requests = [], listeners = new Set();
    let snapshot = makeSnapshot({ provider: 'p', model: 'A', effort: 'low', levels: null });
    const dir = { select(value) { calls.push(value); const d = deferred(); requests.push(d); return d.promise; } };
    const controller = lib.createCommitController(
      { getSnapshot: () => snapshot, directory: () => dir,
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); } },
      timers, value => updates.push(value));
    controller.start();
    return { timers, updates, calls, requests, controller,
      setModel(provider, model, effort = 'low') {
        snapshot = makeSnapshot({ provider, model, effort, levels: null });
        for (const listener of [...listeners]) listener();
      } };
  }
  {
    const p = pipeline();
    p.controller.send({ id: 'high' });
    p.controller.send({ id: 'max' });
    p.setModel('p', 'B', 'high');
    p.controller.acknowledge('high');
    check('切换模型立即释放旧请求状态与超时', p.updates.at(-1).busy === false && p.updates.at(-1).optimistic === null && p.timers.size === 0);
    p.requests[0].resolve({ ok: true });
    await flush();
    check('旧模型成功后不把排队档位写给新模型', p.calls.length === 1 && p.calls[0].model === 'A');
    p.controller.send({ id: 'max' });
    check('新模型可独立提交', p.calls.length === 2 && p.calls[1].model === 'B');
    p.requests[1].resolve({ ok: false, error: 'B failure' });
    await flush();
    p.setModel('p2', 'B');
    check('只切换 provider 也会清除旧错误', p.updates.at(-1).error === null);
    p.controller.dispose();
  }
  {
    const p = pipeline();
    p.controller.send({ id: 'high' });
    p.controller.send({ id: 'max' });
    p.setModel('p', 'B', 'high');
    p.requests[0].reject(new Error('old failure'));
    await flush();
    check('目录已通知换模型（React 未渲染）时，迟到失败也不显示不补发', p.calls.length === 1 && p.updates.at(-1).error === null && p.updates.at(-1).busy === false);
    p.controller.dispose();
  }
}
section('提交时目录重新绑定');
{
  const timers = clock(), calls = [];
  let snapshot = makeSnapshot({ provider: 'p', model: 'old', effort: 'low' });
  const controller = lib.createCommitController({ getSnapshot: () => snapshot, directory() {
    snapshot = makeSnapshot({ provider: 'p', model: 'new', effort: 'high' });
    return { select(value) { calls.push(value); } };
  } }, timers, () => {});
  controller.send({ id: 'max' });
  check('目录解析期间切换模型不会向新目录提交旧模型的操作', calls.length === 0 && timers.size === 0);
  controller.dispose();
}
{
  const timers = clock(), calls = [];
  let snapshot = makeSnapshot({ provider: 'p', model: 'm', effort: 'low' });
  const controller = lib.createCommitController({ getSnapshot: () => snapshot, directory() {
    snapshot = makeSnapshot({ provider: 'p', model: 'm', effort: 'high' });
    return { select(value) { calls.push(value); } };
  } }, timers, () => {});
  controller.send({ id: 'high' });
  check('解析新目录后已是目标档位时不重复提交', calls.length === 0);
  controller.dispose();
}
section('目录延迟就绪');
{
  const timers = clock(); let ready = false, notifications = 0, attempts = 0;
  const directory = { store: { getSnapshot: () => ({ current: null }), subscribe: () => () => {} } };
  const access = lib.createDirectoryAccess({ modelDirectories: { directoryFor() { attempts++; return ready ? directory : null; } } }, 's', timers);
  access.subscribe(() => notifications++);
  for (let i = 0; i < 10; i++) timers.next();
  ready = true; timers.next();
  check('超过初始退避序列仍能恢复', attempts > 8 && notifications === 1 && timers.size === 0);
  access.dispose();
}
section('目录实例切换');
{
  const timers = clock();
  let loadsA = 0, loadsB = 0;
  const directoryA = { store: { getSnapshot: () => ({ current: null }), subscribe: () => () => {} }, load() { loadsA++; } };
  const directoryB = { store: { getSnapshot: () => ({ current: null }), subscribe: () => () => {} }, load() { loadsB++; } };
  let active = directoryA;
  const access = lib.createDirectoryAccess({ modelDirectories: { directoryFor: () => active } }, 's', timers);
  access.subscribe(() => {});
  active = directoryB;
  access.directory();
  check('短时间切换目录时两个实例都触发加载', loadsA === 1 && loadsB === 1);
  access.directory();
  check('重复解析同一实例不会重复加载', loadsB === 1);
  access.dispose();
}
section('提交失败分支与错误文案');
{
  const timers = clock(), updates = [];
  const snapshot = makeSnapshot({ provider: 'p', model: 'm', effort: 'low', levels: null });
  const noSubscribe = { subscribe() { return () => {}; } };
  const c1 = lib.createCommitController({ getSnapshot: () => ({ current: null, groups: [] }), directory: () => null, ...noSubscribe }, timers, v => updates.push(v));
  c1.start(); c1.send({ id: 'high' });
  check('目录未就绪时不写入并给出提示', updates.length === 1 && typeof updates[0].error === 'string' && updates[0].error.length > 0 && timers.size === 0);
  c1.dispose();
  const c2 = lib.createCommitController({ getSnapshot: () => snapshot, directory: () => null, ...noSubscribe }, timers, v => updates.push(v));
  c2.start(); c2.send({ id: 'high' });
  check('目录不可用时不写入并给出提示', updates.length === 2 && typeof updates[1].error === 'string' && timers.size === 0);
  c2.dispose();
  const c3 = lib.createCommitController({ getSnapshot: () => snapshot, directory: () => ({ select() { throw new Error('宿主拒绝'); } }), ...noSubscribe }, timers, v => updates.push(v));
  c3.start(); c3.send({ id: 'high' });
  await flush();
  check('select 同步抛错按失败处理并显示错误信息', updates.at(-1).error === '宿主拒绝' && updates.at(-1).busy === false && updates.at(-1).optimistic === null && timers.size === 0);
  c3.dispose();
  const c4 = lib.createCommitController({ getSnapshot: () => snapshot, directory: () => ({ select: () => Promise.resolve({ ok: false, error: {} }) }), ...noSubscribe }, timers, v => updates.push(v));
  c4.start(); c4.send({ id: 'high' });
  await flush();
  check('失败结果缺少信息时显示通用回退文案', updates.at(-1).error === lib.translate('档位切换失败') && updates.at(-1).busy === false);
  c4.dispose();
}
finish();
