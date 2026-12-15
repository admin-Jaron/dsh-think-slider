/**
 * dsh-think-slider — 渲染冒烟（真 React 离线渲染）
 *
 * bundle.test.mjs 只守纯函数；「渲染期的 ReferenceError / hook 误用」要靠把
 * HighSpeedPanel 与 PluginSettingsCard 用真 React 真跑一遍 renderToString 才能抓到
 * （menuActiveRef 漏声明就是这一类：宿主日志里 slot.crashed，纯函数测试全绿）。
 *
 * 架构：插槽里只渲染**不可见锚点**；Think 样式（脑图标+能量竖条+HS 描边）由桥
 * 挂到官方模型选框按钮上（DOM 命令式，不经过 React），思考档位 portal 进官方行。
 * 单实例守卫按「每次 bundle 加载」隔离：每组断言用一次全新的工厂求值。
 */
import { createRequire } from "node:module";

import React from "react";
import { renderToString } from "react-dom/server";
import TestRenderer from "react-test-renderer";

import { check, section, finish, evaluateBundle, BUNDLE, FIVE_LEVELS, makeSnapshot, makeDirectory, UI_PRIMITIVES, makeRequireShim } from "./helpers.mjs";

// navigator 已在 helpers 钉成无语言（断言按 zh 恒等键走，不随跑测试的机器变）。

const requireAny = createRequire(import.meta.url);

const html = String.raw;

/** 官方样式表桩的 style 形状（cssRules 规则对象共用；两处消费同一工厂）。 */
const cssStyle = entries => { const names = Object.keys(entries); names.getPropertyValue = name => entries[name]; return names; };

