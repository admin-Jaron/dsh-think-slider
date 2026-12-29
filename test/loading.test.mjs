import { createRequire } from "node:module";
import { BUNDLE, UI_PRIMITIVES, check, finish, makeRequireShim, section } from "./helpers.mjs";
import { clampBubbleSpeed } from "../src/client/validation.js";
import { presetTheme } from "../src/client/settings.js";

const require = createRequire(import.meta.url);
const hostRequire = makeRequireShim(require("react-dom"));
const requested = [];
let registration;
const win = { __ModuleLoader__: { load(value) { registration = value; } } };
const storage = { getItem: () => null, setItem() {} };
new Function("window", "localStorage", BUNDLE)(win, storage);
section("DSH 工厂加载契约");
check("设置与校验模块可独立导入", clampBubbleSpeed(4.2, 1) === 4 && presetTheme("preset:zcode").bubbles.count === 12);
check("注册阶段不加载宿主依赖，工厂保持惰性", registration?.id === "dsh-think-slider" && typeof registration.factory === "function" && requested.length === 0);
function factoryRequire(name) { requested.push(name); return name === "@deepseek-ai/dsh-client-ui-primitives" ? UI_PRIMITIVES : hostRequire(name); }
const first = registration.factory(factoryRequire);
const second = registration.factory(factoryRequire);
check("工厂导出插件入口与服务依赖", typeof first.apply === "function" && JSON.stringify(first.inject) === JSON.stringify(["slots", "sessions", "modelDirectories", "remote", "remote:session", "locale"]));
check("宿主依赖仅从工厂注入的 require 加载", requested.length > 0 && requested.every(name => ["react", "react-dom", "@deepseek-ai/dsh-client-ui-primitives", "@deepseek-ai/cordis"].includes(name)));
check("独立工厂实例不共享模块状态", first.__internals.readSettings !== second.__internals.readSettings);

section("样式随 apply 挂载、随 ctx.effect 清理");
{
  const head = { children: [], appendChild(el) { el.parentNode = head; head.children.push(el); },
    removeChild(el) { const at = head.children.indexOf(el); if (at >= 0) head.children.splice(at, 1); el.parentNode = null; },
    querySelector(selector) { return selector.includes("data-plugin-css") ? head.children.find(el => el.getAttribute("data-plugin-css") === "dsh-think-slider") || null : null; } };
  const createElement = tag => ({ tagName: String(tag).toUpperCase(), parentNode: null, id: "", textContent: "", attrs: {},
    setAttribute(name, value) { this.attrs[name] = String(value); }, getAttribute(name) { return this.attrs[name] ?? null; } });
  globalThis.document = { head, documentElement: head, body: createElement("body"), createElement,
    getElementById: id => head.children.find(el => el.id === id) || null, querySelector: selector => head.querySelector(selector) };
  const effects = [];
  const ctx = { effect(setup, label) { const dispose = setup(); if (typeof dispose === "function") effects.push({ label, dispose }); },
    slots: { inject(name, register) { register(); }, register: () => function () {} } };
  try { first.apply(ctx); } finally { delete globalThis.document; }
  check("apply 挂载 CSS 与变量层并经 ctx.effect 登记", head.children.length === 2 &&
    head.children.some(el => el.id === "dts-theme-vars") && head.children.some(el => el.getAttribute("data-plugin-css") === "dsh-think-slider") &&
    effects.some(effect => effect.label === "think-slider.styles"));
  for (const { dispose } of effects) dispose();
  check("清理函数移除两个 style 元素", head.children.length === 0);
}
finish();
