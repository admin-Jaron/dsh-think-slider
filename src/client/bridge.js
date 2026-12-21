import { setMeterDragFraction } from "./slider-visual.js";
import { clampNumber } from "./validation.js";
import { PACKAGE_ID, EFFORT_ROW_LABELS, ROW_PADDING_BLOCK } from "./prologue.js";

/* ════════ 官方菜单那一行的 DOM 桥（只动那一行；fail-open；共存让位）════════ */

/** 「元素还在文档里」的统一谓词：isConnected 优先（穿 shadow DOM），
 *  无 isConnected 的环境（测试桩）回退 documentElement.contains。 */
function stillInDoc(doc, el) {
  if (!el) return false;
  if (el.isConnected !== undefined) return el.isConnected === true;
  try { return !!(doc && doc.documentElement && doc.documentElement.contains(el)); } catch (error) { return false; }
}

/** 档位名空白归一（官方渲染可能在名里加空格，按归一后文字认）。 */
function compactText(value) {
  return typeof value === "string" ? value.replace(/\s+/g, "") : "";
}

/** 档位名表 → 去空去重的归一化名单（认席位/行里的档位文字共用）。 */
function normalizedNames(list) {
  var out = [];
  if (!Array.isArray(list)) return out;
  for (var i = 0; i < list.length; i += 1) {
    var name = compactText(list[i]);
    if (name !== "" && out.indexOf(name) < 0) out.push(name);
  }
  return out;
}

function firstSpanText(row) {
  try {
    var spans = row.querySelectorAll("span");
    for (var i = 0; i < spans.length; i += 1) {
      var text = spans[i].textContent;
      if (typeof text === "string" && text.length > 0) return text;
    }
  } catch (error) { /* 认不出就算了 */ }
  return "";
}

/** 官方按钮的模型名和档位名是独立的直接子 span。跳过模型名以及带子元素的
 *  图标/扩展内容，只在模型名后查找纯文字档位；结构不明确时不改宿主。 */
function findSeatEffort(doc, composer, expectedLabels) {
  if (!doc || !composer || typeof composer.querySelectorAll !== "function") return null;
  var wanted = normalizedNames(expectedLabels);
  if (wanted.length === 0) return null;
  try {
    // 只扫 composer 子树（比全文档再 contains 过滤小几个数量级）
    var seats = composer.querySelectorAll('button[aria-haspopup="menu"]');
    var markedSeat = null;
    for (var s = 0; s < seats.length; s += 1) {
      if (seats[s].querySelector && seats[s].querySelector("[data-provider-id][data-model-id]")) {
        markedSeat = seats[s];
        break;
      }
    }
    // 模型目录暂不可用时标签没有 data 属性；展开的官方菜单仍可确定按钮。
    if (!markedSeat && typeof doc.getElementById === "function") {
      for (var q = 0; q < seats.length; q += 1) {
        var menuId = seats[q].getAttribute && seats[q].getAttribute("aria-controls");
        var menu = menuId ? doc.getElementById(menuId) : null;
        if (menu && menu.getAttribute && menu.getAttribute("data-model-menu") !== null) { markedSeat = seats[q]; break; }
      }
    }
    if (!markedSeat && seats.length > 1) return null;
    for (var i = 0; i < seats.length; i += 1) {
      if (markedSeat && seats[i] !== markedSeat) continue;
      var children = seats[i].children;
      var seenModel = false;
      var match = null;
      // 新旧官方按钮均为模型外层 span + 档位 span；优先使用官方模型标记，
      // 避免团队图标或标签插槽内的文字被当作模型或档位。
      var markedModel = null;
      for (var m = 0; children && m < children.length; m += 1) {
        var candidate = children[m];
        if (String(candidate.tagName || "").toUpperCase() !== "SPAN") continue;
        if (candidate.querySelector && candidate.querySelector("[data-provider-id][data-model-id]")) { markedModel = candidate; break; }
      }
      for (var j = 0; children && j < children.length; j += 1) {
        var child = children[j];
        if (String(child.tagName || "").toUpperCase() !== "SPAN") continue;
        if (child.getAttribute && child.getAttribute("data-dts-part") === "seat-think") continue;
        if (markedModel && !seenModel) { if (child === markedModel) seenModel = true; continue; }
        if (!seenModel && child.querySelector && child.querySelector("svg")) continue;
        var text = compactText(child.textContent);
        if (!text) continue;
        if (!seenModel) { seenModel = true; continue; }
        if ((child.childElementCount || 0) === 0 && wanted.indexOf(text) >= 0) match = child;
      }
      if (match !== null) return match;
    }
  } catch (error) {
    return null;
  }
  return null;
}

