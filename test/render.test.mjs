/**
 * dsh-think-slider — 渲染冒烟（真 React 离线渲染）
 *
 * bundle.test.mjs 只守纯函数；「渲染期的 ReferenceError / hook 误用」要靠把
 * HighSpeedPanel 与 PluginSettingsCard 用真 React 真跑一遍 renderToString 才能抓到
 * （menuActiveRef 漏声明就是这一类：宿主日志里 slot.crashed，纯函数测试全绿）。
 *
 * 架构：插槽里只渲染**不可见锚点**；Think 样式（脑图标+能量竖条+HS 描边）由桥
 * 挂到官方模型选框按钮上（DOM 命令式，不经过 React），菜单滑杆 portal 进官方行。
 * 单实例守卫按「每次 bundle 加载」隔离：每组断言用一次全新的工厂求值。
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

import React from "react";
import { renderToString } from "react-dom/server";
import TestRenderer from "react-test-renderer";

import { check, section, finish } from "./helpers.mjs";

// Node 22 的 navigator.language 会把离线回退词典推到 en；钉成无语言，
// 断言按 zh 恒等键走，不随跑测试的机器变。
Object.defineProperty(globalThis, "navigator", { value: {}, configurable: true });

const requireAny = createRequire(import.meta.url);
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const BUNDLE = readFileSync(join(ROOT, "lib", "client.js"), "utf8");

const html = String.raw;

/** 全新加载一次产物（各自独立的模块级状态，如单实例序号、设置缓存）。 */
function loadBundle() {
  const loaded = {};
  const windowStub = {
    __ModuleLoader__: { load(def) { loaded.def = def; } },
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
    matchMedia: () => ({ matches: false }),
  };
  globalThis.CustomEvent = class CustomEvent {};
  const requireShim = (id) => {
    if (id === "react") return React;
    if (id === "react-dom") return requireAny("react-dom");
    throw new Error("unexpected require: " + id);
  };
  new Function("require", "window", BUNDLE)(requireShim, windowStub);
  return loaded.def.factory(requireShim);
}

/** 全新加载 → 打入一份设置补丁 → 渲染设置卡片（「改配置看预览」类断言的公共路径）。 */
function renderCard(patch) {
  const lib = loadBundle();
  if (patch) lib.__internals.writeSettings(patch);
  return {
    lib,
    html: renderToString(React.createElement(lib.__internals.PluginSettingsCard, {})),
  };
}

/* ── 伪 ctx：目录面给 5 档（off/low/medium/high/max），当前 high ── */

const LEVELS = [
  { id: "off", name: "Off" }, { id: "low", name: "Low" }, { id: "medium", name: "Medium" },
  { id: "high", name: "High" }, { id: "max", name: "Max" },
];

function makeCtx(modelName, efforts) {
  const snapshot = {
    current: { provider: "p1", model: "m1", reasoningEffort: "high" },
    groups: [{ id: "p1", models: [{ id: "m1", name: modelName, reasoning: { efforts: efforts ?? LEVELS, defaultEffort: "medium" } }] }],
  };
  return {
    modelDirectories: {
      directoryFor(sessionId) {
        if (sessionId !== "s1") throw new Error("scope not ready");
        return {
          store: { getSnapshot: () => snapshot, subscribe: () => () => {} },
          load: () => Promise.resolve(),
          select: () => Promise.resolve({ ok: true }),
        };
      },
    },
  };
}

