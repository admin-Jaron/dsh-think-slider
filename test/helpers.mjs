/**
 * 共享断言脚手架（bundle / render / interaction / commit 四套离线测试同一输出
 * 格式与退出码约定）。每个测试文件是独立 Node 进程，计数器互不串扰。
 *
 * 另托管「求值客户端产物」的公共加载链：new Function 注入 require/window →
 * 捕获 __ModuleLoader__.load 的定义 → 跑工厂。各测试自备 window 桩与 require 桩，
 * 这里只统一求值方式——加载契约变了只改这一处。
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";
import React from "react";

/** 官方基元的接口桩：离线测试验证调用约定，实际样式由 DSH 提供。 */
export const UI_PRIMITIVES = {
  Button: React.forwardRef(({ variant, size, children, ...props }, ref) => React.createElement("button", { ...props, ref }, children)),
  Switch: ({ checked, onChange, label }) => React.createElement("button", {
    type: "button", role: "switch", "aria-checked": checked, "aria-label": label,
    onClick: () => onChange(!checked),
  }),
  MenuSurface: React.forwardRef(({ children, ...props }, ref) => React.createElement("div", { ...props, ref }, children)),
  Input: ({ className, icon, ...props }) => React.createElement("span", { className }, icon && React.createElement("span", null, icon), React.createElement("input", props)),
};

/** cordis 桩两形态：0.4.x 带 normalizeServiceName、0.3.x 不带；缺省 0.4.x（规范优先）。 */
export const CORDIS_V4 = { normalizeServiceName: (name) => (typeof name === "string" && name.includes(".") ? name.replaceAll(".", ":") : name) };
export const CORDIS_V3 = {};

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

// Node 22 的 navigator.language 会把离线回退词典推到 en；钉成无语言，
// 断言按 zh 恒等键走，不随跑测试的机器变（导入 helpers 即生效）。
Object.defineProperty(globalThis, "navigator", { value: {}, configurable: true });

/** 通用五档表（off/low/medium/high/max；bundle 的档位解析与 render 的伪 ctx 共用）。 */
export const FIVE_LEVELS = [
  { id: "off", name: "Off" }, { id: "low", name: "Low" }, { id: "medium", name: "Medium" },
  { id: "high", name: "High" }, { id: "max", name: "Max" },
];

/** 够用的假 span：文本 + 属性（tagName 供「子件里的 SPAN」过滤；closest 等由用例按需覆写）。 */
/** 按 aria-label 找输入框；"xxx HEX" 额外要求是文本框（色块与文本框共用同一个无障碍名）。 */
export function matchesInputLabel(node, label) {
  const hex = label.endsWith(' HEX');
  return node.props['aria-label'] === (hex ? label.slice(0, -4) : label) && (!hex || node.props.type === 'text');
}

/** 用 esbuild 把源码模块打成 cjs 并在 Node 里求值：只替换官方 UI 原语，React 走真实依赖。
 *  entry 传文件路径，或 { contents } 多导出入口（stdin）。并发/样式观察等不走产物的测试共用这一条加载链。 */
export async function loadSourceModule(entry, ui = UI_PRIMITIVES) {
  const input = typeof entry === 'string' ? { entryPoints: [entry] }
    : { stdin: { contents: entry.contents, resolveDir: process.cwd(), sourcefile: 'source-entry.js' } };
  const output = await build({ ...input, bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent',
    external: ['react', 'react-dom', '@deepseek-ai/dsh-client-ui-primitives', '@deepseek-ai/cordis'] });
  const require = createRequire(import.meta.url), module = { exports: {} };
  new Function('require', 'module', 'exports', output.outputFiles[0].text)(
    name => name === '@deepseek-ai/dsh-client-ui-primitives' ? ui : name === '@deepseek-ai/cordis' ? CORDIS_V4 : require(name), module, module.exports);
  return module.exports;
}

export function makeSpan(text, className) {
  return {
    tagName: "SPAN", nodeType: 1,
    textContent: text, className: className ?? "", style: {}, closest: () => null,
    attributes: new Map(),
    getAttribute(name) { return this.attributes.has(name) ? this.attributes.get(name) : null; },
    setAttribute(name, value) { this.attributes.set(name, String(value)); },
    removeAttribute(name) { this.attributes.delete(name); },
  };
}

/** 够用的假元素（bundle / interaction 两套桥测试共用）：属性、样式、子件、
 *  按选择器给罐头答案（selectors 表；覆写 querySelectorAll 即换答案）。
 *  contains 沿 parentNode 上溯（真实 DOM 语义）；innerHTML 赋值时解析
 *  dts-seat__meter 标记建竖条子树（桥建 Think 容器走的正是这段）。 */
