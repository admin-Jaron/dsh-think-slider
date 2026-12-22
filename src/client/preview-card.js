import { clampNumber, isValidHex, BUBBLE_COUNT_MIN, BUBBLE_COUNT_MAX, BUBBLE_SPEED_MIN, BUBBLE_SPEED_MAX, BUBBLE_SPEED_STEP } from "./validation.js";
import * as React from "react";
import * as UI from "@deepseek-ai/dsh-client-ui-primitives";
import { HOST_DARK_ATTR, ROW_PADDING_BLOCK } from "./prologue.js";
import { t } from "./i18n.js";
import { CSS, PREVIEW_STAGE_SCOPE, PREVIEW_DARK_SCOPE } from "./styles.js";
import { mergeThemePatch, effectiveVisual, SETTINGS_SCHEMA, PRESET_ZCODE_ID, PRESET_HS_ID, presetTheme, resetSettings, writeSettings } from "./settings.js";
import { visualForAppearance, thoughtDisplay, seatVisualModel, scopedThemeVarsCss, themeVarDecls, particlePaletteFrom, menuEffortTextColor, hoveredStopIndex, } from "./algorithms.js";
import { SEAT_CLASS, SEAT_METER_CLASS, SEAT_METER_FILL_CLASS } from "./bridge.js";
import { endSliderVisual, setMeterDragFraction, sliderDragPosition, sliderVisualNodes, trackSliderPointer } from "./slider-visual.js";
import { modelPreviewClasses, modelOrderClasses, composerPreviewClasses } from "./preview-host-styles.js";
import { useSource, usePreviewSession, OfficialSessionControl } from "./preview-session.js";
import { useReducedMotion, useBubbleDistanceDuration, useFloatingParticles, useSettings } from "./components.js";

/* 预览复用会话数据和宿主样式；档位及输入草稿只作用于预览。 */

/** 合成预览档位：Off + 思考档。count = Off 以外的档位数，1~6（名字表就 6 个：
 *  Low/Medium/High/Max/Ultra/Extreme，钳制上限 = 名字表长度，不存在无名档；
 *  官方编辑器规则：至少添加一个 Off 以外的档位，不需要思考请关闭推理等级开关）。
 *  注：官方选框列表还会在 efforts[] 前插 provider-default 兜底行（文案 "Default"，
 *  模型没给 defaultEffort 时的「用模型默认推理」项，非自建档）——示例里不放它。 */
var PREVIEW_LEVEL_NAMES = ["Low", "Medium", "High", "Max", "Ultra", "Extreme"];
/** 预览档位数的可配域：clampPreviewCount 的钳制（被测试钉住）与设置卡拖动条边界同一把尺。 */
var PREVIEW_LEVELS_MIN = 1;
var PREVIEW_LEVELS_MAX = 6;
/** 档位数归一（Number → isFinite → 取整 → 钳域）：makePreviewLevels 的构造与
 *  setShape 的拖动条写入共用——域或归一规则只此一处，两处不漂移。 */
function clampPreviewCount(value) {
  var numeric = Number(value);
  return Number.isFinite(numeric)
    ? clampNumber(Math.round(numeric), PREVIEW_LEVELS_MIN, PREVIEW_LEVELS_MAX)
    : PREVIEW_LEVELS_MIN;
}
function makePreviewLevels(count) {
  var total = clampPreviewCount(count);
  var out = [{ id: "off", name: "Off" }];
  for (var i = 0; i < total; i += 1) out.push({ id: "lvl" + (i + 1), name: PREVIEW_LEVEL_NAMES[i] });
  return out;
}

/** 从宿主样式表读取官方 body 主题变量，按浅色基础 + 可选深色覆盖作用于预览。
 * 不改 body；跳过不可访问的跨域样式表。跟随样式表更新，避免维护另一套颜色表。 */
function officialPreviewTokens(doc, win, dark) {
  var light = {}, darkTokens = {};
  function collect(rules) {
    for (var i = 0; rules && i < rules.length; i += 1) {
      var rule = rules[i];
      if (rule.cssRules && !rule.style) {
        if (rule.media && win && win.matchMedia && !win.matchMedia(rule.conditionText || rule.media.mediaText).matches) continue;
        if (rule.conditionText && !rule.media && typeof CSS !== "undefined" && CSS.supports && !CSS.supports(rule.conditionText)) continue;
        collect(rule.cssRules);
        continue;
      }
      if (!rule.style || !rule.selectorText) continue;
      // 快筛：目标只有 body 与 body[data-ds-dark-theme] 两种选择器，不含 "body"
      // 的规则不必切分选择器列表（免掉绝大多数规则的 split+map 分配）。
      if (rule.selectorText.indexOf("body") < 0) continue;
      var selectors = rule.selectorText.split(",").map(function (s) { return s.trim(); });
      var isLight = selectors.indexOf("body") >= 0;
      var isDark = selectors.indexOf("body[" + HOST_DARK_ATTR + "]") >= 0 || selectors.indexOf('body[' + HOST_DARK_ATTR + '=""]') >= 0;
      if (!isLight && !isDark) continue;
      for (var j = 0; j < rule.style.length; j += 1) {
        var name = rule.style[j];
        if (name.indexOf("--dsw-") !== 0) continue;
        if (isLight) light[name] = rule.style.getPropertyValue(name).trim();
        if (isDark) darkTokens[name] = rule.style.getPropertyValue(name).trim();
      }
    }
  }
  var sheets = doc && doc.styleSheets;
  for (var i = 0; sheets && i < sheets.length; i += 1) {
    try { collect(sheets[i].cssRules); } catch (error) { /* 跨域样式表不可读取 */ }
  }
  return dark ? Object.assign(light, darkTokens) : light;
}

function usePreviewAppearance(mode) {
  var system = React.useState(function () {
    return typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)").matches : false;
  });
  React.useEffect(function () {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    var media = window.matchMedia("(prefers-color-scheme: dark)");
    var update = function () { system[1](media.matches); };
    update();
    if (media.addEventListener) media.addEventListener("change", update);
    else if (media.addListener) media.addListener(update);
    return function () {
      if (media.removeEventListener) media.removeEventListener("change", update);
      else if (media.removeListener) media.removeListener(update);
    };
  }, []);
  var dark = mode === "dark" || (mode === "system" && system[0]);
  var tokenState = React.useState({});
  var stylesState = React.useState({ model: null, composer: null });
  React.useEffect(function () {
    if (typeof document === "undefined") return undefined;
    var update = function () {
      tokenState[1](officialPreviewTokens(document, typeof window !== "undefined" ? window : null, dark));
      stylesState[1]({ model: modelPreviewClasses(document), composer: composerPreviewClasses(document) });
    };
    update();
    if (typeof MutationObserver === "undefined" || !document.head) return undefined;
    // head 的写入（宿主/其它插件注 style、本插件原地更新变量层）往往成串发生：
    // 收敛成一次 trailing 去抖的全量重收，不为每次突变各付一遍 O(全部规则)。
    var timer = null;
    var observer = new MutationObserver(function () {
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(function () { timer = null; update(); }, 150);
    });
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return function () {
      observer.disconnect();
      if (timer !== null) clearTimeout(timer);
    };
  }, [dark]);
  return { dark: dark, tokens: tokenState[0], hostStyles: stylesState[0] };
}

