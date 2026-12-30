import { clampNumber, BUBBLE_COUNT_MIN, BUBBLE_COUNT_MAX, BUBBLE_SPEED_MIN, BUBBLE_SPEED_MAX, BUBBLE_SPEED_STEP, PARTICLE_FPS_MIN, PARTICLE_FPS_MAX } from "./validation.js";
import * as React from "react";
import * as UI from "@deepseek-ai/dsh-client-ui-primitives";
import { ariaOf, t } from "./i18n.js";
import { mergeThemePatch, effectiveVisual, SETTINGS_SCHEMA, PRESET_ZCODE_ID, PRESET_HS_ID, presetTheme } from "./settings.js";
import { modelOrderClasses } from "./preview-host-styles.js";
import { observeHostStyles } from "./host-style-observer.js";
import { installStickyTopTracking } from "./sticky-top.js";
import { useSource } from "./observable.js";
import { ColorGrid, ColorPairRow, ColorRow, Grid, Group, InlineGrid, RangeRow, Section, SegmentRow, SwitchRow } from "./settings-row.js";

/** 读取已加载的官方模型排序样式；模块尚未加载时使用主题令牌回退。 */
function useModelOrderStyles() {
  var state = React.useState(null);
  React.useEffect(function () {
    if (typeof document === "undefined") return undefined;
    var update = function () { state[1](modelOrderClasses(document)); };
    update();
    return observeHostStyles(document, update);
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

/** 已被其他设置页保存的普通字段不再覆盖后续更新。预设作为一整套意图保留。 */
function reconcileDraft(current, saved) {
  if (!current) return null;
  var changes = current.changes;
  var preset = current.preset === true;
  if (preset) {
    var themeMatches = Object.keys(changes.theme).every(function (section) {
      return Object.keys(changes.theme[section]).every(function (field) {
        return changes.theme[section][field] === saved.theme[section][field];
      });
    });
    preset = !themeMatches || changes.activeThemeId !== saved.activeThemeId || changes.menuTextColor !== saved.menuTextColor;
  }
  var next = {};
  Object.keys(changes).forEach(function (key) {
    if (key !== "theme") {
      if ((preset && (key === "activeThemeId" || key === "menuTextColor")) || changes[key] !== saved[key]) next[key] = changes[key];
      return;
    }
    var theme = {};
    Object.keys(changes.theme).forEach(function (section) {
      var fields = {};
      Object.keys(changes.theme[section]).forEach(function (field) {
        if (preset || changes.theme[section][field] !== saved.theme[section][field]) fields[field] = changes.theme[section][field];
      });
      if (Object.keys(fields).length) theme[section] = fields;
    });
    if (Object.keys(theme).length) next.theme = theme;
  });
  if (!Object.keys(next).length) return null;
  return { changes: next, preset: preset };
}

/** 按字段记录草稿，选择预设时将整套主题视为一次修改。 */
function updateDraftPatch(current, patch, saved, force) {
  current = reconcileDraft(current, saved);
  var next = Object.assign({}, current && current.changes);
  var preset = force === true || !!(current && current.preset);
  Object.keys(patch).forEach(function (key) {
    if (key !== "theme") {
      if (!preset && patch[key] === saved[key]) delete next[key];
      else next[key] = patch[key];
      return;
    }
    var theme = Object.assign({}, next.theme);
    Object.keys(patch.theme).forEach(function (section) {
      var fields = Object.assign({}, theme[section]);
      Object.keys(patch.theme[section]).forEach(function (field) {
        if (!preset && patch.theme[section][field] === saved.theme[section][field]) delete fields[field];
        else fields[field] = patch.theme[section][field];
      });
      if (Object.keys(fields).length) theme[section] = fields;
      else delete theme[section];
    });
    if (Object.keys(theme).length) next.theme = theme;
    else delete next.theme;
  });
  return reconcileDraft({ changes: next, preset: preset }, saved);
}

/** 保存回调接收合并后的草稿及字段补丁，宿主可用补丁合并最新存储。
 *  getSettings 可选：提供时以它读到的最新存储判定草稿是否算新改动。 */
function SettingsEditor(props) {
  useSource(props && props.__ctx && props.__ctx.locale, null);
  /* 卡根 ref：挂载后安装粘顶偏移追踪（sticky-top.js；无 DOM/滚动祖先时无操作）。 */
  var cardRef = React.useRef(null);
  React.useEffect(function () {
    var node = cardRef.current;
    if (!node) return undefined;
    return installStickyTopTracking(node);
  }, []);
  var saved = props.settings;
  var draftState = React.useState(null);
  var pending = draftState[0];
  var setDraft = draftState[1];
  var reconciled = React.useMemo(function () { return reconcileDraft(pending, saved); }, [pending, saved]);
  var changes = reconciled && reconciled.changes;
  React.useEffect(function () {
    setDraft(function (current) { return reconcileDraft(current, saved); });
  }, [saved]);
  var errorState = React.useState(false);
  var saveError = errorState[0];
  var setSaveError = errorState[1];
  React.useEffect(function () {
    if (saveError === "save" && pending && !reconciled) setSaveError(false);
  }, [saveError, pending, reconciled]);
  var draft = React.useMemo(function () {
    if (!changes) return saved;
    var merged = Object.assign({}, saved, changes);
    if (changes.theme) merged.theme = mergeThemePatch(saved.theme, changes.theme);
    return merged;
  }, [saved, changes]);
  var savedJson = React.useMemo(function () { return JSON.stringify(saved); }, [saved]);
  var draftJson = React.useMemo(function () { return !changes ? null : JSON.stringify(draft); }, [draft]);
  var dirty = draftJson !== null && draftJson !== savedJson;
  var patch = function (p, force) {
    // props 可能落后于存储（另一设置页刚保存、storage 事件未到）：是否算新改动以最新存储为准，
    // 否则「改回旧已保存值」的显式编辑会被当成无变化而丢失。
    var latest = typeof props.getSettings === "function" ? props.getSettings() : saved;
    setDraft(function (current) { return updateDraftPatch(current, p, latest, force); });
  };
  var patchTheme = function (p) {
    patch({ theme: p });
  };
  var vc = effectiveVisual(draft);   // 草稿的扁平投影（开关 + 主题）供预览与行条件
  var th = draft.theme;

  /* ── 数据绑定：行的数据只经 value/onChange 流动——结构开关写扁平键，主题字段写段级补丁。
     绑定层的 label 是文案键、aria 是 ariaOf 拼好的译文；行组件只收最终文案 ── */
  var speedText = function (v) { return v.toFixed(2).replace(/(\.\d)0$/, "$1") + "×"; };
  var followOptions = [{ value: "follow", label: t("跟随档位") }, { value: "solid", label: t("固定") }];
  var colorOptions = [{ value: "level", label: t("逐档变色") }, { value: "solid", label: t("固定") }, { value: "gradient", label: t("渐变") }];
  /** 结构开关：读 vc 开关投影，写扁平键；文案取 schema。 */
  var schemaLabel = function (key) {
    for (var s = 0; s < SETTINGS_SCHEMA.length; s += 1) if (SETTINGS_SCHEMA[s].key === key) return SETTINGS_SCHEMA[s].label;
    return key;
  };
  var switchRow = function (key) {
    return React.createElement(SwitchRow, { k: key, label: t(schemaLabel(key), key === "seatThink" ? { level: t("档位") } : undefined),
      checked: vc[key] === true, onChange: function (checked) { var p = {}; p[key] = checked; patch(p); } });
  };
  /** 主题字段：读草稿主题，写段级补丁（深合并，段内其余字段不丢）。 */
  var patchField = function (section, field, value) {
    var p = {};
    p[section] = {};
    p[section][field] = value;
    patchTheme(p);
  };
  var themeValue = function (section, field) {
    return { value: th[section][field], onChange: function (next) { patchField(section, field, next); } };
  };
  var themeSwitchRow = function (section, field, label) {
    return React.createElement(SwitchRow, { k: "theme." + section + "." + field, label: t(label), checked: th[section][field] === true,
      onChange: function (checked) { patchField(section, field, checked); } });
  };
  var themeColor = function (section, item) { return Object.assign({ k: item.key }, themeValue(section, item.field)); };
  var themeRangeRow = function (section, field, spec) {
    return React.createElement(RangeRow, Object.assign({ k: spec.k, label: t(spec.label), min: spec.min, max: spec.max, step: spec.step,
      format: spec.format, aria: spec.aria }, themeValue(section, field)));
  };
  var segmentRow = function (k, spec) {
    return React.createElement(SegmentRow, { k: k, label: t(spec.label), aria: spec.aria, value: spec.value, options: spec.options, onChange: spec.onChange });
  };
  /** 颜色网格的一侧（亮或暗）：fields = [{ field, key }]，一个元素是单色行，两个是色对行；网格 key 取首项。 */
  var colorSide = function (section, fields) {
    return { k: fields[0].key, items: fields.map(function (item) { return themeColor(section, item); }) };
  };
  /** 单色模式两侧各一行，否则两侧各一对。 */
  var colorGrid = function (section, spec) {
    var solid = spec.mode === "solid";
    return React.createElement(ColorGrid, { k: spec.k, aria: spec.aria,
      light: colorSide(section, solid ? [spec.light[0]] : spec.light),
      dark: colorSide(section, solid ? [spec.dark[0]] : spec.dark) });
  };

  /* 样式预设：载入颜色、装饰与动效参数；气泡节奏可继续单独调整。 */
  var presetRows = React.createElement("div", { className: "dts-themeBtns", key: "presets" },
    [PRESET_ZCODE_ID, PRESET_HS_ID].map(function (id) {
      var active = draft.activeThemeId === id;
      return React.createElement(UI.Button, { type: "button", variant: active ? "primary" : "outline", size: "sm", key: id,
        "data-dts-preset": id, "aria-pressed": active,
        onClick: function () { patch({ activeThemeId: id, theme: presetTheme(id), menuTextColor: true }, true); } },
        t(id === PRESET_ZCODE_ID ? "默认" : "高速"));
    }));

  /* 菜单滑杆：开关 → 结构件 → 气泡（子项随开关折叠；气泡参数在主题 bubbles 段） */
  var sliderGroupRows = [switchRow("sliderOn")];
  var menuTextHeads = [switchRow("menuTextColor")];
  var menuTextRows = [];
  if (vc.menuTextColor === true) {
    menuTextHeads.push(segmentRow("menu-text-mode", { label: "配色", aria: ariaOf("思考档位", "档位文字", "配色"), value: th.menuText.mode, options: followOptions,
      onChange: function (value) { patchTheme({ menuText: { mode: value } }); } }));
    if (th.menuText.mode === "solid") {
      menuTextRows.push(React.createElement(ColorRow, Object.assign({ k: "menu-text-color", label: t("颜色"), aria: ariaOf("思考档位", "档位文字", "颜色") }, themeValue("menuText", "color"))));
    }
  }
  menuTextRows.unshift(React.createElement(InlineGrid, { k: "menu-text-controls" }, menuTextHeads));
  if (vc.sliderOn !== false) {
    sliderGroupRows.push(segmentRow("slider-motion", { label: "拖动方式", aria: ariaOf("档位滑杆", "拖动方式"), value: draft.sliderMotion,
      options: [{ value: "snap", label: t("逐档吸附") }, { value: "follow", label: t("跟随指针") }],
      onChange: function (value) { patch({ sliderMotion: value }); } }));
    var stopsRows = [switchRow("sliderStops")];
    if (vc.sliderStops !== false) stopsRows.push(switchRow("sliderStopsHoverGrow"));
    sliderGroupRows.push(React.createElement(Group, { k: "stops-group" }, React.createElement(InlineGrid, { k: "stops-controls" }, stopsRows)));
    var bubbleHeads = [switchRow("sliderBubbles")];
    var bubbleRows = [];
    if (vc.sliderBubbles !== false) {
      bubbleHeads.push(segmentRow("bubble-rhythm", { label: "流动方式", aria: ariaOf("档位动效", "流动方式"), value: th.bubbles.rhythm,
        options: [{ value: "default", label: t("平缓") }, { value: "highspeed", label: t("活跃") }],
        onChange: function (value) { patchTheme({ bubbles: { rhythm: value } }); } }));
      bubbleRows.push(React.createElement(Grid, { k: "bubble-parameters" }, [
        themeRangeRow("bubbles", "count", { label: "数量", min: BUBBLE_COUNT_MIN, max: BUBBLE_COUNT_MAX, step: 1,
          format: String, k: "bubble-count", aria: ariaOf("档位动效", "数量") }),
        themeRangeRow("bubbles", "speed", { label: "速度", min: BUBBLE_SPEED_MIN, max: BUBBLE_SPEED_MAX, step: BUBBLE_SPEED_STEP,
          format: speedText, k: "bubble-speed", aria: ariaOf("档位动效", "速度") }),
        themeRangeRow("bubbles", "threshold", { label: "阈值", min: 0, max: 100, step: 5,
          format: function (v) { return String(v) + "%"; }, k: "bubble-threshold", aria: ariaOf("档位动效", "阈值") }),
      ]));
      /* 低档递减：两个独立开关，关 = 原有样式（数量与流速不随档位变化） */
      bubbleRows.push(React.createElement(InlineGrid, { k: "bubble-flow" }, [
        themeSwitchRow("bubbles", "countFade", "低档减少气泡"),
        themeSwitchRow("bubbles", "speedFade", "低档降低速度"),
      ]));
    }
    bubbleRows.unshift(React.createElement(InlineGrid, { k: "bubble-controls" }, bubbleHeads));
    sliderGroupRows.push(React.createElement(Group, { k: "bubbles-group" }, bubbleRows));
  }
  var sliderRows = [React.createElement(Group, { k: "slider-group" }, sliderGroupRows), React.createElement(Group, { k: "menu-text-group" }, menuTextRows)];

  /* 颜色：滑杆胶囊/档位名文字/竖条（跟随态）共用同一把采样尺（主题 effort 段）；maxGradient 同构。 */
  var colorRows = [
    segmentRow("effort-mode", { label: "配色", aria: ariaOf("颜色"), value: th.effort.mode, options: colorOptions,
      onChange: function (value) { patchTheme({ effort: { mode: value } }); } }),
    colorGrid("effort", { k: "effort-colors", aria: ariaOf("颜色"), mode: th.effort.mode,
      light: [{ field: "from", key: "effort" }, { field: "to", key: "effort-to" }],
      dark: [{ field: "fromDark", key: "effort-dark" }, { field: "toDark", key: "effort-to-dark" }] }),
  ];
  colorRows.push(React.createElement(InlineGrid, { k: "gradient-settings" },
    segmentRow("space", { label: "渐变色彩空间", aria: ariaOf("渐变色彩空间"), value: th.effort.space,
      options: [{ value: "oklab", label: "OKLab" }, { value: "oklch", label: "OKLCH" }, { value: "srgb", label: "sRGB" }],
      onChange: function (value) { patchTheme({ effort: { space: value } }); } })));
  var customGradientRows = [React.createElement(SwitchRow, { k: "theme.maxGradient.follow", label: t("动效配色"), checked: th.maxGradient.follow === false,
    onChange: function (checked) { patchTheme({ maxGradient: { follow: !checked } }); } })];
  if (th.maxGradient.follow === false) {
    customGradientRows.push(segmentRow("max-mode", { label: "配色", aria: ariaOf("动效配色", "配色"), value: th.maxGradient.mode, options: colorOptions,
      onChange: function (value) { patchTheme({ maxGradient: { mode: value } }); } }));
    customGradientRows.push(colorGrid("maxGradient", { k: "max-colors", aria: ariaOf("动效配色"), mode: th.maxGradient.mode,
      light: [{ field: "from", key: "max" }, { field: "to", key: "max-to" }],
      dark: [{ field: "fromDark", key: "max-dark" }, { field: "toDark", key: "max-to-dark" }] }));
  }
  colorRows.push(React.createElement(Group, { k: "custom-gradient-group" }, customGradientRows));

  /* 模型选择器：Think 样式（竖条）/文字换色/描边/辉光 互相独立 */
  var seatRows = [React.createElement(Group, { k: "seat-order-group" },
    React.createElement("div", { className: "dts-card__orderLayout", key: "layout" },
      React.createElement("div", { className: "dts-card__opt dts-card__orderTitle" }, t("显示顺序")),
      React.createElement(SeatOrderControl, { value: draft.seatOrder, meterVisible: vc.seatThink === true,
        onChange: function (value) { patch({ seatOrder: value }); } })))];
  var meterHeads = [switchRow("seatThink")];
  var meterRows = [];
  if (vc.seatThink !== false) {
    meterHeads.push(segmentRow("meter-mode", { label: "配色", aria: ariaOf(t("{level}指示条", { level: t("档位") }), "配色"), value: th.meter.mode,
      options: [{ value: "follow", label: t("跟随档位") }, { value: "solid", label: t("固定") }, { value: "custom", label: t("渐变") }],
      onChange: function (value) { patchTheme({ meter: { mode: value } }); } }));
    if (th.meter.mode === "solid") {
      meterRows.push(React.createElement(ColorRow, Object.assign({ k: "meter-color", label: t("颜色") }, themeValue("meter", "from"))));
    } else if (th.meter.mode === "custom") {
      meterRows.push(React.createElement(ColorPairRow, { k: "meter-colors", label: t("色对"),
        values: [themeColor("meter", { field: "from", key: "meter-from" }), themeColor("meter", { field: "to", key: "meter-to" })] }));
    }
  }
  meterRows.unshift(React.createElement(InlineGrid, { k: "meter-controls" }, meterHeads));
  seatRows.push(React.createElement(Group, { k: "meter-group" }, meterRows));
  var textHeads = [switchRow("seatTextColor")];
  var textRows = [];
  if (vc.seatTextColor !== false) {
    textHeads.push(segmentRow("text-mode", { label: "配色", aria: ariaOf("档位文字", "配色"), value: th.text.mode, options: followOptions,
      onChange: function (value) { patchTheme({ text: { mode: value } }); } }));
    if (th.text.mode === "solid") {
      textRows.push(React.createElement(ColorRow, Object.assign({ k: "text-color", label: t("颜色"), aria: ariaOf("档位文字", "颜色") }, themeValue("text", "color"))));
    }
  }
  textRows.unshift(React.createElement(InlineGrid, { k: "text-controls" }, textHeads));
  seatRows.push(React.createElement(Group, { k: "text-group" }, textRows));
  /* 描边/辉光：开关 + 亮暗颜色，席位与输入框同一构造 */
  var ambienceGroup = function (section, field, label, prefix) {
    var rows = [themeSwitchRow(section, field + "On", label)];
    if (th[section][field + "On"] === true) {
      rows.push(React.createElement(ColorGrid, { k: section + "-" + field + "-colors", aria: ariaOf(prefix, label),
        light: colorSide(section, [{ field: field + "Light", key: section + "-" + field + "-light" }]),
        dark: colorSide(section, [{ field: field + "Dark", key: section + "-" + field + "-dark" }]) }));
    }
    return React.createElement(Group, { k: section + "-" + field + "-group" }, rows);
  };
  seatRows.push(ambienceGroup("seat", "border", "描边", "模型选择器"));
  seatRows.push(ambienceGroup("seat", "glow", "辉光", "模型选择器"));

  /* 输入框：描边、辉光和粒子分别配置；粒子帧率走主题字段（ZCode 原值 30fps）。 */
  var composerRows = [ambienceGroup("composer", "border", "描边", "输入框"), ambienceGroup("composer", "glow", "辉光", "输入框")];
  var particleRows = [themeSwitchRow("composer", "particlesOn", "悬浮粒子")];
  if (th.composer.particlesOn !== false) {
    particleRows.push(React.createElement(ColorGrid, { k: "particle-colors", aria: ariaOf("输入框", "悬浮粒子"),
      light: colorSide("composer", [{ field: "particlesLight", key: "particle-light" }]),
      dark: colorSide("composer", [{ field: "particlesDark", key: "particle-dark" }]) }));
    particleRows.push(React.createElement(Grid, { k: "particle-fps-row" },
      themeRangeRow("composer", "particlesFps", { label: "帧率", min: PARTICLE_FPS_MIN, max: PARTICLE_FPS_MAX, step: 1,
        format: function (v) { return String(v) + " fps"; }, k: "particle-fps", aria: ariaOf("输入框", "悬浮粒子", "帧率") })));
  }
  composerRows.push(React.createElement(Group, { k: "particle-group" }, particleRows));

  var presetSection = React.createElement(Section, { k: "sec-preset", title: t("样式预设") }, presetRows);
  var sliderSection = React.createElement(Section, { k: "sec-slider", title: t("思考档位") }, sliderRows);
  var colorSection = React.createElement(Section, { k: "sec-color", title: t("颜色") }, colorRows);
  var seatSection = React.createElement(Section, { k: "sec-seat", title: t("模型选择器") }, seatRows);
  var composerSection = React.createElement(Section, { k: "sec-composer", title: t("输入框") }, composerRows);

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
          try { props.onReset(); setDraft(null); setSaveError(false); } catch (error) { setSaveError("reset"); }
        },
      }, t("恢复默认")),
      dirty ? React.createElement(UI.Button, {
        type: "button", variant: "ghost", size: "sm", className: "dts-card__discard",
        onClick: function () { setDraft(null); setSaveError(false); },
      }, t("放弃")) : null,
      React.createElement(UI.Button, {
        type: "button", variant: "primary", size: "sm", className: "dts-card__save", disabled: dirty === false,
        onClick: function () {
          try { props.onSave(draft, changes); setDraft(null); setSaveError(false); } catch (error) { setSaveError("save"); }
        },
      }, t(dirty === true ? "保存" : "已保存")),
    );
  return React.createElement(
    "div",
    { className: "dts-card", "data-dts-part": "settings-card", ref: cardRef },
    props.preview ? React.createElement(props.preview, { vc: vc, actions: actions, ctx: props && props.__ctx }) : actions,
    presetSection,
    colorSection,
    sliderSection,
    seatSection,
    composerSection,
  );
}

export { SettingsEditor };
