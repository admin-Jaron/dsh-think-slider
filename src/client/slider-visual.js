import { clampNumber } from "./validation.js";
import * as React from "react";
import { BUBBLE_REVEAL_WINDOW, bubbleRevealThresholds, sliderFraction, sliderBubblesOn, bubblesFor, fillWidthCss, fractionFromClientX, indexFromClientX, maxPairOf, mixColor, thumbLeftCss } from "./algorithms.js";

/* ════════ 共享渲染：菜单滑杆的可视层（菜单与详情页预览共用）════════ */

/** 气泡子树的按参缓存：specs 只随 (rhythm, speed, count) 变化，而悬停跨档/拖动/目录
 *  notify/设置刷新都会重渲染滑杆——命中即复用同一棵元素（引用相等 = React
 *  直接跳过该子树的 reconcile）。元素是不可变描述符，多处/多次挂载安全。 */
var bubbleTreeCache = { key: null, node: null };

/**
 * composer-thought-slider 可视层（aria-hidden）。几何与类名一比一：
 * fill 宽 calc(14px + (100% - 28px)*p)，thumb left calc((100% - 28px)*p)。
 * @param options.levels / options.index
 * @param options.display thoughtDisplay 的产物（调用方已算好传入：filled 与采样进度同源，
 *   不在内部重算——重算会与传入值静默不一致）
 * @param options.disabled
 * @param options.vc 生效视觉投影（开关/阈值/气泡/色对全在其上；会话传 settings 的投影、预览传草稿的投影）
 * @param options.hoveredIndex number | null（悬停的档位圆点）
 */
function sliderVisualNodes(options) {
  var levels = options.levels;
  var count = levels.length;
  var index = clampNumber(options.index, 0, count - 1);
  var fraction = sliderFraction(index, count);
  var display = options.display;
  var filled = display.filled === true;
  var colorT = display.fraction;
  var vc = options.vc;
  var effectLevelColor = vc.sliderGradientFollow === false && vc.sliderGradientMode === "level";
  var effectPair = effectLevelColor ? maxPairOf(vc) : null;

  var bubbles = null;
  if (options.disabled !== true && sliderBubblesOn(vc, display)) {
    var countFade = vc.sliderBubbleCountFade === true;
    var bubbleKey = vc.sliderBubbleRhythm + "\u0000" + vc.sliderBubbleSpeed + "\u0000" + vc.sliderBubbleCount + "\u0000" + (countFade ? "fade" : "fixed");
    if (bubbleTreeCache.key !== bubbleKey) {
      var specs = bubblesFor({ rhythm: vc.sliderBubbleRhythm, speed: vc.sliderBubbleSpeed, count: vc.sliderBubbleCount });
      // 低档减少气泡：每颗一个显现阈值，透明度由根节点的 --dts-bubble-reveal 在 CSS 侧算（拖动零重渲染）
      var thresholds = countFade ? bubbleRevealThresholds(specs.length) : null;
      var nodes = [];
      for (var i = 0; i < specs.length; i += 1) {
        var spec = specs[i];
        var dotStyle = { width: spec.size, height: spec.size };
        if (thresholds) dotStyle.opacity = "clamp(0, calc((var(--dts-bubble-reveal, 1) - " + thresholds[i] + ") / " + BUBBLE_REVEAL_WINDOW + "), 1)";
        nodes.push(React.createElement(
          "span",
          {
            key: i,
            className: "dts-slider__bubble",
            // 时长与错峰延迟同乘距离因子（轨道宽 / 280，见 think-runtime），预览与会话流速一致。
            style: {
              top: spec.top,
              animationDuration: "calc(" + spec.duration + "s * var(--dts-bubble-distance, 1))",
              animationDelay: "calc(" + spec.delay + "s * var(--dts-bubble-distance, 1))",
            },
          },
          React.createElement("span", { className: "dts-slider__bubbleDot", style: dotStyle }),
        ));
      }
      bubbleTreeCache = { key: bubbleKey, node: React.createElement("div", { className: "dts-slider__bubbles", "data-dts-part": "bubbles" }, nodes) };
    }
    bubbles = bubbleTreeCache.node;
  }

  var stops = null;
  if (vc.sliderStops) {
    var stopNodes = [];
    for (var s = 0; s < count; s += 1) {
      stopNodes.push(React.createElement("span", {
        key: levels[s].id,
        className: "dts-slider__stop",
        "data-dts-part": "stop",
        "data-filled": filled && s <= index ? "true" : undefined,
        "data-hovered": vc.sliderStopsHoverGrow !== false && options.hoveredIndex === s ? "true" : undefined,
      }));
    }
    stops = React.createElement("div", { className: "dts-slider__stops", "data-dts-part": "stops" }, stopNodes);
  }

  return React.createElement(
    "div",
    { key: options.visualKey, className: "dts-slider__visual", "aria-hidden": "true", "data-dts-part": "visual" },
    React.createElement(
      "div",
      { className: "dts-slider__track", "data-dts-part": "track" },
      React.createElement("div", { className: "dts-slider__border" }),
      React.createElement(
        "div",
        {
          className: "dts-slider__fill",
          "data-dts-part": "fill",
          "data-max": sliderBubblesOn(vc, display) && vc.sliderGradientFollow === false ? "true" : undefined,
          "data-effect-level": effectLevelColor ? "true" : undefined,
          "data-overlay": filled && vc.effortMode === "gradient" ? "true" : undefined,
          style: {
            width: filled ? fillWidthCss(fraction) : "0px",
            background: filled ? mixColor(colorT, vc.effortFrom, vc.effortTo, vc.effortSpace) : undefined,
            "--dts-effect-color": effectPair ? mixColor(colorT, effectPair.from, effectPair.to, vc.effortSpace) : undefined,
          },
        },
        bubbles,
      ),
    ),
    stops,
    React.createElement("div", {
      className: "dts-slider__thumb",
      "data-dts-part": "thumb",
      style: { left: thumbLeftCss(fraction) },
    }),
  );
}