/** 预览里可拖的那根 ZCode 滑杆（与真实菜单滑杆同一渲染函数）。vc = 草稿配置的扁平投影。 */
function SliderPreview(props) {
  // 配置来自父级草稿；外观和减少动态效果分别订阅。
  var baseVc = props.vc;
  var appearanceState = React.useState("system");
  var appearance = usePreviewAppearance(appearanceState[0]);
  var session = usePreviewSession(props.ctx);
  var modelStyles = appearance.hostStyles.model;
  var composerStyles = appearance.hostStyles.composer;
  var motionReduced = useReducedMotion();
  var vc = React.useMemo(function () {
    return Object.assign(visualForAppearance(baseVc, appearance.dark), { motionReduced: motionReduced });
  }, [baseVc, appearance.dark, motionReduced]);
  var countState = React.useState(5);
  var count = countState[0];
  var setShape = function (n) {
    cancelPreviewDrag();
    var next = clampPreviewCount(n);
    countState[1](next);
    indexState[1](next);
  };
  // 初始停在最高档，便于预览动效和触发后的配色。
  var indexState = React.useState(function () { return count; });
  var index = indexState[0];
  var setIndex = indexState[1];
  var hoverState = React.useState(-1);
  var hovered = hoverState[0];
  var setHovered = hoverState[1];
  var draftState = React.useState("");
  var menuState = React.useState(true);
  var menuOpen = menuState[0];
  var layerRef = React.useRef(null);
  var stageRef = React.useRef(null);
  var seatRef = React.useRef(null);
  var previewMenuRef = React.useRef(null);
  var geometryState = React.useState({ right: 0, overlap: 0 });
  var geometry = geometryState[0];
  var previewSliderRef = React.useRef(null);
  var previewDrag = React.useRef(null);
  React.useEffect(function () {
    return function () {
      cancelPreviewDrag();
    };
  }, [vc.sliderMotion, menuOpen, vc.sliderOn]);
  function clearPreviewDrag() {
    var active = previewDrag.current;
    if (!active) return;
    previewDrag.current = null;
    endSliderVisual(active.root);
    var fill = seatRef.current && seatRef.current.querySelector("." + SEAT_METER_FILL_CLASS);
    setMeterDragFraction(fill, null);
    if (active.cleanup) active.cleanup();
  }
  function cancelPreviewDrag() {
    var active = previewDrag.current;
    if (!active) return;
    clearPreviewDrag();
    setIndex(active.originalIndex);
    setHovered(-1);
  }
  function previewDragMove(event) {
    var active = previewDrag.current;
    if (!active || (event.pointerId !== undefined && event.pointerId !== active.pointerId)) return;
    var next = sliderDragPosition(active.root, active.target, event.clientX, active.count,
      active.follow, false, function (fraction) {
        var fill = seatRef.current && seatRef.current.querySelector("." + SEAT_METER_FILL_CLASS);
        setMeterDragFraction(fill, fraction);
      });
    if (next >= 0 && next !== active.index) {
      active.index = next;
      setIndex(next);
    }
  }
  function finishPreviewDrag(event, commit) {
    var active = previewDrag.current;
    if (!active || (event.pointerId !== undefined && event.pointerId !== active.pointerId)) return;
    if (!commit) { cancelPreviewDrag(); return; }
    previewDragMove(event);
    clearPreviewDrag();
    setHovered(-1);
  }
  function startPreviewDrag(event) {
    if ((typeof event.button === "number" && event.button !== 0) || previewDrag.current) return;
    event.preventDefault();
    var active = { target: event.currentTarget, pointerId: event.pointerId, originalIndex: index, index: index,
      root: previewSliderRef.current, count: count + 1, follow: vc.sliderMotion === "follow", cleanup: null };
    previewDrag.current = active;
    previewDragMove(event);
    active.cleanup = trackSliderPointer(active.target, active.pointerId, previewDragMove,
      function (e) { finishPreviewDrag(e, true); }, function (e) { finishPreviewDrag(e, false); });
  }
  // 外观暗色的 ref 镜像：粒子 getDark 闭包读 ref（不捕获渲染期值），明暗切换
  // 由 particles 的 resize 轮询无重启换色——不必把 dark 编进启停钥匙。
  var darkRef = React.useRef(appearance.dark);
  darkRef.current = appearance.dark;
  useBubbleDistanceDuration(previewSliderRef, vc.sliderOn === true && menuOpen);
  React.useEffect(function () {
    var card = stageRef.current, seat = seatRef.current, menu = previewMenuRef.current;
    if (!card || !seat || !card.getBoundingClientRect || !seat.getBoundingClientRect) return undefined;
    function measure() {
      var a = card.getBoundingClientRect(), b = seat.getBoundingClientRect();
      if (!(a.width > 0 && b.width > 0)) return;
      var menuWidth = menu && menu.getBoundingClientRect ? menu.getBoundingClientRect().width : 0;
      var right = Math.max(0, Math.min(a.right - b.right, a.width - menuWidth)), overlap = Math.max(0, b.top - a.top);
      geometryState[1](function (old) { return Math.abs(old.right - right) < 0.5 && Math.abs(old.overlap - overlap) < 0.5 ? old : { right: right, overlap: overlap }; });
    }
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    var observer = new ResizeObserver(measure);
    observer.observe(card); observer.observe(seat); if (menu) observer.observe(menu);
    return function () { observer.disconnect(); };
  }, [menuOpen, modelStyles, composerStyles, session.modelName, vc.sliderOn, vc.menuTextColor]);

  var levels = React.useMemo(function () { return makePreviewLevels(count); }, [count]);
  var levelCount = levels.length;
  var display = thoughtDisplay(levels, levels[index].id);
  var seatModel = seatVisualModel(vc, display);
  var modelLabel = session.modelName || t(session.modelLoading ? "模型加载中" : "请选择模型");
  var badge = session.model && session.model.badge;
  var badgeText = "";
  try { if (badge) badgeText = props.ctx.locale.resolveText(badge.text); } catch (error) { /* host locale unavailable */ }
  var modelLabelNode = session.model ? React.createElement("span", { "data-provider-id": session.providerId, "data-model-id": session.model.id },
    badge && badgeText && UI.Tag ? React.createElement("span", { className: modelStyles && modelStyles.badgedName },
      React.createElement(UI.Tag, { className: modelStyles && modelStyles.badge, tone: badge.tone }, badgeText), " ",
      React.createElement("span", { className: modelStyles && modelStyles.badgedNameText }, modelLabel)) : modelLabel) : modelLabel;

  // 草稿变量与会话共享生成逻辑；暗块选择器 = 舞台外观属性（不跟随宿主 body 亮暗，
  // 与 styles 的舞台 fg 规则同一约定）——组件只设 data-dts-appearance 属性。
  var previewVarsCss = React.useMemo(function () {
    return scopedThemeVarsCss(themeVarDecls(baseVc), PREVIEW_STAGE_SCOPE, PREVIEW_DARK_SCOPE);
  }, [baseVc]);

  // 漂浮粒子：开关开时直接在预览舞台上跑同一套 96 颗粒子；
  // 颜色烘进 sprite 是一次性的 → 调色板变化必须停旧挂新（否则改色无反应；
  // 重烘指纹由 useFloatingParticles 从色板内容自派生，这里只传常量作用域键）。
  var particlePalette = React.useMemo(function () { return particlePaletteFrom(vc); }, [vc]);
  useFloatingParticles(
    vc.composerParticlesOn === true,
    function () {
      var stage = stageRef.current;
      if (!stage || typeof stage.getBoundingClientRect !== "function") return null;
      var rect = stage.getBoundingClientRect();
      return rect && rect.width > 0 ? rect : null;
    },
    function () { return layerRef.current; },
    particlePalette,
    "preview",
    function () { return darkRef.current; },
  );

  return React.createElement(
    "div",
    { className: "dts-preview", "data-dts-part": "preview", "data-dts-appearance": appearance.dark ? "dark" : "light", style: appearance.tokens },
    React.createElement("style", {
      "data-dts-part": "preview-vars",
      key: "preview-vars",
      dangerouslySetInnerHTML: { __html: previewVarsCss },
    }),
    React.createElement(
      "div",
      {
        className: "dts-preview__stage",
        "data-dts-part": "preview-stage",
        // 舞台外观：亮暗两块变量（描边/渐变/fg）全由上面的 previewVarsCss 与
        // styles 的舞台规则按该属性选择，组件不再内联覆写任何变量。
        "data-dts-appearance": appearance.dark ? "dark" : "light",
      },
      React.createElement(
        "div", { className: "dts-preview__menuWrap", "data-plugin": modelStyles ? "@deepseek-ai/dsh-client-ui-model-selection" : undefined },
        React.createElement("div", { className: "dts-preview__appearance" },
        [ { value: "light", label: "浅色", icon: UI.IconLightOutlineMedium }, { value: "dark", label: "深色", icon: UI.IconDarkOutlineMedium }, { value: "system", label: "跟随系统", icon: UI.IconFollowsystemOutlineMedium } ].map(function (option) {
          return React.createElement(UI.Button, { key: option.value, type: "button", size: "sm", variant: "ghost", className: "dts-preview__appearanceChoice",
            "aria-pressed": appearanceState[0] === option.value, onClick: function () { appearanceState[1](option.value); } },
            option.icon ? React.createElement(option.icon) : null, t(option.label));
        })),
        (vc.sliderOn === true || vc.menuTextColor === true) ? React.createElement(UI.MenuSurface,
        { className: modelStyles ? "dts-preview__menu " + modelStyles.menu + " " + modelStyles.settingsMenu : "dts-preview__menu",
          "data-dts-part": "preview-menu", "data-dts-host-style": modelStyles ? "1" : undefined,
          style: { marginRight: geometry.right + "px", marginBottom: -geometry.overlap + "px", visibility: menuOpen ? "visible" : "hidden" }, ref: previewMenuRef, "aria-hidden": !menuOpen },
        React.createElement("div", { className: modelStyles ? modelStyles.cell : "dts-preview__menuLabel",
          "data-dts-part": "preview-effort-row", style: vc.sliderOn === true ? {
            height: "auto", flexWrap: "wrap", paddingTop: ROW_PADDING_BLOCK, paddingBottom: ROW_PADDING_BLOCK,
          } : undefined },
          React.createElement("span", { className: modelStyles ? modelStyles.cellLabel : undefined }, t("思考档位")),
          React.createElement("span", { className: modelStyles ? modelStyles.cellValue : undefined,
            "data-dts-part": "preview-menu-value", style: { color: menuEffortTextColor(vc, display) || undefined } }, levels[index].name),
        UI.IconChevronRightOutlineRegular ? React.createElement(UI.IconChevronRightOutlineRegular, { className: modelStyles ? modelStyles.cellChevron : undefined, size: 12 }) : null,
        vc.sliderOn === true ? React.createElement(
        "div", { className: "dts-inline" }, React.createElement("div",
        { className: "dts-slider", "data-dts-part": "preview-slider", "data-disabled": "false", ref: previewSliderRef },
        sliderVisualNodes({
          levels: levels,
          index: index,
          display: display,
          disabled: false,
          vc: vc,
          hoveredIndex: hovered,
        }),
        React.createElement("input", {
          type: "range",
          className: "dts-range",
          "data-dts-part": "preview-range",
          min: 0,
          max: Math.max(0, levelCount - 1),
          step: 1,
          value: index,
          "aria-label": t("思考档位"),
          onChange: function (event) { if (!previewDrag.current) setIndex(Number(event.currentTarget.value)); },
          onPointerDown: startPreviewDrag,
          onPointerMove: function (event) {
            if (previewDrag.current) { previewDragMove(event); return; }
            // 几何或档位数可能变化，同坐标也要重新判定；命中不变时不重渲染。
            var next = hoveredStopIndex(event.currentTarget.getBoundingClientRect(), event.clientX, event.pointerType, levelCount);
            if (next !== hovered) setHovered(next);
          },
          onPointerUp: function (event) { finishPreviewDrag(event, true); },
          onPointerCancel: function (event) { finishPreviewDrag(event, false); },
          onLostPointerCapture: function (event) { finishPreviewDrag(event, false); },
          onPointerLeave: function () { setHovered(-1); },
        }),
        )) : null),
      ) : null),
      React.createElement("div", { "data-plugin": composerStyles ? "@deepseek-ai/dsh-client-ui-conversation" : undefined },
      React.createElement("div", { className: ["dts-preview__composer", composerStyles && composerStyles.card].filter(Boolean).join(" "),
        "data-dts-part": "preview-composer", "data-dts-host-style": composerStyles ? "1" : undefined,
        "data-dts-backdrop": vc.composerBorderOn === true ? "1" : undefined,
        "data-dts-glow": vc.composerGlowOn === true ? "1" : undefined, ref: stageRef },
      React.createElement("div", { className: "dts-preview__layers", "data-dts-part": "preview-layers", "aria-hidden": "true", ref: layerRef }),
      React.createElement("div", { className: composerStyles ? composerStyles.scroll : undefined },
        React.createElement("div", { className: composerStyles ? composerStyles.grow : "dts-preview__grow" },
          React.createElement("div", { className: composerStyles ? composerStyles.input : "dts-preview__input", contentEditable: "plaintext-only", role: "textbox", "aria-multiline": "true", "aria-label": t("输入框占位"), "data-dts-part": "preview-input", onInput: function (event) { draftState[1](event.currentTarget.innerText || ""); } }),
          !draftState[0] ? React.createElement("div", { className: composerStyles ? composerStyles.placeholder : "dts-preview__placeholder", "aria-hidden": "true" }, t("输入框占位")) : null)),
      React.createElement("div", { className: composerStyles ? composerStyles.row : "dts-preview__composerRow" },
      React.createElement("div", { className: composerStyles ? composerStyles.tools : "dts-preview__composerTools" },
        React.createElement("button", { type: "button", className: composerStyles ? composerStyles.add : "dts-preview__add", tabIndex: -1, "aria-disabled": true, "aria-label": t("添加文件或调用指令") },
          UI.IconPlusOutlineMedium ? React.createElement(UI.IconPlusOutlineMedium, { size: 14 }) : "+"),
        React.createElement("div", { className: composerStyles ? composerStyles.modes : "dts-preview__composerTools" },
          React.createElement(OfficialSessionControl, { ctx: props.ctx, session: session, slot: "conversation.input.permission", module: "@deepseek-ai/dsh-client-ui-permission-presets" }),
          React.createElement(OfficialSessionControl, { ctx: props.ctx, session: session, slot: "conversation.input.plan", module: "@deepseek-ai/dsh-client-ui-plan" }))),
      React.createElement("div", { className: composerStyles ? composerStyles.trailing : "dts-preview__composerTools" },
      React.createElement("span", { "data-plugin": modelStyles ? "@deepseek-ai/dsh-client-ui-model-selection" : undefined },
      React.createElement(
        modelStyles ? "button" : UI.Button,
        {
          className: modelStyles ? "dts-preview__seat " + modelStyles.trigger : "dts-preview__seat",
          ...(modelStyles ? {} : { variant: "ghost", size: "sm" }), type: "button",
          "data-dts-part": "preview-seat",
          "data-dts-seat-order": vc.seatOrder,
          ref: seatRef,
          "aria-expanded": menuOpen,
          title: modelLabel + " · " + levels[index].name,
          onClick: function () { menuState[1](!menuOpen); },
          "data-dts-seat": seatModel.border ? "1" : undefined,
          "data-dts-seat-glow": seatModel.glow ? "1" : undefined,
        },
        UI.IconDataOutlineRegular && modelStyles ? React.createElement(UI.IconDataOutlineRegular, { className: modelStyles.triggerIcon, size: 16, "data-dts-seat-prefix": "1" }) : null,
        React.createElement("span", { className: modelStyles ? modelStyles.triggerLabel : undefined, "data-dts-seat-part": "model" },
          modelLabelNode),
        seatModel.meter ? React.createElement(
          "span",
          { className: SEAT_CLASS, "data-dts-part": "preview-seat-think", "data-dts-seat-part": "meter", "aria-hidden": "true" },
          React.createElement(
            "span",
            { className: SEAT_METER_CLASS },
            React.createElement("span", {
              className: SEAT_METER_FILL_CLASS,
              style: {
                height: seatModel.pct + "%",
                background: display.filled ? seatModel.color : undefined,
              },
            }),
          ),
        ) : null,
        React.createElement(
          "span",
          {
            className: ["dts-preview__seatEffort", modelStyles && (modelStyles.triggerEffort || modelStyles.triggerCaption)].filter(Boolean).join(" "),
            "data-dts-seat-part": "effort",
            style: seatModel.textColor !== "" ? { color: seatModel.textColor } : undefined,
          },
          levels[index].name,
        ),
        UI.IconChevronDownOutlineRegular && modelStyles ? React.createElement(UI.IconChevronDownOutlineRegular, { className: [modelStyles.chevron, menuOpen && modelStyles.chevronOpen].filter(Boolean).join(" "), size: 12 }) : null,
      )),
      React.createElement("button", { type: "button", className: composerStyles ? composerStyles.primary : "dts-preview__send", disabled: !draftState[0].trim(), "aria-label": t("发送消息"), "data-dts-part": "preview-send" },
        React.createElement("svg", { viewBox: "0 0 16 16", width: 16, height: 16, "aria-hidden": true }, React.createElement("path", { d: "M8.3125 0.980183C8.66767 1.0531 8.97902 1.20418 9.2627 1.43233C9.48724 1.61297 9.73029 1.85793 9.97949 2.10714L14.707 6.83468L13.293 8.24874L9 3.95577V15.0417H7V3.95577L2.70703 8.24874L1.29297 6.83468L6.02051 2.10714C6.26971 1.85793 6.51277 1.61297 6.7373 1.43233C6.97662 1.23986 7.28445 1.04402 7.6875 0.980183C7.8973 0.947006 8.1031 0.95516 8.3125 0.980183Z", fill: "currentColor" })))
      )))),
    ),
    themeSliderRow(
      t("档位"), String(count),
      React.createElement("input", {
        type: "range", className: "dts-card__range", min: PREVIEW_LEVELS_MIN, max: PREVIEW_LEVELS_MAX, step: 1, value: count,
        "aria-label": t("档位"),
        onChange: function (event) { setShape(Number(event.currentTarget.value)); },
      }),
      "preview-count", { "data-dts-part": "preview-count" },
    ),
    props.actions,
  );
}

