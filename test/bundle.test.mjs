/**
 * dsh-think-slider — 离线断言套件
 *
 * 两层：
 *   1. **包形状**：bundle 标记、package.json / cordis.patch.yml / locale / icon 齐全；
 *   2. 源码算法、样式、词典和 DOM 桥的离线断言；其余测试执行实际打包产物。
 *
 * 桥与组件的完整 DOM 行为以「装进真宿主 + 真机验证」为准；这里守纯数学、
 * 共存让位、桩件冒烟（挂载 → 加高 → 还原 → 席能量条）。
 */
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { BUNDLE_MARKERS } from "../lib/contract.js";
import { check, section, finish, BUNDLE, evaluateBundle, makeRequireShim, makeEl, makeSpan, makeSnapshot, FIVE_LEVELS } from "./helpers.mjs";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
// 旧的源码级断言以源码原文为输入；运行时行为由实际打包文件的集成测试覆盖。
const sourceFiles = ["prologue", "i18n", "styles", "settings", "settings-store", "model-data", "validation", "algorithms", "directory", "commit", "seat-indicator", "bridge", "particles", "slider-visual", "slider-control", "think-runtime", "session-hooks", "components", "settings-row", "preview", "settings-editor", "settings-card", "wiring",
  "observable", "react-commit", "preview-session", "preview-host-styles", "host-style-observer", "entry"];
// 去 import/export 时按「到第一个分号」匹配，多行 import 列表也整段剥掉
const SOURCE = sourceFiles.map(name => readFileSync(join(ROOT, "src/client", name + ".js"), "utf8")
  .replace(/^import [\s\S]*?;\n/gm, "").replace(/^export \{[\s\S]*?\};\n/gm, "")
  .split("\n").map(line => line ? "    " + line : line).join("\n")).join("\n");
const plugin = evaluateBundle(BUNDLE, {}, makeRequireShim(createRequire(import.meta.url)("react-dom")));


/* ───────────────────────── 1. 包形状 ───────────────────────── */

section("包形状");
{
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  check("package.json: name = dsh-think-slider", pkg.name === "dsh-think-slider");
  check("package.json: version 0.6.1", pkg.version === "0.6.1");
  check("package.json: engines.dsh 只声明下限（无上限）", pkg.engines?.dsh === ">=0.3.0-rc.3");
  check("package.json: 声明了 dsh.bundle.patch", pkg.dsh?.bundle?.patch === "./cordis.patch.yml");
  check("package.json: 声明了 web 客户端", pkg.dsh?.client?.platform === "web");
  check("package.json: inject 声明 locale 服务（官方 i18n 规范）",
    Array.isArray(pkg.dsh?.client?.inject) && pkg.dsh.client.inject.includes("@deepseek-ai/dsh-client-locale"));
  check("package.json: inject 声明使用的 UI 基元",
    pkg.dsh?.client?.inject?.includes("@deepseek-ai/dsh-client-ui-primitives"));
  check("package.json: exports 含 ./client", typeof pkg.exports?.["./client"] === "string");
  for (const rel of ["lib/index.js", "lib/client.js", "cordis.patch.yml", "locale/zh.json", "locale/en.json", "icon.svg", "LICENSE", "README.md", "README.en.md"]) {
    check(`文件存在: ${rel}`, existsSync(join(ROOT, rel)));
  }
  const patch = readFileSync(join(ROOT, "cordis.patch.yml"), "utf8");
  check("cordis.patch.yml: insert 了 dsh-think-slider", /insert/.test(patch) && /dsh-think-slider/.test(patch));
  check("locale meta 与官方语种对齐（8 个 JSON 全部有效）",
    ["zh", "en", "ja", "es", "fr", "de", "ru", "pt"].every((lang) => {
      try {
        const locale = JSON.parse(readFileSync(join(ROOT, "locale", lang + ".json"), "utf8"));
        return typeof locale.meta?.title === "string" && locale.meta.title.length > 0 &&
          typeof locale.meta?.description === "string" && locale.meta.description.length > 0;
      } catch (error) { return false; }
    }));
  const icon = readFileSync(join(ROOT, "icon.svg"), "utf8");
  check("icon.svg: 是 svg 且非空", icon.trim().startsWith("<svg") && icon.length > 100);
  check("icon.svg: 渐变 id 用本插件 dts 命名空间", !icon.includes("zshs"));

  // 处女原则：发布面（files 清单 + 双语 README）零社区插件出处痕迹；共存类名不算出处
  {
    const published = [
      join(ROOT, "lib", "index.js"), join(ROOT, "lib", "client.js"),
      join(ROOT, "cordis.patch.yml"), join(ROOT, "icon.svg"),
      join(ROOT, "README.md"), join(ROOT, "README.en.md"),
      ...["zh", "en", "ja", "es", "fr", "de", "ru", "pt"].map((l) => join(ROOT, "locale", l + ".json")),
    ];
    const traces = [];
    for (const file of published) {
      const hit = readFileSync(file, "utf8").match(/dsh-slider-effort|dsh-codex-effort-slider|zsh-high-speed|Microqian/);
      if (hit) traces.push(file.split("/").pop() + "：" + hit[0]);
    }
    check("发布面零社区插件出处痕迹（处女原则）", traces.length === 0, traces.join("；"));
  }

  // 宿主半边的静态审计标志（lib/contract.js 的 BUNDLE_MARKERS 单一事实源，
  // scripts/build.mjs 与 lib/index.js 的 auditClientBundle 校验的是同一份清单）
  for (const marker of BUNDLE_MARKERS) {
    check(`bundle: 契约标志 ${JSON.stringify(marker)}`, BUNDLE.includes(marker));
  }
  check("bundle: 导出 inject（六服务：slots/sessions/modelDirectories/remote/remote:session/locale）",
    JSON.stringify(plugin.inject) === JSON.stringify(["slots", "sessions", "modelDirectories", "remote", "remote:session", "locale"]));
  check("bundle: 词典注册进 DSH locale 服务（register + bind）",
    SOURCE.includes("ctx.locale.register(LOCALE_NS, DICTS)") && SOURCE.includes("ctx.locale.bind(LOCALE_NS)"));
  check("bundle: 语种与官方对齐（zh/en/ja/es/fr/de/ru/pt）",
    SOURCE.includes('zh: identityDict(null)') && SOURCE.includes("en: DICT_EN") &&
    ["ja", "es", "fr", "de", "ru", "pt"]
      .every((c) => SOURCE.includes(`identityDict(DICT_${c.toUpperCase()})`)));
  check("bundle: 中文即源键（en 词典有翻译、zh 恒等映射构造器在场）",
    SOURCE.includes('"档位滑杆": "Level slider"') &&
    SOURCE.includes('"样式预设": "Style preset"') &&
    SOURCE.includes("function identityDict"));
  check("快捷设置面板已移除（右键/长按不再劫持，配置统一走详情页卡片）",
    !SOURCE.includes("contextmenu") && !SOURCE.includes("installSettingsUi") &&
    !SOURCE.includes("dts-set") && !SOURCE.includes("长按"));
  check("bundle: 插件详情页设置卡片（plugins.bundle.config 插槽）",
    SOURCE.includes('"plugins.bundle.config"') && SOURCE.includes("PluginSettingsCard"));
  check("bundle: 详情页卡片含实时预览（假档位 + 同一渲染函数；档位 ± 步进器 1~6）",
    SOURCE.includes("function SliderPreview") && SOURCE.includes("makePreviewLevels") &&
    SOURCE.includes("sliderVisualNodes") && SOURCE.includes("setShape"));
  check("bundle: 自己的样式命名空间 .dts-slider / .dts-seat",
    SOURCE.includes("dts-slider") && SOURCE.includes("dts-seat"));
  check("bundle: 不含 effort 滑块插件的注入类名（避免同场误认）",
    !SOURCE.includes('className: "sse-inline"') && !SOURCE.includes('className: "ces-inline"') &&
    !SOURCE.includes('id: "dsh-codex-effort-slider"') && !SOURCE.includes('id: "dsh-slider-effort"'));
  check("bundle: 共存守卫在场（.ces-inline / .sse-inline 都查）",
    SOURCE.includes("foreignSliderIn") && SOURCE.includes(".ces-inline") && SOURCE.includes(".sse-inline"));
  // 结构性守卫：客户端半边绝不挂宿主事件监听（ctx.on）——消息注入整条路不存在
  check("bundle: 不挂宿主事件（无 ctx.on）", !SOURCE.includes("ctx.on("));
  check("bundle: 拖拽自接管指针（preventDefault + setPointerCapture；原生 range 在官方菜单行里拖不动）",
    SOURCE.includes("setPointerCapture") && SOURCE.includes("preventDefault"));
  check("bundle: 会话和预览使用通用滑杆交互和渲染",
    SOURCE.includes("function useSliderInteraction") && SOURCE.includes("function SliderControl") &&
    SOURCE.includes("function useThinkSurface"));
}

/* ───────────────── 真求值抽取（测试的就是产物）───────────────── */

function extractConstants(text, names) {
  const declarations = names.map((name) => {
    const match = new RegExp(`var ${name} = ([^;]+);`).exec(text);
    if (!match) throw new Error(`产物里找不到常量 ${name}`);
    return `var ${name} = ${match[1]};`;
  });
  const source = declarations.join("\n");
  const body = `${source}\nreturn { ${names.join(", ")} };`;
  return Function(`"use strict";\n${body}`)();
}

function extractFunction(text, name) {
  const head = `function ${name}(`;
  const start = text.indexOf(head);
  if (start < 0) throw new Error(`产物里找不到函数 ${name}`);
  let depth = 0;
  const i = text.indexOf("{", start);
  for (let j = i; j < text.length; j += 1) {
    const ch = text[j];
    const next = text[j + 1];
    if (ch === "/" && next === "/") { j = text.indexOf("\n", j); continue; }
    if (ch === "/" && next === "*") { j = text.indexOf("*/", j) + 1; continue; }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      j += 1;
      while (j < text.length && text[j] !== quote) {
        if (text[j] === "\\") j += 1;
        j += 1;
      }
      continue;
    }
    if (ch === "{") depth += 1;
    else if (ch === "}") { depth -= 1; if (depth === 0) return text.slice(start, j + 1); }
  }
  throw new Error(`${name} 的函数体没有闭合`);
}

