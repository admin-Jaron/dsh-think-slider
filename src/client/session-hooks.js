import * as React from "react";
import { HOST_DARK_ATTR, readBodyDark } from "./prologue.js";
import { t } from "./i18n.js";
import { effectiveVisual } from "./settings.js";
import { useSettings } from "./settings-store.js";
import { EMPTY_SNAPSHOT, levelsOf, modelKeyOf, resolveLevels, indexOfLevel } from "./model-data.js";
import { createDirectoryAccess } from "./directory.js";
import { createCommitController } from "./commit.js";
import { composerFromAnchor, createMenuBridge } from "./bridge.js";
import { useThinkVisual } from "./think-runtime.js";

/* ════════ 会话适配 hook：每个 hook 接一层外部系统，HighSpeedPanel 只做编排 ════════
   effect 按调用顺序执行：桥先于重扫，提交先于确认，席位下发先于草稿结算——组件内的调用顺序不能随意调。 */

var composerPanels = new WeakMap();
function releasePanel(panel) {
  var composer = panel.composer;
  var group = composer && composerPanels.get(composer);
  if (group) {
    var index = group.indexOf(panel);
    if (index >= 0) group.splice(index, 1);
    if (group.length === 0) composerPanels.delete(composer);
    else if (index === 0) { group[0].primary = true; group[0].setPrimary(true); }
  }
  panel.composer = null;
  panel.primary = false;
}
function claimPanel(panel, composer) {
  var wasPrimary = panel.primary;
  if (panel.composer !== composer) {
    releasePanel(panel);
    if (composer) {
      var group = composerPanels.get(composer);
      if (!group) { group = []; composerPanels.set(composer, group); }
      group.push(panel);
      panel.composer = composer;
      panel.primary = group[0] === panel;
    }
  }
  if (wasPrimary !== panel.primary) panel.setPrimary(panel.primary);
  return panel.primary;
}

/** 每个输入框单独选主，防止重叠挂载时重复注入；重复实例仍保留锚点，主实例卸载后接管。 */
function usePrimaryPanel() {
  var isPrimaryState = React.useState(false);
  var panelRef = React.useRef(null);
  React.useEffect(function () {
    var panel = { composer: null, primary: false, setPrimary: isPrimaryState[1] };
    panelRef.current = panel;
    return function () {
      panelRef.current = null;
      releasePanel(panel);
    };
  }, []);
  return { panelRef: panelRef, isPrimary: isPrimaryState[0] };
}

/** 目录访问与快照：构造不触发宿主调用，激活与释放跟 access 身份走。 */
function useDirectorySnapshot(ctx, sessionId) {
  var timers = React.useMemo(function () {
    return {
      set: function (fn, ms) { return setTimeout(fn, ms); },
      clear: function (handle) { clearTimeout(handle); },
    };
  }, []);
  var access = React.useMemo(function () {
    return ctx && sessionId !== null ? createDirectoryAccess(ctx, sessionId, timers) : null;
  }, [ctx, sessionId, timers]);
  React.useEffect(function () {
    if (access === null) return undefined;
    access.activate();
    return function () { access.dispose(); };
  }, [access]);
  var subscribe = React.useCallback(
    function (listener) { return access === null ? function () {} : access.subscribe(listener); },
    [access],
  );
  var getSnapshot = React.useCallback(
    function () { return access === null ? EMPTY_SNAPSHOT : access.getSnapshot(); },
    [access],
  );
  var state = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { access: access, state: state, timers: timers };
}

/** 档位按快照对象身份缓存（uSES 保证同一底层状态返回同一引用）：levelsOf 每渲染重建数组会让 levels 身份必变，击穿下游 memo 与席位同步 effect。 */
function useResolvedLevels(state) {
  var levelsCacheRef = React.useRef({ key: null, levels: [] });
  var liveLevels = React.useMemo(function () { return levelsOf(state); }, [state]);
  var liveLevelKey = modelKeyOf(state);
  var levels = resolveLevels(liveLevels, liveLevelKey, levelsCacheRef.current, state.status);
  return { levels: levels, levelCount: levels.length, liveLevelKey: liveLevelKey };
}

function subscribeHostAppearance(listener) {
  if (typeof document === "undefined" || !document.body || typeof MutationObserver === "undefined") return function () {};
  var observer = new MutationObserver(listener);
  observer.observe(document.body, { attributes: true, attributeFilter: [HOST_DARK_ATTR] });
  return function () { observer.disconnect(); };
}
function hostAppearanceSnapshot() { return readBodyDark(); }