/** 行锚点失联告警：菜单开着、行却一条都认不出时提醒一次（每个菜单元素一次，
 *  重扫不刷屏）。锚点文案表过期会让滑杆静默让行——没有这条，排查无从下手。 */
var warnedRowMenus = typeof WeakSet === "function" ? new WeakSet() : null;
function warnRowAnchorLost(menu, seenLabels) {
  if (warnedRowMenus !== null) {
    if (warnedRowMenus.has(menu)) return;
    try { warnedRowMenus.add(menu); } catch (error) { return; }
  }
  try {
    console.warn(
      "[" + PACKAGE_ID + "] 菜单已展开但没认出「推理等级」行（锚点文案表可能过期，滑杆不注入）。" +
        "菜单现有行文案：" + (seenLabels || "—") +
        "。若菜单确有档位行，请反馈以上文案以便更新 EFFORT_ROW_LABELS。"
    );
  } catch (error) { /* 控制台不可用就算了 */ }
}

/** 在自己所属的 composer 里找「打开的那颗席」对应的菜单，再找推理等级那一行。
 *  菜单里有行却一条不认识 → warnRowAnchorLost 提醒一次（绝不静默）。
 *  knownSeat = 桥缓存的席按钮（syncSeatMeter 建立时捕获）：命中时以一次
 *  getAttribute 判定菜单开关，免去 composer 全子树查询（菜单关闭的稳态下
 *  MO 每帧都进这里，全子树遍历是纯常驻开销）。 */
/** 行标签的预归一表：compactText 是本模块的函数声明（提升可用），表在模块求值期
 *  算一次——行重建期（菜单刚开/官方换节点/失联重试）不再对每个 menuitem × 10 个
 *  标签现场跑正则归一，内层只剩比较。 */
var EFFORT_ROW_LABELS_COMPACT = EFFORT_ROW_LABELS.map(compactText);

function findEffortRow(doc, composer, knownSeat) {
  if (!doc || !composer || typeof composer.querySelectorAll !== "function") return null;
  var seat;
  if (knownSeat) {
    if (knownSeat.getAttribute("aria-expanded") !== "true") return null;
    seat = knownSeat;
  } else {
    // 子树查询的第一个展开席就是本会话的席（全文档查再 contains 过滤等价但慢）
    seat = composer.querySelector('button[aria-haspopup="menu"][aria-expanded="true"]');
  }
  if (seat === null) return null;

  var menuId = typeof seat.getAttribute === "function" ? seat.getAttribute("aria-controls") : null;
  var menu = menuId && typeof doc.getElementById === "function" ? doc.getElementById(menuId) : null;
  if (!menu) return null;

  var items = menu.querySelectorAll('button[role="menuitem"]');
  var seen = [];
  for (var j = 0; j < items.length; j += 1) {
    var raw = firstSpanText(items[j]).trim();
    // 行标签比较与席位/行值匹配（compactText）同一归一策略：多词语种标签里
    // 出现双空格/NBSP 也不失联（fail-open 锚点是全插件最不能静默让位的一环）。
    var label = compactText(raw);
    if (raw !== "" && seen.length < 8) seen.push(raw);
    if (label !== "" && EFFORT_ROW_LABELS_COMPACT.indexOf(label) >= 0) return items[j];
  }
  if (seen.length > 0) warnRowAnchorLost(menu, seen.join(" / "));
  return null;
}

