/**
 * dsh-think-slider — 客户端半边（2026-12-02 官方一比一轮定稿）
 *
 * 把 ZCode 的推理档位 UI 搬进 DSH（纯配置插件）：
 *   1. 菜单滑杆（composer-thought-slider）：胶囊轨道 + 白色圆钮 + 档位圆点 +
 *      气泡动效（顶格冒泡；数量/速度/阈值可配）+ oklch/oklab 渐变填充；
 *   2. 模型选框 Think 样式（ComposerThoughtIndicator）：能量竖条（300ms 弹性
 *      回填）+ 档位名采样色换色，挂在官方模型按钮上；
 *   3. 样式全部走主题模型：Default / HighSpeed 两套预设起步，详情页逐项可调；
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
    var UI = require("@deepseek-ai/dsh-client-ui-primitives");

    var PACKAGE_ID = "dsh-think-slider";
    /** 不可见锚点注册进 conversation.input.right：每会话拿 sessionId 与 ctx 的立足点。 */
    var SLOT_NAME = "conversation.input.right";
    /** 插槽条目 id 与词典命名空间都直接用包名（字面量只此一处）。 */
    var ENTRY_ID = PACKAGE_ID;
    var ENTRY_ORDER = 46;
    /** 「加高那一行的上下内距」，让滑杆折行到第二行并铺满整行宽度。 */
    var ROW_PADDING_BLOCK = "10px";
    /** 官方那一行的行标签（多语言形状锚点；认不出就不注入，绝不猜）。 */
    var EFFORT_ROW_LABELS = ["推理等级", "Effort", "強度", "推論の強さ", "Esfuerzo", "Effort de raisonnement", "Aufwand", "Усилие", "Интенсивность рассуждений", "Esforço"];
    /** 提交后等宿主真实回报的上限；超时回滚并提示，不假装已生效。 */
    var COMMIT_DEADLINE_MS = 10000;
    /** 目录解析失败时的退避重试序列（毫秒；之后保持末尾间隔）。 */
    var RETRY_DELAYS = [60, 240, 540, 960, 1500, 3000, 3000];
    /** 目录 load 的最小间隔（毫秒）：resolve 命中新目录与退避重试共用同一节流。 */
    var DIRECTORY_LOAD_THROTTLE_MS = 400;
    /* ── 跨 JS/CSS 共享的视觉常量（定义在首模块，20-styles 拼接 CSS 与
       50-algorithms 的几何计算都引用这里——两侧天然同源，改一处全局生效）── */
    /** 滑杆 thumb 直径（20-styles 的 thumb/range-thumb 宽高与 50-algorithms 的行进区宽度同源）。 */
    var THUMB_W_PX = 28;
    /** 首尾档位圆心内缩（= thumb 半径；CSS stops 左右内缩与拖拽/悬停命中判定同源）。 */
    var STOP_INSET_PX = 14;
    /** 粒子层淡入淡出时长（ZCode 444ms；20-styles 的过渡与 80-particles 的拆画布延迟同源）。 */
    var PARTICLE_FADE_MS = 444;
    /** 氛围（描边/辉光）过渡时长（ZCode stable 态 1040ms；20-styles 里席位三态与 composer/预览共 7 处同源引用）。 */
    var AMBIENCE_MS = 1040;
    /** 氛围过渡的完整时序串（时长 + 缓动）：20-styles 共 7 处引用（描边过渡 ease / 辉光过渡
     *  cubic-bezier），调 easing 曲线只改这里（AMBIENCE_MS 仍是数值源）。 */
    var AMBIENCE_EASE = AMBIENCE_MS + "ms ease";
    var AMBIENCE_BEZIER = AMBIENCE_MS + "ms cubic-bezier(0.45,0,0.55,1)";
    /** 宿主暗色标记属性（body 上的布尔属性）：20-styles 的 CSS 暗块、50-algorithms 的
     *  暗选择器组合、80-particles/95-components 的暗色读取、96-preview 的官方 token
     *  收集五处同源——宿主改暗色机制（属性名/判定语义）只改这里。 */
    var HOST_DARK_ATTR = "data-ds-dark-theme";

