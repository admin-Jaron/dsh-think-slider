/**
 * dsh-think-slider — 宿主半边（零依赖、空逻辑、绝不抛错）
 *
 * 客户端半边（`lib/client.js`）承担全部功能。宿主半边存在的唯一理由是**让这个包
 * 成为 cordis 树上的一行**：`dsh.client` 的客户端 bundle 靠「宿主 Loader 条目里有
 * 这个包」被扫进启动图。没有宿主条目，客户端产物永远不会被加载。
 *
 * 三条纪律：
 *   1. apply() 绝不抛错 —— 同步抛错会让 fiber 失败，启动审计把它报成加载失败；
 *   2. 不声明任何宿主服务 —— 申明一个从未被 provide 的服务会让 fiber 停在 PENDING；
 *   3. 只在客户端产物缺失/变形时告警一次 —— 那是唯一「装了但界面不会有东西」的
 *      宿主侧可观测故障；加载成功不打日志。
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PACKAGE_ID, BUNDLE_MARKERS } from "./contract.js";

/** 静态核对客户端产物：只读文件、查关键标志，不执行产物；有问题只告警。 */
function auditClientBundle(log) {
  try {
    const bundle = readFileSync(fileURLToPath(new URL("./client.js", import.meta.url)), "utf8");
    const problems = [];
    for (const marker of BUNDLE_MARKERS) {
      if (!bundle.includes(marker)) problems.push(`缺少标志 ${JSON.stringify(marker)}`);
    }
    if (problems.length > 0) {
      log(`客户端产物 lib/client.js 检查未通过（界面可能不会出现滑杆）：${problems.join("；")}`);
      return;
    }
    log(`客户端产物 lib/client.js 就绪（${Buffer.byteLength(bundle, "utf8")} 字节，静态检查通过）`);
  } catch (error) {
    log(`客户端产物 lib/client.js 不可读（界面不会出现滑杆）：${String(error)}`);
  }
}

export function apply(ctx) {
  try {
    const candidate = ctx?.logger;
    const sink = typeof candidate === "function" ? candidate(PACKAGE_ID) : candidate;
    const log = (message) => {
      try {
        if (sink && typeof sink.info === "function") sink.info(`[${PACKAGE_ID}] ${message}`);
        else console.info(`[${PACKAGE_ID}] ${message}`);
      } catch {
        /* 连日志都不能抛 */
      }
    };
    auditClientBundle(log);
  } catch {
    /* 审计本身失败也必须让 apply 静默成功 */
  }
}

export default { apply };
