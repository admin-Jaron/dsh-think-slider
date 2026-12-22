import * as React from "react";
import { visualForAppearance, particlePaletteFrom, seatVisualModel, menuEffortTextColor } from "./algorithms.js";
import { playFloatingParticles } from "./particles.js";
import { readBodyDark } from "./prologue.js";
import { useCommittedRef } from "./react-commit.js";
import { useSliderInteraction } from "./slider-control.js";

/** 气泡的 animationDuration 是一轮播放时长，不存在独立的 CSS 流速属性。
 *  气泡节点位于 .dts-slider__fill 内，translateX 的百分比基于该填充层宽度；
 *  因此总移动距离约为「实际填充宽度 × 108%」。速度倍率先生成参考距离下的播放时长，
 *  再按实际动画层宽度同比例调整时长和错峰延迟。 */
var BUBBLE_REF_WIDTH_PX = 280;
function useBubbleDistanceDuration(ref, active, visualKey, host) {
  React.useEffect(function () {
    if (active !== true) return undefined;
    var root = ref.current;
    if (!root || typeof root.style === "undefined" || typeof ResizeObserver === "undefined") return undefined;
    var distanceNode = function () {
      if (typeof root.querySelector !== "function") return root;
      return root.querySelector('[data-dts-part="fill"]') || root;
    };
    var apply = function () {
      var node = distanceNode();
      var width = node && typeof node.getBoundingClientRect === "function"
        ? node.getBoundingClientRect().width : 0;
      if (width > 0) root.style.setProperty("--dts-bubble-distance", String(width / BUBBLE_REF_WIDTH_PX));
    };
    apply();
    var ro = new ResizeObserver(apply);
    ro.observe(root);
    var fill = distanceNode();
    if (fill !== root) ro.observe(fill);
    return function () { ro.disconnect(); };
  }, [ref, active, visualKey, host]);
}

/** 粒子随开关、作用域、宿主标识或配色变化重启；回调更新不重启动画。 */
function useFloatingParticles(enabled, getRect, getHost, palette, scopeKey, getDark, hostKey) {
  var paletteKey = palette.light.color + "\u0000" + palette.dark.color;
  var callbacks = useCommittedRef({ getRect: getRect, getHost: getHost, getDark: getDark });
  React.useEffect(function () {
    if (enabled !== true || typeof document === "undefined") return undefined;
    var media = typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    var stop = null;
    function stopParticles() {
      var current = stop;
      stop = null;
      if (current !== null) {
        try { current(); } catch (error) { /* 清理失败不阻断卸载 */ }
      }
    }
    function syncMotion() {
      if (media && media.matches) {
        stopParticles();
      } else if (stop === null) {
        var host = callbacks.current.getHost;
        stop = playFloatingParticles(document, window, function () {
          var current = callbacks.current.getRect;
          return current();
        }, host(), palette, function () {
          var current = callbacks.current.getDark;
          return typeof current === "function" ? current() : readBodyDark(document);
        });
      }
    }
    syncMotion();
    if (media && media.addEventListener) media.addEventListener("change", syncMotion);
    else if (media && media.addListener) media.addListener(syncMotion);
    return function () {
      if (media && media.removeEventListener) media.removeEventListener("change", syncMotion);
      else if (media && media.removeListener) media.removeListener(syncMotion);
      stopParticles();
    };
  }, [enabled, scopeKey, paletteKey, hostKey]);
}

/** CSS 动效被系统关闭时，同步停止使用触发配色。 */
function useReducedMotion() {
  var media = React.useMemo(function () {
    return typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  }, []);
  var subscribe = React.useCallback(function (listener) {
    if (!media) return function () {};
    if (media.addEventListener) media.addEventListener("change", listener);
    else if (media.addListener) media.addListener(listener);
    return function () {
      if (media.removeEventListener) media.removeEventListener("change", listener);
      else if (media.removeListener) media.removeListener(listener);
    };
  }, [media]);
  var snapshot = React.useCallback(function () { return !!(media && media.matches); }, [media]);
  return React.useSyncExternalStore(subscribe, snapshot, function () { return false; });
}

/** 配置与外观由宿主传入，插件的视觉计算只执行一套。 */
function useThinkVisual(visual, dark) {
  var reduced = useReducedMotion();
  return React.useMemo(function () {
    return Object.assign(visualForAppearance(visual, dark), { motionReduced: reduced });
  }, [visual, dark, reduced]);
}

/** 生命周期和视效由核心统一管理，宿主只提供节点、几何与作用域。 */
function useThinkEffects(options) {
  useBubbleDistanceDuration(options.sliderRef, options.sliderActive, options.sliderKey, options.sliderHost);
  var palette = React.useMemo(function () { return particlePaletteFrom(options.visual); }, [options.visual]);
  useFloatingParticles(options.visual.composerParticlesOn === true && options.particleActive,
    options.getRect, options.getHost, palette, options.scopeKey, options.getDark, options.hostKey);
}

/**
 * 共享运行入口。visual 是已解析的外观配置；present 将拖动草稿映射为显示状态，
 * 返回 { index, display }。slider 注入档位、档位列表身份 levelKey、拖动身份校验和提交/取消回调；
 * effects 注入宿主节点、几何和作用域；宿主节点变化时 hostKey 也必须变化。
 * 适配器负责选择这些值和处理持久化。
 */
function useThinkSurface(options) {
  var interaction = useSliderInteraction(options.slider);
  var dragging = interaction.isDragging();
  var presentation = React.useMemo(function () {
    return options.present(interaction.index, dragging);
  }, [options.present, interaction.index, dragging]);
  var seat = seatVisualModel(options.visual, presentation.display);
  var menuTextColor = menuEffortTextColor(options.visual, presentation.display);
  useThinkEffects(Object.assign({}, options.effects, { visual: options.visual }));
  return { interaction: interaction, presentation: presentation, seat: seat, menuTextColor: menuTextColor };
}

export { useThinkVisual, useThinkSurface };
