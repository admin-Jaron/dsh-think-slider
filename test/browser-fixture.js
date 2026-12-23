import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { HighSpeedPanel } from '../src/client/components.js';
import { installStyles } from '../src/client/styles.js';
import { writeSettings } from '../src/client/settings.js';
import { PluginSettingsCard } from '../src/client/settings-card.js';
import { setLocaleService } from '../src/client/i18n.js';
import { officialLocale } from './official-locale.js';

// DSH rc.1/rc.4 的模型按钮与菜单结构；数据和保存由可控目录替代。
const composer = document.querySelector('[data-composer-card]');
const seat = document.querySelector('#seat');
const menu = document.querySelector('#menu');
let effortLabel = officialLocale.bind('model')('menu.effort');
setLocaleService({ ...officialLocale, bind: namespace => namespace === 'model'
  ? (key, params) => key === 'menu.effort' ? effortLabel : officialLocale.bind(namespace)(key, params)
  : officialLocale.bind(namespace) });
let snapshot = {
  status: 'ready', current: { provider: 'p', model: 'm', reasoningEffort: 'low' }, pending: null,
  groups: [{ id: 'p', models: [{ id: 'm', name: 'High', badge: { text: 'Test badge', tone: 'info' }, reasoning: { efforts: [
    { id: 'low', name: 'Low' }, { id: 'high', name: 'High' }, { id: 'max', name: 'Max' },
  ] } }] }],
};
const listeners = new Set();
const calls = [];
function source(value) { const listeners = new Set(); return { getSnapshot: () => value,
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  set(next) { value = next; for (const fn of listeners) fn(); } }; }
const plan = source({ active:false, pending:false });
const permissions = source({ currentValue:'workspace-write' });
const permissionCatalog = source({ value:{ options:[{ value:'workspace-write', name:'Workspace Write' }] } });
const session = { projections:{ faceOf: key => key === 'plan' ? plan : permissions } };
const list = source({ byId:{ 'browser-test': { id:'browser-test', retainedBy:{mainView:1} } } });
const directory = {
  store: { getSnapshot: () => snapshot, subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); } },
  load() { return Promise.resolve(); },
  select(selection) {
    calls.push(selection.reasoningEffort);
    snapshot = { ...snapshot, current: selection };
    const label = { low: 'Low', high: 'High', max: 'Max' }[selection.reasoningEffort];
    document.querySelector('#effort').textContent = label;
    document.querySelector('#row-value').textContent = label;
    for (const fn of listeners) fn();
    return Promise.resolve({ ok: true });
  },
};
installStyles();
const root = createRoot(document.querySelector('#plugin'));
root.render(React.createElement(HighSpeedPanel, {
  sessionId: 'browser-test', __ctx: { modelDirectories: { directoryFor: () => directory } },
}));
let previewRoot = createRoot(document.querySelector('#preview'));
const controls = {
  'conversation.input.permission': [{ module:'@deepseek-ai/dsh-client-ui-permission-presets', locale:'permission.access',
    inject:() => ({hooks:{permissionCatalog},select:() => { calls.push('unexpected-permission-write'); }}),
    component: ({useProjection,usePermissionCatalog,select}) => {
      const current=useProjection('permissions'), catalog=usePermissionCatalog(s=>s.value);
      return current && catalog ? React.createElement('button',{'data-test':'official-permission',title:'Permission help',onClick:()=>select('other')},catalog.options.find(x=>x.value===current.currentValue)?.name) : null;
    } }],
  'conversation.input.plan': [{ module:'@deepseek-ai/dsh-client-ui-plan',locale:'plan',
    component: ({useProjection}) => { const value=useProjection('plan'); return value && (value.pending ? !value.active : value.active)
      ? React.createElement('button',{'data-test':'official-plan'},'Official plan') : null; } }],
};
const previewCtx = { sessions:{list,binding:id => id === 'browser-test' ? {session} : null},
  modelDirectories:{directoryFor:()=>directory}, slots:{entries:key=>controls[key]||[]}, locale:{bind:()=>key=>key,resolveText:text=>text} };
