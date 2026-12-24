import * as React from "react";
import { bubbleFlowProgress, bubbleFlowRate, sliderBubblesOn, visualForAppearance, particlePaletteFrom, seatVisualModel, menuEffortTextColor } from "./algorithms.js";
import { playFloatingParticles } from "./particles.js";
import { readBodyDark } from "./prologue.js";
import { useCommittedRef } from "./react-commit.js";
import { useSliderInteraction } from "./slider-control.js";

/** 气泡轨道恒为整条轨道宽（styles：width:100cqw），行程 ≈ 轨道宽 × 108%；时长与错峰延迟
 *  同乘距离因子（轨道宽 / 280），预览与会话流速一致。
 *  只量根节点、不量填充层：duration 一变 t/duration 就跳，拖动时填充宽逐帧变化会让气泡抽搐。 */
var BUBBLE_REF_WIDTH_PX = 280;
function useBubbleDistanceDuration(ref, active, visualKey, host) {
  React.useEffect(function () {
    if (active !== true) return undefined;
    var root = ref.current;
    if (!root || typeof root.style === "undefined" || typeof ResizeObserver === "undefined") return undefined;
    var apply = function () {
      var width = typeof root.getBoundingClientRect === "function" ? root.getBoundingClientRect().width : 0;
      if (width > 0) root.style.setProperty("--dts-bubble-distance", String(width / BUBBLE_REF_WIDTH_PX));
    };
    apply();
    var ro = new ResizeObserver(apply);
    ro.observe(root);
    return function () { ro.disconnect(); };
  }, [ref, active, visualKey, host]);
}

/** 给所有气泡的 CSS 动画设 playbackRate；动画对象按元素身份缓存（菜单重开/数量变化会换节点）。
 *  返回是否全部就位——新节点刚挂上时 getAnimations 可能为空，由调用方下一帧重试。 */
function setBubbleRate(root, rate) {
  if (typeof root.querySelectorAll !== "function") return true;
  var nodes = root.querySelectorAll(".dts-slider__bubble");
  var cache = root.__dtsBubbleRate;
  var stale = !cache || cache.length !== nodes.length;
  if (!stale) {
    for (var c = 0; c < cache.length; c += 1) {
      if (cache[c].el !== nodes[c] || !cache[c].anims) { stale = true; break; }
    }
  }
  if (stale) {
    cache = [];
    for (var n = 0; n < nodes.length; n += 1) {
      var el = nodes[n];
      cache.push({ el: el, anims: typeof el.getAnimations === "function" ? el.getAnimations() : null });
    }
    root.__dtsBubbleRate = cache;
  }
  var complete = true;
  for (var i = 0; i < cache.length; i += 1) {
    var anims = cache[i].anims;
    if (!anims) { complete = false; continue; }
    for (var a = 0; a < anims.length; a += 1) {
      try { if (anims[a].playbackRate !== rate) anims[a].playbackRate = rate; } catch (error) { /* 动画可能已取消 */ }
    }
  }
  return complete;
}

/** 档位动效随档位递减，进度由滑杆位置换算（algorithms）。数量 = 根节点变量 --dts-bubble-reveal
 *  （逐颗透明度在 slider-visual 里 clamp，拖动零重渲染）；速度 = playbackRate（只缩放动画时钟，
 *  不动 duration/delay，相位连续）。关着不碰动画，关掉后把改过的速率归位。返回是否全部就位。 */
function applyBubbleFlow(root, cfg, sliderPct) {
  if (!root || !root.style) return true;
  var progress = bubbleFlowProgress(sliderPct, cfg.threshold);
  if (typeof root.style.setProperty === "function") {
    if (cfg.countFade) root.style.setProperty("--dts-bubble-reveal", progress.toFixed(4));
    else if (typeof root.style.removeProperty === "function") root.style.removeProperty("--dts-bubble-reveal");
  }
  if (cfg.speedFade !== true) {
    if (root.__dtsBubbleRate !== undefined) { var done = setBubbleRate(root, 1); if (done) root.__dtsBubbleRate = undefined; return done; }
    return true;
  }
  return setBubbleRate(root, bubbleFlowRate(progress));
}

