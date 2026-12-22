import * as React from "react";
import { PACKAGE_ID, SLOT_NAME, ENTRY_ID, ENTRY_ORDER } from "./prologue.js";
import { setLocaleService, LOCALE_NS, DICTS, setBoundTranslation, t } from "./i18n.js";
import { installStyles } from "./styles.js";
import { visualDefaults, readSettings, resetSettings, writeSettings } from "./settings.js";
import { effectiveEffortId, levelsOf } from "./model-data.js";
import { applyThemeVars, effortPresentation, maxPairOf, meterBackgroundFor } from "./algorithms.js";
import { createDirectoryAccess } from "./directory.js";
import { createCommitController } from "./commit.js";
import { playFloatingParticles } from "./particles.js";
import { HighSpeedPanel } from "./components.js";
import { PluginSettingsCard } from "./settings-card.js";
import { makePreviewLevels, officialPreviewTokens } from "./preview.js";
import { SettingsEditor } from "./settings-editor.js";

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
  setLocaleService(ctx.locale || null);
  setBoundTranslation(null);
  try {
    if (ctx.locale && typeof ctx.locale.register === "function") {
      if (typeof ctx.effect === "function") ctx.effect(function () { return ctx.locale.register(LOCALE_NS, DICTS); }, "think-slider.locale");
      else ctx.locale.register(LOCALE_NS, DICTS);
    }
    if (ctx.locale && typeof ctx.locale.bind === "function") setBoundTranslation(ctx.locale.bind(LOCALE_NS));
  } catch (error) {
    setBoundTranslation(null);
  }
  // 插件详情页的设置卡片（plugins.bundle.config 插槽；key = 包名）。
  try {
    ctx.slots.inject("plugins.bundle.config", function () {
      return ctx.slots.register(
        { name: "plugins.bundle.config", key: PACKAGE_ID, locale: LOCALE_NS },
        function SettingsCard(slotProps) { return React.createElement(PluginSettingsCard, Object.assign({}, slotProps, { __ctx: ctx })); },
      );
    });
  } catch (error) {
    try { console.error("[" + PACKAGE_ID + "] 详情页设置卡片注册失败：", error); } catch (e) { /* 忽略 */ }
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
    try { console.error("[" + PACKAGE_ID + "] 插槽注册失败，控件不会出现：", error); } catch (e) { /* 忽略 */ }
  }
}

installStyles();
// 变量覆盖层也必须在**工厂执行期**首建：加载器只认领工厂期内注入的未标记
// <style>（claimStyles），apply()/effect 期创建的不会进清册——卸载/禁用后就
// 会留在页面里（死 CSS 变量，刷新才消失）。这里先建好元素，后续 applyThemeVars
// 原地更新同一元素，卸载时随认领清册一并移除。
applyThemeVars(visualDefaults());

// 离线测试用的接缝（纯函数 + 桥 + 组件本身）。运行时无副作用。
// 只导出测试真正访问的键（bundle.test 走产物文本抽取，不经这里）；
// 其余内部符号不加——接缝清单只增不减会让真正的测试契约埋在噪音里。
var internals = {
  translate: t,
  HighSpeedPanel: HighSpeedPanel,
  PluginSettingsCard: PluginSettingsCard,
  SettingsEditor: SettingsEditor,
  createDirectoryAccess: createDirectoryAccess,
  createCommitController: createCommitController,
  effectiveEffortId: effectiveEffortId,
  effortPresentation: effortPresentation,
  levelsOf: levelsOf,
  makePreviewLevels: makePreviewLevels,
  officialPreviewTokens: officialPreviewTokens,
  maxPairOf: maxPairOf,
  meterBackgroundFor: meterBackgroundFor,
  playFloatingParticles: playFloatingParticles,
  readSettings: readSettings,
  resetSettings: resetSettings,
  visualDefaults: visualDefaults,
  writeSettings: writeSettings,
};

export { apply, inject, internals };
