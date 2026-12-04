    /* ════════ HS 漂浮粒子（floating-particles.tsx 原样移植）════════
       96 颗、半径 1px（仅 7 颗高亮 1.5px + 7px 辉光）、sin-hash 固定种子、
       五关键点分段轨迹（升浮 72–136px + 横漂 ±18px + 摆动 ±8px）、
       不透明度/缩放都走同一套通道插值；辉光离屏 sprite 只画一次。 */

    var PARTICLE_FRAME_INTERVAL_MS = 1000 / 30;
    var PARTICLE_COUNT = 96;
    var PARTICLE_SPRITE_SIZE = 24;
    var PARTICLE_RADIUS = 1;
    var HIGHLIGHT_PARTICLE_RADIUS = 1.5;
    var HIGHLIGHT_PARTICLE_BLUR = 7;
    /** 高亮 index 按 seeded startLeft 选取（ZCode 原表），亮点横向覆盖约 8%–92%。 */
    var HIGHLIGHT_PARTICLE_INDICES = [1, 22, 42, 56, 57, 74, 90];

    /** ZCode seededUnit：sin-hash，同 index 同 salt 恒定（重渲染不重新随机）。 */
    function seededUnit(index, salt) {
      var value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
      return value - Math.floor(value);
    }

    var PARTICLES = Array.from({ length: PARTICLE_COUNT }, function (_, index) {
      var highlight = HIGHLIGHT_PARTICLE_INDICES.indexOf(index) >= 0;
      var rise = 72 + seededUnit(index, 3) * 64;
      var drift = seededUnit(index, 4) * 36 - 18;
      var sway = seededUnit(index, 5) * 16 - 8;
      var opacity = highlight ? 0.82 + seededUnit(index, 6) * 0.16 : 0.4 + seededUnit(index, 6) * 0.32;
      return {
        startTop: 94 + seededUnit(index, 1) * 6,
        startLeft: seededUnit(index, 2) * 100,
        riseDistance: rise,
        horizontalDrift: drift,
        swayDistance: sway,
        opacity: opacity,
        cycleDuration: 6.4 + seededUnit(index, 7) * 4.8,
        phaseOffset: seededUnit(index, 8) * 2.6,
        highlight: highlight,
        // 五关键点通道值在构造期一次算好（帧循环零分配，30fps × 96 颗不再造短命数组）
        xKeys: [0, sway * 0.35, -sway * 0.25, drift * 0.65 + sway * 0.2, drift],
        yKeys: [0, -rise * 0.38, -rise * 0.64, -rise * 0.82, -rise],
        opacityKeys: [0, opacity, opacity * 0.92, opacity * 0.7, 0],
      };
    });

    /** 缩放通道（全局常量，与每颗粒子无关）。 */
    var PARTICLE_SCALE_KEYS = [0.55, 1.1, 1, 0.8, 0.4];

    function lerpNumber(from, to, progress) { return from + (to - from) * progress; }

    var PARTICLE_CHANNEL_TIMES = [0, 0.12, 0.38, 0.7, 1];

    /** 五关键点通道插值（ZCode interpolateParticleChannel 原样）。 */
    function interpolateParticleChannel(progress, values) {
      var nextIndex = -1;
      for (var i = 0; i < PARTICLE_CHANNEL_TIMES.length; i += 1) {
        if (PARTICLE_CHANNEL_TIMES[i] > progress) { nextIndex = i; break; }
      }
      var segment = Math.max(0, Math.min(PARTICLE_CHANNEL_TIMES.length - 2, nextIndex - 1));
      var start = PARTICLE_CHANNEL_TIMES[segment] ?? 0;
      var end = PARTICLE_CHANNEL_TIMES[segment + 1] ?? 1;
      return lerpNumber(
        values[segment] ?? 0,
        values[segment + 1] ?? 0,
        (progress - start) / Math.max(end - start, Number.EPSILON),
      );
    }

    /** 辉光离屏 sprite 只画一次（ZCode：shadowBlur 逐帧软件栅格化太贵）。 */
    function createParticleSprite(doc, color, glowColor, highlight, pixelRatio) {
      var sprite = doc.createElement("canvas");
      sprite.width = Math.ceil(PARTICLE_SPRITE_SIZE * pixelRatio);
      sprite.height = Math.ceil(PARTICLE_SPRITE_SIZE * pixelRatio);
      var ctx = sprite.getContext("2d", { alpha: true });
      if (!ctx) return sprite;
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      ctx.fillStyle = color;
      if (highlight) {
        ctx.shadowBlur = HIGHLIGHT_PARTICLE_BLUR;
        ctx.shadowColor = glowColor ?? "transparent";
      }
      ctx.beginPath();
      ctx.arc(
        PARTICLE_SPRITE_SIZE / 2,
        PARTICLE_SPRITE_SIZE / 2,
        highlight ? HIGHLIGHT_PARTICLE_RADIUS : PARTICLE_RADIUS,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      return sprite;
    }

    /**
     * 在 composer 矩形里撒 ZCode 同款 96 颗粒子。返回 stop()。
     * 粒子从底部 94%–100% 处升起 72–136px，升完即淡出——只在输入框下缘流动，不糊满整框。
     */
    function playFloatingParticles(doc, win, getRect, host, palettes) {
      if (!doc || !win) return function () {};
      var canvas = doc.createElement("canvas");
      // ZCode：粒子层 444ms 淡入淡出（highspeed-particle-layer），且在内容层之下。
      var inHost = !!(host && host.nodeType === 1 && typeof host.insertBefore === "function");
      canvas.className = inHost
        ? "dts-canvas dts-canvas--particles dts-canvas--layer dts-canvas--layer--deep"
        : "dts-canvas dts-canvas--particles";
      canvas.setAttribute("data-dts-part", "particles");
      var hostPrevIsolation = "";
      if (inHost) {
        try {
          hostPrevIsolation = host.style.isolation || "";
          host.style.isolation = "isolate";
          host.insertBefore(canvas, host.firstChild);
        } catch (error) { return function () {}; }
      } else {
        try { doc.body.appendChild(canvas); } catch (error) { return function () {}; }
      }
      var ctx = canvas.getContext("2d", { alpha: true });
      if (!ctx) {
        try { if (canvas.parentNode) canvas.parentNode.removeChild(canvas); } catch (error) { /* 忽略 */ }
        return function () {};
      }
      var raf = null;
      var stopped = false;
      var lastFrame = -PARTICLE_FRAME_INTERVAL_MS;
      var startAt = 0;
      var width = 0;
      var height = 0;
      var lastLeft = -1;
      var lastTop = -1;
      var sprite = null;
      var highlightSprite = null;
      var reducedMotion = false;
      try { reducedMotion = !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (error) { /* 默认动 */ }

      function cleanup() {
        stopped = true;
        if (raf !== null) {
          try { win.cancelAnimationFrame(raf); } catch (error) { /* 忽略 */ }
          raf = null;
        }
        // 淡出 444ms 后再拆（ZCode：合成层只剩 opacity 过渡，不硬切）。
        try {
          canvas.style.opacity = "0";
        } catch (error) { /* 忽略 */ }
        setTimeout(function () {
          try {
            if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
            if (inHost && host && host.style) {
              host.style.isolation = hostPrevIsolation;
            }
          } catch (error) { /* 忽略 */ }
        }, 460);
      }

      // 首帧前一拍把透明度挂上：append 时是 0（CSS 初值），下一帧 → 1，走 444ms 过渡。
      try {
        win.requestAnimationFrame(function () { try { canvas.style.opacity = "1"; } catch (error) { /* 忽略 */ } });
      } catch (error) { /* 忽略 */ }

      function resize(rect) {
        var nextWidth = Math.max(1, Math.round(rect.width));
        var nextHeight = Math.max(1, Math.round(rect.height));
        if (nextWidth === width && nextHeight === height) return;
        width = nextWidth;
        height = nextHeight;
        var scale = Math.min((typeof win.devicePixelRatio === "number" && win.devicePixelRatio) || 1, 2);
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        // CSS 尺寸只在变化时写一次（帧循环不再每帧写 style）
        canvas.style.width = width + "px";
        canvas.style.height = height + "px";
        var dark = false;
        try { dark = !!(doc.body && doc.body.getAttribute("data-ds-dark-theme") !== null); } catch (error) { /* 默认亮色 */ }
        // 缺省色板 = particlePaletteFrom(null) 的 ZCode 兜底紫（与有配置用户同一套派生）
        var palettes2 = palettes || particlePaletteFrom(null);
        var palette = dark ? palettes2.dark : palettes2.light;
        sprite = createParticleSprite(doc, palette.color, undefined, false, scale);
        highlightSprite = createParticleSprite(doc, palette.highlight, palette.glow, true, scale);
      }

      function frame(ts) {
        if (stopped) return;
        raf = null;
        var rect = getRect();
        if (rect === null) { raf = win.requestAnimationFrame(frame); return; }
        if (ts - lastFrame < PARTICLE_FRAME_INTERVAL_MS) { raf = win.requestAnimationFrame(frame); return; }
        lastFrame = ts;
        if (!startAt) startAt = ts;
        resize(rect);
        if (!sprite || !highlightSprite) { raf = win.requestAnimationFrame(frame); return; }
        ctx.clearRect(0, 0, width, height);
        var elapsedSeconds = Math.max(0, (ts - startAt) / 1000);
        // ZCode：减少动态时画一帧循环稳态（progress 0.48、不透明度 ×0.72）就停，不跑循环。
        var reducedStatic = reducedMotion;

        for (var i = 0; i < PARTICLES.length; i += 1) {
          var p = PARTICLES[i];
          var activeElapsed = elapsedSeconds - p.phaseOffset;
          var progress = reducedStatic
            ? 0.48
            : (activeElapsed % p.cycleDuration) / p.cycleDuration;
          if (!reducedStatic && activeElapsed < 0) continue;
          var x = interpolateParticleChannel(progress, p.xKeys);
          var y = interpolateParticleChannel(progress, p.yKeys);
          // ZCode：reduced 时跳过通道插值，直接 opacity × 0.72 的稳态
          var opacity = reducedStatic
            ? p.opacity * 0.72
            : interpolateParticleChannel(progress, p.opacityKeys);
          var particleScale = interpolateParticleChannel(progress, PARTICLE_SCALE_KEYS);
          var draw = p.highlight ? highlightSprite : sprite;
          var spriteSize = PARTICLE_SPRITE_SIZE * particleScale;
          var particleX = (p.startLeft / 100) * width + x;
          var particleY = (p.startTop / 100) * height + y;
          ctx.globalAlpha = opacity;
          ctx.drawImage(draw, particleX - spriteSize / 2, particleY - spriteSize / 2, spriteSize, spriteSize);
        }
        ctx.globalAlpha = 1;
        if (!inHost) {
          // 固定回退定位：位置变了才写（避免每帧 CSSOM 写入）
          var leftPx = Math.round(rect.left);
          var topPx = Math.round(rect.top);
          if (lastLeft !== leftPx) { lastLeft = leftPx; canvas.style.left = leftPx + "px"; }
          if (lastTop !== topPx) { lastTop = topPx; canvas.style.top = topPx + "px"; }
        }
        if (reducedStatic) return;   // 静帧已画完，不再排循环
        raf = win.requestAnimationFrame(frame);
      }

      raf = win.requestAnimationFrame(frame);
      return cleanup;
    }

