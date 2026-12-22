import * as React from "react";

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
export { themeSliderRow };
