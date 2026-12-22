import { clampNumber } from "./validation.js";
import * as React from "react";
import * as UI from "@deepseek-ai/dsh-client-ui-primitives";
import { HOST_DARK_ATTR, ROW_PADDING_BLOCK } from "./prologue.js";
import { t } from "./i18n.js";
import { PREVIEW_STAGE_SCOPE, PREVIEW_DARK_SCOPE } from "./styles.js";
import { thoughtDisplay, scopedThemeVarsCss, themeVarDecls } from "./algorithms.js";
import { SEAT_CLASS, SEAT_METER_FILL_CLASS, SEAT_METER_HTML } from "./seat-indicator.js";
import { setMeterDragFraction } from "./slider-visual.js";
import { SliderControl } from "./slider-control.js";
import { modelPreviewClasses, composerPreviewClasses } from "./preview-host-styles.js";
import { usePreviewSession, OfficialSessionControl } from "./preview-session.js";
import { useThinkVisual, useThinkSurface } from "./think-runtime.js";
import { themeSliderRow } from "./settings-row.js";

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
  var session = props.session;
  var modelStyles = appearance.hostStyles.model;
  var composerStyles = appearance.hostStyles.composer;
  var vc = useThinkVisual(baseVc, appearance.dark);
  var countState = React.useState(5);
  var count = countState[0];
  var setShape = function (n) {
    interaction.cancel();
    var next = clampPreviewCount(n);
    countState[1](next);
    indexState[1](next);
  };
  // 初始停在最高档，便于预览动效和触发后的配色。
  var indexState = React.useState(function () { return count; });
  var index = indexState[0];
  var setIndex = indexState[1];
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
  var onSliderFraction = React.useCallback(function (fraction) {
    var fill = seatRef.current && seatRef.current.querySelector("." + SEAT_METER_FILL_CLASS);
    setMeterDragFraction(fill, fraction);
  }, []);
  var levels = React.useMemo(function () { return makePreviewLevels(count); }, [count]);
  // 外观暗色的 ref 镜像：粒子 getDark 闭包读 ref（不捕获渲染期值），明暗切换
  // 由 particles 的 resize 轮询无重启换色——不必把 dark 编进启停钥匙。
  var darkRef = React.useRef(appearance.dark);
  darkRef.current = appearance.dark;
  var presentPreview = React.useCallback(function (draft) {
    var shown = draft === null ? index : draft;
    return { index: shown, display: thoughtDisplay(levels, levels[shown].id) };
  }, [levels, index]);
  var surface = useThinkSurface({ visual: vc, present: presentPreview,
    slider: { levels: levels, levelKey: count, motion: vc.sliderMotion, rootRef: previewSliderRef,
      scopeKey: String(menuOpen) + ":" + String(vc.sliderOn), disabled: false,
      begin: function () { return true; }, isCurrent: function () { return true; },
      onDraft: function () {}, onCancel: function () {}, onCommit: setIndex,
      onFraction: onSliderFraction,
    },
    effects: { sliderRef: previewSliderRef, sliderActive: vc.sliderOn === true && menuOpen,
      particleActive: true, scopeKey: "preview", getDark: function () { return darkRef.current; },
      getRect: function () {
        var stage = stageRef.current;
        if (!stage || typeof stage.getBoundingClientRect !== "function") return null;
        var rect = stage.getBoundingClientRect();
        return rect && rect.width > 0 ? rect : null;
      },
      getHost: function () { return layerRef.current; },
    },
  });
  var interaction = surface.interaction;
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

  var shownIndex = surface.presentation.index;
  var display = surface.presentation.display;
  var seatModel = surface.seat;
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
            "data-dts-part": "preview-menu-value", style: { color: surface.menuTextColor || undefined } }, levels[shownIndex].name),
        UI.IconChevronRightOutlineRegular ? React.createElement(UI.IconChevronRightOutlineRegular, { className: modelStyles ? modelStyles.cellChevron : undefined, size: 12 }) : null,
        vc.sliderOn === true ? React.createElement(
        "div", { className: "dts-inline" }, React.createElement(SliderControl, { preview: true, rootRef: previewSliderRef,
          interaction: interaction, levels: levels, index: shownIndex, display: display, vc: vc,
          ariaLabel: t("思考档位"), label: levels[shownIndex].name })) : null),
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
          title: modelLabel + " · " + levels[shownIndex].name,
          onClick: function () { menuState[1](!menuOpen); },
          "data-dts-seat": seatModel.border ? "1" : undefined,
          "data-dts-seat-glow": seatModel.glow ? "1" : undefined,
        },
        UI.IconDataOutlineRegular && modelStyles ? React.createElement(UI.IconDataOutlineRegular, { className: modelStyles.triggerIcon, size: 16, "data-dts-seat-prefix": "1" }) : null,
        React.createElement("span", { className: modelStyles ? modelStyles.triggerLabel : undefined, "data-dts-seat-part": "model" },
          modelLabelNode),
        seatModel.meter ? React.createElement("span", {
          className: SEAT_CLASS, "data-dts-part": "preview-seat-think", "data-dts-seat-part": "meter", "aria-hidden": "true",
          style: { "--dts-meter-height": seatModel.pct + "%", "--dts-meter-background": display.filled ? seatModel.color : undefined },
          dangerouslySetInnerHTML: { __html: SEAT_METER_HTML },
        }) : null,
        React.createElement(
          "span",
          {
            className: ["dts-preview__seatEffort", modelStyles && (modelStyles.triggerEffort || modelStyles.triggerCaption)].filter(Boolean).join(" "),
            "data-dts-seat-part": "effort",
            style: seatModel.textColor !== "" ? { color: seatModel.textColor } : undefined,
          },
          levels[shownIndex].name,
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

function PreviewAdapter(props) {
  var session = usePreviewSession(props.ctx);
  return React.createElement(SliderPreview, Object.assign({}, props, { session: session }));
}

export { PreviewAdapter, SliderPreview, makePreviewLevels, officialPreviewTokens };
