/**
 * dsh-think-slider — 渲染冒烟（真 React 离线渲染）
 *
 * bundle.test.mjs 只守纯函数；「渲染期的 ReferenceError / hook 误用」要靠把
 * HighSpeedPanel 与 PluginSettingsCard 用真 React 真跑一遍 renderToString 才能抓到
 * （menuActiveRef 漏声明就是这一类：宿主日志里 slot.crashed，纯函数测试全绿）。
 *
 * 架构：插槽里只渲染**不可见锚点**；Think 样式（脑图标+档位指示条+HS 描边）由桥
 * 挂到官方模型选择器按钮上（DOM 命令式，不经过 React），推理等级 portal 进官方行。
 * 单实例守卫按「每次 bundle 加载」隔离：每组断言用一次全新的工厂求值。
 */
import { createRequire } from "node:module";

import React from "react";
import { renderToString } from "react-dom/server";
import TestRenderer from "react-test-renderer";
import { bindOfficialLocale } from "./official-locale.js";

import { check, section, finish, evaluateBundle, BUNDLE, FIVE_LEVELS, makeSnapshot, makeDirectory, UI_PRIMITIVES, makeRequireShim } from "./helpers.mjs";

function matchesInputLabel(node, label) {
  const hex = label.endsWith(' HEX');
  return node.props['aria-label'] === (hex ? label.slice(0, -4) : label) && (!hex || node.props.type === 'text');
}

// navigator 已在 helpers 钉成无语言（断言按 zh 恒等键走，不随跑测试的机器变）。

const requireAny = createRequire(import.meta.url);

const html = String.raw;

/** 官方样式表桩的 style 形状（cssRules 规则对象共用；两处消费同一工厂）。 */
const cssStyle = entries => { const names = Object.keys(entries); names.getPropertyValue = name => entries[name]; return names; };

