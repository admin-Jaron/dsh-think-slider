/** 双版本兼容层：注入名与官方词典 ns 都是 0.4.x 冒号规范优先（官方迁移方向）、
 *  点号兜底——官方规范正向、旧版与当前点号 provide 反向兼容。 */
import { createRequire } from "node:module";
import { BUNDLE, CORDIS_V3, CORDIS_V4, check, evaluateBundle, finish, loadSourceModule, makeRequireShim, section } from "./helpers.mjs";

const shim = makeRequireShim(createRequire(import.meta.url)("react-dom"));
const BASE = ["slots", "sessions", "modelDirectories", "remote"];

section("注入名双形态（dsh-compat）");
{
  const modern = evaluateBundle(BUNDLE, { __cordis: CORDIS_V4 }, shim).inject;
  check("0.4.x（有 normalizeServiceName）：会话服务为 remote:session",
    JSON.stringify(modern) === JSON.stringify([...BASE, "remote:session", "locale"]));
  const legacy = evaluateBundle(BUNDLE, { __cordis: CORDIS_V3 }, shim).inject;
  check("0.3.x（无 normalizeServiceName）：回落 remote.session",
    JSON.stringify(legacy) === JSON.stringify([...BASE, "remote.session", "locale"]));
  check("其余五个服务名两形态一致（无分叉）",
    JSON.stringify(modern.slice(0, 4)) === JSON.stringify(BASE) && modern[5] === "locale"
      && JSON.stringify(legacy.slice(0, 4)) === JSON.stringify(BASE) && legacy[5] === "locale");
  check("产物含特性探测（normalizeServiceName）", BUNDLE.includes("normalizeServiceName"));
}

section("官方词典 ns 双形态（dsh-compat）");
{
  const { setLocaleService, t } = await loadSourceModule({ contents: `
    export { setLocaleService, t } from './src/client/i18n.js';
  ` });
  const makeLocaleStub = (dicts) => ({
    register() {},
    bind(ns) { return (key) => dicts[ns]?.[key] ?? key; },
  });
  setLocaleService(makeLocaleStub({ "settings:models": { modelName: "名称·冒号" }, model: { "menu.effort": "推理等级·冒号" } }));
  check("官方词典 ns 已迁冒号（未来）：冒号形态直接命中",
    t("模型名称") === "名称·冒号" && t("思考档位") === "推理等级·冒号");
  setLocaleService(makeLocaleStub({ "settings.models": { modelName: "显示名称" }, model: { "menu.effort": "推理等级" } }));
  check("官方词典 ns 仍为点号（0.3.x 与当前 0.4.0-rc.1 实况）：点号兜底命中",
    t("模型名称") === "显示名称" && t("思考档位") === "推理等级");
  setLocaleService(makeLocaleStub({}));
  check("两种形态都未命中（未命中返回键名被排除）：回落键名，fail-open 不变",
    t("模型名称") === "modelName" && t("思考档位") === "menu.effort");
}
finish("compat");
