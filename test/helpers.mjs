/**
 * 共享断言脚手架（bundle / render 两套离线测试同一输出格式与退出码约定）。
 * 每个测试文件是独立 Node 进程，计数器互不串扰。
 */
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
  else console.log(`${prefix}有失败 ❌（${passed} 项通过，${failed} 项失败）`);
  process.exit(failed === 0 ? 0 : 1);
}
