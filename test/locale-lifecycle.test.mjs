import assert from "node:assert/strict";
import { createRequire } from "node:module";
import React from "react";
import { renderToString } from "react-dom/server";
import { BUNDLE, evaluateBundle, makeRequireShim } from "./helpers.mjs";

const plugin = evaluateBundle(BUNDLE, {}, makeRequireShim(createRequire(import.meta.url)("react-dom")));
const registered = new Map();
const locale = {
  register(namespace, dictionaries) {
    if (registered.has(namespace)) throw new Error("duplicate locale registration");
    registered.set(namespace, dictionaries);
    return () => registered.delete(namespace);
  },
  active: "fr",
  bind(namespace) {
    return (key) => registered.get(namespace)?.[this.active]?.[key] ?? registered.get("common")?.[this.active]?.[key] ?? key;
  },
};

for (let cycle = 0; cycle < 2; cycle++) {
  const disposers = [];
  plugin.apply({
    locale,
    effect(setup) { const dispose = setup(); if (typeof dispose === "function") disposers.push(dispose); },
    slots: { inject() {} },
  });
  assert.equal(locale.bind("dsh-think-slider")("样式预设"), "Préréglage de style");
  for (const dispose of disposers.reverse()) dispose();
  assert.equal(registered.size, 0, "locale dictionaries must be removed on disable");
}

plugin.apply({ locale: { register() {}, bind() { return () => "stale translation"; } }, slots: { inject() {} } });
assert.equal(plugin.__internals.translate("样式预设"), "stale translation");
plugin.apply({ slots: { inject() {} } });
assert.equal(plugin.__internals.translate("样式预设"), "样式预设", "re-enable without locale must not reuse the previous translator");

const official = {
  common: { save: "Official save" },
  trajectory: { "tab.preview": "Official preview" },
  model: { "menu.effort": "Official effort", "effort.providerDefault": "Official default level", "trigger.fallback": "Official model prompt" },
  "settings.theme": { "appearance.title": "Official appearance", "appearance.light": "Official light", "appearance.dark": "Official dark", "appearance.system": "Official system", "fontFamily.placeholder": "Official default" },
  settings: { "developerTools.error": "Official save error" },
  "fileActions": { "menu.saved": "Official saved" },
  "schedule.manager": { "rule.cancel": "Official discard" },
  "settings.agentLoop": { reset: "Official reset" },
};
for (const [name, dictionary] of Object.entries(official)) registered.set(name, { fr: dictionary });
const disposers = [];
plugin.apply({ locale, effect(setup) { const dispose = setup(); if (typeof dispose === "function") disposers.push(dispose); }, slots: { inject() {} } });
const translate = plugin.__internals.translate;
const expected = {
  "保存": "Official save", "预览": "Official preview", "思考档位": "Official effort", "默认档位": "Official default level", "请选择模型": "Official model prompt",
  "外观": "Official appearance", "浅色": "Official light", "深色": "Official dark", "跟随系统": "Official system", "默认": "Official default",
  "保存失败，请重试": "Official save error", "已保存": "Official saved", "放弃": "Official discard", "恢复默认": "Official reset",
};
for (const dictionary of Object.values(registered.get("dsh-think-slider"))) {
  for (const key of Object.keys(expected)) {
    assert.equal(Object.hasOwn(dictionary, key), false, `${key} is not duplicated in plugin dictionaries`);
  }
}
for (const [key, value] of Object.entries(expected)) assert.equal(translate(key), value, `${key} should use DSH vocabulary`);
registered.delete("trajectory");
assert.equal(translate("预览"), "预览", "missing trajectory dictionary falls back to the source label");
registered.set("trajectory", { fr: { "tab.preview": "Official preview restored" } });
assert.equal(translate("预览"), "Official preview restored", "late trajectory registration is used");
registered.delete("settings.theme");
assert.equal(translate("浅色"), "浅色", "missing theme dictionary falls back to the source label");
assert.equal(translate("深色"), "深色", "missing theme dictionary falls back to the source label");
assert.equal(translate("外观"), "外观", "missing theme dictionary falls back to the source label");
registered.set("settings.theme", { fr: { "appearance.title": "New official appearance" } });
assert.equal(translate("外观"), "New official appearance", "late official registration is used");
registered.delete("settings");
assert.equal(translate("保存失败，请重试"), "保存失败，请重试", "missing settings dictionary falls back to the source label");
locale.active = "ja";
registered.set("settings.theme", { ja: { "appearance.title": "公式の外観" } });
assert.equal(translate("外观"), "公式の外観", "active locale is read on each translation");
locale.active = "zh";
registered.set("trajectory", { zh: { "tab.preview": "预览" } });
registered.set("model", { zh: { "menu.effort": "推理等级", "trigger.fallback": "请选择模型" } });
registered.set("settings.theme", { zh: { "appearance.title": "外观", "appearance.light": "浅色", "appearance.dark": "深色", "appearance.system": "跟随系统", "fontFamily.placeholder": "默认" } });
const card = renderToString(React.createElement(plugin.__internals.PluginSettingsCard));
assert.match(card, />推理等级</, "settings use the official reasoning label");
assert.match(card, />预览</, "settings use the official preview label");
assert.match(card, /aria-label="外观"/);
assert.match(card, />浅色</);
assert.match(card, />深色</);
assert.match(card, />跟随系统</);
assert.match(card, /aria-label="输入框 辉光 深色"/);
assert.doesNotMatch(card, /浅色模式|深色模式/);
for (const dispose of disposers.reverse()) dispose();
console.log("locale lifecycle: enable/disable/re-enable and official vocabulary passed");