/* 词典源段（i18n 抽取的三处消费共用同一切片锚点，锚点字符串只此一份；
   从 PACKAGE_ID 起——LOCALE_NS 是它的别名，切片需自带定义）。 */
const DICT_SRC = SOURCE.slice(SOURCE.indexOf("var PACKAGE_ID = "), SOURCE.indexOf("function t(key, params)"));
/* SETTINGS_SCHEMA 声明的正则切片（schema 段与 i18n label 校验段共用）。 */
const SCHEMA_SRC_RE = /var SETTINGS_SCHEMA = \[[\s\S]*?\n    \];/;

const constantNames = [
  "PACKAGE_ID", "HOST_DARK_ATTR",
  "PRESET_HS_ID",
  "NO_THOUGHT_LEVEL_VALUES", "EFFORT_BUBBLES",
  "PARTICLE_COUNT", "PARTICLE_SPRITE_SIZE", "PARTICLE_RADIUS",
  "HIGHLIGHT_PARTICLE_RADIUS", "HIGHLIGHT_PARTICLE_BLUR",
  "HIGHLIGHT_PARTICLE_INDICES", "PARTICLE_CHANNEL_TIMES",
  // 跨 JS/CSS 共享常量（prologue；CSS 拼接与几何/钳制计算引用；派生串在 AMBIENCE_MS 之后声明）
  "THUMB_W_PX", "STOP_INSET_PX", "PARTICLE_FADE_MS", "AMBIENCE_MS", "AMBIENCE_EASE", "AMBIENCE_BEZIER",
  // 气泡可配域（algorithms；normalizeTheme 与 bubblesFor 共用）
  "BUBBLE_COUNT_MIN", "BUBBLE_COUNT_MAX", "BUBBLE_SPEED_MIN", "BUBBLE_SPEED_MAX", "BUBBLE_SPEED_STEP",
  "PARTICLE_FPS_MIN", "PARTICLE_FPS_MAX",
  // CSS 收编常量（styles；宿主选择器收口与 fg 混色百分比，规则拼接引用）
  "FG_TINT_LIGHT_PCT", "FG_TINT_DARK_PCT",
  "SEAT_HOSTS", "AMBIENCE_HOSTS", "PREVIEW_STAGE_SCOPE", "PREVIEW_DARK_SCOPE",
];
const C = extractConstants(SOURCE, constantNames);
const fns = [
  "normalizeThoughtText", "isNoThoughtLevel", "thoughtDisplay",
  "sliderFraction", "fillWidthCss", "thumbLeftCss", "bubblesFor", "clampNumber",
  "clampBubbleCount", "clampBubbleSpeed",
  "modelOf", "levelsOf", "resolveLevels", "effectiveEffortId", "indexOfLevel",
  "seededUnit", "lerpNumber", "interpolateParticleChannel",
].map((name) => extractFunction(SOURCE, name)).join("\n\n");

// 粒子表整块原样求值（96 颗的构建逻辑与产物零差异）
const particlesBlock = /var PARTICLES = Array\.from\(\{ length: PARTICLE_COUNT \}[\s\S]*?\n    \}\);/.exec(SOURCE)?.[0]
  ?? (() => { throw new Error("产物里找不到 PARTICLES 表"); })();

// 抽出的函数引用的大写常量必须都声明过（漏一个整包 ReferenceError）
{
  const declared = new Set(constantNames);
  const BUILTINS = new Set(["Math", "JSON", "Object", "String", "Array", "Number", "Boolean", "Date", "RegExp", "Error", "Infinity", "NaN", "Function", "Promise", "EPSILON"]);
  const referenced = new Set();
  for (const match of fns.matchAll(/\b([A-Z][A-Z0-9_]{2,})\b/g)) referenced.add(match[1]);
  const missing = [...referenced].filter((name) => !declared.has(name) && !BUILTINS.has(name));
  check("抽出的函数引用的常量全部声明", missing.length === 0, missing.join("、"));
}

const evalConsts = constantNames.map((n) => `var ${n} = ${JSON.stringify(C[n])};`).join("\n");
const lib = Function(`"use strict";\n${evalConsts}\n${particlesBlock}\n${fns}\nreturn { isNoThoughtLevel, thoughtDisplay, sliderFraction, fillWidthCss, thumbLeftCss, bubblesFor, modelOf, levelsOf, resolveLevels, effectiveEffortId, indexOfLevel, seededUnit, lerpNumber, interpolateParticleChannel, PARTICLES, EFFORT_BUBBLES, HIGHLIGHT_PARTICLE_INDICES, PARTICLE_CHANNEL_TIMES, NO_THOUGHT_LEVEL_VALUES };`)();

/* ───────────────── 3. 关闭档语义 + Think 能量条 ───────────────── */

section("关闭档语义 + Think 能量条");
const LEVELS_5 = FIVE_LEVELS;
check("ZCode 关闭档词表（off/disabled/false/no/none/nothink/no-think/no_think）",
  JSON.stringify(lib.NO_THOUGHT_LEVEL_VALUES) === JSON.stringify(["disabled", "false", "no", "none", "nothink", "no-think", "no_think", "off"]));
check("off / disabled / no-think 都是关闭档（大小写不敏感）",
  lib.isNoThoughtLevel({ id: "off" }) && lib.isNoThoughtLevel({ id: "Disabled" }) && lib.isNoThoughtLevel({ id: "NO-THINK" }));
check("low/max 不是关闭档", !lib.isNoThoughtLevel({ id: "low" }) && !lib.isNoThoughtLevel({ id: "max" }));
{
  const d = lib.thoughtDisplay(LEVELS_5, "high");
  check("指示条与滑杆按相同档位位置计数：high = 3/4", Math.abs(d.meterPct - 75) < 1e-9 && d.filled === true);
  check("fraction = 思考档线性分数（竖条/文字/胶囊采样共用的一把尺；off/未填充 = 0、单思考档 = 1）",
    Math.abs(d.fraction - 2 / 3) < 1e-12 &&
    lib.thoughtDisplay(LEVELS_5, "off").fraction === 0 &&
    lib.thoughtDisplay(LEVELS_5, "low").fraction === 0 &&
    lib.thoughtDisplay(LEVELS_5, "max").fraction === 1 &&
    lib.thoughtDisplay(LEVELS_5.slice(1, 2), "low").fraction === 1);
  check("含 Off 时 Low / Medium / High 与滑杆同为 25% / 50% / 75%",
    ["low", "medium", "high"].every((id, i) => lib.thoughtDisplay(LEVELS_5, id).meterPct === (i + 1) * 25));
  check("3 档全思考时中档 = 50%", lib.thoughtDisplay(LEVELS_5.slice(1, 4), "medium").meterPct === 50);
  check("max = 100%", Math.abs(lib.thoughtDisplay(LEVELS_5, "max").meterPct - 100) < 1e-9);
  check("off = 0%（且不 filled）", lib.thoughtDisplay(LEVELS_5, "off").meterPct === 0 && lib.thoughtDisplay(LEVELS_5, "off").filled === false);
  check("未知档位 label = —", lib.thoughtDisplay(LEVELS_5, "nope").label === "—");
  check("3 档全思考最低档 = 0%", lib.thoughtDisplay(LEVELS_5.slice(1, 4), "low").meterPct === 0);
}

/* ───────────────── 4. 滑杆几何（ZCode 公式）───────────────── */

section("滑杆几何");
check("fraction = index/(n-1)；单档拉满；零档 0",
  Math.abs(lib.sliderFraction(2, 4) - 2 / 3) < 1e-12 && lib.sliderFraction(0, 1) === 1 && lib.sliderFraction(3, 0) === 0);
check("fill 宽从圆心起算：calc(14px + (100% - 28px) * f)",
  lib.fillWidthCss(0.5) === "calc(14px + (100% - 28px) * 0.5)");
check("thumb left：calc((100% - 28px) * f)",
  lib.thumbLeftCss(0) === "calc((100% - 28px) * 0)" && lib.thumbLeftCss(1) === "calc((100% - 28px) * 1)");

/* ───────────────── 5. 气泡动效（原表移植）───────────────── */

