    /* ════ 详情页实时预览：假档位现场渲染滑杆与入口，不连宿主 ════ */

    /** 合成预览档位：Off + 思考档。count = Off 以外的档位数，1~6（名字表就 6 个：
     *  Low/Medium/High/Max/Ultra/Extreme，上限 6 档；官方编辑器规则：至少添加一个
     *  Off 以外的档位，不需要思考请关闭推理等级开关）。
     *  注：官方选框列表还会在 efforts[] 前插 provider-default 兜底行（文案 "Default"，
     *  模型没给 defaultEffort 时的「用模型默认推理」项，非自建档）——示例里不放它。 */
    var PREVIEW_LEVEL_NAMES = ["Low", "Medium", "High", "Max", "Ultra", "Extreme"];
    function makePreviewLevels(count) {
      var total = Math.max(1, Math.min(6, count));
      var out = [{ id: "off", name: "Off" }];
      for (var i = 0; i < total; i += 1) out.push({ id: "lvl" + (i + 1), name: PREVIEW_LEVEL_NAMES[i] || ("L" + (i + 1)) });
      return out;
    }

    /** 预览里可拖的那根 ZCode 滑杆（与真实菜单滑杆同一渲染函数）。vc = 草稿配置的扁平投影。 */
    function SliderPreview(props) {
      useSettingsTick();
      var vc = props.vc;
      var countState = React.useState(5);
      var count = countState[0];
      var setShape = function (n) {
        var next = Math.max(1, Math.min(6, n));
        countState[1](next);
        indexState[1](next);   // 顶格：气泡（MAX 限定）与阈值渐变一眼可见
      };
      var levels = makePreviewLevels(count);
      var levelCount = levels.length;
      // 初始停在顶格（最高档）：气泡是 MAX 限定演出、阈值渐变只在顶格附近可见，
      // 停次高档会让「气泡数量/速度/阈值」四项配置改了像没改。
      var indexState = React.useState(function () { return Math.max(0, levels.length - 1); });
      var index = indexState[0];
      var setIndex = indexState[1];
      var hoverState = React.useState(-1);
      var hovered = hoverState[0];
      var setHovered = hoverState[1];
      var layerRef = React.useRef(null);
      var stageRef = React.useRef(null);
      var particlesStopRef = React.useRef(null);
      var previewSliderRef = React.useRef(null);
      useBubbleSpeedNorm(previewSliderRef);

      var previewMeterPair = meterPairOf(vc);
      var display = thoughtDisplay(levels, levels[index].id);

      // 草稿变量只作用于预览舞台：作用域 <style> 同时给亮/暗两套（暗色跟宿主
      // body[data-ds-dark-theme] 切换）——不能内联 style 设变量（内联恒赢，暗色块会被
      // 亮色值压死，症状就是「预览的亮暗模式失效」）。变量清单与 applyThemeVars 同源
      // （themeVarDecls），只差选择器前缀：预览与会话观感永不漂移。
      var previewDecl = themeVarDecls(vc);
      var previewVarsCss =
        ".dts-preview__stage{" + previewDecl.light + "}" +
        "body[data-ds-dark-theme] .dts-preview__stage{" + previewDecl.dark + "}";
      var fraction = sliderFraction(index, levelCount);

      // 漂浮粒子：开关开时直接在预览舞台上跑同一套 96 颗粒子；
      // 颜色烘进 sprite 是一次性的 → 调色板变化必须停旧挂新（否则改色无反应）。
      React.useEffect(function () {
        var want = vc.composerParticlesOn === true &&
          !(typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
        if (particlesStopRef.current !== null) {
          try { particlesStopRef.current(); } catch (error) { /* 忽略 */ }
          particlesStopRef.current = null;
        }
        if (!want || typeof document === "undefined") return undefined;
        // 舞台节点走 ref（组件重挂时 React 自动更新指向），不在每帧里全文档 querySelector
        particlesStopRef.current = playFloatingParticles(document, window, function () {
          var stage = stageRef.current;
          if (!stage || typeof stage.getBoundingClientRect !== "function") return null;
          var rect = stage.getBoundingClientRect();
          return rect && rect.width > 0 ? rect : null;
        }, layerRef.current, particlePaletteFrom(vc));
        return undefined;
      }, [vc.composerParticlesOn, vc.composerParticlesLight, vc.composerParticlesDark]);
      React.useEffect(function () {
        return function () {
          if (particlesStopRef.current !== null) {
            try { particlesStopRef.current(); } catch (error) { /* 忽略 */ }
            particlesStopRef.current = null;
          }
        };
      }, []);

      return React.createElement(
        "div",
        { className: "dts-preview", "data-dts-part": "preview" },
        React.createElement("style", {
          "data-dts-part": "preview-vars",
          key: "preview-vars",
          dangerouslySetInnerHTML: { __html: previewVarsCss },
        }),
        React.createElement(
          "div",
          {
            className: "dts-preview__stage",
            "data-dts-part": "preview-stage",
            "data-dts-backdrop": vc.composerBorderOn === true ? "1" : undefined,
            "data-dts-glow": vc.composerGlowOn === true ? "1" : undefined,
            ref: stageRef,
          },
          React.createElement("div", {
            className: "dts-preview__layers",
            "data-dts-part": "preview-layers",
            "aria-hidden": "true",
            ref: layerRef,
          }),
          vc.sliderOn === true ? React.createElement(
            "div",
            { className: "dts-slider", "data-dts-part": "preview-slider", "data-disabled": "false", ref: previewSliderRef },
            sliderVisualNodes({
              levels: levels,
              index: index,
              filled: display.filled,
              disabled: false,
              vc: vc,
              hoveredIndex: hovered,
            }),
            React.createElement("input", {
              type: "range",
              className: "dts-range",
              "data-dts-part": "preview-range",
              min: 0,
              max: Math.max(0, levelCount - 1),
              step: 1,
              value: index,
              "aria-label": t("思考档位"),
              onChange: function (event) { setIndex(Number(event.currentTarget.value)); },
              onPointerUp: function (event) { setIndex(Number(event.currentTarget.value)); },
              onKeyUp: function (event) { setIndex(Number(event.currentTarget.value)); },
              onPointerMove: function (event) {
                // 悬停判定与真实菜单滑杆同一套几何（50-algorithms）
                var rect = event.currentTarget.getBoundingClientRect();
                var next = indexFromClientX(rect, event.clientX, levelCount);
                if (next < 0) return;
                var center = stopCenterX(rect, next, levelCount);
                setHovered(event.pointerType !== "touch" && Math.abs(event.clientX - center) <= 10 ? next : -1);
              },
              onPointerLeave: function () { setHovered(-1); },
            }),
          ) : null,
          React.createElement(
            "span",
            {
              className: "dts-preview__seat",
              "data-dts-part": "preview-seat",
              "data-dts-seat": vc.seatBorderOn === true ? "1" : undefined,
              "data-dts-seat-glow": vc.seatGlowOn === true ? "1" : undefined,
            },
            t("请选择模型"),
            vc.seatThink === true ? React.createElement(
              "span",
              { className: "dts-seat", "data-dts-part": "preview-seat-think", "aria-hidden": "true" },
              React.createElement(
                "span",
                { className: "dts-seat__meter" },
                React.createElement("span", {
                  className: "dts-seat__meterFill",
                  "data-on": display.meterPct > 0 ? "1" : "0",
                  style: {
                    height: display.meterPct + "%",
                    background: display.filled
                      ? meterBackgroundFor(vc, display.meterPct >= vc.sliderGradientThreshold,
                        display.fraction, previewMeterPair)
                      : undefined,
                  },
                }),
              ),
            ) : null,
            React.createElement(
              "span",
              {
                className: "dts-preview__seatEffort",
                style: vc.seatTextColor === true && display.filled === true
                  ? { color: mixRgb(display.fraction, vc.effortFrom, vc.effortTo) }
                  : undefined,
              },
              levels[index].name,
            ),
          ),
        ),
        React.createElement(
          "div",
          { className: "dts-preview__tools", "data-dts-part": "preview-tools" },
          t("实时预览"),
        ),
        React.createElement(
          "div",
          { className: "dts-card__rowCol", "data-dts-part": "preview-count" },
          React.createElement(
            "div",
            { className: "dts-card__rowHead" },
            React.createElement("span", null, t("档位数")),
            React.createElement("span", { className: "dts-card__val" }, String(count)),
          ),
          React.createElement("input", {
            type: "range", className: "dts-card__range", min: 1, max: 6, step: 1, value: count,
            "aria-label": t("档位数"),
            onChange: function (event) { setShape(Number(event.currentTarget.value)); },
          }),
        ),
      );
    }

    /* ── 卡片控件助手 ── */
    function themeSectionTitle(text) {
      return React.createElement("div", { className: "dts-card__sectionTitle" }, text);
    }
    function themeFieldRow(label, control, key, depth) {
      return React.createElement("label", {
        className: "dts-card__field", key: key,
        style: depth ? { marginLeft: depth * 16 + "px" } : undefined,
      },
      React.createElement("span", null, label), control);
    }
    /** 数值行：标签 + 实时值同行（拖动即变），整行原生拖动条在下。depth = 层级缩进。 */
    function themeSliderRow(labelText, valueText, input, key, depth) {
      return React.createElement("div", {
        className: "dts-card__rowCol", key: key,
        style: depth ? { marginLeft: depth * 16 + "px" } : undefined,
      },
      React.createElement(
        "div",
        { className: "dts-card__rowHead" },
        React.createElement("span", null, labelText),
        React.createElement("span", { className: "dts-card__val" }, valueText),
      ),
      input);
    }
    function themeColorInput(value, label, onChange, key) {
      return React.createElement("input", {
        key: key,
        type: "color", className: "dts-card__color", value: value, "aria-label": label,
        onChange: function (event) { onChange(event.currentTarget.value); },
      });
    }
    /** 插件详情页设置卡片（plugins.bundle.config 插槽渲染）——主题编辑器：
     *  预设二选一（ZCode / HighSpeed）起步 → 主题字段逐项可调（改动进草稿、
     *  预览即时生效）→ 保存落 localStorage。纯配置插件：不保存多份主题、无自动切换。
     *  三键语义：保存 = 草稿写存储；放弃 = 只丢草稿回已保存值；恢复默认 = 立即清
     *  已保存配置回出厂观感（写存储，无需再保存）。 */
    function PluginSettingsCard() {
      useSettingsTick();
      var saved = readSettings();
      var draftState = React.useState(null);
      var draft = draftState[0] || saved;
      var setDraft = draftState[1];
      var dirty = draftState[0] !== null && JSON.stringify(draft) !== JSON.stringify(saved);
      var patch = function (p) { setDraft(Object.assign({}, draft, p)); };
      var patchTheme = function (p) {
        setDraft(Object.assign({}, draft, { theme: mergeThemePatch(draft.theme, p) }));
      };
      var vc = effectiveVisual(draft);   // 草稿的扁平投影（开关 + 主题）供预览与行条件
      var th = draft.theme;

      /* 开关行（原生 checkbox；结构/触发开关定义在 SETTINGS_SCHEMA，data-dts-key 供测试/审计） */
      var makeSwitch = function (key, depth) {
        var label = key;
        for (var s = 0; s < SETTINGS_SCHEMA.length; s += 1) {
          if (SETTINGS_SCHEMA[s].key === key) { label = SETTINGS_SCHEMA[s].label; break; }
        }
        return React.createElement(
          "label",
          { key: key, className: "dts-card__opt", style: depth ? { marginLeft: depth * 16 + "px" } : undefined },
          React.createElement("input", {
            type: "checkbox",
            checked: vc[key] === true,
            onChange: function (event) {
              var p = {};
              p[key] = event.currentTarget.checked === true;
              patch(p);
            },
            "data-dts-key": key,
          }),
          React.createElement("span", null, t(label)),
        );
      };
      /* 主题字段的开关行（checkbox 同款；data-dts-key 用主题路径） */
      var makeThemeSwitch = function (path, section, field, labelText, depth) {
        return React.createElement(
          "label",
          { key: path, className: "dts-card__opt", style: depth ? { marginLeft: depth * 16 + "px" } : undefined },
          React.createElement("input", {
            type: "checkbox",
            checked: th[section][field] === true,
            onChange: function (event) {
              var p = {};
              p[section] = {};
              p[section][field] = event.currentTarget.checked === true;
              patchTheme(p);
            },
            "data-dts-key": path,
          }),
          React.createElement("span", null, t(labelText)),
        );
      };

      /* 主题预设：二选一起步（点击 = 整份主题载入该预设；之后仍可逐项调整） */
      var presetRows = [];
      presetRows.push(React.createElement(
        "div",
        { className: "dts-themeBtns", key: "presets" },
        [PRESET_ZCODE_ID, PRESET_HS_ID].map(function (id) {
          var active = draft.activeThemeId === id;
          return React.createElement("button", {
            type: "button",
            key: id,
            "data-active": active ? "true" : "false",
            "data-dts-preset": id,
            "aria-pressed": active,
            onClick: function () {
              setDraft(Object.assign({}, draft, { activeThemeId: id, theme: presetTheme(id) }));
            },
          }, t(id === PRESET_ZCODE_ID ? "ZCode" : "HighSpeed"));
        }),
      ));


      /* 菜单滑杆：开关 → 结构件 → 气泡（子项随开关折叠；气泡参数在主题 bubbles 段） */
      var sliderRows = [];
      sliderRows.push(makeSwitch("sliderOn"));
      if (vc.sliderOn !== false) {
        sliderRows.push(makeSwitch("sliderStops", 1));
        if (vc.sliderStops !== false) sliderRows.push(makeSwitch("sliderStopsHoverGrow", 2));
        sliderRows.push(makeSwitch("sliderBubbles", 1));
        if (vc.sliderBubbles !== false) {
          sliderRows.push(themeSliderRow(t("气泡数量"), String(th.bubbles.count),
            React.createElement("input", {
              type: "range", className: "dts-card__range", min: 1, max: 48, step: 1, value: th.bubbles.count,
              "aria-label": t("气泡数量"),
              onChange: function (event) { patchTheme({ bubbles: { count: Number(event.currentTarget.value) } }); },
            }),
            "bubble-count", 2));
          sliderRows.push(themeSliderRow(t("气泡速度"), th.bubbles.speed.toFixed(1) + "×",
            React.createElement("input", {
              type: "range", className: "dts-card__range", min: 0.5, max: 2, step: 0.1, value: th.bubbles.speed,
              "aria-label": t("气泡速度"),
              onChange: function (event) { patchTheme({ bubbles: { speed: Number(event.currentTarget.value) } }); },
            }),
            "bubble-speed", 2));
          sliderRows.push(themeSliderRow(t("气泡阈值"), String(th.bubbles.threshold),
            React.createElement("input", {
              type: "range", className: "dts-card__range", min: 0, max: 100, step: 5, value: th.bubbles.threshold,
              "aria-label": t("气泡阈值"),
              onChange: function (event) { patchTheme({ bubbles: { threshold: Number(event.currentTarget.value) } }); },
            }),
            "bubble-threshold", 2));
        }
      }

      /* 颜色：滑杆胶囊/档位名文字/竖条（跟随态）共用同一把采样尺（主题 effort 段） */
      var colorRows = [];
      colorRows.push(themeFieldRow(t("颜色区间"),
        React.createElement("span", { style: { display: "flex", gap: "6px", alignItems: "center" } }, [
          themeColorInput(th.effort.from, "effort-from", function (v) { patchTheme({ effort: { from: v } }); }, "effort-from"),
          themeColorInput(th.effort.to, "effort-to", function (v) { patchTheme({ effort: { to: v } }); }, "effort-to"),
        ]), "effort"));
      colorRows.push(themeFieldRow(t("渐变色彩空间"),
        React.createElement("select", {
          className: "dts-card__select", value: th.effort.space,
          onChange: function (event) { patchTheme({ effort: { space: event.currentTarget.value } }); },
        }, [
          React.createElement("option", { key: "oklab", value: "oklab" }, "OKLab"),
          React.createElement("option", { key: "oklch", value: "oklch" }, "OKLCH"),
          React.createElement("option", { key: "srgb", value: "srgb" }, "sRGB"),
        ]), "space"));
      colorRows.push(themeSliderRow(t("渐变阈值"), String(th.maxGradient.threshold),
        React.createElement("input", {
          type: "range", className: "dts-card__range", min: 0, max: 100, step: 5, value: th.maxGradient.threshold,
          "aria-label": t("渐变阈值"),
          onChange: function (event) { patchTheme({ maxGradient: { threshold: Number(event.currentTarget.value) } }); },
        }),
        "max-threshold"));
      // 渐变色对联动隐藏：默认跟随颜色区间（不出现选择器），勾了自定义才显示色对
      colorRows.push(React.createElement("label", { className: "dts-card__opt", key: "max-follow" },
        React.createElement("input", {
          type: "checkbox", checked: th.maxGradient.follow === false,
          onChange: function (event) { patchTheme({ maxGradient: { follow: event.currentTarget.checked !== true } }); },
          "data-dts-key": "theme.maxGradient.follow",
        }),
        React.createElement("span", null, t("自定义渐变色对")),
      ));
      if (th.maxGradient.follow === false) {
        colorRows.push(themeFieldRow(t("渐变色对"),
          React.createElement("span", { style: { display: "flex", gap: "6px", alignItems: "center" } }, [
            themeColorInput(th.maxGradient.from, "max-from", function (v) { patchTheme({ maxGradient: { from: v } }); }, "max-from"),
            themeColorInput(th.maxGradient.to, "max-to", function (v) { patchTheme({ maxGradient: { to: v } }); }, "max-to"),
          ]), "max", 1));
      }

      /* 模型选框：Think 样式（竖条）/文字换色/描边/辉光 互相独立 */
      var seatRows = [];
      seatRows.push(makeSwitch("seatThink"));
      if (vc.seatThink !== false) {
        seatRows.push(themeFieldRow(t("竖条配色"),
          React.createElement("select", {
            className: "dts-card__select", value: th.meter.mode,
            onChange: function (event) { patchTheme({ meter: { mode: event.currentTarget.value } }); },
          }, [
            React.createElement("option", { key: "follow", value: "follow" }, t("跟随")),
            React.createElement("option", { key: "solid", value: "solid" }, t("纯色")),
            React.createElement("option", { key: "custom", value: "custom" }, t("渐变")),
          ]), "meter-mode", 1));
        if (th.meter.mode === "solid") {
          seatRows.push(themeFieldRow(t("竖条颜色"),
            themeColorInput(th.meter.from, "meter-from", function (v) { patchTheme({ meter: { from: v } }); }, "meter-from"), "meter-color"));
        } else if (th.meter.mode === "custom") {
          seatRows.push(themeFieldRow(t("竖条色对"),
            React.createElement("span", { style: { display: "flex", gap: "6px", alignItems: "center" } }, [
              themeColorInput(th.meter.from, "meter-from", function (v) { patchTheme({ meter: { from: v } }); }, "meter-from"),
              themeColorInput(th.meter.to, "meter-to", function (v) { patchTheme({ meter: { to: v } }); }, "meter-to"),
            ]), "meter-colors", 2));
        }
      }
      seatRows.push(makeSwitch("seatTextColor"));
      seatRows.push(makeThemeSwitch("theme.seat.borderOn", "seat", "borderOn", "描边"));
      if (th.seat.borderOn !== false) {
        seatRows.push(themeFieldRow(t("描边亮色"),
          themeColorInput(th.seat.borderLight, "seat-border-light", function (v) { patchTheme({ seat: { borderLight: v } }); }), "seat-border-light", 1));
        seatRows.push(themeFieldRow(t("描边暗色"),
          themeColorInput(th.seat.borderDark, "seat-border-dark", function (v) { patchTheme({ seat: { borderDark: v } }); }), "seat-border-dark", 1));
      }
      seatRows.push(makeThemeSwitch("theme.seat.glowOn", "seat", "glowOn", "辉光"));

      /* 聊天框：描边 / 辉光（独立开关）/ 悬浮粒子，子配置随开关联动 */
      var composerRows = [];
      composerRows.push(makeThemeSwitch("theme.composer.borderOn", "composer", "borderOn", "描边"));
      if (th.composer.borderOn !== false) {
        composerRows.push(themeFieldRow(t("描边亮色"),
          themeColorInput(th.composer.borderLight, "border-light", function (v) { patchTheme({ composer: { borderLight: v } }); }), "border-light", 1));
        composerRows.push(themeFieldRow(t("描边暗色"),
          themeColorInput(th.composer.borderDark, "border-dark", function (v) { patchTheme({ composer: { borderDark: v } }); }), "border-dark", 1));
      }
      composerRows.push(makeThemeSwitch("theme.composer.glowOn", "composer", "glowOn", "辉光"));
      composerRows.push(makeThemeSwitch("theme.composer.particlesOn", "composer", "particlesOn", "悬浮粒子"));
      if (th.composer.particlesOn !== false) {
        composerRows.push(themeFieldRow(t("粒子亮色"),
          themeColorInput(th.composer.particlesLight, "particle-light", function (v) { patchTheme({ composer: { particlesLight: v } }); }), "particle-light", 1));
        composerRows.push(themeFieldRow(t("粒子暗色"),
          themeColorInput(th.composer.particlesDark, "particle-dark", function (v) { patchTheme({ composer: { particlesDark: v } }); }), "particle-dark", 1));
      }

      var presetSection = React.createElement("div", { className: "dts-card__section", key: "sec-preset" },
        themeSectionTitle(t("主题预设")),
        presetRows,
      );
      var sliderSection = React.createElement("div", { className: "dts-card__section", key: "sec-slider" },
        themeSectionTitle(t("菜单滑杆")),
        sliderRows,
      );
      var colorSection = React.createElement("div", { className: "dts-card__section", key: "sec-color" },
        themeSectionTitle(t("颜色")),
        colorRows,
      );
      var seatSection = React.createElement("div", { className: "dts-card__section", key: "sec-seat" },
        themeSectionTitle(t("模型选框")),
        seatRows,
      );
      var composerSection = React.createElement("div", { className: "dts-card__section", key: "sec-composer" },
        themeSectionTitle(t("聊天框")),
        composerRows,
      );

      return React.createElement(
        "div",
        { className: "dts-card", "data-dts-part": "settings-card" },
        React.createElement(SliderPreview, { vc: vc }),
        presetSection,
        sliderSection,
        colorSection,
        seatSection,
        composerSection,
        React.createElement(
          "div",
          { className: "dts-card__actions" },
          React.createElement("button", {
            type: "button",
            // 恢复默认 = 立即重置已保存配置（写存储，界面即刻回出厂观感）；
            // 放弃 = 只丢草稿回到已保存值——两者语义不同，没保存过时结果才恰好一样。
            onClick: function () { resetSettings(); setDraft(null); },
          }, t("恢复默认")),
          dirty ? React.createElement("button", {
            type: "button", className: "dts-card__discard",
            onClick: function () { setDraft(null); },
          }, t("放弃")) : null,
          React.createElement("button", {
            type: "button", className: "dts-card__save", disabled: dirty === false,
            onClick: function () { writeSettings(draft); setDraft(null); },
          }, t(dirty === true ? "保存" : "已保存")),
        ),
      );
    }