/** 配置 → 生效视觉：恒为用户主题的扁平投影（无模型判定），叠加宿主亮暗与减少动态效果；组件统一只读 vc。 */
function useSessionVisual() {
  var settings = useSettings();
  var hostDark = React.useSyncExternalStore(subscribeHostAppearance, hostAppearanceSnapshot, function () { return false; });
  var baseVc = effectiveVisual(settings);
  var vc = useThinkVisual(baseVc, hostDark);
  return { baseVc: baseVc, vc: vc };
}

/** 无法定位的档位沿用上次有效位置，换会话不带；新目录未载入时回落档数正中。 */
function useFallbackIndex(sessionId, committedIndex, levelCount) {
  var lastSidRef = React.useRef(null);
  var lastValidIndexRef = React.useRef(-1);
  if (lastSidRef.current !== sessionId) {
    lastSidRef.current = sessionId;
    lastValidIndexRef.current = -1;
  }
  if (committedIndex >= 0) lastValidIndexRef.current = committedIndex;
  var midIndex = Math.max(0, Math.floor((levelCount - 1) / 2));
  var lastIdx = lastValidIndexRef.current;
  return lastIdx >= 0 && lastIdx < levelCount ? lastIdx : midIndex;
}

/** 菜单桥：找到官方菜单行并挂入滑杆容器。换会话重建后桥内数据归零，创建期从渲染期写好的 ref 补发——
 *  「桥诞生 = 自动重放」，下发 effect 的 deps 只跟数据本身，不补会话/升主键（升主开门由桥 scan 的 composer 变化重放）。
 *  宿主行消失时经 handlers ref 调用当期拖动取消，不提前绑定 surface 闭包。 */
function useMenuBridge(options) {
  var hostState = React.useState(null);
  var composerState = React.useState(null);
  var setComposerHost = composerState[1];
  var bridgeRef = React.useRef(null);
  React.useEffect(function () {
    if (options.sessionId === null || !options.ctx) return undefined;
    var bridge = createMenuBridge({
      doc: typeof document === "undefined" ? null : document,
      win: typeof window === "undefined" ? null : window,
      anchor: function () {
        var panel = options.panelRef.current, anchor = options.anchorRef.current;
        return panel && claimPanel(panel, composerFromAnchor(anchor)) ? anchor : null;
      },
      active: function () { return options.menuActiveRef.current === true; },
      onChange: function (next) {
        if (next === null && options.handlers.current.isDragging()) options.handlers.current.cancelDragAndPending();
        hostState[1](next);
      },
      onComposerChange: function (next) { setComposerHost(next); },
      seatLabels: function () { return options.seatNamesRef.current; },
      effortLabel: function () { return t("思考档位"); },
    });
    if (bridge === null) return undefined;
    bridgeRef.current = bridge;
    bridge.start();
    bridge.setMenuTextColor(options.menuTextColorRef.current);
    bridge.setSeatThink(options.seatModelRef.current);
    bridge.setComposerAmbience(options.ambienceDataRef.current);
    return function () {
      bridgeRef.current = null;
      bridge.dispose();
    };
  }, [options.ctx, options.sessionId]);
  /** 目录就绪或当前实例接管输入框时，主动重扫宿主。 */
  React.useEffect(function () {
    if (bridgeRef.current !== null) bridgeRef.current.scan();
  }, [options.levelCount, options.vc.sliderOn, options.isPrimary]);
  return { bridgeRef: bridgeRef, host: hostState[0], composerHost: composerState[0] };
}

/** 配置变化时向桥下发；桥不在（会话为空/未挂）时跳过，桥诞生时自行从 ref 重放。 */
function useBridgePush(bridgeRef, deps, apply) {
  React.useEffect(function () {
    if (bridgeRef.current === null) return;
    apply(bridgeRef.current);
  }, deps);
}

