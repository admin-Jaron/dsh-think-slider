import { check, section, finish, makeEl, makeSpan } from './helpers.mjs';
import { createMenuBridge } from '../src/client/bridge.js';
import { createDirectoryAccess } from '../src/client/directory.js';
import { mixColor, menuEffortTextColor, seatVisualModel } from '../src/client/algorithms.js';
import { modelPreviewClasses } from '../src/client/preview-host-styles.js';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { usePreviewSession, OfficialSessionControl } from '../src/client/preview-session.js';

section('官方模型菜单样式');
{
  const css = ['menu', 'settingsMenu', 'trigger', 'triggerLabel', 'cell', 'cellLabel', 'cellValue'].map(key => `.a_${key}{}`).join('');
  const sheet = text => ({ textContent: text, getAttribute: () => 'src/client/ModelSelect.module.css' });
  const doc = text => ({ querySelectorAll: () => [sheet(text)] });
  check('从官方样式提取完整的 CSS Modules 类名', modelPreviewClasses(doc(css)).settingsMenu === 'a_settingsMenu');
  check('缺失或存在多个候选时使用回退样式', modelPreviewClasses(doc('.a_menu{}')) === null &&
    modelPreviewClasses(doc(css + css.replaceAll('.a_', '.b_'))) === null);
}

