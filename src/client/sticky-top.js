/**
 * 详情卡粘顶偏移的运行时测定（父级容器定位）：在卡片的滚动容器里找
 * 「当前钉在滚动口顶部 + 横向盖住卡片列 + DOM 序在卡前」的 sticky/fixed 块，
 * 取钉住底边作为偏移——0.3.x 无顶栏得 0（整页参照的原行为），0.4.x 得
 * 工作区头高度。不读官方结构/内部变量，官方改版自动跟随；认不出一律 0，
 * DOM API 缺失或异常不抛（fail-open）。
 */

/** computed top 的像素值；auto/百分比等非 px 解析 → null，不参与。 */
function parsePx(value) {
  if (typeof value !== "string" || !value.endsWith("px")) return null;
  var n = parseFloat(value);
  return Number.isFinite(n) ? n : null;
}

/** 候选 → 偏移（纯函数，离线可测）。计入：已钉住（rect.top ≈ 滚动口顶 + topPx，
 *  容差 1px）+ 横向盖住卡片列 + DOM 序在卡前 + 高度 > 0；取钉住底边最大值，
 *  超过滚动口一半的荒谬值丢弃（防把整页侧栏之类误算成偏移）。 */
function stickyOffsetFromCandidates(candidates, scrollerRect, cardRect) {
  if (!scrollerRect || !cardRect) return 0;
  var best = 0;
  var cap = scrollerRect.height / 2;
  var list = candidates || [];
  for (var i = 0; i < list.length; i += 1) {
    var c = list[i];
    if (!c || !c.rect || !(c.height > 0) || c.beforeCard !== true) continue;
    var r = c.rect;
    if (r.left >= cardRect.right || r.right <= cardRect.left) continue;
    if (Math.abs(r.top - (scrollerRect.top + (c.topPx || 0))) > 1) continue;
    var bottom = Math.round(r.bottom - scrollerRect.top);
    if (bottom > best && bottom <= cap) best = bottom;
  }
  return best;
}

/** 卡片的滚动祖先（两版 DSH 的插件详情都在 pageBody）。 */
function findScrollAncestor(node) {
  var el = node ? node.parentElement : null;
  while (el && el !== document.documentElement) {
    var st = null;
    try { st = window.getComputedStyle(el); } catch (error) { return null; }
    if (st && /(auto|scroll)/.test(st.overflowY)) return el;
    el = el.parentElement;
  }
  return null;
}

/** 枚举滚动容器内的 sticky/fixed 候选（卡片子树除外；计入与否由纯函数收口）。
 *  全量 getComputedStyle，只在挂载/resize/容器直属子节点增删时调用。 */
function collectStickyCandidates(scroller, card) {
  var out = [];
  if (!scroller || !card || typeof scroller.querySelectorAll !== "function") return out;
  var nodes = null;
  try { nodes = scroller.querySelectorAll("*"); } catch (error) { return out; }
  for (var i = 0; i < nodes.length; i += 1) {
    var n = nodes[i];
    if (n === card || (typeof card.contains === "function" && card.contains(n))) continue;
    var st = null;
    try { st = window.getComputedStyle(n); } catch (error) { continue; }
    if (!st || (st.position !== "sticky" && st.position !== "fixed")) continue;
    if (st.display === "none" || st.visibility === "hidden") continue;
    var topPx = parsePx(st.top);
    if (topPx === null) continue;
    var r = null;
    try { r = n.getBoundingClientRect(); } catch (error) { continue; }
    if (!r || !(r.height > 0)) continue;
    var beforeCard = false;
    try { beforeCard = !!(n.compareDocumentPosition(card) & 4 /* DOCUMENT_POSITION_FOLLOWING */); } catch (error) { continue; }
    out.push({ node: n, topPx: topPx, height: r.height, beforeCard: beforeCard, rect: { left: r.left, right: r.right, top: r.top, bottom: r.bottom } });
  }
  return out;
}

/** 安装追踪：写 --dts-sticky-top 到卡根。滚动（rAF 节流）只重读候选矩形；
 *  resize 与容器直属子节点增删（childList 观察，不进子树，卡内重渲染不触发）
 *  重扫候选。无滚动祖先 / DOM API 缺失 → 无操作清理（fail-open）。 */
function installStickyTopTracking(card) {
  var noop = function () {};
  if (typeof document === "undefined" || typeof window === "undefined") return noop;
  if (!card || typeof card.getBoundingClientRect !== "function") return noop;
  if (!card.style || typeof card.style.setProperty !== "function") return noop;
  var scroller = null;
  try { scroller = findScrollAncestor(card); } catch (error) { return noop; }
  if (!scroller) return noop;
  var candidates = [];
  var scheduled = false;
  var refreshScheduled = false;
  var disposed = false;
  var raf = typeof window.requestAnimationFrame === "function" ? window.requestAnimationFrame.bind(window) : null;
  var observer = null;
  var apply = function () {
    scheduled = false;
    if (disposed) return;
    try {
      var scRect = scroller.getBoundingClientRect();
      var cardRect = card.getBoundingClientRect();
      var live = [];
      for (var i = 0; i < candidates.length; i += 1) {
        var c = candidates[i];
        var r = c.node.getBoundingClientRect();
        live.push({ topPx: c.topPx, height: r.height, beforeCard: c.beforeCard, rect: { left: r.left, right: r.right, top: r.top, bottom: r.bottom } });
      }
      card.style.setProperty("--dts-sticky-top", stickyOffsetFromCandidates(live, scRect, cardRect) + "px");
    } catch (error) { /* 保持上次写入值 */ }
  };
  var schedule = function () {
    if (scheduled || disposed) return;
    scheduled = true;
    if (raf) raf(apply); else apply();
  };
  var refresh = function () {
    if (disposed) return;
    candidates = collectStickyCandidates(scroller, card);
    schedule();
  };
  var scheduleRefresh = function () {
    if (refreshScheduled || disposed) return;
    refreshScheduled = true;
    if (raf) raf(function () { refreshScheduled = false; refresh(); });
    else { refreshScheduled = false; refresh(); }
  };
  var onScroll = function () { schedule(); };
  try {
    window.addEventListener("resize", refresh);
    scroller.addEventListener("scroll", onScroll, { passive: true });
  } catch (error) { return noop; }
  if (typeof MutationObserver === "function") {
    try {
      observer = new MutationObserver(function () { scheduleRefresh(); });
      observer.observe(scroller, { childList: true });
    } catch (error) { observer = null; }
  }
  refresh();
  return function () {
    disposed = true;
    if (observer) { try { observer.disconnect(); } catch (error) { /* 忽略 */ } observer = null; }
    try { window.removeEventListener("resize", refresh); } catch (error) { /* 忽略 */ }
    try { scroller.removeEventListener("scroll", onScroll); } catch (error) { /* 忽略 */ }
    candidates = [];
  };
}

export { installStickyTopTracking, stickyOffsetFromCandidates };