/**
 * **共存守卫**：目标行里若已有别的滑条（别家 effort 滑杆的 `.sse-inline` /
 * `.ces-inline` / `.zshs-inline` 类名、或任何不属于本插件的 slider 轨道）→ 本插件让位。
 * 用复合选择器一次识别插件容器和滑杆，避免多次遍历目标行。
 */
function foreignSliderIn(row) {
  try {
    var candidates = row.querySelectorAll(".ces-inline, .sse-inline, .zshs-inline, [role=\"slider\"], input[type=\"range\"]");
    for (var i = 0; i < candidates.length; i += 1) {
      var el = candidates[i];
      var cls = typeof el.className === "string" ? el.className : "";
      if (cls.indexOf("ces-inline") >= 0 || cls.indexOf("sse-inline") >= 0 || cls.indexOf("zshs-inline") >= 0) return true;
      if (!el.closest || !el.closest(".dts-inline")) return true;
    }
  } catch (error) { /* 认不出就不拦 */ }
  return false;
}

/** 本插件挂进行的容器类名。 */
var INLINE_CLASS = "dts-inline";

/** 席位 Think 竖条的 DOM 契约：桥（会话，innerHTML 直挂）与详情页预览（JSX）同一份
 *  类名/结构；styles 的选择器与测试桩的匹配串是同一契约的消费面——改结构四处联动，
 *  改类名先改这里。 */
var SEAT_CLASS = "dts-seat";
var SEAT_METER_CLASS = "dts-seat__meter";
var SEAT_METER_FILL_CLASS = "dts-seat__meterFill";
var SEAT_METER_HTML =
  '<span class="' + SEAT_METER_CLASS + '" aria-hidden="true"><span class="' + SEAT_METER_FILL_CLASS + '"></span></span>';

/**
 * 监听文档，把滑杆容器挂进官方那一行。
 * @param options.anchor   () => 本会话在 composer 里的锚点元素
 * @param options.active   () => boolean（没档位或开关关闭就不注入）
 * @param options.onChange (host | null) => void
 * @param options.seatLabels () => string[]，全部已知档位名（席上找文字用）
 * @param options.onComposerChange (element | null) => void（宿主变化时迁移粒子）
 */