section("气泡动效");
check("原表 12 颗（缺省数量 = 原表条数）", lib.EFFORT_BUBBLES.length === 12 && lib.bubblesFor().length === 12);
check("原表时长 2.6–3.6s（区间）", lib.EFFORT_BUBBLES.every((b) => b.duration >= 2.6 && b.duration <= 3.6));
check("速度倍率范围 0.2–4×、步进 0.1×", C.BUBBLE_SPEED_MIN === 0.2 && C.BUBBLE_SPEED_MAX === 4 && C.BUBBLE_SPEED_STEP === 0.1);
check("气泡速度为 NaN 时使用默认倍率", JSON.stringify(lib.bubblesFor({ speed: NaN })) === JSON.stringify(lib.bubblesFor()));
{
  const highspeed = lib.bubblesFor({ rhythm: "highspeed", count: 32, speed: 1 });
  const fast = lib.bubblesFor({ rhythm: "highspeed", count: 32, speed: 4 });
  check("HighSpeed 逐颗使用官方周期、错峰及共用形状",
    highspeed.every((bubble, i) => Math.abs(bubble.duration - (8 + i % 5) / 10) < 1e-12 &&
      Math.abs(bubble.delay + i * 0.137) < 1e-12 && bubble.top === lib.EFFORT_BUBBLES[i % 12].top && bubble.size === lib.EFFORT_BUBBLES[i % 12].size));
  check("HighSpeed 倍速同步缩放周期和错峰，4×不受额外时长下限限制",
    fast.every((bubble, i) => Math.abs(bubble.duration - highspeed[i].duration / 4) < 1e-12 &&
      Math.abs(bubble.delay - highspeed[i].delay / 4) < 1e-12) && fast[0].duration === 0.2);
}
{
  const normal = lib.bubblesFor();
  const count5 = lib.bubblesFor({ count: 5, speed: 1 });
  const count20 = lib.bubblesFor({ count: 20, speed: 1 });
  const fast = lib.bubblesFor({ count: 12, speed: 2 });
  const slowest = lib.bubblesFor({ count: 12, speed: 0.2 });
  const fastest = lib.bubblesFor({ count: 12, speed: 4 });
  check("配置生效：数量覆盖（1~48 钳制）、模板循环、速度倍率缩放时长",
    count5.length === 5 &&
    count20.length === 20 &&
    lib.bubblesFor({ count: 99 }).length === 48 &&
    count20[15].top === normal[3].top &&
    fast[0].duration === normal[0].duration / 2 &&
    fast[0].delay === normal[0].delay / 2 &&
    Math.abs(slowest[3].duration - 18) < 1e-12 &&
    Math.abs(fastest[3].duration - 0.9) < 1e-12 &&
    Math.abs(lib.bubblesFor({ speed: 0.01 })[3].duration - 18) < 1e-12 &&
    Math.abs(lib.bubblesFor({ speed: 99 })[3].duration - 0.9) < 1e-12 &&
    JSON.stringify(lib.bubblesFor()) === JSON.stringify(normal));
  check("动效及配色共用条件，包含开关、位置和减少动态效果",
    SOURCE.includes("function sliderBubblesOn(vc, display)") &&
    SOURCE.includes("vc.sliderOn === true && vc.sliderBubbles === true && vc.motionReduced !== true") &&
    SOURCE.includes("display.sliderPct >= vc.sliderBubbleThreshold") &&
    SOURCE.includes("function effectPairActive(vc, display)") && SOURCE.includes("return vc.sliderGradientFollow === false && sliderBubblesOn(vc, display);") &&
    SOURCE.includes("bubblesFor({ rhythm: vc.sliderBubbleRhythm, speed: vc.sliderBubbleSpeed, count: vc.sliderBubbleCount })"));
  check("气泡播放时长按实际动画层距离缩放：速度倍率与预览/会话共用",
    SOURCE.includes("useBubbleDistanceDuration") &&
    SOURCE.includes('animationDuration: "calc(" + spec.duration + "s * var(--dts-bubble-distance, 1))"') &&
    SOURCE.includes('animationDelay: "calc(" + spec.delay + "s * var(--dts-bubble-distance, 1))"') &&
    SOURCE.includes("width / BUBBLE_REF_WIDTH_PX"));
  check("气泡轨道为整轨宽、时长只按轨道宽换算（拖动不抽搐）",
    SOURCE.includes(".dts-slider__bubble{position:absolute;left:0;width:100cqw;") &&
    !SOURCE.includes(".dts-slider__bubble{position:absolute;left:0;right:0;") &&
    SOURCE.includes("root.getBoundingClientRect().width") &&
    SOURCE.includes("ro.observe(root);") &&
    !SOURCE.includes("distanceNode"));
}
{
  const P = Function(`${extractFunction(SOURCE, "clampNumber")}
${extractFunction(SOURCE, "fracOf")}
${extractFunction(SOURCE, "bubbleFlowProgress")}
${extractFunction(SOURCE, "bubbleFlowRate")}
${extractFunction(SOURCE, "bubbleRevealThresholds")}
var BUBBLE_REVEAL_WINDOW = 0.22, GOLDEN_RATIO = 0.6180339887498949;
return { bubbleFlowProgress, bubbleFlowRate, bubbleRevealThresholds };`)();
  check("递减进度：阈值处 0、最高档 1；阈值 100 时只有最高档为 1；越界钳制",
    P.bubbleFlowProgress(50, 50) === 0 && P.bubbleFlowProgress(75, 50) === 0.5 && P.bubbleFlowProgress(100, 50) === 1 &&
    P.bubbleFlowProgress(99, 100) === 0 && P.bubbleFlowProgress(100, 100) === 1 &&
    P.bubbleFlowProgress(-5, 50) === 0 && P.bubbleFlowProgress(120, 50) === 1);
  check("流速倍率 = p²：阈值档位 0、最高档 1，越界钳制，无额外参数",
    P.bubbleFlowRate(0) === 0 && P.bubbleFlowRate(0.5) === 0.25 && P.bubbleFlowRate(1) === 1 &&
    P.bubbleFlowRate(2) === 1 && P.bubbleFlowRate(-1) === 0 && P.bubbleFlowRate.length === 1);
  check("显现阈值：首颗 0、末颗 = 1 − 窗宽、互不相同，先显现的 8 颗铺满四个区段",
    (() => {
      const t = P.bubbleRevealThresholds(32);
      const sorted = [...t].sort((a, b) => a - b);
      const first8 = t.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).slice(0, 8).map((pair) => pair[1]);
      return t.length === 32 && new Set(t).size === 32 && sorted[0] === 0 && Math.abs(sorted[31] - 0.78) < 1e-9 &&
        new Set(first8.map((i) => Math.floor(i / 8))).size === 4 && JSON.stringify(P.bubbleRevealThresholds(1)) === "[0]";
    })());
  check("低档递减接缝：根节点变量 + CSS 侧 clamp、playbackRate 按元素缓存、两种拖动方式都回传连续比例、八语种文案",
    SOURCE.includes(".dts-slider__bubbleDot{display:block;border-radius:9999px;background:#fff;transition:opacity 200ms ease-out}") &&
    SOURCE.includes('"clamp(0, calc((var(--dts-bubble-reveal, 1) - "') &&
    SOURCE.includes("anims[a].playbackRate = rate") &&
    SOURCE.includes("}, opts.onDragFraction);") &&
    !SOURCE.includes("speedMin") && !SOURCE.includes(".dts-card__hint") &&
    ["低档减少气泡", "低档降低速度"].every((k) => SOURCE.split(JSON.stringify(k) + ":").length - 1 === 7));
}

/* ───────────────── 6. 档位解析（官方目录面）───────────────── */

section("档位解析");
{
  const snapshot = makeSnapshot({ name: "GLM-5.3", defaultEffort: "medium" });
  const levels = lib.levelsOf(snapshot);
  check("从快照解析档位（官方 id + 显示名）", levels.length === 5 && levels[1].name === "Low");
  check("modelOf 命中且拿到显示名", lib.modelOf(snapshot)?.name === "GLM-5.3");
  check("生效档位 id：显式设置优先", lib.effectiveEffortId(snapshot) === "high");
  check("无显式设置时使用目录声明的默认档位",
    lib.effectiveEffortId({ current: { provider: "p1", model: "m1" }, groups: snapshot.groups }) === "medium");
  check("抗瞬时为空：同模型空列表用缓存兜底",
    lib.resolveLevels([], "p1\u0000m1", { key: "p1\u0000m1", levels }) === levels);
  const cache = { key: "p1\u0000m1", levels };
  check("加载期间保留档位，目录就绪后的空列表清除缓存",
    lib.resolveLevels([], cache.key, cache, "loading") === levels &&
    lib.resolveLevels([], cache.key, cache, "ready").length === 0 && cache.levels.length === 0 &&
    lib.resolveLevels([], cache.key, cache, "loading").length === 0);
  const emptyCurrentCache = { key: "p1\u0000m1", levels };
  check("就绪且无当前模型时清除旧档位", lib.resolveLevels([], null, emptyCurrentCache, "ready").length === 0 && emptyCurrentCache.levels.length === 0);
  check("模型真换了不复用旧缓存", lib.resolveLevels([], "p9\u0000m9", { key: "p1\u0000m1", levels }).length === 0);
}

/* ───────────────── 8. 漂浮粒子（固定种子）───────────────── */

section("漂浮粒子（ZCode floating-particles 原表）");
{
  check("96 颗（ZCode PARTICLE_COUNT）", lib.PARTICLES.length === 96 && C.PARTICLE_COUNT === 96);
  check("半径 1px、高亮 1.5px、辉光 7、sprite 24（原表常量）",
    C.PARTICLE_RADIUS === 1 && C.HIGHLIGHT_PARTICLE_RADIUS === 1.5 &&
    C.HIGHLIGHT_PARTICLE_BLUR === 7 && C.PARTICLE_SPRITE_SIZE === 24);
  check("高亮下标是 ZCode 原表（1,22,42,56,57,74,90）",
    JSON.stringify(lib.HIGHLIGHT_PARTICLE_INDICES) === JSON.stringify([1, 22, 42, 56, 57, 74, 90]) &&
    lib.PARTICLES.filter((p) => p.highlight).length === 7);
  check("seededUnit 同参恒定且落在 [0,1)",
    lib.seededUnit(5, 2) === lib.seededUnit(5, 2) && lib.seededUnit(0, 1) >= 0 && lib.seededUnit(0, 1) < 1);
  check("每颗参数都在原表区间（周期 6.4–11.2s、起点 94–100%、升浮 72–136px、漂移 ±18、摆动 ±8、相位 ≤2.6s）",
    lib.PARTICLES.every((p) =>
      p.cycleDuration >= 6.4 && p.cycleDuration <= 11.2 &&
      p.startTop >= 94 && p.startTop <= 100 &&
      -p.yKeys[4] >= 72 && -p.yKeys[4] <= 136 &&
      p.xKeys[4] >= -18 && p.xKeys[4] <= 18 &&
      p.xKeys[1] >= -2.8 && p.xKeys[1] <= 2.8 &&
      p.phaseOffset >= 0 && p.phaseOffset <= 2.6));
  check("不透明度区间：高亮 0.82–0.98、普通 0.4–0.72",
    lib.PARTICLES.every((p) => p.highlight
      ? p.opacityKeys[1] >= 0.82 && p.opacityKeys[1] <= 0.98
      : p.opacityKeys[1] >= 0.4 && p.opacityKeys[1] <= 0.72));
  check("通道插值：关键点精确命中（t=0 → 首、t=0.12 → 第二、t=0.25 → 中点 1.5；t=1 不在定义域内，实际进度恒 <1）",
    lib.interpolateParticleChannel(0, [0, 1, 2, 3, 4]) === 0 &&
    lib.interpolateParticleChannel(0.12, [0, 1, 2, 3, 4]) === 1 &&
    Math.abs(lib.interpolateParticleChannel(0.25, [0, 1, 2, 3, 4]) - 1.5) < 1e-9);
}

/* ───────────────── 9. 设置 schema ───────────────── */

