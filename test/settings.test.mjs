import { createRequire } from 'node:module';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { bindOfficialLocale } from './official-locale.js';
import { check, section, finish, evaluateBundle, BUNDLE, makeRequireShim } from './helpers.mjs';

const require = createRequire(import.meta.url);
const requireShim = makeRequireShim(require('react-dom'));
globalThis.CustomEvent = class CustomEvent { constructor(type) { this.type = type; } };
const key = 'dsh-think-slider.settings';
const values = new Map();
let failWrites = false;
const storage = {
  getItem(name) { return values.get(name) ?? null; },
  setItem(name, value) { if (failWrites) throw new Error('quota'); values.set(name, String(value)); },
  removeItem(name) { values.delete(name); },
};
function makeWindow() {
  const listeners = new Map();
  return {
    localStorage: storage,
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
    dispatchEvent(event) { for (const fn of [...(listeners.get(event.type) ?? [])]) fn(event); },
    count(type) { return listeners.get(type)?.size ?? 0; },
  };
}
const winA = makeWindow(), winB = makeWindow();
const a = bindOfficialLocale(evaluateBundle(BUNDLE, winA, requireShim)).__internals;
const b = bindOfficialLocale(evaluateBundle(BUNDLE, winB, requireShim)).__internals;

section('保存失败与恢复');
let card;
TestRenderer.act(() => { card = TestRenderer.create(React.createElement(a.PluginSettingsCard)); });
const segment = choice => card.root.findByProps({ role: 'group', 'aria-label': '档位动效 流动方式' }).findAllByType('button').find(node => node.children.includes(choice));
const save = () => card.root.findByProps({ className: 'dts-card__save' });
const reset = () => card.root.findAllByType('button').find(node => node.children.includes('恢复默认'));
const alert = () => card.root.findAllByProps({ role: 'alert' });
TestRenderer.act(() => segment('平缓').props.onClick());
failWrites = true;
TestRenderer.act(() => save().props.onClick());
check('保存失败显示错误，草稿保留且会话设置不变', alert()[0].children.join('') === '保存失败，请重试' && segment('平缓').props['aria-pressed'] === true && a.readSettings().theme.bubbles.rhythm === 'highspeed' && values.size === 0 && !save().props.disabled);
TestRenderer.act(() => reset().props.onClick());
check('恢复默认失败也保留草稿和已保存设置', alert().length === 1 && segment('平缓').props['aria-pressed'] === true && a.readSettings().theme.bubbles.rhythm === 'highspeed');
failWrites = false;
TestRenderer.act(() => save().props.onClick());
check('重试成功后持久化、生效并清除错误', alert().length === 0 && a.readSettings().theme.bubbles.rhythm === 'default' && JSON.parse(values.get(key)).theme.bubbles.rhythm === 'default' && save().props.disabled);
failWrites = true;
TestRenderer.act(() => reset().props.onClick());
check('已保存配置的重置失败不会改变实际设置', alert().length === 1 && a.readSettings().theme.bubbles.rhythm === 'default');
failWrites = false;
TestRenderer.act(() => reset().props.onClick());
check('重置重试成功后恢复默认并清除错误', alert().length === 0 && a.readSettings().theme.bubbles.rhythm === 'highspeed');
TestRenderer.act(() => card.unmount());
check('卸载设置卡片后取消 storage 订阅', winA.count('storage') === 0);

