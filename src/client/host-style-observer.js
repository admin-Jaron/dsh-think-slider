// 同一文档的设置页和预览共享监听，避免重复观察宿主样式的批量变更。
var observers = new WeakMap();

function observeHostStyles(doc, listener) {
  if (!doc || !doc.head) return function () {};
  var Observer = doc.defaultView && doc.defaultView.MutationObserver;
  if (!Observer && typeof MutationObserver !== "undefined") Observer = MutationObserver;
  if (!Observer) return function () {};

  var shared = observers.get(doc);
  if (!shared) {
    shared = { listeners: new Set(), timer: null, observer: null };
    shared.observer = new Observer(function () {
      if (shared.listeners.size === 0) return;
      if (shared.timer !== null) clearTimeout(shared.timer);
      shared.timer = setTimeout(function () {
        shared.timer = null;
        var failed = false, firstError;
        Array.from(shared.listeners).forEach(function (entry) {
          if (!shared.listeners.has(entry)) return;
          try { entry.listener(); }
          catch (error) { if (!failed) { failed = true; firstError = error; } }
        });
        if (failed) throw firstError;
      }, 150);
    });
    shared.observer.observe(doc.head, { childList: true, subtree: true, characterData: true });
    observers.set(doc, shared);
  }

  var entry = { listener: listener };
  shared.listeners.add(entry);
  return function () {
    if (!shared.listeners.delete(entry) || shared.listeners.size !== 0) return;
    shared.observer.disconnect();
    if (shared.timer !== null) clearTimeout(shared.timer);
    observers.delete(doc);
  };
}

export { observeHostStyles };