/** 提交管道：乐观值、错误与忙碌由控制器回写；换 access 重建并重启，模型切换时的取消经 ref 取当期拖动会话。 */
function useLevelCommit(options) {
  var optimisticState = React.useState(null);
  var errorState = React.useState(null);
  var busyState = React.useState(false);
  var commitController = React.useMemo(function () {
    return createCommitController(options.access, options.timers, function (patch) {
      if (Object.prototype.hasOwnProperty.call(patch, "optimistic")) optimisticState[1](patch.optimistic);
      if (Object.prototype.hasOwnProperty.call(patch, "error")) errorState[1](patch.error);
      if (Object.prototype.hasOwnProperty.call(patch, "busy")) busyState[1](patch.busy);
    });
  }, [options.access, options.timers]);
  React.useEffect(function () {
    commitController.start(function () { options.cancelRef.current(); });
    return function () { commitController.dispose(); };
  }, [commitController]);
  var commitIndex = React.useCallback(function (index) {
    var level = options.levelsRef.current[index];
    if (level) commitController.send(level);
  }, [commitController]);
  React.useEffect(function () {
    commitController.acknowledge(options.effectiveId);
  }, [commitController, options.effectiveId, optimisticState[0]]);
  return { optimistic: optimisticState[0], errorText: errorState[0], busy: busyState[0], commitIndex: commitIndex };
}

/** 拖动会话：松手后保留草稿文字直到正式档位确认（pending）；取消或开始新拖动即清掉。 */
function useDragSession(options) {
  var pendingDragState = React.useState(null);
  var pendingDrag = pendingDragState[0];
  var setPendingDrag = pendingDragState[1];
  var pendingDragRef = React.useRef(null);
  pendingDragRef.current = pendingDrag;
  var pendingDragIndex = pendingDrag !== null && pendingDrag.modelKey === options.liveLevelKey
    ? indexOfLevel(options.levels, pendingDrag.id) : -1;
  var pendingDragLevel = pendingDragIndex >= 0 ? options.levels[pendingDragIndex] : null;

  function clearPending() {
    if (pendingDragRef.current === null) return;
    pendingDragRef.current = null;
    setPendingDrag(null);
    if (options.bridgeRef.current !== null) options.bridgeRef.current.clearDraftText();
  }
  function cancelDragAndPending() {
    options.interactionRef.current.cancel();
    clearPending();
  }
  function beginSessionDrag() {
    clearPending();
    return options.access ? modelKeyOf(options.access.getSnapshot()) : null;
  }
  /** 松手提交：与当前档位不同则记 pending 以保留草稿文字，否则清草稿；档位有效即交给管道。 */
  function commitSessionDrag(index) {
    var level = !options.disabledRef.current ? options.levelsRef.current[index] : null;
    var key = options.access ? modelKeyOf(options.access.getSnapshot()) : null;
    if (level && level.id !== options.effectiveId && key !== null) {
      var pending = { modelKey: key, id: level.id };
      pendingDragRef.current = pending;
      setPendingDrag(pending);
    } else clearPending();
    if (level) options.commitIndex(index);
  }
  return { pendingDrag: pendingDrag, pendingDragRef: pendingDragRef, pendingDragLevel: pendingDragLevel, setPendingDrag: setPendingDrag,
    cancelDragAndPending: cancelDragAndPending, beginSessionDrag: beginSessionDrag, commitSessionDrag: commitSessionDrag };
}

/** 草稿结算：确认（目录已是该档）则接纳草稿文字，失败、超时或切模型则恢复官方值。
 *  必须排在席位下发之后：确认那一轮席位仍带草稿文字，结算后由下一次下发收口。 */
function usePendingDragResolve(options) {
  React.useEffect(function () {
    if (options.pendingDrag === null) return;
    var currentModel = modelKeyOf(options.state);
    var confirmed = currentModel !== null && currentModel === options.pendingDrag.modelKey && options.effectiveId === options.pendingDrag.id;
    var abandoned = (currentModel !== null && currentModel !== options.pendingDrag.modelKey) || (options.optimistic === null && options.busy !== true);
    if (!confirmed && !abandoned) return;
    options.pendingDragRef.current = null;
    if (options.bridgeRef.current !== null) {
      if (confirmed && typeof options.bridgeRef.current.acceptDraftText === "function") options.bridgeRef.current.acceptDraftText();
      else options.bridgeRef.current.clearDraftText();
    }
    options.setPendingDrag(null);
  }, [options.pendingDrag, options.state, options.effectiveId, options.optimistic, options.busy]);
}

export { usePrimaryPanel, useDirectorySnapshot, useResolvedLevels, useSessionVisual, useFallbackIndex,
  useMenuBridge, useBridgePush, useLevelCommit, useDragSession, usePendingDragResolve };
