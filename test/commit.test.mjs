import { createRequire } from 'node:module';
import { check, section, finish, evaluateBundle, BUNDLE } from './helpers.mjs';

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
  const snapshot = { current: { provider: 'p', model: 'm', reasoningEffort: 'low' } };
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
  let snapshot = { current: { provider: 'p', model: 'm', reasoningEffort: 'low' } };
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

  snapshot = { current: { provider: 'p', model: 'm', reasoningEffort: 'low' } };
  const ctrl2 = lib.createCommitController(access, timers, (v) => updates.push(v));
  ctrl2.send({ id: 'high' });
  ctrl2.acknowledge('high');
  timers.next();
  check('宿主已回报而 Promise 未结束时超时释放禁用且不误报', updates.at(-1).busy === false && updates.at(-1).error === null);
  ctrl2.dispose();
}
section('模型默认与 Off 的显示');
{
  const snapshot = { current: { provider: 'p', model: 'm' }, groups: [{ id: 'p', models: [{ id: 'm', reasoning: { defaultEffort: 'high', efforts: [{ id: 'low', name: 'Low' }, { id: 'off', name: 'Off' }, { id: 'high', name: 'High' }] } }] }] };
  const levels = lib.levelsOf(snapshot);
  const id = lib.effectiveEffortId(snapshot);
  const view = lib.effortPresentation(levels, id, null, 2);
  check('null 保持模型默认，档位列表不增加 Default（即使元数据有默认值）', id === null && levels.map(x => x.id).join(',') === 'low,off,high');
  check('默认态位于 Off 的位置且使用 Off 的无填充样式', view.isDefault && view.index === 1 && !view.display.filled && view.display.meterPct === 0);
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
  const snapshot = { current: { provider: 'p', model: 'm', reasoningEffort: 'low' } };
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
section('模型切换隔离');
{
  /** 提交管道测试台：目录快照 + 订阅通知 + select 桩。setModel = 换模型并广播（React 渲染之外）。 */
  function pipeline() {
    const timers = clock(), updates = [], calls = [], requests = [], listeners = new Set();
    let snapshot = { current: { provider: 'p', model: 'A', reasoningEffort: 'low' } };
    const dir = { select(value) { calls.push(value); const d = deferred(); requests.push(d); return d.promise; } };
    const controller = lib.createCommitController(
      { getSnapshot: () => snapshot, directory: () => dir,
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); } },
      timers, value => updates.push(value));
    controller.start();
    return { timers, updates, calls, requests, controller,
      setModel(provider, model, effort = 'low') {
        snapshot = { current: { provider, model, reasoningEffort: effort } };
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
finish();
