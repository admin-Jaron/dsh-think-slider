import { HOST_DARK_ATTR, AMBIENCE_EASE, STOP_INSET_PX, THUMB_W_PX, AMBIENCE_BEZIER, PARTICLE_FADE_MS, PACKAGE_ID } from "./prologue.js";

/* ══════════════════════════ 样式（参考 ZCode 并适配 DSH）═════════════════════════ */

/** 四层辉光串（3/4/6.8/12px × 1/4/15/26%）：席位与输入框（composer）同一派生，
 *  颜色由各自的辉光变量控制，透明度和扩散半径共用。 */
function fourLayerGlow(glowVar) {
  return "0 0 3px color-mix(in srgb," + glowVar + " 1%,transparent)," +
    "0 0 4px color-mix(in srgb," + glowVar + " 4%,transparent)," +
    "0 0 6.8px color-mix(in srgb," + glowVar + " 15%,transparent)," +
    "0 0 12px color-mix(in srgb," + glowVar + " 26%,transparent)";
}

/** 输入框内层 24px、3% 泛光；外层辉光由 fourLayerGlow 生成。 */
function innerGlow(glowVar) {
  return "inset 0 0 24px color-mix(in srgb," + glowVar + " 3%,transparent)";
}

/** 前景弱色（--dts-fg-*）的混色派生：:root/body 暗块与预览舞台规则三处同源，
 *  调亮/暗百分比只改这里的常量（此前 30% 在 body 块与预览内联两处手抄）。 */
var FG_TINT_LIGHT_PCT = 26;
var FG_TINT_DARK_PCT = 30;
function fgTint(fallback, pct) {
  return "color-mix(in srgb,var(--dsw-alias-label-primary," + fallback + ") " + pct + "%,transparent)";
}

/** 席位宿主（会话官方按钮 + 详情页预览席位）与氛围宿主（会话输入框 + 预览舞台）
 *  的选择器收口：三态规则、辉光变量声明、reduced-motion 清单都从这两串派生——
 *  加一种组合态或换宿主元素只改这里。 */
var SEAT_HOSTS = ":is(button,.dts-preview__seat)";
var AMBIENCE_HOSTS = ":is([data-composer-card],.dts-preview__composer)";

/** 预览舞台的变量作用域与暗色选择器：scopedThemeVarsCss 的预览调用（algorithms）
 *  与下面的舞台 fg 规则共用——data-dts-appearance 是组件↔CSS 的外观契约属性。 */
var PREVIEW_STAGE_SCOPE = ".dts-preview__stage";
var PREVIEW_DARK_SCOPE = ".dts-preview__stage[data-dts-appearance='dark']";

