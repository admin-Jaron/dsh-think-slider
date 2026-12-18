    /* ════════════════════════════ 组件 ════════════════════════════ */

    /** 同一工厂中的面板选举主实例，避免同一输入框重复注入。 */
    var __dtsLivePanels = [];

    /** 气泡的 animationDuration 是一轮播放时长，不存在独立的 CSS 流速属性。
     *  气泡节点位于 .dts-slider__fill 内，translateX 的百分比基于该填充层宽度；
     *  因此总移动距离约为「实际填充宽度 × 108%」。速度倍率先生成参考距离下的播放时长，
     *  再按实际动画层宽度同比例调整时长和错峰延迟。 */
    var BUBBLE_REF_WIDTH_PX = 280;
    function useBubbleDistanceDuration(ref, active, visualKey) {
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
      }, [ref, active, visualKey]);
    }

    /** 设置快照订阅（模块级函数：引用恒稳定，uSES 的 subscribe 契约天然满足）。 */
    function subscribeSettings(listener) {
      if (typeof window === "undefined" || typeof window.addEventListener !== "function") return function () {};
      function onStorage(event) {
        if (event.key !== null && event.key !== SETTINGS_KEY) return;
        try { if (event.storageArea && event.storageArea !== localStorage) return; } catch (error) { return; }
        listener();
      }
      window.addEventListener(SETTINGS_EVENT, listener);
      window.addEventListener("storage", onStorage);
      return function () {
        window.removeEventListener(SETTINGS_EVENT, listener);
        window.removeEventListener("storage", onStorage);
      };
    }

    /** 设置快照订阅（localStorage + CustomEvent 的读侧）。与目录快照同走
     *  useSyncExternalStore（同一类外部状态一种范式）：settingsCache 保证同一份
     *  设置恒返回同一引用（getSnapshot 契约天然满足），写入即广播换引用 → 重渲染。 */
    function useSettings() {
      return React.useSyncExternalStore(subscribeSettings, readSettings, readSettings);
    }

    /** 漂浮粒子的统一启停（会话与详情页预览共用）：开关变化或 restartKey 变化
     *  即停旧挂新；减动态效不启动。restartKey = 调用方的作用域键（会话传 sessionId、
     *  预览传常量）、宿主节点 + 调色板内容指纹——「什么输入影响 sprite 重烘（调色换色是一次性的）」
     *  是启停机制的内生依赖，在 hook 内部派生，调用者不替机制记钥匙；明暗切换走
     *  getDark（80-particles 的 resize 每帧轮询、无重启换色），不进钥匙。
     *  deps 变化时 React 先跑上次 cleanup 再跑新 body——停旧/挂新/卸载拆全由 effect
     *  的 cleanup 语义承担。getRect/getHost/palette/getDark 只在 effect 真跑时才被读取。 */
    function useFloatingParticles(enabled, getRect, getHost, palette, scopeKey, getDark, hostKey) {
      var paletteKey = palette.light.color + "\u0000" + palette.dark.color;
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
            stop = playFloatingParticles(document, window, getRect, getHost(), palette, getDark);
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

    /** 读取宿主 body 的暗色标记，供会话配色和粒子使用。 */
    function readBodyDark(doc) {
      try {
        var body = doc && doc.body ? doc.body : (typeof document !== "undefined" ? document.body : null);
        return body ? body.getAttribute(HOST_DARK_ATTR) !== null : false;
      } catch (error) { return false; }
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

    function subscribeHostAppearance(listener) {
      if (typeof document === "undefined" || !document.body || typeof MutationObserver === "undefined") return function () {};
      var observer = new MutationObserver(listener);
      observer.observe(document.body, { attributes: true, attributeFilter: [HOST_DARK_ATTR] });
      return function () { observer.disconnect(); };
    }
    function hostAppearanceSnapshot() { return readBodyDark(); }

    /**
     * 会话主组件：不可见锚点 + 菜单滑杆（portal 进官方行）+ 模型选框/HS 视效调度。
     * 渲染在 conversation.input.right，锚点拿 sessionId，桥负责找官方行。
     */
    function HighSpeedPanel(props) {
      return React.createElement(HighSpeedPanelInner, Object.assign({}, props, { key: props.sessionId || "" }));
    }

    function HighSpeedPanelInner(props) {
      var ctx = props.__ctx;
      var sessionId = typeof props.sessionId === "string" ? props.sessionId : null;

      /* 主实例选举：必须在 effect 期做，不能用 render 期 ++ 计数——
         DSH 切会话是「新面板 render 先于旧面板 cleanup」：render 抢序号时旧实例
         还没释放，新面板被判非主 → 锚点 span 不渲染 → composerOf 永远 null →
         竖条/换色/氛围/粒子在切换后的会话全部消失（cleanup 后也没有重选，永远输）。
         effect 选举时序天然正确（同一提交里 cleanup 先跑）；万一出现重叠挂载，
         cleanup 末尾会叫幸存者重选。 */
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
            if (__dtsLivePanels.length === 1 && __dtsLivePanels[0].token === token && panelTokenRef.current !== null) {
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
      var motionReduced = useReducedMotion();
      var vc = React.useMemo(function () {
        return Object.assign(visualForAppearance(baseVc, hostDark), { motionReduced: motionReduced });
      }, [baseVc, hostDark, motionReduced]);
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
          onChange: function (next) { setHost(next); },
          onComposerChange: function (next) { setComposerHost(next); },
          seatLabels: function () { return seatNamesRef.current; },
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
        commitController.start(cancelDragOnModelSwitch);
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

      var hoveredStopState = React.useState(-1);
      var hoveredStop = hoveredStopState[0];
      var setHoveredStop = hoveredStopState[1];
      var dragIndexState = React.useState(null);
      var dragIndex = dragIndexState[0];
      var setDragIndex = dragIndexState[1];
      var draggingRef = React.useRef(false);
      var dragIndexRef = React.useRef(null);
      var dragPointerRef = React.useRef(null);
      var dragModelRef = React.useRef(null);
      var dragTargetRef = React.useRef(null);
      var dragFallbackRef = React.useRef(null);
      var disabledRef = React.useRef(false);
      // 提交中只禁止交互，维持当前视觉与气泡，避免松手后短暂变暗和重启动画。
      var sliderUnavailable = levelCount < 2;
      var sliderDisabled = busy === true || state.pending != null || sliderUnavailable;
      disabledRef.current = sliderDisabled;

      // 拖动草稿 = 最高优先级显示意图，经 effortPresentation 统一收口：
      // 圆钮/填充/席位能量条与颜色/无障碍读数全读 presentation，不各自分支。
      var draftLevel = draggingRef.current === true && dragIndex !== null && host !== null ? levels[dragIndex] : null;
      var retainedLabel = state && typeof state.retainedEffort === "string" ? state.retainedEffort : "";
      var presentation = React.useMemo(
        function () { return effortPresentation(levels, effectiveId, optimistic, fallbackIndex, draftLevel ? draftLevel.id : null, retainedLabel); },
        [levels, effectiveId, optimistic, fallbackIndex, draftLevel, retainedLabel],
      );
      var effectiveIndex = presentation.index;
      var display = presentation.display;
      var menuTextColorRef = React.useRef("");
      menuTextColorRef.current = menuEffortTextColor(vc, display);
      React.useEffect(function () {
        if (bridgeRef.current !== null) bridgeRef.current.setMenuTextColor(menuTextColorRef.current);
      }, [vc, display]);
      // 能量条语义（ZCode）：只数思考档；滑杆几何在 sliderVisualNodes 里算。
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

      var menuSliderRef = React.useRef(null);
      // 与 ZCode 一样，只在模型或档位目录切换时重建视觉层，避免跨模型补间。
      // 输入层保留焦点；气泡宽度观察随视觉层一起重新绑定。
      var sliderVisualKey = JSON.stringify([liveLevelKey, levels.map(function (level) { return level.id; })]);
      useBubbleDistanceDuration(menuSliderRef, host !== null && menuSliderActive, sliderVisualKey);
      /* 选框视觉与预览共用模型；桥负责节点替换时重放，拖动时另下发草稿文字。 */
      var seatModel = seatVisualModel(vc, display);
      seatModel.visible = seatModel.visible && levelCount > 0;
      seatModel.labelOverride = draftLevel ? draftLevel.name : pendingDragLevel ? pendingDragLevel.name : "";
      var seatModelRef = React.useRef(seatModel);
      seatModelRef.current = seatModel;
      React.useEffect(function () {
        if (bridgeRef.current === null) return;
        bridgeRef.current.setSeatThink(seatModelRef.current);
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
        // 变化重放（70-bridge 的 lastComposerAmbience）共同覆盖。
      }, [vc.composerBorderOn, vc.composerGlowOn]);


      /* 漂浮粒子：HS 开着就常驻（ZCode stable 相位），关掉即淡出拆除。
         换会话 = 粒子层宿主（composer 卡片）换了；调色板烘进 sprite 是一次性的——
         重烘指纹由 useFloatingParticles 从色板内容自派生（机制内生依赖），
         明暗切换由 getDark 的帧轮询无重启跟随；宿主变化触发迁移。 */
      var particlePalette = React.useMemo(function () { return particlePaletteFrom(vc); }, [vc]);
      useFloatingParticles(
        vc.composerParticlesOn === true && isPrimary === true && composerHost !== null,
        function () { return bridgeRef.current !== null ? bridgeRef.current.composerRect() : null; },
        function () { return composerHost; },
        particlePalette,
        sessionId,
        readBodyDark,
        composerHost,
      );

      /* 非「主实例」不 return null：锚点恒渲染（隐形无副作用），
         失效下沉到桥的 anchor 访问器（isPrimaryRef）——return null 在 hooks 之后
         会让 isPrimary 翻转时 hook 数量变化（Rules of Hooks 违规）。 */

      /* ── 菜单滑杆（portal 进官方行；拖拽由插件自己接管指针）── */
      function matchesDragPointer(event) {
        return dragPointerRef.current === null || event.pointerId === undefined || event.pointerId === dragPointerRef.current;
      }
      function removeDragFallback() {
        if (dragFallbackRef.current !== null) {
          dragFallbackRef.current();
          dragFallbackRef.current = null;
        }
      }
      function clearDragResources() {
        var target = dragTargetRef.current;
        var pointerId = dragPointerRef.current;
        draggingRef.current = false;
        dragIndexRef.current = null;
        dragPointerRef.current = null;
        dragModelRef.current = null;
        dragTargetRef.current = null;
        removeDragFallback();
        if (target && target.releasePointerCapture && pointerId !== null) {
          try { target.releasePointerCapture(pointerId); } catch (error) { /* 捕获可能已丢失 */ }
        }
      }
      function cancelDragOnModelSwitch() {
        if (draggingRef.current) {
          if (bridgeRef.current !== null) bridgeRef.current.clearDraftText();
          clearDragResources();
          setDragIndex(null);
          setHoveredStop(-1);
        }
        if (pendingDragRef.current !== null) {
          pendingDragRef.current = null;
          setPendingDrag(null);
          if (bridgeRef.current !== null) bridgeRef.current.clearDraftText();
        }
      }
      function dragModelStillCurrent() {
        var currentKey = access ? modelKeyOf(access.getSnapshot()) : null;
        return currentKey !== null && currentKey === dragModelRef.current;
      }
      /** 拖动 move 的统一守卫链（React 事件与窗口兜底两条路径共用）：模型没换才落点，
       *  换了即取消；stop = 是否拦官方菜单行的事件传播（窗口兜底不拦）。 */
      function dragMove(event, stop) {
        if (!dragModelStillCurrent()) { cancelDragOnModelSwitch(); return; }
        if (stop && typeof event.stopPropagation === "function") event.stopPropagation();
        updateDragPosition(event);
      }
      // 容器消失或组件卸载时撤掉窗口监听；不提交未完成的拖动。
      React.useEffect(function () {
        return function () { clearDragResources(); };
      }, [host]);

      function updateDragPosition(event) {
        var target = dragTargetRef.current;
        if (!target || typeof event.clientX !== "number") return;
        var index = indexFromClientX(target.getBoundingClientRect(), event.clientX, levelsRef.current.length);
        if (index < 0) return;
        // 档位没变就不做任何事：高采样指针下两次跨档之间的行程占绝大多数，
        // 跳过它就跳过了行扫描/席位写入/重渲染整条链。
        if (index === dragIndexRef.current) return;
        dragIndexRef.current = index;
        var level = levelsRef.current[index];
        if (level && bridgeRef.current !== null) bridgeRef.current.setDraftText(level.name);
        setDragIndex(index);
      }
      function finishDrag(event, commit) {
        if (!draggingRef.current || !matchesDragPointer(event)) return;
        if (!dragModelStillCurrent()) { cancelDragOnModelSwitch(); return; }
        if (typeof event.stopPropagation === "function") event.stopPropagation();
        if (commit) updateDragPosition(event);
        var index = dragIndexRef.current;
        var level = commit && !disabledRef.current && index !== null && index >= 0 ? levelsRef.current[index] : null;
        if (level && level.id !== effectiveId) {
          var pending = { modelKey: dragModelRef.current, id: level.id };
          pendingDragRef.current = pending;
          setPendingDrag(pending);
        } else {
          pendingDragRef.current = null;
          setPendingDrag(null);
          if (bridgeRef.current !== null) bridgeRef.current.clearDraftText();
        }
        clearDragResources();
        setDragIndex(null);
        setHoveredStop(-1);
        if (level) commitIndex(index);
      }
      function installDragFallback() {
        if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;
        var move = function (event) {
          if (draggingRef.current && matchesDragPointer(event)) dragMove(event);
        };
        var up = function (event) { finishDrag(event, true); };
        var cancel = function (event) { finishDrag(event, false); };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", cancel);
        dragFallbackRef.current = function () {
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
          window.removeEventListener("pointercancel", cancel);
        };
      }

      var menuUi = null;
      if (host !== null && host.container && menuSliderActive) {
        var handlePointerDown = function (event) {
          event.stopPropagation();
          // preventDefault：拦掉官方菜单行对 pointerdown 的默认处理，否则原生拖拽起不来
          event.preventDefault();
          if (sliderDisabled || draggingRef.current || (typeof event.button === "number" && event.button !== 0)) return;
          if (pendingDragRef.current !== null) {
            pendingDragRef.current = null;
            setPendingDrag(null);
            if (bridgeRef.current !== null) bridgeRef.current.clearDraftText();
          }
          var dragModel = access ? modelKeyOf(access.getSnapshot()) : null;
          if (dragModel === null) return;
          dragModelRef.current = dragModel;
          draggingRef.current = true;
          dragPointerRef.current = event.pointerId === undefined ? null : event.pointerId;
          dragTargetRef.current = event.currentTarget;
          updateDragPosition(event);
          var captured = false;
          if (event.currentTarget.setPointerCapture && event.pointerId !== undefined) {
            try { event.currentTarget.setPointerCapture(event.pointerId); captured = true; } catch (error) { /* 使用窗口监听 */ }
          }
          if (!captured) installDragFallback();
        };
        var handlePointerMove = function (event) {
          if (draggingRef.current === true) {
            if (!matchesDragPointer(event)) return;
            dragMove(event, true);
            return;
          }
          var rect = event.currentTarget.getBoundingClientRect();
          var next = sliderDisabled ? -1 : hoveredStopIndex(rect, event.clientX, event.pointerType, levelCount);
          if (next !== hoveredStop) setHoveredStop(next);
        };
        menuUi = ReactDOM.createPortal(
          React.createElement(
            "div",
            { className: "dts-inline", "data-dts-part": "root" },
            React.createElement(
              "div",
              { className: "dts-slider", "data-dts-part": "slider", "data-disabled": sliderUnavailable ? "true" : "false", "data-dragging": draggingRef.current === true ? "true" : "false", ref: menuSliderRef },
              sliderVisualNodes({
                visualKey: sliderVisualKey,
                levels: levels,
                index: effectiveIndex,
                display: display,
                disabled: sliderUnavailable,
                vc: vc,
                hoveredIndex: hoveredStop,
              }),
              React.createElement("input", {
                type: "range",
                role: "slider",
                className: "dts-range",
                "data-dts-part": "range",
                min: 0,
                max: Math.max(0, levelCount - 1),
                step: 1,
                value: Math.max(0, effectiveIndex),
                "aria-disabled": sliderDisabled ? "true" : undefined,
                "aria-label": t("思考档位"),
                "aria-valuetext": displayLabel,
                onPointerDown: handlePointerDown,
                onPointerMove: handlePointerMove,
                onPointerUp: function (event) { finishDrag(event, true); },
                onPointerCancel: function (event) { finishDrag(event, false); },
                onLostPointerCapture: function (event) { finishDrag(event, false); },
                onPointerLeave: function () { setHoveredStop(-1); },
                onClick: function (event) { event.stopPropagation(); },
                onDoubleClick: function (event) { event.stopPropagation(); },
                onKeyDown: function (event) {
                  event.stopPropagation();
                  if (sliderDisabled && !["Tab", "Escape"].includes(event.key)) event.preventDefault();
                },
                onKeyUp: function (event) {
                  if (!sliderDisabled && ["Home", "End", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown"].indexOf(event.key) >= 0) {
                    commitIndex(Number(event.currentTarget.value));
                  }
                },
                onChange: function (event) {
                  // 指针路径已被 preventDefault 拦掉，这里只剩键盘：逐格立即提交
                  if (!sliderDisabled && draggingRef.current !== true) commitIndex(Number(event.currentTarget.value));
                },
              }),
            ),
            errorTextState !== null
              ? React.createElement("div", { className: "dts-error", "data-dts-part": "error", role: "status" }, errorTextState)
              : null,
          ),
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