/* ── 卡片控件助手 ── */
function themeSectionTitle(text) {
  return React.createElement("div", { className: "dts-card__sectionTitle" }, text);
}
function settingsGroup(key, children) {
  return React.createElement("div", { className: "dts-card__group", key: key }, children);
}
function settingsInlineGrid(key, children) {
  return React.createElement("div", { className: "dts-card__inlineGrid", key: key }, children);
}
/** 多选一沿用官方按钮；每个选项可键盘聚焦并通过 aria-pressed 声明选中状态。 */
function segmentedControl(label, value, options, onChange) {
  return React.createElement("div", { className: "dts-card__segments", role: "group", "aria-label": label },
    options.map(function (option) {
      var selected = option.value === value;
      return React.createElement(UI.Button, {
        key: option.value, type: "button", size: "sm", variant: selected ? "primary" : "outline",
        "aria-pressed": selected, onClick: function () { onChange(option.value); },
      }, option.label);
    }));
}
function themeFieldRow(label, control, key, tag) {
  return React.createElement(tag || "label", {
    className: "dts-card__field", key: key,
  },
  React.createElement("span", null, label), control);
}
/** 数值行：标签 + 实时值同行（拖动即变），整行原生拖动条在下。attrs 透传外层
 *  div（预览档位数行的 data-dts-part 标记由此携带）。 */
