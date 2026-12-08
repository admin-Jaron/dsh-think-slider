    /* ════════════════════════════ 插件接线 ════════════════════════════ */

    /**
     * 六个服务都是官方客户端插件已经在用的（参考实现的事故教训：`remote` /
     * `remote.session` 少声明会让 directoryFor 在会话作用域就绪前长期失败 →
     * 档位列表恒为空）。ModuleLoader 靠 exports.inject 知道该给 ctx 装哪些服务。
     */
    var inject = ["slots", "sessions", "modelDirectories", "remote", "remote.session", "locale"];

    function apply(ctx) {
      installStyles();
      applyThemeVars(visualDefaults());   // 幂等首刷：元素已在工厂期建好并被加载器认领
      // 官方规范：词典注册进 DSH locale 服务；语言选择/回退/插值归宿主管理。
      try {
        if (ctx.locale && typeof ctx.locale.register === "function") {
          if (typeof ctx.effect === "function") ctx.effect(function () { ctx.locale.register(LOCALE_NS, DICTS); }, "think-slider.locale");
          else ctx.locale.register(LOCALE_NS, DICTS);
        }
        if (ctx.locale && typeof ctx.locale.bind === "function") boundT = ctx.locale.bind(LOCALE_NS);
      } catch (error) {
        boundT = null;
      }
      // 插件详情页的设置卡片（plugins.bundle.config 插槽；key = 包名）。
      try {
        ctx.slots.inject("plugins.bundle.config", function () {
          return ctx.slots.register(
            { name: "plugins.bundle.config", key: PACKAGE_ID, locale: LOCALE_NS },
            PluginSettingsCard,
          );
        });
      } catch (error) {
        try { console.error("[dsh-think-slider] 详情页设置卡片注册失败：", error); } catch (e) { /* 忽略 */ }
      }
      try {
        ctx.slots.inject(SLOT_NAME, function () {
          return ctx.slots.register(
            {
              name: SLOT_NAME,
              id: ENTRY_ID,
              order: ENTRY_ORDER,
              label: function () { return "Think"; },
              // 会话 id 的第二条来路（标准 props 一般已经带了；两条都走 props.sessionId）。
              inject: function (passedSessionId) { return { sessionId: passedSessionId }; },
            },
            function SlotComponent(slotProps) {
              return React.createElement(HighSpeedPanel, Object.assign({}, slotProps, { __ctx: ctx }));
            },
          );
        });
      } catch (error) {
        try { console.error("[dsh-think-slider] 插槽注册失败，控件不会出现：", error); } catch (e) { /* 忽略 */ }
      }
    }

    installStyles();
    // 变量覆盖层也必须在**工厂执行期**首建：加载器只认领工厂期内注入的未标记
    // <style>（claimStyles），apply()/effect 期创建的不会进清册——卸载/禁用后就
    // 会留在页面里（死 CSS 变量，刷新才消失）。这里先建好元素，后续 applyThemeVars
    // 原地更新同一元素，卸载时随认领清册一并移除。
    applyThemeVars(visualDefaults());

    exports.apply = apply;
    exports.inject = inject;
    // 离线测试用的接缝（纯函数 + 桥 + 组件本身）。运行时无副作用。
    exports.__internals = {
      CSS: CSS,
      SLOT_NAME: SLOT_NAME,
      ENTRY_ID: ENTRY_ID,
      ROW_PADDING_BLOCK: ROW_PADDING_BLOCK,
      EFFORT_ROW_LABELS: EFFORT_ROW_LABELS,
      INLINE_CLASS: INLINE_CLASS,
      HighSpeedPanel: HighSpeedPanel,
      PluginSettingsCard: PluginSettingsCard,
      SliderPreview: SliderPreview,
      createMenuBridge: createMenuBridge,
      createDirectoryAccess: createDirectoryAccess,
      createCommitController: createCommitController,
      findEffortRow: findEffortRow,
      foreignSliderIn: foreignSliderIn,
      findSeatEffort: findSeatEffort,
      firstSpanText: firstSpanText,
      levelsOf: levelsOf,
      resolveLevels: resolveLevels,
      modelOf: modelOf,
      effectiveEffortId: effectiveEffortId,
      indexOfLevel: indexOfLevel,
      isNoThoughtLevel: isNoThoughtLevel,
      thoughtDisplay: thoughtDisplay,
      effortPresentation: effortPresentation,
      meterBackgroundFor: meterBackgroundFor,
      gradientCss: gradientCss,
      applyThemeVars: applyThemeVars,
      glowLayersFromBase: glowLayersFromBase,
      sliderFraction: sliderFraction,
      fillWidthCss: fillWidthCss,
      mixRgb: mixRgb,
      makePreviewLevels: makePreviewLevels,
      maxPairOf: maxPairOf,
      meterPairOf: meterPairOf,
      spaceOf: spaceOf,
      themeVarDecls: themeVarDecls,
      mergeThemePatch: mergeThemePatch,
      indexFromClientX: indexFromClientX,
      stopCenterX: stopCenterX,
      thumbLeftCss: thumbLeftCss,
      bubblesFor: bubblesFor,
      EFFORT_BUBBLES: EFFORT_BUBBLES,
      playFloatingParticles: playFloatingParticles,
      seededUnit: seededUnit,
      PARTICLES: PARTICLES,
      PARTICLE_COUNT: PARTICLE_COUNT,
      PARTICLE_RADIUS: PARTICLE_RADIUS,
      HIGHLIGHT_PARTICLE_INDICES: HIGHLIGHT_PARTICLE_INDICES,
      interpolateParticleChannel: interpolateParticleChannel,
      readSettings: readSettings,
      resetSettings: resetSettings,
      writeSettings: writeSettings,
      normalizeSettings: normalizeSettings,
      schemaDefaults: schemaDefaults,
      visualDefaults: visualDefaults,
      PRESET_THEMES: PRESET_THEMES,
      PRESET_ZCODE_ID: PRESET_ZCODE_ID,
      PRESET_HS_ID: PRESET_HS_ID,
      DEFAULT_THEME_ID: DEFAULT_THEME_ID,
      presetTheme: presetTheme,
      normalizeTheme: normalizeTheme,
      flatToTheme: flatToTheme,
      themeToFlat: themeToFlat,
      effectiveVisual: effectiveVisual,
      SETTINGS_SCHEMA: SETTINGS_SCHEMA,
      SETTINGS_VERSION: SETTINGS_VERSION,
      SETTINGS_KEY: SETTINGS_KEY,
      SETTINGS_EVENT: SETTINGS_EVENT,
      installStyles: installStyles,
      LOCALE_NS: LOCALE_NS,
      DICTS: DICTS,
      t: t,
    };

    return module.exports;
  },
});
