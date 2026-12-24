/** 气泡可配域：normalizeTheme（存储收口）与 bubblesFor（渲染）共用一把尺——
 *  改域只改这里，保存值与实际渲染不会漂移。 */
var BUBBLE_COUNT_MIN = 1;
var BUBBLE_COUNT_MAX = 48;
var BUBBLE_SPEED_MIN = 0.2;
var BUBBLE_SPEED_MAX = 4;
var BUBBLE_SPEED_STEP = 0.1;
/** 粒子画布刷新率（particlesFps）的域：10–30fps，ZCode 原值 30。
 *  粒子每秒只挪 10–20px，再高看不出差别而开销线性上涨；10 是省电下限。 */
var PARTICLE_FPS_MIN = 10;
var PARTICLE_FPS_MAX = 30;

/** count/speed 的统一钳制（settings 的校验器与 bubblesFor 同调）：非法/非正值
 *  回落 fallback；count 取整钳域；speed 钳域后按步进取整（此前渲染侧不取整，
 *  与存储侧语义漂移）。 */
function clampBubbleCount(value, fallback) {
  return typeof value === "number" && value > 0 ? clampNumber(Math.round(value), BUBBLE_COUNT_MIN, BUBBLE_COUNT_MAX) : fallback;
}
function clampBubbleSpeed(value, fallback) {
  if (typeof value !== "number" || Number.isNaN(value) || value <= 0) return fallback;
  var bounded = clampNumber(value, BUBBLE_SPEED_MIN, BUBBLE_SPEED_MAX);
  return Number((Math.round(bounded / BUBBLE_SPEED_STEP) * BUBBLE_SPEED_STEP).toFixed(2));
}
/** particlesFps 的钳制：非法值回落 fallback，取整钳域。 */
function clampParticleFps(value, fallback) {
  return typeof value === "number" && value > 0 ? clampNumber(Math.round(value), PARTICLE_FPS_MIN, PARTICLE_FPS_MAX) : fallback;
}

function clampNumber(value, min, max) { return Math.max(min, Math.min(max, value)); }

function isValidHex(value) { return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value); }

export { BUBBLE_COUNT_MIN, BUBBLE_COUNT_MAX, BUBBLE_SPEED_MIN, BUBBLE_SPEED_MAX, BUBBLE_SPEED_STEP, PARTICLE_FPS_MIN, PARTICLE_FPS_MAX, clampBubbleCount, clampBubbleSpeed, clampNumber, clampParticleFps, isValidHex };
