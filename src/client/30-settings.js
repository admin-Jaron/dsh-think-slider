    /* ════════ 设置（主题模型 v3：结构开关 + 单一可调主题 + 内置 HS 触发）════════ */

    var SETTINGS_KEY = "dsh-think-slider.settings";
    var SETTINGS_EVENT = "dsh-think-slider:settings";
    var SETTINGS_VERSION = 3;

    /* 旧版键名 → 现行键名（v1 扁平配置的迁移表；normalize / flatToTheme 读取时自动映射） */
    var LEGACY_KEY_MAP = {
      menuSlider: "sliderOn",
      stops: "sliderStops",
      bubbles: "sliderBubbles",
      bubbleCount: "sliderBubbleCount",
      bubbleSpeed: "sliderBubbleSpeed",
      bubbleThreshold: "sliderBubbleThreshold",
      maxThreshold: "sliderGradientThreshold",
      maxFollow: "sliderGradientFollow",
      maxFrom: "sliderGradientFrom",
      maxTo: "sliderGradientTo",
      meterMode: "seatMeterMode",
      meterFrom: "seatMeterFrom",
      meterTo: "seatMeterTo",
      borderOn: "composerBorderOn",
      borderLight: "composerBorderLight",
      borderDark: "composerBorderDark",
      particlesOn: "composerParticlesOn",
      particleLight: "composerParticlesLight",
      particleDark: "composerParticlesDark",
    };

    /* ── 主题预设（内置两个；用户从中起步调样式，v1 不保存多份主题，见 CONFIG-DESIGN.md）──
     *  preset:zcode      = ZCode 观感：绿→蓝、无氛围装饰、12 颗气泡；
     *  preset:highspeed  = ZCode HighSpeed 观感：蓝→紫、全套氛围、32 颗气泡（默认起步）。 */
    var PRESET_ZCODE_ID = "preset:zcode";
    var PRESET_HS_ID = "preset:highspeed";
    var DEFAULT_THEME_ID = PRESET_HS_ID;
    var PRESET_THEMES = {
      "preset:zcode": {
        effort: { from: "#22c55e", to: "#4d93f8", space: "oklch" },
        maxGradient: { threshold: 100, follow: true, from: "#22c55e", to: "#4d93f8" },
        bubbles: { count: 12, speed: 1, threshold: 100 },
        meter: { mode: "follow", from: "#22c55e", to: "#4d93f8" },
        seat: { borderOn: false, borderLight: "#6041ff", borderDark: "#b392ff", glowOn: false },
        composer: { borderOn: false, borderLight: "#6041ff", borderDark: "#b392ff", glowOn: false,
          particlesOn: false, particlesLight: "#7453b0", particlesDark: "#b392ff" },
      },
      "preset:highspeed": {
        effort: { from: "#4d93f8", to: "#a855f7", space: "oklab" },
        maxGradient: { threshold: 100, follow: true, from: "#4d93f8", to: "#a855f7" },
        bubbles: { count: 32, speed: 1, threshold: 100 },
        meter: { mode: "follow", from: "#4d93f8", to: "#a855f7" },
        seat: { borderOn: true, borderLight: "#6041ff", borderDark: "#b392ff", glowOn: true },
        composer: { borderOn: true, borderLight: "#6041ff", borderDark: "#b392ff", glowOn: true,
          particlesOn: true, particlesLight: "#7453b0", particlesDark: "#b392ff" },
      },
    };

    function presetTheme(id) {
      return cloneTheme(PRESET_THEMES[id] || PRESET_THEMES[DEFAULT_THEME_ID]);
    }
    /** 主题深拷贝（预设起步与补丁合并共用；主题是纯 JSON 数据）。 */
    function cloneTheme(theme) { return JSON.parse(JSON.stringify(theme)); }
    function defaultTheme() { return presetTheme(DEFAULT_THEME_ID); }

    /* 结构开关（组件存在性）；视觉参数全部走 theme 字段（主题模型；纯配置插件，无自动切换） */
    var SETTINGS_SCHEMA = [
      { key: "seatThink", kind: "switch", group: "模型选框", label: "能量竖条", default: true },
      { key: "seatTextColor", kind: "switch", group: "模型选框", label: "档位名文字换色", default: true },
      { key: "sliderOn", kind: "switch", group: "菜单滑杆", label: "菜单推理档位滑杆", default: true },
      { key: "sliderStops", kind: "switch", group: "菜单滑杆", label: "档位圆点", default: true },
      { key: "sliderStopsHoverGrow", kind: "switch", group: "菜单滑杆", label: "圆点悬停放大", default: true },
      { key: "sliderBubbles", kind: "switch", group: "菜单滑杆", label: "气泡动效", default: true },
    ];

    function schemaDefaults() {
      var schema = SETTINGS_SCHEMA;
      var out = {};
      for (var i = 0; i < schema.length; i += 1) {
        var item = schema[i];
        if (item.default !== undefined) { out[item.key] = item.default; continue; }
        out[item.key] = item.kind === "switch" ? true : null;
      }
      out.activeThemeId = DEFAULT_THEME_ID;
      out.theme = defaultTheme();
      return out;
    }

    /* 视觉默认（扁平视图）= 默认主题（HighSpeed 预设）的投影：单一事实源，不再手抄一份表。
     *  命名规范：<组件><含义>：slider*（菜单滑杆）/ seat*（模型选框）/ composer*（聊天框）/ effort*（采样色尺）。
     *  sliderStopsHoverGrow 是结构开关（SETTINGS_SCHEMA），不在此表。 */
    var VISUAL_DEFAULTS = themeToFlat(presetTheme(DEFAULT_THEME_ID));
    function visualDefaults() { return Object.assign({}, VISUAL_DEFAULTS); }

    /* 主题规范化：逐字段校验（类型/范围/十六进制），坏值回落默认主题同名字段。 */
    function normalizeTheme(raw) {
      var theme = defaultTheme();
      if (!raw || typeof raw !== "object") return theme;
      var e = raw.effort && typeof raw.effort === "object" ? raw.effort : null;
      if (e !== null) {
        if (isValidHex(e.from)) theme.effort.from = e.from;
        if (isValidHex(e.to)) theme.effort.to = e.to;
        theme.effort.space = e.space === "oklab" || e.space === "oklch" || e.space === "srgb" ? e.space : theme.effort.space;
      }
      var mg = raw.maxGradient && typeof raw.maxGradient === "object" ? raw.maxGradient : null;
      if (mg !== null) {
        if (typeof mg.threshold === "number") theme.maxGradient.threshold = Math.max(0, Math.min(100, mg.threshold));
        if (typeof mg.follow === "boolean") theme.maxGradient.follow = mg.follow;
        if (isValidHex(mg.from)) theme.maxGradient.from = mg.from;
        if (isValidHex(mg.to)) theme.maxGradient.to = mg.to;
      }
      var b = raw.bubbles && typeof raw.bubbles === "object" ? raw.bubbles : null;
      if (b !== null) {
        if (typeof b.count === "number") theme.bubbles.count = clampNumber(Math.round(b.count), BUBBLE_COUNT_MIN, BUBBLE_COUNT_MAX);
        if (typeof b.speed === "number") theme.bubbles.speed = clampNumber(b.speed, BUBBLE_SPEED_MIN, BUBBLE_SPEED_MAX);
        if (typeof b.threshold === "number") theme.bubbles.threshold = Math.max(0, Math.min(100, b.threshold));
      }
      var m = raw.meter && typeof raw.meter === "object" ? raw.meter : null;
      if (m !== null) {
        theme.meter.mode = m.mode === "solid" || m.mode === "custom" ? m.mode : "follow";
        if (isValidHex(m.from)) theme.meter.from = m.from;
        if (isValidHex(m.to)) theme.meter.to = m.to;
      }
      var s = raw.seat && typeof raw.seat === "object" ? raw.seat : null;
      if (s !== null) {
        if (typeof s.borderOn === "boolean") theme.seat.borderOn = s.borderOn;
        if (isValidHex(s.borderLight)) theme.seat.borderLight = s.borderLight;
        if (isValidHex(s.borderDark)) theme.seat.borderDark = s.borderDark;
        if (typeof s.glowOn === "boolean") theme.seat.glowOn = s.glowOn;
      }
      var c = raw.composer && typeof raw.composer === "object" ? raw.composer : null;
      if (c !== null) {
        if (typeof c.borderOn === "boolean") theme.composer.borderOn = c.borderOn;
        if (isValidHex(c.borderLight)) theme.composer.borderLight = c.borderLight;
        if (isValidHex(c.borderDark)) theme.composer.borderDark = c.borderDark;
        if (typeof c.glowOn === "boolean") theme.composer.glowOn = c.glowOn;
        if (typeof c.particlesOn === "boolean") theme.composer.particlesOn = c.particlesOn;
        if (isValidHex(c.particlesLight)) theme.composer.particlesLight = c.particlesLight;
        if (isValidHex(c.particlesDark)) theme.composer.particlesDark = c.particlesDark;
      }
      return theme;
    }

    /* v1 旧键 / v2 现行键 → 值（现行键优先；flatToTheme 与 normalizeSettings 共用）。 */
    function pickWithLegacy(source, key) {
      if (source[key] !== undefined) return source[key];
      for (var oldKey in LEGACY_KEY_MAP) {
        if (LEGACY_KEY_MAP[oldKey] === key && source[oldKey] !== undefined) return source[oldKey];
      }
      return undefined;
    }

    /* v2 扁平视觉键 → 主题字段（一次性迁移；LEGACY_KEY_MAP 兼容 v1 键名）。
     *  任一视觉键在场即视为 v2 数据；值原样搬运，normalizeTheme 负责校验收口。 */
    function flatToTheme(raw) {
      if (!raw || typeof raw !== "object") return null;
      var pick = function (key) { return pickWithLegacy(raw, key); };
      var visualKeys = ["effortFrom", "effortTo", "effortSpace", "sliderGradientThreshold", "sliderGradientFollow",
        "sliderGradientFrom", "sliderGradientTo", "sliderBubbleCount", "sliderBubbleSpeed", "sliderBubbleThreshold",
        "seatMeterMode", "seatMeterFrom", "seatMeterTo", "seatBorderOn", "seatBorderLight", "seatBorderDark", "seatGlowOn",
        "composerBorderOn", "composerBorderLight", "composerBorderDark", "composerGlowOn",
        "composerParticlesOn", "composerParticlesLight", "composerParticlesDark"];
      var found = false;
      for (var i = 0; i < visualKeys.length; i += 1) {
        if (pick(visualKeys[i]) !== undefined) { found = true; break; }
      }
      if (!found) return null;
      return {
        effort: { from: pick("effortFrom"), to: pick("effortTo"), space: pick("effortSpace") },
        maxGradient: { threshold: pick("sliderGradientThreshold"), follow: pick("sliderGradientFollow"),
          from: pick("sliderGradientFrom"), to: pick("sliderGradientTo") },
        bubbles: { count: pick("sliderBubbleCount"), speed: pick("sliderBubbleSpeed"), threshold: pick("sliderBubbleThreshold") },
        meter: { mode: pick("seatMeterMode"), from: pick("seatMeterFrom"), to: pick("seatMeterTo") },
        seat: { borderOn: pick("seatBorderOn"), borderLight: pick("seatBorderLight"), borderDark: pick("seatBorderDark"), glowOn: pick("seatGlowOn") },
        composer: { borderOn: pick("composerBorderOn"), borderLight: pick("composerBorderLight"), borderDark: pick("composerBorderDark"),
          glowOn: pick("composerGlowOn"), particlesOn: pick("composerParticlesOn"),
          particlesLight: pick("composerParticlesLight"), particlesDark: pick("composerParticlesDark") },
      };
    }

    function normalizeSettings(raw) {
      var schema = SETTINGS_SCHEMA;
      var out = schemaDefaults();
      var source = (raw && typeof raw === "object") ? raw : {};
      // 旧键自动映射到现行键（v1 → v2 改名迁移；现行键优先于旧键）。
      var pick = function (key) { return pickWithLegacy(source, key); };
      for (var i = 0; i < schema.length; i += 1) {
        var item = schema[i];
        var value = pick(item.key);
        if (value === undefined) continue;
        if (item.kind === "switch" && typeof value === "boolean") out[item.key] = value;
      }
      out.activeThemeId = source.activeThemeId === PRESET_ZCODE_ID ? PRESET_ZCODE_ID : DEFAULT_THEME_ID;
      // 主题来源：显式 theme 优先 → v2 扁平键迁移 → 预设起步（主题跟选择器一致）
      if (source.theme && typeof source.theme === "object") out.theme = normalizeTheme(source.theme);
      else {
        var migrated = flatToTheme(source);
        if (migrated !== null) out.theme = normalizeTheme(migrated);
        else out.theme = presetTheme(out.activeThemeId);
      }
      return out;
    }

    /* 主题 → 扁平视觉视图（渲染层的派生形状：变量层/滑杆/席位/粒子等已验证管线不改，
     *  主题是唯一事实源，扁平只是渲染接缝的投影——见 CONFIG-DESIGN.md 生效链）。 */
    function themeToFlat(theme) {
      var t = theme && typeof theme === "object" ? theme : defaultTheme();
      return {
        effortFrom: t.effort.from, effortTo: t.effort.to, effortSpace: t.effort.space,
        sliderGradientThreshold: t.maxGradient.threshold, sliderGradientFollow: t.maxGradient.follow,
        sliderGradientFrom: t.maxGradient.from, sliderGradientTo: t.maxGradient.to,
        sliderBubbleCount: t.bubbles.count, sliderBubbleSpeed: t.bubbles.speed, sliderBubbleThreshold: t.bubbles.threshold,
        seatMeterMode: t.meter.mode, seatMeterFrom: t.meter.from, seatMeterTo: t.meter.to,
        seatBorderOn: t.seat.borderOn, seatBorderLight: t.seat.borderLight, seatBorderDark: t.seat.borderDark,
        seatGlowOn: t.seat.glowOn,
        composerBorderOn: t.composer.borderOn, composerBorderLight: t.composer.borderLight,
        composerBorderDark: t.composer.borderDark, composerGlowOn: t.composer.glowOn,
        composerParticlesOn: t.composer.particlesOn,
        composerParticlesLight: t.composer.particlesLight, composerParticlesDark: t.composer.particlesDark,
      };
    }

    /* 结构开关的扁平投影：settings → { 开关键: 布尔 }。 */
    function switchView(settings) {
      var out = {};
      for (var i = 0; i < SETTINGS_SCHEMA.length; i += 1) {
        var key = SETTINGS_SCHEMA[i].key;
        out[key] = settings ? settings[key] === true : true;
      }
      return out;
    }

    /* 生效视觉（纯配置插件）：恒为用户主题的扁平投影。WeakMap 按设置对象缓存：
     *  面板（settings）与详情卡片（draft）互不逐出，同一设置恒返回同一对象引用
     *  （effect 依赖 vc 整体对象，不抖动）。 */
    var EFFECTIVE_MEMO = new WeakMap();
    function effectiveVisual(settings) {
      var key = settings && typeof settings === "object" ? settings : null;
      var memo = key !== null ? EFFECTIVE_MEMO.get(key) : null;
      if (memo && memo.out) return memo.out;
      var theme = settings && settings.theme ? settings.theme : defaultTheme();
      var out = Object.assign({}, switchView(settings), themeToFlat(theme));
      if (key !== null) EFFECTIVE_MEMO.set(key, { out: out });
      return out;
    }

    var settingsCache = null;

    function readSettings() {
      if (settingsCache !== null) return settingsCache;
      var raw = null;
      try {
        if (typeof localStorage !== "undefined" && localStorage) raw = localStorage.getItem(SETTINGS_KEY);
      } catch (error) { /* 读不到用默认 */ }
      var parsed = null;
      try { parsed = raw ? JSON.parse(raw) : null; } catch (error) { parsed = null; }
      var out = normalizeSettings(parsed);
      out.v = SETTINGS_VERSION;
      settingsCache = out;
      return out;
    }

    /** theme 段级深合并：currentTheme 深拷贝后按段（effort/maxGradient/…）Object.assign——
     *  局部补丁不丢其余字段。写侧（writeSettings）与草稿侧（patchTheme）共用同一语义。 */
    function mergeThemePatch(currentTheme, patch) {
      var next = cloneTheme(currentTheme);
      for (var section in patch) {
        if (patch[section] && typeof patch[section] === "object" && next[section]) {
          Object.assign(next[section], patch[section]);
        }
      }
      return next;
    }

    function writeSettings(patch) {
      var cur = readSettings();
      var merged = Object.assign({}, cur);
      if (patch && typeof patch === "object") {
        if (patch.theme && typeof patch.theme === "object") {
          merged.theme = mergeThemePatch(cur.theme, patch.theme);
        }
        for (var k2 in patch) {
          if (Object.prototype.hasOwnProperty.call(patch, k2) && k2 !== "theme") merged[k2] = patch[k2];
        }
      }
      var next = normalizeSettings(merged);
      next.v = SETTINGS_VERSION;
      settingsCache = next;
      try {
        if (typeof localStorage !== "undefined" && localStorage) localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch (error) { /* 存不下只影响「下次还记不记得」 */ }
      try {
        if (typeof window !== "undefined" && typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
          window.dispatchEvent(new CustomEvent(SETTINGS_EVENT));
        }
      } catch (error) { /* 广播失败无妨 */ }
      return next;
    }

    /** 恢复默认（≠放弃）：立即把已保存配置整体重置为插件默认（写存储 + 广播重渲染），
     *  界面即刻回出厂观感、无需再点保存。放弃只丢草稿、不动已保存配置——
     *  两者只在「从未保存过」时结果恰好相同。 */
    function resetSettings() {
      return writeSettings(schemaDefaults());
    }
