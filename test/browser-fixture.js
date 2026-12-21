import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { HighSpeedPanel } from '../src/client/components.js';
import { installStyles } from '../src/client/styles.js';
import { writeSettings } from '../src/client/settings.js';

// DSH rc.1/rc.4 的模型按钮与菜单结构；数据和保存由可控目录替代。
const composer = document.querySelector('[data-composer-card]');
const seat = document.querySelector('#seat');
const menu = document.querySelector('#menu');
let snapshot = {
  status: 'ready', current: { provider: 'p', model: 'm', reasoningEffort: 'low' }, pending: null,
  groups: [{ id: 'p', models: [{ id: 'm', name: 'High', reasoning: { efforts: [
    { id: 'low', name: 'Low' }, { id: 'high', name: 'High' }, { id: 'max', name: 'Max' },
  ] } }] }],
};
const listeners = new Set();
const calls = [];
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
window.fixture = { composer, seat, menu, calls,
  setColorSpace(space) { writeSettings({ sliderBubbles: false, theme: { effort: {
    mode: 'gradient', space, from: '#ff0000', to: '#00ff00',
  } } }); },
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
  destroy: () => root.unmount(),
};
