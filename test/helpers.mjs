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

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

/** 客户端产物原文（发布面：测试跑的就是 lib/client.js 本身）。 */
export const BUNDLE = readFileSync(join(ROOT, "lib", "client.js"), "utf8");

/** 求值产物：注入 __ModuleLoader__.load 捕获定义并跑工厂，返回工厂的 exports。
 *  win 不得自带 __ModuleLoader__（由这里注入）；requireShim 提供 react/react-dom。 */
export function evaluateBundle(source, win, requireShim) {
  let definition;
  const windowStub = Object.assign(
    { __ModuleLoader__: { load(def) { definition = def; } } },
    win || {},
  );
  new Function("require", "window", source)(requireShim, windowStub);
  return definition.factory(requireShim);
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
