import { clampBubbleCount, clampBubbleSpeed, clampNumber, isValidHex } from "./validation.js";
import { STOP_INSET_PX, THUMB_W_PX, HOST_DARK_ATTR } from "./prologue.js";
import { ensureStyleEl } from "./styles.js";
import { PRESET_THEMES, DEFAULT_THEME_ID } from "./settings.js";
import { indexOfLevel } from "./model-data.js";

/* ══════════ 公共算法层（纯函数：档位语义 / 配色采样 / 动效参数 / 主题 / 触发）══════════ */

/* ── ZCode thoughtLevelOptions.ts 的关闭档语义（原表移植）── */
var NO_THOUGHT_LEVEL_VALUES = ["disabled", "false", "no", "none", "nothink", "no-think", "no_think", "off"];

function normalizeThoughtText(value) {
  return String(value == null ? "" : value).trim().toLowerCase();
}

function isNoThoughtLevel(level) {
  return NO_THOUGHT_LEVEL_VALUES.indexOf(normalizeThoughtText(level && level.id)) >= 0;
}

/**
 * 档位指示条与滑杆使用相同的档位位置；关闭档和未知档显示为零。
 * 返回 { label, meterPct, sliderPct, filled, fraction }。
 */
function thoughtDisplay(levels, valueId) {
  var index = indexOfLevel(levels, valueId);
  var current = index >= 0 ? levels[index] : null;
  var thinking = [];
  for (var i = 0; i < levels.length; i += 1) if (!isNoThoughtLevel(levels[i])) thinking.push(levels[i]);
  var filled = current !== null && !isNoThoughtLevel(current);
  var position = index >= 0 ? sliderFraction(index, levels.length) * 100 : 0;
  var meterPct = filled ? position : 0;
  return {
    label: current !== null ? current.name : "—",
    levelCount: levels.length,
    meterPct: meterPct,
    sliderPct: position,
    filled: filled,
    // 思考档线性分数 0..1（off/未填充 = 0；单思考档 = 1）：竖条/文字/胶囊采样共用的一把尺
    fraction: filled ? (thinking.length > 1 ? thinking.indexOf(current) / (thinking.length - 1) : 1) : 0,
  };
}

/** 动效与动效配色共用同一触发条件。 */
function sliderBubblesOn(vc, display) {
  return vc.sliderOn === true && vc.sliderBubbles === true && vc.motionReduced !== true &&
    display.filled === true && display.levelCount > 1 && display.sliderPct >= vc.sliderBubbleThreshold;
}

/** 动效配色是否在场：自定义动效配色开着且气泡正在显示。色对选择、竖条背景与
 *  滑杆填充的 data-max 三处共用同一谓词，阈值/开关语义只在这里改。 */
function effectPairActive(vc, display) {
  return vc.sliderGradientFollow === false && sliderBubblesOn(vc, display);
}

function activeColorPair(vc, display) {
  return effectPairActive(vc, display) ? maxPairOf(vc) : { from: vc.effortFrom, to: vc.effortTo };
}

/** 席位 Think 配色（竖条背景 + 档位名文字色）：未填充档两值皆空（= 官方观感）。
 *  会话（seatData 下发）与详情页预览共用——席位配色语义只此一份，改这里两处同生效。
 *  竖条色对（meterPair）从 vc 自派生：不存在「非 vc 投影来源」的色对，签名只收 vc。 */
function seatThinkColors(vc, display) {
  if (display.filled !== true) return { background: "", textColor: "" };
  var pair = activeColorPair(vc, display);
  return {
    background: meterBackgroundFor(vc, display),
    textColor: vc.seatTextMode === "solid" ? vc.seatTextFixedColor : mixColor(display.fraction, pair.from, pair.to, vc.effortSpace),
  };
}

/** 菜单行文字与模型选择器独立配置，关闭档继续使用官方颜色。 */
function menuEffortTextColor(vc, display) {
  if (vc.menuTextColor !== true || display.filled !== true) return "";
  var pair = activeColorPair(vc, display);
  return vc.menuTextMode === "solid" ? vc.menuTextFixedColor : mixColor(display.fraction, pair.from, pair.to, vc.effortSpace);
}

