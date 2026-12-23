import * as React from "react";
import { hoveredStopIndex, isNoThoughtLevel } from "./algorithms.js";
import { endSliderVisual, sliderDragPosition, sliderVisualNodes, trackSliderPointer } from "./slider-visual.js";
import { useCommittedRef } from "./react-commit.js";

/** 通用滑杆交互。数据、落点处理和宿主保护由调用方注入。 */
function useSliderInteraction(options) {
  var latest = useCommittedRef(options);
  var activeRef = React.useRef(null);
  var indexState = React.useState(null);
  var hoverState = React.useState(-1);
  var hoveredRef = React.useRef(-1);

  function setHovered(index) {
    if (hoveredRef.current === index) return;
    hoveredRef.current = index;
    hoverState[1](index);
  }

  function clearFraction(active) {
    if (active.fractionCallback) active.fractionCallback(null);
    active.fractionCallback = null;
  }

  function matches(event, active) {
    return event.pointerId === undefined || active.pointerId === null || event.pointerId === active.pointerId;
  }
  function stillCurrent(opts, active) {
    return opts.scopeKey === active.scopeKey && opts.motion === active.motion && opts.levelKey === active.levelKey && opts.isCurrent(active.token);
  }
  function clear(active) {
    activeRef.current = null;
    endSliderVisual(active.root);
    clearFraction(active);
    if (active.cleanup) active.cleanup();
    indexState[1](null);
    setHovered(-1);
  }
  function cancel() {
    var active = activeRef.current;
    if (!active) return;
    clear(active);
    active.onCancel();
  }
  function move(event) {
    var active = activeRef.current, opts = latest.current;
    if (!active || !matches(event, active)) return;
    if (!stillCurrent(opts, active)) { cancel(); return; }
    var first = opts.levels[0];
    var index = sliderDragPosition(active.root, active.target, event.clientX, opts.levels.length,
      opts.motion === "follow", first && !isNoThoughtLevel(first), function (fraction) {
        if (active.fractionCallback !== opts.onFraction) {
          clearFraction(active);
          active.fractionCallback = opts.onFraction;
        }
        active.fractionCallback(fraction);
      }, opts.onDragFraction);
    if (index < 0 || index === active.index) return;
    active.index = index;
    opts.onDraft(index);
    indexState[1](index);
  }
  function finish(event, commit) {
    var active = activeRef.current, opts = latest.current;
    if (!active || !matches(event, active)) return;
    if (!stillCurrent(opts, active)) { cancel(); return; }
    if (!commit) { cancel(); return; }
    move(event);
    if (activeRef.current !== active) return;
    var index = active.index;
    clear(active);
    if (index !== null && !latest.current.disabled) latest.current.onCommit(index);
    else active.onCancel();
  }
  function start(event) {
    var opts = latest.current;
    if (opts.stopEvents) event.stopPropagation();
    event.preventDefault();
    if (opts.disabled || activeRef.current || (typeof event.button === "number" && event.button !== 0)) return;
    var token = opts.begin();
    if (token === null || token === undefined) return;
    var active = { token: token, pointerId: event.pointerId === undefined ? null : event.pointerId,
      scopeKey: opts.scopeKey, motion: opts.motion, levelKey: opts.levelKey, fractionCallback: null, onCancel: opts.onCancel,
      target: event.currentTarget, root: opts.rootRef.current, index: null, cleanup: null };
    activeRef.current = active;
    move(event);
    if (activeRef.current !== active) return;
    active.cleanup = trackSliderPointer(active.target, active.pointerId, move,
      function (e) { finish(e, true); }, function (e) { finish(e, false); });
  }
  React.useEffect(function () { return function () { cancel(); }; }, [options.scopeKey, options.motion, options.levelKey]);
  return {
    index: indexState[0], hovered: hoverState[0], isDragging: function () { return activeRef.current !== null; }, cancel: cancel,
    inputProps: {
      onPointerDown: start,
      onPointerMove: function (event) {
        var opts = latest.current;
        if (activeRef.current) {
          if (opts.stopEvents) event.stopPropagation();
          move(event);
          return;
        }
        var next = opts.disabled ? -1 : hoveredStopIndex(event.currentTarget.getBoundingClientRect(), event.clientX, event.pointerType, opts.levels.length);
        setHovered(next);
      },
      onPointerUp: function (event) { if (latest.current.stopEvents) event.stopPropagation(); finish(event, true); },
      onPointerCancel: function (event) { if (latest.current.stopEvents) event.stopPropagation(); finish(event, false); },
      onLostPointerCapture: function (event) { finish(event, false); },
      onPointerLeave: function () { setHovered(-1); },
      onClick: function (event) { if (latest.current.stopEvents) event.stopPropagation(); },
      onDoubleClick: function (event) { if (latest.current.stopEvents) event.stopPropagation(); },
      onKeyDown: function (event) {
        if (latest.current.stopEvents) event.stopPropagation();
        if (latest.current.disabled && !["Tab", "Escape"].includes(event.key)) event.preventDefault();
      },
      onKeyUp: function (event) {
        var opts = latest.current;
        if (opts.keyboardOnRelease && !opts.disabled && ["Home", "End", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown"].indexOf(event.key) >= 0) {
          (opts.onKeyboardCommit || opts.onCommit)(Number(event.currentTarget.value));
        }
      },
      onChange: function (event) {
        var opts = latest.current;
        if (!opts.disabled && !activeRef.current) (opts.onKeyboardCommit || opts.onCommit)(Number(event.currentTarget.value));
      },
    },
  };
}

/** 相同渲染节点可放入不同宿主；数据和行为全部来自入参。 */
function SliderControl(props) {
  return React.createElement("div", { className: "dts-slider", "data-dts-part": props.preview ? "preview-slider" : "slider",
    "data-disabled": props.unavailable ? "true" : "false", "data-dragging": props.interaction.isDragging() ? "true" : "false", ref: props.rootRef },
    sliderVisualNodes({ visualKey: props.visualKey, levels: props.levels, index: props.index, display: props.display,
      disabled: props.unavailable, vc: props.vc, hoveredIndex: props.interaction.hovered }),
    React.createElement("input", Object.assign({ type: "range", role: "slider", className: "dts-range",
      "data-dts-part": props.preview ? "preview-range" : "range", min: 0, max: Math.max(0, props.levels.length - 1), step: 1,
      value: Math.max(0, props.index), "aria-disabled": props.disabled ? "true" : undefined,
      "aria-label": props.ariaLabel, "aria-valuetext": props.label }, props.interaction.inputProps)));
}

export { SliderControl, useSliderInteraction };