/** 全新加载一次产物（各自独立的模块级状态，如单实例序号、设置缓存）。 */
function loadBundle() {
  globalThis.CustomEvent = class CustomEvent {};
  return evaluateBundle(BUNDLE, { addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => {}, matchMedia: () => ({ matches: false }) }, makeRequireShim(requireAny("react-dom")));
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

const LEVELS = FIVE_LEVELS;

function makeCtx(modelName, efforts) {
  const snapshot = makeSnapshot({ name: modelName, levels: efforts ?? LEVELS, defaultEffort: "medium" });
  return {
    modelDirectories: {
      directoryFor(sessionId) {
        if (sessionId !== "s1") throw new Error("scope not ready");
        return makeDirectory(snapshot);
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
  check("无 document（桥找不到行）→ 不注入思考档位容器", !out.includes("dts-inline"));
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
    // 设置变更沿：writeSettings 广播 → useSettings（uSES）→ 重渲染走一遍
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

section("空会话与渲染期资源");
{
  const lib = loadBundle();
  const snapshot = makeSnapshot({ provider: "p", model: "m" });
  let resolves = 0, subscriptions = 0, unsubscriptions = 0, loads = 0;
  const directory = makeDirectory(snapshot, {
    load: () => { loads++; },
    subscribe: () => { subscriptions++; return () => { unsubscriptions++; }; },
  });
  const ctx = { modelDirectories: { directoryFor() { resolves++; return directory; } } };
  let emptyOk = true;
  try {
    renderToString(React.createElement(lib.__internals.HighSpeedPanel, { sessionId: null, __ctx: ctx }));
    renderToString(React.createElement(lib.__internals.HighSpeedPanel, { sessionId: "s", __ctx: null }));
    renderToString(React.createElement(lib.__internals.HighSpeedPanel, { sessionId: "s", __ctx: ctx }));
  } catch (error) { emptyOk = false; }
  check("空会话或空 ctx 渲染不报错", emptyOk);
  check("未提交的渲染不解析目录、不订阅、不载入", resolves === 0 && subscriptions === 0 && loads === 0);
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.__internals.HighSpeedPanel, { sessionId: null, __ctx: ctx })); });
  TestRenderer.act(() => { renderer.update(React.createElement(lib.__internals.HighSpeedPanel, { sessionId: "s", __ctx: ctx })); });
  check("会话就绪后启动目录订阅和载入", subscriptions === 1 && resolves === 1 && loads === 1);
  TestRenderer.act(() => renderer.unmount());
  check("卸载后目录订阅恰好退订一次", unsubscriptions === 1);
}

section("会话切换隔离");
{
  const lib = loadBundle();
  const unsubscribed = [];
  const ctx = { modelDirectories: { directoryFor(sid) {
    return makeDirectory(makeSnapshot({ provider: "p", model: sid, defaultEffort: "high" }),
      { subscribe: () => () => unsubscribed.push(sid) });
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
  check("单档模型：思考档位不出现（ZCode 同款规则）", !out.includes("dts-slider"));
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
  check("预览亮暗两套都作用域在舞台上（暗块由 data-dts-appearance 选择，不跟宿主 body；不再有内联变量覆盖）",
    card.includes(html`data-dts-part="preview-vars"`) &&
    card.includes(".dts-preview__stage[data-dts-appearance='dark']") &&
    !card.includes("body[data-ds-dark-theme] .dts-preview__stage"));
  check("预览里的模型选框带 Think 样式（能量竖条；闪电图标已整体移除）",
    card.includes("dts-seat__meterFill") && !card.includes("dts-seat__boltText") &&
    !card.includes("⚡") && !card.includes("dts-seat__icon"));

  check("默认配置 = HS 那套：档位名挂采样色（顶格 = maxTo 实色）",
    card.includes("color:rgb(168, 85, 247)"));
  check("顶格演示完整：胶囊/文字 = maxTo 实色（2 处），能量竖条过阈值 = 渐变（跟随颜色区间），气泡在场",
    (card.match(/rgb\(168, 85, 247\)/g) ?? []).length === 2 &&
    card.includes("linear-gradient(0deg in oklab, #4d93f8 0%, #a855f7 100%)"));
  check("渐变色对联动隐藏：默认跟随颜色区间（无色对选择器），勾自定义才显示",
    !card.includes('aria-label="渐变色对 起始色"') && (() => {
      const libM = loadBundle();
      libM.__internals.writeSettings({ theme: { maxGradient: { follow: false, from: "#ff0000" } } });
      const cardM = renderToString(React.createElement(libM.__internals.PluginSettingsCard, {}));
      return cardM.includes('aria-label="渐变色对 起始色"') && cardM.includes('value="#ff0000"') &&
        JSON.stringify(libM.__internals.maxPairOf(Object.assign(libM.__internals.visualDefaults(), { sliderGradientFollow: false, sliderGradientFrom: "#ff0000" }))) === JSON.stringify({ from: "#ff0000", to: "#a855f7" }) &&
        JSON.stringify(libM.__internals.maxPairOf(libM.__internals.visualDefaults())) === JSON.stringify({ from: "#4d93f8", to: "#a855f7" });
    })());
  check("数值行带实时值：标签+值同行、整行拖动条在下（阈值/数量/速度/动效出现位置/档位数 5 行；档位数上限 6）",
    (card.match(/dts-card__rowHead/g) ?? []).length >= 5 &&
    (card.match(/>100%</g) ?? []).length === 2 && card.includes(">32<") && card.includes(">1.0×<") &&
    card.includes('max="6"'));
  check("动效数量配置即时生效（此前非 HS 分支忽略 count/speed → 预览恒 12 颗）",
    (() => {
      const cardB = renderCard({ theme: { bubbles: { count: 5 } } }).html;
      return (cardB.match(/class="dts-slider__bubble"/g) ?? []).length === 5 &&
        cardB.includes(">5<");
    })());
  check("13 个官方 Switch（7 结构 + 渐变自定义 + 选框描边/辉光 + 输入框描边/辉光/粒子；主题字段用路径键）",
    (card.match(/role="switch"/g) ?? []).length === 13 &&
    (card.match(/data-dts-key="/g) ?? []).length === 13 &&
    card.includes(html`data-dts-key="sliderStopsHoverGrow"`) &&
    card.indexOf(html`data-dts-key="sliderStopsHoverGrow"`) > card.indexOf(html`data-dts-key="sliderStops"`) &&
    card.includes(html`data-dts-key="theme.maxGradient.follow"`) &&
    card.includes(html`data-dts-key="theme.seat.borderOn"`) &&
    card.includes(html`data-dts-key="theme.seat.glowOn"`) &&
    card.includes(html`data-dts-key="theme.composer.borderOn"`) &&
    card.includes(html`data-dts-key="theme.composer.glowOn"`) &&
    card.includes(html`data-dts-key="theme.composer.particlesOn"`) &&
    !card.includes("surfaceLight") && !card.includes("vc.glowOn"));
  check("分组就近：样式预设组在最前（预设选择器），sliderOn/sliderStops/sliderBubbles 在思考档位组，seatThink/seatTextColor/theme.seat* 在模型选框组；退役的 highSpeed/autoHs 键不再出现",
    card.indexOf("样式预设") < card.indexOf(html`data-dts-key="sliderOn"`) &&
    card.indexOf('>颜色</div>') > card.indexOf('>样式预设</div>') &&
    card.indexOf('>颜色</div>') < card.indexOf('>思考档位</div>') &&
    card.indexOf(html`data-dts-key="sliderOn"`) < card.indexOf(html`data-dts-key="seatThink"`) &&
    !card.includes(html`data-dts-key="highSpeed"`) && !card.includes(html`data-dts-key="autoHs"`));
  check("恢复默认按钮在场（离线回退词典 zh）", card.includes("恢复默认"));
  check("分组标题齐全（样式预设/思考档位/颜色/模型选框/输入框）", ["模型选框", "思考档位", "颜色", "输入框", "样式预设"].every((g) => card.includes(g)));
  check("样式预设选择器在场：默认 / 高速两键，默认选中高速（唯一按下态的预设键）",
    card.includes(html`data-dts-preset="preset:zcode"`) && card.includes(html`data-dts-preset="preset:highspeed"`) &&
    (card.match(/data-dts-preset="preset:[a-z]+"[^>]*aria-pressed="true"/g) ?? []).length === 1 &&
    card.includes(">高速<") && card.includes(">默认<"));
  check("分区标题「样式预设」只渲染一次（曾因 rows 内 + section 包装双标题而重复）",
    (card.match(/样式预设/g) ?? []).length === 1);
  check("文案规范化：实时预览 / 档位动效 / 悬停放大 / 渐变色彩空间 + OKLab·OKLCH·sRGB 正式选项名；自动切换文案已移除",
    card.includes("实时预览") && !card.includes("不连宿主") &&
    card.includes("档位动效") && !card.includes("MAX 气泡") && card.includes("悬停放大") && !card.includes("圆点悬停放大") &&
    card.includes("渐变色彩空间") && card.includes(">OKLab<") && card.includes(">OKLCH<") && card.includes(">sRGB<") &&
    !card.includes("HighSpeed 模型自动切换") && !card.includes("GLM HighSpeed/FlashX"));
  check("样式配置区在场：颜色区间/阈值/竖条三态（跟随/固定/渐变）/粒子/描边/气泡控件 + 默认色回显",
    card.includes("渐变位置") && card.includes(">跟随档位<") && card.includes(">固定<") && card.includes(">渐变<") &&
    card.includes('aria-label="输入框 悬浮粒子 浅色模式"') && card.includes("动效速度") &&
    card.includes('value="#4d93f8"') && card.includes('value="#a855f7"'));
  check("思考档位与档位动效文案清晰，位置数值显示百分比", card.includes("思考档位") &&
    card.includes("档位滑杆") && card.includes("档位动效") && card.includes("出现位置") &&
    card.includes("渐变位置") && card.includes(">100%<") && !card.includes("启用滑杆") && !card.includes("气泡动效"));
  check("分组内颜色和气泡文案简短，控件仍有完整的无障碍名称",
    !card.includes(">外观<") && !card.includes("描边亮色") && !card.includes("粒子亮色") &&
    card.includes('aria-label="模型选框 描边 / 辉光 浅色模式"') && card.includes('aria-label="输入框 描边 / 辉光 深色模式"') &&
    card.includes('aria-label="颜色区间 起始色"') && card.includes('aria-label="颜色区间 结束色"') &&
    card.includes('aria-label="动效数量"') && card.includes('aria-label="动效速度"') && card.includes('aria-label="动效出现位置"'));

  // 配置改动 → 预览即时跟随（点击一下直接看效果）
  const cardFx = renderCard({ theme: { effort: { from: "#22c55e", to: "#4d93f8", space: "oklch" }, bubbles: { count: 12 } } }).html;
  check("颜色区间改绿蓝：档位名/胶囊/竖条阈值渐变全跟随（maxGradient.follow 默认跟随颜色区间）",
    (cardFx.match(/rgb\(77, 147, 248\)/g) ?? []).length === 2 &&
    cardFx.includes("linear-gradient(0deg in oklch shorter hue, #22c55e 0%, #4d93f8 100%)") &&
    cardFx.includes('value="#22c55e"'));

  const cardThinkOff = renderCard({ seatThink: false }).html;
  check("文字换色与 Think 样式互相独立：关竖条，档位名文字换色照常（顶格实色在场、竖条消失）",
    cardThinkOff.includes("color:rgb(168, 85, 247)") &&
    !cardThinkOff.includes(html`data-dts-part="preview-seat-think"`));
  const cardBorderOff = renderCard({ theme: { composer: { borderOn: false } } }).html;
  check("输入框描边关：舞台摘描边，选框描边不受牵连（两处独立配置）",
    !cardBorderOff.includes(html`data-dts-backdrop="1"`) &&
    cardBorderOff.includes(html`data-dts-seat="1"`));
  const cardSeatBorderOff = renderCard({ theme: { seat: { borderOn: false, glowOn: false } } }).html;
  check("选框描边/辉光关：席位摘两个属性，舞台不受牵连（辉光是独立开关）",
    !cardSeatBorderOff.includes(html`data-dts-seat="1"`) &&
    !cardSeatBorderOff.includes(html`data-dts-seat-glow="1"`) &&
    cardSeatBorderOff.includes(html`data-dts-backdrop="1"`) &&
    cardSeatBorderOff.includes(html`data-dts-glow="1"`));
  const cardSliderOff = renderCard({ sliderOn: false }).html;
  check("思考档位关：预览里滑杆消失（席位/舞台仍在）",
    !cardSliderOff.includes(html`data-dts-part="preview-slider"`) &&
    cardSliderOff.includes(html`data-dts-part="preview-seat"`));
  const cardStopsOff = renderCard({ sliderStops: false }).html;
  check("档位圆点关：预览里没有圆点", !cardStopsOff.includes(html`data-dts-part="stop"`));
  check("联动隐藏全面生效：滑杆关→圆点/气泡折叠；圆点关→悬停放大折叠；气泡关→数量/速度/阈值折叠；竖条关→竖条配色折叠",
    (() => {
      const a = renderCard({ sliderOn: false }).html;
      const b = renderCard({ sliderBubbles: false }).html;
      const c = renderCard({ seatThink: false }).html;
      const d = renderCard({ sliderStops: false }).html;
      return !a.includes("动效数量") && !a.includes(html`data-dts-key="sliderBubbles"`) &&
        !b.includes("动效数量") && !b.includes("动效出现位置") &&
        !d.includes(html`data-dts-key="sliderStopsHoverGrow"`) &&
        !c.includes("竖条配色") && c.includes(html`data-dts-key="seatTextColor"`);
    })());
}

section("档位文字配色");
{
  const follow = renderCard({ theme: { effort: { from: "#123456", to: "#abcdef" } } }).html;
  const fixed = renderCard({ theme: { text: { mode: "solid", color: "#f01234" } } }).html;
  const off = renderCard({ seatTextColor: false, theme: { text: { mode: "solid", color: "#f01234" } } }).html;
  check("默认跟随档位颜色，固定模式在预览使用独立颜色", follow.includes("color:rgb(171, 205, 239)") && fixed.includes("color:#f01234"));
  check("关闭文字配色隐藏其配置且不影响竖条设置", !off.includes("档位文字配色") && !off.includes("档位文字颜色") && off.includes("竖条配色"));
}
{
  const lib = loadBundle().__internals;
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard)); });
  const switchAt = key => renderer.root.findByProps({ "data-dts-key": key }).findByProps({ role: "switch" });
  const value = () => renderer.root.findByProps({ "data-dts-part": "preview-menu-value" });
  const preview = renderer.root.findByProps({ "data-dts-part": "preview" });
  const ancestor = (node, className) => { for (let p = node.parent; p; p = p.parent) if (p.props.className === className) return p; return null; };
  const sliderGroup = ancestor(switchAt("sliderOn"), "dts-card__group");
  const textGroup = ancestor(switchAt("menuTextColor"), "dts-card__group");
  check("动效流动方式选择与档位动效同一组", ancestor(renderer.root.findByProps({ "aria-label": "动效流动方式" }), "dts-card__group") ===
    ancestor(switchAt("sliderBubbles"), "dts-card__group"));
  check("流动方式选项使用平缓与活跃按钮", renderer.root.findByProps({ "aria-label": "动效流动方式" }).findAllByType("button").map(node => node.children.join("")).join(",") === "平缓,活跃");
  check("滑杆及其圆点、动效归入同一块，档位文字独立置于之后", sliderGroup && textGroup && sliderGroup !== textGroup &&
    sliderGroup.findAllByProps({ "data-dts-key": "sliderBubbles" }).length === 1 &&
    sliderGroup.parent.children.indexOf(sliderGroup) < textGroup.parent.children.indexOf(textGroup));
  check("恢复默认和保存位于实时预览中", preview.findAllByType("button").some(node => node.props.className === "dts-card__save") &&
    preview.findAllByType("button").some(node => node.children.includes("恢复默认")));
  check("菜单档位文字默认关闭且保留官方颜色", switchAt("menuTextColor").props["aria-checked"] === false && !value().props.style.color);
  TestRenderer.act(() => switchAt("menuTextColor").props.onClick());
  check("有未保存改动时放弃按钮位于实时预览中", preview.findAllByType("button").some(node => node.props.className === "dts-card__discard"));
  check("开启菜单档位文字后预览跟随档位", value().props.style.color === "rgb(168, 85, 247)");
  TestRenderer.act(() => renderer.root.findByProps({ "aria-label": "思考档位 档位文字配色" }).findAllByType("button").find(node => node.children.includes("固定")).props.onClick());
  TestRenderer.act(() => renderer.root.findByProps({ "aria-label": "思考档位 档位文字颜色 HEX" }).props.onChange({ currentTarget: { value: "#123456" } }));
  check("菜单文字固定色立即预览且不改选框文字", value().props.style.color === "#123456" && renderer.root.findByProps({ className: "dts-preview__seatEffort" }).props.style.color !== "#123456");
  TestRenderer.act(() => switchAt("sliderOn").props.onClick());
  check("滑杆关闭时仍可配置和预览菜单档位文字", value().props.style.color === "#123456" && renderer.root.findAllByProps({ "data-dts-part": "preview-slider" }).length === 0);
  check("滑杆关闭时隐藏圆点和动效，文字设置仍可使用", renderer.root.findAllByProps({ "data-dts-key": "sliderBubbles" }).length === 0 && switchAt("menuTextColor").props["aria-checked"] === true);
  TestRenderer.act(() => renderer.root.findByProps({ className: "dts-card__save" }).props.onClick());
  check("保存菜单文字配置独立于模型选框", lib.readSettings().menuTextColor && lib.readSettings().theme.menuText.color === "#123456" && lib.readSettings().theme.text.mode === "follow");
  TestRenderer.act(() => renderer.unmount());
}
section("设置卡交互");
{
  const lib = loadBundle().__internals;
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard)); });
  const group = label => renderer.root.findByProps({ role: "group", "aria-label": label });
  const choose = (label, text) => group(label).findAllByType("button").find(node => node.children.includes(text));
  const toggle = key => renderer.root.findByProps({ "data-dts-key": key }).findByProps({ role: "switch" }).props.onClick();
  TestRenderer.act(() => toggle("menuTextColor"));
  const labels = ["思考档位 档位文字配色", "动效流动方式", "渐变色彩空间", "竖条配色", "档位文字配色"];
  check("五处选项使用分组按钮且每组只有一个选中态", labels.every(label => {
    const buttons = group(label).findAllByType("button");
    return buttons.length >= 2 && buttons.every(node => node.props.type === "button") && buttons.filter(node => node.props["aria-pressed"] === true).length === 1;
  }) && renderer.root.findAllByType("select").length === 0);
  TestRenderer.act(() => choose("渐变色彩空间", "sRGB").props.onClick());
  TestRenderer.act(() => choose("竖条配色", "渐变").props.onClick());
  check("分组按钮即时更新选择并展开相关设置", choose("渐变色彩空间", "sRGB").props["aria-pressed"] === true &&
    choose("竖条配色", "渐变").props["aria-pressed"] === true &&
    renderer.root.findAllByType("input").some(node => node.props["aria-label"] === "色对 起始色 HEX"));
  TestRenderer.act(() => renderer.root.findByProps({ className: "dts-card__save" }).props.onClick());
  check("分组按钮选择保存到主题", lib.readSettings().theme.effort.space === "srgb" && lib.readSettings().theme.meter.mode === "custom");
  TestRenderer.act(() => renderer.unmount());
}
{
  const lib = loadBundle().__internals;
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard)); });
  const switchAt = key => renderer.root.findByProps({ "data-dts-key": key }).findByProps({ role: "switch" });
  const colorAt = label => renderer.root.findAllByType("input").find(node => node.props["aria-label"] === label);
  const gradientSwitch = () => switchAt("theme.maxGradient.follow");
  TestRenderer.act(() => gradientSwitch().props.onClick());
  const gradientGroup = renderer.root.findByProps({ "data-dts-key": "theme.maxGradient.follow" }).parent;
  check("自定义渐变开关和色对位于同一个独立边框组", gradientGroup.props.className === "dts-card__group" &&
    gradientGroup.findAllByProps({ "aria-label": "渐变色对 起始色" }).length === 1 &&
    gradientGroup.findAllByProps({ "aria-label": "渐变色对 结束色" }).length === 1);
  TestRenderer.act(() => gradientSwitch().props.onClick());
  check("关闭自定义渐变时色对隐藏", renderer.root.findAllByProps({ "aria-label": "渐变色对 起始色" }).length === 0);
  const dotGroup = renderer.root.findByProps({ "data-dts-key": "sliderStops" }).parent.parent;
  check("档位圆点和悬停放大位于同一个独立边框组", dotGroup.props.className === "dts-card__group" &&
    dotGroup.findAllByProps({ "data-dts-key": "sliderStopsHoverGrow" }).length === 1);
  TestRenderer.act(() => renderer.root.findByProps({ "data-dts-key": "sliderStops" }).findByType("span").props.onClick());
  check("关闭档位圆点只隐藏悬停设置，不改变其保存值", renderer.root.findAllByProps({ "data-dts-key": "sliderStopsHoverGrow" }).length === 0 && lib.readSettings().sliderStopsHoverGrow === true);
  TestRenderer.act(() => switchAt("sliderStops").props.onClick());
  check("重新开启圆点时恢复独立的悬停设置", switchAt("sliderStopsHoverGrow").props["aria-checked"] === true);
  for (const [prefix, label] of [["seat", "模型选框"], ["composer", "输入框"]]) {
    TestRenderer.act(() => switchAt(`theme.${prefix}.borderOn`).props.onClick());
    check(`${label}关闭描边但保留辉光时仍可设置辉光所用颜色`, !!colorAt(`${label} 描边 / 辉光 浅色模式`) && switchAt(`theme.${prefix}.glowOn`).props["aria-checked"] === true);
    TestRenderer.act(() => switchAt(`theme.${prefix}.glowOn`).props.onClick());
    check(`${label}描边和辉光都关闭时隐藏颜色`, !colorAt(`${label} 描边 / 辉光 浅色模式`));
  }
  const textMode = () => renderer.root.findByProps({ "aria-label": "档位文字配色" });
  TestRenderer.act(() => textMode().findAllByType("button").find(node => node.children.includes("固定")).props.onClick());
  TestRenderer.act(() => colorAt("档位文字颜色 HEX").props.onChange({ currentTarget: { value: "#123456" } }));
  check("固定文字颜色立即进入预览，保存前不修改会话设置", renderer.root.findByProps({ className: "dts-preview__seatEffort" }).props.style.color === "#123456" && lib.readSettings().theme.text.mode === "follow");
  TestRenderer.act(() => switchAt("seatTextColor").props.onClick());
  check("关闭文字时隐藏配色但保留草稿", renderer.root.findAllByProps({ "aria-label": "档位文字配色" }).length === 0);
  TestRenderer.act(() => switchAt("seatTextColor").props.onClick());
  check("重新开启文字后恢复固定颜色", textMode().findAllByType("button").find(node => node.children.includes("固定")).props["aria-pressed"] === true && colorAt("档位文字颜色").props.value === "#123456");
  TestRenderer.act(() => renderer.root.findByProps({ className: "dts-card__save" }).props.onClick());
  check("保存独立的文字配色", lib.readSettings().theme.text.mode === "solid" && lib.readSettings().theme.text.color === "#123456");
  TestRenderer.act(() => renderer.unmount());
}
{
  const lib = loadBundle().__internals;
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard)); });
  const input = (label) => renderer.root.findAllByType("input").find(node => node.props["aria-label"] === label);
  const edit = (value) => TestRenderer.act(() => input("颜色区间 起始色 HEX").props.onChange({ currentTarget: { value } }));
  const swatch = () => input("颜色区间 起始色");
  edit("12aBcD");
  check("输入六位 HEX 即时更新色块与预览草稿", swatch().props.value === "#12abcd" &&
    lib.readSettings().theme.effort.from !== "#12abcd" &&
    renderer.root.findByProps({ "data-dts-part": "preview-vars" }).props.dangerouslySetInnerHTML.__html.includes("#12abcd"));
  edit("#12x");
  check("无效颜色不进入预览草稿", input("颜色区间 起始色 HEX").props["aria-invalid"] === true && swatch().props.value === "#12abcd");
  TestRenderer.act(() => input("颜色区间 起始色 HEX").props.onBlur());
  check("无效颜色失焦后恢复已选颜色", input("颜色区间 起始色 HEX").props.value === "#12abcd");
  edit("#f0a");
  TestRenderer.act(() => input("颜色区间 起始色 HEX").props.onBlur());
  check("三位 HEX 失焦后展开并更新色块", swatch().props.value === "#ff00aa");
  TestRenderer.act(() => swatch().props.onChange({ currentTarget: { value: "#123456" } }));
  check("调色板修改同步到 HEX 输入框", input("颜色区间 起始色 HEX").props.value === "#123456");
  TestRenderer.act(() => renderer.root.findByProps({ className: "dts-card__save" }).props.onClick());
  check("保存后 HEX 颜色进入已保存设置", lib.readSettings().theme.effort.from === "#123456");
  TestRenderer.act(() => renderer.unmount());
}
{
  const lib = loadBundle().__internals;
  const doc = { styleSheets: [{ cssRules: [
    { selectorText: "body", cssRules: [], style: cssStyle({ "--dsw-alias-bg-base": "white", "--dsw-alias-label-primary": "black" }) },
    { selectorText: "body[data-ds-dark-theme]", cssRules: [], style: cssStyle({ "--dsw-alias-bg-base": "black", "--dsw-alias-label-primary": "white" }) },
  ] }] };
  const light = lib.officialPreviewTokens(doc, null, false), dark = lib.officialPreviewTokens(doc, null, true);
  check("官方样式规则即使支持 CSS 嵌套也能读取两套预览令牌", light["--dsw-alias-bg-base"] === "white" &&
    dark["--dsw-alias-bg-base"] === "black" && dark["--dsw-alias-label-primary"] === "white");
}
{
  const lib = loadBundle().__internals;
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard)); });
  const switchAt = (key) => renderer.root.findByProps({ "data-dts-key": key }).findByProps({ role: "switch" });
  TestRenderer.act(() => switchAt("sliderBubbles").props.onClick());
  check("关闭气泡只改草稿，预览和子配置即时隐藏", lib.readSettings().sliderBubbles === true &&
    renderer.root.findAllByProps({ "data-dts-part": "bubbles" }).length === 0 &&
    renderer.root.findAllByProps({ "aria-label": "动效速度" }).length === 0);
  TestRenderer.act(() => renderer.root.findByProps({ className: "dts-card__discard" }).props.onClick());
  check("放弃恢复预览和开关状态", switchAt("sliderBubbles").props["aria-checked"] === true &&
    renderer.root.findAllByProps({ "data-dts-part": "bubbles" }).length === 1);
  TestRenderer.act(() => switchAt("sliderBubbles").props.onClick());
  TestRenderer.act(() => renderer.root.findByProps({ className: "dts-card__save" }).props.onClick());
  check("保存将官方开关的草稿写入设置", lib.readSettings().sliderBubbles === false);
  TestRenderer.act(() => renderer.unmount());
}
{
  const lib = loadBundle().__internals;
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard)); });
  const range = renderer.root.findByProps({ "data-dts-part": "preview-count" }).findByType("input");
  let threw = null;
  try {
    TestRenderer.act(() => range.props.onChange({ currentTarget: { value: "99" } }));
  } catch (error) { threw = error; }
  const value = renderer.root.findByProps({ "data-dts-part": "preview-count" }).findByProps({ className: "dts-card__val" });
  check("预览档位数越界输入会收口而不是让滑杆渲染崩溃", threw === null && value.children.join("") === "6");
  TestRenderer.act(() => renderer.unmount());
}
{
  const lib = loadBundle().__internals;
  const oldDocument = globalThis.document;
  const doc = { head: null, styleSheets: [{ cssRules: [
    { selectorText: "body", style: cssStyle({ "--dsw-alias-card-fill": "white", "--dsw-alias-label-primary": "black" }) },
    { selectorText: "body[data-ds-dark-theme]", style: cssStyle({ "--dsw-alias-card-fill": "black", "--dsw-alias-label-primary": "white" }) },
  ] }] };
  lib.writeSettings({ theme: { composer: { particlesOn: false } } });
  globalThis.document = doc;
  let renderer;
  try {
    TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard)); });
    const group = renderer.root.findByProps({ "aria-label": "外观" });
    TestRenderer.act(() => group.findAllByType("button").find(node => node.children.includes("深色")).props.onClick());
    const preview = renderer.root.findByProps({ "data-dts-part": "preview" });
    check("官方深色令牌作用于整个预览卡片", preview.props.style["--dsw-alias-card-fill"] === "black" &&
      preview.props.style["--dsw-alias-label-primary"] === "white" && preview.props["data-dts-appearance"] === "dark");
    TestRenderer.act(() => renderer.unmount());
  } finally {
    if (oldDocument === undefined) delete globalThis.document; else globalThis.document = oldDocument;
  }
}
{
  const lib = loadBundle().__internals;
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard)); });
  const stage = () => renderer.root.findByProps({ "data-dts-part": "preview-stage" });
  // 预览变量走 <style> 通道：亮块常驻舞台、暗块由 data-dts-appearance 选择（不再是内联覆盖）。
  const varsCss = () => renderer.root.findByProps({ "data-dts-part": "preview-vars" }).props.dangerouslySetInnerHTML.__html;
  const appearance = () => renderer.root.findByProps({ "aria-label": "外观" });
  const choose = label => appearance().findAllByType("button").find(node => node.children.includes(label)).props.onClick();
  TestRenderer.act(() => choose("深色"));
  check("深色只影响预览（舞台外观属性 + 暗块选择器读暗色描边），不写入设置",
    stage().props["data-dts-appearance"] === "dark" &&
    varsCss().includes(".dts-preview__stage[data-dts-appearance='dark']{--dts-seat-border:" + lib.readSettings().theme.seat.borderDark + ";--dts-composer-border:" + lib.readSettings().theme.composer.borderDark + ";}") &&
    !Object.hasOwn(lib.readSettings(), "appearance"));
  TestRenderer.act(() => choose("浅色"));
  check("浅色预览读亮色描边（亮块常驻舞台作用域）", stage().props["data-dts-appearance"] === "light" &&
    varsCss().includes(".dts-preview__stage{") &&
    varsCss().includes("--dts-composer-border:" + lib.readSettings().theme.composer.borderLight + ";"));
  TestRenderer.act(() => choose("跟随系统"));
  check("跟随系统可重新选择", appearance().findAllByType("button").find(node => node.children.includes("跟随系统")).props["aria-pressed"] === true);
  TestRenderer.act(() => renderer.unmount());
}
{
  const lib = loadBundle().__internals;
  const oldObserver = globalThis.ResizeObserver;
  const observers = [];
  globalThis.ResizeObserver = class {
    constructor(callback) { this.callback = callback; this.targets = []; this.disconnected = false; observers.push(this); }
    observe(node) { this.targets.push(node); }
    disconnect() { this.disconnected = true; }
  };
  let fillWidth = 140;
  const fill = { getBoundingClientRect: () => ({ width: fillWidth }) };
  const values = {};
  const slider = { style: { setProperty(name, value) { values[name] = value; } },
    querySelector: () => fill, getBoundingClientRect: () => ({ width: 280 }) };
  let renderer;
  try {
    TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard), {
      createNodeMock: node => node.props["data-dts-part"] === "preview-slider" ? slider : null,
    }); });
    const toggle = () => renderer.root.findByProps({ "data-dts-key": "sliderOn" }).findByProps({ role: "switch" }).props.onClick();
    check("预览按填充层宽度计算气泡时长", values["--dts-bubble-distance"] === "0.5" && observers[0].targets.includes(fill));
    fillWidth = 280; observers[0].callback();
    check("气泡宽度加倍时周期与错峰的宽度系数加倍", values["--dts-bubble-distance"] === "1");
    TestRenderer.act(toggle);
    TestRenderer.act(toggle);
    check("关闭再开启滑杆后重新观察预览宽度", observers[0].disconnected && observers.length === 2 && observers[1].targets.includes(fill));
    TestRenderer.act(() => renderer.unmount());
  } finally {
    if (oldObserver === undefined) delete globalThis.ResizeObserver; else globalThis.ResizeObserver = oldObserver;
  }
}

