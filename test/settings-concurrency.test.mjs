import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { UI_PRIMITIVES } from './helpers.mjs';
import { officialLocale } from './official-locale.js';

// The actual editor, persistence and event subscription are bundled together;
// only the host UI primitives are replaced with React test components.
const output = await build({ stdin:{ contents:`
  export { PluginSettingsCard } from './src/client/settings-card.js';
  export { readSettings, writeSettings, resetSettings } from './src/client/settings.js';
  export { setLocaleService } from './src/client/i18n.js';
`, resolveDir:process.cwd(), sourcefile:'settings-concurrency-entry.js' }, bundle:true, write:false,
  format:'cjs', platform:'node', logLevel:'silent', external:['react','react-dom','@deepseek-ai/dsh-client-ui-primitives'] });
const require = createRequire(import.meta.url), module = { exports:{} };
new Function('require', 'module', 'exports', output.outputFiles[0].text)(
  name => name === '@deepseek-ai/dsh-client-ui-primitives' ? UI_PRIMITIVES : require(name), module, module.exports);
const { PluginSettingsCard, readSettings, writeSettings, resetSettings, setLocaleService } = module.exports;
setLocaleService(officialLocale);

const previousWindow = globalThis.window, previousStorage = globalThis.localStorage, previousCustomEvent = globalThis.CustomEvent;
const values = new Map(), listeners = new Map();
let failWrites = false;
globalThis.localStorage = {
  getItem(key) { return values.get(key) ?? null; },
  setItem(key, value) { if (failWrites) throw new Error('storage failure'); values.set(key, String(value)); },
};
globalThis.window = {
  localStorage:globalThis.localStorage,
  addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
  removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
  dispatchEvent(event) { for (const fn of [...(listeners.get(event.type) || [])]) fn(event); },
  matchMedia:() => ({ matches:false, addEventListener() {}, removeEventListener() {} }),
};
globalThis.CustomEvent = class { constructor(type) { this.type = type; } };

