import { clampNumber, isValidHex, BUBBLE_COUNT_MIN, BUBBLE_COUNT_MAX, BUBBLE_SPEED_MIN, BUBBLE_SPEED_MAX, BUBBLE_SPEED_STEP } from "./validation.js";
import * as React from "react";
import * as UI from "@deepseek-ai/dsh-client-ui-primitives";
import { t } from "./i18n.js";
import { mergeThemePatch, effectiveVisual, SETTINGS_SCHEMA, PRESET_ZCODE_ID, PRESET_HS_ID, presetTheme } from "./settings.js";
import { modelOrderClasses } from "./preview-host-styles.js";
import { observeHostStyles } from "./host-style-observer.js";
import { useSource } from "./observable.js";
import { themeSliderRow } from "./settings-row.js";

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
  /** 亮暗颜色同排显示，无障碍名称组合分组及外观文案。 */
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
          patch({ activeThemeId: id, theme: presetTheme(id), menuTextColor: true }, true);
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
      /* 低档递减：两个独立开关，关 = 原有样式（数量与流速不随档位变化） */
      bubbleRows.push(settingsInlineGrid("bubble-flow", [
        makeThemeSwitch("theme.bubbles.countFade", "bubbles", "countFade", "低档减少气泡"),
        makeThemeSwitch("theme.bubbles.speedFade", "bubbles", "speedFade", "低档降低速度"),
      ]));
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
    { className: "dts-card", "data-dts-part": "settings-card" },
    props.preview ? React.createElement(props.preview, { vc: vc, actions: actions, ctx: props && props.__ctx }) : actions,
    presetSection,
    colorSection,
    sliderSection,
    seatSection,
    composerSection,
  );
}

export { SettingsEditor };
