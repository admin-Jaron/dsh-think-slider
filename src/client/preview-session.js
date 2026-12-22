import { EMPTY_SOURCE, useSource } from "./observable.js";
import * as React from "react";
import { modelOf } from "./model-data.js";
import { createDirectoryAccess } from "./directory.js";

var EMPTY_LIST = Object.freeze({ byId: {} });
/** The host selects its main session by mainView retention. Never invent a
 * session or keep an old one after it is released. */
function usePreviewSession(ctx) {
  var list = useSource(ctx && ctx.sessions && ctx.sessions.list, EMPTY_LIST);
  var rows = list && list.byId ? Object.values(list.byId) : [];
  var previous = React.useRef(null);
  function isMain(row) { return row && row.retainedBy && row.retainedBy.mainView > 0; }
  var main = rows.find(function (row) { return isMain(row) && row.id === previous.current; }) || rows.find(isMain);
  var id = main && main.id;
  previous.current = id || null;
  var binding = null;
  try { if (id && ctx && ctx.sessions) binding = ctx.sessions.binding(id); } catch (error) { /* no active session */ }
  // 官方目录以 binding 身份区分会话作用域；同一 ID 重新绑定时必须重新获取目录。
  var access = React.useMemo(function () {
    if (!binding || !id || !ctx || !ctx.modelDirectories) return null;
    return createDirectoryAccess(ctx, id, { set: function (fn, ms) { return setTimeout(fn, ms); }, clear: function (handle) { clearTimeout(handle); } });
  }, [ctx, binding, id]);
  React.useEffect(function () {
    if (!access) return undefined;
    access.activate();
    return function () { access.dispose(); };
  }, [access]);
  var snapshot = useSource(access, null);
  var model = modelOf(snapshot);
  var session = binding && binding.session;
  var planSource = null;
  try { if (session && session.projections) planSource = session.projections.faceOf("plan"); } catch (error) { /* no projection */ }
  var plan = useSource(planSource, undefined);
  // 与官方输入框一致：pending 时展示将要进入的模式。
  var planActive = !!(plan && (plan.pending ? !plan.active : plan.active));
  return { id: id, session: session, planActive: planActive, model: model, providerId: snapshot && snapshot.current && snapshot.current.provider, modelName: model && model.name,
    modelLoading: !model && snapshot && snapshot.status === "loading" };
}

function officialEntry(ctx, slot, module) {
  try {
    var entries = ctx && ctx.slots && typeof ctx.slots.entries === "function" ? ctx.slots.entries(slot) : [];
    return entries.find(function (entry) { return entry.module === module && entry.component; }) || null;
  } catch (error) { return null; }
}

class ControlBoundary extends React.Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}
var controlEpoch = 0;

/** Render the host's registered component, with its own read-only observable
 * state and locale. Allow hover while blocking activation and replacing writes. */
function OfficialSessionControl(props) {
  var ctx = props.ctx, info = props.session;
  var slots = ctx && ctx.slots;
  React.useSyncExternalStore(
    React.useCallback(function (fn) { return slots && typeof slots.subscribe === "function" ? slots.subscribe(props.slot, fn) : function () {}; }, [slots, props.slot]),
    React.useCallback(function () { return slots && typeof slots.getVersion === "function" ? slots.getVersion(props.slot) : 0; }, [slots, props.slot]),
    function () { return 0; },
  );
  var entry = officialEntry(ctx, props.slot, props.module);
  // 只有实际注册项或会话绑定变化才重建控件；同一插槽的其他注册变化只触发重新查询。
  var identity = React.useMemo(function () { controlEpoch += 1; return controlEpoch; }, [entry, info.id, info.session]);
  var injected = React.useMemo(function () {
    try { return entry && typeof entry.inject === "function" && info.id ? entry.inject(info.id) : null; }
    catch (error) { return null; }
  }, [entry, info.id, info.session]);
  if (!entry || !info.session || !ctx.locale || typeof ctx.locale.bind !== "function") return null;
  var t;
  try { t = ctx.locale.bind(entry.locale); } catch (error) { return null; }
  var session = info.session;
  function useProjection(key, selector) {
    var source;
    try { source = session.projections.faceOf(key); } catch (error) { source = EMPTY_SOURCE; }
    var value = useSource(source, undefined);
    return typeof selector === "function" ? selector(value) : value;
  }
  function usePermissionCatalog(selector) {
    var value = useSource(injected && injected.hooks && injected.hooks.permissionCatalog, { value: null });
    return typeof selector === "function" ? selector(value) : value;
  }
  var Component = entry.component;
  return React.createElement(ControlBoundary, { key: identity }, React.createElement("span", { "data-plugin": props.module, onClickCapture: function (event) { event.preventDefault(); event.stopPropagation(); },
    onKeyDownCapture: function (event) { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); } } },
    React.createElement(Component, { locked: false, useProjection: useProjection, usePermissionCatalog: usePermissionCatalog,
      t: t, select: function () { return Promise.resolve(false); }, exitPlanMode: function () { return Promise.resolve(null); } })));
}

export { usePreviewSession, OfficialSessionControl };