let tree;
try {
  TestRenderer.act(() => { tree = TestRenderer.create(React.createElement(React.Fragment, null,
    React.createElement(PluginSettingsCard, { key:'a' }), React.createElement(PluginSettingsCard, { key:'b' }))); });
  const card = n => tree.root.findAllByProps({ 'data-dts-part':'settings-card' })[n];
  const toggle = (n, key) => card(n).findByProps({ 'data-dts-key':key }).findByProps({ role:'switch' }).props.onClick();
  const save = n => card(n).findByProps({ className:'dts-card__save' }).props.onClick();
  const discard = n => card(n).findByProps({ className:'dts-card__discard' }).props.onClick();
  const reset = n => card(n).findAllByType('button').find(node => node.children.includes('恢复默认')).props.onClick();
  const checked = (n, key) => card(n).findByProps({ 'data-dts-key':key }).findByProps({ role:'switch' }).props['aria-checked'];
  const range = (n, label) => card(n).findByProps({ type:'range', 'aria-label':label });
  const changeRange = (n, label, value) => range(n, label).props.onChange({ currentTarget:{ value:String(value) } });
  const color = (n, label) => card(n).findAllByProps({ type:'text', 'aria-label':label })[0];
  const changeColor = (n, label, value) => color(n, label).props.onChange({ currentTarget:{ value } });

  // Both callbacks run in the same batch: the second card has not received the
  // first save as props yet, so persistence must merge its explicit patch.
  TestRenderer.act(() => { toggle(0, 'sliderStops'); toggle(1, 'seatThink'); });
  TestRenderer.act(() => { save(0); save(1); });
  assert.equal(readSettings().sliderStops, false);
  assert.equal(readSettings().seatThink, false);
  assert.equal(checked(0, 'seatThink'), false);
  assert.equal(checked(1, 'sliderStops'), false);

  // A save can update storage before the second editor receives new props.
  // Its later click in the same batch is a new explicit edit, not a no-op.
  TestRenderer.act(() => reset(0));
  TestRenderer.act(() => { toggle(0, 'sliderStops'); toggle(1, 'sliderStops'); });
  TestRenderer.act(() => { save(0); toggle(1, 'sliderStops'); });
  assert.equal(checked(1, 'sliderStops'), true, 'same-batch edits must use the latest stored value');
  assert.equal(card(1).findByProps({ className:'dts-card__save' }).props.disabled, false);
  TestRenderer.act(() => save(1));
  assert.equal(readSettings().sliderStops, true, 'the later explicit edit must be saved');

  // Theme fields follow the same rule: returning to the old saved value is an
  // explicit edit when another editor has just saved a different value.
  TestRenderer.act(() => reset(0));
  TestRenderer.act(() => { changeRange(0, '档位动效 速度', 3); changeRange(1, '档位动效 速度', 2); });
  TestRenderer.act(() => { save(0); changeRange(1, '档位动效 速度', 1); });
  assert.equal(range(1, '档位动效 速度').props.value, 1, 'theme edits must use the latest stored value');
  assert.equal(card(1).findByProps({ className:'dts-card__save' }).props.disabled, false);
  TestRenderer.act(() => save(1));
  assert.equal(readSettings().theme.bubbles.speed, 1, 'the explicit theme edit must be saved');

  // Storage can change before its event arrives. An edit made meanwhile and
  // equal to the stale saved value must survive the event and remain savable.
  TestRenderer.act(() => reset(0));
  TestRenderer.act(() => changeRange(1, '档位动效 速度', 2));
  const externalSpeed = JSON.parse(JSON.stringify(readSettings()));
  externalSpeed.theme.bubbles.speed = 3;
  values.set('dsh-think-slider.settings', JSON.stringify(externalSpeed));
  TestRenderer.act(() => changeRange(1, '档位动效 速度', 1));
  TestRenderer.act(() => window.dispatchEvent({ type:'storage', key:'dsh-think-slider.settings' }));
  assert.equal(range(1, '档位动效 速度').props.value, 1, 'an edit made before the storage event must survive it');
  assert.equal(card(1).findByProps({ className:'dts-card__save' }).props.disabled, false);
  TestRenderer.act(() => save(1));
  assert.equal(readSettings().theme.bubbles.speed, 1, 'the edit made before the storage event must be saved');

  TestRenderer.act(() => reset(0));
  TestRenderer.act(() => { changeRange(0, '档位动效 数量', 21); changeRange(1, '档位动效 速度', 2); });
  TestRenderer.act(() => save(0));
  assert.equal(range(1, '档位动效 数量').props.value, 21, 'other saved fields should update in the pending draft');
  assert.equal(range(1, '档位动效 速度').props.value, 2, 'the local draft should remain visible');
  TestRenderer.act(() => save(1));
  assert.equal(readSettings().theme.bubbles.count, 21);
  assert.equal(readSettings().theme.bubbles.speed, 2);

  TestRenderer.act(() => reset(0));
  TestRenderer.act(() => { changeColor(0, '颜色 浅色', '#123456'); changeColor(1, '颜色 深色', '#abcdef'); });
  TestRenderer.act(() => { save(0); save(1); });
  assert.equal(readSettings().theme.effort.from, '#123456');
  assert.equal(readSettings().theme.effort.fromDark, '#abcdef');

  TestRenderer.act(() => reset(0));
  TestRenderer.act(() => { changeRange(0, '档位动效 速度', 2); changeRange(1, '档位动效 速度', 3); });
  TestRenderer.act(() => { save(0); save(1); });
  assert.equal(readSettings().theme.bubbles.speed, 3, 'same-field conflicts should use the last save');

  TestRenderer.act(() => reset(0));
  TestRenderer.act(() => { changeRange(1, '档位动效 速度', 2); changeRange(1, '档位动效 速度', 1); });
  assert.equal(card(1).findByProps({ className:'dts-card__save' }).props.disabled, true, 'returning to saved value should clear the edit');
  TestRenderer.act(() => changeRange(0, '档位动效 速度', 3));
  TestRenderer.act(() => save(0));
  assert.equal(range(1, '档位动效 速度').props.value, 3, 'cleared edits should follow subsequent saves');

  // A fresh storage value may arrive before the storage event and React render.
  TestRenderer.act(() => reset(0));
  TestRenderer.act(() => changeRange(1, '档位动效 速度', 2));
  const external = JSON.parse(JSON.stringify(readSettings()));
  external.theme.bubbles.count = 17;
  values.set('dsh-think-slider.settings', JSON.stringify(external));
  TestRenderer.act(() => save(1));
  assert.equal(readSettings().theme.bubbles.count, 17, 'save must reread the latest stored snapshot');
  assert.equal(readSettings().theme.bubbles.speed, 2);

  TestRenderer.act(() => reset(0));
  TestRenderer.act(() => { toggle(0, 'sliderStops'); toggle(1, 'seatThink'); });
  TestRenderer.act(() => save(0));
  TestRenderer.act(() => discard(1));
  assert.equal(checked(1, 'sliderStops'), false);
  assert.equal(checked(1, 'seatThink'), true);
  assert.equal(readSettings().seatThink, true);

  // Failed saves retain the edits; another editor can reset before retrying.
  TestRenderer.act(() => { changeRange(1, '档位动效 速度', 2); });
  failWrites = true;
  TestRenderer.act(() => save(1));
  assert.equal(card(1).findAllByProps({role:'alert'}).length, 1);
  assert.equal(range(1, '档位动效 速度').props.value, 2);
  failWrites = false;
  TestRenderer.act(() => reset(0));
  assert.equal(range(1, '档位动效 速度').props.value, 2);
  TestRenderer.act(() => save(1));
  assert.equal(card(1).findAllByProps({role:'alert'}).length, 0);
  assert.equal(readSettings().theme.bubbles.speed, 2);
  assert.equal(readSettings().sliderStops, true);

  // A failed save becomes successful from this editor's point of view if
  // another editor subsequently saves the same pending value.
  TestRenderer.act(() => reset(0));
  TestRenderer.act(() => { changeRange(0, '档位动效 速度', 2); changeRange(1, '档位动效 速度', 2); });
  failWrites = true;
  TestRenderer.act(() => save(1));
  assert.equal(card(1).findAllByProps({role:'alert'}).length, 1);
  failWrites = false;
  TestRenderer.act(() => save(0));
  assert.equal(card(1).findByProps({ className:'dts-card__save' }).props.disabled, true);
  assert.equal(card(1).findAllByProps({role:'alert'}).length, 0, 'an externally confirmed draft must clear its failed-save warning');

  // Selecting a preset explicitly chooses all theme fields. A later save from
  // that editor must apply those values while preserving unrelated switches.
  TestRenderer.act(() => reset(0));
  TestRenderer.act(() => card(1).findByProps({ 'data-dts-preset':'preset:zcode' }).props.onClick());
  TestRenderer.act(() => { changeRange(0, '档位动效 数量', 8); toggle(0, 'seatThink'); });
  TestRenderer.act(() => save(0));
  TestRenderer.act(() => save(1));
  assert.equal(readSettings().activeThemeId, 'preset:zcode');
  assert.equal(readSettings().theme.bubbles.count, 12);
  assert.equal(readSettings().seatThink, false);

  // Matching a draft in another page acknowledges that field, while a
  // different local edit remains pending.
  TestRenderer.act(() => reset(0));
  TestRenderer.act(() => { toggle(0, 'sliderStops'); toggle(1, 'sliderStops'); toggle(1, 'seatThink'); });
  TestRenderer.act(() => save(0));
  assert.equal(checked(1, 'sliderStops'), false);
  TestRenderer.act(() => toggle(0, 'sliderStops'));
  TestRenderer.act(() => save(0));
  assert.equal(checked(1, 'sliderStops'), true, 'a confirmed draft field must follow later external changes');
  TestRenderer.act(() => save(1));
  assert.equal(readSettings().sliderStops, true, 'saving another draft field must not restore an acknowledged value');
  assert.equal(readSettings().seatThink, false);

  // Choosing the already applied preset cannot leave an invisible override.
  TestRenderer.act(() => reset(0));
  TestRenderer.act(() => card(1).findByProps({ 'data-dts-preset':'preset:highspeed' }).props.onClick());
  assert.equal(card(1).findByProps({ className:'dts-card__save' }).props.disabled, true);
  TestRenderer.act(() => changeRange(0, '档位动效 数量', 17));
  TestRenderer.act(() => save(0));
  assert.equal(range(1, '档位动效 数量').props.value, 17, 'a no-op preset should not revive after an external update');
  assert.equal(card(1).findByProps({ className:'dts-card__save' }).props.disabled, true);

  // A preset is one explicit whole-theme choice. A subsequent explicit edit
  // back to the original saved value must remain part of that choice.
  TestRenderer.act(() => reset(0));
  TestRenderer.act(() => card(1).findByProps({ 'data-dts-preset':'preset:zcode' }).props.onClick());
  TestRenderer.act(() => changeRange(1, '档位动效 速度', 2));
  TestRenderer.act(() => changeRange(1, '档位动效 速度', 1));
  TestRenderer.act(() => changeRange(0, '档位动效 速度', 3));
  TestRenderer.act(() => save(0));
  assert.equal(range(1, '档位动效 速度').props.value, 1, 'the explicit preset edit should survive an external change');
  TestRenderer.act(() => save(1));
  assert.equal(readSettings().theme.bubbles.speed, 1, 'saving the preset must retain the explicit edit');

  // A whole preset applied elsewhere acknowledges the pending choice without
  // abandoning unrelated local edits.
  TestRenderer.act(() => reset(0));
  TestRenderer.act(() => {
    card(0).findByProps({ 'data-dts-preset':'preset:zcode' }).props.onClick();
    card(1).findByProps({ 'data-dts-preset':'preset:zcode' }).props.onClick();
    toggle(1, 'seatThink');
  });
  TestRenderer.act(() => save(0));
  assert.equal(card(1).findByProps({ className:'dts-card__save' }).props.disabled, false, 'unrelated local edits remain pending');
  TestRenderer.act(() => changeRange(0, '档位动效 数量', 7));
  TestRenderer.act(() => save(0));
  assert.equal(range(1, '档位动效 数量').props.value, 7, 'an acknowledged preset must not override subsequent theme changes');
  TestRenderer.act(() => save(1));
  assert.equal(readSettings().theme.bubbles.count, 7);
  assert.equal(readSettings().seatThink, false);

  TestRenderer.act(() => tree.unmount());
  assert.equal([...listeners.values()].every(group => group.size === 0), true);
  console.log('settings concurrency: drafts merge with latest stored fields, presets and cleanup passed');
} finally {
  if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow;
  if (previousStorage === undefined) delete globalThis.localStorage; else globalThis.localStorage = previousStorage;
  if (previousCustomEvent === undefined) delete globalThis.CustomEvent; else globalThis.CustomEvent = previousCustomEvent;
}
