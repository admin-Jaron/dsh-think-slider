import * as Cordis from "@deepseek-ai/cordis";
import * as React from "react";
import { PACKAGE_ID, SLOT_NAME, ENTRY_ID, ENTRY_ORDER } from "./prologue.js";
import { setLocaleService, LOCALE_NS, DICTS, setBoundTranslation, t } from "./i18n.js";
import { installStyles } from "./styles.js";
import { visualDefaults, readSettings, resetSettings, writeSettings } from "./settings.js";
import { effectiveEffortId, levelsOf } from "./model-data.js";
import { applyThemeVars, effortPresentation, meterBackgroundFor } from "./algorithms.js";
import { createDirectoryAccess } from "./directory.js";
import { createCommitController } from "./commit.js";
import { playFloatingParticles } from "./particles.js";
import { HighSpeedPanel } from "./components.js";
import { PluginSettingsCard } from "./settings-card.js";
import { makePreviewLevels, officialPreviewTokens } from "./preview.js";
import { SettingsEditor } from "./settings-editor.js";
import { stickyOffsetFromCandidates } from "./sticky-top.js";

/* ════════════════════════════ 插件接线 ════════════════════════════ */

/** dsh-compat(0.4.x)：注入名用官方冒号规范（关联服务键 remote:session）；
 *  dsh-compat(0.3.x)：无 normalizeServiceName 回落点号。 */
var SESSION_SERVICE = typeof Cordis.normalizeServiceName === "function" ? "remote:session" : "remote.session";

/** 官方客户端插件同款六服务；少声明会让 directoryFor 长期失败、档位列表恒为空。 */
var inject = ["slots", "sessions", "modelDirectories", "remote", SESSION_SERVICE, "locale"];

function apply(ctx) {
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
    try { console.error("[" + PACKAGE_ID + "] 词典注册失败，界面文案回落内置词典：", error); } catch (e) { /* 忽略 */ }
    setBoundTranslation(null);
  }
  if (typeof ctx.effect === "function") ctx.effect(installPluginStyles, "think-slider.styles");
  else installPluginStyles();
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

/** 挂载 CSS 与变量层首刷，返回清理函数供 ctx.effect 在禁用/卸载时移除两个元素
 *  （DSH 只管理模块元数据声明的样式表，不认领插件自建的 <style>，清理事必自办）。
 *  会话与设置卡之后仍按 applyThemeVars 原地更新同一个变量元素。 */
function installPluginStyles() {
  var css = installStyles();
  var vars = applyThemeVars(visualDefaults());
  return function () {
    if (css && css.parentNode) css.parentNode.removeChild(css);
    if (vars && vars.parentNode) vars.parentNode.removeChild(vars);
  };
}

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
  meterBackgroundFor: meterBackgroundFor,
  playFloatingParticles: playFloatingParticles,
  readSettings: readSettings,
  resetSettings: resetSettings,
  visualDefaults: visualDefaults,
  writeSettings: writeSettings,
  stickyOffsetFromCandidates: stickyOffsetFromCandidates,
};

export { apply, inject, internals };
