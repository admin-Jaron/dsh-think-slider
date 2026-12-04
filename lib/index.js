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

const PACKAGE_ID = "dsh-think-slider";

/** 静态核对客户端产物：只读文件、查关键标志，不执行产物；有问题只告警。 */
function auditClientBundle(log) {
  try {
    const bundle = readFileSync(fileURLToPath(new URL("./client.js", import.meta.url)), "utf8");
    const problems = [];
    if (!bundle.includes(`id: "${PACKAGE_ID}"`) && !bundle.includes(`id:"${PACKAGE_ID}"`)) problems.push("bundle id 不匹配");
    if (!bundle.includes("__ModuleLoader__.load")) problems.push("不是模块加载器 bundle");
    if (!bundle.includes("return module.exports")) problems.push("工厂没有交出 exports");
    if (!bundle.includes("conversation.input.right")) problems.push("没有声明目标插槽");
    if (!/exports\.apply\s*=/.test(bundle)) problems.push("没有导出 apply");
    if (!bundle.includes("dts-slider")) problems.push("缺少滑杆样式（.dts-slider）");
    if (!bundle.includes("dts-seat")) problems.push("缺少模型选框 Think 样式（.dts-seat）");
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