/** 连续拖动只修改视觉层的 CSS 变量，不触发会话组件逐像素重渲染。 */
function moveSliderVisual(root, rect, clientX, firstFilled) {
  var fraction = fractionFromClientX(rect, clientX);
  if (!root || fraction === null) return;
  root.style.setProperty("--dts-drag-left", thumbLeftCss(fraction));
  root.style.setProperty("--dts-drag-width", fraction > 0 || firstFilled ? fillWidthCss(fraction) : "0px");
  root.setAttribute("data-dts-following", "true");
  return fraction;
}

/** 两处滑杆共用指针几何和连续跟随效果；离散档位仍由调用方保存。
 *  onDragFraction 两种拖动方式都收到连续比例（档位动效随档位递减用）；onFraction 仅跟随时收到。 */
function sliderDragPosition(root, target, clientX, count, follow, firstFilled, onFraction, onDragFraction) {
  if (!target || typeof clientX !== "number") return -1;
  var rect = target.getBoundingClientRect();
  if (typeof onDragFraction === "function") {
    var dragged = fractionFromClientX(rect, clientX);
    if (dragged !== null) onDragFraction(dragged);
  }
  if (follow) {
    var fraction = moveSliderVisual(root, rect, clientX, firstFilled);
    if (fraction !== undefined) onFraction(fraction);
  }
  return indexFromClientX(rect, clientX, count);
}

/** 优先捕获指针；不可捕获时监听窗口，并在失焦时取消。 */
function trackSliderPointer(target, pointerId, move, up, cancel) {
  if (typeof window === "undefined" || typeof window.addEventListener !== "function") return function () {};
  var captured = false;
  if (target && target.setPointerCapture && pointerId !== null && pointerId !== undefined) {
    try { target.setPointerCapture(pointerId); captured = true; } catch (error) { /* 使用窗口监听 */ }
  }
  if (!captured) {
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
  }
  var blur = function () { cancel({}); };
  window.addEventListener("blur", blur);
  return function () {
    if (!captured) {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    }
    window.removeEventListener("blur", blur);
    if (captured && target.releasePointerCapture) {
      try { target.releasePointerCapture(pointerId); } catch (error) { /* 捕获可能已丢失 */ }
    }
  };
}

function endSliderVisual(root) {
  if (!root || typeof root.removeAttribute !== "function") return;
  root.removeAttribute("data-dts-following");
  root.style.removeProperty("--dts-drag-left");
  root.style.removeProperty("--dts-drag-width");
}

/** 跟随期间保留原档位高度，结束后由正常渲染恢复，避免影响其他设置。 */
function setMeterDragFraction(fill, fraction) {
  if (!fill || !fill.style || typeof fill.style.setProperty !== "function") return;
  if (fraction === null) {
    fill.removeAttribute("data-dts-following");
    fill.style.removeProperty("--dts-meter-drag-height");
  } else {
    fill.style.setProperty("--dts-meter-drag-height", (fraction * 100) + "%");
    fill.setAttribute("data-dts-following", "true");
  }
}

export { endSliderVisual, setMeterDragFraction, sliderDragPosition, sliderVisualNodes, trackSliderPointer };
