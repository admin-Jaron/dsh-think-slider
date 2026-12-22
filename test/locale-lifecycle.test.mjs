import assert from "node:assert/strict";
import { createRequire } from "node:module";
import React from "react";
import { renderToString } from "react-dom/server";
import TestRenderer from "react-test-renderer";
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
    return (key, params) => {
      const text = registered.get(namespace)?.[this.active]?.[key] ?? registered.get("common")?.[this.active]?.[key] ?? key;
      return params ? text.replace(/\{(\w+)\}/g, (_, name) => params[name] ?? "") : text;
    };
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
assert.equal(plugin.__internals.translate("输入框占位"), "placeholder.default", "no locale service exposes the official key");
assert.equal(plugin.__internals.translate("计划输入框占位"), "placeholder.plan", "no locale service exposes the official plan placeholder key");

const official = {
  common: { save: "Official save" },
  "settings.models": { modelReasoningLevel: "Official level", modelName: "Official model name" },
  conversation: { "placeholder.default": "Official placeholder", "placeholder.plan": "Official plan placeholder", "input.commands": "Official commands", "input.send": "Official send" },
  model: { "menu.effort": "Official effort", "effort.providerDefault": "Official default level", "trigger.fallback": "Official model prompt", "trigger.loading": "Official loading" },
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
  "输入框占位": "Official placeholder", "计划输入框占位": "Official plan placeholder", "添加文件或调用指令": "Official commands", "发送消息": "Official send", "模型加载中": "Official loading",
  "档位": "Official level", "模型名称": "Official model name", "保存": "Official save", "思考档位": "Official effort", "默认档位": "Official default level", "请选择模型": "Official model prompt",
  "浅色": "Official light", "深色": "Official dark", "跟随系统": "Official system",
  "保存失败，请重试": "Official save error", "已保存": "Official saved", "放弃": "Official discard", "恢复默认": "Official reset",
};
const removedA11yOnlyKeys = ["档位文字配色", "档位文字颜色", "颜色区间", "竖条配色", "动效速度", "动效流动方式", "动效数量", "动效阈值", "滑杆拖动方式"];
for (const dictionary of Object.values(registered.get("dsh-think-slider"))) {
  for (const key of removedA11yOnlyKeys) assert.equal(Object.hasOwn(dictionary, key), false, `${key} no longer has a separate translation`);
  for (const key of ["起始色", "结束色"]) assert.equal(Object.hasOwn(dictionary, key), true, `${key} distinguishes the color pair`);
}
for (const dictionary of Object.values(registered.get("dsh-think-slider"))) {
  for (const key of Object.keys(expected)) {
    assert.equal(Object.hasOwn(dictionary, key), false, `${key} is not duplicated in plugin dictionaries`);
  }
}
for (const [key, value] of Object.entries(expected)) assert.equal(translate(key), value, `${key} should use DSH vocabulary`);
assert.equal(translate("默认"), "Par défaut", "style preset must not use the font default translation");
registered.delete("conversation");
assert.equal(translate("输入框占位"), "placeholder.default", "missing official placeholder is not replaced by plugin copy");
assert.equal(translate("计划输入框占位"), "placeholder.plan", "missing official plan placeholder is not replaced by plugin copy");
registered.set("conversation", { fr: official.conversation });
assert.equal(translate("输入框占位"), "Official placeholder", "restored official dictionary takes effect");
const originalBind = locale.bind;
locale.bind = () => { throw new Error("locale unavailable"); };
assert.equal(translate("发送消息"), "input.send", "official lookup failure must not use plugin translations");
locale.bind = originalBind;
registered.delete("settings.theme");
assert.equal(translate("浅色"), "appearance.light", "missing official dictionary exposes the key");
assert.equal(translate("深色"), "appearance.dark", "missing official dictionary exposes the key");
registered.set("settings.theme", { fr: { "appearance.light": "New official light" } });
assert.equal(translate("浅色"), "New official light", "late official registration is used");
registered.delete("settings");
assert.equal(translate("保存失败，请重试"), "developerTools.error", "missing official dictionary exposes the key");
locale.active = "ja";
registered.set("settings.theme", { ja: { "appearance.light": "公式のライト" } });
assert.equal(translate("浅色"), "公式のライト", "active locale is read on each translation");
locale.active = "zh";
registered.set("settings.models", { zh: { modelReasoningLevel: "档位" } });
registered.set("model", { zh: { "menu.effort": "推理等级", "trigger.fallback": "请选择模型" } });
registered.set("settings.theme", { zh: { "appearance.title": "外观", "appearance.light": "浅色", "appearance.dark": "深色", "appearance.system": "跟随系统", "fontFamily.placeholder": "默认" } });
const card = renderToString(React.createElement(plugin.__internals.PluginSettingsCard));
assert.match(card, />推理等级</, "settings use the official reasoning label");
assert.doesNotMatch(card, />预览</, "preview does not render a separate heading");
assert.match(card, /class="dts-preview__appearance"/);
assert.match(card, />浅色</);
assert.match(card, />深色</);
assert.match(card, />跟随系统</);
assert.match(card, /aria-label="输入框 辉光 深色"/);
assert.doesNotMatch(card, /浅色模式|深色模式/);
let revision = { revision: 0 };
const localeListeners = new Set();
locale.getSnapshot = () => revision;
locale.subscribe = fn => { localeListeners.add(fn); return () => localeListeners.delete(fn); };
let liveCard;
TestRenderer.act(() => { liveCard = TestRenderer.create(React.createElement(plugin.__internals.PluginSettingsCard, { __ctx: { locale } })); });
const indicator = () => liveCard.root.findByProps({ "data-dts-key": "seatThink" }).findByProps({ role: "switch" });
assert.equal(indicator().props["aria-label"], "档位指示条");
TestRenderer.act(() => {
  registered.set("settings.models", { zh: { modelReasoningLevel: "思考" } });
  revision = { revision: 1 }; for (const fn of localeListeners) fn();
});
assert.equal(indicator().props["aria-label"], "思考指示条", "official terminology changes must update the visible and accessible label");
assert.equal(liveCard.root.findByProps({ "data-dts-part": "preview-count" }).findByType("input").props["aria-label"], "思考", "preview terminology must also update");
assert.equal(liveCard.root.findByProps({ "data-dts-key": "seatThink" }).findByType("span").children.join(""), "思考指示条");
TestRenderer.act(() => {
  locale.active = "fr";
  registered.set("settings.models", { fr: { modelReasoningLevel: "Niveau" } });
  revision = { revision: 2 }; for (const fn of localeListeners) fn();
});
assert.equal(indicator().props["aria-label"], "Indicateur de Niveau", "other languages must use their own template and official term");
TestRenderer.act(() => liveCard.unmount());
assert.equal(localeListeners.size, 0, "locale subscriptions must be released");
for (const dispose of disposers.reverse()) dispose();
console.log("locale lifecycle: enable/disable/re-enable and official vocabulary passed");
