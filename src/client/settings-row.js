import * as React from "react";
import * as UI from "@deepseek-ai/dsh-client-ui-primitives";
import { t } from "./i18n.js";
import { isValidHex } from "./validation.js";

/* ════════ 设置卡基础控件：每种行只有一个实现 ════════
   行组件只管样子不管数据：label / value / onChange(next) / k（React key，开关行兼作 data-dts-key）/ aria（缺省用 label）；
   值从哪来、写到哪去由 settings-editor / preview 的调用处决定。 */

/** 开关行：文案 + 官方 Switch（点文案同样切换）。 */
function SwitchRow(props) {
  return React.createElement("div", { key: props.k, className: "dts-card__opt", "data-dts-key": props.k },
    React.createElement("span", { onClick: function () { props.onChange(!props.checked); } }, props.label),
    React.createElement(UI.Switch, { checked: props.checked, onChange: props.onChange, label: props.label }));
}

function fieldRow(props, control) {
  return React.createElement("div", { className: "dts-card__field", key: props.k },
    React.createElement("span", null, props.label), control);
}

/** 多选一行：官方按钮组，aria-pressed 声明选中；options = [{ value, label }]。 */
function SegmentRow(props) {
  return fieldRow(props, React.createElement("div", { className: "dts-card__segments", role: "group", "aria-label": props.aria || props.label },
    props.options.map(function (option) {
      var selected = option.value === props.value;
      return React.createElement(UI.Button, { key: option.value, type: "button", size: "sm", variant: selected ? "primary" : "outline",
        "aria-pressed": selected, onClick: function () { props.onChange(option.value); } }, option.label);
    })));
}

/** 数值行：名左值右一行，整行拖动条在下；format(value) 得实时值文案；attrs 透传外层（data-dts-part 等）。 */
function RangeRow(props) {
  return React.createElement("div", Object.assign({ className: "dts-card__rowCol", key: props.k }, props.attrs || {}),
    React.createElement("div", { className: "dts-card__rowHead" },
      React.createElement("span", null, props.label),
      React.createElement("span", { className: "dts-card__val" }, props.format ? props.format(props.value) : String(props.value))),
    React.createElement("input", { type: "range", className: "dts-card__range", min: props.min, max: props.max, step: props.step, value: props.value,
      "aria-label": props.aria || props.label, onChange: function (event) { props.onChange(Number(event.currentTarget.value)); } }));
}

/** 颜色输入：取色器 + 十六进制文本。保留输入中间态；只把合法颜色写入草稿，失焦时支持三位简写并还原无效输入。 */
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

/** 颜色行：标签 + 一个色输入。 */
function ColorRow(props) {
  return fieldRow(props, React.createElement(ColorInput, { value: props.value, label: props.aria || props.label, onChange: props.onChange }));
}

/** 色对行：起始色 / 结束色并排；values = [{ value, onChange, k }]（按序两个）。 */
function ColorPairRow(props) {
  var base = props.aria || props.label;
  return fieldRow(props, React.createElement("span", { className: "dts-card__colorPair" },
    props.values.map(function (item, index) {
      return React.createElement(ColorInput, { key: item.k, value: item.value, label: base + " " + t(index === 0 ? "起始色" : "结束色"), onChange: item.onChange });
    })));
}

/** 亮/暗颜色网格：light / dark = { k, items: [{ value, onChange, k }] }——一个元素是单色行，两个是色对行。 */
function ColorGrid(props) {
  var pair = props.light.items.length > 1;
  var cell = function (name, side) {
    var row = { k: side.k, label: t(name), aria: (props.aria ? props.aria + " " : "") + t(name) };
    return pair
      ? React.createElement(ColorPairRow, Object.assign({}, row, { values: side.items }))
      : React.createElement(ColorRow, Object.assign({}, row, side.items[0]));
  };
  return React.createElement("div", { className: "dts-card__colorGrid" + (pair ? " dts-card__colorGrid--pairs" : ""), key: props.k },
    [cell("浅色", props.light), cell("深色", props.dark)]);
}

/* ── 版式容器：分区 / 分组 / 单行网格 / 自适应网格 ── */
function Section(props) {
  return React.createElement("div", { className: "dts-card__section", key: props.k },
    React.createElement("div", { className: "dts-card__sectionTitle" }, props.title), props.children);
}
function Group(props) { return React.createElement("div", { className: "dts-card__group", key: props.k }, props.children); }
function InlineGrid(props) { return React.createElement("div", { className: "dts-card__inlineGrid", key: props.k }, props.children); }
function Grid(props) { return React.createElement("div", { className: "dts-card__grid", key: props.k }, props.children); }

export { ColorGrid, ColorInput, ColorPairRow, ColorRow, Grid, Group, InlineGrid, RangeRow, Section, SegmentRow, SwitchRow };
