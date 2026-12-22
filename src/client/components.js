import * as React from "react";
import * as ReactDOM from "react-dom";
import { HOST_DARK_ATTR, readBodyDark } from "./prologue.js";
import { t } from "./i18n.js";
import { effectiveVisual } from "./settings.js";
import { useSettings } from "./settings-store.js";
import { EMPTY_SNAPSHOT, levelsOf, modelKeyOf, resolveLevels, effectiveEffortId, indexOfLevel } from "./model-data.js";
import { effortPresentation, applyThemeVars } from "./algorithms.js";
import { createDirectoryAccess } from "./directory.js";
import { createCommitController } from "./commit.js";
import { createMenuBridge } from "./bridge.js";
import { useThinkVisual, useThinkSurface } from "./think-runtime.js";
import { SliderControl } from "./slider-control.js";

/* ════════════════════════════ 组件 ════════════════════════════ */

/** 同一工厂中的面板选举主实例，避免同一输入框重复注入。 */
var __dtsLivePanels = [];

function subscribeHostAppearance(listener) {
  if (typeof document === "undefined" || !document.body || typeof MutationObserver === "undefined") return function () {};
  var observer = new MutationObserver(listener);
  observer.observe(document.body, { attributes: true, attributeFilter: [HOST_DARK_ATTR] });
  return function () { observer.disconnect(); };
}
function hostAppearanceSnapshot() { return readBodyDark(); }

/**
 * 会话主组件：不可见锚点 + 菜单滑杆（portal 进官方行）+ 模型选择器/HS 视效调度。
 * 渲染在 conversation.input.right，锚点拿 sessionId，桥负责找官方行。
 */
function HighSpeedPanel(props) {
  return React.createElement(HighSpeedPanelInner, Object.assign({}, props, { key: props.sessionId || "" }));
}