const binding = { session };
previewCtx.sessions.binding = id => id === 'browser-test' ? binding : null;
previewRoot.render(React.createElement(PluginSettingsCard,{__ctx:previewCtx}));
let secondary = null;
window.fixture = { composer, seat, menu, calls,
  setIndicator: value => writeSettings({ seatThink: value }),
  setEffortLabel(value) { effortLabel = value; },
  setEffort(value) {
    snapshot = { ...snapshot, current: { ...snapshot.current, reasoningEffort: value } };
    const label = { low:'Low', high:'High', max:'Max' }[value];
    document.querySelector('#effort').textContent = label;
    document.querySelector('#row-value').textContent = label;
    for (const fn of listeners) fn();
  },
  mountSecondary() {
    const container = document.createElement('div');
    container.innerHTML = `<div data-composer-card style="width:320px;margin:30px;padding:8px">
      <button id="seat2" aria-haspopup="menu" aria-expanded="true" aria-controls="menu2">
        <span><span data-provider-id="p" data-model-id="m">High</span></span><span id="effort2">Low</span>
      </button><div id="plugin2"></div></div>
      <div id="menu2" data-model-menu><button id="row2" role="menuitem"><span>推理等级</span><span id="row-value2">Low</span></button></div>`;
    document.body.appendChild(container);
    let local = { ...snapshot, current: { ...snapshot.current, reasoningEffort:'low' } };
    const subscribers = new Set(), localCalls = [];
    const localDirectory = {
      store:{ getSnapshot:()=>local, subscribe(fn) { subscribers.add(fn); return ()=>subscribers.delete(fn); } },
      load:()=>Promise.resolve(),
      select(selection) {
        localCalls.push(selection.reasoningEffort);
        local = { ...local, current:selection };
        const label = { low:'Low', high:'High', max:'Max' }[selection.reasoningEffort];
        document.querySelector('#effort2').textContent = label;
        document.querySelector('#row-value2').textContent = label;
        for (const fn of subscribers) fn();
        return Promise.resolve({ok:true});
      },
    };
    const localRoot = createRoot(document.querySelector('#plugin2'));
    localRoot.render(React.createElement(HighSpeedPanel, { sessionId:'secondary', __ctx:{ modelDirectories:{directoryFor:()=>localDirectory} } }));
    secondary = { root:localRoot, container, calls:localCalls };
  },
  secondaryCalls: () => secondary.calls,
  unmountSecondary() { secondary.root.unmount(); secondary.container.remove(); secondary = null; },
  setSeatOrder: value => writeSettings({ seatOrder: value }),
  setSeatDecorations: value => writeSettings({ seatThink: value, seatTextColor: value,
    theme: { seat: { borderOn: value, glowOn: value } } }),
  setPlan: value => plan.set(value), clearSession: () => list.set({byId:{}}),
  restoreSession: () => list.set({byId:{ 'browser-test': { id:'browser-test', retainedBy:{mainView:1} } }}),
  setColorSpace(space) { writeSettings({ sliderBubbles: false, theme: { effort: {
    mode: 'gradient', space, from: '#ff0000', to: '#00ff00',
  } } }); },
  setBubbleMotion(motion) { writeSettings({ sliderBubbles: true, sliderMotion: motion, theme: { bubbles: { threshold: 0 } } }); },
  setBubbleFlow(patch, motion = 'follow') { writeSettings({ sliderBubbles: true, sliderMotion: motion, theme: { bubbles: Object.assign({ threshold: 0, countFade: true, speedFade: true }, patch) } }); },
  setEffectColors() { writeSettings({ sliderBubbles: true, theme: {
    bubbles: { threshold: 50 }, maxGradient: { follow: false, mode: 'gradient', from: '#0000ff', to: '#ff00ff' },
  } }); },
  setLevelColors() { writeSettings({ sliderBubbles: true, theme: {
    effort: { mode: 'level', space: 'srgb', from: '#ff0000', to: '#00ff00' },
    bubbles: { threshold: 50 }, maxGradient: { follow: false, mode: 'level', from: '#0000ff', to: '#ffffff' },
  } }); },
  setMeterGradient(mode) { writeSettings({ sliderBubbles: false, theme: {
    effort: { mode: 'gradient', space: 'srgb', from: '#ff0000', to: '#00ff00' },
    meter: { mode, from: '#ff0000', to: '#00ff00' },
  } }); },
  reloadPreview() {
    previewRoot.unmount();
    previewRoot = createRoot(document.querySelector('#preview'));
    previewRoot.render(React.createElement(PluginSettingsCard, { __ctx:previewCtx }));
  },
  destroy: () => { previewRoot.unmount(); root.unmount(); },
};