section("HighSpeedPanel 渲染（不可见锚点 + 桥不经过 React）");
{
  const lib = loadBundle();
  const panel = React.createElement(lib.__internals.HighSpeedPanel, { sessionId: "s1", __ctx: makeCtx("GLM-5.3-Flash") });
  let out = "";
  try {
    out = renderToString(panel);
    check("渲染不抛错（渲染期变量声明 / hook 顺序）", true);
  } catch (error) {
    check("渲染不抛错（渲染期变量声明 / hook 顺序）", false, String(error));
    console.error(error);
    process.exit(1);
  }
  check("锚点在场（桥反查 composer 的立足点）", out.includes(html`data-dts-part="anchor"`));
  check("插槽里没有可见 UI（Think 样式走桥挂到官方模型选框上，不在 React 树里）",
    !out.includes("dts-think") && !out.includes("dts-seat") && !out.includes(">High<"));
  check("无 document（桥找不到行）→ 不注入菜单滑杆容器", !out.includes("dts-inline"));
  check("同一加载里第二份实例只出隐形锚点（选举在 effect 期；桥的 anchor 访问器被 isPrimary 拦住）",
    (() => {
      const second = renderToString(React.createElement(lib.__internals.HighSpeedPanel, { sessionId: "s1", __ctx: makeCtx("GLM-5.3-Flash") }));
      return second.includes(html`data-dts-part="anchor"`) &&
        !second.includes(">High<") && !second.includes("dts-inline");
    })());
}

section("effect 执行冒烟（renderToString 不跑 effect，effect 里的漏声明要靠 act 真跑）");
{
  const lib = loadBundle();
  const ctx = makeCtx("GLM-5.3-Flash");
  let threw = null;
  try {
    TestRenderer.act(() => {
      TestRenderer.create(React.createElement(lib.__internals.HighSpeedPanel, { sessionId: "s1", __ctx: ctx }));
    });
  } catch (error) { threw = error; }
  check("挂载 effect 全部执行不抛错（含设置订阅/桥安装/席位同步）", threw === null, threw ? String(threw) : undefined);
  let changeThrew = null;
  try {
    const lib2 = loadBundle();
    let renderer;
    TestRenderer.act(() => {
      renderer = TestRenderer.create(React.createElement(lib2.__internals.HighSpeedPanel, { sessionId: "s1", __ctx: makeCtx("GLM-5.3-Flash") }));
    });
    // 设置变更沿：writeSettings 广播 → useSettingsTick → 重渲染走一遍
    TestRenderer.act(() => {
      lib2.__internals.writeSettings({ theme: { bubbles: { count: 6 } } });
    });
    TestRenderer.act(() => {
      renderer.update(React.createElement(lib2.__internals.HighSpeedPanel, { sessionId: "s1", __ctx: makeCtx("GLM-5.3-Flash") }));
    });
    // 恢复默认：立即重置已保存配置（readSettings 缓存跟着回默认）
    const reset = lib2.__internals.resetSettings();
    check("恢复默认 = 写路径整份重置（气泡数回 32，走 writeSettings 同一广播沿）",
      reset.theme.bubbles.count === 32 &&
      lib2.__internals.readSettings().theme.bubbles.count === 32);
  } catch (error) { changeThrew = error; }
  check("设置变更沿 effect 不抛错（重渲染 + 氛围跟随）", changeThrew === null, changeThrew ? String(changeThrew) : undefined);
  let umThrew = null;
  try {
    const lib3 = loadBundle();
    let renderer3;
    TestRenderer.act(() => {
      renderer3 = TestRenderer.create(React.createElement(lib3.__internals.HighSpeedPanel, { sessionId: "s1", __ctx: makeCtx("GLM-5.3-Flash") }));
    });
    TestRenderer.act(() => { renderer3.update(null); });   // 卸载 → 全部 cleanup 执行
  } catch (error) { umThrew = error; }
  check("卸载 cleanup 全部执行不抛错（切页/关设置时不再毒化组件树）", umThrew === null, umThrew ? String(umThrew) : undefined);
}

section("会话切换隔离");
{
  const lib = loadBundle();
  const unsubscribed = [];
  const ctx = { modelDirectories: { directoryFor(sid) {
    const snapshot = { current: { provider: "p", model: sid, reasoningEffort: "high" },
      groups: [{ id: "p", models: [{ id: sid, reasoning: { efforts: LEVELS, defaultEffort: "high" } }] }] };
    return { store: { getSnapshot: () => snapshot, subscribe: () => () => unsubscribed.push(sid) }, load: () => Promise.resolve() };
  } } };
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.__internals.HighSpeedPanel, { sessionId: "s1", __ctx: ctx })); });
  const first = renderer.root.findByType("span");
  TestRenderer.act(() => { renderer.update(React.createElement(lib.__internals.HighSpeedPanel, { sessionId: "s2", __ctx: ctx })); });
  const second = renderer.root.findByType("span");
  check("切会话重建内部状态并退订旧目录", first !== second && unsubscribed.includes("s1"));
  TestRenderer.act(() => { renderer.unmount(); });
}