function HighSpeedPanelInner(props) {
  var ctx = props.__ctx;
  var sessionId = typeof props.sessionId === "string" ? props.sessionId : null;

  /* 在 effect 中选举主实例；卸载后将控制权交给队列中的第一个幸存实例。 */
  var isPrimaryState = React.useState(false);
  var isPrimary = isPrimaryState[0];
  var setIsPrimary = isPrimaryState[1];
  var panelTokenRef = React.useRef(null);
  // 主实例镜像 ref：桥的 anchor 访问器用它拦非主实例（不重建桥即可生效/失效）
  var isPrimaryRef = React.useRef(false);
  isPrimaryRef.current = isPrimary;
  React.useEffect(function () {
    var token = {};
    var entry = {
      token: token,
      recheck: function () {
        if (__dtsLivePanels[0] && __dtsLivePanels[0].token === token && panelTokenRef.current !== null) {
          setIsPrimary(true);
        }
      },
    };
    panelTokenRef.current = token;
    __dtsLivePanels.push(entry);
    if (__dtsLivePanels.length === 1) setIsPrimary(true);
    return function () {
      panelTokenRef.current = null;
      for (var i = 0; i < __dtsLivePanels.length; i += 1) {
        if (__dtsLivePanels[i].token === token) { __dtsLivePanels.splice(i, 1); break; }
      }
      for (var j = 0; j < __dtsLivePanels.length; j += 1) {
        try { __dtsLivePanels[j].recheck(); } catch (error) { /* 单个失活不拖累其它 */ }
      }
    };
  }, []);

  var timers = React.useMemo(function () {
    return {
      set: function (fn, ms) { return setTimeout(fn, ms); },
      clear: function (handle) { clearTimeout(handle); },
    };
  }, []);

  // 构造访问对象不触发宿主调用；订阅与载入由提交后的 effect/subscribe 启动。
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

  var settings = useSettings();

  var levelsCacheRef = React.useRef({ key: null, levels: [] });
  // levels 按快照对象身份缓存（uSES 契约保证同一底层状态返回同一引用）：
  // levelsOf 每渲染重建数组会让 levels 身份每渲染必变，击穿下方 presentation/seatNames
  // 的 memo 与席位同步 effect 的「无关重渲染不抖」——缓存后派生链真正安定。
  var liveLevels = React.useMemo(function () { return levelsOf(state); }, [state]);
  var liveLevelKey = modelKeyOf(state);
  var levels = resolveLevels(liveLevels, liveLevelKey, levelsCacheRef.current, state.status);
  var levelCount = levels.length;

  // 生效视觉（纯配置插件）：恒为用户主题的扁平投影（无模型判定）。
  // 结构开关（sliderOn/seatThink/…）也在投影里——组件统一只读 vc。
  var hostDark = React.useSyncExternalStore(subscribeHostAppearance, hostAppearanceSnapshot, function () { return false; });
  var baseVc = effectiveVisual(settings);
  var vc = useThinkVisual(baseVc, hostDark);
  // 「菜单滑杆行该不该活」的单一谓词：menuActiveRef（桥的 active 门）、气泡时长
  // 层的启停、menuUi 渲染门三处共用（此前同条件手抄三份）。
  var menuSliderActive = vc.sliderOn === true && levelCount > 1;

  var pendingDragState = React.useState(null);
  var pendingDrag = pendingDragState[0];
  var setPendingDrag = pendingDragState[1];
  var pendingDragRef = React.useRef(null);
  pendingDragRef.current = pendingDrag;

  var effectiveId = effectiveEffortId(state);
  var committedIndex = indexOfLevel(levels, effectiveId);
  var pendingDragIndex = pendingDrag !== null && pendingDrag.modelKey === liveLevelKey
    ? indexOfLevel(levels, pendingDrag.id) : -1;
  var pendingDragLevel = pendingDragIndex >= 0 ? levels[pendingDragIndex] : null;

  var optimisticState = React.useState(null);
  var optimistic = optimisticState[0];
  var setOptimistic = optimisticState[1];
  var errorState = React.useState(null);
  var errorTextState = errorState[0];
  var setError = errorState[1];
  var busyState = React.useState(false);
  var busy = busyState[0];
  var setBusy = busyState[1];
  var composerState = React.useState(null);
  var composerHost = composerState[0];
  var setComposerHost = composerState[1];
  var hostState = React.useState(null);
  var host = hostState[0];
  var setHost = hostState[1];

  var anchorRef = React.useRef(null);
  var levelsRef = React.useRef(levels);
  var seatNamesRef = React.useRef([]);
  var bridgeRef = React.useRef(null);
  var menuActiveRef = React.useRef(true);
  levelsRef.current = levels;
  // 单档模型没有可调范围（ZCode：只出标题不出滑杆）；busy 不算「不可用」——
  // 提交中拆容器再挂回来会闪一下，禁用交互交给滑杆自己的 aria-disabled。
  menuActiveRef.current = menuSliderActive;

  /* 桥：找到官方菜单那一行，把滑杆容器挂进去 */
  React.useEffect(function () {
    if (sessionId === null || !ctx) return undefined;
    var bridge = createMenuBridge({
      doc: typeof document === "undefined" ? null : document,
      win: typeof window === "undefined" ? null : window,
      anchor: function () { return isPrimaryRef.current === true ? anchorRef.current : null; },
      active: function () { return menuActiveRef.current === true; },
      onChange: function (next) {
        if (next === null && interaction.isDragging()) cancelDragAndPending();
        setHost(next);
      },
      onComposerChange: function (next) { setComposerHost(next); },
      seatLabels: function () { return seatNamesRef.current; },
      effortLabel: function () { return t("思考档位"); },
    });
    if (bridge === null) return undefined;
    bridgeRef.current = bridge;
    bridge.start();
    bridge.setMenuTextColor(menuTextColorRef.current);
    // 桥生命周期统一重放：换会话重建后桥内 lastSeatData/lastComposerAmbience 归零，
    // 创建期从渲染期存好的 ref 补发当期数据——「桥诞生 = 自动重放」成为桥生命周期
    // 的内建行为，各下发 effect 的 deps 只跟数据本身，不再手工补 sessionId/isPrimary
    // 生命周期补偿键（升主开门场景由桥 scan 的 composer 变化重放覆盖）。
    bridge.setSeatThink(seatModelRef.current);
    bridge.setComposerAmbience(ambienceDataRef.current);
    return function () {
      bridgeRef.current = null;
      bridge.dispose();
    };
  }, [ctx, sessionId]);

  /** 档位是后到的（目录 load 完才有 efforts），MO 不一定响 → 主动重扫。
      选为主实例也要扫一次：锚点门（isPrimaryRef）刚开，桥还没找到 composer。 */
  React.useEffect(function () {
    if (bridgeRef.current !== null) bridgeRef.current.scan();
  }, [levelCount, vc.sliderOn, isPrimary]);

  var commitController = React.useMemo(function () {
    return createCommitController(access, timers, function (patch) {
      if (Object.prototype.hasOwnProperty.call(patch, "optimistic")) setOptimistic(patch.optimistic);
      if (Object.prototype.hasOwnProperty.call(patch, "error")) setError(patch.error);
      if (Object.prototype.hasOwnProperty.call(patch, "busy")) setBusy(patch.busy);
    });
  }, [access, timers]);
  React.useEffect(function () {
    commitController.start(cancelDragAndPending);
    return function () { commitController.dispose(); };
  }, [commitController]);
  var commitIndex = React.useCallback(function (index) {
    var level = levelsRef.current[index];
    if (level) commitController.send(level);
  }, [commitController]);
  React.useEffect(function () {
    commitController.acknowledge(effectiveId);
  }, [commitController, effectiveId, optimistic]);

  // 无法定位的档位沿用上次有效位置；未声明默认档时按 Off 外观展示。
  var lastSidRef = React.useRef(null);
  var lastValidIndexRef = React.useRef(-1);
  if (lastSidRef.current !== sessionId) {
    // 换会话：兜底档位不跨会话带（新目录未载入时回落档数正中，不是上个会话的档）
    lastSidRef.current = sessionId;
    lastValidIndexRef.current = -1;
  }
  if (committedIndex >= 0) lastValidIndexRef.current = committedIndex;
  var midIndex = Math.max(0, Math.floor((levelCount - 1) / 2));
  var lastIdx = lastValidIndexRef.current;
  var fallbackIndex = (lastIdx >= 0 && lastIdx < levelCount) ? lastIdx : midIndex;

  var disabledRef = React.useRef(false);
  var menuSliderRef = React.useRef(null);
  var onSliderFraction = React.useCallback(function (fraction) {
    if (bridgeRef.current !== null) bridgeRef.current.setSeatDragFraction(fraction);
  }, []);
  // 提交中只禁止交互，维持当前视觉与气泡，避免松手后短暂变暗和重启动画。
  var sliderUnavailable = levelCount < 2;
  var sliderDisabled = busy === true || state.pending != null || sliderUnavailable;
  disabledRef.current = sliderDisabled;
  var retainedLabel = state && typeof state.retainedEffort === "string" ? state.retainedEffort : "";
  var sliderVisualKey = JSON.stringify([liveLevelKey, levels.map(function (level) { return level.id; })]);
  var presentSession = React.useCallback(function (index, dragging) {
    var draft = dragging && index !== null && host !== null ? levels[index] : null;
    var result = effortPresentation(levels, effectiveId, optimistic, fallbackIndex, draft ? draft.id : null, retainedLabel);
    result.draft = draft;
    return result;
  }, [levels, effectiveId, optimistic, fallbackIndex, retainedLabel, host]);
  var surface = useThinkSurface({ visual: vc, present: presentSession,
    slider: { levels: levels, levelKey: sliderVisualKey, motion: vc.sliderMotion, rootRef: menuSliderRef,
      scopeKey: host, disabled: sliderDisabled, stopEvents: true, keyboardOnRelease: true,
      begin: beginSessionDrag, isCurrent: function (key) { return access !== null && modelKeyOf(access.getSnapshot()) === key; },
      onDraft: function (index) { var level = levelsRef.current[index]; if (level && bridgeRef.current !== null) bridgeRef.current.setDraftText(level.name); },
      onFraction: onSliderFraction,
      onCancel: function () { if (bridgeRef.current !== null) bridgeRef.current.clearDraftText(); },
      onCommit: commitSessionDrag, onKeyboardCommit: commitIndex,
    },
    effects: { sliderRef: menuSliderRef, sliderActive: host !== null && menuSliderActive, sliderKey: sliderVisualKey, sliderHost: host,
      particleActive: isPrimary === true && composerHost !== null,
      getRect: function () { return bridgeRef.current !== null ? bridgeRef.current.composerRect() : null; },
      getHost: function () { return composerHost; }, scopeKey: sessionId, getDark: readBodyDark, hostKey: composerHost },
  });
  var interaction = surface.interaction;
  var presentation = surface.presentation;
  var draftLevel = presentation.draft;
  var effectiveIndex = presentation.index;
  var display = presentation.display;
  var menuTextColorRef = React.useRef("");
  menuTextColorRef.current = surface.menuTextColor;
  React.useEffect(function () {
    if (bridgeRef.current !== null) bridgeRef.current.setMenuTextColor(menuTextColorRef.current);
  }, [vc, display]);
  var defaultLevelLabel = t("默认档位");
  var displayLabel = presentation.isDefault ? defaultLevelLabel : display.label;

  // 默认态的官方按钮文字也要能找到（中文界面显示 Default）。
  var seatNames = React.useMemo(function () {
    var names = ["Default", defaultLevelLabel, retainedLabel];
    for (var n = 0; n < levels.length; n += 1) {
      if (levels[n] && typeof levels[n].name === "string" && levels[n].name.length > 0) names.push(levels[n].name);
    }
    return names;
  }, [levels, defaultLevelLabel, retainedLabel]);
  seatNamesRef.current = seatNames;

  // 与 ZCode 一样，只在模型或档位目录切换时重建视觉层，避免跨模型补间。
  // 输入层保留焦点；气泡宽度观察随视觉层一起重新绑定。
  /* 选框视觉与预览共用模型；桥负责节点替换时重放，拖动时另下发草稿文字。 */
  var seatModel = surface.seat;
  seatModel.visible = seatModel.visible && levelCount > 0;
  seatModel.labelOverride = draftLevel ? draftLevel.name : pendingDragLevel ? pendingDragLevel.name : "";
  var seatModelRef = React.useRef(seatModel);
  seatModelRef.current = seatModel;
  React.useEffect(function () {
    if (bridgeRef.current === null) return;
    var data = seatModelRef.current;
    // 交互层可在本轮提交后取消拖动；此时不要把该轮已过期的草稿文字重新写回宿主。
    if (!interaction.isDragging() && pendingDragRef.current === null && data.labelOverride) {
      data = Object.assign({}, data, { labelOverride: "" });
    }
    bridgeRef.current.setSeatThink(data);
  // 配置或显示档位变化时重新下发，包括拖动草稿。
  }, [vc, levelCount, presentation]);

  // 保留松手后的菜单/席位文字，直到正式档位确认；失败、超时或切模型时恢复官方值。
  React.useEffect(function () {
    if (pendingDrag === null) return;
    var currentModel = modelKeyOf(state);
    var confirmed = currentModel !== null && currentModel === pendingDrag.modelKey && effectiveId === pendingDrag.id;
    var abandoned = (currentModel !== null && currentModel !== pendingDrag.modelKey) || (optimistic === null && busy !== true);
    if (!confirmed && !abandoned) return;
    pendingDragRef.current = null;
    if (bridgeRef.current !== null) {
      if (confirmed && typeof bridgeRef.current.acceptDraftText === "function") bridgeRef.current.acceptDraftText();
      else bridgeRef.current.clearDraftText();
    }
    setPendingDrag(null);
  }, [pendingDrag, state, effectiveId, optimistic, busy]);

  // CSS 变量覆盖层跟配置走（原地 textContent）
  React.useEffect(function () {
    applyThemeVars(baseVc);
  }, [baseVc]);   // 变量串由多键拼成（采样/渐变对/色彩空间/描边色）——按对象整体跟，漏键 = 保存后样式不生效

  /* HS 输入框描边 / 辉光：两个独立开关、同一套「composer 壳挂布尔 data 属性」机制
     （1040ms 过渡；摘掉即还原；桥的 setComposerAmbience 一次下发，deps 变化即重新下发）。
     卸载时的还原由 bridge.dispose 统一承担（清册遍历 composerFlagHosts 摘全部标记），
     组件层不重复兜底——桥 effect 的 cleanup 先把 bridgeRef 置 null，任何「卸载再下发」
     的兜底 effect 都必然拿不到桥。非主实例不手工 AND：桥的锚点门让 composerOf() 恒
     null、setComposerFlag 自然 no-op——主实例判定只收敛在锚点门单一机制。 */
  var ambienceData = {
    backdrop: vc.composerBorderOn === true,
    glow: vc.composerGlowOn === true,
  };
  var ambienceDataRef = React.useRef(ambienceData);
  ambienceDataRef.current = ambienceData;
  React.useEffect(function () {
    if (bridgeRef.current === null) return;
    bridgeRef.current.setComposerAmbience(ambienceDataRef.current);
    // 换会话/升主的重下发不经这里：桥 effect 创建期补发 + 桥 scan 的 composer
    // 变化重放（bridge 的 lastComposerAmbience）共同覆盖。
  }, [vc.composerBorderOn, vc.composerGlowOn]);


  /* 非「主实例」不 return null：锚点恒渲染（隐形无副作用），
     失效下沉到桥的 anchor 访问器（isPrimaryRef）——return null 在 hooks 之后
     会让 isPrimary 翻转时 hook 数量变化（Rules of Hooks 违规）。 */

  /* 会话适配：将通用滑杆的草稿和提交接入 DSH。 */
  function cancelDragAndPending() {
    interaction.cancel();
    if (pendingDragRef.current !== null) {
      pendingDragRef.current = null;
      setPendingDrag(null);
      if (bridgeRef.current !== null) bridgeRef.current.clearDraftText();
    }
  }
  function beginSessionDrag() {
    if (pendingDragRef.current !== null) {
      pendingDragRef.current = null;
      setPendingDrag(null);
      if (bridgeRef.current !== null) bridgeRef.current.clearDraftText();
    }
    return access ? modelKeyOf(access.getSnapshot()) : null;
  }
  function commitSessionDrag(index) {
    var level = !disabledRef.current ? levelsRef.current[index] : null;
    var key = access ? modelKeyOf(access.getSnapshot()) : null;
    if (level && level.id !== effectiveId && key !== null) {
      var pending = { modelKey: key, id: level.id };
      pendingDragRef.current = pending;
      setPendingDrag(pending);
    } else {
      pendingDragRef.current = null;
      setPendingDrag(null);
      if (bridgeRef.current !== null) bridgeRef.current.clearDraftText();
    }
    if (level) commitIndex(index);
  }

  var menuUi = null;
  if (host !== null && host.container && menuSliderActive) {
    menuUi = ReactDOM.createPortal(
      React.createElement("div", { className: "dts-inline", "data-dts-part": "root" },
        React.createElement(SliderControl, { rootRef: menuSliderRef, interaction: interaction, levels: levels,
          index: effectiveIndex, display: display, vc: vc, ariaLabel: t("思考档位"), label: displayLabel, disabled: sliderDisabled,
          unavailable: sliderUnavailable, visualKey: sliderVisualKey }),
        errorTextState !== null ? React.createElement("div", { className: "dts-error", "data-dts-part": "error", role: "status" }, errorTextState) : null),
      host.container,
    );
  }

  // 锚点：不可见、不占位——拿住插槽给的 sessionId，并给桥一个反查 composer 的立足点。
  return React.createElement("span", {
    ref: anchorRef,
    hidden: true,
    "data-dts-part": "anchor",
    "aria-hidden": "true",
  }, menuUi);
}

export { HighSpeedPanel };