/** 平时与松手后按已提交档位写入（气泡在场与否也是依赖：新挂的节点要重新设速率）；
 *  拖动中由返回的回调按连续比例写入（effect 跳过，避免逐档覆盖连续值）。 */
function useBubbleFlow(ref, active, dragging, present, visualKey, host, vc, sliderPct) {
  var cfg = { countFade: vc.sliderBubbleCountFade === true, speedFade: vc.sliderBubbleSpeedFade === true, threshold: vc.sliderBubbleThreshold };
  var cfgKey = JSON.stringify(cfg);
  var latest = useCommittedRef({ cfg: cfg, sliderPct: sliderPct });
  React.useEffect(function () {
    if (active !== true || dragging === true) return undefined;
    var root = ref.current;
    var frame = null, tries = 0;
    var run = function () {
      if (!applyBubbleFlow(root, latest.current.cfg, latest.current.sliderPct) && ++tries < 3 && typeof requestAnimationFrame === "function") frame = requestAnimationFrame(run);
    };
    run();
    return function () { if (frame !== null) cancelAnimationFrame(frame); };
  }, [ref, active, dragging, present, visualKey, host, cfgKey, sliderPct]);
  return React.useCallback(function (fraction) {
    if (fraction === null || fraction === undefined) return;
    var current = latest.current;
    applyBubbleFlow(ref.current, current.cfg, fraction * 100);
  }, [ref]);
}

/** 粒子随开关、作用域、宿主标识或配色变化重启；回调更新不重启动画。
 *  io = { getRect, getHost, getDark, getFps, scopeKey, hostKey }，前四个是回调，后两个是重启键。 */
function useFloatingParticles(enabled, palette, io) {
  var paletteKey = palette.light.color + "\u0000" + palette.dark.color;
  var callbacks = useCommittedRef({ getRect: io.getRect, getHost: io.getHost, getDark: io.getDark, getFps: io.getFps });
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
        stop = playFloatingParticles({
          doc: document, win: window, host: host(), palettes: palette,
          getRect: function () { return callbacks.current.getRect(); },
          getDark: function () {
            var current = callbacks.current.getDark;
            return typeof current === "function" ? current() : readBodyDark(document);
          },
          getFps: function () {
            var current = callbacks.current.getFps;
            return typeof current === "function" ? current() : undefined;
          },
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
  }, [enabled, io.scopeKey, paletteKey, io.hostKey]);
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
    palette, { getRect: options.getRect, getHost: options.getHost, getDark: options.getDark,
      scopeKey: options.scopeKey, hostKey: options.hostKey, getFps: function () { return options.visual.composerParticlesFps; } });
}

/**
 * 共享运行入口。visual 是已解析的外观配置；present 将拖动草稿映射为显示状态，
 * 返回 { index, display }。slider 注入档位、档位列表身份 levelKey、拖动身份校验和提交/取消回调；
 * effects 注入宿主节点、几何和作用域；宿主节点变化时 hostKey 也必须变化。
 * 适配器负责选择这些值和处理持久化。
 */
function useThinkSurface(options) {
  var flowRef = React.useRef(function () {});
  var interaction = useSliderInteraction(Object.assign({}, options.slider, {
    onDragFraction: function (fraction) { flowRef.current(fraction); },
  }));
  var dragging = interaction.isDragging();
  var presentation = React.useMemo(function () {
    return options.present(interaction.index, dragging);
  }, [options.present, interaction.index, dragging]);
  flowRef.current = useBubbleFlow(options.slider.rootRef, options.effects.sliderActive, dragging,
    sliderBubblesOn(options.visual, presentation.display), options.slider.levelKey, options.effects.sliderHost,
    options.visual, presentation.display.sliderPct);
  var seat = seatVisualModel(options.visual, presentation.display);
  var menuTextColor = menuEffortTextColor(options.visual, presentation.display);
  useThinkEffects(Object.assign({}, options.effects, { visual: options.visual }));
  return { interaction: interaction, presentation: presentation, seat: seat, menuTextColor: menuTextColor };
}

export { useThinkVisual, useThinkSurface };
