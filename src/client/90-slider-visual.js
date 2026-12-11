    /* ════════ 共享渲染：菜单滑杆的可视层（菜单与详情页预览共用）════════ */

    /** 气泡子树的按参缓存：specs 只随 (speed, count) 变化，而悬停跨档/拖动/目录
     *  notify/设置刷新都会重渲染滑杆——命中即复用同一棵元素（引用相等 = React
     *  直接跳过该子树的 reconcile）。元素是不可变描述符，多处/多次挂载安全。 */
    var bubbleTreeCache = { key: null, node: null };

    /**
     * composer-thought-slider 可视层（aria-hidden）。几何与类名一比一：
     * fill 宽 calc(14px + (100% - 28px)*p)，thumb left calc((100% - 28px)*p)。
     * @param options.levels / options.index
     * @param options.display thoughtDisplay 的产物（调用方已算好传入：filled 与采样进度同源，
     *   不在内部重算——重算会与传入值静默不一致）
     * @param options.disabled
     * @param options.vc 生效视觉投影（开关/阈值/气泡/色对全在其上；会话传 settings 的投影、预览传草稿的投影）
     * @param options.hoveredIndex number | null（悬停的档位圆点）
     */
    function sliderVisualNodes(options) {
      var levels = options.levels;
      var count = levels.length;
      var index = clampNumber(options.index, 0, count - 1);
      var fraction = sliderFraction(index, count);
      var display = options.display;
      var filled = display.filled === true;
      var colorT = display.fraction;
      var vc = options.vc;
      // 两个调用方（会话/预览）都传 effectiveVisual 投影，阈值恒为 normalizeTheme 钳过的数
      var gradientThreshold = vc.sliderGradientThreshold;
      var sliderBubbleThreshold = vc.sliderBubbleThreshold;
      var effortPair = { from: vc.effortFrom, to: vc.effortTo };
      // 填充颜色与档位名文字同一把尺：思考档线性（off 不参与，无填充无颜色）。
      // 之前用全档位 fraction（把 off 算进去）导致胶囊与文字在中间档错位。

      var bubbles = null;
      if (filled && options.disabled !== true && vc.sliderBubbles && fraction * 100 >= sliderBubbleThreshold) {
        var bubbleKey = vc.sliderBubbleSpeed + "\u0000" + vc.sliderBubbleCount;
        if (bubbleTreeCache.key !== bubbleKey) {
          var specs = bubblesFor({ speed: vc.sliderBubbleSpeed, count: vc.sliderBubbleCount });
          var nodes = [];
          for (var i = 0; i < specs.length; i += 1) {
            var spec = specs[i];
            nodes.push(React.createElement(
              "span",
              {
                key: i,
                className: "dts-slider__bubble",
                // bubblesFor 先按主题速度倍率得到参考距离下的播放时长；
                // 实际总移动距离随填充层宽度变化，所以时长和错峰延迟都乘同一距离因子，
                // 让设置预览与会话的实际流动速度一致。
                style: {
                  top: spec.top,
                  animationDuration: "calc(" + spec.duration + "s * var(--dts-bubble-distance, 1))",
                  animationDelay: "calc(" + spec.delay + "s * var(--dts-bubble-distance, 1))",
                },
              },
              React.createElement("span", {
                className: "dts-slider__bubbleDot",
                style: { width: spec.size, height: spec.size },
              }),
            ));
          }
          bubbleTreeCache = { key: bubbleKey, node: React.createElement("div", { className: "dts-slider__bubbles", "data-dts-part": "bubbles" }, nodes) };
        }
        bubbles = bubbleTreeCache.node;
      }

      var stops = null;
      if (vc.sliderStops) {
        var stopNodes = [];
        for (var s = 0; s < count; s += 1) {
          stopNodes.push(React.createElement("span", {
            key: levels[s].id,
            className: "dts-slider__stop",
            "data-dts-part": "stop",
            "data-filled": filled && s <= index ? "true" : undefined,
            "data-hovered": vc.sliderStopsHoverGrow !== false && options.hoveredIndex === s ? "true" : undefined,
          }));
        }
        stops = React.createElement("div", { className: "dts-slider__stops", "data-dts-part": "stops" }, stopNodes);
      }

      return React.createElement(
        "div",
        { className: "dts-slider__visual", "aria-hidden": "true", "data-dts-part": "visual" },
        React.createElement(
          "div",
          { className: "dts-slider__track", "data-dts-part": "track" },
          React.createElement("div", { className: "dts-slider__border" }),
          React.createElement(
            "div",
            {
              className: "dts-slider__fill",
              "data-dts-part": "fill",
              "data-max": filled && fraction * 100 >= gradientThreshold ? "true" : undefined,
              style: {
                width: filled ? fillWidthCss(fraction) : "0px",
                // 胶囊颜色同步渐变区间（用户设计）：非(MAX+渐变)时填充 =
                // 渐变区间在当前滑杆位置的采样纯色，随档位/拖动实时变；
                // (MAX+渐变) 时 ::before 渐变层照旧盖在上面（200ms 淡入）。
                background: filled ? mixRgb(colorT, effortPair.from, effortPair.to) : undefined,
              },
            },
            bubbles,
          ),
        ),
        stops,
        React.createElement("div", {
          className: "dts-slider__thumb",
          "data-dts-part": "thumb",
          style: { left: thumbLeftCss(fraction) },
        }),
      );
    }