function themeSliderRow(labelText, valueText, input, key, attrs) {
  return React.createElement("div", Object.assign({
    className: "dts-card__rowCol", key: key,
  }, attrs),
  React.createElement(
    "div",
    { className: "dts-card__rowHead" },
    React.createElement("span", null, labelText),
    React.createElement("span", { className: "dts-card__val" }, valueText),
  ),
  input);
}
/** 保留输入中间态；只把合法颜色写入草稿。失焦时支持三位简写并还原无效输入。
 *  完整 hex 规则复用 validation 的 isValidHex；
 *  hexDraftOk 是输入框中间态的宽容判定（# 可省、允许三位简写）。 */
function ColorInput(props) {
  var textState = React.useState(props.value);
  var text = textState[0];
  var setText = textState[1];
  React.useEffect(function () { setText(props.value); }, [props.value]);
  var HEX3_RE = /^[0-9a-fA-F]{3}$/;
  function stripped(raw) { return raw.trim().replace(/^#/, ""); }
  function fullHex(raw) {
    var hex = stripped(raw);
    return isValidHex("#" + hex) ? "#" + hex.toLowerCase() : null;
  }
  function hexDraftOk(raw) {
    var hex = stripped(raw);
    return HEX3_RE.test(hex) || isValidHex("#" + hex);
  }
  function finish() {
    var hex = stripped(text);
    if (HEX3_RE.test(hex)) hex = hex.replace(/./g, function (ch) { return ch + ch; });
    var next = fullHex(hex);
    setText(next || props.value);
    if (next && next !== props.value) props.onChange(next);
  }
  var swatch = React.createElement("input", {
    type: "color", className: "dts-card__swatch", value: props.value, "aria-label": props.label,
    onChange: function (event) { setText(event.currentTarget.value); props.onChange(event.currentTarget.value); },
  });
  return React.createElement(UI.Input, {
    type: "text", className: "dts-card__color", icon: swatch, value: text,
    "aria-label": props.label, "aria-invalid": text !== "" && !hexDraftOk(text) || undefined,
    spellCheck: false, autoComplete: "off", placeholder: "#RRGGBB",
    onChange: function (event) {
      var raw = event.currentTarget.value;
      setText(raw);
      var next = fullHex(raw);
      if (next && next !== props.value) props.onChange(next);
    },
    onBlur: finish,
    onKeyDown: function (event) { if (event.key === "Enter") event.currentTarget.blur(); },
  });
}
function themeColorInput(value, label, onChange, key) {
  return React.createElement(ColorInput, { key: key, value: value, label: label, onChange: onChange });
}
/** 读取已加载的官方模型排序样式；模块尚未加载时使用主题令牌回退。 */
function useModelOrderStyles() {
  var state = React.useState(null);
  React.useEffect(function () {
    if (typeof document === "undefined") return undefined;
    var update = function () { state[1](modelOrderClasses(document)); };
    update();
    if (typeof MutationObserver === "undefined" || !document.head) return undefined;
    var timer = null;
    var observer = new MutationObserver(function () {
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(function () { timer = null; update(); }, 150);
    });
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return function () { observer.disconnect(); if (timer !== null) clearTimeout(timer); };
  }, []);
  return state[0];
}

/** 指针在窗口内移动时持续排序，取消则恢复拖动前的草稿。 */
function SeatOrderControl(props) {
  var drag = React.useRef(null);
  var listRef = React.useRef(null);
  var orderRef = React.useRef(props.value.split("-"));
  var changeRef = React.useRef(props.onChange);
  var meterRef = React.useRef(props.meterVisible);
  var styles = useModelOrderStyles();
  orderRef.current = props.value.split("-");
  changeRef.current = props.onChange;
  meterRef.current = props.meterVisible;
  var dragState = React.useState("");
  var labels = { model: t("模型名称"), effort: t("档位文字"), meter: t("{level}指示条", { level: t("档位") }) };
  function visibleOrder() {
    return orderRef.current.filter(function (part) { return part !== "meter" || meterRef.current; });
  }
  function move(part, index) {
    var full = orderRef.current.slice();
    var visible = visibleOrder();
    var from = visible.indexOf(part);
    index = clampNumber(index, 0, visible.length - 1);
    if (from < 0 || from === index) return;
    visible.splice(from, 1);
    visible.splice(index, 0, part);
    var next = full.map(function (item) { return item === "meter" && !meterRef.current ? item : visible.shift(); });
    orderRef.current = next;
    changeRef.current(next.join("-"));
  }
  function clearDrag(cancel) {
    var active = drag.current;
    if (!active) return;
    drag.current = null;
    window.removeEventListener("pointermove", active.move);
    window.removeEventListener("pointerup", active.up);
    window.removeEventListener("pointercancel", active.cancel);
    window.removeEventListener("blur", active.cancel);
    if (cancel) changeRef.current(active.original);
    dragState[1]("");
  }
  React.useEffect(function () { return function () {
    var active = drag.current;
    if (!active) return;
    window.removeEventListener("pointermove", active.move);
    window.removeEventListener("pointerup", active.up);
    window.removeEventListener("pointercancel", active.cancel);
    window.removeEventListener("blur", active.cancel);
    drag.current = null;
  }; }, []);
  return React.createElement("div", { className: "dts-card__order", role: "group", "aria-label": t("显示顺序"), ref: listRef,
    "data-plugin": styles ? "@deepseek-ai/dsh-client-ui-settings-models" : undefined },
    visibleOrder().map(function (part) {
      return React.createElement("button", {
        key: part, type: "button", className: ["dts-card__orderItem", styles && styles.modelEntry].filter(Boolean).join(" "),
        "data-dts-order-item": part,
        "data-dragging": dragState[0] === part ? "true" : undefined,
        onPointerDown: function (event) {
          if (drag.current || (typeof event.button === "number" && event.button !== 0)) return;
          event.preventDefault();
          event.currentTarget.focus();
          var active = { id: event.pointerId, original: orderRef.current.join("-") };
          active.move = function (e) {
            if (!drag.current || e.pointerId !== active.id || !listRef.current) return;
            var children = listRef.current.querySelectorAll("[data-dts-order-item]");
            var best = -1, distance = Infinity;
            for (var i = 0; i < children.length; i += 1) {
              var rect = children[i].getBoundingClientRect();
              var dx = e.clientX - (rect.left + rect.width / 2), dy = e.clientY - (rect.top + rect.height / 2);
              var next = dx * dx + dy * dy;
              if (next < distance) { distance = next; best = i; }
            }
            if (best >= 0) move(part, best);
          };
          active.up = function (e) { if (e.pointerId === active.id) clearDrag(false); };
          active.cancel = function (e) { if (e.type === "blur" || e.pointerId === active.id) clearDrag(true); };
          drag.current = active;
          dragState[1](part);
          window.addEventListener("pointermove", active.move);
          window.addEventListener("pointerup", active.up);
          window.addEventListener("pointercancel", active.cancel);
          window.addEventListener("blur", active.cancel);
        },
        onKeyDown: function (event) {
          var visible = visibleOrder(), current = visible.indexOf(part);
          var next = event.key === "ArrowLeft" || event.key === "ArrowUp" ? current - 1 :
            event.key === "ArrowRight" || event.key === "ArrowDown" ? current + 1 :
            event.key === "Home" ? 0 : event.key === "End" ? visible.length - 1 : current;
          if (next !== current) { event.preventDefault(); move(part, next); }
        },
      }, React.createElement("span", { className: ["dts-card__orderGrip", styles && styles.modelGrip].filter(Boolean).join(" "), "aria-hidden": "true" },
        UI.IconDragDotsFillRegular ? React.createElement(UI.IconDragDotsFillRegular, { size: 14 }) : "⋮⋮"),
      React.createElement("span", { className: ["dts-card__orderRow", styles && styles.modelRow].filter(Boolean).join(" ") },
        React.createElement("span", { className: ["dts-card__orderSummary", styles && styles.modelSummary].filter(Boolean).join(" ") },
          React.createElement("span", { className: styles && styles.modelSummaryId }, labels[part]))));
    }));
}

/** 插件详情页设置卡片（plugins.bundle.config 插槽渲染）——主题编辑器：
 *  预设二选一（Default / HighSpeed）起步 → 主题字段逐项可调（改动进草稿、
 *  预览即时生效）→ 保存落 localStorage。纯配置插件：不保存多份主题、无自动切换。
 *  三键语义：保存 = 草稿写存储；放弃 = 只丢草稿回已保存值；恢复默认 = 立即清
 *  已保存配置回出厂观感（写存储，无需再保存）。 */
function PluginSettingsCard(props) {
  useSource(props && props.__ctx && props.__ctx.locale, null);
  var saved = useSettings();
  var draftState = React.useState(null);
  var draft = draftState[0] || saved;
  var setDraft = draftState[1];
  var errorState = React.useState(false);
  var saveError = errorState[0];
  var setSaveError = errorState[1];
  // 两侧序列化都按引用缓存（settingsCache / patch 各自稳定引用）：
  // 编辑期每个 input tick 的重渲染不再重复 JSON.stringify。
  var savedJson = React.useMemo(function () { return JSON.stringify(saved); }, [saved]);
  var draftJson = React.useMemo(function () { return draftState[0] === null ? null : JSON.stringify(draft); }, [draft]);
  var dirty = draftJson !== null && draftJson !== savedJson;
  var patch = function (p) {
    var next = Object.assign({}, draft, p);
    setDraft(JSON.stringify(next) === savedJson ? null : next);
  };
  var patchTheme = function (p) {
    setDraft(Object.assign({}, draft, { theme: mergeThemePatch(draft.theme, p) }));
  };
  var vc = effectiveVisual(draft);   // 草稿的扁平投影（开关 + 主题）供预览与行条件
  var th = draft.theme;

  /* checkbox 行的统一构造：结构开关、主题字段开关、反语义开关（max-follow）
     三者只有数据来源与 patch 通道不同，形状只此一份（data-dts-key 供测试/审计）。 */
  var checkboxRow = function (key, checked, onChange, labelText, params) {
    var label = t(labelText, params);
    return React.createElement(
      "div",
      { key: key, className: "dts-card__opt", "data-dts-key": key },
      React.createElement("span", { onClick: function () { onChange(!checked); } }, label),
      React.createElement(UI.Switch, { checked: checked, onChange: onChange, label: label }),
    );
  };
  /* ── 主题字段的行构造器（新主题字段 = 一行数据声明，不再整块手装）── */
  /** 单段单字段补丁通道（mergeThemePatch 保证段级深合并、不丢其余字段）。 */
  var patchField = function (section, field, value) {
    var p = {};
    p[section] = {};
    p[section][field] = value;
    patchTheme(p);
  };
  var colorPairBox = function (inputs) {
    return React.createElement("span", { className: "dts-card__colorPair" }, inputs);
  };
  /** 单色行（标签 + 一个 color input）。ariaText = 无障碍名（缺省用行标签；
   *  浅色/深色这类重复行标签由调用点显式传完整消歧名）。 */
  var themeColorRow = function (section, field, labelText, key, ariaText) {
    return themeFieldRow(t(labelText), themeColorInput(th[section][field], t(ariaText || labelText), function (v) { patchField(section, field, v); }, key), key, "div");
  };
  /** 色对行（fields = [{ field, key }]；flex 包裹的两个 color input，无障碍名称区分起始色和结束色）。 */
  var themeColorPairRow = function (section, fields, labelText, key, ariaText) {
    var accessible = t(ariaText || labelText);
    return themeFieldRow(t(labelText), colorPairBox(fields.map(function (f, index) {
      var label = accessible + " " + t(index === 0 ? "起始色" : "结束色");
      return themeColorInput(th[section][f.field], label, function (v) { patchField(section, f.field, v); }, f.key);
    })), key, "div");
  };
  /** 亮/暗双色网格（席位/输入框描边辉光、悬浮粒子配色共用）：section 的亮暗两字段
   *  各一行，aria 名 = 前缀 + 模式词。keys = [网格 key, 亮行 key, 暗行 key]。 */
  var lightDarkColorGrid = function (section, fields, keys, ariaPrefix) {
    return React.createElement("div", { className: "dts-card__colorGrid", key: keys[0] }, [
      themeColorRow(section, fields[0], "浅色", keys[1], ariaPrefix + " " + t("浅色")),
      themeColorRow(section, fields[1], "深色", keys[2], ariaPrefix + " " + t("深色")),
    ]);
  };
  /** 数值行（标签 + fmt 实时值同行，整行原生拖动条在下；min/max/step 与 patch 都走 section.field；
   *  ariaText = 无障碍名，缺省用行标签）。 */
  var themeRangeRow = function (section, field, labelText, min, max, step, fmt, key, ariaText) {
    return themeSliderRow(t(labelText), fmt(th[section][field]), React.createElement("input", {
      type: "range", className: "dts-card__range", min: min, max: max, step: step, value: th[section][field],
      "aria-label": t(ariaText || labelText),
      onChange: function (event) { patchField(section, field, Number(event.currentTarget.value)); },
    }), key);
  };
  /* 开关行（原生 checkbox；结构/触发开关定义在 SETTINGS_SCHEMA） */
  var makeSwitch = function (key) {
    var label = key;
    for (var s = 0; s < SETTINGS_SCHEMA.length; s += 1) {
      if (SETTINGS_SCHEMA[s].key === key) { label = SETTINGS_SCHEMA[s].label; break; }
    }
    return checkboxRow(key, vc[key] === true, function (checked) {
      var p = {};
      p[key] = checked;
      patch(p);
    }, label, key === "seatThink" ? { level: t("档位") } : undefined);
  };
  /* 主题字段的开关行（checkbox 同款；data-dts-key 用主题路径） */
  var makeThemeSwitch = function (path, section, field, labelText) {
    return checkboxRow(path, th[section][field] === true, function (checked) {
      patchField(section, field, checked);
    }, labelText);
  };

  /* 样式预设：载入颜色、装饰与动效参数；气泡节奏可继续单独调整。 */
  var presetRows = [];
  presetRows.push(React.createElement(
    "div",
    { className: "dts-themeBtns", key: "presets" },
    [PRESET_ZCODE_ID, PRESET_HS_ID].map(function (id) {
      var active = draft.activeThemeId === id;
      return React.createElement(UI.Button, {
        type: "button",
        variant: active ? "primary" : "outline", size: "sm",
        key: id,
        "data-dts-preset": id,
        "aria-pressed": active,
        onClick: function () {
          setDraft(Object.assign({}, draft, { activeThemeId: id, theme: presetTheme(id), menuTextColor: true }));
        },
      }, t(id === PRESET_ZCODE_ID ? "默认" : "高速"));
    }),
  ));


  /* 菜单滑杆：开关 → 结构件 → 气泡（子项随开关折叠；气泡参数在主题 bubbles 段） */
  var sliderRows = [];
  var sliderGroupRows = [makeSwitch("sliderOn")];
  var menuTextHeads = [makeSwitch("menuTextColor")];
  var menuTextRows = [];
  if (vc.menuTextColor === true) {
    menuTextHeads.push(themeFieldRow(t("配色"), segmentedControl(t("思考档位") + " " + t("档位文字") + " " + t("配色"), th.menuText.mode, [
      { value: "follow", label: t("跟随档位") }, { value: "solid", label: t("固定") },
    ], function (value) { patchTheme({ menuText: { mode: value } }); }), "menu-text-mode", "div"));
    if (th.menuText.mode === "solid") {
      menuTextRows.push(themeFieldRow(t("颜色"), themeColorInput(th.menuText.color,
        t("思考档位") + " " + t("档位文字") + " " + t("颜色"), function (v) { patchField("menuText", "color", v); }, "menu-text-color"), "menu-text-color", "div"));
    }
  }
  menuTextRows.unshift(settingsInlineGrid("menu-text-controls", menuTextHeads));
  if (vc.sliderOn !== false) {
    sliderGroupRows.push(themeFieldRow(t("拖动方式"), segmentedControl(t("档位滑杆") + " " + t("拖动方式"), draft.sliderMotion, [
      { value: "snap", label: t("逐档吸附") }, { value: "follow", label: t("跟随指针") },
    ], function (value) { patch({ sliderMotion: value }); }), "slider-motion", "div"));
    var stopsRows = [makeSwitch("sliderStops")];
    if (vc.sliderStops !== false) stopsRows.push(makeSwitch("sliderStopsHoverGrow"));
    sliderGroupRows.push(settingsGroup("stops-group", [settingsInlineGrid("stops-controls", stopsRows)]));
    var bubbleHeads = [makeSwitch("sliderBubbles")];
    var bubbleRows = [];
    if (vc.sliderBubbles !== false) {
      bubbleHeads.push(themeFieldRow(t("流动方式"), segmentedControl(t("档位动效") + " " + t("流动方式"), th.bubbles.rhythm, [
        { value: "default", label: t("平缓") }, { value: "highspeed", label: t("活跃") },
      ], function (value) { patchTheme({ bubbles: { rhythm: value } }); }), "bubble-rhythm", "div"));
      var bubbleParameters = [];
      bubbleParameters.push(themeRangeRow("bubbles", "count", "数量", BUBBLE_COUNT_MIN, BUBBLE_COUNT_MAX, 1,
        function (v) { return String(v); }, "bubble-count", t("档位动效") + " " + t("数量")));
      bubbleParameters.push(themeRangeRow("bubbles", "speed", "速度", BUBBLE_SPEED_MIN, BUBBLE_SPEED_MAX, BUBBLE_SPEED_STEP,
        function (v) { return v.toFixed(2).replace(/(\.\d)0$/, "$1") + "×"; }, "bubble-speed", t("档位动效") + " " + t("速度")));
      bubbleParameters.push(themeRangeRow("bubbles", "threshold", "阈值", 0, 100, 5,
        function (v) { return String(v) + "%"; }, "bubble-threshold", t("档位动效") + " " + t("阈值")));
      bubbleRows.push(React.createElement("div", { className: "dts-card__grid", key: "bubble-parameters" }, bubbleParameters));
    }
    bubbleRows.unshift(settingsInlineGrid("bubble-controls", bubbleHeads));
    sliderGroupRows.push(settingsGroup("bubbles-group", bubbleRows));
  }
  sliderRows.push(settingsGroup("slider-group", sliderGroupRows));
  sliderRows.push(settingsGroup("menu-text-group", menuTextRows));

  /* 颜色：滑杆胶囊/档位名文字/竖条（跟随态）共用同一把采样尺（主题 effort 段） */
  var colorRows = [];
  colorRows.push(themeFieldRow(t("配色"), segmentedControl(t("颜色"), th.effort.mode, [
    { value: "level", label: t("逐档变色") }, { value: "solid", label: t("固定") }, { value: "gradient", label: t("渐变") },
  ], function (value) { patchTheme({ effort: { mode: value } }); }), "effort-mode", "div"));
  colorRows.push(React.createElement("div", { className: "dts-card__colorGrid" + (th.effort.mode === "solid" ? "" : " dts-card__colorGrid--pairs"), key: "effort-colors" },
    th.effort.mode === "solid" ? [
      themeColorRow("effort", "from", "浅色", "effort", t("颜色") + " " + t("浅色")),
      themeColorRow("effort", "fromDark", "深色", "effort-dark", t("颜色") + " " + t("深色")),
    ] : [
      themeColorPairRow("effort", [{ field: "from", key: "effort-from" }, { field: "to", key: "effort-to" }], "浅色", "effort", t("颜色") + " " + t("浅色")),
      themeColorPairRow("effort", [{ field: "fromDark", key: "effort-from-dark" }, { field: "toDark", key: "effort-to-dark" }], "深色", "effort-dark", t("颜色") + " " + t("深色")),
    ]));
  var gradientSettings = [];
  gradientSettings.push(themeFieldRow(t("渐变色彩空间"), segmentedControl(t("渐变色彩空间"), th.effort.space, [
    { value: "oklab", label: "OKLab" }, { value: "oklch", label: "OKLCH" }, { value: "srgb", label: "sRGB" },
  ], function (value) { patchTheme({ effort: { space: value } }); }), "space", "div"));
  colorRows.push(settingsInlineGrid("gradient-settings", gradientSettings));
  var customGradientRows = [checkboxRow(
    "theme.maxGradient.follow", th.maxGradient.follow === false,
    function (checked) { patchTheme({ maxGradient: { follow: !checked } }); }, "动效配色"
  )];
  if (th.maxGradient.follow === false) {
    customGradientRows.push(themeFieldRow(t("配色"), segmentedControl(t("动效配色") + " " + t("配色"), th.maxGradient.mode, [
      { value: "level", label: t("逐档变色") }, { value: "solid", label: t("固定") }, { value: "gradient", label: t("渐变") },
    ], function (value) { patchTheme({ maxGradient: { mode: value } }); }), "max-mode", "div"));
    customGradientRows.push(React.createElement("div", { className: "dts-card__colorGrid" + (th.maxGradient.mode === "solid" ? "" : " dts-card__colorGrid--pairs"), key: "max-colors" },
      th.maxGradient.mode === "solid" ? [
        themeColorRow("maxGradient", "from", "浅色", "max", t("动效配色") + " " + t("浅色")),
        themeColorRow("maxGradient", "fromDark", "深色", "max-dark", t("动效配色") + " " + t("深色")),
      ] : [
        themeColorPairRow("maxGradient", [{ field: "from", key: "max-from" }, { field: "to", key: "max-to" }], "浅色", "max", t("动效配色") + " " + t("浅色")),
        themeColorPairRow("maxGradient", [{ field: "fromDark", key: "max-from-dark" }, { field: "toDark", key: "max-to-dark" }], "深色", "max-dark", t("动效配色") + " " + t("深色")),
      ]));
  }
  colorRows.push(settingsGroup("custom-gradient-group", customGradientRows));

  /* 模型选择器：Think 样式（竖条）/文字换色/描边/辉光 互相独立 */
  var seatRows = [];
  seatRows.push(settingsGroup("seat-order-group", [
    React.createElement("div", { className: "dts-card__orderLayout", key: "layout" },
      React.createElement("div", { className: "dts-card__opt dts-card__orderTitle" }, t("显示顺序")),
      React.createElement(SeatOrderControl, { value: draft.seatOrder, meterVisible: vc.seatThink === true,
        onChange: function (value) { patch({ seatOrder: value }); } })),
  ]));
  var meterHeads = [makeSwitch("seatThink")];
  var meterRows = [];
  if (vc.seatThink !== false) {
    meterHeads.push(themeFieldRow(t("配色"), segmentedControl(t("{level}指示条", { level: t("档位") }) + " " + t("配色"), th.meter.mode, [
      { value: "follow", label: t("跟随档位") }, { value: "solid", label: t("固定") }, { value: "custom", label: t("渐变") },
    ], function (value) { patchTheme({ meter: { mode: value } }); }), "meter-mode", "div"));
    if (th.meter.mode === "solid") {
      meterRows.push(themeColorRow("meter", "from", "颜色", "meter-color"));
    } else if (th.meter.mode === "custom") {
      meterRows.push(themeColorPairRow("meter",
        [{ field: "from", key: "meter-from" }, { field: "to", key: "meter-to" }], "色对", "meter-colors"));
    }
  }
  meterRows.unshift(settingsInlineGrid("meter-controls", meterHeads));
  seatRows.push(settingsGroup("meter-group", meterRows));
  var textHeads = [makeSwitch("seatTextColor")];
  var textRows = [];
  if (vc.seatTextColor !== false) {
    textHeads.push(themeFieldRow(t("配色"), segmentedControl(t("档位文字") + " " + t("配色"), th.text.mode, [
      { value: "follow", label: t("跟随档位") }, { value: "solid", label: t("固定") },
    ], function (value) { patchTheme({ text: { mode: value } }); }), "text-mode", "div"));
    if (th.text.mode === "solid") {
      textRows.push(themeColorRow("text", "color", "颜色", "text-color", t("档位文字") + " " + t("颜色")));
    }
  }
  textRows.unshift(settingsInlineGrid("text-controls", textHeads));
  seatRows.push(settingsGroup("text-group", textRows));
  function ambienceGroup(section, field, label, prefix) {
    var rows = [makeThemeSwitch("theme." + section + "." + field + "On", section, field + "On", label)];
    if (th[section][field + "On"] === true) {
      rows.push(lightDarkColorGrid(section,
        [field + "Light", field + "Dark"],
        [section + "-" + field + "-colors", section + "-" + field + "-light", section + "-" + field + "-dark"],
        t(prefix) + " " + t(label)));
    }
    return settingsGroup(section + "-" + field + "-group", rows);
  }
  seatRows.push(ambienceGroup("seat", "border", "描边", "模型选择器"));
  seatRows.push(ambienceGroup("seat", "glow", "辉光", "模型选择器"));

  /* 输入框：描边、辉光和粒子分别配置。 */
  var composerRows = [];
  composerRows.push(ambienceGroup("composer", "border", "描边", "输入框"));
  composerRows.push(ambienceGroup("composer", "glow", "辉光", "输入框"));
  var particleRows = [makeThemeSwitch("theme.composer.particlesOn", "composer", "particlesOn", "悬浮粒子")];
  if (th.composer.particlesOn !== false) {
    particleRows.push(lightDarkColorGrid("composer",
      ["particlesLight", "particlesDark"],
      ["particle-colors", "particle-light", "particle-dark"],
      t("输入框") + " " + t("悬浮粒子")));
  }
  composerRows.push(settingsGroup("particle-group", particleRows));

  var presetSection = React.createElement("div", { className: "dts-card__section", key: "sec-preset" },
    themeSectionTitle(t("样式预设")),
    presetRows,
  );
  var sliderSection = React.createElement("div", { className: "dts-card__section", key: "sec-slider" },
    themeSectionTitle(t("思考档位")),
    sliderRows,
  );
  var colorSection = React.createElement("div", { className: "dts-card__section", key: "sec-color" },
    themeSectionTitle(t("颜色")),
    colorRows,
  );
  var seatSection = React.createElement("div", { className: "dts-card__section", key: "sec-seat" },
    themeSectionTitle(t("模型选择器")),
    seatRows,
  );
  var composerSection = React.createElement("div", { className: "dts-card__section", key: "sec-composer" },
    themeSectionTitle(t("输入框")),
    composerRows,
  );

  var actions = React.createElement(
      "div",
      { className: "dts-card__actions" },
      saveError ? React.createElement("span", { className: "dts-card__error", role: "alert" }, t("保存失败，请重试")) : null,
      React.createElement(UI.Button, {
        type: "button",
        variant: "outline", size: "sm",
        // 恢复默认 = 立即重置已保存配置（写存储，界面即刻回出厂观感）；
        // 放弃 = 只丢草稿回到已保存值——两者语义不同，没保存过时结果才恰好一样。
        onClick: function () {
          try { resetSettings(); setDraft(null); setSaveError(false); } catch (error) { setSaveError(true); }
        },
      }, t("恢复默认")),
      dirty ? React.createElement(UI.Button, {
        type: "button", variant: "ghost", size: "sm", className: "dts-card__discard",
        onClick: function () { setDraft(null); setSaveError(false); },
      }, t("放弃")) : null,
      React.createElement(UI.Button, {
        type: "button", variant: "primary", size: "sm", className: "dts-card__save", disabled: dirty === false,
        onClick: function () {
          try { writeSettings(draft); setDraft(null); setSaveError(false); } catch (error) { setSaveError(true); }
        },
      }, t(dirty === true ? "保存" : "已保存")),
    );
  return React.createElement(
    "div",
    { className: "dts-card", "data-dts-part": "settings-card" },
    React.createElement(SliderPreview, { vc: vc, actions: actions, ctx: props && props.__ctx }),
    presetSection,
    colorSection,
    sliderSection,
    seatSection,
    composerSection,
  );
}

export { PluginSettingsCard, makePreviewLevels, officialPreviewTokens };