section('窗口之间的设置同步');
let cardB;
TestRenderer.act(() => { cardB = TestRenderer.create(React.createElement(b.PluginSettingsCard)); });
const before = b.readSettings();
TestRenderer.act(() => a.writeSettings({ sliderStops: false }));
TestRenderer.act(() => winB.dispatchEvent({ type: 'storage', key, storageArea: storage }));
check('接收设置键事件后刷新配置和已打开的设置卡片', b.readSettings().sliderStops === false && b.readSettings() !== before && cardB.root.findByProps({ 'aria-label': '档位圆点' }).props['aria-checked'] === false);
const stable = b.readSettings();
TestRenderer.act(() => winB.dispatchEvent({ type: 'storage', key: 'another-key', storageArea: storage }));
check('无关键不会更换设置快照', b.readSettings() === stable);
TestRenderer.act(() => cardB.unmount());
TestRenderer.act(() => a.writeSettings({ sliderStops: true }));
check('无订阅期间的更改会在下次读取时同步', b.readSettings().sliderStops === true);
TestRenderer.act(() => { cardB = TestRenderer.create(React.createElement(b.PluginSettingsCard)); });
TestRenderer.act(() => a.writeSettings({ sliderStops: false }));
TestRenderer.act(() => winB.dispatchEvent({ type: 'storage', key, storageArea: storage }));
storage.removeItem(key);
TestRenderer.act(() => winB.dispatchEvent({ type: 'storage', key: null, storageArea: storage }));
check('存储清空事件恢复默认配置', b.readSettings().sliderStops === true && b.readSettings().theme.bubbles.rhythm === 'highspeed');
TestRenderer.act(() => cardB.unmount());
check('跨窗口监听在卸载后清理', winB.count('storage') === 0);

section('档位滑杆 拖动方式');
let motionCard;
TestRenderer.act(() => { motionCard = TestRenderer.create(React.createElement(a.PluginSettingsCard)); });
const motionChoice = label => motionCard.root.findByProps({ role: 'group', 'aria-label': '档位滑杆 拖动方式' }).findAllByType('button').find(node => node.children.includes(label));
check('旧配置默认逐档吸附', a.readSettings().sliderMotion === 'snap' && motionChoice('逐档吸附').props['aria-pressed']);
TestRenderer.act(() => motionChoice('跟随指针').props.onClick());
check('修改只进入预览草稿', motionChoice('跟随指针').props['aria-pressed'] && a.readSettings().sliderMotion === 'snap');
TestRenderer.act(() => motionCard.root.findByProps({ className: 'dts-card__save' }).props.onClick());
check('保存后跨实例读取拖动方式', a.readSettings().sliderMotion === 'follow' && b.readSettings().sliderMotion === 'follow');
TestRenderer.act(() => a.writeSettings({ sliderMotion: 'invalid' }));
check('非法拖动方式回到逐档吸附', a.readSettings().sliderMotion === 'snap');
TestRenderer.act(() => motionCard.unmount());

section('模型选择器顺序');
check('默认使用档位、指示条、模型顺序', a.readSettings().seatOrder === 'effort-meter-model');
TestRenderer.act(() => a.writeSettings({ seatOrder: 'model-meter-effort' }));
check('顺序跨实例保存', b.readSettings().seatOrder === 'model-meter-effort');
TestRenderer.act(() => a.writeSettings({ seatOrder: 'model-model-effort' }));
check('重复或缺少项目时回到默认顺序', a.readSettings().seatOrder === 'effort-meter-model');

section('旧设置保存为当前格式');
values.set(key, JSON.stringify({ v: 3, theme: { effort: { from: '#123456', to: '#abcdef' }, maxGradient: { threshold: 20 } }, sliderGradientThreshold: 10 }));
check('缺少菜单文字和动效配色开关时采用新默认值', a.readSettings().menuTextColor === true && a.readSettings().theme.maxGradient.follow === false);
TestRenderer.act(() => a.writeSettings({ sliderStops: false }));
const saved = JSON.parse(values.get(key));
check('保存后写入当前格式并移除旧阈值', saved.menuTextColor === true && saved.theme.maxGradient.follow === false &&
  !Object.hasOwn(saved, 'sliderGradientThreshold') && !Object.hasOwn(saved.theme.maxGradient, 'threshold') &&
  saved.theme.effort.fromDark === '#123456' && typeof saved.theme.composer.glowDark === 'string');
section('逐档变色存储');
TestRenderer.act(() => a.writeSettings({ theme: { effort: { mode: 'level' }, maxGradient: { mode: 'level' } } }));
const levelSaved = JSON.parse(values.get(key));
check('基础和动效逐档模式写入当前配置', levelSaved.theme.effort.mode === 'level' && levelSaved.theme.maxGradient.mode === 'level');
check('新的工厂实例重新读取后仍保留两种逐档模式', b.readSettings().theme.effort.mode === 'level' && b.readSettings().theme.maxGradient.mode === 'level');
finish();