export function makeEl(tag, selectors = {}) {
  const node = {
    tagName: String(tag).toUpperCase(),
    nodeType: 1,
    style: {},
    children: [],
    parentNode: null,
    attributes: new Map(),
    selectors,
    getAttribute(name) { return node.attributes.has(name) ? node.attributes.get(name) : null; },
    setAttribute(name, value) { node.attributes.set(name, String(value)); },
    removeAttribute(name) { node.attributes.delete(name); },
    appendChild(child) { node.children.push(child); child.parentNode = node; },
    /** 桥用 innerHTML 建竖条容器；桩件解析这段已知标记，验证真实 DOM 里的子件结构 */
    get innerHTML() { return node.__html ?? ""; },
    set innerHTML(html) {
      node.__html = String(html);
      if (String(html).includes("dts-seat__meter")) {
        const meter = makeEl("span", {});
        meter.className = "dts-seat__meter";
        meter.setAttribute("aria-hidden", "true");
        const fill = makeEl("span", {});
        fill.className = "dts-seat__meterFill";
        meter.appendChild(fill);
        node.appendChild(meter);
      }
    },
    insertBefore(child, ref) {
      const at = ref ? node.children.indexOf(ref) : -1;
      if (at < 0) node.children.push(child);
      else node.children.splice(at, 0, child);
      child.parentNode = node;
    },
    removeChild(child) {
      const at = node.children.indexOf(child);
      if (at >= 0) node.children.splice(at, 1);
      child.parentNode = null;
    },
    contains(x) {
      for (let cur = x; cur; cur = cur.parentNode) if (cur === node) return true;
      return false;
    },
    get firstChild() { return node.children[0] ?? null; },
    get lastChild() { return node.children[node.children.length - 1] ?? null; },
    // querySelector 分派到 querySelectorAll：用例覆写 querySelectorAll 时两者一致（真实 DOM 语义）
    querySelector(sel) { return node.querySelectorAll(sel)[0] ?? null; },
    querySelectorAll(sel) { return node.selectors[sel] ?? []; },
  };
  return node;
}

/** 客户端产物原文（发布面：测试跑的就是 lib/client.js 本身）。 */
export const BUNDLE = readFileSync(join(ROOT, "lib", "client.js"), "utf8");

/** 工厂 require 的分支桩（UI primitives 已由 evaluateBundle 拦截，不经这里）：
 *  react 恒真 React；reactDom 由调用方给；cordis 缺省 0.4.x。加载契约变了只改这一处。 */
export function makeRequireShim(reactDom, cordis = CORDIS_V4) {
  return (id) => {
    if (id === "react") return React;
    if (id === "react-dom") return reactDom;
    if (id === "@deepseek-ai/cordis") return cordis;
    throw new Error("unexpected require: " + id);
  };
}

/** 官方目录快照的最小完整形状（组件/提交管道消费的契约面，render / interaction /
 *  commit / bundle 四套测试共用一份）：levels 缺省 = FIVE_LEVELS；levels: null →
 *  只有 current 的极简桩；effort: null → 不写 reasoningEffort（模型默认态）。 */
export function makeSnapshot({ provider = "p1", model = "m1", effort = "high", levels = FIVE_LEVELS, name, defaultEffort } = {}) {
  const current = { provider, model };
  if (effort !== null) current.reasoningEffort = effort;
  if (levels === null) return { current };
  const entry = { id: model };
  if (name !== undefined) entry.name = name;
  const reasoning = {};
  if (defaultEffort !== undefined) reasoning.defaultEffort = defaultEffort;
  reasoning.efforts = levels;
  entry.reasoning = reasoning;
  return { current, groups: [{ id: provider, models: [entry] }] };
}

/** 官方目录桩：固定快照 + 可覆写的 load / select / subscribe（缺省 = 幂等空实现）。 */
export function makeDirectory(snapshot, { load, select, subscribe } = {}) {
  return {
    store: { getSnapshot: () => snapshot, subscribe: subscribe ?? (() => () => {}) },
    load: load ?? (() => Promise.resolve()),
    select: select ?? (() => Promise.resolve({ ok: true })),
  };
}

/** 求值产物：捕获 __ModuleLoader__.load 定义并跑工厂。requireShim 提供 react/react-dom；
 *  cordis 由这里拦截，形态经 win.__cordis 选择（缺省 0.4.x）。 */
export function evaluateBundle(source, win, requireShim) {
  let definition;
  const windowStub = Object.assign(
    { __ModuleLoader__: { load(def) { definition = def; } } },
    win || {},
  );
  const values = new Map();
  const storage = win?.localStorage ?? { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)) };
  new Function("require", "window", "localStorage", source)(requireShim, windowStub, storage);
  return definition.factory((name) =>
    name === "@deepseek-ai/dsh-client-ui-primitives" ? UI_PRIMITIVES
      : name === "@deepseek-ai/cordis" ? (win?.__cordis ?? CORDIS_V4)
      : requireShim(name));
}

let passed = 0;
let failed = 0;

export function check(name, ok, detail) {
  if (ok) { passed += 1; console.log("  ok  " + name); }
  else { failed += 1; console.log("  FAIL " + name + (detail ? " —— " + detail : "")); }
}

export function section(title) { console.log("[" + title + "]"); }

/** 结尾汇总并按结果设退出码。label 前缀用于区分套件（如「渲染冒烟」）。 */
export function finish(label = "") {
  console.log("");
  const prefix = label ? label + " " : "";
  if (failed === 0) console.log(`${prefix}全部通过 ✅（${passed} 项）`);
  else { console.log(`${prefix}有失败 ❌（${passed} 项通过，${failed} 项失败）`); process.exit(1); }
}
