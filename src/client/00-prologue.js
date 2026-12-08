/**
 * dsh-think-slider — 客户端半边（2026-12-02 官方一比一轮定稿）
 *
 * 把 ZCode 的推理档位 UI 搬进 DSH（纯配置插件）：
 *   1. 菜单滑杆（composer-thought-slider）：胶囊轨道 + 白色圆钮 + 档位圆点 +
 *      气泡动效（顶格冒泡；数量/速度/阈值可配）+ oklch/oklab 渐变填充；
 *   2. 模型选框 Think 样式（ComposerThoughtIndicator）：能量竖条（300ms 弹性
 *      回填）+ 档位名采样色换色，挂在官方模型按钮上；
 *   3. 样式全部走主题模型：ZCode / HighSpeed 两套预设起步，详情页逐项可调；
 *      无模型自动切换（自动 HighSpeed 已按需求移除）。
 *
 * 锚点全用语义属性：button[aria-haspopup][aria-expanded][aria-controls]、
 * button[role=menuitem]、[data-composer-card]。认不出就不注入（fail-open）。
 * 数据路径：directoryFor(sessionId).store 读，directory.select({ provider, model,
 * reasoningEffort }) 写，useSyncExternalStore 订阅；提交管道为自有实现（松手才
 * 提交、超时回滚、单飞 + 排队最新值）。共存守卫：行里已有 .ces-inline / .sse-inline
 * 就让位，不与 effort 滑块插件打架。
 */
window.__ModuleLoader__.load({
  id: "dsh-think-slider",
  factory: function (require) {
    var module = { exports: {} };
    var exports = module.exports;

    var React = require("react");
    var ReactDOM = require("react-dom");

    var PACKAGE_ID = "dsh-think-slider";
    /** 不可见锚点注册进 conversation.input.right：每会话拿 sessionId 与 ctx 的立足点。 */
    var SLOT_NAME = "conversation.input.right";
    var ENTRY_ID = "dsh-think-slider";
    var ENTRY_ORDER = 46;
    /** 「加高那一行的上下内距」，让滑杆折行到第二行并铺满整行宽度。 */
    var ROW_PADDING_BLOCK = "10px";
    /** 官方那一行的行标签（多语言形状锚点；认不出就不注入，绝不猜）。 */
    var EFFORT_ROW_LABELS = ["推理等级", "Effort", "強度", "推論の強さ", "Esfuerzo", "Effort de raisonnement", "Aufwand", "Усилие", "Интенсивность рассуждений", "Esforço"];
    /** 提交后等宿主真实回报的上限；超时回滚并提示，不假装已生效。 */
    var COMMIT_DEADLINE_MS = 10000;
    /** 目录解析失败时的退避重试序列（毫秒；之后保持末尾间隔）。 */
    var RETRY_DELAYS = [60, 240, 540, 960, 1500, 3000, 3000];