section('预览使用当前会话与官方控件');
{
  function source(initial) { let value = initial; const listeners = new Set(); return {
    getSnapshot: () => value, subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    set(next) { value = next; for (const fn of listeners) fn(); },
  }; }
  const list = source({ byId: { a: { id:'a', retainedBy:{mainView:1} } } });
  const plan = source({active:false,pending:false});
  const permission = source({currentValue:'workspace-write'});
  const catalog = source({value:{options:[{value:'workspace-write',name:'工作区内修改'}]}});
  const replacementCatalog = source({value:{options:[{value:'workspace-write',name:'新会话权限'}]}});
  const directory = source({current:{provider:'p',model:'m'},groups:[{id:'p',models:[{id:'m',name:'实际模型'}]}]});
  let directorySubscriptions = 0, directoryUnsubscriptions = 0, directoryLoads = 0;
  const modelDirectory = { store: { getSnapshot: directory.getSnapshot, subscribe(fn) {
    directorySubscriptions++;
    const unsubscribe = directory.subscribe(fn);
    return () => { directoryUnsubscriptions++; unsubscribe(); };
  } }, load() { directoryLoads++; } };
  let binding = {session:{projections:{faceOf:key => key === 'plan' ? plan : permission}}};
  let writes = 0, mounts = 0, unmounts = 0, currentCatalog = catalog;
  const Permission = ({useProjection,usePermissionCatalog,select}) => {
    React.useEffect(() => { mounts++; return () => { unmounts++; }; }, []);
    const p=useProjection('permissions'), c=usePermissionCatalog(s=>s.value);
    return p && c ? React.createElement('button', { onClick:()=>select('danger') }, c.options.find(x=>x.value===p.currentValue).name) : null;
  };
  const Plan = ({useProjection}) => { const p=useProjection('plan'); return p && (p.pending ? !p.active : p.active) ? React.createElement('span',null,'官方计划') : null; };
  const entries = {
    'conversation.input.permission':[{module:'@deepseek-ai/dsh-client-ui-permission-presets',locale:'permission.access',component:Permission,
      inject:()=>({hooks:{permissionCatalog:currentCatalog},select:()=>{writes++;}})}],
    'conversation.input.plan':[{module:'@deepseek-ai/dsh-client-ui-plan',locale:'plan',component:Plan}],
  };
  let version = 0; const slotListeners = new Set();
  const slots = {entries:key=>entries[key]||[],getVersion:()=>version,subscribe:(_key,fn)=>{slotListeners.add(fn);return ()=>slotListeners.delete(fn);}};
  const locale = { bind:()=>key=>key };
  const ctx = {sessions:{list,binding:id=>id==='a'?binding:null},modelDirectories:{directoryFor:()=>modelDirectory},
    slots,locale};
  function notifySlots() { version++; for (const fn of slotListeners) fn(); }
  function Fixture() { const info=usePreviewSession(ctx); return React.createElement('div',null,
    React.createElement('b',null,info.modelName||'无模型'),
    React.createElement(OfficialSessionControl,{ctx,session:info,slot:'conversation.input.permission',module:'@deepseek-ai/dsh-client-ui-permission-presets'}),
    React.createElement(OfficialSessionControl,{ctx,session:info,slot:'conversation.input.plan',module:'@deepseek-ai/dsh-client-ui-plan'})); }
  let tree; TestRenderer.act(()=>{tree=TestRenderer.create(React.createElement(Fixture));});
  check('模型、权限来自主会话，关闭计划时不显示计划按钮', tree.root.findByType('b').children[0]==='实际模型' &&
    tree.root.findByType('button').children[0]==='工作区内修改' && tree.root.findAllByType('span').every(node=>!node.children.includes('官方计划')));
  TestRenderer.act(()=>list.set({ byId: { a: { id:'a', retainedBy:{mainView:1} } } }));
  check('同一会话绑定更新列表不重新加载模型或重建官方控件', directorySubscriptions===1 && directoryLoads===1 && mounts===1 && unmounts===0);
  TestRenderer.act(()=>plan.set({active:true,pending:false}));
  check('官方计划组件随投影决定是否展示', tree.root.findAllByType('span').some(node=>node.children.includes('官方计划')));
  TestRenderer.act(()=>{ tree.root.findByType('button').props.onClick(); });
  check('预览不使用官方权限写入回调', writes===0);
  TestRenderer.act(()=>notifySlots());
  check('无关插槽注册变化不重建当前官方控件', mounts===1 && unmounts===0);
  const originalPermission = entries['conversation.input.permission'];
  TestRenderer.act(()=>{ entries['conversation.input.permission']=[]; notifySlots(); });
  check('官方控件卸载后及时移除预览', tree.root.findAllByType('button').length===0);
  TestRenderer.act(()=>{ entries['conversation.input.permission']=originalPermission; notifySlots(); });
  check('官方控件重新注册后恢复预览', tree.root.findAllByType('button').length===1);
  check('官方控件确实被移除和恢复时重新挂载', mounts===2 && unmounts===1);
  TestRenderer.act(()=>{ entries['conversation.input.permission']=[{...originalPermission[0]}]; notifySlots(); });
  check('官方注册项替换时重新挂载', mounts===3 && unmounts===2);
  TestRenderer.act(()=>{
    currentCatalog = replacementCatalog;
    binding = {session:{projections:{faceOf:key => key === 'plan' ? plan : permission}}};
    list.set({ byId: { a: { id:'a', retainedBy:{mainView:1} } } });
  });
  check('相同会话 ID 的新绑定重新解析官方注入数据和模型目录', tree.root.findByType('button').children[0]==='新会话权限' &&
    tree.root.findByType('b').children[0]==='实际模型' && directorySubscriptions===2 && directoryUnsubscriptions===1 && directoryLoads===2);
  TestRenderer.act(()=>list.set({byId:{}}));
  check('主会话释放后不沿用模型或权限', tree.root.findByType('b').children[0]==='无模型' && tree.root.findAllByType('button').length===0);
  TestRenderer.act(()=>tree.unmount());
  check('卸载预览后解除官方插槽和模型目录订阅', slotListeners.size===0 && directoryUnsubscriptions===2);
}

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

