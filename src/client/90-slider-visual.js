    /* ════════ 共享渲染：菜单滑杆的可视层（菜单与详情页预览共用）════════ */

    /**
     * composer-thought-slider 可视层（aria-hidden）。几何与类名一比一：
     * fill 宽 calc(14px + (100% - 28px)*p)，thumb left calc((100% - 28px)*p)。
     * @param options.levels / options.index
     * @param options.filled / options.disabled
     * @param options.vc 生效视觉投影（开关/阈值/气泡/色对全在其上；会话传 settings 的投影、预览传草稿的投影）
     * @param options.hoveredIndex number | null（悬停的档位圆点）
     */
    function sliderVisualNodes(options) {
      var levels = options.levels;
      var count = levels.length;
      var index = Math.max(0, Math.min(count - 1, options.index));
      var fraction = sliderFraction(index, count);
      var filled = options.filled === true;
      var vc = options.vc || {};
      var gradientThreshold = typeof vc.sliderGradientThreshold === "number" ? vc.sliderGradientThreshold : 100;
      var sliderBubbleThreshold = typeof vc.sliderBubbleThreshold === "number" ? vc.sliderBubbleThreshold : 100;
      var effortPair = { from: vc.effortFrom, to: vc.effortTo };
      // 填充颜色与档位名文字同一把尺：思考档线性（off 不参与，无填充无颜色）。
      // 之前用全档位 fraction（把 off 算进去）导致胶囊与文字在中间档错位。
      var thought = thoughtDisplay(levels, count > 0 ? levels[index].id : null);
      var colorT = thought.fraction;

      var bubbles = null;
      if (filled && options.disabled !== true && vc.sliderBubbles && fraction * 100 >= sliderBubbleThreshold) {
        var specs = bubblesFor({ speed: vc.sliderBubbleSpeed, count: vc.sliderBubbleCount });
        var nodes = [];
        for (var i = 0; i < specs.length; i += 1) {
          var spec = specs[i];
          nodes.push(React.createElement(
            "span",
            {
              key: i,
              className: "dts-slider__bubble",
              // 时长 × 轨道宽归一系数（--dts-bubble-norm，由 useBubbleSpeedNorm 按实测宽设置）：
              // 轨道越宽同样时长跑得越远 → 预览（宽）比会话菜单行（窄）视觉快；归一后 px/s 恒定。
              style: {
                top: spec.top,
                animationDuration: "calc(" + spec.duration + "s * var(--dts-bubble-norm, 1))",
                animationDelay: spec.delay + "s",
              },
            },
            React.createElement("span", {
              className: "dts-slider__bubbleDot",
              style: { width: spec.size, height: spec.size },
            }),
          ));
        }
        bubbles = React.createElement("div", { className: "dts-slider__bubbles", "data-dts-part": "bubbles" }, nodes);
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