section("设置 schema（主题模型 v3）");
{
  const start = SOURCE.indexOf("var SETTINGS_KEY =");
  const end = SOURCE.search(/\/\* ═+ 纯函数/);   // banner 的 ═ 数量不恒定，用正则定位下一模块
  const settingsSrc = SOURCE.slice(start, end);
  check("设置模块可整段抽取（schema + 预设 + 主题纯函数 + 生效视觉 + 存取）",
    settingsSrc.includes("var SETTINGS_SCHEMA") && settingsSrc.includes("var PRESET_THEMES") &&
    settingsSrc.includes("function normalizeSettings") && settingsSrc.includes("function effectiveVisual") &&
    settingsSrc.includes("function writeSettings"));
  const schemaSrc = SCHEMA_SRC_RE.exec(settingsSrc)?.[0] ?? "";
  const keys = [...schemaSrc.matchAll(/key: "([a-zA-Z]+)"/g)].map((m) => m[1]);
  const wanted = ["seatThink", "seatTextColor", "menuTextColor", "sliderOn", "sliderStops", "sliderStopsHoverGrow", "sliderBubbles"];
  check("结构开关都在 schema（纯结构开关；旧 HS/渐变/粒子/描边开关退役）",
    wanted.every((k) => keys.includes(k)) &&
    !keys.includes("highSpeed") && !keys.includes("maxGradient") &&
    !keys.includes("menuSlider") && !keys.includes("stops") && !keys.includes("bubbles") &&
    !keys.includes("hsSeatGlow") && !keys.includes("hsComposerGlow") && !keys.includes("hsParticles"));
  check("seatThink 排第一（结构开关的显性位置）", keys[0] === "seatThink");
  // normalizeTheme 引用 algorithms 的 clampNumber/气泡钳制与域常量（跨模块共享一把尺）——注入声明
  const bubbleConsts = ["BUBBLE_COUNT_MIN", "BUBBLE_COUNT_MAX", "BUBBLE_SPEED_MIN", "BUBBLE_SPEED_MAX", "BUBBLE_SPEED_STEP", "PARTICLE_FPS_MIN", "PARTICLE_FPS_MAX"]
     .map((n) => `var ${n} = ${JSON.stringify(C[n])};`).join("\n");
  // SETTINGS_KEY/SETTINGS_EVENT 从包名派生（settings 复用 prologue 的单一包名来源）
  const env = Function("localStorage", `"use strict";
var PACKAGE_ID = ${JSON.stringify(C.PACKAGE_ID)};
${extractFunction(SOURCE, "isValidHex")}
${extractFunction(SOURCE, "clampNumber")}
${extractFunction(SOURCE, "clampBubbleCount")}
${extractFunction(SOURCE, "clampBubbleSpeed")}
${extractFunction(SOURCE, "clampParticleFps")}
${bubbleConsts}
${settingsSrc}
return { normalizeSettings, schemaDefaults, SETTINGS_SCHEMA, VISUAL_DEFAULTS, visualDefaults, PRESET_THEMES, presetTheme, normalizeTheme, flatToTheme, themeToFlat, effectiveVisual, SETTINGS_VERSION, DEFAULT_THEME_ID, PRESET_ZCODE_ID, PRESET_HS_ID, resetSettings };`)({ getItem: () => null, setItem: () => {} });
  const out = env.normalizeSettings({ sliderOn: "yes", sliderStops: false, unknown: 1 });
  check("布尔开关只收布尔、非法值回默认", out.sliderOn === true && out.sliderStops === false);
  const full = env.normalizeSettings(null);
  check("无设置 → 全默认（结构开关全开 + HighSpeed 预设主题）",
    full.seatThink === true && full.seatTextColor === true && full.menuTextColor === true && full.sliderOn === true &&
    full.sliderStops === true && full.sliderStopsHoverGrow === true && full.sliderBubbles === true &&
    full.activeThemeId === env.PRESET_HS_ID &&
    full.theme.effort.from === "#2b7fff" && full.theme.effort.to === "#ad46ff" && full.theme.effort.mode === "solid" && full.theme.effort.space === "oklab" &&
    full.theme.maxGradient.follow === false &&
    full.theme.bubbles.count === 32 && full.theme.bubbles.speed === 1 && full.theme.bubbles.threshold === 100 &&
    full.theme.meter.mode === "follow" && full.theme.seat.borderOn === true && full.theme.seat.glowOn === true &&
    full.theme.composer.borderOn === true && full.theme.composer.glowOn === true && full.theme.composer.particlesOn === true &&
    full.theme.composer.borderLight === "#6041ff" && full.theme.composer.particlesLight === "#7453b0");
  check("主题是唯一事实源：themeToFlat(HighSpeed 预设) 与 visualDefaults 逐值相等（渲染投影零偏差）",
    (() => {
      const flat = env.themeToFlat(env.presetTheme(env.PRESET_HS_ID));
      const vd = env.visualDefaults();
      const flatKeys = Object.keys(flat);
      return flatKeys.length === Object.keys(vd).length &&
        Object.keys(vd).every((k) => flat[k] === vd[k]) && flatKeys.every((k) => typeof flat[k] !== "object");
    })());
  const zc = env.PRESET_THEMES[env.PRESET_ZCODE_ID];
  check("ZCode 预设 = 普通观感（绿→蓝 oklch、无氛围装饰、12 颗气泡）",
    zc.effort.from === "#1e8a3e" && zc.effort.fromDark === "#46bf72" && zc.effort.to === "#2b7fff" && zc.effort.mode === "solid" && zc.maxGradient.follow === false && zc.effort.space === "oklch" &&
    zc.bubbles.count === 12 && zc.seat.borderOn === false && zc.seat.glowOn === false &&
    zc.composer.borderOn === false && zc.composer.glowOn === false && zc.composer.particlesOn === false);
  check("v2 扁平视觉键 → 主题字段迁移（v1 旧键名同样收口）",
    (() => {
      const m = env.normalizeSettings({ effortFrom: "#112233", borderOn: false, meterMode: "solid", maxThreshold: 50, bubbleCount: 12, stops: false });
      return m.theme.effort.from === "#112233" && m.theme.composer.borderOn === false &&
        m.theme.meter.mode === "solid" &&
        m.theme.bubbles.count === 12 && m.sliderStops === false &&
        env.normalizeSettings({ borderOn: true, composerBorderOn: false }).theme.composer.borderOn === false;
    })());
  check("主题坏值收口：非法 hex 回落默认、数量/速度/阈值钳制",
    (() => {
      const bad = env.normalizeSettings({ theme: { effort: { from: "nope", to: "#aabbcc" }, bubbles: { count: 999, speed: 9, threshold: -5 } } });
      return bad.theme.effort.from === "#2b7fff" && bad.theme.effort.to === "#aabbcc" &&
        bad.theme.bubbles.count === 48 && bad.theme.bubbles.speed === 4 && bad.theme.bubbles.threshold === 0 &&
        env.normalizeSettings({ theme: { bubbles: { speed: 0.25 } } }).theme.bubbles.speed === 0.3;
    })());
  check("低档递减默认关闭（原有样式），只有两个布尔开关",
    (() => {
      const d = env.normalizeSettings(null).theme.bubbles;
      const bad = env.normalizeSettings({ theme: { bubbles: { countFade: "yes", speedFade: true, speedMin: 5 } } }).theme.bubbles;
      return d.countFade === false && d.speedFade === false && !("speedMin" in d) &&
        bad.countFade === false && bad.speedFade === true && !("speedMin" in bad);
    })());
  check("粒子帧率默认 30（ZCode 原值），钳 10–30 取整，非法值回落",
    env.normalizeSettings(null).theme.composer.particlesFps === 30 &&
    env.normalizeSettings({ theme: { composer: { particlesFps: 99 } } }).theme.composer.particlesFps === 30 &&
    env.normalizeSettings({ theme: { composer: { particlesFps: 1 } } }).theme.composer.particlesFps === 10 &&
    env.normalizeSettings({ theme: { composer: { particlesFps: 24.6 } } }).theme.composer.particlesFps === 25 &&
    env.normalizeSettings({ theme: { composer: { particlesFps: "x" } } }).theme.composer.particlesFps === 30);
  check("竖条配色三态：follow / solid / custom；非法值回跟随",
    env.normalizeSettings({ theme: { meter: { mode: "solid" } } }).theme.meter.mode === "solid" &&
    env.normalizeSettings({ theme: { meter: { mode: "custom" } } }).theme.meter.mode === "custom" &&
    env.normalizeSettings({ theme: { meter: { mode: "nope" } } }).theme.meter.mode === "follow");
  check("旧主题默认文字跟随，固定文字色可保存并拒绝非法模式或颜色", (() => {
    const old = env.normalizeSettings({ theme: { effort: { from: "#123456" } } });
    const fixed = env.normalizeSettings({ theme: { text: { mode: "solid", color: "#abcdef" } } });
    const invalid = env.normalizeSettings({ theme: { text: { mode: "custom", color: "bad" } } });
    return old.theme.text.mode === "follow" && fixed.theme.text.mode === "solid" &&
      env.effectiveVisual(fixed).seatTextFixedColor === "#abcdef" && invalid.theme.text.mode === "follow" &&
      invalid.theme.text.color === "#ad46ff";
  })());
  check("缺少菜单文字开关时使用新默认值，菜单与选框文字独立", (() => {
    const old = env.normalizeSettings({ theme: { text: { mode: "solid", color: "#abcdef" } } });
    const configured = env.normalizeSettings({ menuTextColor: true, theme: { menuText: { mode: "solid", color: "#123456" }, text: { mode: "solid", color: "#abcdef" } } });
    return old.menuTextColor === true && old.theme.text.color === "#abcdef" &&
      configured.menuTextColor === true && configured.theme.menuText.color === "#123456" && configured.theme.text.color === "#abcdef";
  })());
  check("无既有主题数据 → 主题跟预设选择器（选 ZCode 即 ZCode 观感起步）",
    env.normalizeSettings({ activeThemeId: "preset:zcode" }).theme.effort.from === "#1e8a3e");
  check("高速预设输入框描边与辉光使用独立亮暗色", (() => {
    const c = env.schemaDefaults().theme.composer;
    return c.borderLight === "#6041ff" && c.borderDark === "#6041ff" &&
      c.glowLight === "#6041ff" && c.glowDark === "#a888f2";
  })());
  check("旧描边色迁移为对应辉光色，明确设置的辉光不被覆盖", (() => {
    const old = env.normalizeSettings({ theme: { seat: { borderLight: "#123456", borderDark: "#234567" },
      composer: { borderLight: "#345678", borderDark: "#456789" } } });
    const partial = env.normalizeSettings({ theme: { composer: { glowOn: true } } });
    const custom = env.normalizeSettings({ theme: { composer: { borderLight: "#123456", borderDark: "#234567", glowLight: "#abcdef", glowDark: "#fedcba" } } });
    const flat = env.normalizeSettings({ borderLight: "#556677", borderDark: "#667788" });
    return old.theme.seat.glowLight === "#123456" && old.theme.seat.glowDark === "#234567" &&
      old.theme.composer.glowLight === "#345678" && old.theme.composer.glowDark === "#456789" &&
      partial.theme.composer.borderDark === "#b392ff" && partial.theme.composer.glowDark === "#b392ff" &&
      custom.theme.composer.glowLight === "#abcdef" && custom.theme.composer.glowDark === "#fedcba" &&
      flat.theme.composer.glowLight === "#556677" && flat.theme.composer.glowDark === "#667788";
  })());
  check("旧颜色迁移时两种外观都保留原色，独立深色字段可保存", (() => {
    const old = env.normalizeSettings({ theme: { effort: { from: "#123456", to: "#abcdef" } } });
    const custom = env.normalizeSettings({ theme: { effort: { from: "#123456", to: "#abcdef", fromDark: "#010203", toDark: "#040506" } } });
    return old.theme.effort.fromDark === "#123456" && old.theme.effort.toDark === "#abcdef" &&
      custom.theme.effort.fromDark === "#010203" && custom.theme.effort.toDark === "#040506";
  })());
  check("旧自定义动效色迁移到亮暗两套，旧渐变位置不再独立生效", (() => {
    const old = env.normalizeSettings({ theme: { effort: { from: "#123456", to: "#abcdef" },
      maxGradient: { follow: false, from: "#112233", to: "#445566", threshold: 20 }, bubbles: { threshold: 80 } } });
    return old.theme.effort.mode === "gradient" && old.theme.maxGradient.mode === "gradient" &&
      old.theme.maxGradient.fromDark === "#112233" && old.theme.maxGradient.toDark === "#445566" &&
      !Object.hasOwn(old.theme.maxGradient, "threshold") && old.theme.bubbles.threshold === 80;
  })());
  check("节奏独立保存，缺失或非法时按预设回退", (() => {
    const selected = env.normalizeSettings({ activeThemeId: "preset:highspeed", theme: { bubbles: { rhythm: "default" } } });
    return env.effectiveVisual(selected).sliderBubbleRhythm === "default" &&
      env.normalizeSettings({ activeThemeId: "preset:zcode", theme: { bubbles: { count: 4 } } }).theme.bubbles.rhythm === "default" &&
      env.normalizeSettings({ activeThemeId: "preset:highspeed", theme: { bubbles: { rhythm: "bad" } } }).theme.bubbles.rhythm === "highspeed";
  })());
  const s = env.normalizeSettings({ theme: { effort: { from: "#22c55e", to: "#4d93f8", space: "oklch" } } });
  const norm = env.effectiveVisual(s);
  check("生效视觉（纯配置插件）：恒为用户主题的扁平投影（无模型判定、无触发参数）",
    norm.effortFrom === "#22c55e" && norm.effortTo === "#4d93f8" && norm.effortSpace === "oklch");
  check("结构开关透传进扁平投影（渲染层管线不改）",
    env.effectiveVisual(env.normalizeSettings({ sliderStops: false })).sliderStops === false);
  check("memo：同一设置返回同一对象引用（vc 作为 effect 依赖不抖动）",
    env.effectiveVisual(s) === norm);
  check("恢复默认：整份设置立即重置为插件默认（复用 writeSettings 写路径；与「放弃」只丢草稿不同）",
    (() => {
      const r = env.resetSettings();
      return r.theme.effort.from === "#2b7fff" && r.theme.bubbles.count === 32 && r.theme.bubbles.speed === 1 &&
        r.activeThemeId === env.PRESET_HS_ID && r.sliderStops === true &&
        r.v === env.SETTINGS_VERSION;
    })());
}