section("单档模型");
{
  const lib = loadBundle();
  const ctx = makeCtx("GLM-5.3-Flash", [{ id: "high", name: "High" }]);
  const out = renderToString(React.createElement(lib.__internals.HighSpeedPanel, { sessionId: "s1", __ctx: ctx }));
  check("单档模型渲染不抛错", out.includes(html`data-dts-part="anchor"`));
  check("单档模型：菜单滑杆不出现（ZCode 同款规则）", !out.includes("dts-slider"));
}

section("PluginSettingsCard 渲染");
{
  const lib = loadBundle();
  let card = "";
  try {
    card = renderToString(React.createElement(lib.__internals.PluginSettingsCard, {}));
    check("设置卡片渲染不抛错", true);
  } catch (error) {
    check("设置卡片渲染不抛错", false, String(error));
    console.error(error);
    process.exit(1);
  }
  check("实时预览在场（Off + 思考档；初始停顶格：气泡（MAX 限定）与阈值渐变一眼可见）",
    card.includes("dts-preview") && card.includes(">Ultra<") &&
    (card.match(/data-dts-part="stop"/g) ?? []).length === 6 &&
    (card.match(/data-filled="true"/g) ?? []).length === 6 &&
    card.includes(html`data-dts-part="bubbles"`));
  check("档位语义：count = Off 以外档位数（1~6，名字表就 6 个；官方规则至少一个非 Off 档）；示例不放 provider-default 兜底行",
    JSON.stringify(lib.__internals.makePreviewLevels(1).map((l) => l.name)) === JSON.stringify(["Off", "Low"]) &&
    JSON.stringify(lib.__internals.makePreviewLevels(5).map((l) => l.name)) === JSON.stringify(["Off", "Low", "Medium", "High", "Max", "Ultra"]) &&
    lib.__internals.makePreviewLevels(7).length === 7);
  check("预览亮暗两套都作用域在舞台上（暗色跟宿主 data-ds-dark-theme；内联变量会把暗色压死）",
    card.includes(html`data-dts-part="preview-vars"`) &&
    card.includes("body[data-ds-dark-theme] .dts-preview__stage"));
  check("预览里的模型选框带 Think 样式（能量竖条；闪电图标已整体移除）",
    card.includes("dts-seat__meterFill") && !card.includes("dts-seat__boltText") &&
    !card.includes("⚡") && !card.includes("dts-seat__icon"));

  check("默认配置 = HS 那套：档位名挂采样色（顶格 = maxTo 实色）",
    card.includes("color:rgb(168, 85, 247)"));
  check("顶格演示完整：胶囊/文字 = maxTo 实色（2 处），能量竖条过阈值 = 渐变（跟随颜色区间），气泡在场",
    (card.match(/rgb\(168, 85, 247\)/g) ?? []).length === 2 &&
    card.includes("linear-gradient(0deg in oklab, #4d93f8 0%, #a855f7 100%)"));
  check("渐变色对联动隐藏：默认跟随颜色区间（无色对选择器），勾自定义才显示",
    !card.includes(">渐变色对<") && (() => {
      const libM = loadBundle();
      libM.__internals.writeSettings({ theme: { maxGradient: { follow: false, from: "#ff0000" } } });
      const cardM = renderToString(React.createElement(libM.__internals.PluginSettingsCard, {}));
      return cardM.includes(">渐变色对<") && cardM.includes('value="#ff0000"') &&
        JSON.stringify(libM.__internals.maxPairOf(Object.assign(libM.__internals.visualDefaults(), { sliderGradientFollow: false, sliderGradientFrom: "#ff0000" }))) === JSON.stringify({ from: "#ff0000", to: "#a855f7" }) &&
        JSON.stringify(libM.__internals.maxPairOf(libM.__internals.visualDefaults())) === JSON.stringify({ from: "#4d93f8", to: "#a855f7" });
    })());
  check("数值行带实时值：标签+值同行、整行拖动条在下（阈值/数量/速度/气泡阈值/档位数 5 行；档位数上限 6）",
    (card.match(/dts-card__rowHead/g) ?? []).length >= 5 &&
    (card.match(/>100</g) ?? []).length === 2 && card.includes(">32<") && card.includes(">1.0×<") &&
    card.includes('max="6"'));
  check("气泡数量配置即时生效（此前非 HS 分支忽略 count/speed → 预览恒 12 颗）",
    (() => {
      const libB = loadBundle();
      libB.__internals.writeSettings({ theme: { bubbles: { count: 5 } } });
      const cardB = renderToString(React.createElement(libB.__internals.PluginSettingsCard, {}));
      return (cardB.match(/class="dts-slider__bubble"/g) ?? []).length === 5 &&
        cardB.includes(">5<");
    })());
  check("12 个原生 checkbox（6 结构 + 渐变自定义 + 选框描边/辉光 + 聊天框描边/辉光/粒子；主题字段用路径键）",
    (card.match(/type="checkbox"/g) ?? []).length === 12 &&
    (card.match(/data-dts-key="/g) ?? []).length === 12 &&
    card.includes(html`data-dts-key="sliderStopsHoverGrow"`) &&
    card.indexOf(html`data-dts-key="sliderStopsHoverGrow"`) > card.indexOf(html`data-dts-key="sliderStops"`) &&
    card.includes(html`data-dts-key="theme.maxGradient.follow"`) &&
    card.includes(html`data-dts-key="theme.seat.borderOn"`) &&
    card.includes(html`data-dts-key="theme.seat.glowOn"`) &&
    card.includes(html`data-dts-key="theme.composer.borderOn"`) &&
    card.includes(html`data-dts-key="theme.composer.glowOn"`) &&
    card.includes(html`data-dts-key="theme.composer.particlesOn"`) &&
    !card.includes("surfaceLight") && !card.includes("vc.glowOn"));
  check("分组就近：主题预设组在最前（预设选择器），sliderOn/sliderStops/sliderBubbles 在菜单滑杆组，seatThink/seatTextColor/theme.seat* 在模型选框组；退役的 highSpeed/autoHs 键不再出现",
    card.indexOf("主题预设") < card.indexOf(html`data-dts-key="sliderOn"`) &&
    card.indexOf(html`data-dts-key="sliderOn"`) < card.indexOf(html`data-dts-key="seatThink"`) &&
    !card.includes(html`data-dts-key="highSpeed"`) && !card.includes(html`data-dts-key="autoHs"`));
  check("恢复默认按钮在场（离线回退词典 zh）", card.includes("恢复默认"));
  check("分组标题齐全（主题预设/菜单滑杆/颜色/模型选框/聊天框）", ["模型选框", "菜单滑杆", "颜色", "聊天框", "主题预设"].every((g) => card.includes(g)));
  check("主题预设选择器在场：ZCode / HighSpeed 两键，默认选中 HighSpeed（唯一 data-active）",
    card.includes(html`data-dts-preset="preset:zcode"`) && card.includes(html`data-dts-preset="preset:highspeed"`) &&
    (card.match(/data-active="true"/g) ?? []).length === 1 &&
    card.includes(">HighSpeed<") && card.includes(">ZCode<"));
  check("分区标题「主题预设」只渲染一次（曾因 rows 内 + section 包装双标题而重复）",
    (card.match(/主题预设/g) ?? []).length === 1);
  check("文案规范化：实时预览 / 气泡动效 / 圆点悬停放大 / 渐变色彩空间 + OKLab·OKLCH·sRGB 正式选项名；自动切换文案已移除",
    card.includes("实时预览") && !card.includes("不连宿主") &&
    card.includes("气泡动效") && !card.includes("MAX 气泡") && card.includes("圆点悬停放大") &&
    card.includes("渐变色彩空间") && card.includes(">OKLab<") && card.includes(">OKLCH<") && card.includes(">sRGB<") &&
    !card.includes("HighSpeed 模型自动切换") && !card.includes("GLM HighSpeed/FlashX"));
  check("样式配置区在场：颜色区间/阈值/竖条三态（跟随/纯色/渐变）/粒子/描边/气泡控件 + 默认色回显",
    card.includes("渐变阈值") && card.includes(">跟随<") && card.includes(">纯色<") && card.includes(">渐变<") &&
    card.includes("粒子亮色") && card.includes("气泡速度") &&
    card.includes('value="#4d93f8"') && card.includes('value="#a855f7"'));

  // 配置改动 → 预览即时跟随（点击一下直接看效果）
  const libFx = loadBundle();
  libFx.__internals.writeSettings({ theme: { effort: { from: "#22c55e", to: "#4d93f8", space: "oklch" }, bubbles: { count: 12 } } });
  const cardFx = renderToString(React.createElement(libFx.__internals.PluginSettingsCard, {}));
  check("颜色区间改绿蓝：档位名/胶囊/竖条阈值渐变全跟随（maxGradient.follow 默认跟随颜色区间）",
    (cardFx.match(/rgb\(77, 147, 248\)/g) ?? []).length === 2 &&
    cardFx.includes("linear-gradient(0deg in oklch shorter hue, #22c55e 0%, #4d93f8 100%)") &&
    cardFx.includes('value="#22c55e"'));

  const libThinkOff = loadBundle();
  libThinkOff.__internals.writeSettings({ seatThink: false });
  const cardThinkOff = renderToString(React.createElement(libThinkOff.__internals.PluginSettingsCard, {}));
  check("文字换色与 Think 样式互相独立：关竖条，档位名文字换色照常（顶格实色在场、竖条消失）",
    cardThinkOff.includes("color:rgb(168, 85, 247)") &&
    !cardThinkOff.includes(html`data-dts-part="preview-seat-think"`));
  const libBorderOff = loadBundle();
  libBorderOff.__internals.writeSettings({ theme: { composer: { borderOn: false } } });
  const cardBorderOff = renderToString(React.createElement(libBorderOff.__internals.PluginSettingsCard, {}));
  check("聊天框描边关：舞台摘描边，选框描边不受牵连（两处独立配置）",
    !cardBorderOff.includes(html`data-dts-backdrop="1"`) &&
    cardBorderOff.includes(html`data-dts-seat="1"`));
  const libSeatBorderOff = loadBundle();
  libSeatBorderOff.__internals.writeSettings({ theme: { seat: { borderOn: false, glowOn: false } } });
  const cardSeatBorderOff = renderToString(React.createElement(libSeatBorderOff.__internals.PluginSettingsCard, {}));
  check("选框描边/辉光关：席位摘两个属性，舞台不受牵连（辉光是独立开关）",
    !cardSeatBorderOff.includes(html`data-dts-seat="1"`) &&
    !cardSeatBorderOff.includes(html`data-dts-seat-glow="1"`) &&
    cardSeatBorderOff.includes(html`data-dts-backdrop="1"`) &&
    cardSeatBorderOff.includes(html`data-dts-glow="1"`));
  const libSliderOff = loadBundle();
  libSliderOff.__internals.writeSettings({ sliderOn: false });
  const cardSliderOff = renderToString(React.createElement(libSliderOff.__internals.PluginSettingsCard, {}));
  check("菜单滑杆关：预览里滑杆消失（席位/舞台仍在）",
    !cardSliderOff.includes(html`data-dts-part="preview-slider"`) &&
    cardSliderOff.includes(html`data-dts-part="preview-seat"`));
  const libStopsOff = loadBundle();
  libStopsOff.__internals.writeSettings({ sliderStops: false });
  const cardStopsOff = renderToString(React.createElement(libStopsOff.__internals.PluginSettingsCard, {}));
  check("档位圆点关：预览里没有圆点", !cardStopsOff.includes(html`data-dts-part="stop"`));
  check("联动隐藏全面生效：滑杆关→圆点/气泡折叠；圆点关→悬停放大折叠；气泡关→数量/速度/阈值折叠；竖条关→竖条配色折叠",
    (() => {
      const a = renderCard({ sliderOn: false }).html;
      const b = renderCard({ sliderBubbles: false }).html;
      const c = renderCard({ seatThink: false }).html;
      const d = renderCard({ sliderStops: false }).html;
      return !a.includes("气泡数量") && !a.includes(html`data-dts-key="sliderBubbles"`) &&
        !b.includes("气泡数量") && !b.includes("气泡阈值") &&
        !d.includes(html`data-dts-key="sliderStopsHoverGrow"`) &&
        !c.includes("竖条配色") && c.includes(html`data-dts-key="seatTextColor"`);
    })());
}

section("能量竖条背景（镜像滑杆填充；扁平配置签名）");
{
  const lib = loadBundle();
  const f = lib.__internals.meterBackgroundFor;
  const vc = lib.__internals.visualDefaults();
  const gDefault = f(vc, true, 0);
  check("过阈值 = oklab 渐变（HS 那套），底蓝 0% → 顶紫 100%",
    gDefault.includes("oklab") &&
    gDefault.indexOf("#4d93f8 0%") < gDefault.indexOf("#a855f7 100%"));
  const gGreen = f(Object.assign(lib.__internals.visualDefaults(), {
    effortFrom: "#22c55e", effortTo: "#4d93f8", sliderGradientFollow: false,
    sliderGradientFrom: "#22c55e", sliderGradientTo: "#4d93f8", effortSpace: "oklch",
  }), true, 0);
  check("配置切绿蓝 + oklch：渐变跟随配置（底绿 0% → 顶蓝 100%）",
    gGreen.includes("oklch shorter hue") &&
    gGreen.indexOf("#22c55e 0%") < gGreen.indexOf("#4d93f8 100%"));
  check("未过阈值：渐变区间采样纯色（思考档线性尺，随进度走）",
    f(vc, false, 0) === "rgb(77, 147, 248)" &&
    f(vc, false, 0.5) === "rgb(123, 116, 248)" &&
    f(vc, false, 1) === "rgb(168, 85, 247)");
  check("阈值语义：gradientOn 由调用方判定（过阈值 = 渐变，未过 = 采样纯色）",
    f(vc, true, 0.5) !== f(vc, false, 0.5));
  check("竖条 custom 色对：纯色与渐变都走独立色对（follow = 缺省采样对）",
    f(vc, false, 0.5, { from: "#ff0000", to: "#00ff00" }) === "rgb(128, 128, 0)" &&
    f(vc, true, 0, { from: "#ff0000", to: "#00ff00" }).includes("oklab") &&
    f(vc, true, 0, null).includes("oklab"));
  check("竖条 solid = 固定纯色（to=from：采样恒同色，阈值态 = 退化渐变，一个色）",
    f(vc, false, 0, { from: "#ff0000", to: "#ff0000" }) === "rgb(255, 0, 0)" &&
    f(vc, false, 0.5, { from: "#ff0000", to: "#ff0000" }) === "rgb(255, 0, 0)" &&
    f(vc, true, 0, { from: "#ff0000", to: "#ff0000" }) === "linear-gradient(0deg in oklab, #ff0000 0%, #ff0000 100%)");
  check("竖条色对三态单一来源（meterPairOf：custom 独立色对 / solid to=from / follow = null）",
    JSON.stringify(lib.__internals.meterPairOf(Object.assign(lib.__internals.visualDefaults(), { seatMeterMode: "custom", seatMeterFrom: "#ff0000", seatMeterTo: "#00ff00" }))) === JSON.stringify({ from: "#ff0000", to: "#00ff00" }) &&
    JSON.stringify(lib.__internals.meterPairOf(Object.assign(lib.__internals.visualDefaults(), { seatMeterMode: "solid", seatMeterFrom: "#ff0000" }))) === JSON.stringify({ from: "#ff0000", to: "#ff0000" }) &&
    lib.__internals.meterPairOf(Object.assign(lib.__internals.visualDefaults(), { seatMeterMode: "follow" })) === null);
}

finish("渲染冒烟");

