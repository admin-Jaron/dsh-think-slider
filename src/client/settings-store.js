import * as React from "react";
import { SETTINGS_KEY, SETTINGS_EVENT, readSettings } from "./settings.js";

/** 设置快照订阅（模块级函数：引用恒稳定，uSES 的 subscribe 契约天然满足）。 */
function subscribeSettings(listener) {
  if (typeof window === "undefined" || typeof window.addEventListener !== "function") return function () {};
  function onStorage(event) {
    if (event.key !== null && event.key !== SETTINGS_KEY) return;
    try { if (event.storageArea && event.storageArea !== localStorage) return; } catch (error) { return; }
    listener();
  }
  window.addEventListener(SETTINGS_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return function () {
    window.removeEventListener(SETTINGS_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** 设置快照订阅（localStorage + CustomEvent 的读侧）。与目录快照同走
 *  useSyncExternalStore（同一类外部状态一种范式）：settingsCache 保证同一份
 *  设置恒返回同一引用（getSnapshot 契约天然满足），写入即广播换引用 → 重渲染。 */
function useSettings() {
  return React.useSyncExternalStore(subscribeSettings, readSettings, readSettings);
}

export { useSettings };
