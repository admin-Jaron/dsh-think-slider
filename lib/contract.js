/**
 * 包身份与产物契约标志的单一事实源。
 *
 * 客户端产物 lib/client.js 的「必须含有」清单在三处被消费，此前各自手工维护
 * 已出现漂移；现在统一从这里引用：
 *   - scripts/build.mjs    构建后校验（缺标志 = 构建失败）
 *   - lib/index.js         宿主侧 apply() 时的静态审计（缺标志 = 告警一次）
 *   - test/bundle.test.mjs 包形状断言
 */
export const PACKAGE_ID = "dsh-think-slider";

export const BUNDLE_MARKERS = [
  `id: "${PACKAGE_ID}"`,
  "__ModuleLoader__.load",
  "return module.exports",
  "conversation.input.right",
  "dts-slider",
  "dts-seat",
  "normalizeServiceName",
];