section('模型选择器排序标记');
const part = node => node.getAttribute('data-dts-seat-part');
{
  const w = seatWorld();
  const icon = makeSpan(''); w.seat.insertBefore(icon, w.seat.firstChild);
  const seatData = order => ({ visible: true, meter: true, pct: 50, on: true, border: false, glow: false, color: '#123456', textColor: 'red', order });
  w.bridge.setSeatThink(seatData('meter-effort-model'));
  check('排序：模型/档位/竖条各挂 data-dts-seat-part，前缀节点挂 data-dts-seat-prefix，按钮记排序值',
    w.seat.getAttribute('data-dts-seat-order') === 'meter-effort-model' && part(w.model) === 'model' && part(w.effort) === 'effort' &&
    w.seat.children.some(node => part(node) === 'meter') && icon.getAttribute('data-dts-seat-prefix') === '1');
  w.bridge.setSeatThink(seatData(''));
  check('清空排序即摘掉全部标记', w.seat.getAttribute('data-dts-seat-order') === null && part(w.model) === null && part(w.effort) === null &&
    icon.getAttribute('data-dts-seat-prefix') === null && w.seat.children.every(node => part(node) === null));
  w.bridge.dispose();
}

section('菜单行定位：已知席快路径与回退');
/** subtreeSeat = 是否提供「展开席」的子树查询（慢路径）；关闭后只能经已知席定位。 */
function rowWorld({ subtreeSeat }) {
  const composer = makeEl('div'); composer.setAttribute('data-composer-card', '');
  const anchor = makeEl('span'); composer.appendChild(anchor);
  const seat = makeEl('button'); seat.setAttribute('aria-haspopup', 'menu'); seat.setAttribute('aria-expanded', 'true'); seat.setAttribute('aria-controls', 'menu-1');
  seat.isConnected = true; composer.appendChild(seat);
  const model = makeSpan('High'); model.closest = () => seat; seat.appendChild(model);
  const effort = makeSpan('Low'); effort.closest = () => seat; seat.appendChild(effort);
  const label = makeSpan('推理等级'); const row = makeEl('button'); row.setAttribute('role', 'menuitem'); row.appendChild(label);
  row.querySelectorAll = selector => selector === 'span' ? [label] : [];
  const menu = makeEl('div'); menu.setAttribute('data-model-menu', ''); menu.querySelectorAll = selector => selector.includes('menuitem') ? [row] : [];
  const hosts = [];
  composer.querySelectorAll = selector => {
    if (selector.includes('aria-expanded')) return subtreeSeat ? [seat] : [];
    return selector.includes('aria-haspopup') ? [seat] : [];
  };
  const bridge = createMenuBridge({
    doc: { createElement: makeEl, documentElement: { contains: () => true }, getElementById: id => id === 'menu-1' ? menu : null },
    win: { setInterval: () => 1, clearInterval() {} },
    anchor: () => anchor, active: () => true, onChange: host => hosts.push(host),
    seatLabels: () => ['Low', 'High', 'Max'], effortLabel: () => '推理等级',
  });
  bridge.setSeatThink({ visible: true, meter: true, pct: 50, on: true, border: false, glow: false, color: '#123456', textColor: 'red' });
  bridge.start();
  return { bridge, seat, row, hosts };
}
const injected = row => row.children.some(node => node.getAttribute('data-dts-part') === 'host');
{
  const w = rowWorld({ subtreeSeat: false });
  check('席按钮仍在文档里时经已知席直达菜单行，不依赖子树查询', w.hosts.length === 1 && w.hosts[0]?.row === w.row && injected(w.row));
  w.bridge.dispose();
}
{
  const w = rowWorld({ subtreeSeat: true });
  w.seat.isConnected = false; w.row.contains = () => false;   // 席脱离文档 + 跳过稳态短路，逼出 findEffortRow
  w.bridge.scan();
  check('已知席脱离文档时回退到展开席的子树查询并重挂同一行', w.hosts.length === 3 && w.hosts[1] === null && w.hosts[2]?.row === w.row && injected(w.row));
  w.bridge.dispose();
}
{
  const w = rowWorld({ subtreeSeat: true });
  w.seat.setAttribute('aria-expanded', 'false'); w.row.contains = () => false;
  w.bridge.scan();
  check('已知席未展开时直接判定无行并拆容器', w.hosts.length === 2 && w.hosts[1] === null && !injected(w.row));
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