/** 席位（模型选择器）Think 视觉的共享模型：会话（桥下发）与详情页预览（JSX）同一份——
 *  开关 → 字段/属性的映射只此一份，两条渲染路径不再各自枚举（防「预览有、会话没有」
 *  的静默漂移）。visible 不含档位数判定
 *  （会话侧按需再 && levelCount > 0）；labelOverride 是会话专属的拖动草稿通道，不进模型。 */
function seatVisualModel(vc, display) {
  var colors = seatThinkColors(vc, display);
  return {
    visible: vc.seatThink === true || vc.seatTextColor === true || vc.seatBorderOn === true || vc.seatGlowOn === true,
    meter: vc.seatThink === true,
    order: vc.seatOrder,
    pct: display.meterPct,
    border: vc.seatBorderOn === true,
    glow: vc.seatGlowOn === true,
    color: vc.seatThink === true ? colors.background : "",
    textColor: vc.seatTextColor === true ? colors.textColor : "",
  };
}

/** 未声明具体默认档时借用关闭态外观；已选档位不在列表时保留宿主名称。
 *  draftId（拖动草稿）是最高优先级的显示意图：盖过 optimistic/effective——
 *  组件里不再各自分支「当前显示哪个档」，会话滑杆/席位/无障碍读数都读这里的返回。 */
function effortPresentation(levels, effectiveId, optimistic, fallbackIndex, draftId, retainedLabel) {
  if (draftId !== null && draftId !== undefined) {
    var draftIndex = indexOfLevel(levels, draftId);
    if (draftIndex >= 0) return { index: draftIndex, display: thoughtDisplay(levels, draftId), isDefault: false };
  }
  var id = optimistic !== null ? optimistic.id : effectiveId;
  if (id === null || (typeof id === "string" && id.trim().toLowerCase() === "default")) {
    var offIndex = -1;
    for (var i = 0; i < levels.length; i += 1) {
      if (isNoThoughtLevel(levels[i])) { offIndex = i; break; }
    }
    return { index: offIndex >= 0 ? offIndex : 0, display: thoughtDisplay(levels, null), isDefault: true };
  }
  var index = indexOfLevel(levels, id);
  if (index < 0) {
    index = fallbackIndex;
    var fallback = levels[index];
    var unknown = thoughtDisplay(levels, isNoThoughtLevel({ id: id }) ? null : fallback ? fallback.id : null);
    unknown.label = optimistic !== null ? id : retainedLabel || id;
    return { index: index, display: unknown, isDefault: false };
  }
  return { index: index, display: thoughtDisplay(levels, id), isDefault: false };
}

/** 菜单滑杆的几何（ZCode：fill 从圆心起算 STOP_INSET_PX，行进区宽 = 100% - THUMB_W_PX；常量与 styles 同源）。 */
function sliderFraction(index, count) {
  if (count <= 1) return count === 1 ? 1 : 0;
  return clampNumber(index, 0, count - 1) / (count - 1);
}

function fillWidthCss(fraction) {
  return "calc(" + STOP_INSET_PX + "px + (100% - " + THUMB_W_PX + "px) * " + fraction + ")";
}

function thumbLeftCss(fraction) {
  return "calc((100% - " + THUMB_W_PX + "px) * " + fraction + ")";
}

/** 指针位置映射到圆钮可移动区间；轨道没有可用宽度时返回 null。 */
function fractionFromClientX(rect, clientX) {
  var trackWidth = rect.width - THUMB_W_PX;
  return trackWidth > 0 && Number.isFinite(clientX)
    ? clampNumber((clientX - rect.left - STOP_INSET_PX) / trackWidth, 0, 1) : null;
}

