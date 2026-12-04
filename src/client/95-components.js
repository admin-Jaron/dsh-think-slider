    /* ════════════════════════════ 组件 ════════════════════════════ */

    /** 唯一实例守卫：插件可能被加载两份，两份 UI 会互相打架；同一时刻只允许一份渲染。 */
    var __dtsLivePanels = [];

    /** 设置变更订阅（localStorage + CustomEvent 的读侧）。 */
    /** 气泡流速按轨道宽度归一（px/s 恒定）：预览舞台比会话菜单行宽，同一时长在宽轨道上
     *  视觉更快——按实测宽度缩放时长（参考宽 280px ≈ 会话菜单滑杆自然宽），两侧观感一致。 */
    var BUBBLE_NORM_REF_WIDTH = 280;
    function useBubbleSpeedNorm(ref) {
      React.useEffect(function () {
        var root = ref.current;
        if (!root || typeof root.style === "undefined" || typeof ResizeObserver === "undefined") return undefined;
        var apply = function () {
          var w = root.getBoundingClientRect().width;
          if (w > 0) root.style.setProperty("--dts-bubble-norm", String(Math.max(0.4, Math.min(3, w / BUBBLE_NORM_REF_WIDTH))));
        };
        apply();
        var ro = new ResizeObserver(apply);
        ro.observe(root);
        return function () { ro.disconnect(); };
      }, [ref]);
    }

    function useSettingsTick() {
      var tickState = React.useState(0);
      var setTick = tickState[1];
      React.useEffect(function () {
        if (typeof window === "undefined" || typeof window.addEventListener !== "function") return undefined;
        var bump = function () { setTick(function (n) { return n + 1; }); };
        window.addEventListener(SETTINGS_EVENT, bump);
        return function () { window.removeEventListener(SETTINGS_EVENT, bump); };
      }, []);
      return tickState[0];
    }

    function errorTextOf(error) {
      if (error && typeof error.message === "string" && error.message.length > 0) return error.message;
      if (typeof error === "string" && error.length > 0) return error;
      return t("档位切换失败");
    }

    /**
     * 会话主组件：不可见锚点 + 菜单滑杆（portal 进官方行）+ 模型选框/HS 视效调度。
     * 渲染在 conversation.input.right，锚点拿 sessionId，桥负责找官方行。
     */
    function HighSpeedPanel(props) {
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

      /* 目录访问必须跟着会话走：DSH 切会话是原地换 sessionId（组件不重挂），
         useState 初始化器只跑一次 → 旧目录被钉死 → 读到上个会话的档位、还会写串会话。
         按 sessionId 建档：换会话即弃旧（dispose）建新。 */
      var accessHolderRef = React.useRef({ sid: null, access: null });
      var access = null;
      if (ctx !== null && sessionId !== null) {
        if (accessHolderRef.current.sid !== sessionId || accessHolderRef.current.access === null) {
          if (accessHolderRef.current.access !== null) {
            try { accessHolderRef.current.access.dispose(); } catch (error) { /* 旧目录退订失败不挡新路 */ }
          }
          accessHolderRef.current = { sid: sessionId, access: createDirectoryAccess(ctx, sessionId, timers) };
        }
        access = accessHolderRef.current.access;
      }
      React.useEffect(function () {
        return function () {
          var held = accessHolderRef.current;
          if (held.access !== null) {
            try { held.access.dispose(); } catch (error) { /* 忽略 */ }
          }
          accessHolderRef.current = { sid: null, access: null };
        };
      }, []);

      var subscribe = React.useCallback(
        function (listener) { return access === null ? function () {} : access.subscribe(listener); },
        [access],
      );
      var getSnapshot = React.useCallback(
        function () { return access === null ? EMPTY_SNAPSHOT : access.getSnapshot(); },
        [access],
      );
      var state = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

      var settingsTick = useSettingsTick();
      var settings = readSettings();

      var levelsCacheRef = React.useRef({ key: null, levels: [] });
      var liveLevels = levelsOf(state);
      var liveLevelKey = (state && state.current && typeof state.current.provider === "string" && typeof state.current.model === "string")
        ? state.current.provider + "\u0000" + state.current.model
        : null;
      var levels = resolveLevels(liveLevels, liveLevelKey, levelsCacheRef.current);
      var levelCount = levels.length;
      var model = modelOf(state);
      var modelName = model ? (typeof model.name === "string" && model.name ? model.name : (model.id || "")) : "";

      // 生效视觉（纯配置插件）：恒为用户主题的扁平投影（无模型判定）。
      // 结构开关（sliderOn/seatThink/…）也在投影里——组件统一只读 vc。
      var vc = effectiveVisual(settings);
      var gradientThreshold = vc.sliderGradientThreshold;
      var meterPair = meterPairOf(vc);

      var effectiveId = effectiveEffortId(state);
      var committedIndex = indexOfLevel(levels, effectiveId);

      var optimisticState = React.useState(null);
      var optimistic = optimisticState[0];
      var setOptimistic = optimisticState[1];
      var errorState = React.useState(null);
      var errorTextState = errorState[0];
      var setError = errorState[1];
      var busyState = React.useState(false);
      var busy = busyState[0];
      var setBusy = busyState[1];
      var hostState = React.useState(null);
      var host = hostState[0];
      var setHost = hostState[1];

      var anchorRef = React.useRef(null);
      var commitRef = React.useRef({ inFlight: false, queued: null });
      var levelCountRef = React.useRef(0);
      var levelsRef = React.useRef(levels);
      var seatNamesRef = React.useRef([]);
      var bridgeRef = React.useRef(null);
      var menuActiveRef = React.useRef(true);
      levelCountRef.current = levelCount;
      levelsRef.current = levels;
      // 单档模型没有可调范围（ZCode：只出标题不出滑杆）；busy 不算「不可用」——
      // 提交中拆容器再挂回来会闪一下，禁用交互交给滑杆自己的 aria-disabled。
      menuActiveRef.current = levelCount > 1 && vc.sliderOn === true;

      /* 桥：找到官方菜单那一行，把滑杆容器挂进去 */
      React.useEffect(function () {
        if (sessionId === null || !ctx) return undefined;
        var bridge = createMenuBridge({
          doc: typeof document === "undefined" ? null : document,
          win: typeof window === "undefined" ? null : window,
          anchor: function () { return isPrimaryRef.current === true ? anchorRef.current : null; },
          active: function () { return menuActiveRef.current === true; },
          onChange: function (next) { setHost(next); },
          seatLabels: function () { return seatNamesRef.current; },
        });
        if (bridge === null) return undefined;
        bridgeRef.current = bridge;
        bridge.start();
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

      /* 提交管道（离散档位：立即提交，单飞 + 排队最新值）。 */
      var send = React.useCallback(function (levelId) {
        if (access === null) return;
        var snapshot = access.getSnapshot();
        var current = snapshot && snapshot.current;
        if (!current || typeof current.provider !== "string" || typeof current.model !== "string") {
          setError(t("模型目录尚未就绪，无法写入档位"));
          return;
        }
        if (effectiveEffortId(snapshot) === levelId) return;
        var directory = access.directory();
        if (directory === null || typeof directory.select !== "function") {
          setError(t("模型目录不可用，档位未写入"));
          return;
        }
        var pending = commitRef.current;
        pending.inFlight = true;
        setOptimistic({ id: levelId });
        setError(null);
        setBusy(true);
        var result;
        try {
          result = directory.select({
            provider: current.provider,
            model: current.model,
            reasoningEffort: levelId,
          });
        } catch (error) {
          result = Promise.reject(error);
        }
        Promise.resolve(result).then(
          function (outcome) {
            if (outcome && outcome.ok === false) {
              setOptimistic(null);
              setError(errorTextOf(outcome.error));
            }
          },
          function (error) {
            setOptimistic(null);
            setError(errorTextOf(error));
          },
        ).then(function () {
          pending.inFlight = false;
          setBusy(false);
          var queued = pending.queued;
          pending.queued = null;
          if (queued !== null && queued !== levelId) send(queued);
        });
      }, [access]);

      var commitIndex = React.useCallback(function (index) {
        var list = levelsRef.current;
        var level = list[index];
        if (!level) return;
        var pending = commitRef.current;
        if (pending.inFlight) { pending.queued = level.id; return; }
        send(level.id);
      }, [send]);

      /** 宿主追上乐观值 → 撤掉乐观态。 */
      React.useEffect(function () {
        if (optimistic !== null && effectiveId === optimistic.id) {
          setOptimistic(null);
        }
      }, [effectiveId, optimistic]);

      /** 超时兜底：宿主迟迟不回报就回滚并说明（deps=[optimistic]：回调只看当前这份乐观值）。 */
      React.useEffect(function () {
        if (optimistic === null) return undefined;
        var handle = setTimeout(function () {
          setOptimistic(null);
          setError(t("档位切换超时，宿主未回报结果（已回滚显示）"));
        }, COMMIT_DEADLINE_MS);
        return function () { clearTimeout(handle); };
      }, [optimistic]);

      // 兜底优先级：最近一次有效档位 → 档位数正中。绝不默认 0（0 = 关闭档，像显示错档）。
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
      var effectiveIndex = committedIndex >= 0 ? committedIndex : fallbackIndex;
      if (optimistic !== null) {
        var optimisticIndex = indexOfLevel(levels, optimistic.id);
        if (optimisticIndex >= 0) effectiveIndex = optimisticIndex;
      }

      var display = thoughtDisplay(levels, levelCount > 0 ? levels[Math.max(0, Math.min(levelCount - 1, effectiveIndex))].id : null);
      // 能量条语义（ZCode）：只数思考档；滑杆几何在 sliderVisualNodes 里算。
      var displayLabel = display.label;
      var meterPct = display.meterPct;

      var seatNames = [];
      for (var n = 0; n < levels.length; n += 1) {
        if (levels[n] && typeof levels[n].name === "string" && levels[n].name.length > 0) seatNames.push(levels[n].name);
      }
      seatNamesRef.current = seatNames;

      var menuSliderRef = React.useRef(null);
      useBubbleSpeedNorm(menuSliderRef);   // 会话滑杆气泡流速按轨道宽归一（预览同款 → 观感一致）
      /* 模型选框 Think 样式（能量竖条 + 文字换色/HS 描边）：
         桥负责建/更新（官方重渲染换节点时由 scan 重建）。
         color = 竖条背景（MAX 是渐变串，只能进 background）；
         textColor = 滑杆渐变采样实色，给档位名文字（HS/非 HS 都生效）。 */
      React.useEffect(function () {
        var seatFraction = display.fraction;
        // 能量竖条（seatThink）/档位名文字换色（seatTextColor）/选框描边（seatBorderOn → glow）
        // 三者互相独立：竖条关了文字照常、文字关了竖条照常、都关了描边也照常挂。
        // 选框三件事互相独立：能量竖条 / 文字换色 / 描边+辉光（辉光色由选框描边色派生，开关独立）
        var seatData = (vc.seatThink === true || vc.seatTextColor === true || vc.seatBorderOn === true || vc.seatGlowOn === true) && levelCount > 0
          ? {
              visible: true,
              meter: vc.seatThink === true,
              pct: meterPct,
              seatBorder: vc.seatBorderOn === true,
              seatGlow: vc.seatGlowOn === true,
              color: vc.seatThink === true && display.filled === true
                ? meterBackgroundFor(vc, display.meterPct >= gradientThreshold, seatFraction, meterPair)
                : "",
              textColor: vc.seatTextColor === true && display.filled === true
                ? mixRgb(seatFraction, vc.effortFrom, vc.effortTo)
                : "",
            }
          : { visible: false };
        if (bridgeRef.current === null) return;
        bridgeRef.current.setSeatThink(seatData);
        // sessionId/isPrimary 在 deps 里：换会话 = 桥被重建（lastSeatData 清零）；
        // 升为主实例 = 锚点门刚开。两者发生时即使派生值相同也必须重新下发，
        // 否则新会话竖条/文字换色全丢。
      // 下发数据由整份配置拼成（effort 采样色/色彩空间/渐变阈值都在里面）——按 vc 整体跟，
      // 否则改颜色区间/色彩空间这类不在 deps 里的键，保存后席位竖条/文字颜色不刷新。
      }, [vc, levelCount, meterPct, host, display.filled, effectiveIndex, sessionId, isPrimary]);

      // CSS 变量覆盖层跟配置走（原地 textContent）
      React.useEffect(function () {
        applyThemeVars(vc);
      }, [vc]);   // 变量串由多键拼成（采样/渐变对/色彩空间/描边色）——按对象整体跟，漏键 = 保存后样式不生效

      /* HS 输入框描边 / 辉光：两个独立开关、同一套「composer 壳挂布尔 data 属性」机制
         （1040ms 过渡；摘掉即还原；桥的方法幂等，deps 变化即重新下发）。 */
      React.useEffect(function () {
        if (bridgeRef.current === null) return;
        bridgeRef.current.setComposerBackdrop(vc.composerBorderOn === true && isPrimary === true);
        bridgeRef.current.setComposerGlow(vc.composerGlowOn === true && isPrimary === true);
        // sessionId/isPrimary 在 deps 里：换会话 = 桥被重建、升为主实例 = 锚点门刚开，
        // 两者发生时即使开关值相同也必须重新下发，否则新会话氛围全丢。
      }, [vc.composerBorderOn, vc.composerGlowOn, sessionId, isPrimary]);
      React.useEffect(function () {
        return function () {
          if (bridgeRef.current === null) return;
          try { bridgeRef.current.setComposerBackdrop(false); } catch (error) { /* 忽略 */ }
          try { bridgeRef.current.setComposerGlow(false); } catch (error) { /* 忽略 */ }
        };
      }, []);


      var particlesStopRef = React.useRef(null);
      var particlesSidRef = React.useRef(null);
      var particlesPaletteRef = React.useRef(null);

      /* 漂浮粒子：HS 开着就常驻（ZCode stable 相位），关掉即淡出拆除。
         换会话 = 粒子层宿主（composer 卡片）换了 → 停旧的、挂新的。 */
      React.useEffect(function () {
        var stop = function () {
          if (particlesStopRef.current !== null) {
            try { particlesStopRef.current(); } catch (error) { /* 忽略 */ }
            particlesStopRef.current = null;
          }
        };
        var sidChanged = particlesSidRef.current !== sessionId;
        particlesSidRef.current = sessionId;
        // 粒子调色板在启动时一次性烘进 sprite → 颜色变了必须停旧挂新，否则配置改了没反应
        var paletteKey = String(vc.composerParticlesLight) + "\u0000" + String(vc.composerParticlesDark);
        var paletteChanged = particlesPaletteRef.current !== paletteKey;
        particlesPaletteRef.current = paletteKey;
        if (vc.composerParticlesOn !== true || isPrimary !== true || typeof window === "undefined" || typeof document === "undefined") {
          stop();
          return undefined;
        }
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
        if (particlesStopRef.current !== null && !sidChanged && !paletteChanged) return undefined;
        stop();
        particlesStopRef.current = playFloatingParticles(
          document,
          window,
          function () { return bridgeRef.current !== null ? bridgeRef.current.composerRect() : null; },
          bridgeRef.current !== null ? bridgeRef.current.hostEl() : null,
          particlePaletteFrom(vc),
        );
        return undefined;
      }, [vc.composerParticlesOn, vc.composerParticlesLight, vc.composerParticlesDark, sessionId, isPrimary]);
      React.useEffect(function () {
        return function () {
          if (particlesStopRef.current !== null) { try { particlesStopRef.current(); } catch (error) { /* 忽略 */ } particlesStopRef.current = null; }
        };
      }, []);

      /* 非「主实例」不 return null：锚点恒渲染（隐形无副作用），
         失效下沉到桥的 anchor 访问器（isPrimaryRef）——return null 在 hooks 之后
         会让 isPrimary 翻转时 hook 数量变化（Rules of Hooks 违规）。 */

      /* ── 菜单滑杆（portal 进官方行；拖拽由插件自己接管指针）── */
      var hoveredStopState = React.useState(-1);
      var hoveredStop = hoveredStopState[0];
      var setHoveredStop = hoveredStopState[1];
      var dragIndexState = React.useState(null);
      var dragIndex = dragIndexState[0];
      var setDragIndex = dragIndexState[1];
      var draggingRef = React.useRef(false);
      var sliderDisabled = busy === true || levelCount < 2;
      // 拖动中圆钮跟手（本地草稿），松手才落宿主；非拖动显示已生效/乐观档。
      var shownIndex = draggingRef.current === true && dragIndex !== null ? dragIndex : effectiveIndex;

      var menuUi = null;
      if (host !== null && host.container && vc.sliderOn === true && levelCount > 1) {
        /** 指针 → 档位：几何在 50-algorithms（indexFromClientX/stopCenterX，14px 圆心内缩 ± 10px 命中）。 */
        var handlePointerDown = function (event) {
          event.stopPropagation();
          if (sliderDisabled) { event.preventDefault(); return; }
          // preventDefault：拦掉官方菜单行对 pointerdown 的默认处理，否则原生拖拽起不来
          event.preventDefault();
          draggingRef.current = true;
          var index = indexFromClientX(event.currentTarget.getBoundingClientRect(), event.clientX, levelCount);
          setDragIndex(index >= 0 ? index : null);
          if (event.currentTarget.setPointerCapture && event.pointerId !== undefined) {
            try { event.currentTarget.setPointerCapture(event.pointerId); } catch (error) { /* 没有捕获也无妨 */ }
          }
        };
        var handlePointerMove = function (event) {
          var rect = event.currentTarget.getBoundingClientRect();
          var index = indexFromClientX(rect, event.clientX, levelCount);
          if (draggingRef.current === true) {
            event.stopPropagation();
            if (index >= 0) setDragIndex(index);
            return;
          }
          var level = levels[index];
          var center = stopCenterX(rect, index, levelCount);
          setHoveredStop(
            !sliderDisabled && event.pointerType !== "touch" && level && Math.abs(event.clientX - center) <= 10
              ? index
              : -1,
          );
        };
        var endDrag = function (event) {
          if (draggingRef.current !== true) { setHoveredStop(-1); return; }
          event.stopPropagation();
          draggingRef.current = false;
          var index = dragIndex;
          setDragIndex(null);
          if (event.currentTarget.releasePointerCapture && event.pointerId !== undefined) {
            try { event.currentTarget.releasePointerCapture(event.pointerId); } catch (error) { /* 忽略 */ }
          }
          if (!sliderDisabled && index !== null && index >= 0) commitIndex(index);
        };
        menuUi = ReactDOM.createPortal(
          React.createElement(
            "div",
            { className: "dts-inline", "data-dts-part": "root" },
            React.createElement(
              "div",
              { className: "dts-slider", "data-dts-part": "slider", "data-disabled": sliderDisabled ? "true" : "false", ref: menuSliderRef },
              sliderVisualNodes({
                levels: levels,
                index: shownIndex,
                filled: display.filled || (dragIndex !== null && levels[dragIndex] && !isNoThoughtLevel(levels[dragIndex])),
                disabled: sliderDisabled,
                vc: vc,
                hoveredIndex: hoveredStop,
              }),
              React.createElement("input", {
                type: "range",
                className: "dts-range",
                "data-dts-part": "range",
                min: 0,
                max: Math.max(0, levelCount - 1),
                step: 1,
                value: Math.max(0, shownIndex),
                "aria-disabled": sliderDisabled ? "true" : undefined,
                "aria-label": t("思考档位"),
                "aria-valuetext": displayLabel,
                onPointerDown: handlePointerDown,
                onPointerMove: handlePointerMove,
                onPointerUp: endDrag,
                onPointerCancel: endDrag,
                onPointerLeave: function () { setHoveredStop(-1); },
                onClick: function (event) { event.stopPropagation(); },
                onDoubleClick: function (event) { event.stopPropagation(); },
                onKeyDown: function (event) {
                  event.stopPropagation();
                  if (sliderDisabled && !["Tab", "Escape"].includes(event.key)) event.preventDefault();
                },
                onKeyUp: function (event) {
                  if (["Home", "End", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown"].indexOf(event.key) >= 0) {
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

