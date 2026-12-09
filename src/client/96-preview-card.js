    /* ════ 详情页实时预览：假档位现场渲染滑杆与入口，不连宿主 ════ */

    /** 合成预览档位：Off + 思考档。count = Off 以外的档位数，1~6（名字表就 6 个：
     *  Low/Medium/High/Max/Ultra/Extreme，上限 6 档；官方编辑器规则：至少添加一个
     *  Off 以外的档位，不需要思考请关闭推理等级开关）。
     *  注：官方选框列表还会在 efforts[] 前插 provider-default 兜底行（文案 "Default"，
     *  模型没给 defaultEffort 时的「用模型默认推理」项，非自建档）——示例里不放它。 */
    var PREVIEW_LEVEL_NAMES = ["Low", "Medium", "High", "Max", "Ultra", "Extreme"];
    /** 预览档位数的可配域：makePreviewLevels 的钳制与设置卡拖动条边界同一把尺。 */
    var PREVIEW_LEVELS_MIN = 1;
    var PREVIEW_LEVELS_MAX = 6;
    function makePreviewLevels(count) {
      var total = clampNumber(count, PREVIEW_LEVELS_MIN, PREVIEW_LEVELS_MAX);
      var out = [{ id: "off", name: "Off" }];
      for (var i = 0; i < total; i += 1) out.push({ id: "lvl" + (i + 1), name: PREVIEW_LEVEL_NAMES[i] || ("L" + (i + 1)) });
      return out;
    }

    /** 预览里可拖的那根 ZCode 滑杆（与真实菜单滑杆同一渲染函数）。vc = 草稿配置的扁平投影。 */
    function SliderPreview(props) {
      // 无自订阅：刷新源是父级（PluginSettingsCard）传入的 vc prop，父重渲染即跟随。
      var vc = props.vc;
      var countState = React.useState(5);
      var count = countState[0];
      var setShape = function (n) {
        var next = clampNumber(n, PREVIEW_LEVELS_MIN, PREVIEW_LEVELS_MAX);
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
      var previewSliderRef = React.useRef(null);
      useBubbleDistanceDuration(previewSliderRef, true);

      var display = thoughtDisplay(levels, levels[index].id);
      var seatModel = seatVisualModel(vc, display);

      // 草稿变量只作用于预览舞台：作用域 <style> 同时给亮/暗两套（暗色跟宿主
      // body[data-ds-dark-theme] 切换）——不能内联 style 设变量（内联恒赢，暗色块会被
      // 亮色值压死，症状就是「预览的亮暗模式失效」）。变量清单与选择器包装都与会话
      // 侧同源（themeVarDecls + scopedThemeVarsCss）：预览与会话观感永不漂移。
      var previewDecl = themeVarDecls(vc);
      var previewVarsCss = scopedThemeVarsCss(previewDecl, ".dts-preview__stage");

      // 漂浮粒子：开关开时直接在预览舞台上跑同一套 96 颗粒子；
      // 颜色烘进 sprite 是一次性的 → 调色板变化必须停旧挂新（否则改色无反应；
      // 重烘指纹由 useFloatingParticles 从色板内容自派生，这里只传空作用域键）。
      var particlePalette = React.useMemo(function () { return particlePaletteFrom(vc); }, [vc]);
      useFloatingParticles(
        vc.composerParticlesOn === true,
        function () {
          var stage = stageRef.current;
          if (!stage || typeof stage.getBoundingClientRect !== "function") return null;
          var rect = stage.getBoundingClientRect();
          return rect && rect.width > 0 ? rect : null;
        },
        function () { return layerRef.current; },
        particlePalette,
        "",
      );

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
              display: display,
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
              // 受控 range 无 preventDefault：拖动/键盘的值变化都由 onChange 提交
              onChange: function (event) { setIndex(Number(event.currentTarget.value)); },
              onPointerMove: function (event) {
                // 悬停判定与真实菜单滑杆同一套几何（50-algorithms）；同值不 setState
                // （悬停空白区时 pointermove 高频触发，别白跑整次渲染）
                var next = hoveredStopIndex(event.currentTarget.getBoundingClientRect(), event.clientX, event.pointerType, levelCount);
                if (next !== hovered) setHovered(next);
              },
              onPointerLeave: function () { setHovered(-1); },
            }),
          ) : null,
          React.createElement(
            "span",
            {
              className: "dts-preview__seat",
              "data-dts-part": "preview-seat",
              "data-dts-seat": seatModel.border ? "1" : undefined,
              "data-dts-seat-glow": seatModel.glow ? "1" : undefined,
            },
            t("请选择模型"),
            seatModel.meter ? React.createElement(
              "span",
              { className: "dts-seat", "data-dts-part": "preview-seat-think", "aria-hidden": "true" },
              React.createElement(
                "span",
                { className: "dts-seat__meter" },
                React.createElement("span", {
                  className: "dts-seat__meterFill",
                  "data-on": seatModel.on ? "1" : "0",
                  style: {
                    height: seatModel.pct + "%",
                    background: display.filled ? seatModel.color : undefined,
                  },
                }),
              ),
            ) : null,
            React.createElement(
              "span",
              {
                className: "dts-preview__seatEffort",
                style: seatModel.textColor !== "" ? { color: seatModel.textColor } : undefined,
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
            type: "range", className: "dts-card__range", min: PREVIEW_LEVELS_MIN, max: PREVIEW_LEVELS_MAX, step: 1, value: count,
            "aria-label": t("档位数"),
            onChange: function (event) { setShape(Number(event.currentTarget.value)); },
          }),
        ),
      );
    }

    /* ── 卡片控件助手 ── */
    /** 子项缩进（depth 层 × 16px；全部行构造器共用同一刻度）。 */
    function indentStyle(depth) {
      return depth ? { marginLeft: depth * 16 + "px" } : undefined;
    }
    function themeSectionTitle(text) {
      return React.createElement("div", { className: "dts-card__sectionTitle" }, text);
    }
    function themeFieldRow(label, control, key, depth) {
      return React.createElement("label", {
        className: "dts-card__field", key: key,
        style: indentStyle(depth),
      },
      React.createElement("span", null, label), control);
    }
    /** 数值行：标签 + 实时值同行（拖动即变），整行原生拖动条在下。depth = 层级缩进。 */
    function themeSliderRow(labelText, valueText, input, key, depth) {
      return React.createElement("div", {
        className: "dts-card__rowCol", key: key,
        style: indentStyle(depth),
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
      var saved = useSettings();
      var draftState = React.useState(null);
      var draft = draftState[0] || saved;
      var setDraft = draftState[1];
      // saved 侧序列化按引用缓存（settingsCache 保证同一设置同一引用）：编辑草稿期间每个 input tick 只序列化 draft 一份
      var savedJson = React.useMemo(function () { return JSON.stringify(saved); }, [saved]);
      var dirty = draftState[0] !== null && JSON.stringify(draft) !== savedJson;
      var patch = function (p) { setDraft(Object.assign({}, draft, p)); };
      var patchTheme = function (p) {
        setDraft(Object.assign({}, draft, { theme: mergeThemePatch(draft.theme, p) }));
      };
      var vc = effectiveVisual(draft);   // 草稿的扁平投影（开关 + 主题）供预览与行条件
      var th = draft.theme;

      /* checkbox 行的统一构造：结构开关、主题字段开关、反语义开关（max-follow）
         三者只有数据来源与 patch 通道不同，形状只此一份（data-dts-key 供测试/审计）。 */
      var checkboxRow = function (key, checked, onChange, labelText, depth) {
        return React.createElement(
          "label",
          { key: key, className: "dts-card__opt", style: indentStyle(depth) },
          React.createElement("input", {
            type: "checkbox",
            checked: checked,
            onChange: function (event) { onChange(event.currentTarget.checked === true); },
            "data-dts-key": key,
          }),
          React.createElement("span", null, t(labelText)),
        );
      };
      /* ── 主题字段的行构造器（新主题字段 = 一行数据声明，不再整块手装）── */
      /** 单段单字段补丁通道（mergeThemePatch 保证段级深合并、不丢其余字段）。 */
      var patchField = function (section, field, value) {
        var p = {};
        p[section] = {};
        p[section][field] = value;
        patchTheme(p);
      };
      var colorPairBox = function (inputs) {
        return React.createElement("span", { style: { display: "flex", gap: "6px", alignItems: "center" } }, inputs);
      };
      /** 单色行（标签 + 一个 color input）。 */
      var themeColorRow = function (section, field, labelText, key, depth) {
        return themeFieldRow(t(labelText), themeColorInput(th[section][field], key, function (v) { patchField(section, field, v); }, key), key, depth);
      };
      /** 色对行（fields = [{ field, key }]；flex 包裹的两个 color input）。 */
      var themeColorPairRow = function (section, fields, labelText, key, depth) {
        return themeFieldRow(t(labelText), colorPairBox(fields.map(function (f) {
          return themeColorInput(th[section][f.field], f.key, function (v) { patchField(section, f.field, v); }, f.key);
        })), key, depth);
      };
      /** 数值行（标签 + fmt 实时值同行，整行原生拖动条在下；min/max/step 与 patch 都走 section.field）。 */
      var themeRangeRow = function (section, field, labelText, min, max, step, fmt, key, depth) {
        return themeSliderRow(t(labelText), fmt(th[section][field]), React.createElement("input", {
          type: "range", className: "dts-card__range", min: min, max: max, step: step, value: th[section][field],
          "aria-label": t(labelText),
          onChange: function (event) { patchField(section, field, Number(event.currentTarget.value)); },
        }), key, depth);
      };
      /* 开关行（原生 checkbox；结构/触发开关定义在 SETTINGS_SCHEMA） */
      var makeSwitch = function (key, depth) {
        var label = key;
        for (var s = 0; s < SETTINGS_SCHEMA.length; s += 1) {
          if (SETTINGS_SCHEMA[s].key === key) { label = SETTINGS_SCHEMA[s].label; break; }
        }
        return checkboxRow(key, vc[key] === true, function (checked) {
          var p = {};
          p[key] = checked;
          patch(p);
        }, label, depth);
      };
      /* 主题字段的开关行（checkbox 同款；data-dts-key 用主题路径） */
      var makeThemeSwitch = function (path, section, field, labelText, depth) {
        return checkboxRow(path, th[section][field] === true, function (checked) {
          patchField(section, field, checked);
        }, labelText, depth);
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
          sliderRows.push(themeRangeRow("bubbles", "count", "气泡数量", BUBBLE_COUNT_MIN, BUBBLE_COUNT_MAX, 1,
            function (v) { return String(v); }, "bubble-count", 2));
          sliderRows.push(themeRangeRow("bubbles", "speed", "气泡速度", BUBBLE_SPEED_MIN, BUBBLE_SPEED_MAX, BUBBLE_SPEED_STEP,
            function (v) { return v.toFixed(2).replace(/(\.\d)0$/, "$1") + "×"; }, "bubble-speed", 2));
          sliderRows.push(themeRangeRow("bubbles", "threshold", "气泡阈值", 0, 100, 5,
            function (v) { return String(v); }, "bubble-threshold", 2));
        }
      }

      /* 颜色：滑杆胶囊/档位名文字/竖条（跟随态）共用同一把采样尺（主题 effort 段） */
      var colorRows = [];
      colorRows.push(themeColorPairRow("effort",
        [{ field: "from", key: "effort-from" }, { field: "to", key: "effort-to" }], "颜色区间", "effort"));
      colorRows.push(themeFieldRow(t("渐变色彩空间"),
        React.createElement("select", {
          className: "dts-card__select", value: th.effort.space,
          onChange: function (event) { patchTheme({ effort: { space: event.currentTarget.value } }); },
        }, [
          React.createElement("option", { key: "oklab", value: "oklab" }, "OKLab"),
          React.createElement("option", { key: "oklch", value: "oklch" }, "OKLCH"),
          React.createElement("option", { key: "srgb", value: "srgb" }, "sRGB"),
        ]), "space"));
      colorRows.push(themeRangeRow("maxGradient", "threshold", "渐变阈值", 0, 100, 5,
        function (v) { return String(v); }, "max-threshold"));
      // 渐变色对联动隐藏：默认跟随颜色区间（不出现选择器），勾了自定义才显示色对
      colorRows.push(checkboxRow(
        "theme.maxGradient.follow",
        th.maxGradient.follow === false,
        function (checked) { patchTheme({ maxGradient: { follow: !checked } }); },
        "自定义渐变色对",
      ));
      if (th.maxGradient.follow === false) {
        colorRows.push(themeColorPairRow("maxGradient",
          [{ field: "from", key: "max-from" }, { field: "to", key: "max-to" }], "渐变色对", "max", 1));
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
          seatRows.push(themeColorRow("meter", "from", "竖条颜色", "meter-color"));
        } else if (th.meter.mode === "custom") {
          seatRows.push(themeColorPairRow("meter",
            [{ field: "from", key: "meter-from" }, { field: "to", key: "meter-to" }], "竖条色对", "meter-colors", 2));
        }
      }
      seatRows.push(makeSwitch("seatTextColor"));
      seatRows.push(makeThemeSwitch("theme.seat.borderOn", "seat", "borderOn", "描边"));
      if (th.seat.borderOn !== false) {
        seatRows.push(themeColorRow("seat", "borderLight", "描边亮色", "seat-border-light", 1));
        seatRows.push(themeColorRow("seat", "borderDark", "描边暗色", "seat-border-dark", 1));
      }
      seatRows.push(makeThemeSwitch("theme.seat.glowOn", "seat", "glowOn", "辉光"));

      /* 聊天框：描边 / 辉光（独立开关）/ 悬浮粒子，子配置随开关联动 */
      var composerRows = [];
      composerRows.push(makeThemeSwitch("theme.composer.borderOn", "composer", "borderOn", "描边"));
      if (th.composer.borderOn !== false) {
        composerRows.push(themeColorRow("composer", "borderLight", "描边亮色", "border-light", 1));
        composerRows.push(themeColorRow("composer", "borderDark", "描边暗色", "border-dark", 1));
      }
      composerRows.push(makeThemeSwitch("theme.composer.glowOn", "composer", "glowOn", "辉光"));
      composerRows.push(makeThemeSwitch("theme.composer.particlesOn", "composer", "particlesOn", "悬浮粒子"));
      if (th.composer.particlesOn !== false) {
        composerRows.push(themeColorRow("composer", "particlesLight", "粒子亮色", "particle-light", 1));
        composerRows.push(themeColorRow("composer", "particlesDark", "粒子暗色", "particle-dark", 1));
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
