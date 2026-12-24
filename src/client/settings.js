import { PACKAGE_ID } from "./prologue.js";
import { isValidHex, clampNumber, clampBubbleCount, BUBBLE_COUNT_MIN, clampBubbleSpeed, BUBBLE_SPEED_MIN, clampParticleFps } from "./validation.js";

/* ════════ 设置（主题模型 v3：结构开关 + 单一可调主题）════════ */

/* 存储键/广播事件名从包名派生——
   改包名时存储与事件键自动跟随，不会静默失联。 */
var SETTINGS_KEY = PACKAGE_ID + ".settings";
var SETTINGS_EVENT = PACKAGE_ID + ":settings";
var SETTINGS_VERSION = 3;

/* 旧版键名 → 现行键名（v1 扁平配置的迁移表；normalize / flatToTheme 读取时自动映射） */
var LEGACY_KEY_MAP = {
  menuSlider: "sliderOn",
  stops: "sliderStops",
  bubbles: "sliderBubbles",
  bubbleCount: "sliderBubbleCount",
  bubbleSpeed: "sliderBubbleSpeed",
  bubbleThreshold: "sliderBubbleThreshold",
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

/* 两个起始样式；不保存多份主题。内部 ID 保持兼容旧配置。 */
var PRESET_ZCODE_ID = "preset:zcode";
var PRESET_HS_ID = "preset:highspeed";
var DEFAULT_THEME_ID = PRESET_HS_ID;
var PRESET_THEMES = {
  "preset:zcode": {
    effort: { from: "#1e8a3e", to: "#2b7fff", fromDark: "#46bf72", toDark: "#2b7fff", mode: "solid", space: "oklch" },
    maxGradient: { follow: false, mode: "gradient", from: "#1e8a3e", to: "#2b7fff", fromDark: "#46bf72", toDark: "#2b7fff" },
    bubbles: { rhythm: "default", count: 12, speed: 1, threshold: 100, countFade: false, speedFade: false },
    meter: { mode: "follow", from: "#1e8a3e", to: "#2b7fff" },
    text: { mode: "follow", color: "#2b7fff" },
    menuText: { mode: "follow", color: "#2b7fff" },
    seat: { borderOn: false, borderLight: "#6041ff", borderDark: "#b392ff", glowOn: false, glowLight: "#6041ff", glowDark: "#b392ff" },
    composer: { borderOn: false, borderLight: "#6041ff", borderDark: "#b392ff", glowOn: false, glowLight: "#6041ff", glowDark: "#b392ff",
      particlesOn: false, particlesLight: "#7453b0", particlesDark: "#b392ff", particlesFps: 30 },
  },
  "preset:highspeed": {
    effort: { from: "#2b7fff", to: "#ad46ff", fromDark: "#2b7fff", toDark: "#ad46ff", mode: "solid", space: "oklab" },
    maxGradient: { follow: false, mode: "gradient", from: "#2b7fff", to: "#ad46ff", fromDark: "#2b7fff", toDark: "#ad46ff" },
    bubbles: { rhythm: "highspeed", count: 32, speed: 1, threshold: 100, countFade: false, speedFade: false },
    meter: { mode: "follow", from: "#2b7fff", to: "#ad46ff" },
    text: { mode: "follow", color: "#ad46ff" },
    menuText: { mode: "follow", color: "#ad46ff" },
    seat: { borderOn: true, borderLight: "#6041ff", borderDark: "#6041ff", glowOn: true, glowLight: "#6041ff", glowDark: "#a888f2" },
    composer: { borderOn: true, borderLight: "#6041ff", borderDark: "#6041ff", glowOn: true, glowLight: "#6041ff", glowDark: "#a888f2",
      particlesOn: true, particlesLight: "#7453b0", particlesDark: "#b392ff", particlesFps: 30 },
  },
};

function presetTheme(id) {
  return cloneTheme(PRESET_THEMES[id] || PRESET_THEMES[DEFAULT_THEME_ID]);
}
/** 主题深拷贝（预设起步与补丁合并共用；主题是纯 JSON 数据）。 */
function cloneTheme(theme) { return JSON.parse(JSON.stringify(theme)); }
function defaultTheme() { return presetTheme(DEFAULT_THEME_ID); }

/* 主题字段表（单一事实源：段 / 字段 / 扁平键 / 校验种类）——normalizeTheme（校验回落）、
 *  flatToTheme（v2 扁平迁移）、themeToFlat（渲染投影）三处消费同一张表：加/改字段只动
 *  这里一行（此前三处平行枚举曾漏改致「键名对不上恒走兜底」的真实 bug）。
 *  扁平键 = 投影键 = 迁移键；v1 旧键名经 LEGACY_KEY_MAP 仍按扁平键层兼容。
 *  校验类型见 THEME_VALIDATORS，数值和颜色校验由 validation 模块提供。 */
var THEME_FIELDS = [
  ["effort", "from", "effortFrom", "hex"],
  ["effort", "to", "effortTo", "hex"],
  ["effort", "fromDark", "effortFromDark", "hex"],
  ["effort", "toDark", "effortToDark", "hex"],
  ["effort", "space", "effortSpace", "space"],
  ["effort", "mode", "effortMode", "colorMode"],
  ["maxGradient", "follow", "sliderGradientFollow", "bool"],
  ["maxGradient", "from", "sliderGradientFrom", "hex"],
  ["maxGradient", "to", "sliderGradientTo", "hex"],
  ["maxGradient", "fromDark", "sliderGradientFromDark", "hex"],
  ["maxGradient", "toDark", "sliderGradientToDark", "hex"],
  ["maxGradient", "mode", "sliderGradientMode", "colorMode"],
  ["bubbles", "count", "sliderBubbleCount", "count"],
  ["bubbles", "rhythm", "sliderBubbleRhythm", "rhythm"],
  ["bubbles", "speed", "sliderBubbleSpeed", "speed"],
  ["bubbles", "threshold", "sliderBubbleThreshold", "pct"],
  ["bubbles", "countFade", "sliderBubbleCountFade", "bool"],
  ["bubbles", "speedFade", "sliderBubbleSpeedFade", "bool"],
  ["meter", "mode", "seatMeterMode", "mode"],
  ["meter", "from", "seatMeterFrom", "hex"],
  ["meter", "to", "seatMeterTo", "hex"],
  ["text", "mode", "seatTextMode", "textMode"],
  ["text", "color", "seatTextFixedColor", "hex"],
  ["menuText", "mode", "menuTextMode", "textMode"],
  ["menuText", "color", "menuTextFixedColor", "hex"],
  ["seat", "borderOn", "seatBorderOn", "bool"],
  ["seat", "borderLight", "seatBorderLight", "hex"],
  ["seat", "borderDark", "seatBorderDark", "hex"],
  ["seat", "glowOn", "seatGlowOn", "bool"],
  ["seat", "glowLight", "seatGlowLight", "hex"],
  ["seat", "glowDark", "seatGlowDark", "hex"],
  ["composer", "borderOn", "composerBorderOn", "bool"],
  ["composer", "borderLight", "composerBorderLight", "hex"],
  ["composer", "borderDark", "composerBorderDark", "hex"],
  ["composer", "glowOn", "composerGlowOn", "bool"],
  ["composer", "glowLight", "composerGlowLight", "hex"],
  ["composer", "glowDark", "composerGlowDark", "hex"],
  ["composer", "particlesOn", "composerParticlesOn", "bool"],
  ["composer", "particlesLight", "composerParticlesLight", "hex"],
  ["composer", "particlesDark", "composerParticlesDark", "hex"],
  ["composer", "particlesFps", "composerParticlesFps", "fps"],
];

/* 校验器（kind → 「校验通过才写」；不写 = 保持默认主题同名字段）：
 *  hex = #rrggbb 色串；bool = 布尔；pct = 百分比钳 0..100；space/mode = 枚举（非法值回落默认）；
 *  count/speed/fps = 气泡数量/速度/粒子帧率钳（validation 与渲染侧同一把尺）：越界钳入域；
 *  非数回落默认，count/speed 的非正数回落域下限，fps 的非正数回落默认值。 */
var THEME_VALIDATORS = {
  hex: function (value, theme, section, field) { if (isValidHex(value)) theme[section][field] = value; },
  bool: function (value, theme, section, field) { if (typeof value === "boolean") theme[section][field] = value; },
  pct: function (value, theme, section, field) { if (typeof value === "number") theme[section][field] = clampNumber(value, 0, 100); },
  space: function (value, theme, section, field) { if (value === "oklab" || value === "oklch" || value === "srgb") theme[section][field] = value; },
  mode: function (value, theme, section, field) { if (value === "solid" || value === "custom") theme[section][field] = value; },
  textMode: function (value, theme, section, field) { if (value === "solid") theme[section][field] = value; },
  colorMode: function (value, theme, section, field) { if (value === "level" || value === "gradient" || value === "solid") theme[section][field] = value; },
  rhythm: function (value, theme, section, field) { if (value === "default" || value === "highspeed") theme[section][field] = value; },
  count: function (value, theme, section, field) { if (typeof value === "number") theme[section][field] = clampBubbleCount(value, BUBBLE_COUNT_MIN); },
  speed: function (value, theme, section, field) { if (typeof value === "number") theme[section][field] = clampBubbleSpeed(value, BUBBLE_SPEED_MIN); },
  fps: function (value, theme, section, field) { if (typeof value === "number") theme[section][field] = clampParticleFps(value, theme[section][field]); },
};

/* 扁平默认投影（themeToFlat 单次派生）：visualDefaults 的默认值单一事实源，
   与 normalizeTheme 的回落值天然不漂移（同走默认主题）。 */
var VISUAL_DEFAULTS = themeToFlat(presetTheme(DEFAULT_THEME_ID));

/* 结构开关（组件存在性）；视觉参数全部走 theme 字段（主题模型；纯配置插件，无自动切换） */
var SETTINGS_SCHEMA = [
  { key: "seatThink", label: "{level}指示条", default: true },
  { key: "seatTextColor", label: "档位文字", default: true },
  { key: "menuTextColor", label: "档位文字", default: true },
  { key: "sliderOn", label: "档位滑杆", default: true },
  { key: "sliderStops", label: "档位圆点", default: true },
  { key: "sliderStopsHoverGrow", label: "悬停放大", default: true },
  { key: "sliderBubbles", label: "档位动效", default: true },
];

function schemaDefaults() {
  var schema = SETTINGS_SCHEMA;
  var out = {};
  for (var i = 0; i < schema.length; i += 1) out[schema[i].key] = schema[i].default;
  out.sliderMotion = "snap";
  out.seatOrder = "effort-meter-model";
  out.activeThemeId = DEFAULT_THEME_ID;
  out.theme = defaultTheme();
  return out;
}

/* 视觉默认（扁平视图）= 默认主题（HighSpeed 预设）的投影（定义见上方 VISUAL_DEFAULTS）：
 *  单一事实源，不再手抄一份表。命名规范：<组件><含义>：slider*（菜单滑杆）/ seat*（模型选择器）/
 *  composer*（输入框）/ effort*（采样色尺）。sliderStopsHoverGrow 是结构开关（SETTINGS_SCHEMA），不在此表。 */
function visualDefaults() { return Object.assign({}, VISUAL_DEFAULTS); }

/* 主题规范化：逐字段校验（类型/范围/十六进制），坏值回落默认主题同名字段（count/speed 非正数回落域下限）。
 *  字段清单与校验种类 = THEME_FIELDS / THEME_VALIDATORS（与迁移、投影同一张表）；
 *  段不是对象时整段跳过（同 v3 语义）。 */
function normalizeTheme(raw) {
  var theme = defaultTheme();
  if (!raw || typeof raw !== "object") return theme;
  for (var i = 0; i < THEME_FIELDS.length; i += 1) {
    var spec = THEME_FIELDS[i];
    var section = raw[spec[0]];
    if (!section || typeof section !== "object") continue;
    var value = section[spec[1]];
    if (value === undefined) continue;
    THEME_VALIDATORS[spec[3]](value, theme, spec[0], spec[1]);
  }
  // 旧配置只有一组颜色：复制到深色并按渐变解释，保留用户原来的外观。
  if (raw.effort && typeof raw.effort === "object") {
    if (raw.effort.mode === undefined) theme.effort.mode = "gradient";
    if (raw.effort.fromDark === undefined && isValidHex(raw.effort.from)) theme.effort.fromDark = theme.effort.from;
    if (raw.effort.toDark === undefined && isValidHex(raw.effort.to)) theme.effort.toDark = theme.effort.to;
  }
  if (raw.maxGradient && typeof raw.maxGradient === "object") {
    if (raw.maxGradient.fromDark === undefined && isValidHex(raw.maxGradient.from)) theme.maxGradient.fromDark = theme.maxGradient.from;
    if (raw.maxGradient.toDark === undefined && isValidHex(raw.maxGradient.to)) theme.maxGradient.toDark = theme.maxGradient.to;
  }
  // 旧配置的辉光由描边色派生；缺少新字段时沿用原颜色（composer 的 borderDark 无效时
  // 先置为旧版默认 #b392ff，辉光深色随之回落到同一个值）。
  ["seat", "composer"].forEach(function (name) {
    var source = raw[name];
    if (!source || typeof source !== "object") return;
    if (name === "composer" && source.glowDark === undefined && !isValidHex(source.borderDark)) {
      theme.composer.borderDark = "#b392ff";
    }
    if (source.glowLight === undefined) theme[name].glowLight = theme[name].borderLight;
    if (source.glowDark === undefined) theme[name].glowDark = theme[name].borderDark;
  });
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
 *  任一视觉键在场即视为 v2 数据；值原样搬运，normalizeTheme 负责校验收口。
 *  键路径 = THEME_FIELDS 的扁平键（与投影同一张表，不手抄第二份）。 */
function flatToTheme(raw) {
  if (!raw || typeof raw !== "object") return null;
  var pick = function (key) { return pickWithLegacy(raw, key); };
  var found = false;
  for (var i = 0; i < THEME_FIELDS.length; i += 1) {
    if (pick(THEME_FIELDS[i][2]) !== undefined) { found = true; break; }
  }
  if (!found) return null;
  var theme = {};
  for (var j = 0; j < THEME_FIELDS.length; j += 1) {
    var spec = THEME_FIELDS[j];
    if (!theme[spec[0]]) theme[spec[0]] = {};
    theme[spec[0]][spec[1]] = pick(spec[2]);
  }
  return theme;
}

function validSeatOrder(value) {
  if (typeof value !== "string") return false;
  var parts = value.split("-");
  return parts.length === 3 && ["model", "effort", "meter"].every(function (part) { return parts.indexOf(part) >= 0; });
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
    if (typeof value === "boolean") out[item.key] = value;
  }
  out.sliderMotion = source.sliderMotion === "follow" ? "follow" : "snap";
  out.seatOrder = validSeatOrder(source.seatOrder) ? source.seatOrder : "effort-meter-model";
  out.activeThemeId = source.activeThemeId === PRESET_ZCODE_ID ? PRESET_ZCODE_ID : DEFAULT_THEME_ID;
  // 主题来源：显式 theme 优先 → v2 扁平键迁移 → 预设起步（主题跟选择器一致）
  if (source.theme && typeof source.theme === "object") out.theme = normalizeTheme(source.theme);
  else {
    var migrated = flatToTheme(source);
    if (migrated !== null) out.theme = normalizeTheme(migrated);
    else out.theme = presetTheme(out.activeThemeId);
  }
  // 旧配置没有节奏字段时，沿用原先由样式预设决定的节奏。
  var storedRhythm = source.theme && source.theme.bubbles ? source.theme.bubbles.rhythm : source.sliderBubbleRhythm;
  if (storedRhythm !== "default" && storedRhythm !== "highspeed") {
    out.theme.bubbles.rhythm = out.activeThemeId === PRESET_ZCODE_ID ? "default" : "highspeed";
  }
  return out;
}

/* 主题 → 扁平视觉视图（渲染层的派生形状：变量层/滑杆/席位/粒子等已验证管线不改，
 *  主题是唯一事实源，扁平只是渲染接缝的投影——见 CONFIG-DESIGN.md 生效链）。
 *  键 = THEME_FIELDS 的扁平键同序投影（表即键序的单一事实源）。 */
function themeToFlat(theme) {
  var t = theme && typeof theme === "object" ? theme : defaultTheme();
  var out = {};
  for (var i = 0; i < THEME_FIELDS.length; i += 1) {
    out[THEME_FIELDS[i][2]] = t[THEME_FIELDS[i][0]][THEME_FIELDS[i][1]];
  }
  return out;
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
  if (key !== null) {
    var memo = EFFECTIVE_MEMO.get(key);
    if (memo) return memo;
  }
  var theme = settings && settings.theme ? settings.theme : defaultTheme();
  var out = Object.assign({}, switchView(settings), themeToFlat(theme), { sliderMotion: settings && settings.sliderMotion === "follow" ? "follow" : "snap", seatOrder: settings && validSeatOrder(settings.seatOrder) ? settings.seatOrder : "effort-meter-model" });
  if (key !== null) EFFECTIVE_MEMO.set(key, out);
  return out;
}

var settingsCache = null;
var settingsRaw = null;

function readSettings() {
  var raw = null;
  try {
    if (typeof localStorage !== "undefined" && localStorage) raw = localStorage.getItem(SETTINGS_KEY);
  } catch (error) {
    if (settingsCache !== null) return settingsCache;
  }
  if (settingsCache !== null && raw === settingsRaw) return settingsCache;
  var parsed = null;
  try { parsed = raw ? JSON.parse(raw) : null; } catch (error) { parsed = null; }
  var out = normalizeSettings(parsed);
  out.v = SETTINGS_VERSION;
  settingsCache = out;
  settingsRaw = raw;
  return out;
}

/** theme 段级深合并：currentTheme 深拷贝后按段（effort/maxGradient/…）Object.assign——
 *  局部补丁不丢其余字段。写侧（writeSettings）与草稿派生（SettingsEditor 合并 changes.theme）共用同一语义。 */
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
  var raw = JSON.stringify(next);
  if (typeof localStorage === "undefined" || !localStorage) throw new Error("Storage unavailable");
  localStorage.setItem(SETTINGS_KEY, raw);
  settingsCache = next;
  settingsRaw = raw;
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

export { DEFAULT_THEME_ID, PRESET_HS_ID, PRESET_THEMES, PRESET_ZCODE_ID, SETTINGS_EVENT, SETTINGS_KEY, SETTINGS_SCHEMA, effectiveVisual, mergeThemePatch, presetTheme, readSettings, resetSettings, visualDefaults, writeSettings };