section("预览圆点悬停几何");
{
  const lib = loadBundle().__internals;
  let renderer, left = 0;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard)); });
  const range = () => renderer.root.findByProps({ "data-dts-part": "preview-range" });
  const hover = () => range().props.onPointerMove({ clientX: 14, pointerType: "mouse", currentTarget: { getBoundingClientRect: () => ({ left, width: 300 }) } });
  const hovered = () => renderer.root.findAllByProps({ "data-dts-part": "stop" }).findIndex(n => n.props["data-hovered"] === "true");
  TestRenderer.act(hover);
  check("预览圆点可悬停放大", hovered() === 0);
  left = 100;
  TestRenderer.act(hover);
  check("预览轨道移动后相同坐标重新计算悬停", hovered() === -1);
  TestRenderer.act(() => renderer.unmount());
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
  check("竖条 custom 色对：纯色与渐变都走独立色对（follow = 缺省采样对；色对由 vc 的 seatMeter* 键自派生）",
    (() => {
      const vcCustom = Object.assign(lib.__internals.visualDefaults(), { seatMeterMode: "custom", seatMeterFrom: "#ff0000", seatMeterTo: "#00ff00" });
      return f(vcCustom, false, 0.5) === "rgb(128, 128, 0)" &&
        f(vcCustom, true, 0).includes("oklab") &&
        f(vc, true, 0).includes("oklab");
    })());
  check("竖条 solid = 固定纯色（to=from：采样恒同色，阈值态 = 退化渐变，一个色）",
    (() => {
      const vcSolid = Object.assign(lib.__internals.visualDefaults(), { seatMeterMode: "solid", seatMeterFrom: "#ff0000" });
      return f(vcSolid, false, 0) === "rgb(255, 0, 0)" &&
        f(vcSolid, false, 0.5) === "rgb(255, 0, 0)" &&
        f(vcSolid, true, 0) === "linear-gradient(0deg in oklab, #ff0000 0%, #ff0000 100%)";
    })());
  check("竖条色对三态单一来源（meterPairOf：custom 独立色对 / solid to=from / follow = null）",
    JSON.stringify(lib.__internals.meterPairOf(Object.assign(lib.__internals.visualDefaults(), { seatMeterMode: "custom", seatMeterFrom: "#ff0000", seatMeterTo: "#00ff00" }))) === JSON.stringify({ from: "#ff0000", to: "#00ff00" }) &&
    JSON.stringify(lib.__internals.meterPairOf(Object.assign(lib.__internals.visualDefaults(), { seatMeterMode: "solid", seatMeterFrom: "#ff0000" }))) === JSON.stringify({ from: "#ff0000", to: "#ff0000" }) &&
    lib.__internals.meterPairOf(Object.assign(lib.__internals.visualDefaults(), { seatMeterMode: "follow" })) === null);
}

finish("渲染冒烟");

