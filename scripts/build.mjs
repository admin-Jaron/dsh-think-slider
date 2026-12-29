/** 构建 DSH 单文件客户端；工厂执行时才初始化模块与宿主依赖。 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { PACKAGE_ID, BUNDLE_MARKERS } from "../lib/contract.js";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT_PATH = join(ROOT, "lib/client.js");
const result = await build({
  absWorkingDir: ROOT,
  entryPoints: ["src/client/entry.js"],
  bundle: true,
  write: false,
  format: "cjs",
  platform: "neutral",
  target: "es2020",
  external: ["react", "react-dom", "@deepseek-ai/dsh-client-ui-primitives", "@deepseek-ai/cordis"],
  legalComments: "none",
  logLevel: "silent",
});
const body = result.outputFiles[0].text;
const bundle = `window.__ModuleLoader__.load({\n  id: "${PACKAGE_ID}",\n  factory: function (require) {\n    var module = { exports: {} };\n${body}    return module.exports;\n  },\n});\n`;
try { new Function("require", "window", bundle); }
catch (error) { throw new Error(`客户端产物语法错误：${error}`); }
for (const marker of BUNDLE_MARKERS) {
  if (!bundle.includes(marker)) throw new Error(`客户端产物缺少标志 ${JSON.stringify(marker)}`);
}
let previous = null;
try { previous = readFileSync(OUT_PATH, "utf8"); } catch { /* 首次构建 */ }
if (previous === bundle) console.log("build: lib/client.js 已是最新");
else if (process.argv.includes("--check")) { console.error("build: lib/client.js 与源码不一致，请运行 npm run build"); process.exitCode = 1; }
else { writeFileSync(OUT_PATH, bundle); console.log(`build: 已生成 lib/client.js（${Buffer.byteLength(bundle)} 字节）`); }
