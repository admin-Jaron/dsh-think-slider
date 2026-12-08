    /* ══════════ 公共算法层（纯函数：档位语义 / 配色采样 / 动效参数 / 主题 / 触发）══════════ */

    /* ── ZCode thoughtLevelOptions.ts 的关闭档语义（原表移植）── */
    var NO_THOUGHT_LEVEL_VALUES = ["disabled", "false", "no", "none", "nothink", "no-think", "no_think", "off"];

    /** 气泡可配域：normalizeTheme（存储收口）与 bubblesFor（渲染）共用一把尺——
     *  改域只改这里，保存值与实际渲染不会漂移。 */
    var BUBBLE_COUNT_MIN = 1;
    var BUBBLE_COUNT_MAX = 48;
    var BUBBLE_SPEED_MIN = 0.5;
    var BUBBLE_SPEED_MAX = 2;

    function clampNumber(value, min, max) { return Math.max(min, Math.min(max, value)); }

    function normalizeThoughtText(value) {
      return String(value == null ? "" : value).trim().toLowerCase();
    }

    function isNoThoughtLevel(level) {
      return NO_THOUGHT_LEVEL_VALUES.indexOf(normalizeThoughtText(level && level.id)) >= 0;
    }

    /**
     * 能量竖条进度（ZCode：只数「会思考」的档位，关闭档 = 0%）。
     * 返回 { label, meterPct, filled, fraction }。
     */
    function thoughtDisplay(levels, valueId) {
      var index = indexOfLevel(levels, valueId);
      var current = index >= 0 ? levels[index] : null;
      var thinking = [];
      for (var i = 0; i < levels.length; i += 1) if (!isNoThoughtLevel(levels[i])) thinking.push(levels[i]);
      var filled = current !== null && !isNoThoughtLevel(current);
      var meterPct = 0;
      if (filled && thinking.length > 0) {
        meterPct = ((thinking.indexOf(current) + 1) / thinking.length) * 100;
      }
      return {
        label: current !== null ? current.name : "—",
        meterPct: meterPct,
        filled: filled,
        // 思考档线性分数 0..1（off/未填充 = 0；单思考档 = 1）：竖条/文字/胶囊采样共用的一把尺
        fraction: filled ? (thinking.length > 1 ? thinking.indexOf(current) / (thinking.length - 1) : 1) : 0,
      };
    }

    /** 席位 Think 配色（竖条背景 + 档位名文字色）：未填充档两值皆空（= 官方观感）。
     *  会话（seatData 下发）与详情页预览共用——席位配色语义只此一份，改这里两处同生效。 */
    function seatThinkColors(vc, display, meterPair) {
      if (display.filled !== true) return { background: "", textColor: "" };
      return {
        background: meterBackgroundFor(vc, display.meterPct >= vc.sliderGradientThreshold, display.fraction, meterPair),
        textColor: mixRgb(display.fraction, vc.effortFrom, vc.effortTo),
      };
    }

    /** 默认值只借用关闭态外观，不改变宿主值，也不加入可选档位。
     *  draftId（拖动草稿）是最高优先级的显示意图：盖过 optimistic/effective——
     *  组件里不再各自分支「当前显示哪个档」，会话滑杆/席位/无障碍读数都读这里的返回。 */
    function effortPresentation(levels, effectiveId, optimistic, fallbackIndex, draftId) {
      if (draftId !== null && draftId !== undefined) {
        var draftIndex = indexOfLevel(levels, draftId);
        if (draftIndex >= 0) return { index: draftIndex, display: thoughtDisplay(levels, draftId), isDefault: false };
      }
      var id = optimistic !== null ? optimistic.id : effectiveId;
      if (id === null) {
        var offIndex = -1;
        for (var i = 0; i < levels.length; i += 1) {
          if (isNoThoughtLevel(levels[i])) { offIndex = i; break; }
        }
        return { index: offIndex >= 0 ? offIndex : 0, display: thoughtDisplay(levels, null), isDefault: true };
      }
      var index = indexOfLevel(levels, id);
      if (index < 0) index = fallbackIndex;
      var level = levels[index];
      return { index: index, display: thoughtDisplay(levels, level ? level.id : null), isDefault: false };
    }

    /** 菜单滑杆的几何（ZCode：fill 从圆心起算 STOP_INSET_PX，行进区宽 = 100% - THUMB_W_PX；常量与 20-styles 同源）。 */
    function sliderFraction(index, count) {
      if (count <= 1) return count === 1 ? 1 : 0;
      var safe = Math.max(0, Math.min(count - 1, index));
      return safe / (count - 1);
    }

    function fillWidthCss(fraction) {
      return "calc(" + STOP_INSET_PX + "px + (100% - " + THUMB_W_PX + "px) * " + fraction + ")";
    }

    function thumbLeftCss(fraction) {
      return "calc((100% - " + THUMB_W_PX + "px) * " + fraction + ")";
    }

    /** 指针 x → 最近档位下标（与上面同一套几何；认不出 = -1）。 */
    function indexFromClientX(rect, clientX, count) {
      var trackWidth = rect.width - THUMB_W_PX;
      if (!(trackWidth > 0)) return -1;
      return Math.max(0, Math.min(count - 1, Math.round(((clientX - rect.left - STOP_INSET_PX) / trackWidth) * (count - 1))));
    }

    /** 某档位圆心的页面 x（悬停命中判定：圆心 ±10px）。 */
    function stopCenterX(rect, index, count) {
      var trackWidth = rect.width - THUMB_W_PX;
      return trackWidth > 0 ? rect.left + STOP_INSET_PX + (trackWidth * index) / Math.max(1, count - 1) : 0;
    }

    /** 悬停的档位圆点（几何与拖动同一套；触屏不悬停放大；认不出 = -1）。
     *  会话菜单滑杆与详情页预览共用——悬停观感只此一份。 */
    function hoveredStopIndex(rect, clientX, pointerType, count) {
      var index = indexFromClientX(rect, clientX, count);
      var level = count > 0 && index >= 0 && index < count;
      if (!level || pointerType === "touch") return -1;
      return Math.abs(clientX - stopCenterX(rect, index, count)) <= 10 ? index : -1;
    }

    /** 采样混色（给定色对；竖条 custom 模式用）。 */
    function mixRgb(t, from, to) {
      var k = clampNumber(t, 0, 1);
      var a = hexToRgb(from);
      var b = hexToRgb(to);
      return "rgb(" + Math.round(a[0] + (b[0] - a[0]) * k) + ", " +
        Math.round(a[1] + (b[1] - a[1]) * k) + ", " +
        Math.round(a[2] + (b[2] - a[2]) * k) + ")";
    }

    /** 渐变插值空间归一（主题 effort.space 的三态收口）。 */
    function spaceOf(space) {
      return space === "oklab" ? "oklab" : space === "srgb" ? "srgb" : "oklch";
    }

    /**
     * @param gradientOn boolean  已过渐变阈值（调用方算：拉动条/竖条百分比 ≥ 主题阈值）
     * @param meterT number  思考档线性进度 0..1
     * @param meterPair {{from,to}|null}  竖条专属色对（主题 meter.mode="custom"）；null = 跟随（颜色区间）配色
     */
    function meterBackgroundFor(vc, gradientOn, meterT, meterPair) {
      var space = spaceOf(vc.effortSpace);
      if (gradientOn === true) {
        if (meterPair) return gradientCss(meterPair.from, meterPair.to, space);
        var mp = maxPairOf(vc);
        return gradientCss(mp.from, mp.to, space);
      }
      if (meterPair) return mixRgb(typeof meterT === "number" ? meterT : 1, meterPair.from, meterPair.to);
      return mixRgb(typeof meterT === "number" ? meterT : 1, vc.effortFrom, vc.effortTo);
    }

    /** 顶格渐变色对：maxGradient.follow（默认开）= 跟随颜色区间；关掉才是独立 from/to。 */
    function maxPairOf(vc) {
      return vc.sliderGradientFollow === false ? { from: vc.sliderGradientFrom, to: vc.sliderGradientTo } : { from: vc.effortFrom, to: vc.effortTo };
    }

    /** 竖条色对三态：custom = 独立色对 / solid = 固定纯色（to=from → 渐变退化为恒色）/ follow = null（跟随颜色区间）。 */
    function meterPairOf(vc) {
      return vc.seatMeterMode === "custom" ? { from: vc.seatMeterFrom, to: vc.seatMeterTo }
        : vc.seatMeterMode === "solid" ? { from: vc.seatMeterFrom, to: vc.seatMeterFrom } : null;
    }

    /** 气泡动效原表（ZCode ComposerModelMenu.tsx 移植；固定种子错峰流动）。 */
    var EFFORT_BUBBLES = [
      { top: 4, size: 2, duration: 2.6, delay: -0.4 },
      { top: 14, size: 3, duration: 3.2, delay: -2.1 },
      { top: 8, size: 4, duration: 2.8, delay: -1.1 },
      { top: 18, size: 2, duration: 3.6, delay: -0.8 },
      { top: 3, size: 3, duration: 3, delay: -2.5 },
      { top: 12, size: 2, duration: 3.4, delay: -1.7 },
      { top: 6, size: 3, duration: 3.1, delay: -0.9 },
      { top: 17, size: 4, duration: 2.9, delay: -2.3 },
      { top: 10, size: 2, duration: 3.5, delay: -0.2 },
      { top: 2, size: 2, duration: 2.7, delay: -1.8 },
      { top: 15, size: 3, duration: 3.3, delay: -1.2 },
      { top: 7, size: 4, duration: 3.6, delay: -3.1 },
    ];

    /** 气泡动效原表（ZCode ComposerModelMenu.tsx 移植；固定种子错峰流动）。
     *  cfg.count 覆盖数量（BUBBLE_COUNT_MIN~MAX，缺省 = 原表条数），cfg.speed 倍率缩放时长（钳 0.4~6s）。 */
    function bubblesFor(cfg) {
      var speed = cfg && typeof cfg.speed === "number" && cfg.speed > 0 ? clampNumber(cfg.speed, BUBBLE_SPEED_MIN, BUBBLE_SPEED_MAX) : 1;
      var count = cfg && typeof cfg.count === "number" && cfg.count > 0 ? clampNumber(Math.round(cfg.count), BUBBLE_COUNT_MIN, BUBBLE_COUNT_MAX) : EFFORT_BUBBLES.length;
      var out = [];
      for (var i = 0; i < count; i += 1) {
        var template = EFFORT_BUBBLES[i % EFFORT_BUBBLES.length];
        out.push({
          top: template.top,
          size: template.size,
          duration: clampNumber(template.duration / speed, 0.4, 6),
          delay: template.delay,
        });
      }
      return out;
    }

    function isValidHex(value) { return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value); }

    function hexToRgb(hex) {
      var v = isValidHex(hex) ? hex : "#000000";
      return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)];
    }

    function rgbaFrom(hex, alpha) {
      var c = hexToRgb(hex);
      return "rgb(" + c[0] + " " + c[1] + " " + c[2] + " / " + alpha + "%)";
    }

    /** 主题粒子两色（hex）→ 渲染色板：高亮 100% / 主体 76% / 辉光 38%(亮) 68%(暗)，ZCode 层级。 */
    function particlePaletteFrom(particles) {
      var p = particles || {};
      // 扁平配置键（composerParticlesLight/composerParticlesDark）；曾经错读主题嵌套键 colorLight/colorDark，
      // 两个都对不上 → 恒走兜底紫，配置怎么改预览/会话都没变化。
      var light = isValidHex(p.composerParticlesLight) ? p.composerParticlesLight : "#7453b0";
      var dark = isValidHex(p.composerParticlesDark) ? p.composerParticlesDark : "#b392ff";
      return {
        light: { color: rgbaFrom(light, 76), highlight: rgbaFrom(light, 100), glow: rgbaFrom(light, 38) },
        dark: { color: rgbaFrom(dark, 76), highlight: rgbaFrom(dark, 100), glow: rgbaFrom(dark, 68) },
      };
    }

    /** 渐变串生成（mode："oklch"→oklch shorter hue / "oklab" / "srgb"；deg 缺省 "0deg"）。 */
    function gradientCss(from, to, mode, deg) {
      var axis = typeof deg === "string" ? deg : "0deg";
      var interp = mode === "oklab" ? axis + " in oklab" : mode === "srgb" ? axis + " in srgb" : axis + " in oklch shorter hue";
      return "linear-gradient(" + interp + ", " + from + " 0%, " + to + " 100%)";
    }

    /** 辉光四层（1/4/15/26%）从基础色派生（ZCode 层级表）。 */
    function glowLayersFromBase(base) {
      return {
        "01": rgbaFrom(base, 1),
        "04": rgbaFrom(base, 4),
        "15": rgbaFrom(base, 15),
        "26": rgbaFrom(base, 26),
      };
    }

    /** 主题 → CSS 变量声明体（不带选择器）：会话（applyThemeVars）与详情页预览（previewVarsCss）
     *  共用的单一事实源——两处只差选择器前缀，改这里即可全局生效。
     *  亮块含全套（采样色/渐变串）；暗块只含随亮暗切换的 token（辉光四层由描边色派生，底色跟宿主）。 */
    function themeVarDecls(vc) {
      var light = glowLayersFromBase(vc.composerBorderLight);
      var dark = glowLayersFromBase(vc.composerBorderDark);
      var seatLight = glowLayersFromBase(vc.seatBorderLight);
      var seatDark = glowLayersFromBase(vc.seatBorderDark);
      var space = spaceOf(vc.effortSpace);
      var maxPair = maxPairOf(vc);
      return {
        light:
          "--dts-success:" + vc.effortFrom + ";" +
          "--dts-blue:" + vc.effortTo + ";" +
          "--dts-max-grad:" + gradientCss(maxPair.to, maxPair.from, space, "270deg") + ";" +
          "--dts-z-glow-01:" + light["01"] + ";" +
          "--dts-z-glow-04:" + light["04"] + ";" +
          "--dts-z-glow-15:" + light["15"] + ";" +
          "--dts-z-glow-26:" + light["26"] + ";" +
          "--dts-seat-border:" + vc.seatBorderLight + ";" +
          "--dts-seat-glow-01:" + seatLight["01"] + ";" +
          "--dts-seat-glow-04:" + seatLight["04"] + ";" +
          "--dts-seat-glow-15:" + seatLight["15"] + ";" +
          "--dts-seat-glow-26:" + seatLight["26"] + ";" +
          "--dts-composer-border:" + vc.composerBorderLight + ";",
        dark:
          "--dts-z-glow-01:" + dark["01"] + ";" +
          "--dts-z-glow-04:" + dark["04"] + ";" +
          "--dts-z-glow-15:" + dark["15"] + ";" +
          "--dts-z-glow-26:" + dark["26"] + ";" +
          "--dts-seat-border:" + vc.seatBorderDark + ";" +
          "--dts-seat-glow-01:" + seatDark["01"] + ";" +
          "--dts-seat-glow-04:" + seatDark["04"] + ";" +
          "--dts-seat-glow-15:" + seatDark["15"] + ";" +
          "--dts-seat-glow-26:" + seatDark["26"] + ";" +
          "--dts-composer-border:" + vc.composerBorderDark + ";",
      };
    }

    /** 样式变量覆盖层：扁平配置 → CSS 变量；原地更新 textContent（HMR 教训）。
     *  亮 :root + 暗 body[data-ds-dark-theme]；变量清单见 themeVarDecls。 */
    function applyThemeVars(vc, doc) {
      if (typeof document === "undefined" || !document) return;
      var d = doc || document;
      var decls = themeVarDecls(vc);
      var css = ":root{" + decls.light + "}" +
        "body[data-ds-dark-theme]{" + decls.dark + "}";
      var style = d.getElementById("dts-theme-vars");
      if (!style) {
        style = d.createElement("style");
        style.id = "dts-theme-vars";
        (d.head || d.documentElement).appendChild(style);
      }
      if (style.textContent !== css) style.textContent = css;
    }