function createMenuBridge(options) {
  var doc = options.doc;
  var win = options.win;
  var anchor = options.anchor;
  var active = options.active;
  var onChange = options.onChange;
  var seatLabels = options.seatLabels;
  var onComposerChange = options.onComposerChange;
  if (!doc || typeof doc.createElement !== "function") return null;

  var current = null;
  var seatMeter = null;   // 模型选择器里的 Think 样式容器（竖条 + 文字/描边宿主引用）
  var seatBtn = null;     // 席按钮缓存（findEffortRow 的快路径；失联即回子树查询）
  var lastSeatData = null;
  var seatDragFraction = null;
  var lastComposer = null;
  var lastComposerAmbience = null;
  var draftTexts = { row: null, seat: null };
  var menuTextColor = "";
  var menuTextRecord = null;
  var composerFlagHosts = {}; // data 属性 → 上次挂过的 composer 壳（换壳时摘旧挂新）
  var observer = null;
  var timer = null;
  var disposed = false;

  /** 改单一文本子节点时原位写入；childList observer 不会被会话预览自身触发。 */
  function assignDraftText(el, text) {
    var textNode = el && el.firstChild;
    if (textNode && textNode === el.lastChild && textNode.nodeType === 3) textNode.nodeValue = text;
    else el.textContent = text;
  }

  /** 本会话的 composer 容器：从锚点向上找官方标记。 */
  function composerOf() {
    var node = anchor();
    if (!node) return null;
    var el = node;
    while (el && el.nodeType === 1) {
      if (typeof el.getAttribute === "function" && el.getAttribute("data-composer-card") !== null) return el;
      el = el.parentNode;
    }
    return null;
  }

  /** 临时预览只覆盖已识别的文字；恢复时尊重宿主期间写入的新值。 */
  function restoreDraftText(key) {
    var record = draftTexts[key];
    if (record === null) return;
    try {
      if (record.el.textContent === record.written) assignDraftText(record.el, record.original);
    } catch (error) { /* 宿主可能已移除元素 */ }
    draftTexts[key] = null;
  }
  function clearDraftText() {
    restoreDraftText("row");
    restoreDraftText("seat");
  }
  /** 宿主已确认拖动档位：保留当前文字，放弃旧值快照，避免提交回报前闪回旧档。 */
  function acceptDraftText() {
    draftTexts.row = null;
    draftTexts.seat = null;
  }
  function rowValue(row) {
    if (!row || !row.children) return null;
    var names = normalizedNames(typeof seatLabels === "function" ? seatLabels() : []);
    var children = row.children;
    var seenLabel = false;
    for (var i = 0; i < children.length; i += 1) {
      var child = children[i];
      if (!child || String(child.tagName || "").toUpperCase() !== "SPAN") continue;
      if (!seenLabel) { seenLabel = true; continue; }
      if (names.indexOf(compactText(child.textContent)) >= 0) return child;
    }
    return null;
  }
  function draftRowValue() { return rowValue(current && current.row); }
  function restoreMenuTextColor() {
    if (menuTextRecord === null) return;
    var record = menuTextRecord;
    if (record.el.style && record.el.style.color === record.written) record.el.style.color = record.original;
    menuTextRecord = null;
  }
  function syncMenuTextColor(row) {
    var el = menuTextColor ? rowValue(row) : null;
    if (menuTextRecord && menuTextRecord.el !== el) restoreMenuTextColor();
    if (!el || !el.style) return;
    if (menuTextRecord === null) menuTextRecord = { el: el, original: el.style.color || "", written: null, requested: null };
    else if (el.style.color !== menuTextRecord.written) menuTextRecord.original = el.style.color || "";
    // CSSOM 会把 #RRGGBB 读回 rgb(...)，按写入后的规范值比较避免每次扫描都重写。
    if (menuTextRecord.requested !== menuTextColor || el.style.color !== menuTextRecord.written) {
      el.style.color = menuTextColor;
      menuTextRecord.written = el.style.color;
      menuTextRecord.requested = menuTextColor;
    }
  }
  function writeDraftText(key, el, text) {
    var record = draftTexts[key];
    if (record && record.el !== el) { restoreDraftText(key); record = null; }
    if (!el || typeof el.textContent !== "string") return;
    if (record === null) {
      record = { el: el, original: el.textContent, written: null };
      draftTexts[key] = record;
    } else if (el.textContent !== record.written) {
      record.original = el.textContent;
    }
    if (el.textContent !== text) assignDraftText(el, text);
    record.written = text;
  }
  /** 同一份拖动草稿同步写菜单行与收起态模型按钮的档位文字。 */
  function setDraftText(text) {
    if (disposed || typeof text !== "string" || text === "") return;
    try {
      writeDraftText("row", draftRowValue(), text);
      syncSeatLabel(text, composerOf());
    } catch (error) { /* 找不到文字就保留官方显示 */ }
  }
  /** 席位档位名的草稿预览/还原：优先用已挂竖条的 textEl（免重扫），
   *  竖条没挂（开关全关）才退回全子树查找。空值 = 还原官方文字。
   *  composer 由调用方传入（scan/setSeatThink 已算过，免重走祖先链）。 */
  function syncSeatLabel(override, composer) {
    if (disposed) return;
    if (typeof override === "string" && override !== "") {
      var el = seatMeter !== null && seatMeter.textEl ? seatMeter.textEl : findSeatEffort(doc, composer, seatLabels());
      if (el !== null) writeDraftText("seat", el, override);
    } else {
      restoreDraftText("seat");
    }
  }

  /** 席位两通道（竖条容器 + 档位名文字）的统一下发：scan 重建路径与
   *  setSeatThink 直发路径共用——给席位再加同步步骤时只改这里，两条路径不再各自记。 */
  function applySeatData(data, composer) {
    try { syncSeatMeter(data, composer); } catch (seatError) { /* fail-open */ }
    // 拖动草稿比 React effect / MutationObserver 的上次快照新；迟到的旧数据不得闪回席位文字。
    var draft = draftTexts.row !== null ? draftTexts.row : draftTexts.seat;
    var labelOverride = draft !== null ? draft.written : data && data.labelOverride;
    try { syncSeatLabel(labelOverride, composer); } catch (seatError) { /* fail-open */ }
    try { syncSeatOrder(data, composer); } catch (seatError) { clearSeatOrder(); }
  }

  function detach() {
    clearDraftText();
    if (current === null) return;
    var row = current.row;
    var container = current.container;
    try {
      if (container && container.parentNode) container.parentNode.removeChild(container);
    } catch (error) { /* 行可能已被官方卸载 */ }
    try {
      var previous = current.previous;
      if (row && row.style) {
        if (row.style.height === "auto") row.style.height = previous.height;
        if (row.style.flexWrap === "wrap") row.style.flexWrap = previous.flexWrap;
        if (row.style.paddingTop === ROW_PADDING_BLOCK) row.style.paddingTop = previous.paddingTop;
        if (row.style.paddingBottom === ROW_PADDING_BLOCK) row.style.paddingBottom = previous.paddingBottom;
      }
    } catch (error) { /* 还原失败不影响官方菜单自身 */ }
    current = null;
    onChange(null);
  }

  // 只标记官方按钮的直接子节点，使用 CSS order 改变视觉顺序，不移动 React 管理的 DOM。
  var seatOrderNodes = [];
  var seatOrderButton = null;
  function clearSeatOrder() {
    for (var i = 0; i < seatOrderNodes.length; i += 1) {
      var entry = seatOrderNodes[i];
      if (entry.node.getAttribute(entry.attr) === entry.value) entry.node.removeAttribute(entry.attr);
    }
    seatOrderNodes = [];
    if (seatOrderButton) seatOrderButton.removeAttribute("data-dts-seat-order");
    seatOrderButton = null;
  }
  function syncSeatOrder(data, composer) {
    var text = seatMeter && seatMeter.textEl;
    if (!text && data && data.order) text = findSeatEffort(doc, composer, seatLabels());
    var button = text && text.parentNode;
    var children = button && button.children;
    var model = null;
    for (var i = 0; children && i < children.length; i += 1) {
      var item = children[i];
      if (item.querySelector && item.querySelector("[data-provider-id][data-model-id]")) { model = item; break; }
    }
    // 模型没有标记时，只有唯一候选项才作为模型标签。
    if (!model && children && text) {
      var candidates = [];
      for (var j = 0; j < children.length; j += 1) {
        var child = children[j];
        if (child === text || child === (seatMeter && seatMeter.el) || String(child.tagName || "").toUpperCase() !== "SPAN") continue;
        if (child.querySelector && child.querySelector("svg")) continue;
        if (compactText(child.textContent)) candidates.push(child);
      }
      if (candidates.length === 1) model = candidates[0];
    }
    if (!data || !data.order || !button || !model || model === text || typeof button.setAttribute !== "function") {
      clearSeatOrder();
      return;
    }
    var parts = [{ node: model, attr: "data-dts-seat-part", value: "model" },
      { node: text, attr: "data-dts-seat-part", value: "effort" }];
    if (seatMeter && seatMeter.el && seatMeter.el.parentNode === button) parts.push({ node: seatMeter.el, attr: "data-dts-seat-part", value: "meter" });
    for (var k = 0; k < children.length && children[k] !== model && children[k] !== text; k += 1) {
      if (children[k] !== (seatMeter && seatMeter.el)) parts.push({ node: children[k], attr: "data-dts-seat-prefix", value: "1" });
    }
    var same = seatOrderButton === button && parts.length === seatOrderNodes.length && parts.every(function (entry, index) {
      var old = seatOrderNodes[index]; return old.node === entry.node && old.attr === entry.attr && old.value === entry.value;
    });
    if (!same) {
      clearSeatOrder();
      seatOrderButton = button;
      seatOrderNodes = parts;
      parts.forEach(function (entry) { entry.node.setAttribute(entry.attr, entry.value); });
    }
    if (button.getAttribute("data-dts-seat-order") !== data.order) button.setAttribute("data-dts-seat-order", data.order);
  }

  /** 模型选择器 Think 样式：档位指示条 + 档位名颜色同步 + 描边/辉光。data=null → 全部还原。
   *  composer 可由调用方传入（scan 已算过，避免同一批次双走祖先链）。 */
  var SEAT_GLOW_ATTR = "data-dts-seat";
  var SEAT_GLOW2_ATTR = "data-dts-seat-glow";

  /** 下发字段的统一防护：值没变不写（scan 每帧重进，免付 CSSOM 解析与 attribute 失效检查）。 */
  function setStyleIfChanged(style, prop, value) {
    if (style[prop] !== value) style[prop] = value;
  }
  function setAttrIfChanged(el, attr, on) {
    if (on) { if (el.getAttribute(attr) !== "1") el.setAttribute(attr, "1"); }
    else if (el.getAttribute(attr) !== null) el.removeAttribute(attr);
  }

  function restoreSeatColor() {
    if (!seatMeter || !seatMeter.colorRecord) return;
    var record = seatMeter.colorRecord;
    if (seatMeter.textEl.style.color === record.written) seatMeter.textEl.style.color = record.original;
    seatMeter.colorRecord = null;
  }

  function releaseSeatMeter() {
    if (seatMeter === null) return;
    try {
      if (seatMeter.button) {
        seatMeter.button.removeAttribute(SEAT_GLOW_ATTR);
        seatMeter.button.removeAttribute(SEAT_GLOW2_ATTR);
      }
      restoreSeatColor();
      if (seatMeter.el && seatMeter.el.parentNode) seatMeter.el.parentNode.removeChild(seatMeter.el);
    } catch (error) { /* 元素可能已被官方卸载 */ }
    seatMeter = null;
    seatBtn = null;
  }

  function syncSeatMeter(data, composer) {
    if (disposed) return;
    if (composer === null || !data || data.visible !== true) {
      releaseSeatMeter();
      return;
    }
    // 官方重渲染会换节点：我们的容器/宿主不在文档里就整个重建
    if (seatMeter !== null && (!stillInDoc(doc, seatMeter.el) || !stillInDoc(doc, seatMeter.textEl) ||
      seatMeter.el.parentNode !== seatMeter.textEl.parentNode ||
      (typeof composer.contains === "function" && !composer.contains(seatMeter.el)))) {
      releaseSeatMeter();
    }
    if (seatMeter === null) {
      var wanted = typeof seatLabels === "function" ? seatLabels() : null;
      var textEl = findSeatEffort(doc, composer, wanted);
      if (textEl === null || !textEl.parentNode) return;
      var button = textEl.closest ? textEl.closest("button") : null;
      var el = doc.createElement("span");
      el.className = SEAT_CLASS;
      el.setAttribute("data-dts-part", "seat-think");
      el.innerHTML = SEAT_METER_HTML;
      try {
        // 竖条放在档位名左边（ZCode：indicator 在模型名旁）
        textEl.parentNode.insertBefore(el, textEl);
        seatMeter = {
          el: el,
          textEl: textEl,
          button: button,
        };
        seatBtn = button;   // 席按钮缓存：findEffortRow 的快路径用
      } catch (error) {
        return;
      }
    }
    // innerHTML 在桩件 DOM 里不解析 → lastChild 可能不存在，别让高度更新打断后面的样式
    var meterEl = seatMeter.el.lastChild;
    var fill = meterEl && meterEl.firstChild ? meterEl.firstChild : null;
    // 竖条与文字换色互相独立：只开文字换色时竖条整体隐藏（元素保留，切回开关零重建）
    if (seatMeter.el.style) {
      setStyleIfChanged(seatMeter.el.style, "display", data.meter === false ? "none" : "");
    }
    if (fill && fill.style) {
      if (seatDragFraction !== null) setMeterDragFraction(fill, seatDragFraction);
      // 高度/颜色都走「值没变不写」（scan 每帧重进，免付 CSSOM 解析）
      setStyleIfChanged(fill.style, "height", clampNumber(data.pct, 0, 100) + "%");
      // CSSOM 可能重排渐变简写；记录写入后的值，避免每次扫描都重写样式。
      var background = typeof data.color === "string" ? data.color : "";
      var bg = seatMeter.backgroundRecord;
      if (!bg || bg.requested !== background || fill.style.background !== bg.written) {
        fill.style.background = background;
        seatMeter.backgroundRecord = { requested: background, written: fill.style.background };
      }
    }
    if (seatMeter.textEl.style) {
      var textStyle = seatMeter.textEl.style;
      var color = typeof data.textColor === "string" ? data.textColor : "";
      if (color === "") restoreSeatColor();
      else {
        var record = seatMeter.colorRecord;
        if (!record) record = seatMeter.colorRecord = { original: textStyle.color || "", written: null, requested: null };
        else if (textStyle.color !== record.written) record.original = textStyle.color || "";
        if (record.requested !== color || textStyle.color !== record.written) {
          textStyle.color = color;
          record.written = textStyle.color;
          record.requested = color;
        }
      }
    }
    // 描边/辉光挂在模型选择器按钮上（两件事两个属性，样式全在 CSS）
    if (seatMeter.button) {
      setAttrIfChanged(seatMeter.button, SEAT_GLOW_ATTR, data.border === true);
      setAttrIfChanged(seatMeter.button, SEAT_GLOW2_ATTR, data.glow === true);
    }
  }

  function scan() {
    if (disposed) return;
    try {
      var composer = composerOf();
      if (composer !== lastComposer) {
        lastComposer = composer;
        if (lastComposerAmbience !== null) applyComposerAmbience(lastComposerAmbience);
        if (typeof onComposerChange === "function") onComposerChange(composer);
      }
      if (composer === null) { detach(); restoreMenuTextColor(); releaseSeatMeter(); clearSeatOrder(); return; }
      // 菜单没开/没档位只影响滑杆行；模型选择器的 Think 样式在收起态也要活着，
      // 只按组件给的 lastSeatData 重新同步（官方重渲染换节点时在这里重建，
      // 席位档位名的草稿预览也随重建的 textEl 重新落上）。
      applySeatData(lastSeatData, composer);
      if (active() !== true) {
        detach();
        syncMenuTextColor(menuTextColor ? findEffortRow(doc, composer, seatBtn !== null && seatBtn.isConnected === true ? seatBtn : null) : null);
        return;
      }

      // 稳态快路径：容器已挂、行仍在文档里且未换节点（官方重渲染换节点后旧行
      // 脱离文档）、无外来滑条进驻 → 跳过 findEffortRow 的子树扫描。
      // 全 body MutationObserver 在宿主流式渲染期间每帧都进这里，省下的是常驻开销。
      if (
        current !== null &&
        stillInDoc(doc, current.row) &&
        current.row.contains(current.container) &&
        !foreignSliderIn(current.row)
      ) { syncMenuTextColor(current.row); return; }

      var row = findEffortRow(doc, composer, seatBtn !== null && seatBtn.isConnected === true ? seatBtn : null);
      if (row === null) { detach(); restoreMenuTextColor(); return; }
      if (foreignSliderIn(row)) { detach(); restoreMenuTextColor(); return; }
      // 复挂同一行只可能经上面的稳态快路径（findEffortRow 只会返回文档树内的行，
      // 旧行若还在文档里且未换外来滑条，快路径早已 return）——这里直接 detach 重挂。
      detach();

      var previous = {
        height: row.style.height || "",
        flexWrap: row.style.flexWrap || "",
        paddingTop: row.style.paddingTop || "",
        paddingBottom: row.style.paddingBottom || "",
      };
      row.style.height = "auto";
      row.style.flexWrap = "wrap";
      row.style.paddingTop = ROW_PADDING_BLOCK;
      row.style.paddingBottom = ROW_PADDING_BLOCK;

      var container = doc.createElement("div");
      container.className = INLINE_CLASS;
      container.setAttribute("data-dts-part", "host");
      row.appendChild(container);

      current = { row: row, container: container, previous: previous };
      syncMenuTextColor(row);
      onChange(current);
      // 不派发 resize：官方菜单在 resize 上有 dismiss 监听，会让菜单刚开就关。
    } catch (error) {
      try { detach(); } catch (inner) { /* 兜到底 */ }
    }
  }

  function start() {
    scan();
    var MO = win && (win.MutationObserver || (typeof MutationObserver === "function" ? MutationObserver : null));
    if (typeof MO === "function") {
      try {
        var scanPending = false;
        observer = new MO(function () {
          if (scanPending) return;
          scanPending = true;
          (typeof win.requestAnimationFrame === "function" ? win.requestAnimationFrame : function (cb) { setTimeout(cb, 16); })(function () {
            scanPending = false;
            if (!disposed) scan();
          });
        });
        observer.observe(doc.body || doc.documentElement, { childList: true, subtree: true });
        return;
      } catch (error) {
        observer = null;
      }
    }
    if (win && typeof win.setInterval === "function") timer = win.setInterval(scan, 400);
  }

  /** 输入框氛围的统一机制：给 composer 壳挂/摘一个布尔 data 属性（样式全在 CSS）。
   *  描边（data-dts-backdrop）与辉光（data-dts-glow）是两个独立开关、同一套挂摘逻辑，
   *  对外收成 setComposerAmbience 一个数据对象式入口：新增第三个氛围标记 =
   *  加一个字段，不加方法不加调用点。 */
  function setComposerFlag(attr, on) {
    var composer = composerOf();
    var previous = composerFlagHosts[attr];
    if (previous !== undefined && previous !== composer) {
      try { previous.removeAttribute(attr); } catch (error) { /* 忽略 */ }
    }
    if (composer === null) { delete composerFlagHosts[attr]; return; }
    composerFlagHosts[attr] = composer;
    try {
      setAttrIfChanged(composer, attr, on === true);
    } catch (error) { /* 忽略 */ }
  }

  function applyComposerAmbience(flags) {
    setComposerFlag("data-dts-backdrop", flags.backdrop === true);
    setComposerFlag("data-dts-glow", flags.glow === true);
  }

  return {
    scan: scan,
    start: start,
    setDraftText: setDraftText,
    clearDraftText: clearDraftText,
    acceptDraftText: acceptDraftText,
    setMenuTextColor: function (color) {
      menuTextColor = typeof color === "string" ? color : "";
      if (current !== null) syncMenuTextColor(current.row);
      else if (menuTextColor === "") restoreMenuTextColor();
      else scan();
    },
    setSeatDragFraction: function (fraction) {
      seatDragFraction = fraction;
      var meter = seatMeter && seatMeter.el.lastChild;
      setMeterDragFraction(meter && meter.firstChild, fraction);
    },
    setSeatThink: function (data) {
      lastSeatData = data;
      applySeatData(data, composerOf());
    },
    setComposerAmbience: function (data) {
      lastComposerAmbience = data || {};
      applyComposerAmbience(lastComposerAmbience);
    },
    composerRect: function () {
      // 复用 scan 已解析的 composer（粒子帧循环 30fps 进这里，别每帧重走祖先链）；
      // null（尚未扫到）才现走一次 composerOf。
      var composer = lastComposer !== null ? lastComposer : composerOf();
      if (!composer || typeof composer.getBoundingClientRect !== "function") return null;
      try {
        var rect = composer.getBoundingClientRect();
        return (rect && rect.width > 0) ? rect : null;
      } catch (error) {
        return null;
      }
    },
    dispose: function () {
      disposed = true;
      restoreMenuTextColor();
      if (observer !== null) {
        try { observer.disconnect(); } catch (error) { /* 忽略 */ }
        observer = null;
      }
      if (timer !== null) {
        try { win.clearInterval(timer); } catch (error) { /* 忽略 */ }
        timer = null;
      }
      releaseSeatMeter();
      clearSeatOrder();
      for (var attr in composerFlagHosts) {
        try { composerFlagHosts[attr].removeAttribute(attr); } catch (error) { /* 忽略 */ }
      }
      composerFlagHosts = {};
      detach();
    },
  };
}

export { SEAT_CLASS, SEAT_METER_CLASS, SEAT_METER_FILL_CLASS, createMenuBridge };