var CSS = [
  /* 主题令牌：ZCode 的语义色映射到 DSH 的 token；HS 描边/辉光沿用 ZCode 紫。
     四层辉光在使用元素上从独立辉光色按 1/4/15/26% 派生；
     themeVarDecls 分别设置描边与辉光色，暗色和预览局部外观自动跟随。 */
  ":root{--dts-blue:var(--dsw-alias-state-business-primary,#4d93f8);--dts-success:var(--dsw-alias-state-success-primary,#22c55e);--dts-fg-10:" + fgTint("#0f1115", 10) + ";--dts-fg-26:" + fgTint("#0f1115", FG_TINT_LIGHT_PCT) + ";--dts-max-grad:linear-gradient(270deg in oklch shorter hue,#a855f7 0%,#4d93f8 100%);--dts-seat-border:#6041ff;--dts-composer-border:#6041ff}",
  "body[" + HOST_DARK_ATTR + "]{--dts-seat-border:#b392ff;--dts-composer-border:#b392ff;--dts-fg-26:" + fgTint("#e8e9ec", FG_TINT_DARK_PCT) + "}",
  // 在实际使用元素组合辉光：CSS 变量在声明元素计算，根节点组合会锁定亮色。
  SEAT_HOSTS + "[data-dts-seat-glow='1']{--dts-seat-glow-shadow:" + fourLayerGlow("var(--dts-seat-glow,#6041ff)") + "}",
  AMBIENCE_HOSTS + "[data-dts-glow='1']{--dts-z-glow-shadow:" + fourLayerGlow("var(--dts-composer-glow,#6041ff)") + "," + innerGlow("var(--dts-composer-glow,#6041ff)") + "}",
  /* ── 模型选择器：档位指示条以及可选的描边和辉光 ── */
  ".dts-seat{display:inline-flex;align-items:center;gap:4px}",
  "[data-dts-seat-order]>*{order:4}",
  "[data-dts-seat-order]>[data-dts-seat-prefix]{order:0}",
  ["model", "effort", "meter"].map(function (a) {
    return ["model", "effort", "meter"].filter(function (b) { return a !== b; }).map(function (b) {
      var c = ["model", "effort", "meter"].filter(function (v) { return v !== a && v !== b; })[0];
      var selector = '[data-dts-seat-order="' + [a, b, c].join("-") + '"]>';
      return [a, b, c].map(function (part, index) { return selector + '[data-dts-seat-part="' + part + '"]{order:' + (index + 1) + '}'; }).join("");
    }).join("");
  }).join(""),
  /* 选框描边/辉光组合态：box-shadow 不叠加（后写的整条赢），用组合选择器显式枚举三种状态；
     会话（button）与详情页预览席位经 SEAT_HOSTS 同一组规则 */
  SEAT_HOSTS + "[data-dts-seat='1']:not([data-dts-seat-glow='1']){box-shadow:inset 0 0 0 1px var(--dts-seat-border,#6041ff);transition:box-shadow " + AMBIENCE_EASE + "}",
  SEAT_HOSTS + "[data-dts-seat-glow='1']:not([data-dts-seat='1']){box-shadow:var(--dts-seat-glow-shadow);transition:box-shadow " + AMBIENCE_EASE + "}",
  SEAT_HOSTS + "[data-dts-seat='1'][data-dts-seat-glow='1']{box-shadow:inset 0 0 0 1px var(--dts-seat-border,#6041ff),var(--dts-seat-glow-shadow);transition:box-shadow " + AMBIENCE_EASE + "}",
  /* ── 菜单滑杆（composer-thought-slider 一比一）── */
  ".dts-inline{box-sizing:border-box;flex-basis:100%;width:100%;min-width:0;padding:0 2px}",
  ".dts-slider{position:relative;height:32px;width:100%;border-radius:9999px}",
  ".dts-slider[data-disabled='true']{opacity:0.5}",
  ".dts-slider:has(input:focus-visible){outline:2px solid var(--dsw-focus-ring-color,var(--dts-blue));outline-offset:2px}",
  ".dts-slider__visual{position:absolute;inset:0;pointer-events:none}",
  ".dts-slider__track{position:absolute;left:0;right:0;top:4px;height:24px;border-radius:9999px;overflow:hidden;background:var(--dts-fg-10);container-type:inline-size}",
  ".dts-slider__border{position:absolute;inset:0;border-radius:inherit;border:1px solid var(--dts-fg-10)}",
  /* 基础渐变与动效配色分层，通过透明度切换，避免跨档时直接跳色。 */
  ".dts-slider__fill{position:absolute;top:0;bottom:0;left:0;border-radius:9999px;overflow:hidden;background:var(--dts-success);transition:width 120ms ease-out,background-color 200ms ease-out}",
  /* 渐变按轨道全宽绘制，填充层负责裁剪；切档时不会把整条色谱挤进短填充段。 */
  ".dts-slider[data-dts-following] .dts-slider__fill{width:var(--dts-drag-width) !important;transition:background-color 200ms ease-out}",
  ".dts-slider[data-dts-following] .dts-slider__thumb{left:var(--dts-drag-left) !important;transition:none}",
  ".dts-slider__fill::before,.dts-slider__fill::after{content:\"\";position:absolute;top:0;bottom:0;left:0;width:100cqw;opacity:0;transition:opacity 200ms ease-out,background-color 200ms ease-out}",
  ".dts-slider__fill::before{background:var(--dts-base-grad,linear-gradient(270deg in oklch shorter hue,#2b7fff 0%,#1e8a3e 100%))}",
  ".dts-slider__fill::after{background:var(--dts-max-grad,linear-gradient(270deg in oklab,#ad46ff 0%,#2b7fff 100%))}",
  ".dts-slider__fill[data-effect-level='true']::after{background:var(--dts-effect-color)}",
  ".dts-slider__fill[data-overlay='true']::before,.dts-slider__fill[data-max='true']::after{opacity:1}",
  ".dts-slider__bubbles{position:absolute;inset:0;z-index:1}",
  /* 气泡轨道恒为整条轨道宽（100cqw），填充层只负责裁剪：不随填充宽伸缩，拖动时相位不跳。 */
  ".dts-slider__bubble{position:absolute;left:0;width:100cqw;opacity:0;animation:dts-bubble-flow linear infinite}",
  ".dts-slider__bubbleDot{display:block;border-radius:9999px;background:#fff;transition:opacity 200ms ease-out}",
  "@keyframes dts-bubble-flow{0%{transform:translateX(104%);opacity:0}15%,80%{opacity:0.4}100%{transform:translateX(-4%);opacity:0}}",
  ".dts-slider__stops{position:absolute;left:" + STOP_INSET_PX + "px;right:" + STOP_INSET_PX + "px;top:0;bottom:0;display:flex;align-items:center;justify-content:space-between}",
  ".dts-slider__stop{width:4px;height:4px;flex-shrink:0;border-radius:9999px;background:var(--dts-fg-26);transform:scale(1);transition:transform 120ms ease-out,opacity 120ms ease-out}",
  ".dts-slider__stop[data-filled='true']{background:#fff;opacity:0.3}",
  ".dts-slider__stop[data-hovered='true']{transform:scale(1.75);opacity:1}",
  ".dts-slider__thumb{position:absolute;top:2px;width:" + THUMB_W_PX + "px;height:" + THUMB_W_PX + "px;border-radius:9999px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,0.12),0 0 0 0.5px rgba(0,0,0,0.06);transition:left 120ms ease-out}",
  /* 原生 range 透明覆盖：轨道/滑钮尺寸与可视层一致，首尾档位与点击坐标才对齐。
     拖拽由插件自己接管指针（preventDefault + setPointerCapture）——官方菜单行
     会吃掉/取消原生拖拽的默认行为， NATIVE range 在里面拖不动（实测教训）。 */
  ".dts-range{position:absolute;inset:0;margin:0;height:32px;width:100%;cursor:pointer;appearance:none;-webkit-appearance:none;background:transparent;outline:none;touch-action:none;user-select:none;-webkit-user-select:none}",
  ".dts-range[aria-disabled='true']{cursor:default}",
  ".dts-range::-webkit-slider-runnable-track{height:32px;background:transparent}",
  ".dts-range::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:" + THUMB_W_PX + "px;height:" + THUMB_W_PX + "px;margin-top:2px;border:0;border-radius:50%;background:transparent}",
  ".dts-range::-moz-range-track{height:32px;background:transparent}",
  ".dts-range::-moz-range-thumb{width:" + THUMB_W_PX + "px;height:" + THUMB_W_PX + "px;border:0;border-radius:50%;background:transparent}",
  ".dts-range::-moz-range-progress{background:transparent}",
  ".dts-error{margin-top:6px;font-size:11px;line-height:16px;color:var(--dsw-alias-state-error-primary,#e5484d)}",
  /* ── 席按钮迷你能量条（ComposerThoughtIndicator 的竖条）── */
  ".dts-seat__meter{position:relative;display:inline-block;width:4px;height:16px;overflow:hidden;border-radius:9999px;background:color-mix(in srgb,currentColor 10%,transparent);container-type:size;flex-shrink:0;margin:0;vertical-align:middle}",
  ".dts-seat__meterFill[data-dts-following]{height:var(--dts-meter-drag-height) !important;transition:background-color 200ms ease-out}",
  ".dts-seat__meterFill{position:absolute;bottom:0;left:0;width:100%;border-radius:9999px;height:var(--dts-meter-height,0%);background:var(--dts-meter-background,var(--dts-success));transition:height 120ms ease-out,background-color 200ms ease-out}",
  /* ── HS 输入框氛围（紫描边 + 四层辉光 + AMBIENCE_MS 的 cubic-bezier(0.45,0,0.55,1)）：
      描边与席位同款 inset 环（零布局），发丝线置 transparent（官方 cardWorkspaceTrigger
      同法），border-only 保留官方软阴影、辉光态整套替换；底色不覆盖。 ── */
  AMBIENCE_HOSTS + "[data-dts-backdrop='1']{--dsw-elevation-stroke-color:transparent !important}",
  AMBIENCE_HOSTS + "[data-dts-backdrop='1']:not([data-dts-glow='1']){box-shadow:var(--dsw-elevation-soft),inset 0 0 0 1px var(--dts-composer-border,#6041ff) !important;transition:box-shadow " + AMBIENCE_BEZIER + "}",
  AMBIENCE_HOSTS + "[data-dts-glow='1']:not([data-dts-backdrop='1']){box-shadow:var(--dts-z-glow-shadow) !important;transition:box-shadow " + AMBIENCE_BEZIER + "}",
  AMBIENCE_HOSTS + "[data-dts-backdrop='1'][data-dts-glow='1']{box-shadow:inset 0 0 0 1px var(--dts-composer-border,#6041ff),var(--dts-z-glow-shadow) !important;transition:box-shadow " + AMBIENCE_BEZIER + "}",
  /* ── 漂浮粒子层：ZCode 用 444ms 淡入淡出（highspeed-particle-layer；时长与 particles 的拆画布延迟同源共享 PARTICLE_FADE_MS）── */
  ".dts-canvas--particles{opacity:0;transition:opacity " + PARTICLE_FADE_MS + "ms cubic-bezier(0.45,0,0.55,1)}",
  /* ── 漂浮粒子画布：非宿主模式回退为固定定位；宿主模式见 --layer（内容之下）── */
  ".dts-canvas{position:fixed;z-index:60;pointer-events:none}",
  /* ZCode：扩散/粒子是壳内背景材质层（内容浮在上面），不是盖住内容的浮层。
     z-index:-1 + 宿主 isolation:isolate → 落在宿主底色之上、内容之下。 */
  ".dts-canvas--layer{position:absolute;left:0;top:0;z-index:-1;border-radius:inherit}",
  ".dts-canvas--layer--deep{z-index:-2}",
  /* 系统「减少动态效果」：气泡、弹性、描边/氛围过渡全部静止（ZCode 同款豁免清单；
     氛围宿主清单纯从 SEAT_HOSTS/AMBIENCE_HOSTS 派生——会话与预览一并覆盖。
     transition:none 带 !important：状态规则的组合选择器（含 :not）特异度更高，
     不加压不住——旧版这里从未真正静止过）。 */
  "@media (prefers-reduced-motion: reduce){.dts-slider__bubbles{display:none}.dts-slider__bubble{animation:none}.dts-slider__stop,.dts-slider__thumb,.dts-slider__fill,.dts-slider[data-dts-following] .dts-slider__fill,.dts-slider__fill::before,.dts-slider__fill::after,.dts-slider__bubbleDot,.dts-seat__meterFill,.dts-seat__meterFill[data-dts-following],.dts-canvas--particles{transition:none}" + SEAT_HOSTS + "[data-dts-seat='1']," + SEAT_HOSTS + "[data-dts-seat-glow='1']," + AMBIENCE_HOSTS + "[data-dts-backdrop='1']," + AMBIENCE_HOSTS + "[data-dts-glow='1']{transition:none !important}}",
  /* ── 设置面板（挂在 body 上，样式必须是全局的）── */
  ".dts-card{display:flex;flex-direction:column;gap:12px;min-width:0;font-family:var(--dsw-font-family,inherit);color:var(--dsw-alias-label-primary,#1b1c20)}",
  ".dts-card *,.dts-card *::before,.dts-card *::after{box-sizing:border-box}",
  ".dts-card__opt{display:flex;justify-content:space-between;gap:12px;align-items:center;min-width:0;min-height:28px;font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary,#1b1c20)}",
  ".dts-card__group .dts-card__group .dts-card__opt{font-size:12px}",
  ".dts-card__opt>span{min-width:0;overflow-wrap:anywhere;cursor:pointer}",
  ".dts-card__opt>button{flex-shrink:0}",
  ".dts-card__error{flex-basis:100%;text-align:right;font-size:12px;color:var(--dsw-alias-state-error-primary,#e5484d)}",
  ".dts-card__actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:8px;padding-top:4px}",
  ".dts-card__section{display:flex;flex-direction:column;gap:8px;min-width:0;padding:12px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.22));border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-card-fill,transparent)}",
  ".dts-card__sectionTitle{font-weight:600;font-size:14px;color:var(--dsw-alias-label-primary,#1b1c20)}",
  ".dts-card__group{display:flex;flex-direction:column;gap:8px;min-width:0;padding:10px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.22));border-radius:var(--dsw-radius-md,8px)}",
  ".dts-card__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:12px;min-width:0}",
  ".dts-card__inlineGrid,.dts-card__colorGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,125px),1fr));gap:8px 12px;align-items:center;min-width:0}",
  ".dts-card__colorGrid .dts-card__field{gap:4px}",
  ".dts-card__colorGrid--pairs{grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr))}",
  ".dts-card__field{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;min-width:0;font-size:12px;font-weight:400}",
  ".dts-card__field > span:first-child{color:var(--dsw-alias-label-secondary,#667085)}",
  ".dts-card__colorPair{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:flex-end;min-width:0}",
  ".dts-card__color{width:100px;max-width:100%;flex:none}",
  ".dts-card__color input[type='text']{width:0;font-size:12px;font-variant-numeric:tabular-nums}",
  ".dts-card__color input[aria-invalid='true']{color:var(--dsw-alias-state-error-primary,#e5484d)}",
  ".dts-card__color .dts-card__swatch{box-sizing:border-box;width:16px;height:16px;padding:0;border:0;background:transparent;cursor:pointer}",
  ".dts-card__swatch::-webkit-color-swatch-wrapper{padding:0}",
  ".dts-card__swatch::-webkit-color-swatch{border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.22));border-radius:var(--dsw-radius-sm,6px)}",
  ".dts-card__swatch::-moz-color-swatch{border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.22));border-radius:var(--dsw-radius-sm,6px)}",
  ".dts-card__orderLayout{display:flex;align-items:center;flex-wrap:wrap;gap:8px;min-width:0}",
  ".dts-card__orderTitle{flex:none;white-space:nowrap}",
  ".dts-card__order{display:flex;flex:1 1 200px;gap:4px;flex-wrap:wrap;min-width:0}",
  ".dts-card__order .dts-card__orderItem{position:relative;display:flex;flex:1 1 0;align-items:center;justify-content:center;min-width:0;min-height:28px;height:auto;padding:4px 3px;background:transparent;color:var(--dsw-alias-label-primary);font-family:inherit;font-weight:400;font-size:11px;line-height:1.3;white-space:normal;overflow-wrap:anywhere;text-align:center;touch-action:none;cursor:grab;user-select:none}",
  ".dts-card__order:not([data-plugin]) .dts-card__orderItem{border:0.5px solid var(--dsw-alias-border-l4,rgba(127,127,127,.22));border-radius:var(--dsw-radius-lg,8px)}",
  "@media (hover:hover){.dts-card__orderItem:hover{background:var(--dsw-alias-interactive-bg-hover)}}",
  ".dts-card__order .dts-card__orderItem[data-dragging]{cursor:grabbing;opacity:.5}",
  ".dts-card__orderGrip{position:absolute;left:2px;top:50%;z-index:1;display:inline-flex;transform:translateY(-50%);color:var(--dsw-alias-label-tertiary);opacity:0;pointer-events:none}",
  ".dts-card__orderItem:hover .dts-card__orderGrip,.dts-card__orderItem:focus-visible .dts-card__orderGrip,.dts-card__orderItem[data-dragging] .dts-card__orderGrip{opacity:1}",
  ".dts-card__orderItem .dts-card__orderRow,.dts-card__orderItem .dts-card__orderSummary{display:flex;flex:1;align-items:center;justify-content:center;min-width:0;min-height:0;padding:0}",
  ".dts-card__order .dts-card__orderItem[data-dts-order-item] .dts-card__orderSummary{cursor:inherit}",
  ".dts-card__orderItem .dts-card__orderSummary>span{min-width:0;font:inherit;line-height:inherit;white-space:normal;overflow-wrap:anywhere;text-align:center}",
  ".dts-card__segments{display:flex;flex:1 1 120px;gap:4px;min-width:0}",
  ".dts-card__segments>button{flex:1 1 0;min-width:0;padding:4px 3px;font-size:11px;line-height:1.3;white-space:normal;overflow-wrap:anywhere}",
  /* 数值行：标签 + 实时值一行在上，整行原生拖动条在下（轨道即边界，值跟手显示） */
  ".dts-card__rowCol{display:flex;flex-direction:column;gap:4px}",
  ".dts-card__rowHead{display:flex;justify-content:space-between;align-items:baseline;font-size:12px;font-weight:400;color:var(--dsw-alias-label-secondary,#667085)}",
  ".dts-card__val{font-variant-numeric:tabular-nums;opacity:0.9}",
  /* 原生 range：宿主样式会重置 thumb 导致拖不动/看不见 → 显式补回 thumb + 轨道 */
  ".dts-card__range{width:100%;min-width:0;margin:2px 0;accent-color:var(--dsw-alias-brand-primary,#4d93f8)}",
  ".dts-card__range::-webkit-slider-runnable-track{height:4px;border-radius:9999px;background:rgba(127,127,127,0.30)}",
  ".dts-card__range::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:14px;height:14px;margin-top:-5px;border:0;border-radius:50%;background:var(--dsw-alias-brand-primary,#4d93f8);cursor:pointer}",
  ".dts-card__range::-moz-range-track{height:4px;border-radius:9999px;background:rgba(127,127,127,0.30)}",
  ".dts-card__range::-moz-range-thumb{width:14px;height:14px;border:0;border-radius:50%;background:var(--dsw-alias-brand-primary,#4d93f8);cursor:pointer}",
  ".dts-themeBtns{display:flex;flex-wrap:wrap;gap:8px}",
  ".dts-themeBtns>button{flex:1 1 120px;min-width:0}",
  /* top = 运行时父级粘顶偏移（sticky-top.js 写入卡根；0.3.x 无顶栏得 0，旧行为）。 */
  ".dts-preview{position:sticky;top:var(--dts-sticky-top,0px);z-index:6;display:flex;flex-direction:column;gap:10px;min-width:0;padding:14px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.22));border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-card-fill,var(--dsw-alias-bg-base,#fff));color:var(--dsw-alias-label-primary,#1b1c20)}",
  "@media (max-height:600px){.dts-preview{position:relative}}",
  /* 预览底栏：档位拖动条占一半、按钮靠右，放弃按钮出现与否不改变拖动条宽度；放不下时换行 */
  ".dts-preview__footer{display:flex;align-items:center;flex-wrap:wrap;gap:8px 16px;min-width:0}",
  ".dts-preview__footer .dts-card__rowCol{flex:0 0 50%;min-width:0}",
  ".dts-preview__footer .dts-card__actions{flex:0 0 auto;max-width:100%;margin-left:auto;padding-top:0}",
  ".dts-preview__layers{position:absolute;inset:0;z-index:-1;border-radius:inherit;overflow:hidden;pointer-events:none}",
  ".dts-preview__stage{display:flex;flex-direction:column;min-width:0;color:var(--dsw-alias-label-primary)}",
  ".dts-preview__menuWrap{position:relative;z-index:2;display:flex;align-items:flex-end;justify-content:flex-end;flex-wrap:wrap;gap:8px;box-sizing:border-box;min-width:0;padding-bottom:8px;pointer-events:none}",
  ".dts-preview__menuWrap>*{pointer-events:auto}",
  ".dts-preview__composer{position:relative;isolation:isolate}",
  ".dts-preview__composer:not([data-dts-host-style]){display:flex;flex-direction:column;gap:12px;padding-top:8px;border-radius:var(--dsw-radius-panel,12px);background:var(--dsw-specific-input-major,var(--dsw-alias-bg-base,#fff));box-shadow:var(--dsw-elevation-soft)}",
  ".dts-preview__grow{position:relative}.dts-preview__input{min-height:36px;padding:4px 12px 0 14px}.dts-preview__placeholder{position:absolute;top:4px;left:14px;right:8px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--dsw-alias-label-caption,#81858c)}",
  ".dts-preview__composerRow{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 8px 8px}.dts-preview__composerTools{display:flex;align-items:center;gap:8px;min-width:0}",
  ".dts-preview__add,.dts-preview__send{width:32px;height:32px;border:0;border-radius:50%;color:inherit}",
  ".dts-preview__appearance{display:flex;align-items:center;flex-wrap:wrap;gap:2px;min-width:0;max-width:100%;margin-right:auto}",
  ".dts-preview__appearance .dts-preview__appearanceChoice{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-module-platform);border:0.5px solid transparent}",
  "@media (hover:hover){.dts-preview__appearance .dts-preview__appearanceChoice:hover:not([aria-pressed='true']){background:var(--dsw-alias-interactive-bg-hover)}}",
  ".dts-preview__appearance .dts-preview__appearanceChoice[aria-pressed='true']{background:var(--dsw-alias-appearance-selected-fill);border-color:var(--dsw-alias-appearance-selected-border)}",
  ".dts-preview__menu:not([data-dts-host-style]){min-width:0;width:100%;padding:10px;box-shadow:var(--dsw-elevation-prominent);color:var(--dsw-alias-label-primary,#1b1c20)}",
  /* 官方菜单原本定位到会话按钮；预览内保留其宽度和外观，只解除弹层定位。 */
  ".dts-preview__menu[data-dts-host-style]{position:relative;inset:auto;flex-shrink:0;margin:0;min-width:0;max-width:100%;max-height:none}",
  ".dts-preview__menu:not([data-dts-host-style]){position:relative;left:0}",
  ".dts-preview__menuLabel{display:flex;justify-content:space-between;gap:8px;min-width:0;padding:0 2px 6px;font-size:12px;color:var(--dsw-alias-label-secondary,#667085)}",
  ".dts-preview__seat{align-self:flex-start}",
  /* 预览舞台的自有变量作用域：舞台外观（data-dts-appearance）不跟随宿主 body 亮暗，
     亮块常驻舞台、暗块由外观属性选择——fg 混色与 :root/body 同源（fgTint）；
     描边/渐变变量由 scopedThemeVarsCss 挂同一作用域（algorithms，同 selectors）。 */
  PREVIEW_STAGE_SCOPE + "{--dts-fg-10:" + fgTint("#0f1115", 10) + ";--dts-fg-26:" + fgTint("#0f1115", FG_TINT_LIGHT_PCT) + "}",
  PREVIEW_DARK_SCOPE + "{--dts-fg-26:" + fgTint("#e8e9ec", FG_TINT_DARK_PCT) + "}",
].join("\n");

/** 幂等样式挂载（找旧 → 变了才写 → 没有则建 + 挂）：CSS 与主题变量层共用同一套
 *  语义（HMR 教训：原地更新，绝不沿用上一版规则）。find 定位既有元素（找不到
 *  返回 null/undefined）；prepare 只在新元素上打标记（认领属性 / id）。 */
function ensureStyleEl(find, css, prepare) {
  var style = find();
  if (style) {
    if (style.textContent !== css) style.textContent = css;
    return style;
  }
  style = document.createElement("style");
  if (prepare) prepare(style);
  style.textContent = css;
  (document.head || document.documentElement).appendChild(style);
  return style;
}

/** 把样式挂进文档并返回元素（清理由 wiring 的 ctx.effect 负责）。 */
function installStyles() {
  try {
    if (typeof document === "undefined" || !document.head) return null;
    return ensureStyleEl(
      function () { return document.querySelector('style[data-plugin-css="' + PACKAGE_ID + '"]'); },
      CSS,
      function (style) { style.setAttribute("data-plugin-css", PACKAGE_ID); },
    );
  } catch (error) {
    return null;
  }
}

export { CSS, PREVIEW_DARK_SCOPE, PREVIEW_STAGE_SCOPE, ensureStyleEl, installStyles };