/** 全新加载一次产物（各自独立的模块级状态，如单实例序号、设置缓存）。 */
function loadBundle() {
  globalThis.CustomEvent = class CustomEvent {};
  return bindOfficialLocale(evaluateBundle(BUNDLE, { addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => {}, matchMedia: () => ({ matches: false }) }, makeRequireShim(requireAny("react-dom"))));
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
  check("插槽里没有可见 UI（Think 样式走桥挂到官方模型选择器上，不在 React 树里）",
    !out.includes("dts-think") && !out.includes("dts-seat") && !out.includes(">High<"));
  check("无 document（桥找不到行）→ 不注入推理等级容器", !out.includes("dts-inline"));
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
  check("单档模型：推理等级不出现（ZCode 同款规则）", !out.includes("dts-slider"));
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
  check("预览里的模型选择器带 Think 样式（档位指示条；闪电图标已整体移除）",
    card.includes("dts-seat__meterFill") && !card.includes("dts-seat__boltText") &&
    !card.includes("⚡") && !card.includes("dts-seat__icon"));

  check("默认配置 = HS 那套：档位名挂采样色（顶格 = maxTo 实色）",
    card.includes("color:rgb(173, 70, 255)"));
  check("顶格演示完整：胶囊/文字 = maxTo 实色（2 处），档位指示条过阈值 = 渐变（跟随颜色），气泡在场",
    (card.match(/rgb\(173, 70, 255\)/g) ?? []).length >= 1 && card.includes("data-max=\"true\"") &&
    card.includes("linear-gradient(0deg in oklab, #2b7fff 0%, #ad46ff 100%)"));
  check("预览竖条使用完整高度渐变并由填充裁剪", card.includes("100% 100cqh no-repeat"));
  check("默认预设使用独立动效渐变，可切换为跟随基础颜色", card.includes('aria-label="动效配色 浅色 起始色"') && (() => {
    const libM = loadBundle();
    libM.__internals.writeSettings({ theme: { maxGradient: { follow: true } } });
    const cardM = renderToString(React.createElement(libM.__internals.PluginSettingsCard, {}));
    return !cardM.includes('aria-label="动效配色 浅色 起始色"');
  })());
  check("数值行带实时值：标签+值同行、整行拖动条在下（阈值/数量/速度/档位动效 阈值/档位数 5 行；档位数上限 6）",
    (card.match(/dts-card__rowHead/g) ?? []).length >= 4 &&
    (card.match(/>100%</g) ?? []).length === 1 && card.includes(">32<") && card.includes(">1.0×<") &&
    card.includes('max="6"'));
  check("档位动效 数量配置即时生效（此前非 HS 分支忽略 count/speed → 预览恒 12 颗）",
    (() => {
      const cardB = renderCard({ theme: { bubbles: { count: 5 } } }).html;
      return (cardB.match(/class="dts-slider__bubble"/g) ?? []).length === 5 &&
        cardB.includes(">5<");
    })());
  check("15 个官方 Switch（7 结构 + 渐变自定义 + 选框描边/辉光 + 输入框描边/辉光/粒子 + 低档减少气泡/降低速度；主题字段用路径键）",
    (card.match(/role="switch"/g) ?? []).length === 15 &&
    (card.match(/data-dts-key="/g) ?? []).length === 15 &&
    card.includes(html`data-dts-key="sliderStopsHoverGrow"`) &&
    card.indexOf(html`data-dts-key="sliderStopsHoverGrow"`) > card.indexOf(html`data-dts-key="sliderStops"`) &&
    card.includes(html`data-dts-key="theme.bubbles.countFade"`) &&
    card.includes(html`data-dts-key="theme.bubbles.speedFade"`) &&
    card.includes(html`data-dts-key="theme.maxGradient.follow"`) &&
    card.includes(html`data-dts-key="theme.seat.borderOn"`) &&
    card.includes(html`data-dts-key="theme.seat.glowOn"`) &&
    card.includes(html`data-dts-key="theme.composer.borderOn"`) &&
    card.includes(html`data-dts-key="theme.composer.glowOn"`) &&
    card.includes(html`data-dts-key="theme.composer.particlesOn"`) &&
    !card.includes("surfaceLight") && !card.includes("vc.glowOn"));
  check("分组就近：样式预设组在最前（预设选择器），sliderOn/sliderStops/sliderBubbles 在推理等级组，seatThink/seatTextColor/theme.seat* 在模型选择器组；退役的 highSpeed/autoHs 键不再出现",
    card.indexOf("样式预设") < card.indexOf(html`data-dts-key="sliderOn"`) &&
    card.indexOf('>颜色</div>') > card.indexOf('>样式预设</div>') &&
    card.indexOf('>颜色</div>') < card.indexOf('>推理等级</div>') &&
    card.indexOf(html`data-dts-key="sliderOn"`) < card.indexOf(html`data-dts-key="seatThink"`) &&
    !card.includes(html`data-dts-key="highSpeed"`) && !card.includes(html`data-dts-key="autoHs"`));
  check("恢复默认按钮使用宿主词典", card.includes("恢复默认"));
  check("分组标题齐全（样式预设/推理等级/颜色/模型选择器/输入框）", ["模型选择器", "推理等级", "颜色", "输入框", "样式预设"].every((g) => card.includes(g)));
  check("样式预设选择器在场：默认 / 高速两键，默认选中高速（唯一按下态的预设键）",
    card.includes(html`data-dts-preset="preset:zcode"`) && card.includes(html`data-dts-preset="preset:highspeed"`) &&
    (card.match(/data-dts-preset="preset:[a-z]+"[^>]*aria-pressed="true"/g) ?? []).length === 1 &&
    card.includes(">高速<") && card.includes(">默认<"));
  check("分区标题「样式预设」只渲染一次（曾因 rows 内 + section 包装双标题而重复）",
    (card.match(/样式预设/g) ?? []).length === 1);
  check("文案规范化：档位动效 / 悬停放大 / 渐变色彩空间 + OKLab·OKLCH·sRGB 正式选项名；自动切换文案已移除",
    !card.includes("不连宿主") &&
    card.includes("档位动效") && !card.includes("MAX 气泡") && card.includes("悬停放大") && !card.includes("圆点悬停放大") &&
    card.includes("渐变色彩空间") && card.includes(">OKLab<") && card.includes(">OKLCH<") && card.includes(">sRGB<") &&
    !card.includes("HighSpeed 模型自动切换") && !card.includes("GLM HighSpeed/FlashX"));
  check("样式配置区在场：颜色/阈值/竖条三态（跟随/固定/渐变）/粒子/描边/气泡控件 + 默认色回显",
    !card.includes("渐变位置") && card.includes(">跟随档位<") && card.includes(">固定<") && card.includes(">渐变<") &&
    card.includes('aria-label="输入框 悬浮粒子 浅色"') && card.includes("档位动效 速度") &&
    card.includes('value="#2b7fff"') && card.includes('value="#ad46ff"'));
  check("推理等级与档位动效文案清晰，位置数值显示百分比", card.includes("推理等级") &&
    card.includes("档位滑杆") && card.includes("档位动效") && card.includes("阈值") &&
    !card.includes("渐变位置") && card.includes(">100%<") && !card.includes("启用滑杆") && !card.includes("气泡动效"));
  const decoratedCard = renderCard({ theme: { seat: { borderOn: true, glowOn: true } } }).html;
  check("分组内颜色和气泡文案简短，控件仍有完整的无障碍名称",
    !card.includes(">外观<") && !card.includes("描边亮色") && !card.includes("粒子亮色") &&
    decoratedCard.includes('aria-label="模型选择器 描边 浅色"') && card.includes('aria-label="输入框 辉光 深色"') &&
    card.includes('aria-label="颜色"') && card.includes('aria-label="颜色 深色"') &&
    card.includes('aria-label="档位动效 数量"') && card.includes('aria-label="档位动效 速度"') && card.includes('aria-label="档位动效 阈值"'));

  // 配置改动 → 预览即时跟随（点击一下直接看效果）
  const cardFx = renderCard({ theme: { effort: { mode: "gradient", from: "#22c55e", to: "#4d93f8", space: "oklch" }, maxGradient: { follow: true }, bubbles: { count: 12 } } }).html;
  check("颜色改绿蓝：档位名/胶囊/竖条阈值渐变全跟随（maxGradient.follow 默认跟随颜色）",
    (cardFx.match(/rgb\(77, 147, 248\)/g) ?? []).length >= 2 &&
    cardFx.includes("linear-gradient(0deg in oklch shorter hue, #22c55e 0%, #4d93f8 100%)") &&
    cardFx.includes('value="#22c55e"'));

  const cardThinkOff = renderCard({ seatThink: false }).html;
  check("文字换色与 Think 样式互相独立：关竖条，档位名文字换色照常（顶格实色在场、竖条消失）",
    cardThinkOff.includes("color:rgb(173, 70, 255)") &&
    !cardThinkOff.includes(html`data-dts-part="preview-seat-think"`));
  const cardBorderOff = renderCard({ theme: { seat: { borderOn: true }, composer: { borderOn: false } } }).html;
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
  check("推理等级关：预览里滑杆消失（席位/舞台仍在）",
    !cardSliderOff.includes(html`data-dts-part="preview-slider"`) &&
    cardSliderOff.includes(html`data-dts-part="preview-seat"`));
  const cardStopsOff = renderCard({ sliderStops: false }).html;
  check("档位圆点关：预览里没有圆点", !cardStopsOff.includes(html`data-dts-part="stop"`));
  check("联动隐藏全面生效：滑杆关→圆点/气泡折叠；圆点关→悬停放大折叠；气泡关→数量/速度/阈值折叠；竖条关→档位指示条 配色折叠",
    (() => {
      const a = renderCard({ sliderOn: false }).html;
      const b = renderCard({ sliderBubbles: false }).html;
      const c = renderCard({ seatThink: false }).html;
      const d = renderCard({ sliderStops: false }).html;
      return !a.includes("档位动效 数量") && !a.includes(html`data-dts-key="sliderBubbles"`) &&
        !b.includes("档位动效 数量") && !b.includes("档位动效 阈值") &&
        !d.includes(html`data-dts-key="sliderStopsHoverGrow"`) &&
        !c.includes("档位指示条 配色") && c.includes(html`data-dts-key="seatTextColor"`);
    })());
}

section("档位文字 配色");
{
  const follow = renderCard({ theme: { effort: { mode: "gradient", from: "#123456", to: "#abcdef" }, maxGradient: { follow: true } } }).html;
  const fixed = renderCard({ theme: { text: { mode: "solid", color: "#f01234" } } }).html;
  const off = renderCard({ seatTextColor: false, theme: { text: { mode: "solid", color: "#f01234" } } }).html;
  check("默认跟随档位颜色，固定模式在预览使用独立颜色", follow.includes("color:rgb(171, 205, 239)") && fixed.includes("color:#f01234"));
  check("关闭文字配色隐藏其配置且不影响竖条设置", !off.includes('aria-label="档位文字 配色"') && !off.includes('aria-label="档位文字 颜色"') && off.includes("档位指示条 配色"));
}
{
  const lib = loadBundle().__internals;
  lib.writeSettings({ menuTextColor: false });
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard)); });
  const switchAt = key => renderer.root.findByProps({ "data-dts-key": key }).findByProps({ role: "switch" });
  const value = () => renderer.root.findByProps({ "data-dts-part": "preview-menu-value" });
  const preview = renderer.root.findByProps({ "data-dts-part": "preview" });
  const ancestor = (node, className) => { for (let p = node.parent; p; p = p.parent) if (p.props.className === className) return p; return null; };
  const sliderGroup = ancestor(switchAt("sliderOn"), "dts-card__group");
  const textGroup = ancestor(switchAt("menuTextColor"), "dts-card__group");
  check("档位动效 流动方式选择与档位动效同一组", ancestor(renderer.root.findByProps({ "aria-label": "档位动效 流动方式" }), "dts-card__group") ===
    ancestor(switchAt("sliderBubbles"), "dts-card__group"));
  check("流动方式选项使用平缓与活跃按钮", renderer.root.findByProps({ "aria-label": "档位动效 流动方式" }).findAllByType("button").map(node => node.children.join("")).join(",") === "平缓,活跃");
  check("滑杆及其圆点、动效归入同一块，档位文字独立置于之后", sliderGroup && textGroup && sliderGroup !== textGroup &&
    sliderGroup.findAllByProps({ "data-dts-key": "sliderBubbles" }).length === 1 &&
    (() => { const flat = []; (function walk(node) { flat.push(node); (node.children || []).forEach(walk); })(renderer.root);
      return flat.indexOf(sliderGroup) < flat.indexOf(textGroup); })());
  check("恢复默认和保存位于实时预览中", preview.findAllByType("button").some(node => node.props.className === "dts-card__save") &&
    preview.findAllByType("button").some(node => node.children.includes("恢复默认")));
  check("菜单档位文字默认关闭且保留官方颜色", switchAt("menuTextColor").props["aria-checked"] === false && !value().props.style.color);
  TestRenderer.act(() => switchAt("menuTextColor").props.onClick());
  check("有未保存改动时放弃按钮位于实时预览中", preview.findAllByType("button").some(node => node.props.className === "dts-card__discard"));
  check("开启菜单档位文字后预览跟随档位", value().props.style.color === "rgb(173, 70, 255)");
  TestRenderer.act(() => renderer.root.findByProps({ "aria-label": "推理等级 档位文字 配色" }).findAllByType("button").find(node => node.children.includes("固定")).props.onClick());
  TestRenderer.act(() => renderer.root.findByProps({ "aria-label": "推理等级 档位文字 颜色", type: "text" }).props.onChange({ currentTarget: { value: "#123456" } }));
  check("菜单文字固定色立即预览且不改选框文字", value().props.style.color === "#123456" && renderer.root.findByProps({ className: "dts-preview__seatEffort" }).props.style.color !== "#123456");
  TestRenderer.act(() => switchAt("sliderOn").props.onClick());
  check("滑杆关闭时仍可配置和预览菜单档位文字", value().props.style.color === "#123456" && renderer.root.findAllByProps({ "data-dts-part": "preview-slider" }).length === 0);
  check("滑杆关闭时隐藏圆点和动效，文字设置仍可使用", renderer.root.findAllByProps({ "data-dts-key": "sliderBubbles" }).length === 0 && switchAt("menuTextColor").props["aria-checked"] === true);
  TestRenderer.act(() => renderer.root.findByProps({ className: "dts-card__save" }).props.onClick());
  check("保存菜单文字配置独立于模型选择器", lib.readSettings().menuTextColor && lib.readSettings().theme.menuText.color === "#123456" && lib.readSettings().theme.text.mode === "follow");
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
  const labels = ["推理等级 档位文字 配色", "档位动效 流动方式", "渐变色彩空间", "档位指示条 配色", "档位文字 配色"];
  check("五处选项使用分组按钮且每组只有一个选中态", labels.every(label => {
    const buttons = group(label).findAllByType("button");
    return buttons.length >= 2 && buttons.every(node => node.props.type === "button") && buttons.filter(node => node.props["aria-pressed"] === true).length === 1;
  }) && renderer.root.findAllByType("select").length === 0);
  TestRenderer.act(() => choose("渐变色彩空间", "sRGB").props.onClick());
  TestRenderer.act(() => choose("档位指示条 配色", "渐变").props.onClick());
  check("分组按钮即时更新选择并展开相关设置", choose("渐变色彩空间", "sRGB").props["aria-pressed"] === true &&
    choose("档位指示条 配色", "渐变").props["aria-pressed"] === true &&
    renderer.root.findAllByType("input").some(node => matchesInputLabel(node, "色对 起始色 HEX")));
  TestRenderer.act(() => renderer.root.findByProps({ className: "dts-card__save" }).props.onClick());
  check("分组按钮选择保存到主题", lib.readSettings().theme.effort.space === "srgb" && lib.readSettings().theme.meter.mode === "custom");
  TestRenderer.act(() => renderer.unmount());
}
{
  const lib = loadBundle().__internals;
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard)); });
  const switchAt = key => renderer.root.findByProps({ "data-dts-key": key }).findByProps({ role: "switch" });
  const colorAt = label => renderer.root.findAllByType("input").find(node => matchesInputLabel(node, label));
  const gradientSwitch = () => switchAt("theme.maxGradient.follow");
  const ancestor = (node, className) => { for (let p = node.parent; p; p = p.parent) if (p.props.className === className) return p; return null; };
  const gradientGroup = ancestor(renderer.root.findByProps({ "data-dts-key": "theme.maxGradient.follow" }), "dts-card__group");
  check("动效配色开关和色对位于同一个独立边框组", gradientSwitch().props["aria-label"] === "动效配色" && gradientGroup.props.className === "dts-card__group" &&
    gradientGroup.findAllByProps({ "aria-label": "动效配色 浅色 起始色", type: "color" }).length === 1 &&
    gradientGroup.findAllByProps({ "aria-label": "动效配色 浅色 结束色", type: "color" }).length === 1);
  TestRenderer.act(() => gradientSwitch().props.onClick());
  check("关闭自定义渐变时色对隐藏", renderer.root.findAllByProps({ "aria-label": "动效配色 浅色 起始色" }).length === 0);
  const dotGroup = ancestor(renderer.root.findByProps({ "data-dts-key": "sliderStops" }), "dts-card__group");
  check("档位圆点和悬停放大位于同一个独立边框组", dotGroup.props.className === "dts-card__group" &&
    dotGroup.findAllByProps({ "data-dts-key": "sliderStopsHoverGrow" }).length === 1);
  TestRenderer.act(() => renderer.root.findByProps({ "data-dts-key": "sliderStops" }).findByType("span").props.onClick());
  check("关闭档位圆点只隐藏悬停设置，不改变其保存值", renderer.root.findAllByProps({ "data-dts-key": "sliderStopsHoverGrow" }).length === 0 && lib.readSettings().sliderStopsHoverGrow === true);
  TestRenderer.act(() => switchAt("sliderStops").props.onClick());
  check("重新开启圆点时恢复独立的悬停设置", switchAt("sliderStopsHoverGrow").props["aria-checked"] === true);
  const surroundingGroup = node => { for (let current = node.parent; current; current = current.parent) if (current.props.className === "dts-card__group") return current; return null; };
  for (const [prefix, label] of [["seat", "模型选择器"], ["composer", "输入框"]]) {
    TestRenderer.act(() => switchAt(`theme.${prefix}.borderOn`).props.onClick());
    check(`${label}关闭描边但保留辉光时仍可设置辉光所用颜色`, !!colorAt(`${label} 辉光 浅色`) && !colorAt(`${label} 描边 浅色`) && switchAt(`theme.${prefix}.glowOn`).props["aria-checked"] === true);
    TestRenderer.act(() => switchAt(`theme.${prefix}.glowOn`).props.onClick());
    check(`${label}描边和辉光都关闭时隐藏颜色`, !colorAt(`${label} 辉光 浅色`) && !colorAt(`${label} 描边 浅色`));
    TestRenderer.act(() => switchAt(`theme.${prefix}.borderOn`).props.onClick());
    check(`${label}仅开启描边时只显示描边颜色`, !!colorAt(`${label} 描边 浅色`) && !colorAt(`${label} 辉光 浅色`) &&
      !!surroundingGroup(switchAt(`theme.${prefix}.borderOn`)) && !!surroundingGroup(switchAt(`theme.${prefix}.glowOn`)) &&
      surroundingGroup(switchAt(`theme.${prefix}.borderOn`)) !== surroundingGroup(switchAt(`theme.${prefix}.glowOn`)));
  }
  const textMode = () => renderer.root.findByProps({ "aria-label": "档位文字 配色" });
  TestRenderer.act(() => textMode().findAllByType("button").find(node => node.children.includes("固定")).props.onClick());
  TestRenderer.act(() => colorAt("档位文字 颜色 HEX").props.onChange({ currentTarget: { value: "#123456" } }));
  check("固定文字颜色立即进入预览，保存前不修改会话设置", renderer.root.findByProps({ className: "dts-preview__seatEffort" }).props.style.color === "#123456" && lib.readSettings().theme.text.mode === "follow");
  TestRenderer.act(() => switchAt("seatTextColor").props.onClick());
  check("关闭文字时隐藏配色但保留草稿", renderer.root.findAllByProps({ "aria-label": "档位文字 配色" }).length === 0);
  TestRenderer.act(() => switchAt("seatTextColor").props.onClick());
  check("重新开启文字后恢复固定颜色", textMode().findAllByType("button").find(node => node.children.includes("固定")).props["aria-pressed"] === true && colorAt("档位文字 颜色").props.value === "#123456");
  TestRenderer.act(() => renderer.root.findByProps({ className: "dts-card__save" }).props.onClick());
  check("保存独立的文字配色", lib.readSettings().theme.text.mode === "solid" && lib.readSettings().theme.text.color === "#123456");
  TestRenderer.act(() => renderer.unmount());
}
{
  const lib = loadBundle().__internals;
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard)); });
  TestRenderer.act(() => renderer.root.findByProps({ role: "group", "aria-label": "颜色" }).findAllByType("button").find(n => n.children.includes("渐变")).props.onClick());
  const input = (label) => renderer.root.findAllByType("input").find(node => matchesInputLabel(node, label));
  const edit = (value) => TestRenderer.act(() => input("颜色 浅色 起始色 HEX").props.onChange({ currentTarget: { value } }));
  const swatch = () => input("颜色 浅色 起始色");
  edit("12aBcD");
  check("输入六位 HEX 即时更新色块与预览草稿", swatch().props.value === "#12abcd" &&
    lib.readSettings().theme.effort.from !== "#12abcd" &&
    renderer.root.findByProps({ "data-dts-part": "preview-vars" }).props.dangerouslySetInnerHTML.__html.includes("#12abcd"));
  edit("#12x");
  check("无效颜色不进入预览草稿", input("颜色 浅色 起始色 HEX").props["aria-invalid"] === true && swatch().props.value === "#12abcd");
  TestRenderer.act(() => input("颜色 浅色 起始色 HEX").props.onBlur());
  check("无效颜色失焦后恢复已选颜色", input("颜色 浅色 起始色 HEX").props.value === "#12abcd");
  edit("#f0a");
  TestRenderer.act(() => input("颜色 浅色 起始色 HEX").props.onBlur());
  check("三位 HEX 失焦后展开并更新色块", swatch().props.value === "#ff00aa");
  TestRenderer.act(() => swatch().props.onChange({ currentTarget: { value: "#123456" } }));
  check("调色板修改同步到 HEX 输入框", input("颜色 浅色 起始色 HEX").props.value === "#123456");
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
    renderer.root.findAllByProps({ "aria-label": "档位动效 速度" }).length === 0);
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
    const group = renderer.root.findByProps({ className: "dts-preview__appearance" });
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
  const appearance = () => renderer.root.findByProps({ className: "dts-preview__appearance" });
  const choose = label => appearance().findAllByType("button").find(node => node.children.includes(label)).props.onClick();
  TestRenderer.act(() => choose("深色"));
  check("深色只影响预览（舞台外观属性 + 暗块选择器读暗色描边），不写入设置",
    stage().props["data-dts-appearance"] === "dark" &&
    varsCss().includes("--dts-seat-border:" + lib.readSettings().theme.seat.borderDark + ";") &&
    varsCss().includes("--dts-composer-glow:" + lib.readSettings().theme.composer.glowDark + ";}") &&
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
  lib.writeSettings({ menuTextColor: true, theme: { effort: { mode: "gradient", from: "#112233", to: "#aabbcc", fromDark: "#445566", toDark: "#ddeeff" }, maxGradient: { follow: true } } });
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard)); });
  const byPart = part => renderer.root.findByProps({ "data-dts-part": part });
  const choose = label => renderer.root.findByProps({ className: "dts-preview__appearance" }).findAllByType("button").find(node => node.children.includes(label)).props.onClick();
  TestRenderer.act(() => { choose("浅色"); byPart("preview-range").props.onChange({ currentTarget: { value: "1" } }); });
  check("预览浅色使用浅色区间", byPart("fill").props.style.background === "rgb(17, 34, 51)" && byPart("preview-menu-value").props.style.color === "rgb(17, 34, 51)");
  TestRenderer.act(() => choose("深色"));
  check("预览深色使用深色区间且不写入设置", byPart("fill").props.style.background === "rgb(68, 85, 102)" &&
    byPart("preview-menu-value").props.style.color === "rgb(68, 85, 102)" && !Object.hasOwn(lib.readSettings(), "appearance"));
  const css = byPart("preview-vars").props.dangerouslySetInnerHTML.__html;
  check("预览浅色与深色渐变分别使用对应区间", css.includes("#aabbcc 0%, #112233 100%") && css.includes("#ddeeff 0%, #445566 100%"));
  TestRenderer.act(() => renderer.unmount());
}
{
  const lib = loadBundle().__internals;
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard)); });
  const root = () => renderer.root;
  const segment = (name, label) => root().findByProps({ role: "group", "aria-label": name }).findAllByType("button").find(n => n.children.includes(label));
  const input = label => root().findAllByType("input").find(n => matchesInputLabel(n, label));
  const edit = (label, value) => input(label).props.onChange({ currentTarget: { value } });
  TestRenderer.act(() => segment("颜色", "固定").props.onClick());
  check("基础固定色只显示浅色和深色两个颜色输入", !!input("颜色 浅色 HEX") && !!input("颜色 深色 HEX") && !input("颜色 浅色 起始色 HEX"));
  TestRenderer.act(() => edit("颜色 浅色 HEX", "#112233"));
  TestRenderer.act(() => edit("颜色 深色 HEX", "#445566"));
  TestRenderer.act(() => segment("动效配色 配色", "固定").props.onClick());
  check("自定义动效固定色可分别设置浅色和深色", !!input("动效配色 浅色 HEX") && !!input("动效配色 深色 HEX") && !input("动效配色 浅色 起始色 HEX"));
  TestRenderer.act(() => edit("动效配色 浅色 HEX", "#123456"));
  TestRenderer.act(() => edit("动效配色 深色 HEX", "#abcdef"));
  TestRenderer.act(() => root().findByProps({ className: "dts-card__save" }).props.onClick());
  const saved = lib.readSettings().theme;
  check("固定配色保存并保留未显示的渐变色", saved.effort.mode === "solid" && saved.effort.from === "#112233" && saved.effort.fromDark === "#445566" &&
    saved.effort.to === "#ad46ff" && saved.maxGradient.mode === "solid" && saved.maxGradient.from === "#123456" && saved.maxGradient.fromDark === "#abcdef");
  TestRenderer.act(() => segment("颜色", "渐变").props.onClick());
  TestRenderer.act(() => segment("动效配色 配色", "渐变").props.onClick());
  check("切回渐变恢复浅色和深色的色对", !!input("颜色 浅色 起始色 HEX") && !!input("颜色 深色 结束色 HEX") &&
    !!input("动效配色 浅色 起始色 HEX") && !!input("动效配色 深色 结束色 HEX"));
  TestRenderer.act(() => renderer.unmount());
}
{
  const lib = loadBundle().__internals;
  lib.writeSettings({ menuTextColor: true, theme: {
    effort: { mode: "gradient", from: "#112233", to: "#445566", fromDark: "#abcdef", toDark: "#fedcba" },
    bubbles: { threshold: 50 }, maxGradient: { follow: false, mode: "solid", from: "#778899", fromDark: "#123456" },
  } });
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard)); });
  const part = name => renderer.root.findByProps({ "data-dts-part": name });
  const choose = label => renderer.root.findByProps({ className: "dts-preview__appearance" }).findAllByType("button").find(node => node.children.includes(label)).props.onClick();
  TestRenderer.act(() => { choose("浅色"); part("preview-range").props.onChange({ currentTarget: { value: "1" } }); });
  check("预览未触发动效时显示基础渐变", part("fill").props["data-overlay"] === "true" && !part("fill").props["data-max"]);
  TestRenderer.act(() => part("preview-range").props.onChange({ currentTarget: { value: "5" } }));
  check("预览动效出现后切换自定义固定色", part("fill").props["data-max"] === "true" &&
    part("preview-menu-value").props.style.color === "rgb(119, 136, 153)");
  TestRenderer.act(() => choose("深色"));
  check("预览深色动效使用深色自定义固定色", part("preview-menu-value").props.style.color === "rgb(18, 52, 86)" &&
    part("preview-vars").props.dangerouslySetInnerHTML.__html.includes("#123456 0%, #123456 100%"));
  TestRenderer.act(() => renderer.root.findByProps({ "data-dts-key": "sliderBubbles" }).findByProps({ role: "switch" }).props.onClick());
  check("预览关闭动效后恢复深色基础渐变", !part("fill").props["data-max"] && part("fill").props["data-overlay"] === "true" &&
    part("preview-menu-value").props.style.color === "rgb(254, 220, 186)");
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
  let sliderWidth = 140, fillWidth = 70;
  const fill = { getBoundingClientRect: () => ({ width: fillWidth }) };
  const values = {};
  const slider = { style: { setProperty(name, value) { values[name] = value; } },
    querySelector: () => fill, getBoundingClientRect: () => ({ width: sliderWidth }) };
  let renderer;
  try {
    TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard), {
      createNodeMock: node => node.props["data-dts-part"] === "preview-slider" ? slider : null,
    }); });
    const toggle = () => renderer.root.findByProps({ "data-dts-key": "sliderOn" }).findByProps({ role: "switch" }).props.onClick();
    check("预览按轨道宽度计算气泡时长且只观察滑杆根节点", values["--dts-bubble-distance"] === "0.5" &&
      observers[0].targets.includes(slider) && !observers[0].targets.includes(fill));
    fillWidth = 280; observers[0].callback();
    check("填充层宽度变化不改写气泡时长（拖动不抽搐）", values["--dts-bubble-distance"] === "0.5");
    sliderWidth = 280; observers[0].callback();
    check("轨道宽度加倍时周期与错峰的宽度系数加倍", values["--dts-bubble-distance"] === "1");
    TestRenderer.act(toggle);
    TestRenderer.act(toggle);
    check("关闭再开启滑杆后重新观察轨道宽度", observers[0].disconnected && observers.length === 2 && observers[1].targets.includes(slider));
    TestRenderer.act(() => renderer.unmount());
  } finally {
    if (oldObserver === undefined) delete globalThis.ResizeObserver; else globalThis.ResizeObserver = oldObserver;
  }
}
{
  const lib = loadBundle().__internals;
  lib.writeSettings({ theme: { bubbles: { countFade: true, threshold: 0 } } });
  const values = {};
  const slider = { style: { setProperty(name, value) { values[name] = value; }, removeProperty(name) { delete values[name]; } },
    getBoundingClientRect: () => ({ width: 280 }) };
  let renderer;
  TestRenderer.act(() => { renderer = TestRenderer.create(React.createElement(lib.PluginSettingsCard), {
    createNodeMock: node => node.props["data-dts-part"] === "preview-slider" ? slider : null,
  }); });
  const range = value => renderer.root.findByProps({ "data-dts-part": "preview-range" }).props.onChange({ currentTarget: { value } });
  TestRenderer.act(() => range("5"));
  check("低档减少气泡：根节点按预览档位挂显现进度（阈值 0 → 档位比例）", values["--dts-bubble-reveal"] === "1.0000", JSON.stringify(values));
  TestRenderer.act(() => range("1"));
  check("预览切到低档后进度随之下降", values["--dts-bubble-reveal"] === "0.2000", JSON.stringify(values));
  TestRenderer.act(() => range("0"));
  check("关闭档的进度归零", values["--dts-bubble-reveal"] === "0.0000", JSON.stringify(values));
  TestRenderer.act(() => renderer.unmount());
  const off = loadBundle().__internals;
  off.writeSettings({ theme: { bubbles: { countFade: false } } });
  delete values["--dts-bubble-reveal"];
  let renderer2;
  TestRenderer.act(() => { renderer2 = TestRenderer.create(React.createElement(off.PluginSettingsCard), {
    createNodeMock: node => node.props["data-dts-part"] === "preview-slider" ? slider : null,
  }); });
  check("开关关闭时不挂显现变量（原有样式）", values["--dts-bubble-reveal"] === undefined);
  TestRenderer.act(() => renderer2.unmount());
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

section("档位指示条颜色与动效配色");
{
  const lib = loadBundle();
  const f = lib.__internals.meterBackgroundFor;
  const base = Object.assign(lib.__internals.visualDefaults(), { sliderOn: true, sliderBubbles: true, effortMode: "gradient", sliderGradientFollow: false,
    sliderGradientFrom: "#112233", sliderGradientTo: "#445566", sliderGradientMode: "gradient", sliderBubbleThreshold: 70 });
  const display = { filled: true, levelCount: 4, sliderPct: 30, fraction: 0.5 };
  check("未触发动效时竖条跟随基础渐变", f(base, display).includes("#2b7fff 0%, #ad46ff 100%"));
  check("动效出现时竖条跟随自定义渐变", f(base, { ...display, sliderPct: 100 }).includes("#112233 0%, #445566 100%"));
  check("动效固定色直接显示固定值", f({ ...base, sliderGradientMode: "solid" }, { ...display, sliderPct: 100 }) === "#112233");
  check("独立固定或渐变竖条不受动效配色影响", f({ ...base, seatMeterMode: "solid", seatMeterFrom: "#ff0000" }, display) === "#ff0000" &&
    f({ ...base, seatMeterMode: "custom", seatMeterFrom: "#ff0000", seatMeterTo: "#00ff00" }, display).includes("#ff0000 0%, #00ff00 100%"));
  check("跟随和独立竖条渐变按完整容器高度绘制", f(base, display).includes("100% 100cqh no-repeat") &&
    f({ ...base, seatMeterMode: "custom", seatMeterFrom: "#ff0000", seatMeterTo: "#00ff00" }, display).includes("100% 100cqh no-repeat"));
}

finish("渲染冒烟");

