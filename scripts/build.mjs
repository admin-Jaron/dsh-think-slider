/**
 * dsh-think-slider — 客户端产物构建（零依赖，Node ≥22）
 *
 * DSH 的客户端 bundle 契约是**单文件** `window.__ModuleLoader__.load` 工厂；源码按
 * src/client/ 的有序模块拆分（同一工厂闭包的片段，非 ES module），本脚本按文件名
 * 顺序拼接为 lib/client.js。拼接结果可解析校验（new Function 只解析不执行），
 * 测试套件再对产物真求值。
 *
 * 约定：
 *   - 文件名 `<两位序号>-<语义名>.js`，序号即拼接顺序；
 *   - 首模块（00-*）必须开 ModuleLoader.load + 工厂；
 *   - 末模块（97-* / 99-*）必须含 `return module.exports` 与收尾 `});`；
 *   - 模块间只有函数提升与声明顺序（与单文件时一致），无 import/export；
 *   - lib/client.js 是生成物但随仓库提交：本地目录安装不依赖构建（见 docs/STRUCTURE.md）。
 */
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SRC_DIR = join(ROOT, "src", "client");
const OUT_PATH = join(ROOT, "lib", "client.js");
const PACKAGE_ID = "dsh-think-slider";

function fail(message) {
  console.error(`build: ${message}`);
  process.exit(1);
}

const files = readdirSync(SRC_DIR)
  .filter((name) => name.endsWith(".js"))
  .sort();
if (files.length < 2) fail("src/client 模块不足（至少需要首模块与末模块）");

const first = files[0];
const last = files[files.length - 1];
if (!/^(00|01)-/.test(first)) fail(`首模块必须 00-/01- 前缀，当前 ${first}`);
if (!/^(9[0-9])-/.test(last)) fail(`末模块必须 9x- 前缀，当前 ${last}`);

const parts = [];
for (const name of files) {
  const text = readFileSync(join(SRC_DIR, name), "utf8");
  if (text.length === 0) fail(`${name} 为空文件`);
  if (text.charCodeAt(0) === 0xfeff) fail(`${name} 含 BOM`);
  if (text.includes("\r")) fail(`${name} 含 CR（产物必须 LF）`);
  if (!text.endsWith("\n")) fail(`${name} 末尾缺换行`);
  if (/^\s*(import|export)\b/m.test(text)) fail(`${name} 含 ES module 语句（闭包片段禁止）`);
  parts.push(text);
}

const bundle = parts.join("");

// 拼接产物必须是可解析的脚本（new Function 只解析不执行）。
try {
  new Function("require", "window", bundle);
} catch (error) {
  fail(`拼接产物语法错误：${String(error)}`);
}

// 身份与契约标志（与 lib/index.js 的 auditClientBundle 同源）。
const markers = [
  `id: "${PACKAGE_ID}"`,
  "__ModuleLoader__.load",
  "return module.exports",
  "conversation.input.right",
];
for (const marker of markers) {
  if (!bundle.includes(marker)) fail(`产物缺少标志 ${JSON.stringify(marker)}`);
}
if (!parts[0].includes("window.__ModuleLoader__.load({")) fail("首模块必须开 window.__ModuleLoader__.load({");

let previous = null;
try { previous = readFileSync(OUT_PATH, "utf8"); } catch { /* 首次构建 */ }
if (previous === bundle) {
  console.log(`build: lib/client.js 已是最新（${files.length} 个模块，${Buffer.byteLength(bundle, "utf8")} 字节）`);
} else {
  writeFileSync(OUT_PATH, bundle);
  console.log(`build: lib/client.js 已生成（${files.length} 个模块，${Buffer.byteLength(bundle, "utf8")} 字节${previous === null ? "" : "，内容有更新"}）`);
}
