import * as React from "react";
import * as ReactDOM from "react-dom";
import { readBodyDark } from "./prologue.js";
import { t } from "./i18n.js";
import { modelKeyOf, effectiveEffortId, indexOfLevel } from "./model-data.js";
import { effortPresentation, applyThemeVars } from "./algorithms.js";
import { useThinkSurface } from "./think-runtime.js";
import { SliderControl } from "./slider-control.js";
import { usePrimaryPanel, useDirectorySnapshot, useResolvedLevels, useSessionVisual, useFallbackIndex,
  useMenuBridge, useBridgePush, useLevelCommit, useDragSession, usePendingDragResolve } from "./session-hooks.js";

/* ════════════════════════════ 组件 ════════════════════════════ */

/**
 * 会话主组件：不可见锚点 + 菜单滑杆（portal 进官方行）+ 模型选择器/HS 视效调度。
 * 渲染在 conversation.input.right，锚点拿 sessionId，桥负责找官方行。
 */
function HighSpeedPanel(props) {
  return React.createElement(HighSpeedPanelInner, Object.assign({}, props, { key: props.sessionId || "" }));
}

/** 编排：外部系统各接一层 hook（session-hooks），这里只做连线与渲染。hook 顺序即 effect 顺序。 */
function HighSpeedPanelInner(props) {
  var ctx = props.__ctx;
  var sessionId = typeof props.sessionId === "string" ? props.sessionId : null;

  var primary = usePrimaryPanel();
  var directory = useDirectorySnapshot(ctx, sessionId);
  var access = directory.access, state = directory.state;
  var resolved = useResolvedLevels(state);
  var levels = resolved.levels, levelCount = resolved.levelCount, liveLevelKey = resolved.liveLevelKey;
  var visual = useSessionVisual();
  var baseVc = visual.baseVc, vc = visual.vc;
  // 「菜单滑杆行该不该活」的单一谓词：桥的 active 门、气泡时长层的启停、menuUi 渲染门三处共用。
  var menuSliderActive = vc.sliderOn === true && levelCount > 1;

  /* 渲染期写 ref、effect 期读取：桥与各下发 effect 只认这些 ref，deps 不带会话/升主键。 */
  var anchorRef = React.useRef(null);
  var levelsRef = React.useRef(levels);
  var menuActiveRef = React.useRef(true);
  var seatNamesRef = React.useRef([]);
  var menuTextColorRef = React.useRef("");
  var seatModelRef = React.useRef(null);
  var ambienceDataRef = React.useRef({ backdrop: false, glow: false });
  var disabledRef = React.useRef(false);
  // 拖动处理器与 surface 在下方才创建：桥回调和提交控制器经 handlersRef/cancelRef 取用，拖动会话经 interactionRef 取消滑杆交互
  var handlersRef = React.useRef(null);
  var cancelRef = React.useRef(function () {});
  var interactionRef = React.useRef(null);
  levelsRef.current = levels;
  // 单档模型没有可调范围（ZCode：只出标题不出滑杆）；busy 不算「不可用」——
  // 提交中拆容器再挂回来会闪一下，禁用交互交给滑杆自己的 aria-disabled。
  menuActiveRef.current = menuSliderActive;

  var effectiveId = effectiveEffortId(state);
  var bridge = useMenuBridge({ ctx: ctx, sessionId: sessionId, panelRef: primary.panelRef, anchorRef: anchorRef, menuActiveRef: menuActiveRef,
    handlers: handlersRef, seatNamesRef: seatNamesRef, menuTextColorRef: menuTextColorRef, seatModelRef: seatModelRef, ambienceDataRef: ambienceDataRef,
    levelCount: levelCount, vc: vc, isPrimary: primary.isPrimary });
  var bridgeRef = bridge.bridgeRef, host = bridge.host, composerHost = bridge.composerHost;

  var committed = useLevelCommit({ access: access, timers: directory.timers, levelsRef: levelsRef, effectiveId: effectiveId, cancelRef: cancelRef });
  var drag = useDragSession({ access: access, levels: levels, levelsRef: levelsRef, liveLevelKey: liveLevelKey, effectiveId: effectiveId,
    disabledRef: disabledRef, bridgeRef: bridgeRef, interactionRef: interactionRef, commitIndex: committed.commitIndex });
  cancelRef.current = drag.cancelDragAndPending;
  var fallbackIndex = useFallbackIndex(sessionId, indexOfLevel(levels, effectiveId), levelCount);

  // 提交中只禁止交互，维持当前视觉与气泡，避免松手后短暂变暗和重启动画。
  var menuSliderRef = React.useRef(null);
  var sliderUnavailable = levelCount < 2;
  var sliderDisabled = committed.busy === true || state.pending != null || sliderUnavailable;
  disabledRef.current = sliderDisabled;
  var retainedLabel = state && typeof state.retainedEffort === "string" ? state.retainedEffort : "";
  // 与 ZCode 一样，只在模型或档位目录切换时重建视觉层，避免跨模型补间；输入层保留焦点，气泡宽度观察随之重新绑定。
  var sliderVisualKey = JSON.stringify([liveLevelKey, levels.map(function (level) { return level.id; })]);
  var presentSession = React.useCallback(function (index, dragging) {
    var draft = dragging && index !== null && host !== null ? levels[index] : null;
    var result = effortPresentation(levels, effectiveId, committed.optimistic, fallbackIndex, draft ? draft.id : null, retainedLabel);
    result.draft = draft;
    return result;
  }, [levels, effectiveId, committed.optimistic, fallbackIndex, retainedLabel, host]);
  /* 会话适配：将通用滑杆的草稿和提交接入 DSH。 */
  var surface = useThinkSurface({ visual: vc, present: presentSession,
    slider: { levels: levels, levelKey: sliderVisualKey, motion: vc.sliderMotion, rootRef: menuSliderRef,
      scopeKey: host, disabled: sliderDisabled, stopEvents: true, keyboardOnRelease: true,
      begin: drag.beginSessionDrag, isCurrent: function (key) { return access !== null && modelKeyOf(access.getSnapshot()) === key; },
      onDraft: function (index) { var level = levelsRef.current[index]; if (level && bridgeRef.current !== null) bridgeRef.current.setDraftText(level.name); },
      onFraction: function (fraction) { if (bridgeRef.current !== null) bridgeRef.current.setSeatDragFraction(fraction); },
      onCancel: function () { if (bridgeRef.current !== null) bridgeRef.current.clearDraftText(); },
      onCommit: drag.commitSessionDrag, onKeyboardCommit: committed.commitIndex,
    },
    effects: { sliderRef: menuSliderRef, sliderActive: host !== null && menuSliderActive, sliderKey: sliderVisualKey, sliderHost: host,
      particleActive: primary.isPrimary === true && composerHost !== null,
      getRect: function () { return bridgeRef.current !== null ? bridgeRef.current.composerRect() : null; },
      getHost: function () { return composerHost; }, scopeKey: sessionId, getDark: readBodyDark, hostKey: composerHost },
  });
  var interaction = surface.interaction;
  var presentation = surface.presentation;
  var display = presentation.display;
  interactionRef.current = interaction;
  handlersRef.current = { isDragging: interaction.isDragging, cancelDragAndPending: drag.cancelDragAndPending };

  menuTextColorRef.current = surface.menuTextColor;
  useBridgePush(bridgeRef, [vc, display], function (bridge) { bridge.setMenuTextColor(menuTextColorRef.current); });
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

  /* 选框视觉与预览共用模型；桥负责节点替换时重放，拖动时另下发草稿文字。 */
  var seatModel = surface.seat;
  seatModel.visible = seatModel.visible && levelCount > 0;
  seatModel.labelOverride = presentation.draft ? presentation.draft.name : drag.pendingDragLevel ? drag.pendingDragLevel.name : "";
  seatModelRef.current = seatModel;
  useBridgePush(bridgeRef, [vc, levelCount, presentation], function (bridge) {
    var data = seatModelRef.current;
    // 交互层可在本轮提交后取消拖动；此时不要把该轮已过期的草稿文字重新写回宿主。
    if (!interaction.isDragging() && drag.pendingDragRef.current === null && data.labelOverride) {
      data = Object.assign({}, data, { labelOverride: "" });
    }
    bridge.setSeatThink(data);
  });
  usePendingDragResolve({ pendingDrag: drag.pendingDrag, pendingDragRef: drag.pendingDragRef, setPendingDrag: drag.setPendingDrag, bridgeRef: bridgeRef,
    state: state, effectiveId: effectiveId, optimistic: committed.optimistic, busy: committed.busy });

  // CSS 变量覆盖层跟配置走（原地 textContent）
  React.useEffect(function () {
    applyThemeVars(baseVc);
  }, [baseVc]);   // 变量串由多键拼成（采样/渐变对/色彩空间/描边色）——按对象整体跟，漏键 = 保存后样式不生效

  /* 输入框描边和辉光分别下发；桥负责节点替换和卸载时的清理。 */
  ambienceDataRef.current = { backdrop: vc.composerBorderOn === true, glow: vc.composerGlowOn === true };
  useBridgePush(bridgeRef, [vc.composerBorderOn, vc.composerGlowOn], function (bridge) {
    bridge.setComposerAmbience(ambienceDataRef.current);
    // 换会话/升主的重下发不经这里：桥 effect 创建期补发 + 桥 scan 的 composer
    // 变化重放（bridge 的 lastComposerAmbience）共同覆盖。
  });

  var menuUi = null;
  if (host !== null && host.container && menuSliderActive) {
    menuUi = ReactDOM.createPortal(
      React.createElement("div", { className: "dts-inline", "data-dts-part": "root" },
        React.createElement(SliderControl, { rootRef: menuSliderRef, interaction: interaction, levels: levels,
          index: presentation.index, display: display, vc: vc, ariaLabel: t("思考档位"), label: displayLabel, disabled: sliderDisabled,
          unavailable: sliderUnavailable, visualKey: sliderVisualKey }),
        committed.errorText !== null ? React.createElement("div", { className: "dts-error", "data-dts-part": "error", role: "status" }, committed.errorText) : null),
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