/** 指针 x → 最近档位下标（与上面同一套几何；认不出 = -1）。 */
function indexFromClientX(rect, clientX, count) {
  var fraction = fractionFromClientX(rect, clientX);
  return fraction === null ? -1 : Math.round(fraction * (count - 1));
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

/** sRGB 色对采样。 */
function mixRgb(t, from, to) {
  var k = clampNumber(t, 0, 1);
  var a = hexToRgb(from);
  var b = hexToRgb(to);
  return "rgb(" + Math.round(a[0] + (b[0] - a[0]) * k) + ", " +
    Math.round(a[1] + (b[1] - a[1]) * k) + ", " +
    Math.round(a[2] + (b[2] - a[2]) * k) + ")";
}

/** 跟随档位的单色与渐变使用相同的插值空间；端点沿用 RGB 值。 */
function mixColor(t, from, to, space) {
  var k = clampNumber(t, 0, 1);
  var mode = spaceOf(space);
  if (mode === "srgb" || k === 0 || k === 1 || from === to) return mixRgb(k, from, to);
  var interpolation = mode === "oklch" ? "oklch shorter hue" : "oklab";
  return "color-mix(in " + interpolation + ", " + from + " " + ((1 - k) * 100) + "%, " + to + ")";
}

/** 渐变插值空间归一（主题 effort.space 的三态收口）。 */
function spaceOf(space) {
  return space === "oklab" ? "oklab" : space === "srgb" ? "srgb" : "oklch";
}

/** 固定和自定义竖条独立；跟随时使用当前基础或动效配色。 */
function meterBackgroundFor(vc, display) {
  if (vc.seatMeterMode === "solid") return vc.seatMeterFrom;
  if (vc.seatMeterMode === "custom") return meterGradientCss(vc.seatMeterFrom, vc.seatMeterTo, vc.effortSpace);
  var pair = activeColorPair(vc, display);
  var custom = effectPairActive(vc, display);
  var mode = custom ? vc.sliderGradientMode : vc.effortMode;
  if (mode === "solid") return pair.from;
  if (mode === "level") return mixColor(display.fraction, pair.from, pair.to, vc.effortSpace);
  return meterGradientCss(pair.from, pair.to, vc.effortSpace);
}

/** 竖条渐变以完整竖条高度为尺度，由填充层裁剪；色谱从底部向上。 */
function meterGradientCss(from, to, space) {
  return gradientCss(from, to, spaceOf(space)) + " center bottom / 100% 100cqh no-repeat";
}

/** 动效颜色：follow 为 true 时使用基础色，否则使用独立配色。 */
function maxPairOf(vc) {
  var from = vc.sliderGradientFollow === false ? vc.sliderGradientFrom : vc.effortFrom;
  var to = vc.sliderGradientFollow === false ? vc.sliderGradientTo : vc.effortTo;
  if (vc.sliderGradientFollow === false && vc.sliderGradientMode === "solid") to = from;
  return { from: from, to: to };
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

/** 两种预设共用形状和渲染；HighSpeed 的周期/错峰取 ZCode 原公式。
 *  速度同时缩放周期和延迟，保持每颗气泡的初始相位。 */
function bubblesFor(cfg) {
  var speed = clampBubbleSpeed(cfg && cfg.speed, 1);
  var count = clampBubbleCount(cfg && cfg.count, EFFORT_BUBBLES.length);
  var highspeed = cfg && cfg.rhythm === "highspeed";
  var out = [];
  for (var i = 0; i < count; i += 1) {
    var template = EFFORT_BUBBLES[i % EFFORT_BUBBLES.length];
    var duration = highspeed ? (8 + i % 5) / 10 : template.duration;
    var delay = highspeed ? -i * 0.137 : template.delay;
    out.push({
      top: template.top,
      size: template.size,
      duration: duration / speed,
      delay: delay / speed,
    });
  }
  return out;
}


/** 气泡显现窗宽：每颗从开始显现到完全显现经过的进度长度。 */
var BUBBLE_REVEAL_WINDOW = 0.22;
var GOLDEN_RATIO = 0.6180339887498949;

/** 每颗气泡的显现阈值 0..1：名次按黄金比低差异序分配（任意前缀都均匀铺开，
 *  拖动中逐颗出现不会挤成一团）；末颗 = 1 − 窗宽，进度到 1 时恰好全部完全显现。 */
function bubbleRevealThresholds(count) {
  var order = [];
  for (var i = 0; i < count; i += 1) order.push(i);
  order.sort(function (a, b) {
    var fa = fracOf((a + 1) * GOLDEN_RATIO), fb = fracOf((b + 1) * GOLDEN_RATIO);
    return fa - fb || a - b;
  });
  var out = new Array(count);
  for (var rank = 0; rank < count; rank += 1) {
    out[order[rank]] = count > 1 ? Math.round((rank / (count - 1)) * (1 - BUBBLE_REVEAL_WINDOW) * 10000) / 10000 : 0;
  }
  return out;
}
function fracOf(value) { return value - Math.floor(value); }

/** 滑杆位置（0–100）→ 递减进度：阈值处 0、最高档 1；阈值 ≥ 100 时只有最高档为 1。 */
function bubbleFlowProgress(sliderPct, threshold) {
  var span = 100 - clampNumber(threshold, 0, 100);
  if (span <= 0) return sliderPct >= 100 ? 1 : 0;
  return clampNumber((sliderPct - threshold) / span, 0, 1);
}

/** 递减进度 → 流速倍率 = p²：阈值档位 0、最高档 1，纯由滑杆位置决定。
 *  行程固定为整轨（防抽搐）；effort-slider 低档的慢来自星星只走填充段，这里用二次曲线补回同样落差。 */
function bubbleFlowRate(progress) {
  var p = clampNumber(progress, 0, 1);
  return p * p;
}

/** hex→RGB 的小缓存：滑杆每次渲染都按色对采样（fill 背景 + 竖条 + 文字色），
 *  同一主题下反复 parseInt 同几个串是纯浪费；键域 = 用户可配的合法 hex，天然有界。 */
var HEX_RGB_CACHE = {};
function hexToRgb(hex) {
  var key = String(hex);
  var hit = HEX_RGB_CACHE[key];
  if (hit) return hit;
  var v = isValidHex(hex) ? hex : "#000000";
  var rgb = [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)];
  HEX_RGB_CACHE[key] = rgb;
  return rgb;
}

function rgbaFrom(hex, alpha) {
  var c = hexToRgb(hex);
  return "rgb(" + c[0] + " " + c[1] + " " + c[2] + " / " + alpha + "%)";
}

/** 主题粒子两色（hex）→ 渲染色板：高亮 100% / 主体 76% / 辉光 38%(亮) 68%(暗)，ZCode 层级。
 *  兜底色从默认主题（HighSpeed 预设）派生——预设调色后缺键/非法值用户自动跟随，
 *  不再手抄第二份色值。 */
function particlePaletteFrom(particles) {
  var p = particles || {};
  var fallback = PRESET_THEMES[DEFAULT_THEME_ID].composer;
  // 扁平配置键（composerParticlesLight/composerParticlesDark）；曾经错读主题嵌套键 colorLight/colorDark，
  // 两个都对不上 → 恒走兜底紫，配置怎么改预览/会话都没变化。
  var light = isValidHex(p.composerParticlesLight) ? p.composerParticlesLight : fallback.particlesLight;
  var dark = isValidHex(p.composerParticlesDark) ? p.composerParticlesDark : fallback.particlesDark;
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

/** 计算当前外观下的采样色；固定色和自定义色对保持原值。 */
function visualForAppearance(vc, dark) {
  var from = dark ? vc.effortFromDark : vc.effortFrom;
  var to = dark ? vc.effortToDark : vc.effortTo;
  return Object.assign({}, vc, {
    effortFrom: from, effortTo: vc.effortMode === "solid" ? from : to,
    sliderGradientFrom: dark ? vc.sliderGradientFromDark : vc.sliderGradientFrom,
    sliderGradientTo: dark ? vc.sliderGradientToDark : vc.sliderGradientTo,
  });
}

/** 主题 → CSS 变量声明体（不带选择器）：会话（applyThemeVars）与详情页预览（previewVarsCss）
 *  共用的单一事实源——两处只差选择器前缀，改这里即可全局生效。
 *  亮块含全套（采样色/渐变串）；暗块只含随亮暗切换的 token；四层辉光不再经变量下发——
 *  styles 使用独立的描边和辉光颜色变量派生各层阴影。 */
function themeVarDecls(vc) {
  var space = spaceOf(vc.effortSpace);
  var light = visualForAppearance(vc, false);
  var dark = visualForAppearance(vc, true);
  var maxPair = maxPairOf(light);
  var darkMaxPair = maxPairOf(dark);
  return {
    light:
      "--dts-success:" + light.effortFrom + ";" +
      "--dts-blue:" + light.effortTo + ";" +
      "--dts-base-grad:" + gradientCss(light.effortTo, light.effortFrom, space, "270deg") + ";" +
      "--dts-max-grad:" + gradientCss(maxPair.to, maxPair.from, space, "270deg") + ";" +
      "--dts-seat-border:" + vc.seatBorderLight + ";" +
      "--dts-seat-glow:" + vc.seatGlowLight + ";" +
      "--dts-composer-border:" + vc.composerBorderLight + ";" +
      "--dts-composer-glow:" + vc.composerGlowLight + ";",
    dark:
      "--dts-success:" + dark.effortFrom + ";" +
      "--dts-blue:" + dark.effortTo + ";" +
      "--dts-base-grad:" + gradientCss(dark.effortTo, dark.effortFrom, space, "270deg") + ";" +
      "--dts-max-grad:" + gradientCss(darkMaxPair.to, darkMaxPair.from, space, "270deg") + ";" +
      "--dts-seat-border:" + vc.seatBorderDark + ";" +
      "--dts-seat-glow:" + vc.seatGlowDark + ";" +
      "--dts-composer-border:" + vc.composerBorderDark + ";" +
      "--dts-composer-glow:" + vc.composerGlowDark + ";",
  };
}

/** 亮/暗两块变量声明的选择器包装（单一事实源）：会话挂 :root + body 暗属性；
 *  预览传自己的暗选择器（PREVIEW_DARK_SCOPE——舞台外观不跟随宿主 body），亮暗判定
 *  属性或组合方式变了只改这里（暗属性名 = HOST_DARK_ATTR，prologue 同源）。 */
function scopedThemeVarsCss(decls, scope, darkSelector) {
  var hostDark = "body[" + HOST_DARK_ATTR + "]";
  var darkScope = darkSelector || (scope === ":root" ? hostDark : hostDark + " " + scope);
  return scope + "{" + decls.light + "}" + darkScope + "{" + decls.dark + "}";
}

/** 样式变量覆盖层：扁平配置 → CSS 变量；原地更新 textContent（HMR 教训，
 *  upsert 语义与 installStyles 共用 ensureStyleEl）。
 *  亮 :root + 暗 body[data-ds-dark-theme]；变量清单见 themeVarDecls。返回元素供卸载清理。 */
function applyThemeVars(vc) {
  if (typeof document === "undefined" || !document) return;
  return ensureStyleEl(
    function () { return typeof document.getElementById === "function" ? document.getElementById("dts-theme-vars") : null; },
    scopedThemeVarsCss(themeVarDecls(vc), ":root"),
    function (style) { style.id = "dts-theme-vars"; },
  );
}

export { BUBBLE_REVEAL_WINDOW, applyThemeVars, effectPairActive, bubbleFlowProgress, bubbleFlowRate, bubbleRevealThresholds, bubblesFor, effortPresentation, fillWidthCss, fractionFromClientX, hoveredStopIndex, indexFromClientX, isNoThoughtLevel, maxPairOf, menuEffortTextColor, meterBackgroundFor, mixColor, particlePaletteFrom, scopedThemeVarsCss, seatVisualModel, sliderBubblesOn, sliderFraction, themeVarDecls, thoughtDisplay, thumbLeftCss, visualForAppearance };
