    /* ══════════════════════════ 样式（ZCode 一比一移植）═════════════════════════ */

    /** 四层辉光串（3/4/6.8/12px × 1/4/15/26%）：席位与聊天框（composer）同一派生，
     *  只差描边色变量——调层只改这里，两侧观感不漂移。 */
    function fourLayerGlow(borderVar) {
      return "0 0 3px color-mix(in srgb," + borderVar + " 1%,transparent)," +
        "0 0 4px color-mix(in srgb," + borderVar + " 4%,transparent)," +
        "0 0 6.8px color-mix(in srgb," + borderVar + " 15%,transparent)," +
        "0 0 12px color-mix(in srgb," + borderVar + " 26%,transparent)";
    }

    var CSS = [
      /* 主题令牌：ZCode 的语义色映射到 DSH 的 token；HS 描边/辉光沿用 ZCode 紫。
         四层辉光不设静态层变量——在使用元素上以 color-mix 从描边色按 1/4/15/26% 现场派生
         （与运行时 themeVarDecls 覆写 --dts-*-border 的链路天然同源，暗色/预览局部色自动跟随）。 */
      ":root{--dts-blue:var(--dsw-alias-state-business-primary,#4d93f8);--dts-success:var(--dsw-alias-state-success-primary,#22c55e);--dts-fg-10:color-mix(in srgb,var(--dsw-alias-label-primary,#0f1115) 10%,transparent);--dts-fg-26:color-mix(in srgb,var(--dsw-alias-label-primary,#0f1115) 26%,transparent);--dts-max-grad:linear-gradient(270deg in oklch shorter hue,#a855f7 0%,#4d93f8 100%);--dts-seat-border:#6041ff;--dts-composer-border:#6041ff}",
      "body[data-ds-dark-theme]{--dts-seat-border:#b392ff;--dts-composer-border:#b392ff;--dts-fg-26:color-mix(in srgb,var(--dsw-alias-label-primary,#e8e9ec) 30%,transparent)}",
      // 在实际使用元素组合辉光：CSS 变量在声明元素计算，根节点组合会锁定亮色。
      ".dts-preview__seat[data-dts-seat-glow='1'],button[data-dts-seat-glow='1']{--dts-seat-glow-shadow:" + fourLayerGlow("var(--dts-seat-border,#6041ff)") + "}",
      "[data-composer-card][data-dts-glow='1'],.dts-preview__stage[data-dts-glow='1']{--dts-z-glow-shadow:" + fourLayerGlow("var(--dts-composer-border,#6041ff)") + "}",
      /* ── 模型选框 Think 样式（ZCode：能量竖条 + HS 高级描边挂在 model indicator 上）── */
      ".dts-seat{display:inline-flex;align-items:center;gap:4px}",
      /* 能量竖条：w-1 (4px) + 300ms 弹性回填（spring 过冲曲线来自 ThoughtLevelCycleControl） */
      ".dts-seat__meterFill[data-on='1']{min-height:4px}",
      /* HS 高级描边：挂在模型选框按钮上（HighspeedModelIndicator 的 stable 态），1040ms 过渡 */
      /* 选框描边/辉光组合态：box-shadow 不叠加（后写的整条赢），用组合选择器显式枚举三种状态；
         会话（button）与详情页预览（.dts-preview__seat）同一组规则，逗号并列 */
      ".dts-preview__seat[data-dts-seat='1']:not([data-dts-seat-glow='1']),button[data-dts-seat='1']:not([data-dts-seat-glow='1']){box-shadow:inset 0 0 0 1px var(--dts-seat-border,#6041ff);transition:box-shadow " + AMBIENCE_EASE + "}",
      ".dts-preview__seat[data-dts-seat-glow='1']:not([data-dts-seat='1']),button[data-dts-seat-glow='1']:not([data-dts-seat='1']){box-shadow:var(--dts-seat-glow-shadow);transition:box-shadow " + AMBIENCE_EASE + "}",
      ".dts-preview__seat[data-dts-seat='1'][data-dts-seat-glow='1'],button[data-dts-seat='1'][data-dts-seat-glow='1']{box-shadow:inset 0 0 0 1px var(--dts-seat-border,#6041ff),var(--dts-seat-glow-shadow);transition:box-shadow " + AMBIENCE_EASE + "}",
      /* ── 律动（ZCode 只有静态辉光，这里补上动感）──
         conic 高光沿 1px 描边转圈：@property 角度动画 + 双 mask 留出环带。 */
      /* HS 刻度呼吸：已到达的圆点随律动呼吸（2.4s，与转圈同周期） */
      /* ── 菜单滑杆（composer-thought-slider 一比一）── */
      ".dts-inline{box-sizing:border-box;flex-basis:100%;width:100%;min-width:0;padding:0 2px}",
      ".dts-slider{position:relative;height:32px;width:100%;border-radius:9999px}",
      ".dts-slider[data-disabled='true']{opacity:0.5}",
      ".dts-slider:has(input:focus-visible){outline:2px solid var(--dsw-focus-ring-color,var(--dts-blue));outline-offset:2px}",
      ".dts-slider__visual{position:absolute;inset:0;pointer-events:none}",
      ".dts-slider__track{position:absolute;left:0;right:0;top:4px;height:24px;border-radius:9999px;overflow:hidden;background:var(--dts-fg-10)}",
      ".dts-slider__border{position:absolute;inset:0;border-radius:inherit;border:1px solid var(--dts-fg-10)}",
      /* 填充：纯色绿；MAX 时渐变层淡入（纯色↔渐变不能直接插值，用透明度过渡） */
      ".dts-slider__fill{position:absolute;top:0;bottom:0;left:0;border-radius:9999px;overflow:hidden;background:var(--dts-success);transition:width 120ms ease-out,background-color 200ms ease-out}",
      ".dts-slider__fill::before{content:\"\";position:absolute;inset:0;border-radius:inherit;opacity:0;transition:opacity 200ms ease-out;background:var(--dts-max-grad,linear-gradient(270deg in oklch shorter hue,#4d93f8 0%,#22c55e 100%))}",
      ".dts-slider__fill[data-max='true']::before{opacity:1}",
      ".dts-slider__bubbles{position:absolute;inset:0}",
      ".dts-slider__bubble{position:absolute;left:0;right:0;opacity:0;animation:dts-bubble-flow linear infinite}",
      ".dts-slider__bubbleDot{display:block;border-radius:9999px;background:#fff}",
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
      ".dts-seat__meter{position:relative;display:inline-block;width:4px;height:16px;overflow:hidden;border-radius:9999px;background:color-mix(in srgb,currentColor 10%,transparent);flex-shrink:0;margin:0;vertical-align:middle}",
      ".dts-seat__meterFill{position:absolute;bottom:0;left:0;width:100%;border-radius:9999px;background:var(--dts-success);transition:height 300ms cubic-bezier(0.34,1.56,0.64,1),background-color 200ms ease-out}",
      /* ── HS 输入框氛围（紫描边 + 四层辉光 + AMBIENCE_MS 的 cubic-bezier(0.45,0,0.55,1)；
          辉光色 = 描边色派生；底色跟宿主聊天框自身背景，不覆盖）── */
      "[data-composer-card][data-dts-backdrop='1']{border:1px solid var(--dts-composer-border,#6041ff) !important;transition:border-color " + AMBIENCE_BEZIER + "}",
      "[data-composer-card][data-dts-glow='1']{box-shadow:var(--dts-z-glow-shadow),inset 0 0 24px color-mix(in srgb,var(--dts-composer-border,#6041ff) 3%,transparent) !important;transition:box-shadow " + AMBIENCE_BEZIER + "}",
      /* ── 漂浮粒子层：ZCode 用 444ms 淡入淡出（highspeed-particle-layer；时长与 80-particles 的拆画布延迟同源共享 PARTICLE_FADE_MS）── */
      ".dts-canvas--particles{opacity:0;transition:opacity " + PARTICLE_FADE_MS + "ms cubic-bezier(0.45,0,0.55,1)}",
      /* ── 漂浮粒子画布：非宿主模式回退为固定定位；宿主模式见 --layer（内容之下）── */
      ".dts-canvas{position:fixed;z-index:60;pointer-events:none}",
      /* ZCode：扩散/粒子是壳内背景材质层（内容浮在上面），不是盖住内容的浮层。
         z-index:-1 + 宿主 isolation:isolate → 落在宿主底色之上、内容之下。 */
      ".dts-canvas--layer{position:absolute;left:0;top:0;z-index:-1;border-radius:inherit}",
      ".dts-canvas--layer--deep{z-index:-2}",
      /* 系统「减少动态效果」：气泡、弹性、描边过渡全部静止（ZCode 同款豁免清单） */
      "@media (prefers-reduced-motion: reduce){.dts-slider__bubbles{display:none}.dts-slider__bubble{animation:none}.dts-slider__stop,.dts-slider__thumb,.dts-slider__fill,.dts-slider__fill::before,.dts-seat__meterFill{transition:none}button[data-dts-seat='1'],button[data-dts-seat-glow='1'],[data-composer-card][data-dts-backdrop='1'],[data-composer-card][data-dts-glow='1']{transition:none}}",
      /* ── 设置面板（挂在 body 上，样式必须是全局的）── */
      ".dts-card{display:flex;flex-direction:column;gap:10px;color:var(--dsw-alias-label-primary,#1b1c20)}",
      ".dts-card__opt{display:flex;gap:8px;align-items:center;font-size:13px;cursor:pointer}",
      ".dts-card__actions{display:flex;justify-content:flex-end;gap:8px}",
      ".dts-card button{cursor:pointer;font:inherit;color:inherit;padding:4px 10px;border-radius:6px;border:1px solid rgba(127,127,127,0.35);background:transparent}",
      ".dts-card button:hover{background:rgba(127,127,127,0.14)}",
      ".dts-card__section{margin-top:12px;padding-top:10px;border-top:1px solid rgba(127,127,127,0.18);display:flex;flex-direction:column;gap:6px}",
      ".dts-card__sectionTitle{font-weight:600;font-size:12px;opacity:0.85}",
      ".dts-card__field{display:flex;align-items:center;gap:6px;font-size:12px}",
      ".dts-card__field > span:first-child{flex:0 0 auto;min-width:82px;opacity:0.8}",
      ".dts-card__color{width:30px;height:22px;padding:0;border:1px solid rgba(127,127,127,0.35);border-radius:4px;background:none;cursor:pointer}",
      ".dts-card__select{flex:1;min-width:0;padding:2px 4px;border-radius:4px;background:transparent;color:inherit;border:1px solid rgba(127,127,127,0.35);font:inherit;font-size:12px}",
      /* 数值行：标签 + 实时值一行在上，整行原生拖动条在下（轨道即边界，值跟手显示） */
      ".dts-card__rowCol{display:flex;flex-direction:column;gap:4px}",
      ".dts-card__rowHead{display:flex;justify-content:space-between;align-items:baseline;font-size:12px;opacity:0.85}",
      ".dts-card__val{font-variant-numeric:tabular-nums;opacity:0.9}",
      /* 原生 range：宿主样式会重置 thumb 导致拖不动/看不见 → 显式补回 thumb + 轨道 */
      ".dts-card__range{width:100%;min-width:0;margin:2px 0;accent-color:#4d93f8}",
      ".dts-card__range::-webkit-slider-runnable-track{height:4px;border-radius:9999px;background:rgba(127,127,127,0.30)}",
      ".dts-card__range::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:14px;height:14px;margin-top:-5px;border:0;border-radius:50%;background:#4d93f8;cursor:pointer}",
      ".dts-card__range::-moz-range-track{height:4px;border-radius:9999px;background:rgba(127,127,127,0.30)}",
      ".dts-card__range::-moz-range-thumb{width:14px;height:14px;border:0;border-radius:50%;background:#4d93f8;cursor:pointer}",
      ".dts-themeBtns{display:flex;gap:6px}",
      ".dts-themeBtns button{flex:1;padding:6px 0;border-radius:6px;font-weight:600;cursor:pointer;background:transparent;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,140,0.35))}",
      ".dts-themeBtns button[data-active='true']{background:rgba(96,65,255,0.20);border-color:rgba(96,65,255,0.55)}",
      ".dts-card__save{background:var(--dts-composer-border,#6041ff);color:#fff;border:none;padding:6px 18px;border-radius:6px;cursor:pointer;font-weight:600}",
      ".dts-card__save:disabled{opacity:0.45;cursor:default}",
      ".dts-card__discard{padding:6px 12px;border-radius:6px;cursor:pointer}",
      ".dts-preview{position:sticky;top:0;z-index:6;display:flex;flex-direction:column;gap:10px;padding:10px 10px 12px;margin:0 -10px 2px;background:#fff;border-bottom:1px solid rgba(127,127,127,0.25);border-radius:12px 12px 0 0}",
      "body[data-ds-dark-theme] .dts-preview{background:#151515}",
      ".dts-preview__layers{position:absolute;inset:0;z-index:-1;border-radius:inherit;overflow:hidden;pointer-events:none}",
      ".dts-preview__stage{position:relative;isolation:isolate;display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:12px;background:var(--dsw-menu-surface-fill,rgba(127,127,127,0.08));border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.15))}",
      ".dts-preview__tools{display:flex;gap:8px;align-items:center;font-size:12px;color:var(--dsw-alias-label-tertiary,#81858c)}",
      ".dts-preview__tools button{cursor:pointer;font:inherit;font-size:12px;padding:3px 9px;border-radius:999px;border:1px solid rgba(127,127,127,0.35);background:transparent;color:inherit}",
      ".dts-preview__tools button:hover{background:rgba(127,127,127,0.14)}",
      ".dts-preview__seat{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 8px;border:0;border-radius:8px;background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,0.12));color:var(--dsw-alias-label-primary,#1b1c20);font:inherit;font-size:13px;cursor:default;align-self:flex-start}",
      /* 详情页预览的 HS 激活：舞台容器也吃同款紫描边，给「开了 HS」的直观印象 */
      /* 预览舞台 = composer 壳 mock（hsComposerGlow）；席位 mock = 模型选框（hsSeatGlow） */
      ".dts-preview__stage[data-dts-backdrop='1']{border:1px solid var(--dts-composer-border,#6041ff);transition:border-color " + AMBIENCE_BEZIER + "}",
      ".dts-preview__stage[data-dts-glow='1']{box-shadow:var(--dts-z-glow-shadow),inset 0 0 24px color-mix(in srgb,var(--dts-composer-border,#6041ff) 3%,transparent);transition:box-shadow " + AMBIENCE_BEZIER + "}",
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

    /** 把样式挂进文档。加载器会把它认领为「本插件产出的 style」（HMR 卸载时一并清理）。 */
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