/* ───────────────── 10. CSS（真求值）──────────────────────── */

section("CSS");
{
  const start = SOURCE.indexOf("var CSS = [");
  const end = SOURCE.indexOf('].join("\\n");', start);
  // CSS 数组引用 prologue 的共享常量拼接（与几何/淡出时长同源）与辉光/混色派生函数
  // ——eval 前注入声明（派生串常量从求值后的 C 取值，天然带上了 AMBIENCE_MS）
  const cssConstNames = [
    "STOP_INSET_PX", "THUMB_W_PX", "PARTICLE_FADE_MS", "AMBIENCE_MS", "AMBIENCE_EASE", "AMBIENCE_BEZIER",
    "FG_TINT_LIGHT_PCT", "FG_TINT_DARK_PCT", "HOST_DARK_ATTR",
    "SEAT_HOSTS", "AMBIENCE_HOSTS", "PREVIEW_STAGE_SCOPE", "PREVIEW_DARK_SCOPE",
  ];
  const cssConsts = cssConstNames.map((n) => `var ${n} = ${JSON.stringify(C[n])};`).join("\n");
  const cssFns = ["fourLayerGlow", "innerGlow", "fgTint"].map((n) => extractFunction(SOURCE, n)).join("\n");
  const fourLayerGlow = Function(`"use strict";\n${extractFunction(SOURCE, "fourLayerGlow")}\nreturn fourLayerGlow;`)();
  const css = Function(`"use strict";\n${cssConsts}\n${cssFns}\nreturn ${SOURCE.slice(start + "var CSS = ".length, end + '].join("\\n")'.length)};`)();
  check("CSS 求值成功且无拼接残留", typeof css === "string" && css.length > 3000 && !css.includes('" +'));
  check("预览粘顶偏移走运行时父级测定（--dts-sticky-top，缺省 0px），矮屏兜底保留",
    css.includes(".dts-preview{position:sticky;top:var(--dts-sticky-top,0px)") &&
    css.includes("@media (max-height:600px){.dts-preview{position:relative}}"));
  check("辉光组合变量在使用元素计算，跟随暗色和预览局部颜色（宿主清单经 :is() 收口为单一来源）",
    !/:root\{[^}]*--dts-(?:z|seat)-glow-shadow:/.test(css) &&
    css.includes(":is(button,.dts-preview__seat)[data-dts-seat-glow='1']{--dts-seat-glow-shadow:") &&
    css.includes(":is([data-composer-card],.dts-preview__composer)[data-dts-glow='1']{--dts-z-glow-shadow:"));
  check("输入框内层辉光跟随独立辉光色（innerGlow 单一来源，会话/预览同一条规则）",
    (css.match(/inset 0 0 24px color-mix\(in srgb,var\(--dts-composer-glow,#6041ff\) 3%,transparent\)/g) || []).length === 1);
  // 孤儿 ( ) { } 不会报错,只会让声明乃至后续规则静默失效——竖条 transition 就这样
  // 带着多余右括号连发两版,肉眼与断言都没抓到。逐条规则机器校验,杜绝再犯。
  {
    const badLines = css.split("\n").filter((line) => {
      let p = 0, b = 0;
      for (const ch of line) {
        if (ch === "(") p += 1; else if (ch === ")") p -= 1;
        else if (ch === "{") b += 1; else if (ch === "}") b -= 1;
      }
      return p !== 0 || b !== 0;
    });
    check("CSS 每条规则括号自平衡（孤儿括号曾让竖条 transition 连发两版静默失效）",
      badLines.length === 0, badLines.map((l) => l.slice(0, 80)).join("；"));
  }
  // ZCode composer-thought-slider 一比一的几何与时序
  check("轨道：top 4px / 高 24px；thumb 28px top 2px",
    css.includes("top:4px;height:24px") && css.includes("top:2px;width:28px;height:28px"));
  check("fill/thumb 在拖动和点击时保留 ZCode 短过渡",
    css.includes("transition:width 120ms ease-out,background-color 200ms ease-out") &&
    css.includes("transition:left 120ms ease-out") &&
    !css.includes(".dts-slider[data-dragging='true'] .dts-slider__fill") &&
    !css.includes(".dts-slider[data-dragging='true'] .dts-slider__thumb"));
  check("MAX 渐变走配置变量（渐变色对 + 色彩空间整串进 --dts-max-grad，::before 只消费变量；HS 专用变量已随自动切换移除）",
    css.includes("background:var(--dts-base-grad,") && css.includes("background:var(--dts-max-grad,") &&
    !css.includes("max-grad-hs") &&
    !css.includes("var(--dts-purple)"));
  check("档位圆点：filled 白 0.3、hover 放大 1.75（由 sliderStopsHoverGrow 开关在数据侧门控）",
    css.includes("[data-filled='true']{background:#fff;opacity:0.3}") && css.includes("transform:scale(1.75)") &&
    SOURCE.includes("vc.sliderStopsHoverGrow !== false && options.hoveredIndex === s"));
  check("气泡流 keyframes（translateX 104% → -4%，15%/80% 平台）",
    css.includes("@keyframes dts-bubble-flow") && css.includes("translateX(104%)") && css.includes("translateX(-4%)"));
  check("disabled 半透明 + focus 环", css.includes("[data-disabled='true']{opacity:0.5}") && css.includes(":has(input:focus-visible)"));
  // 拖拽：插件自接管指针，range 上有 touch-action:none
  check("档位指示条与滑杆使用相同的 120ms 过渡",
    css.includes("transition:height 120ms ease-out"));

  check("模型选择器描边/辉光分体（组合选择器枚举三态，box-shadow 不互相盖；四层辉光经 fourLayerGlow 单一来源派生，选框与输入框各有辉光颜色变量；席位宿主清单 :is() 收口）",
    css.includes(":is(button,.dts-preview__seat)[data-dts-seat='1']:not([data-dts-seat-glow='1']){box-shadow:inset 0 0 0 1px var(--dts-seat-border,#6041ff)") &&
    css.includes(":is(button,.dts-preview__seat)[data-dts-seat-glow='1']:not([data-dts-seat='1']){box-shadow:var(--dts-seat-glow-shadow)") &&
    css.includes(":is(button,.dts-preview__seat)[data-dts-seat='1'][data-dts-seat-glow='1']{box-shadow:inset 0 0 0 1px var(--dts-seat-border,#6041ff),var(--dts-seat-glow-shadow)") &&
    css.includes("--dts-seat-glow-shadow:" + fourLayerGlow("var(--dts-seat-glow,#6041ff)")) &&
    css.includes("--dts-z-glow-shadow:" + fourLayerGlow("var(--dts-composer-glow,#6041ff)")) &&
    !css.includes("--dts-z-glow-01:") && !css.includes("--dts-seat-glow-01:") &&
    css.includes("transition:box-shadow " + C.AMBIENCE_MS + "ms ease"));
  check("亮/暗两套描边 token（#6041ff / #b392ff）；死变量 --dts-z-border / --dts-accent 已清除",
    css.includes("--dts-composer-border:#6041ff") && css.includes("--dts-seat-border:#b392ff") &&
    !css.includes("--dts-z-border") && !css.includes("--dts-accent"));
  check("席按钮迷你能量条在场", css.includes(".dts-seat__meter") && css.includes(".dts-seat__meterFill"));
  check("档位指示条 = 镜像滑杆填充（MAX 整条渐变 / 非 MAX 采样纯色；经内联背景下发；height/background 同 display/color 一样先比较再写）",
    css.includes(".dts-seat__meterFill{position:absolute;bottom:0;left:0;width:100%;border-radius:9999px;height:var(--dts-meter-height,0%);background:var(--dts-meter-background,var(--dts-success))") &&
    !css.includes(".dts-seat__meterFill[data-max") &&
    SOURCE.includes("background: meterBackgroundFor(vc, display)") &&
    SOURCE.includes('seatMeterBgRecord.sync(fill.style, "background", typeof data.color === "string" ? data.color : "");') &&
    SOURCE.includes('setStyleIfChanged(fill.style, "height", clampNumber(data.pct, 0, 100) + "%");'));
  check("胶囊填充色同步颜色区间（用户设计）：非(MAX+渐变) = 采样纯色，思考档线性尺（与文字同源）",
    SOURCE.includes("background: filled ? mixColor(colorT, vc.effortFrom, vc.effortTo, vc.effortSpace) : undefined") &&
    SOURCE.includes("var colorT = display.fraction;") &&
    css.includes("transition:width 120ms ease-out,background-color 200ms ease-out") &&
    (css.match(/background-color 200ms ease-out/g) ?? []).length >= 2);   // 滑杆 fill + 竖条 fill
  check("档位名文字换色：textColor 采样实色单独下发（独立开关 seatTextColor；渐变串绝不进 color）",
    SOURCE.includes("textColor: vc.seatTextMode === \"solid\" ? vc.seatTextFixedColor : mixColor(display.fraction, pair.from, pair.to, vc.effortSpace)") &&
    SOURCE.includes('var color = typeof data.textColor === "string" ? data.textColor : "";') &&
    !SOURCE.includes("tStyle.color = data.color"));
  check("会话切换（DSH 原地换 sessionId 不重挂组件）：目录按 sid 重建、三条视效由桥创建期补发统一重放",
    SOURCE.includes("return ctx && sessionId !== null ? createDirectoryAccess(ctx, sessionId, timers) : null;") &&
    SOURCE.includes("useBridgePush(bridgeRef, [vc, levelCount, presentation], function (bridge) {") &&
    SOURCE.includes("[vc.composerBorderOn, vc.composerGlowOn]") &&
    // 桥 effect 创建期从渲染期存好的 ref 补发当期数据（换会话桥重建后 lastSeatData/
    // lastComposerAmbience 归零，由这里覆盖——deps 不再手工补 sessionId/isPrimary 生命周期键）
    SOURCE.includes("bridge.setSeatThink(options.seatModelRef.current);") &&
    SOURCE.includes("bridge.setComposerAmbience(ambienceDataRef.current);") &&
    SOURCE.includes("[enabled, io.scopeKey, paletteKey, io.hostKey]") &&
    SOURCE.includes("[options.levelCount, options.vc.sliderOn, options.isPrimary]") &&
    SOURCE.includes("if (committedIndex >= 0) lastValidIndexRef.current = committedIndex;"));
  check("旧版全局辉光与底色字段不再消费；组件使用独立颜色且底色跟宿主",
    !SOURCE.includes("vc.glowOn") && !SOURCE.includes("vc.glowLight") && !SOURCE.includes("vc.glowDark") &&
    !SOURCE.includes("vc.surfaceLight") && !SOURCE.includes("vc.surfaceDark") &&
    !SOURCE.includes("--dts-composer-surface"));
  check("每个输入框独立选主，同一输入框的重复实例可接管",
    SOURCE.includes("var composerPanels = new WeakMap();") &&
    SOURCE.includes("group[0].primary = true; group[0].setPrimary(true);") &&
    !SOURCE.includes("__dtsLivePanels"));
  check("锚点恒渲染 + 非主实例在桥的 anchor 访问器被拦（return null 在 hooks 后会弄乱 hook 顺序）",
    SOURCE.includes("claimPanel(panel, composerFromAnchor(anchor)) ? anchor : null") &&
    !SOURCE.includes("if (!isPrimary) return null;"));
  check("粒子画布：固定回退定位 + 壳内层级（-1/-2，波已删，粒子在内容之下）",
    css.includes(".dts-canvas{position:fixed;z-index:60;pointer-events:none}") &&
    css.includes(".dts-canvas--layer{position:absolute;left:0;top:0;z-index:-1;border-radius:inherit}") &&
    css.includes(".dts-canvas--layer--deep{z-index:-2}") &&
    css.includes(".dts-canvas--particles{opacity:0;transition:opacity 444ms"));
  check("主题变量单一事实源：themeVarDecls + scopedThemeVarsCss 同时供给会话（applyThemeVars 的 :root + body 暗块）与预览（舞台亮块 + data-dts-appearance 暗块），预览观感不漂移",
    SOURCE.includes("function themeVarDecls") &&
    SOURCE.includes("function scopedThemeVarsCss") &&
    SOURCE.includes('scopedThemeVarsCss(themeVarDecls(vc), ":root")') &&
    SOURCE.includes("scopedThemeVarsCss(themeVarDecls(baseVc), PREVIEW_STAGE_SCOPE, PREVIEW_DARK_SCOPE)"));
  check("range 拖拽自接管（touch-action:none + 防选中）", css.includes("touch-action:none;user-select:none;-webkit-user-select:none"));
  check("减少动态效果：气泡/扫光/弹性全静止",
    css.includes("prefers-reduced-motion: reduce") && css.includes(".dts-slider__bubbles{display:none}"));
  check("设置面板 + 详情页卡片 + 预览样式在",
    css.includes(".dts-card") && css.includes(".dts-preview__stage") && css.includes(".dts-preview__seat"));
}

/* ───────────────── 11. i18n 词典（真求值：8 语种全覆盖）───────────────── */

section("i18n 词典");
{
  const { LOCALE_NS, DICTS } = Function(`"use strict";\n${DICT_SRC}\nreturn { LOCALE_NS, DICTS };`)();
  check("命名空间常量化", LOCALE_NS === "dsh-think-slider");
  const codes = Object.keys(DICTS);
  check("8 语种齐全且与官方对齐", codes.length === 8 && ["zh", "en", "ja", "es", "fr", "de", "ru", "pt"].every((c) => codes.includes(c)));
  const sources = Object.keys(DICTS.en);
  check(`全部词条被所有语种覆盖（${sources.length} 键 × 8 语种，无 undefined/空串）`,
    codes.every((c) => sources.every((k) => typeof DICTS[c][k] === "string" && DICTS[c][k].length > 0)));
  check("zh 恒等映射（中文即源键，零维护）", DICTS.zh["档位滑杆"] === "档位滑杆" && DICTS.zh["档位切换失败"] === "档位切换失败");
  check("非英语种翻译生效（与源键不同）",
    ["ja", "es", "fr", "de", "ru", "pt"].every((c) => DICTS[c]["档位滑杆"] !== "档位滑杆" && DICTS[c]["样式预设"] !== "样式预设"));
  check("词典无死键（每个键都在词典之外的源码里被引用；退役功能的翻译不残留）",
    (() => {
      const outside = SOURCE.slice(0, SOURCE.indexOf("var LOCALE_NS = ")) + SOURCE.slice(SOURCE.indexOf("function t(key, params)"));
      const unused = Object.keys(DICTS.en)
        .filter((k) => !outside.includes('"' + k + '"'));
      return unused.length === 0 || (console.error("  死键:", unused.join("、")), false);
    })());
  check("schema 里每个 label 都是词典键（i18n 无死角）",
    (() => {
      const schemaSrc = SCHEMA_SRC_RE.exec(SOURCE)?.[0] ?? "";
      const labels = [...schemaSrc.matchAll(/label: "([^"]+)"/g)].map((m) => m[1]);
      return labels.length > 0 && labels.every((l) => Object.prototype.hasOwnProperty.call(DICTS.en, l));
    })());
}

/* ───────────────── 12. 共存守卫 + DOM 桥（桩件冒烟）───────────────── */
section("共存守卫 + DOM 桥");
{
  const bridgeFns = [
    "stillInDoc", "composerFromAnchor", "compactText", "normalizedNames", "isSpan", "containsMarkedModel", "containsSvg", "isOurSeatNode", "makeStyleRecord",
    "firstSpanText", "findSeatEffort", "findEffortRow", "warnRowAnchorLost", "warnScanFailed", "foreignSliderIn", "createMenuBridge",
  ].map((name) => extractFunction(SOURCE, name)).join("\n\n");
  const paddingDecl = /var ROW_PADDING_BLOCK = ([^;]+);/.exec(SOURCE)?.[1]
    ?? (() => { throw new Error("产物里找不到 ROW_PADDING_BLOCK"); })();
  const inlineDecl = /var INLINE_CLASS = ([^;]+);/.exec(SOURCE)?.[1] ?? '"dts-inline"';
  const packageIdDecl = /var PACKAGE_ID = ([^;]+);/.exec(SOURCE)?.[0]
    ?? (() => { throw new Error("产物里找不到 PACKAGE_ID（告警前缀用）"); })();
  const warnedDecl = /var warnedRowMenus = [^;]+;/.exec(SOURCE)?.[0]
    ?? (() => { throw new Error("产物里找不到 warnedRowMenus（失联告警去重）"); })();
  const scanWarnedDecl = /var warnedScanErrors = [^;]+;/.exec(SOURCE)?.[0]
    ?? (() => { throw new Error("产物里找不到 warnedScanErrors（扫描告警去重）"); })();
  // 席位竖条结构常量块（SEAT_CLASS…SEAT_METER_HTML；桥建容器与预览 JSX 共用）
  const seatStructureDecl = /var SEAT_CLASS =[\s\S]*?<\/span>';/.exec(SOURCE)?.[0]
    ?? (() => { throw new Error("产物里找不到席位竖条结构常量块"); })();

  function makeWorld(opts = {}) {
    const composer = makeEl("div", {});
    composer.setAttribute("data-composer-card", "card");
    const anchorNode = makeEl("span", {});
    anchorNode.parentNode = composer;

    const seatEffortSpan = makeSpan(opts.seatEffortText ?? "High");
    const seatNameSpan = makeSpan("GLM-5.3-Flash");
    const seat = makeEl("button", {
      "span": [seatNameSpan, seatEffortSpan],
    });
    seat.setAttribute("aria-haspopup", "menu");
    seat.setAttribute("aria-controls", "menu-1");
    seat.parentNode = composer;
    // 桥把席的查询收窄到 composer 子树：罐头答案挂在 composer 上（不再是全文档 doc）
    composer.selectors["button[aria-haspopup=\"menu\"]"] = [seat];
    composer.selectors["button[aria-haspopup=\"menu\"][aria-expanded=\"true\"]"] = [seat];
    // 桥会把 Think 容器 insertBefore 到档位名之前：spans 必须真实是 seat 的子件
    seat.appendChild(seatNameSpan);
    seat.appendChild(seatEffortSpan);
    seatEffortSpan.closest = () => seat;   // 描边宿主 = 模型按钮

    const spanLabel = makeSpan("推理等级");
    const row = makeEl("button", {
      "span": [spanLabel],
      // 共存守卫一趟复合选择器查三件事（ces/sse 类名 + 外来 slider 轨道）
      ".ces-inline, .sse-inline, .zshs-inline, [role=\"slider\"], input[type=\"range\"]": [
        ...(opts.foreignCes ? [opts.foreignCes] : []),
        ...(opts.foreignSse ? [opts.foreignSse] : []),
        ...(opts.foreignSlider ? [opts.foreignSlider] : []),
      ],
    });
    if (opts.foreignCes) { opts.foreignCes.className = "ces-inline"; row.appendChild(opts.foreignCes); }
    if (opts.foreignSse) { opts.foreignSse.className = "sse-inline"; row.appendChild(opts.foreignSse); }
    row.selectors["span"] = [spanLabel];

    const menu = makeEl("div", { 'button[role="menuitem"]': [makeEl("button"), row] });

    const changed = [];
    const doc = {
      documentElement: { contains: () => true },
      body: makeEl("body", {}),
      createElement: (tag) => makeEl(tag, {}),
      getElementById: (id) => (id === "menu-1" ? menu : null),
    };
    const win = { setInterval: () => 1, clearInterval: () => {} };

    const bridgeNs = Function(`"use strict";\n${packageIdDecl}\nvar ROW_PADDING_BLOCK = ${paddingDecl};\nvar INLINE_CLASS = ${inlineDecl};\n${seatStructureDecl}\n${warnedDecl}\n${scanWarnedDecl}\n${extractFunction(SOURCE, "clampNumber")}\n${bridgeFns}\nreturn { createMenuBridge, foreignSliderIn, findEffortRow };`)();
    const bridge = bridgeNs.createMenuBridge({
      doc, win,
      anchor: () => anchorNode,
      active: () => (opts.active ? opts.active() : true),
      onChange: (next) => { changed.push(next); },
      seatLabels: () => ["High", "Max", "Off", "Low", "Medium"],
      effortLabel: () => "推理等级",
    });
    return { bridge, bridgeNs, row, seatEffortSpan, seatNameSpan, seat, composer, doc, changed, anchorNode };
  }

  // ── 共存守卫（直接跑产物函数；一趟复合选择器，桩件按命中元素自述）──
  {
    const w0 = makeWorld();
    const foreignSlider = { closest: () => null };
    const ownSlider = { closest: () => ({ className: "dts-inline" }) };
    check(".ces-inline 在场 → 让位", w0.bridgeNs.foreignSliderIn({ querySelectorAll: () => [{ className: "ces-inline", closest: () => null }] }));
    check(".sse-inline（effort 滑块插件）在场 → 让位", w0.bridgeNs.foreignSliderIn({ querySelectorAll: () => [{ className: "sse-inline", closest: () => null }] }));
    check(".zshs-inline 容器在场时即让位", w0.bridgeNs.foreignSliderIn({ querySelectorAll: () => [{ className: "zshs-inline", closest: () => null }] }));
    check("外来 role=slider（不在 .dts-inline 里）→ 让位",
      w0.bridgeNs.foreignSliderIn({ querySelectorAll: () => [foreignSlider] }));
    check("只有自己的轨道 → 不让位",
      !w0.bridgeNs.foreignSliderIn({ querySelectorAll: () => [ownSlider] }));
  }

  {
    const w = makeWorld();
    let selector = "";
    w.bridgeNs.foreignSliderIn({ querySelectorAll(value) { selector = value; return []; } });
    check("共存检测包含原生 range 控件", selector.includes('input[type="range"]'));
  }

  // ── 行识别 ──
  {
    const w = makeWorld();
    check("findEffortRow：席 → aria-controls 菜单 → 「推理等级」行",
      w.bridgeNs.findEffortRow(w.doc, w.composer, null, "推理等级") === w.row);
  }

  // ── 行锚点失联告警（文案表过期不再静默消失）──
  {
    const w = makeWorld();
    const rowLabel = w.row.selectors["span"][0];
    rowLabel.textContent = "思考强度"; // 模拟官方改了行文案
    const warns = [];
    const originalWarn = console.warn;
    console.warn = (...args) => { warns.push(args.join(" ")); };
    try {
      check("行文案不认识 → findEffortRow 返回 null（不注入）",
        w.bridgeNs.findEffortRow(w.doc, w.composer, null, "推理等级") === null);
      check("同步发一条失联告警（带插件名与现见行文案）",
        warns.length === 1 && warns[0].includes("[dsh-think-slider]") && warns[0].includes("思考强度"));
      w.bridgeNs.findEffortRow(w.doc, w.composer, null, "推理等级");
      check("同一菜单只告警一次（重扫不刷屏）", warns.length === 1);
      check("官方词典变化后自动匹配新文案", w.bridgeNs.findEffortRow(w.doc, w.composer, null, "思考强度") === w.row);
      check("官方词典不可用时不猜测行", w.bridgeNs.findEffortRow(w.doc, w.composer, null, "menu.effort") === null);
      rowLabel.textContent = "推理等级";
      check("文案恢复 → 行重新认出（告警不挡功能）",
        w.bridgeNs.findEffortRow(w.doc, w.composer, null, "推理等级") === w.row);
    } finally {
      console.warn = originalWarn;
    }
    const w2 = makeWorld();
    const warns2 = [];
    const originalWarn2 = console.warn;
    console.warn = (...args) => { warns2.push(args.join(" ")); };
    try {
      check("正常匹配 → 零告警",
        w2.bridgeNs.findEffortRow(w2.doc, w2.composer, null, "推理等级") === w2.row && warns2.length === 0);
    } finally {
      console.warn = originalWarn2;
    }
  }

  // ── 挂载 → 样式 → 还原 ──
  {
    const w = makeWorld();
    w.bridge.start();
    check("桥挂载：容器进官方行、onChange(host) 触发", w.changed.length === 1 && w.changed[0] !== null && w.row.children.length === 1);
    check("容器类名/部件标记是 dts 命名空间",
      w.row.children[0].className === "dts-inline" && w.row.children[0].attributes.get("data-dts-part") === "host");
    check("内联样式按约定写入（加高 + 折行）",
      w.row.style.height === "auto" && w.row.style.flexWrap === "wrap" &&
      w.row.style.paddingTop === "10px" && w.row.style.paddingBottom === "10px");
    check("原样式已留存（还原时不写 undefined 字面量）", w.changed[0].previous.height === "");
    w.bridge.dispose();
    check("dispose：容器撤掉、行样式还原、onChange(null)",
      w.row.children.length === 0 && w.row.style.height === "" && w.row.style.paddingTop === "" && w.changed[1] === null);
  }

  {
    const w = makeWorld();
    w.row.style.height = "24px";
    w.row.style.paddingTop = "3px";
    w.bridge.start();
    w.row.style.height = "48px";
    w.row.style.paddingBottom = "7px";
    w.bridge.dispose();
    check("卸载只恢复插件仍持有的行样式，保留宿主之后的改动",
      w.row.style.height === "48px" && w.row.style.paddingTop === "3px" && w.row.style.paddingBottom === "7px");
  }

  // ── 让位：别人的滑条先在 → 不注入 ──
  {
    const w = makeWorld({ foreignCes: makeEl("div") });
    w.bridge.start();
    check("官方行里已有 .ces-inline → 本插件让位（不注入、不加高；未设置的内联属性保持 falsy）",
      w.changed.length === 0 && w.row.children.filter((c) => c.className === "dts-inline").length === 0 && !w.row.style.height);
    const w2 = makeWorld({ foreignSse: makeEl("div") });
    w2.bridge.start();
    check(".sse-inline 同样让位",
      w2.changed.length === 0 && w2.row.children.filter((c) => c.className === "dts-inline").length === 0);
    const w3 = makeWorld({ foreignSlider: { closest: () => null } });
    w3.bridge.start();
    check("外来 role=slider 同样让位", w3.changed.length === 0);
  }

  // 桥卸载时清理全部由它写入的节点属性。
  {
    const w = makeWorld();
    w.bridge.start();
    w.bridge.setSeatThink({ visible: true, pct: 50, border: true, glow: true });
    w.bridge.setComposerAmbience({ backdrop: true, glow: true });
    w.bridge.dispose();
    check("dispose 清除选框辉光与聊天框标记", !w.seat.attributes.has("data-dts-seat") &&
      !w.seat.attributes.has("data-dts-seat-glow") && !w.composer.attributes.has("data-dts-backdrop") &&
      !w.composer.attributes.has("data-dts-glow"));
  }

  {
    const w = makeWorld();
    w.seatEffortSpan.style.color = "host-original";
    w.bridge.start();
    w.bridge.setSeatThink({ visible: true, pct: 50, textColor: "plugin-color" });
    w.bridge.setSeatThink({ visible: true, pct: 50, textColor: "" });
    check("关闭选框换色时恢复原有内联颜色", w.seatEffortSpan.style.color === "host-original");
    w.bridge.setSeatThink({ visible: true, pct: 50, textColor: "plugin-color" });
    w.seatEffortSpan.style.color = "host-new";
    w.bridge.dispose();
    check("卸载不覆盖宿主后来修改的文字颜色", w.seatEffortSpan.style.color === "host-new");
  }
  {
    const w = makeWorld();
    w.seatEffortSpan.style.color = "host-original";
    w.bridge.start();
    w.bridge.setSeatThink({ visible: true, pct: 50, textColor: "plugin-color" });
    w.seatEffortSpan.style.color = "host-new";
    w.bridge.setSeatThink({ visible: true, pct: 50, textColor: "plugin-updated" });
    w.bridge.dispose();
    check("宿主改色后插件再次换色，卸载恢复宿主的新颜色", w.seatEffortSpan.style.color === "host-new");
  }

  // 会话标签更新只改文本节点，避免触发 bridge 的全 body childList observer 回扫。
  {
    const w = makeWorld();
    const rowValue = makeSpan("High");
    const createTextBackedSpan = (el) => {
      const textNode = { nodeType: 3, nodeValue: el.textContent };
      Object.defineProperties(el, {
        firstChild: { get: () => textNode },
        lastChild: { get: () => textNode },
        textContent: {
          get: () => textNode.nodeValue,
          set: (value) => { throw new Error("textContent replacement should be avoided"); },
        },
      });
      return textNode;
    };
    const rowText = createTextBackedSpan(rowValue);
    const seatText = createTextBackedSpan(w.seatEffortSpan);
    w.row.appendChild(w.row.selectors.span[0]);
    w.row.appendChild(rowValue);
    w.bridge.start();
    w.bridge.setDraftText("Low");
    w.bridge.setSeatThink({ visible: true, pct: 50, labelOverride: "Low" });
    check("会话菜单和模型按钮的档位预览原位更新文本节点",
      rowText.nodeValue === "Low" && seatText.nodeValue === "Low");
    w.bridge.clearDraftText();
    check("取消预览原位恢复先前的档位文字",
      rowText.nodeValue === "High" && seatText.nodeValue === "High");
    w.bridge.dispose();
  }

  // 外部扫描或延迟的 React effect 不能用上一次的席位档位覆盖当前拖动草稿。
  {
    const w = makeWorld();
    const rowValue = makeSpan("High");
    w.row.appendChild(w.row.selectors.span[0]);
    w.row.appendChild(rowValue);
    w.bridge.start();
    w.bridge.setSeatThink({ visible: true, pct: 75, labelOverride: "High" });
    w.bridge.setDraftText("Low");
    w.bridge.scan();
    w.bridge.setSeatThink({ visible: true, pct: 50, labelOverride: "High" }); // 模拟较晚到达的旧 effect
    check("扫描与迟到的旧 effect 都保留当前拖动档位文字",
      rowValue.textContent === "Low" && w.seatEffortSpan.textContent === "Low");
    w.bridge.clearDraftText();
    check("清除草稿后恢复扫描前的官方文字", w.seatEffortSpan.textContent === "High");
    w.bridge.dispose();
  }

  // ── active() = false → 不注入；转 true 后 scan 挂上 ──
  {
    let on = false;
    const w = makeWorld({ active: () => on });
    w.bridge.start();
    check("没档位（active=false）不注入", w.changed.length === 0);
    on = true;
    w.bridge.scan();
    check("档位到了再 scan → 挂上", w.changed.length === 1 && w.row.children.length === 1);
  }

  // 宿主只替换档位文字时，桥必须重新绑定仍然可见的按钮。
  {
    const w = makeWorld(); w.bridge.start();
    w.bridge.setSeatThink({ visible: true, pct: 75, border: true, glow: true, textColor: "#123456" });
    const replacement = makeSpan("High"); replacement.closest = () => w.seat;
    w.seat.removeChild(w.seatEffortSpan); w.seat.appendChild(replacement);
    w.seat.selectors["span"] = [w.seatNameSpan, replacement];
    w.bridge.scan();
    check("宿主单独替换档位文字后，竖条与固定文字颜色重新绑定", replacement.style.color === "#123456" &&
      w.seatEffortSpan.style.color === "" && w.seat.children.filter(c => c.className === "dts-seat").length === 1 &&
      w.seat.children.indexOf(replacement) === w.seat.children.findIndex(c => c.className === "dts-seat") + 1);
    w.bridge.setSeatThink({ visible: true, pct: 75, textColor: "rgb(1, 2, 3)" });
    check("重绑后跟随档位的文字颜色可继续更新", replacement.style.color === "rgb(1, 2, 3)");
    w.bridge.dispose();
  }
  {
    const w = makeWorld(); w.bridge.start();
    w.bridge.setComposerAmbience({ backdrop: true, glow: true });
    const next = makeEl("div"); next.setAttribute("data-composer-card", "card");
    w.anchorNode.parentNode = next; w.bridge.scan();
    check("输入框替换时描边和辉光迁移，旧容器清理", next.getAttribute("data-dts-backdrop") === "1" &&
      next.getAttribute("data-dts-glow") === "1" && w.composer.getAttribute("data-dts-glow") === null);
    w.anchorNode.parentNode = null; w.bridge.scan();
    check("输入框暂时消失时清理旧标记", next.getAttribute("data-dts-backdrop") === null && next.getAttribute("data-dts-glow") === null);
    w.anchorNode.parentNode = next; w.bridge.scan();
    check("输入框恢复后重新下发标记", next.getAttribute("data-dts-glow") === "1");
    w.bridge.dispose();
  }

  // ── 模型选择器 Think 样式（脑图标 + 竖条 + HS 文字/描边）──
  {
    const w = makeWorld();
    w.bridge.start();
    w.bridge.setSeatThink({ visible: true, pct: 75, border: true, glow: true, color: "var(--dts-blue)", textColor: "rgb(77, 147, 248)" });
    const container = w.seat.children.find((c) => c.className === "dts-seat");
    check("Think 容器建在模型选择器里、档位名之前（档位指示条；闪电图标已整体移除）",
      container !== undefined && w.seat.children.indexOf(container) === 1 &&
      container.attributes.get("data-dts-part") === "seat-think" &&
      container.children.length === 1 && container.children[0].className === "dts-seat__meter");
    check("档位名文字颜色 = textColor 采样实色（内联下发；容器 data-hs 已随自动切换移除）",
      container.attributes.get("data-hs") === undefined &&
      w.seatEffortSpan.style.color === "rgb(77, 147, 248)");
    check("模型选择器描边/辉光：模型按钮分别挂 data-dts-seat 与 data-dts-seat-glow",
      w.seat.attributes.get("data-dts-seat") === "1" &&
      w.seat.attributes.get("data-dts-seat-glow") === "1");
    w.bridge.setSeatThink({ visible: true, pct: 100, border: false, glow: false, color: "linear-gradient(0deg in oklch shorter hue, var(--dts-blue) 0%, var(--dts-success) 100%)", textColor: "rgb(63, 164, 197)" });
    const meterInSeat = container.children[0];
    const fillInSession = meterInSeat && meterInSeat.children[0];
    check("会话路径：MAX 渐变串真实写到竖条 fill 内联背景（与滑杆同款）",
      fillInSession !== undefined && fillInSession.style.background.includes("oklch shorter hue"));
    check("非 HS：文字同样吃 textColor 采样实色（渐变串只进 background，不进 color）",
      w.seatEffortSpan.style.color === "rgb(63, 164, 197)" &&
      fillInSession.style.background.includes("oklch shorter hue"));
    w.bridge.setSeatThink({ visible: true, pct: 75, color: "var(--dts-success)" });
    check("非 MAX：实色（回落类绿）",
      fillInSession.style.background === "var(--dts-success)");
    w.bridge.setSeatThink({ visible: true, pct: 75 });
    check("下发缺 textColor（未填充档）→ 文字颜色还原官方；描边/辉光属性也各自撤掉",
      w.seatEffortSpan.style.color === "" &&
      !w.seat.attributes.has("data-dts-seat") &&
      !w.seat.attributes.has("data-dts-seat-glow"));
    w.bridge.setSeatThink({ visible: false });
    check("开关关 → Think 容器拆掉",
      w.seat.children.find((c) => c.className === "dts-seat") === undefined);
    w.bridge.dispose();
    check("dispose 后容器不在", w.seat.children.find((c) => c.className === "dts-seat") === undefined);
  }
}

/* ───────────────── 13. 离线回退词典 ───────────────── */

section("离线回退");
{
  const dictSrc = DICT_SRC;
  const detectSrc = extractFunction(SOURCE, "detectLang");
  const interpSrc = extractFunction(SOURCE, "interpolate");
  const fbSrc = extractFunction(SOURCE, "fallbackT");
  const env = Function("localStorage", `"use strict";\nvar document = undefined; var navigator = {};\n${dictSrc}\n${detectSrc}\n${interpSrc}\n${fbSrc}\nreturn { fallbackT, interpolate };`)();
  check("无 locale 服务时中文直出（zh 恒等）", env.fallbackT("思考档位") === "思考档位");
  check("插值 {name}", env.interpolate("{a}+{b}", { a: 1, b: 2 }) === "1+2");
  check("未知键原样返回", env.fallbackT("不存在的键") === "不存在的键");
}

finish();
